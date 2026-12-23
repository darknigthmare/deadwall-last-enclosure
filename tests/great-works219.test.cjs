'use strict';
// Ouvrages de cité et ouvrage du monde (docs/GAME_BIBLE.md §8.4).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),G=require('../src/great-works219.js'),First=require('../src/great-works217.js'),Fallback=require('../src/fallback-order.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.GreatWorks219Rules,R1=C.GreatWorks217Rules,A=R.target,M=R.morale,TILE=C.TILE,root=path.join(__dirname,'..'),copy=v=>JSON.parse(JSON.stringify(v));
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-6,(m||'')+' : '+a+' ≠ '+b);
const ok=q=>assert.equal(q.ok,true,q.reason),api=g=>g.greatWorks219,saved=g=>g.serialize().expansions127.modules.greatWorks219;
const calm=g=>{g.phase='calm';g.phaseTime=1e6;return g;};
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
const RICH={wood:5000,scrap:5000,stone:5000,food:300,fuel:1000,ammo:100,medicine:10},stock=g=>{g.storage=20000;Object.assign(g.resources,RICH);};
const step=(g,seconds,dt=.25)=>{for(let t=0;t<seconds-1e-9;t+=dt)g.economyTick(dt);};
const snap=g=>JSON.stringify({...g.serialize(),timestamp:0});
function edit(g,fn){const data=copy(g.serialize());fn(data);assert.equal(g.restoreSave(data),true);g.refreshMetrics(true);stock(g);return calm(g);}
const toAge=(g,age)=>edit(g,d=>{d.urban.peakScore=Math.max(d.urban.peakScore,C.CITY_TIERS[age].requiredScore);d.urban.progression151={version:1,age};});
function city(age=R.startAge){
  const {g,doc}=bootDocument134();Fallback.install(g,doc);g.startNew('standard','17117');g.campaignIntro132?.skip?.();
  toAge(g,age);g.player.x=g.core().x+80;g.player.y=g.core().y;return g;
}
// Première emprise libre en spirale, à `from` cases au moins du dépôt.
function spot(g,id,from=8){
  const own=G.IDS.includes(id),W=own?api(g):g.greatWorks217,[w,h]=(own?R:R1).works[id].site.size,c=g.core(),cx=C.grid(c.x),cy=C.grid(c.y);
  for(let r=from;r<=R.site.reach;r+=2)for(let dy=-r;dy<=r;dy+=2)for(let dx=-r;dx<=r;dx+=2){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const gx=cx+dx-(w>>1),gy=cy+dy-(h>>1);if(W.siteQuote(id,gx,gy).ok)return{gx,gy};
  }
  throw Error('Aucune emprise pour '+id);
}
// Ouvrages achevés par la sauvegarde, sur une emprise réellement libre.
function finished(g,...ids){
  for(const id of ids){
    const p=spot(g,id),own=G.IDS.includes(id);
    edit(g,d=>{const s=d.expansions127.modules[own?'greatWorks219':'greatWorks217'];s.works[id]={steps:3,left:0,wave:0};s.sites[id]={...p,scar:0};});
    assert.equal((own?api(g):g.greatWorks217).done(id),true);
  }
  return g;
}
const rect=(g,id)=>{const t=(G.IDS.includes(id)?api(g):g.greatWorks217).sites()[id];return{left:t.gx*TILE,top:t.gy*TILE,right:(t.gx+t.w)*TILE,bottom:(t.gy+t.h)*TILE};};
function put(g,type,gx,gy){const B=g.core().constructor,b=new B(g.nextId++,type,gx,gy,0,1);b.progress=1;b.health=b.def.health;g.world.add(b);g.world.navigationVersion++;return b;}
// Gens et corps écartés : seuls les infectés posés agissent.
function assault(g){g.phase='assault';g.phaseTime=1e6;g.zombies=[];g.units=[];g.player.x=g.core().x;g.player.y=g.core().y;g.rebuildBuckets();}
function zombie(g,x,y){assert.equal(g.spawnZombie('walker'),true);const z=g.zombies.at(-1);Object.assign(z,{x,y,lastX:x,lastY:y,attackCooldown:0});return z;}

test('ouvrages 219 : règles gelées, ouvrages en tranches, points de vie pour toutes les cibles',()=>{
  const deep=o=>{assert.ok(Object.isFrozen(o));for(const v of Object.values(o))if(v&&typeof v==='object')deep(v);};deep(R);
  assert.equal(R.startAge,R1.startAge);assert.deepEqual(G.IDS.slice(0,4),['rampartWalk','greatDepot','drawbridge','convoyStation']);
  assert.deepEqual(Object.keys(R.health),[...First.IDS,...G.IDS.filter(id=>R.works[id].site.over!=='walls')]);
  for(const id of G.IDS){const w=R.works[id];assert.equal(w.steps.length,id==='colossalRampart'?4:3);assert.equal(w.site.heights.length,w.steps.length);for(const s of w.steps){assert.equal(s.seconds,60);const n=Object.values(s.cost).reduce((a,b)=>a+b,0);assert.ok(n>=1200&&n<=1800,id+' '+n);for(const k of Object.keys(s.cost))assert.ok(C.RESOURCE_KEYS.includes(k));}}
});

test('ouvrages 219 : état validé strictement, absent des anciennes sauvegardes = inactif',()=>{
  assert.deepEqual(G.validate(undefined),G.initial());assert.equal(G.initial().active,false);assert.deepEqual(G.validate(G.fresh()),G.fresh());
  const good=G.fresh();good.works.drawbridge={steps:3,left:0,wave:4};good.sites.drawbridge={gx:20,gy:20,scar:0};good.works.convoyStation={steps:1,left:20,wave:5};good.sites.convoyStation={gx:40,gy:40,scar:3};good.hits.belfry=12.5;good.raised=88;good.cut=true;
  assert.deepEqual(G.validate(copy(good)),good);
  // Un ouvrage ajouté à la table plus tard manque dans une sauvegarde : il part de zéro.
  const early=copy(good);delete early.works.greatDepot;delete early.sites.greatDepot;delete early.hits.greatDepot;assert.deepEqual(G.validate(early),good);
  const bad=fn=>{const s=copy(good);fn(s);assert.throws(()=>G.validate(s),/Ouvrages de cité 219 invalides/,String(fn));};
  for(const raw of [null,[],'x',{}])assert.throws(()=>G.validate(raw),/219 invalides/);
  for(const fn of [s=>{s.version=2;},s=>{s.active=1;},s=>{s.active=false;},s=>{s.ground=false;},s=>{s.extra=1;},s=>{delete s.cut;},s=>{s.works.tour={steps:0,left:0,wave:null};},s=>{s.works.drawbridge.steps=4;},
    s=>{s.works.drawbridge.steps=2;},s=>{s.sites.drawbridge=null;},s=>{s.sites.convoyStation={gx:20,gy:21,scar:0};},s=>{s.hits.belfry=R.health.belfry;},s=>{s.hits.belfry=-1;},s=>{s.hits.belfry=NaN;},s=>{s.hits.tour=1;},s=>{s.raised=0;},s=>{s.raised='88';},s=>{s.cut=1;}])bad(fn);
});

test('ouvrages 219 : script publié, module enregistré, aucun hasard ni ressource créée',()=>{
  const html=read('index.html');assert.ok(html.indexOf('src/great-works217.js')>0&&html.indexOf('src/great-works217.js')<html.indexOf('src/great-works219.js'));assert.ok(html.indexOf('src/breach217.js')<html.indexOf('src/great-works219.js'));
  assert.ok(read('sw.js').includes('"src/great-works219.js"'));assert.ok(read('src/expansion-kit.js').includes("'greatWorks219'"));assert.equal(read('src/expansion-ui.js').match(/greatWorks219/g).length,5);
  for(const f of ['Math.random','.random','localStorage','Date.now','performance.now','setTimeout','C.add(','C.spend(','resources.','new Building'])assert.equal(read('src/great-works219.js').includes(f),false,f);
});

test('ouvrages 219 : actif en campagne neuve, fermé avant l’âge, chantier par tranches et reprise',()=>{
  const g=city(R.startAge-1),W=api(g);
  assert.equal(W.active(),true);assert.equal(W.open(),false);assert.deepEqual(W.actions(),[]);for(const id of G.IDS)assert.match(W.launch(id).reason,/viendront/);
  assert.deepEqual(saved(g),G.fresh());toAge(g,R.startAge);assert.equal(W.open(),true);assert.equal(W.actions().filter(a=>a.id.startsWith('launch-')).length,G.IDS.length);
  assert.match(W.launch('greatDepot').reason,/emprise/);
  // Les emprises des deux modules se réservent l'une contre l'autre.
  const b=spot(g,'belfry');ok(g.greatWorks217.place('belfry',b.gx,b.gy));assert.equal(W.siteQuote('greatDepot',b.gx,b.gy).ok,false);
  const p=spot(g,'greatDepot');assert.equal(W.choose('greatDepot').ok,true);assert.equal(g.selectedBuild,'greatWorks219:greatDepot');
  assert.equal(g.placeOne(g.selectedBuild,p.gx+3,p.gy+2),true);assert.deepEqual(W.sites().greatDepot,{...p,scar:0,w:6,h:5});assert.equal(g.selectedBuild,null);
  assert.equal(g.world.placement(C.BUILDINGS.woodWall,p.gx,p.gy,0).reason,'Emprise d’un grand ouvrage');assert.equal(g.greatWorks217.siteQuote('necropolis',p.gx,p.gy).ok,false);
  // Une tranche paie son coût exact, se construit, et attend la nuit suivante.
  for(let k=0;k<3;k++){
    stock(g);const cost=R.works.greatDepot.steps[k].cost;ok(W.launch('greatDepot'));for(const key of Object.keys(RICH))near(g.resources[key],RICH[key]-(cost[key]||0),key);
    if(k===1){step(g,10);assert.equal(g.restoreSave(copy(g.serialize())),true);calm(g);near(saved(g).works.greatDepot.left,50,'reprise en plein chantier');step(g,50);}else step(g,60);
    assert.equal(W.steps('greatDepot'),k+1);assert.equal(W.pooled(),k===2,'aucun effet avant la dernière');if(k<2)assert.match(W.launch('greatDepot').reason,/par nuit/);g.wave++;
  }
  assert.match(W.line(),/Grand dépôt achevé/);assert.match(W.overview().summary,/Achevés : Grand dépôt/);
});

test('ouvrages 219 : la horde s’en détourne, huit attaquants au plus, la tranche haute tombe et se repaie',()=>{
  const g=finished(city(),'greatDepot'),W=api(g),notes=watch(g),r=rect(g,'greatDepot'),def=C.ENEMIES.walker,hit=def.damage*g.difficulty.enemyDamage,y=(r.top+r.bottom)/2;
  ok({ok:g.hostileLineClear({x:r.left-40,y},{x:r.left,y},false),reason:'terrain dégagé à l’ouest'});
  const crew=g.units;
  // Au calme, aucun infecté n'y prend garde.
  zombie(g,r.left-10,y);g.updateZombies(.05);assert.equal(W.wear('greatDepot'),0);
  assault(g);const z=zombie(g,r.left-60,y),x0=z.x;g.updateZombies(.1);assert.ok(z.x>x0,'il oblique vers l’ouvrage');assert.equal(W.wear('greatDepot'),0);
  const far=zombie(g,r.left-(A.reach+1)*TILE,y);assert.equal(W.engage(far,def,.1,35),false,'hors d’un pas d’infectés, rien');
  // Douze infectés au contact, par la vraie boucle : huit frappent.
  g.zombies=[];for(let i=0;i<12;i++)zombie(g,r.left-8,r.top+10+i*12);
  g.updateZombies(.01);near(W.hits().greatDepot,A.attackers*hit);assert.equal(notes.filter(n=>/la horde frappe l’ouvrage/.test(n)).length,1);
  assert.ok(W.wear('greatDepot')>0);assert.match(W.line(),/frappés — Grand dépôt/);
  // Dégâts gardés par une reprise en plein assaut.
  const mid=copy(g.serialize());assert.equal(mid.expansions127.modules.greatWorks219.hits.greatDepot,W.hits().greatDepot);
  // À zéro : une tranche de moins, plus d'effet, les réserves des districts perdues avec elle.
  let lost=0;g.districtCommand219={...g.districtCommand219,forfeit:()=>{lost++;return{wood:50,scrap:0,stone:10};}};
  for(let i=0;i<4000&&W.steps('greatDepot')===3;i++){for(const q of g.zombies)q.attackCooldown=0;g.updateZombies(.001);}
  assert.equal(W.steps('greatDepot'),2);assert.equal(W.pooled(),false);assert.ok(W.hits().greatDepot<A.attackers*hit);assert.equal(lost,1);assert.ok(notes.some(n=>/tranche 3 détruite.*60 unités/.test(n)));
  // Seconde chute : l'ouvrage n'agissait déjà plus, rien d'autre n'est perdu.
  for(let i=0;i<4000&&W.steps('greatDepot')===2;i++){for(const q of g.zombies)q.attackCooldown=0;g.updateZombies(.001);}
  assert.equal(W.steps('greatDepot'),1);assert.equal(lost,1);
  // Matin : la tranche qui a tenu est reprise ; la tranche détruite se repaie.
  g.zombies=[];g.phase='aftermath';step(g,.25);assert.equal(W.hits().greatDepot,0);calm(g);g.wave++;g.units=crew;g.player.x=g.core().x+80;
  stock(g);ok(W.launch('greatDepot'));near(g.resources.stone,RICH.stone-R.works.greatDepot.steps[1].cost.stone);
});

test('ouvrages 219 : le beffroi peut être rasé ; un mur met l’ouvrage à l’abri ; règle absente si inactive',()=>{
  const g=finished(city(),'belfry'),r=rect(g,'belfry'),y=(r.top+r.bottom)/2,W=api(g);
  g.refreshMetrics(true);const signature=g.signature;assault(g);
  const z=zombie(g,r.left-40,y),gx=C.grid(r.left-20),wall=put(g,'woodWall',gx,C.grid(y));
  assert.equal(z.x<wall.left,true);g.updateZombies(.05);assert.equal(W.hits().belfry,0,'mur entre les deux');g.world.remove(wall);
  g.zombies=[];for(let i=0;i<8;i++)zombie(g,r.left-8,r.top+8+i*14);
  for(let i=0;i<4000&&g.greatWorks217.steps('belfry')===3;i++){for(const q of g.zombies)q.attackCooldown=0;g.updateZombies(.001);}
  assert.equal(g.greatWorks217.steps('belfry'),2);assert.equal(g.greatWorks217.done('belfry'),false);assert.equal(g.greatWorks217.signature(),0);assert.ok(g.signature<signature);
  // Jusqu'au sol : l'ouvrage n'est plus une cible, l'état reste valide.
  while(g.greatWorks217.steps('belfry'))g.greatWorks217.raze('belfry');assert.equal(g.greatWorks217.raze('belfry'),false);
  assert.equal(W.engage(g.zombies[0],C.ENEMIES.walker,.1,35),false);calm(g);g.zombies=[];assert.equal(g.restoreSave(copy(g.serialize())),true);
  // Module 219 absent de la sauvegarde : le beffroi achevé n'est jamais frappé.
  finished(g,'belfry');edit(g,d=>{delete d.expansions127.modules.greatWorks219;});assert.equal(W.active(),false);
  assault(g);const q=zombie(g,r.left-8,y);g.updateZombies(.01);assert.equal(W.hits().belfry,0);assert.equal(W.wear('belfry'),0);assert.ok(q);
});

test('ouvrages 219 : pont-levis — porte fermée à tous, demi-dégâts, poids d’un mur, consignes refusées',()=>{
  const g=finished(city(),'drawbridge'),W=api(g),r=rect(g,'drawbridge'),notes=watch(g);
  assert.match(W.raise().reason,/Aucune porte/);
  let gate=null;for(let d=1;d<=R.works.drawbridge.reach&&!gate;d++)for(const [x,y]of [[r.right/TILE+d,r.top/TILE],[r.left/TILE-d-3,r.top/TILE],[r.left/TILE,r.bottom/TILE+d],[r.left/TILE,r.top/TILE-d-2]])if(!gate&&g.world.placement(C.BUILDINGS.gate,x,y,0).valid)gate=put(g,'gate',x,y);
  assert.ok(gate);assert.equal(W.bridgeGate(),gate);const cell=[gate.gx,gate.gy],cost=g.world.movementCost(...cell),far=g.player.x;assert.ok(cost<R.works.drawbridge.flowCost);
  g.player.x+=3000;assert.match(W.raise().reason,/dépôt/);g.player.x=far;g.phase='assault';assert.match(W.raise().reason,/pendant l’assaut/);calm(g);
  const row=W.actions()[0];assert.equal(row.id,'bridge');ok(row.run());assert.equal(W.raised(gate.id),true);assert.equal(gate.gateMode,'closed');assert.equal(g.world.solidForFriendly((gate.gx+.5)*TILE,(gate.gy+.5)*TILE),gate,'fermée aux alliés');
  assert.equal(g.world.movementCost(...cell),R.works.drawbridge.flowCost);assert.match(W.raise().reason,/déjà levé/);
  assert.equal(g.setGateMode('auto',gate),false);assert.equal(gate.gateMode,'closed');assert.ok(notes.some(n=>/Pont levé : baissez-le/.test(n)));
  const hp=gate.health;g.damageBuilding(gate,100);const half=hp-gate.health;near(half,100*R.works.drawbridge.damage*(g.hasResearch('fortification')?.88:1));
  // Reprise : pont, porte et poids suivent la sauvegarde.
  assert.equal(g.restoreSave(copy(g.serialize())),true);calm(g);const again=g.world.buildings.get(gate.id);assert.equal(W.raised(again.id),true);assert.equal(again.gateMode,'closed');assert.equal(g.world.movementCost(...cell),R.works.drawbridge.flowCost);
  g.player.x=g.core().x+80;g.player.y=g.core().y;ok(W.lower());assert.equal(again.gateMode,'auto');assert.equal(g.world.movementCost(...cell),cost);const h2=again.health;g.damageBuilding(again,10);near(h2-again.health,half/10/R.works.drawbridge.damage,'solidité ordinaire');
});

test('ouvrages 219 : pont rasé ou porte détruite, la protection cesse',()=>{
  const g=finished(city(),'drawbridge'),W=api(g),t=W.sites().drawbridge,gate=put(g,'gate',t.gx+t.w+1,t.gy),home={x:g.player.x,y:g.player.y};
  // La consigne automatique de porte (src/defense-pack131.js) n'ouvre pas une porte dont le pont est levé.
  Object.assign(g.player,{x:gate.x,y:gate.y+40});const order=g.defense131.configureGate(gate.id);assert.notEqual(order?.ok,false,order?.reason);const obey=()=>{for(let i=0;i<80;i++)g.defense131.step(.05);};
  gate.gateMode='closed';obey();assert.equal(gate.gateMode,'auto','consigne ordinaire au calme');Object.assign(g.player,home);
  ok(W.raise());obey();assert.equal(gate.gateMode,'closed');assault(g);const r=rect(g,'drawbridge');for(let i=0;i<6;i++)zombie(g,r.left-8,r.top+8+i*14);
  for(let i=0;i<4000&&W.done('drawbridge');i++){for(const z of g.zombies)z.attackCooldown=0;g.updateZombies(.001);}
  assert.equal(W.raised(gate.id),false);assert.equal(gate.gateMode,'closed','elle ne s’ouvre pas en plein assaut');assert.equal(saved(g).raised,null);g.zombies=[];calm(g);assert.equal(g.setGateMode('auto',gate),true);
  edit(g,d=>{const s=d.expansions127.modules.greatWorks219;s.works.drawbridge={steps:3,left:0,wave:0};});g.player.x=g.core().x+80;g.player.y=g.core().y;ok(W.raise());
  g.destroyBuilding(g.world.buildings.get(gate.id));step(g,.25);assert.equal(saved(g).raised,null);
});

test('ouvrages 219 : chemin de ronde de l’alerte à l’assaut, coupé par la première brèche ; gare et signature',()=>{
  const g=finished(city(),'rampartWalk','convoyStation'),W=api(g),notes=watch(g),u=new (g.units[0].constructor)(g.nextId++,'soldier',g.core().x,g.core().y);g.units.push(u);
  step(g,.25);const base=u.speed;for(const phase of ['warning','assault']){g.phase=phase;step(g,1);near(u.speed,base*R.works.rampartWalk.speed,phase+' sans cumul');}
  const worker=g.units.find(v=>v.kind==='worker');near(worker.speed/C.SURVIVORS.worker.speed,base/C.SURVIVORS.soldier.speed,'les ouvriers n’y gagnent rien');
  const order=g.fallbackOrder;let list=[{id:1}];g.fallbackOrder={...order,breachList:()=>list};step(g,.25);
  assert.equal(W.cut(),true);step(g,.25);near(u.speed,base);assert.equal(notes.filter(n=>/Chemin de ronde coupé/.test(n)).length,1);
  assert.equal(saved(g).cut,true);calm(g);step(g,.25);assert.equal(W.cut(),false);
  // Une brèche ancienne, déjà connue au soir, ne coupe rien.
  g.phase='warning';step(g,.5);near(u.speed,base*R.works.rampartWalk.speed);list=[{id:1},{id:2}];step(g,.5);near(u.speed,base);g.fallbackOrder=order;calm(g);
  // Gare : lot, signature lue par le dossier, attrait plus large.
  assert.equal(W.convoyLot(),2);assert.equal(W.signature(),R.works.convoyStation.signature);g.refreshMetrics(true);const parts=require('../src/siege-readout.js').signatureParts(g).parts;near(parts.reduce((n,p)=>n+p.value,0),g.signature,'les parts expliquent la signature');
  while(W.steps('rampartWalk'))W.raze('rampartWalk');const r=rect(g,'convoyStation');assault(g);let z=null;for(let y=r.top+4;y<r.bottom&&!z;y+=8){const p={x:r.left-5*TILE,y};if(g.hostileLineClear(p,{x:r.left,y},false)){z=zombie(g,p.x,p.y);if(!g.hostilePositionClear(z,p.x+6,y)){g.zombies=[];z=null;}}}
  assert.ok(z);const x=z.x;assert.equal(W.engage(z,C.ENEMIES.walker,.1,35),false,'rien hors du pas d’infectés');for(let i=0;i<10;i++)g.updateZombies(.1);assert.ok(z.x>x+10,'attiré à cinq cases');
});

test('ouvrages 219 : nécropole achevée, moral plafonné par les logements voisins',()=>{
  const g=finished(city(),'necropolis'),W=api(g),r=rect(g,'necropolis'),before=W.homes(),free=[];
  for(let y=r.top/TILE-9;y<r.bottom/TILE+9&&free.length<8;y+=4)for(let x=r.left/TILE-9;x<r.right/TILE+9&&free.length<8;x+=4)if(g.world.placement(C.BUILDINGS.house,x,y,0).valid){put(g,'house',x,y);free.push(1);}
  assert.equal(free.length,8);assert.equal(W.homes(),before+8);assert.equal(W.moraleCap(),100-M.most,'plafond borné');
  g.morale=100;step(g,4);near(g.morale,100-4*M.drain);g.morale=100-M.most+.01;step(g,1);near(g.morale,100-M.most);g.morale=50;step(g,1);assert.ok(g.morale>50,'sous le plafond, le moral remonte comme avant');
  // Inachevée, elle ne pèse rien.
  g.greatWorks217.raze('necropolis');assert.equal(W.moraleCap(),100);
});

test('ouvrages 219 : ancienne campagne inactive, activation au dépôt, gratuite et sans retour',()=>{
  const g=city();edit(g,d=>{delete d.expansions127.modules.greatWorks217;delete d.expansions127.modules.greatWorks219;});const W=api(g);
  assert.equal(W.active(),false);assert.deepEqual(saved(g),G.initial(),'la forme inactive reste écrite');assert.equal(W.convoyLot(),1);assert.equal(W.pooled(),false);assert.equal(W.moraleCap(),100);assert.match(W.launch('greatDepot').reason,/ne suit pas/);
  const before=snap(g);W.overview();const [act]=W.actions();assert.equal(act.id,'activate');assert.equal(act.disabled,false,act.reason);W.line();assert.ok(snap(g)===before,'lecture seule');
  g.phase='warning';assert.match(W.activate().reason,/alerte/);calm(g);const x=g.player.x;g.player.x+=3000;assert.match(W.activate().reason,/dépôt/);g.player.x=x;
  const stock0=copy(g.resources);ok(W.activate());assert.deepEqual(copy(g.resources),stock0);assert.equal(W.open(),true);assert.equal(g.greatWorks217.open(),true);assert.equal(g.greatWorks217.ground(),true);assert.match(W.activate().reason,/déjà/);
  assert.equal(g.restoreSave(copy(g.serialize())),true);assert.equal(W.active(),true);
  // Un beffroi déjà suivi garde son avancement.
  calm(g);finished(g,'belfry');edit(g,d=>{delete d.expansions127.modules.greatWorks219;});g.player.x=g.core().x+80;g.player.y=g.core().y;ok(W.activate());assert.equal(g.greatWorks217.done('belfry'),true);
  edit(g,d=>{delete d.expansions127.modules.greatWorks219;d.urban.progression151={version:1,age:R.startAge-1};});g.tier=C.CITY_TIERS[R.startAge-1];assert.match(W.activateQuote().reason,/âge/);
});

test('ouvrages 219 : dessin et fiches ne changent rien et ne tirent rien',()=>{
  const g=finished(city(),'rampartWalk','greatDepot','drawbridge','convoyStation','necropolis'),W=api(g),calls=[];g.phase='assault';
  const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{calls.push(k);return k==='measureText'?{width:40}:undefined;},set:(o,k,v)=>{o[k]=v;return true;}});
  const before=snap(g),rnd=JSON.stringify(g.random),view={left:0,top:0,right:C.LOCAL_MAP217.size,bottom:C.LOCAL_MAP217.size};
  const entries=g.depthEntries(view).filter(e=>/^greatWork21/.test(e.id));assert.equal(entries.length,5);for(const e of entries)e.draw(ctx);assert.ok(calls.includes('fillRect'));
  assert.equal(W.drawMarks(ctx),4);W.overview();W.actions();assert.ok(snap(g)===before);assert.equal(JSON.stringify(g.random),rnd);
});
