// Matières calculées des vues de dessus (docs/MATTER_219.md) : herbe, terre, gravier, feuilles, bitume, béton, enduit, neige.
// Présentation seule : chaque matière a une carte de hauteur sans couture ; on en déduit normales et occlusion, puis un éclairage
// par le vrai soleil d'`atmosphere219.js`. Aucune image livrée, aucun tirage du jeu, aucune horloge, rien dans la sauvegarde.
// Le calcul avance par lignes, quelques-unes par image dessinée : tant qu'une carte manque, le peintre d'origine reste affiché.
// La qualité « Économie » n'utilise rien d'ici.
(function(root,factory){
 const api=factory(root);
 root.DeadwallMatter219=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,function(root){
 'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null);
 const R=C.Matter219Rules,N=R.size,M=N-1,PX=N/R.metres,TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t;
 function hash(a,b,c){let h=(Math.imul(a|0,374761393)^Math.imul(b|0,668265263)^Math.imul(c|0,1442695041))>>>0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;}

 // --- Cartes de hauteur -------------------------------------------------------------------------------
 // Bruit périodique ajouté à `out` : `cells` mailles par côté, donc aucune couture.
 function*noise(out,cells,gain,salt,cy=cells){
  const at=new Float32Array(cells*cy);for(let i=0;i<at.length;i++)at[i]=hash(i%cells,Math.floor(i/cells),salt)-.5;
  const ix=new Uint16Array(N),fx=new Float32Array(N);for(let x=0;x<N;x++){const u=x*cells/N;ix[x]=u|0;const f=u-ix[x];fx[x]=f*f*(3-2*f);}
  for(let y=0;y<N;y++){const v=y*cy/N,y0=v|0;let f=v-y0;f=f*f*(3-2*f);const a=y0*cells,b=(y0+1)%cy*cells;
   for(let x=0,i=y*N;x<N;x++,i++){const l=ix[x],r=l+1===cells?0:l+1,t=fx[x],p=at[a+l]+(at[a+r]-at[a+l])*t,q=at[b+l]+(at[b+r]-at[b+l])*t;out[i]+=(p+(q-p)*f)*gain;}
   yield;}
 }
 function*fbm(out,cells,octaves,gain,salt){for(let o=0;o<octaves;o++,cells*=2,gain*=.55)yield*noise(out,cells,gain,salt+o);}
 // Galets, feuilles et brins : formes posées dans la carte, replis compris. `tone` et `hue` portent leur teinte propre.
 function*pebbles(m,count,r0,r1,height,salt,contrast=.3){
  for(let k=0;k<count;k++){
   const cx=hash(k,1,salt)*N,cy=hash(k,2,salt)*N,r=mix(r0,r1,hash(k,3,salt)**2),e=.62+hash(k,4,salt)*.38,a=hash(k,5,salt)*3.14,ca=Math.cos(a),sa=Math.sin(a),t=(hash(k,6,salt)-.45)*contrast,R0=Math.ceil(r);
   for(let y=-R0;y<=R0;y++)for(let x=-R0;x<=R0;x++){const u=(x*ca+y*sa)/r,v=(y*ca-x*sa)/(r*e),d=u*u+v*v;if(d>=1)continue;const i=((cy+y)&M)*N+((cx+x)&M),h=Math.sqrt(1-d)*height*r;if(h>m.h[i]-m.base){m.h[i]=m.base+h;m.a[i]=1+t;}}
   if(!(k&31))yield;}
 }
 function*blades(m,count,l0,l1,salt){
  for(let k=0;k<count;k++){
   const lean=hash(k>>4,9,salt)*TAU,a=lean+(hash(k,5,salt)-.5)*2.4,l=mix(l0,l1,hash(k,3,salt)),dx=Math.cos(a),dy=Math.sin(a),x0=hash(k,1,salt)*N,y0=hash(k,2,salt)*N,t=.72+hash(k,6,salt)*.62,dry=hash(k,7,salt),bend=(hash(k,8,salt)-.5)*.12;
   for(let s=0;s<l;s+=.8){const q=s/l,x=x0+dx*s-dy*bend*s*s*.3,y=y0+dy*s+dx*bend*s*s*.3,i=(y&M)*N+(x&M),h=.35+Math.sin(q*2.6+.4)*1.5;m.h[i]=m.h[i]*.35+h;m.a[i]=t*(.72+.5*q);m.u[i]=dry>.8?1:dry*.35;}
   if(!(k&63))yield;}
 }
 function*leaves(m,count,salt){
  for(let k=0;k<count;k++){
   const cx=hash(k,1,salt)*N,cy=hash(k,2,salt)*N,r=mix(2.2,5.2,hash(k,3,salt)),a=hash(k,5,salt)*TAU,ca=Math.cos(a),sa=Math.sin(a),t=.62+hash(k,6,salt)*.8,u0=hash(k,7,salt),tx=(hash(k,8,salt)-.5)*.5,R0=Math.ceil(r);
   for(let y=-R0;y<=R0;y++)for(let x=-R0;x<=R0;x++){const u=(x*ca+y*sa)/r,v=(y*ca-x*sa)/(r*.46),d=u*u+Math.abs(v)**1.6;if(d>=1)continue;const i=((cy+y)&M)*N+((cx+x)&M);m.h[i]=1+k/count*1.4+v*tx+u*.3;m.a[i]=t*(Math.abs(v)<.16?.78:1);m.u[i]=u0;}
   if(!(k&31))yield;}
 }
 // Fissures : marches ondulées, creuses et sombres.
 function*cracks(m,count,length,depth,salt,dark=.6){
  for(let k=0;k<count;k++){let x=hash(k,1,salt)*N,y=hash(k,2,salt)*N,a0=hash(k,3,salt)*TAU,l=length*(.4+hash(k,4,salt));let a=a0;
   for(let s=0;s<l;s++){a+=(hash(k,s,salt+7)-.5)*1.3+(a0-a)*.09;x+=Math.cos(a);y+=Math.sin(a);const i=(y&M)*N+(x&M);m.h[i]-=depth;m.a[i]*=dark;if(hash(s,k,salt+3)>.55){const j=(y&M)*N+((x+1)&M);m.h[j]-=depth*.6;m.a[j]*=(1+dark)/2;}}yield;}
 }
 const make=()=>({h:new Float32Array(N*N),a:new Float32Array(N*N).fill(1),u:new Float32Array(N*N),base:0});
 function*grain(m,amount,tone,salt){for(let y=0;y<N;y++){for(let x=0,i=y*N;x<N;x++,i++){const n=hash(x,y,salt)-.5;m.h[i]+=n*amount;m.a[i]+=n*tone;}yield;}}
 function*tones(m,cells,octaves,gain,salt){const t=new Float32Array(N*N);yield*fbm(t,cells,octaves,gain,salt);for(let i=0;i<t.length;i++)m.a[i]*=1+t[i];yield;}
 // Force du relief (`k`), occlusion (`ao`) et recette de chaque matière.
 const KINDS=Object.freeze({
  grass:{k:.42,ao:.2,soft:R.ground.grass,*fill(m){yield*blades(m,30000,5,12,11);yield*tones(m,6,4,.34,13);}},
  soil:{k:.72,ao:.24,*fill(m){yield*fbm(m.h,16,5,2.8,21);m.base=.4;yield*grain(m,.55,.12,23);const t=make();t.base=0;yield*pebbles(t,900,1.2,4.2,.75,25,.6);for(let i=0;i<N*N;i++)if(t.h[i]>0){m.h[i]+=t.h[i];m.a[i]=t.a[i]*1.12;m.u[i]=1;}yield*tones(m,5,4,.36,27);}},
  gravel:{k:.42,ao:.2,soft:R.ground.gravel,*fill(m){yield*pebbles(m,42000,.9,2.6,.8,31,.6);yield*grain(m,.2,.08,33);yield*tones(m,4,4,.3,35);}},
  litter:{k:.6,ao:.22,*fill(m){yield*fbm(m.h,24,3,.8,41);yield*leaves(m,15000,43);yield*tones(m,5,4,.34,45);}},
  asphalt:{k:.5,ao:.2,*fill(m){yield*grain(m,1.05,.17,51);yield*noise(m.h,128,.9,53);yield*fbm(m.h,5,3,2.4,55);yield*tones(m,3,5,.34,57);yield*cracks(m,6,150,1.1,59,.68);yield*cracks(m,14,34,.9,61,.74);}},
  concrete:{k:.48,ao:.2,*fill(m){yield*grain(m,.5,.09,71);yield*fbm(m.h,8,4,1.6,73);yield*tones(m,4,5,.32,75);yield*cracks(m,4,110,1.1,77,.7);
   for(let i=0;i<N;i++)for(const j of [0,128,256,384])for(const [x,y]of [[i,j],[j,i]]){const w=hash(i>>1,j,79)>.86?2:1;for(let q=0;q<=w;q++){const at=x===i&&y===j?((y+q)&M)*N+x:y*N+((x+q)&M);m.h[at]-=1.5;m.a[at]*=.66;}}yield;}},
  plaster:{k:.42,ao:.18,*fill(m){yield*grain(m,.4,.07,81);yield*fbm(m.h,12,4,1.5,83);yield*tones(m,5,4,.26,85);const t=new Float32Array(N*N);yield*noise(t,150,.34,87,5);yield*noise(t,60,.26,88,7);for(let i=0;i<N*N;i++)m.a[i]*=1+Math.min(.06,t[i]);yield*cracks(m,12,70,1,89,.68);}},
  snow:{k:.3,ao:.12,*fill(m){yield*fbm(m.h,6,5,5.2,91);yield*noise(m.h,96,1.5,92,40);yield*grain(m,.62,.07,93);yield*tones(m,4,4,.13,95);yield*tones(m,60,2,.09,97);}}
 });
 const GROUND=Object.freeze(['grass','soil','gravel','litter']),NAMES=Object.freeze(Object.keys(KINDS));

 // --- Éclairage ----------------------------------------------------------------------------------------
 // Pas de lumière : la journée est coupée en pas égaux ; la nuit garde une lumière neutre. `a` : relevé d'`atmosphere219.js`.
 function lightOf(a,clock=0){
  const L=R.light;if(!a?.isSun||a.blackout||!(a.light?.[2]>0))return{key:'nuit',l:L.night,share:L.nightShare};
  const step=Math.floor(clamp(clock,0,.9999)*L.steps),dull=a.cover>L.overcastFrom;return{key:step+(dull?'c':'s'),l:a.light.slice(),share:dull?L.overcast:L.clear};
 }
 // Rapport d'éclairement d'une facette au sol plat : 1 = sol plat. `gx`, `gy` : pente (hauteur par texel).
 function shadeOf(gx,gy,light){const l=light.l,z=Math.max(R.light.floor,l[2]);return 1-light.share+light.share*Math.max(0,(z-gx*l[0]-gy*l[1])/Math.sqrt(1+gx*gx+gy*gy))/z;}
 const fields=new Map(),lit=new Map();let light={key:'nuit',l:R.light.night,share:R.light.nightShare},active=null;
 // Occlusion : ce qui est plus bas que son voisinage reçoit moins de ciel.
 function*occlude(m,amount){
  const row=new Float32Array(N*N),r=5,w=1/(2*r+1);m.o=new Float32Array(N*N);
  for(let y=0;y<N;y++){let s=0;for(let x=-r;x<=r;x++)s+=m.h[y*N+(x&M)];for(let x=0;x<N;x++){row[y*N+x]=s*w;s+=m.h[y*N+((x+r+1)&M)]-m.h[y*N+((x-r)&M)];}yield;}
  for(let x=0;x<N;x++){let s=0;for(let y=-r;y<=r;y++)s+=row[(y&M)*N+x];for(let y=0;y<N;y++){const i=y*N+x;m.o[i]=1-clamp((s*w-m.h[i])*amount,-.06,.42);s+=row[((y+r+1)&M)*N+x]-row[((y-r)&M)*N+x];}yield;}
 }
 function*field(name){let m=fields.get(name);if(m?.done)return m;m=make();const kind=KINDS[name];yield*kind.fill(m);yield*occlude(m,kind.ao);let sum=0;for(const v of m.a)sum+=v;m.mean=sum/(N*N);m.done=true;fields.set(name,m);return m;}
 // Matière éclairée : luminance (110 = neutre) et, réduite de moitié, la même pour les vues larges.
 function*illuminate(name,L){
  const m=yield*field(name),out=new Uint8Array(N*N),half=new Uint8Array(N*N/4),k=KINDS[name].k*.5;let total=0;
  for(let y=0;y<N;y++){const up=((y-1)&M)*N,down=((y+1)&M)*N,at=y*N;for(let x=0;x<N;x++){const i=at+x,v=m.a[i]*m.o[i]*shadeOf((m.h[at+((x+1)&M)]-m.h[at+((x-1)&M)])*k,(m.h[down+x]-m.h[up+x])*k,L);out[i]=v>2.3?255:v*110;total+=out[i];}yield;}
  // Moyenne ramenée au neutre : la matière ajoute du relief, jamais une teinte de scène.
  const gain=110/(total/(N*N)),soft=KINDS[name].soft||1;for(let i=0;i<out.length;i++)out[i]=Math.min(255,110+(out[i]*gain-110)*soft);yield;
  for(let y=0;y<N/2;y++)for(let x=0;x<N/2;x++){const i=y*2*N+x*2;half[y*N/2+x]=(out[i]+out[i+1]+out[i+N]+out[i+N+1])>>2;}
  return{out,half,hue:m.u};
 }
 function canvas(w,h){const c=typeof root.OffscreenCanvas==='function'?new root.OffscreenCanvas(w,h):root.document?.createElement?.('canvas');if(!c)return null;c.width=w;c.height=h;return c;}
 // Calque transparent : clair ou sombre selon la matière, à poser sur la couleur voulue par le peintre.
 function sheet(data,size){const c=canvas(size,size),x=c?.getContext?.('2d'),image=x?.createImageData?.(size,size);if(image?.data?.length!==size*size*4)return null;const p=image.data;
  for(let i=0;i<size*size;i++){const v=data[i]/110-1,q=i*4;if(v<0){p[q]=10;p[q+1]=12;p[q+2]=12;p[q+3]=Math.min(235,-v*255);}else{p[q]=255;p[q+1]=247;p[q+2]=228;p[q+3]=Math.min(150,v*112);}}
  x.putImageData(image,0,0);return c;}
 const sheets=new Map();
 function*relight(L){const next=new Map();for(const name of NAMES){const v=yield*illuminate(name,L);next.set(name,v);sheets.set(name,{full:sheet(v.out,N),half:sheet(v.half,N/2)});yield;}lit.clear();for(const [k,v]of next)lit.set(k,v);active=L;return true;}

 // --- File de calcul -----------------------------------------------------------------------------------
 const stats={rows:0,bakes:0,reliefs:0,frame:0,plain:0,late:0};let relit=null,work=null,wanted=new Map(),cover=0,scene=null,renewLeft=0;
 let usable=null;
 function enabled(){
  const game=root.DEADWALL,quality=game?.settings?.quality;if(quality==='low')return false;
  // Palier automatique : une machine lente même à la définition minimale garde le rendu d'origine jusqu'au prochain réglage.
  if(quality==='auto'&&game.displayQuality153?.strained)return false;
  if(usable===null){const c=canvas(2,2),x=c?.getContext?.('2d');usable=!!(x&&typeof x.createPattern==='function'&&typeof x.putImageData==='function'&&x.createImageData?.(2,2)?.data?.length===16&&typeof root.DOMMatrix==='function');}
  return usable;
 }
 // Une fois par image dessinée : au plus `rows` lignes, la lumière d'abord puis les carrés de sol demandés, du plus proche au plus loin.
 function pump(a,clock,rows=R.rows){
  if(!enabled())return 0;stats.frame++;stats.late=stats.plain;stats.plain=0;reliefLeft=R.relief.perFrame;renewLeft=1;scene=null;cover=Math.round(clamp(a?.white||0,0,1)*R.snow.steps);light=lightOf(a,clock);let left=rows;
  while(left>0){
   if(!work){if((active?.key!==light.key)&&relit!==light.key){relit=light.key;const L=light;work={run:relight(L),end(){}};}
    else{const next=[...wanted.values()].sort((p,q)=>p.near-q.near)[0];if(!next||!active)break;wanted.delete(next.key);work={run:bake(next),end(){stats.bakes++;}};}}
   const r=work.run.next();left--;stats.rows++;if(r.done){work.end();work=null;if(active?.key!==light.key)relit=null;}
  }
  wanted.clear();return rows-left;
 }
 const pending=()=>!enabled()?0:(work?1:0)+(active?.key!==light.key?1:0)+wanted.size;

 // --- Sols cuits ---------------------------------------------------------------------------------------
 // Un carré mêle quatre matières selon leurs poids et leurs hauteurs : l'herbe perce la terre, le gravier affleure, sans fondu flou.
 const tiles=new Map();let clock=0;
 const LANES=17;// 4 poids, 4 couleurs, humidité
 function*bake(job){
  const {span,x0,y0,source,entry}=job,size=N,mpp=span/size,node=R.ground.node,count=Math.ceil(span/node)+3,grid=new Float32Array(count*count*LANES),tmp=new Float32Array(LANES);
  for(let j=0;j<count;j++)for(let i=0;i<count;i++){source.node(x0+(i-1)*node,y0+(j-1)*node,tmp);grid.set(tmp,(j*count+i)*LANES);if(!(i&3))yield;}
  const fine=mpp*PX<1.5,side=fine?N:N/2,mask=side-1,k=mpp*PX/(fine?1:2),maps=GROUND.map(n=>lit.get(n)).map(v=>fine?v.out:v.half),hue=lit.get('grass').hue,broad=lit.get('snow')&&fields.get('snow').h,c=entry.canvas,x=c.getContext('2d'),image=x.createImageData(size,size),p=image.data,a=new Float32Array(LANES),b=new Float32Array(LANES),d=new Float32Array(LANES);
  const X0=Math.round(x0*PX/(fine?1:2)),Y0=Math.round(y0*PX/(fine?1:2)),punch=fine?1:1.7;
  // Grandes taches : la carte de neige lue à très grande maille, interpolée ; elle déforme et décale l'échantillonnage, donc aucune trame ne se répète.
  const step=16,cols=size/step+2,s1s=new Float32Array(cols*cols),s2s=new Float32Array(cols*cols),z=fine?1:2;
  for(let j=0;j<cols;j++){for(let i=0;i<cols;i++){const wx=(X0+i*step*k)*z,wy=(Y0+j*step*k)*z;s1s[j*cols+i]=broad[((wy/7.3)&M)*N+((wx/7.3)&M)];s2s[j*cols+i]=broad[((wx/11.7)&M)*N+((wy/11.7)&M)];}yield;}
  for(let py=0;py<size;py++){
   const gy=(py+.5)*mpp/node+1,j=gy|0,fy=gy-j;let cell=-1,block=-1,p1=0,p2=0,d1=0,d2=0;const wy=Y0+py*k,bj=py/step|0,bf=py/step-bj;
   for(let px=0,q=py*size*4;px<size;px++,q+=4){
    const gx=(px+.5)*mpp/node+1,i=gx|0,fx=gx-i;
    if(i!==cell){cell=i;const s=(j*count+i)*LANES,t=s+count*LANES;for(let n=0;n<LANES;n++){a[n]=grid[s+n]+(grid[t+n]-grid[s+n])*fy;d[n]=grid[s+LANES+n]+(grid[t+LANES+n]-grid[s+LANES+n])*fy-a[n];}}
    const bi=px>>4;if(bi!==block){block=bi;const s=bj*cols+bi,t=s+cols;p1=s1s[s]+(s1s[t]-s1s[s])*bf;d1=s1s[s+1]+(s1s[t+1]-s1s[s+1])*bf-p1;p2=s2s[s]+(s2s[t]-s2s[s])*bf;d2=s2s[s+1]+(s2s[t+1]-s2s[s+1])*bf-p2;}
    const bx=(px&15)/step,s1=p1+d1*bx,s2=p2+d2*bx,wx=X0+px*k,shift=s2>.05?side*.37|0:0;
    const u=((wx+s1*5+shift)|0)&mask,v=((wy+s2*5+shift*2)|0)&mask,at=v*side+u;
    let best=0,sum=0;const w=b;for(let n=0;n<4;n++){const g=a[n]+d[n]*fx,m=g<=.01?0:g+(maps[n][at]/110-1)*.34+(n&1?s1:-s1)*.09+(n>1?s2:0)*.06;w[n]=m;if(m>best)best=m;}
    let r=0,g=0,l=0;for(let n=0;n<4;n++){const e=w[n]-best+.16;if(e<=0||w[n]<=0)continue;sum+=e;const h=(1+(maps[n][at]/110-1)*punch)*e,o=4+n*3;let cr=a[o]+d[o]*fx,cg=a[o+1]+d[o+1]*fx,cb=a[o+2]+d[o+2]*fx;if(n===0&&fine){const y=hue[at];cr+=y*20;cg+=y*8;cb-=y*2;}r+=cr*h;g+=cg*h;l+=cb*h;}
    const wet=1-(a[16]+d[16]*fx)*(.2+.1*s1),tone=(sum>0?wet/sum:0)*(1+s1*.05+s2*.045);
    p[q]=r*tone;p[q+1]=g*tone;p[q+2]=l*tone;p[q+3]=255;
   }
   yield;
  }
  x.putImageData(image,0,0);yield;source.finish?.(x,{x0,y0,span,mpp});entry.stamp=active.key;entry.ready=true;
 }
 const lodOf=scale=>scale>=R.ground.fine.from?R.ground.fine:scale>=R.ground.wide.from?R.ground.wide:null;
 // Vrai si les carrés prêts couvrent toute la vue : le sol grossier du dessous n'a plus à être peint.
 function covers(source,view,scale,lit=false){
  const lod=lodOf(scale);if(!lod||!enabled())return false;const s=lod.span;
  for(let ty=Math.floor(view.t/s);ty*s<view.b;ty++)for(let tx=Math.floor(view.l/s);tx*s<view.r;tx++){const e=tiles.get(source.id+':'+s+':'+tx+':'+ty);if(!e?.ready||e.seen<R.ground.fade||lit&&e.stamp!==active?.key)return false;}
  return true;
 }
 // Peint les carrés prêts de la vue (en mètres, sous la transformation courante) et demande les autres. `source` : {id,node,finish}.
 function ground(c,source,view,scale){
  const G=R.ground,lod=lodOf(scale);if(!lod||!enabled())return false;
  const span=lod.span,cx=(view.l+view.r)/2,cy=(view.t+view.b)/2;clock++;let drawn=0;
  for(let ty=Math.floor(view.t/span);ty*span<view.b;ty++)for(let tx=Math.floor(view.l/span);tx*span<view.r;tx++){
   const key=source.id+':'+span+':'+tx+':'+ty;let e=tiles.get(key);
   if(e){tiles.delete(key);tiles.set(key,e);e.used=clock;}
   if((!e||e.stamp!==active?.key)&&!e?.busy){
    if(!e){if(tiles.size>=G.keep){const old=tiles.entries().next().value;if(old[1].used>=clock-1)continue;tiles.delete(old[0]);const k=old[1].canvas;e={canvas:k,seen:0};}else{const k=canvas(N,N);if(!k)return false;e={canvas:k,seen:0};}e.used=clock;tiles.set(key,e);}
    wanted.set(key,{key,span,x0:tx*span,y0:ty*span,source,entry:e,near:Math.hypot((tx+.5)*span-cx,(ty+.5)*span-cy)});
   }
   if(!e.ready)continue;e.seen=Math.min(G.fade,e.seen+1);const alpha=c.globalAlpha;c.globalAlpha=alpha*e.seen/G.fade;c.drawImage(e.canvas,tx*span,ty*span,span+.02,span+.02);c.globalAlpha=alpha;drawn++;
  }
  return drawn;
 }

 // --- Calques de matière --------------------------------------------------------------------------------
 const patterns=new WeakMap();
 // Motif à poser par-dessus une couleur : `unit` = unités du dessin par mètre, `angle` = rotation déjà appliquée au repère, que le
 // motif annule pour rester aligné sur le monde (donc sur le soleil). `null` : garder le dessin d'origine.
 function over(c,name,{unit=1,angle=0,x=0,y=0}={}){
  if(!enabled()||typeof c?.createPattern!=='function'||typeof c.getTransform!=='function')return null;const s=sheets.get(name);if(!s?.full)return null;
  const m=c.getTransform(),px=Math.hypot(m.a,m.b)*unit;if(px<6)return null;const wide=px<PX*.62,image=wide?s.half:s.full;
  let mine=patterns.get(c);if(!mine)patterns.set(c,mine=new Map());const key=name+(wide?'2':'1');let p=mine.get(key);
  if(!p||p.image!==image){const made=c.createPattern(image,'repeat');if(!made?.setTransform)return null;mine.set(key,p={image,made});}
  const k=unit/(wide?PX/2:PX),t=new root.DOMMatrix();if(angle)t.rotateSelf(-angle*180/Math.PI);t.translateSelf(x*unit,y*unit);t.scaleSelf(k,k);p.made.setTransform(t);return p.made;
 }
 // Rectangle de matière posé sur ce qui est déjà peint.
 function wash(c,name,x,y,w,h,{alpha=1,...options}={}){const p=over(c,name,options);if(!p)return false;const keep=c.globalAlpha;c.globalAlpha=keep*alpha;c.fillStyle=p;c.fillRect(x,y,w,h);c.globalAlpha=keep;return true;}

 // --- Relief des planches -------------------------------------------------------------------------------
 // Une planche livrée porte déjà une lumière peinte. On déduit une hauteur de sa luminance, puis on ajoute seulement l'écart
 // entre le soleil réel et cette lumière : au bon angle, rien ne change ; le soir, les pans se retournent.
 const reliefs=new Map();let reliefLeft=0;
 // `snow` : épaisseur 0…1 déposée sur les faces hautes et planes, jamais dans les creux ni sur les arêtes ; `leaf` : feuillage mince traversé par la lumière.
 function reliefPixels(src,w,h,l,share,{snow=0,leaf=0}={}){
  const rule=R.relief,S=R.snow,H=new Float32Array(w*h),out=new Uint8ClampedArray(w*h*4),b=rule.painted,z=Math.max(R.light.floor,l[2]),low=leaf*share*clamp(1-l[2]*1.15,0,1);
  for(let i=0;i<w*h;i++)H[i]=(src[i*4]*.3+src[i*4+1]*.59+src[i*4+2]*.11)/255*(src[i*4+3]/255);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,q=i*4;if(src[q+3]<40)continue;const at=(a,c)=>H[clamp(y+c,0,h-1)*w+clamp(x+a,0,w-1)];
   const gx=((at(1,0)-at(-1,0))*2+at(1,1)-at(-1,1)+at(1,-1)-at(-1,-1)+(at(3,0)-at(-3,0))*2)*rule.strength,gy=((at(0,1)-at(0,-1))*2+at(1,1)-at(1,-1)+at(-1,1)-at(-1,-1)+(at(0,3)-at(0,-3))*2)*rule.strength,n=1/Math.sqrt(1+gx*gx+gy*gy);
   const now=(z-gx*l[0]-gy*l[1])*n/z,then=(b[2]-gx*b[0]-gy*b[1])*n/b[2],mean=(at(4,0)+at(-4,0)+at(0,4)+at(0,-4))/4,cavity=Math.max(0,mean-H[i]);let v=clamp((Math.max(0,now)-Math.max(0,then))*share*.62-cavity*.5,-.55,.5);
   if(low>0){// Bord de houppier tourné vers le soleil bas : les feuilles minces laissent passer une lumière chaude.
    let open=0;for(const [a,c]of [[7,0],[-7,0],[0,7],[0,-7]]){const p=x+a,o=y+c;if(p<0||o<0||p>=w||o>=h||src[(o*w+p)*4+3]<40)open+=.25;}
    const side=((x/w-.5)*l[0]+(y/h-.5)*l[1])*2,t=low*clamp(open*1.3+side*.7+.1,0,1)*clamp(H[i]*2.6,.2,1);if(t>.02&&v>-t*.6){out[q]=206;out[q+1]=196;out[q+2]=92;out[q+3]=Math.min(130,(t+Math.max(0,v)*.5)*255);if(!snow)continue;}
   }
   if(v<0){out[q]=8;out[q+1]=11;out[q+2]=16;out[q+3]=-v*255;}else if(!out[q+3]){out[q]=255;out[q+1]=240;out[q+2]=208;out[q+3]=v*170;}
   if(snow>0){const drift=hash(x>>3,y>>3,7)*.1,lay=clamp((1.12-Math.hypot(gx,gy)*S.slope-cavity*S.hollow-drift)*(.35+.65*snow)-(1-snow)*.25,0,1)*Math.min(1,snow*1.5);
    if(lay>out[q+3]/255*.5){const k=clamp(.95+(now-1)*share*.55-cavity*.8,.6,1.04);out[q]=222*k;out[q+1]=229*k;out[q+2]=236*k;out[q+3]=lay*255;}}
  }
  return out;
 }
 let reliefBytes=0;const scratch={};
 const forget=(map,k,im,keep)=>{reliefBytes-=map.get(k).bytes;map.delete(k);if(!map.size&&im!==keep)reliefs.delete(im);};
 // Nature du dessin en cours, posée par son peintre : 'toit', 'arbre' (exposés à la neige) ou null (intérieur, objet abrité).
 const outside=kind=>{const was=scene;scene=kind;return was;};
 // L'angle et la taille à l'écran se lisent dans la transformation courante. Une seule carte calculée par image ; les autres suivent.
 // Sous `whole` pixels, planche et relief sont réunis : un seul dessin au lieu de deux.
 function entryFor(c,image,rect,w,h){
  if(!active||!image||w<=0||h<=0||!enabled()||typeof c.getTransform!=='function')return null;
  const t=c.getTransform(),unit=Math.hypot(t.a,t.b),px=unit*Math.max(w,h);if(px<R.relief.minPixels||t.a*t.d-t.b*t.c<=0)return null;
  const rule=R.relief,sector=((Math.round(Math.atan2(t.b,t.a)/TAU*rule.turns)%rule.turns)+rule.turns)%rule.turns,edge=Math.max(rect[2],rect[3]);let owner=reliefs.get(image);if(!owner)reliefs.set(image,owner=new Map());
  let level=1;while(edge*level*.5>=px&&level>.05)level*=.5;const whole=edge*level<=rule.whole,open=scene&&cover?scene:scene==='arbre'?'arbre':'',id=(rect[0]|0)+','+(rect[1]|0)+','+(rect[2]|0)+','+(rect[3]|0)+','+sector+scene+(whole?level:''),stamp=active.key+open+(open?cover:0);let e=owner.get(id);
  if((!e||e.stamp!==stamp)&&reliefLeft>0){
   const scale=Math.min(1,rule.edge/edge),rw=Math.max(8,Math.round(rect[2]*scale)),rh=Math.max(8,Math.round(rect[3]*scale)),W=whole?Math.max(8,Math.round(rect[2]*level)):rw,H=whole?Math.max(8,Math.round(rect[3]*level)):rh,bytes=W*H*4;
   while(!e||e.bytes!==bytes){let total=0,old=null;for(const [im,map]of reliefs)for(const [k,v]of map){total++;if(v!==e&&(!old||v.used<old.used))old={used:v.used,map,k,im};}
    if(!old||total<rule.keep&&reliefBytes+bytes<=rule.bytes)break;if(stats.frame-old.used<rule.rest)return e||null;forget(old.map,old.k,old.im,image);}
   const k=scratch.k||(scratch.k=canvas(rule.edge,rule.edge)),g=k?.getContext('2d',{willReadFrequently:true});if(!g)return null;
   reliefLeft--;g.clearRect(0,0,rule.edge,rule.edge);g.imageSmoothingQuality='high';g.drawImage(image,...rect,0,0,rw,rh);
   const data=g.getImageData(0,0,rw,rh),a=-sector/rule.turns*TAU,l=active.l,local=[l[0]*Math.cos(a)-l[1]*Math.sin(a),l[0]*Math.sin(a)+l[1]*Math.cos(a),l[2]],tree=scene==='arbre';
   data.data.set(reliefPixels(data.data,rw,rh,local,active.share,{snow:open?cover/R.snow.steps*(tree?R.snow.tree:R.snow.roof):0,leaf:tree&&active.key!=='nuit'?R.snow.leaf:0}));g.putImageData(data,0,0);
   if(!e||e.canvas.width!==W||e.canvas.height!==H){if(e)reliefBytes-=e.bytes;const made=canvas(W,H);if(!made){owner.delete(id);return null;}owner.set(id,e={canvas:made,bytes});reliefBytes+=bytes;}
   const x=e.canvas.getContext('2d');x.globalCompositeOperation='source-over';x.clearRect(0,0,W,H);x.imageSmoothingQuality='high';
   if(whole){x.drawImage(image,...rect,0,0,W,H);x.globalCompositeOperation='source-atop';}x.drawImage(k,0,0,rw,rh,0,0,W,H);e.whole=whole;e.stamp=stamp;stats.reliefs++;
  }else if(!e||e.stamp!==stamp)stats.plain++;
  if(e)e.used=stats.frame;return e||null;
 }
 // Dessine la planche éclairée, enneigée ou traversée par le soleil. Faux : au peintre de poser sa planche, puis `relief`.
 function dress(c,image,rect,x,y,w,h){const e=entryFor(c,image,rect,w,h);if(!e?.whole)return false;c.drawImage(e.canvas,x,y,w,h);return true;}
 function relief(c,image,rect,x,y,w,h){const e=entryFor(c,image,rect,w,h);if(!e||e.whole)return false;c.drawImage(e.canvas,x,y,w,h);return true;}
 // Un dessin gardé en image reçoit tous ses reliefs d'un coup : il ne sera pas repeint quand le suivant arrivera.
 function eager(draw){const left=reliefLeft;reliefLeft=64;try{return draw();}finally{reliefLeft=left;}}

 // --- Chaussées -----------------------------------------------------------------------------------------
 const ROADS={'#655b43':'soil','#8f8870':'gravel','#777365':'gravel','#7c8175':'concrete'};
 const strokes=(c,list,width,style)=>{c.strokeStyle=style;c.lineWidth=width;c.beginPath();for(const r of list){c.moveTo(r.a.x,r.a.y);c.lineTo(r.b.x,r.b.y);}c.stroke();};
 // Un seul tracé par largeur, matière et bout : les raccords ne sont jamais assombris deux fois. Repère en mètres.
 function road(c,roads,shoulder,stage){
  if(!roads.length||!over(c,'asphalt'))return false;
  const groups=new Map();for(const r of roads){const k=(ROADS[r.surfaceColor]||'asphalt')+r.width+(r.lineCap||'round');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
  const alpha=c.globalAlpha;
  for(const list of groups.values()){
   const r=list[0],kind=ROADS[r.surfaceColor]||'asphalt',w=r.width;c.lineCap=r.lineCap||'round';
   if(stage==='edge'){for(const [more,a]of [[2,.16],[.8,.28]])strokes(c,list,w+shoulder+more,`rgba(74,64,46,${a})`);}
   else if(stage==='shoulder')strokes(c,list,w+shoulder,over(c,r.foot219?'concrete':'gravel'));
   else{strokes(c,list,w,over(c,kind));
    if(w>3&&kind!=='concrete'){// Bandes de roulement polies par les pneus, puis bord encrassé.
     c.lineCap='butt';for(const lane of w>5.4?[-.25,.25]:[0])for(const side of [-.78,.78]){const at=lane*w+side;c.strokeStyle='rgba(12,14,14,.13)';{c.lineWidth=.52;c.beginPath();for(const q of list){const dx=q.b.x-q.a.x,dy=q.b.y-q.a.y,n=Math.hypot(dx,dy)||1,ox=-dy/n*at,oy=dx/n*at;c.moveTo(q.a.x+ox,q.a.y+oy);c.lineTo(q.b.x+ox,q.b.y+oy);}c.stroke();}}}
   }
  }
  c.globalAlpha=alpha;return true;
 }

 // Couleur de fond d'une voie, ramenée vers la terre avant la matière : un seul aplat au lieu de deux.
 const EARTH={shoulder:[104,95,74,.55],surface:[92,84,74,.34]},earthed=new Map();
 function base(r,layer,color){
  if(!enabled()||layer==='surface'&&ROADS[r.surfaceColor]||!/^#[0-9a-f]{6}$/i.test(color))return color;const id=layer+color;let out=earthed.get(id);
  if(!out){const [a,b,d,t]=EARTH[layer],n=parseInt(color.slice(1),16);out='rgb('+[mix(n>>16,a,t),mix(n>>8&255,b,t),mix(n&255,d,t)].map(Math.round).join()+')';earthed.set(id,out);}
  return out;
 }

 // Dessin détaillé gardé en image : peint une fois par taille d'écran, lumière et état, puis recopié. Mémoire bornée en octets.
 const kept=new Map();let keptBytes=0;
 // Quand la lumière ou la neige change, une seule image est repeinte à la fois ; les autres attendent leur tour sans à-coup.
 function cached(c,key,x,y,w,h,draw){
  if(!enabled()||typeof c.getTransform!=='function'||!(w>0&&h>0))return false;const t=c.getTransform(),px=Math.hypot(t.a,t.b),k=Math.min(px<=.4?.4:px<=.7?.7:px<=1.1?1.1:px<=1.7?1.7:2.4,1400/Math.max(w,h)),W=Math.ceil(w*k),H=Math.ceil(h*k),id=key+'|'+W+'x'+H,stamp=(active?.key||'')+':'+cover;let e=kept.get(id);
  if(e){kept.delete(id);kept.set(id,e);}
  if(!e||e.stamp!==stamp&&renewLeft>0){if(!active)return false;if(e)renewLeft--;const image=e?.image||canvas(W,H),g=image?.getContext?.('2d');if(!g)return false;image.width=W;g.setTransform(W/w,0,0,H/h,-x*W/w,-y*H/h);const late=stats.plain;if(e)eager(()=>draw(g));else draw(g);const full=e||stats.plain===late;stats.kept=(stats.kept||0)+1;
   if(e)e.stamp=stamp;else{const bytes=W*H*4;while(kept.size&&keptBytes+bytes>R.kept){const old=kept.keys().next().value;keptBytes-=kept.get(old).bytes;kept.delete(old);}
    e={image,bytes,stamp:full?stamp:''};if(bytes<=R.kept){kept.set(id,e);keptBytes+=bytes;}}}
  if(e.stamp!==stamp)stats.plain++;c.drawImage(e.image,x,y,w,h);return true;
 }

 // Fond composé de la région : ce qui ne bouge pas (sol, chemins, dalles, ombres) est peint une fois dans un calque plus grand que la
 // vue, en pixels entiers, puis recopié. En marchant, le calque glisse et seules les bandes découvertes sont peintes.
 // Un calque par nom ; `clear` : calque transparent posé sur un sol déjà peint. Sans `source`, rien à attendre du sol.
 const plates=new Map();
 function plate(c,{name='region',clear=false,key,scale,dpr,width,height,x,y,source,paint}){
  if(!enabled()||!active||active.key!==light.key||typeof c.setTransform!=='function')return false;
  const P=R.plate,k=scale*dpr,W=Math.ceil(width*dpr),H=Math.ceil(height*dpr),full=[key,active.key,k.toFixed(3),W,H].join('|');let slot=plates.get(name);if(!slot)plates.set(name,slot={key:'',calm:0,e:null});slot.calm=full===slot.key?slot.calm+1:0;slot.key=full;
  const X=x*k-width*dpr/2,Y=y*k-height*dpr/2,L=clear?Math.floor(X+.001):Math.round(X),T=clear?Math.floor(Y+.001):Math.round(Y),m=P.margin,lw=W+m*2,lh=H+m*2;let e=slot.e;
  const box=(l,t,w,h)=>({l:l/k,t:t/k,r:(l+w)/k,b:(t+h)/k}),ready=b=>!source||covers(source,b,scale,true);
  const strip=(l,t,w,h)=>{const pen=e.g;pen.save();pen.setTransform(1,0,0,1,0,0);pen.beginPath();pen.rect(l-e.L,t-e.T,w,h);pen.clip();if(clear)pen.clearRect(l-e.L,t-e.T,w,h);pen.setTransform(k,0,0,k,-e.L,-e.T);eager(()=>paint(pen,box(l,t,w,h)));pen.restore();stats.strips=(stats.strips||0)+1;};
  const fresh=e?.key===full;
  if(!fresh||L<e.L||T<e.T||L+W+1>e.L+lw||T+H+1>e.T+lh){
   // Changement encore en cours (neige qui tombe, zoom, sol en train d'apparaître) : dessin direct, sans refaire le calque à chaque image.
   if(!fresh&&slot.calm<P.calm)return false;const nl=L-m,nt=T-m,dx=nl-(e?.L??0),dy=nt-(e?.T??0),slide=fresh&&Math.abs(dx)<lw&&Math.abs(dy)<lh;
   const bands=slide?[dx?[dx>0?nl+lw-dx:nl,nt,Math.abs(dx),lh]:null,dy?[nl,dy>0?nt+lh-dy:nt,lw,Math.abs(dy)]:null].filter(Boolean):[[nl,nt,lw,lh]];
   if(!bands.every(b=>ready(box(...b))))return false;
   if(!e||e.canvas.width!==lw||e.canvas.height!==lh){const made=canvas(lw,lh),g=made?.getContext?.('2d',{alpha:clear});if(!g)return false;e=slot.e={canvas:made,g};}
   if(slide){e.g.setTransform(1,0,0,1,0,0);e.g.globalCompositeOperation='copy';e.g.drawImage(e.canvas,-dx,-dy);e.g.globalCompositeOperation='source-over';}
   e.key=full;e.L=nl;e.T=nt;for(const b of bands)strip(...b);
  }
  const was=c.getTransform();c.setTransform(1,0,0,1,0,0);const more=clear?1:0,fx=clear?L-X:0,fy=clear?T-Y:0;c.drawImage(e.canvas,L-e.L,T-e.T,W+more,H+more,Math.abs(fx)<.02?0:fx,Math.abs(fy)<.02?0:fy,W+more,H+more);c.setTransform(was);return true;
 }

 // --- Façades, cultures et ruines ---------------------------------------------------------------------------
 // Enduit taché, débord de toit et pied humide, posés sur un mur déjà peint. `eave` : hauteur de l'ombre du toit.
 function facade(c,x,y,w,h,{unit=32,eave=.45*unit,warm=.5}={}){
  if(!over(c,'plaster',{unit}))return false;c.fillStyle=`rgba(118,108,90,${warm})`;c.fillRect(x,y,w,h);wash(c,'plaster',x,y,w,h,{unit,x:x/unit,y:y/unit});
  const top=c.createLinearGradient(0,y,0,y+Math.min(h,eave*2));top.addColorStop(0,'rgba(8,11,14,.5)');top.addColorStop(.4,'rgba(8,11,14,.2)');top.addColorStop(1,'rgba(8,11,14,0)');c.fillStyle=top;c.fillRect(x,y,w,Math.min(h,eave*2));
  const foot=c.createLinearGradient(0,y+h-.7*unit,0,y+h);foot.addColorStop(0,'rgba(36,34,22,0)');foot.addColorStop(1,'rgba(30,29,20,.5)');c.fillStyle=foot;c.fillRect(x,y+h-Math.min(h,.7*unit),w,Math.min(h,.7*unit));return true;
 }
 // Fenêtre en retrait : tableau sombre, verre, meneaux, appui et coulure ; éclairée, une lumière de lampe derrière le rideau.
 function pane(c,x,y,w,h,{unit=32,lit=false,key=0}={}){
  const e=Math.max(1,unit*.05);c.fillStyle='rgba(12,14,13,.5)';c.fillRect(x-e,y-e,w+e*2,h+e*2);
  const g=c.createLinearGradient(0,y,0,y+h);if(lit){g.addColorStop(0,'#8d713f');g.addColorStop(.55,'#c0a063');g.addColorStop(1,'#77603a');}else{g.addColorStop(0,'#141a1b');g.addColorStop(.6,'#2a3535');g.addColorStop(1,'#39453f');}c.fillStyle=g;c.fillRect(x,y,w,h);
  const side=hash(key,1,5);if(lit){c.fillStyle='rgba(70,52,30,.5)';c.fillRect(x,y,w*(.14+side*.2),h);c.fillRect(x+w*(.82-side*.1),y,w*(.18+side*.1),h);}else if(side>.72){c.fillStyle='#6b5a3f';for(let i=0;i<3;i++)c.fillRect(x-e,y+h*(.08+i*.31),w+e*2,h*.2);}
  c.fillStyle='#8e8a78';c.fillRect(x+w/2-e/2,y,e,h);c.fillRect(x,y+h*.42,w,e*.8);c.fillStyle='rgba(6,8,8,.42)';c.fillRect(x,y,w,e*1.5);
  c.fillStyle='#a39d88';c.fillRect(x-e*1.6,y+h+e*.4,w+e*3.2,e*1.7);c.fillStyle='rgba(10,12,10,.34)';c.fillRect(x-e*1.6,y+h+e*2.1,w+e*3.2,e*1.4);
 }
 // Bardage de planches sur une couleur déjà peinte.
 function crate(c,x,y,w,h,unit=32){const n=Math.max(1,Math.round(h/(unit*.22)));for(let i=0;i<n;i++){const yy=y+i*h/n;c.fillStyle=`rgba(${hash(i,3,8)>.5?'230,204,160':'12,10,8'},${(.05+hash(i,4,9)*.12).toFixed(3)})`;c.fillRect(x,yy,w,h/n);c.fillStyle='rgba(10,8,6,.45)';c.fillRect(x,yy+h/n-unit*.035,w,unit*.035);}wash(c,'asphalt',x,y,w,h,{unit,alpha:.6});}
 // Rangs de culture : sillons ombrés et touffes, chacun à sa place par hachage pur.
 function crops(c,x,y,w,h,{unit=32,seed=0,growth=.7}={}){
  if(!over(c,'soil',{unit}))return false;c.fillStyle='#5a4a34';c.fillRect(x,y,w,h);wash(c,'soil',x,y,w,h,{unit});const pitch=.62*unit,rows=Math.max(1,Math.floor(h/pitch));
  for(let j=0;j<rows;j++){const yy=y+(j+.5)*h/rows;c.fillStyle='rgba(18,14,8,.34)';c.fillRect(x,yy+pitch*.2,w,pitch*.26);c.fillStyle='rgba(206,176,128,.12)';c.fillRect(x,yy-pitch*.34,w,pitch*.14);}
  const step=.34*unit,n=Math.floor(w/step);for(const [tone,dx,dy,k]of [['rgba(10,14,8,.4)',.07,.1,1.05],['#3f5430',0,0,1],['#5f7240',-.03,-.05,.62],['#83905a',-.05,-.08,.26]]){c.fillStyle=tone;c.beginPath();
   for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const q=hash(i,j,seed);if(q>.94)continue;const r=unit*(.09+.1*growth)*(.7+q*.55)*k,px=x+(i+.5+(hash(j,i,seed)-.5)*.5)*w/n+dx*unit,py=y+(j+.5)*h/rows+(hash(i,j,seed^9)-.5)*pitch*.2+dy*unit;for(let a=0;a<5;a++){const t=a*TAU/5+q*6,ux=px+Math.cos(t)*r*.62,uy=py+Math.sin(t)*r*.62;c.moveTo(ux+r*.6,uy);c.ellipse(ux,uy,r*.6,r*.34,t,0,TAU);}}c.fill();}
  return true;
 }
 // Cour de service : sol de matière, ornières et tas de récupération gardent le quadrillage logique de l'emprise.
 function yard(c,x,y,w,h,{unit=32,kind='soil',color='#6a5d47'}={}){
  if(!over(c,kind,{unit}))return false;c.fillStyle=color;c.fillRect(x,y,w,h);wash(c,kind,x,y,w,h,{unit});inner(c,x,y,w,h,.5*unit,.3);return true;
 }
 // Occlusion le long des quatre bords d'une pièce ou d'une dalle.
 function inner(c,x,y,w,h,depth,strength){
  const d=Math.min(depth,w/2,h/2);for(const [ax,ay,bx,by,rx,ry,rw,rh]of [[0,y,0,y+d,x,y,w,d],[0,y+h,0,y+h-d,x,y+h-d,w,d],[x,0,x+d,0,x,y,d,h],[x+w,0,x+w-d,0,x+w-d,y,d,h]]){const g=c.createLinearGradient(ax,ay,bx,by);g.addColorStop(0,`rgba(8,10,12,${strength})`);g.addColorStop(.45,`rgba(8,10,12,${strength*.32})`);g.addColorStop(1,'rgba(8,10,12,0)');c.fillStyle=g;c.fillRect(rx,ry,rw,rh);}
 }

 // Pied des cloisons d'un niveau ouvert : trois traits de plus en plus fins, sous les murs ; grain d'usage du sol.
 function rooms(c,w,h,walls){
  if(!over(c,'asphalt'))return false;inner(c,.24,.24,w-.48,h-.48,1.5,.42);c.lineJoin='round';
  
  // Seules les cloisons proches de l'écran reçoivent leur pied : un hôpital entier en compte des centaines.
  const t=c.getTransform(),px=Math.hypot(t.a,t.b),W=c.canvas?.width||1e9,H=c.canvas?.height||1e9,near=walls.filter(b=>{const r=(Math.hypot(b.w,b.h)/2+1.5)*px,x=b.x+b.w/2,y=b.y+b.h/2,u=t.a*x+t.c*y+t.e,v=t.b*x+t.d*y+t.f;return u+r>0&&u-r<W&&v+r>0&&v-r<H;});
  for(const [k,a]of [[1.2,.09],[.45,.15]]){c.strokeStyle=`rgba(8,10,12,${a})`;c.lineWidth=k;c.beginPath();for(const b of near)c.rect(b.x,b.y,b.w,b.h);c.stroke();}return true;
 }

 // --- Ombres douces --------------------------------------------------------------------------------------
 // Enveloppe convexe d'un pied et de son ombre au sol.
 function hull(p){
  p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const turn=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]),half=list=>{const o=[];for(const q of list){while(o.length>1&&turn(o[o.length-2],o[o.length-1],q)<=0)o.pop();o.push(q);}o.pop();return o;};
  return[...half(p),...half([...p].reverse())];
 }
 const corners=(x,y,w,h,a,e)=>{const c=Math.cos(a),s=Math.sin(a),u=Math.max(.05,w/2+e),v=Math.max(.05,h/2+e);return[[-u,-v],[u,-v],[u,v],[-u,v]].map(([p,q])=>[x+p*c-q*s,y+p*s+q*c]);};
 const ring=(x,y,r)=>Array.from({length:10},(_,i)=>[x+Math.cos(i*TAU/10)*r,y+Math.sin(i*TAU/10)*r]);
 // Corps : {x,y,w,h,a,z} boîte de hauteur `z`, ou {x,y,r,z,round} houppier de rayon `r`. `cast` : ombre d'un mètre de haut.
 function caster(b,cast,k,layers=R.shade.layers){
  const e=((k+.5)/layers-.5)*2*R.shade.spread*b.z*Math.max(.5,Math.hypot(cast[0],cast[1]))*.42,x=b.x+cast[0]*b.z,y=b.y+cast[1]*b.z;
  return hull(b.round?[...ring(b.x,b.y,b.r*.24),...ring(x,y,Math.max(.1,b.r+e))]:[...corners(b.x,b.y,b.w,b.h,b.a||0,-.08),...corners(x,y,b.w,b.h,b.a||0,e)]);
 }
 const trace=(c,p)=>{c.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)c.lineTo(p[i][0],p[i][1]);c.closePath();};
 const shades=new Map();
 // Calque ancré au sol, plus grand que la vue et de basse finesse : son agrandissement fait partie du flou. Il n'est refait que si le
 // soleil, les corps ou la vue changent. `unit` : unités du dessin par mètre. `bodies(box)` rend les corps d'un cadre, en mètres.
 function shade(c,name,view,scale,{unit=1,stamp,strength,cast,bodies}){
  if(!enabled())return false;const S=R.shade,w=view.r-view.l,h=view.b-view.t,ppm=Math.max(2,Math.min(scale*S.detail,16)),key=stamp+':'+ppm.toFixed(2);let e=shades.get(name);
  if(!e||e.key!==key||view.l<e.box.l||view.r>e.box.r||view.t<e.box.t||view.b>e.box.b){
   // Cadre calé sur une grille fixe du monde : deux calques voisins se raccordent.
   const mx=w*S.margin,my=h*S.margin,box={l:Math.floor((view.l-mx)*ppm)/ppm,t:Math.floor((view.t-my)*ppm)/ppm},W=Math.ceil((view.r+mx-box.l)*ppm),H=Math.ceil((view.b+my-box.t)*ppm);box.r=box.l+W/ppm;box.b=box.t+H/ppm;
   if(!e){const k=canvas(W,H);if(!k)return false;shades.set(name,e={canvas:k});}
   if(e.canvas.width!==W||e.canvas.height!==H){e.canvas.width=W;e.canvas.height=H;}
   const g=e.canvas.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.setTransform(ppm,0,0,ppm,-box.l*ppm,-box.t*ppm);
   const list=bodies(box).slice(0,S.max);
   if(strength>.012){const a=1-(1-strength)**(1/S.layers);g.fillStyle=`rgba(9,13,20,${a.toFixed(4)})`;for(let k=0;k<S.layers;k++){g.beginPath();for(const b of list)trace(g,caster(b,cast,k));g.fill();}}
   g.lineJoin='round';for(const [width,a]of S.contact){g.strokeStyle=`rgba(10,13,16,${a})`;g.lineWidth=width;g.beginPath();for(const b of list)if(!b.round)trace(g,corners(b.x,b.y,b.w,b.h,b.a||0,0));else{g.moveTo(b.x+b.r*.3,b.y);g.arc(b.x,b.y,b.r*.3,0,TAU);}g.stroke();}
   // Seules les mailles touchées par une ombre sont recopiées ensuite : une prairie nue ne coûte rien.
   const G=S.cells,hit=new Uint8Array(G*G),pad=S.contact.at(-1)[0]+1;for(const b of list){const p=[...caster(b,cast,S.layers-1),...(b.round?ring(b.x,b.y,b.r):corners(b.x,b.y,b.w,b.h,b.a||0,0))],xs=p.map(q=>q[0]),ys=p.map(q=>q[1]),at=(v,o,n)=>clamp(Math.floor((v-o)/n*G),0,G-1),bw=box.r-box.l,bh=box.b-box.t;
    for(let j=at(Math.min(...ys)-pad,box.t,bh);j<=at(Math.max(...ys)+pad,box.t,bh);j++)for(let i=at(Math.min(...xs)-pad,box.l,bw);i<=at(Math.max(...xs)+pad,box.l,bw);i++)hit[j*G+i]=1;}
   e.share=hit.reduce((n,v)=>n+v,0)/hit.length;e.runs=[];for(let j=0;j<G;j++)for(let i=0;i<G;i++)if(hit[j*G+i]){let n=1;while(i+n<G&&hit[j*G+i+n])n++;e.runs.push([i,j,n]);i+=n;}
   e.key=key;e.box=box;e.bodies=list.length;stats.shades=(stats.shades||0)+1;
  }
  const b=e.box,cw=e.canvas.width/S.cells,ch=e.canvas.height/S.cells,uw=(b.r-b.l)/S.cells,uh=(b.b-b.t)/S.cells;
  // Bords de maille calés sur les texels, lus sans débordement : aucune ligne claire entre deux mailles.
  if(e.share>.7)c.drawImage(e.canvas,b.l*unit,b.t*unit,(b.r-b.l)*unit,(b.b-b.t)*unit);
  else for(const [i,j,n]of e.runs){const x=b.l+i*uw,y=b.t+j*uh;if(x>view.r||x+n*uw<view.l||y>view.b||y+uh<view.t)continue;c.drawImage(e.canvas,i*cw,j*ch,n*cw,ch,x*unit,y*unit,n*uw*unit,uh*unit);}
  return e.bodies;
 }
 // Ombre d'un corps mobile, dans son repère déjà tourné de `angle`. `z` : hauteur en unités du dessin.
 function drop(c,w,h,angle,z){
  const sun=active?.key==='nuit'?null:active?.l;if(!enabled()||!active)return false;const reach=sun?Math.min(2.2,1/Math.max(.3,sun[2])):0,x=sun?-sun[0]*reach*z:0,y=sun?-sun[1]*reach*z:0,q=[x*Math.cos(angle)+y*Math.sin(angle),-x*Math.sin(angle)+y*Math.cos(angle)],body={x:0,y:0,w,h,a:0,z:1};
  c.fillStyle='rgba(8,11,15,.1)';for(let k=0;k<3;k++){c.beginPath();trace(c,caster(body,q,k,3));c.fill();}
  const m=soleImage();if(m)c.drawImage(m,-w*.64,-h*.78,w*1.28,h*1.56);
  return true;
 }
 // Assise d'un acteur : une tache sombre aux bords fondus, dessinée une fois, qui le détache de l'herbe et du bitume.
 let sole=null;
 function soleImage(){
  if(!sole){sole=canvas(64,64);const g=sole?.getContext?.('2d'),f=g?.createRadialGradient?.(32,32,0,32,32,32);if(!f){sole=null;return null;}
   for(const [at,a]of [[0,1],[.45,.72],[.75,.22],[1,0]])f.addColorStop(at,`rgba(6,8,10,${(a*R.shade.foot).toFixed(3)})`);g.fillStyle=f;g.fillRect(0,0,64,64);}
  return sole;
 }
 function foot(c,size){
  if(!enabled())return false;
  if(!soleImage())return false;
  c.drawImage(sole,-size*.42,-size*.34,size*.84,size*.76);return true;
 }
 const shadeBytes=()=>{let n=0;for(const e of shades.values())n+=e.canvas.width*e.canvas.height*4;return n;};
 const diagnostics=()=>{let r=0;for(const map of reliefs.values())r+=map.size;const bytes=reliefBytes+[...plates.values()].reduce((n,{e})=>n+(e?e.canvas.width*e.canvas.height*4:0),0);
  return{...stats,pending:pending(),light:active?.key||null,tiles:tiles.size,reliefs:r,sheets:sheets.size,
   mebibytes:+((tiles.size*N*N*4+bytes+shadeBytes()+sheets.size*N*N*5+fields.size*N*N*16+lit.size*N*N*1.25)/1048576+keptBytes/1048576).toFixed(1)};};
 // Change quand une carte nouvelle ou une autre lumière rend périmée une copie déjà peinte ailleurs.
 // --- Courbe filmique ------------------------------------------------------------------------------------
 // Une seule courbe pour toute l'image : pied court (la nuit reste noire), demi-tons soutenus, hautes lumières arrondies.
 const film=x=>(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
 function tone(x){const T=R.tone;return clamp(mix(x,film(x*T.exposure)/film(T.exposure),T.mix),0,1);}
 const curve=()=>Array.from({length:R.tone.steps},(_,i)=>+tone(i/(R.tone.steps-1)).toFixed(4));
 // --- Relevé ---------------------------------------------------------------------------------------------
 // Avec un nom, chaque copie change à son tour : une par image, jamais tout un quartier d'un coup.
 const seen=new Map();
 function revision(id){
  if(!enabled())return'';const now=(active?.key||'')+':'+cover;if(id===undefined)return now;const was=seen.get(id);if(was===now)return now;
  if(was!==undefined&&renewLeft<=0){stats.plain++;return was;}if(was!==undefined)renewLeft--;if(seen.size>600)seen.clear();seen.set(id,now);return now;
 }
 function reset(){tiles.clear();wanted.clear();reliefs.clear();reliefBytes=0;seen.clear();plates.clear();shades.clear();kept.clear();keptBytes=0;work=null;relit=null;}
 return Object.freeze({NAMES,GROUND,LANES,hash,lightOf,shadeOf,field,illuminate,reliefPixels,enabled,pump,pending,ground,covers,over,wash,relief,dress,outside,eager,road,base,cached,plate,facade,pane,crate,crops,yard,inner,rooms,shade,drop,foot,hull,caster,revision,tone,curve,diagnostics,reset,lit:()=>active,rules:R});
});
