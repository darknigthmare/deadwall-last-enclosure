/* Lois de cité, suite (docs/GAME_BIBLE.md §8.5), pour les NOUVELLES campagnes seulement. Huit lois de plus, promulguées comme
   celles de src/city-laws217.js : au dépôt, même plafond compté ensemble, même délai, jamais de l'alerte à la fin de l'assaut.
   - Conscription : de l'alerte à la fin de l'assaut, les ouvriers tirent au point de ralliement ; la production s'arrête.
   - Quarantaine des arrivants : tout arrivant est isolé un temps, un lit vide à côté du sien ; mort isolé, il ne se relève pas.
   - Portes closes : plus personne n'entre ; les refoulés meurent devant les murs et grossissent la horde suivante.
   - Expulsion des mordus : aucun corps ne reste dans les murs ; tout blessé d'un infecté est chassé après l'assaut.
   - Justice expéditive : un barrage des Rouleurs sur deux est prévenu ; ils restent hostiles pour de bon, les exécutés
     rejoignent la horde, un compagnon de l'équipe cesse de sortir.
   - Garde des morts : des habitants veillent chaque corps, qui ne se relèvera pas.
   - Extinction des feux : la cité se voit moins ; de l'alerte à la fin de l'assaut, lampes, logements et ateliers sont coupés et
     les tireurs repèrent de moins loin. Seulement là où la signature n'a pas de plafond (src/balance217.js).
   - Travail forcé des ralliés : adultes des factions ralliées désarmés et mis à l'ouvrage ; ils s'enfuient ou sabotent, le moral
     baisse, les voisins libres rompent. Les Enfants du Préau ne sont pas des unités : la loi ne les atteint jamais.
   État v1 : campagne commencée avant ces deux dernières lois ; elle garde les six siennes et n'est pas convertie.
   « Mordu » veut dire blessé par un infecté, rien de plus : aucune contagion (§2.4), l'étiquette tombe avec la guérison.
   Ce module ne crée aucune ressource. Abroger ne rend rien : ni les morts, ni les partis, ni la paix avec les Rouleurs. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),U=need('DeadwallUnitRemains218','./unit-remains218.js'),R=C.CityLaws219Rules,L=C.CityLaws217Rules;
 const IDS_V1=['conscription','quarantine','closedGates','expulsion','justice','deathWatch'],IDS=[...IDS_V1,'lightsOut','forcedLabour'];
 const NAMES={conscription:'Conscription',quarantine:'Quarantaine des arrivants',closedGates:'Portes closes',expulsion:'Expulsion des mordus',justice:'Justice expéditive',deathWatch:'Garde des morts',lightsOut:'Extinction des feux',forcedLabour:'Travail forcé des ralliés'};
 const KEYS_V1=['version','active','laws','bitten','held','outside','refusal','feud','objector','toll'],KEYS=[...KEYS_V1,'rallied','stirred'],TOLL_V1=['armed','refused','expelled','executed','watched'],TOLL=[...TOLL_V1,'fled','sabotaged'];
 const FACTIONS=C.Factions219Rules.pool,MAX_RALLIED=64;
 const PEOPLE=C.WorldEvolution.RULES.companions,WHY={quarantine:R.quarantine.seconds,deathWatch:R.deathWatch.seconds},MAX=1e6,MAX_ID=0x7ffffffe,MAX_LIST=10000,HEALED=.01;
 const CLOSED='Portes closes : la loi interdit d’accueillir qui que ce soit.';
 function initial(){return{version:2,active:false,laws:Object.fromEntries(IDS.map(id=>[id,{on:false,wait:0,shown:false}])),bitten:[],held:[],outside:0,refusal:0,feud:false,objector:null,toll:Object.fromEntries(TOLL.map(k=>[k,0])),rallied:[],stirred:0};}
 const fresh=()=>({...initial(),active:true});
 const span=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max,whole=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 const shaped=(v,keys)=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Lois de cité 219 invalides.');};
  const old=raw?.version===1,ids=old?IDS_V1:IDS,toll=old?TOLL_V1:TOLL;
  if(!shaped(raw,old?KEYS_V1:KEYS)||!old&&raw.version!==2||typeof raw.active!=='boolean'||!shaped(raw.laws,ids)||!shaped(raw.toll,toll)||typeof raw.feud!=='boolean'
   ||!whole(raw.outside,0,MAX)||!span(raw.refusal,R.expulsion.refusalSeconds)||raw.objector!==null&&!Object.hasOwn(PEOPLE,raw.objector)||toll.some(k=>!whole(raw.toll[k],0,MAX)))bad();
  const out={version:raw.version,active:raw.active,laws:{},bitten:[],held:[],outside:raw.outside,refusal:raw.refusal,feud:raw.feud,objector:raw.objector,toll:{...raw.toll}};
  for(const id of ids){const l=raw.laws[id];if(!shaped(l,['on','wait','shown'])||typeof l.on!=='boolean'||!span(l.wait,L.delaySeconds)||typeof l.shown!=='boolean'||l.shown&&!l.on)bad();out.laws[id]={...l};}
  for(const key of ['bitten','held']){
   const ids=new Set();if(!Array.isArray(raw[key])||raw[key].length>MAX_LIST)bad();
   for(const e of raw[key]){
    if(!shaped(e,key==='held'?['id','why','left','x','y']:['id','left'])||!whole(e.id,1,MAX_ID)||ids.has(e.id))bad();
    if(key==='bitten'?!span(e.left,R.arrivals.seconds):!Object.hasOwn(WHY,e.why)||!span(e.left,WHY[e.why])||!span(e.x,MAX)||!span(e.y,MAX))bad();
    ids.add(e.id);out[key].push({...e});
   }
  }
  if(!old){
   const seen=new Set();if(!Array.isArray(raw.rallied)||raw.rallied.length>MAX_RALLIED||!whole(raw.stirred,0,MAX))bad();
   out.rallied=raw.rallied.map(r=>{if(!shaped(r,['id','from','kind'])||!whole(r.id,1,MAX_ID)||seen.has(r.id)||!FACTIONS.includes(r.from)||!['worker','soldier'].includes(r.kind))bad();seen.add(r.id);return{...r};});
   out.stirred=raw.stirred;
  }
  // Un opposant suppose la loi en vigueur, et la loi une rupture ; une campagne inactive ne porte rien.
  if(raw.objector!==null&&!raw.laws.justice.on||raw.laws.justice.on&&!raw.feud)bad();
  // Une campagne inactive ne porte rien ; écrite avant les deux dernières lois, elle prend simplement la forme actuelle.
  if(!raw.active){const model=initial();if(JSON.stringify({...out,laws:{...model.laws,...out.laws},toll:{...model.toll,...out.toll},rallied:out.rallied||[],stirred:out.stirred||0,version:2})!==JSON.stringify({...model}))bad();return model;}
  return out;
 }
 const known=state=>IDS.filter(id=>state.laws[id]);
 const engaged=state=>known(state).filter(id=>state.laws[id].on!==(state.laws[id].wait>0)).length;
 // Tirage hors de tout flux de simulation : graine, numéro, sel.
 const roll=(seed,id,salt)=>U.hash(seed,id,'lois219:'+salt)/4294967296;
 const percent=n=>Math.round(n*100)+' %',amount=n=>(Math.round(n*10)/10).toLocaleString('fr-FR'),many=(n,one,several)=>n+' '+(n>1?several:one);
 const TERMS={
  conscription:{effect:'de l’alerte à la fin de l’assaut, les ouvriers sans affectation tirent au point de ralliement (une munition par coup)',price:'production et chantiers d’ouvrier arrêtés pendant ce temps ; des civils meurent en première ligne',
   on:'à la prochaine alerte, les ouvriers prendront les armes.',gone:'les ouvriers gardent leurs outils pendant l’assaut.'},
  quarantine:{effect:'tout arrivant est isolé '+C.formatTime(R.quarantine.seconds)+' ; s’il meurt de ses blessures pendant l’isolement, il ne se relève pas',price:'accueil retardé d’autant, '+many(R.quarantine.emptyBeds,'logement vide','logements vides')+' de plus par isolé',
   on:'les arrivants attendront à l’écart avant de rejoindre la cité.',gone:'les arrivants rejoignent la cité aussitôt.'},
  closedGates:{effect:'plus aucune bouche ni aucun logement de plus',price:'la cité ne grandit plus, recrutement compris ; à chaque venue, '+R.closedGates.min+' à '+R.closedGates.max+' refoulés meurent devant les murs et s’ajoutent à la horde suivante',
   on:'la cité n’accueille plus personne.',gone:'la cité accueille de nouveau. Les refoulés sont morts.'},
  expulsion:{effect:'aucun mort ne se relève dans les murs : les corps sont sortis aussitôt',price:'après chaque assaut, tout blessé d’un infecté est chassé, soignable ou non ; moral −'+amount(R.expulsion.morale)+' par expulsé ; un secouriste peut refuser et entraîner l’arrêt des soins',
   on:'les blessés mordus devront partir.',gone:'les blessés mordus peuvent rester. Les expulsés ne reviennent pas.'},
  justice:{effect:'un barrage des Rouleurs sur '+R.justice.every+' est prévenu',price:'Rouleurs hostiles pour de bon, même après abrogation ; '+R.justice.executed+' exécutés à chaque fois, qui se relèvent et rejoignent la horde suivante ; un compagnon peut cesser de sortir',
   on:'les Rouleurs pris seront exécutés. Ils ne traiteront plus jamais avec D-17.',gone:'les exécutions cessent. Les Rouleurs restent hostiles.'},
  deathWatch:{effect:'aucun corps veillé ne se relève',price:many(R.deathWatch.watchers,'habitant immobilisé','habitants immobilisés')+' '+C.formatTime(R.deathWatch.seconds)+' par mort, ni travail ni tir',
   on:'chaque mort sera veillé jusqu’à certitude.',gone:'les morts ne sont plus veillés.'},
  lightsOut:{effect:'signature propre à la cité −'+percent(R.lightsOut.share)+' (bâtiments, population, courant), donc moins d’infectés ; les ouvrages et les feux de corps se voient toujours',price:'de l’alerte à la fin de l’assaut, toute production arrêtée, lampadaires, projecteurs, logements et ateliers sans courant ; tourelles et fusiliers repèrent à '+percent(R.lightsOut.sight)+' de leur portée, et une nuit noire se tient sans projecteur',
   on:'à la prochaine alerte, la cité s’éteindra.',gone:'les lampes se rallument. La cité se voit de nouveau de loin.'},
  forcedLabour:{effect:'les adultes des factions ralliées travaillent comme ouvriers, cadence ×'+amount(R.forcedLabour.pace)+' ; ni les réfugiés, ni les Enfants du Préau',price:'ils sont désarmés ; moral −'+amount(R.forcedLabour.morale*60)+' par minute ; chaque matin, '+Math.round(R.forcedLabour.flight*100)+' chances sur 100 que l’un d’eux s’enfuie et '+Math.round(R.forcedLabour.sabotage*100)+' qu’une installation soit sabotée ; toute entente avec les voisins libres rompue, aucune confiance regagnée tant que la loi dure',
   on:'les ralliés rendent leurs armes et prennent des outils. Les voisins l’apprendront.',gone:'les ralliés reprennent leur place. Ceux qui sont partis ne reviennent pas, la confiance des voisins non plus.'}
 };
 function install(g){
  if(g.cityLaws219)return g.cityLaws219;if(!g.expansions||!g.cityLaws217)throw Error('Installer les lois de cité 217 avant leur suite.');
  let state=initial();
  const active=()=>state.active,open=()=>active()&&g.cityLaws217.open(),inForce=id=>open()&&state.laws[id]?.on===true;
  const sieged=()=>g.phase==='warning'||g.phase==='assault',live=u=>Boolean(u&&!u.dead&&u.health>0),seed=()=>g.world?.seed??0;
  const count=(key,n=1)=>{state.toll[key]=Math.min(MAX,state.toll[key]+n);},unit=id=>g.units.find(u=>u.id===id);
  const title=u=>(C.SURVIVORS[u.kind]?.name||'survivant').toLowerCase(),assigned=u=>Boolean(g.cityWater215?.assigned?.(u));
  const held=u=>state.held.find(h=>h.id===u.id),lastWorker=u=>u.kind==='worker'&&g.units.filter(o=>live(o)&&o.kind==='worker').length<=1;
  // --- Extinction des feux. La signature n'est lue qu'au plan de la vague de nuit : la part retirée vaut dès que la loi est en vigueur. ---
  let engine=0;
  const unlit=()=>inForce('lightsOut'),dark=()=>unlit()&&sieged(),uncapped=()=>g.balance217?.curveName?.()==='open';
  // Loi que cette campagne peut appliquer un jour, quel que soit l'âge atteint.
  const offers=id=>Boolean(active()&&state.laws[id])&&(id!=='lightsOut'||uncapped());
  // Part propre à la cité, passée par `refreshMetrics` ; les ouvrages, les feux de corps et les districts s'ajoutent après.
  function dim(n){engine=n;return unlit()?n*(1-R.lightsOut.share):n;}
  const dimmed=()=>unlit()?engine*R.lightsOut.share:0;
  const armedPost=b=>b.type==='core'||b.type==='clinic'||b.def.range>0||b.def.medicalRadius>0;
  // Éteint : aucune lueur, sauf au dépôt, aux soins et aux postes de tir. Coupé : lampes, logements et ateliers ne prennent plus de courant.
  const darkens=b=>dark()&&b.def.light>0&&!armedPost(b);
  const cuts=b=>dark()&&!armedPost(b)&&Boolean(b.def.production||b.type==='perimeterLight'||b.def.urbanKind==='lamp'||b.def.urbanKind==='housing');
  // Effectif de la prochaine vague avec et sans la loi, lu dans le plan du moteur (src/siege-readout.js).
  function forecast(){
   const E=root.DeadwallSiegeReadout?.hordeEffect;if(!E)return null;
   const loud=g.signature+dimmed(),total=signature=>E(C,Object.create(g,{signature:{value:signature}})).actual;
   return{signature:engine*R.lightsOut.share,without:total(loud),with:total(Math.max(0,loud-engine*R.lightsOut.share))};
  }
  // --- Travail forcé des ralliés. ---
  const rallied=()=>(state.rallied||[]).map(r=>({r,u:unit(r.id)})).filter(e=>live(e.u)),forced=()=>inForce('forcedLabour');
  // Personnes d'une faction qui vient de se rallier.
  function enroll(from,units){
   if(!active()||!state.rallied||!FACTIONS.includes(from))return;
   for(const u of units)if(live(u)&&['worker','soldier'].includes(u.kind)&&state.rallied.length<MAX_RALLIED&&!state.rallied.some(r=>r.id===u.id))state.rallied.push({id:u.id,from,kind:u.kind});
  }
  const busy=u=>assigned(u)||u.regionAbsent||Boolean(held(u));
  // Outils ou fusil : le métier suit la loi, jamais pendant l'assaut ni en cours d'affectation. La part de santé est gardée.
  function employ(){
   for(const {r,u}of rallied()){
    const kind=forced()?'worker':r.kind,d=C.SURVIVORS[kind];
    if(u.kind===kind||busy(u)||kind!=='worker'&&(lastWorker(u)||!g.friendlyPositionClear({radius:d.radius},u.x,u.y)))continue;
    Object.assign(u,{kind,health:Math.max(.01,u.health/u.maxHealth*d.health),maxHealth:d.health,radius:d.radius,speed:d.speed,state:'idle',think:0,targetNode:-1,targetBuilding:-1,targetUnit:-1,navigation:null,supportActive:false,squad:null,carry:0,carryType:null,fireCooldown:0});
    g.ensureSquads?.();
   }
  }
  const labours=u=>forced()&&u.kind==='worker'&&state.rallied.some(r=>r.id===u.id),pace=u=>labours(u)?R.forcedLabour.pace:1;
  // Un acte au plus par matin : fuite, sabotage, ou rien.
  function stir(){
   if(g.phase!=='calm'||g.wave<=state.stirred)return;
   state.stirred=g.wave;const P=R.forcedLabour,crew=rallied().map(e=>e.u).filter(u=>labours(u)&&!busy(u)&&!lastWorker(u));if(!crew.length)return;
   const x=roll(seed(),g.wave,'revolte'),pick=list=>list[Math.floor(roll(seed(),g.wave,'choix')*list.length)];
   if(x<P.flight){
    const u=pick(crew);u.dead=true;u.health=0;u.supportActive=false;count('fled');
    g.notify?.('Un rallié contraint a manqué l’appel. Son lit est froid, ses outils sont rangés.','danger');g.refreshMetrics?.(true);
   }else if(x<P.flight+P.sabotage){
    const b=pick([...g.world.buildings.values()].filter(b=>!b.dead&&b.completed&&b.health>b.maxHealth*P.damaged&&(b.def.production||b.def.powerGen)).sort((a,b)=>a.id-b.id));if(!b)return;
    b.health=b.maxHealth*P.damaged;count('sabotaged');g.notify?.('Sabotage : '+b.def.name+' a été trouvé hors d’état ce matin. Personne n’a rien vu.','danger');
   }
  }
  // Visage d'une loi : un acte, une fois par promulgation, par une figure de la cité ou le compagnon donné.
  function face(id,who){
   if(state.laws[id].shown)return;
   const figure=who?null:(g.citizens218?.figures?.()||[]).find(f=>id==='expulsion'?f.kind==='medic':f.kind==='worker'&&!state.rallied?.some(r=>r.id===f.id));
   const name=who||(figure?figure.name+', '+figure.trade+',':id==='expulsion'?'Un secouriste':null);if(!name)return;
   state.laws[id].shown=true;g.notify?.(R.faces[id].replace('{nom}',name));
  }
  function quote(id){
   if(!IDS.includes(id))return{ok:false,reason:'Loi inconnue.'};
   if(!active())return{ok:false,reason:'Cette campagne ne connaît pas ces lois.'};
   if(!open())return{ok:false,reason:'Les lois viendront à l’âge '+C.tierLabel(L.startAge)+'.'};
   const law=state.laws[id];
   if(!law)return{ok:false,reason:'Cette campagne a commencé avant cette loi.'};
   if(law.wait>0)return{ok:false,reason:'Changement déjà décidé : effet dans '+C.formatTime(law.wait)+'.'};
   if(sieged())return{ok:false,reason:'Aucune loi ne change de l’alerte à la fin de l’assaut.'};
   if(!law.on){
    const limit=g.cityLaws217.cap();
    if(engaged(state)+g.cityLaws217.engaged()>=limit)return{ok:false,reason:'À cet âge, la cité ne tient que '+many(limit,'loi','lois')+' à la fois. Abrogez-en une d’abord.'};
    if(id==='justice'){const f=g.factions217?.snapshot?.();if(!f?.active||!f.spotted||f.fate!=='free')return{ok:false,reason:'Aucun Rouleur à juger : ils sont inconnus, partis ou ralliés.'};}
    if(id==='lightsOut'&&!uncapped())return{ok:false,reason:'Dans cette campagne, l’attirance de la cité est plafonnée : éteindre n’écarterait pas un infecté.'};
    if(id==='forcedLabour'&&!rallied().length)return{ok:false,reason:'Personne à contraindre : aucune faction ralliée ne vit à D-17.'};
   }
   if(!g.cityLaws217.atDepot())return{ok:false,reason:'Décidez-le au dépôt de D-17, à pied et les mains libres.'};
   return{ok:true};
  }
  function change(id){
   const q=quote(id);if(!q.ok)return q;
   const law=state.laws[id];law.wait=L.delaySeconds;
   g.notify?.((law.on?'Abrogation décidée : ':'Loi décidée : ')+NAMES[id]+'. Effet dans '+C.formatTime(L.delaySeconds)+', hors assaut.');
   g.audio?.ui?.();g.save(false);return{ok:true};
  }
  const team=()=>g.worldEvolution?.snapshot?.().companions||[];
  function turn(id){
   const law=state.laws[id];law.on=!law.on;law.shown=false;
   g.notify?.(NAMES[id]+(law.on?' : loi en vigueur, ':' : loi abrogée, ')+TERMS[id][law.on?'on':'gone'],law.on?'normal':'good');
   if(id==='justice'){
    state.objector=null;
    if(law.on){
     state.feud=true;
     state.objector=R.justice.objectors.find(who=>team().some(c=>c.id===who&&c.health>0)&&!g.companionWounds219?.sidelined?.(who))||null;
     if(state.objector)face('justice',PEOPLE[state.objector].name);
    }
   }
   if(id==='lightsOut'){g.refreshMetrics?.(true);if(law.on)face(id);}
   if(id==='forcedLabour'&&law.on){state.stirred=g.wave;face(id);}
   g.factions219?.lawTurned?.(id,law.on);
   if(!law.on){state.held=state.held.filter(h=>h.why!==id);if(id==='quarantine')g.refreshMetrics?.(true);}
  }
  // --- Arrivants : réfugiés du matin, blessé aux portes, recrues. ---
  const closed=()=>inForce('closedGates');
  function arrive(u,refugee=false){
   if(!open()||!live(u))return;
   if(refugee&&roll(seed(),u.id,'mordu')<R.arrivals.bittenShare){
    u.health=u.maxHealth*R.arrivals.health;state.bitten.push({id:u.id,left:R.arrivals.seconds});
    g.notify?.('Un arrivant porte une blessure d’infecté. Sans soins complets, il ne tiendra que '+C.formatTime(R.arrivals.seconds)+'.','danger');
   }
   if(inForce('quarantine')){state.held.push({id:u.id,why:'quarantine',left:R.quarantine.seconds,x:u.x,y:u.y});g.refreshMetrics?.(true);face('quarantine');}
  }
  function turnAway(n){state.outside=Math.min(MAX,state.outside+n);count('refused',n);g.notify?.('Portes closes : '+many(n,'personne refoulée','personnes refoulées')+'. Elles ne passeront pas la nuit.','danger');face('closedGates');}
  // Venue ordinaire de survivants (fin de vague) : vrai si la loi les refoule.
  function refuse(){
   if(!closed())return false;
   const G=R.closedGates;turnAway(G.min+Math.floor(roll(seed(),g.wave,'refoules')*(G.max-G.min+1)));return true;
  }
  // Barrage n° `rank` des Rouleurs : nombre d'exécutés s'il est prévenu, zéro sinon.
  function execute(rank){
   if(!inForce('justice')||rank%R.justice.every!==1)return 0;
   const n=R.justice.executed;state.outside=Math.min(MAX,state.outside+n);count('executed',n);
   g.notify?.('Barrage prévenu : '+n+' Rouleurs pris et exécutés devant les murs. Le fourgon rentre entier.','danger');return n;
  }
  // --- Pas de simulation. ---
  function expel(){
   let n=0;
   for(const b of [...state.bitten]){
    const u=unit(b.id);if(!live(u)||assigned(u)||u.regionAbsent||lastWorker(u))continue;
    u.dead=true;u.health=0;u.supportActive=false;n++;
   }
   if(!n)return;
   count('expelled',n);g.morale=Math.max(0,g.morale-n*R.expulsion.morale);
   g.notify?.('Expulsion : '+many(n,'blessé mordu a passé','blessés mordus ont passé')+' la porte.','danger');
   if(!(state.refusal>0)&&g.units.some(u=>live(u)&&u.kind==='medic')&&roll(seed(),g.wave,'refus')<R.expulsion.refusal){
    state.refusal=R.expulsion.refusalSeconds;g.notify?.('Les secouristes refusent de soigner pendant '+C.formatTime(state.refusal)+'.','danger');face('expulsion');
   }
   g.refreshMetrics?.(true);
  }
  // Chaque corps non réglé réclame des veilleurs : les ouvriers libres les plus proches, sinon d'autres habitants.
  const spare=u=>live(u)&&!u.regionAbsent&&!assigned(u)&&!held(u)&&u.kind!=='medic';
  // Vrai si un corps posé maintenant ne se relèvera pas : l'avis ordinaire des dépouilles se tait.
  const settles=()=>inForce('expulsion')||inForce('deathWatch')&&g.units.some(spare);
  function watchBodies(){
   for(const r of g.unitRemains218?.remains?.()||[]){
    if(r.settled)continue;
    const far=u=>(u.x-r.x)**2+(u.y-r.y)**2,crew=g.units.filter(spare)
     .sort((a,b)=>(a.kind!=='worker')-(b.kind!=='worker')||far(a)-far(b)||a.id-b.id).slice(0,R.deathWatch.watchers);
    if(!crew.length)return;
    g.unitRemains218.settle(r.id);count('watched');face('deathWatch');
    for(const u of crew)state.held.push({id:u.id,why:'deathWatch',left:R.deathWatch.seconds,x:r.x,y:r.y});
   }
  }
  function tick(dt){
   if(!active()||!(dt>0)||!Number.isFinite(dt)||g.state!=='playing'||g.gameOver)return;
   if(!sieged())for(const id of known(state)){const law=state.laws[id];if(law.wait>0){law.wait=Math.max(0,law.wait-dt);if(!(law.wait>0))turn(id);}}
   state.refusal=Math.max(0,state.refusal-dt);
   for(const b of state.bitten){
    const u=unit(b.id);if(!live(u)||!(b.left>0)||u.health>=u.maxHealth-HEALED)continue;
    b.left=Math.max(0,b.left-dt);if(b.left>0)continue;
    // Les blessures l'emportent : mort ordinaire. Isolé, son corps est déjà à l'écart.
    const apart=held(u)?.why==='quarantine',before=new Set((g.unitRemains218?.remains?.()||[]).map(r=>r.id));
    g.damageUnit(u,u.health);g.notify?.('L’arrivant mordu est mort de ses blessures'+(apart?', à l’isolement.':' dans les murs.'),'danger');
    if(apart)for(const r of g.unitRemains218?.remains?.()||[])if(!before.has(r.id))g.unitRemains218.settle(r.id,true);
   }
   state.bitten=state.bitten.filter(b=>{const u=unit(b.id);return live(u)&&u.health<u.maxHealth-HEALED;});
   if(inForce('expulsion')){for(const r of g.unitRemains218?.remains?.()||[])g.unitRemains218.settle(r.id,true);if(!sieged()&&state.bitten.length){expel();state.bitten=state.bitten.filter(b=>live(unit(b.id)));}}
   if(inForce('deathWatch'))watchBodies();
   const isolated=state.held.length;
   for(const h of state.held)h.left=Math.max(0,h.left-dt);
   state.held=state.held.filter(h=>h.left>0&&live(unit(h.id)));
   if(state.held.length<isolated)g.refreshMetrics?.(true);
   if(inForce('conscription')&&sieged())face('conscription');
   if(state.rallied?.length){state.rallied=rallied().map(e=>e.r);if(!sieged()){employ();if(forced())stir();}}
   if(forced())g.morale=Math.max(0,g.morale-dt*R.forcedLabour.morale);
   // L'opposant quitte l'équipe de sortie dès que le Commandant est à D-17.
   if(state.objector&&!g.frontier?.active?.()&&team().some(c=>c.id===state.objector))g.worldEvolution.removeCompanion(state.objector);
  }
  // --- Conduite des unités : appelé par `updateUnits` pour toute unité sans affectation. Vrai si la loi la mène. ---
  const armed=()=>inForce('conscription')&&sieged();
  function steer(u,dt){
   if(!active()||g.workerOrder==='retreat')return false;
   const h=held(u);
   if(h||state.refusal>0&&u.kind==='medic'){
    if(g.nearestZombie(u.x,u.y,C.NPC_RULES.dangerRange))return false;
    u.state='idle';u.supportActive=false;
    if(h&&Math.hypot(h.x-u.x,h.y-u.y)>C.TILE*1.5){u.state='move';g.moveUnitToward(u,h,dt);}
    return true;
   }
   if(u.kind!=='worker'||!armed()||!(g.resources.ammo>=1))return false;
   const target=g.fireTarget217(u.x,u.y,R.conscription.range);
   if(target){
    u.state='idle';u.facing=Math.atan2(target.y-u.y,target.x-u.x);
    if(u.fireCooldown<=0&&(!g.citadel||g.citadel.canFire(1))){
     u.fireCooldown=R.conscription.cooldown/(g.balance217?.effort?.()??1);g.resources.ammo-=1;g.stats.garrisonAmmo+=1;
     g.fireFriendly(u.x,u.y,u.facing,R.conscription.damage,C.SQUAD_RULES.projectileRange,'#ffe0a0');g.recordActorAction159?.(u,'shoot',R.conscription.cooldown);
    }
    return true;
   }
   const post=g.squadFormationTarget(u,g.squads.groups[u.id%C.SQUAD_RULES.count]);
   u.state='idle';if(post&&Math.hypot(post.x-u.x,post.y-u.y)>C.SQUAD_RULES.rallyRadius){u.state='move';g.moveUnitToward(u,post,dt);}
   return true;
  }
  // --- Enveloppes. ---
  const economy=g.economyTick;
  g.economyTick=function(dt,...rest){const result=economy.call(this,dt,...rest);tick(dt);return result;};
  // Feux éteints : les tireurs de la cité repèrent de moins loin. Le Commandant garde sa visée ; en plein jour ou par nuit noire, la
  // règle ordinaire suffit.
  const aim=g.fireTarget217;
  if(typeof aim==='function')g.fireTarget217=function(x,y,range,...rest){
   const own=x===this.player?.x&&y===this.player?.y;
   return aim.call(this,x,y,!own&&dark()&&!g.seasons219?.dayAssault?.()&&!g.nightwatch?.isBlackout?.()?range*R.lightsOut.sight:range,...rest);
  };
  const damage=g.damageUnit;
  g.damageUnit=function(u,...rest){
   const was=active()&&live(u),health=u?.health,result=damage.call(this,u,...rest);
   if(was&&g.zombieStrike219&&u.health<health){
    if(!live(u)){if(u.kind==='worker'&&armed())count('armed');}
    else if(!state.bitten.some(b=>b.id===u.id))state.bitten.push({id:u.id,left:0});
   }
   return result;
  };
  const metrics=g.refreshMetrics;
  g.refreshMetrics=function(...args){
   const result=metrics.apply(this,args),isolated=state.held.filter(h=>h.why==='quarantine').length;
   if(isolated)this.housing=Math.max(1,this.housing-isolated*R.quarantine.emptyBeds);return result;
  };
  // Les morts devant les murs entrent dans le plan de la vague suivante : un marcheur chacun, annoncé avec les autres.
  const prepare=g.prepareWave;
  g.prepareWave=function(...args){
   const result=prepare.apply(this,args),n=state.outside,p=this.wavePlan;
   if(n&&p){this.wavePlan={...p,total:p.total+n,composition:{...p.composition,walker:(p.composition.walker||0)+n}};state.outside=0;g.notify?.(many(n,'mort laissé devant les murs marche','morts laissés devant les murs marchent')+' avec la horde.','danger');}
   return result;
  };
  const canRecruit=g.canRecruit;g.canRecruit=function(...args){return!closed()&&canRecruit.apply(this,args);};
  // Arrivées du moteur : on reconnaît le nouveau venu à son numéro.
  const newcomers=fn=>function(...args){
   const last=g.nextId,result=fn.apply(this,args);
   if(result)for(const u of g.units.filter(u=>u.id>=last))arrive(u);return result;
  };
  const recruit=newcomers(g.recruit);
  g.recruit=function(...args){if(closed()){g.notify?.(CLOSED,'danger');return false;}return recruit.apply(this,args);};
  const canResolve=g.canResolveCrisis;
  g.canResolveCrisis=function(choice){return!(closed()&&choice==='A'&&this.activeCrisis?.id==='injury')&&canResolve.call(this,choice);};
  const resolve=newcomers(g.resolveCrisis);
  g.resolveCrisis=function(...args){const injury=this.activeCrisis?.id==='injury',result=resolve.apply(this,args);if(result&&injury&&closed())turnAway(1);return result;};
  const evolution=g.worldEvolution;
  if(typeof evolution?.assignCompanion==='function')g.worldEvolution=Object.freeze({...evolution,assignCompanion(id){
   if(state.objector===id){g.notify?.(PEOPLE[id].name+' ne sort plus tant que la justice expéditive est en vigueur.','danger');return false;}
   return evolution.assignCompanion(id);
  }});
  // --- Fiche. ---
  function status(id){
   const law=state.laws[id],hold=law.wait>0&&sieged()?' (délai suspendu pendant l’assaut)':'';
   return law.on?(law.wait>0?'En vigueur · abrogation dans '+C.formatTime(law.wait)+hold:'En vigueur'):law.wait>0?'En attente · en vigueur dans '+C.formatTime(law.wait)+hold:'Abrogée';
  }
  function cost(id){
   const t=state.toll;
   return{conscription:t.armed&&many(t.armed,'ouvrier armé tué','ouvriers armés tués'),closedGates:t.refused&&many(t.refused,'refoulé','refoulés'),expulsion:t.expelled&&many(t.expelled,'expulsé','expulsés'),
    justice:t.executed&&many(t.executed,'exécuté','exécutés'),deathWatch:t.watched&&many(t.watched,'mort veillé','morts veillés'),
    forcedLabour:[t.fled&&many(t.fled,'fuite','fuites'),t.sabotaged&&many(t.sabotaged,'sabotage','sabotages')].filter(Boolean).join(', ')}[id]||'';
  }
  // Chiffres de la cité présente, lus sans rien écrire.
  function here(id){
   if(id==='forcedLabour'){const n=rallied().length;return' (ici '+(n?many(n,'personne','personnes'):'personne')+')';}
   const f=id==='lightsOut'&&uncapped()?forecast():null;
   return f?' (ici signature −'+Math.round(f.signature)+', prochaine vague '+f.with+' infectés au lieu de '+f.without+')':'';
  }
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant ces lois : elles ne s’activent pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[{label:'Lois dures',value:'Sans objet.'}]};
   if(!open())return{summary:'Ces lois viendront avec les autres, à l’âge '+C.tierLabel(L.startAge)+'.',rows:[{label:'Lois dures',value:'Aucune pour l’instant.'}]};
   const rows=[{label:'Lois engagées',value:(engaged(state)+g.cityLaws217.engaged())+' / '+g.cityLaws217.cap()+' à cet âge, toutes lois comprises.'}];
   for(const id of known(state)){const paid=cost(id);rows.push({label:NAMES[id],value:status(id)+' — Effet : '+TERMS[id].effect+here(id)+'. Prix : '+TERMS[id].price+'.'+(paid?' Déjà payé : '+paid+'.':'')});}
   rows.push({label:'Blessés mordus',value:state.bitten.length?state.bitten.map(b=>{const u=unit(b.id);return u?title(u)+(b.left>0?' (arrivant, encore '+C.formatTime(b.left)+' sans soins complets)':''):'';}).filter(Boolean).join(', ')+'. L’étiquette tombe avec la guérison.':'Aucun.'});
   if(state.held.length){const n=state.held.filter(h=>h.why==='quarantine').length,w=state.held.length-n;rows.push({label:'Immobilisés',value:[n&&many(n,'arrivant isolé','arrivants isolés'),w&&many(w,'veilleur','veilleurs')].filter(Boolean).join(' · ')+'.'});}
   if(state.outside)rows.push({label:'Devant les murs',value:many(state.outside,'mort rejoindra','morts rejoindront')+' la prochaine horde.'});
   if(state.refusal>0)rows.push({label:'Secouristes',value:'Refusent de soigner encore '+C.formatTime(state.refusal)+'.'});
   if(state.feud)rows.push({label:'Rouleurs',value:'Hostiles pour de bon.'+(state.objector?' '+PEOPLE[state.objector].name+' ne sort plus.':'')});
   const on=known(state).filter(id=>state.laws[id].on).map(id=>NAMES[id]);
   return{summary:on.length?'En vigueur : '+on.join(', ')+'. Une loi s’abroge ; ce qu’elle a coûté ne revient pas.':'Aucune de ces lois n’est en vigueur. Elles s’abrogent ; ce qu’elles coûtent ne revient pas.',rows};
  }
  function actions(){
   if(!open())return[];
   return known(state).map(id=>{const on=state.laws[id].on,q=quote(id);return{id:(on?'repeal-':'enact-')+id,label:(on?'Abroger : ':'Promulguer : ')+NAMES[id],
    description:'Effet : '+TERMS[id].effect+'. Prix : '+TERMS[id].price+'.',disabled:!q.ok,reason:q.reason||'Effet dans '+C.formatTime(L.delaySeconds)+', hors assaut.',run:()=>change(id)};});
  }
  const api=Object.freeze({CLOSED,active,open,inForce,offers,engaged:()=>engaged(state),quote,change,closed,arrive,refuse,execute,feud:()=>state.feud,objector:()=>state.objector,
   halted:()=>armed()||dark(),dim,dimmed,darkens,cuts,forecast,enroll,from:id=>state.rallied?.find(r=>r.id===id)?.from||null,pace,labours,shunned:()=>forced()?R.forcedLabour.standing:null,settles,steer,bitten:id=>state.bitten.some(b=>b.id===id),held:id=>state.held.find(h=>h.id===id)?.why||null,outside:()=>state.outside,tick,overview,actions,snapshot:()=>validate(state)});
  g.cityLaws219=api;
  g.expansions.register({id:'cityLaws219',title:'Lois dures',overview,actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);},reset:()=>{state=fresh();}});
  return api;
 }
 const api=Object.freeze({RULES:R,IDS:Object.freeze([...IDS]),initial,fresh,validate,engaged,install});root.DeadwallCityLaws219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
