'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),U=require('../src/unit-remains218.js'),Water=require('../src/city-water215.js'),Chain=require('../src/corpse-chain217.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.UnitRemains218Rules,S=C.SuccessionRules,root=path.join(__dirname,'..'),SEED='17117';
const none=()=>({version:1,active:false,serial:1,remains:[],laid:0,risen:0,carried:0,collected:0});
const fresh=()=>({...none(),active:true});

function campaign(){const {g}=bootDocument134();g.startNew('standard',SEED);g.campaignIntro132?.skip?.();return calm(g);}
const calm=g=>{g.phase='calm';g.phaseTime=1e6;g.weather=g.weatherTarget=.3;return g;};
const toAge=(g,age)=>{const data=g.serialize();data.urban.peakScore=Math.max(data.urban.peakScore,C.CITY_TIERS[age].requiredScore);data.urban.progression151={version:1,age};assert.equal(g.restoreSave(data),true);g.refreshMetrics(true);assert.equal(g.tier.id,age);return calm(g);};
const state=g=>g.serialize().expansions127.modules.unitRemains218;
function old(g){const data=JSON.parse(JSON.stringify(g.serialize()));delete data.expansions127.modules.unitRemains218;assert.equal(g.restoreSave(data),true);return calm(g);}
function withModules(g,patch){const data=JSON.parse(JSON.stringify(g.serialize()));Object.assign(data.expansions127.modules,patch);assert.equal(g.restoreSave(data),true);return calm(g);}
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
const alive=g=>g.units.filter(u=>!u.dead&&u.health>0);
const kill=(g,u)=>g.damageUnit(u,u.health+1);
const run=(g,seconds,dt=.25)=>{for(let t=0;t<seconds-1e-9;t+=dt)g.unitRemains218.tick(dt);};
const walkers=g=>g.zombies.filter(z=>!z.dead&&z.kind==='walker');
const row=(g,label)=>g.unitRemains218.overview().rows.find(r=>r.label===label).value;
// Numéro de corps dont le sort est connu d'avance pour la graine du test : le premier qui se relève, le premier qui repose.
const seedOf=g=>g.world.seed;
function firstId(g,rises){for(let id=1;id<500;id++)if(U.fate(seedOf(g),id).rises===rises)return id;throw Error('aucun numéro');}
// Amène le compteur de corps au numéro voulu par la sauvegarde, sans rien poser.
function atSerial(g,serial){return withModules(g,{unitRemains218:{...fresh(),serial,laid:serial-1,collected:serial-1}});}

test('dépouilles 218 : règles gelées, réanimation ordinaire lue et non recopiée, sort pur',()=>{
  assert.ok(Object.isFrozen(R));
  assert.deepEqual({...R},{chance:S.reanimationChance,minSeconds:S.reanimationMin,maxSeconds:S.reanimationMax,risenHealth:S.health,carrySeconds:4,reach:46,maxRemains:64,noticeSeconds:45,footSearch:6});
  assert.equal(R.chance,.30);assert.equal(R.minSeconds,75);assert.equal(R.maxSeconds,150);
  const core=fs.readFileSync(path.join(root,'src/core.js'),'utf8');
  assert.ok(core.indexOf('C.Breach217Rules=')<core.indexOf('C.UnitRemains218Rules=')&&core.indexOf('C.UnitRemains218Rules=')<core.indexOf('C.Weather193Rules='));
  // Difficulté par le nombre : le corps relevé n'est pas plus robuste qu'un marcheur.
  assert.ok(R.risenHealth<=C.ENEMIES.walker.health);
  let rises=0;const N=4000;
  for(let id=1;id<=N;id++){const f=U.fate(17117,id);assert.deepEqual(U.fate(17117,id),f);assert.ok(f.at>=R.minSeconds&&f.at<=R.maxSeconds);if(f.rises)rises++;}
  assert.ok(Math.abs(rises/N-R.chance)<.03,'part relevée proche de la règle : '+rises/N);
  assert.notDeepEqual([1,2,3,4,5,6,7,8].map(id=>U.fate(1,id).at),[1,2,3,4,5,6,7,8].map(id=>U.fate(2,id).at),'la graine change les délais');
  for(const bad of [0,-1,1.5,'1',null,0x7fffffff])assert.throws(()=>U.fate(1,bad),/Dépouille invalide/);
});

test('dépouilles 218 : état validé strictement, absent d’une ancienne sauvegarde = inactif',()=>{
  assert.deepEqual(U.validate(undefined),none());assert.deepEqual(U.initial(),none());assert.deepEqual(U.fresh(),fresh());
  const body={id:2,x:1200,y:1300.5,kind:'worker',age:12.25},ok={...fresh(),serial:4,remains:[body],laid:3,risen:1,carried:1};
  assert.deepEqual(U.validate(ok),ok);assert.notEqual(U.validate(ok).remains[0],body);
  const bad=[null,[],'218',{},{...ok,version:2},{...ok,active:1},{...ok,extra:1},{...ok,serial:0},{...ok,serial:2},{...ok,laid:0},{...ok,laid:4},{...ok,risen:3},{...ok,risen:-1},{...ok,carried:1.5},
    {...ok,remains:[{...body,id:4}]},{...ok,remains:[{...body,id:0}]},{...ok,remains:[{...body,x:-1}]},{...ok,remains:[{...body,y:NaN}]},{...ok,remains:[{...body,kind:'walker'}]},{...ok,remains:[{...body,kind:'toString'}]},
    {...ok,remains:[{...body,age:R.maxSeconds+1}]},{...ok,remains:[{...body,extra:1}]},{...ok,remains:[body,{...body}]},{...ok,remains:'x'},{...none(),serial:2},{...none(),laid:1},
    {...ok,serial:R.maxRemains+3,laid:R.maxRemains+2,remains:Array.from({length:R.maxRemains+1},(_,i)=>({...body,id:i+1}))}];
  for(const raw of bad)assert.throws(()=>U.validate(raw),/Dépouilles 218/,JSON.stringify(raw));
});

test('dépouilles 218 : nouvelle campagne active, module inscrit partout, fiche sans action',()=>{
  const g=campaign();
  assert.deepEqual(state(g),fresh());assert.equal(g.unitRemains218.active(),true);assert.deepEqual(g.unitRemains218.actions(),[]);
  const module=g.expansions.get('unitRemains218');assert.equal(module.title,'Dépouilles');assert.deepEqual(module.actions(),[]);
  const view=g.unitRemains218.overview();assert.match(view.summary,/Aucune dépouille/);
  assert.match(row(g,'Règle'),/30 % des corps se relèvent, 75 à 150 s après la mort/);assert.equal(row(g,'Dépouilles dans la cité'),'Aucune.');
  assert.match(row(g,'Bilan'),/^0 mort laissé · 0 relevé · 0 emporté · 0 ramassé froid$/);
  const read=f=>fs.readFileSync(path.join(root,f),'utf8'),kit=read('src/expansion-kit.js'),ui=read('src/expansion-ui.js'),html=read('index.html'),sw=read('sw.js');
  assert.ok(kit.includes("'unitRemains218'")&&kit.indexOf("'unitRemains218'")<kit.indexOf("'openworld217','balance217','breach217']"));
  assert.equal(ui.match(/'unitRemains218'/g).length,3,'ordre, groupe et nom d’interface');assert.ok(ui.includes("unitRemains218:'unitRemains218'")&&ui.includes("unitRemains218:'Dépouilles'"));
  const tag='<script src="src/unit-remains218.js"></script>';
  assert.equal(html.split(tag).length,2);assert.ok(html.indexOf('src/expansion-kit.js')<html.indexOf(tag)&&html.indexOf('src/game.js')<html.indexOf(tag));
  assert.ok(sw.includes('"src/unit-remains218.js"'));
  // Enregistrement au chargement du script, sans minuterie.
  assert.ok(!/setTimeout|setInterval|Math\.random|Date\.now/.test(read('src/unit-remains218.js')));
});

test('dépouilles 218 : toute unité morte au sol laisse un corps au point de chute, annoncé',()=>{
  const g=campaign(),notes=watch(g),lost=g.stats.unitsLost,before=alive(g).length,u=alive(g)[0],kind=u.kind,at={x:u.x,y:u.y};
  g.damageUnit(u,u.health-1);assert.equal(g.unitRemains218.count(),0,'une blessure ne laisse rien');
  kill(g,u);
  assert.equal(g.stats.unitsLost,lost+1,'le chemin de mort ordinaire garde ses statistiques');assert.equal(alive(g).length,before-1);
  assert.deepEqual(g.unitRemains218.remains(),[{id:1,x:at.x,y:at.y,kind,age:0}]);
  assert.deepEqual(state(g),{...fresh(),serial:2,laid:1,remains:[{id:1,x:at.x,y:at.y,kind,age:0}]});
  assert.equal(notes.filter(t=>/^Un corps reste .* une partie des morts se relève/.test(t)).length,1);
  kill(g,u);assert.equal(g.unitRemains218.count(),1,'un mort ne meurt pas deux fois');
  // Une seconde mort dans la même minute : un second corps, pas une seconde annonce.
  const v=alive(g)[0];kill(g,v);assert.equal(g.unitRemains218.count(),2);
  assert.equal(notes.filter(t=>t.startsWith('Un corps reste')).length,1);
  assert.match(g.unitRemains218.overview().summary,/^2 dépouilles attendent dans la cité/);assert.match(row(g,'Dépouilles dans la cité'),/depuis 00:00/);
  // La fiche ne dit jamais d'avance quel corps se relèvera.
  assert.ok(!/se relèvera dans|ne se relèvera pas/.test(JSON.stringify(g.unitRemains218.overview())));
});

test('dépouilles 218 : une part se relève dans les murs, sans tirage dans le flux de la simulation',()=>{
  let g=campaign();const id=firstId(g,true);g=atSerial(g,id);
  const notes=watch(g),u=alive(g)[0],at={x:u.x,y:u.y},kind=C.SURVIVORS[u.kind].name.toLowerCase();kill(g,u);
  assert.equal(g.unitRemains218.remains()[0].id,id);const f=g.unitRemains218.fate(id);assert.equal(f.rises,true);
  const random=g.random.state,zombies=g.zombies.length,nextId=g.nextId;
  run(g,f.at-1);assert.equal(g.zombies.length,zombies,'rien avant le délai');assert.equal(g.unitRemains218.count(),1);
  run(g,2);
  assert.equal(g.unitRemains218.count(),0);assert.equal(g.zombies.length,zombies+1);
  const z=g.zombies.at(-1);assert.equal(z.kind,'walker');assert.equal(z.x,at.x);assert.equal(z.y,at.y);assert.equal(z.id,nextId);
  assert.ok(z.health>0&&z.health<=R.risenHealth&&z.health<=z.maxHealth);
  assert.equal(g.random.state,random,'aucun tirage de simulation');
  assert.equal(notes.filter(t=>t.startsWith('Un '+kind+' mort s’est relevé')).length,1);
  assert.equal(state(g).risen,1);assert.match(row(g,'Bilan'),/1 relevé ·/);
  // Le corps relevé est un infecté ordinaire : il se tue et laisse un cadavre ordinaire.
  const corpses=g.corpses.length;g.killZombie(z,false);assert.equal(g.corpses.length,corpses+1);
  run(g,400);assert.equal(g.zombies.filter(q=>!q.dead).length,zombies,'il ne se relève pas deux fois');
});

test('dépouilles 218 : plafond d’infectés atteint, le corps attend sans perdre son sort',()=>{
  let g=campaign();const id=firstId(g,true);g=atSerial(g,id);kill(g,alive(g)[0]);
  const f=g.unitRemains218.fate(id),raise=g.raiseRemains218;
  assert.equal(g.raiseRemains218(NaN,0),null);
  g.raiseRemains218=()=>null;run(g,f.at+20);
  assert.equal(g.unitRemains218.count(),1);assert.ok(g.unitRemains218.remains()[0].age<f.at);assert.equal(state(g).risen,0);
  g.raiseRemains218=raise;run(g,1);assert.equal(g.unitRemains218.count(),0);assert.equal(state(g).risen,1);
});

test('dépouilles 218 : un corps froid ne se relève plus, la cité le ramasse pour la filière',()=>{
  let g=toAge(campaign(),C.CorpseChain217Rules.startAge);const id=firstId(g,false);g=atSerial(g,id);
  assert.equal(g.corpseChain217.open(),true);const pending=g.corpseChain217.pending(),zombies=g.zombies.length,notes=watch(g);
  kill(g,alive(g)[0]);run(g,R.maxSeconds-1);assert.equal(g.unitRemains218.count(),1);assert.equal(g.corpseChain217.pending(),pending);
  run(g,2);
  assert.equal(g.unitRemains218.count(),0);assert.equal(g.zombies.length,zombies);assert.equal(g.corpseChain217.pending(),pending+1,'un corps va quelque part');
  assert.equal(state(g).collected,id);assert.equal(notes.filter(t=>/relevé/.test(t)).length,0);
  assert.match(row(g,'Destination'),/rejoint les corps à brûler ou à ensevelir/);
});

test('dépouilles 218 : le Commandant emporte un corps frais avant qu’il ne se relève',()=>{
  let g=campaign();const id=firstId(g,true);g=atSerial(g,id);
  const u=alive(g)[0],notes=watch(g);kill(g,u);const body=g.unitRemains218.remains()[0],p=g.player;
  // Loin : rien n'est proposé.
  p.x=body.x+R.reach*3;p.y=body.y;g.interactionText='';g.unitRemains218.interact(.5);assert.equal(g.interactionText,'');assert.equal(g.unitRemains218.nearby(),null);
  p.x=body.x+R.reach-2;p.y=body.y;assert.equal(g.unitRemains218.nearby().id,id);
  // Une autre interaction garde la main.
  g.interactionText='Récolter du bois';g.input.keys.add('KeyE');g.unitRemains218.interact(10);assert.equal(g.unitRemains218.count(),1);assert.equal(g.interactionText,'Récolter du bois');
  g.input.keys.delete('KeyE');g.interactionText='';g.unitRemains218.interact(.5);assert.match(g.interactionText,/^ACTION \/ E : emporter la dépouille \(4 s\)/);
  // Touche relâchée : le geste repart de zéro.
  g.input.keys.add('KeyE');g.interactionText='';g.unitRemains218.interact(R.carrySeconds-1);assert.match(g.interactionText,/^Emporter la dépouille · 3 \/ 4 s$/);
  g.input.keys.delete('KeyE');g.interactionText='';g.unitRemains218.interact(.5);g.input.keys.add('KeyE');
  g.interactionText='';g.unitRemains218.interact(R.carrySeconds-1);assert.equal(g.unitRemains218.count(),1);
  g.interactionText='';g.unitRemains218.interact(1);assert.equal(g.unitRemains218.count(),0);g.input.keys.delete('KeyE');
  assert.equal(state(g).carried,1);assert.equal(notes.filter(t=>t.startsWith('Dépouille emportée')).length,1);
  const zombies=g.zombies.length;run(g,R.maxSeconds+10);assert.equal(g.zombies.length,zombies,'un corps emporté ne se relève pas');
  // Absent de la cité ou mort : aucun geste.
  kill(g,alive(g)[0]);const next=g.unitRemains218.remains()[0];p.x=next.x;p.y=next.y;assert.ok(g.unitRemains218.nearby());
  p.regionAbsent=true;assert.equal(g.unitRemains218.nearby(),null);p.regionAbsent=false;p.dead=true;assert.equal(g.unitRemains218.nearby(),null);p.dead=false;
  // Par le chemin du jeu : l'enveloppe de `updateInteraction` propose le geste.
  for(const b of g.world.buildings.values())if(!b.completed)b.dead=true;
  g.input.keys.delete('KeyE');g.updateInteraction(.1);
  if(!g.interactionText.startsWith('ACTION / E : emporter'))assert.ok(g.interactionText.length>0,'une autre interaction occupe la touche');
});

test('dépouilles 218 : sauvegarde et reprise gardent les corps, leur âge et leur sort',()=>{
  let g=campaign();const id=firstId(g,true);g=atSerial(g,id);
  kill(g,alive(g)[0]);const f=g.unitRemains218.fate(id);run(g,30);
  const saved=JSON.parse(JSON.stringify(g.serialize())),body=saved.expansions127.modules.unitRemains218.remains[0];
  assert.equal(body.id,id);assert.equal(body.age,30);assert.deepEqual(Object.keys(body),['id','x','y','kind','age']);
  const {g:h}=bootDocument134();h.startNew('standard',SEED);h.campaignIntro132?.skip?.();assert.equal(h.restoreSave(saved),true);calm(h);
  assert.deepEqual(state(h),saved.expansions127.modules.unitRemains218);assert.deepEqual(h.unitRemains218.fate(id),f,'le sort ne dépend pas du chargement');
  const zombies=h.zombies.length;run(h,f.at-30-1);assert.equal(h.zombies.length,zombies);run(h,2);assert.equal(h.zombies.length,zombies+1);
  // Le marcheur relevé est un infecté ordinaire de la sauvegarde.
  const again=JSON.parse(JSON.stringify(h.serialize()));assert.equal(h.restoreSave(again),true);
  assert.equal(h.zombies.length,zombies+1);assert.deepEqual(state(h),{...fresh(),serial:id+1,laid:id,collected:id-1,risen:1});
  // Une sauvegarde invalide est refusée sans toucher à l'état.
  const broken=JSON.parse(JSON.stringify(again));broken.expansions127.modules.unitRemains218.laid=-1;assert.throws(()=>h.restoreSave(broken),/Dépouilles 218/);assert.equal(state(h).risen,1);
});

test('dépouilles 218 : ancienne campagne inactive, écrite inactive, rien ne change pour elle',()=>{
  const g=old(campaign());
  assert.equal(g.unitRemains218.active(),false);assert.deepEqual(state(g),none(),'contrat 202 : la forme inactive est écrite');
  const notes=watch(g),zombies=g.zombies.length,u=alive(g)[0],lost=g.stats.unitsLost;kill(g,u);
  assert.equal(g.stats.unitsLost,lost+1);assert.equal(g.unitRemains218.count(),0);assert.equal(g.unitRemains218.lay(alive(g)[0]),null);
  run(g,R.maxSeconds+10);assert.equal(g.zombies.length,zombies);assert.deepEqual(state(g),none());
  assert.equal(notes.filter(t=>/corps reste|relevé/.test(t)).length,0);
  g.player.x=u.x;g.player.y=u.y;g.interactionText='';g.unitRemains218.interact(1);assert.equal(g.interactionText,'');
  const view=g.unitRemains218.overview();assert.match(view.summary,/a commencé avant cette règle/);assert.equal(view.rows.length,2);
  // Une campagne neuve créée ensuite repart active et vide.
  g.startNew('standard',SEED);g.campaignIntro132?.skip?.();assert.deepEqual(state(g),fresh());
});

test('dépouilles 218 : un départ, une unité absente ou un invité ne laissent pas de corps',()=>{
  const g=campaign(),units=alive(g);
  // Départ (eau, moral) : retrait sans mort.
  const before=units.length;if(g.cityWater215.departWorker('Un ouvrier quitte la cité.'))assert.equal(alive(g).length,before-1);
  assert.equal(g.unitRemains218.count(),0);
  const away=alive(g)[0];away.regionAbsent=true;kill(g,away);assert.equal(g.unitRemains218.count(),0,'mort hors de la cité');
  assert.equal(g.unitRemains218.lay({guest217:true,kind:'soldier',x:10,y:10}),null);
  assert.equal(g.unitRemains218.lay({kind:'walker',x:10,y:10}),null);assert.equal(g.unitRemains218.lay({kind:'worker',x:NaN,y:10}),null);
  assert.deepEqual(state(g),fresh());
});

test('dépouilles 218 : au-delà du plafond, le corps le plus ancien est ramassé',()=>{
  const g=campaign(),api=g.unitRemains218;
  for(let i=0;i<R.maxRemains+3;i++)assert.ok(api.lay({kind:'worker',x:1000+i,y:1000}));
  assert.equal(api.count(),R.maxRemains);assert.equal(api.remains()[0].id,4);
  assert.deepEqual({laid:state(g).laid,collected:state(g).collected},{laid:R.maxRemains+3,collected:3});
  assert.equal(g.restoreSave(JSON.parse(JSON.stringify(g.serialize()))),true);assert.equal(g.unitRemains218.count(),R.maxRemains);
});

test('dépouilles 218 : la soif et la fièvre des charniers passent par le même chemin',()=>{
  // Soif : troisième temps de la pénurie (src/city-water215.js).
  const WR=C.CityWater215Rules;let g=toAge(campaign(),WR.startAge);
  g=withModules(g,{cityWater215:{version:2,active:true,dry:WR.deathSeconds-.5,departs:Water.departSlots(WR.deathSeconds-.5),deaths:0,left:0,died:0}});
  const notes=watch(g);let before=alive(g).length;assert.ok(before>1);
  for(let i=0;i<8&&alive(g).length===before;i++)g.cityWater215.tick(.25);
  assert.equal(alive(g).length,before-1,'un mort de soif');assert.equal(g.unitRemains218.count(),1,'il laisse un corps');
  assert.ok(notes.some(t=>/faute d’eau/.test(t))&&notes.some(t=>t.startsWith('Un corps reste')));
  // Fièvre : troisième temps de la maladie (src/corpse-chain217.js), sans médicaments.
  const KS=C.CorpseChain217Rules.sickness;let h=toAge(campaign(),C.CorpseChain217Rules.startAge);
  h=withModules(h,{corpseChain217:{...Chain.initial(),active:true,pending:1e4,exposure:KS.deathSeconds-.5,sick:Chain.sickSlots(KS.deathSeconds-.5),deaths:0}});
  h.resources.medicine=0;before=alive(h).length;assert.ok(before>1);
  for(let i=0;i<40&&alive(h).length===before;i++)h.corpseChain217.tick(.25);
  assert.equal(alive(h).length,before-1,'un mort de fièvre');assert.equal(h.unitRemains218.count(),1,'il laisse un corps');
});

test('dépouilles 218 : dessin en lecture seule, tolérant à un contexte absent',()=>{
  const g=campaign();kill(g,alive(g)[0]);const before=JSON.stringify(state(g)),random=g.random.state;
  const calls=[],ctx=new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>{calls.push(k);},set:(t,k,v)=>{t[k]=v;return true;}});
  U.paint(ctx,g.unitRemains218.remains()[0],seedOf(g));
  assert.ok(calls.includes('save')&&calls.includes('restore')&&calls.includes('fillRect'));assert.equal(calls.filter(k=>k==='save').length,calls.filter(k=>k==='restore').length);
  // Par le rendu du jeu : le corps est peint au sol tant qu'il est là, plus après.
  const shirts=()=>{let n=0;const c=g.ctx,fill=c.fillRect;c.fillRect=function(...a){if(this.fillStyle==='#8a7440')n++;return fill&&fill.apply(this,a);};try{g.render();}finally{c.fillRect=fill;}return n;};
  const body=g.unitRemains218.remains()[0];g.player.x=g.camera.x=body.x;g.player.y=g.camera.y=body.y;
  assert.equal(shirts(),1);
  assert.equal(JSON.stringify(state(g)),before);assert.equal(g.random.state,random);
});

test('dépouilles 218 : le rendu ne peint plus un corps emporté',()=>{
  const g=campaign();kill(g,alive(g)[0]);const body=g.unitRemains218.remains()[0];g.player.x=g.camera.x=body.x;g.player.y=g.camera.y=body.y;
  const shirts=()=>{let n=0;const c=g.ctx,fill=c.fillRect;c.fillRect=function(...a){if(this.fillStyle==='#8a7440')n++;return fill&&fill.apply(this,a);};try{g.render();}finally{c.fillRect=fill;}return n;};
  assert.equal(shirts(),1);assert.equal(g.unitRemains218.carry(body.id),true);assert.equal(g.unitRemains218.carry(body.id),false);assert.equal(shirts(),0);
});

test('dépouilles 218 : un corps levé par un porteur quitte le sol sans passer par la filière ; une seule fois',()=>{
  const g=campaign(),core=g.core();g.unitRemains218.lay({kind:'worker',x:core.x,y:core.y+90});const [r]=g.unitRemains218.remains(),pending=g.corpseChain217.pending();
  assert.equal(g.unitRemains218.lift(r.id),true);assert.equal(g.unitRemains218.lift(r.id),false);assert.equal(g.unitRemains218.count(),0);
  assert.equal(state(g).carried,1);assert.equal(g.corpseChain217.pending(),pending);assert.doesNotThrow(()=>U.validate(state(g)));
});

// ---- K29 : unités tuées en hauteur.
// Cité d'âge 4 avec un rempart de 12 m achevé ; `posted` envoie une unité dessus par le trajet ordinaire.
function tall(){
  const g=toAge(campaign(),4),type='rampart12',def=g.world.definition?.(type)||C.BUILDINGS[type];for(const n of g.world.nodes)n.harvest(n.amount);for(const [k,n] of Object.entries(def.cost||{}))g.resources[k]=Math.max(g.resources[k],n+500);
  let b=null;for(let x=38;x<85&&!b;x+=2)for(let y=38;y<85&&!b;y+=2)if(g.world.placement(def,x,y,0).valid&&g.placeOne(type,x,y))b=g.world.atCell(x,y);
  assert.ok(b,'rempart posé');b.progress=1;b.health=b.maxHealth;g.refreshMetrics(true);g.player.x=g.core().x;g.player.y=g.core().y;return{g,id:b.id,type,top:C.VerticalCitadel175.bases[type].height};
}
function posted(g,site,ready,kind='worker'){
  const V=g.vertical175.population,u=g.createProtectedSurvivor(kind,g.core().x+90,g.core().y+15);assert.ok(u);assert.equal(V.assign(u.id,site,0).ok,true);
  for(let t=0;t<200&&!ready(V.pose(u).z);t+=.1){g.updateUnits(.1);g.vertical175.step(.1);g.elapsed+=.1;}assert.ok(ready(V.pose(u).z),'en hauteur');return u;
}
test('K29 hauteur : tuée à l’étage ou sur l’escalier, l’unité laisse un seul corps au pied de son support',()=>{
  const {g,id,top}=tall(),b=g.world.buildings.get(id),entry=g.vertical175.entrance(b),post=ready=>posted(g,id,ready);
  const near=r=>{assert.ok(Math.hypot(r.x-entry.x,r.y-entry.y)<=C.UnitRemains218Rules.footSearch*C.TILE+1e-6);assert.ok(g.friendlyPositionClear({id:-1,radius:10},r.x,r.y),'sol libre');assert.notEqual(g.world.atCell(Math.floor(r.x/32),Math.floor(r.y/32))?.id,id);};
  const seen=[];for(const step of [z=>z>=top,z=>z>1&&z<top-1]){
    const u=post(step),n=state(g).remains.length,at={x:u.x,y:u.y};kill(g,u);assert.equal(u.dead,true);assert.equal(g.vertical175.population.isAssigned(u.id),false);
    const s=state(g);assert.equal(s.remains.length,n+1,'un corps, un seul');near(s.remains.at(-1));assert.deepEqual({x:u.x,y:u.y},at,'l’unité n’est pas déplacée');kill(g,u);assert.equal(state(g).remains.length,n+1);seen.push(s.remains.at(-1).id);}
  assert.equal(new Set(seen).size,2);
  // Accès encombré : le point libre le plus proche, jamais dans l’obstacle.
  const real=g.friendlyPositionClear;const u=post(z=>z>=top);g.friendlyPositionClear=(e,x,y)=>Math.hypot(x-entry.x,y-entry.y)>40&&real.call(g,e,x,y);kill(g,u);const moved=state(g).remains.at(-1);g.friendlyPositionClear=real;assert.ok(Math.hypot(moved.x-entry.x,moved.y-entry.y)>40);near(moved);
  // Un porteur et le Commandant l’atteignent à pied.
  assert.ok(g.workerCanWorkAt({...g.player,id:-1,x:moved.x+20,y:moved.y},moved,R.reach)||g.workerCanWorkAt({...g.player,id:-1,x:moved.x-20,y:moved.y},moved,R.reach));
  // Sauvegarde et reprise : mêmes corps, même format, même sort ; rien de perdu ni doublé.
  const before=state(g);assert.equal(before.laid,3);assert.ok(before.remains.every(r=>Object.keys(r).join()==='id,x,y,kind,age'));assert.equal(g.restoreSave(JSON.parse(JSON.stringify(g.serialize()))),true);assert.deepEqual(state(g),before);
});
test('K29 hauteur : la chute mortelle ne double pas le corps, la réanimation suit la filière du sol, les anciennes campagnes ne changent pas',()=>{
  const make=()=>{const q=tall(),u=posted(q.g,q.id,z=>z>=q.top,'soldier');return{...q,u,b:q.g.world.buildings.get(q.id)};};
  // Support détruit : l’unité tombe et meurt de sa chute ; un corps, là où elle s’est écrasée.
  {const {g,u,b}=make();u.health=1;g.destroyBuilding(b);g.vertical175.population.reconcile();assert.equal(u.dead,true);const s=state(g);assert.equal(s.remains.length,1);assert.equal(s.laid,1);assert.deepEqual([s.remains[0].x,s.remains[0].y],[u.x,u.y]);}
  // Un corps voué à se relever le fait au sol, une fois, en marcheur ordinaire, même après une reprise en route.
  {const {g,u}=make(),id=firstId(g,true);withModules(g,{unitRemains218:{...fresh(),serial:id,laid:id-1,collected:id-1}});const v=g.units.find(q=>q.id===u.id);assert.ok(g.vertical175.population.pose(v).z>=12);kill(g,v);const r=state(g).remains[0];assert.equal(r.id,id);g.zombies.length=0;
    run(g,R.minSeconds/2);assert.equal(g.restoreSave(JSON.parse(JSON.stringify(g.serialize()))),true);run(g,R.maxSeconds+1);const up=walkers(g);assert.equal(up.length,1);assert.deepEqual([up[0].x,up[0].y],[r.x,r.y]);assert.equal(g.vertical175.enemyPose(up[0]).z,0);assert.equal(state(g).remains.length,0);assert.equal(state(g).risen,1);}
  {const {g,u}=make();old(g);const v=g.units.find(q=>q.id===u.id);assert.ok(g.vertical175.population.pose(v).z>=12);kill(g,v);assert.equal(v.dead,true);assert.equal(state(g).remains.length,0);}
});

// ---- K33 : dépouilles hors de la cité.
const RG=C.RegionRemains219Rules;
function outside(g){g.player.x=4058;g.player.y=2048;assert.ok(g.frontier.enter());for(let i=0;i<6;i++)g.update(.05);assert.ok(g.frontier.active());return g.frontier.position();}
const zone=g=>g.unitRemains218.region,idOf=(g,rises)=>{for(let id=2;id<500;id++)if(zone(g).fate(id).rises===rises)return id;throw Error('aucun numéro');};
const regionSerial=(g,serial)=>withModules(g,{unitRemains218:{...state(g),region:{version:1,serial,bodies:[],risen:0,brought:serial-1}}});
const hold=(g,seconds,dt=.05)=>{g.input.keys.add('KeyE');for(let t=0;t<seconds-1e-9;t+=dt)g.updatePlayer(dt);g.input.keys.delete('KeyE');g.updatePlayer(dt);};
const quiet=g=>{const F=g.frontier;g.frontier=Object.freeze({...F,damage:()=>false});return F;};

test('K33 région : règles gelées, clé facultative validée strictement, absente tant que rien n’est tombé dehors',()=>{
  assert.ok(Object.isFrozen(RG)&&Object.isFrozen(RG.ring));assert.ok(RG.maxBodies>RG.maxCar+1);
  const body={id:2,x:-1200.5,y:300,z:1,inside:'P0001',kind:'soldier',name:'Camille',place:'à Entrepôt',at:'ground',age:12,hp:0},area={version:1,serial:4,bodies:[body],risen:1,brought:1},ok=b=>({...fresh(),region:b});
  assert.deepEqual(U.validate(ok(area)),ok(area));assert.equal('region' in U.validate(fresh()),false);
  const one=patch=>({...area,bodies:[{...body,...patch}]}),arms={at:'arms',settled:true};
  assert.deepEqual(U.validate(ok(one(arms))).region.bodies[0].at,'arms');
  for(const raw of [null,[],{...area,version:2},{...area,extra:1},{...area,serial:1},{...area,brought:3},{...area,risen:4},{...area,bodies:'x'},one({id:4}),one({x:NaN}),one({z:.5}),one({inside:null}),one({kind:'walker'}),one({name:''}),one({name:'x'.repeat(49)}),one({place:3}),one({at:'poche'}),one({at:'arms'}),one({at:'car'}),
    one({age:R.maxSeconds+1}),one({hp:R.risenHealth+1}),one({hp:-1}),one({hp:5,settled:true}),one({settled:false}),one({extra:1}),{...area,serial:9,brought:0,bodies:[{...body,...arms},{...body,...arms,id:3}]},
    {...area,serial:99,brought:0,bodies:Array.from({length:RG.maxBodies+1},(_,i)=>({...body,id:i+1}))}])assert.throws(()=>U.validate(ok(raw)),/Dépouilles 218/,JSON.stringify(raw));
  assert.throws(()=>U.validate({...none(),region:area}),/Dépouilles 218/,'campagne sans la règle');
  const g=old(campaign());assert.equal(zone(g).lay({x:0,y:0,kind:'soldier'}),null);assert.deepEqual(state(g),none());
});

test('K33 région : corps au lieu réel, nommé, borné ; sort fixé par la graine et le numéro, sans tirage ; relire ne crée rien',()=>{
  const g=campaign(),p=outside(g),random=Math.random,stream=JSON.stringify(g.random),at=[p.x+5,p.y+2];Math.random=()=>{throw Error('tirage interdit');};
  let a,b;try{a=zone(g).lay({x:at[0],y:at[1],kind:'medic',name:'Samir Haddad'});b=zone(g).lay({x:at[0],y:at[1],kind:'soldier'});zone(g).tick(30);}finally{Math.random=random;}
  assert.equal(JSON.stringify(g.random),stream);assert.ok(Math.hypot(a.x-at[0],a.y-at[1])<8);assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=.8,'jamais deux corps au même point');assert.ok(b.name&&b.name!==a.name&&a.place);
  const kept=zone(g).bodies(),fates=kept.map(q=>zone(g).fate(q.id));assert.equal(g.restoreSave(JSON.parse(JSON.stringify(g.serialize()))),true);
  assert.deepEqual(zone(g).bodies(),kept);assert.deepEqual(kept.map(q=>zone(g).fate(q.id)),fates);
  for(let i=0;i<RG.maxBodies+5;i++)zone(g).lay({x:at[0],y:at[1],kind:'soldier'});const list=zone(g).bodies();
  assert.equal(list.length,RG.maxBodies);assert.equal(list[0].id,8,'le plus ancien est oublié');assert.equal(new Set(list.map(q=>q.name)).size,list.length);assert.equal(U.validate(state(g)).region.serial,RG.maxBodies+8);
  assert.match(row(g,'Bilan hors de la cité'),/^31 morts · 0 relevé · 0 ramené$/);
});

test('K33 région : une part se relève à l’échéance, en marcheur ordinaire que l’on combat ; l’autre reste à ramener',()=>{
  const g=campaign();regionSerial(g,idOf(g,true));const p=outside(g),a=zone(g).lay({x:p.x+6,y:p.y,kind:'soldier'}),f=zone(g).fate(a.id);assert.equal(f.rises,true);
  zone(g).tick(f.at-1);assert.deepEqual(zone(g).contacts(),[]);zone(g).tick(1.5);const [e]=zone(g).contacts();
  assert.equal(e.hp,S.health);assert.equal(e.id,'fallen:r'+a.id);assert.ok(g.succession133.contacts().some(q=>q.id===e.id),'lu par le tir, la mêlée et la fouille');
  assert.ok(zone(g).depthEntries({...g.frontier.overview(),x:e.x,y:e.y},null).some(q=>q.id===e.id),'peint debout');
  const real=quiet(g),far=Math.hypot(e.x-p.x,e.y-p.y);for(let i=0;i<20;i++)zone(g).step(.1);const near=zone(g).contacts()[0];assert.ok(Math.hypot(near.x-p.x,near.y-p.y)<far,'il marche vers le Commandant');g.frontier=real;
  const kills=g.stats.kills;assert.equal(g.succession133.hit(near.x,near.y,S.health-5,0,null,e.id),true);assert.equal(zone(g).contacts()[0].hp,5);
  assert.equal(g.restoreSave(JSON.parse(JSON.stringify(g.serialize()))),true);assert.equal(zone(g).contacts()[0].hp,5,'blessures gardées');
  assert.equal(g.succession133.hit(near.x,near.y,9,0,null,e.id),true);assert.deepEqual(zone(g).bodies(),[]);assert.equal(g.stats.kills,kills+1);
  // Un corps froid n'est pas ramassé tout seul hors de la cité.
  regionSerial(g,idOf(g,false));zone(g).lay({x:p.x+6,y:p.y,kind:'soldier'});zone(g).tick(R.maxSeconds*3);assert.equal(zone(g).bodies()[0].age,R.maxSeconds);assert.deepEqual(zone(g).contacts(),[]);
});

test('K33 région : porter à pied jusqu’à D-17 remet le corps à la filière, une seule fois',()=>{
  const g=campaign();regionSerial(g,idOf(g,true));const p=outside(g),taken=[];g.corpseChain217=Object.freeze({...g.corpseChain217,receive:n=>{taken.push(n);return n;}});
  const a=zone(g).lay({x:p.x,y:p.y,kind:'medic',name:'Samir Haddad'});g.updatePlayer(.05);assert.match(g.interactionText,/prendre le corps de Samir Haddad \(4 s\) avant qu’il ne se relève/);
  hold(g,R.carrySeconds-1);assert.equal(zone(g).carrying(),false,'relâcher remet à zéro');hold(g,R.carrySeconds+3);assert.equal(zone(g).carrying(),true,'la touche encore tenue ne repose pas le corps');
  assert.equal(zone(g).movementFactor(),RG.speed);assert.equal(g.frontier.board(),false);zone(g).tick(R.maxSeconds);assert.deepEqual(zone(g).contacts(),[],'emporté, il ne se relève pas');
  assert.equal(g.restoreSave(JSON.parse(JSON.stringify(g.serialize()))),true);assert.equal(zone(g).carrying(),true);
  // Posé puis repris : même corps.
  hold(g,RG.dropSeconds+.2);assert.equal(zone(g).carrying(),false);assert.equal(zone(g).bodies()[0].id,a.id);hold(g,R.carrySeconds+.2);assert.equal(zone(g).carrying(),true);
  // Rentrer en marchant : le passage de la porte suffit.
  const x0=g.frontier.position().x;g.input.keys.add('KeyA');for(let i=0;i<400&&g.frontier.active();i++)g.updatePlayer(.05);g.input.keys.clear();assert.equal(g.frontier.active(),false,'revenu depuis '+x0);assert.deepEqual(taken,[]);zone(g).tick(.25);assert.deepEqual(taken,[1]);assert.deepEqual(zone(g).bodies(),[]);zone(g).tick(.25);assert.deepEqual(taken,[1]);
  assert.equal(state(g).region.brought,a.id);assert.equal(g.unitRemains218.count(),0);
});

test('K33 région : le Commandant tué laisse sur place le corps qu’il portait ; le véhicule le ramène, ou le perd avec lui',()=>{
  const g=campaign(),p=outside(g),taken=[];g.corpseChain217=Object.freeze({...g.corpseChain217,receive:n=>{taken.push(n);return n;}});
  zone(g).lay({x:p.x,y:p.y,kind:'soldier'});hold(g,R.carrySeconds+.2);assert.equal(zone(g).carrying(),true);
  assert.equal(zone(g).dropOnDeath({domain:'region',x:p.x,y:p.y,z:0,inside:null}),true);assert.equal(zone(g).bodies()[0].at,'ground');assert.equal(zone(g).dropOnDeath({domain:'region',x:p.x,y:p.y,z:0,inside:null}),false);
  // Véhicule garé à côté : chargement, puis retour ou perte.
  hold(g,R.carrySeconds+.2);const real=g.frontier,E=g.expeditions,car={id:1,x:p.x,y:p.y+2,a:0,driving:false},v={id:1,health:200,fuel:5,cargo:C.makeBag()};let away=car;
  g.frontier=Object.freeze({...real,vehiclePresent:()=>true,position:()=>({...real.position(),car:away})});g.expeditions=Object.freeze({...E,car:()=>v});
  g.updatePlayer(.05);assert.match(g.interactionText,/charger au véhicule/);hold(g,RG.loadSeconds+.2);assert.equal(zone(g).bodies()[0].at,'car');
  car.x+=30;zone(g).tick(.25);assert.equal(zone(g).bodies()[0].x,car.x,'il suit le véhicule');const loaded=JSON.parse(JSON.stringify(state(g)));
  v.health=0;zone(g).tick(.25);assert.equal(zone(g).bodies()[0].at,'ground');assert.ok(Math.hypot(zone(g).bodies()[0].x-car.x,zone(g).bodies()[0].y-car.y)<9);assert.deepEqual(taken,[]);
  g.expansions.get('unitRemains218').restore(loaded);v.health=200;away=null;zone(g).tick(.25);assert.deepEqual(taken,[1]);assert.deepEqual(zone(g).bodies(),[]);
  g.frontier=real;g.expeditions=E;
  // Chemin de mort réel : le corps porté reste en région, sans être livré à la cité.
  zone(g).lay({x:p.x,y:p.y,kind:'soldier'});hold(g,R.carrySeconds+.2);assert.equal(zone(g).carrying(),true);g.player.invulnerable=0;assert.equal(g.frontier.damage(1e4),true);
  assert.equal(g.frontier.active(),false);assert.equal(zone(g).bodies()[0].at,'ground');for(let i=0;i<4;i++)zone(g).tick(.25);assert.deepEqual(taken,[1]);assert.equal(zone(g).bodies().length,1);
});

test('K40 région : un seul fardeau à la fois, refusé dans les deux sens et dit au joueur',()=>{
  const g=campaign(),p=outside(g);g.expansions.get('campaign')&&assert.ok(g.campaignPack);
  zone(g).lay({x:p.x,y:p.y,kind:'medic',name:'Samir Haddad'});
  // Dos déjà chargé : le corps reste au sol, la touche reste à la fouille ordinaire, et la raison s'affiche.
  for(const [name,key] of [['essentials','carrying'],['campaignPack','carrying'],['explorationPack','carrying'],['husbandry191','carryingProducts']]){
    const real=g[name];g[name]=Object.freeze({...real,[key]:()=>true});
    assert.equal(zone(g).claims(),false,name);g.updatePlayer(.05);assert.match(g.interactionText,/^Dos chargé : .*Samir Haddad/,name);g[name]=real;
  }
  hold(g,R.carrySeconds+.2);assert.equal(zone(g).carrying(),true);
  // Corps dans les bras : aucun autre chargement ne se prend.
  for(const f of ['essential-ops','campaign-pack','exploration-pack','husbandry191','vertical-network179'])
    assert.match(fs.readFileSync(path.join(__dirname,'..','src',f+'.js'),'utf8'),/unitRemains218\?\.region\?\.carrying\(\)/,f);
});

test('K40 région : ni tir, ni coup, ni recharge en portant un corps ; posé, l’arme revient',()=>{
  const g=campaign(),p=outside(g),said=[];zone(g).lay({x:p.x,y:p.y,kind:'soldier'});hold(g,R.carrySeconds+.2);assert.equal(zone(g).carrying(),true);
  const notify=g.notify;g.notify=(t,...a)=>{said.push(t);return notify.call(g,t,...a);};
  const ammo=()=>JSON.stringify([g.player.magazine,g.stats.shots]),before=ammo();g.player.meleeCooldown=g.player.shootCooldown=0;
  g.input.mouseDown=true;for(let i=0;i<20;i++)g.updatePlayer(.05);g.input.mouseDown=false;assert.equal(ammo(),before);
  assert.equal(said.filter(t=>/posez-le/.test(t)).length,1,'dit une seule fois, gâchette tenue');
  g.input.pressed.add('Space');g.handlePressed();g.input.pressed.clear();assert.equal(g.player.meleeCooldown,0);
  g.player.magazine[g.player.weapon]=1;g.startReload();assert.equal(g.player.reload,0);
  hold(g,RG.dropSeconds+.2);assert.equal(zone(g).carrying(),false);g.player.shootCooldown=0;const shots=g.stats.shots;g.frontier.shoot();assert.equal(g.stats.shots,shots+1);
});

test('K40 région : les corps au sol se lisent sur l’atlas et la minicarte, pas ceux qu’on porte ni ceux qui marchent',()=>{
  const g=campaign();regionSerial(g,idOf(g,true));const p=outside(g),calls=[],c=new Proxy({},{get:(_,k)=>k==='measureText'?t=>({width:t.length*7}):(...a)=>{calls.push([k,...a]);},set:()=>true});
  const cam={width:800,height:600,scale:2,screen:(x,y)=>({x:400+(x-p.x)*2,y:300+(y-p.y)*2})},texts=()=>{calls.length=0;zone(g).drawAtlas(c,cam);return calls.filter(q=>q[0]==='fillText').map(q=>q[1]);};
  const before=JSON.stringify(state(g));assert.deepEqual(texts(),[]);assert.equal(JSON.stringify(state(g)),before);
  const a=zone(g).lay({x:p.x+40,y:p.y,kind:'soldier',name:'Lina Perrin'});assert.deepEqual(texts(),['Corps · Lina Perrin']);
  zone(g).lay({x:p.x+41,y:p.y,kind:'soldier'});assert.deepEqual(texts(),['2 corps'],'regroupés à petite échelle');
  const m=g.mctx,mini=g.minimap;g.mctx=c;g.minimap={width:180,height:180};calls.length=0;zone(g).drawMinimap();assert.equal(calls.filter(q=>q[0]==='stroke').length,2);g.mctx=m;g.minimap=mini;
  // Relevé, il n'est plus où on l'a laissé : le repère s'efface.
  zone(g).tick(zone(g).fate(a.id).at);const up=zone(g).bodies().filter(b=>b.hp>0).length;assert.ok(up>=1);assert.equal(texts().length,2-up?1:0);
});
