'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js');
const SIEGE=JSON.stringify(C.VerticalCitadel175.siege),ENEMIES=JSON.stringify(C.ENEMIES);
const M=require('../src/giant-roles219.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.GiantRoles219Rules,root=path.join(__dirname,'..');
const copy=value=>JSON.parse(JSON.stringify(value));
const saved=g=>g.serialize().expansions127.modules.giantRoles219;
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
function put(g,type,x,y){
  const def=C.BUILDINGS[type];if(!g.world.placement(def,x,y,0).valid||!g.placeOne(type,x,y))return null;
  const b=g.world.atCell(x,y);b.progress=1;b.health=b.maxHealth;return b;
}
// Campagne neuve avec une porte et six palissades alignées, posées par le placement payant du jeu.
function campaign(){
  const {g}=bootDocument134();g.startNew('standard','17117');g.campaignIntro132?.skip?.();
  Object.assign(g.resources,{wood:5000,scrap:5000,stone:5000});
  let gate=null;const walls=[];
  for(let y=40;y<56&&!gate;y++)for(let x=50;x<70&&!gate;x++){gate=put(g,'gate',x,y);if(gate)for(let i=2;i<8;i++){const w=put(g,'woodWall',x+i,y);if(w)walls.push(w);}}
  assert.ok(gate&&walls.length>=4,'porte et murs posés');g.refreshMetrics(true);
  return {g,gate:gate.id,walls:walls.map(w=>w.id)};
}
// Géants ajoutés par une sauvegarde validée du siège vertical.
function giants(g,list,old=false){
  const d=g.serialize(),v=d.expansions127.modules.vertical175;
  v.nextId=list.length+1;v.giants=list.map((e,i)=>({id:i+1,health:C.VerticalCitadel175.siege.kinds[e.kind].health,cooldown:6,windup:0,target:null,yaw:0,...e}));
  if(old){delete d.expansions127.modules.giantRoles219;}
  assert.equal(g.restoreSave(d),true);
}
const present=g=>g.vertical175.presentation().giants;

test('rôles des géants 219 : règles gelées, état validé strictement, géants inchangés',()=>{
  assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.breaker)&&Object.isFrozen(R.carrier)&&Object.isFrozen(R.colossus));
  assert.deepEqual(copy(R),{version:1,breaker:{reach:3200},carrier:{radius:160,extra:1},colossus:{minHeight:12,maxHeight:24}});
  assert.equal(JSON.stringify(C.VerticalCitadel175.siege),SIEGE,'points de vie, dégâts, portée et plafond des géants intacts');assert.equal(JSON.stringify(C.ENEMIES),ENEMIES);
  assert.deepEqual(Object.keys(M.ROLES),Object.keys(C.VerticalCitadel175.siege.kinds),'un rôle par géant');
  assert.deepEqual(M.validate(undefined),{version:1,active:false,wave:0,bodies:0});
  assert.deepEqual(M.fresh(),{version:1,active:true,wave:0,bodies:0});
  for(const ok of [M.initial(),M.fresh(),{version:1,active:true,wave:25,bodies:7},{version:1,active:true,wave:25,bodies:0}]){assert.deepEqual(M.validate(ok),ok);assert.notEqual(M.validate(ok),ok);}
  for(const bad of [null,[],'219',{},{version:1,active:true},{version:2,active:true,wave:0,bodies:0},{version:1,active:1,wave:0,bodies:0},{version:1,active:true,wave:0,bodies:0,extra:1},
    {version:1,active:false,wave:25,bodies:0},{version:1,active:true,wave:0,bodies:3},{version:1,active:true,wave:-1,bodies:0},{version:1,active:true,wave:2.5,bodies:0},{version:1,active:true,wave:25,bodies:-1}])
    assert.throws(()=>M.validate(bad),/Rôles des géants 219/);
});

test('rôles des géants 219 : choix de cible pur — la plus proche, sans tirage',()=>{
  const wall=(id,type,left,top,extra={})=>({id,type,left,top,right:left+32,bottom:top+32,x:left+16,y:top+16,health:100,maxHealth:100,completed:true,def:{wall:true,gate:type==='gate'},...extra});
  const works=[wall(1,'woodWall',100,100),wall(2,'gate',600,100),wall(3,'woodWall',900,100),wall(4,'rampart12',2000,100),wall(5,'rampart48',300,100),wall(6,'rampart24',2600,100),
    {id:7,type:'house',left:0,top:0,right:32,bottom:32,x:16,y:16,health:10,maxHealth:10,completed:true,def:{}}];
  const e={id:1,kind:'breaker',x:120,y:400};
  assert.equal(M.choose(e,works,new Set()).id,2,'sans pan fissuré : la porte');
  assert.equal(M.choose(e,works,new Set([1,3])).id,1,'un ouvrage fissuré plus proche que la porte');
  assert.equal(M.choose({...e,x:920},works,new Set([1,3])).id,3);
  assert.equal(M.choose(e,works.filter(b=>b.id!==2),new Set()),null,'ni porte ni fissure : cible d’origine');
  assert.equal(M.choose({...e,x:600+R.breaker.reach+40,y:116},works,new Set()),null,'porte hors de portée');
  assert.equal(M.choose(e,works.map(b=>b.id===2?{...b,dead:true}:b),new Set()),null,'porte détruite');
  assert.equal(M.choose(e,works.map(b=>b.id===2?{...b,completed:false}:b),new Set()),null,'porte en chantier');
  assert.equal(M.choose({id:2,kind:'carrier',x:120,y:400},works,new Set([1])),null,'la Porte-charniers garde la cible d’origine');
  assert.equal(M.choose({id:3,kind:'colossus',x:120,y:400},works,new Set()).id,4,'le rempart de 12 à 24 m le plus proche, jamais celui de 48 m');
  assert.equal(M.choose({id:3,kind:'colossus',x:2500,y:400},works,new Set()).id,6);
  assert.equal(M.choose({id:3,kind:'colossus',x:120,y:400},works.filter(b=>b.id!==4&&b.id!==6),new Set()),null);
  // À distance égale, le plus petit identifiant ; ordre de la liste sans effet.
  const twins=[wall(9,'gate',200,100),wall(8,'gate',0,100)];
  assert.equal(M.choose({id:1,kind:'breaker',x:116,y:116},twins,new Set()).id,8);assert.equal(M.choose({id:1,kind:'breaker',x:116,y:116},twins.slice().reverse(),new Set()).id,8);
  assert.equal(M.choose({id:1,kind:'boss',x:0,y:0},works,new Set()),null);assert.equal(M.choose(null,works,new Set()),null);
  assert.equal(M.stopped({kind:'carrier',x:116,y:60},works[0]),true);assert.equal(M.stopped({kind:'carrier',x:116,y:-400},works[0]),false);
  assert.equal(M.stopped({kind:'breaker',x:116,y:60},works[0]),false,'seule la Porte-charniers élève');assert.equal(M.stopped({kind:'carrier',x:16,y:60},works[6]),false,'un bâtiment n’est pas un mur');
});

test('rôles des géants 219 : la Porte-faille marche sur la porte, annoncée une fois ; ancienne campagne, cible d’origine',()=>{
  const {g,gate}=campaign(),notes=watch(g),random=g.serialize().randomState;
  giants(g,[{kind:'breaker',x:400,y:400}]);
  g.vertical175.step(.1);
  assert.equal(present(g)[0].target,gate,'cible de rôle prise par le moteur');
  assert.equal(notes.filter(n=>n.startsWith('Porte-faille : elle marche sur la porte')).length,1);
  for(let i=0;i<20;i++)g.vertical175.step(.1);
  assert.equal(notes.filter(n=>n.startsWith('Porte-faille : elle marche sur')).length,1,'pas de répétition');
  assert.equal(present(g)[0].health,C.VerticalCitadel175.siege.kinds.breaker.health,'points de vie inchangés');
  assert.deepEqual(g.giantRoles219.view().map(v=>[v.kind,v.role,v.target]),[['breaker','ouvre',gate]]);
  assert.match(g.giantRoles219.line(),/^Porte-faille \(ouvre\) : la porte /);
  assert.deepEqual(g.serialize().randomState,random,'aucun tirage dans le flux du jeu');
  const o=g.giantRoles219.overview();assert.equal(o.rows.length,6);assert.match(o.rows.at(-2).value,/Porte-faille/);
  // Ancienne campagne : même cité, même géant, cible d'origine (le centre, faute d'ouvrage habité).
  giants(g,[{kind:'breaker',x:400,y:400}],true);notes.length=0;
  assert.equal(g.giantRoles219.active(),false);assert.deepEqual(saved(g),M.initial(),'forme inactive écrite dans la sauvegarde');
  g.vertical175.step(.1);
  assert.equal(present(g)[0].target,g.core().id);assert.equal(g.giantRoles219.pick(present(g)[0]),null);
  assert.deepEqual(g.giantRoles219.view(),[]);assert.equal(g.giantRoles219.line(),'');assert.equal(notes.length,0);
  assert.match(g.giantRoles219.overview().summary,/avant cette règle/);
});

test('rôles des géants 219 : Porte-charniers arrêtée — le corps pèse double au pied du mur, pas ailleurs',()=>{
  const {g,walls}=campaign(),notes=watch(g),id=walls[2];
  const wall=()=>g.world.buildings.get(id);
  const fall=(dx,dy)=>{g.spawnZombie('walker');const z=g.zombies[g.zombies.length-1];z.x=wall().x+dx;z.y=wall().y+dy;const before=wall().corpseLoad;g.killZombie(z,false);return wall().corpseLoad-before;};
  const one=C.ENEMIES.walker.corpseLoad;
  assert.equal(fall(0,-30),one,'sans géant : charge ordinaire');
  giants(g,[{kind:'carrier',x:wall().x,y:wall().y-90,target:id}]);
  assert.deepEqual(g.giantRoles219.carriers(),[{id:1,wall:id}]);
  assert.equal(fall(0,-30),one*(1+R.carrier.extra),'près d’elle : une fois de plus');
  assert.equal(fall(0,-30),one*(1+R.carrier.extra));
  assert.deepEqual(saved(g),{version:1,active:true,wave:g.wave,bodies:2});
  assert.equal(notes.filter(n=>n.startsWith('Porte-charniers arrêtée contre')).length,1,'annoncée une fois par vague');
  // Reprise : le compte de la vague est gardé.
  const d=g.serialize();assert.equal(g.restoreSave(copy(d)),true);assert.deepEqual(saved(g),{version:1,active:true,wave:g.wave,bodies:2});
  // Géant loin du mur (pas arrêté) : rien de plus.
  giants(g,[{kind:'carrier',x:wall().x,y:wall().y-900,target:id}]);
  assert.deepEqual(g.giantRoles219.carriers(),[]);assert.equal(fall(0,-30),one);
  // Une Porte-faille au même endroit n'élève rien.
  giants(g,[{kind:'breaker',x:wall().x,y:wall().y-90,target:id}]);assert.equal(fall(0,-30),one);
  // Ancienne campagne : charge d'origine.
  giants(g,[{kind:'carrier',x:wall().x,y:wall().y-90,target:id}],true);
  assert.equal(fall(0,-30),one);assert.deepEqual(saved(g),M.initial());
});

test('rôles des géants 219 : intégration au manifeste, à l’index des opérations et au moteur',()=>{
  const read=f=>fs.readFileSync(path.join(root,f),'utf8');
  const html=read('index.html');
  assert.ok(html.indexOf('src/expansion-kit.js')<html.indexOf('src/giant-roles219.js'));assert.ok(html.indexOf('src/breach217.js')<html.indexOf('src/giant-roles219.js'));
  assert.ok(read('sw.js').includes('"src/giant-roles219.js"'));
  assert.match(read('src/expansion-kit.js'),/'giantRoles219'.*'openworld217','balance217','breach217'\]/);
  const ui=read('src/expansion-ui.js');assert.ok(ui.includes("giantRoles219:'giantRoles219'")&&ui.includes("giantRoles219:'Rôles des géants'"));
  assert.ok(read('src/vertical-citadel175.js').includes('target=g.giantRoles219?.pick?.(e)||state.sites'),'crochet d’une ligne, cible d’origine en repli');
  const {g}=bootDocument134();g.startNew('standard','17117');
  assert.equal(g.giantRoles219.active(),true);assert.deepEqual(g.giantRoles219.actions(),[]);
  assert.ok(Object.hasOwn(g.serialize().expansions127.modules,'giantRoles219'));
});
