'use strict';
/* Finition des lieux régionaux (src/site-design219.js) : campagnes neuves rangées, révisions passées intactes. */
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
require('../src/core.js');
const C=globalThis.DeadwallCore,G=require('../src/frontier-geometry.js'),W=require('../src/frontier-world.js'),D=require('../src/site-design219.js'),S=require('../src/codex-sites162.js'),A=require('../scripts/audit-sites219.cjs');
const SEED=17117,OPTIONS={ecologyVersion:1,hydrologyVersion:1,landscape189:'balanced'},hash=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
let old,now,sample;
test.before(()=>{old=W.create(SEED,11,{...OPTIONS,detailVersion:13});now=W.create(SEED,11,{...OPTIONS,detailVersion:C.SiteDesign219Rules.detailVersion});
 const seen=new Set();sample=now.pois.filter(p=>!p.programme160&&!p.campaign205&&!seen.has(p.programme3000?p.family||p.programme3000.slice(0,5):p.type)&&seen.add(p.programme3000?p.family||p.programme3000.slice(0,5):p.type));assert.ok(sample.length>=50);});

test('règles : une seule révision, dans core.js, et l’usage d’une pièce lu sur son nom',()=>{
 assert.equal(C.SiteDesign219Rules.detailVersion,14);assert.ok(Object.isFrozen(C.SiteDesign219Rules));assert.equal(C.WorldSites217Rules.detailVersion,14);
 for(const[name,use]of[['Cuisine','cuisine'],['Salle d’eau','eau'],['Chambre 9','chambre'],['Bureau','bureau'],['Réserve','rangement'],['Consultation','soins'],['Classe','classe'],['Séjour','sejour']])assert.equal(D.usageOf(name),use,name);
 assert.equal(D.fits('Séjour',{kind:'pallet'}),false);assert.equal(D.fits('Séjour',{kind:'bookshelf'}),true);
 assert.equal(D.fits('Séjour',{kind:'pallet',amount:12}),true,'un contenant n’est jamais déclassé');assert.equal(D.fits('Séjour',{kind:'pallet',origin160:'authored'}),true,'la fiche du lieu décide');
});
test('la révision 14 garde les lieux, les contenants et leur contenu ; seule la pose change',()=>{
 assert.equal(hash(old.pois),hash(now.pois));let moved=0;
 for(const p of sample)for(const z of p.levels){const a=old.plan(p,z),b=now.plan(p,z),bare=o=>({id:o.id,kind:o.kind,resource:o.resource,amount:o.amount,w:o.w,h:o.h,room:o.room});
  assert.deepEqual(b.objects.map(bare),a.objects.map(bare),p.id);assert.deepEqual([b.walls,b.rooms,b.stairs],[a.walls,a.rooms,a.stairs]);
  moved+=a.objects.filter((o,i)=>o.x!==b.objects[i].x||o.y!==b.objects[i].y).length;
  for(const o of now.detailAt(p,z).interior)assert.equal(o.amount,undefined,'aucun butin ajouté');}
 assert.ok(moved>50,String(moved));
});
test('la révision 13 ne passe pas par la finition',()=>{
 for(const p of sample.slice(0,20))for(const z of p.levels){assert.equal(old.plan(p,z).siteDesign219,undefined);const d=old.detailAt(p,z);assert.equal(d.siteDesign219,undefined);assert.ok(!d.interior.some(o=>o.siteDesign219));}
});
test('lieux rangés : portes libres, pièces ouvertes, contenants à portée, objets à leur place, clôtures jointes',()=>{
 const count=w=>{const n={};for(const p of sample)for(const z of p.levels)for(const[rule]of A.auditSite(w,p,z))n[rule]=(n[rule]||0)+1;return n;};
 const a=count(old),b=count(now);
 for(const rule of['mobilier dans un mur','meubles superposés','objet devant une porte','objet devant un escalier','objet sans rapport avec la pièce','pièce vide','pièce inaccessible','contenant inaccessible','clôture ouverte à l’angle','clôture sans ouverture','stationnement non raccordé'])assert.equal(b[rule]||0,0,rule+' '+JSON.stringify(b));
 assert.ok((b['meuble au milieu de la pièce']||0)*20<a['meuble au milieu de la pièce'],JSON.stringify([a,b]));assert.ok((b['pièce pauvre']||0)*3<a['pièce pauvre'],JSON.stringify([a,b]));
});
test('grandes pièces : ensembles d’usage, allées de 1,2 m, porte dégagée, plancher nu réduit de 40 %',()=>{
 const A2=C.SiteDesign219Rules.aisle-.02,wide=(o,m)=>({x:o.x-m,y:o.y-m,w:o.w+2*m,h:o.h+2*m}),hit=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
 let sets=0;const median=v=>v.sort((a,b)=>a-b)[v.length>>1],floors={a:[],b:[]};
 for(const p of sample)for(const z of p.levels){
  const plan=now.plan(p,z),d=now.detailAt(p,z),groups=new Map();
  for(const o of d.interior)if(o.ensemble219){assert.ok(o.siteDesign219&&o.amount===undefined&&o.item===undefined);const k=o.id.replace(/:\d+$/,'');(groups.get(k)||groups.set(k,[]).get(k)).push(o);}
  const box=[...groups].map(([k,v])=>{const x=Math.min(...v.map(o=>o.x)),y=Math.min(...v.map(o=>o.y));return{k,set:v[0].ensemble219,x,y,w:Math.max(...v.map(o=>o.x+o.w))-x,h:Math.max(...v.map(o=>o.y+o.h))-y};});sets+=box.length;
  const others=[...plan.walls,...plan.objects,...d.interior.filter(o=>o.solid&&!o.ensemble219)];
  for(const b of box){for(const o of others)assert.equal(hit(wide(b,A2),o),false,p.id+' '+b.k+' '+(o.id||'mur'));for(const o of box)if(o!==b)assert.equal(hit(wide(b,A2),o),false,b.k+' '+o.k);
   for(const g of D.doors(plan.walls))assert.equal(hit(b,D.doorway(g)),false,b.k);}
  const f={a:[],b:[]};A.auditSite(old,p,z,null,f.a);A.auditSite(now,p,z,null,f.b);floors.a.push(...f.a);floors.b.push(...f.b);
 }
 assert.ok(sets>300,String(sets));for(const[least,share]of[[40,.6],[100,.5]]){const m=l=>median(l.filter(v=>v[3]>=least).map(v=>v[4])),a=m(floors.a),b=m(floors.b);assert.ok(b<a*share,JSON.stringify([least,a,b]));}
});
test('territoires G10 et parcs 205 : mêmes contenants, mêmes postes, mobilier d’auteur intact',()=>{
 const seen=new Set(),special=now.pois.filter(p=>{const k=p.campaign205?p.type:p.programme160?p.context160.family+p.context160.mode+!!p.context160.profile:null;return k&&!seen.has(k)&&seen.add(k);});assert.ok(special.length>=25,String(special.length));
 let added=0;for(const p of special)for(const z of p.levels){
  const a=old.plan(p,z),b=now.plan(p,z),bare=o=>({...o,x:0,y:0,siteDesign219:0,access165:0});
  assert.deepEqual(b.objects.map(o=>[o.id,o.resource,o.amount,o.room]),a.objects.map(o=>[o.id,o.resource,o.amount,o.room]),p.id);
  for(const k of['walls','rooms','stairs','operations160','visuals160','movement160','gates160'])assert.deepEqual(b[k],a[k],p.id+' '+k);
  if(p.campaign205)assert.deepEqual(b.objects,a.objects);
  for(const op of b.operations160||[]){const at=l=>l.find(o=>o.id===op.supportId);if(at(b.objects))assert.deepEqual([at(b.objects).x,at(b.objects).y],[at(a.objects).x,at(a.objects).y],op.supportId);}
  const c=old.detailAt(p,z),d=now.detailAt(p,z);assert.equal(now.detailAt(p,z),d,'détail stable');added+=d.interior.filter(o=>o.siteDesign219).length;
  if(p.campaign205)for(const o of c.interior)assert.deepEqual(d.interior.find(q=>q.id===o.id),o,o.id);
  if(d.colliders160)assert.deepEqual(d.colliders160.interior.map(o=>o.id),d.interior.filter(o=>o.solid).map(o=>o.id));
  if(p.context160?.mode==='open')assert.equal(hash(d.interior),hash(c.interior));
 }
 assert.ok(added>300,String(added));
});
test('même graine, même rangement ; un second passage ne change plus le plan',()=>{
 const p=sample[0],plan=now.plan(p,0),again=D.arrange(p,0,plan);assert.deepEqual(again.objects.map(o=>[o.id,o.x,o.y]),plan.objects.map(o=>[o.id,o.x,o.y]));
 const d=old.detailAt(p,0),args={seed:SEED,p,z:0,plan,detail:d};assert.equal(hash(D.refine(args)),hash(D.refine(args)));
});
test('présentation : place reliée à l’allée, sentiers courts partant d’une porte et hors des obstacles',()=>{
 let paths=0;for(const p of sample){
  for(const a of D.apron(p))assert.ok(a.x<=p.w/2-1&&a.x+a.w>=p.w/2+1&&a.y+a.h<=1,p.id);
  const detail=now.detailAt(p,0),walls=now.plan(p,0).walls,site=S.build({seed:SEED,p,detail,walls}),blocks=S.obstacles(p,detail);
  for(const s of site.paths){paths++;const door=q=>Math.abs(q.x-p.w/2)<.01&&(Math.abs(q.y+1.3)<.01||Math.abs(q.y-p.h)<1.41);if(door(s.a))continue;
   for(const o of blocks)assert.equal(G.segmentRect(s.a,s.b,o),false,p.id+' '+o.id);}
  // Sans les murs, le tracé d'origine, que lit la composition des jardins.
  assert.deepEqual(S.build({seed:SEED,p,detail}),S.build({seed:SEED,p,detail,walls:null}));}
 assert.ok(paths>40,String(paths));
});
test('monde sans bord : un canton vu avant la finition reste tel quel, un canton neuf la reçoit',()=>{
 require('../scripts/qa-startup134.cjs').bootDocument134(); // le jeu installé enregistre les moteurs des révisions passées
 const O=globalThis.DeadwallOpenWorld217,K=globalThis.DeadwallWorldCantons217,Sites=globalThis.DeadwallWorldSites217,R2=globalThis.DeadwallCore.SiteDesign219Rules.before;
 assert.ok(O.engines.has(R2));assert.equal(R2.sites,globalThis.DeadwallCore.WorldSites217Rules.version-1);
 const h=O.home(SEED),c=K.at(h.x,h.y),cell=[[1,1],[-1,0],[0,1],[1,0]].map(([x,y])=>[c.cx+x,c.cy+y]),fresh=O.region(SEED,{},null),[cx,cy]=cell.find(q=>fresh.placesOf(...q).length);
 const link=O.bind({active:true,revision:R2,eras:[]},[K.id(cx,cy)],SEED),kept=O.region(SEED,{},link),raw=Sites.create(SEED,{detailVersion:13});
 let changed=0;for(const p of kept.placesOf(cx,cy)){const q=raw.site(p.id),n=fresh.site(p.id);
  assert.equal(hash([kept.plan(p,0),kept.detailAt(p,0)]),hash([raw.plan(q,0),raw.detailAt(q,0)]),p.id);if(hash(fresh.plan(n,0))!==hash(raw.plan(q,0)))changed++;}
 assert.ok(changed>0);
});
