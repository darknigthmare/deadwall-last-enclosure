// Repli sur l'enceinte intérieure et brèches nommées (docs/GAME_BIBLE.md §8.1).
// Ce module compose des ordres déjà existants : repli des sections, ordre de repli des ouvriers
// et mode des portes. Il n'ajoute ni stock, ni dégât, ni tirage, ni valeur d'équilibrage :
// chaque effet passe par la commande de son propriétaire, avec ses propres refus.
// Campagnes neuves (`shelter` de src/sectors219.js) : le repli général se fait DANS l'enceinte choisie. Habitants aux
// logements réels de cette enceinte, sections près de ses portes ; une porte verrouillée se rouvre tant que quelqu'un est
// dehors ; si l'enceinte tombe, le repli passe à celle encore fermée. Les autres campagnes rentrent toujours au centre.
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DeadwallFallbackOrder=api;
 if(root.DEADWALL)api.register(root.DEADWALL);
 if(root.document){
  const mount=()=>root.setTimeout(()=>{if(root.DEADWALL)api.install(root.DEADWALL,root.document);},0);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
})(globalThis,function(root){
 'use strict';
 const CHECK_SECONDS=.5,BREACH_QUIET_SECONDS=4;
 // État sauvegardé (module additif `fallback217`) : l'ordre de repli en cours, les portes qu'il a
 // verrouillées avec leur mode précédent, les brèches encore ouvertes et la ligne de repli choisie.
 const MODES=['fighters','everyone'],SIDE_IDS=['north','east','south','west'],GATE_MODES=['auto','open','closed'],MAX_ID=0x7ffffffe,MAX_ENTRIES=512,MAX_LINE=8;
 const KEYS=['version','mode','sealed','gates','breaches','line'];
 function initial(){return{version:1,mode:null,sealed:false,gates:[],breaches:[],line:1};}
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Repli 217 invalide.');},id=v=>Number.isInteger(v)&&v>=1&&v<=MAX_ID,cell=v=>Number.isInteger(v)&&v>=-8&&v<=1024,size=v=>Number.isInteger(v)&&v>=1&&v<=64;
  // `reopened` (facultatif) : portes verrouillées par le Commandant, rouvertes le temps du repli, à refermer ensuite.
  const late=Boolean(raw&&typeof raw==='object'&&Object.hasOwn(raw,'reopened'));
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||Object.keys(raw).length!==KEYS.length+(late?1:0)||Object.keys(raw).some(k=>!KEYS.includes(k)&&k!=='reopened'))bad();
  if(late&&(raw.mode!=='everyone'||!Array.isArray(raw.reopened)||!raw.reopened.length||raw.reopened.length>MAX_ENTRIES||new Set(raw.reopened).size!==raw.reopened.length||!raw.reopened.every(id)))bad();
  if(raw.mode!==null&&!MODES.includes(raw.mode)||typeof raw.sealed!=='boolean'||raw.sealed&&raw.mode!=='everyone'||!Number.isInteger(raw.line)||raw.line<1||raw.line>MAX_LINE)bad();
  if(!Array.isArray(raw.gates)||raw.gates.length>MAX_ENTRIES||!Array.isArray(raw.breaches)||raw.breaches.length>MAX_ENTRIES||raw.mode===null&&raw.gates.length)bad();
  const seen=new Set(),gates=raw.gates.map(g=>{if(!Array.isArray(g)||g.length!==2||!id(g[0])||seen.has(g[0])||!GATE_MODES.includes(g[1])||g[1]==='closed')bad();seen.add(g[0]);return[g[0],g[1]];});
  // `of` (facultatif) : l'ouvrage qui a donné son nom à une rupture de plusieurs ouvrages.
  const open=new Set(),breaches=raw.breaches.map(b=>{
   const part=Boolean(b&&typeof b==='object'&&Object.hasOwn(b,'of'));
   if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).length!==(part?8:7)||part&&!id(b.of)||!id(b.id)||open.has(b.id)||!SIDE_IDS.includes(b.side)||typeof b.name!=='string'||!b.name||b.name.length>80||!cell(b.x)||!cell(b.y)||!size(b.w)||!size(b.h))bad();
   open.add(b.id);return{id:b.id,side:b.side,name:b.name,x:b.x,y:b.y,w:b.w,h:b.h,...(part?{of:b.of}:{})};});
  return{version:1,mode:raw.mode,sealed:raw.sealed,gates,breaches,line:raw.line,...(late?{reopened:[...raw.reopened]}:{})};
 }
 // L'enregistrement se fait dès le chargement du script : une campagne reprise avant la mise en place
 // de l'interface doit déjà trouver son validateur. L'état reçu attend alors l'installation.
 // Clé partagée : le module peut être chargé deux fois (script, puis `require` dans un test).
 const OWNER=Symbol.for('deadwall.fallback217.owner');
 function register(g){
  if(!g?.expansions?.register||g[OWNER])return false;
  const owner={live:null,early:undefined};Object.defineProperty(g,OWNER,{value:owner,enumerable:false});
  g.expansions.register({id:'fallback217',title:'Repli et secteurs',validate,
   snapshot:()=>owner.live?owner.live.snapshot():owner.early?validate(owner.early):initial(),
   overview:()=>owner.live?owner.live.overview():{summary:'Les ordres de repli se donnent dans l’onglet Situation du carnet.',rows:[]},
   actions:()=>[],
   restore:raw=>{const saved=validate(raw);if(owner.live)owner.live.accept(saved);else owner.early=saved;},
   reset:()=>{owner.early=undefined;owner.live?.accept(undefined);}});
  return true;
 }
 const SIDES=Object.freeze({north:'nord',east:'est',south:'sud',west:'ouest'});
 const many=(n,one,several)=>n+' '+(n>1?several:one);
 const alive=entity=>Boolean(entity&&!entity.dead&&entity.health>0);
 // Zone tenue autour du centre : tout ce qu'on atteint depuis le centre sans franchir un mur ni une porte,
 // quel que soit le mode de la porte. `closed` vaut faux si cette zone touche le bord de la carte.
 // `grid` (O7, terrain de génération 12, `T.terrainGrid217`) : une arête de falaise ferme la zone comme un mur.
 function innerZone(C,T,buildings,grid=null){
  const size=grid?grid.tiles:C.LOCAL_MAP217?.tiles??C.WORLD_TILES,total=size*size,barrier=new Uint8Array(total),owner=new Int32Array(total).fill(-1),inside=new Uint8Array(total),queue=new Int32Array(total);
  const list=Array.from(buildings),walls=[];let core=null;
  for(const building of list){
   if(!T.operational(building))continue;
   if(building.type==='core'){core=building;continue;}
   if(!building.def?.wall)continue;
   const cells=T.footprint(building);if(!cells)continue;
   const index=walls.push(building)-1;
   for(let y=Math.max(0,cells.y);y<Math.min(size,cells.y+cells.height);y++)for(let x=Math.max(0,cells.x);x<Math.min(size,cells.x+cells.width);x++){barrier[y*size+x]=1;owner[y*size+x]=index;}
  }
  const empty=Object.freeze({hasCore:false,closed:false,cells:0,gates:Object.freeze([]),contains:()=>false});
  const origin=core&&T.footprint(core);if(!origin)return empty;
  let head=0,tail=0,closed=true;const touched=new Set();
  const visit=(x,y,fx,fy)=>{
   if(x<0||y<0||x>=size||y>=size){closed=false;return;}
   if(grid&&fx!==undefined&&!grid.step(fx,fy,x,y))return;
   const cell=y*size+x;if(inside[cell])return;
   if(barrier[cell]){touched.add(owner[cell]);return;}
   inside[cell]=1;queue[tail++]=cell;
  };
  for(let y=origin.y;y<origin.y+origin.height;y++)for(let x=origin.x;x<origin.x+origin.width;x++)visit(x,y);
  while(head<tail){const cell=queue[head++],x=cell%size,y=(cell-x)/size;visit(x-1,y,x,y);visit(x+1,y,x,y);visit(x,y-1,x,y);visit(x,y+1,x,y);}
  const gates=Object.freeze([...touched].map(index=>walls[index]).filter(building=>T.isGate(building)).sort((a,b)=>a.id-b.id));
  const contains=entity=>{
   if(!entity||!Number.isFinite(entity.x)||!Number.isFinite(entity.y))return false;
   const x=Math.floor(entity.x/C.TILE),y=Math.floor(entity.y/C.TILE);
   return x>=0&&y>=0&&x<size&&y<size&&inside[y*size+x]===1;
  };
  return Object.freeze({hasCore:true,closed,cells:tail,gates,contains});
 }
 // État d'un secteur (un côté de la cité), déduit de faits observés. Aucune valeur d'équilibrage.
 //   tenu      : ligne intacte, aucun contact
 //   menacé    : ligne intacte, contacts ou murs fragiles pendant l'alerte ou l'assaut
 //   contesté  : ligne ouverte, personne encore à l'intérieur
 //   perdu     : ligne ouverte et infectés à l'intérieur
 const STATES=Object.freeze({held:'tenu',threatened:'menacé',contested:'contesté',lost:'perdu'});
 function sectorState({breached=false,contacts=0,innerContacts=0,fragileWalls=0,fighting=false}={}){
  if(breached)return innerContacts>0?'lost':'contested';
  return fighting&&(contacts>0||fragileWalls>0)?'threatened':'held';
 }
 // Reconquête en trois temps (GAME_BIBLE §8.3), lue sur l'état réel.
 function reconquest({breaches=0,intruders=0,order=null}={}){
  const isolate=breaches===0,clear=intruders===0,restore=isolate&&clear&&!order;
  return Object.freeze([
   Object.freeze({id:'isolate',label:'Isoler',detail:'refermer la brèche',done:isolate}),
   Object.freeze({id:'clear',label:'Nettoyer',detail:'éliminer ce qui est entré',done:clear}),
   Object.freeze({id:'restore',label:'Rétablir',detail:'lever le repli, rouvrir les portes, déblayer',done:restore})
  ]);
 }
 function sideOf(core,building){
  const dx=building.x-core.x,dy=building.y-core.y;
  return Math.abs(dx)>Math.abs(dy)?(dx>0?'east':'west'):(dy>0?'south':'north');
 }
 function install(g,doc){
  const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),T=root.DeadwallTactics||(typeof require==='function'?require('./tactics.js'):null);
  if(!g||!doc?.body||!C||!T||g.fallbackOrder)return false;
  let pending=null,cache=null,clock=0,notice='',walls=null,wallWorld=null,lastBreach=null,quietUntil=0,incoming,savedLine=1,primed=true;
  const B=root.DeadwallBattlefield||null,breaches=new Map(),known=new Map();let nightLog={wave:0,lost:[],retaken:[]};
  const sideIds=Object.keys(SIDES);
  const zone=()=>{const version=g.world?.navigationVersion;if(!cache||cache.world!==g.world||cache.version!==version)cache={world:g.world,version,zone:innerZone(C,T,g.world.buildings.values(),g.world?.terrain217?T.terrainGrid217?.(g.world)||null:null)};return cache.zone;};
  const troops=()=>g.units.filter(alive);
  // Ligne de repli général. Par défaut l'enceinte intérieure ; le module des districts peut en proposer une autre,
  // qui n'est retenue que si elle est fermée. Seule l'enceinte dont on verrouille les portes change.
  let line=null;
  // Enceinte suivie pendant un repli général : `held` est celle qui tient, `mark` la dernière connue.
  let held=null,mark=null,places=null;
  const folding=()=>pending?.mode==='everyone'&&g.sectors219?.shelter?.()===true;
  const ringList=()=>g.districts?.rings?.()||[];
  const passable=gate=>T.gateMode(gate)!=='closed';
  const hold=()=>{const chosen=folding()&&held||(typeof line==='function'?line():null);return chosen&&chosen.closed&&Array.isArray(chosen.gates)&&typeof chosen.contains==='function'?chosen:zone();};
  const nameOf=z=>typeof z.name==='string'&&z.name?z.name:'Enceinte intérieure';
  const the=z=>{const name=nameOf(z).toLowerCase();return(/^[aeéèiou]/.test(name)?'l’':'la ')+name;};
  const commanderOutside=z=>alive(g.player)&&!g.player.regionAbsent&&!z.contains(g.player);
  // Relevé de l'enceinte suivie. Vrai quand elle vient de tomber et qu'une autre, ou aucune, la remplace.
  function track(){
   if(!folding()){held=mark=places=null;return false;}
   const list=ringList(),before=held;
   if(!mark){held=mark=(typeof line==='function'?line():null)||null;return false;}
   const ids=new Set(mark.works.map(w=>w.id)),same=list.find(r=>r.works.filter(w=>ids.has(w.id)).length*2>=mark.works.length);
   held=same||list.filter(r=>r.cells<mark.cells).at(-1)||list[0]||null;if(held)mark=held;
   return !same&&held!==before;
  }
  // Abris, dépôts et points de section de l'enceinte tenue, relus quand un mur, une porte ou l'enceinte change.
  function shelters(){
   if(!folding())return null;
   const h=hold(),version=g.world.navigationVersion;if(!h.closed||!h.works)return null;
   if(places?.ring===h&&places.world===g.world&&places.version===version)return places;
   const inner=ringList().filter(r=>r.rank<h.rank),shut=inner.filter(r=>!r.gates.some(passable));
   const works=[...g.world.buildings.values()].filter(b=>alive(b)&&T.operational(b)&&!b.def?.wall&&h.contains(b)&&!g.sectors219.out(b));
   return places={ring:h,world:g.world,version,shut,of:new Map(),rooms:works.filter(b=>b.type!=='core'&&b.def.housing>0).map(b=>({b,left:Math.floor(b.def.housing)})),
    depots:works.filter(b=>b.type==='core'||b.type==='warehouse'||b.def.storageDepot),
    posts:C.SQUAD_RULES.labels.map((_,squad)=>g.districtCommand219?.stationIn?.(h,inner.at(-1),squad)||null)};
  }
  const nearest=(from,list)=>list.reduce((best,b)=>{const d=(b.x-from.x)**2+(b.y-from.y)**2;return !best||d<best.d?{b,d}:best;},null)?.b||null;
  // Refuge d'un habitant : le logement le plus proche où il reste de la place, sinon le centre, sinon un point près d'une
  // porte. Rien n'est proposé derrière une ligne intérieure entièrement verrouillée, ni un lieu que le chemin a refusé.
  function refuge(unit){
   const p=shelters();if(!p||!unit)return null;
   const open=(b,key)=>p.shut.every(r=>r.contains(b)===r.contains(unit))&&g.workerJobAvailable(unit,key+':'+b.id);
   let home=p.of.get(unit.id)||null;
   if(!home||!open(home,'refuge')){
    const rooms=p.rooms.filter(r=>r.left>0&&open(r.b,'refuge'));
    home=nearest(unit,rooms.map(r=>r.b));if(home){rooms.find(r=>r.b===home).left--;p.of.set(unit.id,home);}
   }
   const core=g.core(),posts=p.posts.filter(Boolean),place=home||(core&&open(core,'refuge')?core:posts[unit.id%Math.max(1,posts.length)]||core);
   return place?{x:place.x,y:place.y,key:'refuge:'+(place.id??'post'),holds:p.ring.contains,depot:unit.carry>0?nearest(unit,p.depots.filter(b=>open(b,'return'))):null}:null;
  }
  // En danger, on court vers l'abri tant qu'on est dehors ; dedans, on s'éloigne vers le centre comme avant.
  const haven=unit=>{const r=refuge(unit);return r&&!r.holds(unit)?r:null;};
  function post(index){const p=shelters(),at=p?.posts[index];return at?{x:at.x,y:at.y,id:null,type:'enclosure',name:nameOf(p.ring),holds:p.ring.contains}:null;}
  // Personne n'est enfermé dehors : une ligne sans porte praticable se rouvre, en passage allié, pour qui doit la franchir.
  function admit(){
   const h=hold();if(!h.closed)return;
   const out=troops().filter(unit=>!h.contains(unit));if(commanderOutside(h))out.push(g.player);if(!out.length)return;
   const stuck=out.some(unit=>unit.navigation?.cells===null);let opened=0;
   for(const ring of ringList()){
    if(ring.rank<h.rank||out.every(ring.contains)||!stuck&&ring.gates.some(passable))continue;
    for(const gate of ring.gates)if(!passable(gate)&&g.setGateMode('auto',gate)){opened++;if(!pending.previous.has(gate.id))pending.reopened.add(gate.id);}
   }
   pending.sealed=false;
   if(opened)say(many(out.length,'personne est encore dehors : ','personnes sont encore dehors : ')+many(opened,'porte rouverte','portes rouvertes')+' le temps du passage.','danger');
  }
  // Les portes que le Commandant tenait verrouillées le redeviennent. Une porte ouverte par un sacrifice le reste.
  function relock(){for(const id of pending.reopened){const gate=g.world.buildings.get(id);if(!gate||!T.operational(gate)||T.gateMode(gate)!=='auto'||g.setGateMode('closed',gate))pending.reopened.delete(id);}}
  function status(){
   const playing=g.state==='playing'&&!g.gameOver;
   if(!playing||!g.world)return Object.freeze({available:false,closed:false,gates:0,outside:0,commanderOutside:false,mode:null,sealed:false,notice:'',lastBreach:null,infectedInside:0});
   const z=zone(),h=hold(),outside=troops().filter(unit=>!h.contains(unit)).length;
   return Object.freeze({available:g.canIssueCommand()&&z.hasCore,closed:z.closed,gates:z.gates.length,line:nameOf(h),lineGates:h.gates.length,outside,commanderOutside:commanderOutside(h),mode:pending?.mode||null,sealed:Boolean(pending?.sealed),notice,lastBreach,
    infectedInside:z.closed?g.zombies.filter(zombie=>alive(zombie)&&z.contains(zombie)).length:0});
  }
  function say(text,tone){notice=text;g.notify(text,tone);return true;}
  // Ordre 1 : les trois sections se replient vers le centre, par la commande existante des sections.
  // `options.squads` restreint l'ordre à certaines sections (consigne d'un district) : les autres gardent leurs ordres.
  function fighters(options){
   if(!g.canIssueCommand()||!g.core?.())return false;
   const count=C.SQUAD_RULES.count,only=Array.isArray(options?.squads)?options.squads.filter(index=>Number.isInteger(index)&&index>=0&&index<count):null,sent=[];
   for(let index=0;index<count;index++)if((!only||only.includes(index))&&g.retreatSquad(index,g.core()))sent.push(index);
   if(!sent.length)return false;
   if(!pending)pending={mode:'fighters',sealed:false,previous:new Map(),reopened:new Set()};
   if(!only)return say('Repli des combattants : les sections reviennent vers le centre. Les ouvriers gardent leurs ordres.','good');
   const names=sent.map(index=>C.SQUAD_RULES.labels[index]).join(', ');
   return say('Repli des combattants : '+(sent.length>1?'les sections '+names+' reviennent':'la section '+names+' revient')+' vers le centre. Les autres sections et les ouvriers gardent leurs ordres.','good');
  }
  // Ordre 2 : tout le monde se replie, puis les portes de l'enceinte intérieure sont verrouillées
  // dès que plus personne n'est dehors. Le verrouillage passe par la commande des portes et ses refus.
  function everyone(){
   if(!g.canIssueCommand()||!g.core?.())return false;
   const z=hold();
   for(let index=0;index<C.SQUAD_RULES.count;index++)g.retreatSquad(index,g.core());
   if(!g.setWorkerOrder('retreat'))return false;
   const previous=pending?.previous instanceof Map?pending.previous:new Map();
   pending={mode:'everyone',sealed:false,previous,reopened:pending?.reopened||new Set()};
   held=mark=places=null;track();
   if(folding()&&z.closed)return say('Repli général : tout le monde rejoint '+the(z)+', habitants aux abris, sections près des portes. '+(z.gates.length?(z.gates.length>1?'Ses '+z.gates.length+' portes seront verrouillées':'Sa porte sera verrouillée')+' dès que plus personne ne sera dehors.':'Aucune porte à verrouiller.'),'good');
   if(!z.closed)return say('Repli général : tout le monde revient vers le centre. Aucune enceinte fermée autour du centre : rien à verrouiller.','normal');
   if(!z.gates.length)return say('Repli général : tout le monde revient vers le centre. '+nameOf(z)+' : aucune porte à verrouiller.','good');
   return say('Repli général : tout le monde revient vers le centre. '+(z.gates.length>1?'Les '+z.gates.length+' portes de '+the(z)+' seront verrouillées':'La porte de '+the(z)+' sera verrouillée')+' dès que plus personne ne sera dehors.','good');
  }
  function seal(){
   if(!pending||pending.mode!=='everyone'||pending.sealed)return false;
   const z=hold();if(!z.closed||!z.gates.length)return false;
   if(troops().some(unit=>!z.contains(unit))||commanderOutside(z))return false;
   let locked=0;
   for(const gate of z.gates){
    const mode=T.gateMode(gate);
    if(mode==='closed'){locked++;continue;}
    if(!pending.previous.has(gate.id)&&!pending.reopened.has(gate.id))pending.previous.set(gate.id,mode);
    if(g.setGateMode('closed',gate))locked++;
   }
   if(locked<z.gates.length)return false;
   relock();pending.sealed=true;return say(nameOf(z)+' verrouillée : '+many(locked,'porte fermée','portes fermées')+', tout le monde est à l’intérieur.','good');
  }
  // Lever le repli : les portes verrouillées par cet ordre retrouvent leur mode, les ouvriers reprennent.
  function standDown(){
   if(!g.canIssueCommand()||!pending)return false;
   let restored=0;
   for(const [id,mode]of pending.previous){const gate=g.world.buildings.get(id);if(gate&&T.operational(gate)&&T.gateMode(gate)==='closed'&&g.setGateMode(mode,gate))restored++;}
   relock();
   if(pending.mode==='everyone'&&g.workerOrder==='retreat')g.setWorkerOrder('auto');
   pending=null;
   return say('Repli levé : '+(restored?many(restored,'porte rendue','portes rendues')+' à leur mode précédent, ':'')+'les ouvriers reprennent leurs ordres. Redonnez un point de ralliement aux sections.','normal');
  }
  // Deux emprises se touchent par un côté ; un simple coin ne suffit pas.
  const touching=(a,b)=>{if(!a||!b)return false;const w=Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x),h=Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y);return w>0&&h>=0||h>0&&w>=0;};
  // Brèches nommées : les restes d'une même rupture n'en font qu'une.
  const named=list=>new Set(list.map(([id,breach])=>breach.of??id)).size;
  // Bande pleine formée par les ouvrages d'une même rupture : leur emprise commune si elle est exactement
  // couverte par eux (une ligne droite), sinon rien : chaque ouvrage garde sa place à refermer, sous le même nom.
  function band(list){
   const cells=list.map(b=>T.footprint(b));if(cells.some(c=>!c))return null;
   const x=Math.min(...cells.map(c=>c.x)),y=Math.min(...cells.map(c=>c.y)),width=Math.max(...cells.map(c=>c.x+c.width))-x,height=Math.max(...cells.map(c=>c.y+c.height))-y;
   return cells.reduce((n,c)=>n+c.width*c.height,0)===width*height&&width<=64&&height<=64?{x,y,width,height}:null;
  }
  // Avec les secteurs (src/sectors219.js), la brèche nomme aussi l'enceinte touchée, et un côté se dit « front ».
  const district=id=>{const rank=g.sectors219?.inUse?.()?g.sectors219.wallRank(id):0,name=rank&&root.DeadwallDistricts?.ringName(rank);return name?' Ligne touchée : '+name.toLowerCase()+'.':'';};
  const sideWord=()=>g.sectors219?.inUse?.()?'Front ':'Secteur ';
  // Brèche nommée : un mur ou une porte de l'enceinte tombe pendant l'alerte ou l'assaut.
  // Les ouvrages emportés par une même rupture (src/breach217.js) forment une seule brèche, nommée une fois.
  function watchBreaches(){
   const current=new Map();
   for(const building of g.world.buildings.values())if(building.def?.wall&&T.operational(building))current.set(building.id,building);
   if(wallWorld!==g.world||!walls){walls=current;wallWorld=g.world;return;}
   const core=g.core?.();
   if(core&&['warning','assault'].includes(g.phase)){
    // Une rupture réunit les ouvrages que src/breach217.js dit tombés ensemble et, sous la même règle, ceux qui se
    // touchent et tombent dans le même relevé. Elle porte un seul nom, celui de l'ouvrage qui a cédé le premier.
    const joined=g.breach217?.active?.()===true;let groups=[];
    for(const [id,building]of walls){
     if(current.has(id)||g.world.buildings.get(id)===building&&alive(building))continue;
     const rupture=g.breach217?.ruptureOf?.(id),lead=Number.isInteger(rupture)?rupture:null;
     const near=groups.filter(o=>lead!==null&&o.leads.has(lead)||joined&&o.list.some(b=>touching(T.footprint(b),T.footprint(building))));
     groups=groups.filter(o=>!near.includes(o));
     groups.push({leads:new Set([...near.flatMap(o=>[...o.leads]),...(lead===null?[]:[lead])]),list:[...near.flatMap(o=>o.list),building]});
    }
    for(const {leads,list}of groups){
     const building=list.find(b=>leads.has(b.id))||list[0],n=list.length,side=(B?.direction||sideOf)(core,building),z=zone(),inside=z.closed?g.zombies.filter(zombie=>alive(zombie)&&z.contains(zombie)).length:null;
     lastBreach=Object.freeze({side,name:building.def.name,gate:list.some(b=>T.isGate(b)),wave:g.wave,at:g.elapsed,count:n,ids:Object.freeze([building,...list.filter(b=>b!==building)].map(b=>b.id))});
     const shared=n>1?band(list):null,name=building.def.name;
     if(shared)breaches.set(building.id,Object.freeze({side,name,cells:shared}));
     else for(const b of list){const cells=T.footprint(b);if(cells)breaches.set(b.id,Object.freeze({side,name,cells,...(n>1?{of:building.id}:{})}));}
     if(g.elapsed>=quietUntil){
      quietUntil=g.elapsed+BREACH_QUIET_SECONDS;
      g.notify('Brèche au '+SIDES[side]+' ('+name+(n>1?', '+many(n,'ouvrage','ouvrages'):'')+').'+district(building.id)+(inside===null?' Le centre n’est plus couvert par une enceinte fermée.':' '+many(inside,'infecté','infectés')+' dans l’enceinte intérieure.'),'danger');
     }
    }
   }
   // Une brèche est refermée quand un mur ou une porte en service recouvre de nouveau son emplacement.
   // Une bande de rupture (plus de deux cases, aucun ouvrage seul n'en a autant) l'est quand chacune de ses cases l'est.
   const overlaps=(f,c)=>f&&f.x<c.x+c.width&&f.x+f.width>c.x&&f.y<c.y+c.height&&f.y+f.height>c.y;
   for(const [id,breach]of breaches){
    const c=breach.cells;let covered=false;
    if(c.width*c.height>2){
     const prints=[...current.values()].map(wall=>T.footprint(wall)).filter(f=>overlaps(f,c));covered=true;
     for(let y=c.y;covered&&y<c.y+c.height;y++)for(let x=c.x;covered&&x<c.x+c.width;x++)if(!prints.some(f=>x>=f.x&&x<f.x+f.width&&y>=f.y&&y<f.y+f.height))covered=false;
    }else for(const wall of current.values())if(overlaps(T.footprint(wall),c)){covered=true;break;}
    if(covered)breaches.delete(id);
   }
   walls=current;
  }
  function sectors(){
   const core=g.core?.(),fighting=['warning','assault'].includes(g.phase);
   const view=B&&core?B.inspect(core,g.zombies,g.world.buildings.values()):null;
   return sideIds.map(id=>{
    const facts=view?.sectors.find(sector=>sector.id===id)||{contacts:0,innerContacts:0,fragileWalls:0};
    const open=named([...breaches].filter(([,breach])=>breach.side===id));
    const state=sectorState({breached:open>0,contacts:facts.contacts,innerContacts:facts.innerContacts,fragileWalls:facts.fragileWalls,fighting});
    return Object.freeze({id,name:SIDES[id],state,label:STATES[state],breaches:open,contacts:facts.contacts,innerContacts:facts.innerContacts});
   });
  }
  // Annonce les secteurs perdus et repris, une fois par changement.
  function watchSectors(){
   if(nightLog.wave!==g.wave)nightLog={wave:g.wave,lost:[],retaken:[]};
   // Après une reprise, l'état des secteurs est relevé une fois en silence : rien n'est réannoncé.
   if(!primed){primed=true;for(const sector of sectors())known.set(sector.id,sector.state);return;}
   for(const sector of sectors()){
    const before=known.get(sector.id)||'held';
    if(sector.state===before)continue;
    known.set(sector.id,sector.state);
    if(sector.state==='lost'){if(!nightLog.lost.includes(sector.id))nightLog.lost.push(sector.id);g.notify(sideWord()+sector.name+' perdu : '+many(sector.innerContacts,'infecté est entré','infectés sont entrés')+' par la brèche.','danger');}
    else if((before==='lost'||before==='contested')&&sector.breaches===0){if(!nightLog.retaken.includes(sector.id))nightLog.retaken.push(sector.id);g.notify(sideWord()+sector.name+' repris : la ligne est refermée.','good');}
   }
  }
  function plan(){
   const list=sectors(),open=list.reduce((n,sector)=>n+sector.breaches,0),intruders=list.reduce((n,sector)=>n+sector.innerContacts,0);
   return Object.freeze({needed:open>0||list.some(sector=>sector.state==='lost'),steps:reconquest({breaches:open,intruders,order:pending?.mode||null})});
  }
  function tick(){
   if(g.state!=='playing'||g.gameOver||!g.world)return;
   watchBreaches();watchSectors();
   if(track()){pending.sealed=false;say(held?'Enceinte tombée : le repli passe derrière '+the(held)+'.':'Enceinte tombée : plus aucune ligne fermée, tout le monde revient vers le centre.','danger');}
   if(folding())admit();
   if(pending?.mode==='everyone'&&!pending.sealed)seal();
  }
  const update=g.update;
  if(typeof update==='function')g.update=function(dt,...rest){const result=update.call(this,dt,...rest);const now=Number(g.elapsed)||0;if(now<clock||now-clock>=CHECK_SECONDS){clock=now;tick();}return result;};
  for(const name of ['startNew','restoreSave']){const old=g[name];if(typeof old!=='function')continue;g[name]=function(...args){
   incoming=undefined;const result=old.apply(this,args);if(result===false)return result;
   pending=held=mark=places=null;cache=null;walls=null;wallWorld=null;lastBreach=null;notice='';clock=-Infinity;quietUntil=0;breaches.clear();known.clear();nightLog={wave:0,lost:[],retaken:[]};savedLine=1;primed=true;
   // La reprise rend l'ordre en cours, ses portes et les brèches ouvertes ; les secteurs se relèvent ensuite en silence.
   if(name==='restoreSave'&&incoming)adopt(incoming);
   incoming=undefined;return result;
  };}
  function adopt(saved){
   savedLine=saved.line;
   if(saved.mode)pending={mode:saved.mode,sealed:saved.sealed,previous:new Map(saved.gates),reopened:new Set(saved.reopened)};
   for(const b of saved.breaches)breaches.set(b.id,Object.freeze({side:b.side,name:b.name,cells:{x:b.x,y:b.y,width:b.w,height:b.h},...(b.of?{of:b.of}:{})}));
   primed=false;
  }
  function snapshot(){
   const rank=(folding()&&held||line?.())?.rank;
   return validate({version:1,mode:pending?.mode||null,sealed:Boolean(pending?.sealed),gates:pending?[...pending.previous].filter(([id,mode])=>mode!=='closed').sort((a,b)=>a[0]-b[0]):[],
    breaches:[...breaches].map(([id,b])=>({id,side:b.side,name:b.name,x:b.cells.x,y:b.cells.y,w:b.cells.width,h:b.cells.height,...(b.of?{of:b.of}:{})})).sort((a,b)=>a.id-b.id),line:Number.isInteger(rank)&&rank>=1&&rank<=MAX_LINE?rank:Math.min(MAX_LINE,Math.max(1,savedLine)),...(pending?.reopened.size?{reopened:[...pending.reopened].sort((a,b)=>a-b)}:{})});
  }
  function overview(){
   const s=status(),list=g.state==='playing'&&g.world?sectors():[];
   return{summary:'Les ordres de repli se donnent dans l’onglet Situation du carnet. Cette fiche rappelle ce qui est en cours et ce qui sera repris à la prochaine reprise de la campagne.',rows:[
    {label:'Ordre en cours',value:s.mode==='everyone'?(s.sealed?'Repli général, enceinte verrouillée':'Repli général, en attente de verrouillage'):s.mode==='fighters'?'Repli des combattants':'Aucun'},
    {label:'Brèches ouvertes',value:String(named([...breaches]))},
    {label:'Secteurs',value:list.length?list.map(sector=>sector.name+' '+sector.label).join(' · '):'Sans objet'}
   ]};
  }
  register(g);const owner=g[OWNER];
  if(owner){owner.live={snapshot,overview,accept:saved=>{incoming=saved;}};if(owner.early){adopt(owner.early);owner.early=undefined;}}
  // Interface : une section dans l'onglet Situation du carnet.
  const host=doc.getElementById('commandPanel-enclosure');
  let refresh=()=>{};
  if(host){
   const el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text!==undefined)node.textContent=String(text);if(cls)node.className=cls;return node;};
   const write=(node,text)=>{const value=String(text);if(node.textContent!==value)node.textContent=value;};
   const box=el('section',undefined,'fallback-order');box.id='fallbackOrder';box.setAttribute('aria-labelledby','fallbackOrderTitle');
   const title=el('h3','REPLI SUR L’ENCEINTE INTÉRIEURE');title.id='fallbackOrderTitle';
   const state=el('p',undefined,'fallback-order-state');state.id='fallbackOrderState';state.setAttribute('role','status');
   const button=(id,label,hint,run)=>{const node=el('button');node.id=id;node.type='button';node.append(el('span',label),el('small',hint));node.addEventListener('click',()=>{if(!node.disabled){run();refresh();}});return node;};
   const bFighters=button('fallbackFighters','REPLI DES COMBATTANTS','sections vers le centre · ouvriers inchangés',fighters);
   const bEveryone=button('fallbackEveryone','REPLI GÉNÉRAL','tout le monde rentre · portes verrouillées ensuite',everyone);
   const bStand=button('fallbackStandDown','LEVER LE REPLI','portes et ouvriers rendus à leurs ordres',standDown);
   const actions=el('div',undefined,'fallback-order-actions');actions.append(bFighters,bEveryone,bStand);
   const sectorTitle=el('h3','ÉTAT DES SECTEURS'),sectorList=el('ul',undefined,'fallback-sectors');sectorList.id='fallbackSectors';
   const chips=new Map();for(const id of sideIds){const chip=el('li');chip.dataset.sector=id;sectorList.appendChild(chip);chips.set(id,chip);}
   const steps=el('ol',undefined,'fallback-reconquest');steps.id='fallbackReconquest';
   box.append(title,state,actions,sectorTitle,sectorList,steps);host.appendChild(box);
   refresh=()=>{
    const s=status();box.hidden=g.state!=='playing';if(box.hidden)return;
    bFighters.disabled=!s.available;bEveryone.disabled=!s.available;bStand.disabled=!s.available||!s.mode;
    const lines=[];
    lines.push(s.closed?'Enceinte intérieure fermée, '+many(s.gates,'porte','portes')+'.':'Aucune enceinte fermée autour du centre.');
    if(s.mode==='fighters')lines.push('Repli des combattants en cours.');
    if(s.mode==='everyone')lines.push(s.sealed?'Repli général : enceinte verrouillée.':'Repli général : '+many(s.outside+(s.commanderOutside?1:0),'personne','personnes')+' encore dehors'+(s.commanderOutside?', dont vous':'')+'.');
    if(s.infectedInside)lines.push(many(s.infectedInside,'infecté','infectés')+' à l’intérieur.');
    if(s.lastBreach)lines.push('Dernière brèche : '+SIDES[s.lastBreach.side]+', vague '+s.lastBreach.wave+'.');
    write(state,lines.join(' '));
    for(const sector of sectors()){const chip=chips.get(sector.id);write(chip,sector.name.toUpperCase()+' · '+sector.label+(sector.breaches?' · '+many(sector.breaches,'brèche','brèches'):''));if(chip.dataset.state!==sector.state)chip.dataset.state=sector.state;}
    const p=plan();steps.hidden=!p.needed;
    if(p.needed){const key=p.steps.map(step=>step.done?1:0).join('');if(steps.dataset.key!==key){steps.dataset.key=key;steps.replaceChildren();for(const step of p.steps){const item=el('li',(step.done?'Fait — ':'À faire — ')+step.label+' : '+step.detail+'.');item.dataset.done=String(step.done);steps.appendChild(item);}}}
   };
   const updateUI=g.updateUI;if(typeof updateUI==='function')g.updateUI=function(...args){const result=updateUI.apply(this,args);refresh();return result;};
  }
  g.fallbackOrder=Object.freeze({snapshot,savedLine:()=>savedLine,holdLine:provider=>{line=typeof provider==='function'?provider:null;return true;},status,fighters,everyone,standDown,tick,refuge,haven,post,refresh:()=>refresh(),zone:()=>zone(),sectors,plan,
   breachList:()=>Object.freeze([...breaches].map(([id,b])=>Object.freeze({id,side:b.side,name:b.name,cells:Object.freeze({...b.cells}),...(b.of?{of:b.of}:{})}))),nightLog:()=>Object.freeze({wave:nightLog.wave,lost:Object.freeze([...nightLog.lost]),retaken:Object.freeze([...nightLog.retaken])})});
  refresh();return true;
 }
 return Object.freeze({install,register,innerZone,sideOf,sectorState,reconquest,initial,validate,SIDES,STATES});
});
