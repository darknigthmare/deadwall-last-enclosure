// Ciel, météo et lumière dans les vues de dessus : cité et sorties régionales (docs/ATMOSPHERE_219.md).
// Présentation seule : lit l'état dérivé par `atmosphere219.js` et ajoute l'ombre des nuages (les mêmes que dans la vue
// FPS), l'ombre portée des bâtiments et des arbres selon l'heure, les flaques, les impacts de pluie, la brume du matin,
// la neige, la teinte du jour, le halo des lampes et les éclairs. Ni stock, ni dégât, ni tirage du jeu, ni horloge, ni sauvegarde.
// La nuit noire garde son masque : rien n'est ajouté au-dessus d'elle.
(function(root,factory){
 const api=factory(root);
 root.DeadwallSkyScene219=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root.document){
  const mount=()=>root.setTimeout(()=>{try{if(root.DEADWALL)api.install(root.DEADWALL,root.document);}catch(error){/* un affichage facultatif ne bloque jamais le jeu */}},0);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
})(globalThis,function(root){
 'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),A=root.DeadwallAtmosphere219||(typeof require==='function'?require('./atmosphere219.js'):null);
 const R=C.Atmosphere219Rules,S=R.scene,UNIT=A.UNIT,clamp=(v,a,b)=>v<a?a:v>b?b:v,TAU=Math.PI*2;
 // Repère commun aux deux vues, en mètres : la cité est posée à sa place dans la région.
 function viewOf(g){
  const p=g.frontier?.position?.();
  if(p?.active){if(p.z!==0||p.inside)return null;const s=g.frontier.scale?.();if(!(s>0))return null;return{region:true,x:p.x,y:p.y,scale:s};}
  const zoom=Number(g.camera?.zoom);if(!(zoom>0))return null;let home=null;try{home=root.DeadwallAtlasProjection?.home?.(g);}catch{home=null;}
  return{region:false,x:(home?.minX||0)+g.camera.x/UNIT,y:(home?.minY||0)+g.camera.y/UNIT,scale:zoom*UNIT};
 }
 // Hauteur d'un bâtiment pour son ombre, en mètres ; pièges et champs n'en portent pas.
 function heightOf(b){
  const d=b.def||{},vertical=C.VerticalCitadel175?.bases?.[b.type];if(vertical)return vertical.height;
  if(d.trap||d.flat||b.type==='spikes'||b.type==='farm'||/Road|road|Ditch|moat/i.test(b.type))return 0;
  if(d.gate)return 4;if(d.wall)return 3;if(b.type==='watchtower'||d.urbanKind&&d.light)return 6;
  return clamp(Math.min(b.w||2,b.h||2)*.7,2.2,4.6);
 }
 // Ombre d'une emprise balayée par un vecteur : contour convexe à six sommets.
 function sweep(l,t,r,b,dx,dy){const ax=dx>=0?l:r,bx=dx>=0?r:l,ay=dy>=0?t:b,by=dy>=0?b:t;return[ax,ay,bx,ay,bx+dx,ay+dy,bx+dx,by+dy,ax+dx,by+dy,ax,by];}
 function castVector(a){const z=Math.max(.05,a.light[2]),k=Math.min(S.castReach,1/z);return[-a.light[0]*k*UNIT,-a.light[1]*k*UNIT];}
 const castStrength=a=>S.cast*(a.isSun?1:.5)*clamp(a.light[2]/.12,0,1)*(1-.85*clamp((a.cover-.55)/.4,0,1))*(a.blackout?0:1);

 function install(g,doc){
  if(!g||g.skyScene219||typeof g.drawRain!=='function')return false;
  const canvases={},stats={frames:0,casts:0,cells:0};let state=null,stamp='';
  const low=()=>g.settings?.quality==='low';
  // Un seul relevé par image : le même ciel sert au sol, à la pluie et à la nuit.
  const current=()=>{const key=[g.elapsed,g.dayClock,g.weather,g.world?.seed,g.phase,g.wave,g.settings?.reducedMotion].join(':');if(key!==stamp||!state){state=A.read(g);stamp=key;}return state;};
  function raster(name,w,h){let c=canvases[name];if(!c){const el=doc.createElement('canvas'),x=el.getContext?.('2d');if(!x?.createImageData)return null;c=canvases[name]={el,x,image:null};}if(c.el.width!==w||c.el.height!==h||!c.image){c.el.width=w;c.el.height=h;c.image=c.x.createImageData(w,h);}return c;}
  // Voile lissé calculé sur une petite grille puis agrandi : coût constant, sans couture ni saut au défilement.
  function veil(ctx,name,view,rgb,alphaAt){
   const w=S.grid,h=Math.max(8,Math.round(w*g.height/g.width)),c=raster(name,w,h);if(!c)return;
   const data=c.image.data,mx=g.width/view.scale/w,my=g.height/view.scale/h,x0=view.x-g.width/view.scale/2,y0=view.y-g.height/view.scale/2;
   for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){data[i]=rgb[0];data[i+1]=rgb[1];data[i+2]=rgb[2];data[i+3]=alphaAt(x0+(x+.5)*mx,y0+(y+.5)*my)*255;}
   stats.cells=w*h;c.x.putImageData(c.image,0,0);ctx.imageSmoothingEnabled=true;ctx.drawImage(c.el,0,0,g.width,g.height);
  }
  const tint=(ctx,mode,color)=>{ctx.globalCompositeOperation=mode;ctx.fillStyle=color;ctx.fillRect(0,0,g.width,g.height);ctx.globalCompositeOperation='source-over';};
  // Sol blanchi par la neige, sous les bâtiments et les acteurs. `box` en mètres du repère commun, peinte dans le rectangle `at`.
  function whiten(ctx,box,at){
   const a=current();if(a.white<.01)return;
   if(low()){ctx.save();ctx.fillStyle=`rgba(222,230,236,${(R.snow.veil*.85*a.white).toFixed(3)})`;ctx.fillRect(...at);ctx.restore();return;}
   const map=A.cloudMap(a.seed^0x5e0),w=S.grid*2,h=Math.max(8,Math.round(w*box[3]/box[2])),c=raster('snow',w,h);if(!c)return;
   const data=c.image.data;for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const mx=box[0]+(x+.5)*box[2]/w,my=box[1]+(y+.5)*box[3]/h;data[i]=222;data[i+1]=230;data[i+2]=236;data[i+3]=R.snow.veil*A.opacity(A.mapAt(map,mx*5.2,my*5.2),a.white)*255;}
   c.x.putImageData(c.image,0,0);ctx.save();ctx.imageSmoothingEnabled=true;ctx.drawImage(c.el,...at);ctx.restore();
   root.DeadwallMatter219?.wash(ctx,'snow',...at,{unit:at[2]/box[2],alpha:a.white});
  }
  // Flocons : mêmes règles que les impacts de pluie, position tirée du temps de jeu et du chemin du vent, ancrée au sol.
  function flakes(ctx){
   const a=current(),view=viewOf(g);if(!view)return;
   const still=g.settings?.reducedMotion,time=still?0:g.elapsed,blown=still?0:a.drift[0]/R.driftScale,W=g.width+40,H=g.height+40,ox=view.x*view.scale,oy=view.y*view.scale,wrap=(v,n)=>((v%n)+n)%n,n=Math.round((low()?R.snow.flakesLow:R.snow.flakes)*(.25+.75*a.snow));
   ctx.save();ctx.fillStyle=`rgba(236,242,246,${(.5+.3*a.snow).toFixed(3)})`;ctx.beginPath();
   for(let i=0;i<n;i++){const near=i%3,r=.9+near*.55,x=wrap(A.hash(i,3,53)*W+blown*(.5+near*.3)+Math.sin(time*.9+i)*7-ox,W)-20,y=wrap(A.hash(i,5,59)*H+time*(38+near*22+i%7*3)-oy,H)-20;ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,TAU);}
   ctx.fill();ctx.restore();
  }
  // Au sol de la cité, sous les bâtiments et les acteurs : flaques puis ombres portées.
  function ground(ctx,v){
   const a=current(),home=viewOf(g);stats.casts=0;
   if(home){const o=root.DeadwallAtlasProjection?.home?.(g),w=v.right-v.left,h=v.bottom-v.top;whiten(ctx,[(o?.minX||0)+v.left/UNIT,(o?.minY||0)+v.top/UNIT,w/UNIT,h/UNIT],[v.left,v.top,w,h]);}
   if(a.wet>.08&&!low()){
    const cell=150,x0=Math.floor(v.left/cell),x1=Math.ceil(v.right/cell),y0=Math.floor(v.top/cell),y1=Math.ceil(v.bottom/cell),seed=a.seed,size=g.local?.size||C.WORLD_SIZE,shape=(inset)=>{
     ctx.beginPath();for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const k=A.hash(x,y,seed);if(k>.2+.4*a.wet)continue;const px=(x+.2+A.hash(y,x,seed^5)*.6)*cell,py=(y+.2+A.hash(x,y,seed^9)*.6)*cell,r=(9+A.hash(x+7,y,seed)*20)*(.55+.45*a.wet)*inset;if(px<0||py<0||px>size||py>size)continue;ctx.moveTo(px+r,py);ctx.ellipse(px,py,r,r*.5,0,0,TAU);ctx.moveTo(px+r*1.3,py+r*.35);ctx.ellipse(px+r*.6,py+r*.35,r*.7,r*.33,0,0,TAU);}};
    ctx.save();ctx.fillStyle=`rgba(14,19,22,${(.3*a.wet).toFixed(3)})`;shape(1);ctx.fill();
    const sky=a.ambient,m=Math.max(...sky,.001);ctx.fillStyle=`rgba(${sky.map(c=>Math.round(120+100*c/m)).join()},${(.16*a.wet*(.3+.7*a.day)).toFixed(3)})`;shape(.78);ctx.fill();ctx.restore();
   }
   const strength=castStrength(a);
   if(!low()&&home&&root.DeadwallMatter219?.enabled()){
    const strength=Math.min(.5,castStrength(a)*C.Matter219Rules.shade.strength);
    // Pénombre et occlusion au pied (src/matter219.js), en mètres de la cité ; refaites seulement quand un corps ou le soleil change.
    const world=g.world,[cx,cy]=castVector(a),m=1/UNIT;let count=0;for(const b of world.buildings.values())if(b.completed&&!b.dead)count++;
    stats.casts=root.DeadwallMatter219.shade(ctx,'city',{l:v.left*m,r:v.right*m,t:v.top*m,b:v.bottom*m},home.scale,{unit:UNIT,stamp:[count,world.buildings.size,world.navigationVersion,world.nodes.length,Math.round(strength*50),Math.round(g.dayClock*150)].join('.'),strength,cast:[cx*m,cy*m],bodies(box){
     const list=[],pad=S.castReach*7,out=(l,t,r,b)=>r+pad<box.l||l-pad>box.r||b+pad<box.t||t-pad>box.b;
     for(const b of world.buildings.values()){if(b.dead||!b.completed||out(b.left*m,b.top*m,b.right*m,b.bottom*m))continue;const h=heightOf(b);if(h>0)list.push({x:b.x*m,y:b.y*m,w:(b.right-b.left)*m-.15,h:(b.bottom-b.top)*m-.15,a:0,z:h});}
     for(const n of world.nodes)if(!n.depleted&&!out(n.x*m,n.y*m,n.x*m,n.y*m)){if(n.type==='wood')list.push({x:n.x*m,y:n.y*m,r:1.05,z:3,round:true});}
     return list;}})||0;return;
   }
   if(strength<.012)return;
   const [dx,dy]=castVector(a),clockwise=(dx>=0)===(dy>=0),reach=S.castReach*UNIT*7;ctx.save();ctx.fillStyle=`rgba(9,13,20,${strength.toFixed(3)})`;ctx.beginPath();
   for(const b of g.world.buildings.values()){
    if(stats.casts>=S.maxCast)break;if(b.dead||!b.completed||b.right+reach<v.left||b.left-reach>v.right||b.bottom+reach<v.top||b.top-reach>v.bottom)continue;
    const h=heightOf(b);if(h<=0)continue;const p=sweep(b.left+3,b.top+3,b.right-3,b.bottom-2,dx*h,dy*h);ctx.moveTo(p[0],p[1]);for(let i=2;i<12;i+=2)ctx.lineTo(p[i],p[i+1]);ctx.closePath();stats.casts++;
   }
   if(!low()){const length=Math.hypot(dx,dy)*3.4,angle=Math.atan2(dy,dx);for(const n of g.world.nodes){if(stats.casts>=S.maxCast)break;if(n.type!=='wood'||n.depleted||!g.visible(n.x,n.y,length+30,v))continue;const cx=n.x+Math.cos(angle)*length*.5,cy=n.y+Math.sin(angle)*length*.5,rx=length*.5+9;ctx.moveTo(cx+Math.cos(angle)*rx,cy+Math.sin(angle)*rx);ctx.ellipse(cx,cy,rx,12,angle,0,TAU,!clockwise);stats.casts++;}}
   ctx.fill();ctx.restore();
  }
  // Ombres d'une sortie régionale : bâtiments, arbres et rochers, une seule fois par calque.
  function regionShade(ctx,{world,places,scale,taken,screen}){
   const M=root.DeadwallMatter219;if(!M?.enabled())return;const a=current(),strength=Math.min(.5,castStrength(a)*C.Matter219Rules.shade.strength),[cx,cy]=castVector(a),used=Object.keys(taken||{}).length;
   stats.casts=M.shade(ctx,'region',screen,scale,{stamp:[world.seed,places.length,used,Math.round(strength*50),Math.round(g.dayClock*150)].join('.'),strength,cast:[cx/UNIT,cy/UNIT],bodies(box){
    const list=[],pad=S.castReach*6,x=(box.l+box.r)/2,y=(box.t+box.b)/2,r=Math.hypot(box.r-box.l,box.b-box.t)/2+pad,near=q=>q.x>box.l-pad&&q.x<box.r+pad&&q.y>box.t-pad&&q.y<box.b+pad;
    for(const p of world.nearPOI(x,y,r)){if(p.context160?.mode==='open'||p.campaign205||g.worldEvolution?.structureDestroyed?.(p.id))continue;list.push({x:p.x,y:p.y,w:p.w-.2,h:p.h-.2,a:p.a||0,z:p.type==='ruin'?1.6:clamp(3*Math.max(1,p.floors||1),3,9)});}
    for(const chunk of world.around(x,y,r)){
     for(const t of chunk.trees)if(near(t)&&(taken?.[t.id]||0)<t.amount-.001)list.push({x:t.x,y:t.y,r:Math.max(.7,(t.canopy||2)*.8),z:clamp((t.canopy||2)*.75,1,3.4),round:true});
     for(const t of chunk.rocks)if(near(t)&&(taken?.[t.id]||0)<t.amount-.001)list.push({x:t.x,y:t.y,r:(t.r||.6)*.9,z:(t.r||.6)*.5,round:true});}
    return list;}})||0;
  }
  function before(ctx){
   const a=current(),view=viewOf(g);if(!view)return;stats.frames++;ctx.save();
   const sun=(a.isSun?1:.45)*clamp(a.light[2]/.15,0,1)*(a.blackout?0:1);
   if(sun>.02){const map=A.cloudMap(a.seed),reach=R.layer.base/Math.max(.22,a.light[2]),ox=a.light[0]*reach-a.drift[0],oy=a.light[1]*reach-a.drift[1],k=S.shadow*sun;veil(ctx,'cloud',view,[8,14,24],(x,y)=>k*A.opacity(A.mapAt(map,x+ox,y+oy),a.cover));}
   if(!low()){
    if(a.golden>.02)tint(ctx,'soft-light',`rgba(255,150,62,${(S.golden*2*a.golden).toFixed(3)})`);
    if(a.day<.6&&!a.blackout)tint(ctx,'soft-light',`rgba(70,112,190,${(S.moonlight*2*(1-a.day)).toFixed(3)})`);
    if(a.wet>.05)tint(ctx,'source-over',`rgba(28,38,46,${(S.wetTint*a.wet).toFixed(3)})`);
    if(a.mist>.03){const map=A.cloudMap(a.seed^0x219),layers=root.DeadwallMatter219?.enabled()?C.Matter219Rules.mist.layers:null;
     // Trois nappes glissant à des vitesses différentes, réunies dans un seul voile : une seule recopie plein écran.
     if(layers)veil(ctx,'mist',view,[196,203,199],(x,y)=>{let clear=1;for(let i=0;i<layers.length;i++){const [freq,wind,lift,part]=layers[i];clear*=1-Math.min(.9,S.mist*a.mist*part*(.2+1.6*A.mapAt(map,x*freq*lift-a.drift[0]*wind+i*37,y*freq*lift-a.drift[1]*wind)));}return 1-clear;});
     else veil(ctx,'mist',view,[196,204,200],(x,y)=>S.mist*a.mist*(.35+1.3*A.mapAt(map,x*5.2-a.drift[0]*1.4,y*5.2-a.drift[1]*1.4)));}
   }
   ctx.restore();
  }
  // Impacts et second rideau de pluie : positions tirées du temps de jeu par hachage pur, ancrées au sol.
  function after(ctx){
   const a=current(),view=viewOf(g);if(!view||a.rain<.02||g.settings?.reducedMotion)return;
   const time=g.elapsed,W=g.width+80,H=g.height+80,ox=view.x*view.scale,oy=view.y*view.scale,wrap=(v,n)=>((v%n)+n)%n,k=clamp(view.scale/32,.5,1.6);ctx.save();
   const n=Math.round((low()?S.splashesLow:S.splashes)*a.rain);ctx.strokeStyle=`rgba(196,212,216,${(.16+.2*a.rain).toFixed(3)})`;ctx.lineWidth=1;ctx.beginPath();
   for(let i=0;i<n;i++){const t=time*2.6+i*.618,slot=Math.floor(t),age=t-slot,x=wrap(A.hash(i,slot,41)*W-ox,W)-40,y=wrap(A.hash(slot,i,43)*H-oy,H)-40,r=(1+age*4.5)*k;ctx.moveTo(x+r,y);ctx.ellipse(x,y,r,r*.45,0,0,TAU);if(age<.35){ctx.moveTo(x,y);ctx.lineTo(x,y-4*k*(1-age));}}
   ctx.stroke();
   if(!low()){const slant=clamp(a.wind,-160,160)*.03;ctx.strokeStyle=`rgba(168,184,190,${(.05+.07*a.rain).toFixed(3)})`;ctx.beginPath();for(let i=0;i<S.farStreaks*a.rain;i++){const y=wrap(A.hash(i,7,47)*H+time*(420+i%5*40),H)-40,x=wrap(A.hash(i,Math.floor((time*(420+i%5*40)+A.hash(i,7,47)*H)/H),49)*W+y*slant*.02,W)-40;ctx.moveTo(x,y);ctx.lineTo(x-slant*.5,y+9);}ctx.stroke();}
   ctx.restore();
  }
  let halo=null;
  function haloSprite(){if(halo)return halo;const el=doc.createElement('canvas'),x=el.getContext?.('2d');if(!x?.createRadialGradient)return null;el.width=el.height=128;const s=x.createRadialGradient(64,64,0,64,64,64);s.addColorStop(0,'rgba(255,196,118,1)');s.addColorStop(.3,'rgba(226,150,78,.5)');s.addColorStop(1,'rgba(120,70,30,0)');x.fillStyle=s;x.fillRect(0,0,128,128);return halo=el;}
  function above(ctx){
   const a=current();if(a.blackout||g.frontier?.active?.())return;
   const night=1-a.day;if(night>.25&&!low()&&g.nightwatch?.sources){const sprite=haloSprite(),bloom=root.DeadwallMatter219?.enabled()?C.Matter219Rules.bloom:null;if(sprite){ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=S.glow*night*(1+.4*a.wet);
     for(const l of g.nightwatch.sources()){if(l.color||l.id==='ambient-player'||l.half<Math.PI)continue;const zoom=g.camera.zoom,x=(l.x-g.camera.x)*zoom+g.width/2+(g.frameShake?.x||0),y=(l.y-g.camera.y)*zoom+g.height/2+(g.frameShake?.y||0),r=l.r*zoom*.8;if(x+r<0||y+r<0||x-r>g.width||y-r>g.height)continue;ctx.drawImage(sprite,x-r,y-r,r*2,r*2);if(bloom){const k=Math.max(5,r*bloom.radius);ctx.globalAlpha=bloom.core*night;ctx.drawImage(sprite,x-k,y-k,k*2,k*2);ctx.globalAlpha=S.glow*night*(1+.4*a.wet);}}ctx.restore();}}
   if(a.flash>.01){ctx.save();ctx.fillStyle=`rgba(205,220,246,${(a.flash*.42).toFixed(3)})`;ctx.fillRect(0,0,g.width,g.height);ctx.restore();}
  }
  // Courbe filmique commune, posée par le navigateur sur l'image finie de la cité et de la région : rien n'est relu ni recopié.
  let toned=null;
  function film(){
   const on=!!root.DeadwallMatter219?.enabled(),style=g.canvas?.style;if(on===toned||!style)return;toned=on;if(!on){style.filter='';return;}
   if(!doc.getElementById?.('film219')){const ns='http://www.w3.org/2000/svg',el=(tag,at)=>{const e=doc.createElementNS(ns,tag);for(const k in at)e.setAttribute(k,at[k]);return e;},svg=el('svg',{width:0,height:0,'aria-hidden':'true',style:'position:absolute'}),filter=el('filter',{id:'film219','color-interpolation-filters':'sRGB'}),map=el('feComponentTransfer',{}),table=root.DeadwallMatter219.curve().join(' ');
    for(const f of ['feFuncR','feFuncG','feFuncB'])map.append(el(f,{type:'table',tableValues:table}));filter.append(map);svg.append(filter);doc.body.append(svg);}
   style.filter='url(#film219)';
  }
  const guard=(paint,...args)=>{if(g.state!=='playing')return;try{paint(...args);}catch(error){/* une image sans effet vaut mieux qu'un jeu arrêté */}};
  const drawGround=g.drawGround?.bind(g);if(drawGround)g.drawGround=(ctx,v,...rest)=>{const r=drawGround(ctx,v,...rest);guard(ground,ctx,v);return r;};
  const rain=g.drawRain.bind(g);g.drawRain=(ctx,...rest)=>{guard(()=>{root.DeadwallMatter219?.pump(current(),g.dayClock);film();});guard(before,ctx);let cold=false;guard(()=>{cold=current().snow>.02;if(cold)flakes(ctx);});if(cold)return;const r=rain(ctx,...rest);guard(after,ctx);return r;};
  const night=g.drawNight?.bind(g);if(night)g.drawNight=(ctx,...rest)=>{const r=night(ctx,...rest);guard(above,ctx);return r;};
  g.skyScene219=Object.freeze({current,
   // Sol d'une sortie régionale : appelé par src/frontier-art.js avant les acteurs, vue en mètres.
   regionGround:(ctx,v,scene)=>{guard(whiten,ctx,[v.l,v.t,v.r-v.l,v.b-v.t],[v.l,v.t,v.r-v.l,v.b-v.t]);if(scene&&!low())guard(regionShade,ctx,scene);},
   // Ce qui change dans ce sol : épaisseur de neige, force et direction du soleil.
   plateStamp:()=>{const a=current();return[Math.round(a.white*30),Math.round(castStrength(a)*30),Math.round(g.dayClock*48)].join('.');},view:()=>viewOf(g),diagnostics:()=>({...stats})});return true;
 }
 return Object.freeze({install,viewOf,heightOf,sweep,castVector,castStrength});
});
