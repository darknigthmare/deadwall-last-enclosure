/* Rôles des trois géants du siège vertical (docs/GAME_BIBLE.md §3.5), pour les NOUVELLES campagnes seulement.
   Chaque géant garde ses points de vie, son pas, ses coups et son annonce : seul change ce qu'il vise.
   - Porte-faille, « ouvre » : quand elle choisit une cible, elle prend la porte ou l'ouvrage d'un pan déjà menacé
     (src/breach217.js) le plus proche, à moins de `breaker.reach`. Sans porte ni pan fissuré, cible d'origine.
   - Porte-charniers, « élève » : arrêtée contre un mur, chaque infecté abattu à moins de `carrier.radius` d'elle pèse
     `carrier.extra` fois de plus au pied de ce mur — la même charge de corps que lisent la rampe, l'amas et le
     déblaiement. Abattue loin du rempart, aucun corps de plus.
   - Colosse de siège, « franchit » : elle prend le rempart de `colossus.minHeight` à `colossus.maxHeight` mètres le
     plus proche, dont elle menace le sommet.
   Le moteur (src/vertical-citadel175.js) demande `pick(géant)` au seul moment où il choisit une cible ; il garde son
   contournement des obstacles. Ce module ne tire aucun hasard et ne crée rien. Une campagne commencée avant cette
   règle garde la cible d'origine : l'ouvrage habité le plus proche. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),T=need('DeadwallTactics','./tactics.js');
 const R=C.GiantRoles219Rules,V=C.VerticalCitadel175,KINDS=V.siege.kinds,TILE=V.tile;
 const KEYS=['version','active','wave','bodies'],MAX_WAVE=1e7,MAX_BODIES=1e9;
 const SIDES=Object.freeze({north:'nord',east:'est',south:'sud',west:'ouest'});
 const ROLES=Object.freeze({
  breaker:Object.freeze({verb:'ouvre',mark:'OUVRE',rule:'Elle vise la porte ou le pan fissuré le plus proche.',answer:'La ralentir avant le mur ; renforcer ou sacrifier la porte visée.'}),
  carrier:Object.freeze({verb:'élève',mark:'ÉLÈVE',rule:'Arrêtée contre un mur, les corps qui tombent près d’elle y pèsent '+(1+R.carrier.extra)+' fois.',answer:'L’abattre loin du rempart ; brûler ou déblayer l’amas.'}),
  colossus:Object.freeze({verb:'franchit',mark:'FRANCHIT',rule:'Elle marche sur le rempart de '+R.colossus.minHeight+' à '+R.colossus.maxHeight+' m le plus proche et en menace le sommet.',answer:'Affûts de précision, tir aux jambes, repli préparé.'})});
 function initial(){return{version:1,active:false,wave:0,bodies:0};}
 function fresh(){return{version:1,active:true,wave:0,bodies:0};}
 function validate(raw){
  if(raw===undefined)return initial();
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==KEYS.length||Object.keys(raw).some(k=>!KEYS.includes(k))||raw.version!==1||typeof raw.active!=='boolean'
   ||!Number.isInteger(raw.wave)||raw.wave<0||raw.wave>MAX_WAVE||!Number.isInteger(raw.bodies)||raw.bodies<0||raw.bodies>MAX_BODIES||!raw.active&&(raw.wave||raw.bodies)||!raw.wave&&raw.bodies)throw Error('Rôles des géants 219 invalides.');
  return{version:1,active:raw.active,wave:raw.wave,bodies:raw.bodies};
 }
 const live=b=>Boolean(b&&!b.dead&&b.health>0);
 // Distance d'un point à l'emprise d'un ouvrage, en pixels.
 const gap=(e,b)=>Math.hypot(e.x-Math.max(b.left,Math.min(b.right,e.x)),e.y-Math.max(b.top,Math.min(b.bottom,e.y)));
 function sideOf(core,point){if(!core)return'north';const dx=point.x-core.x,dy=point.y-core.y;return Math.abs(dx)>Math.abs(dy)?(dx>=0?'east':'west'):(dy>=0?'south':'north');}
 const wallWork=b=>Boolean(live(b)&&b.completed&&b.def?.wall&&b.type!=='core'&&b.type!=='terrain217');
 // Le plus proche d'une liste d'ouvrages ; à distance égale, le plus petit identifiant : aucun tirage.
 function nearest(e,list,reach=Infinity){
  let best=null,bestGap=Infinity;
  for(const b of list){const d=gap(e,b);if(d>reach)continue;if(d<bestGap||d===bestGap&&b.id<best.id){best=b;bestGap=d;}}
  return best;
 }
 // Cible de rôle, fonction pure du géant, des ouvrages et des ouvrages fissurés : `null` rend la cible d'origine.
 function choose(e,buildings,cracked){
  if(!e||!Object.hasOwn(KINDS,e.kind)||!Number.isFinite(e.x)||!Number.isFinite(e.y))return null;
  const works=[];for(const b of buildings)if(wallWork(b))works.push(b);
  if(e.kind==='breaker')return nearest(e,works.filter(b=>T.isGate(b)||cracked.has(b.id)),R.breaker.reach);
  if(e.kind==='colossus')return nearest(e,works.filter(b=>{const h=V.bases[b.type]?.height;return h>=R.colossus.minHeight&&h<=R.colossus.maxHeight;}));
  return null;
 }
 // Porte-charniers arrêtée : à portée de frappe de sa cible, qui est un mur.
 function stopped(e,target){const d=KINDS[e?.kind];return Boolean(d&&e.kind==='carrier'&&wallWork(target)&&gap(e,target)/TILE<=d.reach+d.radius);}
 function install(g){
  if(g.giantRoles219)return g.giantRoles219;if(!g.expansions)throw Error('Installer les opérations avant les rôles des géants 219.');
  let state=initial();
  const told=new Map();
  const forget=()=>told.clear();
  const playing=()=>g.state==='playing'&&!g.gameOver&&Boolean(g.world);
  const giants=()=>{try{return g.vertical175?.presentation?.()?.giants||[];}catch(error){return[];}};
  const cracked=()=>{const ids=new Set();try{for(const pan of g.breach217?.threatened?.()||[])for(const id of pan.ids)ids.add(id);}catch(error){/* pans absents */}return ids;};
  const building=id=>id===null||id===undefined?null:g.world?.buildings?.get?.(id)||null;
  const where=b=>SIDES[sideOf(g.core?.(),b)];
  const label=b=>(T.isGate(b)?'la porte ':'le mur ')+where(b);
  // Appelé par le moteur quand un géant n'a plus de cible : la cible de rôle, annoncée une fois par géant et par ouvrage.
  function pick(e){
   if(!state.active||!playing()||!e)return null;
   let target=null;try{target=choose(e,g.world.buildings.values(),cracked());}catch(error){target=null;}
   if(!target)return null;
   if(told.get(e.id)!==target.id){
    told.set(e.id,target.id);
    const name=KINDS[e.kind].name,fissure=!T.isGate(target)&&e.kind==='breaker';
    g.notify?.(e.kind==='breaker'?name+' : elle marche sur '+label(target)+(fissure?', déjà fissuré':'')+'. Ralentissez-la avant le mur, renforcez ou sacrifiez l’ouvrage visé.'
     :name+' : elle marche sur le rempart '+where(target)+' et menace son sommet. Affûts de précision, tir aux jambes, repli préparé.','danger');
   }
   return target;
  }
  // Porte-charniers arrêtées contre un mur, avec ce mur.
  function carriers(){
   const out=[];if(!state.active||!playing())return out;
   for(const e of giants()){const target=building(e.target);if(stopped(e,target))out.push({e,target});}
   return out;
  }
  const kill=g.killZombie;
  if(typeof kill==='function')g.killZombie=function(z,...rest){
   const near=state.active&&z&&!z.dead?carriers().filter(c=>(z.x-c.e.x)**2+(z.y-c.e.y)**2<=R.carrier.radius**2):[];
   const pose=near.length?g.vertical175?.corpsePose?.(z):null;
   const result=kill.call(this,z,...rest);
   // Un corps tombé sur un toit ou une passerelle ne rejoint pas l'amas au sol.
   if(near.length&&z.dead&&!(Number.isFinite(pose?.z)&&pose.z>0)){
    const load=(g.hasResearch?.('sanitation')?C.ENEMY_RULES.sanitizedCorpseLoad:C.ENEMIES[z.kind]?.corpseLoad)||0;
    // Une seule Porte-charniers compte par corps : la plus proche du corps.
    const c=near.sort((a,b)=>((z.x-a.e.x)**2+(z.y-a.e.y)**2)-((z.x-b.e.x)**2+(z.y-b.e.y)**2)||a.e.id-b.e.id)[0];
    if(load>0&&live(c.target)){
     c.target.corpseLoad=(Number(c.target.corpseLoad)||0)+load*R.carrier.extra;
     if(state.wave!==g.wave){state.wave=Math.max(0,Math.min(MAX_WAVE,Math.floor(Number(g.wave)||0)));state.bodies=0;
      g.notify?.('Porte-charniers arrêtée contre '+label(c.target)+' : les corps qui tombent près d’elle y pèsent '+(1+R.carrier.extra)+' fois. Abattez-la, puis déblayez l’amas.','danger');}
     if(state.wave)state.bodies=Math.min(MAX_BODIES,state.bodies+1);
    }
   }
   return result;
  };
  // Vue pour la présentation et les signes de brèche : géants présents, leur rôle et l'ouvrage visé.
  function view(){
   if(!state.active||!playing())return Object.freeze([]);
   return Object.freeze(giants().map(e=>{
    const target=building(e.target),role=ROLES[e.kind];
    return Object.freeze({id:e.id,kind:e.kind,name:KINDS[e.kind].name,role:role.verb,mark:role.mark,x:e.x,y:e.y,target:live(target)?target.id:null,
     targetSide:live(target)?sideOf(g.core?.(),target):null,stopped:stopped(e,target)});
   }));
  }
  function line(){
   if(!state.active||!playing())return'';
   const list=view();if(!list.length)return'';
   return list.map(v=>{const b=building(v.target);return v.name+' ('+v.role+')'+(b&&b.def?.wall?' : '+label(b)+(v.stopped?', arrêtée — l’amas y monte plus vite':''):'');}).join(' · ')+'.';
  }
  function overview(){
   if(!state.active)return{summary:'Cette campagne a commencé avant cette règle : ses géants marchent sur l’ouvrage habité le plus proche. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[
    {label:'Rôles',value:'Sans objet : cible d’origine.'},{label:'En cours',value:'Sans objet.'}]};
   const rows=Object.keys(ROLES).map(kind=>({label:KINDS[kind].name,value:'Elle '+ROLES[kind].verb+'. '+ROLES[kind].rule+' Réponse : '+ROLES[kind].answer}));
   rows.push({label:'Règle',value:'Points de vie, pas, coups et annonce inchangés ; '+V.siege.maxGiants+' géants au plus. Seule change la cible. Sans porte, pan fissuré ou rempart de cette hauteur, la cible reste l’ouvrage habité le plus proche.'},
    {label:'En cours',value:line()||'Aucun géant en vue.'},
    {label:'Corps de plus',value:state.wave?'Vague '+state.wave+' : '+state.bodies+' corps comptés une fois de plus au pied d’un mur, près d’une Porte-charniers.':'Aucun pour l’instant.'});
   return{summary:'Chaque géant a un rôle, tiré de son nom : la Porte-faille ouvre, la Porte-charniers élève l’amas, le Colosse de siège franchit. Ils ne frappent pas plus fort : ils choisissent où frapper.',rows};
  }
  // Marque sobre au sol : le mot du rôle sous le géant, un trait fin vers l'ouvrage visé. Lecture seule.
  const ground=g.drawGround;
  if(typeof ground==='function')g.drawGround=function(...args){
   const result=ground.apply(this,args);
   try{
    const ctx=args[0];
    if(ctx&&typeof ctx.fillText==='function')for(const v of view()){
     const b=building(v.target);
     ctx.save();ctx.fillStyle='rgba(206,196,168,.9)';ctx.font='10px sans-serif';ctx.textAlign='center';ctx.fillText(v.mark,v.x,v.y+KINDS[v.kind].radius*TILE+14);
     if(b&&b.def?.wall&&typeof ctx.moveTo==='function'){ctx.strokeStyle='rgba(206,196,168,.3)';ctx.lineWidth=1;ctx.setLineDash?.([3,9]);ctx.beginPath();ctx.moveTo(v.x,v.y);ctx.lineTo(b.x,b.y);ctx.stroke();ctx.setLineDash?.([]);}
     ctx.restore();
    }
   }catch(error){/* la marque ne doit jamais interrompre le rendu */}
   return result;
  };
  const api=Object.freeze({active:()=>state.active,pick,view,line,overview,carriers:()=>carriers().map(c=>Object.freeze({id:c.e.id,wall:c.target.id})),
   actions:()=>[],snapshot:()=>validate(state)});g.giantRoles219=api;
  g.expansions.register({id:'giantRoles219',title:'Rôles des géants',overview,actions:api.actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,choose,stopped,sideOf,ROLES,install});root.DeadwallGiantRoles219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
