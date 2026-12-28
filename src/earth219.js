// Vraie Terre 219 : campagne posée sur un lieu réel (docs/REAL_EARTH_219.md). Module d'extension : il garde le lieu et le relevé
// de la cité dans la sauvegarde, fournit cité et cantons relevés aux générateurs, et relève les cantons voisins au fil des sorties.
// Les autres campagnes ne changent pas : sans lieu, aucun fournisseur n'est posé et aucune demande ne part.
(function(root,factory){
 const node=typeof module==='object'&&module.exports,get=(name,file)=>root[name]||(node?require(file):null);
 const api=factory(root,{C:get('DeadwallCore','./core.js'),K:get('DeadwallWorldCantons217','./world-cantons217.js'),Gen:get('DeadwallWorldCantonGen217','./world-canton-gen217.js'),Local:get('DeadwallWorldLocal217','./world-local217.js'),
  D:node?require('./earth-data219.js'):root.DeadwallEarthData219,City:node?require('./earth-city219.js'):root.DeadwallEarthCity219,Region:node?require('./earth-region219.js'):root.DeadwallEarthRegion219,Source:node?require('./earth-source219.js'):root.DeadwallEarthSource219});
 if(node)module.exports=api;root.DeadwallEarth219=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)api.install(root.DEADWALL);
})(globalThis,function(root,parts){
 'use strict';
 const{C,K,Gen,Local,D,City,Region,Source}=parts;
 const R=C.EarthRules219,Q=R.region,S=C.LocalMap217Rules.generationTiles[12],SIZE=S*S,GRIDS=Object.freeze(['levels','biomes','water','roads','passes']);
 const {pack,unpack}=Region,bad=m=>{throw Error(m);},plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v),num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
 const round=v=>Math.round(v*1e6)/1e6,Open=()=>root.DeadwallOpenWorld217||(typeof module==='object'?require('./openworld217.js'):null);
 // Même lieu, même monde : la graine vient des coordonnées (au mètre près).
 function seedOf(lat,lon){let h=2166136261;for(const c of 'terre:'+lat.toFixed(5)+':'+lon.toFixed(5))h=Math.imul(h^c.charCodeAt(0),16777619);h=Math.imul(h^h>>>15,2246822519);return(h^h>>>13)>>>0;}

 // --- Forme écrite ---
 const encode=s=>{const low=new Uint8Array(SIZE),high=new Uint8Array(SIZE);for(let i=0;i<SIZE;i++){low[i]=s.owner[i]&255;high[i]=s.owner[i]>>8;}return{altitude:s.altitude,grids:Object.fromEntries(GRIDS.map(k=>[k,pack(s[k])])),owner:[pack(low),pack(high)],buildings:s.buildings.map(b=>[Math.round(b.height),b.parts]),...(s.rails?.length?{rails:s.rails}:{}),...(s.parapets?.length?{parapets:s.parapets}:{})};};
 function decode(e){
  const s={version:R.version,altitude:e.altitude};for(const k of GRIDS)s[k]=unpack(e.grids[k],SIZE);
  const low=unpack(e.owner[0],SIZE),high=unpack(e.owner[1],SIZE);s.owner=new Uint16Array(SIZE);s.built=new Uint8Array(SIZE);
  for(let i=0;i<SIZE;i++){const id=low[i]|high[i]<<8;if(id>e.buildings.length)bad('Bâtiment relevé inconnu.');s.owner[i]=id;s.built[i]=id?1:0;if(s.levels[i]>R.relief.levels||s.water[i]>4||s.roads[i]>3||s.passes[i]>3||s.biomes[i]>=Gen.BIOMES.length)bad('Relevé de cité invalide.');}
  s.rails=e.rails||[];s.parapets=e.parapets||[];s.buildings=e.buildings.map(([height,parts],n)=>({id:n+1,height,parts}));return s;
 }
 const KEYS=Object.freeze(['version','active','place','edition','city','sites']);
 const initial=()=>({version:1,active:false,place:null,edition:'',city:null,sites:{}});
 const site=s=>Array.isArray(s)&&s.length===9&&typeof s[0]==='string'&&!!root.DeadwallFrontierGeometry?.BY[s[0]]&&typeof s[1]==='string'&&s[1].length<=60&&[2,3].every(i=>num(s[i],0,K.SIZE*10))&&num(s[4],-7,14)&&[5,6].every(i=>num(s[i],Q.least*10,Q.most*10))&&[7,8].every(i=>Number.isInteger(s[i])&&s[i]>=-1);
 // Relevé de cité reçu d'une sauvegarde ou d'un hôte de coopération : forme bornée, puis lecture complète.
 const lines=(l,most)=>l===undefined||Array.isArray(l)&&l.length<=most&&l.every(q=>Array.isArray(q)&&q.length===4&&q.every(v=>Number.isInteger(v)&&v>=0&&v<=S*10));
 const shaped=c=>plain(c)&&num(c.altitude,-500,9000)&&plain(c.grids)&&!GRIDS.some(k=>typeof c.grids[k]!=='string')&&Array.isArray(c.owner)&&c.owner.length===2&&lines(c.rails,R.rails.most)&&lines(c.parapets,R.bridges.city.most)&&Array.isArray(c.buildings)&&c.buildings.length<=R.buildings.most&&c.buildings.every(b=>Array.isArray(b)&&num(b[0],1,R.buildings.high)&&Array.isArray(b[1])&&b[1].every(q=>Array.isArray(q)&&q.length<20000&&q.every(Number.isInteger)));
 // Contours d'un hôte : trois points au moins, dans la cité ou à son bord ; un bâtiment géant ferait allouer sans fin.
 const inside=c=>{let n=0;return c.buildings.every(b=>b[1].length>0&&b[1].every(q=>q.length>=6&&q.length%2===0&&(n+=q.length)<=6e4&&q.every(v=>v>=-S*10&&v<=S*20)));};
 // Cité d'un hôte, pour l'affichage seul de son invité : carte et bâtiments, ou `null`. Ni lieu, ni coordonnées.
 function guest(text,seed,digest){try{const c=JSON.parse(text);if(!shaped(c)||!inside(c))return null;const survey=decode(c),local=City.local(survey,seed);return local.digest===digest?{local,record:{seed,survey}}:null;}catch{return null;}}
 function validate(raw,full){
  if(raw===undefined)return initial();
  // `climate` : absent d'une campagne commencée avant les climats, qui garde ses saisons et ses milieux. `ways` : rues piétonnes et sentiers
  // relevés, absent des campagnes plus anciennes, qui gardent leurs cantons.
  if(!plain(raw)||raw.version!==1||typeof raw.active!=='boolean'||Object.keys(raw).length!==KEYS.length+('climate'in raw?1:0)+('ways'in raw?1:0)||KEYS.some(k=>!(k in raw)))bad('Lieu réel invalide.');
  if(!raw.active)return initial();
  const p=raw.place,c=raw.city;if(!plain(p)||!num(p.lat,-D.MAX_LAT,D.MAX_LAT)||!num(p.lon,-180,180)||typeof p.name!=='string'||p.name.length>160||Object.keys(p).length!==3)bad('Lieu réel invalide.');
  if(typeof raw.edition!=='string'||raw.edition.length>40||!shaped(c))bad('Relevé de cité invalide.');
  if('ways'in raw&&raw.ways!==true)bad('Voies à pied du lieu inconnues.');
  if('climate'in raw&&!R.climates.list.some(q=>q.id===raw.climate))bad('Climat du lieu inconnu.');
  if(!plain(raw.sites))bad('Lieux relevés invalides.');for(const[id,s]of Object.entries(raw.sites)){const e=K.parseEntity(id);if(!e||e.kind!=='site'||e.index>=Q.sites*2||!site(s))bad('Lieu relevé invalide.');}
  if(full&&(full.frontier?.generation!==12||full.worldSeed!==seedOf(p.lat,p.lon)))bad('Lieu réel étranger à cette campagne.');
  if(record?.mark!==JSON.stringify(c))decode(c);// contrôle complet, une fois par relevé
  return JSON.parse(JSON.stringify(raw));
 }

 // --- Fournisseurs : la cité et les cantons du lieu en cours ---
 let record=null;
 const near=(r,cx,cy)=>Math.max(Math.abs(cx-r.at.cx),Math.abs(cy-r.at.cy));
 const keptIn=(r,cx,cy)=>{const out={},id=K.id(cx,cy)+':site:';for(const[k,s]of Object.entries(r.kept))if(k.startsWith(id))out[Number(k.slice(id.length))]=s;return out;};
 // Lieux connus de la campagne : ils ne comptent, pour le terrain, que là où les cartes manquent.
 function keep(r,sites){const old=r.kept;r.kept=sites;let stale=false;for(const id of new Set([...Object.keys(old),...Object.keys(sites)])){const e=K.parseEntity(id),key=e.cx+','+e.cy;if(r.packs.has(key)||JSON.stringify(old[id])===JSON.stringify(sites[id]))continue;r.made.delete(key);stale=true;}if(stale)Gen.renew(r.seed);}
 function bind(state){
  const seed=seedOf(state.place.lat,state.place.lon),mark=JSON.stringify(state.city);
  if(record&&record.seed===seed&&record.mark===mark&&record.climate===(state.climate||null)&&record.ways===!!state.ways){keep(record,state.sites);return record;}
  const survey=decode(state.city),r={seed,mark,climate:state.climate||null,ways:!!state.ways,state,survey,frame:D.frame(state.place.lat,state.place.lon),horizon:null,packs:new Map(),made:new Map(),asked:new Map(),kept:state.sites,at:{cx:0,cy:0},local:null};
  r.local=City.local(survey,seed,state.place.name||'Lieu réel');
  r.give=(cx,cy)=>{const key=cx+','+cy;let c=r.made.get(key);if(c)return c;const p=r.packs.get(key);if(p){c=Region.canton(p,seed,keptIn(r,cx,cy));}else c=Region.unknown(cx,cy,seed,keptIn(r,cx,cy));r.made.set(key,c);return c;};
  hold(r);return r;
 }
 // Remet en place un relevé déjà lu, ses cantons compris (`null` : plus aucun lieu).
 function hold(r){if(record===r)return;release();if(!r)return;Local.provide(r.seed,r.local);Gen.provide(r.seed,r.give);record=r;}
 function release(){if(!record)return;Local.provide(record.seed,null);Gen.provide(record.seed,null);record=null;}
 function accept(r,p){const key=p.cx+','+p.cy;r.packs.set(key,p);r.made.delete(key);Gen.renew(r.seed);
  // Mémoire bornée : les cantons les plus loin du joueur partent d'abord ; ils se relisent au retour. Ceux de D-17 restent : les
  // factions voisines y tiennent leurs lieux.
  while(r.packs.size>Q.kept){let far=null;for(const[k,q]of r.packs)if(Math.max(Math.abs(q.cx),Math.abs(q.cy))>Q.ahead){const d=near(r,q.cx,q.cy);if(!far||d>far.d)far={k,d};}r.packs.delete(far.k);r.made.delete(far.k);}}

 // --- Relevés gardés sur l'appareil (relecture sans connexion) ---
 function store(){
  let opened=null;const open=()=>opened||=new Promise(done=>{try{const q=root.indexedDB.open('deadwall-terre219',1);q.onupgradeneeded=()=>q.result.createObjectStore('cantons');q.onsuccess=()=>done(q.result);q.onerror=()=>done(null);q.onblocked=()=>done(null);}catch{done(null);}});
  const run=async(mode,act)=>{const db=await open();if(!db)return null;return new Promise(done=>{try{const t=db.transaction('cantons',mode),q=act(t.objectStore('cantons'));t.oncomplete=()=>done(q?.result??null);t.onabort=t.onerror=()=>done(null);}catch{done(null);}});};
  return{get:key=>run('readonly',s=>s.get(key)),put:(key,v)=>run('readwrite',s=>s.put(v,key)),
   // Seul le lieu en cours est gardé : les relevés d'un ancien lieu se redemandent si l'on y retourne.
   keep:seed=>run('readwrite',s=>{const q=s.openKeyCursor();q.onsuccess=()=>{const c=q.result;if(!c)return;if(!String(c.key).startsWith(seed+'/'))s.delete(c.key);c.continue();};return null;})};
 }

 // --- Relevé d'un lieu choisi ---
 const pause=()=>new Promise(r=>root.setTimeout(r,0));
 // Nom d'un point posé à la main : la rue et la localité les plus proches, lues dans les cartes déjà reçues.
 function called(area,at){const near=(list,reach)=>{let best=null;for(const f of list||[]){const n=f.tags['name:fr']||f.tags.name;if(!n)continue;for(const p of f.parts)for(let i=0;i<p.length;i+=2){const d=Math.hypot(p[i]-at.x,p[i+1]-at.y);if(d<reach&&(!best||d<best.d))best={d,n};}}return best?.n;};return[near(area.layers.transportation_name,250),near(area.layers.place,20000)].filter(Boolean).join(', ');}
 async function inspect(source,{lat,lon,name},onProgress=()=>{}){
  let frame=D.frame(lat,lon);const reach=R.site.reach+100;
  const first=City.foot(await source.area(frame,{x:-reach,y:-reach,size:2*reach},{onProgress:p=>onProgress('Lecture des cartes',p*.6)}));onProgress('Recherche d’un terrain',.65);await pause();
  const moved=City.settle(first),spot=frame.toPlace(moved.x,moved.y),place={lat:round(spot.lat),lon:round(spot.lon),name:String(name||called(first,moved)).slice(0,160)};
  frame=D.frame(place.lat,place.lon);const area=City.foot(await source.area(frame,{x:-S/2-24,y:-S/2-24,size:S+48},{onProgress:p=>onProgress('Relevé du terrain',.7+p*.2)}));await pause();
  const survey=City.survey(area,place.lat),climate=City.climate(place.lat,survey.altitude),seed=seedOf(place.lat,place.lon),local=City.local(survey,seed,place.name||'Lieu réel');onProgress('Terrain relevé',1);
  return{place,climate,moved:Math.round(Math.hypot(moved.x,moved.y)),seed,survey,local,state:{version:1,active:true,place,edition:String(first.edition).slice(0,40),climate:climate.id,ways:true,city:encode(survey),sites:{}}};
 }
 async function chart(source,frame,cx,cy,climate,ways=false){const b=Region.boxOf(cx,cy),near=async m=>{const a=await source.area(frame,{x:b.x-m,y:b.y-m,size:b.size+2*m});return ways?City.foot(a):a;},area=await near(40);await pause();
  // Un pont qui sort du canton : on lit jusqu'à l'autre rive, pour que les deux cantons lui donnent la même hauteur.
  const wide=climate&&Region.spans(area,cx,cy)?await near(R.bridges.reach):area;return Region.survey(area,cx,cy,climate,wide);}
 const ring=(cx,cy,radius)=>{const out=[];for(let r=0;r<=radius;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++)if(Math.max(Math.abs(x),Math.abs(y))===r&&Math.max(Math.abs(cx+x),Math.abs(cy+y))<=K.RULES.maxCoordinate)out.push([cx+x,cy+y]);return out;};

 function install(g,{source=null,cache=store()}={}){
  if(!g||g.earth219)return g?.earth219||null;if(!g.expansions)return null;
  let state=initial(),chosen=null,clock=0,trouble='',arrived=0;const jobs=new Set();const maps=()=>source||=Source.create();
  // Un canton : d'abord l'appareil, sinon les cartes. Une seule demande par canton.
  function load(r,cx,cy){
   const key=cx+','+cy;if(r.packs.has(key))return Promise.resolve(true);if(r.asked.has(key))return r.asked.get(key);
   const job=(async()=>{const id=r.seed+'/'+R.version+'/'+(r.climate?r.climate+'/':'')+(r.ways?'w/':'')+key;let p=await cache.get(id),fresh=false;if(!p||p.version!==R.version||p.cx!==cx||p.cy!==cy){p=await chart(maps(),r.frame,cx,cy,r.climate,r.ways);fresh=true;}
    if(fresh)cache.put(id,p);if(record===r&&state.active)keep(r,seenSites(r));accept(r,p);if(record===r){arrived++;trouble='';}return true;})();
   r.asked.set(key,job);jobs.add(job);job.catch(()=>{}).finally(()=>{jobs.delete(job);r.asked.delete(key);});return job;
  }
  // Horizon : relief et eaux à petite échelle autour du joueur. Rien n'en dépend que la vue lointaine.
  function look(r,c){
   const Z=R.horizon,o=Region.boxOf(0,0),snap=v=>Math.round((v+.5)*K.SIZE/Z.hold)*Z.hold,x=snap(c.cx),y=snap(c.cy);if(r.horizon?.x===x&&r.horizon.y===y||r.asked.has('h'))return;
   const job=(async()=>{const id=r.seed+'/'+R.version+'/h'+x+','+y;let h=await cache.get(id);if(h?.version!==1||!h.peaks){const area=await maps().area(r.frame,{x:x-Z.reach+o.x,y:y-Z.reach+o.y,size:2*Z.reach},{zoom:Z.zoom});await pause();h=Region.horizon(area,x,y,r.frame.lat);cache.put(id,h);}r.horizon=h;})();
   r.asked.set('h',job);jobs.add(job);job.catch(()=>{trouble=Date.now()+30000;}).finally(()=>{jobs.delete(job);r.asked.delete('h');});
  }
  // Lieux que la sauvegarde cite : découverts, signalés au bureau, ou détruits par une horde.
  const cited=()=>{const a=g.fieldAtlas?.snapshot?.();return new Set([...g.frontier?.discoveries?.()||[],...(a?.reports||[]).map(r=>r.id),...a?.job?.targets||[],...Object.keys(g.worldEvolution?.snapshot?.().structures||{})]);};
  const seenSites=r=>{const out={};for(const id of cited()){const e=K.parseEntity(id);if(!e||e.kind!=='site')continue;const s=r.kept[id]||r.packs.get(e.cx+','+e.cy)?.sites[e.index];if(s)out[id]=s;}return out;};
  // Au fil de la partie : les cantons autour du joueur, puis le monde régional rebâti une fois le groupe arrivé.
  function tick(){
   const r=record;if(!state.active||!r||g.state!=='playing')return;const p=g.frontier?.position?.(),on=p?.active?p:null,c=on?K.at(on.x,on.y):{cx:0,cy:0};r.at=c;
   const list=ring(c.cx,c.cy,on?.car?2:Q.ahead),missing=list.filter(([x,y])=>!r.packs.has(x+','+y));
   if(arrived&&(!jobs.size||missing.every(([x,y])=>Math.max(Math.abs(x-c.cx),Math.abs(y-c.cy))>1))){arrived=0;keep(r,seenSites(r));g.frontier?.refreshRegion219?.();}
   if(trouble&&Date.now()<trouble)return;
   if(on&&missing.every(([x,y])=>Math.max(Math.abs(x-c.cx),Math.abs(y-c.cy))>1))look(r,c);
   const wanted=missing.length||!on?missing:ring(0,0,Q.ahead).filter(([x,y])=>!r.packs.has(x+','+y));
   for(const[x,y]of wanted.slice(0,3-Math.min(3,jobs.size)))load(r,x,y).catch(()=>{if(!trouble)g.notify?.('Cartes du monde injoignables : les cantons nouveaux restent fermés jusqu’au retour de la connexion.','danger');trouble=Date.now()+30000;});
  }
  function overview(){
   if(!state.active)return{summary:'Cette campagne n’est pas posée sur un lieu réel.',rows:[]};const p=state.place,r=record;
   return{summary:'Cité posée sur un lieu réel, à l’échelle 1 : rues, bâtiments, eau et relief viennent des cartes du monde.',rows:[{label:'Lieu',value:(p.name||'Lieu choisi')+' · '+coords(p)},{label:'Altitude',value:Math.round(state.city.altitude)+' m'},...(climate()?[{label:'Climat estimé',value:climate().name}]:[]),{label:'Bâtiments d’avant',value:state.city.buildings.length+' dans la cité'},{label:'Cantons relevés',value:String(r?.packs.size||0)+(jobs.size?' · relevé en cours':'')},{label:'Sources',value:Source.CREDITS.map(c=>c.text).join(' · ')}]};
  }
  // Climat de la campagne, ou `null` : lu par les saisons (src/seasons219.js).
  const climate=()=>state.active&&R.climates.list.find(c=>c.id===state.climate)||null;
  const api=Object.freeze({active:()=>state.active,climate,place:()=>state.place&&{...state.place},record:()=>state.active?record:null,overview,snapshot(){if(state.active&&record)state.sites=seenSites(record);return JSON.parse(JSON.stringify(state));},
   inspect:(at,progress)=>inspect(maps(),at,progress),source:maps,pending:()=>jobs.size,settled:async()=>{while(jobs.size)await Promise.allSettled([...jobs]);},
   // Départ : le terrain est prêt, la première couronne de cantons est lue avant l'entrée en jeu.
   async start(found,options={},onProgress=()=>{}){
    const before=record,r=bind(found.state),list=ring(0,0,1);let done=0;try{await Promise.all(list.map(([x,y])=>load(r,x,y).then(()=>onProgress('Relevé des environs',++done/list.length))));}catch(error){hold(before);throw error;}
    if(record!==r)return false;chosen=found.state;arrived=0;
    try{if(g.startNew(options.difficulty||g.selectedDifficulty?.()||'standard',String(found.seed),options.scenario||'classic','classic',true,undefined,true)===false){hold(before);return false;}}finally{chosen=null;}
    cache.keep(found.seed);return true;
   }});
  g.earth219=api;
  g.expansions.register({id:'earth219',title:'Le monde d’avant',overview,actions:()=>[],validate,snapshot:api.snapshot,available:()=>state.active,
   restore:raw=>{state=raw?.active?raw:initial();if(state.active){bind(state);arrived=1;clock=0;}else release();},reset:()=>{state=chosen||initial();}});
  // Le contrôle d'une sauvegarde relit son monde : le lieu doit être posé avant. Une campagne ordinaire n'en a pas.
  const save=root.DeadwallSave;if(save&&!save.__earth219){const old=save.validate.bind(save);save.validate=raw=>{let e=null;try{e=validate(raw?.expansions127?.modules?.earth219);}catch{e=null;}const before=record;if(e?.active)Open().refresh(bind(e).seed);try{return old(raw);}finally{hold(before);}};save.__earth219=true;}
  const restore=g.restoreSave.bind(g);g.restoreSave=raw=>{const e=validate(raw?.expansions127?.modules?.earth219),before=record;if(e.active)Open().refresh(bind(e).seed);else release();try{const r=restore(raw);if(r===false)hold(before);return r;}catch(error){hold(before);throw error;}};
  // Rejouer la même carte garde le lieu ; tout autre départ rend les générateurs ordinaires.
  const start=g.startNew.bind(g);g.startNew=(...a)=>{const again=!chosen&&state.active&&a[5]?.generation===12&&String(a[1])===String(record?.seed);if(again)chosen={...state,sites:{}};const before=record;if(!chosen)release();
   try{const r=start(...a);if(r===false)hold(before);return r;}catch(error){hold(before);throw error;}finally{if(again)chosen=null;}};
  const update=g.update;if(typeof update==='function')g.update=function(dt,...rest){const r=update.call(g,dt,...rest),now=Number(g.elapsed)||0;if(now<clock||now-clock>=.5){clock=now;tick();}return r;};
  return api;
 }
 const coords=p=>Math.abs(p.lat).toFixed(4)+'° '+(p.lat<0?'S':'N')+', '+Math.abs(p.lon).toFixed(4)+'° '+(p.lon<0?'O':'E');
 return Object.freeze({RULES:R,guest,seedOf,encode,decode,initial,validate,bind,release,record:()=>record,inspect,chart,ring,coords,install});
});
