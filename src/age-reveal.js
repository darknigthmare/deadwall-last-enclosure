// Révélation de l'interface par âge (docs/GAME_BIBLE.md §6).
// Présentation seulement : ce module pose ou retire un attribut sur des contrôles existants.
// Il ne lit ni n'écrit aucun stock, aucune règle, aucun tirage et aucune sauvegarde.
// Il masque aussi les fiches d'opérations d'un système fermé (onglet et entrée de liste, jamais la fiche ouverte) et
// retient les raccourcis clavier d'un système encore masqué : la touche ne fait rien d'autre, aucune règle n'est lue.
// Il annonce aussi, une fois, ce qu'un âge atteint en cours de partie ouvre sans contrôle propre (filière des
// corps) : seulement au passage de l'âge, jamais au chargement d'une campagne ni à la reprise.
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DeadwallAgeReveal=api;
 if(root.document){
  const mount=()=>root.setTimeout(()=>{if(root.DEADWALL)api.install(root.DEADWALL,root.document);},0);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
})(globalThis,function(root){
 'use strict';
 const ATTRIBUTE='data-age-veiled',REMIND_SECONDS=6;
 // Table de présentation, pas d'équilibrage : `age` est l'indice de CITY_TIERS (0 = Refuge).
 // Elle vit ici et non dans core.js parce qu'aucune règle de simulation ne la lit.
 function rules(C){
  const tiers=C.CITY_TIERS,entries=Object.freeze([
   {key:'soldiers',label:'Fusiliers',age:C.SURVIVORS.soldier.tier,ids:['recruitSoldier']},
   {key:'rally',label:'Point de ralliement',age:1,ids:['setRally'],keys:['KeyG','KeyT']},
   {key:'crew',label:'Dossier de l’équipe',age:1,fieldViews:['crew']},
   {key:'specialists',label:'Spécialistes',age:Math.min(C.SURVIVORS.medic.tier,C.SURVIVORS.engineer.tier),ids:['specialistCommandButton']},
   {key:'sorties',label:'Sorties',age:2,fieldViews:['operations']},
   {key:'siege',label:'Siège et secours',age:2,fieldViews:['siege']},
   {key:'linecare',label:'Entretien des lignes',age:2,fieldViews:['linecare'],keys:['KeyK']},
   {key:'corpses',label:'Corps et salubrité',age:C.CorpseChain217Rules?.startAge??2,packs:['corpseChain217']},
   {key:'outposts',label:'Avant-postes',age:C.Outposts217Rules?.startAge??2,packs:['outposts217']},
   {key:'squads',label:'Sections de fusiliers',age:3,ids:['squadCommandButton','hud143Squads'],keys:C.SQUAD_RULES?.keys||[]},
   {key:'logistics',label:'Logistique',age:3,fieldViews:['logistics']},
   {key:'weather',label:'Bulletin météo',age:4,ids:['weather193Open193']},
   {key:'water',label:'Eau de la cité',age:C.CityWater215Rules?.startAge??4,packs:['cityWater215','cityWater219']},
   {key:'territories',label:'Quartiers',age:5,fieldViews:['territories']},
   {key:'expeditions',label:'Expéditions et voiture',age:5,ids:['expOpen']},
   {key:'districts',label:'Districts',age:C.DistrictCommand219Rules?.startAge??5,ids:['districtsList'],packs:['districtCommand219']},
   {key:'circuits',label:'Circuits électriques',age:5,ids:['grid12CircuitsTitle','grid12Filters','grid12Circuits','grid12Pages','grid12CircuitsNote']},
   {key:'giants',label:'Rôles des géants',age:C.VerticalCitadel175?.siege?.kinds?.breaker?.tier??6,packs:['giantRoles219']},
   {key:'laws',label:'Lois de la cité',age:C.CityLaws217Rules?.startAge??7,packs:['cityLaws217','cityLaws219']},
   {key:'sacrifice',label:'Sacrifice d’un secteur',age:C.Sectors219Rules?.sacrifice.startAge??8,ids:[2,3,4,5,6,7,8].map(rank=>'cityRadio217-d'+rank+'-sacrifice')},
   {key:'works',label:'Grands ouvrages',age:C.GreatWorks217Rules?.startAge??9,packs:['greatWorks217','greatWorks219']}
  ].map(entry=>Object.freeze({key:entry.key,label:entry.label,age:entry.age,ids:Object.freeze(entry.ids||[]),fieldViews:Object.freeze(entry.fieldViews||[]),packs:Object.freeze(entry.packs||[]),keys:Object.freeze([...(entry.keys||[])])})));
  const normalizeAge=age=>{const n=Math.floor(Number(age));return Number.isFinite(n)?Math.max(0,Math.min(tiers.length-1,n)):0;};
  const visible=(entry,age,revealAll=false)=>revealAll===true||normalizeAge(age)>=entry.age;
  const pending=(age,revealAll=false)=>revealAll===true?[]:entries.filter(entry=>!visible(entry,age,false));
  const next=(age,revealAll=false)=>{const list=pending(age,revealAll);if(!list.length)return null;const target=Math.min(...list.map(entry=>entry.age));return Object.freeze({age:target,name:tiers[target].name,entries:Object.freeze(list.filter(entry=>entry.age===target))});};
  // Raccourci d'un système encore masqué : l'entrée qui le retient, sinon rien.
  const shortcut=(code,age,revealAll=false)=>pending(age,revealAll).find(entry=>entry.keys.includes(code))||null;
  return Object.freeze({version:2,entries,normalizeAge,visible,pending,next,shortcut});
 }
 function query(name){try{return new URLSearchParams(root.location?.search||'').get(name);}catch{return null;}}
 // Les parcours automatisés et l'atelier auteur gardent l'interface complète, sauf demande explicite.
 function bypassed(){
  if(query('agereveal')==='1')return false;
  if(query('agereveal')==='0'||query('tools')==='1')return true;
  return root.navigator?.webdriver===true;
 }
 function install(g,doc){
  const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null);
  if(!g||!doc||!C?.CITY_TIERS||g.ageReveal)return false;
  const table=rules(C),off=bypassed();
  const revealAll=()=>off||g.settings?.revealAll===true;
  const age=()=>table.normalizeAge(g.tier?.id);
  function nodes(entry){
   const found=[];
   for(const id of entry.ids){const node=doc.getElementById(id);if(node)found.push(node);}
   if(entry.fieldViews.length){
    const nav=doc.getElementById('commandPanel-field')?.querySelector?.('.field-nav');
    for(const node of nav?.children||[])if(entry.fieldViews.includes(node.dataset?.fieldView))found.push(node);
   }
   // Fiches d'opérations : l'onglet et l'entrée de la liste déroulante ; la fiche déjà ouverte reste lisible.
   for(const id of entry.packs){
    const tab=doc.getElementById('expansionTab-'+id);if(tab)found.push(tab);
    for(const group of doc.getElementById('playerOperationSelect196')?.children||[])for(const option of group.value===id?[group]:group.children||[])if(option.value===id)found.push(option);
   }
   return found;
  }
  const hasBattery=()=>{for(const b of g.world?.buildings?.values?.()||[])if(b.completed&&b.def?.battery)return true;return false;};
  // De même, le sacrifice reste offert aux campagnes d'avant les secteurs et à qui en a déjà donné la consigne.
  const sacrificeKnown=()=>!g.sectors219?.active?.()||[2,3,4,5,6,7,8].some(rank=>g.cityRadio217?.districtOrder?.(rank)==='sacrifice');
  function apply(){
   const active=g.state==='playing',current=age(),all=revealAll();
   for(const entry of table.entries){
    // Décision de l'utilisateur : on ne retire jamais un contrôle utile — les circuits s'ouvrent dès la première batterie.
    const veiled=active&&!table.visible(entry,current,all)&&!(entry.key==='circuits'&&hasBattery())&&!(entry.key==='sacrifice'&&sacrificeKnown());
    for(const node of nodes(entry)){
     const has=node.getAttribute?.(ATTRIBUTE)==='true';
     if(veiled&&!has)node.setAttribute(ATTRIBUTE,'true');
     else if(!veiled&&has)node.removeAttribute(ATTRIBUTE);
    }
   }
   const note=doc.getElementById('settingsRevealNote');
   if(note){
    const next=table.next(current,all),text=all?'Tous les menus sont affichés.':next?`Prochain âge, ${next.name} : ${next.entries.map(entry=>entry.label).join(', ')}.`:'Tous les menus de votre cité sont ouverts.';
    if(note.textContent!==text)note.textContent=text;
   }
   return true;
  }
  // Annonces d'âge : une par système, au moment où la cité atteint l'âge, si le système est actif dans la campagne.
  const arrivals=Object.freeze([
   {key:'corpses',age:C.CorpseChain217Rules?.startAge??2,on:()=>g.corpseChain217?.open?.()===true,
    text:()=>title(C.CorpseChain217Rules?.startAge??2)+' : la filière des corps s’ouvre. Les corps déblayés des murs restent à traiter : bûcher ou fosse, fiche « Corps et salubrité » des opérations. Trop de corps laissés rendent la cité malade.'}
  ]);
  const title=n=>{const name=C.CITY_TIERS[n].name;return name.charAt(0)+name.slice(1).toLowerCase();};
  let seenWorld=null,seenAge=null;
  function announce(){
   if(g.state!=='playing'||!g.world){seenWorld=null;seenAge=null;return;}
   const now=age();
   // Nouvelle campagne ou reprise : l'âge courant est déjà connu, rien n'est annoncé.
   if(seenWorld!==g.world){seenWorld=g.world;seenAge=now;return;}
   if(now<=seenAge){seenAge=Math.max(seenAge,now);return;}
   const from=seenAge;seenAge=now;
   for(const a of arrivals)if(a.age>from&&a.age<=now&&a.on())g.notify?.(a.text(),'normal');
  }
  // Raccourcis : la touche d'un système masqué est retenue avant le moteur, avec un rappel espacé.
  let reminded=-Infinity;
  const shortcutVeiled=code=>g.state==='playing'?table.shortcut(code,age(),revealAll()):null;
  function onKey(event){
   if(!event||event.ctrlKey||event.altKey||event.metaKey)return false;
   if(event.target?.closest?.('input,select,textarea,[contenteditable="true"]'))return false;
   // En région, ces touches ont un autre sens (T : cible suivante) : la table de la cité ne s'y applique pas.
   if(g.frontier?.active?.())return false;
   const entry=shortcutVeiled(event.code);if(!entry)return false;
   event.stopPropagation?.();event.preventDefault?.();
   const now=Number(g.elapsed)||0;
   if(!event.repeat&&now-reminded>=REMIND_SECONDS){reminded=now;g.notify?.(entry.label+' : ce raccourci s’ouvre à l’âge « '+title(entry.age)+' ».','normal');}
   return true;
  }
  root.addEventListener?.('keydown',onKey,true);
  const wrap=name=>{const old=g[name];if(typeof old!=='function')return;g[name]=function(...args){const result=old.apply(this,args);apply();return result;};};
  wrap('updateUI');wrap('showCommand');
  const updateUI=g.updateUI;if(typeof updateUI==='function')g.updateUI=function(...args){const result=updateUI.apply(this,args);try{announce();}catch(error){/* annonce facultative */}return result;};
  g.ageReveal=Object.freeze({apply,announce,onKey,shortcutVeiled,bypassed:off,pending:()=>table.pending(age(),revealAll()),next:()=>table.next(age(),revealAll())});
  apply();return true;
 }
 return Object.freeze({install,rules,ATTRIBUTE,bypassed});
});
