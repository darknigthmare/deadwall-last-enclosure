/* Routes, véhicules et nuit dehors (docs/GAME_BIBLE.md §7.14, §7.15.4), pour les NOUVELLES campagnes seulement.
   « Les routes » sont la deuxième échelle d'exploration, entre les abords et la région (§7.9).
   - États d'un tronçon : Inconnue → Reconnue → Dégagée → Gardée. Rien n'est déclaré : reconnu = réellement parcouru ;
     dégagé = épaves de ses abords démontées (exploration-pack131) et aucune Traîne-épave en travers (region-abominations219) ;
     gardé = sur la route d'un avant-poste ravitaillé (outposts217). Seul le parcours est sauvegardé ; le reste est relu.
   - Une bonne route sert aussi l'ennemi : `guide` tourne un peu le cap d'une migration vers D-17 (une ligne de world-evolution).
   - Rappel : le chemin le plus rapide par l'état des routes, dessiné. Le Commandant n'est jamais déplacé.
   - Usure : mètres réellement roulés, lus au passage de `travel131.consumeDistance`. Un véhicule usé ralentit, il ne
     tombe jamais en panne et ne disparaît jamais. L'entretien est payé en ferraille et en bois.
   - Nuit dehors : sans feu ni abri, le froid ralentit la récupération ; un feu protège mais s'entend et se voit de loin ;
     une halte choisie avant la nuit repose le Commandant.
   Aucun tirage, aucune horloge murale, monde et génération inchangés. Une campagne commencée avant n'a rien de tout cela. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),Routing=need('DeadwallFrontierRouting','./frontier-routing.js'),G=need('DeadwallFrontierGeometry','./frontier-geometry.js');
 const P=need('DeadwallAtlasProjection','./atlas-projection.js');
 const R=C.Roads219Rules,WEAR=R.wear,LURE=R.lure,NIGHT=R.night;
 // Réglages techniques, sans effet sur l'équilibrage : cadences de relevé (secondes de jeu), bornes de la sauvegarde.
 const SURVEY=.25,REFRESH=.5,RETRACE=3,STRAY=12,MAX_ROADS=4096,MAX_FAR=2048,MAX_WAVE=1e6,MAX_COORD=1e7;
 const KEYS=['version','active','seen','far','wear','halt'],HALT=['kind','id','x','y','wave','slept'],KINDS=['camp','fire','outpost','relay'];
 const FAR=/^K(?:0|-?[1-9]\d{0,6})_(?:0|-?[1-9]\d{0,6}):[\w:-]{1,40}$/;
 const STATES=Object.freeze(['unknown','known','cleared','guarded']);
 const NAMES=Object.freeze({unknown:'Inconnue',known:'Reconnue',cleared:'Dégagée',guarded:'Gardée'});
 const CLASSES=Object.freeze({regional:'Grande route',secondary:'Route',approach:'Accès',street:'Rue'});
 const COLORS=Object.freeze({known:'rgba(222,196,120,.75)',cleared:'rgba(240,226,170,.95)',guarded:'rgba(143,208,192,.95)'});
 const TRACE='rgba(255,255,255,.9)';
 const initial=()=>({version:1,active:false,seen:'',far:[],wear:null,halt:null});
 const fresh=()=>({...initial(),active:true});
 const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
 const num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
 const exact=(o,keys)=>Boolean(o)&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.prototype.hasOwnProperty.call(o,k));
 // `seen` : un bit par petite route de la région finie (`rN`), en hexadécimal, sans zéro final. `far` : routes d'un monde sans bord.
 function validate(raw,full){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Routes 219 invalides.');};
  if(!exact(raw,KEYS)||raw.version!==1||typeof raw.active!=='boolean'||typeof raw.seen!=='string'||raw.seen.length>MAX_ROADS/4||!/^(?:[0-9a-f]*[1-9a-f])?$/.test(raw.seen)
   ||!Array.isArray(raw.far)||raw.far.length>MAX_FAR||raw.far.some((id,i)=>typeof id!=='string'||!FAR.test(id)||i&&!(raw.far[i-1]<id)))bad();
  const generation=full?.frontier?.generation;
  if(generation!==undefined&&(generation===12?raw.seen:raw.far.length))bad();
  let wear=null,halt=null;
  if(raw.wear!==null){const w=raw.wear;if(!exact(w,['id','metres'])||!int(w.id,1,0x7ffffffe)||!num(w.metres,0,WEAR.life))bad();wear={id:w.id,metres:w.metres};}
  if(raw.halt!==null){const h=raw.halt;if(!exact(h,HALT)||!KINDS.includes(h.kind)||typeof h.id!=='string'||!/^[\w:-]{1,60}$/.test(h.id)||!num(h.x,-MAX_COORD,MAX_COORD)||!num(h.y,-MAX_COORD,MAX_COORD)||!int(h.wave,0,MAX_WAVE)||!num(h.slept,0,NIGHT.sleep))bad();halt={...h};}
  if(!raw.active&&(raw.seen||raw.far.length||wear||halt))bad();
  return{version:1,active:raw.active,seen:raw.seen,far:[...raw.far],wear,halt};
 }
 const hasBit=(hex,n)=>{const d=hex.charAt(n>>2);return d!==''&&(parseInt(d,16)>>(n&3)&1)===1;};
 function setBit(hex,n){const at=n>>2,s=hex.padEnd(at+1,'0');return s.slice(0,at)+(parseInt(s[at],16)|1<<(n&3)).toString(16)+s.slice(at+1);}
 // Facteur de vitesse d'une usure donnée, de 1 à 1−slow.
 const wearFactor=share=>1-WEAR.slow*Math.max(0,Math.min(1,(share-WEAR.from)/(1-WEAR.from)));
 const baseId=id=>String(id).split(':outside:')[0];
 const roadNumber=id=>{const m=/^r(\d{1,4})$/.exec(baseId(id)),n=m?Number(m[1]):-1;return n>=0&&n<MAX_ROADS?n:-1;};
 const metres=d=>d>=1000?(d/1000).toFixed(1).replace('.',',')+' km':Math.round(d)+' m';
 const duration=s=>s>=60?Math.floor(s/60)+' min '+Math.round(s%60)+' s':Math.ceil(s)+' s';
 const CAPS=['au nord','au nord-est','à l’est','au sud-est','au sud','au sud-ouest','à l’ouest','au nord-ouest'];
 const cap=(dx,dy)=>CAPS[(Math.round(Math.atan2(dx,-dy)/(Math.PI/4))%8+8)%8];
 const bagText=bag=>Object.keys(bag).map(k=>bag[k]+' '+C.RESOURCE_META[k].label.toLowerCase()).join(', ');
 // Tas binaire minimal ; à coût égal, le plus petit nœud sort le premier.
 const before=(a,b)=>a.cost<b.cost||a.cost===b.cost&&a.id<b.id;
 function push(heap,v){let i=heap.length;heap.push(v);while(i){const p=(i-1)>>1;if(!before(v,heap[p]))break;heap[i]=heap[p];i=p;}heap[i]=v;}
 function pop(heap){const first=heap[0],v=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&before(heap[j+1],heap[j]))j++;if(!before(heap[j],v))break;heap[i]=heap[j];i=j;}heap[i]=v;}return first;}

 function install(g,doc){
  if(g.roads219)return g.roads219;if(!g.expansions)throw Error('Installer les opérations avant les routes 219.');
  let state=initial(),books=new WeakMap(),facts=null,trace=null,clocks={survey:0,refresh:0,trace:0,fire:0},told={notice:-1,wear:0,car:null};
  const forget=()=>{books=new WeakMap();facts=null;trace=null;clocks={survey:0,refresh:0,trace:0,fire:0};told={notice:-1,wear:0,car:null};};
  const active=()=>state.active&&Boolean(g.frontier);
  const position=()=>g.frontier.position(),world=()=>g.frontier.world();
  const outside=()=>active()&&position().active===true;
  const wave=()=>int(g.wave,0,MAX_WAVE)?g.wave:0;
  const say=(text,tone='normal')=>g.notify?.(text,tone);
  const night=()=>(typeof g.daylight==='function'&&g.daylight()<NIGHT.dark)||g.nightwatch?.isBlackout?.()===true;

  /* ---------- Tronçons et états ---------- */
  // Découpage d'un monde fini : purement calculé, rien n'est écrit dans le monde. Un monde sans bord n'a pas de liste de routes.
  function book(){
   const w=world();let b=books.get(w);if(b)return b;
   b={sections:[],of:new Map(),paths:new Map()};
   const axes=new Map();for(const r of w.unbounded?[]:w.roads){const k=r.corridor??r.id;if(!axes.has(k))axes.set(k,[]);axes.get(k).push(r);}
   for(const [k,list]of axes)for(let i=0;i<list.length;i+=R.section){
    const roads=list.slice(i,i+R.section),mid=roads[roads.length>>1],s={id:k+'#'+i/R.section,roads,roadClass:roads[0].roadClass,x:(mid.a.x+mid.b.x)/2,y:(mid.a.y+mid.b.y)/2,metres:roads.reduce((n,r)=>n+Math.hypot(r.b.x-r.a.x,r.b.y-r.a.y),0),wrecks:null};
    b.sections.push(s);for(const r of roads)b.of.set(r.id,s);
   }
   books.set(w,b);return b;
  }
  const sectionOf=road=>road?book().of.get(baseId(road.id))||null:null;
  const travelled=road=>{const n=roadNumber(road.id);return n>=0?hasBit(state.seen,n):state.far.includes(road.id);};
  // Épaves des lieux desservis par le tronçon : véhicules de stationnement démontables, cherchés une seule fois.
  function wrecksOf(s){
   if(s.wrecks)return s.wrecks;
   const w=world(),b=book(),sites=new Map(),out=[];
   for(const r of s.roads)for(const p of w.nearPOI((r.a.x+r.b.x)/2,(r.a.y+r.b.y)/2,R.wreckReach))sites.set(p.id,p);
   for(const p of [...sites.values()].sort((a,b)=>a.id<b.id?-1:1)){
    const cars=(p.parking||[]).filter(v=>!['bike','skate'].includes(v.type)),drive=cars.length?w.connectionFor?.(p)||p.drive:null;
    const near=drive&&w.nearestRoad(drive.a);if(near&&b.of.get(near.road.id)===s)for(const v of cars)out.push({id:v.id,x:v.x,y:v.y});
   }
   return s.wrecks=out;
  }
  // Faits relus toutes les REFRESH secondes de jeu : routes gardées et Traîne-épave en travers.
  function read(){
   const b=book(),w=world(),lines=[],guarded=new Set();
   for(const r of g.outposts217?.roads?.()||[]){
    if(!r.guarded||r.path.length<2)continue;
    const key=r.id+':'+r.path.length;let ids=b.paths.get(key);
    if(!ids){ids=new Set();for(let i=1;i<r.path.length;i++){const p=r.path[i-1],q=r.path[i],near=w.nearestRoad({x:(p.x+q.x)/2,y:(p.y+q.y)/2});if(near&&near.d<R.margin+near.road.width)ids.add(baseId(near.road.id));}b.paths.set(key,ids);}
    for(const id of ids)guarded.add(id);
    lines.push({id:r.id,name:r.name,metres:r.metres,path:r.path});
   }
   facts={world:w,lines,guarded,barriers:(g.regionAbominations219?.view?.()||[]).filter(v=>v.kind==='wreck').map(v=>({x:v.x,y:v.y}))};
   return facts;
  }
  const seenFacts=()=>facts&&facts.world===world()?facts:read();
  const share=s=>s.roads.filter(travelled).length/s.roads.length;
  const gone=v=>g.travel131?.wreckVisual?.(v.id)?.exhausted===true;
  // Épaves encore à démonter pour dire le tronçon dégagé.
  function toClear(s){const list=wrecksOf(s);return Math.max(0,Math.min(R.wrecks,list.length)-list.filter(gone).length);}
  function stateOf(s){
   const f=seenFacts(),barred=f.barriers.some(v=>s.roads.some(r=>G.nearest(v,r.a,r.b).d<=R.barred));
   if(!barred&&s.roads.filter(r=>f.guarded.has(r.id)).length/s.roads.length>=R.known)return'guarded';
   if(share(s)<R.known)return'unknown';
   return barred||toClear(s)>0?'known':'cleared';
  }
  function roadState(road){const s=sectionOf(road);return s?stateOf(s):road&&travelled(road)?'known':'unknown';}
  // État sous un point : `off` hors de toute chaussée.
  function stateAt(x,y){const near=world().nearestRoad({x,y});return near&&near.d<=near.road.width/2+R.margin?roadState(near.road):'off';}
  function nameOf(s){
   const w=world(),town=(w.towns||[]).reduce((best,t)=>{const d=Math.hypot(t.x-s.x,t.y-s.y);return !best||d<best.d?{t,d}:best;},null),h=w.home;
   return(CLASSES[s.roadClass]||'Route')+(town?' · '+town.t.name:'')+(h?', '+metres(Math.hypot(s.x-h.x,s.y-h.y))+' '+cap(s.x-h.x,s.y-h.y)+' de D-17':'');
  }
  const describe=s=>{const st=stateOf(s);return{id:s.id,name:nameOf(s),x:s.x,y:s.y,metres:s.metres,roadClass:s.roadClass,state:st,label:NAMES[st],share:share(s),wrecks:st==='unknown'?null:toClear(s)};};
  function counts(){const out={unknown:0,known:0,cleared:0,guarded:0};for(const s of book().sections)out[stateOf(s)]++;return out;}
  // Où aller : le tronçon le plus proche à reconnaître (hors rues) et le plus proche à dégager.
  function nearestSection(wanted,from){let best=null,d=Infinity;for(const s of book().sections){if(wanted==='unknown'&&s.roadClass==='street')continue;const n=Math.hypot(s.x-from.x,s.y-from.y);if(n<d&&stateOf(s)===wanted&&(wanted!=='known'||toClear(s)>0)){best=s;d=n;}}return best&&describe(best);}
  function survey(f){
   if(f.z!==0||f.inside)return;
   const near=world().nearestRoad(f);if(!near||near.d>near.road.width/2+R.margin||travelled(near.road))return;
   const s=sectionOf(near.road),was=s?stateOf(s):null,n=roadNumber(near.road.id);
   if(n>=0)state.seen=setBit(state.seen,n);
   else if(FAR.test(near.road.id)&&state.far.length<MAX_FAR){state.far.push(near.road.id);state.far.sort();}
   if(was==='unknown'&&stateOf(s)!=='unknown'&&s.roadClass!=='street'){const left=toClear(s);say('Route reconnue : '+nameOf(s)+'. '+(left?left+' épave'+(left>1?'s':'')+' à démonter pour la dégager.':'Aucune épave : elle est dégagée.'),'good');}
  }

  /* ---------- Une bonne route sert aussi l'ennemi ---------- */
  // Nouveau cap d'une migration proche d'une route gardée ; son cap actuel ailleurs. Lecture seule, sans tirage.
  function guide(h){
   const w=active()?world():null,home=w?.home;if(!home||!Number.isFinite(h?.a))return h?.a;
   const away=Math.hypot(h.x-home.x,h.y-home.y);if(away<LURE.stop||away>LURE.range)return h.a;
   let best=null;
   for(const l of seenFacts().lines)for(let i=1;i<l.path.length;i++){const q=G.nearest(h,l.path[i-1],l.path[i]);if(q.d<=LURE.reach&&(!best||q.d<best.d))best={d:q.d,x:q.x,y:q.y,i,path:l.path};}
   if(!best)return h.a;
   // Point visé : `ahead` mètres plus loin sur la route, en remontant vers D-17 (le tracé part de D-17).
   let at={x:best.x,y:best.y},left=LURE.ahead;
   for(let i=best.i-1;i>=0&&left>0;i--){const p=best.path[i],d=Math.hypot(p.x-at.x,p.y-at.y);if(d>left){at={x:at.x+(p.x-at.x)*left/d,y:at.y+(p.y-at.y)*left/d};left=0;}else{at=p;left-=d;}}
   const to=Math.atan2(at.y-h.y,at.x-h.x),k=LURE.pull;
   return Math.atan2(Math.sin(h.a)*(1-k)+Math.sin(to)*k,Math.cos(h.a)*(1-k)+Math.cos(to)*k);
  }

  /* ---------- Usure, boue et entretien ---------- */
  const car=()=>{const v=g.expeditions?.car?.();return v&&v.health>0?v:null;};
  const profile=()=>g.worldEvolution?.vehicleProfile?.()||C.WorldEvolution.RULES.vehicles.break;
  const wearOf=id=>state.wear?.id===id?state.wear.metres:0;
  // Distance réelle d'un véhicule, en région comme dans D-17 (enveloppe de travel131.consumeDistance).
  function roll(distance,id){
   if(!active()||!num(distance,0,1e6)||!int(id,1,0x7ffffffe)||!distance)return;
   const f=position(),rate=WEAR.rate[f.active?stateAt(f.x,f.y):'home'];
   if(state.wear?.id!==id)state.wear={id,metres:0};
   state.wear.metres=Math.min(WEAR.life,state.wear.metres+distance*rate);
  }
  // Boue de saison : 1 = sol sec. Un facteur au-dessus de 1 est lu comme une sévérité, son inverse ralentit.
  function mudFactor(kind){
   const raw=Number(g.seasons219?.factor?.('mud')??1),m=raw>0&&Number.isFinite(raw)?(raw>1?1/raw:raw):1,full=Math.max(R.mudFloor,m);
   return kind==='cleared'||kind==='guarded'?1-(1-full)*R.mudRelief:full;
  }
  function driveFactor(x,y){
   if(!active())return 1;const v=car(),kind=stateAt(x,y);
   return(R.speed[kind]||1)*mudFactor(kind)*wearFactor(v?wearOf(v.id)/WEAR.life:0);
  }
  function needs(){
   const v=active()?car():null;if(!v)return null;
   const worn=wearOf(v.id),share=worn/WEAR.life,cost={};if(worn>0)for(const k of Object.keys(WEAR.cost))cost[k]=Math.max(1,Math.ceil(WEAR.cost[k]*share-1e-9));
   return{id:v.id,name:profile().name,metres:worn,share,factor:wearFactor(share),level:WEAR.warn.filter(n=>share>=n).length,cost};
  }
  // Sur place, à pied : au dépôt de D-17 (stock) ou auprès du véhicule en région (sac).
  function maintainQuote(){
   const n=needs();if(!n)return{ok:false,reason:'Aucun véhicule utilisable.'};
   if(!(n.metres>0))return{ok:false,reason:'Véhicule en bon état.',cost:n.cost};
   const no=reason=>({ok:false,reason,cost:n.cost}),f=position(),v=car();
   if(!g.expansions.canAct()||g.expansions.busy('roads219')||g.player.reload>0)return no('Terminez l’intervention en cours.');
   if(g.expeditions.driving?.()||f.car?.driving)return no('Descendez du véhicule.');
   let bag;
   if(f.active){
    if(f.z!==0||f.inside||!g.frontier.vehiclePresent())return no('Rejoignez le véhicule garé.');
    if([...g.frontier.contacts(),...(g.worldEvolution?.groupMembers?.()||[])].some(e=>!e.dead&&(e.hp??e.health)>0&&(e.z??0)===0&&Math.hypot(e.x-f.x,e.y-f.y)<WEAR.danger))return no('Éloignez les infectés.');
    bag=g.player.carry;
   }else{
    const core=g.core?.(),R131=C.Travel131Rules;
    if(!core||v.regionAway||Math.hypot(v.x-g.player.x,v.y-g.player.y)>R131.localCarReach||!g.workerCanWorkAt(g.player,core,R131.homeReach))return no('Garez le véhicule au dépôt de D-17 et restez à côté.');
    bag=g.resources;
   }
   if(!C.canAfford(bag,n.cost))return no('Il faut '+bagText(n.cost)+(f.active?' dans le sac.':' au dépôt.'));
   return{ok:true,cost:n.cost,bag};
  }
  function maintain(){
   const q=maintainQuote();if(!q.ok){say(q.reason,'danger');return{ok:false,reason:q.reason};}
   C.spend(q.bag,q.cost);state.wear=null;told.wear=0;g.audio?.ui?.();say('Entretien fait : '+bagText(q.cost)+'. Le véhicule retrouve sa vitesse.','good');g.save?.(false);return{ok:true};
  }
  function warnWear(){
   const n=needs();if(!n)return;
   // Reprise ou autre véhicule : le palier courant est déjà connu, rien n'est annoncé.
   if(told.car!==n.id){told.car=n.id;told.wear=n.level;return;}
   if(n.level>told.wear)say(n.name+' : usure '+Math.round(n.share*100)+' %, vitesse −'+Math.round((1-n.factor)*100)+' %. Entretien : '+bagText(n.cost)+'.',n.level>1?'danger':'normal');
   told.wear=n.level;
  }

  /* ---------- Rappel : le chemin le plus rapide, jamais une téléportation ---------- */
  const speedOf=driving=>driving?profile().speed:C.Frontier.RULES.walk;
  function route(from,driving){
   const w=world(),speed=speedOf(driving);
   if(w.unbounded){const r=w.home&&w.route(from,w.home);return r?{path:r.path.map(p=>({x:p.x,y:p.y})),metres:r.metres,seconds:r.metres/speed,guarded:0,gate:null}:null;}
   if(!w.home)return null;
   const out=Routing.outsideWorld(w,P.home(w)),graph=Routing.graph(out),start=out.nearestRoad(from);if(!start)return null;
   const rate=new Map(),rateOf=road=>{const s=sectionOf(road);if(!s)return 1;if(!rate.has(s))rate.set(s,R.speed[stateOf(s)]);return rate.get(s);};
   // Arêtes pondérées par l'état de leur route : copie locale, le graphe partagé n'est pas modifié.
   const next=graph.nodes.map(()=>[]),index=new Map();
   out.roads.forEach((road,i)=>{index.set(road,i);const k=rateOf(road),t=graph.tracks[i];for(let j=1;j<t.length;j++){const a=graph.nodes[t[j-1].id],b=graph.nodes[t[j].id],d=Math.hypot(a.x-b.x,a.y-b.y);next[t[j-1].id].push([t[j].id,d/k,road,d]);next[t[j].id].push([t[j-1].id,d/k,road,d]);}});
   const cost=new Float64Array(graph.nodes.length).fill(Infinity),via=new Array(graph.nodes.length).fill(null),done=new Uint8Array(graph.nodes.length),heap=[];
   const reach=(track,p,road)=>graph.tracks[track].map(n=>({id:n.id,cost:Math.hypot(graph.nodes[n.id].x-p.x,graph.nodes[n.id].y-p.y)/rateOf(road)}));
   for(const n of reach(index.get(start.road),start,start.road)){cost[n.id]=n.cost;push(heap,n);}
   while(heap.length){const u=pop(heap);if(done[u.id]||u.cost!==cost[u.id])continue;done[u.id]=1;for(const [v,c,road,d]of next[u.id])if(u.cost+c<cost[v]){cost[v]=u.cost+c;via[v]={from:u.id,road,d};push(heap,{id:v,cost:cost[v]});}}
   let best=null;
   for(const gate of P.gatesFor(g)){const end=out.nearestRoad(gate);if(!end)continue;for(const n of reach(index.get(end.road),end,end.road)){const total=n.cost+cost[n.id]+end.d;if(total<(best?.total??Infinity))best={total,gate,end,node:n.id};}}
   if(!best)return null;
   const path=[{x:best.gate.x,y:best.gate.y},{x:best.end.x,y:best.end.y}];let length=0,guarded=0;
   for(let id=best.node;id>=0;){const n=graph.nodes[id],v=via[id];path.push({x:n.x,y:n.y});if(!v)break;if(roadState(v.road)==='guarded')guarded+=v.d;id=v.from;}
   path.push({x:start.x,y:start.y},{x:from.x,y:from.y});path.reverse();
   for(let i=1;i<path.length;i++)length+=Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y);
   // Véhicule : le temps suit l'état des routes. À pied, l'état choisit la route, il n'accélère pas la marche.
   return{path,metres:length,seconds:(driving?best.total+start.d:length)/speed,guarded:length?guarded/length:0,gate:best.gate.name};
  }
  function retrace(){const f=position();const driving=f.car?.driving===true,r=f.active?route({x:f.x,y:f.y},driving):null;trace=r&&{...r,driving};return trace;}
  // Suivi du tracé (un segment de longueur nulle ne donne pas de distance, il est ignoré) : tant que le Commandant le suit, la partie parcourue est retirée ; à l'écart, il est recalculé.
  function follow(){
   const f=position();let best=null;
   for(let i=1;i<trace.path.length;i++){const q=G.nearest(f,trace.path[i-1],trace.path[i]);if(q.d>=0&&(!best||q.d<best.d))best={d:q.d,i};}
   if(!best||best.d>STRAY||trace.driving!==(f.car?.driving===true))return retrace();
   const path=[{x:f.x,y:f.y},...trace.path.slice(best.i)];let length=0;for(let i=1;i<path.length;i++)length+=Math.hypot(path[i].x-path[i-1].x,path[i].y-path[i-1].y);
   trace={...trace,path,seconds:trace.metres>0?trace.seconds*length/trace.metres:0,metres:length};return trace;
  }
  const traceText=t=>metres(t.metres)+(t.gate?' par l’accès '+t.gate:'')+', environ '+duration(t.seconds)+(t.guarded>0?', dont '+Math.round(t.guarded*100)+' % de route gardée':', sans route gardée');
  function recall(){
   if(!outside())return{ok:false,reason:'Le Commandant est déjà à D-17.'};
   if(!retrace())return{ok:false,reason:'Aucune route connue vers D-17.'};
   say('Retour tracé : '+traceText(trace)+'.');return{ok:true,...recallInfo()};
  }
  const recallInfo=()=>trace?{path:trace.path.map(p=>({...p})),metres:trace.metres,seconds:trace.seconds,guarded:trace.guarded,gate:trace.gate}:null;
  const clearRecall=()=>{trace=null;return{ok:true};};

  /* ---------- Nuit dehors ---------- */
  const fires=()=>(g.nightGear?.snapshot?.().devices||[]).filter(d=>d.kind==='campfire'&&d.on&&d.left>0&&d.location==='placed'&&d.domain==='region');
  const site=id=>{const w=world();return w.site?w.site(id):w.pois.find(p=>p.id===id);};
  // Haltes possibles, de la plus proche à la plus lointaine : bivouacs, feux, avant-postes ravitaillés, relais.
  function halts(){
   if(!outside())return[];
   const f=position(),out=[],speed=speedOf(f.car?.driving===true),add=(kind,id,name,p)=>{if(!p)return;const d=Math.hypot(p.x-f.x,p.y-f.y);if(d<=NIGHT.range)out.push({kind,id:String(id),name,x:p.x,y:p.y,metres:d,seconds:d/speed,chosen:state.halt?.kind===kind&&state.halt.id===String(id)});};
   for(const c of g.survivalPack?.snapshot?.().camps||[])if(c.domain==='region')add('camp',c.id,'Bivouac',c);
   for(const d of fires())add('fire',d.id,'Feu de camp',d);
   for(const r of g.outposts217?.roads?.()||[])if(r.guarded)add('outpost',r.id,'Avant-poste · '+r.name,r);
   for(const id of Object.keys(g.worldOps131?.snapshot?.().relays||{})){const p=site(id);add('relay',id,'Relais · '+String(p?.name||id).split(' · ')[0],p);}
   return out.sort((a,b)=>a.metres-b.metres||(a.kind+a.id<b.kind+b.id?-1:1)).slice(0,NIGHT.offers);
  }
  // La halte choisie tient-elle encore : bivouac debout, feu allumé, avant-poste ravitaillé, relais ouvert.
  function haltStands(h){
   if(h.kind==='camp')return(g.survivalPack?.snapshot?.().camps||[]).some(c=>c.domain==='region'&&String(c.id)===h.id);
   if(h.kind==='fire')return fires().some(d=>String(d.id)===h.id);
   if(h.kind==='outpost')return(g.outposts217?.roads?.()||[]).some(r=>r.guarded&&r.id===h.id);
   return Boolean(g.worldOps131?.snapshot?.().relays?.[h.id]);
  }
  const placeReach=h=>{const s=h.kind==='outpost'||h.kind==='relay'?site(h.id):null;return NIGHT.halt+Math.max(Number(s?.w)||0,Number(s?.h)||0)/2;};
  function chooseHalt(kind,id){
   if(!outside())return{ok:false,reason:'Une halte se choisit en sortie.'};
   if(night())return{ok:false,reason:'La nuit est tombée : une halte se choisit avant.'};
   const h=halts().find(o=>o.kind===kind&&o.id===String(id));if(!h)return{ok:false,reason:'Halte introuvable ou trop lointaine.'};
   state.halt={kind:h.kind,id:h.id,x:h.x,y:h.y,wave:wave(),slept:0};say('Halte pour la nuit : '+h.name+', à '+metres(h.metres)+'.');g.save?.(false);return{ok:true};
  }
  // Ce qui protège le Commandant dehors, la nuit : halte choisie, feu, bâtiment, véhicule ; sinon rien.
  function shelter(){
   if(!outside())return null;const f=position();
   if(state.halt&&f.z===0&&Math.hypot(state.halt.x-f.x,state.halt.y-f.y)<=placeReach(state.halt)&&haltStands(state.halt))return'halt';
   if(f.z===0&&!f.inside&&fires().some(d=>Math.hypot(d.x-f.x,d.y-f.y)<=C.NightGearRules.types.campfire.radius))return'fire';
   return f.inside?'inside':f.car?.driving?'car':null;
  }
  function stepNight(dt){
   const h=state.halt,p=g.player,out=outside();
   if(h&&wave()>h.wave){
    if(h.slept>=NIGHT.sleep&&p&&!p.dead&&p.health>0){p.health=Math.min(p.maxHealth,p.health+NIGHT.health);p.stamina=p.maxStamina;say('La nuit est passée à la halte. Le Commandant est reposé.','good');}
    state.halt=null;
   }
   if(!night()){clocks.fire=0;return;}
   if(out){
    const s=shelter();
    if(s==='halt'&&state.halt)state.halt.slept=Math.min(NIGHT.sleep,state.halt.slept+dt);
    else if(!s)p.stamina=Math.max(0,p.stamina-NIGHT.cold*dt);
    // Un feu protège et signale : l'écoute existante des hordes et des contacts, à cadence fixe.
    clocks.fire+=dt;
    if(clocks.fire>=NIGHT.every){clocks.fire-=NIGHT.every;const r=g.nightwatch?.isBlackout?.()?NIGHT.glowBlack:NIGHT.glow;for(const d of fires())g.worldEvolution?.hear?.({x:d.x,y:d.y},r);}
   }
  }
  // Une annonce par vague, avant l'alerte : le rappel de D-17 si la radio porte, et les haltes à portée.
  function notice(){
   if(g.phase!=='calm'||!(g.phaseTime<=NIGHT.notice)||told.notice===wave())return;
   told.notice=wave();
   const radio=g.outposts217?.radioInRange?.()!==false,t=radio?retrace():null,list=halts(),near=list[0];
   say('La nuit approche ('+duration(g.phaseTime)+'). '+(t?'D-17 vous rappelle : '+traceText(t)+'. ':radio?'':'Hors de portée radio. ')
    +(state.halt?'Halte choisie.':near?'Où dormir : '+near.name+', à '+metres(near.metres)+'. À choisir avant la nuit.':'Aucune halte proche : un feu protège du froid, mais il attire.'),'danger');
  }

  /* ---------- Pas de simulation ---------- */
  function tick(dt){
   if(!active()||!(dt>0))return;
   const out=outside();
   if(!out){trace=null;clocks.survey=clocks.trace=0;stepNight(dt);clocks.refresh+=dt;if(clocks.refresh>=REFRESH){clocks.refresh=0;facts=null;warnWear();}return;}
   clocks.refresh+=dt;if(clocks.refresh>=REFRESH||!facts){clocks.refresh=0;read();warnWear();}
   clocks.survey+=dt;if(clocks.survey>=SURVEY){clocks.survey=0;survey(position());}
   if(trace){clocks.trace+=dt;if(clocks.trace>=RETRACE){clocks.trace=0;follow();}}
   notice();stepNight(dt);
  }
  const update=g.update;
  g.update=function(...args){const result=update.apply(g,args);if(g.state==='playing'&&!g.paused&&!g.gameOver&&!g.activeOverlay)tick(Math.min(.1,Number(args[0])||0));return result;};
  // travel131 est gelé : même objet, avec le seul passage de la distance réelle observé.
  if(g.travel131){const old=g.travel131;g.travel131=Object.freeze({...old,consumeDistance(distance,id){roll(distance,id);return old.consumeDistance(distance,id);}});}

  /* ---------- Fiche d'opérations : lecture seule ---------- */
  function overview(){
   const summary='« Les routes » sont la deuxième échelle d’exploration, entre les abords et la région. Un tronçon se reconnaît en le parcourant, se dégage en démontant ses épaves, se garde par un avant-poste ravitaillé : il devient plus rapide et use moins. Une route gardée guide aussi les migrations vers D-17.';
   if(!state.active)return{summary:'Réservé aux nouvelles campagnes.',rows:[]};
   const rows=[],n=needs();
   if(g.frontier.active()||g.frontier.worldReady()){
    const w=world(),f=position(),from=f.active?f:w.home;
    if(w.unbounded)rows.push({label:'Routes reconnues',value:String(state.far.length)});
    else{
     const c=counts(),here=f.active?sectionOf(w.nearestRoad(f)?.road):null,a=nearestSection('unknown',from),b=nearestSection('known',from);
     rows.push({label:'Tronçons',value:c.known+' reconnus · '+c.cleared+' dégagés · '+c.guarded+' gardés · '+c.unknown+' inconnus'});
     if(here){const d=describe(here);rows.push({label:'Route la plus proche',value:d.name+' : '+d.label.toLowerCase()+(d.wrecks?', '+d.wrecks+' épave'+(d.wrecks>1?'s':'')+' à démonter':'')});}
     if(a)rows.push({label:'À reconnaître',value:a.name});
     if(b)rows.push({label:'À dégager',value:b.name+' ('+b.wrecks+' épave'+(b.wrecks>1?'s':'')+')'});
    }
   }else rows.push({label:'Tronçons',value:'La carte des routes s’ouvre à la première sortie.'});
   if(n)rows.push({label:'Véhicule',value:n.name+' · usure '+Math.round(n.share*100)+' %'+(n.factor<1?' · vitesse −'+Math.round((1-n.factor)*100)+' %':'')});
   if(trace)rows.push({label:'Retour',value:traceText(trace)});
   if(state.halt)rows.push({label:'Halte de nuit',value:({camp:'Bivouac',fire:'Feu de camp',outpost:'Avant-poste',relay:'Relais'})[state.halt.kind]+(state.halt.slept>0?' · repos '+Math.floor(state.halt.slept/NIGHT.sleep*100)+' %':'')});
   return{summary,rows};
  }
  function actions(){
   if(!state.active)return[];
   const q=maintainQuote(),out=outside(),dark=night(),list=[];
   list.push({id:'maintain',label:'Entretenir le véhicule'+(q.cost&&Object.keys(q.cost).length?' · '+bagText(q.cost):''),description:'Remet l’usure à zéro. Payé au dépôt à D-17, dans le sac en région.',disabled:!q.ok,reason:q.reason||'',run:maintain});
   list.push(trace?{id:'recall-off',label:'Effacer le retour tracé',run:clearRecall}:{id:'recall',label:'Tracer le retour à D-17',description:'Le chemin le plus rapide selon l’état des routes. Le Commandant doit le faire lui-même.',disabled:!out,reason:out?'':'Le Commandant est à D-17.',run:recall,close:true});
   for(const h of halts())list.push({id:'halt-'+h.kind+'-'+h.id,label:'Dormir ici : '+h.name+' · '+metres(h.metres),description:'Restez-y '+NIGHT.sleep+' s de nuit pour être reposé au matin. La cité continue sans vous.',disabled:dark||h.chosen,reason:h.chosen?'Halte déjà choisie.':dark?'À choisir avant la nuit.':'',run:()=>chooseHalt(h.kind,h.id)});
   return list;
  }

  /* ---------- Dessin : lecture seule ---------- */
  function line(c,path,point){c.beginPath();path.forEach((p,i)=>{const q=point(p);if(i)c.lineTo(q.x,q.y);else c.moveTo(q.x,q.y);});c.stroke();}
  function moon(c,x,y){c.fillStyle='rgba(12,24,18,.86)';c.beginPath();c.arc(x,y,9,0,Math.PI*2);c.fill();c.strokeStyle=TRACE;c.lineWidth=2;c.beginPath();c.arc(x,y,5,Math.PI*.35,Math.PI*1.65);c.stroke();}
  function drawAtlas(c,cam,layers){
   if(!active()||!c||!cam?.screen||layers?.roads===false||g.frontier.world().unbounded&&!trace&&!state.halt)return;
   const point=p=>cam.screen(p.x,p.y);c.save();c.lineCap='round';
   for(const s of book().sections){
    if(share(s)===0&&!s.roads.some(r=>seenFacts().guarded.has(r.id)))continue;
    const kind=stateOf(s);if(kind==='unknown')continue;
    const a=point(s);if(a.x<-400||a.y<-400||a.x>cam.width+400||a.y>cam.height+400)continue;
    c.strokeStyle=COLORS[kind];c.lineWidth=kind==='known'?2:3;c.setLineDash?.(kind==='known'?[3,5]:[]);line(c,[s.roads[0].a,...s.roads.map(r=>r.b)],point);
   }
   c.setLineDash?.([8,6]);if(trace){c.strokeStyle=TRACE;c.lineWidth=2.5;line(c,trace.path,point);}c.setLineDash?.([]);
   if(state.halt){const q=point(state.halt);moon(c,q.x,q.y);}
   c.restore();
  }
  function drawRegion(){
   if(!outside()||g.state!=='playing'||!g.ctx||!trace&&!state.halt)return;
   const f=position(),s=g.frontier.scale(),c=g.ctx,W=g.width,H=g.height,point=p=>({x:W/2+(p.x-f.x)*s,y:H/2+(p.y-f.y)*s});
   c.save();c.setTransform?.(g.dpr||1,0,0,g.dpr||1,0,0);
   if(trace&&f.z===0){c.strokeStyle=TRACE;c.globalAlpha=.55;c.lineWidth=3;c.setLineDash?.([12,10]);line(c,trace.path,point);c.setLineDash?.([]);c.globalAlpha=1;}
   if(state.halt){const q=point(state.halt);if(q.x>0&&q.y>0&&q.x<W&&q.y<H)moon(c,q.x,q.y);}
   c.restore();
  }
  if(doc||root.document){
   const safe=fn=>{try{fn();}catch(error){/* le dessin ne doit jamais arrêter le jeu */}};
   const render=g.render;if(typeof render==='function')g.render=function(...args){const result=render.apply(g,args);safe(drawRegion);return result;};
   const A=root.DeadwallAtlasRender;
   if(A&&typeof A.render==='function'&&!A.__roads219){const base=A.render;A.__roads219=true;A.render=function(c,game,v,cam,layers,...rest){const result=base.call(this,c,game,v,cam,layers,...rest);if(game?.roads219)safe(()=>game.roads219.drawAtlas(c,cam,layers));return result;};}
  }

  const api=Object.freeze({active:()=>state.active,stateAt:(x,y)=>active()?stateAt(x,y):'off',sections:()=>active()?book().sections.map(describe):[],counts:()=>active()?counts():null,
   guarded:()=>active()?seenFacts().lines.map(l=>({id:l.id,name:l.name,metres:l.metres,path:l.path.map(p=>({x:p.x,y:p.y}))})):[],guide,
   driveFactor,needs,maintainQuote,maintain,roll,recall,recallInfo,clearRecall,halts,chooseHalt,halt:()=>state.halt?{...state.halt}:null,shelter,night,tick,overview,actions,drawAtlas,drawRegion,snapshot:()=>validate(state)});
  g.roads219=api;
  g.expansions.register({id:'roads219',title:'Routes et véhicules',overview,actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({STATES,NAMES,initial,fresh,validate,hasBit,setBit,wearFactor,install});root.DeadwallRoads219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL,root.document);
})(globalThis);
