'use strict';
// Secteurs perdus, sacrifiés et repris (docs/GAME_BIBLE.md §8.3).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),M=require('../src/sectors219.js'),Fallback=require('../src/fallback-order.js'),Radio=require('../src/city-radio217.js'),Districts=require('../src/districts.js'),Reveal=require('../src/age-reveal.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const T=globalThis.DeadwallTactics||require('../src/tactics.js');
const R=C.Sectors219Rules,root=path.join(__dirname,'..'),copy=v=>JSON.parse(JSON.stringify(v)),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-6,(m||'')+' '+a+' ≠ '+b),saved=g=>g.serialize().expansions127.modules.sectors219;
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
function toAge(g,age){const data=g.serialize();data.urban.peakScore=Math.max(data.urban.peakScore,C.CITY_TIERS[age].requiredScore);data.urban.progression151={version:1,age};assert.equal(g.restoreSave(data),true);g.refreshMetrics(true);assert.equal(g.tier.id,age);}
function put(g,type,gx,gy){const B=g.core().constructor,b=new B(g.nextId++,type,gx,gy,0,1);g.world.add(b);g.world.navigationVersion++;return b;}
// Enceinte de palissades réelle autour du centre, avec une porte au nord (voir tests/districts.test.cjs).
function enclose(g,r){
  const c=T.footprint(g.core()),placed=[],add=(...a)=>placed.push(put(g,...a));
  const x0=c.x-r,x1=c.x+c.width+r-1,y0=c.y-r,y1=c.y+c.height+r-1;
  for(let x=x0;x<=x1;x++){if(x===c.x)add('gate',x,y0);else if(x!==c.x+1)add('woodWall',x,y0);add('woodWall',x,y1);}
  for(let y=y0+1;y<y1;y++){add('woodWall',x0,y);add('woodWall',x1,y);}
  return{placed,gate:placed.find(b=>T.isGate(b)),wall:placed.find(b=>b.gy===y1&&b.gx===c.x)};
}
// Deux enceintes, une maison, un entrepôt et une ferme entre les deux.
function city({age=R.sacrifice.startAge,seed='17117'}={}){
  const {g,doc}=bootDocument134();Fallback.install(g,doc);Radio.install(g,doc);Districts.install(g,doc);
  g.startNew('standard',seed);g.campaignIntro132?.skip?.();toAge(g,age);
  // Terrain dégagé : seuls le centre et les ouvrages du test restent, le Commandant est au centre.
  for(const b of [...g.world.buildings.values()])if(b.type!=='core')g.world.remove(b);
  const core=g.core(),c=T.footprint(core),inner=enclose(g,4),outer=enclose(g,12);
  const store=put(g,'warehouse',c.x-9,c.y),house=put(g,'house',c.x+c.width+6,c.y),farm=put(g,'farm',c.x-9,c.y+5);
  g.player.x=core.x;g.player.y=core.bottom+40;for(const u of g.units){u.x=core.x;u.y=core.bottom+40;}
  g.phase='calm';g.phaseTime=1e6;g.refreshMetrics(true);
  for(const k of C.RESOURCE_KEYS)g.resources[k]=g.storage*.8;
  return{g,doc,inner,outer,store,house,farm,c,mid:{x:core.x-160,y:(c.y+c.height+6)*C.TILE}};
}
// Le relevé des brèches, la radio, puis les secteurs : le même ordre que le pas du jeu.
function step(g,seconds=1){for(let t=0;t<seconds;t+=.5){g.elapsed+=.5;g.fallbackOrder.tick();g.breach217.tick();g.cityRadio217.tick();g.sectors219.tick(.5);}}
function horde(g,n,at){const list=[];for(let i=0;i<n;i++){assert.notEqual(g.spawnZombie('walker'),false);const z=g.zombies.at(-1);z.x=at.x+(i%5)*14;z.y=at.y+Math.floor(i/5)*14;list.push(z);}return list;}
const assault=g=>{g.phase='assault';g.phaseTime=0;g.spawnQueue=[];g.pendingSpawns={};step(g,1);};
const fell=(g,b)=>{g.destroyBuilding(b);g.world.navigationVersion++;};
const kill=(g,list)=>{for(const z of list)z.dead=true;g.zombies=g.zombies.filter(z=>!z.dead);};
const day=g=>{g.phase='calm';g.phaseTime=1e6;};
function fall(k){assault(k.g);fell(k.g,k.outer.wall);step(k.g,1);const foes=horde(k.g,12,k.mid);step(k.g,R.loss.seconds+1);assert.equal(k.g.sectors219.status(2).lost,true);return foes;}

test('secteurs 219 : règles gelées, sacrifice plus doux en tout, état validé strictement',()=>{
  assert.ok([R,R.loss,R.sacrifice,R.linger].every(Object.isFrozen));
  assert.ok(R.sacrifice.saved>R.loss.saved&&R.sacrifice.morale<R.loss.morale&&R.sacrifice.decay<R.loss.decay&&R.sacrifice.floor>R.loss.floor);
  assert.ok(R.loss.floor>C.BATTLEFIELD_RULES.fragileWallRatio,'une ruine n’est pas un pan menacé');
  assert.deepEqual(M.validate(undefined),M.initial());assert.equal(M.initial().active,false);assert.equal(M.fresh().active,true);
  const good={version:1,active:true,losses:[{rank:2,wave:4,chosen:false,ids:[5,9]},{rank:3,wave:4,chosen:true,ids:[12]}],night:{wave:4,lost:[2,3],retaken:[]}};
  assert.deepEqual(M.validate(copy(good)),good);
  const bad=change=>{const raw=copy(good);change(raw);assert.throws(()=>M.validate(raw),/Secteurs 219/,String(change));};
  bad(s=>{s.extra=1;});bad(s=>{s.version=2;});bad(s=>{s.active=false;});bad(s=>{s.losses[0].rank=1;});bad(s=>{s.losses[0].rank=3;});bad(s=>{s.losses[0].rank=9;});bad(s=>{s.losses[1].ids=[5];});
  bad(s=>{s.losses[0].ids=[];});bad(s=>{s.losses[0].ids=[0];});bad(s=>{s.losses[0].chosen=1;});bad(s=>{s.losses[0].wave=-1;});bad(s=>{s.night.lost=[2,2];});bad(s=>{s.night.lost=[1];});bad(s=>{delete s.night.retaken;});bad(s=>{s.night=3;});
  for(const raw of [null,[],'x',{}])assert.throws(()=>M.validate(raw),/Secteurs 219/);
});

test('secteurs 219 : module inscrit partout, sans tirage ni horloge',()=>{
  const kit=read('src/expansion-kit.js'),ui=read('src/expansion-ui.js'),html=read('index.html');
  assert.ok(kit.indexOf("'sectors219'")>0&&kit.indexOf("'sectors219'")<kit.indexOf("'openworld217','balance217','breach217']"));
  assert.equal(ui.split('sectors219').length-1,5);assert.ok(read('sw.js').includes('"src/sectors219.js"'));
  for(const before of ['corpse-heaps217','fallback-order','city-radio217','districts','district-command219'])assert.ok(html.indexOf('src/sectors219.js')>html.indexOf('src/'+before+'.js'),before);
  const source=read('src/sectors219.js');for(const word of ['Math.random','.random','localStorage','Date.now','performance.now','setTimeout','setInterval','units.push','spawnZombie','world.remove','destroyBuilding'])assert.equal(source.includes(word),false,word);
  const entry=Reveal.rules(C).entries.find(e=>e.key==='sacrifice');assert.equal(entry.age,8);assert.ok(entry.ids.includes('cityRadio217-d2-sacrifice'));
  assert.match(read('src/age-reveal.js'),/sacrificeKnown\(\)/,'consigne déjà donnée ou ancienne campagne : bouton gardé');
});

test('secteurs 219 : tenu, menacé, contesté ; une seule enceinte ne perd rien par cette règle',()=>{
  const {g,outer,mid}=city();step(g,1);
  assert.deepEqual(g.sectors219.all().map(r=>[r.rank,r.state]),[[1,'held'],[2,'held']]);assert.deepEqual(g.sectors219.front(),{rank:2,name:'Deuxième enceinte'});
  g.phase='assault';outer.wall.health=outer.wall.maxHealth*.2;step(g,1);assert.equal(g.sectors219.status(2).state,'threatened');assert.equal(g.sectors219.status(1).state,'held');
  fell(g,outer.wall);step(g,1);const row=g.sectors219.status(2);assert.equal(row.state,'contested');assert.equal(row.breached,true,'l’enceinte percée garde son rang');assert.equal(g.districts.rings().length,1);
  // Trop peu d'infectés, ou autant de défenseurs : le secteur tient.
  const few=horde(g,R.loss.infected-1,mid);step(g,R.loss.seconds+2);assert.equal(g.sectors219.status(2).state,'contested');assert.equal(g.sectors219.status(2).infected,R.loss.infected-1);
  kill(g,few);horde(g,R.loss.infected,mid);step(g,R.loss.seconds-2);assert.deepEqual(g.sectors219.lost(),[],'il faut du temps');

  const one=city();for(const b of one.outer.placed)one.g.world.remove(b);one.g.world.navigationVersion++;assault(one.g);fell(one.g,one.inner.wall);step(one.g,1);
  horde(one.g,20,{x:one.g.core().x-40,y:one.g.core().bottom+20});step(one.g,30);
  assert.equal(one.g.sectors219.status(1).state,'contested');assert.deepEqual(one.g.sectors219.lost(),[]);assert.equal(one.g.sectors219.lose(1),false);assert.deepEqual(saved(one.g).losses,[]);
});

test('secteurs 219 : perdu, le secteur ne produit, ne loge ni ne stocke plus ; sa signature et sa ligne intérieure restent',()=>{
  const k=city(),{g,store,house,farm,inner}=k,notes=watch(g),before={storage:g.storage,housing:g.housing,signature:g.signature,wood:g.resources.wood,morale:g.morale,size:g.world.buildings.size};
  fall(k);const share=store.def.storage/before.storage;
  assert.equal(g.storage,before.storage-store.def.storage);assert.equal(g.housing,Math.max(1,before.housing-house.def.housing));near(g.resources.wood,before.wood*(1-share));near(g.morale,before.morale-R.loss.morale);
  assert.equal(g.world.buildings.size,before.size-1,'seul le mur abattu manque');
  assert.ok(notes.some(t=>/^Deuxième enceinte perdue/.test(t)));assert.ok(notes.some(t=>/Ligne touchée : deuxième enceinte/.test(t)));assert.ok(notes.every(t=>!/^Secteur (nord|sud|est|ouest) perdu/.test(t)));
  for(const b of [store,house,farm])assert.equal(g.sectors219.out(b),true);for(const b of [...inner.placed,g.core()])assert.equal(g.sectors219.out(b),false,'la ligne intérieure n’est pas du secteur');
  g.refreshMetrics(true);assert.ok(g.signature>=before.signature-1,'la signature reste');assert.equal(g.storage,before.storage-store.def.storage,'pas de cumul');
  // Le moteur : la ferme s'arrête, la marque du siège ne l'efface pas.
  g.update(.05);assert.equal(farm.siegeOffline,true);const food=g.resources.food=10;g.economyTick(1);assert.ok(g.resources.food<=food);assert.equal(g.productionActivity159.has(farm),false);
  assert.deepEqual(g.sectors219.front(),{rank:1,name:'Enceinte intérieure'},'la vague suivante trouve la ligne intérieure');
  assert.match(globalThis.DeadwallSiegeReadout.lineSentence(g),/enceinte intérieure, 1 secteur à reprendre/);
});

test('secteurs 219 : un bâtiment construit dans un secteur perdu partage son arrêt, un mur non',()=>{
  const k=city(),{g,c}=k;step(g,1);fall(k);const housing=g.housing,storage=g.storage;
  const house=put(g,'house',c.x+c.width+6,c.y+5),inside=put(g,'house',c.x+c.width+1,c.y),wall=put(g,'woodWall',c.x-7,c.y-7);g.refreshMetrics(true);step(g,1);
  assert.equal(g.sectors219.out(house),true);assert.equal(house.siegeOffline,true);assert.equal(g.sectors219.out(inside),false,'derrière la ligne intérieure, il sert');assert.equal(g.sectors219.out(wall),false);
  assert.equal(g.housing,housing+inside.def.housing);assert.equal(g.storage,storage);assert.doesNotThrow(()=>M.validate(copy(saved(g))));
});

test('secteurs 219 : dégradation lente jusqu’à un plancher, jamais de suppression ; un ouvrage déjà plus bas n’est ni soigné ni achevé',()=>{
  const k=city(),{g,store,house}=k;house.health=house.maxHealth*.1;fall(k);const h=store.health,size=g.world.buildings.size;
  g.sectors219.tick(10);near(store.health,h-store.maxHealth*R.loss.decay*10);
  for(let i=0;i<200;i++)g.sectors219.tick(10);near(store.health,store.maxHealth*R.loss.floor);near(house.health,house.maxHealth*.1);assert.equal(g.world.buildings.size,size);
});

test('secteurs 219 : une part des infectés stagne, l’assaut peut finir, ils vont sur qui s’approche sans frapper les murs',()=>{
  const k=city(),{g}=k,foes=fall(k),held=foes.filter(z=>g.sectors219.lingers(z));
  assert.deepEqual(held,foes.filter(z=>z.id%R.linger.every===0));assert.ok(held.length>0&&held.length<=R.linger.stay);
  kill(g,foes.filter(z=>!held.includes(z)));const at=held.map(z=>[z.x,z.y]),health=[...g.world.buildings.values()].reduce((n,b)=>n+b.health,0);
  g.spawnQueue=[];g.pendingSpawns={};for(let i=0;i<40;i++)g.updateZombies(.05);
  assert.deepEqual(held.map(z=>[z.x,z.y]),at);near([...g.world.buildings.values()].reduce((n,b)=>n+b.health,0),health);
  g.updateDirector(.05);assert.equal(g.phase,'aftermath','l’assaut finit malgré eux');
  g.player.x=k.mid.x+190;g.player.y=k.mid.y;step(g,.5);const z=held[0],gap=()=>Math.hypot(z.x-g.player.x,z.y-g.player.y),far=gap();
  for(let i=0;i<20;i++)g.updateZombies(.05);assert.ok(gap()<far-5,'il va sur le Commandant');
  // Hors d'un secteur perdu, un infecté garde l'assaut ouvert.
  g.player.x=g.core().x;g.player.y=g.core().bottom+40;g.phase='assault';horde(g,1,{x:g.core().x,y:(k.c.y-20)*C.TILE});step(g,.5);g.updateDirector(.05);assert.equal(g.phase,'assault');
});

test('secteurs 219 : reconquête en trois temps, structures rendues à leur intégrité restante, bilan sauvegardé',()=>{
  const k=city(),{g,store,house,outer,doc}=k,full={storage:g.storage,housing:g.housing},foes=fall(k),wave=g.wave,notes=watch(g);
  assert.deepEqual(g.sectors219.night(),{wave,lost:[2],retaken:[]});
  const steps=()=>g.sectors219.status(2).steps.map(s=>s.done);assert.deepEqual(steps(),[false,false,false]);
  // Une sauvegarde au milieu : la perte, la nuit et les bâtiments arrêtés sont retrouvés.
  const data=copy(g.serialize());assert.equal(g.restoreSave(data),true);assert.deepEqual(saved(g),data.expansions127.modules.sectors219);assert.deepEqual(g.sectors219.night(),{wave,lost:[2],retaken:[]});
  assert.equal(g.storage,full.storage-store.def.storage);step(g,1);assert.equal(g.sectors219.status(2).lost,true);assert.ok(g.zombies.some(z=>g.sectors219.lingers(z)),'les mêmes infectés stagnent encore');
  day(g);step(g,1);assert.equal(g.sectors219.status(2).state,'lost');
  put(g,'woodWall',outer.wall.gx,outer.wall.gy);step(g,1);assert.deepEqual(steps(),[true,false,false]);assert.equal(g.sectors219.status(2).state,'contested');
  const b=g.world.buildings.get(store.id),kept=b.health;step(g,20);near(b.health,kept,'isolé, il ne se dégrade plus');assert.ok(kept<b.maxHealth);
  g.updateUI();assert.match(doc.getElementById('sectors219List').children[1].textContent,/DEUXIÈME ENCEINTE · contesté/);assert.equal(doc.getElementById('sectors219Steps').children.length,3);
  g.phase='assault';step(g,1);assert.equal(g.sectors219.status(2).state,'lost','la nuit suivante le reperd');day(g);step(g,1);const left=b.health;assert.ok(left<kept);
  kill(g,[...g.zombies]);step(g,1);
  assert.deepEqual(g.sectors219.lost(),[]);assert.equal(g.sectors219.status(2).state,'retaken');assert.deepEqual(g.sectors219.night(),{wave,lost:[2],retaken:[2]});
  assert.ok(notes.some(t=>/^Deuxième enceinte reprise/.test(t)));near(b.health,left,'aucun soin');assert.equal(b.siegeOffline,false);assert.equal(g.storage,full.storage);assert.equal(g.housing,full.housing);
  assert.deepEqual(saved(g).night,{wave,lost:[2],retaken:[2]});assert.deepEqual(globalThis.DeadwallSiegeReadout.sectorLines(g,wave),[['Secteurs perdus','Deuxième enceinte'],['Secteurs repris','Deuxième enceinte']]);
  g.wave++;g.phase='warning';step(g,1);assert.deepEqual(g.sectors219.night(),{wave:wave+1,lost:[],retaken:[]});assert.notEqual(g.sectors219.status(2).state,'retaken');
  assert.equal(foes.length,12);assert.ok(house);
});

test('secteurs 219 : le sacrifice passe par la radio, un seul à la fois, à partir de l’âge 9',()=>{
  const young=city({age:R.sacrifice.startAge-1});step(young.g,1);assert.match(young.g.sectors219.sacrificeQuote(2).reason,/à partir de l’âge/);assert.deepEqual(young.g.sectors219.actions(),[]);
  const k=city(),{g,outer,store}=k;step(g,1);g.phase='warning';step(g,1);const total=g.storage,wood=g.resources.wood;
  assert.equal(g.sectors219.sacrificeQuote(1).ok,false);assert.equal(g.sectors219.sacrificeQuote(3).ok,false);
  const action=g.sectors219.actions().find(a=>a.id==='sacrifice-2');assert.equal(action.disabled,false);assert.equal(action.run().ok,true);
  assert.equal(g.cityRadio217.sacrificed().ring,2);assert.equal(g.fallbackOrder.status().mode,'everyone');assert.equal(T.gateMode(outer.gate),'open');assert.equal(g.districts.lineRank(),1);
  const row=g.sectors219.status(2);assert.equal(row.lost&&row.chosen,true);assert.equal(row.label,'perdu par choix');
  near(g.resources.wood,Math.min(total-store.def.storage,wood*(1-store.def.storage/total*(1-R.sacrifice.saved))));
  const held=copy(g.resources);step(g,3);assert.deepEqual(copy(g.resources),held,'une seule fois');assert.equal(T.gateMode(k.inner.gate),'closed','la porte intérieure est scellée');
  assert.equal(g.sectors219.sacrifice(2).ok,false);assert.equal(g.sectors219.lose(2),false,'un secteur sacrifié ne se perd pas en plus');
  day(g);assert.equal(g.fallbackOrder.standDown(),true);assert.equal(g.cityRadio217.isolate().ok,true);step(g,1);
  assert.equal(g.cityRadio217.sacrificed(),null);assert.deepEqual(g.sectors219.lost(),[]);assert.deepEqual(g.sectors219.night().retaken,[2]);
  // Une consigne « sacrifier » appliquée par la cité a les mêmes conséquences ; un secteur déjà perdu ne se sacrifie plus.
  const q=city();step(q.g,1);assert.equal(q.g.cityRadio217.setDistrictOrder(2,'sacrifice').ok,true);assault(q.g);fell(q.g,q.outer.wall);step(q.g,2);assert.equal(q.g.sectors219.status(2).chosen,true);
  const p=city();step(p.g,1);fall(p);assert.match(p.g.sectors219.sacrificeQuote(2).reason,/déjà perdu/);assert.equal(p.g.cityRadio217.sacrificed(),null);
});

test('secteurs 219 : abandonner à temps vaut toujours mieux que perdre',()=>{
  // Calcul pur, sur une grille large : stocks, part, place restante, réserve, moral.
  for(const stock of [0,1,300,900,1000])for(const share of [0,.1,.5,.95])for(const bag of [null,{wood:0},{wood:300}])for(const morale of [0,2,5,80]){
    const facts={resources:{wood:stock,food:stock/2},share,room:1000*(1-share),reserve:bag,morale},lost=M.outcome(facts,false),given=M.outcome(facts,true);
    for(const k of ['wood','food'])assert.ok(given.resources[k]>=lost.resources[k]-1e-9&&given.resources[k]<=stock+(bag?.[k]||0)+1e-9,JSON.stringify(facts));
    assert.ok(given.morale>=lost.morale);
  }
  // Même cité, même réserve de district : les deux issues jouées en entier.
  const run=chosen=>{
    const k=city(),{g}=k;step(g,1);assert.equal(g.districtCommand219.setLead(2,'companion','lea').ok,true);g.player.x=g.core().x+80;g.player.y=g.core().y;
    for(let i=0;i<2;i++){const q=g.districtCommand219.stock(2,'wood');assert.equal(q.ok,true,q.reason);}
    for(const key of C.RESOURCE_KEYS)g.resources[key]=Math.min(g.resources[key],g.storage*.5);const people=g.units.length;
    if(chosen){g.phase='warning';step(g,1);assert.equal(g.sectors219.sacrifice(2).ok,true);}else fall(k);
    assert.deepEqual(g.districtCommand219.reserve(2),{wood:0,scrap:0,stone:0});
    const after=copy(g.resources),morale=g.morale;for(let i=0;i<30;i++)g.sectors219.tick(10);
    return{after,morale,health:k.store.health/k.store.maxHealth,people:people-g.units.filter(u=>!u.dead).length};
  };
  const lost=run(false),given=run(true);
  for(const key of C.RESOURCE_KEYS)assert.ok(given.after[key]>lost.after[key],key);assert.ok(given.morale>lost.morale);assert.ok(given.health>lost.health);assert.ok(given.people<=lost.people);
});

test('secteurs 219 : ancienne campagne inchangée, fiche en lecture seule',()=>{
  const k=city(),{g}=k,data=copy(g.serialize());delete data.expansions127.modules.sectors219;assert.equal(g.restoreSave(data),true);
  assert.equal(g.sectors219.active(),false);assert.deepEqual(saved(g),M.initial(),'la forme inactive reste écrite');
  const storage=g.storage,notes=watch(g);assault(g);fell(g,g.world.buildings.get(k.outer.wall.id));step(g,1);const foes=horde(g,12,k.mid);step(g,20);
  assert.equal(g.storage,storage);assert.equal(foes.some(z=>g.sectors219.lingers(z)),false);assert.deepEqual(g.sectors219.lost(),[]);assert.equal(g.sectors219.night(),null);assert.equal(g.sectors219.status(2),null);assert.equal(g.sectors219.lose(2),false);
  assert.deepEqual(g.sectors219.actions(),[]);assert.match(g.sectors219.overview().summary,/avant la règle/);assert.ok(notes.every(t=>!/Ligne touchée|^Front /.test(t)));assert.deepEqual(saved(g),M.initial());
  const live=city();step(live.g,1);const before=JSON.stringify(live.g.serialize().expansions127),rng=live.g.random.state;
  assert.ok(live.g.sectors219.overview().rows.length>=5);live.g.sectors219.actions();live.g.updateUI();
  assert.equal(JSON.stringify(live.g.serialize().expansions127),before);assert.equal(live.g.random.state,rng);
});

// ——— Repli dans l'enceinte choisie ———
const closedGates=k=>[k.inner.gate,k.outer.gate].map(b=>k.g.world.buildings.get(b.id)).filter(b=>T.gateMode(b)==='closed').length;
const zoneAt=(g,rank)=>g.districts.rings()[rank-1];
// Marche réelle : le pas des équipiers, puis le relevé du repli. Aucune porte de la ligne ne se ferme sur un retardataire.
function march(k,seconds,rank){
  const {g}=k;
  for(let t=0;t<seconds&&!g.fallbackOrder.status().sealed;t+=.05){
    g.elapsed+=.05;g.updateUnits(.05);
    if(Math.round(t*20)%10===0){g.fallbackOrder.tick();const ring=zoneAt(g,rank);if(ring.gates.some(b=>T.gateMode(b)==='closed'))assert.ok(g.units.every(u=>u.dead||ring.contains(u)),'verrouillé avec quelqu’un dehors');}
  }
  return g.fallbackOrder.status().sealed;
}
function scatter(k){
  const {g,c}=k,soldiers=g.units.filter(u=>u.kind==='soldier'),others=g.units.filter(u=>u.kind!=='soldier');
  while(others.length<4){const u=g.createProtectedSurvivor('worker',g.core().x,g.core().bottom+40);assert.ok(u);others.push(u);}
  if(!soldiers.length){const u=g.createProtectedSurvivor('soldier',g.core().x,g.core().bottom+40);assert.ok(u);soldiers.push(u);}
  const north={x:(c.x+1)*C.TILE,y:(c.y-16)*C.TILE};
  [...others,...soldiers].forEach((u,i)=>{u.x=north.x+(i%4)*20;u.y=north.y+Math.floor(i/4)*20;u.navigation=null;});
  return{soldiers,others};
}

test('repli 219 : habitants aux logements de l’enceinte choisie, sections près de ses portes, verrouillée après le dernier passage',()=>{
  const k=city(),{g,house,outer}=k,{soldiers,others}=scatter(k),stock=g.world.buildings.size;step(g,.5);
  assert.equal(g.sectors219.shelter(),true);assert.equal(g.districts.setLine(2),true);assert.equal(g.fallbackOrder.everyone(),true);
  const spots=others.map(u=>g.fallbackOrder.refuge(u));assert.ok(spots.some(r=>r.x===house.x&&r.y===house.y),'la maison du district sert d’abri');
  assert.equal(g.getSquadSummary()[0].retreatTarget.type,'enclosure');
  assert.equal(march(k,120,2),true,'tout le monde est entré');assert.equal(T.gateMode(outer.gate),'closed');assert.equal(T.gateMode(k.inner.gate),'auto');
  for(let i=0;i<600;i++){g.elapsed+=.05;g.updateUnits(.05);}
  assert.ok(others.some(u=>Math.hypot(u.x-house.x,u.y-house.y)<=C.WORKER_RULES.retreatRadius),'un habitant est à la maison');
  const ring=zoneAt(g,2),near=g.districts.rings()[0];for(const u of soldiers){assert.ok(ring.contains(u)&&!near.contains(u),'la section reste dans le secteur');assert.ok(Math.hypot(u.x-outer.gate.x,u.y-outer.gate.y)<C.TILE*8,'près de la porte');}
  assert.equal(g.world.buildings.size,stock);assert.equal(g.fallbackOrder.standDown(),true);assert.equal(T.gateMode(outer.gate),'auto');assert.equal(g.fallbackOrder.refuge(others[0]),null);
});

test('repli 219 : une porte que le Commandant tenait fermée se rouvre pour les retardataires, puis se referme ; sauvegarde au milieu',()=>{
  const k=city(),{g,outer,inner}=k;scatter(k);assert.equal(g.setGateMode('closed',outer.gate),true);assert.equal(g.setGateMode('closed',inner.gate),true);
  assert.equal(g.districts.setLine(2),true);g.fallbackOrder.everyone();g.fallbackOrder.tick();
  assert.equal(T.gateMode(outer.gate),'auto','personne n’est enfermé dehors');assert.equal(T.gateMode(inner.gate),'closed','la ligne intérieure ne gêne personne');
  for(let i=0;i<60;i++){g.elapsed+=.05;g.updateUnits(.05);}
  const data=copy(g.serialize());assert.deepEqual(data.expansions127.modules.fallback217.reopened,[outer.gate.id]);assert.equal(data.expansions127.modules.fallback217.line,2);
  assert.equal(g.restoreSave(data),true);assert.deepEqual(copy(g.serialize()).expansions127.modules.fallback217,data.expansions127.modules.fallback217);
  assert.equal(g.fallbackOrder.status().mode,'everyone');assert.equal(march(k,120,2),true);
  const door=g.world.buildings.get(outer.gate.id);assert.equal(T.gateMode(door),'closed');assert.equal(Object.hasOwn(g.fallbackOrder.snapshot(),'reopened'),false);
  // Quelqu'un reste dehors après le verrouillage : la porte se rouvre pour lui.
  const late=g.units.find(u=>!u.dead);late.x=door.x;late.y=door.y-C.TILE*4;late.navigation=null;g.fallbackOrder.tick();assert.equal(T.gateMode(door),'auto');assert.equal(g.fallbackOrder.status().sealed,false);
  assert.equal(march(k,60,2),true);g.fallbackOrder.standDown();assert.equal(T.gateMode(door),'closed','la porte du Commandant reste comme il l’avait laissée');
  const V=Fallback.validate,ok=data.expansions127.modules.fallback217;for(const bad of [{...ok,reopened:[]},{...ok,reopened:[1,1]},{...ok,reopened:['1']},{...ok,mode:'fighters'}])assert.throws(()=>V(bad),/Repli 217/);
});

test('repli 219 : l’enceinte tombe, le repli passe derrière celle encore fermée, même après reprise',()=>{
  const k=city(),{g,outer,inner,house}=k,notes=watch(g);scatter(k);g.districts.setLine(2);g.fallbackOrder.everyone();assert.equal(march(k,120,2),true);
  assault(g);fell(g,outer.wall);step(g,1);
  assert.equal(notes.filter(t=>/^Enceinte tombée : le repli passe derrière l’enceinte intérieure/.test(t)).length,1);
  assert.ok(g.units.filter(u=>u.kind!=='soldier').every(u=>{const r=g.fallbackOrder.refuge(u);return zoneAt(g,1).contains(r)&&r.x!==house.x;}),'plus d’abri dans le secteur ouvert');
  assert.equal(closedGates(k)<=1,true);const data=copy(g.serialize());assert.equal(data.expansions127.modules.fallback217.line,1);assert.equal(g.restoreSave(data),true);
  assert.equal(march(k,120,1),true);assert.equal(T.gateMode(g.world.buildings.get(inner.gate.id)),'closed');
});

test('repli 219 : une campagne d’avant la règle rentre toujours au centre',()=>{
  const k=city(),{g}=k,data=copy(g.serialize());assert.equal(data.expansions127.modules.sectors219.shelter,true);delete data.expansions127.modules.sectors219.shelter;
  assert.equal(g.restoreSave(data),true);assert.equal(g.sectors219.active(),true);assert.equal(g.sectors219.shelter(),false);assert.equal(Object.hasOwn(saved(g),'shelter'),false);
  g.districts.setLine(2);g.fallbackOrder.everyone();assert.equal(g.fallbackOrder.refuge(g.units[0]),null);assert.equal(g.getSquadSummary()[0].retreatTarget.type,'core');
  assert.throws(()=>M.validate({...M.initial(),shelter:true}),/Secteurs 219/);assert.throws(()=>M.validate({...M.fresh(),shelter:1}),/Secteurs 219/);
});

test('décision 219 : les effets annoncés sont ceux que la règle applique',()=>{
  for(const chosen of [false,true]){
    const k=city(),{g}=k;step(g,1);const before=copy(g.resources),morale=g.morale,f=g.sectors219.forecast(2),frozen=JSON.stringify(g.serialize().expansions127);
    const texts=['hold','evacuate','sacrifice'].map(id=>g.sectors219.stakes(2,id));assert.equal(JSON.stringify(g.serialize().expansions127),frozen,'lecture seule');
    assert.match(texts[0],/perdus : \d+ bois.*Moral −8\. 3 bâtiments arrêtés/);assert.match(texts[1],/dans l’enceinte intérieure, puis 1 porte est verrouillée/);assert.match(texts[2],/Laissés sur place : \d+ bois.*Moral −3 au lieu de −8/);
    if(chosen){g.phase='warning';assert.equal(g.sectors219.sacrifice(2).ok,true);}else assert.equal(g.sectors219.lose(2),true);
    const cost=chosen?f.given:f.lost;assert.equal(morale-g.morale,cost.morale);for(const key of C.RESOURCE_KEYS)assert.ok(Math.abs(before[key]-g.resources[key]-(cost.resources[key]||0))<=.51,key);
    assert.equal(g.sectors219.forecast(2),null);
  }
  const {g}=city();step(g,1);assert.match(g.sectors219.stakes(1,'hold'),/ne reste que le centre/);assert.equal(g.sectors219.stakes(1,'sacrifice'),'');assert.equal(g.sectors219.stakes(4,'hold'),'');
});

test('décision 219 : la carte des signes de brèche propose les trois ordres existants, chiffrés, et la consigne s’applique',()=>{
  const k=city(),{g,doc,outer,c}=k;require('../src/breach-signs219.js').install(g,doc);step(g,1);
  const south=outer.placed.filter(b=>b.gy===outer.wall.gy&&b.gx>=c.x&&b.gx<c.x+C.Breach217Rules.minLength);for(const b of south)b.health=b.maxHealth*.1;
  step(g,1);g.phase='warning';g.breachSigns219.render();
  const box=doc.getElementById('breachSigns219Choices'),button=id=>doc.getElementById('breachSigns219-decide-2-'+id);assert.equal(box.hidden,false);
  for(const id of ['hold','evacuate','sacrifice'])assert.equal(button(id).children[1].textContent,g.sectors219.stakes(2,id));
  button('hold').click();assert.equal(g.cityRadio217.districtOrder(2),'hold');assert.equal(button('hold').getAttribute('aria-pressed'),'true');step(g,1);assert.equal(g.fallbackOrder.status().mode,null);
  button('evacuate').click();step(g,1);assert.equal(g.fallbackOrder.status().mode,'everyone','changer d’avis dans la même vague est suivi');assert.equal(g.districts.lineRank(),1);
  for(const b of south)b.health=b.maxHealth;step(g,1);g.breachSigns219.render();assert.equal(box.hidden,true);
});

test('brèche nommée 219 : des ouvrages voisins tombés ensemble n’en font qu’une dans l’état des secteurs, même en angle et après reprise',()=>{
  const k=city(),{g,outer}=k,notes=watch(g);assault(g);
  const x=Math.max(...outer.placed.map(b=>b.gx)),y=Math.max(...outer.placed.map(b=>b.gy));
  const angle=outer.placed.filter(b=>b.gx===x&&b.gy>y-3||b.gy===y&&b.gx>x-3);assert.equal(angle.length,5);
  for(const b of angle)fell(g,b);step(g,5);
  assert.equal(g.fallbackOrder.breachList().length,5);assert.equal(g.fallbackOrder.sectors().reduce((n,s)=>n+s.breaches,0),1);assert.equal(g.sectors219.status(2).breaches,1);assert.equal(notes.filter(t=>/^Brèche au /.test(t)).length,1);
  const data=copy(g.serialize());assert.equal(g.restoreSave(data),true);step(g,1);assert.equal(g.sectors219.status(2).breaches,1);assert.equal(notes.filter(t=>/^Brèche au /.test(t)).length,1);
  // Une rupture au nord, à l'opposé, porte son propre nom.
  const live=[...g.world.buildings.values()].filter(b=>b.gy===Math.min(...outer.placed.map(o=>o.gy))&&b.type==='woodWall');fell(g,live[6]);step(g,1);assert.equal(g.sectors219.status(2).breaches,2);
  for(const b of angle)put(g,'woodWall',b.gx,b.gy);step(g,1);assert.equal(g.sectors219.status(2).breaches,1);
});
