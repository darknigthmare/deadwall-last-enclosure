/* Ouvrages de cité (docs/GAME_BIBLE.md §8.4), pour les NOUVELLES campagnes ; une campagne plus ancienne les suit par une
   décision prise au dépôt. Neuf grands ouvrages de plus, bâtis par le même chantier que ceux de src/great-works217.js
   (`yard` : tranches payées, emprise choisie, silhouette). Un ouvrage inachevé n'a aucun effet :
   - Chemin de ronde continu : fusiliers plus rapides de l'alerte à la fin de l'assaut ; la première brèche de la nuit le coupe.
   - Grand dépôt : réserves des districts commandés mises en commun (src/district-command219.js lit `pooled()`) ; s'il perd une
     tranche, toutes ces réserves sont perdues.
   - Pont-levis : la porte la plus proche se ferme à tous, encaisse moins et ne pèse plus comme un point faible.
   - Gare de convois : lot des convois multiplié (src/outposts217.js lit `convoyLot()`) ; signature et attrait plus grands.
   - Château d'eau : verse aux citernes sans porteur ; s'il tombe, une part de leur eau se perd.
   - Grandes douves : les fossés de leur front (src/earthworks217.js, `irrigate`) passent en eau aux frais des citernes.
   - Grande centrale : courant ajouté au réseau (src/power-grid.js lit `power()`), carburant payé par le moteur (`fuelRate()`) ; les
     Éteints peuvent la couper pour une nuit.
   - Émetteur régional : portée de la radio (src/outposts217.js lit `radioRange()`) ; les Rouleurs l'écoutent (`lure()`).
   - Rempart colossal : surélève un pan de murs existant. Les murs gardent leur génération, leurs points de vie et leurs réparations.
     Inachevé, le pan est plus faible qu'un mur nu ; achevé, il ne protège mieux que s'il est gardé. Un mur du pan détruit fait
     tomber une tranche. Il n'est pas une cible de plus : la horde l'attaque par ses murs.
     Achevé, il se garnit : des fusiliers de la cité montent par l'escalier et tirent du faîte avec les munitions communes, des
     projecteurs éclairent devant lui aux frais du réseau, et il se voit de loin en sortie (présentation seule).
   Ouvrage du monde, pour tous les autres ouvrages : pendant l'assaut, les infectés proches d'un ouvrage debout s'en détournent et le
   frappent avec leurs dégâts ordinaires (src/game.js appelle `engage`). À zéro, la tranche la plus haute est détruite.
   Voisinage : la nécropole achevée plafonne le moral selon les logements proches.
   Aucune ressource créée, aucun tirage, aucun bâtiment posé. */
(function(root){'use strict';
 const load=typeof require==='function'?require:null,C=root.DeadwallCore||load?.('./core.js'),W=root.DeadwallGreatWorks217||load?.('./great-works217.js');
 const R=C.GreatWorks219Rules,TILE=C.TILE,A=R.target,M=R.morale,IDS=Object.keys(R.works),ALL=Object.keys(R.health),MAX_ID=0x7ffffffe;
 const KEYS=['version','active','ground','works','sites','hits','raised','cut'],LATE=['out','garrison','lamps'];
 const NAMES={rampartWalk:'Chemin de ronde continu',greatDepot:'Grand dépôt',drawbridge:'Pont-levis',convoyStation:'Gare de convois',waterTower:'Château d’eau',greatMoat:'Grandes douves',greatPower:'Grande centrale',transmitter:'Émetteur régional',colossalRampart:'Rempart colossal'};
 const TAGS={rampartWalk:'CHEMIN DE RONDE',greatDepot:'GRAND DÉPÔT',drawbridge:'PONT-LEVIS',convoyStation:'GARE',waterTower:'CHÂTEAU D’EAU',greatMoat:'DOUVES',greatPower:'CENTRALE',transmitter:'ÉMETTEUR',colossalRampart:'REMPART COLOSSAL'};
 const FEMALE={convoyStation:'e',greatPower:'e',greatMoat:'es'};
 const amount=n=>(Math.round(n*100)/100).toLocaleString('fr-FR'),title=s=>s.charAt(0)+s.slice(1).toLowerCase();
 const B=R.works.drawbridge,S=R.works.convoyStation,{waterTower:Q,greatMoat:D,greatPower:P,transmitter:E,colossalRampart:K}=R.works,U=C.CityGeometry202.presentation.projectedHeightUnitsPerMetre;
 const TERMS={
  rampartWalk:{effect:'fusiliers ×'+amount(R.works.rampartWalk.speed)+' en déplacement, de l’alerte à la fin de l’assaut',price:'la première brèche de la nuit coupe la circulation jusqu’au matin',done:'les sections passent d’un front à l’autre par les murs.'},
  greatDepot:{effect:'réserves des districts commandés mises en commun pour les réparations',price:'s’il perd une tranche, toutes ces réserves sont perdues',done:'les réserves des districts sont mises en commun.'},
  drawbridge:{effect:'la porte la plus proche, à '+B.reach+' cases au plus, peut être levée : elle encaisse ×'+amount(B.damage)+' et n’est plus un point faible',price:'pont levé, personne ne sort ni ne rentre par là',done:'le pont se lève et se baisse au dépôt, hors assaut.'},
  convoyStation:{effect:'lot de chaque convoi d’avant-poste ×'+S.lot,price:'signature +'+S.signature+' et la horde s’en détourne à '+S.reach+' cases au lieu de '+A.reach,done:'chaque convoi charge un lot double.'},
  waterTower:{effect:'+'+amount(Q.flow*60)+' eau par minute versée aux citernes, sans porteur ni courant, selon le débit de saison des puits',price:'un point unique à défendre : s’il perd une tranche, '+Math.round(Q.spill*100)+' % de l’eau des citernes se perd',done:'l’eau arrive aux citernes sans porteur.'},
  greatMoat:{effect:'tous les fossés ouverts de son front passent en eau, puis y reviennent d’eux-mêmes après une pénurie',price:'l’eau vient des citernes, avec '+amount(D.summerLeak*60)+' par minute et par case en plus l’été ; les corps comblent la douve',done:'les vannes sont ouvertes sur tout le front.'},
  greatPower:{effect:'+'+P.power+' de courant, la défense servie d’abord',price:amount(P.fuel*60)+' carburant par minute, signature +'+P.signature+', et les Éteints la coupent une nuit sur '+P.cutEvery+' faute de '+P.guards+' fusiliers à '+P.guardReach+' cases',done:'le courant arrive au réseau tant qu’il reste du carburant.'},
  transmitter:{effect:'radio de D-17 portée à '+amount(E.radio/1000)+' km',price:'signature +'+E.signature+' ; les Rouleurs l’écoutent : un retour chargé compte double avant leur barrage',done:'la radio porte jusqu’aux cantons lointains.'},
  colossalRampart:{effect:'pan de '+K.site.size[0]+' murs porté à '+K.site.heights.at(-1)+' m : dégâts ×'+amount(K.damage)+' s’il est gardé par '+K.guards+' fusiliers à '+K.guardReach+' cases, et bien plus de corps pour le franchir',price:'signature +'+K.signature+' ; tant qu’il est inachevé, son pan encaisse ×'+amount(K.openDamage)+' et l’échafaudage aide à grimper ; un mur du pan détruit fait tomber une tranche',done:'le pan domine la plaine ; un mur vide ne défend rien.'}
 };
 const table=(keys,value)=>Object.fromEntries(keys.map(k=>[k,value()]));
 function initial(){return{version:1,active:false,ground:false,works:table(IDS,()=>({steps:0,left:0,wave:null})),sites:table(IDS,()=>null),hits:table(ALL,()=>0),raised:null,cut:false,out:false,garrison:[],lamps:0};}
 const fresh=()=>({...initial(),active:true,ground:true});
 const plain=v=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v),only=(v,keys)=>plain(v)&&Object.keys(v).every(k=>keys.includes(k));
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Ouvrages de cité 219 invalides.');},blank=initial();
  if(!only(raw,[...KEYS,...LATE])||KEYS.some(k=>!Object.hasOwn(raw,k))||raw.version!==1||typeof raw.active!=='boolean'||raw.ground!==raw.active||typeof raw.cut!=='boolean'||!raw.active&&raw.cut||Object.hasOwn(raw,'out')&&(typeof raw.out!=='boolean'||!raw.active&&raw.out)
   ||!only(raw.works,IDS)||!only(raw.sites,IDS)||!only(raw.hits,ALL))bad();
  // Un ouvrage ajouté à la table après la sauvegarde en est absent : il part de zéro.
  const {works,sites}=W.readWorks(R,raw.active,{...blank.works,...raw.works},{...blank.sites,...raw.sites},bad),hits={...blank.hits,...raw.hits};
  for(const id of ALL)if(typeof hits[id]!=='number'||!(hits[id]>=0&&hits[id]<R.health[id])||!raw.active&&hits[id]>0)bad();
  for(const id of IDS)if(works[id].wave!==null&&!sites[id])bad();
  if(raw.raised!==null&&(!Number.isInteger(raw.raised)||raw.raised<1||raw.raised>MAX_ID||works.drawbridge.steps<R.works.drawbridge.steps.length))bad();
  // Garnison : numéro du fusilier, hauteur et place le long du pan, montée ou descente. Projecteurs : 0 absents, 1 éteints, 2 allumés.
  const garrison=raw.garrison===undefined?[]:raw.garrison,lamps=raw.lamps===undefined?0:raw.lamps,rampart=works.colossalRampart.steps,within=(n,most)=>typeof n==='number'&&n>=0&&n<=most;
  if(!Array.isArray(garrison)||garrison.length>K.garrison.crew||!raw.active&&garrison.length||new Set(garrison.map(m=>m?.id)).size!==garrison.length
   ||garrison.some(m=>!only(m,['id','z','along','down'])||!Number.isInteger(m.id)||m.id<1||m.id>MAX_ID||!within(m.z,heightOf(rampart))||!within(m.along,SPAN)||typeof m.down!=='boolean'))bad();
  if(![0,1,2].includes(lamps)||lamps&&rampart<K.steps.length)bad();
  return{version:1,active:raw.active,ground:raw.ground,works,sites,hits,raised:raw.raised,cut:raw.cut,out:raw.out===true,garrison:garrison.map(m=>({...m})),lamps};
 }
 const SPAN=K.site.size[0],heightOf=steps=>K.site.heights[steps-1]||0;
 // Écart, en cases, entre deux rectangles en pixels (0 s'ils se touchent).
 const gap=(a,b)=>Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))/TILE;
 function paint(ctx,v){
  if(v.id==='colossalRampart')return paintRampart(ctx,v);
  if(v.id==='waterTower'&&v.height>0)return paintTower(ctx,v);
  const {left,top,right,bottom,height:H}=v,w=right-left,d=bottom-top,cx=left+w/2;
  W.paintVolume(ctx,v,'#857d70','#9c9383');
  if(!(H>0))return true;
  // Un signe par ouvrage : créneaux, portes de quai, tablier, portail et rails.
  ctx.fillStyle='rgba(28,24,19,.85)';ctx.strokeStyle='rgba(28,24,19,.85)';ctx.lineWidth=2;
  if(v.id==='rampartWalk')for(let x=left+6;x<right-10;x+=22)ctx.fillRect(x,bottom-H,11,9);
  else if(v.id==='greatDepot')for(let k=0;k<3;k++){const x=left+w*(k+.5)/3-14;ctx.fillRect(x,bottom-Math.min(H-6,34),28,Math.min(H-6,34));}
  else if(v.id==='drawbridge'){ctx.fillStyle='#5a4631';ctx.fillRect(cx-w*.28,bottom-Math.min(H-6,54),w*.56,Math.min(H-6,54));ctx.beginPath();ctx.moveTo(cx-w*.28,bottom-H);ctx.lineTo(cx-w*.28,bottom-6);ctx.moveTo(cx+w*.28,bottom-H);ctx.lineTo(cx+w*.28,bottom-6);ctx.stroke();}
  else if(v.id==='greatMoat')for(let k=0;k<3;k++){const x=left+w*(k+.5)/3-16,h=Math.min(H-6,42);ctx.fillRect(x,bottom-h,32,h);ctx.fillStyle='#4f6f7c';ctx.fillRect(x+3,bottom-12,26,12);ctx.fillStyle='rgba(28,24,19,.85)';}
  else if(v.id==='greatPower')for(const x of [left+w*.2,left+w*.42]){ctx.fillStyle='#6d5a4c';ctx.fillRect(x,top-H-54,26,54+d*.4);ctx.strokeRect(x,top-H-54,26,54+d*.4);}
  else if(v.id==='transmitter'){ctx.beginPath();for(let y=bottom-H;y<bottom-8;y+=36){const e=Math.min(y+36,bottom);ctx.moveTo(left+8,y);ctx.lineTo(right-8,e);ctx.moveTo(right-8,y);ctx.lineTo(left+8,e);}ctx.stroke();ctx.fillStyle='#b9b2a2';ctx.fillRect(cx-2,top-H-60,4,60+d/2);}
  else{ctx.fillRect(cx-34,bottom-Math.min(H-6,46),68,Math.min(H-6,46));ctx.beginPath();for(const x of [-18,18]){ctx.moveTo(cx+x,top-H+4);ctx.lineTo(cx+x,top-H+d-4);}ctx.stroke();}
  if(v.done){ctx.fillStyle='#d2a84a';ctx.fillRect(left,bottom-H-3,w,4);}
  return true;
 }
 // Château d'eau : six pieds de béton contreventés autour de la conduite, une cuve d'acier rivetée à la dernière tranche.
 // Lumière en haut à gauche, comme les planches peintes. Le niveau (src/city-water219.js) se lit au milieu de la cuve.
 function paintTower(c,v){
  const TAU=Math.PI*2,H=v.height,w=v.right-v.left,cx=(v.left+v.right)/2,gy=(v.top+v.bottom)/2,R0=w*.44,FLAT=.42,full=v.levels.length>2,shaft=full?v.levels[1]:H;
  const mix=(a,b,t)=>'rgb('+a.map((n,i)=>Math.round(n+(b[i]-n)*t)).join()+')',rough=i=>{const n=Math.sin(i*127.1+(v.left+v.top)*.37)*43758.5453;return n-Math.floor(n);};
  const disc=(r,z,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(cx,gy-z,r,r*FLAT,0,0,TAU);c.fill();};
  const quad=(ax,ay,bx,by,dx,dy,ex,ey)=>{c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.lineTo(dx,dy);c.lineTo(ex,ey);c.closePath();c.fill();};
  // Paroi tournante entre deux cercles : la moitié visible, par pans ombrés de gauche à droite.
  const shell=(r1,z1,r2,z2,light,dark,n=18)=>{for(let i=0;i<n;i++){const a=Math.PI*(1-i/n),b=Math.PI*(1-(i+1)/n)-.012,t=(i+.5)/n;c.fillStyle=mix(light,dark,Math.min(1,Math.abs(t-.28)*1.35));
   quad(cx+Math.cos(a)*r1,gy-z1+Math.sin(a)*r1*FLAT,cx+Math.cos(b)*r1,gy-z1+Math.sin(b)*r1*FLAT,cx+Math.cos(b)*r2,gy-z2+Math.sin(b)*r2*FLAT,cx+Math.cos(a)*r2,gy-z2+Math.sin(a)*r2*FLAT);}};
  const ring=(r,z,d,light,dark)=>{shell(r,z,r,z+d,light,dark);disc(r,z+d,mix(light,dark,.12));};
  const lean=z=>R0*(1-.3*z/Math.max(shaft,v.levels[1]||shaft*2)),LEGS=[-.5,-.18,-.82,.12,.88,.5].map(k=>k*Math.PI);
  const foot=(a,z)=>[cx+Math.cos(a)*lean(z),gy-z+Math.sin(a)*lean(z)*FLAT];
  const leg=a=>{const [x,y]=foot(a,0),[X,Y]=foot(a,shaft),front=Math.sin(a)>0,k=front?0:.45;for(const [o,p,t]of[[-5,-1.5,.05],[-1.5,2,.4],[2,5,.85]]){c.fillStyle=mix([176,168,150],[64,59,51],Math.min(1,t*.8+k));quad(x+o,y,x+p,y,X+p*.8,Y,X+o*.8,Y);}};
  const brace=(a,b,front)=>{c.strokeStyle=front?'#4b463d':'#37332c';c.lineWidth=front?2.4:1.8;c.beginPath();for(let z=8;z<shaft-20;z+=64){const e=Math.min(z+64,shaft-6),p=foot(a,z),q=foot(b,e),m=foot(b,z),n=foot(a,e);c.moveTo(...p);c.lineTo(...q);c.moveTo(...m);c.lineTo(...n);}c.stroke();};
  c.lineCap='round';c.setLineDash?.([]);
  // Ombre au sol, dalle ronde.
  c.fillStyle='rgba(12,11,8,.38)';c.beginPath();c.ellipse(cx+16,gy+8,w*.62,w*.3,0,0,TAU);c.fill();ring(w*.52,-6,7,[128,120,104],[62,57,48]);
  // Arrière, conduite, avant.
  for(const a of LEGS.slice(0,3))leg(a);brace(LEGS[2],LEGS[1],false);
  for(const [r,l,d]of[[9,[122,138,142],[38,46,50]]])shell(r,0,r,shaft,l,d,8);
  c.fillStyle='#2b3437';for(let z=40;z<shaft;z+=48)c.fillRect(cx-10.5,gy-z,21,4);
  for(const a of LEGS.slice(3))leg(a);brace(LEGS[4],LEGS[5],true);brace(LEGS[5],LEGS[3],true);
  for(const z of full?[v.levels[0]]:v.levels.slice(0,-1)){shell(lean(z)+4,z-6,lean(z)+4,z+3,[168,160,142],[70,64,55]);}
  // Échelle à crinoline sur le pied de droite.
  c.strokeStyle='#23201b';c.lineWidth=1;c.beginPath();for(let z=4;z<shaft;z+=7){const [x,y]=foot(LEGS[3],z);c.moveTo(x+5,y);c.lineTo(x+11,y);}const l0=foot(LEGS[3],0),l1=foot(LEGS[3],shaft);for(const o of[5,11]){c.moveTo(l0[0]+o,l0[1]);c.lineTo(l1[0]+o,l1[1]);}c.stroke();
  if(!full)ring(lean(shaft)+7,shaft-7,8,[170,162,144],[74,68,58]);
  else{
   const z0=shaft-4,z1=H-86,z2=H-6,R1=w*.56,S=[170,178,172],D=[58,68,70];
   shell(16,z0,R1,z1,[132,140,136],[36,43,45]);shell(R1,z1,R1,z2,S,D,24);
   // Bande peinte passée, viroles, coutures et coulures de rouille.
   shell(R1+.4,z2-22,R1+.4,z2-8,[158,92,70],[72,38,32],24);
   c.lineWidth=1;c.strokeStyle='rgba(24,28,28,.5)';for(const z of[z1,z1+28,z1+54]){c.beginPath();c.ellipse(cx,gy-z,R1,R1*FLAT,0,0,Math.PI);c.stroke();}
   for(let i=1;i<12;i++){const a=Math.PI*i/12,x=cx+Math.cos(a)*R1,y=gy+Math.sin(a)*R1*FLAT;c.beginPath();c.moveTo(x,y-z1);c.lineTo(x,y-z2);c.stroke();const k=rough(i),len=14+34*k;c.fillStyle='rgba(116,62,34,'+(.16+.26*k).toFixed(2)+')';c.fillRect(x-1.5-2*k,y-z2+22,3+3*k,len);}
   // Passerelle et garde-corps au pied de la cuve.
   shell(R1+7,z1-3,R1+7,z1+1,[120,112,98],[48,44,38],24);c.strokeStyle='#2a2721';c.lineWidth=1.2;for(const h of[9,16]){c.beginPath();c.ellipse(cx,gy-z1-h,R1+7,(R1+7)*FLAT,0,0,Math.PI);c.stroke();}
   c.beginPath();for(let i=0;i<=16;i++){const a=Math.PI*i/16,x=cx+Math.cos(a)*(R1+7),y=gy-z1+Math.sin(a)*(R1+7)*FLAT;c.moveTo(x,y);c.lineTo(x,y-16);}c.stroke();
   // Dôme et paratonnerre.
   disc(R1+3,z2,'#59625f');for(let k=0;k<6;k++)disc((R1+1)*Math.cos(k/6*Math.PI/2),z2+3+15*Math.sin(k/6*Math.PI/2),mix([104,113,110],[186,194,188],k/6));
   c.fillStyle='rgba(255,246,222,.18)';c.beginPath();c.ellipse(cx-R1*.32,gy-z2-10,R1*.42,R1*.15,-.18,0,TAU);c.fill();
   c.strokeStyle='#2a2f2e';c.lineWidth=2;c.beginPath();c.moveTo(cx,gy-z2-18);c.lineTo(cx,gy-z2-50);c.stroke();
  }
  if(v.next!==null){
   // Chantier suivant : échafaudage pointillé jusqu'à la hauteur visée, rempli à mesure.
   const y=gy-H,Y=gy-v.next,e=w/2+4;c.strokeStyle=v.scarred?'rgba(214,96,70,.9)':'rgba(232,203,126,.85)';c.lineWidth=1.5;c.setLineDash?.([5,4]);c.strokeRect(cx-e,Y,2*e,y-Y);c.beginPath();for(let q=y;q>Y+8;q-=42){const n=Math.max(Y,q-42);c.moveTo(cx-e,q);c.lineTo(cx+e,n);c.moveTo(cx+e,q);c.lineTo(cx-e,n);}c.stroke();c.setLineDash?.([]);
   if(v.building&&v.share>0){c.fillStyle='rgba(143,135,122,.35)';c.fillRect(cx-e,y-(y-Y)*v.share,2*e,(y-Y)*v.share);}
  }
  return true;
 }
 // Rempart colossal : pied plein à hauteur de mur, puis un voile translucide jusqu'au faîte pour ne pas cacher la horde.
 function paintRampart(ctx,v){
  const {left,top,right,bottom,height:H,next}=v,w=right-left,d=bottom-top;
  if(H>0){
   ctx.fillStyle='#8a867c';ctx.globalAlpha*=.42;ctx.fillRect(left,top-H,w,d+H);ctx.globalAlpha/=.42;
   ctx.strokeStyle='rgba(30,26,20,.6)';ctx.lineWidth=2;for(const level of v.levels){ctx.beginPath();ctx.moveTo(left,bottom-level);ctx.lineTo(right,bottom-level);ctx.stroke();}
   ctx.strokeRect(left,top-H,w,d+H);ctx.fillStyle='#a19b8d';ctx.fillRect(left,top-H,w,d);
   ctx.fillStyle='rgba(28,24,19,.85)';for(let x=left+6;x<right-10;x+=26)ctx.fillRect(x,bottom-H,13,10);
   if(v.done){ctx.fillStyle='#d2a84a';ctx.fillRect(left,bottom-H-3,w,4);}
   if(v.stair){
    // Escalier de la garnison, volée par volée, sur la face tournée vers la cité.
    ctx.strokeStyle='rgba(52,42,30,.9)';ctx.lineWidth=5;ctx.lineJoin='round';ctx.beginPath();v.stair.forEach((p,k)=>k?ctx.lineTo(p.x,p.y-p.z*U):ctx.moveTo(p.x,p.y-p.z*U));ctx.stroke();
    ctx.strokeStyle='#a98d5f';ctx.lineWidth=2;ctx.stroke();
   }
   for(const p of v.lamps||[]){
    const y=p.y-H;ctx.fillStyle='#2c2a26';ctx.fillRect(p.x-2,y-LAMP*U,4,LAMP*U);ctx.fillRect(p.x-11,y-LAMP*U-12,22,14);
    ctx.fillStyle=p.lit?'#fff2c4':'#4b4f4c';ctx.fillRect(p.x-8,y-LAMP*U-9,16,8);
   }
  }
  if(next!==null&&(v.building||H>0)){
   ctx.strokeStyle=v.scarred?'rgba(214,96,70,.9)':'rgba(232,203,126,.85)';ctx.lineWidth=1.5;ctx.setLineDash?.([5,4]);ctx.strokeRect(left,top-next,w,next-H);
   const filled=H+(next-H)*v.share;if(v.building&&filled>H){ctx.fillStyle='rgba(143,135,122,.35)';ctx.fillRect(left,top-filled,w,filled-H);}
   ctx.beginPath();for(let x=left;x<right;x+=64){const e=Math.min(right,x+64);ctx.moveTo(x,top-H);ctx.lineTo(e,top-next);ctx.moveTo(e,top-H);ctx.lineTo(x,top-next);}ctx.stroke();ctx.setLineDash?.([]);
  }else if(!(H>0)){ctx.strokeStyle='rgba(232,203,126,.85)';ctx.lineWidth=2;ctx.setLineDash?.([6,4]);ctx.strokeRect(left+1,top+1,w-2,d-2);ctx.setLineDash?.([]);}
  return true;
 }
 // Vue à la première personne : boîtes en mètres (une case = un mètre), sur le relief, pour les emprises posées de tous les
 // grands ouvrages. Lecture seule. Teintes par ouvrage : murs, dessus, détail.
 const TINT={belfry:[[.50,.47,.40],[.36,.27,.20],[.62,.50,.24]],necropolis:[[.40,.39,.36],[.30,.29,.27],[.16,.15,.14]],rampartWalk:[[.50,.49,.42],[.58,.56,.48],[.36,.34,.29]],
  greatDepot:[[.46,.42,.34],[.34,.33,.30],[.20,.18,.15]],drawbridge:[[.48,.46,.40],[.34,.26,.18],[.30,.22,.14]],convoyStation:[[.42,.38,.31],[.30,.33,.33],[.22,.18,.14]],
  waterTower:[[.52,.52,.47],[.36,.38,.38],[.27,.38,.43]],greatMoat:[[.45,.45,.40],[.52,.51,.45],[.18,.29,.33]],greatPower:[[.40,.38,.35],[.30,.30,.29],[.42,.30,.24]],
  transmitter:[[.45,.40,.36],[.55,.52,.46],[.62,.22,.16]],colossalRampart:[[.47,.46,.42],[.56,.54,.48],[.33,.31,.27]]},POLE=[.44,.34,.22],FILL=[.50,.47,.41],SCAR=[.52,.24,.17];
 // Retrait de chaque étage, en mètres : un beffroi et un pylône s'affinent, un château d'eau porte sa cuve en surplomb.
 const INSET={belfry:[0,.25,.5],waterTower:[.8,.8,-.25],transmitter:[.2,.7,1.05],necropolis:[0,.6,1.4]};
 const LAMP=2.4;
 function fpsBoxes(g,T){
  const out=[],W=g?.world,list=[g?.greatWorks217,g?.greatWorks219].flatMap(o=>o?.silhouettes?.()||[]);if(!W)return out;
  const floor=(x,y)=>T?T.elevation(W,x*TILE,y*TILE):0;
  for(const v of list){
   const x=v.left/TILE,y=v.top/TILE,w=(v.right-v.left)/TILE,h=(v.bottom-v.top)/TILE,[wall,roof,trim]=TINT[v.id],levels=v.levels.map(n=>n/U),H=v.height/U,worn=1-.45*(g.greatWorks219?.wear?.(v.id)||0),long=w>=h;
   const add=(bx,by,z,bw,bh,d,tint)=>{if(bw>0&&bh>0&&d>0)out.push({box:{x:bx,y:by,z,w:bw,h:bh,d},tint:tint.map(c=>c*worn)});};
   // Sol le plus bas de l'emprise : aucun vide sous l'ouvrage sur un terrain inégal.
   const base=Math.min(...[[x+.1,y+.1],[x+w-.1,y+.1],[x+.1,y+h-.1],[x+w-.1,y+h-.1],[x+w/2,y+h/2]].map(p=>floor(...p)));
   const pan=v.id==='colossalRampart';
   if(!pan)add(x,y,base,w,h,.08,v.scarred?SCAR:FILL);
   let low=0;levels.forEach((top,k)=>{
    const i=INSET[v.id]?.[k]||0,shade=wall.map(c=>c*(1-.06*(k%2)));
    // Une porte du pan garde son passage : la maçonnerie commence au-dessus d'elle.
    if(pan)for(let c=0;c<w*h;c++){const cx=x+(long?c:0),cy=y+(long?0:c),z=k?low:W.atCell?.(cx,cy)?.def?.gate?6:0;add(cx,cy,base+z,1,1,top-z,shade);}
    else if(v.id==='waterTower'){
     // Même forme qu'en vue de dessus : pieds et conduite, puis une cuve à pans.
     if(k<2){for(const a of [.3,w-.75])for(const b of [.3,h-.75])add(x+a,y+b,base+low,.45,.45,top-low,shade);add(x+w/2-.35,y+h/2-.35,base+low,.7,.7,top-low,trim);}
     else{add(x+.75,y+.75,base+low,w-1.5,h-1.5,.8,trim);add(x-.25,y+.45,base+low+.8,w+.5,h-.9,top-low-.8,shade);add(x+.45,y-.25,base+low+.8,w-.9,h+.5,top-low-.8,shade);add(x+.08,y+.08,base+low+.8,w-.16,h-.16,top-low-.8,shade);}
    }
    else add(x+i,y+i,base+low,w-2*i,h-2*i,top-low,shade);
    // Bandeau d'étage.
    if(!pan)add(x+i-.12,y+i-.12,base+top-.3,w-2*i+.24,h-2*i+.24,.3,roof);else add(x-.12,y-.12,base+top-.5,w+.24,h+.24,.5,roof);
    low=top;
   });
   // Escalier de la garnison : quatre marches et un palier par volée.
   if(pan){const s=g.greatWorks219?.stair?.()||[];for(let k=1;k<s.length;k++)for(let n=1;n<=4;n++){const p=s[k-1],q=s[k],t=(n-.5)/4,a=(p.x+(q.x-p.x)*t)/TILE,b=(p.y+(q.y-p.y)*t)/TILE;add(a-.45,b-.45,base+p.z+(q.z-p.z)*n/4-.15,.9,.9,.15,POLE);}}
   const cap=base+H,ix=x+w/2,iy=y+h/2,along=(n,fn)=>{for(let k=0;k<n;k++){const t=(k+.5)/n;fn(x+(long?w*t:w/2),y+(long?h/2:h*t));}};
   if(H>0){
    if(v.id==='rampartWalk'||pan)along(8,(a,b)=>add(a-.4,b-.4,cap,.8,.8,.9,pan?wall:roof));
    if(v.id==='greatDepot'||v.id==='convoyStation'||v.id==='greatMoat')for(let k=0;k<3;k++){const a=x+w*(k+.5)/3-.6,d=Math.min(H-.3,2.4);for(const b of [y-.06,y+h-.04])add(a,b,base,1.2,.1,d,trim);}
    if(v.id==='greatMoat')add(x-.5,y-.5,base,w+1,h+1,.12,trim);
   }
   if(v.done){
    if(v.id==='belfry'){add(ix-.8,iy-.8,cap,1.6,1.6,.4,roof);add(ix-.35,iy-.35,cap+.4,.7,.7,1.1,trim);add(ix-1,iy-1,cap+1.9,2,2,.5,roof);}
    if(v.id==='necropolis')add(x+w*.75,y+h*.25,cap,1,1,5,trim);
    if(v.id==='drawbridge')for(const a of [x,x+w-.7])add(a,y,cap,.7,.7,1.6,roof);
    if(v.id==='drawbridge')add(ix-.8,y+h,base,1.6,.15,4.5,trim);
    if(v.id==='convoyStation')for(const b of [y+h+.4,y+h+1.2])add(x,b,base,w,.12,.15,trim);
    if(v.id==='waterTower')add(ix-.3,iy-.3,cap,.6,.6,1.8,trim);
    if(v.id==='greatPower')for(const t of [.2,.42]){add(x+w*t,y+1,cap,1.4,1.4,9,trim);add(x+w*t-.1,y+.9,cap+9,1.6,1.6,.5,roof);}
    if(v.id==='transmitter'){add(ix-.12,iy-.12,cap,.24,.24,9,roof);add(ix-.3,iy-.3,cap+9,.6,.6,.6,trim);for(const z of [2,5])add(ix-1,iy-.1,cap+z,2,.2,.2,roof);}
    if(pan)for(const p of g.greatWorks219?.lampPosts?.()||[]){const a=p.x/TILE,b=p.y/TILE;add(a-.12,b-.12,cap,.24,.24,LAMP,POLE);add(a-.35,b-.35,cap+LAMP,.7,.7,.5,p.lit?[1,.96,.78]:[.22,.23,.22]);}
   }
   // Tranche suivante : perches et lisses de l'échafaudage, remplissage à mesure du chantier.
   if(v.next!==null&&(v.building||v.steps>0)){
    const next=v.next/U,tall=next-H,z=base+H;
    add(x+.1,y+.1,z,w-.2,h-.2,v.building?tall*v.share:0,v.scarred?SCAR:FILL);
    const n=pan?5:2;for(let k=0;k<n;k++)for(const side of [0,1]){const t=k/(n-1),a=long?x+(w-.16)*t:x+side*(w-.16),b=long?y+side*(h-.16):y+(h-.16)*t;add(a,b,z,.16,.16,tall,POLE);}
    for(const t of [.5,1])for(const side of [0,1])if(long)add(x,y+side*(h-.12),z+tall*t-.12,w,.12,.12,POLE);else add(x+side*(w-.12),y,z+tall*t-.12,.12,h,.12,POLE);
   }
  }
  return out;
 }
 function install(g){
  if(g.greatWorks219)return g.greatWorks219;if(!g.expansions||!g.greatWorks217)throw Error('Installer les grands ouvrages avant les ouvrages de cité.');
  const {state,use,...yard}=W.yard(g,{R,kind:'greatWorks219',entry:'greatWork219',NAMES,TERMS,TAGS,blank:initial,paint:(ctx,v)=>paint(ctx,v.id==='colossalRampart'&&v.steps>0?{...v,stair:stair(),lamps:lampPosts()}:v)});
  const {active,open,done,sieged}=yard,no=reason=>({ok:false,reason}),first=g.greatWorks217;
  const nameOf=id=>NAMES[id]||W.NAMES[id],ownerOf=id=>IDS.includes(id)?yard:first;
  const DEPOT='Décidez-le au dépôt de D-17, à pied et les mains libres.',AGE=C.tierLabel(R.startAge);
  // Ouvrages posés de tous les propriétaires, en pixels.
  const placed=()=>[first,yard].flatMap(owner=>Object.entries(owner.sites()).flatMap(([id,t])=>t?[{id,owner,left:t.gx*TILE,top:t.gy*TILE,right:(t.gx+t.w)*TILE,bottom:(t.gy+t.h)*TILE}]:[]));

  // ——— Ouvrage du monde ———
  let targets=[];
  const wear=id=>active()&&R.health[id]?state().hits[id]/R.health[id]:0;
  const reachOf=id=>id==='convoyStation'?S.reach:A.reach;
  function strike(t,damage){
   // Puits de la cité (src/city-water219.js), fosse et bûcher (src/corpse-chain217.js) : même attaque, points tenus par leur propriétaire.
   if(t.hit){if(damage>0)t.standing=t.hit(damage);return;}
   const hits=state().hits;if(!(damage>0))return;
   if(!(hits[t.id]>0))g.notify?.(nameOf(t.id)+' : la horde frappe l’ouvrage. À zéro, sa tranche la plus haute est détruite et se repaie.','danger');
   hits[t.id]+=damage;if(hits[t.id]>=R.health[t.id])fell(t);
  }
  function fell(t){
   const was=t.owner.done(t.id),left=(t.owner.raze(t.id),t.owner.steps(t.id));
   state().hits[t.id]=0;t.standing=left>0;
   let text=nameOf(t.id)+' : tranche '+(left+1)+' détruite par la horde'+(was?', l’ouvrage n’agit plus':'')+'. Elle se relance et se repaie au dépôt.';
   if(was&&t.id==='greatDepot'){const lost=C.bagTotal(g.districtCommand219?.forfeit?.()||{});if(lost>0)text+=' Les réserves des districts sont perdues : '+amount(lost)+' unités.';}
   if(was&&t.id==='waterTower'){const lost=g.siege?.drawCityWater215?.((g.siege.cityReserve215?.().water||0)*Q.spill)||0;if(lost>0)text+=' Les conduites se vident : '+amount(lost)+' eau perdue dans les citernes.';g.cityWater219?.rupture?.('tower',t);}
   if(was&&t.id==='drawbridge'&&state().raised!==null){state().raised=null;text+=' La porte reste verrouillée, sans la protection du pont.';reroute();}
   g.notify?.(text,'danger');
  }
  // Appelé pour chaque infecté sans victime à portée. Vrai s'il s'occupe d'un ouvrage pendant ce pas.
  function engage(z,def,dt,speed){
   if(!targets.length||z.prey||z.kind==='charger'&&['windup','rush'].includes(z.charge?.stage))return false;
   let best=null,at=null,far=Infinity;
   for(const t of targets){
    if(!t.standing||t.busy>=A.attackers)continue;
    const x=C.clamp(z.x,t.left,t.right),y=C.clamp(z.y,t.top,t.bottom),d=Math.hypot(x-z.x,y-z.y);
    if(d<far&&d<=reachOf(t.id)*TILE){best=t;at={x,y};far=d;}
   }
   // Un mur entre les deux garde l'ouvrage à l'abri : la horde s'en tient à son chemin.
   if(!best||!g.hostileLineClear(z,at,false))return false;
   const dir=far>1e-6?{x:(at.x-z.x)/far,y:(at.y-z.y)/far}:{x:Math.cos(z.facing||0),y:Math.sin(z.facing||0)};z.facing=Math.atan2(dir.y,dir.x);
   if(far>z.radius+C.ENEMY_RULES.structureReach){
    // Décor contourné comme en marche ordinaire ; bloqué, il reprend le chemin de la horde et laisse sa place.
    const pace=Math.min(far,speed*dt);if(!g.moveOrdinaryZombie(z,g.fieldcraft?.steerZombie?.(z,dir,pace)||dir,pace))return false;
    best.busy++;return true;
   }
   best.busy++;
   if(z.attackCooldown<=0){z.attackCooldown=1/def.attackRate;g.recordActorAction159?.(z,'attack',1/def.attackRate,{facing:z.facing});strike(best,def.damage*g.difficulty.enemyDamage*(def.structureDamage||1));}
   return true;
  }

  // ——— Rempart colossal ———
  // Fusiliers valides à `reach` cases d'une emprise.
  function guards(id,reach){
   const t=placed().find(p=>p.id===id);if(!t)return 0;
   const far=(u,r)=>Math.hypot(Math.max(0,r.left-u.x,u.x-r.right),Math.max(0,r.top-u.y,u.y-r.bottom))/TILE;
   return(g.units||[]).filter(u=>u.kind==='soldier'&&!u.dead&&u.health>0&&!u.regionAbsent&&far(u,t)<=reach).length;
  }
  const manned=()=>guards('colossalRampart',K.guardReach)>=K.guards;
  // 0 hors du pan, 1 sur un pan achevé, -1 sur un pan commencé et inachevé.
  function panOf(b){
   const s=state(),t=s.active&&s.works.colossalRampart.wave!==null&&s.sites.colossalRampart;
   if(!t||!b?.def?.wall||b.gx+(b.w||1)<=t.gx||b.gy+(b.h||1)<=t.gy||b.gx>=t.gx+(t.turn?1:K.site.size[0])||b.gy>=t.gy+(t.turn?K.site.size[0]:1)||C.VerticalCitadel175.bases[b.type])return 0;
   return done('colossalRampart')?1:-1;
  }
  const bearing=b=>{const p=panOf(b);return p<0?K.openDamage:p>0&&manned()?K.damage:1;};
  const climb=g.zombieCanClimb;
  if(typeof climb==='function')g.zombieCanClimb=function(entity,wall,...rest){
   const p=panOf(wall);if(!p)return climb.call(this,entity,wall,...rest);
   return climb.call(this,entity,Object.create(wall,{corpseLoad:{value:wall.corpseLoad-(p>0?K.load:-K.openLoad)}}),...rest);
  };
  // ——— Garnison et projecteurs du rempart ———
  const N=K.garrison,L=K.lamps,core=()=>g.core?.(),stairPace=C.VerticalPopulation181.stairSpeed;
  const alive=u=>Boolean(u)&&u.kind==='soldier'&&!u.dead&&u.health>0&&!u.regionAbsent,unitOf=id=>g.units?.find(u=>u.id===id);
  const crest=()=>heightOf(yard.steps('colossalRampart')),crew=()=>state().garrison.filter(m=>alive(unitOf(m.id))),posted=id=>state().garrison.some(m=>m.id===id);
  const pan=()=>placed().find(p=>p.id==='colossalRampart')||null,lengthwise=t=>t.right-t.left>=t.bottom-t.top;
  // Côté du pan tourné vers la cité : -1 au nord ou à l'ouest, 1 au sud ou à l'est.
  const inner=t=>{const c=core(),a=lengthwise(t);return(a?c.y<(t.top+t.bottom)/2:c.x<(t.left+t.right)/2)?-1:1;};
  // Point du pan : `along` cases depuis son bout, `out` cases vers la cité.
  const spotAt=(t,along,out=0)=>{const o=inner(t)*out*TILE;return lengthwise(t)?{x:t.left+along*TILE,y:(t.top+t.bottom)/2+o}:{x:(t.left+t.right)/2+o,y:t.top+along*TILE};};
  // Milieu de l'escalier : l'endroit le plus central dont le pied est libre. Relu quand le terrain change ; null s'il n'y en a aucun.
  let foot={key:'',mid:null};
  function middle(t){
   const key=[g.world.navigationVersion,t.left,t.top,t.right].join(':');
   if(foot.key!==key){
    const half=N.flight/2,free=p=>g.friendlyPositionClear({id:0,kind:'soldier',radius:C.SURVIVORS.soldier.radius,...p},p.x,p.y);let mid=null;
    for(let k=0;k<=SPAN-2*half&&mid===null;k++){const at=SPAN/2+(k%2?-1:1)*Math.ceil(k/2);if(at>=half&&at<=SPAN-half&&[-half,0,half].every(d=>free(spotAt(t,at+d,1))))mid=at;}
    foot={key,mid};
   }
   return foot.mid;
  }
  // Volées en lacet : une hauteur donne toujours le même point de l'escalier.
  const flightAt=(t,z)=>{const k=Math.floor(z/N.flight+1e-9),r=z/N.flight-k;return(middle(t)??SPAN/2)+((k%2?1-r:r)-.5)*N.flight;};
  function stair(){
   const t=pan(),H=crest();if(!t||!(H>0)||middle(t)===null)return[];
   const out=[];for(let z=0;z<H;z+=N.flight)out.push({...spotAt(t,flightAt(t,z),1),z});out.push({...spotAt(t,flightAt(t,H),1),z:H});return out;
  }
  const place=(u,m,t)=>{if(m.z>0)Object.assign(u,m.z<crest()?spotAt(t,flightAt(t,m.z),1):spotAt(t,m.along));};
  // Pose lue par la vue de dessus, la vue de citadelle, les tirs et la mêlée (src/vertical-population181.js).
  function perch(u){
   const m=state().garrison.find(m=>m.id===u?.id),t=m?.z>0&&pan();if(!t)return null;
   const top=m.z>=crest(),at=top?m.along:flightAt(t,m.z),k=C.clamp(Math.floor(at),0,SPAN-1),wall=yard.walls('colossalRampart')[k];
   return{z:m.z,site:wall?.id??null,level:-1,bridge:null,travel:null,px:U,sight:top?N.range:undefined,depth:top||lengthwise(t)&&inner(t)>0?t.bottom:u.y};
  }
  function free(){
   const V=g.vertical175?.population,t=pan(),c=t&&spotAt(t,SPAN/2),far=u=>Math.hypot(u.x-c.x,u.y-c.y);
   return t?(g.units||[]).filter(u=>alive(u)&&!(u.carry>0)&&!V?.isAssigned(u.id)&&!V?.detached(u.id)).sort((a,b)=>far(a)-far(b)||a.id-b.id):[];
  }
  function garrisonQuote(){
   if(!done('colossalRampart'))return no('Le rempart colossal n’est pas achevé.');
   if(yard.walls('colossalRampart').includes(null))return no('Le pan est ouvert : relevez d’abord ses murs.');
   if(!g.canIssueCommand())return no('Reprenez la partie pour agir.');
   if(middle(pan())===null)return no('Aucune place pour l’escalier au pied du pan, côté cité : dégagez trois cases contre le mur.');
   if(crew().filter(m=>!m.down).length>=N.crew)return no('Le faîte est au complet.');
   return free().length||crew().some(m=>m.down)?{ok:true}:no('Aucun fusilier disponible : tous sont affectés ou en sortie.');
  }
  function garrison(){
   const q=garrisonQuote();if(!q.ok)return q;
   const s=state();s.garrison=crew();for(const m of s.garrison)m.down=false;
   for(const u of free().slice(0,N.crew-s.garrison.length)){s.garrison.push({id:u.id,z:0,along:SPAN/2,down:false});u.navigation=null;}
   g.notify?.('Garnison du rempart : '+s.garrison.length+' fusilier'+(s.garrison.length>1?'s montent':' monte')+' au faîte par l’escalier.','good');g.save?.(false);return{ok:true};
  }
  function standDown(){
   const list=crew().filter(m=>!m.down);if(!list.length)return no('Personne n’est posté au faîte.');if(!g.canIssueCommand())return no('Reprenez la partie pour agir.');
   for(const m of list)m.down=true;g.notify?.('Garnison du rempart : elle redescend par l’escalier.');g.save?.(false);return{ok:true};
  }
  const release=(m,u)=>{const s=state();s.garrison=s.garrison.filter(o=>o!==m);if(u){u.state='idle';u.think=0;u.navigation=null;}};
  // Un pas d'un fusilier de la garnison : pied de l'escalier, montée, poste, tir. Vrai tant qu'il lui appartient.
  function updateGarrison(u,dt){
   const s=state(),m=s.garrison.find(m=>m.id===u.id);if(!m)return false;
   const t=pan(),H=crest();if(!t||!alive(u)||!(H>0)){release(m,u);return false;}
   u.fireCooldown=Math.max(0,u.fireCooldown-dt);u.supportActive=false;if(!done('colossalRampart'))m.down=true;
   if(m.z<=0){
    if(m.down){release(m,u);return false;}
    const at=spotAt(t,flightAt(t,0),1);u.state='move';if(!g.moveUnitToward(u,at,dt)&&Math.hypot(u.x-at.x,u.y-at.y)>4)return true;
    m.z=Math.min(H,stairPace*dt);
   }else if(m.z<H||m.down&&m.along===flightAt(t,H)){
    // Deux rangs de l'escalier : chacun monte ou descend à son pas.
    m.z=C.clamp(m.z+(m.down?-1:1)*stairPace*dt,0,H);u.state='move';if(m.z>=H)m.along=flightAt(t,H);
   }else{
    const rank=s.garrison.indexOf(m),goal=m.down?flightAt(t,H):(rank+.5)*SPAN/N.crew,way=goal-m.along,pace=u.speed/TILE*dt;
    m.along=Math.abs(way)<=pace?goal:m.along+Math.sign(way)*pace;u.state=Math.abs(way)>pace?'move':'idle';
    if(u.state==='move')u.facing=lengthwise(t)?(way>0?0:Math.PI):Math.sign(way)*Math.PI/2;
   }
   place(u,m,t);
   if(m.z>=H&&!m.down&&u.state==='idle'&&u.fireCooldown<=0){
    const seen=g.vertical175?.population?.guard(u,{z:H,range:N.range,cooldown:N.cooldown,dip:N.dip,px:U,pay:()=>(!g.citadel||g.citadel.canFire(1))&&yard.pay({ammo:1})});
    if(!seen)u.facing=outward(t);if(u.fireCooldown<=0)u.fireCooldown=N.scan;
   }
   return true;
  }
  // Mur du pan perdu : ceux qui se tenaient dessus tombent de leur hauteur, les autres redescendent.
  function collapse(b,was){
   const t=pan(),H=crest(),s=state();if(!t||!s.garrison.length)return;
   const at=(lengthwise(t)?b.gx-t.left/TILE:b.gy-t.top/TILE)+.5;let fallen=0;
   for(const m of crew()){
    const u=unitOf(m.id),along=m.z>=was?m.along:flightAt(t,m.z);m.down=true;if(!(m.z>0))continue;
    if(H>0&&Math.abs(along-at)>N.fall){if(m.z<was&&m.z>=H)m.along=flightAt(t,H);m.z=Math.min(m.z,H);place(u,m,t);continue;}
    fallen++;Object.assign(u,spotAt(t,C.clamp(along,.5,SPAN-.5),1));release(m,u);g.damageUnit(u,m.z*C.VerticalSiege176.fallDamagePerMetre);
   }
   if(fallen)g.notify?.('Rempart colossal : '+fallen+' fusilier'+(fallen>1?'s sont tombés':' est tombé')+' avec la maçonnerie. Le reste de la garnison redescend.','danger');
  }
  const outward=t=>lengthwise(t)?-inner(t)*Math.PI/2:inner(t)>0?Math.PI:0;
  // Projecteurs : le réseau (src/power-grid.js) lit la demande et rend s'il la sert ; nightwatch en fait deux vraies sources.
  let fed=false;
  const lampsOn=()=>state().lamps===2&&done('colossalRampart'),draw=()=>lampsOn()&&g.phase!=='calm'?L.power:0,feed=on=>{fed=Boolean(on);},lit=()=>fed&&draw()>0;
  const lampPosts=()=>{const t=state().lamps>0&&done('colossalRampart')&&pan();return t?[.25,.75].map(k=>({...spotAt(t,k*SPAN),lit:lit()})):[];};
  const beams=()=>{if(!lit())return[];const t=pan(),a=outward(t),turn=Math.sign(Math.sin((lengthwise(t)?0:Math.PI/2)-a));return lampPosts().map((p,k)=>({id:'rempart-'+k,x:p.x,y:p.y,r:L.light,z:crest()+LAMP,half:L.half,angle:a+(k?turn:-turn)*L.spread}));};
  function lampQuote(){
   if(!done('colossalRampart'))return no('Le rempart colossal n’est pas achevé.');
   if(state().lamps)return g.canIssueCommand()?{ok:true}:no('Reprenez la partie pour agir.');
   if(!yard.atDepot())return no(DEPOT);
   return C.canAfford(g.resources,L.cost)?{ok:true}:no('Il manque des ressources : '+yard.priceText(L.cost)+'.');
  }
  function switchLamps(){
   const q=lampQuote();if(!q.ok)return q;const s=state(),first=!s.lamps;if(first&&!yard.pay(L.cost))return no('Il manque des ressources.');
   s.lamps=s.lamps===2?1:2;g.refreshMetrics?.(true);
   g.notify?.(s.lamps===1?'Projecteurs du rempart éteints.':(first?'Projecteurs montés au faîte. ':'')+'Projecteurs en service : '+L.power+' de courant de l’alerte au matin, signature +'+L.signature+'.','good');g.save?.(false);return{ok:true};
  }
  const metrics=g.refreshMetrics;
  if(typeof metrics==='function')g.refreshMetrics=function(...args){const result=metrics.apply(this,args);if(lampsOn()&&Number.isFinite(this.signature))this.signature+=L.signature;return result;};
  // Premier mur perdu d'un pan entier : la tranche haute tombe avec lui.
  const destroy=g.destroyBuilding;
  g.destroyBuilding=function(b,...rest){
   const whole=b&&!b.dead&&panOf(b)&&yard.steps('colossalRampart')>0?yard.walls('colossalRampart'):[],bears=whole.includes(b)&&!whole.includes(null);
   const mine=b&&!b.dead&&panOf(b)!==0,was=mine?crest():0,result=destroy.call(this,b,...rest);
   if(bears&&b.dead){
    const left=(yard.raze('colossalRampart'),yard.steps('colossalRampart'));
    if(state().lamps){state().lamps=0;fed=false;this.refreshMetrics?.(true);this.notify?.('Les projecteurs du rempart sont tombés avec sa tranche haute.','danger');}
    this.notify?.('Rempart colossal : le pan est ouvert, sa tranche '+(left+1)+' s’effondre. Relevez les murs avant de la relancer.','danger');
   }
   if(mine&&b.dead)collapse(b,was);
   return result;
  };
  const zombies=g.updateZombies;
  g.updateZombies=function(...args){
   const wells=this.phase==='assault'?[...(this.cityWater219?.targets?.()||[]),...(this.corpseChain217?.targets?.()||[])]:[];
   targets=active()&&this.phase==='assault'?placed().filter(t=>R.health[t.id]&&t.owner.steps(t.id)>0)
    .map(t=>({...t,standing:true,busy:0})):[];
   for(const w of wells)targets.push({...w,standing:true,busy:0});
   try{return zombies.apply(this,args);}finally{targets=[];}
  };

  // ——— Pont-levis ———
  const gateById=id=>{const b=g.world?.buildings?.get(id);return b&&!b.dead&&b.completed&&b.def.gate?b:null;};
  const raised=id=>active()&&state().raised!==null&&state().raised===id;
  const reroute=()=>{if(g.world){g.world.navigationVersion++;g.world.flowDirty=true;}g.flowTimer=0;};
  // Porte servie : celle qui est levée, sinon la plus proche de l'emprise.
  function bridgeGate(){
   if(!done('drawbridge'))return null;if(state().raised!==null)return gateById(state().raised);
   const t=placed().find(p=>p.id==='drawbridge');let best=null,far=B.reach+1e-9;
   for(const b of g.world.buildings.values())if(!b.dead&&b.completed&&b.def.gate){const d=gap(t,b);if(d<=far&&(!best||d<far)){best=b;far=d;}}
   return best;
  }
  function bridgeQuote(){
   if(!done('drawbridge'))return no('Le pont-levis n’est pas achevé.');
   if(!bridgeGate())return no('Aucune porte achevée à '+B.reach+' cases de l’emprise.');
   if(g.phase==='assault')return no('Le pont ne se manœuvre pas pendant l’assaut.');
   return yard.atDepot()?{ok:true}:no(DEPOT);
  }
  let moving=false;
  const turn=(gate,mode)=>{moving=true;try{return g.setGateMode(mode,gate);}finally{moving=false;}};
  function moveBridge(up){
   const q=bridgeQuote();if(!q.ok)return q;
   if(up===(state().raised!==null))return no(up?'Le pont est déjà levé.':'Le pont est déjà baissé.');
   const gate=bridgeGate();if(!turn(gate,up?'closed':'auto'))return no('La porte ne peut pas être manœuvrée : passage occupé.');
   state().raised=up?gate.id:null;reroute();
   g.notify?.(up?'Pont levé : la porte est fermée à tous et encaisse ×'+amount(B.damage)+'. Personne ne sort ni ne rentre par là.':'Pont baissé : la porte rouvre aux alliés.',up?'normal':'good');
   g.save?.(false);return{ok:true};
  }
  const gateMode=g.setGateMode;
  g.setGateMode=function(mode,b=this.selectedBuilding,...rest){
   if(!moving&&b&&raised(b.id)){this.notify?.('Pont levé : baissez-le au dépôt avant de changer cette porte.','danger');return false;}
   return gateMode.call(this,mode,b,...rest);
  };
  const damage=g.damageBuilding;
  g.damageBuilding=function(b,n,...rest){return damage.call(this,b,b&&raised(b.id)?n*B.damage:b?n*bearing(b):n,...rest);};
  let bound=null;
  function bind(){
   const w=g.world;if(!w||bound===w||typeof w.movementCost!=='function')return;bound=w;
   const cost=w.movementCost.bind(w);
   w.movementCost=(gx,gy,...rest)=>{const v=cost(gx,gy,...rest);return state().raised!==null&&raised(w.atCell(gx,gy)?.id)?Math.max(v,B.flowCost):v;};
   if(state().raised!==null)reroute();
  }
  for(const name of ['startNew','restoreSave']){const old=g[name];g[name]=function(...args){const result=old.apply(this,args);bind();const t=pan();if(t)for(const m of state().garrison){const u=unitOf(m.id);if(u)place(u,m,t);}return result;};}

  // ——— Chemin de ronde, voisinage, suivi ———
  const walking=()=>done('rampartWalk')&&sieged()&&!state().cut;
  // Plafond du moral : logements à portée de la nécropole achevée.
  function homes(){
   const t=active()&&first.done('necropolis')?placed().find(p=>p.id==='necropolis'):null;if(!t)return 0;
   let n=0;for(const b of g.world.buildings.values())if(!b.dead&&b.completed&&b.type!=='core'&&b.def.housing>0&&gap(t,b)<=M.radius)n++;
   return n;
  }
  const moraleCap=()=>100-Math.min(M.most,homes()*M.perHome);
  // ——— Eau, courant, radio ———
  const flow=()=>done('waterTower')?Q.flow*(g.cityWater219?.factors?.().source??1):0;
  // Front servi par les grandes douves : le côté du dépôt où se trouve l'ouvrage.
  function served(){
   const t=placed().find(p=>p.id==='greatMoat'),c=g.core();if(!t||!c)return null;
   const side=(x,y)=>{const dx=x-c.x,dy=y-c.y;return Math.abs(dx)>=Math.abs(dy)?dx>=0?'est':'ouest':dy>=0?'sud':'nord';},name=side((t.left+t.right)/2,(t.top+t.bottom)/2);
   return{name,holds:d=>side((d.x+.5)*TILE,(d.y+.5)*TILE)===name};
  }
  const summer=()=>g.seasons219?.current?.()?.id==='summer';
  function water(dt){
   const n=flow();if(n>0)g.siege?.supplyCityWater219?.(n*dt);
   if(!done('greatMoat'))return;
   const f=served(),wet=f&&g.earthworks217?.irrigate?.(f.holds,D.keep)||0;
   if(wet&&summer())g.siege?.drawCityWater215?.(wet*D.summerLeak*dt);
  }
  // Courant de la centrale : rien sans carburant, rien la nuit où les Éteints l'ont coupée.
  function power(){const {fuel}=g.resources;return done('greatPower')&&!state().out&&fuel>0?P.power:0;}
  const fuelRate=()=>power()?P.fuel*(g.hasResearch?.('grid')?.75:1):0;
  // Les Éteints n'agissent que si un module les définit, si la campagne les a tirés et tant qu'aucun accord ni défaite ne les retient.
  function darkeners(){
   const F=g.factions219;
   return Boolean(F?.active?.()&&F.drawn?.()?.includes('eteints')&&root.DeadwallFactions219?.defined?.().includes('eteints')&&!F.pledged?.('eteints')&&!['Entente','À D-17','Ralliée','Détruite'].includes(F.standing?.('eteints')));
  }
  let alert=null;
  function nightfall(){
   const now=sieged(),s=state();
   if(alert===false&&now&&done('greatPower')&&g.wave%P.cutEvery===0&&darkeners()&&guards('greatPower',P.guardReach)<P.guards){
    s.out=true;g.refreshMetrics?.(true);g.notify?.('Grande centrale coupée : les Éteints ont saboté la ligne. Le courant reviendra au matin. Deux fusiliers à proximité les tiennent à distance.','danger');
   }
   if(!now&&s.out){s.out=false;g.refreshMetrics?.(true);}
   alert=now;
  }
  let seen=null;
  function watch(){
   const s=state(),list=(g.fallbackOrder?.breachList?.()||[]).map(b=>b.id);
   if(!sieged()){s.cut=false;for(const id of ALL)s.hits[id]=0;}
   else if(seen&&!s.cut&&list.some(id=>!seen.has(id))){
    const live=walking();s.cut=true;if(live)g.notify?.('Chemin de ronde coupé : une brèche arrête la circulation jusqu’au matin.','danger');
   }
   seen=new Set(list);
   if(s.raised!==null&&!gateById(s.raised)){s.raised=null;reroute();g.notify?.('Pont-levis : la porte qu’il servait est détruite.','danger');}
  }
  const economy=g.economyTick;
  g.economyTick=function(dt,...rest){
   const before=this.morale,result=economy.call(this,dt,...rest);
   if(!open()||!(dt>0)||this.state!=='playing'||this.gameOver)return result;
   bind();watch();nightfall();water(dt);if(state().garrison.length)state().garrison=crew();
   if(walking())for(const u of this.units)if(u.kind==='soldier'&&!u.dead)u.speed*=R.works.rampartWalk.speed;
   const cap=moraleCap();if(this.morale>cap)this.morale=Math.max(cap,Math.min(before,this.morale)-dt*M.drain);
   return result;
  };

  // ——— Campagne ancienne ———
  function activateQuote(){
   if(active())return no('Cette campagne suit déjà les ouvrages de cité.');
   if((g.tier?.id||0)<R.startAge)return no('Les ouvrages de cité viendront à l’âge '+AGE+'.');
   if(sieged())return no('Jamais de l’alerte à la fin de l’assaut.');
   return yard.atDepot()?{ok:true}:no(DEPOT);
  }
  function activate(){
   const q=activateQuote();if(!q.ok)return q;
   first.activate();restart(fresh());
   g.notify?.('La cité suit désormais les grands ouvrages et les ouvrages de cité. Tout ouvrage debout devient une cible pendant l’assaut.','good');
   g.save?.(false);return{ok:true};
  }

  // ——— Lecture ———
  const targetText='Pendant l’assaut, les infectés à '+A.reach+' cases d’un ouvrage debout, sans mur entre eux, s’en détournent ; '+A.attackers+' au plus le frappent à la fois. À zéro, sa tranche la plus haute est détruite avec le chantier posé dessus : elle se repaie. Une tranche qui a tenu est reprise au matin.';
  const wearText=()=>ALL.filter(id=>wear(id)>0).map(id=>nameOf(id)+' : '+Math.ceil(R.health[id]-state().hits[id])+' / '+R.health[id]).join(' · ');
  function bridgeText(){const gate=bridgeGate();return gate?gate.def.name+(state().raised!==null?' : pont levé, fermée à tous':' : pont baissé'):'aucune porte à '+B.reach+' cases';}
  // Une ligne pour la carte « Grands ouvrages » du dossier de situation (src/great-works217.js).
  function line(){
   if(!open())return'';
   const w=state().works;return[...IDS.filter(id=>w[id].wave!==null).map(id=>NAMES[id]+' '+(done(id)?'achevé'+(FEMALE[id]||''):w[id].steps+'/'+R.works[id].steps.length)),...(wearText()?['frappés — '+wearText()]:[])].join(' · ');
  }
  function networkRows(){
   const rows=[],s=state();
   if(done('waterTower'))rows.push({label:'Eau du château d’eau',value:amount(flow()*60)+' par minute vers les citernes. Sans citerne, l’eau se perd.'});
   if(s.sites.greatMoat){const f=served(),list=(g.earthworks217?.list?.()||[]).filter(f.holds),wet=list.filter(d=>d.wet).length;
    rows.push({label:'Front des grandes douves',value:'Front '+f.name+', le côté du dépôt où se trouve l’ouvrage : '+(list.length?wet+' case'+(wet>1?'s':'')+' en eau sur '+list.length+' creusée'+(list.length>1?'s':''):'aucun fossé, creusez-en devant les murs')+'. Le remplissage laisse '+Math.round(D.keep*100)+' % des citernes à la population.'});}
   if(done('greatPower'))rows.push({label:'Courant de la centrale',value:s.out?'Coupé jusqu’au matin par les Éteints.':power()?'+'+P.power+', pour '+amount(fuelRate()*60)+' carburant par minute.':'Aucun : plus de carburant.'});
   if(done('transmitter'))rows.push({label:'Portée de l’émetteur',value:amount(E.radio/1000)+' km autour de D-17.'});
   if(s.sites.colossalRampart){const n=guards('colossalRampart',K.guardReach),p=s.works.colossalRampart.wave===null?0:done('colossalRampart')?1:-1;
    rows.push({label:'Pan du rempart',value:(yard.walls('colossalRampart').includes(null)?'Pan ouvert : relevez les murs. ':'')+(p<0?'Inachevé : ses murs encaissent ×'+amount(K.openDamage)+' et se franchissent plus tôt.':p?n+' fusilier'+(n>1?'s':'')+' à '+K.guardReach+' cases : '+(manned()?'pan gardé, dégâts ×'+amount(K.damage)+'.':'pan vide, aucune protection de plus contre les coups.'):'Pas encore commencé : murs ordinaires.')});}
   if(done('colossalRampart')){
    const list=crew(),up=list.filter(m=>!m.down&&m.z>=crest()).length,moving=list.length-up;
    rows.push({label:'Garnison du faîte',value:(list.length?up+' fusilier'+(up>1?'s':'')+' au poste sur '+N.crew+(moving?', '+moving+' dans l’escalier ou en chemin':''):'Personne là-haut')+'. Tir à '+N.range+' m en ligne droite, munitions du stock commun ; le pied du pan reste hors d’angle.'});
    rows.push({label:'Projecteurs du rempart',value:!s.lamps?'Non montés.':s.lamps===1?'Éteints : ni courant, ni signature.':'En service, signature +'+L.signature+' : '+(lit()?'allumés, '+L.power+' de courant.':draw()?'le réseau ne les alimente pas, noir devant le pan.':'ils s’allument à l’alerte.')});
   }
   return rows;
  }
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant les ouvrages de cité. Elle peut les suivre par une décision prise au dépôt à partir de l’âge '+AGE+', gratuite et sans retour.',rows:[{label:'Ouvrages de cité',value:'Non suivis'},{label:'Ce que la décision change',value:(IDS.length+W.IDS.length)+' grands ouvrages à bâtir. '+targetText}]};
   if(!open())return{summary:'La cité est encore trop petite pour de tels chantiers. Les ouvrages de cité viendront à l’âge '+AGE+'.',rows:[{label:'Ouvrages de cité',value:'Aucun avant l’âge '+AGE}]};
   const live=IDS.filter(done).map(id=>NAMES[id]),near=homes(),rows=[...yard.workRows().map((r,i)=>({...r,value:r.value+' Emprise '+R.works[IDS[i]].site.size.join(' × ')+' : '+yard.siteText(IDS[i])+'.'})),{label:'Cible de la horde',value:targetText+(wearText()?' Points restants — '+wearText()+'.':'')}];
   if(done('drawbridge'))rows.push({label:'Porte du pont-levis',value:bridgeText()+'.'});
   rows.push(...networkRows());
   if(done('rampartWalk')&&state().cut)rows.push({label:'Circulation',value:'Coupée par une brèche jusqu’au matin.'});
   rows.push({label:'Voisinage de la nécropole',value:first.done('necropolis')?near+' logement'+(near>1?'s':'')+' à '+M.radius+' cases : moral plafonné à '+moraleCap()+'.':'Achevée, elle retire '+M.perHome+' au plafond du moral par logement à '+M.radius+' cases, '+M.most+' au plus.'});
   return{summary:live.length?'Achevés : '+live.join(', ')+'. Chaque ouvrage résout un problème et en crée un.':'Aucun ouvrage de cité achevé. Un ouvrage inachevé ne sert à rien, mais la horde peut déjà le détruire.',rows};
  }
  function actions(){
   if(!active()){const q=activateQuote();return[{id:'activate',label:'Suivre les ouvrages de cité',description:'Gratuit et sans retour. Ouvre aussi le beffroi et la nécropole. '+targetText,disabled:!q.ok,reason:q.reason||'La décision vaut pour toute la campagne.',run:activate}];}
   const list=yard.actions();
   if(done('drawbridge')){const up=state().raised===null,q=bridgeQuote();list.unshift({id:'bridge',label:up?'Lever le pont-levis':'Baisser le pont-levis',description:bridgeText()+'. '+(up?'Porte fermée à tous, dégâts ×'+amount(B.damage)+' ; elle n’est plus un point faible pour la horde.':'La porte rouvre aux alliés et retrouve sa solidité ordinaire.'),disabled:!q.ok,reason:q.reason||'',run:()=>moveBridge(up)});}
   if(done('colossalRampart')){
    const q=garrisonQuote(),p=lampQuote(),on=crew().filter(m=>!m.down).length,s=state().lamps;
    list.unshift({id:'garrison',label:'Garnir le faîte du rempart ('+on+' / '+N.crew+')',description:'Les fusiliers libres les plus proches montent par l’escalier et tirent du faîte avec les munitions communes. Si un mur du pan cède sous eux, ils tombent.',disabled:!q.ok,reason:q.reason||'',run:garrison});
    if(on)list.splice(1,0,{id:'garrisonDown',label:'Faire redescendre la garnison',description:on+' fusilier'+(on>1?'s':'')+' là-haut ou en chemin. La descente prend le temps de l’escalier.',disabled:!g.canIssueCommand(),reason:'',run:standDown});
    list.splice(on?2:1,0,{id:'lamps',label:!s?'Monter des projecteurs au faîte':s===1?'Allumer les projecteurs du rempart':'Éteindre les projecteurs du rempart',description:(!s?'Coût : '+yard.priceText(L.cost)+'. ':'')+'Deux faisceaux devant le pan, de l’alerte au matin, pour '+L.power+' de courant. Sans courant, le noir. En service, signature +'+L.signature+'.',disabled:!p.ok,reason:p.reason||'',run:switchLamps});
   }
   return list;
  }
  // En sortie : le rempart achevé dépasse l'horizon. Silhouette à sa place, ou au bord du cadre avec une flèche et la distance.
  function drawLandmark(){
   if(!done('colossalRampart')||g.state!=='playing'||!g.ctx||!g.frontier?.active?.())return;
   const t=pan(),M=spotAt(t,SPAN/2),q=root.DeadwallAtlasProjection.toRegion(M.x,M.y,g),f=g.frontier.position(),s=g.frontier.scale(),d=Math.hypot(q.x-f.x,q.y-f.y);
   const A=K.landmark,reach=A.reach*(1-(1-A.rain)*C.clamp(g.weather||0,0,1))*(lampsOn()?1:A.night+(1-A.night)*C.clamp(g.daylight?.()??1,0,1));if(f.inside||d>reach)return;
   const c=g.ctx,W=g.width,H=g.height,safe=g.hud135?.safeFrame?.()||{left:0,top:0,right:W,bottom:H},x=W/2+(q.x-f.x)*s,y=H/2+(q.y-f.y)*s,pad=64;
   const ex=C.clamp(x,safe.left+pad,Math.max(safe.left+pad,safe.right-pad)),ey=C.clamp(y,safe.top+pad,Math.max(safe.top+pad,safe.bottom-pad)),off=ex!==x||ey!==y,k=1-.6*d/reach,w=54*k,h=26*k;
   c.save();c.setTransform?.(g.dpr||1,0,0,g.dpr||1,0,0);c.globalAlpha=.55+.4*k;
   c.fillStyle='#2b2a26';c.strokeStyle='rgba(222,208,168,.9)';c.lineWidth=1.2;c.beginPath();c.moveTo(ex-w/2,ey);
   for(let i=0;i<6;i++){const a=ex-w/2+w*i/6;c.lineTo(a,ey-h);c.lineTo(a+w/12,ey-h);c.lineTo(a+w/12,ey-h+4*k);c.lineTo(a+w/6,ey-h+4*k);}
   c.lineTo(ex+w/2,ey);c.closePath();c.fill();c.stroke();
   if(lampsOn()){c.fillStyle='#fff2c4';for(const e of[-.25,.25])c.fillRect(ex+w*e-1.5,ey-h-4,3,3);}
   c.font='11px sans-serif';c.textAlign='center';const label='REMPART DE D-17'+(off?' · '+(d>=1000?amount(Math.round(d/100)/10)+' km':Math.round(d/10)*10+' m'):'');
   c.fillStyle='rgba(8,10,9,.8)';c.fillText?.(label,ex+1,ey+15);c.fillStyle='rgba(228,216,180,.95)';c.fillText?.(label,ex,ey+14);
   if(off){const a=Math.atan2(y-ey,x-ex),r=w/2+14,at=(b,n)=>[ex+Math.cos(a)*r+Math.cos(b)*n,ey-h/2+Math.sin(a)*r+Math.sin(b)*n];c.beginPath();c.moveTo(...at(a,8));c.lineTo(...at(a+2.5,7));c.lineTo(...at(a-2.5,7));c.closePath();c.fill();}
   c.restore();
  }
  if(root.document&&typeof g.render==='function'){const render=g.render;g.render=function(...args){const result=render.apply(g,args);try{drawLandmark();}catch(error){/* un repère ne bloque jamais le jeu */}return result;};}
  function restart(next){fed=false;foot={key:'',mid:null};use(next);seen=null;alert=null;targets=[];bind();}
  const api=Object.freeze({...yard,signature:()=>yard.signature()+(lampsOn()?L.signature:0),posted,perch,crest:()=>state().garrison.some(m=>m.z>0)?crest()*U:0,updateGarrison,garrison,garrisonQuote,standDown,crew:()=>crew().map(m=>({...m})),stair,lampPosts,switchLamps,draw,feed,beams,landmark:drawLandmark,overview,actions,line,engage,wear,hits:()=>({...state().hits}),raised,bridgeGate,bridgeQuote,raise:()=>moveBridge(true),lower:()=>moveBridge(false),
   walking,cut:()=>state().cut,pooled:()=>done('greatDepot'),convoyLot:()=>done('convoyStation')?S.lot:1,flow,front:()=>served()?.name||null,power,fuelRate,radioRange:()=>done('transmitter')?E.radio:0,lure:()=>done('transmitter'),guards,manned,panOf,darkeners,out:()=>state().out,homes,moraleCap,activateQuote,activate,snapshot:()=>validate({...state(),garrison:crew()})});g.greatWorks219=api;
  g.expansions.register({id:'greatWorks219',title:'Ouvrages de cité',overview,actions,validate,snapshot:api.snapshot,restore:raw=>restart(validate(raw)),reset:()=>restart(fresh())});
  return api;
 }
 const api=Object.freeze({IDS:Object.freeze(IDS),NAMES:Object.freeze(NAMES),initial,fresh,validate,paint,fpsBoxes,install});root.DeadwallGreatWorks219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
