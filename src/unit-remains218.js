/* Dépouilles des unités (docs/GAME_BIBLE.md §2.4, §7.3, §8.7), pour les NOUVELLES campagnes seulement.
   Toute unité qui meurt dans la cité, quelle que soit la cause (combat, chute, soif, fièvre des charniers),
   laisse une dépouille au point de chute : ce module écoute `g.damageUnit`, le chemin de mort ordinaire.
   Règle de réanimation ordinaire (`C.SuccessionRules`, lue par `C.UnitRemains218Rules`) : une part des corps se relève
   après un délai ; le corps relevé est un marcheur ordinaire, dans les murs s'il y est mort.
   - Le sort et le délai d'un corps viennent d'un hachage de la graine et de son numéro : aucun tirage n'est pris au
     flux de la simulation, et recharger une sauvegarde ne change pas le sort d'un mort.
   - Le Commandant peut emporter un corps frais (ACTION / E maintenue à côté) : il rejoint la filière des corps.
   - Des porteurs affectés (fiche « Corps et salubrité ») les emportent à pied, hors des assauts.
   - Passé le délai le plus long, un corps ne se relèvera plus : la cité le ramasse et le remet à la filière.
   - Une unité tuée en hauteur (étage, escalier ou passerelle de citadelle) est descendue au pied de son support, à l'accès
     par où elle montait (K29) : porteurs, Commandant et corps relevés vivent au sol, aucun ne va chercher un mort à l'étage.
     Celle qui tombe et meurt de sa chute reste où elle s'est écrasée. Un mort laisse toujours un corps, jamais deux.
   Un départ (eau, moral) n'est pas une mort et ne laisse rien.
   Hors de la cité (K33, clé `region`, absente tant qu'aucun corps n'y est tombé) : un compagnon tué en sortie et la garnison
   d'un avant-poste tombé laissent un corps nommé à l'endroit réel. Même règle de réanimation, sous un sel propre ; relevé, il
   passe par les contacts de région. Le Commandant le porte à son véhicule ou à pied ; rentré à D-17, il rejoint la filière.
   Ce module ne crée aucune ressource. Le dessin ne fait que lire l'état. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.UnitRemains218Rules,RG=C.RegionRemains219Rules;
 const KEYS=['version','active','serial','remains','laid','risen','carried','collected'],ITEM=['id','x','y','kind','age'];
 const MAX_SERIAL=0x7ffffffe,MAX_COUNT=1e6,MAX_XY=1e6,EPS=1e-9;
 const SHIRTS={worker:'#8a7440',soldier:'#4f5d44'},SHIRT='#6d6a5c';
 function initial(){return{version:1,active:false,serial:1,remains:[],laid:0,risen:0,carried:0,collected:0};}
 function fresh(){return{...initial(),active:true};}
 // Hachage entier de la graine, du numéro du corps et d'un sel : fonction pure, hors de tout flux de simulation.
 function hash(seed,id,salt){
  const text=String(seed??0)+':'+id+':'+salt;let h=2166136261;
  for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}
  h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;return h>>>0;
 }
 // Sort d'un corps : se relève-t-il, et à quel âge (secondes depuis la mort) la question est tranchée.
 function fate(seed,id){
  if(!Number.isInteger(id)||id<1||id>MAX_SERIAL)throw Error('Dépouille invalide.');
  return{rises:hash(seed,id,'sort')/4294967296<R.chance,at:R.minSeconds+hash(seed,id,'delai')/4294967296*(R.maxSeconds-R.minSeconds)};
 }
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Dépouilles 218 invalides.');};
  const count=v=>Number.isInteger(v)&&v>=0&&v<=MAX_COUNT,span=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||typeof raw.active!=='boolean'||Object.keys(raw).length!==KEYS.length+(raw.region===undefined?0:1)||Object.keys(raw).some(k=>!KEYS.includes(k)&&k!=='region'))bad();
  if(!Number.isInteger(raw.serial)||raw.serial<1||raw.serial>MAX_SERIAL||!Array.isArray(raw.remains)||raw.remains.length>R.maxRemains||!count(raw.laid)||!count(raw.risen)||!count(raw.carried)||!count(raw.collected))bad();
  let last=0;const remains=[];
  for(const r of raw.remains){
   if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).length!==ITEM.length+(r.settled===true?1:0)||Object.keys(r).some(k=>!ITEM.includes(k)&&k!=='settled'))bad();
   // Numéros croissants et déjà attribués ; un corps plus vieux que le délai le plus long a déjà été ramassé.
   if(!Number.isInteger(r.id)||r.id<=last||r.id>=raw.serial||!span(r.x,MAX_XY)||!span(r.y,MAX_XY)||typeof r.kind!=='string'||!Object.hasOwn(C.SURVIVORS,r.kind)||!span(r.age,R.maxSeconds))bad();
   last=r.id;remains.push({id:r.id,x:r.x,y:r.y,kind:r.kind,age:r.age,...(r.settled?{settled:true}:{})});
  }
  if(raw.laid<remains.length||raw.risen+raw.carried+raw.collected+remains.length>raw.laid||raw.laid>raw.serial-1)bad();
  if(!raw.active&&(raw.serial!==1||raw.laid!==0))bad();
  return{version:1,active:raw.active,serial:raw.serial,remains,laid:raw.laid,risen:raw.risen,carried:raw.carried,collected:raw.collected,...(raw.region===undefined?{}:{region:validateRegion(raw.region,raw.active)})};
 }
 // Corps hors de la cité. `at` : au sol, dans les bras du Commandant, ou au véhicule. `settled` : déjà emporté une fois, ne se
 // relèvera pas. `hp` : points de vie d'un relevé, sinon 0. Clé facultative : une sauvegarde sans elle reste ce qu'elle était.
 const RKEYS=['version','serial','bodies','risen','brought'],RITEM=['id','x','y','z','inside','kind','name','place','at','age','hp'];
 const text=(v,max)=>typeof v==='string'&&v.length>0&&v.length<=max&&v.trim()===v;
 function validateRegion(raw,active){
  const bad=()=>{throw Error('Dépouilles 218 invalides.');},count=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max,real=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=max;
  if(!active||!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||Object.keys(raw).length!==RKEYS.length||Object.keys(raw).some(k=>!RKEYS.includes(k)))bad();
  if(!Number.isInteger(raw.serial)||raw.serial<2||raw.serial>MAX_SERIAL||!Array.isArray(raw.bodies)||raw.bodies.length>RG.maxBodies||!count(raw.risen,raw.serial-1)||!count(raw.brought,raw.serial-1-raw.bodies.length))bad();
  let last=0,arms=0,car=0;const bodies=[];
  for(const b of raw.bodies){
   if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).length!==RITEM.length+(b.settled===true?1:0)||Object.keys(b).some(k=>!RITEM.includes(k)&&k!=='settled'))bad();
   if(!Number.isInteger(b.id)||b.id<=last||b.id>=raw.serial||!real(b.x,1e9)||!real(b.y,1e9)||!Number.isInteger(b.z)||Math.abs(b.z)>99||!(b.inside===null||text(b.inside,64))||b.z!==0&&b.inside===null)bad();
   if(typeof b.kind!=='string'||!Object.hasOwn(C.SURVIVORS,b.kind)||!text(b.name,48)||!text(b.place,80)||!['ground','arms','car'].includes(b.at)||!real(b.age,R.maxSeconds)||b.age<0||!real(b.hp,R.risenHealth)||b.hp<0)bad();
   if(b.at!=='ground'&&!b.settled||b.settled&&b.hp>0||b.at==='arms'&&++arms>1||b.at==='car'&&++car>RG.maxCar)bad();
   last=b.id;bodies.push({id:b.id,x:b.x,y:b.y,z:b.z,inside:b.inside,kind:b.kind,name:b.name,place:b.place,at:b.at,age:b.age,hp:b.hp,...(b.settled?{settled:true}:{})});
  }
  return{version:1,serial:raw.serial,bodies,risen:raw.risen,brought:raw.brought};
 }
 const live=u=>Boolean(u&&!u.dead&&u.health>0);
 const plural=(n,one,many)=>n+' '+(n>1?many:one);
 // Dessin sobre d'un corps étendu, en code : aucune image nouvelle. Coordonnées du monde, une case = 32 px.
 function paint(ctx,r,seed){
  ctx.save();
  try{
   ctx.translate(r.x,r.y);ctx.rotate(hash(seed,r.id,'pose')/4294967296*Math.PI*2);ctx.scale(32,32);
   ctx.fillStyle='rgba(78,27,23,.45)';ctx.beginPath();ctx.ellipse(0,.09,.62,.33,0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle=SHIRTS[r.kind]||SHIRT;ctx.fillRect(-.37,-.17,.66,.34);
   ctx.fillStyle='#3b403e';ctx.fillRect(-.69,-.16,.4,.14);ctx.fillRect(-.63,.05,.37,.14);
   ctx.fillStyle='#493b2e';ctx.fillRect(-.84,-.17,.19,.15);ctx.fillRect(-.78,.05,.2,.15);
   ctx.fillStyle='#b29372';ctx.beginPath();ctx.arc(.39,0,.17,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#504236';ctx.beginPath();ctx.ellipse(.42,-.02,.12,.16,.1,0,Math.PI*2);ctx.fill();
  }finally{ctx.restore();}
 }
 function install(g,doc){
  if(g.unitRemains218)return g.unitRemains218;if(!g.expansions)throw Error('Installer les opérations avant les dépouilles.');
  let state=initial(),progress=0,carrying=null,noticed=-Infinity;
  const active=()=>state.active,seed=()=>g.world?.seed??0;
  const title=kind=>(C.SURVIVORS[kind]?.name||'survivant').toLowerCase();
  // Pied du support d'une unité postée en hauteur (citadelle verticale) : l'accès au sol, ou le point libre le plus proche
  // s'il est encombré. `null` pour une unité au sol. Lu avant la mort, qui efface l'affectation.
  function foot(u){
   try{
    const V=g.vertical175,p=V?.population;if(!p?.isAssigned?.(u.id))return null;
    const at=p.pose(u),b=at?.z>0&&g.world.buildings.get(at.site);if(!b)return null;
    const e=V.entrance(b),clear=(x,y)=>typeof g.friendlyPositionClear!=='function'||g.friendlyPositionClear({id:-1,radius:u.radius||10},x,y);
    for(let ring=0;ring<=R.footSearch;ring++)for(let i=0;i<(ring?8:1);i++){const x=e.x+Math.cos(i*Math.PI/4)*ring*C.TILE,y=e.y+Math.sin(i*Math.PI/4)*ring*C.TILE;if(clear(x,y))return{x,y};}
    return{x:e.x,y:e.y};
   }catch(error){return null;}
  }
  const size=()=>g.local?.size||C.LOCAL_MAP217?.size||MAX_XY;
  // Repère parlé d'un point de la cité, par rapport au dépôt.
  function place(p){
   const core=g.core?.();if(!core)return 'dans la cité';
   const dx=p.x-core.x,dy=p.y-core.y,d=Math.hypot(dx,dy);if(d<C.TILE*4)return 'près du dépôt';
   const side=Math.abs(dx)>Math.abs(dy)?(dx>0?'à l’est':'à l’ouest'):(dy>0?'au sud':'au nord');
   return side+' du dépôt, à '+Math.round(d/C.TILE)+' m';
  }
  // Entrée de la filière des corps (src/corpse-chain217.js) quand elle est ouverte ; sinon le corps est simplement retiré.
  const hand=()=>{try{return g.corpseChain217?.receive?.(1)||0;}catch(error){return 0;}};
  function lay(unit){
   if(!active()||!unit||unit.guest217||unit.regionAbsent||!Object.hasOwn(C.SURVIVORS,unit.kind)||!Number.isFinite(unit.x)||!Number.isFinite(unit.y)||state.serial>=MAX_SERIAL)return null;
   const max=Math.min(MAX_XY,size()),r={id:state.serial++,x:Math.max(0,Math.min(max,unit.x)),y:Math.max(0,Math.min(max,unit.y)),kind:unit.kind,age:0};
   state.remains.push(r);state.laid=Math.min(MAX_COUNT,state.laid+1);
   // Au-delà du plafond, la cité ramasse le corps le plus ancien avant qu'il ne soit tranché : il ne se relèvera pas.
   while(state.remains.length>R.maxRemains){state.remains.shift();state.collected=Math.min(MAX_COUNT,state.collected+1);hand();}
   const now=Number(g.elapsed)||0;
   if(!g.cityLaws219?.settles?.()&&(now<noticed||now-noticed>=R.noticeSeconds)){noticed=now;g.notify?.('Un corps reste '+place(r)+' : une partie des morts se relève. Emportez-le ou gardez-le à vue.','danger');}
   return r;
  }
  function rise(r){
   const z=g.raiseRemains218?.(r.x,r.y);if(!z)return false;
   z.health=Math.min(R.risenHealth,z.maxHealth);
   state.risen=Math.min(MAX_COUNT,state.risen+1);
   g.notify?.('Un '+title(r.kind)+' mort s’est relevé '+place(r)+'.','danger');return true;
  }
  function tick(dt){
   if(!active()||!(dt>0)||!Number.isFinite(dt)||g.state!=='playing'||g.gameOver||!state.remains.length)return 0;
   let changed=0;const kept=[];
   for(const r of state.remains){
    const sort=fate(seed(),r.id),f={rises:sort.rises&&!r.settled,at:sort.at},next=Math.min(R.maxSeconds,r.age+dt);
    if(f.rises&&r.age<f.at&&next>=f.at){
     // Plafond d'infectés atteint : le corps attend, la question reste entière.
     if(rise(r)){changed++;if(carrying===r.id){carrying=null;progress=0;}continue;}
     kept.push(r);continue;
    }
    r.age=next;
    // Froid : il ne se relèvera plus. La cité le ramasse.
    if(r.age>=R.maxSeconds-EPS&&!(f.rises&&r.age<f.at)){state.collected=Math.min(MAX_COUNT,state.collected+1);hand();changed++;if(carrying===r.id){carrying=null;progress=0;}continue;}
    kept.push(r);
   }
   state.remains=kept;return changed;
  }
  // Corps réglé (lois de cité, src/city-laws219.js) : veillé, il reste là et ne se relèvera pas ; expulsé (`gone`), il
  // quitte les murs aussitôt.
  function settle(id,gone=false){
   const i=state.remains.findIndex(r=>r.id===id);if(i<0)return false;
   if(gone){state.remains.splice(i,1);state.collected=Math.min(MAX_COUNT,state.collected+1);if(carrying===id){carrying=null;progress=0;}}
   else state.remains[i].settled=true;
   return true;
  }
  // Corps le plus proche à portée du Commandant, présent et à pied dans la cité.
  function nearby(){
   const p=g.player;if(!active()||!live(p)||p.regionAbsent||g.frontier?.active?.()||!state.remains.length)return null;
   let best=null,bestD=R.reach*R.reach;
   for(const r of state.remains){const d=(r.x-p.x)**2+(r.y-p.y)**2;if(d<=bestD){bestD=d;best=r;}}
   return best;
  }
  // Corps levé par un porteur (src/corpse-chain217.js) ou par le Commandant : il quitte le sol et ne se relèvera pas.
  function lift(id){
   const i=state.remains.findIndex(r=>r.id===id);if(i<0)return false;
   state.remains.splice(i,1);state.carried=Math.min(MAX_COUNT,state.carried+1);if(carrying===id){carrying=null;progress=0;}return true;
  }
  function carry(id){
   if(!lift(id))return false;
   const taken=hand();
   g.notify?.(taken>0?'Dépouille emportée : un corps de plus à brûler ou à ensevelir.':'Dépouille emportée hors des murs.','normal');return true;
  }
  // Après les interactions ordinaires : n'occupe la touche que si rien d'autre n'est proposé.
  function interact(dt){
   if(g.interactionText||g.state!=='playing'||g.paused||g.gameOver||!(dt>0)||!Number.isFinite(dt)){carrying=null;progress=0;return;}
   const r=nearby();if(!r){carrying=null;progress=0;return;}
   if(carrying!==r.id){carrying=r.id;progress=0;}
   const held=Boolean(g.input?.keys?.has?.('KeyE'));
   if(held)progress+=dt;else progress=0;
   if(held&&progress>=R.carrySeconds-EPS){carrying=null;progress=0;carry(r.id);return;}
   g.interactionText=held?'Emporter la dépouille · '+Math.floor(progress)+' / '+R.carrySeconds+' s':'ACTION / E : emporter la dépouille ('+R.carrySeconds+' s) avant qu’elle ne se relève.';
  }
  // ---- Hors de la cité. Une seule liste, écrite dans la sauvegarde seulement après la première mort.
  const walkers=new Map();let work=null,released=true;
  const bodies=()=>state.region?.bodies||[],salt=()=>seed()+':region',field=()=>{try{const f=g.frontier?.position?.();return f?.active?f:null;}catch(error){return null;}};
  const level=(b,f)=>b.z===f.z&&(f.z===0||b.inside===f.inside),gap=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const held=()=>bodies().find(b=>b.at==='arms')||null,aboard=()=>bodies().filter(b=>b.at==='car').length;
  const slots=()=>Math.min(RG.maxCar,Math.floor((g.worldEvolution?.vehicleProfile?.()?.cargo||0)/RG.bodyLoad));
  // Repère parlé : le lieu nommé le plus proche, lu dans le monde sans rien y écrire.
  function landmark(p){
   try{
    const w=g.frontier.world(),near=w.nearPOI(p.x,p.y,RG.named).map(s=>({s,d:Math.hypot(s.x-p.x,s.y-p.y)})).sort((a,b)=>a.d-b.d||(a.s.id<b.s.id?-1:1))[0];
    if(near?.s.name)return('près de '+near.s.name).slice(0,80).trim();
   }catch(error){/* repère facultatif */}
   return'en région, à '+Math.round(p.x)+' / '+Math.round(p.y)+' m';
  }
  // Sol libre au plus près d'un point, dans un ordre fixe : le même corps tombe toujours au même endroit.
  function clearing(p,from=0){
   const z=p.z||0,inside=p.inside??null,w=g.frontier.world(),free=(x,y)=>{try{return !w.blocked(x,y,.35,z,inside)&&!(z===0&&g.worldEvolution?.districtBlocked?.(x,y,.35))&&!bodies().some(b=>b.at==='ground'&&b.z===z&&Math.hypot(b.x-x,b.y-y)<.8);}catch(error){return false;}};
   if(!from&&free(p.x,p.y))return{x:p.x,y:p.y,z,inside};
   for(let r=0;r<RG.ring.rings;r++)for(let i=0;i<RG.ring.turns;i++){const a=i/RG.ring.turns*Math.PI*2,d=from+(from?RG.ring.gap:.9)+r*RG.ring.step,x=p.x+Math.cos(a)*d,y=p.y+Math.sin(a)*d;if(free(x,y))return{x,y,z,inside};}
   return{x:p.x,y:p.y,z,inside};
  }
  // Nom d'un défenseur : même table et même hachage que les habitants nommés, sans reprendre un nom déjà porté ou perdu.
  function nameOf(id){
   const N=root.DeadwallCitizens218||(typeof require==='function'?require('./citizens218.js'):null),used=new Set([...(g.citizens218?.figures?.()||[]),...(g.citizens218?.losses?.()||[]),...bodies()].map(f=>f.name));
   return N.nameFor(salt(),id,used);
  }
  // Un mort hors de la cité laisse un corps au lieu réel. `around` : rayon d'un lieu dont le corps doit dégager les murs.
  function layRegion({x,y,z=0,inside=null,kind,name=null,place=null,around=0}={}){
   if(!active()||!g.frontier||!Number.isFinite(x)||!Number.isFinite(y)||!Object.hasOwn(C.SURVIVORS,kind||''))return null;
   const area=state.region||{version:1,serial:1,bodies:[],risen:0,brought:0};if(area.serial>=MAX_SERIAL)return null;
   state.region=area;const spot=clearing({x,y,z,inside:z===0&&around?null:inside},around),id=area.serial++;
   const b={id,...spot,kind,name:name||nameOf(id),place:(place||landmark(spot)).slice(0,80).trim(),at:'ground',age:0,hp:0};area.bodies.push(b);
   while(area.bodies.length>RG.maxBodies){const i=area.bodies.findIndex(q=>q.at==='ground');walkers.delete(area.bodies[i].id);area.bodies.splice(i,1);}
   return{...b};
  }
  function deliver(list,how){
   if(!list.length)return 0;
   state.region.bodies=bodies().filter(b=>!list.includes(b));state.region.brought=Math.min(MAX_SERIAL-1,state.region.brought+list.length);let taken=0;list.forEach(()=>{taken+=hand();});
   g.notify?.((list.length>1?'Corps ramenés ':'Corps ramené ')+how+' : '+list.map(b=>b.name).join(', ')+'. '+(taken>0?(list.length>1?'Ils rejoignent':'Il rejoint')+' les corps à brûler ou à ensevelir.':(list.length>1?'Ils sont ensevelis':'Il est enseveli')+' hors des murs.'),'normal');
   return list.length;
  }
  const putDown=(b,p)=>{Object.assign(b,clearing(p),{at:'ground'});b.place=landmark(b);};
  // Le Commandant meurt en portant un corps : il reste là où il est tombé (appelé par le chemin de mort, avant le retour).
  function dropOnDeath(point){const b=held();if(!b||point?.domain!=='region')return false;putDown(b,point);work=null;return true;}
  // Âge des corps, et retour des corps emportés : une seule horloge, celle de l'économie.
  function ageRegion(dt){
   if(!active()||!bodies().length||!(dt>0)||!Number.isFinite(dt)||g.state!=='playing'||g.gameOver)return 0;
   const f=field();let changed=0;
   for(const b of bodies()){
    if(b.hp>0)continue;
    const sort=fate(salt(),b.id),was=b.age;b.age=Math.min(R.maxSeconds,was+dt);
    if(sort.rises&&!b.settled&&was<sort.at&&b.age>=sort.at){
     b.hp=R.risenHealth;state.region.risen++;changed++;if(work?.id===b.id)work=null;
     if(f&&level(b,f)&&gap(b,f)<60)g.notify?.('Le corps de '+b.name+' s’est relevé, '+b.place+'.','danger');
    }
   }
   const b=held();if(b&&!f&&!g.player?.dead)changed+=deliver([b],'à pied');
   const load=bodies().filter(q=>q.at==='car');
   if(load.length){
    const v=g.expeditions?.car?.(),away=g.frontier?.position?.()?.car;
    if(!v||!(v.health>0)){for(const q of load)putDown(q,away?{x:away.x,y:away.y,z:0,inside:null}:q);changed+=load.length;g.notify?.('Véhicule perdu : '+many(load.length,'corps reste','corps restent')+' au sol, '+load[0].place+'.','danger');}
    else if(away)for(const q of load){q.x=away.x;q.y=away.y;}
    else changed+=deliver(load,'au véhicule');
   }
   return changed;
  }
  const many=(n,one,several)=>n+' '+(n>1?several:one);
  // Relevés au niveau du Commandant : même pas, même portée et mêmes dégâts que toute dépouille relevée en région.
  function walk(dt){
   if(!active()||!(dt>0)||!Number.isFinite(dt)||!bodies().some(b=>b.hp>0||b.at==='arms'))return;
   const f=field();if(!f||g.player?.dead)return;dt=Math.min(dt,C.SuccessionRules.maxStep);
   const arms=held();if(arms)Object.assign(arms,{x:f.x,y:f.y,z:f.z,inside:f.inside??null});
   const T=C.FrontierTacticsRules,S=C.SuccessionRules,Survey=root.DeadwallFrontierSurvey||(typeof require==='function'?require('./frontier-survey.js'):null),w=g.frontier.world();
   for(const b of bodies()){
    if(!(b.hp>0)||!level(b,f)||gap(b,f)>RG.walk)continue;
    let e=walkers.get(b.id);if(!e){e={id:'fallen:r'+b.id,poi:b.inside,z:b.z,x:b.x,y:b.y,a:0,cool:0,mode:'chase',ttl:5,gx:f.x,gy:f.y,path:null,repath:0};walkers.set(b.id,e);}
    Object.assign(e,{x:b.x,y:b.y,hp:b.hp});
    Survey.step(w,e,f,dt,T,{left:T.pathBudget},(x,y)=>w.blocked(x,y,T.enemyRadius,e.z,e.z?e.poi:null)||e.z===0&&Boolean(g.worldEvolution?.districtBlocked?.(x,y,T.enemyRadius)));b.x=e.x;b.y=e.y;
    if(gap(e,f)<.9&&e.cool<=0&&w.line(e,f,f.z,f.inside,null,.015)){g.frontier.damage(S.damage);e.cool=S.attackInterval;if(g.player.dead)break;}
   }
  }
  const contacts=()=>active()?bodies().filter(b=>b.hp>0).map(b=>({id:'fallen:r'+b.id,fallen:'r'+b.id,poi:b.inside,z:b.z,x:b.x,y:b.y,a:walkers.get(b.id)?.a||0,hp:b.hp})):[];
  function hit(x,y,damage,z,inside,id=null){
   if(!active()||!(damage>0)||!Number.isFinite(damage))return false;
   const b=bodies().find(q=>q.hp>0&&(id===null||id==='fallen:r'+q.id)&&q.z===z&&(z===0||q.inside===inside)&&Math.hypot(q.x-x,q.y-y)<.4);if(!b)return false;
   b.hp=Math.max(0,b.hp-damage);if(!b.hp){state.region.bodies=bodies().filter(q=>q!==b);walkers.delete(b.id);if(g.stats)g.stats.kills++;}
   return true;
  }
  // Geste offert au Commandant, à pied : lever un corps, le charger au véhicule, ou le poser. `null` : rien à proposer.
  function gesture(){
   const f=field();if(!active()||!f||!bodies().length||f.car?.driving||!live(g.player))return null;
   const b=held();
   if(b){const load=g.frontier.vehiclePresent?.()&&aboard()<slots();return{do:load?'load':'drop',body:b,seconds:load?RG.loadSeconds:RG.dropSeconds};}
   if(loaded())return null;const near=reachable(f);return near?{do:'lift',body:near,seconds:R.carrySeconds}:null;
  }
  // Un seul fardeau à la fois : le dos déjà chargé, le corps reste au sol et le joueur sait pourquoi.
  const loaded=()=>Boolean(g.essentials?.carrying?.()||g.campaignPack?.carrying?.()||g.explorationPack?.carrying?.()||g.husbandry191?.carryingProducts?.());
  function reachable(f){
   const w=g.frontier.world();return bodies().filter(q=>q.at==='ground'&&!(q.hp>0)&&level(q,f)&&gap(q,f)<=RG.reach&&w.line(f,q,f.z,f.inside,null,.05)).sort((p,q)=>gap(p,f)-gap(q,f)||p.id-q.id)[0]||null;
  }
  // Appelé après le pas du Commandant (src/succession133.js), qui a gardé la touche hors de la fouille ordinaire.
  function handle(dt,down){
   const act=gesture();if(!down)released=true;
   if(!act){
    work=null;const f=field(),b=active()&&f&&!f.car?.driving&&live(g.player)&&bodies().length&&loaded()?reachable(f):null;
    if(b)g.interactionText='Dos chargé : déposez votre chargement avant de prendre le corps de '+b.name+'.';return false;
   }
   if(!work||work.do!==act.do||work.id!==act.body.id)work={do:act.do,id:act.body.id,time:0};
   if(down&&released&&dt>0&&Number.isFinite(dt))work.time+=dt;else work.time=0;
   const b=act.body,label={lift:'Prendre le corps de ',load:'Charger au véhicule le corps de ',drop:'Poser le corps de '}[act.do]+b.name;
   if(work.time>=act.seconds-EPS){
    work=null;released=false;
    if(act.do==='lift'){b.settled=true;b.at='arms';}else if(act.do==='load')b.at='car';else putDown(b,field());
    g.interactionText=act.do==='lift'?b.name+' : corps dans les bras. Rejoignez le véhicule ou les portes de D-17.':act.do==='load'?b.name+' : corps au véhicule ('+aboard()+' / '+slots()+').':b.name+' : corps posé.';return true;
   }
   g.interactionText=work.time>0?label+' · '+work.time.toFixed(1).replace('.',',')+' / '+act.seconds+' s':'ACTION / E : '+label.charAt(0).toLowerCase()+label.slice(1)+' ('+act.seconds+' s)'+(act.do==='drop'&&g.frontier.vehiclePresent?.()?'. Véhicule plein.':act.do==='lift'&&!b.settled&&b.age<R.maxSeconds?' avant qu’il ne se relève.':'.');
   return true;
  }
  // Les deux mains tiennent le corps : ni tir, ni coup, ni recharge. Dit une fois par appui, sans remplir l'écran.
  let told=-Infinity;
  function handsFull(){
   const b=held();if(!b||!field())return false;
   const now=Number(g.elapsed)||0;if(now<told||now-told>=RG.warnSeconds){told=now;g.notify?.('Vous portez le corps de '+b.name+' : posez-le (ACTION / E) pour tirer, frapper ou recharger.','danger');}
   return true;
  }
  // Repères : corps encore au sol, à l'endroit où ils ont été laissés. Un corps relevé n'est plus là où on l'a vu : aucun repère.
  const resting=()=>active()?bodies().filter(b=>b.at==='ground'&&!(b.hp>0)):[],tint=b=>b.settled||b.age>=R.maxSeconds?'#b9b3a2':'#e0b46f';
  function drawAtlas(c,cam){
   if(!c||!cam?.screen)return;
   const piles=[];
   for(const b of resting()){
    const q=cam.screen(b.x,b.y);if(q.x<-30||q.y<-30||q.x>cam.width+30||q.y>cam.height+30)continue;
    const pile=piles.find(p=>Math.hypot(p.x-q.x,p.y-q.y)<18);if(pile){pile.n++;if(tint(b)!=='#b9b3a2')pile.color=tint(b);}else piles.push({x:q.x,y:q.y,n:1,name:b.name,color:tint(b)});
   }
   if(!piles.length)return;
   c.save();c.lineWidth=2.5;
   for(const p of piles){
    c.strokeStyle=p.color;c.beginPath();c.moveTo(p.x,p.y-7);c.lineTo(p.x,p.y+7);c.moveTo(p.x-4.5,p.y-2.5);c.lineTo(p.x+4.5,p.y-2.5);c.stroke();
    root.DeadwallRemarkable217?.tag?.(c,p.n>1?p.n+' corps':'Corps · '+p.name,p.x,p.y+21,p.color,cam.width);
   }
   c.restore();
  }
  const drawMinimap=()=>{if(g.state==='playing')root.DeadwallRemarkable217?.plot?.(g,resting().map(b=>({x:b.x,y:b.y,color:tint(b),shape:'lozenge'})));};
  function depthEntries(v,view){
   if(!active()||!v||!bodies().length)return[];
   const out=[],draw=(c,b)=>{c.save();try{c.translate(b.x,b.y);c.scale(1/32,1/32);paint(c,{id:b.id,x:0,y:0,kind:b.kind},seed());}finally{c.restore();}};
   for(const b of bodies()){
    if(b.at==='car'||!level(b,v)||view&&(b.x<view.l-2||b.x>view.r+2||b.y<view.t-2||b.y>view.b+2)||!(root.DeadwallFrontierArt?.visiblePoint?.(g,{x:b.x,y:b.y,z:b.z,inside:b.inside},v)??true))continue;
    if(b.hp>0)out.push({kind:'infected',id:'fallen:r'+b.id,x:b.x,y:b.y,depth:b.y,draw:c=>{c.save();c.scale(1/32,1/32);const done=g.art?.drawActor?.(c,{id:b.id,visualIdentity:'fallen:r'+b.id,x:b.x*32,y:b.y*32,facing:walkers.get(b.id)?.a||0,health:b.hp,maxHealth:R.risenHealth},'walker',g.elapsed,!!g.settings?.reducedMotion,false);c.restore();if(!done){c.fillStyle='#58644e';c.beginPath();c.arc(b.x,b.y,.36,0,Math.PI*2);c.fill();}}});
    else if(b.at==='arms')out.push({kind:'remains',id:'corps:r'+b.id,x:v.x,y:v.y,depth:v.y+.1,draw:c=>draw(c,{...b,x:v.x+Math.cos(v.a||0)*.35,y:v.y+Math.sin(v.a||0)*.35})});
    else out.push({kind:'remains',id:'corps:r'+b.id,x:b.x,y:b.y,depth:b.y-.2,draw:c=>draw(c,b)});
   }
   return out;
  }
  const region=Object.freeze({active,lay:layRegion,bodies:()=>bodies().map(b=>({...b})),fate:id=>fate(salt(),id),tick:ageRegion,step:walk,contacts,hit,claims:()=>gesture()!==null,handle,carrying:()=>held()!==null,handsFull,drawAtlas,drawMinimap,movementFactor:()=>held()?RG.speed:1,dropOnDeath,depthEntries});
  function away(){
   const list=bodies();
   return list.map(b=>b.name+' '+(b.hp>0?'(relevé) ':b.at==='arms'?'dans vos bras':b.at==='car'?'au véhicule':'')+(b.at==='ground'?b.place+(b.hp>0||b.settled||b.age>=R.maxSeconds?'':', depuis '+C.formatTime(b.age)):'')).join(' · ');
  }
  function overview(){
   const percent=Math.round(R.chance*100)+' %',window=R.minSeconds+' à '+R.maxSeconds+' s';
   if(!active())return{summary:'Cette campagne a commencé avant cette règle : ses unités ne laissent pas de corps. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[
    {label:'Règle',value:'Sans objet : seule la dépouille du Commandant peut se relever.'},{label:'Dépouilles dans la cité',value:'Sans objet.'}]};
   const list=state.remains,oldest=list.reduce((m,r)=>Math.max(m,r.age),0);
   return{summary:list.length?plural(list.length,'dépouille attend','dépouilles attendent')+' dans la cité. Une partie des morts se relève : emportez-les ou gardez-les à vue.':'Aucune dépouille dans la cité. Toute unité qui meurt ici laisse un corps, et une partie des morts se relève.',rows:[
    {label:'Règle',value:'Une unité qui meurt dans la cité, quelle qu’en soit la cause, laisse une dépouille ; tuée à l’étage, elle est descendue au pied de l’accès. '+percent+' des corps se relèvent, '+window+' après la mort, là où ils reposent.'},
    {label:'Dépouilles dans la cité',value:list.length?list.map(r=>title(r.kind)+' '+place(r)+', depuis '+C.formatTime(r.age)+(r.settled?', veillé':'')).join(' · '):'Aucune.'},
    {label:'Échéance',value:list.length?'La plus ancienne a '+C.formatTime(oldest)+'. Passé '+R.maxSeconds+' s, un corps ne se relèvera plus : la cité le ramasse.':'Sans objet.'},
    {label:'Que faire',value:'Tenez-vous à côté et maintenez ACTION / E pendant '+R.carrySeconds+' s pour emporter le corps, affectez des porteurs, ou postez une arme à portée. Un corps relevé est un infecté ordinaire, déjà à l’intérieur.'},
    {label:'Destination',value:g.corpseChain217?.open?.()?'Un corps emporté ou ramassé rejoint les corps à brûler ou à ensevelir.':'Avant la filière des corps, un corps emporté est sorti des murs.'},
    ...(state.region?[{label:'Hors de la cité',value:bodies().length?away()+'. Portez un corps à votre véhicule ou jusqu’aux portes : il rejoint la filière. Les corps au sol sont marqués sur l’atlas et la minicarte de région. En le portant, ni tir, ni coup, ni autre chargement.':'Aucun corps laissé dehors.'},
     {label:'Bilan hors de la cité',value:plural(state.region.serial-1,'mort','morts')+' · '+plural(state.region.risen,'relevé','relevés')+' · '+plural(state.region.brought,'ramené','ramenés')}]:[]),
    {label:'Bilan',value:plural(state.laid,'mort laissé','morts laissés')+' · '+plural(state.risen,'relevé','relevés')+' · '+plural(state.carried,'emporté','emportés')+' · '+plural(state.collected,'ramassé froid','ramassés froids')}
   ]};
  }
  const damage=g.damageUnit;
  if(typeof damage==='function')g.damageUnit=function(unit,...args){
   const was=live(unit)&&!unit.guest217,down=was&&active()?foot(unit):null;
   const result=damage.call(this,unit,...args);
   if(was&&unit.dead)try{lay(down?{kind:unit.kind,regionAbsent:unit.regionAbsent,...down}:unit);}catch(error){/* un corps non posé ne bloque jamais le chemin de mort */}
   return result;
  };
  const economy=g.economyTick;
  if(typeof economy==='function')g.economyTick=function(dt,...rest){const result=economy.call(this,dt,...rest);tick(dt);ageRegion(dt);return result;};
  const interaction=g.updateInteraction;
  if(typeof interaction==='function')g.updateInteraction=function(dt,...rest){const result=interaction.call(this,dt,...rest);interact(dt);return result;};
  for(const name of ['melee','startReload']){const old=g[name];if(typeof old==='function')g[name]=function(...args){return handsFull()?false:old.apply(this,args);};}
  if(doc||root.document){
   const safe=fn=>{try{fn();}catch(error){/* un affichage facultatif ne bloque jamais le jeu */}},mini=g.renderMinimap,A=root.DeadwallAtlasRender;
   if(typeof mini==='function')g.renderMinimap=function(...args){const result=mini.apply(g,args);safe(drawMinimap);return result;};
   if(A&&typeof A.render==='function'&&!A.__unitRemains218&&!Object.isFrozen(A)){
    const base=A.render;A.__unitRemains218=true;
    A.render=function(c,game,v,cam,...rest){const result=base.call(this,c,game,v,cam,...rest);if(game?.unitRemains218)safe(()=>game.unitRemains218.region.drawAtlas(c,cam));return result;};
   }
  }
  // Sol : après le terrain, sous les bâtiments et les acteurs.
  const ground=g.drawGround;
  if(typeof ground==='function')g.drawGround=function(...args){
   const result=ground.apply(this,args);
   try{
    const ctx=args[0];
    if(ctx&&typeof ctx.save==='function'&&active()&&state.remains.length&&!g.frontier?.active?.()&&!g.player?.regionAbsent)
     for(const r of state.remains)if(typeof g.visible!=='function'||g.visible(r.x,r.y,32,args[1]))paint(ctx,r,seed());
   }catch(error){/* un affichage facultatif ne bloque jamais le jeu */}
   return result;
  };
  const forget=()=>{progress=0;carrying=null;noticed=-Infinity;walkers.clear();work=null;released=true;told=-Infinity;};
  const api=Object.freeze({active,remains:()=>state.remains.map(r=>({...r})),count:()=>state.remains.length,nearby:()=>{const r=nearby();return r?{...r}:null;},
   fate:id=>fate(seed(),id),place,lay,settle,tick,lift,carry,interact,region,overview,actions:()=>[],snapshot:()=>validate(state)});g.unitRemains218=api;
  g.expansions.register({id:'unitRemains218',title:'Dépouilles',overview,actions:api.actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,hash,fate,paint,install});root.DeadwallUnitRemains218=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
