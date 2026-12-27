// Instanciation matérielle et gerbes de la vue FPS avancée (docs/ATMOSPHERE_219.md) : bibliothèque de `src/lumen-fps219.js`.
//
//  1. foule : la silhouette lointaine d'un infecté et la marée d'horizon sont un seul cube, tracé autant de fois que de volumes ;
//  2. herbe : une touffe de brins, tracée partout où le sol visible est de l'herbe, autour de l'œil ;
//  3. gerbes : éclats des tirs réels, gouttes de pluie qui rejaillissent, embruns du rivage, braises des vrais feux.
//
// Présentation seule, WebGL 1 natif et `ANGLE_instanced_arrays`. Rien n'est écrit dans la partie et aucun nombre n'est tiré : la
// place d'un brin ou d'une goutte vient d'une fonction pure du lieu et du temps de la partie. Sans l'extension, la foule repasse
// par le maillage ordinaire, l'herbe et les gerbes ne sont pas tracées.
(function(root,factory){
 const api=factory(root);
 root.DeadwallInstancedFPS219=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,function(root){
 'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),A=root.DeadwallAtmosphere219||(typeof require==='function'?require('./atmosphere219.js'):null),Matter=root.DeadwallMatterFPS219||(typeof require==='function'?require('./matter-fps219.js'):null);
 const R=C.MatterFps219Rules.instanced,TILE=C.TILE,TAU=Math.PI*2,clamp=(v,a,b)=>v<a?a:v>b?b:v,hash=(a,b,c)=>A.hash(a,b,c);
 const SOIL=Object.freeze({none:0,grass:1,water:2});

 // --- Foule : cube unité et ses exemplaires (place, taille, teinte) --------------------------------------------
 const BOX=9;
 class Crowd{
  constructor(){this.data=new Float32Array(BOX*256);this.count=0;}
  reset(){this.count=0;}
  add(box,tint){const i=this.count*BOX;if(i+BOX>this.data.length){const next=new Float32Array(this.data.length*2);next.set(this.data);this.data=next;}
   const d=this.data;d[i]=box.x;d[i+1]=box.y;d[i+2]=box.z;d[i+3]=box.w;d[i+4]=box.h;d[i+5]=box.d;d[i+6]=tint[0];d[i+7]=tint[1];d[i+8]=tint[2];this.count++;}
  // Mêmes deux volumes que `farActor` du peintre.
  actor(x,y,H,r,floor=0){this.add({x:x-r*.6,y:y-r*.6,z:floor,w:r*1.2,h:r*1.2,d:H*.82},BODY);this.add({x:x-r*.42,y:y-r*.42,z:floor+H*.82,w:r*.84,h:r*.84,d:H*.18},HEAD);}
 }
 const BODY=[.33,.36,.28],HEAD=[.60,.56,.43];

 // --- Herbe ----------------------------------------------------------------------------------------------------
 // Une touffe : pied, demi-largeur et chute de chaque brin, puis hauteur relative du point. Neuf sommets par brin.
 const TUFT=7;
 function tuft(){
  const out=[];for(let b=0;b<R.grass.blades;b++){
   const a=hash(b,1,2191)*TAU,far=Math.sqrt(hash(b,2,2191))*R.grass.spread,x=Math.cos(a)*far,y=Math.sin(a)*far,turn=hash(b,3,2191)*TAU,w=R.grass.width*(.7+.6*hash(b,4,2191)),lean=.25+.55*hash(b,5,2191),tall=.62+.38*hash(b,6,2191);
   const p=(side,t)=>out.push(x,y,Math.cos(turn)*w*side*(1-t*.55),Math.sin(turn)*w*side*(1-t*.55),-Math.sin(turn)*lean,Math.cos(turn)*lean,t*tall),mid=.55;
   p(-1,0);p(1,0);p(1,mid);p(-1,0);p(1,mid);p(-1,mid);p(-1,mid);p(1,mid);out.push(x,y,0,0,-Math.sin(turn)*lean,Math.cos(turn)*lean,tall);}
  return new Float32Array(out);
 }
 // Teinte d'un brin : même calcul que la matière « herbe » du nuanceur, au même endroit, pour que le brin sorte de son sol.
 function sod(rgb,x,y){
  const N=C.MatterFps219Rules.detail.size,d=Matter.detail(),at=(u,v)=>d[(((Math.floor(v*N)%N)+N)%N*N+((Math.floor(u*N)%N)+N)%N)*4+2]/255,wx=x*.8-y*.6,wy=x*.6+y*.8,a=at(wx*.071+.19,wy*.071+.19),b=at(x*.47,y*.47);
  const step=(p,q,v)=>{const t=clamp((v-p)/(q-p),0,1);return t*t*(3-2*t);},bare=step(.66,.76,b*.5+a*.5)*.8,dry=step(.40,.72,a*.7+b*.3)*.75,L=rgb[0]*.3+rgb[1]*.5+rgb[2]*.2,k=(.042/Math.max(L,.004))**.62*(.8+.62*b);
  return{bare,rgb:[rgb[0]*k*(.86+(1.75-.86)*dry),rgb[1]*k*(1.04+(1.32-1.04)*dry),rgb[2]*k*(.66+(.72-.66)*dry)]};
 }
 // Touffes rangées par carrés de huit mètres : { x, y, z, radius, first, count }. Une par point tiré du lieu : revenir donne la même.
 const SOD=8,PLOT=8,same=(a,b)=>{for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;return true;};
 // Le champ est refait dès qu'un ouvrage change ; l'herbe ne l'est que si son propre sol a changé.
 const unmoved=(a,b)=>a===b||Boolean(a)&&a.origin[0]===b.origin[0]&&a.origin[1]===b.origin[1]&&same(a.soil,b.soil)&&same(a.top,b.top);
 function meadow(info,view,reach,density,shift=[0,0]){
  const N=Math.sqrt(info.soil.length),lots=new Map(),r=reach+4;let total=0;
  const x0=Math.max(0,Math.floor(view.x-r-info.origin[0])),x1=Math.min(N,Math.ceil(view.x+r-info.origin[0])),y0=Math.max(0,Math.floor(view.y-r-info.origin[1])),y1=Math.min(N,Math.ceil(view.y+r-info.origin[1]));
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=y*N+x;if(info.soil[i]!==SOIL.grass)continue;const X=x+info.origin[0],Y=y+info.origin[1];if(Math.hypot(X+.5-view.x,Y+.5-view.y)>r)continue;const U=X+shift[0],W=Y+shift[1];
   const base=[0,1,2].map(k=>(info.data[i*4+k]/255)**2);
   for(let k=0;k<density;k++){const px=X+hash(U,W,2200+k*7),py=Y+hash(U,W,2201+k*7),s=sod(base,px+shift[0],py+shift[1]);if(s.bare>.3)continue;
    const key=Math.floor(X/PLOT)+','+Math.floor(Y/PLOT);let lot=lots.get(key);if(!lot)lots.set(key,lot={x:(Math.floor(X/PLOT)+.5)*PLOT,y:(Math.floor(Y/PLOT)+.5)*PLOT,low:1e9,high:-1e9,list:[]});
    const z=info.top[i],h=R.grass.height[0]+(R.grass.height[1]-R.grass.height[0])*hash(U,W,2202+k*7)**1.6;lot.low=Math.min(lot.low,z);lot.high=Math.max(lot.high,z+h);
    lot.list.push(px,py,z-.02,h,...s.rgb,hash(U,W,2203+k*7));total++;}}
  const data=new Float32Array(total*SOD),plots=[];let first=0;
  for(const lot of lots.values()){data.set(lot.list,first*SOD);const count=lot.list.length/SOD;plots.push({x:lot.x,y:lot.y,z:(lot.low+lot.high)/2,radius:Math.hypot(PLOT*.75,PLOT*.75,(lot.high-lot.low)/2)+.4,first,count});first+=count;}
  return{data,plots,count:total};
 }

 // --- Gerbes ---------------------------------------------------------------------------------------------------
 // Un grain : centre et rayon, demi-traînée et nature (0 matière, 1 eau, 2 lumière propre), couleur et opacité.
 const GRAIN=12,KIND=Object.freeze({matter:0,water:1,light:2});
 class Grains{
  constructor(){this.data=new Float32Array(GRAIN*128);this.count=0;this.max=0;}
  reset(max){this.count=0;this.max=max;}
  add(x,y,z,r,vx,vy,vz,kind,rgb,alpha){if(this.count>=this.max||!(alpha>.01))return;const i=this.count*GRAIN;if(i+GRAIN>this.data.length){const next=new Float32Array(this.data.length*2);next.set(this.data);this.data=next;}
   const d=this.data;d[i]=x;d[i+1]=y;d[i+2]=z;d[i+3]=r;d[i+4]=vx;d[i+5]=vy;d[i+6]=vz;d[i+7]=kind;d[i+8]=rgb[0];d[i+9]=rgb[1];d[i+10]=rgb[2];d[i+11]=alpha;this.count++;}
 }
 // Ce qu'un tir réel a touché, d'après le seul point d'arrivée : un infecté, le sol, ou un ouvrage.
 function struck(g,to,up=0,floorAt=()=>0,giants=[]){
  // Les hauteurs simulées partent du sol local. Un grimpeur est plus haut que ses pieds : seule sa place à plat compte alors.
  for(const e of g.zombies||[]){const r=(e.radius||11)/TILE+.3;if((e.x/TILE-to.x)**2+(e.y/TILE-to.y)**2<r*r)return'flesh';}
  for(const e of giants)if((e.x/TILE-to.x)**2+(e.y/TILE-to.y)**2<(e.radius+.4)**2&&to.z<e.height+.4)return'flesh';
  return Math.abs(to.z+up-floorAt(to.x*TILE,to.y*TILE))<.35?'earth':'wall';
 }
 // Mémoire des tirs déjà vus : la simulation oublie un tir en un dixième de seconde, la gerbe retombe en une demi-seconde.
 // L'âge vient du temps de la partie : en pause, rien ne bouge ; un temps qui recule (chargement) vide la liste.
 class Bursts{
  constructor(){this.seen=new WeakSet();this.list=[];}
  see(impacts,time){
   this.list=this.list.filter(b=>time>=b.at&&time-b.at<R.spray.longest);
   for(const p of impacts||[]){if(!p.key||this.seen.has(p.key))continue;this.seen.add(p.key);this.list.push({...p,key:null,at:time,seed:Math.floor(Math.abs(p.x*731+p.y*377+p.z*1190))%65536});if(this.list.length>R.spray.bursts)this.list.shift();}
  }
  paint(out,time,view){
   for(const b of this.list){const S=R.spray[b.kind],s=time-b.at;if(!S||s>S.life||Math.hypot(b.x-view.x,b.y-view.y)>R.spray.reach)continue;
    for(let i=0;i<S.count;i++){
     const h=k=>hash(b.seed,i,2300+k),life=S.life*(.45+.55*h(0));if(s>life)continue;const a=h(1)*TAU,q=Math.sqrt(h(2))*S.spread,speed=S.speed[0]+(S.speed[1]-S.speed[0])*h(3),glow=S.sparks&&i<S.sparks;
     // Les éclats repartent vers le tireur et vers le haut ; l'air les freine, la pesanteur les reprend.
     let vx=-b.dx*S.back+Math.cos(a)*q,vy=-b.dy*S.back+Math.sin(a)*q,vz=S.lift+(h(4)-.3)*S.spread;const n=Math.hypot(vx,vy,vz)||1,drag=(1-Math.exp(-S.drag*s))/S.drag,slow=Math.exp(-S.drag*s);vx*=speed/n;vy*=speed/n;vz*=speed/n;
     const z=b.z+vz*drag-4.9*s*s,k=1-s/life;if(z<b.floor)continue;const trail=glow?.030:.012,fall=vz*slow-9.8*s,tone=glow?R.spray.spark:S.tint.map(v=>v*(.7+.6*h(5)));
     out.add(b.x+vx*drag,b.y+vy*drag,z,(glow?.012:S.size*(.5+h(6))),vx*slow*trail,vy*slow*trail,fall*trail,glow?KIND.light:KIND.matter,tone,glow?k:Math.min(1,k*2.5)*.95);}
    // Le nuage fin que soulève l'impact.
    if(S.puff){const k=s/S.life;out.add(b.x-b.dx*.1,b.y-b.dy*.1,b.z+.12+s*.5,S.puff*(.35+1.1*Math.sqrt(k)),0,0,0,KIND.matter,S.tint.map(v=>v*1.5),S.haze*(1-k)*(1-k));}}
  }
 }
 const cellAt=(info,x,y)=>{const N=Math.sqrt(info.soil.length),i=Math.floor(x-info.origin[0]),j=Math.floor(y-info.origin[1]);return i<0||j<0||i>=N||j>=N?-1:j*N+i;};
 // Pluie : chaque goutte qui frappe rejaillit en couronne, sur ce qui reçoit la pluie (sol, toit, eau).
 function rain(out,info,view,a,time,share,yaw=0){
  const S=R.spray.rain,n=Math.round(S.count*share*a.rain),fx=Math.cos(yaw),fy=Math.sin(yaw),cx=Math.round(view.x/8)*8,cy=Math.round(view.y/8)*8;
  for(let i=0;i<n;i++){const t=time/S.life+hash(i,1,2400),slot=Math.floor(t)%4096,s=(t-Math.floor(t))*S.life,r=S.near+(S.far-S.near)*Math.sqrt(hash(i,slot,2401)),b=hash(i,slot,2402)*TAU,x=cx+Math.cos(b)*r,y=cy+Math.sin(b)*r,c=(x-view.x)*fx+(y-view.y)*fy>.5?cellAt(info,x,y):-1;if(c<0||!(info.top[c]>-1e5)||info.top[c]>view.z-.6)continue;
   for(let k=0;k<3;k++){const q=b+k*2.1+hash(i,k,2403),up=S.up*(.6+.7*hash(i,k,2404)),z=info.top[c]+up*s-4.9*s*s;if(z<info.top[c])continue;const w=S.side*(.5+hash(i,k,2405));out.add(x+Math.cos(q)*w*s,y+Math.sin(q)*w*s,z+.015,S.size,Math.cos(q)*w*.012,Math.sin(q)*w*.012,(up-9.8*s)*.012,KIND.water,S.tint,.8*(1-s/S.life));}}
 }
 // Embruns : au bord des seules eaux assez formées (mer, lac par grand vent), au rythme des vagues qui arrivent.
 function shoreline(info,terrain,shore,view){
  if(!terrain||!shore)return[];const N=Math.sqrt(info.soil.length),n=terrain.tiles,out=[];
  for(let y=1;y<N-1;y++)for(let x=1;x<N-1;x++){const i=y*N+x;if(info.soil[i]!==SOIL.water)continue;const dx=(info.soil[i+1]===SOIL.water)-(info.soil[i-1]===SOIL.water),dy=(info.soil[i+N]===SOIL.water)-(info.soil[i-N]===SOIL.water);if(!dx&&!dy)continue;
   const X=x+info.origin[0],Y=y+info.origin[1];if(X<2||Y<2||X>=n-2||Y>=n-2)continue;const swell=shore[(Y*n*2+n+X)*4+2]/255,d=Math.hypot(X+.5-view.x,Y+.5-view.y);if(swell<R.spray.surf.swell||d>R.spray.reach)continue;const l=Math.hypot(dx,dy);out.push({x:X+.5,y:Y+.5,z:info.top[i],nx:-dx/l,ny:-dy/l,swell,d,id:X*4099+Y});}
  return out.sort((a,b)=>a.d-b.d||a.id-b.id).slice(0,R.spray.surf.cells);
 }
 function surf(out,edges,a,time,share){
  const S=R.spray.surf,wind=clamp(Math.abs(a.wind)/S.gale,0,1),dir=a.wind<0?-1:1;
  for(const e of edges){const force=e.swell*(.3+.7*wind);if(force<S.floor)continue;
   // La vague frappe la rive par trains : des voisins de quelques mètres éclatent ensemble.
   const t=time/S.period+hash(Math.floor(e.x/5),Math.floor(e.y/5),2500)+hash(e.id,0,2501)*.12,slot=Math.floor(t)%4096,s=(t-Math.floor(t))*S.period;if(s>S.life||hash(e.id,slot,2502)>.25+.75*force)continue;
   const k=s/S.life,n=Math.max(1,Math.round(S.drops*share));for(let i=0;i<n;i++){const h=j=>hash(e.id+slot*13,i,2510+j),up=S.up*force*(.45+.7*h(0)),side=(h(1)-.5)*1.4,z=e.z+.05+up*s-4.9*s*s*(i?1:.7);if(z<e.z)continue;const vx=e.nx*S.push*force*h(2)-e.ny*side+dir*wind*S.carry*s,vy=e.ny*S.push*force*h(2)+e.nx*side+dir*wind*S.carry*s*.28;
    // Une brume pour l'ensemble, puis les gouttes.
    if(i===0)out.add(e.x+vx*s,e.y+vy*s,z+.1,.30+1.3*k*force,0,0,0,KIND.water,S.tint,Math.min(.8,1.2*force)*(1-k));else out.add(e.x+vx*s,e.y+vy*s,z,.018+.034*h(3),vx*.02,vy*.02,(up-9.8*s)*.02,KIND.water,S.tint,.85*(1-k));}}
 }
 // Braises : autour des volumes de fumée encore rougeoyants, donc des seuls vrais feux.
 function embers(out,puffs,time,share){
  const S=R.spray.ember;for(const p of puffs||[]){if(!(p.glow>S.glow))continue;const id=Math.floor(p.seed*65535);for(let i=0;i<Math.round(S.count*share);i++){const h=k=>hash(id,i,2600+k),a=h(0)*TAU+time*(1.2+2*h(1)),r=p.r*(.25+.7*h(2)),z=p.z+(h(3)-.35)*p.r*1.6;if(z<p.floor)continue;const blink=.55+.45*Math.sin(time*(9+8*h(4))+h(5)*TAU);out.add(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r,z,.010+.012*h(6),-Math.sin(a)*.02,Math.cos(a)*.02,.035,KIND.light,R.spray.ember.tint,p.glow*blink);}}
 }

 // --- Nuanceurs (les morceaux partagés viennent de `lumen-fps219.js`) ----------------------------------------------
 const f=v=>{const s=String(v);return/[.e]/.test(s)?s:s+'.';},PLACE='gl_Position=vec4(dot(v,right)*1.3/aspect,dot(v,up)*1.3,z*1.000005-.200001,z);';
 const CAMERA='float y=angles.x,p=angles.y;vec3 right=vec3(-sin(y),cos(y),0.),forward=vec3(cos(y)*cos(p),sin(y)*cos(p),sin(p)),up=cross(right,forward)*-1.;';
 const AIR='float low=exp(-max(world.z-zBox.x,0.)*.02),h=1.-exp(-dist*fog*(.55+.45*low));vec3 far=domeRaw(vec3(view.xy,.09),4.5).rgb+flash*vec3(.5,.55,.7);far/=1.+max(dot(far,vec3(.3,.5,.2))*exposure-.55,0.)*1.2;';
 // Chaque touffe se couche au vent, et rentre dans le sol à sa propre distance : la prairie s'éclaircit sans qu'une lisière se voie.
 const GRASS_VS=`attribute vec3 position;attribute vec4 lay;attribute vec4 place,dye;uniform vec3 eye;uniform vec2 angles,gust;uniform float aspect,reach,time,white;varying vec3 world,tint,leafN;varying float rise;
 void main(){${CAMERA}float d=length(place.xyz-eye),end=reach*(.42+.58*dye.a),keep=1.-smoothstep(end*.82,end,d),t=lay.w,h=place.w*keep*(1.-smoothstep(.15,.7,white)),a=dye.a*61.7,c=cos(a),s=sin(a);
  vec2 root=position.xy,side=vec2(position.z,lay.x)*(1.+d*.07),fall=lay.yz*h*t*t;root+=side+fall;root=vec2(root.x*c-root.y*s,root.x*s+root.y*c);
  float beat=sin(time*1.7-dot(place.xy,gust)*.55+dye.a*2.)*.5+.5,shiver=sin(time*7.3+dye.a*40.)*.12;root+=gust*(.25+.75*beat+shiver)*t*t*h*.9;
  world=vec3(place.xy+root,place.z+h*t*(1.-.18*t*length(gust)));vec2 across=normalize(vec2(-side.y,side.x)+1e-5);leafN=vec3(across.x*c-across.y*s,across.x*s+across.y*c,0.);rise=t;tint=dye.rgb;
  vec3 v=world-eye;float z=dot(v,forward);${PLACE}if(keep<=.01)gl_Position=vec4(0.,0.,2.,1.);}`;
 const GRASS=L=>L.HEAD+L.DOME+L.FIELD+L.LAMPS+L.SHADE+L.TONE+`varying vec3 world,tint,leafN;varying float rise;uniform vec3 eye;uniform float fog,exposure,flash,wet,white,gloom;
 void main(){vec3 e=world-eye;float dist=length(e);vec3 view=e/max(dist,.001),side=normalize(leafN);if(dot(side,view)>0.)side=-side;vec3 n=normalize(vec3(side.xy*.45,1.));
  float frost=smoothstep(.1,.6,rise)*white;vec3 al=mix(tint*mix(.75,1.9,rise)*mix(vec3(1.),vec3(1.22,1.06,.80),rise*rise)*mix(1.,.62,wet),vec3(.58,.63,.70),frost*.85);
  vec4 gi=irradiance(world+vec3(0.,0.,.7));float occ=mix(.42,1.,clamp(gi.a*1.15,0.,1.))*mix(.62,1.,rise),sun=sunlight(world,vec3(0.,0.,1.))*cloudShade(world.xy);
  // Lumière reçue de face, puis lumière qui traverse le brin quand on regarde vers le soleil.
  float through=${f(R.grass.through)}*rise*(.35+.65*pow(max(dot(view,lightDir),0.),3.))*max(-dot(side,lightDir)*.5+.5,0.);
  vec3 c=al*(direct*sun*(max(dot(n,lightDir),0.)*mix(.55,1.,rise)+through*vec3(1.1,1.08,.5))+lamps(world,n,.45)*mix(.4,1.,rise)+flash*vec3(1.4,1.6,2.)*.8),fill=al*gi.rgb*occ*2.3*(1.+.9*gloom);
  ${AIR}c+=fill;float share=dot(fill,vec3(.3,.5,.2))/max(dot(c,vec3(.3,.5,.2)),1e-4);c=mix(c,far,clamp(h,0.,.94));gl_FragColor=vec4(tone(c*exposure),share*.35*(1.-h));}`;
 const SPRAY_VS=`attribute vec2 corner;attribute vec4 place,way,dye;uniform vec3 eye;uniform vec2 angles;uniform float aspect,tall;varying vec3 world;varying vec4 tint;varying vec2 q;varying float kind,ratio;
 void main(){${CAMERA}vec3 f=place.xyz-eye;float far=length(f);f/=max(far,.01);vec3 a=way.xyz-f*dot(way.xyz,f);float l=length(a);vec3 u=l>1e-4?a/l:right,w=normalize(cross(f,u));
  // Jamais moins d'un pixel : plus loin, le grain garde sa taille à l'écran et perd de l'opacité.
  float least=.8*far/(tall*.65),r=max(place.w,least);tint=vec4(dye.rgb,dye.a*min(1.,place.w/r*1.4));kind=way.w;ratio=r/(r+l);q=corner;world=place.xyz+u*corner.x*(r+l)+w*corner.y*r;vec3 v=world-eye;float z=dot(v,forward);${PLACE}}`;
 const SPRAY=L=>L.HEAD+L.DOME+L.FIELD+L.LAMPS+L.TONE+`#define GLOW ${f(C.SiegeView219Rules.fps.glow)}\nvarying vec3 world;varying vec4 tint;varying vec2 q;varying float kind,ratio;uniform vec3 eye;uniform float fog,exposure,flash;
 void main(){vec2 k=vec2(max(abs(q.x)-(1.-ratio),0.)/ratio,q.y);float r2=dot(k,k);if(r2>=1.)discard;float a=tint.a*(1.-r2);vec3 e=world-eye;float dist=length(e);vec3 view=e/max(dist,.001);a*=smoothstep(.35,1.2,dist);if(a<.004)discard;
  ${AIR}vec3 c;if(kind>1.5){c=tint.rgb*GLOW*1.6/max(exposure,.05);c=mix(c,far,clamp(h,0.,.94));gl_FragColor=vec4(tone(c*exposure)*a,0.);return;}
  // L'eau en gouttes renvoie surtout la lumière vers l'avant ; la terre et la poudre la diffusent partout.
  vec4 gi=irradiance(world);float mu=max(dot(view,lightDir),0.),lit=kind>.5?.35+2.6*pow(mu,6.):.62;c=tint.rgb*(direct*fieldSun(world)*cloudShade(world.xy)*lit+gi.rgb*2.1+lamps(world,-view,.7)+flash*vec3(1.4,1.6,2.));
  c=mix(c,far,clamp(h,0.,.94));gl_FragColor=vec4(tone(c*exposure)*a,a);}`;

 // Accès matériel, ou `null`. L'extension annoncée sans ses fonctions compte comme absente.
 function open(gl){
  const x=gl.getExtension?.('ANGLE_instanced_arrays');if(typeof x?.drawArraysInstancedANGLE!=='function'||typeof x.vertexAttribDivisorANGLE!=='function')return null;
  // `fields` : [nom, taille] à la suite dans le tampon. Tout est rendu après le tracé : un diviseur oublié bloquerait les suivants.
  return function draw(attr,buffer,fields,vertices,first,count){
   if(!count)return;const size=fields.reduce((n,e)=>n+e[1],0)*4,used=[];let at=first*size;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
   for(const [name,n]of fields){const i=attr(name);if(i>=0){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,size,at);x.vertexAttribDivisorANGLE(i,1);used.push(i);}at+=n*4;}
   x.drawArraysInstancedANGLE(gl.TRIANGLES,0,vertices,count);for(const i of used){x.vertexAttribDivisorANGLE(i,0);gl.disableVertexAttribArray(i);}
  };
 }
 return Object.freeze({open,Crowd,Grains,Bursts,SOIL,KIND,tuft,sod,meadow,unmoved,struck,rain,shoreline,surf,embers,GRASS_VS,GRASS,SPRAY_VS,SPRAY,
  FIELDS:Object.freeze({box:[['place',3],['scale',3],['dye',3]],sod:[['place',4],['dye',4]],grain:[['place',4],['way',4],['dye',4]]}),BOX,SOD,GRAIN,TUFT,rules:R});
});
