'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),P=require('../src/site-prizes219.js'),M=require('../src/remarkable217.js'),G=require('../src/frontier-geometry.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.SitePrizes219Rules,root=path.join(__dirname,'..'),T=b=>globalThis.DeadwallTactics.footprint(b);
const copy=v=>JSON.parse(JSON.stringify(v));

function campaign(seed='17117'){const {g,doc}=bootDocument134(),notes=[],notify=g.notify.bind(g);g.notify=(m,k)=>{notes.push(String(m));return notify(m,k);};g.startNew('standard',seed);g.campaignIntro132?.skip?.();return{g,doc,notes};}
const saved=g=>g.serialize().expansions127.modules.sitePrizes219;
function old(g){const data=copy(g.serialize());delete data.expansions127.modules.sitePrizes219;assert.equal(g.restoreSave(data),true);return g;}
// Reprend la campagne avec un état de trouvailles préparé (registre seulement : aucun stock n'est donné).
function withState(g,state){const data=copy(g.serialize());data.expansions127.modules.sitePrizes219=state;assert.equal(g.restoreSave(data),true);g.togglePause?.(false);return g;}
const site=(g,id)=>g.frontier.world().pois.find(p=>p.id===id);
// Place le commandant en sortie, à pied, devant la façade du lieu, par une sauvegarde validée.
function enterAt(g,p){
  const base=JSON.stringify(g.serialize());
  for(const d of [3,5,8,12,20,30])for(const t of [.5,.2,.8]){
    const data=JSON.parse(base),q=G.global(p,p.w*t,p.h+d);
    Object.assign(data.frontier,{active:true,anchor:{x:data.player.x,y:data.player.y},x:q.x,y:q.y});
    try{if(g.restoreSave(data)!==false)return true;}catch(error){/* point refusé : essai suivant */}
  }
  return false;
}
const step=(g,n=12)=>{for(let i=0;i<n;i++)g.update(.05);};
const kill=(g,v)=>{for(let i=0;i<v.nest;i++)assert.equal(g.frontier.hitEnemy(v.id+':e'+i,1e6),true,v.id+':e'+i);};
// Case libre près du dépôt pour poser un bâtiment.
function spot(g,type){
  const def=g.world.definition(type),core=T(g.core());
  for(let r=6;r<40;r++)for(const[dx,dy]of [[r,0],[-r,0],[0,r],[0,-r],[r,r],[-r,r],[r,-r],[-r,-r]])if(g.world.placement(def,core.x+dx,core.y+dy,0).valid)return{gx:core.x+dx,gy:core.y+dy};
  assert.fail('aucune case libre pour '+type);
}

// Étoiles dessinées à la place d'un lieu, sur l'atlas puis sur la minicarte.
function stars(g,p){
  const fills=[];const ctx=(t={})=>new Proxy({},{get:(o,k)=>k==='measureText'?()=>({width:40}):k in o?o[k]:k==='fill'?()=>fills.push(k):()=>{},set:(o,k,v)=>(o[k]=v,true)});
  const mctx=g.mctx,minimap=g.minimap;g.mctx=ctx();g.minimap={width:180,height:180};
  try{g.sitePrizes219.drawAtlas(ctx(),{width:800,height:600,scale:.1,screen:(x,y)=>({x:400+(x-p.x)*.1,y:300+(y-p.y)*.1})});g.sitePrizes219.drawMinimap();}finally{g.mctx=mctx;g.minimap=minimap;}
  return fills;
}

test('trouvailles 219 : règles gelées, état validé strictement',()=>{
  assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.plan)&&Object.isFrozen(R.piece)&&Object.isFrozen(R.recruit)&&Object.isFrozen(R.machine)&&Object.isFrozen(R.kinds));
  assert.equal(R.every,4);assert.equal(R.claimReach,12);assert.deepEqual(R.piece,{discount:.25,max:4});assert.equal(R.plan.refund,.2);
  assert.deepEqual(P.KINDS,['plan','piece','recruit','machine']);
  assert.deepEqual(Object.keys(R.kinds),M.KINDS,'une ligne par genre de lieu remarquable');
  for(const pair of Object.values(R.kinds)){assert.equal(pair.length,2);assert.ok(pair.every(k=>P.KINDS.includes(k))&&pair[0]!==pair[1]);}
  for(const id of R.plan.buildings)assert.ok(C.BUILDINGS[id]&&Object.keys(C.BUILDINGS[id].cost).length>0,id);
  for(const id of R.machine.buildings){const d=C.BUILDINGS[id];assert.ok(d.category==='industry'&&d.production&&d.unlockTier>=1&&!d.requires,id+' : bâtiment de production d’un âge ultérieur, sans prérequis');}
  for(const id of R.recruit.kinds)assert.equal(C.SURVIVORS[id].specialist,true,id);
  const core=fs.readFileSync(path.join(root,'src/core.js'),'utf8');
  assert.ok(core.indexOf('C.Remarkable217Rules=')<core.indexOf('C.SitePrizes219Rules=')&&core.indexOf('C.SitePrizes219Rules=')<core.indexOf('C.Weather193Rules='));
  assert.deepEqual(P.validate(undefined),{version:1,active:false,claimed:[],plans:[],machines:[],pieces:0,recruits:[]});
  assert.deepEqual(P.fresh(),{version:1,active:true,claimed:[],plans:[],machines:[],pieces:0,recruits:[]});
  const ok={version:1,active:true,claimed:['P0001','P0002','P0003','P0004','P0005'],plans:['farm'],machines:['quarry'],pieces:2,recruits:['medic']};
  assert.deepEqual(P.validate(ok),ok);assert.notEqual(P.validate(ok),ok);
  const bad=patch=>({...copy(ok),...patch});
  for(const raw of [null,[],'219',{},{version:1,active:true},bad({version:2}),bad({active:1}),bad({extra:1}),bad({claimed:['P0002','P0001']}),bad({claimed:['P0001','P0001']}),bad({claimed:['P1']}),
    bad({plans:['turret']}),bad({plans:['house','farm']}),bad({machines:['farm']}),bad({pieces:-1}),bad({pieces:5}),bad({pieces:1.5}),bad({recruits:['soldier']}),bad({recruits:'medic'}),
    bad({claimed:['P0001']}),{version:1,active:false,claimed:['P0001'],plans:[],machines:[],pieces:0,recruits:[]}])assert.throws(()=>P.validate(raw),/Trouvailles 219/);
  // Prix d'une tranche avec une pièce, part rendue par un plan.
  assert.deepEqual(P.discounted({stone:900,wood:600,fuel:121}),{stone:675,wood:450,fuel:91});assert.ok(Object.isFrozen(P.discounted({stone:1})));
  assert.deepEqual(P.refund({wood:55,stone:25}),{wood:11,stone:5});assert.deepEqual(P.refund({wood:4}),{});assert.deepEqual(P.refund(undefined),{});
});

test('trouvailles 219 : fonction pure du monde, une part des lieux remarquables, rien d’écrit dans le monde',()=>{
  const {g}=campaign(),w=g.frontier.world(),places=M.select(w),before=JSON.stringify(w.pois.map(p=>[p.id,p.name,p.x,p.y]));
  const list=P.prizes(w);assert.ok(Object.isFrozen(list));assert.equal(P.prizes(w),list,'gardé par monde');
  assert.ok(list.length>=3&&list.length<=places.length/2,list.length+' trouvailles pour '+places.length+' lieux');
  for(const p of list){
    const e=places.find(e=>e.id===p.id);assert.ok(e,'une trouvaille est toujours dans un lieu remarquable');assert.ok(Object.isFrozen(p));
    assert.ok(R.kinds[e.kind].includes(p.kind),p.id);assert.deepEqual(p,P.prizeOf(w.seed,e));
    if(p.kind==='plan')assert.ok(R.plan.buildings.includes(p.detail));else if(p.kind==='machine')assert.ok(R.machine.buildings.includes(p.detail));
    else if(p.kind==='recruit')assert.ok(R.recruit.kinds.includes(p.detail));else assert.equal(p.detail,null);
  }
  for(const e of places)if(!list.some(p=>p.id===e.id))assert.equal(P.prizeOf(w.seed,e),null);
  assert.equal(P.prizeOf(w.seed,null),null);assert.equal(P.prizeOf(w.seed,{id:'P0001',kind:'inconnu'}),null);
  assert.equal(JSON.stringify(w.pois.map(p=>[p.id,p.name,p.x,p.y])),before,'aucun lieu modifié');
  // Même graine, même liste ; l'état de la campagne ne la change pas.
  const again=campaign();assert.deepEqual(P.prizes(again.g.frontier.world()),list);
  assert.deepEqual(P.prizes(null),[]);
  // Rien n'est divulgué tant que le lieu n'est pas repéré.
  assert.equal(g.sitePrizes219.active(),true);assert.equal(g.sitePrizes219.list().length,list.length);assert.ok(g.sitePrizes219.list().every(v=>!v.sighted&&!v.claimed));
  assert.equal(g.sitePrizes219.prizeAt(list[0].id),null);assert.deepEqual(g.sitePrizes219.actions(),[]);
  assert.equal(stars(g,list[0]).length,0,'aucun repère : la trouvaille n’est pas connue');
  assert.match(g.sitePrizes219.overview().rows.at(-1).value,/Aucune\. Une trouvaille n’est connue qu’une fois son lieu repéré/);
});

test('trouvailles 219 : prise sur place, nid vidé, une seule fois ; sauvegarde, reprise, ancienne campagne',()=>{
  const {g,notes}=campaign(),w=g.frontier.world(),api=g.sitePrizes219;
  const flat=p=>{const s=site(g,p.id);return(s.legacyLevels160||s.levels).every(z=>z===0);};
  const prize=P.prizes(w).find(flat);assert.ok(prize,'une trouvaille dans un lieu de plain-pied');
  assert.match(api.claimQuote(prize.id).reason,/sur place, à pied/);assert.match(api.claimQuote('P9999').reason,/aucune trouvaille/);
  assert.equal(enterAt(g,site(g,prize.id)),true);g.togglePause?.(false);step(g);
  const v=g.remarkable217.list().find(x=>x.id===prize.id);assert.equal(v.sighted,true);assert.equal(v.state,'nest');
  assert.equal(stars(g,v).length,2,'connue : une étoile sur l’atlas, une sur la minicarte');assert.equal(api.prizeAt(prize.id).kind,prize.kind);assert.match(api.claimQuote(prize.id).reason,/nid n’est pas vidé/);
  assert.equal(api.claim(prize.id).ok,false);assert.deepEqual(saved(g),P.fresh(),'un refus ne change rien');
  assert.match(api.overview().rows.at(-1).value,/nid à vider d’abord/);
  kill(g,v);step(g);
  const stock={...g.resources},bag={...g.player.carry},rng=g.random.state;
  const q=api.claimQuote(prize.id);assert.equal(q.ok,true,q.reason);
  const act=api.actions().find(a=>a.id==='prize-'+prize.id);assert.ok(act&&!act.disabled,'action proposée sur place');
  assert.equal(act.run().ok,true);
  const s=saved(g);assert.deepEqual(s.claimed,[prize.id]);
  assert.equal(s.plans.length+s.machines.length+s.pieces+s.recruits.length,1,'exactement une trouvaille remise');
  assert.deepEqual(g.resources,stock,'aucun stock créé');assert.deepEqual(g.player.carry,bag,'rien dans le sac');assert.equal(g.random.state,rng,'aucun tirage');
  assert.ok(notes.some(m=>m.startsWith('Trouvaille emportée : ')));
  assert.equal(stars(g,v).length,0,'emportée : plus de repère');assert.match(api.claimQuote(prize.id).reason,/déjà été prise/);assert.equal(api.claim(prize.id).ok,false);assert.deepEqual(saved(g),s);
  assert.equal(g.remarkable217.list().find(x=>x.id===prize.id).reward.left,v.reward.amount,'le lot du lieu reste à charger : la trouvaille ne le remplace pas');
  // Sauvegarde et reprise.
  const data=copy(g.serialize());
  assert.equal(g.restoreSave(copy(data)),true);step(g);assert.deepEqual(saved(g),s);
  // Ancienne campagne : aucune trouvaille, aucun effet.
  old(g);assert.deepEqual(saved(g),P.initial());assert.equal(api.active(),false);assert.deepEqual(api.list(),[]);assert.deepEqual(api.actions(),[]);
  assert.match(api.claimQuote(prize.id).reason,/pas de trouvailles/);assert.match(api.overview().summary,/commencé avant cette règle/);
  step(g,30);assert.deepEqual(saved(g),P.initial(),'jamais activée en cours de campagne');
});

test('trouvailles 219 : plan — la pose rend une part du prix ; sans plan, rien',()=>{
  const {g}=campaign();
  for(const k of ['wood','stone','scrap'])g.resources[k]=400;
  const cost=C.BUILDINGS.farm.cost,a=spot(g,'farm'),before={...g.resources};
  assert.equal(g.placeOne('farm',a.gx,a.gy),true);
  for(const[k,n]of Object.entries(cost))assert.equal(g.resources[k],before[k]-n,'sans plan : prix entier');
  withState(g,{version:1,active:true,claimed:['P0001'],plans:['farm'],machines:[],pieces:0,recruits:[]});
  for(const k of ['wood','stone','scrap'])g.resources[k]=400;
  const b=spot(g,'farm'),stock={...g.resources};assert.equal(g.placeOne('farm',b.gx,b.gy),true);
  for(const[k,n]of Object.entries(cost))assert.equal(g.resources[k],stock[k]-n+Math.floor(n*R.plan.refund),k+' : part rendue');
  // Un autre bâtiment garde son prix ; une pose refusée ne rend rien.
  const h=spot(g,'house'),mid={...g.resources};assert.equal(g.placeOne('house',h.gx,h.gy),true);
  for(const[k,n]of Object.entries(C.BUILDINGS.house.cost))assert.equal(g.resources[k],mid[k]-n);
  const low={...g.resources};assert.equal(g.placeOne('farm',b.gx,b.gy),false,'case prise');assert.deepEqual(g.resources,low);
  assert.match(g.sitePrizes219.overview().rows[0].value,/^Ferme protégée\. /);
});

test('trouvailles 219 : machine — un bâtiment de production sans attendre son âge',()=>{
  const {g}=campaign();
  for(const k of ['wood','stone','scrap','fuel'])g.resources[k]=400;
  assert.equal(g.tier.id,0);assert.equal(C.BUILDINGS.ammoFactory.unlockTier,3);
  const a=spot(g,'ammoFactory');assert.equal(g.placeOne('ammoFactory',a.gx,a.gy),false,'sans machine : technologie non disponible');
  assert.equal(g.sitePrizes219.unlocked('ammoFactory'),false);
  withState(g,{version:1,active:true,claimed:['P0001'],plans:[],machines:['ammoFactory'],pieces:0,recruits:[]});
  for(const k of ['wood','stone','scrap','fuel'])g.resources[k]=400;
  // Deux âges d'avance au plus : à l'âge 0, la manufacture (âge 3) attend encore ; à l'âge 1, elle se pose.
  assert.equal(R.machine.ahead,2);assert.equal(g.sitePrizes219.unlocked('ammoFactory'),false,'trois âges d’avance : la machine attend');
  assert.equal(g.placeOne('ammoFactory',spot(g,'ammoFactory').gx,spot(g,'ammoFactory').gy),false);
  Object.defineProperty(g,'tier',{get:()=>C.CITY_TIERS[1],set(){},configurable:true});
  assert.equal(g.sitePrizes219.unlocked('ammoFactory'),true);assert.equal(g.sitePrizes219.unlocked('quarry'),false);
  const b=spot(g,'ammoFactory'),stock={...g.resources};assert.equal(g.placeOne('ammoFactory',b.gx,b.gy),true);
  for(const[k,n]of Object.entries(C.BUILDINGS.ammoFactory.cost))assert.equal(g.resources[k],stock[k]-n,'prix entier : la machine n’est pas un rabais');
  const q=spot(g,'quarry');assert.equal(g.placeOne('quarry',q.gx,q.gy),false,'les autres bâtiments attendent leur âge');
  assert.match(g.sitePrizes219.overview().rows[1].value,/^Manufacture de munitions\. /);
  // Ancienne campagne : la machine n'existe plus.
  old(g);assert.equal(g.sitePrizes219.unlocked('ammoFactory'),false);
});

test('trouvailles 219 : pièce de grand ouvrage — une tranche moins chère, une pièce par tranche',()=>{
  const {g}=campaign(),api=g.sitePrizes219,price=C.GreatWorks217Rules.works.belfry.steps[0].cost;
  assert.equal(api.workCost(price),price,'sans pièce : le prix d’origine, tel quel');assert.equal(api.usePiece(),false);
  withState(g,{version:1,active:true,claimed:['P0001','P0002'],plans:[],machines:[],pieces:2,recruits:[]});
  assert.deepEqual(api.workCost(price),P.discounted(price));for(const[k,n]of Object.entries(price))assert.equal(api.workCost(price)[k],Math.ceil(n*.75));
  assert.equal(api.usePiece(),true);assert.equal(api.pieces(),1);assert.equal(api.usePiece(),true);assert.equal(api.pieces(),0);
  assert.equal(api.usePiece(),false);assert.equal(api.workCost(price),price);
  assert.equal(api.workCost(undefined),undefined);
  // Le chantier des grands ouvrages lit ce prix et consomme la pièce au lancement.
  const works=fs.readFileSync(path.join(root,'src/great-works217.js'),'utf8');
  assert.ok(works.includes('const priceOf=bag=>g.sitePrizes219?.workCost?.(bag)??bag;'));assert.ok(works.includes('const price=priceOf(R.works[id].steps[w.steps].cost);'));
  assert.ok(works.indexOf("if(!C.spend(g.resources,q.cost))return{ok:false,reason:'Stock insuffisant.'};")<works.indexOf('g.sitePrizes219?.usePiece?.();'));
  // Réserve pleine : une pièce de plus ne se prend pas.
  assert.throws(()=>P.validate({version:1,active:true,claimed:['P0001','P0002','P0003','P0004','P0005'],plans:[],machines:[],pieces:5,recruits:[]}),/Trouvailles 219/);
});

test('trouvailles 219 : recrue qualifiée — rejoint D-17 sans coût dès qu’un logement est libre',()=>{
  const {g,notes}=campaign();
  withState(g,{version:1,active:true,claimed:['P0001'],plans:[],machines:[],pieces:0,recruits:['medic']});
  const medics=()=>g.units.filter(u=>u.kind==='medic'&&!u.dead).length;
  // Sans logement libre, la recrue attend.
  g.refreshMetrics(true);
  if(g.population<g.housing){const stock={...g.resources},count=g.units.length;step(g,20);
    assert.equal(medics(),1);assert.equal(g.units.length,count+1);assert.deepEqual(saved(g).recruits,[]);
    for(const k of ['food','medicine','scrap','wood','stone'])assert.ok(g.resources[k]<=stock[k]+1e-9,k+' : aucun stock créé');
    assert.ok(notes.some(m=>m.startsWith('Recrue qualifiée : secouriste à D-17')));
    step(g,20);assert.equal(medics(),1,'une seule fois');
  }else{
    step(g,20);assert.equal(medics(),0);assert.deepEqual(saved(g).recruits,['medic'],'en attente d’un logement');
    assert.match(g.sitePrizes219.overview().rows[3].value,/^Secouriste — au dépôt dès qu’un logement est libre/);
    const core=g.core(),Building=core.constructor,b=new Building(g.nextId++,'house',T(core).x+8,T(core).y,0,1);b.health=b.def.health;g.world.add(b);g.refreshMetrics(true);
    assert.ok(g.population<g.housing,'un logement libre');
    const count=g.units.length;step(g,20);assert.equal(medics(),1);assert.equal(g.units.length,count+1);assert.deepEqual(saved(g).recruits,[]);
    assert.ok(notes.some(m=>m.startsWith('Recrue qualifiée : secouriste à D-17')));
    step(g,20);assert.equal(medics(),1,'une seule fois');
  }
});

test('trouvailles 219 : module branché sans effet de bord',()=>{
  const read=file=>fs.readFileSync(path.join(root,file),'utf8'),src=read('src/site-prizes219.js');
  assert.doesNotMatch(src,/Math\.random|setTimeout|setInterval|Date\.now|\.random\b/);
  const html=read('index.html');assert.ok(html.indexOf('src/remarkable217.js')<html.indexOf('src/site-prizes219.js'));
  assert.ok(read('sw.js').includes('"src/site-prizes219.js"'));assert.ok(read('src/expansion-kit.js').includes("'sitePrizes219'"));
  const ui=read('src/expansion-ui.js');assert.ok(ui.includes("sitePrizes219:'sitePrizes219'")&&ui.includes("sitePrizes219:'Trouvailles'"));
  assert.equal(read('src/game.js').split('sitePrizes219?.unlocked?.(def.id)').length-1,5,'cinq contrôles d’âge du catalogue lisent la machine');
});
