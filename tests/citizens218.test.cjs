'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),Z=require('../src/citizens218.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.Citizens218Rules,D=R.drawn,root=path.join(__dirname,'..');
const none=()=>({version:1,active:false,figures:[],losses:[],lost:0});
// Personnes que la bible réserve : « ceux d'avant » (§2.6) et les quatre compagnons (§2.7).
const RESERVED=['Luc','Émile','Sami','Oumar','Nora','Héloïse','Lina','Solène','Aline','Basile','Léa','Samir','Inès','Malik'];

function campaign(seed='17117'){const {g}=bootDocument134();g.startNew('standard',seed);g.campaignIntro132?.skip?.();return g;}
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
const saved=g=>g.serialize().expansions127.modules.citizens218;
// Recrue de test : copie d'une unité réelle, avec un identifiant neuf pris au compteur du jeu.
function recruit(g,kind='worker'){const u=Object.assign(Object.create(Object.getPrototypeOf(g.units[0])),g.units[0],{id:g.nextId++,kind,dead:false});u.health=u.maxHealth;g.units.push(u);g.refreshMetrics(true);return u;}
const walkersIn=entries=>entries.filter(e=>e.id<=-218500);
const run=(g,seconds,dt=.25)=>{const view=g.viewBounds();let entries=[];for(let t=0;t<seconds-1e-9;t+=dt){g.elapsed+=dt;entries=g.depthEntries(view);}return entries;};

test('habitants : règles gelées dans le cœur, prénoms et métiers retenus, aucun nom réservé',()=>{
  assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.drawn)&&Object.isFrozen(R.drawn.cycle)&&Object.isFrozen(R.data)&&Object.isFrozen(R.data.names)&&Object.isFrozen(R.data.trades));
  assert.equal(R.figures,12);assert.equal(D.max,40);assert.equal(D.maxLow,16);assert.equal(Object.hasOwn(R.data,'provisoire'),false,'prénoms et métiers retenus par l’utilisateur');
  assert.ok(D.walk>0&&D.flee>D.walk&&D.cycle[0]>0&&D.cycle[1]>D.cycle[0]&&R.registerMax>=R.figures);
  assert.equal(new Set(R.data.names).size,R.data.names.length);assert.ok(R.data.names.length>=R.figures*2);
  for(const name of R.data.names)assert.ok(!RESERVED.includes(name),name+' est réservé par la bible');
  assert.deepEqual(Object.keys(R.data.trades).sort(),Object.keys(C.SURVIVORS).sort(),'un métier pour chaque profil d’unité');
  for(const list of Object.values(R.data.trades))assert.ok(Object.isFrozen(list)&&list.length>0);
});

test('habitants : état validé strictement, absent des anciennes sauvegardes = inactif',()=>{
  assert.deepEqual(Z.validate(undefined),none());assert.deepEqual(Z.initial(),none());assert.deepEqual(Z.fresh(),{...none(),active:true});
  const ok={version:1,active:true,figures:[{id:3,name:'Alix',trade:'cariste',since:1},{id:9,name:'Noa',trade:'garde',since:4}],losses:[{name:'Jude',trade:'vigie',wave:3,fate:'perte'},{name:'Kim',trade:'mécano',wave:5,fate:'depart'}],lost:5};
  assert.deepEqual(Z.validate(ok),ok);assert.notEqual(Z.validate(ok).figures,ok.figures);assert.notEqual(Z.validate(ok).figures[0],ok.figures[0]);
  const fig=ok.figures[0],loss=ok.losses[0],many=Array.from({length:R.figures+1},(_,i)=>({id:i+1,name:'N'+i,trade:'garde',since:0}));
  for(const bad of [null,[],'habitants',{},{...ok,version:2},{...ok,active:1},{...ok,extra:1},(({lost,...rest})=>rest)(ok),{...ok,figures:null},{...ok,losses:{}},
    {...ok,lost:1},{...ok,lost:-1},{...ok,lost:2.5},{...ok,lost:1e7},{...ok,figures:many},
    {...ok,figures:[{...fig,id:0}]},{...ok,figures:[{...fig,id:1.5}]},{...ok,figures:[{...fig,name:''}]},{...ok,figures:[{...fig,name:' Alix'}]},{...ok,figures:[{...fig,name:'x'.repeat(41)}]},
    {...ok,figures:[{...fig,trade:7}]},{...ok,figures:[{...fig,since:-1}]},{...ok,figures:[{...fig,extra:1}]},{...ok,figures:[fig,{...fig,name:'Lou'}]},{...ok,figures:[fig,{...fig,id:4}]},
    {...ok,losses:[{...loss,fate:'disparu'}]},{...ok,losses:[{...loss,wave:-1}]},{...ok,losses:[{...loss,name:'Alix'}]},{...ok,losses:[{name:'Jude',trade:'vigie',wave:3}]},
    {...ok,active:false},{...none(),lost:1},{...none(),figures:[fig]}])assert.throws(()=>Z.validate(bad),/Habitants 218/);
});

test('habitants : prénom et métier sont une fonction pure de la graine et de l’identifiant',()=>{
  for(const seed of [0,1,42,17117,4294967295])for(let id=1;id<40;id++){
    assert.equal(Z.nameFor(seed,id,new Set()),Z.nameFor(seed,id,[]));assert.ok(R.data.names.includes(Z.nameFor(seed,id,[])));
    for(const kind of Object.keys(C.SURVIVORS))assert.ok(R.data.trades[kind].includes(Z.tradeFor(seed,id,kind)));
    const h=Z.hash(seed,id,1);assert.ok(h>=0&&h<1);
  }
  assert.equal(Z.tradeFor(1,1,'inconnu'),null);
  assert.notDeepEqual([1,2,3,4,5,6].map(id=>Z.nameFor(17117,id,[])),[1,2,3,4,5,6].map(id=>Z.nameFor(42,id,[])),'la graine change les prénoms');
  // Jamais deux fois le même nom, même quand la liste entière a servi : une initiale distingue alors les homonymes.
  const taken=new Set();
  for(let id=1;id<=R.registerMax+R.figures;id++){const name=Z.nameFor(17117,id,taken);assert.ok(!taken.has(name)&&name.length<=40&&name.trim()===name,name);taken.add(name);}
  assert.ok([...taken].slice(R.data.names.length).every(n=>/^.+ [A-Z]\.$/.test(n)));
});

test('habitants : silhouettes proportionnelles à la population, quarante au plus, seize en qualité légère',()=>{
  assert.deepEqual([0,-3,NaN,Infinity].map(n=>Z.drawnCount(n,false)),[0,0,0,0]);
  assert.deepEqual([1,4,25,40,41,900].map(n=>Z.drawnCount(n,false)),[1,4,25,40,40,40]);
  assert.deepEqual([1,4,16,17,900].map(n=>Z.drawnCount(n,true)),[1,4,16,16,16]);
});

test('habitants : trajet pur — travail, place, logis ; à l’alerte on rentre ; côté perdu, on fuit vers le dépôt',()=>{
  const core={x:2048,y:2048,left:1984,right:2112,top:1984,bottom:2112},house={x:2400,y:2048,bottom:2080},shop={x:1900,y:1800,bottom:1830};
  const site={core,homes:[{b:house,weight:8}],works:[shop],lost:new Set()};
  // Place du dépôt : anneau autour de son emprise (ici 128 × 128), jamais dessus.
  const onPlace=p=>{const d=Math.hypot(p.x-core.x,(p.y-core.y)/.8);return d>=128*.71+14-1e-9&&d<=128*.71+14+D.square+1e-9;};
  const legs=new Set();
  for(let i=0;i<12;i++)for(let now=0;now<400;now+=7){
    const a=Z.intent(17117,i,now,false,site);assert.deepEqual(a,Z.intent(17117,i,now,false,site));
    assert.equal(a.home,house);assert.equal(a.speed,D.walk);assert.equal(a.fleeing,false);
    legs.add(a.hide?'logis':Math.abs(a.target.x-shop.x)<=12&&a.target.y>=shop.bottom?'travail':'place');
    if(a.hide)assert.deepEqual(a.target,{x:house.x,y:house.bottom+9});
    else assert.ok(Math.hypot(a.target.x-shop.x,a.target.y-shop.bottom)<40||onPlace(a.target));
    const s=Z.intent(17117,i,now,true,site);assert.deepEqual(s.target,{x:house.x,y:house.bottom+9});assert.equal(s.hide,true);assert.equal(s.speed,D.flee);
    const f=Z.intent(17117,i,now,true,{...site,lost:new Set(['east'])});
    assert.equal(f.fleeing,true);assert.equal(f.hide,false);assert.ok(onPlace(f.target),'la fuite mène au dépôt');
    assert.equal(Z.intent(17117,i,now,true,{...site,lost:new Set(['west','north','south'])}).fleeing,false,'seul le côté du logis compte');
  }
  assert.deepEqual([...legs].sort(),['logis','place','travail']);
  // Sans autre logis que le dépôt, personne ne « fuit » : on y est déjà.
  assert.equal(Z.intent(1,0,0,true,{core,homes:[{b:core,weight:6}],works:[],lost:new Set(['east','west','north','south'])}).fleeing,false);
  // Marche en équerre, jamais plus loin que la distance accordée, arrêt exact sur la cible.
  const w={x:0,y:0};assert.equal(Z.stride(w,{x:10,y:5},4,true),true);assert.deepEqual(w,{x:4,y:0});
  Z.stride(w,{x:10,y:5},8,true);assert.deepEqual(w,{x:10,y:2});Z.stride(w,{x:10,y:5},50,true);assert.deepEqual(w,{x:10,y:5});
  assert.equal(Z.stride(w,{x:10,y:5},50,true),false);assert.equal(Z.stride({x:0,y:0},{x:3,y:3},0,false),false);
});

test('habitants : nouvelle campagne — les figures sont des unités réelles, nommées sans rien créer',()=>{
  const g=campaign(),notes=watch(g),z=g.citizens218;
  assert.equal(z.active(),true);assert.deepEqual(saved(g),{...none(),active:true},'aucun nom avant le premier pas de cité');
  const before=JSON.stringify({units:g.units.map(u=>({...u})),resources:g.resources,population:g.population,morale:g.morale,next:g.nextId});
  z.tick();
  assert.equal(JSON.stringify({units:g.units.map(u=>({...u})),resources:g.resources,population:g.population,morale:g.morale,next:g.nextId}),before,'nommer ne touche ni unité ni stock');
  const figures=z.figures();assert.equal(figures.length,g.units.length);
  assert.deepEqual(figures.map(f=>f.id),g.units.map(u=>u.id).sort((a,b)=>a-b));
  for(const f of figures){
    assert.equal(f.name,Z.nameFor(17117,f.id,figures.filter(o=>o.id<f.id).map(o=>o.name)));assert.equal(f.trade,Z.tradeFor(17117,f.id,f.kind));
    assert.equal(f.since,g.wave);assert.equal(z.isFigure(f.id),true);assert.ok(!RESERVED.includes(f.name));
  }
  assert.equal(new Set(figures.map(f=>f.name)).size,figures.length);assert.equal(z.isFigure(1),false);
  assert.equal(notes.length,0,'les premiers habitants sont nommés sans annonce');
  z.tick();assert.deepEqual(z.figures(),figures,'stable d’un pas à l’autre');
  // Douze à la fois : la treizième recrue reste anonyme.
  while(g.units.length<R.figures+3)recruit(g,['worker','soldier','medic','engineer'][g.units.length%4]);
  g.economyTick(.25);
  assert.equal(z.figures().length,R.figures);assert.deepEqual(z.figures().map(f=>f.id),g.units.slice(0,R.figures).map(u=>u.id));
  assert.equal(new Set(z.figures().map(f=>f.name)).size,R.figures);
  const o=z.overview();assert.equal(o.rows.find(r=>r.label==='Figures nommées').value,'12 / 12');assert.equal(o.rows.find(r=>r.label==='Registre des pertes').value,'Aucun nom');
  assert.deepEqual(g.expansions.get('citizens218').actions(),[]);
});

test('habitants : une figure tombe — son nom entre au registre, une autre sort du rang',()=>{
  const g=campaign(),z=g.citizens218;
  while(g.units.length<R.figures+2)recruit(g);
  g.economyTick(.25);const notes=watch(g),victim=z.figures()[0],unit=g.units.find(u=>u.id===victim.id),lostBefore=g.stats.unitsLost;
  // Une blessure ne retire personne.
  g.damageUnit(unit,1);assert.equal(z.isFigure(victim.id),true);assert.deepEqual(z.losses(),[]);
  g.damageUnit(unit,unit.health);
  assert.equal(unit.dead,true);assert.equal(g.stats.unitsLost,lostBefore+1,'la perte du jeu reste comptée une fois');
  assert.equal(z.isFigure(victim.id),false);assert.deepEqual(z.losses(),[{name:victim.name,trade:victim.trade,wave:g.wave,fate:'perte'}]);assert.equal(z.lost(),1);
  assert.equal(notes.filter(t=>t==='Registre des pertes : '+victim.name+', '+victim.trade+'.').length,1);
  g.damageUnit(unit,50);assert.equal(z.lost(),1,'un mort ne meurt pas deux fois');
  g.economyTick(.25);
  const figures=z.figures(),risen=figures.at(-1);assert.equal(figures.length,R.figures);assert.equal(risen.id,g.units.filter(u=>!u.dead)[R.figures-1]?.id??risen.id);
  assert.notEqual(risen.name,victim.name,'le nom perdu n’est pas redonné');assert.ok(figures.every(f=>f.name!==victim.name));
  assert.equal(notes.filter(t=>t.startsWith(risen.name+', '+risen.trade+', sort du rang')).length,1);
  // Un anonyme qui meurt n'entre pas au registre.
  const anonymous=g.units.find(u=>!u.dead&&!z.isFigure(u.id));g.damageUnit(anonymous,anonymous.health);g.economyTick(.25);assert.equal(z.lost(),1);
  const o=z.overview();assert.equal(o.rows.find(r=>r.label==='Registre des pertes').value,'1 nom');assert.equal(o.rows.find(r=>r.label===victim.name).value,victim.trade+' · perte, vague '+g.wave);
});

test('habitants : un départ n’est pas une mort, et le registre le dit',()=>{
  const g=campaign(),z=g.citizens218;g.economyTick(.25);
  const notes=watch(g),gone=z.figures()[0],unit=g.units.find(u=>u.id===gone.id);
  // Retrait sans chemin de mort, comme le départ d'un ouvrier (eau, moral) : l'unité est marquée puis écartée par le jeu.
  unit.dead=true;unit.health=0;z.tick();
  assert.deepEqual(z.losses(),[{name:gone.name,trade:gone.trade,wave:g.wave,fate:'depart'}]);
  assert.equal(notes.filter(t=>t===gone.name+', '+gone.trade+', a quitté la cité. Son nom reste au registre.').length,1);
  assert.match(z.overview().rows.find(r=>r.label===gone.name).value,/départ, vague/);
  g.units=g.units.filter(u=>!u.dead);const other=z.figures()[0];g.units=g.units.filter(u=>u.id!==other.id);z.tick();
  assert.equal(z.losses().at(-1).fate,'depart');assert.equal(z.lost(),2);
  // Le registre accepte une perte qui n'est pas une figure (un compagnon, plus tard), jamais un nom déjà porté.
  assert.equal(z.record({name:'Prénom libre',trade:'éclaireuse'}),true);assert.equal(z.losses().at(-1).fate,'perte');assert.equal(z.lost(),3);
  assert.equal(z.record({name:gone.name,trade:'x'}),false);assert.equal(z.record({name:'',trade:'x'}),false);assert.equal(z.record(null),false);
  assert.deepEqual(Z.validate(saved(g)),saved(g));
});

test('habitants : le registre est borné, le total reste compté',()=>{
  const g=campaign(),z=g.citizens218;
  for(let i=0;i<R.registerMax+5;i++)assert.equal(z.record({name:'Nom '+i,trade:'garde'}),true);
  assert.equal(z.losses().length,R.registerMax);assert.equal(z.lost(),R.registerMax+5);assert.equal(z.losses()[0].name,'Nom 5');
  assert.deepEqual(Z.validate(saved(g)),saved(g));
});

test('habitants : sauvegarde et reprise gardent figures et registre ; ancienne campagne inactive',()=>{
  const g=campaign(),z=g.citizens218;g.economyTick(.25);
  g.damageUnit(g.units[0],g.units[0].health);g.economyTick(.25);
  const data=g.serialize(),mine=data.expansions127.modules.citizens218;
  assert.equal(mine.active,true);assert.equal(mine.figures.length,2);assert.equal(mine.losses.length,1);
  const copy=JSON.parse(JSON.stringify(data));
  assert.equal(g.restoreSave(copy),true);assert.deepEqual(saved(g),mine);g.economyTick(.25);assert.deepEqual(saved(g),mine,'la reprise ne déclare ni perte ni figure nouvelle');
  // Sauvegarde invalide : refusée avant toute modification.
  const broken=JSON.parse(JSON.stringify(data));broken.expansions127.modules.citizens218.lost=0;
  assert.throws(()=>g.restoreSave(broken),/Habitants 218/);assert.deepEqual(saved(g),mine);
  // Ancienne campagne : la clé manque, le module reste inactif et n'agit pas, mais il est écrit dans la sauvegarde suivante.
  const old=JSON.parse(JSON.stringify(data));delete old.expansions127.modules.citizens218;
  assert.equal(g.restoreSave(old),true);assert.equal(z.active(),false);assert.deepEqual(saved(g),none());
  const notes=watch(g),view=g.viewBounds(),count=g.depthEntries(view).length;
  g.economyTick(.25);g.elapsed+=30;z.tick();
  assert.deepEqual(saved(g),none());assert.equal(z.drawn(),0);assert.deepEqual(z.advance(g.elapsed),[]);assert.equal(walkersIn(g.depthEntries(view)).length,0);assert.equal(g.depthEntries(view).length,count);
  const unit=g.units[0];g.damageUnit(unit,unit.health);g.economyTick(.25);assert.deepEqual(saved(g),none());assert.equal(z.record({name:'Alix',trade:'garde'}),false);
  assert.equal(notes.filter(t=>/registre|sort du rang/i.test(t)).length,0);
  assert.match(z.overview().summary,/avant les habitants nommés/);
  // Une campagne neuve repart active et vide.
  g.startNew('standard','42');g.campaignIntro132?.skip?.();assert.deepEqual(saved(g),{...none(),active:true});
});

test('habitants : les silhouettes circulent, rentrent à l’alerte, et ne touchent à rien',()=>{
  const g=campaign(),z=g.citizens218,view=g.viewBounds();
  g.economyTick(.25);assert.equal(z.drawn(),g.population);
  const frozen=()=>JSON.stringify({...g.serialize(),timestamp:0});
  const before=frozen();
  let entries=g.depthEntries(view);
  assert.equal(z.walkers().length,g.population);const depot=g.core();assert.ok(z.walkers().every(w=>w.x===depot.x&&w.y===depot.bottom+9),'chacun sort de son logis');
  assert.equal(frozen(),before,'dessiner ne change pas la sauvegarde');
  // Sans avance de l'heure de jeu (pause), personne ne bouge.
  const still=JSON.stringify(z.walkers());g.depthEntries(view);g.depthEntries(view);assert.equal(JSON.stringify(z.walkers()),still);
  const seen=new Set();let moved=0;
  for(let t=0;t<240;t+=.25){g.elapsed+=.25;entries=g.depthEntries(view);z.walkers().forEach((w,i)=>{if(!w.hidden)seen.add(i);if(w.moving)moved++;});}
  assert.equal(seen.size,g.population,'chaque habitant est passé dans la rue');assert.ok(moved>0);
  for(const e of walkersIn(entries)){assert.equal(e.kind,2);assert.equal(typeof e.draw,'function');}
  for(let i=1;i<entries.length;i++)assert.ok(entries[i-1].depth<=entries[i].depth,'file de profondeur triée');
  // Pas de marche : jamais plus vite que l'allure de fuite.
  const a=z.walkers();g.elapsed+=.25;g.depthEntries(view);const b=z.walkers();
  for(let i=0;i<a.length;i++)assert.ok(Math.abs(a[i].x-b[i].x)+Math.abs(a[i].y-b[i].y)<=D.flee*.25+1e-9);
  // Alerte : tout le monde rentre et disparaît de la rue.
  g.phase='warning';run(g,40);
  assert.ok(z.walkers().every(w=>w.hidden),'rue vide pendant l’alerte');assert.equal(walkersIn(g.depthEntries(view)).length,0);
  g.phase='assault';run(g,5);assert.ok(z.walkers().every(w=>w.hidden));
  g.phase='calm';run(g,120);assert.ok(z.walkers().some(w=>!w.hidden),'la rue reprend après l’assaut');
  // Qualité légère : seize silhouettes au plus ; population nombreuse : quarante au plus.
  while(g.units.length<60)recruit(g);
  assert.equal(z.drawn(),D.max);run(g,1);assert.equal(z.walkers().length,D.max);
  g.settings.quality='low';assert.equal(z.drawn(),D.maxLow);run(g,1);assert.equal(z.walkers().length,D.maxLow);
  assert.match(z.overview().rows[0].value,/^16 silhouettes pour 61 habitants \(16 au plus\)/);
});

test('habitants : le peintre ne fait que dessiner, et le prénom se lit de près',()=>{
  const calls=[],ctx=new Proxy({},{get:(o,k)=>k in o?o[k]:(...args)=>{calls.push([k,...args]);},set:(o,k,v)=>{o[k]=v;return true;}});
  Z.paintWalker(ctx,{x:100,y:200,tint:2,skin:1},0);
  assert.equal(calls.filter(c=>c[0]==='save').length,1);assert.equal(calls.filter(c=>c[0]==='restore').length,1);assert.equal(calls.filter(c=>c[0]==='fill').length,4);
  assert.ok(calls.every(c=>['save','restore','beginPath','ellipse','arc','fill'].includes(c[0])),'aucune image, aucun texte');
  assert.doesNotThrow(()=>Z.paintWalker(ctx,{x:1,y:1,tint:99,skin:99},1));
  const g=campaign(),z=g.citizens218;g.economyTick(.25);
  const texts=[],pen=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='fillText'?(t,x,y)=>{texts.push([t,x,y]);}:k==='measureText'?()=>({width:10}):k==='createRadialGradient'||k==='createLinearGradient'?()=>({addColorStop(){}}):()=>{},set:(o,k,v)=>{o[k]=v;return true;}});
  const u=g.units[0],name=z.figures().find(f=>f.id===u.id).name;
  g.settings.quality='high';g.camera.zoom=1;g.drawUnit(pen,u);assert.deepEqual(texts.filter(t=>t[0]===name),[[name,u.x,u.y-44]]);
  texts.length=0;g.camera.zoom=D.labelZoom-.05;g.drawUnit(pen,u);assert.equal(texts.filter(t=>t[0]===name).length,0,'de loin, pas de prénom');
  g.camera.zoom=1;g.settings.quality='low';g.drawUnit(pen,u);assert.equal(texts.filter(t=>t[0]===name).length,0,'qualité légère, pas de prénom');
});

test('habitants : module enregistré, listé dans l’index des opérations et servi hors ligne',()=>{
  const kit=fs.readFileSync(path.join(root,'src/expansion-kit.js'),'utf8'),ui=fs.readFileSync(path.join(root,'src/expansion-ui.js'),'utf8');
  assert.ok(kit.indexOf("'citizens218'")>0&&kit.indexOf("'citizens218'")<kit.indexOf("'openworld217','balance217','breach217']"));
  assert.match(ui,/ORDER = \[[^\]]*'citizens218'/);assert.match(ui,/id:'defense',name:'D-17',ids:\[[^\]]*'citizens218'/);
  assert.ok(ui.includes("citizens218:'citizens218'")&&ui.includes("citizens218:'Habitants'"));
  assert.ok(fs.readFileSync(path.join(root,'sw.js'),'utf8').includes('"src/citizens218.js"'));
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),at=html.indexOf('<script src="src/citizens218.js"></script>');
  assert.ok(at>html.indexOf('src/expansion-kit.js')&&at<html.indexOf('src/expansion-ui.js')&&at>html.indexOf('src/game.js'),'après le registre des opérations, avant son index');
  const g=campaign(),entry=g.expansions.get('citizens218');
  assert.equal(entry.title,'Habitants');assert.equal(typeof g.citizens218.overview,'function');
  assert.ok(Object.hasOwn(g.serialize().expansions127.modules,'citizens218'));
});

test('habitants : le dossier d’équipe reprend le prénom de la figure ; les autres unités gardent leur nom historique',()=>{
  const source=require('node:fs').readFileSync(require('node:path').join(__dirname,'..','src/content-ui.js'),'utf8');
  assert.ok(source.includes("const figure=game.citizens218?.active?.()?game.citizens218.figures().find(f=>f.id===u.id):null;"));
  assert.ok(source.includes("(figure?figure.name:names[hash%names.length]+' '+String.fromCharCode(65+Math.floor(hash/names.length)%26)+'.')+' · '+C.SURVIVORS[u.kind].name"));
});

test('habitants : figure du jeu quand les planches sont là, silhouette de repli sinon', () => {
  const api = require('../src/citizens218.js'), had = globalThis.document, calls = [];
  const brush = () => new Proxy({}, { get: (t, k) => k in t ? t[k] : () => {}, set: (t, k, v) => { t[k] = v; return true; } });
  const g = { elapsed: 3, art: { drawActor: (c, e, kind) => { calls.push([e, kind]); return true; } } }, w = { x: 10, y: 20, facing: 1, moving: true, tint: 0 };
  const before = JSON.stringify(w);
  try {
    delete globalThis.document;
    assert.equal(api.paintFigure(brush(), g, w, 0, false), false, 'sans page');
    globalThis.document = { createElement: () => ({ getContext: brush }) };
    assert.equal(api.paintFigure(brush(), { ...g, art: { drawActor: () => false } }, w, 0, false), false, 'planche absente');
    assert.equal(api.paintFigure(brush(), g, w, 0, false), true);
  } finally { if (had === undefined) delete globalThis.document; else globalThis.document = had; }
  assert.equal(calls.length, 1); assert.equal(calls[0][1], 'worker'); assert.equal(calls[0][0].facing, 1); assert.equal(calls[0][0].visualMoving, true);
  assert.equal(JSON.stringify(w), before, 'dessin en lecture seule');
});
