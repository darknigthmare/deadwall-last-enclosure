/* A true black mask with light openings. Automatic guns cannot acquire unlit targets. */
(function(root){
 'use strict';const C=typeof module!=='undefined'&&module.exports?require('./core.js'):root.DeadwallCore,R=C.Urban.RULES;
 const live=b=>b&&!b.dead&&b.health>0,angleDiff=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 function scheduled(wave){return Number.isInteger(wave)&&wave>=R.blackoutFirst&&(wave-R.blackoutFirst)%R.blackoutEvery===0;}
 // Contour éclairé d'une source, arrêté par ce que rend `at(x, y)` ; `reach` borne encore un rayon. En hauteur, rien ne l'arrête.
 function cast(l,at,reach){
  const p=l.half<Math.PI?[{x:l.x,y:l.y}]:[],n=l.half<Math.PI?32:R.lightRays;for(let i=0;i<=n;i++){const a=l.angle-l.half+2*l.half*i/n,cos=Math.cos(a),sin=Math.sin(a);let r=l.r;if(l.z>0){p.push({x:l.x+cos*r,y:l.y+sin*r});continue;}for(let k=R.lightStep;k<=l.r;k+=R.lightStep){const x=l.x+cos*k,y=l.y+sin*k,b=at(x,y);if(live(b)&&b.completed&&b.id!==l.id&&!(b.def.gate&&b.gateMode==='open')){r=k;break;}}if(reach)r=reach(r,cos,sin);p.push({x:l.x+cos*r,y:l.y+sin*r});}return p;
 }
 // Faisceau fondu : ouverture du voile selon l'angle et la distance, calculée une fois par ouverture de projecteur puis étirée à
 // l'écran. Même lumière que `LAYERS` secteurs emboîtés, sans leurs marches ; un grain fixe d'un demi-niveau casse les dernières.
 const FADE=[[0,.2],[.3,.17],[.6,.09],[.85,.025],[1,0]],LAYERS=14,BEAMS=new Map();
 function beam(half){
  if(!(half>0&&half*1.12<Math.PI/2))return null;if(BEAMS.has(half))return BEAMS.get(half);
  let made=null;
  try{
   const w=512,side=Math.sin(half*1.12),h=Math.ceil(w*side*2),canvas=root.document.createElement('canvas');canvas.width=w;canvas.height=h;
   const c=canvas.getContext('2d'),image=c.createImageData(w,h),data=image.data;
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const x=(i+.5)/w,y=((j+.5)/h*2-1)*side,d=Math.hypot(x,y),t=Math.max(0,Math.min(1,(1.12*half-Math.abs(Math.atan2(y,x)))/(.85*half)));if(d>=1||!t)continue;
    let k=1;while(FADE[k][0]<d)k++;const [a,p]=FADE[k-1],[b,q]=FADE[k],one=p+(q-p)*(d-a)/(b-a),grain=Math.sin(i*12.9898+j*78.233)*43758.5453;
    data[(j*w+i)*4+3]=Math.floor((1-(1-one)**(LAYERS*t*t*(3-2*t)))*255+grain-Math.floor(grain));
   }
   c.putImageData(image,0,0);made={canvas,side};
  }catch(error){made=null;}
  if(BEAMS.size>8)BEAMS.clear();BEAMS.set(half,made);return made;
 }
 // Voile de nuit percé par les sources. `soft` : un faisceau en hauteur (`z`) s'éteint vers ses bords et avec la distance.
 function veil(m,lights,{width,height,opacity,zoom,sx,sy,polygon,soft=false}){
  m.setTransform(1,0,0,1,0,0);m.globalCompositeOperation='source-over';m.globalAlpha=1;m.clearRect(0,0,width,height);m.fillStyle='rgba(0,0,0,'+opacity+')';m.fillRect(0,0,width,height);
  for(const l of lights){const x=sx(l.x),y=sy(l.y),r=l.r*zoom;if(x+r<0||y+r<0||x-r>width||y-r>height)continue;
   if(soft&&l.z>0){
    const sprite=beam(l.half);
    if(sprite){m.save();m.globalCompositeOperation='destination-out';m.translate(x,y);m.rotate(l.angle);m.translate(0,-sprite.side*r);m.drawImage(sprite.canvas,0,0,r,2*sprite.side*r);m.restore();continue;}
    // Sans image de pixels : secteurs emboîtés, chacun ôte un peu du voile, le cœur les reçoit tous.
    const grad=m.createRadialGradient(x,y,0,x,y,r);for(const [at,a]of FADE)grad.addColorStop(at,'rgba(0,0,0,'+a+')');
    m.save();m.globalCompositeOperation='destination-out';m.fillStyle=grad;for(let k=0;k<LAYERS;k++){const half=l.half*(1.12-.85*k/(LAYERS-1));m.beginPath();m.moveTo(x,y);m.arc(x,y,r,l.angle-half,l.angle+half);m.closePath();m.fill();}m.restore();continue;
   }
   const p=polygon(l);m.save();m.beginPath();p.forEach((v,i)=>i?m.lineTo(sx(v.x),sy(v.y)):m.moveTo(sx(v.x),sy(v.y)));m.closePath();m.clip();m.globalCompositeOperation='destination-out';const grad=m.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'rgba(0,0,0,1)');grad.addColorStop(.55,'rgba(0,0,0,.98)');grad.addColorStop(.76,'rgba(0,0,0,.8)');grad.addColorStop(1,'rgba(0,0,0,0)');m.fillStyle=grad;m.fillRect(x-r,y-r,r*2,r*2);m.restore();}
 }
 function install(g){if(g.nightwatch)return g.nightwatch;let mask=null,maskStamp=null,polygonRevision=0,polygons=new Map(),revision='',staticSources=[],scenePlan=null,sceneWalls=[];
  function clearPolygons(){polygons.clear();polygonRevision++;maskStamp=null;}
  function syncScene(){
   const plan=g.exploration125?.generation===4?g.exploration125.plan:null;
   if(plan!==scenePlan){scenePlan=plan;sceneWalls=(plan?.solids||[]).filter(b=>['station-wall','house','settlement-building','palisade','yard-prop'].includes(b.kind));clearPolygons();}
  }
  function sceneDistance(from,to){
   syncScene();
   const dx=to.x-from.x,dy=to.y-from.y,length=Math.hypot(dx,dy);let nearest=1;
   for(const b of sceneWalls){if(Math.max(from.x,to.x)<b.x||Math.min(from.x,to.x)>b.x+b.w||Math.max(from.y,to.y)<b.y||Math.min(from.y,to.y)>b.y+b.h)continue;let enter=0,exit=1;for(const [start,delta,lo,hi] of [[from.x,dx,b.x,b.x+b.w],[from.y,dy,b.y,b.y+b.h]]){if(Math.abs(delta)<1e-8){if(start<lo||start>hi){enter=2;break;}}else{const a=(lo-start)/delta,c=(hi-start)/delta;enter=Math.max(enter,Math.min(a,c));exit=Math.min(exit,Math.max(a,c));}}if(enter<=exit&&exit>=0&&enter>=0)nearest=Math.min(nearest,enter);}
   return length*nearest;
  }
  const state=()=>g.urban.lightingState();
  function isBlackout(){return g.state==='playing'&&!g.gameOver&&['assault','aftermath'].includes(g.phase)&&scheduled(g.wave)&&state().skipNightWave!==g.wave;}
  function forecast(){return scheduled(g.wave)&&state().skipNightWave!==g.wave;}
  function invalidate(){revision='';maskStamp=null;}
  function sources(limit=true){const key=[g.elapsed,g.world.navigationVersion,g.phase,g.resources.fuel>0].join(':');
   if(key!==revision){revision=key;staticSources=[];for(const b of g.world.buildings.values()){
    if(!live(b)||!b.completed||!b.powered||b.siegeOffline||b.territoryOffline||!b.def.light)continue;
    if(g.cityLaws219?.darkens?.(b))continue;
    if(isBlackout()&&b.type!=='core'&&!b.def.powerUse&&!b.def.powerGen)continue;
    if((b.type==='generator'||b.def.generatorFuel)&&g.resources.fuel<=0)continue;
    staticSources.push({id:b.id,x:b.x,y:b.y,r:b.def.light,angle:(b.rotation||0)*Math.PI/2,half:b.def.beamHalfAngle||Math.PI});
   }
   for(const f of g.siege?.snapshot().fires||[]){const b=g.world.buildings.get(f.id);if(live(b))staticSources.push({id:b.id,x:b.x,y:b.y,r:110,half:Math.PI,angle:0,fire:true});}
   for(const f of g.greatWorks219?.beams?.()||[])staticSources.push(f);
   for(const f of g.corpseChain217?.fires?.()||[])staticSources.push({id:'heap-'+f.id,x:f.x,y:f.y,r:f.light,half:Math.PI,angle:0,fire:true});
   for(const f of g.corpseChain217?.lights?.()||[])staticSources.push({id:f.id,x:f.x,y:f.y,r:f.r,half:Math.PI,angle:0,fire:true});
   if(polygons.size>200)clearPolygons();}
   const list=staticSources.slice();const car=g.expeditions?.entity();if(car?.driving&&car.fuel>0)list.unshift({id:'exp-headlights',x:car.x,y:car.y,r:260,angle:car.angle,half:.55});if(live(g.player)&&!g.player.regionAbsent&&!isBlackout())list.push({id:'ambient-player',x:g.player.x,y:g.player.y,r:145,angle:0,half:Math.PI});if(live(g.player)&&!g.player.regionAbsent&&state().flashlight)list.unshift({id:'player',x:g.player.x,y:g.player.y,r:R.flashRange,angle:g.player.facing,half:R.flashHalfAngle});
   for(const e of g.essentials?.lights('local')||[])list.push({id:'kit-'+e.id,x:e.x,y:e.y,r:e.r,angle:0,half:Math.PI});
   for(const e of g.nightGear?.lights('local')||[])list.push({...e,angle:e.angle||0,half:Math.PI});
   for(const e of g.arsenal219?.lights('local')||[])list.push({...e,angle:0,half:Math.PI});
   return limit?list.sort((a,b)=>Math.hypot(a.x-g.camera.x,a.y-g.camera.y)-Math.hypot(b.x-g.camera.x,b.y-g.camera.y)).slice(0,R.maxLights):list;
  }
  // Une source en hauteur (`z`, faîte du rempart colossal) éclaire par-dessus les murs.
  function clear(from,to){if(from.z>0)return true;const dist=Math.hypot(to.x-from.x,to.y-from.y);if(sceneDistance(from,to)<dist-.01)return false;const n=Math.max(1,Math.ceil(dist/R.lightStep));for(let i=1;i<n;i++){const b=g.world.at(from.x+(to.x-from.x)*i/n,from.y+(to.y-from.y)*i/n);if(live(b)&&b.completed&&b.id!==from.id&&!(b.def.gate&&b.gateMode==='open'))return false;}return true;}
  function lit(point,ls=sources(false)){for(const l of ls){const dx=point.x-l.x,dy=point.y-l.y;if(dx*dx+dy*dy>(l.r*R.detectThreshold)**2)continue;if(l.half<Math.PI&&Math.abs(angleDiff(Math.atan2(dy,dx),l.angle))>l.half*.94)continue;if(clear(l,point))return true;}return false;}
  function visible(point){return !isBlackout()||lit(point);}
  function target(x,y,range){if(!isBlackout())return g.nearestZombie(x,y,range);const ls=sources(false);let best=range*range,result=null;for(const z of g.nearbyZombies(x,y,range)){const d=(x-z.x)**2+(y-z.y)**2;if(live(z)&&d<best&&lit(z,ls)){result=z;best=d;}}return result;}
  function polygon(l){const mobile=l.id==='player'||l.id==='exp-headlights'||String(l.id).startsWith('gear-'),key=[l.id,g.world.navigationVersion,mobile?Math.round(l.x/3):l.x,mobile?Math.round(l.y/3):l.y,Math.round(l.angle*100),l.r,l.half].join(':');if(polygons.has(key))return polygons.get(key);
   const p=cast(l,(x,y)=>g.world.at(x,y),(r,cos,sin)=>Math.min(r,sceneDistance(l,{x:l.x+cos*r,y:l.y+sin*r})));if(polygons.size>200)clearPolygons();polygons.set(key,p);return p;
  }
  const normal=g.drawNight.bind(g);
  function draw(ctx){const blackout=isBlackout(),opacity=g.fieldcraft?g.fieldcraft.opacity(blackout?1:Math.max(0,Math.min(1,1-g.daylight()))*.72):(blackout?1:Math.max(0,Math.min(1,1-g.daylight()))*.72);if(opacity<=.02)return;if(!mask)mask=document.createElement('canvas');if(mask.width!==g.width||mask.height!==g.height){mask.width=g.width;mask.height=g.height;maskStamp=null;}syncScene();const m=mask.getContext('2d');
   const zoom=g.camera.zoom,sx=x=>(x-g.camera.x)*zoom+g.width/2+(g.frameShake?.x||0),sy=y=>(y-g.camera.y)*zoom+g.height/2+(g.frameShake?.y||0);
   const lights=sources();
   // Keep one exact raster: animation time alone does not change a light hole.
   // Sources are still read every frame; movement, power, gates and opacity
   // immediately invalidate the raster without reducing authoritative lights.
   const stamp=[g.world,g.world.navigationVersion,scenePlan,polygonRevision,opacity,g.width,g.height,g.camera.x,g.camera.y,zoom,g.frameShake?.x||0,g.frameShake?.y||0];for(let i=0;i<lights.length;i++){const l=lights[i];stamp.push(l.id,l.x,l.y,l.r,l.angle,l.half);}
   if(!maskStamp||stamp.length!==maskStamp.length||stamp.some((value,i)=>value!==maskStamp[i])){
    veil(m,lights,{width:mask.width,height:mask.height,opacity,zoom,sx,sy,polygon,soft:true});
    maskStamp=stamp;
   }
   ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.drawImage(mask,0,0,g.width,g.height);ctx.restore();
   for(const l of lights){if(!l.color)continue;const x=sx(l.x),y=sy(l.y),r=l.r*zoom;if(x+r<0||y+r<0||x-r>g.width||y-r>g.height)continue;ctx.save();ctx.beginPath();polygon(l).forEach((v,i)=>i?ctx.lineTo(sx(v.x),sy(v.y)):ctx.moveTo(sx(v.x),sy(v.y)));ctx.closePath();ctx.clip();ctx.globalCompositeOperation='screen';ctx.globalAlpha=opacity*.17;const tint=ctx.createRadialGradient(x,y,0,x,y,r);tint.addColorStop(0,l.color);tint.addColorStop(.45,l.color+'b0');tint.addColorStop(1,l.color+'00');ctx.fillStyle=tint;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();}
  }
  g.drawNight=draw;
  const arrows=g.drawThreatArrows.bind(g);g.drawThreatArrows=(...args)=>{if(!isBlackout())return arrows(...args);};
  const metrics=g.refreshMetrics.bind(g);g.refreshMetrics=(...args)=>{const r=metrics(...args);invalidate();return r;};
  const director=g.updateDirector.bind(g);g.updateDirector=(...args)=>{const phase=g.phase,wave=g.wave,r=director(...args);if(phase!==g.phase||wave!==g.wave){invalidate();g.refreshMetrics(true);if(g.phase==='warning'&&forecast())g.notify('Nuit noire annoncée : alimentez les projecteurs. L commande la lampe personnelle.','danger');}return r;};
  for(const n of ['startNew','restoreSave']){const old=g[n].bind(g);g[n]=(...args)=>{const r=old(...args);invalidate();clearPolygons();return r;};}
  const api={isBlackout,forecast,sources,lit,visible,target,invalidate,draw,mask:()=>mask};g.nightwatch=Object.freeze(api);return g.nightwatch;
 }
 const api={scheduled,cast,veil,install};root.DeadwallNightwatch=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
