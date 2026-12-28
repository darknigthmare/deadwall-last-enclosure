// Vraie Terre 219 : peinture des lieux réels (docs/REAL_EARTH_219.md). Lecture seule du relevé : ni stock, ni dégât, ni tirage de
// partie, ni horloge. Mêmes contours et mêmes hauteurs en 2,5D, sur la minicarte, sur l'atlas et à la première personne.
(function(root,factory){
 const node=typeof module==='object'&&module.exports,api=factory(root,root.DeadwallCore||(node?require('./core.js'):null),node?require('./earth219.js'):root.DeadwallEarth219,node?require('./earth-data219.js'):root.DeadwallEarthData219,node?require('./earth-city219.js'):root.DeadwallEarthCity219);
 if(node)module.exports=api;root.DeadwallEarthArt219=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.earth219)api.install(root.DEADWALL);
})(globalThis,function(root,C,E,D,City){
 'use strict';
 const R=C.EarthRules219,A=R.art,TILE=C.TILE,S=C.LocalMap217Rules.generationTiles[12],RISE=(C.CityGeometry202?.presentation?.projectedHeightUnitsPerMetre||16)/TILE;
 const Matter=()=>{const M=root.DeadwallMatter219;return M?.enabled?.()?M:null;},hash=n=>{n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b);return((n^n>>>16)>>>0)/4294967296;};
 const css=(c,k=1)=>'rgb('+c.map(v=>Math.max(0,Math.min(255,Math.round(v*k)))).join(',')+')';
 const ring=(c,p)=>{for(let i=0;i<p.length;i+=2)i?c.lineTo(p[i],p[i+1]):c.moveTo(p[i],p[i+1]);c.closePath();};

 // Voies ferrées vues du dessus : ballast, traverses, puis les deux rails. `trace` pose le tracé, en mètres.
 function rails(c,trace,fine=true){
  const L=R.rails,line=(w,color,dash=[])=>{c.setLineDash?.(dash);c.lineWidth=w;c.strokeStyle=color;c.beginPath();trace(c);c.stroke();},wood=css(L.wood),stone=css(L.stone),dash=[.3,L.pitch-.3];
  c.save();c.lineCap='butt';c.lineJoin='round';line(L.ballast,stone);if(fine)line(L.sleeper,wood,dash);line(L.gauge+L.head,css(L.steel));line(L.gauge-L.head,stone);if(fine)line(L.gauge-L.head,wood,dash);c.setLineDash?.([]);c.restore();
 }
 // Volume prêt à peindre : murs tournés vers le bas de l'écran, toit, emprise. Une fois par bâtiment.
 // Manière de bâtir du lieu relevé de cette graine ; aucune chez l'invité, qui ne connaît pas le lieu.
 const mannerOf=(seed,r=E.record())=>r?.seed===seed&&r.state?.place?City.manner(r.state.place.lat,r.state.place.lon):null;
 const blend=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
 function solid(parts,h,key,manner=null){
  let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;for(let i=0;i<parts[0].length;i+=2){l=Math.min(l,parts[0][i]);r=Math.max(r,parts[0][i]);t=Math.min(t,parts[0][i+1]);b=Math.max(b,parts[0][i+1]);}
  const walls=[],edges=[];parts.forEach((p,n)=>{let area=0;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)area+=p[j]*p[i+1]-p[i]*p[j+1];const way=Math.sign(area)*(n?-1:1);
   for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){const dx=p[i]-p[j],dy=p[i+1]-p[j+1],d=Math.hypot(dx,dy);if(d<.05)continue;const nx=dy/d*way,ny=-dx/d*way,e={ax:p[j],ay:p[j+1],bx:p[i],by:p[i+1],d,nx,ny};edges.push(e);if(ny>.02)walls.push(e);}});
  walls.sort((a,b)=>Math.min(a.ay,a.by)-Math.min(b.ay,b.by));const tone=hash(key),look=manner&&h>=R.manners.tower.high&&hash(key+31)<R.manners.tower.share?R.manners.glass:manner,mix=look?.mix||0,wall=blend(A.walls[Math.floor(tone*A.walls.length)],look?.wall||[0,0,0],mix),roof=blend(A.roofs[Math.floor(hash(key+77)*A.roofs.length)],look?.roof||[0,0,0],mix);
  return{parts,h,key,l,t,r,b,walls,edges,wall,roof,manner:look?look.id:null,drawn:Math.min(h,A.drawn)*RISE};
 }
 function paint(c,s,alpha=1){
  const M=Matter(),H=s.drawn;c.save();c.globalAlpha=alpha;
  // Ombre au sol, du même côté pour tous.
  c.fillStyle='rgba(12,15,12,.26)';c.beginPath();c.save();c.translate(H*.5,H*.22);for(const p of s.parts)ring(c,p);c.restore();c.fill('evenodd');
  for(const w of s.walls){
   const light=.72+.24*w.ny-.2*w.nx;c.beginPath();c.moveTo(w.ax,w.ay);c.lineTo(w.bx,w.by);c.lineTo(w.bx,w.by-H);c.lineTo(w.ax,w.ay-H);c.closePath();c.fillStyle=css(s.wall,light);c.fill();
   const grain=M?.over(c,'plaster',{unit:1});if(grain){c.fillStyle=grain;c.fill();}
   // Baies : une par travée, noires ou barrées.
   const bays=Math.min(24,Math.floor(w.d/A.bay)),floors=Math.max(1,Math.round(Math.min(s.h,A.drawn)/3));if(bays&&w.ny>.25)for(let f=0;f<floors;f++)for(let k=0;k<bays;k++){const u=(k+.5)/bays,q=hash(s.key*31+k*7+f*131+Math.round(w.ax*3)),x=w.ax+(w.bx-w.ax)*u,y=w.ay+(w.by-w.ay)*u-(f+.62)/floors*H,ux=(w.bx-w.ax)/w.d*.5,uy=(w.by-w.ay)/w.d*.5,z=H/floors*.44;
    c.fillStyle=q>.86?'#6a5740':q>.42?'#1c2322':'#343f3d';c.beginPath();c.moveTo(x-ux,y-uy);c.lineTo(x+ux,y+uy);c.lineTo(x+ux,y+uy-z);c.lineTo(x-ux,y-uy-z);c.closePath();c.fill();}
  }
  c.translate(0,-H);c.beginPath();for(const p of s.parts)ring(c,p);c.fillStyle=css(s.roof);c.fill('evenodd');
  for(const[name,a]of [['asphalt',.75],['soil',hash(s.key+5)*.7]]){const p=M?.over(c,name,{unit:1});if(p){c.globalAlpha=alpha*a;c.fillStyle=p;c.fill('evenodd');}}c.globalAlpha=alpha;
  c.strokeStyle='rgba(20,20,17,.7)';c.lineWidth=.22;c.stroke();c.strokeStyle='rgba(232,220,184,.2)';c.lineWidth=.08;c.stroke();c.restore();
 }
 const covers=(s,x,y)=>x>s.l-.5&&x<s.r+.5&&y>s.t-s.drawn-1&&y<s.b;

 // --- Cité ---
 const CITY=new WeakMap();
 function city(g){const r=g?.world?.earth219||g?.earth219?.record?.();if(!r||!g.world?.terrain217?.built)return null;let v=CITY.get(r);if(!v)CITY.set(r,v=r.survey.buildings.map(b=>solid(b.parts.map(p=>p.map(n=>n/10)),b.height,b.id*911+r.seed%9973,mannerOf(r.seed,r))));return v;}
 const surveyOf=g=>(g.world.earth219||g.earth219?.record?.())?.survey,cityRails=g=>surveyOf(g)?.rails||[],cityWalls=g=>surveyOf(g)?.parapets||[];
 function cityEntries(g,view){
  const list=city(g)||[],out=[],px=g.player.x/TILE,py=g.player.y/TILE,lines=list.length||city(g)?cityRails(g):[];
  if(lines.length)out.push({kind:1,id:218999999,depth:-1e9,draw:c=>{c.save();c.beginPath();c.rect(0,0,S*TILE,S*TILE);c.clip();c.scale(TILE,TILE);rails(c,k=>{for(const q of lines){k.moveTo(q[0]/10,q[1]/10);k.lineTo(q[2]/10,q[3]/10);}});c.restore();}});
  // Ponts : ombre portée et garde-corps, comme dans la région.
  const walls=city(g)?cityWalls(g):[];if(walls.length)out.push({kind:1,id:218999998,depth:-1e9+1,draw:c=>{c.save();c.beginPath();c.rect(0,0,S*TILE,S*TILE);c.clip();c.scale(TILE,TILE);c.lineCap='square';
   for(const[color,w,d]of [['rgba(10,14,12,.35)',.9,.35],['#a39d8b',.4,0]]){c.strokeStyle=color;c.lineWidth=w;c.beginPath();for(const q of walls){c.moveTo(q[0]/10+d,q[1]/10+d);c.lineTo(q[2]/10+d,q[3]/10+d);}c.stroke();}c.restore();}});
  for(const s of list){if(view&&typeof g.visible==='function'&&!g.visible((s.l+s.r)/2*TILE,(s.t+s.b-s.drawn)/2*TILE,(Math.hypot(s.r-s.l,s.b-s.t)/2+s.drawn)*TILE,view))continue;
   out.push({kind:1,id:219000000+s.key,depth:s.b*TILE,draw:c=>{c.save();c.beginPath();c.rect(0,0,S*TILE,S*TILE);c.clip();c.scale(TILE,TILE);paint(c,s,covers(s,px,py)?.4:1);c.restore();}});}
  return out;
 }
 // Première personne : murs à leur vraie orientation, toits par bandes, sur le relief de la cité.
 const FPS=new WeakMap();
 function fpsBoxes(g,T){
  if(g.region219)return g.region219.boxes;
  const list=city(g);if(!list||!T?.elevation)return[];let out=FPS.get(list);if(out)return out;out=[];const M=root.DeadwallMatterFPS219,mark=(t,m)=>M?.mark&&M.M?M.mark(t,M.M[m]??M.M.concrete):t;
  list.forEach(s=>{const mid=[Math.max(1,Math.min(S-1,(s.l+s.r)/2)),Math.max(1,Math.min(S-1,(s.t+s.b)/2))],z=T.elevation(g.world,mid[0]*TILE,mid[1]*TILE),wall=mark(s.wall.map(v=>v/255*.8),'concrete'),dark=mark([.07,.09,.09],'concrete'),roof=mark(s.roof.map(v=>v/255*.8),'concrete');
   for(const e of s.edges){const x=(e.ax+e.bx)/2,y=(e.ay+e.by)/2,pose={x,y,yaw:Math.atan2(e.by-e.ay,e.bx-e.ax)};out.push({box:{x:x-e.d/2,y:y-.15,z:z-3,w:e.d,h:.3,d:s.h+3},tint:wall,pose});
    // Fenêtres en bandeau, une par étage : le compte des étages se lit de loin.
    if(e.d>3&&list.length<400)for(let f=0;f<Math.min(12,Math.floor(s.h/3));f++)out.push({box:{x:x-e.d/2+.7,y:y-.18,z:z+f*3+1.1,w:e.d-1.4,h:.36,d:1.1},tint:dark,pose});}
   const x0=Math.floor(s.l)-1,y0=Math.floor(s.t)-1,x1=Math.ceil(s.r)+1,y1=Math.ceil(s.b)+1,size=Math.max(x1-x0,y1-y0),in1=new Uint8Array(size*size);D.fill({x:x0,y:y0,n:size},s.parts,i=>in1[i]=1);let open=[];
   for(let y=y0;y<=y1;y++){const runs=[];if(y<y1)for(let x=x0;x<x1;x++)if(in1[(y-y0)*size+x-x0]){const a=x;while(x<x1&&in1[(y-y0)*size+x-x0])x++;runs.push([a,x]);}
    open=runs.map(([a,b])=>open.find(o=>o.a===a&&o.b===b)||{a,b,y}).map(o=>(o.end=y+1,o)).concat(open.filter(o=>o.end===y&&!runs.some(([a,b])=>a===o.a&&b===o.b)&&(out.push({box:{x:o.a,y:o.y,z:z+s.h-.3,w:o.b-o.a,h:o.end-o.y,d:.3},tint:roof}),false)));}});
  // Voies : ballast et rails, tronçon par tronçon, sur le relief.
  const L=R.rails,stone=mark(L.stone.map(v=>v/255*.8),'earth'),steel=mark(L.steel.map(v=>v/255*.8),'plain');
  for(const q of cityRails(g)){const[ax,ay,bx,by]=q.map(v=>v/10),x=(ax+bx)/2,y=(ay+by)/2,d=Math.hypot(bx-ax,by-ay)+.1,z=T.elevation(g.world,x*TILE,y*TILE),pose={x,y,yaw:Math.atan2(by-ay,bx-ax)};out.push({box:{x:x-d/2,y:y-L.ballast/2,z:z-.2,w:d,h:L.ballast,d:.3},tint:stone,pose});for(const s of [-1,1])out.push({box:{x:x-d/2,y:y+s*L.gauge/2-L.head/2,z:z+.08,w:d,h:L.head,d:.14},tint:steel,pose});}
  const B=R.bridges.city,rail=mark(R.bridges.tint,'concrete');
  for(const q of cityWalls(g)){const[ax,ay,bx,by]=q.map(v=>v/10),x=(ax+bx)/2,y=(ay+by)/2,l=Math.hypot(bx-ax,by-ay)||1,nx=-(by-ay)/l,ny=(bx-ax)/l,z=Math.max(...[-.9,.9].map(d=>T.elevation(g.world,(x+nx*d)*TILE,(y+ny*d)*TILE)));out.push({box:{x:x-l/2-.05,y:y-B.side/2,z:z-B.slab,w:l+.1,h:B.side,d:B.slab+B.wall},tint:rail,pose:{x,y,yaw:Math.atan2(by-ay,bx-ax)}});}
  FPS.set(list,out);return out;
 }

 // --- Région ---
 const LIST=new WeakMap();
 function region(c){let v=LIST.get(c);if(!v){const x=c.bounds.x,y=c.bounds.y;LIST.set(c,v={solids:c.fabric.buildings.filter(b=>!b.site).map((b,n)=>solid(b.parts.map(p=>Array.from(p,(q,i)=>q+(i%2?y:x))),b.h,n*911+c.cx*37+c.cy*101+c.seed%9973,mannerOf(c.seed))),image:null,relief:null});}return v;}
 const canvas=(w,h)=>{try{const c=typeof root.OffscreenCanvas==='function'?new root.OffscreenCanvas(w,h):root.document?.createElement?.('canvas');if(!c)return null;c.width=w;c.height=h;return c.getContext?.('2d')?.createImageData?c:null;}catch{return null;}};
 // Ombrage du relief et courbes de niveau, une fois par canton (un pixel pour quatre mètres).
 function relief(c){
  const v=region(c);if(v.relief!==null)return v.relief;const f=c.fabric,n=256,k=canvas(n,n);v.relief=false;if(!k||!f.heights.length)return false;
  const g=c.bounds.w/f.relief+1,x=k.getContext('2d'),d=x.createImageData(n,n),H=new Float32Array(n*n);if(!d?.data)return false;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const u=(i+.5)*(g-1)/n,w=(j+.5)*(g-1)/n,a=Math.floor(u),b=Math.floor(w),q=(p,r)=>f.heights[Math.min(g-1,r)*g+Math.min(g-1,p)]/10,fu=u-a,fw=w-b;H[j*n+i]=(q(a,b)*(1-fu)+q(a+1,b)*fu)*(1-fw)+(q(a,b+1)*(1-fu)+q(a+1,b+1)*fu)*fw;}
  const at=(i,j)=>H[Math.max(0,Math.min(n-1,j))*n+Math.max(0,Math.min(n-1,i))];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=(j*n+i)*4,s=((at(i+1,j)-at(i-1,j))+(at(i,j+1)-at(i,j-1)))/16,h=at(i,j),line=Math.floor(h/A.contour)!==Math.floor(at(i+1,j)/A.contour)||Math.floor(h/A.contour)!==Math.floor(at(i,j+1)/A.contour),main=line&&(Math.floor(h/A.contour/5)!==Math.floor(at(i+1,j)/A.contour/5)||Math.floor(h/A.contour/5)!==Math.floor(at(i,j+1)/A.contour/5));
   if(line){d.data[o]=116;d.data[o+1]=84;d.data[o+2]=52;d.data[o+3]=main?120:58;}else{const l=s>0?236:14;d.data[o]=l;d.data[o+1]=l;d.data[o+2]=l*.8;d.data[o+3]=Math.min(130,Math.abs(s)*190);}}
  x.putImageData(d,0,0);return v.relief=k;
 }
 // Noms relevés : lieu-dit, eau, sommet. `size` : hauteur du texte dans l'unité du dessin.
 const INK=['rgba(244,232,196,.92)','rgba(176,214,226,.95)','rgba(240,214,150,.95)'],caption=q=>q[0]===2?'▲ '+q[3]+(q[4]?' '+q[4].toLocaleString('fr-FR')+' m':''):q[3];
 function label(c,q,x,y,size){c.save();c.font=(q[0]===1?'italic ':'')+'600 '+size+'px sans-serif';c.textAlign='center';c.lineJoin='round';c.lineWidth=size*.22;c.strokeStyle='rgba(14,20,16,.75)';const t=caption(q);c.strokeText?.(t,x,y);c.fillStyle=INK[q[0]];c.fillText?.(t,x,y);c.restore();}
 const shape=(c,f,parts)=>{for(const p of parts){for(let i=0;i<p.length;i+=2){const x=c.bounds.x+p[i]/10,y=c.bounds.y+p[i+1]/10;i?f.lineTo(x,y):f.moveTo(x,y);}}};
 function ground(ctx,world,view,{map=false}={}){
  const list=world.cantonsIn?.(view.l,view.t,view.r,view.b)||[];if(!list.length||!list[0].fabric)return false;ctx.save();ctx.beginPath();ctx.rect(view.l,view.t,view.r-view.l,view.b-view.t);ctx.clip();
  for(const c of list){const f=c.fabric,b=c.bounds;
   if(f.unknown){ctx.fillStyle='#1b211c';ctx.fillRect(b.x,b.y,b.w,b.h);ctx.fillStyle='rgba(226,214,176,.55)';ctx.font='bold 9px sans-serif';ctx.textAlign='center';ctx.fillText?.('CANTON EN COURS DE RELEVÉ',b.x+b.w/2,b.y+b.h/2);continue;}
   ctx.save();ctx.beginPath();ctx.rect(b.x,b.y,b.w,b.h);ctx.clip();const k=relief(c);if(k){ctx.imageSmoothingEnabled=true;ctx.drawImage(k,b.x,b.y,b.w,b.h);}
   ctx.lineCap='round';ctx.lineJoin='round';for(const[color,grow]of [['rgba(88,78,54,.7)',3],['#2f4b4e',0]]){for(const[w,parts]of f.streams){ctx.beginPath();shape(c,ctx,parts);ctx.strokeStyle=color;ctx.lineWidth=w+grow;ctx.stroke();}for(const parts of f.water){ctx.beginPath();shape(c,ctx,parts);if(grow){ctx.strokeStyle=color;ctx.lineWidth=grow;ctx.stroke();}else{ctx.fillStyle=color;ctx.fill('evenodd');}}}
   if(f.rails.length)rails(ctx,k=>shape(c,k,f.rails),!map);
   if(map){ctx.fillStyle='rgba(44,40,33,.9)';ctx.beginPath();for(const s of region(c).solids)if(s.r>view.l&&s.l<view.r&&s.b>view.t&&s.t<view.b)for(const p of s.parts)ring(ctx,p);ctx.fill('evenodd');}
   ctx.restore();}
  ctx.restore();return true;
 }
 function regionEntries(v,view){
  if(v.z!==0||!v.world.unbounded)return[];const out=[];for(const c of v.world.cantonsIn?.(view.l,view.t,view.r,view.b+A.drawn)||[]){const f=c.fabric,h=v.world.home;if(!f)return out;if(f.unknown)continue;
   for(const s of region(c).solids)if(s.r>view.l&&s.l<view.r&&s.b>view.t&&s.t-s.drawn<view.b&&!(s.l>=h.minX&&s.r<=h.maxX&&s.t>=h.minY&&s.b<=h.maxY))out.push({kind:'building219',id:'terre:'+c.id+':'+s.key,depth:s.b,draw:k=>paint(k,s,covers(s,v.x,v.y)?.4:1)});
   // Ponts : ombre portée et garde-corps, de part et d'autre de la chaussée.
   for(const q of f.decks||[]){const p=[];let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;for(let i=2;i<q.length;i+=4){const X=c.bounds.x+q[i]/10,Y=c.bounds.y+q[i+1]/10;p.push(X,Y);l=Math.min(l,X);r=Math.max(r,X);t=Math.min(t,Y);b=Math.max(b,Y);}if(r+9<view.l||l-9>view.r||b+9<view.t||t-9>view.b)continue;
    out.push({kind:'street219',id:'pont:'+c.id+':'+q[2]+','+q[3]+','+q[0],depth:-Infinity,draw:k=>{const h=q[1]/20+.2,line=d=>{k.beginPath();for(let i=0;i<p.length;i+=2){const a=Math.max(0,i-2),z=Math.min(p.length-2,i+2),dx=p[z]-p[a],dy=p[z+1]-p[a+1],n=Math.hypot(dx,dy)||1,X=p[i]-dy/n*d,Y=p[i+1]+dx/n*d;i?k.lineTo(X,Y):k.moveTo(X,Y);}k.stroke();};
     k.save();k.lineCap='butt';k.lineJoin='round';for(const s of [-1,1]){k.strokeStyle='rgba(10,14,12,.35)';k.lineWidth=.9;line(s*(h+.45));k.strokeStyle='#a39d8b';k.lineWidth=.4;line(s*h);}k.restore();}});}
   for(const q of f.marks){const X=c.bounds.x+q[1]/10,Y=c.bounds.y+q[2]/10;if(X>view.l&&X<view.r&&Y>view.t&&Y<view.b)out.push({kind:'street219',id:'nom:'+c.id+':'+q[0]+q[3],depth:-Infinity,draw:k=>label(k,q,X,Y,q[0]?1.7:2.4)});}
   for(const[x,y,name]of f.names){const X=c.bounds.x+x/10,Y=c.bounds.y+y/10;if(X>view.l&&X<view.r&&Y>view.t&&Y<view.b)out.push({kind:'street219',id:'rue:'+c.id+':'+name,depth:-Infinity,draw:k=>{k.save();k.font='600 1.5px sans-serif';k.textAlign='center';k.fillStyle='rgba(238,230,200,.62)';k.fillText?.(name,X,Y);k.restore();}});}}
  return out;
 }
 // Vignette d'un canton pour l'atlas : relief, eau, bâti et milieux relevés ; rien d'un lieu ordinaire.
 function thumb(seed,cx,cy){
  const r=E.record();if(!r||r.seed!==seed)return null;const p=root.DeadwallWorldCantonGen217.generate(seed,cx,cy),f=p.fabric,v=region(p);if(v.image)return v.image;const n=512,k=canvas(n,n),colors=new Array(p.cells*p.cells).fill('#34452f');if(!k)return{canvas:null,colors};
  const x=k.getContext('2d');x.fillStyle=f.unknown?'#1b211c':'#4d5a3e';x.fillRect(0,0,n,n);
  if(!f.unknown){const defs=thumb.defs||=new Map([...C.BiomeRules135.defs,...C.EcologyRules164.defs].map(d=>[d.id,d.palette?.base]));const m=p.cells;for(let i=0;i<m*m;i++){x.fillStyle=defs.get(root.DeadwallWorldCantonGen217.BIOMES[p.biomes[i]])||'#5a654a';x.fillRect(i%m*n/m,Math.floor(i/m)*n/m,n/m,n/m);}
   x.save();x.scale(n/p.bounds.w,n/p.bounds.h);x.translate(-p.bounds.x,-p.bounds.y);const h=relief(p);if(h)x.drawImage(h,p.bounds.x,p.bounds.y,p.bounds.w,p.bounds.h);x.fillStyle='#2f4b4e';for(const w of f.water){x.beginPath();shape(p,x,w);x.fill('evenodd');}x.strokeStyle='#2f4b4e';for(const[w,q]of f.streams){x.lineWidth=Math.max(5,w);x.beginPath();shape(p,x,q);x.stroke();}
   if(f.rails.length){x.strokeStyle='#14130f';x.lineWidth=5;x.beginPath();shape(p,x,f.rails);x.stroke();}
   x.fillStyle='#2b2821';x.beginPath();for(const s of v.solids)for(const q of s.parts)ring(x,q);x.fill('evenodd');x.restore();}
  return v.image={canvas:k,colors};
 }
 // Noms sur l'atlas : taille constante à l'écran (`scale` : pixels par mètre), sommets d'abord, jamais l'un sur l'autre.
 function captions(c,seed,cantons,scale){
  const r=E.record();if(!r||r.seed!==seed)return 0;const list=[],put=[];for(const[cx,cy]of cantons){const p=root.DeadwallWorldCantonGen217.generate(seed,cx,cy);if(!p.fabric.unknown)for(const q of p.fabric.marks)list.push([q,p.bounds.x+q[1]/10,p.bounds.y+q[2]/10]);}
  const rank=[1,2,0];list.sort((a,b)=>rank[a[0][0]]-rank[b[0][0]]);for(const[q,x,y]of list){const w=(caption(q).length*7+14)/scale,h=20/scale;if(put.some(k=>Math.abs(k[0]-x)<(k[2]+w)/2&&Math.abs(k[1]-y)<h))continue;put.push([x,y,w]);label(c,q,x,y,12/scale);}
  return put.length;
 }
 function install(g){
  if(g.earthArt219)return g.earthArt219;const wrap=(name,fn)=>{const old=g[name]?.bind(g);if(old)g[name]=(...a)=>fn(old,...a);},home=view=>!g.frontier?.active?.()||view?.homeProjection===true;
  wrap('depthEntries',(old,view,...rest)=>{const entries=old(view,...rest);if(!Array.isArray(entries)||!home(view)||!g.earth219?.active())return entries;for(const e of cityEntries(g,view))entries.push({...e,order:entries.length});entries.sort((a,b)=>a.depth-b.depth||a.kind-b.kind||a.id-b.id||(a.order||0)-(b.order||0));return entries;});
  wrap('renderMinimap',(old,...a)=>{const r=old(...a),c=g.mctx,m=g.minimap,list=g.state==='playing'&&!g.frontier?.active?.()?city(g):null;if(!list||!c||!m)return r;c.save();c.beginPath();c.rect(0,0,m.width,m.height);c.clip();c.scale(m.width/S,m.height/S);const lines=cityRails(g);if(lines.length){c.strokeStyle='rgba(20,19,15,.9)';c.lineWidth=1.6;c.beginPath();for(const q of lines){c.moveTo(q[0]/10,q[1]/10);c.lineTo(q[2]/10,q[3]/10);}c.stroke();}c.fillStyle='rgba(26,24,20,.85)';c.beginPath();for(const s of list)for(const p of s.parts)ring(c,p);c.fill('evenodd');c.restore();return r;});
  return g.earthArt219=Object.freeze({city:()=>city(g)});
 }
 return Object.freeze({solid,mannerOf,paint,ground,regionEntries,thumb,captions,fpsBoxes,cityEntries,install});
});
