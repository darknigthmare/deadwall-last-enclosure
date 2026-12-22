/* Voisins (docs/GAME_BIBLE.md §4.3 à §4.5) : registre des factions, tirage par la graine, lieux, activation volontaire.
   - Registre : une définition par faction (`define`, fichiers src/faction-*219.js). Les Rouleurs et les Relais restent
     portés par src/factions217.js ; ils ne figurent ici que pour le tirage.
   - Tirage : `draw(seed)`, fonction pure de la graine, sans flux de génération. Quatre à six factions, Relais toujours. La
     liste est écrite dans la sauvegarde au premier pas de jeu et n'est jamais montrée au joueur.
   - Lieux : `places(world)`, un lieu régional DÉJÀ généré par faction. Rien n'est écrit dans le monde.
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
   hungry:'Il n’y a pas eu assez pour le repas des enfants. Ils n’ont rien demandé.'})});
 const say=(text,vars={})=>text.replace(/\{(\w+)\}/g,(m,key)=>vars[key]??m);
 const registry=new Map();
 /* Définition d'une faction de troc :
    { id, name, tag, color, uses (titre du lieu), initial() → champs propres (entiers ou booléens), valid?(s,r), glyph(c,x,y),
      roaming? (connue sans repérage), meet?(s,wave), tick(k) → vrai si l'état a changé, offer(k) → texte, actions(k) → liste,
      here?(s) (repère visible), beds?(s,r) (logements occupés), fate?(s) (sort lu par le Registre) }.
    `k` : contexte rendu par `ctx`. Une faction `legacy` n'a que `id` et `name`. */
 function define(def){
  if(!def||!R.pool.includes(def.id)||registry.has(def.id)||typeof def.name!=='string'||!def.legacy&&(!R[def.id]||!TEXTS[def.id]||!(def.uses instanceof RegExp)||['initial','glyph','tick','offer','actions'].some(k=>typeof def[k]!=='function')))throw Error('Faction 219 invalide ou dupliquée.');
  registry.set(def.id,Object.freeze({...def}));
 }
 define({id:'rouleurs',name:'Les Rouleurs',legacy:true});define({id:'relais',name:'Les Relais',legacy:true});
 const defined=()=>R.pool.filter(id=>registry.has(id)),trades=ids=>(ids||[]).filter(id=>!registry.get(id).legacy);
 // Sel fixe : le changer changerait les voisins de toute graine. Celui-ci donne les Rouleurs aux graines 17117 et 4242, dont
 // les tests de factions217 et outposts217 dépendent, avec six factions au registre comme avec dix.
 const SALT='voisins2';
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
   if(s.rep<r.rep[0]||s.rep>r.rep[1]||!s.met&&JSON.stringify(clean)!==JSON.stringify(model)||registry.get(id).valid?.(s,r)===false)bad();
  }
  return{version:1,active:raw.active,drawn:d&&[...d],factions};
 }
 function standing(rep,met=true){return!met?'Inconnue':rep>=R.ententeAt?'Entente':rep<0?'Tension':rep===0?'Repérée':'En contact';}
 // Lieux : fonction pure du monde, dans l'ordre de `pool`. Ni remarquable, ni infecté, ni repaire 217 ; d'abord à moins de `near` m.
 const placeCache=new WeakMap();
 function places(world){
  if(!world?.home)return Object.freeze({});
  const known=placeCache.get(world);if(known)return known;
  // Monde sans bord (génération 12) : pas de liste globale, un voisinage borné suffit.
  const list=Array.isArray(world.pois)?world.pois:world.sitesNear?.(world.home.x,world.home.y,Math.min(P.max,C.WorldOpen217Rules.nearMaxRadius))||[];
  const taken=new Set([...(need('DeadwallRemarkable217','./remarkable217.js')?.select?.(world)||[]),...Object.values(F.lairs(world)).filter(Boolean)].map(e=>e.id)),out={};
  for(const id of trades(defined())){
   const def=registry.get(id);let best=null;
   for(const p of list){
    if(!p||taken.has(p.id)||p.occupation==='infected'||!def.uses.test(F.title(p)))continue;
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
   return{g,s,r,text,place,wave:wave(),entente:s.rep>=R.ententeAt,where:()=>where(place),bag:F.bagText,credit:B.credit,room:B.room,
    shift:n=>{s.rep=C.clamp(s.rep+n,r.rep[0],r.rep[1]);},
    say:(name,tone,bag)=>g.notify?.(say(text[name],{ou:where(place),sac:bag?F.bagText(bag):''}),tone),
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
   if(!state.drawn){state.drawn=draw(g.world.seed);state.factions=blanks(state.drawn);changed=true;}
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
   B.activate();state={...fresh(),drawn:R.pool.filter(id=>kept.has(id))};state.factions=blanks(state.drawn);key='';
   g.notify?.('D-17 n’est plus seule à tenir. D’autres vivants passent sur les routes ; vous les connaîtrez en les rencontrant.');g.audio?.ui?.();g.save(false);return{ok:true};
  }
  function actions(){
   if(!active()){const q=activateQuote();return[{id:'activate',label:'Ouvrir cette campagne aux autres vivants',description:'Conserve le monde, les stocks et les relations déjà nouées. Des factions s’installent autour de D-17 et se découvrent en jeu. Sans coût, sans retour.',disabled:!q.ok,reason:q.reason||'Définitif.',run:activate}];}
   return met().flatMap(id=>registry.get(id).actions(ctx(id)));
  }
  const act=id=>actions().find(a=>a.id===id)?.run()||{ok:false,reason:'Action indisponible.'};
  const standingOf=id=>{const s=state.factions[id];return s?registry.get(id).fate?.(s)==='sheltered'?'À D-17':standing(s.rep,s.met):'Inconnue';};
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant l’arrivée des voisins. Vous pouvez l’ouvrir depuis le dépôt, une fois pour toutes.',rows:[{label:'Autres vivants',value:B.active()?'Rouleurs et Relais seulement':'Absents de cette campagne'}]};
   const ids=met();
   if(!ids.length)return{summary:'D’autres vivants tiennent quelque part. On les connaît en les rencontrant : sur la route, ou devant leur porte.',rows:[{label:'Autres vivants',value:'Personne n’a encore été rencontré.'}]};
   return{summary:'Des gens qui tiennent hors de D-17, chacun à leur manière. Aucun ne menace l’enceinte ; tout se règle au dépôt.',
    rows:ids.flatMap(id=>{const k=ctx(id),name=registry.get(id).name;return[{label:name,value:standingOf(id)+' — '+k.text.who+'. À voir : '+k.text.sign+'.'},{label:'Affaires · '+name,value:registry.get(id).offer(k)},{label:'Lieu · '+name,value:k.place?k.where().slice(2)+'.':'Aucun lieu connu.'}];})};
  }
  // Repères dessinés par factions217 (atlas et région), avec le signe matériel de la faction.
  function marks(){
   if(!active())return[];
   return met().map(id=>{const def=registry.get(id),p=places(world())[id];return p&&def.here?.(state.factions[id])!==false?{id,x:p.x,y:p.y,color:def.color,text:def.tag+' · '+p.title,glyph:def.glyph,range:P.max}:null;}).filter(Boolean);
  }
  // Premier voisin accueilli, rallié ou détruit : lu par le Registre (chapitre VI).
  const fate=()=>met().map(id=>registry.get(id).fate?.(state.factions[id])).find(f=>f&&f!=='free')||'free';
  // Les logements donnés restent occupés.
  const metrics=g.refreshMetrics;
  if(typeof metrics==='function')g.refreshMetrics=function(...args){
   const result=metrics.apply(this,args),beds=met().reduce((n,id)=>n+(registry.get(id).beds?.(state.factions[id],R[id])||0),0);
   if(beds)this.housing=Math.max(1,this.housing-beds);return result;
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
   for(const[id,title,last,note]of lines){const p=card.parts[id];p.small.textContent='VOISINS · TROC';p.title.textContent=title;p.last.textContent=last;p.note.textContent=note;}
   return true;
  }
  const updateUI=g.updateUI;
  if(typeof updateUI==='function')g.updateUI=function(...args){const result=updateUI.apply(this,args);render();return result;};
  const api=Object.freeze({active,present,drawn:()=>state.drawn?[...state.drawn]:null,met,standing:standingOf,reputation:id=>state.factions[id]?.rep??null,place:id=>present(id)?places(world())[id]||null:null,fate,
   activateQuote,activate,actions,act,tick,sight,marks,render,overview,snapshot:()=>validate(state)});g.factions219=api;
  g.expansions.register({id:'factions219',title:'Voisins',overview,actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);key='';},reset:()=>{state=fresh();key='';}});
  return api;
 }
 const api=Object.freeze({TEXTS,define,defined,draw,places,standing,initial,fresh,validate,install});root.DeadwallFactions219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL,root.document);
})(globalThis);
