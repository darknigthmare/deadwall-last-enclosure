/* Garage de la cité (docs/GAME_BIBLE.md §7.14), nouvelles campagnes seulement.
   Le « Garage des sorties » (src/expeditions.js) devient un lieu réel : il abrite des véhicules, les entretient et les répare.
   - Un seul véhicule est en service à la fois. Rentré, il quitte la carte et occupe des places du garage, avec sa santé, son
     carburant, son coffre, son usure (src/roads219.js) et sa révision (src/exploration-pack131.js). Il en ressort tel quel.
   - À l'abri tant que le garage tient : aucun infecté ne l'atteint. Le garage détruit, tout ce qu'il contenait est perdu.
   - Remise en état : payée d'avance au dépôt, moins cher que sur place, mais elle prend du temps et n'avance qu'au calme.
   - Remorquage : un véhicule ramené par la dépanneuse entre directement au garage s'il y a de la place.
   Aucun tirage, aucune horloge murale. Une campagne commencée avant garde son garage de toujours. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.Garage219Rules,FLEET=C.WorldEvolution.RULES.vehicles,WEAR=C.Roads219Rules.wear,FIX=C.Expeditions.RULES,SERVICE=C.Travel131Rules.serviceDistance;
 const TYPE='expeditionGarage',MAX_BAYS=64,MAX_ID=0x7ffffffe,BAY=['garage','model','vehicle','wear','tuning','left'],CAR=['id','health','fuel','angle','cargo'];
 const initial=()=>({version:1,active:false,bays:[]}),fresh=()=>({...initial(),active:true});
 const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max,id=v=>Number.isInteger(v)&&v>0&&v<=MAX_ID;
 const exact=(o,keys)=>Boolean(o)&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
 // Travail à faire : usure (0 à 1) et points perdus. Coût entier, durée en secondes.
 function job(model,health,wear){
  const p=FLEET[model],worn=wear/WEAR.life,missing=Math.max(0,p.health-health),cost={};
  for(const [bag,part]of[[WEAR.cost,worn],[FIX.repairCost,missing/FIX.repairHealth]])for(const k of Object.keys(bag))cost[k]=(cost[k]||0)+bag[k]*part*R.work.share;
  for(const k of Object.keys(cost)){cost[k]=Math.ceil(cost[k]-1e-9);if(!(cost[k]>0))delete cost[k];}
  return{cost,seconds:worn*R.work.wear+missing*R.work.health};
 }
 function validate(raw,full){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Garage de la cité 219 invalide.');};
  if(!exact(raw,['version','active','bays'])||raw.version!==1||typeof raw.active!=='boolean'||!Array.isArray(raw.bays)||raw.bays.length>MAX_BAYS||!raw.active&&raw.bays.length)bad();
  const used=new Map(),ids=new Set();
  const bays=raw.bays.map(b=>{
   if(!exact(b,BAY)||!id(b.garage)||!Object.hasOwn(FLEET,b.model))bad();
   const p=FLEET[b.model],{metric174,...v}=b.vehicle||{},metric=Object.hasOwn(b.vehicle||{},'metric174');
   if(!exact(v,CAR)||metric&&metric174!==1||!id(v.id)||ids.has(v.id)||!num(v.health,Number.MIN_VALUE,p.health)||!num(v.fuel,0,p.tank)||!num(v.angle,-Math.PI,Math.PI)
    ||!exact(v.cargo,C.RESOURCE_KEYS)||C.RESOURCE_KEYS.some(k=>!num(v.cargo[k],0,p.cargo))||C.bagTotal(v.cargo)>p.cargo+1e-6)bad();
   if(!num(b.wear,0,WEAR.life)||!num(b.tuning,0,SERVICE)||b.tuning>0&&!(p.tank>0)||!num(b.left,0,job(b.model,0,WEAR.life).seconds))bad();
   ids.add(v.id);used.set(b.garage,(used.get(b.garage)||0)+R.space[b.model]);
   return{garage:b.garage,model:b.model,vehicle:{...v,cargo:{...v.cargo},...(metric?{metric174:1}:{})},wear:b.wear,tuning:b.tuning,left:b.left};
  });
  if([...used.values()].some(n=>n>R.slots))bad();
  // Dans une sauvegarde entière : le garage existe, achevé, et chaque véhicule a son numéro à lui.
  if(full&&bays.length){
   const taken=new Set([...(full.buildings||[]),...(full.units||[]),...(full.zombies||[]),...(full.projectiles||[])].map(o=>o.id));if(full.expeditions?.vehicle)taken.add(full.expeditions.vehicle.id);
   for(const b of bays)if(taken.has(b.vehicle.id)||b.vehicle.id>=full.nextId||!full.buildings?.some(o=>o.id===b.garage&&o.type===TYPE&&o.progress===1))bad();
  }
  return{version:1,active:raw.active,bays};
 }
 const live=b=>Boolean(b&&!b.dead&&b.health>0),amount=n=>(Math.round(n*10)/10).toLocaleString('fr-FR'),percent=n=>Math.round(n*100)+' %';
 // Places occupées au-dessus de la porte : un trait par véhicule, plus long s'il prend plus de places, rempli selon son état, ambre
 // pendant le travail. `list` : places prises, état (0 à 1) et travail en cours de chaque véhicule. Dessin seul, hôte et invité.
 function paint(c,b,list){
  const x=(b.left+b.right)/2,y=b.bottom-15,w=R.slots*13+6;c.fillStyle='rgba(16,14,11,.8)';c.fillRect(x-w/2,y,w,11);
  let at=x-w/2+4;for(const o of list){
   const size=o.size*13-2;c.fillStyle='#5b5748';c.fillRect(at,y+3,size,5);c.fillStyle=o.busy?'#e2c987':'#9fc39a';c.fillRect(at,y+3,size*o.good,5);at+=size+2;
  }
  for(;at<x+w/2-4;at+=13){c.fillStyle='rgba(233,228,214,.18)';c.fillRect(at,y+3,11,5);}
 }
 function install(g){
  if(g.garage219)return g.garage219;if(!g.expansions||!g.expeditions||!g.roads219)throw Error('Installer les sorties et les routes avant le garage de la cité.');
  let state=initial();
  const active=()=>state.active,no=reason=>({ok:false,reason}),TILE=C.TILE;
  const garages=()=>[...g.world.buildings.values()].filter(b=>b.type===TYPE&&live(b)&&b.completed);
  const inside=b=>state.bays.filter(o=>o.garage===b.id),room=b=>R.slots-inside(b).reduce((n,o)=>n+R.space[o.model],0);
  const works=b=>!b.siegeOffline&&!b.territoryOffline&&!b.dayOffline;
  const model=()=>g.worldEvolution.overview().fleet.active,car=()=>{const v=g.expeditions.car();return v&&v.health>0?v:null;};
  const gap=(b,p)=>Math.hypot(Math.max(0,b.left-p.x,p.x-b.right),Math.max(0,b.top-p.y,p.y-b.bottom));
  const HANDS='Rejoignez le garage, à pied et les mains libres.';
  const hands=b=>g.expansions.canAct()&&!g.expansions.busy('garage219')&&!(g.player.reload>0)&&!g.selectedBuild&&!g.frontier?.active?.()&&!g.expeditions.driving()&&g.workerCanWorkAt(g.player,b,R.reach);
  // Ce qui voyage à bord mais n'appartient pas au véhicule : à décharger avant.
  function aboard(){
   if(g.cityWater219?.haul?.()?.water>0)return'Videz d’abord ses bidons d’eau.';
   if((g.unitRemains218?.snapshot?.().bodies||[]).some(b=>b.at==='car'))return'Un corps est à bord : ramenez-le d’abord à D-17.';
   if(Object.values(g.essentials?.snapshot?.().jobs||{}).some(j=>j.stage==='car'))return'Un colis de mission est à bord : livrez-le d’abord.';
   return'';
  }
  const place=()=>garages().find(b=>room(b)>=R.space[model()])||null;
  function enterQuote(){
   if(!active())return no('Cette campagne garde le garage de sa création.');
   const v=car();if(!v)return no('Aucun véhicule en service.');
   if(!garages().length)return no('Il faut un garage des sorties achevé.');
   const why=aboard();if(why)return no(why);
   if(g.expeditions.overview().active)return no('Terminez d’abord la sortie en cours : déchargez le véhicule au dépôt.');
   const free=garages().filter(b=>room(b)>=R.space[model()]);if(!free.length)return no('Plus assez de places : il en faut '+R.space[model()]+'.');
   const e=g.expeditions.entity(),near=e&&free.find(b=>gap(b,e)<=R.reach+(e.radius||0));if(!near)return no('Garez le véhicule contre le garage.');
   return hands(near)?{ok:true,garage:near}:no(HANDS);
  }
  // Le véhicule quitte la carte avec tout ce qui le décrit : rien n'est rendu, rien n'est perdu.
  function shelve(b){
   const name=model(),v=car(),tuning=g.travel131.takeTuning(v.id),wear=g.roads219.takeWear(v.id),kept=g.expeditions.stow();
   state.bays.push({garage:b.id,model:name,vehicle:kept,wear,tuning,left:0});return name;
  }
  function enter(){
   const q=enterQuote();if(!q.ok)return q;
   const name=shelve(q.garage);g.notify?.(FLEET[name].name+' rentré au garage : à l’abri tant que le bâtiment tient.','good');g.audio?.ui?.();g.save?.(false);return{ok:true};
  }
  // Arrivée d'un remorquage (src/roads219.js) : vrai si le véhicule est entré au garage.
  function admit(){
   if(!active()||!car()||aboard()||g.expeditions.overview().active)return false;
   const b=place();if(!b)return false;shelve(b);return true;
  }
  const bay=n=>state.bays.find(o=>o.vehicle.id===n),home=o=>g.world.buildings.get(o.garage);
  function leaveQuote(n){
   const o=active()&&bay(n);if(!o)return no('Aucun véhicule de ce numéro au garage.');
   if(car())return no('Un véhicule est déjà en service : rentrez-le d’abord.');
   if(!hands(home(o)))return no(HANDS);
   const spot=g.expeditions.berth(home(o),FLEET[o.model],o.vehicle.metric174===1);
   return spot?{ok:true,bay:o,spot}:no('Libérez une aire devant le garage.');
  }
  function leave(n){
   const q=leaveQuote(n);if(!q.ok)return q;
   const o=q.bay;state.bays.splice(state.bays.indexOf(o),1);
   g.worldEvolution.activateModel(o.model);g.expeditions.release(o.vehicle,q.spot);g.roads219.giveWear(o.vehicle.id,o.wear);g.travel131.giveTuning(o.vehicle.id,o.tuning);
   g.notify?.(FLEET[o.model].name+' sorti du garage.'+(o.left>0?' Remise en état interrompue : le travail fait est gardé, le reste se repaiera.':''),'good');g.audio?.ui?.();g.save?.(false);return{ok:true};
  }
  function serviceQuote(n){
   const o=active()&&bay(n);if(!o)return no('Aucun véhicule de ce numéro au garage.');
   if(o.left>0)return no('Remise en état en cours : encore '+C.formatTime(o.left)+'.');
   const j=job(o.model,o.vehicle.health,o.wear);if(!(j.seconds>0))return no('Véhicule en parfait état.');
   if(!works(home(o)))return{...no('Garage hors service.'),...j};
   if(!hands(home(o)))return{...no(HANDS),...j};
   return C.canAfford(g.resources,j.cost)?{ok:true,bay:o,...j}:{...no('Il faut '+C.resourceText(j.cost)+' au dépôt.'),...j};
  }
  function service(n){
   const q=serviceQuote(n);if(!q.ok)return no(q.reason);
   C.spend(g.resources,q.cost);q.bay.left=q.seconds;
   g.notify?.(FLEET[q.bay.model].name+' : remise en état lancée, '+C.formatTime(q.seconds)+' de travail au calme.','good');g.audio?.build?.();g.save?.(false);return{ok:true};
  }
  // Part régulière de ce qui reste : tout est remis à neuf quand le temps est écoulé, le travail fait est acquis avant.
  function tick(dt){
   if(!active()||!(dt>0)||g.phase!=='calm')return;
   for(const o of state.bays){
    if(!(o.left>0)||!works(home(o)))continue;
    const part=Math.min(1,dt/o.left),full=FLEET[o.model].health;o.left=Math.max(0,o.left-dt);
    if(o.left>1e-9){o.vehicle.health=Math.min(full,o.vehicle.health+(full-o.vehicle.health)*part);o.wear*=1-part;continue;}
    o.left=0;o.vehicle.health=full;o.wear=0;g.notify?.(FLEET[o.model].name+' remis à neuf au garage.','good');g.save?.(false);
   }
  }
  const text=o=>'santé '+percent(o.vehicle.health/FLEET[o.model].health)+' · usure '+percent(o.wear/WEAR.life)+(FLEET[o.model].tank?' · carburant '+amount(o.vehicle.fuel)+' / '+FLEET[o.model].tank:'')+' · coffre '+amount(C.bagTotal(o.vehicle.cargo))+' / '+FLEET[o.model].cargo+(o.left>0?' · remise en état, encore '+C.formatTime(o.left)+(g.phase==='calm'?'':' (reprend au calme)'):'');
  function overview(){
   if(!active())return{summary:'Cette campagne garde le garage de sa création : il sert à construire et à réparer un véhicule. L’abri et l’atelier s’ouvrent depuis la fiche « Nouveautés de la campagne ».',rows:[]};
   const list=garages(),rows=list.map((b,i)=>({label:'Garage'+(list.length>1?' '+(i+1):''),value:R.slots-room(b)+' place'+(R.slots-room(b)>1?'s':'')+' sur '+R.slots+' occupée'+(R.slots-room(b)>1?'s':'')+(works(b)?'':' · hors service')}));
   if(!list.length)rows.push({label:'Garage',value:'Aucun. Construisez un garage des sorties : '+C.resourceText(C.BUILDINGS[TYPE].cost)+'.'});
   for(const o of state.bays)rows.push({label:FLEET[o.model].name,value:text(o)});
   const v=car();rows.push({label:'En service',value:v?FLEET[model()].name+' · '+R.space[model()]+' place'+(R.space[model()]>1?'s':'')+' au garage':'Aucun. Sortez-en un, ou construisez-en un autre.'},
    {label:'Places',value:'Deux-roues et skate 1, voiture 2, fourgon 3, bus et camion 4.'},
    {label:'Atelier',value:'Remet santé et usure à neuf pour '+percent(R.work.share)+' du prix payé hors du garage, au calme seulement.'},
    {label:'Risque',value:'Un garage détruit emporte les véhicules et leurs coffres. Occupé, il ne se démonte pas.'});
   return{summary:'Un véhicule rentré est à l’abri des infectés et se remet en état. Un seul roule à la fois ; les autres attendent ici. Une dépanneuse y dépose directement ce qu’elle ramène.',rows};
  }
  function actions(){
   if(!active())return[];
   const out=[],e=enterQuote();
   if(car())out.push({id:'enter',label:'Rentrer le véhicule',description:FLEET[model()].name+' : garé contre le garage, coffre et réservoir gardés.',disabled:!e.ok,reason:e.reason||'Il quitte la carte.',run:enter});
   for(const o of state.bays){
    const n=o.vehicle.id,l=leaveQuote(n),s=serviceQuote(n),name=FLEET[o.model].name;
    out.push({id:'leave-'+n,label:'Sortir : '+name,description:text(o)+'.',disabled:!l.ok,reason:l.reason||'Il attend devant le garage.',run:()=>leave(n)});
    if(s.cost)out.push({id:'service-'+n,label:'Remettre en état : '+name,description:(C.resourceText(s.cost)||'Sans matériaux')+' du dépôt, '+C.formatTime(s.seconds)+' au calme.',disabled:!s.ok,reason:s.reason||'Payé d’avance.',run:()=>service(n)});
   }
   return out;
  }
  const destroy=g.destroyBuilding;
  g.destroyBuilding=function(b,...rest){
   const held=b&&!b.dead?inside(b):[],result=destroy.call(this,b,...rest);
   if(held.length&&b.dead){state.bays=state.bays.filter(o=>o.garage!==b.id);this.notify?.('Garage détruit : '+held.map(o=>FLEET[o.model].name).join(', ')+' perdu'+(held.length>1?'s':'')+' avec '+(held.length>1?'leurs coffres':'son coffre')+'.','danger');}
   return result;
  };
  const status=g.structureActionStatus;
  g.structureActionStatus=function(action,b=this.selectedBuilding){
   const result=status.call(this,action,b);
   return action==='demolish'&&b?.type===TYPE&&inside(b).length?{...result,ok:false,reason:'Sortez d’abord les véhicules du garage.'}:result;
  };
  const update=g.update;
  g.update=function(...args){const result=update.apply(this,args);if(g.state==='playing'&&!g.paused&&!g.gameOver&&!g.activeOverlay)tick(Math.min(.1,Number(args[0])||0));return result;};
  const shares=b=>inside(b).map(o=>({model:o.model,size:R.space[o.model],good:Math.min(o.vehicle.health/FLEET[o.model].health,1-o.wear/WEAR.life),busy:o.left>0}));
  const depth=g.depthEntries;
  if(typeof depth==='function')g.depthEntries=function(view,...rest){
   const entries=depth.call(this,view,...rest);
   if(!Array.isArray(entries)||!state.bays.length||this.frontier?.active?.()&&!view?.homeProjection)return entries;
   for(const b of garages())if(inside(b).length&&(!Number.isFinite(view?.left)||b.right>=view.left&&b.left<=view.right&&b.bottom>=view.top&&b.top<=view.bottom))
    entries.push({kind:'garage219',id:'garage219:'+b.id,depth:b.bottom+.02,order:entries.length,draw:c=>{c.save();paint(c,b,shares(b));c.restore();}});
   entries.sort((a,b)=>a.depth-b.depth||(a.order??0)-(b.order??0));return entries;
  };
  const api=Object.freeze({active,enterQuote,enter,admit,leaveQuote,leave,serviceQuote,service,tick,overview,actions,room:b=>room(b),shares,bays:()=>validate(state).bays,snapshot:()=>validate(state)});g.garage219=api;
  g.expansions.register({id:'garage219',title:'Garage de la cité',overview,actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);},reset:()=>{state=fresh();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,job,paint,install});root.DeadwallGarage219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
