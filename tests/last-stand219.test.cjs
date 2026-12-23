'use strict';
// Absence et dernier carré (docs/GAME_BIBLE.md §7.15 et §2.5).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),M=require('../src/last-stand219.js'),Fallback=require('../src/fallback-order.js'),Radio=require('../src/city-radio217.js'),Districts=require('../src/districts.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const T=globalThis.DeadwallTactics||require('../src/tactics.js');
const R=C.LastStand219Rules,root=path.join(__dirname,'..'),copy=v=>JSON.parse(JSON.stringify(v)),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const saved=g=>g.serialize().expansions127.modules.lastStand219,alive=e=>!e.dead&&e.health>0;
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
function toAge(g,age){const data=g.serialize();data.urban.peakScore=Math.max(data.urban.peakScore,C.CITY_TIERS[age].requiredScore);data.urban.progression151={version:1,age};assert.equal(g.restoreSave(data),true);g.refreshMetrics(true);}
function put(g,type,gx,gy){const B=g.core().constructor,b=new B(g.nextId++,type,gx,gy,0,1);g.world.add(b);g.world.navigationVersion++;return b;}
function enclose(g,r){
  const c=T.footprint(g.core()),placed=[],add=(...a)=>placed.push(put(g,...a)),x0=c.x-r,x1=c.x+c.width+r-1,y0=c.y-r,y1=c.y+c.height+r-1;
  for(let x=x0;x<=x1;x++){if(x===c.x)add('gate',x,y0);else if(x!==c.x+1)add('woodWall',x,y0);add('woodWall',x,y1);}
  for(let y=y0+1;y<y1;y++){add('woodWall',x0,y);add('woodWall',x1,y);}
  return{placed,wall:placed.find(b=>b.gy===y1&&b.gx===c.x)};
}
function unit(g,kind,x,y){const U=g.units[0].constructor,u=new U(g.nextId++,kind,x,y);g.units.push(u);return u;}
// Cité à une ou deux enceintes, une ferme et un entrepôt dehors, des fusiliers et des ouvriers près du centre.
function city({rings=2,soldiers=4,age=5}={}){
  const {g,doc}=bootDocument134();Fallback.install(g,doc);Radio.install(g,doc);Districts.install(g,doc);
  g.startNew('standard','17117');g.campaignIntro132?.skip?.();toAge(g,age);
  for(const b of [...g.world.buildings.values()])if(b.type!=='core')g.world.remove(b);
  const core=g.core(),c=T.footprint(core),inner=rings?enclose(g,4):null,outer=rings>1?enclose(g,12):null;
  const store=put(g,'warehouse',c.x-9,c.y),farm=put(g,'farm',c.x-9,c.y+5);
  for(const u of g.units){u.x=core.x;u.y=core.bottom+40;}for(let i=0;i<soldiers;i++)unit(g,'soldier',core.x+i*24,core.bottom+60);for(let i=0;i<3;i++)unit(g,'worker',core.x-30-i*20,core.bottom+60);
  g.phase='calm';g.phaseTime=1e6;g.refreshMetrics(true);for(const k of C.RESOURCE_KEYS)g.resources[k]=g.storage*.5;
  return{g,doc,core,inner,outer,store,farm};
}
// Sortie par l'est, position régionale à la jonction : le retour ordinaire reste possible.
function leave(g){
  g.player.x=g.local.size-38;g.player.y=g.local.size/2;assert.ok(g.frontier.enter());
  const edge=globalThis.DeadwallAtlasProjection.gatesFor(g).find(gate=>gate.id==='east'),data=copy(g.serialize());data.frontier.x=edge.x;data.frontier.y=edge.y;assert.equal(g.restoreSave(data),true);assert.equal(g.player.regionAbsent,true);
}
const home=g=>{assert.equal(g.frontier.leave(),true);assert.equal(g.player.regionAbsent,false);};
const step=(g,seconds=.1)=>{for(let t=0;t<seconds-1e-9;t+=.05)g.lastStand219.tick(.05);};
const crush=g=>g.damageBuilding(g.core(),g.core().health+1);
function atCore(g){const core=g.core(),p=g.coreArrivalPosition({radius:13},{x:core.x+100,y:core.y});g.player.x=p.x;g.player.y=p.y;}
function foes(g,n,x,y){const list=[];for(let i=0;i<n;i++){assert.notEqual(g.spawnZombie('walker'),false);const z=g.zombies.at(-1);z.x=x+i*8;z.y=y;list.push(z);}return list;}
const ends=g=>{let n=0;const old=g.recordCampaign.bind(g);g.recordCampaign=(...a)=>{if(a[0]===true)n++;return old(...a);};return()=>n;};

test('dernier carré 219 : règles gelées, état validé strictement, module inscrit partout, sans tirage ni horloge',()=>{
  assert.ok([R,R.low,R.roam,R.death,R.estimate].every(Object.isFrozen));assert.equal(R.death.morale,25);assert.equal(R.roam.startAge,4,'âge 5');
  assert.deepEqual(M.validate(undefined),M.initial());assert.equal(M.initial().active,false);assert.equal(M.fresh().active,true);
  const good={version:1,active:true,stand:{wave:4,settled:true},retaken:3,mourning:5};assert.deepEqual(M.validate(copy(good)),good);
  const bad=change=>{const raw=copy(good);change(raw);assert.throws(()=>M.validate(raw),/Dernier carré 219/,String(change));};
  bad(s=>{s.extra=1;});bad(s=>{s.version=2;});bad(s=>{s.active=false;});bad(s=>{s.stand.wave=-1;});bad(s=>{s.stand.settled=1;});bad(s=>{s.stand.left=9;});bad(s=>{s.stand=false;});bad(s=>{s.retaken=.5;});bad(s=>{s.mourning='x';});bad(s=>{delete s.mourning;});
  for(const raw of [null,[],'x',{}])assert.throws(()=>M.validate(raw),/Dernier carré 219/);
  const kit=read('src/expansion-kit.js'),html=read('index.html');
  assert.ok(kit.indexOf("'lastStand219'")>0&&kit.indexOf("'lastStand219'")<kit.indexOf("'openworld217','balance217','breach217']"));assert.ok(read('sw.js').includes('"src/last-stand219.js"'));
  for(const before of ['departure130','succession133','city-radio217','sectors219'])assert.ok(html.indexOf('src/last-stand219.js')>html.indexOf('src/'+before+'.js'),before);
  const source=read('src/last-stand219.js');for(const word of ['Math.random','.random','localStorage','Date.now','performance.now','setTimeout','setInterval','units.push','spawnZombie','world.remove'])assert.equal(source.includes(word),false,word);
});

test('dernier carré 219 : sous les yeux du Commandant, ou dans une ancienne campagne, la défaite reste immédiate',()=>{
  const here=city().g,n=ends(here);crush(here);assert.equal(here.gameOver,true);assert.equal(here.core(),null);assert.equal(n(),1);assert.equal(here.lastStand219.stand(),null);
  const {g}=city();leave(g);const data=copy(g.serialize());delete data.expansions127.modules.lastStand219;assert.equal(g.restoreSave(data),true);
  assert.equal(g.lastStand219.active(),false);assert.equal(g.lastStand219.roaming(),false);assert.equal(g.lastStand219.commanderDied(),false);assert.match(g.lastStand219.overview().summary,/avant cette règle/);
  assert.equal(saved(g).active,false,'forme inactive écrite');crush(g);assert.equal(g.gameOver,true);
});

test('dernier carré 219 : en absence, les survivants tiennent l’enceinte intérieure ; secteurs perdus, bâtiments debout, population réduite',()=>{
  const k=city(),{g,store,farm}=k,notes=watch(g),played=[];g.hordeAudio219={play:id=>played.push(id)};
  for(let i=0;i<4;i++)g.sectors219.tick(.5);leave(g);notes.length=0;
  const size=g.world.buildings.size,people=g.units.filter(alive).length,workers=g.units.filter(u=>alive(u)&&u.kind!=='soldier').length,tier=g.tier.id;
  crush(g);assert.equal(g.gameOver,false);assert.equal(g.core().health,1);assert.equal(saved(g).stand.settled,false);step(g);
  const s=g.lastStand219.stand();assert.equal(s.refuge,'ring');assert.equal(s.defenders,4);assert.equal(s.ammo,Math.floor(g.resources.ammo));
  assert.equal(g.world.buildings.size,size,'aucun bâtiment supprimé');assert.equal(g.sectors219.status(2).lost,true);
  assert.equal(people-g.units.filter(alive).length,Math.ceil(workers*R.toll));assert.equal(g.tier.id,tier);
  const here=[...g.world.buildings.values()];for(const type of ['warehouse','farm']){const b=here.find(b=>b.type===type);assert.ok(b.health<=b.maxHealth*R.worn&&b.health>0);}
  assert.equal(g.fallbackOrder.status().mode,'everyone','tout le monde se replie');
  assert.equal(notes.filter(t=>/^DERNIER CARRÉ/.test(t)).length,1);assert.deepEqual(played,['lastStand']);assert.ok(store&&farm);
  // Le centre ne tombe plus : ses coups atteignent les défenseurs.
  const hp=()=>g.units.filter(u=>u.kind==='soldier').reduce((n,u)=>n+u.health,0),before=hp();g.damageBuilding(g.core(),1000);assert.equal(g.core().health,1);assert.ok(Math.abs(before-hp()-1000*R.share)<1e-9);
  assert.equal(g.lastStand219.retaken(),false);assert.equal(g.gameOver,false);
});

test('dernier carré 219 : sans enceinte, le réduit est le dépôt et plus rien ne produit ; la consommation reste ordinaire',()=>{
  const {g}=city({rings:0});leave(g);crush(g);step(g);assert.equal(g.lastStand219.stand().refuge,'depot');
  const farm=[...g.world.buildings.values()].find(b=>b.type==='farm');assert.equal(g.lastStand219.halted(farm),true);assert.equal(farm.siegeOffline,true);
  g.updateBuildings(.05);g.update(.05);assert.equal([...g.world.buildings.values()].find(b=>b.type==='farm').siegeOffline,true,'la marque du siège ne l’efface pas');
  const food=g.resources.food;g.economyTick(1);assert.ok(Math.abs(food-g.resources.food-g.population*.0065)<1e-9);
  // Aucun compte à rebours : tant qu'il reste des trois, il tient.
  step(g,600);assert.equal(g.gameOver,false);assert.ok(g.lastStand219.stand());
});

for(const [name,empty,why] of [['défenseurs',g=>{for(const u of g.units)if(u.kind==='soldier')u.dead=true;},/plus de défenseurs/],['munitions',g=>{g.resources.ammo=0;},/plus de munitions/],['vivres',g=>{g.resources.food=0;},/plus de vivres/]])
  test('dernier carré 219 : plus de '+name+', le réduit tombe, une seule défaite',()=>{
    const {g}=city();leave(g);crush(g);step(g);const n=ends(g);empty(g);step(g,1);
    assert.equal(g.gameOver,true);assert.equal(n(),1);assert.match(g.ui.gameOverStats.textContent,why);assert.equal(g.lastStand219.stand(),null);
    step(g,1);g.triggerGameOver();g.damageBuilding(g.core()||{dead:true},1);assert.equal(n(),1,'jamais deux fois');
  });

test('dernier carré 219 : une cité sans défenseur ne tient pas, même en absence',()=>{
  const {g}=city({soldiers:0});leave(g);const n=ends(g);crush(g);assert.equal(g.gameOver,true,'dans l’image même');step(g);assert.equal(n(),1);
});

test('dernier carré 219 : sauvegarde et reprise à l’identique, avant et après le repli',()=>{
  const {g}=city();leave(g);crush(g);
  const due=copy(g.serialize());assert.equal(g.restoreSave(due),true);assert.deepEqual(saved(g).stand,{wave:g.wave,settled:false});assert.equal(g.core().health,1);step(g);assert.equal(saved(g).stand.settled,true);
  const strip=d=>{const c=copy(d);delete c.timestamp;return c;},before=strip(g.serialize()),view=g.lastStand219.stand();
  assert.equal(g.restoreSave(copy(before)),true);const after=strip(g.serialize());
  for(const key of ['buildings','units','resources','morale','wave','phase','expansions127','player','frontier'])assert.deepEqual(after[key],before[key],key);
  assert.deepEqual(g.lastStand219.stand(),view);const notes=watch(g),people=g.units.length;step(g,1);
  assert.equal(g.units.filter(alive).length,people,'le prix n’est payé qu’une fois');assert.ok(!notes.some(t=>/DERNIER CARRÉ/.test(t)),'rien n’est réannoncé');
  // Rechargée après la chute, la campagne est de nouveau vulnérable en présence.
  g.startNew('standard','42');assert.deepEqual(saved(g),M.fresh());
});

test('dernier carré 219 : le Commandant rentre, dégage les abords et reprend le centre ; ensuite la règle ordinaire',()=>{
  const {g}=city();for(let i=0;i<4;i++)g.sectors219.tick(.5);leave(g);crush(g);step(g);
  const core=g.core(),near=foes(g,3,core.x+60,core.bottom+90);home(g);step(g,1);assert.ok(g.lastStand219.stand(),'rentrer ne suffit pas');
  atCore(g);step(g,1);assert.ok(g.lastStand219.stand(),'abords occupés');assert.equal(g.lastStand219.stand().infected,3);
  for(const z of near)z.dead=true;g.zombies=g.zombies.filter(z=>!z.dead);g.player.x=core.x+900;step(g,1);assert.ok(g.lastStand219.stand(),'trop loin');
  const notes=watch(g);atCore(g);step(g,.1);assert.equal(g.lastStand219.stand(),null);assert.equal(g.lastStand219.retaken(),true);assert.equal(core.health,core.maxHealth*R.core);
  assert.ok(notes.some(t=>/^Centre repris/.test(t)&&/1 secteur à reconquérir/.test(t)));assert.equal(g.sectors219.status(2).lost,true,'la reconquête reste à faire');
  g.updateNarrative();assert.ok(g.narrative.chapters.includes('returnRetaken'),'chapitre VII');
  const data=copy(g.serialize());assert.equal(g.restoreSave(data),true);assert.equal(g.lastStand219.retaken(),true);
  crush(g);assert.equal(g.gameOver,true,'sous ses yeux, défaite immédiate');
});

test('dernier carré 219 : radio et encart, silence hors de portée',()=>{
  const {g,doc}=city();leave(g);let reach=true;const posts=g.outposts217;g.outposts217={...posts,radioInRange:()=>reach};
  g.cityRadio217.tick();crush(g);step(g);g.elapsed+=1;g.cityRadio217.tick();
  assert.match(g.lastStand219.radioFact().text,/Les survivants tiennent l’enceinte intérieure : 4 défenseurs/);assert.equal(g.lastStand219.radioFact().level,1);
  g.updateUI();const panel=doc.getElementById('lastStandPanel219')||g.ui.hud.children.find(n=>n.id==='lastStandPanel219');assert.ok(panel);assert.equal(panel.classList.contains('hidden'),false);
  g.departure130.beforeExit();assert.equal(g.departure130.status().visible,true);const notice=doc.getElementById('departureWarning130')||g.ui.hud.children.find(n=>n.id==='departureWarning130');assert.equal(notice.classList.contains('hidden'),true,'le préavis se tait');
  const text=panel.children.map(n=>n.textContent).join(' ');assert.match(text,/4 défenseurs/);assert.doesNotMatch(text,/\d+:\d\d|seconde|minute/,'aucun compte à rebours');
  reach=false;g.updateUI();assert.equal(panel.classList.contains('hidden'),true);
  g.resources.ammo=R.low.ammo-1;assert.equal(g.lastStand219.radioFact().level,2);
  const far=city();leave(far.g);far.g.outposts217={...far.g.outposts217,radioInRange:()=>false};const notes=watch(far.g);crush(far.g);step(far.g);assert.ok(far.g.lastStand219.stand());assert.ok(!notes.some(t=>/DERNIER CARRÉ/.test(t)));
});

test('estimation 219 : à la porte, présentée comme une estimation, en lecture seule, croissante avec les moyens',()=>{
  const {g}=city({soldiers:0});g.resources.ammo=0;const none=g.departure130.assess();assert.equal(none.estimate.waves,0);assert.match(none.detail,/Estimation, pas une garantie : sans vous, la cité ne tiendrait sans doute pas/);
  const c=T.footprint(g.core());g.resources.ammo=400;for(let i=0;i<8;i++)put(g,'watchtower',c.x-3+i%4*2,c.y+(i<4?-3:6));
  const before=copy(g.serialize()),some=g.lastStand219.estimate(),after=copy(g.serialize());delete before.timestamp;delete after.timestamp;assert.deepEqual(after,before);
  assert.ok(some.waves>0,JSON.stringify(some));g.resources.ammo=1;assert.equal(g.lastStand219.estimate().limit,'ammo');
  g.resources.ammo=1e6;g.resources.food=1e6;assert.ok(g.lastStand219.estimate().waves>=some.waves);assert.ok(g.lastStand219.estimate().waves<=R.estimate.waves);
});

test('bandes errantes 219 : en absence, à partir de l’âge 5, loin du centre, après une vague tenue',()=>{
  const early=city({age:3}).g;early.stats.wavesSurvived=9;leave(early);assert.equal(early.exploration125.spawnWildHorde(),false);
  const {g}=city({age:4});g.stats.wavesSurvived=0;leave(g);assert.equal(g.exploration125.spawnWildHorde(),false,'aucune vague subie');
  g.stats.wavesSurvived=1;const ids=new Set(g.zombies.map(z=>z.id));let packs=0;for(let i=0;i<6;i++)if(g.exploration125.spawnWildHorde())packs++;assert.ok(packs>0);
  const core=g.core();for(const z of g.zombies.filter(z=>!ids.has(z.id)))assert.ok(Math.hypot(z.x-core.x,z.y-core.y)>R.roam.distance);
  crush(g);step(g);assert.equal(g.exploration125.spawnWildHorde(),false,'pas pendant le dernier carré');
});

test('mort du Commandant 219 : moral, consignes et ordres suspendus jusqu’à la fin de la vague suivante ; corps et marques ordinaires',()=>{
  const {g,outer}=city();const marks=copy(g.companionWounds219.snapshot()),notes=watch(g);g.cityRadio217.setOrder('fighters');g.morale=80;g.wave=3;
  g.player.health=0;assert.equal(g.succession133.captureDeath(),true);assert.equal(g.morale,55);assert.equal(g.lastStand219.suspended(),true);assert.equal(saved(g).mourning,3);
  assert.ok(notes.some(t=>/consignes d’absence et ordres de district sont suspendus/.test(t)));assert.deepEqual(copy(g.companionWounds219.snapshot()),marks);
  const body=g.succession133.remains().at(-1).body;assert.equal(C.UnitRemains218Rules.chance,C.SuccessionRules.reanimationChance);assert.equal(body.phase,body.roll/4294967296<C.UnitRemains218Rules.chance?'waiting':'rest');
  assert.equal(g.succession133.select('scout'),true);assert.match(g.districtCommand219.setGarrison(0,0).reason,/Passation en cours/);assert.equal(g.morale,55);
  const data=copy(g.serialize());assert.equal(g.restoreSave(data),true);assert.equal(g.lastStand219.suspended(),true);
  leave(g);const tick=()=>{g.elapsed+=.5;g.fallbackOrder.tick();g.breach217.tick();g.cityRadio217.tick();};tick();g.phase='assault';tick();
  g.destroyBuilding([...g.world.buildings.values()].find(b=>b.gx===outer.wall.gx&&b.gy===outer.wall.gy));g.world.navigationVersion++;tick();assert.equal(g.fallbackOrder.status().mode,null,'la consigne ne s’applique pas');
  step(g);assert.equal(g.lastStand219.suspended(),true);g.phase='aftermath';step(g);assert.equal(g.lastStand219.suspended(),false);
  // Mort pendant un assaut : la vague suivante est celle d'après.
  g.phase='assault';g.lastStand219.commanderDied();assert.equal(saved(g).mourning,4);
});
