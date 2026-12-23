'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),S=require('../src/singular219.js'),M=require('../src/remarkable217.js'),G=require('../src/frontier-geometry.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.Singular219Rules,root=path.join(__dirname,'..');
const copy=v=>JSON.parse(JSON.stringify(v));

function campaign(seed='17117'){const {g,doc}=bootDocument134(),notes=[],notify=g.notify.bind(g);g.notify=(m,k)=>{notes.push(String(m));return notify(m,k);};g.startNew('standard',seed);g.campaignIntro132?.skip?.();return{g,doc,notes};}
const saved=g=>g.serialize().expansions127.modules.singular219;
function old(g){
  const data=copy(g.serialize()),w=g.frontier.world();delete data.expansions127.modules.singular219;
  // Une campagne d'avant la menace n'a pas d'infecté en plus dans ses registres.
  for(const book of [data.frontier.enemies,data.frontier.tracks])for(const id of Object.keys(book)){const[p,n]=id.split(':e'),s=n&&w.site(p);if(s&&+n>=w.threatCount(s)+(M.extra(w,s)||0))delete book[id];}
  data.frontier.kills=Object.values(data.frontier.enemies).filter(h=>h===0).length;
  assert.equal(g.restoreSave(data),true);return g;}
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
// Occupants du lieu et infectés de sa menace, tous abattus, par une sauvegarde validée.
function purge(g,id){
  const w=g.frontier.world(),p=w.site(id),d=g.serialize(),n=w.threatCount(p)+S.guests(w,p);
  for(let i=0;i<n;i++){d.frontier.enemies[id+':e'+i]=0;delete d.frontier.tracks[id+':e'+i];}
  d.frontier.kills=Object.values(d.frontier.enemies).filter(h=>h===0).length;assert.equal(g.restoreSave(d),true);g.togglePause?.(false);
}
const step=(g,n=12)=>{for(let i=0;i<n;i++)g.update(.05);};

test('lieux singuliers 219 : règles gelées, table complète, état validé strictement',()=>{
  assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.places)&&Object.isFrozen(R.places.list));
  const {close,regard,open,threats,...first}=R;assert.deepEqual({close,regard:{...regard},open:{...open}},{close:5.5,regard:{a:-1,b:1},open:{first:5000,step:1600,jitter:800}});
  assert.deepEqual({...first,places:null},{version:1,min:3,max:5,homeClearance:3000,spacing:4000,minArea:200,maxGeneration:8,sight:2500,spot:600,reach:12,places:null});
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
  assert.deepEqual(S.validate(undefined),{version:1,active:false,sighted:[],decided:{}});assert.deepEqual(S.fresh(),{version:1,active:true,sighted:[],decided:{},stakes:true,told:[]});
  const ok={version:1,active:true,sighted:['P0001','P0002'],decided:{P0002:'b'}};
  assert.deepEqual(S.validate(ok),ok);assert.notEqual(S.validate(ok),ok);
  const bad=patch=>({...copy(ok),...patch});
  for(const raw of [null,[],'219',{},{version:1,active:true},bad({version:2}),bad({active:1}),bad({extra:1}),bad({sighted:['P0002','P0001']}),bad({sighted:['P0001','P0001']}),bad({sighted:['P1']}),
    bad({sighted:['P0001','P0002','P0003','P0004','P0005','P0006']}),bad({decided:{P0003:'a'}}),bad({decided:{P0001:'c'}}),bad({decided:[]}),bad({decided:null}),
    {version:1,active:false,sighted:['P0001'],decided:{}}])assert.throws(()=>S.validate(raw),/Lieux singuliers 219/);
  // Deuxième tranche : clés facultatives, ensemble ; les lieux de canton viennent avec elles, sans mélange.
  const cantons=n=>Array.from({length:n},(_,i)=>'K'+(i+1)+'_4:site:0');
  for(const good of [{...ok,stakes:true,told:['P0002']},{...ok,stakes:true,told:[]},{...ok,stakes:true,told:[],sighted:cantons(R.places.list.length),decided:{}}])assert.deepEqual(S.validate(good),good);
  for(const raw of [{...ok,stakes:true},{...ok,told:[]},{...ok,stakes:false,told:[]},{...ok,stakes:true,told:['P0001']},{...ok,stakes:true,told:['P0002','P0002']},{...S.initial(),stakes:true,told:[]},{...ok,sighted:cantons(2),decided:{}},
    {...ok,stakes:true,told:[],sighted:['K1_4:site:0','P0001'],decided:{}},{...ok,stakes:true,told:[],sighted:cantons(R.places.list.length+1).sort(),decided:{}}])assert.throws(()=>S.validate(raw),/Lieux singuliers 219/,JSON.stringify(raw));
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
  // Le danger du lieu d'abord : ses infectés abattus, la décision s'ouvre.
  purge(g,e.id);step(g);assert.match(api.list().find(x=>x.id===e.id).danger,/plus aucun des infectés du lieu n’est debout/);
  // Les deux issues sont proposées avec leur prix ; rien n'est appliqué avant le choix.
  const acts=api.actions().filter(a=>a.id.startsWith('decide-'+e.id+'-'));assert.deepEqual(acts.map(a=>a.id),['decide-'+e.id+'-a','decide-'+e.id+'-b']);
  for(const[i,a]of acts.entries()){assert.equal(a.disabled,false,a.reason);assert.ok(a.description.includes(e.place.question)&&a.description.includes('Prix : '+S.price(e.place.options[i])));assert.ok(a.description.includes(R.threats[e.place.id].sign),'le danger est dit avant de choisir');}
  const take=e.place.options.find(o=>o.effect.carry),leave=e.place.options.find(o=>!o.effect.carry);
  // Sac trop plein : l'issue qui emporte est refusée, rien ne change.
  const room=g.player.carryCapacity-C.bagTotal(g.player.carry),bag={...g.player.carry};
  g.player.carry.wood+=room-1;assert.match(api.decideQuote(e.id,take.id).reason,/Sac trop plein/);assert.equal(api.decide(e.id,take.id).ok,false);g.player.carry.wood=bag.wood;
  assert.deepEqual(saved(g).decided,{});
  g.morale=50;const stock={...g.resources},rng=g.random.state;
  const done=api.decide(e.id,take.id);assert.deepEqual(done,{ok:true,morale:take.effect.morale,carry:{...take.effect.carry}});
  assert.equal(g.morale,50+take.effect.morale);assert.equal(g.player.carry[take.effect.carry.resource],bag[take.effect.carry.resource]+take.effect.carry.amount);
  assert.deepEqual(g.resources,stock,'le stock de la cité n’est pas touché');assert.equal(g.random.state,rng,'aucun tirage');
  assert.deepEqual(saved(g),{version:1,active:true,sighted:[e.id],decided:{[e.id]:take.id},stakes:true,told:e.place.link==='rouleurs'?[]:[e.id]});
  assert.deepEqual(api.decisions(),[{id:e.id,place:e.place.id,link:e.place.link,option:take.id}]);
  // Une seule décision : l'autre issue est fermée, rien ne se rejoue.
  assert.match(api.decideQuote(e.id,leave.id).reason,/déjà prise/);assert.equal(api.decide(e.id,leave.id).ok,false);assert.equal(api.decide(e.id,take.id).ok,false);
  assert.equal(g.morale,50+take.effect.morale);assert.deepEqual(api.actions().filter(a=>a.id.startsWith('decide-'+e.id)),[]);
  assert.match(api.overview().rows.find(r=>r.label===e.place.name).value,/Décision prise : /);
  // Sauvegarde et reprise.
  const data=copy(g.serialize());assert.equal(g.restoreSave(copy(data)),true);step(g);
  assert.deepEqual(saved(g),data.expansions127.modules.singular219);assert.equal(notes.filter(m=>m.startsWith('Lieu singulier repéré')).length,1,'la reprise ne rejoue rien');
  // Sauvegarde forgée : décision sans repérage refusée, monde gardé.
  const forged=copy(data);forged.expansions127.modules.singular219={version:1,active:true,sighted:[],decided:{[e.id]:'a'},stakes:true,told:[]};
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
  assert.ok(e);g.togglePause?.(false);step(g);purge(g,e.id);step(g);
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

test('lieux singuliers 219 : à chaque lieu son danger, dit par sa trace, fait d’infectés ordinaires ou de contraintes',()=>{
  const T=R.threats;assert.equal(T.provisoire,true,'textes à valider');assert.deepEqual(Object.keys(T).filter(k=>k!=='provisoire').sort(),R.places.list.map(p=>p.id).sort());
  const rules=new Set();
  for(const p of R.places.list){
    const t=T[p.id];assert.ok(Object.isFrozen(t)&&t.sign.length>20&&t.sign.length<=160,p.id);assert.ok(Object.keys(t).every(k=>['sign','guests','noise','closed'].includes(k)),p.id+' : ni points de vie ni dégât');
    assert.ok(t.guests||t.noise||t.closed,p.id);if(t.guests)assert.ok(t.guests>=1&&t.guests<=10);if(t.noise)assert.ok(t.noise<=400);if(t.closed)assert.ok(t.closed<R.spot/4);
    rules.add(JSON.stringify([t.guests,t.noise,t.closed]));
  }
  assert.equal(rules.size,R.places.list.length,'aucun danger en double');
});

// Sortie imposée devant un lieu, contacts choisis : le reste du moteur est réel.
function sortie(g,e,extra={}){const f=g.frontier,{contacts=[],...pose}=extra;g.frontier={...f,active:()=>true,contacts:()=>contacts,position:()=>({...f.position(),active:true,x:e.x,y:e.y,z:0,inside:null,car:null,...pose})};return()=>{g.frontier=f;};}
const place=(g,id)=>S.select(g.frontier.world()).find(e=>e.place.id===id);

test('lieux singuliers 219 : infectés du lieu réels et comptés, chicane, bruit, et relation de faction dite avant le choix',()=>{
  // Graine 42 : relais muet, citerne, péage, infirmerie.
  const {g,notes}=campaign('42'),w=g.frontier.world(),api=g.singular219,F=g.factions217,site=id=>w.site(id);g.togglePause?.(false);
  for(const e of S.select(w))assert.equal(S.guests(w,site(e.id)),R.threats[e.place.id].guests,e.place.id);
  assert.equal(w.pois.filter(p=>S.guests(w,p)>0).length,S.select(w).length,'aucun autre lieu');
  // Sur place : le moteur de sortie pose les infectés du lieu, à leur santé ordinaire, et la sauvegarde les accepte.
  const inf=place(g,'infirmerie'),p=site(inf.id),total=w.threatCount(p)+R.threats.infirmerie.guests;
  assert.equal(g.remarkable217.nestExtra(w,p),R.threats.infirmerie.guests);
  const kill=g.serialize();kill.frontier.enemies[p.id+':e'+(total-1)]=0;kill.frontier.kills=Object.values(kill.frontier.enemies).filter(h=>h===0).length;assert.equal(g.restoreSave(copy(kill)),true,'le dernier infecté du lieu, abattu, se sauvegarde');
  const over=copy(kill);over.frontier.enemies[p.id+':e'+total]=0;over.frontier.kills++;assert.throws(()=>g.restoreSave(over),/Menace régionale/);
  const first=copy(kill);delete first.expansions127.modules.singular219.stakes;delete first.expansions127.modules.singular219.told;assert.throws(()=>g.restoreSave(first),/Menace régionale/,'campagne d’avant la menace : le lieu garde ses occupants');
  assert.ok(enterAt(g,p));g.togglePause?.(false);step(g,4);
  const seen=g.frontier.contacts().filter(e=>e.poi===p.id);assert.ok(seen.length>0);for(const e of seen)assert.ok(e.hp<=e.maxHealth&&e.maxHealth<=Math.max(...Object.values(C.BiomeRules135.enemies).map(x=>x.health)),'santé ordinaire');
  assert.ok(notes.some(m=>m.startsWith('Lieu singulier repéré : L’Infirmerie de fortune')&&m.includes(R.threats.infirmerie.sign)&&m.includes('infectés de plus sur place')),'annoncé dès le repérage');
  // Un infecté tout près et en vue : pas de décision.
  let back=sortie(g,inf,{contacts:[{x:inf.x+1,y:inf.y,z:0,hp:40}]});const real=g.frontier.world;g.frontier={...g.frontier,world:()=>({...w,line:()=>true})};
  assert.match(api.decideQuote(inf.id,'b').reason,/infecté est en vue/);g.frontier={...g.frontier,world:real};back();
  // Péage : l'approche est fermée aux véhicules, jamais à pied, jamais pour repartir ; ouverte une fois la décision prise.
  const peage=place(g,'peage'),near=peage.radius+R.threats.peage.closed-2;
  assert.equal(api.driveFactor(peage.x-near,peage.y,1,0),0);assert.equal(api.driveFactor(peage.x-near,peage.y,-1,0),1);assert.equal(api.driveFactor(peage.x-near-4,peage.y,1,0),1);
  assert.equal(g.regionAbominations219.driveFactor(peage.x-near,peage.y,1,0),0,'lu par le moteur de sortie');
  const edge=peage.radius+R.threats.peage.closed,box={l:peage.x-edge-4,r:peage.x+edge+4,t:peage.y-edge-4,b:peage.y+edge+4},line=()=>api.depthEntries({z:0},box);
  assert.ok(line().length>=4&&line().every(o=>o.id.startsWith('chicane:'+peage.id)&&o.depth>=box.t&&o.depth<=box.b),'la limite des véhicules se voit au sol');assert.deepEqual(api.depthEntries({z:1},box),[]);
  back=sortie(g,{x:peage.x-near,y:peage.y},{car:{driving:true,x:0,y:0,a:0}});api.tick();api.tick();back();assert.equal(notes.filter(m=>/chicane barre l’accès/.test(m)).length,1);
  // Rouleurs jamais rencontrés : l'annonce ne dit pas s'ils existent ; le cran attend.
  const text=(e,o)=>{const b=sortie(g,e);api.tick();const d=api.actions().find(a=>a.id==='decide-'+e.id+'-'+o).description;b();return d;};
  assert.match(text(peage,'a'),/relation avec les Rouleurs, s’ils tiennent encore la route : un cran moins bien à la première rencontre/);
  const absent=g.factions219;g.factions219={...absent,present:id=>id!=='rouleurs'};assert.match(text(peage,'a'),/s’ils tiennent encore la route/,'même texte pour une faction absente de la graine');
  back=sortie(g,peage);assert.equal(api.decide(peage.id,'a').ok,true);back();for(let i=0;i<4;i++)api.tick();assert.deepEqual(saved(g).told,[],'en attente, sans un mot');g.factions219=absent;
  assert.equal(notes.filter(m=>/Rouleurs savent|Relation avec les Rouleurs/.test(m)).length,0);assert.equal(api.driveFactor(peage.x-near,peage.y,1,0),1);
  assert.deepEqual(line(),[],'la chicane disparaît avec la décision');
  // Première rencontre : la nouvelle a couru.
  const met=g.serialize();Object.assign(met.expansions127.modules.factions217,{spotted:true,returns:1});assert.equal(g.restoreSave(met),true);
  assert.equal(F.reputation('rouleurs'),0);api.tick();assert.equal(F.reputation('rouleurs'),-1);assert.equal(notes.filter(m=>m.startsWith('La nouvelle a couru (Le Péage des Rouleurs) : les Rouleurs savent')).length,1);
  assert.deepEqual(saved(g).told,[peage.id]);api.tick();assert.equal(F.reputation('rouleurs'),-1,'une seule fois');assert.match(F.lastAffair('rouleurs'),/un de leurs lieux vidé/);
  // Relais, toujours connus : effet immédiat, et le bruit part du lieu.
  const mute=place(g,'relais-muet'),was=F.reputation('relais'),heard=[],E=g.worldEvolution;
  assert.match(text(mute,'b'),/relation avec les Relais : un cran mieux\./);
  g.worldEvolution={...E,hear:(q,r)=>heard.push([Math.round(q.x-mute.x),r])};back=sortie(g,mute);assert.equal(api.decide(mute.id,'b').ok,true);back();g.worldEvolution=E;
  assert.equal(F.reputation('relais'),was+1);assert.deepEqual(heard,[[0,R.threats['relais-muet'].noise]]);assert.ok(notes.some(m=>m.startsWith('Relation avec les Relais — ')));
  // Rouleurs partis ou détruits : dit avant le choix, sans effet.
  const cit=place(g,'citerne'),gone=g.serialize();Object.assign(gone.expansions127.modules.factions217,{fate:'destroyed'});assert.equal(g.restoreSave(gone),true);
  assert.match(text(cit,'b'),/les Rouleurs ne sont plus : sans effet/);back=sortie(g,cit);assert.equal(api.decide(cit.id,'b').ok,true);back();assert.equal(F.reputation('rouleurs'),-1);
  // Lieu lié au seul récit : aucune faction citée.
  assert.doesNotMatch(text(inf,'a'),/relation/);
  const data=copy(g.serialize());assert.equal(g.restoreSave(copy(data)),true);assert.deepEqual(saved(g),data.expansions127.modules.singular219);
  // Avant-poste tenu : ses gens ont fait la place.
  const O=g.outposts217;g.outposts217={...O,active:()=>true,posts:()=>[{id:inf.id}]};assert.equal(api.guests(w,p),0);g.outposts217=O;assert.equal(api.guests(w,p),R.threats.infirmerie.guests);
});

test('lieux singuliers 219 : monde sans bord — un lieu par histoire, sélection pure et indépendante de l’ordre de lecture, monde intact',()=>{
  const W=globalThis.DeadwallWorldSites217||require('../src/world-sites217.js');
  for(const seed of [42,17117]){
    const w=W.create(seed,{}),slots=S.slots(w);assert.equal(M.isOpen(w),true);assert.equal(slots.length,R.places.list.length);assert.deepEqual(S.known(w),[],'rien n’est lu d’avance');
    const digest=x=>JSON.stringify([[0,0],[4,4],[-5,3]].map(([cx,cy])=>x.placesOf(cx,cy).map(p=>[p.id,p.name,p.x,p.y,p.w,p.h,p.occupation]))),before=digest(W.create(seed,{}));
    let reads=0;for(const s of slots){for(let i=0;i<9&&!s.done;i++){assert.equal(S.advance(w,s,[]),true);reads++;}}
    assert.ok(reads<=9*slots.length);const list=S.known(w);assert.ok(list.length>=6,'graine '+seed+' : '+list.length+' lieux');
    for(const e of list){const p=w.site(e.id);assert.equal(e.name,p.name);assert.equal(M.kindOf(p),null,'jamais remarquable');assert.ok(Math.hypot(e.x-w.home.x,e.y-w.home.y)>=R.homeClearance);assert.equal(S.guests(w,p),R.threats[e.place.id].guests);}
    for(let i=0;i<list.length;i++)for(let j=0;j<i;j++)assert.ok(Math.hypot(list[i].x-list[j].x,list[i].y-list[j].y)>=R.spacing);
    assert.equal(new Set(list.map(e=>e.place.id)).size,list.length);
    // Autre monde de la même graine, lieux demandés un à un dans l'ordre inverse.
    const again=W.create(seed,{});for(const e of list.slice().reverse())assert.deepEqual(S.entryAt(again,e.id),e);
    assert.equal(S.entryAt(again,'K0_0:site:0'),null);assert.equal(digest(w),before,'monde identique');
  }
});

test('lieux singuliers 219 : campagne en monde sans bord — repéré, dangereux, décidé, sauvegardé ; campagne d’avant : aucun',()=>{
  const {bootDocument134:boot}=require('../scripts/qa-startup134.cjs'),{g}=boot(),notes=[],notify=g.notify.bind(g);g.notify=(m,k)=>{notes.push(String(m));return notify(m,k);};
  assert.notEqual(g.startNew('standard','17117','classic','balanced',true,undefined,true),false);g.campaignIntro132?.skip?.();
  const w=g.frontier.world(),api=g.singular219,K=globalThis.DeadwallWorldCantons217;assert.equal(M.isOpen(w),true);assert.deepEqual(api.list(),[]);assert.match(api.overview().summary,/compte 8 lieux singuliers/);
  let e=null;
  for(const s of S.slots(w)){
    while(!s.done)S.advance(w,s,[]);if(!s.entry)continue;const p=w.site(s.entry.id),base=JSON.stringify(g.serialize());
    for(const d of [3,5,8,12]){const data=JSON.parse(base),q=G.global(p,p.w*.5,p.h+d),c=K.at(q.x,q.y),id=K.id(c.cx,c.cy);Object.assign(data.frontier,{active:true,anchor:{x:data.player.x,y:data.player.y},x:q.x,y:q.y});if(!data.frontier.cantons.includes(id))data.frontier.cantons.push(id);
      try{if(g.restoreSave(data)!==false){e=s.entry;break;}}catch(error){/* point refusé */}}
    if(e)break;
  }
  assert.ok(e,'un lieu accessible');g.togglePause?.(false);step(g,24);
  assert.deepEqual(saved(g).sighted,[e.id]);assert.ok(notes.some(m=>m.startsWith('Lieu singulier repéré : '+e.place.name)&&m.includes(R.threats[e.place.id].sign)));
  assert.ok(g.frontier.contacts().some(x=>x.poi===e.id),'le lieu est habité');
  const back=sortie(g,e);assert.equal(api.decide(e.id,'b').ok,true);back();
  const data=copy(g.serialize());assert.equal(g.restoreSave(copy(data)),true);step(g,4);assert.deepEqual(saved(g).decided,{[e.id]:'b'});assert.equal(saved(g).sighted.length,1);
  const early=copy(data);early.expansions127.modules.singular219={version:1,active:true,sighted:[],decided:{}};early.frontier.enemies={};early.frontier.tracks={};early.frontier.kills=0;
  try{if(g.restoreSave(early)!==false){step(g,12);assert.deepEqual(api.list(),[]);assert.deepEqual(saved(g).sighted,[]);}}catch(error){assert.match(error.message,/Compteur|compteur/);}
});

test('lieux singuliers 219 : minicarte — mêmes lieux que l’atlas, jamais un lieu hors de vue, et rien d’écrit',()=>{
  const {g}=campaign(),api=g.singular219,w=g.frontier.world(),e=S.select(w)[0],calls=[],c=new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>{calls.push([k,...a]);},set:(t,k,v)=>(t[k]=v,true)});
  const mctx=g.mctx,minimap=g.minimap;g.mctx=c;g.minimap={width:180,height:180};const before=JSON.stringify(g.serialize().expansions127.modules);
  try{
    api.drawMinimap();assert.equal(calls.length,0,'pas de repère depuis la cité');
    let back=sortie(g,{x:e.x-60,y:e.y});api.drawMinimap();back();const at=calls.find(x=>x[0]==='moveTo');assert.ok(Math.abs(at[1]-(90+60*180/320))<1e-6);assert.equal(calls.filter(x=>x[0]==='fill').length,1);
    calls.length=0;back=sortie(g,{x:e.x-R.sight-900,y:e.y});if(!S.select(w).some(o=>Math.hypot(o.x-e.x+R.sight+900,o.y-e.y)<=R.sight)){api.drawMinimap();assert.equal(calls.length,0);}back();
  }finally{g.mctx=mctx;g.minimap=minimap;}
  assert.equal(JSON.stringify(g.serialize().expansions127.modules),before);
});
