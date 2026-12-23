/* Masses agrégées (docs/GAME_BIBLE.md §8.6), pour les NOUVELLES campagnes seulement.
   - Quand les infectés détaillés sont au plafond (`C.PERFORMANCE_LIMITS.zombies`), les arrivées de la vague rejoignent une masse,
     une par front : un effectif et une position. Elle marche, s'arrête contre l'obstacle, pèse dessus, frappe qui s'y trouve, et se
     déverse dans la simulation détaillée dès qu'une place s'y libère.
   - Une seule comptabilité : la file du moteur (`spawnQueue`, `pendingSpawns`). L'effectif d'une masse dit combien de contacts de cette
     file sont déjà sur la carte ; il ne s'y ajoute jamais. La vague ne finit donc que file, masses et infectés vidés.
   - Tirer dans une masse touche l'infecté du premier rang (profil pris dans la file, vie de son profil). Abattu, il entre par
     `spawnZombie` et tombe par `killZombie` : corps, butin, statistiques et échelons sont ceux du jeu.
   - Au sol, l'amas monte aussi par les vivants : infectés arrêtés contre la face extérieure d'un mur et masses à son contact pèsent
     sur sa rampe tant qu'ils y sont (`ramp`), sans rien ajouter à la charge de corps. Le relevé n'est pas sauvegardé : il se refait.
   Aucun tirage nouveau : profils et places du premier rang viennent d'un hachage. Valeurs dans C.HordeMass219Rules. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),A=need('DeadwallAbominations217','./abominations217.js'),T=need('DeadwallTactics','./tactics.js');
 const B=need('DeadwallBattlefield','./battlefield.js');
 const R=C.HordeMass219Rules,G=R.ramp,TILE=C.TILE,LIMIT=C.PERFORMANCE_LIMITS.zombies;
 // Même ordre que les faces d'un rempart de citadelle (src/vertical-siege176.js).
 const SIDES=Object.freeze(['north','east','south','west']),WHERE=Object.freeze({north:'au nord',east:'à l’est',south:'au sud',west:'à l’ouest'});
 const KEYS=['version','active','serial','spill','beat','masses'],MASS_KEYS=['front','count','at','body'],BODY_KEYS=['kind','health'];
 const EDGE=18,REACH=34,MAX_COUNT=1e9,MAX_SIZE=65536,PLACES=8,GOLDEN=.6180339887498949;
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),alive=e=>Boolean(e)&&!e.dead&&e.health>0&&!e.regionAbsent;
 const strict=(raw,keys)=>raw&&typeof raw==='object'&&!Array.isArray(raw)&&Object.keys(raw).length===keys.length&&Object.keys(raw).every(k=>keys.includes(k));
 const int=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi,real=(n,lo,hi)=>Number.isFinite(n)&&n>=lo&&n<=hi;
 const queued=q=>(q?.spawnQueue?.length||0)+C.spawnCount(q?.pendingSpawns||{}),sum=list=>list.reduce((n,m)=>n+m.count,0);
 function initial(){return{version:1,active:false,serial:0,spill:0,beat:0,masses:[]};}
 function fresh(){return{...initial(),active:true};}
 function validate(raw,full){
  if(raw===undefined)return initial();
  const fail=()=>{throw Error('Masses 219 invalides.');};
  if(!strict(raw,KEYS)||raw.version!==1||typeof raw.active!=='boolean'||!int(raw.serial,0,Number.MAX_SAFE_INTEGER)||!real(raw.spill,0,R.spill+(C.Dayworks?.RULES.echelonPause||0))||!real(raw.beat,0,1)||!Array.isArray(raw.masses)||raw.masses.length>SIDES.length)fail();
  if(raw.masses.length&&(!raw.active||full&&(full.phase!=='assault'||sum(raw.masses)>queued(full)))||new Set(raw.masses.map(m=>m?.front)).size!==raw.masses.length)fail();
  for(const m of raw.masses)if(!strict(m,MASS_KEYS)||!SIDES.includes(m.front)||!int(m.count,1,MAX_COUNT)||!real(m.at,EDGE,MAX_SIZE)||!strict(m.body,BODY_KEYS)||!Object.hasOwn(C.ENEMIES,m.body.kind)||!real(m.body.health,Number.MIN_VALUE,1e6))fail();
  return{...raw,masses:raw.masses.map(m=>({...m,body:{...m.body}}))};
 }
 // Emprise d'une masse : largeur bornée par la voie, profondeur bornée par le bord de la carte (au-delà, elle se serre).
 function boxOf(m,size,lane){
  const area=m.count*R.area*TILE*TILE,w=Math.min(lane.width,Math.max(TILE,Math.sqrt(area*R.aspect))),d=Math.max(TILE/2,Math.min(m.at,area/w)),side=lane.center-w/2;
  return m.front==='north'?{left:side,top:m.at-d,w,h:d}:m.front==='south'?{left:side,top:size-m.at,w,h:d}:m.front==='west'?{left:m.at-d,top:side,w:d,h:w}:{left:size-m.at,top:side,w:d,h:w};
 }
 // Le premier rang tel que le voit un tireur : une vue légère, posée au point visé, sur la vie du même infecté.
 class Rank{
  constructor(m,x,y){const i=SIDES.indexOf(m.front);this.mass219=m;this.body=m.body;this.id=-1-i;this.kind=m.body.kind;this.radius=C.ENEMIES[this.kind].radius;this.x=x;this.y=y;this.facing=(i+1)%4*Math.PI/2;this.stagger=0;}
  get health(){return this.body.health;}
  set health(v){this.body.health=v;}
  get dead(){return this.mass219.body!==this.body;}
 }
 function install(g){
  if(g.hordeMass219)return g.hordeMass219;if(!g.expansions)throw Error('Installer les opérations avant les masses 219.');
  let state=initial(),point=null,told={wave:0,fronts:[]};
  const size=()=>g.local.size,sides=()=>g.world?.terrain217?.sides||null;
  const outside=()=>queued(g)-sum(state.masses);
  // Voie d'une masse : face au centre sur carte plate, la plus large entrée du côté sur un terrain.
  function lane(front){
   const S=size(),s=sides(),entry=s&&(s[front]?.entries||[]).reduce((a,e)=>!a||e.width>a.width?e:a,null);
   if(entry)return{center:(entry.from+entry.to)/2*TILE,width:Math.min(R.width,entry.width)*TILE};
   const core=g.core?.(),width=Math.min(R.width*TILE,S-2*TILE),along=core?front==='north'||front==='south'?core.x:core.y:S/2;
   return{center:clamp(along,width/2,S-width/2),width};
  }
  const box=m=>boxOf(m,size(),lane(m.front));
  const nearest=(b,x,y)=>({x:clamp(x,b.left,b.left+b.w),y:clamp(y,b.top,b.top+b.h)});
  // Infecté du premier rang : profil tiré de la file par hachage, vie du moteur.
  function body(){
   const counts=C.normalizeSpawnCounts(g.pendingSpawns,g.spawnQueue),kind=C.takeSpawnKind(counts,A.hash(g.world.seed,'masse:'+g.wave+':'+state.serial++)/4294967296);
   return kind&&{kind,health:C.ENEMIES[kind].health*g.difficulty.enemyHealth*C.enemyHealthScale(g.wave)};
  }
  const waiting=kind=>(g.pendingSpawns[kind]||0)>0||g.spawnQueue.includes(kind);
  // Un contact quitte la masse. Il sort de la file dans le même temps, chez l'appelant.
  function leave(m){m.count--;if(m.count>0)m.body=body();else{m.body=null;state.masses=state.masses.filter(o=>o!==m);}}
  // La file fait foi : une masse ne compte jamais plus de contacts qu'elle, ni un profil qui n'y est plus.
  function reconcile(){
   for(let extra=-outside();extra>0;){const m=state.masses.reduce((a,b)=>b.count>a.count?b:a),n=Math.min(extra,m.count);m.count-=n;extra-=n;if(!m.count){m.body=null;state.masses=state.masses.filter(o=>o!==m);}}
   for(const m of state.masses)if(!waiting(m.body.kind))m.body=body();
  }
  // Front de la prochaine arrivée : celui de son échelon, les masses comptées comme arrivées, sans tirage.
  function frontFor(left){
   const n=g.dayworks?.snapshot?.().night,s=sides(),O=C.OpenSiege217;
   let group=n&&n.wave===g.wave?C.Dayworks.frontGroup({...n,emitted:clamp(n.total-left,0,n.total-1)},g.siege?.assaultPattern?.()):g.fronts,shares=Object.fromEntries(SIDES.map(f=>[f,1]));
   if(s){const o=g.openSiegeState217(),open=O.open(s),kept=(group||[]).filter(f=>open.includes(f));group=kept.length?kept:o.fronts;shares=o.shares;}
   if(!group?.length)group=['north'];
   return O.pick(group,shares,Object.fromEntries(state.masses.map(m=>[m.front,m.count])))||group[0];
  }
  function join(front){
   let m=state.masses.find(o=>o.front===front);
   if(!m){
    state.masses.push(m={front,count:0,at:EDGE,body:body()});
    if(told.wave!==g.wave)told={wave:g.wave,fronts:[]};
    if(!told.fronts.includes(front)){told.fronts.push(front);g.notify?.('Les premiers rangs sont pleins : une masse se forme '+WHERE[front]+' et pousse derrière eux.','danger');}
   }
   // Le nouveau venu part du bord : la masse recule d'autant, personne n'est transporté jusqu'au mur.
   m.at=Math.max(EDGE,(m.at*m.count+EDGE)/(m.count+1));m.count++;
  }
  // Bande d'un pas devant la face, case par case : les ouvrages qu'elle touche, et si une falaise ou l'eau l'arrête.
  function ahead(m,step){
   const b=box(m),flat=m.front==='north'||m.front==='south',low=m.front==='north'||m.front==='west',S=size(),blockers=new Set();let shut=false;
   const face=low?m.at:S-m.at,next=low?m.at+step+R.standoff*TILE:S-m.at-step-R.standoff*TILE,from=flat?b.left:b.top,length=flat?b.w:b.h,n=Math.ceil(length/TILE);
   for(let i=0;i<=n;i++){
    const along=from+length*i/n,x=flat?along:next,y=flat?next:along,work=g.world.at(x,y);
    if(work&&!work.dead&&!T.openGate(work))blockers.add(work);
    if(g.world.terrain217&&!g.world.stepClear217(flat?along:face,flat?face:along,x,y))shut=true;
   }
   return{blockers,shut};
  }
  function march(m,dt){
   const step=R.speed*TILE*dt,{blockers,shut}=ahead(m,step),core=g.core(),limit=size()/2-R.core*TILE;
   if(!blockers.size&&!shut&&m.at+step<=(core?limit:size()/2))m.at+=step;
  }
  // Une fois par seconde : poids sur les ouvrages au contact, coups sur qui se tient dans la masse ou contre elle.
  function press(){
   for(const m of [...state.masses]){
    if(!(m.count>0))continue;
    const b=box(m),ranks=(m.front==='north'||m.front==='south'?b.h:b.w)/(Math.sqrt(R.area)*TILE),weight=R.push*clamp(ranks/R.ranks,0,1)*g.difficulty.enemyDamage;
    for(const work of ahead(m,R.speed*TILE*.1).blockers){if(g.gameOver)return;if(!work.dead)g.damageBuilding(work,weight);}
    const walker=C.ENEMIES.walker,blow=walker.damage*walker.attackRate*R.grip*g.difficulty.enemyDamage;
    for(const e of [g.player,...g.units]){
     if(!(m.count>0)||!alive(e))continue;
     const p=nearest(b,e.x,e.y),z=new Rank(m,p.x,p.y);
     if((p.x-e.x)**2+(p.y-e.y)**2>REACH*REACH||!g.hostileLineClear(z,e,false))continue;
     g.zombieStrike219=z;try{if(e===g.player)g.damagePlayer(blow);else g.damageUnit(e,blow);}finally{g.zombieStrike219=null;}
    }
   }
  }
  // Place libre le long de la face, par suite dorée ; aucune : l'arrivée se fait au bord, comme sans masse.
  function place(m){
   const b=box(m),flat=m.front==='north'||m.front==='south',low=m.front==='north'||m.front==='west',S=size(),face=(low?m.at:S-m.at)+(low?-1:1)*4;
   for(let i=0;i<PLACES;i++){
    const t=((state.serial+i)*GOLDEN%1)*.96+.02,x=flat?b.left+b.w*t:face,y=flat?face:b.top+b.h*t,cell=g.flow.local.index(g.flow.local.cellOf(x),g.flow.local.cellOf(y));
    if(g.hostilePositionClear({radius:12},x,y)&&(!g.world.terrain217||g.flow.values[cell]<0x3fffffff))return{x,y};
   }
   return null;
  }
  function spill(m){point=place(m);g.refillSpawnQueue();const kind=g.spawnQueue.pop();leave(m);const timer=Math.max(0,g.spawnTimer);try{g.spawnZombie(kind);}finally{point=null;}
   // Une accalmie d'échelon (src/game.js) retient aussi la masse : l'annonce faite au joueur reste vraie.
   state.spill+=Math.max(0,g.spawnTimer-timer);}
  // Appelé par le directeur pendant l'assaut ; vrai quand la masse a pris les arrivées en charge.
  function step(dt){
   if(!state.active)return false;
   reconcile();
   if(!state.masses.length&&g.zombies.length<LIMIT)return false;
   for(let left=outside();left>0&&g.spawnTimer<=0;left--){join(frontFor(left));g.spawnTimer+=g.world.terrain217?g.spawnGap217():g.wavePlan?.spawnInterval||.3;}
   for(const m of state.masses)march(m,dt);
   state.beat+=dt;if(state.beat>=1){state.beat%=1;press();if(g.gameOver)return true;reconcile();}
   state.spill-=dt;
   while(state.spill<=0&&state.masses.length&&g.zombies.length<LIMIT){spill(state.masses.reduce((a,b)=>b.count>a.count?b:a));state.spill+=R.spill;reconcile();}
   state.spill=Math.max(0,state.spill);
   return true;
  }
  // Premier rang à portée d'un point, un par masse : ajouté aux infectés proches du moteur. `least` : distance en deçà de
  // laquelle le tireur ne peut pas viser ; le rang choisi est alors plus loin dans la masse, ou aucun.
  function near(x,y,range,least=0){
   const out=[];
   for(const m of state.masses){const b=box(m),p=nearest(b,x,y),wx=p.x-x,wy=p.y-y,c=wx*wx+wy*wy-least*least;
    if(c<0){
     // Du point le plus proche vers le coin le plus éloigné : la boîte est convexe, tout le trajet est dans la masse.
     const vx=(x-b.left>b.w/2?b.left:b.left+b.w)-p.x,vy=(y-b.top>b.h/2?b.top:b.top+b.h)-p.y,a=vx*vx+vy*vy,h=vx*wx+vy*wy,t=a>0?(Math.sqrt(h*h-a*c)-h)/a:2;
     if(t>1)continue;p.x+=vx*t;p.y+=vy*t;
    }
    if((p.x-x)**2+(p.y-y)**2<=range*range)out.push(new Rank(m,p.x,p.y));}
   return out;
  }
  // Souffle : `damage` au centre, nul au bord ; autant de corps que l'emprise touchée en porte, `R.blast` au plus.
  // shortcut: un corps blessé sans mourir n'est pas retenu, à revoir si une arme de zone faible apparaît.
  function blast(x,y,radius,damage){
   for(const q of near(x,y,radius)){
    const m=q.mass219,gap=Math.hypot(q.x-x,q.y-y),n=Math.min(R.blast,m.count,Math.floor(Math.PI*radius*radius*(1-gap/radius)/(R.area*TILE*TILE)));
    for(let i=1;i<n&&m.count>0;i++){
     const z=new Rank(m,q.x,q.y),dose=damage*(1-(gap+(radius-gap)*Math.sqrt(i/n))/radius);
     if(dose>=z.health)g.killZombie(z,false);
    }
   }
  }
  // Pyramide d'un rempart de citadelle : corps vivants des files qui poussent sur cette face, à `apron` au plus.
  function weight(work,side,apron){
   const m=state.masses.find(o=>o.front===SIDES[side]);if(!m)return 0;
   const b=box(m),flat=side%2===0,gap=side===0?work.top-b.top-b.h:side===2?b.top-work.bottom:side===3?work.left-b.left-b.w:b.left-work.right;
   if(gap>apron||gap<-TILE)return 0;
   const lap=flat?Math.min(work.right,b.left+b.w)-Math.max(work.left,b.left):Math.min(work.bottom,b.top+b.h)-Math.max(work.top,b.top);
   return m.count*clamp(lap/(flat?b.w:b.h),0,1);
  }
  // ——— Rampe vivante au sol ———
  let claims=new Map(),last=new Map(),pressed=new Map(),clock=0,cold=true;
  const forget=()=>{claims=new Map();last=new Map();pressed=new Map();clock=0;cold=true;};
  const climber=z=>z.kind==='runner'||z.kind==='crawler';
  const gap=(b,z)=>Math.hypot(Math.max(0,b.left-z.x,z.x-b.right),Math.max(0,b.top-z.y,z.y-b.bottom));
  // Un rempart de citadelle garde sa propre pyramide (src/vertical-siege176.js).
  const rampart=b=>T.operational(b)&&b.def?.wall&&!T.openGate(b)&&!C.VerticalCitadel175.bases[b.type];
  // Hauteur au-dessus de la face extérieure, celle qui tourne le dos au dépôt ; négative vers l'intérieur.
  function beyond(core,b,z){const side=B.direction(core,b);return side==='north'?b.top-z.y:side==='south'?z.y-b.bottom:side==='west'?b.left-z.x:z.x-b.right;}
  function wallOf(core,z){
   const r=z.radius+G.reach;let best=null,near=r;
   for(let y=z.y-r;y<=z.y+r+TILE-1;y+=TILE)for(let x=z.x-r;x<=z.x+r+TILE-1;x+=TILE){
    const b=g.world.at(Math.min(x,z.x+r),Math.min(y,z.y+r));if(!b||!rampart(b))continue;
    const d=gap(b,z);if(d<near&&(d===0||beyond(core,b,z)>=0)){near=d;best=b;}
   }
   return best;
  }
  function scan(){
   const core=g.core?.(),next=new Map(),seen=new Map();pressed=new Map();
   if(core)for(const z of g.zombies){
    if(!alive(z)||g.vertical175?.enemyPose?.(z)?.z>0)continue;
    const b=wallOf(core,z);if(!b)continue;
    const old=last.get(z.id);seen.set(z.id,{x:z.x,y:z.y});
    // Compté dès qu'il s'arrête, puis tant qu'il reste contre le mur ou dessus. Au premier relevé, tous ceux qui y sont.
    if(cold||claims.get(z.id)===b.id||gap(b,z)===0||old&&Math.hypot(z.x-old.x,z.y-old.y)<G.still){next.set(z.id,b.id);pressed.set(b.id,(pressed.get(b.id)||0)+(C.ENEMIES[z.kind]?.corpseLoad||1)*G.weight);}
   }
   claims=next;last=seen;cold=false;
   if(core&&state.masses.length)for(const b of g.world.buildings.values()){
    if(!rampart(b))continue;const n=weight(b,SIDES.indexOf(B.direction(core,b)),G.apron*TILE);if(n>0)pressed.set(b.id,(pressed.get(b.id)||0)+n*G.weight);
   }
   tumble();
  }
  // La rampe ne porte plus : qui était sur le mur retombe du côté dont il est le plus près.
  function tumble(){
   const core=g.core?.();let fallen=0;if(!core)return fallen;
   for(const z of g.zombies){
    if(!climber(z)||!alive(z)||g.vertical175?.enemyPose?.(z)?.z>0)continue;
    const b=g.hostileBuildingAt(z,z.x,z.y);if(!b||!rampart(b))continue;
    const side=B.direction(core,b),flat=side==='north'||side==='south',mid=flat?b.y:b.x,low=flat?b.top:b.left,high=flat?b.bottom:b.right,at=flat?z.y:z.x,r=z.radius+1;
    const spots=[low-r,high+r];if(at>mid||at===mid&&(side==='south'||side==='east'))spots.reverse();
    const p=spots.map(v=>flat?{x:z.x,y:v}:{x:v,y:z.y}).find(p=>g.hostilePositionClear(z,p.x,p.y));if(!p)continue;
    Object.assign(z,{x:p.x,y:p.y,lastX:p.x,lastY:p.y,stuck:0,stagger:Math.max(z.stagger||0,G.stagger)});fallen++;
   }
   return fallen;
  }
  // Amas qui s'affaisse : ceux qui s'y pressaient sont secoués, ne pèsent plus et devront s'y arrêter à nouveau.
  function shake(id){
   for(const z of g.zombies)if(claims.get(z.id)===id){claims.delete(z.id);last.delete(z.id);z.stagger=Math.max(z.stagger||0,G.stagger);}
   pressed.delete(id);clock=Math.max(clock,G.scan);return tumble();
  }
  const ramp=b=>state.active&&b?pressed.get(b.id)||0:0;
  const climb=g.zombieCanClimb;
  if(typeof climb==='function')g.zombieCanClimb=function(entity,wall,...rest){
   if(climb.call(this,entity,wall,...rest))return true;
   const living=climber(entity)?ramp(wall):0;
   return living>0&&climb.call(this,entity,Object.create(wall,{corpseLoad:{value:wall.corpseLoad+living}}),...rest);
  };
  const horde=g.updateZombies;
  if(typeof horde==='function')g.updateZombies=function(dt,...rest){
   if(state.active&&dt>0&&(clock-=dt)<=0){clock=G.scan;if(this.zombies.length||state.masses.length||pressed.size)scan();else cold=false;}
   return horde.call(this,dt,...rest);
  };
  const kill=g.killZombie;
  g.killZombie=function(z,...rest){
   const m=z?.mass219;if(!m)return kill.call(this,z,...rest);
   if(z.dead)return;
   const kind=waiting(z.kind)?z.kind:body().kind,before=this.zombies.length;
   if(this.pendingSpawns[kind]>0)this.pendingSpawns[kind]--;else this.spawnQueue.splice(this.spawnQueue.lastIndexOf(kind),1);
   leave(m);point={x:z.x,y:z.y};try{this.spawnZombie(kind);}finally{point=null;}
   const fallen=this.zombies[before];Object.assign(fallen,{x:z.x,y:z.y,health:0});return kill.call(this,fallen,...rest);
  };
  // Cité à passage étroit ou à un seul côté : le passage règle déjà le débit, ce n'est pas le plafond qui comprime la vague.
  function throttled(){const s=sides(),O=C.OpenSiege217,open=s?O.open(s):[];return open.length===1||open.some(f=>Number.isFinite(O.narrow(f,s)));}
  // Au-delà du plafond, là où il comprimait la vague, l'effectif monte ; en deçà, plan du moteur.
  function wavePlan(plan){
   const extra=state.active&&plan.total>R.surge.over&&!throttled()?Math.min(R.surge.most,Math.floor((plan.total-R.surge.over)*R.surge.share)):0;
   return extra?A.shift(plan,extra):plan;
  }
  const masses=()=>state.masses.map(m=>{const b=box(m);return Object.freeze({front:m.front,count:m.count,x:b.left+b.w/2,y:b.top+b.h/2,...b});});
  function overview(){
   if(!state.active)return{summary:'Cette campagne a commencé avant cette règle : au-delà de '+LIMIT+' infectés présents, le reste de la vague attend au bord de la carte.',rows:[{label:'Masses',value:'Sans objet.'}]};
   const count=n=>n+' infecté'+(n>1?'s':'');
   return{summary:'Au-delà de '+LIMIT+' infectés présents, la suite de la vague forme des masses. Elles marchent, pèsent sur les ouvrages et comblent les premiers rangs à mesure qu’ils tombent. Tirer dedans tue réellement.',rows:[
    ...(state.masses.length?state.masses.map(m=>({label:'Masse '+WHERE[m.front],value:count(m.count)+'.'})):[{label:'Masses',value:'Aucune sur la carte.'}]),
    {label:'Contre une masse',value:'Chaque balle touche un infecté du premier rang. Une explosion ou un canon en touche plusieurs. Restez hors de son emprise : elle frappe tout ce qu’elle atteint.'},
    {label:'Au pied des murs',value:'Les infectés arrêtés contre un mur s’entassent : chacun compte pour '+String(G.weight).replace('.',',')+' corps dans la rampe, masses comprises, tant qu’il y reste. Dispersez-les et la rampe redescend.'},
    {label:'Remparts',value:'Une masse use les ouvrages qu’elle touche et charge la pyramide au pied des remparts de citadelle : seule une très grande horde déborde 48 m.'}]};
  }
  const api=Object.freeze({active:()=>state.active,step,masses,massed:()=>sum(state.masses),near,ramp,shake,at:(front,x,y)=>{const m=state.masses.find(o=>o.front===front);return m?new Rank(m,x,y):null;},
   landing:()=>point,blast,weight,wavePlan,overview,actions:()=>[],snapshot:()=>validate(g.phase==='assault'?state:{...state,spill:0,beat:0,masses:[]})});g.hordeMass219=api;
  g.expansions.register({id:'hordeMass219',title:'Masses de la horde',overview,actions:api.actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);told={wave:g.wave,fronts:state.masses.map(m=>m.front)};forget();},reset:()=>{state=fresh();told={wave:0,fronts:[]};forget();}});
  return api;
 }
 const api=Object.freeze({SIDES,initial,fresh,validate,boxOf,install});root.DeadwallHordeMass219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
