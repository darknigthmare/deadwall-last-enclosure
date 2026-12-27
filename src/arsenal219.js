/* K49 — armes alternatives : munitions particulières (traits, fusées, pierre, ferraille), recul, arrêt, traversée,
   leurre, garde, ramassage au sol et armes trouvées en fouille. L'armurerie (src/arsenal134.js) garde les exemplaires,
   leur usure et leurs coups ; ce module ne garde que le sac de tir et ce qui est resté au sol.
   - Valeurs : C.Arsenal134Rules.catalog (armes) et C.Arsenal219Rules (munitions, fouille).
   - Une arme trouvée dépend de la graine et de l'identifiant du contenant (fonction pure, aucun tirage), s'ajoute au
     contenu habituel et n'existe que dans les campagnes commencées avec cette règle. La fabrication est ouverte à toutes.
   - Fusées allumées, recul et tireur immobile sont passagers : rien n'en est sauvegardé. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),G=need('DeadwallFrontierGeometry','./frontier-geometry.js');
 const R=C.Arsenal219Rules,D=C.Arsenal134Rules.catalog,FEEDS=Object.keys(R.feeds),M=32,TAU=Math.PI*2;
 const POOL=Object.freeze(Object.entries(R.find.pool).flatMap(([id,n])=>Array(n).fill(id)));
 const KEYS=['version','loot','fired','bolts','flares','ground','found'],ITEM=['kind','n','condition','domain','x','y','z','inside'];
 const initial=()=>({version:1,loot:false,fired:0,bolts:0,flares:0,ground:[],found:[]});
 const fresh=()=>({...initial(),loot:true});
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Sac de tir 219 invalide.');},exact=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||Object.keys(o).some(k=>!keys.includes(k)))bad();};
  const int=(v,min,max)=>{if(!Number.isInteger(v)||v<min||v>max)bad();return v;};
  exact(raw,KEYS);if(raw.version!==1||typeof raw.loot!=='boolean')bad();
  int(raw.fired,0,1e9);for(const id of FEEDS)int(raw[id],0,R.feeds[id].max);
  if(!Array.isArray(raw.ground)||raw.ground.length>R.maxGround||!Array.isArray(raw.found)||raw.found.length>R.find.max)bad();
  const ground=raw.ground.map(i=>{exact(i,ITEM);const feed=FEEDS.includes(i.kind);
   if(!feed&&(!Object.hasOwn(D,i.kind)||D[i.kind].category==='deployed'))bad();
   int(i.n,1,feed?R.feeds[i.kind].max*4:1);if(!Number.isFinite(i.condition)||i.condition<0||i.condition>100)bad();
   if(!['local','region'].includes(i.domain)||![i.x,i.y].every(v=>Number.isFinite(v)&&Math.abs(v)<=1e8)||!Number.isInteger(i.z)||Math.abs(i.z)>64||i.inside!==null&&(typeof i.inside!=='string'||i.inside.length>64)||i.domain==='local'&&(i.z!==0||i.inside!==null))bad();
   return{...i};});
  raw.found.forEach((id,i)=>{if(typeof id!=='string'||!id||id.length>96||i&&!(raw.found[i-1]<id))bad();});
  if(!raw.loot&&raw.found.length)bad();
  return{version:1,loot:raw.loot,fired:raw.fired,bolts:raw.bolts,flares:raw.flares,ground,found:raw.found.slice()};
 }
 // Arme gardée par un contenant : nulle pour la plupart ; état entre `worn` et `fair`.
 function findOf(seed,id){
  if(typeof id!=='string'||G.hash(seed,id,'arm219')%R.find.every!==0)return null;
  return Object.freeze({id:POOL[G.hash(seed,id,'armKind219')%POOL.length],condition:R.find.worn+G.hash(seed,id,'armWear219')%(R.find.fair-R.find.worn+1)});
 }
 const special=d=>Boolean(d&&(d.lure||d.push||d.pin||d.pierce||d.feed==='bolts'));
 const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));

 function install(g){
  if(g.arsenal219)return g.arsenal219;if(!g.expansions||!g.arsenal134)throw Error('Installer l’armurerie avant ses armes alternatives.');
  let state=initial(),kick=0,still=0,last=null,volley=null,lures=[],flareId=0;let pinned=new WeakMap();
  const forget=()=>{kick=0;still=0;last=null;volley=null;lures=[];pinned=new WeakMap();};
  const running=()=>g.state==='playing'&&!g.paused&&!g.activeOverlay&&!g.gameOver;
  const alive=()=>Boolean(g.player)&&!g.player.dead&&g.player.health>0;
  const held=()=>{const e=g.arsenal134.visualEquipment();return e?D[e.id]:null;};
  // Position du Commandant dans l'unité de son domaine (pixels en cité, mètres en région).
  function here(){const f=g.frontier?.position?.();return f?.active?{domain:'region',x:f.x,y:f.y,z:f.z||0,inside:f.z?f.inside:null,a:f.a||0,unit:1}:{domain:'local',x:g.player.x,y:g.player.y,z:0,inside:null,a:g.player.facing||0,unit:M};}
  const afoot=()=>!g.expeditions?.driving?.()&&!g.frontier?.position?.().car?.driving;
  const room=id=>R.feeds[id].max-state[id];

  // ——— Munitions : le sac de tir ou une ressource remplace les munitions, avec les mêmes gestes de rechargement ———
  const ops=g.playerOps131;
  if(ops)g.playerOps131=Object.freeze({...ops,
   reloadAvailable(){const feed=held()?.feed;return FEEDS.includes(feed)?(alive()&&afoot()?state[feed]:0):ops.reloadAvailable(feed||'ammo');},
   spendReload(amount){const feed=held()?.feed;if(!FEEDS.includes(feed))return ops.spendReload(amount,feed||'ammo');
    if(!Number.isInteger(amount)||amount<=0||amount>state[feed]||!alive()||!afoot())return false;state[feed]-=amount;return true;}});
  function stock(id){state[id]=Math.min(R.feeds[id].max,state[id]+R.feeds[id].batch);}

  // ——— Au sol ———
  function lay(kind,n,condition,at){
   if(!(n>0))return;
   if(FEEDS.includes(kind)){const near=state.ground.find(i=>i.kind===kind&&i.domain===at.domain&&i.z===at.z&&i.inside===at.inside&&i.n+n<=R.feeds[kind].max*4&&Math.hypot(i.x-at.x,i.y-at.y)<.5*(at.domain==='local'?M:1));if(near){near.n+=n;return;}}
   // Registre plein : le trait le plus ancien est perdu avant une arme.
   if(state.ground.length>=R.maxGround){const i=state.ground.findIndex(v=>FEEDS.includes(v.kind));state.ground.splice(Math.max(0,i),1);}
   state.ground.push({kind,n,condition,domain:at.domain,x:at.x,y:at.y,z:at.z,inside:at.inside});
  }
  function collect(p){
   if(!state.ground.length||!afoot())return;let taken=false;
   for(const i of [...state.ground]){
    if(i.domain!==p.domain||i.z!==p.z||i.inside!==p.inside||Math.hypot(i.x-p.x,i.y-p.y)>R.pickup*p.unit)continue;
    if(FEEDS.includes(i.kind)){const n=Math.min(i.n,room(i.kind));if(!n)continue;state[i.kind]+=n;i.n-=n;if(!i.n)state.ground.splice(state.ground.indexOf(i),1);taken=true;}
    else if(g.arsenal134.grant(i.kind,i.condition)){state.ground.splice(state.ground.indexOf(i),1);g.notify?.(D[i.kind].name+' au harnais · '+Math.round(i.condition)+' %.','good');taken=true;}
   }
   if(taken)g.save?.(false);
  }
  // Contenant vidé à la main : l'arme passe au harnais, ou reste au sol si elle est trop lourde.
  function searched(b){
   if(!state.loot||!b||!alive()||state.found.length>=R.find.max||state.found.includes(b.id))return null;
   const f=findOf(g.frontier.world().seed,b.id);if(!f)return null;
   state.found.push(b.id);state.found.sort();
   if(g.arsenal134.grant(f.id,f.condition))g.notify?.('Trouvé : '+D[f.id].name+' · '+f.condition+' %.','good');
   else{lay(f.id,1,f.condition,here());g.notify?.('Trouvé : '+D[f.id].name+' · harnais trop chargé, l’arme reste au sol.','good');}
   g.save?.(false);return f;
  }

  // ——— Tir ———
  function tune(w){
   if(!w.kick&&!w.braced)return w;
   return{...w,spread:w.spread*(w.braced&&still<R.still?w.braced:1)+(w.kick?Math.min(w.kickMax,kick):0)};
  }
  function fired(d){state.fired=state.fired>=1e9?0:state.fired+1;if(d.kick)kick=Math.min(d.kickMax,kick+d.kick);volley=special(d)?{d,serial:state.fired,pushed:new Set()}:null;}
  function shove(e,angle,metres,blocked=null){
   const region=e.health===undefined,radius=region?11:e.radius||11;if(e.fallen||radius>16)return;
   const n=8,step=metres*Math.min(1,11/radius)*(region?1:M)/n,w=region?g.frontier.world():null;
   const stop=region?blocked||((x,y)=>w.blocked(x,y,C.FrontierTacticsRules.enemyRadius,e.z,e.z?e.poi:null)):(x,y)=>x<radius+3||y<radius+3||x>g.local.size-radius-3||y>g.local.size-radius-3||!g.hostilePositionClear(e,x,y);
   for(let i=0;i<n;i++){const x=e.x+Math.cos(angle)*step,y=e.y+Math.sin(angle)*step;if(stop(x,y))break;e.x=x;e.y=y;}
  }
  // Impact sur un infecté. Rend `true` si le projectile continue.
  function struck(p,e,blocked=null){
   const v=p.arm219||p.arm;if(!v)return false;const d=v.d,angle=Math.atan2(p.vy??p.dy,p.vx??p.dx);
   if(d.push&&!v.pushed.has(e.id)){v.pushed.add(e.id);shove(e,angle,d.push,blocked);}
   if(d.pin&&!((pinned.get(e)??-Infinity)>g.elapsed)){pinned.set(e,g.elapsed+R.pinRest);if(e.health===undefined)e.held219=g.elapsed+d.pin;else e.stagger=Math.max(e.stagger||0,d.pin);}
   if(!d.pierce)return false;
   (p.hits219||(p.hits219=new Set())).add(e.id);p.damage*=R.drain;return p.hits219.size<d.pierce;
  }
  function signal(l){if(l.domain!=='region'||!g.frontier?.active?.())return;const p={x:l.x,y:l.y,z:l.z,inside:l.inside};g.frontier.signalAt(p,l.radius);if(!l.z)g.worldEvolution?.hear?.(p,l.radius);}
  // Fin de course : trait à reprendre, pierre qui sonne, fusée qui brûle.
  function landed(domain,at,p){
   const v=p.arm219||p.arm;if(!v)return;const d=v.d,spot={domain,x:at.x,y:at.y,z:p.z||0,inside:p.z?p.inside??null:null};
   if(d.feed==='bolts'&&G.hash(g.world?.seed??0,v.serial,'bolt219')%100<R.recover*100)lay('bolts',1,100,spot);
   if(d.lure){const l={id:++flareId,...spot,radius:d.lure.radius,light:d.lure.light||0,until:g.elapsed+d.lure.seconds,next:g.elapsed+R.lurePulse};signal(l);if(d.lure.seconds>0){lures.push(l);if(lures.length>R.maxLures)lures.shift();}}
  }
  const shoot=g.shootPlayer;
  g.shootPlayer=function(...args){const first=this.projectiles.length;volley=null;const result=shoot.apply(this,args);if(volley)for(const p of this.projectiles.slice(first))p.arm219=volley;return result;};
  const flight=g.updateProjectiles;
  g.updateProjectiles=function(...args){const armed=this.projectiles.filter(p=>p.arm219&&!p.dead),result=flight.apply(this,args);for(const p of armed)if(p.dead)landed('local',p,p);return result;};
  const lights=domain=>lures.filter(l=>l.light&&l.domain===domain&&l.until>g.elapsed).map(l=>({id:'flare-'+l.id,x:l.x,y:l.y,z:l.z,inside:l.inside,r:l.light*(domain==='local'?M:1),color:'#d8603c'}));

  // ——— Contact ———
  // Perche : seul un ouvrage d'enceinte de D-17 peut séparer le Commandant de sa cible.
  function overWall(from,to){
   if(g.world.terrain217&&!g.world.sightClear217(from,to))return false;
   const n=Math.max(1,Math.ceil(Math.hypot(to.x-from.x,to.y-from.y)/8));
   for(let i=1;i<n;i++){const b=g.world.at(from.x+(to.x-from.x)*i/n,from.y+(to.y-from.y)*i/n);if(b&&!b.dead&&!b.def.wall&&!b.def.gate)return false;}
   return true;
  }
  // Bouclier : une part du coup d'un infecté placé de face est arrêtée, l'objet s'use.
  function guarded(amount,by){
   const d=held();if(!by||!d?.guard||!(amount>0)||g.player.reload>0||g.player.invulnerable>0||g.arsenal134.visualEquipment().condition<=0)return amount;
   const p=here();if(!afoot()||Math.abs(turn(Math.atan2(by.y-p.y,by.x-p.x)-p.a))>d.guardArc)return amount;
   g.arsenal134.wear(d.guardWear);return amount*(1-d.guard);
  }
  const pace=()=>held()?.pace??1;

  function tick(dt){
   if(!Number.isFinite(dt)||dt<=0)return;
   const p=here();
   if(!alive()){for(const id of FEEDS)if(state[id]&&last){lay(id,state[id],100,last);state[id]=0;}return;}
   kick=Math.max(0,kick-R.kickCalm*dt);
   const moved=!last||last.domain!==p.domain||last.z!==p.z||Math.hypot(p.x-last.x,p.y-last.y)/p.unit>R.stillMove*dt;
   still=moved?0:Math.min(9,still+dt);last=p;
   if(lures.length){for(const l of lures)if(l.next<=g.elapsed&&l.until>g.elapsed){l.next=g.elapsed+R.lurePulse;signal(l);}lures=lures.filter(l=>l.until>g.elapsed);}
   collect(p);
  }
  const update=g.update;
  g.update=function(dt,...rest){const run=running(),result=update.call(this,dt,...rest);if(run&&g.state==='playing')tick(dt);return result;};

  // ——— Dessin au sol ———
  function drawItem(ctx,i){
   ctx.save();ctx.lineCap='round';
   if(FEEDS.includes(i.kind))for(let k=0;k<Math.min(3,i.n);k++){
    ctx.save();ctx.translate(k*3-2,k*2);ctx.rotate(((i.x*7+i.y*3+k)%6.28));const bolt=i.kind==='bolts';
    ctx.lineWidth=2.6;ctx.strokeStyle='rgba(0,0,0,.35)';ctx.beginPath();ctx.moveTo(-7,1.5);ctx.lineTo(7,1.5);ctx.stroke();
    ctx.lineWidth=bolt?1.2:3;ctx.strokeStyle=bolt?'#9c7a4c':'#a3432f';ctx.beginPath();ctx.moveTo(-7,0);ctx.lineTo(bolt?6:3,0);ctx.stroke();
    if(bolt){ctx.strokeStyle='#c9c6b6';ctx.beginPath();ctx.moveTo(5,0);ctx.lineTo(8,0);ctx.stroke();ctx.strokeStyle='#d8d2bd';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-7,-2);ctx.lineTo(-4,0);ctx.lineTo(-7,2);ctx.stroke();}ctx.restore();}
   else{ctx.fillStyle='rgba(0,0,0,.28)';ctx.beginPath();ctx.ellipse(2,3,17,5,0,0,TAU);ctx.fill();root.DeadwallEquipmentArt159?.drawHeld(ctx,g.art,i.kind,-4,0,.35,{scale:.85});}
   ctx.restore();
  }
  function drawFlare(ctx,l){
   const flick=g.settings?.reducedMotion?1:.86+.14*Math.sin(g.elapsed*17+l.id);ctx.save();ctx.globalCompositeOperation='screen';
   const glow=ctx.createRadialGradient(0,0,1,0,0,34*flick);glow.addColorStop(0,'rgba(255,214,160,.95)');glow.addColorStop(.22,'rgba(226,92,52,.55)');glow.addColorStop(1,'rgba(150,40,20,0)');ctx.fillStyle=glow;ctx.fillRect(-36,-36,72,72);ctx.restore();
   ctx.fillStyle='#ffe9c4';ctx.beginPath();ctx.arc(0,0,2.4,0,TAU);ctx.fill();
  }
  const seen=(domain,z,inside)=>[...state.ground.map(i=>({i,draw:drawItem})),...lures.map(i=>({i,draw:drawFlare}))].filter(({i})=>i.domain===domain&&i.z===z&&i.inside===inside);
  function depthEntries(domain,v,view){
   const inside=v.z?v.inside:null;
   return seen(domain,v.z||0,inside).filter(({i})=>i.x>view.l&&i.x<view.r&&i.y>view.t&&i.y<view.b).map(({i,draw},k)=>({kind:'arsenal219',id:'arsenal219:'+k,depth:i.y,draw:c=>{c.save();c.translate(i.x,i.y);c.scale(1/M,1/M);draw(c,i);c.restore();}}));
  }
  const localEntries=g.depthEntries,drawBuilding=g.drawBuilding;
  if(typeof localEntries==='function'&&typeof drawBuilding==='function'){
   g.depthEntries=function(v,...rest){const list=localEntries.call(this,v,...rest);if(!state.ground.length&&!lures.length||g.frontier?.active?.()&&!v?.homeProjection)return list;
    seen('local',0,null).forEach(({i,draw},k)=>{if(!v||g.visible(i.x,i.y,40,v))list.push({kind:1,id:-219000-k,depth:i.y,order:list.length,entity:{__arm219:ctx=>{ctx.save();ctx.translate(i.x,i.y);draw(ctx,i);ctx.restore();}}});});
    return list.sort((a,b)=>a.depth-b.depth||a.kind-b.kind||a.id-b.id||a.order-b.order);};
   g.drawBuilding=function(ctx,b,...rest){return b.__arm219?b.__arm219(ctx):drawBuilding.call(this,ctx,b,...rest);};
  }

  function overview(){const lying=state.ground.reduce((n,i)=>n+(FEEDS.includes(i.kind)?i.n:0),0);
   return{summary:'Les traits et les fusées se préparent au dépôt, par l’armurerie. Un trait tiré se reprend au sol en passant dessus.',rows:[...FEEDS.map(id=>({label:R.feeds[id].name,value:state[id]+' / '+R.feeds[id].max})),{label:'Au sol',value:lying?lying+' à reprendre':'Rien'},{label:'Armes en fouille',value:state.loot?state.found.length+' trouvée'+(state.found.length>1?'s':''):'Campagne antérieure : fabrication seulement'}]};}
  const actions=()=>[{id:'open',label:'Ouvrir l’armurerie',description:'Préparer des traits ou des fusées, assembler et équiper les armes.',close:false,run:()=>{g.arsenalUI134?.open();return{ok:true};}}];
  const api=Object.freeze({loot:()=>state.loot,pouch:()=>({bolts:state.bolts,flares:state.flares}),ground:()=>state.ground.map(i=>({...i})),room,stock,searched,tune,fired,special:w=>special(w)?volley:null,struck,landed,shove,overWall,guarded,pace,lights,depthEntries,overview,actions,tick,snapshot:()=>validate(state)});
  g.arsenal219=api;
  g.expansions.register({id:'arsenal219',title:'Sac de tir',overview,actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,findOf,install});root.DeadwallArsenal219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document)install(root.DEADWALL);
})(globalThis);
