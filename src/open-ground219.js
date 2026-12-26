/* Sol des territoires régionaux ouverts (K45) : routes, ouvrages, quais, digues, voies. Dessin seul, pour toutes les campagnes.
 *   - `draw` : abords selon l'usage nommé de chaque zone, voies raccordées entre elles et à l'allée, berges, quais bordés, voies ferrées sur ballast ;
 *   - `access` : allée d'un lieu dont la desserte calculée est refusée (carrefour trop proche), menée à la première chaussée rencontrée.
 * Lit le plan et les routes du monde. Ne change ni collision, ni parcours, ni contenant, ni tirage ; la même graine donne le même dessin. */
(function(root,factory){'use strict';const api=factory(root);root.DeadwallOpenGround219=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const R=need('DeadwallCore','./core.js').OpenGround219Rules,G=need('DeadwallFrontierGeometry','./frontier-geometry.js'),TAU=Math.PI*2;
 const plain=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const INK=Object.freeze({asphalt:'#505c53',track:'#8f8870',shoulder:'#94917a',mark:'#c0bb97',earth:'#8d8663',water:'#3f6f72',deep:'#33595e',mud:'#5d6253',stone:'#a5a28e',coping:'#cbc5a8',ballast:'#77746a',cliff:'#696d61',grass:'#66734a'});
 // Ce qu'une zone montre au sol, lu sur son nom ; la première règle qui convient l'emporte.
 const ZONES=[
  ['paving',/trottoir|terre-plein|contre-allee|^place|quai|arret|abri|escalier|circulation|margelle|couronnement|^sas|portail|entree(?! d'eau)|ponts?$|passerelle|traversee/],
  ['slab',/bati|poste|atelier|service|stock|chantier|local|technique|commande|ouvrage|chambre|reserve|maison|conduit|maintenance|inspection|niche|culee|pile|arche|vestige|dechet|depot/],
  ['grass',/ilot|haie|fosse|champ|clairiere|versant|pente|rive|accotement|parcelle|talus|drainage|^lit|bassin|bief|retenue|digue|halage/]
 ];
 const zoneOf=name=>{const n=plain(name);for(const[id,re]of ZONES)if(re.test(n))return id;return'track';};
 const TRACKS=/agricole|forestiere|voie verte|ruelle|venelle|chemin|sentier|gue\b|tranchee/;
 const surfaceOf=p=>p.context160?.family==='Eau et réseaux'||TRACKS.test(plain(p.name).split(' — ')[0])?'track':'asphalt';
 const valid=o=>!!o&&[o.x,o.y,o.w,o.h].every(Number.isFinite)&&o.w>0&&o.h>0;
 const inside=(o,x,y,m=0)=>x>=o.x-m&&x<=o.x+o.w+m&&y>=o.y-m&&y<=o.y+o.h+m;
 const touch=(a,b,m=.1)=>a.x<b.x+b.w+m&&a.x+a.w>b.x-m&&a.y<b.y+b.h+m&&a.y+a.h>b.y-m;
 const rnd=(...k)=>(G.hash(...k)>>>0)/4294967296;

 /* Raccord entre l'allée publique et la voie du lieu, en repère du lieu ; `y` : bord de la voie, éperon d'accès compris. */
 function flare(p,roads,drive){
  if(!drive)return null;const b=G.local(p,drive.b.x,drive.b.y),a=G.local(p,drive.a.x,drive.a.y),long=Math.hypot(a.x-b.x,a.y-b.y);if(!(long>.5)||a.y>=b.y)return null;
  let y=Math.max(0,b.y),host=null;for(let k=0;k<4;k++){const r=roads.find(r=>r!==host&&inside(r,b.x,y-.05,.1)&&r.y<y-.05)||(!host&&roads.find(r=>inside(r,b.x,y,.3)));if(!r)break;host=r;y=Math.min(y,r.y);}
  if(!host)return null;const dx=(a.x-b.x)/long,dy=(a.y-b.y)/long,start=(b.y-y)/-dy,end=Math.min(start+R.flare,long*.8);if(!(end>start+.5))return null;
  // Voie plus large que deux files doubles (anneau, esplanade) : l'évasement reste centré sur l'allée.
  const half=drive.width/2,left=Math.max(host.x,b.x-half*2),right=Math.min(host.x+host.w,b.x+half*2);
  // L'enrobé dépasse un peu l'accotement sur l'allée : pas de filet clair au raccord.
  return{y,left,right,dx,dy,half,shape:g=>{const e=end+(g?0:.2),q={x:b.x+dx*e,y:b.y+dy*e};return[[left-g,y+.05],[left-g*.6,y-R.flare*.25],[q.x+dy*(half+g),q.y-dx*(half+g)],[q.x-dy*(half+g),q.y+dx*(half+g)],[right+g*.6,y-R.flare*.25],[right+g,y+.05]];}};
 }
 /* Bouts libres d'une voie : côtés courts qui ne touchent ni voie, ni pont, ni allée. */
 function ends(r,roads,join){
  const tall=r.h>=r.w,out=[];for(const side of[-1,1]){const x=tall?r.x+r.w/2:side<0?r.x:r.x+r.w,y=tall?side<0?r.y:r.y+r.h:r.y+r.h/2;
   if(roads.some(o=>o!==r&&inside(o,x,y,.2))||join&&tall&&side<0&&Math.abs(join.y-r.y)<.2)continue;out.push({x,y,tall,side,half:(tall?r.w:r.h)/2});}
  return out;
 }

 function draw(c,g,p,plan,options={}){
  if(p?.context160?.mode!=='open'||!Array.isArray(plan?.terrain160)||!c?.fillRect)return false;
  const floor=options.z??plan.z??0,world=options.world,seed=G.hash(options.seed??world?.seed??0,p.id,'sol219'),all=plan.terrain160.filter(o=>valid(o)&&(o.z??0)===floor),of=(...k)=>all.filter(o=>k.includes(o.kind));
  const ways=of('road','bridge'),straight=ways.filter(o=>!o.shape),roads=straight.filter(o=>o.kind==='road'),waters=of('water'),quays=of('quay'),rails=of('rail'),look=surfaceOf(p),paved=look==='asphalt';
  const rings=ways.filter(o=>o.shape),join=floor===0?flare(p,roads,world?.driveFor?world.driveFor(p):p.drive):null;
  const done=key=>!!key&&(g?.contextOperations160?.isComplete?.(key)===true||world?.contextCompleted160?.(key)===true);
  const box=(o,m=0)=>{c.beginPath();if(o.shape)c.ellipse(o.x+o.w/2,o.y+o.h/2,o.w/2+m,o.h/2+m,0,0,TAU);else{const r=Math.min(.6,o.w/3,o.h/3)+Math.max(0,m)*.6,x=o.x-m,y=o.y-m,w=o.w+m*2,h=o.h+m*2;c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.quadraticCurveTo(x+w,y,x+w,y+r);c.lineTo(x+w,y+h-r);c.quadraticCurveTo(x+w,y+h,x+w-r,y+h);c.lineTo(x+r,y+h);c.quadraticCurveTo(x,y+h,x,y+h-r);c.lineTo(x,y+r);c.quadraticCurveTo(x,y,x+r,y);c.closePath();}};
  // Tache aux bords fondus : trois contours, du plus large au plus serré.
  const soft=(o,color,alpha,m=.9)=>{c.save();c.fillStyle=color;c.globalAlpha*=alpha;for(const k of[1,.4,-.2]){box(o,m*k);c.fill();}c.restore();};
  const lines=(color,width,alpha,path,dash)=>{c.save();c.globalAlpha*=alpha;c.strokeStyle=color;c.lineWidth=width;if(dash)c.setLineDash(dash);c.beginPath();path();c.stroke();c.restore();};
  const poly=points=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();};
  const specks=(o,key,n,color,alpha,size=.1)=>{c.save();c.fillStyle=color;c.globalAlpha*=alpha;c.beginPath();for(let i=0;i<n;i++){const x=o.x+o.w*rnd(seed,key,i,'x'),y=o.y+o.h*rnd(seed,key,i,'y'),r=size*(.6+rnd(seed,key,i));c.moveTo(x+r,y);c.ellipse(x,y,r,r*.7,0,0,TAU);}c.fill();c.restore();};
  const tufts=(points,color)=>lines(color,.07,.75,()=>{for(const[x,y,k]of points)for(const d of[-.22,0,.2]){c.moveTo(x+d*.4,y);c.lineTo(x+d,y-.35-.25*k);}});
  c.save();try{
   (plan.rooms||[]).forEach((r,i)=>{if(!valid(r))return;const zone=zoneOf(r.name),n=Math.min(60,Math.ceil(r.w*r.h/9));
    if(zone==='grass'){soft(r,INK.grass,.13);tufts(Array.from({length:Math.min(24,Math.ceil(n/2))},(_,k)=>[r.x+r.w*rnd(seed,i,k,'hx'),r.y+r.h*rnd(seed,i,k,'hy'),rnd(seed,i,k)]),'#59663f');return;}
    if(zone==='track'){soft(r,INK.shoulder,.24);specks(r,'z'+i,n,'#6d6b5a',.5);return;}
    soft(r,zone==='paving'?INK.stone:'#8d9081',.36,.5);const step=zone==='paving'?1.6:4;
    lines('#55584c',.045,zone==='paving'?.3:.42,()=>{for(let x=r.x+step;x<r.x+r.w-.3;x+=step){c.moveTo(x,r.y);c.lineTo(x,r.y+r.h);}for(let y=r.y+step,k=0;y<r.y+r.h-.3;y+=step,k++){c.moveTo(r.x,y);c.lineTo(r.x+r.w,y);}});
    specks(r,'z'+i,Math.ceil(n/2),zone==='paving'?INK.grass:'#4b4f46',.35,zone==='paving'?.13:.3);});
   for(const o of of('arid'))soft(o,'#a19575',.4);
   for(const o of of('bank')){soft(o,rings.length?INK.grass:INK.earth,.5,.4);if(o.shape)lines(INK.coping,.16,.7,()=>c.ellipse(o.x+o.w/2,o.y+o.h/2,o.w/2,o.h/2,0,0,TAU));}
   // À-pic : la roche s'assombrit vers le vide, des hachures en marquent le bord.
   for(const o of of('cliff')){soft(o,INK.cliff,.6,.7);c.save();c.fillStyle='#3d443d';c.globalAlpha*=.3;for(const m of[-.7,-1.6,-2.6])if(Math.min(o.w,o.h)+2*m>.5){box(o,m);c.fill();}c.restore();
    lines('#343b34',.09,.6,()=>{const flat=o.w>o.h,n=Math.min(70,Math.floor((flat?o.w:o.h)/.8));for(let i=1;i<n;i++){const at=i/n,l=.5+.7*rnd(seed,o.id,i);for(const s of[0,1]){const x=flat?o.x+o.w*at:o.x+o.w*s,y=flat?o.y+o.h*s:o.y+o.h*at,d=s?-l:l;c.moveTo(x,y);c.lineTo(x+(flat?.15:d),y+(flat?d:.15));}}});}
   for(const o of waters)soft(o,INK.earth,.5,R.bank);
   for(const o of waters){const dry=done(o.completedKey);c.fillStyle='#46574c';box(o,.18);c.fill();c.fillStyle=dry?INK.mud:INK.water;box(o);c.fill();
    if(!dry){c.save();c.fillStyle=INK.deep;c.globalAlpha*=.35;for(const m of[-.8,-1.7])if(Math.min(o.w,o.h)+2*m>.6){box(o,m);c.fill();}c.restore();
     // Rides courtes, sur l'horloge du jeu ; elles s'arrêtent si le mouvement est réduit.
     const drift=g?.settings?.reducedMotion?0:Math.sin((g?.elapsed||0)*.8+rnd(seed,o.id)*7)*.18,n=Math.min(48,Math.ceil(o.w*o.h/7));
     lines('#bfd0b8',.05,.4,()=>{for(let i=0;i<n;i++){const w=Math.min(o.w*.4,.6+rnd(seed,o.id,i,'w')*1.4),x=o.x+.3+Math.max(0,o.w-w-.6)*rnd(seed,o.id,i,'x'),y=o.y+.5+Math.max(0,o.h-1)*rnd(seed,o.id,i,'y');c.moveTo(x,y+drift);c.quadraticCurveTo(x+w/2,y+drift-.16,x+w,y+drift);}});}
    const edge=[];for(let s=1;s<2*(o.w+o.h)&&edge.length<48;s+=2.2){const t=s+rnd(seed,o.id,s)*1.6,q=t<o.w?[o.x+t,o.y-.3]:t<o.w+o.h?[o.x+o.w+.45,o.y+t-o.w]:t<2*o.w+o.h?[o.x+t-o.w-o.h,o.y+o.h+.6]:[o.x-.45,o.y+t-2*o.w-o.h];if(![...ways,...quays].some(b=>inside(b,...q,.7)))edge.push([...q,rnd(seed,o.id,s,'h')]);}tufts(edge,'#6b7446');}
   // Voies : accotements d'abord, chaussées ensuite ; deux voies qui se touchent n'ont plus de bord entre elles.
   const tips=roads.flatMap(r=>ends(r,straight,join));c.fillStyle=INK.shoulder;
   for(const r of roads){box(r,R.shoulder);c.fill();}if(join){poly(join.shape(R.shoulder));c.fill();}
   const ring=(o,m)=>{const inner=o.shape==='annulus'&&o.innerRx>0&&o.innerRy>0;c.beginPath();c.ellipse(o.x+o.w/2,o.y+o.h/2,o.w/2+m,o.h/2+m,0,0,TAU);if(inner)c.ellipse(o.x+o.w/2,o.y+o.h/2,Math.max(.1,o.innerRx-m),Math.max(.1,o.innerRy-m),0,0,TAU);c.fill('evenodd');};for(const o of rings)ring(o,R.shoulder);
   // Bout de voie : gravier qui se perd dans le terrain, puis enrobé rongé.
   const tip=(e,reach,wide,color,alpha,key)=>{const n=7,pts=[[-e.half-wide,0]];for(let i=0;i<=n;i++)pts.push([(-1+2*i/n)*(e.half+wide)*(i%n?1:.8),reach*(.45+.55*rnd(seed,key,e.x,e.y,i))]);pts.push([e.half+wide,0]);c.save();c.globalAlpha*=alpha;c.fillStyle=color;poly(pts.map(([u,v])=>e.tall?[e.x+u,e.y+(v-.1)*e.side]:[e.x+(v-.1)*e.side,e.y+u]));c.fill();c.restore();};
   for(const e of tips){for(const k of[1,.7,.4])tip(e,R.fray*k,R.shoulder*k,INK.shoulder,.45,'gravier'+k);}
   c.fillStyle=INK[look];for(const r of roads)c.fillRect(r.x,r.y,r.w,r.h);if(join){poly(join.shape(0));c.fill();}for(const o of rings){c.fillStyle=INK[look];ring(o,0);}for(const e of tips)tip(e,1.1,0,INK[look],1,'bout');
   for(const r of roads){specks(r,r.id,Math.min(40,Math.ceil(r.w*r.h/12)),paved?'#6d776b':'#a59d82',.4,paved?.28:.14);
    if(!paved)lines('#756f58',.5,.35,()=>{for(const s of[.32,.68]){if(r.h>=r.w){c.moveTo(r.x+r.w*s,r.y);c.lineTo(r.x+r.w*s,r.y+r.h);}else{c.moveTo(r.x,r.y+r.h*s);c.lineTo(r.x+r.w,r.y+r.h*s);}}});}
   // Gué : l'eau passe sur la voie.
   for(const o of waters)if(!done(o.completedKey))for(const r of roads){const x=Math.max(o.x,r.x),y=Math.max(o.y,r.y),w=Math.min(o.x+o.w,r.x+r.w)-x,h=Math.min(o.y+o.h,r.y+r.h)-y;if(w>.5&&h>.5){c.save();c.globalAlpha*=.62;c.fillStyle=INK.water;c.fillRect(Math.max(o.x,r.x-R.shoulder),y,Math.min(o.x+o.w,r.x+r.w+R.shoulder)-Math.max(o.x,r.x-R.shoulder),h);c.restore();}}
   const broken=(plan.rooms||[]).some(r=>/rupture|effondr/.test(plain(r.name)));
   if(paved)for(const r of roads)lines('#39433c',.07,.7,()=>{for(let i=0;i<Math.min(broken?16:5,Math.ceil(r.w*r.h/40));i++){let x=r.x+r.w*rnd(seed,r.id,i,'fx'),y=r.y+r.h*rnd(seed,r.id,i,'fy');c.moveTo(x,y);for(let k=0;k<4;k++){x=Math.max(r.x,Math.min(r.x+r.w,x+(rnd(seed,r.id,i,k)-.5)*2));y=Math.max(r.y,Math.min(r.y+r.h,y+(rnd(seed,r.id,i,k,'v')-.3)*1.6));c.lineTo(x,y);}}});
   // Marquage : axe en tirets, interrompu aux croisements ; passages piétons quand le lieu a des trottoirs.
   const walk=(plan.rooms||[]).some(r=>/trottoir|arret/.test(plain(r.name)));
   if(paved)for(const r of roads){const tall=r.h>=r.w,from=tall?r.y:r.x,to=tall?r.y+r.h:r.x+r.w,mid=tall?r.x+r.w/2:r.y+r.h/2,at=(s,u)=>tall?[mid+u,s]:[s,mid+u];
    const cuts=[...roads.filter(o=>o!==r&&(tall?o.w>o.h:o.h>=o.w)),...rings].filter(o=>tall?mid>o.x&&mid<o.x+o.w:mid>o.y&&mid<o.y+o.h).map(o=>tall?[o.y,o.y+o.h]:[o.x,o.x+o.w]).sort((a,b)=>a[0]-b[0]),spans=[];let s=from;for(const[a,b]of cuts){if(a>s)spans.push([s,Math.min(a,to),true]);s=Math.max(s,b);}if(s<to)spans.push([s,to,false]);
    for(const[a,b]of spans)if(b-a>1)lines(INK.mark,.13,.72,()=>{c.moveTo(...at(a+.4,0));c.lineTo(...at(b-.4,0));},[2.2,2.4]);
    if(walk)for(const[a,b]of cuts)for(const[q,d]of[[a,-1],[b,1]]){if(d<0?q-from<4:to-q<4)continue;c.save();c.globalAlpha*=.5;c.fillStyle=INK.mark;const w=tall?r.w:r.h;for(let u=-w/2+.6;u<w/2-.6;u+=1.05){const[x,y]=at(d<0?q-3.2:q+1,u);tall?c.fillRect(x,y,.5,2.2):c.fillRect(x,y,2.2,.5);}c.restore();}}
   if(paved)for(const o of rings)if(o.innerRx>0)lines(INK.mark,.13,.6,()=>c.ellipse(o.x+o.w/2,o.y+o.h/2,(o.w/2+o.innerRx)/2,(o.h/2+o.innerRy)/2,0,0,TAU),[2.2,2.4]);
   for(const o of of('ramp')){soft(o,INK.shoulder,.6,.4);lines('#5f6253',.08,.6,()=>{for(let s=.8;s<o.h;s+=1.2){c.moveTo(o.x+.2,o.y+s);c.lineTo(o.x+o.w-.2,o.y+s);}});}
   // Tablier : dalle, joints et garde-corps du côté du vide.
   for(const o of ways.filter(o=>o.kind==='bridge')){c.fillStyle='#8a8877';c.fillRect(o.x,o.y,o.w,o.h);lines('#5a5c50',.07,.7,()=>{for(let y=o.y+1.25;y<o.y+o.h-.3;y+=1.25){c.moveTo(o.x,y);c.lineTo(o.x+o.w,y);}});
    lines('#4a4e45',.34,1,()=>{for(const x of[o.x+.17,o.x+o.w-.17]){c.moveTo(x,o.y);c.lineTo(x,o.y+o.h);}});lines(INK.coping,.12,.9,()=>{for(const x of[o.x+.17,o.x+o.w-.17]){c.moveTo(x,o.y);c.lineTo(x,o.y+o.h);}});}
   // Quai : dalles, bordure claire et bande de sécurité du côté de l'eau ou des rails.
   for(const o of quays){soft(o,INK.earth,.35,.5);c.fillStyle=INK.stone;c.fillRect(o.x,o.y,o.w,o.h);const flat=o.w>=o.h,long=flat?o.w:o.h;
    lines('#6f7163',.05,.6,()=>{for(let s=2;s<long-.4;s+=2){if(flat){c.moveTo(o.x+s,o.y);c.lineTo(o.x+s,o.y+o.h);}else{c.moveTo(o.x,o.y+s);c.lineTo(o.x+o.w,o.y+s);}}});
    for(const s of[0,1]){const strip=flat?{x:o.x,y:s?o.y+o.h:o.y-.9,w:o.w,h:.9}:{x:s?o.x+o.w:o.x-.9,y:o.y,w:.9,h:o.h};if(![...waters,...rails].some(q=>touch(strip,q,0)))continue;const put=(m,w,color,dash)=>lines(color,w,.95,()=>{const v=s?-m:m;if(flat){c.moveTo(o.x,(s?o.y+o.h:o.y)+v);c.lineTo(o.x+o.w,(s?o.y+o.h:o.y)+v);}else{c.moveTo((s?o.x+o.w:o.x)+v,o.y);c.lineTo((s?o.x+o.w:o.x)+v,o.y+o.h);}},dash);put(.2,.4,INK.coping);put(.02,.09,'#3f4a44');put(.75,.12,'#b9a45c',[.9,.5]);}}
   for(const o of rails){soft(o,INK.ballast,.6,.9);specks({x:o.x-.7,y:o.y-.7,w:o.w+1.4,h:o.h+1.4},o.id,Math.min(120,Math.ceil((o.w+o.h)*1.6)),'#a09c8c',.6,.1);}
   // Voies ferrées et bois gardent leur peintre d'origine.
   const kept=all.filter(o=>o.kind==='rail'||o.kind==='forest');if(kept.length)need('DeadwallContextArt160','./context-art160.js')?.drawTerrain(c,g,p,{...plan,terrain160:kept},options);
   // Passage à niveau : la voie continue dans la chaussée entre deux tronçons alignés.
   for(const a of rails)for(const b of rails){const flat=a.w>=a.h;if(a===b||flat!==b.w>=b.h||Math.abs(flat?a.y-b.y:a.x-b.x)>.05)continue;const from=flat?a.x+a.w:a.y+a.h,to=flat?b.x:b.y,wide=flat?a.h:a.w,base=flat?a.y:a.x;if(!(to>from&&to-from<=12))continue;
    const rect=(s,u,l,w)=>flat?c.fillRect(s,base+u,l,w):c.fillRect(base+u,s,w,l);c.fillStyle='#6a6254';rect(from,-.25,to-from,wide+.5);c.fillStyle='#4d483e';for(let s=from+.6;s<to;s+=.62)rect(s,-.25,.05,wide+.5);c.fillStyle='#b0b0a0';for(const u of[.28,.72])rect(from,wide*u-.05,to-from,.1);}
  }finally{c.restore();}
  return true;
 }

 const drawn=new WeakMap();
 /* La desserte calculée refuse un lieu quand un carrefour touche son allée. L'allée existe pourtant : on la dessine, de l'entrée au bord
  * de la première chaussée rencontrée sur son axe. Aucun itinéraire ne la lit. */
 function access(world,p){
  if(!p?.drive||typeof world?.frontageFor!=='function'||typeof world.nearestRoad!=='function')return null;
  let map=drawn.get(world);if(!map)drawn.set(world,map=new Map());if(map.has(p.id))return map.get(p.id);
  let out=null;const f=world.frontageFor(p),{a,b,width}=p.drive,long=Math.min(R.maxAccess,Math.hypot(a.x-b.x,a.y-b.y));
  if(f&&!f.ok&&['foreign-road-corridor','shallow-join'].includes(f.reason)&&long>0){const k=Math.hypot(a.x-b.x,a.y-b.y),dx=(a.x-b.x)/k,dy=(a.y-b.y)/k;
   for(let s=0;s<=long;s+=R.step){const q={x:b.x+dx*s,y:b.y+dy*s},n=world.nearestRoad(q);if(!n||n.d>n.road.width/2)continue;
    if(s>R.step)out=Object.freeze({id:'access219:'+p.id,a:Object.freeze({x:q.x+dx*.6,y:q.y+dy*.6}),b:Object.freeze({...b}),width,z:0,roadClass:'frontage',lineCap:'butt',markings:false,road:n.road.id});break;}}
  if(map.size>=R.cache)map.delete(map.keys().next().value);map.set(p.id,out);return out;
 }
 return Object.freeze({RULES:R,zoneOf,surfaceOf,flare,ends,draw,access});
});
