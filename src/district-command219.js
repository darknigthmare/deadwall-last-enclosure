/* Districts commandés (docs/GAME_BIBLE.md §8.2 et §2.7), pour les NOUVELLES campagnes, à partir de l'âge 6.
   Un district est la zone d'une enceinte réellement fermée (src/districts.js) ; le rang 1 est l'enceinte intérieure.
   - Responsable : un compagnon ou une figure nommée (src/citizens218.js), jamais deux postes pour la même personne.
     Mort ou inapte, il laisse le poste vacant, annoncé une fois. Un district COMMANDÉ a un responsable et une enceinte fermée.
   - Garnison : une section de fusiliers existante tient un point du district, sans poursuite, et y revient après un repli.
   - Réserve : lots pris au dépôt, réservés aux réparations du district par les ingénieurs, rendus au dépôt dans la limite de
     sa capacité. Au calme, le dépôt recomplète une réserve entamée, par ordre de priorité. Rien n'est créé, rien n'est perdu.
   - Priorité : ordre dans lequel les ingénieurs (src/game.js, findEngineerTarget) et le ravitaillement servent les districts.
   - Contrepartie : signature ajoutée par district commandé, stocks immobilisés, compagnons retirés des sorties.
   - Veille : un compagnon assez marqué propose de rester ; le Commandant lui confie un côté de la cité ou le garde.
   Aucun tirage, aucune unité créée, aucune horloge autre que le pas de simulation. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.DistrictCommand219Rules,Q=R.reserve;
 const PEOPLE=C.WorldEvolution.RULES.companions,IDS=Object.freeze(Object.keys(PEOPLE)),SLOTS=R.slots,SQUADS=C.SQUAD_RULES.count;
 const RES=Object.freeze(['wood','scrap','stone']),RES_NAMES=Object.freeze({wood:'bois',scrap:'ferraille',stone:'pierre'});
 const SIDES=Object.freeze({north:'nord',east:'est',south:'sud',west:'ouest'}),CHOICES=['offered','entrust','keep'];
 const LEVELS=Object.freeze(['','basse','normale','haute']),NORMAL=2,CHECK_SECONDS=.5,MAX_ID=0x7ffffffe;
 const KEYS=['version','active','slots','garrison','watch','choice'],SLOT=['lead','priority','reserve','target'];
 const none=()=>Object.fromEntries(RES.map(k=>[k,0])),each=()=>Object.fromEntries(IDS.map(id=>[id,null]));
 function initial(){return{version:1,active:false,slots:Array.from({length:SLOTS},()=>({lead:null,priority:NORMAL,reserve:none(),target:none()})),garrison:Array(SQUADS).fill(0),watch:each(),choice:each()};}
 function fresh(){return{...initial(),active:true};}
 const shaped=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Districts commandés 219 invalides.');};
  if(!shaped(raw,KEYS)||raw.version!==1||typeof raw.active!=='boolean'||!Array.isArray(raw.slots)||raw.slots.length!==SLOTS||!Array.isArray(raw.garrison)||raw.garrison.length!==SQUADS||!shaped(raw.watch,IDS)||!shaped(raw.choice,IDS))bad();
  const people=new Set(),sides=new Set(),bag=v=>{if(!shaped(v,RES)||RES.some(k=>typeof v[k]!=='number'||!(v[k]>=0&&v[k]<=Q.cap)))bad();return Object.fromEntries(RES.map(k=>[k,v[k]]));};
  // Une personne ne tient qu'un poste, responsable ou veille confondus.
  const once=(kind,id)=>{const key=kind+':'+id;if(people.has(key))bad();people.add(key);};
  const slots=raw.slots.map(s=>{
   if(!shaped(s,SLOT)||!Number.isInteger(s.priority)||s.priority<1||s.priority>3)bad();
   if(s.lead!==null){if(!Array.isArray(s.lead)||s.lead.length!==2||!(s.lead[0]==='companion'?IDS.includes(s.lead[1]):s.lead[0]==='figure'&&Number.isInteger(s.lead[1])&&s.lead[1]>=1&&s.lead[1]<=MAX_ID))bad();once(...s.lead);}
   const reserve=bag(s.reserve),target=bag(s.target);if(RES.some(k=>reserve[k]>target[k]))bad();
   return{lead:s.lead&&[...s.lead],priority:s.priority,reserve,target};
  });
  if(raw.garrison.some(r=>!Number.isInteger(r)||r<0||r>SLOTS))bad();
  for(const id of IDS){
   const side=raw.watch[id],choice=raw.choice[id];
   if(choice!==null&&!CHOICES.includes(choice))bad();
   if(side!==null){if(!Object.hasOwn(SIDES,side)||sides.has(side)||choice!=='entrust')bad();sides.add(side);once('companion',id);}
  }
  const out={version:1,active:raw.active,slots,garrison:[...raw.garrison],watch:Object.fromEntries(IDS.map(id=>[id,raw.watch[id]])),choice:Object.fromEntries(IDS.map(id=>[id,raw.choice[id]]))};
  if(!raw.active&&JSON.stringify(out)!==JSON.stringify(initial()))bad();
  return out;
 }
 const amount=n=>(Math.round(n*10)/10).toLocaleString('fr-FR'),title=s=>s.charAt(0)+s.slice(1).toLowerCase();
 function install(g){
  if(g.districtCommand219)return g.districtCommand219;if(!g.expansions)throw Error('Installer les opérations avant les districts commandés.');
  let state=initial(),clock=0,supply=0,recall=false,placing=false,seen=null,map=null;
  // Relevé de la nuit en cours, non sauvegardé : rang de chaque ouvrage avant sa chute, brèches par rang et par côté.
  const names=new Map(),walls=new Map(),hits={rank:new Map(),side:new Map()};
  const forget=()=>{clock=0;supply=0;recall=true;seen=null;map=null;names.clear();walls.clear();hits.rank.clear();hits.side.clear();};
  const active=()=>state.active,open=()=>active()&&(g.tier?.id||0)>=R.startAge,sieged=()=>g.phase==='warning'||g.phase==='assault';
  const valid=rank=>Number.isInteger(rank)&&rank>=1&&rank<=SLOTS,slot=rank=>state.slots[rank-1];
  const rings=()=>open()&&g.state==='playing'?g.districts?.rings?.()||[]:[];
  const closed=rank=>Boolean(rings()[rank-1]?.closed),ringName=rank=>root.DeadwallDistricts?.ringName?.(rank)||'Enceinte '+rank;
  const commanded=rank=>valid(rank)&&slot(rank).lead!==null&&closed(rank);
  const commandedRanks=()=>state.slots.flatMap((s,i)=>s.lead&&closed(i+1)?[i+1]:[]);
  const priorityOf=rank=>commanded(rank)?slot(rank).priority:NORMAL;
  const signature=()=>commandedRanks().length*R.signature;
  const inUse=()=>state.slots.some(s=>s.lead||RES.some(k=>s.reserve[k]>0))||state.garrison.some(Boolean)||IDS.some(id=>state.watch[id]);

  // ——— Personnes et postes ———
  const figures=()=>g.citizens218?.figures?.().filter(f=>f.kind)||[],known=id=>IDS.includes(id);
  const figure=id=>figures().find(f=>f.id===id);
  const fit=([kind,id])=>kind==='companion'?known(id)&&!g.companionWounds219?.sidelined?.(id):Boolean(figure(id));
  const leadName=([kind,id])=>kind==='companion'?PEOPLE[id].name:figure(id)?.name||names.get(id)||'une figure de la cité';
  function post(id){
   const at=state.slots.findIndex(s=>s.lead?.[0]==='companion'&&s.lead[1]===id);
   return at>=0?{kind:'lead',rank:at+1}:known(id)&&state.watch[id]?{kind:'watch',side:state.watch[id]}:null;
  }
  const posted=id=>post(id)!==null,sectorOf=id=>known(id)?state.watch[id]:null;
  function postLabel(id){const p=post(id);return!p?'':p.kind==='lead'?'responsable : '+ringName(p.rank).toLowerCase():'veille du secteur '+SIDES[p.side];}
  // Épreuve (§2.7) : pendant l'assaut en cours, une brèche ou une perte a touché le poste de ce compagnon.
  function trouble(id){
   const p=post(id);if(!p||g.phase!=='assault')return null;
   const hit=p.kind==='lead'?hits.rank.get(p.rank):hits.side.get(p.side);if(hit)return hit;
   return p.kind==='watch'&&nightLost(p.side)?{side:p.side,...where()}:null;
  }
  const trial=id=>trouble(id)!==null;
  const nightLost=side=>{const log=g.fallbackOrder?.nightLog?.();return Boolean(log&&log.wave===g.wave&&log.lost.includes(side));};
  const where=()=>{const core=g.core?.();return{x:core?.x,y:core?.y};};

  // ——— Conditions communes ———
  const no=reason=>({ok:false,reason}),yes=extra=>({ok:true,...extra}),check=reason=>reason?no(reason):yes();
  const AWAY='Les ordres de district se donnent sur place, dans D-17.',DEPOT='Décidez-le au dépôt de D-17, à pied et les mains libres.',SIEGE='Jamais de l’alerte à la fin de l’assaut.';
  function gate(){
   if(!active())return'Cette campagne a commencé avant les districts commandés.';
   if(!open())return'Les districts se commandent à partir de l’âge '+C.tierLabel(R.startAge)+'.';
   if(g.lastStand219?.suspended())return'Passation en cours : les ordres de district reprennent après la prochaine vague.';
   return g.expansions.canAct()&&!g.frontier?.active?.()&&!g.player.regionAbsent?'':AWAY;
  }
  const gateRank=rank=>!valid(rank)?'Aucun district de ce rang.':gate()||(closed(rank)?'':'Pas de district sans enceinte réellement fermée.');
  function atDepot(){
   const core=g.core();
   return Boolean(!g.expansions.busy('districtCommand219')&&!(g.player.reload>0)&&!g.selectedBuild&&!g.fieldcraft?.context?.().mounted&&!g.expeditions?.driving?.()&&core&&g.workerCanWorkAt(g.player,core,R.reach));
  }
  const done=(text,tone='good')=>{g.notify?.(text,tone);g.audio?.ui?.();g.save?.(false);return yes();};

  // ——— Responsable ———
  // Un compagnon prend un poste : apte, sans autre poste, sans entraînement en cours ; il quitte l'équipe de sortie.
  function companionReason(id,except){
   const p=post(id),name=PEOPLE[id].name;
   if(!fit(['companion',id]))return name+(g.companionWounds219.dead(id)?' est au registre des pertes.':' n’est pas en service.');
   if(p&&p.kind!==except)return name+' tient déjà un poste : '+postLabel(id)+'.';
   return g.companionsPack?.snapshot?.().training?.id===id?name+' est à l’entraînement.':'';
  }
  function detach(id){if(g.worldEvolution?.snapshot?.().companions.some(c=>c.id===id))g.worldEvolution.removeCompanion(id);}
  function leadQuote(rank,kind,id){
   const reason=gateRank(rank);if(reason)return no(reason);
   if(sieged())return no(SIEGE);
   if(kind===null)return slot(rank).lead?yes():no('Ce district n’a pas de responsable.');
   if(kind==='companion'&&known(id))return check(companionReason(id));
   if(kind!=='figure'||!figure(id))return no('Cette personne n’est pas disponible.');
   return state.slots.some(s=>s.lead?.[0]==='figure'&&s.lead[1]===id)?no(figure(id).name+' tient déjà un district.'):yes();
  }
  function setLead(rank,kind,id){
   const q=leadQuote(rank,kind,id);if(!q.ok)return q;
   const before=slot(rank).lead,old=before&&leadName(before);
   slot(rank).lead=kind===null?null:[kind,id];if(kind==='companion')detach(id);
   g.refreshMetrics?.(true);
   return kind===null?done(ringName(rank)+' : '+old+' quitte son poste. La réserve attend un responsable.','normal'):done(ringName(rank)+' : '+leadName([kind,id])+' en est responsable. Signature +'+R.signature+' tant que le district est commandé.');
  }
  // Personne suivante dans l'ordre : compagnons puis figures, en sautant qui n'est pas disponible.
  function nextLead(rank){
   if(!valid(rank))return null;
   const list=[...IDS.map(id=>['companion',id]),...figures().map(f=>['figure',f.id])],now=slot(rank).lead,at=now?list.findIndex(l=>l[0]===now[0]&&l[1]===now[1]):-1;
   for(let i=1;i<=list.length;i++){const l=list[(at+i)%list.length];if(leadQuote(rank,...l).ok)return{kind:l[0],id:l[1],name:leadName(l)};}
   return null;
  }
  function setPriority(rank,value){
   const reason=gateRank(rank);if(reason)return no(reason);
   if(!commanded(rank))return no('Nommez d’abord un responsable.');
   if(![1,2,3].includes(value)||value===slot(rank).priority)return no('Priorité inchangée.');
   slot(rank).priority=value;return done(ringName(rank)+' : priorité '+LEVELS[value]+'.');
  }

  // ——— Réserve ———
  function reserveQuote(rank,key){
   const reason=gateRank(rank);if(reason)return no(reason);
   if(!RES.includes(key))return no('Matériau inconnu.');
   if(!commanded(rank))return no('Nommez d’abord un responsable.');
   if(sieged())return no(SIEGE);
   const n=Math.min(Q.lot,Q.cap-slot(rank).reserve[key]);
   return !(n>0)?no('Réserve pleine : '+Q.cap+' au plus.'):(g.resources[key]||0)<n?no('Dépôt insuffisant.'):!atDepot()?no(DEPOT):yes({amount:n});
  }
  function stock(rank,key){
   const q=reserveQuote(rank,key);if(!q.ok)return q;const s=slot(rank);
   g.resources[key]-=q.amount;s.reserve[key]=Math.min(Q.cap,s.reserve[key]+q.amount);s.target[key]=Math.max(s.target[key],s.reserve[key]);
   return done(ringName(rank)+' : '+amount(q.amount)+' '+RES_NAMES[key]+' mis en réserve.');
  }
  // Rendre un lot reste possible sans responsable et enceinte ouverte : rien ne reste bloqué.
  function releaseQuote(rank,key){
   if(!valid(rank)||!RES.includes(key))return no('Réserve inconnue.');
   const reason=gate();if(reason)return no(reason);
   if(sieged())return no(SIEGE);
   const held=slot(rank).reserve[key],n=Math.min(Q.lot,held,g.storage-(g.resources[key]||0));
   return !(held>0||slot(rank).target[key]>0)?no('Réserve vide.'):held>0&&!(n>0)?no('Dépôt plein : la réserve reste en place.'):!atDepot()?no(DEPOT):yes({amount:n});
  }
  function release(rank,key){
   const q=releaseQuote(rank,key);if(!q.ok)return q;const s=slot(rank);
   s.reserve[key]-=q.amount;g.resources[key]+=q.amount;s.target[key]=s.reserve[key];
   return done(ringName(rank)+' : '+amount(q.amount)+' '+RES_NAMES[key]+' rendu au dépôt.');
  }
  function empty(rank){const s=slot(rank),out=s.reserve;s.reserve=none();s.target=none();return out;}
  // Secteur perdu ou sacrifié : la réserve du district est remise entière à l'appelant ; rien n'est créé.
  const withdraw=rank=>active()&&valid(rank)?empty(rank):null;
  // Grand dépôt détruit : toutes les réserves sont perdues d'un coup. Rend le total perdu.
  function forfeit(){const lost=none();if(active())for(let rank=1;rank<=SLOTS;rank++){const out=empty(rank);for(const k of RES)lost[k]+=out[k];}return lost;}
  // Rang du district d'un bâtiment : l'enceinte dont il est un ouvrage, sinon la plus intérieure qui le contient.
  function rankOf(b){
   const list=rings();
   if(map?.list!==list){map={list,works:new Map()};for(const ring of list)for(const w of ring.works)map.works.set(w.id,ring.rank);}
   return map.works.get(b.id)||list.find(ring=>ring.contains(b))?.rank||0;
  }
  // Le temps d'un appel, le dépôt voit aussi la réserve du district ; ce qui est dépensé sort d'abord de la réserve.
  function withReserve(b,run){
   if(!open()||!b||!(b.health<b.maxHealth)||!state.slots.some(s=>s.lead))return run();
   const rank=rankOf(b);if(!commanded(rank))return run();
   const pool=[slot(rank).reserve];
   if(g.greatWorks219?.pooled?.())for(const other of commandedRanks())if(other!==rank)pool.push(slot(other).reserve);
   const used=RES.map(k=>({k,before:g.resources[k]||0,lent:pool.reduce((n,r)=>n+r[k],0)})).filter(u=>u.lent>0);
   for(const u of used)g.resources[u.k]=u.before+u.lent;
   try{return run();}
   finally{for(const {k,before,lent} of used){
    let spent=Math.max(0,before+lent-g.resources[k]);
    for(const r of pool){const n=Math.min(r[k],spent);r[k]-=n;spent-=n;}
    g.resources[k]=Math.max(0,before-spent);
   }}
  }
  // Au calme, un lot à la fois : le district commandé le plus prioritaire dont la réserve est entamée est servi d'abord.
  function resupply(){
   if(g.lastStand219?.suspended())return;
   for(const rank of commandedRanks().sort((a,b)=>slot(b).priority-slot(a).priority||a-b)){
    const s=slot(rank);let moved=false;
    for(const k of RES){
     const missing=s.target[k]-s.reserve[k],n=Math.min(Q.lot,missing,(g.resources[k]||0)-Q.keep);if(!(n>0))continue;
     g.resources[k]-=n;s.reserve[k]=Math.min(s.target[k],s.reserve[k]+n);moved=true;
    }
    if(moved)return;
   }
  }
  // Ordre de service des ingénieurs, après la priorité donnée à la structure ; à égalité, un côté veillé passe devant.
  const sideOf=b=>{const core=g.core?.(),f=root.DeadwallBattlefield?.direction||root.DeadwallFallbackOrder?.sideOf;return core&&f?f(core,b):null;};
  function serve(b){
   if(!open()||!inUse()||g.lastStand219?.suspended())return NORMAL;
   const side=IDS.some(id=>state.watch[id])?sideOf(b):null;
   return priorityOf(rankOf(b))+(side&&IDS.some(id=>state.watch[id]===side)?.5:0);
  }

  // ——— Garnison ———
  const troops=squad=>g.units.filter(u=>u.kind==='soldier'&&!u.dead&&u.health>0&&u.squad===squad).length,squadName=i=>'Section '+C.SQUAD_RULES.labels[i];
  // Point tenu : la case libre du district la plus proche d'une porte de son enceinte, à défaut d'un ouvrage ; une porte par section.
  const station=(rank,squad)=>stationIn(rings()[rank-1],rings()[rank-2],squad);
  function stationIn(ring,inner,squad){
   const T=root.DeadwallTactics,near=R.stationTiles;if(!ring||!T)return null;
   const anchors=ring.gates.length?ring.gates:ring.works,turn=squad%Math.max(1,anchors.length);
   for(const work of [...anchors.slice(turn),...anchors.slice(0,turn)]){
    const f=T.footprint(work);let best=null,far=Infinity;
    for(let y=f.y-near;y<f.y+f.height+near;y++)for(let x=f.x-near;x<f.x+f.width+near;x++){
     const p={x:(x+.5)*C.TILE,y:(y+.5)*C.TILE},d=(p.x-work.x)**2+(p.y-work.y)**2;
     // Un pas en retrait de la porte : la garnison couvre le passage sans le boucher.
     if(d>=far||d<(2*C.TILE)**2||!ring.contains(p)||inner?.contains(p)||g.world.atCell(x,y)||!g.squadRallyStatus(p).ok)continue;
     best=p;far=d;
    }
    if(best)return best;
   }
   return null;
  }
  function take(squad,rank){
   const p=station(rank,squad);if(!p)return false;
   placing=true;try{return g.setSquadRally(squad,p);}finally{placing=false;}
  }
  function setGarrison(squad,rank){
   if(!Number.isInteger(squad)||squad<0||squad>=SQUADS)return no('Section inconnue.');
   if(rank===0){
    const reason=gate();if(reason)return no(reason);if(!state.garrison[squad])return no('Cette section n’est affectée à aucun district.');
    state.garrison[squad]=0;return done(squadName(squad)+' : garnison levée. Elle reste sur place, à vos ordres.','normal');
   }
   const reason=gateRank(rank);if(reason)return no(reason);
   if(!commanded(rank))return no('Nommez d’abord un responsable.');
   if(state.garrison[squad]===rank)return no('Section déjà affectée à ce district.');
   if(!troops(squad))return no('Aucun fusilier dans cette section.');
   if(g.fallbackOrder?.status?.().mode)return no('Un repli est en cours : levez-le d’abord.');
   if(!take(squad,rank))return no('Aucun point libre à tenir dans ce district.');
   state.garrison[squad]=rank;return done(squadName(squad)+' tient garnison : '+ringName(rank).toLowerCase()+'. Aucune poursuite.');
  }
  // Après un repli, les garnisons regagnent leur district au calme ; jamais tant qu'un repli reste en vigueur.
  function returnToPosts(){
   if(sieged()){recall=true;return;}
   if(!recall||g.lastStand219?.suspended()||g.phase!=='calm'||!g.canCommandSquads()||g.fallbackOrder?.status?.().mode)return;
   recall=false;const groups=g.ensureSquads().groups;
   state.garrison.forEach((rank,squad)=>{if(rank&&closed(rank)&&groups[squad].order==='retreat'&&troops(squad))take(squad,rank);});
  }
  const fallbackNote=()=>open()&&state.garrison.some(Boolean)?'Les garnisons suivent un ordre de repli comme les autres sections ; au calme, repli levé, elles regagnent leur district.':'';

  // ——— Veille et Choix ———
  const watcher=side=>IDS.find(id=>state.watch[id]===side);
  // Le compagnon propose une fois, quand il porte assez de marques ; la réponse est définitive.
  function choiceQuote(id){
   if(!known(id))return no('Compagnon inconnu.');
   const reason=gate();if(reason)return no(reason);
   return state.choice[id]==='offered'?g.companionWounds219?.dead?.(id)?no(PEOPLE[id].name+' est au registre des pertes.'):yes():no(state.choice[id]?'Décision déjà prise.':PEOPLE[id].name+' n’a rien demandé.');
  }
  function sideReason(id,side){return !Object.hasOwn(SIDES,side)?'Secteur inconnu.':sieged()?SIEGE:companionReason(id,'watch')||(watcher(side)?'Secteur déjà veillé par '+PEOPLE[watcher(side)].name+'.':'');}
  function entrustQuote(id,side){const q=choiceQuote(id);if(!q.ok)return q;return check(sideReason(id,side));}
  const reply=(id,choice)=>PEOPLE[id].name+' : « '+R.replies[id][choice]+' »';
  function entrust(id,side){
   const q=entrustQuote(id,side);if(!q.ok)return q;
   state.choice[id]='entrust';state.watch[id]=side;detach(id);
   return done('Secteur '+SIDES[side]+' confié. '+reply(id,'entrust'));
  }
  function keep(id){const q=choiceQuote(id);if(!q.ok)return q;state.choice[id]='keep';return done(reply(id,'keep'));}
  // Un compagnon à qui la veille a été confiée change de secteur, ou la quitte (`null`) pour redevenir disponible.
  function setWatch(id,side){
   if(!known(id))return no('Compagnon inconnu.');
   const reason=gate();if(reason)return no(reason);
   if(state.choice[id]!=='entrust')return no('Aucune veille ne lui a été confiée.');
   if(side===null){if(!state.watch[id])return no(PEOPLE[id].name+' ne veille aucun secteur.');if(sieged())return no(SIEGE);}
   else{const r=sideReason(id,side);if(r)return no(r);}
   state.watch[id]=side;return done(PEOPLE[id].name+(side?' veille le secteur '+SIDES[side]+'.':' quitte la veille et redevient disponible.'),'normal');
  }

  // ——— Suivi ———
  function watchPeople(){
   for(const f of figures())names.set(f.id,f.name);
   for(let rank=1;rank<=SLOTS;rank++){
    const s=slot(rank);if(!s.lead||fit(s.lead))continue;
    const name=leadName(s.lead);s.lead=null;g.refreshMetrics?.(true);
    g.notify?.('Poste vacant : '+ringName(rank).toLowerCase()+' n’a plus de responsable ('+name+'). Sa réserve attend un remplaçant.','danger');g.save?.(false);
   }
   for(const id of IDS){
    if(state.watch[id]&&!fit(['companion',id])){const side=state.watch[id];state.watch[id]=null;g.notify?.('Veille interrompue : secteur '+SIDES[side]+', '+PEOPLE[id].name+' n’est plus en service.','danger');g.save?.(false);}
    if(state.choice[id]===null&&g.companionWounds219?.active?.()&&g.companionWounds219.marks(id)>=R.choice.marks&&!g.companionWounds219.dead(id)){
     state.choice[id]='offered';g.notify?.(PEOPLE[id].name+' propose de rester veiller un secteur. Répondez dans la fiche « Districts commandés » des opérations.');g.save?.(false);
    }
   }
  }
  // Brèches de la nuit, rattachées au rang que l'ouvrage avait avant de tomber : l'enceinte rompue n'est plus au relevé.
  function watchBreaches(){
   if(!sieged()){walls.clear();hits.rank.clear();hits.side.clear();}
   const list=g.fallbackOrder?.breachList?.()||[];
   if(seen)for(const b of list)if(!seen.has(b.id)){
    const c=b.cells,hit={side:b.side,x:(c.x+c.width/2)*C.TILE,y:(c.y+c.height/2)*C.TILE};
    hits.side.set(b.side,hit);if(walls.has(b.id))hits.rank.set(walls.get(b.id),hit);
   }
   seen=new Set(list.map(b=>b.id));
   for(const ring of rings())for(const w of ring.works)if(!walls.has(w.id))walls.set(w.id,ring.rank);
   // Un compagnon posté tombe quand son côté est perdu : ligne ouverte et infectés entrés. Écarté, il n'est plus posté.
   for(const id of IDS){const hit=trouble(id);if(hit&&nightLost(hit.side))g.companionWounds219?.wound?.(id,{domain:'local',x:hit.x,y:hit.y});}
  }
  function tick(dt){
   if(!open()||!(dt>0)||!Number.isFinite(dt)||g.state!=='playing'||g.paused||g.gameOver)return;
   if(g.phase==='calm'){supply+=dt;if(supply>=Q.seconds){supply=0;resupply();}}else supply=0;
   clock+=dt;if(clock<CHECK_SECONDS)return;clock=0;
   watchBreaches();watchPeople();returnToPosts();
  }

  // ——— Lecture ———
  const bagText=(bag,full)=>RES.filter(k=>bag[k]>0||full?.[k]>0).map(k=>amount(bag[k])+(full&&full[k]>bag[k]?' / '+amount(full[k]):'')+' '+RES_NAMES[k]).join(', ');
  // Une ligne par district, pour le carnet (src/districts.js) et la fiche. Vide sans responsable ni réserve.
  function line(rank){
   if(!open()||!valid(rank))return'';
   const s=slot(rank),bag=bagText(s.reserve,s.target),held=state.garrison.flatMap((r,i)=>r===rank?[C.SQUAD_RULES.labels[i]]:[]);
   if(!s.lead&&!bag&&!held.length)return'';
   return(s.lead?'responsable : '+leadName(s.lead)+' · priorité '+LEVELS[s.priority]:'sans responsable')+(held.length?' · garnison '+held.join(', '):'')+' · réserve '+(bag||'vide')+(closed(rank)?'':' · enceinte ouverte, commandement suspendu');
  }
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant les districts commandés. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[{label:'Districts commandés',value:'Sans objet.'}]};
   if(!open())return{summary:'Une enceinte fermée devient un district à commander à partir de l’âge '+C.tierLabel(R.startAge)+'.',rows:[{label:'Districts commandés',value:'Aucun avant cet âge.'}]};
   const list=rings().filter(r=>valid(r.rank)),ranks=commandedRanks(),rows=[
    {label:'Règle',value:'Un district demande une enceinte réellement fermée et un responsable, compagnon ou figure nommée. Un compagnon en poste ne sort plus ; il tombe si son côté est perdu.'},
    {label:'Prix',value:'Signature +'+R.signature+' par district commandé, ici +'+signature()+'. Les réserves sont retirées du dépôt commun.'}];
   for(let rank=1;rank<=SLOTS;rank++)if(rank<=list.length||line(rank))rows.push({label:ringName(rank),value:line(rank)||'sans responsable · réserve vide'});
   rows.push({label:'Réserve',value:'Lots de '+Q.lot+', '+Q.cap+' au plus par matériau et par district. Elle ne sert qu’aux réparations de son district par les ingénieurs. Au calme, le dépôt la recomplète par ordre de priorité et garde '+Q.keep+' de chaque matériau.'+(g.greatWorks219?.pooled?.()?' Grand dépôt : les réserves des districts commandés sont mises en commun.':'')});
   for(const id of IDS)if(posted(id)||state.choice[id])rows.push({label:PEOPLE[id].name,value:(postLabel(id)||(state.choice[id]==='offered'?'propose de veiller un secteur':'sans poste'))+(R.replies[id][state.choice[id]]?' · « '+R.replies[id][state.choice[id]]+' »':'')});
   return{summary:!list.length?'Aucune enceinte fermée autour du centre : aucun district à commander.':ranks.length?ranks.length+' district'+(ranks.length>1?'s commandés':' commandé')+' sur '+list.length+'.':'Aucun district commandé. Nommez un responsable pour ouvrir une réserve et affecter une garnison.',rows};
  }
  function actions(){
   if(!open())return[];const out=[],add=(id,label,q,description,run)=>out.push({id,label,description,disabled:!q.ok,reason:q.reason||'',run});
   const list=rings().map(r=>r.rank).filter(valid);
   for(const id of IDS){
    const name=PEOPLE[id].name;
    if(state.choice[id]==='offered'){
     for(const side of Object.keys(SIDES))add('entrust-'+id+'-'+side,'Confier le secteur '+SIDES[side]+' à '+name,entrustQuote(id,side),name+' reste à D-17 : les ingénieurs servent ce côté d’abord, à priorité égale.',()=>entrust(id,side));
     add('keep-'+id,'Garder '+name+' à vos côtés',choiceQuote(id),'Décision définitive : la proposition ne revient pas.',()=>keep(id));
    }else if(state.choice[id]==='entrust'&&(!posted(id)||state.watch[id])){
     for(const side of Object.keys(SIDES))if(state.watch[id]!==side)add('watch-'+id+'-'+side,name+' : veiller le secteur '+SIDES[side],check(gate()||sideReason(id,side)),'Un seul veilleur par secteur.',()=>setWatch(id,side));
     if(state.watch[id])add('unwatch-'+id,name+' : quitter la veille',check(gate()||(sieged()?SIEGE:'')),name+' redevient disponible pour une sortie ou un district.',()=>setWatch(id,null));
    }
   }
   for(let rank=1;rank<=SLOTS;rank++){
    const s=slot(rank),name=ringName(rank),here=list.includes(rank);
    if(here){
     const next=nextLead(rank);
     add('lead-'+rank,name+' · nommer '+(next?next.name:'un responsable'),next?yes():no(gateRank(rank)||(sieged()?SIEGE:'Personne de disponible.')),'Le même bouton passe à la personne suivante. Signature +'+R.signature+' tant que le district est commandé.',()=>{const n=nextLead(rank);return n?setLead(rank,n.kind,n.id):no('Personne de disponible.');});
     if(s.lead){
      add('dismiss-'+rank,name+' · relever '+leadName(s.lead),leadQuote(rank,null),'La réserve et la garnison restent en place.',()=>setLead(rank,null));
      const up=s.priority%3+1;add('priority-'+rank,name+' · priorité '+LEVELS[up],check(gateRank(rank)),'Actuelle : '+LEVELS[s.priority]+'. Ordre des ingénieurs et du ravitaillement.',()=>setPriority(rank,up));
      for(const k of RES)add('stock-'+rank+'-'+k,name+' · mettre '+Q.lot+' '+RES_NAMES[k]+' en réserve',reserveQuote(rank,k),'Retiré du dépôt commun.',()=>stock(rank,k));
      for(let i=0;i<SQUADS;i++)if(state.garrison[i]!==rank)add('garrison-'+rank+'-'+i,name+' · garnison '+C.SQUAD_RULES.labels[i],check(gateRank(rank)||(troops(i)?'':'Aucun fusilier dans cette section.')),'La section tient un point près d’une porte, sans poursuite. Un autre ralliement lève la garnison.',()=>setGarrison(i,rank));
     }
    }
    for(const k of RES)if(s.reserve[k]>0||s.target[k]>0)add('release-'+rank+'-'+k,name+' · rendre '+RES_NAMES[k]+' au dépôt',releaseQuote(rank,k),'Un lot de '+Q.lot+' au plus, dans la limite du stockage. La réserve n’est plus recomplétée au-delà.',()=>release(rank,k));
   }
   state.garrison.forEach((rank,i)=>{if(rank)add('ungarrison-'+i,squadName(i)+' · lever la garnison',check(gate()),'Affectée : '+ringName(rank).toLowerCase()+'.',()=>setGarrison(i,0));});
   return out;
  }

  // ——— Branchements ———
  const wrap=(name,fn)=>{const old=g[name];if(typeof old==='function')g[name]=function(...args){return fn.call(this,old.bind(this),...args);};};
  wrap('engineerTargetValid',(old,u,b)=>withReserve(b,()=>old(u,b)));
  wrap('repairWithEngineer',(old,u,b,...rest)=>withReserve(b,()=>old(u,b,...rest)));
  wrap('refreshMetrics',function(old,...args){const result=old(...args);if(open()&&Number.isFinite(this.signature))this.signature+=signature();return result;});
  wrap('update',(old,dt,...rest)=>{const result=old(dt,...rest);tick(dt);return result;});
  // Un ralliement donné par le Commandant reprend la section : sa garnison est levée.
  wrap('setSquadRally',(old,index,point)=>{const result=old(index,point);if(result&&!placing)for(let i=0;i<SQUADS;i++)if(index===null||index===i)state.garrison[i]=0;return result;});
  if(g.citadel?.isHolding){const old=g.citadel;g.citadel=Object.freeze({...old,isHolding:u=>active()&&state.garrison[u?.squad]>0||old.isHolding(u)});}
  const evolution=g.worldEvolution;
  if(evolution?.assignCompanion)g.worldEvolution=Object.freeze({...evolution,assignCompanion(id){
   if(!posted(id))return evolution.assignCompanion(id);
   g.notify?.(PEOPLE[id].name+' tient un poste à D-17 ('+postLabel(id)+') : relevez-le d’abord.','danger');return false;
  }});
  const api=Object.freeze({forfeit,active,inUse,posted,commanded,sectorOf,trial,post,postLabel,fallbackNote,line,withdraw,priority:priorityOf,serve,signature,
   reserve:rank=>valid(rank)?{...slot(rank).reserve}:null,lead:rank=>{const lead=valid(rank)?slot(rank).lead:null;return lead?{kind:lead[0],id:lead[1],name:leadName(lead)}:null;},garrison:()=>[...state.garrison],
   leadQuote,setLead,nextLead,setPriority,reserveQuote,stock,releaseQuote,release,setGarrison,setWatch,stationIn,choiceQuote,entrustQuote,entrust,keep,tick,overview,actions,snapshot:()=>validate(state)});
  g.districtCommand219=api;
  g.expansions.register({id:'districtCommand219',title:'Districts commandés',overview,actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({RULES:R,IDS,SLOTS,initial,fresh,validate,install});root.DeadwallDistrictCommand219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
