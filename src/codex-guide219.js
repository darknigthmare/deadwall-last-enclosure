/* Guide de D-17 : fiches des bâtiments et des zones (K42).
   Chaque fiche est dérivée des règles au moment de l'affichage : aucun nombre n'est recopié ici ni dans les textes.
   Lecture seule : ni stock, ni découverte, ni tirage, ni horloge. Les fiches historiques (`DeadwallWorldCodex.entries`) gardent
   leurs identifiants et leur compte ; celles-ci forment deux familles à part, ajoutées à l'affichage par src/world-codex.js. */
(function(root,factory){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 need('DeadwallCore','./core.js');
 const api=factory(root,need);root.DeadwallCodexGuide219=api;if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root,need){'use strict';
 const C=root.DeadwallCore,D=need('DeadwallCodexGuide219Data','./codex-guide219-data.js');
 const FAMILIES=Object.freeze({batiments219:'Bâtiments de D-17',zones219:'Zones et milieux'});
 // Affichage seulement : part d'une ressource dans le butin d'un lieu pour qu'elle le caractérise ; plans lus par famille ; surface « longue à fouiller ».
 const MAIN_SHARE=.2,SAMPLE=8,LARGE=900,PLACES=6;
 const nf=(n,digits=2)=>Number(Number(n).toFixed(digits)).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g,' ');
 const label=key=>(C.RESOURCE_META[key]?.label||key).toLowerCase(),cap=text=>text.charAt(0).toUpperCase()+text.slice(1);
 const buildingName=id=>C.BUILDINGS[id]?.name||id,metres=units=>nf(units/C.TILE,1)+' m',percent=x=>nf(x*100,0)+' %';
 const perMinute=table=>Object.entries(table||{}).map(([k,n])=>nf(n*60)+' '+label(k)).join(' + ')+' par minute';
 const many=(n,one,more=one+'s')=>nf(n)+' '+(n>=2?more:one),cost=table=>Object.entries(table||{}).map(([k,n])=>nf(n)+' '+label(k)).join(', ')||'aucun matériau';
 const list=(items,none='')=>items.length?items.join(', '):none,normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
 const geometry=()=>need('DeadwallFrontierGeometry','./frontier-geometry.js'),runtime=()=>need('DeadwallCodex3000Runtime','./codex3000-runtime.js'),context=()=>need('DeadwallCodexContext160','./codex-context160.js');
 const generation=g=>g?.frontier?.position?.().generation??null;

 /* ---- Bâtiments ---- */
 const definition=(id,g)=>g?.world?.definition?.(id)||C.BUILDINGS[id];
 const base=need('DeadwallCityCatalogue150','./city-catalogue150.js');let shared=null,sharedCount=0;
 function catalogue(g){
  if(g?.cityCatalogueUI150?.catalogue)return g.cityCatalogueUI150.catalogue;
  const n=Object.keys(C.BUILDINGS).length;if(n!==sharedCount){shared=base.create(C);sharedCount=n;}return shared;
 }
 const verticalRole=(id,d)=>!d.vertical175&&!Number.isFinite(d.height)?null:!d.wall?'deck':d.gate||/gate/i.test(id)?'gate':/bastion/i.test(id)?'corner':'wall';
 function advice(id,d){const own=D.BUILDINGS[id],role=own?null:verticalRole(id,d);return own||(role?D.VERTICAL[role]:null);}
 // Effectif attendu sur place, lu dans la règle du système qui l'emploie.
 function crew(id){
  if(id==='fireStation')return C.SIEGE_RULES.crewPerStation+' ouvriers de secours';
  if(id==='roadDepot')return C.INFRASTRUCTURE_RULES.crewPerDepot+' ouvriers de voirie';
  if(id==='sectorPost')return 'un ouvrier détaché';
  if(id==='expeditionOffice')return 'un ouvrier au travail d’analyse';
  return null;
 }
 function water(id,d){
  const R=C.CityWater219Rules,from='à partir de l’âge '+C.tierLabel(C.CityWater215Rules.startAge);
  if(id==='fireCistern')return 'Conserve '+nf(C.SIEGE_RULES.waterCapacity)+' unités ; point d’eau du quartier '+from+'.';
  if(d.production?.food>0)return 'Demande '+nf(d.production.food*R.crops.perFood*60)+' par minute '+from+' ; sans eau, rendement à '+percent(R.crops.dryYield)+'.';
  if(id==='clinic'||d.medicalRadius)return 'Demande '+nf(R.care.perSecond*60)+' par minute '+from+' ; sans eau, soins à '+percent(R.care.dryFactor)+'.';
  return null;
 }
 function season(id){
  const S=C.Seasons219Rules,key=S.crops.open.includes(id)?'open':S.crops.sheltered.includes(id)?'sheltered':null;if(!key)return null;
  const changed=S.seasons.filter(s=>Number.isFinite(s.factors[key])&&s.factors[key]!==1);
  return changed.length?changed.map(s=>s.name+' : rendement à '+percent(s.factors[key])).join(' ; ')+'.':null;
 }
 // Ce qu'un choix du catalogue demande : dépendances directes et inverses viennent de la même source.
 function dependents(id,g){
  const groups=new Map();
  for(const item of catalogue(g).items)if(item.conditions.some(q=>q.kind==='building'&&q.id===id)){const key=catalogue(g).groups[item.kind];if(!groups.has(key))groups.set(key,[]);groups.get(key).push(item.name);}
  return[...groups].map(([group,names])=>group+' : '+names.join(', ')+'.');
 }
 function building(id,g=null){
  const d=definition(id,g);if(!d)return null;
  const item=catalogue(g).items.find(q=>q.key==='building:'+id)||null,rows=[],row=(k,v)=>{if(v)rows.push([k,v]);};
  const from=item?.upgradeFrom||[],[w,h]=d.size,tips=advice(id,d);
  row('Âge',C.tierLabel(d.unlockTier||0));
  if(id==='core')row('Coût','déjà en place au départ');
  else{if(!item?.upgradeOnly)row('Coût',cost(d.cost));if(from.length)row('Évolution',cost(item.upgradeCost)+' depuis '+from.map(buildingName).join(' ou '));}
  if(d.upgradeTo)row('Devient',buildingName(d.upgradeTo)+' ('+cost(C.scaledCost(C.BUILDINGS[d.upgradeTo].cost,C.MAINTENANCE_RULES.upgradeFactor))+')');
  const m=C.TILE/32;row('Emprise',w+' × '+h+' cases ('+nf(w*m)+' × '+nf(h*m)+' m)'+(Number.isFinite(d.height)?', hauteur '+nf(d.height)+' m':''));
  row('Solidité',nf(d.health,0)+' points');
  if(d.powerGen)row('Énergie fournie',many(d.powerGen,'unité')+(d.solar?', pendant le calme seulement':''));
  if(d.powerUse)row('Énergie demandée',many(d.powerUse,'unité')+', priorité '+(['','défense','soins','production','autres'][C.powerPriority(d)]));
  if(d.battery)row('Réserve électrique',nf(d.battery.capacity)+' unités-secondes, sortie '+nf(d.battery.output)+' au plus');
  if(d.generatorFuel)row('Carburant',nf(d.generatorFuel*60)+' par minute');
  row('Eau',water(id,d));row('Équipe',crew(id));
  if(d.housing)row('Logement',many(d.housing,'place'));
  if(d.storage)row('Stockage','+'+nf(d.storage)+' par ressource'+(d.storageDepot||id==='warehouse'||id==='core'?', point de dépôt':''));
  if(d.production)row('Produit',perMinute(d.production));
  if(d.consumes&&Object.keys(d.consumes).length)row('Consomme',perMinute(d.consumes));
  row('Saisons',season(id));
  if(d.range)row('Tir','portée '+metres(d.range)+', '+many(d.fireRate,'tir')+' par seconde, '+nf(d.damage)+' dégâts, '+many(d.ammoPerShot||1,'munition')+' par tir');
  if(d.trapDamage)row('Au contact',nf(d.trapDamage)+' dégâts');
  if(id==='clinic')row('Soins','à '+metres(C.NPC_RULES.clinicRange)+' : '+nf(C.NPC_RULES.clinicPlayerHealPerSecond)+' point par seconde pour vous, '+nf(C.NPC_RULES.clinicUnitHealPerSecond)+' par équipier');
  if(d.medicalRadius)row('Soins','à '+metres(d.medicalRadius)+' : '+many(d.healRate,'point')+' par seconde et par personne');
  if(d.observerRange150)row('Vue',nf(d.observerRange150)+' m au plus');
  if(d.light)row('Lumière',metres(d.light)+(d.beamHalfAngle?', en faisceau':''));
  if(Number.isFinite(d.capacity))row('Charge portée',nf(d.capacity)+' unités de structures');
  const burn=C.Siege.susceptibility({type:id,def:d});
  row('Feu',[burn>0?'peut brûler'+(burn>=1?', très inflammable':''):'ne prend pas feu',d.explosive?'explose s’il est détruit':''].filter(Boolean).join(' ; '));
  if(d.score)row('Points de cité',nf(d.score));
  const asks=(item?.conditions||[]).map(q=>q.text),opens=dependents(id,g);
  return Object.freeze({id:'batiment219-'+id,kind:'building',family:'batiments219',ref:id,title:d.name,summary:d.description||'Le centre de D-17 : dépôt, commandement et dernier bastion.',tier:d.unlockTier||0,rows,asks,opens,
   place:tips?.[0]||'',avoid:tips?.[1]||'',upgradeOnly:!!item?.upgradeOnly,buildable:!!item,
   gives:Object.keys(d.production||{}),helps:Object.freeze({housing:!!d.housing,storage:!!d.storage,power:!!d.powerGen,water:id==='fireCistern'}),provisoire:true});
 }

 /* ---- Zones ---- */
 // Butin réel d'un plan : quantités par ressource, puis les ressources qui caractérisent le lieu.
 function tally(objects,into={}){for(const o of objects||[])if(o.resource&&o.amount>0)into[o.resource]=(into[o.resource]||0)+o.amount;return into;}
 function sorted(stock){const total=Object.values(stock).reduce((a,b)=>a+b,0),rows=Object.entries(stock).sort((a,b)=>b[1]-a[1]);return{main:rows.filter(r=>r[1]/total>=MAIN_SHARE).map(r=>r[0]),rest:rows.filter(r=>r[1]/total<MAIN_SHARE).map(r=>r[0])};}
 // Un lieu peut répondre à un besoin par ce qui le caractérise, ou par le peu de carburant et de soins qu'il garde.
 const offered=q=>[...q.main,...q.rest.filter(k=>k==='fuel'||k==='medicine')];
 const loot=new Map();
 const memo=(key,fn)=>{if(!loot.has(key))loot.set(key,sorted(fn()));return loot.get(key);};
 const presetLoot=p=>memo('p:'+p.id,()=>{const s={};for(const z of p.levels)tally(geometry().plan({id:'guide219',type:p.id,x:0,y:0,a:0,w:p.w,h:p.h,levels:p.levels,name:p.name,generation:7},z).objects,s);return s;});
 const familyOf=r=>D.FAMILY_ALIASES[r?.family]||r?.family;
 const familyLoot=name=>memo('f:'+name,()=>{const R=runtime(),s={};let n=0;for(const r of R.records){if(n>=SAMPLE)break;if(familyOf(r)!==name)continue;const p=R.preset('codex3000-'+r.id.slice(3));if(!p)continue;n++;for(const z of p.levels||[0])tally(R.floor(r.id,1,z,'guide219')?.objects,s);}return s;});
 const lootText=q=>!q.main.length?'Des réserves propres à chaque lieu, à découvrir sur place.':'Surtout '+list(q.main.map(label))+(q.rest.length?' ; parfois '+list(q.rest.map(label)):'')+'.';
 const floors=levels=>{const up=levels.filter(z=>z>0).length,down=levels.filter(z=>z<0).length;return (up||down)?['rez-de-chaussée',up?up+' étage'+(up>1?'s':''):'',down?down+' sous-sol'+(down>1?'s':''):''].filter(Boolean).join(', '):'de plain-pied';};
 const biomes=()=>[...C.BiomeRules135.defs,...C.EcologyRules164.defs];
 const programme=p=>{const id=p.programme3000||p.codex;return id?runtime().get(id):null;};
 const ground=p=>{const id=p.programme3000||p.codex;return id?context().get(id)?.context160||null:null;};
 // Part des lieux tenus par des infectés, près puis loin de D-17 (même profil que la génération).
 const infested=(Spawn,b)=>{const near=Spawn.RULES.bands[0].max,far=Spawn.RULES.bands.at(-2).max+1;return[near,far].map(d=>{const w=Spawn.profile(b.spawnBiome,d).weights;return percent(w.infected/Object.values(w).reduce((x,y)=>x+y,0));});};
 const zone=(key,title,text,extra={})=>Object.freeze({id:'zone219-'+key,kind:'zone',family:'zones219',ref:key,title,summary:text.distinct,
  rows:[['On y trouve',text.lead],['Danger',text.danger],['Accès',text.access],['Moment',text.moment]].filter(r=>r[1]),gives:[],when:()=>true,match:null,link:null,provisoire:true,...extra});
 let zones=null;
 function buildZones(){
  const G=geometry(),Spawn=need('DeadwallWorldSpawns131','./world-spawns131.js'),out=[],speeds=C.WorldEvolution.RULES.surfaces;
  const place=id=>G.BY[id]?.name||id,modern=g=>{const n=generation(g);return n===null||n>=8;},territories=g=>{const n=generation(g);return n===null||n>=10;},open=g=>{const n=generation(g);return n!==null&&n>=C.OpenCity217Rules.generation;};
  for(const [id,name]of [['wood','Bois et bosquets'],['scrap','Carcasses et tôles'],['stone','Blocs et éboulis'],['food','Caisses de vivres'],['fuel','Citernes oubliées'],['medicine','Caisses de soins']]){
   const [lead,distinct]=D.DEPOSITS[id];out.push(zone('gisement-'+id,name+' de D-17',{lead:cap(label(id))+'. '+lead,distinct,danger:'Hors des murs : gardez un chemin de repli vers une porte.',access:'À pied depuis D-17 ; on dépose au centre ou dans un entrepôt.',moment:'Pendant le calme, avant l’alerte.'},{gives:[id]}));
  }
  const T=C.TERRITORY_RULES;
  for(const q of C.TERRITORY_SECTORS)out.push(zone('quartier-'+q.id,q.name,{lead:cap(label(q.resource))+' : '+nf(q.rate*60)+' par minute une fois le poste au travail, '+nf(q.reserve)+' au total.',
   danger:'Un poste laissé sans défense peut être occupé puis perdu.',access:'Posez un « '+buildingName('sectorPost')+' » à moins de '+metres(T.buildRadius)+' du repère, puis tenez la place '+nf(T.claimSeconds)+' secondes ('+many(T.claimFood,'ration')+').',moment:'Pendant le calme.',distinct:D.QUARTERS[q.id]+' '+q.story},{gives:[q.resource],link:'territories'}));
  out.push(zone('secteurs','Secteurs de la cité',{...D.OTHER.sectors},{when:g=>!g||!!g.sectors219}));
  for(const b of biomes()){
   const [distinct,moment,risk]=D.BIOMES[b.id],s=speeds[b.surface],foes=Object.entries(b.enemies).sort((x,y)=>y[1]-x[1]).slice(0,3).map(([k])=>C.ENEMIES[k].name.toLowerCase());
   const near=Object.keys(b.buildings).slice(0,5).map(id=>place(id).toLowerCase()),gives=[b.treeChance>=.3?'wood':'',b.rockChance>=.3?'stone':''].filter(Boolean);
   out.push(zone('milieu-'+b.id,b.name,{lead:list(b.places)+'. Lieux fréquents : '+near.join(', ')+'.',danger:risk+' On y croise surtout : '+foes.join(', ')+'. Lieux infestés : '+infested(Spawn,b).join(' près de D-17, ')+' au loin.',
    access:s.name+' : allure à '+percent(s.speed)+' de celle du goudron, bruit de pas à '+percent(s.noise)+'.',moment,distinct:distinct},{gives,match:p=>p.biome===b.id}));
  }
  for(const [id,k]of Object.entries(C.Hydrology165Rules.kinds)){
   const [distinct,risk,moment]=D.WATERS[id];
   out.push(zone('eau-'+id,k.name,{lead:'Rien à ramasser dans l’eau elle-même.',danger:risk,access:'On ne la traverse pas à pied ni en véhicule : longez la rive ou trouvez un pont. '+(id==='sea'||id==='ocean'?'':'Largeur : '+k.width.map(n=>nf(n,1)).join(' à ')+' m.'),moment,distinct},{when:modern}));
  }
  const Town=C.WorldTownRules141,services={housing:'logements',food:'vivres',work:'ateliers',care:'soins',civic:'mairie ou poste',school:'école'},townNames={hameau:'Hameau',village:'Village',bourg:'Bourg',ville:'Ville','grande-ville':'Grande ville'};
  for(const [id,required]of Object.entries(Town.required)){
   const [distinct,risk]=D.TOWNS[id];
   out.push(zone('ville-'+id,townNames[id],{lead:cap(list(required.map(k=>services[k])))+'.',danger:risk,access:'Par la route qui le traverse ; gardez votre véhicule tourné vers la sortie.',moment:id==='hameau'||id==='village'?D.MOMENTS.plain:D.MOMENTS.large,distinct},
    {when:g=>{const n=generation(g);return n===null||n>=6;},town:id}));
  }
  for(const p of G.PRESETS){
   const [distinct,risk]=D.PLACES[p.id],q=presetLoot(p);
   out.push(zone('lieu-'+p.id,p.name,{lead:lootText(q),danger:risk,access:cap(floors(p.levels))+', '+nf(p.w)+' × '+nf(p.h)+' m. Entrée côté rue ou desserte.',
    moment:p.levels.some(z=>z<0)?D.MOMENTS.under:p.w*p.h*p.levels.length>=LARGE?D.MOMENTS.large:D.MOMENTS.plain,distinct},{gives:offered(q),match:s=>s.type===p.id}));
  }
  for(const [name,[distinct,risk]]of Object.entries(D.FAMILIES)){
   const q=familyLoot(name);
   out.push(zone('famille-'+normalize(name).replace(/[^a-z]+/g,'-'),name,{lead:lootText(q),danger:risk,access:'Plans variés ; la desserte part de la route la plus proche.',moment:D.MOMENTS.plain,distinct},{gives:offered(q),when:modern,match:p=>!G.BY[p.type]&&familyOf(programme(p))===name}));
  }
  out.push(zone('camps',D.OTHER.camps.title,D.OTHER.camps,{when:territories,match:p=>['camp-allie','camp-hostile'].includes(ground(p))}));
  out.push(zone('rivages',D.OTHER.shore.title,D.OTHER.shore,{when:territories,match:p=>['plage','lac'].includes(ground(p))}));
  out.push(zone('routes',D.OTHER.routes.title,D.OTHER.routes));
  for(const [id,k]of Object.entries(C.Remarkable217Rules.kinds)){
   const o=D.OTHER.remarkable;out.push(zone('remarquable-'+id,cap(k.label)+' remarquable',{...o,lead:nf(k.reward.amount)+' '+label(k.reward.resource)+' en lot, une fois le nid vidé.'},{gives:[k.reward.resource],when:g=>!g||!!g.remarkable217?.active?.(),remarkable:id}));
  }
  out.push(zone('singuliers',D.OTHER.singular.title,D.OTHER.singular,{when:g=>!g||!!g.singular219?.active?.()}));
  out.push(zone('plateaux',D.OTHER.plateau.title,D.OTHER.plateau,{when:open}),zone('cols',D.OTHER.col.title,D.OTHER.col,{when:open}));
  let from=0;for(const b of C.WorldGradient219Rules.bands){
   const [distinct,moment]=D.BANDS[b.id];
   out.push(zone('distance-'+b.id,b.name,{lead:b.riches===1?'Des réserves ordinaires.':'Des réserves '+nf(b.riches)+' fois plus fournies qu’aux environs.',danger:b.infest?'Lieux infestés plus souvent (+'+percent(b.infest)+') et jusqu’à '+many(b.threat,'occupant')+' de plus par lieu.':'Le peuplement ordinaire de la région.',
    access:b.max===null?'Au-delà de '+nf(from/1000)+' km de D-17.':'De '+nf(from/1000)+' à '+nf(b.max/1000)+' km de D-17.',moment,distinct},{when:open}));from=b.max;
  }
  return Object.freeze(out);
 }
 const allZones=()=>zones||(zones=buildZones());
 const zonesFor=g=>g?allZones().filter(z=>z.when(g)):allZones();

 /* ---- Lecture par la partie en cours ---- */
 // Définitions immuables pendant une partie : une liste par catalogue de campagne.
 const built=new WeakMap();
 function buildings(g=null){const key=catalogue(g);if(!built.has(key))built.set(key,Object.freeze(Object.keys(C.BUILDINGS).map(id=>building(id,g)).sort((a,b)=>a.tier-b.tier)));return built.get(key);}
 // Lieux déjà repérés seulement : le carnet est filtré avant toute lecture d'un site, rien d'inconnu n'est cité.
 function seen(g){
  const f=g?.frontier;if(typeof f?.discoveries!=='function'||typeof f.world!=='function')return[];
  const known=new Set(f.discoveries());if(!known.size)return[];const w=f.world();
  return typeof w.seenSites==='function'?w.seenSites(known):w.pois.filter(p=>known.has(p.id));
 }
 function knownPlaces(fiche,g,sites=seen(g)){
  if(fiche.kind!=='zone')return[];
  let found=[];
  if(fiche.remarkable)found=g?.remarkable217?.active?.()?g.remarkable217.list().filter(s=>s.kind===fiche.remarkable&&(s.sighted||s.objective)):[];
  else if(fiche.town&&sites.length){const kinds=new Map(g.frontier.world().towns.map(t=>[t.id,t.kind]));found=sites.filter(p=>p.town&&kinds.get(p.town)===fiche.town);}
  else if(fiche.match)found=sites.filter(fiche.match);
  return found.map(p=>({id:p.id,name:p.name}));
 }
 // Besoins du moment : la liste déjà montrée en tête du dossier de terrain, complétée par l'énergie et la place au dépôt.
 function needs(g){
  if(!g?.world?.buildings)return[];
  const out=[];
  for(const n of need('DeadwallExplorationScales','./exploration-scales.js').cityNeeds(g))
   if(n.resource)out.push({id:'stock-'+n.resource,resource:n.resource,label:n.label});
   else if(n.id==='housing'||n.id==='water')out.push({id:n.id,help:n.id,label:n.label});
  if((g.powerUsed||0)>(g.powerGenerated||0))out.push({id:'power',help:'power',label:'Énergie insuffisante'});
  const full=C.RESOURCE_KEYS.filter(k=>g.storage>0&&g.resources[k]>=g.storage);
  if(full.length)out.push({id:'storage',help:'storage',label:'Dépôt plein : '+list(full.map(label))});
  return out;
 }
 const reached=(fiche,g)=>fiche.tier<=(g?.tier?.id??0)||!!g?.sitePrizes219?.unlocked?.(fiche.ref);
 function reasons(fiche,g,wants=needs(g)){
  if(fiche.kind==='building'){
   if(!fiche.buildable||!reached(fiche,g))return[];
   const item=catalogue(g).items.find(q=>q.key==='building:'+fiche.ref);if(base.status(item,base.context(g)).missingBuildings.length)return[];
   return wants.filter(n=>n.resource?fiche.gives.includes(n.resource):fiche.helps[n.help]).map(n=>n.label);
  }
  return wants.filter(n=>n.resource&&fiche.gives.includes(n.resource)).map(n=>n.label);
 }
 const texts=new WeakMap();
 const text=fiche=>{if(!texts.has(fiche))texts.set(fiche,normalize([fiche.title,fiche.summary,fiche.place,fiche.avoid,...fiche.rows.flat(),...(fiche.asks||[]),...(fiche.opens||[]),FAMILIES[fiche.family]].join(' ')));return texts.get(fiche);};
 function find(filters={},g=null){
  const words=normalize(filters.text).split(' ').filter(Boolean),family=filters.family||'all';
  if(family!=='all'&&!Object.hasOwn(FAMILIES,family))return[];
  let out=[...(family==='zones219'?[]:buildings(g)),...(family==='batiments219'?[]:zonesFor(g))].filter(f=>{const hay=words.length?text(f):'';return words.every(w=>hay.includes(w));});
  if(filters.now){const wants=needs(g),sites=seen(g),near=f=>f.kind==='building'?2:knownPlaces(f,g,sites).length?1:0;out=out.filter(f=>reasons(f,g,wants).length).map(f=>[near(f),f]).sort((a,b)=>b[0]-a[0]).map(r=>r[1]);}
  return out;
 }
 // Fiches historiques redites par une fiche du guide : conservées dans les données, retirées de l'affichage du joueur.
 function replaces(id){
  if(Object.hasOwn(D.AUTHOR,id))return true;
  const q=/^(?:city159-building:|(place135|seed157|biome135|biome164|hydrology165)-)(.+)$/.exec(id);if(!q)return false;
  if(!q[1])return !!C.BUILDINGS[q[2]];
  return q[1]==='place135'||q[1]==='seed157'?!!geometry().BY[q[2]]:q[1]==='hydrology165'?!!C.Hydrology165Rules.kinds[q[2]]:biomes().some(b=>b.id===q[2]);
 }
 function standing(id,g){let done=0,sites=0;for(const b of g?.world?.buildings?.values?.()||[])if(b.type===id&&!b.dead&&b.health>0)b.completed?done++:sites++;return{done,sites};}
 function buildState(fiche,g,context){
  const n=standing(fiche.ref,g),count=(n.done?n.done+' debout. ':'')+(n.sites?n.sites+' en chantier. ':'');
  if(!fiche.buildable)return{text:count||'Déjà en place.',ready:false};
  if(!reached(fiche,g))return{text:count+'Âge '+C.tierLabel(fiche.tier)+' à atteindre.',ready:false};
  const s=base.status(catalogue(g).items.find(q=>q.key==='building:'+fiche.ref),context||base.context(g)),miss=[];
  if(s.missingBuildings.length)miss.push('Il faut d’abord : '+list(s.missingBuildings.map(buildingName))+'.');
  if(Object.keys(s.missing).length)miss.push('Il manque : '+cost(s.missing)+'.');
  if(s.storageShortfall)miss.push('Agrandissez le dépôt : '+nf(s.minimumStorage)+' par ressource nécessaires.');
  return{text:count+(miss.join(' ')||'Matériaux réunis.'),ready:!miss.length};
 }
 const canNavigate=g=>g?.state==='playing'&&!g.gameOver&&!g.player?.dead&&g.canIssueCommand?.()===true;
 function showPlace(g,id,pin=false){
  const ui=g?.frontierUI;if(!canNavigate(g)||typeof ui?.atlas?.focusPOI!=='function'||ui.open()===false||ui.atlas.focusPOI(id)===false)return false;
  return pin?g.frontier.pin(id)===true:true;
 }

 // Carte affichable. Renvoie la mise à jour de ses parties vivantes (état, lieux repérés, boutons).
 function card(fiche,g,ui){
  const {el,append}=ui,node=el('article',undefined,'world-codex-card codex-guide219');node.dataset.codexId=fiche.id;
  const button=(text,fn,action)=>{const b=el('button',text);b.type='button';b.dataset.guideAction219=action;b.setAttribute('aria-label',text+' — '+fiche.title);b.addEventListener('click',()=>{if(!b.disabled&&!b.closest('[inert]'))fn();});return b;};
  append(node,el('small',FAMILIES[fiche.family]+(fiche.kind==='building'?' · Âge '+C.tierLabel(fiche.tier):''),'world-codex-status'),el('h4',fiche.title),el('p',fiche.summary));
  const why=ui.now?reasons(fiche,g):[];if(why.length)node.appendChild(el('p','Utile maintenant : '+list(why)+'.','codex-guide-why219'));
  const table=rows=>{const dl=el('dl',undefined,'codex-guide-facts219');for(const [k,v]of rows)append(dl,el('dt',k),el('dd',v));return dl;};
  const state=el('p',undefined,'world-codex-boundary'),actions=el('div',undefined,'world-codex-actions');let update;
  if(fiche.kind==='building'){
   // L'essentiel d'abord ; le détail chiffré se déplie.
   const first=new Set(['Coût','Évolution','Emprise','Énergie demandée','Énergie fournie','Produit','Consomme','Logement','Stockage','Tir','Soins']);
   const details=el('details'),more=[...fiche.rows.filter(r=>!first.has(r[0]))];
   if(fiche.asks.length)more.push(['Demande',fiche.asks.join(' ')]);more.push(['Ouvre',fiche.opens.join(' ')||'Rien d’autre n’en dépend.']);
   append(details,el('summary','Détails et dépendances'),table(more));
   append(node,state,table(fiche.rows.filter(r=>first.has(r[0]))),table([['Où le poser',fiche.place],['À éviter',fiche.avoid]]));
   const build=fiche.buildable?button(fiche.upgradeOnly?'VOIR LES STRUCTURES':'CONSTRUIRE',()=>g.cityCatalogueUI150.openBuilding(fiche.ref),'build'):null;
   if(build){actions.appendChild(build);node.appendChild(actions);}node.appendChild(details);
   update=context=>{const s=buildState(fiche,g,context);state.textContent=s.text;if(build)build.disabled=!canNavigate(g)||!g.cityCatalogueUI150?.openBuilding||!reached(fiche,g);};
  }else{
   append(node,table(fiche.rows));
   const box=el('div',undefined,'codex-guide-places219');let signature='';
   if(fiche.link){const go=button('VOIR LES QUARTIERS',()=>g.explorationScales.go({kind:'fieldView',id:fiche.link}),'link');actions.appendChild(go);node.appendChild(actions);}
   if(fiche.match||fiche.town||fiche.remarkable)append(node,state,box);
   update=(context,sites)=>{
    if(fiche.link)actions.children[0].disabled=!canNavigate(g)||!g.explorationScales;
    if(!(fiche.match||fiche.town||fiche.remarkable))return;
    const found=knownPlaces(fiche,g,sites),allowed=canNavigate(g)&&!!g.frontierUI,key=JSON.stringify([found,allowed]);if(key===signature)return;signature=key;
    state.textContent=found.length?found.length+(found.length>1?' lieux déjà repérés':' lieu déjà repéré')+(found.length>PLACES?', dont :':' :'):'Aucun lieu de ce type repéré pour l’instant.';
    box.replaceChildren();
    for(const p of found.slice(0,PLACES)){const line=el('div',undefined,'world-codex-actions world-codex-site159'),map=button('VOIR SUR LA CARTE',()=>showPlace(g,p.id),'map'),pin=button('PRENDRE COMME REPÈRE',()=>showPlace(g,p.id,true),'pin');
     map.dataset.guidePlace219=pin.dataset.guidePlace219=p.id;for(const [b,t]of [[map,'Voir sur la carte'],[pin,'Prendre comme repère']])b.setAttribute('aria-label',t+' — '+p.name);map.disabled=pin.disabled=!allowed;append(line,el('span',p.name,'world-codex-site-name159'),map,pin);box.appendChild(line);}
   };
  }
  return{node,update};
 }
 // Accès à la fiche depuis l'inspection d'un bâtiment posé et depuis le catalogue de construction.
 function install(g,doc){
  const add=(host,id,type)=>{if(!host)return null;const b=doc.createElement('button');b.type='button';b.id=id;b.textContent='VOIR LA FICHE';b.addEventListener('click',()=>{const t=type();if(t&&!b.disabled)g.worldCodex.openFiche('batiment219-'+t);});host.appendChild(b);return b;};
  add(doc.getElementById('demolishSelected')?.parentNode,'selectionFiche219',()=>g.selectedBuilding?.type);
  const fiche=add(doc.getElementById('leftPanel'),'buildFiche219',()=>g.selectedBuild),menu=g.refreshBuildMenu;
  if(!fiche||typeof menu!=='function')return;
  const show=()=>{fiche.disabled=!g.selectedBuild;fiche.textContent=g.selectedBuild?'VOIR LA FICHE : '+buildingName(g.selectedBuild).toUpperCase():'FICHE DU MODÈLE CHOISI';};
  g.refreshBuildMenu=function(...args){const result=menu.apply(this,args);show();return result;};show();
 }
 return Object.freeze({FAMILIES,install,building,buildings,zones:zonesFor,find,needs,reasons,knownPlaces,seen,replaces,buildState,standing,showPlace,card,canNavigate});
});
