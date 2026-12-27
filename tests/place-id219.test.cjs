'use strict';
// Lieux de canton (`K-1_0:site:3`) dans les registres de terrain : relais, verrous, barricades, équipe, lampes, dépouilles, contrats et
// bivouacs se sauvegardent et se relisent en monde ouvert et sur la vraie Terre, sans connexion.
const test=require('node:test'),assert=require('node:assert/strict');
const town=require('./helpers/earth-town219.cjs'),{bootDocument134}=require('../scripts/qa-startup134.cjs');
const maps=town.source();let real;
Object.defineProperty(globalThis,'DeadwallEarthSource219',{configurable:true,get:()=>real,set:v=>{real={...v,create:()=>maps};}});
const{g}=bootDocument134();
const C=globalThis.DeadwallCore,Save=globalThis.DeadwallSave,G=globalThis.DeadwallFrontierGeometry,Id=C.PlaceId219,copy=v=>JSON.parse(JSON.stringify(v));
test('identifiants : lieu puis contenu, région finie et cantons',()=>{
 assert.deepEqual(Id.split('P0012:0:7'),['P0012','0','7']);assert.deepEqual(Id.split('K-1_0:site:3:-1:7'),['K-1_0:site:3','-1','7']);assert.deepEqual(Id.split('K2_0:site:13'),['K2_0:site:13']);assert.deepEqual(Id.split('local:4'),['local','4']);
 for(const id of ['P0001','K0_0:site:0','K-12_7:site:41'])assert.equal(Id.is(id),true,id);for(const id of ['P1','K-0_1:site:1','K0_0:site:01','K0_0:site:1:0:2','K0_0','',null,4])assert.equal(Id.is(id),false,String(id));
 assert.equal(Id.holds('K0_0:site:1:0:2',/^\d+:\d+$/),true);assert.equal(Id.holds('K0_0:site:1',/^\d+:\d+$/),false);
});
const start={
 'monde ouvert':()=>g.startNew('standard','17117','classic','balanced',true,undefined,true),
 'vraie Terre':async()=>{const f=await g.earth219.inspect({lat:44.7236,lon:4.165,name:'Bourg d’essai'});return g.earth219.start(f,{difficulty:'standard'});}
};
for(const[name,open]of Object.entries(start))test(name+' : chaque registre accepte un lieu de canton et se relit',async()=>{
 assert.notEqual(await open(),false);g.campaignIntro132?.skip?.();const w=g.frontier.world(),L=globalThis.DeadwallFrontierLogistics,I=globalThis.DeadwallInterventions134,B=globalThis.DeadwallBarricades134;
 const near=w.sitesByDistance(w.home.x,w.home.y,p=>p.id!==w.home.site).slice(0,40),box=(p,ok)=>w.plan(p,0).objects.find(o=>C.RESOURCE_KEYS.includes(o.resource)&&o.amount>0&&(!ok||ok.includes(o.kind)));
 const kinds=L.RULES.cacheKinds.filter(k=>['crate','wardrobe'].includes(k)),p=near.find(p=>box(p,kinds)&&B.regionTargets(w,p,0).length);assert.ok(p,'un lieu à fouiller');
 const o=box(p,kinds),at=G.global(p,o.x+o.w/2,o.y+o.h/2),here={x:at.x,y:at.y,z:0,inside:p.id};
 assert.equal(L.resolve(w,o.id)?.poi,p.id);assert.equal(I.objectIn(w,o.id)?.poi,p.id);const stock=g.frontier.siteStock?.(p.id);if(g.frontier.siteStock)assert.ok(stock,'réserve du lieu lisible');
 const base=copy(g.serialize()),K=globalThis.DeadwallWorldCantons217,canton=K.parseEntity(p.id).canton,m=base.expansions127.modules;
 base.frontier.seen=[...new Set([...base.frontier.seen,p.id])];base.frontier.cantons=[...new Set([...base.frontier.cantons,canton])];
 if(m.earth219?.active){const r=globalThis.DeadwallEarth219.record(),e=K.parseEntity(p.id);m.earth219.sites[p.id]=r.packs.get(e.cx+','+e.cy).sites[e.index];}
 const post=near.find(q=>q.occupation==='infected'&&w.threatCount(q)>0);assert.ok(post,'un lieu infesté');
 const cases={
  'relais aménagé':d=>{d.frontier.taken[o.id]=o.amount;const key=Object.keys(d).find(k=>d[k]?.caches&&d[k].reserve!==undefined);assert.ok(key);d[key].caches=[{id:o.id,stock:L.emptyBag()}];},
  'verrou ouvert':d=>{d.expansions127.modules.interventions134.unlocked=[o.id];d.expansions127.modules.interventions134.attempts={[o.id]:1};},
  'barricade':d=>{d.expansions127.modules.barricades134.records=[{target:B.regionTargets(w,p,0)[0].id,type:Object.keys(C.BarricadeRules134.types)[0],hp:5}];},
  'ralliement de l’équipe':d=>{Object.assign(d.expansions127.modules.companions,{order:'rally',anchor:{...here,a:0}});},
  'feu de camp dans un lieu':d=>{const T=C.NightGearRules.types;d.nightGear={version:1,serial:2,devices:[{id:1,kind:'torch',location:'placed',left:T.torch.duration,on:false,used:false,domain:'region',...here,angle:0}]};},
  'avant-poste':d=>{const q=post;d.frontier.seen=[...new Set([...d.frontier.seen,q.id])];d.frontier.cantons=[...new Set([...d.frontier.cantons,K.parseEntity(q.id).canton])];for(let n=0;n<w.threatCount(q);n++){d.frontier.enemies[q.id+':e'+n]=0;d.frontier.kills++;}
   if(d.expansions127.modules.earth219?.active){const e=K.parseEntity(q.id);d.expansions127.modules.earth219.sites[q.id]=globalThis.DeadwallEarth219.record().packs.get(e.cx+','+e.cy).sites[e.index];}
   Object.assign(d.expansions127.modules.outposts217,{active:true,posts:[{id:q.id,garrison:C.Outposts217Rules.garrison,founded:1,convoy:1,hauled:C.makeBag(),note:'held',sent:0,rank:0,work:null}]});},
  'mission de services':d=>{const S=globalThis.DeadwallEssentialState,all=S.targets(w,d.frontier.seen);assert.ok(all.length>0,'missions proposées');const t=all[0],c=K.parseEntity(t.poi).canton;d.frontier.seen=[...new Set([...d.frontier.seen,t.poi])];d.frontier.cantons=[...new Set([...d.frontier.cantons,c])];d.essentials.jobs={[t.id]:{stage:'surveyed'}};}
 };
 // Bivouac : possible en plein air de tous les côtés du refuge, coordonnées négatives comprises.
 assert.equal(w.outside(-900,-900,3),false);
 // Une découverte de plus ne déplace jamais une mission déjà fixée.
 if(w.surveyed){const S=globalThis.DeadwallEssentialState,ids=near.map(p=>p.id);let old=new Map();for(let n=1;n<=ids.length;n++){const now=new Map(S.targets(w,ids.slice(0,n)).map(t=>[t.id,t.poi]));for(const[id,poi]of old)assert.equal(now.get(id),poi,id);old=now;}assert.ok(old.size>=4,'missions sur la vraie Terre : '+old.size);}
 else assert.ok(globalThis.DeadwallEssentialState.targets(w).length>=8);
 for(const q of [w.nearestSite(w.home.x,w.home.y,q=>q.levels.length>0),w.siteIndex().get(p.id)])assert.ok(q.type&&q.levels,'lieu complet');
 for(const[label,edit]of Object.entries(cases)){const d=copy(base);edit(d);let r;assert.doesNotThrow(()=>{r=Save.parse(JSON.stringify(d));},label);assert.notEqual(g.restoreSave(r),false,label);assert.doesNotThrow(()=>Save.parse(JSON.stringify(g.serialize())),label+' : relecture');
  if(label==='avant-poste')assert.notEqual(g.outposts217.foundQuote?.(post.id)?.reason,'Ce lieu n’a pas été visité.');
  const bad=JSON.stringify(d).split(o.id).join(canton+':site:9999:0:0');if(bad!==JSON.stringify(d))assert.throws(()=>Save.parse(bad),label+' : lieu inexistant refusé');}
});
