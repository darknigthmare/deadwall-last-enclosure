// Vraie Terre 219 : accès aux cartes réelles (docs/REAL_EARTH_219.md). Seul fichier du jeu qui interroge un service extérieur.
// Rien n'est demandé tant que le joueur n'a pas choisi ce mode ; aucune donnée de partie ni d'identité n'est envoyée.
(function(root,factory){
 const node=typeof module==='object'&&module.exports,api=factory(root,node?require('./earth-data219.js'):root.DeadwallEarthData219);
 if(node)module.exports=api;else root.DeadwallEarthSource219=api;
})(globalThis,function(root,D){
 'use strict';
 const HOSTS=Object.freeze({map:'https://tiles.openfreemap.org',relief:'https://s3.amazonaws.com',search:'https://nominatim.openstreetmap.org'});
 const LAYERS=Object.freeze(['boundary','building','landcover','landuse','park','place','poi','transportation','transportation_name','water','water_name','waterway','mountain_peak']);
 const CREDITS=Object.freeze([
  Object.freeze({text:'© OpenStreetMap (ODbL)',url:'https://www.openstreetmap.org/copyright'}),
  Object.freeze({text:'© OpenMapTiles',url:'https://www.openmaptiles.org/'}),
  Object.freeze({text:'OpenFreeMap',url:'https://openfreemap.org'}),
  Object.freeze({text:'Relief : Terrain Tiles, sources par pays',url:'https://github.com/tilezen/joerd/blob/master/docs/attribution.md'})]);
 const ZOOM=14,PARALLEL=4,TIMEOUT=20000,KEEP=48;
 // `fetcher` et `pixels` se remplacent dans les tests ; en jeu, ce sont ceux du navigateur.
 async function browserPixels(buffer){
  const image=await root.createImageBitmap(new root.Blob([buffer],{type:'image/png'}),{colorSpaceConversion:'none',premultiplyAlpha:'none'});
  const canvas=root.document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;
  const c=canvas.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0);image.close?.();return{size:canvas.width,data:c.getImageData(0,0,canvas.width,canvas.height).data};
 }
 function create({fetcher=(...a)=>root.fetch(...a),pixels=browserPixels,wait=ms=>new Promise(r=>root.setTimeout(r,ms))}={}){
  let template=null,active=0,lastSearch=-Infinity;const queue=[],kept=new Map();
  // Au plus quatre demandes à la fois (conditions d'OpenFreeMap).
  const slot=()=>active<PARALLEL?(active++,Promise.resolve()):new Promise(r=>queue.push(r));
  const free=()=>{const next=queue.shift();if(next)next();else active--;};
  // Seule l'adresse du site est transmise comme origine : les services demandent de pouvoir identifier l'application.
  async function get(url,kind){
   await slot();
   try{for(let attempt=0;;attempt++){
    const stop=new AbortController(),timer=root.setTimeout(()=>stop.abort(),TIMEOUT);let status=0;
    try{const r=await fetcher(url,{signal:stop.signal,credentials:'omit',referrerPolicy:'strict-origin'});status=r.status;if(r.ok)return kind==='json'?await r.json():await r.arrayBuffer();if(status===404)return null;}
    catch{status=0;}finally{root.clearTimeout(timer);}
    if(attempt>=2||(status>=400&&status<500&&status!==429))throw Error('Cartes du monde injoignables'+(status?' (réponse '+status+')':'')+'. Vérifiez la connexion.');
    await wait(600*(attempt+1));
   }}finally{free();}
  }
  // Une tuile gardée en mémoire n'est jamais redemandée ; un échec n'est pas retenu.
  function once(key,load){
   if(kept.has(key)){const v=kept.get(key);kept.delete(key);kept.set(key,v);return v;}
   const p=load();kept.set(key,p);p.catch(()=>{if(kept.get(key)===p)kept.delete(key);});
   if(kept.size>KEEP)kept.delete(kept.keys().next().value);return p;
  }
  const catalogue=()=>template||=get(HOSTS.map+'/planet','json').then(j=>{const url=j?.tiles?.[0];if(typeof url!=='string'||!url.startsWith(HOSTS.map+'/'))throw Error('Catalogue des cartes illisible.');return{url,edition:url.split('/').at(-4)||''};}).catch(e=>{template=null;throw e;});
  const map=(z,x,y)=>once(`m${z}/${x}/${y}`,async()=>{const c=await catalogue(),b=await get(c.url.replace('{z}',z).replace('{x}',D.wrap(z,x)).replace('{y}',y));return b?D.vector(new Uint8Array(b),LAYERS):{};});
  const relief=(z,x,y)=>once(`r${z}/${x}/${y}`,async()=>{const b=await get(`${HOSTS.relief}/elevation-tiles-prod/terrarium/${z}/${D.wrap(z,x)}/${y}.png`);if(!b)return null;const p=await pixels(b);return{size:p.size,heights:D.heights(p.data)};});
  // Toutes les tuiles qui couvrent un carré (mètres du refuge) : couches en mètres et altitude interrogeable partout dedans.
  async function area(frame,box,{zoom=ZOOM,onProgress=()=>{}}={}){
   const a=frame.tileAt(box.x,box.y,zoom),b=frame.tileAt(box.x+box.size,box.y+box.size,zoom),n=2**zoom,jobs=[],layers={},ground=new Map();let done=0;
   for(let y=Math.max(0,a.y);y<=Math.min(n-1,b.y);y++)for(let x=a.x;x<=b.x;x++)jobs.push([x,y]);
   if(!jobs.length||jobs.length>36)throw Error('Zone de carte invalide.');
   const parts=await Promise.all(jobs.map(async([x,y])=>{const r=await Promise.all([map(zoom,x,y),relief(zoom,x,y)]);onProgress(++done/jobs.length);return[x,y,...r];}));
   for(const[x,y,m,r]of parts){const t=frame.tileBox(zoom,x,y);for(const[name,list]of Object.entries(D.metres(m,t)))(layers[name]||=[]).push(...list);if(r)ground.set(x+'/'+y,{...r,box:t});}
   // Altitude au point le plus proche, puis moyenne des quatre voisins ; hors couverture : niveau de la mer.
   const pixel=frame.tileBox(zoom,0,0).size/256,near=(x,y)=>{const t=frame.tileAt(x,y,zoom),g=ground.get(t.x+'/'+t.y);if(!g)return 0;const k=g.size/g.box.size,i=Math.min(g.size-1,Math.max(0,Math.floor((x-g.box.x)*k))),j=Math.min(g.size-1,Math.max(0,Math.floor((y-g.box.y)*k)));return g.heights[j*g.size+i];};
   const origin=frame.tileBox(zoom,a.x,a.y),altitude=(x,y)=>{const u=(x-origin.x)/pixel-.5,v=(y-origin.y)/pixel-.5,i=Math.floor(u),j=Math.floor(v),fu=u-i,fv=v-j,at=(p,q)=>near(origin.x+(p+.5)*pixel,origin.y+(q+.5)*pixel);return(at(i,j)*(1-fu)+at(i+1,j)*fu)*(1-fv)+(at(i,j+1)*(1-fu)+at(i+1,j+1)*fu)*fv;};
   return{edition:(await catalogue()).edition,box,layers,altitude,pixel};
  }
  // Recherche par nom : une demande par appui sur « Chercher », jamais pendant la frappe, au plus une par seconde.
  async function search(text){
   const q=String(text||'').trim().slice(0,120);if(!q)return[];
   const now=Date.now(),delay=Math.max(0,1100-(now-lastSearch));lastSearch=now+delay;if(delay)await wait(delay);
   const list=await once('s'+q.toLowerCase(),()=>get(`${HOSTS.search}/search?format=jsonv2&limit=6&accept-language=fr&q=${encodeURIComponent(q)}`,'json'));
   return(Array.isArray(list)?list:[]).map(p=>({name:String(p.display_name||'').slice(0,160),lat:Number(p.lat),lon:Number(p.lon)})).filter(p=>p.name&&Number.isFinite(p.lat)&&Number.isFinite(p.lon)&&Math.abs(p.lat)<=D.MAX_LAT&&Math.abs(p.lon)<=180);
  }
  return Object.freeze({area,search,map,relief,catalogue});
 }
 return Object.freeze({HOSTS,CREDITS,ZOOM,create});
});
