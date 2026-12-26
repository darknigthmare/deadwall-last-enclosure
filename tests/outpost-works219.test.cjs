'use strict';
// Avant-poste fortifié et eau par la route (K37) : src/outposts217.js, src/roads219.js, src/city-water219.js, src/husbandry191.js.
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../src/core.js'),M=require('../src/outposts217.js'),RM=require('../src/roads219.js'),{bootDocument134}=require('../scripts/qa-startup134.cjs'),{prepare}=require('./helpers/city-content150.cjs');
const R=C.Outposts217Rules,LAND=R.terrain,TRIP=C.Roads219Rules.trip,HAUL=C.CityWater219Rules.haul;
const copy=v=>JSON.parse(JSON.stringify(v)),near=(a,b,m,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,(m||'')+' : '+a+' ≠ '+b);
const mods=g=>g.serialize().expansions127.modules,saved=g=>mods(g).outposts217,post=g=>saved(g).posts[0],trips=g=>mods(g).roads219.trips||[];
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
const edit=(g,fn)=>{const d=copy(g.serialize());fn(d,d.expansions127.modules);assert.equal(g.restoreSave(d),true);g.paused=false;g.activeOverlay=null;};
const refused=(g,fn)=>{const d=copy(g.serialize());fn(d.expansions127.modules,d);try{return g.restoreSave(d)===false;}catch{return true;}};
const ring=(c,r,n=12)=>Array.from({length:n},(_,i)=>({x:c.x+Math.cos(i*2*Math.PI/n)*r,y:c.y+Math.sin(i*2*Math.PI/n)*r}));
function goOut(g,points){const base=JSON.stringify(g.serialize());for(const q of points){const d=JSON.parse(base);Object.assign(d.frontier,{active:true,anchor:{x:d.player.x,y:d.player.y},x:q.x,y:q.y,z:0,inside:null});try{if(g.restoreSave(d)!==false&&g.frontier.active())return q;}catch{/* point refusé */}}return null;}
const beside=(g,s)=>goOut(g,[30,45,60,75].flatMap(r=>ring(s,r+Math.max(s.w,s.h)/2))),away=(g,s)=>goOut(g,[600,700,850].flatMap(r=>ring(s,r)));
const site=(g,id)=>g.frontier.world().pois.find(p=>p.id===id);
function horde(g,at,count){const d=g.serialize(),E=d.worldEvolution,id='W'+String(E.serial).padStart(4,'0');E.groups.push({id,kind:'migrating',count,lost:0,wound:0,fallen:[],injuries:{},contacts:{},x:at.x,y:at.y,a:0,seen:false});E.serial++;assert.equal(g.restoreSave(d),true);return id;}
// Avant-poste tenu, au lieu infesté le plus proche qui convient, vidé par une sauvegarde validée.
function held(fits=()=>true){
 const {g}=bootDocument134();g.startNew('standard','17117');g.campaignIntro132?.skip?.();const w=g.frontier.world(),marks=new Set(g.remarkable217.list().map(v=>v.id));
 const p=w.pois.filter(q=>q.occupation==='infected'&&!marks.has(q.id)&&w.threatCount(q)>0).sort((a,b)=>Math.hypot(a.x-w.home.x,a.y-w.home.y)-Math.hypot(b.x-w.home.x,b.y-w.home.y)).find(q=>fits(g,q));assert.ok(p);
 edit(g,d=>{d.urban.peakScore=C.CITY_TIERS[R.startAge].requiredScore;d.urban.progression151={version:1,age:R.startAge};d.frontier.seen=[...new Set([...d.frontier.seen,p.id])];const n=w.threatCount(p);for(let i=0;i<n;i++)d.frontier.enemies[p.id+':e'+i]=0;d.frontier.kills=Object.values(d.frontier.enemies).filter(h=>h===0).length;});
 const core=g.core();for(let i=0;i<R.garrison+1;i++)assert.ok(g.createProtectedSurvivor('soldier',core.x-60+i*18,core.y+80));g.refreshMetrics(true);
 Object.assign(g.resources,{wood:200,scrap:200,stone:100,food:300,fuel:100,ammo:200});assert.equal(g.outposts217.found(p.id).ok,true,g.outposts217.foundQuote(p.id).reason);return{g,p,O:g.outposts217};
}
const wet=(g,p)=>g.outposts217.freshAt(p.id)<Infinity;
// Un pas de vague de plus, sans consommer l'économie de la cité.
const nextWave=g=>{g.phase='calm';g.wave++;g.outposts217.tick(.25);},drive=(g,s)=>{for(let i=0;i<s;i++)g.roads219.tick(1);};

test('avant-poste fortifié : fossé puis talus, sur place, payés au dépôt, faits par la garnison ravitaillée',()=>{
 assert.ok(Object.isFrozen(LAND)&&Object.isFrozen(LAND.ditch)&&LAND.ditch.hold>0&&LAND.bank.hold>0);
 const {g,p,O}=held(),notes=watch(g),plain=O.posts()[0].defence??null,holds=()=>Number(/Tient contre une migration de (\d+)/.exec(O.overview().rows.find(r=>r.label===O.posts()[0].name).value)[1]),base=holds();
 assert.equal(Object.hasOwn(post(g),'terrain'),false,'rien tant que rien n’est commandé');assert.match(O.terrainQuote(p.id).reason,/sur place/);assert.ok(beside(g,site(g,p.id)));
 const before={...g.resources};assert.equal(O.actions().find(a=>a.id==='terrain-'+p.id).run().ok,true);for(const k of C.RESOURCE_KEYS)near(before[k]-g.resources[k],LAND.ditch.cost[k]||0,k);
 assert.match(O.terrainQuote(p.id).reason,/Chantier en cours : fossé/);assert.match(O.rankQuote(p.id).reason,/Chantier en cours/,'un seul chantier');g.phase='assault';
 O.tick(LAND.ditch.seconds/2);near(post(g).terrain.ditch,LAND.ditch.seconds/2);assert.equal(holds(),base,'inachevé, il ne sert pas');edit(g,()=>{});near(post(g).terrain.ditch,LAND.ditch.seconds/2);
 // Sans ravitaillement, personne ne creuse.
 edit(g,(d,m)=>{m.outposts217.posts[0].note='unfed';});g.phase='assault';O.tick(10);near(post(g).terrain.ditch,LAND.ditch.seconds/2);edit(g,(d,m)=>{m.outposts217.posts[0].note='held';});g.phase='assault';
 O.tick(LAND.ditch.seconds);assert.equal(post(g).terrain.ditch,0);assert.equal(holds(),Math.round(base*(1+LAND.ditch.hold)));
 assert.equal(O.earthwork(p.id).ok,true,O.terrainQuote(p.id).reason);O.tick(LAND.bank.seconds+1);assert.equal(holds(),Math.round(base*(1+LAND.ditch.hold+LAND.bank.hold)));assert.match(O.terrainQuote(p.id).reason,/sont faits/);
 assert.equal(notes.filter(t=>/ achevé\. La garnison tient/.test(t)).length,2);assert.ok(plain===null||plain>0);
 // Registre strict.
 for(const fn of [t=>{t.fill=LAND.capacity+1;},t=>{t.ditch=1;},t=>{t.plus=1;},t=>{t.by=['x'];},t=>{t.bank=LAND.bank.seconds+1;}])assert.equal(refused(g,m=>fn(m.outposts217.posts[0].terrain)),true);assert.equal(refused(g,m=>{m.outposts217.posts[0].water=false;}),true);
 // Tracé au sol : lecture seule, réellement dessiné.
 const s=site(g,p.id),was=JSON.stringify({...g.serialize(),timestamp:0});let strokes=0;const c=new Proxy({},{get:(t,k)=>k in t?t[k]:(...a)=>{if(k==='lineTo'){strokes++;assert.ok(a.every(Number.isFinite));}},set:(t,k,v)=>{t[k]=v;return true;}});O.drawGround(c,{l:s.x-80,r:s.x+80,t:s.y-80,b:s.y+80});assert.ok(strokes>40,strokes);assert.equal(JSON.stringify({...g.serialize(),timestamp:0}),was);strokes=0;O.drawGround(c,{l:s.x+900,r:s.x+980,t:s.y-80,b:s.y+80});assert.equal(strokes,0);
});

test('avant-poste fortifié : il tient là où il tombait ; la migration éboule le fossé, une seule fois, la garnison le recreuse',()=>{
 const {g,p,O}=held(),s=site(g,p.id),done={ditch:0,bank:0,fill:0,by:[]};assert.ok(away(g,s));const base=JSON.stringify(g.serialize()),plain=R.garrison*R.fall.perRifle,count=Math.round(plain*(1+LAND.ditch.hold+LAND.bank.hold));
 horde(g,{x:s.x+100,y:s.y},count);assert.equal(O.watch(),true);assert.deepEqual(O.posts(),[],'sans travaux, il tombe');
 assert.equal(g.restoreSave(JSON.parse(base)),true);edit(g,(d,m)=>{m.outposts217.posts[0].terrain=copy(done);});const id=horde(g,{x:s.x+100,y:s.y},count);
 O.watch();assert.equal(O.posts().length,1,'fortifié, il tient');assert.deepEqual(post(g).terrain,{...done,by:[id]});edit(g,()=>{});O.watch();assert.equal(O.posts().length,1);assert.equal(post(g).terrain.fill,0,'éboulé au départ seulement');
 edit(g,d=>{d.worldEvolution.groups.find(h=>h.id===id).x=s.x+5000;});O.watch();near(post(g).terrain.fill,Math.min(LAND.capacity,count*LAND.share));assert.deepEqual(post(g).terrain.by,[]);O.watch();near(post(g).terrain.fill,Math.min(LAND.capacity,count*LAND.share),'compté une fois');
 // Éboulé, la même migration l'emporte ; recreusé, il tient de nouveau.
 const crumbled=JSON.stringify(g.serialize());edit(g,d=>{d.worldEvolution.groups.find(h=>h.id===id).x=s.x+100;});O.watch();assert.deepEqual(O.posts(),[]);
 assert.equal(g.restoreSave(JSON.parse(crumbled)),true);g.phase='assault';O.tick(LAND.capacity/LAND.clear+1);assert.equal(post(g).terrain.fill,0);edit(g,d=>{d.worldEvolution.groups.find(h=>h.id===id).x=s.x+100;});O.watch();assert.equal(O.posts().length,1);
});

test('eau d’avant-poste : le convoi porte de l’eau aux citernes, au litre près, pertes de route comprises',()=>{
 const {g,p,O}=held(wet),notes=watch(g);assert.ok(O.freshAt(p.id)<=R.water.reach);g.regionAbominations219={...g.regionAbominations219,view:()=>[]};const groups=list=>{const o=g.worldEvolution;g.worldEvolution={...o,overview:()=>({...o.overview(),groups:list})};};groups([]);
 const reserve=()=>g.siege.cityReserve215(),load=R.ranks[0].lot*R.water.perLot,taken=()=>JSON.stringify(g.serialize().frontier.taken),loot=taken();
 assert.equal(O.actions().find(a=>a.id==='water-'+p.id).run().ok,true);assert.equal(post(g).water,true);
 // Sans citerne, rien ne part et rien ne brûle.
 let fuel=g.resources.fuel;nextWave(g);assert.equal(post(g).note,'full');assert.deepEqual(trips(g),[]);assert.equal(g.resources.fuel,fuel);
 prepare(g,'fireCistern');g.siege.snapshot();const start=reserve().water;assert.ok(reserve().capacity-start>=load);fuel=g.resources.fuel;nextWave(g);assert.equal(post(g).note,'water');assert.equal(trips(g).length,1);near(trips(g)[0].water,load);assert.equal(C.bagTotal(trips(g)[0].cargo),0);near(fuel-g.resources.fuel,R.convoy.fuel);assert.equal(taken(),loot,'le butin reste au lieu');near(reserve().water,start,'rien n’est encore arrivé');
 edit(g,()=>{});near(trips(g)[0].water,load,'reprise en route');assert.equal(refused(g,m=>{m.roads219.trips[0].water=-1;}),true);assert.equal(refused(g,m=>{m.roads219.trips[0].water=0;}),true);
 // Une horde sur la route en prend sa part.
 const t=g.roads219.trips()[0];groups([{id:'W0099',alive:40,x:t.x,y:t.y}]);drive(g,1);groups([]);const left=load*(1-TRIP.loss.guarded);near(trips(g)[0].water,left);assert.ok(notes.some(n=>/attaqué par une horde/.test(n)&&/ eau/.test(n)));
 drive(g,Math.ceil(t.seconds)+20);assert.deepEqual(trips(g),[]);near(reserve().water,start+left,'arrivé = parti − perdu');
 // Citernes trop pleines à l'arrivée : le reste attend, rien ne déborde.
 nextWave(g);near(trips(g)[0].water,load);const room=()=>reserve().capacity-reserve().water;g.siege.supplyCityWater219(room()-5);near(room(),5);drive(g,Math.ceil(t.seconds)+60);near(room(),0);near(trips(g)[0].water,load-5);g.siege.drawCityWater215(20);drive(g,2);near(trips(g)[0].water,load-25);
 // Hiver : l'eau est prise, le butin reprend.
 edit(g,(d,m)=>{m.roads219.trips=undefined;delete m.roads219.trips;});g.siege.drawCityWater215(1e3);const S=g.seasons219;g.seasons219={...S,riverFrozen:()=>true};nextWave(g);assert.equal(post(g).note,'delivered');assert.notEqual(taken(),loot);g.seasons219=S;
 assert.equal(O.toggleWater(p.id).ok,true);assert.equal(Object.hasOwn(post(g),'water'),false,'butin repris');
});

test('eau par la route : loin de toute eau douce, aucune corvée proposée',()=>{
 const {g,p,O}=held((g,q)=>!wet(g,q));assert.equal(O.actions().some(a=>a.id==='water-'+p.id),false);assert.match(O.waterQuote(p.id).reason,/Aucune eau douce/);assert.equal(O.toggleWater(p.id).ok,false);assert.equal(Object.hasOwn(post(g),'water'),false);
});

test('eau par la route : les bidons du véhicule se remplissent à la berge et se vident dans les citernes, sans perte',()=>{
 const {g}=bootDocument134();g.startNew('standard','17117','classic','balanced');g.campaignIntro132?.skip?.();const w=g.frontier.world(),H=g.husbandry191,A=g.cityWater219;
 // Première berge d'eau douce où l'on tient debout, véhicule à deux pas.
 let at=null;const put=(q,away)=>edit(g,d=>{d.expeditions.vehicle={id:d.nextId++,x:d.player.x,y:d.player.y,health:300,fuel:10,angle:0,driving:false,cargo:C.makeBag(),regionAway:true};d.expeditions.stats.built++;Object.assign(d.frontier,{active:true,anchor:{x:d.player.x,y:d.player.y},x:q.x,y:q.y,z:0,inside:null,car:{id:d.expeditions.vehicle.id,x:q.x+away.x,y:q.y+away.y,a:0,driving:false}});});
 for(const f of w.hydrology.features){if(at||f.shape!=='line'||f.salinity!=='fresh')continue;for(let i=1;i<f.points.length&&!at;i++){const a=f.points[i-1],b=f.points[i],n=Math.hypot(b.x-a.x,b.y-a.y),u=[-(b.y-a.y)/n,(b.x-a.x)/n];for(const d of [.5,1,1.5,2]){const q={x:a.x+u[0]*(f.width/2+d),y:a.y+u[1]*(f.width/2+d)},car={x:u[0]*4,y:u[1]*4};if(w.blocked(q.x,q.y,.4,0,null)||w.blocked(q.x+car.x,q.y+car.y,2.6,0,null)||w.hydrology.sample(q.x,q.y).water)continue;try{put(q,car);}catch{continue;}if(H.quote('fill-vehicle').ok){at={q,car};break;}}}}
 assert.ok(at,'berge trouvée');const n=g.expeditions.car().id;assert.ok(H.actions().some(a=>a.id.startsWith('fill-vehicle')));
 const S=g.seasons219;g.seasons219={...S,riverFrozen:()=>true};assert.match(H.quote('fill-vehicle').reason,/glace/);g.seasons219=S;
 const room=A.haul().room;assert.ok(room>0&&room<=HAUL.capacity);assert.equal(H.begin('fill-vehicle').ok,true);for(let i=0;i<150&&H.view().task;i++)H.step(.1);assert.equal(H.view().task,null);
 assert.deepEqual(mods(g).cityWater219.tank,{vehicle:n,water:room});assert.match(H.quote('fill-vehicle').reason,/pleins/);
 // Retour : véhicule garé au dépôt.
 const home=(tank)=>edit(g,(d,m)=>{const c=g.core();Object.assign(d.frontier,{active:false,car:null});delete d.expeditions.vehicle.regionAway;Object.assign(d.expeditions.vehicle,{x:c.x+150,y:c.y+100});d.player.x=c.x+75;d.player.y=c.y+60;if(tank)m.cityWater219.tank=tank;});home();
 assert.match(A.emptyQuote().reason,/Aucune citerne/);prepare(g,'fireCistern');g.siege.snapshot();const before=g.siege.cityReserve215(),q=A.emptyQuote();assert.equal(q.ok,true,q.reason);assert.equal(A.actions().find(a=>a.id==='empty').run().ok,true);
 near(g.siege.cityReserve215().water,before.water+room);assert.equal(Object.hasOwn(mods(g).cityWater219,'tank'),false);
 // Citernes presque pleines : le surplus reste à bord.
 home({vehicle:n,water:room});const r=g.siege.cityReserve215();g.siege.supplyCityWater219(r.capacity-r.water-2);near(A.empty().amount,2);near(mods(g).cityWater219.tank.water,room-2);assert.match(A.emptyQuote().reason,/pleines/);
});

test('registres : un trajet d’eau est admis sans lot, une campagne d’avant reste sans clé nouvelle',()=>{
 const trip={id:'P0001',wave:1,left:10,cargo:C.makeBag(),hits:[],water:12};assert.deepEqual(RM.validate({...RM.fresh(),trips:[trip]}).trips,[trip]);
 for(const water of [0,-1,NaN,'3'])assert.throws(()=>RM.validate({...RM.fresh(),trips:[{...trip,water}]}),/Routes 219/);assert.deepEqual(M.validate(undefined).posts,[]);
});
