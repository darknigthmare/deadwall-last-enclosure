// Vraie Terre 219 : la région en volumes, pour la vue à la première personne (docs/REAL_EARTH_219.md). Lecture seule des cantons
// relevés : ni stock, ni dégât, ni tirage de partie, ni horloge. Relief, rues, eau et bâtiments réels sont découpés en carreaux de
// 64 m gardés avec leur canton ; une fenêtre carrée autour du joueur les assemble en un seul maillage, au format du relief de la cité.
(function(root,factory){
 const node=typeof module==='object'&&module.exports,get=(name,file)=>root[name]||(node?require(file):null);
 const api=factory(root,get('DeadwallCore','./core.js'),get('DeadwallWorldCantonGen217','./world-canton-gen217.js'),get('DeadwallTerrainFPS217','./terrain-fps217.js'),node?require('./earth-region219.js'):root.DeadwallEarthRegion219,node?require('./earth-art219.js'):root.DeadwallEarthArt219);
 if(node)module.exports=api;else root.DeadwallRegionFPS219=api;
})(globalThis,function(root,C,G,T,Region,Art){
 'use strict';
 const V=C.EarthRules219.view,L=C.EarthRules219.rails,B=C.EarthRules219.bridges,WETTED=Region.WET|Region.UNDER,M=Object.fromEntries(Object.entries(C.MatterFps219Rules.matters).map(([k,v])=>[k,v.id])),TILE=C.TILE,SIDE=V.window,SPAN=V.chunk,WATER=T.WATER_RGB;
 const clamp=(v,a,b)=>v<a?a:v>b?b:v,scale=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],unit=c=>c.map(v=>v/255*.8);

 // --- Relief ---
 // Hauteur (m) d'un point du monde, lue dans son canton ; `null` hors des cantons relevés.
 const cantonAt=(world,x,y)=>{const c=world.cantonsIn(x,y,x+.01,y+.01)[0];return c?.fabric&&!c.fabric.unknown&&c.fabric.heights.length?c:null;};
 function heightIn(c,x,y){const f=c.fabric,n=c.bounds.w/f.relief+1,u=clamp((x-c.bounds.x)/f.relief,0,n-1.0001),v=clamp((y-c.bounds.y)/f.relief,0,n-1.0001),a=Math.floor(u),b=Math.floor(v),p=u-a,q=v-b,i=b*n+a,h=f.heights;return((h[i]*(1-p)+h[i+1]*p)*(1-q)+(h[i+n]*(1-p)+h[i+n+1]*p)*q)/10;}
 // Sol d'un lieu à fouiller : de niveau sur toute son emprise, à la hauteur de son centre.
 function ground(c,x,y){for(const l of index(c).lots){const dx=x-l.x,dy=y-l.y;if(Math.abs(dx*l.c+dy*l.s)<l.w&&Math.abs(dy*l.c-dx*l.s)<l.h)return l.z;}const z=heightIn(c,x,y),d=shore(c,x,y);if(d===null)return z;const s=surface(c,x,y);return z>s?s+(z-s)*Math.max(0,d)/V.shore:z;}
 const wetIn=(c,x,y)=>{const f=c.fabric,i=clamp(Math.floor((x-c.bounds.x)/f.cell),0,f.size-1),j=clamp(Math.floor((y-c.bounds.y)/f.cell),0,f.size-1);return(f.raster[j*f.size+i]&WETTED)>0;};
 // Une eau dormante (lac, étang, mer) est plane : une seule hauteur par nappe d'un seul tenant, dans son canton.
 const POOLS=new WeakMap();
 function pools(c){
  let v=POOLS.get(c);if(v)return v;const f=c.fabric,n=f.size,r=f.raster,id=new Uint16Array(n*n),z=[0],still=i=>(r[i]&WETTED)&&!(r[i]&Region.RIVER),stack=[];
  for(let s=0;s<n*n;s++){if(id[s]||!still(s)||z.length>65000)continue;let sum=0,k=0;const me=z.length;id[s]=me;stack.push(s);while(stack.length){const i=stack.pop(),x=i%n;if(!(k++%7))sum+=heightIn(c,c.bounds.x+(x+.5)*f.cell,c.bounds.y+((i-x)/n+.5)*f.cell);for(const[ok,j]of [[x>0,i-1],[x<n-1,i+1],[i>=n,i-n],[i<n*n-n,i+n]])if(ok&&!id[j]&&still(j)){id[j]=me;stack.push(j);}}z.push(sum/Math.ceil(k/7));}
  POOLS.set(c,v={id,z});return v;
 }
 // Niveau d'une rivière : moyenne du relief mouillé alentour, pour qu'elle descende sans bosse.
 const LEVEL=[...Array(12).keys()].map(i=>{const r=i%2?V.calm:V.calm/2,a=i*Math.PI/6;return[Math.cos(a)*r,Math.sin(a)*r];});
 const NEAR=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
 function level(c,x,y){const f=c.fabric,P=pools(c),I=clamp(Math.floor((x-c.bounds.x)/f.cell),0,f.size-1),J=clamp(Math.floor((y-c.bounds.y)/f.cell),0,f.size-1);
  for(const[a,b]of NEAR){const k=P.id[clamp(J+b,0,f.size-1)*f.size+clamp(I+a,0,f.size-1)];if(k)return P.z[k]-V.surface;}
  let sum=0,n=0;const add=(u,v)=>{if(wetIn(c,u,v)){sum+=heightIn(c,u,v);n++;}};add(x,y);for(const[a,b]of LEVEL)add(x+a,y+b);return(n?sum/n:heightIn(c,x,y))-V.surface;}
 // Surface de l'eau : une seule, tendue entre les nœuds d'une maille de 16 m. Le lit s'en déduit : il ne perce jamais, et deux morceaux
 // voisins se touchent exactement. Un nœud à sec prend le niveau de l'eau la plus proche.
 const NODES=new WeakMap();
 function surface(c,x,y){
  let memo=NODES.get(c);if(!memo)NODES.set(c,memo=new Map());const u=Math.floor(x/16),v=Math.floor(y/16),p=x/16-u,q=y/16-v;
  const node=(i,j)=>{const k=i+','+j;let z=memo.get(k);if(z!==undefined)return z;const X=i*16,Y=j*16;let best=null,d=Infinity;if(wetIn(c,X,Y))best=[X,Y];else for(let b=-24;b<=24;b+=2)for(let a=-24;a<=24;a+=2){const e=a*a+b*b;if(e<d&&X+a>=c.bounds.x&&Y+b>=c.bounds.y&&X+a<c.bounds.x+c.bounds.w&&Y+b<c.bounds.y+c.bounds.h&&wetIn(c,X+a,Y+b)){d=e;best=[X+a,Y+b];}}
   z=best?level(c,...best):heightIn(c,X,Y)-V.surface;memo.set(k,z);return z;};
  return(node(u,v)*(1-p)+(p?node(u+1,v)*p:0))*(1-q)+(q?(node(u,v+1)*(1-p)+(p?node(u+1,v+1)*p:0))*q:0);
 }
 // Berge : distance signée (m) au vrai bord de l'eau, négative dans l'eau, `null` au-delà de `V.shore`. Les coupes des tuiles, mouillées
 // des deux côtés, et les rives effacées sous une rue, sèches des deux côtés, ne sont pas des berges.
 const SHORES=new WeakMap();
 function shores(c){
  let map=SHORES.get(c);if(map)return map;SHORES.set(c,map=new Map());const R=V.shore,f=c.fabric,X=c.bounds.x,Y=c.bounds.y;
  const put=(ax,ay,bx,by,nx,ny,half)=>{const g=half+R;for(let v=Math.floor((Math.min(ay,by)-g)/8);v<=Math.floor((Math.max(ay,by)+g)/8);v++)for(let u=Math.floor((Math.min(ax,bx)-g)/8);u<=Math.floor((Math.max(ax,bx)+g)/8);u++){const k=u+','+v;(map.get(k)||map.set(k,[]).get(k)).push([ax,ay,bx,by,nx,ny,half]);}};
  const cut=(p,closed,visit)=>{for(let i=0;i<p.length-(closed?0:2);i+=2){const j=(i+2)%p.length,ax=X+p[i]/10,ay=Y+p[i+1]/10,bx=X+p[j]/10,by=Y+p[j+1]/10,l=Math.hypot(bx-ax,by-ay);if(l<.05)continue;const k=Math.ceil(l/4);for(let s=0;s<k;s++)visit(ax+(bx-ax)*s/k,ay+(by-ay)*s/k,ax+(bx-ax)*(s+1)/k,ay+(by-ay)*(s+1)/k,-(by-ay)/l,(bx-ax)/l);}};
  for(const w of f.water)for(const r of w)cut(r,true,(ax,ay,bx,by,nx,ny)=>{const mx=(ax+bx)/2,my=(ay+by)/2,a=wetIn(c,mx+nx*2.5,my+ny*2.5),b=wetIn(c,mx-nx*2.5,my-ny*2.5);if(a!==b)put(ax,ay,bx,by,a?nx:-nx,a?ny:-ny,0);});
  for(const[width,parts]of f.streams)for(const r of parts)cut(r,false,(ax,ay,bx,by,nx,ny)=>{const mx=(ax+bx)/2,my=(ay+by)/2,g=width/2+2.5;/* l'axe d'un fleuve large n'a pas de berge à lui */if(wetIn(c,mx,my)&&!(wetIn(c,mx+nx*g,my+ny*g)&&wetIn(c,mx-nx*g,my-ny*g)))put(ax,ay,bx,by,0,0,width/2);});
  return map;
 }
 function shore(c,x,y){
  const list=shores(c).get(Math.floor(x/8)+','+Math.floor(y/8));if(!list)return null;let best=Infinity,side=0,flow=Infinity;
  for(const[ax,ay,bx,by,nx,ny,half]of list){const dx=bx-ax,dy=by-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy),0,1),ex=x-ax-dx*t,ey=y-ay-dy*t,d=Math.hypot(ex,ey);if(half){flow=Math.min(flow,d-half);continue;}
   // Au sommet d'un angle, deux segments sont à égale distance : le plus franchement d'un côté décide.
   const s=-(ex*nx+ey*ny);if(d<best-1e-6||d<best+1e-6&&Math.abs(s)>Math.abs(side)){best=d;side=s;}}
  const d=Math.min(best===Infinity?Infinity:side<0?-best:best,flow);return d<V.shore?d:null;
 }
 const palette=new Map([...C.BiomeRules135.defs,...C.EcologyRules164.defs].filter(d=>/^#[0-9a-f]{6}$/i.test(d.palette?.base||'')).map(d=>[d.id,[1,3,5].map(i=>parseInt(d.palette.base.slice(i,i+2),16)/255)]));
 const BARE=new Set(V.bare);
 function soil(c,x,y){const s=c.cells,b=G.BIOMES[c.biomes[clamp(Math.floor((y-c.bounds.y)/c.cell),0,s-1)*s+clamp(Math.floor((x-c.bounds.x)/c.cell),0,s-1)]],p=palette.get(b)||[.4,.46,.32];if(b==='brownfield')return[V.pavement,M.asphalt];return[scale(p,V.soil),BARE.has(b)?M.earth:M.grass];}

 // --- Maillage : des quadrilatères (deux triangles), une matière chacun, et le repère des fenêtres d'une façade ---
 class Quads{
  // `hung` : faces suspendues (pont), sans rien dessous jusqu'au sol.
  constructor(){this.data=new Float32Array(36*256);this.kind=new Uint8Array(256);this.hung=new Uint8Array(256);this.hang=0;this.own=new Float32Array(18*256);this.n=0;}
  add(a,b,c,d,t,m,own=null){
   if(this.n===this.kind.length){for(const k of ['data','kind','own','hung']){const v=new this[k].constructor(this[k].length*2);v.set(this[k]);this[k]=v;}}
   let i=this.n*36;const D=this.data;for(const p of [a,b,c,a,c,d]){D[i++]=p[0];D[i++]=p[1];D[i++]=p[2];D[i++]=t[0];D[i++]=t[1];D[i++]=t[2];}
   if(own){let j=this.n*18;for(const p of [own[0],own[1],own[2],own[0],own[2],own[3]]){this.own[j++]=p[0];this.own[j++]=p[1];this.own[j++]=p[2];}}
   this.hung[this.n]=this.hang;this.kind[this.n++]=m;
  }
  end(){return{data:this.data.slice(0,this.n*36),kind:this.kind.slice(0,this.n),hung:this.hung.slice(0,this.n),own:this.own.slice(0,this.n*18),n:this.n};}
 }
 // Surface d'un contour (trous compris) en trapèzes : entre deux sommets successifs, chaque paire d'arêtes borne un morceau exact.
 function trapezoids(parts,emit){
  const edges=[],ys=[];for(const p of parts)for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){ys.push(p[i+1]);if(Math.abs(p[i+1]-p[j+1])<1e-6)continue;edges.push(p[i+1]<p[j+1]?[p[i],p[i+1],p[j],p[j+1]]:[p[j],p[j+1],p[i],p[i+1]]);}
  ys.sort((a,b)=>a-b);const at=(e,y)=>e[0]+(e[2]-e[0])*(y-e[1])/(e[3]-e[1]);
  for(let k=1,y0=ys[0];k<ys.length;k++){const y1=ys[k];if(y1-y0<.02)continue;const mid=(y0+y1)/2,on=edges.filter(e=>e[1]<=mid&&e[3]>mid).sort((a,b)=>at(a,mid)-at(b,mid));for(let i=0;i+1<on.length;i+=2)emit(at(on[i],y0),at(on[i+1],y0),at(on[i+1],y1),at(on[i],y1),y0,y1);y0=y1;}
 }
 // Contour coupé par un carré (demi-plans successifs).
 function clip(p,x0,y0,x1,y1){
  for(const[k,s,v]of [[0,1,x0],[0,-1,-x1],[1,1,y0],[1,-1,-y1]]){const out=[];for(let i=0,j=p.length-2;i<p.length;j=i,i+=2){const a=p[j+k]*s-v,b=p[i+k]*s-v;if((a>=0)!==(b>=0)){const t=a/(a-b);out.push(p[j]+(p[i]-p[j])*t,p[j+1]+(p[i+1]-p[j+1])*t);}if(b>=0)out.push(p[i],p[i+1]);}p=out;if(p.length<6)return null;}
  return p;
 }

 // Un immeuble et ses parties sont relevés l'un sur l'autre. Entièrement caché dans plus haut que lui, un volume n'est pas dessiné ;
 // sinon le plus haut des deux avance de quelques centimètres : deux façades ne se disputent jamais le même plan.
 function nested(list){
  // Part des angles d'un contour, ramenés un peu vers son centre, qui tombent dans un autre.
  const share=(a,b)=>{const p=a.parts[0],x=(a.l+a.r)/2,y=(a.t+a.b)/2;let n=0;for(let i=0;i<p.length;i+=2)if(Region.contains(b.parts[0],p[i]+(x-p[i])*.03,p[i+1]+(y-p[i+1])*.03))n++;return n/(p.length/2);};
  const order=[...list].sort((a,b)=>a.l-b.l||a.key-b.key),hidden=new Set(),pairs=[];
  order.forEach((a,i)=>{for(let j=i+1;j<order.length&&order[j].l<a.r;j++){const b=order[j];if(b.t>=a.b||b.b<=a.t||hidden.has(a)||hidden.has(b))continue;
   const[low,high]=a.h<b.h||a.h===b.h&&share(a,b)>=share(b,a)?[a,b]:[b,a],part=share(low,high);if(part===1&&high.parts.length===1)hidden.add(low);else if(part>0||share(high,low)>0)pairs.push([low,high]);}});
  // Du plus bas au plus haut : le décalage de chacun est définitif avant de servir au suivant.
  const rank=new Map([...list].sort((a,b)=>a.h-b.h||a.key-b.key).map((s,i)=>[s,i]));for(const[a,b]of pairs.map(q=>rank.get(q[0])<rank.get(q[1])?q:[q[1],q[0]]).sort((a,b)=>rank.get(a[1])-rank.get(b[1])))if(!hidden.has(a)&&!hidden.has(b))b.proud=Math.max(b.proud||0,(a.proud||0)+V.proud);
  return list.filter(s=>!hidden.has(s));
 }
 // Bords d'une bande : même normale des deux côtés d'un coude, pour que les tronçons se touchent.
 const rims=p=>{const n=p.length;return p.map((q,i)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(n-1,i+1)],one=(s,e)=>{const l=Math.hypot(e.x-s.x,e.y-s.y)||1;return[-(e.y-s.y)/l,(e.x-s.x)/l];},u=i?one(a,q):one(q,b),w=i<n-1?one(q,b):u;let x=u[0]+w[0],y=u[1]+w[1];const l=Math.hypot(x,y);if(l<.2)return u;x/=l;y/=l;const k=1/Math.max(.55,x*u[0]+y*u[1]);return[x*k,y*k];});};
 // --- Ponts : tabliers relevés d'un canton, rangés par maille de 16 m ---
 function spansOf(c){
  const map=new Map(),list=[];(c.fabric.decks||[]).forEach((q,id)=>{const p=[];for(let i=2;i<q.length;i+=4)p.push({x:c.bounds.x+q[i]/10,y:c.bounds.y+q[i+1]/10,z:q[i+2]/10,s:q[i+3]/10});const side=rims(p),half=q[1]/20;
   for(let i=0;i+1<p.length;i++){const a=p[i],b=p[i+1],o={id,kind:q[0],half,a,b,na:side[i],nb:side[i+1]};list.push(o);const g=half+1;for(let v=Math.floor((Math.min(a.y,b.y)-g)/16);v<=Math.floor((Math.max(a.y,b.y)+g)/16);v++)for(let u=Math.floor((Math.min(a.x,b.x)-g)/16);u<=Math.floor((Math.max(a.x,b.x)+g)/16);u++){const k=u+','+v;(map.get(k)||map.set(k,[]).get(k)).push(o);}}});
  return{map,list};
 }
 // Hauteur du tablier le plus haut au-dessus d'un point, ou `null`. `within` : écart admis à l'axe ; `but` : ouvrage à ignorer.
 function deckAt(c,x,y,within=null,but=-1){
  let best=null;for(const o of index(c).spans.map.get(Math.floor(x/16)+','+Math.floor(y/16))||[]){if(o.id===but)continue;const dx=o.b.x-o.a.x,dy=o.b.y-o.a.y,l=dx*dx+dy*dy,t=l?clamp(((x-o.a.x)*dx+(y-o.a.y)*dy)/l,0,1):0;if(Math.hypot(o.a.x+dx*t-x,o.a.y+dy*t-y)<=(within??o.half)){const z=o.a.z+(o.b.z-o.a.z)*t;if(best===null||z>best)best=z;}}
  return best;
 }
 const overWater=(c,x,y)=>{const f=c.fabric,i=clamp(Math.floor((x-c.bounds.x)/f.cell),0,f.size-1),j=clamp(Math.floor((y-c.bounds.y)/f.cell),0,f.size-1);return(f.raster[j*f.size+i]&Region.UNDER)>0;};
 // Un tronçon : dalle, garde-corps là où le vide commence, piles régulières hors des rues qui passent dessous.
 function span(q,c,o,busy){
  const M0=Art.mannerOf(c.seed),stone=M0?.id&&M0.id<3?B.tint.map((v,i)=>v*.55+M0.wall[i]/255*.8*.45):B.tint,floor=(x,y)=>overWater(c,x,y)?surface(c,x,y)-V.bed:heightIn(c,x,y),{a,b,na,nb,half}=o,pt=(p,n,d,h)=>[p.x+n[0]*d,p.y+n[1]*d,p.z+h],gap=Math.max(a.z-floor(a.x,a.y),b.z-floor(b.x,b.y));if(gap<B.low)return;
  const w=half+B.edge,thick=Math.min(B.thick,gap),dark=scale(stone,.62);q.add(pt(a,na,-w,-thick),pt(a,na,w,-thick),pt(b,nb,w,-thick),pt(b,nb,-w,-thick),dark,M.concrete);
  for(const s of [-1,1]){const mx=(a.x+b.x)/2+(na[0]+nb[0])/2*s*(w+.6),my=(a.y+b.y)/2+(na[1]+nb[1])/2*s*(w+.6),other=deckAt(c,mx,my,null,o.id);
   // Une autre voie du même ouvrage touche ce bord : on n'y monte pas de garde-corps.
   const open=other!==null&&Math.abs(other-(a.z+b.z)/2)<1.2,top=open?.02:B.rail,face=(d,l,h,t)=>q.add(pt(a,na,s*d,l),pt(b,nb,s*d,l),pt(b,nb,s*d,h),pt(a,na,s*d,h),t,M.concrete);face(w,-thick,top,stone);if(open)continue;
   face(half,0,top,scale(stone,.9));q.add(pt(a,na,s*half,top),pt(b,nb,s*half,top),pt(b,nb,s*w,top),pt(a,na,s*w,top),scale(stone,1.08),M.concrete);}
  for(let n=Math.floor(a.s/B.pier)+1;n*B.pier<=b.s;n++){const t=(n*B.pier-a.s)/((b.s-a.s)||1),x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t-thick,low=floor(x,y);if(z-low<B.clear||n%(z-low>B.tall*2?4:z-low>B.tall?2:1)||busy(x,y,half))continue;// plus l'ouvrage est haut, plus ses piles s'écartent
   const l=Math.hypot(b.x-a.x,b.y-a.y)||1,u=(b.x-a.x)/l,v=(b.y-a.y)/l,k=half*.72,e=Math.max(.8,(z-low)/B.tall),P=(i,j,h)=>[x+u*i*e-v*j*k,y+v*i*e+u*j*k,h],R=[[-1,-1],[1,-1],[1,1],[-1,1]];for(let i=0;i<4;i++){const[p,r]=[R[i],R[(i+1)%4]];q.add(P(p[0],p[1],low-1),P(r[0],r[1],low-1),P(r[0],r[1],z),P(p[0],p[1],z),i%2?stone:scale(stone,.84),M.concrete);}}
 }
 // --- Répartition d'un canton par carreaux, une fois ---
 const INDEX=new WeakMap();
 function index(c){
  let v=INDEX.get(c);if(v)return v;v={spans:spansOf(c),decks:new Map(),roads:new Map(),rails:new Map(),solids:new Map(),chunks:new Map(),lots:c.sites.filter(s=>s.real?.type).map(s=>({x:s.x,y:s.y,c:Math.cos(s.real.a),s:Math.sin(s.real.a),w:s.real.w/2+V.apron,h:s.real.h/2+V.apron,z:heightIn(c,s.x,s.y)}))};INDEX.set(c,v);
  const put=(map,x,y,o)=>{const k=Math.floor(x/SPAN)+','+Math.floor(y/SPAN);(map.get(k)||map.set(k,[]).get(k)).push(o);};
  for(const r of c.roads){
   const p=r.points,n=p.length,half=r.width/2,side=rims(p);
   let run=0;for(let i=0;i+1<n;i++){const a=p[i],b=p[i+1],l=Math.hypot(b.x-a.x,b.y-a.y),k=Math.max(1,Math.ceil(l/V.road));for(let s=0;s<k;s++){const f=t=>[a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,side[i][0]+(side[i+1][0]-side[i][0])*t,side[i][1]+(side[i+1][1]-side[i][1])*t],A=f(s/k),B=f((s+1)/k);put(v.roads,(A[0]+B[0])/2,(A[1]+B[1])/2,{A,B,half,width:r.width,dash:Math.floor(run)%2===0});run+=l/k/V.road;}}
  }
  const X=c.bounds.x,Y=c.bounds.y;for(const p of c.fabric.rails)for(let i=0;i+3<p.length;i+=2){const ax=X+p[i]/10,ay=Y+p[i+1]/10,dx=(p[i+2]-p[i])/10,dy=(p[i+3]-p[i+1])/10,l=Math.hypot(dx,dy);if(l<.05)continue;const k=Math.ceil(l/L.cut);
   for(let s=0;s<k;s++){const mx=ax+dx*(s+.5)/k,my=ay+dy*(s+.5)/k;if(mx>=X&&my>=Y&&mx<X+c.bounds.w&&my<Y+c.bounds.h)put(v.rails,mx,my,{x:ax+dx*s/k,y:ay+dy*s/k,u:dx/l,v:dy/l,d:l/k});}}
  const manner=Art.mannerOf(c.seed),all=[];c.fabric.buildings.forEach((b,i)=>{if(b.own&&!b.site)all.push(Art.solid(b.parts.map(p=>Array.from(p,(q,k)=>q+(k%2?c.bounds.y:c.bounds.x))),b.h,i*911+c.cx*37+c.cy*101+c.seed%9973,manner));});
  for(const o of v.spans.list)put(v.decks,(o.a.x+o.b.x)/2,(o.a.y+o.b.y)/2,o);
  for(const s of nested(all))put(v.solids,(s.l+s.r)/2,(s.t+s.b)/2,s);
  return v;
 }
 // Un bâtiment : façades d'un seul tenant avec leurs fenêtres, socle qui rattrape la pente, toit exact ; deux pans sur les petites maisons.
 // Repère des baies : travée (décalée par bâtiment), étage, largeur ; la manière de bâtir s'ajoute à la largeur, par pas de `BAY`.
 const BAY=C.MatterFps219Rules.bay,bays=(s,n,floors,w,low=0)=>{const o=s.manner===null?0:s.key%53,z=Math.min(w,BAY-1)+(s.manner===null?0:(s.manner+1)*BAY);return[[o,low,z],[o+n,low,z],[o+n,floors,z],[o,floors,z]];};
 function building(q,s,at){
  let low=Infinity;for(const e of s.edges)low=Math.min(low,at(e.ax,e.ay));const z=at((s.l+s.r)/2,(s.t+s.b)/2),wall=unit(s.wall),roof=unit(s.roof),shed=s.h<3.6,m=shed?M.brick:M.facade;
  const o=s.parts.length===1&&s.h<=V.gable.high?Region.oriented(s.parts[0]):null;let area=0;const p=s.parts[0];for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)area+=p[j]*p[i+1]-p[i]*p[j+1];
  const pitched=o&&Math.abs(area)/2>o.w*o.h*V.gable.square&&Math.min(o.w,o.h)>3&&Math.min(o.w,o.h)<V.gable.wide,rise=pitched?Math.min(Math.min(o.w,o.h)*V.gable.pitch,s.h*.4):0,top=z+s.h-rise,floors=Math.max(1,Math.round((s.h-rise)/3));
  for(const e of s.edges){const n=Math.max(1,Math.round(e.d/V.bay)),w=e.d/n,k=.9+.1*e.nx,t=scale(wall,k);
   const ox=e.nx*(s.proud||0),oy=e.ny*(s.proud||0);q.add([e.ax+ox,e.ay+oy,z],[e.bx+ox,e.by+oy,z],[e.bx+ox,e.by+oy,top],[e.ax+ox,e.ay+oy,top],t,m,bays(s,n,floors,w));
   if(low<z-.05)q.add([e.ax,e.ay,low-.6],[e.bx,e.by,low-.6],[e.bx,e.by,z],[e.ax,e.ay,z],scale(wall,.7),M.concrete);}
  if(!pitched){trapezoids(s.parts,(a,b,c,d,y0,y1)=>q.add([a,y0,top],[b,y0,top],[c,y1,top],[d,y1,top],roof,s.h>12?M.asphalt:M.slate));
   // Acrotère : le toit plat se lit de la rue.
   if(s.h>6)for(const e of s.edges)q.add([e.ax+e.nx*.12,e.ay+e.ny*.12,top-.35],[e.bx+e.nx*.12,e.by+e.ny*.12,top-.35],[e.bx+e.nx*.12,e.by+e.ny*.12,top+.45],[e.ax+e.nx*.12,e.ay+e.ny*.12,top+.45],scale(wall,.82),M.concrete);return;}
  let{x,y,w,h,u,v}=o;if(h>w){[w,h]=[h,w];[u,v]=[-v,u];}const at2=(a,b,c)=>[x+u*a-v*b,y+v*a+u*b,c],a=w/2,b=h/2,over=V.gable.over,drop=rise/b*over,ridge=top+rise;
  for(const k of [-1,1]){q.add(at2(-a-over,k*(b+over),top-drop),at2(a+over,k*(b+over),top-drop),at2(a+over,0,ridge),at2(-a-over,0,ridge),roof,s.key%3?M.tile:M.slate);
   const g=at2(k*a,0,ridge);q.add(at2(k*a,-b,top),at2(k*a,b,top),g,g,wall,M.plaster);}
 }
 function chunk(world,c,cx,cy){
  const memo=index(c),key=cx+','+cy;let v=memo.chunks.get(key);if(v)return v;const q=new Quads(),x0=cx*SPAN,y0=cy*SPAN,x1=x0+SPAN,y1=y0+SPAN,at=(x,y)=>ground(c,x,y),f=c.fabric;
  let wet=false;for(let y=y0+1;y<y1&&!wet;y+=2)for(let x=x0+1;x<x1;x+=2)if(wetIn(c,x,y)||shore(c,x,y)!==null){wet=true;break;}
  // Sol : pas de 4 m, 2 m près de l'eau dont le lit est creusé.
  const lots=memo.lots.some(l=>Math.abs(l.x-x0-SPAN/2)<SPAN/2+40&&Math.abs(l.y-y0-SPAN/2)<SPAN/2+40),step=wet||lots?V.wet:V.cell,n=SPAN/step,H=new Float32Array((n+1)*(n+1)),bed=new Uint8Array((n+1)*(n+1));for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=x0+i*step,y=y0+j*step,d=wet?shore(c,x,y):null,w=d===null?wet&&wetIn(c,x,y):d<0;bed[j*(n+1)+i]=w||d!==null&&d<.4?1:0;H[j*(n+1)+i]=w?surface(c,x,y)-V.bed*(d===null?1:Math.min(1,.1-d/V.shore)):at(x,y);}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*(n+1)+i,x=x0+i*step,y=y0+j*step,mud=bed[k]+bed[k+1]+bed[k+n+1]+bed[k+n+2],own=soil(c,x+step/2,y+step/2),[t,m]=mud>(own[1]===M.asphalt?3:0)?[V.mud,M.earth]:own;/* en ville, un quai minéral descend jusqu'à l'eau */q.add([x,y,H[k]],[x+step,y,H[k+1]],[x+step,y+step,H[k+n+2]],[x,y+step,H[k+n+1]],t,m);}
  if(wet)for(const w of f.water)for(const p of w.length?[w.map(r=>r.map((d,i)=>d/10+(i%2?c.bounds.y:c.bounds.x)))]:[])for(let y=y0;y<y1;y+=16)for(let x=x0;x<x1;x+=16){const parts=p.map(r=>clip(r,x,y,x+16,y+16)).filter(Boolean);if(parts.length)trapezoids(parts,(a,b,d,e,t,u)=>{const z=(X,Y)=>surface(c,X,Y);q.add([a,t,z(a,t)],[b,t,z(b,t)],[d,u,z(d,u)],[e,u,z(e,u)],WATER[2],M.plain);});}
  for(const[width,parts]of f.streams)for(const r of parts)for(let i=0;i+3<r.length;i+=2){const ax=c.bounds.x+r[i]/10,ay=c.bounds.y+r[i+1]/10,bx=c.bounds.x+r[i+2]/10,by=c.bounds.y+r[i+3]/10,l=Math.hypot(bx-ax,by-ay);if(!l||Math.max(ax,bx)<x0-width||Math.min(ax,bx)>x1+width||Math.max(ay,by)<y0-width||Math.min(ay,by)>y1+width)continue;const nx=-(by-ay)/l*width/2,ny=(bx-ax)/l*width/2,k=Math.max(1,Math.ceil(l/8));
   for(let s=0;s<k;s++){const X=ax+(bx-ax)*(s+.5)/k,Y=ay+(by-ay)*(s+.5)/k;if(X<x0||X>=x1||Y<y0||Y>=y1)continue;const e=t=>[ax+(bx-ax)*t,ay+(by-ay)*t],A=e(s/k),B=e((s+1)/k),za=surface(c,...A),zb=surface(c,...B);q.add([A[0]-nx,A[1]-ny,za],[B[0]-nx,B[1]-ny,zb],[B[0]+nx,B[1]+ny,zb],[A[0]+nx,A[1]+ny,za],WATER[3],M.plain);}}
  // Rues : chaussée posée sur le relief, chemins de terre, trait d'axe des voies assez larges.
  // Sur un pont, la chaussée quitte le relief et suit le tablier.
  const up=(x,y)=>memo.spans.list.length?deckAt(c,x,y,.6):null,busy=(x,y,half)=>{const i=Math.floor(x/SPAN),j=Math.floor(y/SPAN);for(let v=j-1;v<=j+1;v++)for(let u=i-1;u<=i+1;u++){for(const r of memo.roads.get(u+','+v)||[]){const dx=r.B[0]-r.A[0],dy=r.B[1]-r.A[1],t=clamp(((x-r.A[0])*dx+(y-r.A[1])*dy)/(dx*dx+dy*dy||1),0,1);if(Math.hypot(r.A[0]+dx*t-x,r.A[1]+dy*t-y)<r.half+half*.72+.6&&(up(r.A[0],r.A[1])===null||up(r.B[0],r.B[1])===null))return true;}for(const r of memo.rails.get(u+','+v)||[])if(Math.hypot(r.x-x,r.y-y)<half+3&&up(r.x,r.y)===null)return true;}return false;};
  q.hang=1;for(const o of memo.decks.get(key)||[])span(q,c,o,busy);q.hang=0;
  for(const{A,B,half,width,dash}of memo.roads.get(key)||[]){const za=up(A[0],A[1]),zb=za===null?null:up(B[0],B[1]),deck=zb!==null,dirt=width<=V.dirt&&!deck,lift=.05+width*.004,e=(P,s)=>{const x=P[0]+P[2]*half*s,y=P[1]+P[3]*half*s,z=deck?P===A?za:zb:-Infinity;return[x,y,(deck&&(z-at(P[0],P[1])>1||wetIn(c,x,y))?z:Math.max(z,at(x,y),at(P[0],P[1])))+lift];};q.hang=deck?1:0;q.add(e(A,-1),e(B,-1),e(B,1),e(A,1),dirt?V.track:V.asphalt,dirt?M.earth:M.asphalt);
   if(width>=V.marked&&dash){const k=.07/half,s=(P,d)=>{const r=e(P,d*k);return[r[0],r[1],r[2]+.025];};q.add(s(A,-1),s(B,-1),s(B,1),s(A,1),V.paint,M.plain);}}q.hang=0;
  // Voies ferrées : ballast, traverses et deux rails, posés sur le relief ; une rue qui les croise passe dessous de quelques centimètres.
  const lines=memo.rails.get(key)||[],fine=lines.reduce((n,r)=>n+r.d,0)<=L.sleepers;
  for(const r of lines){const za=up(r.x,r.y),zb=za===null?null:up(r.x+r.u*r.d,r.y+r.v*r.d),e=(t,s,h)=>{const x=r.x+r.u*t-r.v*s,y=r.y+r.v*t+r.u*s;return[x,y,Math.max(zb===null?-Infinity:za+(zb-za)*t/r.d,wetIn(c,x,y)&&zb!==null?-Infinity:Math.max(at(x,y),at(r.x+r.u*t,r.y+r.v*t)))+h];},slab=(a,b,l,k,h,t,m)=>q.add(e(a,l,h),e(b,l,h),e(b,k,h),e(a,k,h),t,m);
   q.hang=zb===null?0:1;slab(0,r.d,-L.ballast/2,L.ballast/2,.1,unit(L.stone),M.earth);if(fine)for(let t=0;t+.3<=r.d;t+=L.pitch)slab(t,t+.26,-L.sleeper/2,L.sleeper/2,.14,unit(L.wood),M.earth);
   for(const s of [-1,1])slab(0,r.d,s*L.gauge/2-L.head/2,s*L.gauge/2+L.head/2,.24,unit(L.steel),M.plain);}q.hang=0;
  for(const s of memo.solids.get(key)||[])building(q,s,at);
  v=q.end();memo.chunks.set(key,v);return v;
 }
 // Horizon relevé à petite échelle (`Region.horizon`) : altitude au point, et couleur selon bois, ville, roche ou neige.
 const inside=(h,x,y)=>x>=h.x0&&y>=h.y0&&x<=h.x0+h.n*h.step&&y<=h.y0+h.n*h.step;
 function skyline(h,x,y){const u=clamp((x-h.x0)/h.step,0,h.n-1e-4),v=clamp((y-h.y0)/h.step,0,h.n-1e-4),a=Math.floor(u),b=Math.floor(v),p=u-a,q=v-b,i=b*(h.n+1)+a,H=h.heights;return(H[i]*(1-p)+H[i+1]*p)*(1-q)+(H[i+h.n+1]*(1-p)+H[i+h.n+2]*p)*q;}
 function farSoil(h,x,y,s,z){
  const code=h.soil[clamp(Math.floor((y-h.y0)/h.step),0,h.n-1)*h.n+clamp(Math.floor((x-h.x0)/h.step),0,h.n-1)],top=z(x,y),F=Region.FAR,P=V.peak;if(code===F.water)return[WATER[1],M.plain];
  const steep=Math.hypot(z(x+s/2,y)-z(x-s/2,y),z(x,y+s/2)-z(x,y-s/2))/s;if(code===F.ice||top>h.snow&&steep<P.steep*1.6)return[P.snow,M.plain];if(top>h.snow-P.rock||steep>P.steep)return[P.stone,M.earth];if(code===F.town)return[P.town,M.earth];
  return[scale(palette.get(G.BIOMES[code-1])||[.4,.46,.32],V.soil),M.grass];
 }
 // Sommets nommés vus d'un point (`eye` : mètres du monde, altitude réelle), du plus dressé au plus effacé : ni le relief
 // relevé ni les façades proches ne les cachent.
 function summits(world,h,eye){
  const Z=C.EarthRules219.horizon,out=[];
  // Un lieu à fouiller a ses propres murs, absents du calque : on lit son contour.
  const wall=(c,X,Y)=>Region.hit(c,X,Y,.5,Region.WALL)||c.fabric.buildings.some(b=>b.site&&Region.contains(b.parts[0],X-c.bounds.x,Y-c.bounds.y));
  for(const[x,y,name,ele]of h?.peaks||[]){
   const dx=x-eye.x,dy=y-eye.y,d=Math.hypot(dx,dy);if(d<300)continue;const top=skyline(h,x,y),rise=(top-eye.z)/d;let clear=true;
   for(let s=h.step;clear&&s<d-h.step*1.5;s+=h.step/2)if(skyline(h,eye.x+dx*s/d,eye.y+dy*s/d)>eye.z+rise*s+4)clear=false;
   for(let s=1;clear&&s<220;s+=s<60?2:4){const X=eye.x+dx*s/d,Y=eye.y+dy*s/d,c=cantonAt(world,X,Y);if(c&&heightIn(c,X,Y)+Z.front>eye.z+rise*s&&wall(c,X,Y))clear=false;}
   if(clear)out.push({name,ele,x,y,z:top,d,rise});}
  return out.sort((a,b)=>b.rise-a.rise||a.d-b.d);
 }
 // Au-delà de la fenêtre : relief seul, de plus en plus large, et la silhouette des plus hauts bâtiments.
 function distance(world,q,ox,oy,sky){
  const put=(x,y,s,hole)=>{
   const c=s<=V.near||!sky?cantonAt(world,x+s/2,y+s/2):null;let t,m,z,skirt=s*.25;if(c){[t,m]=soil(c,x+s/2,y+s/2);z=(X,Y)=>heightIn(c,X,Y);}else if(sky&&inside(sky,x,y)&&inside(sky,x+s,y+s)){z=(X,Y)=>skyline(sky,X,Y);[t,m]=farSoil(sky,x+s/2,y+s/2,s,z);if(t===WATER[1]){const l=Math.max(0,Math.min(z(x,y),z(x+s,y),z(x+s,y+s),z(x,y+s)))-V.surface;z=()=>l;skirt=0;}}else return;
   const A=[x,y,z(x,y)],B=[x+s,y,z(x+s,y)],C2=[x+s,y+s,z(x+s,y+s)],D=[x,y+s,z(x,y+s)];q.add(A,B,C2,D,t,m);
   // Jupe inclinée sous le bord du trou : deux pas différents ne laissent pas voir le ciel entre eux.
   if(hole&&skirt)for(const[a,b,on,u,v]of [[A,B,y===hole.b,0,-1],[B,C2,x+s===hole.l,1,0],[C2,D,y+s===hole.t,0,1],[D,A,x===hole.r,-1,0]])if(on)q.add([a[0]+u*s,a[1]+v*s,a[2]-skirt],[b[0]+u*s,b[1]+v*s,b[2]-skirt],b,a,t,m);};
  let l=ox,t=oy,r=ox+SIDE,b=oy+SIDE;for(const[s,grow]of V.rings){const L=l-grow,U=t-grow,R=r+grow,B=b+grow;for(let y=U;y<B;y+=s)for(let x=L;x<R;x+=s)if(x+s<=l||x>=r||y+s<=t||y>=b)put(x,y,s,{l,t,r,b});l=L;t=U;r=R;b=B;}
  const mx=ox+SIDE/2,my=oy+SIDE/2,tall=[];for(const c of world.cantonsIn(l,t,r,b)){if(!c.fabric||c.fabric.unknown||!c.fabric.heights.length)continue;const memo=index(c);memo.tall||=[...memo.solids.values()].flat().filter(s=>s.h>=V.tall);for(const s of memo.tall){const x=(s.l+s.r)/2,y=(s.t+s.b)/2;if(x>=ox&&x<ox+SIDE&&y>=oy&&y<oy+SIDE||x<l||x>=r||y<t||y>=b)continue;tall.push([s,Math.hypot(x-mx,y-my)/s.h,c,x,y]);}}
  tall.sort((a,b)=>a[1]-b[1]);for(const[s,,c,x,y]of tall.slice(0,V.towers)){const z=heightIn(c,x,y),top=z+s.h,wall=unit(s.wall),floors=Math.round(s.h/3);for(const e of s.edges)if(e.d>2){const n=Math.max(1,Math.round(e.d/V.bay)),w=e.d/n;q.add([e.ax,e.ay,z-3],[e.bx,e.by,z-3],[e.bx,e.by,top],[e.ax,e.ay,top],wall,M.facade,bays(s,n,floors,w,-1));}q.add([s.l,s.t,top-.1],[s.r,s.t,top-.1],[s.r,s.b,top-.1],[s.l,s.b,top-.1],unit(s.roof),M.asphalt);}
 }

 // --- Fenêtre ---
 // `{x,y}` : coin nord-ouest dans le monde. Repère local en mètres ; les hauteurs partent du sol du refuge.
 const HOLD=(SIDE-V.hold)/2;
 const near=(w,x,y)=>w&&x-w.x>=HOLD&&y-w.y>=HOLD&&x-w.x<=SIDE-HOLD&&y-w.y<=SIDE-HOLD;
 function open(world,x,y,sky=null){
  const ox=Math.round((x-SIDE/2)/SPAN)*SPAN,oy=Math.round((y-SIDE/2)/SPAN)*SPAN,home=cantonAt(world,world.home.x,world.home.y),base=home?heightIn(home,world.home.x,world.home.y):0,parts=[],far=new Quads(),water=new Uint8Array(SIDE*SIDE),flow=new Uint8Array(SIDE*SIDE);let wet=false,missing=0;
  for(let j=0;j<SIDE/SPAN;j++)for(let i=0;i<SIDE/SPAN;i++){const X=ox+i*SPAN,Y=oy+j*SPAN,c=cantonAt(world,X+SPAN/2,Y+SPAN/2);if(!c){missing++;continue;}parts.push(chunk(world,c,X/SPAN,Y/SPAN));
   const f=c.fabric;for(let b=0;b<SPAN;b++)for(let a=0;a<SPAN;a++)if(f.raster[Math.floor((Y+b-c.bounds.y)/f.cell)*f.size+Math.floor((X+a-c.bounds.x)/f.cell)]&WETTED){water[(Y+b-oy)*SIDE+X+a-ox]=2;wet=true;}}
  distance(world,far,ox,oy,sky);parts.push(far.end());let n=0;for(const p of parts)n+=p.n;const data=new Float32Array(n*36),kind=new Uint8Array(n),hung=new Uint8Array(n),own=new Float32Array(n*18);let at=0;
  for(const p of parts){data.set(p.data,at*36);kind.set(p.kind,at);hung.set(p.hung,at);own.set(p.own,at*18);at+=p.n;}for(let i=0;i<data.length;i+=6){data[i]-=ox;data[i+1]-=oy;data[i+2]-=base;}
  const size=SIDE*SIDE,zero=new Uint8Array(size),deck=(c,x,y)=>index(c).spans.list.length?deckAt(c,x,y):null;
  // Sous un tablier ou dessus : au-dessus de l'eau, toujours dessus ; sur terre, on y monte par une rive et on y reste jusqu'au bout.
  let aloft=false;const near1=(c,x,y,d)=>overWater(c,x,y)||d-ground(c,x,y)<B.low,height=(u,v)=>{const x=u+ox,y=v+oy,c=cantonAt(world,x,y);if(!c)return 0;const d=deck(c,x,y),z=ground(c,x,y);return(d!==null&&(aloft||near1(c,x,y,d))?Math.max(d,z):z)-base;};
  const stand=(u,v,was=aloft)=>{const x=u+ox,y=v+oy,c=cantonAt(world,x,y),d=c?deck(c,x,y):null;return aloft=d!==null&&(was||near1(c,x,y,d));};
  const terrain=Object.freeze({tiles:SIDE,seed:world.seed,levels:zero,water:wet?water:zero,roads:zero,kinds:zero,passes:zero,gentle:true}),mesh=Object.freeze({tiles:SIDE,min:0,max:0,heights:null,at:height,range:V.range,ramps:[],data,kind,hung,own,length:data.length,vertices:data.length/6,blocks:0,slopes:0,walls:0});
  T.adopt(terrain,mesh);return Object.freeze({world,x:ox,y:oy,base,terrain,mesh,height,stand,missing,wet,sky});
 }
 return Object.freeze({open,near,chunk,nested,summits,deckAt:(world,x,y)=>{const c=cantonAt(world,x,y);return c?deckAt(c,x,y):null;},trapezoids,clip,heightAt:(world,x,y)=>{const c=cantonAt(world,x,y);return c?heightIn(c,x,y):null;}});
});
