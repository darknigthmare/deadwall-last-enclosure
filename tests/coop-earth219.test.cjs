'use strict';
// Coopération sur la vraie Terre (docs/REAL_EARTH_219.md) : la cité relevée voyage par morceaux, l'invité la refait à l'identique et la
// voit en 2,5D comme à la première personne ; ni nom ni coordonnées ne partent ; un relevé faussé laisse le sol plat, annoncé.
const test=require('node:test'),assert=require('node:assert/strict');
const town=require('./helpers/earth-town219.cjs'),{bootDocument134}=require('../scripts/qa-startup134.cjs');
const maps=town.source();let real;
Object.defineProperty(globalThis,'DeadwallEarthSource219',{configurable:true,get:()=>real,set:v=>{real={...v,create:()=>maps};}});
const{g,doc}=bootDocument134(),C=globalThis.DeadwallCore,S=globalThis.DeadwallCoopSession217,UI=globalThis.DeadwallCoopUI217,VW=globalThis.DeadwallCoopViews218,Q=C.CoopSuite219Rules.town,LIMIT=C.CoopPlay217Rules.relay.hostChars;
globalThis.DeadwallCoopHost217.install(g,doc);UI.install(g,doc);VW.install(g);
let cur=null;
test('hôte : la cité part par morceaux bornés, puis de loin en loin, sans lieu ni coordonnées',async()=>{
 const f=await g.earth219.inspect({lat:44.7236,lon:4.165,name:'Bourg d’essai'});assert.equal(await g.earth219.start(f,{difficulty:'standard'}),true);g.campaignIntro132?.skip?.();
 const out=[],CODE='TERRE219',guest=S.createGuest({name:'Lise',role:'district'});assert.equal(g.coopHost217.open({link:{send:m=>out.push(JSON.parse(JSON.stringify(m))),close(){}},code:CODE}).ok,true);
 g.coopHost217.receive({type:'hosting',protocol:217,code:CODE});g.coopHost217.receive({type:'relay',protocol:217,peer:1,message:guest.hello(CODE)});
 const text=JSON.stringify(g.earth219.record().state.city),n=Math.ceil(text.length/Q.piece);let sent=0,got='';
 for(let i=0;i<n*Q.laps+Q.rest*2;i++){const v=g.coopHost217.view(1),line=JSON.stringify(v);assert.ok(Buffer.byteLength(line)<=LIMIT);assert.ok(!line.includes('Bourg d’essai')&&!line.includes('44.72'));if(v.town){sent++;assert.ok(v.town[2].length<=Q.piece);}cur=UI.decode(v,cur);if(cur.town?.text)got=cur.town.text;}
 assert.equal(got,text,'relevé entier chez l’invité');assert.ok(sent>=n*Q.laps&&sent<=n*Q.laps+2,'envois : '+sent);
 const seated=out.find(m=>m.message?.type==='welcome').message;assert.ok(seated.resume);
 const back=S.createGuest({name:'Lise',role:'district'});g.coopHost217.receive({type:'relay',protocol:217,peer:2,message:back.hello(CODE,seated.resume)});
 for(let i=0;i<n;i++)assert.ok(g.coopHost217.view(1).town,'onglet rouvert : la cité repart aussitôt');
});
test('invité : même carte, mêmes bâtiments, dans les deux vues',()=>{
 const views=VW.createViews({game:g,document:null});assert.equal(views.reliefReady(cur),true);
 const faults=[],ink=[],pen=new Proxy({canvas:{width:1280,height:720}},{get:(t,k)=>k in t?t[k]:typeof k==='string'?(...a)=>{ink.push(k);return/Gradient|Pattern/.test(k)?{addColorStop(){}}:k==='measureText'?{width:9}:undefined;}:undefined,set:(t,k,v)=>{t[k]=v;return true;}});
 const at=g.earth219.record().survey.buildings[0].parts[0],st={prev:null,cur,t:1,self:{...cur.self,x:at[0]*3.2,y:at[1]*3.2+90}};assert.equal(views.iso(pen,st,{width:1280,height:720,faults}),true);assert.deepEqual(faults,[],'vrais bâtiments peints sans faute');assert.ok(ink.includes('clip'));
 const list=views.built(cur);assert.equal(list.length,g.earth219.record().survey.buildings.length);const n=ink.length;UI.paint(pen,{...st,width:1280,height:720,built:list});assert.ok(ink.slice(n).includes('lineTo'));
 const seen=globalThis.DeadwallEarth219.guest(cur.town.text,cur.seed,cur.relief),own=g.earth219.record();assert.deepEqual(Array.from(seen.local.built),Array.from(own.local.built));assert.equal(seen.record.survey.buildings.length,own.survey.buildings.length);
 const scene={world:{earth219:seen.record,terrain217:g.world.terrain217},player:g.player};assert.equal(globalThis.DeadwallEarthArt219.cityEntries(scene).length,own.survey.buildings.length);
 assert.ok(globalThis.DeadwallEarthArt219.fpsBoxes(scene,{elevation:()=>0}).length>own.survey.buildings.length*4);
});
test('relevé absent, tronqué ou faussé : sol plat annoncé, aucun plantage',()=>{
 const views=VW.createViews({game:g,document:null}),E=globalThis.DeadwallEarth219,city=JSON.parse(cur.town.text);
 for(const text of ['','{','null','{"altitude":1}',cur.town.text.slice(0,-40),JSON.stringify({...city,grids:{...city.grids,levels:city.grids.roads}}),JSON.stringify({...city,buildings:city.buildings.map(([h,parts])=>[h,parts.map(p=>p.map(v=>v*1e4))])}),JSON.stringify({...city,buildings:city.buildings.map(([h])=>[h,[]])})])assert.equal(E.guest(text,cur.seed,cur.relief)===null,true,text.slice(0,30));
 assert.equal(E.guest(cur.town.text,cur.seed,'00000000')===null,true);assert.equal(views.reliefReady({...cur,relief:'00000000'}),false);
 for(const bad of [[0,1],[2,2,'x'],[0,Q.pieces+1,'x'],[0,1,'x'.repeat(Q.piece+1)],[0,1,7],'non'])assert.equal(UI.decode({...g.coopHost217.view(1),town:bad},null).town,null,JSON.stringify(bad).slice(0,30));
 g.coopHost217.close();
});
