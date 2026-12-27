// Coopération hôte/invités, côté hôte (specs/cooperation, tranches C3, C4 et C5 ; décisions D1–D7 du 23 novembre 2026).
// L'hôte reste la seule simulation. Ce module ouvre une session sur le relais 217, reçoit les intentions des invités
// assis (src/coop-session217.js), les applique au début de chaque pas de `g.update`, fait vivre un avatar de
// responsable de district par invité dans la cité de l'hôte et renvoie à chacun une image bornée autour de lui.
// - D4 : l'avatar n'est pas sauvegardé ; il apparaît au dépôt ; son chargeur, pris dans le stock de l'hôte, est
//   rendu au dépôt à son départ, à sa mort, et compté dans le stock de chaque sauvegarde (aucune clé ajoutée).
// - D5-A : un invité se déplace, vise, tire, signale et désigne le district qu'il tient ; rien d'autre.
// - D3-A : tant qu'un invité est assis, ni la pause ni un dossier ne gèlent `update` ; onglet caché : pas réduits
//   par minuterie, puis fermeture annoncée de la session. Hors session, rien ne change : la pause solo est intacte.
// - C7 (D1-B) : un siège `sortie` (un seul à la fois) explore la région dans une seconde bulle (src/coop-sortie218.js),
//   avancée ici après le pas de l'hôte, siège par siège ; son sac est versé au dépôt au retour et compté à chaque sauvegarde.
// - C8 : un invité perdu garde son siège et son rôle `graceSeconds` (jeton de reprise) ; l'hôte qui perd le relais réessaie.
// - Suite 219 : géants, gisements, cadavres, amas, véhicules et relief dans l'image ; révision vérifiée à l'entrée ; un invité
//   dont le pas ou l'image échoue est retiré, l'hôte continue ; le chef de sortie se voit sur les cartes de l'hôte.
// Sans session ouverte, chaque enveloppe appelle l'original et rend son résultat tel quel (solo identique au bit près).
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DeadwallCoopHost217=api;
 if(root.document){
  const mount=()=>root.setTimeout(()=>{try{if(root.DEADWALL)api.install(root.DEADWALL,root.document);}catch(error){/* la coopération est facultative : elle ne bloque jamais le jeu */}},0);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
})(globalThis,function(root){
 'use strict';
 const lib=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=lib('DeadwallCore','./core.js'),S=lib('DeadwallCoopSession217','./coop-session217.js');
 const R=C.CoopPlay217Rules,P=S.PROTOCOL,TILE=C.TILE,ALPHABET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 const RS=C.CoopResume217Rules,KS=C.CoopSortie217Rules,SU=C.CoopSuite219Rules,Sortie=()=>lib('DeadwallCoopSortie218','./coop-sortie218.js');
 const finite=Number.isFinite,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),round=v=>Math.round(v);
 const bytes=text=>typeof root.TextEncoder==='function'?new root.TextEncoder().encode(text).length:text.length*3;
 const REASONS=Object.freeze({taken:'Ce code est déjà ouvert sur le relais.',invalid:'Le relais a refusé la demande.',absent:'Hôte absent.'});
 // Code de salle : tirage hors simulation (crypto du navigateur), jamais `Math.random` ni le flux du jeu.
 function makeCode(length=8){
  const out=new Uint8Array(length),crypto=root.crypto;
  if(crypto?.getRandomValues)crypto.getRandomValues(out);else for(let i=0;i<length;i++)out[i]=(Date.now()>>>(i*3))+i*37;
  return Array.from(out,v=>ALPHABET[v%ALPHABET.length]).join('');
 }

 function install(g,doc){
  if(!g||g.coopHost217||!C||!S||typeof g.update!=='function')return false;
  const A=R.avatar,F=R.frame;
  let session=null,link=null,code='',status='idle',notice='',tick=0,frameClock=0,hiddenSince=null,lastWall=0,timer=null,relayUrl='',retry=null,Socket=null;
  const peers=new Map(),avatars=new Map(),pings=[],sorties=new Map(),tokens=new Map(),held=new Map(),sent=new Map();
  const playing=()=>g.state==='playing'&&!g.gameOver;
  // Prédicat unique du temps continu (C5) : une session ouverte et au moins un invité assis (cité ou région).
  const live=()=>Boolean(session)&&(avatars.size+sorties.size)>0&&playing();
  const tell=(text,tone='normal')=>{try{g.notify?.(text,tone);}catch(error){/* note facultative */}};
  const core=()=>{try{return g.core?.()||null;}catch(error){return null;}};
  const send=message=>{try{link?.send(message);}catch(error){/* le relais retire seul un socket cassé */}};
  const sendTo=(peer,message)=>send({type:'send',protocol:P,peer,message});
  const wall=()=>root.performance?.now?.()??Date.now();

  // ---- Avatar de responsable de district (C4) : acteur de session, jamais dans `g.units` hors du pas des infectés.
  function depot(av){
   const c=core();if(!c)return{x:g.player?.x||0,y:g.player?.y||0};
   const preferred={x:c.x+80+av.seat*26,y:c.y+30};
   try{return g.coreArrivalPosition?.(av,preferred)||preferred;}catch(error){return{x:c.x,y:c.y};}
  }
  // Le chargeur est pris dans le stock de l'hôte : au plus ce qui manque, au plus ce qui reste.
  function draw(av){const take=Math.max(0,Math.min(A.magazine-av.carry.ammo,Math.floor(Number(g.resources?.ammo)||0)));if(take>0){g.resources.ammo-=take;av.carry.ammo+=take;}return take;}
  // Rendre le sac au dépôt : mêmes bornes que le dépôt du Commandant (capacité de stockage), rien n'est dupliqué.
  function pour(av){
   let moved=0;
   for(const key of C.RESOURCE_KEYS){const have=Number(av.carry[key])||0;if(!(have>0))continue;const room=Math.max(0,(Number(g.storage)||0)-(Number(g.resources[key])||0)),put=Math.min(room,have);g.resources[key]+=put;moved+=put;av.carry[key]=0;}
   return moved;
  }
  // C7 : sac d'un chef de sortie versé au dépôt ; ce qui est posé quitte le sac, un dépôt plein laisse le reste au sac.
  function pourBag(bag){
   let moved=0;
   for(const key of C.RESOURCE_KEYS){const have=Number(bag[key])||0;if(!(have>0))continue;const room=Math.max(0,(Number(g.storage)||0)-(Number(g.resources[key])||0)),put=Math.min(room,have);g.resources[key]+=put;bag[key]=have-put;moved+=put;}
   return moved;
  }
  function spawn(av){const at=depot(av);Object.assign(av,{x:at.x,y:at.y,dead:false,health:av.maxHealth,respawn:0,invulnerable:A.invulnerable,reload:0,fireCooldown:0});draw(av);}
  function avatar(seat,name,role){
   const av={id:-seat,seat,name,role,kind:'guest217',guest217:true,x:0,y:0,radius:A.radius,health:A.health,maxHealth:A.health,dead:false,facing:0,
    move:{x:0,y:0},fire:false,fireCooldown:0,reload:0,respawn:0,invulnerable:0,district:null,regionAbsent:false,supportActive:false,state:'guard',carry:C.makeBag(),kills:0};
   spawn(av);return av;
  }
  function remove(seat,why){
   const b=sorties.get(seat);if(b){sorties.delete(seat);b.dispose();if(why)tell(b.name+' '+why);return;}
   const av=avatars.get(seat);if(!av)return;
   avatars.delete(seat);av.dead=true;pour(av);
   for(const z of g.zombies||[])if(z.prey===av)z.prey=null;
   if(why)tell(av.name+' '+why);
  }
  // Suite 219 : une panne propre à un invité (bulle, avatar, image) retire cet invité, jamais la partie de l'hôte.
  function eject(seat,error){
   root.console?.warn?.('Coopération : siège '+seat+' retiré.',error);
   try{remove(seat,'a été retiré : sa vue ne répondait plus.');}catch(problem){avatars.delete(seat);sorties.delete(seat);}
   held.delete(seat);tokens.delete(seat);session?.leave(seat);
   for(const [peer,s] of [...peers])if(s===seat){peers.delete(peer);sendTo(peer,{type:'closed',protocol:P,tick});send({type:'drop',protocol:P,peer});}
  }
  const guarded=(seat,fn)=>{try{fn();}catch(error){eject(seat,error);}};
  function hurt(av,amount){
   if(av.dead||av.invulnerable>0||!(amount>0))return;
   av.health=Math.max(0,av.health-amount);
   if(av.health<=0){av.dead=true;av.respawn=A.respawnSeconds;av.fire=false;pour(av);tell(av.name+' est à terre : retour au dépôt dans '+A.respawnSeconds+' s.','danger');}
  }
  function stepAvatar(av,dt){
   av.invulnerable=Math.max(0,av.invulnerable-dt);av.fireCooldown=Math.max(0,av.fireCooldown-dt);
   if(av.dead){av.respawn=Math.max(0,av.respawn-dt);if(av.respawn<=0)spawn(av);return;}
   if(av.reload>0){av.reload-=dt;if(av.reload<=0){av.reload=0;draw(av);}}
   const speed=A.speed,mx=av.move.x,my=av.move.y;
   if(mx||my)g.moveFriendly(av,mx*speed*dt,my*speed*dt);
   if(!av.fire||av.reload>0||av.fireCooldown>0)return;
   if(av.carry.ammo<1){if((Number(g.resources.ammo)||0)>=1)av.reload=A.reload;return;}
   av.carry.ammo-=1;av.fireCooldown=1/A.fireRate;
   const angle=av.facing+g.random.range(-A.spread,A.spread);
   g.fireFriendly(av.x,av.y,angle,A.damage,A.range,'#cfe3b0');
   if(av.carry.ammo<1&&(Number(g.resources.ammo)||0)>=1)av.reload=A.reload;
  }
  function districtName(id){
   if(id===null)return null;const rank=Number(String(id).split(':')[1]);
   try{return (g.districts?.list?.()||[]).find(d=>d.rank===rank)?.name||null;}catch(error){return null;}
  }
  // Intentions rendues par `step()` dans l'ordre (siège, numéro) : appliquées avant tout le reste du pas.
  function apply(intents){
   for(const it of intents)guarded(it.seat,()=>{
    const b=sorties.get(it.seat);if(b){b.intent(it.kind,it.data);return;}
    const av=avatars.get(it.seat);if(!av)return;
    if(it.kind==='move')av.move={x:it.data.x,y:it.data.y};
    else if(it.kind==='aim')av.facing=Math.atan2(Math.sin(it.data.a),Math.cos(it.data.a));
    else if(it.kind==='fire')av.fire=it.data.on;
    else if(it.kind==='ping'){
     const size=g.local?.size||C.LOCAL_MAP217?.size||4096,last=pings.filter(p=>p.seat===av.seat).at(-1);
     if(last&&g.elapsed-last.at<F.pingGap)return;
     pings.push({seat:av.seat,x:clamp(it.data.x,0,size),y:clamp(it.data.y,0,size),at:g.elapsed});while(pings.length>F.maxPings)pings.shift();
     tell('Signal de '+av.name+'.');
    }else if(it.kind==='hold'){
     const name=districtName(it.data.district),before=av.district;av.district=name?it.data.district:null;
     if(av.district!==before)tell(name?av.name+' tient : '+name.toLowerCase()+'.':av.name+' ne tient plus de district.');
    }
   });
  }

  // ---- Image bornée (D7) : sélection par `shareView`, puis forme compacte ; ni référence ni écriture.
  // Suite 219 : ce que les peintres de l'invité lisent en plus. Lecture seule ; positions arrondies ; chaque liste est plafonnée.
  // Les plus proches d'abord : un plafond atteint retire le plus lointain.
  // La relève arrête le pas : sans Commandant vivant, la cité attend un choix de l'hôte. L'invité doit savoir pourquoi elle se fige.
  const waits=()=>{try{return g.succession133?.pending?.()?{wait:'releve'}:{};}catch(error){return{};}};
  const Q=SU.frame,pct=(v,max)=>max>0?round(clamp(v/max,0,1)*100):100;
  const nearest=(list,av,max)=>{const out=[];for(const q of list||[]){const d=Math.hypot(q.x-av.x,q.y-av.y);if(d<=F.radius)out.push([d,q]);}return out.sort((a,b)=>a[0]-b[0]).slice(0,max).map(o=>o[1]);};
  const attempt=(fn,fallback)=>{try{return fn()??fallback;}catch(error){return fallback;}};
  const STAGES=C.SiegeView219Rules.stages;
  function extras(av,shownB,code,shownZ=[],shownU=[]){
   const V=g.vertical175,gk=[],giants=attempt(()=>nearest((V?.presentation?.().giants||[]).filter(e=>e.health>0),av,Q.maxGiants).map(e=>[e.id,code(gk,e.kind),round(e.x),round(e.y),pct(e.health,C.VerticalCitadel175.siege.kinds[e.kind]?.health),round((e.yaw||0)*100),e.windup>0?1:0]),[]);
   const piles=attempt(()=>(V?.pressure?.()||[]).filter(p=>shownB.has(p.site)&&p.height>=.3).slice(0,Q.maxPiles).map(p=>[p.site,p.side,+p.height.toFixed(2)]),[]);
   // Talus : le seuil de franchissement relevé du mur, pour que l'amas de l'invité change d'état au même moment.
   const banks=attempt(()=>{const out=[];for(const id of shownB){const b=g.world.buildings.get(id),bonus=b?.corpseLoad>0?Number(g.earthworks217?.rampBonus?.(b))||0:0;if(bonus>0&&out.length<Q.maxBanks)out.push([id,bonus]);}return out;},[]);
   // Siège vu (src/siege-view219.js) : amas en feu, part vivante des amas, brèches ouvertes ; le reste se lit dans les murs et les corps.
   const SF=C.SiegeView219Rules.frame,wallsBy=fn=>[...shownB].map(id=>fn(g.world.buildings.get(id))).filter(Boolean);
   const fires=attempt(()=>nearest(g.corpseChain217?.fires?.(),av,SF.maxFires).filter(f=>shownB.has(f.id)).map(f=>[f.id,round(f.load)]),[]);
   // Murs frappés (dixièmes de seconde restants) et bâtiments en feu (chaleur, âge) parmi les ouvrages déjà dans l'image (K33).
   const hits=attempt(()=>nearest([...shownB].map(id=>g.world.buildings.get(id)).filter(b=>b?.def?.wall&&b.underAttack>0),av,SF.maxHits).map(b=>[b.id,Math.max(1,round(b.underAttack*10))]),[]);
   const blazes=attempt(()=>nearest(g.siege.snapshot().fires.filter(f=>shownB.has(f.id)).map(f=>({f,x:g.world.buildings.get(f.id).x,y:g.world.buildings.get(f.id).y})),av,SF.maxBlazes).map(({f})=>[f.id,Math.ceil(f.heat),Math.min(999,round(f.age||0))]),[]);
   const ramps=attempt(()=>wallsBy(b=>{const n=b?.def?.wall?Number(g.hordeMass219?.ramp?.(b))||0:0;return n>0?[b.id,Math.round(n*10)/10]:null;}).slice(0,SF.maxRamps),[]);
   const breaches=attempt(()=>nearest((g.fallbackOrder?.breachList?.()||[]).map(o=>({o,x:(o.cells.x+o.cells.width/2)*TILE,y:(o.cells.y+o.cells.height/2)*TILE})),av,SF.maxBreaches).map(({o})=>[o.id,['north','east','south','west'].indexOf(o.side),o.cells.x,o.cells.y,o.cells.width,o.cells.height]),[]);
   // Entrants réels de chaque ouverture, tels que l'hôte les compte (K29) : l'invité ne les redevine pas de la présence.
   const flows=attempt(()=>{const ids=new Set(breaches.map(r=>r[0]));return g.siegeView219.breaches().filter(o=>o.count>0&&ids.has(o.id)).map(o=>[o.id,o.count]);},[]);
   // Grimpeurs des murs de citadelle, parmi les infectés déjà dans l'image : hauteur (dm), étape et ouvrage porteur.
   const climbers=[];attempt(()=>{for(const e of shownZ){if(climbers.length>=SF.maxClimbers)break;const p=V.enemyPose(e);if(p?.z>0)climbers.push([e.id,round(p.z*10),STAGES.indexOf(p.stage),p.site]);}});
   const cars=[];
   attempt(()=>{const v=g.expeditions?.car?.();if(!v||v.regionAway||Math.hypot(v.x-av.x,v.y-av.y)>F.radius)return;const p=root.DeadwallExpeditionArt?.localVehicle?.(g,v);if(p)cars.push([round(v.x),round(v.y),+p.angle.toFixed(2),p.type,p.profile.w,p.profile.h,+p.scale.toFixed(3),v.driving?1:0,round(v.health),p.profile.health]);});
   const trucks=attempt(()=>nearest(g.territories?.truckEntities?.(),av,Q.maxTrucks).map(t=>[round(t.x),round(t.y),+(t.angle||0).toFixed(2),t.phase==='outbound'?1:0,round(t.health)]),[]);
   // Plan des abords (routes, hameaux, stations) d'une carte plate : sa seule révision ; l'invité le refait depuis la graine.
   const X=g.exploration125,plan=!g.world.terrain217&&X?.generation===4&&X.plan?.seed===Number(g.world.seed)?X.plan.layoutRevision:0;
   // Gens de la cité postés en hauteur, parmi ceux de l'image : hauteur (dm), rang de dessin, 1 au rempart colossal, ouvrage porteur.
   const posts=attempt(()=>{const P=V.population,out=[];for(const q of shownU){if(out.length>=Q.maxPosts)break;const p=P.pose(q);if(p?.z>0)out.push([q.id,round(p.z*10),round(p.depth??g.world.buildings.get(p.site)?.bottom??q.y),p.px?1:0,p.site??-1]);}return out;},[]);
   const within=v=>Math.hypot(av.x-clamp(av.x,v.left,v.right),av.y-clamp(av.y,v.top,v.bottom))<=F.radius,worn=v=>round((g.greatWorks219?.wear?.(v.id)||0)*100);
   // Autres grands ouvrages, debout ou en chantier : ouvrage, emprise (cases), tranches, chantier, brèche, usure (centièmes).
   const wk=[],works=attempt(()=>[g.greatWorks217,g.greatWorks219].flatMap(W=>W?.silhouettes?.()||[]).filter(v=>v.id!=='colossalRampart'&&within(v)).slice(0,Q.maxWorks)
    .map(v=>[code(wk,v.id),...[v.left,v.top,v.right-v.left,v.bottom-v.top].map(n=>Math.round(n/TILE)),v.steps,v.building?round(v.share*100):-1,v.scarred?1:0,worn(v)]),[]);
   // Fosse et bûcher d'abord, puis fosses refermées : genre, coin (cases), chantier ou feu, part faite ou remplie (millièmes), usure, corps, plaque.
   const PLACES=['closed','pit','pyre'],places=attempt(()=>(g.corpseChain217?.views?.()||[]).filter(within).sort((a,b)=>PLACES.indexOf(b.kind)-PLACES.indexOf(a.kind)).slice(0,Q.maxPlaces)
    .map(v=>[PLACES.indexOf(v.kind),Math.round(v.left/TILE),Math.round(v.top/TILE),v.digging||v.lit?1:0,round((v.digging?v.progress:v.fill||0)*1000),round((v.wear||0)*100),Math.ceil(v.bodies||0),String(v.text||'').slice(0,24)]),[]);
   // Rempart colossal : emprise (cases), tranches, chantier (centièmes, -1 sans chantier), brèche ; escalier de la garnison et projecteurs.
   const pan=attempt(()=>{const W=g.greatWorks219,v=W?.silhouettes?.().find(o=>o.id==='colossalRampart');if(!v)return{};
    if(!within(v))return{};
    const beams=W.beams();
    return{pan:[v.left,v.top,v.right,v.bottom].map(n=>Math.round(n/TILE)).concat(v.steps,v.building?round(v.share*100):-1,v.scarred?1:0,worn(v)),
     stair:W.stair().slice(0,Q.maxStair).map(p=>[round(p.x),round(p.y),round(p.z*10)]),lamps:W.lampPosts().slice(0,Q.maxLamps).map((p,k)=>[round(p.x),round(p.y),p.lit&&beams[k]?1:0,round((beams[k]?.angle||0)*100)])};},{});
   // Abominations parmi les infectés de l'image : identité et rang (Meneuse, Comble-fossé, Traîne-épave). Clé absente sans elles.
   const marks=attempt(()=>{const out=[],here=id=>shownZ.some(e=>e.id===id),l=attempt(()=>g.abominations217?.leader?.(),null),m=attempt(()=>g.abominationsSiege217?.mark?.(),null);if(l&&here(l.id))out.push([l.id,0]);
    const z=m&&m.x!==null&&shownZ.find(e=>e.x===m.x&&e.y===m.y);if(z)out.push([z.id,m.kind==='fill'?1:2]);return out;},[]);
   const c=core(),relief=g.world.terrain217?.digest;
   return{gk,giants,piles,banks,hits,blazes,fires,ramps,breaches,flows,climbers,posts,...pan,wk,works,places,cars,trucks,...(marks.length?{marks}:{}),...(c?{c:[round(c.x),round(c.y)]}:{}),...(relief?{relief}:{}),...(plan?{plan}:{}),...attempt(()=>g.looks219?.frame()||{},{})};
  }
  // Décor lent (gisements, cadavres, pièces de quartier) : une image sur `staticEvery` ; l'invité garde le précédent.
  function decor(av,code){
   const nk=[],sk=[],n=nearest(g.world.nodes.filter(q=>!q.depleted&&q.amount>0),av,Q.maxNodes).map(q=>{const body=q.metric202===1&&q.body202;
    return[q.id,code(nk,q.type),round(q.x),round(q.y),pct(q.amount,q.maxAmount),round(q.radius),q.variant|0,round(q.renderSize||0),q.sceneryKind?code(sk,q.sceneryKind):-1,body?round(body.w*10)/10:0,body?round(body.h*10)/10:0];});
   av.nodes219=n.map(r=>r[0]);
   const ck=[],corpses=nearest((g.corpses||[]).filter(q=>!(q.altitude>0)),av,Q.maxCorpses).map(q=>[round(q.x),round(q.y),code(ck,q.kind),+(q.rotation||0).toFixed(2),+(q.scale||1).toFixed(2),round(q.age||0)]);
   const pk=[],quarters=attempt(()=>{let left=Q.maxPieces;const out=[];for(const q of g.quarterDecor218?.plan?.()?.quarters||[]){const list=nearest(q.pieces.map(p=>({p,x:(p.x+p.w/2)*TILE,y:(p.y+p.h/2)*TILE})),av,left).map(({p})=>[code(pk,p.kind),p.x,p.y,p.w,p.h,p.height]);left-=list.length;if(list.length)out.push([q.x,q.y,q.name,list]);}return out;},[]);
   return{fixed:1,nk,sk,n,ck,corpses,pk,quarters};
  }
  const MODELS=Object.keys(C.WorldEvolution.RULES.vehicles);
  // Second décor lent (K45), à l'autre moitié du cycle : ce que les peintres de la cité montrent des terrassements, de l'eau et du garage.
  function land(av,shownB,code){
   const L=SU.land,cell=q=>({q,x:(q.x+.5)*TILE,y:(q.y+.5)*TILE}),centre=q=>({q,x:(q.left+q.right)/2,y:(q.top+q.bottom)/2}),E=root.DeadwallEarthworks217,E1=g.earthworks217;
   const out={land:1};
   attempt(()=>{const d=nearest(E1.list().map(cell),av,L.maxDitches).map(o=>E.pack(o.q)),b=nearest(E1.banks().map(cell),av,L.maxBanks).map(o=>E.packBank(o.q));if(d.length)out.ditches=d;if(b.length)out.mounds=b;});
   attempt(()=>{
    const W=g.cityWater219;if(!W?.waterFacts)return;const f=W.waterFacts(),stage=['up','dig','down'];
    out.water=[W.sky?.()?.frozen?1:0,round(f.level*100)];
    out.wells=nearest(f.wells.map(centre),av,L.maxWells).map(({q})=>[round(q.left/TILE),round(q.top/TILE),stage.indexOf(q.stage),round(q.level*100),Math.floor(q.progress*100),Math.ceil(q.wear*100)]);
    out.tanks=nearest(f.cisterns.filter(q=>shownB.has(q.b.id)).map(q=>({q,x:q.b.x,y:q.b.y})),av,L.maxTanks).map(({q})=>[q.b.id,round(q.level*100)]);
    let left=L.maxDry;out.leaks=nearest(f.leaks.map(centre),av,L.maxLeaks).map(({q})=>{const dry=q.dry.slice(0,left);left-=dry.length;return[[q.left,q.top,q.right,q.bottom,Math.ceil(q.seconds)].map(round),dry.map(b=>[round(b.x),round(b.y)])];});
    out.thirsty=nearest(f.dry.filter(b=>shownB.has(b.id)),av,L.maxThirsty).map(b=>b.id);
   });
   // Essence de chaque arbre et roche de chaque bloc, un signe par gisement du dernier décor envoyé, dans son ordre : même choix pur
   // que les peintres de l'hôte (src/art.js, src/plan-fps219.js). L'invité ne pourrait le refaire qu'en générant toute la région.
   attempt(()=>{
    const pose=g.frontier?.position?.(),P=root.DeadwallAtlasProjection,ids=av.nodes219;if(!(pose?.generation>=7)||!P||!ids?.length)return;
    const B=pose.ecologyVersion===1?g.frontier.world().biomes:root.DeadwallBiomes135,byId=new Map(g.world.nodes.map(q=>[q.id,q])),tk=[];
    const kinds=ids.map(id=>{const q=byId.get(id);if(!q||q.sceneryKind||q.type!=='wood'&&q.type!=='stone')return'-';const p=P.toRegion(q.x,q.y,g);
     return code(tk,(q.type==='stone'?B.pickRock:B.pickTree).call(B,g.world.seed,p.x,p.y,'local:'+q.id,{generation:pose.generation}).species).toString(36);}).join('');
    if(tk.length){out.fk=tk;out.flora=kinds;}
   });
   // Un véhicule par ligne : garage, places prises, état (centièmes), 1 pendant la remise en état, modèle.
   attempt(()=>{const G=g.garage219,rows=nearest([...shownB].map(id=>g.world.buildings.get(id)).filter(b=>b?.type==='expeditionGarage'),av,L.maxBays).flatMap(b=>G.shares(b).map(o=>[b.id,o.size,round(clamp(o.good,0,1)*100),o.busy?1:0,MODELS.indexOf(o.model)])).slice(0,L.maxBays);if(rows.length)out.bays=rows;});
   return out;
  }
  // Vraie Terre : la cité relevée ne se refait pas depuis la graine. Elle part par morceaux dans le second décor, quelques tours
  // de suite, puis de loin en loin ; un morceau qui ne tient pas dans l'image attend la suivante. Ni nom, ni coordonnées.
  let town={key:null,text:''};
  function survey(av,view,room){
   const r=g.earth219?.active?.()?g.earth219.record():null,digest=g.world.terrain217?.digest;if(!r||!digest)return;
   if(town.key!==digest)town={key:digest,text:JSON.stringify(r.state.city)};
   const Q=SU.town,n=Math.ceil(town.text.length/Q.piece);if(!town.text||n>Q.pieces)return;
   if(av.town219?.key!==digest)av.town219={key:digest,at:0,turn:0};const s=av.town219;s.turn++;
   if(s.at>=n*Q.laps&&s.turn%Q.rest)return;
   const k=s.at%n,part=town.text.slice(k*Q.piece,(k+1)*Q.piece);if(room<bytes(part)*1.2+64)return;view.town=[k,n,part];s.at++;
  }
  // Rang d'une image dans le cycle du décor lent : premier décor, second décor, ou aucun.
  const slot=(n,at)=>n%SU.staticEvery===at,SECOND=1+(SU.staticEvery>>1);
  function viewFor(av,full=true,ground=full){
   const reach=F.radius+4*TILE,near=[],zombies=[];
   for(const b of g.world.buildings.values())if(!b.dead&&Math.hypot(b.x-av.x,b.y-av.y)<=reach)near.push({id:b.id,type:b.type,gx:b.gx,gy:b.gy,health:b.health});
   const realZ=new Map();for(const z of g.zombies)if(!z.dead){zombies.push({id:z.id,kind:z.kind,x:z.x,y:z.y,health:z.health});realZ.set(z.id,z);}
   const base=S.shareView({wave:g.wave,phase:g.phase,phaseTime:g.phaseTime,resources:g.resources,buildings:near,zombies},av,{radius:F.radius});
   const types=[],kinds=[],code=(list,v)=>{let i=list.indexOf(v);if(i<0){i=list.length;list.push(v);}return i;};
   const T=root.DeadwallTactics||null;
   // Sources de lumière telles que l'hôte les tient (courant, loi d'extinction, nuit noire, carburant) : une lampe absente est éteinte.
   const lit=attempt(()=>new Set(g.nightwatch.sources(false).filter(l=>!l.fire).map(l=>l.id)),null);
   const dark=(b,d)=>Boolean(b?.completed&&(d.light>0&&lit&&!lit.has(b.id)||d.powerUse&&(!b.powered||b.siegeOffline||b.territoryOffline||b.gridOffline||b.dayOffline)));
   let b=base.buildings.slice(0,F.maxBuildings).map(x=>{const real=g.world.buildings.get(x.id),d=real?.def||{};
    const flags=(d.wall?1:0)|(d.gate?2:0)|(T?.openGate?.(real)?4:0)|(real&&!real.completed?8:0)|(x.type==='core'?16:0)|(dark(real,d)?32:0);
    // C6.2 (v2) : rotation et révision de géométrie, lues par les peintres 2,5D et FPS de l'invité.
    return[x.id,code(types,x.type),x.gx,x.gy,real?.w||1,real?.h||1,real?.maxHealth>0?round(clamp(real.health/real.maxHealth,0,1)*100):100,flags,round(real?.corpseLoad||0),real?.rotation||0,real?.geometryVersion202||0];});
   let z=base.zombies.slice(0,F.maxZombies).map(x=>{const q=realZ.get(x.id);return[x.id,code(kinds,x.kind),round(x.x),round(x.y),round((q?.facing||0)*100),q?.maxHealth>0?round(clamp(q.health/q.maxHealth,0,1)*100):100];});
   // C6.2 : équipe de la cité (ouvriers, soldats) et étages de citadelle du rayon, pour les mêmes peintres.
   const V2=C.CoopViews217Rules?.frame,ukinds=[],u=[],shownU=[];
   for(const q of g.units||[]){if(!V2||u.length>=V2.maxUnits)break;if(q.dead||q.guest217||q.regionAbsent||Math.hypot(q.x-av.x,q.y-av.y)>F.radius)continue;shownU.push(q);u.push([q.id,code(ukinds,q.kind),round(q.x),round(q.y),round((q.facing||0)*100),q.maxHealth>0?round(clamp(q.health/q.maxHealth,0,1)*100):100]);}
   const decks=[],shownB=new Set(base.buildings.map(x=>x.id));
   if(V2)try{for(const box of g.vertical175?.geometry?.()||[]){if(decks.length>=V2.maxDecks)break;if(box.type==='structure'||!shownB.has(box.owner))continue;decks.push([box.owner,...[box.x,box.y,box.z,box.w,box.h,box.d].map(n=>Math.round(n*10)/10),box.type==='deck'?0:1]);}}catch(error){decks.length=0;}
   // Masses au-delà du rayon : comptes par carreau, sans position individuelle.
   const cells=new Map(),shown=new Set(z.map(x=>x[0]));
   for(const q of zombies){if(shown.has(q.id))continue;const key=Math.floor(q.x/F.massCell)+':'+Math.floor(q.y/F.massCell);const c=cells.get(key)||{n:0,x:0,y:0};c.n++;c.x+=q.x;c.y+=q.y;cells.set(key,c);}
   // Masses agrégées du siège (src/horde-mass219.js) : un compte de plus chacune.
   for(const m of g.hordeMass219?.masses()||[])cells.set('masse:'+m.front,{n:m.count,x:m.x*m.count,y:m.y*m.count});
   const masses=[...cells.values()].sort((a,b)=>b.n-a.n||a.x-b.x).slice(0,F.maxMasses).map(c=>[round(c.x/c.n),round(c.y/c.n),c.n]);
   const shots=[];for(const p of g.projectiles||[]){if(p.dead||shots.length>=F.maxShots)continue;if(Math.hypot(p.x-av.x,p.y-av.y)<=F.radius)shots.push([round(p.x),round(p.y),round(p.vx/10),round(p.vy/10)]);}
   const mates=[...avatars.values()].filter(o=>o!==av).map(o=>[o.seat,o.name,round(o.x),round(o.y),+o.facing.toFixed(2),o.dead?1:0]);
   const p=g.player;
   let districts=[];try{districts=(g.districts?.list?.()||[]).slice(0,S.RULES.view.maxDistricts).map(d=>['ring:'+d.rank,String(d.name).slice(0,32),d.closed?1:0,d.infected?1:0]);}catch(error){districts=[];}
   const view={v:V2?2:1,wave:base.wave,phase:base.phase,phaseTime:base.phaseTime,night:+(1-(g.daylight?.()??1)).toFixed(2),size:g.local?.size||0,radius:base.radius,
    ammo:Math.floor(Number(g.resources.ammo)||0),hidden:zombies.length-z.length+(g.hordeMass219?.massed()||0),types,kinds,b,z,masses,shots,mates,
    host:{x:round(p.x),y:round(p.y),a:+(p.facing||0).toFixed(2),away:p.regionAbsent?1:0,dead:p.dead?1:0,dossier:g.paused||g.activeOverlay?1:0,...waits()},
    self:{x:+av.x.toFixed(1),y:+av.y.toFixed(1),a:+av.facing.toFixed(2),hp:round(av.health),max:av.maxHealth,dead:av.dead?1:0,respawn:+av.respawn.toFixed(1),mag:av.carry.ammo,reload:+av.reload.toFixed(1),district:av.district,speed:A.speed},
    pings:pings.filter(q=>g.elapsed-q.at<F.pingSeconds).map(q=>[q.seat,round(q.x),round(q.y),+(g.elapsed-q.at).toFixed(1)]),districts};
   // Heure du jour (ciel et lumière de la vue FPS) et nuit noire : le voile de l'invité est celui de l'hôte.
   if(V2)Object.assign(view,{dc:+(Number(g.dayClock)||0).toFixed(3),...(g.nightwatch?.isBlackout?.()?{blackout:1}:{}),seed:Number(g.world.seed)>>>0,e:+(Number(g.elapsed)||0).toFixed(2),w:+(Number(g.weather)||0).toFixed(2),ukinds,u,decks});
   Object.assign(view,extras(av,new Set(b.map(x=>x[0])),code,z.map(x=>realZ.get(x[0])).filter(Boolean),shownU));if(full)Object.assign(view,decor(av,code));if(ground)Object.assign(view,land(av,new Set(b.map(x=>x[0])),code));
   // Budget du relais (octets) : le décor ajouté cède le premier (cadavres, gisements, quartiers), puis on retire d'abord les bâtiments, puis les corps les plus lointains.
   let text=JSON.stringify(view);
   for(const key of full?['corpses','n','quarters']:[])while(view[key].length&&bytes(text)>R.relay.hostChars-400){view[key]=view[key].slice(0,Math.floor(view[key].length/2));text=JSON.stringify(view);}
   if(full)av.nodes219=view.n.map(r=>r[0]);
   for(const key of ['ditches','mounds'])while(view[key]?.length&&bytes(text)>R.relay.hostChars-400){view[key]=view[key].slice(0,Math.floor(view[key].length/2));text=JSON.stringify(view);}
   while(bytes(text)>R.relay.hostChars-400&&(view.b.length>16||view.z.length>16||view.u?.length||view.decks?.length)){
    if(view.decks?.length)view.decks=view.decks.slice(0,Math.floor(view.decks.length*.5));else if(view.u?.length)view.u=view.u.slice(0,Math.floor(view.u.length*.5));
    else if(view.b.length>16)view.b=view.b.slice(0,Math.ceil(view.b.length*.7));else{const cut=view.z.length-Math.ceil(view.z.length*.7);view.z=view.z.slice(0,view.z.length-cut);view.hidden+=cut;}
    text=JSON.stringify(view);
   }
   if(ground)attempt(()=>survey(av,view,R.relay.hostChars-400-bytes(text)));
   return view;
  }
  // C7 : image régionale du chef de sortie (src/coop-sortie218.js), avec l'état de la cité en quelques nombres.
  function sortieView(b,ground=true){
   const p=g.player;
   return{...b.view(ground),wave:g.wave,phase:g.phase,phaseTime:Math.round((Number(g.phaseTime)||0)*10)/10,night:+(1-(g.daylight?.()??1)).toFixed(2),ammo:Math.floor(Number(g.resources.ammo)||0),
    host:{x:0,y:0,a:0,away:p.regionAbsent?1:0,dead:p.dead?1:0,dossier:g.paused||g.activeOverlay?1:0,...waits()},...attempt(()=>g.looks219?.frame()||{},{})};
  }
  function sendFrames(){
   for(const [peer,seat] of peers){const av=avatars.get(seat),b=sorties.get(seat);if(!av&&!b)continue;guarded(seat,()=>{const n=(sent.get(seat)||0)+1;sent.set(seat,n);const frame=session.frame(seat,b?sortieView(b,slot(n,1)):viewFor(av,slot(n,1),slot(n,SECOND)));if(frame)sendTo(peer,frame);});}
  }
  // C7 : un seul chef de sortie à la fois, et seulement si la région se lit par les accesseurs de la bulle.
  function seatSortie(seat,name){
   // Un siège de sortie gardé pendant la grâce compte : seul son titulaire le reprend. En génération 12, les lieux de canton
   // ne se fouillent pas encore par cette bulle : le rôle est refusé plutôt qu'admis sans butin possible.
   const reserved=[...held].filter(([s,h])=>s!==seat&&h.role==='sortie').length;
   let generation=0;try{generation=g.frontier?.position?.().generation||0;}catch(error){generation=0;}
   const L=Sortie();if(!L||!KS||generation>=12||sorties.size+reserved>=KS.maxSeats)return null;
   let b=null;try{b=L.createBubble(g,{seat,name,pour:pourBag,tell});}catch(error){b=null;}
   if(b)sorties.set(seat,b);return b;
  }
  // Asseoir un invité admis (ou revenu) : avatar de cité ou bulle régionale. Faux si le rôle ne peut pas être tenu.
  function seatUp(peer,seat,name,role){
   sent.delete(seat);
   if(role==='sortie'){if(!seatSortie(seat,name))return false;}
   else avatars.set(seat,avatar(seat,name,role));
   peers.set(peer,seat);return true;
  }
  // C8 : siège gardé après une coupure (jeton de reprise), sac versé au dépôt ; sans jeton, le siège est libéré.
  function holdSeat(seat){
   const av=avatars.get(seat),b=sorties.get(seat),who=av?.name||b?.name,role=av?.role||b?.role,token=tokens.get(seat);
   remove(seat);
   if(RS&&token&&who){held.set(seat,{token,name:who,role,until:wall()+RS.graceSeconds*1000});tell(who+' a perdu la liaison : siège '+seat+' gardé '+RS.graceSeconds+' s.','danger');}
   else{tokens.delete(seat);session?.leave(seat);if(who)tell(who+' a quitté la cité.');}
  }
  function expireHeld(){
   const now=wall();
   for(const [seat,h] of [...held]){if(now<h.until)continue;held.delete(seat);tokens.delete(seat);session?.leave(seat);tell(h.name+' n’est pas revenu : siège '+seat+' libéré.');}
  }

  // ---- Messages du relais.
  function receive(message){
   if(!message||typeof message!=='object'||message.protocol!==P||!session)return false;
   if(message.type==='hosting'&&message.code===code){const back=status==='reconnecting';status='open';retry=null;notice=back?'Relais retrouvé : cité rouverte, code '+code+'.':'Cité ouverte : code '+code+'.';if(back)tell(notice,'good');return true;}
   if(message.type==='refused'&&(status==='opening'||status==='reconnecting')){const why=REASONS[message.reason]||REASONS.invalid;stop(false);status='error';notice=why;return true;}
   if(message.type==='gone'&&peers.has(message.peer)){const seat=peers.get(message.peer);peers.delete(message.peer);holdSeat(seat);return true;}
   if(message.type!=='relay'||!Number.isSafeInteger(message.peer)||!message.message)return false;
   const m=message.message,peer=message.peer;
   if(m.type==='hello'){
    if(peers.has(peer))return false;
    if(!playing()){sendTo(peer,{type:'refused',protocol:P,reason:'closed'});send({type:'drop',protocol:P,peer});return false;}
    const refuse=reason=>{sendTo(peer,{type:'refused',protocol:P,reason});send({type:'drop',protocol:P,peer});return false;};
    // Suite 219 : un invité d'une autre version est refusé en clair ; la forme et le code sont jugés d'abord par la session.
    const hello=S.normalizeHello(m);if(hello&&hello.code===code&&hello.revision!==SU.revision)return refuse('version');
    // C8 : jeton de reprise connu (siège gardé, ou encore assis derrière un socket à moitié fermé) : même siège, même rôle.
    const back=typeof m.resume==='string'?[...tokens].find(([,t])=>t===m.resume)?.[0]:undefined;
    if(back!==undefined){
     const old=[...peers].find(([,seat])=>seat===back)?.[0];
     if(old!==undefined){peers.delete(old);send({type:'drop',protocol:P,peer:old});remove(back);}
     held.delete(back);
     const r=session.resume(back,m);
     if(!r.ok){tokens.delete(back);session.leave(back);sendTo(peer,r.reply);send({type:'drop',protocol:P,peer});return false;}
     if(!seatUp(peer,back,r.reply.name,r.reply.role)){tokens.delete(back);session.leave(back);return refuse('role');}
     // Onglet rouvert : l'invité n'a plus la cité relevée, elle repart à pleine cadence.
     const again=avatars.get(back);if(again)again.town219=null;
     sendTo(peer,{...r.reply,resume:tokens.get(back)});tell(r.reply.name+' est revenu : siège '+back+'.','good');frameClock=1;return true;
    }
    const r=session.admit(m);
    if(!r.ok){sendTo(peer,r.reply);send({type:'drop',protocol:P,peer});return false;}
    // D1-B (C7) : chef de sortie dans une seconde bulle régionale ; refusé (`role`) si un autre explore déjà ou si la région manque.
    if(!seatUp(peer,r.seat,r.reply.name,r.reply.role)){session.leave(r.seat);return refuse('role');}
    const token=RS?makeCode(RS.tokenChars):null;if(token)tokens.set(r.seat,token);
    sendTo(peer,token?{...r.reply,resume:token}:r.reply);
    tell(r.reply.name+(r.reply.role==='sortie'?' a rejoint la campagne : chef de sortie en région.':' a rejoint la cité : responsable de district.')+' Le temps ne s’arrête plus.','good');
    frameClock=1;return true;
   }
   if(m.type==='intent'&&peers.has(peer))return session.receive(peers.get(peer),m).ok;
   return false;
  }
  function open(options={}){
   if(session||!playing())return{ok:false,reason:playing()?'Une session est déjà ouverte.':'Ouvrez d’abord une partie.'};
   const wanted=typeof options.code==='string'&&options.code?options.code.toUpperCase():makeCode();
   try{session=S.createHost({code:wanted});}catch(error){return{ok:false,reason:error.message};}
   code=wanted;tick=0;frameClock=0;status='opening';notice='Ouverture de la cité…';pings.length=0;hiddenSince=null;lastWall=wall();retry=null;
   if(options.link){link=options.link;}
   else{
    const url=String(options.url||'');Socket=options.WebSocket||root.WebSocket;
    if(!/^wss?:\/\/[^\s]+$/.test(url)||typeof Socket!=='function'){session=null;status='error';notice='Adresse de relais invalide (ws:// ou wss://).';return{ok:false,reason:notice};}
    relayUrl=url;if(!connect()){session=null;status='error';notice='Relais injoignable.';return{ok:false,reason:notice};}
   }
   if(options.link)send({type:'host',protocol:P,code});
   if(!timer&&typeof root.setInterval==='function'){timer=root.setInterval(watch,R.clock.checkMs);timer?.unref?.();}
   return{ok:true,code};
  }
  // Socket du relais. C8 : une coupure ne ferme plus la cité tout de suite : les sièges sont gardés et l'hôte réessaie
  // pendant `hostRetrySeconds` (délais `retryMs`), puis ferme proprement si le relais ne revient pas.
  function connect(){
   let socket;try{socket=new Socket(relayUrl);}catch(error){return false;}
   const current=socket;
   link={socket,send:m=>{if(socket.readyState===1)socket.send(JSON.stringify(m));},close:()=>{try{socket.close();}catch(error){}}};
   socket.onopen=()=>{if(link&&link.socket===current&&session)link.send({type:'host',protocol:P,code});};
   socket.onmessage=event=>{if(!link||link.socket!==current)return;let m=null;try{m=JSON.parse(String(event.data));}catch(error){return;}try{receive(m);}catch(error){root.console?.warn?.('Coopération : message ignoré.',error);}};
   socket.onclose=()=>{if(session&&link&&link.socket===current)lost();};
   socket.onerror=()=>{};
   return true;
  }
  function lost(){
   link=null;
   if(!RS||status==='opening'&&!retry){stop(false,'Relais perdu : la cité n’est plus ouverte.');return;}
   if(!retry){retry={until:wall()+RS.hostRetrySeconds*1000,attempt:0,at:0};for(const [peer,seat] of [...peers]){peers.delete(peer);holdSeat(seat);}tell('Relais perdu : la cité attend son retour.','danger');}
   status='reconnecting';notice='Relais perdu : nouvelle tentative…';
   const delays=RS.retryMs,wait=delays[Math.min(retry.attempt,delays.length-1)];retry.attempt++;retry.at=wall()+wait;
  }
  function retryRelay(){
   if(!retry||!session)return;
   const now=wall();if(now>retry.until){stop(false,'Relais perdu : la cité n’est plus ouverte.');return;}
   if(link)return;
   if(now<retry.at)return;
   if(!connect())lost();
  }
  // Fermer : chaque invité reçoit `closed`, chaque avatar rend son sac au dépôt, puis le relais libère le code.
  function stop(announce=true,why=''){
   if(!session)return false;
   const notices=session.close();
   for(const n of notices){const peer=[...peers].find(([,seat])=>seat===n.seat)?.[0];if(peer!==undefined)sendTo(peer,n.message);}
   for(const seat of [...avatars.keys(),...sorties.keys()])remove(seat);
   peers.clear();pings.length=0;tokens.clear();held.clear();retry=null;
   if(announce)send({type:'unhost',protocol:P});
   const l=link;link=null;session=null;status='idle';notice=why||'Cité fermée.';
   try{l?.close?.();}catch(error){}
   if(timer){root.clearInterval?.(timer);timer=null;}
   if(why)tell(why,'danger');
   return true;
  }
  // Minuterie de session : partie quittée, onglet caché (pas réduits, puis fermeture annoncée).
  function watch(){
   if(!session)return;
   if(!playing()){stop(true,'Campagne de l’hôte fermée : la session est terminée.');return;}
   expireHeld();retryRelay();if(!session)return;
   const hidden=Boolean(doc?.hidden||doc?.visibilityState==='hidden'),now=wall();
   if(!hidden||!live()){hiddenSince=null;lastWall=now;return;}
   if(hiddenSince===null)hiddenSince=now;
   if(now-hiddenSince>R.clock.hiddenGraceSeconds*1000){stop(true,'Onglet de l’hôte caché trop longtemps : la session a été interrompue proprement.');return;}
   const seconds=Math.min(R.clock.hiddenMaxSeconds,Math.max(0,(now-lastWall)/1000));lastWall=now;
   const rules=C.SIMULATION_RULES,steps=Math.min(rules.maxSteps,Math.ceil(seconds/rules.maxStepSeconds));
   for(let i=0;i<steps&&live();i++)g.update(seconds/steps);
  }

  // ---- Enveloppes. Sans session : appel direct de l'original, résultat rendu tel quel.
  const update=g.update;
  g.update=function(dt,...rest){
   if(!session)return update.call(this,dt,...rest);
   if(!live())return update.call(this,dt,...rest);
   tick+=1;apply(session.step(tick));
   // D3-A : le pas avance malgré une pause ou un dossier ouvert ; un dossier ouvert pendant le pas reste ouvert.
   const paused=this.paused,overlay=this.activeOverlay;this.paused=false;this.activeOverlay=null;
   let result;
   try{result=update.call(this,dt,...rest);
    // C7 : seconde bulle régionale, après le pas de l'hôte (sa bulle d'abord), puis siège par siège.
    if(sorties.size&&playing()&&finite(dt)&&dt>0)for(const seat of [...sorties.keys()].sort((a,b)=>a-b))guarded(seat,()=>sorties.get(seat)?.step(dt));}
   finally{if(this.paused===false)this.paused=paused;if(this.activeOverlay===null)this.activeOverlay=overlay;}
   if(session&&finite(dt)&&dt>0){frameClock+=dt;if(frameClock>=1/F.hz){frameClock=0;sendFrames();}}
   return result;
  };
  const units=g.updateUnits;
  if(typeof units==='function')g.updateUnits=function(dt,...rest){const result=units.call(this,dt,...rest);if(live()&&finite(dt)&&dt>0)for(const av of [...avatars.values()])guarded(av.seat,()=>stepAvatar(av,dt));return result;};
  // Les infectés voient les avatars comme des défenseurs : ils sont ajoutés à `units` le temps de ce seul pas.
  const zombies=g.updateZombies;
  if(typeof zombies==='function')g.updateZombies=function(...args){
   if(!live())return zombies.apply(this,args);
   const present=[...avatars.values()].filter(av=>!av.dead);
   if(!present.length)return zombies.apply(this,args);
   this.units.push(...present);
   try{return zombies.apply(this,args);}
   finally{for(const av of present){const i=this.units.indexOf(av);if(i>=0)this.units.splice(i,1);}}
  };
  const damageUnit=g.damageUnit;
  if(typeof damageUnit==='function')g.damageUnit=function(unit,...args){if(unit?.guest217){hurt(unit,args[0]);return;}return damageUnit.call(this,unit,...args);};
  // D4 : la sauvegarde compte le chargeur des avatars dans le stock du dépôt, sans clé nouvelle ni écriture dans la partie.
  const serialize=g.serialize;
  if(typeof serialize==='function')g.serialize=function(...args){
   const data=serialize.apply(this,args);
   if(!session||!(avatars.size+sorties.size)||!data||typeof data!=='object'||!data.resources)return data;
   // Une sauvegarde déclenchée pendant le pas des infectés (avatars prêtés à `units`) ne garde jamais un avatar (D4).
   const units=Array.isArray(data.units)?data.units.filter(u=>u?.kind!=='guest217'):data.units;
   const resources={...data.resources};
   const bags=[...sorties.values()].map(b=>b.carried());
   for(const key of C.RESOURCE_KEYS){let extra=0;for(const av of avatars.values())extra+=Number(av.carry[key])||0;for(const bag of bags)extra+=Number(bag[key])||0;if(extra>0)resources[key]=Math.min(Math.max(Number(this.storage)||0,resources[key]),resources[key]+extra);}
   return{...data,resources,...(Array.isArray(data.units)?{units}:{})};
  };
  const closing='Campagne de l’hôte fermée : la session est terminée.';
  for(const name of ['startNew','restoreSave']){const old=g[name];if(typeof old!=='function')continue;g[name]=function(...args){if(session)stop(true,closing);return old.apply(this,args);};}
  const menu=g.returnToMenu;
  if(typeof menu==='function')g.returnToMenu=function(...args){const result=menu.apply(this,args);if(session&&!playing())stop(true,closing);return result;};
  // Présentation chez l'hôte : avatars et signaux dessinés au-dessus de la nuit (lecture seule).
  const night=g.drawNight;
  if(typeof night==='function')g.drawNight=function(...args){
   const result=night.apply(this,args),ctx=args[0];
   if(!session||!avatars.size||!ctx||typeof ctx.save!=='function'||!g.camera||g.player?.regionAbsent)return result;
   ctx.save();
   try{
    const zoom=Number(g.camera.zoom)||1;ctx.translate(g.width/2+(g.frameShake?.x||0),g.height/2+(g.frameShake?.y||0));ctx.scale(zoom,zoom);ctx.translate(-g.camera.x,-g.camera.y);
    for(const q of pings){const age=g.elapsed-q.at;if(age>F.pingSeconds)continue;ctx.globalAlpha=clamp(1-age/F.pingSeconds,0,1);ctx.strokeStyle='#e7c86a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(q.x,q.y,14+age*6%28,0,Math.PI*2);ctx.stroke();}
    ctx.globalAlpha=1;
    for(const av of avatars.values()){
     if(av.dead)continue;ctx.fillStyle='#8fc7d8';ctx.strokeStyle='#0d1a1e';ctx.lineWidth=2;ctx.beginPath();ctx.arc(av.x,av.y,av.radius,0,Math.PI*2);ctx.fill();ctx.stroke();
     ctx.strokeStyle='#dff3f7';ctx.beginPath();ctx.moveTo(av.x,av.y);ctx.lineTo(av.x+Math.cos(av.facing)*20,av.y+Math.sin(av.facing)*20);ctx.stroke();
     if(typeof ctx.fillText==='function'){ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillStyle='#dff3f7';ctx.fillText(av.name,av.x,av.y-av.radius-8);}
    }
   }catch(error){/* affichage facultatif */}finally{ctx.restore();}
   return result;
  };
  // Suite 219 : le chef de sortie sur l'atlas, la minicarte et la vue régionale de l'hôte (lecture seule, au-dessus du reste).
  function mark(c,x,y,b,small){
   const q=b.pose();c.save();c.globalAlpha=q.dead?.45:1;c.translate(x,y);c.fillStyle='#8fc7d8';c.strokeStyle='#0d1a1e';c.lineWidth=small?1:2;c.beginPath();c.arc(0,0,small?3:6,0,Math.PI*2);c.fill();c.stroke();
   if(!small){c.strokeStyle='#dff3f7';c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(q.a)*13,Math.sin(q.a)*13);c.stroke();if(typeof c.fillText==='function'){c.font='bold 11px sans-serif';c.textAlign='center';c.lineWidth=3;c.strokeStyle='rgba(10,18,20,.85)';c.strokeText?.(b.name,0,-12);c.fillStyle='#dff3f7';c.fillText(b.name,0,-12);}}
   c.restore();
  }
  const chiefs=draw=>{if(session&&sorties.size)for(const b of sorties.values())try{draw(b,b.pose());}catch(error){/* affichage facultatif */}};
  const regional=()=>{try{return g.frontier?.active?.()?g.frontier.position():null;}catch(error){return null;}};
  const render=g.render;
  if(typeof render==='function')g.render=function(...args){
   const result=render.apply(this,args),c=g.ctx,at=session&&sorties.size&&playing()?regional():null;
   if(at&&c?.save)chiefs((b,q)=>{const s=g.frontier.scale(),x=g.width/2+(q.x-at.x)*s,y=g.height/2+(q.y-at.y)*s;if((at.z||0)!==0||x<-20||y<-20||x>g.width+20||y>g.height+20)return;c.save();c.setTransform(g.dpr||1,0,0,g.dpr||1,0,0);mark(c,x,y,b,false);c.restore();});
   return result;
  };
  // La minicarte régionale couvre 320 m, centrée sur le Commandant (`minimap`, src/frontier-art.js).
  const mini=g.renderMinimap;
  if(typeof mini==='function')g.renderMinimap=function(...args){
   const result=mini.apply(this,args),c=g.mctx,at=session&&sorties.size&&playing()?regional():null;
   if(at&&!at.z&&c?.save)chiefs((b,q)=>{const w=g.minimap.width,h=g.minimap.height,k=w/320,x=w/2+(q.x-at.x)*k,y=h/2+(q.y-at.y)*k;if(x>=0&&y>=0&&x<=w&&y<=h)mark(c,x,y,b,true);});
   return result;
  };
  const Atlas=root.DeadwallAtlasRender;
  if(Atlas&&typeof Atlas.render==='function'&&!Atlas.__coop219){
   const base=Atlas.render;Atlas.__coop219=true;
   Atlas.render=function(c,game,v,cam,...rest){const result=base.call(this,c,game,v,cam,...rest);game?.coopHost217?.drawAtlas?.(c,cam);return result;};
  }
  const drawAtlas=(c,cam)=>chiefs((b,q)=>{const p=cam.screen(q.x,q.y);if(p.x>=-10&&p.y>=-10&&p.x<=cam.width+10&&p.y<=cam.height+10)mark(c,p.x,p.y,b,false);});
  function overview(){
   const region=[...sorties.values()].map(b=>{const q=b.pose(),st=b.stats();return Object.freeze({seat:b.seat,name:b.name,role:'sortie',dead:q.dead,health:round(q.health),district:null,districtName:null,ammo:st.mag,load:Math.round(st.load)});});
   return Object.freeze({status,notice,code,live:live(),tick,guests:[...avatars.values()].map(av=>Object.freeze({seat:av.seat,name:av.name,role:av.role,dead:av.dead,health:round(av.health),district:av.district,districtName:districtName(av.district),ammo:av.carry.ammo})).concat(region).sort((a,b)=>a.seat-b.seat),
    waiting:[...held].sort((a,b)=>a[0]-b[0]).map(([seat,h])=>Object.freeze({seat,name:h.name,role:h.role,seconds:Math.max(0,Math.ceil((h.until-wall())/1000))}))});
  }
  g.coopHost217=Object.freeze({open,close:()=>stop(true),receive,live,overview,avatars:()=>[...avatars.values()].map(av=>({...av,move:{...av.move},carry:{...av.carry}})),
   sorties:()=>[...sorties.values()].sort((a,b)=>a.seat-b.seat).map(b=>({seat:b.seat,name:b.name,...b.pose(),...b.stats(),carry:b.carried(),contacts:b.contacts(),start:b.start()})),
   view:seat=>avatars.has(seat)?viewFor(avatars.get(seat)):sorties.has(seat)?sortieView(sorties.get(seat)):null,watch,drawAtlas,code:()=>code});
  return true;
 }
 return Object.freeze({install,makeCode});
});
