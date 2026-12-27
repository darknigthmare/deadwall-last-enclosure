// Surface de l'eau commune aux vues : région, cité et vue FPS (docs/WATER_219.md). Présentation seule : lit la géométrie
// d'eau du monde, le ciel d'`atmosphere219.js` et le temps de jeu ; ne crée ni eau, ni obstacle, ni tirage, ni horloge.
// Le peintre d'origine reste dessous : sans carte graphique, en qualité basse ou en cas de panne, il est la vue affichée.
// Le contour vient toujours de la géométrie du jeu (distance signée au rivage) : jamais d'eau peinte où l'on marche au sec.
(function(root,factory){
 const api=factory(root);
 root.DeadwallWaterSurface219=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root.document){
  const mount=()=>root.setTimeout(()=>{try{if(root.DEADWALL)api.install(root.DEADWALL,root.document);}catch(error){/* un affichage facultatif ne bloque jamais le jeu */}},0);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
})(globalThis,function(root){
 'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),A=root.DeadwallAtmosphere219||(typeof require==='function'?require('./atmosphere219.js'):null);
 const R=C.WaterSurface219Rules,H=C.Hydrology165Rules,T=R.tile,UNIT=A.UNIT,TAU=Math.PI*2;
 const clamp=(v,a,b)=>v<a?a:v>b?b:v,mod=(v,n)=>((v%n)+n)%n,f=v=>{const s=String(v);return/[.e]/.test(s)?s:s+'.';};
 const CODES=Object.freeze([null,'sea','lake','river','stream']);

 // --- Spectre de vagues ------------------------------------------------------------------------------
 // Pentes (R, V), hauteur (B) et grain sans direction (A) d'une mer de vent périodique : vecteurs d'onde entiers, donc aucune couture.
 // Grain sans direction : bruit de gradient périodique, cinq octaves.
 function speckle(N){
  const sum=new Float32Array(N*N);
  for(let o=0,cells=5,k=1;o<5;o++,cells=cells*2+1,k*=.56){
   const gx=new Float32Array(cells*cells),gy=new Float32Array(cells*cells);for(let i=0;i<cells*cells;i++){const t=A.hash(i,o,2197)*TAU;gx[i]=Math.cos(t);gy[i]=Math.sin(t);}
   for(let y=0;y<N;y++){const fy=y*cells/N,y0=Math.floor(fy),v=fy-y0,sv=v*v*v*(v*(v*6-15)+10),r0=y0*cells,r1=(y0+1)%cells*cells;
    for(let x=0;x<N;x++){const fx=x*cells/N,x0=Math.floor(fx),u=fx-x0,su=u*u*u*(u*(u*6-15)+10),x1=(x0+1)%cells,at=(j,a,b)=>gx[j]*a+gy[j]*b,p=at(r0+x0,u,v),q=at(r0+x1,u-1,v),r=at(r1+x0,u,v-1),s=at(r1+x1,u-1,v-1),t=p+(q-p)*su;sum[y*N+x]+=k*(t+(r+(s-r)*su-t)*sv);}}
  }
  let square=0;for(const v of sum)square+=v*v;const spread=Math.sqrt(square/sum.length)*5;return Uint8Array.from(sum,v=>Math.round(clamp(.5+v/spread,0,1)*255));
 }
 let wavesMemo=null;
 function waves(){
  if(wavesMemo)return wavesMemo;
  const S=R.spectrum,N=S.size,sine=new Float32Array(N);for(let i=0;i<N;i++)sine[i]=Math.sin(i/N*TAU);
  const sx=new Float32Array(N*N),sy=new Float32Array(N*N),h=new Float32Array(N*N);
  for(let i=0;i<S.count;i++){
   const u=(i+.5)/S.count,k=1.5+(S.maxWave-1.5)*u*u,side=A.hash(i,1,2191)-.5,angle=side*S.spread*2*(.45+.55*Math.abs(side)*2);
   const kx=Math.round(Math.cos(angle)*k),ky=Math.round(Math.sin(angle)*k),length=Math.hypot(kx,ky);if(!length)continue;
   const amplitude=Math.pow(length,-S.falloff),phase=Math.floor(A.hash(i,3,2191)*N),quarter=N/4,m=N-1;
   for(let y=0,at=0;y<N;y++){let p=(ky*y+phase)&m;for(let x=0;x<N;x++,at++){h[at]+=amplitude*sine[p];const d=amplitude*sine[(p+quarter)&m];sx[at]+=d*kx;sy[at]+=d*ky;p=(p+kx)&m;}}
  }
  const rms=a=>{let s=0;for(const v of a)s+=v*v;return Math.sqrt(s/a.length)||1;},slope=Math.sqrt((rms(sx)**2+rms(sy)**2)/2),height=rms(h),bytes=new Uint8Array(N*N*4),grain=speckle(N),code=(v,scale)=>Math.round(clamp(.5+v/scale/6,0,1)*255);
  for(let i=0;i<N*N;i++){bytes[i*4]=code(sx[i],slope);bytes[i*4+1]=code(sy[i],slope);bytes[i*4+2]=code(h[i],height);bytes[i*4+3]=grain[i];}
  return wavesMemo=bytes;
 }

 // --- Champ de rivage ---------------------------------------------------------------------------------
 // `sd` : distance signée au rivage (positive dans l'eau) ; `w` : poids de la famille retenue (la plus profonde gagne).
 function blank(n){return{n,sd:new Float32Array(n*n).fill(-1e3),depth:new Float32Array(n*n),fx:new Float32Array(n*n),fy:new Float32Array(n*n),fw:new Float32Array(n*n),swell:new Float32Array(n*n),turbid:new Float32Array(n*n),cover:new Uint8Array(n*n).fill(255)};}
 // Fond en pente douce depuis la berge, plein après `slope` mètres.
 const bed=(sd,depth,slope)=>{const q=1-clamp(sd/slope,0,1);return depth*(1-q*q);};
 function put(o,i,kind,sd,depth,slope,fx,fy,off=0){
  const nearest=sd>o.sd[i];if(nearest)o.sd[i]=sd;const d=sd>0?bed(sd,depth,slope):0,k=R.kinds[kind];
  // Au sec, la famille la plus proche prépare la couleur du bord ; dans l'eau, la plus profonde l'emporte.
  if(sd>0?d>=o.depth[i]:o.depth[i]===0&&nearest){o.depth[i]=d;o.swell[i]=k.swell;o.turbid[i]=k.turbid;}
  // Au raccord de deux tronçons, le courant tourne en douceur : moyenne pondérée par la proximité de l'axe.
  if(fx||fy){const w=1/(off*off+1)**2;o.fx[i]+=fx*w;o.fy[i]+=fy*w;o.fw[i]+=w;}
 }
 // Géométrie vectorielle de la région (lignes et polygones de `hydrology165.js`).
 function vectorField(hydrology,x0,y0,step,n){
  const o=blank(n),far=R.reach.coarse,span=(n-1)*step,list=hydrology.featuresIn({x:x0-far,y:y0-far,w:span+far*2,h:span+far*2})||[],size=hydrology.size,coast=hydrology.coast;
  const edges=new Map(),same=(a,b)=>[a.x,a.y,b.x,b.y].join()<[b.x,b.y,a.x,a.y].join()?[a.x,a.y,b.x,b.y].join():[b.x,b.y,a.x,a.y].join();
  const closed=q=>q.shape==='polygon'||q.closed;
  // Une arête commune à deux nappes (mer et océan) ou posée sur le bord du monde n'est pas un rivage.
  for(const q of list)if(q.salinity==='salt'&&closed(q))for(let i=0;i<q.points.length;i++){const key=same(q.points[i],q.points[(i+1)%q.points.length]);edges.set(key,(edges.get(key)||0)+1);}
  const border=(a,b)=>size>0&&['x','y'].some(k=>a[k]===b[k]&&(a[k]===0||a[k]===size));
  for(const q of list){
   const k=R.kinds[q.kind];if(!k||!Array.isArray(q.points)||q.points.length<2)continue;const p=q.points,depth=Number.isFinite(q.depth)?q.depth:H.kinds[q.kind].depth;
   if(!closed(q)){
    const half=q.width/2,pad=half+far,slope=Math.min(k.slope,half);if(!(half>0))continue;
    for(let s=1;s<p.length;s++){
     const a=p[s-1],b=p[s],dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy,l=Math.sqrt(l2);if(!l)continue;
     const c0=Math.max(0,Math.ceil((Math.min(a.x,b.x)-pad-x0)/step)),c1=Math.min(n-1,Math.floor((Math.max(a.x,b.x)+pad-x0)/step)),r0=Math.max(0,Math.ceil((Math.min(a.y,b.y)-pad-y0)/step)),r1=Math.min(n-1,Math.floor((Math.max(a.y,b.y)+pad-y0)/step));
     for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
      const x=x0+c*step,y=y0+r*step,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/l2,0,1),d=Math.hypot(x-a.x-dx*t,y-a.y-dy*t);if(d>pad)continue;
      const speed=q.flowing?k.speed*(.3+.7*(1-Math.min(1,d/half)**2)):0;put(o,r*n+c,q.kind,half-d,depth,slope,dx/l*speed,dy/l*speed,d);
     }
    }
    continue;
   }
   const near=new Float32Array(n*n).fill(1e6),inside=new Uint8Array(n*n);
   for(let i=0;i<p.length;i++){
    const a=p[i],b=p[(i+1)%p.length];if(border(a,b)||q.salinity==='salt'&&edges.get(same(a,b))>1)continue;
    const dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy;if(!l2||Math.min(a.x,b.x)>x0+span+far||Math.max(a.x,b.x)<x0-far||Math.min(a.y,b.y)>y0+span+far||Math.max(a.y,b.y)<y0-far)continue;
    for(let r=0;r<n;r++)for(let c=0;c<n;c++){const x=x0+c*step,y=y0+r*step,t=clamp(((x-a.x)*dx+(y-a.y)*dy)/l2,0,1),ex=x-a.x-dx*t,ey=y-a.y-dy*t,d=ex*ex+ey*ey,j=r*n+c;if(d<near[j])near[j]=d;}
   }
   for(let r=0;r<n;r++){const y=y0+r*step,cuts=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(a.y>y!==b.y>y)cuts.push(a.x+(b.x-a.x)*(y-a.y)/(b.y-a.y));}cuts.sort((a,b)=>a-b);
    for(let i=0;i+1<cuts.length;i+=2)for(let c=Math.max(0,Math.ceil((cuts[i]-x0)/step));c<n&&x0+c*step<cuts[i+1];c++)inside[r*n+c]=1;}
   for(let j=0;j<n*n;j++){
    const d=Math.sqrt(near[j]);if(!inside[j]){if(d<=far)put(o,j,q.kind,-d,depth,k.slope,0,0);continue;}
    if(q.salinity==='salt'&&coast){// Plateau côtier puis grand fond : la pente suit la distance à la côte, sans marche entre les deux nappes.
     const at=coast.toLocal(x0+(j%n)*step,y0+Math.floor(j/n)*step),out=Math.max(0,coast.inlandAt(at.v)-at.u),shelf=coast.shelf,sea=H.kinds.sea.depth,deep=clamp((out-shelf*.55)/(shelf*.9),0,1),level=bed(out,sea,R.kinds.sea.slope)+(H.kinds.ocean.depth-sea)*deep*deep*(3-2*deep);
     if(level>=o.depth[j]){o.depth[j]=level;o.swell[j]=R.kinds.sea.swell+(1-R.kinds.sea.swell)*deep;o.turbid[j]=R.kinds.sea.turbid+(R.kinds.ocean.turbid-R.kinds.sea.turbid)*deep;}
     o.sd[j]=Math.max(o.sd[j],Math.min(d,out||d));continue;}
    put(o,j,q.kind,Math.min(d,1e3),depth,k.slope,0,0);
   }
  }
  return o;
 }
 // Transformée de distance exacte (paraboles) d'un masque de cases ; distances en cases, au centre des cases.
 function distances(mask,w,h,value){
  const INF=1e12,g=new Float64Array(w*h),out=new Float32Array(w*h);for(let i=0;i<w*h;i++)g[i]=mask[i]===value?0:INF;
  const line=(len,get,set)=>{const v=new Int32Array(len),z=new Float64Array(len+1),fn=new Float64Array(len);for(let i=0;i<len;i++)fn[i]=get(i);let k=0;v[0]=0;z[0]=-INF;z[1]=INF;
   for(let q=1;q<len;q++){let s;do{const p=v[k];s=(fn[q]+q*q-fn[p]-p*p)/(2*q-2*p);}while(s<=z[k]&&--k>-1);k++;v[k]=q;z[k]=s;z[k+1]=INF;}
   k=0;for(let q=0;q<len;q++){while(z[k+1]<q)k++;const d=q-v[k];set(q,d*d+fn[v[k]]);}};
  for(let x=0;x<w;x++)line(h,y=>g[y*w+x],(y,v)=>{g[y*w+x]=v;});
  for(let y=0;y<h;y++)line(w,x=>g[y*w+x],(x,v)=>{out[y*w+x]=Math.min(1e3,Math.sqrt(v));});
  return out;
 }
 // Grille de cases (cité ou cantons de génération 12) : `code` par case, flux et couverture facultatifs.
 function gridPrepare(code,w,h,{fx=null,fy=null,bridge=null}={}){
  const mask=Uint8Array.from(code,v=>v?1:0),toDry=distances(mask,w,h,0),toWet=distances(mask,w,h,1),sd=new Float32Array(w*h);
  for(let i=0;i<w*h;i++)sd[i]=mask[i]?toDry[i]-.5:.5-toWet[i];
  return{code,w,h,sd,fx,fy,bridge};
 }
 function gridField(grid,cell,gx0,gy0,x0,y0,step,n){
  const o=blank(n),{w,h,sd,code,fx,fy,bridge}=grid,at=(a,x,y)=>a[clamp(y,0,h-1)*w+clamp(x,0,w-1)];
  for(let r=0;r<n;r++)for(let c=0;c<n;c++){
   const j=r*n+c,px=(x0+c*step-gx0)/cell,py=(y0+r*step-gy0)/cell,qx=px-.5,qy=py-.5,ix=Math.floor(qx),iy=Math.floor(qy),u=qx-ix,v=qy-iy;
   const lerp=a=>(at(a,ix,iy)*(1-u)+at(a,ix+1,iy)*u)*(1-v)+(at(a,ix,iy+1)*(1-u)+at(a,ix+1,iy+1)*u)*v,d=lerp(sd)*cell;
   // Famille : case du point, sinon la plus proche des huit voisines.
   let k=at(code,Math.floor(px),Math.floor(py));for(let s=0;!k&&s<8;s++)k=at(code,Math.floor(px)+[1,-1,0,0,1,1,-1,-1][s],Math.floor(py)+[0,0,1,-1,1,-1,1,-1][s]);
   const kind=CODES[k];if(!kind){o.sd[j]=d;continue;}
   put(o,j,kind,d,H.kinds[kind].depth,Math.max(R.kinds[kind].slope,cell*.5),fx?lerp(fx):0,fy?lerp(fy):0);if(bridge&&at(bridge,Math.floor(px),Math.floor(py)))o.cover[j]=0;
  }
  return o;
 }
 // Texels : [distance fine, distance large, courant x, courant y] et [profondeur, turbidité, houle, couverture].
 const FLOW=1.2;
 function encode(o,step){
  const n=o.n,fine=R.reach.fineTexels*step,coarse=Math.max(R.reach.coarse,fine),a=new Uint8Array(n*n*4),b=new Uint8Array(n*n*4);let wet=false;
  for(let i=0;i<n*n;i++){
   const d=o.sd[i],q=i*4,fx=o.fw[i]?o.fx[i]/o.fw[i]:0,fy=o.fw[i]?o.fy[i]/o.fw[i]:0;if(d>-R.widestBank-step)wet=true;
   a[q]=Math.round(clamp(.5+d/fine/2,0,1)*255);a[q+1]=Math.round(clamp(.5+d/coarse/2,0,1)*255);a[q+2]=Math.round(clamp(.5+fx/FLOW/2,0,1)*255);a[q+3]=Math.round(clamp(.5+fy/FLOW/2,0,1)*255);
   b[q]=Math.round(Math.sqrt(clamp(o.depth[i]/R.maxDepth,0,1))*255);b[q+1]=Math.round(o.turbid[i]*255);b[q+2]=Math.round(o.swell[i]*255);b[q+3]=o.cover[i];
  }
  return{a,b,fine,coarse,wet,n,step};
 }
 // Sens du courant d'une carte de cases : distance parcourue dans le lit depuis le bout le plus haut, puis son gradient.
 function gridFlow(code,levels,N){
  const fx=new Float32Array(N*N),fy=new Float32Array(N*N),runs=i=>code[i]>=3,seen=new Uint8Array(N*N),near=i=>{const x=i%N,y=(i-x)/N,l=[];if(x)l.push(i-1);if(x<N-1)l.push(i+1);if(y)l.push(i-N);if(y<N-1)l.push(i+N);return l;};
  const walk=(start,dist)=>{const queue=[start];dist.set(start,0);for(let q=0;q<queue.length;q++)for(const j of near(queue[q]))if(runs(j)&&!dist.has(j)){dist.set(j,dist.get(queue[q])+1);queue.push(j);}return queue;};
  for(let s=0;s<N*N;s++){
   if(!runs(s)||seen[s])continue;const first=walk(s,new Map()),tip=first.at(-1);for(const i of first)seen[i]=1;
   const back=walk(tip,new Map()),end=back.at(-1),edge=i=>{const x=i%N,y=(i-x)/N;return Math.min(x,y,N-1-x,N-1-y);};
   // Amont : palier le plus haut ; à égalité, le bout le plus proche du bord de la carte.
   const up=levels[tip]!==levels[end]?(levels[tip]>levels[end]?tip:end):edge(tip)<=edge(end)?tip:end,dist=new Map();walk(up,dist);
   for(const i of first){const x=i%N,y=(i-x)/N,here=dist.get(i),at=(a,b)=>{let sum=0,count=0;for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){const X=x+a*2+dx,Y=y+b*2+dy;if(X<0||Y<0||X>=N||Y>=N)continue;const v=dist.get(Y*N+X);if(v!==undefined&&Math.abs(v-here)<14){sum+=v;count++;}}return count?sum/count:null;};
    const e=at(1,0),w=at(-1,0),t=at(0,1),b=at(0,-1),gx=e!==null&&w!==null?e-w:0,gy=t!==null&&b!==null?t-b:0,l=Math.hypot(gx,gy);if(l<.01)continue;const speed=R.kinds[CODES[code[i]]].speed;fx[i]=gx/l*speed;fy[i]=gy/l*speed;}
  }
  return{fx,fy};
 }
 const cityMemo=new WeakMap();
 function cityGrid(t){let g=cityMemo.get(t);if(!g){const N=t.tiles;g=gridPrepare(t.water,N,N,{...gridFlow(t.water,t.levels,N),bridge:Uint8Array.from(t.roads,(r,i)=>r&&t.water[i]?1:0)});cityMemo.set(t,g);}return g;}
 // Fenêtre de cantons : cases voisines comprises, pour que le rivage ne casse pas à la frontière de deux cantons.
 function cantonField(world,cell,x0,y0,step,n){
  const pad=2,gx=Math.floor(x0/cell)-pad,gy=Math.floor(y0/cell)-pad,w=Math.ceil((n-1)*step/cell)+pad*2+1,h=w,code=new Uint8Array(w*h),fx=new Float32Array(w*h),fy=new Float32Array(w*h);
  for(const k of world.cantonsIn(gx*cell,gy*cell,(gx+w)*cell,(gy+h)*cell)){
   const side=Math.round(Math.sqrt(k.water.length)),ox=Math.round(k.bounds.x/cell)-gx,oy=Math.round(k.bounds.y/cell)-gy;
   for(let y=Math.max(0,-oy);y<side&&y+oy<h;y++)for(let x=Math.max(0,-ox);x<side&&x+ox<w;x++)code[(y+oy)*w+x+ox]=k.water[y*side+x];
   for(const r of k.rivers||[])for(let i=1;i<(r.points?.length||0);i++){const a=r.points[i-1],b=r.points[i],l=Math.hypot(b.x-a.x,b.y-a.y),v=R.kinds[r.kind]?.speed||0;if(!l)continue;for(let s=0;s<=l;s+=cell/2){const x=Math.floor((a.x+(b.x-a.x)*s/l)/cell)-gx,y=Math.floor((a.y+(b.y-a.y)*s/l)/cell)-gy;if(x>=0&&y>=0&&x<w&&y<h){fx[y*w+x]=(b.x-a.x)/l*v;fy[y*w+x]=(b.y-a.y)/l*v;}}}
  }
  return gridField(gridPrepare(code,w,h,{fx,fy}),cell,gx*cell,gy*cell,x0,y0,step,n);
 }

 // --- Nuanceur commun ----------------------------------------------------------------------------------
 // Vagues, courant, pluie, écume, absorption et caustiques : les deux vues partagent ces fonctions, donc la même eau.
 const CORE=`uniform sampler2D waves;uniform vec2 scroll0,scroll1,scroll2;uniform vec3 flowPhase;uniform float wind,rainfall,rainClock,lightClock,ice,surf;
 const float WRAP=${f(R.wrap)};
 float h21(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 float nz(vec2 p,float n){return texture2D(waves,vec2(3.*p.x-4.*p.y,4.*p.x+3.*p.y)*floor(n*.2+.5)/WRAP).a;}
 // Trois couches tournées de rotations exactes (3-4-5 et 5-12-13) : la trame ne se voit pas et rien ne casse au repli de WRAP.
 vec3 w0(vec2 p){return texture2D(waves,p*${f(R.repeats[0])}/WRAP+scroll0).rgb*2.-1.;}
 vec3 w1(vec2 p){vec3 v=texture2D(waves,vec2(3.*p.x-4.*p.y,4.*p.x+3.*p.y)*${f(R.repeats[1])}/WRAP+scroll1).rgb*2.-1.;return vec3((3.*v.x+4.*v.y)/5.,(3.*v.y-4.*v.x)/5.,v.z);}
 vec3 w2(vec2 p){vec3 v=texture2D(waves,vec2(12.*p.x+5.*p.y,12.*p.y-5.*p.x)*${f(R.repeats[2])}/WRAP+scroll2).rgb*2.-1.;return vec3((12.*v.x-5.*v.y)/13.,(12.*v.y+5.*v.x)/13.,v.z);}
 // Pentes et hauteur : houle portée par le vent, puis deux rides emportées par le courant en deux phases fondues ; risées au large.
 vec4 swells(vec2 p,vec2 flow,float swell){
  vec2 a=p-flow*flowPhase.x,b=p-flow*flowPhase.y+vec2(3.7,1.9);vec3 mid=mix(w1(a),w1(b),flowPhase.z),low=mix(w2(a),w2(b),flowPhase.z),big=w0(p);
  float gust=(.35+.65*wind)*(.45+1.1*nz(p,13.)),run=clamp(length(flow)*1.1,0.,1.);
  vec2 slope=big.xy*swell*.85*gust+mid.xy*((.12+.62*swell)*gust+.42*run)+low.xy*((.16+.34*swell)*gust+.30*run);
  return vec4(slope*(1.-ice),big.z*.65+mid.z*.35,low.z*.5+mid.z*.5);}
 // Impacts de pluie : une goutte par case et par cycle, anneau qui s'ouvre et s'éteint.
 vec2 drops(vec2 p){vec2 sum=vec2(0.);if(rainfall<.02)return sum;for(int i=0;i<3;i++){float k=float(i);vec2 q=p*(1.9+k*.9)+k*17.3,c=floor(q);float o=h21(c),t=rainClock*(1.1+k*.35)+o*9.,n=floor(t),age=t-n;vec2 at=.3+.4*vec2(h21(c+n*1.7),h21(c.yx+n*2.3));
   if(h21(c+n*3.1)>rainfall)continue;vec2 d=fract(q)-at;float r=length(d),w=r-age*.3;sum+=d/max(r,.01)*sin(w*62.)*exp(-w*w*700.)*(1.-age)*(1.-age);}return sum*(1.-ice);}
 // Ce que l'eau absorbe et ce qu'elle diffuse, de l'eau claire du large à l'eau chargée des mares.
 vec3 absorb(float turbid){return mix(vec3(.46,.12,.09),vec3(1.05,.70,.95),turbid);}
 vec3 scatter(float turbid,float swell){return mix(mix(vec3(.012,.050,.052),vec3(.038,.050,.024),smoothstep(.15,.8,turbid)),vec3(.006,.050,.072),smoothstep(.7,1.,swell));}
 vec3 bottom(vec2 p,float turbid,float swell){float g=nz(p,190.)*.55+nz(p.yx,730.)*.45,stones=smoothstep(.62,.68,nz(p,1310.)*.5+nz(p.yx,410.)*.5)*(1.-smoothstep(.5,.9,swell));return mix(vec3(.125,.103,.060),vec3(.40,.335,.215),smoothstep(.4,.95,swell))*(.4+1.15*g)*mix(1.15,.8,turbid)*(1.+stones*.55);}
 // Caustiques : réseau de lumière replié sur lui-même, vif sous peu d'eau.
 float caustic(vec2 p,float depth){vec2 q=mod(p*640./WRAP*6.28318,6.28318)-250.,i=q;float c=1.;for(int n=0;n<4;n++){float t=lightClock*(1.-3.5/float(n+1));i=q+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(q.x*.005/sin(i.x+t),q.y*.005/cos(i.y+t)));}
  c=1.17-pow(c*.25,1.4);return clamp(pow(abs(c),8.),0.,1.4)*exp(-depth*.75)*smoothstep(.02,.22,depth);}
 // Bruit étiré dans le sens du courant (convolution le long de la ligne) : aucun raccord quand le courant tourne.
 float drawn(vec2 p,vec2 dir){float s=0.;for(int i=0;i<5;i++)s+=nz(p+dir*(float(i)-2.)*.42,830.);return s*.2;}
 // Écume : liseré de contact, rouleaux qui montent vers la plage, moutons, traînées du courant. \`d\` : mètres depuis le rivage.
 float foam(vec2 p,float d,vec2 flow,float swell,vec4 s){
  float sea=smoothstep(.6,.95,swell),run=length(flow),lace=1.-abs(nz(p+s.xy*.4,410.)-nz(p.yx-s.yx*.4,530.))*3.4,grain=nz(p,1500.);lace=clamp(lace,0.,1.)*(.55+.75*grain);
  float edge=(1.-smoothstep(.0,.10+.4*swell,d))*smoothstep(.35,.8,lace)*(.12+.5*swell+.35*run);
  float beat=d/7.+surf+(nz(p,29.)-.5)*1.9,roll=1.-fract(beat),near=(1.-smoothstep(4.,17.,d)),crest=pow(roll,9.),trail=pow(roll,1.6);
  float sheet=(crest*smoothstep(.15,.5,lace)*1.2+trail*smoothstep(.62-trail*.35,.95,lace)*.85)*near*sea;
  float cap=sea*wind*smoothstep(.62,.86,s.z*.5+.5)*smoothstep(.5,.85,lace)*.7;
  float streak=0.;if(run>.05){vec2 dir=flow/run;streak=mix(drawn(p-flow*flowPhase.x,dir),drawn(p-flow*flowPhase.y+vec2(5.3,2.1),dir),flowPhase.z);streak=smoothstep(.60,.76,streak)*smoothstep(.1,.6,run)*(.35+.65*(1.-smoothstep(.2,1.8,d)))*(.35+.65*lace);}
  return clamp(edge+sheet+cap+streak*.55,0.,1.)*smoothstep(0.,.14,d)*(1.-ice);}
 vec3 iceLook(vec2 p,out float solid){float n=nz(p,107.),c=min(abs(nz(p,157.)-nz(p.yx,227.)),abs(nz(p,83.)-.5));solid=ice;return mix(vec3(.42,.52,.58),vec3(.72,.79,.83),n)*(1.-.4*(1.-smoothstep(0.,.014,c)));}
 // Largeur visible de la grève selon la houle : un mètre pour une mare, une vraie plage pour la mer.
 float shoreWidth(float swell){return 1.+swell*9.+7.*smoothstep(.7,.95,swell);}\n`;

 const QUAD='precision highp float;attribute vec2 corner;uniform vec4 rect;uniform vec2 span;varying vec2 at;void main(){vec2 u=corner*.5+.5;at=u*span;gl_Position=vec4(mix(rect.xy,rect.zw,u),0.,1.);}';
 const TOP='precision highp float;\n'+CORE+`varying vec2 at;uniform sampler2D shoreA,shoreB,cloud;uniform vec2 base,drift;uniform vec4 field;uniform vec3 light,sunCol,skyLow,skyHigh,cloudCol;uniform float pixel,cover,glow,wet,beach;uniform vec4 wake[${R.wakes}];
 const float MAPM=${f(A.rules.map.metres)},SOFT=${f(A.rules.map.soft)},LAYER=${f(A.rules.layer.base)};
 // Grève : sable ou vase, humide au bord, galets, puis bord extérieur rongé par l'herbe.
 vec4 bankLook(vec2 p,float d,float swell,float turbid){
  float w=shoreWidth(swell)*beach,out0=-d/w,sea=smoothstep(.6,.95,swell),g=nz(p,97.)*.6+nz(p.yx,415.)*.4,fine=nz(p,1700.),reach=out0+(g-.5)*1.5+(fine-.5)*.7;
  float a=1.-smoothstep(.40,1.0,reach);float lap=.30+.55*sea*(.5+.5*sin(surf*6.283))+.8*(g-.3),damp=1.-smoothstep(lap*.5,lap+.35*sea+.25,-d);
  vec3 dry=mix(vec3(.205,.172,.105),vec3(.46,.375,.245),sea)*(.72+.56*g)*(.86+.28*fine);float ripple=sea*(nz(p*vec2(1.,.35),620.)-.5)*.16;dry*=1.+ripple;
  float stone=smoothstep(.64,.69,nz(p.yx,1210.)*.5+nz(p,370.)*.5)*(1.-sea*.8)*smoothstep(.95,.3,out0);dry=mix(dry,vec3(.30,.29,.25)*(.6+.8*fine),stone*.6);dry*=mix(1.,.62,wet);
  return vec4(dry*mix(1.,.58,damp),a);}
 void main(){
  vec2 u=(at/field.x+.5)/field.y,p=at+base;vec4 a=texture2D(shoreA,u),b=texture2D(shoreB,u);if(b.a<.5)discard;
  float d=(a.r-.5)*2.*field.z,sat=smoothstep(.38,.47,abs(a.r-.5));
  // Loin du contour, la distance large (un pas de 25 cm) est lissée sur quatre lectures : aucun peigne sur la plage.
  if(sat>0.){vec2 q=1.6/field.yy;float far=(texture2D(shoreA,u+q*vec2(1.,.4)).g+texture2D(shoreA,u+q*vec2(-.4,1.)).g+texture2D(shoreA,u+q*vec2(-1.,-.4)).g+texture2D(shoreA,u+q*vec2(.4,-1.)).g)*.25;d=mix(d,(far-.5)*2.*field.w,sat);}
  float depth=b.r*b.r*${f(R.maxDepth)},turbid=b.g,swell=b.b,edge=clamp(d/pixel+.5,0.,1.);vec4 bank=vec4(0.);
  if(edge<1.){bank=bankLook(p,min(d,0.),swell,turbid);if(edge<=0.){if(bank.a<=.003)discard;gl_FragColor=vec4(pow(bank.rgb,vec3(1./2.2))*bank.a,bank.a);return;}}
  vec2 flow=(a.ba-.5)*2.*${f(FLOW)};if(length(flow)<.03)flow=vec2(0.);
  vec4 s=swells(p,flow,swell);vec2 slope=s.xy*mix(.35,1.,smoothstep(0.,1.4,d+.2))+drops(p)*.6;
  for(int i=0;i<${R.wakes};i++){vec4 k=wake[i];if(k.z<=0.)continue;vec2 e=at-k.xy;float r=length(e);if(r>3.6)continue;slope+=e/max(r,.05)*sin(r*8.5-k.w)*exp(-r*1.15)*smoothstep(.12,.4,r)*.6*k.z;}
  vec3 n=normalize(vec3(-slope,1.)),eye=normalize(vec3(0.,${f(R.view.tilt)},1.)),rf=reflect(-eye,n);rf.z=max(rf.z,.10);
  // Réfraction : le fond glisse sous les vagues, l'absorption suit le chemin réel de la lumière.
  vec2 under=p-slope*(.12+depth*.5)-eye.xy*depth*.25;float path=depth*(1.+1./max(light.z,.35));
  float face=dot(n,light)/max(light.z,.2);vec3 day=skyHigh*.5+sunCol*light.z*clamp(mix(1.,face,.75),0.,2.),k=absorb(turbid);
  vec3 ground=bottom(under,turbid,swell)*(day+sunCol*caustic(under,depth)*1.5*glow),body=scatter(turbid,swell)*day*(1.7+1.3*s.z*(.2+swell));
  vec3 c=ground*exp(-k*path)*1.15+body*(1.-exp(-k*path*1.15));
  // Ciel reflété : mêmes nuages que l'ombre au sol et que la vue FPS.
  float m=texture2D(cloud,(p+rf.xy/rf.z*LAYER-drift)/MAPM).r,cl=smoothstep(1.-cover-SOFT*.5,1.-cover+SOFT*1.6,m);
  vec3 sky=mix(mix(skyLow,skyHigh,smoothstep(.45,.95,rf.z)),cloudCol,cl*.8);// Reflet de berge : le rayon réfléchi part vers le nord ; s'il croise la rive avant de s'élever, l'eau montre herbe et talus sombres.
  vec2 rb=u+rf.xy/rf.z*2.2/(field.x*field.y);float land=smoothstep(.515,.46,texture2D(shoreA,rb).r)*smoothstep(.02,.3,rb.y)*smoothstep(0.,.8,d);sky=mix(sky,vec3(.075,.088,.045)*(.5+nz(p+rf.xy*3.,97.))*(day*1.2+.03),land*.9);
  float fr=max(${f(R.view.mirror)},land*.34)+(1.-${f(R.view.mirror)})*pow(1.-clamp(dot(n,eye),0.,1.),3.4);c=mix(c,sky,clamp(fr,0.,.8)*smoothstep(-.1,.5,d));
  // Soleil ou lune : éclats là où la pente renvoie la lumière vers l'œil.
  vec3 hv=normalize(light+eye);vec2 off=-hv.xy/hv.z-slope*1.5;float tight=dot(off,off);c+=sunCol*(exp(-tight*70.)*1.7+exp(-tight*6.)*.05)*glow*(1.-cl*.85);
  float w=foam(p,d,flow,swell,s);c=mix(c,vec3(.86,.90,.89)*(day*.95+.06),w);
  if(ice>.01){float solid;vec3 q=iceLook(p,solid);c=mix(c,q*day*1.25,solid*mix(.96,.74,smoothstep(1.,9.,d)));}
  // Lame d'eau mince au bord : le sol mouillé reste visible dessous.
  c=mix(bank.rgb,c,edge);float al=mix(bank.a,1.,edge);gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(1./2.2))*al,al);}`;

 // Uniformes communs, calculés en double précision : décalages repliés, donc aucun à-coup après des heures de jeu.
 function motion(a,time,{reducedMotion=false,frozen=false}={}){
  const still=reducedMotion?0:Math.max(0,Number(time)||0),wind=clamp(Math.abs(a.wind)/R.windFull,0,1),sign=a.wind<0?-1:1,go=1-(frozen?1:0);
  const scroll=R.repeats.map((n,i)=>{const s=R.speeds[i]*still*go*n*[1,5,13][i]/R.wrap*sign;return[mod(-s,1),mod(-s*[.18,-.31,.24][i],1)];}),cycle=R.flowSeconds,p=mod(still/cycle,1),q=mod(still/cycle+.5,1);
  return{scroll,flow:[p*cycle*2,q*cycle*2,Math.abs(1-2*p)],wind:.25+.75*wind,rainClock:mod(still,512),lightClock:mod(still*.55,48*Math.PI),surf:mod(still*.13,1),rain:reducedMotion?0:a.rain,ice:frozen?1:0};
 }
 function feed(p,m){p.f2('scroll0',...m.scroll[0]);p.f2('scroll1',...m.scroll[1]);p.f2('scroll2',...m.scroll[2]);p.f3('flowPhase',m.flow);p.f1('wind',m.wind);p.f1('rainfall',m.rain);p.f1('rainClock',m.rainClock);p.f1('lightClock',m.lightClock);p.f1('surf',m.surf);p.f1('ice',m.ice);}
 const frozenNow=g=>{try{return g?.seasons219?.riverFrozen?.()===true;}catch{return false;}};
 // Couleurs du ciel reflété dans l'échelle des peintres (le voile de nuit passe ensuite par-dessus).
 function palette(a){
  const top=Math.max(...a.ambient,.001),sky=a.ambient.map(v=>v/top),day=a.blackout?.22:.34+.66*a.day,sun=a.direct.map(v=>v/Math.max(...a.direct,.001)),power=(a.isSun?1:.3)*clamp(a.light[2]/.2,0,1)*(1-.8*clamp((a.cover-.5)/.45,0,1))*(a.blackout?0:1),g=a.golden;
  return{sun:sun.map(v=>v*power*.95),high:sky.map((v,i)=>v*day*[.52,.60,.66][i]+g*[.10,.04,0][i]),low:sky.map((v,i)=>v*day*[.80,.82,.80][i]+g*[.34,.15,.02][i]),cloud:[.86,.88,.90].map((v,i)=>v*day*(1-.45*clamp((a.cover-.6)/.4,0,1))+g*[.16,.03,-.05][i]),glow:power};
 }

 // --- Couche des vues de dessus -------------------------------------------------------------------------
 function createLayer(doc,quality){
  const canvas=doc.createElement('canvas'),gl=canvas.getContext?.('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});if(!gl?.createShader)return null;
  if(quality!=='high'){const info=gl.getExtension('WEBGL_debug_renderer_info'),name=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||'');if(/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name)){gl.getExtension('WEBGL_lose_context')?.loseContext();return null;}}
  const highp=gl.getShaderPrecisionFormat?.(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT);if(highp&&highp.precision<23)return null;
  const p=gl.createProgram();for(const [type,source]of [[gl.VERTEX_SHADER,QUAD],[gl.FRAGMENT_SHADER,TOP]]){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Nuanceur d’eau refusé : '+gl.getShaderInfoLog(s));gl.attachShader(p,s);gl.deleteShader(s);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error('Programme d’eau refusé : '+gl.getProgramInfoLog(p));gl.useProgram(p);
  const memo=new Map(),at=k=>{if(!memo.has(k))memo.set(k,gl.getUniformLocation(p,k));return memo.get(k);},u={f1:(k,v)=>gl.uniform1f(at(k),v),f2:(k,a,b)=>gl.uniform2f(at(k),a,b),f3:(k,v)=>gl.uniform3f(at(k),v[0],v[1],v[2]),f4:(k,a,b,c,d)=>gl.uniform4f(at(k),a,b,c,d),i1:(k,v)=>gl.uniform1i(at(k),v)};
  const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);const corner=gl.getAttribLocation(p,'corner');gl.enableVertexAttribArray(corner);gl.vertexAttribPointer(corner,2,gl.FLOAT,false,0,0);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.clearColor(0,0,0,0);
  function texture(w,h,data,{format=gl.RGBA,wrap=gl.CLAMP_TO_EDGE,mips=false}={}){const t=gl.createTexture();gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,format,w,h,0,format,gl.UNSIGNED_BYTE,data);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);if(mips)gl.generateMipmap(gl.TEXTURE_2D);return t;}
  const wavesTexture=texture(R.spectrum.size,R.spectrum.size,waves(),{wrap:gl.REPEAT,mips:true});let cloud=null,cloudSeed=null,lost=false;
  canvas.addEventListener?.('webglcontextlost',e=>{e.preventDefault?.();lost=true;});
  ['shoreA','shoreB','waves','cloud'].forEach((k,i)=>u.i1(k,i));const bind=(unit,t)=>{gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);};
  return{canvas,u,get lost(){return lost||gl.isContextLost();},
   upload:e=>({a:texture(e.n,e.n,e.a),b:texture(e.n,e.n,e.b)}),release(t){gl.deleteTexture(t.a);gl.deleteTexture(t.b);},
   begin(w,h,a){if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT);if(cloudSeed!==a.seed){if(cloud)gl.deleteTexture(cloud);const N=A.rules.map.size;cloud=texture(N,N,A.cloudMap(a.seed),{format:gl.LUMINANCE,wrap:gl.REPEAT,mips:true});cloudSeed=a.seed;}bind(2,wavesTexture);bind(3,cloud);},
   tile(t,rect,span,base){bind(0,t.a);bind(1,t.b);u.f4('rect',...rect);u.f2('span',span,span);u.f2('base',base[0],base[1]);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);},
   dispose(){gl.getExtension('WEBGL_lose_context')?.loseContext();}};
 }
 // Finesse d'une tuile pour une échelle en pixels par mètre : le nombre de tuiles à l'écran reste borné à tout zoom.
 function stepFor(scale){let s=T.finest;while(s<T.coarsest&&s*2<=T.pixels/scale)s*=2;return s;}

 function install(g,doc){
  if(!g||g.waterSurface219)return false;
  let layer,failed=false,wanted=null,resolution=R.resolutions.length-1,average=0,last=null;const sources=new WeakMap(),stats={frames:0,tiles:0,built:0,cached:0,pending:0,error:null};let clock=0,cached=[],spent=false;
  const enabled=()=>g.settings?.quality!=='low'&&!failed;
  function ready(){
   const quality=g.settings?.quality||'auto';if(layer!==undefined&&(quality==='high')!==(wanted==='high')&&layer===null)layer=undefined;
   if(layer?.lost){layer=undefined;for(const e of cached)e.map.delete(e.key);cached=[];}
   if(layer===undefined){wanted=quality;try{layer=createLayer(doc,quality);}catch(error){layer=null;failed=true;stats.error=String(error?.message||error);}}
   return layer;
  }
  // Une tuile demandée est calculée au plus près de l'image, puis gardée ; les plus anciennes partent les premières.
  function tile(owner,key,build,budget){
   let map=sources.get(owner);if(!map)sources.set(owner,map=new Map());let e=map.get(key);if(e){e.used=clock;return e;}
   if(budget.left<=0){stats.pending++;return null;}budget.left--;const data=build();e={map,key,used:clock,fine:data.fine,coarse:data.coarse,wet:data.wet,t:data.wet?layer.upload(data):null};map.set(key,e);cached.push(e);stats.built++;
   if(cached.length>T.keep){cached.sort((a,b)=>b.used-a.used);while(cached.length>T.keep&&cached.at(-1).used<clock){const old=cached.pop();old.map.delete(old.key);if(old.t)layer.release(old.t);}}
   stats.cached=cached.length;return e;
  }
  const trail=new WeakMap();let me=null;
  // Sillages : ce qui bouge dans l'eau de la vue ; positions lues, rien d'écrit dans la partie.
  function wakes(place,time){
   const list=[],see=(key,x,y,memory)=>{const old=memory.get(key),moved=old?Math.hypot(x-old.x,y-old.y):0,heat=clamp((old?old.heat*.93:0)+(moved>.002?.12:0),0,1);memory.set(key,{x,y,heat});if(heat>.03)list.push({x,y,heat});};
   if(g.settings?.reducedMotion)return list;
   if(place.city){for(const q of [g.player,...(g.units||[]),...(g.zombies||[])]){if(!q||q.dead||list.length>=R.wakes*3)continue;const x=q.x/UNIT,y=q.y/UNIT;if(x<place.view.l||x>place.view.r||y<place.view.t||y>place.view.b||!place.water(x,y))continue;see(q,x,y,trail);}}
   else{const q=g.frontier?.position?.();if(q?.active&&q.z===0&&!q.inside){me??={};if(place.water(q.x,q.y))see(me,q.x,q.y,trail);}}
   return list.sort((a,b)=>b.heat-a.heat).slice(0,R.wakes);
  }
  // `place` : { owner, view (mètres), unit (unités du dessin par mètre), origin (décalage du ciel), field(x,y,step,n), extent, water, city }
  function paint(c,place,time,reducedMotion){
   if(!enabled()||typeof c.getTransform!=='function')return false;const m=c.getTransform(),scale=m.a*place.unit;if(m.b||m.c||!(m.a>0)||Math.abs(m.a-m.d)>1e-6)return false;
   if(!ready())return false;const W=c.canvas?.width,Hh=c.canvas?.height;if(!(W>0&&Hh>0))return false;
   const {view,origin}=place,k=R.resolutions[resolution],step=place.step||stepFor(scale*k),n=place.texels||T.texels,span=(n-1)*step,budget={left:spent?0:T.perFrame},key=(x,y)=>step+':'+x+':'+y,build=(x,y)=>()=>encode(place.field(x*span,y*span,step,n),step),l=Math.max(view.l,-m.e/scale),t=Math.max(view.t,-m.f/scale),r=Math.min(view.r,(W-m.e)/scale),b=Math.min(view.b,(Hh-m.f)/scale);
   if(!(r>l&&b>t))return false;clock++;stats.pending=0;const draws=[];
   if(place.step){const e=tile(place.owner,'all',()=>encode(place.field(0,0,step,n),step),budget);if(e?.t)draws.push([e,0,0,span]);}
   else for(let y=Math.floor(t/span);y*span<b;y++)for(let x=Math.floor(l/span);x*span<r;x++){const e=tile(place.owner,key(x,y),build(x,y),budget);if(e?.t)draws.push([e,x*span,y*span,span]);}
   // Tout est là : la réserve d'image sert à préparer la couronne de tuiles que la marche va découvrir.
   if(!place.step&&!stats.pending)for(let y=Math.floor(t/span)-1;budget.left>0&&(y-1)*span<b;y++)for(let x=Math.floor(l/span)-1;budget.left>0&&(x-1)*span<r;x++)tile(place.owner,key(x,y),build(x,y),budget);
   spent=!!(place.whole&&stats.pending);if(spent)return false;if(!draws.length)return !!place.whole;
   const a=g.skyScene219?.current?.()||A.read(g),w=Math.max(1,Math.round(W*k)),h=Math.max(1,Math.round(Hh*k)),u=layer.u,move=motion(a,time,{reducedMotion,frozen:frozenNow(g)}),colour=palette(a),list=wakes(place,time);
   layer.begin(w,h,a);feed(u,move);u.f3('light',[a.light[0],a.light[1],Math.max(.08,a.light[2])]);u.f3('sunCol',colour.sun);u.f3('skyLow',colour.low);u.f3('skyHigh',colour.high);u.f3('cloudCol',colour.cloud);u.f1('glow',colour.glow);u.f1('cover',a.cover);u.f1('wet',a.wet);
   u.f2('drift',mod(a.drift[0]-origin.x,A.rules.map.metres),mod(a.drift[1]-origin.y,A.rules.map.metres));u.f1('pixel',1/(scale*k));u.f1('beach',place.beach??1);
   for(const [e,x,y,size]of draws){
    const px=v=>(v*scale+m.e)/W*2-1,py=v=>1-(v*scale+m.f)/Hh*2;u.f4('field',step,n,e.fine,e.coarse);
    for(let i=0;i<R.wakes;i++){const q=list[i];u.f4('wake['+i+']',q?q.x-x:0,q?q.y-y:0,q?q.heat:0,mod(time*7.5,TAU));}
    layer.tile(e.t,[px(x),py(y),px(x+size),py(y+size)],size,[mod(x,R.wrap),mod(y,R.wrap)]);
   }
   c.save();c.setTransform(1,0,0,1,0,0);c.imageSmoothingEnabled=true;c.drawImage(layer.canvas,0,0,w,h,0,0,W,Hh);c.restore();
   stats.frames++;stats.tiles=draws.length;stats.step=step;stats.resolution=k;pace();return true;
  }
  // Cadence observée : sous 30 images par seconde, la couche passe à demi-résolution (jamais l'inverse dans la partie).
  function pace(){const now=root.performance?.now?.();if(!now||g.paused||g.settings?.quality==='high'){last=now;return;}if(last&&now-last<250&&now>last+1){average+=(now-last-average)*.02;if(average>34&&resolution>0){resolution--;average=0;}}last=now;}
  const guard=fn=>(...args)=>{if(g.state!=='playing')return false;try{return fn(...args);}catch(error){failed=true;stats.error=String(error?.message||error);return false;}};
  // Région vectorielle (générations 8 à 11) et sol de la cité posé sur elle.
  const region=guard((c,w,view,{time=0,reducedMotion=false,whole=false}={})=>paint(c,{owner:w.hydrology,whole,view,unit:1,origin:{x:0,y:0},field:(x,y,s,n)=>vectorField(w.hydrology,x,y,s,n),water:(x,y)=>w.hydrology.sample(x,y).water},time,reducedMotion));
  const cantons=guard((c,w,view,cell)=>paint(c,{owner:w,view,unit:1,origin:{x:0,y:0},field:(x,y,s,n)=>cantonField(w,cell,x,y,s,n),water:(x,y)=>w.cantonsIn(x,y,x,y).some(k=>{const side=Math.round(Math.sqrt(k.water.length));return k.water[Math.floor((y-k.bounds.y)/cell)*side+Math.floor((x-k.bounds.x)/cell)]>0;})},g.elapsed,!!g.settings?.reducedMotion));
  const city=guard((c,terrain,v)=>{const N=terrain.tiles,grid=cityGrid(terrain);let home=null;try{home=root.DeadwallAtlasProjection?.home?.(g);}catch{home=null;}
   return paint(c,{owner:terrain,city:true,view:{l:v.left/UNIT,r:v.right/UNIT,t:v.top/UNIT,b:v.bottom/UNIT},unit:UNIT,beach:.4,origin:{x:home?.minX||0,y:home?.minY||0},step:.5,texels:N*2+1,field:(x,y,s,n)=>gridField(grid,1,0,0,x,y,s,n),water:(x,y)=>{const i=Math.floor(y)*N+Math.floor(x);return terrain.water[i]>0&&!terrain.roads[i];}},g.elapsed,!!g.settings?.reducedMotion);});
  g.waterSurface219=Object.freeze({region,cantons,city,diagnostics:()=>({...stats,available:!!layer,failed})});return true;
 }
 // Texture unique de la cité pour la vue FPS : les deux champs côte à côte.
 function cityTexture(t){
  const n=t.tiles,e=encode(gridField(cityGrid(t),1,0,0,.5,.5,1,n),1),data=new Uint8Array(n*n*8);
  for(let y=0;y<n;y++){data.set(e.a.subarray(y*n*4,(y+1)*n*4),y*n*8);data.set(e.b.subarray(y*n*4,(y+1)*n*4),y*n*8+n*4);}
  return{data,width:n*2,height:n,fine:e.fine,coarse:e.coarse,wet:e.wet};
 }
 // --- Petites réserves de la cité ------------------------------------------------------------------------
 // Puits, citernes et château d'eau (src/city-water219.js) : même ciel, même gel et même pluie que les cours d'eau, tracés en
 // Canvas ordinaire. Quelques formes par réserve ; en qualité économie, ni ride ni impact. `level` : part pleine, 0 à 1.
 const css=(v,alpha=1)=>'rgba('+v.map(n=>Math.round(clamp(n,0,1)*255)).join(',')+','+alpha+')',blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 function look(g){
  const a=g.skyScene219?.current?.()||A.read(g),sky=palette(a),frozen=frozenNow(g),low=g.settings?.quality==='low',still=low||!!g.settings?.reducedMotion;
  return{high:sky.high,low:sky.low,glow:sky.glow,rain:still||frozen?0:a.rain,frozen,still,time:still?0:Math.max(0,Number(g.elapsed)||0),wind:clamp(Math.abs(a.wind)/R.windFull,0,1)};
 }
 const DEEP=[.035,.105,.115],CLEAR=[.20,.42,.47],ICE=[.74,.83,.87];
 // Teinte moyenne d'une nappe : ce que la vue FPS donne à une boîte d'eau.
 const tone=L=>L.frozen?ICE:blend(CLEAR,L.high,.45);
 function basin(c,x,y,rx,ry,L,seed=0){
  c.save();c.beginPath();c.ellipse(x,y,rx,ry,0,0,TAU);c.clip();
  const fill=c.createLinearGradient?.(0,y-ry,0,y+ry),top=L.frozen?blend(ICE,L.high,.25):blend(DEEP,L.low,.28),bottom=L.frozen?ICE:blend(CLEAR,L.high,.62);
  if(fill){fill.addColorStop(0,css(top));fill.addColorStop(1,css(bottom));}
  c.fillStyle=fill||css(bottom);c.fillRect(x-rx,y-ry,rx*2,ry*2);
  if(L.frozen){
   // Glace : fêlures et givre du bord, immobiles.
   c.strokeStyle='rgba(248,252,253,.85)';c.lineWidth=.8;c.beginPath();for(let i=0;i<3;i++){const p=A.hash(i,seed,41)*TAU,q=p+2+A.hash(i,seed,43)*2;c.moveTo(x+Math.cos(p)*rx,y+Math.sin(p)*ry);c.lineTo(x+(A.hash(i,seed,47)-.5)*rx*.6,y+(A.hash(i,seed,53)-.5)*ry*.6);c.lineTo(x+Math.cos(q)*rx,y+Math.sin(q)*ry);}c.stroke();
   c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=2.4;c.beginPath();c.ellipse(x,y,rx-.6,ry-.6,0,0,TAU);c.stroke();
  }else{
   // Reflet du ciel, puis rides lentes et impacts de pluie.
   c.fillStyle=css(blend(L.high,[1,1,1],.35),.28+.34*L.glow);c.beginPath();c.ellipse(x-rx*.22,y+ry*.3,rx*.42,ry*.2,-.12,0,TAU);c.fill();
   if(!L.still){
    c.lineWidth=.8;for(let i=0;i<2;i++){const t=mod(L.time*(.16+.2*L.wind)+i*.5+A.hash(seed,i,59),1);c.strokeStyle=css(blend(L.high,[1,1,1],.5),.34*(1-t));c.beginPath();c.ellipse(x+rx*.12,y,rx*(.2+.8*t),ry*(.2+.8*t),0,0,TAU);c.stroke();}
    if(L.rain>.02)for(let i=0;i<5;i++){const t=L.time*1.5+A.hash(seed,i,61),n=Math.floor(t),age=t-n;if(A.hash(n,i,67)>.25+L.rain)continue;const a=A.hash(n,i,71)*TAU,d=Math.sqrt(A.hash(n,i,73))*.7;c.strokeStyle='rgba(226,238,240,'+(.75*(1-age)).toFixed(2)+')';c.beginPath();c.ellipse(x+Math.cos(a)*d*rx,y+Math.sin(a)*d*ry,1+rx*.28*age,.5+ry*.28*age,0,0,TAU);c.stroke();}
   }
  }
  c.restore();
 }
 // Tube de niveau : verre sombre, eau, ligne de surface claire ; bouchon de glace par gel.
 function gauge(c,x,y,w,h,level,L){
  const n=clamp(Number(level)||0,0,1),top=y+h*(1-n);
  c.fillStyle='#16211f';c.fillRect(x-1.5,y-1.5,w+3,h+3);c.fillStyle='#33423f';c.fillRect(x,y,w,h);
  if(n>0){c.fillStyle=css(L.frozen?blend(CLEAR,ICE,.45):blend(CLEAR,[.25,.62,.78],.55));c.fillRect(x,top,w,y+h-top);c.fillStyle=L.frozen?'#f4f9fa':css(blend([.72,.9,.95],L.high,.2));c.fillRect(x,top,w,Math.min(L.frozen?4:2,y+h-top));}
  c.fillStyle='rgba(255,255,255,.22)';c.fillRect(x+w*.14,y,Math.max(1,w*.16),h);
 }
 return Object.freeze({install,look,tone,basin,gauge,waves,vectorField,gridPrepare,gridField,gridFlow,cantonField,cityTexture,encode,stepFor,motion,feed,palette,frozenNow,CORE,FLOW,rules:R});
});
