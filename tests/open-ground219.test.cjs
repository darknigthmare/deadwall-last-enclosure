'use strict';
// Sol des territoires ouverts et accès non raccordés (K45) : dessin seul, pour toutes les campagnes.
const test=require('node:test'),assert=require('node:assert/strict'),{createCanvas}=require('@napi-rs/canvas');
const C=require('../src/core.js'),O=require('../src/open-ground219.js'),G=require('../src/frontier-geometry.js'),World=require('../src/frontier-world.js');require('../src/context-art160.js');
const make=(seed,detail=14)=>World.create(seed,11,{detailVersion:detail,ecologyVersion:1,hydrologyVersion:1,landscape189:'balanced'}),worlds=new Map(),world=s=>worlds.get(s)||(worlds.set(s,make(s)),worlds.get(s));
const open=w=>w.pois.filter(p=>p.context160?.mode==='open');
function spy(){const calls=[],state={depth:0},t={globalAlpha:1};return{calls,state,c:new Proxy(t,{get:(o,k)=>k in o?o[k]:(...a)=>{if(k==='save')state.depth++;if(k==='restore')state.depth--;calls.push([k,...a]);},set:(o,k,v)=>{o[k]=v;calls.push([k,v]);return true;}})};}

test('accès 219 : les trois lieux refusés par la desserte ont une allée dessinée jusqu’à une vraie chaussée ; la desserte ne change pas',()=>{
 for(const[seed,ids]of[[17117,['P0855','P2996']],[42,['P0469']]]){const w=world(seed);
  for(const id of ids){const p=w.pois.find(q=>q.id===id),before=JSON.stringify([p,w.frontageFor(p)]),d=O.access(w,p);
   assert.equal(w.frontageFor(p).ok,false);assert.equal(w.driveFor(p),null);assert.ok(d,id);assert.deepEqual({...d.b},{...p.drive.b},'part de l’entrée');const n=w.nearestRoad(d.a);assert.ok(n.d<n.road.width/2,'finit sur la chaussée');assert.equal(d.width,p.drive.width);
   for(let s=1;s<20;s++){const q={x:d.b.x+(d.a.x-d.b.x)*s/20,y:d.b.y+(d.a.y-d.b.y)*s/20};for(const o of w.nearPOI(q.x,q.y,30)){if(o===p)continue;const l=G.local(o,q.x,q.y);assert.ok(l.x<0||l.y<0||l.x>o.w||l.y>o.h,'aucun bâtiment traversé');}}
   assert.equal(JSON.stringify([p,w.frontageFor(p)]),before);assert.equal(O.access(w,p),d,'gardé en mémoire');}}
 const w=world(17117),served=w.pois.find(p=>w.frontageFor(p)?.ok);assert.equal(O.access(w,served),null,'un lieu desservi garde son allée');assert.equal(O.access({},served),null);
});

test('sol 219 : les territoires ouverts de deux graines se dessinent, sans tirage ni écriture, toujours pareil',()=>{
 let n=0,joined=0;const random=Math.random;Math.random=()=>assert.fail('tirage');
 try{for(const seed of[17117,42]){const w=world(seed);for(const p of open(w)){n++;const pl=w.plan(p,0),before=JSON.stringify([p,pl]),a=spy(),b=spy(),o={world:w,v:{z:0},seed:w.seed,z:0};
  assert.equal(O.draw(a.c,{},p,pl,o),true);O.draw(b.c,{},p,pl,o);assert.equal(a.state.depth,0,p.id);assert.deepEqual(a.calls,b.calls);assert.equal(JSON.stringify([p,pl]),before);
  assert.ok(a.calls.every(k=>k.slice(1).every(v=>typeof v!=='number'||Number.isFinite(v))),p.id+' coordonnées finies');assert.ok(a.calls.length<9000,p.id+' '+a.calls.length);
  if(O.flare(p,pl.terrain160.filter(t=>t.kind==='road'&&!t.shape),w.driveFor(p)))joined++;}}}finally{Math.random=random;}
 assert.ok(n>=180,String(n));assert.equal(joined,n,'chaque voie rejoint son allée');
});

test('sol 219 : chaussée continue de l’allée au croisement, sans bord en travers ; les anciennes campagnes aussi',()=>{
 for(const w of[world(17117),make(17117,13)]){const p=open(w).find(q=>q.name==='Carrefour de village'),pl=w.plan(p,0),S=10,cv=createCanvas(p.w*S,(p.h+14)*S),c=cv.getContext('2d');c.scale(S,S);c.translate(0,14);O.draw(c,{},p,pl,{world:w,v:{z:0},seed:w.seed,z:0});
  const at=(x,y)=>[...c.getImageData(Math.round(x*S),Math.round((y+14)*S),1,1).data],road=[0x50,0x5c,0x53];let same=0,total=0;
  for(let y=-5;y<24;y+=.25){total++;const q=at(p.w/2+1.2,y);if(road.every((v,i)=>Math.abs(v-q[i])<14))same++;}assert.ok(same/total>.8,same+'/'+total);}
});

test('sol 219 : bâtiments, autres étages et contextes absents laissent le peintre d’origine ; zones et surfaces lues sur les noms',()=>{
 const w=world(17117),b=w.pois.find(p=>p.context160?.mode==='building'),s=spy();assert.equal(O.draw(s.c,{},b,w.plan(b,0),{world:w}),false);assert.equal(O.draw(s.c,{},{},{},{}),false);assert.equal(s.calls.length,0);
 assert.deepEqual(['trottoirs','angles bâtis','haies','chaussées'].map(O.zoneOf),['paving','slab','grass','track']);assert.equal(O.surfaceOf({name:'Route agricole — Ville moyenne'}),'track');assert.equal(O.surfaceOf({name:'Pont routier'}),'asphalt');
 assert.ok(Object.isFrozen(C.OpenGround219Rules));
});
