'use strict';
// Audit de la carte de D-17 (K41) : ce qui est posé sur une chaussée, un parvis, une clôture, un bâtiment, devant une porte, et
// ce qui n'est pas à sa place d'usage. Lecture seule, sur de vraies campagnes neuves.
// node scripts/audit-city-layout219.cjs [première graine] [nombre] [avant]   (« avant » : recette sans marque de placement)
const C=require('../src/core.js'),X=require('../src/exploration-125.js'),U=C.TILE;
const HOUSES=['ruinedHouse','ruinedShop','warehouseShell'],VEHICLES=['ambulance','bus','utilityTruck','tanker'];
const hit=(a,b,gap=0)=>a.x<b.x+b.w+gap&&a.x+a.w>b.x-gap&&a.y<b.y+b.h+gap&&a.y+a.h>b.y-gap;
const apart=(a,b)=>Math.hypot(Math.max(0,a.x-b.x-b.w,b.x-a.x-a.w),Math.max(0,a.y-b.y-b.h,b.y-a.y-a.h));
const roadBox=r=>{const h=r.width/2;return{x:Math.min(r.x1,r.x2)-(r.y1===r.y2?0:h),y:Math.min(r.y1,r.y2)-(r.x1===r.x2?0:h),w:Math.abs(r.x2-r.x1)+(r.y1===r.y2?0:2*h),h:Math.abs(r.y2-r.y1)+(r.x1===r.x2?0:2*h)};};
// Relevé d'une campagne au plan métrique en cours.
function audit(g){
 const plan=g.exploration125.plan,body=n=>{const b=g.fieldcraft.reserveRect(n);return{x:b.l,y:b.t,w:b.r-b.l,h:b.b-b.t};};
 const nodes=g.world.nodes.filter(n=>!n.depleted&&!n.__exploration125Loot).map(n=>({n,b:n.body202||n.sceneryKind?body(n):{x:n.x-n.radius,y:n.y-n.radius,w:n.radius*2,h:n.radius*2}}));
 const all=[...plan.roads,...plan.settlements.flatMap(s=>[s.street,s.connector])],ways=all.filter(r=>r.surface!=='concrete').map(roadBox),aprons=all.filter(r=>r.surface==='concrete').map(roadBox);
 const fences=plan.solids.filter(s=>s.kind==='palisade'),shells=[...plan.backyards.map(y=>y.house),...plan.settlements.flatMap(s=>s.buildings)],shell=b=>{const q=X.buildingProjection134(b);return{x:q.l,y:q.roofTop,w:b.w,h:q.b-q.roofTop};};
 const built=[...shells.map(shell),...plan.stations.map(s=>({x:s.x-s.w/2,y:s.y-s.h/2,w:s.w,h:s.h})),...[...g.world.buildings.values()].filter(b=>!b.dead).map(body)];
 const wrecks=X.physicalSolids134(plan).filter(s=>s.kind==='wreck'),benches=plan.solids.filter(s=>s.kind==='terrain-prop'||s.kind==='road-prop'||s.kind==='yard-prop');
 const doors=X.doorPaths219(plan),storey=C.CityGeometry202.presentation.storeyHeightMetres*C.CityGeometry202.presentation.projectedHeightUnitsPerMetre;
 const STOREYS={ruinedHouse:1,ruinedShop:1,warehouseShell:1,guardBooth:1,powerPylon:2,streetLamp:1.5,concreteBarricade:1/3},roofs=nodes.filter(e=>STOREYS[e.n.sceneryKind]).map(e=>{const h=storey*STOREYS[e.n.sceneryKind];return{e,b:{...e.b,y:e.b.y-h,h}};});
 const count=list=>nodes.filter(e=>list.some(b=>hit(e.b,b))).length;
 let pairs=0;for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++)if(hit(nodes[i].b,nodes[j].b))pairs++;
 const corners=X.roadEnds219(plan).map(e=>({x:e.x-e.width/2,y:e.y-e.width/2,w:e.width,h:e.width}));
 const result={chaussee:count(ways),angles:count(corners),parvis:count(aprons),cloture:count(fences),batiment:count(built),epave:count(wrecks),mobilier:count(benches),acces:count(doors),
  murSurVoie:roofs.filter(r=>[...ways,...aprons].some(w=>hit(r.b,w))).length,
  derriereMur:nodes.filter(e=>roofs.some(r=>r.e!==e&&hit(e.b,r.b))).length,entreEux:pairs};
 // Places d'usage : à moins de 3 m d'une voie, d'une ruine, d'un point de service ou d'un poste, selon l'objet.
 const live=k=>nodes.filter(e=>k.includes(e.n.sceneryKind)),near=(e,list,m)=>list.some(b=>b!==e.b&&apart(e.b,b)<=m*U),roads=all.filter(r=>r.surface!=='concrete'&&r.surface!=='dirt').map(roadBox);
 const service=[...plan.stations.map(s=>({x:s.x-s.w/2,y:s.y-s.h/2,w:s.w,h:s.h})),...plan.settlements.flatMap(s=>s.buildings).filter(b=>b.type==='workshop').map(shell),...live(['warehouseShell','tanker','utilityTruck']).map(e=>e.b)],ruins=live(HOUSES).map(e=>e.b),posts=live(['guardBooth','concreteBarricade','tent']).map(e=>e.b);
 const rules=[[[...VEHICLES],e=>near(e,roads,3)],[HOUSES,e=>near(e,roads,4)],[['streetLamp'],e=>near(e,roads,2)],[['waterTank','container'],e=>near(e,service,5)],[['rubble','burntTree'],e=>near(e,ruins,3)],[['guardBooth','concreteBarricade','tent'],e=>near(e,roads,3)||near(e,posts,3)],[['powerPylon'],e=>near(e,roads,3)]];
 const props=nodes.filter(e=>e.n.sceneryKind);let placed=0;const lost={};for(const e of props){const r=rules.find(r=>r[0].includes(e.n.sceneryKind));if(r[1](e))placed++;else lost[e.n.sceneryKind]=(lost[e.n.sceneryKind]||0)+1;}
 return{...result,usage:placed,decor:props.length,lost,marque:g.exploration125.depositLayout?1:0};
}
// Raccords peints : bouts de voie laissés à vif et voies secondaires peintes par-dessus une chaussée.
function joints(plan){
 const {segments}=X.roadPaint136(plan,require('../src/region-roadkit.js')),rank=s=>s.roadClass==='frontage'?0:1,on=(p,s,pad=0)=>{const dx=s.b.x-s.a.x,dy=s.b.y-s.a.y,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((p.x-s.a.x)*dx+(p.y-s.a.y)*dy)/l)):0;return Math.hypot(p.x-s.a.x-t*dx,p.y-s.a.y-t*dy)<=s.width/2+pad;};
 const paved=segments.filter(s=>!s.surfaceColor),size=plan.worldSize/32;let over=0,bare=0;
 segments.forEach((s,i)=>{if(s.surfaceColor&&!s.foot219&&segments.some((o,j)=>paved.includes(o)&&(on(s.a,o)||on(s.b,o))&&(rank(o)<rank(s)||rank(o)===rank(s)&&j<i)))over++;});
 for(const s of segments)for(const p of [s.a,s.b]){if(p.x<=.01||p.y<=.01||p.x>=size-.01||p.y>=size-.01||s.lineCap!=='butt'||s.foot219||s.surfaceColor==='#7c8175')continue;
  const others=segments.filter(o=>o!==s&&!o.foot219&&on(p,o,.02)),dx=s.b.x-s.a.x,dy=s.b.y-s.a.y;
  // À vif : rien au bout, ou seulement le bout d'une voie qui part de côté (angle échancré).
  if(!others.some(o=>o.lineCap==='round'||!(Math.hypot(o.a.x-p.x,o.a.y-p.y)<.02||Math.hypot(o.b.x-p.x,o.b.y-p.y)<.02)||Math.abs(dx*(o.b.y-o.a.y)-dy*(o.b.x-o.a.x))<.01))bare++;}
 return{surChaussee:over,boutsAVif:bare};
}
const before219={generation:11,detailVersion:13,ecologyVersion:1,hydrologyVersion:1,landscape189:'balanced',cityGeometry202:1,explorationGeneration:4,layoutRevision:4};
function start(g,seed,old){if(g.startNew('standard',String(seed),'classic','balanced',true,old?before219:undefined)===false)throw Error('Départ refusé : '+seed);g.campaignIntro132?.skip?.();}
// Carte seule d'une graine, sans relancer une campagne (la région et les sauvegardes coûtent des dizaines de secondes) : même
// monde, mêmes rangements, dans le même ordre que `startNew`. L'égalité avec une vraie campagne est vérifiée par le test.
function lay(g,seed,old){
 const W=g.world.constructor,core=g.core(),world=new W(seed,1);world.add(core);g.world=world;g.exploration125.layoutRevision=4;
 g.exploration125.depositLayout=old?undefined:globalThis.DeadwallBiomeNature219.newLayout(seed,'balanced');
 g.fieldcraft.setup([]);const plan=g.exploration125.plan,fresh=X.createFeaturePlan(seed,4096,4);
 for(const k of Object.keys(plan))if(!(k in fresh))delete plan[k];Object.assign(plan,fresh);globalThis.DeadwallExploration125.ensureRuntimeLoot(g,plan);
}
function sum(rows){const out={cartes:rows.length};for(const r of rows)for(const [k,v]of Object.entries(r))if(typeof v==='number')out[k]=(out[k]||0)+v;else{out[k]??={};for(const [q,n]of Object.entries(v))out[k][q]=(out[k][q]||0)+n;}return out;}
module.exports={audit,joints,start,sum,before219,lay};
if(require.main===module){
 const from=Number(process.argv[2]??1000),many=Number(process.argv[3]??20),old=process.argv[4]==='avant',{bootDocument134}=require('./qa-startup134.cjs'),{g}=bootDocument134(),rows=[];
 const t=Date.now();
 start(g,17117,false);
 for(let seed=from;seed<from+many;seed++){lay(g,seed,old);rows.push({...audit(g),...joints(g.exploration125.plan)});}
 console.log(JSON.stringify({de:from,avant:old,secondes:Math.round((Date.now()-t)/1000),...sum(rows)}));
}
