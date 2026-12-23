// La marée à l'horizon (docs/GAME_BIBLE.md §8.6), première tranche : voir la horde venir.
// Une masse humaine compacte au bord de la carte : avant-garde de silhouettes, rangs serrés derrière.
// Présentation seulement : ce module lit le plan de vague, les fronts annoncés et la file d'entrée.
// Il ne crée ni infecté, ni dégât, ni tirage, ni horloge, et ne modifie aucune sauvegarde.
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DeadwallHordeHorizon217=api;
 if(root.document){
  const mount=()=>root.setTimeout(()=>{try{if(root.DEADWALL)api.install(root.DEADWALL,root.document);}catch(error){/* un affichage facultatif ne bloque jamais le jeu */}},0);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
})(globalThis,function(root){
 'use strict';
 const DIRECTIONS=Object.freeze(['north','east','south','west']);
 const LABELS=Object.freeze({north:'nord',east:'est',south:'sud',west:'ouest'});
 // Plafonds de dessin : le coût reste constant quel que soit l'effectif de la vague.
 // CAP borne les silhouettes entières (corps, jambes, bras) ; HEADS borne les têtes de rang, réduites à
 // une tête et une ligne d'épaules, qui forment l'épaisseur de la masse derrière l'avant-garde.
 const CAP=240,CAP_LOW=96,HEADS=1440,HEADS_LOW=192;
 // Géométrie de la bande de bord, en unités du monde (32 unités = 1 m) : une grille fixe d'emplacements.
 const SPACING=14,ROW_DEPTH=11.5,ROWS=14,EDGE=8,INSET=40,VEIL=34,VANGUARD=5,BAND=EDGE+ROWS*ROW_DEPTH+VEIL+8;
 const FULL_MASS=400,REFRESH_SECONDS=.25;
 // La caméra s'arrête au bord du monde : la bande passerait sous le HUD. La masse se tient donc à la
 // limite de la marge que le HUD cache quand la caméra est en butée, au plus à 12 m du bord.
 const CLEARANCE_MAX=384,CLEARANCE_RATE=260,NO_CLEARANCE=Object.freeze({north:0,east:0,south:0,west:0});
 // Rien n'est posé autour du Commandant ; le repère de bord tient dans une bande de l'écran.
 const PLAYER_CLEARING=68,CUE=56,CUE_MARGIN=22,SHADE_STEPS=14,CUE_STEPS=8;
 // Palette terre, acier, béton : vêtements sombres, têtes cendre. Rien de saturé.
 const BODY_TINTS=Object.freeze(['#1f231d','#2a2a21','#322d24','#252b29']),HEAD_TINTS=Object.freeze(['#49443a','#34322c']),BACK_TINTS=Object.freeze(['#181c17','#1f1f19','#24211b','#1b201f']);
 const CUE_LABELS=Object.freeze({north:'HORDE · NORD',east:'HORDE · EST',south:'HORDE · SUD',west:'HORDE · OUEST'});
 const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
 // O5 : côté de la carte de la cité de la partie `g` (repli : constante historique).
 const worldSize=g=>{const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null);return g?.local?.size||C?.WORLD_SIZE||4096;};
 function spawnCount(counts){
  const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null);
  if(C?.spawnCount)return C.spawnCount(counts||{});
  let total=0;for(const value of Object.values(counts||{}))total+=Math.max(0,Number(value)||0);return total;
 }
 // À partir de la vague 4, le directeur fait entrer la vague en trois échelons, chacun par un groupe de
 // fronts. Même lecture que le tableau de coordination : projection de la nuit sauvegardée, sans tirage.
 const echelonMemo=new WeakMap();
 function echelons(g,remaining,massed=0){
  const key=g.wave+':'+remaining+':'+massed,known=echelonMemo.get(g);if(known&&known.key===key)return known.value;
  let value=null;
  try{
   const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),saved=g.dayworks?.snapshot?.().night,night=massed&&saved?{...saved,emitted:Math.min(saved.total-1,saved.emitted+massed)}:saved;
   if(C?.Dayworks?.frontGroup&&night&&night.wave===g.wave&&night.total>0){
    const pattern=g.siege?.assaultPattern?.(),stage=Math.min(2,Math.floor(night.emitted*3/night.total)),pending=[];
    for(let index=stage;index<3;index++)for(const front of C.Dayworks.frontGroup(index===stage?night:{...night,emitted:Math.ceil(night.total*index/3)},pattern)||[])if(!pending.includes(front))pending.push(front);
    value={entering:(C.Dayworks.frontGroup(night,pattern)||[]).slice(),pending};
   }
  }catch(error){value=null;}
  echelonMemo.set(g,{key,value});return value;
 }
 // Terrain de génération 12 (O7) : la masse ne se tient que sur les côtés non clos, devant leurs entrées (tronçons du
 // bord joints au centre, `sides.<côté>.entries`, en cases). Carte plate : quatre côtés, tout le bord.
 const terrainSides=g=>{const s=g?.world?.terrain217?.sides;return s&&typeof s==='object'?s:null;};
 const openSide=(sides,front)=>!sides||Boolean(sides[front]&&sides[front].status!=='clos'&&sides[front].entries?.length);
 function entrySpans(g,front){
  const sides=terrainSides(g);if(!sides)return null;const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),T=C?.TILE||32;
  return (sides[front]?.entries||[]).map(e=>[e.from*T,e.to*T]);
 }
 // Ce qui reste à entrer. Le directeur tire le front de chaque arrivée au moment où elle entre :
 // la part de chaque front n'existe donc pas à l'avance, et cette lecture n'en invente pas.
 // Masses agrégées déjà sur la carte (src/horde-mass219.js) : comprises dans la file, dessinées à leur place et non au bord.
 const massesOf=g=>g?.hordeMass219?.masses?.()||[];
 function horizon(g){
  if(!g||(g.phase!=='warning'&&g.phase!=='assault'))return null;
  const sides=terrainSides(g),announced=[];for(const front of Array.isArray(g.fronts)?g.fronts:[])if(DIRECTIONS.includes(front)&&!announced.includes(front)&&openSide(sides,front))announced.push(front);
  let remaining=0;
  if(g.phase==='warning')remaining=Math.floor(Number(g.wavePlan?.total)||0);
  else{remaining=(Array.isArray(g.spawnQueue)?g.spawnQueue.length:0)+spawnCount(g.pendingSpawns);if(!announced.length){const first=DIRECTIONS.find(front=>openSide(sides,front));if(first)announced.push(first);}}
  if(!(remaining>0)||!announced.length)return null;
  const masses=g.phase==='assault'?massesOf(g):[],massed=masses.reduce((n,m)=>n+m.count,0),queued=remaining;remaining=Math.max(0,remaining-massed);
  // En assaut, un front dont tous les échelons sont passés ne recevra plus personne : sa masse s'efface.
  let fronts=announced,entering=g.phase==='assault'?announced:[];
  const plan=g.phase==='assault'?echelons(g,queued,massed):null;
  if(plan){const left=DIRECTIONS.filter(front=>plan.pending.includes(front)&&openSide(sides,front));if(left.length){fronts=announced.filter(front=>left.includes(front)).concat(left.filter(front=>!announced.includes(front)));entering=fronts.filter(front=>plan.entering.includes(front));}}
  if(!remaining)fronts=entering=[];
  return Object.freeze({phase:g.phase,wave:Math.max(1,Math.floor(Number(g.wave)||1)),fronts:Object.freeze(fronts.slice()),entering:Object.freeze(entering.slice()),remaining,total:Math.max(queued,Math.floor(Number(g.wavePlan?.total)||0)),perFront:null,...(massed?{masses:Object.freeze(masses)}:{})});
 }
 // Vague menée (src/abominations217.js) : le côté de la Meneuse, lu dans sa prévision, tant qu'elle mène.
 // Abattue, elle ne mène plus rien : aucun repère. Le point du bord est son poste, fonction de la graine.
 const WHERE=Object.freeze({north:'au nord',east:'à l’est',south:'au sud',west:'à l’ouest'});
 function leaderOf(g){
  let f=null;try{f=g?.abominations217?.forecast?.()||null;}catch(error){f=null;}
  if(!f||!DIRECTIONS.includes(f.side)||f.status==='slain'||f.status==='dispersed')return null;
  const A=root.DeadwallAbominations217||(typeof require==='function'?(()=>{try{return require('./abominations217.js');}catch(error){return null;}})():null);
  let along=worldSize(g)/2;
  try{const p=A?.post?.(g.world?.seed??0,f.wave,A.frameOf?.(g));if(p)along=f.side==='north'||f.side==='south'?p.x:p.y;}catch(error){/* repli : milieu du bord */}
  return Object.freeze({side:f.side,along,status:f.status,wave:f.wave});
 }
 function leaderSentence(leader){
  if(!leader)return '';
  return leader.status==='gathered'?' · vague menée : la Meneuse marche avec la horde '+WHERE[leader.side]:' · vague menée : Meneuse '+WHERE[leader.side]+', encore debout';
 }
 // Abomination du siège (src/abominations217.js, troisième tranche) : Comble-fossé ou Traîne-épave dans la horde.
 // Annoncée, elle n'a pas encore de côté ; entrée, son repère suit sa position le long du bord.
 function siegeOf(g){
  let m=null;try{m=g?.abominationsSiege217?.mark?.()||null;}catch(error){m=null;}
  return m&&typeof m.mark==='string'&&typeof m.name==='string'?m:null;
 }
 function siegeSentence(m){
  if(!m)return '';
  return ' · '+m.name+(DIRECTIONS.includes(m.side)?' dans la horde '+WHERE[m.side]:' annoncée dans la horde');
 }
 function sentence(state){
  if(!state)return '';
  const massed=(state.masses||[]).map(m=>m.count+' '+WHERE[m.front]).join(', ');
  return [state.remaining>0?'Horde en approche : '+state.fronts.map(front=>LABELS[front]).join(', ')+' — '+state.remaining+' contact'+(state.remaining>1?'s':'')+' restant à entrer':'',massed&&'En masse contre la cité : '+massed].filter(Boolean).join(' · ');
 }
 // Hachage entier déterministe : graine du monde, vague, front, colonne, rang.
 function seedOf(g){const text=String(g?.world?.seed??0);let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
 function hash(seed,wave,front,col,row,salt){
  let h=seed^Math.imul(wave+1,0x9e3779b1);
  h=Math.imul(h^(front+1),0x85ebca6b);h^=h>>>13;
  h=Math.imul(h^(col+1),0xc2b2ae35);h^=h>>>16;
  h=Math.imul(h^(row*31+salt+1),0x27d4eb2f);h^=h>>>15;
  h=Math.imul(h,0x165667b1);h^=h>>>13;
  return (h>>>0)/4294967296;
 }
 // Durée de l'alerte en cours : celle que le préavis gagné a fixée (src/tide219.js), sinon les dix secondes du moteur.
 const warningSpan=g=>Math.max(10,Number(g.tide219?.warningSpan?.())||0);
 // Épaisseur de la masse, de 0 à 1. Pendant l'alerte elle grossit à mesure que le préavis s'écoule.
 function mass(g,state){
  const size=clamp(Math.sqrt(state.remaining/FULL_MASS),0,1);
  if(state.phase!=='warning')return size;
  return size*clamp(1-(Number(g.phaseTime)||0)/warningSpan(g),.35,1);
 }
 // Profondeur occupée, en rangs : un à deux rangs pour une poignée de contacts, toute la bande pour une marée.
 function rowsOf(strength){return 1.2+strength*(ROWS-1.2);}
 // Part du bord occupée : une petite vague arrive par paquets serrés, une vague moyenne tient tout le bord.
 function coverOf(strength){return clamp(strength*3.4-.1,.14,1);}
 function budgetFor(g,wanted){
  const cap=g?.settings?.quality==='low'?CAP_LOW:CAP;
  return Number.isFinite(wanted)?clamp(Math.floor(wanted),0,cap):cap;
 }
 function headBudgetFor(g,wanted){
  const cap=g?.settings?.quality==='low'?HEADS_LOW:HEADS;
  return Number.isFinite(wanted)?clamp(Math.floor(wanted)*3,0,cap):cap;
 }
 // Bruit lissé le long du bord, de 0 à 1 : la foule se serre par paquets au lieu de s'aligner.
 function noise(seed,wave,front,col,scale,salt){
  const at=col/scale,base=Math.floor(at),t=at-base,k=t*t*(3-2*t),a=hash(seed,wave,front,base,97,salt),b=hash(seed,wave,front,base+1,97,salt);
  return a+(b-a)*k;
 }
 // Liste des figures à dessiner, sur une grille fixe d'emplacements. Chaque emplacement a ses seuils :
 // quand la file se vide, des figures disparaissent mais aucune ne change de place. Les rangs de tête
 // (`detail`) sont des silhouettes entières ; derrière eux, la masse se réduit à des têtes de rang.
 function silhouettes(g,options={}){
  const state=options.state===undefined?horizon(g):options.state;if(!state)return [];
  const size=worldSize(g),view=options.view||{left:0,top:0,right:size,bottom:size},inner=options.inner||view;
  const budget=budgetFor(g,options.budget),heads=headBudgetFor(g,options.budget);
  if(budget<=0)return [];
  const clear=options.clearance||NO_CLEARANCE,player=options.player||null;
  const strength=mass(g,state),depth=rowsOf(strength),gap=1-coverOf(strength),seed=seedOf(g),columns=Math.floor((size-INSET*2)/SPACING);
  const spans=[];
  for(const front of state.fronts){
   const horizontal=front==='north'||front==='south',offset=clamp(Number(clear[front])||0,0,CLEARANCE_MAX),reachable=offset+BAND;
   const near=front==='north'?view.top<=reachable:front==='south'?view.bottom>=size-reachable:front==='west'?view.left<=reachable:view.right>=size-reachable;
   if(!near)continue;
   // Seule la portion du bord réellement visible entre les panneaux reçoit des figures.
   const lo=Math.max(horizontal?view.left:view.top,horizontal?inner.left:inner.top),hi=Math.min(horizontal?view.right:view.bottom,horizontal?inner.right:inner.bottom);
   const first=clamp(Math.floor((lo-INSET)/SPACING)-1,0,columns),last=clamp(Math.ceil((hi-INSET)/SPACING)+1,0,columns);
   if(hi<=lo||last<first)continue;
   spans.push({front,first,last,offset});
  }
  if(!spans.length)return [];
  // Chaque front reçoit une part des deux plafonds proportionnelle à sa longueur visible.
  let length=0;for(const span of spans)length+=span.last-span.first+1;
  const list=[];
  for(const span of spans){
   const index=DIRECTIONS.indexOf(span.front),entries=entrySpans(g,span.front),cols=span.last-span.first+1,share=Math.max(1,Math.floor(budget*cols/length)),headShare=Math.floor(heads*cols/length);
   // Vue large : moins de rangs entiers et des têtes de rang espacées, pour tenir les deux plafonds.
   const van=clamp(Math.floor(share/(cols*.72)),1,VANGUARD),stride=Math.max(1,Math.ceil(cols*(ROWS-van)*.6/Math.max(1,headShare)));
   const fx=span.front==='west'?1:span.front==='east'?-1:0,fy=span.front==='north'?1:span.front==='south'?-1:0;
   let whole=0,simple=0;
   // De l'avant-garde vers le bord : le plafond des silhouettes entières sert d'abord les premiers rangs.
   // Le front de la masse ondule en lobes : chaque colonne a sa profondeur, fixée par le hachage.
   const packed=new Array(cols),local=new Array(cols);
   for(let i=0;i<cols;i++){
    const col=span.first+i,pack=clamp((noise(seed,state.wave,index,col,6,7)-gap)*5,0,1);
    packed[i]=pack*clamp(.52+.74*noise(seed,state.wave,index,col,5,9),0,1);local[i]=depth*(.62+.38*noise(seed,state.wave,index,col,11,8));
   }
   for(let row=ROWS-1;row>=0;row--){
    for(let col=span.first;col<=span.last;col++){
     const reach=local[col-span.first];if(row>=reach)continue;
     if(entries&&!entries.some(([a,b])=>INSET+col*SPACING>=a&&INSET+col*SPACING<=b))continue;
     // Densité croissante vers le bord : les rangs arrière sont pleins, l'avant-garde s'effiloche.
     const rel=row/reach,thin=rel<.5?.97:.97-(rel-.5)*1.26,wantsWhole=row>reach-van-1;
     if(row+hash(seed,state.wave,index,col,row,1)*.999>=reach||hash(seed,state.wave,index,col,row,0)>=thin*packed[col-span.first])continue;
     const detail=wantsWhole&&whole<share;
     if(!detail&&((col+row*((stride>>1)||1))%stride!==0||simple>=headShare))continue;
     const along=INSET+col*SPACING+(hash(seed,state.wave,index,col,row,2)-.5)*9,inward=span.offset+EDGE+row*ROW_DEPTH+(hash(seed,state.wave,index,col,row,3)-.5)*7;
     const x=fx>0?inward:fx<0?size-inward:along,y=fy>0?inward:fy<0?size-inward:along;
     if(player){const dx=x-player.x,dy=y-(player.y-8);if(dx*dx+dy*dy<PLAYER_CLEARING*PLAYER_CLEARING)continue;}
     if(detail)whole++;else simple++;
     // Tailles et teintes légèrement variées ; quelques silhouettes plus hautes, voûtées, ou bras tendus.
     const build=hash(seed,state.wave,index,col,row,4),trait=hash(seed,state.wave,index,col,row,5)*4,kind=trait%1;
     list.push({front:span.front,x,y,facing:fy>0?Math.PI/2:fy<0?-Math.PI/2:fx>0?0:Math.PI,scale:(.9+build*.24)*(kind<.07?1.2:1),sway:hash(seed,state.wave,index,col,row,6)*Math.PI*2,
      detail,tint:Math.floor(trait),shade:build*8%1<.6?0:1,hunch:kind>.82,reach:kind>=.07&&kind<.27,fx,fy,px:x,py:y,step:0});
    }
   }
  }
  return list;
 }
 // Foule des masses agrégées : même figure que la marée du bord, sur une grille fixe de l'emprise, rangée depuis la face. Les
 // premiers rangs sont des figures, dans les deux plafonds communs ; le reste est une tuile (`carpet`) : le coût ne suit pas l'effectif.
 function ranks(g,m,share){
  const flat=m.front==='north'||m.front==='south',low=m.front==='north'||m.front==='west',length=flat?m.w:m.h,depth=flat?m.h:m.w,half=Math.floor(length/2/SPACING),cols=2*half+1,rows=Math.max(1,Math.floor(depth/ROW_DEPTH));
  return{flat,sign:low?1:-1,half,rows,depth,middle:flat?m.x:m.y,face:flat?low?m.top+m.h:m.top:low?m.left+m.w:m.left,
   van:clamp(Math.floor(budgetFor(g)/share/cols),1,VANGUARD),drawn:Math.min(rows,Math.max(1,Math.floor(headBudgetFor(g)/share/cols)))};
 }
 function crowd(g,options={}){
  const state=options.state===undefined?horizon(g):options.state,masses=state?.masses||[],size=worldSize(g),view=options.view||{left:0,top:0,right:size,bottom:size},player=options.player||null,seed=seedOf(g),list=[];
  for(const m of masses){
   const index=DIRECTIONS.indexOf(m.front),q=ranks(g,m,masses.length),fx=q.flat?0:q.sign,fy=q.flat?q.sign:0;
   for(let row=0;row<q.drawn;row++)for(let col=-q.half;col<=q.half;col++){
    const r=salt=>hash(seed,state.wave,index,col+500,row+200,salt);if(r(0)>.94)continue;
    const along=q.middle+col*SPACING+(r(2)-.5)*9,back=q.face-q.sign*(row*ROW_DEPTH+r(3)*7),x=q.flat?along:back,y=q.flat?back:along;
    // Rien autour du Commandant.
    if(x<view.left||x>view.right||y<view.top||y>view.bottom+20||player&&(x-player.x)**2+(y-player.y+8)**2<PLAYER_CLEARING**2)continue;
    const build=r(4),trait=r(5)*4,kind=trait%1;
    list.push({front:m.front,x,y,facing:fy>0?Math.PI/2:fy<0?-Math.PI/2:fx>0?0:Math.PI,scale:(.9+build*.24)*(kind<.07?1.2:1),sway:r(6)*Math.PI*2,detail:row<q.van,tint:Math.floor(trait),shade:build*8%1<.6?0:1,hunch:kind>.82,reach:kind>=.07&&kind<.27,fx,fy,px:x,py:y,step:0});
   }
  }
  return list;
 }
 // Vue à la première personne de la citadelle : la même masse en volumes, en mètres. Trois rangs de blocs sombres coiffés d'une
 // ligne de têtes, échelonnés depuis le bord : vus d'en haut, leur profondeur compte plus que leur taille.
 // Chaque emplacement a ses seuils, comme les silhouettes. Lecture seule.
 const FPS_CAP=240,FPS_CAP_LOW=72,FPS_ROWS=Object.freeze([1.4,4.6,8.6]),FPS_BODY=Object.freeze([[.12,.13,.11],[.15,.14,.11],[.13,.15,.14]].map(Object.freeze)),FPS_HEAD=Object.freeze([.34,.32,.27]);
 function fpsBoxes(g,T){
  const state=horizon(g);if(!state)return [];
  const tile=(root.DeadwallCore||(typeof require==='function'?require('./core.js'):null))?.TILE||32,side=worldSize(g)/tile,seed=seedOf(g),strength=mass(g,state),cover=coverOf(strength),list=[];
  const cap=g.settings?.quality==='low'?FPS_CAP_LOW:FPS_CAP,masses=state.masses||[],share=masses.length&&state.fronts.length?cap/2:cap,budget=Math.floor(share/state.fronts.length/FPS_ROWS.length/2);
  // Masses agrégées : une nappe de corps au sol de sa face, et des têtes par groupes, de plus en plus serrées vers la face.
  for(const m of masses){
   const flat=m.front==='north'||m.front==='south',low=m.front==='north'||m.front==='west',index=DIRECTIONS.indexOf(m.front),x0=m.left/tile,y0=m.top/tile,w=m.w/tile,h=m.h/tile,length=flat?w:h,depth=flat?h:w;
   const ground=(x,y)=>T?T.elevation(g.world,x*tile,y*tile):0,cells=Math.max(1,Math.floor(share/masses.length)-1),cols=Math.max(1,Math.min(cells,Math.round(length/1.9))),rows=Math.max(1,Math.floor(cells/cols));
   list.push({box:{x:x0,y:y0,z:ground(x0+w/2,y0+h/2),w,h,d:1.3},tint:FPS_BODY[0]});
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const r=salt=>hash(seed,state.wave,index,col,row+80,salt),along=(col+.2+.6*r(1))*length/cols,back=clamp(((row+r(2))/rows)**1.6*depth,.3,depth),line=Math.min(1.5,length/cols),x=x0+(flat?along:low?w-back:back),y=y0+(flat?low?h-back:back:along),lw=flat?line:.5,lh=flat?.5:line;
    list.push({box:{x:x-lw/2,y:y-lh/2,z:ground(x,y)+1.3,w:lw,h:lh,d:.22+.24*r(3)},tint:FPS_HEAD});
   }
  }
  for(const front of state.fronts){
   const index=DIRECTIONS.indexOf(front),spans=entrySpans(g,front)?.map(e=>[e[0]/tile,e[1]/tile]),horizontal=front==='north'||front==='south',low=front==='north'||front==='west';
   // Sur terrain, tout le budget va à la portion ouverte du bord ; un bloc ne descend pas sous 0,9 m.
   const from=spans?Math.min(side-1,...spans.map(e=>e[0])):1,to=spans?Math.max(from,...spans.map(e=>e[1])):side-1,columns=Math.min(budget,Math.floor((to-from)/.9)),step=(to-from)/columns;
   for(let row=0;row<FPS_ROWS.length;row++)for(let col=0;col<columns;col++){
    const r=salt=>hash(seed,state.wave,index,col,row+40,salt),along=from+(col+.5)*step;
    if(r(0)>=cover*(row?strength**row:1)||spans&&!spans.some(([a,b])=>along>=a&&along<=b))continue;
    const w=step*(.72+.4*r(1)),d=.7+.5*r(2),top=1.32+.22*r(3),inward=FPS_ROWS[row]+(r(4)-.5)*1.6,across=low?inward:side-inward;
    const ground=y=>T?T.elevation(g.world,(horizontal?along:y)*tile,(horizontal?y:along)*tile):0,floor=ground(across);
    // Une falaise qui s'avance dans l'entrée ne porte personne : la masse reste au niveau du bord.
    if(floor>ground(low?.5:side-.5)+1)continue;
    const box=(length,depth,z,height)=>horizontal?{x:along-length/2,y:across-depth/2,z,w:length,h:depth,d:height}:{x:across-depth/2,y:along-length/2,z,w:depth,h:length,d:height};
    list.push({box:box(w,d,floor,top),tint:FPS_BODY[Math.floor(r(5)*FPS_BODY.length)]},{box:box(w*.82,d*.4,floor+top,.26),tint:FPS_HEAD});
   }
  }
  return list;
 }
 function nightOpacity(g){
  let base=0;
  try{base=g.nightwatch?.isBlackout?.()?1:clamp(1-(typeof g.daylight==='function'?g.daylight():1),0,1)*.72;if(typeof g.fieldcraft?.opacity==='function')base=g.fieldcraft.opacity(base);}catch(error){base=0;}
  return clamp(Number(base)||0,0,1);
 }
 function viewOf(g){
  const zoom=Number(g.camera?.zoom)||1,hw=g.width/zoom/2+24,hh=g.height/zoom/2+24;
  return {left:g.camera.x-hw,right:g.camera.x+hw,top:g.camera.y-hh,bottom:g.camera.y+hh};
 }
 // Cadre sûr du HUD, en pixels d'écran ; une mesure absente ou absurde revient au plein écran.
 function safeRect(g){
  let safe=null;try{safe=g.hud135?.safeFrame?.()||null;}catch(error){safe=null;}
  const pick=(value,fallback,lo,hi)=>Number.isFinite(value)?clamp(value,lo,hi):fallback;
  const rect={left:pick(safe?.left,0,0,g.width),top:pick(safe?.top,0,0,g.height),right:pick(safe?.right,g.width,0,g.width),bottom:pick(safe?.bottom,g.height,0,g.height),measured:!!safe};
  if(rect.right-rect.left<24){rect.left=0;rect.right=g.width;}
  if(rect.bottom-rect.top<24){rect.top=0;rect.bottom=g.height;}
  return rect;
 }
 // Marge cachée par le HUD quand la caméra est en butée, en unités du monde. Elle ne dépend pas de la
 // position de la caméra : la masse reste ancrée au monde et défile comme le terrain.
 function clearanceTarget(g,safe){
  const zoom=Number(g.camera.zoom)||1,part=value=>clamp(value/zoom,0,CLEARANCE_MAX);
  return {north:part(safe.top),south:part(g.height-safe.bottom),west:part(safe.left),east:part(g.width-safe.right)};
 }
 // Une notification qui s'ouvre déplace le cadre sûr : la masse glisse au lieu de sauter. Le pas se lit
 // dans le temps de jeu ; en animations réduites, en pause, ou sans image précédente, la marge est prise telle quelle.
 const eased=new WeakMap(),frames=new WeakMap();
 function clearanceOf(g,safe,still,time){
  const target=clearanceTarget(g,safe),known=eased.get(g),dt=known?time-known.time:-1;
  if(!known||still||!(dt>0)||dt>1){eased.set(g,{time,clear:target});return target;}
  const step=dt*CLEARANCE_RATE,next={};
  for(const front of DIRECTIONS){const gap=target[front]-known.clear[front];next[front]=Math.abs(gap)<=step?target[front]:known.clear[front]+Math.sign(gap)*step;}
  eased.set(g,{time,clear:next});return next;
 }
 function active(g){
  if(!g||g.state!=='playing'||g.gameOver||!g.camera||!(g.width>0)||!(g.height>0))return false;
  return !(g.frontier?.active?.()||g.player?.regionAbsent);
 }
 // Image courante : calculée une fois, lue par la passe au sol puis par la passe au-dessus de la nuit.
 // Les emplacements ne dépendent pas du temps : tant que la vue, la file et le Commandant ne bougent pas,
 // la liste est gardée et seul le mouvement est relu.
 function frameOf(g){
  if(!active(g))return null;
  const state=horizon(g);if(!state)return null;
  const zoom=Number(g.camera.zoom)||1,still=!!g.settings?.reducedMotion,time=Number(g.elapsed)||0,safe=safeRect(g),p=g.player;
  const leader=leaderOf(g),siege=siegeOf(g);
  const scene=[g.camera.x,g.camera.y,zoom,g.width,g.height,state.phase,state.wave,state.remaining,state.fronts.join(),state.masses?.map(m=>m.count+'@'+m.x.toFixed(1)+','+m.y.toFixed(1)).join()||'',g.phaseTime,safe.left,safe.right,safe.top,safe.bottom,p?.x,p?.y,g.settings?.quality,still,g.world?.seed,leader?leader.side+leader.along+leader.status:'',siege?siege.kind+siege.side:''].join(':');
  const known=frames.get(g);if(known&&known.time===time&&known.scene===scene)return known;
  const clear=clearanceOf(g,safe,still,time),layout=scene+':'+clear.north+':'+clear.east+':'+clear.south+':'+clear.west;
  let frame=known&&known.layout===layout?known:null;
  if(!frame){
   const view=viewOf(g),pad=30;
   const inner={left:(safe.left-pad-g.width/2)/zoom+g.camera.x,right:(safe.right+pad-g.width/2)/zoom+g.camera.x,top:(safe.top-pad-g.height/2)/zoom+g.camera.y,bottom:(safe.bottom+pad-g.height/2)/zoom+g.camera.y};
   const player=p&&Number.isFinite(p.x)&&Number.isFinite(p.y)?p:null,list=silhouettes(g,{state,view,inner,clearance:clear,player}).concat(crowd(g,{state,view,player}));
   // Du fond vers l'avant de l'écran : chaque rang recouvre celui qui est derrière lui.
   list.sort((a,b)=>a.y-b.y);
   const strength=mass(g,state);
   const spans=terrainSides(g)?Object.fromEntries(state.fronts.map(front=>{const e=entrySpans(g,front);return[front,e.length?[Math.min(...e.map(x=>x[0])),Math.max(...e.map(x=>x[1]))]:[0,0]];})):null;
   frame={game:g,layout,state,zoom,still,safe,clear,view,inner,list,strength,depth:rowsOf(strength),leader:null,size:worldSize(g),spans};
  }
  // Mouvement collectif : une houle lente le long de la masse et le pas de chacun, lus dans le temps de jeu.
  if(!still)for(const s of frame.list){
   const swell=Math.sin(time*.7+(s.fy?s.x:s.y)*.011)*2.2;s.step=Math.sin(time*2.1+s.sway);
   s.px=s.x+s.fx*swell+(s.fx?0:s.step*.6);s.py=s.y+s.fy*swell+(s.fy?0:s.step*.6);
  }
  frame.scene=scene;frame.time=time;frame.night=nightOpacity(g);frame.leader=leader&&state.fronts.includes(leader.side)?leader:null;
  frame.siege=siege&&state.fronts.includes(siege.side)&&Number.isFinite(siege.along)?siege:null;
  frames.set(g,frame);return frame;
 }
 const TAU=Math.PI*2;
 // Une figure, en deux aplats : le corps puis la tête. Une silhouette entière a un tronc, des jambes et
 // parfois des bras tendus ; une tête de rang se réduit à sa ligne d'épaules. Un aplat par figure coûte
 // moins qu'un grand chemin commun, et chaque rang recouvre proprement celui qui est derrière lui.
 function figure(ctx,s){
  const k=s.scale,x=s.px,y=s.py,w=(s.fy?8.4:5)*k,top=y-(s.hunch?15:17.5)*k;
  ctx.fillStyle=BODY_TINTS[s.tint];
  if(!s.detail){
   // Tête de rang : une ligne d'épaules et une tête en deux aplats croisés, sans chemin.
   const hx=x+s.fx*2.4*k,hy=top-2.2*k+s.fy*1.6*k,r=3.7*k;
   ctx.fillStyle=BACK_TINTS[s.tint];ctx.fillRect(x-w*.92,top+.8*k,w*1.84,6.2*k);
   ctx.fillStyle=HEAD_TINTS[s.shade];ctx.fillRect(hx-r*.86,hy-r*.86,r*1.72,r*1.72);
   return;
  }
  {
   const stride=s.step*1.5*k,hip=y-8*k;
   ctx.beginPath();
   ctx.moveTo(x-w,top+2.4*k);ctx.lineTo(x-w*.72,top);ctx.lineTo(x+w*.72,top);ctx.lineTo(x+w,top+2.4*k);ctx.lineTo(x+w*.78,hip);
   ctx.lineTo(x+w*.6+stride,y);ctx.lineTo(x+w*.12+stride,y);ctx.lineTo(x,y-5*k);ctx.lineTo(x-w*.12-stride,y);ctx.lineTo(x-w*.6-stride,y);ctx.lineTo(x-w*.78,hip);ctx.closePath();
   if(s.reach&&s.fy>=0){
    // Bras tendus vers la cité (de dos, le corps les cache) ; même sens de tracé que le corps.
    const arm=9*k,thick=2.6*k;
    if(s.fy){ctx.rect(x-w-.3*k,top+1.5*k,thick,arm);ctx.rect(x+w+.3*k-thick,top+1.5*k,thick,arm);}
    else ctx.rect(s.fx>0?x:x-w-arm,top+2*k,w+arm,thick);
   }
   ctx.fill();
  }
  const hx=x+s.fx*(s.hunch?4.6:2.4)*k,hy=top-2.2*k+s.fy*1.6*k;
  ctx.fillStyle=HEAD_TINTS[s.shade];ctx.beginPath();ctx.arc(hx,hy,3.9*k,0,TAU);ctx.fill();
 }
 // Rangs du fond d'une masse agrégée : une tuile de têtes serrées, peinte une fois par sens de marche puis recopiée sur la vue.
 const tiles=new Map(),TILE_W=SPACING*16,TILE_H=ROW_DEPTH*16;
 function tileOf(fx,fy){
  const key=fx+':'+fy;if(tiles.has(key))return tiles.get(key);
  const canvas=root.document?.createElement?.('canvas');let tile=null;
  if(canvas){canvas.width=TILE_W*2;canvas.height=TILE_H*2;const c=canvas.getContext?.('2d');
   if(c){c.scale?.(2,2);tile=canvas;for(let row=0;row<17;row++)for(let col=0;col<=16;col++){
    const r=salt=>hash(219,col%16,row%16,fx+2,fy+2,salt),x=col*SPACING+(r(2)-.5)*9,y=row*ROW_DEPTH+r(3)*7;
    if(r(0)<.94)figure(c,{px:x,py:y+6,fx,fy,scale:.9+r(4)*.24,tint:Math.floor(r(5)*4),shade:r(6)<.6?0:1,hunch:false,detail:false});}}}
  tiles.set(key,tile);return tile;
 }
 function carpet(ctx,f,m){
  const g=f.game,q=ranks(g,m,f.state.masses.length),skip=q.drawn*ROW_DEPTH;if(q.depth<=skip)return;
  const tile=tileOf(q.flat?0:q.sign,q.flat?q.sign:0),view=f.view;if(!tile||typeof ctx.drawImage!=='function')return;
  let {left,top}=m,right=m.left+m.w,bottom=m.top+m.h;if(m.front==='north')bottom-=skip;else if(m.front==='south')top+=skip;else if(m.front==='west')right-=skip;else left+=skip;
  // Grille attachée à la masse : la tuile avance avec elle.
  for(let y=top;y<bottom;y+=TILE_H)for(let x=left;x<right;x+=TILE_W){
   const w=Math.min(TILE_W,right-x),h=Math.min(TILE_H,bottom-y);if(x+w<view.left||x>view.right||y+h<view.top||y>view.bottom)continue;
   ctx.drawImage(tile,0,0,w*2,h*2,x,y,w,h);
  }
 }
 // Passe au sol, en coordonnées du monde : appelée dans la transformation de la scène, avant les corps,
 // les acteurs et les bâtiments. La masse passe donc sous tout ce qui se joue.
 function groundPass(ctx,f){
  const size=f.size??worldSize(),view=f.view,alpha=clamp(.08+.76*f.strength,0,.8);
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  for(const front of f.state.fronts){
   const horizontal=front==='north'||front==='south',low=front==='north'||front==='west',sign=low?1:-1,edge=low?0:size;
   const clear=f.clear[front],reach=clear+EDGE+f.depth*ROW_DEPTH,depth=reach-clear+10;
   const near=front==='north'?view.top<=reach+VEIL:front==='south'?view.bottom>=size-reach-VEIL:front==='west'?view.left<=reach+VEIL:view.right>=size-reach-VEIL;
   const cut=f.spans?.[front],lo=Math.max(0,horizontal?view.left:view.top,cut?cut[0]:0),hi=Math.min(size,horizontal?view.right:view.bottom,cut?cut[1]:size);if(!near||hi<=lo)continue;
   // Base sombre continue : un aplat depuis le bord du monde, marge cachée par le HUD comprise, puis
   // des paliers qui s'éteignent sous l'avant-garde. Des aplats coûtent bien moins qu'un dégradé.
   const solid=clear+depth*.3,fade=depth*.7/SHADE_STEPS;
   const bar=(from,span)=>{if(horizontal)ctx.fillRect(lo,low?from:size-from-span,hi-lo,span);else ctx.fillRect(low?from:size-from-span,lo,span,hi-lo);};
   ctx.fillStyle='rgba(10,13,11,'+alpha.toFixed(3)+')';bar(0,solid);
   for(let i=0;i<SHADE_STEPS;i++){const t=(i+.5)/SHADE_STEPS,level=t<.6?1-t*.83:.5*(1-t)/.4;ctx.fillStyle='rgba(10,13,11,'+(alpha*level).toFixed(3)+')';bar(solid+i*fade,fade);}
   // Voile de poussière soulevé devant la masse, sur la seule portion visible entre les panneaux.
   const from=reach-28,span=28+VEIL,dust=horizontal?ctx.createLinearGradient(0,edge+sign*from,0,edge+sign*(from+span)):ctx.createLinearGradient(edge+sign*from,0,edge+sign*(from+span),0);
   dust.addColorStop(0,'rgba(134,122,100,0)');dust.addColorStop(.42,'rgba(134,122,100,'+(.1+.1*f.strength).toFixed(3)+')');dust.addColorStop(1,'rgba(134,122,100,0)');ctx.fillStyle=dust;
   const dl=Math.max(lo,horizontal?f.inner.left:f.inner.top),dh=Math.min(hi,horizontal?f.inner.right:f.inner.bottom);
   if(dh>dl){if(horizontal)ctx.fillRect(dl,low?from:size-from-span,dh-dl,span);else ctx.fillRect(low?from:size-from-span,dl,span,dh-dl);}
  }
  // Sol sombre sous chaque masse agrégée, en trois aplats emboîtés.
  for(const m of f.state.masses||[])for(const pad of [10,4,-2]){ctx.fillStyle='rgba(10,13,11,.3)';ctx.fillRect(m.left-pad,m.top-pad,m.w+2*pad,m.h+2*pad);}
  for(const m of f.state.masses||[])carpet(ctx,f,m);
  for(const s of f.list)figure(ctx,s);
  leaderMark(ctx,f);
  siegeMark(ctx,f);
 }
 // Repère de l'abomination du siège, à sa position le long du bord, devant la masse. Lecture seule.
 function siegeMark(ctx,f){
  const m=f.siege;if(!m||typeof ctx.arc!=='function')return false;
  const size=worldSize(),low=m.side==='north'||m.side==='west',inward=f.clear[m.side]+EDGE+f.depth*ROW_DEPTH+16,at=low?inward:size-inward;
  const x=m.side==='north'||m.side==='south'?m.along:at,y=m.side==='north'||m.side==='south'?at:m.along;
  ctx.save();
  try{
   ctx.globalAlpha=1;ctx.strokeStyle='rgba(196,186,156,.75)';ctx.lineWidth=1.2;ctx.setLineDash?.([3,4]);ctx.beginPath();ctx.arc(x,y,12,0,TAU);ctx.stroke();ctx.setLineDash?.([]);
   ctx.fillStyle='rgba(196,186,156,.85)';ctx.font='9px sans-serif';ctx.textAlign='center';ctx.fillText?.(m.mark,x,y-17);
  }finally{ctx.restore();}
  return true;
 }
 // Repère sobre de la Meneuse : un cercle fin en pointillé, posé juste devant la masse, à son poste. Lecture seule.
 function leaderMark(ctx,f){
  const l=f.leader;if(!l||typeof ctx.arc!=='function')return false;
  const size=f.size??worldSize(),low=l.side==='north'||l.side==='west',inward=f.clear[l.side]+EDGE+f.depth*ROW_DEPTH+16,at=low?inward:size-inward;
  const x=l.side==='north'||l.side==='south'?l.along:at,y=l.side==='north'||l.side==='south'?at:l.along;
  ctx.save();
  try{
   ctx.globalAlpha=1;ctx.strokeStyle='rgba(214,201,160,.75)';ctx.lineWidth=1.2;ctx.setLineDash?.([4,5]);ctx.beginPath();ctx.arc(x,y,12,0,TAU);ctx.stroke();ctx.setLineDash?.([]);
   ctx.fillStyle='rgba(214,201,160,.85)';ctx.font='9px sans-serif';ctx.textAlign='center';ctx.fillText?.('MENEUSE',x,y-17);
  }finally{ctx.restore();}
  return true;
 }
 function worldTransform(ctx,g,zoom){
  ctx.translate(g.width/2+(g.frameShake?.x||0),g.height/2+(g.frameShake?.y||0));ctx.scale(zoom,zoom);ctx.translate(-g.camera.x,-g.camera.y);
 }
 // Passe au-dessus du masque de nuit : un liseré froid sur les têtes, puis le repère de bord.
 function overlayPass(ctx,g,f){
  const zoom=f.zoom;
  if(f.night>.05&&f.list.length){
   ctx.save();
   try{
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;worldTransform(ctx,g,zoom);
    // Un reflet froid sur chaque tête, et la tête entière pour l'avant-garde : la marée se devine
    // sans rouvrir le masque de nuit.
    const glint='rgba(150,166,160,'+(.1+.26*f.night).toFixed(3)+')',skull='rgba(118,132,128,'+(.08+.14*f.night).toFixed(3)+')';
    for(const s of f.list){
     const k=s.scale,top=s.py-(s.hunch?15:17.5)*k,hx=s.px+s.fx*(s.hunch?4.6:2.4)*k,hy=top-2.2*k+s.fy*1.6*k;
     if(s.detail){ctx.fillStyle=skull;ctx.beginPath();ctx.arc(hx,hy,3.9*k,0,TAU);ctx.fill();}
     ctx.fillStyle=glint;ctx.fillRect(hx-2.6*k,hy-3.4*k,5.2*k,1.5*k);
    }
   }finally{ctx.restore();}
  }
  cuePass(ctx,g,f);
 }
 // Repère de bord : quand la masse d'un front est hors champ ou sous le HUD, une bande d'ombre et un
 // libellé court tiennent le long du bord visible du cadre sûr. Ni flèche, ni couleur vive.
 function cuePass(ctx,g,f){
  const size=worldSize(g),zoom=f.zoom,safe=f.safe,margin=safe.measured?CUE_MARGIN:0,compact=g.width<=720,depth=compact?40:CUE;
  const sx=x=>(x-g.camera.x)*zoom+g.width/2,sy=y=>(y-g.camera.y)*zoom+g.height/2;
  let drawn=0;
  for(const front of f.state.fronts){
   const lead=f.clear[front]+EDGE+f.depth*ROW_DEPTH;
   // Largeur de masse visible à l'intérieur du cadre sûr, en pixels.
   const inside=front==='north'?sy(lead)-safe.top:front==='south'?safe.bottom-sy(size-lead):front==='west'?sx(lead)-safe.left:safe.right-sx(size-lead);
   const alpha=clamp(1-inside/28,0,1);if(alpha<=.02)continue;
   const horizontal=front==='north'||front==='south',low=front==='north'||front==='west';
   const edge=horizontal?(low?Math.max(0,safe.top-margin):Math.min(g.height,safe.bottom+margin)):(low?Math.max(0,safe.left-margin):Math.min(g.width,safe.right+margin));
   const lo=horizontal?safe.left:safe.top,hi=horizontal?safe.right:safe.bottom,sign=low?1:-1;
   ctx.save();
   try{
    ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
    // Ombre par paliers, depuis le bord de l'écran : elle passe sous le HUD et n'a aucune arête visible.
    const reach=low?edge:(horizontal?g.height:g.width)-edge,step=depth/CUE_STEPS,length=horizontal?g.width:g.height;
    const bar=(from,span,level)=>{ctx.fillStyle='rgba(8,10,9,'+(level*alpha).toFixed(3)+')';const at=low?from:(horizontal?g.height:g.width)-from-span;if(horizontal)ctx.fillRect(0,at,length,span);else ctx.fillRect(at,0,span,length);};
    bar(0,reach,.6);for(let i=0;i<CUE_STEPS;i++)bar(reach+i*step,step,.6*(1-(i+.5)/CUE_STEPS));
    // Le libellé se pose à côté de l'emplacement des flèches de menace, sans les recouvrir.
    const middle=(lo+hi)/2,tx=horizontal?middle:edge+sign*(margin+3),ty=horizontal?edge+sign*(margin+15):middle+30;
    ctx.font='bold '+(compact?10:11)+'px Bahnschrift,sans-serif';ctx.textBaseline='middle';ctx.textAlign=horizontal?'center':low?'left':'right';
    if('letterSpacing' in ctx)ctx.letterSpacing='1.5px';
    const label=CUE_LABELS[front]+(f.leader?.side===front?' · MENEUSE':'')+(f.siege?.side===front?' · '+f.siege.mark:''),ox=horizontal?30+ctx.measureText(label).width/2:0;
    ctx.fillStyle='rgba(8,10,9,'+(.8*alpha).toFixed(3)+')';ctx.fillText(label,tx+ox+1,ty+1);
    ctx.fillStyle='rgba(224,212,184,'+(.88*alpha).toFixed(3)+')';ctx.fillText(label,tx+ox,ty);
   }finally{ctx.restore();}
   drawn++;
  }
  return drawn;
 }
 // Peintre complet, pour une image isolée : passe au sol puis passe au-dessus de la nuit.
 function paint(ctx,g){
  if(!ctx)return 0;
  const f=frameOf(g);if(!f)return 0;
  ctx.save();
  try{worldTransform(ctx,g,f.zoom);groundPass(ctx,f);}finally{ctx.restore();}
  overlayPass(ctx,g,f);
  return f.list.length;
 }
 function install(g,doc){
  if(!g||g.hordeHorizon217)return false;
  let line=null,clock=-Infinity,shown='';
  function attach(){
   if(line||!doc?.getElementById||typeof doc.createElement!=='function')return line;
   const box=doc.getElementById('siegeReadout');if(!box)return null;
   const card=doc.getElementById('siegeReadoutSignature')||box;
   const node=doc.createElement('p');node.id='hordeHorizonLine';node.className='siege-readout-effect horde-horizon-line';node.hidden=true;
   if(typeof card.appendChild!=='function')return null;
   card.appendChild(node);line=node;return line;
  }
  function render(){
   const node=attach();if(!node)return false;
   const state=g.state==='playing'?horizon(g):null,text=state?sentence(state)+leaderSentence(leaderOf(g))+siegeSentence(siegeOf(g)):'';
   if(text!==shown){shown=text;node.textContent=text;}
   node.hidden=!text;return !!text;
  }
  // Deux points d'accroche : le sol de la scène (sous les corps, les acteurs et les bâtiments) pour la
  // masse, puis la nuit (au-dessus du masque) pour le liseré et le repère. Sans peintre de sol, la nuit
  // porte l'image entière.
  const drawGround=g.drawGround,drawNight=g.drawNight,layered=typeof drawGround==='function';
  if(layered)g.drawGround=function(...args){
   const result=drawGround.apply(this,args);
   // Seule la scène locale du canvas principal reçoit la masse, pas les plans ni les projections.
   if(args[0]&&(!g.ctx||args[0]===g.ctx)&&!args[1]?.homeProjection){const f=frameOf(g);if(f){args[0].save();try{groundPass(args[0],f);}finally{args[0].restore();}}}
   return result;
  };
  if(typeof drawNight==='function')g.drawNight=function(...args){
   const result=drawNight.apply(this,args);
   if(!layered)paint(args[0],g);else if(args[0]){const f=frameOf(g);if(f)overlayPass(args[0],g,f);}
   return result;
  };
  const updateUI=g.updateUI;
  if(typeof updateUI==='function')g.updateUI=function(...args){const result=updateUI.apply(this,args);const now=Number(g.elapsed)||0;if(now<clock||now-clock>=REFRESH_SECONDS||g.state!=='playing'){clock=now;render();}return result;};
  for(const name of ['startNew','restoreSave']){const old=g[name];if(typeof old!=='function')continue;g[name]=function(...args){const result=old.apply(this,args);clock=-Infinity;render();return result;};}
  g.hordeHorizon217=Object.freeze({render,horizon:()=>horizon(g),silhouettes:options=>silhouettes(g,options),paint:ctx=>paint(ctx,g),sentence:()=>sentence(horizon(g)),leader:()=>leaderOf(g),siege:()=>siegeOf(g)});
  render();return true;
 }
 return Object.freeze({install,horizon,sentence,leaderOf,leaderSentence,siegeOf,siegeSentence,silhouettes,crowd,fpsBoxes,paint,limits:Object.freeze({fps:FPS_CAP,fpsLow:FPS_CAP_LOW,cap:CAP,capLow:CAP_LOW,heads:HEADS,headsLow:HEADS_LOW,band:BAND,clearance:CLEARANCE_MAX,clearing:PLAYER_CLEARING,cue:CUE+CUE_MARGIN})});
});
