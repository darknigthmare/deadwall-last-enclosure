'use strict';
// Coopération (K45) : terrassements, eau de cité et garage dans l'image de l'invité ; travaux d'avant-poste, lieux singuliers, leur
// trace et leur chicane dans celle du chef de sortie. Second décor lent, borné, relu strictement, peint sans tirage ni écriture.
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../src/core.js'),S=require('../src/coop-session217.js'),UI=require('../src/coop-ui217.js'),VW=require('../src/coop-views218.js'),Sortie=require('../src/coop-sortie218.js'),E=require('../src/earthworks217.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs'),{land}=require('./helpers/coop-land219.cjs');
const SU=C.CoopSuite219Rules,L=SU.land,Q=SU.region,MAX=C.CoopPlay217Rules.relay.hostChars,P=217,CODE='TERRE219';
const bytes=v=>Buffer.byteLength(JSON.stringify(v)),stamp=d=>{const c={...d};delete c.timestamp;return JSON.stringify(c);};
const swap=(g,k,o)=>{g[k]=Object.freeze({...g[k],...o});};
function campaign(role='district',before=()=>{}){
 const {g,doc}=bootDocument134();globalThis.DeadwallCoopHost217.install(g,doc);globalThis.DeadwallCoopUI217.install(g,doc);VW.install(g);
 g.startNew('standard','17117');g.campaignIntro132?.skip?.();const made=before(g),out=[];
 assert.equal(g.coopHost217.open({link:{send:m=>out.push(JSON.parse(JSON.stringify(m))),close(){}},code:CODE}).ok,true);g.coopHost217.receive({type:'hosting',protocol:P,code:CODE});
 const guest=S.createGuest({name:'Lise',role});g.coopHost217.receive({type:'relay',protocol:P,peer:1,message:guest.hello(CODE)});return{g,out,made,guest};
}
function context(){
 const calls={},gradient={addColorStop(){}},base={canvas:{width:1280,height:720}};
 return{calls,ctx:new Proxy(base,{get:(t,k)=>k in t?t[k]:(typeof k==='string'?(...a)=>{(calls[k]||=[]).push(a);return /Gradient|Pattern/.test(k)?gradient:k==='measureText'?{width:10}:undefined;}:undefined),set:(t,k,v)=>{t[k]=v;return true;}})};
}
const texts=c=>(c.calls.fillText||[]).map(a=>String(a[0]));
const quiet=fn=>{const random=Math.random;let draws=0;Math.random=()=>{draws++;return .5;};try{return fn();}finally{Math.random=random;assert.equal(draws,0,'aucun tirage');}};

test('K45 règles : plafonds gelés ; clés facultatives, la révision de l’image ne change pas',()=>{
 assert.equal(SU.revision,222);assert.ok(Object.isFrozen(L)&&Object.isFrozen(Q));for(const [k,v] of [...Object.entries(L),...Object.entries(Q)])assert.ok(Number.isSafeInteger(v)&&v>0,k);
 assert.equal(L.maxDitches,C.Earthworks217Rules.maxDitches);assert.equal(L.maxBanks,C.Earthworks217Rules.talus.maxBanks);assert.equal(L.maxWells,Math.max(...C.CityWater219Rules.well.caps)*2);
});

test('K45 terrassements : une case réduite garde son état, son corps de plus et son seuil',()=>{
 const R=C.Earthworks217Rules,M=R.moat,states=[{dug:0,fill:0,wet:false,back:null},{dug:R.digSeconds*.99999,fill:0,wet:false,back:null},{dug:R.digSeconds,fill:0,wet:false,back:null},{dug:R.digSeconds,fill:.01,wet:false,back:null},{dug:R.digSeconds,fill:R.capacity-1e-6,wet:false,back:null},{dug:R.digSeconds,fill:R.capacity,wet:false,back:null},{dug:R.digSeconds,fill:M.capacity,wet:true,back:null},{dug:R.digSeconds,fill:0,wet:false,back:R.backfill.seconds/2}];
 for(const s of states){const a={x:3,y:4,...s},b=E.unpack(E.pack(a)),cap=a.wet?M.capacity:R.capacity;assert.equal(b.dug>=R.digSeconds,a.dug>=R.digSeconds);assert.equal(b.fill>=cap,a.fill>=cap);assert.equal(Math.ceil(b.fill),Math.ceil(a.fill));assert.equal(b.wet,a.wet);assert.equal(b.back===null,a.back===null);}
 for(const built of [0,R.talus.buildSeconds*.999,R.talus.buildSeconds]){const b=E.unpackBank(E.packBank({x:1,y:2,built}));assert.equal(b.built>=R.talus.buildSeconds,built>=R.talus.buildSeconds);}
});

test('K45 cité : l’invité reçoit puits, niveaux, rupture, terrassements et garage de l’hôte, et les peint',()=>{
 const {g,made}=campaign('district',g=>land(g,C)),before=stamp(g.serialize()),v=g.coopHost217.view(1);assert.equal(stamp(g.serialize()),before,'lecture seule');
 assert.equal(v.ditches.length,made.ditches);assert.equal(v.mounds.length,made.banks);assert.deepEqual(v.wells.map(w=>w[2]).sort(),[0,1,2]);assert.deepEqual(v.bays.map(b=>[b[0],b[1],b[3]]),[[made.garage.id,2,0],[made.garage.id,3,1]]);
 assert.ok(v.tanks.some(t=>t[0]===made.cistern.id));assert.equal(v.leaks.length,1);assert.equal(v.leaks[0][0][4],60);assert.ok(bytes(v)<=MAX);
 const cur=UI.decode(v),copy=stamp(cur),facts=g.cityWater219.waterFacts();
 assert.equal(cur.works217.ditches.length,made.ditches);assert.deepEqual(cur.water219.wells.map(w=>[w.left,w.top,w.stage,w.seed]).sort(),facts.wells.map(w=>[w.left,w.top,w.stage,w.seed]).sort(),'mêmes puits que chez l’hôte');
 const faults=[],iso=context(),top=context();
 quiet(()=>{assert.equal(VW.createViews({game:g}).iso(iso.ctx,{prev:null,cur,t:1,self:cur.self},{width:1280,height:720,faults}),true);assert.equal(UI.paint(top.ctx,{prev:null,cur,t:1,self:cur.self,width:1280,height:720}),true);});
 assert.deepEqual(faults,[]);assert.ok(texts(iso).some(t=>/PUITS · CHANTIER/.test(t))&&texts(iso).includes('PUITS DÉTRUIT'));assert.ok(texts(top).some(t=>/^PUITS · NAPPE/.test(t))&&texts(top).some(t=>/^EAU \d+ %/.test(t)));
 // Vue FPS : mêmes boîtes d'eau que chez l'hôte.
 const W=globalThis.DeadwallCityWater219,f=VW.fpsFacade(VW.createScene().read({prev:null,cur,t:1,self:cur.self}),{}),mine=W.fpsBoxes(f,null),his=W.fpsBoxes(g,null);assert.ok(mine.length>0);assert.equal(mine.length,his.length);
 assert.equal(stamp(cur),copy);assert.equal(stamp(g.serialize()),before);g.coopHost217.close();
});

test('K45 cadence : le second décor part à mi-cycle, jamais avec le premier ; l’image sans lui garde le précédent',()=>{
 const {g,out,made}=campaign('district',g=>land(g,C));for(let i=0;i<150;i++)g.update(1/30);
 const views=out.filter(m=>m.message?.type==='frame').map(m=>m.message.view),n=views.length;assert.ok(n>=SU.staticEvery*2);
 assert.ok(views.every(v=>!(v.fixed===1&&v.land===1)));const at=views.map((v,i)=>v.land===1?i:-1).filter(i=>i>=0);assert.equal(at[0],SU.staticEvery/2);assert.ok(at.every((x,i)=>!i||x-at[i-1]===SU.staticEvery));
 let cur=null;for(const v of views){const next=UI.decode(v,cur);if(cur&&v.land!==1){assert.equal(next.works217,cur.works217);assert.equal(next.bays,cur.bays);}cur=next;}assert.ok(cur.works217.ditches.length>=made.ditches-3,'le remblai fini s’efface');
 // Un ancien client ignore les clés de trop ; un ancien hôte laisse ces listes vides.
 const old=UI.decode({v:2,self:{x:0,y:0}});assert.equal(old.works217,null);assert.equal(old.water219,null);assert.equal(old.bays.size,0);g.coopHost217.close();
});

test('K45 budget : image pleine et second décor plein tiennent ensemble sous la limite du relais, rien n’est retiré',()=>{
 const {g}=campaign(),c=g.core(),B=c.constructor;
 for(let r=8;r<=28;r+=2)for(let k=-r;k<=r;k++)for(const [x,y] of [[k,-r],[k,r],[-r,k],[r,k]]){if(g.world.atCell(c.gx+x,c.gy+y))continue;const b=new B(g.nextId++,'woodWall',c.gx+x,c.gy+y,0,1);if(g.world.placement(b.def,b.gx,b.gy,0).valid)g.world.add(b);}
 for(let i=0;i<500;i++){g.spawnZombie('walker');const z=g.zombies.at(-1);z.x=c.x+(i%25)*20;z.y=c.y+Math.floor(i/25)*20;}
 for(let i=0;i<48;i++)g.units.push({id:8000000+i,kind:'worker',x:c.x,y:c.y,facing:1.234,health:50,maxHealth:100,dead:false});
 const V=g.vertical175;swap(g,'vertical175',{...V,geometry:()=>Array.from({length:64},(_,i)=>({type:'deck',owner:c.id,x:100.5,y:100.5,z:12.5+i,w:20.5,h:20.5,d:10.5}))});
 const cells=(n,o)=>Array.from({length:n},(_,i)=>({x:c.gx-14+i%28,y:c.gy-10+Math.floor(i/28),...o})),D=C.Earthworks217Rules;
 swap(g,'earthworks217',{list:()=>cells(256,{dug:D.digSeconds,fill:4.4,wet:false,back:null}),banks:()=>cells(256,{built:D.talus.buildSeconds})});
 const walls=[...g.world.buildings.values()].filter(b=>b.type==='woodWall').sort((a,b)=>Math.hypot(a.x-c.x,a.y-c.y)-Math.hypot(b.x-c.x,b.y-c.y)),box={left:c.left,top:c.top,right:c.right,bottom:c.bottom};
 swap(g,'cityWater219',{waterFacts:()=>({level:.5,tower:null,wells:Array.from({length:20},()=>({...box,stage:'up',level:.6,progress:0,wear:.5})),cisterns:walls.map(b=>({b,level:.5})),leaks:Array.from({length:20},()=>({...box,seconds:99.5,dry:walls})),dry:walls})});
 walls.slice(0,40).forEach(b=>{b.type='expeditionGarage';});swap(g,'garage219',{shares:()=>Array.from({length:6},()=>({model:'truck',size:1,good:.55,busy:true}))});
 const all=[];g.coopHost217.close();
 // Images réellement envoyées : la seconde porte le terrain, la première non.
 const out=[];g.coopHost217.open({link:{send:m=>out.push(m),close(){}},code:CODE});g.coopHost217.receive({type:'hosting',protocol:P,code:CODE});const guest=S.createGuest({name:'Lise',role:'district'});g.coopHost217.receive({type:'relay',protocol:P,peer:1,message:guest.hello(CODE)});
 g.updateZombies=()=>{};g.updateDirector=()=>{};for(let i=0;i<60&&all.length<6;i++){g.update(1/30);for(const m of out.splice(0))if(m.message?.type==='frame')all.push(m.message.view);}
 const v=all.find(x=>x.land===1),first=all.find(x=>x.fixed===1);assert.ok(v&&first);console.log('# K45 image chargée : premier décor '+bytes(first)+' octets, second décor '+bytes(v)+' octets ('+v.ditches.length+' fossés, '+v.mounds.length+' talus)');
 for(const x of all)assert.ok(bytes(x)<=MAX,String(bytes(x)));
 assert.equal(v.ditches.length,L.maxDitches);assert.equal(v.mounds.length,L.maxBanks);assert.equal(v.wells.length,L.maxWells);assert.equal(v.tanks.length,L.maxTanks);assert.equal(v.leaks.length,L.maxLeaks);assert.equal(v.leaks.reduce((n,l)=>n+l[1].length,0),L.maxDry);assert.equal(v.thirsty.length,L.maxThirsty);assert.equal(v.bays.length,L.maxBays);
 assert.equal(v.b.length,first.b.length);assert.equal(v.b.length,C.CoopPlay217Rules.frame.maxBuildings);assert.equal(v.z.length,C.CoopPlay217Rules.frame.maxZombies);assert.equal(v.u.length,48);assert.equal(v.decks.length,64,'aucune information d’avant ne cède');g.coopHost217.close();
});

test('K45 relecture : lignes mal formées, états inconnus et listes géantes ignorés',()=>{
 const many=n=>Array.from({length:5000},()=>n),d=UI.decode({v:2,self:{x:0,y:0},land:1,ditches:[[1,1,9,0],[1,1,1.5,0],[1,1,1],['x',1,1,0],...many([2,2,1,0])],mounds:[[1,1],...many([3,3,100])],water:[1,900],wells:[[1,1,7,50,0,0],[1,1,0,NaN,0,0],[4,5,0,500,0,0]],tanks:[[1,-5],['a',1]],leaks:[null,[[0,0,-5,5,3],[]],[[0,0,64,64,1e9],[[1,2],['x',3]]],[[0,0,9e9,64,1],[]]],thirsty:['x',7],bays:[[1,9,50,0,0],[1,4,50,0,6],[1,3,50,0,0],[1,2,150,1,99]]});
 for(const [list,max] of [[d.works217.ditches,L.maxDitches],[d.works217.banks,L.maxBanks]])assert.ok(list.length>max-3&&list.length<=max,String(list.length));assert.equal(d.water219.level,1);assert.deepEqual(d.water219.wells.map(w=>w.level),[1]);assert.deepEqual([...d.water219.tanks],[[1,0]]);
 assert.equal(d.water219.leaks.length,1);assert.equal(d.water219.leaks[0].seconds,C.CityWater219Rules.leak.seconds);assert.equal(d.water219.leaks[0].dry.length,1);assert.deepEqual(d.water219.thirsty,[7]);
 assert.deepEqual(d.bays.get(1),[{size:4,good:.5,busy:false,model:'van'},{size:2,good:1,busy:true,model:null}],'six places au plus');
 const r=UI.decode({v:2,region:1,self:{x:0,y:0},land:1,forts:[[0,0,50,0,-1,[many(1)],'x'],[1]],singular:[[0,0,2,'<b>Le Registre</b>'],[0,0,0,'Secret'],['x',0,1,'']],trace:['a'],barrier:[[0,0,0,9],[1,1,0,2]]});
 assert.ok(r.forts.length===1&&r.forts[0].outer.reduce((n,l)=>n+l.length,0)<=Q.maxPoints*2);assert.equal(r.singular.length,2);assert.equal(r.singular[1].title,'','un lieu non repéré reste sans nom');assert.equal(r.trace,null);assert.deepEqual(r.barrier.map(b=>b.kind),['stake']);
});

test('K45 région : fossé, talus et lieux singuliers dans l’image du chef de sortie, bornés, peints par les peintres de l’hôte',()=>{
 const {g,out}=campaign('sortie'),at=g.coopHost217.sorties()[0],M=globalThis.DeadwallSingular219;
 const line=(n,r)=>[Array.from({length:n},(_,i)=>({x:at.x+Math.cos(i/n*6)*r,y:at.y+Math.sin(i/n*6)*r,r:[0,0,0,0]}))];
 swap(g,'outposts217',{worksNear:(x,y,range)=>{assert.ok(range>0);return Array.from({length:9},(_,i)=>({id:'P'+i,x:at.x+i,y:at.y,outer:line(2000,60),inner:line(900,50),cut:.5,fallen:.25,bank:i?null:.5}));}});
 const place=C.Singular219Rules.places.list.find(p=>p.id==='peage'),view=(i,o)=>({x:at.x+20+i*100,y:at.y,title:null,trace:null,danger:null,sighted:false,decided:null,...o});
 swap(g,'singular219',{list:()=>[view(0,{title:place.name,trace:place.trace,danger:'x'.repeat(900),sighted:true}),view(40,{title:'Trop loin',sighted:true}),...Array.from({length:9},(_,i)=>view(i+1))],barriers:()=>Array.from({length:300},(_,i)=>({x:at.x+i/9,y:at.y+4,a:i,kind:['block','tyres','stake'][i%3]}))});
 const v=g.coopHost217.view(1);console.log('# K45 image de région, listes pleines : '+bytes(v)+' octets');assert.ok(bytes(v)<=MAX);
 assert.equal(v.forts.length,Q.maxPosts);assert.ok(v.forts[0][5].flat().length/2<=Q.maxPoints+1);assert.equal(v.singular.length,Q.maxSingular);assert.equal(v.singular[1][3],'','sans nom tant que l’hôte ne l’a pas repéré');assert.equal(v.trace[0],place.name);assert.equal(v.trace[1].length,Q.traceChars);assert.equal(v.barrier.length,Q.maxBarrier);
 const cur=UI.decode(v),copy=JSON.stringify(cur),c=context();quiet(()=>assert.equal(Sortie.paint(c.ctx,{prev:null,cur,t:1,self:cur.self,width:1280,height:720}),true));
 assert.ok(texts(c).some(t=>t.startsWith(place.name)));assert.ok(texts(c).includes('Lieu singulier · 120 m'));assert.ok(c.calls.ellipse?.length>50,'terre du fossé');assert.equal(JSON.stringify(cur),copy);assert.ok(M.mark);
 out.length=0;for(let i=0;i<90;i++)g.update(1/30);const views=out.filter(m=>m.message?.type==='frame').map(m=>m.message.view);assert.ok(views.some(x=>x.land===1)&&views.filter(x=>x.land===1).length<=Math.ceil(views.length/SU.staticEvery));
 const slow=views.findIndex(x=>x.land===1),a=UI.decode(views[slow]);assert.equal(UI.decode(views[slow+1]||{region:1,self:{}},a).forts,a.forts);g.coopHost217.close();
});

test('K45 vue FPS de l’invité : maisons, clôtures, stations et gisements aux mêmes places que chez l’hôte ; plan refait depuis la graine, jamais envoyé',()=>{
 const {g,made}=campaign('district',g=>land(g,C)),P=globalThis.DeadwallPlanFPS219,before=stamp(g.serialize());
 const v=g.coopHost217.view(1),core=g.core(),fleet=C.WorldEvolution.RULES.vehicles;v.cars=[[core.x+200,core.y,.5,'van',fleet.van.w,fleet.van.h,C.TILE,0,100,fleet.van.health]];const frame=o=>({prev:null,cur:o,t:1,self:o.self});assert.ok(!JSON.stringify(v).includes('settlements'));assert.equal(v.flora.length,v.n.length);assert.ok(bytes(v)<=MAX);
 const cur=UI.decode(v),scene=VW.createScene(),f=VW.fpsFacade(scene.read(frame(cur)),{settings:{quality:'low'}}),key=o=>[o.x,o.y,o.angle].map(n=>n.toFixed(1)).join();
 assert.equal(f.settings.quality,'low');const mine=P.items(f,null),his=P.items(g,null),places=new Set(his.map(key)),plan=g.exploration125.plan,count=plan.settlements.reduce((n,s)=>n+s.buildings.length,0)+plan.backyards.length+plan.stations.length;
 assert.ok(count>5&&mine.length>=count);const nodeAt=new Set(cur.nodes.map(n=>[n.x/C.TILE,n.y/C.TILE,0].map(n=>n.toFixed(1)).join()));assert.ok(mine.filter(o=>!nodeAt.has(key(o))).every(o=>places.has(key(o))),'chaque volume du plan existe chez l’hôte');
 const shape=o=>{const p=new P.Pen();p.at(0,0,0,0);o.make(p);return[...p.data.slice(0,p.length)];},at=(list,n)=>list.find(o=>Math.abs(o.x*C.TILE-n.x)<1&&Math.abs(o.y*C.TILE-n.y)<1);
 let same=0;for(const n of cur.nodes.filter(n=>n.type==='wood'&&!n.sceneryKind).slice(0,12)){const a=shape(at(mine,n)),b=shape(at(his,n));assert.equal(a.length,b.length);assert.ok(a.every((v,i)=>Math.abs(v-b[i])<.12),'même arbre, au rayon arrondi près');same++;}assert.ok(same>3);
 // Garage et véhicule en service.
 assert.deepEqual(f.garage219.bays().map(o=>[o.garage,o.model]),[[made.garage.id,'break'],[made.garage.id,'van']]);const out={data:new Float32Array(1e6),length:0,reserve(){}};P.service(f,null,out);assert.ok(out.length>0);
 // Un second décor sans changement garde la même liste, donc le même maillage.
 const eye={x:cur.self.x/C.TILE,y:cur.self.y/C.TILE},a=P.decor(f,null,eye);assert.ok(a.length>0);const again=UI.decode(g.coopHost217.view(1),cur);assert.equal(P.decor(VW.fpsFacade(scene.read(frame(again)),{settings:{quality:'low'}}),null,eye),a);
 // Ancien hôte ou essences illisibles : arbres de repli, sans panne.
 for(const cut of [o=>{delete o.flora;delete o.fk;},o=>{o.flora='zz';},o=>{o.flora='~'.repeat(o.n.length);}]){const o=JSON.parse(JSON.stringify(v));cut(o);assert.ok(P.items(VW.fpsFacade(VW.createScene().read(frame(UI.decode(o))),{}),null).length>=count);}
 assert.equal(stamp(g.serialize()),before);g.coopHost217.close();
});
