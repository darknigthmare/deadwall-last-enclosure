// Vraie Terre 219 : la cité posée sur un lieu réel (docs/REAL_EARTH_219.md). Module pur, sans réseau ni tirage.
// Il lit une zone de carte (couches en mètres du refuge, altitude) et rend la même carte locale que src/world-local217.js :
// relief vrai par paliers de 4 m, eau, rues à leur largeur, milieux, plus les emprises et hauteurs des vrais bâtiments.
(function(root,factory){
 const node=typeof module==='object'&&module.exports,get=(name,file)=>root[name]||(node?require(file):null);
 const api=factory(get('DeadwallCore','./core.js'),get('DeadwallWorldLocal217','./world-local217.js'),node?require('./earth-data219.js'):root.DeadwallEarthData219);
 if(node)module.exports=api;else root.DeadwallEarthCity219=api;
})(globalThis,function(C,L,D){
 'use strict';
 const R=C.EarthRules219,S=R.frame,K=L.KIND,SIDES=L.SIDES,DX=[1,-1,0,0],DY=[0,0,1,-1],round=n=>Math.round(n*100)/100;
 const BIOMES=[...C.BiomeRules135.defs,...C.EcologyRules164.defs].map(d=>d.id),biome=id=>BIOMES.indexOf(id);
 const drawn=t=>t.brunnel!=='tunnel'&&!(Number(t.layer)<0)&&!t.indoor;
 const roadCode=t=>R.roads.codes[t.class]||0,roadWidth=t=>R.roads.metres[t.class]||0;

 // Relief : les altitudes relevées comptent parfois les toits. Médiane sur 40 m, qui garde les vraies falaises, puis lissage.
 function relief(altitude,box,step=R.relief.lattice){
  const pad=4,n=Math.ceil(box.size/step)+1+2*pad,raw=new Float32Array(n*n),mid=new Float32Array(n*n),out=new Float32Array(n*n),at=(a,i,j)=>a[Math.max(0,Math.min(n-1,j))*n+Math.max(0,Math.min(n-1,i))];
  for(let j=0;j<n;j++)for(let i=0;i<n;i++)raw[j*n+i]=altitude(box.x+(i-pad)*step,box.y+(j-pad)*step);
  const list=[];for(let j=0;j<n;j++)for(let i=0;i<n;i++){list.length=0;for(let b=-2;b<3;b++)for(let a=-2;a<3;a++)list.push(at(raw,i+a,j+b));list.sort((a,b)=>a-b);mid[j*n+i]=list[12];}
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){let s=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)s+=at(mid,i+a,j+b)*(2-Math.abs(a))*(2-Math.abs(b));out[j*n+i]=s/16;}
  const height=(x,y)=>{const u=(x-box.x)/step+pad,v=(y-box.y)/step+pad,i=Math.floor(u),j=Math.floor(v),f=u-i,g=v-j;return(at(out,i,j)*(1-f)+at(out,i+1,j)*f)*(1-g)+(at(out,i,j+1)*(1-f)+at(out,i+1,j+1)*f)*g;};
  // Pente réelle (0,5 = 50 %), mesurée sur 8 m.
  const slope=(x,y)=>Math.hypot(height(x+4,y)-height(x-4,y),height(x,y+4)-height(x,y-4))/8;
  return{height,slope};
 }

 // Milieux du jeu d'après l'occupation réelle du sol.
 // `dense` : maille de cœur bâti, où le sol est de la friche minérale et non du pré ; parcs, bois et cultures relevés gardent leur milieu.
 function cover(grid,layers,put,dense=null){
  for(const f of layers.landuse||[]){const b=R.landuse[f.tags.class];if(b)D.fill(grid,f.parts,i=>put(i,biome(b)));}
  if(dense)for(let i=0;i<grid.n*grid.n;i++)if(dense(i%grid.n,Math.floor(i/grid.n)))put(i,biome('brownfield'));
  for(const f of layers.landcover||[]){const b=R.landcover[f.tags.subclass]||R.landcover[f.tags.class];if(b)D.fill(grid,f.parts,i=>put(i,biome(b)));}
 }
 // Climat d'un lieu : l'altitude refroidit comme la latitude.
 const climate=(lat,altitude)=>R.climates.list.find(c=>Math.abs(lat)+Math.max(0,altitude)/R.climates.lapse<c.to);
 // Végétation du climat, sur des milieux déjà relevés. Sans climat (campagne plus ancienne), rien ne change.
 // Manière de bâtir d'un lieu ; une tour sur deux environ est vitrée, partout.
 const manner=(lat,lon)=>R.manners.list.find(m=>m.zones.some(z=>lat>=z[0]&&lon>=z[1]&&lat<=z[2]&&lon<=z[3]))||R.manners.plain;
 function acclimate(biomes,id){const land=R.climates.list.find(c=>c.id===id)?.land;if(land)for(const[a,b]of Object.entries(land)){const from=biome(a),to=biome(b);for(let i=0;i<biomes.length;i++)if(biomes[i]===from)biomes[i]=to;}return biomes;}
 // Part bâtie autour d'un point : `mask` carré de côté `n`, moyenne sur `reach` cases de chaque côté.
 function density(mask,n,reach){
  const W=n+1,sum=new Int32Array(W*W);for(let y=0;y<n;y++)for(let x=0;x<n;x++)sum[(y+1)*W+x+1]=(mask[y*n+x]?1:0)+sum[y*W+x+1]+sum[(y+1)*W+x]-sum[y*W+x];
  return(x,y)=>{const l=Math.max(0,x-reach),r=Math.min(n,x+reach+1),t=Math.max(0,y-reach),b=Math.min(n,y+reach+1);return(sum[b*W+r]-sum[t*W+r]-sum[b*W+l]+sum[t*W+l])/((r-l)*(b-t));};
 }
 function waters(grid,layers,put){
  for(const f of layers.waterway||[])if(f.type===2&&drawn(f.tags))D.stroke(grid,f.parts,R.water.widths[f.tags.class]||2,i=>put(i,f.tags.class==='river'?3:4));
  for(const f of layers.water||[])if(f.type===3&&drawn(f.tags))D.fill(grid,f.parts,i=>put(i,f.tags.class==='ocean'?1:f.tags.class==='river'?3:2));
 }
 function streets(grid,layers,put){for(const f of layers.transportation||[]){const code=roadCode(f.tags);if(f.type===2&&code&&drawn(f.tags))D.stroke(grid,f.parts,roadWidth(f.tags),i=>put(i,code,f.tags));}}

 // Voies ferrées à l'air libre : ni métro souterrain, ni tunnel.
 // Voies à pied : la carte les range à part, sous-classe comprise. Elles deviennent des rues étroites ; les trottoirs qui doublent une rue sont
 // omis, leurs passerelles gardées. Couches nouvelles : celles du cache des cartes ne changent pas.
 function foot(area){
  const Q=R.roads,G2=Q.near,busy=new Set(),list=area.layers.transportation||[],key=(x,y)=>Math.floor(x/G2)+','+Math.floor(y/G2);
  const along=(p,visit)=>{for(let i=0;i+3<p.length;i+=2){const dx=p[i+2]-p[i],dy=p[i+3]-p[i+1],k=Math.max(1,Math.ceil(Math.hypot(dx,dy)/6));for(let s=0;s<=k;s++)visit(p[i]+dx*s/k,p[i+1]+dy*s/k);}};
  for(const f of list)if(f.type===2&&Q.codes[f.tags.class]&&drawn(f.tags))for(const p of f.parts)along(p,(x,y)=>busy.add(key(x,y)));
  const beside=p=>{let n=0,m=0;along(p,(x,y)=>{n++;let hit=false;for(let b=-1;b<=1&&!hit;b++)for(let a=-1;a<=1;a++)if(busy.has(key(x+a*G2,y+b*G2))){hit=true;break;}if(hit)m++;});return m*2>n;};
  const walks=[];for(const f of list){const name=f.type===2&&f.tags.class==='path'&&drawn(f.tags)&&Q.foot[f.tags.subclass];if(!name)continue;const parts=name==='promenade'||f.tags.brunnel==='bridge'?f.parts:f.parts.filter(p=>!beside(p));if(parts.length)walks.push({...f,tags:{...f.tags,class:name},parts});}
  return walks.length?{...area,layers:{...area.layers,transportation:list.concat(walks)}}:area;
 }
 const tracks=layers=>(layers.transportation||[]).filter(f=>f.type===2&&R.rails.classes.includes(f.tags.class)&&drawn(f.tags));
 // Tronçons de `cut` m au plus d'une cité, en décimètres ; le disque de fondation reste libre.
 function sidings(layers){const out=[],L=R.rails;for(const f of tracks(layers))for(const p of f.parts)for(let i=0;i+3<p.length;i+=2){const dx=p[i+2]-p[i],dy=p[i+3]-p[i+1],k=Math.max(1,Math.ceil(Math.hypot(dx,dy)/L.cut));
   for(let n=0;n<k&&out.length<L.most;n++){const q=[p[i]+dx*n/k,p[i+1]+dy*n/k,p[i]+dx*(n+1)/k,p[i+1]+dy*(n+1)/k];if(q.every(v=>Math.abs(v)<S/2)&&Math.hypot((q[0]+q[2])/2,(q[1]+q[3])/2)>R.site.flat)out.push(q.map(v=>Math.round((v+S/2)*10)));}}return out;}

 // Garde-corps des ponts d'une cité : tronçons en décimètres, là où le bord du tablier donne sur l'eau.
 function parapets(layers,open){const out=[],Q=R.bridges.city;for(const f of layers.transportation||[]){if(f.type!==2||f.tags.brunnel!=='bridge'||!roadCode(f.tags)||!drawn(f.tags))continue;const h=roadWidth(f.tags)/2;
   for(const p of f.parts)for(let i=0;i+3<p.length;i+=2){const dx=p[i+2]-p[i],dy=p[i+3]-p[i+1],l=Math.hypot(dx,dy),k=Math.max(1,Math.ceil(l/Q.cut));if(l<.1)continue;const nx=-dy/l,ny=dx/l;
    for(let n=0;n<k;n++)for(const s of [-1,1]){const at=(t,d)=>[p[i]+dx*t/k+nx*d*s,p[i+1]+dy*t/k+ny*d*s];if(out.length>=Q.most)return out;if(!open(...at(n+.5,h+1)))continue;const q=[...at(n,h+.2),...at(n+1,h+.2)];if(q.every(v=>Math.abs(v)<S/2))out.push(q.map(v=>Math.round((v+S/2)*10)));}}}return out;}

 // Place du refuge : le point demandé, ou le plus proche qui soit à sec, peu pentu et dégagé, à 400 m au plus.
 function settle(area){
  const step=8,reach=R.site.reach,n=2*reach/step,box={x:-reach,y:-reach,size:2*reach},grid={x:0,y:0,n},wet=new Uint8Array(n*n),built=new Uint8Array(n*n);
  const scaled=Object.fromEntries(['water','building','rail'].map(k=>[k,(k==='rail'?tracks(area.layers):area.layers[k]||[]).map(f=>({...f,parts:f.parts.map(p=>p.map(v=>(v+reach)/step))}))]));
  for(const f of scaled.water)if(f.type===3&&drawn(f.tags))D.fill(grid,f.parts,i=>wet[i]=1);for(const f of scaled.building)if(f.type===3)D.fill(grid,f.parts,i=>built[i]=1);
  // Une voie ferrée encombre la place comme un mur.
  for(const f of scaled.rail)D.stroke(grid,f.parts,1,i=>built[i]=1);
  const H=relief(area.altitude,box),k=Math.ceil(R.site.clear/step);let best=null;
  for(let j=k;j<n-k;j++)for(let i=k;i<n-k;i++){
   const x=box.x+(i+.5)*step,y=box.y+(j+.5)*step,far=Math.hypot(x,y);if(far>reach-R.site.clear)continue;
   let water=0,walls=0,cells=0;for(let b=-k;b<=k;b++)for(let a=-k;a<=k;a++){if(a*a+b*b>k*k)continue;cells++;water+=wet[(j+b)*n+i+a];walls+=built[(j+b)*n+i+a];}
   if(water)continue;const steep=H.slope(x,y),cost=far/R.site.walk+steep*R.site.slope+walls/cells*R.site.walls;if(steep>R.relief.cliff)continue;
   if(!best||cost<best.cost)best={x,y,cost,far};}
  if(!best)throw Error('Aucune terre ferme à moins de '+(reach-R.site.clear)+' m : choisissez un point sur la terre.');
  return best.far<=step?{x:0,y:0}:{x:best.x,y:best.y};
 }

 // Bâtiments réels : emprise au mètre, hauteur, et part dans le cadre. Le centre est déblayé pour la fondation.
 function buildings(grid,layers,blocked){
  const out=[],owner=new Uint16Array(S*S),list=(layers.building||[]).filter(f=>f.type===3&&!(f.tags.render_min_height>2)).flatMap(D.split);
  for(const f of list){
   const cells=[];let near=false;D.fill(grid,f.parts,(i,x,y)=>{cells.push(i);if(Math.hypot(x+.5-S/2,y+.5-S/2)<R.site.clear)near=true;});
   // Une même emprise revient dans deux tuiles voisines ou en plusieurs volumes : la première case prise compte.
   if(near)continue;const own=cells.filter(i=>!owner[i]&&!blocked(i));if(own.length<R.buildings.least)continue;
   const id=out.length+1;if(id>R.buildings.most)break;for(const i of own)owner[i]=id;
   out.push({id,height:Math.max(R.buildings.low,Math.min(R.buildings.high,Number(f.tags.render_height)||R.buildings.usual)),cells:own.length,
    parts:f.parts.map(p=>Array.from(p,v=>Math.round((v+S/2)*10)))});}
  return{list:out,owner};
 }

 // Côtés du siège sur un relief réel : un couloir de 24 m au moins ouvre le côté, sinon c'est un passage à tenir.
 // `spans` : à largeur égale, le passage signalé est le pont, pas la rive. Cités relevées avec leurs garde-corps ; les autres ne changent pas.
 function sidesOf(g,spans=false){
  const{S,levels,water,roads,deep}=g,size=S*S,centre=(S/2)*S+S/2,can=L.mover(g),N=L.RULES.narrow,r0=Math.floor(N/2);
  const flow=(free,clear,least)=>{const from=new Int32Array(size).fill(-2),list=[centre];from[centre]=-1;for(let q=0;q<list.length;q++){const i=list[q],x=i%S,y=(i-x)/S;for(let k=0;k<4;k++){const a=x+DX[k],b=y+DY[k];if(a<0||b<0||a>=S||b>=S)continue;const j=b*S+a;if(from[j]===-2&&free(j)&&(!clear||clear[j]>=least)&&can(i,j,k)){from[j]=i;list.push(j);}}}return from;};
  // Dégagement : distance à la première case d'eau, ou au premier ressaut infranchissable.
  const clearance=free=>{const d=new Int16Array(size).fill(-1),q=[];for(let i=0;i<size;i++){const x=i%S,y=(i-x)/S;let shut=!free(i);for(let k=0;k<4&&!shut;k++){const a=x+DX[k],b=y+DY[k];if(a>=0&&b>=0&&a<S&&b<S)shut=!can(i,b*S+a,k);}if(shut){d[i]=0;q.push(i);}}
   for(let n=0;n<q.length;n++){const i=q[n],x=i%S,y=(i-x)/S;for(let k=0;k<4;k++){const a=x+DX[k],b=y+DY[k];if(a<0||b<0||a>=S||b>=S)continue;const j=b*S+a;if(d[j]<0){d[j]=d[i]+1;q.push(j);}}}for(let i=0;i<size;i++)if(d[i]<0)d[i]=S;return d;};
  const dryFree=i=>!deep(i)&&(water[i]!==4||roads[i]>0),fordFree=i=>!deep(i),dryClear=clearance(dryFree),fordClear=clearance(fordFree);
  // Le refuge peut lui-même être à l'étroit : le couloir se mesure alors à sa propre largeur.
  const wideFrom=(free,clear)=>flow(free,clear,Math.min(r0,Math.max(1,clear[centre]))),dry=wideFrom(dryFree,dryClear),ford=wideFrom(fordFree,fordClear),all=flow(fordFree,null,0),out={};
  const narrow=side=>{for(let least=r0;least>=0;least--){const f=flow(fordFree,fordClear,least);for(let t=0;t<S;t++){let i=L.borderCell(S,side,t);if(f[i]===-2)continue;let tight=i;for(;i>=0;i=f[i])if(fordClear[i]<fordClear[tight]||spans&&fordClear[i]===fordClear[tight]&&water[i]===3&&water[tight]!==3)tight=i;const bridge=water[tight]===3;
    return{kind:bridge?'pont':'goulet',x:tight%S+.5,y:Math.floor(tight/S)+.5,width:Math.max(1,Math.min(N-1,2*least+1)),low:levels[tight],high:levels[tight],col:null,cut:false};}}return null;};
  for(const side of SIDES){
   const cell=t=>L.borderCell(S,side,t),spans=f=>L.segments(S,t=>f[cell(t)]!==-2),total=l=>l.reduce((n,s)=>n+s.width,0);
   const reached=spans(all),open=spans(dry),slow=spans(ford);let status,width=0,lanes=[],passages=[],cause=null,blocker=null;
   if(total(open)>=N){status='ouvert';lanes=open;width=total(open);}
   else if(total(slow)>=N){status='ralenti';lanes=slow;width=total(slow);}
   else if(reached.length){status='passage';lanes=reached;passages=[narrow(side)];width=passages[0].width;}
   else{status='clos';const seen=[0,0,0,0,0];for(let t=0;t<S;t++)seen[water[cell(t)]]++;const wet=seen[1]+seen[2]+seen[3];cause=wet*2>S?'eau':'falaise';if(cause==='eau')blocker=['','sea','lake','river'][[1,2,3].reduce((a,b)=>seen[b]>seen[a]?b:a)];}
   out[side]=Object.freeze({side,status,width,share:round(width/S),cause,water:blocker,lanes:Object.freeze(lanes),entries:Object.freeze(reached),passages:Object.freeze(passages.map(Object.freeze))});}
  return Object.freeze(out);
 }

 // Relevé d'un lieu : tout ce qu'il faut figer dans la sauvegarde pour rebâtir la même cité sans connexion.
 function survey(area,lat=null){
  const box={x:-S/2,y:-S/2,size:S},grid={x:box.x,y:box.y,n:S},size=S*S,H=relief(area.altitude,box),levels=new Uint8Array(size),biomes=new Uint8Array(size).fill(biome('meadow')),water=new Uint8Array(size),roads=new Uint8Array(size),passes=new Uint8Array(size);
  const mask=new Uint8Array(size);for(const f of area.layers.building||[])if(f.type===3)D.fill(grid,f.parts,i=>mask[i]=1);const part=density(mask,S,R.urban.reach);
  cover(grid,area.layers,(i,b)=>biomes[i]=b,(x,y)=>part(x,y)>=R.urban.share);
  waters(grid,area.layers,(i,w)=>{if(!water[i]||w<water[i])water[i]=w;});
  // Un pont franchit aussi un lac, un canal large ou un bras de mer : sous lui, l'eau se passe comme une rivière.
  streets(grid,area.layers,(i,code,tags)=>{if(tags.brunnel==='bridge'&&(water[i]===1||water[i]===2))water[i]=3;if(water[i]!==1&&water[i]!==2&&(!roads[i]||code<roads[i]))roads[i]=code;});
  const mid=(S/2)*S+S/2,base=H.height(0,0),step=R.relief.step,q=new Int16Array(size);let low=Infinity;
  // Fondation : un disque plat et sec au niveau du refuge.
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x,d=Math.hypot(x+.5-S/2,y+.5-S/2);q[i]=d<R.site.flat?0:Math.round((H.height(grid.x+x+.5,grid.y+y+.5)-base)/step);if(d<R.site.flat){water[i]=0;if(d<R.site.core)roads[i]=0;}if(water[i]!==1&&q[i]<low)low=q[i];}
  for(let i=0;i<size;i++)levels[i]=water[i]===1?0:Math.min(R.relief.levels,1+q[i]-low);
  // Une étendue d'eau est plane : chaque nappe prend le niveau le plus bas de ses rives.
  const seen=new Uint8Array(size);for(let s=0;s<size;s++){if(seen[s]||(water[s]!==2&&water[s]!==3))continue;const list=[s];seen[s]=1;let min=255;for(let n=0;n<list.length;n++){const i=list[n],x=i%S,y=(i-x)/S;min=Math.min(min,levels[i]);for(let k=0;k<4;k++){const a=x+DX[k],b=y+DY[k];if(a<0||b<0||a>=S||b>=S)continue;const j=b*S+a;if(!seen[j]&&water[j]===water[s]){seen[j]=1;list.push(j);}}}if(water[s]===2)for(const i of list)if(!roads[i])levels[i]=min;}
  // Une pente se monte, une paroi non ; une rue franchit toujours un palier.
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x;for(const[bit,j,ok]of [[1,i+1,x<S-1],[2,i+S,y<S-1]]){if(!ok)continue;const gap=Math.abs(levels[i]-levels[j]);if(!gap)continue;const road=roads[i]&&roads[j],wet=water[i]===1||water[j]===1;
   if(wet?gap===1:gap===1&&(road||H.slope(grid.x+x+.5,grid.y+y+.5)<R.relief.cliff)||road&&gap<3)passes[i]|=bit;}}
  const deep=i=>water[i]===1||water[i]===2||(water[i]===3&&!roads[i]),B=buildings(grid,area.layers,i=>deep(i)||roads[i]>0);
  const altitude=round(base);if(lat!==null)acclimate(biomes,climate(lat,altitude).id);
  const open=(x,y)=>{const a=Math.floor(x+S/2),b=Math.floor(y+S/2),i=b*S+a;return a>=0&&b>=0&&a<S&&b<S&&water[i]>0&&!roads[i];};
  return{version:R.version,rails:lat===null?[]:sidings(area.layers),parapets:parapets(area.layers,open),altitude,levels,biomes,water,roads,passes,built:Uint8Array.from(B.owner,v=>v?1:0),owner:B.owner,buildings:B.list};
 }

 // Carte locale jouable d'un relevé : mêmes champs, mêmes contrôles que la carte tirée.
 function local(s,seed,name='Lieu réel'){
  const size=S*S,{levels,biomes,water,roads,passes}=s,kinds=new Uint8Array(size),built=s.built,soaked=i=>water[i]===1||water[i]===2||(water[i]===3&&!roads[i]),deep=i=>built[i]===1||soaked(i),wet=i=>soaked(i)||(water[i]===4&&!roads[i]);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=y*S+x;if(wet(i)){kinds[i]=K.water;continue;}for(let k=0;k<4;k++){const a=x+DX[k],b=y+DY[k];if(a<0||b<0||a>=S||b>=S)continue;const j=b*S+a;if(levels[j]!==levels[i]&&!((k===0?passes[i]&1:k===1?passes[j]&1:k===2?passes[i]&2:passes[j]&2)))kinds[i]=K.cliff;else if(wet(j)&&!kinds[i])kinds[i]=K.shore;}}
  const depth=R.relief.ramp;for(let y=0;y<S;y++)for(let x=0;x<S;x++)for(const[bit,dx,dy]of [[1,1,0],[2,0,1]])if(passes[y*S+x]&bit)for(let d=1-depth;d<=depth;d++){const a=x+dx*d,b=y+dy*d;if(a>=0&&b>=0&&a<S&&b<S&&kinds[b*S+a]!==K.water&&Math.hypot(a+.5-S/2,b+.5-S/2)>=R.site.flat)kinds[b*S+a]=K.ramp;}
  const accesses=[];for(const side of SIDES)for(const e of L.segments(S,t=>roads[L.borderCell(S,side,t)]>0)){const at=(e.from+e.to)/2,code=roads[L.borderCell(S,side,Math.floor(at))];accesses.push(Object.freeze({kind:'route',side,x:side==='west'?0:side==='east'?S:at,y:side==='north'?0:side==='south'?S:at,at,road:side+e.from,class:['','regional','secondary','local'][code]||'local',width:e.width}));}
  const origin=512-S/2,canton=Object.freeze({id:'K0_0',seed,bounds:Object.freeze({x:0,y:0,w:1024,h:1024})}),site=Object.freeze({id:'K0_0:refuge',cliff:null,water:null,cols:[],plateau:Object.freeze({enclosure:0})});
  const out=L.fromGrid({canton,site,S,ramp:L.RULES.ramp,ox:origin,oy:origin,levels,biomes,water,passes,kinds,roads,built,accesses,cols:[],deep},seed,g=>sidesOf(g,s.parapets?.length>0)),check=L.siege(out);
  if(!check.ok)throw Error(check.enclosed?name+' : lieu coupé du monde par l’eau ou les parois. Aucun siège ni sortie possible, choisissez un point voisin.':'Relevé du lieu incohérent.');
  return out;
 }
 return Object.freeze({RULES:R,relief,cover,foot,tracks,climate,manner,acclimate,density,waters,streets,settle,survey,local,biome,drawn});
});
