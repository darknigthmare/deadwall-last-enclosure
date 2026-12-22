'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),S=require('../src/singular219.js'),M=require('../src/remarkable217.js'),G=require('../src/frontier-geometry.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.Singular219Rules,root=path.join(__dirname,'..');
const copy=v=>JSON.parse(JSON.stringify(v));

function campaign(seed='17117'){const {g,doc}=bootDocument134(),notes=[],notify=g.notify.bind(g);g.notify=(m,k)=>{notes.push(String(m));return notify(m,k);};g.startNew('standard',seed);g.campaignIntro132?.skip?.();return{g,doc,notes};}
const saved=g=>g.serialize().expansions127.modules.singular219;
function old(g){const data=copy(g.serialize());delete data.expansions127.modules.singular219;assert.equal(g.restoreSave(data),true);return g;}
const site=(g,id)=>g.frontier.world().pois.find(p=>p.id===id);
// Place le commandant en sortie, à pied, devant la façade du lieu, par une sauvegarde validée.
function enterAt(g,p){
  const base=JSON.stringify(g.serialize());
  for(const d of [3,5,8,12])for(const t of [.5,.2,.8]){
    const data=JSON.parse(base),q=G.global(p,p.w*t,p.h+d);
    Object.assign(data.frontier,{active:true,anchor:{x:data.player.x,y:data.player.y},x:q.x,y:q.y});
    try{if(g.restoreSave(data)!==false)return true;}catch(error){/* point refusé : essai suivant */}
  }
  return false;
}
const step=(g,n=12)=>{for(let i=0;i<n;i++)g.update(.05);};

test('lieux singuliers 219 : règles gelées, table complète, état validé strictement',()=>{
  assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.places)&&Object.isFrozen(R.places.list));
  assert.deepEqual({...R,places:null},{version:1,min:3,max:5,homeClearance:3000,spacing:4000,minArea:200,maxGeneration:8,sight:2500,spot:600,reach:12,places:null});
  assert.equal(Object.hasOwn(R.places,'provisoire'),false,'textes validés, regroupés dans une seule table');
  assert.ok(R.places.list.length>=R.max,'assez d’histoires pour une région');assert.ok(R.spot<R.sight&&R.homeClearance>C.Remarkable217Rules.homeClearance);
  assert.equal(new Set(R.places.list.map(p=>p.id)).size,R.places.list.length);assert.equal(new Set(R.places.list.map(p=>p.name)).size,R.places.list.length);
  for(const p of R.places.list){
    assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.options),p.id);assert.ok(['recit','relais','rouleurs'].includes(p.link),p.id+' : lié au récit ou à une faction');
    for(const text of [p.name,p.trace,p.encounter,p.question])assert.ok(typeof text==='string'&&text.length>8&&text.length<=160,p.id+' : texte court');
    assert.deepEqual(p.options.map(o=>o.id),['a','b'],p.id);
    for(const o of p.options){
      assert.ok(Object.isFrozen(o)&&Object.isFrozen(o.effect),p.id);assert.ok(o.label.length>3&&o.result.length>8);
      assert.ok(Number.isInteger(o.effect.morale)&&o.effect.morale!==0&&Math.abs(o.effect.morale)<=5,p.id+' : moral modeste');
      if(o.effect.carry){assert.ok(C.RESOURCE_KEYS.includes(o.effect.carry.resource));assert.ok(o.effect.carry.amount>0&&o.effect.carry.amount<=12);assert.ok(o.effect.morale<0,p.id+' : ce qu’on emporte se paie');}
      else assert.ok(o.effect.morale>0,p.id);
    }
    assert.equal(p.options.filter(o=>o.effect.carry).length,1,p.id+' : une issue emporte, l’autre laisse');
  }
  const core=fs.readFileSync(path.join(root,'src/core.js'),'utf8');
  assert.ok(core.indexOf('C.Remarkable217Rules=')<core.indexOf('C.Singular219Rules=')&&core.indexOf('C.Singular219Rules=')<core.indexOf('C.Weather193Rules='));
  assert.deepEqual(S.validate(undefined),{version:1,active:false,sighted:[],decided:{}});assert.deepEqual(S.fresh(),{version:1,active:true,sighted:[],decided:{}});
  const ok={version:1,active:true,sighted:['P0001','P0002'],decided:{P0002:'b'}};
  assert.deepEqual(S.validate(ok),ok);assert.notEqual(S.validate(ok),ok);
  const bad=patch=>({...copy(ok),...patch});
  for(const raw of [null,[],'219',{},{version:1,active:true},bad({version:2}),bad({active:1}),bad({extra:1}),bad({sighted:['P0002','P0001']}),bad({sighted:['P0001','P0001']}),bad({sighted:['P1']}),
    bad({sighted:['P0001','P0002','P0003','P0004','P0005','P0006']}),bad({decided:{P0003:'a'}}),bad({decided:{P0001:'c'}}),bad({decided:[]}),bad({decided:null}),
    {version:1,active:false,sighted:['P0001'],decided:{}}])assert.throws(()=>S.validate(raw),/Lieux singuliers 219/);
  assert.equal(S.price(R.places.list[0].options[0]),'moral −3 · 10 nourriture dans le sac');assert.equal(S.price(R.places.list[0].options[1]),'moral +4');
});

test('lieux singuliers 219 : sélection pure — trois à cinq lieux lointains, espacés, jamais remarquables, rien d’écrit dans le monde',()=>{
  const {g}=campaign(),w=g.frontier.world(),before=JSON.stringify(w.pois.map(p=>[p.id,p.name,p.x,p.y,p.w,p.h]));
  const list=S.select(w);assert.ok(Object.isFrozen(list));assert.equal(S.select(w),list,'gardé par monde');
  assert.equal(list.length,S.countFor(w.seed));assert.ok(list.length>=R.min&&list.length<=R.max);
  const remarkable=new Set(M.select(w).map(e=>e.id));
  for(const e of list){
    const p=site(g,e.id);assert.ok(p&&Object.isFrozen(e));assert.equal(e.name,p.name,'le lieu garde son nom d’origine');assert.equal(e.x,p.x);assert.equal(e.y,p.y);
    assert.ok(Math.hypot(e.x-w.home.x,e.y-w.home.y)>=R.homeClearance,e.id+' : loin de D-17');assert.ok(p.w*p.h>=R.minArea);
    assert.ok(!remarkable.has(e.id),'jamais un lieu remarquable');assert.ok(R.places.list.includes(e.place));
  }
  for(let i=0;i<list.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(list[i].x-list[j].x,list[i].y-list[j].y)>=R.spacing,'espacés');
  assert.equal(new Set(list.map(e=>e.place.id)).size,list.length,'une histoire par lieu');
  assert.equal(JSON.stringify(w.pois.map(p=>[p.id,p.name,p.x,p.y,p.w,p.h])),before,'aucun lieu modifié');
  for(const seed of [0,1,42,17117,84329,967313470,1947648717,4294967295]){const n=S.countFor(seed);assert.ok(n>=R.min&&n<=R.max);assert.equal(n,S.countFor(seed));}
  assert.ok(new Set([0,1,2,3,4,5,6,7,8,9,10,11].map(S.countFor)).size>1,'le nombre varie avec la graine');
  // Même graine, mêmes lieux, mêmes histoires ; monde illisible ou sans bord : aucun.
  const again=campaign();assert.deepEqual(S.select(again.g.frontier.world()),list);
  assert.deepEqual(S.select(null),[]);assert.deepEqual(S.select({seed:1,pois:[]}),[]);
  assert.deepEqual(S.select({seed:1,home:{x:0,y:0},extent:()=>({bounded:false}),pois:w.pois}),[],'aucun lieu singulier en monde sans bord');
  // Depuis la cité : rien de repéré, aucun nom livré.
  assert.equal(g.singular219.active(),true);const views=g.singular219.list();assert.equal(views.length,list.length);
  assert.ok(views.every(v=>!v.sighted&&v.title===null&&v.trace===null&&v.link===null&&v.decided===null));
  assert.deepEqual(g.singular219.actions(),[]);assert.deepEqual(g.singular219.decisions(),[]);assert.deepEqual(saved(g),S.fresh());
});

test('lieux singuliers 219 : repéré en sortie, décision sur place une seule fois, prix annoncé ; sauvegarde et ancienne campagne',()=>{
  const {g,notes}=campaign(),w=g.frontier.world(),api=g.singular219;
  let e=null;for(const c of S.select(w)){if(enterAt(g,site(g,c.id))){e=c;break;}}
  assert.ok(e,'un lieu singulier accessible à pied');g.togglePause?.(false);
  assert.deepEqual(saved(g).sighted,[],'la reprise seule ne repère rien');
  assert.match(api.decideQuote('P9999','a').reason,/inconnus/);assert.match(api.decideQuote(e.id,'z').reason,/inconnus/);
  step(g);
  assert.deepEqual(saved(g).sighted,[e.id]);assert.ok(notes.some(m=>m.startsWith('Lieu singulier repéré : '+e.place.name+' ('+e.name+'). ')));
  const v=api.list().find(x=>x.id===e.id);assert.equal(v.sighted,true);assert.equal(v.title,e.place.name);assert.equal(v.trace,e.place.trace);assert.equal(v.link,e.place.link);
  const told=notes.length;step(g,30);assert.equal(notes.filter(m=>m.startsWith('Lieu singulier repéré')).length,1,'annoncé une seule fois');assert.ok(notes.length>=told);
  // Les deux issues sont proposées avec leur prix ; rien n'est appliqué avant le choix.
  const acts=api.actions().filter(a=>a.id.startsWith('decide-'+e.id+'-'));assert.deepEqual(acts.map(a=>a.id),['decide-'+e.id+'-a','decide-'+e.id+'-b']);
  for(const[i,a]of acts.entries()){assert.equal(a.disabled,false,a.reason);assert.ok(a.description.includes(e.place.question)&&a.description.includes('Prix : '+S.price(e.place.options[i])));}
  const take=e.place.options.find(o=>o.effect.carry),leave=e.place.options.find(o=>!o.effect.carry);
  // Sac trop plein : l'issue qui emporte est refusée, rien ne change.
  const room=g.player.carryCapacity-C.bagTotal(g.player.carry),bag={...g.player.carry};
  g.player.carry.wood+=room-1;assert.match(api.decideQuote(e.id,take.id).reason,/Sac trop plein/);assert.equal(api.decide(e.id,take.id).ok,false);g.player.carry.wood=bag.wood;
  assert.deepEqual(saved(g).decided,{});
  g.morale=50;const stock={...g.resources},rng=g.random.state;
  const done=api.decide(e.id,take.id);assert.deepEqual(done,{ok:true,morale:take.effect.morale,carry:{...take.effect.carry}});
  assert.equal(g.morale,50+take.effect.morale);assert.equal(g.player.carry[take.effect.carry.resource],bag[take.effect.carry.resource]+take.effect.carry.amount);
  assert.deepEqual(g.resources,stock,'le stock de la cité n’est pas touché');assert.equal(g.random.state,rng,'aucun tirage');
  assert.deepEqual(saved(g),{version:1,active:true,sighted:[e.id],decided:{[e.id]:take.id}});
  assert.deepEqual(api.decisions(),[{id:e.id,place:e.place.id,link:e.place.link,option:take.id}]);
  // Une seule décision : l'autre issue est fermée, rien ne se rejoue.
  assert.match(api.decideQuote(e.id,leave.id).reason,/déjà prise/);assert.equal(api.decide(e.id,leave.id).ok,false);assert.equal(api.decide(e.id,take.id).ok,false);
  assert.equal(g.morale,50+take.effect.morale);assert.deepEqual(api.actions().filter(a=>a.id.startsWith('decide-'+e.id)),[]);
  assert.match(api.overview().rows.find(r=>r.label===e.place.name).value,/Décision prise : /);
  // Sauvegarde et reprise.
  const data=copy(g.serialize());assert.equal(g.restoreSave(copy(data)),true);step(g);
  assert.deepEqual(saved(g),data.expansions127.modules.singular219);assert.equal(notes.filter(m=>m.startsWith('Lieu singulier repéré')).length,1,'la reprise ne rejoue rien');
  // Sauvegarde forgée : décision sans repérage refusée, monde gardé.
  const forged=copy(data);forged.expansions127.modules.singular219={version:1,active:true,sighted:[],decided:{[e.id]:'a'}};
  const world=g.world;assert.throws(()=>g.restoreSave(forged),/Lieux singuliers 219/);assert.equal(g.world,world);
  // Ancienne campagne : aucun lieu singulier, aucune action, jamais activée.
  old(g);assert.deepEqual(saved(g),S.initial());assert.equal(api.active(),false);assert.deepEqual(api.list(),[]);assert.deepEqual(api.actions(),[]);assert.deepEqual(api.decisions(),[]);
  assert.match(api.decideQuote(e.id,'a').reason,/pas de lieux singuliers/);assert.match(api.overview().summary,/commencé avant cette règle/);
  step(g,30);assert.deepEqual(saved(g),S.initial());
});

test('lieux singuliers 219 : l’issue qui laisse remonte le moral sans rien charger ; hors du lieu, aucune décision',()=>{
  const {g}=campaign(),w=g.frontier.world(),api=g.singular219,list=S.select(w);
  // Depuis la cité : la décision se prend sur place.
  assert.match(api.decideQuote(list[0].id,'a').reason,/sur place, à pied/);
  let e=null;for(const c of list){if(enterAt(g,site(g,c.id))){e=c;break;}}
  assert.ok(e);g.togglePause?.(false);step(g);
  const leave=e.place.options.find(o=>!o.effect.carry),bag={...g.player.carry};g.morale=98;
  assert.equal(api.decide(e.id,leave.id).ok,true);assert.equal(g.morale,100,'moral borné à 100');assert.deepEqual(g.player.carry,bag);
  assert.deepEqual(saved(g).decided,{[e.id]:leave.id});
});

test('lieux singuliers 219 : repères dessinés sans rien modifier ; module branché sans effet de bord',()=>{
  const {g}=campaign(),api=g.singular219,w=g.frontier.world(),first=S.select(w)[0];
  const calls=[],c=new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:40}):(...a)=>{calls.push(k);}});
  const before=JSON.stringify(g.serialize().expansions127.modules);
  // Atlas : caméra centrée sur le lieu ; vu de loin seulement s'il est à portée de vue, donc rien depuis la cité.
  const cam={width:800,height:600,scale:.1,screen:(x,y)=>({x:400+(x-first.x)*.1,y:300+(y-first.y)*.1})};
  api.drawAtlas(c,cam);assert.equal(calls.length>=2,true,'save et restore au moins');assert.ok(!calls.includes('fillText'),'aucun nom livré depuis la cité, hors de vue');
  assert.equal(JSON.stringify(g.serialize().expansions127.modules),before,'le dessin n’écrit rien');
  assert.doesNotThrow(()=>api.drawRegion());assert.doesNotThrow(()=>api.drawAtlas(null,cam));assert.doesNotThrow(()=>api.drawAtlas(c,null));
  const read=file=>fs.readFileSync(path.join(root,file),'utf8'),src=read('src/singular219.js');
  assert.doesNotMatch(src,/Math\.random|setTimeout|setInterval|Date\.now|\.random\b/);
  assert.doesNotMatch(src,/\.resources\[/,'le stock de la cité n’est jamais touché');
  const html=read('index.html');assert.ok(html.indexOf('src/remarkable217.js')<html.indexOf('src/singular219.js'));
  assert.ok(read('sw.js').includes('"src/singular219.js"'));
  const kit=read('src/expansion-kit.js');assert.ok(kit.includes("'singular219'")&&kit.indexOf("'singular219'")<kit.indexOf("'openworld217','balance217','breach217']"));
  const ui=read('src/expansion-ui.js');assert.ok(ui.includes("singular219:'singular219'")&&ui.includes("singular219:'Lieux singuliers'"));
  assert.equal(g.expansions.get('singular219').title,'Lieux singuliers');
});
