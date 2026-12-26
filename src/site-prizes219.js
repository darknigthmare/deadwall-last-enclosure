/* Trouvailles des lieux remarquables 219 (docs/GAME_BIBLE.md §7.13, « une chose que la cité ne fabrique pas encore ») :
   NOUVELLES campagnes seulement. Certains lieux remarquables (src/remarkable217.js) portent, en plus de leur lot, une
   trouvaille qui n'est pas une ressource. Elle est fixée par une fonction pure de la graine et de l'identifiant du lieu
   (aucun tirage, aucun lieu créé ni modifié), n'est connue qu'une fois le lieu repéré, et se prend sur place, à pied,
   une seule fois, quand le nid est vidé :
   - plan : une variante moins chère d'un bâtiment — chaque pose rend une part de son prix au stock ;
   - pièce de grand ouvrage : la prochaine tranche lancée coûte moins cher (une pièce par tranche) ;
   - recrue qualifiée : un spécialiste rejoint D-17 sans coût, dès qu'un logement est libre ;
   - machine : un bâtiment de production s'ouvre au catalogue sans attendre son âge.
   Un plan ou une machine que la cité possède déjà vaut une pièce. Ce module lit les lieux remarquables et n'écrit
   jamais dans leur registre. Une campagne commencée avant cette règle n'a aucune trouvaille. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),G=need('DeadwallFrontierGeometry','./frontier-geometry.js'),M=need('DeadwallRemarkable217','./remarkable217.js');
 const R=C.SitePrizes219Rules,KINDS=['plan','piece','recruit','machine'];
 // Réglages techniques, sans effet sur l'équilibrage : cadence du relevé, bornes de registre, fiches proposées.
 const CHECK_SECONDS=.5,MAX_SITES=512,OFFERS=6;
 const ID=M.ID,KEYS=['version','active','claimed','plans','machines','pieces','recruits'];
 // Places essayées autour du dépôt pour une recrue, en unités de monde : la première libre est prise, sans tirage.
 const ARRIVAL=[[0,1],[1,1],[-1,1],[1,0],[-1,0],[0,-1],[1,-1],[-1,-1]];
 function initial(){return{version:1,active:false,claimed:[],plans:[],machines:[],pieces:0,recruits:[]};}
 function fresh(){return{...initial(),active:true};}
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Trouvailles 219 invalides.');};
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||typeof raw.active!=='boolean'
   ||Object.keys(raw).length!==KEYS.length||Object.keys(raw).some(k=>!KEYS.includes(k)))bad();
  const sorted=(list,ok,max)=>{if(!Array.isArray(list)||list.length>max)bad();list.forEach((v,i)=>{if(typeof v!=='string'||!ok(v)||i&&!(list[i-1]<v))bad();});return list.slice();};
  const claimed=sorted(raw.claimed,v=>ID.test(v),MAX_SITES);
  const plans=sorted(raw.plans,v=>R.plan.buildings.includes(v),R.plan.buildings.length),machines=sorted(raw.machines,v=>R.machine.buildings.includes(v),R.machine.buildings.length);
  if(!Number.isInteger(raw.pieces)||raw.pieces<0||raw.pieces>R.piece.max)bad();
  if(!Array.isArray(raw.recruits)||raw.recruits.length>MAX_SITES||raw.recruits.some(k=>!R.recruit.kinds.includes(k)))bad();
  // Chaque plan, machine, pièce ou recrue vient d'une trouvaille prise.
  if(plans.length+machines.length+raw.pieces+raw.recruits.length>claimed.length)bad();
  if(!raw.active&&claimed.length)bad();
  return{version:1,active:raw.active,claimed,plans,machines,pieces:raw.pieces,recruits:raw.recruits.slice()};
 }
 // Trouvaille d'un lieu remarquable : fonction pure de la graine et de l'entrée du lieu ; nulle pour la plupart.
 function prizeOf(seed,e){
  if(!e||!Object.hasOwn(R.kinds,e.kind)||G.hash(seed,e.id,'prize219')%R.every!==0)return null;
  const pair=R.kinds[e.kind],kind=pair[G.hash(seed,e.id,'prizeKind219')%pair.length],pick=list=>list[G.hash(seed,e.id,'prizeItem219')%list.length];
  return Object.freeze({id:e.id,kind,detail:kind==='plan'?pick(R.plan.buildings):kind==='machine'?pick(R.machine.buildings):kind==='recruit'?pick(R.recruit.kinds):null});
 }
 const cache=new WeakMap();
 // Toutes les trouvailles d'un monde, dans l'ordre des lieux remarquables. Gelé, gardé par monde.
 function prizes(world){
  if(!world)return Object.freeze([]);
  // Monde sans bord : aucune liste entière, seulement les lieux remarquables déjà connus.
  if(M.isOpen(world))return M.known(world).map(e=>prizeOf(world.seed,e)).filter(Boolean);
  const known=cache.get(world);if(known)return known;
  const list=Object.freeze(M.select(world).map(e=>prizeOf(world.seed,e)).filter(Boolean));cache.set(world,list);return list;
 }
 // Prix d'une tranche avec une pièce : chaque ressource réduite de `discount`, arrondie au-dessus.
 function discounted(bag){return Object.freeze(Object.fromEntries(Object.entries(bag).map(([k,v])=>[k,Math.ceil(v*(1-R.piece.discount))])));}
 // Part du prix rendue par un plan : arrondie au-dessous, jamais plus que le prix.
 function refund(cost){return Object.fromEntries(Object.entries(cost||{}).map(([k,v])=>[k,Math.floor(v*R.plan.refund)]).filter(([,v])=>v>0));}
 const percent=share=>Math.round(share*100)+' %';
 function describe(kind,detail){
  if(kind==='plan')return'plan — '+C.BUILDINGS[detail].name+' : chaque pose rend '+percent(R.plan.refund)+' du prix';
  if(kind==='machine')return'machine — '+C.BUILDINGS[detail].name+' : au catalogue sans attendre l’âge « '+C.CITY_TIERS[C.BUILDINGS[detail].unlockTier].name+' »';
  if(kind==='recruit')return'recrue qualifiée — '+C.SURVIVORS[detail].name.toLowerCase()+' : rejoint D-17 sans coût dès qu’un logement est libre';
  return'pièce de grand ouvrage : la prochaine tranche lancée coûte '+percent(R.piece.discount)+' de moins';
 }
 function install(g,doc){
  if(g.sitePrizes219)return g.sitePrizes219;if(!g.expansions)throw Error('Installer les opérations avant les trouvailles.');
  let state=initial(),clock=-Infinity,told=null,seenWorld=null;
  const forget=()=>{clock=-Infinity;told=null;seenWorld=null;};
  const active=()=>state.active&&Boolean(g.frontier)&&g.remarkable217?.active?.()===true;
  const world=()=>g.frontier.world();
  const all=()=>active()?prizes(world()):Object.freeze([]);
  const insert=(list,v)=>{if(!list.includes(v)){list.push(v);list.sort();}};
  const tierOpen=id=>C.BUILDINGS[id].unlockTier<=(g.tier?.id??0);
  // Trouvaille réellement remise : un plan déjà connu, une machine déjà possédée ou déjà à l'âge de la cité vaut une pièce.
  function effective(p){
   const dup=p.kind==='plan'&&state.plans.includes(p.detail)||p.kind==='machine'&&(state.machines.includes(p.detail)||tierOpen(p.detail));
   return dup?{kind:'piece',detail:null,converted:true}:{kind:p.kind,detail:p.detail,converted:false};
  }
  function view(p,places){
   const v=places.get(p.id),e=effective(p),claimed=state.claimed.includes(p.id);
   return{id:p.id,name:v?.name||p.id,label:v?.label||'',kind:p.kind,detail:p.detail,text:describe(e.kind,e.detail)+(e.converted?' (la cité a déjà ce que le lieu offrait)':''),converted:e.converted,
    claimed,sighted:v?.sighted===true,nest:v?.state==='nest',x:v?.x,y:v?.y,distance:v?.distance??Infinity,bearing:v?.bearing||''};
  }
  function list(){
   if(!active())return[];
   const places=new Map(g.remarkable217.list().map(v=>[v.id,v]));
   return all().map(p=>view(p,places)).sort((a,b)=>a.distance-b.distance||(a.id<b.id?-1:1));
  }
  const prizeAt=id=>list().find(v=>v.id===id&&v.sighted)||null;
  function claimQuote(id){
   if(!active())return{ok:false,reason:'Cette campagne n’a pas de trouvailles.'};
   const p=all().find(p=>p.id===id);if(!p)return{ok:false,reason:'Ce lieu ne garde aucune trouvaille.'};
   if(state.claimed.includes(id))return{ok:false,reason:'La trouvaille a déjà été prise.'};
   const e=M.entry(world(),id),f=g.frontier.position();
   if(!f.active||Math.hypot(e.x-f.x,e.y-f.y)>e.radius+R.claimReach)return{ok:false,reason:'La trouvaille se prend sur place, à pied.'};
   if(f.car?.driving)return{ok:false,reason:'Descendez du véhicule.'};
   const v=g.remarkable217.list().find(v=>v.id===id);
   if(!v||v.state==='nest')return{ok:false,reason:'Le nid n’est pas vidé.'};
   const given=effective(p);
   if(given.kind==='piece'&&state.pieces>=R.piece.max)return{ok:false,reason:'Réserve de pièces pleine ('+R.piece.max+') : lancez d’abord une tranche de grand ouvrage.'};
   return{ok:true,kind:given.kind,detail:given.detail,converted:given.converted};
  }
  function claim(id){
   const q=claimQuote(id);if(!q.ok)return q;
   insert(state.claimed,id);
   if(q.kind==='plan')insert(state.plans,q.detail);
   else if(q.kind==='machine'){insert(state.machines,q.detail);g.lastBuildTier=null;}
   else if(q.kind==='recruit')state.recruits.push(q.detail);
   else state.pieces++;
   g.notify?.('Trouvaille emportée : '+describe(q.kind,q.detail)+'.','good');
   g.save?.(false);return{ok:true,kind:q.kind,detail:q.detail};
  }
  // Recrue en attente : elle se présente au dépôt quand un logement est libre. Aucun coût, aucun tirage.
  function enlist(){
   if(!state.recruits.length||typeof g.createProtectedSurvivor!=='function'||!(g.population<g.housing)||g.cityLaws219?.closed?.())return;
   const core=g.core?.();if(!core)return;
   const kind=state.recruits[0],reach=(Math.max(core.w||0,core.h||0)/2+1.5)*C.TILE;
   for(const[dx,dy]of ARRIVAL){
    let unit=null;try{unit=g.createProtectedSurvivor(kind,core.x+dx*reach,core.y+dy*reach);}catch{unit=null;}
    if(!unit)continue;
    if(g.workerOrder==='retreat')unit.state='flee';
    state.recruits.shift();g.cityLaws219?.arrive?.(unit);g.refreshMetrics?.(true);
    g.notify?.('Recrue qualifiée : '+C.SURVIVORS[kind].name.toLowerCase()+' à D-17, sans coût.','good');g.save?.(false);return;
   }
  }
  function tick(){
   if(!state.active||g.state!=='playing'||g.gameOver||!g.world)return;
   if(seenWorld!==g.world){forget();seenWorld=g.world;}
   enlist();
   if(!active()||!g.frontier.worldReady?.())return;
   // Annonce unique d'une trouvaille quand son lieu vient d'être repéré ; rien n'est annoncé à la reprise.
   const seen=list().filter(v=>v.sighted&&!v.claimed);
   if(told)for(const v of seen)if(!told.has(v.id))g.notify?.('Trouvaille repérée à '+v.name+' : '+v.text+'. Elle se prend sur place, nid vidé.');
   told=new Set(seen.map(v=>v.id));
  }
  // Décision de l'utilisateur : une machine avance un bâtiment de deux âges au plus ; plus loin, elle attend.
  const unlocked=id=>state.active&&state.machines.includes(id)&&(C.BUILDINGS[id]?.unlockTier??0)-(g.tier?.id??0)<=R.machine.ahead;
  const workCost=bag=>state.active&&state.pieces>0&&bag&&typeof bag==='object'?discounted(bag):bag;
  function usePiece(){
   if(!state.active||!(state.pieces>0))return false;
   state.pieces--;g.notify?.('Pièce de grand ouvrage posée : tranche payée '+percent(R.piece.discount)+' de moins. Reste '+state.pieces+' en réserve.');return true;
  }
  const can=()=>g.expansions.canAct?.()!==false;
  const names=(ids,table)=>ids.length?ids.map(id=>table[id].name).join(', '):'Aucun';
  function overview(){
   if(!state.active)return{summary:'Cette campagne a commencé avant cette règle : ses lieux remarquables ne gardent que leur lot de ressources. La règle ne s’active pas en cours de campagne.',
    rows:[{label:'Trouvailles',value:'Sans objet.'}]};
   const seen=g.frontier?.worldReady?.()?list().filter(v=>v.sighted):[];
   const rows=[
    {label:'Plans',value:names(state.plans,C.BUILDINGS)+'. Chaque pose d’un bâtiment dont la cité a le plan rend '+percent(R.plan.refund)+' de son prix au stock.'},
    {label:'Machines',value:names(state.machines,C.BUILDINGS)+'. Un bâtiment de production dont la cité a la machine se pose sans attendre son âge.'},
    {label:'Pièces de grand ouvrage',value:state.pieces+' en réserve sur '+R.piece.max+'. La prochaine tranche lancée coûte '+percent(R.piece.discount)+' de moins et consomme une pièce.'},
    {label:'Recrues en attente',value:state.recruits.length?state.recruits.map(k=>C.SURVIVORS[k].name).join(', ')+' — au dépôt dès qu’un logement est libre.':'Aucune.'},
    {label:'Trouvailles repérées',value:seen.length?seen.filter(v=>!v.claimed).length+' à prendre, '+seen.filter(v=>v.claimed).length+' emportées.':'Aucune. Une trouvaille n’est connue qu’une fois son lieu repéré, en sortie.'}];
   for(const v of seen.filter(v=>!v.claimed).slice(0,OFFERS))rows.push({label:v.name,value:v.text+' · '+(v.nest?'nid à vider d’abord':'à prendre sur place')+'.'});
   return{summary:'Un lieu remarquable sur '+R.every+' garde, en plus de son lot, une chose que la cité ne fabrique pas : un plan, une machine, une pièce de grand ouvrage ou une recrue qualifiée. Elle se prend sur place, une seule fois, quand le nid est vidé.',rows};
  }
  function actions(){
   if(!state.active||!g.frontier?.worldReady?.())return[];
   const ok=can(),out=[];
   for(const v of list()){
    if(v.claimed||!v.sighted)continue;
    const q=claimQuote(v.id);
    if(q.ok||!v.nest&&v.distance<=C.Remarkable217Rules.sight)out.push({id:'prize-'+v.id,label:'Prendre la trouvaille : '+v.name,description:v.text+'.',disabled:!ok||!q.ok,reason:q.reason||'Prise une seule fois.',run:()=>claim(v.id)});
    if(out.length>=OFFERS)break;
   }
   return out;
  }
  const update=g.update;
  if(typeof update==='function')g.update=function(dt,...rest){
   const result=update.call(this,dt,...rest),now=Number(g.elapsed)||0;
   if(now<clock||now-clock>=CHECK_SECONDS){clock=now;tick();}
   return result;
  };
  // Plan : la pose réussie d'un bâtiment dont la cité a le plan rend une part du prix qu'elle vient de payer.
  const place=g.placeOne;
  if(typeof place==='function')g.placeOne=function(type,...rest){
   const result=place.call(this,type,...rest);
   if(result===true&&state.active&&state.plans.includes(type)){
    const back=refund(g.world.definition(type).cost);
    for(const[key,n]of Object.entries(back))g.resources[key]+=n;
    if(Object.keys(back).length)g.notify?.('Plan : '+Object.entries(back).map(([k,n])=>n+' '+C.RESOURCE_META[k].label.toLowerCase()).join(', ')+' rendus au stock.');
   }
   return result;
  };
  // Présentation : seules les trouvailles de lieux déjà repérés, et encore à prendre, portent une étoile.
  const NAMES=Object.freeze({plan:'Plan',machine:'Machine',recruit:'Recrue',piece:'Pièce'}),STAR='#f0d27a',wanted=()=>g.frontier?.worldReady?.()?list().filter(v=>v.sighted&&!v.claimed):[];
  function drawAtlas(c,cam){
   if(!c||!cam?.screen)return;
   c.save();c.fillStyle=STAR;c.strokeStyle='rgba(12,24,18,.9)';c.lineWidth=1.5;
   for(const v of wanted()){
    const q=cam.screen(v.x,v.y);if(q.x<-30||q.y<-30||q.x>cam.width+30||q.y>cam.height+30)continue;
    // Décalée à droite : le pied du lieu garde la silhouette du lieu remarquable.
    const x=q.x+13,y=q.y-6;c.beginPath();for(let i=0;i<10;i++){const r=i%2?2.4:6,a=i*Math.PI/5-Math.PI/2;i?c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r):c.moveTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}c.closePath();c.fill();c.stroke();
    if(cam.scale>.05)M.tag(c,NAMES[v.converted?'piece':v.kind],x+24,y+4,STAR,cam.width);
   }
   c.restore();
  }
  const drawMinimap=()=>{if(g.state==='playing')M.plot(g,wanted().filter(v=>v.distance<=C.Remarkable217Rules.sight).map(v=>({x:v.x,y:v.y,color:STAR,shape:'star'})));};
  if(doc){
   const safe=fn=>{try{fn();}catch(error){/* un affichage facultatif ne bloque jamais le jeu */}},mini=g.renderMinimap,A=root.DeadwallAtlasRender;
   if(typeof mini==='function')g.renderMinimap=function(...args){const result=mini.apply(g,args);safe(drawMinimap);return result;};
   if(A&&typeof A.render==='function'&&!A.__sitePrizes219&&!Object.isFrozen(A)){
    const base=A.render;A.__sitePrizes219=true;
    A.render=function(c,game,v,cam,...rest){const result=base.call(this,c,game,v,cam,...rest);if(game?.sitePrizes219)safe(()=>game.sitePrizes219.drawAtlas(c,cam));return result;};
   }
  }
  const api=Object.freeze({active:()=>state.active,list,drawAtlas,drawMinimap,prizeAt,claimQuote,claim,unlocked,workCost,usePiece,pieces:()=>state.pieces,plans:()=>state.plans.slice(),machines:()=>state.machines.slice(),
   recruits:()=>state.recruits.slice(),tick,overview,actions,snapshot:()=>validate(state)});g.sitePrizes219=api;
  g.expansions.register({id:'sitePrizes219',title:'Trouvailles',overview,actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);forget();if(state.machines.length)g.lastBuildTier=null;},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({KINDS:Object.freeze([...KINDS]),initial,fresh,validate,prizeOf,prizes,discounted,refund,describe,install});root.DeadwallSitePrizes219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL,root.document);
})(globalThis);
