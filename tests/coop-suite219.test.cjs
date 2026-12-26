'use strict';
// Coopération, suite 219 : réserves de C6.2 à C8 (specs/cooperation). Géants, amas, cadavres, gisements, véhicules et relief
// dans l'image de l'invité ; révision vérifiée à l'entrée ; hôte protégé d'un invité fautif ou malveillant ; chef de sortie
// visible sur les cartes de l'hôte ; dossiers qui posent la pause, un par un (C5.2).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),S=require('../src/coop-session217.js'),UI=require('../src/coop-ui217.js'),VW=require('../src/coop-views218.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const SU=C.CoopSuite219Rules,R=C.CoopPlay217Rules,P=217,CODE='SUITE219',ROOT=path.join(__dirname,'..');

function campaign(open12=false){
 const {g,doc}=bootDocument134();
 globalThis.DeadwallCoopHost217.install(g,doc);globalThis.DeadwallCoopUI217.install(g,doc);VW.install(g);
 if(open12)assert.notEqual(g.startNew('standard','17117','classic','balanced',true,undefined,true),false);else g.startNew('standard','17117');
 g.campaignIntro132?.skip?.();return{g,doc};
}
function seat(g,role='district',peer=1){
 const out=[];
 if(!g.coopHost217.code()||g.coopHost217.overview().status!=='open'){
  g.__out219=out;assert.equal(g.coopHost217.open({link:{send:m=>g.__out219.push(JSON.parse(JSON.stringify(m))),close(){}},code:CODE}).ok,true);g.coopHost217.receive({type:'hosting',protocol:P,code:CODE});}
 const guest=S.createGuest({name:'Lise',role});
 g.coopHost217.receive({type:'relay',protocol:P,peer,message:guest.hello(CODE)});
 for(const m of g.__out219.filter(m=>m.peer===peer&&m.message))guest.receive(m.message);
 const raw=message=>g.coopHost217.receive({type:'relay',protocol:P,peer,message});
 return{guest,out:g.__out219,raw,push:(kind,data)=>raw(guest.intent(kind,data))};
}
const steps=(g,n,dt=1/30)=>{for(let i=0;i<n;i++)g.update(dt);};
const stamp=d=>{const c={...d};delete c.timestamp;return JSON.stringify(c);};
// Contexte 2D factice : compte les appels ; tout le reste est sans effet.
function context(){
 const calls={},gradient={addColorStop(){}},base={canvas:{width:1280,height:720}};
 return{calls,ctx:new Proxy(base,{get:(t,k)=>k in t?t[k]:(typeof k==='string'?(...a)=>{(calls[k]||=[]).push(a);return /Gradient|Pattern/.test(k)?gradient:k==='measureText'?{width:10}:undefined;}:undefined),set:(t,k,v)=>{t[k]=v;return true;}})};
}
// Cité garnie : mur chargé, cadavres, géant, voiture et camion autour de l'invité.
function furnish(g){
 const c=g.core(),B=c.constructor,at={x:c.x+80,y:c.y+30};let wall=null;
 for(let k=-9;k<=9&&!wall;k++){const b=new B(g.nextId++,'woodWall',c.gx+10,c.gy+k,0,1);if(g.world.placement(b.def,b.gx,b.gy,0).valid){g.world.add(b);wall=b;}}
 assert.ok(wall,'un mur posé');wall.corpseLoad=40;
 for(let i=0;i<200;i++)g.corpses.push({x:at.x+(i%20)*12,y:at.y+Math.floor(i/20)*12,kind:'walker',age:1,rotation:i*.3,scale:1});
 g.corpses.push({x:at.x,y:at.y,kind:'runner',age:0,rotation:0,scale:1,altitude:3});
 const giant={id:901,kind:'colossus',x:at.x+200,y:at.y+100,health:C.VerticalCitadel175.siege.kinds.colossus.health/2,windup:.4,yaw:1,cooldown:0,target:null};
 const V=g.vertical175,shown=V.presentation();
 g.vertical175=Object.freeze({...V,presentation:()=>({...V.presentation(),giants:[giant]}),pressure:()=>[{site:wall.id,side:1,height:1.5}]});
 const car={id:1,x:at.x-60,y:at.y,angle:.5,health:200,driving:false,regionAway:false,metric174:1,cargo:C.makeBag(),fuel:5};
 g.expeditions=Object.freeze({...g.expeditions,car:()=>car});
 g.territories=Object.freeze({...g.territories,truckEntities:()=>[{id:1,x:at.x+90,y:at.y,angle:1,phase:'outbound',health:120}]});
 return{wall,giant,car,shown};
}

test('Suite 219 règles : objet gelé, révision distincte du protocole, plafonds positifs',()=>{
 assert.ok(Object.isFrozen(SU)&&Object.isFrozen(SU.frame));assert.equal(SU.revision,222,'murs frappés et bâtiments en feu (K33)');assert.equal(C.CoopSession217Rules.protocol,217);
 for(const [k,v] of Object.entries(SU.frame))assert.ok(Number.isSafeInteger(v)&&v>0&&v<=200,k);
 assert.ok(SU.staticEvery>=1&&SU.staticEvery/R.frame.hz<=1,'décor lent rafraîchi au moins une fois par seconde');
});

test('Suite 219 entrée : une autre révision est refusée en clair, à l’entrée comme à la reprise ; aucun siège n’est pris',()=>{
 const {g}=campaign(),a=seat(g);assert.equal(a.guest.overview().status,'seated');
 for(const [k,extra] of [[7,{}],[8,{revision:SU.revision-1}],[9,{revision:SU.revision+1}],[10,{revision:SU.revision-1,resume:a.guest.token()}]]){
  const from=a.out.length;g.coopHost217.receive({type:'relay',protocol:P,peer:k,message:{type:'hello',protocol:P,code:CODE,name:'Ancien',role:'district',...extra}});
  const back=a.out.slice(from).filter(m=>m.peer===k);assert.deepEqual(back.map(m=>m.message?.type||m.type),['refused','drop']);assert.equal(back[0].message.reason,'version');
 }
 assert.equal(g.coopHost217.overview().guests.length,1);
 for(const revision of ['219',-1,1.5,NaN,null])assert.equal(S.normalizeHello({type:'hello',protocol:P,code:CODE,name:'X',role:'district',revision}),null,String(revision));
 assert.equal(S.normalizeHello({type:'hello',protocol:P,code:CODE,name:'X',role:'district',revision:SU.revision,stock:5}),null,'clé de plus refusée');
 g.coopHost217.close();
});

test('Suite 219 image : géant, amas, cadavres, gisements, véhicules ; plafonds, budget du relais, rien d’écrit chez l’hôte',()=>{
 const {g}=campaign(),a=seat(g),f=furnish(g),before=stamp(g.serialize()),v=g.coopHost217.view(1);
 assert.equal(stamp(g.serialize()),before,'lecture seule');
 assert.equal(v.giants.length,1);assert.equal(v.gk[v.giants[0][1]],'colossus');assert.equal(v.giants[0][4],50);assert.equal(v.giants[0][6],1);
 assert.deepEqual(v.piles,[[f.wall.id,1,1.5]]);assert.equal(v.b.find(b=>b[0]===f.wall.id)[8],40);
 assert.equal(v.corpses.length,SU.frame.maxCorpses,'plafond des cadavres');
 assert.ok(v.n.length>0&&v.n.length<=SU.frame.maxNodes);assert.ok(v.n.every(n=>n.length===11&&n.every(Number.isFinite)));
 assert.equal(v.cars.length,1);assert.equal(v.trucks.length,1);assert.equal(v.relief,undefined,'carte plate : aucun relief');
 assert.ok(Buffer.byteLength(JSON.stringify(v))<=R.relay.hostChars);
 console.log('# suite 219 image garnie : '+Buffer.byteLength(JSON.stringify(v))+' octets, '+v.n.length+' gisements, '+v.corpses.length+' cadavres');
 // Décor lent : une image sur `staticEvery` ; l'invité garde le précédent.
 a.out.length=0;steps(g,120);const frames=a.out.filter(m=>m.message?.type==='frame').map(m=>m.message.view);
 assert.ok(frames.length>=SU.staticEvery*2);assert.equal(frames.filter(x=>x.fixed===1).length,Math.ceil(frames.length/SU.staticEvery));assert.equal(frames[0].fixed,1,'première image complète');
 const first=UI.decode(frames[0]),second=UI.decode(frames[1],first);assert.ok(first.nodes.length>0);assert.equal(second.nodes,first.nodes);assert.equal(second.corpses,first.corpses);
 g.coopHost217.close();
});

test('Suite 219 budget : sur une image trop lourde, le décor ajouté cède avant les bâtiments et les infectés',()=>{
 const {g}=campaign();seat(g);const c=g.core(),B=c.constructor;furnish(g);
 for(let r=8;r<=28;r+=2)for(let k=-r;k<=r;k++)for(const [x,y] of [[k,-r],[k,r],[-r,k],[r,k]]){if(g.world.atCell(c.gx+x,c.gy+y))continue;const b=new B(g.nextId++,'woodWall',c.gx+x,c.gy+y,0,1);if(g.world.placement(b.def,b.gx,b.gy,0).valid)g.world.add(b);}
 for(let i=0;i<500;i++){g.spawnZombie('walker');const z=g.zombies.at(-1);z.x=c.x+(i%25)*20;z.y=c.y+Math.floor(i/25)*20;}
 for(let i=0;i<300;i++)g.world.nodes.push({id:9000000+i,type:'scrap',x:c.x+(i%20)*30,y:c.y+(i%15)*30,amount:9,maxAmount:10,radius:44,variant:2,renderSize:120,metric202:1,body202:{w:123.4,h:234.5}});
 const V=g.vertical175;g.vertical175=Object.freeze({...V,geometry:()=>Array.from({length:64},(_,i)=>({type:'deck',owner:c.id,x:100.5,y:100.5,z:12.5+i,w:20.5,h:20.5,d:10.5}))});
 for(let i=0;i<48;i++)g.units.push({id:8000000+i,kind:'worker',x:c.x,y:c.y,facing:1.234,health:50,maxHealth:100,dead:false});
 // Fosses, bûcher et grands ouvrages au complet : leurs listes restent entières, le reste cède autour.
 const cell=C.TILE,pits=Array.from({length:20},(_,i)=>({kind:i?'closed':'pit',left:(c.gx-10+i)*cell,top:c.gy*cell,right:(c.gx-6+i)*cell,bottom:(c.gy+3)*cell,digging:false,progress:1,fill:.5,wear:.25,text:'FOSSE 60/120'}));g.corpseChain217={...g.corpseChain217,views:()=>pits};
 const giants=[...Object.entries(C.GreatWorks217Rules.works),...Object.entries(C.GreatWorks219Rules.works)].map(([id,w])=>({id,left:(c.gx-8)*cell,top:(c.gy-8)*cell,right:(c.gx-8+w.site.size[0])*cell,bottom:(c.gy-8+w.site.size[1])*cell,steps:1,building:true,share:.4,scarred:true}));g.greatWorks217={...g.greatWorks217,silhouettes:()=>giants.slice(0,2)};g.greatWorks219={...g.greatWorks219,silhouettes:()=>giants.slice(2)};
 const light=g.coopHost217.view(1),bytes=Buffer.byteLength(JSON.stringify(light));assert.ok(bytes<=R.relay.hostChars,String(bytes));console.log('# suite 219 image chargée : '+bytes+' octets, '+light.b.length+' bâtiments, '+light.z.length+' infectés, '+light.n.length+' gisements, '+light.corpses.length+' cadavres');
 assert.ok(light.b.length>=200&&light.z.length>=150,light.b.length+' bâtiments, '+light.z.length+' infectés');
 assert.equal(light.places.length,SU.frame.maxPlaces);assert.equal(light.works.length,giants.length-1);assert.ok(light.pan.length);
 assert.ok(light.corpses.length<SU.frame.maxCorpses,'les cadavres cèdent les premiers');
 g.coopHost217.close();
});

test('Suite 219 décodage : lignes mal formées, listes géantes et types inconnus ignorés ; image d’origine intacte',()=>{
 const bad={v:2,self:{x:0,y:0},gk:['colossus','__proto__'],giants:[[1,0,5,5,50,0,0],[2,1,5,5,50,0,0],[3,9,5,5,50,0,0],[4,0,NaN,5,50,0,0],'x',null],fixed:1,nk:['wood'],sk:[],n:Array.from({length:5000},(_,i)=>[i,0,1,1,50,20,0,0,-1,0,0]),
  corpses:[[1,2]],cars:[[0,0,0,{},1,1,1,0,1,1]],trucks:'non',piles:[[1,9,2]],banks:[[1,8]],c:[1],relief:'<script>',quarters:[[1,1,'Q',[[0,1,1,1,1,1],['x']]],[null]],pk:['tente']};
 const copy=JSON.stringify(bad),d=UI.decode(bad);
 assert.deepEqual(d.giants.map(e=>e.id),[1]);assert.equal(d.nodes.length,SU.frame.maxNodes);assert.equal(d.corpses.length,0);assert.equal(d.cars.length,0);assert.equal(d.trucks.length,0);assert.equal(d.piles.length,0);assert.equal(d.core,null);assert.equal(d.relief,null);
 assert.equal(d.quarters.length,1);assert.equal(d.quarters[0].pieces.length,1);assert.equal(JSON.stringify(bad),copy);
 const old=UI.decode({v:2,self:{x:0,y:0}});for(const k of ['giants','piles','cars','trucks','nodes','corpses','quarters'])assert.deepEqual(old[k],[],k);
});

test('Suite 219 vues : 2,5D et dessus peignent les éléments ajoutés sans panne, sans tirage ni écriture',()=>{
 const {g}=campaign();seat(g);furnish(g);const cur=UI.decode(g.coopHost217.view(1)),copy=JSON.stringify(cur),saved=stamp(g.serialize());
 const random=Math.random;let draws=0;Math.random=()=>{draws++;return .5;};
 try{
  const faults=[],{ctx,calls}=context(),views=VW.createViews({game:g});
  assert.equal(views.iso(ctx,{prev:cur,cur,t:.5,self:cur.self},{width:1280,height:720,faults}),true);assert.deepEqual(faults,[]);
  const texts=calls.fillText.map(a=>String(a[0]));assert.ok(texts.includes(C.VerticalCitadel175.siege.kinds.colossus.name),'géant nommé');
  const top=context();assert.equal(UI.paint(top.ctx,{prev:null,cur,t:1,self:cur.self,width:1280,height:720}),true);assert.ok(top.calls.fillText.some(a=>/50 %/.test(a[0])));
 }finally{Math.random=random;}
 assert.equal(draws,0);assert.equal(JSON.stringify(cur),copy);assert.equal(stamp(g.serialize()),saved);
 // Façade FPS : géants, piles et gisements passent au peintre existant.
 const scene=VW.createScene(),f=VW.fpsFacade(scene.read({prev:null,cur,t:1,self:cur.self}),{});
 assert.equal(f.vertical175.presentation().giants.length,1);assert.equal(f.vertical175.pressure().length,1);assert.equal(f.world.nodes.length,cur.nodes.length);
 const again=scene.read({prev:cur,cur,t:1,self:cur.self});assert.equal(again.nodes[0],f.world.nodes[0],'objets d’affichage stables');
 g.coopHost217.close();
});

test('Suite 219 relief : la génération 12 est refaite à l’identique chez l’invité ; une empreinte fausse laisse le sol plat, annoncé',()=>{
 const {g}=campaign(true);const a=seat(g);assert.equal(a.guest.overview().status,'seated');
 const view=g.coopHost217.view(1),cur=UI.decode(view);assert.equal(view.relief,g.world.terrain217.digest);
 assert.ok(g.quarterDecor218.plan().quarters.length>0);
 const saved=stamp(g.serialize()),nextId=g.nextId,F=globalThis.DeadwallTerrainFPS217,views=VW.createViews({game:g});
 assert.equal(views.reliefReady(cur),true);
 const scene=VW.createScene().read({prev:null,cur,t:1,self:cur.self}),f=VW.fpsFacade(scene,{game:g});
 assert.notEqual(f.world,g.world,'monde d’affichage distinct');
 for(let k=0;k<400;k++){const x=(k*97)%6144,y=(k*193)%6144;assert.equal(F.elevation(f.world,x,y),F.elevation(g.world,x,y));}
 assert.ok(Math.abs(f.vertical175.muzzle().z-(C.VerticalCitadel175.eyeHeight||1.7)-F.elevation(g.world,cur.self.x,cur.self.y))<1e-9,'œil posé sur le sol');
 const faults=[],{ctx}=context();assert.equal(views.iso(ctx,{prev:null,cur,t:1,self:cur.self},{width:1280,height:720,faults}),true);assert.deepEqual(faults,[]);
 assert.equal(stamp(g.serialize()),saved);assert.equal(g.nextId,nextId);
 const wrong={...cur,relief:'00000000'};assert.equal(views.reliefReady(wrong),false);
 assert.equal(VW.fpsFacade(VW.createScene().read({prev:null,cur:wrong,t:1,self:cur.self}),{game:g}).world.terrain217,undefined);
 // Un chef de sortie reste refusé en génération 12.
 const b=seat(g,'sortie',2);assert.equal(b.guest.overview().status,'refused');assert.equal(b.guest.overview().reason,'role');
 g.coopHost217.close();
});

test('Suite 219 abords : routes, hameaux et obstacles d’une carte plate refaits à l’identique depuis la graine',()=>{
 const {g}=campaign();seat(g);const cur=UI.decode(g.coopHost217.view(1)),X=g.exploration125;assert.equal(cur.plan,X.plan.layoutRevision);
 const P2=VW.createViews({game:g}).surroundings(cur),E=globalThis.DeadwallExploration125;assert.deepEqual(P2.solids,E.physicalSolids134(X.plan));assert.ok(P2.houses.length>0);
 const x=P2.houses[0].b,self={...cur.self,x:x.x,y:x.y+200},faults=[],{ctx}=context();
 assert.equal(VW.createViews({game:g}).iso(ctx,{prev:null,cur:{...cur,self},t:1,self},{width:1280,height:720,faults}),true);assert.deepEqual(faults,[]);
 assert.equal(UI.decode({self:{},plan:9}).plan,0);g.coopHost217.close();
});

test('Suite 219 hôte protégé : ni rafale d’annonces, ni invité fautif, ni message difforme n’arrêtent la partie',()=>{
 const {g}=campaign(),a=seat(g);const notes=[];const notify=g.notify;g.notify=function(text,...r){notes.push(String(text));return notify.call(this,text,...r);};
 const flood=(s,kind,make,n)=>{for(let i=0;i<n;i++){s.push(kind,make(i));g.update(1/60);for(const m of g.__out219.splice(0))if(m.message)s.guest.receive(m.message);}};
 flood(a,'hold',()=>({district:'ring:99'}),40);assert.ok(notes.filter(t=>/district/.test(t)).length<=1,'une annonce par changement');
 const stock={...g.resources};
 for(const m of [null,5,'x',[],{type:'intent'},{type:'intent',protocol:P,seq:1e99,kind:'move',data:{x:1,y:0}},{type:'intent',protocol:P,seq:999,kind:'stock',data:{wood:1e9}},{type:'intent',protocol:P,seq:999,kind:'move',data:{x:9,y:9}},{type:'intent',protocol:P,seq:999,kind:'search',data:{on:true}},{type:'frame',protocol:P},{type:'hello',protocol:P}])assert.doesNotThrow(()=>a.raw(m));
 assert.deepEqual({...g.resources},stock);
 // Le pas de l'avatar échoue : l'invité est retiré et prévenu, la partie avance.
 const move=g.moveFriendly;g.moveFriendly=function(u,...r){if(u.guest217)throw Error('panne');return move.call(this,u,...r);};const warn=console.warn;console.warn=()=>{};
 try{const at=g.elapsed;a.push('move',{x:1,y:0});assert.doesNotThrow(()=>steps(g,10));assert.ok(g.elapsed>at);}finally{g.moveFriendly=move;console.warn=warn;}
 assert.equal(g.coopHost217.overview().guests.length,0);assert.ok(g.__out219.some(m=>m.message?.type==='closed'));
 assert.equal(g.coopHost217.overview().status,'open','la cité reste ouverte');
 const again=seat(g,'district',5);assert.equal(again.guest.overview().status,'seated');g.coopHost217.close();
});

test('Suite 219 chef de sortie : signaux espacés ; visible sur l’atlas et la minicarte de l’hôte ; voiture du Commandant dans son image',()=>{
 const {g}=campaign(),F=g.frontier;let near=null;
 g.frontier=Object.freeze({...F,active:()=>near?true:F.active(),position:()=>near?{...F.position(),active:true,x:near.x+3,y:near.y,z:0,car:{id:1,x:near.x+5,y:near.y,a:.2}}:F.position()});
 const b=seat(g,'sortie');assert.equal(b.guest.overview().status,'seated');
 const notes=[];const notify=g.notify;g.notify=function(t,...r){notes.push(String(t));return notify.call(this,t,...r);};
 for(let i=0;i<30;i++){b.push('ping',{x:1,y:1});g.update(1/60);for(const m of g.__out219.splice(0))if(m.message)b.guest.receive(m.message);}
 assert.equal(notes.filter(t=>/^Signal de/.test(t)).length,1);
 const cam={screen:()=>({x:100,y:100}),width:400,height:300},on=context();g.coopHost217.drawAtlas(on.ctx,cam);assert.ok(on.calls.fillText.some(a=>a[0]==='Lise'));
 assert.equal(g.coopHost217.view(1).hostCar,undefined);
 near=g.coopHost217.sorties()[0];const view=g.coopHost217.view(1);assert.equal(view.hostCar.length,5);
 const p=context();assert.equal(globalThis.DeadwallCoopSortie218.paint(p.ctx,{prev:null,cur:view,t:1,self:view.self,width:800,height:600}),true);assert.ok(p.calls.fillText.some(a=>a[0]==='COMMANDANT'));
 near=null;g.coopHost217.close();const off=context();g.coopHost217.drawAtlas(off.ctx,cam);assert.deepEqual(off.calls,{});
});

test('Suite 219 C5.2 : arsenal, équipement, carte et poste et introduction n’arrêtent pas le temps d’un invité ; la relève l’arrête, l’invité en est averti',()=>{
 const {g}=campaign(),X=g.exploration125,advance=()=>{g.saveTimer=0;steps(g,6);return g.saveTimer;};
 const dossiers=[['arsenal',()=>g.arsenalUI134.open(),()=>g.arsenalUI134.close()],
  ['équipement',()=>g.loadoutUI.open(),()=>g.loadoutUI.close()],['carte',()=>X.openMap(),()=>X.closeOverlay()],['poste',()=>g.showCommand(true),()=>g.showCommand(false)]];
 for(const guest of [false,true]){
  if(guest)seat(g);
  for(const [name,open,close] of dossiers){
   open();assert.ok(g.paused||g.activeOverlay,name+' : dossier ouvert');const paused=g.paused,overlay=g.activeOverlay,moved=advance();
   if(guest)assert.ok(moved>0,name+' : le temps continue');else assert.equal(moved,0,name+' : la pause solo reste');
   assert.equal(g.paused,paused,name);assert.equal(g.activeOverlay,overlay,name);close();assert.equal(g.paused,false,name+' : refermé');
  }
 }
 // La relève rend `update` sans pas tant qu'elle est ouverte : la cité attend, les images partent, l'invité lit pourquoi.
 const waiting=(name,text)=>{g.__out219.length=0;assert.equal(advance(),0,name);const frames=g.__out219.filter(m=>m.message?.type==='frame');assert.ok(frames.length>0,name+' : images envoyées');const cur=UI.decode(frames.at(-1).message.view);assert.equal(cur.host.wait,name);assert.match(UI.hud(cur),text);};
 g.campaignIntro132.replay();assert.equal(g.campaignIntro132.isOpen(),true);assert.ok(advance()>0,'introduction : le temps continue');assert.equal(g.coopHost217.view(1).host.wait,undefined);g.campaignIntro132.skip();assert.ok(advance()>0);
 g.player.invulnerable=0;g.damagePlayer(1e6);assert.equal(g.succession133.pending(),true);assert.equal(g.paused,true);
 waiting('releve',/la cité attend sa relève/);assert.equal(g.coopHost217.overview().guests.length,1);assert.equal(g.coopHost217.view(1).host.dead,1);
 g.coopHost217.receive({type:'gone',protocol:P,peer:1});assert.equal(g.coopHost217.live(),false);g.paused=true;assert.equal(advance(),0,'relève seul : le temps attend');
 g.coopHost217.close();
});

test('Suite 219 sources : aucun tirage ni horloge de jeu dans les vues, valeurs dans core.js, documents à jour',()=>{
 const read=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
 assert.ok(!/Math\.random|\.update\(|setInterval|Date\.now/.test(read('src/coop-views218.js')));
 assert.equal((read('src/core.js').match(/C\.CoopSuite219Rules=/g)||[]).length,1);
 assert.match(read('scripts/coop-server.mjs'),/revision: hello\.revision/);
 assert.ok(!/À venir : rôle de chef de sortie/.test(read('docs/GUIDE_COOPERATION.md')));
});

// ---- K27 : siège vu par l'invité.
const SV=C.SiegeView219Rules,View=require('../src/siege-view219.js');
test('K27 image : amas en feu, vivants entassés et brèches, plafonnés, relus et peints sans tirage ni écriture',()=>{
 const {g}=campaign();seat(g);const {wall}=furnish(g),c=g.core();wall.corpseLoad=12;
 const swap=(k,o)=>{g[k]=Object.freeze({...g[k],...o});};
 swap('corpseChain217',{fires:()=>[{...View.hearth(c,wall,12),load:12.4}],alight:id=>id===wall.id});swap('hordeMass219',{ramp:b=>b?.id===wall.id?6.26:0,masses:()=>[],massed:()=>0});
 swap('fallbackOrder',{breachList:()=>Array.from({length:40},(_,i)=>({id:7000+i,side:'east',name:'Mur',cells:{x:c.gx+12,y:c.gy-8+i,width:1,height:1}}))});
 const view=g.coopHost217.view(1);assert.deepEqual(view.fires,[[wall.id,12]]);assert.deepEqual(view.ramps,[[wall.id,6.3]]);assert.equal(view.breaches.length,SV.frame.maxBreaches);assert.ok(view.breaches.every(r=>r.length===6&&r.every(Number.isFinite)));
 assert.ok(Buffer.byteLength(JSON.stringify(view))<=R.relay.hostChars);
 const cur=UI.decode(view),saved=stamp(g.serialize()),copy=JSON.stringify(cur),faults=[],{ctx,calls}=context(),random=Math.random;let draws=0;Math.random=()=>{draws++;return .5;};
 let f;try{assert.equal(VW.createViews({game:g}).iso(ctx,{prev:null,cur,t:1,self:cur.self},{width:1280,height:720,faults}),true);
  assert.equal(UI.paint(context().ctx,{prev:null,cur,t:1,self:cur.self,width:1280,height:720}),true);f=VW.fpsFacade(VW.createScene().read({prev:null,cur,t:1,self:cur.self}),{});}finally{Math.random=random;}
 assert.deepEqual(faults,[]);assert.equal(draws,0);assert.equal(JSON.stringify(cur),copy);assert.equal(stamp(g.serialize()),saved);
 // Même amas chez l'invité que chez l'hôte : 12 corps et 6,3 vivants passent le premier seuil.
 const heap=globalThis.DeadwallCorpseHeaps217.heaps(f).find(h=>h.id===wall.id);assert.equal(heap.state,'franchi');assert.equal(heap.burning,true);assert.equal(f.corpseChain217.fires()[0].side,globalThis.DeadwallBattlefield.direction(c,wall));
 // Flammes : dessin commun des incendies, et l'ancien tracé quand ce dessin manque.
 const Heaps=globalThis.DeadwallCorpseHeaps217,Siege=globalThis.DeadwallSiegeView219,modern=context(),plain=context(),near={corpseChain217:f.corpseChain217,elapsed:3,settings:{},camera:{x:wall.x,y:wall.y,zoom:1},width:1280,height:720};
 assert.equal(Heaps.drawFires(modern.ctx,near),1);assert.ok(modern.calls.drawImage?.length>4,'langues de feu et fumée');assert.ok(!modern.calls.quadraticCurveTo?.length);
 try{globalThis.DeadwallSiegeView219=undefined;assert.equal(Heaps.drawFires(plain.ctx,near),1);}finally{globalThis.DeadwallSiegeView219=Siege;}
 assert.ok(plain.calls.quadraticCurveTo?.length>0,'tracé de repli');assert.ok(calls.drawImage?.length>=modern.calls.drawImage.length,'feu peint dans la vue de l’invité');
 const boxes=View.fpsBoxes(f,null,{x:wall.right/32+8,y:wall.y/32,z:5,yaw:Math.PI});assert.ok(boxes.some(b=>b.tint[0]>1),'feu visible en FPS');
 g.coopHost217.close();
});
test('K27 décodage : lignes du siège mal formées ou trop nombreuses ignorées',()=>{
 const d=UI.decode({v:2,self:{x:0,y:0},fires:[[1,5],[2],['x',1],[3,1e9]],ramps:[[1,NaN],[2,3]],breaches:[[1,9,0,0,1,1],[2,0,5,5,0,1],[3,1,5,5,900,1],...Array.from({length:99},(_,i)=>[i+10,0,i,0,1,1])]});
 assert.deepEqual(d.fires,[{id:1,load:5},{id:3,load:400}]);assert.deepEqual([...d.ramps],[[2,3]]);assert.ok(d.breaches.length<=SV.frame.maxBreaches);assert.equal(d.breaches[0].cells.width,64);
 const old=UI.decode({v:2,self:{x:0,y:0}});assert.deepEqual(old.fires,[]);assert.equal(old.ramps.size,0);assert.deepEqual(old.breaches,[]);
});
test('K29 grimpeurs : hauteur, étape et ouvrage de l’hôte, plafonnés, interpolés et peints à la même hauteur chez l’invité',()=>{
 const {g}=campaign();seat(g);const {wall}=furnish(g),stages=SV.stages,V=g.vertical175,ids=[];
 for(let i=0;i<40;i++){g.spawnZombie(i%2?'crawler':'runner');const z=g.zombies.at(-1);z.x=wall.x+i;z.y=wall.y+4;ids.push(z.id);}
 g.spawnZombie('walker');const low=g.zombies.at(-1);low.x=wall.x+30;low.y=wall.y+30;
 const height=new Map(ids.map((id,i)=>[id,2+i*.25])),flat={z:0,site:null,level:-1,stage:'ground',bridge:null};
 g.vertical175=Object.freeze({...V,enemyPose:e=>height.has(e?.id)?{z:height.get(e.id),site:wall.id,level:-1,stage:stages[ids.indexOf(e.id)%4],bridge:null}:flat});
 g.siegeView219=Object.freeze({...g.siegeView219,breaches:()=>[{id:7000,count:9},{id:1,count:3}]});g.fallbackOrder=Object.freeze({...g.fallbackOrder,breachList:()=>[{id:7000,side:'east',name:'Mur',cells:{x:wall.gx,y:wall.gy+2,width:1,height:1}}]});
 const saved=stamp(g.serialize()),view=g.coopHost217.view(1);assert.equal(stamp(g.serialize()),saved);
 assert.equal(view.climbers.length,SV.frame.maxClimbers);assert.ok(view.climbers.every(r=>r.length===4&&r.every(Number.isFinite)&&view.z.some(z=>z[0]===r[0])));assert.deepEqual(view.flows,[[7000,9]]);
 const cur=UI.decode(view),[id]=[...cur.climbers.keys()],p=cur.climbers.get(id);assert.ok(Math.abs(p.z-height.get(id))<=.051);assert.equal(p.stage,stages[ids.indexOf(id)%4]);assert.equal(p.site,wall.id);assert.equal(cur.breaches[0].count,9);
 // Entre deux images, la hauteur suit ; un infecté déjà vu au sol part du sol.
 const before={...cur,climbers:new Map([[id,{...p,z:0.5}]])},read=(prev,t)=>VW.createScene().read({prev,cur,t,self:cur.self});assert.ok(Math.abs(read(before,.5).poses.get(id).z-(p.z+.5)/2)<1e-9);assert.equal(read({...cur,climbers:new Map()},.5).poses.get(id).z,p.z/2);assert.equal(read(null,.5).poses.get(id).z,p.z);
 const scene=read(null,1),f=VW.fpsFacade(scene,{}),e=scene.zombies.find(z=>z.id===id);assert.equal(f.vertical175.enemyPose(e).z,p.z);assert.equal(f.vertical175.enemyPose(scene.zombies.find(z=>z.id===low.id)).z,0);
 assert.equal(View.look(f,e).phase,{climb:'escalade',fall:'chute',roof:'palier',stairs:'palier'}[p.stage]);
 // 2,5D : chaque grimpeur est peint relevé de sa hauteur, sans panne ni écriture.
 const {ctx,calls}=context(),faults=[],copy=JSON.stringify(view);assert.equal(VW.createViews({game:g}).iso(ctx,{prev:null,cur,t:1,self:cur.self},{width:1280,height:720,faults}),true);assert.deepEqual(faults,[]);
 for(const q of cur.climbers.values())assert.ok(calls.translate.some(a=>a[0]===0&&Math.abs(a[1]+q.z*C.VerticalCitadel175.projectedHeight)<1e-9),'levé de '+q.z);assert.equal(JSON.stringify(view),copy);
 const bad=UI.decode({v:2,self:{x:0,y:0},z:[],climbers:[[1,20,0,5],[2,20,9,5],[3,-4,0,5],[4,NaN,0,5],[5,1e9,1,5],'x',...Array.from({length:99},(_,i)=>[i+10,5,0,1])],flows:[[1,'x'],[2,3]]});
 assert.equal(bad.climbers.get(1).z,2);assert.equal(bad.climbers.get(5).z,C.VerticalCitadel175.maxHeight);for(const k of [2,3,4])assert.ok(!bad.climbers.has(k));assert.ok(bad.climbers.size<=SV.frame.maxClimbers);assert.equal(UI.decode({v:2,self:{x:0,y:0}}).climbers.size,0);
 g.coopHost217.close();
});
test('K27 région : section, vivants hostiles en vue, visées, tirs et morts dans l’image du chef de sortie ; rien à jouer',()=>{
 const {g}=campaign(),a=seat(g,'sortie');assert.equal(a.guest.overview().status,'seated');steps(g,4);
 const now=()=>{a.out.length=0;steps(g,12);return a.out.filter(m=>m.message?.type==='frame').at(-1).message.view;};
 const calm=now();for(const k of ['fighters','aims','volley','fallen'])assert.ok(!(k in calm),k+' absent sans combat');
 const {x,y}=calm.self,target={x:x+3,y},people=[{id:'vivant:nous:0',side:'nous',x:x+3,y,a:0,hp:30,max:60},{id:'vivant:eux:0',side:'eux',x:x+.6,y,a:3.1,hp:60,max:60,aiming:true,at:{...target,fixed:true}},{id:'loin',side:'nous',x:x+500,y,a:0,hp:60,max:60},{id:'mort',side:'nous',x,y,a:0,hp:0,max:60}];
 g.factionCombat219=Object.freeze({...g.factionCombat219,view:()=>({people,lines:[{x,y,tx:x+5,ty:y}]}),bodies:()=>Array.from({length:60},(_,i)=>({id:i,x:x+1,y:y+1,hp:i?0:20}))});
 const cur=now();assert.deepEqual(cur.fighters.map(e=>[e[0],e[1],e[5]]),[['vivant:eux:0',0,100],['vivant:nous:0',1,50]]);assert.equal(cur.aims.length,1);assert.equal(cur.aims[0][4],1);assert.equal(cur.volley.length,1);assert.equal(cur.fallen.length,SV.frame.maxFallen);
 assert.ok(!JSON.stringify(cur).includes('loin'));assert.ok(Buffer.byteLength(JSON.stringify(cur))<R.relay.hostChars);
 const Sortie=globalThis.DeadwallCoopSortie218,{ctx,calls}=context(),plain=context(),st=v=>({prev:null,cur:v,t:1,self:v.self,width:900,height:700});
 assert.equal(Sortie.paint(plain.ctx,st(calm)),true);assert.equal(Sortie.paint(ctx,st(cur)),true);assert.ok(calls.arc.length>plain.calls.arc.length);
 assert.equal(Sortie.paint(context().ctx,st({...calm,fighters:'x',aims:[[1]],volley:[null],fallen:[[NaN,0,0,0]]})),true);
 g.coopHost217.close();
});

// ---- K33 : murs frappés et bâtiments en feu chez l'invité.
test('K33 image : murs frappés et bâtiments en feu, plafonnés, relus, peints en 2,5D, de dessus et en FPS sans tirage ni écriture',()=>{
 const {g}=campaign();seat(g);const {wall}=furnish(g),c=g.core(),bare=Buffer.byteLength(JSON.stringify(g.coopHost217.view(1)));
 assert.deepEqual([g.coopHost217.view(1).hits,g.coopHost217.view(1).blazes],[[],[]]);
 const B=c.constructor,homes=[];for(let r=6;r<30&&homes.length<20;r+=3)for(let k=-9;k<=9&&homes.length<20;k+=3){const b=new B(g.nextId++,'house',c.gx+k,c.gy+r,0,1);if(g.world.placement(b.def,b.gx,b.gy,0).valid){g.world.add(b);homes.push(b);}}
 assert.ok(homes.length>SV.frame.maxBlazes);const lot=homes.map((b,i)=>({id:b.id,heat:40.2+i,age:i*3.4,spread:0,origin:'combat'}));
 g.siege=Object.freeze({...g.siege,snapshot:()=>({fires:lot,tanks:[],crew:[]})});wall.underAttack=.43;
 const saved=stamp(g.serialize()),view=g.coopHost217.view(1);assert.equal(stamp(g.serialize()),saved);
 assert.deepEqual(view.hits,[[wall.id,4]]);assert.equal(view.blazes.length,SV.frame.maxBlazes);assert.ok(view.blazes.every(r=>r.length===3&&r.every(Number.isInteger)));
 const full=Buffer.byteLength(JSON.stringify({hits:Array.from({length:SV.frame.maxHits},()=>[99999,5]),blazes:Array.from({length:SV.frame.maxBlazes},()=>[99999,100,999])}));
 assert.ok(full<1000&&Buffer.byteLength(JSON.stringify(view))<=R.relay.hostChars);console.log('# suite 219 K33 : image '+bare+' octets avec listes vides ('+JSON.stringify({hits:[],blazes:[]}).length+' de clés), listes pleines '+full+' octets');
 const cur=UI.decode(view),copy=JSON.stringify(cur),faults=[],{ctx,calls}=context(),random=Math.random;let draws=0;Math.random=()=>{draws++;return .5;};let f;
 try{assert.equal(VW.createViews({game:g}).iso(ctx,{prev:null,cur,t:1,self:cur.self},{width:1280,height:720,faults}),true);
  assert.equal(UI.paint(context().ctx,{prev:null,cur,t:1,self:cur.self,width:1280,height:720}),true);f=VW.fpsFacade(VW.createScene().read({prev:null,cur,t:1,self:cur.self}),{});}finally{Math.random=random;}
 assert.deepEqual(faults,[]);assert.equal(draws,0);assert.equal(JSON.stringify(cur),copy);assert.equal(stamp(g.serialize()),saved);
 assert.ok(calls.fillText.some(a=>/^FEU · /.test(a[0])),'incendie peint comme chez l’hôte');
 assert.equal(f.world.buildings.get(wall.id).underAttack,.4);assert.ok(View.airEntries(f,null).some(q=>q.id===wall.id),'poussière en 2,5D');
 const lit=f.world.buildings.get(cur.blazes[0].id),look=b=>({x:b.x/32,y:b.bottom/32+9,z:3,yaw:-Math.PI/2});
 assert.ok(View.fpsBoxes(f,null,look(lit)).some(b=>b.tint[0]>1),'flammes en FPS');assert.ok(View.fpsSmoke(f,null,look(lit)).some(p=>p.tint===SV.smoke.building.tint),'fumée en FPS');
 const face={x:wall.right/32+5,y:wall.y/32,z:2,yaw:Math.PI};assert.ok(View.fpsSmoke(f,null,face).some(p=>p.tint===SV.smoke.impact.tint),'poussière en FPS');
 // Le coup passé et le feu éteint disparaissent avec l'image suivante : l'invité ne prolonge rien.
 wall.underAttack=0;lot.length=0;const next=UI.decode(g.coopHost217.view(1)),scene=VW.createScene();scene.read({prev:null,cur,t:1,self:cur.self});
 const later=VW.fpsFacade(scene.read({prev:cur,cur:next,t:1,self:next.self}),{});assert.equal(later.world.buildings.get(wall.id).underAttack,0);assert.deepEqual(later.siege.snapshot().fires,[]);
 g.coopHost217.close();
});
test('K33 décodage : murs frappés et incendies mal formés ou trop nombreux ignorés',()=>{
 const d=UI.decode({v:2,self:{x:0,y:0},hits:[[1,5],[2],['x',1],[3,1e9],[4,-2],[5,NaN]],blazes:[[1,50,3],[2,0,3],[3,1e9,-4],[4,5],null,...Array.from({length:99},(_,i)=>[i+10,5,1])]});
 assert.deepEqual([...d.hits],[[1,.5],[3,.5]]);assert.deepEqual(d.blazes.slice(0,2),[{id:1,heat:50,age:3},{id:3,heat:100,age:0}]);assert.ok(d.blazes.length<=SV.frame.maxBlazes);
 const old=UI.decode({v:2,self:{x:0,y:0},hits:'non',blazes:{}});assert.equal(old.hits.size,0);assert.deepEqual(old.blazes,[]);
});

test('incendie d’un bâtiment : plus de langues quand la chaleur monte, moins en qualité légère, lecture seule',()=>{
 const V=require('../src/siege-view219.js'),was=globalThis.document,gradient={addColorStop(){}};
 const surface=()=>new Proxy({n:0,createRadialGradient:()=>gradient,drawImage(){this.n++;}},{get:(o,k)=>k in o?o[k]:()=>{}});
 const paint=(heat,settings={})=>{const c=surface(),b=Object.freeze({id:7,left:0,top:0,right:80,bottom:64});assert.equal(V.drawBlaze(c,{settings},b,Object.freeze({heat}),3),true);return c.n;};
 globalThis.document={createElement:()=>({getContext:()=>surface()})};
 try{
  assert.ok(paint(100)>paint(20));assert.ok(paint(100,{quality:'low'})<paint(100));assert.equal(paint(60),paint(60));
 }finally{if(was===undefined)delete globalThis.document;else globalThis.document=was;}
});

test('K40 lampes : éteinte chez l’hôte, éteinte chez l’invité — loi d’extinction ou courant coupé',()=>{
 const {g}=campaign();seat(g);const c=g.core(),B=c.constructor;let lamp=null;
 for(let r=4;r<20&&!lamp;r++){const b=new B(g.nextId++,'streetlight',c.gx+r,c.gy+6,0,1);if(g.world.placement(b.def,b.gx,b.gy,0).valid){b.health=b.def.health;g.world.add(b);lamp=b;}}
 assert.ok(lamp);lamp.powered=true;let law=false;g.cityLaws219={...g.cityLaws219,darkens:b=>law&&b.id===lamp.id};
 const seen=()=>{g.nightwatch.invalidate();const saved=stamp(g.serialize()),view=g.coopHost217.view(1);assert.equal(stamp(g.serialize()),saved);const cur=UI.decode(view),scene=VW.createScene().read({prev:null,cur,t:1,self:cur.self});return{b:scene.buildings.get(lamp.id),lit:VW.fpsFacade(scene,{}).nightwatch.sources(false).some(l=>l.id===lamp.id)};};
 let s=seen();assert.equal(s.b.powered,true);assert.equal(s.lit,true);
 law=true;s=seen();assert.equal(s.b.powered,false,'la loi l’éteint');assert.equal(s.lit,false);
 law=false;lamp.powered=false;s=seen();assert.equal(s.b.powered,false,'sans courant');assert.equal(s.lit,false);
 g.coopHost217.close();
});
test('K40 garnison : rempart colossal, hauteur des fusiliers, escalier et projecteurs, bornés, relus et peints à leur place',()=>{
 const {g}=campaign();seat(g);const T=C.TILE,K=C.GreatWorks219Rules.works.colossalRampart,H=K.site.heights,[w,h]=K.site.size,c=g.core(),B=c.constructor;
 g.units=[];for(let i=0;i<30;i++){const u=g.createProtectedSurvivor('soldier',c.x+40+(i%6)*24,c.y+80+Math.floor(i/6)*24);if(u)u.x=c.x+40+i*4;}
 const men=g.units.slice();assert.ok(men.length>C.CoopSuite219Rules.frame.maxPosts);const left=(c.gx+4)*T,top=(c.gy+7)*T,V=g.vertical175,U=C.CityGeometry202.presentation.projectedHeightUnitsPerMetre;
 // Ouvrage servi par son propriétaire (doublé) : l'hôte n'en envoie que ce que ses peintres montrent.
 const wall={id:'colossalRampart',left,top,right:left+w*T,bottom:top+h*T,steps:H.length,building:false,share:0,scarred:true};let lit=true,posts=new Map(men.map((u,i)=>[u.id,i%2?48:12.5]));
 g.greatWorks219={...g.greatWorks219,silhouettes:()=>[{id:'greatPower'},wall],stair:()=>Array.from({length:99},(_,i)=>({x:left+i,y:top,z:i/4})),lampPosts:()=>[{x:left+20,y:top+9,lit},{x:left+90,y:top+9,lit}],beams:()=>lit?[{angle:.5},{angle:.7}]:[]};
 g.vertical175=Object.freeze({...V,population:Object.freeze({...V.population,pose:u=>posts.has(u?.id)?{z:posts.get(u.id),site:c.id,px:U,depth:wall.bottom}:V.population.pose(u)})});
 const saved=stamp(g.serialize()),view=g.coopHost217.view(1);assert.equal(stamp(g.serialize()),saved);assert.ok(Buffer.byteLength(JSON.stringify(view))<=R.relay.hostChars);
 assert.equal(view.posts.length,C.CoopSuite219Rules.frame.maxPosts);assert.equal(view.stair.length,C.CoopSuite219Rules.frame.maxStair);assert.deepEqual(view.pan,[c.gx+4,c.gy+7,c.gx+4+w,c.gy+7+h,H.length,-1,1,0]);assert.ok(view.lamps.every(l=>l[2]===1));
 const size=Buffer.byteLength(JSON.stringify({posts:view.posts,pan:view.pan,stair:view.stair,lamps:view.lamps}));assert.ok(size<1300,String(size));console.log('# K40 rempart : '+size+' octets, listes pleines');
 const cur=UI.decode(view),copy=JSON.stringify(cur),id=view.posts[1][0],scene=VW.createScene().read({prev:null,cur,t:1,self:cur.self});assert.equal(scene.perches.get(id).z,48);
 assert.equal(VW.createScene().read({prev:{...cur,posts:new Map([[id,{z:46,wall:true}]])},cur,t:.5,self:cur.self}).perches.get(id).z,47,'montée interpolée');
 const f=VW.fpsFacade(scene,{}),u=f.units.find(q=>q.id===id);assert.ok(u,'visible en FPS');assert.equal(f.vertical175.population.pose(u).z,48);assert.equal(f.greatWorks219.silhouettes()[0].height,H.at(-1)*U);
 assert.equal(f.nightwatch.sources(false).filter(l=>l.half===K.lamps.half&&l.z>H.at(-1)).length,2);
 // 2,5D : relevés d'autant de pixels que chez l'hôte, sans panne, tirage ni écriture ; de nuit, deux faisceaux.
 let lastVeil=null;const paint=q=>{const {ctx,calls}=context(),faults=[],veil=context();lastVeil=veil.calls;assert.equal(VW.createViews({game:g,layer:()=>({width:0,height:0,getContext:()=>veil.ctx})}).iso(ctx,{prev:null,cur:q,t:1,self:q.self},{width:1280,height:720,faults}),true);assert.deepEqual(faults,[]);return calls;};
 const random=Math.random;let draws=0;Math.random=()=>{draws++;return .5;};try{assert.ok(paint(cur).translate.some(a=>a[0]===0&&Math.abs(a[1]+48*U)<1e-9));assert.equal(UI.paint(context().ctx,{prev:null,cur,t:1,self:cur.self,width:1280,height:720}),true);
  const cones=q=>{paint(q);const wide=(lastVeil.arc||[]).map(a=>a[4]-a[3]),top=Math.max(...wide);return wide.filter(w=>top-w<1e-9).length;};assert.equal(cones({...cur,night:1}),2,'deux faisceaux aux bords fondus');assert.ok(lastVeil.arc.length>20);assert.equal(cones({...cur,night:0}),0);
  lit=false;posts=new Map();const off=UI.decode(g.coopHost217.view(1));assert.equal(off.posts.size,0);assert.equal(cones({...off,night:1}),0,'éteints chez l’hôte');}finally{Math.random=random;}
 assert.equal(draws,0);assert.equal(JSON.stringify(cur),copy);
 // Hors du rayon, rien n'est envoyé ; une forme fausse ne se dessine pas.
 wall.left+=1e5;wall.right+=1e5;const far=g.coopHost217.view(1);assert.equal('pan' in far,false);assert.equal(UI.decode(far).pan,null);
 for(const pan of ['x',[1,2],[0,0,w,h,99,0,0,0],[0,0,w+1,h,1,0,0,0],[0,0,w,h,1.5,0,0,0],[NaN,0,w,h,1,0,0,0]])assert.equal(UI.decode({v:2,self:{x:0,y:0},pan}).pan,null,JSON.stringify(pan));
 const bad=UI.decode({v:2,self:{x:0,y:0},pan:[0,0,h,w,2,50,0,0],posts:[[1,1e9,0,1,-1],[2,-5,0,1,-1],[3,'x',0,1,-1],...Array.from({length:99},(_,i)=>[i+10,5,0,0,-1])],stair:{},lamps:[[1,2,1,'x']]});
 assert.ok(bad.pan);assert.deepEqual([bad.pan.stair,bad.pan.lamps],[[],[]]);assert.equal(bad.posts.get(1).z,C.VerticalCitadel175.maxHeight);assert.equal(bad.posts.has(2),false);assert.ok(bad.posts.size<=C.CoopSuite219Rules.frame.maxPosts);
 g.coopHost217.close();
});

test('K40 lieux et ouvrages : fosse, bûcher, fosses refermées et grands ouvrages, bornés, relus et peints comme chez l’hôte',()=>{
 const {g}=campaign();seat(g);const T=C.TILE,Q=C.CoopSuite219Rules.frame,c=g.core(),P=C.CorpseChain217Rules.places,Chain=require('../src/corpse-chain217.js'),Works=require('../src/great-works219.js');
 const box=(kind,gx,gy)=>{const [w,h]=P[kind].size;return{left:gx*T,top:gy*T,right:(gx+w)*T,bottom:(gy+h)*T,x:(gx+w/2)*T,y:(gy+h/2)*T,seed:gx*31+gy};};let lit=true;
 const host=()=>[...Array.from({length:20},(_,i)=>({kind:'closed',...box('pit',c.gx-20+(i%5)*5,c.gy-18+Math.floor(i/5)*4)})),{kind:'pit',...box('pit',c.gx+8,c.gy+6),digging:false,progress:1,fill:.5,wear:.25,text:'FOSSE 60/120'},{kind:'pyre',...box('pyre',c.gx-6,c.gy+6),lit,bodies:33.2,wear:0,text:'BÛCHER'}];
 g.corpseChain217={...g.corpseChain217,views:host};
 // Tous les ouvrages à la fois, dans le rayon : le pire cas de l'image.
 const all=[[C.GreatWorks217Rules,'greatWorks217'],[C.GreatWorks219Rules,'greatWorks219']].flatMap(([R,own])=>Object.keys(R.works).map(id=>({R,own,id})));
 const bulk=({R,id},i)=>{const [w,h]=R.works[id].site.size,n=R.works[id].site.heights.length,gx=c.gx-20+(i%4)*10,gy=c.gy-14+Math.floor(i/4)*8,steps=i%3?n:1;return{id,left:gx*T,top:gy*T,right:(gx+w)*T,bottom:(gy+h)*T,steps,building:steps<n,share:.4,scarred:i===3};};
 const by=own=>all.map((o,i)=>({o,v:bulk(o,i)})).filter(q=>q.o.own===own).map(q=>q.v);
 g.greatWorks217={...g.greatWorks217,silhouettes:()=>by('greatWorks217')};g.greatWorks219={...g.greatWorks219,silhouettes:()=>by('greatWorks219'),wear:id=>id==='greatDepot'?.5:0,stair:()=>Array.from({length:Q.maxStair},()=>({x:4000,y:4000,z:48})),lampPosts:()=>[],beams:()=>[]};
 const saved=stamp(g.serialize()),view=g.coopHost217.view(1);assert.equal(stamp(g.serialize()),saved);
 assert.equal(view.works.length,all.length-1);assert.ok(all.length<=Q.maxWorks);assert.equal(view.places.length,Q.maxPlaces);assert.deepEqual(view.places.slice(0,2).map(q=>q[0]),[2,1],'bûcher et fosse passent les premiers');
 const size=Buffer.byteLength(JSON.stringify({wk:view.wk,works:view.works,places:view.places}));assert.ok(size<1500,String(size));assert.ok(Buffer.byteLength(JSON.stringify(view))<=R.relay.hostChars);console.log('# K40 lieux et ouvrages : '+size+' octets, listes pleines');
 const cur=UI.decode(view),copy=JSON.stringify(cur),pyre=cur.places[0],pit=cur.places[1];assert.deepEqual([pyre.lit,pyre.bodies,pyre.text,pit.fill,pit.wear,pit.text],[true,34,'BÛCHER',.5,.25,'FOSSE 60/120']);assert.deepEqual([pit.left,pit.bottom,pit.seed],[host().at(-2).left,host().at(-2).bottom,host().at(-2).seed]);
 // Mêmes boîtes à la première personne que chez l'hôte, à partir de la seule image.
 const f=VW.fpsFacade(VW.createScene().read({prev:null,cur,t:1,self:cur.self}),{}),boxes=v=>Chain.fpsBoxes({world:{},corpseChain217:{views:()=>[v]}},null);
 assert.deepEqual(boxes(f.corpseChain217.views()[1]),boxes(host().at(-2)));assert.ok(f.nightwatch.sources(false).some(l=>l.id==='pyre219'));assert.equal(f.greatWorks219.silhouettes().length,all.length);assert.equal(f.greatWorks219.wear('greatDepot'),.5);assert.ok(Works.fpsBoxes(f,null).length>all.length*3);
 const draw=q=>{const {ctx,calls}=context(),faults=[];assert.equal(VW.createViews({game:g}).iso(ctx,{prev:null,cur:q,t:1,self:q.self},{width:1280,height:720,faults}),true);assert.deepEqual(faults,[]);return calls;};
 const said=calls=>(calls.fillText||[]).map(a=>a[0]),random=Math.random;let draws=0;Math.random=()=>{draws++;return .5;};
 try{assert.ok(['BÛCHER','FOSSE 60/120'].every(t=>said(draw(cur)).includes(t)));const top=context();assert.equal(UI.paint(top.ctx,{prev:null,cur,t:1,self:cur.self,width:1280,height:720}),true);assert.ok(said(top.calls).includes('BÛCHER'));assert.ok(said(top.calls).some(t=>t.startsWith(globalThis.DeadwallGreatWorks219.NAMES.greatPower)));}finally{Math.random=random;}
 assert.equal(draws,0);assert.equal(JSON.stringify(cur),copy);
 lit=false;const off=UI.decode(g.coopHost217.view(1));assert.equal(off.places[0].lit,false);assert.ok(!VW.fpsFacade(VW.createScene().read({prev:null,cur:off,t:1,self:off.self}),{}).nightwatch.sources(false).some(l=>l.id==='pyre219'),'bûcher éteint, lumière éteinte');
 // Nuit noire : le voile de l'invité devient opaque, comme chez l'hôte.
 const veilOf=q=>{const veil=context();VW.createViews({game:g,layer:()=>({width:0,height:0,getContext:()=>veil.ctx})}).iso(context().ctx,{prev:null,cur:q,t:1,self:q.self},{width:1280,height:720});return veil.calls;};
 assert.equal(cur.blackout,undefined);g.nightwatch={...g.nightwatch,isBlackout:()=>true};const black=UI.decode(g.coopHost217.view(1));assert.equal(black.blackout,1);assert.ok(veilOf({...black,night:0}).drawImage===undefined&&veilOf({...black,night:0}).fillRect.length>0);assert.equal(veilOf({...cur,night:0}).fillRect,undefined);
 // Formes fausses : ignorées une à une.
 const row=[0,5,5,8,6,3,-1,0,0],bad=UI.decode({v:2,self:{x:0,y:0},wk:['greatPower','toString','colossalRampart'],works:[row,row,[1,...row.slice(1)],[2,5,5,16,1,1,0,0,0],[0,5,5,9,6,3,-1,0,0],[0,5,5,8,6,9,-1,0,0],'x',[0,NaN,5,8,6,3,-1,0,0]],places:[[1,5,5,0,500,0,0,'FOSSE'],[3,5,5,0,0,0,0,''],[1,5,5,0,0,0,0,7],[1,5.5,5,0,0,0,0,''],null,...Array.from({length:99},()=>[0,1,1,0,0,0,0,'x'.repeat(99)])]});
 assert.deepEqual(bad.works.map(q=>q.id),['greatPower']);assert.equal(bad.places.length,Q.maxPlaces);assert.ok(bad.places.every(v=>v.text.length<=24));assert.deepEqual([UI.decode({v:2,self:{x:0,y:0}}).works,UI.decode({v:2,self:{x:0,y:0},places:{}}).places],[[],[]]);
 g.coopHost217.close();
});
test('K40 hauteur : un poste de citadelle part du palier de son ouvrage, pas du sol sous ses pieds, chez l’invité comme chez l’hôte',()=>{
 const TF=require('../src/terrain-fps217.js'),{g}=campaign(true);seat(g);const t=g.world.terrain217,N=t.tiles,c=g.core();let edge=null;
 // Deux cases voisines à des paliers différents, au plus près du dépôt.
 for(let r=1;r<N/2&&!edge;r++)for(let x=c.gx-r;x<=c.gx+r&&!edge;x++)for(const y of [c.gy-r,c.gy+r])if(x>0&&y>0&&x<N-1&&y<N&&t.levels[y*N+x]!==t.levels[y*N+x+1]){edge={gx:x,gy:y};break;}
 assert.ok(edge,'relief de la campagne');
 const b={id:900001,gx:edge.gx,gy:edge.gy},u={id:5,x:(edge.gx+1.5)*C.TILE,y:(edge.gy+.5)*C.TILE},world=g.world,sites=new Map([[b.id,b]]),host=TF.actorFloor(world,u,{z:6,site:b.id},sites);
 assert.notEqual(host,TF.actorFloor(world,u,{z:6},sites),'sans l’ouvrage, le sol diffère');
 const cur=UI.decode({v:2,self:{x:u.x,y:u.y},types:['house'],b:[[b.id,0,b.gx,b.gy,1,1,100,0,0]],ukinds:['soldier'],u:[[5,0,u.x,u.y,0,100]],posts:[[5,60,0,0,b.id]]}),f=VW.fpsFacade(VW.createScene().read({prev:null,cur,t:1,self:cur.self}),{}),pose=f.vertical175.population.pose(f.units.find(q=>q.id===5));
 assert.equal(pose.z,6);assert.equal(TF.actorFloor(world,u,pose,f.world.buildings),host);
 // L'hôte envoie bien l'ouvrage porteur.
 const seen=g.coopHost217.view(1),m=g.units.find(q=>q.id===seen.u[0]?.[0])||g.createProtectedSurvivor('soldier',seen.self.x+40,seen.self.y),V=g.vertical175;g.vertical175=Object.freeze({...V,population:Object.freeze({...V.population,pose:q=>q?.id===m.id?{z:6,site:c.id}:V.population.pose(q)})});
 assert.deepEqual(g.coopHost217.view(1).posts.find(q=>q[0]===m.id).slice(3),[0,c.id]);g.coopHost217.close();
});
