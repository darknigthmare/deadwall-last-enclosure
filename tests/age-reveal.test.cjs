'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),Reveal=require('../src/age-reveal.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const root=path.join(__dirname,'..');
test('révélation par âge : la table est déclarative, bornée et sans effet sur les règles',()=>{
  const R=Reveal.rules(C);assert.equal(R.version,2);assert.ok(Object.isFrozen(R.entries));
  assert.equal(new Set(R.entries.map(entry=>entry.key)).size,R.entries.length);
  for(const entry of R.entries){
    assert.ok(Number.isInteger(entry.age)&&entry.age>=1&&entry.age<C.CITY_TIERS.length,entry.key);
    assert.ok(entry.ids.length+entry.fieldViews.length+entry.packs.length>0,entry.key);assert.ok(entry.label.length>2);
  }
  assert.equal(R.entries.find(entry=>entry.key==='soldiers').age,C.SURVIVORS.soldier.tier,'le menu suit le prérequis réel du fusilier');
  assert.equal(R.entries.find(entry=>entry.key==='specialists').age,C.SURVIVORS.medic.tier);
  assert.equal(R.normalizeAge(-4),0);assert.equal(R.normalizeAge(99),C.CITY_TIERS.length-1);assert.equal(R.normalizeAge('x'),0);
  assert.equal(R.pending(0).length,R.entries.length);assert.equal(R.pending(0,true).length,0);
  assert.equal(R.pending(C.CITY_TIERS.length-1).length,0,'le dernier âge ouvre tout');
  let previous=Infinity;for(let age=0;age<C.CITY_TIERS.length;age++){const count=R.pending(age).length;assert.ok(count<=previous,'un âge ne referme jamais un menu');previous=count;}
  const next=R.next(0);assert.equal(next.age,1);assert.equal(next.name,C.CITY_TIERS[1].name);assert.ok(next.entries.length>0);
  assert.equal(R.next(C.CITY_TIERS.length-1),null);
});

test('révélation par âge : les objectifs du début et les ordres de base ne sont jamais masqués',()=>{
  const veiled=new Set(Reveal.rules(C).entries.flatMap(entry=>[...entry.ids,...entry.fieldViews]));
  for(const id of ['recruitWorker','repairAll','researchButton','cityCommandButton','journalCommandButton','settingsToggle','soundToggle','toggleBuild','coordination','infected','sectors','recon'])assert.equal(veiled.has(id),false,id);
});

test('révélation par âge : le module ne touche ni aux stocks, ni à la sauvegarde, ni au hasard',()=>{
  const source=fs.readFileSync(path.join(root,'src/age-reveal.js'),'utf8');
  assert.equal(C.AgeReveal,undefined,'la table de présentation reste hors du cœur d’équilibrage');
  for(const forbidden of ['resources','serialize','Math.random','localStorage','rng','spend(','.save('])assert.equal(source.includes(forbidden),false,forbidden);
  assert.match(fs.readFileSync(path.join(root,'styles.css'),'utf8'),/\[data-age-veiled="true"\] \{ display: none !important; \}/);
});

test('révélation par âge : le réglage survit au stockage et vaut faux par défaut',()=>{
  const {bootGame}=require('./helpers/browser.cjs');
  const {game}=bootGame();assert.equal(game.settings.revealAll,false);
  game.settings.revealAll=true;assert.equal(game.saveSettings(),true);assert.equal(game.loadSettings().revealAll,true);
  localStorage.setItem(C.SETTINGS_KEY,JSON.stringify({revealAll:'oui'}));assert.equal(game.loadSettings().revealAll,false,'seul un vrai booléen est accepté');
});

test('révélation par âge : une nouvelle cité masque les menus tardifs, puis les ouvre avec l’âge ou le réglage',()=>{
  const booted=bootDocument134(),g=booted.g||booted.game,doc=booted.doc||booted.document;
  assert.ok(g&&doc,'document complet démarré');
  Reveal.install(g,doc);assert.ok(g.ageReveal);assert.equal(g.ageReveal.bypassed,false);
  const veiled=id=>doc.getElementById(id).getAttribute(Reveal.ATTRIBUTE)==='true';
  g.ageReveal.apply();assert.equal(veiled('recruitSoldier'),false,'rien n’est masqué hors partie');
  g.startNew('standard','17117');g.campaignIntro132?.skip?.();g.updateUI();
  assert.equal(g.tier.id,0);
  for(const id of ['recruitSoldier','setRally','specialistCommandButton','squadCommandButton'])assert.equal(veiled(id),true,id);
  for(const id of ['recruitWorker','repairAll','researchButton','cityCommandButton'])assert.equal(veiled(id),false,id);
  const nav=doc.getElementById('commandPanel-field').querySelector('.field-nav'),view=key=>[...nav.children].find(node=>node.dataset.fieldView===key);
  assert.equal(view('operations').getAttribute(Reveal.ATTRIBUTE),'true');assert.equal(view('territories').getAttribute(Reveal.ATTRIBUTE),'true');
  assert.notEqual(view('coordination').getAttribute(Reveal.ATTRIBUTE),'true');
  const before=JSON.stringify(g.resources),tier=g.tier;
  g.tier=C.CITY_TIERS[1];g.updateUI();
  assert.equal(veiled('recruitSoldier'),false);assert.equal(veiled('setRally'),false);assert.equal(veiled('squadCommandButton'),true);
  g.tier=C.CITY_TIERS[5];g.updateUI();
  for(const entry of Reveal.rules(C).entries)for(const id of entry.ids)if(doc.getElementById(id))assert.equal(veiled(id),entry.age>5,id);
  assert.notEqual(view('territories').getAttribute(Reveal.ATTRIBUTE),'true');
  g.tier=tier;g.updateUI();assert.equal(veiled('squadCommandButton'),true);
  g.settings.revealAll=true;g.ageReveal.apply();
  assert.equal(veiled('squadCommandButton'),false,'« tout afficher » ouvre tout');assert.equal(g.ageReveal.pending().length,0);
  g.settings.revealAll=false;g.ageReveal.apply();assert.equal(veiled('squadCommandButton'),true);
  assert.equal(JSON.stringify(g.resources),before,'aucun stock modifié');
  assert.match(doc.getElementById('settingsRevealNote').textContent,/Prochain âge/);
});

test('révélation par âge : l’ouverture de la filière des corps est annoncée une fois, au passage de l’âge, jamais à la reprise',()=>{
  const start=C.CorpseChain217Rules.startAge,name=C.CITY_TIERS[start].name;
  const run=(old)=>{
    const {g,doc}=bootDocument134();Reveal.install(g,doc);g.startNew('standard','17117');g.campaignIntro132?.skip?.();
    if(old){const data=JSON.parse(JSON.stringify(g.serialize()));delete data.expansions127.modules.corpseChain217;assert.equal(g.restoreSave(data),true);}
    const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};
    g.updateUI();g.tier=C.CITY_TIERS[start-1];g.updateUI();g.tier=C.CITY_TIERS[start];g.updateUI();g.updateUI();g.tier=C.CITY_TIERS[start+1];g.updateUI();
    const said=notes.filter(t=>t.includes('la filière des corps s’ouvre'));
    // Reprise d'une campagne déjà à cet âge : rien n'est rejoué. L'âge est recalculé au chargement par le moteur ;
    // ici, la mesure d'âge est forcée pour que la campagne reprise soit bien à cet âge dès son chargement.
    const data=JSON.parse(JSON.stringify(g.serialize()));const urban=g.urban;g.urban={...urban,attain:()=>C.CITY_TIERS[start]};
    assert.equal(g.restoreSave(data),true);assert.equal(g.tier.id,start);g.updateUI();g.updateUI();g.urban=urban;
    return {said,again:notes.filter(t=>t.includes('la filière des corps s’ouvre')).length};
  };
  const fresh=run(false);
  assert.equal(fresh.said.length,1);assert.ok(fresh.said[0].startsWith(name.charAt(0)+name.slice(1).toLowerCase()+' : la filière des corps s’ouvre.'));assert.match(fresh.said[0],/Corps et salubrité/);
  assert.equal(fresh.again,1,'la reprise ne répète pas l’annonce');
  assert.equal(run(true).said.length,0,'ancienne campagne : la filière reste fermée, rien n’est annoncé');
});

test('révélation par âge, tranche 2 : fiches, circuits et districts suivent l’âge lu dans les données',()=>{
  const R=Reveal.rules(C),by=key=>R.entries.find(entry=>entry.key===key);
  assert.equal(by('corpses').age,C.CorpseChain217Rules.startAge);assert.equal(by('outposts').age,C.Outposts217Rules.startAge);
  assert.equal(by('water').age,C.CityWater215Rules.startAge);assert.equal(by('laws').age,C.CityLaws217Rules.startAge);assert.equal(by('works').age,C.GreatWorks217Rules.startAge);
  assert.equal(by('districts').age,5);assert.equal(by('circuits').age,5);assert.deepEqual([...by('districts').ids],['districtsList'],'le constat de fermeture reste visible');
  // Par prudence, ces fiches servent avant leur ligne de la table ou sont exigées en tête de leur groupe : jamais masquées.
  const packs=new Set(R.entries.flatMap(entry=>[...entry.packs]));
  for(const id of ['weather193','water214','arsenal134','vertical175','factions217','cityRadio217','fallback217','forage193','lore131','balance217','breach217','ageGoals218'])assert.equal(packs.has(id),false,id);
  const keys=R.entries.flatMap(entry=>[...entry.keys]);assert.equal(new Set(keys).size,keys.length,'une touche, un seul système');
  for(const code of ['KeyV','KeyE','KeyM','KeyR','KeyB','KeyF','KeyL','Space','Digit1','Digit2','Digit3'])assert.equal(R.shortcut(code,0),null,code+' n’est jamais retenue');
  assert.equal(R.shortcut('KeyG',0).key,'rally');assert.equal(R.shortcut('KeyG',1),null);assert.equal(R.shortcut('KeyG',0,true),null);
  for(const code of C.SQUAD_RULES.keys){assert.equal(R.shortcut(code,2).key,'squads');assert.equal(R.shortcut(code,3),null);}
  assert.equal(R.shortcut('KeyK',1).key,'linecare');assert.equal(R.shortcut('KeyK',2),null);
});

test('révélation par âge, tranche 2 : une fiche fermée quitte la liste des opérations, puis revient avec l’âge',()=>{
  const {g,doc}=bootDocument134();Reveal.install(g,doc);g.startNew('standard','17117');g.campaignIntro132?.skip?.();
  assert.equal(g.expansionUI.open('lore131'),true);g.updateUI();
  const option=id=>{for(const group of doc.getElementById('playerOperationSelect196').children)for(const node of group.children||[])if(node.value===id)return node;return null;};
  const veiled=node=>node.getAttribute(Reveal.ATTRIBUTE)==='true';
  for(const id of ['cityLaws217','greatWorks217','cityWater215','corpseChain217','outposts217'])assert.equal(veiled(option(id)),true,id);
  for(const id of ['lore131','forage193','weather193','water214','arsenal134','vertical175','ageGoals218'])assert.equal(veiled(option(id)),false,id);
  for(const id of ['grid12CircuitsTitle','grid12Filters','grid12Circuits','grid12Pages','grid12CircuitsNote','districtsList'])assert.equal(veiled(doc.getElementById(id)),true,id);
  for(const id of ['grid12City','powerGridStatus','grid12Batteries','districtsState','districtsLine'])assert.equal(veiled(doc.getElementById(id)),false,id);
  const frozen=()=>JSON.stringify({...g.serialize(),timestamp:0}),before=frozen(),tier=g.tier;
  g.tier=C.CITY_TIERS[C.CityWater215Rules.startAge];g.updateUI();
  assert.equal(veiled(option('cityWater215')),false);assert.equal(veiled(option('corpseChain217')),false);assert.equal(veiled(option('cityLaws217')),true);
  // Dès la première batterie achevée, le réglage des circuits s'ouvre, même avant son âge ; les districts attendent.
  const batteryId=Object.keys(C.BUILDINGS).find(id=>C.BUILDINGS[id].battery),core=g.core(),battery=new(core.constructor)(987654321,batteryId,C.grid(core.x)+9,C.grid(core.y)+9,0,1);
  g.world.buildings.set(battery.id,battery);g.updateUI();assert.equal(veiled(doc.getElementById('grid12Circuits')),false,'circuits ouverts avec une batterie');assert.equal(veiled(doc.getElementById('districtsList')),true);
  g.world.buildings.delete(battery.id);g.updateUI();assert.equal(veiled(doc.getElementById('grid12Circuits')),true);
  g.tier=C.CITY_TIERS[5];g.updateUI();assert.equal(veiled(doc.getElementById('grid12Circuits')),false);assert.equal(veiled(doc.getElementById('districtsList')),false);
  g.tier=C.CITY_TIERS[C.GreatWorks217Rules.startAge];g.updateUI();assert.equal(veiled(option('cityLaws217')),false);assert.equal(veiled(option('greatWorks217')),false);
  g.tier=tier;g.updateUI();assert.equal(veiled(option('greatWorks217')),true);
  // Une fiche masquée reste ouvrable et lisible : seul son accès par la liste attend l'âge.
  assert.equal(g.expansionUI.select('greatWorks217'),true);assert.equal(doc.getElementById('playerOperationSelect196').value,'greatWorks217');
  g.settings.revealAll=true;g.ageReveal.apply();assert.equal(veiled(option('greatWorks217')),false);g.settings.revealAll=false;
  g.expansionUI.select('lore131');g.tier=tier;
  assert.equal(frozen(),before,'aucune donnée de campagne modifiée');
});

test('révélation par âge, tranche 2 : la touche d’un système masqué est retenue, sans rien changer d’autre',()=>{
  const {g,doc}=bootDocument134();Reveal.install(g,doc);g.startNew('standard','17117');g.campaignIntro132?.skip?.();g.updateUI();
  const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};
  const press=(code,extra={})=>{const event={code,stopped:0,prevented:0,stopPropagation(){this.stopped++;},preventDefault(){this.prevented++;},...extra};return[g.ageReveal.onKey(event),event];};
  const frozen=()=>JSON.stringify({...g.serialize(),timestamp:0}),before=frozen();
  let [held,event]=press('KeyG');assert.equal(held,true);assert.equal(event.stopped,1);assert.equal(event.prevented,1);
  assert.equal(notes.length,1);assert.match(notes[0],/^Point de ralliement : ce raccourci s’ouvre à l’âge « Camp fortifié »\.$/);
  press('KeyT');press(C.SQUAD_RULES.keys[0]);assert.equal(notes.length,1,'le rappel est espacé');
  assert.equal(press('KeyG',{repeat:true})[0],true);
  for(const code of ['KeyV','KeyE','KeyR','KeyM','Digit1','Space']){[held,event]=press(code);assert.equal(held,false,code);assert.equal(event.stopped,0);}
  assert.equal(press('KeyG',{ctrlKey:true})[0],false,'les raccourcis du navigateur passent');
  // En région, T désigne la cible suivante : la table de la cité ne s'applique pas.
  const frontier=g.frontier;Object.defineProperty(g,'frontier',{value:Object.create(frontier,{active:{value:()=>true}}),configurable:true,writable:true});
  [held,event]=press('KeyT');assert.equal(held,false,'T libre en région');assert.equal(event.stopped,0);assert.equal(press('KeyG')[0],false);
  Object.defineProperty(g,'frontier',{value:frontier,configurable:true,writable:true});assert.equal(press('KeyT')[0],true,'retenue de nouveau dans la cité');
  assert.equal(press('KeyG',{target:{closest:()=>({})}})[0],false,'la saisie dans un champ passe');
  assert.equal(g.ageReveal.shortcutVeiled('KeyK').key,'linecare');
  assert.equal(frozen(),before,'aucun état modifié par une touche retenue');
  const tier=g.tier;g.tier=C.CITY_TIERS[1];assert.equal(press('KeyG')[0],false);assert.equal(press('KeyT')[0],false);assert.equal(press(C.SQUAD_RULES.keys[1])[0],true);
  g.tier=C.CITY_TIERS[3];for(const code of [...C.SQUAD_RULES.keys,'KeyK','KeyG','KeyT'])assert.equal(press(code)[0],false,code);
  g.tier=tier;g.settings.revealAll=true;assert.equal(press('KeyG')[0],false,'« tout afficher » rend les raccourcis');g.settings.revealAll=false;
});
