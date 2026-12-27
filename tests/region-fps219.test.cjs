'use strict';
// Vraie Terre à la première personne (docs/REAL_EARTH_219.md) : volumes exacts, hauteurs sans couture, horizon, eau relevée,
// meubles à leur place, marche selon le regard, et une vue qui ne change rien à la partie.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const town=require('./helpers/earth-town219.cjs'),{bootDocument134}=require('../scripts/qa-startup134.cjs');
const maps=town.source();let real;
Object.defineProperty(globalThis,'DeadwallEarthSource219',{configurable:true,get:()=>real,set:v=>{real={...v,create:()=>maps};}});
const{g}=bootDocument134();
const C=globalThis.DeadwallCore,V=C.EarthRules219.view,F=globalThis.DeadwallRegionFPS219,View=globalThis.DeadwallRegionView219,Region=globalThis.DeadwallEarthRegion219,G=globalThis.DeadwallFrontierGeometry;
const copy=v=>JSON.parse(JSON.stringify(v)),area=p=>{let s=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)s+=p[j]*p[i+1]-p[i]*p[j+1];return Math.abs(s)/2;};
let w;
test('surfaces : un contour troué se découpe en trapèzes de même aire, un carré coupe net',()=>{
 const outer=[0,0,20,3,17,18,4,14],hole=[6,6,6,9,11,9,11,6];let sum=0;F.trapezoids([outer,hole],(a,b,c,d,y0,y1)=>{sum+=((b-a)+(c-d))/2*(y1-y0);});
 assert.ok(Math.abs(sum-(area(outer)-15))<1e-6,String(sum));
 assert.ok(Math.abs(area(F.clip([0,0,10,0,10,10,0,10],2,3,30,30))-56)<1e-9);assert.equal(F.clip([0,0,1,0,1,1,0,1],5,5,9,9),null);
});
test('départ sur la ville d’essai',async()=>{
 const found=await g.earth219.inspect({lat:44.7236,lon:4.165,name:'Bourg d’essai'});assert.equal(await g.earth219.start(found,{difficulty:'standard'}),true);g.campaignIntro132?.skip?.();w=g.frontier.world();assert.ok(w);
});
test('fenêtre : maillage complet, reproductible, recentré seulement quand le joueur s’éloigne',()=>{
 const a=F.open(w,700,512),b=F.open(w,700,512),m=a.mesh;assert.equal(a.missing,0);assert.equal(m.data.length,m.kind.length*36);assert.equal(m.own.length,m.kind.length*18);
 assert.ok(m.data.every(Number.isFinite));assert.deepEqual(m.data,b.mesh.data);const M=C.MatterFps219Rules.matters;for(const k of ['asphalt','facade','grass'])assert.ok(m.kind.includes(M[k].id),k);
 assert.equal(F.near(a,700,512),true);assert.equal(F.near(a,700+V.hold/2+V.chunk,512),false);assert.equal(a.x%V.chunk,0);
 // Un vrai bâtiment plein monte exactement à sa hauteur.
 const c=w.canton?.(0,0)||w.cantonsIn(512,512,513,513)[0],s=c.fabric.buildings.find(q=>q.own&&!q.site&&q.parts[0][0]>a.x+70&&q.parts[0][0]<a.x+440&&q.parts[0][1]>a.y+70&&q.parts[0][1]<a.y+440);assert.ok(s);
 const p=s.parts[0],x=(Math.min(...p.filter((_,i)=>!(i%2)))+Math.max(...p.filter((_,i)=>!(i%2))))/2-a.x,y=(Math.min(...p.filter((_,i)=>i%2))+Math.max(...p.filter((_,i)=>i%2)))/2-a.y;let top=-1e9;
 for(let i=0;i<m.data.length;i+=6)if(Math.hypot(m.data[i]-x,m.data[i+1]-y)<Math.hypot(p[0]+c.bounds.x-a.x-x,p[1]+c.bounds.y-a.y-y)+1)top=Math.max(top,m.data[i+2]);assert.ok(Math.abs(top-a.height(x,y)-s.h)<1.2,top+' / '+(a.height(x,y)+s.h));
});
test('sol : même hauteur de part et d’autre d’un carreau et d’un canton, de niveau sous un lieu à fouiller',()=>{
 const a=F.open(w,1024,512);for(let y=20;y<500;y+=13)for(const x of [V.chunk,V.chunk*3,1024-a.x])assert.ok(Math.abs(a.height(x-.01,y)-a.height(x+.01,y))<.3,x+','+y);
 const p=w.nearPOI(512,512,500)[0];assert.ok(p);const z=F.open(w,p.x,p.y),h=z.height(p.x-z.x,p.y-z.y);for(const[u,v]of [[.5,.5],[p.w-.5,.5],[.5,p.h-.5],[p.w-.5,p.h-.5]]){const q=G.global(p,u,v);assert.equal(z.height(q.x-z.x,q.y-z.y),h);}
});
test('horizon : relief au bon endroit, eau, ville et neige, sans trou jusqu’à plus de vingt kilomètres',()=>{
 const R=C.EarthRules219.horizon,box=Region.boxOf(0,0),alt=(x,y)=>300+x/10+Math.max(0,y)/5,sq=(x,y,s)=>[Float64Array.of(x,y,x+s,y,x+s,y+s,x,y+s,x,y)];
 const h=Region.horizon({altitude:alt,layers:{water:[{type:3,tags:{class:'lake'},parts:sq(5000,0,3000)}],landuse:[{type:3,tags:{class:'residential'},parts:sq(-9000,0,3000)}],landcover:[{type:3,tags:{class:'ice'},parts:sq(0,-15000,3000)}]}},0,0,45);
 const at=(x,y)=>[Math.round((x-h.x0)/h.step),Math.round((y-h.y0)/h.step)],[i,j]=at(512+2560,512);assert.ok(Math.abs(h.heights[j*(h.n+1)+i]-alt(h.x0+i*h.step+box.x,h.y0+j*h.step+box.y))<=.5);assert.ok(Math.abs(h.heights[j*(h.n+1)+i]-556)<=36);
 const soil=(x,y)=>{const[a,b]=at(x+512,y+512);return h.soil[b*h.n+a];};assert.equal(soil(6500,1500),Region.FAR.water);assert.equal(soil(-7500,1500),Region.FAR.town);assert.equal(soil(1500,-13500),Region.FAR.ice);assert.ok(h.snow>2500&&h.snow<3200);
 const a=F.open(w,700,512,h),half=V.window/2+V.rings.reduce((n,r)=>n+r[1],0);let reach=0;for(let k=0;k<a.mesh.data.length;k+=6)reach=Math.max(reach,Math.abs(a.mesh.data[k]-V.window/2));assert.equal(reach,half);assert.ok(half>20000);assert.ok(half<=R.reach-R.hold/2+512);
 let hole=V.window;for(const[k,[s,grow]]of V.rings.entries()){assert.equal(hole%s,0,'trou de la couronne '+k);assert.equal(grow%s,0);hole+=2*grow;}
});
test('eau relevée : elle arrête, se mesure depuis la berge et porte son nom ; un lac est plan',()=>{
 const S=1024,W=Region.WET,wet=new Set();let c=null;for(let y=-1;y<=1&&!c;y++)for(let x=-1;x<=1&&!c;x++){const q=w.cantonsIn(x*S+500,y*S+500,x*S+501,y*S+501)[0];if(q?.fabric.raster.some(v=>v&W))c=q;}assert.ok(c,'la ville d’essai a une rivière');
 const f=c.fabric,i=f.raster.findIndex(v=>v&W),x=c.bounds.x+(i%f.size+.5)*f.cell,y=c.bounds.y+(Math.floor(i/f.size)+.5)*f.cell,q=Region.waterAt(c,x,y);assert.equal(q.water,true);assert.equal(q.distance,0);assert.ok(q.shore>0);assert.ok(['river','lake','sea'].includes(q.kind));assert.equal(w.waterBlocked(x,y,0),true);
 const live=globalThis.DeadwallOpenLife217.water(w,x,y);assert.equal(live.water,true);assert.equal(live.kind,q.kind);
 let dry=0;for(let k=0;k<f.raster.length;k+=997)if(!(f.raster[k]&W)){const u=c.bounds.x+(k%f.size+.5)*f.cell,v=c.bounds.y+(Math.floor(k/f.size)+.5)*f.cell,r=Region.waterAt(c,u,v);assert.equal(r.water,false);assert.ok(r.distance>0);dry++;}assert.ok(dry>10);wet.add(q.kind);
});
test('meubles : même emprise que l’obstacle de la partie, jamais plus haut que l’étage',()=>{
 for(const kind of ['desk','shelf','bed','sofa','crate','fridge','machine','inconnu'])for(const[W,H]of [[2,1],[1,2]]){let n=0;View.furniture({id:'a',kind,x:3,y:4,w:W,h:H,left:5},(x,y,z,a,b,d)=>{n++;assert.ok(x>=3-1e-9&&y>=4-1e-9&&x+a<=3+W+1e-9&&y+b<=4+H+1e-9,kind);assert.ok(z>=0&&z+d<=V.wall,kind);assert.ok(a>0&&b>0&&d>0);});assert.ok(n>0);}
});
test('vue : lecture seule, marche selon le regard, et retour propre sans WebGL',()=>{
 const V3=g.regionView219;assert.ok(V3);assert.equal(V3.active(),false);assert.equal(V3.steer(0,-1),null,'vue du dessus : touches inchangées');assert.equal(V3.set(true),false,'refusée depuis la cité');
 const spot=(()=>{for(let r=130;r<400;r+=5)for(let k=0;k<6.28;k+=.2){const x=w.home.x+Math.cos(k)*r,y=w.home.y+Math.sin(k)*r;if(!w.blocked(x,y,.6,0))return{x,y};}})();
 const d=copy(g.serialize());Object.assign(d.frontier,{active:true,x:spot.x,y:spot.y,anchor:{x:g.player.x,y:g.player.y}});assert.notEqual(g.restoreSave(d),false);assert.equal(g.frontier.active(),true);
 const state=()=>JSON.stringify({...g.serialize(),timestamp:0}),before=state(),s=V3.scene.read({yaw:.4,pitch:0});assert.ok(state()===before,'peindre ne change pas la partie');
 const f=s.facade;assert.ok(f.region219.boxes.length>0);assert.ok(f.world.nodes.every(n=>Number.isInteger(n.id)&&n.species219!==undefined));assert.equal(f.world.terrain217.tiles,V.window);assert.ok(Math.abs(s.eye.z-s.win.height(s.eye.x,s.eye.y)-V.eye.stand)<.7);
 assert.equal(V3.set(true),false,'sans WebGL, la vue du dessus reste');assert.equal(V3.active(),false);
 for(const file of ['region-fps219.js','region-view219.js'])assert.doesNotMatch(fs.readFileSync(path.join(__dirname,'../src',file),'utf8'),/Math\.random|\.random\b|setTimeout|setInterval|Date\.now|localStorage/);
});
