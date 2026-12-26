'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),W=require('../src/city-water219.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.CityWater219Rules,W215=C.CityWater215Rules,L=C.CityLaws217Rules,F=globalThis.DeadwallSiege;
const T=b=>globalThis.DeadwallTactics.footprint(b);
const near=(a,b,message)=>assert.ok(Math.abs(a-b)<1e-9,(message||'')+' : '+a+' ≠ '+b);
const none={version:1,active:false,wells:0,dig:0,supplied:0};

test('suite de l’eau : règles gelées dans le cœur, puits bornés par l’âge, coût croissant',()=>{
  assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.care)&&Object.isFrozen(R.crops)&&Object.isFrozen(R.well)&&Object.isFrozen(R.well.caps)&&Object.isFrozen(R.well.cost));
  assert.ok(R.care.perSecond>0&&R.care.dryFactor>0&&R.care.dryFactor<1);
  assert.ok(R.crops.perFood>0&&R.crops.dryYield>0&&R.crops.dryYield<1&&R.crops.rationYield>R.crops.dryYield&&R.crops.rationYield<1,'rationner coûte moins que manquer d’eau');
  assert.ok(R.well.perSecond>0&&R.well.perSecond<F.RULES.pumpRate,'un puits débite moins qu’une pompe alimentée');
  for(let age=0;age<W215.startAge;age++)assert.equal(W.wellCap(age),0);
  const caps=[...Array(C.CITY_TIERS.length).keys()].map(W.wellCap);
  assert.equal(caps[W215.startAge],R.well.caps[0]);assert.ok(caps.every((n,i)=>i===0||n>=caps[i-1]),'jamais moins de puits en grandissant');
  assert.equal(caps.at(-1),Math.max(...R.well.caps));
  assert.throws(()=>W.wellCap(-1));assert.throws(()=>W.wellCap(4.5));
  assert.deepEqual(W.wellCost(0),{...R.well.cost});assert.equal(W.wellCost(2).stone,R.well.cost.stone*3);
  assert.throws(()=>W.wellCost(Math.max(...R.well.caps)));assert.throws(()=>W.wellCost(-1));
  assert.equal(W.served(1,.5),1);assert.equal(W.served(0,.5),.5);assert.equal(W.served(.5,.5),.75);assert.equal(W.served(7,.5),1);assert.equal(W.served(NaN,.5),1);
});

test('suite de l’eau : état validé strictement, absent des anciennes sauvegardes = inactif',()=>{
  const ok={version:1,active:true,wells:2,dig:30.5,supplied:412.25};
  assert.deepEqual(W.validate(undefined),none);assert.deepEqual(W.initial(),none);assert.deepEqual(W.validate(ok),ok);assert.deepEqual(W.validate(none),none);
  const max=Math.max(...R.well.caps);
  for(const bad of [null,[],'eau',{},{...ok,version:2},{...ok,active:1},{...ok,extra:1},(({dig,...rest})=>rest)(ok),{...ok,wells:-1},{...ok,wells:1.5},{...ok,wells:max+1},
    {...ok,wells:max,dig:1},{...ok,dig:-1},{...ok,dig:R.well.digSeconds+1},{...ok,dig:NaN},{...ok,supplied:-1},{...ok,supplied:Infinity},{...none,wells:1},{...none,dig:1},{...none,supplied:1}])assert.throws(()=>W.validate(bad),/Suite de l’eau/);
});

test('suite de l’eau : l’apport aux citernes ne dépasse jamais leur capacité, le seau s’y transfère sans perte',()=>{
  const cap=F.RULES.waterCapacity,engine=new F.Engine({...F.create(),tanks:[{id:5,water:cap-3},{id:9,water:cap-10}],playerWater:6});
  const produced=engine.state.stats.waterProduced;
  assert.equal(engine.cityWaterIn(5),5);assert.deepEqual(engine.state.tanks.map(t=>t.water),[cap,cap-8]);
  assert.equal(engine.state.stats.waterProduced,produced+5,'un apport est compté comme produit');
  assert.equal(engine.cityWaterIn(4,true),4,'le seau se verse');assert.equal(engine.state.playerWater,2);assert.deepEqual(engine.state.tanks.map(t=>t.water),[cap,cap-4]);
  assert.equal(engine.state.stats.waterProduced,produced+5,'un transfert ne produit rien');
  assert.equal(engine.cityWaterIn(50,true),2,'jamais plus que le contenu du seau');assert.equal(engine.state.playerWater,0);
  assert.equal(engine.cityWaterIn(50),2,'jamais plus que la place libre');assert.deepEqual(engine.state.tanks.map(t=>t.water),[cap,cap]);
  assert.equal(engine.cityWaterIn(1),0);assert.equal(engine.cityWaterIn(1,true),0);
  for(const bad of [0,-3,NaN,Infinity,'4'])assert.equal(engine.cityWaterIn(bad),0);
  assert.equal(new F.Engine(F.create()).cityWaterIn(10),0,'sans citerne, rien n’est gardé');
});

function campaign(){const {g}=bootDocument134();g.startNew('standard','17117');g.campaignIntro132?.skip?.();return g;}
function build(g,type,dx,dy){const core=g.core(),B=core.constructor,b=new B(g.nextId++,type,T(core).x+dx,T(core).y+dy,0,1);b.health=b.def.health;g.world.add(b);g.refreshMetrics(true);return b;}
// Écrit l'eau des citernes et du seau par la sauvegarde : le propriétaire reste le moteur du siège.
function setWater(g,tanks,bucket){
  g.siege.snapshot();const data=g.serialize();
  if(tanks!==undefined)data.siege.tanks.forEach((t,i)=>{t.water=Array.isArray(tanks)?tanks[i]:tanks;});
  if(bucket!==undefined)data.siege.playerWater=bucket;
  assert.equal(g.restoreSave(data),true);g.resources.food=300;
}
const toAge=(g,age)=>{const data=g.serialize();data.urban.peakScore=Math.max(data.urban.peakScore,C.CITY_TIERS[age].requiredScore);data.urban.progression151={version:1,age};assert.equal(g.restoreSave(data),true);g.refreshMetrics(true);assert.equal(g.tier.id,age);};
const step=(g,seconds,dt=.25)=>{for(let t=0;t<seconds-1e-9;t+=dt)g.economyTick(dt);};
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
const count=(notes,start)=>notes.filter(t=>t.startsWith(start)).length;
const water=g=>g.siege.cityReserve215().water;
const row=(g,label)=>g.cityWater219.overview().rows.find(r=>r.label===label).value;
const state=g=>g.serialize().expansions127.modules.cityWater219;
const farms=g=>[...g.world.buildings.values()].filter(b=>b.type==='farm');
const powerOn=g=>{for(const b of g.world.buildings.values())if(b.def.powerUse)b.powered=true;};
// Une cité à la Ville avec une citerne, une ferme et une clinique alimentée.
function town(tank,age=W215.startAge){
  const g=campaign();build(g,'fireCistern',8,0);build(g,'farm',8,6);build(g,'clinic',-9,6);setWater(g,tank);toAge(g,age);powerOn(g);g.resources.food=300;return g;
}

test('suite de l’eau : une nouvelle campagne la suit ; avant la Ville, ni usage, ni puits, ni effet',()=>{
  const g=campaign();
  assert.equal(g.cityWater219.active(),true);assert.equal(g.cityWater219.needed(),false);assert.deepEqual(state(g),{...none,active:true,network:true});
  build(g,'fireCistern',8,0);const farm=build(g,'farm',8,6);build(g,'clinic',-9,6);setWater(g,80);powerOn(g);
  step(g,30);assert.equal(water(g),80,'aucun puisage au Refuge');
  assert.equal(g.cityWater219.yieldFactor(farms(g)[0]||farm,'food'),1);assert.equal(g.cityWater219.careFactor(),1);
  assert.deepEqual(g.cityWater219.needs(),{care:0,crops:0});
  assert.match(g.cityWater219.digQuote().reason,/viendront à l’âge Ville/);assert.equal(g.cityWater219.dig().ok,false);
  assert.equal(g.cityWater219.actions().some(a=>a.id==='dig'),false);
  assert.match(g.cityWater219.overview().summary,/encore assez petite/);
});

test('suite de l’eau : à la Ville, soins et cultures puisent après la population, exactement leur besoin',()=>{
  const g=town(100),farm=farms(g)[0];
  const people=g.population*W215.perPersonSecond,n=g.cityWater219.needs();
  near(n.care,R.care.perSecond,'une clinique');near(n.crops,farm.def.production.food*R.crops.perFood,'une ferme');
  const before=water(g);g.economyTick(.25);powerOn(g);
  near(before-water(g),(people+n.care+n.crops)*.25,'puisage exact');
  assert.equal(g.cityWater219.yieldFactor(farm,'food'),1);assert.equal(g.cityWater219.careFactor(),1);
  assert.equal(g.cityWater219.yieldFactor(farm,'wood'),1);assert.equal(g.cityWater219.yieldFactor(g.core(),'food'),1,'un bâtiment sans culture n’est pas touché');
  assert.match(row(g,'Usages par minute'),/Population .* · soins 0,6 · cultures /);assert.match(row(g,'Cultures'),/Rendement 100 %/);
  // Une ferme hors service ne boit pas.
  farm.siegeOffline=true;near(g.cityWater219.needs().crops,0,'ferme arrêtée');farm.siegeOffline=false;
});

test('suite de l’eau : citernes vides, les soins ralentissent et le rendement des fermes baisse, sans rien créer',()=>{
  const g=town(0),farm=farms(g)[0],notes=watch(g);
  g.resources.food=100;g.economyTick(.25);powerOn(g);
  assert.equal(g.cityWater219.yieldFactor(farm,'food'),R.crops.dryYield);assert.equal(g.cityWater219.careFactor(),R.care.dryFactor);
  assert.equal(count(notes,'Eau de cité : les soins ralentissent ; le rendement des cultures baisse'),1);
  step(g,30);assert.equal(count(notes,'Eau de cité : les soins ralentissent'),1,'annoncé une seule fois');assert.equal(water(g),0,'aucune eau créée');
  assert.match(row(g,'Cultures'),/Rendement 50 %/);assert.match(row(g,'Soins'),/Cadence 50 %/);assert.match(g.cityWater219.overview().summary,/L’eau manque/);
  // Rendement réel : la même ferme produit moitié moins qu'une ferme servie.
  const gain=game=>{game.resources.food=100;const eaten=game.population*L.foodPerPersonSecond*.25;game.economyTick(.25);return game.resources.food-100+eaten;};
  const dry=gain(g),wet=town(100);wet.economyTick(.25);powerOn(wet);const full=gain(wet);
  assert.ok(full>0);near(dry,full*R.crops.dryYield,'production de nourriture');
  // Le retour de l'eau rend le plein rendement ; l'annonce attend un retour durable.
  setWater(g,100);powerOn(g);const again=watch(g);g.economyTick(.25);
  assert.equal(g.cityWater219.yieldFactor(farms(g)[0],'food'),1);assert.equal(g.cityWater219.careFactor(),1);
  assert.equal(count(again,'Eau de cité : soins et cultures'),0,'une reprise ne rejoue aucune annonce');
});

test('suite de l’eau : la population passe avant les soins, les soins avant les cultures',()=>{
  const g=town(0),farm=farms(g)[0];
  const people=g.population*W215.perPersonSecond*.25,n=g.cityWater219.needs();
  // Juste de quoi servir la population et les soins : les cultures n'ont rien.
  setWater(g,people+n.care*.25);powerOn(g);g.economyTick(.25);
  assert.equal(g.cityWater215.stage(),0,'population servie');assert.equal(g.cityWater219.careFactor(),1,'soins servis');
  near(g.cityWater219.yieldFactor(farms(g)[0]||farm,'food'),R.crops.dryYield,'cultures à sec');near(water(g),0,'tout a été bu');
});

test('suite de l’eau : un puits se décide au dépôt, se paie, demande un chantier, puis remplit les citernes',()=>{
  const g=town(0),notes=watch(g),cost=W.wellCost(0);
  g.resources.stone=cost.stone-1;g.resources.scrap=500;g.resources.wood=500;
  assert.match(g.cityWater219.digQuote().reason,/Il faut/);assert.equal(g.cityWater219.dig().ok,false);
  g.resources.stone=500;
  const core=g.core(),x=g.player.x,y=g.player.y;g.player.x=core.x+C.TILE*40;g.player.y=core.y+C.TILE*40;
  assert.match(g.cityWater219.digQuote().reason,/dépôt/);g.player.x=x;g.player.y=y;
  assert.deepEqual(g.cityWater219.dig(),{ok:true});
  assert.equal(g.resources.stone,500-cost.stone);assert.equal(g.resources.scrap,500-cost.scrap);assert.equal(g.resources.wood,500-cost.wood);
  assert.equal(state(g).dig,R.well.digSeconds);assert.equal(g.cityWater219.wells(),0);assert.match(g.cityWater219.digQuote().reason,/déjà en chantier/);
  // Sauvegarde et reprise en plein chantier.
  step(g,30,1);const saved=g.serialize();assert.equal(saved.expansions127.modules.cityWater219.dig,R.well.digSeconds-30);
  assert.equal(g.restoreSave(JSON.parse(JSON.stringify(saved))),true);g.resources.food=300;powerOn(g);assert.deepEqual(state(g),saved.expansions127.modules.cityWater219);
  step(g,R.well.digSeconds-30,1);assert.equal(g.cityWater219.wells(),1);assert.equal(count(notes,'Puits en service'),1);
  near(g.cityWater219.wellFlow(),R.well.perSecond,'débit d’un puits');
  // Âge Ville : un seul puits permis.
  assert.equal(W.wellCap(g.tier.id),1);assert.match(g.cityWater219.digQuote().reason,/ne tient que 1 puits/);
  // Le puits sert la population d'une petite cité : la pénurie ne s'installe pas.
  const need=(g.population*W215.perPersonSecond+g.cityWater219.needs().care+g.cityWater219.needs().crops);
  assert.ok(R.well.perSecond>need,'un puits couvre une Ville naissante');
  step(g,60,1);assert.equal(g.cityWater215.stage(),0);assert.ok(water(g)>0);assert.ok(state(g).supplied>0);
  // Jamais au-delà de la capacité.
  setWater(g,F.RULES.waterCapacity);powerOn(g);const supplied=state(g).supplied;g.population;
  const farm=farms(g)[0];farm.siegeOffline=true;for(const u of g.units)u.dead=true;g.units=[];g.refreshMetrics(true);
  step(g,10,1);assert.ok(water(g)<=F.RULES.waterCapacity+1e-9);assert.ok(state(g).supplied-supplied<=10*g.population*W215.perPersonSecond+10*R.care.perSecond+1e-6,'un puits ne verse que dans la place libre');
  // Un âge plus tard, le second puits coûte le double.
  toAge(g,W215.startAge+2);g.resources.stone=g.resources.scrap=g.resources.wood=500;assert.equal(W.wellCap(g.tier.id),2);
  assert.deepEqual(g.cityWater219.dig(),{ok:true});assert.equal(g.resources.stone,500-2*R.well.cost.stone);
});

test('suite de l’eau : le seau se verse dans les citernes, au dépôt, sans perte ni création',()=>{
  const g=town(50);setWater(g,50,6);powerOn(g);
  const a=g.cityWater219.account();
  near(a.cisterns.water,50,'citernes');near(a.bucket.water,6,'seau');near(a.water,56,'une seule unité');assert.equal(a.bucket.capacity,F.RULES.bucketCapacity);
  assert.equal(a.capacity,F.RULES.waterCapacity+F.RULES.bucketCapacity);assert.deepEqual([a.troughs.count,a.barrels.count],[0,0]);
  assert.match(row(g,'Compte de l’eau'),/^56 \/ 128/);
  const core=g.core(),x=g.player.x,y=g.player.y;g.player.x=core.x+C.TILE*40;g.player.y=core.y+C.TILE*40;
  assert.match(g.cityWater219.pourQuote().reason,/dépôt ou une citerne/);assert.equal(g.cityWater219.pour().ok,false);near(water(g),50,'rien versé de loin');
  g.player.x=x;g.player.y=y;
  const result=g.cityWater219.pour();assert.equal(result.ok,true);near(result.amount,6,'tout le seau');
  near(water(g),56,'transfert exact');assert.equal(g.siege.carriedWater199(),0);near(g.cityWater219.account().water,56,'le total ne change pas');
  assert.match(g.cityWater219.pourQuote().reason,/seau de service est vide/);
  // Citernes presque pleines : seule la place libre est prise au seau.
  setWater(g,F.RULES.waterCapacity-2,5);powerOn(g);const partial=g.cityWater219.pour();near(partial.amount,2,'place libre');near(g.siege.carriedWater199(),3,'le reste demeure dans le seau');
  assert.match(g.cityWater219.pourQuote().reason,/pleines/);
});

test('suite de l’eau : faute d’ouvrier disponible, d’autres habitants partent, jamais le dernier de leur métier',()=>{
  const make=()=>{const g=campaign();build(g,'fireCistern',8,0);setWater(g,0);toAge(g,W215.startAge);
    const Unit=g.units[0].constructor,core=g.core();
    g.units=['worker','soldier','soldier','soldier','medic'].map((kind,i)=>new Unit(g.nextId++,kind,core.x+60+i*14,core.y+90));g.refreshMetrics(true);g.resources.food=1e5;return g;};
  const alive=g=>g.units.filter(u=>!u.dead&&u.health>0),kinds=g=>alive(g).map(u=>u.kind).sort().join(',');
  const until=(g,seconds)=>step(g,seconds-g.cityWater215.snapshot().dry,1);
  const g=make(),notes=watch(g),lost=g.stats.unitsLost,newest=Math.max(...g.units.filter(u=>u.kind==='soldier').map(u=>u.id));
  until(g,W215.departSeconds+1);
  assert.equal(kinds(g),'medic,soldier,soldier,worker','le dernier ouvrier reste ; un fusilier part');
  assert.equal(alive(g).some(u=>u.id===newest),false,'le dernier arrivé part le premier');
  assert.equal(count(notes,'Pénurie d’eau : un fusilier a quitté la cité.'),1);assert.equal(g.stats.unitsLost,lost,'un départ n’est pas une perte au combat');
  assert.equal(g.cityWater215.snapshot().left,1);
  g.updateUnits(.04);assert.equal(g.units.length,4,'le moteur écarte l’habitant parti');
  const saved=g.serialize();assert.equal(saved.units.length,4);assert.equal(g.restoreSave(JSON.parse(JSON.stringify(saved))),true);g.resources.food=1e5;
  until(g,W215.departSeconds+W215.departInterval+1);assert.equal(kinds(g),'medic,soldier,worker');
  until(g,W215.deathWarnSeconds-1);assert.equal(kinds(g),'medic,soldier,worker','ni le dernier fusilier, ni le dernier secouriste, ni le dernier ouvrier');
  // Campagne d'avant : seuls les ouvriers partent, comme à la deuxième tranche.
  const old=make(),data=old.serialize();delete data.expansions127.modules.cityWater219;
  assert.equal(old.restoreSave(data),true);old.resources.food=1e5;assert.equal(old.cityWater219.active(),false);assert.equal(old.cityWater215.active(),true);
  until(old,W215.deathWarnSeconds-1);assert.equal(kinds(old),'medic,soldier,soldier,soldier,worker');
});

test('suite de l’eau : le rationnement se paie en rendement des cultures, en moral seulement sans culture',()=>{
  const g=town(100,L.startAge),farm=farms(g)[0];
  assert.match(g.cityLaws217.overview().rows.find(r=>r.label==='Rationnement de l’eau').value,/Prix : rendement des cultures −20 %/);
  assert.match(g.cityLaws217.actions().find(a=>a.id==='enact-waterRation').description,/rendement des cultures/);
  assert.deepEqual(g.cityLaws217.change('waterRation'),{ok:true});step(g,L.delaySeconds);powerOn(g);setWater(g,100);powerOn(g);
  assert.equal(g.cityLaws217.inForce('waterRation'),true);assert.equal(g.cityWater219.rationOnCrops(),true);
  near(g.cityWater219.needs().crops,farm.def.production.food*R.crops.perFood*L.waterRation.waterFactor,'les cultures sont rationnées aussi');
  g.economyTick(.25);powerOn(g);assert.equal(g.cityWater219.yieldFactor(farms(g)[0],'food'),R.crops.rationYield);
  g.resources.food=300;const morale=g.morale=60;step(g,20);powerOn(g);
  near(g.morale,morale+20*.08,'aucun prix en moral tant que des cultures produisent');
  assert.match(row(g,'Cultures'),/Rendement 80 %/);
  // Sans culture en service, la loi garde son prix en moral.
  farms(g)[0].siegeOffline=true;assert.equal(g.cityWater219.rationOnCrops(),false);
  g.resources.food=300;const low=g.morale=60;step(g,20);near(g.morale,low+20*(.08-L.waterRation.moraleDrain),'prix en moral sans culture');
});

test('suite de l’eau : une ancienne campagne reste inchangée et garde sa forme inactive en sauvegarde',()=>{
  const g=town(100),data=g.serialize();delete data.expansions127.modules.cityWater219;
  assert.equal(g.restoreSave(data),true);powerOn(g);g.resources.food=300;
  assert.equal(g.cityWater219.active(),false);assert.equal(g.cityWater215.active(),true);assert.deepEqual(state(g),none,'forme inactive écrite');
  const people=g.population*W215.perPersonSecond,before=water(g);g.economyTick(.25);
  near(before-water(g),people*.25,'seule la population puise');
  const farm=farms(g)[0];assert.equal(g.cityWater219.yieldFactor(farm,'food'),1);assert.equal(g.cityWater219.careFactor(),1);
  assert.deepEqual(g.cityWater219.actions(),[]);assert.equal(g.cityWater219.dig().ok,false);assert.equal(g.cityWater219.pour().ok,false);
  assert.equal(g.cityWater219.rationPrice(),null);assert.equal(g.cityWater219.rationOnCrops(),false);assert.equal(g.cityWater219.widerDepartures(),false);
  setWater(g,0);powerOn(g);step(g,30);assert.equal(g.cityWater219.yieldFactor(farms(g)[0],'food'),1,'pénurie sans effet sur les fermes d’une ancienne campagne');
  assert.match(g.cityWater219.overview().rows[0].value,/Non suivie/);
  // Une nouvelle campagne lancée ensuite la suit de nouveau.
  g.startNew('standard','17117');g.campaignIntro132?.skip?.();assert.equal(g.cityWater219.active(),true);assert.deepEqual(state(g),{...none,active:true,network:true});
});

test('suite de l’eau : un facteur saisonnier borne l’apport des puits et les besoins, sans être sauvegardé',()=>{
  const g=town(100),data=g.serialize();data.expansions127.modules.cityWater219={version:1,active:true,wells:1,dig:0,supplied:0};
  assert.equal(g.restoreSave(data),true);powerOn(g);
  const base=g.cityWater219.needs();near(g.cityWater219.wellFlow(),R.well.perSecond,'sans saison');
  assert.equal(g.cityWater219.seasonal('été'),false);assert.equal(g.cityWater219.seasonal(()=>({source:.5,need:1.5})),true);
  near(g.cityWater219.wellFlow(),R.well.perSecond*.5,'puits en saison sèche');near(g.cityWater219.needs().crops,base.crops*1.5,'cultures');near(g.cityWater219.needs().care,base.care*1.5,'soins');
  assert.match(row(g,'Saison'),/×0,5/);
  g.cityWater219.seasonal(()=>({source:99,need:-4}));assert.deepEqual(g.cityWater219.factors(),{source:R.factorRange[1],need:R.factorRange[0]});
  g.cityWater219.seasonal(()=>{throw Error('panne');});assert.deepEqual(g.cityWater219.factors(),{source:1,need:1});
  g.cityWater219.seasonal(()=>({source:.5}));assert.deepEqual(g.cityWater219.factors(),{source:.5,need:1});
  assert.deepEqual(Object.keys(state(g)).sort(),['active','dig','supplied','version','wells']);
  assert.equal(g.cityWater219.seasonal(null),true);near(g.cityWater219.wellFlow(),R.well.perSecond,'facteur retiré');
});

test('suite de l’eau : le module ne tire aucun hasard et ne touche l’eau que par le moteur du siège',()=>{
  const source=fs.readFileSync(path.join(__dirname,'../src/city-water219.js'),'utf8');
  for(const forbidden of ['Math.random','.random.','localStorage','Date.now','setTimeout','water+=','.water=','.water ='])assert.equal(source.includes(forbidden),false,forbidden);
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  assert.ok(html.indexOf('src/city-water215.js')>0&&html.indexOf('src/city-laws217.js')<html.indexOf('src/city-water219.js')&&html.indexOf('src/city-water215.js')<html.indexOf('src/city-water219.js'),'chargé après l’eau de cité et les lois');
  assert.ok(html.indexOf('src/expansion-kit.js')<html.indexOf('src/city-water219.js'));
  assert.ok(fs.readFileSync(path.join(__dirname,'../sw.js'),'utf8').includes('"src/city-water219.js"'));
  const ui=fs.readFileSync(path.join(__dirname,'../src/expansion-ui.js'),'utf8');
  assert.ok(ui.includes("cityWater219:'cityWater219'")&&ui.includes("cityWater219:'Puits et usages de l’eau'"));
});

// Relecture de la PR 50 : priorité de la population en pénurie, cultures réellement en production.
const wells=(g,n)=>{const data=g.serialize();data.expansions127.modules.cityWater219={version:1,active:true,wells:n,dig:0,supplied:0};assert.equal(g.restoreSave(data),true);g.resources.food=100;powerOn(g);};

test('suite de l’eau : citernes vides, l’eau du puits sert la population avant les soins et les cultures',()=>{
  const g=town(0);build(g,'farm',14,6);build(g,'farm',8,12);build(g,'farm',14,12);wells(g,1);
  const people=g.population*W215.perPersonSecond,n=g.cityWater219.needs(),flow=g.cityWater219.wellFlow();
  assert.equal(farms(g).length,4);assert.ok(people>0&&flow>people+n.care,'le puits couvre la population et les soins');assert.ok(n.care+n.crops>flow,'soins et cultures demandent plus que le puits');
  for(let i=0;i<40;i++){g.resources.food=100;g.economyTick(.25);powerOn(g);}
  assert.equal(g.cityWater215.stage(),0,'la population boit l’eau du puits : aucune pénurie');assert.equal(g.serialize().expansions127.modules.cityWater215.dry,0);
  assert.equal(g.cityWater219.careFactor(),1,'les soins passent ensuite');
  // Les cultures n'ont que le reste du débit.
  near(g.cityWater219.yieldFactor(farms(g)[0],'food'),W.served((flow-people-n.care)/n.crops,R.crops.dryYield),'reste aux cultures');
  near(water(g),0,'tout est bu');near(state(g).supplied,flow*10,'rien d’autre que le débit du puits');
});

test('suite de l’eau : un producteur de nourriture arrêté ne boit pas et ne déplace pas le prix du rationnement',()=>{
  const g=town(100,L.startAge),farm=farms(g)[0];farm.siegeOffline=true;
  const plant=build(g,'rationPlant',14,10),need=()=>g.cityWater219.needs().crops,full=plant.def.production.food*R.crops.perFood;
  g.resources.food=100;g.resources.fuel=50;plant.powered=true;near(need(),full,'cuisine alimentée');
  // Sans courant.
  plant.powered=false;plant.powerShare=0;near(need(),0,'sans courant');plant.powered=true;
  // Sans carburant.
  g.resources.fuel=0;near(need(),0,'sans carburant');g.resources.fuel=50;
  // Stock plein.
  g.resources.food=g.storage;near(need(),0,'stock plein');assert.match(row(g,'Cultures'),/Aucune culture en service/);g.resources.food=100;near(need(),full,'de nouveau en production');
  // Arrêtée, elle ne paie aucun rendement : la loi garde son prix en moral.
  assert.deepEqual(g.cityLaws217.change('waterRation'),{ok:true});step(g,L.delaySeconds);setWater(g,100);powerOn(g);
  const again=[...g.world.buildings.values()].find(b=>b.type==='rationPlant');farms(g)[0].siegeOffline=true;
  g.resources.food=100;g.resources.fuel=50;again.powered=true;assert.equal(g.cityWater219.rationOnCrops(),true);
  g.resources.fuel=0;assert.equal(g.cityWater219.rationOnCrops(),false,'aucune culture ne produit');
  assert.match(g.cityWater219.rationPrice(),/^moral /);
  const before=water(g),morale=g.morale=60;step(g,20);
  near(g.morale,morale+20*(.08-L.waterRation.moraleDrain),'prix en moral : aucun rendement n’est payé');
  near(before-water(g),20*(g.population*W215.perPersonSecond*L.waterRation.waterFactor+g.cityWater219.needs().care),'la cuisine arrêtée ne boit rien');
});

// ——— Puits du monde, réseau, bidons et niveaux visibles (K28) ———
const copy=v=>JSON.parse(JSON.stringify(v));
const editWater=(g,fn)=>{const data=copy(g.serialize());fn(data.expansions127.modules.cityWater219,data);assert.equal(g.restoreSave(data),true);g.resources.food=300;powerOn(g);};
const rich=g=>{for(const k of['stone','scrap','wood'])g.resources[k]=1000;};
const site=(gx,gy,stage='up',hits=0)=>({gx,gy,stage,hits});
// Places libres d'un puits, du plus près au plus loin du dépôt.
function places(g,count,from=5){
  const c=g.core(),cx=C.grid(c.x),cy=C.grid(c.y),out=[];
  for(let r=from;r<R.well.reach&&out.length<count;r+=3)for(let y=-r;y<=r;y+=3)for(let x=-r;x<=r;x+=3)if(out.length<count&&Math.max(Math.abs(x),Math.abs(y))===r&&g.cityWater219.siteQuote(cx+x,cy+y).ok)out.push({gx:cx+x,gy:cy+y});
  assert.equal(out.length,count);return out;
}

test('puits du monde : places, réseau et bidons validés strictement, absents des sauvegardes antérieures',()=>{
  assert.ok(Object.isFrozen(R.network)&&Object.isFrozen(R.haul)&&R.network.share>0&&R.network.share<1&&R.well.health>0);
  const old={version:1,active:true,wells:2,dig:0,supplied:5};assert.deepEqual(Object.keys(W.validate(old)),Object.keys(old),'rien n’est ajouté à une sauvegarde antérieure');
  const max=Math.max(...R.well.caps),ok={...old,network:true,sites:[site(40,40),site(50,50,'down'),site(60,60,'dig',12)],dig:4,tank:{vehicle:9,water:3}};
  assert.deepEqual(W.validate(ok),ok);const kept=W.validate(ok);kept.sites[0].hits=9;assert.equal(ok.sites[0].hits,0,'copie');
  for(const bad of [{...ok,network:false},{...ok,sites:[]},{...ok,sites:{}},{...ok,dig:0},{...ok,sites:[site(40,40),site(41,41)]},{...ok,sites:[site(40.5,40)]},{...ok,sites:[site(0,40)]},{...ok,sites:[site(C.LOCAL_MAP217.tiles-1,40)]},
    {...ok,sites:[site(40,40,'neuf')]},{...ok,sites:[site(40,40,'up',R.well.health)]},{...ok,sites:[site(40,40,'down',3)]},{...ok,sites:[{...site(40,40),extra:1}]},{...ok,sites:[site(40,40),site(44,40),site(48,40)]},
    {...ok,dig:4,sites:[site(40,40,'dig'),site(44,40,'dig')]},{...ok,dig:0,wells:max,sites:[site(40,40,'down')]},{...ok,tank:{vehicle:9,water:0}},{...ok,tank:{vehicle:9,water:R.haul.capacity+1}},{...ok,tank:{vehicle:0,water:1}},{...ok,tank:null},
    {...none,network:true},{...none,sites:[site(40,40,'down')]},{...none,tank:{vehicle:1,water:1}}])assert.throws(()=>W.validate(bad),/Suite de l’eau/,JSON.stringify(bad));
});

test('puits du monde : posé à la case choisie par le geste du catalogue, sa place est réservée',()=>{
  const g=town(50),A=g.cityWater219,[p]=places(g,1,9);rich(g);
  const dig=A.actions().find(a=>a.id==='dig');assert.equal(dig.disabled,false);assert.equal(dig.close,true);
  assert.equal(dig.run().ok,true);assert.equal(g.selectedBuild,'cityWater219:dig');assert.equal(g.resources.stone,1000,'rien n’est payé avant la pose');
  assert.equal(g.isLineWall(C.BUILDINGS[g.selectedBuild]),false);
  // Case occupée par le dépôt : refus, geste gardé, rien de payé.
  assert.equal(g.placeOne(g.selectedBuild,C.grid(g.core().x),C.grid(g.core().y),0),false);assert.equal(g.selectedBuild,'cityWater219:dig');assert.equal(g.resources.stone,1000);
  const far=A.siteQuote(C.grid(g.core().x)+R.well.reach+2,C.grid(g.core().y));assert.equal(far.ok,false);assert.match(far.reason,/emprise de la cité/);
  assert.equal(g.placeOne(g.selectedBuild,p.gx+1,p.gy+1,0),true);assert.equal(g.selectedBuild,null);assert.equal(g.resources.stone,1000-R.well.cost.stone);
  assert.deepEqual(A.sites(),[{...p,stage:'dig',hits:0}]);
  for(const [x,y]of[[0,0],[1,1]]){const r=g.world.placement(C.BUILDINGS.perimeterLight,p.gx+x,p.gy+y,0);assert.equal(r.valid,false);assert.match(r.reason,/Emprise d’un puits/);}
  assert.equal(A.siteQuote(p.gx+1,p.gy).ok,false,'deux puits ne se chevauchent pas');
  step(g,R.well.digSeconds,1);assert.equal(A.wells(),1);assert.equal(A.sites()[0].stage,'up');
  const saved=copy(g.serialize());assert.equal(g.restoreSave(copy(saved)),true);assert.deepEqual(state(g),saved.expansions127.modules.cityWater219);
  assert.equal(g.world.placement(C.BUILDINGS.perimeterLight,p.gx,p.gy,0).valid,false,'réservée après la reprise');
  // Renoncer rend la main sans rien coûter.
  toAge(g,W215.startAge+2);rich(g);assert.equal(A.actions().find(a=>a.id==='dig').run().ok,true);g.cancelPlacement();assert.equal(g.selectedBuild,null);assert.equal(g.resources.stone,1000);
});

test('puits du monde : la horde l’abat pendant l’assaut, il cesse de verser et se relève au dépôt',()=>{
  const g=town(0),A=g.cityWater219,[p]=places(g,1,9),notes=watch(g);
  editWater(g,s=>{s.wells=1;s.sites=[site(p.gx,p.gy)];});near(A.wellFlow(),R.well.perSecond);
  g.zombies=[];g.units=[];const calm=g.phase,x=(p.gx+1)*C.TILE,y=(p.gy+2)*C.TILE+8;
  assert.equal(g.spawnZombie('walker'),true);const z=g.zombies.at(-1);Object.assign(z,{x,y,lastX:x,lastY:y});g.rebuildBuckets();
  const bite=n=>{for(let i=0;i<n&&A.wells();i++){z.x=x;z.y=y;z.attackCooldown=0;g.updateZombies(.001);}};
  assert.notEqual(calm,'assault');bite(30);assert.equal(A.sites()[0].hits,0,'hors assaut, aucun coup');
  g.phase='assault';g.phaseTime=1e6;bite(3);const hits=A.sites()[0].hits;assert.ok(hits>0,'coups reçus');assert.equal(count(notes,'Puits attaqué'),1);
  assert.equal(copy(state(g)).sites[0].hits,hits,'les coups sont sauvegardés');
  bite(4000);assert.equal(A.wells(),0);assert.deepEqual(A.sites(),[{...p,stage:'down',hits:0}]);assert.equal(A.wellFlow(),0);assert.equal(count(notes,'Puits détruit'),1);assert.deepEqual(A.targets(),[],'des ruines ne sont plus attaquées');
  // Le calme revenu, l'emplacement perdu compte dans le plafond : on le relève au prix du premier puits.
  g.phase=calm;g.zombies=[];g.player.x=g.core().x;g.player.y=g.core().bottom+20;rich(g);assert.match(A.digQuote().reason,/Relevez d’abord/);
  const act=A.actions().find(a=>a.id==='rebuild');assert.equal(act.disabled,false,act.reason);assert.deepEqual(act.run(),{ok:true});
  assert.equal(g.resources.stone,1000-R.well.cost.stone);assert.equal(A.sites()[0].stage,'dig');step(g,R.well.digSeconds,1);assert.equal(A.wells(),1);near(A.wellFlow(),R.well.perSecond);
});

test('puits du monde : une sauvegarde à puits sans place garde son débit et ne perd aucun puits',()=>{
  const g=town(0,C.CITY_TIERS.length-1),A=g.cityWater219;wells(g,3);
  assert.deepEqual(Object.keys(state(g)),['version','active','wells','dig','supplied']);near(A.wellFlow(),3*R.well.perSecond);
  assert.deepEqual(A.targets(),[],'sans place, aucun puits n’est attaquable');assert.deepEqual(A.remote(),[],'sans règle de réseau');
  const supplied=state(g).supplied;step(g,10);near(state(g).supplied-supplied,3*R.well.perSecond*10,'débit inchangé');
  // Situer un puits est gratuit, facultatif et ne change ni le nombre ni le débit.
  rich(g);assert.equal(A.actions().find(a=>a.id==='settle').run().ok,true);const [p]=places(g,1,9);assert.equal(g.placeOne(g.selectedBuild,p.gx+1,p.gy+1,0),true);
  assert.equal(g.resources.stone,1000);assert.equal(A.wells(),3);near(A.wellFlow(),3*R.well.perSecond);assert.deepEqual(A.sites(),[{...p,stage:'up',hits:0}]);assert.equal(A.targets().length,1);
  assert.match(row(g,'Puits d’avant'),/2 sans place/);
});

test('réseau : loin de tout point d’eau, une ferme ne reçoit que la moitié de son eau ; un puits proche la sert',()=>{
  const g=town(100),A=g.cityWater219,tank=[...g.world.buildings.values()].find(b=>b.type==='fireCistern'),near20=farms(g)[0];
  const far=build(g,'farm',8,44);powerOn(g);step(g,1);assert.deepEqual(A.remote().map(b=>b.id),[far.id]);assert.match(row(g,'Réseau'),/1 bâtiment trop loin : Ferme/);
  const one=far.def.production.food*R.crops.perFood;near(A.needs().crops,one*(1+R.network.share),'demande réduite');
  const people=g.population*W215.perPersonSecond,before=water(g);step(g,10);near(before-water(g),10*(people+A.needs().care+A.needs().crops),'l’eau non livrée reste aux citernes');
  near(A.yieldFactor(near20,'food'),1);near(A.yieldFactor(far,'food'),W.served(R.network.share,R.crops.dryYield));
  // Un puits debout près d'elle la sert pleinement ; détruit, il ne sert plus.
  const at={gx:C.grid(far.x)+8,gy:C.grid(far.y)};editWater(g,s=>{s.wells=1;s.sites=[site(at.gx,at.gy)];});step(g,1);assert.deepEqual(A.remote(),[]);
  editWater(g,s=>{s.wells=0;s.sites[0].stage='down';});step(g,1);assert.equal(A.remote().length,1);
  // Une clinique éloignée soigne moins vite ; sans règle de réseau, rien ne change.
  const clinic=build(g,'clinic',-9,44);clinic.powered=true;step(g,1);near(A.careFactor(clinic),W.served(R.network.share,R.care.dryFactor));near(A.careFactor(),1);
  editWater(g,s=>{delete s.network;});step(g,1);assert.deepEqual(A.remote(),[]);assert.ok(tank);
});

test('élevage : les bidons du véhicule portent l’eau des citernes, exactement, et se perdent avec lui',()=>{
  const g=town(50),A=g.cityWater219,notes=watch(g);assert.equal(A.loadQuote().ok,false);assert.equal(A.haul(),null);
  const c=g.core(),park=extra=>editWater(g,(s,d)=>{d.expeditions.vehicle={id:d.nextId++,x:c.x+150,y:c.y+100,health:300,fuel:10,angle:0,driving:false,cargo:C.makeBag()};d.expeditions.stats.built++;d.player.x=c.x+75;d.player.y=c.y+60;extra?.(s,d);});
  park();const v=g.expeditions.car(),q=A.loadQuote();assert.equal(q.ok,true,q.reason);
  const before=water(g),load=A.load();assert.equal(load.ok,true);near(load.amount,Math.min(R.haul.capacity,g.worldEvolution.vehicleProfile().cargo*R.haul.trunk,before));near(water(g),before-load.amount,'ce qui part des citernes');
  assert.deepEqual(state(g).tank,{vehicle:v.id,water:load.amount});near(A.account().cans.water,load.amount);assert.match(A.loadQuote().reason,/pleins/);
  near(A.unload(3),3);near(A.haul().water,load.amount-3);near(A.unload(1e6),load.amount-3);assert.equal(A.unload(5),0);assert.equal(Object.hasOwn(state(g),'tank'),false);assert.equal(Object.hasOwn(A.account(),'cans'),false);
  assert.equal(A.load().ok,true);const kept=water(g);
  // Véhicule détruit : l'eau est perdue, annoncée, et ne revient nulle part.
  Object.assign(g.expeditions.car(),{health:0,fuel:0,cargo:C.makeBag()});step(g,.01,.01);assert.equal(Object.hasOwn(state(g),'tank'),false);assert.ok(water(g)<=kept,'rien ne revient aux citernes');assert.equal(count(notes,'Véhicule perdu'),1);
});

test('élevage : les bidons se vident dans l’abreuvoir d’un enclos, véhicule garé à côté',()=>{
  const H=require('./helpers/husbandry191.cjs'),{g,pen}=H.build(),HR=C.Husbandry191Rules;
  const put=(dx,dy,amount)=>{const d=copy(g.serialize());d.expeditions.vehicle={id:d.nextId++,x:d.player.x,y:d.player.y,health:300,fuel:10,angle:0,driving:false,cargo:C.makeBag()};d.expeditions.stats.built++;
    d.frontier.car={id:d.expeditions.vehicle.id,x:g.frontier.position().x+dx,y:g.frontier.position().y+dy,a:0,driving:false};d.expansions127.modules.cityWater219={...W.fresh(),tank:{vehicle:d.expeditions.vehicle.id,water:amount}};assert.equal(g.restoreSave(d),true);g.paused=false;g.activeOverlay=null;};
  put(0,R.haul.reach+30,30);assert.match(g.husbandry191.quote('water-vehicle',pen.id).reason,/Garez le véhicule/);
  put(0,4,HR.stockCapacity);const before=g.husbandry191.view().pens[0].water,q=g.husbandry191.quote('water-vehicle',pen.id);assert.equal(q.ok,true,q.reason);
  assert.equal(g.husbandry191.begin('water-vehicle',pen.id).ok,true);H.finish(g);
  const after=g.husbandry191.view().pens[0].water,left=g.cityWater219.haul().water;assert.ok(after>before);assert.ok(Math.abs(after-before-(HR.stockCapacity-left))<.05,after+' / '+left);
});

test('eau visible : niveaux réels, lecture seule, même eau que les cours d’eau',()=>{
  const g=town([90,0]),A=g.cityWater219,[p,q,r]=places(g,3,9),S=globalThis.DeadwallWaterSurface219||require('../src/water-surface219.js');
  toAge(g,C.CITY_TIERS.length-1);editWater(g,s=>{s.wells=1;s.dig=30;s.sites=[site(p.gx,p.gy,'up',50),site(q.gx,q.gy,'dig'),site(r.gx,r.gy,'down')];});
  globalThis.DeadwallWaterSurface219=S;const before=JSON.stringify({...g.serialize(),timestamp:0});
  const view={left:0,top:0,right:1e6,bottom:1e6},own=g.depthEntries(view).filter(e=>e.kind==='cityWater219');assert.deepEqual(own.map(e=>e.id).sort(),['water219:well0','water219:well1','water219:well2']);
  // Contexte qui relève chaque appel : un tracé sans appel serait une panne avalée.
  let calls=0;const c=new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>{calls++;for(const v of a)if(typeof v==='number')assert.ok(Number.isFinite(v));return k==='createLinearGradient'?{addColorStop(){}}:undefined;},set:(t,k,v)=>{t[k]=v;return true;}});
  for(const e of own){calls=0;e.draw(c);assert.ok(calls>40,e.id+' '+calls);}
  const boxes=W.fpsBoxes(g,null),tank=[...g.world.buildings.values()].find(b=>b.type==='fireCistern'),V=A.waterView();assert.ok(boxes.length>20);assert.ok(boxes.every(b=>Object.values(b.box).every(Number.isFinite)));
  near(V.tanks[0].level,g.siege.presentationWaterRatio(tank));assert.equal(V.wells[0].stage,'up');
  A.seasonal(()=>({source:.5,need:1}));assert.ok(A.waterView().wells[0].level<V.wells[0].level,'nappe plus basse quand le puits verse moins');
  assert.equal(JSON.stringify({...g.serialize(),timestamp:0}),before,'aucune écriture');
  g.settings.quality='low';g.elapsed+=1;const low=A.sky();assert.equal(low.still,true);assert.equal(low.rain,0);
});

test('rupture : un point d’eau détruit fuit, montre les bâtiments touchés, et sa trace s’efface une fois relevé',()=>{
  const g=town(100),A=g.cityWater219,notes=watch(g),far=build(g,'farm',8,44);powerOn(g);const at={gx:C.grid(far.x)+8,gy:C.grid(far.y)};
  editWater(g,s=>{s.wells=1;s.sites=[site(at.gx,at.gy)];});step(g,1);assert.deepEqual(A.leaks(),[]);assert.equal(Object.hasOwn(state(g),'leaks'),false);const before=water(g);
  A.targets()[0].hit(R.well.health);near(water(g),before,'la fuite ne prend rien aux citernes');assert.equal(count(notes,'Rupture du réseau d’eau : 1 bâtiment à demi-eau'),1);
  const l=A.leaks()[0];assert.equal(l.kind,'well');assert.equal(l.seconds,R.leak.seconds);assert.deepEqual(l.dry.map(b=>b.id),[far.id]);assert.match(row(g,'Rupture'),/Puits : fuite encore .*1 bâtiment à demi-eau \(Ferme/);
  const view={left:0,top:0,right:1e6,bottom:1e6},own=g.depthEntries(view).filter(e=>e.id==='water219:leak0');assert.equal(own.length,1);let calls=0;const c=new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>{calls++;for(const v of a)if(typeof v==='number')assert.ok(Number.isFinite(v));},set:(t,k,v)=>{t[k]=v;return true;}});own[0].draw(c);assert.ok(calls>40);assert.ok(W.fpsBoxes(g,null).length>0);
  // Sèche, elle reste tant que la ferme en dépend ; relevé, le puits efface tout.
  step(g,R.leak.seconds+1);assert.equal(A.leaks()[0].seconds,0);assert.match(row(g,'Rupture'),/conduite à sec/);const kept=state(g).leaks;assert.equal(g.restoreSave(copy(g.serialize())),true);assert.deepEqual(state(g).leaks,kept);g.resources.food=300;powerOn(g);
  editWater(g,s=>{s.wells=1;s.sites[0].stage='up';});step(g,1);assert.deepEqual(A.leaks(),[]);
  // Citerne détruite : même trace ; démontée par le joueur, aucune.
  const tank=[...g.world.buildings.values()].find(b=>b.type==='fireCistern');g.destroyBuilding(tank);assert.equal(A.leaks()[0].kind,'cistern');step(g,R.leak.seconds+1);
  for(const leaks of [[],{},[{...kept[0],kind:'mur'}],[{...kept[0],seconds:R.leak.seconds+1}],[{...kept[0],right:0}],[{...kept[0],plus:1}],Array(R.leak.max+1).fill(kept[0])])assert.throws(()=>W.validate({...W.fresh(),leaks}),/Suite de l’eau/);
  assert.throws(()=>W.validate({...W.initial(),leaks:kept}),/Suite de l’eau/);
});
