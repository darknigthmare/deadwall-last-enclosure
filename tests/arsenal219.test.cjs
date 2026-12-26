'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{boot131}=require('./helpers/expansions131.cjs'),{standAt}=require('./helpers/physical-fixtures.cjs');
const C=require('../src/core.js'),R=C.Arsenal219Rules,D=C.Arsenal134Rules.catalog,A=require('../src/arsenal219.js');
const NEW=['bow','crossbow','slingshot','flareGun','rimfire','shopSmg','sawnOff','nailGun','rampartRifle','rampartPike','doorShield','fireAxe'];
function fresh(){const{g}=boot131();require('../src/succession133.js').install(g);require('../src/arsenal134.js').install(g);A.install(g);g.startNew('standard','17117');g.phaseTime=999;standAt(g,g.player,g.core());g.player.invulnerable=0;return g;}
function hold(g,id,{condition=100,rounds=0,edit=()=>{}}={}){const raw=g.serialize(),a=raw.expansions127.modules.arsenal134,i={uid:a.next++,id,condition,rounds};a.carried=[i];a.equipped=i.uid;raw.player.weapon=D[id].base;raw.player.magazine={pistol:0,rifle:0,shotgun:0};if(D[id].category==='firearm')raw.player.magazine[D[id].base]=rounds;raw.succession133.current.weapons=D[id].category==='firearm'?[D[id].base]:[];edit(raw);g.restoreSave(raw);g.player.shootCooldown=0;g.player.meleeCooldown=0;return i;}
function zombie(g,x,y,hp=200){g.spawnZombie('walker');const z=g.zombies.at(-1);Object.assign(z,{x,y,health:hp,maxHealth:hp});return z;}
const index=g=>{g.buckets.clear();for(const z of g.zombies){const key=Math.floor(z.x/g.bucketSize)+Math.floor(z.y/g.bucketSize)*1000;const k=g.bucketKey?.(z.x,z.y)??key;(g.buckets.get(k)||g.buckets.set(k,[]).get(k)).push(z);}};
const mod=raw=>raw.expansions127.modules.arsenal219;

test('arsenal219 : règles gelées, chargeurs lisibles par la sauvegarde commune, coûts réels',()=>{
 assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.find.pool)&&Object.isFrozen(R.feeds.bolts.cost));
 for(const id of NEW){const d=D[id];assert.ok(d&&Object.isFrozen(d),id);assert.ok(Object.keys(d.cost).length&&Object.keys(d.cost).every(k=>C.RESOURCE_KEYS.includes(k)),id);assert.ok(d.magazine<=C.WEAPONS[d.base].magazine,id);assert.ok(d.kg>0&&d.wear>0&&d.description.length>30,id);}
 assert.deepEqual(Object.keys(R.find.pool).sort(),NEW.slice().sort());
});
test('arsenal219 : aucune arme à feu ne domine une autre sur tous les critères',()=>{
 const T=C.FrontierTacticsRules,guns=Object.values(D).filter(d=>d.category==='firearm'),score=d=>{const shot=d.damage*d.pellets*(d.pierce||1);return[shot*d.fireRate,shot*d.magazine/(d.magazine/d.fireRate+d.reload),shot,d.range,-(d.noise||T.shotNoise[d.base]),-d.kg,-d.wear/shot,-Object.values(d.cost).reduce((a,b)=>a+b,0),-d.tier,d.feed?1:shot/d.ammoPerReload/50,d.push||0,d.pin||0,d.lure?1:0,-d.spread];};
 for(const id of NEW.filter(id=>D[id].category==='firearm'))for(const o of guns)if(o.id!==id){const a=score(D[id]),b=score(o);assert.ok(a.some((v,i)=>v>b[i]+1e-9),id+' dominée par '+o.id);assert.ok(b.some((v,i)=>v>a[i]+1e-9),id+' domine '+o.id);}
});
test('arsenal219 : aucune arme de contact nouvelle ne domine les anciennes',()=>{
 const list=Object.values(D).filter(d=>['melee','improvised','tool'].includes(d.category)),score=d=>[d.damage*d.fireRate,d.damage,d.range,d.arc*d.targets,-d.stamina*d.fireRate,-d.kg,-d.wear,-Object.values(d.cost).reduce((a,b)=>a+b,0),-d.tier,d.push||0,d.guard||0,d.overWall?1:0,...['wood','stone','scrap','dismantle','construction'].map(k=>d.workBonuses?.[k]||0)];
 for(const id of ['rampartPike','doorShield','fireAxe'])for(const o of list)if(o.id!==id){const a=score(D[id]),b=score(o);assert.ok(a.some((v,i)=>v>b[i]),id+' dominée par '+o.id);assert.ok(b.some((v,i)=>v>a[i]),id+' domine '+o.id);}
});
test('arsenal219 : traits préparés au dépôt, payés une fois, tirés puis repris au sol',()=>{
 const g=fresh();hold(g,'crossbow');standAt(g,g.player,g.core());const before={...g.resources};
 assert.equal(g.playerOps131.reloadAvailable(),0);assert.ok(g.arsenal134.begin('feed','bolts').ok);for(let i=0;i<80;i++)g.arsenal134.step(.1);
 assert.equal(g.arsenal219.pouch().bolts,8);assert.equal(g.resources.wood,before.wood-3);assert.equal(g.resources.scrap,before.scrap-2);assert.equal(g.resources.ammo,before.ammo);
 g.startReload();assert.equal(g.player.reload,D.crossbow.reload);g.player.reload=0;g.finishReload();assert.equal(g.player.magazine.rifle,1);assert.equal(g.arsenal219.pouch().bolts,7);assert.equal(g.resources.ammo,before.ammo);
 let kept=0;for(let k=0;k<40;k++){g.player.magazine.rifle=1;g.player.shootCooldown=0;g.player.reload=0;g.shootPlayer();for(let n=0;n<60&&g.projectiles.length;n++)g.updateProjectiles(1/30);}
 kept=g.arsenal219.ground().reduce((n,i)=>n+i.n,0);assert.ok(kept>20&&kept<38,'traits repris : '+kept);
 const i=g.arsenal219.ground()[0];g.player.x=i.x;g.player.y=i.y;g.arsenal219.tick(.016);assert.ok(g.arsenal219.pouch().bolts>7);
 const raw=g.serialize();assert.doesNotThrow(()=>globalThis.DeadwallSave.validate(raw));g.restoreSave(raw);assert.deepEqual(mod(g.serialize()),mod(raw));
});
test('arsenal219 : la cloueuse prend la ferraille, la petite carabine une demi-munition, l’arc l’endurance',()=>{
 let g=fresh();hold(g,'nailGun');g.player.carry.scrap=2;g.player.x+=900;const ammo=g.resources.ammo;const free=g.playerOps131.reloadAvailable();assert.equal(free,2);g.finishReload();assert.equal(g.player.magazine.rifle,20);assert.ok(g.player.carry.scrap<1e-6);assert.equal(g.resources.ammo,ammo);
 g=fresh();hold(g,'rimfire');g.player.carry.ammo=5;g.player.x+=900;g.finishReload();assert.equal(g.player.magazine.rifle,10);assert.equal(g.player.carry.ammo,0);
 g=fresh();hold(g,'bow',{rounds:1});g.player.stamina=20;g.shootPlayer();assert.equal(g.player.stamina,20-D.bow.effort);g.player.magazine.rifle=1;g.player.stamina=3;g.player.shootCooldown=0;g.player.reload=0;const n=g.projectiles.length;g.shootPlayer();assert.equal(g.projectiles.length,n);
});
test('arsenal219 : recul de la mitraillette, fusil de rempart précis à l’arrêt seulement, allure réduite',()=>{
 const g=fresh();hold(g,'shopSmg',{rounds:25});const calm=g.arsenal134.weaponSpec().spread;for(let i=0;i<12;i++){g.player.shootCooldown=0;g.shootPlayer();}assert.ok(g.arsenal134.weaponSpec().spread>calm+.15);for(let i=0;i<200;i++)g.arsenal219.tick(.016);assert.ok(Math.abs(g.arsenal134.weaponSpec().spread-calm)<.001);
 hold(g,'rampartRifle',{rounds:1});assert.equal(g.arsenal219.pace(),D.rampartRifle.pace);assert.ok(g.arsenal134.weaponSpec().spread>.1);for(let i=0;i<60;i++)g.arsenal219.tick(.016);assert.equal(g.arsenal134.weaponSpec().spread,D.rampartRifle.spread);g.player.x+=2;g.arsenal219.tick(.016);assert.ok(g.arsenal134.weaponSpec().spread>.1);
});
test('arsenal219 : le fusil de rempart traverse trois infectés, la cloueuse arrête, le canon scié repousse',()=>{
 let g=fresh();g.zombies=[];hold(g,'rampartRifle',{rounds:1});Object.assign(g.player,{x:2700,y:2000,facing:0});for(let i=0;i<60;i++)g.arsenal219.tick(.016);
 const row=[0,1,2,3].map(i=>zombie(g,2790+i*40,2000,900));index(g);g.random.chance=()=>false;g.shootPlayer();for(let i=0;i<20;i++)g.updateProjectiles(1/60);
 const lost=row.map(z=>900-z.health);assert.deepEqual(lost.map(v=>Math.round(v)),[215,Math.round(215*R.drain),Math.round(215*R.drain**2),0]);
 g=fresh();g.zombies=[];hold(g,'sawnOff',{rounds:1});Object.assign(g.player,{x:2700,y:2000,facing:0});const z=zombie(g,2760,2000,9000),x=z.x;index(g);g.shootPlayer();for(let i=0;i<20;i++)g.updateProjectiles(1/60);assert.ok(z.x>x+20&&z.x<x+40,'poussée '+(z.x-x));
 g=fresh();g.zombies=[];hold(g,'nailGun',{rounds:30});Object.assign(g.player,{x:2700,y:2000,facing:0});const n=zombie(g,2760,2000,9000);index(g);let pins=0;for(let i=0;i<12;i++){g.elapsed+=.25;n.stagger=0;g.player.shootCooldown=0;g.shootPlayer();for(let k=0;k<8;k++)g.updateProjectiles(1/60);if(n.stagger>=.4)pins++;}assert.ok(pins>=1&&pins<=2,'arrêts '+pins);
});
test('arsenal219 : la perche passe un mur de D-17, une lance non ; la portière pare de face et s’use',()=>{
 for(const [id,hit]of [['rampartPike',true],['longSpear',false]]){const g=fresh();g.zombies=[];hold(g,id);Object.assign(g.player,{x:2704,y:2000,facing:0,stamina:100});const z=zombie(g,2784,2000,500),wall={dead:false,completed:true,type:'concreteWall',def:C.BUILDINGS.concreteWall,left:2736,right:2768,top:1984,bottom:2016};const at=g.world.at;g.world.at=(x,y)=>x>=2736&&x<2768&&y>=1984&&y<2016?wall:null;index(g);g.melee();g.world.at=at;assert.equal(z.health<500,hit,id);}
 const g=fresh();hold(g,'doorShield');Object.assign(g.player,{x:2700,y:2000,facing:0,health:100,invulnerable:0});g.playerOps131.absorbDamage(0);
 g.zombieStrike219={x:2730,y:2000};g.damagePlayer(20);assert.ok(Math.abs(g.player.health-(100-20*.55))<1e-6);assert.equal(g.arsenal134.view().carried[0].condition,100-D.doorShield.guardWear);
 g.player.health=100;g.zombieStrike219={x:2670,y:2000};g.damagePlayer(20);assert.equal(g.player.health,80);g.zombieStrike219=null;
});
test('arsenal219 : fouille pure, une seule fois, seulement dans les nouvelles campagnes',()=>{
 let hit=null,count=0;for(let i=0;i<9000;i++){const id='P'+String(i%600).padStart(4,'0')+':0:'+i,f=A.findOf(17117,id);assert.deepEqual(f,A.findOf(17117,id));if(f){count++;hit??=id;assert.ok(NEW.includes(f.id)&&f.condition>=R.find.worn&&f.condition<=R.find.fair);}}
 assert.ok(count>60&&count<145,'trouvées '+count);
 const g=fresh();g.frontier.world().seed;const seed=g.frontier.world().seed;for(let i=0;!A.findOf(seed,hit);i++)hit='P0001:0:'+i;
 const n=g.arsenal134.view().carried.length;assert.ok(g.arsenal219.searched({id:hit}));assert.equal(g.arsenal219.searched({id:hit}),null);assert.equal(g.arsenal134.view().carried.length+g.arsenal219.ground().length,n+1);
 const raw=g.serialize();delete raw.expansions127.modules.arsenal219;g.restoreSave(raw);assert.equal(g.arsenal219.loot(),false);assert.equal(g.arsenal219.searched({id:hit}),null);assert.equal(g.arsenal134.preview('craft','bow').reason,undefined);
});
test('arsenal219 : registres refusés, mort du Commandant, ancien format sans le module',()=>{
 const g=fresh(),ok=A.fresh();assert.deepEqual(A.validate(undefined),A.initial());
 for(const bad of [{...ok,bolts:25},{...ok,bolts:1.5},{...ok,x:1},{...ok,found:['b','a']},{...ok,loot:false,found:['a']},{...ok,ground:[{kind:'tripod',n:1,condition:9,domain:'local',x:0,y:0,z:0,inside:null}]},{...ok,ground:[{kind:'bolts',n:0,condition:9,domain:'local',x:0,y:0,z:0,inside:null}]}])assert.throws(()=>A.validate(bad));
 hold(g,'crossbow',{rounds:1,edit:raw=>{mod(raw).bolts=9;}});g.arsenal219.tick(.016);g.damagePlayer(1000);g.arsenal219.tick(.016);assert.equal(g.arsenal219.pouch().bolts,0);assert.equal(g.arsenal219.ground()[0].n,9);assert.equal(g.arsenal134.view().carried.length,0);const saved=g.serialize();assert.equal(saved.expansions127.modules.arsenal134.fallen.at(-1).items[0].id,'crossbow');assert.doesNotThrow(()=>g.restoreSave(saved));
});
