'use strict';
// K49 — apparences : règles, déblocage par faits réels, sauvegarde, anciennes campagnes, peinture par zones, image coopérative, page.
const test=require('node:test'),assert=require('node:assert/strict');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const C=require('../src/core.js'),R=C.Skins219Rules,L=require('../src/looks219.js'),A=require('../src/looks-art219.js'),S=require('../src/coop-session217.js'),UI=require('../src/coop-ui217.js');
const zero=()=>Object.fromEntries(['held','kills','headshots','tier','guarded','outposts','lost','fallen','works','sites','clinics','spring','summer','autumn','winter'].map(k=>[k,0]));
let G=null;function game(){if(!G){G=bootDocument134();globalThis.DeadwallCoopHost217.install(G.g,G.doc);globalThis.DeadwallCoopUI217.install(G.g,G.doc);}G.g.startNew('standard','17117');G.g.campaignIntro132?.skip?.();return G.g;}
const mod=raw=>raw.expansions127.modules.looks219;
function openAll(g){const raw=g.serialize();mod(raw).unlocked=R.catalog.map(l=>l.id);g.restoreSave(raw);}

test('looks219 : vingt-sept apparences gelées, un dessin chacune, une condition atteignable chacune',()=>{
 assert.ok(R.catalog.length>=24);assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.catalog)&&R.catalog.every(l=>Object.isFrozen(l)&&Object.isFrozen(l.need)));
 assert.equal(new Set(R.catalog.map(l=>l.id)).size,R.catalog.length);assert.deepEqual(R.catalog.map(l=>l.id).sort(),Object.keys(A.LOOKS).sort());
 for(const t of ['weapon','outfit','vehicle'])assert.ok(R.catalog.filter(l=>l.target===t).length>=8,t);
 for(const l of R.catalog){assert.ok(l.provisoire&&l.name&&l.text.length<=60,l.id);assert.ok(Object.keys(l.need).length&&Object.keys(l.need).every(k=>k in zero()),l.id);assert.doesNotMatch(L.wish(l),/undefined|NaN/);assert.equal(L.met(l,zero()),false,l.id);
  for(const [k,n] of Object.entries(l.need)){assert.equal(L.met(l,{...zero(),[k]:n}),true);assert.equal(L.met(l,{...zero(),[k]:n-1}),false);}}
 // Une ancienne campagne sans saisons ni routes gardées peut tout ouvrir par une autre voie.
 const old={...zero(),held:30,kills:1e4,headshots:1e3,tier:3,sites:60,fallen:3,works:1,clinics:1};assert.deepEqual(R.catalog.filter(l=>!L.met(l,old)).map(l=>l.id),[]);
});
test('looks219 : un fait ouvre, l’ouverture reste, rien d’autre ne change',()=>{
 const g=game();assert.deepEqual(g.looks219.snapshot().unlocked,[]);assert.equal(g.looks219.choose('weapon','canvas','pistol').ok,false);
 const before=JSON.stringify([g.resources,g.random,g.nextId]);g.stats.headshots=100;assert.deepEqual(g.looks219.survey(true),['blued']);g.stats.headshots=0;assert.deepEqual(g.looks219.survey(true),[]);assert.deepEqual(g.looks219.snapshot().unlocked,['blued']);
 g.wave=2;assert.ok(g.looks219.survey(true).includes('canvas'));g.wave=1;assert.equal(JSON.stringify([g.resources,g.random,g.nextId]),before);
 const spec=JSON.stringify(g.arsenal134.weaponSpec()),id=g.arsenal134.visualEquipment().id;assert.ok(g.looks219.choose('weapon','blued',id).ok);assert.equal(JSON.stringify(g.arsenal134.weaponSpec()),spec,'aucun effet');assert.equal(g.looks219.weapon(id),'blued');
 assert.equal(g.looks219.choose('outfit','blued').ok,false);assert.equal(g.looks219.choose('outfit','coat').ok,false);assert.equal(g.looks219.choose('hat','blued').ok,false);assert.ok(g.looks219.choose('weapon',null,id).ok);assert.equal(g.looks219.weapon(id),null);
});
test('looks219 : le relevé suit l’horloge du jeu',()=>{const g=game();g.stats.headshots=100;for(let i=0;i<90;i++)g.update(1/30);assert.ok(g.looks219.snapshot().unlocked.includes('blued'));});
test('looks219 : sauvegarde relue, ancienne campagne ouverte, registre altéré refusé',()=>{
 const g=game();openAll(g);assert.ok(g.looks219.choose('weapon','winter','bow').ok&&g.looks219.choose('outfit','snow').ok&&g.looks219.choose('mates','patched').ok&&g.looks219.choose('vehicle','roofCar').ok);
 const raw=JSON.parse(JSON.stringify(g.serialize()));g.startNew('standard','42');assert.equal(g.looks219.chosen('outfit'),null);g.restoreSave(raw);assert.deepEqual(mod(g.serialize()),mod(raw));assert.equal(g.looks219.weapon('bow'),'winter');
 const old=JSON.parse(JSON.stringify(raw));delete old.expansions127.modules.looks219;assert.doesNotThrow(()=>g.restoreSave(old));assert.deepEqual(g.looks219.snapshot(),L.initial());
 const ok=mod(raw);for(const bad of [null,[],{...ok,version:2},{...ok,extra:1},{...ok,unlocked:['x']},{...ok,unlocked:['snow','snow']},{...ok,outfit:'roofCar'},{...ok,unlocked:[]},{...ok,weapons:{bow:'snow'}},{...ok,weapons:{constructor:'winter'}},{...ok,vehicle:5}])assert.throws(()=>L.validate(bad),/Apparences/,JSON.stringify(bad)?.slice(0,60));
});
test('looks219 : peinture par zones, jamais toute l’image ; deux apparences diffèrent',()=>{
 let cv;try{cv=require('@napi-rs/canvas');}catch{return;}
 const before=A.canvas;A.canvas=(w,h)=>cv.createCanvas(w,h);
 try{
  const im=cv.createCanvas(90,30),c=im.getContext('2d');c.fillStyle='#8a5a30';c.fillRect(0,0,30,30);c.fillStyle='#777a7c';c.fillRect(30,0,30,30);// bois, métal, vide
  const read=x=>x.getContext('2d').getImageData(0,0,90,30).data,src=read(im),seen=new Set();
  for(const [zone,at] of [['bois',10],['métal',45]]){let kept=0;for(const l of R.catalog.filter(l=>l.target==='weapon')){const d=read(A.repaint(im,[0,0,90,30],'arm',l.id));assert.equal(d[(10*90+75)*4+3],0,'le vide reste vide');let diff=0;for(let y=0;y<30;y++)for(let x=at-8;x<at+8;x++){const i=(y*90+x)*4;if(Math.abs(d[i]-src[i])+Math.abs(d[i+1]-src[i+1])+Math.abs(d[i+2]-src[i+2])>12)diff++;}if(!diff)kept++;seen.add(l.id+Buffer.from(d).toString('base64').slice(0,4000));}assert.ok(kept<10,zone);}
  const brushed=read(A.repaint(im,[0,0,90,30],'arm','brushed')),i=(12*90+10)*4;assert.deepEqual([...brushed.slice(i,i+3)],[...src.slice(i,i+3)],'acier brossé : le bois reste intact');
  const raws=R.catalog.filter(l=>l.target==='weapon').map(l=>Buffer.from(read(A.repaint(im,[0,0,90,30],'arm',l.id))).toString('base64'));assert.equal(new Set(raws).size,raws.length);
 }finally{A.canvas=before;A.clear();}
});
test('looks219 : clé coopérative facultative, bornée, relue sans confiance',()=>{
 const g=game();assert.deepEqual(g.looks219.frame(),{looks:{arm:'pistol'}},'sans apparence : la seule arme tenue');openAll(g);const id=g.arsenal134.visualEquipment().id;
 g.looks219.choose('weapon','convoy',id);g.looks219.choose('outfit','nightwatch');g.looks219.choose('mates','nightwatch');g.looks219.choose('vehicle','convoyCar');
 const f=g.looks219.frame();assert.ok(JSON.stringify(f.looks).length<=R.frame);const out=[],CODE='LOOKS219';
 assert.equal(g.coopHost217.open({link:{send:m=>out.push(JSON.parse(JSON.stringify(m))),close(){}},code:CODE}).ok,true);g.coopHost217.receive({type:'hosting',protocol:217,code:CODE});
 const guest=S.createGuest({name:'Lise',role:'district'});g.coopHost217.receive({type:'relay',protocol:217,peer:1,message:guest.hello(CODE)});
 const view=g.coopHost217.view(1);assert.deepEqual(view.looks,f.looks);assert.ok(Buffer.byteLength(JSON.stringify(view))<=C.CoopPlay217Rules.relay.hostChars);
 const d=UI.decode(JSON.parse(JSON.stringify(view)));assert.deepEqual(d.looks,{outfit:'nightwatch',arm:id,weapon:'convoy',mates:'nightwatch',car:'convoyCar'});
 assert.equal(UI.decode({v:2,self:{x:0,y:0}}).looks,null,'hôte sans la clé');assert.equal(L.readFrame({outfit:'roofCar',arm:'constructor',weapon:{},car:'<b>',mates:7}),null);assert.equal(C.CoopSuite219Rules.revision,222);
 const VW=require('../src/coop-views218.js'),scene=VW.createScene().read({cur:d,prev:null,t:1,self:{x:0,y:0,a:0},aim:0});assert.equal(scene.host.look219.outfit,'nightwatch');assert.equal(scene.host.visualEquipmentId,id);g.coopHost217.close?.();
});
test('looks219 : page de l’armurerie, choix, condition affichée, focus gardé',()=>{
 const g=game();const raw=g.serialize();mod(raw).unlocked=['canvas','coat'];g.restoreSave(raw);const ui=g.arsenalUI134,btn=a=>ui.element.querySelectorAll('button').find(b=>b.dataset.action===a);
 assert.equal(ui.open('looks'),true);assert.equal(btn('tab:looks').getAttribute('aria-pressed'),'true');for(const t of ['weapon','outfit','mates','vehicle'])assert.ok(btn('look-target:'+t));
 btn('look:canvas').click();assert.equal(btn('look:canvas').getAttribute('aria-pressed'),'true');const id=g.arsenal134.visualEquipment().id;assert.equal(g.looks219.weapon(id),'canvas');
 const shut=btn('look:d17');assert.equal(shut.disabled,true);assert.match(ui.element.querySelectorAll('small').find(n=>n.id===shut.getAttribute('aria-describedby')).textContent,/Tenir 5 vagues\. 0 \/ 5/);
 // Vingt armes possédées : une seule liste, l'arme choisie se garde, l'arme en main reste la première proposée.
 const real=g.arsenal134,twenty=Object.values(C.Arsenal134Rules.catalog).filter(d=>d.category!=='deployed').slice(0,20);g.arsenal134={...real,view:()=>{const v=real.view();return{...v,locker:[...v.locker,...twenty.map((d,i)=>({uid:9000+i,id:d.id,health:1,ammo:0}))]};}};
 try{btn('tab:looks').click();const pick=()=>ui.element.querySelectorAll('select').find(s=>s.dataset.action==='look-arm');assert.ok(pick().children.length>=20);assert.equal(ui.element.querySelectorAll('.looks219-arms').length,1);assert.equal(pick().value,id);pick().value=twenty[19].id;pick().dispatch('change');assert.equal(pick().value,twenty[19].id);}finally{g.arsenal134=real;}btn('tab:looks').click();
 btn('look-target:outfit').click();btn('look:coat').click();assert.equal(g.looks219.chosen('outfit'),'coat');btn('look:none').click();assert.equal(g.looks219.chosen('outfit'),null);
 btn('tab:catalog').click();assert.ok(btn('feed:bolts')&&btn('feed:flares'));const text=ui.element.querySelectorAll('p').map(p=>p.textContent).join('|');assert.match(text,/Bruit 6 m/);ui.close();
});
test('looks219 : la livrée atteint les deux peintres de véhicules, sans changer le véhicule sans livrée',()=>{
 require('../src/assets136.js');const Art=globalThis.DeadwallAssets136,V=C.WorldEvolution.RULES.vehicles,before=A.vehicle?globalThis.DeadwallLooksArt219:null,calls=[],plain=[];
 const c=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:()=>{},set:(o,k,v)=>(o[k]=v,true)}),art={images:new Proxy({},{get:()=>({width:2048,height:2048})}),blit:(...a)=>{plain.push(a[1]);return true;}};
 globalThis.DeadwallLooksArt219={...before,vehicle:(...a)=>{calls.push(a.at(-1));return true;}};
 try{for(const type of ['van','bus','truck','buggy']){calls.length=plain.length=0;Art.drawVehicle139(c,art,type,V[type].w,V[type].h,{look:'careCar',identity:1});assert.deepEqual([calls.length,plain.length],[1,0],type);Art.drawVehicle139(c,art,type,V[type].w,V[type].h,{identity:1});assert.equal(calls.length,1);assert.equal(plain.length,1,type);}}
 finally{globalThis.DeadwallLooksArt219=before;}
});
