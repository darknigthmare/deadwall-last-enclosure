/* Abominations de région (docs/GAME_BIBLE.md §3.5), pour les NOUVELLES campagnes seulement.
   Aucune n'est créée : le premier infecté d'une horde sauvage déjà présente en région (src/world-evolution.js) en tient
   lieu, avec les points de vie d'un contact ordinaire. Le choix de la horde dépend de la graine, de la vague et de la
   liste des hordes, par hachage : aucun tirage, aucun flux de génération consommé, aucune horde ajoutée ni déplacée.
   - Jamais à moins de `minDistance` mètres de D-17 : une abomination de région se tient dans les cantons éloignés.
   - Meneuse : noyau d'une MIGRATION lointaine, désignée pour la prochaine vague menée (src/abominations217.js). Abattue en
     région avant le calme de cette vague, sa migration se disperse : la vague reste ordinaire, sans Meneuse au bord de
     la carte ni surcroît d'effectif. Sinon elle quitte la région et rassemble aux abords de D-17, comme avant.
   - Traîne-épave : dans un ATTROUPEMENT lointain, arrêté sur une route. Tant qu'elle vit, un véhicule léger qui roule
     vers elle à moins de `wreck.block` mètres est renversé (arrêt net, dégâts une fois) et un véhicule lourd ralenti.
     Abattue, son épave barre encore la route sur `wreck.wreck` mètres, jusqu'à ce que le Commandant la dégage à pied.
     On peut toujours s'en éloigner, la contourner hors de la route, ou l'attirer ailleurs : c'est elle qui barre.
   - En marche, la migration de la Meneuse agrège les hordes proches, hors de vue du Commandant : effectif total conservé, au plus
     une horde pleine. La vague qu'elle mène n'en grossit pas.
   - Une Traîne-épave proche d'un avant-poste non ravitaillé marche sur lui. Annoncée au départ, puis à l'arrivée, elle le ruine
     après `ruin.warn` secondes : il ne sert plus, sa garnison vit, il se relève au dépôt. Le ravitailler ou s'y tenir l'arrête.
   Une abomination de région ne prend aucun lieu : seule une migration le fait (src/outposts217.js).
   Une campagne commencée avant cette règle n'en a aucune. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),A=need('DeadwallAbominations217','./abominations217.js');
 const R=C.RegionAbominations219Rules,W=R.wreck,RUIN=R.ruin;
 const KEYS=['version','active','leader','wreck'],LEADER_KEYS=['wave','group','status'],WRECK_KEYS=['group','status','x','y','since','done','overturned'];
 const LEADER_STATUS=['roaming','slain','arrived'],WRECK_STATUS=['roaming','slain','cleared'];
 const GROUP=/^W\d{4,9}$/,POST=/^P\d{4}$/,MAX_WAVE=1e7,MAX_COORD=1e9,CHECK_SECONDS=.5,HOME=4096;
 const COMPASS=Object.freeze(['à l’est','au sud-est','au sud','au sud-ouest','à l’ouest','au nord-ouest','au nord','au nord-est']);
 function initial(){return{version:1,active:false,leader:null,wreck:null};}
 function fresh(){return{version:1,active:true,leader:null,wreck:null};}
 const strict=(raw,keys)=>raw&&typeof raw==='object'&&!Array.isArray(raw)&&Object.keys(raw).length===keys.length&&Object.keys(raw).every(k=>keys.includes(k));
 const wave=n=>Number.isInteger(n)&&n>=1&&n<=MAX_WAVE,coord=n=>Number.isFinite(n)&&Math.abs(n)<=MAX_COORD;
 function validate(raw){
  if(raw===undefined)return initial();
  const fail=()=>{throw Error('Abominations de région 219 invalides.');};
  if(!strict(raw,KEYS)||raw.version!==1||typeof raw.active!=='boolean')fail();
  let leader=null,wreck=null;
  if(raw.leader!==null){
   const l=raw.leader;
   if(!raw.active||!strict(l,LEADER_KEYS)||!wave(l.wave)||l.wave<C.Abominations217Rules.firstWave||typeof l.group!=='string'||!GROUP.test(l.group)||!LEADER_STATUS.includes(l.status))fail();
   leader={wave:l.wave,group:l.group,status:l.status};
  }
  if(raw.wreck!==null){
   const {raid,...w}=raw.wreck;
   // Clé facultative : l'avant-poste qu'elle vise, et les secondes qui lui restent une fois l'abomination devant lui.
   if(raid!==undefined&&(w.status!=='roaming'||!strict(raid,['post','left'])||typeof raid.post!=='string'||!POST.test(raid.post)||!Number.isFinite(raid.left)||raid.left<0||raid.left>RUIN.warn))fail();
   if(!raw.active||!strict(w,WRECK_KEYS)||typeof w.group!=='string'||!GROUP.test(w.group)||!WRECK_STATUS.includes(w.status)||!coord(w.x)||!coord(w.y)||!wave(w.since)||w.since<W.firstWave
    ||!Number.isInteger(w.done)||w.done<0||w.done>MAX_WAVE||typeof w.overturned!=='boolean'||(w.status==='cleared'?w.done<w.since:w.done!==0))fail();
   if(leader&&leader.group===w.group)fail();
   wreck={group:w.group,status:w.status,x:w.x,y:w.y,since:w.since,done:w.done,overturned:w.overturned,...(raid?{raid:{...raid}}:{})};
  }
  return{version:1,active:raw.active,leader,wreck};
 }
 const alive=h=>Math.max(0,(Number(h.count)||0)-(Number(h.lost)||0));
 // Le premier infecté de la horde : c'est lui qui tient lieu d'abomination. Tombé, elle est abattue.
 const fallen=h=>Array.isArray(h.fallen)&&h.fallen.includes(0);
 // Où elle se tient : son contact s'il est suivi de près, sinon le centre de la horde.
 function spot(h){const p=h.contacts&&h.contacts[0];return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?{x:p.x,y:p.y}:{x:h.x,y:h.y};}
 // Hordes admises : du bon comportement, debout, premier infecté vivant, à `minDistance` au moins de D-17. Triées par identifiant.
 function eligible(groups,home,kind,except){
  return groups.filter(h=>h&&typeof h.id==='string'&&GROUP.test(h.id)&&h.kind===kind&&h.id!==except&&alive(h)>0&&!fallen(h)
   &&Number.isFinite(h.x)&&Number.isFinite(h.y)&&Math.hypot(h.x-home.x,h.y-home.y)>=R.minDistance).sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
 }
 // Choix par hachage de la graine et d'un sel : fonction pure, sans tirage.
 function choose(groups,home,kind,seed,salt,except=null){
  const list=eligible(groups,home,kind,except);
  return list.length?list[A.hash(seed,salt)%list.length]:null;
 }
 function bearing(home,p){
  const dx=p.x-home.x,dy=p.y-home.y,metres=Math.hypot(dx,dy),turn=Math.round(Math.atan2(dy,dx)/(Math.PI/4));
  return{where:COMPASS[((turn%8)+8)%8],metres,text:(Math.round(metres/100)/10).toLocaleString('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1})+' km'};
 }
 // Effet de l'obstacle sur un véhicule qui roule : 1 hors du rayon ou en s'éloignant, 0 pour un véhicule léger,
 // `heavyFactor` pour un véhicule lourd. `dx`,`dy` : sens du mouvement demandé.
 function factor(wreck,x,y,dx,dy,vehicleHealth){
  if(!wreck||wreck.status==='cleared'||![x,y,dx,dy].every(Number.isFinite))return 1;
  const radius=wreck.status==='roaming'?W.block:W.wreck,ox=wreck.x-x,oy=wreck.y-y;
  if(Math.hypot(ox,oy)>radius||ox*dx+oy*dy<=0)return 1;
  return vehicleHealth<=W.lightHealth?0:W.heavyFactor;
 }
 function install(g,doc=root.document){
  if(g.regionAbominations219)return g.regionAbominations219;if(!g.expansions)throw Error('Installer les opérations avant les abominations de région 219.');
  let state=initial(),clock=-Infinity,heard=new Set(),drawn=[];
  const forget=()=>{clock=-Infinity;heard=new Set();drawn=[];way=null;};
  const playing=()=>g.state==='playing'&&!g.gameOver&&Boolean(g.world);
  const seed=()=>g.world?.seed??0;
  const say=(message,tone)=>g.notify?.(message,tone);
  const groups=()=>{try{return g.worldEvolution?.overview?.()?.groups||[];}catch(error){return[];}};
  const position=()=>{try{return g.frontier?.position?.()||null;}catch(error){return null;}};
  function home(){try{const h=g.frontier?.world?.()?.home;if(h&&Number.isFinite(h.x)&&Number.isFinite(h.y))return{x:h.x,y:h.y};}catch(error){/* région absente */}return{x:HOME,y:HOME};}
  const led=()=>Boolean(g.abominations217?.active?.());
  const vehicleHealth=()=>{try{return Number(g.worldEvolution?.vehicleProfile?.()?.health)||Infinity;}catch(error){return Infinity;}};
  // Relevé : abattue, arrivée, épave ; puis désignation d'une nouvelle abomination quand la place est libre.
  function sync(dt=0){
   if(!state.active||!playing()){drawn=[];return;}
   const list=groups(),at=home(),now=Math.floor(Number(g.wave)||1);
   let l=state.leader;
   if(l&&l.status==='roaming'){
    const h=list.find(o=>o.id===l.group);
    if(!h)state.leader=l=null;
    else if(fallen(h)||alive(h)<=0){l.status='slain';say('Meneuse abattue en région : sa migration se disperse. La vague '+l.wave+' ne sera pas menée.','good');}
    else if(now>=l.wave){l.status='arrived';say('La Meneuse a quitté la région : elle rassemble aux abords de D-17 pour la vague '+l.wave+'.','danger');}
   }
   if(l&&now>l.wave)state.leader=l=null;
   if(l?.status==='roaming')gather(list,list.find(o=>o.id===l.group));
   if(!l&&led()&&list.length){
    const next=A.nextLed(now+1,seed());
    const h=next===null?null:choose(list,at,'migrating',seed(),'meneuse:'+next,state.wreck?.group||null);
    if(h){
     state.leader={wave:next,group:h.id,status:'roaming'};const b=bearing(at,spot(h));
     say('Une Meneuse marche en région, '+b.where+' de D-17, à '+b.text+' : noyau d’une migration, elle mènera la vague '+next+'. L’abattre là-bas disperse sa migration : la vague restera ordinaire.','danger');
    }
   }
   let w=state.wreck;
   if(w&&w.status==='roaming'){
    const h=list.find(o=>o.id===w.group);
    if(!h)state.wreck=w=null;
    else if(fallen(h)||alive(h)<=0){w.status='slain';say('Traîne-épave abattue : son épave de tôle et de câbles barre encore la route. Dégagez-la à pied.','normal');}
    else{const p=spot(h);if(coord(p.x)&&coord(p.y)){w.x=p.x;w.y=p.y;}}
    if(w)raid(w,dt);
   }
   if(w&&w.status==='cleared'&&now>=w.done+W.every)state.wreck=w=null;
   if(!w&&now>=W.firstWave&&list.length){
    const h=choose(list,at,'resting',seed(),'epave:'+now,state.leader?.group||null);
    if(h){
     const p=spot(h);state.wreck={group:h.id,status:'roaming',x:p.x,y:p.y,since:now,done:0,overturned:false};const b=bearing(at,p);
     say('Une Traîne-épave barre une route en région, '+b.where+' de D-17, à '+b.text+', au milieu d’un attroupement. Elle renverse les véhicules légers : contournez-la, attirez-la hors de la route, ou abattez-la et dégagez l’épave.','danger');
    }
   }
   // Repères gardés pour le dessin : le peintre ne relit pas les hordes à chaque image.
   drawn=view();near();
  }
  // La Meneuse en marche : la horde la plus proche rejoint sa migration, sauf celle de la vague et celle de la Traîne-épave.
  function gather(list,h){
   const taken=[h.id,state.wreck?.group,g.tide219?.horde?.()?.group],far=o=>Math.hypot(o.x-h.x,o.y-h.y);
   const o=list.filter(o=>GROUP.test(o.id)&&!taken.includes(o.id)&&alive(o)>0&&far(o)<=R.gather).sort((a,b)=>far(a)-far(b)||(a.id<b.id?-1:1))[0];
   const n=o&&g.tide219?.active?.()&&g.worldEvolution.absorb?.(h.id,o.id)||0;
   if(n)say('La migration de la Meneuse grossit : une horde voisine la rejoint, '+(alive(h)+n)+' infectés en marche.','danger');
  }
  const exposed=()=>{try{return g.outposts217?.exposed?.()||[];}catch(error){return[];}};
  // La Traîne-épave et un avant-poste sans ravitaillement : annonce au départ, annonce à l'arrivée, puis le délai.
  function raid(w,dt){
   const apart=p=>Math.hypot(p.x-w.x,p.y-w.y),list=exposed();
   if(w.raid&&!list.some(p=>p.id===w.raid.post)){delete w.raid;say('La Traîne-épave s’arrête : l’avant-poste qu’elle visait n’est plus à sa merci.','good');}
   if(!w.raid){
    const p=list.filter(p=>apart(p)<=RUIN.range).sort((a,b)=>apart(a)-apart(b)||(a.id<b.id?-1:1))[0];
    if(p){w.raid={post:p.id,left:RUIN.warn};say('Une Traîne-épave marche sur l’avant-poste '+p.name+', sans ravitaillement, à '+Math.round(apart(p)/10)*10+' m. Ravitaillez la garnison, allez-y ou abattez-la : sinon elle le ruinera.','danger');}
    return;
   }
   const p=list.find(p=>p.id===w.raid.post);if(apart(p)>RUIN.reach)return;
   const f=position();if(f?.active&&Math.hypot(p.x-f.x,p.y-f.y)<=RUIN.guard)return;
   if(w.raid.left===RUIN.warn)say('La Traîne-épave est devant l’avant-poste '+p.name+' : il sera ruiné dans '+RUIN.warn+' s s’il n’est ni ravitaillé ni défendu.','danger');
   w.raid.left=Math.max(0,w.raid.left-dt);
   if(!w.raid.left){delete w.raid;g.outposts217.ruin(p.id);}
  }
  // Route de l'avant-poste visé à la Traîne-épave, cherchée une fois ; sans route, cap direct.
  let way=null;
  function wayTo(p,h){
   const key=p.id+h.id,Roads=root.DeadwallRoads219,Routing=root.DeadwallFrontierRouting,from={x:h.x,y:h.y};
   if(way?.key!==key){way={key,path:null};try{way.path=Routing.route(g.frontier.world(),{x:p.x,y:p.y},{drive:{a:from,b:from}}).path;}catch(error){/* aucune route */}}
   return way.path&&Roads?.upstream(h,[way.path],Infinity,25)||p;
  }
  // Demandé par le pas des hordes régionales : marche de la Traîne-épave vers l'avant-poste visé ; `null` sinon.
  function march(h){
   const w=state.active?state.wreck:null;if(!w?.raid||w.group!==h?.id)return null;
   const p=exposed().find(p=>p.id===w.raid.post);if(!p)return null;
   const to=wayTo(p,h);return{a:Math.atan2(to.y-h.y,to.x-h.x),speed:Math.hypot(p.x-w.x,p.y-w.y)<=RUIN.reach?0:RUIN.speed};
  }
  // En sortie : on l'entend de loin, et un véhicule léger qui lui roule dessus est renversé, une fois.
  function near(){
   const f=position();if(!f||!f.active)return;
   for(const m of drawn){
    const d=Math.hypot(m.x-f.x,m.y-f.y),key=m.kind+':'+m.group;
    if(m.alive&&d<=R.hear&&!heard.has(key)){heard.add(key);say('Vous entendez la '+m.name+' à '+Math.round(d/10)*10+' m : '+(m.kind==='leader'?'la migration se presse autour d’elle.':'tôle et câbles raclent la chaussée.'),'danger');}
   }
   const w=state.wreck;
   if(w&&w.status==='roaming'&&!w.overturned&&f.car?.driving&&Math.hypot(w.x-f.x,w.y-f.y)<=W.block&&vehicleHealth()<=W.lightHealth){
    w.overturned=true;
    try{const car=g.expeditions?.car?.();if(car&&car.health>1)car.health=Math.max(1,car.health-W.overturn);}catch(error){/* véhicule absent */}
    say('La Traîne-épave renverse votre véhicule : '+W.overturn+' de dégâts. Il ne passera pas tant qu’elle tient la route.','danger');
   }
  }
  // Demandé par le moteur de sortie à chaque pas en véhicule : lecture seule.
  function driveFactor(x,y,dx,dy){
   if(!state.active||!state.wreck)return 1;
   return factor(state.wreck,x,y,dx,dy,vehicleHealth());
  }
  // Demandé par les vagues menées au calme d'une vague menée : la Meneuse a-t-elle été abattue en région ?
  // Lecture seule : aussi appelée par l'affichage. Le relevé (`sync`) et ses effets n'ont lieu qu'au pas de simulation ;
  // une Meneuse tombée depuis le dernier relevé est lue directement sur sa horde.
  function dispersed(n){
   const l=state.leader;
   if(!state.active||!l||l.wave!==n)return false;
   if(l.status!=='roaming')return l.status==='slain';
   const h=groups().find(o=>o.id===l.group);
   return Boolean(h&&(fallen(h)||alive(h)<=0));
  }
  function clearQuote(){
   const w=state.wreck;
   if(!state.active||!w||w.status==='cleared')return{ok:false,reason:'Aucune épave à dégager.'};
   if(w.status==='roaming')return{ok:false,reason:'La Traîne-épave vit encore : abattez-la d’abord.'};
   const f=position();
   if(!f||!f.active)return{ok:false,reason:'Il faut être en sortie, sur place.'};
   if(f.car?.driving)return{ok:false,reason:'Descendez du véhicule : l’épave se dégage à pied.'};
   if(f.z!==0||Math.hypot(w.x-f.x,w.y-f.y)>W.reach)return{ok:false,reason:'Approchez à moins de '+W.reach+' m de l’épave.'};
   return{ok:true};
  }
  function clearWreck(){
   const q=clearQuote();if(!q.ok)return false;
   const w=state.wreck;w.status='cleared';w.done=Math.max(w.since,Math.min(MAX_WAVE,Math.floor(Number(g.wave)||1)));
   drawn=view();say('Épave dégagée : la route est rouverte.','good');g.save?.(false);return true;
  }
  // Vue pour la présentation : ce qui rôde encore, ou l'épave au sol.
  function view(){
   if(!state.active||!playing())return[];
   const out=[],list=groups(),l=state.leader,w=state.wreck;
   if(l&&l.status==='roaming'){const h=list.find(o=>o.id===l.group);if(h){const p=spot(h);out.push({kind:'leader',name:'Meneuse',mark:'MENEUSE',group:l.group,x:p.x,y:p.y,alive:true,wave:l.wave});}}
   if(w&&w.status!=='cleared')out.push({kind:'wreck',name:'Traîne-épave',mark:w.status==='roaming'?'TRAÎNE-ÉPAVE':'ÉPAVE',group:w.group,x:w.x,y:w.y,alive:w.status==='roaming',radius:w.status==='roaming'?W.block:W.wreck});
   return out;
  }
  function leaderLine(){
   const l=state.leader;if(!l)return led()?'Aucune en vue : aucune migration assez lointaine pour l’instant.':'Sans objet : cette campagne n’a pas de vague menée.';
   if(l.status==='slain')return'Abattue en région : la vague '+l.wave+' ne sera pas menée.';
   if(l.status==='arrived')return'Elle a quitté la région : elle rassemble aux abords de D-17 pour la vague '+l.wave+'.';
   const m=view().find(v=>v.kind==='leader'),b=m?bearing(home(),m):null;
   return'En marche '+(b?b.where+' de D-17, à '+b.text:'en région')+' : elle mènera la vague '+l.wave+'. L’abattre là-bas disperse sa migration.';
  }
  function wreckLine(){
   const w=state.wreck;if(!w)return(Number(g.wave)||1)<W.firstWave?'Aucune avant la vague '+W.firstWave+'.':'Aucune en vue.';
   const b=bearing(home(),w);
   if(w.status==='roaming')return'Elle barre une route '+b.where+' de D-17, à '+b.text+(w.overturned?' ; elle a déjà renversé votre véhicule':'')+'.'+(w.raid?' Elle marche sur l’avant-poste '+(exposed().find(p=>p.id===w.raid.post)?.name||'voisin')+(w.raid.left<RUIN.warn?' : ruiné dans '+Math.ceil(w.raid.left)+' s.':'.'):'');
   if(w.status==='slain')return'Abattue : son épave barre encore la route '+b.where+' de D-17, à '+b.text+'. À dégager à pied.';
   return'Épave dégagée à la vague '+w.done+'. Pas d’autre Traîne-épave avant la vague '+(w.done+W.every)+'.';
  }
  function overview(){
   if(!state.active)return{summary:'Cette campagne a commencé avant cette règle : aucune abomination ne rôde en région. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[
    {label:'Meneuse de région',value:'Sans objet.'},{label:'Traîne-épave de région',value:'Sans objet.'}]};
   const km=(R.minDistance/1000).toLocaleString('fr-FR');
   return{summary:'Deux abominations rôdent parfois en région, au milieu d’une horde sauvage, désignées à plus de '+km+' km de D-17. On les voit et on les entend de loin : on choisit de les affronter. Elles ont les points de vie d’un infecté ordinaire ; ce qui les entoure est le danger.',rows:[
    {label:'Meneuse de région',value:leaderLine()},
    {label:'Traîne-épave de région',value:wreckLine()},
    {label:'Règle de la Meneuse',value:'Elle marche au centre d’une migration lointaine et mène la prochaine vague menée. Abattue en région avant le calme de cette vague : la migration se disperse, la vague reste ordinaire, sans Meneuse au bord de la carte ni surcroît d’effectif. En route, les hordes à moins de '+(R.gather/1000).toLocaleString('fr-FR')+' km la rejoignent, jusqu’à '+C.WorldEvolution.RULES.maxGroup+' infectés.'},
    {label:'Règle de la Traîne-épave',value:'À partir de la vague '+W.firstWave+', une seule à la fois, dans un attroupement arrêté sur une route. À moins de '+W.block+' m, un véhicule léger qui roule vers elle est renversé (arrêt net, '+W.overturn+' de dégâts une fois) ; un véhicule lourd est ralenti. Abattue, son épave barre encore '+W.wreck+' m de route jusqu’à ce que vous la dégagiez à pied.'},
    {label:'Ce qu’elles ne font pas',value:'Elles ne prennent aucun lieu ni avant-poste : seule une migration le fait.'},
    {label:'Avant-postes',value:'Une Traîne-épave à moins de '+RUIN.range/1000+' km d’un avant-poste non ravitaillé marche sur lui et le ruine. Vous êtes prévenu à son départ, puis '+RUIN.warn+' s avant. Un avant-poste ruiné se relève au dépôt.'}]};
  }
  function actions(){
   const w=state.wreck;if(!state.active||!w||w.status!=='slain')return[];
   const q=clearQuote();
   return[{id:'clear-wreck',label:'Dégager l’épave de la Traîne-épave',description:'À pied, à moins de '+W.reach+' m de l’épave : tôle et câbles sont tirés hors de la chaussée, la route est rouverte.',disabled:!q.ok,reason:q.reason||'La route est rouverte aux véhicules.',run:clearWreck}];
  }
  const update=g.update;
  if(typeof update==='function')g.update=function(dt,...rest){
   const result=update.call(this,dt,...rest),now=Number(g.elapsed)||0,since=now-clock;
   if(since<0||since>=CHECK_SECONDS){clock=now;if(!g.paused&&!g.activeOverlay)try{sync(since>0&&Number.isFinite(since)?since:0);}catch(error){/* région absente */}}
   return result;
  };
  // Présentation en sortie : cercle sobre et nom sur place ; hors champ, un repère au bord de l'écran avec la distance.
  function drawRegion(){
   if(!state.active||g.state!=='playing'||!g.ctx||!g.frontier?.active?.())return;
   const marks=drawn;if(!marks.length)return;
   const f=g.frontier.position(),s=g.frontier.scale(),c=g.ctx,width=g.width,height=g.height;
   c.save();c.setTransform?.(g.dpr||1,0,0,g.dpr||1,0,0);c.font='11px sans-serif';c.textAlign='center';
   for(const m of marks){
    const x=width/2+(m.x-f.x)*s,y=height/2+(m.y-f.y)*s,d=Math.hypot(m.x-f.x,m.y-f.y);
    c.strokeStyle='rgba(214,201,160,.85)';c.fillStyle='rgba(214,201,160,.95)';c.lineWidth=1.5;
    if(x>=0&&y>=0&&x<=width&&y<=height){
     c.setLineDash?.([5,5]);c.beginPath();c.arc(x,y,Math.max(14,(m.radius||2)*s),0,Math.PI*2);c.stroke();c.setLineDash?.([]);
     c.fillText?.(m.mark,x,y-Math.max(14,(m.radius||2)*s)-6);
    }else{
     const a=Math.atan2(m.y-f.y,m.x-f.x),pad=120,k=Math.min((width/2-pad)/Math.abs(Math.cos(a)||1e-6),(height/2-pad)/Math.abs(Math.sin(a)||1e-6));
     const ex=width/2+Math.cos(a)*k,ey=height/2+Math.sin(a)*k;
     c.beginPath();c.moveTo(ex+Math.cos(a)*9,ey+Math.sin(a)*9);c.lineTo(ex+Math.cos(a+2.5)*7,ey+Math.sin(a+2.5)*7);c.lineTo(ex+Math.cos(a-2.5)*7,ey+Math.sin(a-2.5)*7);c.closePath();c.fill();
     c.fillText?.(m.mark+' '+(d>=1000?(Math.round(d/100)/10).toLocaleString('fr-FR')+' km':Math.round(d/10)*10+' m'),Math.max(60,Math.min(width-60,ex-Math.cos(a)*30)),Math.max(16,Math.min(height-8,ey-Math.sin(a)*18)));
    }
   }
   c.restore();
  }
  if(doc||root.document){
   const render=g.render;
   if(typeof render==='function')g.render=function(...args){const result=render.apply(g,args);try{drawRegion();}catch(error){/* un affichage facultatif ne bloque jamais le jeu */}return result;};
  }
  const api=Object.freeze({active:()=>state.active,sync,dispersed,march,driveFactor,view,clearQuote,clearWreck,overview,actions,
   leader:()=>state.leader?Object.freeze({...state.leader}):null,wreck:()=>state.wreck?Object.freeze({...state.wreck}):null,snapshot:()=>validate(state)});g.regionAbominations219=api;
  g.expansions.register({id:'regionAbominations219',title:'Abominations de région',overview,actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,eligible,choose,bearing,factor,spot,fallen,install});root.DeadwallRegionAbominations219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL,root.document);
})(globalThis);
