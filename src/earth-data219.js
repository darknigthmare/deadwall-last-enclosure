// Vraie Terre 219 : lecture des données cartographiques réelles (docs/REAL_EARTH_219.md).
// Module pur : ni réseau, ni horloge, ni tirage, ni état de partie. Il transforme des octets (tuiles vectorielles
// OpenStreetMap au schéma OpenMapTiles, tuiles d'altitude Terrarium) en mètres du jeu : 1 case = 1 m = 1 m réel.
(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.DeadwallEarthData219=api;
})(globalThis,function(){
 'use strict';
 const RADIUS=6378137,WORLD=2*Math.PI*RADIUS,MAX_LAT=85.05,RAD=Math.PI/180;

 // --- Projection -----------------------------------------------------------
 // Mercator ramené à l'échelle vraie au refuge : x vers l'est, y vers le sud, en mètres, origine au refuge.
 // Les angles et les formes sont justes partout ; l'échelle vaut exactement 1 à la latitude du refuge.
 const unit=(lat,lon)=>{const s=Math.sin(lat*RAD);return{u:(lon+180)/360,v:.5-Math.log((1+s)/(1-s))/(4*Math.PI)};};
 const place=(u,v)=>({lon:u*360-180,lat:Math.atan(Math.sinh(Math.PI*(1-2*v)))/RAD});
 function frame(lat,lon){
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>MAX_LAT||Math.abs(lon)>180)throw Error('Point de la Terre invalide.');
  const o=unit(lat,lon),scale=WORLD*Math.cos(lat*RAD);
  return Object.freeze({lat,lon,scale,
   toMetres:(la,lo)=>{const p=unit(la,lo);let du=p.u-o.u;du-=Math.round(du);return{x:du*scale,y:(p.v-o.v)*scale};},
   toPlace:(x,y)=>{let u=o.u+x/scale;u-=Math.floor(u);return place(u,o.v+y/scale);},
   // Tuile de zoom z : ses coordonnées et son emprise en mètres du refuge (l'indice x fait le tour de la Terre).
   tileAt:(x,y,z)=>{const n=2**z;return{z,x:Math.floor((o.u+x/scale)*n),y:Math.floor((o.v+y/scale)*n)};},
   tileBox:(z,tx,ty)=>{const s=scale/2**z;return{x:tx*s-o.u*scale,y:ty*s-o.v*scale,size:s};},
   // Écart d'échelle à une distance donnée vers le nord ou le sud : 1 = vraie grandeur.
   stretch:y=>Math.cos(lat*RAD)/Math.cos(place(0,o.v+y/scale).lat*RAD)});
 }
 const wrap=(z,x)=>{const n=2**z;return((x%n)+n)%n;};

 // --- Tuiles vectorielles (Mapbox Vector Tile 2) -----------------------------
 // Lecteur Protobuf minimal : bornes contrôlées, une tuile abîmée lève une erreur et n'est jamais lue à moitié.
 function reader(bytes,at=0,end=bytes.length){
  const fail=()=>{throw Error('Tuile vectorielle abîmée.');};
  const r={at,end,
   varint(){let value=0,scale=1;for(let i=0;i<10;i++){if(r.at>=end)fail();const b=bytes[r.at++];value+=(b&127)*scale;if(b<128)return value;scale*=128;}return fail();},
   sub(){const n=r.varint();if(r.at+n>end)fail();const s=reader(bytes,r.at,r.at+n);r.at+=n;return s;},
   text(){const s=r.sub();return decoder.decode(bytes.subarray(s.at,s.end));},
   skip(wire){if(wire===0)r.varint();else if(wire===1)r.at+=8;else if(wire===2){const n=r.varint();r.at+=n;}else if(wire===5)r.at+=4;else fail();if(r.at>end)fail();},
   bytes(n){if(r.at+n>end)fail();const v=new DataView(bytes.buffer,bytes.byteOffset+r.at,n);r.at+=n;return v;}};
  return r;
 }
 const decoder=new TextDecoder(),zig=n=>n%2?-(n+1)/2:n/2;
 function value(r){let out=null;while(r.at<r.end){const tag=r.varint(),f=Math.floor(tag/8),w=tag%8;
  if(f===1&&w===2)out=r.text();else if(f===2&&w===5)out=r.bytes(4).getFloat32(0,true);else if(f===3&&w===1)out=r.bytes(8).getFloat64(0,true);
  else if((f===4||f===5)&&w===0)out=r.varint();else if(f===6&&w===0)out=zig(r.varint());else if(f===7&&w===0)out=r.varint()===1;else r.skip(w);}return out;}
 function geometry(r,type){
  const parts=[];let x=0,y=0,part=null;
  while(r.at<r.end){const head=r.varint(),command=head&7,count=head>>>3;
   if(command===7){if(part&&part.length&&type===3)part.push(part[0],part[1]);continue;}
   if(command!==1&&command!==2)throw Error('Tuile vectorielle abîmée.');
   for(let i=0;i<count;i++){x+=zig(r.varint());y+=zig(r.varint());if(command===1&&(type!==1||!part))parts.push(part=[]);if(!part)throw Error('Tuile vectorielle abîmée.');part.push(x,y);}}
  return parts;
 }
 // Rend { couche: [{type, tags, parts}] } ; `parts` en unités de tuile (0..extent). Seules les couches demandées sont lues.
 function vector(bytes,wanted=null){
  const layers={},r=reader(bytes);
  while(r.at<r.end){const tag=r.varint();if(tag!==26){r.skip(tag%8);continue;}
   const l=r.sub(),start=l.at;let name='',extent=4096;const keys=[],values=[],raw=[];
   while(l.at<l.end){const t=l.varint(),f=Math.floor(t/8),w=t%8;if(f===1&&w===2)name=l.text();else if(f===5&&w===0)extent=l.varint();else l.skip(w);}
   if(wanted&&!wanted.includes(name))continue;l.at=start;
   while(l.at<l.end){const t=l.varint(),f=Math.floor(t/8),w=t%8;if(f===2&&w===2)raw.push(l.sub());else if(f===3&&w===2)keys.push(l.text());else if(f===4&&w===2)values.push(value(l.sub()));else l.skip(w);}
   layers[name]={extent,features:raw.map(q=>{let type=0,id=0,shape=null;const tags={};
    while(q.at<q.end){const t=q.varint(),f=Math.floor(t/8),w=t%8;if(f===1&&w===0)id=q.varint();else if(f===2&&w===2){const s=q.sub();while(s.at<s.end){const k=keys[s.varint()],v=values[s.varint()];if(k!==undefined)tags[k]=v;}}else if(f===3&&w===0)type=q.varint();else if(f===4&&w===2)shape=q.sub();else q.skip(w);}
    return{id,type,tags,parts:shape?geometry(shape,type):[]};})};}
  return layers;
 }
 // Tuile en mètres du refuge. L'anneau extérieur d'un polygone tourne dans un sens, ses trous dans l'autre.
 function metres(layers,box){const out={};for(const[name,l]of Object.entries(layers)){const s=box.size/l.extent;out[name]=l.features.map(f=>({id:f.id,type:f.type,tags:f.tags,parts:f.parts.map(p=>{const q=new Float64Array(p.length);for(let i=0;i<p.length;i+=2){q[i]=box.x+p[i]*s;q[i+1]=box.y+p[i+1]*s;}return q;})}));}return out;}

 // Les cartes groupent des bâtiments voisins en un seul tracé : un contour extérieur (sens du premier) en ouvre un nouveau, suivi de ses cours.
 const turn=p=>{let a=0;for(let i=0;i+3<p.length;i+=2)a+=p[i]*p[i+3]-p[i+2]*p[i+1];return a;};
 function split(f){if(f.parts.length<2)return[f];const way=Math.sign(turn(f.parts[0])),out=[];for(const p of f.parts){const a=turn(p);if(!a)continue;if(!out.length||Math.sign(a)===way)out.push([p]);else out[out.length-1].push(p);}return out.map(parts=>({...f,parts}));}

 // --- Altitude (Terrarium : R·256 + G + B/256 − 32768) -------------------------
 function heights(rgba){const n=rgba.length/4,out=new Float32Array(n);for(let i=0;i<n;i++)out[i]=rgba[i*4]*256+rgba[i*4+1]+rgba[i*4+2]/256-32768;return out;}

 // --- Tracés vers une grille au mètre ------------------------------------------
 // Grille : origine (x, y) en mètres, n × n cases ; une case est prise si son centre est dedans.
 function fill(grid,parts,paint){
  const xs=[];let top=Infinity,low=-Infinity;for(const p of parts)for(let i=1;i<p.length;i+=2){if(p[i]<top)top=p[i];if(p[i]>low)low=p[i];}
  for(let j=Math.max(0,Math.ceil(top-grid.y-.5));j<grid.n&&grid.y+j+.5<low;j++){
   const y=grid.y+j+.5;xs.length=0;
   for(const p of parts)for(let i=0;i+3<p.length;i+=2){const a=p[i+1],b=p[i+3];if((a<=y)!==(b<=y))xs.push(p[i]+(y-a)/(b-a)*(p[i+2]-p[i]));}
   xs.sort((a,b)=>a-b);
   for(let k=0;k+1<xs.length;k+=2)for(let i=Math.max(0,Math.ceil(xs[k]-grid.x-.5));i<grid.n&&grid.x+i+.5<xs[k+1];i++)paint(j*grid.n+i,i,j);}
 }
 function stroke(grid,parts,width,paint){
  const h=width/2;for(const p of parts)for(let i=0;i+3<p.length;i+=2){
   const ax=p[i]-grid.x,ay=p[i+1]-grid.y,bx=p[i+2]-grid.x,by=p[i+3]-grid.y,dx=bx-ax,dy=by-ay,l=dx*dx+dy*dy;
   const x0=Math.max(0,Math.floor(Math.min(ax,bx)-h)),x1=Math.min(grid.n-1,Math.ceil(Math.max(ax,bx)+h)),y0=Math.max(0,Math.floor(Math.min(ay,by)-h)),y1=Math.min(grid.n-1,Math.ceil(Math.max(ay,by)+h));
   for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const px=x+.5-ax,py=y+.5-ay,t=l?Math.max(0,Math.min(1,(px*dx+py*dy)/l)):0,ex=px-t*dx,ey=py-t*dy;if(ex*ex+ey*ey<=h*h)paint(y*grid.n+x,x,y,Math.sqrt(ex*ex+ey*ey));}}
 }
 return Object.freeze({RADIUS,MAX_LAT,frame,wrap,vector,metres,split,heights,fill,stroke});
});
