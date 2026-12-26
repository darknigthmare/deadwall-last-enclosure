/* Physical daytime expeditions in the DEADWALL game. */
(function(root){'use strict';const C=typeof module!=='undefined'&&module.exports?require('./core.js'):root.DeadwallCore,E=C.Expeditions,R=E.RULES;
 const M=root.DeadwallMetric174||(typeof require==='function'?require('./metric-contract174.js'):null);
 const live=e=>e&&!e.dead&&e.health>0,dist=(a,b)=>a&&b?Math.hypot(a.x-b.x,a.y-b.y):Infinity;
 function install(g){if(g.expeditions)return g.expeditions;
  // UI reconciliation may already replace the live radius during restore. Derive
  // the foot body from the player factory without allocating an entity ID.
  const normalRadius=g.makePlayer(0).radius;let state=E.initial(),world=g.world,pending=null,notice='',speed=0,phase=g.phase,metricSpatial175=null,boundPlayer175=null;
  const wrap=(n,fn)=>{const old=g[n].bind(g);g[n]=(...a)=>fn(old,...a);};
  const profile=()=>g.worldEvolution?.vehicleProfile()||{name:'Break',speed:R.speed/32,fuel:R.fuelPerUnit*32,tank:R.tank,cargo:R.cargo,w:4.6,h:1.85,health:R.carHealth,cost:R.buildCar};const vehicleRadius=(p=profile(),metric=state.vehicle?.metric174===1)=>metric?Math.hypot(p.w,p.h)*C.Frontier.RULES.metreUnits/2:Math.max(12,Number((Math.max(p.w,p.h)*(22/4.6)).toFixed(6)));
  // Préalable O9 (a) : sur un terrain de génération 12, haltes posées par le monde sur le terrain atteint ; carte plate inchangée.
  const siteOptions=()=>({cityGeometry202:g.world.cityGeometry202??0}),sites=()=>g.world.terrain217?g.world.halts217(E.sitesFor(siteOptions())):E.sitesFor(siteOptions()),site=id=>g.world.terrain217?sites().find(s=>s.id===id):E.siteFor(id,siteOptions());
  function ensure(){if(world!==g.world){world=g.world;state=E.normalize(pending||undefined);pending=null;speed=0;phase=g.phase;notice='';const placement=world.placement.bind(world);world.placement=(def,x,y,rotation=0,ignore=0)=>{if(def?.id&&world.definition)def=world.definition(def.id)||def;const q=placement(def,x,y,rotation,ignore),v=state.vehicle;if(!q.valid||!live(v)||v.regionAway)return q;const w=def.size[rotation%2?1:0]*32,h=def.size[rotation%2?0:1]*32;return overlapsVehicle175({x:x*32,y:y*32,w,h},v)?{valid:false,reason:'Véhicule à déplacer'}:q;};}return state;}
  function reconcile(){ensure();
   if(boundPlayer175!==g.player){boundPlayer175=g.player;M.bindBody175(g.player,()=>state.vehicle?.driving&&!state.vehicle.regionAway&&state.vehicle.metric174===1&&live(state.vehicle)?vehicleBody175():null);}
const a=state.analyst;if(a){const u=g.units.find(u=>u.id===a.id),p=g.world.buildings.get(a.post);if(!live(u))state.analyst=null;else if(!live(p)||!p.completed||g.phase!=='calm'||g.workerOrder==='retreat')a.returning=true;}
   if(state.vehicle?.driving){g.player.radius=vehicleRadius();g.player.x=state.vehicle.x;g.player.y=state.vehicle.y;}
   for(const s of state.sites)if(site(s.id).intel<=state.intel)s.known=true;
  }
  const materialReady=()=>g.player.reload<=0&&!state.vehicle?.driving&&!g.expansions?.busy();
  const command=()=>g.canIssueCommand()&&!g.player.regionAbsent&&live(g.player),running=()=>g.state==='playing'&&!g.gameOver&&!g.paused&&!g.activeOverlay;
  const operational=t=>[...g.world.buildings.values()].filter(b=>live(b)&&b.completed&&b.type===t);
  const homeDistance=p=>{const core=g.core();if(!core||!p)return Infinity;return g.world.cityGeometry202===1?Math.hypot(p.x-C.clamp(p.x,core.left,core.right),p.y-C.clamp(p.y,core.top,core.bottom)):dist(p,core);};
  const home=p=>g.core()&&homeDistance(p)<=R.homeRange+(p===state.vehicle&&p.metric174===1?vehicleRadius():0)&&g.hostileLineClear(p,g.core());
  const nearCar=()=>live(state.vehicle)&&!state.vehicle.regionAway&&dist(g.player,state.vehicle)<=70+(state.vehicle.metric174===1?vehicleRadius():0)&&g.hostileLineClear(g.player,state.vehicle);
  const safe=p=>!g.zombies.some(z=>live(z)&&dist(z,p)<R.danger&&g.hostileLineClear(z,p));
  const report=(text,ok=true)=>{notice=text;return{ok,reason:text};};
  function save(text){if(text)g.notify(text);g.save(false);return report(text||'Ordre enregistré.');}
  function isAssigned(id){ensure();return state.analyst?.id===id;}
  function busy(id){const t=g.territories.snapshot();return isAssigned(id)||g.vertical175?.population?.isAssigned(id)||t.withdrawing.includes(id)||Object.values(t.sectors).some(s=>s.workerId===id)||g.siege.isAssigned(id)||g.corpseChain217?.isAssigned?.(id)||g.infrastructure.isAssigned(id)||g.citadel.isEscort(id)||g.salvage.isAssigned(id);}
  function assign(){reconcile();const post=operational('expeditionOffice').find(b=>b.powered&&!b.siegeOffline&&!b.territoryOffline),u=g.units.find(u=>live(u)&&u.kind==='worker'&&!busy(u.id));if(!command()||g.phase!=='calm'||g.workerOrder==='retreat'||!post||!post.powered||state.analyst||!u||!C.canAfford(g.resources,R.analystCost))return report('Bureau alimenté, calme, ouvrier libre et deux rations requis.',false);
   C.spend(g.resources,R.analystCost);state.analyst={id:u.id,post:post.id,progress:0,returning:false};u.state=u.carry>0?'return':'move';u.navigation=null;u.targetNode=u.targetBuilding=-1;return save('Ouvrier #'+u.id+' affecté au renseignement. Il rejoint son bureau.');}
  function recall(){ensure();if(!command()||!state.analyst)return false;state.analyst.returning=true;g.save(false);return true;}
  function updateAssignedUnit(u,dt){reconcile();const a=state.analyst;if(!a||a.id!==u.id)return false;if(!running()||!Number.isFinite(dt)||dt<=0)return true;dt=Math.min(dt,R.maxStep);const post=g.world.buildings.get(a.post),core=g.core();if(!core)return true;if(!safe(u)||post&&!safe(post))a.returning=true;
   if(a.returning||u.carry>0){u.state='return';if(u.carry>0){g.depositWorker(u,core,dt);return true;}if(!g.workerCanWorkAt(u,core,70)){g.moveWorkerToJob(u,core,dt,'exp-intel-home');return true;}state.analyst=null;u.state='idle';u.think=0;return true;}
   if(!g.workerCanWorkAt(u,post,90)){u.state='move';g.moveWorkerToJob(u,post,dt,'exp-intel:'+a.post);return true;}u.state='idle';if(g.fieldAtlas?.researchStep(u,post,dt))return true;if(!post.powered||post.siegeOffline||post.territoryOffline||state.intel>=R.maxIntel||g.resources.food<R.researchFood)return true;
   a.progress=Math.min(R.researchSeconds,a.progress+dt);if(a.progress>=R.researchSeconds){g.resources.food-=R.researchFood;state.intel++;a.progress=0;reconcile();g.notify('Renseignement établi : '+state.intel+' dossier(s) exploitable(s).');}return true;
  }
  function vehicleBody175(x=state.vehicle?.x,y=state.vehicle?.y,a=state.vehicle?.angle??0,p=profile()){
   const size=M.vehicle(p,{domain:'local',metric:true});return{x,y,a,w:size.w,h:size.h};
  }
  function bodyClear175(body,pad=0){
   if(!M.bodyValid(body)||!Number.isFinite(pad)||pad<0)return false;
   const probe={...body,w:body.w+2*pad,h:body.h+2*pad},box=M.bodyBounds(probe),margin=C.MetricRules175.worldMargin;
   if(body.x<26||body.y<26||body.x>(g.local||C.LOCAL_MAP217).size-26||body.y>(g.local||C.LOCAL_MAP217).size-26||box.x<margin||box.y<margin||box.x+box.w>(g.local||C.LOCAL_MAP217).size-margin||box.y+box.h>(g.local||C.LOCAL_MAP217).size-margin)return false;
   for(const b of g.world.buildings.values())if(b.right>=box.x&&b.left<=box.x+box.w&&b.bottom>=box.y&&b.top<=box.y+box.h&&root.DeadwallTactics.blocksFriendly(b)&&M.bodyOverlap(probe,{x:(b.left+b.right)/2,y:(b.top+b.bottom)/2,w:b.right-b.left,h:b.bottom-b.top,a:0}))return false;
   const radius=Math.hypot(probe.w,probe.h)/2;
   if(g.fieldcraft)for(const p of g.fieldcraft.props(body.x,body.y,radius)){
    const r=g.fieldcraft.rect(p);if(M.bodyOverlap(probe,{x:(r.l+r.r)/2,y:(r.t+r.b)/2,w:r.r-r.l,h:r.b-r.t,a:0}))return false;
   }
   const X=root.DeadwallExploration125;
   if(g.exploration125?.generation===4&&X?.physicalSolids134){
    const plan=g.exploration125.plan,old=metricSpatial175;
    if(!old||old.world!==g.world||old.solids!==plan.solids||old.wrecks!==plan.wrecks||old.props!==plan.roadProps)metricSpatial175={world:g.world,solids:plan.solids,wrecks:plan.wrecks,props:plan.roadProps,index:X.createSpatialIndex(X.physicalSolids134(plan))};
    for(const b of X.querySpatialIndexRect(metricSpatial175.index,box))if(M.bodyOverlap(probe,M.boxBody(b)))return false;
   }
   if(g.barricades134?.overlapsBody175?.('local',probe))return false;
   return true;
  }
  function sweepVehicle175(to){const from=vehicleBody175();return M.sweepBody(from,to,bodyClear175,{step:C.MetricRules175.sweepStep,maxSteps:C.MetricRules175.maxSweepSteps});}
  function overlapsVehicle175(bounds,v=state.vehicle){
   if(!live(v)||v.regionAway)return false;
   if(v.metric174===1)return M.bodyOverlap(vehicleBody175(v.x,v.y,v.angle),M.boxBody(bounds));
   const rr=vehicleRadius();return v.x+rr>bounds.x&&v.x-rr<bounds.x+bounds.w&&v.y+rr>bounds.y&&v.y-rr<bounds.y+bounds.h;
  }
  function carClear(x,y,p=profile(),metric=state.vehicle?.metric174===1,angle=state.vehicle?.angle??0){
   if(metric)return bodyClear175(vehicleBody175(x,y,angle,p));
   const rr=vehicleRadius(p,false);
   // Untouched compact vehicles retain the original traversal and save contract.
   if(x<26||y<26||x>(g.local||C.LOCAL_MAP217).size-26||y>(g.local||C.LOCAL_MAP217).size-26)return false;
   if(g.fieldcraft)return g.friendlyPositionClear({radius:rr/0.9},x,y);if(x<rr+4||y<rr+4||x>(g.local||C.LOCAL_MAP217).size-rr-4||y>(g.local||C.LOCAL_MAP217).size-rr-4)return false;for(let i=0;i<8;i++)if(g.world.solidForFriendly(x+Math.cos(i*Math.PI/4)*rr,y+Math.sin(i*Math.PI/4)*rr))return false;return !g.world.solidForFriendly(x,y);
  }
  function buildCar(){reconcile();const vp=g.worldEvolution?.overview().fleet.selectedProfile||profile(),cost=vp.cost||R.buildCar;if(!command()||g.phase!=='calm'||!home(g.player)||!operational('expeditionGarage').length||live(state.vehicle)||!C.canAfford(g.resources,cost))return report('Garage disponible, présence au centre et coût du véhicule sélectionné requis.',false);
   const metric=g.world.cityGeometry202===1,point=berth(g.core(),vp,metric);
   if(!point)return report('Libérez une aire accessible près du centre.',false);C.spend(g.resources,cost);g.worldEvolution?.activateSelected();state.vehicle={id:g.nextId++,...point,health:vp.health,fuel:0,angle:0,driving:false,cargo:C.makeBag(),...(metric?{metric174:1}:{})};state.stats.built++;state.active=null;return save(vp.name+' mis en service. Réservoir et coffre vides.');}
  // Première aire libre autour d'un bâtiment pour un véhicule de ce gabarit, ou `null`.
  function berth(core,vp,metric){
   const rr=vehicleRadius(vp,metric);
   for(let radius=70;radius<=135;radius+=20)for(let i=0;i<12;i++){const a=i*Math.PI/6,dx=Math.cos(a),dy=Math.sin(a),edge=metric?Math.min(core.w*16/Math.max(1e-9,Math.abs(dx)),core.h*16/Math.max(1e-9,Math.abs(dy))):0,distance=metric?edge+rr+radius:radius,x=core.x+dx*distance,y=core.y+dy*distance,occupied=metric?[g.player,...g.units,...g.zombies,...(g.territories?.truckEntities?.()||[])].some(u=>live(u)&&!u.regionAbsent&&M.bodyCircle(vehicleBody175(x,y,0,vp),u,u.radius||12)):g.units.some(u=>live(u)&&dist(u,{x,y})<Math.max(40,rr+(u.radius||12)));if(carClear(x,y,vp,metric,0)&&!occupied)return{x,y};}
   return null;
  }
  // Garage de la cité (src/garage219.js) : le véhicule quitte la carte, puis y revient tel qu'il était.
  function stow(){
   ensure();const v=state.vehicle;if(!live(v)||v.driving)return null;state.vehicle=null;speed=0;
   return{id:v.id,health:v.health,fuel:v.fuel,angle:v.angle,cargo:{...v.cargo},...(v.metric174===1?{metric174:1}:{})};
  }
  function release(v,point){ensure();if(live(state.vehicle))return false;state.vehicle={...v,x:point.x,y:point.y,angle:0,driving:false,cargo:{...v.cargo}};return true;}
  function exitPoints175(v=state.vehicle){
   if(!v)return [];
   if(v.metric174!==1)return Array.from({length:16},(_,i)=>({x:v.x+Math.cos(i*Math.PI/8)*(vehicleRadius()+normalRadius+8),y:v.y+Math.sin(i*Math.PI/8)*(vehicleRadius()+normalRadius+8)}));
   const body=vehicleBody175(v.x,v.y,v.angle),c=Math.cos(body.a),s=Math.sin(body.a),margin=normalRadius+8,points=[];
   for(const x of [0,body.w*.28,-body.w*.28])for(const side of [1,-1]){const y=side*(body.h/2+margin);points.push({x:v.x+x*c-y*s,y:v.y+x*s+y*c});}
   for(const side of [1,-1]){const x=side*(body.w/2+margin);points.push({x:v.x+x*c,y:v.y+x*s});}
   return points;
  }
  function board(){const pose=g.vertical175?.pose();if(pose?.site!=null||pose?.travel||pose?.z>0)return report('Redescendez au sol et terminez le trajet intérieur avant de prendre le volant.',false);if(g.vertical175?.network?.carrying())return report('Posez votre équipement de citadelle avant de prendre le volant.',false);reconcile();const v=state.vehicle;if(!command()||!nearCar()||!safe(g.player)&&!v.driving)return report('Rejoignez le break et écartez les menaces immédiates.',false);
   if(!v.driving&&!materialReady())return report('Terminez le rechargement ou l’intervention avant de prendre le volant.',false);
   if(v.driving){let point=null;const exits=exitPoints175(v);for(const p of exits){if(g.friendlyPositionClear({radius:normalRadius},p.x,p.y)&&(g.nightGear?.localLineClear(v,p)??g.hostileLineClear(v,p,false))&&p.x>normalRadius+4&&p.y>normalRadius+4&&p.x<(g.local||C.LOCAL_MAP217).size-normalRadius-4&&p.y<(g.local||C.LOCAL_MAP217).size-normalRadius-4){point=p;break;}}
    if(!point)return report('Sortie obstruée : déplacez le véhicule.',false);v.driving=false;g.player.radius=normalRadius;Object.assign(g.player,point);speed=0;return save('À pied. Le break reste à son emplacement.');}
   g.cancelPlacement();g.player.reload=0;g.input.mouseDown=false;g.input.touchFire=false;v.driving=true;g.player.x=v.x;g.player.y=v.y;g.player.radius=vehicleRadius();speed=0;return save('Au volant : déplacements habituels. F pour descendre.');}
  function refuel(){ensure();if(!materialReady())return report('Descendez du véhicule et terminez le rechargement ou l’intervention avant de manipuler le matériel.',false);const v=state.vehicle,p=profile();if(!command()||!nearCar()||p.tank<=0||v.fuel>=p.tank)return report('Break proche et place dans le réservoir requis.',false);let need=p.tank-v.fuel,n=Math.min(need,g.player.carry.fuel);g.player.carry.fuel-=n;v.fuel+=n;need-=n;let c=Math.min(need,v.cargo.fuel);v.cargo.fuel-=c;v.fuel+=c;need-=c;n+=c;if(need>0&&home(v)&&home(g.player)){c=Math.min(need,g.resources.fuel);g.resources.fuel-=c;v.fuel+=c;n+=c;}if(n<=0)return report('Aucun carburant porté. Revenez avec un bidon ou près du dépôt.',false);return save(n.toFixed(1)+' carburant transféré au réservoir.');}
  function transfer(){ensure();if(!materialReady())return report('Descendez du véhicule et terminez le rechargement ou l’intervention avant de manipuler le matériel.',false);const v=state.vehicle,p=profile();if(!command()||!nearCar())return report('Rejoignez le véhicule pour ouvrir le coffre.',false);let room=p.cargo-C.bagTotal(v.cargo),n=0;for(const k of C.RESOURCE_KEYS){const move=Math.min(room,g.player.carry[k]);v.cargo[k]+=move;g.player.carry[k]-=move;room-=move;n+=move;}return n>0?save(n.toFixed(1)+' ressources chargées dans le coffre.'):report('Sac vide ou coffre plein. Aucun matériau perdu.',false);}
  function unload(){ensure();if(!materialReady())return report('Descendez du véhicule et terminez le rechargement ou l’intervention avant de manipuler le matériel.',false);const v=state.vehicle;if(!command()||!nearCar()||!home(v)||!home(g.player))return report('Revenez avec le break près du centre pour décharger.',false);let n=0;for(const k of C.RESOURCE_KEYS){const move=Math.min(v.cargo[k],Math.max(0,g.storage-g.resources[k]));g.resources[k]+=move;v.cargo[k]-=move;n+=move;}g.depositedResources+=n;state.stats.delivered+=n;
   if(C.bagTotal(v.cargo)<=.000001&&state.active){state.active=null;state.stats.returned++;return save('Expédition rentrée. '+n.toFixed(1)+' ressources livrées.');}return save(n.toFixed(1)+' ressources livrées ; le reliquat reste dans le coffre.');}
  function buyFuel(){ensure();if(!command()||g.phase!=='calm'||!home(g.player)||!operational('expeditionOffice').length)return report('Le troc est disponible au centre, le jour, après construction du bureau.',false);if(state.trade.wave!==g.wave)state.trade={wave:g.wave,remaining:R.tradeStock};const amount=Math.min(R.tradeBatch,state.trade.remaining,g.storage-g.resources.fuel);if(amount<=0||g.resources.scrap<amount*R.tradePrice)return report('Stock du négociant épuisé, réserve pleine ou ferraille insuffisante.',false);g.resources.scrap-=amount*R.tradePrice;g.resources.fuel+=amount;state.trade.remaining-=amount;return save(amount.toFixed(1)+' carburant acheté par troc contre '+(amount*R.tradePrice).toFixed(1)+' ferrailles.');}
  function repair(){ensure();if(!materialReady())return report('Descendez du véhicule et terminez le rechargement ou l’intervention avant de manipuler le matériel.',false);const v=state.vehicle,p=profile();if(!command()||!nearCar()||!home(v)||!operational('expeditionGarage').length||v.health>=p.health||!C.canAfford(g.resources,R.repairCost))return report('Réparation au garage : 15 ferrailles, véhicule vivant au centre.',false);C.spend(g.resources,R.repairCost);v.health=Math.min(p.health,v.health+R.repairHealth);return save('Réparation effectuée, réservoir et coffre inchangés.');}
  function select(id){reconcile();const s=state.sites.find(s=>s.id===id),v=state.vehicle;if(!command()||g.phase!=='calm'||g.phaseTime<R.dayMin||!s?.known||C.bagTotal(s.stock)<=0||!live(v))return report('Destination connue, réserves restantes et véhicule opérationnel requis pendant le jour.',false);
   if(!state.active){if(!home(g.player)||!home(v)||v.fuel<2||!operational('expeditionOffice').length||g.resources.food<R.departureFood)return report('Départ au centre : bureau achevé, 3 rations et au moins 2 carburants dans le réservoir.',false);g.resources.food-=R.departureFood;state.stats.departed++;}
   state.active={id,wave:g.wave};return save('Destination : '+site(id).name+'. Sur place, descendez et maintenez ACTION pour fouiller.');}
  function abandon(confirm=false){ensure();if(!command()||!state.active)return report('Aucune sortie active.',false);if(!confirm)return report('Confirmez la fin de la sortie. Les rations restent dépensées ; le break et son coffre restent sur le terrain.',false);state.active=null;return save('Sortie interrompue. Le véhicule et sa cargaison ne sont pas téléportés.');}
  function work(dt){ensure();const s=state.sites.find(s=>s.id===state.active?.id),d=s&&site(s.id);if(!running()||!s||!live(g.player)||state.vehicle?.driving||g.phase!=='calm'||!Number.isFinite(dt)||dt<=0||(g.fieldcraft?!g.fieldcraft.workAt(g.player,{...d,renderSize:86,fixture:true},R.range):dist(g.player,d)>R.range)||!g.hostileLineClear(g.player,d))return false;
   if(g.selectedBuild||g.rallyPlacement)return false;
   if(!safe(g.player)){g.interactionText='Expédition interrompue : infectés à proximité.';return true;}g.interactionText=s.reported?'Fouiller '+d.name+' — carburant en priorité':'Relever '+d.name+' — '+Math.floor(s.progress)+' / '+d.seconds+' s';if(!g.input.keys.has('KeyE'))return true;dt=Math.min(dt,R.maxStep);
   if(!s.reported){s.progress=Math.min(d.seconds,s.progress+dt);if(s.progress>=d.seconds){s.reported=true;state.stats.reports++;state.intel=Math.min(R.maxIntel,state.intel+R.clueIntel);reconcile();g.notify('Renseignement récupéré. De nouvelles expéditions peuvent être identifiées.');}return true;}
   const key=['fuel',...C.RESOURCE_KEYS.filter(k=>k!=='fuel')].find(k=>s.stock[k]>.000001),room=Math.max(0,g.player.carryCapacity-C.bagTotal(g.player.carry));if(!key){g.interactionText='Lieu épuisé. Revenez au véhicule.';return true;}if(room<=0){g.interactionText='Sac plein : chargez le coffre ou remplissez le réservoir.';return true;}const n=Math.min(room,s.stock[key],R.lootRate*dt);s.stock[key]-=n;g.player.carry[key]+=n;return true;
  }
  function damage(amount){ensure();const v=state.vehicle;if(!live(v)||!Number.isFinite(amount)||amount<=0)return;v.health=Math.max(0,v.health-amount);if(v.health===0){const wasDriving=v.driving;v.driving=false;v.cargo=C.makeBag();v.fuel=0;state.active=null;state.stats.lost++;g.player.radius=normalRadius;speed=0;g.notify('Break détruit : coffre et carburant perdus.','danger');if(wasDriving){g.player.invulnerable=1;g.player.health=Math.max(1,g.player.health-30);}}
  }
  function drive(dt){reconcile();const v=state.vehicle;if(!v?.driving)return false;if(!running()||!Number.isFinite(dt)||dt<=0)return true;dt=Math.min(dt,R.maxStep);const keys=g.input.keys,up=keys.has('KeyW')||keys.has('KeyZ')||keys.has('ArrowUp'),down=keys.has('KeyS')||keys.has('ArrowDown'),left=keys.has('KeyA')||keys.has('KeyQ')||keys.has('ArrowLeft'),right=keys.has('KeyD')||keys.has('ArrowRight');let dx=+right-+left,dy=+down-+up,n=Math.hypot(dx,dy);
   g.player.shootCooldown=Math.max(0,g.player.shootCooldown-dt);g.player.invulnerable=Math.max(0,g.player.invulnerable-dt);g.player.reload=0;g.player.vx=g.player.vy=0;
   const vp=profile(),fuelRate=vp.fuel>0?R.fuelPerUnit*(vp.fuel/.004):0;if(!n||(fuelRate>0&&v.fuel<=.000001)){speed=0;g.interactionText=fuelRate>0&&v.fuel<=.000001?'Réservoir vide. Descendez et cherchez du carburant.':'Au guidon/volant — F pour descendre.';return true;}dx/=n;dy/=n;const baseRegional=C.WorldEvolution?.RULES?.vehicles?.break?.speed||18,localTop=R.speed*(vp.speed/baseRegional);speed=Math.min(localTop,speed+R.acceleration*dt);const angle=Math.atan2(dy,dx);if(v.metric174===1&&!sweepVehicle175(vehicleBody175(v.x,v.y,angle))){speed=0;g.interactionText='Manœuvre bloquée : dégagez les flancs du véhicule.';return true;}v.angle=angle;const road=g.infrastructure?.speed(v.x,v.y,vp.w>6?'truck':'car')||1,boost=road*(g.seasons219?.ground(road>1)??1),total=fuelRate>0?Math.min(speed*dt*boost,(g.travel131?.fuelDistance(v.fuel,fuelRate*C.Frontier.RULES.metreUnits,v.id)??v.fuel/(fuelRate*C.Frontier.RULES.metreUnits))*C.Frontier.RULES.metreUnits):speed*dt*boost,steps=Math.max(1,Math.ceil(total/4));let travelled=0;
   for(let i=0;i<steps;i++){const old={x:v.x,y:v.y},move=total/steps;if(v.metric174===1){const to=vehicleBody175(v.x+dx*move,v.y+dy*move);if(sweepVehicle175(to)){v.x=to.x;v.y=to.y;}else break;}else{if(carClear(v.x+dx*move,v.y))v.x+=dx*move;if(carClear(v.x,v.y+dy*move))v.y+=dy*move;}travelled+=dist(old,v);}const metres=travelled/C.Frontier.RULES.metreUnits,fuel=g.travel131?.fuelCost(metres,fuelRate*C.Frontier.RULES.metreUnits,v.id)??travelled*fuelRate;v.fuel=Math.max(0,v.fuel-fuel);g.travel131?.consumeDistance(metres,v.id);state.stats.distance+=travelled;state.stats.fuelUsed+=fuel;g.player.x=v.x;g.player.y=v.y;g.player.facing=v.angle;g.player.vx=dx*speed;g.player.vy=dy*speed;g.interactionText=(vp.tank?'Carburant '+v.fuel.toFixed(1)+' / '+vp.tank:'Propulsion humaine')+' · F pour descendre';return true;
  }
  function tick(dt){reconcile();if(!running()||!Number.isFinite(dt)||dt<=0)return;if(g.phase==='calm'){for(const s of state.sites)if(!s.known&&dist(g.player,site(s.id))<115&&g.hostileLineClear(g.player,site(s.id))){s.known=true;g.notify('Nouvelle expédition repérée : '+site(s.id).name);}}
   if(phase==='calm'&&g.phase!=='calm'&&state.active)g.notify('Crépuscule : fouilles suspendues. Rentrez avec le carburant restant.','danger');phase=g.phase;
   const v=state.vehicle;if(live(v)&&!v.driving&&!v.regionAway){const attackers=g.zombies.filter(z=>live(z)&&dist(z,v)<45+(v.metric174===1?vehicleRadius():0)&&g.hostileLineClear(z,v)).length;if(attackers)damage(Math.min(4,attackers)*3*Math.min(dt,.25));}
   if(v?.driving&&g.player.dead){v.driving=false;g.player.radius=normalRadius;speed=0;}
  }
  function overview(){reconcile();const v=state.vehicle;return{sites:state.sites.filter(s=>s.known).map(s=>({...s,...site(s.id),distance:dist(g.player,site(s.id)),minimumFuel:(()=>{const units=dist(v||g.player,site(s.id))+dist(site(s.id),g.core()),ratio=profile().fuel/(C.WorldEvolution?.RULES.vehicles.break.fuel??C.Frontier.RULES.fuelPerMetre),rate=R.fuelPerUnit*ratio;return g.travel131?.fuelCost(units/C.Frontier.RULES.metreUnits,rate*C.Frontier.RULES.metreUnits,v?.id??null)??units*rate;})()})),intel:state.intel,analyst:state.analyst?{...state.analyst}:null,vehicle:v?{...v,cargo:{...v.cargo}}:null,active:state.active?{...state.active}:null,tradeRemaining:state.trade.wave===g.wave?state.trade.remaining:R.tradeStock,stats:{...state.stats},notice,nearCar:nearCar(),atHome:home(g.player),day:g.phase==='calm'};}
  function metricScaleStatus174(){
   ensure();const v=state.vehicle;
   if(!command()||!materialReady()||v?.driving||v?.regionAway||!home(g.player))return {ok:false,reason:'Rejoignez à pied le dépôt de D-17, sans action en cours.'};
   if(!live(v))return {ok:false,reason:'Un véhicule vivant est requis ; aucun véhicule offert.'};
   if(v.metric174===1)return {ok:false,reason:'Ce véhicule utilise déjà son gabarit métrique.'};
   const rr=vehicleRadius(profile(),true);
   if(homeDistance(v)>R.homeRange+rr)return {ok:false,reason:'Ramenez le véhicule dans une aire libre proche du dépôt.'};
   if(!carClear(v.x,v.y,profile(),true))return {ok:false,reason:'Le gabarit réel recouvrirait un obstacle. Déplacez le véhicule vers une aire plus grande.'};
   if([g.player,...g.units,...g.zombies].some(a=>live(a)&&!a.regionAbsent&&dist(a,v)<rr+(a.radius||0)))return {ok:false,reason:'Un personnage occupe le futur gabarit. Libérez cette aire avant activation.'};
   return {ok:true,metres:{length:profile().w,width:profile().h},localRadius:rr};
  }
  function activateMetricScale174(){
   const ready=metricScaleStatus174();if(!ready.ok)return report(ready.reason,false);
   const data=g.serialize(),v=data.expeditions.vehicle,rr=ready.localRadius;let occupied=false;
   const visit=(x,inLocal=false,depth=0)=>{if(!x||typeof x!=='object'||depth>18)return;const local=x.domain==='region'?false:x.domain==='local'||inLocal;
    if(local&&Number.isFinite(x.x)&&Number.isFinite(x.y)&&(x.z??0)===0&&x.location!=='belt'&&Math.hypot(x.x-v.x,x.y-v.y)<rr+C.MetricRules174.localVehicleClearance)occupied=true;
    for(const child of Object.values(x))if(child&&typeof child==='object')visit(child,local,depth+1);
   };visit(data);
   if(occupied)return report('Un équipement, corps ou camp sauvegardé occupe la nouvelle emprise.',false);
   data.expeditions.vehicle.metric174=1;
   try{if(g.restoreSave(data)!==true)return report('La restauration a refusé le nouveau gabarit.',false);}catch(error){return report(error.message,false);}
   return save('Gabarit métrique activé : dessin, collision et retours utilisent les mêmes dimensions. Position, carburant et coffre conservés.');
  }
  const api={sites,exitPoints175,vehicleBody175,bodyClear175,sweepVehicle175,overlapsVehicle175,metricScaleStatus174,activateMetricScale174,vehicleRadius174:()=>vehicleRadius(),overview,snapshot:()=>{reconcile();return E.normalize(state);},isAssigned,updateAssignedUnit,assign,recall,buildCar,berth,stow,release,board,refuel,transfer,unload,buyFuel,repair,select,abandon,work,drive,damage,carClear,entity:()=>{ensure();return live(state.vehicle)&&!state.vehicle.regionAway?{...state.vehicle,radius:vehicleRadius()}:null;},driving:()=>{ensure();return Boolean(state.vehicle?.driving);},car:()=>{ensure();return state.vehicle;}};g.expeditions=Object.freeze(api);
  wrap('serialize',(old,...a)=>({...old(...a),expeditions:api.snapshot()}));
  wrap('restoreSave',(old,input)=>{const data=root.DeadwallSave.validate(input),before=g.world;pending=data.expeditions;try{return old(data);}finally{if(g.world!==before){ensure();reconcile();if(state.vehicle?.driving){g.player.radius=vehicleRadius();g.player.x=state.vehicle.x;g.player.y=state.vehicle.y;}}pending=null;}});
  wrap('startNew',(old,...a)=>{pending=null;const r=old(...a);ensure();reconcile();return r;});
  wrap('update',(old,dt)=>{reconcile();const r=old(dt);tick(dt);return r;});
  wrap('updatePlayer',(old,dt)=>{if(drive(dt))return;return old(dt);});
  wrap('updateInteraction',(old,dt)=>{if(work(dt))return;return old(dt);});
  for(const n of ['shootPlayer','startReload','melee','placeOne'])wrap(n,(old,...a)=>{if(api.driving())return false;return old(...a);});
  wrap('damagePlayer',(old,amount)=>{if(api.driving()){damage(amount);return;}return old(amount);});
  wrap('drawPlayer',(old,...a)=>{if(!api.driving())return old(...a);});
  wrap('setGateMode',(old,mode,b=g.selectedBuilding)=>{const v=api.entity();if(v&&b&&mode!=='open'&&overlapsVehicle175({x:b.left,y:b.top,w:b.right-b.left,h:b.bottom-b.top},v))return false;return old(mode,b);});
  wrap('completeBuilding',(old,b)=>{const v=api.entity();if(v&&b?.def.wall&&overlapsVehicle175({x:b.left,y:b.top,w:b.right-b.left,h:b.bottom-b.top},v)){const p=Math.min(b.progress,.999);b.health=Math.max(.001,b.health-(b.progress-p)*b.maxHealth*.88);b.progress=p;b.completionBlocked=true;return false;}return old(b);});
  wrap('handlePressed',(old,...a)=>{if(g.input.pressed.has('KeyF'))board();return old(...a);});
  wrap('renderMinimap',(old,...a)=>{const r=old(...a),v=state.vehicle;if(v&&!v.regionAway){const c=g.mctx;c.fillStyle=live(v)?'#dec781':'#736f65';c.fillRect(v.x*g.minimap.width/(g.local||C.LOCAL_MAP217).size-3,v.y*g.minimap.height/(g.local||C.LOCAL_MAP217).size-2,6,4);}return r;});
  return g.expeditions;
 }
 const api={install};root.DeadwallExpeditions=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
