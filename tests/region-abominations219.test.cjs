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
  assert.deepEqual(copy(R),{version:1,minDistance:6000,hear:600,gather:2000,ruin:{range:2000,speed:1,reach:120,warn:120,guard:400},wreck:{firstWave:10,every:6,block:14,wreck:6,lightHealth:130,overturn:20,heavyFactor:.35,reach:8,shell:'van'}});assert.ok(C.WorldEvolution.RULES.vehicles[W.shell],'la caisse est un véhicule du parc');
  assert.ok(R.minDistance>=6000,'Q14 : au moins 6 km de D-17');assert.ok(W.heavyFactor>0&&W.heavyFactor<1&&W.wreck<W.block);
  assert.deepEqual(M.validate(undefined),{version:1,active:false,leader:null,wreck:null});assert.deepEqual(M.fresh(),{version:1,active:true,leader:null,wreck:null,decor:true});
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
  // Avant-poste visé : clé facultative, seulement tant qu'elle rôde.
  const raided={version:1,active:true,leader:null,wreck:{...wreck,raid:{post:'P0004',left:R.ruin.warn}}};assert.deepEqual(M.validate(raided),raided);
  for(const patch of [{status:'slain'},{raid:null},{raid:{post:'X1',left:3}},{raid:{post:'P0004',left:-1}},{raid:{post:'P0004',left:R.ruin.warn+1}},{raid:{post:'P0004'}},{raid:{post:'P0004',left:1,x:1}}])
    assert.throws(()=>M.validate({...raided,wreck:{...raided.wreck,...patch}}),/Abominations de région 219/,JSON.stringify(patch));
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

const groups=g=>g.worldEvolution.snapshot().groups,alive=g=>groups(g).reduce((n,h)=>n+h.count-h.lost,0);
const quiet=g=>{g.state='playing';g.paused=false;g.activeOverlay=null;g.zombies=[];g.phase='calm';g.phaseTime=1e6;};

test('abominations de région 219 : la Meneuse agrège les hordes proches — effectif conservé, plafonné, hors de vue, vague ordinaire',()=>{
  const g=campaign(),notes=watch(g),far=horde(g,-7000,0,150,'migrating'),a=horde(g,-7000,R.gather-200,100,'frenzied'),b=horde(g,-7000-R.gather+100,0,200,'migrating'),out=horde(g,-7000,-R.gather-300,90,'migrating');
  // Des pertes et des blessés dans la horde qui la rejoint : rien ne guérit, rien ne se relève.
  const d=g.serialize(),h=d.worldEvolution.groups.find(o=>o.id===a);h.fallen=[2,7];h.lost=2;h.injuries={5:20};h.wound=20;const other=d.worldEvolution.groups.find(o=>o.id===b);other.fallen=[0];other.lost=1;other.injuries={4:12};other.wound=12;assert.equal(g.restoreSave(d),true);
  g.tide219.sync();const wave=g.tide219.horde().group;assert.notEqual(wave,undefined);
  const M0=g.tide219;g.tide219={...M0,horde:()=>({wave:1,group:out})};
  const sum=alive(g),random=JSON.stringify(g.serialize().randomState);
  // Leader déterministe parmi les migrations lointaines : on impose la première pour le test.
  const s=g.serialize();s.expansions127.modules.regionAbominations219.leader={wave:A.nextLed(g.wave+1,g.world.seed),group:far,status:'roaming'};assert.equal(g.restoreSave(s),true);
  // Sous les yeux du Commandant : rien ne se confond.
  const E=g.worldEvolution,back=sortie(g,{x:home(g).x-7000,y:home(g).y+20}),p={x:home(g).x-7000,y:home(g).y,z:0,a:0,mode:'idle',ttl:0,gx:0,gy:0,cool:0};
  const v=g.serialize();back();v.worldEvolution.groups.find(o=>o.id===far).contacts={0:{...p,gx:p.x,gy:p.y}};assert.equal(g.restoreSave(v),true);
  const seen=sortie(g,{x:p.x,y:p.y+20});assert.equal(E.groupMembers().length,1);g.regionAbominations219.sync();assert.equal(groups(g).length,4,'rien sous ses yeux');seen();
  g.worldEvolution.snapshot();const clear=g.serialize();assert.equal(g.restoreSave(clear),true);
  g.regionAbominations219.sync();assert.equal(alive(g),sum,'effectif total conservé');assert.equal(groups(g).length,3);
  let H=groups(g).find(o=>o.id===far);assert.equal(H.count,248);assert.deepEqual(H.injuries,{150:20});assert.equal(g.worldEvolution.snapshot().departed.lost,2);
  g.regionAbominations219.sync();H=groups(g).find(o=>o.id===far);assert.equal(H.count,C.WorldEvolution.RULES.maxGroup,'pleine');assert.equal(alive(g),sum);
  const rest=groups(g).find(o=>o.id===b);assert.equal(rest.count-rest.lost,87);assert.equal(rest.lost,1);assert.deepEqual(rest.injuries,{0:12},'le blessé reste blessé');
  g.regionAbominations219.sync();assert.equal(groups(g).find(o=>o.id===b).count,88);assert.equal(groups(g).find(o=>o.id===out).count,90,'trop loin, et migration de la vague');
  assert.equal(count(notes,'La migration de la Meneuse grossit'),2);assert.equal(JSON.stringify(g.serialize().randomState),random,'aucun tirage');
  g.tide219=M0;const data=copy(g.serialize());assert.equal(g.restoreSave(data),true);assert.deepEqual(g.serialize().worldEvolution,data.worldEvolution);
});

// Avant-poste sans ravitaillement simulé, au plus près de la règle des avant-postes.
function target(g,at){const O=g.outposts217,ruined=[];let open=true;g.outposts217={...O,exposed:()=>open?[{id:'P0004',name:'Ferme',...at}]:[],ruin:id=>{ruined.push(id);open=false;return true;}};return{ruined,feed:()=>{open=false;}};}

test('abominations de région 219 : la Traîne-épave ruine un avant-poste sans ravitaillement — annoncée deux fois, jamais sous la garde du Commandant',()=>{
  const g=campaign(),notes=watch(g),h=home(g),at={x:h.x-7000,y:h.y};horde(g,-7000,900,90,'resting');g.wave=W.firstWave;
  const post=target(g,at),S=()=>g.regionAbominations219.wreck();g.regionAbominations219.sync();g.regionAbominations219.sync();
  assert.deepEqual(S().raid,{post:'P0004',left:R.ruin.warn});assert.equal(count(notes,'Une Traîne-épave marche sur l’avant-poste Ferme'),1);assert.match(g.regionAbominations219.overview().rows[1].value,/marche sur l’avant-poste Ferme/);
  // Elle marche hors sortie, vers lui.
  quiet(g);const from={...S()};for(let i=0;i<300;i++)g.update(.1);const moved=Math.hypot(S().x-from.x,S().y-from.y);assert.ok(moved>15&&moved<=31,'marche de '+moved+' m');assert.deepEqual(post.ruined,[]);
  // Devant lui : deuxième annonce, puis le délai entier ; le Commandant sur place l'arrête.
  const d=g.serialize();Object.assign(d.worldEvolution.groups[0],{x:at.x,y:at.y+R.ruin.reach-10,contacts:{}});assert.equal(g.restoreSave(d),true);
  const back=sortie(g,{x:at.x+R.ruin.guard-5,y:at.y});for(let i=0;i<5;i++)g.regionAbominations219.sync(60);back();assert.deepEqual(post.ruined,[]);assert.equal(count(notes,'La Traîne-épave est devant'),0);
  g.regionAbominations219.sync(1);assert.equal(count(notes,'La Traîne-épave est devant l’avant-poste Ferme'),1);assert.equal(g.regionAbominations219.march({id:S().group,x:at.x,y:at.y+100}).speed,0);
  const half=copy(g.serialize());assert.equal(g.restoreSave(half),true);assert.equal(S().raid.left,R.ruin.warn-1);
  g.regionAbominations219.sync(R.ruin.warn-2);assert.deepEqual(post.ruined,[]);g.regionAbominations219.sync(1);assert.deepEqual(post.ruined,['P0004']);assert.equal(S().raid,undefined);
});

test('abominations de région 219 : un avant-poste ravitaillé à temps, ou trop loin, ne craint rien',()=>{
  const g=campaign(),notes=watch(g),h=home(g);horde(g,-7000,0,90,'resting');g.wave=W.firstWave;
  target(g,{x:h.x-7000,y:h.y+R.ruin.range+5});g.regionAbominations219.sync();g.regionAbominations219.sync();assert.equal(g.regionAbominations219.wreck().raid,undefined);
  const post=target(g,{x:h.x-7000,y:h.y+500});g.regionAbominations219.sync();assert.ok(g.regionAbominations219.wreck().raid);post.feed();g.regionAbominations219.sync(500);
  assert.equal(g.regionAbominations219.wreck().raid,undefined);assert.deepEqual(post.ruined,[]);assert.equal(count(notes,'La Traîne-épave s’arrête'),1);assert.equal(g.regionAbominations219.march({id:g.regionAbominations219.wreck().group,x:0,y:0}),null);
});

test('abominations de région 219 : l’épave au sol est un objet du décor — pas, véhicule, vue et balles ; dégagée, plus rien',()=>{
  const g=campaign(),h=home(g),w=g.frontier.world();
  // Posée sur une route réelle et lointaine de la région.
  const road=w.roads.map(r=>({x:(r.a.x+r.b.x)/2,y:(r.a.y+r.b.y)/2,a:Math.atan2(r.b.y-r.a.y,r.b.x-r.a.x)})).filter(p=>Math.hypot(p.x-h.x,p.y-h.y)>R.minDistance+100)
    .find(p=>w.vehicleClear(p.x,p.y,p.a+Math.PI/2,12,9)&&w.nearestRoad(p).d<.01);assert.ok(road);
  const rest=horde(g,road.x-h.x,road.y-h.y,90,'resting'),V=C.WorldEvolution.RULES.vehicles[W.shell];g.wave=W.firstWave;g.regionAbominations219.sync();
  const S=()=>g.regionAbominations219.wreck(),at={x:S().x,y:S().y},F=()=>g.frontier.world(),side={x:-Math.sin(road.a),y:Math.cos(road.a)},along={x:Math.cos(road.a),y:Math.sin(road.a)};
  const p=(u,v)=>({x:at.x+along.x*u+side.x*v,y:at.y+along.y*u+side.y*v});
  assert.equal(g.regionAbominations219.hull(),null,'debout : elle barre, elle n’est pas une épave');assert.equal(F().blocked(at.x,at.y,.32,0,null),false);
  const random=JSON.stringify(g.serialize().randomState);fell(g,rest);
  // Tant que le Commandant est dans l'emprise, elle ne l'enferme pas.
  let back=sortie(g,p(0,1));g.regionAbominations219.sync();assert.equal(S().status,'slain');assert.equal(g.regionAbominations219.hull(),null);assert.equal(F().blocked(at.x,at.y,.32,0,null),false);back();
  back=sortie(g,p(-8,0));g.regionAbominations219.sync();
  const hull=g.regionAbominations219.hull();assert.deepEqual([hull.w,hull.h],[V.w,V.h]);assert.ok(Math.abs(Math.sin(hull.a-road.a))>.7,'en travers de la route');
  assert.equal(F().blocked(at.x,at.y,.32,0,null),true);
  assert.equal(F().line(p(-5,0),p(5,0),0,null,null,.015),false,'elle coupe la vue');assert.equal(F().opticalBlocked(at.x,at.y,.005,0,null),true,'et arrête une balle');
  assert.equal(F().movementLine(p(-5,0),p(5,0),0,null,null,.32),false);assert.equal(F().vehicleClear(at.x,at.y,road.a,4.6,1.85),false);
  assert.equal(F().line(p(-5,4),p(5,4),0,null,null,.015),true,'à côté : libre');assert.equal(F().blocked(p(2.5,0).x,p(2.5,0).y,.32,0,null),false);
  // Rien de créé dans le monde ; la pose est sauvegardée et reprise à l'identique.
  assert.equal(JSON.stringify(g.serialize().randomState),random);const data=copy(g.serialize()),pose=data.expansions127.modules.regionAbominations219.wreck;assert.ok(Number.isFinite(pose.a));back();
  assert.equal(g.restoreSave(copy(data)),true);assert.deepEqual(saved(g).wreck,pose);assert.equal(F().blocked(at.x,at.y,.32,0,null),true,'solide dès la reprise');
  for(const patch of [{a:NaN},{a:'1'},{a:9},{status:'roaming'}])assert.throws(()=>M.validate({...data.expansions127.modules.regionAbominations219,wreck:{...pose,...patch}}),/219/,JSON.stringify(patch));
  assert.throws(()=>M.validate({version:1,active:true,leader:null,wreck:pose}),/219/,'sans la clé `decor`, pas de cap');assert.throws(()=>M.validate({...M.initial(),decor:true}),/219/);
  // Dessin : une entrée triée en profondeur, à sa place, et rien ailleurs ni à l'étage.
  const D=g.regionAbominations219.depthEntries,box={l:at.x-20,r:at.x+20,t:at.y-20,b:at.y+20};
  assert.deepEqual(D({z:0},box).map(e=>[e.kind,e.id]),[['car','wreck219:'+rest]]);assert.equal(D({z:1},box).length,0);assert.equal(D({z:0},{l:0,r:1,t:0,b:1}).length,0);
  // Dégagée selon la règle existante : la route est rouverte, plus d'obstacle.
  back=sortie(g,p(-3,0));assert.equal(g.regionAbominations219.clearWreck(),true);back();
  assert.equal(F().blocked(at.x,at.y,.32,0,null),false);assert.equal(F().line(p(-5,0),p(5,0),0,null,null,.015),true);assert.equal(saved(g).wreck.a,undefined);assert.equal(D({z:0},box).length,0);
  // Campagne d'avant la clé : la zone barrée seule, sans objet.
  const before=copy(data);delete before.expansions127.modules.regionAbominations219.decor;delete before.expansions127.modules.regionAbominations219.wreck.a;assert.equal(g.restoreSave(before),true);g.regionAbominations219.sync();
  assert.equal(S().status,'slain');assert.equal(g.regionAbominations219.hull(),null);assert.equal(F().blocked(at.x,at.y,.32,0,null),false);assert.equal(g.regionAbominations219.driveFactor(at.x-W.wreck+1,at.y,1,0),W.heavyFactor);
});

// Contexte factice : garde chaque appel de dessin.
const recorder=()=>{const calls=[];return{calls,c:new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:40}):k in t?t[k]:(...a)=>{calls.push([k,...a]);},set:(t,k,v)=>(t[k]=v,true)})};};

test('abominations de région 219 : atlas et minicarte — ce que le joueur sait, un arc depuis la cité, un point en sortie',()=>{
  const g=campaign(),h=home(g),A219=g.regionAbominations219,cam={width:4000,height:4000,scale:.1,screen:(x,y)=>({x:2000+(x-h.x)*.1,y:2000+(y-h.y)*.1})};
  let r=recorder();A219.drawAtlas(r.c,cam);assert.equal(r.calls.length,0,'rien de désigné : rien de dessiné');
  const rest=horde(g,-6500,3000,90,'resting'),at={x:h.x-6500,y:h.y+3000};g.wave=W.firstWave;A219.sync();
  // Depuis la cité : la direction et la distance arrondie de la fiche, jamais la position.
  const p=cam.screen(at.x,at.y),before=JSON.stringify(g.serialize().expansions127.modules);
  r=recorder();A219.drawAtlas(r.c,cam);const arc=r.calls.find(x=>x[0]==='arc');assert.ok(arc,'un arc');assert.ok(Math.abs(arc[3]-720)<1e-6,'distance arrondie à 100 m');assert.ok(Math.abs(arc[5]-arc[4]-Math.PI/4)<1e-9,'un huitième d’horizon');
  assert.ok(!r.calls.some(x=>['moveTo','fillText'].includes(x[0])&&Math.hypot(x.at(-2)-p.x,x.at(-1)-p.y)<15),'la position exacte n’est pas livrée');
  assert.ok(r.calls.some(x=>x[0]==='fillText'&&/TRAÎNE-ÉPAVE · vers 7,2 km/.test(x[1])));
  // En sortie : la position que la vue de région montre déjà, sur l'atlas et au bord de la minicarte.
  const mctx=g.mctx,minimap=g.minimap;let back=sortie(g,{x:at.x-1000,y:at.y});
  r=recorder();A219.drawAtlas(r.c,cam);assert.ok(!r.calls.some(x=>x[0]==='arc'));assert.ok(r.calls.some(x=>x[0]==='moveTo'&&Math.abs(x[1]-p.x)<1e-6));
  r=recorder();g.mctx=r.c;g.minimap={width:180,height:180};A219.drawMinimap();assert.ok(r.calls.some(x=>x[0]==='moveTo'&&Math.abs(x[1]-(180-6))<6&&Math.abs(x[2]-90)<6),'ramenée au bord, dans sa direction');back();
  r=recorder();g.mctx=r.c;A219.drawMinimap();assert.equal(r.calls.length,0,'la minicarte de la cité n’en montre rien');g.mctx=mctx;g.minimap=minimap;
  assert.equal(JSON.stringify(g.serialize().expansions127.modules),before,'le dessin n’écrit rien');
  // Épave au sol : lieu fixe et connu, un point même depuis la cité ; dégagée, plus de repère.
  fell(g,rest);A219.sync();r=recorder();A219.drawAtlas(r.c,cam);assert.ok(r.calls.some(x=>x[0]==='rect'&&Math.abs(x[1]+7-p.x)<1e-6));assert.ok(!r.calls.some(x=>x[0]==='arc'));
  back=sortie(g,{x:at.x-3,y:at.y});assert.equal(A219.clearWreck(),true);back();r=recorder();A219.drawAtlas(r.c,cam);assert.equal(r.calls.length,0);
});
