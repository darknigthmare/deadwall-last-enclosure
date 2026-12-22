'use strict';
// Districts commandés (docs/GAME_BIBLE.md §8.2 et §2.7).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),D=require('../src/district-command219.js'),Fallback=require('../src/fallback-order.js'),Radio=require('../src/city-radio217.js'),Districts=require('../src/districts.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const T=globalThis.DeadwallTactics||require('../src/tactics.js');
const R=C.DistrictCommand219Rules,Q=R.reserve,root=path.join(__dirname,'..'),copy=v=>JSON.parse(JSON.stringify(v)),RES=['wood','scrap','stone'];
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-6,(m||'')+' '+a+' ≠ '+b);
const api=g=>g.districtCommand219,saved=g=>g.serialize().expansions127.modules.districtCommand219;
const calm=g=>{g.phase='calm';g.phaseTime=1e6;return g;};
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
// Même chemin que le jeu : l'âge acquis est écrit dans la sauvegarde, puis relu.
function toAge(g,age){const data=g.serialize();data.urban.peakScore=Math.max(data.urban.peakScore,C.CITY_TIERS[age].requiredScore);data.urban.progression151={version:1,age};assert.equal(g.restoreSave(data),true);g.refreshMetrics(true);assert.equal(g.tier.id,age);return calm(g);}
function campaign(age=R.startAge){
  const {g,doc}=bootDocument134();Fallback.install(g,doc);Radio.install(g,doc);Districts.install(g,doc);
  g.startNew('standard','17117');g.campaignIntro132?.skip?.();toAge(g,age);
  g.player.x=g.core().x+80;g.player.y=g.core().y;g.storage=5000;Object.assign(g.resources,{wood:2000,scrap:2000,stone:2000,food:500});
  return {g,doc};
}
// Enceinte de palissades réelle autour du centre, avec une porte au nord (voir tests/districts.test.cjs).
function enclose(g,r){
  const core=g.core(),cells=T.footprint(core),placed=[],B=core.constructor;
  const put=(type,gx,gy)=>{const b=new B(g.nextId++,type,gx,gy,0,1);b.progress=1;b.health=b.def.health;g.world.add(b);placed.push(b);return b;};
  const x0=cells.x-r,x1=cells.x+cells.width+r-1,y0=cells.y-r,y1=cells.y+cells.height+r-1,gateX=cells.x;
  for(let x=x0;x<=x1;x++){if(x===gateX)put('gate',x,y0);else if(x!==gateX+1)put('woodWall',x,y0);put('woodWall',x,y1);}
  for(let y=y0+1;y<y1;y++){put('woodWall',x0,y);put('woodWall',x1,y);}
  g.world.navigationVersion++;g.refreshMetrics(true);
  return {placed,gate:placed.find(b=>T.isGate(b)),wall:placed.find(b=>!T.isGate(b)&&b.gy===y1&&b.gx===cells.x),north:placed.find(b=>!T.isGate(b)&&b.gy===y0&&b.gx===cells.x+3)};
}
function city(age){const c=campaign(age),inner=enclose(c.g,4),outer=enclose(c.g,10);c.g.storage=5000;return {...c,inner,outer};}
const ok=(q,m)=>assert.equal(q.ok,true,(m||'')+' '+q.reason);
const total=g=>Object.fromEntries(RES.map(k=>[k,g.resources[k]+Array.from({length:R.slots},(_,i)=>api(g).reserve(i+1)[k]).reduce((a,b)=>a+b,0)]));
const same=(a,b,m)=>{for(const k of RES)near(a[k],b[k],(m||'')+' '+k);};
function recruit(g,kind,p){const u=new g.units[0].constructor(g.nextId++,kind,p.x,p.y);g.units.push(u);return u;}
const engineer=(g,b)=>recruit(g,'engineer',{x:b.x,y:b.y-40});
// Un relevé de fait complet : brèches vues par leur propriétaire, puis pas du module.
function step(g,n=1){for(let i=0;i<n;i++){g.elapsed+=1;g.fallbackOrder.tick();api(g).tick(.5);}}
function fell(g,wall){g.destroyBuilding(wall);g.world.navigationVersion++;}

test('districts 219 : règles gelées, état validé strictement, ancienne sauvegarde inactive',()=>{
  assert.ok([R,R.reserve,R.choice,R.replies].every(Object.isFrozen));assert.equal(R.startAge,5);assert.equal(R.slots,Districts.MAX_RINGS);assert.equal(Object.hasOwn(R.replies,'provisoire'),false);
  for(const id of D.IDS)for(const k of ['entrust','keep'])assert.ok(R.replies[id][k].length>10,id+k);
  assert.deepEqual(D.validate(undefined),D.initial());assert.equal(D.initial().active,false);assert.equal(D.fresh().active,true);
  const good=D.fresh();good.slots[0].lead=['companion','lea'];good.slots[1]={lead:['figure',12],priority:3,reserve:{wood:10.5,scrap:0,stone:0},target:{wood:50,scrap:0,stone:0}};good.garrison=[2,0,1];good.choice.malik='entrust';good.watch.malik='north';good.choice.ines='keep';
  assert.deepEqual(D.validate(copy(good)),good);assert.notEqual(D.validate(good).slots[1].reserve,good.slots[1].reserve);
  const bad=change=>{const raw=copy(good);change(raw);assert.throws(()=>D.validate(raw),/Districts commandés 219/,String(change));};
  bad(s=>{s.extra=1;});bad(s=>{s.version=2;});bad(s=>{s.active=false;});bad(s=>{s.slots.pop();});bad(s=>{s.slots.push(copy(s.slots[0]));});
  bad(s=>{s.slots[2].lead=['companion','lea'];});bad(s=>{s.slots[2].lead=['figure',12];});bad(s=>{s.slots[2].lead=['companion','malik'];});bad(s=>{s.slots[2].lead=['companion','luc'];});bad(s=>{s.slots[2].lead=['figure',0];});bad(s=>{s.slots[2].lead='lea';});
  bad(s=>{s.slots[1].priority=4;});bad(s=>{s.slots[1].reserve.wood=-1;});bad(s=>{s.slots[1].reserve.wood=51;});bad(s=>{s.slots[1].target.wood=Q.cap+1;});bad(s=>{s.slots[1].reserve.food=1;});bad(s=>{s.slots[1].reserve.wood=null;});
  bad(s=>{s.garrison=[0,0];});bad(s=>{s.garrison[0]=9;});bad(s=>{s.watch.lea='north';});bad(s=>{s.watch.malik='haut';});bad(s=>{s.watch.samir='north';s.choice.samir='entrust';});bad(s=>{s.choice.lea='oui';});
  for(const raw of [null,[],'x',{}])assert.throws(()=>D.validate(raw),/Districts commandés 219/);
});

test('districts 219 : module inscrit partout, sans tirage ni horloge',()=>{
  const kit=read('src/expansion-kit.js'),ui=read('src/expansion-ui.js'),html=read('index.html');
  assert.ok(kit.indexOf("'districtCommand219'")>0&&kit.indexOf("'districtCommand219'")<kit.indexOf("'openworld217','balance217','breach217']"));
  assert.equal(ui.split('districtCommand219').length-1,5);assert.ok(ui.includes("districtCommand219:'Districts commandés'"));
  assert.ok(html.indexOf('src/district-command219.js')>html.indexOf('src/corpse-heaps217.js')&&html.indexOf('src/district-command219.js')>html.indexOf('src/districts.js'));
  assert.ok(read('sw.js').includes('"src/district-command219.js"'));
  const source=read('src/district-command219.js');for(const forbidden of ['Math.random','.random','localStorage','Date.now','performance.now','setTimeout','setInterval','morale','units.push','new Unit'])assert.equal(source.includes(forbidden),false,forbidden);
});

test('districts 219 : rien avant l’âge 6, rien sans enceinte fermée, rien dans une ancienne campagne',()=>{
  const {g}=city(R.startAge-1);
  assert.match(api(g).leadQuote(1,'companion','lea').reason,/à partir de l’âge Grande ville/);assert.deepEqual(api(g).actions(),[]);assert.equal(api(g).line(1),'');
  const {g:bare}=campaign();assert.match(api(bare).leadQuote(1,'companion','lea').reason,/enceinte réellement fermée/);assert.match(api(bare).overview().summary,/Aucune enceinte fermée/);
  for(const rank of [0,-1,1.5,9,'1'])assert.equal(api(bare).leadQuote(rank,'companion','lea').ok,false);assert.equal(api(bare).reserve(9),null);assert.equal(api(bare).lead(0),null);
  const {g:old}=city();const data=copy(old.serialize());delete data.expansions127.modules.districtCommand219;assert.equal(old.restoreSave(data),true);calm(old);
  assert.equal(api(old).active(),false);assert.deepEqual(saved(old),D.initial(),'la forme inactive reste écrite');assert.deepEqual(api(old).actions(),[]);
  const before={signature:old.signature,stock:copy(old.resources)};assert.equal(api(old).setLead(1,'companion','lea').ok,false);api(old).tick(60);old.refreshMetrics(true);
  assert.equal(old.signature,before.signature);assert.deepEqual(copy(old.resources),before.stock);assert.equal(api(old).withdraw(1),null);assert.deepEqual(api(old).forfeit(),{wood:0,scrap:0,stone:0});
});

test('districts 219 : un responsable par district, un district par personne, signature ajoutée et lue',()=>{
  const {g,doc,outer}=city(),quiet=g.signature;g.citizens218.tick();
  const figure=g.citizens218.figures()[0];assert.ok(figure,'une figure nommée existe');
  ok(api(g).setLead(2,'companion','lea'));assert.equal(api(g).commanded(2),true);assert.equal(api(g).commanded(1),false);
  assert.match(api(g).setLead(1,'companion','lea').reason,/tient déjà un poste/);
  ok(api(g).setLead(1,'figure',figure.id));assert.match(api(g).leadQuote(2,'figure',figure.id).reason,/tient déjà un district/);assert.deepEqual(api(g).lead(1),{kind:'figure',id:figure.id,name:figure.name});
  near(g.signature,quiet+2*R.signature,'signature');g.refreshMetrics(true);near(g.signature,quiet+2*R.signature,'pas de cumul');
  const works=globalThis.DeadwallSiegeReadout.signatureParts(g);near(works.parts.reduce((n,p)=>n+p.value,0),g.signature,'les parts expliquent la signature');
  g.districts.refresh();const rows=doc.getElementById('districtsList').children;assert.match(rows[1].children[2].textContent,/responsable : Léa · priorité normale · réserve vide/);
  // Un compagnon en poste ne part plus en sortie.
  g.population=10;const notes=watch(g);assert.equal(api(g).posted('lea'),true);assert.deepEqual(api(g).post('lea'),{kind:'lead',rank:2});assert.equal(g.worldEvolution.assignCompanion('lea'),false);assert.match(notes.at(-1),/relevez-le d’abord/);
  assert.equal(g.worldEvolution.assignCompanion('samir'),true);const next=api(g).nextLead(2);assert.deepEqual(next,{kind:'companion',id:'samir',name:'Samir'});
  ok(api(g).setLead(2,'companion','samir'));assert.equal(g.worldEvolution.snapshot().companions.some(c=>c.id==='samir'),false,'il quitte l’équipe de sortie');assert.equal(api(g).posted('lea'),false);
  // Enceinte ouverte : le commandement est suspendu, pas effacé.
  fell(g,outer.wall);g.refreshMetrics(true);assert.equal(api(g).commanded(2),false);assert.match(api(g).line(2),/commandement suspendu/);assert.equal(api(g).lead(2).id,'samir');
  g.phase='assault';assert.match(api(g).leadQuote(1,null).reason,/Jamais de l’alerte/);
});

test('districts 219 : mort ou inapte, le poste est vacant et annoncé une fois',()=>{
  const {g}=city(),notes=watch(g);g.citizens218.tick();const figure=g.citizens218.figures()[0];
  ok(api(g).setLead(1,'figure',figure.id));ok(api(g).setLead(2,'companion','ines'));api(g).tick(.5);
  const u=g.units.find(x=>x.id===figure.id);g.damageUnit(u,1e6);g.companionWounds219.wound('ines',{domain:'region'});
  api(g).tick(.5);api(g).tick(.5);
  assert.equal(api(g).lead(1),null);assert.equal(api(g).lead(2),null);
  const vacant=notes.filter(n=>n.startsWith('Poste vacant'));assert.equal(vacant.length,2);assert.ok(vacant[0].includes(figure.name));assert.ok(vacant[1].includes('Inès'));
  assert.match(api(g).leadQuote(2,'companion','ines').reason,/n’est pas en service/);
});

test('districts 219 : réserve — lots, plafond, dépôt, retour borné, conservation stricte',()=>{
  const {g}=city(),start=total(g);
  assert.match(api(g).stock(1,'wood').reason,/responsable/);ok(api(g).setLead(1,'companion','lea'));
  for(let i=0;i<Q.cap/Q.lot;i++)ok(api(g).stock(1,'wood'));assert.equal(api(g).reserve(1).wood,Q.cap);assert.match(api(g).stock(1,'wood').reason,/Réserve pleine/);assert.match(api(g).stock(1,'food').reason,/inconnu/);
  ok(api(g).stock(1,'scrap'));same(total(g),start,'mise de côté');
  g.resources.stone=Q.lot-1;assert.match(api(g).stock(1,'stone').reason,/insuffisant/);g.resources.stone=start.stone;
  g.storage=5000;const x=g.player.x;g.player.x+=2000;assert.match(api(g).stock(1,'scrap').reason,/au dépôt de D-17/);assert.match(api(g).release(1,'wood').reason,/au dépôt de D-17/);g.player.x=x;
  g.storage=g.resources.wood+20;ok(api(g).release(1,'wood'));near(g.resources.wood,g.storage);assert.equal(api(g).reserve(1).wood,Q.cap-20);assert.match(api(g).release(1,'wood').reason,/Dépôt plein/);same(total(g),start,'retour');
  g.storage=5000;
  // Sauvegarde et reprise : tout est rendu à l'identique.
  const data=copy(g.serialize());assert.equal(g.restoreSave(data),true);calm(g);assert.deepEqual(saved(g),data.expansions127.modules.districtCommand219);same(total(g),start,'reprise');
  // Retrait et perte totale : l'appelant reçoit exactement ce qui quitte la réserve.
  const held=api(g).reserve(1);assert.deepEqual(api(g).withdraw(1),held);assert.deepEqual(api(g).reserve(1),{wood:0,scrap:0,stone:0});assert.equal(api(g).withdraw(0),null);
  g.storage=5000;ok(api(g).setLead(2,'companion','malik'));g.player.x=g.core().x+80;ok(api(g).stock(1,'wood'));ok(api(g).stock(2,'wood'));ok(api(g).stock(2,'stone'));
  assert.deepEqual(api(g).forfeit(),{wood:2*Q.lot,scrap:0,stone:Q.lot});assert.equal(api(g).inUse(),true);api(g).tick(Q.seconds);assert.deepEqual(api(g).reserve(2),{wood:0,scrap:0,stone:0},'une réserve perdue ne se recomplète pas seule');
});

test('districts 219 : la réserve ne sert qu’aux réparations de son district, au juste prix',()=>{
  const {g,inner,outer}=city();ok(api(g).setLead(1,'companion','lea'));ok(api(g).stock(1,'wood'));ok(api(g).stock(1,'scrap'));
  const u=engineer(g,inner.gate);g.resources.wood=g.resources.scrap=0;
  for(const b of [inner.wall,outer.wall])b.health=b.maxHealth/2;
  u.x=inner.wall.x;u.y=inner.wall.y-40;assert.equal(g.engineerTargetValid(u,inner.wall),true,'dépôt vide : la réserve suffit');assert.equal(g.resources.wood,0,'un simple contrôle ne déplace rien');assert.equal(api(g).reserve(1).wood,Q.lot);
  u.x=outer.wall.x;u.y=outer.wall.y-40;assert.equal(g.engineerTargetValid(u,outer.wall),false,'l’autre district n’y a pas droit');assert.equal(g.repairWithEngineer(u,outer.wall,.5),0);
  u.x=inner.wall.x;u.y=inner.wall.y-40;const rates=g.engineerRepairRates(inner.wall),fixed=g.repairWithEngineer(u,inner.wall,.5);assert.ok(fixed>0);
  near(api(g).reserve(1).wood,Q.lot-fixed*rates.wood,'bois');near(api(g).reserve(1).scrap,Q.lot-fixed*rates.scrap,'ferraille');assert.equal(g.resources.wood,0);assert.equal(g.resources.scrap,0);
  // Réserve d'abord, dépôt ensuite : la somme baisse du coût exact, jamais plus.
  g.resources.wood=g.resources.scrap=10;const before=total(g);let done=0;for(let i=0;i<200&&inner.wall.health<inner.wall.maxHealth;i++)done+=g.repairWithEngineer(u,inner.wall,.5);
  const after=total(g);near(before.wood-after.wood,done*rates.wood);near(before.scrap-after.scrap,done*rates.scrap);
  // Sans responsable, la réserve attend ; avec le grand dépôt, celle des autres districts commandés est mise en commun.
  inner.wall.health=inner.wall.maxHealth/2;outer.wall.health=outer.wall.maxHealth/2;g.resources.wood=g.resources.scrap=0;
  ok(api(g).setLead(1,null));assert.equal(g.engineerTargetValid(u,inner.wall),false);ok(api(g).setLead(1,'companion','lea'));ok(api(g).setLead(2,'companion','samir'));
  u.x=outer.wall.x;u.y=outer.wall.y-40;assert.equal(g.engineerTargetValid(u,outer.wall),false);const works=g.greatWorks219;g.greatWorks219={...works,pooled:()=>true};
  const pooled=total(g),n=g.repairWithEngineer(u,outer.wall,.5);assert.ok(n>0);near(pooled.wood-total(g).wood,n*rates.wood);assert.equal(g.resources.wood,0);g.greatWorks219=works;
});

test('districts 219 : la priorité ordonne les ingénieurs et le ravitaillement',()=>{
  const {g,inner,outer}=city();ok(api(g).setLead(1,'companion','lea'));ok(api(g).setLead(2,'companion','samir'));
  const u=engineer(g,inner.wall);inner.wall.health=inner.wall.maxHealth*.3;outer.wall.health=outer.wall.maxHealth*.6;
  assert.equal(g.findEngineerTarget(u),inner.wall,'à priorité égale, le plus abîmé');ok(api(g).setPriority(2,3));assert.equal(api(g).priority(2),3);assert.equal(g.findEngineerTarget(u),outer.wall);
  inner.wall.priority=3;assert.equal(g.findEngineerTarget(u),inner.wall,'la priorité donnée à la structure reste première');
  assert.equal(api(g).setPriority(2,3).ok,false);assert.equal(api(g).setPriority(2,4).ok,false);
  // Ravitaillement : un lot par passage, le district prioritaire d'abord, jamais sous le plancher du dépôt.
  for(const rank of [1,2])for(let i=0;i<2;i++)ok(api(g).stock(rank,'wood'));
  const data=copy(g.serialize());for(const i of [0,1])data.expansions127.modules.districtCommand219.slots[i].reserve.wood=0;assert.equal(g.restoreSave(data),true);calm(g);
  g.resources.wood=Q.keep+Q.lot+30;const sum=total(g);api(g).tick(Q.seconds);assert.deepEqual([api(g).reserve(1).wood,api(g).reserve(2).wood],[0,Q.lot]);api(g).tick(Q.seconds);assert.equal(api(g).reserve(2).wood,Q.lot+30);assert.equal(g.resources.wood,Q.keep);api(g).tick(Q.seconds);assert.equal(api(g).reserve(1).wood,0);same(total(g),sum,'ravitaillement');
  g.resources.wood=1000;g.phase='assault';api(g).tick(Q.seconds*3);assert.equal(g.resources.wood,1000,'jamais pendant l’assaut');
});

test('districts 219 : la garnison tient son point, sans poursuite, et y revient après un repli',()=>{
  const {g}=city();for(let i=0;i<4;i++)recruit(g,'soldier',{x:g.core().x+60+i*12,y:g.core().y+70}).squad=0;
  const count=g.units.length;assert.match(api(g).setGarrison(0,2).reason,/responsable/);ok(api(g).setLead(2,'companion','malik'));ok(api(g).setGarrison(0,2));
  assert.deepEqual(api(g).garrison(),[2,0,0]);assert.equal(g.units.length,count,'aucune unité créée');
  const rally=g.squads.groups[0].rally,[first,second]=g.districts.rings();assert.ok(second.contains(rally)&&!first.contains(rally),'le point est dans le district');
  const soldier=g.units.find(u=>u.squad===0&&u.kind==='soldier');assert.equal(g.citadel.isHolding(soldier),true);assert.equal(g.citadel.isHolding({squad:1}),false);
  assert.match(api(g).fallbackNote(),/regagnent leur district/);
  const point={...rally};g.phase='assault';step(g);assert.equal(g.fallbackOrder.fighters(),true);assert.equal(g.squads.groups[0].order,'retreat');calm(g);step(g,2);assert.equal(g.squads.groups[0].order,'retreat','le repli reste en vigueur');
  g.fallbackOrder.standDown();step(g,2);assert.equal(g.squads.groups[0].order,'rally');assert.deepEqual({x:g.squads.groups[0].rally.x,y:g.squads.groups[0].rally.y},{x:point.x,y:point.y});assert.deepEqual(api(g).garrison(),[2,0,0]);
  assert.equal(g.setSquadRally(0,{x:g.core().x+90,y:g.core().y+10}),true);assert.deepEqual(api(g).garrison(),[0,0,0],'un ralliement du Commandant reprend la section');
  assert.equal(api(g).setGarrison(3,2).ok,false);assert.equal(api(g).setGarrison(0,0).ok,false);assert.match(api(g).setGarrison(2,2).reason,/Aucun fusilier/);
});

test('districts 219 : Choix — un compagnon marqué propose de veiller ; confier ou garder, une seule fois',()=>{
  const {g}=city(),notes=watch(g);
  assert.match(api(g).entrust('lea','north').reason,/rien demandé/);
  const data=copy(g.serialize()),w=data.expansions127.modules.companionWounds219;for(const id of ['lea','samir'])w.companions[id].marks=R.choice.marks;w.falls=2*R.choice.marks;assert.equal(g.restoreSave(data),true);calm(g);
  api(g).tick(.5);api(g).tick(.5);assert.equal(notes.filter(n=>/propose de rester veiller/.test(n)).length,2);ok(api(g).choiceQuote('lea'));
  ok(api(g).entrust('lea','north'));assert.ok(notes.at(-1).includes(R.replies.lea.entrust));assert.equal(api(g).sectorOf('lea'),'north');assert.deepEqual(api(g).post('lea'),{kind:'watch',side:'north'});assert.match(api(g).postLabel('lea'),/secteur nord/);
  assert.match(api(g).entrustQuote('samir','north').reason,/déjà veillé par Léa/);ok(api(g).keep('samir'));assert.ok(notes.at(-1).includes(R.replies.samir.keep));assert.match(api(g).entrust('samir','south').reason,/déjà prise/);assert.match(api(g).setWatch('samir','south').reason,/confiée/);
  assert.match(api(g).leadQuote(1,'companion','lea').reason,/déjà un poste/);ok(api(g).setWatch('lea','east'));ok(api(g).setWatch('lea',null));assert.equal(api(g).posted('lea'),false);ok(api(g).setWatch('lea','south'));
  const again=copy(g.serialize());assert.equal(g.restoreSave(again),true);calm(g);assert.equal(api(g).sectorOf('lea'),'south');api(g).tick(.5);assert.equal(notes.filter(n=>/propose de rester veiller/.test(n)).length,2,'jamais redemandé');
});

test('districts 219 : Épreuve et chute suivent le poste du compagnon',()=>{
  const {g,outer}=city();ok(api(g).setLead(2,'companion','malik'));ok(api(g).setLead(1,'companion','ines'));step(g,2);
  g.wave=7;g.phase='assault';step(g,2);assert.equal(api(g).trial('malik'),false);
  fell(g,outer.north);step(g,2);assert.equal(api(g).trial('malik'),true,'son enceinte a cédé');assert.equal(api(g).trial('ines'),false);assert.equal(g.companionWounds219.marks('malik'),0,'une brèche seule ne blesse pas');
  // L'entretien « Épreuve » suit le poste : Malik parle, Inès, dont l'enceinte tient, attend.
  for(let i=0;i<40;i++)g.chronicles131.tick(.1);const heard=id=>g.chronicles131.companionArcs().find(x=>x.id===id).steps.map(x=>x.stage);
  assert.ok(heard('malik').includes(3));assert.ok(heard('ines').includes(1)&&!heard('ines').includes(3));
  // Des infectés entrent : le secteur est perdu, le responsable tombe une fois, le poste devient vacant.
  for(let i=0;i<3;i++)g.zombies.push({id:990000+i,x:g.core().x+i,y:g.core().y-70,health:10,dead:false,kind:'walker',radius:10});
  step(g,4);assert.deepEqual(g.fallbackOrder.nightLog().lost,['north']);assert.equal(g.companionWounds219.marks('malik'),1);assert.equal(g.companionWounds219.marks('ines'),0);assert.equal(api(g).lead(2),null);
});

test('districts 219 : la fiche se lit sans rien écrire, et ses boutons donnent les ordres',()=>{
  const {g}=city(),before=JSON.stringify(saved(g)),stock=JSON.stringify(g.resources);
  api(g).overview();const list=api(g).actions();assert.equal(JSON.stringify(saved(g)),before);assert.equal(JSON.stringify(g.resources),stock);
  assert.deepEqual(list.map(a=>a.id),['lead-1','lead-2']);ok(list[0].run());assert.ok(api(g).lead(1));
  const ids=api(g).actions().map(a=>a.id);for(const id of ['dismiss-1','priority-1','stock-1-wood','garrison-1-0','lead-2'])assert.ok(ids.includes(id),id);assert.equal(new Set(ids).size,ids.length);
  ok(api(g).actions().find(a=>a.id==='stock-1-stone').run());assert.ok(api(g).actions().some(a=>a.id==='release-1-stone'));assert.match(api(g).overview().rows.find(r=>r.label==='Enceinte intérieure').value,/réserve 50 pierre/);
});
