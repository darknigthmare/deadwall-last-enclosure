/* Voisins (docs/GAME_BIBLE.md §4.3 à §4.5) : registre des factions, tirage par la graine, lieux, activation volontaire.
   - Registre : une définition par faction (`define`, fichiers src/faction-*219.js). Les Rouleurs et les Relais restent
     portés par src/factions217.js ; ils ne figurent ici que pour le tirage.
   - Tirage : `draw(seed)`, fonction pure de la graine, sans flux de génération. Quatre à six factions, Relais toujours. La
     liste est écrite dans la sauvegarde au premier pas de jeu et n'est jamais montrée au joueur.
   - Lieux : `places(world)`, un lieu régional DÉJÀ généré par faction. Rien n'est écrit dans le monde.
   - Factions armées ou ambiguës (Garde de Saint-Roch, Éteints, Tablée, Sans-Drapeau) : mêmes règles ici ; leur combat au sol
     vit dans src/faction-combat219.js.
   - Factions de troc : aucun humain simulé, aucun combat, aucune unité ; tout se décide au dépôt et se compte en vagues.
   Campagne neuve : active. Campagne commencée avant : inactive jusqu'à l'activation volontaire au dépôt. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),G=need('DeadwallFrontierGeometry','./frontier-geometry.js'),F=need('DeadwallFactions217','./factions217.js');
 const R=C.Factions219Rules,P=R.place,MAX=1e6,KEYS=['version','active','drawn','factions'];
 // Textes joueur, tous PROVISOIRES jusqu'à validation par l'auteur. {ou} : lieu, cap et distance ; {lieu} : nom du lieu ; {sac} : ressources.
 const TEXTS=Object.freeze({provisoire:true,
  colonne:Object.freeze({who:'convoi marchand qui passe et repart',sign:'une file de camions bâchés, un fanion gris sur le premier',
   arrive:'Une file de camions bâchés s’est arrêtée {ou}. La Colonne fait étape ; ses marchands attendent au dépôt jusqu’à la fin de la vague.',
   leave:'La Colonne a replié ses bâches et repris la route. Elle n’a pas dit où elle allait.',
   guarded:'L’avant-poste tient l’étape de La Colonne. Le convoi reste une vague de plus.'}),
  fonderie:Object.freeze({who:'ouvriers retranchés dans une usine qu’ils démontent pièce à pièce',sign:'une cheminée qui fume, des tôles triées par épaisseur',
   sight:'La cheminée fume {ou}. Dans la cour, les tôles sont triées par épaisseur. Une ardoise à la grille : « La Fonderie. On travaille contre à manger. »',
   lapsed:'La Fonderie n’a rien reçu à manger. L’atelier est fermé, les outils sont rangés.',
   delivered:'La Fonderie a livré la commande au dépôt : {sac}. Le compte y est.'}),
  bateliers:Object.freeze({who:'familles qui vivent sur l’eau',sign:'des barges amarrées, du linge sur les filins',
   sight:'Des barges sont amarrées {ou}. Du linge sèche sur les filins. Les Bateliers demandent ce que vous avez à transporter.',
   landed:'Une barge a déchargé pour D-17 : {sac}. Les Bateliers ont fait signer le bordereau, puis ils sont repartis.',
   frozen:'La rivière est prise. Aucune barge ne part avant le printemps.'}),
  preau:Object.freeze({who:'des enfants qui tiennent seuls dans une école',sign:'une marelle à la craie, des volets cloués de l’intérieur',
   sight:'Une marelle à la craie, refaite récemment, {ou}. Les volets sont cloués de l’intérieur. Quelqu’un a compté vos pas, puis plus rien.',
   stolen:'Au dépôt, il manque {sac}. Sur le sol, une trace de craie et des pas courts.',
   spared:'Le panier laissé pour l’école est revenu vide, plié. Rien ne manque au dépôt.',
   wary:'Plus personne ne répond à l’école. Les paniers ont cessé trop longtemps.',
   asked:'Un mot est posé au dépôt, écrit en majuscules : « On est quatre. Est-ce qu’il y a de la place ? » Réponse au dépôt.',
   home:'Les Enfants du Préau sont entrés dans D-17. Ils ont gardé leurs chaussures pour dormir.',
   hungry:'Il n’y a pas eu assez pour le repas des enfants. Ils n’ont rien demandé.'}),
  // Factions armées ou ambiguës. `order0` à `order2` : les réquisitions, dans l'ordre ; `clue1` à `clue3` : les indices.
  garde:Object.freeze({who:'reste d’une force publique, uniformes dépareillés, règlement intact',sign:'un drapeau plié sous une vitre, des consignes affichées par ordre de date',
   sight:'Un planton note votre heure d’arrivée {ou}. Les uniformes ne vont pas ensemble. Le règlement est affiché, complet. « Garde de Saint-Roch. Vous serez convoqués. »',
   order0:'Réquisition n° {n}. La Garde de Saint-Roch demande {sac} pour le service. Réponse au dépôt avant la fin de la vague.',
   order1:'Réquisition n° {n}. La Garde de Saint-Roch demande {sac} pour ses postes. Réponse au dépôt avant la fin de la vague.',
   order2:'Réquisition n° {n}. La Garde de Saint-Roch demande un volontaire. Le mot « volontaire » est imprimé. Réponse au dépôt avant la fin de la vague.',
   kept:'La réquisition est signée en deux exemplaires. La Garde tient la route de son côté jusqu’à la vague {n}.',
   refused:'La réquisition est restée sans suite. La Garde l’a inscrit. Elle ne tient plus la route.',
   hostile:'La Garde de Saint-Roch a classé D-17 parmi les menaces. Ses sentinelles ont l’ordre de tirer.',
   waived:'La Garde a lu l’affiche de la conscription. Elle ne demande pas de volontaire : D-17 tient déjà les siens en rang.',
   closed:'La Garde a fermé la route devant son poste. Aucun véhicule de D-17 ne passe.',
   asked:'La Garde de Saint-Roch demande à servir sous un seul registre. Une condition est soulignée : la conscription. Réponse au dépôt.',
   home:'La Garde de Saint-Roch est entrée dans D-17. Ils ont recopié leurs consignes à côté des nôtres.',
   lapsed:'La conscription n’est plus appliquée. Les gardes de Saint-Roch font leur quart sans un mot. Le moral baisse.'}),
  eteints:Object.freeze({who:'communauté qui vit sans lumière ni bruit',sign:'des vitraux noircis à la suie, des cloches décrochées et enveloppées',
   sight:'Aucune lumière {ou}. Les cloches sont posées au sol, enveloppées dans des couvertures. Quelqu’un parle à voix basse : « Vous les appelez toutes les nuits. »',
   sabotage:'{quoi} ne marche plus. Les câbles sont coupés net. Une bougie éteinte est posée à côté. Les traces mènent {ou}.',
   promise:'L’accord tient en une ligne : moins de lampes, moins de bruit. Les Éteints ne toucheront plus à rien tant qu’il est tenu.',
   broken:'Il y a eu trop de lumière ou trop de bruit. Les Éteints ont repris leur parole.',
   repealed:'Les lampes se rallument partout. Les Éteints ont repris leur parole.',
   asked:'Les Éteints ont vu la cité rester sombre. Ils demandent s’ils peuvent y dormir. Réponse au dépôt.',
   home:'Les Éteints sont entrés dans D-17 à la nuit tombée. Ils ont fait le tour des lampes, et ils en ont laissé une.',
   scattered:'La salle est vide {ou}. Ils sont partis sans se défendre, à pied, sans lampe. Il reste les couvertures.'}),
  tablee:Object.freeze({who:'hameau accueillant, bien nourri pour la saison',sign:'une longue table dressée, de la fumée à toute heure',
   sight:'Une table est dressée {ou}. On vous offre le gîte et une assiette chaude. On demande combien vous êtes, et si vous rentrez seuls.',
   clue1:'L’équipe a noté une chose à La Tablée : il n’y a pas une bête dans les enclos, et le fumoir est plein.',
   clue2:'L’équipe a noté une chose à La Tablée : dans l’entrée, des chaussures sont rangées par pointure. Il y en a plus que d’habitants.',
   clue3:'L’équipe a reconnu une gamelle à La Tablée. Le nom gravé est celui d’un éclaireur qui n’est jamais rentré. Personne ne veut plus parler de la viande.',
   gone:'Un ouvrier n’est pas rentré. On l’a vu pour la dernière fois seul, hors des murs. Aucun coup de feu, aucun corps.',
   broken:'D-17 ne traite plus avec La Tablée. Personne ne sort seul. Là-bas, la table est toujours dressée.'}),
  sansdrapeau:Object.freeze({who:'anciens soldats que plus personne ne commande',sign:'des écussons décousus, une mitrailleuse propre sous une bâche',
   sight:'Des hommes en treillis tiennent la barrière {ou}. Les écussons ont été décousus. « On protège qui paie. On ne court après personne. »',
   paid:'Les Sans-Drapeau ont compté le paiement deux fois. Ils escortent les fourgons de D-17 jusqu’à la vague {n}.',
   withdrawn:'Le paiement n’est pas venu. Les Sans-Drapeau ont retiré leurs hommes de la route.',
   hostile:'Les Sans-Drapeau considèrent D-17 comme un mauvais payeur. Ils tireront sur qui approche de leur barrière.',
   asked:'Les Sans-Drapeau demandent s’il reste des lits. Ils ont ajouté : « On garde nos armes. On prend vos ordres. » Réponse au dépôt.',
   home:'Les Sans-Drapeau sont entrés dans D-17. Personne n’a recousu d’écusson.'}),
  // Combat au sol, commun aux factions armées (src/faction-combat219.js). {qui} : nom de la faction.
  combat:Object.freeze({warning:'Une voix, puis un tir en l’air : « Demi-tour. » Devant vous : {qui}. Reculez et rien n’arrivera.',
   assault:'La section est en place. En face, à couvert : {qui}. On vous entend à des kilomètres.',
   ambush:'On vous tire dessus. En face : {qui}. Reculez hors de portée, ou répondez.',
   won:'Plus un tir en face. Ceux qui pouvaient partir sont partis. Le lieu est ouvert.',
   left:'Vous avez rompu le contact. Le lieu reste tenu : {qui}.',
   flank:'Personne n’a d’angle de tir. La section contourne le bâtiment.',
   stale:'Plus personne ne tire. La section décroche. Le lieu reste tenu : {qui}.',
   back:'La section est rentrée : {n} sur {total}.',none:'La section n’est pas rentrée.',
   taken:'Le lieu est vidé. Rentré au dépôt : {sac}. {qui} : dossier clos.',
   risen:'Un mort s’est relevé près du lieu du combat.',
   truce:'La trêve est acceptée. {qui} : plus de tir sur qui approche.'})});
 const say=(text,vars={})=>text.replace(/\{(\w+)\}/g,(m,key)=>vars[key]??m);
 const registry=new Map();
 /* Définition d'une faction de troc :
    { id, name, tag, color, uses (titre du lieu), initial() → champs propres (entiers ou booléens), valid?(s,r), glyph(c,x,y),
      roaming? (connue sans repérage), meet?(s,wave), tick(k) → vrai si l'état a changé, offer(k) → texte, actions(k) → liste,
      here?(s) (repère visible), beds?(s,r) (logements occupés), fate?(s) (sort lu par le Registre),
      guards?(k) (garde la route : 'side', 'all' ou faux), out?(s,b) (bâtiment mis hors service), closed?(s) (route fermée aux véhicules à
      `r.closed` m), quiet?(k) (points de signature en moins), armed? (se défend, voir src/faction-combat219.js) }.
    `k` : contexte rendu par `ctx`. Une faction `legacy` n'a que `id` et `name`. */
 function define(def){
  if(!def||!R.pool.includes(def.id)||registry.has(def.id)||typeof def.name!=='string'||!def.legacy&&(!R[def.id]||!TEXTS[def.id]||!(def.uses instanceof RegExp)||['initial','glyph','tick','offer','actions'].some(k=>typeof def[k]!=='function')))throw Error('Faction 219 invalide ou dupliquée.');
  registry.set(def.id,Object.freeze({...def}));
 }
 define({id:'rouleurs',name:'Les Rouleurs',legacy:true});define({id:'relais',name:'Les Relais',legacy:true});
 const defined=()=>R.pool.filter(id=>registry.has(id)),trades=ids=>(ids||[]).filter(id=>!registry.get(id).legacy);
 // Sel fixe : le changer changerait les voisins de toute graine. Celui-ci, choisi avec dix factions au registre, garde à la graine
 // 17117 ses six voisins d'avant, les Rouleurs à la graine 4242 et leur absence à la graine 5, dont les tests dépendent.
 const SALT='voisins165573';
 function draw(seed){
  const n=R.count.min+G.hash(seed,SALT)%(R.count.max-R.count.min+1),rank=new Map(defined().map(id=>[id,G.hash(seed,id,SALT)]));
  const kept=new Set([R.always,...[...rank.keys()].filter(id=>id!==R.always).sort((a,b)=>rank.get(a)-rank.get(b)||(a<b?-1:1)).slice(0,n-1)]);
  return R.pool.filter(id=>kept.has(id));
 }
 const blank=id=>({met:false,rep:0,...registry.get(id).initial()}),blanks=ids=>Object.fromEntries(trades(ids).map(id=>[id,blank(id)]));
 function initial(){return{version:1,active:false,drawn:null,factions:{}};}
 const fresh=()=>({...initial(),active:true});
 const exact=(o,keys)=>Boolean(o)&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Factions 219 invalides.');};
  if(!exact(raw,KEYS)||raw.version!==1||typeof raw.active!=='boolean'||raw.drawn!==null&&!Array.isArray(raw.drawn))bad();
  const d=raw.drawn;
  if(d&&(!raw.active||d.length<R.count.min||d.length>R.count.max||!d.includes(R.always)||d.some(id=>!registry.has(id))||new Set(d).size!==d.length))bad();
  const ids=trades(d),factions={};if(!exact(raw.factions,ids))bad();
  for(const id of ids){
   const s=raw.factions[id],model=blank(id),r=R[id];if(!exact(s,Object.keys(model)))bad();
   for(const[key,value]of Object.entries(model))if(typeof s[key]!==typeof value||typeof value==='number'&&(!Number.isInteger(s[key])||key!=='rep'&&(s[key]<0||s[key]>MAX)))bad();
   const clean=factions[id]=Object.fromEntries(Object.keys(model).map(key=>[key,s[key]]));
   // Inconnue : état vierge. Une faction de passage peut seulement porter la vague de sa première venue (src/campaign-renewal219.js).
   if(s.rep<r.rep[0]||s.rep>r.rep[1]||!s.met&&JSON.stringify(registry.get(id).roaming?{...clean,next:model.next}:clean)!==JSON.stringify(model)||registry.get(id).valid?.(s,r)===false)bad();
  }
  return{version:1,active:raw.active,drawn:d&&[...d],factions};
 }
 function standing(rep,met=true){return!met?'Inconnue':rep>=R.ententeAt?'Entente':rep<=R.hostileAt?'Hostile':rep<0?'Tension':rep===0?'Repérée':'En contact';}
 const ENDED={sheltered:'À D-17',rallied:'Ralliée',destroyed:'Détruite'};
 // Lieux : fonction pure du monde, dans l'ordre de `pool`. Ni remarquable, ni infecté, ni repaire 217 ; d'abord à moins de `near` m.
 const placeCache=new WeakMap();
 function places(world){
  if(!world?.home)return Object.freeze({});
  const known=placeCache.get(world);if(known)return known;
  // Monde sans bord (génération 12) : pas de liste globale, le voisinage de D-17 suffit ; rien tant qu'il n'est pas relevé.
  const list=F.around(world),open=!Array.isArray(world.pois);if(!list)return Object.freeze({});
  const taken=new Set([...(need('DeadwallRemarkable217','./remarkable217.js')?.select?.(world)||[]),...(open?[]:Object.values(F.lairs(world)).filter(Boolean))].map(e=>e.id)),out={};
  for(const id of trades(defined())){
   const def=registry.get(id);let best=null;
   for(const p of list){
    if(!p||taken.has(p.id)||p.occupation==='infected'||!F.used(p,def.uses))continue;
    const d=Math.hypot(p.x-world.home.x,p.y-world.home.y);if(d<P.min||d>P.max||typeof world.threatCount==='function'&&world.threatCount(p)>0)continue;
    const far=d>P.near?1:0,rank=G.hash(world.seed,p.id,'lieu219:'+id);
    if(!best||far<best.far||far===best.far&&(rank<best.rank||rank===best.rank&&p.id<best.p.id))best={p,far,rank};
   }
   if(best){taken.add(best.p.id);out[id]=Object.freeze({id:best.p.id,title:F.title(best.p),x:best.p.x,y:best.p.y});}
  }
  const result=Object.freeze(out);placeCache.set(world,result);return result;
 }
 function install(g,doc){
  if(g.factions219)return g.factions219;if(!g.expansions||!g.factions217)throw Error('Installer les factions 217 avant les voisins.');
  let state=initial(),card=null,key='';
  const B=g.factions217,active=()=>state.active,wave=()=>g.wave||0;
  const present=id=>!active()||(state.drawn||draw(g.world?.seed??0)).includes(id);
  const world=()=>{try{return g.frontier?.world?.()||null;}catch(error){return null;}};
  const met=()=>trades(state.drawn).filter(id=>state.factions[id].met);
  function where(p){
   const h=world()?.home;if(!p||!h)return'au bord de la route';
   return'à « '+p.title+' », cap '+F.wind(p.x-h.x,p.y-h.y)+' à '+F.metres(Math.hypot(p.x-h.x,p.y-h.y))+' de D-17';
  }
  function ctx(id){
   const s=state.factions[id],r=R[id],text=TEXTS[id],place=places(world())[id]||null;
   return{g,s,r,text,place,id,name:registry.get(id).name,wave:wave(),entente:s.rep>=R.ententeAt,where:()=>where(place),bag:F.bagText,credit:B.credit,room:B.room,
    shift:n=>{s.rep=C.clamp(s.rep+n,r.rep[0],r.rep[1]);},
    say:(name,tone,bag,vars)=>g.notify?.(say(text[name],{ou:where(place),sac:bag?F.bagText(bag):'',...vars}),tone),
    // Un avant-poste debout à `held` mètres tient l'étape ou le quai.
    held:()=>{const w=world();return Boolean(place&&(g.outposts217?.posts?.()||[]).some(q=>{const p=w?.site?.(q.id);return p&&Math.hypot(p.x-place.x,p.y-place.y)<=P.held;}));},
    // Un acte au dépôt : raison propre, présence, stock, place ; puis débit et effet. Aucun autre chemin ne dépense.
    deal(d){
     const cost={...C.makeBag(),...d.cost};
     const quote=()=>{const reason=d.why?.()||(!B.atDepot()?F.DEPOT:!C.canAfford(g.resources,cost)?'Stock insuffisant : '+F.bagText(cost)+' requis.':d.get&&!B.room(d.get)?'Le dépôt n’a pas la place.':'');return reason?{ok:false,reason}:{ok:true};};
     const q=quote();
     return{id:id+'-'+d.id,label:d.label,description:d.description,disabled:!q.ok,reason:q.reason||d.note||'Décidé au dépôt.',run(){const now=quote();if(!now.ok)return now;C.spend(g.resources,cost);d.done();g.audio?.ui?.();g.save(false);return{ok:true};}};
    }};
  }
  // Une fois par pas d'économie (appelé par factions217) : le temps se compte en vagues, et seulement en phase calme.
  function tick(dt){
   if(!active()||!(dt>0)||g.state!=='playing'||g.gameOver)return;
   let changed=false;
   // Le tirage découle de la graine : l'écrire ne justifie pas une sauvegarde dès la première image.
   if(!state.drawn){state.drawn=draw(g.world.seed);state.factions=blanks(state.drawn);}
   // Travail forcé des ralliés (src/city-laws219.js) : la confiance des voisins libres tombe et ne remonte pas tant que la loi dure.
   const top=g.cityLaws219?.shunned?.();
   if(typeof top==='number')for(const id of met()){
    const s=state.factions[id],floor=Math.max(R[id].rep[0],top);if((registry.get(id).fate?.(s)||'free')!=='free'||s.rep<=floor)continue;
    s.rep=floor;for(const key of ['entente','mark'])if(key in s)s[key]=0;if('asked'in s)s.asked=false;if(s.pact===true)s.pact=false;changed=true;
   }
   if(g.phase==='calm')for(const id of trades(state.drawn)){const def=registry.get(id);if((def.roaming||state.factions[id].met)&&def.tick(ctx(id)))changed=true;}
   if(changed)g.save(false);
  }
  // Repérage en sortie, à la cadence des repaires 217.
  function sight(){
   if(!active()||g.state!=='playing'||g.gameOver||!g.frontier?.active?.())return;
   const f=g.frontier.position();if(!f?.active||f.z!==0)return;
   for(const id of trades(state.drawn)){
    const def=registry.get(id),s=state.factions[id];if(def.roaming||s.met)continue;
    const p=places(world())[id];if(!p||Math.hypot(p.x-f.x,p.y-f.y)>P.spot)continue;
    s.met=true;def.meet?.(s,wave());ctx(id).say('sight','good');g.save(false);
   }
  }
  const activateQuote=()=>active()?{ok:false,reason:'Cette campagne connaît déjà ses voisins.'}:B.atDepot()?{ok:true}:{ok:false,reason:F.DEPOT};
  function activate(){
   const q=activateQuote();if(!q.ok)return q;
   const list=draw(g.world.seed);
   // Une campagne qui avait déjà Rouleurs et Relais les garde, relations comprises ; les autres tirés s'y ajoutent.
   const kept=B.active()?new Set([...registry.keys()].filter(id=>registry.get(id).legacy).concat(trades(list)).slice(0,R.count.max)):new Set(list);
   B.activate();g.factionCombat219?.activate();state={...fresh(),drawn:R.pool.filter(id=>kept.has(id))};state.factions=blanks(state.drawn);key='';
   g.notify?.('D-17 n’est plus seule à tenir. D’autres vivants passent sur les routes ; vous les connaîtrez en les rencontrant.');g.audio?.ui?.();g.save(false);return{ok:true};
  }
  function actions(){
   if(!active()){const q=activateQuote();return[{id:'activate',label:'Ouvrir cette campagne aux autres vivants',description:'Conserve le monde, les stocks et les relations déjà nouées. Des factions s’installent autour de D-17 et se découvrent en jeu. Sans coût, sans retour.',disabled:!q.ok,reason:q.reason||'Définitif.',run:activate}];}
   return met().flatMap(id=>registry.get(id).actions(ctx(id)));
  }
  const act=id=>actions().find(a=>a.id===id)?.run()||{ok:false,reason:'Action indisponible.'};
  const standingOf=id=>{const s=state.factions[id];return s?ENDED[registry.get(id).fate?.(s)]||(s.war?'Hostile':null)||standing(s.rep,s.met):'Inconnue';};
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant l’arrivée des voisins. Vous pouvez l’ouvrir depuis le dépôt, une fois pour toutes.',rows:[{label:'Autres vivants',value:B.active()?'Rouleurs et Relais seulement':'Absents de cette campagne'}]};
   const ids=met();
   if(!ids.length)return{summary:'D’autres vivants tiennent quelque part. On les connaît en les rencontrant : sur la route, ou devant leur porte.',rows:[{label:'Autres vivants',value:'Personne n’a encore été rencontré.'}]};
   return{summary:'Des gens qui tiennent hors de D-17, chacun à leur manière. Aucun ne menace l’enceinte ; '+(ids.some(id=>registry.get(id).armed)?'les accords se règlent au dépôt, un assaut se décide sur place.':'tout se règle au dépôt.'),
    rows:ids.flatMap(id=>{const k=ctx(id),name=registry.get(id).name;return[{label:name,value:standingOf(id)+' — '+k.text.who+'. À voir : '+k.text.sign+'.'},{label:'Affaires · '+name,value:registry.get(id).offer(k)},{label:'Lieu · '+name,value:k.place?k.where().slice(2)+'.':'Aucun lieu connu.'}];})};
  }
  const ended=id=>['rallied','destroyed'].includes(registry.get(id).fate?.(state.factions[id]));
  // Repères dessinés par factions217 (atlas et région), avec le signe matériel de la faction.
  function marks(){
   if(!active())return[];
   return met().map(id=>{const def=registry.get(id),p=places(world())[id];return p&&def.here?.(state.factions[id])!==false?{id,x:p.x,y:p.y,color:ended(id)?'#8b9488':def.color,text:def.tag+(ended(id)?' · VIDE · ':' · ')+p.title,glyph:def.glyph,range:P.max}:null;}).filter(Boolean);
  }
  // Premier voisin accueilli, rallié ou détruit : lu par le Registre (chapitre VI).
  const fate=()=>met().map(id=>registry.get(id).fate?.(state.factions[id])).find(f=>f&&f!=='free')||'free';
  // Effets des accords, lus par leurs propriétaires : route gardée (outposts217), bâtiment saboté (game), poste fermé (frontier).
  const each=(hook,fn)=>{if(active())for(const id of met()){const f=registry.get(id)[hook];if(f){const value=fn(f,ctx(id));if(value)return value;}}return null;};
  const guards=side=>each('guards',(f,k)=>{const h=world()?.home,how=f(k);if(!how||how!=='all'&&!(k.place&&h))return null;if(how==='all')return k.name;
   const dx=k.place.x-h.x,dy=k.place.y-h.y,own=Math.abs(dx)>=Math.abs(dy)?dx>=0?'east':'west':dy>=0?'south':'north';return own===side?k.name:null;});
  // Lu pour chaque bâtiment à chaque pas : aucun contexte construit.
  const out=b=>{if(active())for(const id in state.factions){const s=state.factions[id];if(s.met&&registry.get(id).out?.(s,b))return true;}return false;};
  const driveFactor=(x,y,dx,dy)=>each('closed',(f,k)=>f(k.s)&&k.place&&Math.hypot(k.place.x-x,k.place.y-y)<=k.r.closed&&(k.place.x-x)*dx+(k.place.y-y)*dy>0)?0:1;
  // Une loi de cité entre en vigueur ou est abrogée (src/city-laws219.js) : les voisins dont l'accord en dépend réagissent.
  const lawTurned=(id,on)=>{if(active())for(const who of met())registry.get(who).law?.(ctx(who),id,on);};
  // Contextes des factions armées rencontrées, pour le combat au sol.
  const armed=()=>active()?met().filter(id=>registry.get(id).armed).map(ctx):[];
  // Les logements donnés restent occupés ; une cité éteinte s'entend moins.
  const metrics=g.refreshMetrics;
  if(typeof metrics==='function')g.refreshMetrics=function(...args){
   const result=metrics.apply(this,args),beds=met().reduce((n,id)=>n+(registry.get(id).beds?.(state.factions[id],R[id])||0),0);
   if(beds)this.housing=Math.max(1,this.housing-beds);
   each('quiet',(f,k)=>{this.signature=Math.max(0,this.signature-f(k));});return result;
  };
  // Carte « Voisins » du dossier de situation : lecture seule, un article par faction rencontrée.
  doc=doc||root.document;
  function mount(){
   const host=doc?.getElementById?.('rightPanel');if(!host||typeof doc.createElement!=='function')return null;
   const el=(tag,cls)=>{const node=doc.createElement(tag);if(cls)node.className=cls;return node;};
   const box=el('section','siege-readout factions219'),parts={};box.id='factions219Card';box.setAttribute?.('aria-label','Voisins de D-17');
   for(const id of trades(defined())){
    const art=el('article','siege-readout-card'),small=el('small'),title=el('h3'),last=el('p'),note=el('p','siege-readout-effect');
    title.id='factions219-'+id;art.append(small,title,last,note);box.append(art);parts[id]={art,small,title,last,note};
   }
   const anchor=doc.getElementById('factions217Card'),next=anchor?.parentNode===host?anchor.nextSibling:null;
   if(next&&typeof host.insertBefore==='function')host.insertBefore(box,next);else host.appendChild(box);
   return{box,parts};
  }
  function render(){
   if(!card)card=mount();if(!card)return false;
   const ids=active()&&g.state==='playing'?met():[];card.box.hidden=!ids.length;if(!ids.length)return false;
   const lines=ids.map(id=>{const k=ctx(id);return[id,registry.get(id).name+' · '+standingOf(id),k.place?k.where().slice(2)+'.':k.text.who+'.',registry.get(id).offer(k)];}),now=JSON.stringify(lines);
   if(now===key)return true;key=now;
   for(const id of Object.keys(card.parts))card.parts[id].art.hidden=!ids.includes(id);
   for(const[id,title,last,note]of lines){const p=card.parts[id];p.small.textContent='VOISINS';p.title.textContent=title;p.last.textContent=last;p.note.textContent=note;}
   return true;
  }
  const updateUI=g.updateUI;
  if(typeof updateUI==='function')g.updateUI=function(...args){const result=updateUI.apply(this,args);render();return result;};
  const api=Object.freeze({active,present,drawn:()=>state.drawn?[...state.drawn]:null,met,standing:standingOf,reputation:id=>state.factions[id]?.rep??null,place:id=>present(id)?places(world())[id]||null:null,fate,guards,pledged:id=>Boolean(present(id)&&state.factions[id]?.pact),named:name=>defined().some(id=>registry.get(id).name===name),out,driveFactor,armed,
   activateQuote,activate,actions,act,tick,lawTurned,sight,marks,render,overview,snapshot:()=>validate(state)});g.factions219=api;
  g.expansions.register({id:'factions219',title:'Voisins',overview,actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);key='';},reset:()=>{state=fresh();key='';}});
  return api;
 }
 const api=Object.freeze({TEXTS,define,defined,blank,draw,places,standing,initial,fresh,validate,install});root.DeadwallFactions219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL,root.document);
})(globalThis);
