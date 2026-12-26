/* Lieux singuliers 219 (docs/GAME_BIBLE.md §7.13, rang « singulier ») : NOUVELLES campagnes seulement.
   Trois à cinq lieux DÉJÀ générés par région reçoivent un nom, une trace, une rencontre et une décision. Ils sont choisis
   par une fonction pure du monde (`select`) : loin de D-17, espacés, jamais un lieu remarquable, classés par hachage de
   la graine et de l'identifiant. Aucun lieu n'est créé, déplacé, renommé ni modifié ; aucun flux de génération n'est tiré.
   - Vu de loin : un repère sobre sur l'atlas et en vue de région, sans nom (dérivé, jamais sauvegardé).
   - Repéré : en sortie, à `spot` mètres, le lieu livre son nom et sa trace (sauvegardé).
   - Décision : sur place, à pied, une seule fois ; deux issues, chacune avec son prix — moral de la cité, et au plus un
     lot chargé dans le sac. Le lien du lieu (récit ou faction) est gardé avec la décision pour les chantiers à venir.
   Les textes viennent de la table `C.Singular219Rules.places`.
   Deuxième tranche (clés facultatives `stakes` et `told` : une campagne commencée avant elles garde la première) :
   - Menace propre au lieu, dite par sa trace (`threats`) : infectés ordinaires de plus sur place, bruit de la décision, ou
     approche fermée aux véhicules. Les infectés s'ajoutent aux occupants du lieu, comme un nid (`guests`, fonction pure).
   - Faction liée : chaque issue fait bouger d'un cran la relation avec les Relais ou les Rouleurs, dit avant de choisir.
     Faction pas encore rencontrée : le cran attend la rencontre (`told` : décisions déjà réglées) ; rien ne dit au joueur
     qu'une faction est absente de la graine.
   - Monde sans bord (génération 12) : un lieu par histoire, sur une spirale propre à la graine ; pour chaque lieu, un canton
     visé puis ses voisins, lus un par un quand on s'en approche. Fonction pure ; rien n'est écrit dans le monde.
   Une campagne commencée avant cette règle n'a aucun lieu singulier. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),G=need('DeadwallFrontierGeometry','./frontier-geometry.js'),M=need('DeadwallRemarkable217','./remarkable217.js');
 const R=C.Singular219Rules,PLACES=R.places.list,OPTIONS=['a','b'];
 // Réglages techniques, sans effet sur l'équilibrage : cadence du relevé, couleur des repères.
 const CHECK_SECONDS=.5,COLOR='#cdb4e0',DONE='#8b9488';
 const ID=/^P\d{4}$/,OPEN_ID=/^K/,KEYS=['version','active','sighted','decided'],THREATS=R.threats,GOLDEN=Math.PI*(3-Math.sqrt(5)),SIDE=C.WorldGradient219Rules.remarkable.canton,FACTIONS=Object.freeze({relais:'les Relais',rouleurs:'les Rouleurs'});
 const WINDS=['E','SE','S','SO','O','NO','N','NE'];
 const LINKS=Object.freeze({recit:'récit de la région',relais:'les Relais',rouleurs:'les Rouleurs'});
 function initial(){return{version:1,active:false,sighted:[],decided:{}};}
 function fresh(){return{...initial(),active:true,stakes:true,told:[]};}
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Lieux singuliers 219 invalides.');};
  if(!raw||typeof raw!=='object'||Array.isArray(raw))bad();
  const {stakes,told,...rest}=raw;
  if(rest.version!==1||typeof rest.active!=='boolean'||Object.keys(rest).length!==KEYS.length||Object.keys(rest).some(k=>!KEYS.includes(k)))bad();
  if(stakes!==undefined?stakes!==true||!raw.active||!Array.isArray(told):told!==undefined)bad();
  if(!Array.isArray(raw.sighted)||raw.sighted.length>(OPEN_ID.test(raw.sighted[0])?PLACES.length:R.max))bad();
  // Un monde sans bord n'a que des lieux de canton ; ils viennent avec la deuxième tranche.
  const form=OPEN_ID.test(raw.sighted[0])?stakes&&M.ID:ID;
  raw.sighted.forEach((id,i)=>{if(typeof id!=='string'||!form||!form.test(id)||form===M.ID&&!OPEN_ID.test(id)||i&&!(raw.sighted[i-1]<id))bad();});
  if(!raw.decided||typeof raw.decided!=='object'||Array.isArray(raw.decided))bad();
  const decided={};
  for(const[id,option]of Object.entries(raw.decided)){if(!raw.sighted.includes(id)||!OPTIONS.includes(option))bad();decided[id]=option;}
  if(!raw.active&&raw.sighted.length)bad();
  if(told)told.forEach((id,i)=>{if(typeof id!=='string'||!Object.hasOwn(decided,id)||i&&!(told[i-1]<id))bad();});
  return{version:1,active:raw.active,sighted:raw.sighted.slice(),decided,...(stakes?{stakes,told:told.slice()}:{})};
 }
 // Nombre de lieux singuliers de la région : fonction pure de la graine, entre `min` et `max`.
 const countFor=seed=>R.min+G.hash(seed,'singular219-count')%(R.max-R.min+1);
 // Lieux de la région finie ; aucun sur un monde illisible. Monde sans bord (génération 12) : voir `slots`.
 function sitesOf(world){
  const e=typeof world.extent==='function'?world.extent():null;
  if(e&&e.bounded!==true)return null;
  if(Array.isArray(world.pois))return world.pois;
  return e&&typeof world.sitesIn==='function'?[...world.sitesIn({left:e.minX,top:e.minY,right:e.maxX,bottom:e.maxY})]:null;
 }
 const storiesOf=seed=>PLACES.map(place=>({place,rank:G.hash(seed,place.id,'singular219-place')})).sort((a,b)=>a.rank-b.rank||(a.place.id<b.place.id?-1:1));
 const promote=(p,place)=>Object.freeze({id:p.id,name:p.name,x:p.x,y:p.y,radius:Math.hypot(p.w,p.h)/2,place});
 const cache=new WeakMap();
 // Sélection pure : même monde, mêmes lieux, mêmes histoires. Rien n'est écrit dans le monde.
 function select(world){
  if(!world||!world.home)return Object.freeze([]);
  const known=cache.get(world);if(known)return known;
  const sites=sitesOf(world),taken=new Set(M.select(world).map(e=>e.id)),pool=[];
  for(const p of sites||[]){
   if(!p||!ID.test(p.id)||p.occupation==='allied'||(p.generation||0)>R.maxGeneration||!(p.w*p.h>=R.minArea)||taken.has(p.id))continue;
   if(Math.hypot(p.x-world.home.x,p.y-world.home.y)<R.homeClearance)continue;
   pool.push({p,rank:G.hash(world.seed,p.id,'singular219')});
  }
  pool.sort((a,b)=>a.rank-b.rank||(a.p.id<b.p.id?-1:1));
  // Les histoires sont distribuées dans un ordre propre à la graine : deux régions n'ont pas les mêmes lieux nommés.
  const stories=storiesOf(world.seed);
  const list=[],count=Math.min(countFor(world.seed),stories.length);
  for(const c of pool){
   if(list.length>=count)break;
   if(list.some(e=>Math.hypot(e.x-c.p.x,e.y-c.p.y)<R.spacing))continue;
   list.push(promote(c.p,stories[list.length].place));
  }
  Object.freeze(list);cache.set(world,list);return list;
 }
 // --- Monde sans bord ---
 // Un emplacement par histoire : direction d'or depuis un azimut propre à la graine, distance croissante. Les emplacements sont
 // écartés de plus de `spacing` ; chacun retient un lieu du canton visé, sinon du premier canton voisin qui en a un.
 const OPEN=new WeakMap(),unit=n=>n/4294967296;
 function slots(world){
  let list=OPEN.get(world);if(list)return list;
  const O=R.open,base=unit(G.hash(world.seed,'singular219-open'))*Math.PI*2;
  list=storiesOf(world.seed).map(({place},i)=>{
   const a=base+i*GOLDEN,d=O.first+O.step*i+(unit(G.hash(world.seed,i,'singular219-far'))-.5)*O.jitter,x=world.home.x+Math.cos(a)*d,y=world.home.y+Math.sin(a)*d,cx=Math.floor(x/SIDE),cy=Math.floor(y/SIDE),order=[[cx,cy]];
   for(let v=-1;v<=1;v++)for(let u=-1;u<=1;u++)if(u||v)order.push([cx+u,cy+v]);
   return{place,x,y,order,next:0,done:false,entry:null};
  });
  OPEN.set(world,list);return list;
 }
 // Lit un canton de plus pour cet emplacement ; vrai quand il est fixé.
 function scan(world,s){
  if(s.done)return true;
  let best=null;
  for(const p of world.placesOf(...s.order[s.next++])){
   if(!p?.gradient219||!M.ID.test(p.id)||p.occupation==='allied'||!(p.w*p.h>=R.minArea)||M.kindOf(p)||Math.hypot(p.x-world.home.x,p.y-world.home.y)<R.homeClearance)continue;
   const rank=G.hash(world.seed,p.id,'singular219');if(!best||rank<best.rank||rank===best.rank&&p.id<best.p.id)best={p,rank};
  }
  if(best)s.entry=promote(best.p,s.place);
  s.done=Boolean(best)||s.next>=s.order.length;return s.done;
 }
 const slotOf=(world,id)=>{const m=/^K(-?\d+)_(-?\d+):/.exec(id);return m&&slots(world).find(s=>s.order.some(c=>c[0]===+m[1]&&c[1]===+m[2]))||null;};
 const known=world=>slots(world).map(s=>s.entry).filter(Boolean);
 // Charge au plus un canton : emplacements des lieux cités par la campagne d'abord, puis ceux à portée de vue du point.
 function advance(world,o,ids){
  const wanted=[...ids.map(id=>slotOf(world,id)).filter(Boolean),...slots(world).filter(s=>Math.hypot(s.x-o.x,s.y-o.y)<=R.sight+SIDE*2.2)];
  const s=wanted.find(s=>!s.done);if(!s)return false;
  scan(world,s);return true;
 }
 // Lieu singulier d'un identifiant, dans l'un ou l'autre monde ; `null` pour un lieu ordinaire.
 function entryAt(world,id){
  if(!M.isOpen(world))return select(world).find(e=>e.id===id)||null;
  const s=slotOf(world,id);if(!s)return null;
  while(!scan(world,s));return s.entry?.id===id?s.entry:null;
 }
 // Infectés de plus sur place : fonction pure du monde et du lieu, bornée par la table. Le lieu d'une faction n'en a pas.
 const homes=new WeakMap();
 function homesOf(world){
  let ids=homes.get(world);if(ids)return ids;
  const L=need('DeadwallFactions217','./factions217.js')?.lairs?.(world)||{},P=need('DeadwallFactions219','./factions219.js')?.places?.(world)||{};
  ids=new Set([...Object.values(L),...Object.values(P)].filter(Boolean).map(e=>e.id));homes.set(world,ids);return ids;
 }
 function guests(world,p){
  const e=p&&typeof p.id==='string'?entryAt(world,p.id):null,n=e&&THREATS[e.place.id]?.guests||0;
  return n&&!M.isOpen(world)&&homesOf(world).has(p.id)?0:n;
 }
 const metres=d=>d>=1000?(d/1000).toFixed(1).replace('.',',')+' km':Math.round(d)+' m';
 const wind=(dx,dy)=>WINDS[(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8];
 const signed=n=>(n>0?'+':'−')+Math.abs(n);
 const lot=c=>c.amount+' '+C.RESOURCE_META[c.resource].label.toLowerCase();
 // Prix annoncé d'une issue : jamais caché au joueur.
 function price(option){const e=option.effect;return'moral '+signed(e.morale)+(e.carry?' · '+lot(e.carry)+' dans le sac':'');}
 // Losange sobre, pied en (x,y). Dessin seul.
 function mark(c,x,y,r,color,filled){
  c.save();c.strokeStyle=color;c.fillStyle=color;c.lineWidth=1.5;c.beginPath();
  c.moveTo(x,y-r*2);c.lineTo(x+r,y-r);c.lineTo(x,y);c.lineTo(x-r,y-r);c.closePath();if(filled)c.fill();c.stroke();c.restore();
 }
 function tag(c,text,x,y,color,width){
  c.save();c.font='bold 12px system-ui, sans-serif';c.textAlign='center';
  const w=Math.min(width||Infinity,(c.measureText(text)?.width||text.length*7)+10),left=Math.max(4,Math.min((width||Infinity)-w-4,x-w/2));
  c.fillStyle='rgba(12,24,18,.86)';c.fillRect(left,y-12,w,17);c.fillStyle=color;c.fillText(text,left+w/2,y+1,w-6);c.restore();
 }
 function drawBarrier(c,o){
  c.save();c.translate(o.x,o.y);
  if(o.kind==='stake'){c.fillStyle='rgba(0,0,0,.3)';c.fillRect(-.02,.02,.5,.1);c.fillStyle='#6b5a42';c.fillRect(-.07,-.75,.14,.8);c.fillStyle='#b5483a';c.fillRect(-.07,-.75,.34,.2);}
  else if(o.kind==='tyres')for(const [x,y]of[[-.45,.1],[.4,.15],[0,-.25]]){c.fillStyle='#1c1e1d';c.beginPath();c.arc(x,y,.42,0,Math.PI*2);c.fill();c.strokeStyle='#3b3e3b';c.lineWidth=.07;c.stroke();c.fillStyle='#4a4a42';c.beginPath();c.arc(x,y,.18,0,Math.PI*2);c.fill();}
  else{c.rotate(o.a);c.fillStyle='rgba(0,0,0,.35)';c.fillRect(-.95,-.25,2,.75);c.fillStyle='#8b8a80';c.fillRect(-1,-.36,2,.72);c.fillStyle='#a9a79a';c.fillRect(-1,-.36,2,.26);c.fillStyle='#b5483a';for(const x of[-.75,-.05,.65])c.fillRect(x,-.1,.32,.22);}
  c.restore();
 }
 function install(g,doc){
  if(g.singular219)return g.singular219;if(!g.expansions)throw Error('Installer les opérations avant les lieux singuliers.');
  let state=initial(),clock=-Infinity,seenWorld=null,halted=null;
  const forget=()=>{clock=-Infinity;seenWorld=null;halted=null;};
  const active=()=>state.active&&Boolean(g.frontier);
  const world=()=>g.frontier.world();
  const staked=()=>state.stakes===true;
  const sites=()=>{if(!active())return Object.freeze([]);const w=world();return!M.isOpen(w)?select(w):staked()?known(w):Object.freeze([]);};
  const total=()=>active()&&staked()&&M.isOpen(world())?PLACES.length:sites().length;
  const entry=id=>sites().find(e=>e.id===id)||null;
  const origin=()=>{const f=g.frontier.position(),P=root.DeadwallAtlasProjection;try{if(!f.active&&P?.playerPosition)return P.playerPosition(g,f);}catch(error){/* repli : position régionale */}return f;};
  const insert=(list,id)=>{if(!list.includes(id)){list.push(id);list.sort();}};
  function view(e,o=origin()){
   const dx=e.x-o.x,dy=e.y-o.y,sighted=state.sighted.includes(e.id),decided=state.decided[e.id]||null;
   // Le nom, le lien et la trace ne sont livrés qu'une fois le lieu repéré.
   return{id:e.id,name:e.name,x:e.x,y:e.y,distance:Math.hypot(dx,dy),bearing:wind(dx,dy),far:Math.hypot(dx,dy)<=R.sight,sighted,decided,
    title:sighted?e.place.name:null,link:sighted?e.place.link:null,trace:sighted?e.place.trace:null,danger:sighted&&staked()?dangerOf(e):null};
  }
  // --- Menace propre au lieu ---
  // Un avant-poste tenu occupe le lieu : ses gens ont fait la place, plus rien n'y attend.
  const heldPost=id=>{try{return Boolean(g.outposts217?.active?.()&&g.outposts217.posts().some(p=>p.id===id));}catch(error){return false;}};
  const guestsOf=(w,p)=>!active()||!staked()||!p?0:(n=>n&&heldPost(p.id)?0:n)(guests(w,p));
  // Trace et règle, dites ensemble : ce qui attend, ce qui s'entend, ce qui barre.
  function dangerOf(e){
   const t=THREATS[e.place.id];if(!t)return null;
   const w=world(),p=w.site(e.id),n=guestsOf(w,p),base=n?w.threatCount(p):0,parts=[];
   let left=0;for(let i=base;i<base+n;i++)if(g.frontier.enemyHealth(e.id+':e'+i)!==0)left++;
   if(n)parts.push(left?left+' infectés de plus sur place':'plus aucun des infectés du lieu n’est debout');
   if(t.noise&&!state.decided[e.id])parts.push('la décision s’entend à '+metres(t.noise));
   if(t.closed&&!state.decided[e.id])parts.push('aucun véhicule à moins de '+metres(e.radius+t.closed)+' tant que la décision n’est pas prise');
   return t.sign+(parts.length?' Danger : '+parts.join(', ')+'.':'');
  }
  const chicane=(x,y)=>staked()&&active()?sites().find(e=>THREATS[e.place.id]?.closed&&!state.decided[e.id]&&Math.hypot(e.x-x,e.y-y)<=e.radius+THREATS[e.place.id].closed)||null:null;
  // Demandé par le moteur de sortie à chaque pas en véhicule : lecture seule. On peut toujours s'éloigner.
  const driveFactor=(x,y,dx,dy)=>{const e=chicane(x,y);return e&&(e.x-x)*dx+(e.y-y)*dy>0?0:1;};
  // Ce que l'on voit de la chicane : blocs et pneus en quinconce là où une route coupe la limite, piquets ailleurs. À pied, on
  // passe entre eux ; seule la limite ci-dessus arrête un véhicule. Dessin seul, disparu avec la décision.
  const LINES=new Map();
  function barrier(e){
   const w=world(),r=e.radius+THREATS[e.place.id].closed,key=w.seed+':'+e.id;let line=LINES.get(key);if(line)return line;
   line=[];const n=Math.max(16,Math.round(r*Math.PI*2/3));
   for(let i=0;i<n;i++){
    const a=i/n*Math.PI*2,x=e.x+Math.cos(a)*r,y=e.y+Math.sin(a)*r;let road=null;try{road=w.nearestRoad({x,y});}catch(error){/* aucune route */}
    const on=road?.road&&road.d<=road.road.width/2+1;
    if((on||i%4===0)&&!w.blocked(x,y,.3))line.push({x:x+Math.cos(a)*(on&&i%2?1.4:0),y:y+Math.sin(a)*(on&&i%2?1.4:0),a:a+Math.PI/2,kind:on?i%3?'block':'tyres':'stake'});
   }
   LINES.clear();LINES.set(key,line);return line;
  }
  // Chicanes encore fermées près d'un point, avec leurs obstacles : lecture pour l'image du chef de sortie (src/coop-sortie218.js).
  const barriers=(x,y,range)=>staked()&&active()?sites().filter(e=>THREATS[e.place.id]?.closed&&!state.decided[e.id]&&Math.hypot(e.x-x,e.y-y)<=range+e.radius+THREATS[e.place.id].closed).flatMap(barrier):[];
  function depthEntries(v,box){
   if(v?.z!==0||!staked()||!active())return[];
   return sites().filter(e=>THREATS[e.place.id]?.closed&&!state.decided[e.id]).filter(e=>{const r=e.radius+THREATS[e.place.id].closed+3;return e.x+r>box.l&&e.x-r<box.r&&e.y+r>box.t&&e.y-r<box.b;})
    .flatMap(e=>barrier(e).filter(o=>o.x>box.l-2&&o.x<box.r+2&&o.y>box.t-2&&o.y<box.b+2).map((o,i)=>({kind:'object',id:'chicane:'+e.id+':'+i,depth:o.y,draw:c=>drawBarrier(c,o)})));
  }
  // Un infecté en vue, tout près : on ne fouille pas, on ne décide pas (même distance que la fouille).
  function pressed(f){
   const near=e=>e&&!e.dead&&(e.hp??1)>0&&(e.z||0)===f.z&&Math.hypot(e.x-f.x,e.y-f.y)<R.close&&world().line(e,f,f.z,f.inside??null,null,.015);
   return(g.frontier.contacts?.()||[]).some(near)||(g.worldEvolution?.groupMembers?.()||[]).some(near);
  }
  // --- Faction liée ---
  // Effet annoncé avant le choix ; '' pour un lieu lié au seul récit.
  function regardText(e,option){
   const who=staked()&&FACTIONS[e.place.link];if(!who)return'';
   const o=g.factions217?.outlook?.(e.place.link),n=R.regard[option];
   if(!o)return'aucun effet de faction dans cette campagne';
   if(o.ended)return who+(o.ended==='destroyed'?' ne sont plus : sans effet':o.ended==='rallied'?' vivent à D-17 : sans effet':' ne traitent plus avec D-17 : sans effet');
   if(!o.known)return'relation avec '+who+', s’ils tiennent encore la route : un cran '+(n>0?'mieux':'moins bien')+' à la première rencontre';
   if(o.rep===(n>0?o.max:o.min))return'relation avec '+who+' : déjà au plus '+(n>0?'haut':'bas');
   return'relation avec '+who+' : un cran '+(n>0?'mieux':'moins bien');
  }
  // Règle les décisions dont la faction peut désormais avoir connaissance ; une faction jamais rencontrée reste en attente, sans un mot.
  function settle(late){
   if(!staked())return;
   for(const id of Object.keys(state.decided)){
    if(state.told.includes(id))continue;
    const e=entry(id);if(!e)continue;
    const who=FACTIONS[e.place.link],r=who?g.factions217?.remember?.(e.place.link,R.regard[state.decided[id]])||'void':'void';
    if(r==='wait')continue;
    insert(state.told,id);
    if(r==='moved')g.notify?.((late?'La nouvelle a couru ('+e.place.name+') : '+who+' savent ce que D-17 a fait':'Relation avec '+who)+' — '+g.factions217.outlook(e.place.link).standing+'.',R.regard[state.decided[id]]>0?'good':'danger');
   }
  }
  function list(){const o=active()?origin():null;return sites().map(e=>view(e,o)).sort((a,b)=>a.distance-b.distance||(a.id<b.id?-1:1));}
  // Décisions prises, avec le lien du lieu : lecture pour les chantiers à venir (factions, récit).
  const decisions=()=>sites().filter(e=>state.decided[e.id]).map(e=>({id:e.id,place:e.place.id,link:e.place.link,option:state.decided[e.id]}));
  const onSite=e=>{const f=g.frontier.position();return f.active&&f.z===0&&Math.hypot(e.x-f.x,e.y-f.y)<=e.radius+R.reach;};
  function tick(){
   if(!active()||g.state!=='playing'||g.gameOver||!g.world)return;
   if(seenWorld!==g.world){forget();seenWorld=g.world;}
   // Repérage : en sortie seulement, Commandant dehors au niveau du sol. Depuis la cité, un lieu reste « vu de loin ».
   // Depuis la cité, la région n'est lue que si elle l'est déjà : ce relevé ne la fait jamais générer.
   if(staked()&&g.frontier.worldReady?.()){const w=world();if(M.isOpen(w))advance(w,origin(),state.sighted);settle(true);}
   const f=g.frontier.active()?g.frontier.position():null,o=f&&f.z===0?f:null;if(!o)return;
   // Véhicule arrêté par la chicane : la raison est dite, une fois par approche.
   const stop=o.car?.driving?chicane(o.x,o.y):null;
   if(stop&&halted!==stop.id)g.notify?.(stop.place.name+' : la chicane barre l’accès aux véhicules. Continuez à pied.','danger');
   halted=stop?.id||(o.car?.driving?null:halted);
   for(const e of sites()){
    if(state.sighted.includes(e.id)||Math.hypot(e.x-o.x,e.y-o.y)>R.spot)continue;
    insert(state.sighted,e.id);
    g.notify?.('Lieu singulier repéré : '+e.place.name+' ('+e.name+'). '+e.place.trace+(staked()?' '+dangerOf(e):''));
    g.save?.(false);
   }
  }
  const can=()=>g.expansions.canAct?.()!==false;
  function decideQuote(id,option){
   if(!active())return{ok:false,reason:'Cette campagne n’a pas de lieux singuliers.'};
   const e=entry(id),choice=e&&e.place.options.find(o=>o.id===option);
   if(!e||!choice)return{ok:false,reason:'Lieu ou décision inconnus.'};
   if(state.decided[id])return{ok:false,reason:'La décision de ce lieu est déjà prise.'};
   if(g.frontier.position().car?.driving)return{ok:false,reason:'Descendez du véhicule.'};
   if(!onSite(e))return{ok:false,reason:'La décision se prend sur place, à pied.'};
   if(staked()&&pressed(g.frontier.position()))return{ok:false,reason:'Un infecté est en vue, tout près : dégagez les lieux d’abord.'};
   const carry=choice.effect.carry;
   if(carry){const room=g.player.carryCapacity-C.bagTotal(g.player.carry);if(room+1e-9<carry.amount)return{ok:false,reason:'Sac trop plein : il faut '+carry.amount+' places libres.'};}
   return{ok:true,morale:choice.effect.morale,carry:carry?{...carry}:null};
  }
  // Une décision : le moral de la cité bouge, le lot éventuel passe dans le sac, et rien ne se rejoue.
  function decide(id,option){
   const q=decideQuote(id,option);if(!q.ok)return q;
   const e=entry(id),choice=e.place.options.find(o=>o.id===option);
   insert(state.sighted,id);state.decided[id]=option;
   if(Number.isFinite(g.morale))g.morale=Math.max(0,Math.min(100,g.morale+q.morale));
   if(q.carry){g.player.carry[q.carry.resource]+=q.carry.amount;if(g.stats&&Number.isFinite(g.stats.gathered))g.stats.gathered+=q.carry.amount;}
   g.notify?.(e.place.name+' : '+choice.result+' ('+price(choice)+')',q.morale>0?'good':undefined);
   settle(false);
   // Le bruit du geste part du lieu : contacts proches et hordes l'entendent, par les règles d'écoute existantes.
   const noise=staked()&&THREATS[e.place.id]?.noise;
   if(noise){const f=g.frontier.position(),p={x:f.x,y:f.y,z:0};g.frontier.signalAt?.(p,noise);g.worldEvolution?.hear?.(p,noise);}
   g.save?.(false);return{ok:true,morale:q.morale,carry:q.carry};
  }
  function card(e,v){
   if(!v.sighted)return'Vu de loin · '+v.bearing+' '+metres(v.distance)+' · nom et trace inconnus tant que le lieu n’est pas repéré, en sortie, à '+metres(R.spot)+'.';
   const choice=v.decided&&e.place.options.find(o=>o.id===v.decided);
   return v.name+' · '+v.bearing+' '+metres(v.distance)+' · lié à : '+LINKS[e.place.link]+'. '+e.place.trace+(v.danger?' '+v.danger:'')+(choice?' Décision prise : '+choice.label.toLowerCase()+'. '+choice.result:' Une décision reste à prendre sur place.');
  }
  function overview(){
   if(!state.active)return{summary:'Cette campagne a commencé avant cette règle : sa région n’a aucun lieu singulier. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[{label:'Lieux singuliers',value:'Sans objet.'}]};
   const ready=g.frontier?.worldReady?.()===true,all=ready?list():[];
   const rows=[{label:'Lieux singuliers',value:ready?all.filter(v=>v.sighted).length+' repérés sur '+total()+' dans la région · '+all.filter(v=>v.decided).length+' décisions prises.':'La région n’est pas encore relevée.'}];
   for(const v of all.filter(v=>v.sighted||v.far))rows.push({label:v.title||'Lieu singulier',value:card(entry(v.id),v)});
   return{summary:'La région compte '+(ready&&total()>R.max?total():R.min+' à '+R.max)+' lieux singuliers, loin de D-17 et loin les uns des autres. Chacun garde une trace, une rencontre et une décision à prendre sur place, une seule fois : chaque issue a son prix, annoncé avant de choisir.'+(staked()?' Chacun a aussi son danger, que sa trace annonce, et certains engagent une faction.':''),rows};
  }
  function actions(){
   if(!state.active||g.frontier?.worldReady?.()!==true)return[];
   const ok=can(),out=[];
   for(const v of list()){
    if(v.decided||!v.sighted)continue;
    const e=entry(v.id),here=onSite(e);
    if(!here&&!v.far)continue;
    for(const choice of e.place.options){
     const q=decideQuote(v.id,choice.id);
     out.push({id:'decide-'+v.id+'-'+choice.id,label:e.place.name+' — '+choice.label,description:(here?e.place.encounter+' '+e.place.question+' ':'')+'Prix : '+price(choice)+(t=>t?' · '+t:'')(regardText(e,choice.id))+'.'+(here&&v.danger?' '+v.danger:''),
      disabled:!ok||!q.ok,reason:q.reason||'Une seule décision par lieu ; elle ne se reprend pas.',run:()=>decide(v.id,choice.id)});
    }
   }
   return out;
  }
  // --- Présentation : lit `list()`, ne modifie rien. ---
  const shown=()=>list().filter(v=>v.sighted||v.far);
  const label=v=>(v.title||'Lieu singulier')+' · '+metres(v.distance);
  function drawRegion(){
   if(!active()||!g.frontier.active()||g.state!=='playing'||!g.ctx)return;
   const marks=shown().filter(v=>v.distance<=R.sight&&!v.decided);if(!marks.length)return;
   const f=g.frontier.position(),s=g.frontier.scale(),c=g.ctx,W=g.width,H=g.height,rx=W*.3,ry=H*.16;
   c.save();c.setTransform(g.dpr||1,0,0,g.dpr||1,0,0);
   for(const v of marks){
    const dx=v.x-f.x,dy=v.y-f.y;let x=W/2+dx*s,y=H/2+dy*s;
    if(!(Math.abs(dx*s)<rx*.9&&Math.abs(dy*s)<ry*.9)){const k=1/Math.max(1e-9,Math.hypot(dx/rx,dy/ry));x=W/2+dx*k;y=H/2+dy*k;}
    mark(c,x,y,8,COLOR,v.sighted);tag(c,label(v),x,y+15,COLOR,W);
   }
   c.restore();
  }
  function drawAtlas(c,cam){
   if(!active()||!c||!cam?.screen)return;
   c.save();
   for(const v of shown()){
    const q=cam.screen(v.x,v.y);if(q.x<-30||q.y<-30||q.x>cam.width+30||q.y>cam.height+30)continue;
    const color=v.decided?DONE:COLOR;
    mark(c,q.x,q.y,v.decided?5:7,color,v.sighted);
    if(cam.scale>.05&&!v.decided)tag(c,label(v),q.x,q.y+14,color,cam.width);
   }
   c.restore();
  }
  // Minicarte de sortie : les mêmes lieux que l'atlas, à portée de vue.
  const drawMinimap=()=>{if(active()&&g.state==='playing')M.plot(g,shown().filter(v=>v.distance<=R.sight).map(v=>({x:v.x,y:v.y,color:v.decided?DONE:COLOR,shape:'lozenge'})));};
  const safe=fn=>{try{fn();}catch(error){/* un affichage facultatif ne bloque jamais le jeu */}};
  const update=g.update;
  if(typeof update==='function')g.update=function(dt,...rest){
   const result=update.call(this,dt,...rest),now=Number(g.elapsed)||0;
   if(now<clock||now-clock>=CHECK_SECONDS){clock=now;tick();}
   return result;
  };
  if(doc){
   const render=g.render;
   if(typeof render==='function')g.render=function(...args){const result=render.apply(this,args);safe(drawRegion);return result;};
   const mini=g.renderMinimap;
   if(typeof mini==='function')g.renderMinimap=function(...args){const result=mini.apply(this,args);safe(drawMinimap);return result;};
   const A=root.DeadwallAtlasRender;
   if(A&&typeof A.render==='function'&&!A.__singular219&&!Object.isFrozen(A)){
    const base=A.render;A.__singular219=true;
    A.render=function(c,game,v,cam,...rest){const result=base.call(this,c,game,v,cam,...rest);if(game?.singular219)safe(()=>game.singular219.drawAtlas(c,cam));return result;};
   }
  }
  const api=Object.freeze({active:()=>state.active,list,decisions,decideQuote,decide,tick,overview,actions,guests:guestsOf,driveFactor,barriers,depthEntries,drawRegion,drawAtlas,drawMinimap,snapshot:()=>validate(state)});g.singular219=api;
  g.expansions.register({id:'singular219',title:'Lieux singuliers',overview,actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,countFor,select,slots,known,advance,entryAt,guests,price,mark,drawBarrier,COLOR,DONE,install});root.DeadwallSingular219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL,root.document);
})(globalThis);
