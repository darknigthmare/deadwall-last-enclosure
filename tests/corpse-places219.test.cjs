'use strict';
// Lieux et secteurs de la filière des corps (docs/GAME_BIBLE.md §8.7, chantier K34), campagnes neuves.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),K=require('../src/corpse-chain217.js'),Fallback=require('../src/fallback-order.js'),Radio=require('../src/city-radio217.js'),Districts=require('../src/districts.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.CorpseChain217Rules,P=R.pyre,F=R.pit,S=R.sickness,W=R.weather,L=R.places,Z=R.sector,N=R.necropolis,TILE=C.TILE,T=globalThis.DeadwallTactics;
const copy=v=>JSON.parse(JSON.stringify(v)),near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-6,(m||'')+' : '+a+' ≠ '+b),ok=(r,m)=>assert.equal(r.ok,true,(m||'')+' : '+r.reason);
const modules=g=>g.serialize().expansions127.modules,state=g=>modules(g).corpseChain217;
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(t,tone)=>{notes.push(String(t));return notify(t,tone);};return notes;};
const calm=g=>{g.phase='calm';g.phaseTime=1e6;g.weather=g.weatherTarget=.3;return g;};
const run=(g,seconds,dt=1)=>{for(let t=0;t<seconds-1e-9;t+=dt)g.corpseChain217.tick(dt);};
const row=(g,label)=>g.corpseChain217.overview().rows.find(r=>r.label===label)?.value;
function load(g,change){const data=copy(g.serialize());change(data.expansions127.modules,data);assert.equal(g.restoreSave(data),true);return calm(g);}
const put=(g,type,gx,gy)=>{const B=g.core().constructor,b=new B(g.nextId++,type,gx,gy,0,1);b.health=b.def.health;g.world.add(b);g.world.navigationVersion++;return b;};
// Terrain dégagé, deux enceintes : le centre et `homes` maisons dedans, `outer` maisons entre les deux.
function city({age=R.startAge,rings=2,outer=1}={}){
  const {g,doc}=bootDocument134();Fallback.install(g,doc);Radio.install(g,doc);Districts.install(g,doc);
  g.startNew('standard','17117');g.campaignIntro132?.skip?.();
  load(g,(m,data)=>{data.urban.peakScore=Math.max(data.urban.peakScore,C.CITY_TIERS[age].requiredScore);data.urban.progression151={version:1,age};});
  for(const b of [...g.world.buildings.values()])if(b.type!=='core')g.world.remove(b);
  g.world.nodes=g.world.nodes.filter(n=>Math.hypot(n.x-g.core().x,n.y-g.core().y)>40*TILE);g.zombies=[];
  const core=g.core(),c=T.footprint(core),walls=[];
  const enclose=r=>{const list=[],x0=c.x-r,x1=c.x+c.width+r-1,y0=c.y-r,y1=c.y+c.height+r-1,add=(...a)=>list.push(put(g,...a));for(let x=x0;x<=x1;x++){if(x===c.x)add('gate',x,y0);else if(x!==c.x+1)add('woodWall',x,y0);add('woodWall',x,y1);}for(let y=y0+1;y<y1;y++){add('woodWall',x0,y);add('woodWall',x1,y);}walls.push(list.filter(b=>b.type==='woodWall'));};
  if(rings>0)enclose(4);if(rings>1)enclose(12);
  for(let i=0;i<outer;i++)put(g,'house',c.x+c.width+6,c.y-8+i*4);
  g.player.x=core.x;g.player.y=core.bottom+40;g.player.reload=0;for(const u of g.units){u.x=core.x;u.y=core.bottom+40;}
  g.refreshMetrics(true);for(const k of C.RESOURCE_KEYS)g.resources[k]=g.storage*.8;
  return{g:calm(g),doc,c,walls,core};
}
// Sol libre de la graine 17117 au sud du dépôt, hors des deux enceintes.
const out=c=>[c.x+6,c.y+c.height+16];

test('lieux 219 : règles gelées ; état neuf, état validé strictement, ancien état sans place',()=>{
  for(const o of [L,L.pit,L.pit.size,L.pyre,L.pyre.size,Z,R.heat,N])assert.ok(Object.isFrozen(o));
  assert.ok(Z.spreadCap<S.deathWarnSeconds,'la contagion n’annonce jamais de mort');assert.ok(Z.spread<1&&Z.from>=4&&R.heat.summerDry>1);
  const f=K.fresh();assert.deepEqual(f,{...K.initial(),active:true,places:true});assert.deepEqual(K.validate(f),f);assert.equal('places' in K.initial(),false);
  const good={...f,pending:9,pyre:'wood',pyreSite:{gx:40,gy:40,hits:3},pitOpen:true,pitFill:4,pitSite:{gx:60,gy:80,hits:0},closed:[{gx:70,gy:80,wave:2}],exposure:10,sectors:[{rank:1,exposure:10},{rank:2,exposure:500}],ripe:.5};
  assert.deepEqual(K.validate(good),good);const v=K.validate(good);assert.notEqual(v.pitSite,good.pitSite);assert.notEqual(v.closed[0],good.closed[0]);
  const bad=(patch,data)=>assert.throws(()=>K.validate({...good,...patch},data),/Filière des corps 217 invalide/,JSON.stringify(patch));
  for(const patch of [{places:false},{pitSite:{gx:60,gy:80}},{pitSite:{gx:60.5,gy:80,hits:0}},{pitSite:{gx:-1,gy:80,hits:0}},{pitSite:{gx:60,gy:80,hits:L.pit.health+1}},{pitOpen:false,pitFill:0},{pitSite:{gx:41,gy:41,hits:0}},
    {closed:[]},{closed:[{gx:70,gy:80}]},{closed:[{gx:70,gy:80,wave:-1}]},{closed:[{gx:62,gy:80,wave:1}]},{sectors:[]},{sectors:[{rank:1,exposure:0}]},{sectors:[{rank:9,exposure:20}]},{sectors:[{rank:1,exposure:20},{rank:1,exposure:30}]},{exposure:501},{ripe:1},{ripe:.1}])bad(patch);
  bad({},{wave:1});assert.ok(K.validate(good,{wave:2}));
  const {pitSite,...lost}=good;assert.throws(()=>K.validate(lost));const {pyreSite,...cold}=good;assert.throws(()=>K.validate(cold));const {places,...old}=good;assert.throws(()=>K.validate(old),undefined,'aucun lieu sans la clé');
});

test('lieux 219 : la fosse se pose hors des murs, loin des logements, sur sol libre ; son emprise est prise',()=>{
  const {g,c,core}=city(),A=g.corpseChain217;assert.equal(A.placed(),true);
  assert.match(A.siteQuote('pit',c.x-3,c.y).reason,/hors des murs/);assert.match(A.siteQuote('pit',c.x+8,c.y+6).reason,/hors des murs/,'entre les deux enceintes aussi');
  assert.match(A.siteQuote('pit',c.x+c.width+13,c.y-8).reason,/logement/);assert.match(A.siteQuote('pit',c.x+L.reach+5,c.y).reason,/Trop loin/);
  const [x,y]=out(c);ok(A.siteQuote('pit',x,y));const wood=g.resources.wood;
  assert.match(A.openPit(c.x,c.y-7).reason,/hors des murs/);assert.equal(g.resources.wood,wood,'refus gratuit');
  ok(A.openPit(x,y));assert.equal(g.resources.wood,wood-F.cost.wood);assert.deepEqual(A.sites().pit,{gx:x,gy:y,hits:0});
  assert.equal(g.world.placement(C.BUILDINGS.woodWall,x+3,y+2,0).reason,'Emprise d’une fosse');assert.equal(g.world.placement(C.BUILDINGS.woodWall,x+4,y,0).valid,true);
  const saved=copy(g.serialize());assert.equal(g.restoreSave(saved),true);calm(g);assert.deepEqual(g.corpseChain217.sites().pit,{gx:x,gy:y,hits:0});assert.equal(g.world.placement(C.BUILDINGS.woodWall,x,y,0).valid,false,'emprise reprise');
  const m=g.corpseChain217.marks().find(m=>m.id==='pit');near(m.x,(x+2)*TILE);assert.ok(Math.hypot(m.x-core.x,m.y-core.y)>12*TILE);
});

test('lieux 219 : la pose se fait sur la carte, par le geste du catalogue ; sans choix, première place sûre',()=>{
  const {g,c}=city(),A=g.corpseChain217,action=id=>A.actions().find(a=>a.id===id);
  ok(action('open-pit').run());assert.equal(g.selectedBuild,'corpse219:pit');assert.equal(A.sites().pit,null,'rien avant le clic');assert.equal(g.isLineWall(undefined),false);
  assert.equal(g.placeOne(g.selectedBuild,c.x,c.y+8),false);assert.equal(g.selectedBuild,'corpse219:pit','le geste reste en main');
  // Décidée au dépôt, la place se choisit en marchant ; sans ce geste, rien ne s’ordonne de loin.
  const [x,y]=out(c),py=g.player.y;g.player.y+=14*TILE;assert.equal(g.placeOne(g.selectedBuild,x+2,y+1),true);assert.match(A.pyreQuote().reason,/au dépôt/);g.player.y=py;assert.deepEqual(A.sites().pit,{gx:x,gy:y,hits:0});assert.equal(g.selectedBuild,null);
  ok(action('place-pyre').run());assert.equal(g.placeOne(g.selectedBuild,c.x+3,c.y-2),true);assert.deepEqual(A.sites().pyre,{gx:c.x+2,gy:c.y-3,hits:0});
  assert.equal(action('place-pyre').label,'Déplacer le bûcher');ok(A.placePyre(c.x+1,c.y-3),'déplacé sur sa propre emprise');
  A.receive(20);ok(A.light('wood'));assert.match(A.placePyre(c.x,c.y+8).reason,/Éteignez/);
  // Sans case donnée : la fosse dehors, le bûcher à l'écart du bois.
  const h=city(),B=h.g.corpseChain217;ok(B.openPit());ok(B.placePyre());const s=B.sites();
  assert.ok(s.pit.gy<h.c.y-12||s.pit.gy>=h.c.y+h.c.height+12||s.pit.gx+4<=h.c.x-12||s.pit.gx>=h.c.x+h.c.width+12);assert.equal(B.siteQuote('pyre',s.pyre.gx,s.pyre.gy).risk,null);
});

test('lieux 219 : la fosse ralentit avec le trajet, s’arrête près de la horde, se referme et garde son sol quelques assauts',()=>{
  const {g,c,core}=city({rings:0,outer:0}),A=g.corpseChain217,x=c.x+6,y=c.y+c.height+12;A.receive(500);
  ok(A.openPit(x,y));run(g,F.digSeconds);assert.equal(A.pit().open,true);run(g,10);near(A.pit().fill,10*F.perSecond,'plein rythme à portée');
  g.spawnZombie('walker');const z=g.zombies.at(-1);z.x=(x+6)*TILE;z.y=y*TILE;g.rebuildBuckets?.();run(g,10);near(A.pit().fill,10*F.perSecond,'arrêtée');assert.match(row(g,'Fosse'),/la horde rôde à côté/);
  g.zombies=[];g.rebuildBuckets?.();run(g,F.capacity/F.perSecond);assert.equal(A.pit().open,false);assert.equal(A.pit().closed,1);assert.equal(A.sites().pit,null);
  const wave=g.wave;assert.deepEqual(A.sites().closed,[{gx:x,gy:y,wave}]);assert.match(g.world.placement(C.BUILDINGS.house,x,y,0).reason,/Fosse refermée/);assert.match(A.openPit(x,y).reason,/refermée/);
  g.wave=wave+L.pit.rest;run(g,1);assert.deepEqual(A.sites().closed,[]);assert.equal(g.world.placement(C.BUILDINGS.woodWall,x,y,0).valid,true,'le sol sert de nouveau');
  // Loin : plus lent.
  let far=null;for(let dy=L.reach-4;dy>24&&!far;dy--)for(let dx=-40;dx<=40&&!far;dx++){const at=[C.grid(core.x)+dx,C.grid(core.y)+dy];if(A.siteQuote('pit',...at).ok)far=at;}
  ok(A.openPit(...far));run(g,F.digSeconds);run(g,10);assert.ok(A.pit().fill<10*F.perSecond*.95&&A.pit().fill>=10*F.perSecond*L.pit.farPace-1e-6,String(A.pit().fill));assert.match(row(g,'Fosse'),/à cause du trajet/);
});

test('lieux 219 : la horde éventre la fosse ouverte et disperse le bûcher allumé, par la règle des ouvrages ; aucun corps ne disparaît',()=>{
  const {g,c}=city({rings:0,outer:0}),A=g.corpseChain217,[x,y]=[c.x+5,c.y+c.height+12];A.receive(200);ok(A.openPit(x,y));run(g,F.digSeconds+80);ok(A.placePyre(x+6,y));
  assert.deepEqual(A.targets().map(t=>t.id),['pit219'],'un bûcher éteint n’attire personne');ok(A.light('wood'));assert.deepEqual(A.targets().map(t=>t.id),['pit219','pyre219']);
  const fill=A.pit().fill,pending=A.pending(),buried=state(g).buried,notes=watch(g);
  // Par le moteur : un infecté au contact, pendant l'assaut.
  g.phase='assault';g.phaseTime=0;g.spawnQueue=[];g.pendingSpawns={};g.spawnZombie('walker');const z=g.zombies.at(-1);z.x=(x+2)*TILE;z.y=(y+3)*TILE+z.radius+4;z.attackCooldown=0;g.player.x=c.x*TILE;g.player.y=c.y*TILE-2000;for(const u of g.units)u.regionAbsent=true;
  for(let i=0;i<40&&!A.sites().pit.hits;i++){g.rebuildBuckets?.();g.updateZombies(.1);}assert.ok(A.sites().pit.hits>0,'coup réel de la horde');assert.ok(notes.some(t=>/^Fosse attaquée/.test(t)));
  const hit=id=>A.targets().find(t=>t.id===id).hit;assert.equal(hit('pit219')(L.pit.health),false);
  assert.equal(A.sites().pit,null);near(A.pending(),pending+fill*L.pit.spill);near(state(g).buried,buried-fill*L.pit.spill);assert.equal(A.sites().closed.length,1);assert.ok(notes.some(t=>/^Fosse éventrée/.test(t)));
  assert.equal(hit('pyre219')(L.pyre.health/2),true);assert.equal(hit('pyre219')(L.pyre.health/2),false);assert.equal(A.burning(),null);assert.equal(A.sites().pyre,null);assert.ok(notes.some(t=>/^Bûcher dispersé/.test(t)));assert.doesNotThrow(()=>g.serialize());
  // Ce qui a tenu est remis en état au calme.
  ok((g.phase='calm',g.zombies=[],g.units.forEach(u=>{u.regionAbsent=false;}),g.player.x=g.core().x,g.player.y=g.core().bottom+40,A.openPit(c.x-9,y)));hit('pit219')(10);run(g,1);assert.equal(A.sites().pit.hits,0);
});

test('lieux 219 : le bûcher éclaire, et embrase ce qui brûle à côté après un délai ; la pose l’annonce',()=>{
  const {g,c}=city({rings:0,outer:0}),A=g.corpseChain217,x=c.x+6,y=c.y+c.height+12;put(g,'woodWall',x+3,y+1);
  assert.equal(A.siteQuote('pyre',x,y).risk,C.BUILDINGS.woodWall.name);A.receive(400);ok(A.placePyre(x,y));ok(A.light('wood'));
  assert.ok(g.nightwatch.sources(false).some(l=>l.id==='pyre219'&&l.r===L.pyre.light));
  run(g,L.pyre.heatSeconds-1);assert.equal(g.siege.snapshot().fires.length,0,'un délai pour réagir');run(g,2);assert.equal(g.siege.snapshot().fires.length,1);
  const h=city({rings:0,outer:0}),B=h.g.corpseChain217;B.receive(400);ok(B.placePyre(x,y));ok(B.light('wood'));run(h.g,L.pyre.heatSeconds+20);assert.equal(h.g.siege.snapshot().fires.length,0,'à l’écart, rien ne prend');
});

test('secteurs 219 : les corps rendent malade leur secteur d’abord ; seuil par habitants, moral à la mesure des touchés, victimes du secteur',()=>{
  const {g,walls,c}=city(),A=g.corpseChain217,rows=()=>A.sectors(),notes=watch(g);
  assert.deepEqual(rows().map(r=>r.rank),[1,2,0]);near(rows().reduce((n,r)=>n+r.share,0),1);assert.ok(rows()[1].share>0&&rows()[2].share===0);
  const works=g.sectors219.rings()[1].works.length;assert.ok(works>90);near(rows()[1].cap,K.threshold((g.population||0)*rows()[1].share)+works*Z.perWork,'une longue muraille disperse les corps');
  const outer=walls[1][0];outer.corpseLoad=Math.ceil(rows()[1].cap)+1;
  g.morale=100;run(g,S.graceSeconds+10);assert.deepEqual(rows().map(r=>r.stage),[0,2,0]);assert.equal(A.stage(),2);assert.equal(A.where(),'Deuxième enceinte');
  near(100-g.morale,11*S.moraleDrain*rows()[1].share,'moral');assert.ok(notes.some(t=>/^Salubrité : l’odeur/.test(t)&&/Deuxième enceinte$/.test(t)));
  assert.match(row(g,'Par secteur'),/Deuxième enceinte .*odeur des corps/);
  // Un habitant du secteur tombe malade, pas le mieux portant de la cité.
  const u=g.units.at(-1);u.x=(c.x+c.width+8)*TILE;u.y=(c.y+8)*TILE;u.health=u.maxHealth*.95;const before=u.health;run(g,S.sickSeconds-S.graceSeconds);assert.ok(u.health<before);assert.equal(state(g).ill,1);
  // Lisible dans l'état des secteurs et à la radio.
  g.fallbackOrder.tick();g.sectors219.tick(.5);assert.match(g.sectors219.overview().rows.find(r=>r.label==='Deuxième enceinte').value,/tenu · fièvre/);
  assert.match(Radio.facts(g).find(f=>f.key==='disease').text,/Deuxième enceinte\.$/);
  // Assaini : tout s'arrête.
  outer.corpseLoad=0;run(g,1);assert.equal(A.stage(),0);assert.equal('sectors' in state(g),false);
});

test('secteurs 219 : contagion lente, bornée, sans mort, qui cesse avec son foyer ; un secteur inhabité n’a pas de malade',()=>{
  const {g,walls}=city(),A=g.corpseChain217,at=r=>A.sectors().find(s=>s.rank===r);g.resources.medicine=0;
  walls[1][0].corpseLoad=500;run(g,S.sickSeconds-1);assert.equal(at(1).exposure,0,'pas avant la fièvre');
  run(g,41);near(at(1).exposure,40*Z.spread,'au quart de sa vitesse');near(at(2).exposure,S.sickSeconds+40);
  load(g,m=>{Object.assign(m.corpseChain217,{sectors:[{rank:1,exposure:Z.spreadCap-1},{rank:2,exposure:S.sickSeconds}],exposure:S.sickSeconds,sick:1});});
  run(g,200);assert.equal(at(1).exposure,Z.spreadCap,'jamais de mort par contagion');assert.ok(at(1).stage<5);
  for(const b of g.world.buildings.values())b.corpseLoad=0;run(g,1);assert.deepEqual(A.sectors().map(s=>s.exposure),[0,0,0]);
  // Deuxième enceinte sans logement : foyer, jamais malade lui-même.
  const h=city({outer:0}),B=h.g.corpseChain217;h.walls[1][0].corpseLoad=500;run(h.g,S.sickSeconds-1);assert.equal(B.stage(),0);assert.equal(h.g.units.every(u=>u.health===u.maxHealth),true);run(h.g,S.graceSeconds/Z.spread+10);assert.equal(B.stage(),2,'il gagne le secteur habité voisin');
});

test('secteurs 219 : ouvrir ou ajouter une enceinte ne guérit personne ; une fosse enfermée empoisonne son secteur',()=>{
  const {g,walls}=city({rings:1,outer:0}),A=g.corpseChain217;walls[0][0].corpseLoad=300;run(g,200);const e=state(g).exposure;
  for(const b of walls[0].slice(1,4)){g.world.remove(b);}g.world.navigationVersion++;assert.equal(A.sectors().length,1);assert.equal(A.sectors()[0].name,'La cité');run(g,1);near(state(g).exposure,e+1);
  const k=city({rings:0,outer:0}),B=k.g.corpseChain217,[x,y]=[k.c.x-9,k.c.y+k.c.height+12];B.receive(100);ok(B.openPit(x,y));run(k.g,F.digSeconds+200);const fill=B.pit().fill,load0=B.sectors()[0].load;near(load0,B.pending());
  const r=18,c=k.c;for(let i=c.x-r;i<=c.x+c.width+r-1;i++){put(k.g,'woodWall',i,c.y-r);put(k.g,'woodWall',i,c.y+c.height+r-1);}for(let j=c.y-r+1;j<c.y+c.height+r-1;j++){put(k.g,'woodWall',c.x-r,j);put(k.g,'woodWall',c.x+c.width+r-1,j);}
  assert.equal(B.sectors().length,2);near(B.sectors()[0].load,B.pending()+fill);
});

test('secteurs 219 : les corps frais d’un mur ne pèsent qu’à mesure qu’ils se décomposent ; repris par la sauvegarde',()=>{
  const {g,walls}=city({rings:1,outer:0}),A=g.corpseChain217;walls[0][0].corpseLoad=400;g.phase='assault';run(g,5);near(A.counted(),400*S.siegeWalls);near(A.left(),400);
  calm(g);run(g,Z.ripenSeconds/2);near(A.counted(),400*(1+S.siegeWalls)/2);const saved=copy(g.serialize());assert.ok(saved.expansions127.modules.corpseChain217.ripe<1);assert.equal(g.restoreSave(saved),true);calm(g);
  run(g,Z.ripenSeconds/2+1);near(g.corpseChain217.counted(),400);assert.equal('ripe' in state(g),false);
});

test('chaleur 219 : la saison compte une seule fois ; la canicule hâte le mal, le froid sec le retient',()=>{
  const {g,walls}=city({rings:1,outer:0}),A=g.corpseChain217,season=i=>{g.wave=1+i*C.Seasons219Rules.assaults;};walls[0][0].corpseLoad=400;
  const rate=weather=>{g.weather=weather;const e=state(g).exposure;run(g,10);return(state(g).exposure-e)/10;},rot=i=>C.Seasons219Rules.seasons[i].factors.rot||1;
  season(0);near(rate(.3),1);near(rate(0),W.dry);near(rate(.9),W.wet);
  season(1);near(rate(.3),rot(1));near(rate(0),rot(1)*R.heat.summerDry,'canicule');near(rate(.9),rot(1)*W.wet);g.weather=0;assert.match(row(g,'Ensuite'),/la chaleur hâte le mal/);
  season(3);near(rate(0),rot(3)*W.dry);assert.ok(rot(3)*W.dry<1);
});

test('nécropole 219 : elle garde des corps au froid et en met au tombeau, même pendant l’assaut ; démolie, ils comptent de nouveau',()=>{
  const {g}=city({age:C.GreatWorks217Rules.startAge,rings:1,outer:0}),steps=C.GreatWorks217Rules.works.necropolis.steps.length;g.corpseChain217.receive(N.keep+30);
  assert.match(row(g,'Nécropole'),/^Achevée, elle garde/);near(g.corpseChain217.counted(),N.keep+30);
  load(g,m=>{m.greatWorks217.works.necropolis={steps,left:0,wave:1};});const A=g.corpseChain217;assert.equal(g.greatWorks217.done('necropolis'),true);
  near(A.counted(),30);near(A.kept(),N.keep);near(A.left(),N.keep+30,'ils restent à traiter');assert.match(row(g,'Nécropole'),/corps gardés au froid/);
  g.phase='assault';const buried=state(g).buried;run(g,100);near(A.pending(),N.keep+30-100*N.perSecond);near(state(g).buried,buried+100*N.perSecond);
  g.phase='calm';load(g,m=>{m.greatWorks217.works.necropolis.steps=steps-1;});near(g.corpseChain217.counted(),g.corpseChain217.pending());
});

test('lieux 219 : une campagne d’avant garde sa fosse sous le dépôt et sa maladie de cité',()=>{
  const {g,walls,core}=city(),old={...K.initial(),active:true,pending:50,pitOpen:true,pitFill:33};load(g,m=>{m.corpseChain217=copy(old);});const A=g.corpseChain217;
  assert.equal(A.placed(),false);assert.deepEqual(state(g),old);assert.deepEqual(A.targets(),[]);assert.deepEqual(A.sectors(),[]);assert.deepEqual(A.views(),[]);assert.deepEqual(K.fpsBoxes(g),[]);assert.match(A.pyreQuote().reason,/reste au dépôt/);
  const pit=A.marks()[0];assert.ok(Math.hypot(pit.x-core.x,pit.y-core.y)<6*TILE);run(g,40);near(A.pit().fill,33+40*F.perSecond);
  for(const w of g.world.buildings.values())w.corpseLoad=0;[...g.world.buildings.values()].find(b=>b.id===walls[1][0].id).corpseLoad=K.threshold(g.population)-60;run(g,20);assert.equal(A.stage(),0,'seuil de la cité entière');
  assert.equal(LOCAL.some(k=>k in state(g)),false);assert.equal(A.actions().some(a=>a.id==='place-pyre'),false);
});
const LOCAL=['places','pitSite','pyreSite','closed','sectors','ripe'];

test('lieux 219 : dessins et boîtes FPS, lecture seule ; aucun hasard ; branchements',()=>{
  const {g,c}=city({rings:0,outer:0}),A=g.corpseChain217,y=c.y+c.height+12;A.receive(300);ok(A.openPit(c.x+5,y));run(g,F.digSeconds+300);ok(A.placePyre(c.x+11,y));ok(A.light('wood'));
  const list=A.views();assert.deepEqual(list.map(v=>v.kind),['pit','pyre']);assert.ok(K.fpsBoxes(g).length>15);for(const {box,tint}of K.fpsBoxes(g)){for(const k of['x','y','z','w','h','d'])assert.ok(Number.isFinite(box[k]));assert.equal(tint.length,3);}
  const calls=[],ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{calls.push(k);for(const v of a)if(typeof v==='number')assert.ok(Number.isFinite(v),k);},set:(o,k,v)=>{o[k]=v;return true;}});
  const before=JSON.stringify({...g.serialize(),timestamp:0}),entry=g.depthEntries({left:0,top:0,right:1e5,bottom:1e5}).find(e=>e.kind==='corpseChain217');entry.draw(ctx);assert.ok(calls.includes('drawImage')&&calls.includes('fillText'),'feu commun aux bâtiments');
  // Sans le peintre commun, le tracé de repli dessine encore le feu.
  const blaze=globalThis.DeadwallSiegeView219;calls.length=0;try{globalThis.DeadwallSiegeView219=undefined;entry.draw(ctx);}finally{globalThis.DeadwallSiegeView219=blaze;}assert.ok(calls.includes('quadraticCurveTo'));
  assert.equal(A.drawMarks(ctx),0,'rien sous le dépôt');A.overview();A.actions();A.render();assert.equal(JSON.stringify({...g.serialize(),timestamp:0}),before);
  const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');assert.ok(read('src/great-works219.js').includes('corpseChain217?.targets?.()'));assert.ok(read('src/vertical-citadel175-render.js').includes('DeadwallCorpseChain217?.fpsBoxes'));
});

test('porteurs 219 : la fosse posée hors des murs est rejointe à pied, par la porte',()=>{
  const {g,c,core}=city({rings:1,outer:0}),A=g.corpseChain217,u=g.units.find(u=>u.kind==='worker');g.units=[u];
  ok(A.openPit(c.x-6,c.y-14));run(g,F.digSeconds);load(g,m=>{m.corpseChain217.crew=[{id:u.id,load:3}];});const v=g.units[0];v.x=core.x;v.y=core.top-20;v.carry=0;g.zombies=[];g.corpses=[];
  let far=0;for(let i=0;i<1200&&A.crew()[0].load>0;i++){g.elapsed+=.05;g.updateUnits(.05);A.tick(.05);far=Math.max(far,core.y-v.y);}
  assert.equal(A.crew()[0].load,0,A.crew()[0].text);assert.ok(far>8*TILE,'sorti des murs : '+far);assert.ok(A.pending()+A.pit().fill>2.9);
});
