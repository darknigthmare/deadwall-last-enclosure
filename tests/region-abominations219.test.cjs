'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),A=require('../src/abominations217.js');
const M=require('../src/region-abominations219.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.RegionAbominations219Rules,W=R.wreck,L=C.Abominations217Rules,root=path.join(__dirname,'..'),DT=1/30;
const copy=value=>JSON.parse(JSON.stringify(value));
const saved=g=>g.serialize().expansions127.modules.regionAbominations219;
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
const count=(notes,start)=>notes.filter(t=>t.startsWith(start)).length;
function campaign(seed='17117'){const {g}=bootDocument134();g.startNew('standard',seed);g.campaignIntro132?.skip?.();return g;}
const home=g=>g.frontier.world().home;
// Horde régionale ordinaire ajoutée par une sauvegarde validée (registre de world-evolution).
function horde(g,dx,dy,count,kind){
  const d=g.serialize(),E=d.worldEvolution,id='W'+String(E.serial).padStart(4,'0'),h=home(g);
  E.groups.push({id,kind,count,lost:0,wound:0,fallen:[],injuries:{},contacts:{},x:h.x+dx,y:h.y+dy,a:0,seen:false});E.serial++;
  assert.equal(g.restoreSave(d),true);return id;
}
// Premier infecté de la horde abattu, par une sauvegarde validée.
function fell(g,id){const d=g.serialize(),h=d.worldEvolution.groups.find(o=>o.id===id);h.fallen=[0];h.lost=1;assert.equal(g.restoreSave(d),true);}
const old=g=>{const d=copy(g.serialize());delete d.expansions127.modules.regionAbominations219;assert.equal(g.restoreSave(d),true);return g;};
// Sortie simulée : même objet de sortie, position imposée.
function sortie(g,at,car=null){const f=g.frontier;g.frontier={...f,active:()=>true,position:()=>({...f.position(),active:true,x:at.x,y:at.y,z:0,car})};return()=>{g.frontier=f;};}
const group=(id,kind,x,y,extra={})=>({id,kind,count:100,lost:0,fallen:[],contacts:{},x,y,...extra});

test('abominations de région 219 : règles gelées, état validé strictement',()=>{
  assert.ok(Object.isFrozen(R)&&Object.isFrozen(W));
  assert.deepEqual(copy(R),{version:1,minDistance:6000,hear:600,wreck:{firstWave:10,every:6,block:14,wreck:6,lightHealth:130,overturn:20,heavyFactor:.35,reach:8}});
  assert.ok(R.minDistance>=6000,'Q14 : au moins 6 km de D-17');assert.ok(W.heavyFactor>0&&W.heavyFactor<1&&W.wreck<W.block);
  assert.deepEqual(M.validate(undefined),{version:1,active:false,leader:null,wreck:null});assert.deepEqual(M.fresh(),{version:1,active:true,leader:null,wreck:null});
  const leader={wave:16,group:'W0003',status:'roaming'},wreck={group:'W0007',status:'roaming',x:120.5,y:-40,since:10,done:0,overturned:false};
  const good=[M.initial(),M.fresh(),{version:1,active:true,leader,wreck:null},{version:1,active:true,leader:{...leader,status:'slain'},wreck},{version:1,active:true,leader:{...leader,status:'arrived'},wreck:{...wreck,status:'slain',overturned:true}},
    {version:1,active:true,leader:null,wreck:{...wreck,status:'cleared',done:12}}];
  for(const ok of good){assert.deepEqual(M.validate(ok),ok);assert.notEqual(M.validate(ok),ok);}
  const bad=[null,[],'219',{},{version:1,active:true,leader:null},{version:2,active:true,leader:null,wreck:null},{version:1,active:1,leader:null,wreck:null},{version:1,active:true,leader:null,wreck:null,extra:1},
    {version:1,active:false,leader,wreck:null},{version:1,active:false,leader:null,wreck},
    ...[{wave:L.firstWave-1},{wave:16.5},{group:'X0003'},{group:'W3'},{group:7},{status:'boss'},{health:9999}].map(p=>({version:1,active:true,leader:{...leader,...p},wreck:null})),
    {version:1,active:true,leader:{wave:16,group:'W0003'},wreck:null},
    ...[{group:'épave'},{status:'boss'},{x:NaN},{y:Infinity},{x:'1'},{since:W.firstWave-1},{since:10.5},{done:-1},{done:3},{overturned:1},{status:'cleared',done:9},{status:'cleared',done:0},{load:99}].map(p=>({version:1,active:true,leader:null,wreck:{...wreck,...p}})),
    {version:1,active:true,leader:{...leader,group:'W0007'},wreck}];
  for(const raw of bad)assert.throws(()=>M.validate(raw),/Abominations de région 219/);
});

test('abominations de région 219 : choix pur — jamais près de D-17, par hachage de la graine, sans tirage',()=>{
  const at={x:10000,y:10000},far=R.minDistance+50;
  const groups=[group('W0004','migrating',at.x+far,at.y),group('W0001','migrating',at.x,at.y-far),group('W0002','migrating',at.x+R.minDistance-50,at.y),
    group('W0003','resting',at.x-far,at.y),group('W0005','migrating',at.x-far,at.y,{fallen:[0],lost:1}),group('W0006','migrating',at.x,at.y+far,{count:4,lost:4,fallen:[1,2,3,4]}),
    group('W0007','frenzied',at.x-far,at.y-far),group('horde','migrating',at.x+far,at.y+far)];
  assert.deepEqual(M.eligible(groups,at,'migrating',null).map(h=>h.id),['W0001','W0004'],'trop proche, déjà abattue, anéantie, autre comportement ou identifiant inconnu : écartées');
  assert.deepEqual(M.eligible(groups,at,'resting',null).map(h=>h.id),['W0003']);assert.deepEqual(M.eligible(groups,at,'migrating','W0001').map(h=>h.id),['W0004']);
  for(const seed of [0,1,42,17117,84329,967313470,1947648717,4294967295])for(const salt of ['meneuse:12','meneuse:16','epave:10']){
    const a=M.choose(groups,at,'migrating',seed,salt),b=M.choose(groups.slice().reverse(),at,'migrating',seed,salt);
    assert.ok(['W0001','W0004'].includes(a.id));assert.equal(a.id,b.id,'ordre de la liste sans effet');
    assert.equal(a.id,['W0001','W0004'][A.hash(seed,salt)%2]);
    assert.ok(Math.hypot(a.x-at.x,a.y-at.y)>=R.minDistance);
  }
  assert.equal(M.choose(groups.filter(h=>h.id==='W0002'),at,'migrating',1,'meneuse:12'),null);assert.equal(M.choose([],at,'resting',1,'epave:10'),null);
  const picks=new Set([0,1,2,3,4,5,6,7,8,9].map(seed=>M.choose(groups,at,'migrating',seed,'meneuse:12').id));assert.equal(picks.size,2,'les deux hordes sont tirées selon la graine');
  // Elle se tient sur son contact quand il est suivi, sinon au centre de la horde.
  assert.deepEqual(M.spot(group('W0001','resting',5,6)),{x:5,y:6});assert.deepEqual(M.spot(group('W0001','resting',5,6,{contacts:{0:{x:9,y:8,mode:'idle'}}})),{x:9,y:8});
  assert.deepEqual(M.bearing(at,{x:at.x,y:at.y-7400}),{where:'au nord',metres:7400,text:'7,4 km'});assert.equal(M.bearing(at,{x:at.x-5000,y:at.y+5000}).where,'au sud-ouest');assert.equal(M.bearing(at,{x:at.x+9000,y:at.y}).where,'à l’est');
});

test('abominations de région 219 : la Traîne-épave barre la route — renverse le léger, ralentit le lourd, laisse reculer',()=>{
  const live={status:'roaming',x:100,y:0},dead={...live,status:'slain'},light=W.lightHealth,heavy=W.lightHealth+1;
  assert.equal(M.factor(live,100-W.block+1,0,1,0,light),0,'véhicule léger qui roule vers elle : arrêté net');
  assert.equal(M.factor(live,100-W.block+1,0,1,0,heavy),W.heavyFactor,'véhicule lourd : ralenti');
  assert.equal(M.factor(live,100-W.block+1,0,-1,0,light),1,'on peut toujours s’éloigner');assert.equal(M.factor(live,100-W.block+1,0,0,1,light),1);
  assert.equal(M.factor(live,100-W.block-1,0,1,0,light),1,'hors du rayon');assert.equal(M.factor(live,100,W.block+2,0,-1,light),1,'contournée hors de la route');
  assert.equal(M.factor(dead,100-W.wreck+1,0,1,0,light),0,'l’épave barre encore');assert.equal(M.factor(dead,100-W.block+1,0,1,0,light),1,'sur un rayon plus court');
  assert.equal(M.factor({...live,status:'cleared'},99,0,1,0,light),1);assert.equal(M.factor(null,99,0,1,0,light),1);assert.equal(M.factor(live,NaN,0,1,0,light),1);
  assert.ok(Object.values(C.WorldEvolution.RULES.vehicles).some(v=>v.health<=W.lightHealth)&&Object.values(C.WorldEvolution.RULES.vehicles).some(v=>v.health>W.lightHealth),'la flotte compte des véhicules légers et lourds');
  assert.ok(fs.readFileSync(path.join(root,'src/frontier.js'),'utf8').includes('speed*=g.regionAbominations219?.driveFactor?.(state.x,state.y,dx/n,dy/n)??1;'),'crochet d’une ligne dans le pas en véhicule');
});

test('abominations de région 219 : Meneuse désignée au loin ; abattue en région, la vague menée reste ordinaire',()=>{
  const g=campaign(),notes=watch(g);
  g.update(DT);assert.deepEqual(saved(g),M.fresh(),'sans horde en région : rien');
  const near=horde(g,-2000,0,150,'migrating'),far=horde(g,-7000,1000,150,'migrating');
  const world=JSON.stringify(g.serialize().worldEvolution),random=JSON.stringify(g.serialize().randomState),next=A.nextLed(g.wave+1,g.world.seed);
  g.regionAbominations219.sync();
  assert.deepEqual(g.regionAbominations219.leader(),{wave:next,group:far,status:'roaming'},'la horde lointaine, jamais la proche ('+near+')');
  assert.equal(count(notes,'Une Meneuse marche en région, à l’ouest de D-17, à 7,1 km'),1);
  g.regionAbominations219.sync();g.update(DT);assert.equal(count(notes,'Une Meneuse marche en région'),1,'annoncée une fois');
  assert.equal(JSON.stringify(g.serialize().worldEvolution),world,'hordes intactes : rien créé, déplacé ni marqué');assert.equal(JSON.stringify(g.serialize().randomState),random,'aucun tirage');
  assert.deepEqual(g.regionAbominations219.view().map(v=>[v.kind,v.mark,v.group,v.alive]),[['leader','MENEUSE',far,true]]);
  assert.equal(g.regionAbominations219.dispersed(next),false);assert.match(g.regionAbominations219.overview().rows[0].value,/^En marche à l’ouest de D-17/);
  // Sauvegarde et reprise.
  const data=copy(g.serialize());assert.equal(g.restoreSave(copy(data)),true);assert.deepEqual(saved(g),data.expansions127.modules.regionAbominations219);
  // Abattue en région.
  fell(g,far);g.regionAbominations219.sync();
  assert.equal(g.regionAbominations219.leader().status,'slain');assert.equal(count(notes,'Meneuse abattue en région'),1);
  assert.equal(g.regionAbominations219.dispersed(next),true);assert.equal(g.regionAbominations219.dispersed(next+L.every),false);assert.deepEqual(g.regionAbominations219.view(),[]);
  // Au calme de la vague menée : pas de Meneuse au bord de la carte, et le plan de l'assaut est celui du moteur.
  g.wave=next;g.phase='calm';g.phaseTime=30;g.update(DT);
  assert.deepEqual(g.serialize().expansions127.modules.abominations217,{version:1,active:true,led:{wave:next,id:0,status:'absent',delta:0}});
  assert.equal(g.abominations217.leader(),null);assert.equal(g.abominations217.forecast(),null);
  assert.equal(count(notes,'Vague '+next+' : la Meneuse a été abattue en région'),1);assert.match(g.abominations217.line(),/Meneuse abattue en région, migration dispersée/);
  g.phaseTime=0;g.update(DT);assert.equal(g.phase,'warning');const announced=g.wavePlan.total;
  g.phaseTime=0;g.update(DT);assert.equal(g.phase,'assault');
  assert.equal(g.wavePlan.total,announced,'ni surcroît de 20 % ni réduction : vague ordinaire');
  assert.equal(count(notes,'La Meneuse n’a pas été abattue'),0);
  // Vague passée : la place est libre pour la suivante.
  g.wave=next+1;g.phase='calm';g.regionAbominations219.sync();assert.equal(g.regionAbominations219.leader(),null,'plus de migration lointaine debout : aucune désignée');
});

test('abominations de région 219 : Meneuse non abattue — elle quitte la région et rassemble au bord, comme avant',()=>{
  const g=campaign(),notes=watch(g),far=horde(g,0,-6500,150,'migrating'),next=A.nextLed(g.wave+1,g.world.seed);
  g.regionAbominations219.sync();assert.equal(g.regionAbominations219.leader().group,far);
  g.wave=next;g.phase='calm';g.phaseTime=30;g.update(DT);g.regionAbominations219.sync();
  assert.equal(g.regionAbominations219.leader().status,'arrived');assert.equal(count(notes,'La Meneuse a quitté la région'),1);
  assert.equal(g.regionAbominations219.dispersed(next),false);assert.deepEqual(g.regionAbominations219.view(),[]);
  const led=g.serialize().expansions127.modules.abominations217.led;assert.equal(led.wave,next);assert.notEqual(led.status,'absent','la Meneuse du siège paraît comme avant');
  // Sans vagues menées (campagne d'avant elles) : aucune Meneuse de région.
  const g2=campaign();horde(g2,0,-6500,150,'migrating');const d=copy(g2.serialize());delete d.expansions127.modules.abominations217;assert.equal(g2.restoreSave(d),true);
  g2.regionAbominations219.sync();assert.equal(g2.regionAbominations219.leader(),null);assert.match(g2.regionAbominations219.overview().rows[0].value,/Sans objet/);
});

test('abominations de région 219 : Traîne-épave — désignée, entendue, renverse une fois, abattue, épave dégagée à pied',()=>{
  const g=campaign(),notes=watch(g),h=home(g);
  const rest=horde(g,-6500,3000,90,'resting'),at={x:h.x-6500,y:h.y+3000};
  g.regionAbominations219.sync();assert.equal(g.regionAbominations219.wreck(),null,'pas avant la vague '+W.firstWave);
  g.wave=W.firstWave;g.regionAbominations219.sync();
  assert.deepEqual(g.regionAbominations219.wreck(),{group:rest,status:'roaming',x:at.x,y:at.y,since:W.firstWave,done:0,overturned:false});
  assert.equal(count(notes,'Une Traîne-épave barre une route en région, au sud-ouest de D-17, à 7,2 km'),1);
  assert.equal(g.regionAbominations219.driveFactor(at.x-5,at.y,1,0),W.heavyFactor,'break de reconnaissance : véhicule lourd, ralenti');
  assert.equal(g.regionAbominations219.driveFactor(at.x-5,at.y,-1,0),1);assert.deepEqual(g.regionAbominations219.actions(),[]);
  assert.equal(g.regionAbominations219.clearQuote().ok,false);assert.match(g.regionAbominations219.clearQuote().reason,/vit encore/);
  // Véhicule léger : renversé une fois, dégâts une fois, jamais détruit.
  const d=g.serialize();d.worldEvolution.fleet={selected:'bike',active:'bike'};assert.equal(g.restoreSave(d),true);
  assert.equal(g.regionAbominations219.driveFactor(at.x-5,at.y,1,0),0);
  const car={health:70},E=g.expeditions;g.expeditions={...E,car:()=>car};
  let back=sortie(g,{x:at.x-R.hear+20,y:at.y},{driving:true});g.regionAbominations219.sync();
  assert.equal(count(notes,'Vous entendez la Traîne-épave'),1);assert.equal(car.health,70,'entendue de loin, pas encore renversé');back();
  back=sortie(g,{x:at.x-W.block+2,y:at.y},{driving:true});g.regionAbominations219.sync();g.regionAbominations219.sync();
  assert.equal(car.health,70-W.overturn);assert.equal(count(notes,'La Traîne-épave renverse votre véhicule'),1);assert.equal(g.regionAbominations219.wreck().overturned,true);
  assert.equal(count(notes,'Vous entendez la Traîne-épave'),1);back();
  g.expeditions=E;car.health=5;const again=g.serialize();again.expansions127.modules.regionAbominations219.wreck.overturned=false;assert.equal(g.restoreSave(again),true);g.expeditions={...E,car:()=>car};
  back=sortie(g,{x:at.x-2,y:at.y},{driving:true});g.regionAbominations219.sync();assert.equal(car.health,1,'un véhicule renversé n’est jamais détruit');back();g.expeditions=E;
  // Abattue : l'épave barre encore, sur un rayon plus court ; elle se dégage à pied, sur place.
  fell(g,rest);g.regionAbominations219.sync();
  assert.equal(g.regionAbominations219.wreck().status,'slain');assert.equal(count(notes,'Traîne-épave abattue'),1);
  assert.equal(g.regionAbominations219.driveFactor(at.x-W.wreck+1,at.y,1,0),0);assert.equal(g.regionAbominations219.driveFactor(at.x-W.block+1,at.y,1,0),1);
  assert.deepEqual(g.regionAbominations219.view().map(v=>[v.mark,v.alive,v.radius]),[['ÉPAVE',false,W.wreck]]);
  const action=()=>g.regionAbominations219.actions()[0];
  assert.equal(action().id,'clear-wreck');assert.equal(action().disabled,true);assert.match(action().reason,/en sortie/);
  back=sortie(g,{x:at.x-3,y:at.y},{driving:true});assert.match(action().reason,/Descendez/);back();
  back=sortie(g,{x:at.x-W.reach-5,y:at.y});assert.match(action().reason,/Approchez/);assert.equal(g.regionAbominations219.clearWreck(),false);back();
  back=sortie(g,{x:at.x-3,y:at.y});assert.equal(action().disabled,false);const stock=JSON.stringify(g.resources);g.wave=W.firstWave+2;assert.equal(action().run(),true);back();
  assert.equal(JSON.stringify(g.resources),stock,'aucun stock créé');assert.equal(count(notes,'Épave dégagée'),1);
  assert.deepEqual(g.regionAbominations219.wreck(),{group:rest,status:'cleared',x:at.x,y:at.y,since:W.firstWave,done:W.firstWave+2,overturned:true});
  assert.equal(g.regionAbominations219.driveFactor(at.x-1,at.y,1,0),1);assert.deepEqual(g.regionAbominations219.actions(),[]);assert.deepEqual(g.regionAbominations219.view(),[]);
  // Une seule à la fois, et pas d'autre avant `every` vagues.
  const other=horde(g,0,6500,80,'resting');g.regionAbominations219.sync();assert.equal(g.regionAbominations219.wreck().status,'cleared');
  g.wave=W.firstWave+2+W.every;g.regionAbominations219.sync();assert.equal(g.regionAbominations219.wreck().group,other);
  const data=copy(g.serialize());assert.equal(g.restoreSave(copy(data)),true);assert.deepEqual(saved(g),data.expansions127.modules.regionAbominations219);
});

test('abominations de région 219 : la Meneuse et la Traîne-épave ne partagent jamais une horde ; horde disparue, désignation levée',()=>{
  const g=campaign(),a=horde(g,-7000,0,150,'migrating'),b=horde(g,0,7000,90,'resting');
  g.wave=W.firstWave;g.regionAbominations219.sync();
  assert.equal(g.regionAbominations219.leader().group,a);assert.equal(g.regionAbominations219.wreck().group,b);
  const d=g.serialize();d.worldEvolution.groups=[];assert.equal(g.restoreSave(d),true);g.regionAbominations219.sync();
  assert.equal(g.regionAbominations219.leader(),null);assert.equal(g.regionAbominations219.wreck(),null);assert.equal(g.regionAbominations219.driveFactor(0,0,1,0),1);
});

test('abominations de région 219 : ancienne campagne — inactive, rien désigné, vagues menées inchangées',()=>{
  const g=old(campaign()),notes=watch(g);
  horde(g,-7000,0,150,'migrating');horde(g,0,7000,90,'resting');
  assert.equal(g.regionAbominations219.active(),false);assert.deepEqual(saved(g),M.initial(),'forme inactive écrite dans la sauvegarde');
  g.wave=W.firstWave;for(let i=0;i<40;i++)g.update(DT);g.regionAbominations219.sync();
  assert.deepEqual(saved(g),M.initial());assert.deepEqual(g.regionAbominations219.view(),[]);assert.deepEqual(g.regionAbominations219.actions(),[]);
  assert.equal(g.regionAbominations219.driveFactor(0,0,1,0),1);assert.equal(g.regionAbominations219.dispersed(12),false);assert.equal(g.regionAbominations219.clearQuote().ok,false);
  assert.equal(notes.filter(n=>/Meneuse marche en région|Traîne-épave barre/.test(n)).length,0);
  assert.match(g.regionAbominations219.overview().summary,/avant cette règle/);
  // Les vagues menées de cette campagne suivent leur règle d'origine.
  const next=A.nextLed(g.wave+1,g.world.seed);g.wave=next;g.phase='calm';g.phaseTime=30;g.update(DT);
  assert.notEqual(g.serialize().expansions127.modules.abominations217.led?.status,'absent');
});

test('abominations de région 219 : intégration au manifeste et à l’index des opérations',()=>{
  const read=f=>fs.readFileSync(path.join(root,f),'utf8'),html=read('index.html');
  assert.ok(html.indexOf('src/abominations217.js')<html.indexOf('src/region-abominations219.js'));assert.ok(html.indexOf('src/expansion-kit.js')<html.indexOf('src/region-abominations219.js'));
  assert.ok(read('sw.js').includes('"src/region-abominations219.js"'));
  assert.match(read('src/expansion-kit.js'),/'regionAbominations219'.*'openworld217','balance217','breach217'\]/);
  const ui=read('src/expansion-ui.js');assert.ok(ui.includes("regionAbominations219:'regionAbominations219'")&&ui.includes("regionAbominations219:'Abominations de région'"));
  const source=read('src/region-abominations219.js');
  for(const forbidden of ['Math.random','g.random','.groups.push','spawnZombie','new C.Random'])assert.equal(source.includes(forbidden),false,forbidden);
});

// Relecture de la PR 50 : une lecture d'affichage ne synchronise rien et n'abîme aucun véhicule.
test('abominations de région 219 : `dispersed` est une lecture seule, même appelée par l’affichage en sortie',()=>{
  const g=campaign(),h=home(g);
  const far=horde(g,-7000,1000,150,'migrating'),rest=horde(g,-6500,3000,90,'resting'),at={x:h.x-6500,y:h.y+3000};
  g.wave=A.nextLed(W.firstWave,g.world.seed);const next=A.nextLed(g.wave+1,g.world.seed);g.regionAbominations219.sync();
  assert.equal(g.regionAbominations219.leader().group,far);assert.equal(g.regionAbominations219.wreck().group,rest);
  // Vague menée sans Meneuse au bord : la ligne de siège interroge `dispersed` à chaque affichage.
  const d=g.serialize();d.worldEvolution.fleet={selected:'bike',active:'bike'};d.expansions127.modules.abominations217={version:1,active:true,led:{wave:g.wave,id:0,status:'absent',delta:0}};assert.equal(g.restoreSave(d),true);
  const notes=watch(g),car={health:70},E=g.expeditions;g.expeditions={...E,car:()=>car};
  const back=sortie(g,{x:at.x-W.block+2,y:at.y},{driving:true}),before=JSON.stringify(g.regionAbominations219.snapshot());
  for(const paused of [true,false]){
    g.paused=paused;
    assert.match(g.abominations217.line(),/aucun poste praticable/);assert.equal(g.regionAbominations219.dispersed(next),false);
    g.regionAbominations219.overview();g.regionAbominations219.actions();g.regionAbominations219.view();
    assert.equal(car.health,70,'aucun dégât sans pas de simulation');assert.equal(JSON.stringify(g.regionAbominations219.snapshot()),before,"état intact");assert.deepEqual(notes,[],'aucune annonce');
  }
  g.paused=false;back();g.expeditions=E;
  // Meneuse abattue : la lecture le voit sans attendre le relevé, et sans rien écrire.
  fell(g,far);const state=JSON.stringify(saved(g));
  assert.equal(g.regionAbominations219.dispersed(next),true);assert.equal(g.regionAbominations219.dispersed(next+L.every),false);assert.equal(JSON.stringify(saved(g)),state);
  assert.equal(g.regionAbominations219.leader().status,'roaming','le statut ne change qu’au relevé');
  g.regionAbominations219.sync();assert.equal(g.regionAbominations219.leader().status,'slain');assert.equal(g.regionAbominations219.dispersed(next),true);
});
