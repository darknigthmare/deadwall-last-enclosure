'use strict';
// Carte de D-17 (GAME_BIBLE §7.13) : raccords des voies (dessin, toutes campagnes) et places d'usage du décor (campagnes neuves
// au plan métrique, marque `exploration125.depositLayout`). Mesure large : scripts/audit-city-layout219.cjs.
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../src/core.js'),X=require('../src/exploration-125.js'),Art=require('../src/art.js'),A=require('../scripts/audit-city-layout219.cjs'),{bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.CityLayout219Rules,copy=v=>JSON.parse(JSON.stringify(v)),CLEAN=['chaussee','angles','parvis','cloture','batiment','epave','mobilier','acces','murSurVoie','derriereMur','entreEux'];
const places=g=>g.world.nodes.map(n=>[n.id,n.x,n.y,Boolean(n.depleted)]),stock=g=>g.world.nodes.map(n=>[n.id,n.type,n.sceneryKind||'',n.amount,n.maxAmount,Boolean(n.depleted)]);

test('219 carte : règles gelées ; hauteurs du décor égales à celles que dessine l’art',()=>{
 assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.beside)&&Object.isFrozen(R.storeys));
 const p=C.CityGeometry202.presentation,storey=p.storeyHeightMetres*p.projectedHeightUnitsPerMetre;
 for(const kind of Object.keys(C.SCENERY_DEFS)){const f=Art.metricSceneryFrame202?.({metric202:1,id:1,x:100,y:100,sceneryKind:kind,body202:{w:40,h:40}});if(f)assert.equal(f.rise,storey*(R.storeys[kind]||0),kind);}
 assert.equal(typeof Art.metricSceneryFrame202,'function');
});

test('219 carte : aucune voie secondaire par-dessus une chaussée ni bout à vif, plan intact',()=>{
 for(const revision of [3,4])for(const seed of [42,17117,84329,2001]){
  const plan=X.createFeaturePlan(seed,4096,revision),before=JSON.stringify(plan),r=A.joints(plan);
  assert.deepEqual(r,{surChaussee:0,boutsAVif:0},revision+':'+seed);assert.equal(JSON.stringify(plan),before);
  const ends=X.roadEnds219(plan).filter(e=>e.kind==='turn');assert.ok(ends.length>0);for(const e of ends)assert.ok(e.width>e.road.width);
  for(const path of X.doorPaths219(plan))assert.ok(plan.settlements.some(s=>{const y=s.street.y1,h=s.street.width/2;return Math.abs(path.y+path.h-(y-h))<.01||Math.abs(path.y-(y+h))<.01;}),'une allée finit au bord de sa rue');
 }
});

test('219 carte : décor et gisements à leur place, mêmes stocks, reprise fidèle, carte sans marque intacte',{timeout:900000},()=>{
 const {g}=bootDocument134();A.start(g,42,false);assert.ok(g.exploration125.depositLayout);
 const real=places(g),row=A.audit(g);for(const k of CLEAN)assert.equal(row[k],0,k);assert.ok(row.usage>=row.decor*.8,row.usage+'/'+row.decor);
 const save=copy(g.serialize());assert.equal(g.restoreSave(copy(save)),true);assert.deepEqual(places(g),real,'la reprise ne range rien à nouveau');
 A.lay(g,42,false);assert.deepEqual(places(g),real,'l’outil d’audit pose la même carte qu’une campagne');const stocks=stock(g);
 A.lay(g,42,true);const old=places(g);assert.equal(g.exploration125.depositLayout,undefined);assert.deepEqual(stock(g),stocks,'mêmes pièces, mêmes quantités');assert.notDeepEqual(old,real);
 for(const seed of [84329,2001]){A.lay(g,seed,false);const r=A.audit(g);if(r.marque)for(const k of CLEAN)assert.equal(r[k],0,seed+' '+k);}
 // Carte qui refuserait un amas : décor et gisements retrouvent la carte sans marque, au bit près.
 const own=globalThis.DeadwallBiomeNature219;globalThis.DeadwallBiomeNature219={...own,group:(layout,nodes)=>{for(const n of nodes)n.x=n.y=500;return false;}};
 try{A.lay(g,42,false);}finally{globalThis.DeadwallBiomeNature219=own;}
 assert.equal(g.exploration125.depositLayout,undefined);assert.deepEqual(places(g),old);
});

test('219 carte : la vue FPS pose les mêmes voies au sol, la chaussée au-dessus des dessertes',()=>{
 const {g}=bootDocument134();A.start(g,42,false);globalThis.DeadwallRoadKit??=require('../src/region-roadkit.js');
 const F=globalThis.DeadwallExploration125,list=F.fpsRoads219(g),{segments}=F.roadPaint136(g.exploration125.plan,globalThis.DeadwallRoadKit);
 assert.equal(list.length,segments.length);assert.equal(F.fpsRoads219(g),list,'liste gardée par plan');
 list.forEach((d,i)=>{const s=segments[i],b=d.box;for(const p of [s.a,s.b])assert.ok(p.x>=b.x-.01&&p.x<=b.x+b.w+.01&&p.y>=b.y-.01&&p.y<=b.y+b.h+.01,s.id);assert.ok(b.d<=.06&&d.tint.every(Number.isFinite));});
 assert.ok(Math.max(...list.filter((d,i)=>segments[i].roadClass==='frontage').map(d=>d.box.d))<Math.min(...list.filter((d,i)=>segments[i].roadClass!=='frontage').map(d=>d.box.d)));
});
