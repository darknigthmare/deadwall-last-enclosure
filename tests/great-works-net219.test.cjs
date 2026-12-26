'use strict';
// Ouvrages liés aux réseaux et rempart colossal (docs/GAME_BIBLE.md §8.4 et §8.6), silhouettes à la première personne.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),G=require('../src/great-works219.js'),First=require('../src/great-works217.js'),Fallback=require('../src/fallback-order.js'),Outposts=C.Outposts217Rules;
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.GreatWorks219Rules,R1=C.GreatWorks217Rules,K=R.works.colossalRampart,TILE=C.TILE,root=path.join(__dirname,'..'),copy=v=>JSON.parse(JSON.stringify(v));
const read=f=>fs.readFileSync(path.join(root,f),'utf8'),near=(a,b,m)=>assert.ok(Math.abs(a-b)<1e-6,(m||'')+' : '+a+' ≠ '+b);
const ok=q=>assert.equal(q.ok,true,q.reason),api=g=>g.greatWorks219,saved=g=>g.serialize().expansions127.modules.greatWorks219;
const calm=g=>{g.phase='calm';g.phaseTime=1e6;return g;};
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
const RICH={wood:5000,scrap:5000,stone:5000,food:300,fuel:1000,ammo:100,medicine:10},stock=g=>{g.storage=20000;Object.assign(g.resources,RICH);};
const step=(g,seconds,dt=.25)=>{for(let t=0;t<seconds-1e-9;t+=dt)g.economyTick(dt);};
const snap=g=>JSON.stringify({...g.serialize(),timestamp:0});
function edit(g,fn){const data=copy(g.serialize());fn(data);assert.equal(g.restoreSave(data),true);g.refreshMetrics(true);stock(g);return calm(g);}
const toAge=(g,age)=>edit(g,d=>{d.urban.peakScore=Math.max(d.urban.peakScore,C.CITY_TIERS[age].requiredScore);d.urban.progression151={version:1,age};});
function city(age=R.startAge){
  const {g,doc}=bootDocument134();Fallback.install(g,doc);g.startNew('standard','17117');g.campaignIntro132?.skip?.();
  toAge(g,age);g.player.x=g.core().x+80;g.player.y=g.core().y;return g;
}
// Première emprise libre en spirale, à `from` cases au moins du dépôt.
function spot(g,id,from=8){
  const own=G.IDS.includes(id),W=own?api(g):g.greatWorks217,[w,h]=(own?R:R1).works[id].site.size,c=g.core(),cx=C.grid(c.x),cy=C.grid(c.y);
  for(let r=from;r<=R.site.reach;r+=2)for(let dy=-r;dy<=r;dy+=2)for(let dx=-r;dx<=r;dx+=2){
    if(Math.max(Math.abs(dx),Math.abs(dy))!==r)continue;const gx=cx+dx-(w>>1),gy=cy+dy-(h>>1);if(W.siteQuote(id,gx,gy).ok)return{gx,gy};
  }
  throw Error('Aucune emprise pour '+id);
}
// Ouvrages achevés par la sauvegarde, sur une emprise réellement libre.
function finished(g,...ids){
  for(const id of ids){
    const p=spot(g,id),own=G.IDS.includes(id);
    edit(g,d=>{const s=d.expansions127.modules[own?'greatWorks219':'greatWorks217'];s.works[id]={steps:(own?R:R1).works[id].steps.length,left:0,wave:0};s.sites[id]={...p,scar:0};});
    assert.equal((own?api(g):g.greatWorks217).done(id),true);
  }
  return g;
}
const rect=(g,id)=>{const t=(G.IDS.includes(id)?api(g):g.greatWorks217).sites()[id];return{left:t.gx*TILE,top:t.gy*TILE,right:(t.gx+t.w)*TILE,bottom:(t.gy+t.h)*TILE};};
function put(g,type,gx,gy){const B=g.core().constructor,b=new B(g.nextId++,type,gx,gy,0,1);b.progress=1;b.health=b.def.health;g.world.add(b);g.world.navigationVersion++;return b;}
// Gens et corps écartés : seuls les infectés posés agissent.
function assault(g){g.phase='assault';g.phaseTime=1e6;g.zombies=[];g.units=[];g.player.x=g.core().x;g.player.y=g.core().y;g.rebuildBuckets();}
function zombie(g,x,y){assert.equal(g.spawnZombie('walker'),true);const z=g.zombies.at(-1);Object.assign(z,{x,y,lastX:x,lastY:y,attackCooldown:0});return z;}

// Citernes posées et remplies à `share` de leur capacité.
function tanks(g,n=2,share=1){
  const c=g.core(),cx=C.grid(c.x),cy=C.grid(c.y),list=[];
  for(let r=5;list.length<n&&r<40;r++)for(let dx=-r;dx<=r&&list.length<n;dx+=3)if(g.world.placement(C.BUILDINGS.fireCistern,cx+dx,cy-r,0).valid)list.push(put(g,'fireCistern',cx+dx,cy-r));
  assert.equal(list.length,n);return fill(g,share);
}
function fill(g,share){g.siege.cityReserve215();g.siege.drawCityWater215(1e6);const {capacity}=g.siege.cityReserve215();g.siege.supplyCityWater219(capacity*share);near(g.siege.cityReserve215().water,capacity*share,'citernes');return g;}
// Pan droit de murs achevés, libre de tout obstacle.
function pan(g,type='woodWall',turn=false){
  const c=g.core(),cx=C.grid(c.x),cy=C.grid(c.y);
  for(let r=10;r<=36;r++)for(let s=-r;s<=r-16;s+=2)for(const o of [-r,r]){
    const at=k=>turn?[cx+o,cy+s+k]:[cx+s+k,cy+o];let free=true;for(let k=0;k<16&&free;k++)free=g.world.placement(C.BUILDINGS[type],...at(k),0).valid;
    if(free){const walls=[];for(let k=0;k<16;k++)walls.push(put(g,type,...at(k)));return{gx:at(0)[0],gy:at(0)[1],turn,walls};}
  }
  throw Error('aucun pan');
}
const rampart=(g,steps,p,left=0)=>edit(g,d=>{const s=d.expansions127.modules.greatWorks219;s.works.colossalRampart={steps,left,wave:0};s.sites.colossalRampart={gx:p.gx,gy:p.gy,scar:0,turn:p.turn};});
const soldier=(g,x,y)=>{const u=new (g.units[0].constructor)(g.nextId++,'soldier',x,y);g.units.push(u);return u;};
const hurt=(g,b)=>{const before=b.health;g.damageBuilding(b,10);return(before-b.health)/10/(g.hasResearch('fortification')?.88:1);};

test('réseaux 219 : règles, bénéfice et prix annoncés, hauteurs de la bible',()=>{
  assert.deepEqual(G.IDS.slice(4),['waterTower','greatMoat','greatPower','transmitter','colossalRampart']);
  assert.deepEqual([...K.site.heights],[24,32,40,48]);assert.deepEqual([...K.site.size],[16,1]);assert.equal('colossalRampart' in R.health,false);
  assert.ok(K.damage<1&&K.openDamage>1&&K.load===48*C.VerticalSiege176.loadPerMetre,'16 corps par mètre, comme le siège vertical');
  assert.ok(R.works.transmitter.radio>Outposts.radio.range);assert.equal(Object.keys(C.BUILDINGS).some(k=>/colossal|rampart/i.test(k)),false,'aucune génération de mur');
  const g=city(),rows=api(g).overview().rows;for(const id of G.IDS){const row=rows.find(r=>r.label===G.NAMES[id]);assert.match(row.value,/Effet : .+ Prix : /,id);}
});

test('réseaux 219 : sauvegarde de la première livraison relue, champs nouveaux stricts',()=>{
  const old=G.fresh();delete old.out;for(const id of G.IDS.slice(4)){delete old.works[id];delete old.sites[id];delete old.hits[id];}
  assert.deepEqual(G.validate(copy(old)),G.fresh());
  const good=G.fresh();good.works.colossalRampart={steps:2,left:10,wave:3};good.sites.colossalRampart={gx:30,gy:30,scar:1,turn:true};good.out=true;assert.deepEqual(G.validate(copy(good)),good);
  for(const fn of [s=>{s.out=1;},s=>{delete s.sites.colossalRampart.turn;},s=>{s.sites.colossalRampart.turn=1;},s=>{s.sites.colossalRampart.gy=C.LOCAL_MAP217.tiles-10;},s=>{s.hits.colossalRampart=1;},s=>{s.works.colossalRampart.steps=5;},
    s=>{s.works.waterTower={steps:1,left:0,wave:1};s.sites.waterTower={gx:5,gy:5,scar:0,turn:false};},s=>{s.works.waterTower={steps:1,left:0,wave:1};s.sites.waterTower={gx:29,gy:40,scar:0};}]){const s=copy(good);fn(s);assert.throws(()=>G.validate(s),/219 invalides/,String(fn));}
  const off=G.initial();off.out=true;assert.throws(()=>G.validate(off),/219 invalides/);
  const g=city();edit(g,d=>{d.expansions127.modules.greatWorks219=copy(old);});assert.equal(api(g).active(),true);assert.deepEqual(saved(g),G.fresh());
  // Campagne ancienne, module inactif : aucun effet.
  edit(g,d=>{delete d.expansions127.modules.greatWorks219;});const W=api(g);
  assert.deepEqual([W.flow(),W.power(),W.fuelRate(),W.radioRange(),W.lure(),W.front(),W.out()],[0,0,0,0,false,null,false]);
});

test('réseaux 219 : château d’eau — citernes sans porteur, une tranche perdue vide les conduites',()=>{
  const g=tanks(finished(city(),'waterTower'),2,.2),W=api(g),Q=R.works.waterTower,notes=watch(g);
  g.cityWater219.seasonal?.(()=>({source:1,need:1}));near(W.flow(),Q.flow);const w0=g.siege.cityReserve215().water;
  // Mêmes secondes sans l'ouvrage : l'écart est exactement le débit, aucun second compte.
  const twin=edit(tanks(city(),2,.2),()=>{});twin.cityWater219.seasonal?.(()=>({source:1,need:1}));const t0=twin.siege.cityReserve215().water;step(g,20);step(twin,20);
  near((g.siege.cityReserve215().water-w0)-(twin.siege.cityReserve215().water-t0),Q.flow*20,'débit');
  g.cityWater219.seasonal?.(()=>({source:.5,need:1}));near(W.flow(),Q.flow/2,'sécheresse');
  fill(g,1);step(g,1);const full=g.siege.cityReserve215();assert.ok(full.water<=full.capacity);
  assault(g);const r=rect(g,'waterTower');for(let i=0;i<8;i++)zombie(g,r.left-8,r.top+6+i*11);
  let last=0;for(let i=0;i<4000&&W.done('waterTower');i++){last=g.siege.cityReserve215().water;for(const z of g.zombies)z.attackCooldown=0;g.updateZombies(.001);}
  assert.equal(W.steps('waterTower'),2);near(g.siege.cityReserve215().water,last*(1-Q.spill),'part perdue');assert.equal(W.flow(),0);assert.ok(notes.some(n=>/conduites se vident/.test(n)));
});

test('réseaux 219 : grandes douves — un seul front, payé par les citernes, réserve gardée, fuite d’été',()=>{
  const g=tanks(finished(city(),'greatMoat'),3,1),W=api(g),D=R.works.greatMoat,E=C.Earthworks217Rules,f=W.front(),c=g.core(),cx=C.grid(c.x),cy=C.grid(c.y);
  const dir={est:[1,0],ouest:[-1,0],nord:[0,-1],sud:[0,1]},[dx,dy]=dir[f],cells=[];
  for(const s of [1,-1])for(let k=0;k<12;k++)cells.push({x:cx+s*dx*30+(dy?k-6:0),y:cy+s*dy*30+(dx?k-6:0),dug:E.digSeconds,fill:0,wet:false,back:null});
  edit(g,d=>{const m=d.expansions127.modules.earthworks217,keys=Object.keys(require('../src/earthworks217.js').fresh());assert.ok(keys.includes('ditches'));m.ditches=cells;});
  const list=()=>g.earthworks217.list(),mine=d=>dx?Math.sign(d.x-cx)===dx:Math.sign(d.y-cy)===dy;assert.equal(list().length,24);
  const calendar=g.seasons219;g.seasons219={...calendar,factor:()=>1,current:()=>({id:'spring'})};fill(g,1);const w0=g.siege.cityReserve215().water;step(g,.25);
  assert.equal(list().filter(d=>mine(d)&&d.wet).length,12,'tout le front');assert.equal(list().filter(d=>!mine(d)&&d.wet).length,0,'l’autre front reste sec');
  const paid=w0-g.siege.cityReserve215().water;assert.ok(paid>=12*E.moat.fillWater-1e-6&&paid<12*E.moat.fillWater+1,'prix ordinaire : '+paid);
  // L'été, la même minute coûte exactement la fuite de plus.
  const drain=id=>{g.seasons219={...calendar,factor:()=>1,current:()=>({id})};fill(g,1);step(g,10);return g.siege.cityReserve215().water;},spring=drain('spring');near(spring-drain('summer'),12*D.summerLeak*10,'fuite d’été');
  // Réserve gardée pour la population.
  edit(g,d=>{for(const q of d.expansions127.modules.earthworks217.ditches)q.wet=false;});fill(g,D.keep+.01);step(g,.25);
  assert.ok(list().filter(d=>d.wet).length<=1);const {water,capacity}=g.siege.cityReserve215();assert.ok(water>=capacity*D.keep-1);
  // Un fossé comblé de corps ne revient pas en eau ; rien pendant le siège.
  edit(g,d=>{for(const q of d.expansions127.modules.earthworks217.ditches){q.wet=false;q.fill=E.capacity;}});fill(g,1);step(g,.25);assert.equal(list().filter(d=>d.wet).length,0);
  edit(g,d=>{for(const q of d.expansions127.modules.earthworks217.ditches)q.fill=0;});fill(g,1);g.phase='assault';step(g,.25);assert.equal(list().filter(d=>d.wet).length,0);
  assert.match(W.overview().rows.find(r=>r.label==='Front des grandes douves').value,new RegExp('Front '+f+'.*sur 12 creusées'));
});

test('réseaux 219 : grande centrale — courant contre carburant, rien à sec, coupée par les Éteints sans garde',()=>{
  const g=finished(city(),'greatPower'),W=api(g),P=R.works.greatPower,notes=watch(g);
  near(W.power(),P.power);
  // Le réseau du jeu porte seul le courant : la centrale s'y ajoute une fois.
  g.refreshMetrics(true);const grid=g.powerGenerated;g.resources.fuel=0;g.refreshMetrics(true);near(grid-g.powerGenerated,P.power,'un seul réseau');stock(g);
  const rate=P.fuel*(g.hasResearch('grid')?.75:1),thermal=[...g.world.buildings.values()].filter(b=>b.type==='generator'||b.def.generatorFuel).length;assert.equal(thermal,0);
  const f0=g.resources.fuel;step(g,10);near(f0-g.resources.fuel,rate*10,'carburant');
  g.resources.fuel=0;assert.equal(W.power(),0);assert.equal(W.fuelRate(),0);step(g,1);assert.equal(g.resources.fuel,0);stock(g);
  g.refreshMetrics(true);assert.ok(W.signature()===P.signature);
  // Éteints : seulement si leur module est chargé et s'ils sont tirés ; une nuit sur deux, faute de garde.
  const own=g.factions219,F=globalThis.DeadwallFactions219;let who=['eteints'],how='En contact';
  g.factions219={...own,active:()=>true,drawn:()=>who,standing:()=>how};
  const night=()=>{calm(g);step(g,.25);g.phase='warning';step(g,.25);const cut=W.out();return cut;};
  g.wave=P.cutEvery;globalThis.DeadwallFactions219={...F,defined:()=>[]};assert.equal(night(),false,'faction sans module');
  globalThis.DeadwallFactions219={...F,defined:()=>['eteints']};
  try{
    assert.equal(night(),true);assert.equal(W.power(),0);assert.equal(W.fuelRate(),0);assert.ok(notes.some(n=>/Éteints/.test(n)));
    assert.equal(g.restoreSave(copy(g.serialize())),true);assert.equal(W.out(),true,'reprise en alerte');g.factions219={...own,active:()=>true,drawn:()=>who,standing:()=>how};stock(g);
    calm(g);step(g,.25);assert.equal(W.out(),false);assert.equal(W.power(),P.power,'au matin');
    g.wave=P.cutEvery+1;assert.equal(night(),false);g.wave=P.cutEvery;how='Entente';assert.equal(night(),false);how='Détruite';assert.equal(night(),false);how='Hostile';who=[];assert.equal(night(),false);who=['eteints'];
    const r=rect(g,'greatPower');for(let i=0;i<P.guards;i++)soldier(g,r.left-20,r.top+20*i);assert.equal(W.guards('greatPower',P.guardReach),P.guards);
    calm(g);step(g,.25);for(const u of g.units)if(u.kind==='soldier'){u.x=r.left-20;u.y=r.top;}g.phase='warning';step(g,.25);assert.equal(W.out(),false,'gardée');
  }finally{globalThis.DeadwallFactions219=F;}
});

test('réseaux 219 : émetteur régional — portée de la radio, signature, barrages rapprochés',()=>{
  const g=finished(city(),'transmitter'),W=api(g),E=R.works.transmitter,own=g.frontier,home=own.world().home;assert.equal(W.radioRange(),E.radio);assert.equal(W.lure(),true);assert.equal(W.signature(),E.signature);
  const range=n=>{g.frontier={...own,position:()=>({active:true,x:home.x+n,y:home.y})};return g.outposts217.radioInRange();};
  assert.equal(range(E.radio-10),true);assert.equal(range(E.radio+10),false);
  while(W.steps('transmitter'))W.raze('transmitter');assert.equal(W.radioRange(),0);assert.equal(W.lure(),false);assert.equal(range(Outposts.radio.range+10),false,'portée ordinaire');
  g.frontier=own;const F=require('../src/factions217.js');
  // Le compteur avance de deux sans jamais sauter un barrage.
  let n=0,seen=[];for(let i=0;i<6;i++){n++;if(!F.ambushAt(n))n++;seen.push(F.ambushAt(n));}assert.deepEqual(seen,[false,true,false,true,false,true]);
  assert.ok(read('src/factions217.js').includes('luring()&&!ambushAt(state.returns)'));
});

test('rempart colossal : posé sur un pan droit de murs, dans les deux sens, sans toucher aux murs',()=>{
  const g=city(),W=api(g);assert.equal(W.siteQuote('colossalRampart',40,40).ok,false);
  for(const turn of [false,true]){
    const p=pan(g,turn?'concreteWall':'woodWall',turn),mid=p.walls[8];assert.equal(W.siteQuote('colossalRampart',p.gx,p.gy,!turn).ok,false);
    ok(W.choose('colossalRampart'));assert.equal(g.placeOne(g.selectedBuild,mid.gx+(turn?0:3),mid.gy+(turn?3:0)),true,'le pan est cherché sous le curseur');
    const s=W.sites().colossalRampart;assert.deepEqual(s,{gx:p.gx,gy:p.gy,scar:0,turn,w:turn?1:16,h:turn?16:1});assert.equal(W.walls('colossalRampart').length,16);
    assert.deepEqual(p.walls.map(b=>b.type),Array(16).fill(turn?'concreteWall':'woodWall'));
  }
  // Un mur manquant arrête le chantier ; il se relève dans l'emprise, rien d'autre ne s'y pose.
  stock(g);ok(W.launch('colossalRampart'));const s=W.sites().colossalRampart,hole=g.world.atCell(s.gx,s.gy+5);step(g,10);g.world.remove(hole);step(g,10);near(saved(g).works.colossalRampart.left,50);
  assert.equal(g.world.placement(C.BUILDINGS.woodWall,s.gx,s.gy+5,0).valid,true);assert.equal(g.world.placement(C.BUILDINGS.perimeterLight,s.gx,s.gy+5,0).valid,false);
  put(g,'steelWall',s.gx,s.gy+5);step(g,50);assert.equal(W.steps('colossalRampart'),1);assert.match(W.launch('colossalRampart').reason,/par nuit/,'une nuit au moins entre deux tranches');
  g.world.remove(g.world.atCell(s.gx,s.gy));g.wave++;assert.match(W.launch('colossalRampart').reason,/pan de murs est ouvert/);
});

test('rempart colossal : inachevé il affaiblit, achevé il faut le garder, un mur perdu fait tomber une tranche',()=>{
  const g=city(),W=api(g),p=pan(g),notes=watch(g),at=()=>g.world.atCell(p.gx+8,p.gy),runner={id:18,kind:'runner'};
  near(hurt(g,at()),1);rampart(g,3,p);near(hurt(g,at()),K.openDamage,'pan inachevé');at().corpseLoad=15-K.openLoad+1;assert.equal(g.zombieCanClimb(runner,at()),true,'échafaudage');at().corpseLoad=0;
  const outside=put(g,'woodWall',p.gx+8,p.gy+2);near(hurt(g,outside),1,'hors du pan');
  rampart(g,4,p);g.units=g.units.filter(u=>u.kind!=='soldier');near(hurt(g,at()),1,'un mur vide ne défend rien');assert.equal(W.manned(),false);
  for(let i=0;i<K.guards;i++)soldier(g,at().x+i*20,at().y+40);assert.equal(W.manned(),true);near(hurt(g,at()),K.damage,'pan gardé');
  at().corpseLoad=400;assert.equal(g.zombieCanClimb(runner,at()),false);at().corpseLoad=K.load+16;assert.equal(g.zombieCanClimb(runner,at()),true,'une masse énorme déborde encore');at().corpseLoad=0;
  assert.equal(at().def.id,'woodWall');assert.ok(at().health<=C.BUILDINGS.woodWall.health,'aucun point de vie de plus');
  // Il n'est pas une cible en plus de ses murs.
  assault(g);for(let i=0;i<4;i++)zombie(g,at().x+i*8,at().y+30);const steps=W.steps('colossalRampart');for(const z of g.zombies)assert.equal(W.engage(z,C.ENEMIES.walker,.1,35),false);assert.equal(W.steps('colossalRampart'),steps);
  g.destroyBuilding(at());assert.equal(W.steps('colossalRampart'),3);assert.equal(notes.filter(n=>/pan est ouvert/.test(n)).length,1);assert.equal(W.done('colossalRampart'),false);
  g.destroyBuilding(g.world.atCell(p.gx+3,p.gy));assert.equal(W.steps('colossalRampart'),3,'une brèche, une tranche');
  assert.equal(g.restoreSave(copy(g.serialize())),true);assert.equal(W.steps('colossalRampart'),3,'la reprise ne fait rien tomber');
  assert.match(W.overview().rows.find(r=>r.label==='Pan du rempart').value,/Pan ouvert.*Inachevé/);
});

test('vue à la première personne : une silhouette par emprise des onze ouvrages, lecture seule et bornée',()=>{
  assert.deepEqual(G.fpsBoxes(null,null),[]);assert.deepEqual(G.fpsBoxes({},null),[]);
  const g=city();assert.deepEqual(G.fpsBoxes(g,null),[]);const all=[...First.IDS,...G.IDS.filter(id=>id!=='colossalRampart')];finished(g,...all);rampart(g,4,pan(g));
  const before=snap(g),boxes=G.fpsBoxes(g,null);assert.ok(snap(g)===before);assert.ok(boxes.length>80&&boxes.length<400,String(boxes.length));
  for(const {box,tint}of boxes){for(const k of ['x','y','z','w','h','d'])assert.ok(Number.isFinite(box[k])&&(k<'w'||box[k]>=0),k);assert.ok(box.w>0&&box.h>0&&box.d>0);assert.ok(tint.length===3&&tint.every(c=>c>=0&&c<=1));}
  for(const id of [...First.IDS,...G.IDS]){const r=rect(g,id),h=(First.IDS.includes(id)?R1:R).works[id].site.heights.at(-1),mine=boxes.filter(({box:b})=>b.x+b.w/2>=r.left/TILE&&b.x+b.w/2<=r.right/TILE&&b.y+b.h/2>=r.top/TILE&&b.y+b.h/2<=r.bottom/TILE);
    assert.ok(mine.some(({box:b})=>Math.abs(b.z+b.d-h)<1e-6),id+' monte à '+h+' m');}
  const lifted=G.fpsBoxes(g,{elevation:()=>5});assert.equal(lifted.length,boxes.length);lifted.forEach((b,i)=>near(b.box.z,boxes[i].box.z+5));
  // En chantier : plus basse, échafaudée ; frappée : assombrie.
  const p=W=>W.sites().colossalRampart;rampart(g,1,p(api(g)),30);const site=G.fpsBoxes(g,null),s=p(api(g)),part=site.filter(({box:b})=>b.x>=s.gx-.2&&b.x<=s.gx+16&&b.y>=s.gy-.2&&b.y<=s.gy+1);assert.ok(part.some(({box:b})=>Math.abs(b.z-24)<1e-6&&Math.abs(b.d-4)<1e-6),'moitié de la tranche suivante');
  assert.ok(read('src/vertical-citadel175-render.js').includes('root.DeadwallGreatWorks219?.fpsBoxes?.(g,T)'));
});

test('réseaux 219 : dessin et fiches ne changent rien et ne tirent rien',()=>{
  const g=finished(city(),...G.IDS.slice(4,8)),W=api(g),calls=[];rampart(g,2,pan(g));
  const ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:(...a)=>{calls.push(k);return k==='measureText'?{width:40}:undefined;},set:(o,k,v)=>{o[k]=v;return true;}});
  const before=snap(g),rnd=JSON.stringify(g.random),view={left:0,top:0,right:C.LOCAL_MAP217.size,bottom:C.LOCAL_MAP217.size};
  const entries=g.depthEntries(view).filter(e=>/^greatWork21/.test(e.id));assert.equal(entries.length,5);for(const e of entries)e.draw(ctx);assert.ok(calls.includes('fillRect'));near(ctx.globalAlpha,1);
  W.overview();W.actions();W.line();assert.ok(snap(g)===before);assert.equal(JSON.stringify(g.random),rnd);
});

test('château d’eau : dessiné à chaque tranche et en chantier, sans rien écrire ni sortir une coordonnée invalide',()=>{
  const heights=R.works.waterTower.site.heights.map(m=>m*16);
  for(let steps=1;steps<=3;steps++)for(const building of steps<3?[false,true]:[false]){
    const v=Object.freeze({id:'waterTower',left:320,top:320,right:416,bottom:416,steps,total:3,building,done:steps===3,height:heights[steps-1],next:steps<3?heights[steps]:null,share:building?.4:0,levels:Object.freeze(heights.slice(0,steps)),scarred:false});
    let calls=0,highest=Infinity;
    const ctx=new Proxy({globalAlpha:1},{get:(o,k)=>k in o?o[k]:(...a)=>{calls++;for(const n of a)if(typeof n==='number')assert.ok(Number.isFinite(n),String(k));if(k==='ellipse')highest=Math.min(highest,a[1]);},set:(o,k,x)=>{assert.ok(!/NaN|undefined/.test(String(x)),String(k)+' '+x);o[k]=x;return true;}});
    assert.equal(G.paint(ctx,v),true);assert.ok(calls>100);if(steps===3)assert.ok(highest<368-heights[2]+10,'la cuve coiffe l’ouvrage');
  }
});

// Pan achevé loin de toute menace, fusiliers posés au pied, garnison demandée.
function garrisoned(n=2){
  const g=city(),W=api(g),p=pan(g);rampart(g,4,p);const units=[];for(let i=0;i<n;i++)units.push(soldier(g,g.core().x+110+i*24,g.core().y+30));
  assault(g);g.units=units.slice();return{g,W,p,units};
}
const walk=(g,seconds,dt=.1)=>{for(let k=0;k<seconds/dt;k++){g.elapsed+=dt;g.updateUnits(dt);}};
const crewOf=g=>api(g).crew(),climbTime=48/C.VerticalPopulation181.stairSpeed;

test('garnison : de vrais fusiliers montent par l’escalier, à leur pas, et tiennent le faîte ; personne n’est créé',()=>{
  const {g,W,units}=garrisoned(2),V=g.vertical175.population;assert.equal(W.crew().length,0);
  ok(W.garrison());assert.deepEqual(W.crew().map(m=>m.id).sort(),units.map(u=>u.id).sort());assert.ok(units.every(u=>V.isAssigned(u.id)&&V.pose(u).z===0));
  for(let k=0;k<1200&&!crewOf(g).some(m=>m.z>0);k++)walk(g,.1);assert.ok(crewOf(g).some(m=>m.z>0),'le pied de l’escalier est atteint à pied');
  const m=()=>crewOf(g).find(m=>m.z>0),z=m().z;walk(g,1);near(m().z-z,C.VerticalPopulation181.stairSpeed,'montée au pas de l’escalier');
  walk(g,climbTime+30);assert.ok(crewOf(g).every(m=>m.z===48&&!m.down));assert.equal(W.manned(),true);assert.equal(g.units.length,2);
  const t=rect(g,'colossalRampart');for(const u of units){const p=V.pose(u);assert.equal(p.z,48);assert.equal(p.px,16);assert.ok(u.x>=t.left&&u.x<=t.right&&u.y>=t.top&&u.y<=t.bottom,'debout sur le pan');assert.ok(g.world.buildings.get(p.site).def.wall);}
  // Sauvegarde : mêmes gens, même place, même hauteur ; puis descente et retour au sol.
  const places=units.map(u=>[u.id,u.x,u.y]);assert.equal(g.restoreSave(copy(g.serialize())),true);
  for(const [id,x,y]of places){const u=g.units.find(u=>u.id===id);near(u.x,x,'x');near(u.y,y,'y');assert.equal(V.pose(u).z,48);}
  ok(W.standDown());assert.equal(W.standDown().ok,false);walk(g,climbTime+30);assert.equal(crewOf(g).length,0);assert.ok(g.units.every(u=>V.pose(u).z===0&&!V.isAssigned(u.id)));
});

// Garnison déjà au poste, par la sauvegarde.
function posted(n=2){
  const s=garrisoned(n);edit(s.g,d=>{d.expansions127.modules.greatWorks219.garrison=s.units.map((u,k)=>({id:u.id,z:48,along:(k+.5)*16/K.garrison.crew,down:false}));});
  s.g.phase='assault';s.g.phaseTime=1e6;s.g.zombies=[];s.units=s.g.units.slice();return s;
}
// Point à `m` mètres devant le pan, du côté opposé à la cité.
function front(g,m){const t=rect(g,'colossalRampart'),c=g.core(),x=(t.left+t.right)/2,y=(t.top+t.bottom)/2,wide=t.right-t.left>t.bottom-t.top;return wide?{x,y:y+Math.sign(y-c.y)*m*TILE}:{x:x+Math.sign(x-c.x)*m*TILE,y};}
const bright=g=>{g.daylight=()=>1;};

test('garnison : tir du faîte — une cartouche commune par tir, portée réelle, pied du pan hors d’angle, stock vide silencieux',()=>{
  const {g}=posted(1);bright(g);const G=K.garrison,far=front(g,20);let z=zombie(g,far.x,far.y);z.health=1e6;
  const ammo=()=>g.resources.ammo,before=ammo(),life=z.health;walk(g,3.05);const shots=before-ammo();
  assert.ok(shots>=4&&shots<=Math.ceil(3.05/G.cooldown)+1,String(shots));assert.ok(z.health<life,'touché');assert.equal((life-z.health)%C.SQUAD_RULES.damage,0);assert.equal((life-z.health)/C.SQUAD_RULES.damage,shots,'un dégât par cartouche');
  for(const m of [3,Math.ceil(Math.sqrt(G.range**2-48**2))+4]){const p=front(g,m);Object.assign(z,{x:p.x,y:p.y});const n=ammo();walk(g,2);assert.equal(ammo(),n,m+' m : aucun tir');}
  Object.assign(z,far);g.resources.ammo=0;const h=z.health;walk(g,2);assert.equal(z.health,h);assert.equal(ammo(),0);
});

test('garnison : un mur perdu fait tomber ceux qui sont dessus et redescendre les autres ; ancienne campagne et sauvegardes falsifiées',()=>{
  const {g,W,p}=posted(6),before=g.units.length;assert.equal(before,6);const at=g.world.atCell(p.turn?p.gx:p.gx+1,p.turn?p.gy+1:p.gy);g.destroyBuilding(at);
  assert.equal(W.steps('colossalRampart'),3);const dead=g.units.filter(u=>u.dead).length;assert.ok(dead>=1&&dead<6,String(dead));
  const left=crewOf(g);assert.equal(left.length,6-dead);assert.ok(left.every(m=>m.down&&m.z<=40));assert.match(W.garrison().reason,/pas achevé/);
  assert.equal(g.restoreSave(copy(g.serialize())),true);walk(g,climbTime+30);assert.equal(crewOf(g).length,0);assert.equal(g.units.filter(u=>!u.dead).length,6-dead);
  const good=copy(saved(posted(1).g)),bad=fn=>{const d=copy(good);fn(d);assert.throws(()=>G.validate(d),/invalides/);};
  assert.deepEqual(G.validate(good),good);{const old=copy(good);delete old.garrison;delete old.lamps;assert.deepEqual(G.validate(old),{...good,garrison:[],lamps:0});}
  bad(d=>{d.garrison[0].z=49;});bad(d=>{d.garrison[0].along=-1;});bad(d=>{d.garrison.push(d.garrison[0]);});bad(d=>{d.garrison[0].hp=1;});bad(d=>{d.garrison=Array.from({length:7},(_,k)=>({id:k+1,z:0,along:0,down:false}));});bad(d=>{d.lamps=3;});bad(d=>{d.lamps=1;d.works.colossalRampart.steps=3;d.garrison=[];});
  bad(d=>{Object.assign(d,copy(G.initial()),{lamps:1});});
});

test('projecteurs : payés, alimentés par le réseau, deux vrais faisceaux qui rendent la cible visible ; coupure et chute les éteignent',()=>{
  const {g,W}=posted(1),L=K.lamps;g.daylight=()=>0;g.nightwatch.invalidate?.();
  W.actions();assert.equal(W.lampPosts().length,0);g.phase='calm';g.player.x=g.core().x+80;const stone=g.resources.stone,scrap=g.resources.scrap,sig=g.signature;ok(W.switchLamps());near(stone-g.resources.stone,L.cost.stone);near(scrap-g.resources.scrap,L.cost.scrap);
  g.refreshMetrics(true);near(g.signature-sig,L.signature,'signature');assert.equal(W.draw(),0,'au calme, rien');assert.equal(W.beams().length,0);
  g.phase='assault';g.powerGrid.preview(500);assert.equal(W.beams().length,2);g.elapsed+=.1;
  assert.equal(g.nightwatch.sources(false).filter(l=>String(l.id).startsWith('rempart-')).length,2);const p=front(g,20),back=front(g,-12);assert.equal(g.nightwatch.lit(p),true,'devant');
  const only=W.beams();assert.equal(g.nightwatch.lit(p,only),true);assert.equal(g.nightwatch.lit(back,only),false,'derrière');
  const z=zombie(g,p.x,p.y);z.health=1e6;let n=g.resources.ammo;walk(g,2);assert.ok(g.resources.ammo<n,'éclairé, il est visé');
  // Coupure.
  g.powerGrid.preview(0);g.elapsed+=.1;assert.equal(W.beams().length,0);Object.assign(z,p);n=g.resources.ammo;walk(g,2);assert.equal(g.resources.ammo,n,'dans le noir, aucun tir');
  assert.match(W.overview().rows.find(r=>r.label==='Projecteurs du rempart').value,/noir/);
  assert.equal(g.restoreSave(copy(g.serialize())),true);assert.equal(saved(g).lamps,2);const s=W.sites().colossalRampart;g.destroyBuilding(g.world.atCell(s.gx+(s.turn?0:8),s.gy+(s.turn?8:0)));assert.equal(saved(g).lamps,0);assert.equal(W.draw(),0);
});

test('rempart vu de la région : silhouette, cap et distance en sortie, seulement achevé et à portée, sans rien écrire',()=>{
  const g=city(),W=api(g),p=pan(g);rampart(g,4,p);const F=g.frontier,texts=[];
  const ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:(...a)=>{if(k==='fillText')texts.push(String(a[0]));return k==='measureText'?{width:40}:undefined;},set:(o,k,v)=>{o[k]=v;return true;}});
  const c=globalThis.DeadwallAtlasProjection.toRegion(g.core().x,g.core().y,g);let away=1500;const fake={...F,active:()=>true,position:()=>({...F.position(),x:c.x+away,y:c.y}),scale:()=>12};
  const old=g.frontier,ctx0=g.ctx;g.ctx=ctx;g.daylight=()=>1;const see=()=>{texts.length=0;g.frontier=fake;try{W.landmark();}finally{g.frontier=old;}return texts.filter(t=>t.includes('REMPART DE D-17')).at(-1)||'';};
  const before=snap(g);assert.match(see(),/km$/);away=K.landmark.reach+500;assert.equal(see(),'');away=4000;assert.notEqual(see(),'');g.daylight=()=>0;assert.equal(see(),'','la nuit sans projecteurs');g.daylight=()=>1;assert.equal(snap(g),before);
  rampart(g,3,p);assert.equal(see(),'','inachevé');g.ctx=ctx0;
});
