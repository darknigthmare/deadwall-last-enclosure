'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),M=require('../src/roads219.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.Roads219Rules,WEAR=R.wear,NIGHT=R.night,L=R.lure,root=path.join(__dirname,'..'),DT=.05;
const copy=v=>JSON.parse(JSON.stringify(v));
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e,a+' ≠ '+b);
const saved=g=>g.serialize().expansions127.modules.roads219;
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
function campaign(current=false){const {g}=bootDocument134();if(current)g.startNew('standard','17117','classic','classic',true);else g.startNew('standard','17117');g.campaignIntro132?.skip?.();return g;}
// Sortie simulée : même objet régional, position imposée (modifiable), et ce que la région en dit.
function sortie(g,at,extra={}){const f=g.frontier,pose={active:true,z:0,inside:null,car:null,...at};g.frontier={...f,active:()=>pose.active,position:()=>({...f.position(),...pose}),contacts:()=>[],vehiclePresent:()=>true,...extra};return pose;}
const middle=r=>({x:(r.a.x+r.b.x)/2,y:(r.a.y+r.b.y)/2});
const axis=(g,name)=>g.frontier.world().roads.filter(r=>r.corridor===name);
// Parcourt réellement des petites routes, au pas du module.
function walk(g,pose,roads){for(const r of roads){Object.assign(pose,middle(r));for(let t=0;t<.3;t+=DT)g.roads219.tick(DT);}}
// Avant-postes ravitaillés de remplacement : une route le long de petites routes données.
function outposts(g,roads,guarded=true){const p=[roads[0].a,...roads.map(r=>r.b)].map(q=>({x:q.x,y:q.y}));g.outposts217={...g.outposts217,roads:()=>[{id:'P0001',name:'Essai',x:p.at(-1).x,y:p.at(-1).y,side:'east',metres:100,guarded,rank:0,path:p}],radioInRange:()=>true};}
const refresh=g=>{for(let t=0;t<.6;t+=DT)g.roads219.tick(DT);};
const regional=g=>{const w=g.frontier.world();return [...new Set(w.roads.filter(r=>r.roadClass==='regional').map(r=>r.corridor))];};

test('routes 219 : règles gelées, état compact validé strictement, sauvegarde ancienne inactive',()=>{
  const frozen=o=>{assert.ok(Object.isFrozen(o));for(const v of Object.values(o))if(v&&typeof v==='object')frozen(v);};frozen(R);
  assert.ok(Object.values(R.speed).every(v=>v>=1),'une route ne ralentit jamais');
  assert.ok(WEAR.rate.guarded<WEAR.rate.cleared&&WEAR.rate.cleared<WEAR.rate.known&&WEAR.slow>0&&WEAR.slow<1&&L.pull>0&&L.pull<1);
  assert.equal(M.validate(undefined).active,false);assert.equal(M.fresh().active,true);
  let hex='';for(const n of [3,0,3141,17])hex=M.setBit(hex,n);
  for(const n of [0,3,17,3141])assert.equal(M.hasBit(hex,n),true);for(const n of [1,4,3140,3142,9999])assert.equal(M.hasBit(hex,n),false);
  assert.ok(hex.length<=1024);
  const halt={kind:'camp',id:'1',x:10,y:20,wave:2,slept:3},good={version:1,active:true,seen:hex,far:[],wear:{id:4,metres:50},halt};
  assert.deepEqual(M.validate(good),good);assert.notEqual(M.validate(good).halt,halt);
  assert.deepEqual(M.validate({...good,seen:'',far:['K0_0:route:2']},{frontier:{generation:12}}).far,['K0_0:route:2']);
  for(const patch of [{version:2},{active:1},{seen:'g'},{seen:'10'},{seen:'1'.repeat(1025)},{far:['r1']},{far:['K0_0:route:2','K0_0:route:2']},{wear:{id:0,metres:1}},{wear:{id:1,metres:WEAR.life+1}},{wear:{id:1,metres:NaN}},
    {halt:{...halt,kind:'lit'}},{halt:{...halt,x:NaN}},{halt:{...halt,slept:NIGHT.sleep+1}},{halt:{...halt,plus:1}},{extra:1},{active:false}])assert.throws(()=>M.validate({...good,...patch}),/Routes 219/);
  for(const raw of [null,[],{},'219'])assert.throws(()=>M.validate(raw),/Routes 219/);
  assert.throws(()=>M.validate({...good,far:['K0_0:route:2']},{frontier:{generation:11}}),/Routes 219/);
});

test('routes 219 : module branché, nouvelle campagne active, ancienne inactive et neutre',()=>{
  const g=campaign();assert.deepEqual(saved(g),M.fresh());assert.equal(g.expansions.get('roads219').title,'Routes et véhicules');
  assert.match(g.roads219.overview().summary,/deuxième échelle/);
  for(const f of ['index.html','sw.js'])assert.ok(fs.readFileSync(path.join(root,f),'utf8').includes('src/roads219.js'),f);
  assert.match(fs.readFileSync(path.join(root,'src/world-evolution.js'),'utf8'),/roads219\?\.guide\?\./);
  const old=copy(g.serialize());delete old.expansions127.modules.roads219;assert.equal(g.restoreSave(old),true);
  assert.equal(g.roads219.active(),false);const at=middle(axis(g,regional(g)[0])[0]);sortie(g,at);
  g.roads219.roll(5000,1);refresh(g);
  assert.deepEqual(saved(g),M.initial());assert.equal(g.roads219.driveFactor(at.x,at.y),1);assert.equal(g.roads219.needs(),null);
  assert.equal(g.roads219.guide({x:at.x,y:at.y,a:1.25}),1.25);assert.deepEqual(g.roads219.actions(),[]);assert.equal(g.roads219.shelter(),null);
});

test('routes 219 : Inconnue, Reconnue, Dégagée, Gardée — chaque état vient d’un fait réel',()=>{
  const g=campaign(),notes=watch(g),name=regional(g).find(n=>{const s=g.roads219.sections().find(q=>q.id===n+'#0');return s&&axis(g,n).length>=R.section;}),pose=sortie(g,{x:0,y:0});
  // Un tronçon de grande route qui dessert des épaves.
  let roads=null,s=null;
  for(const n of regional(g)){roads=axis(g,n).slice(0,R.section);if(roads.length<R.section)continue;walk(g,pose,roads);s=g.roads219.sections().find(q=>q.id===n+'#0');if(s.wrecks>0)break;}
  assert.ok(name&&s.wrecks>0&&s.wrecks<=R.wrecks);assert.equal(s.state,'known');assert.equal(s.share,1);
  assert.ok(notes.some(t=>t.startsWith('Route reconnue')));
  const at=middle(roads[2]);assert.equal(g.roads219.stateAt(at.x,at.y),'known');
  const travel=g.travel131,state=()=>g.roads219.stateAt(at.x,at.y);
  g.travel131={...travel,wreckVisual:()=>({dismantled:true,exhausted:false})};assert.equal(state(),'known','une épave entamée encombre encore');
  g.travel131={...travel,wreckVisual:()=>({dismantled:true,exhausted:true})};assert.equal(state(),'cleared');
  const abominations=g.regionAbominations219;g.regionAbominations219={...abominations,view:()=>[{kind:'wreck',x:at.x,y:at.y+5}]};refresh(g);assert.equal(state(),'known','une Traîne-épave barre la route');
  g.regionAbominations219=abominations;outposts(g,roads);refresh(g);assert.equal(state(),'guarded');assert.equal(g.roads219.guarded().length,1);
  outposts(g,roads,false);refresh(g);assert.equal(state(),'cleared','avant-poste non ravitaillé : la route n’est plus gardée');
  // Seul le parcours est gardé en sauvegarde ; un aller-retour le conserve.
  const data=copy(g.serialize());assert.ok(data.expansions127.modules.roads219.seen.length>0&&JSON.stringify(data.expansions127.modules.roads219).length<1400);
  assert.equal(g.restoreSave(data),true);assert.deepEqual(saved(g),data.expansions127.modules.roads219);
});

test('routes 219 : une part insuffisante laisse le tronçon inconnu ; hors chaussée ou à l’étage, rien n’est parcouru',()=>{
  const g=campaign(),pose=sortie(g,{x:0,y:0}),roads=axis(g,regional(g)[0]).slice(0,R.section);
  walk(g,pose,roads.slice(0,2));assert.equal(g.roads219.stateAt(middle(roads[0]).x,middle(roads[0]).y),'unknown');
  const before=saved(g).seen;pose.z=1;walk(g,pose,roads);pose.z=0;pose.inside='P0001';walk(g,pose,roads);assert.equal(saved(g).seen,before);
});

test('routes 219 : le cap d’une migration tourne vers D-17 le long d’une route gardée, borné, sans tirage ni écriture',()=>{
  const g=campaign(),w=g.frontier.world(),h=w.home;sortie(g,{x:h.x+3000,y:h.y});
  const p=[0,1000,2000,3000].map(d=>({x:h.x+d,y:h.y}));g.outposts217={...g.outposts217,roads:()=>[{id:'P0001',name:'Essai',x:p[3].x,y:p[3].y,guarded:true,metres:3000,path:p}]};refresh(g);
  const random=Math.random;Math.random=()=>{throw Error('tirage interdit');};
  try{
    const horde={x:h.x+2500,y:h.y+100,a:Math.PI/2},frozen=Object.freeze({...horde}),a=g.roads219.guide(frozen);
    const gap=(u,v)=>Math.abs(Math.atan2(Math.sin(u-v),Math.cos(u-v)));
    assert.ok(gap(a,Math.PI)<gap(horde.a,Math.PI),'vers D-17');assert.ok(gap(a,horde.a)>0);assert.equal(g.roads219.guide(frozen),a);
    assert.ok(Math.cos(g.roads219.guide({...horde,a:0}))<0,'même une horde qui s’éloigne finit par remonter la route');
    for(const far of [{y:h.y+L.reach+20},{x:h.x+L.stop-50},{x:h.x+L.range+50}])assert.equal(g.roads219.guide({...horde,...far}),horde.a);
  }finally{Math.random=random;}
});

// Chaîne réelle : vrai avant-poste fondé au dépôt, vraie sortie, vraie migration du registre, pas du jeu (stepGroups).
test('routes 219 : un avant-poste réel garde sa route et une migration réelle y remonte vers D-17',()=>{
  const g=campaign(),marks=new Set(g.remarkable217.list().map(v=>v.id)),h=g.frontier.world().home,away=q=>Math.hypot(q.x-h.x,q.y-h.y);
  const p=g.frontier.world().pois.filter(q=>q.occupation==='infected'&&!marks.has(q.id)&&g.frontier.world().threatCount(q)>0&&away(q)>L.stop+1200).sort((a,b)=>away(a)-away(b))[0];
  const d=g.serialize(),age=C.Outposts217Rules.startAge;d.urban.peakScore=Math.max(d.urban.peakScore,C.CITY_TIERS[age].requiredScore);d.urban.progression151={version:1,age};
  d.frontier.seen.push(p.id);for(let i=0;i<g.frontier.world().threatCount(p);i++)d.frontier.enemies[p.id+':e'+i]=0;d.frontier.kills=Object.keys(d.frontier.enemies).length;
  assert.equal(g.restoreSave(d),true);g.refreshMetrics(true);
  const core=g.core();for(let i=0;i<4;i++)g.createProtectedSurvivor('soldier',core.x-60+i*18,core.y+80);g.refreshMetrics(true);Object.assign(g.resources,{wood:200,scrap:200,food:300,fuel:40,ammo:200});
  g.outposts217.found(p.id);assert.equal(g.outposts217.roads().length,1,g.outposts217.foundQuote(p.id).reason);
  const line=g.roads219.guarded()[0].path;assert.equal(g.roads219.guarded().length,1);assert.ok(g.roads219.counts().guarded>0);
  const on=line.reduce((b,q)=>Math.abs(away(q)-L.stop-600)<Math.abs(away(b)-L.stop-600)?q:b);
  const data=g.serialize(),E=data.worldEvolution;data.frontier.active=true;data.frontier.anchor={x:data.player.x,y:data.player.y};Object.assign(data.frontier,{x:h.x+h.size/2+20,y:h.y,z:0,inside:null});
  E.groups.push({id:'W0000',kind:'migrating',count:40,lost:0,wound:0,fallen:[],injuries:{},contacts:{},x:on.x+30,y:on.y+30,a:0,seen:false});E.serial=Math.max(E.serial,1);
  const find=()=>g.worldEvolution.snapshot().groups.find(o=>o.id==='W0000'),run=()=>{assert.equal(g.restoreSave(data),true);g.paused=false;g.activeOverlay=null;const start=away(find());for(let i=0;i<300;i++)g.update(.1);return start-away(find());};
  // La marée (src/tide219.js) mène aussi vers D-17 la migration de la vague : retirée des deux mesures pour isoler l'effet de la route.
  const tide=g.tide219;g.tide219=undefined;
  const roads=g.roads219,guided=run();g.roads219=undefined;const alone=run();g.roads219=roads;g.tide219=tide;
  assert.ok(guided>3&&guided>alone+3,'rapprochée de '+guided+' m avec la route gardée, '+alone+' m sans');
});

test('routes 219 : usure en mètres réels, moindre sur route gardée, bornée ; vitesse réduite, véhicule jamais perdu',()=>{
  const g=campaign(),pose=sortie(g,{x:0,y:0}),roads=axis(g,regional(g)[0]).slice(0,R.section),at=middle(roads[2]);Object.assign(pose,at);
  // La campagne commence au printemps : la saison est neutralisée ici, sa peine sur route a son propre test.
  const season=g.seasons219;g.seasons219={...season,factor:()=>1};
  const car=g.expeditions.car()||{id:7,health:100,fuel:20,x:0,y:0};g.expeditions={...g.expeditions,car:()=>car,driving:()=>false};
  const health=car.health;assert.equal(g.roads219.needs().metres,0);assert.deepEqual(g.roads219.needs().cost,{});
  g.travel131.consumeDistance(100,car.id);near(g.roads219.needs().metres,100*WEAR.rate.unknown);
  outposts(g,roads);refresh(g);g.travel131.consumeDistance(100,car.id);near(g.roads219.needs().metres,100*(WEAR.rate.unknown+WEAR.rate.guarded));
  assert.equal(g.roads219.driveFactor(at.x,at.y),R.speed.guarded);
  // Même distance, en un pas ou en mille : même usure.
  const start=g.roads219.needs().metres;for(let i=0;i<1000;i++)g.travel131.consumeDistance(.1,car.id);near(g.roads219.needs().metres,start+100*WEAR.rate.guarded,1e-6);
  for(const bad of [NaN,-5,Infinity])g.travel131.consumeDistance(bad,car.id);near(g.roads219.needs().metres,start+100*WEAR.rate.guarded,1e-6);
  const notes=watch(g);refresh(g);g.roads219.roll(1e6,car.id);refresh(g);
  assert.equal(g.roads219.needs().metres,WEAR.life);near(g.roads219.driveFactor(at.x,at.y),R.speed.guarded*(1-WEAR.slow));
  assert.equal(car.health,health);assert.ok(g.expeditions.car());assert.equal(notes.filter(t=>t.includes('usure 100 %')).length,1,'annoncé une fois');
  assert.equal(M.wearFactor(0),1);assert.equal(M.wearFactor(WEAR.from),1);near(M.wearFactor(1),1-WEAR.slow);
  // Entretien dehors : payé dans le sac, seulement à pied et sans infecté proche.
  Object.assign(g.player.carry,C.makeBag());assert.match(g.roads219.maintainQuote().reason,/dans le sac/);
  Object.assign(g.player.carry,{scrap:20,wood:20});
  const calm=g.frontier.contacts;g.frontier.contacts=()=>[{x:pose.x+5,y:pose.y,z:0,hp:10}];assert.match(g.roads219.maintainQuote().reason,/infectés/);g.frontier.contacts=calm;
  assert.equal(g.roads219.maintain().ok,true);assert.deepEqual([g.player.carry.scrap,g.player.carry.wood],[20-WEAR.cost.scrap,20-WEAR.cost.wood]);
  assert.equal(g.roads219.needs().metres,0);assert.equal(g.roads219.maintain().ok,false,'rien à refaire');
});

test('routes 219 : la boue de saison est facultative, bornée et moindre sur route dégagée',()=>{
  const g=campaign(),pose=sortie(g,{x:0,y:0}),roads=axis(g,regional(g)[0]).slice(0,R.section),at=middle(roads[2]);Object.assign(pose,at);
  const dry=g.roads219.driveFactor(at.x,at.y);assert.equal(dry,1);
  for(const value of [.9,1,1.5,NaN,0]){g.seasons219={factor:k=>k==='road'?value:.5};near(g.roads219.driveFactor(at.x,at.y),1);}
  g.seasons219={factor:k=>k==='road'?.8:1};outposts(g,roads);refresh(g);near(.8*g.roads219.driveFactor(at.x,at.y),R.speed.guarded*(1-.2*(1-R.mudRelief)));
  const spring=C.Seasons219Rules.seasons.find(x=>x.id==='spring').factors.road;g.seasons219={factor:k=>k==='road'?spring:1};
  const net=spring*g.roads219.driveFactor(at.x,at.y);near(net,R.speed.guarded*(1+spring)/2);assert.ok(net>spring,'une route gardée reste un avantage au printemps');
});

test('routes 219 : le rappel trace un chemin jusqu’à une porte et ne déplace personne',()=>{
  for(const current of [false,true]){
    const g=campaign(current),h=g.frontier.world().home;assert.equal(g.roads219.recall().ok,false,'à D-17, rien à tracer');
    const far=axis(g,regional(g)[0]).reduce((b,r)=>Math.hypot(r.a.x-h.x,r.a.y-h.y)>Math.hypot(b.a.x-h.x,b.a.y-h.y)?r:b),pose=sortie(g,middle(far)),before={...pose},player={x:g.player.x,y:g.player.y};
    const r=g.roads219.recall();assert.equal(r.ok,true);assert.deepEqual({...pose},before);assert.deepEqual({x:g.player.x,y:g.player.y},player);
    assert.deepEqual(r.path[0],{x:pose.x,y:pose.y});const end=r.path.at(-1);assert.ok(Math.max(Math.abs(end.x-h.x),Math.abs(end.y-h.y))<=h.size/2+1,'finit à une porte');
    let sum=0;for(let i=1;i<r.path.length;i++)sum+=Math.hypot(r.path[i].x-r.path[i-1].x,r.path[i].y-r.path[i-1].y);near(sum,r.metres,1e-6);
    assert.ok(r.metres>=Math.hypot(pose.x-end.x,pose.y-end.y)-1e-6&&r.guarded===0);near(r.seconds,r.metres/C.Frontier.RULES.walk,1e-6);
    // Suivi : en avançant sur le tracé, il se raccourcit ; à l'écart, il est recalculé depuis la nouvelle position.
    const mid=r.path[Math.floor(r.path.length/2)];Object.assign(pose,{x:mid.x,y:mid.y});for(let t=0;t<3.2;t+=DT)g.roads219.tick(DT);
    const later=g.roads219.recallInfo();assert.ok(later.metres<r.metres&&later.path.length<r.path.length);assert.deepEqual(later.path[0],{x:mid.x,y:mid.y});
    Object.assign(pose,{x:pose.x+400,y:pose.y+400});for(let t=0;t<3.2;t+=DT)g.roads219.tick(DT);
    const again=g.roads219.recallInfo().metres;near(again,g.roads219.recall().metres,1e-6);Object.assign(pose,before);g.roads219.recall();
    // Garder tout le chemin le garde, et le véhicule y gagne du temps.
    pose.car={driving:true,x:pose.x,y:pose.y};const slow=g.roads219.recall();
    g.outposts217={...g.outposts217,roads:()=>[{id:'P0001',name:'Essai',x:0,y:0,guarded:true,metres:r.metres,path:r.path.slice().reverse()}]};refresh(g);
    const quick=g.roads219.recall();assert.ok(quick.guarded>.5);assert.ok(quick.seconds<slow.seconds);
    pose.active=false;g.roads219.tick(DT);assert.equal(g.roads219.recallInfo(),null,'effacé au retour');
  }
});

test('routes 219 : nuit dehors — le feu protège et signale, la halte se choisit avant la nuit et repose',()=>{
  const g=campaign(),pose=sortie(g,{x:0,y:0});Object.assign(pose,middle(axis(g,regional(g)[0])[0]));
  const heard=[],fire={id:3,kind:'campfire',on:true,left:100,location:'placed',domain:'region',x:pose.x+4,y:pose.y,z:0};let lit=false,dark=false,black=false;
  g.worldEvolution={...g.worldEvolution,hear:(p,r)=>heard.push(r)};g.nightGear={...g.nightGear,snapshot:()=>({devices:lit?[fire]:[]})};
  g.daylight=()=>dark?.1:.9;g.nightwatch={...g.nightwatch,isBlackout:()=>black};
  const spend=s=>{g.player.stamina=50;for(let i=0;i<Math.round(s/DT);i++)g.roads219.tick(DT);return 50-g.player.stamina;};
  assert.equal(spend(4),0,'le jour, aucun froid');dark=true;near(spend(4),4*NIGHT.cold,1e-6);
  lit=true;assert.equal(g.roads219.shelter(),'fire');assert.equal(spend(NIGHT.every+.2),0);assert.ok(heard.length>=1&&heard.every(r=>r===NIGHT.glow));
  heard.length=0;black=true;spend(NIGHT.every+.2);assert.ok(heard.length>=1&&heard.every(r=>r===NIGHT.glowBlack));
  assert.match(g.roads219.chooseHalt('fire','3').reason,/avant/);dark=black=false;
  assert.deepEqual(g.roads219.halts().map(h=>h.kind),['fire']);assert.equal(g.roads219.chooseHalt('fire','3').ok,true);assert.deepEqual(M.validate(saved(g)),saved(g));
  dark=true;assert.equal(g.roads219.shelter(),'halt');lit=false;assert.equal(g.roads219.shelter(),null,'feu éteint : la halte ne tient plus');lit=true;
  spend(NIGHT.sleep+1);g.player.health=40;g.wave++;dark=false;g.roads219.tick(DT);
  assert.equal(g.player.health,40+NIGHT.health);assert.equal(g.player.stamina,g.player.maxStamina);assert.equal(g.roads219.halt(),null);
});

test('routes 219 : une annonce par vague avant la nuit ; hors de portée radio, D-17 ne rappelle pas',()=>{
  const g=campaign(),notes=watch(g),pose=sortie(g,{x:0,y:0});Object.assign(pose,middle(axis(g,regional(g)[0])[0]));
  g.outposts217={...g.outposts217,radioInRange:()=>true};g.phase='calm';g.phaseTime=NIGHT.notice+5;g.roads219.tick(DT);
  const said=()=>notes.filter(t=>t.startsWith('La nuit approche'));assert.equal(said().length,0);
  g.phaseTime=NIGHT.notice-1;for(let i=0;i<10;i++)g.roads219.tick(DT);assert.equal(said().length,1);assert.match(said()[0],/D-17 vous rappelle/);assert.ok(g.roads219.recallInfo());
  g.roads219.clearRecall();g.wave++;g.outposts217={...g.outposts217,radioInRange:()=>false};g.roads219.tick(DT);
  assert.equal(said().length,2);assert.match(said()[1],/Hors de portée radio/);assert.equal(g.roads219.recallInfo(),null);
});

test('routes 219 : la fiche et le dessin lisent sans rien écrire',()=>{
  const g=campaign(),pose=sortie(g,{x:0,y:0}),roads=axis(g,regional(g)[0]).slice(0,R.section);walk(g,pose,roads);g.roads219.recall();
  const stable=()=>{const {timestamp,...s}=copy(g.serialize());return JSON.stringify(s);},before=stable();
  const o=g.roads219.overview();assert.ok(o.rows.some(r=>r.label==='À reconnaître')&&o.rows.some(r=>r.label==='Tronçons')&&o.rows.some(r=>r.label==='Retour'));
  for(const a of g.roads219.actions())assert.ok(a.id&&a.label&&typeof a.run==='function');
  const calls=[],ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>{calls.push(k);},set:(t,k,v)=>{t[k]=v;return true;}});
  g.roads219.drawAtlas(ctx,{width:1e6,height:1e6,screen:(x,y)=>({x,y})},{roads:true});assert.ok(calls.includes('stroke'));
  calls.length=0;g.roads219.drawAtlas(ctx,{width:1e6,height:1e6,screen:(x,y)=>({x,y})},{roads:false});assert.equal(calls.length,0);
  assert.equal(stable(),before);
});

test('routes 219 : deux parties identiques donnent le même état',()=>{
  const run=()=>{const g=campaign(),pose=sortie(g,{x:0,y:0});walk(g,pose,axis(g,regional(g)[1]));g.travel131.consumeDistance(321.5,7);return JSON.stringify(saved(g));};
  assert.equal(run(),run());
});

/* ---------- K26 : bruit, rappel gardé, remorquage, quartiers ---------- */
test('routes K26 : le bruit suit le véhicule et l’allure ; ancienne campagne inchangée',()=>{
  const g=campaign(),fleet=C.WorldEvolution.RULES.vehicles;assert.deepEqual(Object.keys(R.noise.radius).sort(),Object.keys(fleet).sort());
  let kind='break';g.worldEvolution={...g.worldEvolution,vehicleProfile:()=>fleet[kind]};const loud=(k,v=1)=>{kind=k;return g.roads219.engineNoise(fleet[k].speed*v);};
  assert.equal(loud('break'),C.FrontierTacticsRules.carNoise,'le break garde le rayon d’avant');
  assert.ok(loud('bike')<loud('compact')&&loud('compact')<loud('break')&&loud('break')<loud('van')&&loud('van')<loud('truck'));
  assert.ok(loud('van',.5)<loud('van'));near(loud('van',0),R.noise.radius.van*R.noise.floor);near(loud('van',9),R.noise.radius.van);
  // Allure réduite : au volant seulement, vitesse divisée, oubliée au retour.
  assert.equal(g.roads219.togglePace(),false);const pose=sortie(g,middle(axis(g,regional(g)[0])[2])),full=g.roads219.driveFactor(pose.x,pose.y);
  assert.equal(g.roads219.togglePace(),false);pose.car={id:1,x:pose.x,y:pose.y,driving:true};assert.equal(g.roads219.togglePace(),true);near(g.roads219.driveFactor(pose.x,pose.y),full*R.noise.slow);
  pose.active=false;g.roads219.tick(DT);pose.active=true;near(g.roads219.driveFactor(pose.x,pose.y),full);
  const old=copy(g.serialize());delete old.expansions127.modules.roads219;assert.equal(g.restoreSave(old),true);assert.equal(g.roads219.engineNoise(10),null);
});

test('routes K26 : rappelé sur une route gardée, le Commandant va plus vite, et seulement là',()=>{
  const g=campaign(),h=g.frontier.world().home,far=axis(g,regional(g)[0]).reduce((b,r)=>Math.hypot(r.a.x-h.x,r.a.y-h.y)>Math.hypot(b.a.x-h.x,b.a.y-h.y)?r:b),pose=sortie(g,middle(far)),at={x:pose.x,y:pose.y};
  const r=g.roads219.recall(),i=r.path.length>>1,a=r.path[i],b=r.path[i+1],n=Math.hypot(b.x-a.x,b.y-a.y),mid={x:(a.x+b.x)/2,y:(a.y+b.y)/2},dir=[(b.x-a.x)/n,(b.y-a.y)/n],f=(...d)=>g.roads219.recallFactor(mid.x,mid.y,...d);
  assert.equal(f(...dir),1,'route non gardée');
  g.outposts217={...g.outposts217,roads:()=>[{id:'P0001',name:'Essai',x:0,y:0,guarded:true,metres:r.metres,path:r.path.slice().reverse()}]};refresh(g);
  assert.equal(f(...dir),R.recall);assert.equal(f(-dir[0],-dir[1]),1,'pas en s’éloignant');assert.equal(g.roads219.recallFactor(mid.x+300,mid.y+300,...dir),1,'pas hors du tracé');
  const q=g.roads219.recall();assert.ok(q.guarded>.5&&q.seconds<r.seconds);near(q.seconds,q.metres*(1-q.guarded+q.guarded/R.recall)/C.Frontier.RULES.walk,1e-3);assert.deepEqual({x:pose.x,y:pose.y},at,'aucun déplacement');
  g.roads219.clearRecall();assert.equal(f(...dir),1,'sans retour tracé');
});

test('routes K26 : une dépanneuse ramène le véhicule en panne, carburant payé, aucun stock créé',()=>{
  const g=campaign(),h=g.frontier.world().home,notes=watch(g);let v=g.expeditions.car();
  const kind=C.WorldEvolution.RULES.vehicles.compact,far=axis(g,regional(g)[0]).filter(r=>Math.hypot(r.a.x-h.x,r.a.y-h.y)>h.size).sort((a,b)=>Math.hypot(a.a.x-h.x,a.a.y-h.y)-Math.hypot(b.a.x-h.x,b.a.y-h.y))[3];
  v={...(v||{id:7,health:100,x:0,y:0,angle:0,cargo:C.makeBag()}),fuel:0,cargo:{...C.makeBag(),wood:9}};g.expeditions={...g.expeditions,car:()=>v};
  const spot=middle(far),wreck={id:v.id,...spot,a:0,driving:false};let garage=null;
  const F=g.frontier;g.frontier={...F,position:()=>({...F.position(),active:false,car:{...wreck}}),towCar:(x,y,a)=>{Object.assign(wreck,{x,y,a});return true;}};
  g.worldEvolution={...g.worldEvolution,vehicleProfile:()=>kind,overview:()=>({groups:[]})};g.territories={...g.territories,garage:()=>garage};g.workerCanWorkAt=()=>true;g.regionAbominations219={view:()=>[]};
  g.resources.fuel=0;assert.match(g.roads219.towQuote().reason,/garage logistique/);garage={id:1};assert.match(g.roads219.towQuote().reason,/Il faut .* carburant/);
  g.resources.fuel=50;v.fuel=60;assert.match(g.roads219.towQuote().reason,/rentrer seul/);v.fuel=0;
  const q=g.roads219.towQuote();assert.equal(q.ok,true,q.reason);assert.ok(q.cost.fuel>q.metres*kind.fuel,'plus cher que rouler');
  const stock={...g.resources};assert.equal(g.roads219.tow().ok,true);assert.equal(g.resources.fuel,stock.fuel-q.cost.fuel);assert.equal(g.roads219.tow().ok,false,'une seule dépanneuse');assert.equal(g.roads219.hitched(),false);
  let out=0,back=0;while(!g.roads219.hitched()&&out++<4000)g.roads219.tick(1);assert.deepEqual({x:wreck.x,y:wreck.y},spot,'le véhicule attend la dépanneuse');
  const state=saved(g).tow;assert.deepEqual(M.validate({...M.fresh(),tow:state}).tow,state);assert.throws(()=>M.validate({...M.fresh(),tow:{...state,phase:'vol'}}),/Routes 219/);
  while(saved(g).tow&&back++<8000){const p={x:wreck.x,y:wreck.y};g.roads219.tick(1);assert.ok(Math.hypot(wreck.x-p.x,wreck.y-p.y)<=C.WorldEvolution.RULES.vehicles.van.speed*R.speed.guarded*R.tow.speed*1.2,'jamais un saut');}
  assert.ok(back>out,'attelée, elle roule moins vite');assert.ok(Math.max(Math.abs(wreck.x-h.x),Math.abs(wreck.y-h.y))<=h.size/2+R.tow.stop+4,'devant un accès');
  assert.equal(v.cargo.wood,9);assert.equal(v.fuel,0);for(const k of C.RESOURCE_KEYS)assert.equal(g.resources[k],stock[k]-(k==='fuel'?q.cost.fuel:0),k);assert.equal(notes.filter(t=>t.includes('déposé devant D-17')).length,1);
  // Repris en main avant l'arrivée : le remorquage s'arrête, le carburant reste brûlé.
  Object.assign(wreck,spot);assert.equal(g.roads219.tow().ok,true);wreck.driving=true;const fuel=g.resources.fuel;g.roads219.tick(1);assert.equal(saved(g).tow,undefined);assert.equal(g.resources.fuel,fuel);
});

test('routes K26 : quartier perdu ou porte fermée, le besoin le nomme ; fourgon moins exposé sur un côté gardé',()=>{
  const g=campaign();assert.deepEqual(g.territories.roadCuts(),[]);assert.deepEqual(g.roads219.cuts(),[]);
  g.territories={...g.territories,roadCuts:()=>[{id:'medical',name:'Hôpital',state:'cut',section:'Porte fermée au nord du centre',remedy:'Passez cette porte en mode automatique.'}]};refresh(g);
  const need=require('../src/exploration-scales.js').cityNeeds(g).find(n=>n.id==='roads');assert.match(need.detail,/Hôpital : Porte fermée au nord.*Aucune livraison\. Passez cette porte/);
  assert.equal(g.roads219.truckRisk({x:0,y:0}),1);g.outposts217={...g.outposts217,guards:()=>'Essai'};assert.equal(g.roads219.truckRisk({x:0,y:0}),R.trip.cityRisk);
  assert.match(fs.readFileSync(path.join(root,'src/game.js'),'utf8'),/truckRisk\?\.\(truck\)/);
});

// Calcul réel de src/game.js : un poste enclos de vrais murs, une seule vraie porte.
test('routes K26 : une porte réellement fermée coupe la route du quartier, l’ouvrir la rouvre',()=>{
  const g=campaign(),B=g.core().constructor,put=(type,gx,gy)=>{const b=new B(g.nextId++,type,gx,gy,0,1);b.progress=1;b.health=b.def.health;g.world.add(b);return b;};
  const post=put('sectorPost',15,81),ring=[];let gate=null;
  for(let x=9;x<=22;x++)for(let y=75;y<=88;y++)if(x===9||x===22||y===75||y===88){if(y===75&&x>=14&&x<=17){if(x===14)gate=put('gate',14,75);if(x>=14+gate.w)ring.push(put('woodWall',x,y));}else ring.push(put('woodWall',x,y));}
  g.world.navigationVersion++;const data=copy(g.serialize()),S=data.territories.sectors.housing;Object.assign(S,{status:'held',everHeld:true,captures:1,postId:post.id});
  assert.equal(g.restoreSave(data),true);const cut=()=>g.territories.roadCuts().find(c=>c.id==='housing'),door=g.world.buildings.get(gate.id);
  g.setGateMode('open',door);const before=copy(g.serialize().territories);assert.equal(cut(),undefined,'porte ouverte : '+JSON.stringify(cut()));
  assert.equal(g.setGateMode('closed',door),true);const c=cut();assert.equal(c.state,'cut');assert.equal(c.gate,door.id);assert.match(c.section,/fermée (au sud|à l’ouest) du centre/);assert.match(c.remedy,/mode automatique/);
  g.roads219.tick(1);assert.match(require('../src/exploration-scales.js').cityNeeds(g).find(n=>n.id==='roads').detail,/fermée/);
  assert.deepEqual(copy(g.serialize().territories),before,'lecture seule');
  assert.equal(g.setGateMode('auto',door),true);assert.equal(cut(),undefined,'rouverte');
  // Murs pleins : aucune porte à nommer. Poste perdu : le quartier est à reprendre.
  g.world.buildings.delete(door.id);for(let x=14;x<14+door.w;x++)for(let y=75;y<75+door.h;y++)put('woodWall',x,y);g.world.navigationVersion++;g.world.rebuildOccupancy?.();assert.match(cut().section,/aucun passage/);
  const lost=copy(data);Object.assign(lost.territories.sectors.housing,{status:'lost',postId:null,losses:1});assert.equal(g.restoreSave(lost),true);assert.equal(cut().state,'lost');
});
