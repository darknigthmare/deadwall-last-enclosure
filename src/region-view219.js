// Vraie Terre 219 : marcher dans la région à la première personne (docs/REAL_EARTH_219.md). La simulation régionale reste la seule :
// cette vue lit sa position, ses infectés et ses lieux, tourne les touches selon le regard, et peint avec le moteur de la citadelle.
(function(root,factory){
 const node=typeof module==='object'&&module.exports,get=(name,file)=>root[name]||(node?require(file):null);
 const api=factory(root,get('DeadwallCore','./core.js'),get('DeadwallFrontierGeometry','./frontier-geometry.js'),node?require('./region-fps219.js'):root.DeadwallRegionFPS219);
 if(node)module.exports=api;else root.DeadwallRegionView219=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.earth219)api.install(root.DEADWALL);
})(globalThis,function(root,C,G,F){
 'use strict';
 const V=C.EarthRules219.view,TILE=C.TILE,EYE='region219',FLEET=C.WorldEvolution.RULES.vehicles,mats=C.MatterFps219Rules.matters;
 const clamp=(v,a,b)=>v<a?a:v>b?b:v,num=(s,n=0)=>{let h=n|0;for(let i=0;i<s.length;i++)h=Math.imul(h,31)+s.charCodeAt(i)|0;return h&0x3fffffff;};
 const ink=(t,m)=>{const M=root.DeadwallMatterFPS219;return M?.mark?M.mark(t,mats[m].id):t;};
 const T={wall:ink([.50,.47,.40],'plaster'),floor:ink([.36,.28,.20],'wood'),slab:ink([.40,.40,.38],'concrete'),wood:ink([.38,.27,.17],'wood'),dark:ink([.24,.20,.16],'wood'),steel:ink([.38,.40,.40],'steel'),cloth:ink([.42,.40,.34],'cloth'),white:ink([.55,.57,.55],'plaster'),bin:ink([.30,.34,.24],'sheet'),gold:ink([1.2,.86,.30],'plain')};

 // --- Lieux à fouiller ---
 // Boîtes d'un meuble : même emprise que l'obstacle de la simulation, à une hauteur d'usage.
 function furniture(o,put){
  const{x,y,w,h}=o,H=V.heights[o.kind]||.8,slab=(a,b,c,l,p,d,t)=>put(x+a,y+b,c,l,p,d,t),wide=w>=h;
  if(['desk','table','workbench','bench'].includes(o.kind)){slab(0,0,H-.07,w,h,.07,T.wood);for(const k of [0,1])wide?slab(k*(w-.08),.06,0,.08,h-.12,H-.07,T.dark):slab(.06,k*(h-.08),0,w-.12,.08,H-.07,T.dark);return;}
  if(['shelf','hoseRack'].includes(o.kind)){const n=4;for(let i=0;i<=n;i++)slab(0,0,i*(H-.05)/n,w,h,.05,T.steel);for(const k of [0,1])wide?slab(k*(w-.05),0,0,.05,h,H,T.steel):slab(0,k*(h-.05),0,w,.05,H,T.steel);
   if(o.left>0)for(let i=0;i<n;i++)for(let j=0;j<3;j++){const u=num(o.id,i*7+j)%100/100;if(u<.35)continue;const l=(wide?w:h)*.22,a=(j+.2)*(wide?w:h)/3,d=.16+u*.2;wide?slab(a,h*.2,i*(H-.05)/n+.05,l,h*.6,d,u>.7?T.bin:T.wood):slab(w*.2,a,i*(H-.05)/n+.05,w*.6,l,d,u>.7?T.bin:T.wood);}return;}
  if(o.kind==='bed'){slab(0,0,.12,w,h,.2,T.dark);slab(.05,.05,.32,w-.1,h-.1,.2,T.cloth);wide?slab(.12,h*.15,.52,.4,h*.7,.1,T.white):slab(w*.15,.12,.52,w*.7,.4,.1,T.white);return;}
  slab(0,0,0,w,h,H,['fridge','washer','sink','sterilizer','medical'].includes(o.kind)?T.white:['machine','oven','fuel'].includes(o.kind)?T.steel:o.kind==='sofa'?T.cloth:T.wood);
  if(o.kind==='sofa')wide?slab(0,0,H*.5,w,h*.25,.45,T.cloth):slab(0,0,H*.5,w*.25,h,.45,T.cloth);
 }
 function lot(world,p,o){
  const out=[],put=(x,y,z,w,h,d,tint)=>{const c=G.global(p,x+w/2,y+h/2),X=c.x-o.win.x,Y=c.y-o.win.y;out.push({box:{x:X-w/2,y:Y-h/2,z,w,h,d},tint,pose:{x:X,y:Y,yaw:p.a}});},base=o.win.height(p.x-o.win.x,p.y-o.win.y),S=V.storey;
  const levels=o.z<0?[o.z]:Array.from({length:o.z+1},(_,i)=>i);
  for(const z of levels){const plan=world.plan(p,z),at=base+z*S;for(const b of plan.walls)put(b.x,b.y,at-(z?0:.5),b.w,b.h,(o.open&&z===0&&o.ruin?1.1:V.wall)+(z?0:.5),T.wall);
   put(.1,.1,at+(z?-.12:.0),p.w-.2,p.h-.2,z?.14:.05,T.floor);
   if(o.near){for(const s of plan.stairs||[])for(let i=0,wide=s.w>=s.h,n=8;i<n;i++)wide?put(s.x+i*s.w/n,s.y,at,s.w/n,s.h,(i+1)*S/n,T.slab):put(s.x,s.y+i*s.h/n,at,s.w,s.h/n,(i+1)*S/n,T.slab);
    for(const q of plan.objects)furniture({...q,left:q.amount-(o.taken[q.id]||0)},(x,y,z1,w,h,d,t)=>put(x,y,at+.05+z1,w,h,d,t));}}
  if(o.near)for(const q of [...(p.outdoor||[]),...(p.parking||[])]){const c=q.w>3;put(q.x,q.y,base,q.w,q.h,c?.95:.8,c?T.bin:T.wood);if(c)put(q.x+q.w*.25,q.y+q.h*.08,base+.95,q.w*.5,q.h*.84,.5,T.steel);}
  if(o.ruin||p.context160?.mode==='open')return out;
  // Plafond du niveau occupé, puis les étages fermés jusqu'à la vraie hauteur du bâtiment.
  const roof=Math.max(1,o.z+1)*S,tone=num(p.id),A=C.EarthRules219.art,wall=A.walls[tone%A.walls.length].map(v=>v/255*.8),top=ink(A.roofs[tone%A.roofs.length].map(v=>v/255*.8),'slate'),rest=o.tall-roof;
  put(0,0,base+roof-.25,p.w,p.h,.25,rest>2?T.slab:top);if(rest>2){put(0,0,base+roof,p.w,p.h,rest,ink(wall,'facade'));put(-.1,-.1,base+roof+rest,p.w+.2,p.h+.2,.25,top);}
  return out;
 }
 const contains=(p,x,y)=>{let hit=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])hit=!hit;return hit;};
 function tallOf(world,p){const c=world.cantonsIn(p.x,p.y,p.x+.01,p.y+.01)[0],b=c?.fabric?.buildings.find(b=>b.site&&contains(b.parts[0],p.x-c.bounds.x,p.y-c.bounds.y));return Math.max(V.storey+.2,b?.h||0);}

 // --- Scène : ce que le peintre de la citadelle lit, déplacé dans le repère de la fenêtre ---
 function createScene(g){
  let win=null,aloft=false,woods=null,actors=new Map(),lots=new Map(),talls=new Map(),city=null;
  const X=x=>(x-win.x)*TILE,Y=y=>(y-win.y)*TILE;
  function window219(v){
   const w=v.world,sky=g.earth219?.record()?.horizon||null,packs=w.cantonsIn(v.x-V.window,v.y-V.window,v.x+V.window,v.y+V.window).filter(c=>c.fabric&&!c.fabric.unknown).length;
   if(!win||win.world!==w||!F.near(win,v.x,v.y)||packs!==win.packs||win.sky!==sky){win={...F.open(w,v.x,v.y,sky),packs};woods=null;lots.clear();city=null;}return win;
  }
  function trees(v){
   const list=woods?.list;if(!list||Math.hypot(v.x-woods.x,v.y-woods.y)>24||list.some(n=>(v.taken[n.key219]||0)>=n.whole219-.001)){
    const out=[];for(const c of v.world.around(v.x,v.y,V.trees))for(const t of [...c.trees,...c.rocks]){if(Math.hypot(t.x-v.x,t.y-v.y)>V.trees||(v.taken[t.id]||0)>=t.amount-.001)continue;const wood=t.kind==='tree';
     out.push({id:num(t.id),key219:t.id,whole219:t.amount,x:X(t.x),y:Y(t.y),type:wood?'wood':'stone',sceneryKind:wood?'wood':'stone',variant:0,amount:1,depleted:false,radius:t.r*TILE,renderSize:(wood?t.canopy*V.crown:t.r*2.4)*TILE,species219:t.species,tall219:wood?V.treeHeight:1});}
    woods={list:out,x:v.x,y:v.y};}
   return woods.list;
  }
  function boxes(v){
   const out=[],seen=new Set();for(const p of v.world.nearPOI(v.x,v.y,V.lots)){const d=Math.hypot(p.x-v.x,p.y-v.y)-Math.hypot(p.w,p.h)/2;if(d>V.lots)continue;seen.add(p.id);const inside=v.inside===p.id,near=d<V.inner,ruin=!!g.worldEvolution?.structureDestroyed?.(p.id),z=inside?v.z:0;
    let used=0;if(near)for(const q of v.world.plan(p,z).objects)if((v.taken[q.id]||0)>=q.amount-.001)used++;const key=[z,near,ruin,used].join();let m=lots.get(p.id);if(m?.key!==key){if(!talls.has(p.id))talls.set(p.id,tallOf(v.world,p));lots.set(p.id,m={key,list:lot(v.world,p,{win,z,near,ruin,open:inside,taken:v.taken,tall:talls.get(p.id)})});}
    for(const b of m.list)out.push(b);}
   for(const id of lots.keys())if(!seen.has(id))lots.delete(id);return out;
  }
  // Ouvrages de la cité, vus de dehors : mêmes boîtes que la citadelle, à leur place dans la région.
  function works(v){
   const h=v.world.home,dx=Math.max(h.minX-v.x,0,v.x-h.maxX),dy=Math.max(h.minY-v.y,0,v.y-h.maxY);if(Math.hypot(dx,dy)>V.lots*1.6)return{buildings:new Map(),geometry:[]};
   const beat=Math.floor(g.elapsed)+':'+g.world.buildings.size;if(city?.beat===beat)return city;const list=g.vertical175.geometry(),ox=h.minX-win.x,oy=h.minY-win.y;const buildings=new Map();for(const b of g.world.buildings.values())buildings.set(b.id,Object.create(b,{gx:{value:b.gx+ox},gy:{value:b.gy+oy}}));
   return city={beat,buildings,geometry:list.map(b=>({...b,x:b.x+ox,y:b.y+oy}))};
  }
  function people(v){
   const out=[],next=new Map(),add=(e,x,y,a,z,health,radius)=>{if(!(health>0)||Math.abs(x-v.x)>V.range2||Math.abs(y-v.y)>V.range2)return;const q=actors.get(e.id)||{id:e.id,num:typeof e.id==='number'?e.id:num(String(e.id))};q.x=X(x);q.y=Y(y);q.facing=a||0;q.kind=e.kind||'walker';q.radius=radius||10;q.health=health;q.up=z*V.storey;next.set(e.id,q);out.push(q);};
   for(const e of [...v.enemies,...(g.worldEvolution?.groupMembers?.()||[]),...(g.succession133?.contacts?.()||[])]){if(next.has(e.id))continue;const z=e.z||0;if(z&&(z!==v.z||(e.inside??e.poi)!==v.inside))continue;add(e,e.x,e.y,e.a,z,e.dead?0:e.hp??e.health,0);}
   if(city){const h=v.world.home;for(const e of g.zombies||[])if(!e.dead)add(e,h.minX+e.x/TILE,h.minY+e.y/TILE,e.facing,0,e.health,e.radius);}
   actors=next;for(const q of out)q.id=q.num;return out;
  }
  function movers(v,eye){
   const out=[],put=(x,y,yaw,a,b,z,w,h,d,t)=>{const c=Math.cos(yaw),s=Math.sin(yaw),px=x-win.x+a*c-b*s,py=y-win.y+a*s+b*c;out.push({box:{x:px-w/2,y:py-h/2,z:win.height(x-win.x,y-win.y)+z,w,h,d},tint:t,pose:{x:px,y:py,yaw}});};
   const animal=(a,dead)=>{const l=clamp(a.length||1,.3,2.6),k=root.DeadwallWildlifeArt165?.COLOURS?.[a.species]?.[num(String(a.id))%4]||'#7b6a4e',c=/^#/.test(k)?[1,3,5].map(i=>parseInt(String(k).slice(i,i+2),16)/255*.7):[.32,.27,.19],t=ink(c,'cloth'),yaw=a.a||0;if(dead){put(a.x,a.y,yaw,0,0,0,l*.7,l*.35,l*.2,t);return;}
    put(a.x,a.y,yaw,0,0,l*.32,l*.62,l*.24,l*.28,t);put(a.x,a.y,yaw,l*.42,0,l*.5,l*.24,l*.15,l*.2,t);for(const i of [-1,1])for(const j of [-1,1])put(a.x,a.y,yaw,i*l*.24,j*l*.08,0,l*.06,l*.06,l*.34,t);};
   if(v.z===0){for(const a of g.frontier.wildlife165?.()||[])if((a.hp??a.health??0)>0&&Math.hypot(a.x-v.x,a.y-v.y)<90)animal(a,false);for(const a of g.wildHarvest190?.remains?.(90)||[])animal(a,true);}
   const f=v.focus;if(f){const s=.13+.02*Math.sin(g.elapsed*4);put(f.x,f.y,Math.PI/4,0,0,v.z*V.storey+(V.heights[f.kind]||(f.kind==='tree'?1.7:.9))+.35,s,s,s,T.gold);}
   return out;
  }
  function lamps(v,look){
   const out=[],add=(id,x,y,r,o={})=>out.push({id,x:X(x),y:Y(y),r:r*TILE,half:Math.PI,height219:1.3+v.z*V.storey,...o});
   for(const e of [...(g.essentials?.lights('region')||[]),...(g.nightGear?.lights('region')||[]),...(g.interventions134?.lights()||[]),...(g.arsenal219?.lights('region')||[])])if(e.z===v.z&&(e.z===0||e.inside===v.inside))add(e.id||'lampe',e.x,e.y,e.r*1.4,{color:e.color,fire:/torch|fire|camp/.test(e.kind||'')});
   // Le jour entre par les ouvertures : clarté diffuse à l'intérieur, nulle la nuit et en sous-sol.
   if(v.inside&&v.z>=0){const day=g.nightwatch?.isBlackout?.()?0:g.daylight();if(day>.25)add('jour',v.x,v.y,V.indoor*day,{color:'#cfd8dc',power219:V.glow*day,height219:2.3+v.z*V.storey});}
   const drive=v.car?.driving&&g.expeditions.car()?.fuel>0;if(drive||g.urban?.lightingState?.().flashlight)add('faisceau',v.x,v.y,drive?46:24,{angle:drive?v.car.a:look.yaw,half:drive?.5:.42,color:'#ffe9c0',height219:(drive?1:1.45)+v.z*V.storey});
   return out;
  }
  function read(look){
   const v=g.frontier.overview();window219(v);const driving=!!v.car?.driving,pose=driving?'drive':g.worldEvolution?.posture?.().key||'stand',x=v.x-win.x,y=v.y-win.y,floor=(aloft=win.stand(x,y,aloft),win.height(x,y))+v.z*V.storey,eye={x,y,z:floor+(V.eye[pose]||V.eye.stand)};
   const w=works(v),W={seed:v.world.seed,buildings:w.buildings,nodes:v.z===0||v.inside?trees(v):[],terrain217:win.terrain,atCell:()=>null,sightClear217:()=>true},q={m:{id:EYE,yaw:look.yaw,pitch:look.pitch},def:{range:V.range2,unarmed:driving||!!g.unitRemains218?.region?.handsFull?.()||g.player.dead},b:null,s:null,level:0};
   const car=v.car&&!driving&&g.expeditions?.car?.()?{x:X(v.car.x),y:Y(v.car.y),angle:v.car.a,health:g.expeditions.car().health,metric174:1,look219:g.looks219?.vehicle?.()||null}:null,profile=g.worldEvolution?.vehicleProfile?.()||FLEET.break,p=g.player,Arms=root.DeadwallArmsFPS219;
   const self={x:X(v.x),y:Y(v.y),facing:look.yaw,mag:p.magazine[p.weapon],reload:p.reload,dead:p.dead,arm219:g.arsenal134?.visualEquipment?.()?.id||p.weapon,span219:g.arsenal134?.weaponSpec?.()?.reload||C.WEAPONS[p.weapon]?.reload||2};self.weapon219=g.looks219?.weapon?.(self.arm219)||null;
   const traces=Arms?.shots({seed:v.world.seed,self,shots:v.bullets.map(b=>[X(b.x),Y(b.y),b.dx*30*TILE,b.dy*30*TILE])},self,null,g.elapsed,eye)||[],ZERO={z:0},presentation=Object.freeze({controlled:EYE,view:'fps',sites:[],giants:[],traces});
   const zombies=people(v),units=(g.units||[]).filter(u=>!u.dead&&u!==p&&!u.regionAbsent&&city).map(u=>{const h=v.world.home,o=actors.get('u'+u.id)||{id:u.id,kind:u.kind,health:1};o.x=X(h.minX+u.x/TILE);o.y=Y(h.minY+u.y/TILE);o.facing=u.facing;actors.set('u'+u.id,o);return o;});
   const facade={region219:{air:V.air,shift:[win.x-512,win.y-512].map(n=>(n%8192+8192)%8192),boxes:boxes(v),movers:movers(v,eye)},state:g.state,paused:g.paused,elapsed:g.elapsed,dayClock:g.dayClock,weather:g.weather,weather193:g.weather193,seasons219:g.seasons219,earth219:g.earth219,settings:g.settings,art:g.art,daylight:()=>g.daylight(),nightwatch:{isBlackout:()=>!!g.nightwatch?.isBlackout?.(),sources:()=>lamps(v,look)},
    local:{size:V.window*TILE,tiles:V.window},world:W,zombies,units,expeditions:{car:()=>car},worldEvolution:{vehicleProfile:()=>profile},looks219:g.looks219,
    vertical175:{presentation:()=>presentation,moduleRef:id=>id===EYE?q:null,muzzle:()=>eye,geometry:()=>w.geometry,pressure:()=>[],sightQuery:(o,reach)=>e=>Boolean(e)&&Math.hypot(e.x/TILE-o.x,e.y/TILE-o.y)<=reach,enemyPose:e=>({z:e.up||0}),population:{pose:()=>ZERO},network:{presentation:()=>({links:[],crates:[]}),railGeometry:()=>[]}}};
   return{v,win,eye,facade,self,looks:{mates:g.looks219?.chosen?.('outfit')||null}};
  }
  return{read,reset(){win=woods=city=null;aloft=false;actors.clear();lots.clear();talls.clear();}};
 }

 // Point du monde vers l'écran (même projection que le peintre) ; `null` derrière l'œil.
 function project(eye,look,x,y,z,w,h){
  const dx=x-eye.x,dy=y-eye.y,dz=z-eye.z,c=Math.cos(look.yaw),s=Math.sin(look.yaw),cp=Math.cos(look.pitch),sp=Math.sin(look.pitch),d=dx*c*cp+dy*s*cp+dz*sp;if(d<.5)return null;
  return{x:w/2+(-dx*s+dy*c)*1.3/d*h/2,y:h/2-(-(dx*c+dy*s)*sp+dz*cp)*1.3/d*h/2,d};
 }

 function install(g,doc=root.document){
  if(!g||!g.earth219||!g.frontier||g.regionView219)return g?.regionView219||null;const scene=createScene(g),look={yaw:0,pitch:0};let on=false,renderer=null,failed=false,drag=null,text='',labels=[],heights=null;
  const available=()=>g.earth219.active()&&g.frontier.active()&&g.state==='playing'&&!g.gameOver,playable=()=>on&&available()&&!g.paused&&!g.activeOverlay&&!g.player.dead&&!doc.hidden;
  const el=(tag,id,label)=>{const n=doc.createElement(tag);if(id)n.id=id;if(label)n.textContent=label;return n;},panel=el('div','region219'),canvas=el('canvas','region219canvas'),cross=el('div'),tags=el('div','region219tags'),toggle=el('button','region219toggle','VUE 3D [H]');
  panel.hidden=true;cross.className='v175-cross';toggle.type='button';toggle.setAttribute('aria-pressed','false');canvas.setAttribute('aria-label','Région à la première personne : cliquez pour tourner la tête à la souris, clic gauche pour tirer, Échap pour rendre la souris.');panel.append(canvas,cross,tags);
  const place=doc.getElementById('game');place?.parentNode?.insertBefore?panel.parentNode||place.parentNode.insertBefore(panel,place.nextSibling):doc.body.appendChild(panel);
  const locked=()=>doc.pointerLockElement===canvas,unlock=()=>{if(locked())doc.exitPointerLock?.();},halt=()=>{if(drag||locked())g.input.mouseDown=false;drag=null;};
  const drop=()=>{try{renderer?.dispose();}catch{/* contexte perdu */}renderer=null;};
  function set(next){
   next=!!next&&available()&&!failed;if(next===on)return on;
   if(next){look.yaw=g.frontier.position().a||0;look.pitch=0;if(renderer?.lost)drop();if(!renderer){const L=root.DeadwallLumenFPS219,quality=g.settings?.quality;try{renderer=root.DeadwallVertical175Render?.createFPS(canvas,quality==='low'||!L?null:gl=>L.create(gl,{quality}))||null;}catch{renderer=null;}}
    if(!renderer){g.notify?.('WebGL indisponible : la vue du dessus reste jouable.','danger');return false;}}
   else{halt();unlock();}
   on=next;panel.hidden=!on;toggle.setAttribute('aria-pressed',String(on));toggle.textContent=on?'VUE DU DESSUS [H]':'VUE 3D [H]';if(!on)scene.reset();return on;
  }
  toggle.addEventListener('click',()=>{set(!on);toggle.blur?.();});
  const turn=(dx,dy,k)=>{look.yaw=Math.atan2(Math.sin(look.yaw+dx*k),Math.cos(look.yaw+dx*k));look.pitch=clamp(look.pitch-dy*k,-V.pitch,V.pitch);};
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  canvas.addEventListener('pointerdown',e=>{
   if(!playable())return;e.preventDefault();g.audio?.unlock?.();if(e.pointerType==='mouse'){if(!locked()&&canvas.requestPointerLock&&e.button===0){try{canvas.requestPointerLock()?.catch?.(()=>{});}catch{/* refusé : glisser suffit */}drag={id:e.pointerId,x:e.clientX,y:e.clientY};return;}if(e.button===0)g.input.mouseDown=true;return;}
   if(!drag){drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{canvas.setPointerCapture?.(e.pointerId);}catch{/* sans capture */}}});
  canvas.addEventListener('pointermove',e=>{if(!playable())return;if(locked()){const x=e.movementX||0,y=e.movementY||0;
   // Certains navigateurs annoncent un bond d'un demi-écran à la prise de la souris : ce n'est pas un geste.
   if(Math.max(Math.abs(x),Math.abs(y))<(root.innerWidth||1280)/2)turn(x,y,V.turn);return;}if(!drag||e.pointerId!==drag.id)return;turn(e.clientX-drag.x,e.clientY-drag.y,V.drag);drag.x=e.clientX;drag.y=e.clientY;});
  for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(e.pointerType==='mouse')g.input.mouseDown=false;if(drag?.id===e.pointerId)drag=null;});
  // Souris prise : les boutons du bas s'effacent, ils reviennent dès qu'elle est rendue.
  doc.addEventListener('pointerlockchange',()=>{const own=locked();doc.body?.classList?.toggle('region219-look',own);if(!own)g.input.mouseDown=false;});doc.addEventListener('visibilitychange',halt);root.addEventListener?.('blur',halt);
  canvas.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();set(false);drop();});
  // Sommets en vue : recalculés après douze mètres de marche, jamais de nuit, sous la pluie ou à l'intérieur.
  function summits(s){
   const v=s.v,h=s.win.sky;if(!h?.peaks?.length||v.z||v.inside||g.daylight()<.35||g.weather>.45)return[];
   if(heights?.sky!==h||heights.world!==v.world||Math.hypot(heights.x-v.x,heights.y-v.y)>12)heights={sky:h,world:v.world,x:v.x,y:v.y,list:F.summits(v.world,h,{x:v.x,y:v.y,z:s.eye.z+s.win.base})};return heights.list;
  }
  // Noms des lieux proches, destination du GPS et porte de la cité, posés sur l'image.
  function captions(s){
   const w=canvas.clientWidth||g.width,h=canvas.clientHeight||g.height,list=[],v=s.v,add=(name,x,y,up)=>{const d=Math.hypot(x-v.x,y-v.y),q=project(s.eye,look,x-s.win.x,y-s.win.y,s.win.height(x-s.win.x,y-s.win.y)+up,w,h);if(q&&q.x>40&&q.x<w-40&&q.y>70&&q.y<h-60)list.push([name+(d>25?' · '+Math.round(d)+' m':''),q.x,q.y,d]);};
   if(v.z===0&&!v.inside){for(const p of v.world.nearPOI(v.x,v.y,70))if(v.seen.includes(p.id)&&p.id!==v.inside)add(p.name,p.x,p.y,4.5);const t=g.frontier.guidance?.();if(t?.target)add('▼ '+t.name,t.target.x,t.target.y,6);const o=v.world.home;if(Math.hypot(o.x-v.x,o.y-v.y)>60)add('D-17',o.x,o.y,14);}
   list.sort((a,b)=>a[3]-b[3]);const kept=[];for(const l of list)if(kept.length<7&&!kept.some(k=>Math.abs(k[1]-l[1])<150&&Math.abs(k[2]-l[2])<24))kept.push(l);
   // Les sommets passent après les lieux proches : les plus dressés d'abord.
   let shown=0;const Z=C.EarthRules219.horizon;for(const p of summits(s)){if(shown>=Z.shown)break;const q=project(s.eye,look,p.x-s.win.x,p.y-s.win.y,p.z-s.win.base,w,h);if(!q||q.x<60||q.x>w-60||q.y<90||q.y>h-60)continue;const l=['▲ '+p.name+' · '+p.ele.toLocaleString('fr-FR')+' m · '+(p.d<9950?(p.d/1000).toFixed(1).replace('.',','):Math.round(p.d/1000))+' km',q.x,q.y-16,p.d];if(!kept.some(k=>Math.abs(k[1]-l[1])<210&&Math.abs(k[2]-l[2])<24)){kept.push(l);shown++;}}
   while(labels.length<kept.length){const n=el('span');tags.appendChild(n);labels.push(n);}labels.forEach((n,i)=>{const k=kept[i];n.hidden=!k;if(k){if(n.textContent!==k[0])n.textContent=k[0];n.style.transform='translate(-50%,-50%) translate('+Math.round(k[1])+'px,'+Math.round(k[2])+'px)';}});
  }
  function draw(){
   const s=scene.read(look),Arms=root.DeadwallArmsFPS219,paint=()=>renderer.draw(s.facade),ok=Arms?Arms.frame(s.facade,{self:s.self,looks:s.looks,elapsed:g.elapsed},paint):paint();if(ok!==true)throw Error('image refusée');captions(s);return true;
  }
  const render=g.render.bind(g);g.render=(...a)=>{
   const shown=available();if(toggle.hidden===shown)toggle.hidden=!shown;if(shown&&!toggle.parentNode){const host=doc.getElementById('fieldDockPosture')?.parentNode;host?.appendChild(toggle);}
   if(on&&!shown)set(false);if(!on)return render(...a);if(locked()&&!playable())unlock();
   try{draw();g.frontierUI?.refresh();return;}catch(error){failed=true;text=String(error?.message||error);root.console?.warn?.('Vue 3D de la région retirée : '+text);set(false);drop();g.notify?.('La vue 3D s’est arrêtée : retour à la vue du dessus.','danger');return render(...a);}
  };
  // La touche se lit avant celles de la région ; hors du mode, elle garde son usage.
  const pressed=g.handlePressed.bind(g);g.handlePressed=(...a)=>{if(available()&&g.input.pressed.has('KeyH')){g.input.pressed.delete('KeyH');set(!on);}return pressed(...a);};
  // Marche : avant et côtés selon le regard. En voiture, le regard suit le véhicule tant que la souris ne le tourne pas.
  let heading=null,back=null,last=0;
  function steer(x,y){
   if(!on)return null;const p=g.frontier.position(),car=p.car?.driving?p.car.a:null;if(car!==null&&heading!==null&&!drag)look.yaw+=Math.atan2(Math.sin(car-heading),Math.cos(car-heading));heading=car;
   if(!x&&!y){back=null;return{x:0,y:0,a:look.yaw};}const base=car??look.yaw;
   // Au volant : le volant tourne la voiture en roulant ; reculer fait demi-tour, une seule fois par appui.
   if(car!==null){const dt=clamp(g.elapsed-last,0,.1);last=g.elapsed;if(!y){back=null;return{x:0,y:0,a:look.yaw};}if(y<0)back=null;else back??=car+Math.PI;const a=(back??car)+x*V.wheel*dt;if(back!==null)back=a;return{x:Math.cos(a),y:Math.sin(a),a:look.yaw};}
   const c=Math.cos(base),s=Math.sin(base),l=Math.hypot(x,y);return{x:(-y*c-x*s)/l,y:(-y*s+x*c)/l,a:look.yaw};
  }
  return g.regionView219=Object.freeze({active:()=>on,available,set,steer,look:(yaw,pitch=0)=>{look.yaw=yaw;look.pitch=clamp(pitch,-V.pitch,V.pitch);},scene,diagnostics:()=>({on,failed,error:text,...renderer?.diagnostics?.()})});
 }
 return Object.freeze({install,createScene,project,furniture,lot});
});
