// Coopération hôte/invités : interface et client invité (specs/cooperation, tranches C3 et C6 partielle ; D1–D7).
// - Hôte : dans le menu de pause, « OUVRIR MA CITÉ » donne un code de salle (src/coop-host217.js) ; un bandeau
//   rappelle le code, les invités assis et que le temps ne s'arrête plus.
// - Invité : dans le menu principal, « REJOINDRE UNE CITÉ » (adresse du relais, code, nom, rôle). Une fois assis,
//   l'invité ne lance aucune partie : il ne fait que dessiner les images reçues et envoyer des intentions.
// Présentation seulement : ce module ne crée ni stock, ni dégât, ni tirage de simulation, ni horloge de jeu. Son
// `requestAnimationFrame` ne sert qu'à peindre ; l'interpolation et la prédiction de l'avatar sont d'affichage.
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DeadwallCoopUI217=api;
 if(root.document){
  const mount=()=>root.setTimeout(()=>{try{if(root.DEADWALL)api.install(root.DEADWALL,root.document);}catch(error){/* interface facultative */}},0);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
})(globalThis,function(root){
 'use strict';
 const lib=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=lib('DeadwallCore','./core.js'),S=lib('DeadwallCoopSession217','./coop-session217.js');
 const TILE=C?.TILE||32,F=C?.CoopPlay217Rules?.frame,clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)),lerp=(a,b,t)=>a+(b-a)*t;
 const REFUSED=Object.freeze({code:'Code de salle incorrect.',full:'La cité est complète (trois invités).',closed:'La campagne de l’hôte n’est pas ouverte.',invalid:'Demande refusée : vérifiez le code (6 à 12 lettres majuscules ou chiffres) et que le jeu et le relais ont la même version des deux côtés.',absent:'Aucune cité ouverte avec ce code sur ce relais.',role:'Rôle indisponible : un seul chef de sortie à la fois, et seulement si la région de l’hôte est lisible.',version:'Version différente : rechargez la page des deux côtés pour jouer avec la même version que l’hôte.'});
 const NODE_COLORS=Object.freeze({wood:'#4d6746',stone:'#a2a18e',scrap:'#8c8774',fuel:'#a58c54',food:'#849464'});
 const WAITS=Object.freeze({releve:'Commandant mort : la cité attend sa relève'});
 const PHASES=Object.freeze({calm:'Calme',warning:'Alerte',assault:'Assaut'});
 const RSR=C?.CoopResume217Rules,ROLE_NAMES=Object.freeze({district:'responsable de district',sortie:'chef de sortie'});
 const Sortie=()=>root.DeadwallCoopSortie218||(typeof require==='function'?require('./coop-sortie218.js'):null);
 const KEYS=Object.freeze({up:['KeyW','KeyZ','ArrowUp'],down:['KeyS','ArrowDown'],left:['KeyA','KeyQ','ArrowLeft'],right:['KeyD','ArrowRight']});

 // Mouvement unitaire à partir des touches tenues : la seule « vitesse » qu'un invité peut envoyer.
 function moveOf(keys){
  const has=list=>list.some(k=>keys.has(k));
  let x=(has(KEYS.right)?1:0)-(has(KEYS.left)?1:0),y=(has(KEYS.down)?1:0)-(has(KEYS.up)?1:0);const l=Math.hypot(x,y);
  if(l){x/=l;y/=l;}return{x:+x.toFixed(4),y:+y.toFixed(4)};
 }
 // Suite 219 : lignes de nombres d'une image, plafonnées comme chez l'hôte ; une ligne mal formée est ignorée.
 const SQ=C?.CoopSuite219Rules?.frame||{},SF=C?.SiegeView219Rules?.frame||{},SIDES=Object.freeze(['north','east','south','west']),KIND=C?.VerticalCitadel175?.siege?.kinds||{};
 const STAGES=C?.SiegeView219Rules?.stages||[],MAX_CLIMB=C?.VerticalCitadel175?.maxHeight||60;
 const PAN=C?.GreatWorks219Rules?.works?.colossalRampart?.site;
 const PLACES=C?.CorpseChain217Rules?.places,WORKS={...C?.GreatWorks217Rules?.works,...C?.GreatWorks219Rules?.works};
 // Emprise d'un ouvrage : sa taille réelle, dans un sens ou dans l'autre, et des tranches connues ; sinon il n'est pas dessiné.
 const fits=(s,w,h,steps)=>Boolean(s)&&(w===s.size[0]&&h===s.size[1]||w===s.size[1]&&h===s.size[0])&&steps>=0&&steps<=s.heights.length;
 const rows=(list,max,size)=>(Array.isArray(list)?list:[]).filter(r=>Array.isArray(r)&&r.length===size&&r.every(Number.isFinite)).slice(0,max);
 const word=(list,i)=>String((Array.isArray(list)?list[i]:'')??'').slice(0,32);
 // Cité relevée de l'hôte, reçue par morceaux : gardée tant que la carte annoncée est la même, entière quand tous sont là.
 function pieces(view,before,relief){
  const Q=C?.CoopSuite219Rules?.town,old=before?.town?.key===relief?before.town:null,p=view.town;if(!relief||!Q)return null;if(old?.text)return old;
  if(!Array.isArray(p)||p.length!==3||!Number.isInteger(p[0])||!Number.isInteger(p[1])||p[1]<1||p[1]>Q.pieces||p[0]<0||p[0]>=p[1]||typeof p[2]!=='string'||p[2].length>Q.piece)return old;
  const parts=old&&old.parts.length===p[1]?[...old.parts]:new Array(p[1]).fill(null);parts[p[0]]=p[2];return{key:relief,parts,text:parts.every(q=>q!==null)?parts.join(''):''};
 }
 function extras(view,before){
  const giants=rows(view.giants,SQ.maxGiants,7).map(e=>({id:e[0],kind:word(view.gk,e[1]),x:e[2],y:e[3],hp:clamp(e[4],0,100),yaw:e[5]/100,windup:e[6]?1:0})).filter(e=>Object.hasOwn(KIND,e.kind));
  const piles=rows(view.piles,SQ.maxPiles,3).filter(p=>p[1]>=0&&p[1]<=3).map(p=>({site:p[0],side:p[1],height:clamp(p[2],0,30)})),banks=new Map(rows(view.banks,SQ.maxBanks,2));
  const fires=rows(view.fires,SF.maxFires,2).map(f=>({id:f[0],load:clamp(f[1],0,400)})),ramps=new Map(rows(view.ramps,SF.maxRamps,2).map(r=>[r[0],clamp(r[1],0,400)]));
  const hits=new Map(rows(view.hits,SF.maxHits,2).filter(r=>r[1]>0).map(r=>[r[0],clamp(r[1]/10,0,.5)])),blazes=rows(view.blazes,SF.maxBlazes,3).filter(f=>f[1]>0).map(f=>({id:f[0],heat:clamp(f[1],0,100),age:clamp(f[2],0,999)}));
  const flows=new Map(rows(view.flows,SF.maxBreaches,2).map(o=>[o[0],clamp(Math.round(o[1]),0,1e4)]));
  const climbers=new Map(rows(view.climbers,SF.maxClimbers,4).filter(p=>p[1]>0&&STAGES[p[2]]).map(p=>[p[0],{z:Math.min(p[1]/10,MAX_CLIMB),stage:STAGES[p[2]],site:p[3]}]));
  const posts=new Map(rows(view.posts,SQ.maxPosts,5).filter(p=>p[1]>0).map(p=>[p[0],{z:Math.min(p[1]/10,MAX_CLIMB),depth:p[2],wall:p[3]===1,site:p[4]}]));
  const p=rows([view.pan],1,8)[0],w=p?p[2]-p[0]:0,h=p?p[3]-p[1]:0;
  const pan=p&&p.every(Number.isInteger)&&fits(PAN,w,h,p[4])?{gx:p[0],gy:p[1],w,h,steps:p[4],share:clamp(p[5],-1,100),scarred:p[6]===1,wear:clamp(p[7],0,100)/100,
   stair:rows(view.stair,SQ.maxStair,3).map(q=>({x:q[0],y:q[1],z:clamp(q[2]/10,0,MAX_CLIMB)})),lamps:rows(view.lamps,SQ.maxLamps,4).map(q=>({x:q[0],y:q[1],lit:q[2]===1,angle:q[3]/100}))}:null;
  const works=rows(view.works,SQ.maxWorks,9).map(q=>({id:word(view.wk,q[0]),gx:q[1],gy:q[2],w:q[3],h:q[4],steps:q[5],share:clamp(q[6],-1,100),scarred:q[7]===1,wear:clamp(q[8],0,100)/100}))
   .filter((q,i,all)=>q.id!=='colossalRampart'&&Object.hasOwn(WORKS,q.id)&&[q.gx,q.gy,q.steps].every(Number.isInteger)&&fits(WORKS[q.id].site,q.w,q.h,q.steps)&&all.findIndex(o=>o.id===q.id)===i);
  // Fosses et bûcher, sous la forme que lisent leurs peintres (`views` de src/corpse-chain217.js).
  const places=(PLACES&&Array.isArray(view.places)?view.places:[]).filter(q=>Array.isArray(q)&&q.length===8&&q.slice(0,7).every(Number.isInteger)&&typeof q[7]==='string'&&q[0]>=0&&q[0]<=2).slice(0,SQ.maxPlaces).map(q=>{
   const kind=['closed','pit','pyre'][q[0]],[w,h]=PLACES[kind==='pyre'?'pyre':'pit'].size,left=q[1]*TILE,top=q[2]*TILE,part=clamp(q[4],0,1000)/1000;
   return{kind,left,top,right:left+w*TILE,bottom:top+h*TILE,x:left+w*TILE/2,y:top+h*TILE/2,seed:q[1]*31+q[2],digging:kind==='pit'&&q[3]===1,lit:kind==='pyre'&&q[3]===1,progress:part,fill:part,wear:clamp(q[5],0,100)/100,bodies:clamp(q[6],0,1e6),text:q[7].slice(0,24)};});
  const breaches=rows(view.breaches,SF.maxBreaches,6).filter(o=>SIDES[o[1]]&&o[4]>=1&&o[5]>=1).map(o=>({id:o[0],side:SIDES[o[1]],cells:{x:o[2],y:o[3],width:Math.min(64,o[4]),height:Math.min(64,o[5])},count:flows.get(o[0])||0}));
  const cars=(Array.isArray(view.cars)?view.cars:[]).slice(0,1).filter(v=>Array.isArray(v)&&v.length===10&&v.every((n,i)=>i===3?typeof n==='string':Number.isFinite(n))).map(v=>({x:v[0],y:v[1],a:v[2],type:v[3].slice(0,24),w:clamp(v[4],.1,30),h:clamp(v[5],.1,30),scale:clamp(v[6],.1,64),driving:Boolean(v[7]),hp:v[8],max:Math.max(1,v[9])}));
  const trucks=rows(view.trucks,SQ.maxTrucks,5).map(t=>({x:t[0],y:t[1],angle:t[2],phase:t[3]?'outbound':'returning',health:Math.max(0,t[4])}));
  const core=Array.isArray(view.c)&&view.c.length===2&&view.c.every(Number.isFinite)?{x:view.c[0],y:view.c[1]}:null,relief=typeof view.relief==='string'&&/^[0-9a-f]{8}$/.test(view.relief)?view.relief:null;
  // Décor lent : absent de la plupart des images, repris de la précédente.
  const slow=view.fixed===1?{
   nodes:rows(view.n,SQ.maxNodes,11).map(n=>({id:n[0],type:word(view.nk,n[1]),x:n[2],y:n[3],amount:clamp(n[4],1,100),maxAmount:100,radius:clamp(n[5],1,200),variant:Math.abs(n[6]|0),depleted:false,flash:0,...(n[7]>0?{renderSize:Math.min(n[7],600)}:{}),...(n[8]>=0?{sceneryKind:word(view.sk,n[8])}:{}),...(n[9]>0&&n[10]>0?{metric202:1,body202:{w:Math.min(n[9],1000),h:Math.min(n[10],1000)}}:{})})),
   corpses:rows(view.corpses,SQ.maxCorpses,6).map(q=>({x:q[0],y:q[1],kind:word(view.ck,q[2]),rotation:q[3],scale:clamp(q[4],.2,4),age:Math.max(0,q[5])})),
   quarters:(Array.isArray(view.quarters)?view.quarters:[]).slice(0,8).filter(q=>Array.isArray(q)&&q.length===4&&Number.isFinite(q[0])&&Number.isFinite(q[1])).map(q=>({x:q[0],y:q[1],name:String(q[2]).slice(0,32),alleys:[],parcels:[],pieces:rows(q[3],SQ.maxPieces,6).map(p=>({kind:word(view.pk,p[0]),x:p[1],y:p[2],w:clamp(p[3],.5,60),h:clamp(p[4],.5,60),height:clamp(p[5],.5,60)}))})),
  }:{nodes:before?.nodes||[],corpses:before?.corpses||[],quarters:before?.quarters||[]};
  const marks=new Map(rows(view.marks,3,2).filter(r=>['lead','fill','drag'][r[1]]).map(r=>[r[0],['lead','fill','drag'][r[1]]]));
  const region=view.region?Sortie()?.decode?.(view,before)||{}:{};
  return{town:pieces(view,before,relief),...land(view,before,slow.nodes),...region,giants,piles,banks,hits,blazes,fires,ramps,breaches,climbers,posts,marks,pan,works,places,cars,trucks,core,relief,plan:[1,2,3,4].includes(view.plan)?view.plan:0,...slow};
 }
 // Second décor lent (K45) : terrassements, eau et garage, repris de l'image précédente quand celle-ci ne les porte pas.
 const LQ=C?.CoopSuite219Rules?.land||{},STAGE=Object.freeze(['up','dig','down']),WELL=C?.CityWater219Rules?.well?.size||2;
 const MODELS=Object.keys(C?.WorldEvolution?.RULES?.vehicles||{});
 function land(view,before,nodes){
  if(view.land!==1)return{works217:before?.works217||null,water219:before?.water219||null,bays:before?.bays||new Map(),flora:before?.flora||null};
  const E=root.DeadwallEarthworks217||(typeof require==='function'?require('./earthworks217.js'):null),whole=r=>r.every(Number.isInteger);
  const works217=E?{ditches:rows(view.ditches,LQ.maxDitches,4).filter(r=>whole(r)&&r[2]>=0&&r[2]<=3).map(E.unpack),banks:rows(view.mounds,LQ.maxBanks,3).filter(whole).map(E.unpackBank)}:null;
  const w=rows([view.water],1,2)[0],part=n=>clamp(n,0,100)/100,bays=new Map();
  const water219=w?{frozen:w[0]===1,level:part(w[1]),
   wells:rows(view.wells,LQ.maxWells,6).filter(r=>whole(r)&&STAGE[r[2]]).map(r=>({left:r[0]*TILE,top:r[1]*TILE,right:(r[0]+WELL)*TILE,bottom:(r[1]+WELL)*TILE,stage:STAGE[r[2]],level:part(r[3]),progress:part(r[4]),wear:part(r[5]),seed:r[0]*131+r[1]})),
   tanks:new Map(rows(view.tanks,LQ.maxTanks,2).map(r=>[r[0],part(r[1])])),
   leaks:(Array.isArray(view.leaks)?view.leaks:[]).filter(q=>Array.isArray(q)&&q.length===2).slice(0,LQ.maxLeaks).flatMap(([box,dry])=>rows([box],1,5).filter(r=>r[2]>r[0]&&r[3]>r[1]&&r[2]-r[0]<=640&&r[3]-r[1]<=640).map(r=>({left:r[0],top:r[1],right:r[2],bottom:r[3],seconds:clamp(r[4],0,C.CityWater219Rules.leak.seconds),dry:rows(dry,LQ.maxDry,2).map(p=>({x:p[0],y:p[1]}))}))),
   thirsty:(Array.isArray(view.thirsty)?view.thirsty:[]).filter(Number.isFinite).slice(0,LQ.maxThirsty)}:null;
  for(const r of rows(view.bays,LQ.maxBays,5)){if(!(r[1]>=1&&r[1]<=C.Garage219Rules.slots))continue;const list=bays.get(r[0])||[];if(list.reduce((n,o)=>n+o.size,0)+r[1]>C.Garage219Rules.slots)continue;list.push({size:Math.round(r[1]),good:part(r[2]),busy:r[3]===1,model:MODELS[r[4]]||null});bays.set(r[0],list);}
  // Essences : une par gisement du dernier décor reçu, dans son ordre ; rien si les deux listes ne se répondent pas.
  const flora=typeof view.flora==='string'&&view.flora.length===nodes.length?new Map(nodes.flatMap((n,i)=>{const s=word(view.fk,parseInt(view.flora[i],36));return s?[[n.id,s]]:[];})):null;
  return{works217,water219,bays,flora};
 }
 // Lecture d'une image compacte (src/coop-host217.js) en objets d'affichage. Ne modifie pas l'image. `before` : la précédente.
 function decode(view,before=null){
  if(!view||typeof view!=='object')return null;
  const types=Array.isArray(view.types)?view.types:[],kinds=Array.isArray(view.kinds)?view.kinds:[];
  const buildings=(Array.isArray(view.b)?view.b:[]).filter(Array.isArray).map(b=>({id:b[0],type:String(types[b[1]]??''),gx:+b[2]||0,gy:+b[3]||0,w:+b[4]||1,h:+b[5]||1,hp:+b[6]||0,flags:+b[7]||0,corpses:+b[8]||0,rotation:(+b[9]||0)&3,gv:b[10]===1?1:0}));
  const zombies=(Array.isArray(view.z)?view.z:[]).filter(Array.isArray).map(z=>({id:z[0],kind:String(kinds[z[1]]??'walker'),x:+z[2]||0,y:+z[3]||0,facing:(+z[4]||0)/100,hp:z[5]===undefined?100:+z[5]||0}));
  // Image v2 (C6.2) : équipe de la cité et étages de citadelle, lus par les vues 2,5D et FPS (src/coop-views218.js).
  const ukinds=Array.isArray(view.ukinds)?view.ukinds:[];
  const units=(Array.isArray(view.u)?view.u:[]).filter(Array.isArray).map(u=>({id:u[0],kind:String(ukinds[u[1]]??'worker'),x:+u[2]||0,y:+u[3]||0,facing:(+u[4]||0)/100,hp:u[5]===undefined?100:+u[5]||0}));
  const decks=(Array.isArray(view.decks)?view.decks:[]).filter(d=>Array.isArray(d)&&d.slice(1,7).every(Number.isFinite)).map(d=>({owner:d[0],x:d[1],y:d[2],z:d[3],w:d[4],h:d[5],d:d[6],module:d[7]===1}));
  return{...view,looks:root.DeadwallLooks219?.readFrame(view.looks)||null,buildings,zombies,units,decks,...extras(view,before)};
 }
 // Position d'affichage d'un corps entre deux images (interpolation), sans rien écrire.
 function blend(prev,cur,t){
  if(!prev)return cur.zombies;const before=new Map(prev.zombies.map(z=>[z.id,z]));
  return cur.zombies.map(z=>{const p=before.get(z.id);return p?{...z,x:lerp(p.x,z.x,t),y:lerp(p.y,z.y,t)}:z;});
 }
 // Peintre de l'invité : vue de dessus centrée sur son avatar. `state` : {prev, cur, t, self, mouse, width, height}.
 function paint(ctx,state){
  const cur=state?.cur;if(!ctx||!cur)return false;
  const W=state.width,H=state.height,self=state.self||cur.self,zoom=state.zoom||1;
  ctx.save();
  ctx.fillStyle='#161b17';ctx.fillRect(0,0,W,H);
  ctx.translate(W/2,H/2);ctx.scale(zoom,zoom);ctx.translate(-self.x,-self.y);
  // Sol : quadrillage par cases et bord de la carte.
  const left=self.x-W/2/zoom,top=self.y-H/2/zoom,right=self.x+W/2/zoom,bottom=self.y+H/2/zoom;
  ctx.strokeStyle='rgba(120,130,110,.10)';ctx.lineWidth=1;ctx.beginPath();
  for(let x=Math.floor(left/TILE)*TILE;x<=right;x+=TILE){ctx.moveTo(x,top);ctx.lineTo(x,bottom);}
  for(let y=Math.floor(top/TILE)*TILE;y<=bottom;y+=TILE){ctx.moveTo(left,y);ctx.lineTo(right,y);}ctx.stroke();
  if(cur.size>0){ctx.strokeStyle='rgba(200,80,60,.5)';ctx.lineWidth=3;ctx.strokeRect(0,0,cur.size,cur.size);}
  // Vrais bâtiments d'un lieu réel : l'hôte y arrête l'invité.
  if(state.built?.length){ctx.fillStyle='rgba(74,70,62,.9)';ctx.beginPath();for(const b of state.built)for(const p of b.parts){for(let i=0;i<p.length;i+=2)i?ctx.lineTo(p[i]*TILE/10,p[i+1]*TILE/10):ctx.moveTo(p[i]*TILE/10,p[i+1]*TILE/10);ctx.closePath?.();}ctx.fill('evenodd');}
  // Rayon de l'image : au-delà, seules les masses agrégées sont connues.
  ctx.strokeStyle='rgba(223,189,119,.18)';ctx.setLineDash?.([10,10]);ctx.beginPath();ctx.arc(cur.self.x,cur.self.y,cur.radius||900,0,Math.PI*2);ctx.stroke();ctx.setLineDash?.([]);
  // Suite 219 : gisements et cadavres sous les bâtiments, véhicules et géants avec les corps.
  for(const n of cur.nodes||[]){ctx.fillStyle=NODE_COLORS[n.type]||'#849464';ctx.globalAlpha=.75;if(n.body202)ctx.fillRect(n.x-n.body202.w/2,n.y-n.body202.h/2,n.body202.w,n.body202.h);else{ctx.beginPath();ctx.arc(n.x,n.y,n.radius,0,Math.PI*2);ctx.fill();}}
  ctx.fillStyle='#4c4238';for(const s of state.solids||[])ctx.fillRect(s.x,s.y,s.w,s.h);
  for(const q of cur.quarters||[])for(const p of q.pieces)ctx.fillRect(p.x*TILE,p.y*TILE,p.w*TILE,p.h*TILE);
  ctx.globalAlpha=1;const Earth=root.DeadwallEarthworks217;if(cur.works217&&Earth)Earth.paint(ctx,null,cur.works217);
  const water=cur.water219;if(water&&root.DeadwallCityWater219)for(const l of water.leaks)root.DeadwallCityWater219.paintLeak(ctx,l,{frozen:water.frozen},Number(cur.e)||0);
  ctx.globalAlpha=.55;ctx.fillStyle='#512f2b';ctx.beginPath();for(const q of cur.corpses||[]){ctx.moveTo(q.x+8,q.y);ctx.arc(q.x,q.y,8,0,Math.PI*2);}ctx.fill();ctx.globalAlpha=1;
  for(const b of cur.buildings){
   const x=b.gx*TILE,y=b.gy*TILE,w=b.w*TILE,h=b.h*TILE,wall=b.flags&1,gate=b.flags&2,open=b.flags&4,site=b.flags&8,core=b.flags&16;
   ctx.globalAlpha=site?.45:1;
   ctx.fillStyle=core?'#b8955a':gate?(open?'#5d6a45':'#8a6f3a'):wall?'#6d655a':'#3f4a45';
   ctx.fillRect(x+1,y+1,w-2,h-2);
   ctx.strokeStyle=b.hp<35?'#c5533f':b.hp<70?'#c9a24f':'rgba(0,0,0,.55)';ctx.lineWidth=b.hp<70?2:1;ctx.strokeRect(x+1,y+1,w-2,h-2);
   // Pression des cadavres au pied d'un mur : marque proportionnelle à la charge lue chez l'hôte.
   if(wall&&b.corpses>0){ctx.fillStyle='rgba(90,40,34,.85)';ctx.beginPath();ctx.arc(x+w/2,y+h/2,Math.min(TILE*.6,3+Math.sqrt(b.corpses)*1.6),0,Math.PI*2);ctx.fill();}
  }
  ctx.globalAlpha=1;
  // Fosses, bûcher et grands ouvrages : la vue de dessus est la seule carte de l'invité.
  const tag=(x,y,text)=>{if(typeof ctx.fillText!=='function')return;ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillStyle='#e9d9af';ctx.fillText(text,x,y);};
  // Eau et garage : puits et leur nappe, niveau des citernes, bâtiments trop loin de l'eau, places prises au garage.
  if(water){const full=n=>Math.round(n*100)+' %';
   for(const v of water.wells){const x=(v.left+v.right)/2,y=(v.top+v.bottom)/2;ctx.fillStyle='#8b8574';ctx.beginPath();ctx.arc(x,y,TILE*.85,0,Math.PI*2);ctx.fill();ctx.fillStyle=v.stage==='up'?(water.frozen?'#dbe7ea':'#3f7d92'):'#1d1812';ctx.beginPath();ctx.arc(x,y,TILE*.55,0,Math.PI*2);ctx.fill();
    tag(x,v.bottom+12,v.stage==='up'?'PUITS · NAPPE '+full(v.level):v.stage==='dig'?'PUITS · CHANTIER '+full(v.progress):'PUITS DÉTRUIT');}
   for(const b of cur.buildings){if(water.tanks.has(b.id))tag((b.gx+b.w/2)*TILE,(b.gy+b.h/2)*TILE+4,'EAU '+full(water.tanks.get(b.id)));if(water.thirsty.includes(b.id)){ctx.strokeStyle='#e0a24c';ctx.lineWidth=2;ctx.strokeRect(b.gx*TILE+3,b.gy*TILE+3,b.w*TILE-6,b.h*TILE-6);}}
  }
  for(const b of cur.buildings){const list=cur.bays?.get(b.id);if(list)root.DeadwallGarage219?.paint(ctx,{left:b.gx*TILE,right:(b.gx+b.w)*TILE,bottom:(b.gy+b.h)*TILE},list);}
  for(const v of cur.places||[]){const w=v.right-v.left,h=v.bottom-v.top;ctx.fillStyle=v.kind==='closed'?'#5c4a32':v.kind==='pit'?'#1d150d':v.lit?'#c4521e':'#3b332b';ctx.fillRect(v.left+3,v.top+3,w-6,h-6);ctx.strokeStyle=v.kind==='pyre'&&v.lit?'#f0913c':'#8a7350';ctx.lineWidth=3;if(v.digging)ctx.setLineDash?.([6,5]);ctx.strokeRect(v.left+3,v.top+3,w-6,h-6);ctx.setLineDash?.([]);if(v.text)tag(v.x,v.bottom+12,v.text);}
  for(const q of cur.works||[]){const x=q.gx*TILE,y=q.gy*TILE,w=q.w*TILE,h=q.h*TILE,total=WORKS[q.id].site.heights.length,name=(root.DeadwallGreatWorks219?.NAMES?.[q.id]||root.DeadwallGreatWorks217?.NAMES?.[q.id]||'');
   ctx.fillStyle=q.steps?'#7d766a':'rgba(58,48,34,.7)';ctx.fillRect(x,y,w,h);ctx.strokeStyle=q.wear>0?'#d6604a':q.steps===total?'#d2a84a':'#e8cb7e';ctx.lineWidth=4;if(q.steps<total)ctx.setLineDash?.([8,6]);ctx.strokeRect(x,y,w,h);ctx.setLineDash?.([]);tag(x+w/2,y+h/2+4,name+(q.steps<total?' '+q.steps+'/'+total:''));if(water&&q.id==='waterTower'&&q.steps===total)tag(x+w/2,y+h/2+18,'EAU '+Math.round(water.level*100)+' %');}
  if(cur.pan){const q=cur.pan;ctx.strokeStyle='#d2a84a';ctx.lineWidth=4;ctx.strokeRect(q.gx*TILE-2,q.gy*TILE-2,q.w*TILE+4,q.h*TILE+4);for(const l of q.lamps){ctx.fillStyle=l.lit?'#fff2c4':'#4b4f4c';ctx.fillRect(l.x-5,l.y-5,10,10);}}
  // Amas en feu et brèches ouvertes, lus chez l'hôte.
  const blazing=new Set((cur.blazes||[]).map(f=>f.id));for(const b of cur.buildings){
   if(blazing.has(b.id)){ctx.fillStyle='rgba(224,117,47,.55)';ctx.fillRect(b.gx*TILE+3,b.gy*TILE+3,b.w*TILE-6,b.h*TILE-6);ctx.strokeStyle='#f0913c';ctx.lineWidth=3;ctx.strokeRect(b.gx*TILE+1,b.gy*TILE+1,b.w*TILE-2,b.h*TILE-2);}
   else if(cur.hits?.has?.(b.id)){ctx.strokeStyle='#c55349';ctx.lineWidth=3;ctx.strokeRect(b.gx*TILE-1,b.gy*TILE-1,b.w*TILE+2,b.h*TILE+2);}}
  const burning=new Set((cur.fires||[]).map(f=>f.id));for(const b of cur.buildings)if(burning.has(b.id)){const x=(b.gx+b.w/2)*TILE,y=(b.gy+b.h/2)*TILE;ctx.fillStyle='rgba(224,117,47,.35)';ctx.beginPath();ctx.arc(x,y,TILE*.85,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f0913c';ctx.beginPath();ctx.arc(x,y,TILE*.3,0,Math.PI*2);ctx.fill();}
  ctx.strokeStyle='#d2603f';ctx.lineWidth=3;ctx.setLineDash?.([6,5]);for(const o of cur.breaches||[])ctx.strokeRect(o.cells.x*TILE,o.cells.y*TILE,o.cells.width*TILE,o.cells.height*TILE);ctx.setLineDash?.([]);
  for(const m of cur.masses||[]){const [x,y,n]=m;ctx.fillStyle='rgba(160,60,50,.22)';ctx.beginPath();ctx.arc(x,y,Math.min(160,18+Math.sqrt(n)*9),0,Math.PI*2);ctx.fill();if(typeof ctx.fillText==='function'){ctx.fillStyle='rgba(235,170,150,.85)';ctx.font='bold 14px sans-serif';ctx.textAlign='center';ctx.fillText(String(n),x,y+5);}}
  const enemies=C?.ENEMIES||{};
  for(const z of blend(state.prev,cur,clamp(state.t??1,0,1))){const d=enemies[z.kind]||{radius:11,color:'#596052'};ctx.fillStyle=d.color;ctx.strokeStyle='#0b0d0b';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(z.x,z.y,d.radius,0,Math.PI*2);ctx.fill();ctx.stroke();}
  for(const v of [...(cur.cars||[]),...(cur.trucks||[])]){const w=v.scale?v.w*v.scale:46,h=v.scale?v.h*v.scale:22;ctx.save();ctx.translate(v.x,v.y);ctx.rotate(v.a??v.angle);ctx.fillStyle=v.scale?'#a99565':'#808877';ctx.fillRect(-w/2,-h/2,w,h);ctx.fillStyle='#283e42';ctx.fillRect(w*.15,-h*.4,w*.2,h*.8);ctx.restore();}
  for(const e of cur.giants||[]){const d=KIND[e.kind];ctx.fillStyle=e.windup?'#996b4b':'#665f4a';ctx.strokeStyle=e.windup?'#e6b16b':'#0b0d0b';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,d.radius*TILE,0,Math.PI*2);ctx.fill();ctx.stroke();if(typeof ctx.fillText==='function'){ctx.fillStyle='#f0d9a8';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.fillText(d.name+' · '+e.hp+' %',e.x,e.y-d.radius*TILE-8);}}
  ctx.strokeStyle='rgba(255,226,160,.8)';ctx.lineWidth=1.5;ctx.beginPath();for(const s of cur.shots||[]){ctx.moveTo(s[0],s[1]);ctx.lineTo(s[0]-s[2]*.25,s[1]-s[3]*.25);}ctx.stroke();
  for(const p of cur.pings||[]){const age=+p[3]||0,a=clamp(1-age/((F?.pingSeconds)||8),0,1);ctx.globalAlpha=a;ctx.strokeStyle='#e7c86a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p[1],p[2],14+(age*10)%30,0,Math.PI*2);ctx.stroke();}
  ctx.globalAlpha=1;
  const actor=(x,y,a,fill,label,dead)=>{ctx.globalAlpha=dead?.35:1;ctx.fillStyle=fill;ctx.strokeStyle='#0d1a1e';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,12,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.strokeStyle='#f3f6ef';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+Math.cos(a)*22,y+Math.sin(a)*22);ctx.stroke();if(label&&typeof ctx.fillText==='function'){ctx.fillStyle='#f3f6ef';ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.fillText(label,x,y-20);}ctx.globalAlpha=1;};
  if(cur.host&&!cur.host.away)actor(cur.host.x,cur.host.y,cur.host.a,'#d9b45f','COMMANDANT',cur.host.dead);
  for(const m of cur.mates||[])actor(m[2],m[3],m[4],'#8fc7d8',String(m[1]),m[5]);
  actor(self.x,self.y,state.aim??self.a,'#9bd17a','VOUS',cur.self.dead);
  ctx.restore();
  return true;
 }
 // Bandeau d'état de l'invité (texte), lu dans l'image.
 function hud(cur,status){
  if(!cur)return status||'En attente de la première image de l’hôte…';
  const s=cur.self,phase=PHASES[cur.phase]||cur.phase,parts=['Vague '+cur.wave+' · '+phase,'Santé '+s.hp+'/'+s.max,'Chargeur '+s.mag+(s.reload>0?' (rechargement)':'')+' · stock de l’hôte '+cur.ammo];
  if(s.dead)parts.push('À terre : retour au dépôt dans '+Math.ceil(s.respawn)+' s');
  if(WAITS[cur.host?.wait])parts.push(WAITS[cur.host.wait]);else if(cur.host?.away)parts.push('Commandant en sortie : vous tenez la cité');else if(cur.host?.dossier)parts.push('Commandant au poste : le temps continue');
  if(cur.hidden>0)parts.push(cur.hidden+' infecté(s) hors de vue');
  return parts.join(' · ');
 }

 // Client invité : socket du relais, siège C1, intentions limitées, deux dernières images.
 function createClient(options={}){
  const Socket=options.WebSocket||root.WebSocket,now=options.now||(()=>root.performance?.now?.()??Date.now());
  // C8 : reprise après coupure. Minuteries et stockage injectables (tests) ; l'heure murale ne sert qu'au délai de reprise.
  const later=options.setTimeout||((f,ms)=>root.setTimeout?.(f,ms)),cancel=options.clearTimeout||(id=>root.clearTimeout?.(id)),clock=options.wall||(()=>Date.now());
  const store=Object.hasOwn(options,'storage')?options.storage:(()=>{try{return root.localStorage||null;}catch(error){return null;}})();
  let socket=null,guest=null,status='idle',notice='',prev=null,cur=null,at0=0,at1=0,lastAim=-1,lastAimAt=-1e9,move={x:0,y:0},listeners=new Set();
  let ticket=null,token=null,retryTimer=null,retryUntil=0,attempt=0,savedAt=-1e9;
  const emit=()=>{for(const f of listeners)try{f();}catch(error){}};
  const sendRaw=m=>{if(m&&socket?.readyState===1)socket.send(JSON.stringify(m));return Boolean(m);};
  const grace=()=>(RSR?.graceSeconds||0)*1000;
  function remember(){if(!store||!ticket||!token||!RSR)return;savedAt=now();try{store.setItem(RSR.storageKey,JSON.stringify({...ticket,token,at:clock()}));}catch(error){}}
  function forget(){token=null;if(!store||!RSR)return;try{store.removeItem(RSR.storageKey);}catch(error){}}
  function stopRetry(){if(retryTimer!==null){try{cancel(retryTimer);}catch(error){}retryTimer=null;}}
  function connect(resume){
   guest=S.createGuest({name:ticket.name,role:ticket.role});move={x:0,y:0};lastAim=-1;
   try{socket=new Socket(ticket.url);}catch(error){socket=null;return false;}
   const mine=socket;
   socket.onopen=()=>{if(socket===mine){sendRaw(guest.hello(ticket.code,resume||undefined));if(status==='joining')notice='Demande envoyée à l’hôte…';emit();}};
   socket.onmessage=event=>{if(socket!==mine)return;let m=null;try{m=JSON.parse(String(event.data));}catch(error){return;}receive(m);};
   socket.onclose=()=>{if(socket!==mine)return;socket=null;
    if(status==='seated'&&token&&RSR){status='reconnecting';retryUntil=now()+grace();attempt=0;notice='Liaison perdue : reconnexion au même siège…';schedule();}
    else if(status==='reconnecting')schedule();
    else if(status==='seated'||status==='joining'){notice=status==='joining'?'Relais injoignable.':'Liaison avec l’hôte perdue.';status='closed';}
    emit();};
   socket.onerror=()=>{};
   return true;
  }
  // Essais bornés : délais `retryMs` (le dernier se répète) jusqu'à la fin du délai de grâce de l'hôte.
  function schedule(){
   stopRetry();
   if(now()>retryUntil){status='closed';notice='Liaison avec l’hôte perdue : le siège n’a pas pu être repris.';forget();return;}
   const d=RSR.retryMs[Math.min(attempt,RSR.retryMs.length-1)];attempt++;
   retryTimer=later(()=>{retryTimer=null;if(status!=='reconnecting')return;if(!connect(token))schedule();emit();},d);
  }
  function join(url,code,name,role){
   leave(false);
   if(!/^wss?:\/\/[^\s]+$/.test(String(url||''))||typeof Socket!=='function'){status='error';notice='Adresse de relais invalide (ws:// ou wss://).';emit();return false;}
   ticket={url:String(url),code:String(code||'').trim().toUpperCase(),name:String(name||''),role:Object.hasOwn(ROLE_NAMES,role)?role:'district'};token=null;
   prev=cur=null;status='joining';notice='Connexion au relais…';
   if(!connect(null)){status='error';notice='Relais injoignable.';emit();return false;}
   emit();return true;
  }
  // C8 : reprendre un siège gardé (onglet rouvert) à partir d'un billet enregistré encore frais.
  function resume(entry){
   if(!RSR||!entry||typeof entry!=='object'||typeof entry.token!=='string'||typeof Socket!=='function')return false;
   const age=clock()-Number(entry.at);if(!(age>=0&&age<grace())||!/^wss?:\/\/[^\s]+$/.test(String(entry.url||'')))return false;
   leave(false);
   ticket={url:String(entry.url),code:String(entry.code||'').toUpperCase(),name:String(entry.name||''),role:Object.hasOwn(ROLE_NAMES,entry.role)?entry.role:'district'};token=entry.token;
   prev=cur=null;status='reconnecting';retryUntil=now()+grace()-age;attempt=0;notice='Reprise du siège après fermeture de l’onglet…';
   if(!connect(token))schedule();
   emit();return true;
  }
  function receive(m){
   if(!guest||!guest.receive(m))return false;
   const o=guest.overview();
   if(m.type==='welcome'){const back=status==='reconnecting';stopRetry();status='seated';token=guest.token()||token;notice=(back?'Reconnecté au siège ':'Assis au siège ')+o.seat+' : '+(ROLE_NAMES[o.role]||o.role)+'.';remember();}
   else if(m.type==='refused'){
    // Pendant une reprise, un hôte encore absent du relais (il se reconnecte lui aussi) n'est pas un refus définitif.
    if(status==='reconnecting'&&['absent','full'].includes(o.reason)){notice='Hôte pas encore revenu sur le relais : nouvelle tentative…';try{socket?.close();}catch(error){}emit();return true;}
    stopRetry();status='refused';notice=REFUSED[o.reason]||'Demande refusée.';forget();try{socket?.close();}catch(error){}}
   else if(m.type==='closed'){stopRetry();status='closed';notice='Campagne de l’hôte fermée. Vous n’emportez rien.';forget();try{socket?.close();}catch(error){}}
   else if(m.type==='frame'){const v=decode(guest.view(),cur);if(v){prev=cur;at0=at1;cur=v;at1=now();}if(now()-savedAt>2000)remember();}
   emit();return true;
  }
  function intent(kind,data){return guest?sendRaw(guest.intent(kind,data)):false;}
  function setMove(next){if(next.x===move.x&&next.y===move.y)return false;move=next;return intent('move',next);}
  function setAim(a){const t=now();if(Math.abs(Math.atan2(Math.sin(a-lastAim),Math.cos(a-lastAim)))<.03||t-lastAimAt<80)return false;lastAim=a;lastAimAt=t;return intent('aim',{a:+a.toFixed(3)});}
  function leave(announce=true){stopRetry();const s=socket;socket=null;if(s)try{s.close();}catch(error){}
   if(announce){forget();if(status!=='idle'){status='idle';notice='Vous avez quitté la cité.';}}else if(status==='reconnecting')status='idle';
   prev=cur=null;move={x:0,y:0};emit();}
  // Image d'affichage : interpolée entre les deux dernières, avatar prédit par la dernière intention non confirmée.
  function frameState(){
   if(!cur)return null;const t=now(),span=Math.max(1,at1-at0),k=prev?clamp((t-at1)/span,0,1):1,lag=clamp((t-at1)/1000,0,.25);
   const self=cur.self.dead?{...cur.self}:{...cur.self,x:cur.self.x+move.x*(cur.self.speed||0)*lag,y:cur.self.y+move.y*(cur.self.speed||0)*lag};
   return{prev,cur,t:k,self};
  }
  // Billet de reprise enregistré (onglet rouvert), lu sans effet.
  function stored(){if(!store||!RSR)return null;try{const e=JSON.parse(store.getItem(RSR.storageKey)||'null');return e&&typeof e==='object'?e:null;}catch(error){return null;}}
  return Object.freeze({join,leave,resume,stored,receive,intent,setMove,setAim,frameState,on:f=>{listeners.add(f);return()=>listeners.delete(f);},
   overview:()=>({status,notice,seat:guest?.overview().seat??null,role:ticket?.role??null,tick:guest?.overview().tick??-1,pending:guest?.overview().pending??0,frames:Boolean(cur),token:Boolean(token)})});
 }

 function install(g,doc){
  if(!g||!doc?.body||g.coopUI217||!S)return false;
  const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n;};
  const write=(n,text)=>{const v=String(text);if(n&&n.textContent!==v)n.textContent=v;};
  const defaultRelay=()=>{const h=root.location?.hostname||'127.0.0.1';return(root.location?.protocol==='https:'?'wss://':'ws://')+h+':4290';};
  const field=(label,input)=>{const l=el('label',label);l.appendChild(input);return l;};
  const input=(id,value,extra={})=>{const n=el('input');n.id=id;n.type='text';n.value=value;for(const [k,v] of Object.entries(extra))n.setAttribute(k,v);return n;};
  try{const style=el('style');style.textContent=
   '.coop217{margin:0 0 18px;padding:10px 12px;border:1px solid #6f8a86;border-left:4px solid #9fc0b8;background:rgba(16,24,25,.86);color:#eef2ea;font:12px/1.45 system-ui,sans-serif;max-width:410px}'+
   '.coop217 summary{cursor:pointer;font-weight:700;letter-spacing:.06em}.coop217 label{display:block;margin:6px 0}.coop217 input,.coop217 select{display:block;width:100%;box-sizing:border-box;margin-top:2px}'+
   '.coop217 .coop217-row{display:flex;gap:6px;margin-top:8px}.coop217 p{margin:6px 0}.coop217 .coop217-code{font:700 18px/1.2 monospace;letter-spacing:.18em;color:#e4c982}'+
   '#coop217Banner{position:absolute;z-index:24;left:50%;top:76px;transform:translateX(-50%);padding:4px 10px;border:1px solid #6f8a86;background:rgba(16,24,25,.9);color:#dff3f7;font:12px/1.4 system-ui,sans-serif;pointer-events:none}'+
   '#coop217Guest{position:fixed;inset:0;z-index:200;background:#161b17}#coop217Guest canvas{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair}'+
   '#coop217Guest .coop217-hud{position:absolute;left:12px;top:10px;right:12px;padding:6px 10px;background:rgba(16,24,25,.88);border-left:4px solid #9bd17a;color:#eef2ea;font:13px/1.45 system-ui,sans-serif}'+
   '#coop217Guest .coop217-help{position:absolute;left:12px;bottom:10px;padding:4px 10px;background:rgba(16,24,25,.8);color:#c9d3c4;font:12px/1.4 system-ui,sans-serif}'+
   '#coop217Guest .coop217-districts{position:absolute;right:12px;top:64px;width:min(280px,40vw);padding:6px 10px;background:rgba(16,24,25,.85);color:#eef2ea;font:12px/1.5 system-ui,sans-serif}'+
   '#coop217Guest .coop217-leave{position:absolute;right:12px;bottom:10px}#coop217Guest .coop217-view{position:absolute;right:210px;bottom:10px}'+
   '#coop217Guest .coop217-cross{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#f3f6ef;font:700 22px/1 monospace;pointer-events:none;text-shadow:0 0 3px #000}';
   (doc.head||doc.body).appendChild(style);}catch(error){}

  // ---- Côté invité : section du menu principal.
  const client=createClient();
  const join=el('details',undefined,'coop217');join.id='coop217Join';join.append(el('summary','COOPÉRATION · REJOINDRE UNE CITÉ'));
  join.appendChild(el('p','Un ami ouvre sa cité depuis son menu de pause et vous donne un code. Vous tenez un district à ses côtés : déplacement, visée, tir, signaux. Il garde la construction, les lois, les ordres et le stock.'));
  const relayIn=input('coop217Relay',defaultRelay(),{autocomplete:'off','aria-label':'Adresse du relais'}),codeIn=input('coop217Code','',{maxlength:'12',autocomplete:'off',autocapitalize:'characters'}),nameIn=input('coop217Name','Invité',{maxlength:'24'});
  const roleIn=el('select');roleIn.id='coop217Role';const r1=el('option','Responsable de district');r1.value='district';const r2=el('option','Chef de sortie (explorer la région, un seul à la fois)');r2.value='sortie';roleIn.append(r1,r2);
  const joinBtn=el('button','REJOINDRE');joinBtn.type='button';joinBtn.id='coop217JoinButton';
  const joinState=el('p','Non connecté.');joinState.id='coop217JoinState';joinState.setAttribute('role','status');
  join.append(field('Adresse du relais',relayIn),field('Code de la cité',codeIn),field('Votre nom',nameIn),field('Rôle',roleIn),joinBtn,joinState);
  const card=doc.querySelector?.('#mainMenu .menu-card'),footer=card?.querySelector?.('footer');
  try{if(card&&footer&&typeof card.insertBefore==='function')card.insertBefore(join,footer);else (card||doc.body).appendChild(join);}catch(error){doc.body.appendChild(join);}
  joinBtn.addEventListener('click',()=>{client.join(relayIn.value.trim(),codeIn.value,nameIn.value,roleIn.value);});

  // Vue de l'invité assis.
  const layer=el('div');layer.id='coop217Guest';layer.hidden=true;layer.setAttribute('role','application');layer.setAttribute('aria-label','Vue de la cité de l’hôte');
  const canvas=el('canvas'),hudLine=el('div',undefined,'coop217-hud'),help=el('div','ZQSD/WASD : se déplacer · souris : viser · clic : tirer · F : signal au curseur · 1–8 : tenir un district · 0 : ne plus tenir · V : changer de vue · Échap : quitter','coop217-help');
  const HELP_CITY=help.textContent,HELP_REGION='Région · ZQSD/WASD : marcher · souris : viser · clic : tirer · E (tenu) : fouiller le lieu voisin · F : signal · retour aux portes de D-17 : sac versé au dépôt · Échap : quitter';
  const list=el('div',undefined,'coop217-districts'),leaveBtn=el('button','QUITTER LA CITÉ','coop217-leave');leaveBtn.type='button';
  // C6.2 : vues 2,5D et FPS (src/coop-views218.js) ; le peintre de dessus reste la vue de repli.
  const fpsCanvas=el('canvas');fpsCanvas.id='coop217Fps';fpsCanvas.hidden=true;fpsCanvas.setAttribute('aria-label','Vue FPS depuis votre avatar ; déplacez la souris pour tourner.');
  const viewBtn=el('button','VUE : 2,5D','coop217-view');viewBtn.type='button';viewBtn.id='coop217View';const cross=el('div','+','coop217-cross');cross.hidden=true;
  hudLine.setAttribute('role','status');layer.append(canvas,fpsCanvas,cross,hudLine,list,help,viewBtn,leaveBtn);doc.body.appendChild(layer);
  const held=new Set(),mouse={x:0,y:0},VIEWS=C?.CoopViews217Rules?.views||['iso','fps','top'],VF=C?.CoopViews217Rules?.fps||{},NAMES={iso:'2,5D',fps:'FPS',top:'DESSUS'};
  let raf=0,aim=0,pitch=0,mode=VIEWS[0],viewNote='';
  const views=()=>g.coopViews218||null;
  function setView(next){if(!VIEWS.includes(next))return false;mode=next;viewNote='';write(viewBtn,'VUE : '+NAMES[mode]);if(mode!=='fps'){pitch=0;client.setMove(moveOf(held));}return true;}
  const cycleView=()=>setView(VIEWS[(VIEWS.indexOf(mode)+1)%VIEWS.length]);
  // Marche : en FPS, l'avant suit le regard ; l'intention reste une direction unitaire.
  const walk=()=>mode==='fps'&&root.DeadwallCoopViews218?.turnMove?root.DeadwallCoopViews218.turnMove(moveOf(held),aim):moveOf(held);
  const seated=()=>client.overview().status==='seated';
  const screenToWorld=()=>{const st=client.frameState();if(!st)return null;
   // C7 : en région, l'image est en mètres (échelle du peintre régional).
   if(st.cur.region){const k=Number(st.cur.scale)||12,w=canvas.clientWidth||root.innerWidth||1280,h=canvas.clientHeight||root.innerHeight||720;return{x:st.self.x+(mouse.x-w/2)/k,y:st.self.y+(mouse.y-h/2)/k};}
   if(mode==='fps'){const d=VF.pingAhead||240;return{x:st.self.x+Math.cos(aim)*d,y:st.self.y+Math.sin(aim)*d};}const w=canvas.clientWidth||root.innerWidth||1280,h=canvas.clientHeight||root.innerHeight||720;return{x:st.self.x+(mouse.x-w/2),y:st.self.y+(mouse.y-h/2)};};
  function paintNow(){
   raf=0;if(layer.hidden)return;
   const w=root.innerWidth||1280,h=root.innerHeight||720,dpr=root.devicePixelRatio||1;
   if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
   const st=client.frameState(),Vw=views();
   // C7 : chef de sortie en région — peintre régional de dessus (src/coop-sortie218.js), quelle que soit la vue choisie.
   const Sr=Sortie();
   if(st?.cur?.region&&Sr){fpsCanvas.hidden=true;canvas.hidden=false;cross.hidden=true;const ctx=canvas.getContext?.('2d');if(ctx){ctx.setTransform?.(dpr,0,0,dpr,0,0);try{Sr.paint(ctx,{...st,width:w,height:h,aim});}catch(error){}}
    const o=client.overview();write(hudLine,(o.status==='seated'?'':o.notice+' · ')+Sr.hud(st.cur));write(help,HELP_REGION);list.hidden=true;
    if(typeof root.requestAnimationFrame==='function')raf=root.requestAnimationFrame(paintNow);return;}
   list.hidden=false;write(help,HELP_CITY);
   // FPS : peintre WebGL de la citadelle ; sans WebGL, retour à la vue de dessus avec un avis.
   let shown=mode;
   if(mode==='fps'){if(!st||(Vw&&Vw.fps(fpsCanvas,st,{aim,pitch})))shown='fps';else{shown='top';if(!Vw||Vw.webgl?.()===false){mode='top';write(viewBtn,'VUE : '+NAMES.top);viewNote='WebGL indisponible : vue de dessus.';}}}
   fpsCanvas.hidden=shown!=='fps';canvas.hidden=shown==='fps';cross.hidden=shown!=='fps';
   if(shown!=='fps'){
    const ctx=canvas.getContext?.('2d');
    if(ctx){ctx.setTransform?.(dpr,0,0,dpr,0,0);let done=false;
     if(st&&shown==='iso'&&Vw){try{done=Vw.iso(ctx,st,{width:w,height:h,dpr,aim});}catch(error){done=false;}if(!done){mode='top';write(viewBtn,'VUE : '+NAMES.top);viewNote='Vue 2,5D indisponible : vue de dessus.';}ctx.setTransform?.(dpr,0,0,dpr,0,0);}
     if(!done){if(st)paint(ctx,{...st,width:w,height:h,aim,solids:Vw?.surroundings?.(st.cur)?.solids,built:Vw?.built?.(st.cur)});else{ctx.fillStyle='#161b17';ctx.fillRect(0,0,w,h);}}}
   }
   const o=client.overview();write(hudLine,(o.status==='seated'?'':o.notice+' · ')+hud(st?.cur,o.notice)+(viewNote?' · '+viewNote:'')+(st?.cur?.relief&&mode!=='top'&&Vw?.reliefReady?.(st.cur)===false?(st.cur.town&&!st.cur.town.text?' · Relevé de la cité en cours de réception : '+st.cur.town.parts.filter(q=>q!==null).length+' sur '+st.cur.town.parts.length:' · Relief de l’hôte illisible : sol montré plat'):''));
   const ds=st?.cur?.districts||[],key=ds.map(d=>d.join('|')).join(';')+'#'+(st?.cur?.self?.district||'');
   if(list.dataset.key!==key){list.dataset.key=key;list.replaceChildren(el('strong','DISTRICTS'));if(!ds.length)list.appendChild(el('div','Aucune enceinte fermée autour du centre.'));ds.slice(0,8).forEach((d,i)=>list.appendChild(el('div',(i+1)+' · '+d[1]+(d[2]?'':' (ouverte)')+(d[3]?' · infecté':'')+(st.cur.self.district===d[0]?' · TENU':''))));}
   if(typeof root.requestAnimationFrame==='function')raf=root.requestAnimationFrame(paintNow);
  }
  function show(on){
   layer.hidden=!on;
   if(on&&!raf&&typeof root.requestAnimationFrame==='function')raf=root.requestAnimationFrame(paintNow);
   if(!on){held.clear();if(raf&&typeof root.cancelAnimationFrame==='function')root.cancelAnimationFrame(raf);raf=0;}
  }
  // C8 : pendant une reprise, la dernière image reste affichée avec l'avis de reconnexion.
  client.on(()=>{const o=client.overview(),on=o.status==='seated'||o.status==='reconnecting';write(joinState,o.notice||'Non connecté.');show(on);if(!on&&!layer.hidden)show(false);});
  const key=(down,event)=>{
   if(!seated()||layer.hidden)return;
   event.stopImmediatePropagation?.();
   if(event.target?.closest?.('input, select, textarea'))return;
   if(down&&event.code==='Escape'){event.preventDefault?.();client.leave();return;}
   if(down&&event.code==='KeyV'&&!event.repeat){cycleView();return;}
   // C7 : E tenu = fouiller (chef de sortie seulement ; refusé localement pour un autre rôle).
   if(event.code==='KeyE'&&!event.repeat&&client.overview().role==='sortie'){event.preventDefault?.();client.intent('search',{on:down});return;}
   if(down&&event.code==='KeyF'&&!event.repeat){const at=screenToWorld();if(at)client.intent('ping',{x:Math.round(at.x),y:Math.round(at.y)});return;}
   if(down&&/^Digit[0-8]$/.test(event.code)&&!event.repeat){const n=Number(event.code.slice(5)),ds=client.frameState()?.cur?.districts||[];client.intent('hold',{district:n===0?null:ds[n-1]?.[0]??null});return;}
   const all=[...KEYS.up,...KEYS.down,...KEYS.left,...KEYS.right];
   if(!all.includes(event.code))return;event.preventDefault?.();
   if(down)held.add(event.code);else held.delete(event.code);client.setMove(walk());
  };
  root.addEventListener?.('keydown',e=>key(true,e),true);root.addEventListener?.('keyup',e=>key(false,e),true);
  root.addEventListener?.('blur',()=>{if(seated()){held.clear();client.setMove({x:0,y:0});client.intent('fire',{on:false});}});
  // FPS : la souris tourne le regard (déplacement relatif) ; le tangage n'est que d'affichage.
  fpsCanvas.addEventListener('mousemove',e=>{const dx=Number(e.movementX)||0,dy=Number(e.movementY)||0;if(!dx&&!dy||Math.max(Math.abs(dx),Math.abs(dy))>(root.innerWidth||1280)/2)return;aim=Math.atan2(Math.sin(aim+dx*(VF.turn||.0045)),Math.cos(aim+dx*(VF.turn||.0045)));pitch=Math.max(-(VF.pitchLimit||.6),Math.min(VF.pitchLimit||.6,pitch-dy*(VF.pitch||.004)));client.setAim(aim);if(held.size)client.setMove(walk());});
  fpsCanvas.addEventListener('mousedown',e=>{if(e.button===0)client.intent('fire',{on:true});else if(e.button===2){e.preventDefault?.();const at=screenToWorld();if(at)client.intent('ping',{x:Math.round(at.x),y:Math.round(at.y)});}});
  fpsCanvas.addEventListener('contextmenu',e=>e.preventDefault?.());
  viewBtn.addEventListener('click',()=>cycleView());
  canvas.addEventListener('mousemove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;const w=canvas.clientWidth||root.innerWidth||1280,h=canvas.clientHeight||root.innerHeight||720;aim=Math.atan2(mouse.y-h/2,mouse.x-w/2);client.setAim(aim);});
  canvas.addEventListener('mousedown',e=>{if(e.button===0)client.intent('fire',{on:true});else if(e.button===2){e.preventDefault?.();const at=screenToWorld();if(at)client.intent('ping',{x:Math.round(at.x),y:Math.round(at.y)});}});
  canvas.addEventListener('contextmenu',e=>e.preventDefault?.());
  root.addEventListener?.('mouseup',e=>{if(seated()&&e.button===0)client.intent('fire',{on:false});});
  leaveBtn.addEventListener('click',()=>client.leave());

  // ---- Côté hôte : section du menu de pause et bandeau.
  const hostBox=el('section',undefined,'coop217');hostBox.id='coop217Host';
  hostBox.append(el('strong','COOPÉRATION · OUVRIR MA CITÉ'));
  const hostRelay=input('coop217HostRelay',defaultRelay(),{autocomplete:'off'}),hostCode=el('p','','coop217-code');hostCode.id='coop217HostCode';
  const hostState=el('p','Cité fermée. Un invité tient un district ; tant qu’il est assis, le temps ne s’arrête pas.');hostState.id='coop217HostState';hostState.setAttribute('role','status');
  const hostGuests=el('p','');hostGuests.id='coop217HostGuests';
  const openBtn=el('button','OUVRIR MA CITÉ');openBtn.type='button';openBtn.id='coop217OpenButton';const closeBtn=el('button','FERMER LA CITÉ');closeBtn.type='button';closeBtn.id='coop217CloseButton';
  const row=el('div',undefined,'coop217-row');row.append(openBtn,closeBtn);
  hostBox.append(field('Adresse du relais',hostRelay),row,hostCode,hostState,hostGuests);
  const pauseCard=doc.querySelector?.('#pauseMenu .modal-card');try{(pauseCard||doc.body).appendChild(hostBox);}catch(error){}
  const banner=el('div');banner.id='coop217Banner';banner.hidden=true;banner.setAttribute('role','status');
  try{(doc.getElementById?.('gameContainer')||doc.getElementById?.('hud')||doc.body).appendChild(banner);}catch(error){doc.body.appendChild(banner);}
  openBtn.addEventListener('click',()=>{const r=g.coopHost217?.open({url:hostRelay.value.trim()});if(r&&!r.ok)write(hostState,r.reason);refreshHost();});
  closeBtn.addEventListener('click',()=>{g.coopHost217?.close();refreshHost();});
  function refreshHost(){
   const o=g.coopHost217?.overview?.();if(!o){hostBox.hidden=true;return;}
   const open=o.status==='open'||o.status==='opening';
   openBtn.disabled=open||g.state!=='playing';closeBtn.disabled=!open;
   write(hostCode,open?o.code:'');write(hostState,o.notice||'Cité fermée.');
   write(hostGuests,o.guests.length?o.guests.map(x=>'Siège '+x.seat+' · '+x.name+(x.dead?' (à terre)':'')+(x.districtName?' · tient '+x.districtName.toLowerCase():'')).join(' — '):open?'Aucun invité pour l’instant : la pause reste possible.':'');
   banner.hidden=!open||g.state!=='playing';
   write(banner,'CITÉ OUVERTE · CODE '+o.code+' · '+o.guests.length+' invité'+(o.guests.length>1?'s':'')+(o.live?' · le temps ne s’arrête pas':''));
  }
  const updateUI=g.updateUI;
  if(typeof updateUI==='function')g.updateUI=function(...args){const result=updateUI.apply(this,args);try{refreshHost();}catch(error){}return result;};
  const togglePause=g.togglePause;
  if(typeof togglePause==='function')g.togglePause=function(...args){const result=togglePause.apply(this,args);try{refreshHost();}catch(error){}return result;};
  refreshHost();
  // C8 : onglet rouvert avant la fin du délai de grâce : reprise automatique du siège enregistré.
  try{const e=client.stored();if(e)client.resume(e);}catch(error){}
  g.coopUI217=Object.freeze({client,refresh:refreshHost,view:()=>mode,setView,paint:ctx=>{const st=client.frameState();return st?paint(ctx,{...st,width:ctx.canvas?.width||1280,height:ctx.canvas?.height||720}):false;}});
  return true;
 }
 return Object.freeze({install,createClient,paint,decode,hud,moveOf,blend});
});
