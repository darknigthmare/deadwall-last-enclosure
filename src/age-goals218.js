/* Objectifs d'âge 218 (docs/GAME_BIBLE.md §6.1 et §6.3) : un objectif court par système qu'un âge ouvre,
   pour les NOUVELLES campagnes seulement. Le premier demande de recruter un ouvrier (cinquième point de la
   première heure, absent des objectifs d'origine).
   Un objectif est tenu par un geste réel du joueur : recruter, poser un ralliement, choisir une section, ouvrir le
   menu que l'âge vient de révéler. Ce module lit le résultat de ces gestes et ne retient que la liste des objectifs
   tenus : il ne crée ni ressource, ni récompense, ni tirage, ni horloge, et ne change aucune règle.
   Une campagne commencée avant lui reste sans objectifs d'âge. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),R=C.AgeGoals218Rules;
 const freeze=value=>{if(value&&typeof value==='object'){for(const v of Object.values(value))freeze(v);Object.freeze(value);}return value;};
 // Table de présentation. `reveal` : entrée de la révélation par âge (src/age-reveal.js) dont l'objectif suit l'âge ;
 // `age` : âge de repli (indice de CITY_TIERS) si cette entrée manque. `by` : geste qui tient l'objectif —
 // recruit (métiers), rally, squad, id (bouton), view (dossier de terrain), pack (fiche d'opérations).
 const GOALS=freeze([
  {key:'worker',age:0,by:{recruit:['worker']},text:'Recrutez un ouvrier : il récolte et dépose à votre place.'},
  {key:'soldiers',reveal:'soldiers',age:1,by:{recruit:['soldier']},text:'Recrutez un fusilier à la caserne.'},
  {key:'rally',reveal:'rally',age:1,by:{rally:true},text:'Posez un point de ralliement pour vos fusiliers (touche G).'},
  {key:'specialists',reveal:'specialists',age:2,by:{recruit:['medic','engineer']},text:'Recrutez un secouriste ou un ingénieur.'},
  {key:'sorties',reveal:'sorties',age:2,by:{view:'operations'},text:'Ouvrez le dossier « Sorties » avant de quitter les murs.'},
  {key:'corpses',reveal:'corpses',age:2,by:{pack:'corpseChain217'},text:'Ouvrez la fiche « Corps et salubrité » : les corps déblayés restent à traiter.'},
  {key:'squads',reveal:'squads',age:3,by:{squad:true},text:'Choisissez une section de fusiliers (touches 4, 5, 6).'},
  {key:'logistics',reveal:'logistics',age:3,by:{view:'logistics'},text:'Ouvrez le dossier « Logistique ».'},
  {key:'weather',reveal:'weather',age:4,by:{id:'weather193Open193'},text:'Consultez le bulletin météo avant la nuit.'},
  {key:'water',reveal:'water',age:4,by:{pack:'cityWater215'},text:'Ouvrez la fiche « Eau de la cité » : la cité boit désormais ses citernes.'},
  {key:'territories',reveal:'territories',age:5,by:{view:'territories'},text:'Ouvrez le dossier « Quartiers » et tenez un premier poste.'},
  {key:'expeditions',reveal:'expeditions',age:5,by:{id:'expOpen'},text:'Ouvrez « Expéditions et voiture ».'},
  {key:'circuits',reveal:'circuits',age:5,by:{id:'grid12Open'},text:'Ouvrez les réserves électriques : les circuits se règlent un par un.'},
  {key:'laws',reveal:'laws',age:7,by:{pack:'cityLaws217'},text:'Ouvrez la fiche « Lois de la cité » : chaque loi coûte du moral.'},
  {key:'works',reveal:'works',age:9,by:{pack:'greatWorks217'},text:'Ouvrez la fiche « Grands ouvrages » et choisissez une emprise.'}
 ]);
 const KEYS=GOALS.map(goal=>goal.key),FIELDS=['version','active','done'];
 const sorted=list=>KEYS.filter(key=>list.includes(key));
 function initial(){return{version:1,active:false,done:[]};}
 function fresh(){return{version:1,active:true,done:[]};}
 function validate(raw){
  if(raw===undefined)return initial();
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||typeof raw.active!=='boolean'||!Array.isArray(raw.done)
   ||Object.keys(raw).length!==FIELDS.length||Object.keys(raw).some(key=>!FIELDS.includes(key))
   ||raw.done.some(key=>typeof key!=='string'||!KEYS.includes(key))||new Set(raw.done).size!==raw.done.length
   ||raw.done.join('|')!==sorted(raw.done).join('|')||!raw.active&&raw.done.length)throw Error('Objectifs d’âge invalides.');
  return{version:1,active:raw.active,done:[...raw.done]};
 }
 // Âge de chaque objectif : celui du menu qu'il accompagne, lu dans la table de révélation.
 let table=null;
 function goals(){
  if(table)return table;
  const Reveal=need('DeadwallAgeReveal','./age-reveal.js'),entries=Reveal?.rules?.(C)?.entries||[];
  const last=C.CITY_TIERS.length-1;
  const built=freeze(GOALS.map(goal=>{const entry=goal.reveal?entries.find(e=>e.key===goal.reveal):null;return{...goal,age:Math.max(0,Math.min(last,entry?entry.age:goal.age))};}));
  // Tant que la table de révélation n'est pas chargée, les âges de repli servent sans être retenus.
  if(entries.length)table=built;
  return built;
 }
 const title=age=>{const name=C.CITY_TIERS[age].name;return name.charAt(0)+name.slice(1).toLowerCase();};
 // Objectifs proposés à l'âge donné : ouverts, non tenus, pas plus vieux que `keepAges` âges ; les plus anciens d'abord.
 function pending(done,age,limit=Infinity){
  return goals().filter(goal=>goal.age<=age&&age-goal.age<=R.keepAges&&!done.includes(goal.key)).sort((a,b)=>a.age-b.age).slice(0,limit);
 }
 function install(g,doc=root.document){
  if(g.ageGoals218)return g.ageGoals218;if(!g.expansions)throw Error('Installer les opérations avant les objectifs d’âge.');
  let state=initial();
  const active=()=>state.active,age=()=>{const n=Math.floor(Number(g.tier?.id));return Number.isFinite(n)?Math.max(0,Math.min(C.CITY_TIERS.length-1,n)):0;};
  const live=()=>active()&&g.state==='playing'&&!g.gameOver;
  // Un objectif n'est tenu que si son âge est atteint : un geste fait trop tôt ne coche rien d'avance.
  function complete(key){
   const goal=goals().find(item=>item.key===key);
   if(!goal||!live()||goal.age>age()||state.done.includes(key))return false;
   state.done=sorted([...state.done,key]);return true;
  }
  const match=(kind,value)=>{for(const goal of goals())if(Array.isArray(goal.by[kind])?goal.by[kind].includes(value):goal.by[kind]===value)complete(goal.key);};
  // Gestes du moteur : seul un résultat réussi compte, et la valeur rendue n'est jamais changée.
  const after=(name,fn)=>{const old=g[name];if(typeof old!=='function')return;g[name]=function(...args){const result=old.apply(this,args);if(result)try{fn(...args);}catch(error){/* lecture facultative */}return result;};};
  after('recruit',kind=>match('recruit',kind));
  after('placeSquadRally',()=>match('rally',true));
  after('selectSquad',()=>match('squad',true));
  const opened=(kind,id)=>match(kind,id);
  // Ouvertures de menus : clics sur des contrôles existants, branchés une fois quand ils apparaissent.
  const bound=new WeakSet();
  const listen=(node,kind,id)=>{if(!node||typeof node.addEventListener!=='function'||bound.has(node))return;bound.add(node);node.addEventListener('click',()=>opened(kind,id));};
  function bind(){
   if(!doc?.getElementById)return;
   const nav=doc.getElementById('commandPanel-field')?.querySelector?.('.field-nav');
   for(const goal of goals()){
    if(goal.by.id)listen(doc.getElementById(goal.by.id),'id',goal.by.id);
    if(goal.by.pack)listen(doc.getElementById('expansionTab-'+goal.by.pack),'pack',goal.by.pack);
    if(goal.by.view)for(const node of nav?.children||[])if(node.dataset?.fieldView===goal.by.view)listen(node,'view',goal.by.view);
   }
  }
  // Fiche d'opérations réellement affichée : lue sur la liste des opérations, sans la modifier.
  function watchPack(){
   if(!live()||g.expansionUI?.isOpen?.()!==true)return;
   const id=doc?.getElementById?.('playerOperationSelect196')?.value;if(typeof id==='string'&&id)opened('pack',id);
  }
  const shown=()=>live()?pending(state.done,age(),R.shown):[];
  // Les parcours automatisés gardent le panneau d'origine, comme pour la révélation par âge.
  const quiet=()=>g.ageReveal?.bypassed===true;
  let box=null,head=null,lines=[],key=null;
  function paint(){
   if(!doc?.getElementById||!doc.createElement)return;
   const list=quiet()?[]:shown();
   if(!box){
    if(!list.length)return;
    const host=doc.getElementById('objectiveCounter')?.parentNode;if(!host||typeof host.appendChild!=='function')return;
    box=doc.createElement('div');box.id='ageGoals218';box.setAttribute?.('role','status');
    head=doc.createElement('small');head.textContent='NOUVEAU À CET ÂGE';box.appendChild(head);host.appendChild(box);
   }
   const next=list.map(goal=>goal.key).join('|');
   if(next!==key){
    key=next;
    for(const line of lines)line.remove?.();lines=[];
    for(const goal of list){const line=doc.createElement('p');line.textContent='▸ '+goal.text;line.dataset&&(line.dataset.ageGoal=goal.key);box.appendChild(line);lines.push(line);}
   }
   box.hidden=!list.length;
  }
  function refresh(){bind();watchPack();paint();}
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant les objectifs d’âge : elle n’en propose pas. Rien d’autre ne change.',rows:[{label:'Objectifs d’âge',value:'Sans objet.'}]};
   const now=age(),open=goals().filter(goal=>goal.age<=now),held=open.filter(goal=>state.done.includes(goal.key)).length;
   const rows=open.map(goal=>({label:title(goal.age),value:goal.text+(state.done.includes(goal.key)?' — Fait.':now-goal.age>R.keepAges?' — Passé.':' — À faire.')}));
   const later=goals().find(goal=>goal.age>now);
   if(later)rows.push({label:'Ensuite',value:'L’âge « '+title(later.age)+' » ouvrira de nouveaux menus, chacun avec son objectif.'});
   return{summary:'Chaque âge ouvre des menus ; chacun vient avec un objectif court, tenu par un geste réel. Aucune récompense, aucune pénalité : '+held+' tenu'+(held>1?'s':'')+' sur '+open.length+' ouvert'+(open.length>1?'s':'')+'.',rows};
  }
  const updateUI=g.updateUI;
  if(typeof updateUI==='function')g.updateUI=function(...args){const result=updateUI.apply(this,args);try{refresh();}catch(error){/* affichage facultatif */}return result;};
  const api=Object.freeze({active,done:()=>[...state.done],pending:()=>shown().map(goal=>goal.key),opened,refresh,overview,actions:()=>[],snapshot:()=>validate(state)});
  g.ageGoals218=api;
  g.expansions.register({id:'ageGoals218',title:'Objectifs d’âge',overview,actions:api.actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);key=null;},reset:()=>{state=fresh();key=null;}});
  return api;
 }
 const api=Object.freeze({GOALS,KEYS,initial,fresh,validate,goals,pending,install});root.DeadwallAgeGoals218=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
