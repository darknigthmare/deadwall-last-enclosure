'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../src/core.js'),M=require('../src/garage219.js'),{bootDocument134}=require('../scripts/qa-startup134.cjs'),{prepare}=require('./helpers/city-content150.cjs');
const R=C.Garage219Rules,FLEET=C.WorldEvolution.RULES.vehicles,WEAR=C.Roads219Rules.wear,SERVICE=C.Travel131Rules.serviceDistance;
const copy=v=>JSON.parse(JSON.stringify(v)),near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,a+' ≠ '+b);
const saved=g=>g.serialize().expansions127.modules.garage219;
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
function campaign(){const {g}=bootDocument134();g.startNew('standard','17117');g.campaignIntro132?.skip?.();return g;}
// Garage achevé, véhicule garé tout contre, Commandant à pied à côté.
function city(model='break',patch={}){
 const g=campaign(),b=prepare(g,'expeditionGarage');Object.assign(g.resources,{wood:400,scrap:400,fuel:100});park(g,b,model,patch);return{g,b:g.world.buildings.get(b.id)};
}
function park(g,b,model,patch={},number){
 const spot=g.expeditions.berth(b,FLEET[model],g.world.cityGeometry202===1);assert.ok(spot,'aire libre');
 const v={id:number||g.nextId++,health:FLEET[model].health,fuel:0,angle:0,cargo:C.makeBag(),...(g.world.cityGeometry202===1?{metric174:1}:{}),...patch};
 g.worldEvolution.activateModel(model);assert.equal(g.expeditions.release(v,spot),true);stand(g,b);return v;
}
function stand(g,b){for(const [dx,dy]of[[0,1],[0,-1],[1,0],[-1,0]]){const x=(b.left+b.right)/2+dx*((b.right-b.left)/2+20),y=(b.top+b.bottom)/2+dy*((b.bottom-b.top)/2+20);if(g.friendlyPositionClear(g.player,x,y)&&(!g.expeditions.entity()||!g.expeditions.overlapsVehicle175({x:x-14,y:y-14,w:28,h:28}))){g.player.x=x;g.player.y=y;if(g.workerCanWorkAt(g.player,b,R.reach))return;}}assert.fail('bord du garage inaccessible');}
const work=(g,s,dt=.25)=>{for(let t=0;t<s-1e-9;t+=dt)g.garage219.tick(dt);};

test('garage 219 : règles gelées, chaque véhicule a sa place, état validé strictement',()=>{
 assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.space)&&Object.isFrozen(R.work)&&R.work.share>0&&R.work.share<1);
 assert.deepEqual(Object.keys(R.space).sort(),Object.keys(FLEET).sort());assert.ok(Object.values(R.space).every(n=>n>=1&&n<=R.slots));
 assert.deepEqual(M.validate(undefined),M.initial());assert.equal(M.fresh().active,true);
 const v={id:9,health:100,fuel:3,angle:.5,cargo:C.makeBag({wood:4}),metric174:1},bay={garage:4,model:'break',vehicle:v,wear:10,tuning:5,left:3},ok={version:1,active:true,bays:[bay]};
 assert.deepEqual(M.validate(ok),ok);
 for(const bad of [null,[],{},{...ok,version:2},{...ok,active:false},{...ok,plus:1},...[{garage:0},{model:'char'},{wear:WEAR.life+1},{tuning:SERVICE+1},{left:-1},{left:1e6},{plus:1},{model:'bike',vehicle:{...v,fuel:0,health:50}},...[{health:0},{health:9999},{fuel:999},{angle:9},{cargo:{...v.cargo,wood:1e4}},{cargo:{wood:1}},{metric174:2},{driving:true}].map(p=>({vehicle:{...v,...p}}))].map(p=>({...ok,bays:[{...bay,...p}]})),{...ok,bays:[bay,bay]},{...ok,bays:[1,2,3,4].map(n=>({...bay,vehicle:{...v,id:n}}))}])assert.throws(()=>M.validate(bad),/Garage de la cité/,JSON.stringify(bad)?.slice(0,80));
 const full={nextId:20,buildings:[{id:4,type:'expeditionGarage',progress:1}],expeditions:{vehicle:null}};assert.deepEqual(M.validate(ok,full),ok);
 for(const p of [{nextId:9},{buildings:[]},{buildings:[{id:4,type:'expeditionGarage',progress:.5}]},{expeditions:{vehicle:{id:9}}},{units:[{id:9}]}])assert.throws(()=>M.validate(ok,{...full,...p}),/Garage de la cité/);
});

test('garage 219 : une ancienne campagne reste sans abri, le garage de toujours marche comme avant',()=>{
 const g=campaign(),old=copy(g.serialize());assert.deepEqual(saved(g),M.fresh());delete old.expansions127.modules.garage219;assert.equal(g.restoreSave(old),true);
 assert.deepEqual(saved(g),M.initial());assert.deepEqual(g.garage219.actions(),[]);assert.equal(g.garage219.enter().ok,false);assert.equal(g.garage219.admit(),false);
});

test('garage 219 : rentré, un véhicule quitte la carte et en ressort tel quel ; un autre peut rouler entre-temps',()=>{
 const {g,b}=city('break',{health:200,fuel:12,cargo:C.makeBag({wood:7,food:2})}),n=g.expeditions.car().id;g.roads219.giveWear(n,300);g.travel131.giveTuning(n,900);
 const stock={...g.resources},before=copy(g.serialize());
 assert.equal(g.garage219.enter().ok,true);assert.equal(g.expeditions.car(),null);assert.equal(g.roads219.needs(),null);assert.deepEqual(g.resources,stock);
 const o=saved(g).bays[0];assert.deepEqual([o.garage,o.model,o.vehicle.health,o.vehicle.fuel,o.vehicle.cargo.wood,o.vehicle.cargo.food,o.wear,o.tuning],[b.id,'break',200,12,7,2,300,900]);
 // Reprise de sauvegarde.
 const data=copy(g.serialize());assert.equal(g.restoreSave(data),true);assert.deepEqual(saved(g),data.expansions127.modules.garage219);
 const home=g.world.buildings.get(b.id);assert.match(g.structureActionStatus('demolish',home).reason,/véhicules du garage/);
 // Un autre véhicule en service, puis au garage à son tour.
 park(g,home,'bike');assert.match(g.garage219.leaveQuote(n).reason,/déjà en service/);assert.equal(g.garage219.enter().ok,true,g.garage219.enterQuote().reason);assert.equal(g.garage219.room(home),R.slots-R.space.break-R.space.bike);
 assert.equal(g.garage219.leave(n).ok,true,g.garage219.leaveQuote(n).reason);const v=g.expeditions.car();
 assert.deepEqual([v.id,v.health,v.fuel,v.cargo.wood,v.driving],[n,200,12,7,false]);assert.equal(g.worldEvolution.overview().fleet.active,'break');assert.equal(g.roads219.needs().metres,300);assert.equal(g.travel131.snapshot().tuning.remaining,900);
 globalThis.DeadwallSave.validate(copy(g.serialize()));assert.deepEqual(before.expeditions.vehicle.cargo,g.serialize().expeditions.vehicle.cargo);
});

test('garage 219 : refus dits — trop loin, au volant, plein, bidons à bord',()=>{
 const {g,b}=city('van'),v=g.expeditions.car(),at={x:v.x,y:v.y};
 v.x+=4000;assert.match(g.garage219.enterQuote().reason,/contre le garage/);Object.assign(v,at);const p={x:g.player.x,y:g.player.y};g.player.x+=2000;assert.match(g.garage219.enterQuote().reason,/à pied/);Object.assign(g.player,p);
 const water=g.cityWater219;g.cityWater219={...water,haul:()=>({water:5})};assert.match(g.garage219.enterQuote().reason,/bidons/);g.cityWater219=water;
 assert.equal(g.garage219.enter().ok,true);park(g,b,'van');assert.equal(g.garage219.enter().ok,true);park(g,b,'bike');assert.match(g.garage219.enterQuote().reason,/places/);assert.equal(g.garage219.admit(),false);
});

test('garage 219 : la remise en état se paie d’avance, prend du temps, s’arrête hors du calme et garde le travail fait',()=>{
 const {g}=city('break',{health:120}),n=g.expeditions.car().id;g.roads219.giveWear(n,WEAR.life/2);assert.equal(g.garage219.enter().ok,true);
 const q=g.garage219.serviceQuote(n),full=FLEET.break.health;assert.equal(q.ok,true,q.reason);near(q.seconds,.5*R.work.wear+(full-120)*R.work.health);
 const plain=C.Expeditions.RULES.repairCost.scrap*(full-120)/C.Expeditions.RULES.repairHealth+WEAR.cost.scrap/2;assert.ok(q.cost.scrap<plain,'moins cher qu’ailleurs');
 const stock={...g.resources};assert.equal(g.garage219.service(n).ok,true);for(const k of C.RESOURCE_KEYS)assert.equal(g.resources[k],stock[k]-(q.cost[k]||0));assert.equal(g.garage219.service(n).ok,false,'payé une fois');
 work(g,q.seconds/2);let o=saved(g).bays[0];near(o.vehicle.health,(120+full)/2,1);near(o.wear,WEAR.life/4,WEAR.life*.01);
 g.phase='warning';work(g,20);assert.deepEqual(saved(g).bays[0],o);g.phase='calm';
 const data=copy(g.serialize());assert.equal(g.restoreSave(data),true);work(g,q.seconds/2+1);o=saved(g).bays[0];assert.deepEqual([o.vehicle.health,o.wear,o.left],[full,0,0]);assert.match(g.garage219.serviceQuote(n).reason,/parfait état/);
});

test('garage 219 : à l’abri des infectés tant que le garage tient ; détruit, tout est perdu et annoncé',()=>{
 const {g,b}=city('compact',{cargo:C.makeBag({wood:5})}),notes=watch(g);assert.equal(g.garage219.enter().ok,true);
 const at=saved(g).bays[0];g.expeditions.damage(500);assert.deepEqual(saved(g).bays[0],at,'aucun coup ne l’atteint');
 const stock={...g.resources};g.destroyBuilding(b);assert.deepEqual(saved(g).bays,[]);assert.deepEqual(g.resources,stock);assert.equal(notes.filter(t=>/Garage détruit : .* perdu/.test(t)).length,1);globalThis.DeadwallSave.validate(copy(g.serialize()));
});

test('garage 219 : une dépanneuse dépose le véhicule au garage, état et coffre gardés',()=>{
 const {g}=city('compact',{fuel:0,cargo:C.makeBag({wood:9})}),w=g.frontier.world(),h=w.home,n=g.expeditions.car().id;
 const road=w.roads.filter(r=>r.roadClass==='regional'&&Math.hypot(r.a.x-h.x,r.a.y-h.y)>h.size*1.5).sort((a,b)=>Math.hypot(a.a.x-h.x,a.a.y-h.y)-Math.hypot(b.a.x-h.x,b.a.y-h.y))[0];
 const d=copy(g.serialize());d.expeditions.vehicle.regionAway=true;d.frontier.car={id:n,x:(road.a.x+road.b.x)/2,y:(road.a.y+road.b.y)/2,a:0,driving:false};assert.equal(g.restoreSave(d),true);
 g.territories={...g.territories,garage:()=>({id:1})};g.workerCanWorkAt=()=>true;g.regionAbominations219={view:()=>[]};const notes=watch(g);
 assert.equal(g.roads219.tow().ok,true,g.roads219.towQuote().reason);let t=0;while(g.roads219.snapshot().tow&&t++<8000)g.roads219.tick(1);
 assert.equal(g.expeditions.car(),null);const o=saved(g).bays[0];assert.deepEqual([o.vehicle.id,o.vehicle.fuel,o.vehicle.cargo.wood,o.model],[n,0,9,'compact']);assert.ok(notes.some(s=>/remisé au garage/.test(s)));
 globalThis.DeadwallSave.validate(copy(g.serialize()));assert.equal(g.frontier.position().car,null);
});

test('garage 219 : fiche et dessin en lecture seule',()=>{
 const {g,b}=city('break',{health:100});g.garage219.enter();const before=JSON.stringify({...g.serialize(),timestamp:0});
 const o=g.garage219.overview();assert.ok(o.rows.some(r=>r.label==='Garage'&&/2 places sur 6/.test(r.value)));assert.ok(g.garage219.actions().every(a=>a.reason));
 const own=g.depthEntries({left:0,top:0,right:1e6,bottom:1e6}).filter(e=>e.kind==='garage219');assert.equal(own.length,1);let calls=0;const c=new Proxy({},{get:(t,k)=>k in t?t[k]:()=>{calls++;},set:(t,k,v)=>{t[k]=v;return true;}});own[0].draw(c);assert.ok(calls>5&&b);
 assert.equal(JSON.stringify({...g.serialize(),timestamp:0}),before);
});
