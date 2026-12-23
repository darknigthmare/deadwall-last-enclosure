'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),D=require('../src/city-laws219.js'),U=require('../src/unit-remains218.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.CityLaws219Rules,L=C.CityLaws217Rules,RAID=C.Factions217Rules.raid,copy=v=>JSON.parse(JSON.stringify(v));
const near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-6,(m||'')+' : '+a+' ≠ '+b);
const calm=g=>{g.phase='calm';g.phaseTime=1e6;return g;};
function campaign(){const {g}=bootDocument134();g.startNew('standard','17117');g.campaignIntro132?.skip?.();return calm(g);}
function edit(g,change){const data=copy(g.serialize());change(data,data.expansions127.modules);assert.equal(g.restoreSave(data),true);g.refreshMetrics(true);return calm(g);}
function city(age=11){const g=edit(campaign(),d=>{const a=Math.min(age,C.CITY_TIERS.length-1);d.urban.peakScore=Math.max(d.urban.peakScore,C.CITY_TIERS[a].requiredScore);d.urban.progression151={version:1,age:a};});g.resources.food=g.resources.ammo=300;return g;}
const step=(g,s,dt=.25)=>{for(let t=0;t<s-1e-9;t+=dt)g.economyTick(dt);};
const law=(g,id)=>{assert.deepEqual(g.cityLaws219.change(id),{ok:true},id+' : '+g.cityLaws219.quote(id).reason);step(g,L.delaySeconds);};
const enact=(g,id)=>{law(g,id);assert.equal(g.cityLaws219.inForce(id),true);};
const state=g=>g.cityLaws219.snapshot();
const watch=g=>{const notes=[],n=g.notify.bind(g);g.notify=(t,k)=>{notes.push(String(t));return n(t,k);};return notes;};
// Première place libre en tournant autour du dépôt, à partir de l'angle voulu.
const add=(g,kind='worker',dx=40,dy=70)=>{const c=g.core(),a=Math.atan2(dy,dx),d=Math.hypot(dx,dy);for(let i=0;i<60;i++){const r=d+Math.floor(i/12)*25,t=a+i*Math.PI/6,u=g.createProtectedSurvivor(kind,c.x+Math.cos(t)*r,c.y+Math.sin(t)*r);if(u)return u;}assert.fail('place libre');};
const zombie=(g,x,y)=>g.raiseRemains218(x,y);
const bite=(g,u,n=5)=>{g.zombieStrike219={kind:'walker'};try{g.damageUnit(u,n);}finally{g.zombieStrike219=null;}};
// Fin de vague ordinaire : le directeur du moteur fait venir un réfugié après une vague paire.
const morning=g=>{g.phase='aftermath';g.phaseTime=0;if(g.wave%2)g.wave++;g.updateDirector(.01);calm(g);};
const room=g=>{const c=g.core(),B=c.constructor;for(let i=0;i<12;i++){const b=new B(g.nextId++,'house',c.gx+10+(i%4)*4,c.gy+10+Math.floor(i/4)*4,0,1);b.health=b.def.health;g.world.add(b);}g.refreshMetrics(true);assert.ok(g.housing>g.population+10);};

test('lois 219 : règles gelées, textes validés, état strict',()=>{
  const frozen=o=>{assert.ok(Object.isFrozen(o));for(const v of Object.values(o))if(v&&typeof v==='object')frozen(v);};frozen(R);
  assert.equal(Object.hasOwn(R.faces,'provisoire'),false,'textes validés');assert.equal(Object.keys(R.faces).length,6);
  assert.ok(R.conscription.damage/R.conscription.cooldown<C.SQUAD_RULES.damage/C.SQUAD_RULES.fireCooldown,'un ouvrier armé vaut moins qu’un fusilier');
  assert.ok(R.quarantine.seconds>R.arrivals.seconds,'le mordu meurt pendant l’isolement, pas après');
  assert.equal(R.justice.objectors.length,Object.keys(C.WorldEvolution.RULES.companions).length);
  assert.deepEqual(D.validate(undefined),D.initial());assert.equal(D.validate(undefined).active,false);
  const law=(on,wait=0,shown=false)=>({on,wait,shown}),ok={...D.fresh(),bitten:[{id:4,left:12.5}],held:[{id:4,why:'quarantine',left:30,x:10,y:20}],outside:3,refusal:5,feud:true,objector:'samir'};
  ok.laws={...ok.laws,justice:law(true,0,true),quarantine:law(true,8)};
  assert.deepEqual(D.validate(ok),ok);assert.equal(D.engaged(ok),1);
  for(const bad of [null,[],{},{...ok,version:3},{...ok,extra:1},{...ok,active:false},{...ok,outside:-1},{...ok,outside:1.5},{...ok,refusal:1e4},{...ok,feud:false},{...ok,objector:'luc'},{...ok,objector:'toString'},
    {...ok,laws:{...ok.laws,justice:law(false)}},{...ok,laws:{...ok.laws,expulsion:law(false,0,true)}},{...ok,laws:{...ok.laws,expulsion:law(false,61)}},{...ok,laws:{...ok.laws,autre:law(false)}},
    {...ok,bitten:[{id:4,left:1},{id:4,left:1}]},{...ok,bitten:[{id:0,left:1}]},{...ok,bitten:[{id:1,left:NaN}]},{...ok,held:[{...ok.held[0],why:'fete'}]},{...ok,held:[{...ok.held[0],left:999}]},{...ok,toll:{...ok.toll,armed:-1}}])
    assert.throws(()=>D.validate(bad),/219 invalides/,JSON.stringify(bad));
});

test('lois 219 : module inscrit partout, campagne neuve active, ancienne inactive et intacte',()=>{
  const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),ui=read('src/expansion-ui.js'),html=read('index.html');
  assert.ok(read('src/expansion-kit.js').includes("'cityLaws219'")&&read('sw.js').includes('"src/city-laws219.js"'));
  assert.ok(html.indexOf('src/city-laws217.js')<html.indexOf('src/city-laws219.js')&&html.indexOf('src/unit-remains218.js')<html.indexOf('src/city-laws219.js'));
  assert.equal(ui.split("'cityLaws219'").length-1,3);assert.match(ui,/cityLaws219:'Lois dures'/);
  const g=campaign();assert.deepEqual(state(g),D.fresh());assert.equal(g.cityLaws219.open(),false);assert.deepEqual(g.cityLaws219.actions(),[]);
  assert.match(g.cityLaws219.change('conscription').reason,/viendront/);
  const old=edit(city(),(d,m)=>{delete m.cityLaws219;});
  assert.deepEqual(state(old),D.initial());assert.deepEqual(old.cityLaws219.actions(),[]);assert.equal(old.cityLaws219.change('closedGates').ok,false);
  const u=add(old);bite(old,u);old.phase='assault';step(old,2);
  assert.equal(old.cityLaws219.steer(u,.1),false);assert.equal(old.cityLaws219.halted(),false);assert.deepEqual(state(old),D.initial(),'rien ne s’écrit');
});

test('lois 219 : plafond commun avec les lois 217, délai, gel pendant l’assaut, reprise',()=>{
  const g=city(7);assert.equal(g.cityLaws217.cap(),1);
  assert.deepEqual(g.cityLaws217.change('halfRations'),{ok:true});assert.match(g.cityLaws219.change('quarantine').reason,/tient que 1 loi/);
  const h=city(8);assert.deepEqual(h.cityLaws219.change('quarantine'),{ok:true});assert.deepEqual(h.cityLaws219.change('deathWatch'),{ok:true});
  assert.match(h.cityLaws217.change('halfRations').reason,/tient que 2 lois/,'217 compte aussi les lois 219');
  assert.match(h.cityLaws217.overview().rows[0].value,/^2 \/ 2/);assert.match(h.cityLaws219.overview().rows[0].value,/^2 \/ 2/);
  h.phase='warning';step(h,90);assert.equal(h.cityLaws219.inForce('quarantine'),false);assert.match(h.cityLaws219.quote('conscription').reason,/alerte/);
  calm(h);step(h,30);const saved=state(h);near(saved.laws.quarantine.wait,30);edit(h,()=>{});assert.deepEqual(state(h),saved);
  step(h,30);assert.equal(h.cityLaws219.inForce('quarantine'),true);
  assert.deepEqual(h.cityLaws219.actions().map(a=>a.id).slice(0,2),['enact-conscription','repeal-quarantine']);
  for(const a of h.cityLaws219.actions())assert.match(a.description,/Effet : .*Prix : /);
});

test('conscription : ouvriers au feu, production arrêtée, morts comptés, rien hors assaut',()=>{
  const g=city(),c=g.core(),B=c.constructor;enact(g,'conscription');
  const farm=new B(g.nextId++,'farm',c.gx+8,c.gy,0,1);farm.health=farm.def.health;g.world.add(farm);g.refreshMetrics(true);
  const u=g.units.find(u=>u.kind==='worker')||add(g);assert.equal(g.cityLaws219.halted(),false);assert.equal(g.cityLaws219.steer(u,.1),false);
  const made=()=>{g.resources.food=100;const f=g.population*L.foodPerPersonSecond;g.economyTick(1);return g.resources.food-100+f;};
  assert.ok(made()>0,'la ferme produit au calme');
  g.phase='assault';near(made(),0,'plus rien pendant l’assaut');
  const z=zombie(g,u.x+150,u.y);g.rebuildBuckets();u.fireCooldown=0;const ammo=g.resources.ammo,shots=g.projectiles.length;
  assert.equal(g.cityLaws219.steer(u,.1),true);assert.equal(g.resources.ammo,ammo-1);assert.equal(g.projectiles.length,shots+1);assert.equal(g.projectiles.at(-1).damage,R.conscription.damage);
  g.resources.ammo=0;assert.equal(g.cityLaws219.steer(u,.1),false,'sans munitions, il fuit comme avant');g.resources.ammo=50;
  g.workerOrder='retreat';assert.equal(g.cityLaws219.steer(u,.1),false,'le repli général prime');g.workerOrder='auto';
  bite(g,u,1e4);assert.equal(state(g).toll.armed,1);assert.match(g.cityLaws219.overview().rows.find(r=>r.label==='Conscription').value,/Déjà payé : 1 ouvrier armé tué/);
  z.dead=true;calm(g);assert.equal(g.cityLaws219.halted(),false);assert.ok(made()>0);
});

test('mordu : étiquette au seul coup d’un infecté, effacée par la guérison',()=>{
  const g=city(),u=add(g);g.damageUnit(u,5);assert.equal(g.cityLaws219.bitten(u.id),false,'soif, chute ou fièvre ne mordent pas');
  bite(g,u);assert.equal(g.cityLaws219.bitten(u.id),true);bite(g,u);assert.equal(state(g).bitten.length,1);
  step(g,300);assert.equal(u.dead,false,'aucune contagion');u.health=u.maxHealth;step(g,.25);assert.equal(g.cityLaws219.bitten(u.id),false);
});

// Réfugié mordu : on avance les numéros d'unité jusqu'à un tirage voulu.
function refugee(g,bitten){for(let i=0;i<40;i++){const before=new Set(g.units.map(u=>u.id));morning(g);const u=g.units.find(u=>!before.has(u.id));assert.ok(u,'un réfugié entre');if(g.cityLaws219.bitten(u.id)===bitten)return u;u.dead=true;g.units=g.units.filter(v=>v!==u);step(g,.25);g.refreshMetrics(true);}throw Error('aucun tirage');}

test('arrivants : un mordu mal soigné meurt dans les murs, un mordu guéri vit ; rien avant l’âge des lois',()=>{
  const g=city();room(g);const u=refugee(g,true);near(u.health,u.maxHealth*R.arrivals.health);
  const laid=g.unitRemains218.snapshot().laid;step(g,R.arrivals.seconds+.5);assert.equal(u.dead,true);assert.equal(g.unitRemains218.snapshot().laid,laid+1);assert.equal(g.unitRemains218.count(),1,'son corps peut se relever');
  const v=refugee(g,true);v.health=v.maxHealth;step(g,R.arrivals.seconds+1);assert.equal(v.dead,false);
  const young=campaign();room(young);for(let i=0;i<6;i++)morning(young);assert.deepEqual(state(young).bitten,[]);
});

test('quarantaine : arrivant isolé, logement vide en plus, mort à l’écart sans se relever',()=>{
  const g=city();room(g);const housing=g.housing;enact(g,'quarantine');
  const u=refugee(g,true);assert.equal(g.cityLaws219.held(u.id),'quarantine');assert.equal(g.housing,housing-R.quarantine.emptyBeds);
  assert.equal(g.cityLaws219.steer(u,.1),true,'il attend');const count=g.unitRemains218.count();
  step(g,R.arrivals.seconds+.5);assert.equal(u.dead,true);assert.equal(g.unitRemains218.count(),count,'aucun corps à risque');g.refreshMetrics(true);assert.equal(g.housing,housing);
  const v=refugee(g,false);step(g,R.quarantine.seconds+.5);assert.equal(g.cityLaws219.held(v.id),null);assert.equal(v.dead,false);assert.equal(g.cityLaws219.steer(v,.1),false);
  assert.equal(g.recruit('worker'),true);assert.equal(g.cityLaws219.held(g.units.at(-1).id),'quarantine','une recrue attend aussi');
  law(g,'quarantine');assert.equal(state(g).held.length,0);assert.equal(g.housing,housing);
});

test('portes closes : personne n’entre, les refoulés grossissent la horde en nombre seulement',()=>{
  const g=city();room(g);enact(g,'closedGates');const people=g.units.length,notes=watch(g);
  assert.equal(g.canRecruit('worker'),false);assert.equal(g.recruit('worker'),false);assert.match(notes.at(-1),/Portes closes/);
  morning(g);assert.equal(g.units.length,people);const n=g.cityLaws219.outside();assert.ok(n>=R.closedGates.min&&n<=R.closedGates.max);assert.equal(state(g).toll.refused,n);
  g.activeCrisis={id:'injury',wave:g.wave,status:'pending',remaining:40,targetId:0,choice:null};g.resources.medicine=50;
  assert.equal(g.canResolveCrisis('A'),false);assert.equal(g.resolveCrisis('B'),true);assert.equal(g.cityLaws219.outside(),n+1);
  edit(g,()=>{});assert.equal(g.cityLaws219.outside(),n+1,'sauvegardé');
  g.phase='warning';g.random.state=7;const bare=C.wavePlan(g.wave,g.difficulty,g.signature,g.balance217.curve());g.prepareWave();
  assert.equal(g.wavePlan.total,bare.total+n+1);assert.equal(Object.values(g.wavePlan.composition).reduce((a,b)=>a+b,0),g.wavePlan.total);assert.equal(g.cityLaws219.outside(),0);
  assert.doesNotThrow(()=>globalThis.DeadwallSave.validate(copy(g.serialize())));
  g.wavePlan=null;g.prepareWave();assert.equal(g.wavePlan.total,bare.total,'une seule fois');
  calm(g);law(g,'closedGates');assert.equal(g.canRecruit('worker'),true);assert.equal(state(g).toll.refused,n+1,'le coût reste');
});

test('expulsion : mordus chassés après l’assaut, moral payé, corps sortis, refus des secouristes',()=>{
  const g=city();enact(g,'expulsion');add(g,'worker',-60,70);add(g,'worker',-90,70);const medic=add(g,'medic',90,70),u=add(g),sain=add(g,'soldier',0,90);
  g.phase='assault';bite(g,u);step(g,1);assert.equal(u.dead,false,'pas pendant l’assaut');
  g.phase='aftermath';g.morale=80;const lost=g.stats.unitsLost;g.economyTick(.25);
  assert.equal(u.dead,true);assert.equal(sain.dead,false);assert.equal(state(g).toll.expelled,1);near(g.morale,80+.02-R.expulsion.morale);assert.equal(g.stats.unitsLost,lost,'parti, pas mort dans les murs');
  g.damageUnit(sain,1e4);assert.equal(g.unitRemains218.count(),1);step(g,.25);assert.equal(g.unitRemains218.count(),0,'corps sorti');
  // Refus : même tirage pour une même vague ; on cherche une vague où il tombe.
  calm(g);let refused=false;
  for(let i=0;i<30&&!refused;i++){g.wave++;const w=add(g);bite(g,w);g.units=g.units.filter(v=>!v.dead);step(g,.25);assert.equal(w.dead,true);refused=state(g).refusal>0;}
  assert.ok(refused);assert.equal(g.cityLaws219.steer(medic,.1),true,'le secouriste ne soigne plus');step(g,R.expulsion.refusalSeconds+1);assert.equal(g.cityLaws219.steer(medic,.1),false);
});

test('expulsion : le dernier ouvrier n’est jamais chassé',()=>{
  const g=city();enact(g,'expulsion');const w=g.units.filter(u=>u.kind==='worker');for(const u of w.slice(1))u.dead=true;g.units=g.units.filter(u=>!u.dead);
  bite(g,w[0]);step(g,5);assert.equal(w[0].dead,false);assert.equal(state(g).toll.expelled,0);
});

test('garde des morts : le corps veillé ne se relève pas, des habitants restent auprès',()=>{
  const g=city();for(let i=0;i<4;i++)add(g,'worker',-120+i*30,80);enact(g,'deathWatch');
  const start=Array.from({length:500},(_,i)=>i+1).find(id=>U.fate(g.world.seed,id).rises);
  edit(g,(d,m)=>{m.unitRemains218={...U.fresh(),serial:start,laid:start-1,collected:start-1};});
  const u=add(g,'soldier',0,90),notes=watch(g);g.damageUnit(u,1e4);g.units=g.units.filter(v=>!v.dead);step(g,.25);
  assert.ok(!notes.some(t=>/une partie des morts se relève/.test(t)),'pas d’alerte pour un corps veillé');
  assert.deepEqual(g.unitRemains218.remains().map(r=>r.settled),[true]);const crew=g.units.filter(v=>g.cityLaws219.held(v.id)==='deathWatch');
  assert.equal(crew.length,R.deathWatch.watchers);assert.ok(crew.every(v=>v.kind==='worker'));
  const saved=copy(g.serialize().expansions127.modules);edit(g,()=>{});assert.deepEqual(copy(g.serialize().expansions127.modules.unitRemains218),saved.unitRemains218,'corps réglé sauvegardé');
  const zombies=g.zombies.length;step(g,C.UnitRemains218Rules.maxSeconds+1);assert.equal(g.zombies.length,zombies,'il devait se relever');assert.equal(g.unitRemains218.count(),0);assert.equal(state(g).held.length,0);assert.equal(state(g).toll.watched,1);
});

test('dépouilles : settle() ne change rien par défaut',()=>{
  const g=city();const r=g.unitRemains218.lay({kind:'worker',x:g.core().x,y:g.core().y+90});
  assert.deepEqual(Object.keys(g.unitRemains218.remains()[0]),['id','x','y','kind','age']);assert.equal(g.unitRemains218.settle(999),false);
  assert.equal(g.unitRemains218.settle(r.id,true),true);assert.equal(g.unitRemains218.count(),0);assert.equal(g.unitRemains218.snapshot().collected,1);
});

test('justice : un barrage sur deux prévenu, Rouleurs hostiles pour de bon, compagnon qui s’y oppose',()=>{
  const g=city();for(let i=0;i<5;i++)add(g,'worker',-120+i*30,100);g.refreshMetrics(true);
  assert.match(g.cityLaws219.change('justice').reason,/Aucun Rouleur/);
  // Un fourgon chargé revient ; le compteur est à un retour du barrage `rank`.
  const van=(rank)=>{edit(g,(d,m)=>{Object.assign(m.factions217,{returns:rank*RAID.period-1,spotted:true,exposed:false});m.factions217.affairs.rouleurs={code:'spotted',amount:0,wave:1};const c=g.core();d.expeditions.vehicle={id:d.nextId++,x:c.x+140,y:c.y+140,health:300,fuel:10,angle:0,driving:false,cargo:C.makeBag()};d.expeditions.stats.built=1;});
    const v=g.expeditions.car(),c=g.core();v.cargo={...C.makeBag(),fuel:40,scrap:40};v.y=c.y;v.x=c.x+RAID.awayDistance+50;g.economyTick(.25);v.x=c.x+RAID.ambushDistance-10;g.economyTick(.25);return C.bagTotal(v.cargo);};
  edit(g,(d,m)=>{Object.assign(m.factions217,{returns:1,spotted:true,rep:{rouleurs:1,relais:0}});m.factions217.affairs.rouleurs={code:'spotted',amount:0,wave:1};});
  g.population=30;assert.equal(g.worldEvolution.assignCompanion('samir'),true);const notes=watch(g);
  enact(g,'justice');step(g,.25);
  assert.equal(g.cityLaws219.objector(),'samir');assert.deepEqual(g.worldEvolution.snapshot().companions,[]);g.population=30;assert.equal(g.worldEvolution.assignCompanion('samir'),false);assert.ok(notes.some(t=>/Samir rend son brassard/.test(t)));
  assert.equal(g.factions217.snapshot().rep.rouleurs,C.Factions217Rules.factions.rouleurs.min);assert.match(g.factions217.tributeQuote().reason,/ne traitent plus/);
  assert.equal(van(1),80,'barrage prévenu, coffre entier');assert.equal(g.factions217.snapshot().affairs.rouleurs.code,'executed');assert.equal(g.cityLaws219.outside(),R.justice.executed);
  assert.ok(van(2)<80,'le suivant passe');assert.equal(g.cityLaws219.outside(),R.justice.executed);
  law(g,'justice');assert.equal(g.cityLaws219.objector(),null);assert.equal(g.cityLaws219.feud(),true);step(g,1);assert.equal(g.factions217.snapshot().rep.rouleurs,C.Factions217Rules.factions.rouleurs.min,'abroger ne rend pas la paix');
  g.population=30;assert.equal(g.worldEvolution.assignCompanion('samir'),true);
});

// --- Troisième tranche : extinction des feux, travail forcé des ralliés. ---
const build=(g,type,dx,dy)=>{const c=g.core(),b=new c.constructor(g.nextId++,type,c.gx+dx,c.gy+dy,0,1);b.health=b.def.health;assert.notEqual(g.world.add(b),false,type);return b;};
// Quatre fusiliers de la Garde entrent par le chemin ordinaire du ralliement.
function guards(g){room(g);const last=g.nextId;assert.equal(g.factions217.welcome('soldier',4),true);g.cityLaws219.enroll('garde',last);return g.units.filter(u=>u.id>=last);}

test('lois 219, suite : règles gelées, textes provisoires, état v2 strict, campagne v1 gardée telle quelle',()=>{
  assert.equal(R.drafts.provisoire,true);assert.deepEqual(Object.keys(R.drafts),['provisoire','lightsOut','forcedLabour']);
  assert.ok(R.forcedLabour.flight+R.forcedLabour.sabotage<1&&R.lightsOut.share<1&&R.lightsOut.sight<1);
  const f=D.fresh(),ok={...f,rallied:[{id:9,from:'garde',kind:'soldier'}],stirred:4};assert.deepEqual(D.validate(ok),ok);
  for(const bad of [{...ok,stirred:-1},{...ok,rallied:null},{...ok,rallied:[ok.rallied[0],ok.rallied[0]]},{...ok,rallied:[{id:9,from:'luc',kind:'soldier'}]},{...ok,rallied:[{id:9,from:'garde',kind:'medic'}]},{...ok,active:false}])assert.throws(()=>D.validate(bad),/219 invalides/,JSON.stringify(bad));
  const v1=active=>{const o=copy(active?D.fresh():D.initial());o.version=1;for(const id of ['lightsOut','forcedLabour'])delete o.laws[id];for(const k of ['fled','sabotaged'])delete o.toll[k];delete o.rallied;delete o.stirred;return o;};
  assert.deepEqual(D.validate(v1(true)),v1(true));assert.deepEqual(D.validate(v1(false)),D.initial());assert.throws(()=>D.validate({...v1(true),rallied:[]}),/invalides/);
  const g=edit(city(),(d,m)=>{m.cityLaws219=v1(true);});
  assert.equal(g.cityLaws219.actions().length,6);assert.match(g.cityLaws219.change('lightsOut').reason,/avant cette loi/);g.cityLaws219.overview();
  guards(g);step(g,2);assert.deepEqual(state(g),v1(true));enact(g,'deathWatch');
});

test('extinction : signature propre réduite, fermée si la courbe est plafonnée, chiffres de la fiche exacts',()=>{
  const g=city();g.refreshMetrics(true);const engine=g.cityScore+g.population*2+g.world.buildings.size*.35+2*[...g.world.buildings.values()].reduce((n,b)=>n+(b.def.powerUse||0),0),before=g.signature;
  const told=g.cityLaws219.forecast();near(told.signature,engine*R.lightsOut.share);enact(g,'lightsOut');near(g.signature,before-engine*R.lightsOut.share);near(g.cityLaws219.dimmed(),told.signature);
  const now=g.cityLaws219.forecast();assert.equal(now.without,told.without);assert.equal(now.with,told.with);assert.ok(now.with<=now.without);
  assert.equal(now.with,globalThis.DeadwallSiegeReadout.hordeEffect(C,g).actual,'même chiffre que la lecture de siège');
  const row=g.cityLaws219.overview().rows.find(r=>r.label==='Extinction des feux').value;assert.match(row,new RegExp('prochaine vague '+now.with+' infectés au lieu de '+now.without));assert.match(row,/toute production arrêtée/);
  const same=JSON.stringify(g.serialize().expansions127.modules.cityLaws219);g.cityLaws219.overview();g.cityLaws219.actions();assert.equal(JSON.stringify(g.serialize().expansions127.modules.cityLaws219),same);
  edit(g,()=>{});near(g.cityLaws219.dimmed(),told.signature,'reprise');law(g,'lightsOut');near(g.signature,before);
  const old=edit(city(),(d,m)=>{delete m.balance217;});assert.equal(old.balance217.curveName(),'legacy');assert.match(old.cityLaws219.change('lightsOut').reason,/plafonnée/);
});

test('extinction : écart d’effectif aux trois âges, jamais gratuit ni décisif',()=>{
  const curve=globalThis.DeadwallBalance217.attraction,total=(w,s)=>C.wavePlan(w,C.DIFFICULTIES.standard,s,x=>curve(x)).total;
  for(const [wave,signature] of [[15,650],[22,1600],[30,2600]]){const a=total(wave,signature),b=total(wave,signature*(1-R.lightsOut.share));assert.ok(b<a*.96&&b>a*.88,wave+' : '+a+' → '+b);}
});

test('extinction : de l’alerte à la fin de l’assaut, lampes et ateliers coupés, tireurs plus courts ; tout revient au calme',()=>{
  const g=city(),lamp=build(g,'streetlight',9,0),mill=build(g,'lumber',9,6),flat=build(g,'apartment',-12,0),clinic=build(g,'clinic',-12,8),turret=build(g,'turret',0,10),house=build(g,'house',6,-10);
  build(g,'generator',12,12);build(g,'generator',16,12);build(g,'generator',20,12);g.resources.fuel=100;
  enact(g,'lightsOut');g.refreshMetrics(true);
  const lit=b=>g.nightwatch.sources(false).some(l=>l.id===b.id),all=[lamp,flat,clinic,turret,house];
  assert.ok(all.every(lit),'au calme, rien ne change');assert.ok(mill.powered&&!g.cityLaws219.halted());
  g.wave=5;g.phase='assault';g.refreshMetrics(true);
  assert.deepEqual(all.map(lit),[false,false,true,true,false]);assert.ok(lit(g.core()));
  assert.deepEqual([lamp,mill,flat,clinic,turret].map(b=>b.powered),[false,false,false,true,true]);assert.equal(g.cityLaws219.halted(),true);
  const wood=g.resources.wood;step(g,5);assert.equal(g.resources.wood,wood,'production arrêtée');
  const range=turret.def.range,z=zombie(g,turret.x,turret.y+range*.9);g.rebuildBuckets();const see=()=>g.fireTarget217(turret.x,turret.y,range,turret.x,turret.y-3);
  assert.equal(see(),null,'hors du repérage réduit');assert.equal(g.fireTarget217(g.player.x,g.player.y,5000)?.id,z.id,'le Commandant garde sa visée');
  z.y=turret.y+range*.7;g.rebuildBuckets();assert.equal(see()?.id,z.id);z.dead=true;
  g.phase='aftermath';g.refreshMetrics(true);assert.ok(lit(lamp)&&mill.powered&&!g.cityLaws219.halted());
});

test('extinction : la vague tirée compte la signature réduite, et l’accord des Éteints lit la loi',()=>{
  const g=city();edit(g,(d,m)=>{const F=globalThis.DeadwallFactions219;m.factions219={...m.factions219,drawn:['relais','colonne','preau','eteints'],factions:Object.fromEntries(['colonne','preau','eteints'].map(id=>[id,F.blank(id)]))};m.factions219.factions.eteints.met=true;});
  build(g,'streetlight',9,0);const lamps=()=>g.factions219.overview().rows.find(r=>/Éteints/.test(r.label)&&/^Affaires/.test(r.label)).value;
  assert.match(lamps(),/allumés la nuit : 1 /);enact(g,'lightsOut');assert.match(lamps(),/allumés la nuit : 0 /);
  g.phase='warning';g.random.state=7;const s=g.signature;g.prepareWave();
  assert.ok(g.wavePlan.total<=C.wavePlan(g.wave,g.difficulty,s+g.cityLaws219.dimmed(),g.balance217.curve()).total);assert.match(g.cityLaws219.quote('lightsOut').reason,/alerte/);
});

test('travail forcé : ralliés seulement, désarmés, plus rapides, rendus à l’abrogation, sauvegardés',()=>{
  const g=city();assert.match(g.cityLaws219.change('forcedLabour').reason,/Personne à contraindre/);
  const mine=add(g,'soldier',0,90),crew=guards(g),notes=watch(g);crew[0].health=crew[0].maxHealth/2;g.morale=80;
  enact(g,'forcedLabour');step(g,.5);
  assert.ok(crew.every(u=>u.kind==='worker'&&u.maxHealth===C.SURVIVORS.worker.health&&u.squad===null));near(crew[0].health,crew[0].maxHealth/2);assert.equal(mine.kind,'soldier');
  assert.equal(g.cityLaws219.pace(crew[0]),R.forcedLabour.pace);assert.equal(g.cityLaws219.pace(g.units.find(u=>u.kind==='worker'&&!crew.includes(u))),1);
  g.resources.food=300;g.morale=80;step(g,10);near(g.morale,80+10*(.08-R.forcedLabour.morale));assert.ok(notes.some(t=>/ses gants/.test(t)));
  const saved=state(g);edit(g,()=>{});assert.deepEqual(state(g),saved);assert.doesNotThrow(()=>globalThis.DeadwallSave.validate(copy(g.serialize())));
  law(g,'forcedLabour');step(g,.5);const back=saved.rallied.map(r=>g.units.find(u=>u.id===r.id));assert.ok(back.every(u=>u.kind==='soldier'&&u.maxHealth===C.SURVIVORS.soldier.health&&Number.isInteger(u.squad)));
  assert.doesNotThrow(()=>globalThis.DeadwallSave.validate(copy(g.serialize())));
});

test('travail forcé : un acte au plus par matin, fuites et sabotages comptés, jamais le dernier ouvrier',()=>{
  const g=city(),crew=guards(g);build(g,'lumber',9,-12);enact(g,'forcedLabour');step(g,.5);
  g.resources.food=300;let alive=crew.length;
  for(let i=0;i<40&&g.cityLaws219.snapshot().rallied.length;i++){g.wave++;const t=state(g).toll;step(g,.5);const n=state(g).toll,acts=n.fled-t.fled+n.sabotaged-t.sabotaged;assert.ok(acts<=1);for(const b of g.world.buildings.values())b.health=b.maxHealth;}
  const t=state(g).toll;assert.equal(t.fled,alive);assert.ok(t.sabotaged>0);assert.ok(g.units.some(u=>u.kind==='worker'&&!u.dead));
  assert.match(g.cityLaws219.overview().rows.find(r=>r.label==='Travail forcé des ralliés').value,/ici personne.*Déjà payé : 4 fuites/);
});

test('travail forcé : les voisins libres rompent, la confiance ne revient ni sous la loi ni à l’abrogation',()=>{
  const g=city();edit(g,(d,m)=>{const F=globalThis.DeadwallFactions219,ids=['relais','rouleurs','preau','garde','eteints'],trades=ids.filter(id=>!['relais','rouleurs'].includes(id));
    m.factions219={...m.factions219,drawn:C.Factions219Rules.pool.filter(id=>ids.includes(id)),factions:Object.fromEntries(trades.map(id=>[id,F.blank(id)]))};
    Object.assign(m.factions219.factions.preau,{met:true,rep:2,entente:3,asked:true,kept:1,visit:1});Object.assign(m.factions219.factions.eteints,{met:true,rep:2,entente:3,pact:true,mark:50,checked:d.wave});Object.assign(m.factions219.factions.garde,{met:true,rep:2,rallied:true});
    Object.assign(m.factions217,{returns:1,spotted:true,entente:1,rep:{rouleurs:2,relais:3}});m.factions217.affairs.rouleurs={code:'spotted',amount:0,wave:1};});
  guards(g);enact(g,'forcedLabour');step(g,.5);
  const f=()=>g.factions219.snapshot().factions,F=()=>g.factions217.snapshot();
  assert.deepEqual([f().preau.rep,f().preau.asked,f().eteints.rep,f().eteints.pact,f().garde.rep],[0,false,-1,false,2],'les ralliés ne sont plus des voisins');
  assert.deepEqual(F().rep,{rouleurs:-1,relais:-1});assert.equal(F().entente,null);
  law(g,'forcedLabour');step(g,1);assert.deepEqual(F().rep,{rouleurs:-1,relais:-1});assert.equal(f().eteints.rep,-1);
});

test('travail forcé : un ralliement réel inscrit ses membres, l’accueil des enfants jamais',()=>{
  const g=city();room(g);edit(g,(d,m)=>{Object.assign(m.factions217,{returns:1,spotted:true,entente:1,rep:{rouleurs:2,relais:0},rally:{stage:'asked',wave:d.wave},kept:d.wave});m.factions217.affairs.rouleurs={code:'spotted',amount:0,wave:1};});g.resources.food=300;
  const run=g.factions217.actions().find(a=>/rally/.test(a.id));assert.deepEqual(run.run(),{ok:true},run.reason);
  assert.deepEqual(state(g).rallied.map(r=>r.from+' '+r.kind),Array(C.Factions217Rules.rally.members).fill('rouleurs soldier'));
  assert.ok(!fs.readFileSync(path.join(__dirname,'../src/faction-preau219.js'),'utf8').includes('enroll'));
});
