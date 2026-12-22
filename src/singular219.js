/* Lieux singuliers 219 (docs/GAME_BIBLE.md §7.13, rang « singulier ») : NOUVELLES campagnes seulement.
   Trois à cinq lieux DÉJÀ générés par région reçoivent un nom, une trace, une rencontre et une décision. Ils sont choisis
   par une fonction pure du monde (`select`) : loin de D-17, espacés, jamais un lieu remarquable, classés par hachage de
   la graine et de l'identifiant. Aucun lieu n'est créé, déplacé, renommé ni modifié ; aucun flux de génération n'est tiré.
   - Vu de loin : un repère sobre sur l'atlas et en vue de région, sans nom (dérivé, jamais sauvegardé).
   - Repéré : en sortie, à `spot` mètres, le lieu livre son nom et sa trace (sauvegardé).
   - Décision : sur place, à pied, une seule fois ; deux issues, chacune avec son prix — moral de la cité, et au plus un
     lot chargé dans le sac. Le lien du lieu (récit ou faction) est gardé avec la décision pour les chantiers à venir.
   Les textes viennent de la table `C.Singular219Rules.places`. Reste à faire : la menace propre au lieu.
   Une campagne commencée avant cette règle n'a aucun lieu singulier. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),G=need('DeadwallFrontierGeometry','./frontier-geometry.js'),M=need('DeadwallRemarkable217','./remarkable217.js');
 const R=C.Singular219Rules,PLACES=R.places.list,OPTIONS=['a','b'];
 // Réglages techniques, sans effet sur l'équilibrage : cadence du relevé, couleur des repères.
 const CHECK_SECONDS=.5,COLOR='#cdb4e0',DONE='#8b9488';
 const ID=/^P\d{4}$/,KEYS=['version','active','sighted','decided'];
 const WINDS=['E','SE','S','SO','O','NO','N','NE'];
 const LINKS=Object.freeze({recit:'récit de la région',relais:'les Relais',rouleurs:'les Rouleurs'});
 function initial(){return{version:1,active:false,sighted:[],decided:{}};}
 function fresh(){return{...initial(),active:true};}
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Lieux singuliers 219 invalides.');};
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||typeof raw.active!=='boolean'
   ||Object.keys(raw).length!==KEYS.length||Object.keys(raw).some(k=>!KEYS.includes(k)))bad();
  if(!Array.isArray(raw.sighted)||raw.sighted.length>R.max)bad();
  raw.sighted.forEach((id,i)=>{if(typeof id!=='string'||!ID.test(id)||i&&!(raw.sighted[i-1]<id))bad();});
  if(!raw.decided||typeof raw.decided!=='object'||Array.isArray(raw.decided))bad();
  const decided={};
  for(const[id,option]of Object.entries(raw.decided)){if(!raw.sighted.includes(id)||!OPTIONS.includes(option))bad();decided[id]=option;}
  if(!raw.active&&raw.sighted.length)bad();
  return{version:1,active:raw.active,sighted:raw.sighted.slice(),decided};
 }
 // Nombre de lieux singuliers de la région : fonction pure de la graine, entre `min` et `max`.
 const countFor=seed=>R.min+G.hash(seed,'singular219-count')%(R.max-R.min+1);
 // Lieux de la région finie ; aucun en monde sans bord (génération 12) ni sur un monde illisible.
 function sitesOf(world){
  const e=typeof world.extent==='function'?world.extent():null;
  if(e&&e.bounded!==true)return null;
  if(Array.isArray(world.pois))return world.pois;
  return e&&typeof world.sitesIn==='function'?[...world.sitesIn({left:e.minX,top:e.minY,right:e.maxX,bottom:e.maxY})]:null;
 }
 const cache=new WeakMap();
 // Sélection pure : même monde, mêmes lieux, mêmes histoires. Rien n'est écrit dans le monde.
 function select(world){
  if(!world||!world.home)return Object.freeze([]);
  const known=cache.get(world);if(known)return known;
  const sites=sitesOf(world),taken=new Set(M.select(world).map(e=>e.id)),pool=[];
  for(const p of sites||[]){
   if(!p||!ID.test(p.id)||p.occupation==='allied'||(p.generation||0)>R.maxGeneration||!(p.w*p.h>=R.minArea)||taken.has(p.id))continue;
   if(Math.hypot(p.x-world.home.x,p.y-world.home.y)<R.homeClearance)continue;
   pool.push({p,rank:G.hash(world.seed,p.id,'singular219')});
  }
  pool.sort((a,b)=>a.rank-b.rank||(a.p.id<b.p.id?-1:1));
  // Les histoires sont distribuées dans un ordre propre à la graine : deux régions n'ont pas les mêmes lieux nommés.
  const stories=PLACES.map(place=>({place,rank:G.hash(world.seed,place.id,'singular219-place')})).sort((a,b)=>a.rank-b.rank||(a.place.id<b.place.id?-1:1));
  const list=[],count=Math.min(countFor(world.seed),stories.length);
  for(const c of pool){
   if(list.length>=count)break;
   if(list.some(e=>Math.hypot(e.x-c.p.x,e.y-c.p.y)<R.spacing))continue;
   list.push(Object.freeze({id:c.p.id,name:c.p.name,x:c.p.x,y:c.p.y,radius:Math.hypot(c.p.w,c.p.h)/2,place:stories[list.length].place}));
  }
  Object.freeze(list);cache.set(world,list);return list;
 }
 const metres=d=>d>=1000?(d/1000).toFixed(1).replace('.',',')+' km':Math.round(d)+' m';
 const wind=(dx,dy)=>WINDS[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];
 const signed=n=>(n>0?'+':'−')+Math.abs(n);
 const lot=c=>c.amount+' '+C.RESOURCE_META[c.resource].label.toLowerCase();
 // Prix annoncé d'une issue : jamais caché au joueur.
 function price(option){const e=option.effect;return'moral '+signed(e.morale)+(e.carry?' · '+lot(e.carry)+' dans le sac':'');}
 // Losange sobre, pied en (x,y). Dessin seul.
 function mark(c,x,y,r,color,filled){
  c.save();c.strokeStyle=color;c.fillStyle=color;c.lineWidth=1.5;c.beginPath();
  c.moveTo(x,y-r*2);c.lineTo(x+r,y-r);c.lineTo(x,y);c.lineTo(x-r,y-r);c.closePath();if(filled)c.fill();c.stroke();c.restore();
 }
 function tag(c,text,x,y,color,width){
  c.save();c.font='bold 12px system-ui, sans-serif';c.textAlign='center';
  const w=Math.min(width||Infinity,(c.measureText(text)?.width||text.length*7)+10),left=Math.max(4,Math.min((width||Infinity)-w-4,x-w/2));
  c.fillStyle='rgba(12,24,18,.86)';c.fillRect(left,y-12,w,17);c.fillStyle=color;c.fillText(text,left+w/2,y+1,w-6);c.restore();
 }
 function install(g,doc){
  if(g.singular219)return g.singular219;if(!g.expansions)throw Error('Installer les opérations avant les lieux singuliers.');
  let state=initial(),clock=-Infinity,seenWorld=null;
  const forget=()=>{clock=-Infinity;seenWorld=null;};
  const active=()=>state.active&&Boolean(g.frontier);
  const world=()=>g.frontier.world();
  const sites=()=>active()?select(world()):Object.freeze([]);
  const entry=id=>sites().find(e=>e.id===id)||null;
  const origin=()=>{const f=g.frontier.position(),P=root.DeadwallAtlasProjection;try{if(!f.active&&P?.playerPosition)return P.playerPosition(g,f);}catch(error){/* repli : position régionale */}return f;};
  const insert=(list,id)=>{if(!list.includes(id)){list.push(id);list.sort();}};
  function view(e,o=origin()){
   const dx=e.x-o.x,dy=e.y-o.y,sighted=state.sighted.includes(e.id),decided=state.decided[e.id]||null;
   // Le nom, le lien et la trace ne sont livrés qu'une fois le lieu repéré.
   return{id:e.id,name:e.name,x:e.x,y:e.y,distance:Math.hypot(dx,dy),bearing:wind(dx,dy),far:Math.hypot(dx,dy)<=R.sight,sighted,decided,
    title:sighted?e.place.name:null,link:sighted?e.place.link:null,trace:sighted?e.place.trace:null};
  }
  function list(){const o=active()?origin():null;return sites().map(e=>view(e,o)).sort((a,b)=>a.distance-b.distance||(a.id<b.id?-1:1));}
  // Décisions prises, avec le lien du lieu : lecture pour les chantiers à venir (factions, récit).
  const decisions=()=>sites().filter(e=>state.decided[e.id]).map(e=>({id:e.id,place:e.place.id,link:e.place.link,option:state.decided[e.id]}));
  const onSite=e=>{const f=g.frontier.position();return f.active&&f.z===0&&Math.hypot(e.x-f.x,e.y-f.y)<=e.radius+R.reach;};
  function tick(){
   if(!active()||g.state!=='playing'||g.gameOver||!g.world)return;
   if(seenWorld!==g.world){forget();seenWorld=g.world;}
   // Repérage : en sortie seulement, Commandant dehors au niveau du sol. Depuis la cité, un lieu reste « vu de loin ».
   const f=g.frontier.active()?g.frontier.position():null,o=f&&f.z===0?f:null;if(!o)return;
   for(const e of sites()){
    if(state.sighted.includes(e.id)||Math.hypot(e.x-o.x,e.y-o.y)>R.spot)continue;
    insert(state.sighted,e.id);
    g.notify?.('Lieu singulier repéré : '+e.place.name+' ('+e.name+'). '+e.place.trace);
    g.save?.(false);
   }
  }
  const can=()=>g.expansions.canAct?.()!==false;
  function decideQuote(id,option){
   if(!active())return{ok:false,reason:'Cette campagne n’a pas de lieux singuliers.'};
   const e=entry(id),choice=e&&e.place.options.find(o=>o.id===option);
   if(!e||!choice)return{ok:false,reason:'Lieu ou décision inconnus.'};
   if(state.decided[id])return{ok:false,reason:'La décision de ce lieu est déjà prise.'};
   if(g.frontier.position().car?.driving)return{ok:false,reason:'Descendez du véhicule.'};
   if(!onSite(e))return{ok:false,reason:'La décision se prend sur place, à pied.'};
   const carry=choice.effect.carry;
   if(carry){const room=g.player.carryCapacity-C.bagTotal(g.player.carry);if(room+1e-9<carry.amount)return{ok:false,reason:'Sac trop plein : il faut '+carry.amount+' places libres.'};}
   return{ok:true,morale:choice.effect.morale,carry:carry?{...carry}:null};
  }
  // Une décision : le moral de la cité bouge, le lot éventuel passe dans le sac, et rien ne se rejoue.
  function decide(id,option){
   const q=decideQuote(id,option);if(!q.ok)return q;
   const e=entry(id),choice=e.place.options.find(o=>o.id===option);
   insert(state.sighted,id);state.decided[id]=option;
   if(Number.isFinite(g.morale))g.morale=Math.max(0,Math.min(100,g.morale+q.morale));
   if(q.carry){g.player.carry[q.carry.resource]+=q.carry.amount;if(g.stats&&Number.isFinite(g.stats.gathered))g.stats.gathered+=q.carry.amount;}
   g.notify?.(e.place.name+' : '+choice.result+' ('+price(choice)+')',q.morale>0?'good':undefined);
   g.save?.(false);return{ok:true,morale:q.morale,carry:q.carry};
  }
  function card(e,v){
   if(!v.sighted)return'Vu de loin · '+v.bearing+' '+metres(v.distance)+' · nom et trace inconnus tant que le lieu n’est pas repéré, en sortie, à '+metres(R.spot)+'.';
   const choice=v.decided&&e.place.options.find(o=>o.id===v.decided);
   return v.name+' · '+v.bearing+' '+metres(v.distance)+' · lié à : '+LINKS[e.place.link]+'. '+e.place.trace+(choice?' Décision prise : '+choice.label.toLowerCase()+'. '+choice.result:' Une décision reste à prendre sur place.');
  }
  function overview(){
   if(!state.active)return{summary:'Cette campagne a commencé avant cette règle : sa région n’a aucun lieu singulier. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[{label:'Lieux singuliers',value:'Sans objet.'}]};
   const ready=g.frontier?.worldReady?.()===true,all=ready?list():[];
   const rows=[{label:'Lieux singuliers',value:ready?all.filter(v=>v.sighted).length+' repérés sur '+all.length+' dans la région · '+all.filter(v=>v.decided).length+' décisions prises.':'La région n’est pas encore relevée.'}];
   for(const v of all.filter(v=>v.sighted||v.far))rows.push({label:v.title||'Lieu singulier',value:card(entry(v.id),v)});
   return{summary:'La région compte '+R.min+' à '+R.max+' lieux singuliers, loin de D-17 et loin les uns des autres. Chacun garde une trace, une rencontre et une décision à prendre sur place, une seule fois : chaque issue a son prix, annoncé avant de choisir.',rows};
  }
  function actions(){
   if(!state.active||g.frontier?.worldReady?.()!==true)return[];
   const ok=can(),out=[];
   for(const v of list()){
    if(v.decided||!v.sighted)continue;
    const e=entry(v.id),here=onSite(e);
    if(!here&&!v.far)continue;
    for(const choice of e.place.options){
     const q=decideQuote(v.id,choice.id);
     out.push({id:'decide-'+v.id+'-'+choice.id,label:e.place.name+' — '+choice.label,description:(here?e.place.encounter+' '+e.place.question+' ':'')+'Prix : '+price(choice)+'.',
      disabled:!ok||!q.ok,reason:q.reason||'Une seule décision par lieu ; elle ne se reprend pas.',run:()=>decide(v.id,choice.id)});
    }
   }
   return out;
  }
  // --- Présentation : lit `list()`, ne modifie rien. ---
  const shown=()=>list().filter(v=>v.sighted||v.far);
  const label=v=>(v.title||'Lieu singulier')+' · '+metres(v.distance);
  function drawRegion(){
   if(!active()||!g.frontier.active()||g.state!=='playing'||!g.ctx)return;
   const marks=shown().filter(v=>v.distance<=R.sight&&!v.decided);if(!marks.length)return;
   const f=g.frontier.position(),s=g.frontier.scale(),c=g.ctx,W=g.width,H=g.height,rx=W*.3,ry=H*.16;
   c.save();c.setTransform(g.dpr||1,0,0,g.dpr||1,0,0);
   for(const v of marks){
    const dx=v.x-f.x,dy=v.y-f.y;let x=W/2+dx*s,y=H/2+dy*s;
    if(!(Math.abs(dx*s)<rx*.9&&Math.abs(dy*s)<ry*.9)){const k=1/Math.max(1e-9,Math.hypot(dx/rx,dy/ry));x=W/2+dx*k;y=H/2+dy*k;}
    mark(c,x,y,8,COLOR,v.sighted);tag(c,label(v),x,y+15,COLOR,W);
   }
   c.restore();
  }
  function drawAtlas(c,cam){
   if(!active()||!c||!cam?.screen)return;
   c.save();
   for(const v of shown()){
    const q=cam.screen(v.x,v.y);if(q.x<-30||q.y<-30||q.x>cam.width+30||q.y>cam.height+30)continue;
    const color=v.decided?DONE:COLOR;
    mark(c,q.x,q.y,v.decided?5:7,color,v.sighted);
    if(cam.scale>.05&&!v.decided)tag(c,label(v),q.x,q.y+14,color,cam.width);
   }
   c.restore();
  }
  const safe=fn=>{try{fn();}catch(error){/* un affichage facultatif ne bloque jamais le jeu */}};
  const update=g.update;
  if(typeof update==='function')g.update=function(dt,...rest){
   const result=update.call(this,dt,...rest),now=Number(g.elapsed)||0;
   if(now<clock||now-clock>=CHECK_SECONDS){clock=now;tick();}
   return result;
  };
  if(doc){
   const render=g.render;
   if(typeof render==='function')g.render=function(...args){const result=render.apply(this,args);safe(drawRegion);return result;};
   const A=root.DeadwallAtlasRender;
   if(A&&typeof A.render==='function'&&!A.__singular219&&!Object.isFrozen(A)){
    const base=A.render;A.__singular219=true;
    A.render=function(c,game,v,cam,...rest){const result=base.call(this,c,game,v,cam,...rest);if(game?.singular219)safe(()=>game.singular219.drawAtlas(c,cam));return result;};
   }
  }
  const api=Object.freeze({active:()=>state.active,list,decisions,decideQuote,decide,tick,overview,actions,drawRegion,drawAtlas,snapshot:()=>validate(state)});g.singular219=api;
  g.expansions.register({id:'singular219',title:'Lieux singuliers',overview,actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,countFor,select,price,install});root.DeadwallSingular219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL,root.document);
})(globalThis);
