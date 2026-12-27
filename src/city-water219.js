/* Suite de l'eau de cité (docs/GAME_BIBLE.md §7.3 et §8.5), nouvelles campagnes seulement.
   - Une seule unité : citernes, seau, abreuvoirs et tonneaux sont comptés ensemble ; le seau se verse dans les citernes.
   - Débouchés : après la population, les soins puis les cultures puisent dans les mêmes citernes. Mal servis, les soins
     ralentissent et le rendement des cultures baisse. Aucune eau n'est créée par ces usages.
   - Puits : un chantier décidé au dépôt, qui verse ensuite dans les citernes sans courant ni carburant. Il a une place choisie sur
     la carte ; la horde peut l'abattre (src/great-works219.js lit `targets()`), il se relève au dépôt. Les puits d'une sauvegarde
     antérieure (`wells` sans `sites`) versent toujours, sans place ni risque, tant que le joueur ne leur en donne pas une.
   - Réseau, campagnes neuves (`network`) : loin de tout point d'eau debout, soins et cultures ne reçoivent que la moitié de leur eau.
   - Élevage : des bidons remplis aux citernes partent dans le véhicule et se vident dans un abreuvoir (src/husbandry191.js).
   - Eau par la route (K37) : les mêmes bidons se remplissent à une berge d'eau douce et se vident dans les citernes, au dépôt.
   - Rupture (K37, `leaks`) : un point d'eau détruit fuit, puis laisse une tache ; un trait le relie aux bâtiments qu'il ne sert plus.
     Tout se lit dans l'état du réseau : la fuite ne retire ni n'ajoute d'eau.
   - Présentation : puits, citernes et château d'eau montrent leur niveau réel, avec l'eau de src/water-surface219.js.
   - Départs : faute d'ouvrier disponible, d'autres habitants partent (règle lue par src/city-water215.js).
   - Loi « Rationnement de l'eau » : quand des cultures produisent, elle se paie en rendement (src/city-laws217.js).
   Un autre module (saisons) peut fournir un facteur sur l'apport des puits et sur les besoins : `seasonal(fn)`. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.CityWater219Rules,W=C.CityWater215Rules;
 const NOTICE_CALM=20,KEYS=['version','active','wells','dig','supplied'],LATE=['network','sites','tank','leaks'],LEAKS={well:'Puits',cistern:'Citerne',tower:'Château d’eau'},MAX_SUPPLIED=1e9,MAX_WELLS=Math.max(...R.well.caps);
 const TILE=C.TILE,SIZE=R.well.size,STAGES=['up','dig','down'],MODES={dig:'cityWater219:dig',settle:'cityWater219:settle'},UNIT=C.CityGeometry202.presentation.projectedHeightUnitsPerMetre;
 const START=C.tierLabel(W.startAge);
 function initial(){return{version:1,active:false,wells:0,dig:0,supplied:0};}
 // Campagne neuve : les puits ont tous une place, le réseau compte.
 const fresh=()=>({...initial(),active:true,network:true});
 const span=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max;
 const exact=(v,keys)=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const tally=(sites,stage)=>(sites||[]).filter(s=>s.stage===stage).length;
 // Places des puits, réseau et bidons : absents d'une sauvegarde antérieure, donc facultatifs. `wells` reste le nombre de puits
 // qui versent, avec ou sans place ; un puits détruit n'y est plus mais garde sa place.
 function validLate(raw){
  const {sites,tank}=raw,tiles=C.LOCAL_MAP217.tiles;
  if(Object.hasOwn(raw,'network')&&raw.network!==true)return false;
  if(Object.hasOwn(raw,'tank')&&(!exact(tank,['vehicle','water'])||!Number.isInteger(tank.vehicle)||tank.vehicle<1||!(tank.water>0)||!span(tank.water,R.haul.capacity)))return false;
  if(Object.hasOwn(raw,'leaks')){
   const edge=C.LOCAL_MAP217.size;
   if(!Array.isArray(raw.leaks)||!raw.leaks.length||raw.leaks.length>R.leak.max||raw.leaks.some(l=>!exact(l,['kind','left','top','right','bottom','seconds'])||!Object.hasOwn(LEAKS,l.kind)||![l.left,l.top,l.right,l.bottom].every(n=>span(n,edge))||!(l.right>l.left)||!(l.bottom>l.top)||!span(l.seconds,R.leak.seconds)))return false;
  }
  if(!Object.hasOwn(raw,'sites'))return true;
  if(!Array.isArray(sites)||!sites.length||sites.length>MAX_WELLS)return false;
  for(const s of sites){
   if(!exact(s,['gx','gy','stage','hits'])||![s.gx,s.gy].every(n=>Number.isInteger(n)&&n>=1&&n+SIZE<tiles)||!STAGES.includes(s.stage)||!span(s.hits,R.well.health)||s.hits===R.well.health||s.stage==='down'&&s.hits>0)return false;
   if(sites.some(o=>o!==s&&Math.abs(o.gx-s.gx)<SIZE&&Math.abs(o.gy-s.gy)<SIZE))return false;
  }
  const digging=tally(sites,'dig');
  return tally(sites,'up')<=raw.wells&&digging<=1&&!(digging&&!(raw.dig>0))&&raw.wells+tally(sites,'down')+(raw.dig>0?1:0)<=MAX_WELLS;
 }
 function validate(raw){
  if(raw===undefined)return initial();
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||typeof raw.active!=='boolean'||KEYS.some(k=>!Object.hasOwn(raw,k))||Object.keys(raw).some(k=>!KEYS.includes(k)&&!LATE.includes(k))
   ||!Number.isInteger(raw.wells)||raw.wells<0||raw.wells>MAX_WELLS||!span(raw.dig,R.well.digSeconds)||!span(raw.supplied,MAX_SUPPLIED)
   ||raw.dig>0&&raw.wells>=MAX_WELLS||!raw.active&&(raw.wells>0||raw.dig>0||raw.supplied>0||LATE.some(k=>Object.hasOwn(raw,k)))||!validLate(raw))throw Error('Suite de l’eau de cité 219 invalide.');
  return{version:1,active:raw.active,wells:raw.wells,dig:raw.dig,supplied:raw.supplied,...(raw.network?{network:true}:{}),
   ...(raw.sites?{sites:raw.sites.map(({gx,gy,stage,hits})=>({gx,gy,stage,hits}))}:{}),...(raw.tank?{tank:{vehicle:raw.tank.vehicle,water:raw.tank.water}}:{}),
   ...(raw.leaks?{leaks:raw.leaks.map(({kind,left,top,right,bottom,seconds})=>({kind,left,top,right,bottom,seconds}))}:{})};
 }
 // Puits permis à cet âge. Aucun avant l'âge où l'eau devient un besoin.
 function wellCap(age){
  if(!Number.isInteger(age)||age<0)throw Error('Âge de cité invalide.');
  return age<W.startAge?0:R.well.caps[Math.min(age-W.startAge,R.well.caps.length-1)];
 }
 // Le n-ième puits (compté à partir de zéro) coûte n+1 fois le prix de base.
 function wellCost(built){
  if(!Number.isInteger(built)||built<0||built>=MAX_WELLS)throw Error('Rang de puits invalide.');
  return Object.fromEntries(Object.entries(R.well.cost).map(([key,n])=>[key,n*(built+1)]));
 }
 // Effet d'un usage servi à `ratio` (0 à 1) : plein à 1, `floor` à 0.
 function served(ratio,floor){const r=Number.isFinite(ratio)?Math.max(0,Math.min(1,ratio)):1;return floor+(1-floor)*r;}
 const clampFactor=v=>typeof v==='number'&&Number.isFinite(v)?Math.max(R.factorRange[0],Math.min(R.factorRange[1],v)):1;
 const live=b=>Boolean(b&&!b.dead&&b.health>0);
 const amount=n=>(Math.round(n*10)/10).toLocaleString('fr-FR'),percent=n=>Math.round(n*100)+' %';
 // ——— Dessin ——— Lecture seule : `L` vient de src/water-surface219.js (ciel, gel, pluie), sinon rien n'est peint dans la cuve.
 const TAU=Math.PI*2,oval=(c,x,y,rx,ry,a=0,b=TAU)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,a,b);},rough=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v);};
 const STONE=['#8d8778','#7b7567','#9a9484','#716b5e','#857f70'];
 // Maçonnerie de la margelle : `rows` assises en arc, joints décalés d'un rang sur l'autre.
 function curb(c,cx,by,rx,ry,rows,seed,broken=false){
  for(let k=0;k<rows;k++){const y=by-k*6;
   for(let i=0;i<9;i++){
    const a=Math.PI*(i+(k%2)*.5)/9.5+.02,b=a+Math.PI/9.5-.035;if(broken&&rough(i+k*9,seed)<.34+k*.22)continue;
    c.fillStyle=STONE[Math.floor(rough(i+k*9,seed+3)*STONE.length)];c.beginPath();c.ellipse(cx,y,rx,ry,0,a,b);c.ellipse(cx,y-5.4,rx,ry,0,b,a,true);c.closePath();c.fill();
    // Ombre du côté opposé à la lumière des planches peintes (haut gauche).
    c.fillStyle='rgba(18,15,11,'+(.08+.34*(1-(a+b)/2/Math.PI)).toFixed(2)+')';c.fill();
   }
  }
 }
 function plaque(c,x,y,text,color='#e9d9af'){
  if(typeof c.fillText!=='function')return;
  c.font='600 9px system-ui,sans-serif';c.textAlign='center';c.textBaseline='top';const w=text.length*5.4+10;c.fillStyle='rgba(16,14,11,.8)';c.fillRect(x-w/2,y,w,13);c.fillStyle=color;c.fillText(text,x,y+2);
 }
 // `v` : emprise en pixels, étape, avancement, coups reçus (0 à 1) et niveau de la nappe.
 function paintWell(c,v,L,Water){
  const cx=(v.left+v.right)/2,by=v.bottom-16,seed=v.seed,rx=24,ry=11.5,up=v.stage==='up',rows=up?3:v.stage==='dig'?Math.floor(v.progress*3.99):2,top=by-rows*6;
  c.lineCap='round';
  // Dallage et ombre portée.
  c.fillStyle='rgba(14,12,9,.4)';oval(c,cx+5,by+4,35,15);c.fill();c.fillStyle=up?'#5d574a':'#54452f';oval(c,cx,by+2,32,14);c.fill();
  for(let i=0;i<16;i++){const a=i/16*TAU,q=.86+.1*rough(i,seed);c.fillStyle=up?STONE[i%5]:'#6a583c';c.globalAlpha=.75;oval(c,cx+Math.cos(a)*32*q,by+2+Math.sin(a)*14*q,4.4+2*rough(i,seed+1),2.3);c.fill();}
  c.globalAlpha=1;
  if(v.stage==='dig')for(const [x,y,a,b]of[[-26,3,13,8],[-19,-2,10,7],[25,7,9,5]]){c.fillStyle='#4a3a25';oval(c,cx+x,by+y,a,b);c.fill();c.fillStyle='#775f3e';oval(c,cx+x-1.5,by+y-2,a*.72,b*.6);c.fill();}
  if(rows){curb(c,cx,by,rx,ry,rows,seed,v.stage==='down');if(v.stage!=='down'){c.fillStyle='#aaa493';oval(c,cx,top,rx,ry);c.fill();c.strokeStyle='rgba(40,34,26,.55)';c.lineWidth=.8;for(let i=0;i<13;i++){const a=i/13*TAU+.1;c.beginPath();c.moveTo(cx+Math.cos(a)*18,top+Math.sin(a)*8.6);c.lineTo(cx+Math.cos(a)*rx,top+Math.sin(a)*ry);c.stroke();}}}
  // Le trou, puis la nappe à son niveau : plus elle est basse, plus la paroi se voit.
  const mouth=v.stage==='down'?by-2:top;c.fillStyle='#12100c';oval(c,cx,mouth,18,8.6);c.fill();
  if(up&&L&&Water){const drop=1.5+(1-v.level)*11;c.save();oval(c,cx,mouth,18,8.6);c.clip();c.fillStyle='#3d392f';oval(c,cx,mouth-1.5,18,8.6);c.fill();c.fillStyle='rgba(10,9,7,'+(.25+.5*(1-v.level)).toFixed(2)+')';c.fillRect(cx-18,mouth-9,36,18);Water.basin(c,cx,mouth+drop,18,8.6,L,seed);c.restore();}
  if(up){
   // Portique, treuil, seau et toit de tôle.
   for(const x of[-24,20]){c.fillStyle='#4a3826';c.fillRect(cx+x,top-31,4,34);c.fillStyle='#7a6042';c.fillRect(cx+x,top-31,1.6,34);}
   c.strokeStyle='#2c2118';c.lineWidth=5;c.beginPath();c.moveTo(cx-21,top-20);c.lineTo(cx+21,top-20);c.stroke();c.strokeStyle='#80664a';c.lineWidth=2.6;c.beginPath();c.moveTo(cx-21,top-20.8);c.lineTo(cx+21,top-20.8);c.stroke();
   c.strokeStyle='#3c3a36';c.lineWidth=2;c.beginPath();c.moveTo(cx+24,top-20);c.lineTo(cx+29,top-20);c.lineTo(cx+29,top-12);c.stroke();
   c.strokeStyle='#c2b38b';c.lineWidth=1;for(let i=-2;i<3;i++){c.beginPath();c.moveTo(cx+i*2.2-1,top-23);c.lineTo(cx+i*2.2+1,top-18);c.stroke();}c.beginPath();c.moveTo(cx,top-18);c.lineTo(cx,top-12);c.stroke();
   c.fillStyle='#4d5552';c.fillRect(cx-4,top-12,8,7);c.fillStyle='#7f8985';c.fillRect(cx-4,top-12,2.6,7);
   c.fillStyle='#3a2a1f';c.beginPath();c.moveTo(cx-33,top-29);c.lineTo(cx+33,top-29);c.lineTo(cx+26,top-45);c.lineTo(cx-26,top-45);c.closePath();c.fill();
   for(let i=0;i<11;i++){const a=(i+.08)/11,b=(i+.86)/11;c.fillStyle=['#8a5a3c','#7a6a5c','#94694a','#6f6358'][Math.floor(rough(i,seed+7)*4)];c.beginPath();c.moveTo(cx-33+66*a,top-30);c.lineTo(cx-33+66*b,top-30);c.lineTo(cx-26+52*b,top-45);c.lineTo(cx-26+52*a,top-45);c.closePath();c.fill();}
   c.fillStyle='rgba(255,236,200,.16)';c.fillRect(cx-26,top-46,52,2);
   if(L?.frozen){c.fillStyle='rgba(240,246,249,.92)';c.beginPath();c.moveTo(cx-27,top-41);for(let i=0;i<=9;i++)c.lineTo(cx-27+i*6,top-37+3.4*rough(i,seed+5));c.lineTo(cx+26,top-47);c.lineTo(cx-26,top-47);c.closePath();c.fill();}
  }else if(v.stage==='dig'){
   c.strokeStyle='#6d5436';c.lineWidth=3;for(const [x,y]of[[-25,4],[25,4],[4,-11]]){c.beginPath();c.moveTo(cx+x,by+y);c.lineTo(cx,by-52);c.stroke();}
   c.strokeStyle='#c2b38b';c.lineWidth=1;c.beginPath();c.moveTo(cx,by-50);c.lineTo(cx,mouth-9);c.stroke();c.fillStyle='#5b625e';c.fillRect(cx-4,mouth-10,8,8);
   plaque(c,cx,v.bottom+2,'PUITS · CHANTIER '+Math.floor(v.progress*100)+' %');
  }else{
   for(let i=0;i<9;i++){c.fillStyle=STONE[i%5];oval(c,cx-30+rough(i,seed+9)*60,by-4+rough(i,seed+11)*17,3+3*rough(i,seed),2.4);c.fill();}
   for(const [x,y,X,Y,w]of[[-28,-4,16,-13,4.5],[-4,8,27,-7,4],[6,-3,21,9,3.4]]){c.strokeStyle='#241a12';c.lineWidth=w+1.6;c.beginPath();c.moveTo(cx+x,by+y+1);c.lineTo(cx+X,by+Y+1);c.stroke();c.strokeStyle='#6b5137';c.lineWidth=w;c.beginPath();c.moveTo(cx+x,by+y);c.lineTo(cx+X,by+Y);c.stroke();}
   plaque(c,cx,v.bottom+2,'PUITS DÉTRUIT','#f0a184');
  }
  if(v.wear>0){c.fillStyle='#3a1511';c.fillRect(cx-28,v.bottom-1,56,4);c.fillStyle='#d6604a';c.fillRect(cx-28,v.bottom-1,56*(1-v.wear),4);}
 }
 // Bâtiment trop loin de tout point d'eau : goutte barrée au-dessus de lui.
 function paintDry(c,x,y){
  c.fillStyle='rgba(16,14,11,.82)';oval(c,x,y,10,10);c.fill();c.fillStyle='#e0a24c';c.beginPath();c.moveTo(x,y-7);c.quadraticCurveTo(x+7,y+1,x,y+6);c.quadraticCurveTo(x-7,y+1,x,y-7);c.fill();c.strokeStyle='#16110b';c.lineWidth=3;c.beginPath();c.moveTo(x-6,y-6);c.lineTo(x+6,y+6);c.stroke();c.strokeStyle='#f3dfb4';c.lineWidth=1.4;c.stroke();
 }
 // Rupture : flaque qui s'étend tant que la conduite fuit, puis tache sèche. Traits ambre vers les bâtiments que ce point ne sert plus.
 const spread=l=>.35+.65*(1-l.seconds/R.leak.seconds);
 function paintLeak(c,l,L,time){
  const cx=(l.left+l.right)/2,cy=(l.top+l.bottom)/2,seed=Math.round(l.left+l.top*3),wet=l.seconds>0,rx=(l.right-l.left)/2+R.leak.radius*TILE*spread(l),ry=(l.bottom-l.top)/2+R.leak.radius*TILE*spread(l)*.8;
  const pool=k=>{c.beginPath();for(let i=0;i<=22;i++){const a=i/22*TAU,q=k*(.8+.2*rough(i%22,seed));c.lineTo(cx+Math.cos(a)*rx*q,cy+Math.sin(a)*ry*q);}c.closePath();c.fill();};
  c.fillStyle='rgba(38,30,20,'+(wet?.42:.3)+')';pool(1);
  if(wet){
   const frozen=L?.frozen;c.fillStyle=frozen?'rgba(214,228,233,.62)':'rgba(70,104,112,.62)';pool(.86);c.fillStyle=frozen?'rgba(240,247,249,.5)':'rgba(150,186,194,.3)';pool(.5);
   // Deux filets sortent de la conduite rompue, au pied de l'ouvrage.
   if(!frozen)for(const s of[-1,1])for(let i=0;i<4;i++){const u=((time*1.6+i/4+(s>0?.13:0))%1+1)%1;c.fillStyle='rgba(206,228,232,'+(.8*(1-u)).toFixed(2)+')';oval(c,cx+s*((l.right-l.left)/2-4+22*u),l.bottom-6-26*u*(1-u),2.6-1.2*u,2-.8*u);c.fill();}
  }
  c.strokeStyle='rgba(224,162,76,.85)';c.lineWidth=2;c.setLineDash?.([7,6]);for(const b of l.dry){c.beginPath();c.moveTo(cx,cy);c.lineTo(b.x,b.y);c.stroke();}c.setLineDash?.([]);
 }
 // Château d'eau debout : jauge sur sa cuve, givre du toit par gel. `t` : son volume (`silhouettes`, src/great-works219.js).
 function paintTower(c,t,level,L,Water){
  const x=(t.left+t.right)/2;
  if(L.frozen){const w=t.right-t.left;for(const [k,o]of[[1,.4],[.93,.5],[.8,.6]]){c.fillStyle='rgba(238,245,248,'+o+')';oval(c,x,(t.top+t.bottom)/2-t.height-7,w*.55*k,w*.21*k);c.fill();}}
  Water.gauge(c,x-7,t.bottom-t.height+9,14,58,level,L);
 }
 // Dessins de la vue de cité, chacun avec sa profondeur : puits, château d'eau, ruptures, bâtiments trop loin de l'eau. Même
 // liste chez l'hôte et chez l'invité (src/coop-views218.js) ; `inside(emprise, hauteur)` écarte ce qui sort du cadre.
 function scenery({wells=[],leaks=[],tower=null,level=0,dry=[]},L,time,inside=()=>true){
  const out=[],Water=root.DeadwallWaterSurface219||null,push=(id,depth,paint)=>out.push({id,depth,draw:c=>{c.save();try{paint(c);}catch(error){/* affichage facultatif */}finally{c.restore();}}});
  wells.forEach((v,i)=>{if(inside(v,40))push('well'+i,v.bottom,c=>paintWell(c,v,L,Water));});
  if(tower?.done&&L&&Water&&inside(tower,tower.height))push('tower',tower.bottom+.01,c=>paintTower(c,tower,level,L,Water));
  // Au sol, sous tout le reste ; ses traits peuvent sortir loin de la flaque.
  leaks.forEach((l,i)=>push('leak'+i,l.top-R.leak.radius*TILE,c=>paintLeak(c,l,L,time)));
  for(const b of dry)if(inside(b,30))push('dry'+b.id,b.bottom+.02,c=>paintDry(c,b.x,b.top-12));
  return out;
 }
 // Ce que lit la vue à la première personne. Le château d'eau n'a pas de réserve à lui : il montre celle des citernes qu'il remplit.
 function volumes(L,{wells,leaks,cisterns,tower,level}){
  return{tone:root.DeadwallWaterSurface219.tone(L),frozen:L.frozen,leaks,wells,tanks:[...cisterns.map(({b,level})=>({left:b.left,top:b.top,right:b.right,bottom:b.bottom,owner:b,level,low:.4,high:C.CityGeometry202.structureHeight(b.def,b.geometryVersion202??0)-.3,out:0,wide:.6})),
   ...(tower?.done?[{left:tower.left,top:tower.top,right:tower.right,bottom:tower.bottom,level,low:tower.levels[1]/UNIT+.8,high:tower.levels[2]/UNIT-.8,out:.25,wide:.9}]:[])]};
 }
 // Vue à la première personne : boîtes en mètres (une case = un mètre), sur le relief. Puits, jauges des citernes et du château
 // d'eau. Niveaux et teintes par crans : le décor fixe n'est pas renvoyé à la carte graphique à chaque image.
 function fpsBoxes(g,T){
  const out=[],world=g?.world,W=g?.cityWater219?.waterView?.();if(!world||!W)return out;
  const add=(x,y,z,w,h,d,tint)=>{if(w>0&&h>0&&d>0)out.push({box:{x,y,z,w,h,d},tint});},step=v=>Math.round(v*24)/24,wet=W.tone.map(step);
  const floor=(x,y)=>T?T.elevation(world,x*TILE,y*TILE):0,DARK=[.10,.12,.12],WOOD=[.34,.28,.21],ROCK=[.50,.48,.42],RUST=[.35,.28,.23];
  for(const s of W.wells){
   const x=s.left/TILE,y=s.top/TILE,base=Math.min(floor(x+.1,y+.1),floor(x+SIZE-.1,y+.1),floor(x+.1,y+SIZE-.1),floor(x+SIZE-.1,y+SIZE-.1)),at=(a,b,z,w,h,d,t)=>add(x+a,y+b,base+z,w,h,d,t);
   at(0,0,0,SIZE,SIZE,.1,s.stage==='up'?[.40,.38,.33]:[.34,.27,.18]);
   const high=s.stage==='up'?.95:s.stage==='dig'?.2+.7*step(s.progress):.35;
   for(const [a,b,w,h,k]of[[.25,.25,1.5,.3,1],[.25,1.45,1.5,.3,.8],[.25,.55,.3,.9,1],[1.45,.55,.3,.9,s.stage==='down'?.2:1]])at(a,b,.1,w,h,high*k,ROCK);
   if(s.stage==='up'){
    at(.55,.55,.1,.9,.9,.1+.6*step(s.level),wet);
    for(const a of[.28,1.6])at(a,.94,1.05,.12,.12,1.35,WOOD);at(.4,.95,1.8,1.2,.1,.1,WOOD);at(.88,.88,1.15,.24,.24,.28,[.32,.35,.34]);
    at(.05,.35,2.4,1.9,1.3,.12,RUST);at(.05,.65,2.52,1.9,.7,.08,W.frozen?[.86,.89,.91]:RUST.map(c=>c*1.15));
   }else if(s.stage==='dig')for(const [a,b]of[[.05,.05],[1.85,.05],[.05,1.85],[1.85,1.85]])at(a,b,.1,.1,.1,2,WOOD);
   else{at(.1,.9,.1,1.7,.14,.14,WOOD);at(1.2,.2,.1,.4,.5,.25,ROCK);}
  }
  // Flaque d'une rupture : deux dalles minces en croix, par crans.
  for(const l of W.leaks||[]){
   const x=(l.left+l.right)/2/TILE,y=(l.top+l.bottom)/2/TILE,k=R.leak.radius*step(spread(l)),w=(l.right-l.left)/TILE/2+k,h=(l.bottom-l.top)/TILE/2+k*.8,tint=!l.seconds?[.24,.20,.14]:W.frozen?[.80,.86,.89]:wet;
   add(x-w,y-h*.7,floor(x,y)+.02,w*2,h*1.4,.04,tint);add(x-w*.7,y-h,floor(x,y)+.02,w*1.4,h*2,.05,tint);
  }
  // Jauge sur les quatre faces : fond sombre, colonne d'eau, surface claire ou glace.
  for(const t of W.tanks){
   const x=t.left/TILE,y=t.top/TILE,w=(t.right-t.left)/TILE,h=(t.bottom-t.top)/TILE,base=(T?T.siteFloor?.(world,t.owner)??floor(x+w/2,y+h/2):0)+t.low,size=t.high-t.low,full=step(t.level)*(size-.16),e=t.out,k=t.wide;
   for(const [a,b,p,q]of[[w/2-k/2,-e-.05,k,.05],[w/2-k/2,h+e,k,.05],[-e-.05,h/2-k/2,.05,k],[w+e,h/2-k/2,.05,k]]){
    add(x+a,y+b,base,p,q,size,DARK);const X=x+a+(p>q?.08:a<0?-.03:0),Y=y+b+(p>q?(b<0?-.03:0):.08),P=p>q?p-.16:.08,Q=p>q?.08:q-.16;
    add(X,Y,base+.08,P,Q,full,wet);if(full>0)add(X,Y,base+.08+full,P,Q,.06,W.frozen?[.92,.95,.97]:[.72,.86,.90]);
   }
  }
  return out;
 }
 function install(g){
  if(g.cityWater219)return g.cityWater219;if(!g.expansions)throw Error('Installer les opérations avant la suite de l’eau de cité.');
  let state=initial(),cropRatio=1,careRatio=1,season=null,short=false,calm=0;
  const active=()=>state.active,age=()=>g.tier?.id||0;
  // Les usages suivent le besoin de la population : même campagne, même âge de départ.
  const needed=()=>active()&&Boolean(g.cityWater215?.needed?.());
  const law=()=>{const f=g.cityLaws217?.waterFactor?.();return f>0&&f<=1?f:1;};
  function factors(){
   if(!season)return{source:1,need:1};
   try{const f=season()||{};return{source:clampFactor(f.source),need:clampFactor(f.need)};}catch(error){return{source:1,need:1};}
  }
  const working=b=>live(b)&&b.completed&&!b.siegeOffline&&!b.territoryOffline&&!b.dayOffline&&!(b.def.production&&g.cityLaws219?.halted?.())&&!(b.gridOffline&&!g.powerGrid?.hasProduction?.(b.id));
  const buildings=()=>g.world?.buildings?[...g.world.buildings.values()]:[];
  const isCrop=b=>b?.def?.production?.food>0;
  // Une culture ne compte que si elle produit réellement : mêmes conditions que le pas d'économie (src/game.js,
  // `economyTick`) — courant, intrants et place en stock. Arrêtée, elle ne boit pas et ne paie aucun rendement.
  function producing(b){
   if(g.seasons219?.yieldFactor?.(b,'food')===0)return false;
   const grid=Boolean(g.powerGrid?.hasProduction?.(b.id));
   const power=b.def.powerUse?(b.powered?1:(b.powerShare||0)*(g.hasResearch?.('grid')?.7:.35)):1;
   if(power<=.05&&!grid)return false;
   return(g.vertical175?.productionPlans?.(b)||[b.def]).some(plan=>plan.production?.food>0&&C.productionFraction(g.resources,plan.production,plan.consumes,g.storage,1)>0);
  }
  const crops=()=>buildings().filter(b=>working(b)&&isCrop(b)&&producing(b));
  const careSites=()=>buildings().filter(b=>working(b)&&b.powered&&(b.type==='clinic'||b.def?.medicalRadius>0));
  // Réseau : un point d'eau debout à portée sert pleinement ; plus loin, seule une part de l'eau arrive. Relu à chaque pas.
  const box=s=>({left:s.gx*TILE,top:s.gy*TILE,right:(s.gx+SIZE)*TILE,bottom:(s.gy+SIZE)*TILE});
  const gap=(a,b)=>Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))/TILE;
  const tower=()=>g.greatWorks219?.silhouettes?.().find(v=>v.id==='waterTower')||null;
  let sources=null,shares=new Map();
  function points(){
   if(!sources){const t=tower();sources=[...buildings().filter(b=>b.type==='fireCistern'&&live(b)&&b.completed),...sites().filter(s=>s.stage==='up').map(box),...(t?.done?[t]:[])];}
   return sources;
  }
  const near=r=>points().some(p=>gap(p,r)<=R.network.reach);
  function share(b){
   if(!state.network||!b)return 1;
   if(!shares.has(b.id))shares.set(b.id,near(b)?1:R.network.share);
   return shares.get(b.id);
  }
  const reread=()=>{sources=null;shares.clear();};
  const remote=()=>needed()?[...careSites(),...buildings().filter(b=>working(b)&&isCrop(b))].filter(b=>share(b)<1):[];
  // Bâtiments que ce point d'eau servait et qu'aucun autre ne sert.
  const dried=l=>state.network?remote().filter(b=>gap(l,b)<=R.network.reach):[];
  const leaks=()=>(state.leaks||[]).map(l=>({...l,dry:dried(l)}));
  function rupture(kind,{left,top,right,bottom}){
   if(!active()||!Object.hasOwn(LEAKS,kind))return false;
   const l={kind,left,top,right,bottom,seconds:R.leak.seconds};
   state.leaks=[...(state.leaks||[]),l].slice(-R.leak.max);reread();
   const hit=dried(l);if(hit.length)g.notify?.('Rupture du réseau d’eau : '+hit.length+' bâtiment'+(hit.length>1?'s':'')+' à demi-eau, faute d’un autre point d’eau à portée : '+names(hit)+'.','danger');
   return true;
  }
  const names=list=>[...new Set(list.map(b=>b.def.name))].join(', ');
  // La trace s'efface une fois sèche si plus rien n'en dépend, ou dès qu'un point d'eau debout reprend la place.
  function drain(dt){
   if(!state.leaks)return;
   for(const l of state.leaks)l.seconds=Math.max(0,l.seconds-dt);
   const left=state.leaks.filter(l=>!points().some(p=>p.left<l.right&&l.left<p.right&&p.top<l.bottom&&l.top<p.bottom)&&(l.seconds>0||dried(l).length));
   if(left.length)state.leaks=left;else delete state.leaks;
  }
  // Besoins par seconde, loi, saison et réseau compris.
  function needs(){
   if(!needed())return{care:0,crops:0};
   const f=factors();
   return{care:careSites().reduce((n,b)=>n+share(b),0)*R.care.perSecond*f.need,crops:crops().reduce((n,b)=>n+b.def.production.food*share(b),0)*R.crops.perFood*law()*f.need};
  }
  const rationOnCrops=()=>needed()&&law()<1&&crops().length>0;
  function rationPrice(){
   if(!active()||!g.cityWater215?.active?.())return null;
   const drop='rendement des cultures −'+percent(1-R.crops.rationYield),morale='moral −'+amount(C.CityLaws217Rules.waterRation.moraleDrain*60)+' par minute';
   return crops().length?drop+' ('+morale+' si plus aucune culture ne produit)':morale+' ('+drop+' à la place, dès qu’une culture produit)';
  }
  function yieldFactor(b,key){
   if(key!=='food'||!isCrop(b)||!needed())return 1;
   return served(cropRatio*share(b),R.crops.dryYield)*(law()<1?R.crops.rationYield:1);
  }
  const careFactor=b=>needed()?served(careRatio*share(b),R.care.dryFactor):1;
  const wellFlow=()=>state.wells*R.well.perSecond*factors().source;
  function draw(need){
   if(!(need>0))return 1;
   const drawn=g.siege?.drawCityWater215?.(need)||0;return Math.max(0,Math.min(1,drawn/need));
  }
  const ticking=dt=>active()&&dt>0&&Number.isFinite(dt)&&g.state==='playing'&&!g.gameOver;
  // Avant le pas d'économie : le chantier avance et les puits versent, pour que la population (src/city-water215.js)
  // boive leur eau la première, même citernes vides.
  function supply(dt){
   if(!ticking(dt))return;
   reread();bind();
   if(g.phase!=='warning'&&g.phase!=='assault')for(const s of sites())s.hits=0;
   if(state.tank&&!carrier()){g.notify?.('Véhicule perdu : '+amount(state.tank.water)+' d’eau perdue avec ses bidons.','danger');delete state.tank;}
   if(state.dig>0){
    state.dig=Math.max(0,state.dig-dt);
    if(!(state.dig>0)){const s=sites().find(s=>s.stage==='dig');if(s)s.stage='up';reread();state.wells=Math.min(MAX_WELLS,state.wells+1);g.notify?.('Puits en service : il verse dans les citernes, sans courant ni carburant.','good');g.refreshMetrics?.(true);}
   }
   drain(dt);
   if(state.wells>0){const stored=g.siege?.supplyCityWater219?.(wellFlow()*dt)||0;if(stored>0)state.supplied=Math.min(MAX_SUPPLIED,state.supplied+stored);}
  }
  // Après le pas d'économie : les usages.
  function tick(dt){
   if(!ticking(dt))return;
   if(!needed()){cropRatio=1;careRatio=1;short=false;calm=0;return;}
   // La population a déjà puisé (src/city-water215.js) ; viennent les soins, puis les cultures.
   const n=needs();
   careRatio=draw(n.care*dt);cropRatio=draw(n.crops*dt);
   // Une annonce au manque, une au retour durable : une réserve qui oscille ne répète rien.
   if(careRatio<1||cropRatio<1){calm=0;if(!short){short=true;g.notify?.('Eau de cité : '+[careRatio<1?'les soins ralentissent':'',cropRatio<1?'le rendement des cultures baisse':''].filter(Boolean).join(' ; ')+', faute d’eau.','danger');}}
   else if(short){calm+=dt;if(calm>=NOTICE_CALM){short=false;calm=0;g.notify?.('Eau de cité : soins et cultures sont de nouveau servis.','good');}}
  }
  const DEPOT='Décidez-le au dépôt de D-17, à pied et les mains libres.';
  function hands(){
   const p=g.frontier?.position?.();
   return Boolean(g.expansions.canAct()&&!g.expansions.busy('cityWater219')&&!(g.player.reload>0)&&!g.selectedBuild&&!g.fieldcraft?.context?.().mounted&&!p?.active&&!g.expeditions?.driving?.());
  }
  const atDepot=()=>{const core=g.core?.();return Boolean(hands()&&core&&g.workerCanWorkAt(g.player,core,W.activationReach));};
  function digQuote(){
   if(!active())return{ok:false,reason:'Cette campagne ne suit pas la suite de l’eau de cité.'};
   const cap=wellCap(age());
   if(!cap)return{ok:false,reason:'Les puits viendront à l’âge '+START+'.'};
   if(state.dig>0)return{ok:false,reason:'Un puits est déjà en chantier : encore '+C.formatTime(state.dig)+'.'};
   const fallen=tally(state.sites,'down');
   if(fallen&&state.wells+fallen>=cap)return{ok:false,reason:'Relevez d’abord le puits détruit : à cet âge, la cité ne tient que '+cap+' puits.'};
   if(state.wells>=cap)return{ok:false,reason:state.wells>=MAX_WELLS?'La cité a tous ses puits.':'À cet âge, la cité ne tient que '+cap+' puits.'};
   if(!atDepot())return{ok:false,reason:DEPOT};
   return pay(wellCost(state.wells+fallen));
  }
  const pay=cost=>C.canAfford(g.resources,cost)?{ok:true,cost}:{ok:false,reason:'Il faut '+C.resourceText(cost)+' au dépôt.'};
  // Place d'un puits : un carré de cases réservé par ce module, comme l'emprise d'un grand ouvrage (src/great-works217.js). La
  // lecture d'emplacement du monde et ses enveloppes jugent chaque case ; aucun ouvrage ne s'y pose ensuite.
  const sites=()=>state.sites||[];
  let bound=null;
  function bind(){
   const w=g.world;if(!w||bound===w||typeof w.placement!=='function')return;bound=w;
   const place=w.placement.bind(w);
   w.placement=(def,gx,gy,rotation=0,...rest)=>{
    const result=place(def,gx,gy,rotation,...rest);if(!result.valid||!state.sites)return result;
    const d=def?.id&&Object.hasOwn(C.BUILDINGS,def.id)&&typeof w.definition==='function'?w.definition(def.id)||def:def,[a,b]=Array.isArray(d?.size)?d.size:[1,1],[width,height]=Math.abs(rotation)%2===1?[b,a]:[a,b];
    return state.sites.some(s=>gx<s.gx+SIZE&&s.gx<gx+width&&gy<s.gy+SIZE&&s.gy<gy+height)?{valid:false,reason:'Emprise d’un puits'}:result;
   };
  }
  function siteQuote(gx,gy){
   const core=g.core?.();if(!core||!Number.isInteger(gx)||!Number.isInteger(gy))return{ok:false,reason:'Case illisible.'};
   bind();
   if(Math.max(Math.abs((gx+SIZE/2)*TILE-core.x),Math.abs((gy+SIZE/2)*TILE-core.y))>R.well.reach*TILE)return{ok:false,reason:'Hors de l’emprise de la cité'};
   for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){const check=g.world.placement(C.BUILDINGS.perimeterLight,gx+x,gy+y,0);if(!check.valid)return{ok:false,reason:check.reason||'Emplacement occupé'};}
   return{ok:true};
  }
  // Première place libre autour du dépôt, du plus près au plus loin : sert quand aucune case n'est donnée.
  function freeSpot(){
   const core=g.core?.();if(!core)return null;const cx=C.grid(core.x),cy=C.grid(core.y);
   for(let r=5;r<=R.well.reach;r++)for(let k=-r;k<=r;k++)for(const [x,y]of[[k,r],[k,-r],[r,k],[-r,k]])if(siteQuote(cx+x,cy+y).ok)return{gx:cx+x,gy:cy+y};
   return null;
  }
  // Pose d'un puits neuf (`dig`, payé) ou d'un puits d'avant (`settle`, gratuit) à la case donnée.
  function plant(q,gx,gy,stage){
   if(!q.ok)return q;
   const at=gx===undefined?freeSpot():{gx,gy},s=at?siteQuote(at.gx,at.gy):{ok:false,reason:'Aucune place libre pour un puits.'};if(!s.ok)return s;
   if(q.cost)C.spend(g.resources,q.cost);
   state.sites=[...sites(),{gx:at.gx,gy:at.gy,stage,hits:0}];reread();return{ok:true};
  }
  function settleQuote(){
   if(!active()||state.wells<=tally(state.sites,'up'))return{ok:false,reason:'Tous les puits ont déjà leur place.'};
   return atDepot()?{ok:true}:{ok:false,reason:DEPOT};
  }
  function settle(gx,gy){
   const r=plant(settleQuote(),gx,gy,'up');if(!r.ok)return r;
   g.notify?.('Puits situé sur la carte : il verse comme avant.','good');g.audio?.build?.();g.save?.(false);return r;
  }
  function rebuildQuote(){
   if(!active()||!tally(state.sites,'down'))return{ok:false,reason:'Aucun puits détruit.'};
   if(state.dig>0)return{ok:false,reason:'Un puits est déjà en chantier : encore '+C.formatTime(state.dig)+'.'};
   if(!atDepot())return{ok:false,reason:DEPOT};
   return pay(wellCost(0));
  }
  function rebuild(){
   const q=rebuildQuote();if(!q.ok)return q;
   C.spend(g.resources,q.cost);sites().find(s=>s.stage==='down').stage='dig';state.dig=R.well.digSeconds;
   g.notify?.('Puits en reconstruction : en service dans '+C.formatTime(R.well.digSeconds)+'.');g.audio?.build?.();g.save?.(false);return{ok:true};
  }
  // Ouvrage du monde : la horde le frappe pendant l'assaut avec la règle des grands ouvrages.
  function strike(s,damage){
   const first=!(s.hits>0);s.hits+=damage;
   if(s.hits<R.well.health){if(first)g.notify?.('Puits attaqué par la horde.','danger');return true;}
   const pouring=s.stage==='up';if(pouring)state.wells--;else state.dig=0;
   s.hits=0;s.stage='down';reread();
   g.notify?.(pouring?'Puits détruit : il ne verse plus. Relevez-le au dépôt.':'Chantier de puits détruit : à relever au dépôt.','danger');if(pouring)rupture('well',box(s));g.refreshMetrics?.(true);return false;
  }
  const targets=()=>active()?sites().filter(s=>s.stage!=='down').map((s,i)=>({id:'well'+i,...box(s),hit:damage=>strike(s,damage)})):[];
  // Geste de pose du catalogue : aperçu sous le curseur, clic pour poser, Échap pour renoncer.
  function choose(mode){
   const q=mode==='dig'?digQuote():settleQuote();if(!q.ok)return q;
   g.rallyPlacement=false;g.selectedBuild=MODES[mode];g.wallStart=null;g.wallPreview=[];g.selectBuilding?.(null);g.refreshBuildMenu?.(true);
   return{ok:true,message:'Choisissez la place du puits sur la carte ; Échap pour renoncer.'};
  }
  const posing=type=>type===MODES.dig?'dig':type===MODES.settle?'settle':null;
  // ——— Bidons du véhicule ———
  const carrier=()=>{const v=g.expeditions?.car?.();return v&&v.health>0&&(!state.tank||v.id===state.tank.vehicle)?v:null;};
  const tankRoom=()=>Math.max(0,Math.min(R.haul.capacity,(g.worldEvolution?.vehicleProfile?.().cargo||0)*R.haul.trunk)-(state.tank?.water||0));
  const haul=()=>active()&&carrier()?{vehicle:carrier().id,water:state.tank?.water||0,room:tankRoom(),reach:R.haul.reach,seconds:R.haul.seconds,fillSeconds:R.haul.fillSeconds}:null;
  // Berge d'eau douce : src/husbandry191.js juge la place, la distance et la durée. Rend la quantité puisée.
  function fillCans(){
   const n=haul()?tankRoom():0;if(!(n>0))return 0;
   state.tank={vehicle:carrier().id,water:Math.min(R.haul.capacity,(state.tank?.water||0)+n)};return n;
  }
  const parked=()=>{const v=carrier(),e=g.expeditions?.entity?.();return Boolean(v&&!v.driving&&e&&Math.hypot(e.x-g.player.x,e.y-g.player.y)<=R.haul.near+(e.radius||0)&&atDepot());};
  const PARK='Garez le véhicule au dépôt et tenez-vous entre les deux, à pied et les mains libres.';
  // Bidons versés dans les citernes : ce qui n'y entre pas reste dans le véhicule.
  function emptyQuote(){
   if(!active())return{ok:false,reason:'Cette campagne ne suit pas la suite de l’eau de cité.'};
   const water=haul()?.water||0;if(!(water>0))return{ok:false,reason:'Les bidons du véhicule sont vides.'};
   if(!parked())return{ok:false,reason:PARK};
   const r=reserve(),n=Math.min(water,r.capacity-r.water);
   return n>1e-9?{ok:true,amount:n}:{ok:false,reason:r.tanks?'Les citernes sont pleines.':'Aucune citerne où verser.'};
  }
  function empty(){
   const q=emptyQuote();if(!q.ok)return q;
   const n=unload(g.siege?.supplyCityWater219?.(q.amount)||0);if(!(n>0))return{ok:false,reason:'Transfert interrompu : aucune eau versée.'};
   g.notify?.('Bidons vidés dans les citernes : '+amount(n)+' d’eau.','good');g.audio?.ui?.();g.save?.(false);return{ok:true,amount:n};
  }
  function loadQuote(){
   if(!active())return{ok:false,reason:'Cette campagne ne suit pas la suite de l’eau de cité.'};
   const v=carrier();if(!v)return{ok:false,reason:'Il faut un véhicule en état.'};
   if(!parked())return{ok:false,reason:PARK};
   const n=Math.min(tankRoom(),reserve().water);
   return n>0?{ok:true,amount:n}:{ok:false,reason:tankRoom()>0?'Les citernes sont vides.':'Les bidons sont pleins.'};
  }
  function load(){
   const q=loadQuote();if(!q.ok)return q;
   const n=g.siege?.drawCityWater215?.(q.amount)||0;if(!(n>0))return{ok:false,reason:'Transfert interrompu : aucune eau chargée.'};
   state.tank={vehicle:carrier().id,water:Math.min(R.haul.capacity,(state.tank?.water||0)+n)};
   g.notify?.('Bidons remplis aux citernes : '+amount(n)+' d’eau dans le véhicule.','good');g.audio?.ui?.();g.save?.(false);return{ok:true,amount:n};
  }
  // Versement dans un abreuvoir : src/husbandry191.js juge la place, la distance et la durée. Rend la quantité retirée des bidons.
  function unload(room){
   const n=haul()&&room>0?Math.min(room,state.tank?.water||0):0;if(!(n>0))return 0;
   const left=state.tank.water-n;if(left>0)state.tank={...state.tank,water:left};else delete state.tank;return n;
  }
  function dig(gx,gy){
   const q=digQuote(),r=plant(q,gx,gy,'dig');if(!r.ok)return r;
   state.dig=R.well.digSeconds;
   g.notify?.('Puits en chantier : en service dans '+C.formatTime(R.well.digSeconds)+'.');g.audio?.build?.();g.refreshMetrics?.(true);g.save?.(false);return{ok:true};
  }
  const bucket=()=>{const n=g.siege?.carriedWater199?.();return span(n,C.Siege.RULES.bucketCapacity)?n:0;};
  const reserve=()=>g.siege?.cityReserve215?.()||{tanks:0,water:0,capacity:0};
  function pourQuote(){
   if(!active())return{ok:false,reason:'Cette campagne ne suit pas la suite de l’eau de cité.'};
   if(!(bucket()>0))return{ok:false,reason:'Le seau de service est vide.'};
   const r=reserve();
   if(!r.tanks)return{ok:false,reason:'Aucune citerne où verser.'};
   if(r.capacity-r.water<=1e-9)return{ok:false,reason:'Les citernes sont pleines.'};
   const core=g.core?.(),near=hands()&&[core,...buildings().filter(b=>b.type==='fireCistern'&&live(b)&&b.completed)].some(b=>b&&g.workerCanWorkAt(g.player,b,R.pourReach));
   if(!near)return{ok:false,reason:'Rejoignez le dépôt ou une citerne, à pied et les mains libres.'};
   return{ok:true,amount:Math.min(bucket(),r.capacity-r.water)};
  }
  function pour(){
   const q=pourQuote();if(!q.ok)return q;
   const moved=g.siege?.pourBucketCity219?.(q.amount)||0;if(!(moved>0))return{ok:false,reason:'Transfert interrompu : aucune eau versée.'};
   g.notify?.('Seau versé dans les citernes : '+amount(moved)+' d’eau.','good');g.audio?.ui?.();g.save?.(false);return{ok:true,amount:moved};
  }
  // Compte commun : les quatre réserves gardent leur lieu et leur capacité ; seule l'unité est partagée.
  function account(){
   const r=reserve(),H=C.Husbandry191Rules,B=C.CampaignWater214Rules;
   let pens=[],collectors=[];
   try{pens=g.husbandry191?.snapshot?.().pens||[];}catch(error){pens=[];}
   try{collectors=g.campaignWater214?.snapshot?.().collectors||[];}catch(error){collectors=[];}
   const sum=list=>list.reduce((n,item)=>n+(span(item.water,1e9)?item.water:0),0);
   const parts={cisterns:{water:r.water,capacity:r.capacity,count:r.tanks},bucket:{water:bucket(),capacity:C.Siege.RULES.bucketCapacity,count:1},
    troughs:{water:sum(pens),capacity:pens.length*H.stockCapacity,count:pens.length},barrels:{water:sum(collectors),capacity:collectors.length*B.capacity,count:collectors.length},
    ...(state.tank?{cans:{water:state.tank.water,capacity:state.tank.water+tankRoom(),count:1}}:{})};
   const all=Object.values(parts);
   return{...parts,water:all.reduce((n,p)=>n+p.water,0),capacity:all.reduce((n,p)=>n+p.capacity,0)};
  }
  function overview(){
   if(!active())return{summary:'Cette campagne garde l’eau de cité de sa création : ni puits, ni usages des soins et des cultures. Ils ne s’activent pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[{label:'Suite de l’eau',value:'Non suivie'}]};
   const a=account(),part=p=>amount(p.water)+' / '+amount(p.capacity),cap=wellCap(age()),n=needs(),f=factors();
   const people=needed()?(g.population||0)*W.perPersonSecond*law():0;
   const rows=[
    {label:'Compte de l’eau',value:amount(a.water)+' / '+amount(a.capacity)+' · une seule unité pour les quatre réserves'},
    {label:'Réserves',value:'Citernes '+part(a.cisterns)+' · seau '+part(a.bucket)+' · abreuvoirs '+part(a.troughs)+' ('+a.troughs.count+') · tonneaux '+part(a.barrels)+' ('+a.barrels.count+')'+(a.cans?' · bidons du véhicule '+part(a.cans):'')},
    {label:'Usages par minute',value:!needed()?'Aucun avant l’âge '+START:'Population '+amount(people*60)+' · soins '+amount(n.care*60)+' · cultures '+amount(n.crops*60)+(law()<1?' · eau rationnée par la loi':'')},
    {label:'Soins',value:!needed()?'Sans objet':careSites().length?'Cadence '+percent(careFactor())+' · '+careSites().length+' bâtiment(s) en service':'Aucun bâtiment de soins en service'},
    {label:'Cultures',value:!needed()?'Sans objet':crops().length?'Rendement '+percent(served(cropRatio,R.crops.dryYield)*(law()<1?R.crops.rationYield:1))+' · '+crops().length+' bâtiment(s) en service':'Aucune culture en service'},
    {label:'Puits',value:!cap?'Aucun avant l’âge '+START:state.wells+' / '+cap+' à cet âge · apport '+amount(wellFlow()*60)+' par minute · nappe à '+percent(table())+(state.dig>0?' · un puits en chantier, encore '+C.formatTime(state.dig):'')+' · '+amount(state.supplied)+' versés depuis le début'},
    {label:'Ordre de service',value:'La population d’abord, puis les soins, puis les cultures. Les incendies prennent ce qui reste dans les citernes.'},
    {label:'Départs',value:'Les ouvriers sans affectation partent les premiers ; ensuite d’autres habitants sans affectation, jamais le dernier de son métier.'},
    {label:'Seau',value:'L’eau puisée aux berges ou aux tonneaux se verse dans les citernes, au dépôt ou près d’une citerne.'}
   ];
   const down=tally(state.sites,'down'),placed=tally(state.sites,'up'),far=remote();
   if(down)rows.splice(6,0,{label:'Puits détruits',value:down+' à relever au dépôt : '+C.resourceText(wellCost(0))+' et '+C.formatTime(R.well.digSeconds)+' de chantier chacun.'});
   const broken=leaks();if(broken.length)rows.splice(6,0,{label:'Rupture',value:broken.map(l=>LEAKS[l.kind]+' : '+(l.seconds>0?'fuite encore '+C.formatTime(l.seconds):'conduite à sec')+', '+(l.dry.length?l.dry.length+' bâtiment'+(l.dry.length>1?'s':'')+' à demi-eau ('+names(l.dry)+')':'aucun bâtiment touché')).join(' ; ')+'.'});
   if(state.wells>placed)rows.push({label:'Puits d’avant',value:(state.wells-placed)+' sans place sur la carte : il'+(state.wells-placed>1?'s versent':' verse')+' comme avant, à l’abri de la horde.'});
   if(state.network)rows.push({label:'Réseau',value:'À plus de '+R.network.reach+' cases d’un puits, d’une citerne ou du château d’eau, soins et cultures ne reçoivent que la moitié de leur eau. '+(!needed()?'Sans effet avant l’âge '+START+'.':far.length?far.length+' bâtiment'+(far.length>1?'s':'')+' trop loin : '+[...new Set(far.map(b=>b.def.name))].join(', ')+'.':'Tous sont à portée.')});
   rows.push({label:'Élevage',value:'Les bidons se remplissent aux citernes, véhicule garé au dépôt, et se vident dans l’abreuvoir d’un enclos de la région. L’eau est perdue si le véhicule est détruit.'},
    {label:'Eau par la route',value:'Les bidons se remplissent aussi à une berge d’eau douce de la région (fiche Élevage), véhicule garé à '+R.haul.reach+' m au plus, et se vident dans les citernes, au dépôt.'});
   if(season)rows.push({label:'Saison',value:'Apport des puits ×'+amount(f.source)+' · besoins des soins et des cultures ×'+amount(f.need)});
   const summary=!needed()?'La cité est encore assez petite. Puits, soins et cultures compteront à l’âge '+START+'.':careRatio<1||cropRatio<1?'L’eau manque : '+[careRatio<1?'les soins ralentissent':'',cropRatio<1?'le rendement des cultures baisse':''].filter(Boolean).join(' ; ')+'.':'Après la population, les soins et les cultures puisent dans les citernes. Un puits les remplit sans courant ni carburant.';
   return{summary,rows};
  }
  function actions(){
   if(!active())return[];
   const list=[],p=pourQuote();
   if(wellCap(age())>0&&(state.wells<MAX_WELLS||state.dig>0)){
    const q=digQuote(),cost=state.wells<MAX_WELLS?wellCost(Math.min(state.wells+tally(state.sites,'down')+(state.dig>0?1:0),MAX_WELLS-1)):null;
    list.push({id:'dig',label:'Forer un puits',description:'Vous choisissez sa place sur la carte. Verse '+amount(R.well.perSecond*60)+' d’eau par minute dans les citernes, sans courant ni carburant. La horde peut l’abattre. Chantier de '+C.formatTime(R.well.digSeconds)+'.'+(cost?' Coût : '+C.resourceText(cost)+'.':''),disabled:!q.ok,reason:q.reason||'Les matériaux sont pris au dépôt à la pose.',close:true,run:()=>choose('dig')});
   }
   if(tally(state.sites,'down')){const q=rebuildQuote();list.push({id:'rebuild',label:'Relever un puits détruit',description:'À sa place, en '+C.formatTime(R.well.digSeconds)+'. Coût : '+C.resourceText(wellCost(0))+'.',disabled:!q.ok,reason:q.reason||'Les matériaux sont pris au dépôt.',run:rebuild});}
   if(state.wells>tally(state.sites,'up')){const q=settleQuote();list.push({id:'settle',label:'Situer un puits d’avant (facultatif)',description:'Gratuit. Il devient visible sur la carte, et la horde peut alors l’abattre.',disabled:!q.ok,reason:q.reason||'Son débit ne change pas.',close:true,run:()=>choose('settle')});}
   list.push({id:'pour',label:'Verser le seau dans les citernes',description:'Transfert sans perte : même unité dans le seau et dans les citernes.',disabled:!p.ok,reason:p.reason||amount(p.amount)+' d’eau à verser.',run:pour});
   const h=loadQuote();list.push({id:'load',label:'Remplir les bidons du véhicule',description:'Eau des citernes pour l’abreuvoir d’un enclos de la région : '+R.haul.capacity+' au plus, selon le coffre. Gardez une marge pour les incendies.',disabled:!h.ok,reason:h.reason||amount(h.amount)+' d’eau à charger.',run:load});
   if(haul()?.water>0){const e=emptyQuote();list.push({id:'empty',label:'Vider les bidons dans les citernes',description:'Eau rapportée par la route : transfert sans perte, le surplus reste dans le véhicule.',disabled:!e.ok,reason:e.reason||amount(e.amount)+' d’eau à verser.',run:empty});}
   return list;
  }
  // Facteur saisonnier : `fn()` rend {source,need}, lus à chaque pas et bornés. Non sauvegardé : le module qui le
  // fournit le dérive de son propre état. `null` le retire.
  function seasonal(fn){if(fn!==null&&typeof fn!=='function')return false;season=fn;return true;}
  // ——— Présentation ———
  const Water=()=>root.DeadwallWaterSurface219||null;
  let seen='',shown=null;
  function sky(){
   const key=[g.elapsed,g.dayClock,g.weather,g.settings?.quality,g.settings?.reducedMotion].join();
   if(!shown||key!==seen){try{shown=Water()?.look(g)||null;}catch(error){shown=null;}seen=key;}
   return shown;
  }
  // Niveau de la nappe : le débit réel des puits, plein à une saison ordinaire.
  const table=()=>Math.min(1,.85*factors().source);
  const wellViews=()=>sites().map(s=>({...box(s),stage:s.stage,level:table(),progress:s.stage==='dig'?1-state.dig/R.well.digSeconds:0,wear:s.hits/R.well.health,seed:s.gx*131+s.gy}));
  const fullness=()=>{const r=reserve();return r.capacity>0?r.water/r.capacity:0;};
  const cisterns=()=>buildings().filter(b=>b.type==='fireCistern'&&live(b)&&b.completed).map(b=>({b,level:g.siege?.presentationWaterRatio?.(b)||0}));
  const waterFacts=()=>({wells:wellViews(),leaks:leaks(),cisterns:cisterns(),tower:tower(),level:fullness(),dry:remote()});
  function waterView(){const L=sky();return L?volumes(L,waterFacts()):null;}
  const depth=g.depthEntries;
  if(typeof depth==='function')g.depthEntries=function(view,...rest){
   const entries=depth.call(this,view,...rest);
   if(!Array.isArray(entries)||!active()||this.frontier?.active?.()&&!view?.homeProjection)return entries;
   const from=entries.length,inside=(r,rise)=>!Number.isFinite(view?.left)||r.right>=view.left-8&&r.left<=view.right+8&&r.bottom+18>=view.top&&r.top-rise<=view.bottom;
   for(const q of scenery({wells:wellViews(),leaks:leaks(),tower:tower(),level:fullness(),dry:remote()},sky(),g.settings?.reducedMotion?0:g.elapsed||0,inside))entries.push({...q,kind:'cityWater219',id:'water219:'+q.id,order:entries.length});
   if(entries.length>from)entries.sort((a,b)=>a.depth-b.depth||(a.order??0)-(b.order??0));
   return entries;
  };
  const lineWall=g.isLineWall;
  if(typeof lineWall==='function')g.isLineWall=function(def,...rest){return!def&&posing(this.selectedBuild)?false:lineWall.call(this,def,...rest);};
  const placeOne=g.placeOne,shift=Math.floor(SIZE/2);
  if(typeof placeOne==='function')g.placeOne=function(type,gx,gy,...rest){
   const mode=posing(type);if(!mode)return placeOne.call(this,type,gx,gy,...rest);
   this.selectedBuild=null;const r=(mode==='dig'?dig:settle)(gx-shift,gy-shift);
   if(r.ok)this.cancelPlacement?.();else{this.selectedBuild=type;this.notify?.(r.reason,'danger');}return r.ok;
  };
  const placement=g.drawPlacement;
  if(typeof placement==='function')g.drawPlacement=function(ctx,...rest){
   if(this.rallyPlacement||!posing(this.selectedBuild))return placement.call(this,ctx,...rest);
   const gx=C.grid(this.input.mouseWorldX)-shift,gy=C.grid(this.input.mouseWorldY)-shift,q=siteQuote(gx,gy),a=box({gx,gy}),cx=(a.left+a.right)/2,side=SIZE*TILE;
   ctx.save();
   if(state.network){
    // Portée du réseau, et ce que cette place changerait : bleu, servi ; ambre, encore trop loin.
    const d=R.network.reach*TILE;ctx.lineWidth=2;ctx.setLineDash?.([10,7]);ctx.strokeStyle='rgba(138,196,214,.8)';ctx.fillStyle='rgba(94,158,180,.09)';ctx.beginPath();
    ctx.arc(a.right,a.top,d,-Math.PI/2,0);ctx.arc(a.right,a.bottom,d,0,Math.PI/2);ctx.arc(a.left,a.bottom,d,Math.PI/2,Math.PI);ctx.arc(a.left,a.top,d,Math.PI,Math.PI*1.5);ctx.closePath();ctx.fill();ctx.stroke();ctx.setLineDash?.([]);
    for(const b of buildings())if(live(b)&&b.completed&&(isCrop(b)||b.type==='clinic'||b.def.medicalRadius>0)){ctx.strokeStyle=near(b)||gap(a,b)<=R.network.reach?'#8ccbe0':'#e0a24c';ctx.lineWidth=3;ctx.strokeRect(b.left+2,b.top+2,b.right-b.left-4,b.bottom-b.top-4);}
   }
   ctx.globalAlpha=.58;ctx.fillStyle=q.ok?'rgba(111,164,102,.55)':'rgba(183,71,62,.55)';ctx.fillRect(a.left+2,a.top+2,side-4,side-4);ctx.lineWidth=1;ctx.strokeStyle='rgba(255,255,255,.7)';ctx.strokeRect(a.left+2,a.top+2,side-4,side-4);
   ctx.globalAlpha=1;plaque(ctx,cx,a.top-18,q.ok?'Puits : clic pour poser':'Puits : '+q.reason,q.ok?'#e9e4d6':'#f0c36a');ctx.restore();
  };
  for(const name of['startNew','restoreSave']){const old=g[name];if(typeof old==='function')g[name]=function(...args){const result=old.apply(this,args);bind();return result;};}
  const destroy=g.destroyBuilding;
  if(typeof destroy==='function')g.destroyBuilding=function(b,...rest){
   const pipe=b&&!b.dead&&b.completed&&b.type==='fireCistern',result=destroy.call(this,b,...rest);
   if(pipe&&b.dead)rupture('cistern',b);return result;
  };
  const economy=g.economyTick;
  g.economyTick=function(dt,...rest){supply(dt);const result=economy.call(this,dt,...rest);tick(dt);return result;};
  const api=Object.freeze({active,needed,widerDepartures:active,needs,account,yieldFactor,careFactor,rationOnCrops,rationPrice,wells:()=>state.wells,wellFlow,digQuote,dig,pourQuote,pour,seasonal,factors,tick,overview,actions,sites:()=>sites().map(s=>({...s})),siteQuote,choose,settleQuote,settle,rebuildQuote,rebuild,targets,remote,haul,loadQuote,load,unload,fillCans,emptyQuote,empty,rupture,leaks,sky,waterView,waterFacts,snapshot:()=>validate(state)});g.cityWater219=api;
  const clear=()=>{cropRatio=1;careRatio=1;short=false;calm=0;reread();};
  g.expansions.register({id:'cityWater219',title:'Puits et usages de l’eau',overview,actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);clear();},reset:()=>{state=fresh();clear();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,wellCap,wellCost,served,fpsBoxes,scenery,volumes,paintLeak,install});root.DeadwallCityWater219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
