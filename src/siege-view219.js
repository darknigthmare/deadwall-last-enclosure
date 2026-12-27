// Ce que l'on voit du siège (docs/GAME_BIBLE.md §8.1, §8.6) : franchissement d'un mur par la rampe, engouffrement dans une
// brèche, amas, feux, fissures et dépouilles en vue de citadelle.
// Présentation seule : ce module lit les positions, les amas, les brèches et les corps réels. Il ne crée ni infecté, ni
// stock, ni dégât, ni tirage de simulation, et rien n'entre dans la sauvegarde. Le temps lu est celui du jeu (`elapsed`).
// La hauteur de simulation (`vertical175.enemyPose`) n'est jamais modifiée : la pose rendue ici s'y ajoute au dessin.
(function(root,factory){
 const api=factory(root);
 root.DeadwallSiegeView219=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root.document){
  const mount=()=>root.setTimeout(()=>{if(root.DEADWALL)api.install(root.DEADWALL);},0);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
})(globalThis,function(root){
 'use strict';
 const lib=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=lib('DeadwallCore','./core.js'),K=C.SiegeView219Rules,TILE=C.TILE,VR=C.VerticalCitadel175,LIFT=VR.projectedHeight;
 const Heaps=()=>lib('DeadwallCorpseHeaps217','./corpse-heaps217.js'),Tactics=()=>lib('DeadwallTactics','./tactics.js'),Field=()=>lib('DeadwallBattlefield','./battlefield.js');
 const clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
 const OUT=Object.freeze({north:[0,-1],south:[0,1],west:[-1,0],east:[1,0]});
 const agile=e=>e.kind==='runner'||e.kind==='crawler';
 // Hachage entier : la place d'un gravat ou d'un corps ne change jamais, sans tirage.
 function hash(id,index,salt){let h=Math.imul((id|0)+1,0x9e3779b1)^Math.imul(index+1,0x85ebca6b);h^=h>>>13;h=Math.imul(h^(salt*31+7),0xc2b2ae35);h^=h>>>16;h=Math.imul(h,0x27d4eb2f);h^=h>>>15;return(h>>>0)/4294967296;}
 const time=g=>Number(g.elapsed)||0,still=g=>Boolean(g.settings?.reducedMotion),low=g=>g.settings?.quality==='low';
 const attempt=(fn,fallback)=>{try{return fn()??fallback;}catch(error){return fallback;}};

 // ---- Relevé des amas et des brèches, refait au plus toutes les `refresh` secondes de jeu.
 const surveys=new WeakMap();
 const heightOf=b=>attempt(()=>C.CityGeometry202.structureHeight(b.def,b.geometryVersion202??0),VR.structureHeight);
 // Entrant réel : un infecté que l'on a vu avancer vers l'intérieur, dans l'axe de l'ouverture, entre deux relevés. Sa seule
 // présence ne prouve rien : une reprise de sauvegarde rend les brèches encore ouvertes et les infectés arrêtés autour.
 // Le souvenir (position, heure de jeu) suit l'entité vivante : après un chargement, il est vide et tout se revoit à zéro.
 const marks=new WeakMap();
 function advance(e,now){
  const m=marks.get(e),dt=m?now-m.at:0;if(m&&dt===0)return m;
  const q={x:e.x,y:e.y,at:now,vx:0,vy:0,until:-1,side:null};if(m&&dt>0&&dt<=K.breach.forget){q.vx=(e.x-m.x)/dt;q.vy=(e.y-m.y)/dt;if(m.until>now){q.until=m.until;q.side=m.side;}}
  marks.set(e,q);return q;
 }
 // Couloir d'entrée : à portée de l'ouverture, et d'autant plus près de son axe qu'on en est proche.
 function lane(o,e){
  const R=K.breach.reach;if(!(e.x>o.x-R&&e.x<o.x+o.w+R&&e.y>o.y-R&&e.y<o.y+o.h+R))return false;
  const across=o.side==='west'||o.side==='east',dx=Math.max(o.x-e.x,0,e.x-o.x-o.w),dy=Math.max(o.y-e.y,0,e.y-o.y-o.h);return(across?dy<=dx+K.breach.lane:dx<=dy+K.breach.lane);
 }
 // Une masse agrégée (src/horde-mass219.js) compte pour la part de sa bande qui touche l'ouverture, si l'on y entre vraiment.
 function crowd(g,o,now){
  const R=K.breach.reach,[nx,ny]=OUT[o.side]||[0,-1];let n=0;
  for(const e of g.zombies||[])if(!e.dead&&!(e.health<=0)&&lane(o,e)){const m=advance(e,now);if(-(m.vx*nx+m.vy*ny)>=K.breach.pace){m.until=now+K.breach.hold;m.side=o.side;}if(m.until>now&&m.side===o.side)n++;}
  if(n)for(const m of attempt(()=>g.hordeMass219?.masses?.(),[])){const ox=Math.min(m.left+m.w,o.x+o.w+R)-Math.max(m.left,o.x-R),oy=Math.min(m.top+m.h,o.y+o.h+R)-Math.max(m.top,o.y-R);if(ox>0&&oy>0&&m.w>0&&m.h>0)n+=Math.round(m.count*Math.min(1,ox*oy/(m.w*m.h)));}
  return n;
 }
 // Ouvrages voisins tombés un à un : une seule ouverture à l'œil, donc un seul flux.
 function openings(list){
  const out=[];
  for(const {id,side,cells:c,count} of [...list].sort((a,b)=>a.cells.x-b.cells.x||a.cells.y-b.cells.y)){
   const q={id,side,x:c.x*TILE,y:c.y*TILE,w:c.width*TILE,h:c.height*TILE,count},near=out.find(o=>o.side===side&&(o.y===q.y&&o.h===q.h&&o.x+o.w===q.x||o.x===q.x&&o.w===q.w&&o.y+o.h===q.y));
   if(!near){out.push(q);continue;}if(count!==undefined)near.count=Math.max(near.count||0,count);
   if(near.y===q.y&&near.h===q.h)near.w+=q.w;else near.h+=q.h;
  }
  return out;
 }
 function survey(g){
  const now=time(g),old=surveys.get(g);if(old&&old.world===g.world&&now>=old.at&&now-old.at<K.refresh)return old;
  const L=Heaps(),core=attempt(()=>g.core(),null),cells=new Map(),heaps=core&&L?attempt(()=>L.heaps(g),[]):[];
  for(const heap of heaps){
   if(heap.ratio<K.climb.minRatio)continue;
   const b=g.world.buildings.get(heap.id),reach=L.reach(heap)*K.climb.apron,item={heap,b,reach,height:heightOf(b)*Math.min(1,heap.ratio)},[nx,ny]=OUT[heap.side];
   const x0=heap.left+Math.min(0,nx*reach),x1=heap.right+Math.max(0,nx*reach),y0=heap.top+Math.min(0,ny*reach),y1=heap.bottom+Math.max(0,ny*reach);
   for(let y=Math.floor(y0/TILE);y*TILE<y1;y++)for(let x=Math.floor(x0/TILE);x*TILE<x1;x++){const k=x+':'+y,q=cells.get(k);if(q)q.push(item);else cells.set(k,[item]);}
  }
  const breaches=openings(attempt(()=>g.fallbackOrder.breachList(),[])).slice(0,K.breach.max).map(o=>{const told=Number.isFinite(o.count),count=told?o.count:crowd(g,o,now);return{...o,told,count,flow:Math.min(1,count/K.breach.full)};});
  const next={world:g.world,at:now,core,cells,heaps,breaches};surveys.set(g,next);return next;
 }

 // Foyer d'un amas (mêmes bandes que src/corpse-chain217.js), pour une image qui ne porte que le mur et sa charge.
 function hearth(core,b,load){
  const side=Field().direction(core,b),[nx,ny]=OUT[side],d=C.CorpseChain217Rules.heapFire.depth,q={left:b.left,right:b.right,top:b.top,bottom:b.bottom};
  if(ny<0){q.bottom=b.top;q.top=b.top-d;}else if(ny>0){q.top=b.bottom;q.bottom=b.bottom+d;}else if(nx<0){q.right=b.left;q.left=b.left-d;}else{q.left=b.right;q.right=b.right+d;}
  return{id:b.id,side,flat:nx===0,...q,x:(q.left+q.right)/2,y:(q.top+q.bottom)/2,load,age:0,light:0};
 }

 // ---- Franchissement. `pose` rend la hauteur ajoutée (m), l'inclinaison (rad) et le sens de passage, ou `null` au sol.
 // Phases : « rampe » (sur l'amas), « crete » (sur le mur), « chute » (derrière lui), « releve » (à terre, se redresse).
 const memory=new WeakMap();
 function wallUnder(g,e){
  if(!agile(e))return null;const b=attempt(()=>g.world.atCell(Math.floor(e.x/TILE),Math.floor(e.y/TILE)),null);
  if(!b?.def?.wall||b.dead||!b.completed||VR.bases[b.type]||Tactics()?.openGate(b))return null;return b;
 }
 function pose(g,e){
  if(!g?.world||!e||e.dead)return null;
  const S=survey(g);if(!S.core)return null;
  const now=time(g),L=K.climb.lean;let ramp=null;
  for(const item of S.cells.get(Math.floor(e.x/TILE)+':'+Math.floor(e.y/TILE))||[]){
   const h=item.heap,flat=h.side==='north'||h.side==='south',d=h.side==='north'?h.top-e.y:h.side==='south'?e.y-h.bottom:h.side==='west'?h.left-e.x:e.x-h.right;
   if(d<0||d>item.reach||(flat?e.x<h.left||e.x>h.right:e.y<h.top||e.y>h.bottom))continue;
   const z=item.height*(1-d/item.reach);if(!ramp||z>ramp.z)ramp={z,item};
  }
  const b=wallUnder(g,e),mem=memory.get(e);
  if(b){
   const side=Field().direction(S.core,b),[nx,ny]=OUT[side],H=heightOf(b),item=S.heaps.find(h=>h.id===b.id),foot=H*Math.min(1,item?.ratio||0);
   const f=clamp(side==='north'?(e.y-b.top)/(b.bottom-b.top):side==='south'?(b.bottom-e.y)/(b.bottom-b.top):side==='west'?(e.x-b.left)/(b.right-b.left):(b.right-e.x)/(b.right-b.left),0,1);
   const z=foot+(H-foot)*smooth(f/.3);
   memory.set(e,{x:nx,y:ny,H,wall:b,seen:now,left:null,low:0});
   return{phase:'crete',z,lean:L.ramp+(L.crest-L.ramp)*smooth((f-.35)/.65),dx:-nx,dy:-ny,wall:b,squash:0};
  }
  // La chute suit l'heure du jeu : un infecté arrêté au pied du mur ne reste jamais suspendu.
  if(mem&&now>=mem.seen&&(mem.left!==null||now-mem.seen<=K.climb.forget)){
   if(mem.left===null)mem.left=mem.seen;const t=now-mem.left,drop=K.climb.drop;
   if(t<drop){const k=t/drop,z=Math.max(mem.H*(1-k*k),ramp?ramp.z:0);return{phase:'chute',z,lean:k<.7?L.crest+(L.fall-L.crest)*k/.7:L.fall*(1-(k-.7)/.3*.45),dx:-mem.x,dy:-mem.y,wall:mem.wall,squash:0};}
   if(t<drop+K.climb.rise){const k=(t-drop)/K.climb.rise;return{phase:'releve',z:ramp?ramp.z:0,lean:L.fall*.55*(1-k),dx:-mem.x,dy:-mem.y,wall:mem.wall,squash:.34*(1-k)};}
   memory.delete(e);
  }else if(mem)memory.delete(e);
  if(!ramp)return null;
  const [nx,ny]=OUT[ramp.item.heap.side];
  return{phase:'rampe',z:ramp.z,lean:L.ramp*Math.min(1,ramp.z/2),dx:-nx,dy:-ny,wall:ramp.item.b,squash:0};
 }
 // Infecté pris dans le flux d'une brèche : penché dans son sens de marche, d'autant plus que la presse est forte.
 function press(g,e){
  const S=survey(g),m=marks.get(e);
  // Chez l'invité (`told`), le compte vient de l'hôte et seul le couloir désigne ceux qui entrent.
  for(const o of S.breaches)if(o.count>2&&lane(o,e)&&(o.told||m&&m.until>S.at&&m.side===o.side))
   return{phase:'flux',z:0,lean:K.breach.lean*(.35+.65*o.flow)*(still(g)?1:.8+.2*Math.sin(time(g)*6+e.id)),dx:Math.cos(e.facing||0),dy:Math.sin(e.facing||0),wall:null,squash:0};
  return null;
 }
 // Grimpeur de citadelle : sa hauteur vient déjà de la simulation ; seule sa bascule est ajoutée.
 function scale(g,e){
  const p=attempt(()=>g.vertical175.enemyPose(e),null);if(!(p?.z>0))return null;const fall=p.stage==='fall';
  return{phase:fall?'chute':p.stage==='climb'?'escalade':'palier',z:0,base:p.z,lean:fall?K.climb.lean.fall:p.stage==='climb'?K.climb.lean.ramp*.8:0,dx:Math.cos(e.facing||0),dy:Math.sin(e.facing||0),wall:null,squash:0};
 }
 const look=(g,e)=>scale(g,e)||pose(g,e)||(survey(g).breaches.length?press(g,e):null);

 // Dessin 2,5D : le peintre d'origine est appelé tel quel, sous une transformation bornée à cet infecté.
 function drawActor(ctx,g,e,draw){
  const p=attempt(()=>look(g,e),null);if(!p)return draw();
  const lift=(p.z+(p.base||0))*LIFT,side=(p.dx+Math.abs(p.dy)*(p.wall?.55:0)*(e.id%2?1:-1))*p.lean,deep=Math.abs(p.dy)*p.lean;
  if(p.phase==='chute'&&p.wall){const k=clamp(1-p.z/Math.max(.1,heightOf(p.wall)),.25,1);ctx.save();ctx.fillStyle='rgba(8,7,6,'+(.42*k).toFixed(2)+')';ctx.beginPath();ctx.ellipse(e.x,e.y+7,13*k,5.5*k,0,0,Math.PI*2);ctx.fill();ctx.restore();}
  // Ombre d'appui sur l'amas ou la crête : elle détache le corps debout de ceux qu'il piétine.
  if(p.wall&&(p.phase==='crete'||p.phase==='rampe')&&p.z>.5){ctx.save();ctx.fillStyle='rgba(8,7,6,.55)';ctx.beginPath();ctx.ellipse(e.x,e.y+7-lift,14,6,0,0,Math.PI*2);ctx.fill();ctx.restore();}
  ctx.save();
  try{
   // Pivot aux pieds sur l'appui, au bassin en l'air ; un passage nord-sud se lit par le raccourci du corps.
   const air=p.phase==='chute'?10:0,y=e.y+6-air;
   ctx.translate(e.x,y-lift);ctx.rotate(side);ctx.scale(1+p.squash*.3,1-Math.min(.3,deep*.24)-p.squash);if(p.dy>0&&air)ctx.transform(1,0,0,1,0,deep*3);ctx.translate(-e.x,-y+(p.base||0)*LIFT);
   return draw();
  }finally{ctx.restore();}
 }
 // Profondeur : sur le mur et en l'air, le corps passe devant l'ouvrage qu'il enjambe.
 function depth(g,e){const p=attempt(()=>pose(g,e),null);return p&&(p.phase==='crete'||p.phase==='chute')?p.wall.bottom+(p.dx?TILE:0)+.05:null;}

 // ---- Engouffrement, vue 2,5D. Gravats et terre battue au sol ; poussière et éclats devant les corps.
 function drawBreachGround(ctx,g){
  const S=survey(g);
  for(const o of S.breaches){
   const flat=o.h<=o.w&&o.side!=='west'&&o.side!=='east',[nx,ny]=OUT[o.side]||[0,-1],cells=Math.max(1,Math.round((flat?o.w:o.h)/TILE)),cx=o.x+o.w/2,cy=o.y+o.h/2;
   // Traînée du passage : elle s'allonge et s'assombrit avec le flux, vers l'intérieur.
   ctx.save();
   const rx=flat?o.w/2+14:o.w/2+30+34*o.flow,ry=flat?o.h/2+30+34*o.flow:o.h/2+14;
   ctx.translate(cx-nx*(8+18*o.flow),cy-ny*(8+18*o.flow));ctx.scale(rx,ry);
   const mud=ctx.createRadialGradient?.(0,0,.1,0,0,1);if(mud){const a=.34+.3*o.flow;mud.addColorStop(0,'rgba(34,25,18,'+a.toFixed(2)+')');mud.addColorStop(.6,'rgba(38,28,21,'+(a*.6).toFixed(2)+')');mud.addColorStop(1,'rgba(38,28,21,0)');ctx.fillStyle=mud;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();}
   ctx.restore();ctx.save();
   for(let c=0;c<cells;c++)for(let i=0;i<K.breach.rubble;i++){
    const n=c*K.breach.rubble+i,a=((c+hash(o.id,n,1))/cells)*(flat?o.w:o.h),q=(hash(o.id,n,2)-.5)*54,x=flat?o.x+a:cx+q,y=flat?cy+q:o.y+a,r=2.2+hash(o.id,n,3)*5,t=hash(o.id,n,4)*Math.PI;
    ctx.save();ctx.translate(x,y);ctx.rotate(t);
    ctx.fillStyle='rgba(10,8,7,.5)';ctx.fillRect(-r+1,-r*.5+2,r*2,r*1.1);
    ctx.fillStyle=['#6b6456','#57503f','#7d7563','#4b4438'][(hash(o.id,n,5)*4)|0];ctx.fillRect(-r,-r*.55,r*2,r*1.1);ctx.fillStyle='rgba(220,208,176,.2)';ctx.fillRect(-r,-r*.55,r*2,1.2);
    ctx.restore();
   }
   ctx.restore();
  }
 }
 function drawBreachAir(ctx,g,o){
  if(!o.count)return 0;
  const t=still(g)?1.7:time(g),light=low(g),[nx,ny]=OUT[o.side]||[0,-1],wide=clamp(Math.max(o.w,o.h)/TILE/2,1,3),puffs=Math.ceil((light?K.breach.dustLow:K.breach.dust)*o.flow*wide),grit=Math.ceil((light?K.breach.gritLow:K.breach.grit)*o.flow);
  ctx.save();
  // Poussière rasante : soulevée par le passage, poussée vers l'intérieur, jamais assez dense pour cacher les corps.
  for(let i=0;i<puffs;i++){
   const k=((t*(.34+hash(o.id,i,11)*.2)+hash(o.id,i,12))%1+1)%1,along=hash(o.id,i,13),x=o.x+o.w*along-nx*(k*80-26),y=o.y+o.h*(nx?along:.5)-ny*(k*80-26)-k*15+(hash(o.id,i,14)-.5)*26,r=9+k*22;
   const a=.3*Math.sin(Math.PI*k)*(.5+.5*o.flow),haze=ctx.createRadialGradient?.(x,y,0,x,y,r*1.3);if(!haze)break;
   haze.addColorStop(0,'rgba(150,136,110,'+a.toFixed(3)+')');haze.addColorStop(.55,'rgba(140,126,102,'+(a*.55).toFixed(3)+')');haze.addColorStop(1,'rgba(130,118,96,0)');ctx.fillStyle=haze;ctx.beginPath();ctx.arc(x,y,r*1.3,0,Math.PI*2);ctx.fill();
  }
  // Éclats piétinés : courts arcs au ras des jambes.
  for(let i=0;i<grit;i++){
   const k=((t*(.9+hash(o.id,i,21)*.6)+hash(o.id,i,22))%1+1)%1,a=hash(o.id,i,23),x=o.x+o.w*a-nx*k*26+(hash(o.id,i,24)-.5)*20*k,y=o.y+o.h*(nx?a:hash(o.id,i,25))-ny*k*26-Math.sin(Math.PI*k)*(6+hash(o.id,i,26)*9),s=1.2+hash(o.id,i,27)*1.8;
   ctx.fillStyle=i%3?'rgba(66,57,45,.9)':'rgba(128,117,96,.9)';ctx.fillRect(x-s/2,y-s/2,s,s);
  }
  ctx.restore();return puffs+grit;
 }
 // Mur frappé (`underAttack`, demi-seconde après chaque coup reçu) : bouffées et éclats au pied de sa face extérieure.
 function drawHit(ctx,g,b,side){
  const Q=K.hit,light=low(g),t=still(g)?.3:time(g),[nx,ny]=OUT[side]||[0,-1],w=b.right-b.left,h=b.bottom-b.top,power=clamp(b.underAttack*2,.3,1),puffs=light?Q.countLow:Q.count;
  ctx.save();
  for(let i=0;i<puffs;i++){
   const k=((t/Q.life+hash(b.id,i,81))%1+1)%1,a=.1+.8*hash(b.id,i,82),x=b.x+nx*w/2+(nx?0:(a-.5)*w)+nx*(4+k*16),y=b.y+ny*h/2+(ny?0:(a-.5)*h)+ny*(4+k*16)-k*12,r=6+k*15,o=.5*power*Math.sin(Math.PI*Math.min(1,k+.12)),haze=ctx.createRadialGradient?.(x,y,0,x,y,r);if(!haze)break;
   haze.addColorStop(0,'rgba(178,163,136,'+Math.max(0,o).toFixed(3)+')');haze.addColorStop(1,'rgba(160,146,120,0)');ctx.fillStyle=haze;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  }
  for(let i=0,n=light?Q.gritLow:Q.grit;i<n;i++){
   const k=((t*1.7+hash(b.id,i,83))%1+1)%1,a=.1+.8*hash(b.id,i,84),x=b.x+nx*(w/2+k*22)+(nx?0:(a-.5)*w),y=b.y+ny*(h/2+k*22)+(ny?0:(a-.5)*h)-Math.sin(Math.PI*k)*(7+hash(b.id,i,85)*8),s=1.4+hash(b.id,i,86)*1.8;
   ctx.fillStyle=i%2?'rgba(92,82,66,.9)':'rgba(150,138,114,.9)';ctx.fillRect(x-s/2,y-s/2,s,s);
  }
  ctx.restore();return puffs;
 }
 const seen=(o,v)=>!v||o.x+o.w+70>=v.left&&o.x-70<=v.right&&o.y+o.h+70>=v.top&&o.y-70<=v.bottom;
 // Entrées de la file de profondeur : le voile passe juste devant la première ligne des corps qui franchissent l'ouverture.
 // Motifs ronds du feu, peints une seule fois puis étirés : une langue ne coûte qu'une copie d'image.
 let motifs=null;
 function sprites(){
  if(motifs)return motifs;const doc=root.document;if(!doc?.createElement)return null;
  const make=stops=>{const c=doc.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),q=x.createRadialGradient(32,32,0,32,32,32);for(const [o,color]of stops)q.addColorStop(o,color);x.fillStyle=q;x.fillRect(0,0,64,64);return c;};
  return motifs=attempt(()=>({hot:make([[0,'rgba(255,196,104,1)'],[.4,'rgba(244,116,28,.8)'],[1,'rgba(210,58,10,0)']]),cool:make([[0,'rgba(255,150,52,1)'],[.5,'rgba(222,72,18,.62)'],[1,'rgba(120,20,4,0)']]),
   smoke:make([[0,'rgba(74,66,59,1)'],[.55,'rgba(66,61,57,.6)'],[1,'rgba(58,54,50,0)']]),glow:make([[0,'rgba(255,128,38,1)'],[1,'rgba(190,60,10,0)']])}),null);
 }
 // Bâtiment en feu, vue de cité. `f` : foyer du moteur (chaleur 0 à 100), `at` : heure lue. Fumée derrière, lueur au sol, langues de
 // feu montantes qui s'affinent et rougissent, braises. Sans page (tests), rend faux : l'appelant garde son dessin.
 // `label` faux : amas ou bûcher en feu, sans chiffre de chaleur.
 function drawBlaze(ctx,g,b,f,at,label=true){
  const Q=K.blaze,light=low(g),t=still(g)?.4:Number(at)||0,w=Math.min(Q.maxWidth,b.right-b.left),h=Math.min(Q.maxWidth,b.bottom-b.top),power=clamp(f.heat/100,.15,1),cx=(b.left+b.right)/2,cy=(b.top+b.bottom)/2;
  const wind=attempt(()=>lib('DeadwallAtmosphere219','./atmosphere219.js').read(g).wind,35)*Q.wind,frac=v=>(v%1+1)%1;
  const M=sprites();if(!M||!ctx.drawImage)return false;
  const puff=(x,y,r,image,alpha,sx=1,sy=1)=>{ctx.globalAlpha=clamp(alpha,0,1);ctx.drawImage(image,x-r*sx,y-r*sy,r*sx*2,r*sy*2);};
  const smoke=(count,salt,alpha)=>{for(let i=0;i<count;i++){
   const k=frac(t/Q.smokeLife+hash(b.id,i,salt)),x=cx+(hash(b.id,i,salt+1)-.5)*w*.6+wind*k*k+Math.sin(t*.5+i*2.1)*6*k,y=cy-h*.2-k*Q.smokeRise*(.6+power*.4),r=(9+k*30)*(.7+power*.4),o=alpha*power*Math.sin(Math.PI*Math.min(1,k*.9+.08));
   puff(x,y,r,M.smoke,o);}};
  ctx.save();
  smoke(light?Q.smokeLow:Q.smoke,91,.85);
  ctx.globalCompositeOperation='lighter';
  const flick=.86+.14*Math.sin(t*9.7+b.id)*Math.sin(t*6.1+b.id*2);
  puff(cx,cy+h*.12,w*.95,M.glow,.34*power*flick,1,.62);
  const n=Math.max(4,Math.round((light?Q.flamesLow:Q.flames)*(.45+.55*power)*Math.min(1.4,w/80)));
  for(let i=0;i<n;i++){
   const life=Q.life*(.75+.5*hash(b.id,i,95)),k=frac(t/life+hash(b.id,i,96)),a=hash(b.id,i,97)-.5,lift=(34+58*power)*(.55+.75*hash(b.id,i,98))*(1-Math.abs(a)*.7);
   const x=cx+a*w*.82*(1-k*.3)+wind*.35*k*k+Math.sin(t*6+i*1.7)*3.2*k,y=cy+h*(.06-.42*hash(b.id,i,99))-k*lift,r=(6.5+6.5*power)*(1-k*.7)*Math.min(1,.45+k*3),o=.46*Math.min(1,k*5)*(1-k)**.7;
   puff(x,y,r,k<.34?M.hot:M.cool,o,.62,1.9);
  }
  ctx.globalAlpha=1;
  for(let i=0,e=light?Q.embersLow:Q.embers;i<e;i++){
   const k=frac(t/2.3+hash(b.id,i,101)),x=cx+(hash(b.id,i,102)-.5)*w*.7+wind*.8*k*k+Math.sin(t*3+i*4)*5*k,y=cy-k*(58+44*power)*(.6+.6*hash(b.id,i,103)),o=(1-k)*power;
   ctx.fillStyle='rgba(255,'+Math.round(170-80*k)+',70,'+o.toFixed(3)+')';ctx.fillRect(x-.8,y-.8,1.6,1.6);
  }
  ctx.globalCompositeOperation='source-over';
  smoke(light?1:3,111,.3);ctx.globalAlpha=1;
  // Chaleur du foyer, sous le bâtiment : lisible sans couvrir les flammes.
  if(label){ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(16,14,12,.85)';ctx.fillStyle='#ffd9a0';const text='FEU · '+Math.ceil(f.heat);ctx.strokeText?.(text,cx,b.bottom+11);ctx.fillText(text,cx,b.bottom+11);}
  ctx.restore();return true;
 }
 function airEntries(g,v){
  const S=survey(g),out=S.breaches.filter(o=>o.count&&seen(o,v)).map(o=>({depth:o.y+o.h+10,id:o.id,kind:9,draw:ctx=>drawBreachAir(ctx,g,o)}));
  if(S.core)for(const b of g.world.buildings.values())if(b.underAttack>0&&!b.dead&&b.def?.wall&&seen({x:b.left,y:b.top,w:b.right-b.left,h:b.bottom-b.top},v)){const side=Field().direction(S.core,b);out.push({depth:b.bottom+(side==='south'?24:1),id:b.id,kind:9,draw:ctx=>drawHit(ctx,g,b,side)});}
  return out;
 }

 // ---- Vue de citadelle. Boîtes `{box,tint,pose}` triées du plus proche au plus lointain, sous un plafond unique.
 const FLESH=[[.38,.38,.31],[.43,.41,.34],[.34,.36,.29],[.45,.44,.37]],CLOTH=[[.25,.235,.205],[.285,.255,.22],[.235,.25,.21],[.32,.30,.26]];
 const at=(x,y,yaw)=>({x,y,yaw});
 // Corps couché : tronc, tête et jambes repliées ; `full` ajoute une jambe et un bras. Orienté par `yaw`, posé à la hauteur `z`.
 function lying(out,x,y,z,yaw,s,k,full,shirt){
  const p=at(x,y,yaw),c=shirt||CLOTH[(k*4)|0],f=FLESH[(k*17%4)|0],bend=(k*7%1-.5)*1.5,hip=(side,turn)=>{const hx=x-Math.cos(yaw)*.3*s-Math.sin(yaw)*side*s,hy=y-Math.sin(yaw)*.3*s+Math.cos(yaw)*side*s;out.push({box:{x:hx-.62*s,y:hy-.09*s,z:z-.03,w:.66*s,h:.18*s,d:.17*s},tint:CLOTH[(k*29%4)|0],pose:at(hx,hy,yaw+turn)});};
  out.push({box:{x:x-.32*s,y:y-.2*s,z,w:.62*s,h:.4*s,d:.25*s},tint:c,pose:p},{box:{x:x+.31*s,y:y-.12*s,z:z+.02,w:.24*s,h:.24*s,d:.22*s},tint:f,pose:p});
  hip(-.1,bend);
  if(full){hip(.1,bend*.3-.2);const ax=x+Math.cos(yaw)*.18*s,ay=y+Math.sin(yaw)*.18*s;out.push({box:{x:ax,y:ay-.06*s,z:z+.03,w:.55*s,h:.12*s,d:.12*s},tint:f,pose:at(ax,ay,yaw+(k<.5?1.1:-1.3)+bend*.4)});}
 }
 // Talus en gradins contre une face, puis corps couchés dessus. `reach` et `H` en mètres.
 function mound(out,id,face,reach,H,floor,distance,bodies){
  const {ox,oy,tx,ty,nx,ny,w}=face,F=K.fps,steps=distance<F.mid?5:3;
  for(let i=0;i<steps;i++){const r=reach*(steps-i)/steps*(.9+hash(id,i,31)*.18),z=H*i/steps*(i?1:0),d=H/steps*.94;
   const x=Math.min(ox,ox+nx*r,ox+tx*w,ox+tx*w+nx*r),y=Math.min(oy,oy+ny*r,oy+ty*w,oy+ty*w+ny*r);out.push({box:{x,y,z:floor+z,w:tx?w:r,h:ty?w:r,d},tint:i%2?[.21,.19,.165]:[.18,.165,.145]});}
  const n=distance<F.near?bodies:distance<F.mid?Math.ceil(bodies*.4):0;
  for(let i=0;i<n;i++){const u=(i+.5)/n,h=u*u*(3-2*u)*.5+u*.5,r=reach*(1-h)*.96+.08,a=(.08+.84*hash(id,i,32))*w,k=hash(id,i,33);
   lying(out,ox+tx*a+nx*r,oy+ty*a+ny*r,floor+H*h*.96,Math.atan2(ny,nx)+Math.PI/2+(k-.5)*2.4,.92+k*.16,k,distance<F.near*.6);}
 }
 function faceOf(q,side){
  const x=q.left/TILE,y=q.top/TILE,X=q.right/TILE,Y=q.bottom/TILE;
  return side==='north'?{ox:x,oy:y,tx:1,ty:0,nx:0,ny:-1,w:X-x}:side==='south'?{ox:x,oy:Y,tx:1,ty:0,nx:0,ny:1,w:X-x}:side==='west'?{ox:x,oy:y,tx:0,ty:1,nx:-1,ny:0,w:Y-y}:{ox:X,oy:y,tx:0,ty:1,nx:1,ny:0,w:Y-y};
 }
 // Flammes : lames claires ; une teinte au-delà de 1 rayonne dans le rendu avancé et reste vive de nuit sans lui.
 function flames(out,g,f,face,reach,H,floor,distance){
  const n=distance<K.fps.mid?K.fps.flames:4,t=still(g)?0:time(g),strong=clamp((f.load||8)/16,.5,1.4);
  for(let i=0;i<n;i++){const a=(.06+.88*hash(f.id,i,41))*face.w,h=hash(f.id,i,42),r=reach*(1-h)*.9+.1,s=(.2+hash(f.id,i,43)*.16),tall=(.55+hash(f.id,i,44)*.75)*strong*(1+.22*Math.sin(t*8+i*2.1)),x=face.ox+face.tx*a+face.nx*r,y=face.oy+face.ty*a+face.ny*r,z=floor+H*h*.9,p=at(x,y,i*1.3+Math.sin(t*3+i)*.3);
   out.push({box:{x:x-s,y:y-s,z,w:s*2,h:s*2,d:tall*.45},tint:[1.9,.62,.10],pose:p},{box:{x:x-s*.6,y:y-s*.6,z:z+tall*.4,w:s*1.2,h:s*1.2,d:tall*.38},tint:[2.2,.98,.18],pose:p},{box:{x:x-s*.26,y:y-s*.26,z:z+tall*.74,w:s*.52,h:s*.52,d:tall*.3},tint:[2.3,1.45,.45],pose:p});}
 }
 // Fissures : le tracé des signes de brèche (src/breach-signs219.js), en traits fins sur le dessus et les faces vues.
 function crackBoxes(out,b,H,floor,cam,distance){
  const D=lib('DeadwallBreachSigns219','./breach-signs219.js'),near=distance<K.fps.near,dark=[.11,.095,.08];
  const line=(u0,v0,u1,v1,t,put)=>{put(Math.min(u0,u1)-t/2,v0-t/2,Math.abs(u1-u0)+t,t);put(u1-t/2,Math.min(v0,v1)-t/2,t,Math.abs(v1-v0)+t);};
  if(cam.z>floor+H)for(const pts of D.cracks(b,near?C.BreachSigns219Rules.cracks-1:1))for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i];line(p.x/TILE,p.y/TILE,q.x/TILE,q.y/TILE,.045,(x,y,w,h)=>out.push({box:{x,y,z:floor+H,w,h,d:.02},tint:dark}));}
  // Sur les faces : une lézarde qui part du faîte et s'amincit, de longueur propre à l'ouvrage, parfois une branche.
  for(const side of Object.keys(OUT)){const f=faceOf(b,side);if((cam.x-f.ox)*f.nx+(cam.y-f.oy)*f.ny<=.2)continue;
   const forks=near&&hash(b.id,side.length,50)>.45?2:1,steps=near?5:3,go=hash(b.id,side.length,52);
   let u=(.2+.6*go)*f.w,v=H;const deep=H*(.45+.5*hash(b.id,side.length,53)),nodes=[];
   const put=(a,q,lw,lh)=>out.push({box:{x:f.ox+(f.tx?a:f.nx>0?0:-.02),y:f.oy+(f.ty?a:f.ny>0?0:-.02),z:floor+q,w:f.tx?lw:.02,h:f.ty?lw:.02,d:lh},tint:dark});
   for(let c=0;c<forks;c++){if(c){const n=nodes[2]||nodes[0];u=n[0];v=n[1];}
    for(let i=0;i<(c?2:steps);i++){const w=clamp(u+(hash(b.id,c*8+i,51)-(c?go<.5?.1:.9:.5))*.5*f.w,.04,f.w-.04),z=v-deep/steps*(.6+.8*hash(b.id,c*8+i,54));if(z<.05)break;line(u,v,w,z,.055-.008*i-.015*c,put);u=w;v=z;if(!c)nodes.push([u,v]);}}}
 }
 const SHIRTS={soldier:[.30,.33,.25],engineer:[.45,.36,.20],medic:[.52,.50,.44]};
 // Toutes les boîtes d'une image. `cam` : œil (m) et regard ; hors de portée, derrière l'œil ou au-delà du plafond : rien.
 function fpsBoxes(g,T=null,cam){
  if(!g?.world||!cam)return[];
  const F=K.fps,light=low(g),W=g.world,S=survey(g),cap=light?F.boxesLow:F.boxes,lots=[],ground=(x,y)=>T?T.elevation(W,x,y):0,cos=Math.cos(cam.yaw),sin=Math.sin(cam.yaw);
  const spot=(x,y,kind,make)=>{const dx=x/TILE-cam.x,dy=y/TILE-cam.y,d=Math.hypot(dx,dy);if(d<=F.range&&(d<6||dx*cos+dy*sin>d*.42))lots.push({d,kind,make});};
  const fires=new Map(attempt(()=>g.corpseChain217.fires(),[]).map(f=>[f.id,f]));
  for(const h of S.heaps){if(h.ratio<K.climb.minRatio)continue;const b=W.buildings.get(h.id);if(!b)continue;
   spot(b.x,b.y,'amas',(out,d)=>{const H=heightOf(b)*Math.min(1,h.ratio),reach=Heaps().reach(h)*K.climb.apron/TILE,face=faceOf(b,h.side),floor=T?T.siteFloor(W,b):0;
    mound(out,h.id,face,reach,H,floor,d,Math.round(F.bodies*Math.min(1,.3+h.ratio*.7)));
    if(h.state==='franchi'&&d<F.mid)for(let i=0;i<F.crest;i++){const k=hash(h.id,i,35);{const along=h.side==='north'||h.side==='south'?0:Math.PI/2;lying(out,b.left/TILE+(.2+.6*hash(h.id,i,36))*b.w,b.top/TILE+(.2+.6*k)*b.h,floor+heightOf(b)+i*.09,along+(k<.5?Math.PI:0)+(hash(h.id,i,37)-.5)*1.5,.9,k,d<F.near*.7);}}
    const f=fires.get(h.id);if(f)flames(out,g,f,face,reach,H,floor,d);});}
  // Amas de citadelle : les gradins sont déjà peints par la vue ; des corps les couvrent, et le feu s'y voit aussi.
  for(const p of attempt(()=>g.vertical175.pressure(),[])){const b=W.buildings.get(p.site);if(!b||!(p.height>=.3))continue;const side=['north','east','south','west'][p.side],apron=C.VerticalSiege176.apron;
   spot(b.x+OUT[side][0]*b.w*TILE/2,b.y+OUT[side][1]*b.h*TILE/2,'amas',(out,d)=>{const face=faceOf(b,side),floor=T?T.siteFloor(W,b):0,n=d<F.near?Math.min(40,Math.round(face.w*4)):d<F.mid?Math.round(face.w*1.5):0,N=C.VerticalSiege176.pressureSteps;
    for(let i=0;i<n;i++){const s=Math.floor(hash(b.id*4+p.side,i,37)*N),k=hash(b.id*4+p.side,i,38),r=apron*(N-s)/N-.3;lying(out,face.ox+face.tx*face.w*hash(b.id*4+p.side,i,39)+face.nx*r,face.oy+face.ty*face.w*hash(b.id*4+p.side,i,39)+face.ny*r,floor+(s+1)*p.height/N,k*6.3,1,k,false);}
    const f=fires.get(b.id);if(f)flames(out,g,f,face,apron,p.height,floor,d);});}
  // Bâtiment en feu (registre des incendies) : flammes sur la toiture ; sa fumée est peinte à part (`fpsSmoke`).
  for(const f of attempt(()=>g.siege.snapshot().fires,[])){const b=W.buildings.get(f.id);if(b&&!b.dead)spot(b.x,b.y,'feu',(out,d)=>flames(out,g,{id:f.id,load:f.heat/4},{ox:b.gx+b.w*.15,oy:b.gy+b.h*.85,tx:1,ty:0,nx:0,ny:-1,w:b.w*.7},b.h*.7,.1,(T?T.siteFloor(W,b):0)+heightOf(b),d));}
  for(const o of S.breaches)spot(o.x+o.w/2,o.y+o.h/2,'breche',(out,d)=>{
   const n=Math.min(60,Math.round(Math.max(o.w,o.h)/TILE)*(d<F.near?7:3)),flat=o.w>=o.h&&o.side!=='west'&&o.side!=='east';
   for(let i=0;i<n;i++){const x=(flat?o.x+o.w*hash(o.id,i,61):o.x+o.w/2+(hash(o.id,i,62)-.5)*70)/TILE,y=(flat?o.y+o.h/2+(hash(o.id,i,62)-.5)*70:o.y+o.h*hash(o.id,i,61))/TILE,s=.12+hash(o.id,i,63)*.3,z=ground(x*TILE,y*TILE);
    out.push({box:{x:x-s,y:y-s*.7,z,w:s*2,h:s*1.4,d:s*.9},tint:i%3?[.34,.33,.28]:[.25,.22,.17],pose:at(x,y,hash(o.id,i,64)*3)});}
   // Éclats piétinés, au ras des jambes, en nombre proportionné aux entrants réels.
   const grit=Math.ceil((light?K.breach.gritLow:K.breach.grit)*o.flow),t=still(g)?1.7:time(g),[nx,ny]=OUT[o.side]||[0,-1];
   if(d<F.mid)for(let i=0;i<grit;i++){const k=((t*(.9+hash(o.id,i,21)*.6)+hash(o.id,i,22))%1+1)%1,a=hash(o.id,i,23),x=(o.x+o.w*(nx?.5:a)-nx*k*40)/TILE,y=(o.y+o.h*(nx?a:.5)-ny*k*40)/TILE,s=.05+hash(o.id,i,27)*.07;out.push({box:{x,y,z:ground(x*TILE,y*TILE)+Math.sin(Math.PI*k)*(.3+hash(o.id,i,26)*.6),w:s,h:s,d:s},tint:[.42,.37,.29],pose:at(x,y,k*9)});}
  });
  for(const r of attempt(()=>g.unitRemains218.remains(),[]))spot(r.x,r.y,'corps',(out,d)=>{if(d>F.mid)return;const D=lib('DeadwallUnitRemains218','./unit-remains218.js'),yaw=attempt(()=>D.hash(W.seed??0,r.id,'pose')/4294967296*Math.PI*2,0),x=r.x/TILE,y=r.y/TILE,z=ground(r.x,r.y);
   out.push({box:{x:x-.62,y:y-.36,z,w:1.15,h:.72,d:.02},tint:[.20,.07,.06],pose:at(x,y,yaw)});lying(out,x,y,z+.02,yaw,1,.3,true,SHIRTS[r.kind]||[.40,.36,.28]);});
  let signs=[];signs=attempt(()=>g.breachSigns219.signs().flatMap(s=>s.ids),[]);
  for(const id of signs){const b=W.buildings.get(id);if(b&&!b.dead)spot(b.x,b.y,'fissure',(out,d)=>{if(d<F.mid)crackBoxes(out,b,heightOf(b),T?T.siteFloor(W,b):0,cam,d);});}
  // Dépouilles, brèches et fissures d'abord, dans leur part du plafond : les amas, plus lourds, ne les effacent jamais.
  const left={amas:light?F.heapsLow:F.heaps,breche:K.breach.max,feu:K.fps.flames,corps:light?F.remainsLow:F.remains,fissure:light?F.wallsLow:F.walls},out=[];
  lots.sort((a,b)=>(a.kind==='amas')-(b.kind==='amas')||a.d-b.d);
  for(const lot of lots){if(left[lot.kind]--<=0)continue;const mark=out.length;lot.make(out,lot.d);if(out.length>(lot.kind==='amas'?cap:cap*F.share))out.length=mark;}
  return out;
 }
 // ---- Fumée et poussière de la vue de citadelle : volumes doux `{x,y,z,r,a,tint,glow,seed,floor}` (mètres), triés du plus
 // lointain au plus proche. Rien n'est gardé d'une image à l'autre : chaque volume se déduit de l'heure du jeu, de la source
 // réelle (foyer, incendie, brèche où l'on entre, mur frappé) et du vent lu dans `atmosphere219`.
 function fpsSmoke(g,T=null,cam){
  if(!g?.world||!cam)return[];
  const Q=K.smoke,light=low(g),fixed=still(g),W=g.world,S=survey(g),t=fixed?0:time(g),cos=Math.cos(cam.yaw),sin=Math.sin(cam.yaw),lots=[],ground=(x,y)=>T?T.elevation(W,x,y):0;
  const air=attempt(()=>lib('DeadwallAtmosphere219','./atmosphere219.js').read(g).wind,35)*Q.wind,wx=air,wy=air*.28;
  const spot=(x,y,make)=>{const dx=x/TILE-cam.x,dy=y/TILE-cam.y,d=Math.hypot(dx,dy);if(d<=K.fps.range&&(d<16||dx*cos+dy*sin>d*.3))lots.push({d,make});};
  // Colonne : `n` volumes régulièrement espacés dans leur vie, qui montent, grossissent et suivent le vent en s'élevant.
  const plume=(out,id,q,n,base,strength,age,glow,push)=>{for(let i=0;i<n;i++){
   const k=((t/q.life+(i+hash(id,i,71)*.6)/n)%1+1)%1,s=k*q.life;if(!fixed&&s>age)continue;
   const p=base(i),turn=hash(id,i,72)*6.28,lean=s*s/(s+1.5);
   out.push({x:p.x+wx*lean*push+Math.cos(turn)*k*q.to*.35,y:p.y+wy*lean*push+Math.sin(turn)*k*q.to*.35,z:p.z+q.rise*s*(.85+hash(id,i,73)*.3),r:(q.from+(q.to-q.from)*Math.sqrt(k))*(.8+.4*hash(id,i,74))*wide,
    a:q.alpha*strength*smooth(k/.12)*(1-smooth((k-.35)/.65)),tint:q.tint,glow:glow*Math.max(0,1-k/.22),seed:hash(id,i,75),floor:p.floor});}};
  // En qualité légère, moins de volumes mais plus larges : la colonne reste d'un seul tenant.
  const wide=light?1.3:1,share=d=>(light?.45:1)*(d<K.fps.near?1:d<K.fps.mid?.75:.5);
  for(const f of attempt(()=>g.corpseChain217.fires(),[]))spot(f.x,f.y,(out,d)=>{
   const b=W.buildings.get(f.id),h=S.heaps.find(q=>q.id===f.id),floor=T&&b?T.siteFloor(W,b):ground(f.x,f.y),top=h&&b?heightOf(b)*Math.min(1,h.ratio)*.6:1;
   plume(out,f.id,Q.fire,Math.ceil(Q.fire.count*share(d)),i=>({x:(f.left+(f.right-f.left)*(.15+.7*hash(f.id,i,76)))/TILE,y:(f.top+(f.bottom-f.top)*(.15+.7*hash(f.id,i,77)))/TILE,z:floor+top+.5,floor}),clamp((f.load||8)/16,.5,1),f.age||Infinity,1,1);});
  for(const f of attempt(()=>g.siege.snapshot().fires,[])){const b=W.buildings.get(f.id);if(!b||b.dead)continue;spot(b.x,b.y,(out,d)=>{
   const floor=T?T.siteFloor(W,b):0,top=heightOf(b);plume(out,f.id,Q.building,Math.ceil(Q.building.count*share(d)),i=>({x:b.gx+b.w*(.2+.6*hash(f.id,i,76)),y:b.gy+b.h*(.2+.6*hash(f.id,i,77)),z:floor+top,floor}),clamp(f.heat/Q.heat,.45,1),f.age||Infinity,1,1);});}
  for(const o of S.breaches)if(o.count)spot(o.x+o.w/2,o.y+o.h/2,(out,d)=>{
   const [nx,ny]=OUT[o.side]||[0,-1],wide=clamp(Math.max(o.w,o.h)/TILE/2,1,2.4),n=Math.ceil(Q.breach.count*share(d)*wide*(.25+.75*o.flow));
   // Soulevée par les pieds, emportée vers l'intérieur avec ceux qui entrent.
   plume(out,o.id,Q.breach,n,i=>{const k=((t/Q.breach.life+(i+hash(o.id,i,71)*.6)/n)%1+1)%1,a=hash(o.id,i,76),x=o.x+o.w*(nx?.5:a)-nx*(k*84-34),y=o.y+o.h*(nx?a:.5)-ny*(k*84-34),floor=ground(x,y);return{x:x/TILE,y:y/TILE,z:floor+.3,floor};},.45+.55*o.flow,Infinity,0,.3);});
  // Mur frappé (`underAttack`, demi-seconde après chaque coup reçu) : éclats de poussière sur sa face extérieure.
  if(S.core)for(const b of W.buildings.values())if(b.underAttack>0&&!b.dead&&b.def?.wall)spot(b.x,b.y,(out,d)=>{if(d>K.fps.mid)return;
   const side=Field().direction(S.core,b),face=faceOf(b,side),floor=T?T.siteFloor(W,b):0;
   plume(out,b.id,Q.impact,Math.ceil(Q.impact.count*share(d)),i=>{const a=face.w*(.1+.8*hash(b.id,i,76));return{x:face.ox+face.tx*a+face.nx*.25,y:face.oy+face.ty*a+face.ny*.25,z:floor+.5+1.2*hash(b.id,i,77),floor};},clamp(b.underAttack*2,.3,1),Infinity,0,.4);});
  lots.sort((a,b)=>a.d-b.d);const out=[],cap=fixed?Math.min(Q.maxStill,light?Q.maxLow:Q.max):light?Q.maxLow:Q.max;
  for(const lot of lots.slice(0,light?Q.sourcesLow:Q.sources)){lot.make(out,lot.d);if(out.length>=cap){out.length=cap;break;}}
  const pitch=cam.pitch||0,cp=Math.cos(pitch),sp=Math.sin(pitch),deep=p=>(p.x-cam.x)*cos*cp+(p.y-cam.y)*sin*cp+(p.z-cam.z)*sp;
  return out.filter(p=>p.a>.01).map(p=>[deep(p),p]).filter(q=>q[0]>-q[1].r).sort((a,b)=>b[0]-a[0]||a[1].seed-b[1].seed).map(q=>q[1]);
 }
 // Maillage commun aux deux rendus : deux triangles par volume, 17 nombres par sommet, dressés face à l'œil par le nuanceur.
 // `sun` et `lamp` : part de soleil et lumière des lampes au cœur du volume, posées par le rendu avancé ; sans lui, plein jour.
 const NO_LAMP=[0,0,0];
 const SMOKE_STRIDE=17,CORNER=[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]];
 function smokeMesh(puffs){const d=new Float32Array(puffs.length*6*SMOKE_STRIDE);let i=0;for(const p of puffs)for(const c of CORNER){d.set([p.x,p.y,p.z,c[0],c[1],p.r,p.tint[0],p.tint[1],p.tint[2],p.a,p.glow,p.seed,p.floor,p.sun??1,...(p.lamp||NO_LAMP)],i);i+=SMOKE_STRIDE;}return d;}
 const SMOKE_VS=`attribute vec3 centre;attribute vec3 disc;attribute vec3 color;attribute vec4 trait,lit;uniform vec3 eye;uniform vec2 angles;uniform float aspect;varying vec3 middle,world,tint,right,up,forward;varying vec2 q;varying float radius;varying vec4 matter,received;
 void main(){received=lit;float y=angles.x,p=angles.y;right=vec3(-sin(y),cos(y),0.);forward=vec3(cos(y)*cos(p),sin(y)*cos(p),sin(p));up=cross(right,forward)*-1.;middle=centre;q=disc.xy;radius=disc.z;tint=color;matter=trait;world=centre+(right*q.x+up*q.y)*radius;vec3 v=world-eye;float z=dot(v,forward);gl_Position=vec4(dot(v,right)*1.3/aspect,dot(v,up)*1.3,z*1.000005-.200001,z);}`;
 // Tracé commun : profondeur lue mais jamais écrite, mélange par opacité, puis état rendu tel qu'il était.
 function drawSmoke(gl,program,buffer,data){
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW);const used=[];let at=0;
  for(const [name,size]of [['centre',3],['disc',3],['color',3],['trait',4],['lit',4]]){const a=gl.getAttribLocation(program,name);if(a>=0){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,SMOKE_STRIDE*4,at*4);used.push(a);}at+=size;}
  gl.enable(gl.DEPTH_TEST);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,data.length/SMOKE_STRIDE);
  gl.disable(gl.BLEND);gl.depthMask(true);for(const a of used)gl.disableVertexAttribArray(a);
 }
 // Bascule des sommets d'un corps déjà émis (6 nombres par sommet), autour de son bassin, dans le sens du passage.
 function tilt(out,start,x,y,z,p){
  if(!p?.lean&&!p?.squash)return;const c=Math.cos(p.lean),s=Math.sin(p.lean),d=out.data,n=Math.hypot(p.dx,p.dy)||1,dx=p.dx/n,dy=p.dy/n;
  for(let i=start;i<out.length;i+=6){const rx=d[i]-x,ry=d[i+1]-y,a=rx*dx+ry*dy,h=(d[i+2]-z)*(1-(p.squash||0)),na=a*c+h*s,nh=h*c-a*s;d[i]+=(na-a)*dx;d[i+1]+=(na-a)*dy;d[i+2]=z+Math.max(0,nh);}
 }

 function install(g){
  if(!g||g.siegeView219||typeof g.drawZombie!=='function')return false;
  const zombie=g.drawZombie;g.drawZombie=function(ctx,e,...rest){return drawActor(ctx,g,e,()=>zombie.call(this,ctx,e,...rest));};
  const ground=g.drawGround;if(typeof ground==='function')g.drawGround=function(ctx,...rest){const r=ground.call(this,ctx,...rest);try{if(ctx?.ellipse)drawBreachGround(ctx,g);}catch(error){/* affichage facultatif */}return r;};
  const entries=g.depthEntries;if(typeof entries==='function')g.depthEntries=function(view,...rest){
   const list=entries.call(this,view,...rest);
   try{
    let moved=false;for(const q of list)if(q.kind===3&&q.entity){const d=depth(g,q.entity);if(d!==null){q.depth=d;moved=true;}}
    const air=airEntries(g,view);if(air.length){list.push(...air);moved=true;}
    if(moved)list.sort((a,b)=>a.depth-b.depth||a.kind-b.kind||a.id-b.id);
   }catch(error){/* affichage facultatif */}
   return list;
  };
  g.siegeView219=Object.freeze({pose:e=>pose(g,e),breaches:()=>survey(g).breaches.map(({told,...o})=>o),boxes:cam=>fpsBoxes(g,g.world?.terrain217?root.DeadwallTerrainFPS217||null:null,cam)});
  return true;
 }
 return Object.freeze({install,pose,look,depth,drawActor,drawBreachGround,drawBlaze,airEntries,fpsBoxes,fpsSmoke,smokeMesh,drawSmoke,SMOKE_VS,tilt,survey,hearth,hash});
});
