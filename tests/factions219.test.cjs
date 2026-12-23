'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),F=require('../src/factions217.js'),A=require('../src/factions219.js'),W=require('../src/frontier-world.js'),M=require('../src/remarkable217.js'),N=require('../src/narrative.js');
const {offer}=require('../src/faction-colonne219.js');for(const id of ['fonderie','bateliers','preau'])require('../src/faction-'+id+'219.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.Factions219Rules,TRADE=['colonne','fonderie','bateliers','preau'],SIX=['rouleurs','relais',...TRADE],root=path.join(__dirname,'..');
const copy=v=>JSON.parse(JSON.stringify(v)),bag=o=>({...C.makeBag(),...o});
const modules=g=>g.serialize().expansions127.modules,saved=g=>modules(g).factions219;
const tick=g=>g.economyTick(.001);
function boot(){const x=bootDocument134();x.g.startNew('standard','17117');x.g.campaignIntro132?.skip?.();x.g.phase='calm';return x;}
const campaign=()=>{const {g}=boot();tick(g);return g;};
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
const count=(notes,part)=>notes.filter(t=>t.includes(part)).length;
const rich=g=>{g.storage=5000;for(const k of C.RESOURCE_KEYS)g.resources[k]=500;};
const at=(g,wave)=>{g.wave=wave;g.phase='calm';tick(g);};
// Reprise d'une sauvegarde éditée : seul moyen d'écrire l'état.
function edit(g,fn){const d=copy(g.serialize());fn(d.expansions127.modules,d);assert.equal(g.restoreSave(d),true);g.phase='calm';}
const meet=(g,id,patch={})=>edit(g,(m,d)=>{Object.assign(m.factions219.factions[id],{met:true},patch);});
const delta=(g,before)=>Object.fromEntries(C.RESOURCE_KEYS.map(k=>[k,Math.round((g.resources[k]-before[k])*10)/10]).filter(e=>e[1]));

test('voisins : règles gelées, bornées, textes provisoires',()=>{
  const frozen=o=>{assert.ok(Object.isFrozen(o));for(const v of Object.values(o))if(v&&typeof v==='object')frozen(v);};frozen(R);frozen(A.TEXTS);
  assert.equal(A.TEXTS.provisoire,true);assert.equal(R.pool.length,10);assert.equal(new Set(R.pool).size,10);assert.deepEqual(A.defined(),SIX);
  assert.ok(R.place.min<R.place.open&&R.place.open<=C.WorldOpen217Rules.nearMaxRadius,'voisinage admis par le monde sans bord');
  assert.ok(R.place.min<R.place.near&&R.place.near<R.place.max&&R.colonne.heldStay<R.colonne.everyWaves&&R.preau.floor>R.preau.take);
  for(const good of R.colonne.goods)for(const rate of R.colonne.rates)assert.ok(good.price*rate>C.bagTotal(bag(good.get)),'la Colonne vend cher');
  assert.throws(()=>A.define({id:'colonne',name:'x'}),/dupliquée/);assert.throws(()=>A.define({id:'inconnue',name:'x'}));assert.throws(()=>A.define({id:'garde',name:'La Garde'}));
});

test('voisins : tirage pur de la graine, quatre à six, Relais toujours, voisinages différents',()=>{
  const random=Math.random;Math.random=()=>{throw Error('tirage interdit');};
  try{
    const sizes=new Set(),lists=new Set(),seen=new Map();
    for(let seed=0;seed<600;seed++){const d=A.draw(seed);assert.deepEqual(A.draw(seed),d);assert.ok(d.length>=4&&d.length<=6&&d.includes('relais')&&new Set(d).size===d.length);sizes.add(d.length);lists.add(d.join());for(const id of d)seen.set(id,(seen.get(id)||0)+1);}
    assert.deepEqual([...sizes].sort(),[4,5,6]);assert.ok(lists.size>10);for(const id of SIX)assert.ok(seen.get(id)>360,id);
  }finally{Math.random=random;}
  for(const seed of [17117,4242])assert.deepEqual(A.draw(seed),SIX,'graines des tests de factions217');
});

test('voisins : le tirage à la première image ne déclenche aucune sauvegarde et se retrouve à la reprise',()=>{
  const {g}=boot(),before=g.serialize();assert.equal(before.expansions127.modules.factions219.drawn,null);
  let saves=0;const save=g.save.bind(g);g.save=(...args)=>{saves++;return save(...args);};
  for(let i=0;i<5;i++)tick(g);
  assert.equal(saves,0);const drawn=saved(g).drawn;assert.deepEqual(drawn,SIX);
  assert.equal(g.restoreSave(before),true);g.phase='calm';tick(g);assert.deepEqual(saved(g).drawn,drawn);
});

test('voisins : état validé strictement, absent = inactif',()=>{
  assert.deepEqual(A.validate(undefined),A.initial());assert.deepEqual(A.validate(A.fresh()),A.fresh());
  const g=campaign(),good=saved(g);assert.deepEqual(A.validate(good),good);assert.notEqual(A.validate(good).factions.colonne,good.factions.colonne);
  const bad=fn=>{const s=copy(good);fn(s);assert.throws(()=>A.validate(s),/Factions 219/,String(fn));};
  for(const raw of [null,[],{},'219'])assert.throws(()=>A.validate(raw),/Factions 219/);
  for(const fn of [s=>s.version=2,s=>s.active=false,s=>s.x=1,s=>s.drawn=null,s=>s.drawn=['relais'],s=>s.drawn[0]='relais',s=>s.drawn[0]='garde',s=>s.drawn.pop(),s=>delete s.factions.preau,
    s=>s.factions.colonne.rep=1,s=>s.factions.colonne.met=true,s=>Object.assign(s.factions.colonne,{met:true,stop:4}),s=>Object.assign(s.factions.fonderie,{met:true,rep:3}),s=>Object.assign(s.factions.fonderie,{met:true,rep:-2}),
    s=>Object.assign(s.factions.fonderie,{met:true,due:2,ammo:999}),s=>Object.assign(s.factions.fonderie,{met:true,due:2}),s=>Object.assign(s.factions.bateliers,{met:true,due:1,food:900}),s=>Object.assign(s.factions.bateliers,{met:1}),
    s=>Object.assign(s.factions.preau,{met:true,home:true}),s=>Object.assign(s.factions.preau,{met:true,asked:true}),s=>Object.assign(s.factions.preau,{met:true,entente:3}),s=>Object.assign(s.factions.preau,{met:true,kept:1.5})])bad(fn);
});

test('voisins : lieux déjà générés, compatibles, déterministes, sans écriture',()=>{
  const OPT={detailVersion:1,ecologyVersion:1,hydrologyVersion:1};
  for(const seed of [17117,42]){
    const w=W.create(seed,8,OPT),before=JSON.stringify(w.pois),keys=Object.keys(w).join(),l=A.places(w);
    assert.equal(JSON.stringify(w.pois),before);assert.equal(Object.keys(w).join(),keys);assert.equal(A.places(w),l);assert.deepEqual(A.places(W.create(seed,8,OPT)),l);
    const other=new Set([...M.select(w).map(e=>e.id),...Object.values(F.lairs(w)).map(e=>e.id)]);
    assert.deepEqual(Object.keys(l),TRADE,'chaque faction a un lieu sur '+seed);assert.equal(new Set(Object.values(l).map(p=>p.id)).size,4);
    for(const id of TRADE){const p=w.pois.find(q=>q.id===l[id].id),d=Math.hypot(p.x-w.home.x,p.y-w.home.y);
      assert.ok(d>=R.place.min&&d<=R.place.max);assert.notEqual(p.occupation,'infected');assert.equal(w.threatCount(p),0);assert.equal(other.has(p.id),false);assert.deepEqual([l[id].x,l[id].y],[p.x,p.y]);}
    assert.match(l.preau.title,/^(école|collège)/i);assert.doesNotMatch(l.preau.title,/d.art|danse|cuisine|réutilisée/);assert.match(l.fonderie.title,/usine|fonderie|métallurgie/i);
  }
  assert.deepEqual(A.places(null),{});
});

test('voisins : campagne neuve active, liste sauvegardée au premier pas et jamais montrée',()=>{
  const {g}=boot(),notes=watch(g);assert.equal(g.factions219.active(),true);tick(g);
  assert.deepEqual(saved(g).drawn,SIX);assert.deepEqual(g.factions219.met(),[]);assert.deepEqual(g.factions219.actions(),[]);assert.deepEqual(g.factions219.marks(),[]);
  assert.deepEqual(g.factions219.overview().rows,[{label:'Autres vivants',value:'Personne n’a encore été rencontré.'}]);
  assert.doesNotMatch(JSON.stringify(g.factions219.overview()),/Colonne|Fonderie|Batelier|Préau/);
  g.updateUI();assert.equal(g.factions219.render(),false);assert.equal(notes.length,0);assert.equal(g.factions219.fate(),'free');
  const state=saved(g);edit(g,()=>{});assert.deepEqual(saved(g),state);
});

test('voisins : une faction non tirée n’agit pas, et la fiche ne dit pas qu’elle manque',()=>{
  const g=campaign(),notes=watch(g);edit(g,m=>{m.factions219.drawn=['relais','colonne','fonderie','bateliers'];delete m.factions219.factions.preau;});
  assert.equal(g.factions219.present('rouleurs'),false);assert.equal(g.factions219.present('relais'),true);
  assert.equal(g.factions217.lair('rouleurs'),null);assert.ok(g.factions217.lair('relais'));assert.equal(g.factions219.place('preau'),null);
  assert.match(g.factions217.overview().rows.find(r=>r.label==='Repaire des Rouleurs').value,/^Inconnu/);
  edit(g,(m,d)=>{const c=g.core();d.expeditions.vehicle={id:d.nextId++,x:c.x+140,y:c.y+140,health:300,fuel:10,angle:0,driving:false,cargo:bag({scrap:60})};d.expeditions.stats.built=1;});
  const v=g.expeditions.car(),core=g.core(),z=g.factions217.approach();
  for(let i=0;i<4;i++){v.y=core.y;v.x=core.x+z.away+50;tick(g);v.x=core.x+z.near-10;tick(g);}
  assert.equal(v.cargo.scrap,60);assert.equal(g.factions217.returns(),0);assert.equal(count(notes,'motards'),0);
});

test('voisins : La Colonne passe à vagues fixes, vend contre le surplus, repart',()=>{
  const seen=new Set();for(let i=0;i<4;i++){const o=offer(17117,i,bag({wood:90,fuel:10}),R.colonne);seen.add(JSON.stringify(o.get));assert.deepEqual(Object.keys(o.cost),['wood']);}assert.equal(seen.size,4,'une marchandise différente à chaque passage');
  assert.ok(!('fuel'in offer(17117,[0,1,2,3].find(i=>'fuel'in offer(17117,i,bag({wood:1}),R.colonne).get),bag({fuel:900,wood:50}),R.colonne).cost),'jamais payée avec ce qu’elle vend');
  const g=campaign(),notes=watch(g);rich(g);at(g,2);assert.deepEqual(g.factions219.met(),[]);
  at(g,3);assert.deepEqual(g.factions219.met(),['colonne']);assert.equal(count(notes,'La Colonne fait étape'),1);assert.match(notes.at(-1),/« .+ », cap [NSEO]+ à \d/);
  assert.deepEqual(g.factions219.marks().map(m=>m.id),['colonne']);assert.equal(g.factions219.standing('colonne'),'Repérée');
  g.resources.wood=600;let before={...g.resources};const o=offer(g.world.seed,0,g.resources,R.colonne);
  assert.equal(g.factions219.act('colonne-trade').ok,true);assert.deepEqual(delta(g,before),{...o.get,wood:-o.cost.wood});
  assert.equal(g.factions219.act('colonne-trade').ok,true);before={...g.resources};
  assert.match(g.factions219.act('colonne-trade').reason,/plus rien à vendre/);assert.deepEqual(delta(g,before),{});
  const mid=saved(g);edit(g,()=>{});assert.deepEqual(saved(g),mid);
  at(g,4);assert.equal(count(notes,'repris la route'),1);assert.deepEqual(g.factions219.actions(),[]);assert.deepEqual(g.factions219.marks(),[]);assert.equal(g.factions219.reputation('colonne'),1);
  for(let i=0;i<5;i++)tick(g);assert.equal(g.factions219.reputation('colonne'),1);assert.match(g.factions219.overview().rows[1].value,/vague 7/);
  rich(g);at(g,7);g.factions219.act('colonne-trade');at(g,8);assert.equal(g.factions219.standing('colonne'),'Entente');
  rich(g);at(g,11);for(let i=0;i<3;i++)assert.equal(g.factions219.act('colonne-trade').ok,true);assert.equal(g.factions219.act('colonne-trade').ok,false);
  at(g,12);at(g,15);at(g,16);assert.equal(g.factions219.reputation('colonne'),1,'un passage sans troc refroidit');
});

test('voisins : un avant-poste tient l’étape et le quai',()=>{
  const g=campaign(),notes=watch(g);rich(g);const posts=id=>{g.outposts217={...g.outposts217,posts:()=>[{id:g.factions219.place(id).id}]};};
  posts('colonne');at(g,3);at(g,4);assert.equal(count(notes,'L’avant-poste tient l’étape'),1);tick(g);assert.equal(count(notes,'L’avant-poste tient l’étape'),1);assert.equal(g.factions219.actions().length,1);
  at(g,5);assert.equal(count(notes,'repris la route'),1);
  meet(g,'bateliers');posts('bateliers');rich(g);assert.equal(g.factions219.act('bateliers-freight').ok,true);assert.equal(saved(g).factions.bateliers.due,g.wave+R.bateliers.heldWaves);
});

test('voisins : La Fonderie, ravitaillement, commande, oubli',()=>{
  const g=campaign(),r=R.fonderie,notes=watch(g);meet(g,'fonderie');at(g,6);rich(g);
  assert.deepEqual(g.factions219.actions().map(a=>a.id),['fonderie-feed']);let before={...g.resources};
  assert.equal(g.factions219.act('fonderie-feed').ok,true);assert.deepEqual(delta(g,before),{food:-12});assert.match(g.factions219.act('fonderie-feed').reason,/par vague/);
  before={...g.resources};assert.equal(g.factions219.act('fonderie-order').ok,true);assert.deepEqual(delta(g,before),{scrap:-20});assert.match(g.factions219.act('fonderie-order').reason,/en cours/);
  g.phase='assault';g.wave=7;tick(g);assert.equal(g.resources.ammo,before.ammo,'rien pendant l’assaut');
  g.phase='calm';g.resources.ammo=g.storage;tick(g);assert.equal(g.resources.ammo,g.storage);assert.match(g.factions219.overview().rows.find(x=>x.label==='Affaires · La Fonderie').value,/dès que le dépôt a la place/);
  g.resources.ammo=100;tick(g);assert.equal(g.resources.ammo,114);tick(g);assert.equal(g.resources.ammo,114);assert.equal(count(notes,'a livré la commande'),1);
  assert.equal(g.factions219.act('fonderie-feed').ok,true);assert.equal(g.factions219.standing('fonderie'),'Entente');g.factions219.act('fonderie-order');at(g,8);assert.equal(g.resources.ammo,114+18);
  at(g,9);assert.equal(count(notes,'n’a rien reçu à manger'),0);at(g,10);assert.equal(count(notes,'n’a rien reçu à manger'),1);assert.deepEqual(g.factions219.actions().map(a=>a.id),['fonderie-feed'],'atelier fermé');
  for(let w=11;w<30;w++)at(g,w);assert.equal(g.factions219.standing('fonderie'),'Tension');assert.equal(count(notes,'n’a rien reçu à manger'),1);assert.equal(g.factions219.reputation('fonderie'),r.rep[0]);
  rich(g);g.factions219.act('fonderie-feed');assert.equal(g.factions219.standing('fonderie'),'Repérée');
});

test('voisins : Les Bateliers, fret, poisson en Entente, rivière prise',()=>{
  const g=campaign(),notes=watch(g);meet(g,'bateliers');at(g,5);rich(g);let before={...g.resources};
  assert.equal(g.factions219.act('bateliers-freight').ok,true);assert.deepEqual(delta(g,before),{food:-10,fuel:-8});assert.match(g.factions219.act('bateliers-freight').reason,/en route/);
  before={...g.resources};at(g,6);assert.equal(delta(g,before).stone,undefined);at(g,7);assert.deepEqual([delta(g,before).stone,delta(g,before).wood],[36,28]);assert.equal(count(notes,'Une barge a déchargé'),1);
  g.factions219.act('bateliers-freight');at(g,9);assert.equal(g.factions219.standing('bateliers'),'Entente');g.factions219.act('bateliers-freight');assert.equal(saved(g).factions.bateliers.food,8);
  g.wave=19;assert.equal(g.seasons219.riverFrozen(),true);at(g,19);const stock={...g.resources};
  assert.match(g.factions219.act('bateliers-freight').reason,/rivière est prise/);assert.deepEqual(delta(g,stock),{});at(g,25);assert.equal(g.factions219.act('bateliers-freight').ok,true);
  g.seasons219=undefined;at(g,27);assert.equal(g.factions219.act('bateliers-freight').ok,true,'sans saisons, la rivière reste ouverte');
});

test('voisins : Les Enfants du Préau, prélèvement borné, dons, confiance perdue',()=>{
  const g=campaign(),r=R.preau,notes=watch(g);meet(g,'preau',{kept:4,visit:4});at(g,6);rich(g);let food=g.resources.food;
  at(g,7);assert.ok(Math.abs(food-g.resources.food-r.take)<.1);assert.equal(count(notes,'il manque 4 nourriture'),1);tick(g);assert.ok(Math.abs(food-g.resources.food-r.take)<.1);
  g.resources.food=r.floor+r.take-1;food=g.resources.food;at(g,10);assert.ok(food-g.resources.food<.1,'dépôt pauvre épargné');
  rich(g);assert.equal(g.factions219.act('preau-gift').ok,true);assert.match(g.factions219.act('preau-gift').reason,/par vague/);food=g.resources.food;at(g,13);assert.ok(food-g.resources.food<.1);assert.equal(count(notes,'revenu vide'),1);
  assert.equal(g.factions219.reputation('preau'),1);at(g,15);assert.equal(g.factions219.reputation('preau'),0);assert.equal(count(notes,'Plus personne ne répond'),1);
});

test('voisins : le Préau demande à entrer, occupe des lits, mange, compte au Registre',()=>{
  const g=campaign(),r=R.preau,notes=watch(g);meet(g,'preau',{kept:4,visit:4});at(g,5);rich(g);g.factions219.act('preau-gift');at(g,6);g.factions219.act('preau-gift');tick(g);
  assert.equal(g.factions219.standing('preau'),'Entente');assert.match(g.factions219.act('preau-welcome').reason,/indisponible/);at(g,9);assert.equal(count(notes,'Est-ce qu’il y a de la place'),0);at(g,10);assert.equal(count(notes,'Est-ce qu’il y a de la place'),1);
  g.housing=g.population+r.beds-1;assert.match(g.factions219.act('preau-welcome').reason,/4 places libres/);
  g.housing=g.population+r.beds;const laws=g.cityLaws219;g.cityLaws219={...laws,closed:()=>true};assert.equal(g.factions219.act('preau-welcome').reason,laws.CLOSED);g.cityLaws219=laws;
  g.refreshMetrics(true);const housing=g.housing,units=g.units.length,food=g.resources.food;g.housing=g.population+r.beds;
  assert.equal(g.factions219.act('preau-welcome').ok,true);assert.equal(g.resources.food,food-16);assert.equal(g.units.length,units,'jamais des unités');
  assert.equal(g.housing,Math.max(1,housing-r.beds));g.refreshMetrics();assert.equal(g.housing,Math.max(1,housing-r.beds),'une seule fois');
  assert.equal(g.factions219.fate(),'sheltered');assert.deepEqual(g.factions219.marks(),[]);assert.deepEqual(g.factions219.actions(),[]);assert.equal(g.factions219.standing('preau'),'À D-17');
  g.storage=5000;g.resources.food=100;g.morale=50;at(g,11);assert.ok(Math.abs(g.morale-54)<.1);assert.ok(Math.abs(g.resources.food-95)<.1);tick(g);assert.ok(Math.abs(g.morale-54)<.1);
  g.resources.food=2;at(g,12);assert.ok(Math.abs(g.morale-50)<.1);assert.equal(count(notes,'Ils n’ont rien demandé'),1);
  const state=saved(g);edit(g,()=>{});assert.deepEqual(saved(g),state);
  g.updateNarrative();assert.ok(g.narrative.chapters.includes('othersSheltered'));
  const chapter=N.CHAPTERS.find(c=>c.id==='othersSheltered');assert.equal(Object.hasOwn(chapter,'provisoire'),false);assert.doesNotMatch(chapter.text,/arme|garde|fusil/);
  assert.equal(N.chaptersFor({...N.create(),chapters:['departure','othersSheltered']},{faction:'rallied'}).length,0,'une seule version du chapitre VI');
});

test('voisins : rien ne se décide loin du dépôt',()=>{
  const g=campaign();at(g,3);rich(g);const before={...g.resources},x=g.player.x;g.player.x+=900;assert.equal(g.factions219.act('colonne-trade').reason,F.DEPOT);assert.deepEqual(delta(g,before),{});
  g.player.x=x;g.resources.wood=g.resources.stone=0;for(const k of C.RESOURCE_KEYS)g.resources[k]=1;assert.match(g.factions219.act('colonne-trade').reason,/insuffisant/);
});

test('voisins : repérage en sortie à 600 m, une seule fois',()=>{
  const g=campaign(),notes=watch(g),p=g.factions219.place('preau'),f=g.frontier,pose={active:true,z:0,x:p.x+R.place.spot+5,y:p.y};
  g.frontier={...f,active:()=>pose.active,position:()=>({...f.position(),...pose})};
  g.factions219.sight();assert.equal(count(notes,'marelle'),0);pose.x=p.x+R.place.spot-5;pose.z=-1;g.factions219.sight();assert.equal(count(notes,'marelle'),0,'pas depuis une cave');
  pose.z=0;g.factions219.sight();g.factions219.sight();assert.equal(count(notes,'Une marelle à la craie'),1);assert.deepEqual(saved(g).factions.preau,{met:true,rep:0,kept:g.wave,visit:g.wave,gift:false,entente:0,asked:false,home:false,meal:0});
});

test('voisins : ancienne campagne inactive, puis activation volontaire au dépôt',()=>{
  const g=campaign(),notes=watch(g);edit(g,m=>{delete m.factions219;delete m.factions217;});
  assert.deepEqual(saved(g),A.initial());for(let w=3;w<8;w++)at(g,w);assert.deepEqual(saved(g),A.initial());assert.equal(notes.length,0);
  assert.deepEqual(g.factions219.actions().map(a=>a.id),['activate']);const x=g.player.x;g.player.x+=900;assert.equal(g.factions219.activate().ok,false);g.player.x=x;
  const stock={...g.resources},world=JSON.stringify(g.frontier.world().pois.slice(0,50));g.wave=20;
  assert.equal(g.factions219.act('activate').ok,true);assert.deepEqual(delta(g,stock),{});assert.equal(JSON.stringify(g.frontier.world().pois.slice(0,50)),world);
  assert.equal(g.factions217.active(),true);assert.deepEqual(saved(g).drawn,SIX);assert.equal(g.factions219.activate().ok,false);
  // Les Relais reprennent à la prochaine échéance, sans rattraper les vagues passées.
  tick(g);assert.equal(g.factions217.request(),null);at(g,23);assert.ok(g.factions217.request());
  const state=saved(g);edit(g,()=>{});assert.deepEqual(saved(g),state);
});

test('voisins : une campagne 217 garde Rouleurs et Relais avec leurs relations',()=>{
  const g=campaign();edit(g,m=>{delete m.factions219;Object.assign(m.factions217,{spotted:true,returns:2,rep:{rouleurs:-1,relais:2}});m.factions217.affairs.rouleurs={code:'spotted',amount:0,wave:1};});
  assert.equal(g.factions219.present('rouleurs'),true,'sans tirage, factions217 agit comme avant');assert.ok(g.factions217.lair('rouleurs'));
  const before=modules(g).factions217;g.world.seed=5;const list=A.draw(5);assert.ok(!list.includes('rouleurs'),'graine qui ne tire pas les Rouleurs');
  assert.equal(g.factions219.activate().ok,true);assert.deepEqual(modules(g).factions217,before);const d=saved(g).drawn;assert.ok(d.includes('rouleurs')&&d.includes('relais')&&d.length<=6);assert.deepEqual(d.filter(id=>TRADE.includes(id)),list.filter(id=>TRADE.includes(id)));
});

test('voisins : carte, repères, fiche en lecture seule, module référencé',()=>{
  const {g,doc}=boot();tick(g);at(g,3);meet(g,'fonderie');meet(g,'preau');
  const state=JSON.stringify(saved(g)),stock=JSON.stringify(g.resources);g.updateUI();g.factions219.overview();g.factions219.actions();
  assert.equal(doc.getElementById('factions219Card').hidden,false);assert.equal(doc.getElementById('factions219-colonne').textContent,'La Colonne · Repérée');
  assert.equal(doc.getElementById('factions219-bateliers').parentNode.hidden,true);
  const calls=[],c=new Proxy({},{get:(o,k)=>k in o?o[k]:k==='measureText'?t=>({width:t.length*7}):(...a)=>{calls.push([k,...a]);},set:(o,k,v)=>{o[k]=v;return true;}});
  g.factions217.drawAtlas(c,{width:800,height:600,screen:()=>({x:300,y:300})});const text=calls.filter(a=>a[0]==='fillText').map(a=>a[1]);
  for(const tag of ['ÉTAPE DE LA COLONNE','FONDERIE','ÉCOLE'])assert.ok(text.some(t=>t.startsWith(tag)),tag);
  assert.equal(JSON.stringify(saved(g)),state);assert.equal(JSON.stringify(g.resources),stock);
  const files=['factions219',...TRADE.map(id=>'faction-'+id+'219')],html=fs.readFileSync(path.join(root,'index.html'),'utf8'),sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');let last=html.indexOf('src/factions217.js');
  for(const f of files){const i=html.indexOf('src/'+f+'.js');assert.ok(i>last,f);last=i;assert.ok(sw.includes('src/'+f+'.js'));
    const source=fs.readFileSync(path.join(root,'src',f+'.js'),'utf8');for(const word of ['Math.random','.random.','Date.now','setTimeout','setInterval','nextId','createProtectedSurvivor','.health','zombies','damage'])assert.equal(source.includes(word),false,f+' '+word);}
});

test('voisins : monde sans bord, lieux cherchés autour de D-17',()=>{
  const {g}=bootDocument134();g.startNew('standard','17117','classic','balanced',true,undefined,true);g.campaignIntro132?.skip?.();g.phase='calm';tick(g);
  const w=g.frontier.world();assert.equal(w.generation,12);const l=A.places(w);assert.ok(l.fonderie,'un atelier à portée');
  for(const p of Object.values(l)){const s=w.site(p.id);assert.ok(s);assert.ok(Math.hypot(s.x-w.home.x,s.y-w.home.y)<=C.WorldOpen217Rules.nearMaxRadius);}
  at(g,3);assert.deepEqual(g.factions219.met(),['colonne']);const state=saved(g);edit(g,()=>{});assert.deepEqual(saved(g),state);
});
