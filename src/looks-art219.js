/* K49 — peinture des armes alternatives et des apparences, par calcul sur les planches déjà livrées.
   Aucune image nouvelle : une arme alternative est composée de morceaux des planches d'équipement et de formes
   texturées par ces mêmes planches ; une apparence relit les pixels du morceau dessiné, les range par matière
   (bois, métal, toile, tôle…) et repeint chaque matière en gardant sa lumière. Tout est gardé dans un cache borné.
   Présentation seule : ni état, ni tirage, ni horloge. */
(function(root,factory){'use strict';const api=factory(root);root.DeadwallLooksArt219=api;if(typeof module==='object'&&module.exports)module.exports=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const TAU=Math.PI*2,TOOLS='art159EquipmentToolsA',HELD='art159EquipmentHeldA',FIRE='art159EquipmentFirearmsA';
// Réglages techniques du cache (octets de pixels décodés, morceaux gardés).
const LIMITS=Object.freeze({bytes:14*1024*1024,entries:420});
const makeCanvas=(w,h)=>{const c=api.canvas?.(w,h)||root.document?.createElement?.('canvas');if(!c)return null;c.width=w;c.height=h;return c;};

// ——— Cache borné commun ———
const store=new Map(),stats={hits:0,misses:0,evictions:0,failed:0,ms:0,worst:0};let bytes=0;const refs=new WeakMap();let refSerial=0;
const refOf=image=>{let n=refs.get(image);if(!n)refs.set(image,n=++refSerial);return n;};
function keep(key,make){
 const old=store.get(key);if(old!==undefined){store.delete(key);store.set(key,old);stats.hits++;return old;}
 stats.misses++;const t=root.performance?.now?.()??0;let canvas=null;
 try{canvas=make();}catch{stats.failed++;canvas=null;}
 const spent=(root.performance?.now?.()??0)-t;stats.ms+=spent;stats.worst=Math.max(stats.worst,spent);
 const size=canvas?canvas.width*canvas.height*4:0;store.set(key,canvas);bytes+=size;
 while(store.size>1&&(store.size>LIMITS.entries||bytes>LIMITS.bytes)){const [k,v]=store.entries().next().value;store.delete(k);bytes-=v?v.width*v.height*4:0;stats.evictions++;}
 return canvas;
}
const clear=()=>{store.clear();bytes=0;};

// ——— Armes alternatives composées ———
// Taille de travail (pixels), prise en main (part de la longueur et de la hauteur), longueur portée (unités du dessin).
const BUILT=Object.freeze(Object.fromEntries(Object.entries({
 bow:{w:190,h:300,anchor:[.52,.5],length:25,firearm:true},crossbow:{w:300,h:190,anchor:[.3,.5],length:38,firearm:true},slingshot:{w:150,h:110,anchor:[.24,.5],length:17,firearm:true},
 flareGun:{w:200,h:92,anchor:[.2,.45],length:19,firearm:true},rimfire:{w:300,h:64,anchor:[.36,.45],length:38,firearm:true},shopSmg:{w:270,h:120,anchor:[.36,.42],length:31,firearm:true},
 sawnOff:{w:230,h:70,anchor:[.22,.5],length:27,firearm:true},nailGun:{w:220,h:130,anchor:[.26,.44],length:26,firearm:true},rampartRifle:{w:360,h:86,anchor:[.33,.46],length:58,firearm:true},
 rampartPike:{w:420,h:70,anchor:[.24,.5],length:80,firearm:false},doorShield:{w:70,h:210,anchor:[.1,.66],length:15,firearm:false,icon:[250,200]},fireAxe:{w:300,h:130,anchor:[.18,.5],length:40,firearm:false}
}).map(([k,v])=>[k,Object.freeze({...v,anchor:Object.freeze(v.anchor)})])));
function sprite(id,held){
 const b=BUILT[id];if(!b)return null;const [w,h]=!held&&b.icon||[b.w,b.h];
 return Object.freeze({id,variant:0,atlas:b.firearm&&held?HELD:TOOLS,rect:Object.freeze([0,0,w,h]),anchor:held?b.anchor:null,length:b.length,firearm:b.firearm,built:true,held:Boolean(held)});
}
// Matières lues sur les planches : bois, acier, gaine de toile, cuir noir, peinture rouge écaillée.
const STUFF=Object.freeze({wood:[TOOLS,[28,168,214,56],'#8a6a3c'],shaft:[TOOLS,[1135,1000,1,1],'#8a6a3c'],steel:[TOOLS,[300,184,180,26],'#6d7173'],plate:[TOOLS,[490,472,40,96],'#5d5f5e'],red:[TOOLS,[1330,500,90,30],'#9b3a2c'],green:[TOOLS,[425,800,70,56],'#46503f']});
function recipe(art,id,held){
 const [w,h]=!held&&BUILT[id].icon||[BUILT[id].w,BUILT[id].h],canvas=makeCanvas(w,h),c=canvas?.getContext('2d');if(!c)return null;
 c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.lineJoin='round';c.lineCap='round';
 const P=(points,close=true)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(close)c.closePath();};
 const box=(x,y,w,h,r=2)=>{c.beginPath();c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();};
 // Remplit la forme courante d'une matière, l'ombre vers le bas, puis cerne comme les planches.
 const fill=(stuff,[x,y,w,h],{tint=null,shade=.5,line=2.4,turn=false,alpha=.55}={})=>{
  const [atlas,rect,flat]=STUFF[stuff],image=art?.images?.[atlas];c.save();c.clip();c.fillStyle=flat;c.fillRect(x,y,w,h);
  if(image&&rect[2]>1){if(turn){c.translate(x+w/2,y+h/2);c.rotate(Math.PI/2);c.drawImage(image,...rect,-h/2,-w/2,h,w);c.rotate(-Math.PI/2);c.translate(-x-w/2,-y-h/2);}else c.drawImage(image,...rect,x,y,w,h);}
  if(tint){c.globalAlpha=alpha;c.globalCompositeOperation='multiply';c.fillStyle=tint;c.fillRect(x,y,w,h);c.globalCompositeOperation='source-over';c.globalAlpha=1;}
  const g=turn?c.createLinearGradient(x,y,x+w,y):c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'rgba(255,244,214,.3)');g.addColorStop(.38,'rgba(255,244,214,.02)');g.addColorStop(1,'rgba(8,8,6,'+shade+')');c.fillStyle=g;c.fillRect(x,y,w,h);c.restore();
  if(line){c.strokeStyle='#15130f';c.lineWidth=line;c.stroke();}
 };
 const slab=(stuff,x,y,w,h,r=3,o={})=>{box(x,y,w,h,r);fill(stuff,[x,y,w,h],o);};
 const wraps=(x,y,w,h,n,color='#5b4c38')=>{for(let i=0;i<n;i++){const px=x+i*w/n;P([[px,y],[px+w/n*.95,y],[px+w/n*1.15,y+h],[px+w/n*.2,y+h]]);c.fillStyle=i%2?color:'#473b2c';c.fill();c.strokeStyle='#15130f';c.lineWidth=1.1;c.stroke();c.strokeStyle='rgba(235,220,180,.2)';c.beginPath();c.moveTo(px+2,y+2);c.lineTo(px+w/n*.8,y+2);c.stroke();}};
 const bolt=(x,y,r=2.4)=>{c.fillStyle='#17150f';c.beginPath();c.arc(x,y,r+1,0,TAU);c.fill();c.fillStyle='#8d8c84';c.beginPath();c.arc(x-.4,y-.4,r,0,TAU);c.fill();};
 const cord=(points,color='#cfc6a8',width=1.6)=>{P(points,false);c.strokeStyle='#15130f';c.lineWidth=width+1.6;c.stroke();c.strokeStyle=color;c.lineWidth=width;c.stroke();};
 // Morceau de planche recopié tel quel, dans la vue demandée.
 const part=(atlas,rect,x,y,w,h)=>{const image=art?.images?.[atlas];if(image)c.drawImage(image,...rect,x,y,w,h);return Boolean(image);};
 const arrow=(x0,x1,y)=>{cord([[x0,y],[x1,y]],'#a88a58',2.4);P([[x1,y-4],[x1+15,y],[x1,y+4]]);c.fillStyle='#a9aaa4';c.fill();c.strokeStyle='#15130f';c.lineWidth=1.3;c.stroke();for(const s of [-1,1]){P([[x0,y],[x0+4,y+s*6],[x0+20,y+s*6],[x0+25,y]]);c.fillStyle='#c9bf9f';c.fill();c.lineWidth=1;c.stroke();}};
 const limb=(points,widths,stuff)=>{// bande à largeur variable le long d'une ligne brisée
  const a=[],b=[];points.forEach(([x,y],i)=>{const p=points[Math.max(0,i-1)],q=points[Math.min(points.length-1,i+1)],l=Math.hypot(q[0]-p[0],q[1]-p[1])||1,n=[-(q[1]-p[1])/l,(q[0]-p[0])/l];a.push([x+n[0]*widths[i],y+n[1]*widths[i]]);b.unshift([x-n[0]*widths[i],y-n[1]*widths[i]]);});
  P([...a,...b]);const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),x=Math.min(...xs)-8,y=Math.min(...ys)-8;fill(stuff,[x,y,Math.max(...xs)+8-x,Math.max(...ys)+8-y],{turn:true,shade:.35});};
 if(id==='bow'){
  const curve=[];for(let i=0;i<=24;i++){const t=i/24*2-1;curve.push([118-Math.pow(Math.abs(t),2.1)*74+Math.pow(Math.abs(t),9)*14,150+t*138]);}
  cord([[curve[0][0],curve[0][1]],[34,150],[curve[24][0],curve[24][1]]]);
  limb(curve,curve.map((_,i)=>3.2+5.4*(1-Math.abs(i/12-1))),'wood');
  c.save();c.translate(118,150);c.rotate(Math.PI/2);wraps(-24,-10,48,20,6);c.restore();
  arrow(34,160,150);
 }else if(id==='crossbow'){
  const steel=[];for(let i=0;i<=20;i++){const t=i/20*2-1;steel.push([246-Math.pow(Math.abs(t),1.8)*42,95+t*86]);}
  cord([[steel[0][0],steel[0][1]],[166,95],[steel[20][0],steel[20][1]]]);
  P([[4,82],[60,80],[84,87],[250,87],[254,95],[250,103],[84,103],[60,112],[4,110]]);fill('wood',[4,78,252,36]);
  slab('steel',88,90,156,10,2,{line:1.4});slab('plate',150,84,24,22,3);bolt(162,95,3);
  limb(steel,steel.map((_,i)=>3+4.6*(1-Math.abs(i/10-1))),'steel');wraps(228,82,20,26,4,'#6d5f45');arrow(166,262,95);
  slab('steel',262,84,16,22,4,{line:2});slab('steel',120,106,26,7,3,{line:1.6});wraps(8,81,22,29,4,'#4d3d2a');
 }else if(id==='slingshot'){
  P([[4,48],[58,46],[84,40],[118,14],[130,20],[126,32],[92,55],[126,78],[130,90],[118,96],[84,70],[58,64],[4,62]]);fill('wood',[4,12,128,86]);
  wraps(8,46,42,18,6);wraps(110,14,14,16,2,'#7b6b4a');wraps(110,80,14,16,2,'#7b6b4a');
  for(const y of [21,89])cord([[122,y],[70,55]],'#6b5136',3.4);slab('green',56,46,22,18,5,{tint:'#5a4632',alpha:.9,line:1.8});c.fillStyle='#8f8f86';c.beginPath();c.arc(66,55,6,0,TAU);c.fill();c.strokeStyle='#15130f';c.lineWidth=1.4;c.stroke();
 }else if(id==='flareGun'){
  if(!held){P([[24,34],[66,36],[52,88],[14,86]]);fill('wood',[12,34,56,56],{tint:'#3a3a38',alpha:.85});c.strokeStyle='#15130f';c.lineWidth=4;c.beginPath();c.arc(78,52,13,0,TAU);c.stroke();}
  slab('plate',22,18,70,30,6);slab('red',86,12,96,40,5,{shade:.55});slab('steel',176,9,14,46,4);for(const x of [98,164])slab('steel',x,11,7,42,2,{line:1.3});bolt(40,30);bolt(74,38);
  P([[20,20],[8,8],[18,4],[34,18]]);fill('steel',[6,4,30,18],{line:1.8});if(held)wraps(24,22,30,22,4,'#3d3a34');
 }else if(id==='rimfire'){
  if(!part(HELD,[930,836,300,54],0,8,300,48))slab('wood',0,16,300,20);
  slab('steel',168,24,128,8,3,{line:1.6});slab('steel',118,18,54,17,4,{line:1.8});slab('plate',128,34,20,18,2,{line:1.6});wraps(180,22,44,17,7,'#6f6a4c');bolt(286,20,2);
 }else if(id==='shopSmg'){
  cord([[92,40],[14,34],[10,68],[88,56]],'#7b7d7a',5);slab('steel',84,32,140,28,9);slab('steel',212,38,54,16,4);
  for(let i=0;i<6;i++){c.fillStyle='#14130f';c.beginPath();c.arc(158+i*10,46,3.2,0,TAU);c.fill();}
  slab('plate',118,held?58:58,19,held?34:52,2);slab('plate',94,29,36,34,4,{tint:'#9a7b54',alpha:.5});bolt(102,38);bolt(122,54);slab('steel',136,24,10,10,2,{line:1.5});
  if(!held){P([[74,58],[96,58],[88,104],[66,102]]);fill('wood',[64,56,34,50]);}else wraps(72,38,20,18,3);wraps(170,33,30,26,4,'#4b473b');
 }else if(id==='sawnOff'){
  const image=art?.images?.[HELD];if(image){c.drawImage(image,1290,608,232,58,34,4,190,62);}else slab('steel',60,16,160,34);
  P([[6,20],[40,14],[66,16],[66,52],[42,54],[10,48],[2,34]]);fill('wood',[2,12,66,44]);wraps(14,17,34,32,5,'#3f3a32');
  slab('steel',210,11,13,24,3,{line:1.6});slab('steel',210,34,13,24,3,{line:1.6});c.fillStyle='#0e0d0b';for(const y of [23,46]){c.beginPath();c.ellipse(221,y,4,8,0,0,TAU);c.fill();}wraps(130,10,26,48,4,'#6b6046');
 }else if(id==='nailGun'){
  cord(held?[[36,40],[8,52],[36,64]]:[[34,58],[6,84],[30,112],[70,104]],'#3a3c3a',7);
  P([[36,30],[128,24],[150,34],[150,72],[122,82],[36,76]]);fill('plate',[34,22,118,62],{tint:'#d6a23a',alpha:.92,shade:.45});slab('plate',58,36,56,30,5,{tint:'#4a4a46',alpha:.6});
  slab('steel',146,36,42,30,4);slab('steel',184,42,30,17,3);c.save();c.translate(156,64);c.rotate(.5);slab('steel',-7,0,17,58,3);for(let i=0;i<7;i++){c.fillStyle='#b8b3a2';c.fillRect(-4,8+i*7,11,2);}c.restore();
  bolt(48,38);bolt(48,68);bolt(134,40);bolt(134,68);if(!held){P([[60,76],[92,78],[84,126],[54,124]]);fill('wood',[52,74,42,54],{tint:'#3b3b38',alpha:.9});}
 }else if(id==='rampartRifle'){
  if(!part(HELD,[611,374,309,61],0,8,270,62))slab('wood',0,18,270,30);
  slab('steel',170,20,176,20,4);slab('steel',330,14,24,32,4);c.fillStyle='#100f0c';for(let i=0;i<3;i++)c.fillRect(334+i*6,18,3,24);slab('plate',148,14,36,32,3);bolt(156,22);bolt(176,38);
  for(const s of [-1,1])cord([[250,30],[272,30+s*(held?30:34)]],'#7c7e7b',5);wraps(202,18,26,24,4,'#5d5138');wraps(6,24,40,34,5,'#4b4130');
 }else if(id==='rampartPike'){
  slab('wood',4,29,336,13,5);wraps(70,27,54,17,8);wraps(206,27,30,17,5,'#6b6046');wraps(318,25,26,21,4,'#4b4130');
  P([[338,28],[372,28],[416,35.5],[372,43],[338,43]]);fill('steel',[338,24,80,24]);P([[352,42],[366,42],[362,62],[340,66],[336,58],[350,54]]);fill('steel',[334,40,34,28],{shade:.3});P([[350,29],[364,29],[366,10],[354,8]]);fill('steel',[348,6,20,24],{shade:.3});bolt(346,35.5);
 }else if(id==='doorShield'){
  if(held){P([[22,6],[40,2],[54,30],[56,180],[42,208],[24,204],[30,180],[28,30]]);fill('green',[20,2,38,206],{tint:'#8fa0a0',alpha:.5,turn:true});slab('steel',4,84,24,10,3);slab('steel',4,116,24,10,3);slab('wood',2,82,10,46,4,{turn:true});c.fillStyle='#8a4a2c';for(const [x,y]of [[44,40],[48,150],[40,188]]){c.globalAlpha=.7;c.beginPath();c.ellipse(x,y,5,11,0,0,TAU);c.fill();}c.globalAlpha=1;for(const y of [18,60,140,196])bolt(44,y);}
  else{P([[22,72],[66,14],[206,10],[236,40],[238,176],[216,192],[34,190],[16,170]]);fill('green',[14,8,226,186],{tint:'#93a6a8',alpha:.55});P([[56,68],[82,28],[196,24],[212,46],[212,72]]);c.fillStyle='#1b2222';c.fill();c.lineWidth=2.4;c.strokeStyle='#15130f';c.stroke();for(let i=0;i<5;i++)cord([[70+i*32,70],[84+i*28,28]],'#777a77',4);slab('steel',186,92,32,9,4,{line:1.8});
   c.strokeStyle='rgba(20,18,14,.55)';c.lineWidth=2;c.beginPath();c.moveTo(24,122);c.lineTo(234,116);c.stroke();c.strokeStyle='rgba(255,244,214,.18)';c.beginPath();c.moveTo(24,125);c.lineTo(234,119);c.stroke();
   for(const [x,y,r]of [[40,176,22],[210,170,26],[120,184,18],[226,60,11]]){const g=c.createRadialGradient(x,y,1,x,y,r);g.addColorStop(0,'rgba(120,60,30,.85)');g.addColorStop(1,'rgba(120,60,30,0)');c.save();c.globalCompositeOperation='source-atop';c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore();}for(const [x,y]of [[36,96],[222,96],[36,164],[222,150]])bolt(x,y,3);slab('wood',92,138,74,14,3);}
 }else if(id==='fireAxe'){
  P([[6,54],[60,56],[250,50],[252,68],[60,74],[6,76],[2,65]]);fill('wood',[2,48,252,30]);wraps(12,54,62,22,7,'#3f3a32');wraps(216,48,20,22,3,'#5b4c38');
  P([[244,46],[266,46],[258,8],[252,8]]);fill('steel',[242,6,26,42],{shade:.3,turn:true});P([[236,42],[272,42],[272,78],[278,96],[292,114],[218,114],[232,96],[236,78]]);fill('red',[216,40,78,76],{shade:.4});
  P([[220,110],[290,110],[296,118],[276,127],[234,127],[214,118]]);c.fillStyle='#c4c5be';c.fill();c.strokeStyle='#15130f';c.lineWidth=1.4;c.stroke();slab('steel',244,44,12,30,2,{line:1.4});
 }
 return canvas;
}
function readyArms(art){return Boolean(art?.images?.[TOOLS]);}
function built(art,s){const im=art?.images,image=im?.[TOOLS];return image?keep('arm:'+s.id+':'+(s.held?1:0)+':'+refOf(image)+(im[HELD]?refOf(im[HELD]):0),()=>recipe(art,s.id,s.held)):null;}
// Dessine un morceau calculé, réduit par le cache de rendu existant.
function put(ctx,art,canvas,name,x,y,w,h){
 const rect=[0,0,canvas.width,canvas.height],small=art?.renderCache153?.get(ctx,name,canvas,rect,w,h);
 if(small)ctx.drawImage(small.image,0,0,small.width,small.height,x,y,w,h);else ctx.drawImage(canvas,x,y,w,h);return true;
}
// ——— Apparences : matière lue pixel par pixel, repeinte en gardant sa lumière ———
// Une peinture : `zones` = couleur visée par matière (`m` part appliquée) ; `motif(ctx,w,h,rnd)` = dessin posé dans la
// matière (`on` : matières qui le reçoivent) ; `camo` = taches ; `streak` = brossage ; `wear` = part écaillée, où la
// planche d'origine reparaît.
const hashAt=(x,y,s)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1274126177);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
function noise(x,y,s){const ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy,u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy),a=hashAt(ix,iy,s),b=hashAt(ix+1,iy,s),c=hashAt(ix,iy+1,s),d=hashAt(ix+1,iy+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;}
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const MEAN=Object.freeze({wood:.42,metal:.34,paint:.55,cloth:.36,jacket:.62,pack:.33,trousers:.24,boots:.36,body:.56,trim:.3});
// Matière d'un pixel : teinte (degrés), saturation, valeur.
const ZONES=Object.freeze({
 arm:(h,s,v)=>s<.26?'metal':h>=12&&h<=50?(s>.42||v>.5?'wood':'cloth'):h<12||h>340?(s>.4?'paint':'metal'):'metal',
 hero:(h,s,v)=>h>=33&&h<56&&s>.5&&v>.16?'jacket':h>=36&&h<110&&s>.14?'pack':s<.24&&v<.6?'trousers':h>=10&&h<33&&s>.2?'boots':'other',
 gear:(h,s,v)=>s>.1&&h>=15&&h<120?'pack':'other',
 crew:(h,s,v)=>h>=40&&h<150&&s>.12?'jacket':s<.22&&v<.55?'trousers':'other',
 vehicle:(h,s,v)=>v<.3?(v<.17||h>=150&&h<250||s<.25?'trim':'body'):h<8||h>345?(s>.62?'light':'body'):h<28&&s>.55?'rust':'body'
});
const patch=(c,x,y,w,h,a,color,stitch='#e6dcc0')=>{c.save();c.translate(x,y);c.rotate(a);c.fillStyle=color;c.fillRect(-w/2,-h/2,w,h);c.strokeStyle='rgba(20,16,10,.8)';c.lineWidth=Math.max(1,w*.05);c.strokeRect(-w/2,-h/2,w,h);c.strokeStyle=stitch;c.lineWidth=Math.max(.8,w*.04);c.setLineDash([w*.12,w*.1]);c.strokeRect(-w/2+w*.09,-h/2+h*.09,w*.82,h*.82);c.restore();};
const strip=(c,x0,x1,w,h,n,a,b)=>{for(let i=0;i<n;i++){const x=w*(x0+(x1-x0)*i/n),d=w*(x1-x0)/n;c.beginPath();c.moveTo(x,0);c.lineTo(x+d*.9,0);c.lineTo(x+d*1.25,h);c.lineTo(x+d*.35,h);c.closePath();c.fillStyle=i%2?a:b;c.fill();c.strokeStyle='rgba(18,15,10,.75)';c.lineWidth=1.4;c.stroke();}};
const stencil=(c,text,x,y,size,color,angle=0,font='Impact, "Arial Narrow", sans-serif')=>{c.save();c.translate(x,y);c.rotate(angle);c.font='700 '+size+'px '+font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(text,0,0);c.globalCompositeOperation='destination-out';c.fillRect(-size*.62,-size*.03,size*1.24,Math.max(1,size*.075));c.restore();};
const LOOKS=Object.freeze({
 // Armes
 brushed:{zones:{metal:{c:'#b9bcb6',m:.86},cloth:{c:'#54524b',m:.5}},streak:.3,wear:.05},
 canvas:{zones:{},motif(c,w,h){strip(c,.05,.27,w,h,8,'#8b7c5a','#776a4c');strip(c,.5,.68,w,h,6,'#94866a','#7d7053');},on:['wood','metal','cloth'],wear:.04},
 carved:{zones:{wood:{c:'#6b4023',m:.75}},on:['wood','cloth'],motif(c,w,h){c.strokeStyle='#e0b878';c.lineWidth=Math.max(1.6,h*.035);for(let i=0;i<8;i++){const x=w*(.05+i*.034);c.beginPath();c.moveTo(x,h*.18);c.lineTo(x+w*.02,h*.52);c.lineTo(x,h*.86);c.stroke();}c.lineWidth=Math.max(1.4,h*.028);for(let i=0;i<5;i++){c.beginPath();c.ellipse(w*(.36+i*.07),h*.5,w*.025,h*.16,.4,0,TAU);c.stroke();}}},
 d17:{zones:{wood:{c:'#4b4536',m:.7},metal:{c:'#4d5148',m:.55}},on:['wood','metal','cloth'],motif(c,w,h){c.fillStyle='#c39a3e';c.fillRect(w*.3,0,w*.035,h);c.fillRect(w*.345,0,w*.012,h);c.fillRect(w*.72,0,w*.035,h);stencil(c,'D-17',w*.13,h*.55,Math.max(9,Math.min(h*.36,w*.075)),'#e2d9bd');},wear:.13},
 winter:{zones:{wood:{c:'#8f908a',m:.45},metal:{c:'#8b9092',m:.45}},on:['wood','metal','cloth','paint'],motif(c,w,h){strip(c,.03,.25,w,h,5,'#e9ebe6','#d5d9d6');strip(c,.34,.5,w,h,4,'#e4e7e3','#cfd4d2');strip(c,.6,.82,w,h,5,'#eceeea','#d8dcd9');},wear:.1},
 autumn:{zones:{},camo:{on:['wood','metal','cloth'],scale:.085,colors:['#8f6428','#5a4526','#83422c','#4b4f31'],m:.9},wear:.09},
 minium:{zones:{metal:{c:'#874531',m:.92},cloth:{c:'#5c4031',m:.4}},wear:.24},
 blued:{zones:{metal:{c:'#323b4c',m:.88},wood:{c:'#54301d',m:.7}},gloss:.5,streak:.06},
 notched:{zones:{wood:{c:'#3d2c1f',m:.8},metal:{c:'#5a4c40',m:.35}},on:['wood','cloth'],motif(c,w,h){c.lineCap='round';for(let g=0;g<4;g++)for(let i=0;i<5;i++){const x=w*(.045+g*.058+i*.0085);c.strokeStyle='#d8ad74';c.lineWidth=Math.max(1.4,w*.0052);c.beginPath();if(i<4){c.moveTo(x,h*.24);c.lineTo(x+w*.003,h*.78);}else{c.moveTo(w*(.038+g*.058),h*.68);c.lineTo(w*(.078+g*.058),h*.32);}c.stroke();}}},
 convoy:{zones:{metal:{c:'#6c7a5c',m:.8},wood:{c:'#5b5a40',m:.6}},on:['wood','metal','cloth'],motif(c,w,h){for(const [x,col]of [[.6,'#a88f46'],[.65,'#b9b39d'],[.7,'#a88f46'],[.1,'#a88f46']]){c.fillStyle=col;c.fillRect(w*x,0,w*.03,h);}},wear:.16},
 // Tenues
 patched:{zones:{jacket:{c:'#9a7a48',m:.8},pack:{c:'#6d5a3c',m:.7},trousers:{c:'#4b4740',m:.5}},on:['jacket','pack'],patches:['#6f7d86','#8c4a36','#5f6b43','#b59a68','#4c5560'],wear:.03},
 snow:{zones:{jacket:{c:'#dfe3e2',m:.94},pack:{c:'#a9aea8',m:.8},trousers:{c:'#8f9596',m:.7},boots:{c:'#5a4e43',m:.4}},camo:{on:['jacket','pack'],scale:.06,colors:['#dfe3e2','#e6e9e7','#aeb8bb'],m:.6}},
 mourning:{zones:{jacket:{c:'#2b2a2d',m:.96},pack:{c:'#3a3735',m:.88},trousers:{c:'#1f1f22',m:.8},boots:{c:'#2c2522',m:.75}},gloss:.12},
 oilskin:{zones:{jacket:{c:'#3e4f46',m:.95},pack:{c:'#4a4a38',m:.7},trousers:{c:'#30383a',m:.6}},gloss:.7},
 work:{zones:{jacket:{c:'#43566b',m:.94},pack:{c:'#6b543c',m:.85},trousers:{c:'#364454',m:.75}},wear:.07,fade:'#9fb2c4'},
 nightwatch:{zones:{jacket:{c:'#38424f',m:.95},pack:{c:'#2c3233',m:.85},trousers:{c:'#23282d',m:.75},boots:{c:'#33302d',m:.6}}},
 summer:{zones:{trousers:{c:'#5a5a3c',m:.65},pack:{c:'#6b6a42',m:.7}},camo:{on:['jacket'],scale:.075,colors:['#6f7a3f','#98905a','#4b5730','#7d6b3f'],m:.94}},
 dust:{zones:{jacket:{c:'#b99f78',m:.8},pack:{c:'#9a8a68',m:.75},trousers:{c:'#8b7c62',m:.7},boots:{c:'#9a815f',m:.65}},camo:{on:['jacket','pack','trousers','boots'],scale:.1,colors:['#c9b48f','#a48c66','#8f7a5a'],m:.4}},
 coat:{zones:{jacket:{c:'#5d322d',m:.95},pack:{c:'#54402c',m:.8},trousers:{c:'#3a3230',m:.6}}},
 // Véhicules (avant à droite)
 convoyCar:{zones:{body:{c:'#6f7c5b',m:.9}},on:['body'],motif(c,w,h){c.fillStyle='#a08a48';c.fillRect(w*.47,0,w*.035,h);c.fillRect(w*.525,0,w*.035,h);for(let i=0;i<3;i++){const x=w*(.79+i*.045);c.beginPath();c.moveTo(x,h*.2);c.lineTo(x+w*.035,h*.5);c.lineTo(x,h*.8);c.lineTo(x+w*.02,h*.8);c.lineTo(x+w*.055,h*.5);c.lineTo(x+w*.02,h*.2);c.closePath();c.fill();}},wear:.08},
 snowCar:{zones:{body:{c:'#d3d9da',m:.9}},wear:.15},
 forestCar:{zones:{},camo:{on:['body'],scale:.055,colors:['#5c6a3c','#3e4a2e','#7b6b42','#8b8a5c'],m:.93},wear:.08},
 careCar:{zones:{body:{c:'#e4e1d3',m:.88}},on:['body'],motif(c,w,h){c.fillStyle='#3f7a5b';c.fillRect(0,h*.43,w,h*.14);c.fillStyle='#e4e1d3';for(let i=0;i<14;i++)c.fillRect(w*(i/14+.02),h*.48,w*.035,h*.04);c.fillStyle='#3f7a5b';c.fillRect(w*.03,0,w*.03,h);},wear:.06},
 platesCar:{zones:{body:{c:'#8b8779',m:.55}},on:['body'],plates:['#7d5238','#8d938f','#6b7a80','#a08a5c','#5f6a54'],wear:.14},
 roofCar:{zones:{},on:['body'],motif(c,w,h){stencil(c,'17',w*.38,h*.5,h*.46,'#f0e6c8',Math.PI/2);c.fillStyle='#b5562f';c.fillRect(w*.05,h*.14,w*.9,h*.055);c.fillRect(w*.05,h*.805,w*.9,h*.055);},wear:.12},
 nightCar:{zones:{body:{c:'#34383a',m:.95},light:{c:'#4a2422',m:.6},rust:{c:'#4a3a30',m:.7}},wear:.07},
 roadCar:{zones:{body:{c:'#41515f',m:.92}},on:['body'],motif(c,w,h){c.fillStyle='#e8e4d4';for(let i=0;i<9;i++)c.fillRect(w*(.04+i*.105),h*.48,w*.062,h*.045);c.fillRect(0,h*.17,w,h*.025);c.fillRect(0,h*.805,w,h*.025);},wear:.08}
});
const parsed=new WeakMap();
function prepare(look){let p=parsed.get(look);if(p)return p;p={zones:Object.fromEntries(Object.entries(look.zones).map(([k,z])=>[k,{c:rgb(z.c),m:z.m}])),camo:look.camo&&{...look.camo,colors:look.camo.colors.map(rgb)},fade:look.fade&&rgb(look.fade)};parsed.set(look,p);return p;}
const saltOf=text=>{let h=7;for(let i=0;i<text.length;i++)h=Math.imul(h,31)+text.charCodeAt(i)|0;return h&1023;};
// `area` : morceau de la planche ; rend une toile de même taille, ou nul si les pixels ne peuvent pas être lus.
function repaint(image,area,kind,id){
 const look=LOOKS[id];if(!look||!ZONES[kind])return null;
 const [sx,sy,w,h]=area.map(Math.round),canvas=makeCanvas(w,h),c=canvas?.getContext('2d',{willReadFrequently:true});if(!c)return null;
 c.drawImage(image,sx,sy,w,h,0,0,w,h);const pixels=c.getImageData(0,0,w,h),d=pixels.data,p=prepare(look),salt=saltOf(id),zoneOf=ZONES[kind],unit=Math.max(w,h);
 let over=null;const on=look.on||[];
 if(look.motif||look.patches||look.plates){
  const o=makeCanvas(w,h),q=o?.getContext('2d',{willReadFrequently:true});if(q){
   if(look.motif)look.motif(q,w,h);
   if(look.patches)for(let i=0;i<16;i++){const s=unit*(.09+.07*hashAt(i,3,salt));patch(q,w*hashAt(i,1,salt),h*hashAt(i,2,salt),s,s*(.7+.5*hashAt(i,4,salt)),(hashAt(i,5,salt)-.5)*1.2,look.patches[i%look.patches.length]);}
   if(look.plates)for(let i=0;i<11;i++){const s=unit*(.12+.12*hashAt(i,3,salt)),x=w*hashAt(i,1,salt),y=h*hashAt(i,2,salt),t=s*(.5+.4*hashAt(i,4,salt));q.save();q.translate(x,y);q.fillStyle=look.plates[i%look.plates.length];q.fillRect(-s/2,-t/2,s,t);q.strokeStyle='rgba(16,14,10,.85)';q.lineWidth=Math.max(1.2,unit*.006);q.strokeRect(-s/2,-t/2,s,t);q.fillStyle='rgba(230,226,210,.9)';for(const a of [-1,1])for(const b of [-1,1]){q.beginPath();q.arc(a*(s/2-unit*.012),b*(t/2-unit*.012),unit*.0045,0,TAU);q.fill();}q.restore();}
   over=q.getImageData(0,0,w,h).data;}
 }
 const camo=p.camo,step=camo?1/(unit*camo.scale):0;
 for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
  if(d[i+3]<8)continue;const r=d[i],g=d[i+1],b=d[i+2],max=Math.max(r,g,b),min=Math.min(r,g,b),v=max/255,s=max?(max-min)/max:0;
  let hue=0;if(max>min){const k=max-min;hue=max===r?(g-b)/k:max===g?2+(b-r)/k:4+(r-g)/k;hue=(hue*60+360)%360;}
  const zone=zoneOf(hue,s,v),z=p.zones[zone],wants=camo&&camo.on.includes(zone),drawn=over&&over[i+3]>24&&on.includes(zone);
  if(!z&&!wants&&!drawn)continue;
  let worn=0;if(look.wear){const n=.62*noise(x*22/unit,y*22/unit,salt)+.38*noise(x*70/unit,y*70/unit,salt+9)+(v-.45)*.18;worn=n>1-look.wear*1.55-.12?.85:0;}
  let nr=r,ng=g,nb=b,light=Math.min(2.1,v/(MEAN[zone]||.45));if(look.gloss)light=light>1?1+(light-1)*(1+look.gloss*1.6):light*(1-look.gloss*.12);
  if(look.streak)light*=1+look.streak*(noise(x*3/unit,y*.9,salt)-.5)*2*(zone==='metal'?1:.2);
  const lay=(cr,cg,cb,m)=>{nr+=(Math.min(255,cr*light)-nr)*m;ng+=(Math.min(255,cg*light)-ng)*m;nb+=(Math.min(255,cb*light)-nb)*m;};
  if(z)lay(z.c[0],z.c[1],z.c[2],z.m);
  if(wants){const n=.68*noise(x*step,y*step,salt+3)+.32*noise(x*step*2.3,y*step*2.3,salt+5),k=camo.colors.length,t=Math.max(0,Math.min(k-1,Math.floor((n-.24)/.52*k))),q=camo.colors[t];lay(q[0],q[1],q[2],camo.m);}
  if(p.fade&&zone==='jacket'){const n=noise(x*9/unit,y*9/unit,salt+7);if(n>.62)lay(p.fade[0],p.fade[1],p.fade[2],(n-.62)*1.1);}
  if(drawn)lay(over[i],over[i+1],over[i+2],over[i+3]/255*.93);
  const m=1-worn;d[i]=r+(nr-r)*m;d[i+1]=g+(ng-g)*m;d[i+2]=b+(nb-b)*m;
 }
 c.putImageData(pixels,0,0);return canvas;
}
const crop=(image,area,kind,id)=>LOOKS[id]&&image?keep('look:'+id+':'+kind+':'+refOf(image)+':'+area.map(Math.round).join(','),()=>repaint(image,area,kind,id)):null;
// Arme : composée ou découpée dans une planche, puis repeinte si une apparence est demandée.
function weapon(ctx,art,s,look,x,y,w,h){
 const base=s.built?built(art,s):art?.images?.[s.atlas];if(!base)return false;
 const area=s.built?[0,0,base.width,base.height]:s.rect,painted=look?crop(base,area,'arm',look):null;
 if(painted)return put(ctx,art,painted,'look219:'+look+':'+s.id+':'+s.atlas+(s.held?'':'i')+s.variant,x,y,w,h);
 return s.built?put(ctx,art,base,'arm219:'+s.id+(s.held?'':'i'),x,y,w,h):false;
}
// Véhicule : seul l'appelant dit lequel porte une livrée (`scope.vehicle`).
function vehicle(ctx,art,atlas,rect,[x,y,w,h],look){const painted=crop(art?.images?.[atlas],rect,'vehicle',look);return painted?put(ctx,art,painted,'look219:'+look+':'+atlas+':'+rect.join(','),x,y,w,h):false;}
// Tenue : le peintre des acteurs garde ses poses ; seules ses planches sont lues à travers cette vue.
const HERO=Object.freeze(['commander','commanderPistol','commanderRig','heroCrouch137','heroProne137','heroHarvest133','heroActions133','art158PlayerGear']),views=new WeakMap();
function dressed(art,look,kind){
 let by=views.get(art);if(!by)views.set(art,by=new Map());const key=look+':'+kind,old=by.get(key);if(old)return old;
 const view=Object.create(art),frames=new WeakMap(),hero=kind==='hero';
 view.blit=function(ctx,atlas,rect,x,y,w,h){
  const own=hero?HERO.includes(atlas):true,painted=own?crop(art.images[atlas],rect,atlas==='art158PlayerGear'?'gear':kind,look):null;
  if(!painted)return art.blit(ctx,atlas,rect,x,y,w,h);
  put(ctx,art,painted,'look219:'+look+':'+atlas+':'+rect.map(Math.round).join(','),x,y,w,h);art.diagnostics.draws[atlas]=(art.diagnostics.draws[atlas]||0)+1;return true;
 };
 if(hero)Object.defineProperty(view,'actionFrames133',{get(){const raw=art.actionFrames133||{};let made=frames.get(raw);if(made&&made.size===Object.values(raw).reduce((n,l)=>n+(l?.length||0),0))return made.sheets;
  const sheets={};let size=0;for(const [k,list]of Object.entries(raw)){size+=list?.length||0;sheets[k]=HERO.includes(k)&&Array.isArray(list)?list.map(f=>f&&({...f,get image(){return crop(f.image,[0,0,f.image.width,f.image.height],kind,look)||f.image;}})):list;}
  frames.set(raw,{sheets,size});return sheets;}});
 by.set(key,view);return view;
}
const api={BUILT,LIMITS,STUFF,LOOKS,HERO,ZONES,sprite,built,readyArms,put,keep,clear,refOf,repaint,crop,weapon,vehicle,dressed,scope:null,stats:()=>({...stats,entries:store.size,bytes}),canvas:null,makeCanvas};
return api;
});
