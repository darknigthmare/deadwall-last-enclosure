'use strict';
// Vraie Terre : climat du lieu (saisons, végétation) et voies ferrées relevées (docs/REAL_EARTH_219.md).
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const C=require('../src/core.js'),City=require('../src/earth-city219.js'),S=require('../src/seasons219.js'),town=require('./helpers/earth-town219.cjs');
let real;const base=town.source(),line=(tags,...p)=>({type:2,tags,parts:[Float64Array.from(p)]});
// Bourg d'essai, plus une voie en surface dans la cité, un tunnel, un métro profond et un pont ferré sur l'étang.
const maps={...base,area:async(frame,box)=>{const a=await base.area(frame,box);a.layers.transportation.push(line({class:'rail',subclass:'rail'},80,-600,80,600),line({class:'rail',subclass:'rail',brunnel:'tunnel'},70,-600,70,600),line({class:'transit',subclass:'subway',layer:-2},60,-600,60,600),line({class:'rail',subclass:'rail',brunnel:'bridge'},-420,240,-260,240));return a;}};
Object.defineProperty(globalThis,'DeadwallEarthSource219',{configurable:true,get:()=>real,set:v=>{real={...v,create:()=>maps};}});
const{bootDocument134}=require('../scripts/qa-startup134.cjs'),{g}=bootDocument134(),E=globalThis.DeadwallEarth219,Region=require('../src/earth-region219.js'),FPS=require('../src/region-fps219.js'),Art=globalThis.DeadwallEarthArt219;
const R=C.EarthRules219,copy=v=>JSON.parse(JSON.stringify(v)),start=async(lat,lon=4)=>{const f=await E.inspect(maps,{lat,lon,name:'Essai'});assert.equal(await g.earth219.start(f,{difficulty:'standard'}),true);return f;};
const at=wave=>{g.wave=wave;return g.seasons219.current();},N=C.Seasons219Rules.assaults,year=()=>[0,1,2,3].map(i=>at(i*N+1));
test.after(()=>E.release());

test('climat : latitude et altitude, les deux hémisphères, partout sur le globe',()=>{
 const id=(lat,h=0)=>City.climate(lat,h).id;
 assert.deepEqual([id(1.3),id(-33.9),id(48.8),id(45.3,2300),id(59.9),id(-54.8),id(69.6),id(85)],['tropical','mild','temperate','cold','cold','temperate','polar','polar']);
 for(let lat=0;lat<=85;lat++){assert.equal(id(lat),id(-lat));assert.ok(City.climate(lat,-400));}
 const known=new Set([...C.BiomeRules135.defs,...C.EcologyRules164.defs].map(d=>d.id));
 for(const c of R.climates.list){for(const[a,b]of Object.entries(c.land))assert.ok(known.has(a)&&known.has(b));assert.equal(c.seasons.length,4);
  for(const s of c.seasons.filter(Boolean)){assert.ok(Object.isFrozen(s.factors)&&s.name&&s.before&&s.effect&&s.prepare);for(const[k,v]of Object.entries(s.factors)){assert.ok(v>=0&&v<=2);assert.ok(C.Seasons219Rules.seasons.some(o=>k in o.factors),k);}}}
});

test('végétation : le même relevé donne des pins au sud, des conifères au nord',()=>{
 const biomes=()=>Uint8Array.from(['deciduous','mixed','meadow','wetland'].map(City.biome)),names=a=>[...a].map(i=>[...C.BiomeRules135.defs,...C.EcologyRules164.defs][i].id);
 assert.deepEqual(names(City.acclimate(biomes(),'mild')),['sandyPine','sandyPine','meadow','wetland']);
 assert.deepEqual(names(City.acclimate(biomes(),'cold')),['conifer','conifer','meadow','wetland']);
 for(const same of ['temperate',null,undefined])assert.deepEqual(City.acclimate(biomes(),same),biomes());
});

test('saisons : jamais de gel sous les tropiques, deux saisons de gel près du pôle, rien de changé ailleurs',async()=>{
 await start(1.35,103.8);let y=year();assert.equal(g.earth219.climate().id,'tropical');assert.ok(y.every(s=>s.id!=='winter'&&s.factors.open===undefined));assert.deepEqual(y.map(s=>s.name),['Saison des pluies','Saison sèche','Saison des pluies','Saison sèche']);
 assert.equal(g.seasons219.riverFrozen(),false);assert.equal(g.seasons219.factor('fire'),1.5);assert.match(JSON.stringify(g.seasons219.overview()),/gel n’arrête jamais/);
 await start(69.6,18.9);y=year();assert.deepEqual(y.map(s=>s.id),['spring','spring','winter','winter']);assert.equal(g.seasons219.riverFrozen(),true);
 const saved=copy((g.wave=1,g.serialize()));assert.equal(saved.expansions127.modules.earth219.climate,'polar');E.release();assert.equal(g.restoreSave(saved),true);assert.equal(at(N*2+1).name,'Hiver précoce');
 await start(48.85,2.35);assert.deepEqual(year(),C.Seasons219Rules.seasons.slice());
 g.wave=1;g.startNew('standard','42');assert.equal(g.earth219.climate(),null);assert.deepEqual(year(),C.Seasons219Rules.seasons.slice());g.wave=1;
});

test('campagne commencée avant les climats : reprise sans climat, sans rail, saisons ordinaires',async()=>{
 await start(1.35,103.8);const old=copy(g.serialize()),e=old.expansions127.modules.earth219;delete e.climate;delete e.city.rails;E.release();
 assert.equal(g.restoreSave(old),true);assert.equal(g.earth219.climate(),null);assert.equal(at(N*3+1).id,'winter');g.wave=1;
 assert.equal('climate'in g.serialize().expansions127.modules.earth219,false);
 const area=await maps.area(null,{x:-552,y:-552,size:1104}),before=Region.survey(area,0,0),after=Region.survey(area,0,0,'temperate');
 assert.equal(before.rails,undefined);assert.equal(before.biomes,after.biomes);assert.ok(after.rails.length);
 for(const bad of ['lune',null,3]){const s=copy(old);s.expansions127.modules.earth219.climate=bad;assert.throws(()=>g.restoreSave(s),/Climat/);}
 for(const rails of [{},[[1,2,3]],[[0,0,1,99999]],[[0,0,1,.5]]]){const s=copy(old);s.expansions127.modules.earth219.city.rails=rails;assert.throws(()=>g.restoreSave(s),/Relevé de cité/);}
});

test('rail : seules les voies de surface sont relevées, sauvegardées et peintes ; un pont ferré se passe à pied',async()=>{
 const f=await start(44.72,4.16),rails=f.survey.rails,shift=f.moved;assert.ok(rails.length>=20&&rails.length<=R.rails.most,shift+' m, '+rails.length);
 // Une seule des trois lignes de la cité est en surface : tous ses tronçons partagent la même abscisse.
 assert.equal(new Set(rails.map(q=>q[0])).size,1);assert.ok(rails.every(q=>Math.hypot(q[2]-q[0],q[3]-q[1])<=R.rails.cut*10+2));
 assert.deepEqual(E.decode(copy(f.state.city)).rails,rails);
 const area=await maps.area(null,{x:-552,y:-552,size:1104}),wet=climate=>{const c=Region.canton(Region.survey(area,0,0,climate),7),i=Math.floor((240+512)/2)*c.fabric.size+Math.floor((-340+512)/2);return c.fabric.raster[i]&Region.WET;};
 assert.ok(wet(null));assert.equal(wet('temperate'),0);
 const before=JSON.stringify(g.serialize().resources),entries=Art.cityEntries(g,null);assert.equal(entries.filter(e=>e.id===218999999).length,1);
 let strokes=0;const c=new Proxy({},{get:(_,k)=>k==='stroke'?()=>{strokes++;}:()=>null,set:()=>true});entries.find(e=>e.id===218999999).draw(c);assert.equal(strokes,5);
 const boxes=Art.fpsBoxes(g,{elevation:()=>2}).filter(b=>b.box.h===R.rails.ballast||b.box.h===R.rails.head);assert.equal(boxes.length,rails.length*3);assert.ok(boxes.every(b=>[...Object.values(b.box),...Object.values(b.pose)].every(Number.isFinite)));
assert.equal(JSON.stringify(g.serialize().resources),before);
});

test('rail à la première personne : ballast et rails dans les volumes de la région, triangles finis',async()=>{
 const area=await maps.area(null,{x:-552,y:-552,size:1104}),c=Region.canton(Region.survey(area,0,0,'temperate'),7),bare=Region.canton(Region.survey(area,0,0),7);
 const chunk=k=>FPS.chunk({cantonsIn:()=>[k]},k,Math.floor((c.bounds.x+592)/R.view.chunk),Math.floor((c.bounds.y+300)/R.view.chunk)),v=chunk(c);
 assert.ok(v.n>chunk(bare).n+R.view.chunk/R.rails.pitch*.8);assert.ok(v.data.every(Number.isFinite));
});
test('219 soleil du lieu : hauteur de midi selon la latitude et la saison, au nord dans l’hémisphère sud ; affichage seul',()=>{
 const A=require('../src/atmosphere219.js'),deg=v=>Math.asin(v)*180/Math.PI,high=(lat,turn)=>deg(A.noon(lat,turn)[1]);
 for(const [lat,turn,want] of [[48.85,0,41.15],[48.85,1,64.55],[48.85,3,17.75],[0,0,90],[1.3,1,67.9],[-33.9,1,79.5],[-33.9,3,32.7],[69.6,1,43.8]])assert.ok(Math.abs(high(lat,turn)-want)<.01,lat+' '+turn+' : '+high(lat,turn));
 assert.equal(Math.round(high(69.6,3)),C.Atmosphere219Rules.sun.lowest,'nuit polaire : soleil rasant, jamais absent');
 assert.ok(A.noon(48.85,1)[0]>0&&A.noon(-33.9,1)[0]<0,'midi au sud à Paris, au nord au Cap');assert.ok(A.noon(1.3,1)[0]<0,'été équatorial : soleil au nord');
 const at=(lat,turn,dayClock)=>A.sample({seed:7,elapsed:20,fronts:true,dayClock,...(lat===null?{}:{noon:A.noon(lat,turn)})});
 for(let lat=-80;lat<=80;lat+=8)for(let turn=0;turn<4;turn++)for(let i=0;i<48;i++){const a=at(lat,turn,i/48),b=at(null,0,i/48);
  assert.ok(Math.abs(Math.hypot(...a.sun)-1)<1e-9);assert.ok(a.light[2]>=-1e-9);if(Math.abs(b.sun[2])>1e-9)assert.equal(a.isSun,b.isSun,'lever et coucher aux heures de la partie');}
 for(let lat=-80;lat<=80;lat+=8)for(let turn=0;turn<4;turn++)assert.ok(at(lat,turn,.5).day>.99,'midi clair partout');
 // Le rang vient du calendrier, pas du nom de la saison ; hors vraie Terre, le ciel est inchangé.
 const g={world:{seed:7},elapsed:20,dayClock:.5,weather:0,settings:{},weather193:{active:()=>true},seasons219:{current:()=>null,turn:()=>3}};
 assert.deepEqual(A.read(g).sun,at(null,0,.5).sun);assert.deepEqual(A.read({...g,earth219:{place:()=>null}}).sun,at(null,0,.5).sun);assert.deepEqual(A.read({...g,earth219:{place:()=>({lat:48.85})}}).sun,at(48.85,3,.5).sun);
});
