'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),W=require('../src/companion-wounds219.js'),D=require('../src/chronicles131-data.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.CompanionWounds219Rules,root=path.join(__dirname,'..'),SEED='17117',IDS=['lea','samir','ines','malik'];
const blank=()=>({marks:0,status:'fit',left:0,strain:0});
const none=()=>({version:1,active:false,companions:Object.fromEntries(IDS.map(id=>[id,blank()])),falls:0,deaths:0});
const fresh=()=>({...none(),active:true});
const copy=v=>JSON.parse(JSON.stringify(v));

const calm=g=>{g.phase='calm';g.phaseTime=1e6;return g;};
function campaign(ids=[]){
  const {g}=bootDocument134();g.startNew('standard',SEED);g.campaignIntro132?.skip?.();g.worldEvolution.enableWorld4();g.population=10;g.resources.food=100;
  for(const id of ids)assert.equal(g.worldEvolution.assignCompanion(id),true,id);
  g.player.x=g.core().x+80;g.player.y=g.core().y;return calm(g);
}
const state=g=>g.serialize().expansions127.modules.companionWounds219;
function withState(g,patch){const data=copy(g.serialize());data.expansions127.modules.companionWounds219=patch;assert.equal(g.restoreSave(data),true);return calm(g);}
function old(g){const data=copy(g.serialize());delete data.expansions127.modules.companionWounds219;assert.equal(g.restoreSave(data),true);return calm(g);}
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};return notes;};
const team=g=>g.worldEvolution.snapshot().companions.map(c=>c.id);
const api=g=>g.companionWounds219;
// Fin d'un assaut : le compte réel des assauts survécus avance, puis le module fait son pas.
const assault=g=>{api(g).tick(.05);g.stats.wavesSurvived++;api(g).tick(.05);};
const run=(g,seconds,dt=.05)=>{for(let t=0;t<seconds-1e-9;t+=dt)api(g).tick(dt);};
const row=(g,label)=>api(g).overview().rows.find(r=>r.label.startsWith(label)).value;
function hospital(g){const core=g.core(),b=new core.constructor(g.nextId++,'hospital',Math.floor(core.x/C.TILE)+9,Math.floor(core.y/C.TILE)+2,0,1);g.world.add(b);g.refreshMetrics(true);assert.ok(b.completed&&!b.dead);return b;}
function sortie(g){g.player.x=4058;g.player.y=2048;assert.ok(g.frontier.enter());for(let i=0;i<6;i++)g.update(.05);return g;}
// Infectés factices posés dans la lecture réelle de la sortie : le module ne lit que leur position et leurs points de vie.
function foes(g,list){const F=g.frontier;g.frontier=Object.freeze({...F,overview:()=>({...F.overview(),enemies:list})});}
const body=(g,id)=>g.worldEvolution.overview().companions.find(c=>c.id===id);

test('blessures 219 : règles gelées, seuil et durées dans core.js, aucun tirage',()=>{
  assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.careBuildings)&&Object.isFrozen(R.remainsKind));
  assert.deepEqual(copy(R),{version:1,marks:3,woundAssaults:1,careAssaults:3,careBuildings:['clinic','hospital','regionalHospital'],endurance:100,contact:2,harmPerEnemy:2.5,maxEnemies:4,recovery:1,
    remainsKind:{lea:'soldier',samir:'medic',ines:'engineer',malik:'soldier'}});
  for(const type of R.careBuildings)assert.ok(C.BUILDINGS[type],type);
  for(const id of IDS)assert.ok(Object.hasOwn(C.SURVIVORS,R.remainsKind[id]),id);
  assert.deepEqual(W.IDS,Object.keys(C.WorldEvolution.RULES.companions));
  const core=fs.readFileSync(path.join(root,'src/core.js'),'utf8');
  assert.ok(core.indexOf('C.Breach217Rules=')<core.indexOf('C.CompanionWounds219Rules=')&&core.indexOf('C.CompanionWounds219Rules=')<core.indexOf('C.Weather193Rules='));
  const source=fs.readFileSync(path.join(root,'src/companion-wounds219.js'),'utf8');
  for(const forbidden of ['Math.random','rng','Date.now','performance.now','setTimeout','setInterval','resources.','morale'])assert.equal(source.includes(forbidden),false,forbidden);
});

test('blessures 219 : état validé strictement, absent d’une ancienne sauvegarde = inactif',()=>{
  assert.deepEqual(W.validate(undefined),none());assert.deepEqual(W.initial(),none());assert.deepEqual(W.fresh(),fresh());
  const ok=fresh();ok.companions.samir={marks:2,status:'wounded',left:1,strain:0};ok.companions.lea={marks:1,status:'care',left:3,strain:0};
  ok.companions.malik={marks:3,status:'dead',left:0,strain:0};ok.companions.ines={marks:0,status:'fit',left:0,strain:41.5};ok.falls=8;ok.deaths=1;
  assert.deepEqual(W.validate(ok),ok);assert.notEqual(W.validate(ok).companions,ok.companions);
  const set=(id,c,extra={})=>{const s=copy(ok);s.companions[id]={...s.companions[id],...c};return{...s,...extra};};
  const bad=[null,[],'219',{},{...ok,version:2},{...ok,active:1},{...ok,extra:1},{...ok,falls:-1},{...ok,falls:5},{...ok,deaths:0},{...ok,deaths:2},{...ok,companions:[]},
    {...ok,companions:{...ok.companions,luc:blank()}},{...ok,companions:{lea:blank()}},
    set('samir',{marks:4}),set('samir',{marks:-1}),set('samir',{marks:1.5}),set('samir',{status:'gone'}),set('samir',{left:0}),set('samir',{left:2}),set('samir',{strain:1}),set('samir',{marks:0}),
    set('lea',{left:4}),set('lea',{left:0}),set('lea',{marks:0}),set('malik',{marks:2}),set('malik',{left:1}),set('ines',{strain:R.endurance}),set('ines',{strain:-1}),set('ines',{strain:NaN}),
    set('ines',{left:1}),set('ines',{extra:1}),{...none(),falls:1},(s=>{s.companions.lea.marks=1;return s;})(none()),(s=>{s.companions.lea.strain=3;return s;})(none())];
  for(const raw of bad)assert.throws(()=>W.validate(raw),/Blessures des compagnons 219/,JSON.stringify(raw));
});

test('blessures 219 : nouvelle campagne active, module inscrit partout',()=>{
  const g=campaign();
  assert.deepEqual(state(g),fresh());assert.equal(api(g).active(),true);assert.deepEqual(api(g).actions(),[]);
  const module=g.expansions.get('companionWounds219');assert.equal(module.title,'Blessures de l’équipe');
  assert.match(row(g,'Règle'),/^En sortie, chaque infecté à moins de 2 m d’un compagnon use sa tenue, jusqu’à 4 à la fois/);assert.match(row(g,'Règle'),/3 marques sont survécues ; la blessure grave suivante est mortelle/);
  assert.match(row(g,'Convalescence'),/^3 assauts sans sortie ni entraînement effacent une marque\. .*clinique, hôpital de ville ou centre hospitalier — aucun debout/);
  assert.equal(row(g,'Bilan'),'0 blessure grave · 0 décès');
  for(const id of IDS)assert.equal(row(g,C.WorldEvolution.RULES.companions[id].name),'Aucune marque · en service.');
  const read=f=>fs.readFileSync(path.join(root,f),'utf8'),kit=read('src/expansion-kit.js'),ui=read('src/expansion-ui.js'),html=read('index.html'),sw=read('sw.js');
  assert.ok(kit.includes("'companionWounds219'")&&kit.indexOf("'companionWounds219'")<kit.indexOf("'openworld217','balance217','breach217']"));
  assert.equal(ui.split("'companionWounds219'").length-1>=3,true);assert.ok(ui.includes("companionWounds219:'Blessures de l’équipe'"));
  const at=s=>html.indexOf('<script src="'+s+'"></script>');
  assert.ok(at('src/companion-wounds219.js')>at('src/world-evolution.js')&&at('src/companion-wounds219.js')>at('src/expansion-kit.js')&&at('src/companion-wounds219.js')>at('src/unit-remains218.js'));
  assert.ok(at('src/companion-wounds219.js')<at('src/expansion-ui.js'));assert.ok(sw.includes('"src/companion-wounds219.js"'));
});

test('blessures 219 : trois marques survécues, la suivante est mortelle ; le compte se voit',()=>{
  const g=campaign(['samir','malik']),notes=watch(g),stock=copy(g.resources),morale=g.morale;
  assert.deepEqual(api(g).wound('samir'),{ok:true,dead:false,marks:1,remains:false});
  assert.equal(api(g).status('samir'),'wounded');assert.equal(api(g).sidelined('samir'),true);assert.equal(api(g).marks('samir'),1);
  assert.match(notes.at(-1),/^Blessure grave : Samir est hors de combat, 1 marque sur 3\. Retour au service après 1 assaut\.$/);
  // Évacué : il quitte l'équipe de sortie, et le commandement refuse de le réaffecter.
  assert.deepEqual(team(g),['malik']);const food=g.resources.food;
  assert.equal(g.worldEvolution.assignCompanion('samir'),false);assert.equal(g.resources.food,food);assert.match(notes.at(-1),/Samir est hors de combat : encore 1 assaut\./);
  assert.equal(api(g).wound('samir').ok,false,'un compagnon écarté ne tombe pas deux fois');
  assert.match(row(g,'Samir'),/^1 marque sur 3 · blessure grave, indisponible encore 1 assaut\.$/);
  assault(g);assert.equal(api(g).status('samir'),'fit');assert.match(notes.at(-1),/Samir peut reprendre le service, 1 marque sur 3\./);
  assert.equal(g.worldEvolution.assignCompanion('samir'),true);
  // La fiche de l'équipe porte le compte.
  assert.match(g.companionsPack.overview().rows.find(r=>r.label==='Samir').value,/^1 marque sur 3 · /);
  assert.doesNotMatch(g.companionsPack.overview().rows.find(r=>r.label==='Malik').value,/marque/);
  for(const n of [2,3]){assert.equal(api(g).wound('samir').marks,n);assault(g);assert.equal(g.worldEvolution.assignCompanion('samir'),true);}
  assert.match(notes.find(n=>/3 marques sur 3\. Retour/.test(n)),/La prochaine blessure grave sera mortelle\.$/);
  assert.match(row(g,'Samir'),/^3 marques sur 3 : la prochaine blessure grave sera mortelle · en service/);
  assert.match(api(g).overview().summary,/À ne plus exposer sans raison : Samir \(3 marques sur 3\)/);
  assert.deepEqual(api(g).wound('samir'),{ok:true,dead:true,marks:3,remains:false});
  assert.equal(api(g).dead('samir'),true);assert.deepEqual(team(g),['malik']);
  assert.match(notes.at(-1),/^Décès de Samir : .*Son nom entre au registre des pertes\. Son corps est resté hors des murs\.$/);
  // Définitif : ni assaut ni affectation ne le ramène.
  for(let i=0;i<5;i++)assault(g);
  assert.equal(api(g).status('samir'),'dead');assert.equal(g.worldEvolution.assignCompanion('samir'),false);assert.match(notes.at(-1),/Samir est au registre des pertes\./);
  assert.equal(row(g,'Samir'),'Décès consigné au registre des pertes. Ne peut plus être affecté.');
  assert.equal(row(g,'Bilan'),'4 blessures graves · 1 décès');assert.deepEqual(state(g).companions.samir,{marks:3,status:'dead',left:0,strain:0});
  // Aucune ressource ni moral : seule la nourriture d'affectation, payée au commandement existant, a bougé.
  const paid=3*C.WorldEvolution.RULES.companionRules.assignmentFood;
  assert.deepEqual(copy(g.resources),{...stock,food:stock.food-paid});assert.equal(g.morale,morale);
  assert.equal(api(g).wound('personne').ok,false);assert.equal(api(g).wound('constructor').ok,false);
});

test('blessures 219 : en sortie, le nombre d’infectés au contact fait tomber le compagnon',()=>{
  const g=sortie(campaign(['samir','malik'])),notes=watch(g);
  const s=body(g,'samir'),m=body(g,'malik');assert.ok(Number.isFinite(s.x)&&Number.isFinite(m.x));
  // Les deux compagnons marchent côte à côte : les infectés sont posés du côté de Samir opposé à Malik, hors de portée de Malik.
  const gap=Math.hypot(s.x-m.x,s.y-m.y),ux=(s.x-m.x)/gap,uy=(s.y-m.y)/gap;const base=R.contact-.4;assert.ok(gap>.3&&gap+base>R.contact);
  const at=(p,d=0)=>({id:'t'+d,hp:40,z:p.z,poi:null,x:p.x+ux*(base+d),y:p.y+uy*(base+d)});
  // Aucun infecté : rien ne s'use.
  foes(g,[]);run(g,5);assert.equal(state(g).companions.samir.strain,0);
  // Un infecté à distance, un mort au contact, un autre niveau : sans effet.
  foes(g,[at(s,5),{...at(s),hp:0},{...at(s),z:1,poi:'P0001'}]);run(g,5);assert.equal(state(g).companions.samir.strain,0);
  // Un seul au contact : la tenue s'use au rythme de la règle, puis se reprend dès qu'il s'éloigne.
  foes(g,[at(s,.2)]);run(g,5);
  const worn=state(g).companions.samir.strain;assert.ok(Math.abs(worn-5*R.harmPerEnemy)<1e-6,String(worn));
  assert.ok(row(g,'Samir').includes('tenue en sortie '+Math.round((1-worn/R.endurance)*100)+' %'));assert.ok(worn>0&&worn<R.endurance);
  foes(g,[]);run(g,5);assert.ok(Math.abs(state(g).companions.samir.strain-(worn-5*R.recovery))<1e-6);
  // Le nombre presse : chaque infecté de plus use d'autant, jusqu'au plafond ; un de plus n'ajoute rien.
  const before=state(g).companions.samir.strain;foes(g,Array.from({length:R.maxEnemies+1},(_,i)=>at(s,i*.05)));run(g,1);
  assert.ok(Math.abs(state(g).companions.samir.strain-before-R.maxEnemies*R.harmPerEnemy)<1e-6);
  run(g,(R.endurance-state(g).companions.samir.strain)/(R.maxEnemies*R.harmPerEnemy)+.5);
  assert.equal(api(g).status('samir'),'wounded');assert.equal(api(g).marks('samir'),1);assert.equal(api(g).status('malik'),'fit');
  assert.ok(notes.some(n=>/^Blessure grave : Samir/.test(n)));
  // Évacué du terrain : il ne marche plus, ne soigne plus, et quitte l'équipe au retour à D-17.
  for(let i=0;i<4;i++)g.update(.05);
  assert.equal(body(g,'samir').x,undefined);assert.ok(Number.isFinite(body(g,'malik').x));
  assert.equal(g.companionsPack.overview().rows.some(r=>r.label==='Samir'),false);
  g.player.health=40;g.player.carry.medicine=4;const hp=g.player.health;for(let i=0;i<20;i++)g.update(.05);assert.ok(g.player.health<=hp,'aucun soin d’un compagnon à terre');
  assert.deepEqual(team(g).sort(),['malik','samir'],'retiré seulement une fois rentré');
});

test('blessures 219 : convalescence de trois assauts à l’hôpital, une marque effacée',()=>{
  let g=campaign(['samir']);const notes=watch(g);
  assert.equal(api(g).care('samir').ok,false);assert.equal(api(g).careReason('samir'),'Aucune marque à effacer.');
  api(g).wound('samir');assault(g);api(g).wound('samir');assert.equal(api(g).marks('samir'),2);
  // Sans hôpital : action visible, refusée avec sa raison.
  let action=api(g).actions().find(a=>a.id==='care-samir');assert.equal(action.disabled,true);assert.match(action.reason,/bâtiment de soins achevé et debout : clinique, hôpital de ville ou centre hospitalier/);
  const h=hospital(g);assert.equal(api(g).careOpen(),true);
  g.phase='assault';assert.equal(api(g).careReason('samir'),'Attendez la phase calme.');calm(g);
  // La convalescence retient le compagnon trois assauts pleins ; l'indisponibilité de la blessure court en même temps (`owed`).
  action=api(g).actions().find(a=>a.id==='care-samir');assert.equal(action.disabled,false);assert.match(action.label,/^Convalescence de Samir · 3 assauts · efface une marque$/);
  assert.equal(action.run().ok,true);assert.deepEqual(state(g).companions.samir,{marks:2,status:'care',left:3,strain:0,owed:R.woundAssaults});
  assert.equal(g.worldEvolution.assignCompanion('samir'),false);assert.match(notes.at(-1),/Samir est en convalescence : encore 3 assauts\./);
  assert.match(row(g,'Samir'),/^2 marques sur 3 · convalescence, encore 3 assauts ; une marque sera effacée au terme\.$/);
  assault(g);assert.equal(state(g).companions.samir.left,2);
  // Hôpital détruit : l'assaut ne compte pas.
  h.dead=true;assault(g);assert.equal(state(g).companions.samir.left,2);assert.match(notes.at(-1),/Aucun bâtiment de soins debout : cet assaut ne compte pas pour la convalescence de Samir\./);
  h.dead=false;
  // Reprise en cours de convalescence : l'échéance est gardée, et la reprise ne compte pas pour un assaut.
  const saved=copy(state(g));g=withState(g,saved);assert.deepEqual(state(g),saved);api(g).tick(.05);assert.equal(state(g).companions.samir.left,2);
  const again=watch(g);assault(g);assault(g);
  assert.deepEqual(state(g).companions.samir,{marks:1,status:'fit',left:0,strain:0});assert.match(again.at(-1),/Convalescence terminée : Samir reprend le service, une marque effacée \(1 marque sur 3\)\./);
  assert.equal(g.worldEvolution.assignCompanion('samir'),true);
  // Interrompre : la marque reste, les assauts passés sont perdus.
  g.worldEvolution.removeCompanion('samir');assert.equal(api(g).care('samir').ok,true);assault(g);
  const leave=api(g).actions().find(a=>a.id==='leave-samir');assert.ok(leave);assert.equal(leave.run().ok,true);
  assert.deepEqual(state(g).companions.samir,{marks:1,status:'fit',left:0,strain:0});assert.equal(api(g).leave('samir').ok,false);
  assert.equal(api(g).care('samir').ok,true);assert.equal(state(g).companions.samir.left,R.careAssaults);
});

test('blessures 219 : la mort entre au registre, laisse une dépouille dans la cité et fait taire le compagnon',()=>{
  const g=withState(campaign(['malik']),(s=>{s.companions.malik.marks=3;s.falls=3;return s;})(fresh()));
  assert.equal(g.chronicles131.companionArcs().find(a=>a.id==='malik').steps.length>=0,true);
  const core=g.core(),before=g.unitRemains218.count(),lost=g.citizens218.overview?g.serialize().expansions127.modules.citizens218.losses.length:0;
  const result=api(g).wound('malik',{domain:'local',x:core.x+60,y:core.y+40});
  assert.deepEqual(result,{ok:true,dead:true,marks:3,remains:true});
  assert.equal(g.unitRemains218.count(),before+1);const corpse=g.unitRemains218.remains().at(-1);
  assert.equal(corpse.kind,R.remainsKind.malik);assert.equal(corpse.x,core.x+60);assert.equal(corpse.y,core.y+40);
  const losses=g.serialize().expansions127.modules.citizens218.losses;assert.equal(losses.length,lost+1);
  assert.deepEqual({name:losses.at(-1).name,trade:losses.at(-1).trade,fate:losses.at(-1).fate},{name:'Malik',trade:'tireur',fate:'perte'});
  // Un compagnon mort ne parle plus : ni entretien, ni souvenir confié.
  assert.deepEqual(team(g),[]);for(let i=0;i<30;i++)g.update(.05);
  assert.equal(g.chronicles131.speak('malik').ok,false);
  // Sauvegarde et reprise : la mort reste.
  const saved=copy(state(g));assert.equal(g.restoreSave(copy(g.serialize())),true);assert.deepEqual(state(g),saved);assert.equal(api(g).dead('malik'),true);
});

test('blessures 219 : un compagnon écarté ne reçoit plus d’entretien ; un compagnon en service, oui',()=>{
  const g=campaign(['ines']);for(let i=0;i<30;i++)g.update(.05);
  assert.ok(g.chronicles131.snapshot().arcs.includes('ines:1'));
  const h=campaign([]);api(h).wound('lea');assert.equal(api(h).status('lea'),'wounded');
  // Affectation refusée : aucune rencontre consignée.
  assert.equal(h.worldEvolution.assignCompanion('lea'),false);for(let i=0;i<30;i++)h.update(.05);
  assert.equal(h.chronicles131.snapshot().arcs.includes('lea:1'),false);
});

test('blessures 219 : ancienne campagne inactive, compagnons intacts, sauvegarde toujours écrite',()=>{
  const g=old(sortie(campaign(['samir'])));
  assert.equal(api(g).active(),false);assert.deepEqual(state(g),none());
  assert.match(api(g).overview().summary,/a commencé avant cette règle/);assert.deepEqual(api(g).actions(),[]);
  assert.equal(api(g).wound('samir').ok,false);assert.equal(api(g).care('samir').ok,false);assert.equal(api(g).sidelined('samir'),false);assert.equal(api(g).tag('samir'),'');
  for(let i=0;i<6;i++)g.update(.05);const s=body(g,'samir');assert.ok(Number.isFinite(s.x));
  foes(g,[{id:'t',hp:40,z:s.z,poi:null,x:s.x,y:s.y}]);run(g,60);g.stats.wavesSurvived+=3;run(g,1);
  assert.deepEqual(state(g),none());assert.deepEqual(team(g),['samir']);
  assert.equal(Object.hasOwn(g.serialize().expansions127.modules,'companionWounds219'),true);
});

test('blessures 219 : la relève du Commandant ne touche pas aux marques',()=>{
  const source=fs.readFileSync(path.join(root,'src/succession133.js'),'utf8');assert.equal(source.includes('companionWounds219'),false);
  const g=campaign(['samir']);api(g).wound('samir');const saved=copy(state(g));
  for(const id of ['playerOps131','companionsPack'])g[id]?.cancel?.();
  assert.deepEqual(state(g),saved);assert.match(row(g,'Relève'),/Les marques restent/);
});

test('ceux d’avant : Aline et Basile reliés au barrage par leur signature, sans réécrire leurs documents',()=>{
  const record=id=>D.records.find(r=>r.id===id);
  assert.equal(record('water-0').source,'Bordereau rapporté à D-17 · Aline, témoin du barrage');
  assert.equal(record('quarry-1').source,'Feuille de pesée · Basile, témoin du barrage');
  assert.equal(record('water-1').source,'Note de comptoir · Aline');assert.equal(record('quarry-2').source,'Carnet d’atelier · Basile');
  assert.match(record('water-0').text,/^À boire \/ à laver\./);assert.match(record('quarry-1').text,/^Le pont-bascule s’est arrêté/);
  const B=D.barrage;assert.ok(Object.isFrozen(B)&&Object.isFrozen(B.witnesses));assert.equal(Object.hasOwn(B,'provisoire'),false);assert.equal(B.dossier,'doors');assert.equal(B.companion,'malik');
  assert.deepEqual(B.witnesses.map(w=>w.name),['Aline','Basile']);
  for(const w of B.witnesses){
    for(const id of w.records)assert.ok(record(id).source.includes(w.name),id);
    assert.match(w.note,/au barrage le jour des deux ordres/);
    // Leur sort reste inconnu : ni vivant, ni mort, ni retrouvé.
    assert.doesNotMatch(w.note,/vivant|morte?\b|retrouvé|sauvé|virus|épidémie|vaccin|D17/i);
  }
  // Le carnet montre le lien sous le document relevé, et seulement là.
  const g=campaign(),data=copy(g.serialize()),lore=data.expansions127.modules.lore131;
  lore.collected=['water-0'];lore.selected=D.arcs.findIndex(a=>a.id==='water');lore.page=0;assert.equal(g.restoreSave(data),true);
  const rows=g.chronicles131.overview().rows,link=rows.find(r=>r.label==='Lien · le barrage · Aline');
  assert.ok(link);assert.equal(link.value,B.witnesses[0].note);
  lore.page=1;assert.equal(g.restoreSave(data),true);assert.equal(g.chronicles131.overview().rows.some(r=>r.label.startsWith('Lien · le barrage')),false);
});

// Relecture de la PR 50 : la convalescence ne rachète pas l'indisponibilité d'une blessure.
test('blessures 219 : interrompre une convalescence garde le reste d’indisponibilité de la blessure',()=>{
  let g=campaign(['samir']);hospital(g);
  api(g).wound('samir');assert.deepEqual(state(g).companions.samir,{marks:1,status:'wounded',left:R.woundAssaults,strain:0});
  assert.equal(api(g).care('samir').ok,true);assert.deepEqual(state(g).companions.samir,{marks:1,status:'care',left:R.careAssaults,strain:0,owed:R.woundAssaults});
  // Sauvegarde et reprise : le reste dû est gardé.
  const saved=copy(state(g));g=withState(g,saved);assert.deepEqual(state(g),saved);
  const again=watch(g);assert.equal(api(g).leave('samir').ok,true);
  assert.deepEqual(state(g).companions.samir,{marks:1,status:'wounded',left:R.woundAssaults,strain:0},'sorti aussitôt : toujours hors de combat');
  assert.match(again.at(-1),/Samir quitte la convalescence : la marque reste, les assauts déjà passés sont perdus\. Sa blessure le tient encore hors de combat 1 assaut\./);
  assert.equal(api(g).sidelined('samir'),true);assert.equal(g.worldEvolution.assignCompanion('samir'),false);
  // Entrer et sortir de nouveau ne change rien au reste dû.
  assert.equal(api(g).care('samir').ok,true);assert.equal(api(g).leave('samir').ok,true);assert.equal(state(g).companions.samir.status,'wounded');
  assault(g);assert.deepEqual(state(g).companions.samir,{marks:1,status:'fit',left:0,strain:0});assert.equal(g.worldEvolution.assignCompanion('samir'),true);
  // Un assaut passé en convalescence compte pour la blessure, même sans bâtiment de soins debout.
  g.worldEvolution.removeCompanion('samir');api(g).wound('samir');assert.equal(api(g).care('samir').ok,true);
  const h=[...g.world.buildings.values()].find(b=>b.type==='hospital');h.dead=true;assault(g);h.dead=false;
  assert.deepEqual(state(g).companions.samir,{marks:2,status:'care',left:R.careAssaults,strain:0});
  assert.equal(api(g).leave('samir').ok,true);assert.deepEqual(state(g).companions.samir,{marks:2,status:'fit',left:0,strain:0});
  // Forme stricte : le reste dû n'existe qu'en convalescence, entre 1 et la durée d'une blessure.
  const ok=fresh();ok.falls=1;ok.companions.lea={marks:1,status:'care',left:3,strain:0,owed:1};assert.deepEqual(W.validate(ok),ok);
  const set=c=>{const s=copy(ok);s.companions.lea=c;return s;};
  for(const raw of [set({marks:1,status:'care',left:3,strain:0,owed:0}),set({marks:1,status:'care',left:3,strain:0,owed:R.woundAssaults+1}),set({marks:1,status:'care',left:3,strain:0,owed:.5}),
    set({marks:1,status:'wounded',left:1,strain:0,owed:1}),set({marks:1,status:'fit',left:0,strain:0,owed:1}),set({marks:1,status:'care',left:3,strain:0,owed:1,extra:1})])
    assert.throws(()=>W.validate(raw),/Blessures des compagnons 219/,JSON.stringify(raw));
});

test('blessures 219 : mort en sortie, le corps nommé reste au lieu réel, un seul, et la reprise n’en ajoute pas (K33)',()=>{
  const g=sortie(campaign(['samir'])),c=state(g);c.companions.samir.marks=R.marks;c.falls=R.marks;g.expansions.get('companionWounds219').restore(c);
  const notes=watch(g),s=body(g,'samir'),lost=g.citizens218.lost();assert.ok(Number.isFinite(s.x));assert.deepEqual(g.unitRemains218.region.bodies(),[]);
  foes(g,Array.from({length:R.maxEnemies},(_,i)=>({id:'t'+i,hp:40,z:s.z,poi:null,x:s.x+i*.05,y:s.y})));run(g,R.endurance/(R.maxEnemies*R.harmPerEnemy)+.5);
  assert.equal(api(g).status('samir'),'dead');const list=g.unitRemains218.region.bodies();assert.equal(list.length,1);
  assert.deepEqual([list[0].name,list[0].kind,list[0].z,list[0].at],[C.WorldEvolution.RULES.companions.samir.name,R.remainsKind.samir,s.z,'ground']);assert.ok(Math.hypot(list[0].x-s.x,list[0].y-s.y)<8);
  assert.ok(notes.some(n=>n.startsWith('Décès de Samir')&&n.includes('Son corps est resté '+list[0].place)));assert.equal(g.citizens218.lost(),lost+1);assert.equal(g.unitRemains218.count(),0);
  run(g,5);assert.equal(g.unitRemains218.region.bodies().length,1);assert.equal(g.restoreSave(copy(g.serialize())),true);assert.deepEqual(g.unitRemains218.region.bodies().map(b=>b.id),[list[0].id]);
});
