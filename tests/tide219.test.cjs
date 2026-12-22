'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),A=require('../src/abominations217.js'),M=require('../src/tide219.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.Tide219Rules,G=R.migration,root=path.join(__dirname,'..'),copy=v=>JSON.parse(JSON.stringify(v));
const saved=g=>g.serialize().expansions127.modules.tide219;
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
const said=(notes,start)=>notes.filter(t=>t.startsWith(start));
function campaign(current=false){const {g}=bootDocument134();if(current)g.startNew('standard','17117','classic','classic',true);else g.startNew('standard','17117');g.campaignIntro132?.skip?.();return g;}
const home=g=>g.frontier.world().home;
// Remplace les hordes de région par celles données, par une sauvegarde validée.
function hordes(g,list){
  const d=g.serialize(),h=home(g);d.worldEvolution.groups=list.map(([dx,dy,count=200,kind='migrating'],i)=>({id:'W'+String(i+1).padStart(4,'0'),kind,count,lost:0,wound:0,fallen:[],injuries:{},contacts:{},x:h.x+dx,y:h.y+dy,a:0,seen:false}));
  d.worldEvolution.serial=list.length+1;assert.equal(g.restoreSave(d),true);
}
function fell(g,n){const d=g.serialize(),h=d.worldEvolution.groups[0];h.fallen=Array.from({length:n},(_,i)=>i);h.lost=n;assert.equal(g.restoreSave(d),true);}
// Sortie simulée : même objet de sortie, position imposée.
function sortie(g,at){const f=g.frontier;g.frontier={...f,active:()=>true,position:()=>({...f.position(),active:true,z:0,car:null,...at})};return()=>{g.frontier=f;};}
const posts=(g,list)=>{g.outposts217={...g.outposts217,roads:()=>list};};
const post=(x,y,guarded=true)=>({id:'P0001',name:'Ferme',x,y,guarded,path:[]});
function alert(g){g.phase='calm';g.phaseTime=.01;g.updateDirector(.05);assert.equal(g.phase,'warning');return g.phaseTime;}
const build=(g,type,n,done=true)=>{for(let i=0;i<n;i++)g.world.buildings.set(9e5+g.world.buildings.size,{id:9e5+g.world.buildings.size,type,dead:false,completed:done,def:C.BUILDINGS[type],x:0,y:0});};

test('marée 219 : règles gelées, état validé strictement, module branché',()=>{
  const frozen=o=>{assert.ok(Object.isFrozen(o));for(const v of Object.values(o))if(v&&typeof v==='object')frozen(v);};frozen(R);
  assert.deepEqual(copy(R),{version:1,cap:20,guard:{types:['watchtower','concreteWatch150'],seconds:2,posts:3},lea:4,outpost:{seconds:3,posts:2},spotted:5,migration:{minDistance:900,sight:550,watch:900,road:.5,cull:.15,floor:8}});
  for(const t of R.guard.types)assert.ok(C.BUILDINGS[t],t);
  assert.deepEqual(M.validate(undefined),{version:1,active:false,horde:null,warning:null});
  const horde={wave:3,group:'W0003',lost:4,by:'commander',side:'north',cut:0},warning={wave:3,gain:9,span:19},good={version:1,active:true,horde,warning};
  assert.deepEqual(M.validate(good,{wave:3}),good);assert.notEqual(M.validate(good).horde,horde);assert.deepEqual(M.validate({...good,horde:{...horde,by:null,side:null}}).horde.by,null);
  for(const patch of [{version:2},{active:1},{active:false},{extra:1},...[{wave:0},{group:'X1'},{lost:-1},{lost:.5},{by:'radio'},{by:null},{side:null},{side:'up'},{cut:NaN},{plus:1}].map(p=>({horde:{...horde,...p}})),...[{wave:4.5},{gain:-1},{gain:99},{span:Infinity},{plus:1}].map(p=>({warning:{...warning,...p}}))])
    assert.throws(()=>M.validate({...good,...patch}),/Marée 219/,JSON.stringify(patch));
  assert.throws(()=>M.validate(good,{wave:2}),/Marée 219/,'une vague à venir est refusée');
  for(const raw of [null,[],{},'219'])assert.throws(()=>M.validate(raw),/Marée 219/);
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
  for(const f of ['src/tide219.js','src/horde-audio219.js'])assert.ok(html.includes(f)&&sw.includes(f),f);
  assert.ok(html.indexOf('src/seasons219.js')<html.indexOf('src/tide219.js'),'les saisons d’abord : elles règlent le préavis du moteur');
});

test('marée 219 : calculs purs — gain plafonné, choix par hachage, retrait borné, cap vers D-17',()=>{
  const none={guards:0,lea:false,outposts:0,spotted:false};
  assert.deepEqual(M.gainOf(none),{rows:[],seconds:0});assert.equal(M.gainOf({...none,guards:2}).seconds,4);assert.equal(M.gainOf({...none,guards:9}).seconds,6);
  assert.equal(M.gainOf({...none,outposts:5}).seconds,6);assert.equal(M.gainOf({guards:9,lea:true,outposts:9,spotted:true}).seconds,R.cap);
  const at={x:0,y:0},h=(id,x,extra={})=>({id,kind:'migrating',count:100,lost:0,x,y:0,...extra});
  const list=[h('W0004',2000),h('W0001',-1500),h('W0002',G.minDistance-1),h('W0003',3000,{kind:'resting'}),h('W0005',3000,{lost:100}),h('horde',3000)];
  const picks=new Set();
  for(const seed of [0,1,42,17117,4294967295])for(let wave=1;wave<9;wave++){const p=M.choose(list,at,seed,wave);assert.ok(['W0001','W0004'].includes(p.id));assert.equal(M.choose(list.slice().reverse(),at,seed,wave).id,p.id);picks.add(p.id);}
  assert.equal(picks.size,2);assert.equal(M.choose(list,at,1,1,'W0001').id,'W0004');assert.equal(M.choose([],at,1,1),null);
  assert.equal(M.cutOf(500,200),30);assert.equal(M.cutOf(5,200),5);assert.equal(M.cutOf(50,9),1);assert.equal(M.cutOf(50,8),0);assert.equal(M.cutOf(0,200),0);
  // Une route qui s'éloigne est prise à rebours : le cap rapproche toujours de D-17.
  for(let i=0;i<24;i++){const a=i*Math.PI/12,road={a:{x:0,y:0},b:{x:Math.cos(a),y:Math.sin(a)}};assert.ok(Math.cos(M.heading({x:1000,y:0},at,road)-Math.PI)>.7);}
  assert.ok(Math.abs(Math.cos(M.heading({x:1000,y:0},at,null))+1)<1e-9);
});

test('marée 219 : préavis gagné au signal seulement, réduit par la saison, sauvegardé',()=>{
  const g=campaign(),notes=watch(g);assert.deepEqual(saved(g),M.fresh());
  const base=alert(g);assert.equal(said(notes,'Préavis gagné').length,0,'personne ne veille : préavis du moteur');assert.equal(g.tide219.warningSpan(),base);
  build(g,'watchtower',2);build(g,'watchtower',3,false);build(g,'concreteWatch150',1);
  assert.equal(alert(g),base+6);assert.deepEqual(said(notes,'Préavis gagné'),['Préavis gagné : +6 s (guet 6 s).']);
  g.updateDirector(.05);assert.equal(said(notes,'Préavis gagné').length,1,'une seule fois');assert.equal(g.tide219.warningSpan(),base+6);
  for(const id of [...g.world.buildings.keys()])if(id>=9e5)g.world.buildings.delete(id);
  const data=copy(g.serialize());assert.deepEqual(data.expansions127.modules.tide219.warning,{wave:1,gain:6,span:base+6});
  assert.equal(g.restoreSave(data),true);assert.equal(g.tide219.warningSpan(),base+6,'la durée survit à la reprise');
  // Le préavis du moteur est déjà réduit par la saison : seules les secondes ajoutées le sont ici.
  build(g,'watchtower',3);const seasons=g.seasons219,native=base;g.seasons219={...seasons,warningFactor:()=>.5};const foggy=alert(g);g.seasons219=seasons;
  assert.equal(foggy,native+3);
});

test('marée 219 : Léa valide et avant-postes ravitaillés comptent ; blessée ou non ravitaillé, non',()=>{
  const g=campaign(),d=g.serialize();d.worldEvolution.companions=[{id:'lea',health:100,order:'follow'}];assert.equal(g.restoreSave(d),true);
  assert.equal(g.tide219.sources().seconds,R.lea);
  const wounds=g.companionWounds219;g.companionWounds219={...wounds,sidelined:id=>id==='lea'};assert.equal(g.tide219.sources().seconds,0);g.companionWounds219=wounds;
  posts(g,[post(0,0),post(1,1),post(2,2),post(3,3,false)]);assert.equal(g.tide219.sources().seconds,R.lea+6);
  posts(g,[post(0,0),post(3,3,false)]);assert.equal(g.tide219.sources().seconds,R.lea+3);
  const radio=g.cityRadio217;g.cityRadio217={...radio,active:()=>false};assert.equal(g.tide219.sources().seconds,R.lea,'sans radio, rien n’est relayé');g.cityRadio217=radio;
});

test('marée 219 : la migration désignée, repérée, change le préavis et le côté, sans tirage ni horde de plus',()=>{
  const g=campaign(),notes=watch(g);hordes(g,[[100,-3000],[-2500,0,200,'resting'],[300,0]]);
  const before=JSON.stringify(g.worldEvolution.snapshot().groups),random=g.random.state;
  g.tide219.sync();assert.deepEqual(g.tide219.horde(),{wave:1,group:'W0001',lost:0,by:null,side:null,cut:0});assert.equal(g.tide219.mark(),null);
  const h=home(g);let back=sortie(g,{x:h.x+100,y:h.y-3000+G.sight+5});g.tide219.sync();assert.equal(g.tide219.horde().by,null,'trop loin');back();
  back=sortie(g,{x:h.x+100,y:h.y-3000+G.sight-5});g.tide219.sync();back();
  assert.equal(g.tide219.horde().by,'commander');assert.equal(g.tide219.horde().side,'north');assert.equal(said(notes,'Vous voyez la migration au nord').length,1);assert.match(notes.at(-1),/frappera d’abord par le nord/);
  g.tide219.sync();assert.equal(said(notes,'Vous voyez').length,1);assert.deepEqual(g.tide219.mark(),{x:h.x+100,y:h.y-3000,wave:1});
  assert.equal(JSON.stringify(g.worldEvolution.snapshot().groups),before,'aucune horde touchée');assert.equal(g.random.state,random,'aucun tirage');
  const data=copy(g.serialize());assert.equal(g.restoreSave(data),true);assert.deepEqual(saved(g),data.expansions127.modules.tide219);
  // Même tirage et même nombre de fronts que le moteur ; le côté de la migration passe en tête (premier échelon).
  for(let k=0;k<12;k++){
    const keep=g.random.state,tide=g.tide219.active();assert.ok(tide);g.phase='warning';g.prepareWave();
    const got=g.fronts.slice(),count=g.wavePlan.fronts;assert.equal(got[0],'north');assert.equal(got.length,count);assert.equal(new Set(got).size,count);assert.notEqual(g.random.state,keep);
  }
  assert.ok(alert(g)>=15);assert.match(said(notes,'Préavis gagné').at(-1),/migration repérée 5 s/);
  // Vague suivante : nouvelle désignation, plus rien de repéré.
  g.wave=2;g.phase='calm';g.tide219.sync();assert.equal(g.tide219.horde().wave,2);assert.equal(g.tide219.horde().by,null);assert.equal(g.tide219.warningSpan(),0);
});

test('marée 219 : un avant-poste ravitaillé repère aussi, et ce qui tombe en région manque à la vague',()=>{
  const g=campaign(),notes=watch(g);hordes(g,[[3000,100]]);const h=home(g);
  posts(g,[post(h.x+3000,h.y+100+G.watch-10,false)]);g.tide219.sync();assert.equal(g.tide219.horde().by,null);
  posts(g,[post(h.x+3000,h.y+100+G.watch-10)]);g.tide219.sync();assert.equal(g.tide219.horde().by,'outpost');assert.equal(g.tide219.horde().side,'east');assert.equal(said(notes,'Ferme signale par radio').length,1);
  const plan=()=>{g.phase='warning';g.prepareWave();return g.wavePlan;};
  const whole=plan().total;fell(g,2);const less=plan();assert.equal(less.total,whole-Math.min(2,M.cutOf(2,whole)));assert.equal(Object.values(less.composition).reduce((a,b)=>a+b,0),less.total);
  g.wave=12;g.phase='calm';g.tide219.sync();const big=plan().total;fell(g,150);const cut=plan();assert.equal(cut.total,big-M.cutOf(148,big));assert.ok(cut.total>=Math.ceil(big*(1-G.cull)));
  alert(g);assert.equal(said(notes,'Migration entamée en région').length,1);assert.equal(g.tide219.horde().cut,big-g.wavePlan.total);assert.equal(g.restoreSave(copy(g.serialize())),true);
});

test('marée 219 : la migration de la Meneuse porte la vague qu’elle mène, et aucune autre',()=>{
  const g=campaign();hordes(g,[[3000,0],[0,3000]]);const abominations=g.regionAbominations219,next=A.nextLed(2,g.world.seed);
  const led=(group,status='roaming')=>{g.regionAbominations219={...abominations,leader:()=>({wave:next,group,status})};};
  for(const id of ['W0001','W0002']){
    led(id);g.wave=next-1;g.phase='calm';g.tide219.sync();assert.notEqual(g.tide219.horde().group,id,'réservée à une autre vague');
    g.wave=next;g.tide219.sync();assert.equal(g.tide219.horde().group,id);
    led(id,'slain');g.wave=next-1;g.tide219.sync();g.wave=next;g.tide219.sync();assert.notEqual(g.tide219.horde().group,id,'abattue : sa migration est dispersée');
  }
  g.regionAbominations219=abominations;
  // Vague menée : le côté reste celui du moteur et de la Meneuse.
  const s=sortie(g,{x:home(g).x+3000,y:home(g).y});led('W0001');g.wave=next-1;g.tide219.sync();g.wave=next;g.tide219.sync();s();g.regionAbominations219=abominations;
  assert.equal(g.tide219.horde().by,'commander');const forecast=g.abominations217;g.abominations217={...forecast,forecast:()=>({side:'north'})};
  let free=false;for(let k=0;k<30;k++){g.phase='warning';g.prepareWave();free=free||g.fronts[0]!=='east';}assert.ok(free,'front non aligné');g.abominations217=forecast;
});

test('marée 219 : en sortie, la migration marche vers D-17 ; une route gardée la guide d’abord',()=>{
  const g=campaign();hordes(g,[[4000,300]]);const h=home(g);g.tide219.sync();
  const away=()=>{const m=g.worldEvolution.overview().groups[0];return Math.hypot(m.x-h.x,m.y-h.y);};
  const run=steps=>{const back=sortie(g,{x:h.x,y:h.y});g.state='playing';g.paused=false;g.activeOverlay=null;const from=away();for(let i=0;i<steps;i++)g.update(.1);back();return from-away();};
  g.zombies=[];g.phaseTime=1e6;const near=run(300);assert.ok(near>5,'rapprochée de '+near+' m');
  assert.equal(g.tide219.steer({id:'W0099',x:0,y:0,a:1.25}),1.25,'autre horde : cap inchangé');
  const roads=g.roads219;let asked=0;g.roads219={...roads,guide:m=>{asked++;return m.a+Math.PI/2;}};const steer=g.tide219;let used=0;g.tide219={...steer,steer:m=>{used++;return steer.steer(m);}};
  run(10);assert.ok(asked>0);assert.equal(used,0,'la route gardée prime');g.roads219=roads;run(10);assert.ok(used>0);
});

test('marée 219 : ancienne campagne inactive, terrain sans changement de côté, fiche en lecture seule',()=>{
  const g=campaign(),notes=watch(g),old=copy(g.serialize());delete old.expansions127.modules.tide219;assert.equal(g.restoreSave(old),true);
  hordes(g,[[0,-3000]]);const d=copy(g.serialize());delete d.expansions127.modules.tide219;g.restoreSave(d);build(g,'watchtower',3);
  g.tide219.sync();assert.deepEqual(saved(g),M.initial());assert.equal(g.tide219.steer({id:'W0001',x:0,y:0,a:.5}),.5);
  alert(g);assert.equal(said(notes,'Préavis gagné').length,0);assert.equal(g.tide219.warningSpan(),0);assert.match(g.tide219.overview().summary,/avant cette règle/);
  const t=campaign(true);if(t.world.terrain217?.sides){
    hordes(t,[[0,-3000]]);const back=sortie(t,{x:home(t).x,y:home(t).y-3000});t.tide219.sync();back();assert.equal(t.tide219.horde().by,'commander');
    t.phase='warning';t.prepareWave();for(const f of t.fronts)assert.ok(C.OpenSiege217.open(t.world.terrain217.sides).includes(f));assert.match(t.tide219.overview().rows[2].value,/dépend du terrain/);
  }
  const before=JSON.stringify(t.serialize().expansions127);t.tide219.overview();assert.equal(JSON.stringify(t.serialize().expansions127),before);assert.deepEqual(t.tide219.actions(),[]);
});
