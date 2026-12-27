/* Regional travel. The historical defending city keeps updating while its commander is elsewhere. */
(function(root){'use strict';
/* Monde sans bord T1 : lecture par les accesseurs du monde ; repli identique pour un monde sans accesseur. */
const siteOf217=(w,id)=>w.site?w.site(id):w.pois.find(p=>p.id===id);
/* Monde sans bord O4 : index par identifiant lu par l'accesseur du monde (dernier doublon, comme une Map) ; repli identique. */
const siteIndex217=w=>w.siteIndex?w.siteIndex():new Map(w.pois.map(p=>[p.id,p]));
const outside217=(w,x,y,pad)=>w.outside?w.outside(x,y,pad):x<pad||y<pad||x>w.size-pad||y>w.size-pad;
const outsideOpen217=(w,x,y,pad)=>w.outsideOpen?w.outsideOpen(x,y,pad):x<=pad||y<=pad||x>=w.size-pad||y>=w.size-pad;
const C=root.DeadwallCore,G=root.DeadwallFrontierGeometry,W=root.DeadwallFrontierWorld,R=W.RULES,Survey=root.DeadwallFrontierSurvey||(typeof require==='function'?require('./frontier-survey.js'):null),T=C.FrontierTacticsRules,P=root.DeadwallAtlasProjection||(typeof require==='function'?require('./atlas-projection.js'):null);
function install(g){if(g.frontier)return g.frontier;let state=C.Frontier.initial(),home=g.world,region=null,regionDetailVersion=null,regionEcologyVersion=null,regionHydrologyVersion=null,regionLandscape189=null,pending=null,near=[],enemies=new Map(),bullets=[],action=null,message='',scale=26,oldCollapse=false,locked=null,focus=null,candidates=[],sound={kind:'Silence',radius:0,time:0},pulse=0,takenCount=0;
const wrap=(n,fn)=>{const f=g[n].bind(g);g[n]=(...a)=>fn(f,...a);};const can=()=>g.state==='playing'&&!g.gameOver&&!g.player.dead&&(!g.paused||g.activeOverlay===g.ui.commandModal);const car=()=>g.expeditions.car();
const Wildlife189=root.DeadwallWildlife189||(typeof require==='function'?require('./wildlife189.js'):null);
const Population165=root.DeadwallBiomePopulation165||(typeof require==='function'?require('./biome-population165.js'):null),animals165=new Map();let animalState165=null,animalRecords165=0,contactState165=null,contactIds165=new Set();
/* T5.4 : faune des cantons d'une campagne sans bord (module `openlife217` actif) — descripteurs de DeadwallOpenLife217, fiches
 * tenues par le module (seuls les animaux abattus sont sauvegardés). Ailleurs : Population165, Wildlife189 et `state.wildlife165`,
 * comme avant ; le module n'est jamais lu hors de la génération 12. */
const life217=()=>state.generation===12&&g.openLife217?.active?.()===true;
const fauna165=()=>state.hydrologyVersion===1||life217();
const pop165=()=>life217()?root.DeadwallOpenLife217:Population165;
const wl165=()=>life217()?g.openLife217.records():state.wildlife165;
const natural217=id=>id.startsWith('A189_')?Wildlife189:id[0]==='K'&&root.DeadwallOpenLife217?.owns(id)?root.DeadwallOpenLife217:null;
/* T5.5 : contacts naturels des cantons (module `openlife218` actif, avec `openlife217`) — errants `K…:errant:n` décrits et tenus par
 * le module (blessures, morts et poursuites dans sa sauvegarde creuse, jamais dans le registre G12). Ailleurs : `state`, comme avant. */
const life218=()=>life217()&&g.openLife218?.active?.()===true;
const ledger218=id=>id[0]==='K'&&g.openLife218?.ownsContact?.(id)?g.openLife218.ledger():state;
/* O9 : une cité de terrain neuve (option « Sans bord — expérimental ») commence avec le registre régional G12 au centre de son
 * cadre ; toute autre partie garde le registre historique. */
const fresh217=()=>{const O=root.DeadwallOpenWorld217,M=root.DeadwallWorldSave217;if(!g.world?.terrain217||!O?.available?.())return C.Frontier.initial();const h=O.home(g.world.seed);return M.initial(h);};
/* O9 : registre des cantons vus d'une campagne sans bord — canton du commandant, de sa voiture et de chaque lieu repéré (la
 * sauvegarde G12 exige qu'un lieu repéré et la position en sortie appartiennent à un canton vu). Sans effet ailleurs. */
let cantonsOf217=null,cantonSet217=null;
function cantons217(){if(state.generation!==12||!Array.isArray(state.cantons))return;const K=root.DeadwallWorldCantons217;if(!K)return;if(cantonsOf217!==state.cantons){cantonsOf217=state.cantons;cantonSet217=new Set(state.cantons);}
 const add=id=>{if(!cantonSet217.has(id)&&state.cantons.length<C.WorldSave217Rules.maxSeenCantons){cantonSet217.add(id);state.cantons.push(id);}},at=(x,y)=>{if(Number.isFinite(x)&&Number.isFinite(y)){const c=K.at(x,y);add(K.id(c.cx,c.cy));}};
 if(state.active)at(state.x,state.y);if(state.car)at(state.car.x,state.car.y);for(const id of state.seen){const e=K.parseEntity(id);if(e)add(e.canton);}}
function ensure(){if(home!==g.world){const next=pending?C.Frontier.normalize(pending):fresh217();
// Geometry and its bounded read caches are independent of loot, actors and damage.
// Keep this same game's model across a compatible restore; destruction is read live.
// D-O4 : en génération 12, un monde lié à d'autres révisions (cantons vus gardés, src/openworld217.js) n'est pas réutilisé.
if(!pending||region?.seed!==g.world.seed||region?.generation!==next.generation||regionDetailVersion!==next.detailVersion||regionEcologyVersion!==next.ecologyVersion||regionHydrologyVersion!==next.hydrologyVersion||regionLandscape189!==(next.landscape189||'classic')||next.generation===12&&(region?.binding217??null)!==(root.DeadwallOpenWorld217?.bindingKey?.(g.world.seed)??null))region=null;
home=g.world;state=next;takenCount=Object.keys(state.taken).length;pending=null;near=[];enemies.clear();bullets=[];action=null;locked=null;focus=null;candidates=[];sound={kind:'Silence',radius:0,time:0};pulse=0;}const v=car();if(state.car&&(!v||v.id!==state.car.id))state.car=null;if(v)v.regionAway=!!state.car;g.player.regionAbsent=state.active;return state;}
// Frequent pose readers do not need geometry or a validated copy of the expedition history.
function position(){ensure();return{active:state.active,generation:state.generation,detailVersion:state.detailVersion,ecologyVersion:state.ecologyVersion,hydrologyVersion:state.hydrologyVersion,...(state.landscape189?{landscape189:state.landscape189}:{}),x:state.x,y:state.y,z:state.z,inside:state.inside,a:state.a,car:state.car?{...state.car}:null};}
const world=()=>{ensure();if(!region){
 regionDetailVersion=state.detailVersion;regionEcologyVersion=state.ecologyVersion;regionHydrologyVersion=state.hydrologyVersion;regionLandscape189=state.landscape189||'classic';
 region=W.create(g.world.seed,state.generation,{detailVersion:state.detailVersion,ecologyVersion:state.ecologyVersion,hydrologyVersion:state.hydrologyVersion,...(state.landscape189?{landscape189:state.landscape189}:{}),steady:true,structureDestroyed:id=>!!g.worldEvolution?.structureDestroyed(id),resourceTaken:id=>state.taken[id]||0,contextCompleted160:key=>g.contextOperations160?.isComplete(key)===true});
 // Annex foundations already occupy physical space. Give all regional readers
 // the same live obstacles, without changing generated plans or saved records.
 const animalClear=region.wildlifeWaterClear,animalLine=region.wildlifeWaterLine;
 region.wildlifeWaterClear=(x,y,r)=>animalClear(x,y,r)&&!g.husbandry191?.solid(x,y,r)&&!g.worldEvolution?.districtBlocked(x,y,r,null,null);
 region.wildlifeWaterLine=(a,b,r)=>animalLine(a,b,r)&&g.husbandry191?.lineClear(a,b,r)!==false&&g.worldEvolution?.districtLineClear(a,b,r)!==false;
 const blocked=region.blocked,optical=region.opticalBlocked||blocked,line=region.line,movement=region.movementLine||line,vehicle=region.vehicleClear;
 region.blocked=(x,y,r=.32,z=0,inside=null,ignore=null)=>blocked(x,y,r,z,inside,ignore)||z===0&&(!!g.husbandry191?.solid(x,y,r)||!!g.worldEvolution?.districtBlocked(x,y,r,null,ignore));
 region.opticalBlocked=(x,y,r=.32,z=0,inside=null,ignore=null)=>optical(x,y,r,z,inside,ignore)||z===0&&!!g.worldEvolution?.districtBlocked(x,y,r,null,ignore);
 region.line=(a,b,z=0,inside=null,ignore=null,r=.05)=>line(a,b,z,inside,ignore,r)&&(z!==0||g.worldEvolution?.districtLineClear(a,b,r,ignore)!==false);
 region.movementLine=(a,b,z=0,inside=null,ignore=null,r=.05)=>movement(a,b,z,inside,ignore,r)&&(z!==0||(g.husbandry191?.lineClear(a,b,r)!==false&&g.worldEvolution?.districtLineClear(a,b,r,ignore)!==false));
 region.vehicleClear=(x,y,a,w=4.8,h=2.03)=>vehicle(x,y,a,w,h)&&!g.husbandry191?.vehicleBlocked(x,y,a,w,h)&&!g.worldEvolution?.districtBlocked(x,y,0,{a,w,h});
}return region;};
const tell=t=>{message=t;g.notify(t);return false;};
// Local driving reserves the full profile radius (see expeditions.carClear).
// Its centre must be able to reach the seam before the boundary rejects it.
const exitInset=base=>g.expeditions.driving()?Math.max(base,g.player.radius/.9+8):base;
function exitClear(p,side,driving){
 // Sweep the same friendly footprint as local movement, including automatic gates.
 const inset=driving?Math.max(26,p.radius/.9+4):p.radius+4,edge=side==='east'||side==='south'?(g.local||C.LOCAL_MAP217).size-inset:inset;
 const target={x:side==='east'||side==='west'?edge:p.x,y:side==='north'||side==='south'?edge:p.y};
 const clear=(x,y)=>driving?g.expeditions.carClear(x,y):g.friendlyPositionClear(p,x,y);
 const steps=Math.max(1,Math.ceil(Math.hypot(target.x-p.x,target.y-p.y)/4));
 for(let i=0;i<=steps;i++)if(!clear(p.x+(target.x-p.x)*i/steps,p.y+(target.y-p.y)*i/steps))return false;
 return true;
}
const materialReady=()=>g.player.reload<=0&&!g.selectedBuild&&!g.fieldSupplies?.busy()&&!g.essentials?.busy()&&!g.expansions?.busy();
function syncUI(){document.body.classList.toggle('region-active',state.active&&g.state==='playing');g.frontierUI?.refresh(true);}
function enter(){if(g.vertical175?.network?.carrying())return tell('Posez votre équipement de citadelle avant de quitter D-17.');if(g.fieldSupplies?.busy()||g.essentials?.busy())return false;ensure();if(!can()||state.active)return false;const p=g.player,inset=exitInset(56),side=p.x>(g.local||C.LOCAL_MAP217).size-inset?'east':p.x<inset?'west':p.y>(g.local||C.LOCAL_MAP217).size-inset?'south':p.y<inset?'north':null;if(!side)return tell('Rejoignez un bord de D-17.');if(state.generation<4&&(side==='east'||side==='west'?Math.abs(p.y-(g.local||C.LOCAL_MAP217).size/2):Math.abs(p.x-(g.local||C.LOCAL_MAP217).size/2))>66)return tell('La jonction routière est au milieu de ce côté de D-17.');
const driving=g.expeditions.driving(),v=car();if(state.car&&driving)return false;if(!exitClear(p,side,driving))return tell('Le passage hors de D-17 est obstrué. Rejoignez un accès dégagé.');world();g.departure130?.beforeExit(side);if(g.fieldcraft?.context().mounted)g.fieldcraft.control();state.active=true;state.z=0;state.inside=null;state.anchor={x:p.x,y:p.y};Object.assign(state,P.exitPosition(p,side,g));
if(driving&&v){v.driving=false;state.car={id:v.id,x:state.x,y:state.y,a:v.angle,driving:true};v.regionAway=true;p.radius=13;}g.fieldcraft?.cancel();g.cancelPlacement();oldCollapse=g.buildCollapsed;g.setBuildCollapsed(true);g.releaseInputs();p.regionAbsent=true;near=world().nearPOI(state.x,state.y,130);message='Région : ressources finies, rues et intérieurs. D-17 continue de vivre.';syncUI();g.save(false);return true;}
function gate(){
  if(state.generation<4)return P.entryTarget(state,g);
  if(state.z!==0)return null;
  const r=C.AtlasRules,h=P.home(g);
  for(const side of ['east','west','north','south']){
    const ew=side==='east'||side==='west',cross=ew?state.y:state.x,normal=ew?state.x:state.y,max=side==='east'||side==='south',edge=ew?(max?h.maxX:h.minX):(max?h.maxY:h.minY);
    if(cross<(ew?h.minY:h.minX)||cross>(ew?h.maxY:h.maxX)||!(normal>(max?edge-4:edge-1)&&normal<(max?edge+1:edge+4)))continue;
    // O5/O9 : côté de la carte de la cité de la campagne (4 096 unités à 128 m, 6 144 à 192 m).
    const units=(g.local||C.LOCAL_MAP217).size,lateral=Math.max(r.entryInset,Math.min(units-r.entryInset,(cross-(ew?h.minY:h.minX))*r.unitsPerMetre));
    return {side,x:ew?(max?units-r.entryInset:r.entryInset):lateral,y:ew?lateral:(max?units-r.entryInset:r.entryInset)};
  }
  return null;
}
function leave(){if(g.husbandry191?.carryingProducts?.())return tell('Posez ou livrez le colis de produits avant de rejoindre D-17.');if(g.fieldSupplies?.busy()||g.essentials?.busy())return false;ensure();if(!state.active||!can())return false;const target=gate();if(!target)return tell('Rejoignez le bord de D-17.');const p=g.player,v=car(),driving=state.car?.driving,probe={radius:driving?(g.expeditions.vehicleRadius174?.()??Math.max(13,Number((Math.max((g.worldEvolution?.vehicleProfile()||{w:4.6,h:1.85}).w,(g.worldEvolution?.vehicleProfile()||{w:4.6,h:1.85}).h)*(22/4.6)).toFixed(6)))):13};let arrival=target;
// O9 : sur une cité de terrain, l'arrivée doit être atteinte depuis le centre (jamais une corniche derrière la falaise d'un côté fermé).
const arrivalClear=(x,y)=>(!g.world.terrain217||g.world.reach217(x,y))&&(driving&&v?.metric174===1?g.expeditions.carClear(x,y,g.worldEvolution?.vehicleProfile(),true,state.car.a):g.friendlyPositionClear(probe,x,y));
if(!arrivalClear(arrival.x,arrival.y)&&state.generation>=4){const ew=target.side==='east'||target.side==='west';for(let d=24;d<=480&&arrival===target;d+=24)for(const sign of [-1,1]){const lateral=Math.max(probe.radius+8,Math.min((g.local||C.LOCAL_MAP217).size-probe.radius-8,(ew?target.y:target.x)+d*sign)),candidate={...target,[ew?'y':'x']:lateral};if(arrivalClear(candidate.x,candidate.y)){arrival=candidate;break;}}}
// O9 : une voiture métrique (gabarit réel, plus long que la marge de 60 unités du bord) se pose un peu plus loin dans la cité,
// sur la même porte ; jusqu'ici, sa porte n'était jamais libre et le retour au volant échouait.
if(!arrivalClear(arrival.x,arrival.y)&&driving&&v?.metric174===1){const ew=target.side==='east'||target.side==='west',sign=target.side==='east'||target.side==='south'?-1:1;for(let n=24;n<=192&&!arrivalClear(arrival.x,arrival.y);n+=24)for(let d=0;d<=480;d+=24){let found=false;for(const s2 of d?[-1,1]:[1]){const lateral=Math.max(probe.radius+8,Math.min((g.local||C.LOCAL_MAP217).size-probe.radius-8,(ew?target.y:target.x)+d*s2)),candidate={...target,[ew?'x':'y']:(ew?target.x:target.y)+sign*n,[ew?'y':'x']:lateral};if(arrivalClear(candidate.x,candidate.y)){arrival=candidate;found=true;break;}}if(found)break;}}
if(!arrivalClear(arrival.x,arrival.y))return tell(g.world.terrain217&&!g.world.reach217(arrival.x,arrival.y)?'Ce bord de D-17 est fermé par le relief. Rejoignez un passage ouvert de la cité.':'Le passage dans D-17 est obstrué. Dégagez cet accès ou utilisez une autre route.');
p.x=arrival.x;p.y=arrival.y;p.regionAbsent=false;p.radius=probe.radius;if(driving&&v){v.x=p.x;v.y=p.y;v.angle=state.car.a;v.driving=true;v.regionAway=false;state.car=null;}syncTracks();state.active=false;state.anchor=null;state.z=0;state.inside=null;near=[];enemies.clear();bullets=[];g.releaseInputs();g.camera.x=p.x;g.camera.y=p.y;g.setBuildCollapsed(oldCollapse);syncUI();g.save(false);return true;}
function vehiclePresent(){return state.z===0&&state.car&&car()?.health>0&&Math.hypot(state.x-state.car.x,state.y-state.car.y)<4.4&&world().movementLine(state,state.car,0,state.inside,null,.05);}
function disembark(){
 const vp=g.worldEvolution?.vehicleProfile()||{w:4.6,h:1.85},clearance=Math.max(1.55,vp.h/2+R.footRadius+.01);
 for(let i=0;i<20;i++){
  const a=state.car.a+Math.PI/2+(i%2)*Math.PI,r=clearance+Math.floor(i/2)*.25,x=state.car.x+Math.cos(a)*r,y=state.car.y+Math.sin(a)*r;
  if(!world().blocked(x,y,R.footRadius)&&world().movementLine(state.car,{x,y},0,null,null,R.footRadius)){
   state.car.driving=false;state.x=x;state.y=y;return true;
  }
 }
 return false;
}
function board(){if(g.husbandry191?.carryingProducts?.())return tell('Posez le colis de produits avant de prendre le volant.');if(g.unitRemains218?.region?.carrying())return tell('Chargez ou posez le corps avant de prendre le volant.');if(g.fieldSupplies?.busy()||g.essentials?.busy())return false;ensure();if(!can()||!state.active||state.z!==0||!vehiclePresent())return false;if(state.car.driving){if(!disembark())return tell('Portières obstruées. Déplacez le véhicule.');g.save(false);return true;}if(!materialReady())return tell('Terminez le rechargement ou l’intervention avant de prendre le volant.');if(g.roads219?.hitched?.())return tell('Le véhicule est attelé : la dépanneuse le ramène à D-17.');state.car.driving=true;state.x=state.car.x;state.y=state.car.y;state.a=state.car.a;g.save(false);return true;}
function transfer(){if(!materialReady())return false;ensure();if(!can()||!state.active||state.car?.driving||!vehiclePresent())return false;const v=car(),vp=g.worldEvolution?.vehicleProfile()||{cargo:80};let room=vp.cargo-C.bagTotal(v.cargo),n=0;for(const k of C.RESOURCE_KEYS){const amount=Math.max(0,Math.min(room,g.player.carry[k]));g.player.carry[k]-=amount;v.cargo[k]+=amount;room-=amount;n+=amount;}if(n)g.save(false);message=n?n.toFixed(1)+' ressources chargées au coffre.':'Sac vide ou coffre plein.';return n>0;}
function refuel(){if(!materialReady())return false;ensure();if(!can()||!state.active||state.car?.driving||!vehiclePresent())return false;const v=car(),vp=g.worldEvolution?.vehicleProfile()||{tank:24};if(vp.tank<=0)return false;let missing=vp.tank-v.fuel,n=Math.min(missing,g.player.carry.fuel);v.fuel+=n;g.player.carry.fuel-=n;missing-=n;const extra=Math.min(missing,v.cargo.fuel);v.fuel+=extra;v.cargo.fuel-=extra;if(n+extra)g.save(false);message=n+extra?'Réservoir rempli avec le carburant transporté.':'Aucun carburant porté ou réservoir plein.';return n+extra>0;}
function stairsStatus(delta){
 ensure();if(g.husbandry191?.carryingProducts?.())return {ok:false,code:'cargo',reason:'Posez le colis de produits avant de changer de niveau.'};
 if(!can()||!state.active||![-1,1].includes(delta))return {ok:false,code:'unavailable',reason:'Les escaliers se rejoignent pendant une sortie régionale.'};
 if(g.fieldSupplies?.busy()||g.essentials?.busy())return {ok:false,code:'busy',reason:'Terminez l’intervention avant de changer de niveau.'};
 if(state.car?.driving)return {ok:false,code:'driving',reason:'Descendez du véhicule avant de rejoindre l’escalier.'};
 const w=world(),p=siteOf217(w,state.inside);
 if(!p||g.worldEvolution?.structureDestroyed(p.id))return {ok:false,code:'no-stairs',reason:'Rejoignez un bâtiment encore accessible avec un escalier.'};
 const q=G.local(p,state.x,state.y),pad=w.plan(p,state.z).stairs[0],level=state.z+delta;
 if(!pad||!p.levels.includes(level))return {ok:false,code:'no-level',reason:'Aucun niveau accessible dans cette direction.'};
 const approach=G.global(p,pad.x+pad.w/2,pad.y+pad.h/2);
 const distance=Math.hypot(q.x-pad.x-pad.w/2,q.y-pad.y-pad.h/2),target={approach,distance,level};
 if(distance>1.8)return {ok:false,code:'approach-required',reason:'Rejoignez l’escalier pour changer de niveau.',...target};
 if(!w.movementLine(state,approach,state.z,p.id,null,R.footRadius))return {ok:false,code:'access-blocked',reason:'Rejoignez l’escalier par un accès dégagé.',...target};
 // Floor layouts and player-built obstacles can differ at the same coordinates.
 // Refuse an obstructed landing before changing the persistent floor context.
 if(w.blocked(state.x,state.y,R.footRadius,level,p.id))return {ok:false,code:'landing-blocked',reason:'Le palier est obstrué à cet endroit. Rapprochez-vous du centre de l’escalier.',...target};
 return {ok:true,code:'ready',reason:'Escalier accessible.',...target};
}
function stairs(delta){
 const status=stairsStatus(delta);
 if(!status.ok)return status.code==='unavailable'?false:tell(status.reason);
 syncTracks();state.z=status.level;enemies.clear();bullets=[];action=null;focus=null;candidates=[];locked=null;
 g.save(false);return true;
}
function hitsBase(x,y){return state.generation<4&&P.homeBarrier(x,y,g);}
const vehicleClear=(x,y,a,vp)=>world().vehicleClear(x,y,a,vp.w,vp.h);
function overlapsCar(x,y){const vp=g.worldEvolution?.vehicleProfile()||{w:4.6,h:1.85},q=G.local({...state.car,w:vp.w,h:vp.h},x,y);return G.circleRect(q.x,q.y,R.footRadius,{x:0,y:0,w:vp.w,h:vp.h});}
function move(dx,dy){
 const w=world(),n=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.16)),driving=state.car?.driving;
 const clear=(x,y)=>{
  if(hitsBase(x,y))return false;
  // An older save can retain the driver inside a destroyed vehicle. Let them
  // clear that overlap once; the wreck remains solid when approached outside.
  if(!driving&&state.z===0&&state.car&&(car()?.health>0||!overlapsCar(state.x,state.y))&&overlapsCar(x,y))return false;
  const vp=g.worldEvolution?.vehicleProfile()||{w:4.8,h:2.03};return driving?vehicleClear(x,y,state.a,vp):!w.blocked(x,y,R.footRadius,state.z,state.inside);
 };
 for(let i=0;i<n;i++){const x=state.x+dx/n,y=state.y+dy/n;if(clear(x,state.y))state.x=x;if(clear(state.x,y))state.y=y;}
 if(driving){state.car.x=state.x;state.car.y=state.y;state.car.a=state.a;}
 cantons217();
}
function annotate(id,note){if(!can()||!state.seen.includes(id)||!['todo','visited','cleared','danger'].includes(note))return false;state.notes[id]=note;g.save(false);return true;}
function pin(id){if(!can()||id!==null&&!state.seen.includes(id))return false;state.pin=id;g.save(false);return true;}
/* O10 : monde sans bord — itinéraire du guidage gardé pour un même départ et un même repère (une lecture de l'atlas ou de la
   minicarte à l'arrêt ne relance pas la recherche), puis, au-delà de l'itinéraire borné du monde, GPS par le graphe macro des
   coutures (openworld217-atlas.js, préparé par tranches). Région finie : appel inchangé. */
let guide217=null;
function route217(Route,w,origin,target){if(!w.unbounded)return Route.route(w,origin,target);const key=[w.seed,state.pin,target.id,origin.x,origin.y].join(':');if(guide217?.world===w&&guide217.key===key)return guide217.value;const value=Route.route(w,origin,target)||root.DeadwallOpenWorld217Atlas?.guide?.(w,origin,target)||null;guide217=value?.macro==='preparing'?null:{world:w,key,value};return value;}
function guidance(){ensure();const tour=g.fieldAtlas?.guidance();let result=tour;if(!result){if(!state.pin)return null;const target=siteOf217(world(),state.pin);if(!target)return null;const origin=state.active?state:P.toRegion(g.player.x,g.player.y,g),Route=root.DeadwallFrontierRouting||(typeof require==='function'?require('./frontier-routing.js'):null),r=route217(Route,world(),origin,target);if(!r)return null;const rate=g.worldEvolution?.vehicleProfile()?.fuel??R.fuelPerMetre;result={...r,name:target.name+(r.note?' · '+r.note:''),id:target.id,fuel:g.travel131?.fuelCost(r.metres,rate,car()?.id??null)??r.metres*rate};}return{...result,status:state.active&&state.z!==0?'level-required':'guiding',level:state.active?state.z:0,...(state.active&&state.z!==0?{path:[]}:{}),target:result.target||result.path?.at(-1)||null};}
function sight(a,b,ignore=null){return world().line(a,b,state.z,state.inside,ignore,.015);}
// Place existing contacts in free cells. Ground-floor sentries begin by the facade;
// upstairs contacts keep their original floor and recorded IDs across old saves.
function spawnPoint(w,p,index,z,firstGround){
 const candidates=[];
 if(z===0&&index===firstGround){
  for(let row=0;row<4;row++)for(const t of [.5,.25,.75,.12,.88]){
   candidates.push(G.global(p,p.w*t,p.h+1.2+row*1.1));
   candidates.push(G.global(p,p.w*t,-1.2-row*1.1));
  }
 }
 candidates.push(G.global(p,p.w/2,p.h/2+Math.min(index,2)*.9));
 for(let k=0;k<64;k++)candidates.push(G.global(p,.65+(p.w-1.3)*(G.hash(p.id,index,k,'x')%10001)/10000,.65+(p.h-1.3)*(G.hash(p.id,index,k,'y')%10001)/10000));
 return candidates.find(q=>!w.blocked(q.x,q.y,T.enemyRadius,z,z?p.id:null)&&!([...enemies.values()].some(e=>e.z===z&&Math.hypot(e.x-q.x,e.y-q.y)<T.enemyRadius*2)));
}
function animalRecord165(e){return{x:e.x,y:e.y,a:e.a,hp:e.hp,alarm:e.alarm,stride:e.stride165};}
function animalActor165(q,saved){return{...q,x:saved?.x??q.x,y:saved?.y??q.y,a:saved?.a??G.hash(q.id,'facing')/4294967296*Math.PI*2,hp:saved?.hp??q.profile.health,maxHealth:q.profile.health,alarm:saved?.alarm??0,stride165:saved?.stride??0,moving:false,speed:q.profile.speed,wildlife165:true};}
function resumeAnimals165(){ensure();if(animalState165===state)return;animalState165=state;animals165.clear();animalRecords165=Object.keys(wl165()||{}).length;
 if(!fauna165()||!state.active||state.z!==0)return;const w=world(),range=C.BiomePopulation165Rules.streamRange;
 for(const[id,saved]of Object.entries(wl165()||{})){if(saved.hp<=0||g.husbandry191?.claimed(id)||Math.hypot(saved.x-state.x,saved.y-state.y)>range)continue;const q=pop165().candidate(w,id);if(q)animals165.set(id,animalActor165(q,saved));if(animals165.size>=C.BiomePopulation165Rules.animalBudget)break;}
}
function wildlife165(){resumeAnimals165();return state.active&&state.z===0?[...animals165.values()].filter(e=>e.hp>0&&!g.husbandry191?.claimed(e.id)):[];}
function wildlifeStatus165(id){ensure();const saved=wl165()[id];if(!saved)return null;const q=pop165().candidate(world(),id);return q?{...q,...saved,stride165:saved.stride,moving:animals165.get(id)?.moving===true}:null;}
function wildlifeRemains165(range=12){ensure();if(!state.active||state.z!==0||!fauna165()||!Number.isFinite(range)||range<0)return[];
 const limit=Math.min(range,C.BiomePopulation165Rules.streamRange),rows=pop165().around(world(),state.x,state.y,limit+C.BiomePopulation165Rules.animalDrift).animals;
 return rows.filter(q=>wl165()[q.id]?.hp===0&&!g.husbandry191?.claimed(q.id)).map(q=>({...q,...wl165()[q.id],moving:false})).filter(q=>Math.hypot(q.x-state.x,q.y-state.y)<=limit).sort((a,b)=>Math.hypot(a.x-state.x,a.y-state.y)-Math.hypot(b.x-state.x,b.y-state.y)||a.id.localeCompare(b.id));
}
function reserveContact165(id){if(ledger218(id)!==state)return g.openLife218.reserve(id);if(contactState165!==state){contactState165=state;contactIds165=new Set([...Object.keys(state.enemies),...Object.keys(state.tracks)]);}if(contactIds165.has(id))return true;if(contactIds165.size>=C.BiomePopulation165Rules.maxContactRecords)return false;contactIds165.add(id);return true;}
function populate165(w){resumeAnimals165();if(w.hydrologyVersion!==1&&!life217()||state.z!==0)return;const K=C.BiomePopulation165Rules,rows=pop165().around(w,state.x,state.y,K.streamRange+K.animalDrift);
 for(const[id,e]of animals165)if(Math.hypot(e.x-state.x,e.y-state.y)>K.streamRange||e.hp<=0)animals165.delete(id);
 for(const q of rows.animals){if(animals165.size>=K.animalBudget)break;if(animals165.has(q.id)||g.husbandry191?.claimed(q.id)||wl165()[q.id]?.hp===0&&!g.husbandry191?.claimed(q.id))continue;const saved=wl165()[q.id],pose=saved||q;
  if(Math.hypot(pose.x-state.x,pose.y-state.y)>K.streamRange||!saved&&!life217()&&animalRecords165>=K.maxWildlifeRecords||(saved?(natural217(q.id)?!natural217(q.id).clear(w,q,pose.x,pose.y):w.blocked(pose.x,pose.y,q.radius,0,null)):!pop165().admitted(w,q)))continue;
  const e=animalActor165(q,saved);animals165.set(q.id,e);if(!saved){animalRecords165++;wl165()[q.id]=animalRecord165(e);}
 }
 let natural=[...enemies.values()].filter(e=>e.natural165).length;
 for(const q of life218()?g.openLife218.contactsAround(w,state.x,state.y,K.streamRange+K.animalDrift):rows.contacts){if(natural>=K.contactBudget||enemies.size>=R.maxEnemy)break;const book=ledger218(q.id);if(book.enemies[q.id]===0||enemies.has(q.id))continue;const saved=book.tracks[q.id],pose=saved||q;
  if(Math.hypot(pose.x-state.x,pose.y-state.y)>K.streamRange||(saved?(natural217(q.id)?!natural217(q.id).clear(w,q,pose.x,pose.y):w.blocked(pose.x,pose.y,q.radius,0,null)):!(book===state?pop165().admitted(w,q):g.openLife218.contactAdmitted(w,q)))||!reserveContact165(q.id))continue;
  const profile=q.profile;enemies.set(q.id,{id:q.id,poi:null,z:0,x:pose.x,y:pose.y,a:saved?.a??G.hash(q.id,'facing')/4294967296*Math.PI*2,hp:book.enemies[q.id]??profile.health,maxHealth:profile.health,kind:profile.kind,biomeProfile:profile,natural165:q,mode:'idle',ttl:0,gx:pose.x,gy:pose.y,cool:0,...(saved||{}),path:null,repath:0});natural++;
 }
}
function animalNoise165(point,radius){if(!fauna165()||state.z!==0)return;resumeAnimals165();const K=C.BiomePopulation165Rules,w=world();for(const e of animals165.values()){
 const open=w.line(e,point,0,null,null,.015);if(Math.hypot(e.x-point.x,e.y-point.y)>radius*(open?1:T.muffled))continue;e.alarm=K.animalAlarm;e.a=Math.atan2(e.y-point.y,e.x-point.x);wl165()[e.id]=animalRecord165(e);
}}
function animalStep165(dt){if(!fauna165()||!state.active)return;resumeAnimals165();if(state.z!==0)return;const w=world(),K=C.BiomePopulation165Rules,threats=[state,...enemies.values(),...(g.worldEvolution?.groupMembers?.()||[])];
 for(const e of animals165.values()){
  const origin=pop165().candidate(w,e.id);if(!origin||g.husbandry191?.claimed(e.id))continue;e.moving=false;if(g.wildHarvest190?.hooked(e.id)||g.husbandry191?.restrained(e.id)){wl165()[e.id]=animalRecord165(e);continue;}e.alarm=Math.max(0,e.alarm-dt);let threat=null,best=Infinity;
  for(const p of threats){if((p.hp??1)<=0||p.z!==0)continue;const distance=Math.hypot(p.x-e.x,p.y-e.y),range=p===state?(state.quiet?K.animalFleeRange*.55:K.animalFleeRange):K.animalThreatRange;if(distance>=range||distance>=best||!w.line(e,p,0,null,null,.015))continue;threat=p;best=distance;}
  if(threat){e.alarm=K.animalAlarm;e.a=Math.atan2(e.y-threat.y,e.x-threat.x);}
  const fleeing=e.alarm>0,speed=natural217(e.id)?natural217(e.id).speed(w,e,g.elapsed,g.dayClock):(fleeing?e.profile.speed:K.animalWanderSpeed),epoch=Math.floor(g.elapsed/K.animalWanderSeconds),wander=G.hash(w.seed,e.id,epoch)/4294967296*Math.PI*2;
  if(!fleeing)e.a=Math.hypot(e.x-origin.x,e.y-origin.y)>K.animalWander?Math.atan2(origin.y-e.y,origin.x-e.x):wander;
  const intent=g.husbandry191?.naturalIntent(e);if(intent)e.a=intent.a;
  const amount=(intent?.speed??speed)*dt,parts=Math.max(1,Math.ceil(amount/K.maxStep)),start={x:e.x,y:e.y};
  const vp=g.worldEvolution?.vehicleProfile()||{w:4.6,h:1.85},inset=Math.max(R.footRadius,e.radius);
  const clear=(x,y)=>{if(Math.hypot(x-origin.x,y-origin.y)>K.animalDrift||outsideOpen217(w,x,y,inset)||(natural217(e.id)?!natural217(e.id).clear(w,e,x,y):w.blocked(x,y,e.radius,0,null)))return false;if(state.car){const q=G.local({...state.car,w:vp.w,h:vp.h},x,y);if(G.circleRect(q.x,q.y,e.radius,{x:0,y:0,w:vp.w,h:vp.h}))return false;}return true;};
  for(let i=0;i<parts;i++){let moved=false;for(const turn of[0,.65,-.65,1.25,-1.25]){const a=e.a+turn,x=e.x+Math.cos(a)*amount/parts,y=e.y+Math.sin(a)*amount/parts;if(!clear(x,y)||!(natural217(e.id)?natural217(e.id).line(w,e,e,{x,y}):w.movementLine(e,{x,y},0,null,null,e.radius)))continue;e.x=x;e.y=y;e.a=a;moved=true;break;}if(!moved)break;}
  const distance=Math.hypot(e.x-start.x,e.y-start.y);e.moving=distance>1e-6;e.stride165=(e.stride165+distance/(e.length*.72)*Math.PI*2)%K.maxStride;wl165()[e.id]=animalRecord165(e);
 }
}
function releaseCaptive191(id){
 ensure();if(!g.husbandry191?.owns(id)||!wl165()[id]||wl165()[id].hp<=0)return false;
 const w=world(),q=pop165().candidate(w,id),pose=wl165()[id];if(!q)return false;
 // Captivity reserves identity and health, not an empty patch of terrain.
 // Another enclosure or a parked vehicle may now occupy the original pose.
 if(natural217(id)?!natural217(id).clear(w,q,pose.x,pose.y):w.blocked(pose.x,pose.y,q.radius,0,null))return false;
 if(state.car){const vp=g.worldEvolution?.vehicleProfile()||{w:4.6,h:1.85},local=G.local({...state.car,w:vp.w,h:vp.h},pose.x,pose.y);if(G.circleRect(local.x,local.y,q.radius,{x:0,y:0,w:vp.w,h:vp.h}))return false;}
 // Custody owns current health, including paid care; releasing is not a second heal.
 const hp=Math.min(q.profile.health,q.profile.health*g.husbandry191.healthFraction(id));if(hp<=0)return false;
 wl165()[id]={...pose,hp};const live=animals165.get(id);if(live)live.hp=hp;return true;
}
function retireWildlife191(id){ensure();if(!g.husbandry191?.owns(id)||!wl165()[id]||wl165()[id].hp<=0)return false;wl165()[id]={...wl165()[id],hp:0,alarm:0};animals165.delete(id);return true;}
function hitWildlife165(id,damage){ensure();resumeAnimals165();const e=animals165.get(id);if(!e||g.husbandry191?.claimed(id)||!Number.isFinite(damage)||damage<=0||!can()||!state.active||state.z!==0)return false;e.hp=Math.max(0,e.hp-damage);e.alarm=C.BiomePopulation165Rules.animalAlarm;wl165()[id]=animalRecord165(e);if(e.hp===0)animals165.delete(id);return true;}
function spawn(){const w=world();near=w.nearPOI(state.x,state.y,130);for(const p of near){if(Math.hypot(p.x-state.x,p.y-state.y)>80+Math.hypot(p.w,p.h)/2)continue;if(Math.hypot(p.x-state.x,p.y-state.y)<R.discover&&!state.seen.includes(p.id)){state.seen.push(p.id);message='Découverte : '+p.name;}
 const count=w.threatCount(p)+(g.remarkable217?.nestExtra?.(w,p)||0)+(g.outposts217?.siteExtra?.(w,p)||0),sourceLevels=p.legacyLevels160||p.levels,levels=Array.from({length:count},(_,i)=>sourceLevels[G.hash(p.id,i)%sourceLevels.length]),firstGround=levels.indexOf(0);
 for(let i=0;i<count&&enemies.size<R.maxEnemy;i++){
  const id=p.id+':e'+i,z=levels[i];if(state.enemies[id]===0||enemies.has(id)||z!==state.z||z!==0&&p.id!==state.inside)continue;
  const saved=state.tracks[id],validSaved=saved&&!w.blocked(saved.x,saved.y,T.enemyRadius,z,z?p.id:null)?saved:null;
  const pos=validSaved||spawnPoint(w,p,i,z,firstGround);if(!pos||state.hydrologyVersion===1&&!reserveContact165(id))continue;
  // O9 : en génération 12, profil de l'occupant tel que le monde sans bord le génère (et que sa sauvegarde le vérifie).
  const occupant217=w.unbounded?w.occupants?.(p,count)?.[i]:null,profile=occupant217?{...C.BiomeRules135.enemies[occupant217.kind],id:occupant217.kind,kind:occupant217.kind,health:occupant217.health,biome:p.biome}:state.generation>=6?(w.biomes||root.DeadwallBiomes135)?.enemyProfile(w.seed,p.x,p.y,id,{generation:state.generation}):null;
  enemies.set(id,{...(profile?{kind:profile.kind,maxHealth:profile.health,biomeProfile:profile}:{}),id,poi:p.id,z,x:pos.x,y:pos.y,a:validSaved?.a??G.hash(id,'facing')/4294967296*Math.PI*2,hp:state.enemies[id]??profile?.health??65,cool:0,mode:'idle',ttl:0,gx:pos.x,gy:pos.y,...(validSaved||{}),path:null,repath:0});
 }
}
populate165(w);
for(const[id,e]of enemies)if(e.z!==state.z||Math.hypot(e.x-state.x,e.y-state.y)>180){const book=ledger218(id);if(e.hp<65)book.enemies[id]=e.hp;book.tracks[id]=Survey.record(e);enemies.delete(id);}}
function hurt(amount,by=null){if(g.player.invulnerable>0)return false;const v=car();if(state.car?.driving&&v){const before=v.health;g.expeditions.damage(amount);if(v.health<=0){disembark();state.car.driving=false;message='Véhicule détruit : carburant et coffre perdus.';}return v.health<before;}
amount=g.arsenal219?.guarded(amount,by)??amount;amount=g.playerOps131?.absorbDamage(amount)??amount;const before=g.player.health;g.player.health=Math.max(0,g.player.health-amount);
if(g.player.health<before){g.campaignPack?.damageReceived?.(before-g.player.health);g.forage193?.damageReceived?.();g.wildHarvest190?.cancel('Blessure reçue : récolte interrompue, matériel engagé consommé.');g.husbandry191?.cancel('Blessure reçue : intervention interrompue, matériaux engagés consommés.');g.campaignWater214?.cancel('Blessure reçue : manipulation du récupérateur interrompue, aucun transfert.');}
if(amount>0)g.survivalPack?.damageReceived?.();g.player.invulnerable=.4;g.damageFlash=.3;if(g.player.health===0){const point={domain:'region',x:state.x,y:state.y,z:state.z,inside:state.inside,angle:state.a||0};g.succession133?.captureDeathPoint?.(point);g.nightGear?.dropOnDeath?.(point);g.essentials?.dropOnDeath?.(point);g.husbandry191?.dropProductsOnDeath?.(point);g.unitRemains218?.region?.dropOnDeath(point);state.active=false;state.z=0;state.inside=null;state.anchor=null;if(state.car)state.car.driving=false;g.player.regionAbsent=false;g.player.dead=true;g.player.downTimer=8;enemies.clear();bullets=[];g.releaseInputs();syncUI();if(g.succession133)g.succession133.captureDeath();else g.notify('Commandant à terre : retour sanitaire vers D-17.','danger');}return g.player.health<before;}
function shoot(){if(g.unitRemains218?.region?.handsFull())return false;g.contextOperations160?.cancel('Intervention interrompue pour le tir ; aucun matériau dépensé.');if(!g.arsenal134&&g.succession133&&!g.succession133.ownsWeapon(g.player.weapon))return false;if(g.fieldSupplies?.busy()||g.essentials?.busy())return false;if(!can()||!state.active||state.car?.driving||g.player.reload>0||g.player.shootCooldown>0)return false;if(g.arsenal134&&!g.arsenal134.beforeShot())return false;const p=g.player,w=g.arsenal134?.weaponSpec()||C.WEAPONS[p.weapon];if(p.magazine[p.weapon]<=0){g.startReload();return false;}p.magazine[p.weapon]--;g.arsenal134?.afterShot();p.shootCooldown=1/w.fireRate;g.stats.shots++;emitNoise(w.noise||T.shotNoise[p.weapon]||42,'Tir');g.audio.shot(w.sound||p.weapon);for(let i=0;i<w.pellets;i++){const spread=(G.hash(world().seed,state.shots++,i)/4294967296-.5)*2*w.spread;bullets.push({x:state.x,y:state.y,dx:Math.cos(state.a+spread),dy:Math.sin(state.a+spread),left:w.range/32,damage:w.damage,arm:g.arsenal219?.special(w)||null,z:state.z,inside:state.inside});}return true;}
// Damage live regional contacts through the same persistent health ledger as projectiles.
function hitEnemy(id,damage){
 if(typeof id==='string'&&(id.startsWith('A165_')||id.startsWith('A189_')||id[0]==='K'&&root.DeadwallOpenLife217?.owns(id)))return hitWildlife165(id,damage);
 ensure();const e=enemies.get(id);
 if(!e||!Number.isFinite(damage)||damage<=0||!can()||!state.active||e.z!==state.z||e.z!==0&&e.poi!==state.inside)return false;
 const book=ledger218(e.id);e.hp=Math.max(0,e.hp-damage);book.enemies[e.id]=e.hp;
 if(e.hp===0){enemies.delete(e.id);delete book.tracks[e.id];book.kills++;}
 return true;
}
function companionShot(origin,range,damage,actionOwner=null){
 if(!can()||!state.active||state.car?.driving||origin.z!==state.z)return false;
 const target=[...enemies.values(),...(g.worldEvolution?.groupMembers?.()||[]),...(g.succession133?.contacts?.()||[])].filter(e=>e.z===state.z&&(state.z===0||e.poi===state.inside)&&Math.hypot(e.x-origin.x,e.y-origin.y)<=range&&world().line(origin,e,state.z,state.inside,null,.015)).sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y))[0];
 if(!target)return false;
 if(target.fallen)g.succession133.hit(target.x,target.y,damage,target.z,target.poi,target.id);else if(target.group)g.worldEvolution.hitContact(target.x,target.y,damage,target.id);else{const book=ledger218(target.id);target.hp=Math.max(0,target.hp-damage);book.enemies[target.id]=target.hp;
 if(target.hp===0){enemies.delete(target.id);delete book.tracks[target.id];book.kills++;}}
 if(actionOwner)g.recordActorAction159?.(actionOwner.actor,'shoot',actionOwner.seconds,{facing:Math.atan2(target.y-origin.y,target.x-origin.x)});
 Survey.hear(world(),enemies.values(),origin,T.shotNoise.pistol||42,T);g.worldEvolution?.hear(origin,T.shotNoise.pistol||42);animalNoise165(origin,T.shotNoise.pistol||42);return true;
}
function syncTracks(){for(const e of enemies.values())if(e.hp>0)ledger218(e.id).tracks[e.id]=Survey.record(e);for(const id of Object.keys(state.tracks))if(state.enemies[id]===0)delete state.tracks[id];}
function quiet(value){if(!can()||!state.active||state.car?.driving||typeof value!=='boolean')return false;state.quiet=value;g.worldEvolution?.setPosture(value?'crouch':'stand');g.save(false);return true;}
function selection(){candidates=Survey.targets(world(),state,state.taken,R.lootReach);if(locked&&!candidates.some(b=>b.id===locked))locked=null;focus=(locked?candidates.find(b=>b.id===locked):candidates.find(b=>b.left>.00001)||candidates[0])||null;return focus;}
function cycle(){if(!can()||!state.active||state.car?.driving)return false;selection();if(!candidates.length)return false;const at=candidates.findIndex(b=>b.id===focus?.id);locked=candidates[(at+1)%candidates.length].id;selection();return true;}
function emitNoise(radius,kind){if(!state.active||radius<=0)return;sound={kind,radius,time:T.pulse+0.2};Survey.hear(world(),enemies.values(),state,radius,T);g.worldEvolution?.hear(state,radius);animalNoise165(state,radius);}
function visibleEnemy(e){return e.z===state.z&&world().line(state,e,e.z,e.z?state.inside:null,null,.015);}
function enemyBlocked(e,x,y){if(e.natural165&&(Math.hypot(x-e.natural165.x,y-e.natural165.y)>C.BiomePopulation165Rules.contactDrift||(x<R.footRadius||y<R.footRadius)&&!world().unbounded||outside217(world(),x,y,R.footRadius)))return true;if(world().blocked(x,y,T.enemyRadius,e.z,e.z?e.poi:null))return true;if(e.z===0&&state.car){const vp=g.worldEvolution?.vehicleProfile()||{w:4.6,h:1.85},q=G.local({...state.car,w:vp.w,h:vp.h},x,y);return G.circleRect(q.x,q.y,T.enemyRadius,{x:0,y:0,w:vp.w,h:vp.h});}return false;}
function enemyTurn(dt){const budget={left:T.pathBudget};for(const e of enemies.values()){if(e.held219>g.elapsed)continue;
 Survey.step(world(),e,state,dt,e.biomeProfile?{...T,enemySpeed:e.biomeProfile.speed}:T,budget,(x,y)=>enemyBlocked(e,x,y));
 if(e.natural165){const origin=e.natural165,dx=e.gx-origin.x,dy=e.gy-origin.y,length=Math.hypot(dx,dy),limit=C.BiomePopulation165Rules.contactDrift;if(length>limit){e.gx=origin.x+dx/length*limit;e.gy=origin.y+dy/length*limit;}ledger218(e.id).tracks[e.id]=Survey.record(e);}
 const vp=g.worldEvolution?.vehicleProfile()||{w:4.6,h:1.85},target=state.car?.driving?Survey.edge(e,{...state.car,w:vp.w,h:vp.h}):state,reach=state.car?.driving ? .8 : .9;
 if(Math.hypot(target.x-e.x,target.y-e.y)<reach&&e.cool===0&&world().line(e,target,e.z,e.z?e.poi:null,null,.015)){const applied=hurt(e.biomeProfile?.damage??8,e);e.cool=e.biomeProfile?.interval??1.15;if(applied)g.recordActorAction159?.({id:e.id,visualActionOwner159:'region:'+e.id,kind:e.kind||'walker',facing:e.a},'attack',e.cool,{facing:e.a});}
}}
function fight(dt){enemyTurn(dt);animalStep165(dt);
for(let i=bullets.length-1;i>=0;i--){const b=bullets[i],length=Math.min(b.left,30*dt),n=Math.max(1,Math.ceil(length/.18));let done=false;const back={x:b.x,y:b.y};for(let k=0;k<n;k++){back.x=b.x;back.y=b.y;b.x+=b.dx*length/n;b.y+=b.dy*length/n;b.left-=length/n;if(world().opticalBlocked(b.x,b.y,.005,state.z,state.inside)){g.barricades134?.hitProjectile?.('region',b.x,b.y,b.damage,state.z,state.inside);done=true;break;}if(g.succession133?.hit(b.x,b.y,b.damage,state.z,state.inside)){done=true;break;}if(state.z===0&&b.arm){const reach=C.RegionContactRules.contactRadius,m=g.worldEvolution?.groupMembers?.().find(e=>!b.hits219?.has(e.id)&&Math.hypot(e.x-b.x,e.y-b.y)<=reach);if(m){g.worldEvolution.hitContact(b.x,b.y,b.damage,m.id);if(g.arsenal219?.struck(b,m))continue;done=true;break;}}else if(state.z===0&&g.worldEvolution?.hitContact(b.x,b.y,b.damage)){done=true;break;}const animal=state.z===0?[...animals165.values()].find(e=>Math.hypot(e.x-b.x,e.y-b.y)<e.radius):null;if(animal&&hitWildlife165(animal.id,b.damage)){done=true;break;}const e=[...enemies.values()].find(e=>Math.hypot(e.x-b.x,e.y-b.y)<.4&&!b.hits219?.has(e.id));if(e){const book=ledger218(e.id);e.hp=Math.max(0,e.hp-b.damage);book.enemies[e.id]=e.hp;if(e.hp===0){enemies.delete(e.id);delete book.tracks[e.id];book.kills++;}if(b.arm&&g.arsenal219?.struck(b,e,(x,y)=>enemyBlocked(e,x,y)))continue;done=true;break;}}if(done||b.left<=0){bullets.splice(i,1);if(b.arm)g.arsenal219?.landed('region',back,b);}}}
function harvest(dt){action=null;if(g.fieldSupplies?.busy()||g.essentials?.busy()||g.expansions?.busy()){g.interactionText='Opération de terrain en cours. Bouger ou tirer pour interrompre.';return;}if(state.car?.driving){focus=null;candidates=[];g.interactionText=g.roads219?.active?.()?'AU VOLANT · C allure réduite':'AU VOLANT';return;}const b=selection();if(!b){g.interactionText='RÉGION · E fouiller · C marche prudente · T changer de cible';return;}if(g.fieldSupplies?.hasCache(b.id)){g.interactionText='Relais aménagé · ouvrez SAC & RELAIS pour déposer ou reprendre.';return;}g.interactionText=b.label+' · '+C.RESOURCE_META[b.resource].label+' · '+b.left.toFixed(1)+' restant'+(candidates.length>1?' · T cible suivante':'');if(g.interventions134?.blocksLoot(b)){g.interactionText=g.interventions134.lootReason?.(b)||'Contenant verrouillé · INTERVENTIONS pour crocheter sur place.';return;}if(b.sealed131&&!g.worldOps131?.opened(b.poi)){g.interactionText='Réserve scellée · ouvrez MONDE & RELAIS pour la déverrouiller.';return;}if(b.left<=.00001){g.interactionText=b.label+' · VIDE';return;}const known=Object.hasOwn(state.taken,b.id);if(!known&&takenCount>=C.Frontier.MAX_TAKEN){g.interactionText='Limite du carnet de campagne atteinte : poursuivez les récoltes déjà commencées.';return;}if(g.player.reload>0){g.interactionText='Rechargement en cours.';return;}if(!g.input.keys.has('KeyE'))return;
if([...enemies.values(),...(g.worldEvolution?.groupMembers?.()||[]),...(g.succession133?.contacts?.()||[])].some(e=>!e.dead&&(e.hp??e.health)>0&&e.z===state.z&&(state.z===0||(e.inside??e.poi)===state.inside)&&Math.hypot(e.x-state.x,e.y-state.y)<5.5&&sight(e,state))){g.interactionText='Écartez les infectés avant de fouiller.';return;}
const capacity=g.player.carryCapacity-C.bagTotal(g.player.carry),n=Math.max(0,Math.min(capacity,b.left,R.lootRate*dt*g.difficulty.resourceYield*(g.interventions134?.harvestFactor(b)||1)*(g.arsenal134?.toolFactor(b.resource)||1)));if(!n){g.interactionText='Sac plein : transférez au coffre ou rentrez.';return;}g.player.carry[b.resource]+=n;g.arsenal134?.wearTool(b.resource,dt);if(!known)takenCount++;state.taken[b.id]=(state.taken[b.id]||0)+n;g.stats.gathered+=n;focus.left=Math.max(0,b.amount-state.taken[b.id]);if(focus.left<=.00001)g.arsenal219?.searched(b);action={x:b.x,y:b.y,p:state.taken[b.id]/b.amount,name:b.label};if(pulse<=0||sound.radius<T.workNoise){emitNoise(T.workNoise,'Fouille');pulse=T.pulse;}}
// Butin d'un lieu pour un prélèvement hors fouille (convoi d'avant-poste) : mêmes contenants, mêmes identifiants,
// mêmes bornes et mêmes gardes que la fouille à la main (relais aménagé, verrou, groupe en marche, scellé, limite du carnet).
// Ordre fixe : niveaux croissants, puis abords, puis stationnement. Aucun tirage, aucun identifiant nouveau.
function siteContainers(id){ensure();if(!C.PlaceId219.is(id))return null;const w=world(),p=siteOf217(w,id);if(!p)return null;const out=[],add=(b,z)=>{if(b&&typeof b.id==='string'&&b.id.startsWith(id+':')&&C.RESOURCE_KEYS.includes(b.resource)&&b.amount>0)out.push({...b,poi:id,z,left:Math.max(0,b.amount-(state.taken[b.id]||0))});};
for(const z of [...p.levels].sort((a,b)=>a-b))for(const b of w.plan(p,z).objects)add(b,z);for(const b of p.outdoor||[])add(b,0);for(const b of p.parking||[])add(b,0);return out;}
function siteClosed(b){return Boolean(g.fieldSupplies?.hasCache(b.id)||g.interventions134?.blocksLoot(b)||b.sealed131&&!g.worldOps131?.opened(b.poi)||!Object.hasOwn(state.taken,b.id)&&takenCount>=C.Frontier.MAX_TAKEN);}
function siteStock(id){const list=siteContainers(id);if(!list)return null;const free=C.makeBag(),locked=C.makeBag();for(const b of list)if(b.left>.00001)(siteClosed(b)?locked:free)[b.resource]+=b.left;return{free,locked};}
function takeFromSite(id,resource,amount){if(!C.RESOURCE_KEYS.includes(resource)||!Number.isFinite(amount)||!(amount>0))return 0;const list=siteContainers(id);if(!list)return 0;let rest=amount;
for(const b of list){if(!(rest>0))break;if(b.resource!==resource||b.left<=.00001||siteClosed(b))continue;const n=Math.min(rest,b.left);if(!Object.hasOwn(state.taken,b.id))takenCount++;state.taken[b.id]=Math.min(b.amount,(state.taken[b.id]||0)+n);rest-=n;}
return amount-rest;}
function updatePlayer(dt){pulse=Math.max(0,pulse-dt);sound.time=Math.max(0,sound.time-dt);if(!sound.time)sound={kind:'Silence',radius:0,time:0};const p=g.player,k=g.input.keys;p.meleeCooldown=Math.max(0,p.meleeCooldown-dt);p.invulnerable=Math.max(0,p.invulnerable-dt);p.shootCooldown=Math.max(0,p.shootCooldown-dt);if(p.reload>0){p.reload=Math.max(0,p.reload-dt);if(p.reload===0)g.finishReload();}
const kx=+(k.has('KeyD')||k.has('ArrowRight'))-+(k.has('KeyA')||k.has('KeyQ')||k.has('ArrowLeft')),ky=+(k.has('KeyS')||k.has('ArrowDown'))-+(k.has('KeyW')||k.has('KeyZ')||k.has('ArrowUp'));
// À la première personne (src/region-view219.js), les touches suivent le regard ; sinon, l'écran.
const look=g.regionView219?.steer?.(kx,ky)||null,dx=look?look.x:kx,dy=look?look.y:ky,n=Math.hypot(dx,dy);state.a=state.car?.driving?state.car.a:look?look.a:Math.atan2((g.input.mouseY??g.height/2)-g.height/2,(g.input.mouseX??g.width/2+1)-g.width/2);const pose=g.worldEvolution?.posture()||{key:state.quiet?'crouch':'stand',speed:state.quiet?T.quietSpeed/R.walk:1,noise:state.quiet?.35:1},ground=g.worldEvolution?.surface({...state,world:world()})||{speed:1,noise:1};let speed=(pose.key==='crouch'?T.quietSpeed:R.walk*pose.speed)*(state.generation>=4?ground.speed:1);if(!g.essentials?.carrying()&&!g.campaignPack?.carrying()&&!g.husbandry191?.carryingProducts?.()&&pose.key==='stand'&&!state.car?.driving&&n&&k.has('ShiftLeft')&&p.stamina>0){speed=R.run*ground.speed;p.stamina=Math.max(0,p.stamina-12*dt);}else p.stamina=Math.min(p.maxStamina,p.stamina+7*dt);
if(state.car?.driving){const v=car(),road=world().nearestRoad(state),vp=g.worldEvolution?.vehicleProfile()||{speed:R.roadSpeed,fuel:R.fuelPerMetre,w:4.8,h:2.03};speed=Math.min(road&&road.d<road.road.width/2+1.5?vp.speed:Math.min(vp.speed*.55,R.offroadSpeed),vp.fuel>0?(g.travel131?.fuelDistance(v?.fuel||0,vp.fuel,v?.id)??((v?.fuel||0)/vp.fuel))/dt:vp.speed);if(n&&speed>0){const nextAngle=Math.atan2(dy,dx);if(vehicleClear(state.x,state.y,nextAngle,vp))state.a=nextAngle;else speed=0;}}
if(g.essentials?.carrying()&&!state.car?.driving)speed*=C.Essentials.RULES.packSpeed;
if(!state.car?.driving){speed*=g.husbandry191?.movementFactor203?.()??1;speed*=g.campaignPack?.movementFactor?.()??1;speed*=g.succession133?.movementFactor?.()??1;speed*=g.unitRemains218?.region?.movementFactor()??1;speed*=g.arsenal219?.pace()??1;}
if(n&&speed>0&&state.car?.driving&&g.seasons219){const road=world().nearestRoad(state);speed*=g.seasons219.ground(Boolean(road&&road.d<road.road.width/2+1.5));}
if(n&&speed>0&&state.car?.driving)speed*=g.regionAbominations219?.driveFactor?.(state.x,state.y,dx/n,dy/n)??1;
if(n&&speed>0&&state.car?.driving)speed*=g.roads219?.driveFactor?.(state.x,state.y)??1;
if(n&&speed>0&&state.car?.driving)speed*=g.factions219?.driveFactor?.(state.x,state.y,dx/n,dy/n)??1;
if(n&&speed>0)speed*=g.roads219?.recallFactor?.(state.x,state.y,dx/n,dy/n)??1;
if(n&&speed>0){const before={x:state.x,y:state.y};move(dx/n*speed*dt,dy/n*speed*dt);const d=Math.hypot(state.x-before.x,state.y-before.y);state.distance+=d;if(state.car?.driving){const vp=g.worldEvolution?.vehicleProfile()||{fuel:R.fuelPerMetre};const vehicle=car(),used=g.travel131?.fuelCost(d,vp.fuel,vehicle.id)??d*vp.fuel;vehicle.fuel=Math.max(0,vehicle.fuel-used);g.travel131?.consumeDistance(d,vehicle.id);}if(d>.001&&pulse<=0){const driving=state.car?.driving,running=pose.key==='stand'&&!g.husbandry191?.carryingProducts?.()&&k.has('ShiftLeft')&&p.stamina>0,base=driving?g.roads219?.engineNoise?.(d/dt)??T.carNoise:pose.key!=='stand'?T.quietNoise:running?T.runNoise:T.walkNoise;emitNoise(base*(driving?1:pose.noise*(state.generation>=4?ground.noise:1)),driving?'Moteur':pose.key==='prone'?'Rampe':pose.key==='crouch'?'Pas prudents':running?'Course':'Marche');pulse=T.pulse;}}
if(state.z===0)state.inside=near.find(p=>{const q=G.local(p,state.x,state.y);return q.x>0&&q.y>0&&q.x<p.w&&q.y<p.h&&(!p.campaign205||(root.DeadwallCodexCampaign205||(typeof require==='function'?require('./codex-campaign205.js'):null)).insideBuilding(p,state));})?.id||null;
p.facing=state.a;if(g.input.mouseDown||g.input.touchFire)shoot();harvest(dt);fight(dt);if(state.active&&gate())leave();}
function revealSites(ids){ensure();const known=siteIndex217(world());for(const id of ids)if(known.has(id)&&!state.seen.includes(id))state.seen.push(id);}
function overview(){ensure();syncTracks();const w=world();return{...(cantons217(),C.Frontier.normalize(state)),world:w,near,enemies:[...enemies.values()],bullets,action,message,scale,focus,choices:candidates.length,sound:{kind:sound.kind,radius:sound.radius},poi:siteOf217(w,state.inside)||null};}
function cyclePosture(){if(state.car?.driving&&g.roads219?.togglePace?.())return true;if(g.worldEvolution?.cyclePosture()){state.quiet=g.worldEvolution.posture().key!=='stand';g.save(false);return true;}return quiet(!state.quiet);}
function input(){const p=g.input.pressed;if(p.has('Space')||p.has('KeyR'))g.contextOperations160?.cancel('Intervention interrompue ; aucun matériau dépensé.');if(p.has('Space')&&!g.unitRemains218?.region?.handsFull()&&!g.arsenal134?.melee())g.succession133?.regionalMelee?.();if(p.has('KeyC'))cyclePosture();if(p.has('KeyT'))cycle();if(p.has('KeyF'))board();if(p.has('KeyG'))transfer();if(p.has('KeyV'))refuel();if(p.has('PageUp'))stairs(1);if(p.has('PageDown'))stairs(-1);if(p.has('KeyR')&&!state.car?.driving)g.startReload();if(p.has('Digit1'))g.switchWeapon('pistol');if(p.has('Digit2'))g.switchWeapon('rifle');if(p.has('Digit3'))g.switchWeapon('shotgun');}
/* C7 (coopération, chef de sortie) : santé d'un contact de lieu touché par la seconde bulle de session (src/coop-sortie218.js),
   écrite au même registre que `hitEnemy` ; jamais pour un contact vivant de cette bulle. Sans session, rien ne l'appelle. */
function recordContact218(id,hp){ensure();if(typeof id!=='string'||!/:e\d+$/.test(id)||enemies.has(id)||!Number.isFinite(hp)||hp<0||state.enemies[id]===0)return false;if(!siteOf217(world(),id.slice(0,id.lastIndexOf(':'))))return false;if(!Object.hasOwn(state.enemies,id)&&state.hydrologyVersion===1&&!reserveContact165(id))return false;
 const v=Math.min(hp,state.enemies[id]??hp);state.enemies[id]=v;if(v===0){delete state.tracks[id];state.kills++;}return true;}
g.frontier=Object.freeze({active:()=>state.active,refreshRegion219(){region=null;near=[];focus=null;candidates=[];guide217=null;},recordContact218,worldReady:()=>!!region,position,contacts:()=>{ensure();return[...enemies.values()];},wildlife165,wildlifeStatus165,wildlifeRemains165,hitWildlife165,retireWildlife191,releaseCaptive191,enemyHealth:id=>ledger218(id).enemies[id],takenAmount:id=>(state.taken[id]||0),siteStock,takeFromSite,discoveries:()=>state.seen.slice(),revealSites,enter,leave,board,transfer,refuel,stairs,stairsStatus,shoot,world,overview,annotate,pin,guidance,quiet,cyclePosture,cycle,visibleEnemy,vehiclePresent,damage:hurt,companionShot,hitEnemy,signalAt:(point,radius)=>{if(state.active&&point.z===state.z){Survey.hear(world(),enemies.values(),point,radius,T);animalNoise165(point,radius);}},signalWork:()=>emitNoise(T.workNoise,'Travaux de terrain'),expansionRecord160:()=>(cantons217(),C.Frontier.normalize(state)),snapshot:()=>{ensure();syncTracks();return (cantons217(),C.Frontier.normalize(state));},
// Véhicule garé tiré par la dépanneuse (src/roads219.js) : seule sa position change.
towCar:(x,y,a)=>{if(!state.car||state.car.driving||![x,y,a].every(Number.isFinite))return false;Object.assign(state.car,{x,y,a});return true;},scale:v=>{if(Number.isFinite(v))scale=Math.max(12,Math.min(44,v));return scale;}});
wrap('handlePressed',(old,...a)=>{ensure();if(state.active){input();return;}return old(...a);});wrap('updatePlayer',(old,dt)=>{ensure();if(state.active){updatePlayer(Math.min(.1,dt));return;}return old(dt);});
wrap('damagePlayer',(old,...a)=>state.active?undefined:old(...a));wrap('workerCanWorkAt',(old,u,...a)=>state.active&&u===g.player?false:old(u,...a));wrap('placeOne',(old,...a)=>state.active?false:old(...a));
wrap('serialize',(old,...a)=>{ensure();syncTracks();return{...old(...a),frontier:(cantons217(),C.Frontier.normalize(state))};});wrap('restoreSave',(old,raw)=>{const legacyLayout=raw?.fieldcraft?.legacyLayout===true;if(raw?.fieldcraft?.legacyLayout&&!raw.fieldcraft.nodes.length){const generated=new g.world.constructor(raw.worldSeed),points=new Map(generated.nodes.map(n=>[n.id,[n.id,n.x,n.y]]));raw={...raw,fieldcraft:{...raw.fieldcraft,nodes:raw.nodes.map(n=>points.get(n[0]))}};}const d=root.DeadwallSave.validate(raw);if(legacyLayout)d.fieldcraft={...d.fieldcraft,legacyLayout:true};pending=d.frontier;try{return old(d);}finally{ensure();pending=null;syncUI();}});wrap('startNew',(old,...a)=>{const previousWorld=g.world,r=old(...a);if(g.world!==previousWorld){pending=null;ensure();state=fresh217();takenCount=0;g.player.regionAbsent=false;syncUI();}return r;});
wrap('returnToMenu',(old,...a)=>{const r=old(...a);syncUI();return r;});
wrap('update',(old,dt)=>{ensure();g.departure130?.approach();if(state.active&&g.state==='playing'&&!g.paused&&!g.gameOver&&!g.activeOverlay){world().prefetch(state.x+Math.cos(state.a)*(state.car?.driving?45:3),state.y+Math.sin(state.a)*(state.car?.driving?45:3),1);spawn();}const r=old(dt);cantons217();if(!state.active&&can()&&!g.paused&&!g.activeOverlay){const p=g.player,k=g.input.keys,inset=exitInset(41),out=p.x>(g.local||C.LOCAL_MAP217).size-inset&&(k.has('KeyD')||k.has('ArrowRight'))||p.x<inset&&(k.has('KeyA')||k.has('KeyQ')||k.has('ArrowLeft'))||p.y>(g.local||C.LOCAL_MAP217).size-inset&&(k.has('KeyS')||k.has('ArrowDown'))||p.y<inset&&(k.has('KeyW')||k.has('KeyZ')||k.has('ArrowUp'));if(out&&(state.generation>=4||Math.min(Math.abs(p.x-(g.local||C.LOCAL_MAP217).size/2),Math.abs(p.y-(g.local||C.LOCAL_MAP217).size/2))<66))enter();}return r;});
wrap('render',(old,...a)=>{if(state.active&&g.state==='playing'&&root.DeadwallFrontierArt){root.DeadwallFrontierArt.render(g,overview());g.frontierUI?.refresh();return;}return old(...a);});wrap('renderMinimap',(old,...a)=>state.active&&root.DeadwallFrontierArt?root.DeadwallFrontierArt.minimap(g,overview()):old(...a));
return g.frontier;}
const api={install};root.DeadwallFrontier=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
