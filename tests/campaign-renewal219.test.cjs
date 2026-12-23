'use strict';
// Nouveautés ouvertes aux anciennes campagnes (docs/CAMPAIGN_RENEWAL_219.md).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),N=require('../src/campaign-renewal219.js'),Seasons=require('../src/seasons219.js'),A=require('../src/abominations217.js'),Voisins=require('../src/factions219.js');for(const f of ['colonne','fonderie','bateliers','preau','garde','eteints','tablee','deserteurs'])require('../src/faction-'+f+'219.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const R=C.CampaignRenewal219Rules,copy=v=>JSON.parse(JSON.stringify(v)),read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const LOTS=R.lots.map(l=>l.id),OPENABLE=R.lots.flatMap(l=>l.modules),CLOSED=[...new Set(R.closed.flatMap(l=>l.modules))].filter(id=>!OPENABLE.includes(id));
const ALL=[...OPENABLE,...CLOSED],LATE=C.CITY_TIERS.length-1,WAVE=22;
const modules=g=>copy(g.serialize().expansions127.modules),snap=g=>JSON.stringify({...g.serialize(),timestamp:0});
const outside=(g,ids)=>{const d=copy({...g.serialize(),timestamp:0});for(const id of ids)delete d.expansions127.modules[id];return d;};
const on=s=>s.active===true||s.moraleTiers===true;
function neuf(seed='17117'){const x=bootDocument134();x.g.startNew('standard',seed);x.g.campaignIntro132?.skip?.();return x;}
// Ancienne sauvegarde : mêmes monde et cité, sans la clé des systèmes arrivés depuis.
function ancienne({age=LATE,wave=WAVE,gone=ALL,seed}={}){
  const x=neuf(seed),{g}=x,d=copy(g.serialize());for(const id of gone)delete d.expansions127.modules[id];
  d.urban.peakScore=Math.max(d.urban.peakScore,C.CITY_TIERS[age].requiredScore);d.urban.progression151={version:1,age};d.wave=wave;d.phase='calm';d.phaseTime=60;
  assert.equal(g.restoreSave(d),true);g.player.x=g.core().x+80;g.player.y=g.core().y;g.refreshMetrics(true);return x;
}
const open=(g,id)=>{const q=g.campaignRenewal219.open(id);assert.equal(q.ok,true,id+' : '+q.reason);};
const watch=g=>{const notes=[],notify=g.notify.bind(g);g.notify=(t,k)=>{notes.push(String(t));return notify(t,k);};return notes;};
const errors=fn=>{const old=console.error,out=[];console.error=(...a)=>out.push(a);try{fn();}finally{console.error=old;}return out;};

test('nouveautés 219 : table gelée, sans doublon, textes complets, script public',()=>{
  assert.equal(new Set(OPENABLE).size,OPENABLE.length);assert.ok(Object.isFrozen(R)&&R.lots.every(l=>Object.isFrozen(l)&&Object.isFrozen(l.modules)));
  assert.equal(N.TEXTS.provisoire,true);for(const l of R.lots)assert.ok(['name','change','harder'].every(k=>N.TEXTS[l.id][k]));for(const c of R.closed)assert.ok(N.TEXTS[c.id].name&&N.TEXTS[c.id].why);
  const html=read('index.html');for(const f of ['save','expansion-kit','factions219','great-works219','last-stand219'])assert.ok(html.indexOf('src/campaign-renewal219.js')>html.indexOf('src/'+f+'.js'),f);
  assert.ok(read('sw.js').includes('"src/campaign-renewal219.js"'));
  assert.doesNotMatch(read('src/campaign-renewal219.js'),/Math\.random|\.random\b|setTimeout|setInterval|Date\.now|localStorage/);
  // Un module suit ceux dont il dépend, dans le même lot.
  for(const [a,b]of [['cityWater215','cityWater219'],['cityLaws217','cityLaws219'],['unitRemains218','cityLaws219'],['biome217','biomeNature219'],['abominations217','regionAbominations219'],['factions217','factions219'],['greatWorks217','greatWorks219']]){
    const lot=R.lots.find(l=>l.modules.includes(b)).modules;assert.ok(lot.includes(a)&&lot.indexOf(a)<lot.indexOf(b),a+' avant '+b);
  }
});

test('nouveautés 219 : inventaire complet et campagne neuve sans fiche',()=>{
  const {g,doc}=neuf(),K=g.campaignRenewal219;assert.equal(K.visible(),false);assert.equal(Object.hasOwn(modules(g),'campaignRenewal219'),false);
  assert.ok(K.lots().every(l=>l.open));for(const id of LOTS)assert.match(K.quote(id).reason,/suit déjà/);
  // Tout module inactif par défaut est dans un lot, dans la liste fermée, ou s'ouvre sur sa propre fiche (cueillette).
  for(const d of g.expansions.entries()){const s=d.validate(undefined);if(s.active===false||s.moraleTiers===false)assert.ok(ALL.includes(d.id),d.id+' n’est pas classé');}
  for(const id of ALL)assert.ok(g.expansions.get(id),id);
  g.expansionUI.open();assert.ok(!doc.getElementById('playerOperationSelect196').querySelectorAll('option').some(o=>o.value==='campaignRenewal219'));
});

test('nouveautés 219 : sans décision, l’ancienne campagne se joue à l’identique',()=>{
  // Même sauvegarde pour les deux parties ; le hasard d'agrément (particules, sons) est fixé.
  const saved=copy(ancienne().g.serialize()),random=Math.random;
  const run=hidden=>{
    const {g}=neuf();let n=1;Math.random=()=>(n=n*16807%2147483647)/2147483647;
    try{
      assert.equal(g.restoreSave(copy(saved)),true);if(hidden)g.campaignRenewal219=undefined;else{g.campaignRenewal219.overview();g.campaignRenewal219.actions();}
      for(const id of ALL)assert.equal(on(modules(g)[id]),false,id);
      g.phaseTime=.5;for(let i=0;i<200;i++){g.player.health=g.player.maxHealth;g.update(.1);}
      assert.equal(g.phase,'assault');return outside(g,[]);
    }finally{Math.random=random;}
  };
  assert.deepEqual(run(false),run(true),'même état après l’alerte et le début de l’assaut');
});

test('nouveautés 219 : fiche du carnet, en lecture seule, refus hors dépôt et hors calme',()=>{
  const {g,doc}=ancienne(),K=g.campaignRenewal219,before=snap(g);assert.equal(K.visible(),true);
  g.expansionUI.open('campaignRenewal219');assert.equal(doc.getElementById('playerOperationSelect196').value,'campaignRenewal219');
  const view=K.overview();assert.deepEqual(view.rows.filter(r=>r.value==='À ouvrir.').length,LOTS.length);assert.equal(view.rows.filter(r=>r.label.startsWith('Fermé · ')).length,3);
  assert.deepEqual(K.actions().map(a=>a.id),LOTS.map(id=>'open-'+id));for(const a of K.actions())assert.equal(a.disabled,false,a.id+' '+a.reason);
  assert.ok(snap(g)===before,'aucune écriture');
  const x=g.player.x;g.player.x+=3000;assert.match(K.open('city').reason,/dépôt/);g.player.x=x;
  for(const phase of ['warning','assault','aftermath']){g.phase=phase;assert.match(K.open('city').reason,/calme/i);}g.phase='calm';
  assert.equal(K.open('sites').ok,false,'le groupe fermé ne s’ouvre pas');assert.ok(snap(g)===before);
  const button=doc.getElementById('expansionAction-campaignRenewal219-open-city');assert.equal(button.disabled,false);button.click();assert.equal(g.cityLaws219.active(),true);assert.equal(g.seasons219.active(),false);
});

test('nouveautés 219 : les grands ouvrages gardent leur condition d’âge',()=>{
  const {g}=ancienne({age:3,wave:9}),K=g.campaignRenewal219;assert.match(K.quote('works').reason,/âge/);assert.equal(K.open('works').ok,false);assert.equal(g.greatWorks217.active(),false);
  for(const id of LOTS.filter(id=>id!=='works'))open(g,id);
});

test('nouveautés 219 : chaque lot seul ne touche que ses modules, puis se recharge à l’identique',()=>{
  const {g}=ancienne(),K=g.campaignRenewal219,old=copy(g.serialize());let saves=0;
  for(const lot of R.lots){
    assert.equal(g.restoreSave(copy(old)),true);const rest=outside(g,lot.modules),notes=watch(g),save=g.save;g.save=(...a)=>{saves++;return save.apply(g,a);};saves=0;
    open(g,lot.id);g.save=save;assert.equal(saves,1,lot.id+' : une seule écriture');assert.equal(notes.length,1,lot.id+' : une seule annonce');
    assert.deepEqual(outside(g,lot.modules),rest,lot.id+' : monde, stocks, bâtiments, identifiants et tirages');
    const after=modules(g);for(const id of ALL)assert.equal(on(after[id]),lot.modules.includes(id),lot.id+' '+id);
    assert.match(K.open(lot.id).reason,/déjà/);assert.equal(K.actions().length,LOTS.length-1);
    const state=snap(g);assert.equal(g.restoreSave(copy(g.serialize())),true);assert.equal(snap(g),state,lot.id+' : reprise');
  }
});

test('nouveautés 219 : état de départ adapté à l’âge et à la vague',()=>{
  let wave=WAVE;const {g}=ancienne();while(!A.led(wave,g.world.seed))wave++;g.wave=wave;
  const amounts=g.world.nodes.map(n=>n.amount);for(const id of LOTS)open(g,id);
  // Saisons : premier assaut de printemps, puis l'année suit son cours.
  assert.equal(g.seasons219.current().id,'spring');assert.equal(g.seasons219.nightsLeft(),C.Seasons219Rules.assaults);
  g.wave=wave+C.Seasons219Rules.assaults;assert.equal(g.seasons219.current().id,'summer');g.wave=wave;
  for(const bad of [{from:0},{from:1.5},{from:wave},{from:-1}])assert.throws(()=>Seasons.validate({version:1,active:true,dayWave:0,...bad},{wave}),/Saisons/);
  assert.throws(()=>Seasons.validate({version:1,active:false,dayWave:0,from:2}),/Saisons/);
  // Aucune Meneuse au milieu de la journée, même si la vague en cours devait être menée ; la suivante l'est.
  const zombies=g.zombies.length;g.update(.1);assert.equal(g.zombies.length,zombies);assert.equal(g.abominations217.snapshot().led.status,'absent');assert.ok(A.nextLed(wave+1,g.world.seed)>wave);
  // Gisements : jamais la richesse de fondation, ni tout de suite ni à la reprise.
  assert.equal(modules(g).biomeNature219.deposits,'neutral');assert.equal(g.restoreSave(copy(g.serialize())),true);assert.deepEqual(g.world.nodes.map(n=>n.amount),amounts);
  // Voisins : pas de sabotage ni de réquisition à l'ouverture ; Relais sans demande en retard.
  const f=modules(g).factions219.factions;if(f.eteints)assert.ok(f.eteints.next>wave);if(f.garde)assert.equal(f.garde.open,0);
  assert.equal(modules(g).cityWater215.dry,0);assert.equal(modules(g).corpseChain217.exposure,0);
});

test('nouveautés 219 : les Éteints attendent leur tour, quelle que soit la graine',()=>{
  let seed=1;while(!Voisins.draw(seed).includes('eteints'))seed++;const {g}=ancienne({seed:String(seed)});assert.equal(g.world.seed,seed);
  open(g,'living');assert.equal(modules(g).factions219.factions.eteints.next,WAVE+C.Factions219Rules.eteints.everyWaves);
});

test('nouveautés 219 : un échec rend l’état antérieur exact',()=>{
  const {g}=ancienne(),K=g.campaignRenewal219,before=snap(g),fail=(id,why)=>{const log=errors(()=>assert.match(K.open(id).reason,/a échoué/));assert.equal(log.length,1);assert.match(String(log[0][1]),why);assert.equal(snap(g),before,id+' : retour exact');assert.equal(typeof g.save,'function');};
  const save=g.save,notify=g.notify;
  // Module qui lève, module qui refuse, au milieu d'un lot déjà entamé.
  const laws=g.cityLaws217;g.cityLaws217={...laws,activate(){throw Error('panne');}};fail('city',/panne/);g.cityLaws217={...laws,activate:()=>({ok:false,reason:'refus'})};fail('city',/refus/);g.cityLaws217=laws;
  // Module qui toucherait au stock.
  const weather=g.weather193;g.weather193={...weather,activate(){g.resources.wood+=1;return weather.activate();}};fail('region',/touché/);g.weather193=weather;
  // Sauvegarde devenue invalide.
  const S=globalThis.DeadwallSave,validate=S.validate;let armed=true;S.validate=raw=>{if(armed&&raw.expansions127?.modules?.tide219?.active)throw Error('invalide');return validate(raw);};fail('horde',/invalide/);armed=false;S.validate=validate;
  assert.equal(g.save,save);assert.equal(g.notify,notify);
  for(const id of LOTS)open(g,id);
});

test('nouveautés 219 : une campagne intermédiaire garde ce qu’elle a déjà',()=>{
  const {g}=ancienne({gone:ALL.filter(id=>!['factions217','cityLaws217','earthworks217','seasons219'].includes(id))}),K=g.campaignRenewal219,kept=modules(g);
  for(const id of LOTS)open(g,id);const now=modules(g);
  assert.deepEqual(now.factions217,kept.factions217);assert.deepEqual(now.cityLaws217,kept.cityLaws217);assert.deepEqual(now.earthworks217,kept.earthworks217);assert.equal(now.seasons219.from,undefined,'les saisons déjà suivies ne sont pas recalées');
  // Tout est ouvert : la fiche reste, pour dire ce qui est fermé et pourquoi.
  assert.equal(K.visible(),true);assert.deepEqual(K.actions(),[]);assert.ok(K.overview().rows.some(r=>r.label.startsWith('Fermé')));
});

test('nouveautés 219 : quatre vagues jouées par le moteur après ouverture à un âge avancé',t=>{
  const random=Math.random;let n=2;t.after(()=>{Math.random=random;});Math.random=()=>(n=n*16807%2147483647)/2147483647;
  const {g}=ancienne(),notes=watch(g),plain=C.wavePlan(WAVE,g.difficulty,g.signature,null).total;for(const id of LOTS)open(g,id);
  // Deux écarts du moteur à la reprise, présents aussi dans une campagne neuve : le numéro du plan de la vague finie, et la
  // cible d'un ouvrier parti vers un petit décor (il en rechoisit une).
  const stable=d=>{d.timestamp=0;if(d.wavePlan)d.wavePlan.wave=0;for(const u of d.units){delete u.state;delete u.targetNode;}return d;};
  let wave=g.wave,peak=0;
  for(let i=0;i<9000&&g.wave<WAVE+4;i++){
    if(g.phase!=='assault')g.phaseTime=Math.min(g.phaseTime,.5);
    else for(const z of [...g.zombies])if(!z.dead)g.killZombie(z);
    g.player.health=g.player.maxHealth;const core=g.core();core.health=core.maxHealth;g.resources.food=Math.max(g.resources.food,100);g.update(.1);
    assert.equal(g.gameOver,false);if(g.wavePlan)peak=Math.max(peak,g.wavePlan.total);
    if(g.wave!==wave){wave=g.wave;const d=copy(g.serialize());globalThis.DeadwallSave.validate(copy(d));assert.ok(!notes.some(n=>/Sauvegarde refusée/.test(n)));
      assert.equal(g.restoreSave(d),true);assert.deepEqual(stable(copy(g.serialize())),stable(d),'reprise à la vague '+wave);}
  }
  assert.equal(g.wave,WAVE+4);assert.ok(peak>0&&peak<plain*2,'vague de '+peak+' pour '+plain+' prévus');
  assert.equal(g.seasons219.current().id,'spring');
});
