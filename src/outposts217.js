/* Avant-postes et routes gardées (docs/GAME_BIBLE.md §7.14), troisième tranche, NOUVELLES campagnes seulement.
   - Avant-poste : décidé au dépôt de D-17, sur un lieu régional déjà vu, vidé de ses occupants et relié par la route.
     Des fusiliers quittent la cité et un coût est pris au stock. Aucun plafond par âge : la limite est celle des
     hommes et du stock (seul un plafond technique borne le registre). Fait sauvegardé.
   - Entretien : à chaque intervalle de vagues, en phase calme, la garnison est ravitaillée au dépôt. Non
     ravitaillée, elle ne garde plus sa route et n'envoie pas de convoi jusqu'au prochain ravitaillement payé.
   - Route gardée : l'itinéraire routier existant (frontier-routing) entre D-17 et l'avant-poste, tant qu'il tient.
     Elle garde le côté de D-17 où se trouve l'avant-poste (axe dominant), pas le tracé exact : l'itinéraire reste
     indicatif. Effets sur des systèmes existants : un fourgon qui rentre de ce côté n'est pas barré par les Rouleurs ;
     le budget de retour du Commandant (return-routes) par l'accès de ce côté ne compte plus de marge de détour.
   - Convoi : à chaque intervalle de vagues, en phase calme, un lot borné du butin RÉEL du lieu arrive au dépôt contre
     du carburant. Il est prélevé dans le registre régional par `g.frontier.takeFromSite` : mêmes contenants et mêmes
     gardes que la fouille à la main. Ce que le Commandant a pris n'est plus au convoi, et inversement.
     Le convoi est une ligne du registre : aucun acteur simulé.
   - Rangs (troisième tranche) : Relais → Poste → Avant-poste, chacun par un chantier décidé sur place, en sortie, payé au
     dépôt et mené par la garnison pendant une durée de jeu (suspendu tant qu'elle n'est pas ravitaillée). Chaque rang
     agrandit le convoi, étend la portée radio autour du lieu, rend la garnison plus solide et rend le lieu plus bruyant.
   - Signature : pendant une sortie, chaque avant-poste fait du bruit par l'écoute existante des hordes régionales
     (`g.worldEvolution.hear`) : les migrations et meutes proches s'orientent vers lui. Aucune règle de mouvement nouvelle.
   - Chute : une migration vivante qui passe à portée d'un avant-poste, hors de vue du Commandant, le fait tomber si son
     effectif dépasse ce que tient la garnison (fusiliers × rang, moitié si elle n'est pas ravitaillée). Règle lue sur des
     nombres, sans tirage. Tombé : la garnison est tuée (pertes d'équipiers ordinaires), la route n'est plus gardée et le
     lieu se réinfeste — un lieu remarquable par son propre repeuplement (remarkable217, qui ne repeuple pas un lieu
     tenu), un lieu ordinaire par de nouveaux occupants du registre régional, à la suite des siens (frontier, frontier-state).
     Annoncé, et relayé par la radio de cité (city-radio217) quand le Commandant est à portée.
   - Ruine (K30) : une Traîne-épave de région ruine un avant-poste non ravitaillé (src/region-abominations219.js décide et annonce).
     Il ne garde plus rien, n'envoie ni ne relaie rien et retombe au rang Relais ; sa garnison vit. Il se relève au dépôt.
   - Travaux de terrain (K37) : fossé puis talus autour du lieu. Ils ajoutent à ce que tient la garnison ; une migration tenue
     éboule le fossé, que la garnison recreuse. Même règle de chute, un nombre plus grand.
   - Corvée d'eau (K37) : près d'une eau douce, le fourgon peut porter de l'eau aux citernes à la place du butin.
   - État v3. Un état v2 est converti (rang Relais, aucun chantier, aucune chute) ; un état v1 passe par la conversion v2 :
     l'avant-poste garde son lieu et repart sur le butin réel restant.
   - Radio : hors de portée de D-17 et de tout avant-poste, la radio de cité se tait (crochet lu par city-radio217).
   Aucun hasard, aucun flux de génération tiré, monde inchangé. Une campagne commencée avant cette règle n'a rien de
   tout cela. Reste à faire : états de route, « une bonne route sert aussi l'ennemi », vagues menées et factions
   contre un avant-poste. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),Routing=need('DeadwallFrontierRouting','./frontier-routing.js'),G=need('DeadwallFrontierGeometry','./frontier-geometry.js');
 const R=C.Outposts217Rules,CONVOY=R.convoy,LAND=R.terrain,UPKEEP=R.upkeep,RANKS=R.ranks,TOP=RANKS.length-1,FALL=R.fall;
 const ID={test:id=>C.PlaceId219.is(id)},GROUP=/^W\d{4}$/,KEYS=['version','active','posts','fallen','reinfested'],KEYS_V2=['version','active','posts'];
 const POST_V2=['id','garrison','founded','convoy','hauled','note','sent'],POST=[...POST_V2,'rank','work'],WORK=['rank','left'],FALLEN=['id','wave','by','rank'];
 const NOTES=['held','delivered','nofuel','full','empty','unfed','cut','ruined','water'],LANDKEYS=['ditch','bank','fill','by'],MAX_WAVE=1e6,MAX_POSTS=R.limits.posts,MAX_HAULED=R.limits.hauled,OFFERS=6;
 // Réglages techniques, sans effet sur l'équilibrage : cadence du relevé des hordes, borne des lieux réinfestés.
 const CHECK_SECONDS=.25,MAX_SITES=4096,MAX_BY=16;
 // Travaux : `ditch` et `bank` sont les secondes qui restent (0 : fait ; `bank` null : pas commandé), `fill` l'éboulement, `by` les
 // migrations tenues qui passent en ce moment : elles l'éboulent en partant.
 function validLand(t){
  if(!exact(t,LANDKEYS)||![[t.ditch,LAND.ditch.seconds],[t.fill,LAND.capacity]].every(([v,max])=>typeof v==='number'&&v>=0&&v<=max)||t.bank!==null&&!(typeof t.bank==='number'&&t.bank>=0&&t.bank<=LAND.bank.seconds)
   ||t.ditch>0&&(t.bank!==null||t.fill>0)||!Array.isArray(t.by)||t.by.length>MAX_BY||new Set(t.by).size!==t.by.length||t.by.some(id=>typeof id!=='string'||!GROUP.test(id)))return null;
  return{ditch:t.ditch,bank:t.bank,fill:t.fill,by:[...t.by]};
 }
 // Bornes de l'état v1, gardées pour valider puis convertir une sauvegarde de la première tranche.
 const V1=Object.freeze({notes:Object.freeze(['held','delivered','nofuel','full','empty']),posts:3,hold:160,lot:16});
 const SIDE=Object.freeze({east:'est',west:'ouest',north:'nord',south:'sud'});
 function initial(){return{version:3,active:false,posts:[],fallen:[],reinfested:{}};}
 function fresh(){return{...initial(),active:true};}
 const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 const exact=(o,keys)=>Boolean(o)&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(o,k));
 const plain=o=>Boolean(o)&&typeof o==='object'&&!Array.isArray(o);
 function validate(raw,full){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Avant-postes 217 invalides.');};
  if(!plain(raw)||![1,2,3].includes(raw.version)||!exact(raw,raw.version===3?KEYS:KEYS_V2)||typeof raw.active!=='boolean'||!Array.isArray(raw.posts))bad();
  const v=raw.version,old=v===1,notes=old?V1.notes:NOTES,each=old?V1.hold:MAX_HAULED;
  if(raw.posts.length>(old?V1.posts:MAX_POSTS)||!raw.active&&raw.posts.length)bad();
  const seen=full?.frontier?.seen,ledger=full?.frontier?.enemies,taken=full?.frontier?.taken;
  const posts=raw.posts.map((row,i)=>{
   // `terrain` et `water` n'existent que si le joueur les a commandés : un état d'avant K37 reste valide.
   if(!plain(row))bad();
   const {terrain,water,...p}=v===3?row:{...row},extra={};
   if(Object.hasOwn(row,'terrain')){if(v!==3||!(extra.terrain=validLand(terrain)))bad();}
   if(Object.hasOwn(row,'water')){if(v!==3||water!==true)bad();extra.water=true;}
   if(!exact(p,v===3?POST:POST_V2))bad();
   // v3 : rang et chantier en cours ; un état v1 ou v2 n'en a pas et repart au rang Relais.
   let rank=0,work=null;
   if(v===3){
    if(!int(p.rank,0,TOP))bad();rank=p.rank;
    if(p.work!==null){const x=p.work;if(!exact(x,WORK)||x.rank!==rank+1||!int(x.rank,1,TOP)||typeof x.left!=='number'||!Number.isFinite(x.left)||!(x.left>0)||x.left>RANKS[x.rank].seconds)bad();work={rank:x.rank,left:x.left};}
   }
   const lotMax=old?V1.lot:RANKS[rank].lot;
   if(typeof p.id!=='string'||!ID.test(p.id)||i&&!(raw.posts[i-1].id<p.id)||p.garrison!==R.garrison||!int(p.founded,0,MAX_WAVE)||!int(p.convoy,p.founded,MAX_WAVE)
    ||!notes.includes(p.note)||typeof p.sent!=='number'||!Number.isFinite(p.sent)||p.sent<0||p.sent>lotMax||!exact(p.hauled,C.RESOURCE_KEYS))bad();
   const hauled=C.makeBag();
   for(const k of C.RESOURCE_KEYS){const n=p.hauled[k];if(typeof n!=='number'||!Number.isFinite(n)||n<0||n>each)bad();hauled[k]=n;}
   if(old&&C.bagTotal(hauled)>V1.hold+1e-6)bad();
   // Un avant-poste se tient sur un lieu vu, dont au moins un occupant est tombé dans le registre de la même sauvegarde.
   if(Array.isArray(seen)&&!seen.includes(p.id))bad();
   if(ledger&&!Object.keys(ledger).some(id=>ledger[id]===0&&id.startsWith(p.id+':e')))bad();
   // v1 → v3 : le lieu, la garnison et les vagues sont gardés ; le compte de l'ancien fonds dérivé est abandonné.
   if(old)return{id:p.id,garrison:p.garrison,founded:p.founded,convoy:p.convoy,hauled:C.makeBag(),note:'held',sent:0,rank:0,work:null};
   // v2 et v3 : tout ce qu'un convoi a rapporté a été écrit dans les prélèvements du lieu, dans la même sauvegarde.
   if(taken&&typeof taken==='object'){let sum=0;for(const id of Object.keys(taken))if(id.startsWith(p.id+':')&&Number.isFinite(taken[id]))sum+=taken[id];if(C.bagTotal(hauled)>sum+1e-6)bad();}
   return{id:p.id,garrison:p.garrison,founded:p.founded,convoy:p.convoy,hauled,note:p.note,sent:p.sent,rank,work,...extra};
  });
  // Chutes (journal borné, dans l'ordre des vagues) et occupants ramenés dans des lieux ordinaires : v3 seulement.
  const fallen=[],reinfested={};
  if(v===3){
   if(!Array.isArray(raw.fallen)||raw.fallen.length>R.limits.fallen)bad();
   raw.fallen.forEach((f,i)=>{if(!exact(f,FALLEN)||typeof f.id!=='string'||!ID.test(f.id)||typeof f.by!=='string'||!GROUP.test(f.by)||!int(f.wave,0,MAX_WAVE)||!int(f.rank,0,TOP)||i&&raw.fallen[i-1].wave>f.wave)bad();fallen.push({id:f.id,wave:f.wave,by:f.by,rank:f.rank});});
   if(!plain(raw.reinfested)||Object.keys(raw.reinfested).length>MAX_SITES)bad();
   for(const id of Object.keys(raw.reinfested).sort()){const n=raw.reinfested[id];if(!ID.test(id)||!int(n,1,R.limits.reinfest)||Array.isArray(seen)&&!seen.includes(id))bad();reinfested[id]=n;}
   if(!raw.active&&(fallen.length||Object.keys(reinfested).length))bad();
  }
  return{version:3,active:raw.active,posts,fallen,reinfested};
 }
 // Occupants ramenés dans un lieu ordinaire, lus dans un état brut (sauvegarde) : entier borné, sinon zéro. Lu par frontier-state.
 function reinfested(raw,id){
  const box=raw&&raw.active===true&&raw.version===3&&plain(raw.reinfested)?raw.reinfested:null;
  const n=box&&Object.prototype.hasOwnProperty.call(box,id)?box[id]:0;
  return int(n,1,R.limits.reinfest)?n:0;
 }
 // Effectif qu'une migration donnée installe dans un lieu donné : fonction pure (hachage), jamais un tirage.
 const reinfestCount=(seed,site,group)=>FALL.reinfest.min+G.hash(seed,site,group,'outpost217')%(FALL.reinfest.max-FALL.reinfest.min+1);
 // Ce que tient une garnison : fusiliers × perRifle × solidité du rang, moitié (unfed) si elle n'est pas ravitaillée.
 const holds=(garrison,rank,fed,land)=>Math.round(garrison*FALL.perRifle*RANKS[rank].hold*(1+landBonus(land))*(fed?1:FALL.unfed));
 // Part ajoutée par les travaux : le fossé achevé à proportion de ce qui n'est pas éboulé, puis le talus achevé.
 const landBonus=t=>!t||t.ditch>0?0:LAND.ditch.hold*(1-t.fill/LAND.capacity)+(t.bank===0?LAND.bank.hold:0);
 // Ouverture : âge minimal seulement (indice de C.CITY_TIERS). Au-delà, aucun plafond par âge.
 const open=age=>Number.isInteger(age)&&age>=R.startAge;
 // Côté de D-17 par lequel une direction sort : axe dominant, est et sud positifs comme à l'écran.
 const sideOf=(dx,dy)=>Math.abs(dx)>=Math.abs(dy)?(dx>=0?'east':'west'):(dy>=0?'south':'north');
 // Lot d'un convoi : au plus `cap` unités (celles du rang) de ce qui reste, dans l'ordre des ressources, sans dépasser la place du dépôt.
 function lot(left,room,cap=CONVOY.lot){
  const bag=C.makeBag();let free=cap,total=0;
  for(const k of C.RESOURCE_KEYS){const n=Math.max(0,Math.min(free,left[k]||0,room(k)));bag[k]=n;free-=n;total+=n;}
  return{bag,total};
 }
 const title=p=>String(p?.name||'').split(' · ')[0].split(' — ')[0];
 const metres=d=>d>=1000?(d/1000).toFixed(1).replace('.',',')+' km':Math.round(d)+' m';
 const amount=n=>(Math.round(n*10)/10).toLocaleString('fr-FR');
 const scale=(bag,n)=>{const out=C.makeBag();for(const k of Object.keys(bag))out[k]=bag[k]*n;return out;};
 const bagText=bag=>C.RESOURCE_KEYS.filter(k=>bag[k]>0).map(k=>amount(bag[k])+' '+C.RESOURCE_META[k].label.toLowerCase()).join(', ');
 const live=u=>u&&!u.dead&&u.health>0;
 // « de » élidé devant une voyelle ou un h muet : « avant-poste d’Entrepôt… ».
 const of=name=>(/^[aeiouyhàâéèêëîïôöûü]/i.test(name)?'d’':'de ')+name;
 const seconds=s=>s>=60?Math.floor(s/60)+' min'+(Math.round(s%60)?' '+Math.round(s%60)+' s':''):Math.ceil(s)+' s';
 // Fossé et talus d'un avant-poste (mètres). `t` : tracés extérieur et intérieur, parts creusée, éboulée et levée (0 à 1 ; `bank`
 // null sans talus). Dessin seul, partagé par la région de l'hôte et l'image du chef de sortie (src/coop-sortie218.js).
 function paintWorks(c,{outer,inner,cut,fallen,bank}){
  trace(c,outer,0,cut*(1-fallen),[[3.6,'rgba(96,78,50,.75)',-.1],[2.5,'#46371f',-.1],[1.8,'#2b2118',.05],[.9,'#1a140e',.25]]);
  trace(c,outer,cut*(1-fallen),cut,[[3.4,'rgba(96,78,50,.75)',0],[2,'#5b482b',.1]]);
  if(bank!==null)trace(c,inner,0,bank,[[2.6,'rgba(58,45,28,.7)',.4],[2,'#6d5838',0],[1.2,'#806a47',-.2],[.5,'#947e59',-.45]]);
 }
 function trace(c,runs,from,to,layers){
  const total=runs.reduce((n,r)=>n+r.length,0);let at=0;c.lineJoin=c.lineCap='round';
  for(const run of runs){
   const part=run.filter((_,i)=>at+i>=from*total&&at+i<to*total);at+=run.length;if(part.length<2)continue;
   layers.forEach(([width,color,dy],n)=>{c.strokeStyle=color;c.lineWidth=width;c.beginPath();part.forEach((q,i)=>{const x=q.x+q.r[n%4]*.7,y=q.y+dy+q.r[(n+1)%4]*.7;if(i)c.lineTo(x,y);else c.moveTo(x,y);});c.stroke();});
   // Mottes le long des bords.
   const wide=layers[0][0];part.forEach((q,i)=>{for(let n=0;n<2;n++){c.fillStyle=(i+n)%3?'#5f4c30':'#8a734b';c.beginPath();c.ellipse(q.x+q.r[n]*wide*1.25,q.y+q.r[n+2]*wide*1.25,.2+Math.abs(q.r[n])*.45,.14+Math.abs(q.r[n+1])*.3,q.r[n+1]*3,0,Math.PI*2);c.fill();}});
  }
 }
 function install(g,doc){
  if(g.outposts217)return g.outposts217;if(!g.expansions)throw Error('Installer les opérations avant les avant-postes 217.');
  let state=initial(),memo=new WeakMap(),clock=0,loud=[];
  // En mémoire seulement : migrations qui ont passé un avant-poste qui a tenu (annoncées une fois), vague de l'annonce.
  let passed=new Map();
  const forget=()=>{memo=new WeakMap();clock=0;loud=[];passed=new Map();};
  const active=()=>state.active&&Boolean(g.frontier);
  const world=()=>g.frontier.world(),age=()=>g.tier?.id||0,wave=()=>int(g.wave,0,MAX_WAVE)?g.wave:0;
  // Par monde : lieux par identifiant et itinéraires déjà calculés. Rien n'est écrit dans le monde.
  // Monde sans bord O4 : index par identifiant lu par l'accesseur du monde (dernier doublon, comme une Map) ; repli identique.
  function book(){const w=world();let b=memo.get(w);if(!b){b={by:typeof w.siteIndex==='function'?w.siteIndex():new Map(w.pois.map(p=>[p.id,p])),routes:new Map()};memo.set(w,b);}return b;}
  const site=id=>book().by.get(id)||null;
  function routeOf(id){
   const b=book();if(b.routes.has(id))return b.routes.get(id);
   const w=world(),p=site(id);let r=null;
   try{if(p&&w.home){const found=Routing.route(w,{x:w.home.x,y:w.home.y},p);if(found)r={metres:found.metres,path:found.path.map(q=>({x:q.x,y:q.y})),side:sideOf(p.x-w.home.x,p.y-w.home.y)};}}catch(error){r=null;}
   b.routes.set(id,r);return r;
  }
  const post=id=>state.posts.find(p=>p.id===id)||null;
  const fed=p=>p.note!=='unfed'&&p.note!=='ruined';
  const defence=p=>holds(p.garrison,p.rank,fed(p),p.terrain);
  // Butin réel du lieu, lu chez son propriétaire : `free` est prenable, `locked` attend une clé, un scellé ou un arrêt de groupe.
  const NO_STOCK=()=>({free:C.makeBag(),locked:C.makeBag()});
  const stockOf=id=>{try{return g.frontier.siteStock?.(id)||NO_STOCK();}catch(error){return NO_STOCK();}};
  const leftOf=p=>stockOf(p.id).free;
  const stockText=s=>(C.bagTotal(s.free)>1e-9?bagText(s.free):'rien à prendre')+(C.bagTotal(s.locked)>1e-9?' (sous clé : '+bagText(s.locked)+')':'');
  const marked=id=>{try{return g.remarkable217?.active?.()?g.remarkable217.list().find(v=>v.id===id)||null:null;}catch(error){return null;}};
  // Occupants ramenés dans un lieu ordinaire après une chute : à la suite des siens dans le registre régional.
  const extraOf=id=>state.active&&Object.prototype.hasOwnProperty.call(state.reinfested,id)?state.reinfested[id]:0;
  // Vidé : nid d'un lieu remarquable s'il en est un, sinon tous les occupants d'un lieu infesté, ramenés compris.
  function emptied(p){
   const mark=marked(p.id);
   if(mark)return mark.state!=='nest';
   if(p.occupation!=='infected')return false;
   const n=world().threatCount(p);if(!(n>0))return false;
   for(let i=0,all=n+(g.remarkable217?.nestExtra?.(world(),p)||0)+extraOf(p.id);i<all;i++)if(g.frontier.enemyHealth(p.id+':e'+i)!==0)return false;
   return true;
  }
  const soldiers=()=>{const core=g.core?.();return g.units.filter(u=>live(u)&&u.kind==='soldier'&&!u.regionAbsent).sort((a,b)=>(core?Math.hypot(a.x-core.x,a.y-core.y)-Math.hypot(b.x-core.x,b.y-core.y):0)||a.id-b.id);};
  function atDepot(){
   const core=g.core?.(),f=g.frontier?.position?.();
   return Boolean(g.expansions.canAct()&&!g.expansions.busy('outposts217')&&!(g.player.reload>0)&&!g.selectedBuild&&!g.fieldcraft?.context?.().mounted&&!f?.active&&!g.expeditions?.driving?.()&&core&&g.workerCanWorkAt(g.player,core,R.reach));
  }
  // Sur place : en sortie, au sol, à `works.reach` mètres du lieu (au-delà de son emprise).
  const reachOf=s=>R.works.reach+Math.max(Number(s?.w)||0,Number(s?.h)||0)/2;
  function onSite(id){
   const f=g.frontier?.position?.(),s=site(id);
   return Boolean(g.expansions.canAct()&&!g.expansions.busy('outposts217')&&f?.active&&f.z===0&&s&&Math.hypot(s.x-f.x,s.y-f.y)<=reachOf(s));
  }
  const DEPOT='Décidez-le au dépôt de D-17, à pied et les mains libres.',NONE='Cette campagne ne connaît pas les avant-postes.';
  function foundQuote(id){
   if(!active())return{ok:false,reason:NONE};
   if(!open(age()))return{ok:false,reason:'Il faut une cité d’âge « '+C.CITY_TIERS[R.startAge].name+' » pour tenir un avant-poste.'};
   const p=typeof id==='string'&&ID.test(id)?site(id):null;
   if(!p||!g.frontier.discoveries().includes(id))return{ok:false,reason:'Ce lieu n’a pas été visité.'};
   if(post(id))return{ok:false,reason:'Un avant-poste tient déjà ce lieu.'};
   if(state.posts.length>=MAX_POSTS)return{ok:false,reason:'Le registre des avant-postes est plein ('+MAX_POSTS+').'};
   if(p.occupation==='allied')return{ok:false,reason:'Ce lieu est tenu par un relais allié.'};
   if(!emptied(p))return{ok:false,reason:'Le lieu doit d’abord être vidé de ses occupants.'};
   const route=routeOf(id);if(!route)return{ok:false,reason:'Aucune route ne relie ce lieu à D-17.'};
   if(!atDepot())return{ok:false,reason:DEPOT};
   if(soldiers().length<R.garrison)return{ok:false,reason:'Il faut '+R.garrison+' fusiliers présents dans la cité pour la garnison.'};
   if(!C.canAfford(g.resources,R.cost))return{ok:false,reason:'Stock insuffisant : '+bagText(R.cost)+' requis.'};
   return{ok:true,route};
  }
  function found(id){
   const q=foundQuote(id);if(!q.ok)return q;
   const leaving=new Set(soldiers().slice(0,R.garrison));
   C.spend(g.resources,R.cost);g.units=g.units.filter(u=>!leaving.has(u));g.refreshMetrics?.(true);
   state.posts.push({id,garrison:R.garrison,founded:wave(),convoy:wave(),hauled:C.makeBag(),note:'held',sent:0,rank:0,work:null});state.posts.sort((a,b)=>a.id<b.id?-1:1);
   g.notify?.('Avant-poste établi : '+title(site(id))+'. '+R.garrison+' fusiliers quittent la cité ; la route qui y mène ('+metres(q.route.metres)+') est désormais gardée, côté '+SIDE[q.route.side]+' de D-17.','good');
   g.audio?.ui?.();g.save?.(false);return{ok:true};
  }
  // Places libres autour du dépôt pour les hommes qui rentrent : positions fixes, aucune n'est tirée.
  function spots(n){
   const core=g.core?.(),out=[];if(!core||typeof g.friendlyPositionClear!=='function')return out;
   const radius=C.SURVIVORS.soldier.radius;
   for(const r of [70,100,130,160])for(let i=0;i<12&&out.length<n;i++){
    const a=i*Math.PI/6,x=core.x+Math.cos(a)*r,y=core.y+Math.sin(a)*r;
    if(g.friendlyPositionClear({radius},x,y)&&!out.some(q=>Math.hypot(q.x-x,q.y-y)<radius*2+2))out.push({x,y});
   }
   return out;
  }
  const NO_ROOM='Aucune place libre près du dépôt pour les hommes qui rentrent.';
  function abandonQuote(id){
   if(!active())return{ok:false,reason:NONE};
   const p=post(id);if(!p)return{ok:false,reason:'Aucun avant-poste sur ce lieu.'};
   if(!atDepot())return{ok:false,reason:DEPOT};
   if(typeof g.createProtectedSurvivor!=='function'||spots(p.garrison).length<p.garrison)return{ok:false,reason:NO_ROOM};
   return{ok:true};
  }
  function abandon(id){
   const q=abandonQuote(id);if(!q.ok)return q;
   const p=post(id),back=[];
   for(const s of spots(p.garrison)){const u=g.createProtectedSurvivor('soldier',s.x,s.y);if(u)back.push(u);}
   if(back.length<p.garrison){g.units=g.units.filter(u=>!back.includes(u));return{ok:false,reason:NO_ROOM};}
   state.posts=state.posts.filter(e=>e!==p);g.refreshMetrics?.(true);
   g.notify?.('Avant-poste abandonné : '+title(site(id))+'. '+p.garrison+' fusiliers rentrent à D-17 ; la route n’est plus gardée et les convois cessent. Le coût d’établissement est perdu.');
   g.audio?.ui?.();g.save?.(false);return{ok:true};
  }
  // --- Rangs : chantier décidé sur place, payé au dépôt, mené par la garnison. ---
  const effects=r=>'convoi de '+RANKS[r].lot+' unités, radio à '+metres(RANKS[r].radio)+', garnison qui tient contre '+holds(R.garrison,r,true)+' infectés, bruit porté à '+metres(RANKS[r].signature);
  function rankQuote(id){
   if(!active())return{ok:false,reason:NONE};
   const p=post(id);if(!p)return{ok:false,reason:'Aucun avant-poste sur ce lieu.'};
   if(p.rank>=TOP)return{ok:false,reason:'Rang le plus haut atteint : '+RANKS[TOP].name+'.'};
   const site0=underway(p);if(site0)return{ok:false,reason:site0};
   if(p.note==='ruined')return{ok:false,reason:'Avant-poste ruiné : relevez-le d’abord au dépôt.'};
   if(!fed(p))return{ok:false,reason:'Garnison non ravitaillée : rien ne monte par une route qui n’est plus gardée.'};
   const s=site(id);if(!onSite(id))return{ok:false,reason:'Le chantier se décide sur place, en sortie, à '+metres(reachOf(s))+' au plus de '+title(s)+'.'};
   const next=RANKS[p.rank+1];
   if(!C.canAfford(g.resources,next.cost))return{ok:false,reason:'Stock du dépôt insuffisant : '+bagText(next.cost)+' requis.'};
   return{ok:true,rank:p.rank+1};
  }
  function rankUp(id){
   const q=rankQuote(id);if(!q.ok)return q;
   const p=post(id),next=RANKS[q.rank];
   C.spend(g.resources,next.cost);p.work={rank:q.rank,left:next.seconds};
   g.notify?.('Chantier ouvert à '+title(site(id))+' : rang '+next.name+'. '+bagText(next.cost)+' partent du dépôt par la route gardée ; la garnison bâtit pendant '+seconds(next.seconds)+', tant qu’elle est ravitaillée.','good');
   g.audio?.ui?.();g.save?.(false);return{ok:true};
  }
  // --- Travaux de terrain (K37) : fossé, puis talus fait de sa terre, menés par la garnison. ---
  const LANDNAME={ditch:'fossé',bank:'talus'},digging=p=>!p.terrain?null:p.terrain.ditch>0?'ditch':p.terrain.bank>0?'bank':null;
  function underway(p){
   if(p.work)return'Chantier en cours : rang '+RANKS[p.work.rank].name+' dans '+seconds(p.work.left)+'.';
   const kind=digging(p);return kind?'Chantier en cours : '+LANDNAME[kind]+' dans '+seconds(p.terrain[kind])+'.':'';
  }
  const nextLand=p=>!p.terrain?'ditch':p.terrain.bank===null?'bank':null;
  function terrainQuote(id){
   if(!active())return{ok:false,reason:NONE};
   const p=post(id);if(!p)return{ok:false,reason:'Aucun avant-poste sur ce lieu.'};
   const busy=underway(p),kind=nextLand(p);if(busy)return{ok:false,reason:busy};
   if(!kind)return{ok:false,reason:'Fossé et talus sont faits.'};
   if(!fed(p))return{ok:false,reason:p.note==='ruined'?'Avant-poste ruiné : relevez-le d’abord au dépôt.':'Garnison non ravitaillée : personne ne creuse.'};
   if(!onSite(id))return{ok:false,reason:'Le chantier se décide sur place, en sortie, à '+metres(reachOf(site(id)))+' au plus de '+title(site(id))+'.'};
   return C.canAfford(g.resources,LAND[kind].cost)?{ok:true,kind}:{ok:false,reason:'Stock du dépôt insuffisant : '+bagText(LAND[kind].cost)+' requis.'};
  }
  function earthwork(id){
   const q=terrainQuote(id);if(!q.ok)return q;
   const p=post(id),plan=LAND[q.kind];C.spend(g.resources,plan.cost);
   if(q.kind==='ditch')p.terrain={ditch:plan.seconds,bank:null,fill:0,by:[]};else p.terrain.bank=plan.seconds;
   g.notify?.('Chantier ouvert à '+title(site(id))+' : '+LANDNAME[q.kind]+'. '+bagText(plan.cost)+' partent du dépôt ; la garnison creuse pendant '+seconds(plan.seconds)+', tant qu’elle est ravitaillée.','good');
   g.audio?.ui?.();g.save?.(false);return{ok:true};
  }
  function works(dt){
   let changed=false;
   for(const p of state.posts){
    const kind=fed(p)&&!p.work?digging(p):null;
    if(kind){
     p.terrain[kind]=Math.max(0,p.terrain[kind]-dt);
     if(!(p.terrain[kind]>1e-9)){p.terrain[kind]=0;changed=true;g.notify?.(title(site(p.id))+' : '+LANDNAME[kind]+' achevé. La garnison tient contre '+defence(p)+' infectés.','good');}
    }else if(p.terrain?.fill>0&&fed(p))p.terrain.fill=Math.max(0,p.terrain.fill-LAND.clear*dt);
    if(!p.work||!fed(p))continue;
    p.work.left-=dt;if(p.work.left>1e-9)continue;
    p.rank=p.work.rank;p.work=null;changed=true;
    g.notify?.(title(site(p.id))+' passe au rang '+RANKS[p.rank].name+' : '+effects(p.rank)+'.','good');
   }
   return changed;
  }
  // --- Ruine par une abomination de région, et relèvement. ---
  const exposed=()=>active()?state.posts.filter(p=>p.note==='unfed'&&site(p.id)).map(p=>{const s=site(p.id);return{id:p.id,name:title(s),x:s.x,y:s.y};}):[];
  function ruin(id){
   const p=active()?post(id):null;if(!p||p.note!=='unfed')return false;
   Object.assign(p,{note:'ruined',rank:0,work:null,sent:0});
   g.notify?.('Avant-poste ruiné : '+title(site(id))+'. Une Traîne-épave a tout renversé ; la garnison est vivante. Plus de radio ni de convoi tant que vous ne le relevez pas au dépôt ('+bagText(R.rebuild)+').','danger');
   g.save?.(false);return true;
  }
  function rebuildQuote(id){
   const p=active()?post(id):null;if(p?.note!=='ruined')return{ok:false,reason:'Cet avant-poste n’est pas ruiné.'};
   if(!atDepot())return{ok:false,reason:DEPOT};
   return C.canAfford(g.resources,R.rebuild)?{ok:true}:{ok:false,reason:'Stock insuffisant : '+bagText(R.rebuild)+' requis.'};
  }
  function rebuild(id){
   const q=rebuildQuote(id);if(!q.ok)return q;
   C.spend(g.resources,R.rebuild);Object.assign(post(id),{note:'held',convoy:wave()});
   g.notify?.('Avant-poste relevé : '+title(site(id))+', au rang '+RANKS[0].name+'. Sa route est de nouveau gardée.','good');
   g.audio?.ui?.();g.save?.(false);return{ok:true};
  }
  // --- Chute : une migration à portée, hors de vue du Commandant, contre ce que tient la garnison. ---
  function groups(){
   let list=null;try{list=g.worldEvolution?.overview?.().groups;}catch(error){list=null;}
   return Array.isArray(list)?list.filter(h=>h&&typeof h.id==='string'&&GROUP.test(h.id)&&h.alive>0&&Number.isFinite(h.x)&&Number.isFinite(h.y)):[];
  }
  function fall(p,h,s){
   const name=title(s),rank=p.rank,held=defence(p),seed=world().seed;
   state.posts=state.posts.filter(e=>e!==p);
   // Pertes : comptées comme toute perte d'équipier ; les fusiliers avaient déjà quitté la population de la cité.
   if(g.stats&&Number.isFinite(g.stats.unitsLost))g.stats.unitsLost+=p.garrison;
   state.fallen.push({id:p.id,wave:wave(),by:h.id,rank});while(state.fallen.length>R.limits.fallen)state.fallen.shift();
   let back;
   if(marked(p.id))back='Le nid n’est plus tenu : une migration qui passe peut de nouveau le peupler.';
   else{
    const n=Math.min(reinfestCount(seed,p.id,h.id),R.limits.reinfest-extraOf(p.id));
    if(n>0){state.reinfested[p.id]=extraOf(p.id)+n;back=n+' infectés de la migration s’installent dans le lieu.';}
    else back='Le lieu n’est plus tenu.';
   }
   // Les défenseurs restent là où ils sont tombés, au pied du lieu (K33, src/unit-remains218.js), et leur nom entre au registre.
   const dead=[];
   for(let i=0;i<p.garrison;i++)try{const b=g.unitRemains218?.region?.lay({x:s.x,y:s.y,kind:'soldier',place:'à '+name,around:Math.hypot(s.w||0,s.h||0)/2});if(!b)break;dead.push(b.name);g.citizens218?.record?.({name:b.name,trade:'fusilier',fate:'perte'});}catch(error){break;}
   g.refreshMetrics?.(true);
   g.notify?.('Avant-poste tombé : '+name+' ('+RANKS[rank].name+'). Une migration de '+Math.round(h.alive)+' infectés a submergé la garnison, qui tenait contre '+held+(fed(p)?'':' faute de ravitaillement')+'. '+p.garrison+' fusiliers tués ; la route n’est plus gardée, plus de convoi. '+back+(dead.length?' Leurs corps sont restés sur place : '+dead.join(', ')+'.':''),'danger');
  }
  // Le fossé s'éboule quand une migration tenue s'éloigne : elle ne profite pas elle-même de la brèche qu'elle ouvre.
  function crumble(p,list,near){
   const t=p.terrain,here=near.filter(h=>h.alive<=defence(p)||t.by.includes(h.id)).map(h=>h.id).slice(0,MAX_BY),gone=t.by.filter(id=>!near.some(h=>h.id===id));
   for(const id of gone)t.fill=Math.min(LAND.capacity,t.fill+(list.find(h=>h.id===id)?.alive||0)*LAND.share);
   const changed=here.join()!==t.by.join();t.by=here;return changed;
  }
  function watch(){
   loud=[];
   if(!g.frontier.active?.()||!state.posts.length)return false;
   const list=groups();if(!list.length)return false;
   const f=g.frontier.position(),w=wave();let changed=false;
   for(const p of [...state.posts]){
    const s=site(p.id);if(!s)continue;
    // Signature : avant-postes dont le bruit porte jusqu'à une horde en marche (rayon de l'écoute existante, × 1,6).
    if(list.some(h=>h.kind!=='resting'&&Math.hypot(h.x-s.x,h.y-s.y)<RANKS[p.rank].signature*1.6))loud.push(p.id);
    if(f&&Math.hypot(s.x-f.x,s.y-f.y)<=FALL.unseen)continue;
    const near=list.filter(h=>h.kind==='migrating'&&Math.hypot(h.x-s.x,h.y-s.y)<=FALL.range).sort((a,b)=>b.alive-a.alive||(a.id<b.id?-1:1));
    if(p.terrain?.ditch===0)changed=crumble(p,list,near)||changed;
    if(!near.length)continue;
    const h=near[0];
    if(h.alive>defence(p)){fall(p,h,s);loud=loud.filter(id=>id!==p.id);changed=true;continue;}
    const key=p.id+':'+h.id;
    if(!passed.has(key)){passed.set(key,{id:p.id,by:h.id,wave:w,alive:Math.round(h.alive)});g.notify?.('Une migration de '+Math.round(h.alive)+' infectés passe à '+title(s)+' : la garnison ('+RANKS[p.rank].name+') tient, elle tient contre '+defence(p)+'.','good');}
   }
   return changed;
  }
  // Bruit : chaque image de sortie, par l'écoute existante des hordes ; seulement les avant-postes relevés comme entendus.
  function signal(){
   if(!active()||!loud.length||!g.frontier.active?.())return 0;
   const E=g.worldEvolution;if(typeof E?.hear!=='function')return 0;
   let n=0;for(const id of loud){const p=post(id),s=site(id);if(p&&s){E.hear({x:s.x,y:s.y,z:0,inside:null},RANKS[p.rank].signature);n++;}}
   return n;
  }
  // --- Corvée d'eau (K37) : eau douce régionale proche, portée aux citernes par le fourgon du convoi. ---
  // Distance (m) du lieu à la première eau douce, `Infinity` au-delà de la portée ; lue une fois par monde.
  function freshAt(id){
   const b=book();b.fresh??=new Map();if(b.fresh.has(id))return b.fresh.get(id);
   const p=site(id),r=R.water.reach;let best=Infinity;
   for(const f of p&&world().hydrology?.featuresIn?.({x:p.x-r,y:p.y-r,w:2*r,h:2*r})||[]){
    if(f.salinity!=='fresh'&&f.salinity!==0)continue;
    const line=f.shape==='line',n=f.points.length-(line?1:0);
    for(let i=0;i<n;i++)best=Math.min(best,Math.max(0,G.nearest(p,f.points[i],f.points[(i+1)%f.points.length]).d-(line?f.width/2:0)));
   }
   if(best>r)best=Infinity;b.fresh.set(id,best);return best;
  }
  const waterOpen=()=>g.cityWater219?.active?.()===true&&g.seasons219?.riverFrozen?.()!==true;
  const waterLoad=p=>RANKS[p.rank].lot*(g.greatWorks219?.convoyLot?.()??1)*R.water.perLot;
  function waterQuote(id){
   if(!active())return{ok:false,reason:NONE};
   const p=post(id);if(!p)return{ok:false,reason:'Aucun avant-poste sur ce lieu.'};
   if(!(freshAt(id)<Infinity))return{ok:false,reason:'Aucune eau douce à moins de '+metres(R.water.reach)+' de ce lieu.'};
   if(g.cityWater219?.active?.()!==true)return{ok:false,reason:'Cette campagne ne suit pas l’eau de cité.'};
   return p.note!=='ruined'&&(atDepot()||onSite(id))?{ok:true}:{ok:false,reason:p.note==='ruined'?'Avant-poste ruiné : relevez-le d’abord au dépôt.':'Décidez-le au dépôt de D-17 ou sur place.'};
  }
  function toggleWater(id){
   const q=waterQuote(id);if(!q.ok)return q;const p=post(id);
   if(p.water)delete p.water;else p.water=true;
   g.notify?.(title(site(id))+' : le prochain convoi portera '+(p.water?'de l’eau aux citernes':'le butin du lieu')+'.');g.audio?.ui?.();g.save?.(false);return{ok:true};
  }
  // L'eau part comme un lot : même carburant, même route, mêmes pertes. Rien ne part sans place aux citernes.
  // Seul débit de carburant : un convoi qui part, de butin ou d'eau.
  const burn=()=>{g.resources.fuel-=CONVOY.fuel;};
  function sendWater(p,name){
   const r=g.siege?.cityReserve215?.()||{water:0,capacity:0},n=Math.min(waterLoad(p),r.capacity-r.water);
   if(!(g.resources.fuel>=CONVOY.fuel)){p.note='nofuel';g.notify?.('Convoi de '+name+' resté sur place : il faut '+CONVOY.fuel+' carburant au dépôt pour le faire rouler.','danger');return true;}
   if(!(n>1e-9)){p.note='full';g.notify?.('Convoi d’eau de '+name+' resté sur place : '+(r.capacity>0?'citernes pleines.':'aucune citerne à D-17.'));return true;}
   burn();p.note='water';
   if(g.roads219?.active?.()===true){const away=g.roads219.depart(p.id,{},n);g.notify?.('Convoi d’eau de '+name+' parti avec '+amount(n)+' d’eau, '+CONVOY.fuel+' carburant brûlé : à D-17 dans environ '+seconds(away)+'.','good');}
   else g.notify?.('Convoi d’eau de '+name+' arrivé : '+amount(g.siege?.supplyCityWater219?.(n)||0)+' d’eau aux citernes, '+CONVOY.fuel+' carburant brûlé.','good');
   return true;
  }
  // Convoi : une ligne par avant-poste et par intervalle, en phase calme. Livre au dépôt, paie en carburant.
  function tickPost(p,w){
   if(w<p.convoy+CONVOY.everyWaves)return false;
   const name=title(site(p.id)),was=p.note;
   p.convoy=w;p.sent=0;if(was==='ruined')return false;
   // Entretien de la garnison : payé d'abord. Impayé, la route n'est plus gardée et aucun convoi ne part.
   if(!C.canAfford(g.resources,UPKEEP)){p.note='unfed';if(was!=='unfed')g.notify?.('Avant-poste de '+name+' non ravitaillé : il faut '+bagText(UPKEEP)+' au dépôt à chaque vague. Sa route n’est plus gardée et son convoi ne part pas.','danger');return true;}
   C.spend(g.resources,UPKEEP);
   if(was==='unfed')g.notify?.('Avant-poste de '+name+' de nouveau ravitaillé : sa route est gardée.','good');
   // Route barrée (src/roads219.js) : rien ne part, rien n'est pris au lieu ; la garnison, elle, a été nourrie.
   const barred=g.roads219?.barred?.(p.id);
   if(barred){p.note='cut';if(was!=='cut')g.notify?.('Convoi de '+name+' resté sur place : route coupée, '+barred.section+'. '+barred.remedy,'danger');return true;}
   if(p.water&&waterOpen())return sendWater(p,name);
   const stock=stockOf(p.id),left=stock.free;
   if(!(C.bagTotal(left)>1e-9)){p.note='empty';if(was!=='empty')g.notify?.('Convoi : il ne reste rien à prendre à '+name+(C.bagTotal(stock.locked)>1e-9?' hors ce qui est sous clé ('+bagText(stock.locked)+')':'')+'. Plus de convoi tant que rien n’y est ouvert ; la garnison garde toujours la route.');return true;}
   if(!(g.resources.fuel>=CONVOY.fuel)){p.note='nofuel';g.notify?.('Convoi de '+name+' resté sur place : il faut '+CONVOY.fuel+' carburant au dépôt pour le faire rouler.','danger');return true;}
   const cap=RANKS[p.rank].lot*(g.greatWorks219?.convoyLot?.()??1),load=lot(left,k=>Math.max(0,g.storage-g.resources[k]),cap);
   if(!(load.total>1e-9)){p.note='full';g.notify?.('Convoi de '+name+' resté sur place : le dépôt n’a pas la place.');return true;}
   burn();
   // Prélèvement chez le propriétaire du registre régional : seul ce qui a réellement quitté le lieu entre au dépôt.
   // Trajets (src/roads219.js) : le lot prend la route et n'est au dépôt qu'à l'arrivée ; sans cette règle, il arrive aussitôt.
   const got=C.makeBag(),travels=g.roads219?.active?.()===true;let sent=0;
   for(const k of C.RESOURCE_KEYS){if(!(load.bag[k]>0))continue;const n=g.frontier.takeFromSite(p.id,k,load.bag[k]);got[k]=n;if(!travels)g.resources[k]+=n;p.hauled[k]=Math.min(MAX_HAULED,p.hauled[k]+n);sent+=n;}
   // Le registre garde au plus le lot du rang (état validé) ; l'annonce donne le chiffre réel, gare de convois comprise.
   p.sent=Math.min(RANKS[p.rank].lot,sent);
   const after=stockOf(p.id),rest=C.bagTotal(after.free),done=!(rest>1e-9);
   p.note=done?'empty':'delivered';
   if(travels){const away=g.roads219.depart(p.id,got);g.notify?.('Convoi de '+name+' parti avec '+bagText(got)+', '+CONVOY.fuel+' carburant brûlé : à D-17 dans environ '+seconds(away)+'. '+(done?'C’était le dernier convoi.':'Reste sur place : '+amount(rest)+'.'),'good');return true;}
   g.notify?.('Convoi de '+name+' arrivé seul par la route gardée : '+bagText(got)+' au dépôt, '+CONVOY.fuel+' carburant brûlé. '+(done?'Il ne reste rien à prendre sur place'+(C.bagTotal(after.locked)>1e-9?' hors ce qui est sous clé':'')+' : c’était le dernier convoi.':'Reste sur place : '+amount(rest)+'.'),'good');
   return true;
  }
  function tick(dt){
   if(!active()||!(dt>0)||g.state!=='playing'||g.gameOver||!state.posts.length)return;
   let changed=works(dt);
   // Relevé des hordes à cadence fixe du temps de jeu (technique) ; les hordes ne marchent qu'en sortie.
   clock+=dt;if(clock>=CHECK_SECONDS-1e-9){clock=0;changed=watch()||changed;}
   if(g.phase==='calm'){const w=wave();for(const p of state.posts)changed=tickPost(p,w)||changed;}
   if(changed)g.save?.(false);
  }
  // Route gardée : nom de l'avant-poste qui tient le côté par lequel ce point local revient vers le dépôt.
  function guards(point){
   if(!point)return null;
   const core=g.core?.();if(!core||!Number.isFinite(point.x)||!Number.isFinite(point.y))return null;
   return guardsGate(sideOf(point.x-core.x,point.y-core.y));
  }
  // Même lecture par accès de D-17 (east, west, north, south), pour le budget de retour du Commandant.
  function guardsGate(side){
   if(!SIDE[side])return null;
   for(const p of state.posts){const r=fed(p)&&routeOf(p.id);if(r&&r.side===side)return title(site(p.id));}
   // Voisins liés par un accord ou ralliés (src/factions219.js) : leur lieu garde la route comme un avant-poste.
   return g.factions219?.guards?.(side)||null;
  }
  // Route d'un lieu, avant-poste tombé compris : un convoi parti avant la chute roule encore, sans garde.
  const roadTo=id=>{const r=active()&&site(id)?routeOf(id):null,p=r&&post(id);return r?{id,name:title(site(id)),path:r.path,guarded:Boolean(p&&fed(p))}:null;};
  const roads=()=>active()?state.posts.map(p=>{const r=routeOf(p.id),s=site(p.id);return r&&s?{id:p.id,name:title(s),x:s.x,y:s.y,side:r.side,metres:r.metres,guarded:fed(p),rank:p.rank,path:r.path.map(q=>({...q}))}:null;}).filter(Boolean):[];
  // Portée radio : vraie hors région, à portée de D-17 ou d'un avant-poste (portée de son rang) ; sans limite pour une ancienne campagne.
  // Émetteur régional (src/great-works219.js) : il porte la radio de D-17 plus loin.
  const homeRadio=()=>Math.max(R.radio.range,g.greatWorks219?.radioRange?.()||0);
  function radioInRange(){
   if(!active())return true;
   const f=g.frontier.position();if(!f?.active)return true;
   const w=world(),near=(q,range)=>Math.hypot(q.x-f.x,q.y-f.y)<=range;
   if(!w.home||near(w.home,homeRadio()))return true;
   return state.posts.some(p=>{const s=p.note!=='ruined'&&site(p.id);return s&&near(s,RANKS[p.rank].radio);});
  }
  // Faits lus par la radio de cité pendant une sortie : chutes et passages tenus de la vague en cours.
  function radioFacts(){
   if(!active())return[];
   const w=wave(),out=[];
   for(const f of state.fallen)if(f.wave===w)out.push({key:'outpostfall:'+f.id+':'+f.wave+':'+f.by,level:1,tone:'danger',text:'Avant-poste '+of(title(site(f.id)))+' tombé sous une migration : la garnison ne répond plus, la route n’est plus gardée.'});
   for(const e of passed.values())if(e.wave===w&&post(e.id))out.push({key:'outposthold:'+e.id+':'+e.by,level:1,tone:'good',text:'Avant-poste '+of(title(site(e.id)))+' : une migration de '+e.alive+' infectés est passée, la garnison a tenu.'});
   return out;
  }
  const NOTE_TEXT={held:()=>'premier convoi à la prochaine accalmie',delivered:p=>'dernier convoi : '+amount(p.sent)+' unités'+(g.greatWorks219?.convoyLot?.()>1&&p.sent>=RANKS[p.rank].lot?' ou plus (gare de convois)':'')+(g.roads219?.active?.()?' parties':' livrées')+' (vague '+p.convoy+')',
   nofuel:p=>'convoi resté sur place faute de carburant (vague '+p.convoy+')',full:p=>'convoi resté sur place, '+(p.water?'pas de place aux citernes':'dépôt plein')+' (vague '+p.convoy+')',water:p=>'dernier convoi : eau pour les citernes (vague '+p.convoy+')',empty:()=>'plus rien à prendre, plus de convoi',
   cut:p=>'convoi resté sur place, route coupée (vague '+p.convoy+')',unfed:p=>'garnison non ravitaillée (vague '+p.convoy+'), pas de convoi',ruined:()=>'ruiné : à relever au dépôt, ni radio ni convoi'};
  function line(p){
   const r=routeOf(p.id),stock=stockOf(p.id),left=stock.free,locked=C.bagTotal(stock.locked)>1e-9?' (sous clé : '+bagText(stock.locked)+')':'';
   return RANKS[p.rank].name+' · '+p.garrison+' fusiliers en garnison · route '+(r?(fed(p)?'gardée':'non gardée')+' côté '+SIDE[r.side]+', '+metres(r.metres):'coupée')+' · reste sur place : '+(C.bagTotal(left)>1e-9?bagText(left):'rien')+locked+' · '+NOTE_TEXT[p.note](p)+'.'
    +' Tient contre une migration de '+defence(p)+' infectés'+(fed(p)?'':' (moitié, faute de ravitaillement)')+'.'+(p.work?' Chantier : rang '+RANKS[p.work.rank].name+' dans '+seconds(p.work.left)+(fed(p)?'':', suspendu')+'.':'')+landText(p)+(p.water?' Corvée d’eau : '+amount(waterLoad(p))+' par convoi'+(waterOpen()?'':', suspendue par le gel')+'.':'');
  }
  const percent=n=>Math.round(n*100)+' %';
  function landText(p){
   const t=p.terrain,kind=digging(p);if(!t)return'';
   if(kind)return' '+LANDNAME[kind].replace(/^./,c=>c.toUpperCase())+' dans '+seconds(t[kind])+(fed(p)?'':', suspendu')+'.';
   return' Fossé'+(t.bank===0?' et talus':'')+' : +'+percent(landBonus(t))+' de tenue'+(t.fill>0?', fossé éboulé à '+percent(t.fill/LAND.capacity):'')+'.';
  }
  function candidates(){
   const w=world(),out=[];
   for(const id of g.frontier.discoveries()){const p=site(id);if(!p||post(id)||p.occupation==='allied'||!emptied(p))continue;out.push({p,d:w.home?Math.hypot(p.x-w.home.x,p.y-w.home.y):0});}
   return out.sort((a,b)=>a.d-b.d||(a.p.id<b.p.id?-1:1)).slice(0,OFFERS).map(c=>c.p);
  }
  function overview(){
   if(!state.active)return{summary:'Cette campagne a commencé avant cette règle : elle n’a ni avant-poste, ni route gardée, ni convoi. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',
    rows:[{label:'Avant-postes',value:'Sans objet.'},{label:'Routes gardées',value:'Sans objet.'}]};
   const n=state.posts.length,rows=[{label:'Avant-postes',value:open(age())?(n?n+' tenu'+(n>1?'s':'')+' : '+n*R.garrison+' fusiliers hors de la cité, '+bagText(scale(UPKEEP,n))+' par vague.':'Aucun.')+' Pas de plafond : la limite est celle des hommes et du stock.':'Aucun avant l’âge « '+C.CITY_TIERS[R.startAge].name+' ».'}];
   if(g.frontier)for(const p of state.posts)rows.push({label:title(site(p.id)),value:line(p)});
   rows.push({label:'Établir',value:'Au dépôt, sur un lieu visité, vidé de ses occupants et relié par la route : '+R.garrison+' fusiliers quittent la cité, '+bagText(R.cost)+' pris au stock.'},
    {label:'Route gardée',value:'Un avant-poste garde le côté de D-17 où il se trouve : un fourgon qui rentre de ce côté n’est pas barré par les Rouleurs, et le budget de retour par l’accès de ce côté ne compte plus de marge de détour.'},
    {label:'Entretien',value:(CONVOY.everyWaves>1?'Toutes les '+CONVOY.everyWaves+' vagues':'À chaque vague')+', en phase calme : '+bagText(UPKEEP)+' du dépôt par avant-poste. Non ravitaillée, une garnison ne garde plus sa route et n’envoie pas de convoi.'},
    {label:'Convoi',value:(CONVOY.everyWaves>1?'Toutes les '+CONVOY.everyWaves+' vagues':'À chaque vague')+', en phase calme : '+CONVOY.lot+' unités au plus du butin réel du lieu (plus selon le rang), contre '+CONVOY.fuel+' carburant du dépôt. Ce que vous y avez pris à la main n’y est plus ; ce qui est sous clé reste sur place.'},
    {label:'Rangs',value:RANKS.map((r,i)=>r.name+(i?' (sur place, '+bagText(r.cost)+' du dépôt, '+seconds(r.seconds)+' de chantier)':' (à l’établissement)')+' : '+effects(i)).join(' — ')+'. Un chantier ne progresse que si la garnison est ravitaillée.'},
    {label:'Chute',value:'Une migration qui passe à '+metres(FALL.range)+' d’un avant-poste, hors de vue du Commandant, le fait tomber si elle compte plus d’infectés que la garnison n’en tient (moitié faute de ravitaillement). Les fusiliers sont tués, la route n’est plus gardée et le lieu se réinfeste.'},
    {label:'Travaux de terrain',value:'Sur place, un à la fois : fossé ('+bagText(LAND.ditch.cost)+', '+seconds(LAND.ditch.seconds)+', +'+percent(LAND.ditch.hold)+' de tenue), puis talus ('+bagText(LAND.bank.cost)+', '+seconds(LAND.bank.seconds)+', +'+percent(LAND.bank.hold)+'). Chaque migration tenue éboule le fossé ; la garnison ravitaillée le recreuse.'},
    {label:'Corvée d’eau',value:'Un avant-poste à moins de '+metres(R.water.reach)+' d’une eau douce peut envoyer de l’eau aux citernes à la place du butin, pour le même carburant. Rien ne part par temps de gel : le butin reprend.'},
    {label:'Signature',value:'En sortie, chaque avant-poste fait du bruit : les migrations et les meutes qui l’entendent obliquent vers lui. Il les détourne de leur route… et s’expose à elles.'},
    {label:'Radio',value:'Portée : '+metres(homeRadio())+' autour de D-17, et autour de chaque avant-poste selon son rang ('+RANKS.map(r=>r.name+' '+metres(r.radio)).join(', ')+'). Au-delà, silence.'});
   if(state.fallen.length)rows.push({label:'Tombés',value:state.fallen.slice(-3).reverse().map(f=>title(site(f.id))+' ('+RANKS[f.rank].name+', vague '+f.wave+')').join(' · ')+'.'});
   return{summary:'Un avant-poste immobilise des hommes, de la nourriture et du carburant ; en échange, sa route est gardée et un convoi rentre seul tant que le lieu a quelque chose à donner. Il peut tomber.',rows};
  }
  function actions(){
   if(!active())return[];
   const out=[];
   for(const p of state.posts){if(p.note==='ruined'){const q=rebuildQuote(p.id);out.push({id:'rebuild-'+p.id,label:'Relever l’avant-poste : '+title(site(p.id)),description:bagText(R.rebuild)+' pris au dépôt. Il repart au rang '+RANKS[0].name+' : route gardée, radio et convoi reprennent.',disabled:!q.ok,reason:q.reason||'L’avant-poste est relevé.',run:()=>rebuild(p.id)});}
    const q=abandonQuote(p.id);out.push({id:'abandon-'+p.id,label:'Abandonner l’avant-poste : '+title(site(p.id)),description:p.garrison+' fusiliers rentrent à D-17. La route n’est plus gardée, les convois cessent, le coût d’établissement est perdu.',disabled:!q.ok,reason:q.reason||'Les hommes sont rendus à la cité.',run:()=>abandon(p.id)});
    if(p.rank<TOP){const r=rankQuote(p.id),next=RANKS[p.rank+1];out.push({id:'rank-'+p.id,label:'Monter au rang '+next.name+' : '+title(site(p.id)),description:'Sur place : '+bagText(next.cost)+' du dépôt, '+seconds(next.seconds)+' de chantier. Ensuite : '+effects(p.rank+1)+'.',disabled:!r.ok,reason:r.reason||'La garnison bâtit tant qu’elle est ravitaillée.',run:()=>rankUp(p.id)});}
    const kind=nextLand(p);if(kind&&!digging(p)){const t=terrainQuote(p.id);out.push({id:'terrain-'+p.id,label:(kind==='ditch'?'Creuser un fossé : ':'Dresser un talus : ')+title(site(p.id)),description:'Sur place : '+bagText(LAND[kind].cost)+' du dépôt, '+seconds(LAND[kind].seconds)+' de chantier. +'+percent(LAND[kind].hold)+' de tenue pour la garnison.',disabled:!t.ok,reason:t.reason||'La garnison creuse tant qu’elle est ravitaillée.',run:()=>earthwork(p.id)});}
    if(freshAt(p.id)<Infinity){const w=waterQuote(p.id);out.push({id:'water-'+p.id,label:(p.water?'Reprendre le butin : ':'Envoyer de l’eau : ')+title(site(p.id)),description:p.water?'Le convoi reprend le butin du lieu.':'Le convoi porte '+amount(waterLoad(p))+' d’eau aux citernes à la place du butin, pour '+CONVOY.fuel+' carburant.',disabled:!w.ok,reason:w.reason||'Au prochain convoi.',run:()=>toggleWater(p.id)});}}
   if(open(age())&&state.posts.length<MAX_POSTS)for(const p of candidates()){const q=foundQuote(p.id);
    out.push({id:'found-'+p.id,label:'Établir un avant-poste : '+title(p),description:'Coût : '+R.garrison+' fusiliers et '+bagText(R.cost)+', puis '+bagText(UPKEEP)+' par vague. Butin du lieu : '+stockText(stockOf(p.id))+'.'+(q.route?' Route de '+metres(q.route.metres)+', côté '+SIDE[q.route.side]+' de D-17.':''),disabled:!q.ok,reason:q.reason||'La route devient gardée ; un convoi rentre à chaque accalmie.',run:()=>found(p.id)});}
   return out;
  }
  const economy=g.economyTick;
  if(typeof economy==='function')g.economyTick=function(dt,...rest){const result=economy.call(this,dt,...rest);tick(dt);return result;};
  // Bruit à chaque image de sortie, après la simulation de l'image : il oriente les hordes à l'image suivante.
  const step=g.update;
  if(typeof step==='function')g.update=function(dt,...rest){const result=step.call(this,dt,...rest);if(g.state==='playing'&&!g.paused&&!g.gameOver&&!g.activeOverlay)signal();return result;};
  // --- Présentation : lit `roads()`, ne modifie rien. ---
  const safe=fn=>{try{fn();}catch(error){/* un affichage facultatif ne bloque jamais le jeu */}};
  const COLOR='#8fd0c0';
  function flag(c,x,y,text,width){
   c.save();c.strokeStyle=COLOR;c.fillStyle=COLOR;c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(x,y-18);c.stroke();
   c.beginPath();c.moveTo(x,y-18);c.lineTo(x+11,y-14);c.lineTo(x,y-10);c.closePath();c.fill();
   if(text){c.font='bold 12px system-ui, sans-serif';c.textAlign='center';const w=Math.min(width||Infinity,(c.measureText?.(text)?.width||text.length*7)+10),left=Math.max(4,Math.min((width||Infinity)-w-4,x-w/2));
    c.fillStyle='rgba(12,24,18,.86)';c.fillRect(left,y+3,w,17);c.fillStyle=COLOR;c.fillText(text,left+w/2,y+16,w-6);}
   c.restore();
  }
  // Tracé des travaux autour du lieu, ouvert devant son accès et coupé par ce qui est déjà bâti ; calculé une fois par monde.
  function outline(id,pad){
   const b=book(),key=id+':'+pad;b.lines??=new Map();if(b.lines.has(key))return b.lines.get(key);
   const s=site(id),w=world(),drive=w.connectionFor?.(s)||s.drive,x=s.w/2+pad,y=s.h/2+pad,out=[];let run=null;
   const corners=[[-x,-y],[x,-y],[x,y],[-x,y],[-x,-y]];
   for(let i=1;i<corners.length;i++){
    const [ax,ay]=corners[i-1],[bx,by]=corners[i],n=Math.ceil(Math.hypot(bx-ax,by-ay)/1.5);
    for(let k=0;k<n;k++){
     const u=ax+(bx-ax)*k/n,v=ay+(by-ay)*k/n,q={x:s.x+u*Math.cos(s.a||0)-v*Math.sin(s.a||0),y:s.y+u*Math.sin(s.a||0)+v*Math.cos(s.a||0)};
     if(drive&&G.nearest(q,drive.a,drive.b).d<5||w.blocked(q.x,q.y,.6,0,null)||(near=>near&&near.d<near.road.width/2+1.5)(w.nearestRoad(q))){run=null;continue;}
     // Grain de la terre : quatre écarts fixes par point, tirés de sa place.
     q.r=[0,1,2,3].map(n=>G.hash(w.seed,id,pad,i,k,n)/4294967296-.5);if(!run)out.push(run=[]);run.push(q);
    }
   }
   b.lines.set(key,out);return out;
  }
  // Travaux d'un poste sous la forme que lit leur peintre : tracés et avancement.
  const worksOf=p=>{const t=p.terrain;return{outer:outline(p.id,6),inner:t.bank===null?[]:outline(p.id,3.2),cut:1-t.ditch/LAND.ditch.seconds,fallen:t.fill/LAND.capacity,bank:t.bank===null?null:1-t.bank/LAND.bank.seconds};};
  // Sol de la région, sous les acteurs (src/frontier-art.js) : fossé creusé à son avancement, partie éboulée, talus.
  function drawGround(c,view){
   if(!active())return;
   for(const p of state.posts){
    const s=p.terrain&&site(p.id),r=s?Math.max(s.w,s.h)+12:0;if(!s||view&&(s.x+r<view.l||s.x-r>view.r||s.y+r<view.t||s.y-r>view.b))continue;
    c.save();paintWorks(c,worksOf(p));c.restore();
   }
  }
  // Travaux des postes proches d'un point : lecture pour l'image du chef de sortie.
  const worksNear=(x,y,range)=>active()?state.posts.filter(p=>p.terrain).map(p=>({p,s:site(p.id)})).filter(({s})=>s&&Math.hypot(s.x-x,s.y-y)<=range+Math.hypot(s.w,s.h)/2+12).sort((a,b)=>Math.hypot(a.s.x-x,a.s.y-y)-Math.hypot(b.s.x-x,b.s.y-y)).map(({p,s})=>({id:p.id,x:s.x,y:s.y,...worksOf(p)})):[];
  const tag=r=>RANKS[r.rank].name.toUpperCase()+' · '+r.name;
  function drawAtlas(c,cam){
   if(!active()||!c||!cam?.screen)return;
   for(const r of roads()){
    c.save();c.strokeStyle=r.guarded?'rgba(143,208,192,.8)':'rgba(143,208,192,.28)';c.lineWidth=2.5;c.setLineDash?.([10,6]);c.beginPath();
    r.path.forEach((p,i)=>{const q=cam.screen(p.x,p.y);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);});c.stroke();c.setLineDash?.([]);c.restore();
    const q=cam.screen(r.x,r.y);if(q.x<-30||q.y<-30||q.x>cam.width+30||q.y>cam.height+30)continue;
    flag(c,q.x,q.y,tag(r),cam.width);
   }
  }
  function drawRegion(){
   if(!active()||!g.frontier.active()||g.state!=='playing'||!g.ctx||!state.posts.length)return;
   const f=g.frontier.position(),s=g.frontier.scale(),c=g.ctx,W=g.width,H=g.height;
   c.save();c.setTransform?.(g.dpr||1,0,0,g.dpr||1,0,0);
   for(const r of roads()){const x=W/2+(r.x-f.x)*s,y=H/2+(r.y-f.y)*s;if(x<0||y<0||x>W||y>H)continue;flag(c,x,y,tag(r),W);}
   c.restore();
  }
  if(doc||root.document){
   const render=g.render;
   if(typeof render==='function')g.render=function(...args){const result=render.apply(g,args);safe(drawRegion);return result;};
   const A=root.DeadwallAtlasRender;
   if(A&&typeof A.render==='function'&&!A.__outposts217){
    const base=A.render;A.__outposts217=true;
    A.render=function(c,game,v,cam,...rest){const result=base.call(this,c,game,v,cam,...rest);if(game?.outposts217)safe(()=>game.outposts217.drawAtlas(c,cam));return result;};
   }
  }
  const api=Object.freeze({active:()=>state.active,open:()=>open(age()),posts:()=>state.posts.map(p=>({...p,hauled:{...p.hauled},work:p.work?{...p.work}:null,...(p.terrain?{terrain:{...p.terrain,by:[...p.terrain.by]}}:{}),name:title(site(p.id)),left:leftOf(p),holds:defence(p)})),candidates:()=>active()?candidates().map(p=>p.id):[],
   stock:id=>active()&&site(id)?stockOf(id):null,foundQuote,found,abandonQuote,abandon,exposed,ruin,rebuildQuote,rebuild,rankQuote,rankUp,terrainQuote,earthwork,waterQuote,toggleWater,freshAt,drawGround,worksNear,tick,watch,signal,loud:()=>[...loud],guards,guardsGate,roads,roadTo,radioInRange,radioFacts,
   siteExtra:(w,p)=>p&&typeof p.id==='string'?extraOf(p.id):0,fallen:()=>state.fallen.map(f=>({...f})),overview,actions,drawAtlas,drawRegion,snapshot:()=>validate(state)});g.outposts217=api;
  g.expansions.register({id:'outposts217',title:'Avant-postes',overview,actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,reinfested,reinfestCount,holds,open,sideOf,lot,paintWorks,install});root.DeadwallOutposts217=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL,root.document);
})(globalThis);
