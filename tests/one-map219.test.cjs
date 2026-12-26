'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../src/core.js'),P=require('../src/atlas-projection.js'),Scales=require('../src/exploration-scales.js'),Map1=require('../src/one-map219.js');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const root=path.join(__dirname,'..'),home=P.home({world:{seed:17117}});
const view=(span,x=home.x,y=home.y)=>({x,y,width:1000,height:600,scale:600/span});

test('échelles : mêmes identifiants et noms que le carnet, lues dans le zoom sans trou ni recouvrement',()=>{
  assert.deepEqual(Map1.SCALES.map(s=>s.id),Scales.SCALES.map(s=>s.id));
  assert.deepEqual(Map1.SCALES.slice(1).map(s=>s.name),Scales.SCALES.slice(1).map(s=>s.name));
  assert.ok(Object.isFrozen(Map1.SCALES)&&Map1.SCALES.every(Object.isFrozen));
  const order=Map1.SCALES.map(s=>s.id);let last=0;
  for(let span=20;span<=24576;span*=1.1){const i=order.indexOf(Map1.scaleOf(view(span),home,24576));assert.ok(i===last||i===last+1,'passage continu à '+span+' m');last=i;}
  assert.equal(last,2);
  assert.equal(Map1.scaleOf(view(P.RULES.citySpan),home),'abords');
  assert.equal(Map1.scaleOf(view(190,home.x+3000),home),'secteurs','une vue rapprochée loin de D-17 n’est pas la cité');
  // Monde sans bord : au début, la fenêtre entière est plus petite que la borne de région.
  assert.equal(Map1.scaleOf(view(3072),home,3072),'region');assert.equal(Map1.scaleOf(view(2400),home,3300),'secteurs');
});

// Partie factice : seuls les registres lus par le module, avec les formes des modules réels.
function city(extra={}){
  return{world:{seed:17117,nodes:[{id:1,type:'wood',amount:40,x:2048,y:1728}],cityGeometry202:0,sites:C.TERRITORY_SECTORS.map((d,i)=>({id:'site-'+i,name:d.name,theme:d.id,x:600+i*500,y:700+i*450}))},phase:'calm',
    core:()=>({x:2048,y:2048}),expeditions:{snapshot:()=>({sites:[]})},dayworks:{snapshot:()=>({sites:[]})},
    territories:{snapshot:()=>({sectors:Object.fromEntries(C.TERRITORY_SECTORS.map((d,i)=>[d.id,{status:i?'neutral':'lost',remaining:0,stock:0}]))})},
    frontier:{position:()=>({active:false,generation:3}),discoveries:()=>[],takenAmount:()=>0},
    explorationScales:{offers:()=>Scales.SCALES,needs:()=>[{id:'stock-wood',kind:'reserve',label:'Bois au plus bas',detail:'0 / 100.',scale:'abords',resource:'wood'}]},...extra};
}
const state=(extra={})=>({world:{seed:17117,size:8192,unbounded:false,pois:[{id:'P1',name:'Silo rouge',x:home.x+3000,y:home.y},{id:'P2',name:'Jamais noté',x:home.x,y:home.y}]},seen:['P1','P2'],notes:{P1:'danger'},pin:null,...extra});

test('la cité : le besoin désigne son lieu sur la carte ; les fronts ne sont un danger que pendant l’alerte et l’assaut',()=>{
  const g=city({fronts:['east']}),calm=Map1.facts(g,state(),'abords');
  assert.deepEqual(calm.dangers,[]);
  const spot=P.toRegion(2048,1728,g),[need]=calm.needs;
  assert.equal(need.name,'Bois au plus bas');assert.deepEqual(need.places,[{id:'gisement:wood',name:'Autour de D-17',text:'40 bois, à 10 m au nord',x:spot.x,y:spot.y}]);
  assert.deepEqual(calm.places.map(p=>p.id),['gisement:wood']);assert.equal(calm.places[0].name,'Bois autour de D-17');assert.equal(calm.places[0].text,'Gisement · 40 bois, à 10 m au nord de D-17.');
  g.phase='warning';const gate=P.gatesFor(g).find(q=>q.id==='east'),[front]=Map1.facts(g,state(),'abords').dangers;
  assert.deepEqual(front,{id:'front:east',name:'Front est',text:'La horde arrive de ce côté.',x:gate.x,y:gate.y});
  g.sectors219={all:()=>[{rank:1,name:'Centre',state:'held'},{rank:2,name:'Faubourg',state:'lost'}]};
  assert.deepEqual(Map1.facts(g,state(),'abords').dangers.map(d=>d.name),['Front est','Faubourg']);
  // Le même besoin, vu d'une autre échelle, n'apparaît pas s'il n'y a rien pour lui.
  assert.deepEqual(Map1.facts(g,state(),'region').needs,[]);
});

test('les routes : avant-postes, convois, routes coupées et quartiers perdus ; un quartier voilé par l’âge reste tu',()=>{
  const post={id:'P1',name:'Silo rouge',x:home.x+3000,y:home.y,guarded:true,path:[]};
  const g=city({outposts217:{roads:()=>[post]},roads219:{trips:()=>[{id:'P1',name:'Silo rouge',x:home.x+900,y:home.y,left:900,stopped:true}],cuts:()=>[{id:'P1',name:'Silo rouge',state:'cut',section:'Route de Clairval',effect:'Aucun convoi ne part.',remedy:'Dégagez l’épave.'}]}});
  const r=Map1.facts(g,state(),'secteurs');
  assert.deepEqual(r.places.map(p=>[p.name,p.text]),[['Silo rouge','Avant-poste · route gardée, à 3,0 km à l’est de D-17.'],['Convoi de Silo rouge','Arrêté, route barrée, à 900 m à l’est de D-17.']]);
  assert.deepEqual(r.dangers.map(d=>d.name),['Route coupée · Silo rouge',C.TERRITORY_SECTORS[0].name]);
  assert.equal(r.dangers[0].text,'Route de Clairval. Aucun convoi ne part. Dégagez l’épave.');assert.equal(r.dangers[0].x,post.x);
  assert.equal(r.dangers[1].x,P.toRegion(600,700,g).x);
  g.explorationScales={...g.explorationScales,offers:()=>[]};
  assert.deepEqual(Map1.facts(g,state(),'secteurs').dangers.map(d=>d.id),['road:P1']);
});

test('la région : repère, factions rencontrées, migration annoncée et notes de danger, rien d’autre',()=>{
  const g=city({factions217:{marks:()=>[{id:'rouleurs',text:'REPAIRE · Garage nord',x:home.x,y:home.y-2000},{id:'relais',text:'RELAIS · Halte',x:home.x-1000,y:home.y}],standing:id=>id==='rouleurs'?'Hostile':'Entente'},tide219:{mark:()=>({x:home.x+5000,y:home.y,wave:9,size:240})}});
  const s=state({pin:'P1'});s.world.towns=[{id:'t2',name:'Loin',x:home.x,y:home.y+9000},{id:'t1',name:'Clairval',x:home.x,y:home.y+4000}];
  const r=Map1.facts(g,s,'region');
  assert.deepEqual(r.places.map(p=>[p.name,p.text]),[['Silo rouge','Repère choisi, à 3,0 km à l’est de D-17.'],['RELAIS · Halte','Entente, à 1,0 km à l’ouest de D-17.'],['Clairval','Ville nommée, à 4,0 km au sud de D-17.'],['Loin','Ville nommée, à 9,0 km au sud de D-17.']]);
  assert.deepEqual(r.dangers.map(d=>[d.name,d.text]),[['REPAIRE · Garage nord','Hostile, à 2,0 km au nord de D-17.'],['Migration · vague 9','240 infectés, à 5,0 km à l’est de D-17.'],['Silo rouge','Votre note : danger, à 3,0 km à l’est de D-17.']]);
});

test('peintre : anneaux et triangles seulement dans le cadre, sans position rien n’est dessiné',()=>{
  const calls=[],c=new Proxy({measureText:()=>({width:40})},{get:(o,k)=>k in o?o[k]:(...a)=>{calls.push(k);},set:()=>true}),cam=P.camera(1000,600,8192);cam.fit(home.x,home.y,2400);
  const at=(x,y)=>({id:'a',name:'Lieu',text:'',x,y}),data={needs:[{places:[at(home.x,home.y),at(home.x+1,home.y),at(home.x+9000,home.y)]}],dangers:[at(home.x+400,home.y),at(undefined,undefined)]};
  assert.equal(Map1.paint(c,cam,data),2,'deux lieux confondus ne font qu’un anneau');assert.equal(calls.filter(k=>k==='save').length,calls.filter(k=>k==='restore').length);
});

test('vraie page : boutons et touches changent d’échelle, le carnet y mène, la partie ne change pas',async()=>{
  const {g,doc}=bootDocument134(),kinds=[];await new Promise(r=>setTimeout(r,0));
  assert.ok(g.oneMap219,'module installé');g.startNew('standard','17117','classic','balanced',false);g.campaignIntro132.skip();
  const before=JSON.stringify({...g.serialize(),timestamp:0}),rng=Math.random;Math.random=()=>{throw Error('tirage interdit');};
  try{
    assert.equal(g.oneMap219.open('abords'),true);assert.equal(g.oneMap219.current(),'abords');
    const map=doc.getElementById('frontierMap');
    for(const id of ['secteurs','region']){doc.getElementById('oneMap219-'+id).click();kinds.push(g.oneMap219.current());assert.equal(doc.getElementById('oneMap219-'+id).getAttribute('aria-pressed'),'true');}
    assert.deepEqual(kinds,['secteurs','region']);
    assert.equal(g.oneMap219.step(-1),true);assert.equal(g.oneMap219.current(),'secteurs');g.oneMap219.step(-1);g.oneMap219.step(-1);assert.equal(g.oneMap219.current(),'abords','la cité est la plus proche');
    // La molette de l'atlas traverse les trois échelles sans autre commande.
    const seen=new Set();for(let i=0;i<30;i++){map.atlas.zoom(1/1.4);seen.add(g.oneMap219.current());}assert.deepEqual([...seen],['abords','secteurs','region']);
    for(const id of ['frontierFit','frontierLocate','frontierMinus','frontierPlus','frontierEnter','atlasHome','atlasMeasure','atlasExpand'])assert.ok(doc.getElementById(id),'contrôle conservé : '+id);
    for(const id of ['abords','secteurs','region'])assert.ok(doc.getElementById('oneMapOpen219-'+id));
  }finally{Math.random=rng;}
  g.showCommand(false);assert.equal(JSON.stringify({...g.serialize(),timestamp:0}),before,'aucune écriture dans la sauvegarde');
  assert.equal(Object.keys(g.serialize()).some(k=>/oneMap/i.test(k)),false);
});

test('livraison : script public après ses propriétaires, en cache hors ligne',()=>{
  const html=fs.readFileSync(path.join(root,'index.html'),'utf8'),at=s=>html.indexOf('src="src/'+s+'"');
  assert.ok(at('one-map219.js')>at('exploration-needs217.js')&&at('exploration-needs217.js')>at('atlas-render.js'));
  assert.ok(fs.readFileSync(path.join(root,'sw.js'),'utf8').includes('"src/one-map219.js"'));
  assert.doesNotMatch(fs.readFileSync(path.join(root,'src/one-map219.js'),'utf8'),/Math\.random|Date\.now|performance\.now|setInterval/);
});

test('monde sans bord : au premier jour, les trois échelles restent distinctes sur une carte de trois kilomètres',async()=>{
  const {g}=bootDocument134();await new Promise(r=>setTimeout(r,0));
  g.startNew('standard','17117','classic','balanced',true,undefined,true);g.campaignIntro132.skip();
  assert.equal(g.frontier.position().generation,12);
  for(const id of ['abords','secteurs','region']){assert.equal(g.oneMap219.open(id),true);assert.equal(g.oneMap219.current(),id);}
});
