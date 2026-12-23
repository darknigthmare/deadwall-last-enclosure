/* Dépouilles des unités (docs/GAME_BIBLE.md §2.4, §7.3, §8.7), pour les NOUVELLES campagnes seulement.
   Toute unité qui meurt dans la cité, quelle que soit la cause (combat, chute, soif, fièvre des charniers),
   laisse une dépouille au point de chute : ce module écoute `g.damageUnit`, le chemin de mort ordinaire.
   Règle de réanimation ordinaire (`C.SuccessionRules`, lue par `C.UnitRemains218Rules`) : une part des corps se relève
   après un délai ; le corps relevé est un marcheur ordinaire, dans les murs s'il y est mort.
   - Le sort et le délai d'un corps viennent d'un hachage de la graine et de son numéro : aucun tirage n'est pris au
     flux de la simulation, et recharger une sauvegarde ne change pas le sort d'un mort.
   - Le Commandant peut emporter un corps frais (ACTION / E maintenue à côté) : il rejoint la filière des corps.
   - Des porteurs affectés (fiche « Corps et salubrité ») les emportent à pied, hors des assauts.
   - Passé le délai le plus long, un corps ne se relèvera plus : la cité le ramasse et le remet à la filière.
   - Une unité tuée en hauteur (étage, escalier ou passerelle de citadelle) est descendue au pied de son support, à l'accès
     par où elle montait (K29) : porteurs, Commandant et corps relevés vivent au sol, aucun ne va chercher un mort à l'étage.
     Celle qui tombe et meurt de sa chute reste où elle s'est écrasée. Un mort laisse toujours un corps, jamais deux.
   Un départ (eau, moral) n'est pas une mort et ne laisse rien. Une unité tuée hors de la cité non plus.
   Ce module ne crée aucune ressource. Le dessin ne fait que lire l'état. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.UnitRemains218Rules;
 const KEYS=['version','active','serial','remains','laid','risen','carried','collected'],ITEM=['id','x','y','kind','age'];
 const MAX_SERIAL=0x7ffffffe,MAX_COUNT=1e6,MAX_XY=1e6,EPS=1e-9;
 const SHIRTS={worker:'#8a7440',soldier:'#4f5d44'},SHIRT='#6d6a5c';
 function initial(){return{version:1,active:false,serial:1,remains:[],laid:0,risen:0,carried:0,collected:0};}
 function fresh(){return{...initial(),active:true};}
 // Hachage entier de la graine, du numéro du corps et d'un sel : fonction pure, hors de tout flux de simulation.
 function hash(seed,id,salt){
  const text=String(seed??0)+':'+id+':'+salt;let h=2166136261;
  for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}
  h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;return h>>>0;
 }
 // Sort d'un corps : se relève-t-il, et à quel âge (secondes depuis la mort) la question est tranchée.
 function fate(seed,id){
  if(!Number.isInteger(id)||id<1||id>MAX_SERIAL)throw Error('Dépouille invalide.');
  return{rises:hash(seed,id,'sort')/4294967296<R.chance,at:R.minSeconds+hash(seed,id,'delai')/4294967296*(R.maxSeconds-R.minSeconds)};
 }
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Dépouilles 218 invalides.');};
  const count=v=>Number.isInteger(v)&&v>=0&&v<=MAX_COUNT,span=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||typeof raw.active!=='boolean'||Object.keys(raw).length!==KEYS.length||Object.keys(raw).some(k=>!KEYS.includes(k)))bad();
  if(!Number.isInteger(raw.serial)||raw.serial<1||raw.serial>MAX_SERIAL||!Array.isArray(raw.remains)||raw.remains.length>R.maxRemains||!count(raw.laid)||!count(raw.risen)||!count(raw.carried)||!count(raw.collected))bad();
  let last=0;const remains=[];
  for(const r of raw.remains){
   if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==ITEM.length+(r.settled===true?1:0)||Object.keys(r).some(k=>!ITEM.includes(k)&&k!=='settled'))bad();
   // Numéros croissants et déjà attribués ; un corps plus vieux que le délai le plus long a déjà été ramassé.
   if(!Number.isInteger(r.id)||r.id<=last||r.id>=raw.serial||!span(r.x,MAX_XY)||!span(r.y,MAX_XY)||typeof r.kind!=='string'||!Object.hasOwn(C.SURVIVORS,r.kind)||!span(r.age,R.maxSeconds))bad();
   last=r.id;remains.push({id:r.id,x:r.x,y:r.y,kind:r.kind,age:r.age,...(r.settled?{settled:true}:{})});
  }
  if(raw.laid<remains.length||raw.risen+raw.carried+raw.collected+remains.length>raw.laid||raw.laid>raw.serial-1)bad();
  if(!raw.active&&(raw.serial!==1||raw.laid!==0))bad();
  return{version:1,active:raw.active,serial:raw.serial,remains,laid:raw.laid,risen:raw.risen,carried:raw.carried,collected:raw.collected};
 }
 const live=u=>Boolean(u&&!u.dead&&u.health>0);
 const plural=(n,one,many)=>n+' '+(n>1?many:one);
 // Dessin sobre d'un corps étendu, en code : aucune image nouvelle. Coordonnées du monde, une case = 32 px.
 function paint(ctx,r,seed){
  ctx.save();
  try{
   ctx.translate(r.x,r.y);ctx.rotate(hash(seed,r.id,'pose')/4294967296*Math.PI*2);ctx.scale(32,32);
   ctx.fillStyle='rgba(78,27,23,.45)';ctx.beginPath();ctx.ellipse(0,.09,.62,.33,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle=SHIRTS[r.kind]||SHIRT;ctx.fillRect(-.37,-.17,.66,.34);
   ctx.fillStyle='#3b403e';ctx.fillRect(-.69,-.16,.4,.14);ctx.fillRect(-.63,.05,.37,.14);
   ctx.fillStyle='#493b2e';ctx.fillRect(-.84,-.17,.19,.15);ctx.fillRect(-.78,.05,.2,.15);
   ctx.fillStyle='#b29372';ctx.beginPath();ctx.arc(.39,0,.17,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#504236';ctx.beginPath();ctx.ellipse(.42,-.02,.12,.16,.1,0,Math.PI*2);ctx.fill();
  }finally{ctx.restore();}
 }
 function install(g){
  if(g.unitRemains218)return g.unitRemains218;if(!g.expansions)throw Error('Installer les opérations avant les dépouilles.');
  let state=initial(),progress=0,carrying=null,noticed=-Infinity;
  const active=()=>state.active,seed=()=>g.world?.seed??0;
  const title=kind=>(C.SURVIVORS[kind]?.name||'survivant').toLowerCase();
  // Pied du support d'une unité postée en hauteur (citadelle verticale) : l'accès au sol, ou le point libre le plus proche
  // s'il est encombré. `null` pour une unité au sol. Lu avant la mort, qui efface l'affectation.
  function foot(u){
   try{
    const V=g.vertical175,p=V?.population;if(!p?.isAssigned?.(u.id))return null;
    const at=p.pose(u),b=at?.z>0&&g.world.buildings.get(at.site);if(!b)return null;
    const e=V.entrance(b),clear=(x,y)=>typeof g.friendlyPositionClear!=='function'||g.friendlyPositionClear({id:-1,radius:u.radius||10},x,y);
    for(let ring=0;ring<=R.footSearch;ring++)for(let i=0;i<(ring?8:1);i++){const x=e.x+Math.cos(i*Math.PI/4)*ring*C.TILE,y=e.y+Math.sin(i*Math.PI/4)*ring*C.TILE;if(clear(x,y))return{x,y};}
    return{x:e.x,y:e.y};
   }catch(error){return null;}
  }
  const size=()=>g.local?.size||C.LOCAL_MAP217?.size||MAX_XY;
  // Repère parlé d'un point de la cité, par rapport au dépôt.
  function place(p){
   const core=g.core?.();if(!core)return 'dans la cité';
   const dx=p.x-core.x,dy=p.y-core.y,d=Math.hypot(dx,dy);if(d<C.TILE*4)return 'près du dépôt';
   const side=Math.abs(dx)>Math.abs(dy)?(dx>0?'à l’est':'à l’ouest'):(dy>0?'au sud':'au nord');
   return side+' du dépôt, à '+Math.round(d/C.TILE)+' m';
  }
  // Entrée de la filière des corps (src/corpse-chain217.js) quand elle est ouverte ; sinon le corps est simplement retiré.
  const hand=()=>{try{return g.corpseChain217?.receive?.(1)||0;}catch(error){return 0;}};
  function lay(unit){
   if(!active()||!unit||unit.guest217||unit.regionAbsent||!Object.hasOwn(C.SURVIVORS,unit.kind)||!Number.isFinite(unit.x)||!Number.isFinite(unit.y)||state.serial>=MAX_SERIAL)return null;
   const max=Math.min(MAX_XY,size()),r={id:state.serial++,x:Math.max(0,Math.min(max,unit.x)),y:Math.max(0,Math.min(max,unit.y)),kind:unit.kind,age:0};
   state.remains.push(r);state.laid=Math.min(MAX_COUNT,state.laid+1);
   // Au-delà du plafond, la cité ramasse le corps le plus ancien avant qu'il ne soit tranché : il ne se relèvera pas.
   while(state.remains.length>R.maxRemains){state.remains.shift();state.collected=Math.min(MAX_COUNT,state.collected+1);hand();}
   const now=Number(g.elapsed)||0;
   if(!g.cityLaws219?.settles?.()&&(now<noticed||now-noticed>=R.noticeSeconds)){noticed=now;g.notify?.('Un corps reste '+place(r)+' : une partie des morts se relève. Emportez-le ou gardez-le à vue.','danger');}
   return r;
  }
  function rise(r){
   const z=g.raiseRemains218?.(r.x,r.y);if(!z)return false;
   z.health=Math.min(R.risenHealth,z.maxHealth);
   state.risen=Math.min(MAX_COUNT,state.risen+1);
   g.notify?.('Un '+title(r.kind)+' mort s’est relevé '+place(r)+'.','danger');return true;
  }
  function tick(dt){
   if(!active()||!(dt>0)||!Number.isFinite(dt)||g.state!=='playing'||g.gameOver||!state.remains.length)return 0;
   let changed=0;const kept=[];
   for(const r of state.remains){
    const sort=fate(seed(),r.id),f={rises:sort.rises&&!r.settled,at:sort.at},next=Math.min(R.maxSeconds,r.age+dt);
    if(f.rises&&r.age<f.at&&next>=f.at){
     // Plafond d'infectés atteint : le corps attend, la question reste entière.
     if(rise(r)){changed++;if(carrying===r.id){carrying=null;progress=0;}continue;}
     kept.push(r);continue;
    }
    r.age=next;
    // Froid : il ne se relèvera plus. La cité le ramasse.
    if(r.age>=R.maxSeconds-EPS&&!(f.rises&&r.age<f.at)){state.collected=Math.min(MAX_COUNT,state.collected+1);hand();changed++;if(carrying===r.id){carrying=null;progress=0;}continue;}
    kept.push(r);
   }
   state.remains=kept;return changed;
  }
  // Corps réglé (lois de cité, src/city-laws219.js) : veillé, il reste là et ne se relèvera pas ; expulsé (`gone`), il
  // quitte les murs aussitôt.
  function settle(id,gone=false){
   const i=state.remains.findIndex(r=>r.id===id);if(i<0)return false;
   if(gone){state.remains.splice(i,1);state.collected=Math.min(MAX_COUNT,state.collected+1);if(carrying===id){carrying=null;progress=0;}}
   else state.remains[i].settled=true;
   return true;
  }
  // Corps le plus proche à portée du Commandant, présent et à pied dans la cité.
  function nearby(){
   const p=g.player;if(!active()||!live(p)||p.regionAbsent||g.frontier?.active?.()||!state.remains.length)return null;
   let best=null,bestD=R.reach*R.reach;
   for(const r of state.remains){const d=(r.x-p.x)**2+(r.y-p.y)**2;if(d<=bestD){bestD=d;best=r;}}
   return best;
  }
  // Corps levé par un porteur (src/corpse-chain217.js) ou par le Commandant : il quitte le sol et ne se relèvera pas.
  function lift(id){
   const i=state.remains.findIndex(r=>r.id===id);if(i<0)return false;
   state.remains.splice(i,1);state.carried=Math.min(MAX_COUNT,state.carried+1);if(carrying===id){carrying=null;progress=0;}return true;
  }
  function carry(id){
   if(!lift(id))return false;
   const taken=hand();
   g.notify?.(taken>0?'Dépouille emportée : un corps de plus à brûler ou à ensevelir.':'Dépouille emportée hors des murs.','normal');return true;
  }
  // Après les interactions ordinaires : n'occupe la touche que si rien d'autre n'est proposé.
  function interact(dt){
   if(g.interactionText||g.state!=='playing'||g.paused||g.gameOver||!(dt>0)||!Number.isFinite(dt)){carrying=null;progress=0;return;}
   const r=nearby();if(!r){carrying=null;progress=0;return;}
   if(carrying!==r.id){carrying=r.id;progress=0;}
   const held=Boolean(g.input?.keys?.has?.('KeyE'));
   if(held)progress+=dt;else progress=0;
   if(held&&progress>=R.carrySeconds-EPS){carrying=null;progress=0;carry(r.id);return;}
   g.interactionText=held?'Emporter la dépouille · '+Math.floor(progress)+' / '+R.carrySeconds+' s':'ACTION / E : emporter la dépouille ('+R.carrySeconds+' s) avant qu’elle ne se relève.';
  }
  function overview(){
   const percent=Math.round(R.chance*100)+' %',window=R.minSeconds+' à '+R.maxSeconds+' s';
   if(!active())return{summary:'Cette campagne a commencé avant cette règle : ses unités ne laissent pas de corps. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[
    {label:'Règle',value:'Sans objet : seule la dépouille du Commandant peut se relever.'},{label:'Dépouilles dans la cité',value:'Sans objet.'}]};
   const list=state.remains,oldest=list.reduce((m,r)=>Math.max(m,r.age),0);
   return{summary:list.length?plural(list.length,'dépouille attend','dépouilles attendent')+' dans la cité. Une partie des morts se relève : emportez-les ou gardez-les à vue.':'Aucune dépouille dans la cité. Toute unité qui meurt ici laisse un corps, et une partie des morts se relève.',rows:[
    {label:'Règle',value:'Une unité qui meurt dans la cité, quelle qu’en soit la cause, laisse une dépouille ; tuée à l’étage, elle est descendue au pied de l’accès. '+percent+' des corps se relèvent, '+window+' après la mort, là où ils reposent.'},
    {label:'Dépouilles dans la cité',value:list.length?list.map(r=>title(r.kind)+' '+place(r)+', depuis '+C.formatTime(r.age)+(r.settled?', veillé':'')).join(' · '):'Aucune.'},
    {label:'Échéance',value:list.length?'La plus ancienne a '+C.formatTime(oldest)+'. Passé '+R.maxSeconds+' s, un corps ne se relèvera plus : la cité le ramasse.':'Sans objet.'},
    {label:'Que faire',value:'Tenez-vous à côté et maintenez ACTION / E pendant '+R.carrySeconds+' s pour emporter le corps, affectez des porteurs, ou postez une arme à portée. Un corps relevé est un infecté ordinaire, déjà à l’intérieur.'},
    {label:'Destination',value:g.corpseChain217?.open?.()?'Un corps emporté ou ramassé rejoint les corps à brûler ou à ensevelir.':'Avant la filière des corps, un corps emporté est sorti des murs.'},
    {label:'Bilan',value:plural(state.laid,'mort laissé','morts laissés')+' · '+plural(state.risen,'relevé','relevés')+' · '+plural(state.carried,'emporté','emportés')+' · '+plural(state.collected,'ramassé froid','ramassés froids')}
   ]};
  }
  const damage=g.damageUnit;
  if(typeof damage==='function')g.damageUnit=function(unit,...args){
   const was=live(unit)&&!unit.guest217,down=was&&active()?foot(unit):null;
   const result=damage.call(this,unit,...args);
   if(was&&unit.dead)try{lay(down?{kind:unit.kind,regionAbsent:unit.regionAbsent,...down}:unit);}catch(error){/* un corps non posé ne bloque jamais le chemin de mort */}
   return result;
  };
  const economy=g.economyTick;
  if(typeof economy==='function')g.economyTick=function(dt,...rest){const result=economy.call(this,dt,...rest);tick(dt);return result;};
  const interaction=g.updateInteraction;
  if(typeof interaction==='function')g.updateInteraction=function(dt,...rest){const result=interaction.call(this,dt,...rest);interact(dt);return result;};
  // Sol : après le terrain, sous les bâtiments et les acteurs.
  const ground=g.drawGround;
  if(typeof ground==='function')g.drawGround=function(...args){
   const result=ground.apply(this,args);
   try{
    const ctx=args[0];
    if(ctx&&typeof ctx.save==='function'&&active()&&state.remains.length&&!g.frontier?.active?.()&&!g.player?.regionAbsent)
     for(const r of state.remains)if(typeof g.visible!=='function'||g.visible(r.x,r.y,32,args[1]))paint(ctx,r,seed());
   }catch(error){/* un affichage facultatif ne bloque jamais le jeu */}
   return result;
  };
  const forget=()=>{progress=0;carrying=null;noticed=-Infinity;};
  const api=Object.freeze({active,remains:()=>state.remains.map(r=>({...r})),count:()=>state.remains.length,nearby:()=>{const r=nearby();return r?{...r}:null;},
   fate:id=>fate(seed(),id),place,lay,settle,tick,lift,carry,interact,overview,actions:()=>[],snapshot:()=>validate(state)});g.unitRemains218=api;
  g.expansions.register({id:'unitRemains218',title:'Dépouilles',overview,actions:api.actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,hash,fate,paint,install});root.DeadwallUnitRemains218=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
