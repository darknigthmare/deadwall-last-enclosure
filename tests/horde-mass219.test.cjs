'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),M=require('../src/horde-mass219.js'),Horizon=require('../src/horde-horizon217.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.HordeMass219Rules,LIMIT=C.PERFORMANCE_LIMITS.zombies,TILE=C.TILE,root=path.join(__dirname,'..'),copy=v=>JSON.parse(JSON.stringify(v));
const module219=d=>d.expansions127.modules.hordeMass219;
const queue=g=>g.spawnQueue.length+C.spawnCount(g.pendingSpawns);
const massed=g=>g.hordeMass219.massed();
let booted=null;
function campaign(open217){const g=booted||(booted=bootDocument134().g);g.startNew('standard','17117','classic','classic',true,undefined,open217);g.campaignIntro132?.skip?.();g.player.invulnerable=100;return g;}
// Vague de `n` contacts lancée par le moteur, sur les fronts donnés.
function assault(g,n=2400,{fronts=['north'],composition={walker:n-300,runner:200,armored:100},wave=40}={}){
  g.wave=wave;g.phase='warning';g.prepareWave();g.fronts=fronts.slice();
  g.wavePlan={...g.wavePlan,total:n,fronts:fronts.length,composition:C.normalizeSpawnCounts(composition),spawnInterval:.02};
  g.phaseTime=.001;g.updateDirector(.01);assert.equal(g.phase,'assault');g.kills0=g.stats.kills;return g;
}
const run=(g,seconds,dt=.05)=>{for(let t=0;t<seconds&&g.phase==='assault';t+=dt)g.updateDirector(dt);g.rebuildBuckets();};
const total=g=>queue(g)+g.zombies.filter(z=>!z.dead).length+g.stats.kills-g.kills0;
// Campagne au plafond, une masse de l'effectif demandé au moins.
function crowded(g,n=2400,options){assault(g,n,options);while(massed(g)<Math.min(400,n-LIMIT-1))run(g,1);return g;}
const mass=g=>g.hordeMass219.masses()[0];
function wall(g,type,x,y){const core=g.core(),b=new core.constructor(g.nextId++,type,Math.floor(x/TILE),Math.floor(y/TILE),0,1);b.health=b.maxHealth;g.world.add(b);return b;}

test('masses 219 : règles gelées, module branché, état validé strictement',()=>{
  assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.surge));assert.equal(R.surge.over,LIMIT,'l’effectif ne monte que là où le plafond comprimait');
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
  assert.ok(html.includes('src/horde-mass219.js')&&sw.includes('src/horde-mass219.js'));assert.ok(html.indexOf('src/horde-horizon217.js')<html.indexOf('src/horde-mass219.js'));
  assert.deepEqual(M.validate(undefined),{version:1,active:false,serial:0,spill:0,beat:0,masses:[]});
  const m={front:'north',count:5,at:200,body:{kind:'walker',health:40}},good={...M.fresh(),serial:3,masses:[m]},full={phase:'assault',spawnQueue:['walker'],pendingSpawns:{walker:4}};
  assert.deepEqual(M.validate(good,full),good);assert.notEqual(M.validate(good).masses[0].body,m.body);
  for(const patch of [{version:2},{active:1},{active:false},{extra:1},{serial:-1},{spill:9},{beat:-1},{beat:2},{masses:null},{masses:[m,m]},...[{front:'up'},{count:0},{count:1.5},{at:0},{at:NaN},{plus:1},{body:null},{body:{kind:'boss',health:1}},{body:{kind:'walker',health:0}},{body:{kind:'walker',health:1,x:1}}].map(p=>({masses:[{...m,...p}]}))])
    assert.throws(()=>M.validate({...good,...patch}),/Masses 219/,JSON.stringify(patch));
  assert.throws(()=>M.validate({...good,masses:[{...m,count:6}]},full),/Masses 219/,'jamais plus que la file');
  assert.throws(()=>M.validate(good,{...full,phase:'calm'}),/Masses 219/);
  for(const raw of [null,[],{},'219'])assert.throws(()=>M.validate(raw),/Masses 219/);
});

test('masses 219 : emprise bornée par la voie et par le bord, côté par côté',()=>{
  const lane={center:2048,width:R.width*TILE};
  for(const front of M.SIDES)for(const count of [1,40,3000,1e6]){
    const b=M.boxOf({front,count,at:900},4096,lane),flat=front==='north'||front==='south';
    assert.ok(b.left>=0&&b.top>=0&&b.left+b.w<=4096&&b.top+b.h<=4096,front+count);assert.ok((flat?b.w:b.h)<=lane.width&&(flat?b.h:b.w)<=900);
    assert.equal(front==='north'?b.top+b.h:front==='south'?4096-b.top:front==='west'?b.left+b.w:4096-b.left,900);
  }
});

test('masses 219 : rien avant le plafond ; au plafond, la file s’assemble puis se déverse, effectif conservé jusqu’au bout',()=>{
  const g=assault(campaign(),2000);run(g,10);assert.equal(massed(g),0);assert.ok(g.zombies.length<LIMIT);assert.equal(total(g),2000);
  while(g.zombies.length<LIMIT)run(g,1);run(g,12);
  assert.equal(g.zombies.length,LIMIT);assert.ok(massed(g)>300);assert.ok(massed(g)<=queue(g));assert.equal(total(g),2000);
  const before=mass(g).y;run(g,3);assert.ok(mass(g).top+mass(g).h>before,'elle marche vers la cité');
  // Les premiers rangs tombent : la masse comble, au plus un par R.spill.
  const kills=g.stats.kills;for(const z of g.zombies.slice(0,200))g.killZombie(z,false);g.zombies=g.zombies.filter(z=>!z.dead);assert.equal(g.stats.kills,kills+200);
  const last=g.nextId;g.updateDirector(R.spill);const b=mass(g);assert.ok(g.zombies.length>=LIMIT-200&&g.zombies.length<=LIMIT-198);
  for(const z of g.zombies.filter(z=>z.id>=last))assert.ok(z.x>=b.left-1&&z.x<=b.left+b.w+1&&Math.abs(z.y-b.top-b.h)<8,'au premier rang, pas au bord');
  run(g,R.spill*230);assert.equal(g.zombies.length,LIMIT);assert.equal(total(g),2000);
  // Vague finie seulement quand la file, les masses et les infectés sont vides.
  for(let i=0;i<4000&&g.phase==='assault';i++){for(const z of g.zombies.slice(0,40))g.killZombie(z,false);g.zombies=g.zombies.filter(z=>!z.dead);if(i%50===0)assert.equal(total(g),2000);if(massed(g))assert.equal(g.phase,'assault');g.updateDirector(.1);}
  assert.equal(g.phase,'aftermath');assert.equal(g.stats.kills-g.kills0,2000);assert.equal(queue(g),0);assert.equal(massed(g),0);
});

test('masses 219 : au plafond aucune dette d’arrivées ; l’accalmie d’échelon retient aussi la masse, sauvegarde comprise',()=>{
  const g=crowded(campaign()),pause=C.Dayworks.RULES.echelonPause,rng=g.random.state;
  for(let i=0;i<1500;i++){g.updateDirector(.04);assert.ok(g.spawnTimer>=-1e-9&&g.spawnTimer<=1,'cadence bornée : '+g.spawnTimer);}
  assert.equal(queue(g),massed(g),'toute la file a rejoint les masses');assert.equal(g.random.state,rng);
  // Des places se libèrent jusqu'à la prochaine accalmie annoncée.
  const pauses=()=>g.dayworks.snapshot().night.pauses,emitted=()=>g.dayworks.snapshot().night.emitted,before=pauses(),clear=()=>{for(const z of g.zombies)g.killZombie(z,false);g.zombies=[];};
  for(let i=0;pauses()===before;i++){assert.ok(i<20000);clear();g.updateDirector(.04);}
  const n=emitted(),saved=copy(g.serialize());assert.ok(massed(g)>0);
  for(let t=0;t<pause-.1;t+=.04){clear();g.updateDirector(.04);assert.equal(emitted(),n,'personne pendant l’accalmie');}
  for(let i=0;i<10;i++)g.updateDirector(.04);assert.ok(emitted()>n,'puis la masse se déverse de nouveau');
  assert.equal(g.restoreSave(saved),true,'une sauvegarde prise pendant l’accalmie se recharge');
  for(let t=0;t<pause-.1;t+=.04)g.updateDirector(.04);assert.equal(emitted(),n);
});

test('masses 219 : tirer dans la masse y tue un infecté de la file — vie de son profil, corps, statistiques, échelon',()=>{
  const g=crowded(campaign(),2400);g.zombies=[];g.rebuildBuckets();
  const b=mass(g),x=b.left+b.w/2,y=b.top+b.h+60,seen=[];
  const [z]=g.nearbyZombies(x,y,100);assert.ok(z.mass219);assert.equal(g.nearestZombie(x,y,100).id,z.id);assert.equal(g.nearbyZombies(x,y,40).length,0,'hors de portée');
  assert.equal(z.x,x);assert.ok(Math.abs(z.y-b.top-b.h)<1e-9);
  assert.equal(z.health,C.ENEMIES[z.kind].health*g.difficulty.enemyHealth*C.enemyHealthScale(g.wave),'aucun point de vie gonflé');
  z.health-=10;assert.equal(g.nearbyZombies(x,y,100)[0].health,z.health,'la blessure reste sur le même infecté');
  const count=massed(g),left=queue(g),kills=g.stats.kills,corpses=g.corpses.length,night=g.dayworks.snapshot().night.emitted;
  g.killZombie(z,false);g.killZombie(z,false);
  assert.equal(massed(g),count-1);assert.equal(queue(g),left-1);assert.equal(g.stats.kills,kills+1,'une seule fois');assert.equal(g.corpses.length,corpses+1);
  assert.equal(g.corpses.at(-1).kind,z.kind);assert.equal(g.corpses.at(-1).x,x);assert.equal(g.dayworks.snapshot().night.emitted,night+1);assert.equal(z.dead,true);
  // Au canon du joueur : projectiles réels, munitions dépensées par le tireur.
  Object.assign(g.player,{x,y,facing:-Math.PI/2,weapon:'rifle',shootCooldown:0,reload:0});g.player.magazine.rifle=12;const magazine=12,before=massed(g);
  g.random={next:()=>.5,range:(a,b)=>(a+b)/2,chance:()=>false,pick:l=>l[0],int:a=>a,state:1};
  for(let i=0;i<10;i++){g.player.shootCooldown=0;g.shootPlayer();for(let k=0;k<4;k++)g.updateProjectiles(.05);}
  assert.equal(g.player.magazine.rifle,magazine-10);assert.ok(massed(g)<before);
  // Plafond des dépouilles respecté, effectif exact.
  for(let i=0;i<950&&mass(g);i++){const q=g.nearbyZombies(x,mass(g).top+mass(g).h+1,60)[0];if(!q)break;seen.push(q.kind);g.killZombie(q,false);}
  assert.ok(g.corpses.length<=C.PERFORMANCE_LIMITS.corpses);assert.ok(new Set(seen).size>1,'plusieurs profils');
  g.zombies=[];assert.equal(queue(g)+g.stats.kills-g.kills0+LIMIT,2400);
});

test('masses 219 : une explosion touche plusieurs corps, dans sa limite',()=>{
  const g=crowded(campaign(),2400);g.zombies=[];const b=mass(g),before=massed(g);
  g.hordeMass219.blast(b.x,b.y,120,500);const lost=before-massed(g);assert.ok(lost>5&&lost<R.blast,String(lost));
  g.hordeMass219.blast(b.x,b.top+b.h+500,120,500);assert.equal(massed(g),before-lost,'trop loin');
  const drum=wall(g,Object.values(C.BUILDINGS).find(d=>d.explosive).id,b.x,b.top+b.h);g.destroyBuilding(drum);assert.ok(massed(g)<before-lost);
});

test('masses 219 : arrêtée par un mur, elle pèse dessus, frappe qui s’y tient, et avance quand il cède',()=>{
  const g=crowded(campaign(),2400);const b=mass(g),row=Math.ceil((b.top+b.h)/TILE)+3,walls=[];
  for(let x=b.left-6*TILE;x<=b.left+b.w+6*TILE;x+=TILE)walls.push(wall(g,'woodWall',x,row*TILE));
  const health=walls.map(w=>w.health);run(g,8);
  const face=mass(g).top+mass(g).h;assert.ok(row*TILE-face>=R.standoff*TILE-4&&row*TILE-face<=R.standoff*TILE+8,'arrêtée à '+(row*TILE-face));
  const hurt=walls.filter((w,i)=>w.health<health[i]);assert.ok(hurt.length>5);assert.ok(walls[0].health===health[0],'hors de sa face : intact');
  assert.ok(hurt.every(w=>w.maxHealth-w.health<=R.push*g.difficulty.enemyDamage*9));
  // Un équipier dans l'emprise est frappé ; à distance, non.
  const [u,far]=g.units;Object.assign(u,{x:mass(g).x,y:mass(g).y,health:u.maxHealth});Object.assign(far,{x:mass(g).x,y:(row+12)*TILE,health:far.maxHealth});run(g,1.1);
  assert.ok(u.health<u.maxHealth);assert.equal(far.health,far.maxHealth);
  for(const w of walls)if(!w.dead)g.destroyBuilding(w);run(g,3);assert.ok(mass(g).top+mass(g).h>face+TILE);assert.equal(total(g),2400);
});

test('masses 219 : sauvegarde en plein assaut, reprise à l’identique, sans tirage nouveau',()=>{
  const g=crowded(campaign(),2400,{fronts:['north','east']});g.nearbyZombies(mass(g).x,mass(g).y,10)[0].health-=5;
  const data=copy(g.serialize());assert.ok(module219(data).masses.length>=1);assert.equal(g.restoreSave(data),true);
  assert.deepEqual(module219(copy(g.serialize())),module219(data));assert.equal(queue(g),C.spawnCount(data.pendingSpawns)+data.spawnQueue.length);
  // Deux reprises de la même sauvegarde donnent la même suite.
  const play=()=>{assert.equal(g.restoreSave(copy(data)),true);g.player.invulnerable=100;g.zombies.splice(0,60);run(g,4);return[g.random.state,g.zombies.map(z=>[z.id,z.kind,z.x,z.y]),module219(copy(g.serialize())),queue(g)];};
  const first=play();assert.deepEqual(play(),first);
  // Une arrivée dans la masse et un mort de la masse ne consomment aucun tirage de plus que le moteur : ni front, ni place.
  g.restoreSave(copy(data));const state=g.random.state,n=massed(g);g.spawnTimer=0;while(g.zombies.length<LIMIT)g.zombies.push({...g.zombies[0],id:g.nextId++});g.updateDirector(.001);
  assert.equal(massed(g),n+1);assert.equal(g.random.state,state);
  const broken=copy(data);module219(broken).masses[0].count=1e6;assert.throws(()=>g.restoreSave(broken),/Masses 219/);
});

test('masses 219 : ancienne campagne inchangée ; effectif relevé au-delà du plafond seulement, prévisions d’accord',()=>{
  const g=campaign(),at=n=>({wave:40,total:n,fronts:4,spawnInterval:.1,composition:C.normalizeSpawnCounts({walker:n-50,runner:50})});
  for(const n of [8,300,LIMIT])assert.deepEqual(g.hordeMass219.wavePlan(at(n)),at(n));
  const big=g.hordeMass219.wavePlan(at(1520));assert.equal(big.total,1520+800*R.surge.share);assert.equal(C.spawnCount(big.composition),big.total);
  assert.equal(g.hordeMass219.wavePlan(at(99999)).total,99999+R.surge.most);
  const readout=require('../src/siege-readout.js');g.wave=60;g.phase='warning';g.prepareWave();if(readout.hordeEffect)assert.equal(readout.hordeEffect(C,g).actual,g.wavePlan.total);
  const old=copy(g.serialize());delete old.expansions127.modules.hordeMass219;old.phase='calm';old.wavePlan=null;assert.equal(g.restoreSave(old),true);
  assert.deepEqual(module219(g.serialize()),M.initial());assert.equal(g.hordeMass219.wavePlan(at(1520)).total,1520);
  assault(g,1500);run(g,60);assert.equal(massed(g),0);assert.equal(g.zombies.length,LIMIT);assert.equal(g.hordeMass219.step(.1),false);assert.equal(total(g),1500);
  assert.match(g.hordeMass219.overview().summary,/avant cette règle/);assert.equal(g.nearbyZombies(2048,2048,9e3).length,LIMIT);
});

test('masses 219 : pyramide — seule une très grande horde apporte la charge d’un rempart de 48 m',()=>{
  const g=campaign(),Q=C.VerticalSiege176,height=C.VerticalCitadel175.bases.rampart48.height,need=(height-Q.reach)*Q.loadPerMetre;
  assert.ok(LIMIT*Q.livingWeight<need,'le plafond seul n’y suffit pas');
  const weight=n=>{
    crowded(g,n+LIMIT,{composition:{walker:n+LIMIT}});while(massed(g)<n)run(g,1);
    const b=mass(g),work={left:b.x-8*TILE,right:b.x+8*TILE,top:b.top+b.h+TILE,bottom:b.top+b.h+9*TILE},load=g.hordeMass219.weight(work,0,Q.apron*TILE)*Q.livingWeight;
    for(const side of [1,2,3])assert.equal(g.hordeMass219.weight(work,side,Q.apron*TILE),0);
    assert.equal(g.hordeMass219.weight({...work,top:work.top+9*TILE,bottom:work.bottom+9*TILE},0,Q.apron*TILE),0,'hors du contact');
    g.zombies=[];g.phase='calm';g.spawnQueue=[];g.pendingSpawns=C.normalizeSpawnCounts();return load;
  };
  const small=weight(500),large=weight(3000);assert.ok(small<need*.6,String(small));assert.ok(large>=need,String(large)+' / '+need);
});

test('masses 219 : cité de terrain — la masse suit les côtés ouverts, une cité à passage étroit garde son effectif',()=>{
  const g=campaign(true),O=C.OpenSiege217,sides=g.world.terrain217.sides,open=O.open(sides);
  const tight=open.length===1||open.some(f=>Number.isFinite(O.narrow(f,sides))),plan={wave:40,total:1520,fronts:4,spawnInterval:.1,composition:C.normalizeSpawnCounts({walker:1520})};
  assert.equal(g.hordeMass219.wavePlan(plan).total,tight?1520:1920);
  assault(g,1500,{fronts:open.slice(),composition:{walker:1500}});const gap=g.spawnGap217;g.spawnGap217=()=>.02;run(g,25);g.spawnGap217=gap;
  assert.equal(g.zombies.length,LIMIT);assert.ok(massed(g)>0);for(const m of g.hordeMass219.masses())assert.ok(open.includes(m.front));assert.equal(total(g),1500);assert.equal(g.restoreSave(copy(g.serialize())),true);
});

test('masses 219 : affichage — la masse quitte le bord, se dessine à sa place à coût fixe, le dossier donne l’effectif',()=>{
  const g=crowded(campaign(),4000,{composition:{walker:4000}});while(massed(g)<3000)run(g,1);
  const before=JSON.stringify(g.serialize().expansions127),state=Horizon.horizon(g);
  assert.equal(state.remaining+massed(g),queue(g));assert.match(Horizon.sentence(state),new RegExp(massed(g)+' au nord'));
  const list=Horizon.crowd(g),b=mass(g);assert.ok(list.length>300&&list.length<=Horizon.limits.cap+Horizon.limits.heads);
  for(const s of list)assert.ok(s.x>=b.left-20&&s.x<=b.left+b.w+20&&s.y>=b.top-20&&s.y<=b.top+b.h+20);
  assert.deepEqual(Horizon.crowd(g),list,'places fixes');g.settings.quality='low';assert.ok(Horizon.crowd(g).length<list.length);g.settings.quality='high';
  const boxes=Horizon.fpsBoxes(g,null);assert.ok(boxes.length>100&&boxes.length<=Horizon.limits.fps);
  // File entrée tout entière : plus rien au bord, la masse seule.
  while(queue(g)>massed(g))run(g,1);const alone=Horizon.horizon(g);assert.equal(alone.remaining,0);assert.deepEqual([...alone.fronts],[]);assert.doesNotMatch(Horizon.sentence(alone),/restant à entrer/);
  assert.deepEqual(Horizon.silhouettes(g),[]);assert.ok(Horizon.fpsBoxes(g,null).length<=Horizon.limits.fps);
  assert.equal(JSON.stringify(g.serialize().expansions127.modules.hordeMass219)===before,false);const now=JSON.stringify(g.serialize().expansions127);g.hordeMass219.overview();Horizon.crowd(g);assert.equal(JSON.stringify(g.serialize().expansions127),now,'lecture seule');
});

test('masses 219 : tir de citadelle — la masse arrête le rayon à sa face et le coup y tue un infecté',()=>{
  const g=crowded(campaign(),2400,{composition:{walker:2400}});g.zombies=[];g.rebuildBuckets();
  const b=mass(g),o={x:b.x/TILE,y:(b.top+b.h)/TILE+4,z:1.4};g.world.nodes=[];
  const hit=g.vertical175.raycast(o,-Math.PI/2,0,12);assert.equal(hit.type,'zombie');assert.ok(hit.entity.mass219);assert.ok(Math.abs(hit.distance-4)<.05,String(hit.distance));
  assert.notEqual(g.vertical175.raycast(o,Math.PI/2,0,3).type,'zombie');assert.notEqual(g.vertical175.raycast({...o,z:9},-Math.PI/2,0,12).type,'zombie','au-dessus des têtes');
  const count=massed(g);hit.entity.health=0;g.killZombie(hit.entity,false);assert.equal(massed(g),count-1);
});

test('masses 219 : un vrai rempart de 48 m, arrêtée contre lui, une masse de 3 000 porte un infecté au sommet ; 500 n’y suffisent pas',()=>{
  const top=n=>{
    const g=campaign(),d=copy(g.serialize());d.urban.peakScore=2200;d.urban.progression151={version:1,age:10};Object.assign(d.resources,{stone:3000,scrap:3000,wood:3000});assert.equal(g.restoreSave(d),true);g.player.invulnerable=100;
    let wall=null;for(let y=22;y<52&&!wall;y++)for(let x=50;x<63&&!wall;x++)if(g.world.placement(globalThis.DeadwallCore.BUILDINGS.rampart48,x,y,0).valid&&g.placeOne('rampart48',x,y))wall=g.world.atCell(x,y);
    assert.ok(wall,'rempart placé');wall.progress=1;wall.health=wall.maxHealth;
    crowded(g,n+LIMIT,{composition:{runner:n+LIMIT}});while(massed(g)<n)run(g,1);
    for(let i=0;i<120&&wall.top-(mass(g).top+mass(g).h)>(R.standoff+.5)*TILE;i++){wall.health=wall.maxHealth;run(g,1);}
    const z=g.zombies[0];g.zombies=[z];z.x=z.lastX=wall.x;z.y=z.lastY=wall.top-TILE;g.rebuildBuckets();
    let height=0;for(let i=0;i<900&&!z.dead;i++){wall.health=wall.maxHealth;g.updateZombies(.1);height=Math.max(height,g.vertical175.enemyPose(z).z);if(height>=48)break;}
    g.phase='calm';g.zombies=[];g.spawnQueue=[];g.pendingSpawns=C.normalizeSpawnCounts();return height;
  };
  assert.ok(top(500)<48);assert.equal(top(3000),48);
});

test('masses 219 : coop — l’invité reçoit chaque masse comme un compte, dans le plafond, sans tirage',()=>{
  const g=crowded(campaign(),2400,{fronts:['north','east']}),S=require('../src/coop-session217.js'),F=C.CoopPlay217Rules.frame;
  globalThis.DeadwallCoopHost217.install(g,globalThis.document);const CODE='K7MQ2X',P=217,out=[];
  assert.equal(g.coopHost217.open({link:{send:m=>out.push(copy(m)),close(){}},code:CODE}).ok,true);g.coopHost217.receive({type:'hosting',protocol:P,code:CODE});
  const guest=S.createGuest({name:'Lise',role:'district'});g.coopHost217.receive({type:'relay',protocol:P,peer:1,message:guest.hello(CODE)});
  const state=g.random.state,view=g.coopHost217.view(1);assert.equal(g.random.state,state);
  assert.ok(view.masses.length<=F.maxMasses);for(const m of g.hordeMass219.masses())assert.ok(view.masses.some(v=>v[2]===m.count),m.front);assert.ok(view.hidden>=massed(g));
});

// ——— K25 : l'amas monte par les vivants ———
const G=R.ramp;
function siteWall(g,type='concreteWall'){
  const core=g.core();g.zombies=[];g.world.nodes=g.world.nodes.filter(n=>Math.abs(n.x-core.x)>400||Math.abs(n.y-core.y)>900);
  return wall(g,type,core.x,core.y-400);
}
const crowd=(g,b,n,kind='walker')=>Array.from({length:n},(_,i)=>{const z=g.raiseRemains218(b.left+4+i%24,b.top-22);z.kind=kind;return z;});
const pace=(g,n=3)=>{for(let i=0;i<n;i++)g.updateZombies(.001+G.scan);};
test('rampe vivante : les infectés arrêtés contre la face extérieure comptent tant qu’ils y sont, sans charger le mur de corps',()=>{
  const g=campaign(),b=siteWall(g);b.health=1e9;g.phase='assault';b.corpseLoad=10;const M9=g.hordeMass219,runner={id:0,kind:'runner'};
  assert.equal(M9.ramp(b),0);assert.equal(g.zombieCanClimb(runner,b),false);
  const list=crowd(g,b,20);pace(g);assert.ok(Math.abs(M9.ramp(b)-20*G.weight)<1e-9,'vingt arrêtés : '+M9.ramp(b));assert.equal(b.corpseLoad>9.9&&b.corpseLoad<=10,true,'aucun corps créé');
  assert.equal(g.zombieCanClimb(runner,b),true,'10 corps + 7 de vivants > 15');assert.equal(g.zombieCanClimb({id:0,kind:'walker'},b),false,'l’Errant ne grimpe toujours pas');
  // Ceux qui sont dedans, côté cité, ne montent rien.
  for(const z of list)z.y=b.bottom+20;g.hordeMass219.shake(b.id);pace(g,1);assert.equal(M9.ramp(b),0,'face intérieure');
  // Ils tombent : la rampe redescend aussitôt relue.
  for(const z of list){z.y=b.top-22;z.x=b.x;}pace(g);assert.ok(M9.ramp(b)>0);for(const z of list)z.dead=true;pace(g,1);assert.equal(M9.ramp(b),0);assert.equal(g.zombieCanClimb(runner,b),false);
});
test('rampe vivante : un passant ne compte pas ; la rampe cédée, les grimpeurs retombent du côté le plus proche',()=>{
  const g=campaign(),b=siteWall(g);b.health=1e9;g.phase='assault';const M9=g.hordeMass219;pace(g,1);
  crowd(g,b,1);pace(g,1);assert.equal(M9.ramp(b),0,'vu pour la première fois, pas encore arrêté');pace(g,1);assert.ok(M9.ramp(b)>0);
  b.corpseLoad=60;g.zombies=[];const out=crowd(g,b,1,'runner')[0],inn=crowd(g,b,1,'runner')[0];Object.assign(out,{x:b.x,y:b.top+6});Object.assign(inn,{x:b.x,y:b.bottom-6});
  M9.shake(b.id);assert.ok(out.y>b.top&&inn.y<b.bottom,'tant que l’amas porte, personne ne tombe');
  b.corpseLoad=2;assert.equal(M9.shake(b.id),2);assert.ok(out.y<b.top&&inn.y>b.bottom);assert.ok(out.stagger>0&&!out.dead);assert.equal(g.hostileBuildingAt(out,out.x,out.y),null);
});
test('rampe vivante : une masse au contact pèse aussi sur la rampe au sol ; rien dans une ancienne campagne ; rien de sauvegardé',()=>{
  const g=crowded(campaign()),b=siteWall(g),m=g.hordeMass219.masses()[0];
  const data=copy(g.serialize());module219(data).masses[0].at=b.top-TILE;g.zombies=[];
  assert.equal(g.restoreSave(data),true);g.zombies=[];const w=g.world.buildings.get(b.id);w.health=1e9;g.updateZombies(.01);
  const share=g.hordeMass219.weight(w,0,G.apron*TILE);assert.ok(m&&share>0);assert.ok(Math.abs(g.hordeMass219.ramp(w)-share*G.weight)<1e-6,'part de masse au droit du mur');
  assert.deepEqual(Object.keys(module219(g.serialize())),['version','active','serial','spill','beat','masses']);
  // Ancienne campagne : module absent, aucune rampe vivante.
  const calm=campaign(),old=copy(calm.serialize());delete old.expansions127.modules.hordeMass219;assert.equal(calm.restoreSave(old),true);
  const v=siteWall(calm);v.health=1e9;crowd(calm,v,30);pace(calm);assert.equal(calm.hordeMass219.active(),false);assert.equal(calm.hordeMass219.ramp(v),0);assert.equal(calm.zombieCanClimb({id:0,kind:'runner'},v),false);
});

test('masses 219 : un fusilier en hauteur vise la masse, un infecté réel de la file par mort ; trop près sous lui, il vise plus loin ou se tait',()=>{
  const g=crowded(campaign(),2400,{composition:{walker:2400}});g.zombies=[];g.rebuildBuckets();g.world.nodes=[];
  const M=g.hordeMass219,b=mass(g),near=(x,y,range,least)=>M.near(x,y,range,least)[0],x=b.left+b.w*.3,y=b.top+b.h+40;
  assert.ok(Math.abs(near(x,y,600).y-b.top-b.h)<1e-9,'premier rang');const z=near(x,y,900,120);assert.ok(Math.abs(Math.hypot(z.x-x,z.y-y)-120)<1e-6,'premier point hors de l’angle mort');
  assert.ok(z.x>=b.left&&z.x<=b.left+b.w&&z.y>=b.top&&z.y<=b.top+b.h);assert.equal(near(x,y,100,120),undefined);assert.equal(near(x,y,1e5,1e5),undefined,'toute la masse est dans l’angle mort');
  const u=new (g.units[0].constructor)(g.nextId++,'soldier',x,y+60),V=g.vertical175.population;let paid=0;const count=massed(g),left=queue(g),kills=g.stats.kills,spec={z:6,range:24,cooldown:.24,pay:()=>++paid>0};
  for(let i=0;i<12&&massed(g)===count;i++){u.fireCooldown=0;assert.ok(V.guard(u,spec).mass219);}
  assert.equal(massed(g),count-1);assert.equal(queue(g),left-1);assert.equal(g.stats.kills,kills+1);assert.equal(paid,Math.ceil(C.ENEMIES.walker.health*g.difficulty.enemyHealth*C.enemyHealthScale(g.wave)/C.SQUAD_RULES.damage),'une cartouche par coup');
  u.fireCooldown=0;const now=massed(g);V.guard(u,{...spec,pay:()=>false});assert.equal(massed(g),now,'sans cartouche, aucun coup');
});
