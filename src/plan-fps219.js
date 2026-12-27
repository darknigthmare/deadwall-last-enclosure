// Volumes du plan de D-17 dans la vue FPS (docs/GAME_BIBLE.md, vue de citadelle) : maisons, arrière-cours, stations, ruines,
// clôtures, épaves, gisements, arbres et véhicules, aux places, orientations et tons que peint la vue 2,5D.
// Présentation seule : lit le plan (`exploration125`), les nœuds du monde, le garage et le véhicule en service. Aucun tirage
// du jeu, aucune écriture, aucune horloge, aucune collision. Les choix de modèle viennent des fonctions pures de l'art 2,5D.
// Le maillage est gardé par liste de nœuds et refait seulement si le monde change ou si l'œil se déplace de `step` mètres ;
// il est rangé du plus proche au plus lointain. En échec, il rend `null` : le peintre garde ses volumes d'origine.
(function(root,factory){
 const api=factory(root);
 root.DeadwallPlanFPS219=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis,function(root){
 'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.PlanFps219Rules,TILE=C.TILE,VEHICLES=C.WorldEvolution.RULES.vehicles;
 const lib=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const hex=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);
  // Matière de chaque ton (src/matter-fps219.js), lue par le seul rendu avancé ; les mélanges gardent celle du premier ton.
 const Matter=lib('DeadwallMatterFPS219','./matter-fps219.js'),MATTER=new Map(Object.entries({
  tile:'a9603a 96573a 91583a 7d4d37',slate:'5a5d62 80695e 48484c 4c4a48',sheet:'7d7f80 87563f 7b857d 939599 74503f 84736a 676d6f 65625f 737c70 8b7d66 6b7c80 807b6b 97806c a89a88 918e86 98958b 7f7c73 4a4038 746b55 7c8574',
  concrete:'a69d90 56524e 645b50 b6aca1 77736a 8b8577 8f8976 9d9381 9a9d89 686a5d a3a18a 77786a 777869',glass:'2d3a37 26302f 6f858c 314843',plaster:'7a7463 7a7f70 758078 7e8c80 797568',brick:'8a5a44 817565 707972 73685b',
  wood:'5f4a35 6d5740 4d3c2c 75604a 8a7851 6a5747 7a5b3f 68523a 8c7359 7d5b43 74624a 665641 6d5940 5b4a38 6f5f49 74603f 343831 33372e 86623e 8a744c 6a5b43 6e5a41 a9835f a89255 6a5a49',bark:'594530 b9b3a1 463a37 6b5036',
  leaf:'5d6222 5e6a21 656c2a 606426 435638 7a7a48 7e8329 5d6430 656133 5f6d31 57642f',rock:'b3a28e 877f79 76706c 887d71 8e8274 9a9077 7f7265 9d957c 7c7461',earth:'74694e',grass:'454f38',cloth:'7d7548 6f6147',rubber:'1c1f1d 33322f',
  steel:'76543c 5c4e35 7e7267 544531 b29678 6b5d50 cfbfa6 6e6050 c8b494 5b4d3b 5c4c3a 83744b ba9e77 5d5241 cfbb9c 7a6a57 4f6489 8e9582 a4aa94 737966 6f746e 7a5c45 8a6e4c 694f40 7a6250 5a5a55 6a5444 595f59 535f51 6d5344 4b4d47 43473d 6b6a63 a3a08c'
 }).flatMap(([m,list])=>list.split(' ').map(h=>['#'+h,Matter?.M[m]||0])));
 const keep=(from,c)=>{if(from.m)c.m=from.m;return c;},memo=new Map(),ink=s=>{let c=memo.get(s);if(!c){memo.set(s,c=hex(s));if(MATTER.get(s))c.m=MATTER.get(s);}return c;};
 const mix=(a,b,t)=>keep(a,a.map((v,i)=>v+(b[i]-v)*t)),shade=(c,k)=>keep(c,c.map(v=>v*k));
 const roll=(id,k)=>{let h=Math.imul((Number(id)|0)+1,0x9E3779B1)^Math.imul(k+1,0x85EBCA6B);h=Math.imul(h^h>>>15,0x2C1B3C6D);return((h^h>>>13)>>>0)/4294967296;};

 // --- Plume : triangles (x,y,z,r,v,b) dans un repère posé au sol et tourné --------------------------------
 // L'ombrage par orientation est celui du peintre FPS (`SHADES`) : le rendu avancé sait le retirer.
 class Pen{
  constructor(){this.data=new Float32Array(65536);this.skin=new Int8Array(65536/6*4);this.length=0;this.field=[];this.lod=0;this.at(0,0,0,0);}
  // Une face à 45° juste hésiterait, d'un pixel à l'autre, entre deux orientations dans le rendu avancé : on l'évite.
  at(x,y,z=0,angle=0){this.x=x;this.y=y;this.z=z;if(Math.abs(Math.abs(Math.cos(angle))-Math.abs(Math.sin(angle)))<.05)angle+=.05;this.c=Math.cos(angle);this.s=Math.sin(angle);return this;}
  // Quatre coins (repère local) ; un côté supérieur réduit à un point donne un seul triangle.
  // `round` : normale lissée d'un point (repère local), pour un houppier ou un fût ; sinon celle de la face.
  quad(p,tint,round=null){
   if(this.length+36>this.data.length){const next=new Float32Array(this.data.length*2),skin=new Int8Array(this.data.length/3*4);next.set(this.data);skin.set(this.skin);this.data=next;this.skin=skin;}
   const {c,s}=this,q=p.map(v=>[this.x+v[0]*c-v[1]*s,this.y+v[0]*s+v[1]*c,this.z+v[2]]),a=[q[2][0]-q[0][0],q[2][1]-q[0][1],q[2][2]-q[0][2]],b=[q[3][0]-q[1][0],q[3][1]-q[1][1],q[3][2]-q[1][2]];
   const nx=a[1]*b[2]-a[2]*b[1],ny=a[2]*b[0]-a[0]*b[2],nz=a[0]*b[1]-a[1]*b[0],n=Math.hypot(nx,ny,nz)||1;
   const k=Math.abs(nz)/n>.6?nz>0?1:.5:Math.abs(ny)>Math.abs(nx)?ny>0?.83:.68:nx>0?.75:.6,d=this.data;let i=this.length,o=i/6*4;const skin=this.skin,m=(tint.m||0)*5;
   const point=p[2]===p[3];for(const j of point?[0,1,2]:[0,1,2,0,2,3]){if(round){const v=round(p[j]),l=127/(Math.hypot(...v)||1);skin[o++]=(v[0]*c-v[1]*s)*l;skin[o++]=(v[0]*s+v[1]*c)*l;skin[o++]=v[2]*l;skin[o++]=-m;}else{skin[o++]=nx/n*127;skin[o++]=ny/n*127;skin[o++]=nz/n*127;skin[o++]=m;}d[i++]=q[j][0];d[i++]=q[j][1];d[i++]=q[j][2];d[i++]=tint[0]*k;d[i++]=tint[1]*k;d[i++]=tint[2]*k;}
   this.length=i;
  }
  // Volume entre un contour bas et un contour haut (même nombre de points, sens direct). Le dessous n'est jamais tracé.
  solid(low,high,tint,top=tint,round=null,cap=null){
   const n=low.length;for(let i=0;i<n;i++){const j=(i+1)%n,same=high[i][0]===high[j][0]&&high[i][1]===high[j][1];this.quad([low[i],low[j],same?high[i]:high[j],high[i]],tint,round);}
   if(top){const flat=high.every(p=>p[0]===high[0][0])||high.every(p=>p[1]===high[0][1]);if(!flat)for(let i=1;i<n-1;i+=2){const d=high[(i+2)%n];this.quad([high[0],high[i],high[i+1],i+2<n?d:high[i+1]],top,cap);}}
  }
  // Boîte centrée en (x,y) ; `o` : `tw`,`th` dimensions du sommet, `tx`,`ty` son décalage, `top` son ton (`null` : ouvert).
  box(x,y,z,w,h,d,tint,o={}){
   const ring=(cx,cy,a,b,e)=>[[cx-a/2,cy-b/2,e],[cx+a/2,cy-b/2,e],[cx+a/2,cy+b/2,e],[cx-a/2,cy+b/2,e]],tw=o.tw??w,th=o.th??h;
   this.solid(ring(x,y,w,h,z),ring(x+(o.tx||0),y+(o.ty||0),tw,th,z+d),tint,o.top===undefined?tint:o.top);
   if(Math.min(w,h)>=.5){const c=Math.abs(this.c),s=Math.abs(this.s),W=w*c+h*s,H=w*s+h*c;this.field.push({box:{x:this.x+x*this.c-y*this.s-W/2,y:this.y+x*this.s+y*this.c-H/2,z:this.z+z,w:W,h:H,d:d*(tw<w||th<h?.6:1)},tint:o.top||tint});}
  }
  // Prisme vertical à `n` côtés, de rayon `r` en bas et `r2` en haut.
  drum(x,y,z,r,r2,d,tint,n=8,o={}){
   const ring=(q,e)=>q?Array.from({length:n},(_,i)=>{const a=(i+(n%8?.5:0))*Math.PI*2/n;return[x+Math.cos(a)*q,y+Math.sin(a)*q*(o.flat||1),e];}):Array.from({length:n},()=>[x,y,e]);
   this.solid(ring(r,z),ring(r2,z+d),tint,o.top===undefined?tint:o.top,o.round||(n>=8?v=>[v[0]-x,v[1]-y,(r-r2)/d*Math.max(r,r2)]:null),o.round||null);
   if(r>=.35)this.field.push({box:{x:this.x+x*this.c-y*this.s-r,y:this.y+x*this.s+y*this.c-r,z:this.z+z,w:r*2,h:r*2,d:d*(r2<r?.7:1)},tint});
  }
  // Roue : cylindre couché en travers, flanc extérieur et jante du côté `side` (0 : des deux).
  wheel(x,y,r,w,side,tint,rim){
   const n=this.lod?8:12,ring=(q,e,s)=>Array.from({length:n},(_,i)=>{const a=(i+.5)*Math.PI*2/n;return[x+Math.cos(a)*q,y+e*s,r+Math.sin(a)*q*s];}),round=v=>[v[0]-x,0,v[2]-r];
   const disc=(p,t,s)=>{for(let i=1;i<n-1;i+=2)this.quad(s>0?[p[0],p[i],p[i+1],p[i+2]||p[i+1]].reverse():[p[0],p[i],p[i+1],p[i+2]||p[i+1]].reverse(),t);};
   for(const s of side?[side]:[-1,1]){disc(ring(r,w/2,s),tint,s);disc(ring(r*.56,w/2+.012,s),rim,s);}
   const a=ring(r,-w/2,1),b=ring(r,w/2,1);for(let i=0;i<n;i++){const j=(i+1)%n;this.quad([b[i],b[j],a[j],a[i]],tint,round);}
  }
  // Cylindre couché le long de x.
  tube(x0,x1,z,r,tint,n=8){
   const p=Array.from({length:n},(_,i)=>{const a=(i+.5)*Math.PI*2/n;return[Math.cos(a)*r,z+Math.sin(a)*r];});
   for(let i=0;i<n;i++){const [a,b]=p[i],[c,d]=p[(i+1)%n];this.quad([[x0,a,b],[x0,c,d],[x1,c,d],[x1,a,b]],tint);}
   for(const [x,flip]of [[x0,1],[x1,0]])for(let i=1;i<n-1;i++){const t=[[x,...p[0]],[x,...p[i]],[x,...p[i+1]]];if(flip)t.reverse();this.quad([...t,t[2]],tint);}
   this.field.push({box:{x:this.x+(x0+x1)/2*this.c-(this.c?Math.abs(x1-x0)/2*Math.abs(this.c)+r*Math.abs(this.s):r),y:this.y+(x0+x1)/2*this.s-(Math.abs(x1-x0)/2*Math.abs(this.s)+r*Math.abs(this.c)),z:this.z+z-r,w:Math.abs((x1-x0)*this.c)+2*r*Math.abs(this.s),h:Math.abs((x1-x0)*this.s)+2*r*Math.abs(this.c),d:r*1.9},tint});
  }
 }

 // --- Tons dominants, relevés sur les planches de la vue 2,5D -------------------------------------------
 const TERRA='#a9603a',SLATE='#5a5d62',STEEL='#7d7f80',RUST='#87563f',PALE='#a69d90',DARK='#56524e',GREEN='#7b857d',GLASS='#2d3a37',FRAME='#87978b',DOOR='#343831',CHIMNEY='#8a5a44';
 // Une entrée par modèle de toit de `interior-art153.js`, dans l'ordre de ses familles :
 // forme, ton, puis c cheminées, d lucarnes, v extracteurs, s verrière, t réservoir, x croix.
 const COTTAGE=[['hip','#96573a',{c:1}],['gable',SLATE,{c:1}],['hip',TERRA,{c:1}],['gable',TERRA,{c:1,d:1}],['mansard',SLATE,{d:2}],['low',GREEN,{v:1}]];
 const RETAIL=[['flat',DARK,{v:2}],['low','#939599',{v:2}],['hip',TERRA,{s:1}],['flat',PALE,{v:2}],['low',STEEL,{v:2,s:1}],['flat','#645b50',{v:2}]];
 const ROWHOUSE=[['gable',SLATE,{c:2}],['gable','#91583a',{}],['flat',PALE,{v:2}],['flat','#48484c',{t:1}],['gable',SLATE,{c:2,d:3}],['gable',TERRA,{c:2}]];
 const ROOFS={cottage:COTTAGE,retail:RETAIL,rowhouse:ROWHOUSE,farm:[['gable','#7d4d37',{c:2}],['low','#80695e',{}],COTTAGE[2],COTTAGE[3],COTTAGE[5],ROWHOUSE[5]],
  workshop:[['low',STEEL,{s:1}],['low','#74503f',{v:1}],['low','#84736a',{v:2}],['saw','#676d6f',{}],['flat',PALE,{v:2}],['low',RUST,{v:1}]],clinic:[['flat','#b6aca1',{x:1}],['low','#65625f',{s:1}],...RETAIL.slice(2)]};
 const WALLS={bungalow:'#807966',twoStorey:'#817565',rowHouse:'#707972',farmhouse:'#82735c',houseSmall:'#797568',houseWide:'#807a69',shop:'#758078',workshop:'#73685b',clinic:'#7e8c80',diner:'#897664'};
 const TREES={oak:'#5d6222',beech:'#5e6a21',birch:'#656c2a',pine:'#606426',fir:'#435638',willow:'#7a7a48',poplar:'#7e8329',alder:'#5d6430',fruit:'#656133'};
 const ROCKS={limestone:'#b3a28e',granite:'#877f79',schist:'#76706c',scree:'#887d71'};
 const SKINS={'sedan:props':'#76543c','pickup:props':'#5c4e35','van:props':'#7e7267','truck:props':'#544531',art158Vehicles:'#b29678',art158HeavyVehicles:'#6b5d50',art139Bus:'#cfbfa6',art139Truck:'#6e6050',art140Van:'#c8b494'};
 const SERVICE={skate:'#86623e',bike:'#5b4d3b',motorcycle:'#5c4c3a',compact:'#83744b',break:'#ba9e77',buggy:'#5d5241',van:'#cfbb9c',bus:'#cfbfa6',truck:'#7a6a57'};

 // --- Maisons -------------------------------------------------------------------------------------------
 // Modèle de toit : même tirage d'apparence que la 2,5D (fonction pure de la graine et de l'identité).
 function roofOf(b,seed){
  const I=lib('DeadwallInteriorArt153','./interior-art153.js'),family=I?.LOCAL_ROOFS[b.kind||b.type];
  return ROOFS[family]?.[I.variantFor(b,{seed,floor:0},'roof:'+family,ROOFS[family].length)]||['gable',SLATE,{}];
 }
 function roof(p,w,h,z,[form,color,extra]){
  const over=C.CityGeometry202.presentation.roofOverhangMetres,W=w+over*2,H=h+over*2,tint=ink(color),span=Math.min(H,9),rise={hip:.24,gable:.25,mansard:.22,low:.09,saw:.12,flat:0}[form]*span,edge=shade(tint,.7);
  p.box(0,0,z,W,H,.16,edge,{top:tint});const base=z+.16;
  // Hauteur du toit au droit d'une ordonnée.
  const at=y=>form==='flat'?base:form==='mansard'?base+rise*Math.min(1,(1-Math.abs(y)*2/H)/.38):base+rise*Math.max(0,1-Math.abs(y)*2/H);
  if(form==='flat')for(const [x,y,a,b]of [[0,-H/2+.12,W,.24],[0,H/2-.12,W,.24],[-W/2+.12,0,.24,H-.48],[W/2-.12,0,.24,H-.48]])p.box(x,y,base,a,b,.35,shade(ink('#8b8577'),.95));
  else if(form==='saw')for(let i=0;i<4;i++)p.box(-W/2+(i+.5)*W/4,0,base,W/4,H,rise*1.6,tint,{tw:0,tx:W*.06});
  else p.box(0,0,base,W,H,rise,tint,form==='hip'?{tw:Math.max(0,W-H),th:0}:form==='mansard'?{tw:W-rise*1.8,th:H*.62,top:shade(tint,1.1)}:{th:0});
  if(p.lod>1)return;
  if(form==='gable'||form==='low')p.box(0,0,base+rise-.06,W,.16,.14,shade(tint,.8));
  for(let i=0;i<(extra.c||0);i++){const x=extra.c>1?(i?1:-1)*w*.28:w*.24,y=-h*.08;p.box(x,y,at(y)-.5,.65,.6,1.5,ink(CHIMNEY));p.box(x,y,at(y)+1,.8,.75,.12,ink('#4a4038'));}
  // Lucarnes : à l'échelle du toit, celui d'une petite maison d'ancienne campagne compris.
  for(let i=0;i<(extra.d||0);i++){const k=Math.min(1,H/8),x=(i-(extra.d-1)/2)*w*.27,y=H*.33,floor=at(H*.44)-.2,d=1.05*k;p.box(x,y,floor,1.15*k,H*.24,d,shade(tint,1.05));p.box(x,y,floor+d,1.4*k,H*.27,.5*k,tint,{tw:0});p.box(x,y+H*.12+.02,floor+.32*k,.7*k,.05,.6*k,ink('#b9bdb4'));p.box(x,y+H*.12+.05,floor+.4*k,.54*k,.04,.44*k,ink(GLASS));}
  if(extra.s)p.box(form==='hip'?0:w*.05,0,at(0)-.25,w*.28,h*.22,.75,ink('#6f858c'),{tw:w*.16,th:h*.08});
  if(extra.t){const x=w*.3,y=-h*.22;for(const a of [-.4,.4])for(const b of [-.4,.4])p.box(x+a,y+b,base,.1,.1,1,ink('#6b6a63'));p.drum(x,y,base+1,.7,.7,1.3,ink('#98958b'));p.drum(x,y,base+2.3,.7,0,.35,ink('#7f7c73'));p.box(-w*.1,0,base,w*.22,h*.3,.55,ink('#77736a'));}
  if(extra.x){p.box(0,0,base+.02,.7,2.6,.05,ink('#4c4a48'));p.box(0,0,base+.03,2.6,.7,.05,ink('#4c4a48'));}
  for(let i=0;i<(extra.v||0);i++){const x=w*(i?.3:-.24),y=h*(i?-.2:.16);p.box(x,y,at(y)-.1,i?.7:form==='flat'?2.1:.6,i?.7:form==='flat'?1.4:.6,form==='flat'?.8:.65,ink('#918e86'));}
 }
 function house(p,b,seed,residential){
  const w=b.w/TILE,h=b.h/TILE,g=C.CityGeometry202.presentation,floors=(b.kind||b.type)==='twoStorey'?2:1,H=floors*g.storeyHeightMetres,wall=mix(ink(WALLS[b.kind||b.type]||'#7d7867'),ink('#1f211c'),.1);
  // Une maison sur trois change d'appareil : brique, enduit ou bardage, choix pur de son identité.
  if(Matter)wall.m=residential?[Matter.M.plaster,Matter.M.brick,(b.kind||b.type)==='twoStorey'?Matter.M.brick:Matter.M.wood][Math.floor(roll(b.id??(b.x*7+b.y),41)*3)]:wall.m||Matter.M.plaster;
  p.box(0,0,0,w,h,H,wall,{top:null});roof(p,w,h,H,roofOf(b,seed));
  if(p.lod>1){p.box(0,h/2+.02,H-1.9,w*.8,.04,.8,ink(GLASS));return;}
  // Façade d'entrée au sud, comme sur le plan ; fenêtres sur les quatre côtés.
  const margin=g.doorWidthMetres,door=Math.max(-w/2+margin,Math.min(w/2-margin,b.visualRotation||!Number.isFinite(b.rearDoorX)?0:(b.rearDoorX-b.x)/TILE)),near=p.lod===0,glass=ink(GLASS),frame=ink(FRAME);
  p.box(0,0,0,w+.06,h+.06,.35,shade(wall,.62),{top:null});
  p.box(door,h/2+.04,0,g.doorWidthMetres+.2,.08,g.doorHeightMetres+.1,shade(wall,1.25));p.box(door,h/2+.08,.05,g.doorWidthMetres,.06,g.doorHeightMetres-.05,ink(DOOR));
  if(near){p.box(door+.32,h/2+.13,1,.08,.05,.08,ink('#b4a071'));p.box(door,h/2+.45,0,g.doorWidthMetres+.5,.9,.16,ink('#77736a'));}
  const pane=(x,y,z,flat)=>{const n=flat?Math.sign(y):Math.sign(x);if(near)p.box(x,y,z-.08,flat?1.34:.1,flat?.1:1.34,1.16,frame);p.box(x+(flat?0:n*.04),y+(flat?n*.04:0),z,flat?1.18:.1,flat?.1:1.18,1,glass);if(near)p.box(x+(flat?0:n*.07),y+(flat?n*.07:0),z,flat?.07:.08,flat?.08:.07,1,frame);};
  for(let f=0;f<floors;f++){const z=f*g.storeyHeightMetres+1.05;
   for(let x=-w/2+1.35;x<=w/2-1.2;x+=2.4){if(f||Math.abs(x-door)>1.3)pane(x,h/2+.03,z,true);pane(x,-h/2-.03,z,true);}
   for(let y=-h/2+2;y<=h/2-1.6;y+=3)for(const side of [-1,1])pane(side*(w/2+.03),y,z,false);
  }
  // Enseigne des commerces, blanche et sobre, au-dessus de la vitrine.
  if(!residential){p.box(0,h/2+.12,H-.55,w-1.5,.24,.42,ink('#b7b398'));p.box(0,h/2+.25,H-.48,w-1.75,.05,.27,ink(b.type==='clinic'?'#8d544b':'#53625a'));}
 }

 // --- Stations, cours et mobilier -------------------------------------------------------------------------
 const SIGN={miniMarket:'#9d7846',garage:'#81705a',rural:'#6f795d',service:'#92744f'},FURNITURE={counter:[1.05,'#6a5b43'],shelf:[1.8,'#5c6157'],workbench:[.92,'#6e5a41'],vending:[1.9,'#5f6b65'],pump:[1.55,'#8b5444']};
 function station(p,s,furniture){
  const H=C.CityGeometry202.presentation.storeyHeightMetres,m=v=>v/TILE,wall=ink('#7a7463'),cap=shade(ink('#8f8976'),1),u=x=>(x-s.x)/TILE,v=y=>(y-s.y)/TILE;
  p.box(0,0,0,m(s.w),m(s.h),.05,ink('#686a5d'));
  const slab=(o,z,d,tint=wall)=>p.box(u(o.x+o.w/2),v(o.y+o.h/2),z,m(o.w),m(o.h),d,tint);
  for(const o of s.solids){slab(o,0,H);if(p.lod<2)p.box(u(o.x+o.w/2),v(o.y+o.h/2),H,m(o.w)+.12,m(o.h)+.12,.18,cap);}
  // Porte et fenêtre brisée : linteaux posés dans les vides du mur, appui bas sous la fenêtre.
  const thick=s.solids[0]?Math.min(s.solids[0].w,s.solids[0].h):8,flat=!s.windows?.length||s.horizontal!==false,door=s.door,gap=(o,wide,level,sill)=>{const box={x:o.x-(wide?o.width:thick)/2,y:o.y-(wide?thick:o.width)/2,w:wide?o.width:thick,h:wide?thick:o.width};slab(box,level,H-level);if(sill)slab(box,0,sill,shade(wall,.9));};
  if(door)gap(door,flat,2.25,0);for(const o of s.windows||[])gap(o,o.horizontal,2.1,.55);
  if(door){const out=flat?Math.sign(door.y-s.y):Math.sign(door.x-s.x),long=Math.min(m(flat?s.w:s.h)*.7,7),x=u(door.x),y=v(door.y),shift=Math.max(-m(flat?s.w:s.h)/2+long/2,Math.min(m(flat?s.w:s.h)/2-long/2,flat?x:y)),color=ink(SIGN[s.archetype]||'#8a744c');
   if(flat){p.box(shift,y+out*.45,2.35,long,.9,.12,shade(color,.8));p.box(shift,y+out*.2,2.6,long,.25,.75,color);p.box(shift,y+out*.34,2.82,long*.8,.05,.3,ink('#cfc5a4'));}
   else{p.box(x+out*.45,shift,2.35,.9,long,.12,shade(color,.8));p.box(x+out*.2,shift,2.6,.25,long,.75,color);p.box(x+out*.34,shift,2.82,.05,long*.8,.3,ink('#cfc5a4'));}}
  if(p.lod<2)for(const f of furniture){const [d,color]=FURNITURE[f.kind]||[1,'#5b6158'],x=u(f.x),y=v(f.y),w=m(f.w),h=m(f.h);p.box(x,y,0,w,h,d,ink(color));
   if(f.kind==='pump'){p.box(x,y,d,w+.1,h+.1,.1,ink('#b99b56'));if(p.lod===0)p.box(x,y,d*.55,w+.04,h*.6,.35,ink('#c9c6b2'));}
   else if(f.kind==='counter')p.box(x,y,d,w+.08,h+.08,.06,ink('#a89255'));
   else if(f.kind==='shelf'&&p.lod===0)for(const z of [.45,.95,1.45])p.box(x,y,z,w+.05,h+.05,.06,ink('#8d866c'));}
 }
 function fence(p,o){
  const w=o.w/TILE,h=o.h/TILE,flat=w>=h,long=flat?w:h,wood=ink('#5f4a35'),H=1.8;
  p.box(0,0,.08,w*(flat?1:.45),h*(flat?.45:1),H-.08,wood,{top:ink('#6d5740')});if(p.lod>1)return;
  const n=Math.max(1,Math.round(long/2));for(let i=0;i<=n;i++){const a=-long/2+long*i/n;p.box(flat?a:0,flat?0:a,0,flat?.16:Math.max(w,.2),flat?Math.max(h,.2):.16,H+.15,ink('#4d3c2c'));}
  if(p.lod===0)for(const z of [.45,1.35])p.box(0,0,z,flat?long:w*.9,flat?h*.9:long,.12,ink('#75604a'));
 }
 function gate(p,y){
  const vertical=y.gate.vertical,half=y.gate.width/TILE/2,wood=ink('#8a7851'),q=(a,b,z,l,t,d,c)=>vertical?p.box(b,a,z,t,l,d,c):p.box(a,b,z,l,t,d,c);
  q(0,0,0,half*2,.18,.04,wood);if(p.lod>1)return;
  // Passage ouvert : deux poteaux, et les vantaux rabattus contre la clôture, du côté de la cour.
  const inside=Math.sign(vertical?y.x-y.gate.x:y.y-y.gate.y)||-1;
  for(const side of [-1,1]){q(side*(half+.12),0,0,.26,.26,2.25,ink('#4d3c2c'));for(const z of [.25,.8,1.35])q(side*(half+.2+half*.5),inside*.24,z,half*.95,.06,.3,wood);q(side*(half+.2+half*.5),inside*.28,.2,.1,.06,1.5,shade(wood,.75));}
 }
 function yardProp(p,o){
  const s=o.size/TILE;
  if(o.kind==='shed'){const w=s*.9,h=s*.7,H=Math.min(2.2,Math.max(1.5,s));p.box(0,0,0,w,h,H,ink('#6a5747'),{top:null});p.box(0,0,H,w+.25,h+.25,.6,ink('#746b55'),{th:0});if(p.lod<2)p.box(0,h/2+.03,0,.75,.06,Math.min(1.8,H-.15),ink('#33372e'));}
  else if(o.kind==='barrel')p.drum(0,0,0,s*.36,s*.36,.9,ink('#6a5444'));
  else if(o.kind==='mailbox'){p.box(0,0,0,.09,.09,1,ink('#595f59'));p.box(0,0,1,.3,.45,.3,ink('#6f6956'));}
  else for(const [y,z,k]of [[-.24,0,1],[0,0,.9],[.24,0,1.05],[-.12,.22,.95],[.12,.22,.9],[0,.44,1]])p.box(0,y,z,.85,.22,.22,shade(ink('#7a5b3f'),k));
 }
 // Petits objets de voirie, à la taille peinte.
 function roadProp(p,o){
  const k=o.kind;
  if(k==='cone'){p.box(0,0,0,.44,.44,.05,ink('#6b3f2c'));p.drum(0,0,.05,.18,.03,.6,ink('#c46f3e'),6);}
  else if(k==='roadSign'){p.box(0,0,0,.08,.08,2.1,ink('#6f746e'));p.box(0,.05,1.5,.65,.06,.6,ink('#8a8274'));}
  else if(k==='barrier'){p.box(0,0,.35,1.12,.12,.35,ink('#b67d47'));for(const x of [-.45,.45])p.box(x,0,0,.1,.3,.8,ink('#7e765d'));}
  else if(k==='bollard'){p.box(0,0,0,.19,.19,.9,ink('#8b623d'));p.box(0,0,.62,.21,.21,.12,ink('#d0c294'));}
  else if(k==='tirePile'){for(const [x,y,z]of [[-.16,0,0],[-.16,0,.2],[.2,.08,0]])p.drum(x,y,z,.33,.33,.19,ink('#33322f'));}
  else if(k==='pallet'){p.box(0,0,0,.81,.56,.05,ink('#68523a'));for(const y of [-.22,0,.22])p.box(0,y,.05,.81,.14,.09,ink('#8c7359'));}
  else if(k==='shoppingCart'){p.box(0,0,.45,.75,.5,.5,ink('#737b76'));p.box(0,0,0,.6,.4,.45,ink('#4d5450'));}
  else if(k==='tarp')p.box(0,0,0,.8,.5,.3,ink('#6f6147'),{tw:.4,th:.2});
  else if(k==='debris'){p.box(-.2,0,0,.4,.34,.24,ink('#8e8274'));p.box(.2,.1,0,.3,.25,.16,ink('#7f7265'));}
  else p.box(0,0,0,k==='crate'?.62:.58,k==='crate'?.56:.38,k==='crate'?.55:.34,ink(k==='toolbox'?'#71463b':k==='crate'?'#74603f':'#6a5a49'));
 }
 function decorProp(p,o){
  if(o.kind==='bench'){p.box(0,0,.4,1.31,.42,.08,ink('#6d5940'));p.box(0,-.2,.48,1.31,.06,.42,ink('#6d5940'));for(const x of [-.5,.5])p.box(x,0,0,.09,.38,.4,ink('#43473d'));}
  else if(o.kind==='stump')p.drum(0,0,0,.28,.24,.35,ink('#6b5036'),6,{top:ink('#a9835f')});
  else {p.box(0,0,0,.2,.2,.8,ink('#797969'));p.box(0,0,.6,.22,.22,.2,ink('#bc9a60'));}
 }

 // --- Véhicules ---------------------------------------------------------------------------------------------
 // L'avant regarde +x. `l` longueur, `w` largeur, en mètres : celles de l'emprise.
 function vehicle(p,kind,l,w,tint,{looted=false,dead=false,cab:cabTint=null}={}){
  const paint=dead?shade(tint,.55):tint,glass=ink('#26302f'),tyre=ink('#1c1f1d'),rim=ink('#5a5a55'),dark=shade(paint,.62),heavy=['truck','utilityTruck','tanker','bus'].includes(kind),r=Math.min(heavy?.5:.33,l*.085);
  if(['skate','bike','motorcycle'].includes(kind)){
   if(kind==='skate'){p.box(0,0,.12,l,w*.7,.06,paint);return;}
   for(const x of [-.36,.36])p.wheel(l*x,0,.31,.09,0,tyre,rim);p.box(0,0,.5,l*.55,kind==='bike'?.06:w*.4,kind==='bike'?.1:.35,paint);p.box(-l*.12,0,.85,l*.2,.2,.08,ink('#2a2723'));p.box(l*.28,0,.95,.07,w*.85,.07,ink('#77756c'));return;
  }
  if(p.lod<2)for(const x of [-.33,.32])for(const y of [-1,1])p.wheel(l*x,y*(w/2-.13),r*.92,.27,y,tyre,rim);
  const base=r*.9;
  if(kind==='bus'){
   p.box(0,0,base,l,w*.96,2.9-base,paint);p.box(0,0,1.45,l*.97,w*.975,.85,glass);if(p.lod<2)for(let i=1;i<8;i++)p.box(-l/2+l*i/8,0,1.45,.12,w*.985,.85,paint);
   p.box(l/2,0,1.2,.06,w*.8,1.2,glass);p.box(-l*.1,0,2.9,l*.18,w*.5,.2,shade(paint,.8));
  }else if(kind==='truck'||kind==='utilityTruck'||kind==='tanker'){
   const cab=l*.26;p.box(l/2-cab/2,0,base,cab,w*.94,2.45-base,cabTint?dead?shade(cabTint,.55):cabTint:paint);p.box(l/2-cab/2+.05,0,1.5,cab*.96,w*.96,.6,glass);p.box(-cab/2,0,base,l-cab,w*.8,.35,dark);
   if(kind==='tanker'){p.tube(-l/2+.1,l/2-cab-.15,1.75,Math.min(w*.42,1),ink('#a3a08c'));if(p.lod<2)p.box(-cab/2,0,2.65,.5,.5,.18,ink('#576854'));}
   else{const z=base+.35,bed=l-cab-.15,c=-l/2+bed/2;p.box(c,0,z,bed,w,.1,ink('#6f5f49'));for(const y of [-1,1])p.box(c,y*(w/2-.04),z,bed,.08,.65,dark);p.box(-l/2+.04,0,z,.08,w,.65,dark);p.box(l/2-cab-.2,0,z,.08,w,.95,dark);}
  }else if(kind==='van'||kind==='ambulance'){
   const H=kind==='ambulance'?2.45:2.1,nose=l*.2;p.box(-nose/2,0,base,l-nose,w*.95,H-base,paint);p.box(l/2-nose/2,0,base,nose,w*.92,1.15-base,paint);p.box(l/2-nose-.01,0,1.15,.1,w*.86,H-1.3,glass);p.box(l*.18,0,1.25,l*.13,w*.965,.55,glass);
   if(kind==='ambulance'){p.box(-l*.12,0,1.15,l*.6,w*.96,.18,ink('#9e4138'));p.box(-l*.12,0,H,.28,1.1,.04,ink('#9e4138'));p.box(-l*.12,0,H,1.1,.28,.05,ink('#9e4138'));p.box(l*.22,-.3,H,.3,.4,.16,ink('#8f3938'));p.box(l*.22,.3,H,.3,.4,.16,ink('#3b6476'));}
   else p.box(-l/2-.01,0,1.2,.04,w*.7,.55,glass);
  }else{
   const open=kind==='pickup',long=kind==='break',cabin=l*(open?.3:long?.62:.5),x=open?l*.06:long?-l*.12:-l*.04;p.box(0,0,base,l,w*.94,.88-base,paint);p.box(x,0,.88,cabin,w*.86,.52,glass,{tw:cabin*.76,th:w*.74});p.box(x,0,1.4,cabin*.78,w*.76,.05,paint);
   if(open){const bed=l*.38;p.box(-l/2+bed/2+.05,0,.88,bed,w*.8,.02,ink('#33382f'));for(const y of [-1,1])p.box(-l/2+bed/2,y*w*.43,.88,bed,.1,.22,dark);}
   if(kind==='buggy')for(const y of [-1,1])p.box(x,y*w*.38,1.42,cabin,.08,.12,ink('#3a3f36'));
  }
  if(p.lod===0){for(const y of [-1,1])p.box(l/2+.01,y*w*.33,.62,.05,.24,.14,ink('#c1b38b'));p.box(l/2+.02,0,.4,.1,w*.9,.14,ink('#4b4d47'));}
  if(looted)p.box(-l*.1,w/2+.3,base,.06,.75,.8,dark);
 }

 // --- Nœuds du monde : gisements, arbres et décor récoltable --------------------------------------------------
 const KINDS=new Set(['sedan','pickup','van','truck','ambulance','bus','utilityTruck','tanker']);
 const kindOf=n=>{const v=Math.abs(n.variant||0)%4;return n.sceneryKind||(n.type==='scrap'?['scrap','sedan','van','truck'][v]:n.type==='fuel'&&v%2?'pickup':n.type==='wood'&&v===2?'logs':n.type);};
 function bodyOf(n,kind){
  if(n.body202)return[n.body202.w/TILE,n.body202.h/TILE];
  if(KINDS.has(kind)){const b=lib('DeadwallFieldcraft','./fieldcraft.js')?.rect(n);if(b)return[(b.r-b.l)/TILE,(b.b-b.t)/TILE];}
  const metres=C.CityGeometry202.sceneryMetres[kind],size=(n.renderSize||n.radius*(n.type==='wood'&&kind!=='logs'?3.5:2.65))/TILE;
  return metres?[size*Math.min(1,metres[0]/metres[1]),size*Math.min(1,metres[1]/metres[0])]:[size,size];
 }
 // Espèce peinte : même choix pur que `art.js` (graine, place dans la région, identifiant). Sans région : chêne ou pin.
 function speciesOf(g,n){
  if(n.species219)return n.species219;
  const fallback=n.type==='stone'?'limestone':Math.abs(n.variant||0)%4===1?'pine':'oak';
  try{
   const pose=g.frontier?.position?.(),P=root.DeadwallAtlasProjection;if(!(pose?.generation>=7)||!P)return fallback;
   const B=pose.ecologyVersion===1?g.frontier.world().biomes:root.DeadwallBiomes135,q=P.toRegion(n.x,n.y,g);
   return (n.type==='stone'?B.pickRock:B.pickTree).call(B,g.world.seed,q.x,q.y,'local:'+n.id,{generation:pose.generation}).species;
  }catch{return fallback;}
 }
 function tree(p,n,species,size){
  const h=k=>roll(n.id,k),leaf=k=>shade(mix(ink(TREES[species]||TREES.oak),ink('#375030'),.45),.8+h(k)*.28),bark=ink(species==='birch'?'#b9b3a1':'#594530'),r=size*.46,H=4.1*(.88+h(1)*.35)*(n.tall219||1);
  if(species==='pine'||species==='fir'){
   const start=species==='fir'?.7:1.5;p.box(0,0,0,.26,.26,p.lod>1?start+.1:H*.8,bark);
   const cone=(v,z)=>[v[0],v[1],r*.45+(v[2]-z)*.12];if(p.lod>1){p.drum(0,0,start,r,0,H*1.15-start,leaf(2),5,{round:v=>cone(v,start)});return;}
   for(let i=0;i<3;i++){const z=start+(H*1.15-start)*i*.27;p.drum(0,0,z,r*(1-i*.24),i===2?0:r*.22,(H*1.15-start)*(i===2?.46:.4),leaf(2+i),7,{round:v=>cone(v,z)});}return;
  }
  const tall=species==='poplar'?1.35:1,wide=species==='poplar'?.7:1,z0=1.5*tall;p.box(0,0,0,.28,.28,z0+.3,bark);
  // Un houppier : base étroite, ventre large, sommet arrondi.
  const crown=(x,y,z,q,d,tint,sides)=>{const round=v=>[(v[0]-x)/q,(v[1]-y)/q,(v[2]-z-d*.42)/(d*.55)];p.drum(x,y,z,q*.62,q,d*.4,tint,sides,{top:null,round});p.drum(x,y,z+d*.4,q,q*.42,d*.6,tint,sides,{round});};
  if(p.lod>1){crown(0,0,z0,r*wide,(H-z0+.6)*tall,leaf(2),5);return;}
  crown(0,0,z0,r*wide*.92,(H-z0)*tall,leaf(2),7);
  const lobes=p.lod===0?4:2;for(let i=0;i<lobes;i++){const a=i*Math.PI*2/lobes+h(8+i)*1.1,q=r*wide*(.45+h(12+i)*.2);crown(Math.cos(a)*r*wide*.55,Math.sin(a)*r*wide*.55,z0+.15+h(16+i)*(H-z0)*tall*.55,q,q*1.7,leaf(20+i),6);}
 }
 // Morceau de roche ou de gravats, tourné selon l'identité.
 const lump=(p,x,y,s,d,tint,k)=>p.drum(x,y,0,s,s*(.45+k*.3),d,tint,5+Math.floor(k*2.9),{flat:.8});
 function ruin(p,n,kind,w,h,frame,seed){
  const I=lib('DeadwallInteriorArt153','./interior-art153.js'),H=3,t=frame?frame.wall/TILE:.2,id=frame?.identity??n.id,style=frame?.style??0,wall=ink('#7a7f70'),light=ink('#a3a18a'),near=p.lod===0,mason=(x,y,a,b,d)=>{p.box(x,y,0,a,b,d,wall,{top:light});};
  p.box(0,0,0,w,h,.06,ink(kind==='ruinedHouse'?'#74694e':'#777869'));
  const cells=p.lod>1?4:Math.ceil(w/.8),pitch=w/cells;for(let i=0;i<cells;i++){const k=I.hash(seed,id,'wall',i)%5;if(k!==style)mason(-w/2+(i+.5)*pitch,-h/2+t/2,pitch*.96,t,H*(.35+k*.14));}
  const steps=p.lod>1?2:4;for(const side of [-1,1])for(let i=0;i<steps;i++){const k=I.hash(seed,id,'side'+side,i)%5;if(k!==4||i===0)mason(side*(w/2-t/2),-h/2+(i+.5)*h/steps,t,h/steps*.96,H*(i===0?.8:.22+k*.12));}
  const dw=.55;for(const [a,b,k]of [[-w/2,-dw,.42],[dw,w/2,.34]])mason((a+b)/2,h/2-t/2,b-a,t,H*k);
  for(const x of [-dw,dw])p.box(x,h/2-t/2,0,.16,t+.06,2.1,light);p.box(0,h/2-t/2,2.1,dw*2+.16,t+.06,.16,light);
  // Reste de toiture sur l'angle nord-ouest, pan effondré au sud-est.
  const type=kind==='ruinedHouse'?'house':kind==='ruinedShop'?'grocer':'warehouse',family=I.roofFamily(type),pick=ROOFS[family]?.[I.variantFor({id:'ruin-roof:'+id,type},{seed,floor:0},'roof:'+family,I.ROOFS[family].length)],tint=ink(pick?.[1]||'#81604f');
  p.box(-w*.3,-h*.355,H*.82,w*.4,h*.29,.16,tint,{ty:-.1});for(const [x,y]of [[-w*.12,-h*.22],[-w*.47,-h*.22]])p.box(x,y,0,.18,.18,H*.82,ink('#5b4a38'));
  p.box(w*.3,h*.22,.1,w*.33,h*.28,.75,shade(tint,.9),{tx:w*.05,th:h*.1});
  if(p.lod<2)for(let i=0;i<(near?14:6);i++){const k=I.hash(seed,id,'debris',i),x=((k%997)/997-.5)*(w-1),y=((k>>>10)%991/991-.5)*(h-1),s=.2+(k%4)*.09;p.box(x,y,.05,s*1.3,s,s*.7,ink(i%2?'#9d957c':'#7c7461'));}
 }
 function scenery(p,g,n,seed){
  const kind=kindOf(n),A=root.DeadwallArt,frame=n.body202?A?.metricSceneryFrame202?.(n,{seed}):null,[w,h]=bodyOf(n,kind),k=i=>roll(n.id,i),near=p.lod===0,far=p.lod>1;
  if(KINDS.has(kind)){const skin=frame&&A.metricVehicleSkin202?.(frame,g.art),tint=ink(SKINS[skin?.atlas]||SKINS[kind+':props']||(skin?'#7e7267':{bus:SKINS.art139Bus,ambulance:SKINS.art140Van}[kind]||SKINS.art139Truck));
   // Emprise en hauteur : le véhicule est garé dans l'axe nord-sud.
   if(h>w)p.at(p.x,p.y,p.z,-Math.PI/2);vehicle(p,kind,Math.max(w,h),Math.min(w,h),tint,{looted:!!n.depleted,cab:skin?.atlas==='art139Truck'?ink('#4f6489'):null});return;}
  if(kind==='ruinedHouse'||kind==='ruinedShop'||kind==='warehouseShell'){ruin(p,n,kind,w,h,frame,seed);return;}
  const wood=ink('#7d5b43');
  switch(kind){
   case'wood':{tree(p,n,speciesOf(g,n),w);return;}
   case'burntTree':{const bark=ink('#463a37');p.box(0,0,0,.36,.36,3.3,bark,{tw:.12,th:.12});if(!far)for(let i=0;i<5;i++){const a=i*1.3+k(i)*.8,z=1.4+i*.38,l=.55+k(i+9)*.5;p.solid([[-.07,-.07,z],[.07,-.07,z],[.07,.07,z],[-.07,.07,z]],[[0,0],[.05,0],[.05,.05],[0,.05]].map(([x,y])=>[x+Math.cos(a)*l,y+Math.sin(a)*l,z+.75]),bark);}return;}
   case'logs':for(const [y,z,c]of [[-.3,0,1],[0,0,.9],[.3,0,1.08],[-.15,.26,.95],[.15,.26,1.05]])p.box(0,y*w*.8,z,w*.95,.27,.27,shade(wood,c));return;
   case'stone':{const tint=ink(ROCKS[speciesOf(g,n)]||ROCKS.limestone),s=w*.5;lump(p,-s*.1,0,s*.72,s*.85,tint,k(1));if(!far){lump(p,s*.5,s*.3,s*.42,s*.5,shade(tint,.9),k(2));lump(p,-s*.55,s*.35,s*.36,s*.38,shade(tint,1.06),k(3));}return;}
   case'rubble':{const tones=['#8e8274','#9a9077','#7f7265'];for(let i=0;i<(far?4:near?14:8);i++){const s=.2+k(i)*.32;lump(p,(k(i+20)-.5)*(w-.5),(k(i+40)-.5)*(h-.5),s,s*(.7+k(i+60)*.7),ink(tones[i%3]),k(i+80));}return;}
   case'scrap':for(let i=0;i<(far?2:5);i++){const s=w*(.24+k(i)*.2);p.box((k(i+5)-.5)*w*.55,(k(i+10)-.5)*w*.45,0,s,s*.75,.25+k(i+15)*.5,ink(['#694f40','#7a6250','#5a5a55'][i%3]));}return;
   case'fuel':for(const [x,y,d]of far?[[0,0,.9]]:[[-.26,-.1,.9],[.2,-.2,.9],[.05,.26,.75]])p.drum(x*w,y*w,0,.27,.27,d,ink(d>.8?'#7c5a45':'#8a6e4c'));return;
   case'food':if(Math.abs(n.variant||0)%4!==3){for(let i=0;i<(far?1:3);i++)p.box(0,far?0:(i-1)*w*.24,0,w*.95,far?w*.55:w*.18,.42+k(i)*.12,ink(i%2?'#5f6d31':'#57642f'),{tw:w*.85,th:far?w*.4:w*.08});return;}
   // falls through
   case'supplies':case'ammo':case'medicine':{const s=Math.min(.7,w*.45);p.box(-s*.4,0,0,s,s*.8,s*.75,ink('#74624a'));if(!far){p.box(s*.6,s*.2,0,s*.7,s*.6,s*.5,ink('#665641'));if(kind==='medicine')p.box(-s*.4,0,s*.75,s*.5,s*.18,.03,ink('#c9d3ca'));}return;}
   case'guardBooth':{const H=2.7;p.box(0,0,0,w,h,H,ink('#7c8574'),{top:null});p.box(0,0,H,w+.3,h+.3,.18,ink('#9a9d89'));if(!far){p.box(w/2-.7,h/2+.03,0,1,.06,2.1,ink('#2c3d32'));p.box(-w/2+.5,h/2+.03,1.1,.65,.06,.8,ink('#314843'));for(const s of [-1,1])p.box(s*(w/2+.03),0,1.1,.06,h*.6,.8,ink('#314843'));p.box(0,-h/2-.03,1.1,w*.6,.06,.8,ink('#314843'));}return;}
   case'streetLamp':p.box(0,0,0,.36,.36,.35,ink('#737966'));p.box(0,0,.35,.13,.13,4.15,ink('#8e9582'));p.box(.5,0,4.4,1.1,.1,.1,ink('#8e9582'));p.box(.95,0,4.28,.5,.22,.14,ink('#c9c6ac'));return;
   case'powerPylon':{const metal=ink('#8e9582'),H=6,a=w/2-.06,b=h/2-.06,leg=.1;for(const x of [-1,1])for(const y of [-1,1])p.solid([[x*a-leg/2,y*b-leg/2,0],[x*a+leg/2,y*b-leg/2,0],[x*a+leg/2,y*b+leg/2,0],[x*a-leg/2,y*b+leg/2,0]],[[x*.14-leg/2,y*.14-leg/2,H],[x*.14+leg/2,y*.14-leg/2,H],[x*.14+leg/2,y*.14+leg/2,H],[x*.14-leg/2,y*.14+leg/2,H]],metal,null);
    for(const [z,q]of [[1.5,.77],[3,.55],[4.4,.33]])for(const s of [-1,1]){p.box(0,s*b*q,z,a*2*q,.07,.07,metal);p.box(s*a*q,0,z,.07,b*2*q,.07,metal);}p.box(0,0,5.1,w*1.15,.12,.12,metal);p.box(0,0,H,.5,.5,.12,ink('#a4aa94'));return;}
   case'waterTank':{const r=Math.min(w,h)/2,H=2.8;p.drum(0,0,0,r,r,H,ink('#97806c'),far?8:12,{top:null});p.drum(0,0,H,r,r*.12,.45,ink('#a89a88'),far?8:12);if(!far){for(const z of [.5,1.5,2.5])p.drum(0,0,z,r+.03,r+.03,.09,ink('#6d5344'),12);p.box(r+.08,0,0,.06,.5,H,ink('#535f51'));}return;}
   case'container':{const tint=ink(['#737c70','#8b7d66','#6b7c80','#807b6b'][frame?.style??n.id%4]);p.box(0,0,0,w,h,2.59,tint,{top:shade(tint,1.08)});if(!far){const n2=near?12:6;for(let i=0;i<n2;i++)p.box(-w/2+w*(i+.5)/n2,0,.15,w/n2*.4,h+.08,2.3,shade(tint,.85),{top:null});for(const x of [-1,1])for(const y of [-1,1])p.box(x*(w/2-.05),y*(h/2-.05),0,.18,.18,2.63,shade(tint,.65));p.box(w/2+.03,0,.15,.05,.06,2.3,shade(tint,.55));}return;}
   case'tent':{const cloth=ink('#7d7548');p.box(0,0,0,w,h,1.7,cloth,{tw:0});if(!far){p.box(0,h/2+.02,0,.75,.05,1.35,ink('#2a3c2e'),{tw:.08});p.box(0,0,1.67,.08,h+.2,.08,ink('#5a5136'));}return;}
   case'concreteBarricade':p.box(0,0,0,w,h,1,ink('#9d9381'),{tw:w*.98,th:h*.35});return;
   default:p.box(0,0,0,w*.6,h*.6,.7,ink('#66705a'));
  }
 }

 // --- Rassemblement, cache et niveaux de détail --------------------------------------------------------------
 const SMALL=1,planned=g=>{const plan=g.exploration125?.plan;return plan&&!g.world.terrain217&&(root.DeadwallExploration125?.planOn219?.(g)??false)?plan:null;};
 // `{x,y,z,angle,small,make(pen)}` en mètres. Le sol d'une carte plate est à zéro ; sur le relief, chaque nœud suit le sien.
 function items(g,T){
  const out=[],W=g.world,seed=W.seed||0,plan=planned(g),put=(x,y,make,angle=0,small=0,z=0)=>out.push({x:x/TILE,y:y/TILE,z,angle,small,make});
  if(plan){
   const E=root.DeadwallExploration125;
   for(const s of plan.settlements||[])for(const b of s.buildings)put(b.x,b.y,p=>house(p,b,seed,!!b.residential));
   for(const y of plan.backyards||[]){
    put(y.x,y.y,p=>p.box(0,0,0,y.w/TILE,y.h/TILE,.012,mix(ink('#454f38'),ink('#4d563d'),.6)));put(y.house.x,y.house.y,p=>house(p,y.house,seed,true));
    for(const o of y.solids)if(o.kind==='palisade')put(o.x+o.w/2,o.y+o.h/2,p=>fence(p,o));put(y.gate.x,y.gate.y,p=>gate(p,y));
    for(const o of y.props)put(o.x,o.y,p=>yardProp(p,o),0,o.kind==='shed'?0:SMALL);
   }
   for(const s of plan.stations||[]){const furniture=E.stationFurniture(s);put(s.x,s.y,p=>station(p,s,furniture));}
   for(const v of plan.wrecks||[]){const l=(v.body202?.w??v.size*.92)/TILE,w=(v.body202?.h??v.size*.48*.84)/TILE,kind=v.kind==='van'?'van':'sedan',A=root.DeadwallArt,frame=v.body202&&A?.metricSceneryFrame202?.({id:v.id,x:0,y:0,type:'scrap',variant:kind==='van'?2:1,metric202:1,body202:v.body202},{seed}),skin=frame&&A.metricVehicleSkin202?.(frame,g.art);
    put(v.x,v.y,p=>vehicle(p,kind,l,w,ink(SKINS[skin?.atlas]||SKINS[kind+':props']),{looted:v.looted}),v.angle||0);}
   for(const o of plan.roadProps||[])put(o.x,o.y,p=>roadProp(p,o),o.angle||0,SMALL);
   for(const o of plan.decor||[])if(['bench','marker','stump'].includes(o.kind))put(o.x,o.y,p=>decorProp(p,o),o.angle||0,SMALL);
  }
  for(const n of W.nodes)if(shown(n))put(n.x,n.y,n.__exploration125Loot?p=>p.box(0,0,.05,.56,.44,.4,ink(n.type==='fuel'?'#8c743f':n.type==='medicine'?'#6f9189':'#727e50')):p=>scenery(p,g,n,seed),0,n.__exploration125Loot?SMALL:0,T?T.elevation(W,n.x,n.y):0);
  // Garage : une travée par véhicule rentré, dans l'ordre d'arrivée ; l'avant dépasse de la porte, le reste est dans le bâtiment.
  const kept=new Map(),slots=C.Garage219Rules.slots,space=C.Garage219Rules.space;
  for(const o of g.garage219?.bays?.()||[]){
   const b=W.buildings.get(o.garage),model=VEHICLES[o.model];if(!b||b.dead||!model)continue;
   const first=kept.get(b.id)||0,n=space[o.model],pitch=b.w/slots,wide=Math.min(model.w?model.h:1.8,n*pitch-.2),long=Math.min(model.w,b.h-.6);kept.set(b.id,first+n);
   const z=T?T.siteFloor(W,b):0,x=(b.gx+(first+n/2)*pitch)*TILE;
   put(x,b.bottom,p=>{p.box(0,.03,0,n*pitch-.14,.06,2.9,ink('#1f2a25'));p.at(p.x,p.y+.62-long/2,p.z,Math.PI/2);vehicle(p,o.model,long,wide,ink(SERVICE[o.model]),{dead:!(o.vehicle.health>0)});},0,0,z);
  }
  return out;
 }
 // Un véhicule fouillé reste sur la carte, comme en 2,5D ; tout autre gisement épuisé disparaît.
 const shown=n=>!n.depleted&&n.amount>0||Boolean(n.depleted&&n.sceneryKind&&KINDS.has(n.sceneryKind));
 function signature(g){
  let h=g.world.nodes.length;for(const n of g.world.nodes)h=Math.imul(h,31)+(n.id|0)+(!n.depleted&&n.amount>0?7:n.depleted?13:17)+(n.x|0)*3+(n.y|0)*5|0;
  for(const v of g.exploration125?.plan?.wrecks||[])h=Math.imul(h,31)+(v.looted?1:0)|0;
  for(const o of g.garage219?.bays?.()||[]){const b=g.world.buildings.get(o.garage);h=Math.imul(h,31)+o.vehicle.id+(o.vehicle.health>0?1:0)+(b&&!b.dead?3:0)|0;}
  return h;
 }
 const kept=new WeakMap(),stats={builds:0,items:0};let warned=false;
 // Maillage du décor : `{data,length,field}`, même objet tant que rien n'a changé.
 function decor(g,T,eye){
  try{
   const nodes=g?.world?.nodes;if(!nodes)return null;
   const light=g.settings?.quality==='low',Q=light?R.low:R,sign=signature(g),plan=planned(g),old=kept.get(nodes);
   const same=old&&old.sign===sign&&old.plan===plan&&old.terrain===T;
   if(same&&old.light===light&&Math.hypot(eye.x-old.x,eye.y-old.y)<R.step)return old.mesh;
   const list=same?old.list:items(g,T),pen=new Pen();
   for(const o of list)o.d=Math.hypot(o.x-eye.x,o.y-eye.y);list.sort((a,b)=>a.d-b.d);
   for(const o of list){if(o.small&&o.d>Q.small)continue;pen.lod=o.d<Q.near?0:o.d<Q.mid?1:2;pen.at(o.x,o.y,o.z,o.angle);o.make(pen);}
   const mesh=Object.freeze({data:pen.data.slice(0,pen.length),skin:pen.skin.slice(0,pen.length/6*4),length:pen.length,field:pen.field});
   kept.set(nodes,{mesh,list,sign,plan,terrain:T,light,x:eye.x,y:eye.y});
   stats.builds++;stats.items=list.length;return mesh;
  }catch(error){if(!warned){warned=true;root.console?.warn?.('Volumes du plan retirés : '+(error?.message||error));}return null;}
 }
 // Véhicule en service, avec les acteurs : il peut rouler. Son maillage est gardé tant qu'il ne bouge pas.
 let car=null;
 function service(g,T,out){
  try{
   const v=g.expeditions?.car?.();if(!v||v.regionAway||v.dead)return;
   const q=root.DeadwallExpeditionArt?.localVehicle?.(g,v);if(!q)return;
   const dead=!(v.health>0),same=car&&car.x===v.x&&car.y===v.y&&car.angle===q.angle&&car.type===q.type&&car.dead===dead&&car.world===g.world;
   if(!same){const pen=new Pen();pen.at(v.x/TILE,v.y/TILE,T?T.elevation(g.world,v.x,v.y):0,q.angle);vehicle(pen,q.type,q.w/TILE,q.h/TILE,ink(SERVICE[q.type]||SERVICE.break),{dead});car={x:v.x,y:v.y,angle:q.angle,type:q.type,dead,world:g.world,data:pen.data.slice(0,pen.length),skin:pen.skin.slice(0,pen.length/6*4)};}
   out.reserve(car.data.length);out.data.set(car.data,out.length);out.length+=car.data.length;return car;
  }catch(error){if(!warned){warned=true;root.console?.warn?.('Véhicule en service non peint : '+(error?.message||error));}}
 }
 return Object.freeze({decor,service,items,Pen,vehicle,diagnostics:()=>({...stats}),ROOFS});
});
