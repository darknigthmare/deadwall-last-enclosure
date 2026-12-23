/* Absence du Commandant (docs/GAME_BIBLE.md §7.15 et §2.5), pour les NOUVELLES campagnes.
   - Dernier carré : un centre détruit pendant une sortie régionale n'est pas la fin. Les survivants tiennent un réduit,
     l'enceinte intérieure si elle est encore fermée, sinon le dépôt, tant qu'il leur reste des défenseurs, des munitions
     et des vivres, consommés par les règles ordinaires. Aucun compte à rebours. Le centre reste debout, en ruine : les
     coups qu'il reçoit atteignent ses défenseurs. Le Commandant le reprend en le rejoignant, abords dégagés.
   - Un centre détruit en présence du Commandant reste une défaite immédiate : ce module ne répond pas.
   - Estimation : combien de vagues la cité peut tenir seule, lue par src/departure130.js. Lecture seule, toutes campagnes.
   - Bandes errantes pendant l'absence : le droit et la distance sont ici, l'apparition reste à src/exploration-125.js.
   - Mort du Commandant : moral, consignes d'absence et ordres de district suspendus jusqu'à la fin de la vague suivante.
   Aucun tirage, aucune unité créée, aucun bâtiment supprimé, aucune horloge. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.LastStand219Rules,E=R.estimate,MAX_WAVE=1e6;
 const KEYS=['version','active','stand','retaken','mourning'];
 const LACKS=Object.freeze({defenders:'plus de défenseurs',ammo:'plus de munitions',food:'plus de vivres'});
 const LIMITS=Object.freeze({fire:'la puissance de feu',ammo:'les munitions',food:'les vivres',wall:'une enceinte fermée'});
 function initial(){return{version:1,active:false,stand:null,retaken:null,mourning:null};}
 function fresh(){return{...initial(),active:true};}
 const shaped=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Dernier carré 219 invalide.');},wave=v=>Number.isInteger(v)&&v>=0&&v<=MAX_WAVE;
  if(!shaped(raw,KEYS)||raw.version!==1||typeof raw.active!=='boolean')bad();
  const {stand,retaken,mourning}=raw;
  if(stand!==null&&(!shaped(stand,['wave','settled'])||!wave(stand.wave)||typeof stand.settled!=='boolean'))bad();
  if(retaken!==null&&!wave(retaken)||mourning!==null&&!wave(mourning))bad();
  if(!raw.active&&(stand||retaken!==null||mourning!==null))bad();
  return{version:1,active:raw.active,stand:stand&&{wave:stand.wave,settled:stand.settled},retaken,mourning};
 }
 const alive=e=>Boolean(e&&!e.dead&&e.health>0),many=(n,one,several)=>n+' '+(n>1?several:one);
 const defenders=g=>g.units.filter(u=>u.kind==='soldier'&&alive(u)&&!u.regionAbsent);
 // Vagues que la cité peut tenir seule, au vu de ses postes, de ses fusiliers et de ses réserves. Une estimation : ni le
 // terrain, ni les fronts, ni les réparations n'y entrent. `limit` : ce qui manquerait d'abord.
 function estimate(g){
  let power=0,use=0;const add=(damage,rate,cost)=>{power+=damage*rate;use+=cost*rate;};
  for(const b of g.world.buildings.values())if(alive(b)&&b.completed&&b.def.range&&b.def.fireRate&&b.powered&&!b.siegeOffline&&!b.territoryOffline&&!b.gridOffline&&!b.dayOffline&&!g.sectors219?.out(b))add(b.def.damage,b.def.fireRate,b.def.ammoPerShot||1);
  const S=C.SQUAD_RULES,people=1+g.units.filter(alive).length;
  for(let n=defenders(g).length;n>0;n--)add(S.damage,1/S.fireCooldown,1);
  const walled=Boolean(g.districts?.rings?.()[0]);
  let ammo=g.resources.ammo,food=g.resources.food,waves=0,limit=null;
  for(let w=g.wave+(g.phase==='aftermath'?1:0);!limit&&waves<E.waves;w++){
   let plan=C.wavePlan(w,g.difficulty,g.signature,g.balance217?.curve());if(g.seasons219)plan=g.seasons219.wavePlan(plan);
   const life=Object.entries(plan.composition).reduce((n,[kind,count])=>n+count*C.ENEMIES[kind].health,0)*g.difficulty.enemyHealth/E.hit;
   const seconds=plan.total*plan.spawnInterval+E.fight;
   ammo-=power>0?life*use/power:0;food-=people*.0065*(seconds+E.calm);
   limit=power*seconds<life?'fire':ammo<0?'ammo':food<0?'food':waves>0&&!walled?'wall':null;if(!limit)waves++;
  }
  const held=waves===0?'la cité ne tiendrait sans doute pas la prochaine vague':'la cité peut tenir '+(waves>=E.waves?'au moins ':'environ ')+many(waves,'vague','vagues');
  return Object.freeze({waves,limit,text:'Estimation, pas une garantie : sans vous, '+held+'.'+(limit?' Il manquerait d’abord '+LIMITS[limit]+'.':'')});
 }
 function install(g,doc=root.document){
  if(g.lastStand219)return g.lastStand219;if(!g.expansions)throw Error('Installer les opérations avant le dernier carré.');
  let state=initial(),ending=false,panel=null;
  const active=()=>state.active,playing=()=>active()&&g.state==='playing'&&!g.gameOver&&Boolean(g.world);
  const wave=()=>Number.isInteger(g.wave)&&g.wave>=0?Math.min(g.wave,MAX_WAVE):0;
  const away=()=>Boolean(g.frontier?.active?.()||g.player?.regionAbsent);
  // Hors de portée radio, le Commandant ne sait rien : c'est le silence.
  const heard=()=>!away()||g.outposts217?.radioInRange?.()!==false;
  const ring=()=>g.districts?.rings?.()[0]||null;
  const near=core=>g.zombies.filter(z=>alive(z)&&Math.hypot(z.x-core.x,z.y-core.y)<R.clear).length;

  // ——— Dernier carré ———
  // Ce qu'il reste au réduit, ou `null` hors d'un dernier carré.
  function stand(){
   if(!state.stand)return null;
   const core=g.core?.();return Object.freeze({wave:state.stand.wave,refuge:ring()?'ring':'depot',defenders:defenders(g).length,ammo:Math.floor(g.resources.ammo),food:Math.floor(g.resources.food),infected:core?near(core):0});
  }
  const lack=()=>!defenders(g).length?'defenders':g.resources.ammo<1?'ammo':g.resources.food<=.01?'food':null;
  // Appelé par le moteur (destroyBuilding) quand le centre va tomber : vrai si les survivants tiennent encore.
  // Sans défenseur, munition ou vivre, il n'y a pas de réduit : la défaite est immédiate, dans l'image même.
  // Les conséquences attendent la fin du pas ; `settled` les garde dues si une sauvegarde passe entre les deux.
  function fall(core){
   if(ending||!playing()||!state.stand&&(!away()||lack()))return false;
   core.health=1;state.stand||={wave:wave(),settled:false};return true;
  }
  // Coup porté au centre pendant le dernier carré : une part atteint le défenseur le plus valide.
  function absorb(core,amount){
   if(!state.stand)return false;
   core.underAttack=.5;const u=defenders(g).sort((a,b)=>b.health-a.health||a.id-b.id)[0];
   if(u&&amount>0)g.damageUnit(u,amount*R.share);
   return true;
  }
  // Hors du réduit, plus rien ne produit. Les tourelles gardent leur courant et tirent tant qu'il reste des munitions.
  const halted=b=>Boolean(state.stand&&b.def.production&&!ring()?.contains(b));
  function settle(){
   state.stand.settled=true;const core=g.core(),inner=ring();
   for(let rank=8;rank>1;rank--)g.sectors219?.lose?.(rank);
   // Ceux qui n'ont pas atteint le réduit : une part des non-combattants, les plus éloignés du centre.
   const crowd=g.units.filter(u=>u.kind!=='soldier'&&alive(u)&&!u.regionAbsent),far=u=>(inner&&!inner.contains(u)?1e6:0)+Math.hypot(u.x-core.x,u.y-core.y);
   for(const u of crowd.sort((a,b)=>far(b)-far(a)||a.id-b.id).slice(0,Math.ceil(crowd.length*R.toll)))g.damageUnit(u,u.health);
   for(const b of g.world.buildings.values())if(b!==core&&alive(b)&&b.completed&&!b.def.wall)b.health=Math.min(b.health,b.maxHealth*R.worn);
   if(g.fallbackOrder&&g.fallbackOrder.status().mode!=='everyone')g.fallbackOrder.everyone();
   for(const b of g.world.buildings.values())if(halted(b))b.siegeOffline=true;
   g.refreshMetrics?.(true);
  }
  function announce(){
   if(!heard())return;
   const s=stand();g.notify?.('DERNIER CARRÉ : le centre est tombé. '+left(s)+' Rentrez et reprenez le centre.','danger');g.hordeAudio219?.play?.('lastStand');
  }
  const place=s=>s.refuge==='ring'?'l’enceinte intérieure':'le dépôt';
  const left=s=>'Les survivants tiennent '+place(s)+' : '+many(s.defenders,'défenseur','défenseurs')+', '+many(s.ammo,'munition','munitions')+', '+many(s.food,'vivre','vivres')+'.';
  // Le réduit tombe : le centre est détruit pour de bon, par le chemin de défaite du moteur, une seule fois.
  function lose(why){
   if(ending||g.gameOver)return;
   ending=true;state.stand=null;
   try{g.destroyBuilding(g.core());if(g.gameOver&&g.ui?.gameOverStats)g.ui.gameOverStats.textContent+=' Le dernier carré est tombé : '+LACKS[why]+'.';}finally{ending=false;}
  }
  function retake(core){
   state.stand=null;state.retaken=wave();core.health=Math.max(core.health,core.maxHealth*R.core);
   g.refreshMetrics?.(true);
   const lost=g.sectors219?.lost?.().length||0;
   g.notify?.('Centre repris. '+many(1+g.units.filter(alive).length,'survivant','survivants')+'. '+(lost?many(lost,'secteur à reconquérir','secteurs à reconquérir')+'. ':'')+'Âges et connaissances restent acquis.','good');g.save?.(false);
  }
  const atCore=core=>!away()&&alive(g.player)&&g.workerCanWorkAt(g.player,core,R.reach);
  function tick(dt){
   if(!playing()||g.paused||!(dt>0)||!Number.isFinite(dt))return;
   if(state.mourning!==null&&(g.wave>state.mourning||g.wave===state.mourning&&g.phase==='aftermath')){
    state.mourning=null;g.notify?.('Passation terminée : consignes d’absence et ordres de district reprennent.','good');
   }
   if(!state.stand)return;
   const opening=!state.stand.settled;if(opening)settle();
   const why=lack();if(why)return lose(why);
   if(opening){announce();g.save?.(false);}
   const core=g.core();if(atCore(core)&&!near(core))retake(core);
  }

  // ——— Bandes errantes ———
  // Pendant l'absence : cité assez avancée, déjà éprouvée par une vague, et pas déjà réduite au dernier carré.
  const roaming=()=>active()&&!state.stand&&(g.tier?.id||0)>=R.roam.startAge&&g.stats.wavesSurvived>=R.roam.waves;

  // ——— Mort du Commandant ———
  function commanderDied(){
   if(!active())return false;
   g.morale=Math.max(0,g.morale-R.death.morale);
   state.mourning=wave()+(g.phase==='calm'||g.phase==='warning'?0:1);return true;
  }
  const suspended=()=>state.mourning!==null;

  // ——— Lecture ———
  // Fait pour la radio (src/city-radio217.js) : une annonce au repli, une autre quand une réserve ou les hommes manquent.
  function radioFact(){
   const s=stand();if(!s)return null;
   const low=s.defenders<=R.low.defenders||s.ammo<R.low.ammo||s.food<R.low.food;
   return{key:'lastStand:'+s.wave,level:low?2:1,text:(low?'Le dernier carré faiblit. ':'Le centre est tombé. ')+left(s)};
  }
  const todo=s=>s.infected?'Dégagez les abords du centre : '+many(s.infected,'infecté','infectés')+' à moins de '+Math.round(R.clear/C.TILE)+' m.':'Les abords du centre sont libres : rejoignez-le.';
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant cette règle : la chute du centre met fin à la partie, même en votre absence. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[{label:'Dernier carré',value:'Sans objet.'}]};
   const s=stand();
   return{summary:s?'Dernier carré. '+left(s):state.retaken!==null?'Centre repris à la vague '+state.retaken+'. La cité se reconquiert secteur par secteur.':'Si le centre tombe pendant une sortie en région, les survivants tiennent un réduit et vous attendent.',rows:[
    {label:'Dernier carré',value:'Pendant une sortie en région seulement. Le réduit est l’enceinte intérieure si elle est fermée, sinon le dépôt. Il tient tant qu’il a des défenseurs, des munitions et des vivres.'},
    {label:'Prix',value:'Les autres secteurs sont perdus, une partie des ouvriers aussi. Les bâtiments restent debout, abîmés. Âges et connaissances restent acquis.'},
    {label:'Reprise',value:s?todo(s):'Rejoignez le centre une fois ses abords dégagés.'},
    {label:'Bandes errantes',value:'Pendant une sortie, elles ne visent la cité qu’à partir de l’âge '+C.tierLabel(R.roam.startAge)+', et de loin.'},
    {label:'Passation',value:suspended()?'En cours : consignes d’absence et ordres de district suspendus jusqu’à la fin de la vague '+state.mourning+'.':'La mort du Commandant coûte '+R.death.morale+' de moral et suspend les consignes et les ordres de district jusqu’à la fin de la vague suivante.'}
   ]};
  }

  // ——— Affichage ———
  // Même encart que le préavis de départ (departure130.css), dans la même pile d'alertes.
  function paint(){
   const s=playing()&&heard()?stand():null;
   if(!panel){
    if(!s||!doc?.createElement)return;
    const el=(tag,cls)=>{const n=doc.createElement(tag);if(cls)n.className=cls;return n;};
    panel={box:el('aside'),title:el('strong'),line:el('p'),todo:el('small')};
    panel.box.id='lastStandPanel219';panel.box.className='departure130';panel.box.dataset.tone='danger';panel.box.setAttribute('aria-label','Dernier carré');panel.title.textContent='DERNIER CARRÉ';
    panel.box.append(panel.title,panel.line,panel.todo);
    // En tête de pile : le préavis de départ se tait pendant ce temps (src/departure130.js).
    const host=doc.getElementById('departureWarning130')?.parentNode||g.ui?.hud;if(host?.insertBefore)host.insertBefore(panel.box,host.firstChild||null);else host?.appendChild(panel.box);
   }
   panel.box.classList.toggle('hidden',!s);if(!s)return;
   const set=(n,t)=>{if(n.textContent!==t)n.textContent=t;};
   set(panel.line,left(s));set(panel.todo,away()?'Rentrez à D-17 et reprenez le centre. Le réduit tombe s’il manque de l’un des trois.':todo(s));
  }

  const update=g.update;
  if(typeof update==='function')g.update=function(dt,...rest){const result=update.call(this,dt,...rest);tick(dt);return result;};
  const updateUI=g.updateUI;
  if(typeof updateUI==='function')g.updateUI=function(...args){const result=updateUI.apply(this,args);paint();return result;};
  const api=Object.freeze({active,stand,retaken:()=>state.retaken!==null,fall,absorb,halted,estimate:()=>estimate(g),roaming,commanderDied,suspended,radioFact,tick,overview,actions:()=>[],snapshot:()=>validate(state)});
  g.lastStand219=api;
  g.expansions.register({id:'lastStand219',title:'Absence et dernier carré',overview,actions:api.actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);},reset:()=>{state=fresh();}});
  return api;
 }
 const api=Object.freeze({RULES:R,initial,fresh,validate,estimate,install});root.DeadwallLastStand219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL,root.document);
})(globalThis);
