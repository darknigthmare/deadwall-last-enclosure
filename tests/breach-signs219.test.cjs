'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),T=require('../src/tactics.js');
const S=require('../src/breach-signs219.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.BreachSigns219Rules,RATIO=C.BATTLEFIELD_RULES.fragileWallRatio,N=C.Breach217Rules.minLength,root=path.join(__dirname,'..');
const copy=value=>JSON.parse(JSON.stringify(value));
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
function campaign(){
  const {g,doc}=bootDocument134();assert.equal(S.install(g,doc),true);assert.equal(S.install(g,doc),false,'une seule installation');
  g.startNew('standard','17117');g.campaignIntro132?.skip?.();return {g,doc};
}
function builder(g){
  const core=g.core(),cells=T.footprint(core),W=core.constructor;
  return (type,dx,dy)=>{const b=new W(g.nextId++,type,cells.x+dx,cells.y+dy,0,1);b.progress=1;b.health=b.def.health;g.world.add(b);g.world.navigationVersion++;return b;};
}
const line=(put,n,dx=-4,dy=-6)=>Array.from({length:n},(_,i)=>put('woodWall',dx+i,dy));
const weaken=list=>{for(const b of list)b.health=b.maxHealth*RATIO*.5;};
const survey=g=>{g.elapsed+=1;g.breach217.tick();g.breachSigns219.render();};
// Contexte de dessin qui enregistre les tracés.
function recorder(){
  const calls=[],store={};
  const ctx=new Proxy(store,{get:(t,name)=>name in t?t[name]:(...args)=>{calls.push([name,...args]);return {addColorStop(){},width:0};},set:(t,name,value)=>{t[name]=value;return true;}});
  return {ctx,calls};
}

test('signes de brèche 219 : règles gelées ; fissures stables, dans l’emprise, sans tirage',()=>{
  assert.ok(Object.isFrozen(R));assert.deepEqual(copy(R),{version:1,heapLoad:8,approach:420,cracks:3});
  const b={id:41,left:320,top:640,right:352,bottom:672},wide={id:42,left:0,top:0,right:64,bottom:32};
  const a=S.cracks(b,R.cracks);assert.equal(a.length,R.cracks);assert.deepEqual(S.cracks(b,R.cracks),a,'même ouvrage, mêmes fissures');
  assert.notDeepEqual(S.cracks({...b,id:43},R.cracks),a,'chaque ouvrage a les siennes');
  for(const points of [...a,...S.cracks(wide,R.cracks)])assert.equal(points.length,5);
  for(const p of a.flat())assert.ok(p.x>=b.left&&p.x<=b.right&&p.y>=b.top&&p.y<=b.bottom);
  for(const p of S.cracks(wide,2).flat())assert.ok(p.x>=0&&p.x<=64&&p.y>=0&&p.y<=32);
  assert.deepEqual(S.cracks({id:1,left:0,top:0,right:0,bottom:10},3),[]);
  assert.equal(S.sentence({name:'nord',length:4,gates:0,integrity:15,heavy:false,load:0,approach:[]}),'mur nord, 4 ouvrages : fissuré, le plus faible à 15 %.');
  assert.equal(S.sentence({name:'est',length:5,gates:1,integrity:9,heavy:true,load:44,approach:['Porte-faille']}),'mur est, 5 ouvrages, porte comprise : fissuré, le plus faible à 9 % ; l’amas pèse au pied (44 de charge de corps) ; Porte-faille en approche.');
});

test('signes de brèche 219 : pan menacé relevé, fissures dessinées sur ses seuls ouvrages, ligne du dossier',()=>{
  const {g,doc}=campaign(),put=builder(g),walls=line(put,N+1),healthy=put('woodWall',-4,7),notes=watch(g),before=JSON.stringify(g.serialize().randomState);
  survey(g);assert.deepEqual(g.breachSigns219.signs(),[]);assert.equal(doc.getElementById('breachSigns219Readout').hidden,true);
  weaken(walls);survey(g);
  const signs=g.breachSigns219.signs();assert.equal(signs.length,1);
  assert.deepEqual([signs[0].side,signs[0].length,signs[0].integrity,signs[0].threshold,signs[0].heavy,signs[0].approach],['north',N+1,Math.round(RATIO*50),Math.round(RATIO*100),false,[]]);
  assert.equal(doc.getElementById('breachSigns219Readout').hidden,false);
  assert.equal(doc.getElementById('breachSigns219Title').textContent,'Le mur nord menace de céder');
  assert.equal(doc.getElementById('breachSigns219Line').textContent,g.breachSigns219.line());
  for(const b of walls)assert.equal(g.breachSigns219.cracked(b.id),true);assert.equal(g.breachSigns219.cracked(healthy.id),false);
  // Dessin : des traits sur l'ouvrage fissuré, aucun sur l'ouvrage sain.
  const cracked=recorder();g.drawBuilding(cracked.ctx,walls[0]);const sound=recorder();g.drawBuilding(sound.ctx,healthy);
  const strokes=list=>list.filter(c=>c[0]==='stroke').length;
  assert.ok(strokes(cracked.calls)-strokes(sound.calls)>=R.cracks*2,'fissures tracées');
  // Lecture seule : ouvrages, stocks et flux intacts.
  assert.equal(JSON.stringify(g.serialize().randomState),before);assert.ok(walls.every(b=>b.health===b.maxHealth*RATIO*.5));
  assert.equal(notes.filter(n=>n.startsWith('Signe de brèche')).length,0,'un pan seulement fissuré est déjà annoncé par la règle des pans');
  // Réparé : plus de signe.
  walls[1].health=walls[1].maxHealth;walls[3].health=walls[3].maxHealth;survey(g);
  assert.deepEqual(g.breachSigns219.signs(),[]);assert.equal(doc.getElementById('breachSigns219Readout').hidden,true);assert.equal(g.breachSigns219.cracked(walls[0].id),false);
});

test('signes de brèche 219 : poids de l’amas et abomination en approche, annoncés une fois',()=>{
  const {g}=campaign(),put=builder(g),walls=line(put,N),notes=watch(g);
  weaken(walls);survey(g);
  // Amas : charge moyenne au-dessus du seuil.
  for(const b of walls)b.corpseLoad=R.heapLoad+1;survey(g);
  assert.equal(g.breachSigns219.signs()[0].heavy,true);assert.equal(g.breachSigns219.signs()[0].load,(R.heapLoad+1)*N);
  survey(g);survey(g);
  assert.equal(notes.filter(n=>n.startsWith('Signe de brèche : l’amas pèse sur le mur nord')).length,1);
  for(const b of walls)b.corpseLoad=0;survey(g);assert.equal(g.breachSigns219.signs()[0].heavy,false);
  // Géant qui vise un ouvrage du pan, puis géant simplement proche.
  const v=g.vertical175,fake=giants=>{g.vertical175={...v,presentation:()=>({...v.presentation(),giants})};};
  fake([{id:1,kind:'breaker',x:100,y:100,health:700,target:walls[0].id}]);survey(g);
  assert.deepEqual(g.breachSigns219.signs()[0].approach,['Porte-faille']);
  fake([{id:1,kind:'colossus',x:walls[0].x,y:walls[0].y-R.approach+10,health:1500,target:null}]);survey(g);
  assert.deepEqual(g.breachSigns219.signs()[0].approach,['Colosse de siège']);
  fake([{id:1,kind:'colossus',x:walls[0].x-R.approach-200,y:walls[0].y-R.approach-200,health:1500,target:null}]);survey(g);
  assert.deepEqual(g.breachSigns219.signs()[0].approach,[]);
  g.vertical175=v;
  assert.equal(notes.filter(n=>n.startsWith('Signe de brèche : Porte-faille en approche du mur nord')).length,1);
  assert.equal(notes.filter(n=>n.startsWith('Signe de brèche : Colosse de siège en approche')).length,1);
  assert.match(g.breachSigns219.line(),/^mur nord, \d+ ouvrages : fissuré/);
});

test('signes de brèche 219 : ancienne campagne et reprise — rien dessiné, rien annoncé, rien sauvegardé',()=>{
  const {g,doc}=campaign(),put=builder(g),walls=line(put,N),notes=watch(g);
  weaken(walls);for(const b of walls)b.corpseLoad=R.heapLoad+5;
  // Reprise d'une campagne neuve : premier relevé silencieux.
  const data=copy(g.serialize());assert.equal(g.restoreSave(copy(data)),true);notes.length=0;survey(g);
  assert.equal(g.breachSigns219.signs().length,1);assert.equal(notes.filter(n=>n.startsWith('Signe de brèche')).length,0);
  assert.equal(Object.keys(g.serialize().expansions127.modules).some(k=>/breachSigns/i.test(k)),false,'présentation seule : aucune clé de sauvegarde');
  // Ancienne campagne : la règle des pans est inactive, il n'y a donc aucun signe.
  delete data.expansions127.modules.breach217;assert.equal(g.restoreSave(data),true);survey(g);
  assert.deepEqual(g.breachSigns219.signs(),[]);assert.equal(doc.getElementById('breachSigns219Readout').hidden,true);
  const old=[...g.world.buildings.values()].find(b=>b.type==='woodWall'),rec=recorder(),ref=recorder();
  g.drawBuilding(rec.ctx,old);assert.equal(g.breachSigns219.cracked(old.id),false);
  assert.equal(notes.filter(n=>n.startsWith('Signe de brèche')).length,0);
  // DOM factice sans `insertBefore` ni panneau : repli sans erreur.
  const bare={state:'menu',updateUI(){},notify(){}};assert.equal(S.install(bare,{createElement:()=>({}),getElementById:()=>null}),true);assert.equal(bare.breachSigns219.render(),false);
  assert.equal(S.install({state:'menu'},null),true);
  void ref;
});

test('signes de brèche 219 : manifeste et ordre de chargement',()=>{
  const read=f=>fs.readFileSync(path.join(root,f),'utf8'),html=read('index.html');
  assert.ok(html.indexOf('src/breach217.js')<html.indexOf('src/breach-signs219.js'));
  assert.ok(read('sw.js').includes('"src/breach-signs219.js"'));
  const source=read('src/breach-signs219.js');
  for(const forbidden of ['Math.random','.random.','damageBuilding','destroyBuilding','g.resources','serialize','expansions.register'])assert.equal(source.includes(forbidden),false,forbidden);
});
