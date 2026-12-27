// Vraie Terre 219 : un canton (1 km²) relevé autour du refuge (docs/REAL_EARTH_219.md). Module pur, sans réseau ni tirage.
// `survey` réduit une zone de carte à un extrait compact à conserver ; `canton` en refait un canton de la génération 12 :
// vraies routes, vrais bâtiments, vrais commerces à fouiller, plus un calque d'obstacles (bâtiments, eau, parois) au pas de 2 m.
(function(root,factory){
 const node=typeof module==='object'&&module.exports,get=(name,file)=>root[name]||(node?require(file):null);
 const api=factory(get('DeadwallCore','./core.js'),get('DeadwallWorldCantons217','./world-cantons217.js'),get('DeadwallWorldCantonGen217','./world-canton-gen217.js'),node?require('./earth-data219.js'):root.DeadwallEarthData219,node?require('./earth-city219.js'):root.DeadwallEarthCity219);
 if(node)module.exports=api;else root.DeadwallEarthRegion219=api;
})(globalThis,function(C,K,G,D,City){
 'use strict';
 const R=C.EarthRules219,Q=R.region,SIZE=K.SIZE,CELL=G.CELL,N=G.CELLS,M=SIZE/Q.cell,HALF=SIZE/2,WALL=1,WET=2,CLIFF=4,SEA=8,RIVER=16,UNDER=32;
 const dm=v=>Math.round(v*10),far=(x,y)=>Math.sqrt(x*x+y*y);
 // --- Suites d'octets : plages (valeur, longueur) en base64, lisibles sans connexion ---
 const B64=typeof btoa==='function'?btoa:null,A64=typeof atob==='function'?atob:null;
 function pack(bytes){let s='';for(let i=0;i<bytes.length;){const v=bytes[i];let n=1;while(i+n<bytes.length&&bytes[i+n]===v&&n<16383)n++;s+=n<128?String.fromCharCode(v,n):String.fromCharCode(v,128|n>>7,n&127);i+=n;}return B64(s);}
 function unpack(text,length){let s;try{s=A64(text);}catch{throw Error('Relevé illisible.');}const out=new Uint8Array(length);let at=0;for(let i=0;i<s.length;){const v=s.charCodeAt(i++);let n=s.charCodeAt(i++);if(n&128)n=(n&127)<<7|s.charCodeAt(i++);if(!(n>0)||at+n>length)throw Error('Relevé illisible.');out.fill(v,at,at+n);at+=n;}if(at!==length)throw Error('Relevé illisible.');return out;}

 // --- Relevé d'un canton (mètres du canton, en décimètres entiers) ---
 // `area` couvre le canton ; ses coordonnées sont en mètres du refuge, posé au centre de K0_0.
 const boxOf=(cx,cy)=>({x:cx*SIZE-HALF,y:cy*SIZE-HALF,size:SIZE});
 const clipLine=(ax,ay,bx,by)=>{let a=0,b=1;for(const[p,q]of [[ax-bx,ax],[bx-ax,SIZE-ax],[ay-by,ay],[by-ay,SIZE-ay]]){if(!p){if(q<0)return null;continue;}const t=q/p;if(p<0){if(t>a)a=t;}else if(t<b)b=t;if(a>b)return null;}return[ax+(bx-ax)*a,ay+(by-ay)*a,ax+(bx-ax)*b,ay+(by-ay)*b,a>0,b<1];};
 // Nom affiché : français s'il existe, sinon celui du pays.
 const title=t=>{const n=String(t['name:fr']||t.name||'').trim().slice(0,60);return n.charAt(0).toUpperCase()+n.slice(1);},metres=t=>Math.round(Number(t.ele))||0;
 // Noms relevés : [nature (0 lieu-dit, 1 eau, 2 sommet), x, y, nom, altitude]. Un point, ou le milieu d'un cours d'eau.
 function marks(take){
  const Z=R.names,out=[],seen=new Set(),add=(kind,f,p,k)=>{const n=title(f.tags),x=p[k],y=p[k+1];if(!n||out.length>=Z.most||!(x>=0&&y>=0&&x<SIZE&&y<SIZE)||seen.has(kind+n))return;seen.add(kind+n);out.push([kind,dm(x),dm(y),n,...(kind===2&&metres(f.tags)?[metres(f.tags)]:[])]);};
  const ranked=take('place').filter(f=>f.type===1&&Z.places.includes(f.tags.class)).sort((a,b)=>Z.places.indexOf(a.tags.class)-Z.places.indexOf(b.tags.class));
  for(const f of take('mountain_peak'))if(f.type===1&&Z.peaks.includes(f.tags.class))add(2,f,f.parts[0],0);
  for(const f of ranked)add(0,f,f.parts[0],0);
  for(const name of ['water_name','waterway'])for(const f of take(name))if(f.type===1||f.type===2&&City.drawn(f.tags))for(const p of f.parts)add(1,f,p,Math.floor(p.length/4)*2);
  return out;
 }
 // --- Ponts : un tablier de rive à rive, jamais au fond de la vallée ---
 const bridge=f=>f.type===2&&f.tags.brunnel==='bridge'&&City.drawn(f.tags)&&(R.roads.codes[f.tags.class]?1:R.rails.classes.includes(f.tags.class)?2:0);
 const long=p=>{let l=0;for(let i=0;i+3<p.length;i+=2)l+=far(p[i+2]-p[i],p[i+3]-p[i+1]);return l;};
 // Point d'une ligne le plus proche : écart, rang du segment et place dessus.
 function nearest(p,x,y){let best={d:Infinity,i:0,t:0};for(let i=0;i+3<p.length;i+=2){const dx=p[i+2]-p[i],dy=p[i+3]-p[i+1],l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-p[i])*dx+(y-p[i+1])*dy)/l)):0,d=far(p[i]+dx*t-x,p[i+1]+dy*t-y);if(d<best.d)best={d,i,t};}return best;}
 // Vrai si un pont du canton continue au-delà : il faut alors lire plus large pour connaître l'autre rive.
 const spans=(area,cx,cy)=>{const b=boxOf(cx,cy),inside=(x,y)=>x>=b.x&&y>=b.y&&x<b.x+b.size&&y<b.y+b.size;return(area.layers.transportation||[]).some(f=>bridge(f)&&f.parts.some(p=>{let i=0,o=0;for(let k=0;k<p.length;k+=2)inside(p[k],p[k+1])?i++:o++;return i>0&&o>0;}));};
 // Les cartes coupent un pont à chaque tuile et à chaque changement de voie : les tronçons bout à bout ne font qu'un ouvrage.
 function chains(list){
  const B=R.bridges,pieces=[];for(const f of list){const kind=bridge(f);if(kind)for(const p of f.parts){const l=long(p);if(l>1)pieces.push({kind,p:Array.from(p),l,width:kind===1?R.roads.metres[f.tags.class]:R.rails.ballast+1});}}
  pieces.sort((a,b)=>b.l-a.l||a.p[0]-b.p[0]||a.p[1]-b.p[1]||b.width-a.width);
  for(const q of pieces){q.x0=q.y0=Infinity;q.x1=q.y1=-Infinity;for(let i=0;i<q.p.length;i+=2){q.x0=Math.min(q.x0,q.p[i]-B.join);q.x1=Math.max(q.x1,q.p[i]+B.join);q.y0=Math.min(q.y0,q.p[i+1]-B.join);q.y1=Math.max(q.y1,q.p[i+1]+B.join);}}
  const reverse=p=>{const r=[];for(let i=p.length-2;i>=0;i-=2)r.push(p[i],p[i+1]);return r;},out=[],used=new Set();
  for(const a of pieces){if(used.has(a))continue;used.add(a);let p=a.p,width=a.width;
   for(let turn=0;turn<2;turn++){for(let grown=true;grown;){grown=false;const n=p.length,x=p[n-2],y=p[n-1],ux=x-p[n-4],uy=y-p[n-3];
     for(const q of pieces){if(used.has(q)||q.kind!==a.kind||x<q.x0||x>q.x1||y<q.y0||y>q.y1)continue;const k=nearest(q.p,x,y);if(k.d>B.join)continue;
      let tail=null;for(const t of [q.p.slice(k.i+2),reverse(q.p.slice(0,k.i+2))]){if(t.length<2||far(t[0]-x,t[1]-y)<.05&&t.length<4)continue;const l=far(t[0]-x,t[1]-y)+long(t),e=far(t[0]-x,t[1]-y)<.05?2:0;if(l>B.join&&(t[e]-x)*ux+(t[e+1]-y)*uy>0&&(!tail||l>tail.l))tail={t:t.slice(e),l};}
      if(!tail)continue;used.add(q);p=p.concat(tail.t);width=Math.max(width,q.width);grown=true;break;}}
    p=reverse(p);}
   // Un tronçon relevé deux fois (bord de tuile) est déjà dans l'ouvrage.
   for(const q of pieces)if(!used.has(q)&&q.kind===a.kind&&[0,Math.floor(q.p.length/4)*2,q.p.length-2].every(i=>nearest(p,q.p[i],q.p[i+1]).d<=B.join))used.add(q);
   out.push({kind:a.kind,width,p,l:long(p)});}
  return out;
 }
 // Tabliers vus d'un canton : [genre (1 rue, 2 rail), largeur, x, y, altitude, distance au début…] en décimètres.
 function decks(wide,box){
  const B=R.bridges,W=wide.box,known=(x,y)=>x>=W.x&&y>=W.y&&x<=W.x+W.size&&y<=W.y+W.size,done=[],out=[],G2=Q.relief;
  // Même sol que celui du canton, d'où qu'on le lise : maille calée sur le refuge.
  const soil=(x,y)=>{const X=Math.floor(x/G2)*G2,Y=Math.floor(y/G2)*G2,H=City.relief(wide.altitude,{x:X,y:Y,size:G2},8),u=(x-X)/G2,v=(y-Y)/G2,h=(a,b)=>H.height(X+a*G2,Y+b*G2);return(h(0,0)*(1-u)+h(1,0)*u)*(1-v)+(h(0,1)*(1-u)+h(1,1)*u)*v;};
  const at=(c,k)=>{let s=0;for(let i=0;i<k.i;i+=2)s+=far(c.p[i+2]-c.p[i],c.p[i+3]-c.p[i+1]);return c.z(s+k.t*far(c.p[k.i+2]-c.p[k.i],c.p[k.i+3]-c.p[k.i+1]));};
  for(const c of chains(wide.layers.transportation||[])){
   const n=c.p.length,end=(x,y)=>{for(const o of done){const k=nearest(o.p,x,y);if(k.d<=B.join)return at(o,k);}return known(x,y)?soil(x,y):null;};let a=end(c.p[0],c.p[1]),b=end(c.p[n-2],c.p[n-1]);
   if(a===null&&b===null){const k=Math.floor(n/4)*2,x=Math.max(W.x,Math.min(W.x+W.size,c.p[k])),y=Math.max(W.y,Math.min(W.y+W.size,c.p[k+1]));a=b=soil(x,y)+B.open;}a??=b;b??=a;
   const rise=Math.min(B.rise,c.l*B.arch);c.z=s=>{const t=Math.max(0,Math.min(1,s/c.l));return a+(b-a)*t+4*rise*t*(1-t);};done.push(c);
   let run=null,s=0;const close=()=>{if(run&&run.length>=10)out.push(run);run=null;},add=(x,y,d)=>{const X=x-box.x,Y=y-box.y;run||=[c.kind,dm(c.width)];run.push(dm(X),dm(Y),dm(c.z(d)),dm(d));},seen=(x,y)=>x>box.x-24&&y>box.y-24&&x<box.x+SIZE+24&&y<box.y+SIZE+24;
   for(let i=0;i+3<n;i+=2){const x=c.p[i],y=c.p[i+1],dx=c.p[i+2]-x,dy=c.p[i+3]-y,l=far(dx,dy),k=Math.max(1,Math.ceil(l/B.step));for(let j=0;j<k;j++){const u=j/k,v=(j+1)/k;if(!seen(x+dx*u,y+dy*u)&&!seen(x+dx*v,y+dy*v)){close();continue;}if(!run)add(x+dx*u,y+dy*u,s+l*u);add(x+dx*v,y+dy*v,s+l*v);}s+=l;}
   close();}
  return out;
 }
 function survey(area,cx,cy,climate=null,wide=area){
  const box=boxOf(cx,cy),grid={x:0,y:0,n:M},L=area.layers,local=p=>{const q=new Float64Array(p.length);for(let i=0;i<p.length;i+=2){q[i]=p[i]-box.x;q[i+1]=p[i+1]-box.y;}return q;},touches=p=>{let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;for(let i=0;i<p.length;i+=2){l=Math.min(l,p[i]);r=Math.max(r,p[i]);t=Math.min(t,p[i+1]);b=Math.max(b,p[i+1]);}return r>0&&b>0&&l<SIZE&&t<SIZE;};
  const take=name=>(L[name]||[]).map(f=>({type:f.type,tags:f.tags,parts:f.parts.map(local)})).filter(f=>f.parts.some(touches));
  const half=parts=>parts.map(p=>p.map(v=>v/Q.cell)),raster=new Uint8Array(M*M),biomes=new Uint8Array(N*N).fill(City.biome('meadow'));
  const water=take('water').filter(f=>f.type===3&&City.drawn(f.tags)),streams=take('waterway').filter(f=>f.type===2&&City.drawn(f.tags)&&(R.water.widths[f.tags.class]||2)>=6);
  for(const f of water){const code=WET|(f.tags.class==='ocean'?SEA:f.tags.class==='river'?RIVER:0);D.fill(grid,half(f.parts),i=>raster[i]|=code);}for(const f of streams)D.stroke(grid,half(f.parts),R.water.widths[f.tags.class]/Q.cell,i=>raster[i]|=WET|RIVER);
  // Bâtiments : contour, hauteur ; `own` évite de peindre deux fois celui qui déborde sur le canton voisin.
  const buildings=[];
  for(const f of take('building').flatMap(D.split)){if(!touches(f.parts[0]))continue;if(f.type!==3||f.tags.render_min_height>2)continue;let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;for(const p of f.parts)for(let i=0;i<p.length;i+=2){l=Math.min(l,p[i]);r=Math.max(r,p[i]);t=Math.min(t,p[i+1]);b=Math.max(b,p[i+1]);}
   if((r-l)*(b-t)<R.buildings.least)continue;const x=(l+r)/2,y=(t+b)/2;
   // Autour du refuge, le terrain est déblayé : même règle que dans la cité (src/earth-city219.js).
   if(!cx&&!cy&&Math.abs(x-HALF)<200&&Math.abs(y-HALF)<200){let close=false;D.fill({x:HALF-R.site.clear,y:HALF-R.site.clear,n:2*R.site.clear},f.parts,(i,u,v)=>{if(far(u+.5-R.site.clear,v+.5-R.site.clear)<R.site.clear)close=true;});if(close)continue;}
   buildings.push({own:x>=0&&y>=0&&x<SIZE&&y<SIZE,h:Math.max(R.buildings.low,Math.min(R.buildings.high,Number(f.tags.render_height)||R.buildings.usual)),parts:f.parts});D.fill(grid,half(f.parts),i=>raster[i]|=WALL);}
  // Milieux par maille de 32 m : celui du centre de la maille ; le cœur bâti est minéral.
  const part=City.density(raster.map(v=>v&WALL),M,Math.round(R.urban.reach/Q.cell));
  City.cover({x:0,y:0,n:N},{landuse:take('landuse').map(f=>({...f,parts:f.parts.map(p=>p.map(v=>v/CELL))})),landcover:take('landcover').map(f=>({...f,parts:f.parts.map(p=>p.map(v=>v/CELL))}))},(i,b)=>biomes[i]=b,(x,y)=>part((x+.5)*CELL/Q.cell|0,(y+.5)*CELL/Q.cell|0)>=R.urban.share);
  City.acclimate(biomes,climate);
  // Routes : coupées au bord du canton ; un bout sur la couture porte un nom partagé avec le canton d'en face.
  const roads=[];
  for(const f of take('transportation')){const code=R.roads.codes[f.tags.class];if(f.type!==2||!code||!City.drawn(f.tags))continue;const width=R.roads.metres[f.tags.class];
   for(const p of f.parts){let run=null;const close=()=>{if(run&&run.length>=4)roads.push({code,width,points:run});run=null;};
    for(let i=0;i+3<p.length;i+=2){const c=clipLine(p[i],p[i+1],p[i+2],p[i+3]);if(!c){close();continue;}if(!run||c[4]){close();run=[c[0],c[1]];}if(far(c[2]-run[run.length-2],c[3]-run[run.length-1])>.05)run.push(c[2],c[3]);if(c[5])close();}
    close();}}
  // L'eau continue sous un tablier : la case se traverse, mais garde la marque de l'eau (campagnes à climat seulement).
  const over=climate?decks(wide,box):[];for(const q of over){const p=[];for(let i=2;i<q.length;i+=4)p.push(q[i]/10/Q.cell,q[i+1]/10/Q.cell);D.stroke(grid,[p],q[1]/10/Q.cell,i=>{if(raster[i]&WET)raster[i]|=UNDER;});}
  // Une rue ou un pont se traverse toujours : son emprise efface l'eau et les murs mal calés.
  for(const r of roads)D.stroke(grid,half([r.points]),r.width/Q.cell,i=>raster[i]&=~(WALL|WET));
  // Voies ferrées (campagnes à climat seulement) : décor, sauf leurs ponts qui se passent à pied.
  const rails=climate?take('transportation').filter(f=>City.tracks({transportation:[f]}).length):[];
  for(const f of rails)if(f.tags.brunnel==='bridge')D.stroke(grid,half(f.parts),R.rails.ballast/Q.cell,i=>raster[i]&=~WET);
  // Parois : pentes réelles trop raides pour un marcheur, hors des routes.
  const H=City.relief(area.altitude,box,8),on=new Uint8Array(M*M),n=SIZE/Q.relief+1,heights=[];for(const r of roads)D.stroke(grid,half([r.points]),(r.width+4)/Q.cell,i=>on[i]=1);
  for(let y=0;y<M;y+=4)for(let x=0;x<M;x+=4)if(H.slope(box.x+(x+2)*Q.cell,box.y+(y+2)*Q.cell)>=R.relief.cliff)for(let b=0;b<4;b++)for(let a=0;a<4;a++){const i=(y+b)*M+x+a;if(!on[i]&&!(raster[i]&WET))raster[i]|=CLIFF;}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)heights.push(dm(H.height(box.x+x*Q.relief,box.y+y*Q.relief)));
  const names=[];for(const f of take('transportation_name'))if(f.type===2&&f.tags.name&&names.length<200){const p=f.parts[0],k=Math.floor(p.length/4)*2;if(p[k]>=0&&p[k+1]>=0&&p[k]<SIZE&&p[k+1]<SIZE&&!names.some(o=>o[2]===f.tags.name))names.push([dm(p[k]),dm(p[k+1]),String(f.tags.name).slice(0,60)]);}
  const flat=p=>Array.from(p,dm);
  const pack0={version:R.version,cx,cy,raster:pack(raster),biomes:pack(biomes),heights,names,
   roads:roads.map(r=>[r.code,r.width,flat(r.points)]),buildings:buildings.map(b=>[b.own?1:0,Math.round(b.h),b.parts.map(flat)]),water:water.map(f=>f.parts.map(flat)),streams:streams.map(f=>[R.water.widths[f.tags.class],f.parts.map(flat)]),sites:[],marks:marks(take),...(rails.length?{rails:rails.flatMap(f=>f.parts.filter(touches).map(flat))}:{}),...(over.length?{decks:over}:{})};
  pack0.sites=places(take('poi'),buildings,roads);return pack0;
 }

 // Rectangle orienté le plus serré autour d'un contour (calé sur un de ses côtés).
 function oriented(p){let best=null;for(let i=0;i+3<p.length;i+=2){const dx=p[i+2]-p[i],dy=p[i+3]-p[i+1],l=far(dx,dy);if(l<1)continue;const u=dx/l,v=dy/l;let a=Infinity,b=-Infinity,c=Infinity,d=-Infinity;for(let k=0;k<p.length;k+=2){const s=p[k]*u+p[k+1]*v,t=p[k+1]*u-p[k]*v;a=Math.min(a,s);b=Math.max(b,s);c=Math.min(c,t);d=Math.max(d,t);}if(!best||(b-a)*(d-c)<best.area)best={area:(b-a)*(d-c),u,v,w:b-a,h:d-c,x:(a+b)/2*u-(c+d)/2*v,y:(a+b)/2*v+(c+d)/2*u};}return best;}
 const contains=(p,x,y)=>{let hit=false;for(let i=0,j=p.length-2;i<p.length;j=i,i+=2)if((p[i+1]>y)!==(p[j+1]>y)&&x<(p[j]-p[i])*(y-p[i+1])/(p[j+1]-p[i+1])+p[i])hit=!hit;return hit;};
 function street(roads,x,y){let best=null;roads.forEach((r,n)=>{for(let i=0;i+3<r.points.length;i+=2){const ax=r.points[i],ay=r.points[i+1],dx=r.points[i+2]-ax,dy=r.points[i+3]-ay,l=dx*dx+dy*dy,t=l?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/l)):0,px=ax+dx*t,py=ay+dy*t,d=far(px-x,py-y);if(!best||d<best.d)best={x:px,y:py,d,road:n};}});return best;}
 // Vrais lieux nommés, dans l'ordre d'utilité, chacun dans son vrai bâtiment ; puis quelques logements bien répartis.
 function places(pois,buildings,roads){
  const order=Object.keys(R.places),out=[],used=new Set(),rank=t=>{const a=order.indexOf(t.subclass);return a>=0?a:order.indexOf(t.class);};
  const add=(n,type,name)=>{
   const b=buildings[n];if(!b.own||used.has(n))return false;const o=oriented(b.parts[0]);if(!o)return false;let{w,h,u,v}=o;
   if(Math.min(w,h)<Q.least||Math.max(w,h)>Q.most)return false;const s=street(roads,o.x,o.y);if(!s||s.d>90)return false;
   // La façade (côté y = 0 du plan) regarde la rue la plus proche.
   const tx=s.x-o.x,ty=s.y-o.y;let a=0,best=-Infinity;for(let k=0;k<4;k++){const angle=Math.atan2(v,u)+k*Math.PI/2,score=Math.sin(angle)*tx-Math.cos(angle)*ty;if(score>best+1e-9){best=score;a=angle;if(k%2)[w,h]=[o.h,o.w];else[w,h]=[o.w,o.h];}}
   const reach=far(w,h)/2+Q.seam;if(o.x<reach||o.y<reach||o.x>SIZE-reach||o.y>SIZE-reach)return false;
   if(out.some(q=>far(q[2]/10-o.x,q[3]/10-o.y)<Math.max(Q.spacing,(far(w,h)+far(q[5]/10,q[6]/10))/2)))return false;
   used.add(n);out.push([type,Q.anonymous.includes(type)?'':String(name||'').slice(0,60),dm(o.x),dm(o.y),Math.round(a*1e4)/1e4,dm(w),dm(h),s.road,n]);return true;};
  const wanted=pois.filter(f=>f.type===1&&rank(f.tags)>=0).map((f,i)=>({f,i,r:rank(f.tags)})).sort((a,b)=>a.r-b.r||a.i-b.i),per={};
  for(const{f,r}of wanted){if(out.length>=Q.sites-Q.homes)break;const type=R.places[order[r]];if((per[type]||0)>=6)continue;const x=f.parts[0]?.[0],y=f.parts[0]?.[1],n=buildings.findIndex(b=>contains(b.parts[0],x,y));if(n>=0&&add(n,type,f.tags.name))per[type]=(per[type]||0)+1;}
  // Logements : pas régulier dans la liste des bâtiments, type selon la taille réelle.
  const step=Math.max(1,Math.floor(buildings.length/(Q.homes*2)));let homes=0;for(let n=0;n<buildings.length&&homes<Q.homes&&out.length<Q.sites;n+=step){const o=oriented(buildings[n].parts[0]);if(!o)continue;const s=o.w*o.h;if(add(n,s<90?'cabin':s<220?'house':s<420?'familyHouse':s<900?'apartments':'residence','')) homes++;}
  return out;
 }

 // --- Canton de la génération 12 --------------------------------------------------
 // `kept` : lieux déjà repérés par la campagne, gardés tels quels même si la carte source a changé depuis.
 function canton(p,seed,kept={}){
  if(!p||p.version!==R.version||!Number.isInteger(p.cx)||!Number.isInteger(p.cy)||!Array.isArray(p.roads)||!Array.isArray(p.sites))throw Error('Relevé de canton invalide.');
  const{cx,cy}=p,id=K.id(cx,cy),box=Object.freeze(K.bounds(cx,cy)),raster=unpack(p.raster,M*M),biomes=unpack(p.biomes,N*N),at=(x,y)=>Object.freeze({x:box.x+x/10,y:box.y+y/10});
  const levels=new Uint8Array(N*N).fill(1),zero=()=>new Uint8Array(N*N),altitudes=new Float32Array(N*N),g=SIZE/Q.relief+1;for(let y=0;y<N;y++)for(let x=0;x<N;x++)altitudes[y*N+x]=(p.heights[(y*2+1)*g+x*2+1]||0)/10;
  const edge=(x,y)=>x<=0?K.edge(cx,cy,'west').id:x>=SIZE*10?K.edge(cx,cy,'east').id:y<=0?K.edge(cx,cy,'north').id:y>=SIZE*10?K.edge(cx,cy,'south').id:null;
  const roads=[],crossings=[],add=(code,width,q)=>{
   const n=roads.length,points=[],cells=[];for(let i=0;i<q.length;i+=2)points.push(at(q[i],q[i+1]));
   for(let i=0;i+3<q.length;i+=2){const l=far(q[i+2]-q[i],q[i+3]-q[i+1])/10,k=Math.max(1,Math.ceil(l/8));for(let s=0;s<=k;s++){const x=Math.min(N-1,Math.max(0,Math.floor((q[i]+(q[i+2]-q[i])*s/k)/10/CELL))),y=Math.min(N-1,Math.max(0,Math.floor((q[i+1]+(q[i+3]-q[i+1])*s/k)/10/CELL))),c=y*N+x;if(cells[cells.length-1]!==c)cells.push(c);}}
   const e=edge(q[0],q[1]),from=e?e+':'+Math.round((q[0]<=0||q[0]>=SIZE*10?q[1]:q[0])/20):id+':bout:'+n;
   roads.push(Object.freeze({id:K.entityId(cx,cy,'route',n),class:Q.classes[code],width,from,deadEnd:!e,cells:Object.freeze(cells),points:Object.freeze(points)}));};
  const map=[];for(const[code,width,q]of p.roads){map.push(K.entityId(cx,cy,'route',roads.length));const last=q.length-2,a=edge(q[0],q[1]),b=edge(q[last],q[last+1]);
   if(b&&!a){const r=[];for(let i=last;i>=0;i-=2)r.push(q[i],q[i+1]);add(code,width,r);}
   else if(a&&b){let k=Math.max(2,Math.floor(q.length/4)*2),pts=q;if(q.length===4)pts=[q[0],q[1],Math.round((q[0]+q[2])/2),Math.round((q[1]+q[3])/2),q[2],q[3]];if(k>=pts.length-2)k=2;add(code,width,pts.slice(0,k+2));const r=[];for(let i=pts.length-2;i>=k;i-=2)r.push(pts[i],pts[i+1]);add(code,width,r);}
   else add(code,width,q);}
  const biomeAt=(x,y)=>G.BIOMES[biomes[Math.min(N-1,Math.max(0,Math.floor(y/10/CELL)))*N+Math.min(N-1,Math.max(0,Math.floor(x/10/CELL)))]];
  const list=p.sites.slice(),near=[];for(const[n,s]of Object.entries(kept)){while(list.length<=n)list.push(null);if(JSON.stringify(list[n])===JSON.stringify(s))continue;
   if(!near.length)for(const r of p.roads)near.push({points:r[2].map(v=>v/10)});const q=street(near,s[2]/10,s[3]/10),b=p.buildings.findIndex(o=>contains(o[2][0],s[2],s[3]));list[n]=[...s.slice(0,7),q?near.indexOf(q.road):-1,b];}
  const open=new Set(list.filter(Boolean).map(s=>s[8])),polygons=p.buildings.map(([own,h,parts],n)=>Object.freeze({own:!!own,h,site:open.has(n),parts:Object.freeze(parts.map(q=>{const a=new Float32Array(q.length);for(let i=0;i<q.length;i+=2){a[i]=q[i]/10;a[i+1]=q[i+1]/10;}return a;}))}));
  // Un bâtiment ouvert à la fouille a ses propres murs : son volume plein sort du calque.
  for(const b of polygons)if(b.site)D.fill({x:0,y:0,n:M},b.parts.map(q=>q.map(v=>v/Q.cell)),i=>raster[i]&=~WALL);
  const sites=list.map((s,n)=>{if(!s)return Object.freeze({id:K.entityId(cx,cy,'site',n),...at(0,0),level:1,biome:null,road:null,town:null,real:Object.freeze({type:null})});const[type,name,x,y,a,w,h,road]=s;return Object.freeze({id:K.entityId(cx,cy,'site',n),...at(x,y),level:1,biome:biomeAt(x,y),road:map[road],town:null,real:Object.freeze({type,name,a,w:w/10,h:h/10})});});
  const fabric=Object.freeze({cell:Q.cell,size:M,raster,buildings:Object.freeze(polygons),water:p.water,streams:p.streams,rails:p.rails||[],decks:p.decks||[],marks:p.marks||[],heights:p.heights,relief:Q.relief,names:p.names});
  const home=!cx&&!cy,foundation=home?Object.freeze({id:K.entityId(0,0,'d17',0),x:HALF,y:HALF,size:64,level:1,biome:biomeAt(HALF*10,HALF*10),interest:null,road:null,roadClass:null,plateau:Object.freeze({cells:N*N,cliffs:0,passes:0,open:0,shore:0,closed:false,enclosure:0}),cliff:null,water:null,cols:Object.freeze([])}):null;
  const c={version:G.RULES.version,generation:K.RULES.reservedGeneration,seed,cx,cy,id,bounds:box,cell:CELL,cells:N,levels,altitudes,east:new Int8Array(N*N),south:new Int8Array(N*N),passes:zero(),biomes,water:zero(),
   drain:Object.freeze({to:null,sink:null,flow:0,low:1}),crossings:Object.freeze(crossings),rivers:Object.freeze([]),lakes:Object.freeze([]),roads:Object.freeze(roads),hub:null,ramps:Object.freeze([]),bridges:Object.freeze([]),cols:Object.freeze([]),towns:Object.freeze([]),sites:Object.freeze(sites),foundation,fabric,
   counts:Object.freeze({cliffs:0,slopes:0,shore:0,sea:0,cols:0,cuts:0})};
  c.digest=G.digest(c);return Object.freeze(c);
 }
 // Canton pas encore relevé : terrain nu que personne ne franchit, remplacé dès que ses cartes arrivent. Jamais un paysage inventé.
 // Seuls les lieux déjà connus de la campagne (`kept`) y restent : une reprise les retrouve sans attendre les cartes.
 const BLANK=new Uint8Array(M*M).fill(WET);
 function unknown(cx,cy,seed,kept={}){
  const base=canton({version:R.version,cx,cy,raster:NO.raster,biomes:NO.biomes,heights:[],names:[],roads:[],buildings:[],water:[],streams:[],sites:[]},seed,kept);
  return Object.freeze({...base,fabric:Object.freeze({...base.fabric,raster:BLANK,unknown:true})});
 }
 const NO={raster:pack(new Uint8Array(M*M)),biomes:pack(new Uint8Array(N*N))};
 // --- Lecture du calque : coordonnées du monde (refuge au centre de K0_0) ---------
 // `mask` : ce qui arrête (WALL|WET|CLIFF pour marcher, WALL|CLIFF pour voir et tirer).
 function hit(c,x,y,r,mask){const f=c.fabric;if(!f)return false;const X=(x-c.bounds.x)/f.cell,Y=(y-c.bounds.y)/f.cell,q=r/f.cell,x0=Math.max(0,Math.floor(X-q)),x1=Math.min(f.size-1,Math.floor(X+q)),y0=Math.max(0,Math.floor(Y-q)),y1=Math.min(f.size-1,Math.floor(Y+q));for(let j=y0;j<=y1;j++)for(let i=x0;i<=x1;i++)if(f.raster[j*f.size+i]&mask){const dx=Math.max(i-X,0,X-i-1),dy=Math.max(j-Y,0,Y-j-1);if(dx*dx+dy*dy<q*q||!q)return true;}return false;}
 // --- Eau relevée, pour la faune et les berges -------------------------------------
 // Par case : distance à l'eau (hors de l'eau) ou au rivage (dedans), en cases, et nature de l'eau la plus proche. Calcul unique par canton.
 const SHORES=new WeakMap();
 function shores(c){
  let v=SHORES.get(c);if(v)return v;const r=c.fabric.raster,n=c.fabric.size,far=250,out=new Uint8Array(n*n).fill(far),into=new Uint8Array(n*n).fill(far),kind=new Uint8Array(n*n);let any=false;
  for(let i=0;i<n*n;i++)if(r[i]&WET){out[i]=0;kind[i]=r[i];any=true;}else into[i]=0;
  if(any)for(const s of [1,-1])for(let k=0;k<n*n;k++){const i=s>0?k:n*n-1-k,x=i%n,y=(i-x)/n;for(const[ok,j]of [[s>0?x>0:x<n-1,i-s],[s>0?y>0:y<n-1,i-s*n]]){if(!ok)continue;if(out[j]+1<out[i]){out[i]=out[j]+1;kind[i]=kind[j];}if(into[j]+1<into[i])into[i]=into[j]+1;}}
  SHORES.set(c,v={any,out,into,kind});return v;
 }
 // Eau en un point : `null` si le canton n'en a pas.
 function waterAt(c,x,y){
  const s=shores(c),f=c.fabric;if(!s.any)return null;const i=Math.min(f.size-1,Math.max(0,Math.floor((y-c.bounds.y)/f.cell)))*f.size+Math.min(f.size-1,Math.max(0,Math.floor((x-c.bounds.x)/f.cell))),k=s.kind[i];
  return{water:s.out[i]===0,distance:Math.max(0,s.out[i]-.5)*f.cell*(s.out[i]?1:0),shore:s.into[i]*f.cell,kind:k&SEA?'sea':k&RIVER?'river':'lake',salt:!!(k&SEA)};
 }
 // --- Horizon : altitudes (m) et nature du sol à grands pas, pour la seule vue lointaine ---
 const FAR=Object.freeze({water:255,ice:254,town:253});
 // `x`,`y` : centre en coordonnées du monde ; les cartes, elles, comptent en mètres du refuge.
 function horizon(area,x,y,lat){
  const Z=R.horizon,step=Z.step,n=Math.round(2*Z.reach/step),x0=x-Z.reach,y0=y-Z.reach,o=boxOf(0,0),heights=new Int16Array((n+1)*(n+1)),soil=new Uint8Array(n*n),L=area.layers;
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)heights[j*(n+1)+i]=Math.round(area.altitude(x0+i*step+o.x,y0+j*step+o.y));
  const fill=(list,code)=>{for(const f of list||[]){if(f.type!==3)continue;const v=typeof code==='function'?code(f.tags):code;if(v)D.fill({x:0,y:0,n},f.parts.map(p=>{const q=new Float64Array(p.length);for(let i=0;i<p.length;i+=2){q[i]=(p[i]-o.x-x0)/step;q[i+1]=(p[i+1]-o.y-y0)/step;}return q;}),i=>soil[i]=v);}};
  const named=(t,map)=>{const b=map[t.subclass]||map[t.class];return b?City.biome(b)+1:0;};
  fill(L.landuse,t=>/^(residential|suburb|neighbourhood|industrial|commercial|retail)$/.test(t.class)?FAR.town:named(t,R.landuse));fill(L.landcover,t=>t.class==='ice'?FAR.ice:named(t,R.landcover));fill(L.water,FAR.water);
  // Sommets nommés, du plus haut au plus bas ; deux voisins ne gardent que le plus haut.
  const peaks=[];for(const q of (L.mountain_peak||[]).filter(f=>f.type===1&&/^(peak|volcano)$/.test(f.tags.class)&&title(f.tags)&&metres(f.tags)>0).map(f=>[f.parts[0][0]-o.x,f.parts[0][1]-o.y,title(f.tags),metres(f.tags)]).sort((a,b)=>b[3]-a[3]||a[0]-b[0]||a[1]-b[1]))
   if(peaks.length<Z.peaks&&q[0]>x0&&q[1]>y0&&q[0]<x0+n*step&&q[1]<y0+n*step&&!peaks.some(p=>far(p[0]-q[0],p[1]-q[1])<Z.apart))peaks.push([Math.round(q[0]),Math.round(q[1]),q[2],q[3]]);
  // Limite des neiges persistantes, d'après la latitude.
  return{version:1,x,y,x0,y0,step,n,heights,soil,peaks,snow:Math.max(300,5200-52*Math.abs(lat))};
 }
 return Object.freeze({FAR,horizon,waterAt,SEA,RIVER,WALL,WET,CLIFF,UNDER,spans,chains,WALK:WALL|WET|CLIFF,SIGHT:WALL|CLIFF,boxOf,survey,canton,unknown,hit,contains,pack,unpack,oriented});
});
