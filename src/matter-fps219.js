// Matières et corps de la vue FPS avancée (docs/ATMOSPHERE_219.md) : bibliothèque de `src/lumen-fps219.js`.
//
// Présentation seule. Les volumes viennent du peintre (`vertical-citadel175-render.js`) et du plan (`plan-fps219.js`) ; ce module
// leur donne une matière (brique, bois, tôle, tuile, béton, terre…), des normales, et des silhouettes à l'intérieur des mêmes
// emprises. Il ne lit que ce qui est déjà peint, n'écrit rien dans la partie et ne tire aucun nombre. La vue d'origine
// (« Économie ») n'emploie rien d'ici.
//
// Chaque sommet porte quatre octets : normale (x, y, z) et matière. Un numéro négatif désigne une surface courbe.
(function(root,factory){
 const api=factory(root);
 root.DeadwallMatterFPS219=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,function(root){
 'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.MatterFps219Rules,TILE=C.TILE,STEP=5;
 const f=v=>{const s=String(v);return/[.e]/.test(s)?s:s+'.';},clamp=(v,a,b)=>v<a?a:v>b?b:v;
 const M=Object.freeze(Object.fromEntries(Object.entries(R.matters).map(([k,v])=>[k,v.id])));
 // Une teinte marquée de sa matière ; les mélanges et nuances de `plan-fps219.js` gardent la marque.
 const mark=(tint,m)=>{const t=[tint[0],tint[1],tint[2]];t.m=m;return t;};
 const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
 const roll=(id,k)=>{let h=Math.imul((Number(id)|0)+1,0x9E3779B1)^Math.imul(k+1,0x85EBCA6B);h=Math.imul(h^h>>>15,0x2C1B3C6D);return((h^h>>>13)>>>0)/4294967296;};
 // Matière d'une boîte sans marque, d'après sa teinte et sa forme.
 function guess(tint,box=null){
  if(tint.m)return tint.m;const [r,g,b]=tint,lum=r*.3+g*.5+b*.2,flat=box&&box.d<.4&&Math.min(box.w,box.h)>.7;
  if(r>1)return M.plain;
  if(g>r*1.06&&g>b*1.14)return flat||lum<.24?M.grass:M.plaster;
  if(r>b*1.42)return flat?M.earth:M.wood;
  if(flat)return lum<.40?M.asphalt:M.concrete;
  return box&&Math.min(box.w,box.h,box.d)<.3?M.steel:lum<.36?M.steel:M.concrete;
 }

 // --- Relief : bruit fractal sans couture. Pentes en R et V, hauteur en B, grain fin en A ; ses niveaux réduits s'aplatissent. ---
 let bytes=null;
 function detail(){
  if(bytes)return bytes;const {size:N,cells,octaves}=R.detail,h=new Float32Array(N*N);let total=0;
  for(let o=0,n=cells,a=1;o<octaves&&n<=N;o++,n*=2,a*=.55){total+=a;const at=(x,y)=>roll((x%n)+(y%n)*n,219+o);
   for(let y=0;y<N;y++){const v=y*n/N,j=Math.floor(v),t=v-j,s=t*t*(3-2*t);for(let x=0;x<N;x++){const u=x*n/N,i=Math.floor(u),q=u-i,w=q*q*(3-2*q),p=at(i,j),r=at(i+1,j);h[y*N+x]+=a*(p+(r-p)*w+(at(i,j+1)+(at(i+1,j+1)-at(i,j+1))*w-p-(r-p)*w)*s);}}}
  let min=1e9,max=-1e9;for(const v of h){min=Math.min(min,v);max=Math.max(max,v);}
  bytes=new Uint8Array(N*N*4);const at=(x,y)=>(h[((y+N)%N)*N+(x+N)%N]-min)/(max-min);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,k=(a,b)=>Math.round(clamp(128+(a-b)*N/16*127,0,255));bytes[i]=k(at(x+1,y),at(x-1,y));bytes[i+1]=k(at(x,y+1),at(x,y-1));bytes[i+2]=Math.round(at(x,y)*255);bytes[i+3]=Math.floor(roll(i,71)*256);}
  return bytes;
 }

 // --- Nuanceur ------------------------------------------------------------------------------------------
 // `uv` est en mètres dans le plan de la face ; `px` est la taille d'un pixel, en mètres : tout motif plus fin s'efface en sa
 // moyenne, donc rien ne scintille au loin.
 const table=(key,fallback)=>Object.values(R.matters).filter(m=>m[key]!==fallback).map(m=>`if(k==${m.id})return ${f(m[key])};`).join('')+`return ${f(fallback)};`;
 const GLSL=`uniform sampler2D matter;
 float roughOf(int k){${table('rough',.9)}} float metalOf(int k){${table('metal',0)}} float bumpOf(int k){${table('bump',.5)}} float thinOf(int k){${table('thin',0)}}
 vec3 mAlb;vec2 mSlope;float mRough,mMetal,mCave,mThin;
 float cell(vec2 c){return texture2D(noise,(c+.5)/256.,-100.).r;}
 float joint(float x,float w,float p){float d=abs(fract(x+.5)-.5);return mix(clamp((w-d)/max(p,1e-4)+.5,0.,1.),min(1.,2.*w),smoothstep(.35,1.,p));}
 float lip(float x,float w,float p){float s=fract(x+.5)-.5;return sign(s)*smoothstep(w*2.6,w,abs(s))*(1.-smoothstep(.12,.45,p));}
 float grey(vec3 c){return dot(c,vec3(.3,.5,.2));}
 void bricks(vec2 uv,float px,vec4 b){vec2 q=vec2(uv.x/.235,uv.y/.082),e=px/vec2(.235,.082);float r=floor(q.y);q.x+=.5*mod(r,2.);float j=max(joint(q.x,.026,e.x),joint(q.y,.085,e.y)),h=mix(cell(vec2(floor(q.x),r)),.5,smoothstep(.25,.9,e.y));
  mAlb*=vec3(1.16,.92,.80)*mix(.66,1.26,h)*(.82+.36*b.b);mAlb=mix(mAlb,vec3(grey(mAlb))*1.25+.015,j*.62);mSlope=vec2(lip(q.x,.03,e.x),lip(q.y,.09,e.y))*.62+(b.rg-.5)*.5;mCave=1.-j*.5;}
 void matterOf(int k,vec2 uv,float px,vec3 p,float up,float ground,vec3 own,vec3 faceN,bool rich){
  // Trois échelles du même relief, tournées pour que sa période ne se voie pas.
  vec2 w=vec2(uv.x*.8-uv.y*.6,uv.x*.6+uv.y*.8);vec4 a=texture2D(matter,w*.071+.19),b=texture2D(matter,uv*.47),c=texture2D(matter,w*2.3);
  mSlope=(b.rg-.5)*.5+(c.rg-.5)*.7;mCave=1.;mRough=roughOf(k);mMetal=metalOf(k);mThin=thinOf(k);float stain=a.b*.6+b.b*.4,L=grey(mAlb);
  // Coulures sur ce qui est dressé, salissure au pied des murs.
  float drip=up<.6?texture2D(matter,vec2(uv.x*.55,uv.y*.035)).b:.4;
  if(k==${M.brick}){bricks(uv,px,b);mAlb*=.80+.42*a.b;}
  else if(k==${M.plaster}){mSlope=(b.rg-.5)*.16+(c.rg-.5)*.34;float chip=smoothstep(.655,.685,a.b*.55+b.b*.45);vec2 s=mSlope;vec3 plain=mAlb*(.80+.42*stain);if(chip>.01&&px<.2){bricks(uv,px,b);plain=mix(plain,mAlb*1.05,chip);s=mix(s,mSlope,chip);}mAlb=plain;mSlope=s;
   float crack=smoothstep(.022,.004,abs(b.b-.5+(c.b-.5)*.05))*smoothstep(.5,.62,a.b)*(1.-smoothstep(.01,.06,px));mAlb*=1.-.45*crack;mCave=1.-.4*crack;}
  else if(k==${M.wood}){float n=uv.x/.155,e=px/.155,j=joint(n,.035,e),h=mix(cell(vec2(floor(n),7.)),.5,smoothstep(.3,1.,e));vec4 g=texture2D(matter,vec2(uv.x*2.6,uv.y*.17+h*3.1));mAlb*=mix(.70,1.24,h)*(.70+.62*g.b);mAlb=mix(mAlb,mAlb*.25,j);mSlope=vec2(lip(n,.05,e)*.7+(g.r-.5)*1.5,(g.g-.5)*.12);mCave=1.-j*.7;
   mAlb=mix(mAlb,vec3(grey(mAlb))*vec3(1.05,1.02,.96),.35*a.b);}
  else if(k==${M.sheet}){float n=uv.x/.19,e=px/.19,q=1.-smoothstep(.18,.6,e);mSlope=vec2(cos(n*6.2832)*.85*q,0.)+(b.rg-.5)*.16;float lap=joint(uv.y/2.4,.006,px/2.4);mCave=(1.-.22*q*(.5-.5*sin(n*6.2832)))*(1.-.5*lap);
   float rust=smoothstep(.54,.70,b.b*.42+a.b*.30+drip*.34);mAlb=mix(mAlb*(.84+.3*stain),vec3(.105,.045,.020)*(.6+.9*c.b),rust*.86);mRough=mix(mRough,.93,rust);mMetal*=1.-rust;}
  else if(k==${M.tile}||k==${M.slate}){bool flat01=k==${M.slate};vec2 s=flat01?vec2(.24,.21):vec2(.225,.34);vec2 q=uv/s,e=px/s;float r=floor(q.y);if(flat01)q.x+=.5*mod(r,2.);float h=mix(cell(vec2(floor(q.x),r)+31.),.5,smoothstep(.25,.9,e.y)),v=fract(q.y),j=joint(q.y,.06,e.y),z=1.-smoothstep(.2,.6,max(e.x,e.y));
   mAlb*=mix(.68,1.26,h)*(.78+.42*b.b);float moss=smoothstep(.60,.74,a.b*.6+b.b*.4);mAlb=mix(mAlb,vec3(.055,.065,.028),moss*.5);
   if(flat01){mSlope=vec2(lip(q.x,.03,e.x)*.4,-.10*z)+(b.rg-.5)*.3;mCave=1.-max(j,joint(q.x,.03,e.x))*.62;}
   else{mSlope=vec2(cos(q.x*6.2832)*.95*z,-.22*z)+(b.rg-.5)*.3;mCave=(1.-j*.62)*(1.-.30*z*(.5-.5*sin(q.x*6.2832)));}mRough=mix(mRough,.95,moss);}
  else if(k==${M.concrete}){vec2 s=vec2(1.25,1.25),q=uv/s,e=px/s;float j=max(joint(q.x,.006,e.x),joint(q.y,.006,e.y)),pore=smoothstep(.80,.88,c.b)*(1.-smoothstep(.004,.03,px)),h=mix(cell(floor(q+.5)+77.),.5,smoothstep(.4,1.,e.x));mAlb*=(.82+.34*stain)*mix(.90,1.10,h)*(1.-.35*j)*(1.-.45*pore);
   mSlope=(b.rg-.5)*.10+(c.rg-.5)*.20;if(up<.6)mAlb*=mix(1.,.70,smoothstep(.52,.80,drip));mCave=1.-.35*j-.3*pore;}
  else if(k==${M.asphalt}){mAlb=mix(mAlb,vec3(L)*vec3(1.05,1.,.93),.7);float g=texture2D(matter,uv*5.3).a;mAlb*=(.80+.36*stain)*mix(1.,.70+.6*g,1.-smoothstep(.006,.05,px));float crack=smoothstep(.016,.003,abs(b.b-.52))*smoothstep(.46,.58,a.b)*(1.-smoothstep(.008,.035,px));mAlb*=1.-.22*crack;float worn=smoothstep(.60,.70,a.b);mAlb=mix(mAlb,mAlb*1.28+vec3(.012,.009,.004),worn);mCave=1.-.15*crack;}
  else if(k==${M.earth}){float peb=smoothstep(.70,.80,c.b)*(1.-smoothstep(.02,.10,px));mAlb*=(.66+.66*stain)*(1.-.25*(1.-c.b));mAlb=mix(mAlb,vec3(grey(mAlb))*1.5+.02,peb*.55);mSlope=(a.rg-.5)*.4+(b.rg-.5)*1.1+(c.rg-.5)*1.1;mCave=.72+.45*b.b;}
  else if(k==${M.grass}){
   // Le relief est posé par carreaux de teintes voisines : l'écart est resserré, le mélange d'herbe sèche, d'herbe grasse et de terre le remplace.
   mAlb*=pow(.042/max(L,.004),.62);float dry=smoothstep(.40,.72,a.b*.7+b.b*.3),bare=smoothstep(.66,.76,b.b*.5+a.b*.5)*.8;vec4 g=texture2D(matter,vec2(uv.x*5.2+uv.y*.7,uv.y*1.7-uv.x*.4));float near=1.-smoothstep(.012,.09,px);
   mAlb=mix(mAlb*vec3(.86,1.04,.66),mAlb*vec3(1.75,1.32,.72),dry*.75);mAlb=mix(mAlb,vec3(.072,.052,.032),bare);mAlb*=.66+.62*mix(b.b,g.b,near*.7);mSlope=(a.rg-.5)*.4+(b.rg-.5)*.6+(g.rg-.5)*1.3*near;mCave=mix(1.,.55+.8*g.b,near*.7);mThin*=1.-bare;}
  else if(k==${M.rock}){float s=texture2D(matter,vec2(uv.x*.05,p.z*.42)).b;mAlb*=(.58+.52*stain+.34*s);mAlb=mix(mAlb,vec3(grey(mAlb)),.25);mSlope=(a.rg-.5)*.5+(b.rg-.5)*1.4+(c.rg-.5)*.9;if(up<.6)mSlope.y+=(texture2D(matter,vec2(uv.x*.05,p.z*.42)).g-.5)*1.2;mCave=.60+.6*b.b;if(up>.55)mAlb=mix(mAlb,vec3(.05,.06,.026),smoothstep(.56,.68,a.b)*.5);}
  else if(k==${M.leaf}){// Deux projections croisées : l'aiguille et la feuille gardent leur taille tout autour du houppier.
   vec2 t1=vec2(p.x,p.z*1.35+p.y*.5),t2=vec2(p.y,p.z*1.35-p.x*.5);float turn=smoothstep(.35,.65,abs(faceN.y)/(abs(faceN.x)+abs(faceN.y)+.001));vec4 g=mix(texture2D(matter,t2*1.25),texture2D(matter,t1*1.25),turn);b=mix(texture2D(matter,t2*.45),texture2D(matter,t1*.45),turn);float near=1.-smoothstep(.02,.16,px);mAlb*=vec3(1.05,1.,.86)*(.50+.95*mix(b.b,g.b,.6*near));mSlope=(b.rg-.5)*1.7+(g.rg-.5)*2.4*near;mCave=mix(.86,.40+.95*g.b,near);}
  else if(k==${M.glass}){mAlb*=.55;mSlope=(a.rg-.5)*.05;float dirt=smoothstep(.5,.8,b.b)*.25+smoothstep(.62,.9,drip)*.2;mRough=mix(mRough,.55,dirt);mAlb+=dirt*vec3(.030,.028,.022);}
  else if(k==${M.steel}){float rust=smoothstep(.62,.74,b.b*.55+c.b*.18+drip*.30);mAlb=mix(mAlb*(.86+.26*stain),vec3(.085,.038,.018)*(.6+.8*c.b),rust*.8);mRough=mix(mRough+.18*(c.b-.5),.92,rust);mMetal*=1.-rust;mSlope=(b.rg-.5)*.14+(c.rg-.5)*.5*rust;}
  else if(k==${M.cloth}){float t=1.-smoothstep(.002,.012,px);mAlb*=(.70+.55*b.b)*(1.-.18*t*texture2D(matter,uv*vec2(9.,9.)).a);mSlope=(a.rg-.5)*.7+(b.rg-.5)*1.1;mCave=.78+.35*b.b;}
  else if(k==${M.skin}){float sore=smoothstep(.58,.72,b.b),pale=smoothstep(.45,.75,c.b);mAlb*=.74+.46*c.b;mAlb=mix(mAlb,mAlb*vec3(.80,.86,.80)+vec3(.02,.022,.016),pale*.5);mAlb=mix(mAlb,vec3(.075,.022,.016),sore*.55);mRough=mix(mRough,.42,sore);}
  else if(k==${M.bark}){vec4 g=texture2D(matter,vec2(uv.x*2.4,uv.y*.34));mAlb*=.42+1.15*g.b;mSlope=vec2((g.r-.5)*2.6,(g.g-.5)*.5);mCave=.5+.7*g.b;}
  else if(k==${M.facade}){
   // Manière de bâtir (vraie Terre) : -1 aucune, 0 enduit, 1 pierre et balcons, 2 brique, 3 terre et chaux, 4 tour vitrée, 5 galeries.
   float way=floor(own.z/${R.bay}.)-1.;vec2 s=vec2(max(own.z-(way+1.)*${R.bay}.,.5),3.),q=own.xy,e=px/s,z=(fract(q)-vec2(.5,.52))*s;vec2 half01=vec2(min(.62,s.x*.30),.70);float bays=1.,door=0.,street=way>-.5&&q.y<1.?1.:0.,luck=cell(vec2(floor(q.x),91.));
   if(way>.5){if(way<1.5){half01=vec2(min(.50,s.x*.24),1.02);z.y+=.10;}else if(way<2.5){half01=vec2(min(.50,s.x*.24),.82);if(px<.2)bricks(uv,px,b);}else if(way<3.5){half01=vec2(min(.36,s.x*.17),.48);z.y-=.15;bays=step(.45,cell(floor(q)+57.));}else if(way<4.5)half01=vec2(s.x*.5-.05,1.30);else half01=vec2(s.x*.5-.22,.82);}
   if(street>.5&&way<3.5){if(luck<.24){door=1.;bays=1.;half01=vec2(min(.52,s.x*.30),1.14);z.y=fract(q.y)*3.-1.08;}else if(luck>.74&&way!=3.){bays=1.;half01=vec2(s.x*.5-.16,.98);z.y=fract(q.y)*3.-1.45;}}
   float d=max(abs(z.x)-half01.x,abs(z.y)-half01.y)+(1.-bays)*9.,in01=clamp(-d/max(px,.002)+.5,0.,1.),frame=clamp((.10-abs(d-.02))/max(px,.002)+.5,0.,1.)*(1.-in01),far=smoothstep(.3,1.,e.x);float bar=clamp((.03-abs(z.x))/max(px,.002)+.5,0.,1.);
   vec3 wall=mAlb*(.80+.40*stain)*mix(1.,.72,smoothstep(.55,.82,drip));wall*=1.-.30*joint(q.y,.012,e.y);vec3 wall0=wall;wall*=1.-.45*smoothstep(.30,.0,abs(z.x)-.62)*smoothstep(.62,.0,-z.y-.70)*step(z.y,-.70)*bays*(1.-door);
   float dark=cell(floor(q)+13.);vec3 pane=mix(vec3(.010,.013,.014),vec3(.040,.036,.028),step(.62,dark)*smoothstep(-.1,.3,z.y+dark-.6));float glass=in01*(1.-bar)*(1.-far);
   mAlb=mix(wall,vec3(.17,.17,.155),frame);mAlb=mix(mAlb,mix(pane,vec3(.12,.12,.11),bar),in01);mAlb=mix(mAlb,wall*.82,far*in01);mRough=mix(mRough,.07,glass);mSlope*=1.-in01;mCave=1.-.35*in01*smoothstep(.45,.70,z.y);mThin=-glass;
   // Porte pleine ou à carreau ; garde-corps des balcons ; allège claire des galeries ; bandeau d'enseigne au rez-de-chaussée.
   if(door>.5&&in01>.01){vec3 leaf=mix(vec3(.10,.055,.03),mix(vec3(.05,.07,.065),vec3(.09,.03,.025),step(.12,luck)),step(.06,luck))*(.7+.5*b.b);float light01=step(abs(z.x),half01.x-.16)*step(.35,z.y)*step(z.y,.85);leaf*=1.-.5*joint(z.y/.62,.02,px/.62);mAlb=mix(mAlb,mix(leaf,pane,light01),in01*(1.-far));mRough=mix(mRough,.6,in01*(1.-light01));mThin*=light01;}
   else if(way>.5&&way<1.5&&q.y>=1.){float rail=step(z.y,-.10)*step(-1.05,z.y)*step(abs(z.x),half01.x+.12);float iron=max(max(joint(z.x/.12,.09,px/.12),joint((z.y+.10)/.95,.03,px/.95)),0.)*rail*(1.-far);mAlb=mix(mAlb,vec3(.016),iron);mThin*=1.-iron;}
   else if(way>4.5&&q.y>=1.){float slab01=step(z.y,-.32)*(1.-far);mAlb=mix(mAlb,wall0*1.12,slab01);mThin*=1.-slab01;mRough=mix(mRough,.85,slab01);}
   if(street>.5&&way<3.5&&luck>.74&&way!=3.&&door<.5){float sign01=step(.99,z.y)*step(z.y,1.42)*step(abs(z.x),half01.x+.04)*(1.-far);mAlb=mix(mAlb,mix(vec3(.05,.09,.075),vec3(.13,.05,.035),step(.87,luck))*(.7+.5*stain),sign01);}}
  else{mAlb*=.80+.40*stain;mSlope*=.5;}
  if(up<.6&&k!=${M.leaf}&&k!=${M.skin}&&k!=${M.cloth}&&k!=${M.glass}){float foot=smoothstep(.95,.0,ground+(b.b-.5)*.9);mAlb=mix(mAlb,mAlb*vec3(.50,.46,.38)+vec3(.006,.005,.003),foot*.75);mRough=mix(mRough,.95,foot*.6);}
  mSlope*=bumpOf(k)*(rich?1.:.6);
 }\n`;

 // --- Matière et normale par sommet ----------------------------------------------------------------------
 // Normales des six faces d'un volume du peintre, dans l'ordre de ses `FACES`.
 const NORMAL=[[0,0,-1],[0,0,1],[0,-1,0],[0,1,0],[-1,0,0],[1,0,0]];
 const bytesFor=(old,vertices)=>old.length>=vertices*4?old:new Int8Array(Math.max(vertices*4,old.length*2));
 // Rang des sommets d'une face le long de x, y et z, mêmes tables que `cube` du peintre.
 const EDGE=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]].map(face=>[0,1,2,0,2,3].map(i=>[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]][face[i]]));
 // Boîtes fixes, dans l'ordre de `createStaticMesh`, puis volumes du plan déjà marqués. `own` : repère des fenêtres d'une façade
 // (rang, étage, largeur d'une travée), pour qu'aucune ne soit coupée par un angle. Une dalle mince (chaussée) garde la normale du
 // sol sur son chant : pas de liseré au bord des routes.
 function staticSkin(old,boxes,extra){
  const total=boxes.length*36+(extra?.length||0)/4,out=bytesFor(old?.data||new Int8Array(4096),total),own=(old?.own.length||0)>=total*3?old.own.fill(0,0,total*3):new Float32Array(out.length/4*3);let i=0;
  for(const {box,tint}of boxes){const id=guess(tint,box),m=id*STEP,slab=box.d<=.1&&Math.min(box.w,box.h)>.7,bay=id===M.facade?[box.h,box.w].map(l=>Math.max(1,Math.round(l/2.1))):null,floors=Math.max(1,Math.round(box.d/3));
   for(let n=0;n<6;n++)for(let v=0;v<6;v++){if(bay&&n>1){const c=EDGE[n][v],k=n<4?1:0,j=i/4*3;own[j]=(k?c[0]:c[1])*bay[k];own[j+1]=c[2]*floors;own[j+2]=(k?box.w:box.h)/bay[k];}const normal=NORMAL[slab?1:n];out[i++]=normal[0]*127;out[i++]=normal[1]*127;out[i++]=normal[2]*127;out[i++]=m;}}
  if(extra)out.set(extra,i);return{data:out,own,vertices:total};
 }
 const soilOf=(r,g,b)=>g>r*1.02?M.grass:r-b<.075?M.asphalt:r>.38&&g>.36?M.grass:M.earth;
 // `kinds` : matière de chaque quadrilatère, quand le maillage la donne (src/region-fps219.js).
 // Relief : normale de chaque quadrilatère, matière d'après sa pente et sa teinte. L'eau garde son propre nuanceur.
 function terrainSkin(data,kinds=null){
  const n=data.length/6,out=new Int8Array(n*4);
  for(let q=0;q+36<=data.length;q+=36){
   const a=[0,1,2].map(k=>data[q+12+k]-data[q+k]),b=[0,1,2].map(k=>data[q+30+k]-data[q+6+k]);let x=a[1]*b[2]-a[2]*b[1],y=a[2]*b[0]-a[0]*b[2],z=a[0]*b[1]-a[1]*b[0];const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;
   let m;if(Math.abs(z)<.5){m=data[q+3]*1.0>data[q+5]*1.36?M.earth:M.rock;
    // Paroi : la teinte dit son orientation (voir `FACING` du relief), la géométrie dit son axe.
   }else{if(z<0){x=-x;y=-y;z=-z;}const r=data[q+3],g=data[q+4],bl=data[q+5];m=soilOf(r,g,bl);}
   if(kinds)m=kinds[q/36]||m;for(let v=0;v<6;v++)out.set([x*127,y*127,z*127,m*STEP],(q/6+v)*4);
  }
  return out;
 }
 // Acteurs et volumes mobiles : octets et repère propre (le motif suit le corps, il ne glisse pas dans le monde).
 class Skin{
  constructor(){this.data=new Int8Array(4096);this.own=new Float32Array(3072);this.count=0;}
  reset(){this.count=0;}
  room(n){const need=this.count+n;if(need*4>this.data.length){const size=Math.max(need,this.data.length/2),d=new Int8Array(size*4),o=new Float32Array(size*3);d.set(this.data.subarray(0,this.count*4));o.set(this.own.subarray(0,this.count*3));this.data=d;this.own=o;}}
  put(nx,ny,nz,m,x,y,z){const i=this.count*4,j=this.count*3;this.data[i]=nx*127;this.data[i+1]=ny*127;this.data[i+2]=nz*127;this.data[i+3]=m*STEP;this.own[j]=x;this.own[j+1]=y;this.own[j+2]=z;this.count++;}
  // Sommets émis par d'autres peintres depuis le dernier appel : matière donnée ou devinée, normale laissée au nuanceur.
  fill(out,m=0,origin=null){
   const end=out.length/6,d=out.data;this.room(end-this.count);const c=origin?Math.cos(origin.yaw):1,s=origin?Math.sin(origin.yaw):0,ox=origin?.x||0,oy=origin?.y||0,oz=origin?.z||0;
   for(let v=this.count;v<end;v++){const i=v*6,x=d[i]-ox,y=d[i+1]-oy;this.put(0,0,0,m||guess([d[i+3],d[i+4],d[i+5]]),x*c+y*s,y*c-x*s,d[i+2]-oz);}
  }
 }

 // --- Bâtiments de la cité ----------------------------------------------------------------------------------
 // Un ouvrage de la cité n'était qu'un bloc uni. Il reçoit un socle, un corps, des montants, un couronnement et une porte, tous
 // contenus dans la même emprise et la même hauteur : ce que le tir touche ne change pas.
 const dressed=new WeakMap(),paint=new Map();
 const ink=(s,m)=>{const k=s+m;let t=paint.get(k);if(!t)paint.set(k,t=mark(hex(s),m));return t;},dim=(t,k)=>mark(t.map(v=>v*k),t.m);
 const LIVING=/house|home|apartment|housing|tower|barracks|quarter|shelter|hall|office|clinic|hospital|station|post|complex/i,TIMBER=/wood|timber|lookout|lumber|farm|watchtower/i,METAL=/steel|armored|scrap|generator|power|fuel|battery|turret|twin|warehouse|store|depot|garage|logistics/i;
 function dress(world,b,box,distance){
  const def=b?.def;if(!def)return null;const near=distance<R.dress.near,wall=Boolean(def.wall),at=(x,y)=>{try{const o=world.atCell?.(x,y);return Boolean(o&&o!==b&&!o.dead&&o.def?.wall);}catch{return false;}};
  const joined=wall?(at(b.gx-1,b.gy)?1:0)+(at(b.gx+b.w,b.gy)?2:0)+(at(b.gx,b.gy-1)?4:0)+(at(b.gx,b.gy+b.h)?8:0):0,key=[box.x,box.y,box.z,box.w,box.h,box.d,joined,near,b.type].join(),old=dressed.get(b);
  if(old?.key===key)return old.list;
  const list=[],{x,y,z,w,h,d}=box,add=(a,c,e,l,p,q,t)=>{if(l>.01&&p>.01&&q>.01)list.push({box:{x:a,y:c,z:e,w:l,h:p,d:q},tint:t});},type=b.type,low=Math.min(w,h);
  const hue=(s,m,lift)=>{const t=hex(s||'#6a6a62'),g=(t[0]+t[1]+t[2])/3;return mark(t.map(v=>clamp((v*.7+g*.3)*lift,0,.9)),m);};
  if(wall&&!def.gate){
   const m=TIMBER.test(type)?M.wood:/steel|armou?red/i.test(type)?M.sheet:M.concrete,body=hue(def.color,m,m===M.concrete?1.22:1.1),cap=hue(def.roof||def.color,m===M.sheet?M.steel:m,m===M.concrete?1.08:.95),t=near?low*(m===M.concrete?.10:.16):0,l=joined&1?0:t,r=joined&2?0:t,u=joined&4?0:t,v=joined&8?0:t,top=Math.min(.18,d*.06);
   add(x+l,y+u,z,w-l-r,h-u-v,d-top,body);
   if(near){const foot=Math.min(.42,d*.14);add(x+l*.3,y+u*.3,z,w-(l+r)*.3,h-(u+v)*.3,foot,m===M.concrete?dim(body,.82):ink('#6d6b63',M.concrete));add(x,y,z+d-top,w,h,top,cap);
    // Montants : rondins, poteaux d'acier ou contreforts, un par case du côté resté libre.
    const rib=m===M.wood?.17:m===M.sheet?.12:.26,tone=m===M.wood?dim(body,.78):m===M.sheet?ink('#5d6360',M.steel):dim(body,.94),along=w>=h&&!(joined&12)||Boolean(joined&3)&&!(joined&12),odd=(b.gx+b.gy)%2===0;
    if(m!==M.concrete||odd||d>6){const n=Math.max(1,Math.round((along?w:h)/(m===M.wood?.34:1))),turn=[];for(let i=0;i<n;i++)turn.push((i+.5)/n);
     for(const k of turn)for(const side of [0,1]){if(along&&(side?!v:!u)||!along&&(side?!r:!l))continue;const s=t;if(along)add(x+w*k-rib/2,side?y+h-s*.98:y+s*.02,z,rib,s*.96,d-top,tone);else add(side?x+w-s*.98:x+s*.02,y+h*k-rib/2,z,s*.96,rib,d-top,tone);}}
    for(let k=3;k<d-1.2;k+=3)add(x+l*.45,y+u*.45,z+k-.09,w-(l+r)*.45,h-(u+v)*.45,.18,dim(cap,.9));}
   else add(x,y,z+d-top,w,h,top,cap);
  }else if(def.gate){
   const along=w>=h,leaf=ink(/armored|a177|citadel/i.test(type)?'#5b6263':'#6c6f69',M.sheet),post=ink('#85837a',M.concrete),bar=ink('#3f4543',M.steel),p=Math.min(.32,(along?w:h)*.14),k=low*.3;
   const q=(a,c,e,l,s,v,t)=>along?add(x+a,y+c,z+e,l,s,v,t):add(x+c,y+a,z+e,s,l,v,t),L=along?w:h,D=along?h:w;
   q(p,k,0,L-p*2,D-k*2,d-.3,leaf);q(0,0,0,p,D,d,post);q(L-p,0,0,p,D,d,post);q(p,k*.4,d-.32,L-p*2,D-k*.8,.32,ink('#6a6860',M.concrete));
   if(near){for(const e of [.35,d*.45,d-.75])for(const c of [k*.72,D-k*.72-.09])q(p,c,e,L-p*2,.09,.16,bar);q(L/2-.05,k*.7,0,.1,D-k*1.4,d-.32,bar);}
  }else{
   const vertical=Boolean(C.VerticalCitadel175.bases[type]),living=def.housing||LIVING.test(type)&&def.category!=='defense',timber=TIMBER.test(type),m=vertical?timber||/refuge/i.test(type)?M.wood:M.concrete:living?M.facade:timber?M.wood:def.category==='defense'?M.concrete:METAL.test(type)||b.id%3===0?M.sheet:M.brick;
   const body=hue(def.color,m,m===M.sheet?1.35:m===M.brick?1.3:1.42),roof=hue(def.roof||def.color,vertical?M.concrete:timber?M.wood:living?M.concrete:M.sheet,1.05),inset=near?Math.min(.12,low*.05):0,slab=Math.min(.26,d*.08);
   add(x+inset,y+inset,z,w-inset*2,h-inset*2,d-slab,body);add(x,y,z+d-slab,w,h,slab,roof);
   if(near){add(x+inset*.3,y+inset*.3,z,w-inset*.6,h-inset*.6,Math.min(.4,d*.12),ink('#66645c',M.concrete));
    for(const [a,c]of [[0,0],[w-.26,0],[0,h-.26],[w-.26,h-.26]])add(x+a,y+c,z,.26,.26,d-slab,dim(body,.84));
    if(m!==M.facade&&d>5)for(let k=3;k<d-1;k+=3)add(x+inset*.35,y+inset*.35,z+k-.1,w-inset*.7,h-inset*.7,.2,dim(body,.9));
    // Porte au sud, sous son linteau, dans l'épaisseur du retrait.
    if(d<=13||vertical){const wide=Math.min(1,w*.7);add(x+w/2-wide*.62,y+h-inset*.72,z,wide*1.24,inset*.7,Math.min(2.3,d*.8),ink('#77736a',M.concrete));add(x+w/2-wide/2,y+h-inset*.5,z,wide,inset*.48,Math.min(2.15,d*.74),ink('#3d4038',timber?M.wood:M.steel));}}
  }
  dressed.set(b,{key,list});return list;
 }

 // --- Corps --------------------------------------------------------------------------------------------------
 // Membres fuselés à six pans et normales lissées, dans la taille et l'emprise de l'acteur. Repère : x vers l'avant, y à gauche.
 const ring=n=>Array.from({length:n+1},(_,i)=>[Math.cos(i*Math.PI*2/n),Math.sin(i*Math.PI*2/n)]),SIX=ring(6),EIGHT=ring(8),ROUND=ring(12);
 function limb(out,skin,o,a,b,ra,rb,tint,m,flat=1,tip=0){
  const sides=o.ring||SIX,count=sides.length-1,dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=Math.hypot(dx,dy,dz)||1,ux=dx/l,uy=dy/l,uz=dz/l;
  // Deux axes de la section : `s` reste horizontal, en travers du corps, `t` complète.
  let sx=0,sy=1,sz=0;const k=uy;sx-=ux*k;sy-=uy*k;sz-=uz*k;const sl=Math.hypot(sx,sy,sz);if(sl<.05){sx=1;sy=0;sz=0;}else{sx/=sl;sy/=sl;sz/=sl;}
  const tx=uy*sz-uz*sy,ty=uz*sx-ux*sz,tz=ux*sy-uy*sx,{x,y,z,c,s:w,seed}=o,h=o.dim,r=tint[0]*h,g=tint[1]*h,e=tint[2]*h;
  const put=(p,q,i)=>{const [u,v]=sides[i],lx=p[0]+(sx*v+tx*u*flat)*q,ly=p[1]+(sy*v+ty*u*flat)*q,lz=p[2]+(sz*v+tz*u*flat)*q,nx=sx*v+tx*u,ny=sy*v+ty*u,nz=sz*v+tz*u;out.vertex(x+lx*c-ly*w,y+lx*w+ly*c,z+lz,r,g,e);skin.put(nx*c-ny*w,nx*w+ny*c,nz,-m,lx+seed,ly,lz);};
  skin.room(count*9);
  for(let i=0;i<count;i++){put(a,ra,i);put(a,ra,i+1);put(b,rb,i+1);put(a,ra,i);put(b,rb,i+1);put(b,rb,i);
   if(tip){const q=[b[0]+ux*tip,b[1]+uy*tip,b[2]+uz*tip];put(b,rb,i);put(b,rb,i+1);out.vertex(x+q[0]*c-q[1]*w,y+q[0]*w+q[1]*c,z+q[2],r,g,e);skin.put(ux*c-uy*w,ux*w+uy*c,uz,-m,q[0]+seed,q[1],q[2]);}}
 }
 const RAGS=[[.34,.33,.28],[.25,.29,.33],[.37,.29,.22],[.28,.32,.24],[.42,.39,.33],[.31,.24,.24]],PANTS=[[.20,.21,.22],[.24,.21,.17],[.18,.21,.25],[.26,.25,.20]],FLESH=[[.50,.47,.37],[.44,.44,.36],[.54,.46,.37],[.42,.41,.38]],DUTY={soldier:[.30,.34,.24],engineer:[.52,.40,.20],medic:[.56,.55,.50],worker:[.36,.35,.30]};
 const GUN=[.13,.135,.13],STOCK=[.30,.21,.13],PLATE=[.36,.39,.39];
 // Visage des corps proches : crâne, arcade, orbites, nez, oreilles, mâchoire, cheveux ou coiffe. Les traits suivent l'identité :
 // un même infecté garde les siens d'une image, d'une partie rechargée et d'un joueur à l'autre.
 const HAIR=[[.13,.11,.09],[.22,.16,.11],[.31,.24,.16],[.40,.38,.34],[.17,.16,.16]],KNIT=[[.22,.25,.27],[.33,.22,.18],[.27,.28,.20],[.24,.22,.25]];
 function face(out,skin,o,q,crown,hr,flesh,k){
  const {H,kind,guard=false,mark=''}=q,head={...o,ring:EIGHT},cx=crown[0],cy=crown[1],P=(x,y,z)=>[cx+x*hr,cy+y*hr,H*.915+z*hr],L=(a,b,ra,rb,t,m,flat,tip,at=o)=>limb(out,skin,at,a,b,ra*hr,rb*hr,t,m,flat,(tip||0)*hr);
  const dark=guard?[.15,.12,.10]:[.11,.085,.075],shade=flesh.map(v=>v*.80),lips=guard?flesh.map((v,i)=>v*[.86,.68,.66][i]):[.25,.15,.13],jaw=.84+k(30)*.24,long=k(31)*.22,nose=.80+k(32)*.45,skew=guard?0:(k(33)-.5)*.16,gape=guard?0:.10+k(34)*.30,open=kind==='howler'?.55:gape,hair=HAIR[k(35)*5|0],style=k(36);
  // Crâne ovale, plus profond que large ; tempes un peu creusées chez les infectés.
  for(const [a,b,ra,rb,tip]of [[-.46,-.02,.78,.97,0],[-.02,.40,.97,.95,0],[.40,.72,.95,.70,.16]])L(P(-.08,0,a),P(-.08,0,b),ra,rb,flesh,M.skin,1.16,tip,head);
  // Joues, puis mâchoire à part : elle pend, bouche entrouverte, chez les infectés.
  for(const s of [-1,1])L(P(.52,s*.52,-.16),P(.62,s*.36,-.50),guard?.27:.22,.20,flesh,M.skin,1,.06);
  const chin=-1.02-long-open*.55;L(P(.10,0,-.52-open*.2),P(.56,skew,chin),.70*jaw,.40*jaw,guard?flesh:shade,M.skin,.94,.10,head);
  L(P(.70,skew*.6-.17,-.66-open*.20),P(.70,skew*.6+.17,-.66-open*.20),.05+open*.32,.05+open*.32,guard?lips:dark,M.skin,.8);
  L(P(.70,-.20,-.53),P(.70,.20,-.53),.085,.085,flesh.map(v=>v*.88),M.skin,.8);
  // Arcade, orbites et globes ternes ; un nez.
  L(P(.86,-.44,.17),P(.86,.44,.17),.15,.15,flesh.map(v=>v*.93),M.skin,.8,.05);
  for(const s of [-1,1]){L(P(.78,s*.37,-.06),P(1.0,s*.36,-.07),.20,.17,flesh.map(v=>v*(guard?.55:.34)),M.skin,.72,.01);L(P(.90,s*.36,-.07),P(1.025,s*.355,-.075),.095,.06,guard?[.30,.28,.25]:[.40,.38,.32],M.skin,.7,.02);L(P(-.06,s*.90,.02),P(-.10,s*.95,-.26),.13,.08,shade,M.skin,1.4,.02);}
  L(P(.90,0,.10),P(1.03+.12*nose,skew*.3,-.27),.10,.16*nose,flesh,M.skin,.9);L(P(1.03+.12*nose,skew*.3,-.27),P(.88,skew*.3,-.38),.16*nose,.11,shade,M.skin);
  if(guard){
   const hat=kind==='medic'?[.60,.58,.52]:kind==='engineer'?[.66,.50,.18]:[.24,.27,.20];for(const [a,b,ra,rb,tip]of [[.10,.22,1.32,1.24,0],[.22,.62,1.24,1.12,0],[.62,.98,1.12,.70,.16]])L(P(-.08,0,a),P(-.08,0,b),ra,rb,hat,M.steel,1.14,tip,head);
   if(k(37)<.38)L(P(.30,0,-.62),P(.62,0,-1.06-long),.74*jaw,.42*jaw,hair,M.cloth,.95,.08,head);
   if(kind==='medic')L(P(.62,0,-.24),P(.52,0,-.94-long),.62,.50,[.62,.64,.60],M.cloth,.78,.05,head);
   else for(const s of [-1,1])L(P(.02,s*.98,.02),P(.42,s*.40,-1.02-long),.055,.055,[.16,.15,.12],M.cloth);
   L(P(-.62,0,-.10),P(-.52,0,-.62),.52,.44,hair,M.cloth,.9);return;
  }
  if(mark==='lead'||kind==='armored'||kind==='breacher')return;
  // Coiffure : crâne nu taché, cheveux courts, longs et collés, bonnet ou capuche.
  if(style<.20){L(P(-.30,(k(38)-.5)*.8,.58),P(-.62,(k(38)-.5)*.9,.20),.46,.40,hair,M.cloth,.5);return;}
  if(style<.78){
   L(P(-.20,0,.36),P(-.20,0,.72),1.02,.80,hair,M.cloth,1.10,.22,head);L(P(-.36,0,-.40),P(-.36,0,.38),.84,1.01,hair,M.cloth,.90,0,head);
   if(style>.52)for(let i=0;i<5;i++){const a=2.0+i*.57,x=Math.cos(a)*.92-.14,y=Math.sin(a)*.84;L(P(x,y,.34),P(x*1.02+.04,y*1.0,-.90-k(39+i)*.75),.30,.13,hair,M.cloth,.5,.08);}
   else if(k(44)<.5)L(P(.40,(k(45)-.5)*.9,.72),P(.92,(k(45)-.5)*1.1,.30),.32,.13,hair,M.cloth,.5,.06);
   return;
  }
  const knit=KNIT[k(46)*4|0];if(style<.91){L(P(-.10,0,.24),P(-.10,0,.46),1.10,1.10,knit.map(v=>v*.84),M.cloth,1.14,0,head);L(P(-.10,0,.46),P(-.10,0,.92),1.06,.72,knit,M.cloth,1.14,.20,head);}
  else{L(P(-.32,0,-.95),P(-.32,0,.30),1.04,1.14,knit,M.cloth,.98,0,head);L(P(-.32,0,.30),P(-.32,0,.88),1.14,.72,knit,M.cloth,.98,.18,head);}
 }
 // `kind` : nature réelle de l'acteur ; `swing` : balancement mesuré par le peintre ; `full` : détail complet ; `fine` : visage et doigts.
 function body(out,skin,q){
  if(q.giant)return giant(out,skin,q);
  // Tenue et arme réelles du Commandant et des joueurs (src/arms-fps219.js), qui rappelle ce peintre avec `dress`.
  if(q.guard&&!q.dress&&root.DeadwallArmsFPS219?.actor(out,skin,q))return;const dress=q.dress||null;
 const {x,y,z,H,r,yaw,swing=0,kind='walker',id=0,full=true,fine=full,guard=false,telegraph=false,mark=''}=q,k=i=>roll(id,i),o={x,y,z,c:Math.cos(yaw),s:Math.sin(yaw),seed:k(0)*7,dim:.78};
  if(kind==='crawler'){
   const cloth=RAGS[k(1)*6|0],flesh=FLESH[k(2)*4|0],h=H*.42,L=.5;limb(out,skin,o,[-L*.5,0,h*.5],[L*.35,0,h*1.05],r*.42,r*.56,cloth,M.cloth,.7);limb(out,skin,o,[L*.4,0,h*1.1],[L*.78,0,h*1.35],r*.26,r*.32,flesh,M.skin,1,r*.16);
   for(const s of [-1,1]){const g=swing*s*.16;limb(out,skin,o,[L*.3,s*r*.5,h],[L*.72+g,s*r*.86,.05],r*.17,r*.12,flesh,M.skin,1,.05);if(full)limb(out,skin,o,[-L*.45,s*r*.28,h*.5],[-L*1.25-g,s*r*(.4+k(3)*.4),.07],r*.25,r*.14,PANTS[k(4)*4|0],M.cloth,1,.05);}return;}
  const big=kind==='bloated'?1.42:kind==='breacher'||kind==='armored'?1.16:kind==='stalker'||kind==='runner'?.88:1,wide=r*(guard?.62:.66)*big,lean=guard?.02:(kind==='runner'||kind==='charger'?.24:kind==='howler'?-.02:.12+k(5)*.10),tilt=guard?0:(k(6)-.5)*.16,hip=H*.50,neck=H*.815,chest=[lean*H*.55,tilt*r,H*.72],pelvis=[0,0,hip];
  const cloth=dress?.jacket||(guard?DUTY[kind]||DUTY.worker:mark==='lead'?[.50,.47,.40]:RAGS[k(1)*6|0]),pants=dress?.trousers||(guard?[.24,.25,.21]:PANTS[k(4)*4|0]),flesh=guard?[.58,.44,.34]:telegraph?[.56,.30,.20]:FLESH[k(2)*4|0],torso=M.cloth;
  // Bassin et buste, puis épaules.
  limb(out,skin,o,[0,0,hip-H*.04],[chest[0]*.55,chest[1]*.5,H*.62],wide*.74,wide*(kind==='bloated'?1.12:.80),kind==='bloated'?flesh:cloth,kind==='bloated'?M.skin:torso,.68);
  limb(out,skin,o,[chest[0]*.50,chest[1]*.45,H*.60],[chest[0],chest[1],H*.79],wide*(kind==='bloated'?1.12:.80),wide*.86,cloth,torso,.62,H*.035);
  // Tête, penchée en avant ; rejetée en arrière chez le hurleur.
  const hx=chest[0]+(kind==='howler'?-.03:lean*.35)*H*.3,head=[hx+H*.012,chest[1]*1.4+tilt*r*.6,neck],crown=[hx+(kind==='howler'?-.05:guard?.01:.035)*H,head[1],H*.935],hr=H*.062;
  limb(out,skin,o,[chest[0],chest[1],H*.79],head,hr*.62,hr*.66,flesh,M.skin);if(fine)face(out,skin,o,q,crown,hr,flesh,k);else{limb(out,skin,o,head,crown,hr*.80,hr*1.10,flesh,M.skin,1.14,0);limb(out,skin,o,crown,[crown[0]-H*.004,crown[1],H*.972],hr*1.10,hr*.70,flesh,M.skin,1.14,H*.016);}
  // Un peu plus loin : orbites et bouche seulement.
  if(full&&!fine){const fx=hr*1.02,ez=H*.922;for(const s of [-1,1])limb(out,skin,o,[crown[0]+fx*.86,crown[1]+s*hr*.40,ez],[crown[0]+fx*1.12,crown[1]+s*hr*.38,ez-.004],hr*.24,hr*.15,guard?[.16,.13,.11]:[.10,.07,.06],M.skin,.8);
   if(!guard)limb(out,skin,o,[head[0]+hr*.72,head[1],H*.862],[head[0]+hr*1.06,head[1],H*.858],hr*.34,hr*.24,[.17,.08,.07],M.skin,.7,.004);}
  if(guard&&!fine)limb(out,skin,o,[crown[0]-H*.004,crown[1],H*.905],[crown[0]-H*.006,crown[1],H*.955],hr*1.36,hr*1.12,kind==='medic'?[.60,.58,.52]:kind==='engineer'?[.66,.50,.18]:[.24,.27,.20],M.steel,1.08,H*.035);
  else if(kind==='armored'||kind==='breacher')limb(out,skin,o,[crown[0],crown[1],H*.89],[crown[0],crown[1],H*.95],hr*1.34,hr*1.14,PLATE,M.steel,1.1,H*.03);
  // Jambes : cuisse, tibia, pied. Le genou plie du côté qui revient.
  for(const s of [-1,1]){const g=swing*s*H*.12,rest=(k(7+s)-.5)*r*.3,foot=[g*1.25+rest,s*wide*.44,0],knee=[g*.55+rest*.5+H*.03+(guard?0:H*.012),s*wide*.46,H*.27];
   limb(out,skin,o,[0,s*wide*.36,hip],knee,wide*.40,wide*.29,pants,M.cloth);limb(out,skin,o,knee,[foot[0],foot[1],H*.035],wide*.28,wide*.18,pants,M.cloth);
   if(full)limb(out,skin,o,[foot[0]-H*.03,foot[1],H*.024],[foot[0]+H*.075,foot[1],H*.02],H*.027,H*.024,guard?[.13,.12,.10]:k(9)<.3?flesh:[.16,.14,.12],M.rubber,.9,H*.015);}
  if(guard){
   // Fusil tenu devant, les deux mains dessus ; le secouriste porte sa sacoche.
   const armed=kind!=='medic'&&!dress?.arm,grip=[r*.62,-wide*.26,H*.70],fore=[r*1.28,-wide*.12,H*.735];
   for(const [s,hand]of [[-1,grip],[1,fore]]){const sh=[chest[0],s*wide*.86,H*.775],elbow=[(sh[0]+hand[0])*.5,s*wide*1.0,H*.63];limb(out,skin,o,sh,elbow,wide*.26,wide*.20,cloth,M.cloth);limb(out,skin,o,elbow,hand,wide*.20,wide*.14,cloth,M.cloth,1,H*.02);
    if(fine){const glove=k(20)<.5?[.17,.16,.14]:flesh;limb(out,skin,o,[hand[0]-H*.006,hand[1]-s*H*.010,hand[2]-H*.014],[hand[0]+H*.030,hand[1]-s*H*.016,hand[2]-H*.004],H*.021,H*.019,glove,glove===flesh?M.skin:M.cloth,.8,H*.006);for(const f of [0,1,2])limb(out,skin,o,[hand[0]+H*(-.002+.013*f),hand[1]-s*H*.026,hand[2]-H*.014],[hand[0]+H*(-.002+.013*f),hand[1]-s*H*.022,hand[2]+H*.014],H*.0072,H*.0062,glove,glove===flesh?M.skin:M.cloth);}}
   if(armed){limb(out,skin,o,[r*.18,-wide*.36,H*.71],[r*.72,-wide*.25,H*.735],H*.024,H*.020,STOCK,M.wood,1.5);limb(out,skin,o,[r*.72,-wide*.25,H*.735],[r*1.45,-wide*.10,H*.745],H*.017,H*.015,GUN,M.steel,1.3);limb(out,skin,o,[r*1.45,-wide*.10,H*.745],[r*2.15,wide*.04,H*.752],H*.008,H*.007,GUN,M.steel);}
   if(full)limb(out,skin,o,[-r*.52,0,H*.60],[-r*.50,0,H*.77],wide*.46,wide*.42,dress?.pack||(kind==='medic'?[.55,.20,.17]:[.27,.27,.20]),M.cloth,.6,H*.02);
  }else{
   // Bras tendus, à des hauteurs différentes d'un corps à l'autre ; levés avant le coup.
   for(const s of [-1,1]){const reach=telegraph?1:kind==='howler'?.1:.25+k(11+s)*.75,sway=swing*-s*H*.05,sh=[chest[0],s*wide*.90+chest[1],H*.765],elbow=[sh[0]+H*(.03+.10*reach)+sway,s*wide*1.10,H*(telegraph?.86:.585+.10*reach)],hand=[elbow[0]+H*(.02+.13*reach)+sway,s*wide*(1.0-.28*reach),H*(telegraph?1.02:.40+.27*reach)];
    const sleeve=k(13+s)<.62;limb(out,skin,o,sh,elbow,wide*.25,wide*.18,sleeve?cloth:flesh,sleeve?M.cloth:M.skin);limb(out,skin,o,elbow,hand,wide*.165,wide*.115,flesh,M.skin);const palm=[hand[0]+H*.045,hand[1]-s*H*.004,hand[2]-H*.012];limb(out,skin,o,hand,palm,H*.019,H*.023,flesh,M.skin,.55,full?0:H*.02);if(full&&!fine)for(const f of [-1,0,1])limb(out,skin,o,[palm[0],palm[1]+f*H*.013,palm[2]],[palm[0]+H*.028,palm[1]+f*H*.017,palm[2]-H*.024],H*.0075,H*.005,flesh,M.skin,1,H*.004);
     if(fine){for(const f of [-1.5,-.5,.5,1.5]){const j=[palm[0]+H*.020,palm[1]+f*H*.0105,palm[2]-H*.006],c=.4+k(24+s+f)*.6;limb(out,skin,o,[palm[0],palm[1]+f*H*.0095,palm[2]],j,H*.0072,H*.0064,flesh,M.skin);limb(out,skin,o,j,[j[0]+H*.016*(1.2-c),j[1]+f*H*.001,j[2]-H*.022*c],H*.0062,H*.0044,flesh,M.skin,1,H*.003);}
     limb(out,skin,o,[palm[0]-H*.014,palm[1]-s*H*.014,palm[2]],[palm[0]+H*.012,palm[1]-s*H*.028,palm[2]-H*.012],H*.0080,H*.0058,flesh,M.skin,1,H*.004);}}
   if(kind==='armored'){limb(out,skin,o,[chest[0]*.55,0,H*.585],[chest[0],0,H*.775],wide*.95,wide*.98,PLATE,M.steel,.74);}
   if(kind==='shielded'){const a=[r*1.18,0,H*.16],b=[r*1.24,0,H*.80];limb(out,skin,o,a,b,wide*.92,wide*.96,PLATE,M.steel,.10);}
   if(kind==='breacher')limb(out,skin,o,[r*.75,-wide*.95,H*.42],[r*1.35,-wide*1.0,H*.78],H*.022,H*.034,STOCK,M.wood,1,H*.01);
   if(mark)burden(out,skin,o,mark,H,wide);
  }
 }
 // Abominations du siège : mêmes corps, mêmes tailles ; leur fardeau dit leur rôle. Comble-fossé : un mort sur l'épaule, un autre
 // traîné ; Traîne-épave : une portière et sa tôle au bout d'un câble ; Meneuse : long manteau pâle et capuche.
 function corpse(out,skin,o,a,b,s,tone,flesh){
  const m=[0,1,2].map(i=>a[i]+(b[i]-a[i])*.55),n=[0,1,2].map(i=>(b[i]-a[i]));limb(out,skin,o,a,m,s*.13,s*.17,PANTS[tone&3],M.cloth,.7);limb(out,skin,o,m,b,s*.18,s*.16,RAGS[tone%6],M.cloth,.66,s*.03);
  limb(out,skin,o,b,[0,1,2].map(i=>b[i]+n[i]*.16),s*.07,s*.09,flesh,M.skin,1.1,s*.05);limb(out,skin,o,b,[b[0]-n[0]*.1,b[1]+s*.22,b[2]-s*.42],s*.055,s*.035,flesh,M.skin,1,s*.03);limb(out,skin,o,a,[a[0]-n[0]*.45,a[1]-s*.06,Math.max(.05,a[2]-n[2]*.2-s*.30)],s*.09,s*.05,PANTS[(tone+1)&3],M.cloth,1,s*.03);
 }
 function burden(out,skin,o,mark,H,wide){
  if(mark==='fill'){corpse(out,skin,o,[-.34,-wide*1.0,H*.80],[.36,-wide*1.05,H*.84],1,2,FLESH[1]);corpse(out,skin,o,[-1.0,wide*.5,.16],[-1.75,wide*.8,.14],1,5,FLESH[3]);limb(out,skin,o,[-.15,wide*.8,H*.42],[-.92,wide*.5,.2],.016,.016,GUN,M.steel);}
  else if(mark==='drag'){for(const s of [-1,1])limb(out,skin,o,[-.02,s*wide*.7,H*.72],[-1.35,s*.34,.30],.015,.015,GUN,M.steel);limb(out,skin,o,[-1.30,0,.30],[-2.45,0,.16],.62,.70,[.36,.27,.21],M.steel,.12);limb(out,skin,o,[-1.65,-.10,.36],[-2.15,.08,.62],.30,.22,[.33,.36,.34],M.sheet,.16);limb(out,skin,o,[-2.2,.42,.26],[-2.2,.42,.40],.30,.30,[.13,.13,.12],M.rubber,1);}
  else if(mark==='lead'){limb(out,skin,o,[-.05,0,H*.18],[-.02,0,H*.60],wide*1.02,wide*.80,[.36,.33,.27],M.cloth,.80);limb(out,skin,o,[-.05,0,H*.80],[-.03,0,H*.955],H*.082,H*.074,[.40,.37,.30],M.cloth,1.05,H*.03);}
 }
 // Géants de siège : trois silhouettes, chacune dans la hauteur et le rayon que touche le tir. Pieds et tête, points faibles, restent nus.
 const GIANTS={
  breaker:{hip:.42,neck:.88,leg:.36,shin:.27,waist:.60,chest:.80,shoulder:.98,arm:.27,fore:.36,hand:.06,lean:.42,head:.32},
  carrier:{hip:.48,neck:.89,leg:.25,shin:.17,waist:.40,chest:.52,shoulder:.72,arm:.17,fore:.16,hand:.20,lean:.50,head:.30},
  colossus:{hip:.45,neck:.90,leg:.38,shin:.31,waist:.62,chest:.84,shoulder:.98,arm:.25,fore:.27,hand:.22,lean:.20,head:.32}};
 function giant(out,skin,q){
  const {x,y,z,H,r,yaw,swing=0,kind,id=0,telegraph=false}=q,g=GIANTS[kind]||GIANTS.breaker,o={x,y,z,c:Math.cos(yaw),s:Math.sin(yaw),seed:roll(id,0)*7,dim:.78,ring:EIGHT},L=(a,b,ra,rb,t,m,flat,tip)=>limb(out,skin,o,a,b,ra*r,rb*r,t,m,flat,(tip||0)*r);
  const hide=telegraph?[.43,.33,.28]:kind==='carrier'?[.40,.41,.33]:kind==='colossus'?[.37,.35,.31]:[.44,.37,.30],raw=[.37,.27,.21],dark=[.25,.22,.19],iron=[.33,.34,.32],hip=[0,0,H*g.hip],belly=[g.lean*r*.35,0,H*(g.hip+(g.neck-g.hip)*.42)],top=[g.lean*r,0,H*(g.neck-.05)];
  L([0,0,H*(g.hip-.05)],belly,g.waist,g.chest*.92,hide,M.skin,.78);L(belly,top,g.chest*.92,g.chest,hide,M.skin,.74,.12);
  // Haillons et sangles : l'échelle se lit à ces pièces de taille humaine.
  L([0,0,H*(g.hip-.13)],[0,0,H*(g.hip+.02)],g.waist*1.02,g.waist*1.06,dark,M.cloth,.86);
  const crown=[top[0]+r*.30,0,H*.93];L([top[0]*.9,0,H*(g.neck-.09)],[top[0]+r*.22,0,H*.89],g.head*1.7,g.head*.95,hide,M.skin,1);L([top[0]+r*.30,0,H*.868],crown,g.head*.80,g.head*1.06,raw,M.skin,1.1);L(crown,[crown[0]-r*.04,0,H*.975],g.head*1.12,g.head*.72,hide,M.skin,1.1,.03);
  for(const s of [-1,1])L([crown[0]+r*g.head*.86,s*r*g.head*.42,H*.932],[crown[0]+r*g.head*1.2,s*r*g.head*.40,H*.930],g.head*.24,g.head*.14,[.07,.05,.05],M.skin);
  L([crown[0]+r*g.head*.6,0,H*.885],[crown[0]+r*g.head*1.18,0,H*.880],g.head*.46,g.head*.30,[.12,.05,.05],M.skin,.5);
  for(const s of [-1,1]){
   const step=swing*s*H*.07,ankle=[step*1.1,s*r*.50,H*.045],knee=[step*.6+r*.16,s*r*.52,H*g.hip*.53];
   L([0,s*r*.36,H*(g.hip-.01)],knee,g.leg,g.shin*1.12,hide,M.skin);L(knee,ankle,g.shin*1.08,g.shin*.74,hide,M.skin,1.05);L([ankle[0]-r*.14,ankle[1],H*.022],[ankle[0]+r*.42,ankle[1],H*.016],g.shin*.72,g.shin*.60,raw,M.skin,.62,.05);
   const lift=telegraph?1:0,sh=[top[0]*.95,s*r*g.shoulder*.80,H*(g.neck-.075)],elbow=[sh[0]+r*(.18+.35*lift)-step*.4,s*r*(g.shoulder*.98),H*(lift?.84:kind==='carrier'?.56:.55)],hand=[elbow[0]+r*(.42+.25*lift)-step*.5,s*r*(.80-.25*lift),H*(lift?.97:kind==='carrier'?.31:.30)];
   L([sh[0],s*r*g.shoulder*.45,H*(g.neck-.06)],sh,g.arm*1.35,g.arm*1.25,hide,M.skin,1,.08);L(sh,elbow,g.arm*1.12,g.arm*.86,hide,M.skin);L(elbow,hand,g.arm*.92,g.fore*.80,hide,M.skin);
   if(kind==='breaker'){
    // Poings pris dans des blocs de béton armé : il abat les murs.
    L([hand[0],hand[1],hand[2]+H*.055],[hand[0]+r*.06,hand[1],hand[2]-H*.085],.40,.46,[.47,.46,.42],M.concrete,1,.03);for(const k of [-1,0,1])L([hand[0]+k*r*.18,hand[1]+s*r*.10,hand[2]-H*.07],[hand[0]+k*r*.24,hand[1]+s*r*.16,hand[2]-H*.135],.030,.024,iron,M.steel);
   }else for(const k of [-1,0,1])L(hand,[hand[0]+r*.16,hand[1]+k*r*.11,hand[2]-H*.040],g.hand*.42,g.hand*.20,hide,M.skin,1,.05);
   if(kind==='colossus'){
    // Tôles boulonnées aux épaules et aux cuisses, chaînes en travers du torse.
    L([sh[0],s*r*g.shoulder*.62,H*(g.neck-.015)],[sh[0],s*r*.99,H*(g.neck-.12)],.40,.34,iron,M.sheet,1.1,.02);L([r*.10,s*r*.46,H*.40],[r*.20,s*r*.54,H*.29],.44,.38,iron,M.steel,.95);
    L([top[0]+r*.52,s*r*.62,H*.76],[belly[0]+r*.66,-s*r*.42,H*.56],.045,.045,dark,M.steel);
   }
  }
  if(kind==='breaker'){for(let i=0;i<4;i++)L([top[0]-r*(.42+.05*i),0,H*(.76-.075*i)],[top[0]-r*(.62+.05*i),0,H*(.785-.075*i)],.11,.04,[.52,.48,.40],M.skin,1,.03);}
  if(kind==='colossus')L([belly[0]+r*.42,0,H*.52],[top[0]+r*.42,0,H*.72],.60,.66,iron,M.sheet,.30);
  if(kind==='carrier'){
   // Le charnier : une hotte de perches et une masse de morts liés sur le dos.
   for(const s of [-1,1])L([-r*.35,s*r*.62,H*.46],[-r*.50,s*r*.70,H*.86],.045,.035,STOCK,M.wood);for(const h of [.50,.66,.82])L([-r*.55,-r*.78,H*h],[-r*.55,r*.78,H*h],.04,.04,STOCK,M.wood);
   L([-r*.50,0,H*.47],[-r*.42,0,H*.78],.50,.56,dark,M.cloth,.72,.10);
   for(let i=0;i<9;i++){const u=roll(id,20+i),v=roll(id,40+i),h=H*(.50+.034*i),side=i%2?1:-1,a=[-r*(.72+.16*u),side*r*.55,h],b=[-r*(.70+.18*v),-side*r*.12,h+H*(.012+.03*v)];corpse(out,skin,o,a,b,1.5,i+2,FLESH[i&3]);}
  }
 }
 // Arme tenue par le regard : affût et canon sous la ligne de visée, dans l'espace du monde. `kick` : recul, tiré des tirs réels.
 function weapon(out,skin,view,yaw,pitch,big,kick=0){
  if(root.DeadwallArmsFPS219?.mount(out,skin,view,yaw,pitch,kick))return;
  const cp=Math.cos(pitch),sp=Math.sin(pitch),o={x:view.x,y:view.y,z:view.z,c:Math.cos(yaw),s:Math.sin(yaw),seed:0,dim:.78,ring:ROUND},p=(a,s,u)=>[(a-kick)*cp-u*sp,s,(a-kick)*sp+u*cp],side=big?0:.17,w=big?1.15:.82,dark=[.115,.12,.115],olive=[.20,.212,.175];
  const part=(a,b,ra,rb,t,m,flat,tip)=>limb(out,skin,o,p(a[0],a[1]+side,a[2]),p(b[0],b[1]+side,b[2]),ra*w,rb*w,t,m,flat,tip);
  // Carcasse, manchon, canon et frein de bouche ; hausse et guidon ; caisse de munitions du côté de l'œil.
  part([.22,0,-.262],[.80,0,-.250],.031,.029,olive,M.rubber,1.35,.006);part([.80,0,-.250],[1.16,0,-.240],.027,.024,dark,M.steel,1.1,.004);part([1.16,0,-.240],[1.62,0,-.228],.0125,.011,dark,M.steel);part([1.60,0,-.229],[1.72,0,-.226],.019,.019,dark,M.steel,1,.003);
  for(const a of [.88,.96,1.04,1.12])part([a,0,-.247],[a+.022,0,-.246],.031,.031,dark,M.steel,1.1,.002);part([.50,0,-.208],[.62,0,-.206],.009,.009,dark,M.steel,1,.002);part([1.56,0,-.214],[1.56,0,-.186],.005,.003,dark,M.steel);
  part([.55,-.026,-.292],[.65,-.026,-.289],.024,.024,[.17,.18,.13],M.rubber,1.5,.004);
 }
 // Tourelle d'un affût voisin, orientée comme lui.
 function turret(out,skin,box,yaw,big){
  const o={x:box.x+box.w/2,y:box.y+box.h/2,z:box.z,c:Math.cos(yaw),s:Math.sin(yaw),seed:0,dim:.78,ring:ROUND},w=Math.min(box.w,box.h)*.5,H=box.d,steel=[.34,.37,.33],dark=[.14,.15,.14];
  limb(out,skin,o,[0,0,0],[0,0,H*.18],w*.94,w*.86,[.42,.42,.38],M.concrete,1);limb(out,skin,o,[0,0,H*.18],[0,0,H*.52],w*.34,w*.30,dark,M.steel,1);limb(out,skin,o,[-w*.55,0,H*.66],[w*.42,0,H*.72],w*.36,w*.32,steel,M.steel,1.1,w*.1);
  limb(out,skin,o,[w*.3,0,H*.72],[w*(big?1.9:1.6),0,H*.76],w*.10,w*.07,dark,M.steel,1,.02);limb(out,skin,o,[w*.36,0,H*.42],[w*.44,0,H*.98],w*.72,w*.62,steel,M.steel,.08);
 }

 return Object.freeze({soilOf,M,STEP,GLSL,mark,guess,hex,detail,staticSkin,terrainSkin,Skin,dress,body,weapon,turret,limb,rules:R});
});
