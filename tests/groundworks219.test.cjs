'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),G=require('../src/groundworks219.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const T=globalThis.DeadwallTactics||require('../src/tactics.js');
const R=C.Groundworks219Rules,Q=R.quarry,K=R.clearing,V=R.cover,E=C.Earthworks217Rules,ID='quarry219',TILE=C.TILE,root=path.join(__dirname,'..');
const near=(a,b,message)=>assert.ok(Math.abs(a-b)<1e-6,(message||'')+' : '+a+' ≠ '+b);

function campaign(){const {g}=bootDocument134();g.startNew('standard','17117');g.campaignIntro132?.skip?.();return g;}
const state=g=>g.serialize().expansions127.modules.groundworks219;
function old(g){const data=JSON.parse(JSON.stringify(g.serialize()));delete data.expansions127.modules.groundworks219;assert.equal(g.restoreSave(data),true);return g;}
function withState(g,value,earth){const data=JSON.parse(JSON.stringify(g.serialize()));data.expansions127.modules.groundworks219=value;if(earth)data.expansions127.modules.earthworks217=earth;assert.equal(g.restoreSave(data),true);return g;}
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
const home=g=>{const core=g.core();return{x:C.grid(core.x),y:C.grid(core.y)};};
const stand=(g,x,y)=>{g.player.x=x*TILE+TILE/2;g.player.y=y*TILE+TILE/2;};
const press=(g,dt)=>{g.interactionText='';g.input.keys.add('KeyE');g.groundworks219.tick(dt);g.input.keys.delete('KeyE');};
// L'âge est recalculé à chaque relevé de la cité : le test le tient à l'âge requis.
const age=g=>{Object.defineProperty(g,'tier',{get:()=>C.CITY_TIERS[Q.unlockTier],set(){},configurable:true});};
const rich=g=>{g.resources.wood=120;g.resources.scrap=120;};
const entry=g=>[...g.ui.buildList.children].find(n=>n.dataset.buildId===ID)||null;
// Première case libre à l'est du centre, dans l'emprise.
function freeCell(g){age(g);rich(g);const h=home(g);for(let d=6;d<E.cityRadiusTiles;d++)for(let dy=0;dy<6;dy++)if(g.groundworks219.quote(h.x+d,h.y+dy).ok)return{x:h.x+d,y:h.y+dy};throw Error('aucune case libre');}
const quarryNodes=g=>g.world.nodes.filter(n=>n.quarry219);
function walker(g,x,y){g.fronts=['north'];assert.notEqual(g.spawnZombie('walker'),false);const z=g.zombies.at(-1);z.x=z.lastX=x;z.y=z.lastY=y;g.rebuildBuckets();return z;}
const trees=g=>g.world.nodes.filter(n=>n.type==='wood'&&!n.depleted&&n.amount>0&&!n.sceneryKind&&Math.abs(n.variant||0)%4!==2);
const inCity=(g,n)=>{const h=home(g);return Math.max(Math.abs(C.grid(n.x)-h.x),Math.abs(C.grid(n.y)-h.y))<=E.cityRadiusTiles;};

test('suite des travaux de terrain : règles gelées dans le cœur, état validé strictement',()=>{
  assert.ok(Object.isFrozen(R)&&Object.isFrozen(Q)&&Object.isFrozen(Q.cost)&&Object.isFrozen(K)&&Object.isFrozen(V));
  assert.deepEqual(JSON.parse(JSON.stringify(R)),{quarry:{unlockTier:1,cost:{wood:10,scrap:6},digSeconds:24,stone:220,radius:9,maxQuarries:3,workRange:48},
    clearing:{radiusTiles:6,maxMarked:64,canopyMargin:8,closeRange:160},cover:{damageFactor:.7,contactRange:48}});
  // Le couvert réduit sans annuler ; le gisement tient dans sa case ; un tireur voit toujours de près.
  assert.ok(V.damageFactor>0&&V.damageFactor<1&&Q.radius<TILE/2&&K.closeRange>0&&Q.stone>0&&Number.isInteger(Q.maxQuarries));
  const core=fs.readFileSync(path.join(root,'src/core.js'),'utf8');assert.equal(core.match(/C\.Groundworks219Rules=/g).length,1);
  assert.deepEqual(G.validate(undefined),{version:1,active:false,quarries:[],marked:[]});assert.deepEqual(G.initial(),G.validate(undefined));
  assert.deepEqual(G.fresh(),{version:1,active:true,quarries:[],marked:[]});
  const q=(o={})=>({x:70,y:64,dug:Q.digSeconds,left:120,...o}),ok=(o={})=>({version:1,active:true,quarries:[q(),q({x:71,dug:3,left:Q.stone}),q({x:72,left:0})],marked:[3,9,40],...o});
  const read=G.validate(ok());assert.deepEqual(read,ok());assert.notEqual(read.quarries[0],ok().quarries[0]);
  for(const bad of [null,[],'carrière',{},{version:1,active:true},ok({version:2}),ok({active:1}),ok({extra:1}),ok({quarries:{}}),ok({marked:{}}),ok({active:false}),
    {version:1,active:false,quarries:[],marked:[4]},ok({quarries:[null]}),ok({quarries:[q({extra:1})]}),ok({quarries:[{x:70,y:64,dug:1}]}),ok({quarries:[q({x:70.5})]}),ok({quarries:[q({x:0})]}),
    ok({quarries:[q({y:C.WORLD_TILES-2})]}),ok({quarries:[q({dug:-1})]}),ok({quarries:[q({dug:Q.digSeconds+1})]}),ok({quarries:[q({left:-1})]}),ok({quarries:[q({left:Q.stone+1})]}),
    ok({quarries:[q({left:NaN})]}),ok({quarries:[q({dug:2,left:10})]}),ok({quarries:[q(),q()]}),ok({quarries:[q(),q({x:71}),q({x:72}),q({x:73})]}),
    ok({marked:[3,3]}),ok({marked:[9,3]}),ok({marked:[0]}),ok({marked:[1.5]}),ok({marked:['3']}),ok({marked:[G.NODE_BASE]}),ok({marked:Array.from({length:K.maxMarked+1},(_,i)=>i+1)})])
    assert.throws(()=>G.validate(bad),/Travaux de terrain 219/);
});

test('enregistrement : opérations, index, page et service hors ligne',()=>{
  const g=campaign();
  assert.equal(g.expansions.get('groundworks219').title,'Carrière et défrichage');assert.equal(g.groundworks219.active(),true);
  assert.deepEqual(state(g),G.fresh(),'une campagne neuve suit la règle, registre vide');
  const kit=fs.readFileSync(path.join(root,'src/expansion-kit.js'),'utf8'),ui=fs.readFileSync(path.join(root,'src/expansion-ui.js'),'utf8');
  assert.ok(kit.includes("'groundworks219'")&&kit.indexOf("'groundworks219'")<kit.indexOf("'openworld217','balance217','breach217']"));
  assert.equal(ui.match(/groundworks219/g).length,5,'ORDER, GROUPS, API_NAMES (clé et nom) et LABELS');
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
  assert.ok(html.indexOf('src/expansion-kit.js')<html.indexOf('src/groundworks219.js'));assert.ok(html.indexOf('src/earthworks217.js')<html.indexOf('src/groundworks219.js'));
  assert.ok(html.indexOf('src/groundworks219.js')<html.indexOf('src/vertical-citadel175-render.js'));assert.ok(sw.includes('"src/groundworks219.js"'));
  const view=g.groundworks219.overview();assert.deepEqual(view.rows.map(r=>r.label),['Carrière','Défrichage','Champ de tir','Couvert du talus','Douves']);
  assert.match(view.rows[0].value,/À partir de l’âge Camp fortifié/);
});

test('ancienne campagne : règle inactive, aucun effet, forme inactive écrite dans la sauvegarde',()=>{
  const g=old(campaign()),api=g.groundworks219,h=home(g);
  assert.equal(api.active(),false);assert.equal(api.unlocked(),false);assert.equal(api.flooding(),false);assert.deepEqual(state(g),G.initial());
  age(g);rich(g);const before={...g.resources},count=g.world.nodes.length;
  assert.match(api.quote(h.x+8,h.y).reason,/avant la suite des travaux de terrain/);assert.equal(g.placeOne(ID,h.x+8,h.y),false);
  assert.deepEqual(g.resources,before);assert.deepEqual(api.list(),[]);assert.deepEqual(api.actions(),[]);assert.match(api.overview().summary,/ne s’active pas en cours de campagne/);
  assert.equal(api.markNear().ok,false);assert.equal(api.unmark().ok,false);assert.deepEqual(api.marked(),[]);
  g.currentCategory='industry';g.refreshBuildMenu(true);assert.equal(entry(g),null);
  // Ni couvert des arbres, ni couvert du talus.
  const tree=trees(g)[0],z=walker(g,tree.x,tree.y);
  assert.equal(api.canopy(tree.x,tree.y),false);assert.equal(api.hidden(z,{x:tree.x+400,y:tree.y}),false);assert.equal(g.fireTarget217(tree.x+400,tree.y,600),z);
  const unit={kind:'soldier',x:z.x+10,y:z.y,health:100,dead:false};g.damageUnit(unit,10);assert.equal(unit.health,90);
  g.update(.05);assert.equal(g.world.nodes.length,count);assert.deepEqual(state(g),G.initial());
});

test('carrière : chantier financé au catalogue, creusé à la main, gisement de pierre fini, cicatrice sauvegardée',()=>{
  const g=campaign(),api=g.groundworks219,notes=watch(g),h=home(g);
  // Âge requis : rien avant le Camp fortifié.
  rich(g);assert.match(api.quote(h.x+8,h.y).reason,/Technologie non disponible/);g.currentCategory='industry';g.refreshBuildMenu(true);assert.equal(entry(g),null);
  const c=freeCell(g);g.refreshBuildMenu(true);
  const node=entry(g);assert.ok(node,'entrée au catalogue, onglet Industrie');assert.match(node.innerHTML,/Carrière/);assert.match(node.innerHTML,/reste 3 sur 3/);
  g.currentCategory='defense';g.refreshBuildMenu(true);assert.equal(entry(g),null);
  // Emprise et prix.
  assert.match(api.quote(h.x+E.cityRadiusTiles+1,h.y).reason,/Hors de l’emprise|Hors de la zone/);
  g.resources.wood=Q.cost.wood-1;assert.match(api.quote(c.x,c.y).reason,/Ressources insuffisantes/);assert.equal(g.placeOne(ID,c.x,c.y),false);assert.deepEqual(api.list(),[]);
  rich(g);const wood=g.resources.wood,scrap=g.resources.scrap,count=g.world.nodes.length;
  assert.equal(g.placeOne(ID,c.x,c.y),true);assert.equal(g.resources.wood,wood-Q.cost.wood);assert.equal(g.resources.scrap,scrap-Q.cost.scrap);
  assert.deepEqual(api.list(),[{x:c.x,y:c.y,dug:0,left:Q.stone}]);assert.equal(g.world.nodes.length,count,'un chantier n’est pas un gisement');
  assert.match(api.quote(c.x,c.y).reason,/occupe déjà/);
  // Ni ouvrage, ni fossé sur la case.
  g.update(.05);assert.match(g.world.placement(C.BUILDINGS.woodWall,c.x,c.y,0).reason,/Carrière/);assert.match(g.earthworks217.quote(c.x,c.y).reason,/Carrière/);
  // Rien ne se creuse sans la touche d'action ; avec elle, le travail avance au rythme du temps passé.
  stand(g,c.x-1,c.y);g.interactionText='';api.tick(1);assert.equal(api.at(c.x,c.y).work,0);assert.match(g.interactionText,/ACTION \/ E : creuser la carrière · 0 %/);
  press(g,6);near(api.at(c.x,c.y).work,6);assert.equal(api.at(c.x,c.y).dug,false);
  // Sauvegarde et reprise d'un chantier en cours.
  assert.equal(g.restoreSave(JSON.parse(JSON.stringify(g.serialize()))),true);age(g);near(api.at(c.x,c.y).work,6);assert.equal(quarryNodes(g).length,0);
  stand(g,c.x-1,c.y);press(g,Q.digSeconds);
  assert.equal(api.at(c.x,c.y).dug,true);assert.ok(notes.some(t=>/Carrière ouverte/.test(t)));
  const [rock]=quarryNodes(g);assert.ok(rock,'gisement posé dans le monde');assert.equal(rock.id,G.nodeId(c.x,c.y));assert.equal(rock.type,'stone');assert.equal(rock.amount,Q.stone);
  assert.equal(rock.x,c.x*TILE+TILE/2);assert.equal(rock.y,c.y*TILE+TILE/2);assert.equal(typeof rock.harvest,'function');
  // Un mur posé sur la case voisine n'efface pas le gisement (le monde efface les gisements sous un ouvrage, marge comprise).
  {const B=g.core().constructor;for(const [dx,dy] of [[1,0],[0,1],[0,-1]]){if(!g.world.placement(C.BUILDINGS.woodWall,c.x+dx,c.y+dy,0).valid)continue;const w=new B(g.nextId++,'woodWall',c.x+dx,c.y+dy,0,1);g.world.add(w);g.world.remove(w);}
   assert.equal(rock.depleted,false);assert.equal(rock.amount,Q.stone);}
  // Prélèvement ordinaire : la quantité qui reste se lit sur le gisement.
  assert.equal(rock.harvest(50),50);g.update(.05);assert.equal(api.at(c.x,c.y).left,Q.stone-50);assert.equal(api.tally().stone,Q.stone-50);
  const saved=JSON.parse(JSON.stringify(g.serialize()));assert.deepEqual(saved.expansions127.modules.groundworks219.quarries,[{x:c.x,y:c.y,dug:Q.digSeconds,left:Q.stone-50}]);
  assert.equal(g.restoreSave(saved),true);g.update(.05);
  assert.equal(quarryNodes(g).length,1,'un seul gisement après reprise');assert.equal(quarryNodes(g)[0].amount,Q.stone-50);assert.deepEqual(state(g),saved.expansions127.modules.groundworks219);
  // Épuisée : le gisement s'éteint, la cicatrice reste et rien ne s'y bâtit.
  const again=quarryNodes(g)[0];assert.equal(again.harvest(1e6),Q.stone-50);g.update(.05);
  assert.equal(api.at(c.x,c.y).spent,true);assert.equal(api.at(c.x,c.y).left,0);assert.ok(notes.some(t=>/Carrière épuisée/.test(t)));assert.equal(quarryNodes(g).length,0);
  assert.match(g.world.placement(C.BUILDINGS.woodWall,c.x,c.y,0).reason,/Carrière/);assert.deepEqual(api.tally(),{total:1,site:0,open:0,spent:1,stone:0,marked:0});
  const scar=JSON.parse(JSON.stringify(g.serialize()));assert.equal(g.restoreSave(scar),true);g.update(.05);assert.equal(api.at(c.x,c.y).spent,true);assert.equal(quarryNodes(g).length,0);
  // Trois carrières par campagne, épuisées comprises.
  age(g);rich(g);let placed=1;const hh=home(g);
  for(let d=6;d<E.cityRadiusTiles&&placed<Q.maxQuarries+1;d++)for(let dy=8;dy<12&&placed<Q.maxQuarries+1;dy++){const q=api.quote(hh.x+d,hh.y+dy);if(q.ok){assert.equal(g.placeOne(ID,hh.x+d,hh.y+dy),true);placed++;}else if(/Limite atteinte/.test(q.reason))placed=Q.maxQuarries+1;}
  assert.equal(api.list().length,Q.maxQuarries);
});

test('carrière : un chantier se laisse annuler sans remboursement ; les ouvriers le creusent après les ouvrages',()=>{
  const g=campaign(),api=g.groundworks219,c=freeCell(g);
  assert.equal(g.placeOne(ID,c.x,c.y),true);const wood=g.resources.wood;
  stand(g,c.x+20,c.y);assert.match(api.cancelQuote().reason,/Rejoignez à pied/);
  stand(g,c.x-1,c.y);const action=api.actions().find(a=>a.id==='cancel-quarry');assert.ok(action);assert.equal(action.disabled,false);
  assert.deepEqual(action.run(),{ok:true});assert.deepEqual(api.list(),[]);assert.equal(g.resources.wood,wood);assert.equal(api.actions().some(a=>a.id==='cancel-quarry'),false);
  // Ouvrier : aucun chantier d'ouvrage en attente, ordre « bâtir ».
  assert.equal(g.placeOne(ID,c.x,c.y),true);stand(g,c.x+20,c.y+20);
  const worker=g.units.find(u=>u.kind==='worker');assert.ok(worker);worker.x=(c.x-1)*TILE+TILE/2;worker.y=c.y*TILE+TILE/2;worker.carry=0;worker.state='idle';
  g.workerOrder='build';
  assert.equal(api.updateAssignedUnit(worker,1),true);assert.equal(worker.state,'build');near(api.at(c.x,c.y).work,1*(g.balance217?.effort?.()??1));
  // Ordre « récolter » : le chantier attend.
  g.workerOrder='harvest';assert.equal(api.updateAssignedUnit(worker,1),false);assert.equal(worker.state,'idle');
  g.workerOrder='build';for(let i=0;i<Q.digSeconds*2&&!api.at(c.x,c.y).dug;i++)api.updateAssignedUnit(worker,1);
  assert.equal(api.at(c.x,c.y).dug,true);assert.equal(quarryNodes(g).length,1);assert.equal(api.updateAssignedUnit(worker,1),false,'plus de chantier : l’ouvrier est rendu');
  assert.ok(fs.readFileSync(path.join(root,'src/game.js'),'utf8').includes('if(this.groundworks219?.updateAssignedUnit(u,dt))continue;'));
});

test('défrichage : arbres marqués abattus d’abord par la récolte ordinaire ; le registre se vide tout seul',()=>{
  const g=campaign(),api=g.groundworks219,notes=watch(g);
  const list=trees(g).filter(n=>inCity(g,n));assert.ok(list.length>4,'des arbres dans l’emprise');
  const tree=list[0];g.player.x=tree.x+40;g.player.y=tree.y;
  const q=api.nearQuote();assert.equal(q.ok,true);assert.ok(q.nodes.includes(tree));assert.equal(q.nodes[0],tree,'du plus proche au plus lointain');
  for(const n of q.nodes)assert.ok(Math.hypot(n.x-g.player.x,n.y-g.player.y)<=K.radiusTiles*TILE&&inCity(g,n));
  const action=api.actions().find(a=>a.id==='clear-near');assert.equal(action.disabled,false);
  const amounts=g.world.nodes.map(n=>n.amount),stock={...g.resources};
  assert.equal(action.run().ok,true);assert.deepEqual(api.marked(),q.nodes.map(n=>n.id).sort((a,b)=>a-b));
  assert.deepEqual(g.world.nodes.map(n=>n.amount),amounts,'marquer n’abat rien');assert.deepEqual(g.resources,stock,'marquer ne crée aucun stock');
  assert.ok(notes.some(t=>/Défrichage : \d+ arbres? marqués?/.test(t)));assert.match(api.nearQuote().reason,/Aucun arbre debout/);
  // Un ouvrier en récolte, plus près d'un autre gisement, prend quand même l'arbre marqué.
  const worker=g.units.find(u=>u.kind==='worker'),other=g.world.nodes.find(n=>!n.depleted&&!api.marked().includes(n.id)&&n.type!=='wood');
  worker.x=other.x+30;worker.y=other.y;g.resources.wood=0;
  const pick=g.workerResourceTarget(worker);assert.ok(api.marked().includes(pick.id),'arbre marqué en premier');assert.equal(pick.type,'wood');
  // Dépôt plein de bois : la récolte ordinaire reprend ses droits.
  g.resources.wood=g.storage;assert.equal(api.marked().includes(g.workerResourceTarget(worker)?.id),false);g.resources.wood=0;
  // Sauvegarde et reprise.
  const saved=JSON.parse(JSON.stringify(g.serialize()));assert.equal(g.restoreSave(saved),true);assert.deepEqual(api.marked(),saved.expansions127.modules.groundworks219.marked);
  // L'arbre abattu quitte le registre ; le dernier abattu, le défrichage est terminé.
  const ids=api.marked(),first=g.world.nodes.find(n=>n.id===ids[0]);first.harvest(1e6);g.update(.05);
  assert.deepEqual(api.marked(),ids.slice(1));
  for(const id of api.marked())g.world.nodes.find(n=>n.id===id).harvest(1e6);g.update(.05);
  assert.deepEqual(api.marked(),[]);assert.ok(notes.some(t=>/Défrichage terminé/.test(t)));
  // Lever l'ordre.
  const more=trees(g).filter(n=>inCity(g,n))[0];g.player.x=more.x+40;g.player.y=more.y;assert.equal(api.markNear().ok,true);
  assert.equal(api.actions().find(a=>a.id==='clear-stop').run().ok,true);assert.deepEqual(api.marked(),[]);assert.equal(more.depleted,false);
});

test('champ de tir : un arbre debout cache l’infecté aux tireurs de la cité, sauf de près ; abattu, il ne cache plus rien',()=>{
  const g=campaign(),api=g.groundworks219;
  // Un arbre isolé : aucun autre couvert à 600 unités à l'est.
  const all=trees(g),tree=all.find(n=>all.every(o=>o===n||Math.hypot(o.x-n.x,o.y-n.y)>90));assert.ok(tree,'arbre isolé');
  const z=walker(g,tree.x,tree.y),far={x:tree.x+K.closeRange+60,y:tree.y},close={x:tree.x+K.closeRange-30,y:tree.y};
  assert.equal(api.canopy(z.x,z.y),true);assert.equal(api.hidden(z,far),true);assert.equal(api.hidden(z,close),false);
  for(const o of g.zombies)if(o!==z)o.dead=true;g.rebuildBuckets();
  assert.equal(g.fireTarget217(far.x,far.y,600),null,'tourelle ou fusilier lointain : pas de cible sous le couvert');
  assert.equal(g.fireTarget217(close.x,close.y,600),z,'de près, le tireur voit');
  // La visée assistée du Commandant et les autres lectures de proximité gardent leur règle.
  g.player.x=far.x;g.player.y=far.y;assert.equal(g.fireTarget217(g.player.x,g.player.y,600),z);
  assert.equal(g.nearestZombie(far.x,far.y,600),z);assert.equal(g.nearbyZombies(far.x,far.y,600).includes(z),true);
  // Un tas de grumes ou une pièce de décor en bois n'est pas un arbre debout.
  const logs=g.world.nodes.find(n=>n.type==='wood'&&!n.depleted&&(n.sceneryKind||Math.abs(n.variant||0)%4===2)&&all.every(o=>Math.hypot(o.x-n.x,o.y-n.y)>90));
  if(logs)assert.equal(api.canopy(logs.x,logs.y),false);
  // Hors du couvert : cible ordinaire.
  z.x=tree.x+tree.radius+K.canopyMargin+2;g.rebuildBuckets();assert.equal(api.canopy(z.x,z.y),false);assert.equal(g.fireTarget217(far.x+200,far.y,600),z);
  // Arbre abattu : après la relecture (une seconde de jeu), plus de couvert.
  g.player.x=far.x+900;z.x=tree.x;g.rebuildBuckets();assert.equal(g.fireTarget217(far.x,far.y,600),null);
  tree.harvest(1e6);assert.equal(api.canopy(tree.x,tree.y),false,'un arbre abattu ne couvre plus, sans attendre');
  assert.equal(g.fireTarget217(far.x,far.y,600),z);
  // Marquage des arbres qui masquent un poste de tir.
  assert.match(api.fireQuote().reason,/Aucun poste de tir en service/);
  const other=trees(g).find(n=>inCity(g,n));const core=g.core(),B=core.constructor;
  const type=Object.keys(C.BUILDINGS).find(k=>C.BUILDINGS[k].range>K.closeRange+TILE&&!C.BUILDINGS[k].wall);assert.ok(type,'un ouvrage de tir à longue portée');
  const post=new B(g.nextId++,type,C.grid(other.x)+7,C.grid(other.y),0,1);post.health=post.def.health;
  const d=Math.hypot(other.x-post.x,other.y-post.y);assert.ok(d>K.closeRange&&d<post.def.range,'arbre dans la portée, hors du tir de près : '+d);
  g.world.buildings.set(post.id,post);
  const q=api.fireQuote();assert.equal(q.ok,true);assert.ok(q.nodes.includes(other));
  for(const n of q.nodes){const dd=Math.hypot(n.x-post.x,n.y-post.y);assert.ok(dd<=post.def.range&&dd>K.closeRange);}
  assert.match(api.overview().summary,/masquent? le tir de vos postes/);
  assert.equal(api.markFire().ok,true);assert.ok(api.marked().includes(other.id));assert.match(api.overview().summary,/marqués? pour le défrichage/);
});

test('couvert du talus : un tireur posté sur un talus dressé reçoit moins de dégâts d’un infecté au contact, rien d’autre',()=>{
  const g=campaign(),api=g.groundworks219,h=home(g),x=h.x+7,y=h.y+5;
  withState(g,G.fresh(),{version:2,active:true,earth:0,ditches:[{x,y,dug:E.digSeconds,fill:0,wet:false,back:null}],banks:[{x,y:y+1,built:E.talus.buildSeconds},{x:x+1,y:y+1,built:2}]});
  const on={x:x*TILE+TILE/2,y:(y+1)*TILE+TILE/2},site={x:(x+1)*TILE+TILE/2,y:on.y},off={x:(x+4)*TILE+TILE/2,y:on.y};
  const soldier=p=>({kind:'soldier',x:p.x,y:p.y,health:100,dead:false});let hit=(u,n=10)=>{const before=u.health;g.damageUnit(u,n);return before-u.health;};
  for(const z of g.zombies)z.dead=true;g.rebuildBuckets();
  // Sans infecté au contact : le couvert ne lit ni la faim ni un incendie.
  let u=soldier(on);assert.equal(api.covered(u),true);near(hit(u),10);
  const z=walker(g,on.x+V.contactRange-6,on.y);
  // Infecté au contact, mais le dégât ne vient pas de lui (soif, fièvre) : aucun couvert, une mort reste une mort.
  u=soldier(on);near(hit(u),10,'dégât sans coup d’infecté');u={...soldier(on),health:10};g.damageUnit(u,u.health);assert.equal(u.dead,true,'mort de soif non empêchée');
  // Le moteur pose `zombieStrike219` le temps du coup d'un infecté.
  const strike=fn=>{g.zombieStrike219=z;try{return fn();}finally{g.zombieStrike219=null;}},direct=hit;hit=(u,n)=>strike(()=>direct(u,n));
  assert.ok(fs.readFileSync(path.join(root,'src/game.js'),'utf8').includes('this.zombieStrike219=z;try{if(victim===this.player)this.damagePlayer('));
  u=soldier(on);near(hit(u),10*V.damageFactor,'fusilier à couvert');
  u=soldier(site);assert.equal(api.covered(u),false);near(hit(u),10,'talus en chantier : aucun couvert');
  u=soldier(off);near(hit(u),10,'hors du talus');
  u={...soldier(on),kind:'worker'};assert.equal(api.covered(u),false);near(hit(u),10,'un ouvrier n’est pas un tireur');
  // Le Commandant.
  g.player.invulnerable=0;g.player.x=on.x;g.player.y=on.y;assert.equal(api.covered(g.player),true);
  const absorb=g.playerOps131?.absorbDamage;if(g.playerOps131&&absorb)Object.defineProperty(g,'playerOps131',{value:Object.create(g.playerOps131,{absorbDamage:{value:a=>a}}),configurable:true,writable:true});
  let before=g.player.health;strike(()=>g.damagePlayer(10));near(before-g.player.health,10*V.damageFactor,'Commandant à couvert');
  g.player.x=off.x;g.player.invulnerable=0;before=g.player.health;g.damagePlayer(10);near(before-g.player.health,10,'Commandant hors du talus');
  assert.match(api.overview().rows.find(r=>r.label==='Couvert du talus').value,/70 %/);
});

test('douve : plus de mise en eau de l’alerte à la fin de l’assaut (nouvelles campagnes) ; ancienne campagne inchangée',()=>{
  const fill=g=>{const core=g.core(),B=core.constructor,f=T.footprint(core),b=new B(g.nextId++,'fireCistern',f.x+8,f.y,0,1);b.health=b.def.health;g.world.add(b);g.refreshMetrics(true);
    g.siege.snapshot();const data=g.serialize();data.siege.tanks.find(t=>t.id===b.id).water=40;assert.equal(g.restoreSave(data),true);};
  const ditch=(g,x,y)=>{const data=JSON.parse(JSON.stringify(g.serialize()));data.expansions127.modules.earthworks217={version:2,active:true,earth:0,ditches:[{x,y,dug:E.digSeconds,fill:0,wet:false,back:null}],banks:[]};assert.equal(g.restoreSave(data),true);};
  const g=campaign(),h=home(g),x=h.x+6,y=h.y+4;fill(g);ditch(g,x,y);stand(g,x,y+1);
  assert.equal(g.cityWater215.active(),true);assert.equal(g.earthworks217.floodQuote().ok,true);
  for(const phase of ['warning','assault']){g.phase=phase;assert.match(g.earthworks217.floodQuote().reason,/Aucune mise en eau de l’alerte à la fin de l’assaut/);assert.equal(g.earthworks217.flood().ok,false);}
  g.phase='calm';assert.equal(g.earthworks217.flood().ok,true);assert.equal(g.earthworks217.at(x,y).wet,true);
  // Vider reste permis en plein assaut.
  g.phase='assault';assert.equal(g.earthworks217.drainQuote().ok,true);
  // Campagne d'avant cette suite : la première règle demeure.
  const o=campaign();fill(o);ditch(o,x,y);old(o);stand(o,x,y+1);o.phase='warning';assert.equal(o.groundworks219.active(),false);assert.equal(o.earthworks217.floodQuote().ok,true);
});

test('lectures de risque : un mur adossé à un talus n’est plus annoncé franchissable avant de l’être',()=>{
  const g=campaign(),h=home(g),x=h.x+7,y=h.y+5,bonus=E.talus.rampBonus,first=C.LINECARE_RULES.rampMin,all=C.LINECARE_RULES.rampMax;
  withState(g,G.fresh(),{version:2,active:true,earth:0,ditches:[],banks:[{x,y:y+1,built:E.talus.buildSeconds}]});
  const core=g.core(),B=core.constructor,add=gx=>{const w=new B(g.nextId++,'woodWall',gx,y,0,1);w.health=w.def.health;g.world.add(w);return w;};
  const wall=add(x),bare=add(x+6),runner={id:0,kind:'runner'};g.update(0);
  const H=require('../src/corpse-heaps217.js'),L=()=>g.linecare.overview().rows,row=w=>L().find(r=>r.id===w.id),heap=w=>H.heaps(g).find(e=>e.id===w.id);
  for(const w of [wall,bare])w.corpseLoad=first+1;
  // Le jeu dit que seul le mur nu se franchit : les lectures disent la même chose.
  assert.equal(g.zombieCanClimb(runner,bare),true);assert.equal(g.zombieCanClimb(runner,wall),false);
  assert.equal(row(bare).risk,'some');assert.equal(row(wall).risk,'none','entretien de la ligne');
  assert.equal(heap(bare).state,'franchi');assert.notEqual(heap(wall).state,'franchi');assert.equal(heap(wall).threshold,first+bonus);assert.equal(heap(bare).threshold,first);
  assert.ok(heap(wall).ratio<heap(bare).ratio,'part du seuil relue avec le talus');assert.equal(heap(wall).fullThreshold,all+bonus);
  for(const w of [wall,bare])w.corpseLoad=first+bonus+1;
  assert.equal(g.zombieCanClimb(runner,wall),true);assert.equal(row(wall).risk,'some');assert.equal(heap(wall).state,'franchi');assert.equal(row(bare).risk,'some');
  for(const w of [wall,bare])w.corpseLoad=all+1;
  assert.equal(row(bare).risk,'all');assert.equal(row(wall).risk,'some');wall.corpseLoad=all+bonus+1;assert.equal(row(wall).risk,'all');
  const coord=fs.readFileSync(path.join(root,'src/coordination.js'),'utf8');assert.ok(coord.includes('C.LINECARE_RULES.rampMin + (game.earthworks217?.rampBonus?.(b) || 0)'));
});

test('vue à la première personne : fossé, douve, talus et carrière deviennent des boîtes ; rien sans travaux',()=>{
  const g=campaign(),h=home(g),x=h.x+7,y=h.y+5;
  assert.deepEqual(G.fpsBoxes(g,null),[],'aucune boîte sans travaux');assert.deepEqual(G.fpsBoxes(null,null),[]);assert.deepEqual(G.fpsBoxes({},null),[]);
  withState(g,{version:1,active:true,quarries:[{x:x+6,y,dug:Q.digSeconds,left:100},{x:x+7,y,dug:2,left:Q.stone},{x:x+8,y,dug:Q.digSeconds,left:0}],marked:[]},
    {version:2,active:true,earth:0,ditches:[{x,y,dug:E.digSeconds,fill:0,wet:false,back:null},{x:x+1,y,dug:E.digSeconds,fill:3,wet:true,back:null},{x:x+2,y,dug:4,fill:0,wet:false,back:null},
      {x:x+3,y,dug:E.digSeconds,fill:E.capacity,wet:false,back:null},{x:x+4,y,dug:E.digSeconds,fill:0,wet:false,back:2}],banks:[{x,y:y+1,built:E.talus.buildSeconds},{x:x+1,y:y+1,built:3}]});
  const boxes=G.fpsBoxes(g,null),at=(cx,cy)=>boxes.filter(b=>Math.floor(b.box.x)===cx&&Math.floor(b.box.y)===cy);
  for(const b of boxes){assert.ok(b.box.w>0&&b.box.h>0&&b.box.d>0&&b.box.z>=0&&b.tint.length===3&&b.tint.every(v=>v>=0&&v<=1));assert.ok(b.box.x>=Math.floor(b.box.x)&&b.box.x+b.box.w<=Math.floor(b.box.x)+1+1e-9,'chaque boîte tient dans sa case');}
  assert.equal(at(x,y).length,2,'fossé sec : déblais et creux');assert.equal(at(x+1,y).length,3,'douve : déblais, eau, corps');assert.equal(at(x+2,y).length,1,'chantier');
  assert.equal(at(x+3,y).length,3,'fossé comblé');assert.equal(at(x+4,y).length,2,'remblai en cours');
  const water=at(x+1,y)[1].tint,pit=at(x,y)[1].tint;assert.ok(water[2]>water[0]&&pit[2]<=pit[0],'l’eau se distingue du creux');
  const top=list=>Math.max(...list.map(b=>b.box.z+b.box.d));
  assert.equal(at(x,y+1).length,2,'talus dressé : deux gradins');assert.ok(top(at(x,y+1))>.8&&top(at(x,y+1))<1.2,'une levée à hauteur de taille');
  assert.equal(at(x+1,y+1).length,1);assert.ok(top(at(x+1,y+1))<top(at(x,y+1)),'talus en chantier plus bas');assert.ok(top(at(x,y))<.2,'un fossé ne dépasse pas du sol');
  assert.equal(at(x+6,y).length,2);assert.equal(at(x+7,y).length,1);assert.equal(at(x+8,y).length,2);assert.notDeepEqual(at(x+6,y)[0].tint,at(x+8,y)[0].tint,'carrière ouverte et cicatrice se distinguent');
  assert.equal(boxes.length,2+3+1+3+2+2+1+2+1+2);
  // Présentation seule : lire les boîtes ne change ni l'état ni le monde ; le relief, s'il existe, porte les boîtes.
  const before=JSON.stringify(g.serialize().expansions127.modules);G.fpsBoxes(g,null);assert.equal(JSON.stringify(g.serialize().expansions127.modules),before);
  const lifted=G.fpsBoxes(g,{elevation:()=>3});assert.equal(lifted.length,boxes.length);lifted.forEach((b,i)=>near(b.box.z,boxes[i].box.z+3));
  const render=fs.readFileSync(path.join(root,'src/vertical-citadel175-render.js'),'utf8');assert.ok(render.includes('root.DeadwallGroundworks219?.fpsBoxes?.(g,T)'));
  // Ancienne campagne sans travaux de terrain : aucune boîte.
  const o=campaign();const data=JSON.parse(JSON.stringify(o.serialize()));delete data.expansions127.modules.groundworks219;delete data.expansions127.modules.earthworks217;assert.equal(o.restoreSave(data),true);
  assert.deepEqual(G.fpsBoxes(o,null),[]);
});

test('absence d’effet de bord : une campagne neuve sans travaux garde ses cibles, ses dégâts et ses gisements',()=>{
  const g=campaign(),api=g.groundworks219,count=g.world.nodes.length,ids=g.world.nodes.map(n=>n.id);
  for(let i=0;i<40;i++)g.update(.05);
  assert.equal(g.world.nodes.length,count);assert.deepEqual(g.world.nodes.map(n=>n.id),ids);assert.deepEqual(state(g),G.fresh());assert.equal(quarryNodes(g).length,0);
  assert.ok(g.world.nodes.every(n=>n.id<G.NODE_BASE),'les gisements de carrière ont leur propre plage d’identifiants');assert.equal(G.NODE_BASE,950000000);assert.ok(G.nodeId(191,191)<1e9);
  // Sans talus ni infecté au contact, les dégâts passent tels quels.
  const unit={kind:'soldier',x:g.player.x+300,y:g.player.y,health:100,dead:false};g.damageUnit(unit,10);assert.equal(unit.health,90);
  // La règle de pose des ouvrages reste celle du monde hors des carrières.
  const h=home(g);let free=null;for(let d=6;d<30&&!free;d++)if(g.world.placement(C.BUILDINGS.woodWall,h.x+d,h.y,0).valid)free=h.x+d;assert.ok(free);
  assert.equal(api.at(free,h.y),null);assert.equal(typeof api.canopy(g.player.x,g.player.y),'boolean');
});

test('carrière : une chaussée à préserver refuse la carrière, même là où un mur passerait',()=>{
  const g=campaign(),api=g.groundworks219;age(g);rich(g);const h=home(g);let found=null;
  for(let d=1;d<E.cityRadiusTiles&&!found;d++)for(let dy=-E.cityRadiusTiles;dy<=E.cityRadiusTiles&&!found;dy++)for(const dx of[-d,d]){
    const x=h.x+dx,y=h.y+dy;if(g.world.placement(C.BUILDINGS.woodWall,x,y,0).valid&&!g.world.placement(C.BUILDINGS.perimeterLight,x,y,0).valid){found={x,y};break;}}
  assert.ok(found,'la graine a une case où seul un mur est admis');
  const q=api.quote(found.x,found.y);assert.equal(q.ok,false);assert.equal(q.reason,g.world.placement(C.BUILDINGS.perimeterLight,found.x,found.y,0).reason);
  assert.equal(g.placeOne(ID,found.x,found.y),false);assert.equal(state(g).quarries.length,0);
});
