// Rendu avancé de la vue FPS des citadelles (docs/ATMOSPHERE_219.md) : ciel à diffusion atmosphérique, nuages
// volumétriques, ombres en deux cascades et lumière indirecte, en WebGL 1 natif, sans bibliothèque.
//
// Présentation seule. Le peintre de `vertical-citadel175-render.js` fournit les mêmes boîtes et les mêmes acteurs visibles
// qu'avant ; ce module ne choisit que leur éclairage. Il n'écrit ni dans la partie ni dans le monde. Une extension absente,
// un nuanceur refusé ou une erreur de tracé rend la main au peintre d'origine, qui reste complet.
//
// Lumière indirecte (principe des rendus à traçage logiciel, à l'échelle de ce jeu) :
//  1. un champ de hauteur coloré de 128 × 128 m autour de l'affût, tiré du relief et des boîtes fixes ;
//  2. un cache de surface : lumière que renvoie chaque mètre carré (soleil occulté, ciel, lampes, rebond précédent) ;
//  3. un volume d'irradiance de 64 × 64 × 8 points, une tranche par image, qui trace ses rayons dans 1 et lit 2.
// Le volume nourrit le cache : les rebonds suivants s'accumulent d'image en image. C'est une approximation : un champ de
// hauteur ne connaît pas le dessous d'une passerelle, et le volume adoucit les détails de moins de deux mètres.
(function(root,factory){
 const api=factory(root);
 root.DeadwallLumenFPS219=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,function(root){
 'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),A=root.DeadwallAtmosphere219||(typeof require==='function'?require('./atmosphere219.js'):null),Water=root.DeadwallWaterSurface219||(typeof require==='function'?require('./water-surface219.js'):null),Terrain=root.DeadwallTerrainFPS217||(typeof require==='function'?require('./terrain-fps217.js'):null),Matter=root.DeadwallMatterFPS219||(typeof require==='function'?require('./matter-fps219.js'):null),Post=root.DeadwallPostFPS219||(typeof require==='function'?require('./post-fps219.js'):null),Inst=root.DeadwallInstancedFPS219||(typeof require==='function'?require('./instanced-fps219.js'):null);
 const R=C.Atmosphere219Rules,F=R.fps,Q=C.MatterFps219Rules,TILE=C.VerticalCitadel175.tile,clamp=(v,a,b)=>v<a?a:v>b?b:v;
 const f=v=>{const s=String(v);return/[.e]/.test(s)?s:s+'.';};

 // --- Nuanceurs ---------------------------------------------------------------------------------------
 const HEAD=`precision highp float;\n#define W ${f(F.window)}\n#define V ${f(F.volume)}\n#define S ${f(F.slices)}\n#define MAPM ${f(R.map.metres)}\n#define SOFT ${f(R.map.soft)}\n#define BASE ${f(R.layer.base)}\n#define TOP ${f(R.layer.top)}\n`;
 // Les radiances sont rangées en racine carrée sur 8 bits : 0…20 pour le ciel, 0…12 pour le cache et le volume.
 const CODE=`vec4 enc(vec3 c,float m,float a){return vec4(sqrt(clamp(c/m,0.,1.)),a);} vec3 dec(vec3 c,float m){return c*c*m;}\n`;
 const DOME=`uniform sampler2D domeA,domeB;uniform float domeMix;
 vec2 domeUV(vec3 d){d.z=max(d.z,0.);d=normalize(d);return d.xy/(1.+d.z)*.5+.5;}
 vec4 domeRaw(vec3 d,float bias){vec2 u=domeUV(d);vec4 a=texture2D(domeA,u,bias),b=texture2D(domeB,u,bias);return vec4(mix(dec(a.rgb,20.),dec(b.rgb,20.),domeMix),mix(a.a,b.a,domeMix));}\n`;
 const FIELD=`uniform sampler2D field,surface,volume,cloud;uniform vec4 fieldBox;uniform vec2 zBox;
 vec2 fieldUV(vec2 p){return(p-fieldBox.xy)/W;}
 float inField(vec2 u){return step(0.,u.x)*step(0.,u.y)*step(u.x,1.)*step(u.y,1.);}
 float height(vec2 u){return texture2D(field,u).a*zBox.y+zBox.x;}
 vec4 irradiance(vec3 p){vec2 u=clamp((p.xy-fieldBox.xy)/W,.01,.99);float k=clamp(pow(max((p.z-zBox.x)/zBox.y,0.),.625)*(S-1.),0.,S-1.001),i=floor(k),t=k-i;vec2 q=vec2((clamp(u.x,.5/V,1.-.5/V)+i)/S,u.y);vec4 a=texture2D(volume,q),b=texture2D(volume,q+vec2(1./S,0.));return mix(vec4(dec(a.rgb,12.),a.a),vec4(dec(b.rgb,12.),b.a),t);}
 uniform vec3 lightDir,direct,ambient;uniform vec2 drift;uniform float cover;
 float cloudShade(vec2 p){vec2 q=(p-drift+lightDir.xy*BASE/max(.22,lightDir.z))/MAPM;return 1.-.86*smoothstep(1.-cover-SOFT*.5,1.-cover+SOFT*.5,texture2D(cloud,q).r);}
 float fieldSun(vec3 p){float t=1.4,lit=1.;for(int i=0;i<10;i++){vec3 q=p+lightDir*t;vec2 u=fieldUV(q.xy);if(inField(u)<.5)break;if(q.z<height(u)){lit=0.;break;}t*=1.45;}return lit;}\n`;
 const LAMP_LIST=`#define NL ${F.lights}\nuniform vec4 lampPos[NL];uniform vec4 lampColor[NL];uniform vec4 lampCone[NL];\n`;
 const LAMPS=LAMP_LIST+` vec3 lamps(vec3 p,vec3 n,float wrap){vec3 sum=vec3(0.);for(int i=0;i<NL;i++){vec4 l=lampPos[i];if(l.w<=0.)continue;vec3 d=l.xyz-p;float r=length(d);if(r>=l.w)continue;vec3 e=d/max(r,.01);float fall=1.-r/l.w;float cone=smoothstep(lampCone[i].z-.08,lampCone[i].z+.04,dot(normalize(-d.xy+vec2(1e-4)),lampCone[i].xy))*mix(1.,smoothstep(.5,3.,length(d.xy)),step(-1.,lampCone[i].z));
  float open=1.;for(int k=1;k<5;k++){vec3 q=p+d*(float(k)/5.)+n*.25;vec2 u=fieldUV(q.xy);if(inField(u)>.5&&q.z<height(u)-.35)open=0.;}
  sum+=lampColor[i].rgb*fall*fall*cone*open*clamp(dot(n,e)*(1.-wrap)+wrap,0.,1.);}return sum;}\n`;
 const QUAD='attribute vec2 corner;varying vec2 uv;void main(){uv=corner*.5+.5;gl_Position=vec4(corner,1.,1.);}';
 const NOISE=`uniform sampler2D noise;
 float n3(vec3 p){vec3 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);vec2 u=(i.xy+vec2(37.,17.)*i.z+q.xy+.5)/256.;vec2 g=texture2D(noise,u,-100.).rg;return mix(g.x,g.y,q.z);}\n`;
 // Ciel : diffusion de Rayleigh et de Mie, puis nuages en marche de rayon. Rendu dans un dôme indépendant du regard.
 const SKY=HEAD+'#define STEPS '+(F.cloudSteps)+'.\n'+CODE+NOISE+`varying vec2 uv;uniform sampler2D cloud;uniform vec3 sun,moon,direct,ambient,lightDir;uniform vec2 drift;uniform float cover,day,shift,night;
 const vec3 BR=vec3(.0464,.108,.265);const float BM=.022;
 float air(float m){return 1./(max(m,0.)+.055);}
 vec3 scatter(vec3 d){float mu=dot(d,sun),a=air(d.z);vec3 ext=exp(-(BR+BM)*a);float up=smoothstep(-.16,.12,sun.z);vec3 through=exp(-(BR*.9+BM)*air(sun.z+.03)*.95);
  float pr=.0597*(1.+mu*mu),g=.76,pm=.1194*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
  vec3 one=(pr*BR*through+pm*BM*through)/(BR+BM)*(1.-ext),multi=vec3(.030,.052,.088)*(1.-ext)*mix(vec3(1.),through*1.5,.5);
  vec3 c=(one+multi)*up*46.;
  // Ceinture du crépuscule : rose à l'opposé, bleu profond au zénith.
  float dusk=smoothstep(-.22,-.02,sun.z)*(1.-smoothstep(.02,.2,sun.z));c+=dusk*(vec3(.60,.24,.10)*pow(clamp(mu*.5+.5,0.,1.),3.)*exp(-d.z*7.)+vec3(.10,.09,.17)*exp(-d.z*2.));
  // Ciel couvert : l'air sous la nappe est gris, pas bleu.
  float veil=smoothstep(.55,.97,cover)*.86;c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*vec3(.94,1.,1.05)*.8,veil);c=mix(c,vec3(dot(c,vec3(.3,.5,.2))),.28*exp(-d.z*6.)*up);
  return c+vec3(.022,.033,.062)*night*(1.+.8*exp(-d.z*5.));}
 float density(vec3 p,float fine){float h=(p.z-BASE)/(TOP-BASE);if(h<0.||h>1.)return 0.;vec2 q=(p.xy-drift)/MAPM;float m=texture2D(cloud,q).r;
  m-=h*h*.20*(1.-smoothstep(.75,1.,cover));// le contour se resserre en montant : un dôme, jamais un rideau
  float c=smoothstep(1.-cover-SOFT*.5,1.-cover+SOFT*1.6,m),core=smoothstep(0.,.42,m-1.+cover+.04);if(c<=0.)return 0.;
  // Profil : base plate, sommet d'autant plus haut que l'on est au cœur du nuage (les franges restent minces) ; ciel couvert = nappe continue.
  float tall=mix(.10+.90*core,.6,smoothstep(.75,1.,cover)),shape=smoothstep(0.,.05,h)*(1.-smoothstep(tall*.5,tall,h));
  float d=c*shape;if(d<=0.)return 0.;// Érosion : octaves tournées l'une par rapport à l'autre, pour que la trame du bruit ne se voie jamais.
  vec3 w=vec3((p.xy-drift*1.15)/170.,p.z/120.);float e=n3(w)*.5;w=vec3(w.x*.8-w.y*.6,w.x*.6+w.y*.8,w.z)*2.17+3.7;e+=n3(w)*.27;w=vec3(w.x*.36-w.z*.93,w.y,w.x*.93+w.z*.36)*2.09+9.1;e+=n3(w)*.14;
  if(fine>.5){w=vec3(w.x*.6-w.y*.8,w.x*.8+w.y*.6,w.z)*2.23+5.3;e+=n3(w)*.09;}else e+=.045;
  // La base reste nette et plate ; les bords et les sommets s'effilochent.
  return smoothstep(0.,.55,d*1.18-e*mix(.42,.92,smoothstep(.02,.3,h))*(1.-d*.35));}
 void main(){vec2 q=uv*2.-1.;float r2=dot(q,q);vec3 d=normalize(vec3(2.*q,max(1.-r2,.012)));vec3 sky=scatter(d);float trans=1.;vec3 glow=vec3(0.);
  if(d.z>.03){float t0=BASE/d.z,t1=min(TOP/d.z,t0+4200.),dt=(t1-t0)/STEPS,jitter=.5+.28*(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))+shift*.37))-.5);
   float mu=dot(d,lightDir),hg=mix(.42*(1.-.36)/pow(1.36-1.2*mu,1.5),.32,.45)*.5+.18;
   for(int i=0;i<int(STEPS);i++){vec3 p=d*(t0+dt*(float(i)+jitter));float dn=density(p,1.);if(dn<=.002)continue;
    float od=0.;for(int k=1;k<5;k++)od+=density(p+lightDir*(float(k)*float(k)*18.),0.)*float(k)*36.;
    float beer=exp(-od*.028)*.82+exp(-od*.006)*.18,powder=1.-exp(-dn*9.),h=(p.z-BASE)/(TOP-BASE);
    vec3 lit=direct*beer*powder*hg*1.05+ambient*(.42+.62*h);float s=dn*.052*dt*.72,ab=exp(-s);
    glow+=trans*(1.-ab)*lit;trans*=ab;if(trans<.015)break;}
   // Les nuages lointains se fondent dans l'air, comme le paysage.
   float haze=exp(-t0/9000.);glow=mix(scatter(d)*(1.-trans),glow,haze);trans=mix(1.-(1.-trans)*.8,trans,haze);}
  vec3 c=sky*trans+glow;gl_FragColor=enc(c,20.,trans)+vec4(vec3(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.0583,.0671))))-.5)/255.,0.);}`;
 // Cache de surface : ce que chaque mètre carré renvoie.
 const SURFACE=HEAD+CODE+FIELD+LAMPS+`varying vec2 uv;uniform float flash,white;
 void main(){vec4 s=texture2D(field,uv);vec3 p=vec3(fieldBox.xy+uv*W,s.a*zBox.y+zBox.x+.15),al=mix(s.rgb*s.rgb,vec3(.60,.64,.70),white*.8);vec4 e=irradiance(p+vec3(0.,0.,.9));
  vec3 L=direct*lightDir.z*fieldSun(p)*cloudShade(p.xy)+e.rgb+lamps(p,vec3(0.,0.,1.),.35)+flash*vec3(1.4,1.6,2.);gl_FragColor=enc(al*L,12.,1.);}`;
 // Volume : une tranche ; rayons répartis sur la sphère, tournés à chaque passage, lissés par mélange.
 const VOLUME=HEAD+CODE+DOME+FIELD+`varying vec2 uv;uniform float slice,turn;
 void main(){float z=pow(slice/(S-1.),1.6)*zBox.y+zBox.x+.35;vec3 o=vec3(fieldBox.xy+uv*W,z);float g=height(uv);if(o.z<g+.3)o.z=g+.3;vec3 sum=vec3(0.);float open=0.;
  for(int i=0;i<${F.directions};i++){float k=(float(i)+.5)/${f(F.directions)},cz=1.-1.7*k,sr=sqrt(max(0.,1.-cz*cz)),a=float(i)*2.39996+turn;vec3 d=vec3(cos(a)*sr,sin(a)*sr,cz);float t=1.2;vec3 hit=vec3(-1.);
   for(int j=0;j<${F.traceSteps};j++){vec3 q=o+d*t;vec2 u=fieldUV(q.xy);if(inField(u)<.5)break;if(q.z<height(u)){hit=dec(texture2D(surface,u).rgb,12.);break;}t*=1.72;}
   if(hit.x>=0.)sum+=hit;else if(d.z>-.02){sum+=domeRaw(d,5.).rgb;open+=1.;}else sum+=dec(texture2D(surface,clamp(fieldUV(o.xy+d.xy*6.),.01,.99)).rgb,12.);}
  gl_FragColor=enc(sum/${f(F.directions)},12.,open/${f(F.directions)}*1.7);}`;
 // `place`, `scale`, `dye` : exemplaire d'un volume instancié ; constants (0, 1, 1) pour un maillage ordinaire.
 const SHADOW_VS='attribute vec3 position,place,scale;uniform vec3 axisX,axisY,axisZ,centre;uniform vec2 extent;varying float depth;void main(){vec3 v=position*scale+place-centre;depth=.5-dot(v,axisZ)/(2.*extent.y);gl_Position=vec4(dot(v,axisX)/extent.x,dot(v,axisY)/extent.x,depth*2.-1.,1.);}';
 const PACK='vec4 pack(float d){vec4 e=fract(d*vec4(1.,255.,65025.,16581375.));return e-e.yzww*vec4(1./255.,1./255.,1./255.,0.);}\n';
 const SHADOW_FS='precision highp float;varying float depth;\n'+PACK+'void main(){gl_FragColor=pack(clamp(depth,0.,.99999));}';
 const CAMERA='float y=angles.x,p=angles.y;vec3 right=vec3(-sin(y),cos(y),0.),forward=vec3(cos(y)*cos(p),sin(y)*cos(p),sin(p)),up=cross(right,forward)*-1.;';
 const SCENE_VS='invariant gl_Position;attribute vec3 position;attribute vec3 color;attribute vec4 skin;attribute vec3 own;attribute vec3 place,scale,dye;uniform vec3 eye;uniform vec2 angles;uniform float aspect;varying vec3 tint,world,local;varying vec4 trait;void main(){'+CAMERA+'vec3 at=position*scale+place,v=at-eye;float z=dot(v,forward);gl_Position=vec4(dot(v,right)*1.3/aspect,dot(v,up)*1.3,z*1.000005-.200001,z);tint=color*dye;world=at;local=own*scale;trait=skin;}';
 const TONE=Post.TONE;
 // Ombres du soleil. La pénombre s'élargit avec la distance à l'obstacle : les occulteurs sont cherchés d'abord, puis la carte est lue
 // sur un disque de cette largeur. Le disque tourne d'un pixel à l'autre selon un motif fixe à l'écran : rien ne bouge d'une image à l'autre.
 const SHADE=`uniform sampler2D nearMap,farMap;uniform vec3 axisX,axisY,axisZ,nearCentre,farCentre;uniform vec3 shadowSize;uniform float penumbra;
 float unpackD(vec4 v){return dot(v,vec4(1.,1./255.,1./65025.,1./16581375.));}
 float tap(sampler2D m,vec2 u,float d){return step(d,unpackD(texture2D(m,u)));}
 float pcf(sampler2D m,vec2 u,float d,float px){float s=0.;vec2 t=u/px-.5,b=fract(t);u=(floor(t)+.5)*px;s+=mix(mix(tap(m,u,d),tap(m,u+vec2(px,0.),d),b.x),mix(tap(m,u+vec2(0.,px),d),tap(m,u+vec2(px,px),d),b.x),b.y);return s;}
 float soft(sampler2D m,vec2 u,float d,float px){return(pcf(m,u+vec2(-.7,-.35)*px,d,px)+pcf(m,u+vec2(.35,-.7)*px,d,px)+pcf(m,u+vec2(.7,.35)*px,d,px)+pcf(m,u+vec2(-.35,.7)*px,d,px))*.25;}
 float wide(sampler2D m,vec2 u,float d,float px,float metres){float a=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),sum=0.,n=0.,reach=${f(Q.sun.widest)}/metres*.5;
  for(int i=0;i<6;i++){float k=(float(i)+.5)/6.,q=float(i)*2.39996+a;float z=unpackD(texture2D(m,u+vec2(cos(q),sin(q))*sqrt(k)*reach));if(z<d){sum+=z;n+=1.;}}
  if(n<.5)return soft(m,u,d,px);float w=clamp((d-sum/n)*${f(2*F.shadowDepth*Q.sun.spread)}/metres*.5,px*.9,reach);d-=w*metres*${f(.5/(2*F.shadowDepth))};sum=0.;
  for(int i=0;i<8;i++){float k=(float(i)+.5)/8.,q=float(i)*2.39996+a;sum+=pcf(m,u+vec2(cos(q),sin(q))*sqrt(k)*w,d,px);}return sum*.125;}
 float sunlight(vec3 p,vec3 n){float z=${f(F.shadowDepth)},edge=0.,close=1.;
  if(shadowSize.x>0.){vec3 v=p+n*(.05+.05*penumbra)-nearCentre;vec2 u=vec2(dot(v,axisX),dot(v,axisY))/${f(F.nearShadow)};float a=max(abs(u.x),abs(u.y));edge=1.-smoothstep(.80,.96,a);if(edge>0.){float d=.5-dot(v,axisZ)/(2.*z)-.0003;close=penumbra>1.5?wide(nearMap,u*.5+.5,d,shadowSize.x,${f(2*F.nearShadow)}):soft(nearMap,u*.5+.5,d,shadowSize.x*(1.+penumbra));if(edge>=1.)return close;}}
  vec3 v=p+n*.22-farCentre;vec2 u=vec2(dot(v,axisX),dot(v,axisY))/${f(F.farShadow)};vec2 a=abs(u);float away=max(a.x,a.y)>=.98?1.:soft(farMap,u*.5+.5,.5-dot(v,axisZ)/(2.*z)-.0009,shadowSize.y);return mix(away,close,edge);}\n`;
 // Reflet plan : le décor retourné sous la nappe, vu par le même œil, donc lu à la même place de l'écran.
 const PLANAR=`#ifdef RICH
uniform sampler2D planar;uniform vec2 screen;uniform float planeZ;vec4 planarAt(vec3 p,vec2 bend){if(abs(p.z-planeZ)>${f(Q.mirror.slack)})return vec4(0.);vec4 m=texture2D(planar,clamp(gl_FragCoord.xy/screen+bend,.002,.998));return vec4(dec(m.rgb,12.),m.a*(1.-smoothstep(${f(Q.mirror.slack*.5)},${f(Q.mirror.slack)},abs(p.z-planeZ))));}\n#else
vec4 planarAt(vec3 p,vec2 bend){return vec4(0.);}
#endif\n`;
 // Reflet approché du décor sur une surface lisse : quelques pas dans le champ de hauteur, couleur lue dans le cache de surface.
 const SCENE='#extension GL_OES_standard_derivatives : enable\n#define GLOW '+f(C.SiegeView219Rules.fps.glow)+'\n'+HEAD+CODE+DOME+FIELD+LAMPS+SHADE+TONE+PLANAR+`varying vec3 tint,world,local;varying vec4 trait;uniform vec3 eye;uniform vec2 shift;uniform sampler2D noise;uniform float baked,wet,fog,exposure,flash,time,rain,white,rich,gloom;\n`+Matter.GLSL+`
#ifdef RICH
 vec4 around(vec3 p,vec3 d){float t=1.1;for(int i=0;i<9;i++){vec3 q=p+d*t;vec2 u=fieldUV(q.xy);if(inField(u)<.5)break;if(q.z<height(u)-.3)return vec4(dec(texture2D(surface,u).rgb,12.),1.-smoothstep(24.,48.,t));t*=1.5;}return vec4(0.);}
#endif
 vec3 gleam(vec3 p,vec3 n,vec3 r,float rough){float e=mix(6.,420.,pow(1.-rough,2.5));vec3 sum=vec3(0.);for(int i=0;i<NL;i++){vec4 l=lampPos[i];if(l.w<=0.)break;vec3 d=l.xyz-p;float z=length(d);if(z>=l.w||dot(d,n)<0.)continue;d/=z;float fall=1.-z/l.w,cone=smoothstep(lampCone[i].z-.08,lampCone[i].z+.04,dot(normalize(-d.xy+vec2(1e-4)),lampCone[i].xy))*mix(1.,smoothstep(.5,3.,length(d.xy)),step(-1.,lampCone[i].z));vec3 q=p+d*z*.5;vec2 u=fieldUV(q.xy);if(inField(u)>.5&&q.z<height(u)-.35)continue;sum+=lampColor[i].rgb*fall*cone*pow(max(dot(r,d),0.),e)*(e+8.)*.014;}return sum;}
 void main(){vec3 e=world-eye;float dist=length(e);vec3 view=e/max(dist,.001),ng=normalize(cross(dFdx(world),dFdy(world)));if(dot(ng,view)>0.)ng=-ng;
  // Normale portée par le sommet (stable au loin, lissée sur les courbes) ; à défaut celle de la face vue.
  vec3 N=trait.xyz/127.;bool curved=trait.w<0.;int k=int(abs(trait.w)/${f(Matter.STEP)}+.5);if(dot(N,N)<.2)N=ng;else{N=normalize(N);float s=dot(N,ng);if(s<(N.z>.99?-.2:0.)){N=-N;s=-s;}if(s<.2)N=curved?normalize(N+ng*.6):N.z>.99?N:ng;}
  // Les maillages portent une ombre peinte par orientation : elle est retirée, la vraie lumière la remplace.
  float side=abs(ng.z)>.6?(ng.z>0.?1.:.5):abs(ng.y)>abs(ng.x)?(ng.y>0.?.83:.68):(ng.x>0.?.75:.6);vec3 al=pow(clamp(tint/mix(.78,side,baked),0.,1.),vec3(2.2));
  vec3 p=baked>.5?world:local;if(baked>.5&&k!=${Matter.M.rock}&&(k!=${Matter.M.earth}||N.z>.6))p.xy+=shift;vec2 ground01=world.xy+shift;vec3 T=abs(N.z)<.9995?normalize(vec3(-N.y,N.x,0.)):vec3(1.,0.,0.),B=cross(N,T);if(k==${Matter.M.grass}||k==${Matter.M.asphalt}||k==${Matter.M.earth}&&N.z>.6){T=normalize(vec3(1.,0.,0.)-N*N.x);B=cross(N,T);}
  vec2 uv=curved?vec2(p.x*.8+p.y*.9,p.z+.28*(p.x-p.y)):k==${Matter.M.grass}||k==${Matter.M.asphalt}||k==${Matter.M.earth}&&N.z>.6?p.xy:vec2(dot(p,T),dot(p,B));
  float px=.62*max(length(dFdx(world)),length(dFdy(world))),ground=9.;if(baked>.5&&N.z<.6){vec2 u=fieldUV(world.xy+N.xy*1.2);if(inField(u)>.5)ground=max(0.,world.z-height(u));}
  if(k==${Matter.M.leaf}&&dist<70.){float rim=abs(dot(N,view)),h=texture2D(matter,uv*1.7).b;if(h>rim*1.7+.34)discard;}
  mAlb=al;matterOf(k,uv,px,p,N.z,ground,local,N,rich>.5);al=mAlb;vec3 n=normalize(N-T*mSlope.x-B*mSlope.y);if(dot(n,view)>-.02)n=normalize(n-view*(dot(n,view)+.02));
  float glassy=max(-mThin,0.),thin=max(mThin,0.),rough=mRough,metal=mMetal;if(k==${Matter.M.glass})glassy=1.;
  float flat01=smoothstep(.7,.95,N.z)*(1.-glassy),pool=flat01*wet*smoothstep(.52-.2*wet,.66-.2*wet,texture2D(noise,ground01*.011).r)*baked;
  al*=mix(1.,.56,(1.-glassy)*wet*mix(.45,1.,flat01));float fibre=max(step(.1,thin),k==${Matter.M.earth}?1.:0.);rough=mix(rough,mix(.24,.66,fibre),wet*(1.-metal)*mix(.45,.8,flat01));
  vec4 gi=irradiance(world+N*1.15);float open=clamp(gi.a*1.15,0.,1.),occ=mix(.42,1.,open)*mCave,snow=0.;
  // Neige : sur ce qui regarde le ciel à découvert, par plaques puis partout ; jamais sur ce qui bouge.
  if(white>.01){float q=texture2D(noise,ground01*.017).r*.6+texture2D(noise,ground01*.13).r*.4;snow=baked*smoothstep(q-.14,q+.14,white*1.1-.08)*smoothstep(.5,.8,N.z+(texture2D(matter,uv*.7).b-.5)*.25)*smoothstep(.12,.45,gi.a)*.96;
   if(snow>.01){vec4 a=texture2D(matter,ground01*.10),b=texture2D(matter,ground01*.9);vec4 s=texture2D(matter,ground01*vec2(.33,.21)+a.rg*.12),g=texture2D(matter,ground01*3.1);float fine=1.-smoothstep(.008,.06,px);
    // Congères douces, rides de vent et grain ; les creux gardent le bleu du ciel.
    al=mix(al,mix(vec3(.47,.53,.63),vec3(.64,.67,.71),smoothstep(.22,.72,a.b*.45+s.b*.55))*(.92+.14*mix(b.b,g.b,fine*.6)),snow);n=normalize(mix(n,normalize(vec3((a.rg-.5)*-.55+(s.rg-.5)*-.34+(b.rg-.5)*-.20*(1.-smoothstep(.03,.2,px))+(g.rg-.5)*-.30*fine,1.)),snow));occ=mix(occ,mix(.6,1.,open)*(.80+.26*mix(s.b,b.b,.4)),snow);rough=mix(rough,.62,snow);metal*=1.-snow;pool*=1.-snow;glassy*=1.-snow;}}
  if(pool>.01){vec3 still=vec3(0.,0.,1.);if(rain>.02&&dist<40.){vec2 w=ground01*3.;float a=texture2D(noise,w*.09+time*.21).r-texture2D(noise,w*.09-time*.17).r;still=normalize(vec3(a,-a,1./.16)*vec3(rain,rain,1.));}n=normalize(mix(n,still,pool));rough=mix(rough,.045,pool);metal*=1.-pool;}
  float nl=max(dot(n,lightDir),0.),facing=dot(N,lightDir),cloud01=cloudShade(world.xy),sun=facing>-.05&&nl>0.?sunlight(world,N)*cloud01*smoothstep(-.05,.10,facing):0.,nv=max(dot(n,-view),.02);
  vec3 lightning=flash*vec3(1.4,1.6,2.)*(.45+.55*max(n.z,0.)),fill=gi.rgb*occ*(1.75+.55*n.z)*(1.+.9*gloom),near=lamps(world,n,.18);
  // Diffusion sous la surface : la neige arrondit l'ombre et la bleuit ; feuillage, toile et chair laissent passer un peu de contre-jour.
  float wrap=mix(nl,clamp((dot(n,lightDir)+.35)/1.35,0.,1.),snow*.7);vec3 lay=vec3(wrap*sun);
  // Peau : la lumière entre, s'étale et ressort plus loin. Le rouge va le plus loin : il adoucit le relief et déborde dans l'ombre.
  if(k==${Matter.M.skin}&&direct.g>.01){const vec3 reach=vec3(${Q.under.wrap.map(f).join()});vec3 nd=mix(vec3(dot(n,lightDir)),vec3(facing),vec3(${Q.under.smooth.map(f).join()}));float lit=facing>-.45?sunlight(world+lightDir*${f(Q.under.depth)},N)*cloud01:0.;lay=clamp((nd+reach)/(1.+reach),0.,1.)*mix(vec3(lit*lit,lit,lit),vec3(lit),step(0.,facing))*smoothstep(-.45,.05,facing);}
  vec3 diffuse=al*(1.-metal*.75)*(1.-glassy*.4),c=diffuse*(direct*lay*mix(vec3(1.),vec3(.97,.99,1.04),snow)+near+lightning),shadeC=diffuse*fill;
  if(thin>.02&&direct.g>.01){float back=clamp(-facing*.7+.45,0.,1.)*.42+.9*pow(max(dot(view,lightDir),0.),5.);if(back>.01)c+=al*vec3(1.15,1.08,.55)*thin*back*direct*sunlight(world+lightDir*(k==${Matter.M.leaf}?1.3:.35),lightDir)*cloud01*(1.-snow)*mix(.7,1.2,mCave);}
  if(rich>.5&&k==${Matter.M.leaf}&&gloom>.2)c+=al*vec3(1.15,1.05,.5)*thin*${f(Q.under.lamp)}*lamps(world,-n,0.);
  // Neige de nuit : le ciel et la lune n'y laissent qu'un bleu sourd, les lampes l'éclairent pleinement ; quelques cristaux renvoient leur éclat.
  if(snow>.01){vec3 own=c-diffuse*near;float e01=dot(own+shadeC,vec3(.3,.5,.2))*exposure;vec3 dim=mix(vec3(1.),vec3(.76,.93,1.32)*min(.075/(e01+.028),2.4),snow*gloom);c=own*dim+diffuse*near;shadeC*=dim;float sharp=1.-smoothstep(.006,.022,px);
   if(sharp>.01){vec2 i=floor(ground01*62.);float h=cell(i),w=cell(i.yx+vec2(41.,17.)),facet=pow(max(0.,1.-abs(fract(h*13.+dot(view,vec3(3.1,2.3,4.7)))-.5)*5.),2.),r=length(fract(ground01*62.)-.5);c+=snow*sharp*step(.80,w)*facet*smoothstep(.45,.1,r)*(near*2.2+direct*sun*nl*.9);}}
  // Reflets : lobe GGX du soleil, lampes, puis ciel et décor selon Fresnel et rugosité.
  vec3 f0=mix(vec3(mix(.04,.07,glassy)),al*1.4+.03,metal),rf=reflect(view,n);float a2=max(rough*rough,.0016);a2*=a2;vec3 hv=normalize(lightDir-view);float nh=max(dot(n,hv),0.),q=nh*nh*(a2-1.)+1.,kk=rough*rough*.5,fh=pow(1.-max(dot(hv,-view),0.),5.);
  if(nl>0.)c+=min(direct*sun*nl*(f0+(1.-f0)*fh)*a2/(q*q)*.25/((nl*(1.-kk)+kk)*(nv*(1.-kk)+kk)),vec3(60.));
  float gloss=1.-rough;vec3 fr=f0+(max(vec3(gloss),f0)-f0)*pow(1.-nv,5.),env=domeRaw(rf,min(5.,rough*6.5)).rgb*open;env=mix(gi.rgb*1.5*occ,env,smoothstep(-.12,.12,rf.z));
#ifdef RICH
  if(rich>.5&&rough<.34){vec4 seen=around(world+N*.4,rf);env=mix(env,seen.rgb,seen.a*smoothstep(.34,.2,rough));}
  if(rich>.5&&flat01>.5&&(pool>.02||wet>.3)){vec4 seen=planarAt(world,n.xy*.05);env=mix(env,seen.rgb,seen.a*max(pool,wet*.35));}
#endif
  shadeC=mix(shadeC,env,clamp(fr*mix(gloss,1.,max(metal*.6,pool)),0.,.95));if(rough<.6)c+=gleam(world,n,rf,rough)*fr*(1.+2.*pool);
  c+=shadeC;float share=dot(shadeC,vec3(.3,.5,.2))/max(dot(c,vec3(.3,.5,.2)),1e-4);
  // Perspective aérienne : la brume prend la couleur du ciel regardé, plafonnée pour que la horde reste lisible à contre-jour.
  float low=exp(-max(world.z-zBox.x,0.)*.02),h=1.-exp(-dist*fog*(.55+.45*low));vec3 far=domeRaw(vec3(view.xy,.09),4.5).rgb+flash*vec3(.5,.55,.7);far/=1.+max(dot(far,vec3(.3,.5,.2))*exposure-.55,0.)*1.2;c=mix(c,far,clamp(h,0.,.94));
  // Flamme peinte (teinte au-delà de 1, src/siege-view219.js) : elle éclaire d'elle-même.
  // Elle ne reçoit pas le soleil : sinon le vert sature avec le rouge et la flamme vire au jaune.
  vec3 hot=tint/mix(.78,side,baked);float burn=smoothstep(1.,1.5,hot.r);vec3 ember=pow(max(hot,0.),vec3(2.2))*GLOW/max(exposure,.05);
  // Les langues d'une flamme montent et se déchirent ; un trait de tir (volume courbe) reste plein.
  if(burn>.5&&!curved){float lick=texture2D(matter,vec2(dot(world.xy,vec2(.8,.6))*.75,world.z*.42-time*.55)).b*.65+texture2D(matter,vec2(dot(world.xy,vec2(.6,-.8))*1.7,world.z*.9-time*1.1)).b*.35;if(lick<.40)discard;ember*=mix(.35,1.5,smoothstep(.40,.66,lick))*vec3(1.,mix(.72,1.12,smoothstep(.45,.7,lick)),1.);}
  c=mix(c,ember,burn);gl_FragColor=vec4(tone(c*exposure),share*(1.-h)*(1.-burn));}`;
 // Profondeur d'abord : le nuanceur de matière ne calcule ensuite que les pixels vus. Feuillage et flammes, troués, n'y sont pas.
 const FIRST_VS=SCENE_VS.replace('attribute vec3 own;','').replace('local=own*scale;','').replace(',world,local',',world').replace('trait=skin;}','trait=skin;if(floor(abs(skin.w)/'+f(Matter.STEP)+'+.5)=='+f(Matter.M.leaf)+'||color.r>.58&&color.r>color.b*2.2)gl_Position=vec4(2.,2.,2.,1.);}');
 const FIRST='precision mediump float;void main(){gl_FragColor=vec4(0.);}';
 // Décor retourné sous le plan `planeZ` : couleur, soleil de la cascade lointaine et lumière indirecte, sans matière.
 const MIRROR_VS='attribute vec3 position,color,place,scale,dye;uniform vec3 eye;uniform vec2 angles;uniform float aspect,planeZ;varying vec3 tint,world;void main(){'+CAMERA+'vec3 at=position*scale+place,v=vec3(at.xy,2.*planeZ-at.z)-eye;float z=dot(v,forward);gl_Position=vec4(dot(v,right)*1.3/aspect,dot(v,up)*1.3,z*1.000005-.200001,z);tint=color*dye;world=at;}';
 const MIRROR='#extension GL_OES_standard_derivatives : enable\n#define GLOW '+f(C.SiegeView219Rules.fps.glow)+'\n'+HEAD+CODE+DOME+FIELD+LAMPS+SHADE+`varying vec3 tint,world;uniform vec3 eye;uniform float baked,planeZ,fog,exposure;
 void main(){if(world.z<planeZ+.04)discard;vec3 e=world-vec3(eye.xy,2.*planeZ-eye.z),n=normalize(cross(dFdx(world),dFdy(world)));float dist=length(e);vec3 view=e/max(dist,.001);if(dot(n,view)>0.)n=-n;float side=abs(n.z)>.6?(n.z>0.?1.:.5):abs(n.y)>abs(n.x)?(n.y>0.?.83:.68):(n.x>0.?.75:.6);vec3 hot=tint/mix(.78,side,baked),al=pow(clamp(hot,0.,1.),vec3(2.2));
  vec3 v=world+n*.22-farCentre;vec2 u=vec2(dot(v,axisX),dot(v,axisY))/${f(F.farShadow)};float sun=max(abs(u.x),abs(u.y))>=.98?1.:pcf(farMap,u*.5+.5,.5-dot(v,axisZ)/(2.*${f(F.shadowDepth)})-.0009,shadowSize.y);vec4 gi=irradiance(world+n*1.15);
  vec3 c=al*(direct*max(dot(n,lightDir),0.)*sun+gi.rgb*1.7+lamps(world,n,.18));c=mix(c,domeRaw(vec3(view.xy,.09),4.5).rgb,clamp(1.-exp(-dist*fog),0.,.94));c=mix(c,pow(max(hot,0.),vec3(2.2))*GLOW/max(exposure,.05),smoothstep(1.,1.5,hot.r));gl_FragColor=enc(c,12.,1.);}`;
 // Eau du relief : mêmes vagues que les vues de dessus, reflets cherchés dans le champ de hauteur puis dans le dôme du ciel.
 const WATER_VS='attribute vec3 position;attribute vec3 color;uniform vec3 eye,tones[4];uniform vec2 angles;uniform float aspect;varying vec3 world;varying float water;'+
  'void main(){float hit=0.;for(int i=0;i<4;i++){vec3 q=abs(color-tones[i]);if(max(q.x,max(q.y,q.z))<.0005)hit=1.;}water=hit;float y=angles.x,p=angles.y;vec3 right=vec3(-sin(y),cos(y),0.),forward=vec3(cos(y)*cos(p),sin(y)*cos(p),sin(p)),up=cross(right,forward)*-1.,v=position-eye;float z=dot(v,forward);world=position;gl_Position=hit>.5?vec4(dot(v,right)*1.3/aspect,dot(v,up)*1.3,z*1.000005-.200001-.002,z):vec4(0.,0.,2.,1.);}';
 const WATER='#extension GL_OES_standard_derivatives : enable\n'+HEAD+CODE+DOME+FIELD+SHADE+TONE+Water.CORE+PLANAR+`varying vec3 world;varying float water;uniform vec3 eye;uniform vec2 shift;uniform sampler2D shore;uniform vec3 shoreSize;uniform float fog,exposure,flash;
 vec4 shoreAt(vec2 p,float side){vec2 u=clamp(p/shoreSize.x,.5/shoreSize.x,1.-.5/shoreSize.x);return texture2D(shore,vec2((u.x+side)*.5,u.y));}
 void main(){vec3 e=world-eye;float dist=length(e);vec3 view=e/max(dist,.001);vec2 p=world.xy;vec4 a=shoreAt(p,0.),b=shoreAt(p,1.);
  float d=max(0.,(a.r-.5)*2.*shoreSize.y),depth=max(.04,b.r*b.r*${f(Water.rules.maxDepth)}),turbid=b.g,swell=b.b;if(a.r>.97)d=max(d,(a.g-.5)*2.*shoreSize.z);vec2 flow=(a.ba-.5)*2.*${f(Water.FLOW)};if(length(flow)<.03)flow=vec2(0.);
  // Au loin les rides passent sous le pixel : leur pente s'efface et devient de la rugosité.
  float px=length(fwidth(p)),far=smoothstep(.02,.5,px);vec4 s=swells(p+shift,flow,swell);vec2 slope=(s.xy*.5+drops(p+shift)*.55*(1.-far))*mix(1.,.32,far);vec3 n=normalize(vec3(-slope,1.));if(dot(n,view)>-.02)n=normalize(n-view*(dot(n,view)+.02));
  float cosv=clamp(dot(n,-view),0.,1.),fr=.02+.98*pow(1.-cosv,5.);fr=mix(fr,min(fr,.62),far);vec3 rf=reflect(view,n);rf.z=max(rf.z,.015);rf=normalize(rf);
  vec3 fv=world-farCentre;vec2 fu=vec2(dot(fv,axisX),dot(fv,axisY))/${f(F.farShadow)};float sun=max(abs(fu.x),abs(fu.y))>=.98?1.:soft(farMap,fu*.5+.5,.5-dot(fv,axisZ)/(2.*${f(F.shadowDepth)})-.0009,shadowSize.y);vec4 gi=irradiance(world+vec3(0.,0.,1.1));vec3 sky=gi.rgb*2.1*mix(.6,1.,clamp(gi.a,0.,1.)),light=direct*max(lightDir.z,0.)*sun+sky+flash*vec3(1.4,1.6,2.);
  // Fond réfracté, atténué le long du trajet réel, avec les caustiques du soleil.
  vec3 rr=refract(view,n,.75);float down=max(-rr.z,.25),path=min(depth/down,30.);vec2 under=p+shift+rr.xy/down*depth;vec3 k=absorb(turbid);
  vec3 c=bottom(under,turbid,swell)*(light+direct*sun*caustic(under,depth)*1.6*(1.-far))*exp(-k*(path+depth*.8))+scatter(turbid,swell)*light*.72*(1.-exp(-k*path*1.4))*(1.+.5*s.z*swell);
  // Reflet : décor proche par pas croissants, sinon le ciel ; plus flou quand l'eau est agitée ou lointaine.
  vec3 mirror=domeRaw(rf,mix(.6,3.6,clamp(swell*.5+far*.7+wind*.2,0.,1.))).rgb;float t=${f(Water.rules.fps.start)};vec3 last=world;
  for(int i=0;i<${Water.rules.fps.steps};i++){vec3 q=world+rf*t;vec2 u=fieldUV(q.xy);if(inField(u)<.5)break;float h=height(u);if(q.z<h-.25-zBox.y/255.){vec3 mid=(q+last)*.5;vec2 v=fieldUV(mid.xy);vec2 w=mid.z<height(v)?v:u;vec3 seen=dec(texture2D(surface,w).rgb,12.);mirror=mix(seen,mirror,smoothstep(30.,58.,t));break;}last=q;t*=${f(Water.rules.fps.growth)};}
  vec4 seen=planarAt(world,n.xy*mix(.09,.03,clamp(dist/40.,0.,1.)));mirror=mix(mirror,seen.rgb,seen.a*(1.-far*.6)*(1.-smoothstep(.5,1.,swell)*.5));c=mix(c,mirror,fr*(1.-ice*.7));
  float gloss=mix(700.,60.,clamp(far+swell*.35,0.,1.));c+=direct*sun*pow(max(dot(rf,lightDir),0.),gloss)*mix(7.,1.1,far)*(1.-ice*.6);
  float w=foam(p+shift,d,flow,swell,s)*(1.-.6*far);c=mix(c,vec3(.62,.67,.67)*light,w*.92);
  if(ice>.01){float solid;vec3 q=iceLook(p+shift,solid);c=mix(c,q*light*.8,solid*.8);}
  float low=exp(-max(world.z-zBox.x,0.)*.02),h=1.-exp(-dist*fog*(.55+.45*low));vec3 air=domeRaw(vec3(view.xy,.09),4.5).rgb+flash*vec3(.5,.55,.7);air/=1.+max(dot(air,vec3(.3,.5,.2))*exposure-.55,0.)*1.2;// Au bord de la carte la nappe se perd dans l'air au lieu de s'arrêter net.
  vec2 rim=min(p,shoreSize.x-p);c=mix(c,air,clamp(max(h,1.-smoothstep(0.,16.,min(rim.x,rim.y))),0.,1.));
  gl_FragColor=vec4(tone(c*exposure),0.);}`;
 const VIEW='uniform vec2 angles;uniform float aspect;vec3 look(vec2 uv){vec2 q=uv*2.-1.;float y=angles.x,p=angles.y;vec3 right=vec3(-sin(y),cos(y),0.),forward=vec3(cos(y)*cos(p),sin(y)*cos(p),sin(p)),up=cross(right,forward)*-1.;return normalize(forward+right*q.x*aspect/1.3+up*q.y/1.3);}\n';
 const BACK=HEAD+CODE+DOME+TONE+VIEW+`varying vec2 uv;uniform vec3 sun,moon,direct;uniform float exposure,stars,flash,isSun,fog,texel;
 // Le ciel est calculé avec un décalage de trame : quatre lectures voisines l'effacent, sans perdre le contour des nuages.
 vec4 calm(vec3 d){vec2 u=domeUV(d);vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 e=u+texel*(i==0?vec2(-.45,-1.05):i==1?vec2(1.05,-.45):i==2?vec2(.45,1.05):vec2(-1.05,.45));vec4 a=texture2D(domeA,e),b=texture2D(domeB,e);s+=vec4(mix(dec(a.rgb,20.),dec(b.rgb,20.),domeMix),mix(a.a,b.a,domeMix));}return s*.25;}
 float h3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
 void main(){vec3 d=look(uv);vec4 s=calm(vec3(d.xy,max(d.z,.0)));vec3 c=s.rgb;float clear=s.a*smoothstep(-.01,.05,d.z);
  if(stars>.02){vec3 q=d*190.,i=floor(q);float r=h3(i);if(r>.9965){float g=length(fract(q)-.5);c+=clear*stars*vec3(.75,.85,1.)*smoothstep(.42,.05,g)*(r-.9965)*170.;}
   float m=dot(d,moon);float disc=smoothstep(.99965,.99975,m);c+=clear*stars*(vec3(.95,.98,1.)*disc*3.+vec3(.10,.13,.18)*pow(max(m,0.),900.));}
  float m=dot(d,sun);c+=clear*isSun*direct*(smoothstep(.99988,.99994,m)*14.+pow(max(m,0.),1800.)*1.3+pow(max(m,0.),90.)*.05);
  c+=flash*vec3(.9,1.,1.3)*(.35+.65*(1.-s.a));c=mix(domeRaw(vec3(d.xy,.05),4.).rgb,c,smoothstep(-.04,.05+fog*8.,d.z));gl_FragColor=vec4(tone(c*exposure),0.);}`;
 // Pluie proche : filets en coordonnées angulaires, donc fixes dans le monde quand le regard tourne.
 const RAIN=HEAD+VIEW+`varying vec2 uv;uniform float rain,time,wind,bright;float h1(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec3 d=look(uv);float az=atan(d.y,d.x),el=d.z/max(length(d.xy),.25),a=0.;for(int i=0;i<3;i++){float k=float(i),n=90.+k*70.;vec2 q=vec2(az*n+el*wind*n*.16,el*(2.4+k*1.3)+time*(6.5-k*1.2));float col=floor(q.x);float o=h1(vec2(col,k)),row=floor(q.y+o*7.);float on=step(1.-rain*.62,h1(vec2(col*1.7,row+k*31.)));
   float x=abs(fract(q.x)-.5),y=fract(q.y+o*7.);a+=on*smoothstep(.16,.0,x)*smoothstep(0.,.35,y)*smoothstep(1.,.75,y)*(.34-k*.08);}
  gl_FragColor=vec4(bright*vec3(.86,.93,1.)*clamp(a,0.,.5)*(1.-smoothstep(.8,.99,abs(d.z))),0.);}`;

 // Flocons proches : cases en coordonnées angulaires, comme les filets de pluie ; un nombre entier de cases par tour, donc sans
 // couture. Dérive : chemin déjà parcouru par le vent, plus rapide pour les couches proches. Partagé avec la vue d'origine.
 // Un flocon ajoute sa lumière (mélange « écran » : sortie prémultipliée) : il n'assombrit donc jamais ce qu'il recouvre.
 // `lit` : rendu avancé, chaque couche prend en plus la lumière des lampes à l'endroit où elle tombe.
 const FLAKES=(layers,lit=false)=>(lit?HEAD+CODE+FIELD+LAMPS+'uniform vec3 eye;uniform float exposure;\n':'')+`#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
`+VIEW+`varying vec2 uv;uniform float snow,time,${lit?'gust':'drift'},bright;float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
 void main(){vec3 d=look(uv);float turn=atan(d.y,d.x)/6.2831853,el=d.z/max(length(d.xy),.25);vec3 sum=vec3(0.);for(int i=0;i<${layers};i++){float k=float(i),n=72.+k*54.;vec2 q=vec2((turn-${lit?'gust':'drift'}*(3.-k))*n,el*n/6.2831853+time*${f(R.snow.fps.fall)});vec2 cell=vec2(mod(floor(q.x),n),floor(q.y)+k*97.);
   float o=h1(cell),s=h1(cell+11.7),r=.045+.05*s;vec2 c=vec2(.5+.3*sin(time*.9+o*40.),.25+.5*s);float a=step(1.-.2-.6*snow,o)*smoothstep(r,r*.35,length(fract(q)-c))*(.85-k*.2);if(a<.004)continue;vec3 glow=bright*vec3(.93,.97,1.);${lit?'glow+=min(lamps(eye+d*(3.+k*5.),-d,1.)*exposure*.5,vec3(.26));':''}sum+=min(glow,1.)*a;}
  gl_FragColor=vec4(clamp(sum,0.,.9)*(1.-smoothstep(.8,.99,abs(d.z))),0.);}`;
 // Réglages d'une chute de neige pour ce nuanceur : lecture du ciel seulement.
 const fall=(a,time,still)=>({snow:a.snow,time,drift:still?0:((a.drift[0]*R.snow.fps.drift)%1+1)%1,bright:.13+.82*a.day});

 // Fumée et poussière (src/siege-view219.js) : volumes doux face à l'œil. Leur relief vient d'une sphère érodée par le bruit ;
 // leur lumière est celle de la scène (ciel et rebonds, brume ; soleil occulté et lampes calculés une fois par volume).
 const SMOKE=HEAD+CODE+DOME+FIELD+TONE+`varying vec3 middle,world,tint,right,up,forward;varying vec2 q;varying float radius;varying vec4 matter,received;uniform vec3 eye;uniform sampler2D noise;uniform float fog,exposure,flash,time;
 void main(){float r2=dot(q,q);if(r2>=1.)discard;vec2 s=vec2(matter.z*7.3,matter.z*3.1);float grain=texture2D(noise,q*.035+s+time*.0011).r*.62+texture2D(noise,q*.09-s+time*.0017).r*.38,a=matter.x*smoothstep(.12,.95,(1.-r2)*1.35-grain*.72);
  vec3 e=world-eye;float dist=length(e);vec3 view=e/max(dist,.001);a*=smoothstep(0.,radius*.6,world.z-matter.w)*smoothstep(.6,3.5,dist);if(a<.004)discard;
  vec3 n=normalize(right*q.x+up*q.y-forward*sqrt(1.-r2)+vec3(grain-.5)*.9);float mu=dot(view,lightDir),wrap=clamp(dot(n,lightDir)*.5+.5,0.,1.);
  vec4 gi=irradiance(middle+n*radius*.5);vec3 c=tint*(direct*received.x*(wrap*.62+.9*pow(max(mu,0.),6.))+gi.rgb*(1.5+.6*n.z)+received.yzw*(.8-.2*n.z)+flash*vec3(1.,1.15,1.4));
  // Lueur du foyer : le bas de la colonne, vu par en dessous, rougeoie ; plus présente de nuit car l'exposition s'ouvre.
  c+=vec3(1.,.34,.06)*matter.y*matter.y*(.6-.4*n.z)*smoothstep(.2,.8,grain)*.36/max(exposure,.35);
  float low=exp(-max(world.z-zBox.x,0.)*.02),h=1.-exp(-dist*fog*(.55+.45*low));vec3 far=domeRaw(vec3(view.xy,.09),4.5).rgb+flash*vec3(.5,.55,.7);far/=1.+max(dot(far,vec3(.3,.5,.2))*exposure-.55,0.)*1.2;c=mix(c,far,clamp(h,0.,.94));
  gl_FragColor=vec4(tone(c*exposure),a);}`;

 // Morceaux partagés avec les nuanceurs instanciés.
 const CHUNKS={HEAD:HEAD+CODE,DOME,FIELD,LAMPS,SHADE,TONE};

 // --- Données pures, vérifiables sans carte graphique ------------------------------------------------
 // Champ de hauteur coloré (RVBA, hauteur dans A) d'une fenêtre carrée de `F.window` mètres.
 function buildField(boxes,relief,origin){
  const N=F.window,h=new Float32Array(N*N).fill(-1e6),rgb=new Uint8Array(N*N*3),soil=new Uint8Array(N*N),S=Inst.SOIL,M=Matter.M;
  const paint=(x0,y0,x1,y1,z,r,g,b,kind)=>{const ax=Math.max(0,Math.ceil(x0-origin[0]-.5)),ay=Math.max(0,Math.ceil(y0-origin[1]-.5)),bx=Math.min(N,Math.ceil(x1-origin[0]-.5)),by=Math.min(N,Math.ceil(y1-origin[1]-.5));
   for(let y=ay;y<by;y++)for(let x=ax;x<bx;x++){const i=y*N+x;if(z<h[i])continue;h[i]=z;soil[i]=kind;rgb[i*3]=r;rgb[i*3+1]=g;rgb[i*3+2]=b;}};
  // Couleur rangée linéarisée puis en racine : le nuanceur la remet au carré.
  const code=v=>Math.round(Math.sqrt(Math.pow(clamp(v,0,1),2.2))*255);
  // Relevé réel (matière connue de chaque face) : la vraie forme de la face, à sa vraie hauteur. Un mur en biais n'emplit pas la
  // rue qu'il borde, et seul un sol d'herbe porte de l'herbe.
  const slant=(d,i,x0,y0,x1,y1,kind)=>{
   const ax=Math.max(0,Math.ceil(x0-origin[0]-.5)),ay=Math.max(0,Math.ceil(y0-origin[1]-.5)),bx=Math.min(N,Math.ceil(x1-origin[0]-.5)),by=Math.min(N,Math.ceil(y1-origin[1]-.5)),r=code(d[i+3]),g=code(d[i+4]),b=code(d[i+5]),own=isWater(d,i+3)?S.water:kind===M.grass?S.grass:0;
   for(let k=i;k<i+36;k+=18){const X=d[k]-origin[0]-.5,Y=d[k+1]-origin[1]-.5,ux=d[k+6]-d[k],uy=d[k+7]-d[k+1],vx=d[k+12]-d[k],vy=d[k+13]-d[k+1],q=ux*vy-uy*vx;if(Math.abs(q)<1e-4)continue;
    for(let y=ay;y<by;y++)for(let x=ax;x<bx;x++){const px=x-X,py=y-Y,u=(px*vy-py*vx)/q,v=(ux*py-uy*px)/q;if(u<-1e-6||v<-1e-6||u+v>1+1e-6)continue;const z=d[k+2]+u*(d[k+8]-d[k+2])+v*(d[k+14]-d[k+2]),j=y*N+x;if(z<h[j])continue;h[j]=z;soil[j]=own;rgb[j*3]=r;rgb[j*3+1]=g;rgb[j*3+2]=b;}}};
  // Un tablier de pont (`hung`) n'est pas un bloc plein : il ne remplit pas le champ jusqu'à l'eau.
  if(relief){const d=relief.data;for(let i=0;i+36<=relief.length;i+=36){if(relief.hung?.[i/36])continue;let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z=0,low=1e9,high=-1e9;for(let k=0;k<6;k++){const x=d[i+k*6],y=d[i+k*6+1],t=d[i+k*6+2];if(t<low)low=t;if(t>high)high=t;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;z+=d[i+k*6+2]/6;}
    if(x1<=x0||y1<=y0||x1<origin[0]||y1<origin[1]||x0>origin[0]+N||y0>origin[1]+N)continue;
    if(relief.kind){slant(d,i,x0,y0,x1,y1,relief.kind[i/36]);continue;}paint(x0,y0,x1,y1,z,code(d[i+3]),code(d[i+4]),code(d[i+5]),isWater(d,i+3)?S.water:high-low<.25&&Matter.soilOf(d[i+3],d[i+4],d[i+5])===M.grass?S.grass:0);}}
  for(const {box,tint}of boxes){if(box.w<.5||box.h<.5)continue;paint(box.x,box.y,box.x+box.w,box.y+box.h,box.z+box.d,code(tint[0]),code(tint[1]),code(tint[2]),box.d<.4&&box.w>20&&box.h>20&&Matter.guess(tint,box)===M.grass?S.grass:0);}
  let min=1e6,max=-1e6;for(const v of h)if(v>-1e5){if(v<min)min=v;if(v>max)max=v;}if(min>max){min=0;max=0;}
  const span=Math.max(12,max-min+4),data=new Uint8Array(N*N*4),dirt=[code(.27),code(.31),code(.23)];
  for(let i=0;i<N*N;i++){const none=h[i]<-1e5;for(let k=0;k<3;k++)data[i*4+k]=none?dirt[k]:rgb[i*3+k];data[i*4+3]=none?0:Math.round((h[i]-min)/span*255);}
  return{data,min,span,origin:origin.slice(),soil,top:h};
 }
 // Une face d'eau se reconnaît à sa couleur, posée telle quelle par `terrain-fps217.js`.
 const TONES=Object.values(Terrain?.WATER_RGB||{});
 const isWater=(d,i)=>TONES.some(c=>Math.abs(d[i]-c[0])<5e-4&&Math.abs(d[i+1]-c[1])<5e-4&&Math.abs(d[i+2]-c[2])<5e-4);
 // Relief découpé en carrés : envoi progressif du plus proche au plus lointain, tracé des seuls carrés dans le champ.
 function chunkRelief(relief,eye){
  const size=F.terrainChunk,groups=new Map(),d=relief.data,quad=36;
  for(let i=0;i+quad<=relief.length;i+=quad){const cx=Math.floor((d[i]+d[i+12])/2/size),cy=Math.floor((d[i+1]+d[i+13])/2/size),key=cx+','+cy;let list=groups.get(key);if(!list)groups.set(key,list={x:(cx+.5)*size,y:(cy+.5)*size,quads:[]});list.quads.push(i);}
  const chunks=[...groups.values()].sort((a,b)=>Math.hypot(a.x-eye.x,a.y-eye.y)-Math.hypot(b.x-eye.x,b.y-eye.y)||a.x-b.x||a.y-b.y),data=new Float32Array(relief.length-relief.length%quad),kinds=relief.kind?new Uint8Array(data.length/quad):null,own=relief.own?new Float32Array(data.length/2):null;
  let at=0;for(const c of chunks){c.first=at/6;c.water=false;let z0=1e9,z1=-1e9,flat=size*.75;for(const i of c.quads){if(isWater(d,i+3)){c.water=true;c.level=d[i+2];}data.set(d.subarray(i,i+quad),at);if(kinds)kinds[at/quad]=relief.kind[i/quad];if(own)own.set(relief.own.subarray(i/2,i/2+18),at/2);at+=quad;for(let k=2;k<quad;k+=6){z0=Math.min(z0,d[i+k]);z1=Math.max(z1,d[i+k]);flat=Math.max(flat,Math.abs(d[i+k-2]-c.x),Math.abs(d[i+k-1]-c.y));}}c.count=c.quads.length*6;c.z=(z0+z1)/2;c.radius=Math.hypot(flat,flat,(z1-z0)/2);delete c.quads;}
  return{data,chunks,own,range:relief.range||F.terrainRange,vertices:at/6,skin:Matter.terrainSkin(data,kinds)};
 }
 function inView(c,eye,yaw,pitch,aspect){
  const dx=c.x-eye.x,dy=c.y-eye.y,dz=c.z-eye.z,cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
  const z=dx*cy*cp+dy*sy*cp+dz*sp,x=-dx*sy+dy*cy,up=-(dx*cy+dy*sy)*sp+dz*cp;if(z<-c.radius)return false;
  const tx=aspect/1.3,ty=1/1.3;return Math.abs(x)<=z*tx+c.radius*Math.hypot(1,tx)&&Math.abs(up)<=z*ty+c.radius*Math.hypot(1,ty);
 }
 // Niveaux de détail d'un gisement : la silhouette d'origine (tronc et houppier) est toujours contenue dans le modèle.
 function nodeBoxes(node,x,y,z,distance){
  const h=k=>A.hash(node.id|0,k,219),box=(a,b,c,w,l,d,tint)=>({box:{x:x+a-w/2,y:y+b-l/2,z:z+c,w,h:l,d},tint});
  if(node.type==='wood'){
   const bark=[.35,.27,.17],leaf=k=>{const v=.88+h(k)*.3;return[.18*v,.28*v,.16*v];},tall=.9+h(1)*.35;
   if(distance>F.detail.far)return[box(0,0,0,1.5,1.5,3.9*tall,leaf(2))];
   const list=[box(0,0,0,.26,.26,2.5,bark),box(0,0,1.7,1.7,1.7,1.5*tall,leaf(2)),box((h(3)-.5)*.5,(h(4)-.5)*.5,1.7+1.3*tall,1.15,1.15,1.3*tall,leaf(5))];
   if(distance<=F.detail.near)for(let k=0;k<4;k++){const a=k*Math.PI/2+h(6+k)*1.2,s=.75+h(12+k)*.5;list.push(box(Math.cos(a)*.75,Math.sin(a)*.75,1.75+h(18+k)*1.1,s,s,s*.85,leaf(24+k)));}
   return list;
  }
  const stone=k=>{const v=.85+h(k)*.3;return[.40*v,.42*v,.34*v];};
  if(distance>F.detail.near)return[box(0,0,0,1,1,.7,stone(1))];
  return[box(0,0,0,.95,.8,.62,stone(1)),box((h(2)-.5)*.6,(h(3)-.5)*.6,0,.7,.7,.85,stone(4)),box((h(5)-.5)*1.1,(h(6)-.5)*1.1,0,.45,.5,.38,stone(7))];
 }
 // Lampes de la carte (lecture de la garde de nuit), les plus proches de l'affût d'abord.
 function lampList(g,view,floorAt,max=F.lights){
  let list=[];try{list=g.nightwatch?.sources?.(false)||[];}catch{list=[];}
  const night=1-A.read(g).day;
  return list.filter(l=>l.id!=='ambient-player'&&Number.isFinite(l.x)&&Number.isFinite(l.y)&&l.r>0).map(l=>({l,d:Math.hypot(l.x/TILE-view.x,l.y/TILE-view.y)})).sort((a,b)=>a.d-b.d||String(a.l.id).localeCompare(String(b.l.id))).slice(0,max).map(({l})=>{
   const c=/^#[0-9a-f]{6}$/i.test(l.color||'')?[1,3,5].map(i=>(parseInt(l.color.slice(i,i+2),16)/255)**2.2):l.fire?[1,.42,.12]:[1,.72,.40],power=l.power219??(l.fire?3.2:l.z?30:2.6)*(.25+.75*night),x=l.x/TILE,y=l.y/TILE;
   return{pos:[x,y,floorAt(l.x,l.y)+(l.height219??(l.z||(l.fire?1.2:3.4))),(l.z?Math.hypot(l.r/TILE,l.z):l.r/TILE)*1.25],color:c.map(v=>v*power),fire:Boolean(l.fire),cone:l.half<Math.PI?[Math.cos(l.angle),Math.sin(l.angle),Math.cos(l.half)]:[1,0,-2]};
  });
 }
 // Soleil au cœur d'un volume : même marche que `fieldSun`, dans le champ de hauteur gardé en mémoire, puis ombre des nuages.
 function sunAt(info,a,p){
  const N=F.window,z0=p.z+p.r*.3;let t=1.4;
  for(let i=0;i<10;i++,t*=1.45){const x=Math.floor(p.x+a.light[0]*t-info.origin[0]),y=Math.floor(p.y+a.light[1]*t-info.origin[1]);if(x<0||y<0||x>=N||y>=N)break;if(z0+a.light[2]*t<info.data[(y*N+x)*4+3]/255*info.span+info.min)return 0;}
  return 1-.86*A.shadowAt(a,p.x,p.y);
 }
 function lampAt(list,p){const sum=[0,0,0];for(const {pos,color,cone} of list){const dx=pos[0]-p.x,dy=pos[1]-p.y,r=Math.hypot(dx,dy,pos[2]-p.z);if(r>=pos[3])continue;const flat=Math.hypot(dx,dy)||1,c=clamp(((-dx*cone[0]-dy*cone[1])/flat-cone[2]+.08)/.12,0,1),k=(1-r/pos[3])**2*c*.7;for(let i=0;i<3;i++)sum[i]+=color[i]*k;}return sum;}
 // Part de ciel vue d'un point (0 à 1), dans le champ de hauteur gardé en mémoire : douze directions, jusqu'à `adapt.reach` mètres.
 function openAt(info,x,y,z){
  const N=F.window;let sum=0;for(let k=0;k<12;k++){const c=Math.cos(k*Math.PI/6),s=Math.sin(k*Math.PI/6);let m=0;for(let t=1;t<F.adapt.reach;t+=1.5){const i=Math.floor(x+c*t-info.origin[0]),j=Math.floor(y+s*t-info.origin[1]);if(i<0||j<0||i>=N||j>=N)break;m=Math.max(m,(info.top[j*N+i]-z)/t);}sum+=1-m/Math.hypot(1,m);}
  return sum/12;
 }
 // Soleil reçu alentour (0 à 1) : l'œil et quatre points à six mètres. En plein soleil, la pupille reste fermée.
 const lit01=(info,eye,a)=>{if(!a.isSun||a.light[2]<=.02||a.direct[1]<=.02)return 0;let n=0;for(const[x,y]of [[0,0],[6,0],[-6,0],[0,6],[0,-6]])n+=sunAt(info,a,{x:eye[0]+x,y:eye[1]+y,z:eye[2],r:0});return n/5;};
 const adaptOf=(open,day)=>{const t=clamp((F.adapt.open-open)/(F.adapt.open-F.adapt.shut),0,1);return 1+(F.adapt.gain-1)*t*t*(3-2*t)*day;};
 const exposureOf=a=>{const key=Math.max(0,a.light[2])*(a.direct[1])*(1-.7*Math.max(0,a.cover-.5)*2*.8)*.32+a.ambient[1]*.9;return clamp(.74*(.17+.83*a.day)/(key+.16),.12,1.05);};

 // Points lumineux `[x,y,z,r,v,b,rayon]` : lampes allumées (un faisceau ne brille que vers qui le regarde) et départs de tir réels.
 function lampGlints(g,scene,view,exposure){
  const out=[],K=Q.lamps,night=1-A.read(g).day;
  if(night>.05)for(const l of lampList(g,view,scene.floorAt,K.max)){if(l.fire)continue;const top=Math.max(...l.color,1e-3),d=[view.x-l.pos[0],view.y-l.pos[1]],n=Math.hypot(...d)||1,see=l.cone[2]>-1?.12+.88*clamp(((d[0]*l.cone[0]+d[1]*l.cone[1])/n-l.cone[2]+.1)/.3,0,1):1,k=K.power*night*see/top;out.push(...l.pos.slice(0,3),...l.color.map(v=>v*k),K.halo);}
  // Départ de tir : force, graine de la forme et taille négative, qui choisit la flamme dans le nuanceur.
  for(const [x,y,z,force,seed]of scene.flashes||[])out.push(x,y,z,Q.muzzle.power*force,seed,0,-Q.muzzle.size);
  return out;
 }

 // --- Chaîne de rendu ----------------------------------------------------------------------------------
 function create(gl,settings={}){
  if(!gl.getExtension||!gl.getExtension('OES_standard_derivatives'))return null;
  // Un rendu logiciel (sans carte graphique) garde la vue d'origine, sauf demande explicite de qualité élevée.
  if(settings.quality!=='high'){const info=gl.getExtension('WEBGL_debug_renderer_info'),name=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||'');if(/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name))return null;}
  const dome=settings.quality==='high'?F.domeHigh:F.dome;const highp=gl.getShaderPrecisionFormat?.(gl.FRAGMENT_SHADER,gl.HIGH_FLOAT);if(highp&&highp.precision<23)return null;
  if((gl.getParameter?.(gl.MAX_TEXTURE_IMAGE_UNITS)||8)<9)return null;
  const owned=[],keep=(kind,o)=>{if(!o)throw Error('Ressource graphique refusée.');owned.push([kind,o]);return o;};
  // Les attributs restent actifs dans le contexte : libérés de leur tampon, ils bloqueraient tous les tracés de la vue d'origine.
  function dispose(){try{for(let i=0;i<8;i++)gl.disableVertexAttribArray(i);}catch{/* contexte déjà perdu */}for(const [kind,o]of owned.splice(0))try{gl['delete'+kind](o);}catch{/* contexte déjà perdu */}}
  function program(vs,fs){
   const p=keep('Program',gl.createProgram()),parts=[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].map(([type,source])=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(p,s);return s;});
   gl.linkProgram(p);const ok=gl.getProgramParameter(p,gl.LINK_STATUS),why=ok?'':parts.map(s=>gl.getShaderInfoLog(s)).join(' ')+gl.getProgramInfoLog(p);for(const s of parts)gl.deleteShader(s);
   if(!ok)throw Error('Nuanceur refusé : '+why);
   const memo=new Map(),at=name=>{if(!memo.has(name))memo.set(name,gl.getUniformLocation(p,name));return memo.get(name);};
   const slots=new Map(),attr=n=>{if(!slots.has(n))slots.set(n,gl.getAttribLocation(p,n));return slots.get(n);};
   return{p,at,attr,use(){gl.useProgram(p);},f1:(n,v)=>gl.uniform1f(at(n),v),f2:(n,a,b)=>gl.uniform2f(at(n),a,b),f3:(n,v)=>gl.uniform3f(at(n),v[0],v[1],v[2]),f4:(n,a,b,c,d)=>gl.uniform4f(at(n),a,b,c,d),
    tex(n,t,unit){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.uniform1i(at(n),unit);}};
  }
  function texture(w,h,{data=null,format=gl.RGBA,type=gl.UNSIGNED_BYTE,filter=gl.LINEAR,wrap=gl.CLAMP_TO_EDGE,mips=false}={}){
   const t=keep('Texture',gl.createTexture());gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,format,w,h,0,format,type,data);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mips?gl.LINEAR_MIPMAP_LINEAR:filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,filter);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);if(mips&&data)gl.generateMipmap(gl.TEXTURE_2D);return t;
  }
  function target(w,h,options={}){
   const extra=[],t=texture(w,h,options),fb=keep('Framebuffer',gl.createFramebuffer());gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
   if(options.depth){const rb=keep('Renderbuffer',gl.createRenderbuffer());gl.bindRenderbuffer(gl.RENDERBUFFER,rb);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rb);extra.push(['Renderbuffer',rb]);}
   const depth=options.depthTexture?texture(w,h,{format:gl.DEPTH_COMPONENT,type:gl.UNSIGNED_INT,filter:gl.NEAREST}):null;if(depth){gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);extra.push(['Texture',depth]);}
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Cible de rendu refusée.');
   gl.viewport(0,0,w,h);gl.clearColor(options.clear??0,options.clear??0,options.clear??0,options.clear??0);gl.clear(gl.COLOR_BUFFER_BIT);return{t,fb,w,h,depth,extra};
  }
  // Neuf textures pour l'image, onze avec le reflet plan et celui du décor proche (palier élevé).
  const ceiling=settings.quality==='high'?2:1,rich=ceiling===2&&(gl.getParameter?.(gl.MAX_TEXTURE_IMAGE_UNITS)||8)>=12;let void0,staticSkin,staticOwn,dynamicSkin,dynamicOwn,terrainSkin,lampBuffer,terrainOwn;
  const extend=source=>rich?source.replace(': enable\n',': enable\n#define RICH\n'):source;
  let P,post=null,reliefMap=null,quad,noise,field,surface,volume,domes,cloud,staticBuffer,dynamicBuffer,terrainBuffer,near=null,far=null;
  try{
   P={sky:program(QUAD,SKY),surface:program(QUAD,SURFACE),volume:program(QUAD,VOLUME),shadow:program(SHADOW_VS,SHADOW_FS),scene:program(SCENE_VS,extend(SCENE)),back:program(QUAD,BACK),rain:program(QUAD,RAIN)};
   try{P.first=program(FIRST_VS,FIRST);}catch(error){if(settings.strict)throw error;P.first=null;}
   if(rich){try{P.mirror=program(MIRROR_VS,MIRROR);}catch(error){if(settings.strict)throw error;P.mirror=null;}}
   try{post=Post.create(gl,{program:source=>program(QUAD,source),target,release,fill,chunks:{HEAD:HEAD+CODE,FIELD,SHADE,LAMP_LIST}},ceiling);if(post)P.lamp=program(Post.LAMP_VS,Post.LAMP);}catch(error){if(settings.strict)throw error;post=null;}
   // L'eau est un ajout : si ce nuanceur est refusé, le relief garde ses faces d'eau unies.
   if(TONES.length===4)try{P.water=program(WATER_VS,extend(WATER));}catch(error){if(settings.strict)throw error;P.water=null;}
   quad=keep('Buffer',gl.createBuffer());gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
   [staticBuffer,dynamicBuffer,terrainBuffer]=[0,0,0].map(()=>keep('Buffer',gl.createBuffer()));
   // Bruit 256² : G est R décalé de (37, 17), ce qui donne un bruit à trois dimensions en une lecture.
   const n=new Uint8Array(65536*4);for(let i=0;i<65536;i++)n[i*4]=Math.floor(A.hash(i&255,i>>8,2190)*256);for(let i=0;i<65536;i++){n[i*4+1]=n[((((i>>8)+17)&255)*256+((i+37)&255))*4];n[i*4+3]=255;}
   noise=texture(256,256,{data:n,wrap:gl.REPEAT,mips:true});reliefMap=texture(Q.detail.size,Q.detail.size,{data:Matter.detail(),wrap:gl.REPEAT,mips:true});
   const sharp=gl.getExtension('EXT_texture_filter_anisotropic');if(sharp)gl.texParameteri(gl.TEXTURE_2D,sharp.TEXTURE_MAX_ANISOTROPY_EXT,4);
   void0=texture(1,1,{data:new Uint8Array(4)});[staticSkin,staticOwn,dynamicSkin,dynamicOwn,terrainSkin,lampBuffer,terrainOwn]=[0,0,0,0,0,0,0].map(()=>keep('Buffer',gl.createBuffer()));
   field=texture(F.window,F.window,{filter:gl.NEAREST});
   surface=target(F.window,F.window);volume=target(F.volume*F.slices,F.volume);domes=[0,1,2].map(()=>target(dome,dome,{mips:true}));
  }catch(error){dispose();if(settings.strict)throw error;return null;}
  const maker=root.DeadwallDisplayQuality153,governor=settings.quality==='high'||!maker?null:maker.create(2);
  let tier=ceiling,linear=0,frame=0,strip=0,ready=0,generation=0,phase=0,cloudSeed=null,fieldKey=0,fieldAt=null,fieldInfo=null,relief=null,uploaded=0,staticCount=0,staticCapacity=0,dynamicCapacity=0,farState=null,lastMs=null,drawnChunks=0,slow=0,late=0,lean=false,leap=false,titans=false,puffs=0,smokeBuffer=null,pupil=0,shore=null,shoreOf=null,shoreData=null,edges=null,edgesOf=null,meadow=null,meadowOf='',tufts=0,grainsDrawn=0,crowded=0,shoreSize=null,waves=null,waterChunks=0,mirror=null,mirrored=0,passes=0,skinOf=null,capacities={};
  const blend=(on)=>{on?gl.enable(gl.BLEND):gl.disable(gl.BLEND);};
  function fill(pr){gl.bindBuffer(gl.ARRAY_BUFFER,quad);const a=pr.attr('corner');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);gl.drawArrays(gl.TRIANGLES,0,3);}
  const ONCE=[['place',0],['scale',1],['dye',1]];
  function bind(pr,buffer,withColor){for(const [n,v]of ONCE){const i=pr.attr(n);if(i>=0){gl.disableVertexAttribArray(i);gl.vertexAttrib3f(i,v,v,v);}}gl.bindBuffer(gl.ARRAY_BUFFER,buffer);const p=pr.attr('position');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,3,gl.FLOAT,false,24,0);if(withColor){const c=pr.attr('color');gl.enableVertexAttribArray(c);gl.vertexAttribPointer(c,3,gl.FLOAT,false,24,12);}}
  // Matière et repère propre : tampons parallèles à celui des sommets ; absents, la valeur constante dit « sans marque ».
  function dressed(pr,skin,own){const a=pr.attr('skin'),b=pr.attr('own');if(a>=0){gl.bindBuffer(gl.ARRAY_BUFFER,skin);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,4,gl.BYTE,false,4,0);}
   if(b>=0){if(own){gl.bindBuffer(gl.ARRAY_BUFFER,own);gl.enableVertexAttribArray(b);gl.vertexAttribPointer(b,3,gl.FLOAT,false,12,0);}else{gl.disableVertexAttribArray(b);gl.vertexAttrib3f(b,0,0,0);}}}
  function put(key,buffer,data,length){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);if(!(capacities[key]>=data.byteLength)){capacities[key]=data.byteLength;gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);}if(length)gl.bufferSubData(gl.ARRAY_BUFFER,0,data.subarray(0,length));}
  function send(buffer,mesh,capacity){gl.bindBuffer(gl.ARRAY_BUFFER,buffer);if(mesh.data.byteLength>capacity){capacity=mesh.data.byteLength;gl.bufferData(gl.ARRAY_BUFFER,capacity,gl.DYNAMIC_DRAW);}if(mesh.length)gl.bufferSubData(gl.ARRAY_BUFFER,0,mesh.data.subarray(0,mesh.length));return capacity;}
  // Dôme : trois images ; deux affichées et fondues, la troisième se remplit par bandes. Aucun à-coup, coût constant.
  function paintDome(a,count){
   if(cloudSeed!==a.seed){cloudSeed=a.seed;const bytes=A.cloudMap(a.seed),N=R.map.size;if(!cloud)cloud=texture(N,N,{data:bytes,format:gl.LUMINANCE,wrap:gl.REPEAT,mips:true});else{gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,cloud);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.LUMINANCE,N,N,0,gl.LUMINANCE,gl.UNSIGNED_BYTE,bytes);gl.generateMipmap(gl.TEXTURE_2D);}ready=0;strip=0;}
   // Heure ou météo changée d'un coup (chargement, nuit noire) : le dôme est refait en entier.
   const last=domes.sky;if(last&&(Math.hypot(...a.sun.map((v,i)=>v-last.sun[i]))>.06||Math.abs(a.cover-last.cover)>.08||a.blackout!==last.blackout)){ready=0;strip=0;leap=true;}
   const p=P.sky,first=ready===0,rows=dome/F.domeStrips,run=first?F.domeStrips:count;
   if(strip===0||first)domes.sky=a;const s=domes.sky,to=domes[2];
   gl.bindFramebuffer(gl.FRAMEBUFFER,to.fb);gl.viewport(0,0,dome,dome);gl.disable(gl.DEPTH_TEST);blend(false);gl.enable(gl.SCISSOR_TEST);p.use();p.tex('noise',noise,0);p.tex('cloud',cloud,1);
   p.f3('sun',s.sun);p.f3('moon',s.moon);p.f3('direct',s.direct);p.f3('ambient',s.ambient);p.f3('lightDir',s.light);p.f2('drift',s.drift[0],s.drift[1]);p.f1('cover',s.cover);p.f1('day',s.day);p.f1('shift',generation%8);p.f1('night',s.blackout?.15:1-s.day);
   for(let i=0;i<run&&strip<F.domeStrips;i++,strip++){gl.scissor(0,strip*rows,dome,rows);fill(p);}
   gl.disable(gl.SCISSOR_TEST);phase=Math.min(1,phase+count/F.domeStrips);
   if(strip>=F.domeStrips){strip=0;generation++;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,to.t);gl.generateMipmap(gl.TEXTURE_2D);const [x,y,z]=domes;domes[0]=y;domes[1]=z;domes[2]=x;phase=0;if(first){ready=1;paintDome(a,count);phase=1;}}
  }
  const domeFor=(p,unit)=>{p.tex('domeA',domes[0].t,unit);p.tex('domeB',domes[1].t,unit+1);p.f1('domeMix',ready?phase:1);};
  function lampsFor(p,list){for(let i=0;i<F.lights;i++){const l=list[i];p.f4('lampPos['+i+']',...(l?l.pos:[0,0,0,0]));p.f4('lampColor['+i+']',...(l?l.color:[0,0,0]),0);p.f4('lampCone['+i+']',...(l?l.cone:[1,0,-2]),0);}}
  function axes(light){const z=light,l=Math.hypot(z[0],z[1])||1,x=l<.001?[1,0,0]:[-z[1]/l,z[0]/l,0],y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];return{x,y,z};}
  function snap(eye,ax,extent,size){const texel=extent*2/size,dot=v=>v[0]*eye[0]+v[1]*eye[1]+v[2]*eye[2],a=Math.round(dot(ax.x)/texel)*texel,b=Math.round(dot(ax.y)/texel)*texel,c=dot(ax.z);return[0,1,2].map(i=>ax.x[i]*a+ax.y[i]*b+ax.z[i]*c);}
  function terrainRanges(test){let first=-1,count=0,n=0;for(const c of relief.chunks){if(c.first+c.count>uploaded)break;if(test(c)){if(first<0){first=c.first;count=0;}count+=c.count;n++;}else if(first>=0){gl.drawArrays(gl.TRIANGLES,first,count);first=-1;}}if(first>=0)gl.drawArrays(gl.TRIANGLES,first,count);return n;}
  function shadowPass(map,ax,centre,extent,dynamicCount,first=0){const p=P.shadow;gl.bindFramebuffer(gl.FRAMEBUFFER,map.fb);gl.viewport(0,0,map.w,map.h);gl.clearColor(1,1,1,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);blend(false);p.use();p.f3('axisX',ax.x);p.f3('axisY',ax.y);p.f3('axisZ',ax.z);p.f3('centre',centre);p.f2('extent',extent,F.shadowDepth);
   if(relief){bind(p,terrainBuffer);terrainRanges(c=>Math.hypot(c.x-centre[0],c.y-centre[1])<extent*1.6+c.radius);}
   if(staticCount){bind(p,staticBuffer);gl.drawArrays(gl.TRIANGLES,0,staticCount);}if(dynamicCount){bind(p,dynamicBuffer);gl.drawArrays(gl.TRIANGLES,first,dynamicCount);if(!first&&extent===F.nearShadow)crowdDraw(p);}}
  // Volumes instanciés : foule lointaine, herbe et gerbes (src/instanced-fps219.js). Tampons créés au premier usage.
  const instanced=Inst.open(gl),FIELDS=Inst.FIELDS,grains=new Inst.Grains(),bursts=new Inst.Bursts(),stock={};
  function buffer(key,data,use){let b=stock[key];if(!b){b=stock[key]=keep('Buffer',gl.createBuffer());gl.bindBuffer(gl.ARRAY_BUFFER,b);if(data)gl.bufferData(gl.ARRAY_BUFFER,data,use||gl.STATIC_DRAW);}return b;}
  function unit(){if(stock.cube)return;const d=new Float32Array(216),own=new Float32Array(108),m=root.DeadwallVertical175Render||(typeof require==='function'?require('./vertical-citadel175-render.js'):null),mesh=new m.VertexBuffer();m.cube(mesh,{x:0,y:0,z:0,w:1,h:1,d:1},[1,1,1]);d.set(mesh.data.subarray(0,216));for(let v=0;v<36;v++)for(let k=0;k<3;k++)own[v*3+k]=d[v*6+k];
   buffer('cube',d);buffer('cubeOwn',own);buffer('cubeSkin',Matter.staticSkin(null,[{box:{x:0,y:0,z:0,w:1,h:1,d:1},tint:Matter.mark([1,1,1],Matter.M.cloth)}],null).data.subarray(0,144));}
  function crowdDraw(p,colour,skinned){if(!crowded)return;bind(p,stock.cube,colour);if(skinned)dressed(p,stock.cubeSkin,p.attr('own')>=0?stock.cubeOwn:null);instanced(p.attr,stock.crowd,FIELDS.box,36,0,crowded);}
  // La cadence observée descend par étapes : d'abord sans passes de lumière (occlusion, rayons, halo), puis palier 0 ; au plus bas, une cadence toujours trop lente rend la main à la vue d'origine.
  function observe(ms,active){if(!governor||!(ms>0)||ms>2000)return;const top=maker.LIMITS.longestSampleMilliseconds;governor.observe(Math.min(ms,top),{active});
   if(tier===0&&active){slow+=(ms-slow)*.05;if(slow>F.giveUp&&++late>90)throw Error('cadence trop lente sur cet appareil');if(slow<=F.giveUp)late=0;}const s=governor.snapshot();tier=Math.min(ceiling,s.dpr>=1.5?1:0);const was=lean;lean=s.dpr<2;if(lean&&!was)post?.free();}
  const cascade=(map,size)=>map&&map.w===size?map:(map&&release(map),target(size,size,{filter:gl.NEAREST,depth:true,clear:1}));
  function release(map){for(const [kind,o]of [['Framebuffer',map.fb],['Texture',map.t],...map.extra]){const i=owned.findIndex(e=>e[1]===o);if(i>=0)owned.splice(i,1);gl['delete'+kind](o);}}
  let spare=null;const plainKit=mesh=>{(spare||=new Matter.Skin()).reset();spare.fill(mesh);return spare;};
  // `scene` : { view, yaw, pitch, width, height, statics, staticsChanged, boxes, decor, dynamic, relief, floorAt, now }
  function render(g,scene){
   const a=A.read(g),t=lean&&tier?F.lean:F.tiers[tier],{view}=scene,eye=[view.x,view.y,view.z],still=!!g.settings?.reducedMotion,time=still?0:g.elapsed%600;
   let lapse=0;if(scene.now!=null){if(lastMs!==null)lapse=clamp((scene.now-lastMs)/1000,0,.5);if(lastMs!==null)observe(scene.now-lastMs,!g.paused);lastMs=scene.now;}
   gl.disable(gl.CULL_FACE);gl.depthFunc(gl.LEQUAL);
   if(scene.staticsChanged||!staticCapacity){staticCapacity=send(staticBuffer,scene.statics,staticCapacity);staticCount=scene.statics.length/6;skinOf=Matter.staticSkin(skinOf,scene.boxes,scene.skin);if(skinOf.vertices!==staticCount)skinOf=Matter.staticSkin(null,scene.boxes,new Int8Array(Math.max(0,staticCount-scene.boxes.length*36)*4));put('staticSkin',staticSkin,skinOf.data,staticCount*4);put('staticOwn',staticOwn,skinOf.own,staticCount*3);}
   dynamicCapacity=send(dynamicBuffer,scene.dynamic,dynamicCapacity);const dynamicCount=scene.dynamic.length/6,kit=scene.kit&&scene.kit.count===dynamicCount?scene.kit:plainKit(scene.dynamic);put('dynamicSkin',dynamicSkin,kit.data,dynamicCount*4);put('dynamicOwn',dynamicOwn,kit.own,dynamicCount*3);
   crowded=instanced&&scene.crowd?.count||0;if(crowded){unit();put('crowd',buffer('crowd'),scene.crowd.data,crowded*Inst.BOX);}
   // Diffusion du relief par carrés, du plus proche au plus lointain, avec un plafond de sommets par image.
   if(scene.relief&&relief?.source!==scene.relief){relief={source:scene.relief,...chunkRelief(scene.relief,view)};uploaded=0;gl.bindBuffer(gl.ARRAY_BUFFER,terrainBuffer);gl.bufferData(gl.ARRAY_BUFFER,relief.data.byteLength,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,terrainSkin);gl.bufferData(gl.ARRAY_BUFFER,relief.skin,gl.STATIC_DRAW);if(relief.own){gl.bindBuffer(gl.ARRAY_BUFFER,terrainOwn);gl.bufferData(gl.ARRAY_BUFFER,relief.own,gl.STATIC_DRAW);}}else if(!scene.relief)relief=null;
   let streamed=false;if(relief&&uploaded<relief.vertices){gl.bindBuffer(gl.ARRAY_BUFFER,terrainBuffer);let budget=F.terrainBudget;for(const c of relief.chunks){if(c.first<uploaded)continue;if(budget<F.terrainBudget&&c.count>budget)break;gl.bufferSubData(gl.ARRAY_BUFFER,c.first*24,relief.data.subarray(c.first*6,(c.first+c.count)*6));uploaded=c.first+c.count;budget-=c.count;streamed=true;if(budget<=0)break;}}
   const origin=[Math.round(view.x/8)*8-F.window/2,Math.round(view.y/8)*8-F.window/2],key=origin.join();
   const moved=fieldAt!==key||fieldKey!==scene.relief;if(moved||scene.staticsChanged||!fieldInfo){fieldInfo=buildField(scene.decor?scene.boxes.concat(scene.decor):scene.boxes,scene.relief,origin);fieldAt=key;fieldKey=scene.relief;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,field);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,F.window,F.window,0,gl.RGBA,gl.UNSIGNED_BYTE,fieldInfo.data);}
   paintDome(a,t.strips);
   const lamps=lampList(g,view,scene.floorAt);
   // Lumière indirecte : tout au premier passage, puis une tranche par image.
   const fresh=moved||frame===0||leap,bakes=fresh?3:1;gl.disable(gl.DEPTH_TEST);
   // Saut d'heure ou de météo (chargement, avance rapide) : la lumière accumulée est oubliée, la nuit ne garde rien du jour.
   if(leap){for(const t of [surface,volume]){gl.bindFramebuffer(gl.FRAMEBUFFER,t.fb);gl.viewport(0,0,t.w,t.h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);}leap=false;}
   for(let k=0;k<bakes;k++){
    if(fresh||frame%F.surfaceEvery===0){const p=P.surface;blend(false);gl.bindFramebuffer(gl.FRAMEBUFFER,surface.fb);gl.viewport(0,0,F.window,F.window);p.use();fieldForSurface(p,a);lampsFor(p,lamps);p.f1('flash',a.flash);p.f1('white',a.white);fill(p);}
    const p=P.volume;gl.bindFramebuffer(gl.FRAMEBUFFER,volume.fb);p.use();domeFor(p,0);fieldForVolume(p,a);p.f1('turn',(frame*1.618+k)%6.2832);if(!fresh){blend(true);gl.blendColor(0,0,0,F.blend);gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);}
    for(let s=0;s<F.slices;s++){if(!fresh&&s!==frame%F.slices)continue;gl.viewport(s*F.volume,0,F.volume,F.volume);p.f1('slice',s);fill(p);}blend(false);
   }
   // Ombres : cascade lointaine gardée tant que la lumière et le décor n'ont pas bougé, cascade proche à chaque image.
   const ax=axes(a.light);far=cascade(far,t.far);const farCentre=snap(eye,ax,F.farShadow,t.far),turned=!farState||Math.hypot(...a.light.map((v,i)=>v-farState.light[i]))>F.shadowTurn;
   // Un géant se voit bien au-delà de la cascade proche : sa seule ombre entre dans la lointaine, refaite toutes les quelques images.
   const giants=scene.giants?.count||0,tall=giants>0||titans;
   if(tall&&frame%F.giantShadow===0||turned||streamed||scene.staticsChanged||moved||farState.map!==far){shadowPass(far,ax,farCentre,F.farShadow,giants,scene.giants?.first);titans=giants>0;farState={light:a.light,ax,centre:farCentre,map:far};}
   let nearCentre=farCentre;if(t.near){near=cascade(near,t.near);const reach=F.nearShadow*.7,ahead=[eye[0]+Math.cos(scene.yaw)*reach,eye[1]+Math.sin(scene.yaw)*reach,eye[2]-2];nearCentre=snap(ahead,farState.ax,F.nearShadow,t.near);shadowPass(near,farState.ax,nearCentre,F.nearShadow,dynamicCount);}
   const w=scene.width,h=scene.height,aspect=w/h;
   if(g.region219){const goal=adaptOf(openAt(fieldInfo,...eye),a.day*(1-F.adapt.sunny*lit01(fieldInfo,eye,a)));pupil=pupil?pupil+(goal-pupil)*Math.min(1,lapse*F.adapt.pace):goal;}else pupil=1;
   const ex=pupil*exposureOf(a)*(1-(R.snow.fps.nightGlare+(R.snow.fps.glare-R.snow.fps.nightGlare)*a.day)*a.white);passes=0;
   const sees=c=>Math.hypot(c.x-view.x,c.y-view.y)-c.radius<(relief?.range||F.terrainRange)&&inView(c,view,scene.yaw,scene.pitch,aspect);
   const shift=g.region219?.shift||[0,0];
   // L'ombre des nuages reste au sol quand la fenêtre d'une région bouge.
   const shades=p=>{p.f2('drift',a.drift[0]-shift[0],a.drift[1]-shift[1]);p.f3('axisX',farState.ax.x);p.f3('axisY',farState.ax.y);p.f3('axisZ',farState.ax.z);p.f3('nearCentre',nearCentre);p.f3('farCentre',farState.centre);p.f3('shadowSize',[t.near?1/t.near:0,1/t.far,0]);p.f1('penumbra',t.penumbra);};
   // Région sans bord : la fenêtre de volumes suit le joueur ; les matières restent à leur place dans le monde.
   const camera=p=>{p.f3('eye',eye);p.f2('angles',scene.yaw,scene.pitch);p.f1('aspect',aspect);p.f1('fog',a.fog);p.f1('exposure',ex);};
   // Reflet plan : la nappe d'eau visible la plus proche, sinon le sol mouillé sous le regard. Rien à refléter : aucun tracé.
   let plane=-1e6;mirrored=0;const pools=relief&&P.water?relief.chunks.filter(c=>c.water&&sees(c)&&Math.hypot(c.x-view.x,c.y-view.y)-c.radius<Q.mirror.reach):[],down=scene.pitch<.35;
   if(rich&&P.mirror&&t.mirror){if(pools.length)plane=pools.reduce((m,c)=>Math.hypot(c.x-view.x,c.y-view.y)<Math.hypot(m.x-view.x,m.y-view.y)?c:m).level;else if(a.wet>Q.mirror.wet&&down)plane=scene.floorAt((view.x+Math.cos(scene.yaw)*9)*TILE,(view.y+Math.sin(scene.yaw)*9)*TILE);
    if(plane>-1e5&&view.z>plane+.3&&view.z<plane+Q.mirror.rise){const mw=Math.max(1,Math.round(w*t.mirror)),mh=Math.max(1,Math.round(h*t.mirror));if(mirror?.w!==mw||mirror?.h!==mh){if(mirror)release(mirror);mirror=target(mw,mh,{depth:true});}
     gl.bindFramebuffer(gl.FRAMEBUFFER,mirror.fb);gl.viewport(0,0,mw,mh);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);blend(false);const p=P.mirror;p.use();domeFor(p,0);p.tex('field',field,2);p.tex('volume',volume.t,3);common(p,a);p.tex('farMap',far.t,4);shades(p);camera(p);lampsFor(p,lamps);p.f1('planeZ',plane);p.f1('baked',1);
     if(relief){bind(p,terrainBuffer,true);terrainRanges(c=>Math.hypot(c.x-view.x,c.y-view.y)-c.radius<Q.mirror.reach);}if(staticCount){bind(p,staticBuffer,true);gl.drawArrays(gl.TRIANGLES,0,staticCount);}if(dynamicCount){p.f1('baked',0);bind(p,dynamicBuffer,true);gl.drawArrays(gl.TRIANGLES,0,dynamicCount);}if(crowded){p.f1('baked',0);crowdDraw(p,true);}mirrored=1;passes++;}else plane=-1e6;}
   const planar=(p,unit)=>{p.tex('planar',mirrored?mirror.t:void0,unit);p.f2('screen',w,h);p.f1('planeZ',plane);};
   // Image, en lumière exposée si le tampon flottant existe à ce palier, sinon directement à l'écran.
   const deep=post&&t.hdr?post.begin(w,h,t):false;linear=deep?1:0;if(!deep)gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);
   gl.depthFunc(gl.LEQUAL);
   if(P.first){const p=P.first;p.use();camera(p);gl.colorMask(false,false,false,false);
    if(relief){bind(p,terrainBuffer,true);dressed(p,terrainSkin,relief.own&&terrainOwn);terrainRanges(sees);}if(staticCount){bind(p,staticBuffer,true);dressed(p,staticSkin);gl.drawArrays(gl.TRIANGLES,0,staticCount);}if(dynamicCount){bind(p,dynamicBuffer,true);dressed(p,dynamicSkin);gl.drawArrays(gl.TRIANGLES,0,dynamicCount);}crowdDraw(p,true,true);
    gl.colorMask(true,true,true,true);}
   {const p=P.scene;p.use();p.f1('linear',linear);domeFor(p,0);fieldForScene(p,a);p.tex('noise',noise,5);p.tex('farMap',far.t,6);p.tex('nearMap',(t.near?near:far).t,7);p.tex('matter',reliefMap,8);if(rich){p.tex('surface',surface.t,9);planar(p,10);}shades(p);
    lampsFor(p,lamps);camera(p);p.f1('rich',rich&&t.mirror?1:0);p.f1('wet',a.wet);p.f1('rain',a.rain);p.f1('flash',a.flash);p.f1('time',time);p.f1('white',a.white);p.f1('gloom',1-a.day);p.f2('shift',...shift);p.f1('baked',1);
    if(relief){bind(p,terrainBuffer,true);dressed(p,terrainSkin,relief.own&&terrainOwn);drawnChunks=terrainRanges(sees);}
    if(staticCount){bind(p,staticBuffer,true);dressed(p,staticSkin,staticOwn);gl.drawArrays(gl.TRIANGLES,0,staticCount);}
    if(dynamicCount){p.f1('baked',0);bind(p,dynamicBuffer,true);dressed(p,dynamicSkin,dynamicOwn);gl.drawArrays(gl.TRIANGLES,0,dynamicCount);}if(crowded){p.f1('baked',0);crowdDraw(p,true,true);}}
   // Herbe : les seuls carrés dans le champ, à la portée du palier.
   tufts=0;if(instanced&&t.grass&&P.grass!==null)try{
    const key=origin.join()+'|'+t.grass+'|'+shift.join();if(meadowOf!==key||!Inst.unmoved(meadow.info,fieldInfo)){meadow={...Inst.meadow(fieldInfo,{x:origin[0]+F.window/2,y:origin[1]+F.window/2},t.grass,t.density,shift),info:fieldInfo};meadowOf=key;gl.bindBuffer(gl.ARRAY_BUFFER,buffer('sod'));gl.bufferData(gl.ARRAY_BUFFER,meadow.data,gl.STATIC_DRAW);}
    if(meadow.count){P.grass||=program(Inst.GRASS_VS,Inst.GRASS(CHUNKS));const p=P.grass,blade=buffer('tuft',Inst.tuft()),n=Q.instanced.grass.blades*9;p.use();p.f1('linear',linear);domeFor(p,0);fieldForScene(p,a);p.tex('farMap',far.t,6);p.tex('nearMap',(t.near?near:far).t,7);shades(p);p.f1('penumbra',Math.min(1,t.penumbra));lampsFor(p,lamps);camera(p);
     p.f1('reach',t.grass);p.f1('time',time);p.f1('white',a.white);p.f1('wet',a.wet);p.f1('flash',a.flash);p.f1('gloom',1-a.day);const blow=clamp(a.wind/90,-1,1);p.f2('gust',blow*.96,blow*.28);
     const lay=p.attr('lay'),root0=p.attr('position');for(const plot of meadow.plots){if(!inView(plot,view,scene.yaw,scene.pitch,aspect)||Math.hypot(plot.x-view.x,plot.y-view.y)-plot.radius>t.grass)continue;
      gl.bindBuffer(gl.ARRAY_BUFFER,blade);gl.enableVertexAttribArray(root0);gl.vertexAttribPointer(root0,3,gl.FLOAT,false,28,0);gl.enableVertexAttribArray(lay);gl.vertexAttribPointer(lay,4,gl.FLOAT,false,28,12);instanced(p.attr,stock.sod,FIELDS.sod,n,plot.first,plot.count);tufts+=plot.count;}}
   }catch(error){if(settings.strict)throw error;P.grass=null;}
   if(P.water&&scene.terrain&&relief?.chunks.some(c=>c.water)){
    if(shoreOf!==scene.terrain){const s=Water.cityTexture(scene.terrain);if(shore)gl.deleteTexture(shore);shore=texture(s.width,s.height,{data:s.data});shoreData=s.data;shoreOf=scene.terrain;shoreSize=[scene.terrain.tiles,s.fine,s.coarse];}
    waves||=texture(Water.rules.spectrum.size,Water.rules.spectrum.size,{data:Water.waves(),wrap:gl.REPEAT,mips:true});
    const p=P.water;p.use();p.f2('shift',...shift);p.f1('linear',linear);if(rich)planar(p,8);domeFor(p,0);p.tex('field',field,2);p.tex('volume',volume.t,3);p.tex('surface',surface.t,4);p.tex('waves',waves,5);p.tex('farMap',far.t,6);p.tex('shore',shore,7);
    p.f4('fieldBox',fieldInfo.origin[0],fieldInfo.origin[1],0,0);p.f2('zBox',fieldInfo.min,fieldInfo.span);p.f3('lightDir',a.light);p.f3('direct',a.direct);p.f3('axisX',farState.ax.x);p.f3('axisY',farState.ax.y);p.f3('axisZ',farState.ax.z);p.f3('farCentre',farState.centre);p.f3('shadowSize',[0,1/t.far,0]);p.f3('shoreSize',shoreSize);
    TONES.forEach((c,i)=>p.f3('tones['+i+']',c));p.f3('eye',eye);p.f2('angles',scene.yaw,scene.pitch);p.f1('aspect',aspect);p.f1('fog',a.fog);p.f1('exposure',ex);p.f1('flash',a.flash);Water.feed(p,Water.motion(a,g.elapsed,{reducedMotion:still,frozen:Water.frozenNow(g)}));
    bind(p,terrainBuffer,true);waterChunks=terrainRanges(c=>c.water&&sees(c));
   }else waterChunks=0;
   {const p=P.back;gl.depthMask(false);p.use();p.f1('texel',1/dome);p.f1('linear',linear);domeFor(p,0);p.f2('angles',scene.yaw,scene.pitch);p.f1('aspect',aspect);p.f3('sun',a.sun);p.f3('moon',a.moon);p.f3('direct',a.direct);p.f1('isSun',a.isSun?1:0);p.f1('exposure',ex);p.f1('stars',a.stars);p.f1('flash',a.flash);p.f1('fog',a.fog);fill(p);}
   // Fumée et poussière, après le ciel : aucun nuanceur ni tracé tant qu'il n'y en a pas.
   puffs=scene.smoke?.length||0;if(puffs&&P.smoke!==null)try{
    const SV=root.DeadwallSiegeView219;P.smoke||=program(SV.SMOKE_VS,SMOKE);smokeBuffer||=keep('Buffer',gl.createBuffer());const p=P.smoke;p.use();p.f1('linear',linear);domeFor(p,0);fieldForScene(p,a);p.tex('noise',noise,5);p.f3('eye',eye);p.f2('angles',scene.yaw,scene.pitch);p.f1('aspect',aspect);p.f1('fog',a.fog);p.f1('exposure',ex);p.f1('flash',a.flash);p.f1('time',time);
    for(const q of scene.smoke){q.sun=sunAt(fieldInfo,a,q);q.lamp=lampAt(lamps,q);}
    SV.drawSmoke(gl,p.p,smokeBuffer,SV.smokeMesh(scene.smoke));
   }catch(error){if(settings.strict)throw error;P.smoke=null;}
   // Gerbes : tirs réels, pluie, rivage, braises. Mouvement réduit : aucune.
   grainsDrawn=0;bursts.see(still?[]:scene.impacts,g.elapsed);if(instanced&&t.grains&&!still&&P.spray!==null)try{
    grains.reset(t.grains);const share=t.grains/F.tiers[2].grains;bursts.paint(grains,g.elapsed,view);Inst.embers(grains,scene.smoke,time,share);
    if(shoreData&&waterChunks){if(edgesOf!==fieldInfo||edges===null){edges=Inst.shoreline(fieldInfo,scene.terrain,shoreData,view);edgesOf=fieldInfo;}if(edges.length&&!Water.frozenNow(g))Inst.surf(grains,edges,a,time,share);}
    if(a.rain>.05)Inst.rain(grains,fieldInfo,view,a,time,share,scene.yaw);
    if(grains.count){P.spray||=program(Inst.SPRAY_VS,Inst.SPRAY(CHUNKS));const p=P.spray,i=p.attr('corner');put('grain',buffer('grain'),grains.data,grains.count*Inst.GRAIN);p.use();p.f1('linear',linear);domeFor(p,0);fieldForScene(p,a);lampsFor(p,lamps);camera(p);p.f1('flash',a.flash);p.f1('tall',h);
     const card=buffer('card',new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]));gl.bindBuffer(gl.ARRAY_BUFFER,card);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,2,gl.FLOAT,false,0,0);
     gl.enable(gl.DEPTH_TEST);gl.depthMask(false);blend(true);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE_MINUS_SRC_ALPHA);instanced(p.attr,stock.grain,FIELDS.grain,6,0,grains.count);blend(false);grainsDrawn=grains.count;}
   }catch(error){if(settings.strict)throw error;P.spray=null;blend(false);}
   // Lampes et départs de tir, puis passes de lumière. La pluie et les flocons viennent après, sur l'image finie.
   const glints=P.lamp?lampGlints(g,scene,view,ex):[];if(glints.length){const p=P.lamp;p.use();p.f1('linear',linear);camera(p);p.f1('tall',h);gl.bindBuffer(gl.ARRAY_BUFFER,lampBuffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(glints),gl.DYNAMIC_DRAW);for(const [name,n,at]of [['position',3,0],['color',4,12]]){const i=p.attr(name);gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,at);}
     gl.enable(gl.DEPTH_TEST);gl.depthMask(false);blend(true);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.POINTS,0,glints.length/7);blend(false);}
   if(deep){    // Halo seulement s'il a une source : soleil perçant, lampe, feu, éclair. Nuit noire et ciel couvert s'en passent.
    const lit=glints.length>0||lamps.length>0||a.flash>.01||a.isSun&&a.direct[1]>.02;passes+=post.finish({yaw:scene.yaw,pitch:scene.pitch,aspect,eye,lit},p=>{p.tex('noise',noise,1);p.tex('field',field,2);p.tex('farMap',far.t,3);common(p,a);shades(p);lampsFor(p,lamps);p.f1('fog',a.fog);p.f1('exposure',ex);p.f1('time',time);p.f1('sunny',a.isSun&&a.direct[1]>.02&&a.fog>=Q.shafts.mist?1:0);});}
   if(a.rain>.02){const p=P.rain;gl.disable(gl.DEPTH_TEST);blend(true);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);p.use();p.f2('angles',scene.yaw,scene.pitch);p.f1('aspect',aspect);p.f1('rain',a.rain);p.f1('time',time);p.f1('wind',clamp(a.wind/140,-1,1));p.f1('bright',.25+.5*a.day);fill(p);blend(false);}
   // Neige : nuanceur créé à la première chute seulement ; refusé, le sol blanchit quand même.
   if(a.snow>.02&&P.flakes!==null)try{
    const n=R.snow.fps.tiers[tier],key='flakes'+n;P[key]||=program(QUAD,FLAKES(n,true));const p=P[key],s=fall(a,time,still);gl.disable(gl.DEPTH_TEST);blend(true);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);p.use();p.tex('field',field,2);common(p,a);lampsFor(p,lamps);p.f3('eye',eye);p.f1('exposure',ex);p.f1('gust',s.drift);delete s.drift;p.f2('angles',scene.yaw,scene.pitch);p.f1('aspect',aspect);for(const k of Object.keys(s))p.f1(k,s[k]);fill(p);blend(false);
   }catch(error){if(settings.strict)throw error;P.flakes=null;blend(false);}
   gl.depthMask(true);frame++;return true;
  }
  // Une texture n'est jamais lue pendant qu'elle est écrite : chaque passe ne lie que ce qu'elle lit.
  function common(p,a){p.f4('fieldBox',fieldInfo.origin[0],fieldInfo.origin[1],0,0);p.f2('zBox',fieldInfo.min,fieldInfo.span);p.f3('lightDir',a.light);p.f3('direct',a.direct);p.f3('ambient',a.ambient);p.f2('drift',a.drift[0],a.drift[1]);p.f1('cover',a.cover);}
  function fieldForSurface(p,a){p.tex('field',field,0);p.tex('volume',volume.t,1);p.tex('cloud',cloud,2);common(p,a);}
  function fieldForVolume(p,a){p.tex('field',field,2);p.tex('surface',surface.t,3);common(p,a);}
  function fieldForScene(p,a){p.tex('field',field,2);p.tex('volume',volume.t,3);p.tex('cloud',cloud,4);common(p,a);}
  return{render,dispose,nodeBoxes,get scale(){return F.tiers[tier].scale;},actorDetail:F.detail.actor,instanced:Boolean(instanced),get bodies(){return F.tiers[tier].bodies;},
   diagnostics:()=>({tier,lean,frame,terrainChunks:relief?.chunks.length||0,drawnChunks,terrainUploaded:uploaded,terrainVertices:relief?.vertices||0,waterChunks,puffs,window:F.window,hdr:linear===1,air:Boolean(linear&&post?.air),mirrored,passes,instanced:Boolean(instanced),crowd:crowded,tufts,grains:grainsDrawn})};
 }
 return Object.freeze({create,buildField,chunkRelief,inView,nodeBoxes,lampList,sunAt,lampAt,exposureOf,openAt,lit01,adaptOf,QUAD,FLAKES,fall,rules:F});
});
