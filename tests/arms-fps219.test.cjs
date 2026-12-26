'use strict';
// K49 — vue FPS : armes de l'arsenal, affûts, tenues, livrées et postes en volume. Lecture seule de la partie, tirs réels seulement.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),D=C.Arsenal134Rules.catalog,R=C.ArmsFps219Rules,A=require('../src/arms-fps219.js'),T=require('../src/matter-fps219.js'),L=require('../src/looks-art219.js'),V=require('../src/vertical-citadel175-render.js'),VW=require('../src/coop-views218.js');
const kit=()=>[new V.VertexBuffer(),new T.Skin()],eye=[10,10,2],sum=out=>{let h=0;for(let i=0;i<out.length;i++)h=(Math.imul(h,31)+Math.round(out.data[i]*1e4))|0;return h;};
const shot=q=>{const [out,skin]=kit();assert.equal(A.held(out,skin,{eye,yaw:.4,pitch:.05,...q}),true);assert.equal(skin.count,out.length/6);assert.ok(out.data.subarray(0,out.length).every(Number.isFinite));return out;};
const weapons=Object.values(D).filter(d=>d.category!=='deployed'),deployed=Object.values(D).filter(d=>d.category==='deployed');

test('arms-fps219 : les 52 armes ont chacune leur volume, borné et distinct',()=>{
 assert.equal(weapons.length+deployed.length,52);assert.deepEqual(Object.keys(A.ARMS).sort(),weapons.map(d=>d.id).sort());assert.deepEqual(Object.keys(A.POSTS).sort(),deployed.map(d=>d.id).sort());
 const seen=new Set();for(const d of weapons){const m=A.model('arm',d.id);assert.ok(m.count>=60&&m.count<=2600,d.id+' '+m.count);assert.ok(m.box[3]-m.box[0]>.05&&m.box[3]-m.box[0]<3,d.id);seen.add(sum(shot({id:d.id})));}
 for(const d of deployed){const m=A.model('post',d.id);assert.ok(m.box[2]>-.1&&m.box[5]<1.8,d.id);}
 assert.equal(seen.size,weapons.length);for(const bad of ['constructor','toString','x',null,7])assert.equal(A.model('arm',bad),null);
});
test('arms-fps219 : chaque affût pilotable a sa forme et ses mains',()=>{
 const modules=C.VerticalCitadel175.modules,armed=Object.keys(modules).filter(k=>modules[k].range&&!modules[k].unarmed);assert.ok(armed.length>=8);
 const seen=new Set();for(const kind of armed){const [out,skin]=kit();assert.equal(A.mounted(out,skin,{eye,yaw:0,pitch:0,kind,id:'rifle'}),true,kind);assert.equal(A.MOUNTS[kind]&&A.model('mount',kind).info.hands.length,2);seen.add(sum(out));}assert.equal(seen.size,armed.length);
 const [a,b]=[kit(),kit()];A.mounted(...a,{eye,yaw:0,pitch:0,kind:'sentry'});A.mounted(...b,{eye,yaw:0,pitch:0,kind:'sentry',id:'bow'});assert.ok(b[0].length>a[0].length,'l’arme en main est accrochée');
});
test('arms-fps219 : recul et rechargement bougent l’arme ; la tenue peint les manches',()=>{
 for(const id of ['pistol','rifle','shotgun','doubleBarrel','bow','crossbow','flareGun','slingshot']){const still=sum(shot({id}));assert.notEqual(sum(shot({id,kick:.8})),still,id+' recul');assert.notEqual(sum(shot({id,load:.45})),still,id+' recharge');assert.equal(sum(shot({id})),still);}
 assert.notEqual(sum(shot({id:'rifle',outfit:'coat'})),sum(shot({id:'rifle'})));
});
test('arms-fps219 : une apparence touche ses zones, jamais tout ; chacune diffère ; mémoire bornée',()=>{
 const looks=C.Skins219Rules.catalog.filter(l=>l.target==='weapon'),seen=new Set(),plain=A.model('arm','rifle'),tones=m=>{const s=new Set();for(let i=0;i<m.data.length;i+=11)s.add([...m.data.subarray(i+6,i+9)].map(v=>v.toFixed(3)).join());return s;},base=tones(plain);
 for(const l of looks){const m=A.model('arm','rifle',l.id),mine=tones(m);assert.ok(m.count<20000,l.id+' '+m.count);assert.ok([...mine].some(t=>!base.has(t)),l.id+' se voit');assert.ok(mine.size>=base.size-3,l.id+' garde le relief des matières');if(['brushed','carved','blued','notched'].includes(l.id))assert.ok([...base].some(t=>mine.has(t)),l.id+' laisse les autres zones');seen.add([...mine].sort().join('|'));assert.deepEqual([...m.box],[...plain.box],l.id);}
 assert.equal(seen.size,looks.length);for(const l of looks)for(const d of weapons)A.model('arm',d.id,l.id);assert.ok(A.diagnostics().models<=R.models);
});
test('arms-fps219 : éclair et recul de l’invité viennent d’un vrai projectile ; rien pour l’arc',()=>{
 const self={x:100,y:100,facing:0},cam={x:100/32,y:100/32,z:1.6},cur=(mag,shots)=>({seed:9,self:{mag},shots});
 assert.deepEqual(A.shots(cur(30,[]),self,null,1,cam),[]);assert.deepEqual(A.shots(cur(29,[]),self,null,1.05,cam),[],'sans projectile, aucun éclair');assert.equal(A.shots(cur(28,[[150,100,70,0]]),self,null,1.1,cam).length,1);
 assert.deepEqual(A.shots(cur(28,[[150,100,70,0]]),self,null,2,cam),[],'chargeur inchangé');assert.deepEqual(A.shots(cur(27,[[150,100,-70,0]]),self,null,2.1,cam),[],'projectile d’un autre');
 const host=id=>({x:400,y:100,facing:0,visualEquipmentId:id}),fire=id=>A.shots(cur(27,[[450,100,70,0]]),self,host(id),3,cam).length;
 for(const id of ['rifle','pistol','flareGun'])assert.equal(fire(id),1,id);for(const id of [...A.SILENT,'knife','doorShield'])assert.equal(fire(id),0,id);assert.equal(A.shots(cur(27,[]),self,host('rifle'),3,cam).length,0);
 for(const raw of [null,'x',[null],[[1,2]],[[NaN,0,1,1]]])assert.doesNotThrow(()=>A.shots({seed:9,self:null,shots:raw},self,host('rifle'),4,cam));
});
test('arms-fps219 : le Commandant porte sa vraie arme et sa tenue, la garnison garde la sienne',()=>{
 const q={x:5,y:5,z:0,H:1.8,r:.34,yaw:.3,swing:0,kind:undefined,id:0,full:true,guard:true},paint=look=>{const [out,skin]=kit(),u={id:0,host218:true,look219:look,visualEquipmentId:look?.arm};A.frame({units:[u]},{},()=>T.body(out,skin,q));assert.equal(skin.count,out.length/6);return sum(out);};
 assert.notEqual(paint({arm:'bow'}),paint({arm:'rifle'}));assert.notEqual(paint({arm:'rifle',outfit:'snow'}),paint({arm:'rifle'}));assert.notEqual(paint({arm:'rifle',weapon:'winter'}),paint({arm:'rifle'}));assert.notEqual(paint({arm:'rifle',load:.4}),paint({arm:'rifle'}));assert.doesNotThrow(()=>paint({arm:'constructor',outfit:'constructor'}));
 const [a,b]=[kit(),kit()];T.body(...a,{...q,kind:'soldier',id:4});A.frame({units:[{id:4}]},{},()=>T.body(...b,{...q,kind:'soldier',id:4}));assert.equal(sum(a[0]),sum(b[0]));
 assert.throws(()=>A.frame({units:[]},{},()=>{throw Error('peinture');}),/peinture/);assert.equal(A.worn(0),null,'la façade est rendue même après un échec');
});
test('arms-fps219 : livrée sur la seule caisse, postes au sol, mêmes positions, aucune écriture',()=>{
 const box=(x0,y0,x1,y1,z,c)=>{const p=[[x0,y0],[x1,y0],[x1,y1],[x0,y0],[x1,y1],[x0,y1]];return p.flatMap(([x,y])=>[x+10,y+10,z,...c]);},paint=[.6,.5,.35],glass=[.12,.15,.15],data=new Float32Array([...box(-2,-.9,2,.9,1.2,paint),...box(.3,-.8,1.2,.8,1.4,glass)]),car={x:320,y:320,angle:0,data,skin:new Int8Array(48).fill(3)};
 const before=data.slice();for(const l of C.Skins219Rules.catalog.filter(l=>l.target==='vehicle')){const m=A.repaint(car,l.id);assert.equal(m.skin.length/4,m.data.length/6);assert.ok(m.data.length/6<20000,l.id);let glassy=0,body=0;for(let i=0;i<m.data.length;i+=6){if(Math.abs(m.data[i+2]-1.4)<.001){glassy++;assert.ok(Math.abs(m.data[i+3]-.12)<.001);}else if(Math.abs(m.data[i+3]-.6)+Math.abs(m.data[i+4]-.5)>.01)body++;}assert.equal(glassy,6);assert.ok(body>0,l.id);}
 const care=A.repaint(car,'careCar').data;assert.ok(Array.from({length:care.length/6},(_,i)=>i*6).some(i=>Math.abs(care[i+3]-0x3f/255)<.01&&Math.abs(care[i+4]-0x7a/255)<.01),'la bande garde sa teinte pleine sous pleine lumière');
 // En roulant, le motif suit le véhicule sans être redécoupé.
 const near=A.repaint(car,'convoyCar'),far=A.repaint({...car,x:640,data:data.map((v,i)=>i%6===0?v+10:v)},'convoyCar');assert.equal(far.data.length,near.data.length);for(let i=0;i<near.data.length;i+=6){assert.ok(Math.abs(far.data[i]-near.data[i]-10)<1e-4);assert.equal(far.data[i+3],near.data[i+3]);}
 assert.deepEqual(data,before);assert.equal(A.repaint(car,null),null);assert.equal(A.repaint(car,'constructor'),null);
 const list=[{id:'spikeFrame',x:320,y:320,angle:1,health:5},{id:'tripod',x:400,y:320,angle:0,health:0}],g={world:{},arsenal134:{posted:()=>list},expeditions:{car:()=>null}},P=A.wrap({service:()=>null}),[out]=kit(),got=P.service(g,null,out);
 assert.equal(out.length/6,A.model('post','spikeFrame').count,'un poste détruit disparaît');assert.equal(got.skin.length,out.length/6*4);assert.equal(A.posts(g),A.posts(g),'même liste, même maillage');assert.equal(A.wrap(P),P);
});
test('arms-fps219 : façade de l’invité, fichiers voisins et valeurs gelées',()=>{
 const cur={v:2,seed:9,time:5,self:{x:100,y:100,mag:12,reload:0},host:{x:200,y:100,a:0},looks:{outfit:'coat',arm:'bow'},cars:[{x:300,y:100,a:0,type:'van',hp:9}],shots:[]};
 const scene=VW.createScene().read({cur,prev:null,t:1,self:{x:100,y:100,a:0},aim:0}),f=VW.fpsFacade(scene,{aim:0,pitch:0,settings:{}});assert.deepEqual(f.vertical175.presentation().traces,[]);assert.equal(f.units.find(u=>u.host218).visualEquipmentId,'bow');
 assert.ok(Object.isFrozen(R));const src=fs.readFileSync(path.join(__dirname,'../src/arms-fps219.js'),'utf8');assert.doesNotMatch(src,/Math\.random|Date\.now|g\.random|\.fire\(|resources|bullet\(/);
});
