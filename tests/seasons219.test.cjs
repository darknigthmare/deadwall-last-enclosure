'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),S=require('../src/seasons219.js'),N=require('../src/nightwatch.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.Seasons219Rules,D=globalThis.DeadwallDayworks,root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const T=b=>globalThis.DeadwallTactics.footprint(b),near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-9,(m||'')+' : '+a+' ≠ '+b);
const WINTER=R.assaults*3+1,AUTUMN=R.assaults*2+1,SUMMER=R.assaults+1;

const frozen=o=>Object.isFrozen(o)&&Object.values(o).every(v=>!v||typeof v!=='object'||frozen(v));
test('saisons : règles gelées et bornées, quatre saisons de six assauts dans l’ordre, en boucle',()=>{
  assert.ok(frozen(R));assert.equal(R.assaults,6);
  assert.deepEqual(R.seasons.map(s=>s.id),['spring','summer','autumn','winter']);
  for(const s of R.seasons)for(const v of Object.values(s.factors))assert.ok(v>=R.range[0]&&v<=R.range[1]);
  for(let w=1;w<=60;w++){const q=S.at(w);assert.equal(q.season,R.seasons[Math.floor((w-1)/6)%4]);assert.equal(q.left,6-(w-1)%6);assert.equal(S.season(w),q.season);}
  assert.equal(S.season(18).id,'autumn');assert.equal(S.season(19).id,'winter');assert.equal(S.season(25).id,'spring');
  for(const bad of [0,-1,1.5,NaN,'3',undefined])assert.throws(()=>S.at(bad));
  assert.equal(S.factorOf(R.seasons[3],'open'),0);assert.equal(S.factorOf(R.seasons[0],'inconnu'),1);assert.equal(S.factorOf(null,'rain'),1);
});

test('assauts de jour : un par saison, jamais deux de suite, jamais une nuit noire, déterministes par graine',()=>{
  const slots=new Set();
  for(const seed of [0,1,42,17117,84329,967313470,1947648717,4294967295]){
    const days=[];for(let w=1;w<=240;w++)if(S.dayWave(seed,w)){days.push(w);slots.add((w-1)%6);assert.equal(N.scheduled(w),false);assert.equal(S.dayWave(seed,w),true);}
    assert.equal(days.length,40);assert.ok(days.every((w,i)=>i===0||w-days[i-1]>1));
  }
  assert.equal(slots.size,R.dayAssault.slots.length,'toutes les places servent');
});

test('saisons : état validé strictement, absent = inactif',()=>{
  const ok={version:1,active:true,dayWave:9};
  assert.deepEqual(S.validate(undefined),{version:1,active:false,dayWave:0});assert.deepEqual(S.validate(ok),ok);assert.deepEqual(S.validate(ok,{wave:9}),ok);
  for(const bad of [null,[],{},{...ok,version:2},{...ok,active:1},{...ok,dayWave:-1},{...ok,dayWave:1.5},{...ok,extra:1},{version:1,active:true},{version:1,active:false,dayWave:3}])assert.throws(()=>S.validate(bad),/Saisons 219/);
  assert.throws(()=>S.validate(ok,{wave:8}));
});

test('horloge : l’assaut de jour reste au soleil, sans changer l’horloge ordinaire',()=>{
  assert.equal(D.clock('calm',210,210,0,true),.27);
  const line=[D.clock('calm',210,210,0,true),D.clock('calm',0,210,0,true),D.clock('warning',0,0,0,true),D.clock('assault',0,0,0,true),D.clock('assault',0,0,1,true),D.clock('aftermath',0,0,0,true)];
  assert.ok(line.every((v,i)=>i===0||v>line[i-1])&&line.at(-1)<.7,'heure croissante, avant le soir');
  assert.equal(D.clock('warning',0,0),.74);assert.equal(D.clock('assault',0,0,0),.83);
});

function campaign(){const {g}=bootDocument134();g.startNew('standard','17117');g.campaignIntro132?.skip?.();return g;}
function build(g,type,dx,dy){const core=g.core(),B=core.constructor,b=new B(g.nextId++,type,T(core).x+dx,T(core).y+dy,0,1);b.health=b.def.health;g.world.add(b);g.refreshMetrics(true);return b;}
const toAge=(g,age)=>{const data=g.serialize();data.urban.peakScore=Math.max(data.urban.peakScore,C.CITY_TIERS[age].requiredScore);data.urban.progression151={version:1,age};assert.equal(g.restoreSave(data),true);g.refreshMetrics(true);assert.equal(g.tier.id,age);};
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
// Fin de la vague `wave-1` : le jour suivant s'ouvre par le moteur.
const dawn=(g,wave)=>{g.wave=wave-1;g.phase='aftermath';g.phaseTime=0;g.updateDirector(.1);assert.equal(g.wave,wave);assert.equal(g.phase,'calm');};
const dusk=g=>{g.phaseTime=0;g.updateDirector(.1);assert.equal(g.phase,'warning');};
const dayOf=(seed,from)=>{let w=from;while(!S.dayWave(seed,w))w++;return w;};

test('campagne neuve : printemps, annonces, sauvegarde et reprise ; ancienne campagne neutre',()=>{
  const g=campaign(),s=g.seasons219,notes=watch(g);
  assert.equal(s.active(),true);assert.equal(s.current().id,'spring');assert.equal(s.nightsLeft(),6);assert.equal(s.riverFrozen(),false);
  dawn(g,4);assert.ok(!notes.some(t=>/avant l’été/.test(t)));
  dawn(g,5);assert.ok(notes.some(t=>t.startsWith('Encore deux nuits avant l’été.')));
  dawn(g,6);assert.ok(notes.some(t=>t.startsWith('Encore une nuit avant l’été.')));
  dawn(g,7);assert.ok(notes.some(t=>t.startsWith('Été — ')));assert.equal(s.current().id,'summer');
  dawn(g,WINTER-2);assert.ok(notes.some(t=>/^Encore deux nuits avant l’hiver\. Mettez des vivres/.test(t)));
  dawn(g,WINTER);assert.equal(s.riverFrozen(),true);
  const saved=g.serialize();assert.deepEqual(saved.expansions127.modules.seasons219,s.snapshot());
  const count=notes.length;assert.equal(g.restoreSave(saved),true);assert.equal(s.current().id,'winter');assert.equal(notes.slice(count).filter(t=>/Hiver|avant/.test(t)).length,0,'une reprise ne rejoue aucune annonce');
  // Lecture seule.
  const state=()=>JSON.stringify({...g.serialize(),timestamp:0}),before=state();assert.match(s.overview().summary,/^Hiver/);assert.deepEqual(s.actions(),[]);assert.equal(state(),before);
  // Ancienne campagne.
  const old=g.serialize();delete old.expansions127.modules.seasons219;assert.equal(g.restoreSave(old),true);
  assert.equal(s.active(),false);assert.equal(s.current(),null);assert.equal(s.nightsLeft(),null);assert.equal(s.warningFactor(),1);assert.equal(s.riverFrozen(),false);
  for(const k of new Set(R.seasons.flatMap(q=>Object.keys(q.factors))))assert.equal(s.factor(k),1);
  assert.equal(s.yieldFactor({type:'farm'},'food'),1);const plan=C.wavePlan(19);assert.equal(s.wavePlan(plan),plan);
  assert.equal(g.serialize().expansions127.modules.seasons219.active,false,'forme inactive écrite');
});

test('hiver : les fermes s’arrêtent, les serres tiennent à demi, la cuisine et le reste continuent',()=>{
  const g=campaign(),farm=build(g,'farm',12,0),kitchen={type:'fieldKitchen'};
  const gain=()=>{g.resources.food=100;const eaten=g.population*.0065;g.economyTick(1);return g.resources.food-100+eaten;};
  g.wave=AUTUMN;const autumn=gain();assert.ok(autumn>.3,'la ferme produit en automne : '+autumn);
  g.wave=WINTER;near(gain(),0,'arrêt en hiver');
  assert.equal(g.seasons219.yieldFactor({type:'dayGreenhouse'},'food'),.5);assert.equal(g.seasons219.yieldFactor(kitchen,'food'),1);assert.equal(g.seasons219.yieldFactor(farm,'stone'),1);
  // Une culture arrêtée ne boit pas (src/city-water219.js).
  build(g,'fireCistern',-14,0);toAge(g,4);
  g.wave=AUTUMN;assert.ok(g.cityWater219.needs().crops>0);g.wave=WINTER;assert.equal(g.cityWater219.needs().crops,0);
});

test('eau : la saison règle les puits, les besoins, la pluie des citernes et les douves',()=>{
  const g=campaign();
  g.wave=SUMMER;assert.deepEqual(g.cityWater219.factors(),{source:.6,need:1.5});g.wave=1;assert.deepEqual(g.cityWater219.factors(),{source:1,need:1});
  build(g,'fireCistern',-14,0);
  const rain=wave=>{g.wave=wave;const data=g.serialize();for(const t of data.siege.tanks)t.water=0;data.weather=1;data.resources.fuel=0;data.weatherTarget=1;g.restoreSave(data);g.phaseTime=99;g.update(.05);return g.siege.cityReserve215().water;};
  const spring=rain(1),summer=rain(SUMMER);assert.ok(spring>0);assert.ok(Math.abs(spring/summer-2)<.01,spring+' / '+summer);
});

test('douves : au printemps, la crue réduit l’eau tirée des citernes ; l’été la renchérit',()=>{
  const g=campaign();build(g,'fireCistern',-14,0);const M=C.Earthworks217Rules.moat,x=T(g.core()).x+14,y=T(g.core()).y+2,data=g.serialize();
  data.siege.tanks.forEach(t=>{t.water=100;});data.expansions127.modules.earthworks217={version:2,active:true,earth:0,ditches:[{x,y,dug:C.Earthworks217Rules.digSeconds,fill:0,wet:false,back:null}],banks:[]};
  assert.equal(g.restoreSave(data),true);g.player.x=x*C.TILE+16;g.player.y=(y+1)*C.TILE+16;
  for(const [wave,k]of [[1,.25],[SUMMER,1.5],[AUTUMN,1]]){g.wave=wave;const q=g.earthworks217.floodQuote();assert.equal(q.ok,true,q.reason);near(q.water,M.fillWater*k);}
});

test('incendies : le foyer gagne plus vite en été, sans changer la règle ordinaire',()=>{
  const F=globalThis.DeadwallSiege,heat=fireFactor=>{const e=new F.Engine(F.create());const b={id:7,type:'warehouse',def:{health:500,size:[3,3]},completed:true,health:500,maxHealth:500,x:0,y:0,w:3,h:3};assert.equal(e.ignite(b,'blast'),true);
    e.step(.25,{buildings:[b],resources:{fuel:0},running:true,...(fireFactor===undefined?{}:{fireFactor})});return[e.state.fires[0].heat-F.RULES.initialHeat,e.state.fires[0].spread];};
  const plain=heat(),summer=heat(1.5);assert.deepEqual(heat(1),plain);near(summer[0],plain[0]*1.5);near(summer[1],plain[1]*1.5);
});

test('corps : le froid conserve la charge des murs et ralentit la maladie',()=>{
  const g=campaign(),wall=build(g,'woodWall',14,4),decay=wave=>{g.wave=wave;wall.corpseLoad=20;g.updateBuildings(1);return 20-wall.corpseLoad;};
  const autumn=decay(AUTUMN);assert.ok(autumn>0);near(decay(WINTER),autumn/2);near(decay(SUMMER),autumn*1.5);
});

test('véhicules : la voirie achevée met au sec, la boue pèse hors des routes',()=>{
  const g=campaign(),s=g.seasons219;
  g.wave=AUTUMN;assert.equal(s.ground(true),1);assert.equal(s.ground(false),.7);
  g.wave=1;assert.equal(s.ground(true),.9);assert.equal(s.ground(false),.85);
});

test('préavis d’automne raccourci ; assauts d’hiver plus longs, calme allongé',()=>{
  const g=campaign();
  dawn(g,SUMMER);dusk(g);const full=g.phaseTime;
  dawn(g,AUTUMN);dusk(g);near(g.phaseTime,full*.7);
  dawn(g,WINTER);const calm=g.phaseTime;near(calm,D.dayDuration(WINTER,g.difficulty.calmTime,82)*1.15);dusk(g);
  near(g.phaseTime,full);
  const plan=C.wavePlan(WINTER);near(g.seasons219.wavePlan(plan).spawnInterval,plan.spawnInterval*1.25);assert.equal(g.seasons219.wavePlan(plan).total,plan.total,'même effectif');
  const fresh=campaign();dawn(fresh,WINTER);dusk(fresh);const interval=fresh.wavePlan.spawnInterval;assert.equal(fresh.restoreSave(fresh.serialize()),true);near(fresh.wavePlan.spawnInterval,interval,'plan d’hiver repris');
});

test('assaut de jour : seulement dès la Forteresse, moins nombreux, annoncé, repris après sauvegarde',()=>{
  const g=campaign(),seed=g.world.seed,wave=dayOf(seed,AUTUMN);
  dawn(g,wave);assert.equal(g.seasons219.dayAssault(),false,'avant la Forteresse : la nuit');dusk(g);assert.equal(g.dayClock,.74);const night=g.wavePlan.total;
  toAge(g,3);const notes=watch(g);dawn(g,wave);assert.equal(g.seasons219.dayAssault(),true);
  assert.equal(g.seasons219.warningFactor(),1,'pas de brouillard en plein jour');
  dusk(g);assert.ok(notes.some(t=>t.startsWith('Assaut de jour')));assert.ok(g.daylight()>.7,'plein jour');
  const kinds=Object.values(g.wavePlan.composition).reduce((a,b)=>a+b,0);assert.equal(kinds,g.wavePlan.total);
  const expected=C.wavePlan(wave,g.difficulty,g.signature,g.balance217.curve()).total;assert.equal(g.wavePlan.total,Math.floor(expected*.8));assert.ok(g.wavePlan.total<night*1.2);
  g.phaseTime=0;g.updateDirector(.1);assert.equal(g.phase,'assault');assert.ok(g.dayClock<.65);
  assert.equal(g.restoreSave(g.serialize()),true);assert.equal(g.seasons219.dayAssault(),true);assert.ok(g.dayClock<.65);assert.equal(g.nightwatch.isBlackout(),false);
  dawn(g,wave+1);assert.equal(g.seasons219.dayAssault(),false);assert.equal(g.seasons219.snapshot().dayWave,0);
});

test('saisons : aucun tirage, aucune ressource, aucune horloge',()=>{
  const g=campaign(),random=g.random.state,bag=JSON.stringify(g.resources),elapsed=g.elapsed;
  for(let w=1;w<30;w++){g.wave=w;g.seasons219.current();g.seasons219.overview();g.seasons219.wavePlan(C.wavePlan(w));}
  assert.equal(g.random.state,random);assert.equal(JSON.stringify(g.resources),bag);assert.equal(g.elapsed,elapsed);
  assert.doesNotMatch(read('src/seasons219.js'),/Math\.random|Date\.now|setTimeout|setInterval|g\.random/);
});

test('ciel : la teinte de saison ne change que la couleur de la lumière',()=>{
  const A=require('../src/atmosphere219.js'),base={seed:7,elapsed:100,dayClock:.5},plain=A.sample(base),winter=A.sample({...base,season:'winter'});
  assert.ok(winter.direct[2]/winter.direct[0]>plain.direct[2]/plain.direct[0]);
  assert.deepEqual({...winter,direct:0,ambient:0},{...plain,direct:0,ambient:0});assert.deepEqual(A.sample({...base,season:'inconnue'}),plain);
});

test('saisons : enregistrées partout, fiche de RÉGION après la météo et l’eau',()=>{
  const kit=read('src/expansion-kit.js'),ui=read('src/expansion-ui.js'),html=read('index.html');
  assert.ok(kit.indexOf("'seasons219'")>0&&kit.indexOf("'seasons219'")<kit.indexOf("'openworld217','balance217','breach217']"));
  assert.ok(read('sw.js').includes('"src/seasons219.js"'));assert.ok(html.indexOf('src/seasons219.js')>html.indexOf('src/corpse-heaps217.js'));
  const region=/id:'world',name:'RÉGION',ids:\[([^\]]*)\]/.exec(ui)[1];
  assert.ok(region.startsWith("'weather193','water214'")&&region.indexOf("'seasons219'")>region.indexOf("'water214'"));
});
