/* Filière des corps et maladie (docs/GAME_BIBLE.md §8.7), première tranche, pour les NOUVELLES campagnes seulement.
   La charge de corps au pied d'un mur garde ses règles ; la filière commence après le déblaiement :
   - un corps retiré d'un mur ou d'un fossé, par un ouvrier ou par le Commandant, reste « à traiter » ;
   - le bûcher les consume vite contre du bois ou du carburant, et sa fumée porte loin (signature tant qu'il brûle) ;
   - la fosse les ensevelit lentement, sans combustible ni signature ; pleine, elle se referme, il faut en ouvrir une autre ;
   - des corps laissés (à traiter + charge au pied des murs) au-delà d'un seuil rendent la cité malade, par paliers annoncés
     d'avance, comme la pénurie d'eau (src/city-water215.js) : le moral baisse, des habitants tombent malades, puis les
     plus fragiles meurent par `g.damageUnit`, le chemin de mort ordinaire. Les médicaments évitent une mort.
     Pendant l'assaut et la sécurisation, la maladie ne compte que `sickness.siegeWalls` de la charge au pied des murs : les
     corps frais d'un mur assiégé ne pourrissent pas encore. Au calme, ceux que le déblaiement n'a pas retirés comptent en entier.
     Cette part ne touche que le compte de la maladie : la charge du mur, ses rampes et ses brèches restent celles du moteur.
   - un amas se brûle sur place : décision du Commandant près du mur, payée en carburant ; il fume, éclaire, attire, et menace ce
     qui est inflammable à côté par la propagation ordinaire des incendies ;
   - des dégâts réels au pied d'un amas le font glisser : les corps glissés restent à traiter, ceux qui montaient retombent ;
   - des porteurs, ouvriers affectés, emportent dépouilles et corps d'amas à pied, jamais pendant l'alerte ni l'assaut.
   Cette maladie est celle des charniers ; elle n'a rien à voir avec ce qui relève les morts.
   Lieux (campagnes neuves, clé `places`) : le bûcher et la fosse ont une emprise choisie sur la carte, la fosse hors des murs ; la
   horde peut les abattre (src/great-works219.js lit `targets()`). Sans cette clé, la campagne garde ses emplacements sous le dépôt.
   Secteurs (même clé) : chaque secteur (src/sectors219.js) a son seuil et son exposition ; `exposure` est celle du secteur habité le
   plus atteint, et les échéances restent celles de la cité : plusieurs secteurs malades ne font pas plus de morts à la fois.
   La Nécropole achevée (src/great-works217.js, lue par `corpses()`) hâte le bûcher et agrandit les fosses : un corps n'y
   prend qu'une part de place. Le remplissage reste compté en places de la fosse ordinaire, donc la sauvegarde ne change pas.
   Avec la clé `places`, elle garde aussi des corps au froid, hors du compte de la maladie, et les met au tombeau à toute heure.
   Ce module ne crée aucune ressource et ne tire aucun hasard. La carte et les repères dessinés ne font que lire l'état. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.CorpseChain217Rules,P=R.pyre,F=R.pit,S=R.sickness,W=R.weather,H=R.heapFire,L=R.slip,Q=R.crew,L219=R.places,Z=R.sector,N=R.necropolis;
 const START=C.tierLabel(R.startAge);
 const KEYS=['version','active','pending','burned','buried','pyre','pitLeft','pitOpen','pitFill','pitsClosed','exposure','sick','deaths','ill','died','saved'];
 // Clés écrites seulement quand elles servent : une sauvegarde antérieure reste valide telle quelle.
 const LOCAL=['places','pitSite','pyreSite','closed','sectors','ripe'],EXTRA=['heapFires','crew',...LOCAL],TILE=C.TILE,MAX_RANK=8;
 const MODES={pit:'corpse219:pit',pyre:'corpse219:pyre'};
 const FUELS=Object.keys(P.cost),FUEL_NAMES={wood:'bois',fuel:'carburant'},MAX=1e9,MAX_COUNT=1e6,EPS=1e-9,REFRESH_SECONDS=.5,MARK_DROP=112;
 function initial(){return{version:1,active:false,pending:0,burned:0,buried:0,pyre:null,pitLeft:0,pitOpen:false,pitFill:0,pitsClosed:0,exposure:0,sick:0,deaths:0,ill:0,died:0,saved:0};}
 // Échéances atteintes après `e` secondes d'exposition continue. Les nouveaux malades cessent quand les morts commencent.
 function sickSlots(e){return e<S.sickSeconds?0:Math.floor((Math.min(e,S.deathSeconds-1e-6)-S.sickSeconds)/S.sickInterval)+1;}
 function deathSlots(e){return e<S.deathSeconds?0:Math.floor((e-S.deathSeconds)/S.deathInterval)+1;}
 // 0 : salubre · 1 : seuil dépassé, délai de grâce · 2 : le moral baisse · 3 : malades annoncés
 // 4 : des habitants tombent malades · 5 : morts annoncées · 6 : les plus fragiles meurent.
 function stage(e){return e<=0?0:e<S.graceSeconds?1:e<S.sickWarnSeconds?2:e<S.sickSeconds?3:e<S.deathWarnSeconds?4:e<S.deathSeconds?5:6;}
 // Corps laissés qu'une cité de cette taille supporte avant de tomber malade.
 function threshold(population){
  if(!Number.isFinite(population)||population<0)throw Error('Population invalide.');
  return S.base+S.perPerson*population;
 }
 // Vitesse de l'exposition selon la pluie observée (0 à 1) : la pluie accélère, le temps sec ralentit.
 function weatherFactor(rain){return !Number.isFinite(rain)?1:rain>W.wetAbove?W.wet:rain<W.dryBelow?W.dry:1;}
 // Campagne neuve : lieux posés sur la carte et maladie par secteur.
 const fresh=()=>({...initial(),active:true,places:true});
 const box=(kind,s)=>{const [w,h]=L219[kind].size;return{left:s.gx*TILE,top:s.gy*TILE,right:(s.gx+w)*TILE,bottom:(s.gy+h)*TILE,x:(s.gx+w/2)*TILE,y:(s.gy+h/2)*TILE};};
 const crosses=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
 // Clés des lieux et des secteurs : rien sans `places` ; une fosse ou un bûcher en service a toujours une place.
 function validPlaces(raw,data){
  if(raw.places===undefined)return!LOCAL.some(k=>Object.hasOwn(raw,k));
  const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max,num=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
  const shaped=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
  const tiles=C.LocalMap217Rules.generationTiles[12],at=(kind,s)=>int(s.gx,0,tiles-L219[kind].size[0])&&int(s.gy,0,tiles-L219[kind].size[1]),has=k=>Object.hasOwn(raw,k);
  if(raw.places!==true)return false;
  for(const kind of['pit','pyre'])if(has(kind+'Site')&&(!shaped(raw[kind+'Site'],['gx','gy','hits'])||!at(kind,raw[kind+'Site'])||!num(raw[kind+'Site'].hits,0,L219[kind].health)))return false;
  if(has('pitSite')!==(raw.pitLeft>0||raw.pitOpen)||raw.pyre!==null&&!has('pyreSite'))return false;
  if(has('closed')&&(!Array.isArray(raw.closed)||!raw.closed.length||raw.closed.length>L219.pit.max||raw.closed.some(c=>!shaped(c,['gx','gy','wave'])||!at('pit',c)||!int(c.wave,0,data?data.wave:MAX))))return false;
  const rects=[...(raw.closed||[]).map(c=>box('pit',c)),...(has('pitSite')?[box('pit',raw.pitSite)]:[]),...(has('pyreSite')?[box('pyre',raw.pyreSite)]:[])];
  if(rects.some((a,i)=>rects.some((b,j)=>j<i&&crosses(a,b))))return false;
  if(has('sectors')&&(!Array.isArray(raw.sectors)||!raw.sectors.length||raw.sectors.length>MAX_RANK+1||new Set(raw.sectors.map(s=>s?.rank)).size!==raw.sectors.length||raw.sectors.some(s=>!shaped(s,['rank','exposure'])||!int(s.rank,0,MAX_RANK)||!(s.exposure>0)||!num(s.exposure,0,MAX))))return false;
  if(raw.exposure>Math.max(0,...(raw.sectors||[]).map(s=>s.exposure)))return false;
  return!has('ripe')||num(raw.ripe,S.siegeWalls,1)&&raw.ripe<1;
 }
 function validate(raw,data){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Filière des corps 217 invalide.');};
  const extra=EXTRA.filter(k=>raw&&Object.hasOwn(Object(raw),k)),fits=(list,max,keys,ok)=>Array.isArray(list)&&list.length>0&&list.length<=max&&new Set(list.map(e=>e?.id)).size===list.length
   &&list.every(e=>e&&typeof e==='object'&&Object.keys(e).length===keys.length&&keys.every(k=>Object.hasOwn(e,k))&&Number.isInteger(e.id)&&e.id>0&&ok(e));
  const span=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=max,count=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||typeof raw.active!=='boolean'||Object.keys(raw).length!==KEYS.length+extra.length||Object.keys(raw).some(k=>!KEYS.includes(k)&&!extra.includes(k)))bad();
  if(!span(raw.pending,MAX)||!span(raw.burned,MAX)||!span(raw.buried,MAX)||raw.pyre!==null&&!FUELS.includes(raw.pyre)||!span(raw.pitLeft,F.digSeconds)||typeof raw.pitOpen!=='boolean'
   ||!span(raw.pitFill,F.capacity)||!count(raw.pitsClosed,MAX_COUNT)||!span(raw.exposure,MAX)||!count(raw.sick,sickSlots(raw.exposure))||!count(raw.deaths,deathSlots(raw.exposure))
   ||!count(raw.ill,MAX_COUNT)||!count(raw.died,MAX_COUNT)||!count(raw.saved,MAX_COUNT))bad();
  // Une fosse est en chantier ou ouverte, jamais les deux ; seule une fosse ouverte contient des corps, et une fosse pleine s'est refermée.
  if(raw.pitLeft>0&&raw.pitOpen||!raw.pitOpen&&raw.pitFill>0||raw.pitFill>=F.capacity)bad();
  // Un bûcher ne brûle que s'il reste des corps.
  if(raw.pyre!==null&&!(raw.pending>0))bad();
  if(extra.length&&!raw.active||raw.heapFires!==undefined&&!fits(raw.heapFires,H.max,['id','age'],f=>span(f.age,H.maxSeconds))||raw.crew!==undefined&&!fits(raw.crew,Q.max,['id','load'],c=>span(c.load,Q.carry)))bad();
  if(!raw.active&&KEYS.some(k=>k!=='version'&&k!=='active'&&raw[k]!==0&&raw[k]!==null&&raw[k]!==false))bad();
  if(!validPlaces(raw,data))bad();
  const out={};for(const k of KEYS)out[k]=raw[k];for(const k of extra)out[k]=Array.isArray(raw[k])?raw[k].map(e=>({...e})):typeof raw[k]==='object'?{...raw[k]}:raw[k];return out;
 }
 const NOTICES={1:['Salubrité : trop de corps restent dans la cité. Brûlez-les ou ensevelissez-les ; le moral baissera si rien ne change.','normal'],
  2:['Salubrité : l’odeur des corps pèse sur la cité. Le moral baisse.','danger'],
  3:['Salubrité : les premières fièvres sont signalées. Des habitants tomberont malades si les corps restent là.','danger'],
  5:['Salubrité : les malades s’affaiblissent. Les plus fragiles mourront si les corps ne sont pas traités ; les médicaments peuvent encore les sauver.','danger']};
 const live=u=>Boolean(u&&!u.dead&&u.health>0),present=u=>live(u)&&!u.regionAbsent;
 const amount=n=>(Math.round(n*10)/10).toLocaleString('fr-FR'),whole=n=>(Math.ceil(n-EPS)||0).toLocaleString('fr-FR'),factor=n=>String(Math.round(n*100)/100).replace('.',','),plural=(n,one,many)=>n+' '+(n>1?many:one);
 // ——— Dessin ——— Lecture seule, coordonnées du monde. Le hasard apparent vient d'un hachage de la place.
 const TAU=Math.PI*2,rough=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v);},oval=(c,x,y,rx,ry,a=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,a,0,TAU);c.fill();};
 function plaque(c,x,y,text,color='#e9d9af'){
  if(typeof c.fillText!=='function')return;
  c.font='600 9px system-ui,sans-serif';c.textAlign='center';c.textBaseline='top';const w=text.length*5.4+10;c.fillStyle='rgba(16,14,11,.8)';c.fillRect(x-w/2,y,w,13);c.fillStyle=color;c.fillText(text,x,y+2);
 }
 const wearBar=(c,v)=>{if(!(v.wear>0))return;c.fillStyle='#3a1511';c.fillRect(v.x-28,v.bottom-1,56,4);c.fillStyle='#d6604a';c.fillRect(v.x-28,v.bottom-1,56*(1-v.wear),4);};
 // Corps enveloppé : une forme pâle, couchée, liée.
 function shroud(c,x,y,a,s=1){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);c.fillStyle='rgba(12,9,6,.45)';oval(c,1.5,2,13,4.6);c.fillStyle='#8f8672';oval(c,0,0,12.5,4.2);c.fillStyle='#a89e87';oval(c,-1,-1,10.5,2.6);c.strokeStyle='#5b5140';c.lineWidth=1;for(const k of[-5,3]){c.beginPath();c.moveTo(k,-3.8);c.lineTo(k,3.8);c.stroke();}c.restore();}
 // Contour irrégulier d'un trou ou d'une butte.
 function lump(c,v,inset,seed){const n=22,rx=(v.right-v.left)/2-inset,ry=(v.bottom-v.top)/2-inset;c.beginPath();for(let i=0;i<n;i++){const a=i/n*TAU,k=.93+.09*rough(i,seed),x=v.x+Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.6*rx*k,y=v.y+Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.6*ry*k;i?c.lineTo(x,y):c.moveTo(x,y);}c.closePath();}
 function paintPit(c,v){
  const s=v.seed,clods=(n,tones,edge)=>{for(let i=0;i<n;i++){const a=rough(i,s)*TAU,k=edge?.98+.1*rough(i,s+2):Math.sqrt(rough(i,s+3))*.8;c.fillStyle=tones[i%tones.length];oval(c,v.x+Math.cos(a)*(v.right-v.left)/2*k,v.y+Math.sin(a)*(v.bottom-v.top)/2*k,2+4*rough(i,s+4),1.4+2.2*rough(i,s+5),a);}};
  if(v.kind==='closed'){
   // Terre tassée, bombée, et quatre piquets : le sol n'est pas encore sûr.
   c.fillStyle='rgba(20,15,10,.35)';lump(c,{...v,y:v.y+4},4,s);c.fill();c.fillStyle='#5c4a32';lump(c,v,6,s);c.fill();c.fillStyle='#6d593d';lump(c,{...v,x:v.x-5,y:v.y-5},20,s+1);c.fill();clods(46,['#7d6747','#503f29','#8a7350'],false);
   for(const [x,y]of[[v.left+9,v.top+9],[v.right-9,v.top+9],[v.left+9,v.bottom-9],[v.right-9,v.bottom-9]]){c.fillStyle='rgba(10,8,6,.4)';oval(c,x+3,y+1,5,2);c.fillStyle='#3f2f1e';c.fillRect(x-1.5,y-15,3,16);c.fillStyle='#c9b98c';c.fillRect(x-1.5,y-15,3,4);}
   return;
  }
  // Déblais rejetés au nord et à l'est, puis le trou.
  c.fillStyle='#4a3a25';lump(c,{...v,x:v.x+4,y:v.y-3},-1,s+2);c.fill();clods(60,['#6e5839','#5a472d','#806a49'],true);
  const deep=v.digging?Math.max(.15,v.progress):1;c.fillStyle='#33271a';lump(c,v,11+(1-deep)*16,s);c.fill();c.save();lump(c,v,11+(1-deep)*16,s);c.clip();
  c.fillStyle='#15100a';c.fillRect(v.left,v.top,v.right-v.left,v.bottom-v.top);c.fillStyle='#3e3020';c.fillRect(v.left,v.top,v.right-v.left,17);c.fillStyle='#2a2015';c.fillRect(v.left,v.top+17,v.right-v.left,6);
  if(!v.digging){
   // Rangs de corps, recouverts de terre à mesure que la fosse se remplit.
   const n=Math.ceil(v.fill*24);for(let i=0;i<n;i++)shroud(c,v.left+24+(i%8)*11.5+rough(i,s)*4,v.top+33+Math.floor(i/8)*15+rough(i,s+1)*4,Math.PI/2+(rough(i,s+2)-.5)*.5,.9);
   if(v.fill>.12){c.globalAlpha=.55;c.fillStyle='#4b3b26';c.fillRect(v.left,v.top+22,v.right-v.left,(v.bottom-v.top-22)*Math.min(1,v.fill)*.6);c.globalAlpha=1;}
  }
  c.restore();
  // Bêches plantées dans les déblais.
  for(const [x,y,a]of[[v.right-15,v.top+13,.3],[v.right-27,v.top+9,-.2]]){c.save();c.translate(x,y);c.rotate(a);c.fillStyle='#7a5f3e';c.fillRect(-1.2,-21,2.4,21);c.fillRect(-4,-23,8,2.6);c.fillStyle='#59605f';c.fillRect(-3.4,-4,6.8,7);c.restore();}
  plaque(c,v.x,v.bottom+2,v.text);wearBar(c,v);
 }
 function paintPyre(c,v,time,g){
  const s=v.seed,x=v.x,by=v.bottom-15;
  c.fillStyle='rgba(12,9,7,.55)';oval(c,x,by-6,44,25);c.fillStyle='#2b241e';oval(c,x,by-8,39,21);for(let i=0;i<30;i++){const a=rough(i,s)*TAU,k=Math.sqrt(rough(i,s+1));c.fillStyle=['#433a32','#1b1613','#6b6259'][i%3];oval(c,x+Math.cos(a)*38*k,by-8+Math.sin(a)*20*k,2.4,1.4);}
  if(v.lit){const f=c.createRadialGradient?.(x,by-16,4,x,by-16,78);if(f?.addColorStop){f.addColorStop(0,'rgba(255,164,70,.5)');f.addColorStop(1,'rgba(255,120,40,0)');c.fillStyle=f;c.fillRect(x-80,by-94,160,156);}}
  // Rondins croisés, quatre rangs.
  for(let k=0;k<4;k++){const y=by-k*7,w=33-k*2.5;for(let i=0;i<5;i++){const lx=x-w+i*w/2.05;if(k%2){c.fillStyle='#2f2116';c.fillRect(x-w,y-6.6,w*2,6.4);c.fillStyle=v.lit?'#6b3d20':'#6d5236';c.fillRect(x-w,y-6.4,w*2,3.2);break;}c.fillStyle='#231810';oval(c,lx,y-3,5,4.2);c.fillStyle=v.lit?'#8a4a22':'#9a7850';oval(c,lx-.4,y-3.4,3.8,3.1);c.fillStyle='#5d4229';oval(c,lx-.4,y-3.4,1.6,1.3);}}
  const top=by-29,n=v.lit?Math.min(7,Math.ceil(v.bodies/8)):0;for(let i=0;i<n;i++)shroud(c,x-19+(i%3)*18+rough(i,s)*3,top-Math.floor(i/3)*6,(rough(i,s+2)-.5)*.35,1.05);
  // Même feu que les bâtiments (src/siege-view219.js) ; à défaut, flammes et fumée tracées ci-dessous.
  if(v.lit&&!(g&&root.DeadwallSiegeView219?.drawBlaze?.(c,g,{id:Math.round(v.x+v.y*7),left:x-38,right:x+38,top:by-38,bottom:by+8},{heat:100},time,false))){
   const tongue=(tx,ty,w,h,k,color)=>{const d=Math.sin(time*(6+k)+k*2.3)*w*.22,H=h*(.84+.16*Math.sin(time*(9+k*1.7)+k));c.fillStyle=color;c.beginPath();c.moveTo(tx-w/2,ty);c.quadraticCurveTo(tx-w*.62,ty-H*.45,tx+d,ty-H);c.quadraticCurveTo(tx+w*.62,ty-H*.4,tx+w/2,ty);c.closePath();c.fill();};
   // Fumée d'abord, derrière les flammes : une colonne qui monte et dérive.
   for(let i=0;i<13;i++){const t=((time*.11+i/13)%1+1)%1,r=9+t*30,g=Math.round(74+t*66);c.fillStyle='rgba('+g+','+(g-4)+','+(g-10)+','+(.46*(1-t)*Math.min(1,t*6)).toFixed(3)+')';oval(c,x+Math.sin(i*2.1+t*4)*(3+t*13)+t*46,top-18-t*180,r,r*.82);}
   for(let i=0;i<7;i++)tongue(x-28+i*9.4,by-5-(i%3)*6,16,40+rough(i,s)*26,i,'rgba(196,72,24,.82)');for(let i=0;i<6;i++)tongue(x-22+i*9,by-8-(i%2)*7,11,28+rough(i,s+1)*20,i+3,'rgba(240,142,44,.88)');for(let i=0;i<4;i++)tongue(x-13+i*9,by-10,7,16+rough(i,s+2)*12,i+5,'rgba(255,222,140,.92)');
   for(let i=0;i<9;i++){const t=((time*.5+rough(i,s))%1+1)%1;c.fillStyle='rgba(255,190,90,'+(1-t).toFixed(2)+')';c.fillRect(x-24+rough(i,s+3)*48+Math.sin(t*7+i)*5,top-t*76,1.8,1.8);}
  }
  plaque(c,x,v.bottom+2,v.text);wearBar(c,v);
 }
 // Vue à la première personne : boîtes en mètres sur le relief (une case = un mètre). Aucune boîte sans lieu posé.
 function fpsBoxes(g,T){
  const out=[],W=g?.world;if(!W)return out;
  for(const v of g.corpseChain217?.views?.()||[]){
   const x=v.left/TILE,y=v.top/TILE,w=(v.right-v.left)/TILE,h=(v.bottom-v.top)/TILE,floor=(a,b)=>T?T.elevation(W,a*TILE,b*TILE):0,base=Math.max(...[[x,y],[x+w,y],[x,y+h],[x+w,y+h],[x+w/2,y+h/2]].map(p=>floor(...p)));
   const add=(a,b,z,p,q,d,tint)=>out.push({box:{x:x+a,y:y+b,z:base+z,w:p,h:q,d},tint}),SOIL=[.34,.27,.18],DIRT=[.42,.34,.23],CLOTH=[.55,.51,.43],WOOD=[.40,.30,.20];
   if(v.kind==='closed'){add(.1,.1,-.4,w-.2,h-.2,.6,SOIL);add(.6,.5,.2,w-1.2,h-1,.15,DIRT);for(const a of[.2,w-.3])for(const b of[.2,h-.3])add(a,b,0,.1,.1,1.1,WOOD);continue;}
   if(v.kind==='pit'){
    add(.4,.4,-.3,w-.8,h-.8,.32,[.09,.07,.05]);for(const [a,b,p,q,d]of[[0,0,w,.4,.6],[0,h-.4,w,.4,.3],[0,.4,.4,h-.8,.4],[w-.4,.4,.4,h-.8,.7]])add(a,b,-.3,p,q,d+.3,DIRT);
    for(let i=0,n=v.digging?0:Math.ceil(v.fill*10);i<n;i++)add(.55+(i%5)*.6,.5+Math.floor(i/5)*1.05,.02,.42,.95,.2,CLOTH);continue;
   }
   for(let k=0;k<4;k++)for(let i=0;i<4;i++)k%2?add(.5,.55+i*.55,.05+k*.24,2,.24,.24,WOOD):add(.55+i*.55,.5,.05+k*.24,.24,2,.24,WOOD);
   if(v.lit){for(let i=0,n=Math.min(6,Math.ceil(v.bodies/8));i<n;i++)add(.6+(i%2)*.95,.6+Math.floor(i/2)*.6,1.02,.9,.4,.22,CLOTH);for(let i=0;i<9;i++)add(.5+(i%3)*.7,.5+Math.floor(i/3)*.7,1,.35,.35,.7+rough(i,v.seed)*1.1,i%2?[1,.55,.16]:[1,.78,.36]);for(let i=0;i<5;i++)add(.8+i*.22,.9+rough(i,3)*.5,2.6+i*1.5,.9+i*.25,.9+i*.25,1,[.30+i*.03,.29+i*.03,.28+i*.03]);}
  }
  return out;
 }
 function install(g){
  if(g.corpseChain217)return g.corpseChain217;if(!g.expansions)throw Error('Installer les opérations avant la filière des corps.');
  let state=initial(),announced=0,heat=0;
  const placed=()=>state.places===true;
  const active=()=>state.active,age=()=>g.tier?.id||0,open=()=>active()&&age()>=R.startAge;
  const sieged=()=>g.phase==='warning'||g.phase==='assault';
  const crew=()=>Array.isArray(g.units)&&g.units.some(u=>present(u)&&u.kind==='worker');
  const walls=()=>{let n=0;for(const b of g.world?.buildings?.values?.()||[])if(!b.dead&&b.completed&&b.def?.wall&&b.corpseLoad>0)n+=b.corpseLoad;return n;};
  // Corps laissés : ceux qui attendent d'être traités et ceux qui n'ont pas été déblayés.
  // Les corps d'une douve restent dans l'eau : ils comptent aussi (src/earthworks217.js).
  const left=()=>state.pending+walls()+(g.earthworks217?.moatBodies?.()||0),limit=()=>threshold(g.population||0);
  // Corps comptés par la maladie : `left()`, la charge des murs réduite à `siegeWalls` pendant l'assaut et la sécurisation.
  // Règle sans état : elle se lit dans la phase de la vague, que la sauvegarde du moteur garde déjà.
  const settling=()=>g.phase==='assault'||g.phase==='aftermath';
  const counted=()=>placed()?survey().reduce((n,r)=>n+r.load,0):state.pending+walls()*(settling()?S.siegeWalls:1)+(g.earthworks217?.moatBodies?.()||0);
  const rain=()=>weatherFactor(Number(g.weather)||0);
  // Saison (src/seasons219.js) : le froid conserve les corps, la chaleur hâte le mal.
  const rot=()=>g.seasons219?.factor?.('rot')||1;
  // Nécropole : facteurs du bûcher et de la fosse, lus chez leur propriétaire ; 1 sans elle.
  const boost=()=>{const b=g.greatWorks217?.corpses?.();return{pyre:b?.pyre>0?b.pyre:1,pit:b?.pit>0?b.pit:1};};
  const pitCapacity=()=>F.capacity*boost().pit;
  // Chaleur : la saison (`rot`, comptée ici une seule fois) et le front. En été, le temps sec est une canicule et ne ralentit plus rien.
  const dog=()=>placed()&&g.seasons219?.current?.()?.id==='summer'&&rain()<1;
  const pace=()=>(dog()?R.heat.summerDry:rain())*rot();
  // Nécropole : corps à traiter gardés au froid.
  const tomb=()=>placed()&&Boolean(g.greatWorks217?.done?.('necropolis')),kept=()=>tomb()?Math.min(state.pending,N.keep):0;
  // Part de la charge des murs comptée par la maladie : elle remonte au calme, corps après corps qui se décomposent.
  const ripe=()=>settling()?S.siegeWalls:state.ripe??1;
  const pitBodies=()=>state.pitFill*boost().pit;

  // ——— Secteurs ———
  // Relevé des enceintes tenu par les secteurs, brèches comprises : une enceinte percée garde son rang et sa maladie.
  const rings=()=>{try{return g.sectors219?.rings?.()||g.districts?.rings?.()||[];}catch(error){return[];}};
  // Un secteur par ligne, du centre vers dehors : ses corps, ses habitants (part des logements), son seuil. Sans enceinte, la cité
  // entière est le secteur de rang 1, celui que la première enceinte reprendra.
  function survey(){
   const list=rings().slice(0,MAX_RANK),people=g.population||0;
   const rows=list.map((ring,i)=>({rank:ring.rank,name:ring.name,zone:e=>ring.contains(e)&&!list[i-1]?.contains(e),works:ring.works.length,walls:0,other:0,homes:0}));
   rows.push(list.length?{rank:0,name:'Dehors',zone:e=>!list.at(-1).contains(e),walls:0,other:0,homes:0}:{rank:1,name:'La cité',zone:()=>true,walls:0,other:0,homes:0});
   const owner=new Map();list.forEach((ring,i)=>{for(const w of[...ring.works,...(ring.strayWorks||[])])owner.set(w.id,rows[i]);});
   const at=e=>rows.find(r=>r.zone(e))||rows.at(-1);
   for(const b of g.world?.buildings?.values?.()||[]){
    if(b.dead||!b.completed)continue;
    if(b.def?.wall&&b.corpseLoad>0)(owner.get(b.id)||at(b)).walls+=b.corpseLoad;
    if(b.def?.housing>0&&!g.sectors219?.out?.(b))at(b).homes+=b.def.housing;
   }
   rows[0].other+=state.pending-kept();
   rows[Math.max(0,list.length-1)].other+=g.earthworks217?.moatBodies?.()||0;
   // Une fosse que des murs ont enfermée empoisonne le secteur où elle se trouve.
   if(state.pitOpen&&state.pitSite&&list.length){const row=at(box('pit',state.pitSite));if(row.rank>0)row.other+=pitBodies();}
   const homes=rows.reduce((n,r)=>n+r.homes,0),known=new Map((state.sectors||[]).map(s=>[s.rank,s.exposure]));
   return rows.map((r,i)=>{const share=homes>0?r.homes/homes:i?0:1,exposure=known.get(r.rank)||0;return{rank:r.rank,name:r.name,zone:r.zone,bodies:r.walls+r.other,load:r.walls*ripe()+r.other,share,cap:threshold(people*share)+(r.works||0)*Z.perWork,exposure,stage:stage(exposure)};});
  }
  // Secteur habité le plus atteint : c'est lui que lisent la radio, les échéances et le choix du malade.
  const worst=(rows=survey())=>rows.filter(r=>r.share>0).reduce((a,b)=>b.exposure>(a?.exposure||0)?b:a,null);
  const where=()=>{if(!placed()||!(state.exposure>0))return'';const rows=survey();return rows.length>1?worst(rows)?.name||'':'';};
  const SHORT=['','trop de corps','odeur des corps','odeur des corps','fièvre','fièvre','la fièvre tue'];
  const sectorText=rank=>open()&&placed()?SHORT[survey().find(r=>r.rank===rank)?.stage||0]:'';
  // Une seconde de maladie dans chaque secteur. Rend la part de la cité dont le moral souffre.
  function spread(dt){
   if(settling())state.ripe=S.siegeWalls;
   else if(state.ripe!==undefined){state.ripe+=dt*(1-S.siegeWalls)/Z.ripenSeconds;if(state.ripe>=1)delete state.ripe;}
   // Un rang disparu (enceinte démontée) rend sa maladie au secteur qui le remplace : ouvrir un mur ne guérit personne.
   const rows=survey(),top=Math.max(...rows.map(r=>r.rank));
   for(const s of state.sectors||[])if(!rows.some(r=>r.rank===s.rank)){const row=rows.find(r=>r.rank===top);row.exposure=Math.max(row.exposure,s.exposure);}
   const own=rows.map(r=>r.load>=r.cap*(r.exposure>0?S.clearRatio:1)),step=dt*pace();
   const next=rows.map((r,i)=>own[i]?Math.min(MAX,r.exposure+step)
    :r.share>0&&[i-1,i+1].some(j=>own[j]&&stage(rows[j].exposure)>=Z.from)?Math.min(Z.spreadCap,r.exposure+step*Z.spread):0);
   state.sectors=rows.map((r,i)=>({rank:r.rank,exposure:next[i]})).filter(s=>s.exposure>0);if(!state.sectors.length)delete state.sectors;
   state.exposure=Math.max(0,...rows.map((r,i)=>r.share>0?next[i]:0));
   state.sick=Math.min(state.sick,sickSlots(state.exposure));state.deaths=Math.min(state.deaths,deathSlots(state.exposure));announced=Math.min(announced,stage(state.exposure));
   return rows.reduce((n,r,i)=>n+(stage(next[i])>=2?r.share:0),0);
  }

  // ——— Lieux ———
  const rects=()=>[...(state.closed||[]).map(c=>({...box('pit',c),why:'Fosse refermée : le sol n’est pas encore sûr'})),...(state.pitSite?[{...box('pit',state.pitSite),why:'Emprise d’une fosse'}]:[]),...(state.pyreSite?[{...box('pyre',state.pyreSite),why:'Emprise du bûcher'}]:[])];
  let bound=null,moving=null;
  // La lecture d'emplacement du monde refuse ensuite ces cases à tout ouvrage, comme pour un puits (src/city-water219.js).
  function bind(){
   const w=g.world;if(!w||bound===w||typeof w.placement!=='function')return;bound=w;
   const place=w.placement.bind(w);
   w.placement=(def,gx,gy,rotation=0,...rest)=>{
    const result=place(def,gx,gy,rotation,...rest);if(!result.valid||!placed())return result;
    const d=def?.id&&Object.hasOwn(C.BUILDINGS,def.id)&&typeof w.definition==='function'?w.definition(def.id)||def:def,[a,b]=Array.isArray(d?.size)?d.size:[1,1],[cw,ch]=Math.abs(rotation)%2===1?[b,a]:[a,b];
    const area={left:gx*TILE,top:gy*TILE,right:(gx+cw)*TILE,bottom:(gy+ch)*TILE},hit=rects().find(r=>r.why!==moving&&crosses(area,r));
    return hit?{valid:false,reason:hit.why}:result;
   };
  }
  const gap=(a,b)=>Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))/TILE;
  const buildings=()=>[...(g.world?.buildings?.values?.()||[])].filter(b=>!b.dead);
  // Ce que le bûcher embraserait à cette place : même règle et même portée que la propagation des incendies.
  const kindles=area=>{const F=C.Siege;return F?buildings().find(b=>b.completed&&F.susceptibility(b)&&F.edgeDistance(area,b)<=F.RULES.spreadGap)||null:null;};
  function siteQuote(kind,gx,gy){
   const core=g.core?.();if(!L219[kind]||!core||!Number.isInteger(gx)||!Number.isInteger(gy))return{ok:false,reason:'Case illisible.'};
   const [w,h]=L219[kind].size,a=box(kind,{gx,gy}),no=reason=>({ok:false,reason});bind();
   if(Math.max(Math.abs(a.x-core.x),Math.abs(a.y-core.y))>L219.reach*TILE)return no('Trop loin du dépôt');
   if(kind==='pit'){
    const last=rings().at(-1);
    if(last)for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(last.contains({x:(gx+x+.5)*TILE,y:(gy+y+.5)*TILE}))return no('Une fosse se creuse hors des murs');
    if(buildings().some(b=>b.def?.housing>0&&gap(a,b)<L219.pit.homeGap))return no('À moins de '+L219.pit.homeGap+' cases d’un logement');
   }
   moving=kind==='pyre'?'Emprise du bûcher':null;
   try{for(let y=0;y<h;y++)for(let x=0;x<w;x++){const q=g.world.placement(C.BUILDINGS.perimeterLight,gx+x,gy+y,0);if(!q.valid)return no(q.reason||'Emplacement occupé');}}finally{moving=null;}
   return{ok:true,risk:kind==='pyre'?kindles(a)?.def.name||null:null};
  }
  // Première place libre autour du dépôt, du plus près au plus loin : sert quand aucune case n'est donnée.
  function freeSpot(kind){
   const core=g.core?.();if(!core)return null;const cx=C.grid(core.x)-1,cy=C.grid(core.y)-1;
   for(let r=4;r<=L219.reach;r++)for(let k=-r;k<=r;k++)for(const [x,y]of[[k,r],[k,-r],[r,k],[-r,k]]){const q=siteQuote(kind,cx+x,cy+y);if(q.ok&&!q.risk)return{gx:cx+x,gy:cy+y};}
   return null;
  }
  function settle(kind,gx,gy){
   const at=gx===undefined?freeSpot(kind):{gx,gy};if(!at)return{ok:false,reason:kind==='pit'?'Aucune place libre pour une fosse hors des murs.':'Aucune place libre pour un bûcher.'};
   const q=siteQuote(kind,at.gx,at.gy);return q.ok?{ok:true,site:{gx:at.gx,gy:at.gy,hits:0}}:q;
  }
  function pyreQuote(){
   const closed=gate();if(closed)return{ok:false,reason:closed};
   if(!placed())return{ok:false,reason:'Le bûcher de cette campagne reste au dépôt.'};
   if(state.pyre)return{ok:false,reason:'Éteignez d’abord le bûcher.'};
   return ordered()?{ok:true}:{ok:false,reason:DEPOT};
  }
  function placePyre(gx,gy){
   const q=pyreQuote();if(!q.ok)return q;const r=settle('pyre',gx,gy);if(!r.ok)return r;
   state.pyreSite=r.site;g.notify?.('Bûcher placé : allumez-le au dépôt quand des corps attendent.','good');g.audio?.build?.();g.save?.(false);return{ok:true};
  }
  // La horde frappe le bûcher allumé et la fosse ouverte ou en chantier, avec la règle des grands ouvrages.
  function strike(kind,damage){
   const s=state[kind+'Site'];if(!s)return false;
   const first=!(s.hits>0);s.hits=Math.min(L219[kind].health,s.hits+damage);
   if(s.hits<L219[kind].health){if(first)g.notify?.(kind==='pit'?'Fosse attaquée par la horde.':'Bûcher attaqué par la horde.','danger');return true;}
   if(kind==='pyre'){delete state.pyreSite;out('Bûcher dispersé par la horde : '+whole(state.pending)+' corps restent à traiter. Il faut lui choisir une autre place.','danger');return false;}
   const back=pitBodies()*L219.pit.spill;
   if(back>0){state.pending=Math.min(MAX,state.pending+back);state.buried=Math.max(0,state.buried-back);}
   shut(state.pitFill>0);
   g.notify?.(back>=1?'Fosse éventrée par la horde : '+whole(back)+' corps sont de nouveau à traiter.':'Chantier de fosse détruit par la horde.','danger');return false;
  }
  const targets=()=>!placed()?[]:[...(state.pitSite?['pit']:[]),...(state.pyre?['pyre']:[])].map(kind=>({id:kind+'219',...box(kind,state[kind+'Site']),hit:damage=>strike(kind,damage)}));
  // Fin d'une fosse : le trou se referme ; s'il tient des corps, son sol reste pris quelques assauts.
  function shut(filled){
   if(filled&&state.pitSite)(state.closed??=[]).push({gx:state.pitSite.gx,gy:state.pitSite.gy,wave:Math.max(0,g.wave||0)});
   delete state.pitSite;state.pitOpen=false;state.pitFill=0;state.pitLeft=0;
  }
  // Rythme de la fosse : le trajet depuis le dépôt compte.
  function pitPace(s=state.pitSite){
   const core=g.core?.();if(!placed()||!s||!core)return 1;
   const a=box('pit',s),d=Math.hypot(a.x-core.x,a.y-core.y)/TILE,P=L219.pit;return 1-(1-P.farPace)*C.clamp((d-P.near)/(L219.reach-P.near),0,1);
  }
  const hunted=()=>{const s=placed()&&state.pitSite;if(!s)return false;const a=box('pit',s);return Boolean(g.nearestZombie?.(a.x,a.y,L219.pit.threat*TILE));};
  // Corps laissés par district (src/districts.js), lecture seule : la charge au pied des ouvrages de chaque enceinte, les
  // corps à traiter au dépôt dans le district du centre, le reste des murs dehors, les douves à part. La somme est `left()`.
  // La maladie reste comptée pour toute la cité : son seuil suit la population, qui n'est pas répartie par district, et un
  // district change de rang quand une enceinte s'ouvre, ce qu'une exposition sauvegardée par district ne suivrait pas.
  function byDistrict(){
   if(!open())return Object.freeze({districts:Object.freeze([]),moat:0});
   let rings=[];try{rings=g.districts?.rings?.()||[];}catch(error){rings=[];}
   const rows=rings.map(ring=>({rank:ring.rank,name:ring.name,walls:0,pending:0}));let ringed=0;
   rings.forEach((ring,index)=>{for(const work of [...ring.works,...(ring.strayWorks||[])])if(!work.dead&&work.completed&&work.def?.wall&&work.corpseLoad>0){rows[index].walls+=work.corpseLoad;ringed+=work.corpseLoad;}});
   const outside={rank:0,name:'Dehors',walls:Math.max(0,walls()-ringed),pending:0};
   (rows[0]||outside).pending=state.pending;rows.push(outside);
   return Object.freeze({districts:Object.freeze(rows.map(row=>Object.freeze({...row,bodies:row.walls+row.pending}))),moat:g.earthworks217?.moatBodies?.()||0});
  }
  function districtText(){
   if(placed()){const rows=survey();return rows.length<2?null:rows.filter(r=>r.share>0||r.bodies>=1).map(r=>r.name+' '+whole(r.load)+(r.share>0?' sur '+whole(r.cap)+' supportés':', inhabité')+(r.stage?' ('+SHORT[r.stage]+')':'')).join(' · ')+'.';}
   const view=byDistrict();if(view.districts.length<2)return null;
   return view.districts.map(d=>d.name+' '+whole(d.bodies)+(d.pending>=1?' (dont '+whole(d.pending)+' à traiter au dépôt)':'')).join(' · ')+(view.moat>=1?' · douves '+whole(view.moat):'')
    +'. La salubrité se compte pour toute la cité : le seuil suit la population entière.';
  }
  const clinic=()=>{for(const b of g.world?.buildings?.values?.()||[])if(b.type==='clinic'&&!b.dead&&b.completed&&b.powered&&b.health>0&&!b.siegeOffline&&!b.territoryOffline&&!b.dayOffline&&!b.gridOffline)return true;return false;};
  const title=u=>(C.SURVIVORS[u.kind]?.name||'survivant').toLowerCase();
  const lastWorker=u=>u.kind==='worker'&&g.units.filter(o=>live(o)&&o.kind==='worker').length<=1;
  const cost=bag=>typeof g.maintenanceAmounts==='function'?g.maintenanceAmounts(bag):Object.entries(bag).map(([k,v])=>k+' '+v).join(', ');
  // Entrée de la filière : un corps réellement retiré d'un mur ou d'un fossé reste à traiter.
  function receive(n){
   if(!open()||!(n>0)||!Number.isFinite(n))return 0;
   const before=state.pending;state.pending=Math.min(MAX,before+n);return state.pending-before;
  }
  const handsFree=()=>Boolean(g.expansions.canAct()&&!g.expansions.busy('corpseChain217')&&!(g.player.reload>0)&&!g.selectedBuild&&!g.fieldcraft?.context?.().mounted&&!g.frontier?.position?.()?.active&&!g.player.regionAbsent&&!g.expeditions?.driving?.());
  function atDepot(){const core=g.core();return Boolean(handsFree()&&core&&g.workerCanWorkAt(g.player,core,R.reach));}
  // Un lieu se décide au dépôt ; le geste en main, le Commandant marche jusqu'à la place, que la caméra ne montre pas toujours de là.
  let inHand=false;const ordered=()=>inHand?handsFree():atDepot();
  const DEPOT='Décidez-le au dépôt de D-17, à pied et les mains libres.';
  function gate(){return !active()?'Cette campagne ne suit pas la filière des corps.':!open()?'La filière des corps viendra à l’âge '+START+'.':null;}
  function lightQuote(fuel){
   if(!FUELS.includes(fuel))return{ok:false,reason:'Combustible inconnu.'};
   const closed=gate();if(closed)return{ok:false,reason:closed};
   if(state.pyre)return{ok:false,reason:'Le bûcher brûle déjà.'};
   if(!(state.pending>=1))return{ok:false,reason:'Aucun corps à brûler : le bûcher reçoit les corps déblayés.'};
   if(!((g.resources?.[fuel]||0)>=P.cost[fuel]))return{ok:false,reason:'Pas de '+FUEL_NAMES[fuel]+' au dépôt.'};
   if(!atDepot())return{ok:false,reason:DEPOT};
   return{ok:true};
  }
  function light(fuel){
   const q=lightQuote(fuel);if(!q.ok)return q;
   if(placed()&&!state.pyreSite){const r=settle('pyre');if(!r.ok)return r;state.pyreSite=r.site;}
   state.pyre=fuel;heat=0;g.refreshMetrics?.(true);
   g.notify?.('Bûcher allumé au '+FUEL_NAMES[fuel]+' : '+whole(state.pending)+' corps à brûler. Sa fumée se voit de loin : signature +'+P.signature+' tant qu’il brûle.');
   g.audio?.ui?.();g.save(false);return{ok:true};
  }
  function out(message,tone){state.pyre=null;g.refreshMetrics?.(true);g.notify?.(message,tone);}
  function douseQuote(){
   if(!state.pyre)return{ok:false,reason:'Aucun bûcher ne brûle.'};
   return atDepot()?{ok:true}:{ok:false,reason:DEPOT};
  }
  function douse(){const q=douseQuote();if(!q.ok)return q;out('Bûcher éteint : '+whole(state.pending)+' corps restent à traiter.','normal');g.audio?.ui?.();g.save(false);return{ok:true};}
  function pitQuote(){
   const closed=gate();if(closed)return{ok:false,reason:closed};
   if(state.pitOpen)return{ok:false,reason:'Une fosse est déjà ouverte.'};
   if(state.pitLeft>0)return{ok:false,reason:'Fosse en chantier : encore '+C.formatTime(state.pitLeft)+'.'};
   if(sieged())return{ok:false,reason:'Aucune fosse ne s’ouvre de l’alerte à la fin de l’assaut.'};
   if(!crew())return{ok:false,reason:'Aucun ouvrier présent pour creuser.'};
   if((state.closed?.length||0)>=L219.pit.max)return{ok:false,reason:'Trop de fosses refermées autour de D-17 : leur sol sert de nouveau après '+L219.pit.rest+' assauts.'};
   if(!C.canAfford(g.resources,F.cost))return{ok:false,reason:'Stock insuffisant : il faut '+cost(F.cost)+'.'};
   if(!ordered())return{ok:false,reason:DEPOT};
   return{ok:true,cost:F.cost};
  }
  function openPit(gx,gy){
   const q=pitQuote();if(!q.ok)return q;
   let site=null;if(placed()){const r=settle('pit',gx,gy);if(!r.ok)return r;site=r.site;}
   if(!C.spend(g.resources,q.cost))return{ok:false,reason:'Stock insuffisant.'};
   state.pitLeft=F.digSeconds;if(site)state.pitSite=site;
   g.notify?.('Fosse en chantier : '+C.formatTime(F.digSeconds)+' de terrassement par les ouvriers, arrêté pendant les assauts. Elle recevra '+whole(pitCapacity())+' corps'+necropolis()+'.');
   g.audio?.build?.();g.save(false);return{ok:true};
  }
  // ——— Amas : murs chargés, face extérieure, incendie, affaissement ———
  const WHERE={north:'au nord',east:'à l’est',south:'au sud',west:'à l’ouest'};
  const heaped=(b,min)=>Boolean(b&&!b.dead&&b.completed&&b.def?.wall&&b.corpseLoad>=min);
  const away=(b,x,y)=>Math.hypot(Math.max(0,b.left-x,x-b.right),Math.max(0,b.top-y,y-b.bottom));
  const sideOf=b=>root.DeadwallBattlefield.direction(g.core(),b);
  // Bande de `depth` unités au pied de la face extérieure ; un rempart de citadelle s'encombre sur ses quatre faces.
  function foot(b,x,y,depth){
   if(C.VerticalCitadel175.bases[b.type]){const d=away(b,x,y);return d>0&&d<=depth;}
   const side=sideOf(b),flat=side==='north'||side==='south',along=flat?x:y,out=side==='north'?b.top-y:side==='south'?y-b.bottom:side==='west'?b.left-x:x-b.right;
   return out>=-4&&out<=depth&&along>=(flat?b.left:b.top)-8&&along<=(flat?b.right:b.bottom)+8;
  }
  const blaze=id=>state.heapFires?.find(f=>f.id===id)||null,alight=id=>Boolean(blaze(id));
  // Foyer vu par la propagation et les peintres : la bande de l'amas, pas le mur.
  function hearth(b){
   const side=sideOf(b),d=H.depth,flat=side==='north'||side==='south',box={left:b.left,right:b.right,top:b.top,bottom:b.bottom};
   if(side==='north'){box.bottom=b.top;box.top=b.top-d;}else if(side==='south'){box.top=b.bottom;box.bottom=b.bottom+d;}else if(side==='west'){box.right=b.left;box.left=b.left-d;}else{box.left=b.right;box.right=b.right+d;}
   return{id:b.id,side,flat,...box,x:(box.left+box.right)/2,y:(box.top+box.bottom)/2};
  }
  const fires=()=>open()?(state.heapFires||[]).flatMap(f=>{const b=g.world?.buildings?.get(f.id);return b&&!b.dead?[{...hearth(b),age:f.age,load:b.corpseLoad,light:H.light}]:[];}):[];
  // Amas le plus haut à portée du Commandant.
  function heapNear(){
   const p=g.player;let best=null;
   for(const b of g.world?.buildings?.values?.()||[])if(heaped(b,H.min)&&!alight(b.id)&&away(b,p.x,p.y)<=H.reach&&(!best||b.corpseLoad>best.corpseLoad))best=b;
   return best;
  }
  function burnQuote(){
   const closed=gate();if(closed)return{ok:false,reason:closed};
   if((state.heapFires?.length||0)>=H.max)return{ok:false,reason:'Trop d’amas brûlent déjà.'};
   if(!handsFree())return{ok:false,reason:'Il faut être à pied dans la cité, les mains libres.'};
   const b=heapNear();if(!b)return{ok:false,reason:'Approchez-vous à '+Math.round(H.reach/C.TILE)+' m d’un mur chargé d’au moins '+H.min+' corps.'};
   if(!((g.resources?.fuel||0)>=H.fuel))return{ok:false,reason:'Il faut '+H.fuel+' carburant au dépôt.'};
   return{ok:true,id:b.id,side:sideOf(b),bodies:b.corpseLoad};
  }
  function burnHeap(){
   const q=burnQuote();if(!q.ok)return q;
   g.resources.fuel-=H.fuel;(state.heapFires??=[]).push({id:q.id,age:0});g.refreshMetrics?.(true);
   g.notify?.('Amas incendié '+WHERE[q.side]+' : '+whole(q.bodies)+' corps. Sa lueur et sa fumée attirent (signature +'+H.signature+') ; ce qui est inflammable à côté peut prendre.','danger');
   g.audio?.ui?.();g.save(false);return{ok:true};
  }
  function burnHeaps(dt){
   const wet=Math.max(0,Math.min(1,Number(g.weather)||0)),pace=(1-wet*.5)*(g.seasons219?.factor?.('fire')??1);let ended=false;
   for(const f of [...state.heapFires]){
    const b=g.world.buildings.get(f.id);let done=!heaped(b,EPS);
    if(!done){
     const before=f.age,used=g.shedCorpses219(b,(H.perSecond+H.share*b.corpseLoad)*pace*dt);
     state.burned=Math.min(MAX,state.burned+used);f.age=Math.min(H.maxSeconds,before+dt);
     const every=C.Siege?.RULES?.spreadSeconds||4,beat=t=>Math.floor((t-H.heatSeconds)/every);
     if(f.age>=H.heatSeconds&&(before<H.heatSeconds||beat(f.age)>beat(before))){const hit=g.siege?.radiate219?.({...hearth(b),id:0});if(hit)g.notify?.('L’amas en feu a embrasé '+hit.def.name+'.','danger');}
     done=b.corpseLoad<.5||f.age>=H.maxSeconds;
     if(done)g.notify?.(b.corpseLoad<.5?'Amas consumé '+WHERE[sideOf(b)]+'.':'Le feu de l’amas s’étouffe '+WHERE[sideOf(b)]+' : '+whole(b.corpseLoad)+' corps restent.','normal');
     if(b.corpseLoad<.5)state.burned=Math.min(MAX,state.burned+g.shedCorpses219(b,.5));
    }
    if(done){state.heapFires.splice(state.heapFires.indexOf(f),1);ended=true;}
   }
   if(!state.heapFires.length)delete state.heapFires;if(ended)g.refreshMetrics?.(true);
  }
  // Affaissement : les dégâts reçus au pied s'ajoutent ; à chaque palier, une tranche glisse et la rampe est relue.
  let strain=new Map(),slipped=-Infinity;
  function slide(b,damage){
   if(!active()||!heaped(b,L.min)||!(damage>0)||!Number.isFinite(damage))return 0;
   let sum=(strain.get(b.id)||0)+damage,gone=0;
   while(sum>=L.damage&&b.corpseLoad>0){sum-=L.damage;gone+=g.shedCorpses219(b,Math.max(L.bodies,b.corpseLoad*L.share));}
   if(!gone){strain.set(b.id,sum);return 0;}
   if(b.corpseLoad>0)strain.set(b.id,sum);else strain.delete(b.id);
   receive(gone);g.hordeMass219?.shake?.(b.id);
   g.floaters?.push({x:b.x,y:b.y-18,text:'L’AMAS GLISSE',color:'#d2b48a',life:1,maxLife:1});
   const now=Number(g.elapsed)||0;if(now<slipped||now-slipped>=L.noticeSeconds){slipped=now;g.notify?.('L’amas '+WHERE[sideOf(b)]+' s’affaisse sous les tirs : ceux qui montaient retombent.','good');}
   return gone;
  }
  function footOf(x,y){for(const b of g.world?.buildings?.values?.()||[])if(heaped(b,L.min)&&foot(b,x,y,L.depth))return b;return null;}
  // Coup reçu au sol. `radius` : souffle, plein au centre et nul au bord, sur tous les amas qu'il atteint.
  function struck(x,y,damage,radius=0){
   if(!active()||!Number.isFinite(x)||!Number.isFinite(y))return 0;
   if(!(radius>0)){const b=footOf(x,y);return b?slide(b,damage):0;}
   let gone=0;for(const b of [...g.world.buildings.values()]){if(!heaped(b,L.min))continue;const d=away(b,x,y);if(d<radius)gone+=slide(b,damage*L.blast*(1-d/radius));}return gone;
  }
  // Tir visé du Commandant : la balle s'arrête au pied visé, dans l'amas ou dans l'infecté qui s'y presse.
  const shoot=g.shootPlayer;
  if(typeof shoot==='function')g.shootPlayer=function(...args){
   const first=this.projectiles?.length||0,result=shoot.apply(this,args),i=this.input,b=active()&&i&&!i.touchFire&&this.projectiles.length>first?footOf(i.mouseWorldX,i.mouseWorldY):null;
   if(b)for(const p of this.projectiles.slice(first)){p.heap219=b;p.range=Math.min(p.range,Math.hypot(i.mouseWorldX-p.x,i.mouseWorldY-p.y));}
   return result;
  };
  const flight=g.updateProjectiles;
  if(typeof flight==='function')g.updateProjectiles=function(...args){
   const aimed=this.projectiles.filter(p=>p.heap219&&!p.dead),result=flight.apply(this,args);
   for(const p of aimed)if(p.dead&&foot(p.heap219,p.x,p.y,L.depth))slide(p.heap219,p.damage);
   return result;
  };
  const destroy=g.destroyBuilding;
  if(typeof destroy==='function')g.destroyBuilding=function(b,...rest){
   const radius=b&&!b.dead&&b.completed?b.def?.explosive||0:0,result=destroy.call(this,b,...rest);
   if(radius>0&&b.dead&&!this.gameOver)struck(b.x,b.y,120,radius);return result;
  };
  // Geste sur place : ACTION / E maintenue près d'un amas, si rien d'autre n'occupe la touche.
  let held=0;
  const interaction=g.updateInteraction;
  if(typeof interaction==='function')g.updateInteraction=function(dt,...rest){
   const result=interaction.call(this,dt,...rest);
   if(this.interactionText||!open()||this.state!=='playing'||this.paused||this.gameOver||!(dt>0)||!Number.isFinite(dt)||!burnQuote().ok){held=0;return result;}
   held=this.input?.keys?.has?.('KeyE')?held+dt:0;
   if(held>=H.holdSeconds-EPS){held=0;burnHeap();return result;}
   this.interactionText=held?'Incendier l’amas · '+Math.floor(held)+' / '+H.holdSeconds+' s':'ACTION / E ('+H.holdSeconds+' s) : incendier l’amas · '+H.fuel+' carburant';
   return result;
  };

  // ——— Porteurs ———
  const member=id=>state.crew?.find(c=>c.id===id)||null,isAssigned=id=>Boolean(member(id)),jobs=new Map();
  let loading=null;
  const elsewhere=id=>{const t=g.territories?.snapshot?.();return Boolean(g.siege?.isAssigned(id)||g.citadel?.isEscort(id)||g.infrastructure?.isAssigned(id)||g.salvage?.isAssigned(id)||g.expeditions?.isAssigned(id)||g.vertical175?.population?.isAssigned(id)||t?.withdrawing?.includes(id)||Object.values(t?.sectors||{}).some(s=>s.workerId===id));};
  const bodies=()=>(g.unitRemains218?.remains?.()||[]).filter(r=>!r.settled);
  const work=()=>bodies().length>0||[...(g.world?.buildings?.values?.()||[])].some(b=>heaped(b,1));
  const volunteer=()=>g.units.filter(u=>present(u)&&u.kind==='worker'&&!isAssigned(u.id)&&!elsewhere(u.id)&&!g.cityLaws219?.held?.(u.id)).sort((a,b)=>a.id-b.id)[0]||null;
  function assignQuote(){
   const closed=gate();if(closed)return{ok:false,reason:closed};
   if((state.crew?.length||0)>=Q.max)return{ok:false,reason:'Équipe complète : '+Q.max+' porteurs au plus.'};
   if(!g.canIssueCommand())return{ok:false,reason:'Aucun ordre possible maintenant.'};
   return volunteer()?{ok:true}:{ok:false,reason:'Aucun ouvrier libre.'};
  }
  function assignBearer(){
   const q=assignQuote();if(!q.ok)return q;
   const u=volunteer();(state.crew??=[]).push({id:u.id,load:0});u.navigation=null;
   g.notify?.('Un ouvrier est affecté au transport des corps.','normal');g.audio?.ui?.();g.save(false);return{ok:true};
  }
  // Un porteur qui part ou qui meurt laisse sa charge à traiter : aucun corps ne disparaît.
  function dismiss(c){state.crew.splice(state.crew.indexOf(c),1);if(!state.crew.length)delete state.crew;jobs.delete(c.id);receive(c.load);const u=g.units.find(u=>u.id===c.id);if(u){u.state='idle';u.think=0;u.navigation=null;}}
  function releaseBearer(){
   if(!state.crew?.length)return{ok:false,reason:'Aucun porteur affecté.'};if(!g.canIssueCommand())return{ok:false,reason:'Aucun ordre possible maintenant.'};
   dismiss(state.crew[state.crew.length-1]);g.audio?.ui?.();g.save(false);return{ok:true};
  }
  // Où porter : fosse ouverte, bûcher allumé ou nécropole achevée, au plus près et accessible ; sinon le dépôt.
  function destination(u){
   const list=marks().filter(m=>m.id==='pyre'||!m.digging).map(m=>({id:m.id,x:m.x,y:m.y,label:m.id==='pyre'?'au bûcher':'à la fosse',reach:m.reach||0})),n=g.greatWorks217?.done?.('necropolis')&&g.greatWorks217.sites?.().necropolis;
   if(n)list.push({id:'necropolis',x:(n.gx+n.w/2)*C.TILE,y:(n.gy+n.h/2)*C.TILE,label:'à la nécropole',reach:Math.max(n.w,n.h)*C.TILE/2});
   const far=p=>(p.x-u.x)**2+(p.y-u.y)**2,core=g.core();
   return list.filter(p=>g.workerJobAvailable(u,'bear:'+p.id)).sort((a,b)=>far(a)-far(b))[0]||{id:'depot',x:core.x,y:core.y,label:'au dépôt',building:core};
  }
  // `danger` : la menace que le moteur voit près de lui, s'il y en a une.
  function updateAssignedUnit(u,dt,danger=null){
   const c=u&&member(u.id);if(!c||!open()||!live(u)||!(dt>0)||!Number.isFinite(dt))return false;
   const core=g.core();if(!core)return false;
   if(g.cityLaws219?.steer?.(u,dt))return true;
   const job=jobs.get(u.id)||{lift:0,body:null,text:''};jobs.set(u.id,job);u.targetNode=-1;
   if(danger){u.state='flee';job.lift=0;job.body=null;job.text='se replie';g.moveUnitToward(u,core,dt,u.speed*C.NPC_RULES.fleeSpeedMultiplier);return true;}
   if(g.workerOrder==='retreat'){job.text='en repli';g.retreatWorker(u,core,dt);return true;}
   if(u.carry>0&&u.carryType){u.state='return';job.text='rend sa récolte';g.depositWorker(u,core,dt);return true;}
   const deliver=()=>{
    const p=destination(u);u.state='return';job.text='porte '+whole(c.load)+' corps '+p.label;
    if(g.workerCanWorkAt(u,p.building||p,Q.drop+(p.reach||0))){receive(c.load);c.load=0;job.wall=null;u.state='idle';}else g.moveWorkerToJob(u,p.building||p,dt,'bear:'+p.id);
   };
   // De l'alerte à la fin de l'assaut, personne ne sort chercher un corps : la charge déjà prise est rentrée, puis on attend.
   if(sieged()){
    job.lift=0;job.body=null;if(c.load>0){deliver();return true;}
    u.state='idle';job.text='attend au dépôt la fin de l’assaut';if(!g.workerCanWorkAt(u,core,C.WORKER_RULES.retreatRadius))g.moveUnitToward(u,core,dt);return true;
   }
   if(c.load>=Q.carry-EPS){deliver();return true;}
   // Une dépouille peut se relever : elle passe avant les amas. Un corps, un porteur.
   if(!(c.load>0)){
    const taken=new Set([...jobs].filter(([id])=>id!==u.id).map(([,j])=>j.body)),list=bodies().filter(r=>!taken.has(r.id)&&g.workerJobAvailable(u,'bear:'+r.id));
    const r=list.find(r=>r.id===job.body)||list.sort((a,b)=>(a.x-u.x)**2+(a.y-u.y)**2-(b.x-u.x)**2-(b.y-u.y)**2)[0];
    if(r){
     if(job.body!==r.id){job.body=r.id;job.lift=0;}
     u.state='clear';u.targetBuilding=-1;
     if(!g.workerCanWorkAt(u,r,Q.range)){job.text='va chercher une dépouille';g.moveWorkerToJob(u,r,dt,'bear:'+r.id);return true;}
     job.text='lève une dépouille';job.lift+=dt;g.recordActorAction159?.(u,'clear',1.2,{continuous:true,facing:Math.atan2(r.y-u.y,r.x-u.x)});
     if(job.lift>=Q.liftSeconds-EPS){job.lift=0;job.body=null;if(g.unitRemains218.lift(r.id)){c.load=1;job.single=true;}}
     return true;
    }
    job.body=null;job.single=false;
   }
   if(job.single){deliver();return true;}
   let wall=g.world.buildings.get(job.wall);if(!heaped(wall,EPS)||alight(wall.id)||!g.workerJobAvailable(u,'clear:'+wall.id))wall=c.load>0?null:g.workerCleanupTarget(u);
   if(!wall||wall.corpseLoad<1&&!(c.load>0)){
    if(c.load>0){deliver();return true;}
    job.wall=null;u.state='idle';job.text='attend : aucun corps à porter';if(!g.workerCanWorkAt(u,core,C.WORKER_RULES.retreatRadius))g.moveUnitToward(u,core,dt,u.speed*.6);return true;
   }
   job.wall=wall.id;u.state='clear';u.targetBuilding=wall.id;const p=g.workerCleanupPoint(u,wall);
   if(!g.workerCanWorkAt(u,p,C.WORKER_RULES.cleanupRange)){job.text='va au pied du mur';g.moveWorkerToJob(u,p,dt,'clear:'+wall.id);return true;}
   job.text='charge des corps';loading=c;try{g.clearCorpsesWithWorker(u,wall,dt*(g.balance217?.effort?.()??1)*calmPace());}finally{loading=null;}
   g.recordActorAction159?.(u,'clear',1.2,{continuous:true,facing:Math.atan2(wall.y-u.y,wall.x-u.x)});return true;
  }
  const drawUnit=g.drawUnit;
  if(typeof drawUnit==='function')g.drawUnit=function(ctx,u,...rest){
   const result=drawUnit.call(this,ctx,u,...rest);
   if(member(u?.id)?.load>0){ctx.save();ctx.translate(u.x-Math.cos(u.facing||0)*15,u.y-Math.sin(u.facing||0)*15);ctx.rotate(u.facing||0);ctx.fillStyle='#4a4338';ctx.fillRect(-11,-6,22,12);ctx.fillStyle='#8c8471';ctx.fillRect(-9,-4,18,8);ctx.restore();}
   return result;
  };
  function burn(dt){
   const fuel=state.pyre,per=P.cost[fuel],stock=Math.max(0,g.resources[fuel]||0);
   const want=Math.min(state.pending,P.perSecond*boost().pyre*dt),done=Math.min(want,stock/per);
   if(placed()){
    // Braises : passé le délai, même battement que la propagation des incendies.
    const every=C.Siege?.RULES?.spreadSeconds||4,wait=L219.pyre.heatSeconds,before=heat;heat+=dt;
    if(heat>=wait&&(before<wait||Math.floor(heat/every)>Math.floor(before/every))){const hit=g.siege?.radiate219?.({id:0,...box('pyre',state.pyreSite)});if(hit)g.notify?.('Le bûcher a embrasé '+hit.def.name+'.','danger');}
   }
   if(done>0){g.resources[fuel]=Math.max(0,stock-done*per);state.pending=Math.max(0,state.pending-done);state.burned=Math.min(MAX,state.burned+done);}
   if(!(state.pending>EPS)){state.pending=0;out('Bûcher éteint : tous les corps sont brûlés.','good');}
   else if(done<want-EPS)out('Bûcher éteint faute de '+FUEL_NAMES[fuel]+' : '+whole(state.pending)+' corps restent à traiter.','danger');
  }
  // La fosse est un travail d'ouvriers : rien n'avance sans eux, ni de l'alerte à la fin de l'assaut.
  function bury(dt){
   if(sieged()||!crew()||hunted())return;
   if(state.pitLeft>0){
    state.pitLeft=Math.max(0,state.pitLeft-dt);
    if(!(state.pitLeft>0)){state.pitOpen=true;g.notify?.('Fosse ouverte : les ouvriers y ensevelissent les corps, lentement et sans fumée.','good');}
    return;
   }
   if(!state.pitOpen)return;
   // Une place de fosse ordinaire reçoit `pit` corps dans une fosse de nécropole.
   const room=boost().pit,done=Math.min(state.pending,F.perSecond*pitPace()*dt,(F.capacity-state.pitFill)*room);
   if(done>0){state.pending=Math.max(0,state.pending-done);if(!(state.pending>EPS))state.pending=0;state.pitFill+=done/room;state.buried=Math.min(MAX,state.buried+done);}
   // La fosse a pris les derniers corps pendant que le bûcher brûlait : il s'éteint, rien ne reste à brûler.
   if(state.pyre&&!(state.pending>0))out('Bûcher éteint : tous les corps sont traités.','good');
   if(state.pitFill>=F.capacity-EPS){
    shut(true);state.pitsClosed=Math.min(MAX_COUNT,state.pitsClosed+1);
    g.notify?.('Fosse pleine : elle est refermée. Il faut en ouvrir une autre pour continuer d’ensevelir.','normal');
   }
  }
  // Mise au tombeau dans la nécropole : lente, sans combustible, sans sol pris, et sans arrêt pendant l'assaut.
  function entomb(dt){
   const done=tomb()?Math.min(state.pending,N.perSecond*dt):0;if(!(done>0))return;
   state.pending-=done;if(!(state.pending>EPS))state.pending=0;state.buried=Math.min(MAX,state.buried+done);
   if(state.pyre&&!(state.pending>0))out('Bûcher éteint : tous les corps sont traités.','good');
  }
  // Habitant touché : d'abord parmi ceux qui se trouvent dans le secteur le plus atteint.
  function patient(able,order){
   const all=g.units.filter(able),zone=placed()?worst()?.zone:null,here=zone?all.filter(zone):all;return(here.length?here:all).sort(order)[0];
  }
  const inSector=()=>{const name=where();return name?' · '+name:'';};
  // Malade : le mieux portant des présents, pour que le mal gagne la cité ; l'affaiblissement ne tue jamais.
  function sicken(){
   const u=patient(present,(a,b)=>b.health/b.maxHealth-a.health/a.maxHealth||a.id-b.id);if(!u)return false;
   const harm=Math.min(u.maxHealth*S.sickDamage,u.health-1);if(!(harm>0))return false;
   g.damageUnit(u,harm);state.ill=Math.min(MAX_COUNT,state.ill+1);
   g.notify?.('Maladie : un '+title(u)+' est tombé malade. Une clinique en service le soignera contre des médicaments.'+inSector(),'danger');return true;
  }
  // Mort : le plus affaibli des présents, sauf le dernier ouvrier. Les médicaments du dépôt le sauvent s'il y en a assez.
  function die(){
   const u=patient(v=>present(v)&&!lastWorker(v),(a,b)=>a.health/a.maxHealth-b.health/b.maxHealth||a.maxHealth-b.maxHealth||a.id-b.id);if(!u)return false;
   const name=title(u),dose=clinic()?S.medicine.clinic:S.medicine.plain;
   if((g.resources.medicine||0)>=dose){
    g.resources.medicine-=dose;state.saved=Math.min(MAX_COUNT,state.saved+1);
    g.notify?.('Maladie : un '+name+' a été sauvé par '+dose+' médicaments. Les corps sont toujours là.','normal');return false;
   }
   g.damageUnit(u,u.health);if(live(u))return false;
   state.died=Math.min(MAX_COUNT,state.died+1);g.refreshMetrics?.(true);
   g.notify?.('Maladie : un '+name+' est mort dans les murs, emporté par la fièvre des charniers.'+inSector(),'danger');return true;
  }
  function sickness(dt){
   const was=state.exposure,told=announced;let share=1;
   if(placed())share=spread(dt);
   else{const load=counted(),cap=limit(),exposed=was>0?load>=cap*S.clearRatio:load>=cap;state.exposure=exposed?Math.min(MAX,was+dt*pace()):0;}
   if(!(state.exposure>0)){
    if(was>0){if(told)g.notify?.('Salubrité : la cité est assainie. La maladie recule.','good');state.sick=0;state.deaths=0;announced=0;}
    return;
   }
   const now=stage(state.exposure);
   // Le moral se perd à la mesure des habitants touchés.
   if(now>=2)g.morale=Math.max(0,g.morale-dt*S.moraleDrain*share);
   for(;announced<now;){const notice=NOTICES[++announced];if(notice)g.notify?.(notice[0]+inSector(),notice[1]);}
   // Une échéance, un habitant : un pas de temps long ne provoque jamais plusieurs malades ou morts.
   const sick=sickSlots(state.exposure),deaths=deathSlots(state.exposure);
   if(deaths>state.deaths){state.deaths=deaths;state.sick=sick;die();}
   else if(sick>state.sick){state.sick=sick;sicken();}
  }
  function tick(dt){
   if(!open()||!(dt>0)||!Number.isFinite(dt)||g.state!=='playing'||g.gameOver)return;
   for(const c of [...(state.crew||[])]){const u=g.units.find(u=>u.id===c.id);if(!live(u)||u.kind!=='worker')dismiss(c);}
   if(placed()){
    bind();
    if(state.closed){state.closed=state.closed.filter(c=>g.wave-c.wave<L219.pit.rest);if(!state.closed.length)delete state.closed;}
    if(!sieged())for(const s of[state.pitSite,state.pyreSite])if(s)s.hits=0;
   }
   if(state.heapFires)burnHeaps(dt);
   if(state.pyre)burn(dt);
   bury(dt);
   entomb(dt);
   sickness(dt);
  }
  const pyreRate=()=>P.perSecond*boost().pyre;
  const necropolis=()=>boost().pyre!==1||boost().pit!==1?' (Nécropole)':'';
  // Place parlée d'un lieu, et ce qui l'arrête.
  const spot=kind=>{const s=state[kind+'Site'];return s?' · '+(g.unitRemains218?.place?.(box(kind,s))||'dans la cité'):'';};
  const stopped=()=>sieged()?' (arrêtée pendant l’assaut)':!crew()?' (aucun ouvrier présent)':hunted()?' (arrêtée : la horde rôde à côté)':'';
  function pyreText(){return state.pyre?'Brûle au '+FUEL_NAMES[state.pyre]+' · '+amount(pyreRate()*60)+' corps par minute'+necropolis()+' · signature +'+P.signature+spot('pyre'):'Éteint'+spot('pyre');}
  function pitText(){
   return state.pitLeft>0?'En chantier · '+C.formatTime(state.pitLeft)+(sieged()?' (arrêté pendant l’assaut)':stopped())+spot('pit')
    :state.pitOpen?'Ouverte · '+whole(pitBodies())+' / '+whole(pitCapacity())+' corps'+stopped()+(pitPace()<1?' · rythme '+Math.round(pitPace()*100)+' %, à cause du trajet':'')+spot('pit')
    :'Aucune fosse ouverte'+(state.pitsClosed?' · '+plural(state.pitsClosed,'fosse refermée','fosses refermées'):'')+(state.closed?' · sol encore pris par '+plural(state.closed.length,'fosse','fosses'):'');
  }
  const PHASES=['Salubre','Trop de corps : délai de grâce','Premier temps : le moral baisse','Premier temps : le moral baisse','Deuxième temps : des habitants tombent malades','Deuxième temps : des habitants tombent malades','Troisième temps : les plus fragiles meurent'];
  function nextText(){
   const s=stage(state.exposure),e=state.exposure,f=rain(),wait=t=>C.formatTime(Math.max(0,t-e)/pace());
   if(s===0)return'Rien tant que les corps laissés restent sous le seuil.';
   const why=f>1?' (la pluie hâte le mal)':dog()?' (la chaleur hâte le mal)':f<1?' (le temps sec le ralentit)':'',target=placed()?worst():null;
   const text=s===1?'Le moral baissera dans '+wait(S.graceSeconds)+'.':s<=3?'Premier malade dans '+wait(S.sickSeconds)+'.'
    :s<=5?(sickSlots(S.deathSeconds)>state.sick?'Prochain malade dans '+wait(S.sickSeconds+state.sick*S.sickInterval)+' ; première':'Première')+' mort dans '+wait(S.deathSeconds)+'.'
    :'Prochaine mort dans '+wait(S.deathSeconds+state.deaths*S.deathInterval)+'.';
   return text+why+(target?' Repasser sous '+whole(target.cap*S.clearRatio)+' corps dans ce secteur l’assainit ('+target.name+').':' Repasser sous '+whole(limit()*S.clearRatio)+' corps laissés arrête tout.');
  }
  // Pendant l'assaut, ce que la maladie compte vraiment.
  const siegeText=()=>placed()?(ripe()<1?' · les corps au pied des murs comptent pour '+Math.round(ripe()*100)+' %'+(settling()?' pendant l’assaut':', davantage à mesure qu’ils se décomposent'):''):settling()?' · pendant l’assaut, la maladie n’en compte que '+whole(counted())+' : les corps au pied des murs pour '+Math.round(S.siegeWalls*100)+' %':'';
  function overview(){
   if(!active())return{summary:'Cette campagne ne suit pas la filière des corps : elle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ». Les corps déblayés disparaissent comme avant.',rows:[{label:'Filière des corps',value:'Non suivie'}]};
   if(!open())return{summary:'La cité est encore assez petite pour enterrer ses morts sans y penser. La filière des corps viendra à l’âge '+START+'.',rows:[{label:'Filière des corps',value:'Aucune avant l’âge '+START}]};
   const s=stage(state.exposure),load=left(),cap=limit(),dose=clinic()?S.medicine.clinic:S.medicine.plain;
   const summary=s===6?'Maladie : les plus fragiles meurent tant que les corps restent là.':s===5?'Maladie : des habitants sont malades. Il y aura des morts si les corps ne sont pas traités.':s===4?'Maladie : des habitants tombent malades, un à la fois.'
    :s===3?'Les corps laissés font baisser le moral ; les premières fièvres sont signalées.':s===2?'Les corps laissés font baisser le moral.':s===1?'Trop de corps restent dans la cité : il faut les brûler ou les ensevelir.'
    :state.pyre?'Le bûcher brûle : sa fumée attire tant qu’il reste des corps et du combustible.':'Un corps déblayé reste à traiter : bûcher rapide et visible de loin, ou fosse lente et discrète.';
   return{summary,rows:[
    {label:'Corps à traiter',value:whole(state.pending)+' · déblayés des murs et des fossés'},
    {label:'Corps laissés',value:whole(load)+' (à traiter + au pied des murs)'+(placed()?'':' · seuil '+whole(cap)+' pour '+(g.population||0)+' habitants')+siegeText()},
    ...(districtText()?[{label:placed()?'Par secteur':'Par district',value:districtText()}]:[]),
    ...(placed()?[{label:'Règle des secteurs',value:'Chaque secteur supporte '+S.base+' corps, plus '+S.perPerson+' par habitant et '+factor(Z.perWork)+' par élément de son enceinte. Au-delà il tombe malade, et la fièvre gagne lentement les secteurs voisins : des malades, jamais des morts.'},{label:'Nécropole',value:tomb()?whole(kept())+' / '+whole(N.keep)+' corps gardés au froid, sans effet sur la salubrité ; '+amount(N.perSecond*60)+' mis au tombeau par minute, même pendant l’assaut.':'Achevée, elle garde '+N.keep+' corps à traiter sans rendre malade et en met '+amount(N.perSecond*60)+' au tombeau par minute, même pendant l’assaut.'}]:[]),
    {label:'Bûcher',value:pyreText()+' — '+amount(P.cost.wood)+' bois ou '+amount(P.cost.fuel)+' carburant par corps ; s’éteint seul sans corps ni combustible.'},
    {label:'Fosse',value:pitText()+' — '+cost(F.cost)+' et '+C.formatTime(F.digSeconds)+' de chantier ; '+amount(F.perSecond*60)+' corps par minute, '+whole(pitCapacity())+' corps'+necropolis()+', puis elle se referme.'},
    {label:'Amas incendiés',value:(state.heapFires?.length?fires().map(f=>WHERE[f.side]+', '+whole(f.load)+' corps').join(' · '):'Aucun')+' — '+H.fuel+' carburant, sur place, à '+Math.round(H.reach/C.TILE)+' m du mur au plus. Signature +'+H.signature+' par amas ; une palissade voisine peut prendre feu.'},
    {label:'Affaisser un amas',value:'Visez son pied : '+L.damage+' points de dégâts font glisser au moins '+L.bodies+' corps, qui restent à traiter. Une explosion compte '+L.blast+' fois.'},
    {label:'Porteurs',value:(state.crew?.length?plural(state.crew.length,'affecté','affectés')+' : '+state.crew.map(c=>jobs.get(c.id)?.text||'prend son poste').join(' · '):'Aucun')+' — dépouilles d’abord, puis '+Q.carry+' corps d’amas par trajet, vers la fosse, le bûcher ou la nécropole. Ils ne sortent ni pendant l’alerte ni pendant l’assaut.'},
    {label:'Salubrité',value:PHASES[s]+(s>0?' · seuil dépassé depuis '+C.formatTime(state.exposure):'')},
    {label:'Ensuite',value:nextText()},
    {label:'Médicaments',value:'Une mort est évitée contre '+dose+' médicaments'+(clinic()?' (clinique en service)':' ('+S.medicine.clinic+' avec une clinique en service)')+' ; le dépôt en a '+Math.floor(g.resources?.medicine||0)+'.'},
    {label:'Bilan',value:whole(state.burned)+' brûlés · '+whole(state.buried)+' ensevelis · '+plural(state.ill,'malade','malades')+' · '+plural(state.saved,'sauvé','sauvés')+' · '+plural(state.died,'mort','morts')},
    {label:'Météo',value:'La pluie hâte la maladie (×'+factor(W.wet)+'), le temps sec la ralentit (×'+factor(W.dry)+')'+(placed()?', sauf en été où il la hâte (×'+factor(R.heat.summerDry)+')':'')+'.'+(rot()===1?'':' Saison : ×'+factor(rot())+'.')+(placed()&&pace()!==1?' En ce moment : ×'+factor(pace())+'.':'')}
   ]};
  }
  function actions(){
   if(!open())return[];
   const list=[];
   if(state.pyre){const q=douseQuote();list.push({id:'douse',label:'Éteindre le bûcher',description:'La signature retombe ; les corps non brûlés restent à traiter.',disabled:!q.ok,reason:q.reason||'Aucun combustible n’est rendu.',run:douse});}
   else for(const fuel of FUELS){const q=lightQuote(fuel);list.push({id:'light-'+fuel,label:'Allumer le bûcher au '+FUEL_NAMES[fuel],
    description:'Consume '+amount(pyreRate()*60)+' corps par minute contre '+amount(P.cost[fuel])+' '+FUEL_NAMES[fuel]+' par corps. Signature +'+P.signature+' tant qu’il brûle ; il s’éteint seul.',
    disabled:!q.ok,reason:q.reason||'Le combustible est pris au dépôt à mesure que les corps brûlent.',run:()=>light(fuel)});}
   if(placed()&&!state.pyre){const q=pyreQuote();list.push({id:'place-pyre',label:state.pyreSite?'Déplacer le bûcher':'Choisir la place du bûcher',description:'Gratuit. Sous '+Math.ceil((C.Siege?.RULES?.spreadGap||0)/TILE)+' cases, il finit par embraser le bois. Dehors, la horde peut le disperser. Sans choix, il s’allume à la première place sûre près du dépôt.',disabled:!q.ok,reason:q.reason||'La place se choisit sur la carte.',close:true,run:()=>choose('pyre')});}
   if(!state.pitOpen&&!(placed()&&state.pitLeft>0)){const q=pitQuote();list.push({id:'open-pit',label:'Ouvrir une fosse',...(placed()?{close:true}:{}),
    description:(placed()?'Vous choisissez sa place, hors des murs et à '+L219.pit.homeGap+' cases des logements. Au-delà de '+L219.pit.near+' cases du dépôt, le trajet la ralentit. La horde peut l’éventrer. ':'')+'Coût : '+cost(F.cost)+', '+C.formatTime(F.digSeconds)+' de chantier d’ouvriers. Ensevelit '+amount(F.perSecond*60)+' corps par minute, sans combustible ni signature ; pleine à '+whole(pitCapacity())+' corps'+necropolis()+', elle se referme.',
    disabled:!q.ok,reason:q.reason||'Le stock paie '+(placed()?'à la pose':'maintenant')+' ; rien n’est rendu.',run:placed()?()=>choose('pit'):()=>openPit()});}
   if([...(g.world?.buildings?.values?.()||[])].some(b=>heaped(b,H.min)&&!alight(b.id))){const q=burnQuote();list.push({id:'burn-heap',label:'Incendier l’amas à portée'+(q.ok?' ('+WHERE[q.side]+')':''),
    description:'Coût : '+H.fuel+' carburant. L’amas brûle par le pied et la rampe descend. Signature +'+H.signature+' tant qu’il brûle ; ce qui est inflammable à côté est menacé.',disabled:!q.ok,reason:q.reason||'Le feu ne s’arrête pas sur commande.',run:burnHeap});}
   if(work()||state.crew?.length){const q=assignQuote();list.push({id:'assign-bearer',label:'Affecter un porteur',description:'Un ouvrier libre emporte les dépouilles, puis les corps des amas, à pied. Il ne récolte plus.',disabled:!q.ok,reason:q.reason||plural(state.crew?.length||0,'porteur','porteurs')+' sur '+Q.max+'.',run:assignBearer});}
   if(state.crew?.length)list.push({id:'release-bearer',label:'Relever un porteur',description:'Il rend sa charge aux corps à traiter et reprend l’ordre général.',disabled:!g.canIssueCommand(),reason:'Le dernier affecté est relevé.',run:releaseBearer});
   return list;
  }
  // La filière avance avec l'économie, comme les autres règles de cité.
  const economy=g.economyTick;
  g.economyTick=function(dt,...rest){const result=economy.call(this,dt,...rest);tick(dt);return result;};
  // Déblaiement d'un mur : le geste et sa cadence restent ceux du moteur ; la charge réellement retirée entre dans la filière.
  const clear=g.clearCorpsesWithWorker;
  // Cadence des ouvriers au calme (`calmClear`), lue par la boucle des ouvriers du moteur : règle sans état, lue dans la
  // phase de la vague déjà sauvegardée. 1 hors de la filière, avant son âge et pendant l'alerte, l'assaut et la sécurisation.
  const calmPace=()=>open()&&g.phase==='calm'?R.calmClear:1;
  // Un porteur garde ce qu'il lève jusqu'à destination ; au-delà de sa charge, le reste est à traiter comme d'habitude.
  g.clearCorpsesWithWorker=function(...args){const removed=clear.apply(this,args);if(removed>0){const n=loading?Math.min(removed,Q.carry-loading.load):0;if(n>0)loading.load+=n;receive(removed-n);}return removed;};
  // Signature : la fumée du bûcher s'ajoute au calcul du moteur, qui reste seul à le refaire.
  const signature=()=>open()?(state.pyre?P.signature:0)+(state.heapFires?.length||0)*H.signature:0;
  const metrics=g.refreshMetrics;
  g.refreshMetrics=function(...args){const result=metrics.apply(this,args);if(Number.isFinite(this.signature))this.signature+=signature();return result;};

  // Présentation : carte « Corps et salubrité » dans le dossier de situation. Lecture seule.
  const doc=root.document,ROWS=[['pending','Corps à traiter'],['left','Corps laissés'],['pyre','Bûcher'],['pit','Fosse'],['health','Salubrité'],['next','Ensuite']];
  let card=null,head=null,note=null,cells=null,text='',clock=-Infinity;
  const write=(node,value)=>{if(node&&node.textContent!==value)node.textContent=value;};
  function attach(){
   if(card||!doc?.getElementById||typeof doc.createElement!=='function')return card;
   const box=doc.getElementById('siegeReadout');if(!box||!box.parentNode||typeof box.appendChild!=='function')return null;
   const el=(tag,value,cls)=>{const node=doc.createElement(tag);if(value!==undefined)node.textContent=value;if(cls)node.className=cls;return node;};
   const node=el('article',undefined,'siege-readout-card corpse-chain-card');node.id='corpseChainCard';
   if(typeof node.appendChild!=='function'){box.appendChild(node);card=node;return card;}
   head=el('h3');head.id='corpseChainTitle';note=el('p',undefined,'siege-readout-note');note.id='corpseChainNote';
   const list=el('dl');cells=new Map();
   node.appendChild(el('small','CORPS ET SALUBRITÉ'));node.appendChild(head);node.appendChild(list);node.appendChild(note);
   if(typeof list.appendChild==='function')for(const [id,label] of ROWS){const dd=el('dd','—');dd.id='corpseChain-'+id;list.appendChild(el('dt',label));list.appendChild(dd);cells.set(id,dd);}
   // Avant la carte des amas, qui ferme le dossier ; à défaut, à la suite.
   const heaps=doc.getElementById('corpseHeapsCard');
   if(heaps&&heaps.parentNode===box&&typeof box.insertBefore==='function')box.insertBefore(node,heaps);else box.appendChild(node);
   card=node;return card;
  }
  function cardLoad(){
   const rows=survey(),r=worst(rows)||rows.filter(r=>r.share>0).sort((a,b)=>b.load/b.cap-a.load/a.cap)[0]||rows[0];
   return whole(left())+' · '+(rows.length>1?r.name+' : ':'')+'comptés '+whole(r.load)+', seuil '+whole(r.cap);
  }
  function lines(){
   const s=stage(state.exposure);
   return{head:s>0?PHASES[s]:state.pyre?'Le bûcher brûle':state.pitOpen?'Fosse ouverte':state.pending>=1?'Des corps attendent':'Cité salubre',
    rows:{pending:whole(state.pending),left:placed()?cardLoad():whole(left())+(settling()?' (comptés '+whole(counted())+')':'')+' · seuil '+whole(limit()),pyre:state.pyre?'Brûle au '+FUEL_NAMES[state.pyre]+' · signature +'+P.signature:'Éteint',
     pit:state.pitLeft>0?'En chantier · '+C.formatTime(state.pitLeft):state.pitOpen?whole(pitBodies())+' / '+whole(pitCapacity()):'Aucune',health:PHASES[s],next:nextText()},
    foot:'Bûcher et fosse se décident au dépôt, fiche « Corps et salubrité » des opérations.'+(state.pyre?' Signature du bûcher : +'+P.signature+' (part « Grands ouvrages, feux de corps et districts » de la signature ci-dessus).':'')};
  }
  function render(){
   const node=attach();if(!node)return false;
   const show=g.state==='playing'&&open();node.hidden=!show;if(!show)return false;
   const view=lines(),key=JSON.stringify(view);
   if(key!==text){text=key;if(head){write(head,view.head);write(note,view.foot);for(const [id] of ROWS)write(cells.get(id),view.rows[id]);}else write(node,view.head+' '+ROWS.map(([id,label])=>label+' : '+view.rows[id]).join(' · ')+' '+view.foot);}
   return true;
  }
  const updateUI=g.updateUI;
  if(typeof updateUI==='function')g.updateUI=function(...args){const result=updateUI.apply(this,args);const now=Number(g.elapsed)||0;if(now<clock||now-clock>=REFRESH_SECONDS||g.state!=='playing'){clock=now;render();}return result;};
  // Repères sur la carte, sous le dépôt : le bûcher quand il brûle (avec sa fumée), la fosse en chantier ou ouverte.
  function marks(){
   const core=typeof g.core==='function'?g.core():null;
   if(!open()||!core||!Number.isFinite(core.x)||!Number.isFinite(core.y))return[];
   const list=[];
   if(placed()){
    for(const kind of['pyre','pit'])if(kind==='pyre'?state.pyre:state.pitSite){const b=box(kind,state[kind+'Site']);list.push({id:kind,x:b.x,y:b.y,placed:true,reach:(b.bottom-b.top)/2,smoke:kind==='pyre',...(kind==='pit'?{digging:state.pitLeft>0,fill:state.pitFill/F.capacity}:{}),label:kind==='pyre'?'BÛCHER':'FOSSE'});}
    return list;
   }
   if(state.pyre)list.push({id:'pyre',x:core.x-64,y:core.y+MARK_DROP,smoke:true,label:'BÛCHER'});
   if(state.pitLeft>0||state.pitOpen)list.push({id:'pit',x:core.x+64,y:core.y+MARK_DROP,smoke:false,digging:state.pitLeft>0,fill:state.pitFill/F.capacity,label:state.pitLeft>0?'FOSSE · CHANTIER':'FOSSE '+whole(pitBodies())+'/'+whole(pitCapacity())});
   return list;
  }
  function drawMarks(ctx){
   const list=marks().filter(m=>!m.placed);if(!list.length)return 0;
   const zoom=Number(g.camera.zoom)||1,still=Boolean(g.settings?.reducedMotion),time=still?0:Number(g.elapsed)||0;
   ctx.translate(g.width/2+(g.frameShake?.x||0),g.height/2+(g.frameShake?.y||0));ctx.scale(zoom,zoom);ctx.translate(-g.camera.x,-g.camera.y);
   for(const m of list){
    if(m.id==='pyre'){
     ctx.fillStyle='#3a2a1c';ctx.fillRect(m.x-13,m.y-5,26,7);
     ctx.fillStyle='#e0832f';ctx.beginPath();ctx.moveTo(m.x-9,m.y-5);ctx.lineTo(m.x-3,m.y-17-(still?0:Math.sin(time*9)*2));ctx.lineTo(m.x+1,m.y-9);ctx.lineTo(m.x+5,m.y-15-(still?0:Math.cos(time*7)*2));ctx.lineTo(m.x+9,m.y-5);ctx.closePath();ctx.fill();
     // Fumée : une colonne de volutes qui montent ; leur place ne dépend que de l'horloge du jeu.
     for(let i=0;i<9;i++){
      const t=((time*.16+i/9)%1+1)%1,r=7+t*24;
      ctx.fillStyle='rgba(186,182,172,'+(.62*Math.sqrt(1-t)).toFixed(3)+')';ctx.beginPath();ctx.arc(m.x+Math.sin(i*2.1+t*3)*(4+t*14)+t*34,m.y-20-t*190,r,0,Math.PI*2);ctx.fill();
     }
    }else{
     ctx.fillStyle='rgba(28,22,16,.85)';ctx.strokeStyle='#8a7a5a';ctx.lineWidth=1.5;ctx.setLineDash?.(m.digging?[4,3]:[]);
     ctx.fillRect(m.x-17,m.y-9,34,13);ctx.strokeRect(m.x-17,m.y-9,34,13);ctx.setLineDash?.([]);
     if(m.fill>0){ctx.fillStyle='rgba(126,104,74,.9)';ctx.fillRect(m.x-16,m.y+3-11*m.fill,32,11*m.fill);}
    }
    ctx.fillStyle='#e9d9af';ctx.font='9px sans-serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText?.(m.label,m.x,m.y+6);
   }
   return list.length;
  }
  const night=g.drawNight;
  if(typeof night==='function')g.drawNight=function(...args){
   const result=night.apply(this,args),ctx=args[0];
   if(ctx&&typeof ctx.save==='function'&&g.state==='playing'&&!g.gameOver&&g.camera&&g.width>0&&g.height>0&&!g.frontier?.active?.()&&!g.player?.regionAbsent){ctx.save();try{drawMarks(ctx);}catch(error){/* affichage facultatif */}finally{ctx.restore();}}
   return result;
  };
  // ——— Lieux sur la carte ———
  const views=()=>!open()||!placed()?[]:[...(state.closed||[]).map(c=>({kind:'closed',...box('pit',c),seed:c.gx*31+c.gy})),
   ...(state.pitSite?[{kind:'pit',...box('pit',state.pitSite),seed:state.pitSite.gx*31+state.pitSite.gy,digging:state.pitLeft>0,progress:1-state.pitLeft/F.digSeconds,fill:state.pitFill/F.capacity,wear:state.pitSite.hits/L219.pit.health,text:state.pitLeft>0?'FOSSE · CHANTIER':'FOSSE '+whole(pitBodies())+'/'+whole(pitCapacity())}]:[]),
   ...(state.pyreSite?[{kind:'pyre',...box('pyre',state.pyreSite),seed:state.pyreSite.gx*31+state.pyreSite.gy,lit:Boolean(state.pyre),bodies:state.pending,wear:state.pyreSite.hits/L219.pyre.health,text:'BÛCHER'}]:[])];
  const lights=()=>open()&&placed()&&state.pyre?[{id:'pyre219',...box('pyre',state.pyreSite),r:L219.pyre.light}]:[];
  const seen=(v,view,rise)=>typeof g.visible!=='function'||g.visible(v.x,v.y,rise,view);
  const ground=g.drawGround;
  if(typeof ground==='function')g.drawGround=function(...args){
   const result=ground.apply(this,args),ctx=args[0];
   if(ctx&&typeof ctx.save==='function'&&!g.frontier?.active?.()&&!g.player?.regionAbsent)for(const v of views())if(v.kind!=='pyre'&&seen(v,args[1],120)){ctx.save();try{paintPit(ctx,v);}catch(error){/* affichage facultatif */}finally{ctx.restore();}}
   return result;
  };
  const depth=g.depthEntries;
  if(typeof depth==='function')g.depthEntries=function(view,...rest){
   const entries=depth.call(this,view,...rest);if(!Array.isArray(entries)||this.frontier?.active?.()&&!view?.homeProjection)return entries;
   const v=views().find(v=>v.kind==='pyre');
   if(v&&(!Number.isFinite(view?.left)||v.right>=view.left-60&&v.left<=view.right+60&&v.bottom>=view.top-8&&v.top-230<=view.bottom)){
    entries.push({kind:'corpseChain217',id:'corpse219:pyre',depth:v.bottom,order:entries.length,draw:c=>{c.save();try{paintPyre(c,v,this.settings?.reducedMotion?0:Number(this.elapsed)||0,this);}catch(error){/* affichage facultatif */}finally{c.restore();}}});
    entries.sort((a,b)=>a.depth-b.depth||(a.order??0)-(b.order??0));
   }
   return entries;
  };
  // Geste de pose du catalogue, comme un puits : aperçu sous le curseur, clic pour poser, Échap pour renoncer.
  const posing=type=>type===MODES.pit?'pit':type===MODES.pyre?'pyre':null,corner=(kind,x,y)=>[x-Math.floor(L219[kind].size[0]/2),y-Math.floor(L219[kind].size[1]/2)];
  function choose(kind){
   const q=kind==='pit'?pitQuote():pyreQuote();if(!q.ok)return q;
   g.rallyPlacement=false;g.selectedBuild=MODES[kind];g.wallStart=null;g.wallPreview=[];g.selectBuilding?.(null);g.refreshBuildMenu?.(true);
   return{ok:true,message:'Choisissez la place '+(kind==='pit'?'de la fosse, hors des murs':'du bûcher')+', en marchant s’il le faut ; Échap pour renoncer.'};
  }
  const lineWall=g.isLineWall;
  if(typeof lineWall==='function')g.isLineWall=function(def,...rest){return!def&&posing(this.selectedBuild)?false:lineWall.call(this,def,...rest);};
  const placeOne=g.placeOne;
  if(typeof placeOne==='function')g.placeOne=function(type,gx,gy,...rest){
   const kind=posing(type);if(!kind)return placeOne.call(this,type,gx,gy,...rest);
   this.selectedBuild=null;inHand=true;let r;try{r=(kind==='pit'?openPit:placePyre)(...corner(kind,gx,gy));}finally{inHand=false;}
   if(r.ok)this.cancelPlacement?.();else{this.selectedBuild=type;this.notify?.(r.reason,'danger');}return r.ok;
  };
  const placement=g.drawPlacement;
  if(typeof placement==='function')g.drawPlacement=function(ctx,...rest){
   const kind=this.rallyPlacement?null:posing(this.selectedBuild);if(!kind)return placement.call(this,ctx,...rest);
   const [gx,gy]=corner(kind,C.grid(this.input.mouseWorldX),C.grid(this.input.mouseWorldY)),q=siteQuote(kind,gx,gy),a=box(kind,{gx,gy}),slow=kind==='pit'&&q.ok?pitPace({gx,gy}):1;
   ctx.save();ctx.globalAlpha=.58;ctx.fillStyle=!q.ok?'rgba(183,71,62,.6)':q.risk?'rgba(214,150,62,.6)':'rgba(111,164,102,.6)';ctx.fillRect(a.left+2,a.top+2,a.right-a.left-4,a.bottom-a.top-4);
   ctx.globalAlpha=1;ctx.lineWidth=1;ctx.strokeStyle='rgba(255,255,255,.7)';ctx.strokeRect(a.left+2,a.top+2,a.right-a.left-4,a.bottom-a.top-4);
   const name=kind==='pit'?'Fosse : ':'Bûcher : ';plaque(ctx,a.x,a.top-18,name+(!q.ok?q.reason:q.risk?'clic pour poser · '+q.risk+' prendra feu':'clic pour poser'+(slow<1?' · rythme '+Math.round(slow*100)+' %':'')),q.ok&&!q.risk?'#e9e4d6':'#f0c36a');ctx.restore();
  };
  for(const name of['startNew','restoreSave']){const old=g[name];if(typeof old==='function')g[name]=function(...args){const result=old.apply(this,args);bind();return result;};}
  const clean=()=>{text='';clock=-Infinity;strain=new Map();slipped=-Infinity;held=0;jobs.clear();loading=null;heat=0;};
  const api=Object.freeze({active,open,pending:()=>state.pending,left,counted,calmPace,byDistrict,threshold:limit,stage:()=>stage(state.exposure),burning:()=>open()&&state.pyre?state.pyre:null,signature,
   pit:()=>({digging:state.pitLeft>0,left:state.pitLeft,open:state.pitOpen,fill:state.pitFill,closed:state.pitsClosed}),
   receive,burnQuote,burnHeap,fires,alight,struck,foot,crew:()=>(state.crew||[]).map(c=>({...c,text:jobs.get(c.id)?.text||''})),isAssigned,assignQuote,assignBearer,releaseBearer,updateAssignedUnit,
   placed,sectors:()=>open()&&placed()?survey().map(({zone,...r})=>r):[],where,sectorText,pace,kept,sites:()=>({pit:state.pitSite?{...state.pitSite}:null,pyre:state.pyreSite?{...state.pyreSite}:null,closed:(state.closed||[]).map(c=>({...c}))}),siteQuote,choose,pyreQuote,placePyre,targets,views,lights,
   lightQuote,light,douseQuote,douse,pitQuote,openPit,tick,overview,actions,render,marks,drawMarks,snapshot:()=>validate(state)});g.corpseChain217=api;
  g.expansions.register({id:'corpseChain217',title:'Corps et salubrité',overview,actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);announced=stage(state.exposure);clean();},reset:()=>{state=fresh();announced=0;clean();}});
  return api;
 }
 const api=Object.freeze({FUELS:Object.freeze([...FUELS]),initial,fresh,validate,paintPit,paintPyre,fpsBoxes,stage,sickSlots,deathSlots,threshold,weatherFactor,install});root.DeadwallCorpseChain217=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
