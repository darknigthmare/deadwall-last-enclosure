'use strict';
// Volumes du plan de D-17 dans la vue FPS (src/plan-fps219.js) : mêmes emprises, orientations et hauteurs que la 2,5D,
// maillage gardé, niveaux de détail, garage et véhicule en service ; aucune écriture sur la partie.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {bootDocument134}=require('../scripts/qa-startup134.cjs'),{prepare}=require('./helpers/city-content150.cjs'),{buildTerrainGame217}=require('./helpers/terrain-game217.cjs');
const {g}=bootDocument134(),C=globalThis.DeadwallCore,P=globalThis.DeadwallPlanFPS219,R=C.PlanFps219Rules,T=C.TILE,E=globalThis.DeadwallExploration125,Render=globalThis.DeadwallVertical175Render,Lumen=globalThis.DeadwallLumenFPS219;
const start=(metric=true)=>{g.startNew('standard','17117','classic','balanced',metric);g.campaignIntro132?.skip?.();return g;};
const stamp=()=>{const d=g.serialize();delete d.timestamp;return JSON.stringify(d);};
const near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<=e,m+' : '+a+' ≠ '+b);
// Boîte englobante d'un élément tracé seul, au détail demandé.
function trace(o,lod=0){
 const p=new P.Pen();p.lod=lod;p.at(o.x,o.y,o.z,o.angle);o.make(p);const b={l:1/0,t:1/0,r:-1/0,b:-1/0,low:1/0,high:-1/0,n:p.length/6};
 for(let i=0;i<p.length;i+=6){const [x,y,z]=p.data.subarray(i,i+3);b.l=Math.min(b.l,x);b.r=Math.max(b.r,x);b.t=Math.min(b.t,y);b.b=Math.max(b.b,y);b.low=Math.min(b.low,z);b.high=Math.max(b.high,z);}
 return b;
}
const at=(list,x,y)=>list.filter(o=>Math.abs(o.x*T-x)<1e-6&&Math.abs(o.y*T-y)<1e-6);

test('le module est public, chargé par la page, le cache et le peintre ; il ne tire, n’écrit ni ne minute rien',()=>{
 const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8'),code=read('src/plan-fps219.js').replace(/\/\/.*$/gm,'');
 assert.match(read('index.html'),/src="src\/plan-fps219\.js"/);assert.match(read('sw.js'),/"src\/plan-fps219\.js"/);assert.match(read('src/vertical-citadel175-render.js'),/DeadwallPlanFPS219/);
 assert.ok(!/Math\.random|Date\.now|performance|setTimeout|setInterval|requestAnimationFrame|localStorage/.test(code));assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.low));
 assert.ok(R.low.near<R.near&&R.low.mid<R.mid&&R.low.small<R.small);
});

test('maisons, stations et clôtures : mêmes places, emprises et hauteurs que le plan',()=>{
 start();const plan=g.exploration125.plan,G=C.CityGeometry202.presentation,list=P.items(g,null);assert.ok(plan.backyards.length&&plan.stations.length&&plan.settlements.length);
 const houses=[...plan.settlements.flatMap(s=>s.buildings),...plan.backyards.map(y=>y.house)];
 for(const h of houses){const o=at(list,h.x,h.y);assert.ok(o.length,'maison peinte');const b=trace(o[0]),floors=(h.kind||h.type)==='twoStorey'?2:1;
  for(const [a,e]of [[b.l,(h.x-h.w/2)/T-G.roofOverhangMetres],[b.r,(h.x+h.w/2)/T+G.roofOverhangMetres]])near(a,e,.35,'largeur');assert.ok(b.low>=0&&b.high>floors*G.storeyHeightMetres,'murs et toit');assert.ok(b.high<floors*G.storeyHeightMetres+4.5,'toit crédible');}
 for(const s of plan.stations){const b=trace(at(list,s.x,s.y)[0]);near(b.high,G.storeyHeightMetres,.5,'mur de station');assert.ok(b.l<=(s.x-s.w/2)/T+.01&&b.r>=(s.x+s.w/2)/T-.01&&b.t<=(s.y-s.h/2)/T+.01&&b.b>=(s.y+s.h/2)/T-.01);}
 for(const y of plan.backyards)for(const s of y.solids.filter(o=>o.kind==='palisade')){const b=trace(at(list,s.x+s.w/2,s.y+s.h/2)[0]);assert.ok(b.high>1.6&&b.high<2.2);near(Math.max(b.r-b.l,b.b-b.t),Math.max(s.w,s.h)/T,.25,'longueur de clôture');}
});

test('décor récoltable : emprise et orientation de l’objet, hauteur de son espèce ; aucune face vide',()=>{
 start();const list=P.items(g,null),heights={container:[2.4,2.8],waterTank:[3,3.6],streetLamp:[4.2,4.8],powerPylon:[5.8,6.4],tent:[1.5,2.2],guardBooth:[2.7,3.1],bus:[2.8,3.2],van:[1.9,2.3],sedan:[1.3,1.6],ruinedHouse:[1.5,3.2]};const seen=new Set();
 for(const n of g.world.nodes){if(n.depleted||!n.body202)continue;const o=at(list,n.x,n.y);assert.ok(o.length,n.sceneryKind);const b=trace(o[0]),k=n.sceneryKind||(n.type==='fuel'?'pickup':['','sedan','van','truck'][n.variant%4]),h=heights[k];seen.add(k);
  if(h)assert.ok(b.high>=h[0]&&b.high<=h[1],k+' haut de '+b.high);
  if(['container','waterTank','ruinedHouse','bus','van','sedan'].includes(k)){near((b.r-b.l)*T,n.body202.w,12,k+' largeur');near((b.b-b.t)*T,n.body202.h,14,k+' profondeur');}}
 for(const k of ['container','waterTank','tent','sedan','van'])assert.ok(seen.has(k),k+' présent dans la ville');
 for(const o of list)for(const lod of [0,1,2]){const b=trace(o,lod);assert.ok(b.n>0&&Number.isFinite(b.l+b.r+b.t+b.b+b.high),'volume fini');assert.ok(b.low>=o.z-.001,'rien sous le sol');}
});

test('véhicule fouillé : il reste, portière ouverte ; gisement épuisé : il disparaît ; le maillage suit',()=>{
 start();const eye={x:64,y:64},car=g.world.nodes.find(n=>n.sceneryKind==='bus'&&!n.depleted),tree=g.world.nodes.find(n=>n.type==='wood'&&!n.sceneryKind&&!n.depleted),before=P.decor(g,null,eye),n=trace(at(P.items(g,null),car.x,car.y)[0]).n;
 car.depleted=true;car.amount=0;tree.depleted=true;tree.amount=0;const after=P.decor(g,null,eye),list=P.items(g,null);assert.notEqual(after,before);
 assert.ok(trace(at(list,car.x,car.y)[0]).n>n);assert.equal(at(list,tree.x,tree.y).length,0);
});

test('cache : même maillage tant que rien ne change, refait au-delà du pas ; du plus proche au plus lointain ; low allégé',()=>{
 start();const saved=stamp(),eye={x:40,y:40},a=P.decor(g,null,eye),builds=P.diagnostics().builds;
 for(let i=0;i<50;i++)assert.equal(P.decor(g,null,{x:40+i*.1,y:40}),a);assert.equal(P.diagnostics().builds,builds);
 const b=P.decor(g,null,{x:40+R.step+1,y:40});assert.notEqual(b,a);assert.equal(P.diagnostics().builds,builds+1);
 const far=i=>Math.hypot(b.data[i]-49,b.data[i+1]-40),mean=(from,to)=>{let s=0,n=0;for(let i=from;i<to;i+=6){s+=far(i);n++;}return s/n;},end=b.length-b.length%6;
 assert.ok(mean(0,6000)<25&&mean(end-6000,end)>60,'tri par distance');
 const quality=g.settings.quality;try{g.settings.quality='low';const low=P.decor(g,null,{x:49,y:40});assert.ok(low.length<b.length*.75,low.length+' / '+b.length);assert.ok(low.field.length<b.field.length);}finally{g.settings.quality=quality;}
 assert.ok(b.length/6<120000,'sommets bornés : '+b.length/6);for(const {box}of b.field)assert.ok(box.w>0&&box.h>0&&box.d>0&&Number.isFinite(box.x+box.y+box.z));
 assert.equal(stamp(),saved,'partie inchangée');
});

test('les volumes tiennent dans le tampon fixe du peintre ; le même maillage n’est pas renvoyé',()=>{
 start();const m=Render.createStaticMesh();const d=P.decor(g,null,{x:64,y:64}),boxes=[{box:{x:0,y:0,z:0,w:1,h:1,d:1},tint:[1,1,1]}];
 assert.equal(m.update(boxes,d),true);const n=m.mesh.length;assert.equal(n,d.length+36*6);assert.equal(m.update(boxes,d),false);assert.equal(m.update(boxes),true);assert.equal(m.mesh.length,n-d.length);
});

test('garage : les véhicules rentrés sont dans leur bâtiment, l’avant à la porte ; le véhicule en service roule avec les acteurs',()=>{
 start(false);const b=prepare(g,'expeditionGarage'),FLEET=C.WorldEvolution.RULES.vehicles;const bays=['compact','van'].map((model,i)=>({garage:b.id,model,vehicle:{id:900+i,health:50}}));
 const view=Object.create(g);Object.defineProperty(view,'garage219',{value:{bays:()=>bays}});const plain=P.items(g,null).length,list=P.items(view,null);assert.equal(list.length,plain+2);
 for(const o of list.slice(-2)){const t=trace(o);assert.ok(t.l>=b.gx-.01&&t.r<=b.gx+b.w+.01,'dans la largeur du garage');assert.ok(t.b>b.bottom/T+.2&&t.b<b.bottom/T+1,'avant visible à la porte');assert.ok(t.t>=b.gy-.01);}
 assert.ok(trace(list.at(-2)).r<=trace(list.at(-1)).l+.2,'travées distinctes');
 const v={id:950,type:'break',x:3000,y:3100,angle:0,health:FLEET.break.health,metric174:1},out=new Render.VertexBuffer();Object.defineProperty(view,'expeditions',{value:{car:()=>v,state:g.expeditions.state}});
 P.service(view,null,out);assert.ok(out.length>0);let l=1/0,r=-1/0;for(let i=0;i<out.length;i+=6){l=Math.min(l,out.data[i]);r=Math.max(r,out.data[i]);}near((l+r)/2,v.x/T,.4,'centré');near(r-l,FLEET.break.w,.4,'longueur');
 const n=out.length;v.regionAway=true;P.service(view,null,out);assert.equal(out.length,n,'parti en région : non peint');
});

test('campagne sans plan, image d’un invité et relief : gisements peints, à leur palier, sans erreur',()=>{
 start(false);assert.ok(P.decor(g,null,{x:64,y:64}).length>0);
 // Façade d'un invité : ni plan, ni région, ni garage, ni réglage de qualité.
 const guest={world:{nodes:g.world.nodes,buildings:new Map(),seed:g.world.seed},settings:{reducedMotion:false}},only=P.items(guest,null);assert.equal(only.length,g.world.nodes.filter(n=>!n.depleted&&n.amount>0||n.depleted&&n.sceneryKind&&E.isVehicleNode(n)).length);
 guest.world.nodes=[...g.world.nodes];assert.ok(P.decor(guest,null,{x:64,y:64}).length>0);
 const Lw=require('../src/world-local217.js'),TF=globalThis.DeadwallTerrainFPS217||require('../src/terrain-fps217.js'),relief=buildTerrainGame217(g,s=>Lw.describe(s),17117,{}),game=relief.g||relief.game||relief;
 const high=P.items(game,TF).filter(o=>o.z>0);assert.ok(game.world.terrain217);for(const o of high)near(o.z,TF.elevation(game.world,o.x*T,o.y*T),1e-9,'palier');
});

test('un plan illisible rend les volumes d’origine au lieu d’arrêter le jeu',()=>{
 const warn=console.warn;let said=0;console.warn=()=>{said++;};
 try{const world={nodes:[{id:1,x:NaN,y:1,amount:1,get type(){throw Error('illisible');}}],buildings:new Map()};assert.equal(P.decor({world,settings:{}},null,{x:0,y:0}),null);assert.equal(said,1);}finally{console.warn=warn;}
});
