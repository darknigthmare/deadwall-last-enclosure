// Coopération : vues 2,5D et FPS de l'invité (specs/cooperation, tranche C6.2 ; décisions D1–D7 du 23 novembre 2026).
// L'invité ne simule rien. Ce module lit l'image reçue de l'hôte (décodée par src/coop-ui217.js) et la fait peindre par
// les peintres existants : ceux de la vue de cité (méthodes de dessin de `Game`, art des bâtiments et des acteurs) et le
// peintre FPS WebGL de la citadelle (`DeadwallVertical175Render.createFPS`). Il leur prête une façade de lecture :
// - aucune méthode de simulation n'est appelée (ni `update`, ni génération, ni tirage, ni horloge de jeu) ;
// - le temps d'animation est celui de l'hôte (`e` de l'image), interpolé entre les deux dernières images ;
// - les objets d'affichage gardés d'une peinture à l'autre ne servent qu'à la continuité des allures.
// Sans WebGL, la vue FPS renvoie `false` : l'interface repasse sur le peintre de dessus.
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DeadwallCoopViews218=api;
 if(root.document){
  const mount=()=>root.setTimeout(()=>{try{if(root.DEADWALL)api.install(root.DEADWALL,root.document);}catch(error){/* vues facultatives : la vue de dessus reste */}},0);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
})(globalThis,function(root){
 'use strict';
 const lib=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=lib('DeadwallCore','./core.js');
 const TILE=C?.TILE||32,VR=C?.VerticalCitadel175,RULES=C?.CoopViews217Rules,ENEMIES=C?.ENEMIES||{};
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),lerp=(a,b,t)=>a+(b-a)*t,finite=Number.isFinite;
 const angleLerp=(a,b,t)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;
 const GUEST_MODULE='coop218',UNIT=C?.CityGeometry202?.presentation?.projectedHeightUnitsPerMetre||0,WORKS=C?.GreatWorks219Rules?.works,WALL=WORKS?.colossalRampart;
 // Grands ouvrages de l'image, sous la forme que lisent leurs peintres (`silhouettes`, src/great-works217.js).
 function volumeOf(id,p){
  const heights=(WORKS?.[id]||C?.GreatWorks217Rules?.works?.[id])?.site.heights;if(!heights||!p)return null;const lift=n=>n*UNIT;
  return{id,left:p.gx*TILE,top:p.gy*TILE,right:(p.gx+p.w)*TILE,bottom:(p.gy+p.h)*TILE,steps:p.steps,total:heights.length,building:p.share>=0,done:p.steps===heights.length,
   height:p.steps?lift(heights[p.steps-1]):0,next:p.steps<heights.length?lift(heights[p.steps]):null,share:Math.max(0,p.share)/100,levels:heights.slice(0,p.steps).map(lift),scarred:p.scarred,wear:p.wear||0,...(p.lamps?{stair:p.stair,lamps:p.lamps}:{})};
 }
 const rampartOf=cur=>volumeOf('colossalRampart',cur?.pan),worksOf=cur=>[rampartOf(cur),...(cur?.works||[]).map(p=>volumeOf(p.id,p))].filter(Boolean);
 // Faisceaux servis des projecteurs, et lampes que l'hôte dit allumées : mêmes champs que la garde de nuit (src/nightwatch.js).
 const beamsOf=cur=>{const v=rampartOf(cur);return v?v.lamps.filter(l=>l.lit).map((l,k)=>({id:'rempart-'+k,x:l.x,y:l.y,r:WALL.lamps.light,half:WALL.lamps.half,angle:l.angle,z:v.height/UNIT+2.4})):[];};
 const lampsOf=scene=>[...scene.buildings.values()].filter(b=>b.completed&&b.powered&&b.def?.light>0).map(b=>({id:b.id,x:b.x,y:b.y,r:b.def.light,angle:(b.rotation||0)*Math.PI/2,half:b.def.beamHalfAngle||Math.PI})).concat(beamsOf(scene.cur),(scene.cur.places||[]).filter(v=>v.lit).map(v=>({id:'pyre219',x:v.x,y:v.y,r:C.CorpseChain217Rules.places.pyre.light,angle:0,half:Math.PI,fire:true})));
 // Nuit de l'hôte : même voile percé que la garde de nuit (src/nightwatch.js), avec les seules lumières de l'image. `false` sans calque.
 const CASTS=new WeakMap();
 function paintNight(ctx,f,scene,options){
  const N=root.DeadwallNightwatch,cur=scene.cur,opacity=cur.blackout===1?1:clamp(Number(cur.night)||0,0,1)*.72,W=f.width,H=f.height,zoom=f.camera.zoom;
  const mask=N?.veil&&options.mask?.(W,H),m=mask?.getContext?.('2d');if(!m)return false;if(opacity<=.02)return true;
  const at=(x,y)=>f.world.atCell(Math.floor(x/TILE),Math.floor(y/TILE)),far=l=>Math.hypot(l.x-f.camera.x,l.y-f.camera.y),fire=(b,r)=>b?[{id:b.id,x:b.x,y:b.y,r,angle:0,half:Math.PI,fire:true}]:[];
  const lights=[...lampsOf(scene),...f.corpseChain217.fires().filter(l=>l.light>0).map(l=>({id:'heap-'+l.id,x:l.x,y:l.y,r:l.light,angle:0,half:Math.PI,fire:true})),...(cur.blazes||[]).flatMap(q=>fire(scene.buildings.get(q.id),110))].sort((a,b)=>far(a)-far(b)).slice(0,C.Urban.RULES.maxLights-1);
  lights.push({id:'self',x:scene.self.x,y:scene.self.y,r:145,angle:0,half:Math.PI});
  // Contours gardés tant que l'image est la même ; celui de l'invité le suit.
  let casts=CASTS.get(cur);if(!casts)CASTS.set(cur,casts=new Map());
  const polygon=l=>{if(l.id==='self')return N.cast(l,at);const key=l.id+':'+(l.fire?1:0);if(!casts.has(key))casts.set(key,N.cast(l,at));return casts.get(key);};
  N.veil(m,lights,{width:W,height:H,opacity,zoom,sx:x=>(x-f.camera.x)*zoom+W/2,sy:y=>(y-f.camera.y)*zoom+H/2,polygon,soft:true});
  ctx.save();try{ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;ctx.drawImage(mask,0,0,W,H);}finally{ctx.restore();}
  return true;
 }
 // Calque refusé par le navigateur : la nuit simple prend le relais, rien n'a encore été peint.
 const attemptNight=(...a)=>{try{return paintNight(...a);}catch{return false;}};

 // Bâtiment d'affichage : mêmes accesseurs que le bâtiment de la partie (src/game.js), valeurs copiées de l'image.
 class Shown{
  constructor(b){this.read(b);this.dead=false;this.turretAngle=-Math.PI/2;this.flash=0;this.powered=true;this.underAttack=0;this.selected=false;this.priority=2;}
  read(b){
   this.id=b.id;this.type=b.type;this.gx=b.gx;this.gy=b.gy;this.w=b.w;this.h=b.h;this.rotation=b.rotation|0;this.geometryVersion202=b.gv===1?1:0;
   this.progress=b.flags&8?.5:1;this.powered=!(b.flags&32);this.gateMode=b.flags&4?'open':'auto';this.corpseLoad=b.corpses||0;this.hp=clamp(b.hp,0,100);return this;
  }
  get def(){try{return C.CityGeometry202.definition(this.type,this.geometryVersion202);}catch(error){return null;}}
  get x(){return (this.gx+this.w/2)*TILE;}get y(){return (this.gy+this.h/2)*TILE;}
  get left(){return this.gx*TILE;}get top(){return this.gy*TILE;}get right(){return (this.gx+this.w)*TILE;}get bottom(){return (this.gy+this.h)*TILE;}
  get completed(){return this.progress>=1;}get maxHealth(){return this.def?.health||100;}get health(){return Math.max(1,this.maxHealth*this.hp/100);}
  get size(){return[this.w,this.h];}
  contains(x,y,pad=0){return x>=this.left-pad&&x<=this.right+pad&&y>=this.top-pad&&y<=this.bottom+pad;}
 }

 // Façade de lecture d'une image : objets d'affichage seulement, jamais une référence vers l'image ni vers une partie.
 function createScene(){
  const buildings=new Map(),zombies=new Map(),units=new Map(),nodes=new Map(),giantStore=new Map();let nodeList=null,shownNodes=[],kinds=null;
  // Les objets d'affichage sont repris d'une peinture à l'autre (allure continue) ; ceux qui sortent de l'image sont oubliés.
  function keep(store,id,make){let o=store.get(id);if(!o){o=make();store.set(id,o);}o.seen218=true;return o;}
  function sweep(store){for(const [id,o] of store){if(!o.seen218)store.delete(id);else o.seen218=false;}}
  function read(st){
   const cur=st?.cur;if(!cur)return null;
   const prev=st.prev,t=clamp(st.t??1,0,1),self=st.self||cur.self;
   const elapsed=finite(prev?.e)&&finite(cur.e)?lerp(prev.e,cur.e,t):Number(cur.e)||0;
   for(const b of cur.buildings||[]){if(!C.CityGeometry202||!Object.hasOwn(C.BUILDINGS||{},b.type))continue;keep(buildings,b.id,()=>new Shown(b)).read(b).underAttack=cur.hits?.get?.(b.id)||0;}
   sweep(buildings);
   const before=new Map((prev?.zombies||[]).map(z=>[z.id,z]));
   for(const z of cur.zombies||[]){
    const p=before.get(z.id),d=ENEMIES[z.kind]||{radius:11,health:100},o=keep(zombies,z.id,()=>({id:z.id,kind:z.kind,anim:(z.id%17)*.37,charge:{stage:''},shieldImpact:0,rage:0,dead:false,maxHealth:100}));
    o.kind=z.kind;o.x=p?lerp(p.x,z.x,t):z.x;o.y=p?lerp(p.y,z.y,t):z.y;o.facing=p?angleLerp(p.facing||0,z.facing||0,t):z.facing||0;o.radius=d.radius||11;o.health=Math.max(1,z.hp??100);
   }
   sweep(zombies);
   // Grimpeurs des murs de citadelle : hauteur simulée par l'hôte, interpolée comme la position. Rien n'est déduit ici.
   const poses=new Map();for(const [id,p] of cur.climbers||[]){if(!zombies.has(id))continue;const q=prev?.climbers?.get?.(id),from=q?q.z:before.has(id)?0:p.z;poses.set(id,{z:lerp(from,p.z,t),site:p.site,level:-1,stage:p.stage,bridge:null});}
   const uBefore=new Map((prev?.units||[]).map(u=>[u.id,u])),actor=(id,make)=>keep(units,id,()=>({id,state:'guard',carry:0,maxCarry:1,supportActive:false,dead:false,radius:10,maxHealth:100,regionAbsent:false,...make}));
   for(const u of cur.units||[]){const p=uBefore.get(u.id),o=actor(u.id,{});o.kind=u.kind;o.x=p?lerp(p.x,u.x,t):u.x;o.y=p?lerp(p.y,u.y,t):u.y;o.facing=p?angleLerp(p.facing,u.facing,t):u.facing;o.health=Math.max(1,u.hp);}
   // Gens postés en hauteur (étages de citadelle, faîte du rempart) : hauteur simulée par l'hôte, interpolée.
   const perches=new Map();for(const [id,p] of cur.posts||[]){if(!units.has(id))continue;const q=prev?.posts?.get?.(id),from=q?q.z:uBefore.has(id)?0:p.z;perches.set(id,{z:lerp(from,p.z,t),px:p.wall?UNIT:VR?.projectedHeight||0,depth:p.depth,site:buildings.has(p.site)?p.site:null});}
   const mBefore=new Map((prev?.mates||[]).map(m=>[m[0],m])),mates=[];
   for(const m of cur.mates||[]){const p=mBefore.get(m[0]),o=actor(-1000-m[0],{});Object.assign(o,{kind:'soldier',name:String(m[1]),x:p?lerp(p[2],m[2],t):m[2],y:p?lerp(p[3],m[3],t):m[3],facing:p?angleLerp(p[4],m[4],t):m[4],dead:Boolean(m[5]),health:m[5]?0:100,mate218:true,look219:cur.looks?.mates?{outfit:cur.looks.mates}:null});mates.push(o);}
   const me=actor(-999,{});Object.assign(me,{kind:'soldier',x:self.x,y:self.y,facing:finite(st.aim)?st.aim:self.a||0,dead:Boolean(cur.self?.dead),health:Math.max(cur.self?.dead?0:1,cur.self?.hp??100),maxHealth:cur.self?.max||100,self218:true,look219:cur.looks?.mates?{outfit:cur.looks.mates}:null});
   sweep(units);
   const h=cur.host||{},ph=prev?.host,host={id:0,x:ph&&!ph.away?lerp(ph.x,h.x,t):h.x,y:ph&&!ph.away?lerp(ph.y,h.y,t):h.y,facing:ph?angleLerp(ph.a||0,h.a||0,t):h.a||0,vx:0,vy:0,
    health:h.dead?0:100,maxHealth:100,stamina:100,maxStamina:100,weapon:'rifle',invulnerable:0,reload:0,radius:14,dead:Boolean(h.dead||h.away),away:Boolean(h.away),host218:true,look219:cur.looks||null,...(cur.looks?.arm?{visualEquipmentId:cur.looks.arm,visualEquipmentCategory:C.Arsenal134Rules.catalog[cur.looks.arm].category,visualArticulated:true}:{})};
   if(ph&&finite(ph.x)&&finite(h.x)&&!ph.away){host.vx=(h.x-ph.x)*8;host.vy=(h.y-ph.y)*8;}
   // Gisements : objets gardés d'une image à l'autre (l'art y range l'espèce choisie) ; la liste ne change qu'avec le décor lent.
   if(cur.nodes!==nodeList){nodeList=cur.nodes;const next=(cur.nodes||[]).map(n=>Object.assign(keep(nodes,n.id,()=>({})),n)).sort((a,b)=>a.id-b.id);sweep(nodes);if(next.length!==shownNodes.length||next.some((n,i)=>n!==shownNodes[i]))shownNodes=next;}
   // Même liste tant qu'elle montre les mêmes gisements ; une autre quand leurs essences arrivent : le maillage FPS est gardé par liste.
   if((cur.flora||null)!==kinds&&!(kinds&&cur.flora&&shownNodes.every(n=>kinds.get(n.id)===cur.flora.get(n.id))))shownNodes=[...shownNodes];kinds=cur.flora||null;
   const gBefore=new Map((prev?.giants||[]).map(e=>[e.id,e])),giants=(cur.giants||[]).map(e=>{const p=gBefore.get(e.id);return Object.assign(keep(giantStore,e.id,()=>({})),e,{health:e.hp,x:p?lerp(p.x,e.x,t):e.x,y:p?lerp(p.y,e.y,t):e.y,yaw:p?angleLerp(p.yaw,e.yaw,t):e.yaw});});sweep(giantStore);
   const cBefore=prev?.cars?.[0],cars=(cur.cars||[]).map(v=>cur.looks?.car?{...v,look219:cur.looks.car}:v).map(v=>cBefore?{...v,x:lerp(cBefore.x,v.x,t),y:lerp(cBefore.y,v.y,t),a:angleLerp(cBefore.a,v.a,t)}:v);
   const decks=new Map();for(const d of cur.decks||[]){if(!decks.has(d.owner))decks.set(d.owner,[]);decks.get(d.owner).push(d);}
   return{cur,prev,t,elapsed,poses,perches,self:me,host,mates,buildings,zombies:[...zombies.values()],units:[...units.values()].filter(u=>!u.self218&&!u.mate218),decks,nodes:shownNodes,giants,cars};
  }
  return{read,buildings};
 }

 // ---- Relief de génération 12 (suite 219) : la carte d'affichage est refaite depuis la graine, une fois, par le générateur
 // pur du jeu ; son empreinte doit être celle de l'hôte. Sinon le sol reste plat et l'interface l'annonce.
 let relief={key:null,world:null};
 function reliefOf(cur,game){
  if(!cur?.relief)return null;
  const key=cur.seed+':'+cur.relief+(cur.town?.text?':relevé':'');if(relief.key===key)return relief.world;
  let world=null;
  try{const Map12=game?.world?.constructor,seed=Number(cur.seed)>>>0,town=cur.town?.text?root.DeadwallEarth219?.guest(cur.town.text,seed,cur.relief):null,d=town?.local||root.DeadwallOpenWorld217?.describe(seed);
   if(d?.digest===cur.relief&&typeof Map12==='function'){world=new Map12(seed,1,C.localMap217(C.LocalMap217Rules.generationTiles[12]),d);if(!world.terrain217)world=null;else if(town)world.earth219=town.record;}
  }catch(error){world=null;}
  relief={key,world};return world;
 }
 // Plan des abords d'une carte plate (routes, hameaux, stations, épaves) : fonction pure de la graine et de sa révision.
 let around={key:null,plan:null};
 function planOf(cur){
  if(!cur?.plan)return null;
  const key=[cur.seed,cur.size,cur.plan].join(':');if(around.key===key)return around.plan;
  let plan=null;
  try{const E=root.DeadwallExploration125,p=E.createFeaturePlan(Number(cur.seed)>>>0,cur.size,cur.plan),houses=[...(p.settlements||[]).flatMap(s=>s.buildings).map(b=>({b,lived:!!b.residential})),...p.backyards.map(y=>({b:y.house,lived:true}))];
   plan={plan:p,houses,solids:E.physicalSolids134(p),blocks:E.physicalSolids134(p).filter(s=>s.kind!=='house'&&s.kind!=='settlement-building')};
  }catch(error){plan=null;}
  around={key,plan};return plan;
 }
 // Monde d'affichage : celui du relief s'il existe, sinon un simple relevé ; ses listes sont celles de l'image.
 function worldOf(scene,options,extra){
  const own={buildings:scene.buildings,nodes:scene.nodes,...extra},w=reliefOf(scene.cur,options.game);
  return w?Object.assign(w,own):{seed:Number(scene.cur.seed)>>>0,...own};
 }

 // Eau de cité de l'image (K45), sous la forme que lisent les peintres de src/city-water219.js.
 function waterOf(cur,scene){
  const w=cur.water219;if(!w)return null;
  const tower=worksOf(cur).find(v=>v.id==='waterTower')||null;
  return{wells:w.wells,leaks:w.leaks,level:w.level,tower,cisterns:[...w.tanks].flatMap(([id,level])=>{const b=scene.buildings.get(id);return b?.type==='fireCistern'&&b.completed?[{b,level}]:[];}),dry:w.thirsty.map(id=>scene.buildings.get(id)).filter(Boolean)};
 }
 const skyOf=(f,water)=>{try{return water&&root.DeadwallWaterSurface219?.look(Object.assign(Object.create(f),{seasons219:{riverFrozen:()=>Boolean(f.frozen219)}}))||null;}catch(error){return null;}};
 const GROUND=Object.freeze({z:0,site:null,level:-1,stage:'ground',bridge:null}),poseOf=scene=>e=>scene.poses?.get(e?.id)||GROUND;
 // Siège lu dans l'image : amas en feu, vivants entassés, talus et brèches, sous la forme que lisent les peintres de l'hôte.
 function siegeOf(scene){
  const cur=scene.cur,cells=new Map(),proto=root.DeadwallSiegeView219,ramps=cur.ramps,banks=cur.banks;
  for(const b of scene.buildings.values())for(let x=0;x<b.w;x++)for(let y=0;y<b.h;y++)cells.set((b.gx+x)+':'+(b.gy+y),b);
  const ramp=b=>ramps?.get?.(b?.id)||0,bank=b=>banks?.get?.(b?.id)||0,lit=new Set((cur.fires||[]).map(f=>f.id));
  const fires=(cur.fires||[]).flatMap(f=>{const b=scene.buildings.get(f.id);return b&&cur.core&&proto?[proto.hearth(cur.core,b,f.load)]:[];});
  return{atCell:(x,y)=>cells.get(x+':'+y)||null,own:{core:()=>cur.core||null,earthworks217:{rampBonus:bank},hordeMass219:{ramp,masses:()=>[]},siege:{snapshot:()=>({fires:cur.blazes||[]})},corpseChain217:{fires:()=>fires,alight:id=>lit.has(id),views:()=>cur.places||[]},fallbackOrder:{breachList:()=>cur.breaches||[]},
   // Même question qu'au jeu : corps et vivants, moins ce qu'exige le talus ; un rempart de citadelle ne se franchit pas au sol.
   zombieCanClimb:(e,b)=>Boolean(b?.def?.wall&&!VR?.bases?.[b.type]&&(e.kind==='runner'||e.kind==='crawler')&&b.corpseLoad+ramp(b)-bank(b)>C.LINECARE_RULES.rampMin+e.id%(C.LINECARE_RULES.rampMax-C.LINECARE_RULES.rampMin+1))}};
 }

 // ---- Vue de cité 2,5D : les méthodes de dessin de `Game` (prototype, sans enveloppes de simulation) sur la façade.
 function painterOf(game){
  const proto=game&&Object.getPrototypeOf(game);
  return proto&&['drawBuilding','drawZombie','drawUnit','drawPlayer','drawGround','depthEntries','viewBounds','visible'].every(k=>typeof proto[k]==='function')?proto:null;
 }
 function facade(proto,scene,options){
  const f=Object.create(proto),cur=scene.cur,size=Number(cur.size)||C?.LOCAL_MAP217?.size||4096,siege=siegeOf(scene);
  const zoom=options.zoom||RULES?.iso?.zoom||1;
  // Propriétés propres (le prototype de `Game` porte des accesseurs comme `local`) : la façade ne touche jamais la partie.
  const own=values=>{for(const [k,value] of Object.entries(values))Object.defineProperty(f,k,{value,writable:true,configurable:true,enumerable:true});};
  own({
   ctx:options.ctx,dpr:options.dpr||1,width:options.width,height:options.height,state:'coop218',
   settings:{reducedMotion:Boolean(options.settings?.reducedMotion)},camera:{x:scene.self.x,y:scene.self.y,zoom,shake:0},
   elapsed:scene.elapsed,weather:clamp(Number(cur.w)||0,0,1),art:options.art||null,
   world:worldOf(scene,options,{atCell:siege.atCell,definition:type=>C.CityGeometry202?.definition(type,0)}),
   local:{size,tiles:Math.round(size/TILE)},zombies:scene.zombies,units:[...scene.units,...scene.mates.filter(m=>!m.dead),scene.self].filter(u=>!u.dead),
   player:scene.host,corpses:cur.corpses||[],...siege.own,vertical175:Object.freeze({enemyPose:poseOf(scene)}),particles:[],projectiles:[],floaters:[],depthQueue:[],crowdDetail:options.width>720&&scene.zombies.length<320,
   daylight:()=>clamp(1-(Number(cur.night)||0),0,1),dayClock:finite(cur.dc)?clamp(cur.dc,0,1):.5,frozen219:cur.water219?.frozen,exploration125:{layoutRevision:cur.plan||1},
  });
  return f;
 }
 // Étages d'une citadelle (lus dans l'image) : volume projeté au-dessus du socle, sans état propre.
 function drawDecks(ctx,b,boxes){
  if(!VR||!boxes?.length)return;
  const top=Math.max(...boxes.map(q=>q.z+q.d)),H=top*VR.projectedHeight,left=b.left,w=b.w*TILE,h=b.h*TILE,y=b.top-H;
  ctx.save();ctx.fillStyle='rgba(0,0,0,.3)';ctx.fillRect(left+16,b.top+10,w+H*.35,h);
  ctx.fillStyle='#414940';ctx.fillRect(left,y+h,w,Math.max(0,b.bottom-(y+h)));ctx.strokeStyle='#252d28';ctx.lineWidth=3;ctx.strokeRect(left,y+h,w,Math.max(0,b.bottom-(y+h)));
  for(let k=1;k<Math.ceil(top/3);k++){const line=b.bottom-k*3*VR.projectedHeight;ctx.strokeStyle=k%2?'#596053':'#353f36';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(left,line);ctx.lineTo(left+w,line);ctx.stroke();}
  ctx.fillStyle='#b2aa90';ctx.fillRect(left,y,w,h);ctx.fillStyle='#8d907e';ctx.fillRect(left+7,y+7,w-14,h-14);
  for(const q of boxes)if(q.module){ctx.fillStyle='#455449';ctx.fillRect(q.x*TILE,q.y*TILE-H,q.w*TILE,q.h*TILE);}
  if(typeof ctx.fillText==='function'){ctx.fillStyle='#c6b985';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText(Math.round(top)+' m',b.x,y-10);}
  ctx.restore();
 }
 const BLOCKS=Object.freeze({palisade:'#5f4a33',wreck:'#59574d','station-furniture':'#5b6158','road-prop':'#7a6a4b','terrain-prop':'#6b6a5c','yard-prop':'#66583f'});
 // Géant de siège : même silhouette que la vue de cité de l'hôte (src/vertical-citadel175-render.js).
 function drawGiant(ctx,e){
  const d=VR.siege.kinds[e.kind],H=d.height*VR.projectedHeight,w=d.radius*TILE;
  ctx.save();ctx.fillStyle='rgba(0,0,0,.45)';ctx.beginPath();ctx.ellipse(e.x,e.y,w*1.3,w*.45,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=e.windup?'#996b4b':'#665f4a';ctx.fillRect(e.x-w/2,e.y-H,w,H*.65);ctx.fillStyle='#918373';ctx.fillRect(e.x-w*.3,e.y-H-w*.4,w*.6,w*.5);
  ctx.fillStyle='#434b3c';ctx.fillRect(e.x-w/2,e.y-H*.4,w*.38,H*.4);ctx.fillRect(e.x+w*.12,e.y-H*.4,w*.38,H*.4);
  if(e.windup){ctx.strokeStyle='#e6b16b';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,(d.reach+d.radius)*TILE,0,Math.PI*2);ctx.stroke();}
  ctx.restore();label(ctx,e.x,e.y-H-w*.6,d.name,'#dfc38b');
 }
 function drawCar(ctx,v){
  const paint=root.DeadwallFrontierArt?.car;if(!paint)return;
  ctx.save();ctx.translate(v.x,v.y);ctx.scale(v.scale,v.scale);paint(ctx,{x:0,y:0,a:v.a,w:v.w,h:v.h,type:v.type,look219:v.look219},v.driving,v.hp);ctx.restore();
  if(v.hp<v.max){const W=v.w*v.scale,H=v.h*v.scale,l=clamp(W,28,80),top=v.y-Math.abs(Math.sin(v.a))*W/2-Math.abs(Math.cos(v.a))*H/2-10;ctx.fillStyle='#111e17';ctx.fillRect(v.x-l/2,top,l,4);ctx.fillStyle='#b79562';ctx.fillRect(v.x-l/2,top,l*Math.max(0,v.hp/v.max),3);}
 }
 // Amas au pied des murs : peintre de l'hôte (src/corpse-heaps217.js), qui pose lui-même la caméra ; elle est défaite avant.
 function paintHeaps(ctx,f,store,only=null){
  const L=root.DeadwallCorpseHeaps217;if(!L?.paint||!f.core())return;
  const h=Object.create(f),cam=f.camera;Object.defineProperty(h,'state',{value:'playing'});
  if(only)Object.defineProperty(h,'world',{value:{buildings:new Map([[only.id,only]])}});
  ctx.save();if(only){ctx.beginPath();ctx.rect(only.left,only.top,only.right-only.left,only.bottom-only.top);ctx.clip();}
  ctx.translate(cam.x,cam.y);ctx.scale(1/cam.zoom,1/cam.zoom);ctx.translate(-f.width/2,-f.height/2);
  try{L.paint(ctx,h,{store});}finally{ctx.restore();}
 }
 function label(ctx,x,y,text,color){if(typeof ctx.fillText!=='function')return;ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.75)';ctx.strokeText?.(text,x,y);ctx.fillStyle=color;ctx.fillText(text,x,y);}
 // Peint une image en 2,5D ; rend `false` si les peintres de la cité manquent (l'interface garde alors la vue de dessus).
 function paintIso(ctx,scene,options){
  const proto=options.proto;if(!ctx||!scene||!proto)return false;
  const f=facade(proto,scene,{...options,ctx}),W=options.width,H=options.height,cur=scene.cur,tries=fn=>{try{fn();}catch(error){options.faults&&options.faults.push(String(error?.message||error));}};
  ctx.save();ctx.fillStyle='#171c18';ctx.fillRect(0,0,W,H);
  ctx.translate(W/2,H/2);ctx.scale(f.camera.zoom,f.camera.zoom);ctx.translate(-f.camera.x,-f.camera.y);
  const view=f.viewBounds();
  tries(()=>f.drawGround(ctx,view));
  // Abords : routes sous tout le reste ; maisons, murs de station, palissades et épaves dans la file de profondeur.
  const abords=planOf(cur),E=root.DeadwallExploration125;if(abords)tries(()=>E.drawRoadNetwork(ctx,abords.plan,view));
  // Terrassements, puis eau : peintres de leurs propriétaires, ruptures sous les corps, puits et château d'eau dans la file de profondeur.
  if(cur.works217)tries(()=>root.DeadwallEarthworks217?.paint?.(ctx,view,cur.works217));
  const water=waterOf(cur,scene),sky=skyOf(f,water),tank=new Map((water?.cisterns||[]).map(q=>[q.b,q.level])),D17=root.DeadwallD17Art152;
  const Decor=root.DeadwallQuarterDecor218,quarters=cur.quarters||[],heaped=new Set();
  if(Decor&&quarters.length)tries(()=>Decor.drawGround(ctx,{quarters},f,view));
  const Chain=root.DeadwallCorpseChain217,places=(cur.places||[]).filter(v=>f.visible(v.x,v.y,160,view));
  for(const v of places)if(v.kind!=='pyre')tries(()=>{ctx.save();try{Chain?.paintPit?.(ctx,v);}finally{ctx.restore();}});
  for(const q of cur.corpses||[])tries(()=>{if(f.visible(q.x,q.y,25,view))f.drawCorpse(ctx,q);});
  tries(()=>{paintHeaps(ctx,f,options.heaps);const crests=root.DeadwallCorpseHeaps217?.heaps?.(f,view)||[];for(const h of crests)if(h.state==='imminent'||h.state==='franchi')heaped.add(h.id);});
  const Siege=root.DeadwallSiegeView219;if(Siege)tries(()=>Siege.drawBreachGround(ctx,f));
  let entries=[];tries(()=>{entries=[...f.depthEntries(view)];});
  // Grimpeurs : devant la façade qu'ils escaladent, même quand leurs pieds, au sol, sortent du cadre par le bas.
  tries(()=>{const there=new Set(entries.filter(q=>q.kind===3).map(q=>q.entity));
   for(const e of scene.zombies){const p=scene.poses?.get(e.id);if(p&&!there.has(e)&&f.visible(e.x,e.y-p.z*VR.projectedHeight,28,view))entries.push({kind:3,id:e.id,depth:e.y,entity:e});}
   for(const q of entries){const p=q.kind===3&&scene.poses?.get(q.entity?.id),b=p&&scene.buildings.get(p.site);if(b)q.depth=b.bottom+.05;}});
  // Garnison : à sa hauteur, devant l'ouvrage qui la porte, même quand le pied sort du cadre.
  tries(()=>{const there=new Map(entries.filter(q=>q.kind===2).map(q=>[q.entity,q]));
   for(const u of scene.units){const p=scene.perches?.get(u.id);if(!p)continue;const q=there.get(u);if(q)q.depth=p.depth+.05;else if(!u.dead&&f.visible(u.x,u.y-p.z*p.px,28,view))entries.push({kind:2,id:u.id,depth:p.depth+.05,entity:u});}});
  if(Siege)tries(()=>{for(const q of entries)if(q.kind===3&&q.entity&&!scene.poses?.has(q.entity.id))q.depth=Siege.depth(f,q.entity)??q.depth;entries.push(...Siege.airEntries(f,view));});
  const blazes=new Map((cur.blazes||[]).map(f=>[f.id,f]));
  const push=(depth,draw)=>entries.push({kind:9,id:0,depth,draw});
  // Vrais bâtiments d'un lieu réel : ils s'effacent devant l'invité, non devant l'hôte.
  if(f.world.earth219)tries(()=>{const g=Object.create(f);Object.defineProperty(g,'player',{value:scene.self});for(const q of root.DeadwallEarthArt219?.cityEntries(g,view)||[])push(q.depth,()=>q.draw(ctx));});
  for(const v of places)if(v.kind==='pyre')push(v.bottom,()=>{ctx.save();try{Chain?.paintPyre?.(ctx,v,f.settings.reducedMotion?0:scene.elapsed,f);}finally{ctx.restore();}});
  // Grands ouvrages : peintres de leurs propriétaires ; frappé, un ouvrage s'estompe comme chez l'hôte.
  for(const v of worksOf(cur)){const paint=WORKS?.[v.id]?root.DeadwallGreatWorks219?.paint:options.game?.greatWorks217?.paintSilhouette;if(paint)push(v.bottom,()=>{ctx.save();try{if(v.wear>0)ctx.globalAlpha=.6;paint(ctx,v);}finally{ctx.restore();}});}
  if(water)tries(()=>{for(const q of root.DeadwallCityWater219?.scenery?.(water,sky,f.settings.reducedMotion?0:scene.elapsed,(r,rise)=>r.right>=view.left-8&&r.left<=view.right+8&&r.bottom+18>=view.top&&r.top-rise<=view.bottom)||[])push(q.depth,()=>q.draw(ctx));});
  if(Decor)for(const q of quarters)for(const p of q.pieces)push((p.y+p.h)*TILE,()=>Decor.drawPiece(ctx,p));
  if(abords){for(const {b,lived} of abords.houses)if(f.visible(b.x,b.y,Math.max(b.w,b.h),view))push(b.y+b.h/2,()=>E.drawBuildingShell134(ctx,b,lived));
   for(const s of abords.blocks)if(f.visible(s.x+s.w/2,s.y+s.h/2,Math.max(s.w,s.h),view))push(s.y+s.h,()=>{ctx.fillStyle=BLOCKS[s.kind]||'#6d6758';ctx.fillRect(s.x,s.y,s.w,s.h);ctx.strokeStyle='#252b27';ctx.lineWidth=1.5;ctx.strokeRect(s.x,s.y,s.w,s.h);});}
  for(const e of scene.giants)push(e.y,()=>drawGiant(ctx,e));
  for(const v of scene.cars)push(v.y+(Math.abs(Math.sin(v.a))*v.w+Math.abs(Math.cos(v.a))*v.h)*v.scale/2,()=>drawCar(ctx,v));
  for(const v of cur.trucks||[])push(v.y,()=>options.game?.territories?.drawTruck?.(ctx,v));
  entries.sort((a,b)=>a.depth-b.depth);
  for(const entry of entries){
   if(entry.kind===0)tries(()=>f.drawNode(ctx,entry.entity));
   // Les anciennes marques de charge de l'art s'effacent : l'amas est déjà peint, sa crête repasse sur le mur.
   else if(entry.kind===1)tries(()=>{const b=entry.entity,load=b.corpseLoad;b.corpseLoad=0;try{f.drawBuilding(ctx,b);}finally{b.corpseLoad=load;}
    if(tank.has(b)&&D17){const m=D17.measure(b,{seed:f.world.seed??0,art:f.art});D17.drawWater(ctx,b,tank.get(b),m,sky);}
    const bays=cur.bays?.get(b.id);if(bays&&b.completed){ctx.save();try{root.DeadwallGarage219?.paint(ctx,b,bays);}finally{ctx.restore();}}
    drawDecks(ctx,b,scene.decks.get(b.id));const blaze=blazes.get(b.id);if(blaze)options.game?.siege?.drawFire?.(ctx,b,blaze,scene.elapsed);if(heaped.has(b.id))paintHeaps(ctx,f,options.heaps,b);});
   else if(entry.kind===2)tries(()=>{const u=entry.entity,p=scene.perches?.get(u.id);if(p){ctx.save();try{ctx.translate(0,-p.z*p.px);f.drawUnit(ctx,u);}finally{ctx.restore();}return;}f.drawUnit(ctx,u);if(u.self218)label(ctx,u.x,u.y-30,'VOUS','#c9ef9f');else if(u.mate218)label(ctx,u.x,u.y-30,u.name,'#bfe3ee');});
   else if(entry.kind===3)tries(()=>{const lift=(scene.poses?.get(entry.entity.id)?.z||0)*(VR?.projectedHeight||0),draw=()=>{if(!lift)return f.drawZombie(ctx,entry.entity);ctx.save();try{ctx.translate(0,-lift);f.drawZombie(ctx,entry.entity);}finally{ctx.restore();}};if(Siege)Siege.drawActor(ctx,f,entry.entity,draw);else draw();});
   else if(entry.kind===4)tries(()=>{f.drawPlayer(ctx);label(ctx,scene.host.x,scene.host.y-40,'COMMANDANT','#e8cd84');});
   else if(entry.draw)tries(()=>entry.draw(ctx));
  }
  ctx.globalAlpha=1;
  // Tirs reçus (positions et vitesses arrondies par l'hôte), puis masses au-delà du rayon et signaux.
  for(const s of cur.shots||[])tries(()=>f.drawProjectile?.(ctx,{x:s[0],y:s[1],vx:s[2]*10,vy:s[3]*10,color:'#e8d39a',radius:2}));
  ctx.globalAlpha=1;
  for(const m of cur.masses||[]){const [x,y,n]=m;ctx.fillStyle='rgba(160,60,50,.22)';ctx.beginPath();ctx.arc(x,y,Math.min(160,18+Math.sqrt(n)*9),0,Math.PI*2);ctx.fill();label(ctx,x,y+5,String(n),'rgba(235,170,150,.9)');}
  for(const p of cur.pings||[]){const age=+p[3]||0,a=clamp(1-age/8,0,1);ctx.globalAlpha=a;ctx.strokeStyle='#e7c86a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p[1],p[2],14+(age*10)%30,0,Math.PI*2);ctx.stroke();}
  ctx.globalAlpha=1;
  ctx.restore();
  // Pluie et nuit de l'hôte ; la lumière portée suit l'invité.
  tries(()=>f.drawRain?.(ctx));
  if(!attemptNight(ctx,f,scene,options))tries(()=>{const lit=Object.create(f);lit.player=scene.self;f.drawNight?.call(lit,ctx);});
  // Amas en feu : au-dessus du voile de nuit, comme chez l'hôte.
  if(cur.fires?.length)tries(()=>{const z=f.camera.zoom;ctx.save();try{ctx.translate(W/2,H/2);ctx.scale(z,z);ctx.translate(-f.camera.x,-f.camera.y);root.DeadwallCorpseHeaps217?.drawFires?.(ctx,f);}finally{ctx.restore();}});
  return true;
 }

 // Plan de quartiers par liste reçue : les boîtes FPS du décor sont gardées par plan (`boxesFor`).
 const PLANS=new WeakMap();
 // ---- Vue FPS : le peintre WebGL de la citadelle, nourri par une façade de lecture (œil de l'avatar de l'invité).
 // Ce que lisent les volumes du plan (src/plan-fps219.js) : plan refait depuis la graine, essences, garage et véhicule de l'image.
 const FLEET=C?.WorldEvolution?.RULES?.vehicles||{};
 // Milieu réduit au choix d'essence déjà fait par l'hôte. Sans lui, l'essence de repli du peintre.
 function florist(cur){
  if(!cur.flora?.size)return null;
  const pick=(seed,x,y,id)=>{const species=cur.flora.get(Number(String(id).slice(6)));if(!species)throw Error('essence inconnue');return{species};},world=Object.freeze({biomes:Object.freeze({pickTree:pick,pickRock:pick})}),pose=Object.freeze({generation:7,ecologyVersion:1});
  return Object.freeze({active:()=>false,position:()=>pose,world:()=>world});
 }
 function abordsOf(scene,options){
  const cur=scene.cur,abords=planOf(cur),v=scene.cars[0],quality=options.settings?.quality,frontier=florist(cur);
  const bays=[...cur.bays||[]].flatMap(([garage,list])=>list.filter(o=>FLEET[o.model]).map((o,i)=>({garage,model:o.model,vehicle:{id:garage*8+i,health:o.good>0?1:0}})));
  const car=v&&{x:v.x,y:v.y,angle:v.a,health:v.hp,metric174:v.scale>20?1:0,look219:v.look219||null};
  return{state:'playing',...(abords?{exploration125:{generation:4,plan:abords.plan}}:{}),...(frontier?{frontier}:{}),garage219:{bays:()=>bays},expeditions:{car:()=>car||null},worldEvolution:{vehicleProfile:()=>FLEET[v?.type]||null},settings:{reducedMotion:Boolean(options.settings?.reducedMotion),...(quality?{quality}:{})}};
 }
 function fpsFacade(scene,options){
  const cur=scene.cur,size=Number(cur.size)||C?.LOCAL_MAP217?.size||4096,range=(Number(cur.radius)||900)/TILE+4;
  const boxes=[];
  for(const b of scene.buildings.values()){
   if(!b.completed)continue;const def=b.def;if(!def)continue;const vertical=Boolean(VR?.bases?.[b.type]);
   if(def.gate&&b.gateMode==='open'&&!vertical)continue;
   let d=0;try{d=C.CityGeometry202.structureHeight(def,b.geometryVersion202);}catch(error){d=VR?.structureHeight||4;}
   boxes.push({x:b.gx,y:b.gy,z:0,w:b.w,h:b.h,d:Math.max(.3,d),owner:b.id,type:'structure'});
  }
  for(const list of scene.decks.values())for(const q of list)boxes.push({x:q.x,y:q.y,z:q.z,w:q.w,h:q.h,d:q.d,owner:q.owner,type:q.module?'module':'deck'});
  // Relief (suite 219) : l'œil suit le sol sous l'avatar, rampes comprises ; le peintre lève lui-même le reste.
  const siege=siegeOf(scene),world=worldOf(scene,options,{atCell:siege.atCell}),floor=world.terrain217?root.DeadwallTerrainFPS217?.elevation(world,scene.self.x,scene.self.y)||0:0;
  const eye=(VR?.eyeHeight)||1.7,camera={x:scene.self.x/TILE,y:scene.self.y/TILE,z:eye+floor};
  const q={m:{id:GUEST_MODULE,yaw:finite(options.aim)?options.aim:scene.self.facing,pitch:clamp(Number(options.pitch)||0,-1.2,1.2)},def:{range},b:null,s:null,level:0};
  const presentation=Object.freeze({controlled:GUEST_MODULE,view:'fps',sites:[],giants:scene.giants,traces:root.DeadwallArmsFPS219?.shots(cur,scene.self,scene.host.away?null:scene.host,scene.elapsed,camera)||[]}),flat=Object.freeze({z:0}),works=worksOf(cur),posted=scene.units.filter(u=>scene.perches?.has(u.id));
  const V=Object.freeze({presentation:()=>presentation,moduleRef:id=>id===GUEST_MODULE?q:null,muzzle:()=>camera,geometry:()=>boxes,pressure:()=>cur.piles||[],
   sightQuery:(origin,reach)=>e=>Boolean(e)&&!e.dead&&Math.hypot(e.x/TILE-origin.x,e.y/TILE-origin.y)<=reach,
   enemyPose:poseOf(scene),population:Object.freeze({pose:u=>scene.perches?.get(u?.id)||flat}),network:Object.freeze({presentation:()=>({links:[],crates:[]}),railGeometry:()=>[]})});
  // Fardeau des abominations : le peintre de la citadelle le lit dans les mêmes vues que chez l'hôte.
  const marked=want=>{for(const [id,kind]of cur.marks||[])if(want(kind)){const e=scene.zombies.find(z=>z.id===id);if(e)return{id,kind,x:e.x,y:e.y};}return null;};
  const bearers=cur.marks?.size?{abominations217:Object.freeze({leader:()=>marked(k=>k==='lead')}),abominationsSiege217:Object.freeze({mark:()=>marked(k=>k!=='lead')})}:{};
  const night=clamp(Number(cur.night)||0,0,1);
  const quarters=cur.quarters||[],plan=world.terrain217&&quarters.length?(PLANS.get(quarters)||PLANS.set(quarters,{quarters}).get(quarters)):null;
  // Puits, jauges et ruptures (K45) : volumes du même propriétaire que chez l'hôte.
  const water=waterOf(cur,scene),sky=skyOf({world,elapsed:scene.elapsed,weather:clamp(Number(cur.w)||0,0,1),dayClock:finite(cur.dc)?clamp(cur.dc,0,1):.5,nightwatch:{isBlackout:()=>cur.blackout===1},settings:options.settings,frozen219:cur.water219?.frozen},water),wet=sky&&root.DeadwallCityWater219?.volumes?.(sky,water)||null;
  return{...siege.own,...bearers,...abordsOf(scene,options),cityWater219:Object.freeze({waterView:()=>wet}),vertical175:V,world,dayClock:finite(cur.dc)?clamp(cur.dc,0,1):.5-night*.5,nightwatch:Object.freeze({sources:()=>lampsOf(scene),isBlackout:()=>cur.blackout===1}),greatWorks219:Object.freeze({silhouettes:()=>works,wear:id=>works.find(v=>v.id===id)?.wear||0,stair:()=>cur.pan?.stair||[],lampPosts:()=>cur.pan?.lamps||[]}),quarterDecor218:{plan:()=>plan},local:{size,tiles:Math.round(size/TILE)},
   zombies:scene.zombies,units:[scene.host,...scene.mates,...posted].filter(u=>!u.dead).map(u=>u),elapsed:scene.elapsed,
   daylight:()=>1-night};
 }

 // Vues d'un invité : une scène (objets d'affichage), un peintre FPS créé à la première demande et gardé.
 function createViews(options={}){
  const scene=createScene(),game=options.game||null;
  let fps=null,fpsCanvas=null,fpsFailed=false,isoPaints=0,fpsPaints=0;
  const Heaps=root.DeadwallCorpseHeaps217,heaps=Heaps?.createStore?.(root.document?(w,h)=>{const c=root.document.createElement('canvas');c.width=w;c.height=h;return c;}:undefined)||null;
  // Calque du voile de nuit, gardé d'une image à l'autre.
  let veil=null;const layer=options.layer||(()=>root.document?.createElement?.('canvas')),mask=(w,h)=>{veil||=layer();if(veil&&(veil.width!==w||veil.height!==h)){veil.width=w;veil.height=h;}return veil;};
  const settings=()=>{try{return game?.settings||{};}catch(error){return{};}};
  function iso(ctx,st,o={}){
   const proto=o.proto||painterOf(game);if(!proto)return false;const s=scene.read({...st,aim:o.aim});if(!s)return false;
   const ok=paintIso(ctx,s,{proto,width:o.width||ctx?.canvas?.width||1280,height:o.height||ctx?.canvas?.height||720,dpr:o.dpr,zoom:o.zoom,art:o.art??game?.art??null,settings:o.settings||settings(),faults:o.faults,game,heaps,mask});
   if(ok)isoPaints++;return ok;
  }
  function fpsView(canvas,st,o={}){
   const R=root.DeadwallVertical175Render;if(!canvas||!R?.createFPS)return false;
   if(fpsCanvas!==canvas){dispose();fpsCanvas=canvas;fpsFailed=false;}
   if(fps?.lost){try{fps.dispose();}catch(error){}fps=null;}
   // Même rendu avancé que la citadelle de l'hôte (lampes, ciel de nuit), qui se retire seul s'il échoue.
   if(!fps&&!fpsFailed){try{const L=root.DeadwallLumenFPS219,quality=settings().quality;fps=R.createFPS(canvas,quality==='low'||!L?null:gl=>L.create(gl,{quality}));}catch(error){fps=null;}if(!fps)fpsFailed=true;}
   if(!fps)return false;
   const s=scene.read({...st,aim:o.aim});if(!s)return false;
   let ok=false;try{const f=fpsFacade(s,{aim:o.aim,pitch:o.pitch,settings:o.settings||settings(),game}),Arms=root.DeadwallArmsFPS219,paint=()=>fps.draw(f);ok=Arms?Arms.frame(f,{self:s.cur.self,looks:s.cur.looks,elapsed:s.elapsed},paint):paint();}catch(error){ok=false;if(o.faults)o.faults.push(String(error?.stack||error));}
   if(ok)fpsPaints++;return ok;
  }
  function dispose(){if(fps)try{fps.dispose();}catch(error){}fps=null;}
  // Relief annoncé par l'hôte : `null` sans relief, `false` s'il n'a pas pu être refait à l'identique.
  const reliefReady=cur=>cur?.relief?Boolean(reliefOf(cur,game)):null;
  // Bâtiments relevés d'un lieu réel, pour la vue de dessus.
  const built=cur=>cur?.town?.text&&reliefOf(cur,game)?.earth219?.survey.buildings||[];
  return Object.freeze({reliefReady,built,surroundings:planOf,iso,fps:fpsView,dispose,read:st=>scene.read(st),webgl:()=>fpsFailed?false:fps?true:null,
   diagnostics:()=>({isoPaints,fpsPaints,webgl:fpsFailed?false:Boolean(fps),renderer:fps?.diagnostics?.()||null})});
 }
 // Direction de marche en FPS : avant/arrière et côtés tournés selon le regard (pas angulaire borné), toujours unitaire.
 function turnMove(move,yaw,steps=RULES?.fps?.moveSteps||32){
  const f=-move.y,s=move.x;if(!f&&!s)return{x:0,y:0};
  const q=Math.PI*2/steps,a=Math.round(yaw/q)*q,c=Math.cos(a),n=Math.sin(a);
  let x=f*c-s*n,y=f*n+s*c;const l=Math.hypot(x,y)||1;x/=l;y/=l;
  // Tronqué vers zéro : la norme reste ≤ 1, borne exigée par `normalizeIntent`.
  return{x:Math.trunc(x*1e4)/1e4||0,y:Math.trunc(y*1e4)/1e4||0};
 }
 function install(g){
  if(!g||g.coopViews218)return false;
  g.coopViews218=createViews({game:g});
  return true;
 }
 return Object.freeze({install,createViews,createScene,paintIso,fpsFacade,painterOf,turnMove,Shown,RULES});
});
