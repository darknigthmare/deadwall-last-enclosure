/* Site surfaces follow existing geometry. No collision, speed, loot or save ownership. */
(function(root,factory){'use strict';const api=factory(root);root.DeadwallCodexSites162=api;
 if(typeof module==='object'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(root){'use strict';
 const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};
 const RULES=freeze({cell:.6,clearance:.52,pathWidth:.72,maxCells:80000,maxTargets:6,maxCache:24,maxTrails:3});
 // Ce qui mérite un chemin entretenu, du plus au moins fréquenté. Un banc, une caisse ou un composteur s'atteignent par l'herbe.
 const WORTH=new Map([['shed',0],['greenhouse',1],['container',2],['pool',3],['cropbed',4],['barbecue',5],['worktable',6]]);
 const MATERIALS=freeze({earth:{name:'Terre tassée',base:'#8c866c',edge:'#a09a7b'},gravel:{name:'Gravier stabilisé',base:'#929583',edge:'#aaa891'},paving:{name:'Dallage',base:'#a1a491',edge:'#c0bda4'},concrete:{name:'Béton de service',base:'#939d94',edge:'#afb4a4'},asphalt:{name:'Enrobé usé',base:'#697b73',edge:'#87978a'},rubble:{name:'Gravats tassés',base:'#818777',edge:'#a09b82'}});
 const rows=[
 ['residence','Maison et jardin',true,'gravel','Entrée, jardin arrière et annexes'],
 ['collective','Cour résidentielle partagée',false,'paving','Accès communs, vélos et déchets'],
 ['retail','Commerce et arrière-boutique',false,'paving','Accès clientèle séparé des équipements'],
 ['food','Alimentation et restauration',false,'paving','Terrasse, arrière-cour et livraisons'],
 ['workshop','Atelier et garage',false,'concrete','Accès aux établis, stocks et entretien'],
 ['hotel','Hébergement et cour de repos',false,'paving','Accès des chambres, terrasse et annexes'],
 ['health','Établissement de soins',false,'paving','Entrée et accès de service dégagés'],
 ['civic','Bâtiment public',false,'paving','Parvis et cour de maintenance'],
 ['education','École et connaissance',false,'paving','Cour commune et accès au matériel'],
 ['leisure','Loisirs et culture',false,'paving','Parvis et équipements existants'],
 ['logistics','Entrepôt et quai',false,'concrete','Manutention sans recouvrir les caisses'],
 ['industry','Site industriel',false,'concrete','Machines et stockage en place'],
 ['agriculture','Ferme et cultures',true,'earth','Cultures, remises et récupération d’eau'],
 ['forest','Site forestier',true,'gravel','Stockage du bois et matériel'],
 ['networks','Équipement de réseau',false,'concrete','Cour technique et maintenance'],
 ['transport','Transport et voirie',false,'asphalt','Supports existants seulement, sans ouvrage inventé'],
 ['security','Secours et protection',false,'concrete','Cour opérationnelle et stocks'],
 ['ruin','Lieu dégradé',true,'rubble','Passages conservés entre les vestiges']
 ];
 const PROFILES=freeze(Object.fromEntries(rows.map(([id,name,natural,material,purpose])=>[id,{id,name,natural,material,purpose}])));
 const FAMILIES=freeze({
 'Habitat individuel':'residence','Habitat collectif':'collective','Commerces non alimentaires':'retail',
 'Alimentation et restauration':'food','Services et petits ateliers':'workshop','Hôtellerie et hébergement':'hotel',
 'Santé':'health','Éducation et connaissance':'education','Administration et communauté':'civic',
 'Secours et protection civile':'security','Abris et souterrains':'security','Entrepôts et réserves':'logistics',
 'Automobile et carburant':'transport','Routes et ouvrages':'transport','Ferroviaire et transports collectifs':'transport',
 'Industrie et production':'industry','Énergie et communication':'networks','Eau et réseaux':'networks',
 'Agriculture':'agriculture','Forêts et filière bois':'forest','Mines et matériaux':'industry',
 'Ports et activités nautiques':'transport','Loisirs et culture':'leisure','Quartiers et agglomérations':'civic',
 'Ruines et lieux dégradés visitables':'ruin',habitat:'residence',commerce:'retail',industrie:'industry',public:'civic',rural:'agriculture',militaire:'security',transport:'transport',ruines:'ruin'});
 const BASE=freeze({residence:'residence',collective:'collective',alimentation:'food',restauration:'food',hebergement:'hotel',magasins:'retail',medical:'health',administration:'civic',education:'education',loisirs:'leisure',artisanat:'workshop',logistique:'logistics',industrie:'industry',campagne:'agriculture',reseaux:'networks',securite:'security',ruines:'ruin'});
 const getG=()=>root.DeadwallFrontierGeometry||(typeof require==='function'?require('./frontier-geometry.js'):null);
 const getR=()=>root.DeadwallCodex3000Runtime||(typeof require==='function'?require('./codex3000-runtime.js'):null);
 function describe(id){const card=getR()?.get(id);return card&&Object.hasOwn(FAMILIES,card.family)?PROFILES[FAMILIES[card.family]]:null;}
 function profileFor(p){
  if(p?.programme3000)return describe(p.programme3000)||PROFILES.retail;
  if(['cabin','sawmill'].includes(p?.type))return PROFILES.forest;
  if(p?.type==='garden'||p?.type==='marketgarden'||p?.type==='farmhouse')return PROFILES.agriculture;
  const detail=root.DeadwallSeedDetail157||(typeof require==='function'?require('./seed-detail157.js'):null);
  const family=detail?.typeFamily?.[p?.type];
  return family&&BASE[family]?PROFILES[BASE[family]]:describe(p?.codex)||PROFILES.retail;
 }
 const box=o=>({id:o.id,x:o.x,y:o.y,w:o.w,h:o.h});
 const positive=o=>o&&[o.x,o.y,o.w,o.h].every(Number.isFinite)&&o.w>0&&o.h>0;
 const over=(a,b,m=0)=>a.x<b.x+b.w+m&&a.x+a.w>b.x-m&&a.y<b.y+b.h+m&&a.y+a.h>b.y-m;
 function obstacles(p,detail,G=getG()){
  const out=[{id:p.id+':building',x:0,y:0,w:p.w,h:p.h}];
  // Even a traversable flower bed should not receive a gravel path through its crops.
  const protectedSurface=new Set(['cropbed','flowerbed','patio','planter','pool']);
  for(const o of [...(p.outdoor||[]),...(detail?.outdoor||[])])if(positive(o)&&!o.dressing160&&(o.solid!==false||protectedSurface.has(o.kind)))out.push(box(o));
  for(const car of p.parking||[]){if(!positive(car)||!Number.isFinite(car.a))continue;
   const q=[[0,0],[car.w,0],[car.w,car.h],[0,car.h]].map(([x,y])=>{const v=G.global(car,x,y);return G.local(p,v.x,v.y);});
   const x=Math.min(...q.map(v=>v.x)),y=Math.min(...q.map(v=>v.y));
   out.push({id:car.id,x,y,w:Math.max(...q.map(v=>v.x))-x,h:Math.max(...q.map(v=>v.y))-y});
  }
  return out;
 }
 /* `walls` (présentation) : murs du niveau. Les sentiers forment alors un tronc à embranchements courbes (`trails`)
  * vers les seuls équipements qui le justifient. Sans `walls`, tracé d'origine,
  * lu par la composition des jardins (src/codex-gardens171.js) : il décide de positions et ne change pas. */
 function build({seed,p,detail,geometry=getG(),walls=null}){
  if(!Number.isInteger(seed)||!p?.id||!positive({x:0,y:0,w:p.w,h:p.h})||!geometry)throw Error('Parcelle de surface invalide');
  const profile=profileFor(p),bounds={x:-11,y:-16,w:p.w+22,h:p.h+40},cell=RULES.cell;
  const cols=Math.ceil(bounds.w/cell),rows=Math.ceil(bounds.h/cell),size=cols*rows,barriers=obstacles(p,detail,geometry);
  const empty=reason=>freeze({version:162,profile,bounds,paths:[],pads:[],connected:[],unreachable:[],reason,cells:0});
  if(size>RULES.maxCells)return empty('grid-limit');
  const blocked=new Uint8Array(size),parent=new Int32Array(size);parent.fill(-2);
  const at=(x,y)=>{const a=Math.floor((x-bounds.x)/cell),b=Math.floor((y-bounds.y)/cell);return a<0||b<0||a>=cols||b>=rows?-1:b*cols+a;};
  const point=i=>({x:bounds.x+(i%cols+.5)*cell,y:bounds.y+(Math.floor(i/cols)+.5)*cell});
  const margin=RULES.clearance+cell/2;
  for(const o of barriers){const x0=Math.max(0,Math.ceil((o.x-margin-bounds.x)/cell-.5)),x1=Math.min(cols-1,Math.floor((o.x+o.w+margin-bounds.x)/cell-.5));
   const y0=Math.max(0,Math.ceil((o.y-margin-bounds.y)/cell-.5)),y1=Math.min(rows-1,Math.floor((o.y+o.h+margin-bounds.y)/cell-.5));
   if(x0<=x1&&y0<=y1)for(let y=y0;y<=y1;y++)blocked.fill(1,y*cols+x0,y*cols+x1+1);
  }
  for(let i=0;i<size;i++){const q=point(i);if(q.x-RULES.clearance<bounds.x||q.y-RULES.clearance<bounds.y||q.x+RULES.clearance>bounds.x+bounds.w||q.y+RULES.clearance>bounds.y+bounds.h)blocked[i]=1;}
  const clear=(a,b)=>!barriers.some(o=>geometry.segmentRect(a,b,{x:o.x-RULES.clearance,y:o.y-RULES.clearance,w:o.w+RULES.clearance*2,h:o.h+RULES.clearance*2}));
  const nearest=(q,reachable=false)=>{let result=-1,d=Infinity;const center=at(q.x,q.y);if(center<0)return -1;
   const cx=center%cols,cy=Math.floor(center/cols);
   for(let y=Math.max(0,cy-2);y<=Math.min(rows-1,cy+2);y++)for(let x=Math.max(0,cx-2);x<=Math.min(cols-1,cx+2);x++){
    const i=y*cols+x;if(blocked[i]||reachable&&parent[i]===-2)continue;const v=point(i),distance=(v.x-q.x)**2+(v.y-q.y)**2;
    if(distance<d&&distance<=1.5**2&&clear(q,v)){result=i;d=distance;}
   }return result;
  };
  const entry={x:p.w/2,y:-1.3},start=nearest(entry);if(start<0)return empty('entry-obstructed');
  const queue=new Int32Array(size);let head=0,tail=1;queue[0]=start;parent[start]=-1;
  const back={x:p.w/2,y:p.h+1.3},rear=walls&&!walls.some(b=>over(b,{x:p.w/2-.4,y:p.h-.6,w:.8,h:1}))?nearest(back):-1;
  if(rear>=0&&parent[rear]===-2){parent[rear]=-1;queue[tail++]=rear;}
  while(head<tail){const i=queue[head++],x=i%cols,y=Math.floor(i/cols);
   for(const n of [x>0?i-1:-1,x+1<cols?i+1:-1,y>0?i-cols:-1,y+1<rows?i+cols:-1])if(n>=0&&!blocked[n]&&parent[n]===-2){parent[n]=i;queue[tail++]=n;}
  }
  const targets=[{id:p.id+':rear-entry',points:[{x:p.w/2,y:p.h+1.3}]},{id:p.id+':garden-exit',points:[{x:p.w/2,y:p.h+23}]}];
  const equipment=new Set(['shed','greenhouse','pool','bench','worktable','workbench','container','waterButt','compost','cropbed','barbecue','playset','pallet','crateStack']);
  const fixtures=[...(p.outdoor||[]),...(detail?.outdoor||[])].filter(o=>positive(o)&&equipment.has(o.kind)&&!over(o,{x:0,y:0,w:p.w,h:p.h}));
  const rank=o=>['shed','greenhouse','pool','worktable','container'].includes(o.kind)?0:1;
  fixtures.sort((a,b)=>rank(a)-rank(b)||String(a.id).localeCompare(String(b.id)));
  for(const o of fixtures.slice(0,RULES.maxTargets-2))targets.push({id:o.id,points:[{x:o.x-1.2,y:o.y+o.h/2},{x:o.x+o.w+1.2,y:o.y+o.h/2},{x:o.x+o.w/2,y:o.y-1.2},{x:o.x+o.w/2,y:o.y+o.h+1.2}]});
  const paths=[],connected=[],unreachable=[],edges=new Set();
  if(walls){trails();return finish();}
  for(const target of targets){let goal=-1;
   for(const q of target.points){const n=nearest(q,true);if(n>=0&&(goal<0||Math.hypot(point(n).x-entry.x,point(n).y-entry.y)<Math.hypot(point(goal).x-entry.x,point(goal).y-entry.y)))goal=n;}
   if(goal<0){unreachable.push(target.id);continue;}connected.push(target.id);
   for(let n=goal;parent[n]>=0;n=parent[n]){const prev=parent[n],key=n<prev?n+':'+prev:prev+':'+n;if(edges.has(key))continue;edges.add(key);paths.push({a:point(prev),b:point(n)});}
  }
  return finish();
  /* Un tronc sort de chaque porte ; chaque destination utile s'y greffe là où le détour est le plus court, en courbe, et le chemin
   * s'arrête au bord de l'objet. Une cour de service déjà revêtue (frontier-art, 2 à 9 m derrière) n'a pas de sentier. */
  function trails(){
   const step=.5,far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),fenced=(detail?.outdoor||[]).some(o=>o.kind==='fence'&&o.y>p.h+18);
   const free=(a,b,own)=>!barriers.some(o=>o.id!==own&&geometry.segmentRect(a,b,{x:o.x-RULES.clearance,y:o.y-RULES.clearance,w:o.w+RULES.clearance*2,h:o.h+RULES.clearance*2}));
   const drawn=(line,own)=>{for(let k=1;k<line.length;k++)if(!free(line[k-1],line[k],own))return false;return true;};
   const curve=(a,c,b)=>{const n=Math.max(2,Math.ceil(far(a,b)/step));return Array.from({length:n+1},(_,k)=>{const t=k/n,r=1-t;return{x:r*r*a.x+2*r*t*c.x+t*t*b.x,y:r*r*a.y+2*r*t*c.y+t*t*b.y};});};
   const nets=[];if(rear>=0)nets.push({dir:1,nodes:[{x:p.w/2,y:p.h,s:0,dx:0,dy:1},{x:p.w/2,y:p.h+1.4,s:1.4,dx:0,dy:1}],used:false});
   nets.push({dir:-1,nodes:[{x:p.w/2,y:-1.3,s:1.3,dx:0,dy:-1}],used:false});
   const wanted=fixtures.filter(o=>WORTH.has(o.kind)).filter(o=>profile.natural||!(o.y<p.h+9&&o.y>p.h&&o.x>-8&&o.x<p.w+8));
   wanted.sort((a,b)=>WORTH.get(a.kind)-WORTH.get(b.kind)||String(a.id).localeCompare(String(b.id)));
   // Une seule culture et un seul abri de chaque sorte : le chemin mène au plus proche, pas à chacun.
   const goals=[],kinds=new Set();for(const o of wanted){if(kinds.has(o.kind)||goals.length>=RULES.maxTrails)continue;kinds.add(o.kind);goals.push({id:o.id,o});}
   if(fenced)goals.push({id:p.id+':garden-exit',o:{x:p.w/2-.5,y:p.h+22.6,w:1,h:.8}});
   const door=nets[0].nodes[0],mid=o=>({x:o.x+o.w/2,y:o.y+o.h/2});goals.sort((a,b)=>far(mid(b.o),door)-far(mid(a.o),door));
   for(const{id,o}of goals){
    let best=null;
    for(const net of nets)for(const n of net.nodes){
     const foot={x:Math.max(o.x,Math.min(o.x+o.w,n.x)),y:Math.max(o.y,Math.min(o.y+o.h,n.y))},m=mid(o),d=far(n,foot);if(d<.9)continue;
     // Pied au milieu de la face regardée, à un demi-pas de l'objet.
     const side=foot.x!==n.x&&(foot.y===n.y||Math.abs(foot.x-n.x)>Math.abs(foot.y-n.y)),end=side?{x:foot.x+(n.x<foot.x?-.45:.45),y:m.y}:{x:m.x,y:foot.y+(n.y<foot.y?-.45:.45)};
     const reach=far(n,end),ahead=((end.x-n.x)*n.dx+(end.y-n.y)*n.dy)/(reach||1);if(ahead<.25)continue; // jamais en arrière du tronc
     const cost=reach+.62*n.s+(1-ahead)*2;if(best&&cost>=best.cost)continue;
     const lead=Math.min(reach*.45,6),line=[curve(n,{x:n.x+n.dx*lead,y:n.y+n.dy*lead},end),[{x:n.x,y:n.y},end]].find(l=>drawn(l,o.id||id));
     if(line)best={cost,line,net,n};
    }
    if(!best)best=around(o,id);
    if(!best){unreachable.push(id);continue;}connected.push(id);best.net.used=true;
    let s=best.n.s;for(let k=1;k<best.line.length;k++){const a=best.line[k-1],b=best.line[k],l=far(a,b);if(l<1e-6)continue;s+=l;paths.push({a,b});best.net.nodes.push({...b,s,dx:(b.x-a.x)/l,dy:(b.y-a.y)/l});}
   }
   for(const net of nets)if(net.dir>0&&(net.used||!profile.natural))paths.unshift({a:{x:p.w/2,y:p.h},b:{x:p.w/2,y:p.h+(net.used?1.4:2.6)}});
   /* Contournement : chemin de la grille, tendu puis arrondi ; écarté s'il double la distance. */
   function around(o,id){
    let found=null;for(const q of[{x:o.x-1.2,y:o.y+o.h/2},{x:o.x+o.w+1.2,y:o.y+o.h/2},{x:o.x+o.w/2,y:o.y-1.2},{x:o.x+o.w/2,y:o.y+o.h+1.2}]){
     const goal=nearest(q,true);if(goal<0)continue;const chain=[];for(let n=goal;n>=0;n=parent[n])chain.push(point(n));chain.reverse();
     let line=[chain[0]];for(let i=0;i<chain.length-1;){let k=chain.length-1;while(k>i+1&&!free(chain[i],chain[k]))k--;line.push(chain[k]);i=k;}
     const net=nets.find(v=>far(v.nodes.at(v.dir>0?1:0)||v.nodes[0],line[0])<2);if(!net)continue;const n=net.nodes[net.dir>0?1:0];line[0]={x:n.x,y:n.y};
     let length=0;for(let i=1;i<line.length;i++)length+=far(line[i],line[i-1]);if(length>far(line[0],line.at(-1))*1.5+1.5)continue;
     for(let r=0;r<3;r++){const soft=[line[0]];for(let i=0;i<line.length-1;i++){const a=line[i],b=line[i+1];soft.push({x:a.x*.75+b.x*.25,y:a.y*.75+b.y*.25},{x:a.x*.25+b.x*.75,y:a.y*.25+b.y*.75});}soft.push(line.at(-1));if(!drawn(soft,o.id||id))break;line=soft;}
     if(drawn(line,o.id||id)&&(!found||length<found.cost))found={cost:length,line,net,n};}
    return found;
   }
  }
  function finish(){
  const pads=fixtures.filter(o=>['shed','greenhouse','worktable','workbench','container','barbecue'].includes(o.kind)).slice(0,8).map(o=>({id:o.id,x:o.x,y:o.y,w:o.w,h:o.h,material:profile.natural?'gravel':'concrete'}));
  return freeze({version:162,profile,bounds,paths,pads,connected,unreachable,entry:point(start),reason:null,cells:size});
  }
 }
 const caches=new WeakMap();
 function forWorld(world,p){
  if(!world||world.generation<7||!p||typeof world.detailAt!=='function')return null;
  let cache=caches.get(world);if(!cache){cache=new Map();caches.set(world,cache);}
  const detail=world.detailAt(p,0),key=p.id,signature=[p.x,p.y,p.a,p.w,p.h].join(':');
  const old=cache.get(key);if(old&&old.detail===detail&&old.signature===signature){cache.delete(key);cache.set(key,old);return old.value;}
  const value=build({seed:world.seed,p,detail,walls:world.plan?.(p,0)?.walls||null});cache.set(key,{detail,signature,value});
  if(cache.size>RULES.maxCache)cache.delete(cache.keys().next().value);return value;
 }
 function cacheSize(world){return caches.get(world)?.size||0;}
 function draw(c,site){if(!c||!site)return false;const material=MATERIALS[site.profile.material],b=site.bounds;
  c.save();try{c.beginPath();c.rect(b.x,b.y,b.w,b.h);c.clip();
   for(const p of site.pads){c.fillStyle=MATERIALS[p.material].base;c.fillRect(p.x,p.y,p.w,p.h);root.DeadwallMatter219?.wash(c,p.material==='gravel'?'gravel':'concrete',p.x,p.y,p.w,p.h);}
   c.lineCap='round';c.lineJoin='round';
   // Sentier de jardin : terre usée à bords fondus. Cour de service : dallage bordé.
   if(site.profile.natural){c.globalAlpha*=.17;c.strokeStyle=MATERIALS.earth.base;for(const k of[1.7,1.35,1,.65]){c.lineWidth=RULES.pathWidth*k;c.beginPath();for(const s of site.paths){c.moveTo(s.a.x,s.a.y);c.lineTo(s.b.x,s.b.y);}c.stroke();}
    const worn=root.DeadwallMatter219?.over(c,'soil');if(worn){c.globalAlpha=.6;c.strokeStyle=worn;c.lineWidth=RULES.pathWidth;c.stroke();}return true;}
   c.strokeStyle=material.edge;c.lineWidth=RULES.pathWidth;
   c.beginPath();for(const s of site.paths){c.moveTo(s.a.x,s.a.y);c.lineTo(s.b.x,s.b.y);}c.stroke();
   c.strokeStyle=material.base;c.lineWidth=RULES.pathWidth*.72;c.stroke();
   // Dallage usé : couleur terreuse, grain et bords encrassés (src/matter219.js).
   const worn=root.DeadwallMatter219?.over(c,'concrete');if(worn){c.strokeStyle='rgba(112,104,84,.62)';c.lineWidth=RULES.pathWidth;c.stroke();c.strokeStyle='rgba(40,38,28,.14)';for(const k of[1.5,1.22]){c.lineWidth=RULES.pathWidth*k;c.stroke();}c.strokeStyle=worn;c.lineWidth=RULES.pathWidth;c.stroke();}return true;
  }finally{c.restore();}
 }
 return freeze({RULES,MATERIALS,PROFILES,FAMILIES,describe,profileFor,obstacles,build,forWorld,cacheSize,draw});
});
