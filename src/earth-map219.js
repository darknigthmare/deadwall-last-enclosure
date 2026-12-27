// Vraie Terre 219 : écran « Le monde d'avant » (docs/REAL_EARTH_219.md). Une carte du monde pour choisir où poser le refuge.
// La carte se dessine ici, à partir des tracés d'OpenStreetMap et du relief mondial ; rien n'est demandé avant l'ouverture de l'écran.
(function(root,factory){
 const node=typeof module==='object'&&module.exports,api=factory(root,node?require('./earth-data219.js'):root.DeadwallEarthData219,node?require('./earth219.js'):root.DeadwallEarth219,node?require('./earth-source219.js'):root.DeadwallEarthSource219);
 if(node)module.exports=api;root.DeadwallEarthMap219=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.earth219)api.install(root.DEADWALL,root.document);
})(globalThis,function(root,D,E,Source){
 'use strict';
 const TILE=512,MIN=1,MAX=17.5,TOP=14,KEEP=160,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 // Lieux proposés d'un geste ; tout autre point du monde se choisit sur la carte ou par son nom.
 const IDEAS=Object.freeze([['Paris, île de la Cité',48.8546,2.3477],['Mont-Saint-Michel',48.6361,-1.5115],['Carcassonne',43.2061,2.3638],['Venise',45.4375,12.3358],['Manhattan',40.7061,-74.0110],['Kyoto',35.0116,135.7681]].map(Object.freeze));
 const COLORS=Object.freeze({land:'#3b4531',water:'#1f3338',shore:'#5d7a74',wood:'#2c3d2a',grass:'#465536',farmland:'#54573a',rock:'#5f5b4c',ice:'#a9b0a6',sand:'#7a6d4b',wetland:'#34483d',residential:'#4c4a3a',industrial:'#524a40',building:'#a59873',line:'#c9b88a',major:'#e2bd6a',border:'#d3c79c'});
 // Mercator en carrés du monde : 0..1 dans les deux sens.
 const project=(lat,lon)=>{const s=Math.sin(clamp(lat,-D.MAX_LAT,D.MAX_LAT)*Math.PI/180);return{x:lon/360+.5,y:.5-Math.log((1+s)/(1-s))/(4*Math.PI)};};
 const locate=(x,y)=>({lat:Math.atan(Math.sinh(Math.PI*(1-2*y)))*180/Math.PI,lon:((x%1+1)%1-.5)*360});

 function trace(c,parts,close){c.beginPath();for(const p of parts){for(let i=0;i<p.length;i+=2)i?c.lineTo(p[i],p[i+1]):c.moveTo(p[i],p[i+1]);if(close)c.closePath();}}
 // Une tuile de carte : milieux, relief ombré, courbes de niveau, eau, bâti, routes, frontières.
 function drawTile(c,z,layers,relief){
  const L=D.metres(layers,{x:0,y:0,size:TILE}),fill=(name,pick)=>{for(const f of L[name]||[]){const k=f.type===3&&pick(f.tags);if(!k)continue;c.fillStyle=k;trace(c,f.parts,true);c.fill('evenodd');}};
  c.fillStyle=COLORS.land;c.fillRect(0,0,TILE,TILE);fill('landuse',t=>/resid|suburb|neigh/.test(t.class)?COLORS.residential:/indus|comm|retail|rail/.test(t.class)?COLORS.industrial:null);fill('landcover',t=>COLORS[t.class]);
  if(relief){const n=relief.size,step=z>=13?10:z>=12?20:z>=10?50:0,metres=40075016/2**z/n,im=c.createImageData(n,n),h=relief.heights,at=(i,j)=>h[Math.min(n-1,Math.max(0,j))*n+Math.min(n-1,Math.max(0,i))];
   for(let j=0;j<n;j++)for(let i=0;i<n;i++){const o=(j*n+i)*4,v=at(i,j),s=(at(i+1,j)-at(i-1,j)+at(i,j+1)-at(i,j-1))/metres*(z<8?3:z<13?1.4:.7),line=step&&v>0&&(Math.floor(v/step)!==Math.floor(at(i+1,j)/step)||Math.floor(v/step)!==Math.floor(at(i,j+1)/step));
    if(line){im.data[o]=196;im.data[o+1]=156;im.data[o+2]=96;im.data[o+3]=70;}else{const l=s>0?232:8;im.data[o]=l;im.data[o+1]=l;im.data[o+2]=l*.8;im.data[o+3]=Math.min(150,Math.abs(s)*150);}}
   const k=c.canvas.ownerDocument.createElement('canvas');k.width=k.height=n;k.getContext('2d').putImageData(im,0,0);c.imageSmoothingEnabled=true;c.drawImage(k,0,0,TILE,TILE);}
  fill('water',()=>COLORS.water);c.strokeStyle=COLORS.shore;c.lineWidth=.8;for(const f of L.water||[]){trace(c,f.parts,true);c.stroke();}
  c.strokeStyle='#36565b';for(const f of L.waterway||[]){if(f.type!==2)continue;c.lineWidth=f.tags.class==='river'?2.2:1;trace(c,f.parts);c.stroke();}
  c.lineCap='round';c.lineJoin='round';for(const f of L.transportation||[]){if(f.type!==2)continue;const t=f.tags.class,main=/motorway|trunk|primary/.test(t),mid=/secondary|tertiary/.test(t);if(!main&&!mid&&z<13)continue;c.strokeStyle=main?COLORS.major:COLORS.line;c.globalAlpha=main?.9:mid?.75:/path|track/.test(t)?.35:.5;c.lineWidth=(main?2:mid?1.4:.9)*(z>=14?1.6:1);trace(c,f.parts);c.stroke();}
  // Voies ferrées de surface : trait sombre haché de clair.
  if(z>=10)for(const f of L.transportation||[]){if(f.type!==2||!E.RULES.rails.classes.includes(f.tags.class)||f.tags.brunnel==='tunnel'||Number(f.tags.layer)<0)continue;c.globalAlpha=.9;c.strokeStyle='#15120e';c.lineWidth=z>=14?2.2:1.4;trace(c,f.parts);c.stroke();c.strokeStyle=COLORS.line;c.lineWidth=z>=14?1.1:.6;c.setLineDash([4,4]);c.stroke();c.setLineDash([]);}
  c.globalAlpha=1;fill('building',()=>COLORS.building);
  c.strokeStyle=COLORS.border;c.setLineDash([5,4]);for(const f of L.boundary||[]){if(f.type!==2||f.tags.maritime||f.tags.admin_level>4)continue;c.globalAlpha=f.tags.admin_level<=2?.75:.3;c.lineWidth=f.tags.admin_level<=2?1.4:.8;trace(c,f.parts);c.stroke();}c.setLineDash([]);c.globalAlpha=1;
  const names=[];for(const f of L.place||[]){const n=f.tags['name:fr']||f.tags['name:latin']||f.tags.name;if(f.type===1&&n){const[x,y]=f.parts[0];if(x>=0&&y>=0&&x<TILE&&y<TILE)names.push({x,y,n,rank:Number(f.tags.rank)||20,kind:f.tags.class});}}
  for(const f of L.mountain_peak||[]){const n=f.tags.name;if(f.type===1&&n&&z>=11){const[x,y]=f.parts[0];names.push({x,y,n:'▲ '+n+(f.tags.ele?' '+Math.round(f.tags.ele)+' m':''),rank:30,kind:'peak'});}}
  return names;
 }
 // Plan du refuge : la cité relevée, vue du dessus, avec ses vraies maisons.
 function drawPlan(canvas,found){
  const S=192,c=canvas.getContext('2d'),s=found.survey,im=c.createImageData(S,S);canvas.width=canvas.height=S*2;const k=canvas.ownerDocument.createElement('canvas');k.width=k.height=S;let lo=255,hi=0;for(const v of s.levels){lo=Math.min(lo,v);hi=Math.max(hi,v);}
  for(let i=0;i<S*S;i++){const x=i%S,y=(i-x)/S,t=(s.levels[i]-lo)/Math.max(1,hi-lo),e=x<S-1&&y<S-1&&(s.levels[i]!==s.levels[i+1]||s.levels[i]!==s.levels[i+S]);let q=[62+t*46,72+t*34,48+t*28];if(e)q=[150,118,72];if(s.roads[i])q=[176,162,122];if(s.water[i]&&!s.roads[i])q=[36,66,72];if(s.built[i])q=[34,31,26];im.data.set([...q,255],i*4);}
  k.getContext('2d').putImageData(im,0,0);const d=canvas.getContext('2d');d.imageSmoothingEnabled=false;d.drawImage(k,0,0,S*2,S*2);d.strokeStyle='#f1d38e';d.lineWidth=3;d.beginPath();d.arc(S,S,16,0,Math.PI*2);d.stroke();d.fillStyle='#f1d38e';d.font='bold 15px sans-serif';d.textAlign='center';d.fillText('REFUGE',S,S-24);
 }

 function install(g,doc){
  if(g.earthMap219)return g.earthMap219;const button=doc.getElementById('earthButton219');if(!button)return null;
  const el=(tag,cls,text)=>{const n=doc.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;},act=(text,fn,cls)=>{const b=el('button',cls,text);b.type='button';b.addEventListener('click',fn);return b;};
  let box=null,canvas,c,status,actions,sheet,plan,facts,bar,input,results,view={x:.53,y:.36,zoom:2.2},point=null,found=null,running=0,frame=0;const tiles=new Map(),pointers=new Map();
  const tell=(text,bad=false)=>{status.textContent=text;status.classList.toggle('bad',bad);};
  const scale=()=>TILE*2**view.zoom;
  function draw(){
   frame=0;if(!box?.open)return;const dpr=Math.min(2,root.devicePixelRatio||1),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);}
   view.zoom=Math.max(view.zoom,Math.log2(h/TILE));const s=scale(),half=h/s/2;view.y=clamp(view.y,Math.min(.5,half),Math.max(.5,1-half));c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#17211c';c.fillRect(0,0,w,h);
   const z=clamp(Math.floor(view.zoom),0,TOP),n=2**z,x0=Math.floor((view.x-w/s/2)*n),x1=Math.floor((view.x+w/s/2)*n),y0=Math.max(0,Math.floor((view.y-h/s/2)*n)),y1=Math.min(n-1,Math.floor((view.y+h/s/2)*n)),size=s/n,labels=[];
   const wanted=[];for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)wanted.push([x,y,Math.hypot((x+.5)/n-view.x,(y+.5)/n-view.y)]);wanted.sort((a,b)=>a[2]-b[2]);
   for(const[x,y]of wanted){const X=Math.round((x/n-view.x)*s+w/2),Y=Math.round((y/n-view.y)*s+h/2),W=Math.ceil(size)+1,t=tile(z,x,y);
    if(t.canvas){c.drawImage(t.canvas,X,Y,W,W);for(const l of t.names)labels.push({...l,X:X+l.x/TILE*size,Y:Y+l.y/TILE*size});}
    else for(let up=1;up<=5&&z-up>=0;up++){const p=tiles.get([z-up,((x>>up)%2**(z-up)+2**(z-up))%2**(z-up),y>>up].join('/'));if(p?.canvas){const f=2**up,q=TILE/f;c.drawImage(p.canvas,(x-(x>>up)*f)*q,(y-(y>>up)*f)*q,q,q,X,Y,W,W);break;}}}
   // Noms : les plus importants d'abord, sans chevauchement.
   labels.sort((a,b)=>a.rank-b.rank);const used=[];c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';for(const l of labels.slice(0,220)){const big=/continent|country/.test(l.kind),px=big?14:/city/.test(l.kind)?13:11;c.font=(big||/city/.test(l.kind)?'600 ':'')+px+'px system-ui,sans-serif';const tw=c.measureText(l.n).width/2+5;if(l.X<-tw||l.X>w+tw||l.Y<0||l.Y>h||used.some(u=>Math.abs(u.X-l.X)<u.w+tw&&Math.abs(u.Y-l.Y)<px+5))continue;used.push({X:l.X,Y:l.Y,w:tw});c.strokeStyle='rgba(18,24,19,.85)';c.lineWidth=3;c.strokeText(l.n,l.X,l.Y);c.fillStyle=big?'#f0dfae':'#e9e2c6';c.fillText(l.n,l.X,l.Y);if(used.length>70)break;}
   if(point){let px=point.x;px+=Math.round(view.x-px);const X=(px-view.x)*s+w/2,Y=(point.y-view.y)*s+h/2,side=192/(40075016*Math.cos(point.lat*Math.PI/180))*s;c.strokeStyle='#ffd77a';c.lineWidth=2;if(side>10)c.strokeRect(X-side/2,Y-side/2,side,side);c.fillStyle='#ffd77a';c.beginPath();c.moveTo(X,Y);c.lineTo(X-8,Y-19);c.arc(X,Y-21,8.5,Math.PI*.9,Math.PI*.1);c.closePath();c.fill();c.strokeStyle='#231c0e';c.lineWidth=1.5;c.stroke();c.fillStyle='#231c0e';c.beginPath();c.arc(X,Y-21,3,0,Math.PI*2);c.fill();}
   // Échelle graphique.
   const at=locate(view.x,view.y),mpp=40075016*Math.cos(at.lat*Math.PI/180)/s;let u=10**Math.floor(Math.log10(mpp*110));for(const k of [5,2])if(u*k<=mpp*110){u*=k;break;}c.fillStyle='rgba(18,24,19,.8)';c.fillRect(12,h-34,u/mpp+16,24);c.strokeStyle='#e9e2c6';c.lineWidth=2;c.beginPath();c.moveTo(20,h-20);c.lineTo(20,h-15);c.lineTo(20+u/mpp,h-15);c.lineTo(20+u/mpp,h-20);c.stroke();c.font='11px system-ui,sans-serif';c.fillStyle='#e9e2c6';c.fillText(u>=1000?u/1000+' km':u+' m',20+u/mpp/2,h-25);
  }
  const redraw=()=>{frame||=root.requestAnimationFrame(draw);};
  let failed=0;
  function tile(z,x,y){
   const n=2**z,wx=(x%n+n)%n,key=[z,wx,y].join('/');let t=tiles.get(key);if(t){tiles.delete(key);tiles.set(key,t);if(!t.failed||Date.now()<t.failed)return t;}
   t={canvas:null,names:[],failed:0};tiles.set(key,t);while(tiles.size>KEEP)tiles.delete(tiles.keys().next().value);
   const source=g.earth219.source();Promise.all([source.map(z,wx,y),source.relief(z,wx,y).catch(()=>null)]).then(([m,r])=>{const k=doc.createElement('canvas');k.width=k.height=TILE;t.names=drawTile(k.getContext('2d'),z,m||{},r);t.canvas=k;if(failed){failed=0;tell('Touchez la carte pour choisir où poser le refuge.');}redraw();}).catch(()=>{t.failed=Date.now()+8000;if(!failed++)tell('Cartes du monde injoignables. Ce mode demande une connexion pour choisir un lieu.',true);});return t;
  }
  const zoomBy=(d,px=canvas.clientWidth/2,py=canvas.clientHeight/2)=>{const s=scale(),x=view.x+(px-canvas.clientWidth/2)/s,y=view.y+(py-canvas.clientHeight/2)/s;view.zoom=clamp(view.zoom+d,MIN,MAX);const q=scale();view.x=x-(px-canvas.clientWidth/2)/q;view.y=y-(py-canvas.clientHeight/2)/q;redraw();};
  function choose(lat,lon,name='',zoom=null){if(running)return;const p=project(lat,lon);point={...p,lat,lon,name};found=null;if(zoom){view={x:p.x,y:p.y,zoom};}show();tell((name?name+' · ':'')+E.coords(point));redraw();}
  function show(){
   actions.replaceChildren();sheet.hidden=!found;if(!point)return;
   if(found){actions.append(act('FONDER LE REFUGE ICI',begin,'primary'),act('CHOISIR UN AUTRE POINT',()=>{found=null;point=null;show();tell('Touchez la carte pour choisir où poser le refuge.');redraw();}));}
   else actions.append(act('RELEVER CE LIEU',look,'primary'));
  }
  const progress=(text,v)=>{bar.hidden=false;bar.value=v;tell(text+'…');};
  async function job(fn){const mine=++running;for(const b of actions.querySelectorAll('button'))b.disabled=true;box.setAttribute('aria-busy','true');try{return await fn(mine);}catch(error){if(box.open){tell(error?.message||'Relevé impossible.',true);show();}return null;}finally{running=0;bar.hidden=true;box.removeAttribute('aria-busy');for(const b of actions.querySelectorAll('button'))b.disabled=false;}}
  const look=()=>job(async()=>{const at=point,r=await g.earth219.inspect(at,progress);if(point!==at||!box.open)return;found=r;const p=project(r.place.lat,r.place.lon);point={...p,...r.place};view={x:p.x,y:p.y,zoom:Math.max(view.zoom,15.4)};show();redraw();drawPlan(plan,r);
   facts.replaceChildren();for(const[k,v]of [['Lieu',r.place.name||'Sans nom'],['Position',E.coords(r.place)],['Altitude',Math.round(r.survey.altitude)+' m'],['Climat estimé',r.climate.name],['Bâtiments d’avant',String(r.survey.buildings.length)],['Défense',r.local.sheet.sentence]])facts.append(el('dt','',k),el('dd','',v));
   tell(r.moved>8?'Refuge déplacé de '+r.moved+' m, sur le terrain dégagé le plus proche.':'Terrain relevé. Le refuge peut s’installer ici.');});
  const begin=()=>job(async()=>{
   if(g.startupReady===false||g.state!=='menu')return;g.refreshContinue?.();if(g.ui?.continueButton&&!g.ui.continueButton.disabled&&root.confirm?.('Remplacer la campagne active ? Ses dernières actions seront remplacées. Exportez une copie depuis les paramètres pour la conserver. Annuler ne change rien.')!==true)return;
   const ok=await g.earth219.start(found,{difficulty:g.selectedDifficulty?.(),scenario:doc.getElementById('startScenario')?.value},progress);if(ok)box.close();else throw Error('Départ impossible ici : choisissez un autre point.');});
  async function find(event){event.preventDefault();const text=input.value.trim();if(!text||running)return;results.replaceChildren();tell('Recherche…');try{const list=await g.earth219.source().search(text);if(!list.length)return tell('Aucun lieu trouvé pour « '+text+' ».',true);tell(list.length+' lieu'+(list.length>1?'x':'')+' trouvé'+(list.length>1?'s':'')+'.');for(const p of list)results.append(act(p.name,()=>{results.replaceChildren();choose(p.lat,p.lon,p.name.split(',').slice(0,2).join(','),15);}));}catch(error){tell(error.message,true);}}
  function build(){
   box=el('dialog','earth219');box.id='earthMap219';box.setAttribute('aria-labelledby','earthTitle219');
   const head=el('header'),title=el('h2','','LE MONDE D’AVANT');title.id='earthTitle219';head.append(title,el('p','','La Terre entière, à l’échelle 1. Choisissez où poser votre refuge.'),act('FERMER',()=>box.close()));
   const stage=el('div','earth219-stage');canvas=el('canvas');canvas.tabIndex=0;canvas.setAttribute('role','application');canvas.setAttribute('aria-label','Carte du monde. Flèches pour se déplacer, plus et moins pour zoomer, Entrée pour choisir le centre.');c=canvas.getContext('2d');
   const zoom=el('div','earth219-zoom');for(const[t,l,d]of [['+','Zoomer',1],['−','Dézoomer',-1]]){const b=act(t,()=>zoomBy(d));b.setAttribute('aria-label',l);zoom.append(b);}stage.append(canvas,zoom);
   const side=el('aside'),form=el('form');input=el('input');input.type='search';input.maxLength=120;input.placeholder='Ville, village, adresse';input.setAttribute('aria-label','Chercher un lieu');const go=el('button','','CHERCHER');go.type='submit';form.append(input,go);form.addEventListener('submit',find);results=el('div','earth219-results');
   const ideas=el('div','earth219-ideas');for(const[n,a,b]of IDEAS)ideas.append(act(n,()=>choose(a,b,n,15)));
   status=el('p','earth219-status');status.setAttribute('role','status');bar=el('progress');bar.max=1;bar.hidden=true;sheet=el('section','earth219-sheet');sheet.hidden=true;plan=el('canvas');plan.width=plan.height=384;plan.setAttribute('role','img');plan.setAttribute('aria-label','Plan de la cité relevée');facts=el('dl');sheet.append(plan,facts);actions=el('div','earth219-actions');side.append(form,results,ideas,status,bar,sheet,actions);
   const foot=el('footer');foot.append('Cartes : ');Source.CREDITS.forEach((q,i)=>{const a=el('a','',q.text);a.href=q.url;a.target='_blank';a.rel='noopener noreferrer';foot.append(i?' · ':'',a);});box.append(head,stage,side,foot);doc.body.append(box);
   let moved=0,pinch=0;const middle=()=>{const p=[...pointers.values()];return{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2,d:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)};},pos=e=>{const r=canvas.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top};};
   canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture?.(e.pointerId);if(!pointers.size)moved=0;pointers.set(e.pointerId,pos(e));if(pointers.size===2)pinch=middle().d;});
   canvas.addEventListener('pointermove',e=>{const a=pointers.get(e.pointerId);if(!a)return;const b=pos(e);if(pointers.size===1){moved+=Math.hypot(b.x-a.x,b.y-a.y);view.x-=(b.x-a.x)/scale();view.y-=(b.y-a.y)/scale();}pointers.set(e.pointerId,b);if(pointers.size===2){moved=99;const m=middle();if(pinch>0&&m.d>0)zoomBy(Math.log2(m.d/pinch),m.x,m.y);pinch=m.d;}redraw();});
   const up=e=>{const a=pointers.get(e.pointerId);if(!a)return;pointers.delete(e.pointerId);if(e.type==='pointerup'&&!pointers.size&&moved<6){const s=scale(),q=locate(view.x+(a.x-canvas.clientWidth/2)/s,view.y+(a.y-canvas.clientHeight/2)/s);choose(q.lat,q.lon);if(view.zoom<12)zoomBy(Math.min(3,12-view.zoom),a.x,a.y);}};canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
   canvas.addEventListener('wheel',e=>{e.preventDefault();const p=pos(e);zoomBy(clamp(-e.deltaY*(e.deltaMode?.05:.0022),-1,1),p.x,p.y);},{passive:false});
   canvas.addEventListener('keydown',e=>{const s=90/scale(),k={ArrowLeft:[-s,0],ArrowRight:[s,0],ArrowUp:[0,-s],ArrowDown:[0,s]}[e.key];if(k){view.x+=k[0];view.y+=k[1];}else if(e.key==='+'||e.key==='=')zoomBy(.5);else if(e.key==='-')zoomBy(-.5);else if(e.key==='Enter'){const q=locate(view.x,view.y);choose(q.lat,q.lon);}else return;e.preventDefault();redraw();});
   // Les touches du jeu restent au repos derrière cet écran.
   for(const type of ['keydown','keyup'])box.addEventListener(type,e=>e.stopPropagation());root.addEventListener?.('resize',redraw);
  }
  function open(){if(g.startupReady===false||g.state!=='menu')return false;if(!box)build();if(!box.open)box.showModal();if(!point)tell('Touchez la carte pour choisir où poser le refuge.');show();redraw();input.focus();return true;}
  button.addEventListener('click',open);
  return g.earthMap219=Object.freeze({open,choose,look,begin,state:()=>({open:!!box?.open,point,found,running:!!running,view:{...view},tiles:tiles.size,status:status?.textContent})});
 }
 return Object.freeze({IDEAS,project,locate,drawTile,drawPlan,install});
});
