/* Milieu et nature 219 (docs/GAME_BIBLE.md §7.13, « des graines qui comptent », suite) : NOUVELLES campagnes seulement.
   Le milieu de la cité (src/biome217.js, famille figée dans la sauvegarde) pèse désormais sur trois autres calculs
   existants, par des facteurs modestes et sans aucun tirage :
   - production automatisée : scierie, concasseur, centre de recyclage et leurs suites reprennent le facteur de récolte
     de la famille (bois, pierre, ferraille) ;
   - nature : cadence de la cueillette et du ramassage, de la préparation du gibier et de la pêche (la durée du geste
     est divisée par le facteur ; les quantités, finies, ne changent pas) ;
   - gisements de D-17 : une seule fois, à la fondation (avant tout pas de simulation), la quantité des gisements du type avantagé monte et celle du
     type contraint baisse. Aucun gisement n'est créé ni retiré ;
   - placement des gisements (`C.DepositLayout219Rules`, version 1) : au plan métrique, la famille groupe les gisements à la
     création de la campagne. La marque `exploration125.depositLayout` garde version et famille dans la sauvegarde et dans la
     recette de rejeu ; sans elle, la carte est celle d'avant, au bit près. Aucun tirage : tout vient du hachage de la graine
     et de l'identifiant du gisement.
   Ce module lit la famille chez biome217 et n'y écrit rien. Une campagne commencée avant cette règle garde tous ses
   facteurs à 1 et ses gisements tels quels, sauf décision du joueur ;
   les gisements, eux, restent alors tels quels (src/campaign-renewal219.js). */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.BiomeNature219Rules,F=C.Biome217Rules.families,L=C.DepositLayout219Rules;
 const KEYS=['version','active','deposits'],NEUTRAL='neutral',DEPOSITS=Object.keys(R.production),GESTURES=['forage','game','fish'];
 // Famille relevée par la sonde, par graine et versions du monde : fonction pure, gardée pour ne pas la recalculer.
 const PROBED=new Map();
 const LABELS=Object.freeze({food:'nourriture',fuel:'carburant',forage:'cueillette et ramassage',game:'préparation du gibier',fish:'pêche',wood:'bois',stone:'pierre',scrap:'ferraille'});
 function initial(){return{version:1,active:false,deposits:null};}
 function fresh(){return{version:1,active:true,deposits:null};}
 function validate(raw){
  if(raw===undefined)return initial();
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||typeof raw.active!=='boolean'
   ||Object.keys(raw).length!==KEYS.length||Object.keys(raw).some(k=>!KEYS.includes(k))
   ||raw.deposits!==null&&raw.deposits!==NEUTRAL&&!(typeof raw.deposits==='string'&&Object.hasOwn(F,raw.deposits))
   ||!raw.active&&raw.deposits!==null)throw Error('Milieu et nature 219 invalide.');
  return{version:1,active:raw.active,deposits:raw.deposits};
 }
 const known=family=>typeof family==='string'&&Object.hasOwn(F,family);
 // Facteur de cadence d'un geste de terrain pour une famille ; 1 hors table.
 function natureFactor(family,gesture){const n=known(family)?R.nature[family]:null;return n&&Object.hasOwn(n,gesture)?n[gesture]:1;}
 // Facteur de production d'un bâtiment : celui de la récolte de sa famille, pour les seuls bâtiments de `production`.
 function productionFactor(family,type,key){
  if(!known(family)||!Object.hasOwn(R.production,key)||!R.production[key].includes(type))return 1;
  const d=F[family];return d.bonus.key===key?d.bonus.factor:d.malus.key===key?d.malus.factor:1;
 }
 // Facteur de richesse des gisements d'un type : `rich` pour l'avantage, `poor` pour la contrainte, 1 sinon.
 function depositFactor(family,type){
  if(!known(family)||!DEPOSITS.includes(type))return 1;
  const d=F[family];return d.bonus.key===type?R.deposits.rich:d.malus.key===type?R.deposits.poor:1;
 }
 const percent=factor=>(factor>=1?'+':'−')+Math.round(Math.abs(factor-1)*100)+' %';
 // Famille relevée par la sonde pour une graine et des versions de région ; `neutral` sans milieu, exception si la sonde échoue.
 function familyFor(seed,p){
  const key=p.generation===12?null:[seed,p.generation,p.ecologyVersion,p.hydrologyVersion,p.landscape189||'classic'].join('|');
  if(key&&PROBED.has(key))return PROBED.get(key);
  const W=root.DeadwallFrontierWorld||require('./frontier-world.js'),B=root.DeadwallBiome217||require('./biome217.js');
  const world=W.biomeProbe(seed,p.generation,{detailVersion:p.detailVersion,ecologyVersion:p.ecologyVersion,hydrologyVersion:p.hydrologyVersion,...(p.landscape189?{landscape189:p.landscape189}:{})});
  const f=world?B.dominant(world):null,family=known(f)?f:NEUTRAL;
  if(key){if(PROBED.size>=64)PROBED.clear();PROBED.set(key,family);}
  return family;
 }
 // Marque de placement d'une campagne neuve, `undefined` sans milieu relevé : la carte garde alors la place de la graine.
 function newLayout(seed,landscape){
  try{const v=root.DeadwallWorldPack131.startVersions(C.Frontier.normalize(C.Frontier.initial()),undefined,true,landscape),family=familyFor(seed,v);return known(family)?Object.freeze({version:L.version,family}):undefined;}
  catch{return undefined;}
 }
 function validateLayout(raw){
  if(raw===undefined)return undefined;
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==2||raw.version!==L.version||!known(raw.family))throw RangeError('Placement des gisements invalide.');
  return Object.freeze({version:raw.version,family:raw.family});
 }
 // Pose les gisements mobiles type par type, dans l'ordre de la table : le premier prend les meilleures poches libres.
 // `fits(node,x,y)` : place libre à cet instant ; `pack(nodes)` : rangement qui respecte routes, bâtis et voisins, faux s'il
 // échoue. `nodes` arrive déjà trié, les autres types gardent la place de la graine. Rend faux au premier échec.
 function group(layout,nodes,seed,centre,fits,pack){
  const table=L.families[layout.family],spots={};
  // Hachage entier mélangé (graine, identifiant, usage) → [0, 1[.
  const hash=(a,b)=>{let h=Math.imul(seed^0x219D39,0x9E3779B1)^Math.imul(a+1,0x85EBCA6B)^Math.imul(b+1,0xC2B2AE35);h=Math.imul(h^h>>>15,0x2C1B3C6D);h=Math.imul(h^h>>>12,0x297A2D39);return((h^h>>>15)>>>0)/4294967296;};
  // Point `k` de l'ellipse d'un amas : réparti au hasard du hachage, uniforme en surface.
  const inside=(p,r,k)=>{const a=hash(k,5)*Math.PI*2,d=Math.sqrt(hash(k,6)),u=Math.cos(a)*d*r.long,v=Math.sin(a)*d*r.wide,c=Math.cos(p.turn),s=Math.sin(p.turn);return{x:Math.round((p.x+u*c-v*s)*100)/100,y:Math.round((p.y+u*s+v*c)*100)/100};};
  // Les véhicules des types absents de la table passent d'abord : ils sont les plus longs à loger et gardent la place de la graine.
  const others=nodes.filter(n=>!Object.hasOwn(table,n.type));if(!pack(others.filter(n=>n.body202)))return false;
  const axis=v=>centre+Math.max(-L.edge,Math.min(L.edge,v));
  for(const [t,type]of Object.keys(table).entries()){
   const r=table[type],own=nodes.filter(n=>n.type===type);if(!own.length)continue;
   if(!r.beside){
    const chosen=spots[type]=[];
    for(let i=0;i<r.groups;i++){
     let best=null;
     for(let c=0;c<L.spots;c++){
      const k=100+t*1000+i*40+c,a=hash(k,1)*Math.PI*2,d=r.from+hash(k,2)*(r.to-r.from),p={x:axis(Math.cos(a)*d),y:axis(Math.sin(a)*d),turn:hash(k,3)*Math.PI,room:0};
      // Place réellement libre dans l'ellipse, sans recouvrir un amas déjà choisi du même type.
      for(let q=0;q<L.samples;q++){const at=inside(p,r,q);if(!chosen.some(o=>Math.hypot(o.x-at.x,o.y-at.y)<r.long)&&fits(own[0],at.x,at.y))p.room++;}
      if(!best||p.room>best.room)best=p;
     }
     chosen.push(best);
    }
   }
   const centres=spots[r.beside||type];
   if(centres)for(const node of own)Object.assign(node,inside(centres[Math.floor(hash(node.id,4)*centres.length)],r,node.id));
   if(!pack(own))return false;
  }
  return pack(others.filter(n=>!n.body202));
 }
 // Phrase lisible d'un placement : « bois : massifs serrés, … ».
 const placing=layout=>layout?Object.entries(L.families[layout.family]).map(([type,r])=>LABELS[type]+' : '+r.name).join(' ; '):'';
 // Effets lisibles d'une famille : `{nature:[…],production:[…],deposits:[…]}`, chaque ligne `{key,factor,text}`.
 function describe(family){
  const line=(key,factor,label)=>Object.freeze({key,factor,text:label+' '+percent(factor)});
  if(!known(family))return Object.freeze({family:null,nature:Object.freeze([]),production:Object.freeze([]),deposits:Object.freeze([])});
  const nature=GESTURES.filter(k=>natureFactor(family,k)!==1).map(k=>line(k,natureFactor(family,k),LABELS[k]));
  const production=[];for(const key of DEPOSITS)for(const type of R.production[key]){const f=productionFactor(family,type,key);if(f!==1)production.push(line(type,f,C.BUILDINGS[type].name.toLowerCase()));}
  const deposits=DEPOSITS.filter(k=>depositFactor(family,k)!==1).map(k=>line(k,depositFactor(family,k),'gisements de '+LABELS[k]));
  return Object.freeze({family,nature:Object.freeze(nature),production:Object.freeze(production),deposits:Object.freeze(deposits)});
 }
 function install(g){
  if(g.biomeNature219)return g.biomeNature219;if(!g.expansions)throw Error('Installer les opérations avant le milieu et la nature.');
  let state=initial();
  // Mondes dont la quantité d'origine affichée (`maxAmount`) est déjà alignée sur la richesse appliquée.
  const aligned=new WeakSet();
  const active=()=>state.active;
  // Famille de la campagne : celle que biome217 a relevée et figée. Avant le relevé, aucun effet.
  function family(){
   if(!state.active||g.biome217?.active?.()!==true)return null;
   let f=null;try{f=g.biome217.family();}catch{f=null;}
   return known(f)?f:null;
  }
  // Lecture pour l'affichage : ne déclenche aucun relevé et ne fige rien (biome217 `profile` est une lecture seule).
  function shown(){
   if(!state.active||g.biome217?.active?.()!==true)return null;
   let f=null;try{f=g.biome217.profile().family;}catch{f=null;}
   return known(f)?f:null;
  }
  const factor=gesture=>natureFactor(family(),gesture);
  const yieldFactor=(b,key)=>b&&typeof b.type==='string'?productionFactor(family(),b.type,key):1;
  // Les petits décors récoltables (souches, gravats : `sceneryKind`) ne sont pas des gisements : leur quantité reste celle de la graine.
  const mine=n=>n&&!n.quarry219&&!n.sceneryKind&&DEPOSITS.includes(n.type)&&Number.isFinite(n.amount);
  // `origin219` garde la quantité générée : la fiche de graine (src/seed-card217.js) continue de décrire la carte de la graine.
  // Famille à la fondation, sans construire la région : la sonde des milieux (src/frontier-world.js `biomeProbe`) reçoit
  // les paramètres que src/frontier.js passera à `create()` et rend le même relevé que biome217 fera plus tard.
  function probe(){
   if(g.biome217?.active?.()!==true)return NEUTRAL;
   try{const p=g.frontier?.position?.(),seed=g.world?.seed;return p&&Number.isInteger(seed)?familyFor(seed,p):null;
   }catch{return null;}
  }
  // Richesse des gisements : appliquée une seule fois, à la fondation (enveloppe de `startNew`), avant tout pas de
  // simulation. Une sauvegarde prise avant l'application (sauvegarde de fondation, ou version d'avant ce correctif)
  // la reçoit à sa reprise, jamais pendant `g.update`.
  function found(){
   if(!state.active||state.deposits!==null||!g.world||!Array.isArray(g.world.nodes))return;
   const f=probe();if(f===null||f===NEUTRAL&&creating())return;
   if(f!==NEUTRAL)for(const n of g.world.nodes)if(mine(n)){const k=depositFactor(f,n.type);if(k!==1){n.origin219=n.maxAmount;n.amount*=k;n.maxAmount*=k;}}
   state.deposits=f;aligned.add(g.world);
   const d=describe(f);
   if(d.deposits.length)g.notify?.('Gisements de D-17 relevés : '+d.deposits.map(e=>e.text).join(', ')+'. Le milieu pèse aussi sur la production, la cueillette, le gibier et la pêche.');
  }
  // Un pas de simulation ne change jamais la quantité d'un gisement : si la sonde a échoué, les gisements restent
  // tels que générés (`neutral`) pour toute la campagne.
  function tick(){
   if(!state.active||g.state!=='playing'||g.gameOver||!g.world||!Array.isArray(g.world.nodes))return;
   if(state.deposits===null){state.deposits=NEUTRAL;aligned.add(g.world);return;}
   align();
  }
  // Après une reprise, le monde local est reconstruit depuis la graine : la quantité d'origine affichée est réalignée
  // sur la richesse déjà appliquée, dès la reprise ; les quantités en jeu viennent de la sauvegarde.
  function align(){
   if(!state.active||!g.world||!Array.isArray(g.world.nodes)||aligned.has(g.world)||state.deposits===null)return;
   aligned.add(g.world);
   if(known(state.deposits))for(const n of g.world.nodes)if(mine(n)){const k=depositFactor(state.deposits,n.type);if(k!==1){n.origin219=n.maxAmount;n.maxAmount*=k;}}
  }
  const capital=s=>s.charAt(0).toUpperCase()+s.slice(1);
  const join=list=>list.length?capital(list.map(e=>e.text).join(', '))+'.':'Sans effet.';
  function overview(){
   if(!state.active)return{summary:'Cette campagne a commencé avant cette règle : le milieu de D-17 ne pèse ni sur la production, ni sur la nature, ni sur les gisements. Elle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',
    rows:[{label:'Production',value:'Sans effet.'},{label:'Nature',value:'Sans effet.'},{label:'Gisements',value:'Inchangés.'}]};
   const f=shown(),d=describe(f),rich=known(state.deposits)?describe(state.deposits).deposits:[];
   const placed=placing(g.exploration125?.depositLayout),where={label:'Placement',value:placed?capital(placed)+'. Fixé à la fondation ; les premiers gisements autour du centre n’ont pas bougé.':'Celui de la graine.'};
   if(!f)return{summary:state.deposits===NEUTRAL?'Cette région n’a pas de milieu marqué autour de D-17 : rien n’est modifié.':'Le milieu de la cité n’est pas encore relevé : ses effets suivront.',
    rows:[{label:'Production',value:'Sans effet.'},{label:'Nature',value:'Sans effet.'},{label:'Gisements',value:rich.length?join(rich)+' Appliqué une fois, à la fondation.':state.deposits===null?'Relevé en attente.':'Inchangés.'},where]};
   return{summary:'D-17 est bâtie en '+F[f].name.toLowerCase()+' : le milieu pèse aussi sur la production automatisée, sur les gestes de terrain et sur la richesse des gisements de la cité.',
    rows:[
     {label:'Production',value:join(d.production)+' Les autres bâtiments gardent leur débit.'},
     {label:'Nature',value:join(d.nature)+' C’est la durée du geste qui change ; les quantités, finies, restent les mêmes.'},
     {label:'Gisements',value:rich.length?join(rich)+' Appliqué une fois, à la fondation.':state.deposits===null?'Relevé en attente.':'Inchangés.'},where
    ]};
  }
  const update=g.update;
  if(typeof update==='function')g.update=function(dt,...rest){const result=update.call(this,dt,...rest);tick();return result;};
  // La création d'une campagne passe par des reprises internes : la campagne naît en génération 4, puis
  // src/world-pack131.js fixe les versions du monde et reprend l'état. Tant que la création est en cours, un relevé
  // sans milieu reste donc provisoire ; le relevé est refait à chaque reprise et à la fin de `startNew`.
  let starting=0;
  const creating=()=>starting>0||root.DeadwallCampaignStart202?.isStarting?.(g)===true;
  const start=g.startNew;
  if(typeof start==='function')g.startNew=function(...args){let result;starting++;try{result=start.apply(this,args);}finally{starting--;}if(result!==false){found();align();}return result;};
  const restoreSave=g.restoreSave;
  if(typeof restoreSave==='function')g.restoreSave=function(...args){const result=restoreSave.apply(this,args);if(result!==false){found();align();}return result;};
  const api=Object.freeze({active,family,factor,yieldFactor,tick,describe:()=>describe(shown()),overview,actions:()=>[],snapshot:()=>validate(state)});g.biomeNature219=api;
  g.expansions.register({id:'biomeNature219',title:'Milieu et nature',overview,actions:api.actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);},reset:()=>{state=fresh();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,natureFactor,productionFactor,depositFactor,newLayout,validateLayout,group,describe,install});root.DeadwallBiomeNature219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
