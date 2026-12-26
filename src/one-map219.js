// Une seule carte, trois échelles (docs/GAME_BIBLE.md §7.9) : cité → routes → région sur l'atlas existant.
// Présentation seulement : l'échelle se lit dans le zoom de l'atlas ; lieux, besoins et dangers viennent des registres
// de leurs propriétaires. Ce module ne crée ni stock, ni règle, ni tirage, ni horloge, ni état sauvegardé, et ne
// retire aucun contrôle : boutons, touches, molette et pincement de l'atlas restent les mêmes.
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DeadwallOneMap219=api;
 if(root.document){
  const mount=()=>root.setTimeout(()=>{if(root.DEADWALL)api.install(root.DEADWALL,root.document);},0);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
})(globalThis,function(root){
 'use strict';
 const lib=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=lib('DeadwallCore','./core.js'),P=lib('DeadwallAtlasProjection','./atlas-projection.js'),Needs=lib('DeadwallExplorationNeeds217','./exploration-needs217.js');
 // Bornes d'affichage, en mètres visibles sur le petit côté de la carte ; aucune règle de jeu ne les lit.
 const CITY_TO=400,ROADS_SPAN=2400,REGION_FROM=6000,PLACE_SPAN=220,ROWS=5;
 // Mêmes identifiants et mêmes noms que la table des échelles du carnet.
 const SCALES=Object.freeze([['abords','La cité et ses abords','2'],['secteurs',Needs.SCALE_NAMES.secteurs,'4'],['region',Needs.SCALE_NAMES.region,'1']].map(([id,name,key])=>Object.freeze({id,name,key})));
 const ORDER=SCALES.map(s=>s.id),SIDES={north:'nord',south:'sud',east:'est',west:'ouest'};
 const read=(fn,fallback)=>{try{return fn()??fallback;}catch{return fallback;}};
 const metres=Needs.metres;
 // Étendue entière de la carte : fenêtre des cantons vus d'un monde sans bord, sinon côté de la région.
 function extent(g,v){const w=v.world;return w.unbounded?read(()=>root.DeadwallOpenWorld217Atlas.window(g,v).size,Infinity):read(()=>w.extent().w,w.size);}
 // Échelle lue dans la caméra. Une vue rapprochée loin de D-17 reste à l'échelle des routes.
 function scaleOf(cam,home,full=Infinity){
  const span=Math.min(cam.width,cam.height)/cam.scale;
  if(span>=Math.min(REGION_FROM,full*.75))return'region';
  return span<=CITY_TO&&Math.hypot(cam.x-home.x,cam.y-home.y)<=CITY_TO/2?'abords':'secteurs';
 }
 const siteOf=(v,id)=>read(()=>v.world.unbounded?root.DeadwallOpenWorld217Atlas.place(v,id):v.world.site?v.world.site(id):v.world.pois.find(p=>p.id===id),null);
 // Lieux et besoins d'une échelle : les lieux encore approvisionnés que le carnet connaît déjà, voile de l'âge compris.
 // Ce que montre une échelle : `places`, `needs`, `dangers`, chacun avec sa position régionale si elle est connue.
 function facts(g,v,scale){
  const home=P.home(g),open=read(()=>g.explorationScales.offers(),null);
  const offered=entry=>!open||open.some(s=>s.entries.some(e=>e.kind===entry.kind&&e.id===entry.id));
  const options={offered,regionWorld:v.world},places=[],dangers=[];
  const away=p=>'à '+metres(Math.hypot(p.x-home.x,p.y-home.y))+' '+Needs.bearing(Math.round(p.x-home.x),Math.round(p.y-home.y));
  const place=(id,name,text,p)=>places.push({id,name,text,x:p?.x,y:p?.y}),danger=(id,name,text,p)=>dangers.push({id,name,text,x:p?.x,y:p?.y});
  if(scale==='abords'){
   if(g.phase==='warning'||g.phase==='assault')for(const gate of P.gatesFor(g))if((g.fronts||[]).includes(gate.id))danger('front:'+gate.id,'Front '+SIDES[gate.id],g.phase==='assault'?'La horde attaque de ce côté.':'La horde arrive de ce côté.',gate);
   for(const s of read(()=>g.sectors219.all(),[]))if(['threatened','contested','lost'].includes(s.state))danger('sector:'+s.rank,s.name,{threatened:'Secteur menacé.',contested:'Secteur disputé.',lost:'Secteur perdu, à reprendre.'}[s.state]);
  }else if(scale==='secteurs'){
   const posts=read(()=>g.outposts217.roads(),[]);
   for(const r of posts)place('outpost:'+r.id,r.name,'Avant-poste · route '+(r.guarded?'gardée':'sans garde')+', '+away(r)+' de D-17.',r);
   for(const t of read(()=>g.roads219.trips(),[]))place('trip:'+t.id+':'+Math.round(t.left),'Convoi de '+t.name,(t.stopped?'Arrêté, route barrée':'En route vers D-17')+', '+away(t)+' de D-17.',t);
   for(const c of read(()=>g.fieldSupplies.snapshot().caches,[])){const b=read(()=>C.FieldSupplies.resolve(v.world,c.id),null);if(b)place('relay:'+c.id,'Relais de provisions',Math.round(C.bagTotal(c.stock))+' unités en réserve, '+away(b)+' de D-17.',b);}
   const marks=read(()=>Needs.landmarks(g,{regionWorld:null}),[]),spot=id=>posts.find(r=>r.id===id)||marks.find(m=>m.id==='quartier:'+id);
   for(const c of read(()=>g.roads219.cuts(),[]))danger('road:'+c.id,(c.state==='harried'?'Route menacée':'Route coupée')+' · '+c.name,c.section+'. '+c.effect+' '+c.remedy,spot(c.id));
   if(offered(Needs.TERMS.quartier.entry)){const held=read(()=>g.territories.snapshot().sectors,{});for(const m of marks){const s=held[m.id.slice(9)]?.status;if(m.kind==='quartier'&&(s==='contested'||s==='lost'))danger(m.id,m.name,s==='lost'?'Quartier perdu, à reprendre.':'Quartier disputé.',m);}}
  }else{
   const pin=v.pin&&siteOf(v,v.pin);if(pin)place('pin:'+pin.id,pin.name,'Repère choisi, '+away(pin)+' de D-17.',pin);
   for(const m of read(()=>g.factions217.marks(),[])){
    const standing=read(()=>g.factions219?.present?.(m.id)?g.factions219.standing(m.id):g.factions217.standing(m.id),''),row=[m.id,m.text.replace(/ · $/,''),(standing?standing+', ':'')+away(m)+' de D-17.',m];
    (standing==='Hostile'?danger:place)('faction:'+row[0],...row.slice(1));
   }
   const tide=read(()=>g.tide219.mark(),null);if(tide)danger('tide','Migration · vague '+tide.wave,tide.size+' infectés, '+away(tide)+' de D-17.',tide);
   for(const id of v.seen||[])if(v.notes?.[id]==='danger'){const p=siteOf(v,id);if(p)danger('note:'+id,p.name,'Votre note : danger, '+away(p)+' de D-17.',p);}
  }
  for(const s of [...read(()=>Needs.sources(g,options),[])].sort((a,b)=>a.distance-b.distance||(a.id<b.id?-1:1)))if(s.scale===scale&&offered(s.entry)&&!places.some(p=>p.id==='pin:'+s.id.slice(5)))
   place(s.id,s.kind==='gisement'?C.RESOURCE_META[Object.keys(s.remaining)[0]].label.toLowerCase().replace(/^./,x=>x.toUpperCase())+' autour de D-17':s.name,s.term+' · '+Object.entries(s.remaining).map(([k,n])=>n+' '+C.RESOURCE_META[k].label.toLowerCase()).join(', ')+', '+('à '+metres(s.distance)+' '+s.cap).trim()+' de D-17.',s);
  // Villes nommées, déjà écrites sur la carte : les plus proches de D-17 d'abord.
  if(scale==='region')for(const t of [...read(()=>v.world.unbounded?root.DeadwallOpenWorld217Atlas.towns(v):v.world.towns,[])].sort((a,b)=>Math.hypot(a.x-home.x,a.y-home.y)-Math.hypot(b.x-home.x,b.y-home.y)).slice(0,ROWS))place('town:'+t.id,t.name,'Ville nommée, '+away(t)+' de D-17.',t);
  const list=read(()=>g.explorationScales.needs(),[]),found=read(()=>Needs.proposals(g,list,options),[]),needs=[];
  list.forEach((need,i)=>{
   const all=found[i]?.places||[],here=all.filter(p=>p.scale===scale),own=(need.scale||'abords')===scale;
   if(!here.length&&!own)return;
   const other=all.find(p=>p.scale!==scale);
   needs.push({id:need.id,name:need.label,text:here.length?'':all.length?'Source connue à une autre échelle : '+Needs.SCALE_NAMES[other.scale]+'.':found[i]?.none||need.detail,places:here.map(p=>({id:p.id,name:p.name,text:p.amount+' '+C.RESOURCE_META[need.resource].label.toLowerCase()+', '+('à '+metres(p.distance)+' '+p.cap).trim(),x:p.x,y:p.y}))});
  });
  return{scale,places,needs,dangers};
 }
 // Repères de l'échelle courante, en pixels d'écran : anneau doré = répond à un besoin ; triangle rouge = danger connu.
 function paint(c,cam,data,labelBounds){
  const on=p=>{if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return null;const q=cam.screen(p.x,p.y);return q.x<0||q.y<0||q.x>cam.width||q.y>cam.height?null:q;};
  const rings=[],used=[];let drawn=0;c.save();c.setLineDash?.([]);
  for(const p of data.needs.flatMap(n=>n.places)){
   const q=on(p);if(!q||rings.some(r=>Math.hypot(r.x-q.x,r.y-q.y)<28))continue;rings.push(q);drawn++;
   for(const [color,width]of [['rgba(10,24,16,.85)',5],['#f3c65a',2.5]]){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.arc(q.x,q.y,12,0,Math.PI*2);c.stroke();}
  }
  for(const d of data.dangers){
   const q=on(d);if(!q)continue;drawn++;
   c.beginPath();c.moveTo(q.x,q.y-10);c.lineTo(q.x+9,q.y+6);c.lineTo(q.x-9,q.y+6);c.closePath();c.fillStyle='#c2452f';c.fill();c.strokeStyle='#fff0d8';c.lineWidth=1.5;c.stroke();
   c.fillStyle='#fff0d8';c.font='bold 11px system-ui, sans-serif';c.textAlign='center';c.fillText('!',q.x,q.y+4);
   c.font='12px system-ui, sans-serif';const r=labelBounds?.(c.measureText(d.name).width,q.x,q.y+22,cam.width,cam.height,[],used);
   if(r){used.push(r);c.fillStyle='rgba(38,14,10,.9)';c.fillRect(r.x,r.y,r.w,r.h);c.fillStyle='#ffd9c4';c.fillText(d.name,r.x+r.w/2,q.y+22);}
  }
  c.restore();return drawn;
 }
 function install(g,doc){
  if(!g||!doc?.body||g.oneMap219)return false;
  const R=root.DeadwallAtlasRender;if(typeof R?.render!=='function'||Object.isFrozen(R))return false;
  const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const write=(n,t)=>{if(n.textContent!==t)n.textContent=t;};
  const button=(text,fn)=>{const b=el('button',text);b.type='button';b.addEventListener('click',fn);return b;};
  const map=()=>doc.getElementById('frontierMap'),atlas=()=>map()?.atlas||null;
  let bar=null,status=null,panel=null,lists=null,buttons=null,seen=null,data=null,key='',current=null;
  // Barre d'échelle au-dessus de la carte, ce qu'elle montre au-dessous.
  function mount(){
   if(bar)return true;const canvas=map(),frame=canvas?.parentNode;if(!frame||typeof frame.before!=='function')return false;
   bar=el('div',undefined,'one-map-scales219');bar.id='oneMapScales219';bar.setAttribute('role','group');bar.setAttribute('aria-label','Échelle de la carte');
   buttons=new Map(SCALES.map(s=>{const b=button(s.name,()=>go(s.id));b.id='oneMap219-'+s.id;b.setAttribute('aria-keyshortcuts',s.key);bar.append(b);return[s.id,b];}));
   status=el('p',undefined,'one-map-status219');status.id='oneMapStatus219';status.setAttribute('role','status');bar.append(status);frame.before(bar);
   panel=el('aside',undefined,'one-map-facts219');panel.id='oneMapFacts219';panel.setAttribute('aria-label','Ce que montre cette échelle');
   lists={};for(const [id,title]of [['needs','BESOINS DE LA CITÉ'],['places','LIEUX CONNUS'],['dangers','DANGERS CONNUS']]){const card=el('div');lists[id]=el('ul');card.append(el('small',title),lists[id]);panel.append(card);}
   (doc.getElementById('atlasCoordinates')||frame).after(panel);
   canvas.setAttribute('aria-label',(canvas.getAttribute('aria-label')||'')+' 4 routes, Page précédente et Page suivante pour changer d’échelle.');
   canvas.addEventListener('keydown',e=>{const to={4:()=>go('secteurs'),PageUp:()=>step(-1),PageDown:()=>step(1)}[e.key];if(!to||e.ctrlKey||e.altKey||e.metaKey)return;e.preventDefault();e.stopPropagation();to();});
   return true;
  }
  // Au début d'un monde sans bord, la carte entière ne fait que quelques kilomètres : les routes en montrent la moitié.
  const roadsSpan=()=>Math.min(ROADS_SPAN,extent(g,seen||g.frontier.overview())/2);
  function centre(p){const a=atlas();if(a)a.focusPoint(p.x,p.y,Math.hypot(p.x-P.home(g).x,p.y-P.home(g).y)<=CITY_TO/2?P.RULES.citySpan:current==='region'?roadsSpan():PLACE_SPAN);}
  // Aller à une échelle : D-17, les routes autour du Commandant (ou de D-17 s'il y est), la carte entière.
  function go(id){
   const a=atlas();if(!a||!ORDER.includes(id))return false;
   if(id==='abords')a.city();else if(id==='region')a.fit();
   else{const f=g.frontier.position(),p=f.active?f:P.home(g);a.focusPoint(p.x,p.y,roadsSpan());}
   a.zoom(1);return true;
  }
  const step=by=>go(ORDER[Math.max(0,Math.min(ORDER.length-1,ORDER.indexOf(current||'region')+by))]);
  function open(id){
   g.exploration125?.closeOverlay?.();
   if(g.frontierUI?.open?.()===false||!atlas())return false;
   go(id);bar?.scrollIntoView?.({block:'start'});map().focus?.({preventScroll:true});return true;
  }
  function rows(list,items,empty){
   list.replaceChildren();
   const item=row=>{const li=el('li');li.append(el('strong',row.name));if(row.text)li.append(el('span',row.text));if(Number.isFinite(row.x)){const b=button('CENTRER',()=>centre(row));b.setAttribute('aria-label','Centrer la carte : '+row.name);li.append(b);}return li;};
   for(const row of items.slice(0,ROWS)){const li=item(row);if(row.places?.length){const sub=el('ul');for(const p of row.places)sub.append(item(p));li.append(sub);}list.append(li);}
   if(items.length>ROWS)list.append(el('li','Et '+(items.length-ROWS)+' de plus dans le carnet.'));
   if(!items.length)list.append(el('li',empty));
  }
  // Appelé à chaque dessin de l'atlas. Les registres ne sont relus que si l'échelle change ou si le jeu a rendu un nouvel état.
  function show(c,v,cam){
   if(!mount())return;
   const home=P.home(g),scale=scaleOf(cam,home,extent(g,v));
   if(seen!==v||current!==scale||!data){seen=v;current=scale;data=facts(g,v,scale);}
   paint(c,cam,data,R.labelBounds);
   for(const [id,b]of buttons){const on=String(id===scale);if(b.getAttribute('aria-pressed')!==on)b.setAttribute('aria-pressed',on);}
   write(status,'Échelle : '+SCALES.find(s=>s.id===scale).name+' · '+metres(Math.min(cam.width,cam.height)/cam.scale)+' de haut. Anneau doré : répond à un besoin. Triangle rouge : danger connu.');
   const next=JSON.stringify([scale,data.places.slice(0,ROWS+1),data.places.length,data.needs,data.dangers]);
   if(next!==key){key=next;rows(lists.needs,data.needs,'Aucun besoin ne se règle à cette échelle.');rows(lists.places,data.places,'Aucun lieu connu à cette échelle.');rows(lists.dangers,data.dangers,'Aucun danger connu à cette échelle.');}
  }
  const render=R.render;
  R.render=function(c,game,v,cam,...rest){
   const result=render.call(this,c,game,v,cam,...rest);
   if(game===g&&v?.world)try{show(c,v,cam);}catch{/* un repère illisible ne doit jamais empêcher la carte */}
   return result;
  };
  // Depuis la feuille de D-17 (touche M dans la cité) : dézoomer mène à la même carte, sans rien retirer à la feuille.
  const sheet=doc.getElementById('deadwall125-map'),paper=sheet?.querySelector?.('canvas');
  let wider=null;
  if(paper&&typeof paper.before==='function'){
   wider=button('DÉZOOMER : ROUTES ET RÉGION',()=>open('abords'));wider.id='oneMapWider219';wider.className='one-map-wider219';paper.before(wider);
   const out=e=>{if(g.state!=='playing')return;e.preventDefault();e.stopPropagation();open('abords');};
   paper.addEventListener('wheel',e=>{if(e.deltaY>0)out(e);},{passive:false});
   sheet.addEventListener('keydown',e=>{if(e.key==='-'||e.key==='PageDown')out(e);});
  }
  const sync=()=>{if(wider&&wider.hidden!==(g.state!=='playing'))wider.hidden=g.state!=='playing';};
  for(const name of ['updateUI','startNew','restoreSave','returnToMenu']){const old=g[name];if(typeof old!=='function')continue;g[name]=function(...args){const result=old.apply(this,args);if(name!=='updateUI')seen=data=null;sync();return result;};}
  // Chaque échelle du carnet mène à la même carte, déjà cadrée.
  for(const card of doc.getElementById('explorationScalesWhere')?.children||[]){const b=button('VOIR SUR LA CARTE',()=>open(card.dataset.scale));b.id='oneMapOpen219-'+card.dataset.scale;b.className='one-map-open219';card.append?.(b);}
  g.oneMap219=Object.freeze({go,step,open,current:()=>current,facts:scale=>facts(g,g.frontier.overview(),scale)});
  sync();return true;
 }
 return Object.freeze({install,SCALES,scaleOf,facts,paint});
});
