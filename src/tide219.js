/* Marée (docs/GAME_BIBLE.md §8.6), pour les NOUVELLES campagnes seulement.
   - Le préavis se gagne : au passage calme → alerte, guet, Léa, avant-postes ravitaillés et migration repérée ajoutent des
     secondes à l'alerte du moteur, comme le beffroi (src/great-works217.js). Rien n'est pris sur le calme.
   - Une seule horde, deux échelles : au calme de chaque vague, une horde « migration » DÉJÀ présente en région
     (src/world-evolution.js) est tenue pour la vague, par hachage de la graine et du numéro de vague. Aucun tirage. Elle marche
     vers D-17, en sortie comme hors sortie (ni en pause, ni dossier ouvert), par la route gardée quand il y en a une. Repérée, elle
     est marquée avec l'effectif de la vague et, hors vague menée, la vague frappe d'abord de son côté s'il est ouvert.
   - Elle est l'image de la vague : la part qu'on en abat avant l'assaut manque à la vague, dans une limite.
   - À l'assaut elle quitte la région. Si le Commandant l'a sous les yeux, elle continue sa marche et part dès qu'il la perd de vue ;
     s'il la suit jusqu'à la vague suivante, elle redevient une horde ordinaire. La vague, elle, n'attend pas et ne change plus.
     Sa place est repeuplée plus tard par une migration, selon la cadence des hordes régionales.
   Toutes les valeurs sont dans C.Tide219Rules. Une campagne commencée avant cette règle garde le préavis du moteur. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),A=need('DeadwallAbominations217','./abominations217.js'),K7=need('DeadwallRegionAbominations219','./region-abominations219.js'),Posts=need('DeadwallOutposts217','./outposts217.js'),Roads=need('DeadwallRoads219','./roads219.js'),Routing=need('DeadwallFrontierRouting','./frontier-routing.js');
 const R=C.Tide219Rules,M=R.migration;
 const KEYS=['version','active','horde','warning'],HORDE_KEYS=['wave','group','lost','by','side','cut'],WARNING_KEYS=['wave','gain','span'];
 const AHEAD=25,GROUP=/^W\d{4,9}$/,MAX_WAVE=1e7,MAX_COUNT=1e6,MAX_SPAN=3600,CHECK_SECONDS=.5,HOME=4096;
 const NAMES=Object.freeze({north:'nord',east:'est',south:'sud',west:'ouest'}),BY=Object.freeze({north:'par le nord',east:'par l’est',south:'par le sud',west:'par l’ouest'}),SEEN=['commander','outpost'];
 function initial(){return{version:1,active:false,horde:null,warning:null};}
 function fresh(){return{...initial(),active:true};}
 const strict=(raw,keys)=>raw&&typeof raw==='object'&&!Array.isArray(raw)&&Object.keys(raw).length===keys.length&&Object.keys(raw).every(k=>keys.includes(k));
 const int=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
 function validate(raw,full){
  if(raw===undefined)return initial();
  const fail=()=>{throw Error('Marée 219 invalide.');},last=int(full?.wave,1,MAX_WAVE)?full.wave:MAX_WAVE;
  if(!strict(raw,KEYS)||raw.version!==1||typeof raw.active!=='boolean'||!raw.active&&(raw.horde||raw.warning))fail();
  const h=raw.horde,w=raw.warning;
  // Un côté n'est connu que d'une migration repérée.
  if(h!==null&&(!strict(h,HORDE_KEYS)||!int(h.wave,1,last)||typeof h.group!=='string'||!GROUP.test(h.group)||!int(h.lost,0,MAX_COUNT)||!int(h.cut,0,MAX_COUNT)
   ||h.by!==null&&!SEEN.includes(h.by)||(h.by===null?h.side!==null:!Object.hasOwn(NAMES,h.side))))fail();
  if(w!==null&&(!strict(w,WARNING_KEYS)||!int(w.wave,1,last)||!Number.isFinite(w.gain)||w.gain<0||w.gain>R.cap*2||!Number.isFinite(w.span)||w.span<0||w.span>MAX_SPAN))fail();
  return{version:1,active:raw.active,horde:h&&{...h},warning:w&&{...w}};
 }
 const alive=h=>Math.max(0,(Number(h.count)||0)-(Number(h.lost)||0));
 // Préavis gagné, en secondes, avant la saison : fonction pure de ce qui veille.
 function gainOf(q){
  const rows=[['guet',Math.min(R.guard.posts,q.guards)*R.guard.seconds],['Léa',q.lea?R.lea:0],['avant-postes',Math.min(R.outpost.posts,q.outposts)*R.outpost.seconds],['migration repérée',q.spotted?R.spotted:0]].filter(r=>r[1]>0);
  return{rows,seconds:Math.min(R.cap,rows.reduce((n,r)=>n+r[1],0))};
 }
 // Noyau de la vague : une migration debout, assez loin de D-17 ; par hachage, sans tirage.
 function choose(groups,home,seed,wave,except=null){
  const list=groups.filter(h=>h&&typeof h.id==='string'&&GROUP.test(h.id)&&h.kind==='migrating'&&h.id!==except&&alive(h)>0&&Math.hypot(h.x-home.x,h.y-home.y)>=M.minDistance).sort((a,b)=>a.id<b.id?-1:1);
  return list.length?list[A.hash(seed,'maree:'+wave)%list.length]:null;
 }
 // Contacts retirés de la vague : la part de la migration qui est tombée, bornée par la part réglée et par le plancher.
 const cutOf=(fallen,size,total)=>size>0?Math.max(0,Math.min(Math.floor(total*Math.min(M.cull,fallen/size)+1e-9),total-M.floor)):0;
 // Cap vers D-17 : la route la plus proche, prise dans le sens de la cité, mêlée au cap direct.
 function heading(h,home,road){
  const to=Math.atan2(home.y-h.y,home.x-h.x);if(!road)return to;
  let a=Math.atan2(road.b.y-road.a.y,road.b.x-road.a.x);if(Math.cos(a-to)<0)a+=Math.PI;
  return Math.atan2(Math.sin(a)*M.road+Math.sin(to)*(1-M.road),Math.cos(a)*M.road+Math.cos(to)*(1-M.road));
 }
 const number=n=>String(Math.round(n*10)/10).replace('.',','),contacts=n=>n+' contact'+(n>1?'s':'');
 function install(g){
  if(g.tide219)return g.tide219;if(!g.expansions)throw Error('Installer les opérations avant la marée 219.');
  let state=initial(),clock=-Infinity,mark=null,roads=new Map();
  const forget=()=>{clock=-Infinity;mark=null;roads=new Map();};
  const playing=()=>g.state==='playing'&&!g.gameOver&&Boolean(g.world);
  const safely=(fn,fallback)=>{try{return fn()??fallback;}catch(error){return fallback;}};
  const seed=()=>g.world?.seed??0,say=(message,tone)=>g.notify?.(message,tone);
  const overviewOf=()=>safely(()=>g.worldEvolution.overview(),null);
  const groups=()=>overviewOf()?.groups||[];
  const home=()=>safely(()=>g.frontier.world().home,{x:HOME,y:HOME});
  const posts=()=>g.cityRadio217?.active?.()===false?[]:safely(()=>g.outposts217.roads(),[]).filter(p=>p.guarded);
  const horde=()=>state.horde&&state.horde.wave===g.wave?state.horde:null;
  const warning=()=>state.warning&&state.warning.wave===g.wave?state.warning:null;
  // Le premier front s'aligne sur un côté ouvert, hors vague menée : sinon le terrain ou la Meneuse décide.
  const closed=side=>{const sides=g.world?.terrain217?.sides;return Boolean(sides)&&!C.OpenSiege217.open(sides).includes(side);};
  const aligned=side=>!closed(side)&&!safely(()=>g.abominations217.forecast(),null);
  // Le côté de la migration passe en tête ; le nombre de fronts ne change pas. Sur terrain, chaque front garde la part de sa largeur.
  function align(side){
   g.fronts=[side,...g.fronts.filter(f=>f!==side)].slice(0,g.fronts.length);
   const sides=g.world?.terrain217?.sides;
   if(sides&&g.openSiege217)g.openSiege217={...g.openSiege217,fronts:Object.freeze(g.fronts.slice()),shares:C.OpenSiege217.shares(g.fronts,sides),emitted:Object.fromEntries(g.fronts.map(f=>[f,0]))};
  }
  // Effectif de la vague que porte la migration : le plan annoncé, sinon celui que le moteur calculerait maintenant.
  function carried(){
   const s=horde();if(!s)return 0;
   if(g.wavePlan&&g.phase!=='calm')return g.wavePlan.total;
   let plan=C.wavePlan(g.wave,g.difficulty,g.signature,g.balance217?.curve?.());plan=g.seasons219?.wavePlan?.(plan)??plan;
   const total=(g.hordeMass219?.wavePlan?.(plan)??plan).total,h=groups().find(o=>o.id===s.group);
   return total-(h?missing(s,h,total):0);
  }
  // Même mesure partout : ce qui est tombé depuis la désignation, rapporté à l'effectif d'alors.
  const missing=(s,h,total)=>cutOf(h.lost-s.lost,h.count-s.lost,total);
  function sources(){
   const team=overviewOf()?.companions||[];
   return gainOf({guards:[...(g.world?.buildings?.values?.()||[])].filter(b=>b&&!b.dead&&b.completed&&R.guard.types.includes(b.type)).length,
    lea:team.some(c=>c.id==='lea'&&c.health>0)&&!g.companionWounds219?.sidelined?.('lea'),outposts:posts().length,spotted:Boolean(horde()?.by)});
  }
  function spot(h,by,name){
   const s=state.horde,at=home(),b=K7.bearing(at,h);s.by=by;s.side=Posts.sideOf(h.x-at.x,h.y-at.y);
   say((by==='commander'?'Vous voyez la migration ':name+' signale par radio une migration ')+b.where+' de D-17, à '+b.text+' : elle marche sur la cité. C’est la vague '+s.wave+', environ '+contacts(carried())+'. Préavis : +'+R.spotted+' s.'
    +(aligned(s.side)?' La vague frappera d’abord '+BY[s.side]+'.':'')+' La part que vous en abattez avant l’assaut n’arrivera pas.','danger');
  }
  // Relevé : au calme, désigne la migration de la vague ; tant qu'elle marche, guette son repérage.
  function sync(){
   mark=null;if(!state.active||!playing())return;
   if(state.horde&&!horde())state.horde=null;
   if(state.warning&&!warning())state.warning=null;
   if(g.phase!=='calm'&&!state.horde)return;
   // Restée à l'assaut sous les yeux du Commandant : elle part dès qu'il la perd de vue.
   if(!coming()){g.worldEvolution.depart?.(state.horde.group);return;}
   const list=groups();if(!list.length)return;
   if(g.phase==='calm'){
    // Meneuse de région : sa migration porte la vague qu'elle mène, et aucune autre.
    const l=g.regionAbominations219?.leader?.()||null,led=l&&l.wave===g.wave&&l.status!=='slain'?l.group:null;
    if(state.horde&&!state.horde.by&&(led?led!==state.horde.group:l&&l.group===state.horde.group))state.horde=null;
    if(!state.horde){
     const h=led&&list.find(o=>o.id===led&&alive(o)>0)||choose(list,home(),seed(),g.wave,l?.group);
     if(h)state.horde={wave:g.wave,group:h.id,lost:Math.floor(h.lost)||0,by:null,side:null,cut:0};
    }
   }
   const s=state.horde,h=s&&list.find(o=>o.id===s.group);if(!h||!alive(h))return;
   const f=safely(()=>g.frontier.position(),null);
   if(!s.by&&g.phase==='calm'){
    if(f?.active&&Math.hypot(h.x-f.x,h.y-f.y)<=M.sight)spot(h,'commander');
    else{const p=posts().find(p=>Math.hypot(h.x-p.x,h.y-p.y)<=M.watch);if(p)spot(h,'outpost',p.name);}
   }
   // Repère gardé pour le dessin : le peintre ne relit pas les hordes à chaque image.
   if(s.by)mark={x:h.x,y:h.y,wave:s.wave,size:carried()};
  }
  // Avant l'assaut : ensuite, la vague est à D-17.
  const coming=()=>g.phase==='calm'||g.phase==='warning';
  // Migrations en marche sur D-17 : celle de la vague et celle de la Meneuse qui rôde.
  const marching=h=>{
   if(!state.active||!h)return false;if(horde()?.group===h.id)return true;
   const l=g.regionAbominations219?.leader?.();return Boolean(l)&&l.status==='roaming'&&l.group===h.id;
  };
  // Demandés par le pas des hordes régionales : allure d'une migration en marche (`null` pour toute autre horde), puis cap.
  function pace(h){if(!marching(h))return null;const at=home();return Math.hypot(h.x-at.x,h.y-at.y)<=M.halt?0:M.speed;}
  function steer(h){
   if(!marching(h))return h?.a;
   const w=g.frontier.world(),at=w.home||{x:HOME,y:HOME},road=roadOf(h,w),to=road&&Roads.upstream(h,[road],Infinity,AHEAD);
   return to?Math.atan2(to.y-h.y,to.x-h.x):heading(h,at,w.nearestRoad(h)?.road);
  }
  // Route de D-17 à la migration, cherchée une fois ; sans route (trop loin, ou aucune), cap direct mêlé à la route proche.
  function roadOf(h,w){
   let kept=roads.get(h.id);
   if(!kept||kept.world!==w){const p={x:h.x,y:h.y};roads.set(h.id,kept={world:w,path:safely(()=>Routing.route(w,w.home,{drive:{a:p,b:p}}).path,null)});if(roads.size>4)roads.delete(roads.keys().next().value);}
   return kept.path;
  }
  // À l'alerte : ce qui est tombé en région manque au plan, et le premier front, celui du premier échelon, devient
  // celui de la migration repérée ; leur nombre ne change pas.
  const prepare=g.prepareWave;
  g.prepareWave=function(...args){
   const result=prepare.apply(this,args),s=state.active?horde():null;
   if(!s||!g.wavePlan)return result;
   const h=groups().find(o=>o.id===s.group);
   // Migration déjà partie avec la vague : la part retirée reste celle du départ.
   if(h)s.cut=missing(s,h,g.wavePlan.total);
   if(s.cut)g.wavePlan=A.shift(g.wavePlan,-s.cut);
   if(s.by&&g.fronts.length&&aligned(s.side))align(s.side);
   return result;
  };
  // À l'assaut, avant que l'effectif de la nuit ne soit fixé : la migration quitte la région, la vague est elle.
  const start=g.startAssault;
  g.startAssault=function(...args){
   const s=state.active?horde():null;
   if(s){
    if(!g.wavePlan)g.prepareWave();
    const h=groups().find(o=>o.id===s.group);mark=null;
    if(h&&alive(h)){
     const cut=missing(s,h,g.wavePlan.total+s.cut);
     if(cut>s.cut){g.wavePlan=A.shift(g.wavePlan,s.cut-cut);s.cut=cut;}
     const gone=g.worldEvolution.depart(s.group);
     if(s.by||!gone)say('La migration est devant D-17'+(gone?' : elle a quitté la région.':'. Ce que vous avez sous les yeux en est l’arrière-garde : elle s’éloignera dès que vous la perdrez de vue.'),'danger');
    }
   }
   return start.apply(this,args);
  };
  const director=g.updateDirector;
  g.updateDirector=function(...args){
   const before=g.phase,result=director.apply(this,args);
   if(!state.active||before!=='calm'||g.phase!=='warning')return result;
   const q=sources(),gain=Math.round(q.seconds*(g.seasons219?.warningFactor?.()??1)*10)/10;
   g.phaseTime+=gain;state.warning={wave:g.wave,gain,span:Math.min(MAX_SPAN,Math.max(0,g.phaseTime))};
   if(gain>0)say('Préavis gagné : +'+number(gain)+' s ('+detail(q)+').','good');
   if(state.horde?.cut)say('Migration entamée en région : '+contacts(state.horde.cut)+' de moins à l’assaut.','good');
   return result;
  };
  const update=g.update;
  if(typeof update==='function')g.update=function(...args){
   const result=update.apply(this,args),now=Number(g.elapsed)||0;
   if((now<clock||now-clock>=CHECK_SECONDS)&&!g.paused&&!g.activeOverlay){clock=now;sync();}
   return result;
  };
  const detail=q=>q.rows.map(r=>r[0]+' '+r[1]+' s').join(', ')+(q.rows.reduce((n,r)=>n+r[1],0)>R.cap?' ; plafond '+R.cap+' s':'');
  function hordeLine(){
   const s=horde();
   if(!s)return'Aucune : la région n’est peuplée qu’après une première sortie, ou aucune migration n’y marche assez loin de D-17.';
   if(!coming())return(groups().some(h=>h.id===s.group&&alive(h))?'Devant D-17 ; ce que vous avez sous les yeux en est l’arrière-garde.':'Elle a quitté la région : c’est la vague qui frappe D-17.')+(s.cut?' Entamée : '+contacts(s.cut)+' de moins.':'');
   if(!s.by)return'Non repérée. Une migration marche quelque part en région : approchez-la à moins de '+M.sight+' m, ou tenez un avant-poste ravitaillé sur son chemin.';
   const b=mark&&K7.bearing(home(),mark);
   return'Repérée'+(s.by==='outpost'?' par un avant-poste':'')+(b?' '+b.where+' de D-17, à '+b.text:' au '+NAMES[s.side])+' : environ '+contacts(carried())+'.'+(aligned(s.side)?' La vague '+s.wave+' frappera d’abord '+BY[s.side]+'.':' Le côté de l’assaut dépend '+(closed(s.side)?'du terrain.':'de la Meneuse.'))+(s.cut?' Entamée : '+contacts(s.cut)+' de moins.':'');
  }
  function overview(){
   if(!state.active)return{summary:'Cette campagne a commencé avant cette règle : le préavis reste celui du moteur. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[{label:'Préavis',value:'Sans objet.'},{label:'Migration',value:'Sans objet.'}]};
   const q=sources(),w=warning(),factor=g.seasons219?.warningFactor?.()??1;
   return{summary:'Le temps entre le signal et l’assaut se gagne : ceux qui veillent voient venir la horde. Chaque vague est une migration qui traverse la région : on peut la repérer et l’entamer avant qu’elle n’arrive.',rows:[
    {label:'Préavis gagné',value:w&&g.phase!=='calm'?'+'+number(w.gain)+' s pour cette vague.':q.seconds?'+'+number(q.seconds*factor)+' s au prochain signal ('+detail(q)+')'+(factor===1?'.':', saison comprise.'):'Rien pour l’instant : personne ne veille.'},
    {label:'Ce qui compte',value:'Mirador ou tour de veille achevés : '+R.guard.seconds+' s chacun, '+R.guard.posts+' au plus. Léa valide dans l’équipe : '+R.lea+' s. Avant-poste ravitaillé, relayé par la radio : '+R.outpost.seconds+' s chacun, '+R.outpost.posts+' au plus. Migration repérée : '+R.spotted+' s. Plafond : '+R.cap+' s.'},
    {label:'Migration de la vague '+g.wave,value:hordeLine()},
    {label:'L’entamer',value:'La part que vous abattez de cette migration avant l’assaut manque à la vague, jusqu’à '+Math.round(M.cull*100)+' % de son effectif : d’autres la rejoignent en chemin.'},
    {label:'Sa marche',value:'Environ '+number(M.speed*3.6)+' km/h vers D-17, que vous soyez en sortie ou non. À l’assaut elle quitte la région, ou dès que vous la perdez de vue.'}]};
  }
  // En sortie : cercle et nom sous la migration repérée ; hors champ, une flèche et la distance au bord du cadre libre.
  function drawRegion(){
   if(!mark||!state.active||g.state!=='playing'||!g.ctx||!g.frontier?.active?.())return;
   const f=g.frontier.position(),s=g.frontier.scale(),c=g.ctx,W=g.width,H=g.height,safe=g.hud135?.safeFrame?.()||{left:0,top:0,right:W,bottom:H};
   const x=W/2+(mark.x-f.x)*s,y=H/2+(mark.y-f.y)*s,d=Math.hypot(mark.x-f.x,mark.y-f.y),label='MIGRATION · VAGUE '+mark.wave+' · '+mark.size+' INFECTÉS';
   c.save();c.setTransform?.(g.dpr||1,0,0,g.dpr||1,0,0);c.font='11px sans-serif';c.textAlign='center';c.lineWidth=1.5;c.strokeStyle='rgba(214,201,160,.85)';
   const text=(value,tx,ty)=>{c.fillStyle='rgba(8,10,9,.8)';c.fillText?.(value,tx+1,ty+1);c.fillStyle='rgba(214,201,160,.95)';c.fillText?.(value,tx,ty);};
   if(x>=safe.left&&y>=safe.top&&x<=safe.right&&y<=safe.bottom){c.setLineDash?.([6,6]);c.beginPath();c.arc(x,y,24,0,Math.PI*2);c.stroke();c.setLineDash?.([]);text(label,x,y+40);}
   else{
    const pad=46,ex=Math.max(safe.left+pad,Math.min(safe.right-pad,x)),ey=Math.max(safe.top+pad,Math.min(safe.bottom-pad,y)),a=Math.atan2(y-ey,x-ex),point=(t,r)=>[ex+Math.cos(t)*r,ey+Math.sin(t)*r];
    text(label+' · '+(d>=1000?number(d/1000)+' km':Math.round(d/10)*10+' m'),Math.max(safe.left+100,Math.min(safe.right-100,ex)),ey+(ey>H/2?-18:26));
    c.beginPath();c.moveTo(...point(a,10));c.lineTo(...point(a+2.5,8));c.lineTo(...point(a-2.5,8));c.closePath();c.fill();
   }
   c.restore();
  }
  if(root.document&&typeof g.render==='function'){const render=g.render;g.render=function(...args){const result=render.apply(g,args);try{drawRegion();}catch(error){/* un repère ne bloque jamais le jeu */}return result;};}
  const api=Object.freeze({active:()=>state.active,sync,steer,pace,carried,sources,horde:()=>horde()&&Object.freeze({...horde()}),mark:()=>mark&&Object.freeze({...mark}),
   warningSpan:()=>warning()?.span||0,gain:()=>warning()?.gain||0,overview,actions:()=>[],snapshot:()=>validate(state)});g.tide219=api;
  g.expansions.register({id:'tide219',title:'Marée et préavis',overview,actions:api.actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,gainOf,choose,cutOf,heading,install});root.DeadwallTide219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
