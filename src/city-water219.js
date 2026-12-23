/* Suite de l'eau de cité (docs/GAME_BIBLE.md §7.3 et §8.5), nouvelles campagnes seulement.
   - Une seule unité : citernes, seau, abreuvoirs et tonneaux sont comptés ensemble ; le seau se verse dans les citernes.
   - Débouchés : après la population, les soins puis les cultures puisent dans les mêmes citernes. Mal servis, les soins
     ralentissent et le rendement des cultures baisse. Aucune eau n'est créée par ces usages.
   - Puits : un chantier décidé au dépôt, qui verse ensuite dans les citernes sans courant ni carburant.
   - Départs : faute d'ouvrier disponible, d'autres habitants partent (règle lue par src/city-water215.js).
   - Loi « Rationnement de l'eau » : quand des cultures produisent, elle se paie en rendement (src/city-laws217.js).
   Un autre module (saisons) peut fournir un facteur sur l'apport des puits et sur les besoins : `seasonal(fn)`. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.CityWater219Rules,W=C.CityWater215Rules;
 const NOTICE_CALM=20,KEYS=['version','active','wells','dig','supplied'],MAX_SUPPLIED=1e9,MAX_WELLS=Math.max(...R.well.caps);
 const START=C.tierLabel(W.startAge);
 function initial(){return{version:1,active:false,wells:0,dig:0,supplied:0};}
 const span=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
 function validate(raw){
  if(raw===undefined)return initial();
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||typeof raw.active!=='boolean'||Object.keys(raw).length!==KEYS.length||Object.keys(raw).some(k=>!KEYS.includes(k))
   ||!Number.isInteger(raw.wells)||raw.wells<0||raw.wells>MAX_WELLS||!span(raw.dig,R.well.digSeconds)||!span(raw.supplied,MAX_SUPPLIED)
   ||raw.dig>0&&raw.wells>=MAX_WELLS||!raw.active&&(raw.wells>0||raw.dig>0||raw.supplied>0))throw Error('Suite de l’eau de cité 219 invalide.');
  return{version:1,active:raw.active,wells:raw.wells,dig:raw.dig,supplied:raw.supplied};
 }
 // Puits permis à cet âge. Aucun avant l'âge où l'eau devient un besoin.
 function wellCap(age){
  if(!Number.isInteger(age)||age<0)throw Error('Âge de cité invalide.');
  return age<W.startAge?0:R.well.caps[Math.min(age-W.startAge,R.well.caps.length-1)];
 }
 // Le n-ième puits (compté à partir de zéro) coûte n+1 fois le prix de base.
 function wellCost(built){
  if(!Number.isInteger(built)||built<0||built>=MAX_WELLS)throw Error('Rang de puits invalide.');
  return Object.fromEntries(Object.entries(R.well.cost).map(([key,n])=>[key,n*(built+1)]));
 }
 // Effet d'un usage servi à `ratio` (0 à 1) : plein à 1, `floor` à 0.
 function served(ratio,floor){const r=Number.isFinite(ratio)?Math.max(0,Math.min(1,ratio)):1;return floor+(1-floor)*r;}
 const clampFactor=v=>typeof v==='number'&&Number.isFinite(v)?Math.max(R.factorRange[0],Math.min(R.factorRange[1],v)):1;
 const live=b=>Boolean(b&&!b.dead&&b.health>0);
 const amount=n=>(Math.round(n*10)/10).toLocaleString('fr-FR'),percent=n=>Math.round(n*100)+' %';
 function install(g){
  if(g.cityWater219)return g.cityWater219;if(!g.expansions)throw Error('Installer les opérations avant la suite de l’eau de cité.');
  let state=initial(),cropRatio=1,careRatio=1,season=null,short=false,calm=0;
  const active=()=>state.active,age=()=>g.tier?.id||0;
  // Les usages suivent le besoin de la population : même campagne, même âge de départ.
  const needed=()=>active()&&Boolean(g.cityWater215?.needed?.());
  const law=()=>{const f=g.cityLaws217?.waterFactor?.();return f>0&&f<=1?f:1;};
  function factors(){
   if(!season)return{source:1,need:1};
   try{const f=season()||{};return{source:clampFactor(f.source),need:clampFactor(f.need)};}catch(error){return{source:1,need:1};}
  }
  const working=b=>live(b)&&b.completed&&!b.siegeOffline&&!b.territoryOffline&&!b.dayOffline&&!(b.def.production&&g.cityLaws219?.halted?.())&&!(b.gridOffline&&!g.powerGrid?.hasProduction?.(b.id));
  const buildings=()=>g.world?.buildings?[...g.world.buildings.values()]:[];
  const isCrop=b=>b?.def?.production?.food>0;
  // Une culture ne compte que si elle produit réellement : mêmes conditions que le pas d'économie (src/game.js,
  // `economyTick`) — courant, intrants et place en stock. Arrêtée, elle ne boit pas et ne paie aucun rendement.
  function producing(b){
   if(g.seasons219?.yieldFactor?.(b,'food')===0)return false;
   const grid=Boolean(g.powerGrid?.hasProduction?.(b.id));
   const power=b.def.powerUse?(b.powered?1:(b.powerShare||0)*(g.hasResearch?.('grid')?.7:.35)):1;
   if(power<=.05&&!grid)return false;
   return(g.vertical175?.productionPlans?.(b)||[b.def]).some(plan=>plan.production?.food>0&&C.productionFraction(g.resources,plan.production,plan.consumes,g.storage,1)>0);
  }
  const crops=()=>buildings().filter(b=>working(b)&&isCrop(b)&&producing(b));
  const careSites=()=>buildings().filter(b=>working(b)&&b.powered&&(b.type==='clinic'||b.def?.medicalRadius>0));
  // Besoins par seconde, loi et saison comprises.
  function needs(){
   if(!needed())return{care:0,crops:0};
   const f=factors();
   return{care:careSites().length*R.care.perSecond*f.need,crops:crops().reduce((n,b)=>n+b.def.production.food,0)*R.crops.perFood*law()*f.need};
  }
  const rationOnCrops=()=>needed()&&law()<1&&crops().length>0;
  function rationPrice(){
   if(!active()||!g.cityWater215?.active?.())return null;
   const drop='rendement des cultures −'+percent(1-R.crops.rationYield),morale='moral −'+amount(C.CityLaws217Rules.waterRation.moraleDrain*60)+' par minute';
   return crops().length?drop+' ('+morale+' si plus aucune culture ne produit)':morale+' ('+drop+' à la place, dès qu’une culture produit)';
  }
  function yieldFactor(b,key){
   if(key!=='food'||!isCrop(b)||!needed())return 1;
   return served(cropRatio,R.crops.dryYield)*(law()<1?R.crops.rationYield:1);
  }
  const careFactor=()=>needed()?served(careRatio,R.care.dryFactor):1;
  const wellFlow=()=>state.wells*R.well.perSecond*factors().source;
  function draw(need){
   if(!(need>0))return 1;
   const drawn=g.siege?.drawCityWater215?.(need)||0;return Math.max(0,Math.min(1,drawn/need));
  }
  const ticking=dt=>active()&&dt>0&&Number.isFinite(dt)&&g.state==='playing'&&!g.gameOver;
  // Avant le pas d'économie : le chantier avance et les puits versent, pour que la population (src/city-water215.js)
  // boive leur eau la première, même citernes vides.
  function supply(dt){
   if(!ticking(dt))return;
   if(state.dig>0){
    state.dig=Math.max(0,state.dig-dt);
    if(!(state.dig>0)){state.wells=Math.min(MAX_WELLS,state.wells+1);g.notify?.('Puits en service : il verse dans les citernes, sans courant ni carburant.','good');g.refreshMetrics?.(true);}
   }
   if(state.wells>0){const stored=g.siege?.supplyCityWater219?.(wellFlow()*dt)||0;if(stored>0)state.supplied=Math.min(MAX_SUPPLIED,state.supplied+stored);}
  }
  // Après le pas d'économie : les usages.
  function tick(dt){
   if(!ticking(dt))return;
   if(!needed()){cropRatio=1;careRatio=1;short=false;calm=0;return;}
   // La population a déjà puisé (src/city-water215.js) ; viennent les soins, puis les cultures.
   const n=needs();
   careRatio=draw(n.care*dt);cropRatio=draw(n.crops*dt);
   // Une annonce au manque, une au retour durable : une réserve qui oscille ne répète rien.
   if(careRatio<1||cropRatio<1){calm=0;if(!short){short=true;g.notify?.('Eau de cité : '+[careRatio<1?'les soins ralentissent':'',cropRatio<1?'le rendement des cultures baisse':''].filter(Boolean).join(' ; ')+', faute d’eau.','danger');}}
   else if(short){calm+=dt;if(calm>=NOTICE_CALM){short=false;calm=0;g.notify?.('Eau de cité : soins et cultures sont de nouveau servis.','good');}}
  }
  const DEPOT='Décidez-le au dépôt de D-17, à pied et les mains libres.';
  function hands(){
   const p=g.frontier?.position?.();
   return Boolean(g.expansions.canAct()&&!g.expansions.busy('cityWater219')&&!(g.player.reload>0)&&!g.selectedBuild&&!g.fieldcraft?.context?.().mounted&&!p?.active&&!g.expeditions?.driving?.());
  }
  const atDepot=()=>{const core=g.core?.();return Boolean(hands()&&core&&g.workerCanWorkAt(g.player,core,W.activationReach));};
  function digQuote(){
   if(!active())return{ok:false,reason:'Cette campagne ne suit pas la suite de l’eau de cité.'};
   const cap=wellCap(age());
   if(!cap)return{ok:false,reason:'Les puits viendront à l’âge '+START+'.'};
   if(state.dig>0)return{ok:false,reason:'Un puits est déjà en chantier : encore '+C.formatTime(state.dig)+'.'};
   if(state.wells>=cap)return{ok:false,reason:state.wells>=MAX_WELLS?'La cité a tous ses puits.':'À cet âge, la cité ne tient que '+cap+' puits.'};
   if(!atDepot())return{ok:false,reason:DEPOT};
   const cost=wellCost(state.wells);
   if(!C.canAfford(g.resources,cost))return{ok:false,reason:'Il faut '+C.resourceText(cost)+' au dépôt.'};
   return{ok:true,cost};
  }
  function dig(){
   const q=digQuote();if(!q.ok)return q;
   C.spend(g.resources,q.cost);state.dig=R.well.digSeconds;
   g.notify?.('Puits en chantier : en service dans '+C.formatTime(R.well.digSeconds)+'.');g.audio?.build?.();g.refreshMetrics?.(true);g.save?.(false);return{ok:true};
  }
  const bucket=()=>{const n=g.siege?.carriedWater199?.();return span(n,C.Siege.RULES.bucketCapacity)?n:0;};
  const reserve=()=>g.siege?.cityReserve215?.()||{tanks:0,water:0,capacity:0};
  function pourQuote(){
   if(!active())return{ok:false,reason:'Cette campagne ne suit pas la suite de l’eau de cité.'};
   if(!(bucket()>0))return{ok:false,reason:'Le seau de service est vide.'};
   const r=reserve();
   if(!r.tanks)return{ok:false,reason:'Aucune citerne où verser.'};
   if(r.capacity-r.water<=1e-9)return{ok:false,reason:'Les citernes sont pleines.'};
   const core=g.core?.(),near=hands()&&[core,...buildings().filter(b=>b.type==='fireCistern'&&live(b)&&b.completed)].some(b=>b&&g.workerCanWorkAt(g.player,b,R.pourReach));
   if(!near)return{ok:false,reason:'Rejoignez le dépôt ou une citerne, à pied et les mains libres.'};
   return{ok:true,amount:Math.min(bucket(),r.capacity-r.water)};
  }
  function pour(){
   const q=pourQuote();if(!q.ok)return q;
   const moved=g.siege?.pourBucketCity219?.(q.amount)||0;if(!(moved>0))return{ok:false,reason:'Transfert interrompu : aucune eau versée.'};
   g.notify?.('Seau versé dans les citernes : '+amount(moved)+' d’eau.','good');g.audio?.ui?.();g.save?.(false);return{ok:true,amount:moved};
  }
  // Compte commun : les quatre réserves gardent leur lieu et leur capacité ; seule l'unité est partagée.
  function account(){
   const r=reserve(),H=C.Husbandry191Rules,B=C.CampaignWater214Rules;
   let pens=[],collectors=[];
   try{pens=g.husbandry191?.snapshot?.().pens||[];}catch(error){pens=[];}
   try{collectors=g.campaignWater214?.snapshot?.().collectors||[];}catch(error){collectors=[];}
   const sum=list=>list.reduce((n,item)=>n+(span(item.water,1e9)?item.water:0),0);
   const parts={cisterns:{water:r.water,capacity:r.capacity,count:r.tanks},bucket:{water:bucket(),capacity:C.Siege.RULES.bucketCapacity,count:1},
    troughs:{water:sum(pens),capacity:pens.length*H.stockCapacity,count:pens.length},barrels:{water:sum(collectors),capacity:collectors.length*B.capacity,count:collectors.length}};
   const all=Object.values(parts);
   return{...parts,water:all.reduce((n,p)=>n+p.water,0),capacity:all.reduce((n,p)=>n+p.capacity,0)};
  }
  function overview(){
   if(!active())return{summary:'Cette campagne garde l’eau de cité de sa création : ni puits, ni usages des soins et des cultures. Ils ne s’activent pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[{label:'Suite de l’eau',value:'Non suivie'}]};
   const a=account(),part=p=>amount(p.water)+' / '+amount(p.capacity),cap=wellCap(age()),n=needs(),f=factors();
   const people=needed()?(g.population||0)*W.perPersonSecond*law():0;
   const rows=[
    {label:'Compte de l’eau',value:amount(a.water)+' / '+amount(a.capacity)+' · une seule unité pour les quatre réserves'},
    {label:'Réserves',value:'Citernes '+part(a.cisterns)+' · seau '+part(a.bucket)+' · abreuvoirs '+part(a.troughs)+' ('+a.troughs.count+') · tonneaux '+part(a.barrels)+' ('+a.barrels.count+')'},
    {label:'Usages par minute',value:!needed()?'Aucun avant l’âge '+START:'Population '+amount(people*60)+' · soins '+amount(n.care*60)+' · cultures '+amount(n.crops*60)+(law()<1?' · eau rationnée par la loi':'')},
    {label:'Soins',value:!needed()?'Sans objet':careSites().length?'Cadence '+percent(careFactor())+' · '+careSites().length+' bâtiment(s) en service':'Aucun bâtiment de soins en service'},
    {label:'Cultures',value:!needed()?'Sans objet':crops().length?'Rendement '+percent(served(cropRatio,R.crops.dryYield)*(law()<1?R.crops.rationYield:1))+' · '+crops().length+' bâtiment(s) en service':'Aucune culture en service'},
    {label:'Puits',value:!cap?'Aucun avant l’âge '+START:state.wells+' / '+cap+' à cet âge · apport '+amount(wellFlow()*60)+' par minute'+(state.dig>0?' · un puits en chantier, encore '+C.formatTime(state.dig):'')+' · '+amount(state.supplied)+' versés depuis le début'},
    {label:'Ordre de service',value:'La population d’abord, puis les soins, puis les cultures. Les incendies prennent ce qui reste dans les citernes.'},
    {label:'Départs',value:'Les ouvriers sans affectation partent les premiers ; ensuite d’autres habitants sans affectation, jamais le dernier de son métier.'},
    {label:'Seau',value:'L’eau puisée aux berges ou aux tonneaux se verse dans les citernes, au dépôt ou près d’une citerne.'}
   ];
   if(season)rows.push({label:'Saison',value:'Apport des puits ×'+amount(f.source)+' · besoins des soins et des cultures ×'+amount(f.need)});
   const summary=!needed()?'La cité est encore assez petite. Puits, soins et cultures compteront à l’âge '+START+'.':careRatio<1||cropRatio<1?'L’eau manque : '+[careRatio<1?'les soins ralentissent':'',cropRatio<1?'le rendement des cultures baisse':''].filter(Boolean).join(' ; ')+'.':'Après la population, les soins et les cultures puisent dans les citernes. Un puits les remplit sans courant ni carburant.';
   return{summary,rows};
  }
  function actions(){
   if(!active())return[];
   const list=[],p=pourQuote();
   if(wellCap(age())>0&&(state.wells<MAX_WELLS||state.dig>0)){
    const q=digQuote(),cost=state.wells<MAX_WELLS?wellCost(Math.min(state.wells+(state.dig>0?1:0),MAX_WELLS-1)):null;
    list.push({id:'dig',label:'Forer un puits',description:'Verse '+amount(R.well.perSecond*60)+' d’eau par minute dans les citernes, sans courant ni carburant. Chantier de '+C.formatTime(R.well.digSeconds)+'.'+(cost?' Coût : '+C.resourceText(cost)+'.':''),disabled:!q.ok,reason:q.reason||'Les matériaux sont pris au dépôt.',run:dig});
   }
   list.push({id:'pour',label:'Verser le seau dans les citernes',description:'Transfert sans perte : même unité dans le seau et dans les citernes.',disabled:!p.ok,reason:p.reason||amount(p.amount)+' d’eau à verser.',run:pour});
   return list;
  }
  // Facteur saisonnier : `fn()` rend {source,need}, lus à chaque pas et bornés. Non sauvegardé : le module qui le
  // fournit le dérive de son propre état. `null` le retire.
  function seasonal(fn){if(fn!==null&&typeof fn!=='function')return false;season=fn;return true;}
  const economy=g.economyTick;
  g.economyTick=function(dt,...rest){supply(dt);const result=economy.call(this,dt,...rest);tick(dt);return result;};
  const api=Object.freeze({active,needed,widerDepartures:active,needs,account,yieldFactor,careFactor,rationOnCrops,rationPrice,wells:()=>state.wells,wellFlow,digQuote,dig,pourQuote,pour,seasonal,factors,tick,overview,actions,snapshot:()=>validate(state)});g.cityWater219=api;
  const clear=()=>{cropRatio=1;careRatio=1;short=false;calm=0;};
  g.expansions.register({id:'cityWater219',title:'Puits et usages de l’eau',overview,actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);clear();},reset:()=>{state={...initial(),active:true};clear();}});
  return api;
 }
 const api=Object.freeze({initial,validate,wellCap,wellCost,served,install});root.DeadwallCityWater219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
