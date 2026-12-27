'use strict';
// Repaires et lieux des factions sur la vraie Terre (docs/REAL_EARTH_219.md) : choisis une fois tout le voisinage de D-17 relevé, stables
// ensuite, repérés en sortie ; un lieu réel se reconnaît à son genre autant qu'à son enseigne.
const test=require('node:test'),assert=require('node:assert/strict');
const town=require('./helpers/earth-town219.cjs'),{bootDocument134}=require('../scripts/qa-startup134.cjs');
const maps=town.source();let real;
Object.defineProperty(globalThis,'DeadwallEarthSource219',{configurable:true,get:()=>real,set:v=>{real={...v,create:()=>maps};}});
const{g}=bootDocument134(),C=globalThis.DeadwallCore,F=globalThis.DeadwallFactions217,N=globalThis.DeadwallFactions219,L=C.Factions217Rules.lair;
const world=()=>g.frontier.world(),settle=async()=>{for(let k=0;k<60&&!F.around(world());k++){for(let i=0;i<11;i++)g.update(.05);await g.earth219.settled();}};
let first=null;
const put=(d,x,y)=>{const f=d.frontier,c=globalThis.DeadwallWorldCantons217.at(x,y),id='K'+c.cx+'_'+c.cy;Object.assign(f,{active:true,x,y,z:0,inside:null,car:null,anchor:{x:g.player.x,y:g.player.y}});if(!f.cantons.includes(id))f.cantons.push(id);return d;};
test('aucun choix tant que les environs ne sont pas entièrement relevés, puis un repaire par faction',async()=>{
 assert.equal(await g.earth219.start(await g.earth219.inspect({lat:44.7236,lon:4.165,name:'Bourg d’essai'}),{difficulty:'standard'}),true);g.campaignIntro132?.skip?.();
 assert.equal(F.around(world()),null);assert.deepEqual(F.lairs(world()),{rouleurs:null,relais:null});assert.deepEqual(N.places(world()),{});
 await settle();const w=world(),l=first=F.lairs(w),places=Object.values(N.places(w)).map(p=>p.id);assert.ok(l.rouleurs||l.relais,'au moins un repaire');
 for(const q of Object.values(l).filter(Boolean)){const p=w.site(q.id),d=Math.hypot(p.x-w.home.x,p.y-w.home.y);assert.ok(d>=L.minDistance&&d<=L.maxDistance);assert.equal(w.threatCount(p),0);assert.ok(!places.includes(q.id),'jamais le lieu d’un voisin');}
 assert.notEqual(l.rouleurs?.id,l.relais?.id);
});
test('les pages des Chroniques trouvent une vraie porte près de D-17, toujours la même',()=>{
 const L=g.chronicles131,w=world(),D=globalThis.DeadwallChronicles131Data.records.filter(r=>r.types),spots=D.map(r=>L.location(r.id)),found=spots.filter(Boolean);assert.ok(found.length>=D.length/2,found.length+' / '+D.length);
 assert.equal(new Set(found.map(p=>p.poi)).size,found.length,'un lieu par page');for(const p of found){assert.ok(w.site(p.poi));assert.equal(w.blocked(p.x,p.y,C.Chronicles131Rules.markerRadius,0,null),false);}
 assert.match(L.preview(D[0].id).reason,/précédente|Explorez/);assert.doesNotThrow(()=>L.depthEntries({...g.frontier.overview(),z:0,world:w},{l:0,t:0,r:1024,b:1024}));
});
test('un genre compte autant qu’une enseigne, pour un vrai lieu seulement',()=>{
 assert.equal(F.used({name:'Avia République',type:'fuel',real:true},/^station-service/i),true);assert.equal(F.used({name:'Avia République',type:'fuel'},/^station-service/i),false);
});
test('loin de D-17, son voisinage reste relevé et les repaires ne changent pas ; repérage et sauvegarde',async()=>{
 const id=first.rouleurs?'rouleurs':'relais',l=first[id],notes=[],old=g.notify;g.notify=(t,...a)=>{notes.push(t);return old?.call(g,t,...a);};
 g.restoreSave(put(g.serialize(),l.x+l.radius+6,l.y));await settle();
 for(let i=0;i<40;i++)g.update(.05);await g.earth219.settled();for(let i=0;i<20;i++)g.update(.05);
 assert.deepEqual(F.lairs(world()),first);assert.equal(g.factions217.lair(id).sighted,true);assert.ok(notes.some(t=>/repéré/.test(t)&&t.includes(l.title)));
 const raw=JSON.parse(JSON.stringify(g.serialize()));assert.doesNotThrow(()=>globalThis.DeadwallSave.validate(raw));g.restoreSave(raw);await settle();assert.equal(g.factions217.lair(id).sighted,true);
 // Reprise à six cantons de là, sans aucun relevé en mémoire, puis mémoire pleine : le voisinage de D-17 se relit et n'est jamais retiré.
 const at=g.frontier.position(),E=globalThis.DeadwallEarth219;const far=put(g.serialize(),at.x+1024*6,at.y);E.release();g.restoreSave(far);const r=E.record();assert.equal(r.packs.size,0);
 const spare={version:1};for(let i=0;i<C.EarthRules219.region.kept;i++)r.packs.set((500+i)+',0',{...spare,cx:500+i,cy:0});
 const all=()=>E.ring(0,0,C.EarthRules219.region.ahead).every(([x,y])=>r.packs.has(x+','+y));
 for(let k=0;k<60&&!(all()&&F.around(world()));k++){for(let i=0;i<11;i++)g.update(.05);await g.earth219.settled();}
 assert.equal(all(),true);assert.ok(r.packs.size<=C.EarthRules219.region.kept);
 assert.deepEqual(F.lairs(world()),first,'à six cantons de là');g.notify=old;
});

test('bureau et tournée : les environs réels se recoupent par direction, l’itinéraire suit les rues, la sauvegarde les garde',()=>{
 const w=world(),A=C.FieldAtlas,v=g.fieldAtlas.overview();assert.deepEqual(v.districts.map(d=>d.id),['O_north','O_east','O_south','O_west']);assert.ok(v.districts.every(d=>d.available));
 for(const p of F.around(w)){const id=A.district(p,w).id,x=p.x-w.home.x,y=p.y-w.home.y;assert.equal(id,Math.abs(x)>Math.abs(y)?x>0?'O_east':'O_west':y>0?'O_south':'O_north');}
 const stops=F.around(w).filter((p,i)=>i%9===4).slice(0,3).map(p=>p.id);g.frontier.revealSites(stops);for(const id of stops)assert.equal(g.fieldAtlas.add(id),true);
 const plan=g.fieldAtlas.planning();assert.equal(plan.failed,false);assert.equal(plan.legs.length,3);assert.ok(plan.loopMetres>300&&plan.legs.some(l=>l.roadMetres>0));
 g.fieldAtlas.start();const d=g.serialize();assert.equal(g.restoreSave(JSON.parse(JSON.stringify(d))),true);assert.deepEqual(g.fieldAtlas.snapshot().tour,d.fieldAtlas.tour);
});
test('guidage lointain : les vraies rues d’abord, le cap ensuite, jamais une route inventée',()=>{
 const w=world(),A=globalThis.DeadwallOpenWorld217Atlas,far={x:9000,y:-7000},q=A.guide(w,{x:608,y:512},{drive:{a:far,b:far}});assert.ok(q.roadMetres>500&&q.detailed);assert.deepEqual(q.path.at(-1),far);assert.ok(q.metres>=Math.hypot(9000-608,-7000-512)-1);
 const out={x:20000,y:512},blind=A.guide(w,out,{drive:{a:{x:30000,y:512},b:{x:30000,y:512}}});assert.equal(blind.detailed,false);assert.equal(Math.round(blind.metres),10000);assert.match(blind.note,/pas encore/);
});
