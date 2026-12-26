'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),M=require('../src/horde-audio219.js');

// Contexte audio factice : compte les nœuds vivants et retient les niveaux demandés.
function fixture(patch={}){
  const nodes=[],param=v=>({value:v,targets:[],setTargetAtTime(x){this.targets.push(x);this.value=x;},setValueAtTime(){},linearRampToValueAtTime(){}});
  const make=kind=>{const n={kind,live:true,stopped:0,gain:param(1),frequency:param(0),connect(){},disconnect(){this.live=false;},start(){},stop(at){if(at===undefined)this.stopped++;}};nodes.push(n);return n;};
  const ctx={state:'running',currentTime:1,sampleRate:8000,createGain:()=>make('gain'),createOscillator:()=>make('osc'),createBufferSource:()=>make('source'),createBiquadFilter:()=>make('filter'),createBuffer:(c,n)=>{const d=new Float32Array(n);return{getChannelData:()=>d};}};
  const listeners={},doc={hidden:false,addEventListener:(k,f)=>{listeners[k]=f;}};
  const g={state:'playing',phase:'calm',phaseTime:50,world:{},zombies:[],spawnQueue:[],pendingSpawns:C.normalizeSpawnCounts(),wavePlan:null,audio:{ctx,master:{},enabled:true,muted:false,volume:.7},render(){},destroyBuilding(){},...patch};
  assert.equal(M.install(g,doc),true);
  const run=(seconds,dt=.1)=>{for(let t=0;t<seconds-1e-9;t+=dt){ctx.currentTime+=dt;g.render();}};
  run(.2);return{g,ctx,doc,nodes,listeners,run,live:()=>nodes.filter(n=>n.live).length,state:()=>g.hordeAudio219.state()};
}
const bodies=(n,dead=0)=>Array.from({length:n},(_,i)=>({dead:i<dead}));

test('son de la horde 219 : la rumeur suit l’effectif réel, le piétinement les seuls présents',()=>{
  const {g}=fixture();const at=()=>g.hordeAudio219.levels();
  assert.deepEqual(at(),{rumble:0,tread:0});
  Object.assign(g,{phase:'warning',phaseTime:10,wavePlan:{total:400}});const start=at();g.phaseTime=2;const late=at();assert.ok(start.rumble>0&&late.rumble>start.rumble);assert.equal(late.tread,0);
  g.tide219={warningSpan:()=>30};g.phaseTime=20;const long=at();g.phaseTime=10;assert.ok(at().rumble>long.rumble,'la montée tient toute l’alerte gagnée');
  Object.assign(g,{phase:'assault',phaseTime:0,pendingSpawns:C.normalizeSpawnCounts({walker:100}),zombies:bodies(50,10)});assert.deepEqual(M.counts(g),{near:40,coming:100});
  const many=at();g.zombies=bodies(50,40);assert.ok(at().rumble<many.rumble&&at().tread<many.tread);
  g.pendingSpawns=C.normalizeSpawnCounts({walker:1e6});assert.equal(at().rumble,M.MIX.rumble,'niveau borné');
});

test('son de la horde 219 : silence au calme, en pause, en sortie, son coupé, onglet caché ; nappe libérée, coût fixe',()=>{
  const f=fixture(),{g}=f;f.run(5);assert.equal(f.nodes.length,0,'au calme, aucun nœud');
  Object.assign(g,{phase:'assault',zombies:bodies(300)});f.run(2);const cost=f.live();assert.ok(f.state().open&&cost>0&&cost<=12);f.run(20);assert.equal(f.nodes.length,cost,'aucun nœud de plus');
  for(const [on,off]of [[()=>g.paused=true,()=>g.paused=false],[()=>g.activeOverlay={},()=>g.activeOverlay=null],[()=>g.frontier={active:()=>true},()=>g.frontier=null],[()=>g.audio.muted=true,()=>g.audio.muted=false],[()=>g.audio.volume=0,()=>g.audio.volume=.7],[()=>g.state='menu',()=>g.state='playing']]){
    on();f.run(M.MIX.release+1);assert.equal(f.state().open,false);assert.equal(f.live(),0);off();f.run(.5);assert.equal(f.state().open,true);
  }
  f.doc.hidden=true;f.listeners.visibilitychange();const rumble=f.nodes.filter(n=>n.live&&n.kind==='gain')[0];assert.equal(rumble.gain.value,0,'l’onglet caché se tait sans image');
});

test('son de la horde 219 : motifs aux grands moments seulement, bornés, jamais superposés, jamais à la reprise',()=>{
  for(const [id,m]of Object.entries(M.MOTIFS)){assert.ok(M.lengthOf(m)<=9,id);assert.ok(m.notes.every(n=>n.length===4&&n.every(Number.isFinite)&&n[0]<140));}
  let f=fixture({wavePlan:{total:M.MIX.tide-1}});const last=()=>f.state().last;
  f.g.phase='warning';f.run(.2);assert.equal(last(),null,'petite vague : pas de musique');
  f.g.phase='calm';f.run(.2);f.g.wavePlan={total:M.MIX.tide};f.g.phase='warning';f.run(.2);assert.equal(f.state().motif,'tide');
  assert.equal(f.g.hordeAudio219.play('lastStand'),false,'un motif n’en recouvre pas un autre');f.run(9);assert.equal(f.state().motif,null);assert.equal(f.g.hordeAudio219.play('lastStand'),true);assert.equal(f.g.hordeAudio219.play('constructor'),false);
  f=fixture({phase:'warning',wavePlan:{total:900}});assert.equal(last(),null,'campagne reprise en alerte : rien n’est rejoué');
  let lost=null;const fallen=new Set([7]);f=fixture({breach217:{ruptureOf:id=>fallen.has(id)?7:null},cityRadio217:{sacrificed:()=>lost}});
  f.g.destroyBuilding({id:3});assert.equal(last(),null);f.g.destroyBuilding({id:7});assert.equal(last(),'rupture');f.run(9);
  lost={ring:2};f.run(.2);lost=null;f.run(.2);assert.equal(last(),'reconquest');f.run(9);
  lost={ring:2};f.run(.2);lost=null;f.g.world={};f.g.hordeAudio219.play('lastStand');f.run(.2);assert.equal(last(),'lastStand','autre campagne : pas de reconquête');
});

test('son de la horde 219 : le dernier carré sonne en sortie, une fois par événement, quand la radio porte, jamais à la reprise',()=>{
  let stand={wave:4},radio=false,away=true;const patch=()=>({frontier:{active:()=>away},lastStand219:{stand:()=>stand},outposts217:{radioInRange:()=>radio}});
  const f=fixture({...patch(),lastStand219:{stand:()=>null}}),{g}=f,state=()=>f.state();let plays=0;
  const count=()=>{const now=Boolean(state().motif);if(now&&!count.on)plays++;count.on=now;},run=n=>{for(let i=0;i<n*10;i++){f.run(.1);count();}};
  g.lastStand219={stand:()=>stand};run(2);assert.equal(plays,0,'hors de portée radio : silence');
  radio=true;g.activeOverlay={};run(1);assert.equal(plays,0,'dossier ouvert : il attend');g.activeOverlay=null;run(1);assert.equal(plays,1);assert.equal(state().motif,'lastStand');
  const bus=f.nodes.filter(n=>n.live&&n.kind==='gain')[0];assert.ok(bus.gain.value>0,'audible en sortie');assert.equal(f.g.hordeAudio219.levels().rumble,0,'la rumeur reste muette en sortie');
  run(30);assert.equal(plays,1,'une seule fois');away=false;run(2);assert.equal(plays,1);
  stand=null;run(1);stand={wave:9};run(1);assert.equal(plays,2,'un autre dernier carré sonne de nouveau');run(10);
  g.world={};run(10);assert.equal(plays,2,'partie reprise pendant un dernier carré : rien n’est rejoué');
  assert.equal(g.hordeAudio219.play('tide'),true);away=true;assert.equal(g.hordeAudio219.play('rupture'),false,'les autres motifs restent muets en sortie');
});

test('son de la horde 219 : une panne audio ne bloque ni l’image ni la chute d’un mur, rien n’est tiré ni écrit',()=>{
  const f=fixture({zombies:bodies(50),phase:'assault'});f.run(9);f.g.audio.ctx.createOscillator=()=>{throw Error('panne');};
  f.g.breach217={ruptureOf:()=>1};assert.doesNotThrow(()=>{f.g.destroyBuilding({id:1});f.run(1);});
  const g=fixture({audio:{ctx:null,master:null}}).g;assert.equal(g.hordeAudio219.play('tide'),false);assert.doesNotThrow(()=>g.render());
  const source=fs.readFileSync(path.join(__dirname,'../src/horde-audio219.js'),'utf8');assert.doesNotMatch(source,/Math\.random|\.random\.|Date\.now|setInterval|notify\(/);
  for(const field of ['zombies','wavePlan','phase','phaseTime','resources','spawnQueue'])assert.doesNotMatch(source,new RegExp('g\\.'+field+'\\s*(?:=(?!=)|\\+=|-=)'),field);
});
