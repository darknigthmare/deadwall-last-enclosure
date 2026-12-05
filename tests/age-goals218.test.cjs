'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),Reveal=require('../src/age-reveal.js'),Goals=require('../src/age-goals218.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const root=path.join(__dirname,'..'),R=C.AgeGoals218Rules;
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const start=()=>{const booted=bootDocument134(),g=booted.g,doc=booted.doc;Reveal.install(g,doc);g.startNew('standard','17117');g.campaignIntro132?.skip?.();g.updateUI();return{g,doc};};
const state=g=>g.serialize().expansions127.modules.ageGoals218;
const frozen=g=>JSON.stringify({...g.serialize(),timestamp:0});
const lines=doc=>[...(doc.getElementById('ageGoals218')?.children||[])].filter(node=>node.dataset?.ageGoal).map(node=>node.dataset.ageGoal);

test('objectifs d’âge : règles gelées, table bornée, âges repris de la révélation',()=>{
  assert.ok(Object.isFrozen(R));assert.deepEqual({...R},{version:1,perAge:3,shown:3,keepAges:1});
  const goals=Goals.goals(),entries=Reveal.rules(C).entries;
  assert.ok(Object.isFrozen(goals)&&goals.every(Object.isFrozen));assert.equal(new Set(Goals.KEYS).size,Goals.KEYS.length);
  assert.equal(goals[0].key,'worker');assert.equal(goals[0].age,0,'le premier objectif vaut dès le Refuge');assert.deepEqual([...goals[0].by.recruit],['worker']);
  const perAge=new Map();
  for(const goal of goals){
    assert.ok(Number.isInteger(goal.age)&&goal.age>=0&&goal.age<C.CITY_TIERS.length,goal.key);
    assert.ok(goal.text.length>12&&goal.text.length<=110&&/[.!]$/.test(goal.text),goal.key+' : phrase courte');
    assert.equal(Object.keys(goal.by).length,1,goal.key);
    perAge.set(goal.age,(perAge.get(goal.age)||0)+1);
    if(goal.reveal){const entry=entries.find(e=>e.key===goal.reveal);assert.ok(entry,goal.key);assert.equal(goal.age,entry.age,goal.key+' : jamais avant l’ouverture de son menu');}
    for(const kind of goal.by.recruit||[])assert.ok(C.SURVIVORS[kind],kind);
  }
  for(const [age,count]of perAge)assert.ok(count<=R.perAge,'âge '+age+' : au plus '+R.perAge+' objectifs');
  assert.equal(goals.find(goal=>goal.key==='soldiers').age,C.SURVIVORS.soldier.tier);
  assert.equal(goals.find(goal=>goal.key==='laws').age,C.CityLaws217Rules.startAge);
});

test('objectifs d’âge : la liste proposée suit l’âge, s’efface un âge plus tard et ne dépasse pas la limite',()=>{
  assert.deepEqual(Goals.pending([],0).map(goal=>goal.key),['worker']);
  assert.deepEqual(Goals.pending([],1).map(goal=>goal.key),['worker','soldiers','rally']);
  assert.deepEqual(Goals.pending(['worker'],1).map(goal=>goal.key),['soldiers','rally']);
  assert.equal(Goals.pending([],2).some(goal=>goal.key==='worker'),false,'un objectif vieux de deux âges n’est plus proposé');
  assert.equal(Goals.pending([],2,R.shown).length,R.shown);
  assert.deepEqual(Goals.pending([],2,R.shown).map(goal=>goal.age),[1,1,2],'les plus anciens d’abord');
  assert.deepEqual(Goals.pending(Goals.KEYS,C.CITY_TIERS.length-1),[]);
  for(let age=0;age<C.CITY_TIERS.length;age++)for(const goal of Goals.pending([],age))assert.ok(goal.age<=age&&age-goal.age<=R.keepAges);
});

test('objectifs d’âge : forme de sauvegarde stricte, ancienne campagne inactive',()=>{
  assert.deepEqual(Goals.validate(undefined),{version:1,active:false,done:[]});assert.deepEqual(Goals.fresh(),{version:1,active:true,done:[]});
  assert.deepEqual(Goals.validate({version:1,active:true,done:['worker','rally']}),{version:1,active:true,done:['worker','rally']});
  for(const bad of [null,[],{},{version:2,active:true,done:[]},{version:1,active:'oui',done:[]},{version:1,active:true,done:'worker'},{version:1,active:true,done:['inconnu']},
    {version:1,active:true,done:['worker','worker']},{version:1,active:true,done:['rally','worker']},{version:1,active:false,done:['worker']},{version:1,active:true,done:[],extra:1},{version:1,active:true}])
    assert.throws(()=>Goals.validate(bad),/Objectifs d’âge invalides/,JSON.stringify(bad));
});

test('objectifs d’âge : une cité neuve demande de recruter un ouvrier, et seul le recrutement réussi le tient',()=>{
  const {g,doc}=start();
  assert.equal(g.ageGoals218.active(),true);assert.deepEqual(state(g),{version:1,active:true,done:[]});
  assert.deepEqual(g.ageGoals218.pending(),['worker']);assert.deepEqual(lines(doc),['worker']);
  const box=doc.getElementById('ageGoals218');assert.equal(box.hidden,false);assert.equal(box.parentNode,doc.getElementById('objectiveCounter').parentNode,'sous l’objectif actuel');
  assert.equal(box.children[0].textContent,'NOUVEAU À CET ÂGE');assert.match(box.children[1].textContent,/^▸ Recrutez un ouvrier/);assert.equal(box.children.length,2);
  // Un recrutement refusé ne tient rien.
  const stock={...g.resources};for(const key of Object.keys(g.resources))g.resources[key]=0;
  assert.equal(g.recruit('worker'),false);assert.deepEqual(g.ageGoals218.done(),[]);
  Object.assign(g.resources,stock);g.housing=Math.max(g.housing,g.population+2);
  const before={...g.resources},units=g.units.length;
  assert.equal(g.recruit('worker'),true,'le recrutement garde son résultat');assert.equal(g.units.length,units+1);
  for(const key of Object.keys(before))assert.equal(g.resources[key],before[key]-(C.SURVIVORS.worker.cost[key]||0),key+' : seul le prix du recrutement est payé');
  assert.deepEqual(g.ageGoals218.done(),['worker']);g.updateUI();
  assert.deepEqual(lines(doc),[]);assert.equal(doc.getElementById('ageGoals218').hidden,true);
  assert.deepEqual(state(g),{version:1,active:true,done:['worker']});
});

test('objectifs d’âge : chaque âge propose les siens ; un geste fait trop tôt ne coche rien d’avance',()=>{
  const {g,doc}=start(),tier=g.tier;
  assert.equal(g.ageGoals218.opened('view','operations'),undefined);assert.deepEqual(g.ageGoals218.done(),[],'âge non atteint : rien');
  g.tier=C.CITY_TIERS[1];g.updateUI();assert.deepEqual(g.ageGoals218.pending(),['worker','soldiers','rally']);assert.deepEqual(lines(doc),['worker','soldiers','rally']);
  g.tier=C.CITY_TIERS[2];g.updateUI();assert.deepEqual(g.ageGoals218.pending(),['soldiers','rally','specialists'],'limité à '+R.shown);
  // Ouverture réelle d'un dossier de terrain : le clic sur l'onglet existant tient l'objectif.
  const nav=doc.getElementById('commandPanel-field').querySelector('.field-nav'),tab=[...nav.children].find(node=>node.dataset.fieldView==='operations');
  g.showCommand(true,'field');tab.click();assert.ok(g.ageGoals218.done().includes('sorties'));
  // Ouverture réelle d'une fiche : la fiche affichée dans la liste des opérations.
  assert.equal(g.expansionUI.open('corpseChain217'),true);g.updateUI();assert.ok(g.ageGoals218.done().includes('corpses'));
  assert.equal(g.expansionUI.select('cityLaws217'),true);g.updateUI();assert.equal(g.ageGoals218.done().includes('laws'),false,'la loi attend son âge');
  g.tier=C.CITY_TIERS[C.CityLaws217Rules.startAge];g.updateUI();assert.ok(g.ageGoals218.done().includes('laws'));
  assert.deepEqual(g.ageGoals218.done(),Goals.KEYS.filter(key=>['sorties','corpses','laws'].includes(key)),'toujours dans l’ordre de la table');
  g.tier=tier;g.updateUI();
});

test('objectifs d’âge : sauvegarde et reprise gardent les objectifs tenus ; une ancienne campagne reste sans objectifs',()=>{
  const {g,doc}=start();g.housing=Math.max(g.housing,g.population+2);assert.equal(g.recruit('worker'),true);
  const data=JSON.parse(JSON.stringify(g.serialize()));assert.deepEqual(data.expansions127.modules.ageGoals218,{version:1,active:true,done:['worker']});
  g.startNew('standard','4242');g.campaignIntro132?.skip?.();assert.deepEqual(g.ageGoals218.done(),[],'une nouvelle cité repart de zéro');
  assert.equal(g.restoreSave(JSON.parse(JSON.stringify(data))),true);assert.deepEqual(g.ageGoals218.done(),['worker']);g.updateUI();assert.deepEqual(lines(doc),[]);
  // Ancienne sauvegarde : le module n'y figure pas.
  const old=JSON.parse(JSON.stringify(data));delete old.expansions127.modules.ageGoals218;
  assert.equal(g.restoreSave(old),true);assert.equal(g.ageGoals218.active(),false);
  assert.deepEqual(state(g),{version:1,active:false,done:[]},'la forme inactive est écrite (contrat 202)');
  g.housing=Math.max(g.housing,g.population+2);g.recruit('worker');g.ageGoals218.opened('view','operations');
  const tier=g.tier;g.tier=C.CITY_TIERS[3];g.updateUI();
  assert.deepEqual(g.ageGoals218.done(),[]);assert.deepEqual(g.ageGoals218.pending(),[]);assert.deepEqual(lines(doc),[]);assert.equal(doc.getElementById('ageGoals218')?.hidden??true,true);
  assert.match(g.ageGoals218.overview().summary,/a commencé avant les objectifs d’âge/);g.tier=tier;
  // Une sauvegarde abîmée est refusée sans toucher à la campagne en cours.
  const broken=JSON.parse(JSON.stringify(data));broken.expansions127.modules.ageGoals218={version:1,active:false,done:['worker']};
  const kept=frozen(g);assert.throws(()=>g.restoreSave(broken),/Objectifs d’âge invalides/);assert.equal(frozen(g),kept);
});

test('objectifs d’âge : aucun effet de bord sur la simulation, fiche présente dans l’index des opérations',()=>{
  const {g,doc}=start();
  const before=frozen(g);
  for(let i=0;i<5;i++)g.updateUI();g.ageGoals218.refresh();g.ageGoals218.overview();g.ageGoals218.opened('pack','inconnu');g.ageGoals218.opened('id','grid12Open');
  assert.equal(frozen(g),before,'lire et afficher ne change rien');
  const view=g.ageGoals218.overview();assert.match(view.summary,/Aucune récompense, aucune pénalité : 0 tenu sur 1 ouvert\./);
  assert.equal(view.rows[0].label,'Refuge');assert.match(view.rows[0].value,/Recrutez un ouvrier.+À faire\.$/);assert.equal(view.rows.at(-1).label,'Ensuite');
  assert.deepEqual(g.ageGoals218.actions(),[]);
  assert.ok(g.expansions.entries().some(entry=>entry.id==='ageGoals218'));
  assert.equal(g.expansionUI.open('ageGoals218'),true);assert.equal(doc.getElementById('playerOperationSelect196').value,'ageGoals218');
  const source=read('src/age-goals218.js');
  for(const forbidden of ['Math.random','localStorage','rng','spend(','.save(','setTimeout','setInterval','Date.now','performance'])assert.equal(source.includes(forbidden),false,forbidden);
  assert.equal(/g\.resources|\.morale\s*=|\.signature\s*=/.test(source),false,'aucun stock, aucun moral, aucune signature');
});

test('objectifs d’âge : script, liste blanche et index déclarés ; parcours automatisés sans panneau',()=>{
  const html=read('index.html'),kit=read('src/expansion-kit.js'),ui=read('src/expansion-ui.js');
  const at=name=>html.indexOf('<script src="'+name+'"></script>');
  assert.ok(at('src/age-goals218.js')>at('src/expansion-kit.js')&&at('src/age-goals218.js')<at('src/expansion-ui.js'),'enregistré avant l’index des opérations');
  assert.ok(read('sw.js').includes('"src/age-goals218.js"'));
  assert.ok(kit.indexOf("'ageGoals218'")>0&&kit.indexOf("'ageGoals218'")<kit.indexOf("'openworld217','balance217','breach217']"));
  for(const needle of ["'ageGoals218'","ageGoals218:'ageGoals218'","ageGoals218:'Objectifs d’âge'"])assert.ok(ui.includes(needle),needle);
  // Sous navigateur piloté, la révélation est neutralisée : le panneau d'objectif garde sa forme d'origine.
  const booted=bootDocument134(),g=booted.g,doc=booted.doc,webdriver=Object.getOwnPropertyDescriptor(globalThis.navigator,'webdriver');
  Object.defineProperty(globalThis.navigator,'webdriver',{value:true,configurable:true});
  try{
    Reveal.install(g,doc);assert.equal(g.ageReveal.bypassed,true);g.startNew('standard','17117');g.campaignIntro132?.skip?.();g.updateUI();
    assert.deepEqual(g.ageGoals218.pending(),['worker'],'l’état reste suivi');assert.deepEqual(lines(doc),[],'mais rien n’est affiché');assert.equal(doc.getElementById('objectiveCounter').parentNode.children.some(node=>node.id==='ageGoals218'),false);
  }finally{if(webdriver)Object.defineProperty(globalThis.navigator,'webdriver',webdriver);else delete globalThis.navigator.webdriver;}
});
