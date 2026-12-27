// Passes de lumière de la vue FPS avancée (docs/ATMOSPHERE_219.md) : bibliothèque de `src/lumen-fps219.js`.
//
// L'image est tracée en lumière exposée dans un tampon à virgule flottante, puis :
//  1. à mi-définition : occlusion de contact et rayons du soleil et des projecteurs dans la brume, lissés sans franchir une arête ;
//  2. halo des seules vraies sources (soleil, feux, lampes, tirs, reflets vifs) ;
//  3. courbe ACES, puis lissage des contours.
// Présentation seule, WebGL 1 natif. Sans tampon flottant, `begin` rend `false` : l'image est tracée directement, sans ces passes.
(function(root,factory){
 const api=factory(root);
 root.DeadwallPostFPS219=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,function(root){
 'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.MatterFps219Rules,F=C.Atmosphere219Rules.fps,f=v=>{const s=String(v);return/[.e]/.test(s)?s:s+'.';};
 // Courbe ACES ajustée (matrices de Stephen Hill) : les vives lumières perdent leur saturation au lieu de virer.
 // `linear` : l'image va dans le tampon flottant, la courbe attend la dernière passe.
 const TONE=`uniform float linear;float grainy(){return(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;}
 vec3 film(vec3 c){c=max(c,0.)*${f(R.exposure)};c=vec3(dot(c,vec3(.59719,.35458,.04823)),dot(c,vec3(.07600,.90834,.01566)),dot(c,vec3(.02840,.13383,.83777)));c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);
  c=vec3(dot(c,vec3(1.60475,-.53108,-.07367)),dot(c,vec3(-.10208,1.10813,-.00605)),dot(c,vec3(-.00327,-.07276,1.07602)));return pow(clamp(c,0.,1.),vec3(1./2.2));}
 vec3 tone(vec3 c){return linear>.5?clamp(c,0.,48.):film(c)+grainy();}\n`;
 const RAY='uniform vec2 angles,size;uniform float aspect;uniform vec3 eye;uniform sampler2D depth;const float NEAR=.200001;vec3 ray(vec2 uv){vec2 q=uv*2.-1.;float y=angles.x,p=angles.y;vec3 right=vec3(-sin(y),cos(y),0.),forward=vec3(cos(y)*cos(p),sin(y)*cos(p),sin(p)),up=cross(right,forward)*-1.;return forward+right*q.x*aspect/1.3+up*q.y/1.3;}\n'+
  'float deep(vec2 uv){return NEAR/max(1.000005-(texture2D(depth,uv).r*2.-1.),.000005);}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}\n';
 // `L` : morceaux de nuanceur partagés par `lumen-fps219.js` (champ de hauteur, ombres).
 const AIR=(L,ao,steps)=>L.HEAD+L.FIELD+L.SHADE+L.LAMP_LIST+RAY+`varying vec2 uv;uniform float fog,exposure,time,sunny;uniform sampler2D noise;
 void main(){float z=deep(uv);vec3 d=ray(uv),P=d*z;float grain=ign(gl_FragCoord.xy),shade=1.;
  if(z<140.){vec2 e=1./size;float l=deep(uv-vec2(e.x,0.)),r=deep(uv+vec2(e.x,0.)),b=deep(uv-vec2(0.,e.y)),t=deep(uv+vec2(0.,e.y));
   vec3 X=abs(l-z)<abs(r-z)?P-ray(uv-vec2(e.x,0.))*l:ray(uv+vec2(e.x,0.))*r-P,Y=abs(b-z)<abs(t-z)?P-ray(uv-vec2(0.,e.y))*b:ray(uv+vec2(0.,e.y))*t-P;vec3 n=normalize(cross(X,Y));if(dot(n,d)>0.)n=-n;
   float R=${f(R.ao.radius)},reach=min(R*.65/z,.16),sum=0.;for(int i=0;i<${ao};i++){float k=(float(i)+.5)/${f(ao)},a=(k*4.+grain)*6.2832;vec2 u=uv+vec2(cos(a)/aspect,sin(a))*reach*k;vec3 v=ray(u)*deep(u)-P;float vv=dot(v,v),q=max(0.,1.-vv/(R*R));sum+=q*max(0.,dot(v,n)-.012-z*.0035)/sqrt(vv+.004);}
   shade=clamp(1.-sum*${f(R.ao.strength*2)}/${f(ao)},0.,1.);shade=mix(shade,1.,smoothstep(70.,140.,z));}
  // Rayons : la lumière ne se voit dans l'air que là où elle passe. Marche bornée, dans les cascades d'ombre déjà tracées.
  vec3 glow=vec3(0.);float len=length(d),far=min(z*len,mix(${f(R.shafts.night)},${f(R.shafts.reach)},sunny)),dt=far/${f(steps)};vec3 dir=d/len;float mu=dot(dir,lightDir),hg=.10+.42/pow(1.5776-1.52*mu,1.5)*.4224;
  if(sunny>.5||lampPos[0].w>0.)for(int i=0;i<${steps};i++){float t=(float(i)+grain)*dt;vec3 p=eye+dir*t;float mist=fog*(.5+.5*exp(-max(p.z-zBox.x,0.)*.05))*(.45+1.1*texture2D(noise,p.xy*.011+vec2(time*.004,p.z*.017)).r);
   if(sunny>.5){float lit=0.;vec3 v=p-farCentre;vec2 u=vec2(dot(v,axisX),dot(v,axisY))/${f(F.farShadow)};if(max(abs(u.x),abs(u.y))<.98)lit=tap(farMap,u*.5+.5,.5-dot(v,axisZ)/(2.*${f(F.shadowDepth)})-.0009);
    glow+=direct*lit*hg*mist*dt*${f(R.shafts.sun)};}
   for(int k=0;k<NL;k++){vec4 l=lampPos[k];if(l.w<=0.)break;vec3 q=l.xyz-p;float r=length(q);if(r>=l.w)continue;float beam=step(-1.,lampCone[k].z);if(beam<.5&&r>2.5)continue;
    // Le faisceau part de la lampe et s'use avec la distance : un cône, jamais une bulle ; hors de lui, l'air reste noir.
    float near=${f(R.shafts.core)}/(${f(R.shafts.core)}+r),fall=(1.-r/l.w)*near*near,side=lampCone[k].z+.012,aim=dot(-q/max(r,.01),normalize(vec3(lampCone[k].xy,-.20))),cone=mix(.10*(1.-r/2.5),pow(clamp((aim-side)/(1.-side),0.,1.),1.4),beam);if(cone*fall<.002)continue;
    vec2 m=fieldUV((p+q*.45).xy);if(inField(m)>.5&&p.z+q.z*.45<height(m)-.35)continue;glow+=lampColor[k].rgb*fall*cone*(min(mist,.0016)+.0011)*dt*${f(R.shafts.lamp)};}}
  // Plafond : un voile ne doit jamais effacer la horde à contre-jour.
  glow*=exposure;float top=max(glow.r,max(glow.g,glow.b));glow*=${f(R.shafts.cap)}/(${f(R.shafts.cap)}+top);gl_FragColor=vec4(glow,shade);}`;
 // Lissage 4 × 4 qui ne franchit pas une arête de profondeur.
 const CALM='precision highp float;\n'+RAY+'varying vec2 uv;uniform sampler2D air;void main(){float z=deep(uv),w=0.;vec4 s=vec4(0.);for(int y=0;y<4;y++)for(int x=0;x<4;x++){vec2 u=uv+(vec2(float(x),float(y))-1.5)/size;float k=max(.0005,1.-abs(deep(u)-z)*6./z);s+=texture2D(air,u)*k;w+=k;}gl_FragColor=s/w;}';
 const BRIGHT=`precision highp float;varying vec2 uv;uniform sampler2D hdr;uniform vec2 size;vec3 pick(vec2 u){vec3 c=min(texture2D(hdr,u).rgb,24.);float m=max(c.r,max(c.g,c.b)),k=clamp(m-${f(R.bloom.threshold-R.bloom.knee)},0.,${f(2*R.bloom.knee)});k=max(k*k/${f(4*R.bloom.knee)},m-${f(R.bloom.threshold)});return c*k/max(m,1e-4)/(1.+m*.08);}
 void main(){vec2 e=.5/size;gl_FragColor=vec4((pick(uv+e*vec2(-1.,-1.))+pick(uv+e*vec2(1.,-1.))+pick(uv+e)+pick(uv+e*vec2(-1.,1.)))*.25,1.);}`;
 const BLUR='precision highp float;varying vec2 uv;uniform sampler2D image;uniform vec2 way;void main(){vec3 c=texture2D(image,uv).rgb*.227;c+=(texture2D(image,uv+way*1.3846).rgb+texture2D(image,uv-way*1.3846).rgb)*.3162;c+=(texture2D(image,uv+way*3.2308).rgb+texture2D(image,uv-way*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}';
 const MERGE='precision highp float;\n'+TONE+RAY+`varying vec2 uv;uniform sampler2D hdr,air,fine,wide;uniform float airy,lit;
 void main(){vec4 c=texture2D(hdr,uv);if(airy>.5){vec2 e=.5/size;float z=deep(uv),w=0.;vec4 s=vec4(0.);for(int i=0;i<4;i++){vec2 u=uv+vec2(i==0||i==2?-e.x:e.x,i<2?-e.y:e.y);float k=max(.001,1.-abs(deep(u)-z)*8./z);s+=texture2D(air,u)*k;w+=k;}s/=w;c.rgb=c.rgb*mix(1.,s.a,clamp(c.a,0.,1.))+s.rgb;}
  if(lit>.5)c.rgb+=texture2D(fine,uv).rgb*${f(R.bloom.fine)}+texture2D(wide,uv).rgb*${f(R.bloom.wide)};vec3 t=film(c.rgb);gl_FragColor=vec4(t,dot(t,vec3(.299,.587,.114)));}`;
 // Lissage des contours sur l'image finie : le tampon flottant ne profite pas de l'anticrénelage du navigateur.
 const EDGE='precision highp float;\n'+TONE+`varying vec2 uv;uniform sampler2D image;uniform vec2 size;void main(){vec2 e=1./size;vec4 m=texture2D(image,uv);float a=texture2D(image,uv+vec2(-e.x,-e.y)).a,b=texture2D(image,uv+vec2(e.x,-e.y)).a,c=texture2D(image,uv+vec2(-e.x,e.y)).a,d=texture2D(image,uv+e).a,lo=min(m.a,min(min(a,b),min(c,d))),hi=max(m.a,max(max(a,b),max(c,d)));
  vec3 o=m.rgb;if(hi-lo>max(.035,hi*.11)){vec2 g=vec2(-((a+b)-(c+d)),(a+c)-(b+d));float r=max((a+b+c+d)*.03125,.0078);g=clamp(g/(min(abs(g.x),abs(g.y))+r),-8.,8.)*e;
   vec3 p=.5*(texture2D(image,uv-g*.1667).rgb+texture2D(image,uv+g*.1667).rgb),q=p*.5+.25*(texture2D(image,uv-g*.5).rgb+texture2D(image,uv+g*.5).rgb);float l=dot(q,vec3(.299,.587,.114));o=l<lo||l>hi?p:q;}
  gl_FragColor=vec4(o+grainy(),1.);}`;
 // Sources peintes : un cœur net et un halo court, seulement là où une lampe de la partie éclaire.
 const LAMP_VS='attribute vec3 position;attribute vec4 color;uniform vec3 eye;uniform vec2 angles;uniform float aspect,tall;varying vec4 light;void main(){float y=angles.x,p=angles.y;vec3 right=vec3(-sin(y),cos(y),0.),forward=vec3(cos(y)*cos(p),sin(y)*cos(p),sin(p)),up=cross(right,forward)*-1.,v=position-eye;v-=normalize(v)*.35;float z=dot(v,forward);light=color;gl_Position=vec4(dot(v,right)*1.3/aspect,dot(v,up)*1.3,z*1.000005-.200001,z);gl_PointSize=z>.1?clamp(abs(color.a)*1.3*tall/z,2.,color.a<0.?320.:220.):0.;}';
 const LAMP='precision highp float;\n'+TONE+`varying vec4 light;void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;
  // Flamme de bouche : langues inégales, propres à chaque tir, autour d'un cœur étroit.
  if(light.a<0.){float a=atan(q.y,q.x),s=light.g*6.2832,reach=.34+.20*sin(a*3.+s)+.17*sin(a*5.-s*3.)+.13*sin(a*9.+s*7.),flame=1.-smoothstep(.05,1.,r/max(reach,.10));gl_FragColor=vec4(tone(light.r*(vec3(1.,.50,.16)*flame*flame+vec3(1.,.82,.55)*(1.-smoothstep(.03,.17,r))+vec3(1.,.5,.2)*pow(1.-r,3.)*.05)),0.);return;}
  float core=smoothstep(${f(R.lamps.core/R.lamps.halo)},${f(R.lamps.core/R.lamps.halo*.55)},r),halo=pow(1.-r,3.)*.10;gl_FragColor=vec4(tone(light.rgb*(core+halo)),0.);}`;

 // `tools` : fabrique de ressources du rendu avancé (`program`, `target`, `release`, `fill`).
 function create(gl,tools,quality){
  const half=gl.getExtension('OES_texture_half_float'),linear=gl.getExtension('OES_texture_half_float_linear'),colour=gl.getExtension('EXT_color_buffer_half_float')||gl.getExtension('EXT_color_buffer_float');
  if(!half||!linear||!colour)return null;const deepTexture=gl.getExtension('WEBGL_depth_texture'),type=half.HALF_FLOAT_OES;let P=null,T=null,size='';
  function free(){if(T)for(const t of Object.values(T))if(t)tools.release(t);T=null;size='';}
  function prepare(w,h,tier){
   if(!P){const best=F.tiers[quality];P={bright:tools.program(BRIGHT),blur:tools.program(BLUR),merge:tools.program(MERGE),edge:tools.program(EDGE),air:deepTexture&&best.ao?tools.program(AIR(tools.chunks,best.ao,best.shafts)):null,calm:deepTexture&&best.ao?tools.program(CALM):null};}
   const key=w+','+h+','+tier.ao;if(key===size)return;free();const s=k=>[Math.max(1,Math.ceil(w/k)),Math.max(1,Math.ceil(h/k))],make=(k,o={})=>tools.target(...s(k),{type,...o});
   T={hdr:make(1,P.air?{depthTexture:true}:{depth:true}),ldr:tools.target(w,h),a:make(4),b:make(4),c:make(16),d:make(16),...(P.air?{air:make(2),calm:make(2)}:{})};size=key;
  }
  const into=t=>{gl.bindFramebuffer(gl.FRAMEBUFFER,t?t.fb:null);if(t)gl.viewport(0,0,t.w,t.h);};
  function begin(w,h,tier){prepare(w,h,tier);into(T.hdr);return true;}
  // `v` : regard, exposition, brume et réglages d'ombre ; `bindAir` lie le champ, les ombres et les lampes.
  function finish(v,bindAir){
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);gl.depthMask(false);const look=(p,t)=>{p.f2('angles',v.yaw,v.pitch);p.f1('aspect',v.aspect);p.f3('eye',v.eye);p.f2('size',t.w,t.h);p.tex('depth',T.hdr.depth,0);};let passes=0;
   if(P.air){into(T.air);P.air.use();bindAir(P.air);look(P.air,T.air);tools.fill(P.air);into(T.calm);P.calm.use();look(P.calm,T.calm);P.calm.tex('air',T.air.t,1);tools.fill(P.calm);passes+=2;}
   if(v.lit){into(T.a);P.bright.use();P.bright.tex('hdr',T.hdr.t,0);P.bright.f2('size',T.a.w,T.a.h);tools.fill(P.bright);
   const blur=(from,to,x,y)=>{into(to);P.blur.use();P.blur.tex('image',from.t,0);P.blur.f2('way',x/from.w,y/from.h);tools.fill(P.blur);};
   blur(T.a,T.b,1,0);blur(T.b,T.a,0,1);blur(T.a,T.c,2,0);blur(T.c,T.d,0,1.4);blur(T.d,T.c,1.6,0);passes+=6;}
   into(T.ldr);const p=P.merge;p.use();if(P.air){look(p,T.air);p.tex('air',T.calm.t,2);}p.f1('airy',P.air?1:0);p.f1('lit',v.lit?1:0);p.tex('hdr',T.hdr.t,1);p.tex('fine',T.a.t,3);p.tex('wide',T.c.t,4);tools.fill(p);
   into(null);gl.viewport(0,0,T.ldr.w,T.ldr.h);P.edge.use();P.edge.tex('image',T.ldr.t,0);P.edge.f2('size',T.ldr.w,T.ldr.h);tools.fill(P.edge);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);return passes+2;
  }
  return{begin,finish,free,get air(){return Boolean(P?.air);}};
 }
 return Object.freeze({create,TONE,LAMP_VS,LAMP,rules:R});
});
