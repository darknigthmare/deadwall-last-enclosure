/* Physical regional enclosures, finite custody and on-site production. */
(function(root){'use strict';
const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.Husbandry191Rules;
const W=root.DeadwallFrontierWorld||(typeof require==='function'?require('./frontier-world.js'):null);
/* Monde sans bord T1 : bornes de position lues par l'accesseur de limites ; repli identique si le module du monde n'en a pas. */
const limitsOf217=(W,g,size)=>W&&W.limitsForGeneration?W.limitsForGeneration(g):(s=>({axisMin:(pad=0)=>pad,axisMax:(pad=0)=>s-pad}))(size());
const P=root.DeadwallBiomePopulation165||(typeof require==='function'?require('./biome-population165.js'):null);
const Wild=root.DeadwallWildlife189||(typeof require==='function'?require('./wildlife189.js'):null);
const G=root.DeadwallFrontierGeometry||(typeof require==='function'?require('./frontier-geometry.js'):null);
/* T5.5 : enclos d'une campagne sans bord NEUVE (module `openlife218` actif). Animaux de canton `K…:faune:n` (openlife217),
 * eau lue sur le canton, bornes de la génération 12. Le registre porte alors `open218: true` (posé au premier travail) ; sans
 * cette clé, validation et règles de la génération 10 inchangées. */
const Life217=()=>root.DeadwallOpenLife217||(typeof require==='function'?require('./openlife217.js'):null);
const Open217=()=>root.DeadwallOpenWorld217||(typeof require==='function'?require('./openworld217.js'):null);
const waterAt=(w,x,y)=>w.unbounded?Life217().water(w,x,y)||{water:true,movementBlocked:true,crossing:false,salinity:0}:w.hydrology.sample(x,y);
const openWorlds=new Map();
function openWorld(seed){if(!openWorlds.has(seed)){openWorlds.set(seed,Open217().region(seed));if(openWorlds.size>2)openWorlds.delete(openWorlds.keys().next().value);}return openWorlds.get(seed);}
const clone=v=>JSON.parse(JSON.stringify(v)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const vehicleHitsPen=(p,car)=>G.obb(car,{x:p.x,y:p.y,a:0,w:R.penSize,h:R.penSize});
const initial=()=>({version:1,next:1,behaviors:false,pens:[],animals:[]});
// One regional, shoulder-carried package uses the existing large-load slot.
// Old saves omit cargo203 entirely; source stocks remain the only producer.
const Products203=Object.freeze({capacity:6,cost:Object.freeze({wood:2,scrap:1}),packSeconds:4,unpackSeconds:3,pickupSeconds:2,speed:.72});
const productKinds=Object.freeze(['meat','hides','leather']);
const productName=kind=>({meat:'viande crue',hides:'peaux brutes',leather:'cuir'})[kind];
const productLife=kind=>kind==='meat'?R.meatLife:kind==='hides'?R.hideLife:Infinity;
const productAgeKey=kind=>kind==='meat'?'meatAge':kind==='hides'?'hideAge':null;
const worlds=new Map();
function worldFor(full){const f=full.frontier,key=[full.worldSeed,f.generation,f.detailVersion,f.ecologyVersion,f.hydrologyVersion,f.landscape189||'classic'].join(':');
 if(!worlds.has(key)){const row={full,world:null};row.world=W.create(full.worldSeed,f.generation,{detailVersion:f.detailVersion,ecologyVersion:f.ecologyVersion,hydrologyVersion:f.hydrologyVersion,...(f.landscape189?{landscape189:f.landscape189}:{}),resourceTaken:id=>row.full.frontier.taken?.[id]||0,structureDestroyed:id=>(row.full.worldEvolution?.structures?.[id]??1)<=.001});worlds.set(key,row);if(worlds.size>2)worlds.delete(worlds.keys().next().value);}
 const row=worlds.get(key);row.full=full;return row.world;
}
function validate(raw,full){
 if(raw===undefined)return initial();
 const bad=()=>{throw Error('Registre des enclos et productions invalide.');};
 const fields=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).sort().join('|')!==keys.slice().sort().join('|'))bad();};
 const num=(v,min,max,int=false)=>{if(!Number.isFinite(v)||v<min||v>max||int&&!Number.isInteger(v))bad();return v;};
 fields(raw,['version','next','behaviors','pens','animals',...(Object.hasOwn(raw||{},'cargo203')?['cargo203']:[]),...(Object.hasOwn(raw||{},'open218')?['open218']:[])]);if(Object.hasOwn(raw,'open218')&&raw.open218!==true)bad();const open=raw.open218===true;if(raw.version!==1||typeof raw.behaviors!=='boolean'||!Array.isArray(raw.pens)||raw.pens.length>R.maxPens||!Array.isArray(raw.animals)||raw.animals.length>R.maxAnimals)bad();
 num(raw.next,1,1000000,true);const ids=new Set(),sources=new Set(),id=n=>{num(n,1,raw.next-1,true);if(ids.has(n))bad();ids.add(n);};
 for(const p of raw.pens){fields(p,['id','x','y','health','food','water','meat','hides','leather','breed','meatAge','hideAge',...(p&&Object.hasOwn(p,'breeding199')?['breeding199']:[])]);id(p.id);
  if(Object.hasOwn(p,'breeding199')&&(typeof p.breeding199!=='boolean'||!p.breeding199&&p.breed!==0))bad();
  {const L217=limitsOf217(W,open?12:10,()=>W.sizeForGeneration(open?12:10));num(p.x,L217.axisMin(R.penSize),L217.axisMax(R.penSize));num(p.y,L217.axisMin(R.penSize),L217.axisMax(R.penSize));}num(p.health,0,R.health);
  for(const k of ['food','water','meat','hides','leather'])num(p[k],0,R.stockCapacity);
  num(p.breed,0,R.breedSeconds);num(p.meatAge,0,R.meatLife);num(p.hideAge,0,R.hideLife);
  if(raw.pens.some(q=>q!==p&&distance(q,p)<R.spacing))bad();
 }
 if(Object.hasOwn(raw,'cargo203')){
  const c=raw.cargo203;fields(c,['sourcePen','kind','amount','age','stage','point']);
  num(c.sourcePen,1,raw.next-1,true);if(!raw.pens.some(p=>p.id===c.sourcePen)||!productKinds.includes(c.kind)||!['held','ground'].includes(c.stage))bad();
  num(c.amount,Number.MIN_VALUE,Products203.capacity);num(c.age,0,productLife(c.kind));
  if(c.kind==='leather'?c.age!==0:c.age>=productLife(c.kind))bad();
  if(c.stage==='held'){if(c.point!==null)bad();if(full&&(!full.frontier?.active||full.frontier.z!==0||full.frontier.car?.driving||full.player?.dead||full.player?.health<=0))bad();}
  else{fields(c.point,['x','y']);const L217=limitsOf217(W,full?.frontier?.generation??(open?12:10),()=>W.sizeForGeneration(full?.frontier?.generation??(open?12:10)));num(c.point.x,L217.axisMin(),L217.axisMax());num(c.point.y,L217.axisMin(),L217.axisMax());}
 }
 const pens=new Map(raw.pens.map(p=>[p.id,p]));
 for(const a of raw.animals){fields(a,['id','source','species','pen','sex','age','health','status','parents']);id(a.id);
  if(typeof a.species!=='string'||!Object.hasOwn(R.captive,a.species)||!pens.has(a.pen)||!['female','male'].includes(a.sex)||!['held','stranded','released','dead','processed'].includes(a.status)||!Array.isArray(a.parents))bad();
  num(a.age,0,1e9);num(a.health,0,100);if((a.status==='dead'||a.status==='processed')!==(a.health===0))bad();
  if(a.source!==null){if(typeof a.source!=='string'||!(open?Life217().owns(a.source):/^A189_(0|[1-9]\d{0,2})_(0|[1-9]\d{0,2})_[0-7]$/.test(a.source))||sources.has(a.source)||a.parents.length)bad();sources.add(a.source);}
  else {if(a.status==='stranded'||a.parents.length!==2||a.parents[0]===a.parents[1]||!R.captive[a.species].breed)bad();for(const parentId of a.parents){const parent=raw.animals.find(p=>p.id===parentId);if(!parent||parent.id>=a.id||parent.species!==a.species)bad();}const [mother,father]=a.parents.map(i=>raw.animals.find(p=>p.id===i));if(mother.sex===father.sex)bad();}
 }
 for(const p of raw.pens){const held=raw.animals.filter(a=>a.pen===p.id&&['held','stranded'].includes(a.status));if(held.length>R.penCapacity||new Set(held.map(a=>a.species)).size>1||held.some(a=>p.health>0?a.status==='stranded':a.status==='held'))bad();}
 if(full&&open){
  // Monde sans bord : génération 12 exigée ; monde d'une autre révision (D-O4) : forme seule.
  if(full.frontier?.generation!==12)bad();const w=openWorld(full.worldSeed),f=full.frontier;
  if(f.reliefVersion===w.reliefVersion&&f.sitesVersion===w.sitesVersion){
   for(const p of raw.pens){if(w.blind(p))continue;if(p.health>0&&f.active&&f.z===0&&Math.abs(f.x-p.x)<R.penSize/2+.32&&Math.abs(f.y-p.y)<R.penSize/2+.32)bad();if(distance(p,w.home)<C.BiomePopulation165Rules.homeExclusion)bad();const road=w.nearestRoad(p);if(road&&road.d<road.road.width/2+R.penSize)bad();
    if(p.health>0&&f.car){const vehicle=C.WorldEvolution?.RULES?.vehicles?.[full.worldEvolution?.fleet?.active]||C.WorldEvolution?.RULES?.vehicles?.break||{w:4.6,h:1.85};if(vehicleHitsPen(p,{...f.car,w:vehicle.w,h:vehicle.h}))bad();}
    for(const dx of [-1.5,-1,-.5,0,.5,1,1.5])for(const dy of [-1.5,-1,-.5,0,.5,1,1.5])if(w.blocked(p.x+dx,p.y+dy,.35,0,null)||waterAt(w,p.x+dx,p.y+dy).water)bad();
   }
   // La fiche vivante d'un captif de canton n'est pas sauvegardée (openlife217) : son origine, à la dérive près, borde l'enclos.
   for(const a of raw.animals)if(a.source&&!w.blind(a.source)){const q=Life217().candidate(w,a.source);if(!q||q.species!==a.species)bad();
    if(a.status!=='released'&&distance(q,raw.pens.find(p=>p.id===a.pen))>R.capturePenReach+C.BiomePopulation165Rules.animalDrift+.000001)bad();
    if(a.sex!==(G.hash(full.worldSeed,a.source,'sex191')%2?'female':'male'))bad();
   }
  }
 }
 else if(full&&(raw.pens.length||raw.animals.length||raw.behaviors)){
  if(!full.frontier?.landscape189||full.frontier.hydrologyVersion!==1)bad();const w=worldFor(full);
  for(const p of raw.pens){if(p.x>=w.size-R.penSize||p.y>=w.size-R.penSize)bad();if(p.health>0&&full.frontier.active&&full.frontier.z===0&&Math.abs(full.frontier.x-p.x)<R.penSize/2+.32&&Math.abs(full.frontier.y-p.y)<R.penSize/2+.32)bad();if(distance(p,w.home)<C.BiomePopulation165Rules.homeExclusion)bad();const road=w.nearestRoad(p);if(road&&road.d<road.road.width/2+R.penSize)bad();
   if(p.health>0&&full.frontier.car){const vehicle=C.WorldEvolution?.RULES?.vehicles?.[full.worldEvolution?.fleet?.active]||C.WorldEvolution?.RULES?.vehicles?.break||{w:4.6,h:1.85};if(vehicleHitsPen(p,{...full.frontier.car,w:vehicle.w,h:vehicle.h}))bad();}
   for(const dx of [-1.5,-1,-.5,0,.5,1,1.5])for(const dy of [-1.5,-1,-.5,0,.5,1,1.5])if(w.blocked(p.x+dx,p.y+dy,.35,0,null)||w.hydrology.sample(p.x+dx,p.y+dy).water)bad();
  }
  for(const a of raw.animals)if(a.source){const q=P.candidate(w,a.source),saved=full.frontier.wildlife165?.[a.source];if(!q||q.species!==a.species||!saved)bad();
   if(a.status!=='released'&&distance(saved,raw.pens.find(p=>p.id===a.pen))>R.capturePenReach+.000001)bad();
   if(['held','stranded'].includes(a.status)&&saved.hp<=0||['dead','processed'].includes(a.status)&&saved.hp!==0)bad();
   if(a.sex!==(G.hash(full.worldSeed,a.source,'sex191')%2?'female':'male'))bad();
  }
 }
 return clone(raw);
}
// Read-only logistics estimates for already owned pens. No world generation,
// clock advancement, inferred journey, resource transfer or new save fields.
function penReports(state){
 return state.pens.map(p=>{
  const all=state.animals.filter(a=>a.pen===p.id),live=all.filter(a=>['held','stranded'].includes(a.status)),young=live.filter(a=>a.age<R.matureSeconds).length;
  const eligible=live.filter(a=>a.status==='held'&&a.age>=R.matureSeconds&&a.health>=75&&R.captive[a.species]?.breed);
  const pair=eligible.some(a=>eligible.some(b=>b.species===a.species&&b.sex!==a.sex));
  const alerts=[];if(p.health<=0)alerts.push('ruined');
  if(live.length&&p.food<=0)alerts.push('no-food');if(live.length&&p.water<=0)alerts.push('no-water');
  if(live.some(a=>a.health<100))alerts.push('injured');if(live.some(a=>a.status==='stranded'))alerts.push('stranded');
  const products={meat:p.meat,hides:p.hides,leather:p.leather,meatSeconds:p.meat>0?Math.max(0,R.meatLife-p.meatAge):null,hideSeconds:p.hides>0?Math.max(0,R.hideLife-p.hideAge):null};
  return {id:p.id,x:p.x,y:p.y,health:p.health,living:live.length,adults:live.length-young,young,stranded:live.filter(a=>a.status==='stranded').length,dead:all.filter(a=>a.status==='dead').length,
   food:p.food,water:p.water,lowestHealth:live.length?Math.min(...live.map(a=>a.health)):null,breedingAllowed:p.breeding199!==false,species:[...new Set(live.map(a=>a.species))],alerts,products,
   autonomySeconds:live.length?Math.min(p.food/(live.length*R.foodPerSecond),p.water/(live.length*R.waterPerSecond)):null,
   birthSeconds:p.breeding199!==false&&p.health>0&&p.breed>0&&pair&&live.length<R.penCapacity&&state.animals.length<R.maxAnimals?Math.max(0,R.breedSeconds-p.breed):null};
 }).sort((a,b)=>a.id-b.id);
}
function reportRows(state){
 const time=seconds=>seconds===null?'sans besoin actuel':seconds<60?Math.floor(seconds)+' s':Math.floor(seconds/60)+' min';
 const warnings={'ruined':'clôture détruite','no-food':'rations épuisées','no-water':'eau épuisée','injured':'animaux affaiblis','stranded':'origine de libération obstruée'};
 return penReports(state).map(r=>({label:'Registre · enclos '+r.id+' — '+(r.species.map(id=>Wild.species()[id]?.name||id).join(', ')||'vide'),
  value:r.adults+' adulte(s), '+r.young+' jeune(s) · intégrité '+Math.floor(r.health)+' % · rations/eau '+r.food.toFixed(1)+' / '+r.water.toFixed(1)+' · autonomie estimée '+time(r.autonomySeconds)+' aux besoins actuels (hors naissance). '+
   (r.alerts.length?r.alerts.map(code=>warnings[code]).join(' ; ')+'. ':'')+
   (r.lowestHealth!==null?'Santé du plus faible : '+Math.floor(r.lowestHealth)+' %. ':'')+
   (!r.breedingAllowed?'Naissances suspendues ; besoins maintenus. ':'')+
   (r.products.meat?'Viande '+r.products.meat+' : péremption dans '+time(r.products.meatSeconds)+'. ':'')+
   (r.products.hides?'Peaux '+r.products.hides+' : péremption dans '+time(r.products.hideSeconds)+'. ':'')+
   (r.products.leather?'Cuir '+r.products.leather+'. ':'')+
   (r.birthSeconds!==null?'Reproduction : '+time(r.birthSeconds)+' restantes, entretien et intrants requis. ':'')+
   'Coordonnées régionales '+r.x.toFixed(1)+' / '+r.y.toFixed(1)+' m. Entretien sur place uniquement.'}));
}
function install(g){
 if(g.husbandry191)return g.husbandry191;if(!g.expansions||!g.wildHarvest190)return null;
 let s=initial(),task=null,message='',cooldowns=new Map(),soundLeft=0;
 const pos=()=>g.frontier.position(),world=()=>g.frontier.world();
 const open218=()=>pos().generation===12&&g.openLife218?.active?.()===true;
 const pen=id=>s.pens.find(p=>p.id===id),held=id=>s.animals.filter(a=>a.pen===id&&['held','stranded'].includes(a.status));
 const claimed=id=>s.animals.some(a=>a.source===id&&a.status!=='released');
 const carryingProducts=()=>s.cargo203?.stage==='held';
 const otherLoad=()=>!!(g.essentials?.carrying?.()||g.explorationPack?.carrying?.()||g.campaignPack?.carrying?.()||g.vertical175?.network?.carrying?.()||g.unitRemains218?.region?.carrying());
 function dropProductsOnDeath(point){
  if(!carryingProducts()||point?.domain!=='region'||point.z!==0||!Number.isFinite(point.x)||!Number.isFinite(point.y))return false;
  s.cargo203.stage='ground';s.cargo203.point={x:point.x,y:point.y};cancel();return true;
 }
 const conscious=()=>g.state==='playing'&&!g.gameOver&&!g.player.dead&&g.player.health>0;
 const owns=id=>s.animals.some(a=>a.source===id&&['held','stranded'].includes(a.status));
 const access=p=>({x:p.x,y:p.y+R.penSize/2+.7});
 const near=p=>!!p&&pos().active&&pos().z===0&&distance(pos(),access(p))<=R.reach&&world().movementLine(pos(),access(p),0,pos().inside,null,.1);
 const visible=q=>g.visibility?.frame?.()?.canSeeRegionalPoint?.(q)??world().line(pos(),q,0,null,null,.05);
 const armed=()=>{const a=g.arsenal134?.snapshot();return a?.carried.find(i=>i.uid===a.equipped&&C.WildlifeHarvest190Rules.knives.includes(i.id)&&i.condition>0);};
 const hostiles=()=>[...g.frontier.contacts(),...(g.worldEvolution?.groupMembers?.()||[]),...(g.succession133?.contacts?.()||[])].filter(e=>!e.dead&&(e.hp??e.health)>0&&(e.z??0)===0);
 const danger=()=>hostiles().some(e=>distance(e,pos())<R.dangerRange&&world().line(e,pos(),0,null,null,.05));
 const bad=reason=>({ok:false,reason});
 function base(continuing=false){if(!conscious()||!g.expansions.canAct())return 'Commandant indisponible.';const p=pos();
  if(!p.active||p.z!==0||!(open218()||p.landscape189&&p.hydrologyVersion===1))return 'À pied au sol dans un paysage naturel régional.';
  if(p.car?.driving||g.expeditions?.driving()||g.player.reload>0||g.selectedBuild||g.fieldcraft?.context?.().mounted||g.siege?.toolActive?.()||!continuing&&task||g.expansions.busy('husbandry191'))return 'Libérez vos mains et terminez les autres interventions.';
  if(danger())return 'Éloignez les infectés avant le travail.';return '';
 }
 function placement(){const p=pos();return{x:p.x,y:p.y-R.placementDistance};}
 function placeReason(q,rebuilding=null){const w=world();if(rebuilding===null&&(s.pens.length>=R.maxPens||s.next>=1000000))return 'Limite des enclos atteinte.';
  if(distance(q,w.home)<C.BiomePopulation165Rules.homeExclusion)return 'Gardez les enclos hors du refuge D-17.';
  if(s.pens.some(p=>p.id!==rebuilding&&distance(q,p)<R.spacing))return 'Éloignez les enclos les uns des autres.';
  const road=w.nearestRoad(q);if(road&&road.d<road.road.width/2+R.penSize)return 'Préservez la chaussée et ses abords.';
  const companions=(g.worldEvolution?.overview?.()?.companions||[]).filter(a=>a.health>0&&!a.riding&&Number.isFinite(a.x)&&Number.isFinite(a.y));
  const occupants=[pos(),...hostiles(),...g.frontier.wildlife165(),...companions,...(s.cargo203?.stage==='ground'?[{...s.cargo203.point,z:0,radius:.4}]:[])];
  if(occupants.some(a=>(a.z??0)===0&&Math.abs(a.x-q.x)<R.penSize/2+(a.radius||.4)+.25&&Math.abs(a.y-q.y)<R.penSize/2+(a.radius||.4)+.25))return 'Un occupant se trouve dans cette emprise.';
  const car=pos().car;if(car){const profile=g.worldEvolution?.vehicleProfile?.()||{w:4.6,h:1.85};if(vehicleHitsPen(q,{...car,w:profile.w,h:profile.h}))return 'Déplacez le véhicule garé hors de cette emprise.';}
  for(const dx of[-1.5,-1,-.5,0,.5,1,1.5])for(const dy of[-1.5,-1,-.5,0,.5,1,1.5])if(w.blocked(q.x+dx,q.y+dy,.35,0,null)||waterAt(w,q.x+dx,q.y+dy).water)return 'Choisissez trois mètres de sol sec et libre.';
  if(!w.movementLine(pos(),access(q),0,pos().inside,null,.32))return 'L’accès sud doit rester libre.';return '';
 }
 function freshWaterFrom(from){
  const w=world(),hydrology=w.hydrology;
  const usable=q=>{
   if(!Number.isFinite(q.x)||!Number.isFinite(q.y)||distance(from,q)>R.reach)return false;
   const h=waterAt(w,q.x,q.y);
   return h.water&&!h.crossing&&(h.salinity===0||h.salinity==='fresh')&&(w.unbounded?Life217().waterLine(w,from,q,.05):w.wildlifeWaterLine(from,q,.05));
  };
  // A bank can lie between the old radial probes. Query the existing water
  // surfaces and project onto their edges instead of increasing service reach.
  const nearby=hydrology?.featuresIn?.({x:from.x-R.reach,y:from.y-R.reach,w:R.reach*2,h:R.reach*2})||[];
  for(const f of nearby){
   if(f.salinity!=='fresh'&&f.salinity!==0)continue;
   const count=f.shape==='line'?f.points.length-1:f.points.length;
   for(let i=0;i<count;i++){
    const a=f.points[i],b=f.points[(i+1)%f.points.length],length=Math.hypot(b.x-a.x,b.y-a.y);
    if(length<=1e-9)continue;const nearest=G.nearest(from,a,b);
    if(f.shape==='line'){
     const offset=Math.min(f.width/2,nearest.d),ux=nearest.d?(from.x-nearest.x)/nearest.d:0,uy=nearest.d?(from.y-nearest.y)/nearest.d:0;
     const edge={x:nearest.x+ux*offset,y:nearest.y+uy*offset};if(usable(edge))return edge;
     // Move only into the water to avoid an ambiguous floating-point boundary;
     // the same unextended reach is checked again for this candidate.
     const inset=Math.max(0,offset-1e-5),q={x:nearest.x+ux*inset,y:nearest.y+uy*inset};if(usable(q))return q;
    }else{
     if(usable(nearest))return nearest;
     for(const sign of[-1,1]){const q={x:nearest.x-(b.y-a.y)/length*sign*1e-5,y:nearest.y+(b.x-a.x)/length*sign*1e-5};if(usable(q))return q;}
     if(f.ellipse){const dx=f.ellipse.cx-nearest.x,dy=f.ellipse.cy-nearest.y,d=Math.hypot(dx,dy);if(d){const q={x:nearest.x+dx/d*1e-5,y:nearest.y+dy/d*1e-5};if(usable(q))return q;}}
    }
   }
  }
  // Keep the historical directional probes for providers without surface data
  // and for another physically clear approach around a local obstruction.
  for(let i=0;i<24;i++){const a=i*Math.PI/12,q={x:from.x+Math.cos(a)*R.reach,y:from.y+Math.sin(a)*R.reach};if(usable(q))return q;}
  // Monde sans bord : pas de surfaces d'eau à projeter ; sondes rapprochées dans la même portée.
  if(w.unbounded)for(const k of[.75,.5,.25])for(let i=0;i<24;i++){const a=i*Math.PI/12,q={x:from.x+Math.cos(a)*R.reach*k,y:from.y+Math.sin(a)*R.reach*k};if(usable(q))return q;}
  return null;
 }
 const freshWater=p=>freshWaterFrom(access(p));
 const bucket=()=>g.siege?.carriedWater199?.()??0;
 const waterTransfer=(direction,amount)=>g.siege?.transferFieldWater199?.(direction,amount)??0;
 function quote(kind,id=null,target=null,continuing=false){if(typeof kind!=='string')return bad('Intervention inconnue.');
  // Releasing weight is an emergency action, not a new field intervention.
  // Keep control/domain ownership, but do not trap the player under an attack,
  // reloading weapon or another ongoing operation. Pickup still uses base().
  if(kind==='drop-products'){
   if(!conscious()||!g.expansions.canAct())return bad('Commandant indisponible.');
   const p=pos();
   if(!p.active||p.z!==0||p.car?.driving||g.expeditions?.driving())return bad('Posez le colis à pied au sol dans la région.');
   if(!carryingProducts())return bad('Aucun colis de produits porté.');
   return{ok:true,kind,id:null,target:null,cost:{},seconds:0,point:null,tool:null};
  }
  const why=base(continuing);if(why)return bad(why);let cost={},seconds=0,site=pen(id),q=null,tool=null;
  if(kind==='build'){q=task&&continuing?task.point:placement();const no=placeReason(q);if(no)return bad(no);cost=R.penCost;seconds=R.buildSeconds;}
  else if(kind==='behaviors'){if(s.behaviors)return bad('Comportements naturels déjà actifs.');}
  else if(kind==='behaviors-off'){if(!s.behaviors)return bad('Comportements naturels déjà suspendus.');}
  else if(kind==='pickup-products'){
   const c=s.cargo203,p=pos();
   if(c?.stage!=='ground'||otherLoad()||distance(p,c.point)>R.reach||!world().movementLine(p,c.point,0,p.inside,null,.1))return bad('Rejoignez le colis à pied, avec le porte-module libre et un accès dégagé.');
   seconds=Products203.pickupSeconds;
  }
  else if(kind==='fill-bucket'){
   const w=world(),p=pos();
   if(!g.siege?.transferFieldWater199||bucket()>=C.Siege.RULES.bucketCapacity)return bad('Seau de service indisponible ou plein.');
   if(w.blocked(p.x,p.y,W.RULES?.footRadius??.32,0,p.inside)||waterAt(w,p.x,p.y).water||!freshWaterFrom(p))return bad('Rejoignez une berge libre d’eau douce, sans entrer dans l’eau.');
   seconds=R.waterSeconds;
  }
  else if(kind==='fill-vehicle'){
   // Bidons du véhicule (src/city-water219.js) remplis à la berge : même eau douce que le seau, véhicule tout près.
   const w=world(),p=pos(),load=g.cityWater219?.haul?.(),car=p.car;
   if(!load||!(load.room>0))return bad(load?'Les bidons du véhicule sont pleins.':'Il faut un véhicule en état.');
   if(w.blocked(p.x,p.y,W.RULES?.footRadius??.32,0,p.inside)||waterAt(w,p.x,p.y).water||!freshWaterFrom(p))return bad('Rejoignez une berge libre d’eau douce, sans entrer dans l’eau.');
   if(g.seasons219?.riverFrozen?.())return bad('L’eau est prise par la glace : revenez au dégel.');
   if(!car||car.id!==load.vehicle||distance(car,p)>load.reach||!w.line(p,car,0,p.inside,null,.05))return bad('Garez le véhicule à '+load.reach+' m au plus de vous, sans obstacle.');
   seconds=load.fillSeconds;
  }
  else {
   if(!site||!near(site))return bad('Rejoignez l’accès sud de l’enclos.');
   if(kind==='rebuild'){
    if(site.health>0)return bad('Enclos encore utilisable : réparez la clôture.');
    const no=placeReason(site,site.id);if(no)return bad(no);cost=R.penCost;seconds=R.buildSeconds;
   }else if(site.health<=0&&kind!=='release')return bad('Enclos détruit : reconstruisez sa clôture sur place.');
   else if(kind==='capture'){
    q=g.frontier.wildlifeStatus165(target);if(!q||q.hp<=0||claimed(target)||!R.captive[q.species]||!g.frontier.wildlife165().some(a=>a.id===target))return bad('Animal vivant capturable absent.');
    if(s.animals.length>=R.maxAnimals&&!s.animals.some(a=>a.source===target)||s.next>=1000000)return bad('Carnet de captivité plein.');
    if(held(id).length>=R.penCapacity||held(id).some(a=>a.species!==q.species))return bad('Enclos plein ou espèce incompatible.');
    if(distance(pos(),q)>R.captureReach||distance(site,q)>R.capturePenReach||!visible(q)||!world().movementLine(pos(),q,0,pos().inside,null,.05))return bad('Approchez l’animal depuis l’accès de l’enclos, sans obstacle.');
    cost=R.captureCost;seconds=R.captureSeconds;
   }else if(kind==='water-carried'){
    if(!g.siege?.transferFieldWater199||bucket()<=0||site.water>=R.stockCapacity)return bad('Apportez de l’eau dans le seau de service ; l’abreuvoir doit avoir de la place.');
    seconds=R.pourSeconds;
   }else if(kind==='water-vehicle'){
    // Bidons remplis aux citernes de D-17 (src/city-water219.js), apportés par la route.
    const load=g.cityWater219?.haul?.(),car=pos().car;
    if(!(load?.water>0)||site.water>=R.stockCapacity)return bad('Apportez des bidons pleins dans le véhicule ; l’abreuvoir doit avoir de la place.');
    if(!car||car.id!==load.vehicle||distance(car,access(site))>load.reach||!world().line(access(site),car,0,pos().inside,null,.05))return bad('Garez le véhicule chargé à '+load.reach+' m au plus de l’accès sud, sans obstacle.');
    seconds=load.seconds;
   }else if(kind==='repair'){
    if(site.health>=R.health)return bad('Clôture déjà intacte.');cost=R.repairCost;seconds=R.repairSeconds;
   }else if(kind==='breeding-off'){
    if(site.breeding199===false)return bad('Naissances déjà suspendues.');
   }else if(kind==='breeding-on'){
    if(site.breeding199!==false)return bad('Naissances déjà autorisées.');
   }else if(kind==='feed'){if(site.food>=R.stockCapacity)return bad('Mangeoire pleine.');cost={food:Math.min(R.feedPortion,R.stockCapacity-site.food)};}
   else if(kind==='water'){if(site.water>=R.stockCapacity||!freshWater(site))return bad('Eau douce réelle à portée de l’accès requise, abreuvoir non plein.');seconds=R.waterSeconds;}
   else if(kind.startsWith('pack-')&&productKinds.includes(kind.slice(5))){
    const product=kind.slice(5);
    if(s.cargo203||otherLoad())return bad('Déposez ou livrez le colis existant et libérez le porte-module.');
    if(!(site[product]>0))return bad('Aucun stock de '+productName(product)+' à emballer.');
    cost=Products203.cost;seconds=Products203.packSeconds;
   }else if(kind==='unpack-products'){
    const c=s.cargo203;
    if(!carryingProducts()||site[c.kind]>=R.stockCapacity)return bad('Colis porté et place dans le stock de destination requis.');
    seconds=Products203.unpackSeconds;
   }
   else if(kind==='care'){
    q=held(id).find(a=>a.id===target);
    if(!q||q.status!=='held'||q.health<=0)return bad('Animal vivant sous votre garde requis.');
    if(q.health>=100)return bad('Cet animal est déjà en pleine santé.');
    cost=R.careCost;seconds=R.careSeconds;
   }else if(kind==='release'||kind==='slaughter'){
    q=held(id).find(a=>a.id===target);if(!q)return bad('Animal captif absent.');
    if(kind==='release'&&!q.source)return bad('La remise en liberté des animaux nés en enclos reste indisponible.');
    if(kind==='slaughter'){tool=armed();if(!tool)return bad('Équipez un couteau ou une machette en état.');const d=R.captive[q.species];if(site.meat+d.meat>R.stockCapacity||site.hides+d.hides>R.stockCapacity)return bad('Stock de viande ou de peaux plein.');if(q.age<R.matureSeconds)return bad('Les jeunes ne sont pas transformables.');seconds=R.slaughterSeconds;}
   }else if(kind==='cook'){if(site.meat<1||C.bagTotal(g.player.carry)>=g.player.carryCapacity)return bad('Viande crue et place dans le sac requises.');cost={fuel:R.cookFuel};seconds=R.cookSeconds;}
   else if(kind==='tan'){if(site.hides<1||site.water<R.tanWater||site.leather>=R.stockCapacity)return bad('Peau brute, eau et place dans le stock de cuir requises.');cost={fuel:R.tanFuel};seconds=R.tanSeconds;}
   else if(kind==='lining'){if(site.leather<2)return bad('Deux cuirs sont requis pour renforcer l’enclos.');if(site.health>=R.health)return bad('Enclos déjà intact.');}
   else return bad('Intervention inconnue.');
  }
  if(!continuing&&!C.canAfford(g.player.carry,cost))return bad('Fournitures requises dans le sac : '+Object.entries(cost).map(([k,n])=>n+' '+C.RESOURCE_META[k].label).join(', '));
  return{ok:true,kind,id,target,cost:{...cost},seconds,point:kind==='build'?q:null,tool:tool?.uid??null};
 }
 function notify(text){const stored=g.save(false);message=text+(stored?'':' Stockage indisponible : exportez la partie.');g.notify(message,stored?'good':'danger');}
 function cancel(reason='Travail interrompu. Les fournitures déjà engagées ne sont pas remboursées.'){if(!task)return false;task=null;message=reason;return true;}
 function commit(t){const p=pen(t.id);let dropInterrupted=false;if(open218())s.open218=true;
  if(t.kind==='build')s.pens.push({id:s.next++,...t.point,health:R.health,food:0,water:0,meat:0,hides:0,leather:0,breed:0,meatAge:0,hideAge:0});
  if(t.kind==='rebuild'){p.health=R.health;p.breed=0;for(const a of held(p.id))if(a.status==='stranded')a.status='held';}
  if(t.kind==='behaviors')s.behaviors=true;
  if(t.kind==='behaviors-off')s.behaviors=false; // Keep attack cooldowns across off/on.
  if(t.kind==='breeding-off'||t.kind==='breeding-on'){p.breeding199=t.kind==='breeding-on';p.breed=0;}
  if(t.kind==='repair')p.health=Math.min(R.health,p.health+R.repairHealth);
  if(t.kind==='care'){const a=s.animals.find(a=>a.id===t.target&&a.pen===t.id&&a.status==='held'&&a.health>0);if(!a)return bad('Soins interrompus : animal vivant absent.');a.health=Math.min(100,a.health+R.careHealth);}
  if(t.kind==='fill-bucket'){
   const n=Math.min(R.waterPortion,C.Siege.RULES.bucketCapacity-bucket());
   if(!(waterTransfer('fill',n)>0))return bad('Puisage interrompu : aucune eau ajoutée.');
  }
  if(t.kind==='fill-vehicle'&&!(g.cityWater219?.fillCans?.()>0))return bad('Puisage interrompu : aucune eau ajoutée.');
  if(t.kind==='water-carried'){
   const n=Math.min(R.waterPortion,R.stockCapacity-p.water,bucket());
   if(!(n>0)||waterTransfer('pour',n)!==n)return bad('Transfert interrompu : aucune eau ajoutée à l’abreuvoir.');
   p.water+=n;
  }
  if(t.kind==='water-vehicle'){
   const n=g.cityWater219?.unload?.(R.stockCapacity-p.water)||0;
   if(!(n>0))return bad('Transfert interrompu : aucune eau ajoutée à l’abreuvoir.');
   p.water=Math.min(R.stockCapacity,p.water+n);
  }
  if(t.kind.startsWith('pack-')&&productKinds.includes(t.kind.slice(5))){
   const kind=t.kind.slice(5),amount=Math.min(Products203.capacity,p[kind]),ageKey=productAgeKey(kind);
   if(!(amount>0)||s.cargo203||otherLoad())return bad('Emballage interrompu : stock ou porte-module indisponible.');
   s.cargo203={sourcePen:p.id,kind,amount,age:ageKey?p[ageKey]:0,stage:'held',point:null};
   p[kind]-=amount;if(ageKey&&!p[kind])p[ageKey]=0;
  }
  if(t.kind==='unpack-products'){
   const c=s.cargo203;if(!carryingProducts())return bad('Colis absent.');const n=Math.min(c.amount,R.stockCapacity-p[c.kind]),ageKey=productAgeKey(c.kind);
   if(!(n>0))return bad('Stock de destination plein.');
   if(ageKey)p[ageKey]=p[c.kind]>0?Math.max(p[ageKey],c.age):c.age;
   p[c.kind]+=n;c.amount-=n;if(c.amount<=0)delete s.cargo203;
  }
  if(t.kind==='drop-products'){dropInterrupted=cancel('Colis posé ; intervention interrompue, fournitures engagées non remboursées.');s.cargo203.stage='ground';s.cargo203.point={x:pos().x,y:pos().y};}
  if(t.kind==='pickup-products'){s.cargo203.stage='held';s.cargo203.point=null;}
  if(t.kind==='feed')p.food+=t.cost.food;
  if(t.kind==='water')p.water=Math.min(R.stockCapacity,p.water+R.waterPortion);
  if(t.kind==='capture'){const q=g.frontier.wildlifeStatus165(t.target),old=s.animals.find(a=>a.source===t.target);
   const a={id:old?.id??s.next++,source:q.id,species:q.species,pen:p.id,sex:G.hash(g.world.seed,q.id,'sex191')%2?'female':'male',age:R.matureSeconds,health:100*q.hp/q.profile.health,status:'held',parents:[]};if(old)Object.assign(old,a);else s.animals.push(a);
  }
  if(t.kind==='release'){const a=s.animals.find(a=>a.id===t.target);if(!g.frontier.releaseCaptive191(a.source))return bad('Registre sauvage indisponible.');a.status='released';p.breed=0;}
  if(t.kind==='slaughter'){const a=s.animals.find(a=>a.id===t.target);if(a.source&&!g.frontier.retireWildlife191(a.source))return bad('Registre sauvage indisponible.');const d=R.captive[a.species];a.health=0;a.status='processed';p.meat+=d.meat;p.hides+=d.hides;p.breed=0;/* Old stock sets the conservative common expiry. */}
  if(t.kind==='cook'){const n=Math.min(R.cookPortion,p.meat,g.player.carryCapacity-C.bagTotal(g.player.carry));p.meat-=n;g.player.carry.food+=n;if(!p.meat)p.meatAge=0;}
  if(t.kind==='tan'){p.hides--;p.water-=R.tanWater;p.leather++;if(!p.hides)p.hideAge=0;}
  if(t.kind==='lining'){p.leather-=2;p.health=Math.min(R.health,p.health+25);}
  notify(t.kind==='cook'?'Provisions cuites dans le sac : rapportez-les au dépôt.':
   t.kind==='capture'?'Animal placé vivant dans l’enclos. Nourrissez et abreuvez-le.':
   t.kind==='drop-products'?(dropInterrupted?'Colis posé ; intervention interrompue, fournitures engagées non remboursées.':'Colis posé au sol.'):
   'Intervention terminée ; stocks et captivité mis à jour.');return{ok:true};
 }
 function begin(kind,id,target){const q=quote(kind,id,target);if(!q.ok){message=q.reason;return q;}if(!C.spend(g.player.carry,q.cost))return bad('Fournitures indisponibles.');
  if(!q.seconds)return commit(q);task={...q,elapsed:0,origin:{...pos()},health:g.player.health,world:g.world};g.frontier.signalAt(pos(),R.noise);g.save(false);return{ok:true};
 }
 function upkeep(dt){
  const parcel=s.cargo203;
  if(parcel&&parcel.kind!=='leather'){
   parcel.age+=dt;
   if(parcel.age>=productLife(parcel.kind)){delete s.cargo203;message='Colis périmé : les produits ne sont plus récupérables.';}
  }
  for(const p of s.pens){
   // Ruins must not freeze perishable products until the fence is rebuilt.
   if(p.meat){p.meatAge=Math.min(R.meatLife,p.meatAge+dt);if(p.meatAge>=R.meatLife){p.meat=0;p.meatAge=0;}}
   if(p.hides){p.hideAge=Math.min(R.hideLife,p.hideAge+dt);if(p.hideAge>=R.hideLife){p.hides=0;p.hideAge=0;}}
   const animals=held(p.id),needFood=animals.length*R.foodPerSecond*dt,needWater=animals.length*R.waterPerSecond*dt;
   const fed=p.food+1e-9>=needFood&&p.water+1e-9>=needWater,shortage=1-Math.min(1,needFood?p.food/needFood:1,needWater?p.water/needWater:1);p.food=Math.max(0,p.food-needFood);p.water=Math.max(0,p.water-needWater);
   for(const a of animals){a.age=Math.min(1e9,a.age+dt);if(!fed)a.health=Math.max(0,a.health-R.starveDamage*dt*shortage);if(!a.health){if(a.source)g.frontier.retireWildlife191(a.source);a.status='dead';p.breed=0;}}
   if(!p.health){p.breed=0;continue;}
   if(pos().active&&pos().z===0){const pressure=hostiles().filter(e=>Math.max(Math.abs(e.x-p.x),Math.abs(e.y-p.y))<R.penSize/2+.75&&world().line(e,p,0,null,null,.05)).length;p.health=Math.max(0,p.health-pressure*R.penContactDamage*dt);if(!p.health){for(const a of animals)if(a.status==='held')a.status=a.source&&!g.frontier.releaseCaptive191(a.source)?'stranded':'released';p.breed=0;message=animals.some(a=>a.status==='stranded')?'Clôture détruite : une origine sauvage est obstruée. Le sujet reste sous votre garde ; dégagez son origine pour le libérer ou reconstruisez. Son entretien continue.':'Clôture détruite : animaux dispersés, jeunes sortis de la simulation détaillée.';continue;}}
   const eligible=animals.filter(a=>a.status==='held'&&a.age>=R.matureSeconds&&a.health>=75&&R.captive[a.species].breed),mother=eligible.find(a=>a.sex==='female'),father=eligible.find(a=>a.sex==='male');
   if(p.breeding199===false||!fed||!mother||!father||animals.length>=R.penCapacity||s.animals.length>=R.maxAnimals){p.breed=0;continue;}
   p.breed=Math.min(R.breedSeconds,p.breed+dt);if(p.breed+1e-7>=R.breedSeconds&&p.food>=R.birthFood&&p.water>=R.birthWater&&s.next<1000000){const id=s.next++;p.food-=R.birthFood;p.water-=R.birthWater;p.breed=0;
    s.animals.push({id,source:null,species:mother.species,pen:p.id,sex:G.hash(g.world.seed,p.id,id,'birth191')%2?'female':'male',age:0,health:100,status:'held',parents:[mother.id,father.id]});message='Naissance dans l’enclos '+p.id+' ; entretien supplémentaire nécessaire.';}
  }
 }
 function step(dt){if(!conscious()){cancel();return;}if(g.paused||g.activeOverlay)return;if(!Number.isFinite(dt)||dt<=0)return;dt=Math.min(R.maxStep,dt);upkeep(dt);
  if(task){const t=task,q=quote(t.kind,t.id,t.target,true);if(!q.ok||t.world!==g.world||g.player.health<t.health||distance(pos(),t.origin)>R.moveTolerance||q.tool!==t.tool){cancel(q.reason);return;}
   t.elapsed+=dt;if(t.tool)g.arsenal134.wearTool('butcher',dt);g.interactionText='Enclos · '+(t.kind.startsWith('pack-')?'Emballage':({build:'Construction',rebuild:'Reconstruction',capture:'Capture',water:'Abreuvement',care:'Soins',slaughter:'Préparation',cook:'Cuisson',tan:'Tannage',repair:'Réparation','fill-bucket':'Puisage','fill-vehicle':'Remplissage des bidons','water-carried':'Versement','water-vehicle':'Versement des bidons','unpack-products':'Déchargement','pickup-products':'Reprise du colis'})[t.kind]||'Travail')+' · '+Math.floor(t.elapsed/t.seconds*100)+' %';
   if(t.elapsed+1e-7>=t.seconds){const final=quote(t.kind,t.id,t.target,true);if(!final.ok||final.tool!==t.tool){cancel(final.reason);return;}task=null;const result=commit(t);if(!result.ok)message=result.reason;}
  }
  soundLeft-=dt;if(soundLeft<=0){soundLeft=R.soundInterval;sound();}
 }
 function solid(x,y,r=0){return s.pens.some(p=>p.health>0&&Math.abs(x-p.x)<R.penSize/2+r&&Math.abs(y-p.y)<R.penSize/2+r);}
 function vehicleBlocked(x,y,a,w,h){return s.pens.some(p=>p.health>0&&vehicleHitsPen(p,{x,y,a,w,h}));}
 function lineClear(a,b,r=.05){const steps=Math.ceil(distance(a,b)/.2);for(let i=0;i<=steps;i++)if(solid(a.x+(b.x-a.x)*i/Math.max(1,steps),a.y+(b.y-a.y)*i/Math.max(1,steps),r))return false;return true;}
 function naturalIntent(e){if(cooldowns.size>R.maxAnimals)for(const[id,time]of cooldowns)if(time<g.elapsed)cooldowns.delete(id);if(!s.behaviors||!(e.id.startsWith('A189_')||open218()&&Life217().owns(e.id))||task?.target===e.id||claimed(e.id))return null;
  const p=pos(),w=world(),now=g.elapsed,prey=Object.hasOwn(R.prey,e.species)?R.prey[e.species]:null;
  if(e.species==='boar'&&e.hp<e.profile.health&&e.alarm>0&&distance(e,p)<=R.boarReach&&w.movementLine(e,p,0,null,null,.1)){
   if((cooldowns.get(e.id)||0)<=now){g.frontier.damage(R.boarDamage);cooldowns.set(e.id,now+R.boarCooldown);}return null;
  }
  if(!prey||e.alarm>0||!Wild.awake(e.profile,g.dayClock))return null;
  const target=g.frontier.wildlife165().filter(a=>a.id!==e.id&&prey.includes(a.species)&&distance(e,a)<R.predatorRange&&w.movementLine(e,a,0,null,null,e.radius)).sort((a,b)=>distance(e,a)-distance(e,b)||a.id.localeCompare(b.id))[0];
  if(!target)return null;
  if(distance(e,target)<=R.attackReach&&(cooldowns.get(e.id)||0)<=now){g.frontier.hitWildlife165(target.id,R.attackDamage);cooldowns.set(e.id,now+R.predatorCooldown);}
  return{a:Math.atan2(target.y-e.y,target.x-e.x),speed:R.predatorSpeed};
 }
 function sound(){if(!pos().active||pos().z!==0||g.settings?.muted||g.settings?.volume===0)return;const choices=g.frontier.wildlife165().filter(a=>a.profile.mode!=='swim'&&distance(pos(),a)<R.soundRange&&Wild.awake(a.profile,g.dayClock));
  if(!choices.length)return;const a=choices[G.hash(g.world.seed,Math.floor(g.elapsed/R.soundInterval),'call191')%choices.length],v=R.soundVolume*(1-distance(pos(),a)/R.soundRange)*(world().line(pos(),a,0,null,null,.05)?1:.2),signature=G.hash(a.species,'voice191');
  // Stylised synthesis through the existing master/mute/voice-budget path; not recordings.
  try{g.audio.tone(180+signature%1200,.08+(signature%5)*.035,'sine',v,40+signature%120);if(a.profile.mode==='air')g.audio.tone(300+signature%1500,.12,'triangle',v*.5,-70);}catch{}
 }
 function view(){const point=task?.kind==='build'?task.point:task?.kind==='rebuild'?pen(task.id):null;return{...clone(s),task:task?{kind:task.kind,id:task.id,target:task.target,point:point?{x:point.x,y:point.y}:null,progress:Math.min(1,task.elapsed/task.seconds)}:null};}
 function overview(){const p=s.pens.find(near);return{summary:message||'Enclos régionaux fixes : capture locale au filet, entretien, naissances et transformation. Les produits peuvent être transportés entre enclos, en colis limités à pied.',
   rows:[...(s.cargo203?[{label:'Colis de produits',value:s.cargo203.amount.toFixed(1)+' '+productName(s.cargo203.kind)+' · '+(carryingProducts()?'porté, marche ralentie':'au sol '+s.cargo203.point.x.toFixed(1)+' / '+s.cargo203.point.y.toFixed(1)+' m')+(s.cargo203.kind==='leather'?'':', péremption dans '+Math.max(0,Math.floor(productLife(s.cargo203.kind)-s.cargo203.age))+' s')+'. Livrez à un enclos, ou posez le colis avant D-17, un véhicule ou un étage.'}]:[]),{label:'Enclos',value:s.pens.length+' / '+R.maxPens},{label:'Animaux captifs',value:s.animals.filter(a=>['held','stranded'].includes(a.status)).length},{label:'Origines obstruées',value:s.animals.filter(a=>a.status==='stranded').length+' sujets gardés en ruine ; entretien maintenu, libération après dégagement ou reconstruction'},{label:'Capture',value:'Lapin, canard, lièvre, faisan, perdrix ; filet local près de l’enclos'},{label:'Reproduction',value:'Lapins / canards adultes, sexes différents, rations et eau ; 15 minutes simulées'},{label:'Abreuvement',value:'Puisage à une berge proche ou transport avec le seau de service ; aucune eau potable produite'},{label:'Eau transportée',value:bucket().toFixed(1)+' / '+C.Siege.RULES.bucketCapacity+' · même réserve que les secours incendie'},{label:'Comportements sauvages',value:s.behaviors?'Prédation locale et défense du sanglier actives':'Inactifs ; activation volontaire'},
  ...reportRows(s),...(p?[{label:'Enclos '+p.id,value:held(p.id).length+' / '+R.penCapacity+' animaux ; intégrité '+p.health.toFixed(0)},{label:'Rations / eau',value:p.food.toFixed(1)+' / '+p.water.toFixed(1)},{label:'Naissances',value:p.breeding199===false?'Suspendues ; entretien maintenu':'Autorisées si les besoins et la place sont satisfaits'},{label:'Viande / peaux / cuir',value:[p.meat,p.hides,p.leather].map(n=>n.toFixed(1)).join(' / ')}]:[])],task:view().task};}
 function actions(){if(task){
  const actions=[{id:'cancel',label:'Interrompre',description:'Les intrants engagés restent consommés.',close:false,run:()=>({ok:cancel()})}];
  if(carryingProducts()){const q=quote('drop-products');actions.push({id:'drop-products:null:null',label:'Poser le colis de produits',description:'Pose immédiate ; interrompt le travail sans livrer les produits ni rembourser les fournitures.',disabled:!q.ok,reason:q.reason||'',close:false,run:()=>begin('drop-products')});}
  return actions;
 }
  const offered=[['build',null,null,'Construire un enclos au nord de soi (10 bois, 6 ferraille)'],['fill-bucket',null,null,'Remplir le seau de service à la berge'],...(g.cityWater219?.haul?.()?[['fill-vehicle',null,null,'Remplir les bidons du véhicule à la berge']]:[])];
  if(s.cargo203)offered.push(carryingProducts()?['drop-products',null,null,'Poser le colis de produits']:['pickup-products',null,null,'Reprendre le colis de produits au sol']);
  offered.push(s.behaviors?['behaviors-off',null,null,'Suspendre les comportements naturels']:['behaviors',null,null,'Activer la prédation locale et la défense du sanglier']);
  const p=s.pens.find(near);if(p){if(p.health<=0)offered.push(['rebuild',p.id,null,'Reconstruire cet enclos (10 bois, 6 ferraille)']);
   for(const[k,label]of[['feed','Ajouter des rations'],['water','Puiser de l’eau douce à portée'],['water-carried','Verser l’eau transportée dans l’abreuvoir'],...(g.cityWater219?.haul?.()?.water>0?[['water-vehicle','Vider les bidons du véhicule dans l’abreuvoir']]:[]),['repair','Réparer la clôture ('+R.repairCost.wood+' bois, '+R.repairCost.scrap+' ferraille)'],[p.breeding199===false?'breeding-on':'breeding-off',p.breeding199===false?'Autoriser les naissances':'Suspendre les naissances'],['cook','Cuire la viande (0,5 carburant)'],['tan','Tanner une peau (eau + 0,5 carburant)'],['lining','Réparer la clôture (2 cuirs)']])offered.push([k,p.id,null,label]);
   for(const kind of productKinds)offered.push(['pack-'+kind,p.id,null,'Emballer : '+productName(kind)+' (2 bois, 1 ferraille)']);
   if(carryingProducts())offered.push(['unpack-products',p.id,null,'Livrer les produits à cet enclos']);
   for(const a of g.frontier.wildlife165().filter(a=>R.captive[a.species]&&distance(pos(),a)<R.captureReach+1).slice(0,4))offered.push(['capture',p.id,a.id,'Capturer : '+a.profile.name]);
   for(const a of held(p.id)){offered.push(['care',p.id,a.id,'Soigner '+Wild.species()[a.species].name+' #'+a.id+' ('+R.careCost.medicine+' médicament)']);offered.push(['release',p.id,a.id,'Libérer '+Wild.species()[a.species].name+' #'+a.id]);offered.push(['slaughter',p.id,a.id,'Transformer '+Wild.species()[a.species].name+' #'+a.id]);}
  }
  return offered.map(([kind,id,target,label])=>{const q=quote(kind,id,target);return{id:kind+':'+id+':'+target,label,description:q.reason||(kind.startsWith('pack-')||['pickup-products','drop-products','unpack-products'].includes(kind)?'Un colis de 6 unités maximum, à pied au rez-de-chaussée régional, porte-module unique. Péremption conservée ; emballage payé au début, produits débités à la fin ; déchargement partiel possible. Posez le colis avant de quitter la région ou de conduire.':kind==='care'?'Soins sur place pendant '+R.careSeconds+' s, jusqu’à '+R.careHealth+' points. Médicament engagé au début, sans remboursement en cas d’interruption ; aucun soin des animaux morts.':kind==='fill-bucket'||kind==='water-carried'?'Eau de service non potable, seau commun de '+C.Siege.RULES.bucketCapacity+' unités ; la réserve est perdue à la mort du commandant.':kind==='water-vehicle'?'Eau des citernes de D-17, sans perte : ce qui ne tient pas dans l’abreuvoir reste dans les bidons.':kind.startsWith('breeding-')?'Le changement annule l’attente de naissance ; alimentation et soins restent nécessaires.':'Travail sur place. Les jeunes et les animaux non compatibles sont protégés.'),disabled:!q.ok,reason:q.reason||'',close:!!q.seconds,run:()=>begin(kind,id,target)};});
 }
 const api=Object.freeze({begin,cancel,quote,step,carryingProducts,dropProductsOnDeath,movementFactor203:()=>carryingProducts()?Products203.speed:1,view,reports:()=>penReports(s),overview,actions,busy:()=>!!task,claimed,owns,solid,vehicleBlocked,lineClear,naturalIntent,access,
  healthFraction:id=>(s.animals.find(a=>a.source===id&&['held','stranded'].includes(a.status))?.health??0)/100,
  restrained:id=>task?.kind==='capture'&&task.target===id,snapshot:()=>validate(s)});g.husbandry191=api;
 g.expansions.register({id:'husbandry191',title:'Enclos & transformation',validate,snapshot:api.snapshot,overview,actions,busy:()=>!!task,restore:raw=>{s=validate(raw);task=null;message='';cooldowns=new Map();soundLeft=R.soundInterval;},reset:()=>{s=initial();task=null;message='';cooldowns=new Map();soundLeft=R.soundInterval;}});
 const update=g.update.bind(g);g.update=dt=>{if(task&&!g.paused&&!g.activeOverlay&&(g.input.mouseDown||g.input.touchFire||[...g.input.keys,...g.input.pressed].some(k=>/^Key[WAZQSDERF]$|^Arrow|^Page/.test(k))))cancel();const result=update(dt);step(dt);return result;};
 const damage=g.damagePlayer?.bind(g);if(damage)g.damagePlayer=(...args)=>{const health=g.player.health,result=damage(...args);if(g.player.health<health)cancel('Blessure : travail interrompu. Les fournitures engagées restent consommées.');return result;};
 const start=g.startNew?.bind(g);if(start)g.startNew=(...args)=>{
  const previous={state:s,task,message,world:g.world,cooldowns,soundLeft};
  try{return start(...args);}
  finally{
   // Reset allocates a new cooldown map so an aborted creation can retain the
   // old world's attack cadence without a free attack or an audio restart.
   if(g.world===previous.world){s=previous.state;task=previous.task;message=previous.message;cooldowns=previous.cooldowns;soundLeft=previous.soundLeft;}
  }
 };
 const menu=g.returnToMenu.bind(g);g.returnToMenu=(...a)=>{cancel();return menu(...a);};return api;
}
const api=Object.freeze({initial,validate,install,penReports,Products203});root.DeadwallHusbandry191=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root.DEADWALL&&root.document)install(root.DEADWALL);
})(globalThis);
