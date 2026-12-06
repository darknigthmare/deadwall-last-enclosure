'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),N=require('../src/biome-nature219.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const {ready,arrive,dead}=require('./helpers/wildlife190.cjs');
const root=path.join(__dirname,'..'),R=C.BiomeNature219Rules,F=C.Biome217Rules.families,IDS=Object.keys(F),T=b=>globalThis.DeadwallTactics.footprint(b);
const near=(a,b,message,eps=1e-9)=>assert.ok(Math.abs(a-b)<eps,(message||'')+' : '+a+' ≠ '+b);
const copy=v=>JSON.parse(JSON.stringify(v));
// Familles des graines de référence (voir tests/biome217.test.cjs).
const FOREST='17117',HIGHLAND='1',WETLAND='42';
function boot(){const {g}=bootDocument134(),notes=[],notify=g.notify.bind(g);g.notify=(message,kind)=>{notes.push(String(message));return notify(message,kind);};return{g,notes};}
function start(g,seed){assert.notEqual(g.startNew('standard',seed),false);g.campaignIntro132?.skip?.();return g;}
const state=g=>g.serialize().expansions127.modules.biomeNature219,mine=notes=>notes.filter(m=>m.startsWith('Gisements de D-17 relevés'));
function old(g){const data=copy(g.serialize());delete data.expansions127.modules.biomeNature219;assert.equal(g.restoreSave(data),true);return g;}
const totals=g=>g.world.nodes.reduce((sum,n)=>{sum[n.type]=(sum[n.type]||0)+n.amount;return sum;},{});
function building(g,type,dx){const core=g.core(),Building=core.constructor,b=new Building(g.nextId++,type,T(core).x+dx,T(core).y,0,1);b.health=b.def.health;g.world.add(b);g.refreshMetrics(true);return b;}

test('milieu et nature 219 : règles gelées et modestes, état validé strictement',()=>{
  assert.ok(Object.isFrozen(R)&&Object.isFrozen(R.production)&&Object.isFrozen(R.nature)&&Object.isFrozen(R.deposits));
  assert.deepEqual(Object.keys(R.nature),IDS,'une ligne par famille de milieu');
  assert.deepEqual(R.production,{wood:['lumber'],stone:['quarry','cementWorks'],scrap:['scrapyard','recyclingPlant']});
  for(const[key,types]of Object.entries(R.production))for(const type of types)assert.ok(C.BUILDINGS[type].production[key]>0,type+' produit bien '+key);
  for(const id of IDS){
    const n=R.nature[id],keys=Object.keys(n);assert.ok(Object.isFrozen(n),id);
    assert.equal(keys.length,2,id+' : un avantage et une contrainte');assert.ok(keys.every(k=>['forage','game','fish'].includes(k)),id);
    const values=Object.values(n);assert.equal(values.filter(v=>v>1).length,1,id);assert.equal(values.filter(v=>v<1).length,1,id);
    assert.ok(values.every(v=>v>=.8&&v<=1.2),id+' : ampleur modérée, ±10 à 20 %');
  }
  assert.deepEqual(R.deposits,{rich:1.15,poor:.85});
  const core=fs.readFileSync(path.join(root,'src/core.js'),'utf8');
  assert.ok(core.indexOf('C.Biome217Rules=')<core.indexOf('C.BiomeNature219Rules=')&&core.indexOf('C.BiomeNature219Rules=')<core.indexOf('C.Weather193Rules='));
  assert.deepEqual(N.validate(undefined),{version:1,active:false,deposits:null});assert.deepEqual(N.initial(),N.validate(undefined));
  assert.deepEqual(N.fresh(),{version:1,active:true,deposits:null});
  for(const deposits of [null,'neutral',...IDS])assert.deepEqual(N.validate({version:1,active:true,deposits}),{version:1,active:true,deposits});
  for(const bad of [null,[],'219',{},{version:1},{version:2,active:true,deposits:null},{version:1,active:1,deposits:null},{version:1,active:true,deposits:'jungle'},
    {version:1,active:true,deposits:'toString'},{version:1,active:true,deposits:1},{version:1,active:false,deposits:'forest'},{version:1,active:true,deposits:null,extra:1},{version:1,active:true}])
    assert.throws(()=>N.validate(bad),/Milieu et nature 219 invalide/);
});

test('milieu et nature 219 : facteurs purs — production, gestes de terrain, richesse des gisements',()=>{
  // Production : seuls les bâtiments de la table, avec le facteur de récolte de leur famille.
  assert.equal(N.productionFactor('forest','lumber','wood'),1.15);assert.equal(N.productionFactor('brownfield','lumber','wood'),.85);
  assert.equal(N.productionFactor('highland','quarry','stone'),1.2);assert.equal(N.productionFactor('highland','cementWorks','stone'),1.2);assert.equal(N.productionFactor('farmland','quarry','stone'),.85);
  assert.equal(N.productionFactor('brownfield','scrapyard','scrap'),1.2);assert.equal(N.productionFactor('wetland','recyclingPlant','scrap'),.85);
  for(const [family,type,key]of [['forest','farm','food'],['forest','lumber','scrap'],['forest','dualRecovery150','wood'],['forest','quarry','stone'],[null,'lumber','wood'],['neutral','lumber','wood'],['toString','lumber','wood'],['forest','lumber','farm']])
    assert.equal(N.productionFactor(family,type,key),1,[family,type,key].join(' '));
  // Gestes : la table, 1 hors table.
  assert.equal(N.natureFactor('forest','forage'),1.2);assert.equal(N.natureFactor('forest','fish'),.9);assert.equal(N.natureFactor('forest','game'),1);
  assert.equal(N.natureFactor('wetland','fish'),1.2);assert.equal(N.natureFactor('highland','game'),1.15);assert.equal(N.natureFactor(null,'fish'),1);assert.equal(N.natureFactor('forest','toString'),1);
  // Gisements : bois, pierre et ferraille seulement ; une famille dont l'effet porte sur les fermes ou la pluie n'y touche pas.
  assert.equal(N.depositFactor('forest','wood'),1.15);assert.equal(N.depositFactor('forest','food'),1);assert.equal(N.depositFactor('forest','stone'),1);
  assert.equal(N.depositFactor('farmland','stone'),.85);assert.equal(N.depositFactor('wetland','scrap'),.85);assert.equal(N.depositFactor('highland','stone'),1.15);
  assert.equal(N.depositFactor('brownfield','scrap'),1.15);assert.equal(N.depositFactor('brownfield','wood'),.85);assert.equal(N.depositFactor('neutral','wood'),1);
  const d=N.describe('brownfield');assert.ok(Object.isFrozen(d));
  assert.deepEqual(d.nature.map(e=>e.text),['cueillette et ramassage −15 %','pêche +10 %']);
  assert.deepEqual(d.production.map(e=>e.text),['scierie −15 %','centre de recyclage +20 %','usine de valorisation +20 %']);
  assert.deepEqual(d.deposits.map(e=>e.text),['gisements de bois −15 %','gisements de ferraille +15 %']);
  assert.deepEqual(N.describe(null),{family:null,nature:[],production:[],deposits:[]});
});

test('milieu et nature 219 : forêt — gisements enrichis une fois, scierie plus rapide, ancienne campagne inchangée',()=>{
  const {g,notes}=boot();start(g,FOREST);
  // Appliqué à la fondation, avant tout pas de simulation et sans construire la région.
  assert.deepEqual(state(g),{version:1,active:true,deposits:'forest'});assert.equal(g.frontier.worldReady(),false,'la fondation ne construit pas la région');
  const generated=type=>g.world.nodes.filter(n=>n.type===type).reduce((sum,n)=>sum+(n.origin219??n.maxAmount),0);
  const before=totals(g),ids=g.world.nodes.map(n=>n.id),places=g.world.nodes.map(n=>[n.x,n.y]),origin=type=>g.world.nodes.filter(n=>n.type===type).reduce((sum,n)=>sum+n.maxAmount,0),woodOrigin=generated('wood'),stoneOrigin=origin('stone');
  const rich=g.world.nodes.filter(n=>n.type==='wood'&&!n.sceneryKind),decor=g.world.nodes.filter(n=>n.type==='wood'&&n.sceneryKind),sum=(list,key)=>list.reduce((total,n)=>total+n[key],0);
  assert.ok(rich.length>20&&decor.length>0);assert.ok(rich.every(n=>n.origin219>0&&Math.abs(n.maxAmount-n.origin219*1.15)<1e-9&&(n.depleted?n.amount===0:Math.abs(n.amount-n.maxAmount)<1e-9)),'bois enrichi dès la fondation');
  assert.ok(g.world.nodes.filter(n=>n.type!=='wood'||n.sceneryKind).every(n=>n.origin219===undefined),'ni les autres gisements ni les petits décors ne sont touchés');
  near(origin('wood'),sum(rich,'origin219')*1.15+sum(decor,'maxAmount'),'quantité d’origine affichée',1e-6);near(woodOrigin,sum(rich,'origin219')+sum(decor,'maxAmount'),'quantité générée',1e-6);
  assert.match(g.biomeNature219.overview().rows.find(r=>r.label==='Gisements').value,/^Gisements de bois \+15 %\. Appliqué une fois, à la fondation/,'lisible avant même le relevé de biome217');
  const founded=g.world.nodes.map(n=>n.amount);g.update(.05);
  assert.deepEqual(g.world.nodes.map(n=>n.amount),founded,'le premier pas de simulation ne change la quantité d’aucun gisement');
  for(let i=0;i<9;i++)g.update(.05);
  assert.deepEqual(state(g),{version:1,active:true,deposits:'forest'});assert.equal(g.biome217.family(),'forest','le relevé tardif de biome217 rend la même famille que la sonde');
  const after=totals(g);
  for(const key of ['wood','scrap','stone','food','fuel'])near(after[key],before[key],key+' inchangé par la simulation',1e-9);
  assert.deepEqual(g.world.nodes.map(n=>n.id),ids,'aucun gisement créé ni retiré');assert.deepEqual(g.world.nodes.map(n=>[n.x,n.y]),places,'aucun gisement déplacé');
  near(origin('stone'),stoneOrigin,'pierre : quantité d’origine inchangée');near(sum(rich,'origin219')+sum(decor,'maxAmount'),woodOrigin,'la quantité générée reste lisible pour la fiche de graine',1e-6);
  assert.match(g.seedCard217?.card?.().lines.find(l=>l[0]==='Ouverture')?.[1]||'Bois',/^Bois/);
  assert.deepEqual(mine(notes),['Gisements de D-17 relevés : gisements de bois +15 %. Le milieu pèse aussi sur la production, la cueillette, le gibier et la pêche.']);
  for(let i=0;i<60;i++)g.update(.05);near(totals(g).wood<=after.wood?1:0,1,'jamais réappliqué');assert.equal(mine(notes).length,1);
  // Facteurs lus par le jeu.
  const n=g.biomeNature219;assert.equal(n.active(),true);assert.equal(n.family(),'forest');
  assert.equal(n.factor('forage'),1.2);assert.equal(n.factor('fish'),.9);assert.equal(n.factor('game'),1);
  assert.equal(n.yieldFactor({type:'lumber'},'wood'),1.15);assert.equal(n.yieldFactor({type:'farm'},'food'),1);assert.equal(n.yieldFactor(null,'wood'),1);
  // Production réelle d'une scierie en une seconde, rapportée à son débit nominal.
  assert.equal(g.phase,'calm');g.phaseTime=1e6;
  const mill=building(g,'lumber',8);assert.equal(mill.completed,true);
  const rate=()=>{g.resources.wood=100;const w=g.resources.wood;g.economyTick(1);return(g.resources.wood-w)/C.BUILDINGS.lumber.production.wood;};
  const fast=rate();near(fast,1.15,'scierie, forêt',1e-6);
  // Bilan de production : même facteur que la simulation.
  const report=globalThis.DeadwallOperations.logistics({resources:g.resources,storage:g.storage,population:0,buildings:[mill],hasResearch:()=>false,yieldFactor:(b,key)=>n.yieldFactor(b,key)});
  near(report.rows.find(r=>r.key==='wood').production,C.BUILDINGS.lumber.production.wood*60*1.15,'bilan',1e-6);
  // Fiche.
  const view=n.overview(),value=label=>view.rows.find(r=>r.label===label).value;
  assert.match(view.summary,/bâtie en forêt/);assert.match(value('Production'),/^Scierie \+15 %\./);assert.match(value('Nature'),/^Cueillette et ramassage \+20 %, pêche −10 %\./);assert.match(value('Gisements'),/^Gisements de bois \+15 %\. Appliqué une fois/);
  assert.deepEqual(n.actions(),[]);assert.equal(g.expansions.get('biomeNature219').title,'Milieu et nature');
  // Sauvegarde et reprise : quantités gardées, rien de rejoué, quantité d'origine réalignée.
  const saved=copy(g.serialize());assert.doesNotThrow(()=>require('../src/save.js').validate(copy(saved)));
  assert.equal(g.restoreSave(copy(saved)),true);for(let i=0;i<10;i++)g.update(.05);
  assert.deepEqual(state(g),{version:1,active:true,deposits:'forest'});assert.equal(mine(notes).length,1,'la reprise ne rejoue pas le relevé');
  const wood=g.world.nodes.filter(x=>x.type==='wood'&&!x.depleted);
  assert.ok(wood.length>20&&wood.every(x=>x.amount<=x.maxAmount+1e-9),'aucun gisement au-dessus de sa quantité d’origine après la reprise');
  // La même campagne privée de la règle : facteurs à 1, scierie au débit nominal, aucun gisement retouché.
  old(g);assert.deepEqual(state(g),N.initial());assert.equal(n.active(),false);assert.equal(n.family(),null);
  const amounts=g.world.nodes.map(x=>x.amount);for(let i=0;i<30;i++)g.update(.05);
  assert.deepEqual(state(g),N.initial(),'jamais activée en cours de campagne');
  assert.ok(g.world.nodes.every((x,i)=>x.amount<=amounts[i]+1e-9),'aucun gisement enrichi');
  for(const k of ['forage','game','fish'])assert.equal(n.factor(k),1);assert.equal(n.yieldFactor({type:'lumber'},'wood'),1);
  g.phaseTime=1e6;const legacyMill=[...g.world.buildings.values()].find(b=>b.type==='lumber');assert.ok(legacyMill);
  near(rate(),1,'scierie, ancienne campagne',1e-6);
  assert.match(n.overview().summary,/commencé avant cette règle/);
});

test('milieu et nature 219 : deux autres graines, deux autres ouvertures',()=>{
  const {g}=boot();
  const deposits=type=>g.world.nodes.filter(n=>n.type===type&&!n.sceneryKind),generated=type=>deposits(type).reduce((sum,n)=>sum+(n.origin219??n.maxAmount),0),shown=type=>deposits(type).reduce((sum,n)=>sum+n.maxAmount,0);
  start(g,HIGHLAND);assert.equal(state(g).deposits,'highland','dès la fondation');assert.equal(g.frontier.worldReady(),false);
  near(shown('stone'),generated('stone')*1.15,'pierre, hauteurs',1e-6);near(shown('wood'),generated('wood'),'bois, hauteurs');
  let before=totals(g);for(let i=0;i<10;i++)g.update(.05);
  assert.equal(state(g).deposits,'highland');near(totals(g).stone,before.stone,'pierre : aucun ajustement en cours de partie',1e-6);near(totals(g).wood,before.wood,'bois, hauteurs',1e-6);
  assert.equal(g.biome217.family(),'highland');
  assert.equal(g.biomeNature219.yieldFactor({type:'quarry'},'stone'),1.2);assert.equal(g.biomeNature219.factor('game'),1.15);assert.equal(g.biomeNature219.factor('fish'),.85);
  start(g,WETLAND);assert.equal(state(g).deposits,'wetland','dès la fondation');assert.equal(g.frontier.worldReady(),false);
  near(shown('scrap'),generated('scrap')*.85,'ferraille, zone humide',1e-6);near(shown('stone'),generated('stone'),'pierre, zone humide');
  before=totals(g);for(let i=0;i<10;i++)g.update(.05);
  assert.equal(state(g).deposits,'wetland');near(totals(g).scrap,before.scrap,'ferraille : aucun ajustement en cours de partie',1e-6);near(totals(g).stone,before.stone,'pierre, zone humide',1e-6);
  assert.equal(g.biome217.family(),'wetland');
  assert.equal(g.biomeNature219.yieldFactor({type:'scrapyard'},'scrap'),.85);assert.equal(g.biomeNature219.factor('fish'),1.2);assert.equal(g.biomeNature219.factor('game'),.9);
});

test('milieu et nature 219 : la sonde des milieux rend la famille du vrai monde, pour bien moins cher',()=>{
  const W=require('../src/frontier-world.js'),B=require('../src/biome217.js'),K=C.Biome217Rules,current={detailVersion:13,ecologyVersion:1,hydrologyVersion:1};
  // Graines de référence et graine du test de conservation 206, avec les versions d'une campagne neuve.
  const cases=[[17117,current,'forest'],[1,current,'highland'],[42,current,'wetland'],[84329,current,null],[1872799123,{...current,landscape189:'balanced'},'highland'],[42,{...current,landscape189:'balanced'},null]];
  let probing=0,building=0;
  for(const [seed,effects,expected] of cases){
    let t=process.hrtime.bigint();const probe=W.biomeProbe(seed,11,effects),family=B.dominant(probe);probing+=Number(process.hrtime.bigint()-t);
    t=process.hrtime.bigint();const world=W.create(seed,11,effects),real=B.dominant(world);building+=Number(process.hrtime.bigint()-t);
    assert.equal(family,real,'graine '+seed+' : sonde et monde réel');if(expected)assert.equal(family,expected,'graine '+seed);
    assert.deepEqual(probe.home,world.home,'graine '+seed+' : même emprise de D-17');assert.deepEqual(Object.keys(probe),['home','biomeAt']);
    // Chaque point du relevé, identifiant de milieu compris.
    for(let dy=-K.radius;dy<=K.radius;dy+=K.step)for(let dx=-K.radius;dx<=K.radius;dx+=K.step)
      assert.equal(probe.biomeAt(probe.home.x+dx,probe.home.y+dy)?.id,world.biomeAt(world.home.x+dx,world.home.y+dy)?.id,'graine '+seed+' point '+dx+','+dy);
  }
  assert.ok(probing<building/2,'la sonde coûte une fraction de la région : '+Math.round(probing/1e6)+' ms contre '+Math.round(building/1e6)+' ms');
  // Avant la génération 6 : aucun milieu, donc aucune famille ; versions refusées comme par `create`.
  assert.equal(B.dominant(W.biomeProbe(17117,4,{})),null);assert.equal(W.biomeProbe(17117,4,{}).biomeAt(4096,4096),null);
  assert.throws(()=>W.biomeProbe(17117,13,{}),/Version du monde inconnue/);assert.throws(()=>W.biomeProbe(-1,11,current),/Graine régionale invalide/);
  assert.throws(()=>W.biomeProbe(17117,11,{ecologyVersion:0,hydrologyVersion:1}),/Hydrologie régionale inconnue/);
});

test('milieu et nature 219 : sonde en échec ou sauvegarde de fondation — jamais d’ajustement pendant un pas',()=>{
  const {g,notes}=boot(),W=globalThis.DeadwallFrontierWorld,amounts=()=>g.world.nodes.map(n=>n.amount);
  // Sonde indisponible à la fondation : rien n'est appliqué, et le premier pas fige des gisements inchangés.
  const real=W.biomeProbe;W.biomeProbe=()=>{throw Error('sonde indisponible');};
  let foundation;
  try{start(g,'84329');assert.deepEqual(state(g),N.fresh());foundation=copy(g.serialize());}finally{W.biomeProbe=real;}
  const generated=amounts();g.update(.05);
  assert.deepEqual(state(g),{version:1,active:true,deposits:'neutral'});assert.deepEqual(amounts(),generated,'aucune quantité modifiée pendant le pas');
  for(let i=0;i<20;i++)g.update(.05);assert.equal(state(g).deposits,'neutral','jamais rattrapé en cours de partie');assert.equal(mine(notes).length,0);
  assert.match(g.biomeNature219.overview().rows.find(r=>r.label==='Gisements').value,/^Inchangés\.$/);
  // La sauvegarde prise à la fondation, avant l'application (forme écrite par la version précédente) : la richesse est
  // appliquée à la reprise, hors de tout pas de simulation, puis plus jamais.
  assert.equal(g.restoreSave(copy(foundation)),true);
  const family=state(g).deposits;assert.ok(IDS.includes(family),'famille relevée à la reprise : '+family);assert.equal(mine(notes).length,1);
  const restored=amounts();assert.equal(restored.length,generated.length);
  g.world.nodes.forEach((n,i)=>near(n.amount,generated[i]*(n.sceneryKind?1:N.depositFactor(family,n.type)),'gisement '+n.id,1e-9));
  assert.ok(g.world.nodes.some((n,i)=>n.amount!==generated[i]),'la richesse a bien été appliquée');
  for(let i=0;i<10;i++)g.update(.05);
  assert.ok(g.world.nodes.every((n,i)=>n.amount<=restored[i]+1e-9),'aucun enrichissement pendant la simulation');assert.equal(state(g).deposits,family);assert.equal(g.biome217.family(),family);
  assert.equal(g.restoreSave(copy(g.serialize())),true);assert.equal(mine(notes).length,1,'une seconde reprise ne rejoue rien');
});

test('milieu et nature 219 : la pêche et la préparation du gibier suivent le milieu, quantités inchangées',()=>{
  const W=C.WildlifeHarvest190Rules;
  {const {g}=ready(),q=arrive(g,'fish'),offer=g.wildHarvest190.quote('fish',q.id);
   assert.equal(offer.ok,true,offer.reason);assert.equal(g.biomeNature219.family(),'forest');
   near(offer.seconds,W.fishSeconds/.9,'pêche en forêt : plus lente');assert.equal(offer.amount,W.yields[q.species],'la prise ne change pas');
   const fake=Object.freeze({...g.biomeNature219,factor:k=>k==='fish'?1.2:1});const real=g.biomeNature219;g.biomeNature219=fake;
   try{near(g.wildHarvest190.quote('fish',q.id).seconds,W.fishSeconds/1.2,'pêche en zone humide : plus rapide');}finally{g.biomeNature219=real;}}
  {const {g}=ready(),q=dead(g),offer=g.wildHarvest190.quote('harvest',q.id);
   assert.equal(offer.ok,true,offer.reason);const base=offer.seconds;
   const real=g.biomeNature219;g.biomeNature219=Object.freeze({...real,factor:k=>k==='game'?1.15:1});
   try{const quick=g.wildHarvest190.quote('harvest',q.id);near(quick.seconds,base/1.15,'gibier en hauteurs : plus rapide');assert.equal(quick.amount,offer.amount);}finally{g.biomeNature219=real;}}
});

test('milieu et nature 219 : la cueillette suit le milieu, le lot reste entier',()=>{
  const {g}=boot();start(g,FOREST);
  const Forage=require('../src/biome-forage193.js'),w=g.frontier.world();let node=null,point=null;
  const cx=Math.floor(w.home.x/256),cy=Math.floor(w.home.y/256);
  for(let ring=2;ring<=9&&!node;ring++)for(let dy=-ring;dy<=ring&&!node;dy++)for(let dx=-ring;dx<=ring&&!node;dx++)for(const q of Forage.chunk(w,cx+dx,cy+dy)){
    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const p={x:q.x+Math.cos(a),y:q.y+Math.sin(a)};if(!w.blocked(p.x,p.y,.32,0,null)&&w.movementLine(p,q,0,null,null,.05)){node=q;point=p;break;}}
    if(node)break;
  }
  assert.ok(node,'un ramassage réel, d’accès libre');
  const raw=copy(g.serialize());Object.assign(raw.frontier,{active:true,anchor:{x:g.player.x,y:g.player.y},...point,z:0,inside:null});assert.equal(g.restoreSave(raw),true);g.togglePause(false);g.releaseInputs();
  const offer=g.forage193.quote(node.id);assert.equal(offer.ok,true,offer.reason);
  near(offer.seconds,node.seconds/1.2,'cueillette en forêt : plus rapide');assert.equal(offer.amount,node.amount);
  old(g);g.togglePause(false);g.releaseInputs();
  const plain=g.forage193.quote(node.id);assert.equal(plain.ok,true,plain.reason);assert.equal(plain.seconds,node.seconds,'ancienne campagne : durée d’origine');
});

test('milieu et nature 219 : module branché sans effet de bord',()=>{
  const read=file=>fs.readFileSync(path.join(root,file),'utf8'),src=read('src/biome-nature219.js');
  assert.doesNotMatch(src,/Math\.random|setTimeout|setInterval|Date\.now|\.random\b/);
  const html=read('index.html');assert.ok(html.indexOf('src/biome217.js')<html.indexOf('src/biome-nature219.js'));
  assert.ok(read('sw.js').includes('"src/biome-nature219.js"'));
  assert.ok(read('src/expansion-kit.js').includes("'biomeNature219'"));
  const ui=read('src/expansion-ui.js');assert.ok(ui.includes("biomeNature219:'biomeNature219'")&&ui.includes("biomeNature219:'Milieu et nature'"));
  // Les modules propriétaires lisent le facteur ; ce module n'écrit ni stock ni sac.
  assert.doesNotMatch(src,/\.resources\[|\.carry\[/);
  assert.ok(read('src/forage193.js').includes("g.biomeNature219?.factor('forage')??1"));
  assert.ok(read('src/wildlife-harvest190.js').includes("g.biomeNature219?.factor('fish')??1")&&read('src/wildlife-harvest190.js').includes("g.biomeNature219?.factor('game')??1"));
});
