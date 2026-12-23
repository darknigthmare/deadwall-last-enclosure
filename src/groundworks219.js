/* Suite des travaux de terrain (docs/GAME_BIBLE.md §7.13 « un terrain modifiable ») : carrière, défrichage, couvert du
   talus, fossés et talus dans la vue à la première personne. NOUVELLES campagnes seulement.
   - Carrière : chantier d'une case dans l'emprise de la cité (catalogue, onglet Industrie). Financée, puis creusée à la
     main par les ouvriers ou par le Commandant qui tient ACTION / E. Une fois ouverte, c'est un gisement de pierre fini,
     récolté comme les autres. Épuisée, elle reste une cicatrice : la case ne se rebâtit pas.
   - Défrichage : on marque des arbres de l'emprise ; les ouvriers les abattent d'abord. Le bois est un prélèvement
     ordinaire (même geste, même sac, même dépôt). Un arbre debout cache à un tireur de la cité l'infecté qui passe
     dessous, sauf de près : défricher dégage le champ de tir.
   - Couvert : un fusilier ou le Commandant posté sur un talus dressé reçoit moins de dégâts d'un infecté au contact.
   - Douves : aucune mise en eau de l'alerte à la fin de l'assaut (lu par src/earthworks217.js).
   Registre creux, sauvegardé par case. Aucun tirage aléatoire, aucune horloge propre. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.Groundworks219Rules,Q=R.quarry,K=R.clearing,V=R.cover,E=C.Earthworks217Rules;
 const ID='quarry219',TILE=C.TILE,TILES=C.LOCAL_MAP217.tiles,NODE_BASE=950000000,NODE_STRIDE=1024;
 const KEYS=['version','active','quarries','marked'],CELL=['x','y','dug','left'];
 const ENTRY=Object.freeze({id:ID,name:'Carrière',icon:'◆',description:'Chantier d’une case dans l’emprise de la cité. Creusée, elle devient un gisement de pierre fini. Épuisée, elle reste une cicatrice.'});
 // Réglages techniques, sans effet sur l'équilibrage.
 const RETHINK_SECONDS=1,QUIET_SECONDS=30,WORKER_DANGER=105,REFRESH_SECONDS=1,BUCKET=64,EPS=1e-9;
 const TIER=C.tierLabel(Q.unlockTier);
 function initial(){return{version:1,active:false,quarries:[],marked:[]};}
 function fresh(){return{version:1,active:true,quarries:[],marked:[]};}
 const tilesOf=data=>C.campaignLocal217?C.campaignLocal217(data).tiles:TILES;
 const within=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
 const shape=(o,keys)=>Boolean(o)&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&Object.keys(o).every(k=>keys.includes(k));
 const nodeId=(x,y)=>NODE_BASE+x+y*NODE_STRIDE;
 function validate(raw,data){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Travaux de terrain 219 invalides.');},n=tilesOf(data);
  if(!shape(raw,KEYS)||raw.version!==1||typeof raw.active!=='boolean'||!Array.isArray(raw.quarries)||!Array.isArray(raw.marked))bad();
  if(raw.quarries.length>Q.maxQuarries||raw.marked.length>K.maxMarked||!raw.active&&(raw.quarries.length||raw.marked.length))bad();
  const seen=new Set();
  const quarries=raw.quarries.map(q=>{
   if(!shape(q,CELL)||!Number.isInteger(q.x)||!Number.isInteger(q.y)||q.x<1||q.y<1||q.x>=n-2||q.y>=n-2||!within(q.dug,Q.digSeconds)||!within(q.left,Q.stone)||seen.has(q.x+q.y*n))bad();
   // Un chantier qui n'est pas fini garde tout son gisement.
   if(q.dug<Q.digSeconds&&q.left!==Q.stone)bad();
   seen.add(q.x+q.y*n);return{x:q.x,y:q.y,dug:q.dug,left:q.left};
  });
  let last=0;
  for(const id of raw.marked){if(!Number.isInteger(id)||id<=last||id>=NODE_BASE)bad();last=id;}
  return{version:1,active:raw.active,quarries,marked:raw.marked.slice()};
 }
 const dug=q=>q.dug>=Q.digSeconds,spent=q=>dug(q)&&!(q.left>0);
 const centre=q=>({x:q.x*TILE+TILE/2,y:q.y*TILE+TILE/2});
 const percent=n=>Math.round(n*100)+' %',many=(n,one,more)=>n+' '+(n>1?more:one),num=n=>String(Math.round(n*100)/100).replace('.',',');

 // --- Vue à la première personne : boîtes des travaux de terrain (présentation seule) ------------------------------
 // Mètres (une case = un mètre), z vers le haut. Le sol de la vue ne se creuse pas : un fossé est une dalle sombre
 // bordée de déblais, une douve une dalle d'eau, un talus une levée à deux gradins, une carrière une fosse claire.
 const TINT=Object.freeze({site:[.36,.30,.20],spoil:[.42,.35,.25],pit:[.10,.08,.06],water:[.16,.30,.36],bodies:[.31,.23,.19],fill:[.48,.39,.27],
  bank:[.36,.30,.20],crest:[.54,.45,.31],quarry:[.55,.53,.47],quarryPit:[.21,.20,.18],scar:[.33,.32,.29]});
 function fpsBoxes(g,T){
  const out=[],W=g?.world,earth=g?.earthworks217,mine=g?.groundworks219;
  if(!W||!earth?.active?.()&&!mine?.active?.())return out;
  const floor=(x,y)=>T?T.elevation(W,(x+.5)*TILE,(y+.5)*TILE):0;
  const slab=(x,y,z,inset,d,tint)=>out.push({box:{x:x+inset,y:y+inset,z,w:1-inset*2,h:1-inset*2,d},tint});
  if(earth?.active?.()){
   const rules=E,moat=E.moat;
   for(const d of earth.list()){
    const z=floor(d.x,d.y);
    if(d.dug<rules.digSeconds){slab(d.x,d.y,z,.06,.03,TINT.site);continue;}
    slab(d.x,d.y,z,0,.06,TINT.spoil);
    if(d.back!==null){slab(d.x,d.y,z+.06,.14,.03+.1*d.back/rules.backfill.seconds,TINT.fill);continue;}
    const cap=d.wet?moat.capacity:rules.capacity,load=Math.min(1,d.fill/cap);
    slab(d.x,d.y,z+.06,.14,.03,load>=1?TINT.bodies:d.wet?TINT.water:TINT.pit);
    // Corps : un tas qui monte avec le comblement, jamais plus haut que le genou.
    if(d.fill>0)slab(d.x,d.y,z+.09,.3,.04+.3*load,TINT.bodies);
   }
   for(const b of earth.banks()){
    const z=floor(b.x,b.y),done=Math.min(1,b.built/rules.talus.buildSeconds);
    slab(b.x,b.y,z,0,.05+.45*done,TINT.bank);
    if(done>=1)slab(b.x,b.y,z+.5,.2,.4,TINT.crest);
   }
  }
  if(mine?.active?.())for(const q of mine.list()){
   const z=floor(q.x,q.y);
   if(q.dug<Q.digSeconds){slab(q.x,q.y,z,.06,.03+.04*q.dug/Q.digSeconds,TINT.site);continue;}
   slab(q.x,q.y,z,0,.06,q.left>0?TINT.quarry:TINT.scar);slab(q.x,q.y,z+.06,.16,.03,TINT.quarryPit);
  }
  return out;
 }

 function install(g){
  if(g.groundworks219)return g.groundworks219;if(!g.expansions)throw Error('Installer les opérations avant la suite des travaux de terrain.');
  let state=initial(),cells=new Map(),bound=null,dirty=true,quietCover=-Infinity;
  const tiles=()=>g.local?.tiles||TILES,key=(x,y)=>x+y*tiles();
  const inMap=(x,y)=>Number.isInteger(x)&&Number.isInteger(y)&&x>=1&&y>=1&&x<tiles()-2&&y<tiles()-2;
  const claims=new WeakMap();
  const active=()=>state.active,playing=()=>g.state==='playing'&&!g.gameOver&&Boolean(g.world);
  const unlocked=()=>active()&&(g.tier?.id||0)>=Q.unlockTier;
  const index=()=>{cells=new Map(state.quarries.map(q=>[key(q.x,q.y),q]));};
  const at=(x,y)=>cells.get(key(x,y))||null;
  const nodes=()=>g.world?.nodes||[];
  const nodeOf=q=>nodes().find(n=>n.id===nodeId(q.x,q.y)&&n.quarry219)||null;
  const touch=()=>{if(g.world)g.world.navigationVersion++;};
  // Gisement d'une carrière ouverte : un gisement de pierre comme les autres, tenu par le registre des carrières.
  function inject(){
   const w=g.world;if(!w||!Array.isArray(w.nodes))return;
   sync();
   const wanted=new Map(state.quarries.filter(q=>dug(q)&&q.left>0).map(q=>[nodeId(q.x,q.y),q]));
   let changed=false;
   for(let i=w.nodes.length-1;i>=0;i--){const n=w.nodes[i];if(!n.quarry219)continue;if(wanted.has(n.id)&&!n.depleted)wanted.delete(n.id);else{w.nodes.splice(i,1);changed=true;}}
   const Node=w.nodes.find(n=>!n.quarry219&&typeof n.harvest==='function')?.constructor;
   for(const [id,q] of wanted){
    const p=centre(q);let n;
    if(Node&&Node!==Object)n=new Node(id,'stone',p.x,p.y,q.left,Q.radius,(q.x*7+q.y*13)%4);
    else n={id,type:'stone',x:p.x,y:p.y,amount:q.left,radius:Q.radius,variant:(q.x*7+q.y*13)%4,depleted:false,flash:0,
     harvest(amount){if(this.depleted||!(amount>0)||!(this.amount>0))return 0;const value=Math.min(this.amount,amount);this.amount-=value;this.flash=.14;if(this.amount<=.01){this.amount=0;this.depleted=true;}return value;}};
    n.maxAmount=Q.stone;n.quarry219=true;w.nodes.push(n);changed=true;
   }
   if(changed)touch();
  }
  // Le gisement fait foi tant qu'il existe : la quantité qui reste est relue sur lui.
  function sync(){
   if(!g.world)return;
   for(const q of state.quarries){
    if(!dug(q)||!(q.left>0))continue;
    const n=nodeOf(q);if(!n)continue;
    const left=n.depleted?0:Math.max(0,Math.min(Q.stone,Number(n.amount)||0));
    if(left!==q.left){q.left=left;if(!(left>0)){dirty=true;g.notify?.('Carrière épuisée : il en reste une cicatrice.');}}
   }
  }
  function bind(){
   const w=g.world;if(!w)return;
   if(bound!==w){
    bound=w;dirty=true;trees.world=null;
    const place=w.placement.bind(w);
    // Aucun ouvrage sur une carrière, ouverte ou épuisée : le sol y est défoncé.
    w.placement=(def,gx,gy,rotation=0,ignoreId=0)=>{
     const result=place(def,gx,gy,rotation,ignoreId);if(!result.valid||!cells.size)return result;
     const d=def?.id&&Object.hasOwn(C.BUILDINGS,def.id)?w.definition(def.id):def,size=Array.isArray(d?.size)?d.size:[1,1],turned=Math.abs(rotation)%2===1;
     const width=turned?size[1]:size[0],height=turned?size[0]:size[1];
     for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(at(gx+x,gy+y))return{valid:false,reason:'Carrière : le sol est défoncé'};
     return result;
    };
   }
   if(dirty){dirty=false;inject();}
  }
  function site(gx,gy){
   if(!active())return{ok:false,reason:'Cette campagne a commencé avant la suite des travaux de terrain.'};
   if(!unlocked())return{ok:false,reason:'Technologie non disponible.'};
   if(!playing())return{ok:false,reason:'Aucune campagne en cours.'};
   bind();
   if(!inMap(gx,gy))return{ok:false,reason:'Hors de la zone'};
   if(at(gx,gy))return{ok:false,reason:'Une carrière occupe déjà cette case'};
   if(g.earthworks217?.at?.(gx,gy)||g.earthworks217?.bankAt?.(gx,gy))return{ok:false,reason:'Fossé ou talus à défaire d’abord'};
   const check=g.world.placement(C.BUILDINGS.woodWall,gx,gy,0);if(!check.valid)return{ok:false,reason:check.reason};
   if(g.world.terrain217&&g.world.terrainAt217(gx*TILE+TILE/2,gy*TILE+TILE/2)?.kind===2)return{ok:false,reason:'Pas de carrière sur une rampe.'};
   const core=g.core?.();
   if(!core||Math.max(Math.abs(gx-C.grid(core.x)),Math.abs(gy-C.grid(core.y)))>E.cityRadiusTiles)return{ok:false,reason:'Hors de l’emprise de la cité'};
   // Un mur a le droit de couper une chaussée, pas une carrière : seconde sonde avec une emprise d'une case qui n'est pas un mur.
   const ground=g.world.placement(C.BUILDINGS.perimeterLight,gx,gy,0);if(!ground.valid)return{ok:false,reason:ground.reason};
   if(state.quarries.length>=Q.maxQuarries)return{ok:false,reason:'Limite atteinte : '+Q.maxQuarries+' carrières par campagne'};
   return{ok:true};
  }
  const funded=()=>C.canAfford(g.resources,Q.cost);
  function quote(gx,gy){const q=site(gx,gy);return !q.ok?q:funded()?{ok:true}:{ok:false,reason:'Ressources insuffisantes.'};}
  // Pose : le chantier est financé ; il reste à l'accomplir.
  function open(gx,gy){
   const check=quote(gx,gy);if(!check.ok){g.notify?.(check.reason,'danger');return check;}
   C.spend(g.resources,Q.cost);const q={x:gx,y:gy,dug:0,left:Q.stone};state.quarries.push(q);cells.set(key(gx,gy),q);
   g.audio?.build?.();const p=centre(q);g.floaters?.push({x:p.x,y:p.y-20,text:'CARRIÈRE',color:'#d2a84a',life:1,maxLife:1});
   g.refreshMetrics?.(true);return{ok:true};
  }
  function excavate(q,work){
   if(dug(q)||!(work>0))return 0;
   const before=q.dug;q.dug=Math.min(Q.digSeconds,q.dug+work);
   if(dug(q)){dirty=true;bind();g.notify?.('Carrière ouverte : '+Q.stone+' pierre à extraire, comme un gisement.','good');g.refreshMetrics?.(true);}
   return q.dug-before;
  }
  const effort=()=>g.balance217?.effort?.()??1;
  const sites=()=>state.quarries.filter(q=>!dug(q));
  function release(u){const memo=claims.get(u);if(memo?.mine){memo.mine=false;memo.target=null;u.state='idle';u.think=0;}return false;}
  // Un ouvrier libre creuse la carrière après les chantiers d'ouvrages et après les fossés (ordres auto et bâtir).
  function updateAssignedUnit(u,dt){
   if(!active()||!state.quarries.length||!u||u.dead||u.kind!=='worker'||!(dt>0)||!Number.isFinite(dt)||!playing())return u?release(u):false;
   const order=g.workerOrder||'auto';
   if(order!=='auto'&&order!=='build'||u.carry>0||u.state==='return')return release(u);
   const all=sites();if(!all.length)return release(u);
   if(g.nearestZombie(u.x,u.y,WORKER_DANGER))return release(u);
   let memo=claims.get(u);const now=Number(g.elapsed)||0;
   if(!memo||memo.world!==g.world||now>=memo.until||now<memo.since){
    const native=g.world.incomplete().some(b=>g.workerJobAvailable(u,'build:'+b.id));
    memo={world:g.world,since:now,until:now+RETHINK_SECONDS,native,target:memo?.target||null,mine:Boolean(memo?.mine)};claims.set(u,memo);
   }
   if(memo.native)return release(u);
   let q=memo.target;
   if(!q||at(q.x,q.y)!==q||dug(q)||!g.workerJobAvailable(u,ID+':'+key(q.x,q.y))){
    q=null;let best=Infinity;
    for(const other of all){if(!g.workerJobAvailable(u,ID+':'+key(other.x,other.y)))continue;const p=centre(other),score=(p.x-u.x)**2+(p.y-u.y)**2;if(score<best){best=score;q=other;}}
    memo.target=q;
   }
   if(!q)return release(u);
   memo.mine=true;u.state='build';u.targetNode=-1;u.targetBuilding=-1;
   const p=centre(q);
   if(g.workerCanWorkAt(u,p,Q.workRange)){if(excavate(q,dt*effort())>0)g.recordActorAction159?.(u,'build',1.2,{continuous:true,facing:Math.atan2(p.y-u.y,p.x-u.x)});}
   else g.moveWorkerToJob(u,p,dt,ID+':'+key(q.x,q.y));
   return true;
  }
  // Le Commandant, à pied et les mains libres, creuse le chantier à sa portée tant qu'il tient ACTION / E.
  function commander(dt){
   const p=g.player;if(!p||p.dead||!(p.health>0)||p.regionAbsent)return;
   if(g.selectedBuild||g.rallyPlacement||p.reload>0||g.input?.mouseDown||g.input?.touchFire||g.expansions.busy()||g.linecare?.toolActive?.()
    ||g.fieldcraft?.context?.().mounted||g.expeditions?.driving?.()||g.frontier?.position?.()?.active)return;
   let q=null,best=Infinity;
   for(const other of sites()){const c=centre(other),score=(c.x-p.x)**2+(c.y-p.y)**2;if(score<best&&g.workerCanWorkAt(p,c,Q.workRange)){best=score;q=other;}}
   if(!q||g.nearestZombie(p.x,p.y,C.LINECARE_RULES.dangerRadius))return;
   // Une action du jeu déjà proposée sur la touche passe d'abord : un seul geste par pression.
   if(g.interactionText)return;
   g.interactionText='ACTION / E : creuser la carrière · '+percent(q.dug/Q.digSeconds);
   if(!g.input?.keys?.has?.('KeyE'))return;
   excavate(q,dt);p.action='build';
  }

  // --- Défrichage -----------------------------------------------------------------------------------------------
  // Arbre debout : un gisement de bois qui n'est ni un tas de grumes (variante 2) ni une pièce de décor.
  const standing=n=>Boolean(n)&&n.type==='wood'&&!n.depleted&&n.amount>0&&!n.sceneryKind&&Math.abs(n.variant||0)%4!==2;
  const inCity=n=>{const core=g.core?.();return Boolean(core)&&Math.max(Math.abs(C.grid(n.x)-C.grid(core.x)),Math.abs(C.grid(n.y)-C.grid(core.y)))<=E.cityRadiusTiles;};
  // Arbres debout, rangés par cases de 64 unités ; relu au plus une fois par seconde de jeu.
  const trees={world:null,until:-Infinity,since:0,count:0,map:new Map()};
  function forest(){
   const now=Number(g.elapsed)||0;
   if(trees.world===g.world&&now<trees.until&&now>=trees.since)return trees;
   trees.world=g.world;trees.since=now;trees.until=now+REFRESH_SECONDS;trees.count=0;trees.map=new Map();
   for(const n of nodes()){if(!standing(n))continue;trees.count++;const k=Math.floor(n.x/BUCKET)+Math.floor(n.y/BUCKET)*4096;const list=trees.map.get(k);if(list)list.push(n);else trees.map.set(k,[n]);}
   return trees;
  }
  // Arbre debout dont le couvert tient le point (x, y).
  function canopy(x,y,radius=0){
   const f=forest();if(!f.count)return null;
   const bx=Math.floor(x/BUCKET),by=Math.floor(y/BUCKET);
   for(let j=by-1;j<=by+1;j++)for(let i=bx-1;i<=bx+1;i++){const list=f.map.get(i+j*4096);if(!list)continue;
    for(const n of list)if(standing(n)&&(n.x-x)**2+(n.y-y)**2<=(n.radius+K.canopyMargin+radius)**2)return n;}
   return null;
  }
  // Un tireur de la cité (tourelle, fusilier) ne voit pas l'infecté sous le couvert, sauf de près.
  const hidden=(z,from)=>(z.x-from.x)**2+(z.y-from.y)**2>K.closeRange**2&&Boolean(canopy(z.x,z.y));
  let shooter=null;
  const aim=g.fireTarget217;
  if(typeof aim==='function')g.fireTarget217=function(x,y,range,...rest){
   const p=this.player;
   // La visée assistée du Commandant garde sa règle : seuls les tireurs de la cité lisent le couvert.
   if(!active()||p&&x===p.x&&y===p.y)return aim.call(this,x,y,range,...rest);
   const prior=shooter;shooter={x:Number.isFinite(rest[0])?rest[0]:x,y:Number.isFinite(rest[1])?rest[1]:y};
   try{return aim.call(this,x,y,range,...rest);}finally{shooter=prior;}
  };
  const nearby=g.nearbyZombies;
  if(typeof nearby==='function')g.nearbyZombies=function(...args){
   const list=nearby.apply(this,args);
   if(!shooter||!active()||!list.length||!forest().count)return list;
   const from=shooter;return list.filter(z=>!hidden(z,from));
  };
  const posts=()=>{const out=[];for(const b of g.world?.buildings?.values?.()||[])if(!b.dead&&b.completed&&b.def?.range>0)out.push(b);return out;};
  const marked=()=>new Set(state.marked);
  // Arbres debout de l'emprise que l'ordre peut encore marquer, du plus proche du point au plus lointain.
  function candidates(pick){
   const taken=marked(),out=[];
   for(const n of nodes())if(standing(n)&&!taken.has(n.id)&&Number.isInteger(n.id)&&n.id>0&&n.id<NODE_BASE&&inCity(n)){const score=pick(n);if(score!==null)out.push({n,score});}
   return out.sort((a,b)=>a.score-b.score||a.n.id-b.n.id).map(o=>o.n);
  }
  const nearPlayer=n=>{const p=g.player;if(!p)return null;const d=(n.x-p.x)**2+(n.y-p.y)**2;return d<=(K.radiusTiles*TILE)**2?d:null;};
  const inFire=n=>{let best=null;for(const b of posts()){const d=(n.x-b.x)**2+(n.y-b.y)**2;if(d<=b.def.range**2&&d>K.closeRange**2&&(best===null||d<best))best=d;}return best;};
  const gate=()=>!active()?'Cette campagne a commencé avant la suite des travaux de terrain.':!g.expansions.canAct()||g.frontier?.position?.()?.active?'Commandant indisponible.':null;
  function markQuote(pick,none){
   const closed=gate();if(closed)return{ok:false,reason:closed};
   const room=K.maxMarked-state.marked.length;if(room<=0)return{ok:false,reason:'Registre plein : '+K.maxMarked+' arbres marqués au plus.'};
   const list=candidates(pick);return list.length?{ok:true,nodes:list.slice(0,room),total:list.length}:{ok:false,reason:none};
  }
  const nearQuote=()=>markQuote(nearPlayer,'Aucun arbre debout de l’emprise à moins de '+K.radiusTiles+' cases.');
  const fireQuote=()=>markQuote(inFire,posts().length?'Aucun arbre ne masque le tir de vos postes.':'Aucun poste de tir en service.');
  function mark(q){
   if(!q.ok)return{ok:false,reason:q.reason};
   state.marked=[...new Set([...state.marked,...q.nodes.map(n=>n.id)])].sort((a,b)=>a-b);
   g.notify?.('Défrichage : '+many(q.nodes.length,'arbre marqué','arbres marqués')+(q.nodes.length<q.total?' sur '+q.total+' (registre plein)':'')+'. Les ouvriers les abattent d’abord ; le bois rentre au dépôt.','good');
   g.audio?.build?.();g.save?.(false);return{ok:true,count:q.nodes.length};
  }
  const markNear=()=>mark(nearQuote()),markFire=()=>mark(fireQuote());
  function unmark(){
   const closed=gate();if(closed)return{ok:false,reason:closed};
   if(!state.marked.length)return{ok:false,reason:'Aucun arbre marqué.'};
   state.marked=[];g.notify?.('Défrichage levé : les arbres restants ne sont plus prioritaires.');g.save?.(false);return{ok:true};
  }
  // Un arbre abattu, ou disparu sous un ouvrage, quitte le registre.
  function prune(){
   if(!state.marked.length||!g.world)return;
   const alive=new Set();for(const n of nodes())if(standing(n))alive.add(n.id);
   const kept=state.marked.filter(id=>alive.has(id));
   if(kept.length!==state.marked.length){state.marked=kept;trees.world=null;if(!kept.length)g.notify?.('Défrichage terminé : le champ de tir est dégagé.','good');}
  }
  // Les ouvriers en récolte prennent d'abord un arbre marqué : le reste du geste est la récolte ordinaire.
  const target=g.workerResourceTarget;
  if(typeof target==='function')g.workerResourceTarget=function(unit,...rest){
   if(active()&&state.marked.length&&unit&&(this.resources?.wood||0)<this.storage-.01){
    const wanted=marked();let best=Infinity,pick=null;
    for(const n of this.world.nodes){if(!wanted.has(n.id)||!standing(n)||!this.workerJobAvailable(unit,'gather:'+n.id))continue;const d=(n.x-unit.x)**2+(n.y-unit.y)**2;if(d<best){best=d;pick=n;}}
    if(pick)return pick;
   }
   return target.call(this,unit,...rest);
  };

  // --- Couvert du talus -------------------------------------------------------------------------------------------
  const onBank=e=>Boolean(e&&Number.isFinite(e.x)&&g.earthworks217?.active?.()&&g.earthworks217.bankAt(C.grid(e.x),C.grid(e.y))?.built);
  const shooterKind=e=>e===g.player||e?.kind==='soldier';
  // Tireur posté sur un talus dressé.
  const covered=e=>active()&&shooterKind(e)&&!e.dead&&onBank(e);
  // Le couvert ne joue que contre le coup d'un infecté au contact (`zombieStrike219`, posé par le moteur le temps du coup) :
  // ni la soif, ni la fièvre, ni un incendie, ni une chute ne le lisent.
  const bitten=e=>covered(e)&&Boolean(g.zombieStrike219)&&Boolean(g.nearestZombie?.(e.x,e.y,V.contactRange));
  const hurtUnit=g.damageUnit;
  if(typeof hurtUnit==='function')g.damageUnit=function(unit,amount,...rest){return hurtUnit.call(this,unit,amount>0&&bitten(unit)?amount*V.damageFactor:amount,...rest);};
  const hurtPlayer=g.damagePlayer;
  if(typeof hurtPlayer==='function')g.damagePlayer=function(amount,...rest){return hurtPlayer.call(this,amount>0&&bitten(this.player)?amount*V.damageFactor:amount,...rest);};
  function coverNote(){
   const p=g.player,now=Number(g.elapsed)||0;
   if(now<quietCover&&now>=quietCover-QUIET_SECONDS||!covered(p))return;
   quietCover=now+QUIET_SECONDS;g.notify?.('À couvert sur le talus : un infecté au contact vous blesse moins ('+percent(V.damageFactor)+' des dégâts).','good');
  }
  const flooding=()=>active();

  function tick(dt){
   if(!active()||!playing())return;
   bind();sync();if(dirty){dirty=false;inject();}prune();
   if(dt>0&&Number.isFinite(dt)&&!g.paused&&!g.activeOverlay){commander(dt);coverNote();}
  }
  function cancelQuote(){
   const closed=gate();if(closed)return{ok:false,reason:closed};
   const p=g.player;let q=null,best=Q.workRange**2;
   for(const other of sites()){const c=centre(other),score=(c.x-p.x)**2+(c.y-p.y)**2;if(score<=best){best=score;q=other;}}
   return q?{ok:true,quarry:q}:{ok:false,reason:'Rejoignez à pied un chantier de carrière.'};
  }
  function cancel(){
   const q=cancelQuote();if(!q.ok)return{ok:false,reason:q.reason};
   state.quarries=state.quarries.filter(o=>o!==q.quarry);index();g.notify?.('Chantier de carrière annulé. Le prix du chantier n’est pas rendu.');g.audio?.build?.();g.save?.(false);return{ok:true};
  }
  const tally=()=>{const out={total:state.quarries.length,site:0,open:0,spent:0,stone:0,marked:state.marked.length};
   for(const q of state.quarries){if(!dug(q))out.site++;else if(spent(q))out.spent++;else{out.open++;out.stone+=q.left;}}return out;};
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant la suite des travaux de terrain : ni carrière, ni défrichage ordonné, ni couvert du talus. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[{label:'Carrière',value:'Sans objet.'}]};
   sync();const t=tally(),masking=candidates(inFire).length+state.marked.filter(id=>{const n=nodes().find(o=>o.id===id);return n&&inFire(n)!==null;}).length;
   const under=(g.units||[]).filter(covered).length,self=covered(g.player);
   return{summary:t.marked?many(t.marked,'arbre marqué','arbres marqués')+' pour le défrichage : les ouvriers en récolte les abattent d’abord.':masking?many(masking,'arbre debout masque','arbres debout masquent')+' le tir de vos postes. Marquez-les pour le défrichage.':t.open?'La carrière donne : '+Math.ceil(t.stone)+' pierre encore en place.':'Rien à signaler sur le terrain.',rows:[
    {label:'Carrière',value:!unlocked()?'À partir de l’âge '+TIER+'.':(t.total?many(t.open,'ouverte','ouvertes')+' · '+many(t.site,'en chantier','en chantier')+' · '+many(t.spent,'épuisée','épuisées')+' · '+Math.ceil(t.stone)+' pierre en place. ':'Aucune. ')+'Catalogue, onglet Industrie : '+C.resourceText(Q.cost)+', puis '+Q.digSeconds+' s de travail (ouvriers aux ordres « auto » ou « bâtir », ou ACTION / E). '+Q.stone+' pierre par carrière, '+Q.maxQuarries+' par campagne. Épuisée, elle reste une cicatrice où rien ne se bâtit.'},
    {label:'Défrichage',value:many(t.marked,'arbre marqué','arbres marqués')+' ('+K.maxMarked+' au plus). Le bois abattu est une récolte ordinaire : il faut de la place au dépôt.'},
    {label:'Champ de tir',value:'Un arbre debout cache aux tourelles et aux fusiliers l’infecté qui passe dessous, sauf à moins de '+num(K.closeRange/TILE)+' cases du tireur. '+(posts().length?many(masking,'arbre gêne','arbres gênent')+' vos postes de tir.':'Aucun poste de tir en service.')},
    {label:'Couvert du talus',value:'Un fusilier ou le Commandant posté sur un talus dressé ne reçoit que '+percent(V.damageFactor)+' des dégâts d’un infecté au contact. '+(self?'Le Commandant est à couvert. ':'')+many(under,'fusilier à couvert','fusiliers à couvert')+'.'},
    {label:'Douves',value:'Aucune mise en eau de l’alerte à la fin de l’assaut.'}]};
  }
  function actions(){
   if(!active())return[];
   const f=fireQuote(),n=nearQuote(),out=[
    {id:'clear-fire',label:'Marquer les arbres qui masquent le tir',description:'Marque pour le défrichage les arbres debout de l’emprise qui se trouvent dans la portée d’un poste de tir.',disabled:!f.ok,reason:f.reason||many(f.nodes.length,'arbre','arbres')+'.',run:markFire},
    {id:'clear-near',label:'Marquer les arbres autour du Commandant',description:'Marque pour le défrichage les arbres debout de l’emprise à moins de '+K.radiusTiles+' cases.',disabled:!n.ok,reason:n.reason||many(n.nodes.length,'arbre','arbres')+'.',run:markNear}];
   if(state.marked.length){const closed=gate();out.push({id:'clear-stop',label:'Lever le défrichage',description:'Les arbres marqués ne sont plus prioritaires. Rien n’est replanté.',disabled:Boolean(closed),reason:closed||many(state.marked.length,'arbre marqué','arbres marqués')+'.',run:unmark});}
   if(sites().length){const c=cancelQuote();out.push({id:'cancel-quarry',label:'Annuler le chantier de carrière le plus proche',description:'Retire un chantier qui n’est pas fini. Son prix n’est pas rendu.',disabled:!c.ok,reason:c.reason||'Immédiat.',run:cancel});}
   return out;
  }
  // Catalogue : la carrière s'ajoute à l'onglet Industrie des campagnes qui suivent la règle.
  const shown=()=>unlocked()&&g.currentCategory==='industry';
  const entry=()=>{const list=g.ui?.buildList;return list?Array.from(list.children||[]).find(n=>n?.dataset?.buildId===ID)||null:null;};
  function catalogue(){
   const list=g.ui?.buildList,doc=root.document;if(!list)return;
   let node=entry();
   if(!shown()){if(node){if(typeof node.remove==='function')node.remove();else list.removeChild?.(node);}if(g.selectedBuild===ID&&!unlocked())g.selectedBuild=null;return;}
   const selected=g.selectedBuild===ID,left=Q.maxQuarries-state.quarries.length;
   const html='<span class="build-icon">'+ENTRY.icon+'</span><span class="build-copy"><strong>'+ENTRY.name+'</strong><small>'+ENTRY.description+'</small><span class="build-cost">'+C.resourceText(Q.cost)+' · reste '+left+' sur '+Q.maxQuarries+'</span></span>';
   if(!node){
    if(!doc?.createElement)return;
    node=doc.createElement('button');node.dataset.buildId=ID;
    node.addEventListener?.('click',()=>g.selectBuild(ID));list.appendChild(node);
   }
   if(node.innerHTML!==html)node.innerHTML=html;
   node.className='build-item'+(selected?' selected':'')+(funded()&&left>0?' is-affordable':'');
  }
  const menu=g.refreshBuildMenu;
  if(typeof menu==='function')g.refreshBuildMenu=function(...args){const result=menu.apply(this,args);try{catalogue();}catch(error){/* l'entrée de catalogue ne bloque jamais le menu */}return result;};
  const afford=g.refreshBuildAffordability;
  if(typeof afford==='function')g.refreshBuildAffordability=function(...args){const result=afford.apply(this,args);try{if(entry())catalogue();}catch(error){/* idem */}return result;};
  // La carrière n'est pas un ouvrage du monde : la pose et l'aperçu lui sont propres.
  const lineWall=g.isLineWall;
  if(typeof lineWall==='function')g.isLineWall=function(def,...rest){return !def&&this.selectedBuild===ID?false:lineWall.call(this,def,...rest);};
  const placeOne=g.placeOne;
  if(typeof placeOne==='function')g.placeOne=function(type,gx,gy,...rest){return type===ID?open(gx,gy).ok:placeOne.call(this,type,gx,gy,...rest);};
  const placement=g.drawPlacement;
  if(typeof placement==='function')g.drawPlacement=function(ctx,...rest){
   if(this.rallyPlacement||this.selectedBuild!==ID)return placement.call(this,ctx,...rest);
   const x=C.grid(this.input.mouseWorldX),y=C.grid(this.input.mouseWorldY),q=quote(x,y);
   ctx.save();ctx.globalAlpha=.58;ctx.fillStyle=q.ok?'rgba(111,164,102,.55)':'rgba(183,71,62,.55)';ctx.fillRect(x*TILE+2,y*TILE+2,TILE-4,TILE-4);
   ctx.strokeStyle='rgba(255,255,255,.7)';ctx.strokeRect(x*TILE+2,y*TILE+2,TILE-4,TILE-4);
   if(typeof ctx.fillText==='function'){
    const text=q.ok?'Carrière · '+C.resourceText(Q.cost):q.reason;
    ctx.globalAlpha=1;ctx.font='600 13px system-ui,sans-serif';ctx.textAlign='center';
    const tx=x*TILE+TILE/2,ty=y*TILE-8,width=(ctx.measureText?.(text)?.width||text.length*7)+12;
    ctx.fillStyle='rgba(16,14,11,.82)';ctx.fillRect(tx-width/2,ty-15,width,20);ctx.fillStyle=q.ok?'#e9e4d6':'#f0c36a';ctx.fillText(text,tx,ty);
   }
   ctx.restore();
  };
  const update=g.update;
  if(typeof update==='function')g.update=function(dt,...rest){const result=update.call(this,dt,...rest);tick(dt);return result;};
  // Rendu au sol : chantier pointillé, fosse claire de la carrière ouverte, cicatrice grise et fendue de la carrière
  // épuisée ; anneau orangé au pied des arbres marqués. Positions fixées par la case, sans hasard.
  function paint(ctx,view){
   const pad=TILE,hide=(x,y)=>view&&(x+TILE+pad<view.left||x-pad>view.right||y+TILE+pad<view.top||y-pad>view.bottom);
   for(const q of state.quarries){
    const x=q.x*TILE,y=q.y*TILE;if(hide(x,y))continue;
    ctx.save();
    if(!dug(q)){
     const done=q.dug/Q.digSeconds;
     ctx.fillStyle='rgba(120,112,98,'+(.25+.5*done).toFixed(3)+')';ctx.fillRect(x+2,y+2,TILE-4,TILE-4);
     ctx.strokeStyle='#d6cfbd';ctx.lineWidth=1.5;ctx.setLineDash?.([5,4]);ctx.strokeRect(x+3,y+3,TILE-6,TILE-6);ctx.setLineDash?.([]);
     ctx.fillStyle='#211f19';ctx.fillRect(x+5,y+TILE-8,TILE-10,3);ctx.fillStyle='#d6cfbd';ctx.fillRect(x+5,y+TILE-8,(TILE-10)*done,3);
     ctx.restore();continue;
    }
    const dead=spent(q);
    ctx.fillStyle=dead?'#5b5850':'#8d887b';ctx.fillRect(x+1,y+1,TILE-2,TILE-2);
    ctx.fillStyle=dead?'#3d3b36':'#55524a';ctx.fillRect(x+4,y+4,TILE-8,TILE-8);
    ctx.fillStyle=dead?'#2b2a27':'#3a3833';ctx.fillRect(x+8,y+8,TILE-16,TILE-16);
    // Gradins de taille : deux traits fixes ; fentes de la cicatrice.
    ctx.strokeStyle=dead?'rgba(20,19,17,.8)':'rgba(214,207,189,.55)';ctx.lineWidth=1;ctx.beginPath();
    ctx.moveTo(x+4,y+11+(q.x%3));ctx.lineTo(x+TILE-4,y+11+(q.x%3));ctx.moveTo(x+4,y+21+(q.y%3));ctx.lineTo(x+TILE-4,y+21+(q.y%3));
    if(dead){ctx.moveTo(x+7,y+6);ctx.lineTo(x+15,y+17);ctx.lineTo(x+11,y+26);ctx.moveTo(x+24,y+5);ctx.lineTo(x+19,y+15);ctx.lineTo(x+26,y+25);}
    ctx.stroke();
    if(!dead){const left=q.left/Q.stone;ctx.fillStyle='#211f19';ctx.fillRect(x+5,y+TILE-7,TILE-10,3);ctx.fillStyle='#d6cfbd';ctx.fillRect(x+5,y+TILE-7,(TILE-10)*left,3);}
    ctx.restore();
   }
   if(state.marked.length){
    const wanted=marked();
    ctx.save();ctx.strokeStyle='#e08a3c';ctx.lineWidth=2;ctx.setLineDash?.([6,4]);
    for(const n of nodes()){
     if(!wanted.has(n.id)||!standing(n)||hide(n.x-TILE/2,n.y-TILE/2))continue;
     ctx.beginPath();ctx.arc(n.x,n.y,n.radius+7,0,Math.PI*2);ctx.stroke();
    }
    ctx.setLineDash?.([]);ctx.restore();
   }
  }
  const ground=g.drawGround;
  if(typeof ground==='function')g.drawGround=function(...args){
   const result=ground.apply(this,args);
   if(active()&&(state.quarries.length||state.marked.length)&&args[0]&&playing())try{paint(args[0],args[1]);}catch(error){/* un dessin ne bloque jamais la partie */}
   return result;
  };
  const snapshot=()=>{sync();return validate(state);};
  function load(next){
   // Les gisements de l'ancien registre quittent le monde ; ceux du nouveau y entrent au prochain pas.
   if(g.world&&Array.isArray(g.world.nodes)){let gone=false;for(let i=g.world.nodes.length-1;i>=0;i--)if(g.world.nodes[i].quarry219){g.world.nodes.splice(i,1);gone=true;}if(gone)touch();}
   state=next;index();dirty=true;trees.world=null;quietCover=-Infinity;
   try{g.refreshBuildMenu?.(true);}catch(error){/* menu absent hors partie */}
  }
  const api=Object.freeze({ID,active,unlocked,flooding,covered,canopy:(x,y)=>Boolean(active()&&canopy(x,y)),hidden:(z,from)=>active()&&hidden(z,from),
   at:(x,y)=>{const q=at(x,y);return q?{...q,dug:dug(q),work:q.dug,spent:spent(q)}:null;},list:()=>state.quarries.map(q=>({...q})),marked:()=>state.marked.slice(),
   tally,quote,open,cancel,cancelQuote,markNear,markFire,nearQuote,fireQuote,unmark,updateAssignedUnit,tick,overview,actions,snapshot});
  g.groundworks219=api;
  g.expansions.register({id:'groundworks219',title:'Carrière et défrichage',overview,actions,validate,snapshot,restore:raw=>load(validate(raw)),reset:()=>load(fresh())});
  return api;
 }
 const api=Object.freeze({ID,NODE_BASE,nodeId,initial,fresh,validate,fpsBoxes,install});root.DeadwallGroundworks219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
