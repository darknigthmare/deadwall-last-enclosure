'use strict';
// Placement des gisements 219 (docs/GAME_BIBLE.md §7.13) : la famille de milieu groupe les gisements d'une campagne neuve au
// plan métrique. Une carte sans la marque `depositLayout` (ancienne campagne, recette d'avant) reste identique au bit près.
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const C=require('../src/core.js'),N=require('../src/biome-nature219.js'),{bootDocument134}=require('../scripts/qa-startup134.cjs');
const L=C.DepositLayout219Rules,F=C.Biome217Rules.families,TYPES=['wood','stone','scrap','food','fuel'],copy=v=>JSON.parse(JSON.stringify(v));
const {before219:OLD}=require('./helpers/map-recipe219.cjs');
const print=g=>crypto.createHash('sha256').update(JSON.stringify(g.world.nodes.map(q=>[q.id,q.type,q.sceneryKind||'',q.x,q.y,q.amount,q.maxAmount,q.depleted?1:0]))).digest('hex');
const mobile=g=>g.world.nodes.filter(n=>!n.sceneryKind&&!n.__exploration125Loot),live=g=>mobile(g).filter(n=>!n.depleted);
const places=g=>g.world.nodes.map(n=>[n.id,n.x,n.y]),stock=g=>g.world.nodes.map(n=>[n.id,n.type,n.amount,n.maxAmount,n.depleted]);
const start=(g,seed,landscape,recipe)=>{assert.notEqual(g.startNew('standard',seed,'classic',landscape,true,recipe),false);g.campaignIntro132.skip();};
// Part des gisements d'un type tenue par ses cinq plus gros amas (voisins à moins de 7 m).
const packed=(g,type)=>{const left=new Set(live(g).filter(n=>n.type===type)),all=left.size,sizes=[];while(left.size){const q=[left.values().next().value];left.delete(q[0]);for(let i=0;i<q.length;i++)for(const o of [...left])if(Math.hypot(o.x-q[i].x,o.y-q[i].y)<224){left.delete(o);q.push(o);}sizes.push(q.length);}return sizes.sort((a,b)=>b-a).slice(0,5).reduce((a,b)=>a+b,0)/all;};

test('219 gisements : la table est gelée, bornée, et couvre chaque famille',()=>{
 assert.ok(Object.isFrozen(L)&&Object.isFrozen(L.families));assert.equal(L.version,1);assert.deepEqual(Object.keys(L.families).sort(),Object.keys(F).sort());
 for(const [family,table]of Object.entries(L.families)){
  assert.ok(Object.isFrozen(table));
  // Le type avantagé et le type contraint, quand ce sont des gisements, sont toujours groupés.
  for(const key of [F[family].bonus.key,F[family].malus.key])if(['wood','stone','scrap'].includes(key))assert.ok(table[key],family+' '+key);
  for(const [type,r]of Object.entries(table)){
   assert.ok(TYPES.includes(type)&&r.name&&r.long>=r.wide&&r.wide>0,family+' '+type);
   if(r.beside){const types=Object.keys(table);assert.ok(types.indexOf(r.beside)>=0&&types.indexOf(r.beside)<types.indexOf(type),'le centre emprunté est posé avant');}
   else assert.ok(r.groups>0&&r.from>=C.TerrainRules133.innerRadius&&r.from<r.to&&r.to<=2048,family+' '+type);
  }
 }
});

test('219 gisements : la marque n’accepte que la version et une famille connues',()=>{
 assert.equal(N.validateLayout(undefined),undefined);assert.deepEqual(N.validateLayout({version:1,family:'forest'}),{version:1,family:'forest'});
 for(const bad of [null,1,'forest',[],{},{version:1},{version:2,family:'forest'},{version:1,family:'neutral'},{version:1,family:'toString'},{version:1,family:'forest',x:1}])assert.throws(()=>N.validateLayout(bad),RangeError);
});

test('219 gisements : le groupement est une fonction pure et s’arrête au premier refus',()=>{
 const nodes=()=>Array.from({length:40},(_,i)=>({id:i+1,type:TYPES[i%5],x:100+i,y:200})),run=(seed,pack=()=>true)=>{const n=nodes(),ok=N.group({version:1,family:'forest'},n,seed,2048,()=>true,pack);return{ok,n};};
 assert.deepEqual(run(7),run(7));assert.notDeepEqual(run(7).n,run(8).n);
 for(const n of run(7).n)if(['scrap','fuel'].includes(n.type))assert.deepEqual([n.x,n.y],[99+n.id,200],'un type absent de la table garde la place de la graine');
 let calls=0;assert.equal(run(7,()=>(calls++,false)).ok,false);assert.equal(calls,1);
});

test('219 gisements : campagne neuve groupée, stocks et départs inchangés, reprise et rejeu fidèles ; carte d’avant au bit près',{timeout:900000},()=>{
 const {g}=bootDocument134();
 // Empreintes relevées sur 7eabe45, avant cette règle : la recette sans la marque les retrouve.
 start(g,'17117','balanced',OLD('balanced'));assert.equal(g.exploration125.depositLayout,undefined);
 assert.equal(print(g),'e1b7beb2ce9ebad81b17fe3787f63b7e210bb2995727cef7dfab3a6f08ba63c4');
 const old={places:places(g),stock:stock(g),packed:packed(g,'stone')},archive=copy(g.serialize());assert.equal(Object.hasOwn(archive.exploration125,'depositLayout'),false);
 const centre=g.core(),nearest=()=>TYPES.map(t=>live(g).filter(n=>n.type===t).map(n=>[Math.hypot(n.x-centre.x,n.y-centre.y),n.id,n.x,n.y]).sort((a,b)=>a[0]-b[0]).slice(0,2)),starters=nearest();

 start(g,'17117','balanced');const layout=copy(g.exploration125.depositLayout);
 assert.deepEqual(layout,{version:1,family:g.biomeNature219.snapshot().deposits},'la famille du placement est celle de la richesse');
 assert.deepEqual(stock(g),old.stock,'mêmes gisements, mêmes types, mêmes quantités');assert.notDeepEqual(places(g),old.places);
 // Le décor range avec la même marque et libère ou prend un peu de terrain autour d'eux : quelques mètres au plus.
 const ids=rows=>rows.map(r=>r.map(q=>q[1]).sort((x,y)=>x-y)),now=nearest();assert.deepEqual(ids(now),ids(starters),'les deux gisements de départ de chaque type sont les mêmes');
 now.forEach((r,t)=>r.forEach((q,i)=>assert.ok(q[0]<=starters[t][i][0]+128,TYPES[t]+' reste au départ : '+starters[t][i][0]+' → '+q[0])));
 // Le décor suit la même marque : mêmes pièces (contrôlées par `stock`), places d'usage (tests/city-layout219.test.cjs).
 assert.ok(g.world.nodes.filter(n=>n.sceneryKind).every(n=>Number.isFinite(n.x)&&Number.isFinite(n.y)));
 assert.ok(packed(g,'stone')>old.packed+.1,'pierre en affleurements : '+old.packed+' → '+packed(g,'stone'));
 const X=require('../src/exploration-125.js'),plan=g.exploration125.plan;
 for(const n of live(g)){assert.ok(!plan.roads.some(r=>X.roadContains(r,n.x,n.y,n.radius)),n.id+' hors des routes');assert.ok(n.x>40&&n.y>40&&n.x<4056&&n.y<4056);}
 const row=g.biomeNature219.overview().rows.find(r=>r.label==='Placement');assert.match(row.value,/massifs serrés/);

 const grouped=places(g),save=copy(g.serialize());assert.deepEqual(save.exploration125.depositLayout,layout);
 assert.equal(g.restoreSave(copy(save)),true);assert.deepEqual(places(g),grouped,'la reprise ne range rien à nouveau');assert.deepEqual(copy(g.serialize()).exploration125,save.exploration125);
 const recipe=g.campaignMapRecipe();assert.deepEqual(recipe.depositLayout,layout);
 for(const bad of [{...recipe,depositLayout:{version:2,family:'forest'}},{...recipe,depositLayout:undefined},{...recipe,layoutRevision:3}])assert.throws(()=>g.validateCampaignMapRecipe(bad,'balanced'),RangeError);
 const broken=copy(save);broken.exploration125.depositLayout.family='mer';assert.throws(()=>g.restoreSave(broken));assert.deepEqual(places(g),grouped,'une marque inconnue ne remplace pas la partie');

 // Ancienne sauvegarde : ni marque ni gisement déplacé à la reprise.
 assert.equal(g.restoreSave(copy(archive)),true);assert.equal(g.exploration125.depositLayout,undefined);assert.deepEqual(places(g),old.places);
 assert.equal(Object.hasOwn(g.serialize().exploration125,'depositLayout'),false);assert.equal(g.biomeNature219.overview().rows.find(r=>r.label==='Placement').value,'Celui de la graine.');
 assert.equal(Object.hasOwn(g.campaignMapRecipe(),'depositLayout'),false);

 start(g,'17117','balanced',recipe);assert.deepEqual(places(g),grouped,'« Rejouer cette carte » rend la même carte');assert.deepEqual(g.exploration125.depositLayout,layout);
 // Carte qui refuserait un amas : elle démarre avec la place de la graine, sans marque, et la fiche le dit.
 const own=globalThis.DeadwallBiomeNature219;globalThis.DeadwallBiomeNature219={...own,group:(layout,nodes)=>{for(const n of nodes)n.x=n.y=500;return false;}};
 try{start(g,'17117','balanced');}finally{globalThis.DeadwallBiomeNature219=own;}
 assert.equal(g.exploration125.depositLayout,undefined);assert.deepEqual(places(g),old.places);assert.deepEqual(stock(g),old.stock);
 // Profil historique (sans plan métrique) : aucune marque.
 g.startNew('standard','17117');assert.equal(g.exploration125.depositLayout,undefined);
});
