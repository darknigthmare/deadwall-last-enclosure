'use strict';
// Vraie Terre (docs/REAL_EARTH_219.md) : cité et cantons relevés, départ, sauvegarde, reprise sans connexion, région qui se complète
// au fil des sorties, et campagnes ordinaires inchangées.
const test=require('node:test'),assert=require('node:assert/strict');
const town=require('./helpers/earth-town219.cjs'),{bootDocument134}=require('../scripts/qa-startup134.cjs');
const maps=town.source();let made=0,real;
Object.defineProperty(globalThis,'DeadwallEarthSource219',{configurable:true,get:()=>real,set:v=>{real={...v,create:()=>{made++;return maps;}};}});
const{g,doc}=bootDocument134();
const C=globalThis.DeadwallCore,E=globalThis.DeadwallEarth219,City=globalThis.DeadwallEarthCity219,Region=globalThis.DeadwallEarthRegion219,Art=globalThis.DeadwallEarthArt219,Gen=globalThis.DeadwallWorldCantonGen217,Save=globalThis.DeadwallSave,S=192,MID=S/2*S+S/2;
const copy=v=>JSON.parse(JSON.stringify(v)),steps=n=>{for(let i=0;i<n;i++)g.update(.1);},turn=()=>new Promise(r=>setImmediate(r));
const PLACE={lat:44.7236,lon:4.165,name:'Bourg d’essai'};

test('campagne ordinaire : aucun lieu, aucune demande aux cartes, forme inactive dans la sauvegarde',()=>{
 g.startNew('standard','17117');g.campaignIntro132?.skip?.();steps(20);
 assert.equal(g.earth219.active(),false);assert.equal(g.world.terrain217,null);assert.equal(made,0);assert.deepEqual(copy(g.serialize().expansions127.modules.earth219),copy(E.initial()));
 assert.equal(Art.cityEntries(g).length,0);assert.equal(E.record(),null);
});
test('même lieu, même graine ; un mètre plus loin, un autre monde',()=>{
 assert.equal(E.seedOf(48.8537,2.3483),E.seedOf(48.8537,2.3483));assert.notEqual(E.seedOf(48.8537,2.3483),E.seedOf(48.85371,2.3483));
});
let found;
test('relevé : refuge à sec et dégagé, vraies rues et vrais bâtiments, relief réel',async()=>{
 found=await E.inspect(maps,PLACE);const s=found.survey,l=found.local;
 assert.equal(found.place.name,PLACE.name);assert.ok(found.moved<400);assert.ok(s.buildings.length>=1);
 for(let i=0;i<S*S;i++){const d=Math.hypot(i%S+.5-S/2,Math.floor(i/S)+.5-S/2);if(d<C.EarthRules219.site.clear)assert.equal(s.built[i],0);if(d<C.EarthRules219.site.flat)assert.equal(s.levels[i],s.levels[MID]);assert.ok(!(s.built[i]&&s.roads[i]),'aucun mur sur une rue');}
 assert.ok(s.roads.some(Boolean));assert.ok(l.accesses.length>=2,'les rues sortent de la cité');assert.equal(l.built.reduce((a,b)=>a+b,0)>100,true);
 const e=E.encode(s),d=E.decode(copy(e));for(const k of ['levels','biomes','water','roads','passes','owner','built'])assert.deepEqual(d[k],s[k],k);assert.deepEqual(d.buildings.map(b=>b.height),s.buildings.map(b=>b.height));
});
test('en pleine mer, le refuge est refusé avec une phrase claire',async()=>{
 const sea={...maps,area:async(f,box)=>({edition:'x',box,layers:{water:[{type:3,tags:{class:'ocean'},parts:[Float64Array.of(-2000,-2000,2000,-2000,2000,2000,-2000,2000,-2000,-2000)]}]},altitude:()=>0,pixel:2})};
 await assert.rejects(E.inspect(sea,PLACE),/choisissez un point sur la terre/);
});
test('départ : cité posée sur le lieu, gisements hors des murs, bâtiments solides et opaques',async()=>{
 const steps0=[];assert.equal(await g.earth219.start(found,{difficulty:'standard'},(t,v)=>steps0.push(v)),true);g.campaignIntro132?.skip?.();
 assert.equal(steps0.at(-1),1);assert.equal(g.earth219.active(),true);assert.equal(g.world.seed,found.seed);const t=g.world.terrain217;assert.deepEqual(Array.from(t.built),Array.from(found.survey.built));
 for(const n of g.world.nodes)assert.equal(t.built[Math.floor(n.y/32)*S+Math.floor(n.x/32)],0,'gisement '+n.id);
 const i=t.built.indexOf(1),x=(i%S+.5)*32,y=(Math.floor(i/S)+.5)*32;assert.equal(g.world.reach217(x,y),false);assert.equal(g.friendlyPositionClear(g.player,x,y),false);assert.equal(g.world.placement(C.BUILDINGS.workshop||Object.values(C.BUILDINGS).find(b=>b.size&&b.id!=='core'),i%S,Math.floor(i/S),0).valid,false);
 assert.equal(Art.cityEntries(g).length,found.survey.buildings.length);assert.match(JSON.stringify(g.earth219.overview()),/Bourg d’essai/);
});
test('région : les cantons viennent du relevé, un canton non relevé est fermé',()=>{
 const w=g.frontier.world(),r=E.record();assert.equal(w.generation,12);const a=Gen.generate(r.seed,1,0);assert.ok(a.fabric&&!a.fabric.unknown);assert.ok(a.fabric.buildings.length>20);assert.ok(a.sites.some(s=>s.real?.type==='pharmacy'));
 assert.ok(a.sites.every(s=>s.real?.name!=='Cabinet privé'),'jamais le nom d’un cabinet');
 const far=Gen.generate(r.seed,30,0);assert.equal(far.fabric.unknown,true);assert.equal(w.blocked(30*1024+500,500,.4,0),true);
 // Une rue relie deux cantons sans rupture à la couture.
 assert.ok(w.route({x:562,y:500},{x:1282,y:562}),'trajet par les vraies rues');
 const b=a.fabric.buildings.find(b=>b.own&&!b.site),p=b.parts[0];let x=0,y=0;for(let i=0;i<8;i+=2){x+=p[i]/4;y+=p[i+1]/4;}assert.equal(w.blocked(1024+x,y,.4,0),true,'un vrai bâtiment arrête la marche');
});
test('sauvegarde et reprise sans connexion ; une sauvegarde abîmée est refusée',()=>{
 const raw=copy(g.serialize()),text=JSON.stringify(raw);assert.ok(text.length<Save.MAX_FILE_BYTES/10);const nodes=g.world.nodes.map(n=>[n.id,n.x,n.y]);
 g.startNew('standard','17117');g.campaignIntro132?.skip?.();assert.equal(g.earth219.active(),false);assert.equal(g.world.terrain217,null);
 const before=maps.asked.length;assert.notEqual(g.restoreSave(Save.parse(text)),false);assert.equal(g.earth219.active(),true);assert.equal(maps.asked.length,before,'la reprise ne demande rien aux cartes');
 assert.deepEqual(g.world.nodes.map(n=>[n.id,n.x,n.y]),nodes);assert.deepEqual(Array.from(g.world.terrain217.built),Array.from(found.survey.built));
 for(const spoil of [m=>{m.place.lat=12;},m=>{m.city.grids.levels='AAAA';},m=>{m.city.buildings.length=0;},m=>{m.extra=1;},m=>{m.sites={P0001:[]};}]){const bad=copy(raw);spoil(bad.expansions127.modules.earth219);assert.throws(()=>Save.validate(bad));}
 assert.equal(g.earth219.active(),true);assert.equal(E.record().seed,found.seed,'un refus garde le lieu en cours');
});
test('la partie avance : la couronne voisine se relève seule et le monde régional se complète',async()=>{
 // Reprise : aucun canton en mémoire, tout se redemande.
 g.paused=false;const r=E.record();for(let i=0;i<60&&(r.packs.size<25||g.earth219.pending());i++){g.update(.5);await turn();await g.earth219.settled();}
 assert.ok(r.packs.size>=25,'cinq cantons sur cinq : '+r.packs.size);g.update(.5);g.update(.5);const w=g.frontier.world();assert.ok(w.placesOf(0,0).length>0);assert.ok(!Gen.generate(r.seed,2,2).fabric.unknown);
});
test('une vague se joue sur un vrai lieu ; la sauvegarde passe à chaque phase, rôdeurs compris',()=>{
 const core=g.core(),t=g.world.terrain217,seen=new Set();let peak=0;g.phaseTime=.1;
 for(let i=0;i<400&&g.wave<2;i++){g.player.health=100;core.health=core.maxHealth;g.update(.3);peak=Math.max(peak,g.zombies.length);
  for(const z of g.zombies)assert.equal(t.built[Math.floor(z.y/32)*S+Math.floor(z.x/32)]||0,0,'aucun zombie dans un mur');
  if(g.phase!=='calm'&&!seen.has(g.phase)){seen.add(g.phase);if(g.phase==='assault')g.phaseTime=0;Save.validate(copy(g.serialize()));}
  // Toute la vague est entrée : un rôdeur de plus ne rend pas la sauvegarde invalide.
  if(g.phase==='assault'&&!g.spawnQueue.length&&!seen.has('entrée')&&i>80){seen.add('entrée');g.spawnZombie('walker');g.spawnZombie('walker');Save.validate(copy(g.serialize()));for(const z of g.zombies)z.health=0,z.dead=true;}}
 assert.ok(peak>5,'la horde est arrivée : '+peak);assert.ok(seen.has('entrée')&&seen.has('aftermath'),[...seen].join());
});
test('la même carte rejouée garde le lieu ; une nouvelle partie ordinaire le quitte',()=>{
 const r=E.record();assert.notEqual(g.replayCurrentMap(),false);g.campaignIntro132?.skip?.();assert.equal(g.earth219.active(),true);assert.ok(E.record()===r,'même relevé, cantons compris');assert.equal(g.world.seed,found.seed);
 // Un départ refusé ne débranche rien ; un départ ordinaire rend les générateurs.
 assert.equal(g.startNew('standard','17117','classic','classic',true,{generation:12},true),false);assert.ok(E.record()===r);
 g.startNew('standard','17117');assert.equal(g.earth219.active(),false);assert.ok(E.record()===null,'plus aucun lieu');assert.equal(Gen.generate(17117,0,0).fabric,undefined);
});
test('l’écran de choix s’ouvre du menu, au clavier comme à la souris',()=>{
 assert.ok(doc.getElementById('earthButton219'));const M=globalThis.DeadwallEarthMap219;for(const[,lat,lon]of M.IDEAS){const p=M.project(lat,lon),q=M.locate(p.x,p.y);assert.ok(Math.abs(q.lat-lat)<1e-9&&Math.abs(q.lon-lon)<1e-9);}
});

test('à pied : ruelles et passerelles relevées, trottoirs omis, vieilles campagnes inchangées',async()=>{
 const City=globalThis.DeadwallEarthCity219,Region=globalThis.DeadwallEarthRegion219,way=(tags,...p)=>({type:2,tags,parts:[Float64Array.from(p)]});
 const list=[way({class:'minor'},-400,0,400,0),way({class:'path',subclass:'footway'},-400,6,400,6),way({class:'path',subclass:'pedestrian'},-400,8,400,8),way({class:'path',subclass:'path'},-400,200,400,200),way({class:'path',subclass:'footway',brunnel:'tunnel'},0,250,50,250),
  way({class:'path',subclass:'platform'},0,300,50,300),way({class:'path',subclass:'footway',brunnel:'bridge'},100,60,100,160)],area={box:{x:-512,y:-512,size:1024},altitude:()=>50,layers:{transportation:list,water:[{type:3,tags:{class:'river'},parts:[Float64Array.of(-500,80,500,80,500,140,-500,140,-500,80)]}]}};
 const more=City.foot(area),added=more.layers.transportation.slice(list.length).map(f=>f.tags.class+':'+f.tags.subclass+':'+(f.tags.brunnel||''));assert.deepEqual(added,['promenade:pedestrian:','trail:path:','trail:footway:bridge']);assert.equal(list.length,7);assert.equal(area.layers.transportation,list,'le cache des cartes reste intact');
 const cell=(a,x,y)=>{const c=Region.canton(Region.survey(a,0,0,'temperate'),7);return c.fabric.raster[Math.floor((y+512)/2)*c.fabric.size+Math.floor((x+512)/2)]&Region.WALK;};assert.ok(cell(area,100,110)&Region.WET);assert.equal(cell(more,100,110),0,'le canal se passe par la passerelle');assert.ok(cell(more,130,110)&Region.WET);
 const bare={altitude:()=>0,layers:{}};assert.equal(City.foot(bare),bare);
 const Earth=globalThis.DeadwallEarth219,s=(await g.earth219.inspect({lat:44.7236,lon:4.165,name:'Bourg d’essai'})).state;assert.equal(s.ways,true);const old=JSON.parse(JSON.stringify(s));delete old.ways;assert.ok(Earth.validate(old));assert.throws(()=>Earth.validate({...s,ways:1}));
});

test('cité : un pont franchit un lac, avec garde-corps, tablier bombé et eau dessous',()=>{
 const F=require('../src/terrain-fps217.js'),T=C.TILE,Q=C.EarthRules219.bridges.city,way=(tags,...p)=>({type:2,tags,parts:[Float64Array.from(p)]});
 const area=(tags,kind='lake')=>({altitude:()=>50,layers:{transportation:[way({class:'minor'},20,-90,20,30),way({class:'minor',...tags},20,30,20,50),way({class:'minor'},20,50,20,90)],water:[{type:3,tags:{class:kind},parts:[Float64Array.of(-200,31,200,31,200,49,-200,49,-200,31)]}]}});
 const at=(x,y)=>Math.floor(y+S/2)*S+Math.floor(x+S/2),far=l=>{const seen=new Set([at(0,0)]),q=[at(0,0)],shut=i=>l.water[i]===1||l.water[i]===2||l.water[i]===3&&!l.roads[i];for(let n=0;n<q.length;n++)for(const j of [q[n]-1,q[n]+1,q[n]-S,q[n]+S])if(j>=0&&j<S*S&&!seen.has(j)&&!shut(j)){seen.add(j);q.push(j);}return seen.has(at(20,60));};
 // Sans la marque de pont, la rue reste coupée : jamais un gué inventé sur un lac.
 const dam=City.survey(area({}),45);assert.equal(far(dam),false);assert.equal(dam.parapets.length,0);
 for(const kind of ['lake','ocean','river'])assert.equal(far(City.survey(area({brunnel:'bridge'},kind),45)),true,kind);
 const s=City.survey(area({brunnel:'bridge'}),45),l=City.local(s,7);assert.equal(l.sides.south.status,'passage');assert.equal(l.sides.south.passages[0].kind,'pont','la horde du sud passe par le pont');
 const p=l.sides.south.passages[0];assert.ok(Math.abs(p.x-S/2-20)<4&&p.y-S/2>30&&p.y-S/2<50,p.x+','+p.y);assert.equal(City.local({...s,parapets:[]},7).sides.south.passages[0].kind,'goulet','une cité plus ancienne garde son relevé');
 assert.ok(s.parapets.length>=16&&s.parapets.length<=24,String(s.parapets.length));assert.ok(s.parapets.every(q=>Math.abs(q[0]/10-S/2-20)>2&&q.every(Number.isInteger)));
 // Sauvegarde : relu à l'identique ; absent d'une ancienne cité ; refusé s'il est abîmé.
 const e=copy(E.encode(s));assert.deepEqual(E.decode(e).parapets,s.parapets);delete e.parapets;assert.deepEqual(E.decode(e).parapets,[]);
 const state=v=>({...copy(found.state),city:{...copy(E.encode(s)),parapets:v}});assert.ok(E.validate(state(s.parapets)));for(const v of [{},[[1,2,3]],[[0,0,1,99999]],Array(Q.most+1).fill([1,1,2,2])])assert.throws(()=>E.validate(state(v)),/Relevé de cité/);
 // Première personne : à fleur de rive, plus haut au milieu, faces suspendues, eau peinte sous le tablier.
 const world={terrain217:{seed:7,tiles:S,gentle:true,levels:l.levels,water:l.water,roads:l.roads,kinds:l.kinds,passes:l.passes,built:l.built}},z=(x,y)=>F.elevation(world,(x+S/2)*T,(y+S/2)*T),bank=z(20,30.5),top=z(20,40);
 assert.ok(Math.abs(z(20,31.01)-bank)<.05,'aucune marche à la rive');assert.ok(top-bank>.5&&top-bank<=Q.hump+.01,String(top-bank));assert.ok(z(0,40)<bank);
 for(let y=31.05;y<49;y+=.25)assert.ok(Math.abs(z(20,y+.25)-z(20,y))<.12,'pente douce à '+y);
 const m=F.mesh(world),quads=m.length/36;assert.equal(m.hung.length,quads);let under=0;for(let i=0;i<quads;i++){const d=m.data.subarray(i*36,i*36+36),x=(d[0]+d[12])/2-S/2,y=(d[1]+d[13])/2-S/2;if(m.hung[i])assert.ok(y>30.9&&y<49.1&&x>16&&x<24);else if(Math.abs(x-20)<1&&y>32&&y<48&&d[2]===d[14]&&d[2]<bank)under++;}assert.ok(under>=16,'eau sous le tablier : '+under);
 const flat={terrain217:{...world.terrain217,roads:new Uint8Array(S*S)}};assert.equal(F.mesh(flat).hung,undefined);
});
