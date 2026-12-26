/* Habitants visibles et figures nommées (docs/GAME_BIBLE.md §7.4), nouvelles campagnes seulement.
   - Figures nommées : douze unités RÉELLES de la cité (ouvriers, fusiliers, secouristes, ingénieurs) portent un prénom
     et un métier. Quand l'une meurt ou s'en va, son nom entre au registre des pertes et une autre unité sort du rang.
     Le prénom et le métier sont une fonction pure de la graine et de l'identifiant d'unité (hachage, aucun tirage).
   - Habitants visibles : des silhouettes de rue, en nombre proportionnel à la population réelle, vont du logis au
     travail et à la place du dépôt, rentrent à l'alerte, et fuient vers le dépôt quand leur côté de la cité est perdu.
     C'est un dessin : ni besoin, ni jauge, ni collision, ni stock, ni dégât, ni tirage, ni horloge propre (le pas de
     marche lit `g.elapsed`). Les silhouettes ne sont pas sauvegardées ; seuls les noms et le registre le sont. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.Citizens218Rules,D=R.drawn,DATA=R.data;
 const KEYS=['version','active','figures','losses','lost'],FIGURE=['id','name','trade','since'],LOSS=['name','trade','wave','fate'];
 const FATES=['perte','depart'],FATE_TEXT={perte:'perte',depart:'départ'},MAX_WAVE=1e6,MAX_LOST=1e6,TEXT=40;
 function initial(){return{version:1,active:false,figures:[],losses:[],lost:0};}
 function fresh(){return{...initial(),active:true};}
 const shaped=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 const label=v=>typeof v==='string'&&v.length>0&&v.length<=TEXT&&v.trim()===v;
 const whole=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Habitants 218 invalides.');};
  if(!shaped(raw,KEYS)||raw.version!==1||typeof raw.active!=='boolean'||!Array.isArray(raw.figures)||!Array.isArray(raw.losses))bad();
  if(raw.figures.length>R.figures||raw.losses.length>R.registerMax||!whole(raw.lost,raw.losses.length,MAX_LOST))bad();
  const ids=new Set(),names=new Set(),figures=[],losses=[];
  for(const f of raw.figures){
   if(!shaped(f,FIGURE)||!whole(f.id,1,Number.MAX_SAFE_INTEGER)||!label(f.name)||!label(f.trade)||!whole(f.since,0,MAX_WAVE)||ids.has(f.id)||names.has(f.name))bad();
   ids.add(f.id);names.add(f.name);figures.push({id:f.id,name:f.name,trade:f.trade,since:f.since});
  }
  for(const l of raw.losses){
   // Un nom perdu reste au registre : il n'est jamais porté par une figure vivante.
   if(!shaped(l,LOSS)||!label(l.name)||!label(l.trade)||!whole(l.wave,0,MAX_WAVE)||!FATES.includes(l.fate)||names.has(l.name))bad();
   losses.push({name:l.name,trade:l.trade,wave:l.wave,fate:l.fate});
  }
  if(!raw.active&&(figures.length||losses.length||raw.lost))bad();
  return{version:1,active:raw.active,figures,losses,lost:raw.lost};
 }
 // Hachage entier déterministe : graine, identifiant, sel. Flux séparé de toute génération.
 function hash(seed,id,salt){
  let h=Math.imul((Number(seed)>>>0)^0x218c17,0x9e3779b1)^0x5bd1e995;
  h=Math.imul(h^((Number(id)|0)+1),0x85ebca6b);h^=h>>>13;
  h=Math.imul(h^((salt|0)*31+7),0xc2b2ae35);h^=h>>>16;
  h=Math.imul(h,0x27d4eb2f);h^=h>>>15;
  return (h>>>0)/4294967296;
 }
 // Prénom libre : la liste d'abord, puis le même prénom suivi d'une initiale quand toute la liste a servi.
 function nameFor(seed,id,taken){
  const names=DATA.names,n=names.length,start=Math.floor(hash(seed,id,1)*n),used=taken instanceof Set?taken:new Set(taken||[]);
  for(let k=0;k<n;k++){const name=names[(start+k)%n];if(!used.has(name))return name;}
  const first=Math.floor(hash(seed,id,2)*26);
  for(let r=0;r<26;r++)for(let k=0;k<n;k++){const name=names[(start+k)%n]+' '+String.fromCharCode(65+(first+r)%26)+'.';if(!used.has(name))return name;}
  return names[start]+' '+id;
 }
 function tradeFor(seed,id,kind){
  const list=Object.hasOwn(DATA.trades,kind)?DATA.trades[kind]:null;
  return list?list[Math.floor(hash(seed,id,3)*list.length)]:null;
 }
 // Silhouettes dessinées : proportionnelles à la population réelle, sous un plafond qui dépend de la qualité.
 function drawnCount(population,low){
  if(!(population>0)||!Number.isFinite(population))return 0;
  return Math.max(0,Math.min(low?D.maxLow:D.max,Math.round(population*D.perInhabitant)));
 }
 const sideOf=(core,b)=>{const dx=b.x-core.x,dy=b.y-core.y;return Math.abs(dx)>Math.abs(dy)?(dx>0?'east':'west'):(dy>0?'south':'north');};
 const placeInner=core=>(Number.isFinite(core.right-core.left)?Math.max(core.right-core.left,core.bottom-core.top)*.71:64)+14;
 const door=b=>({x:b.x,y:(Number.isFinite(b.bottom)?b.bottom:b.y)+9});
 /* Plan d'une silhouette : pure fonction de la graine, de son rang, de l'heure de jeu et du bâti lu.
    `site` : {core, homes:[{b,weight}], works:[b], lost:Set<côté>}. Retourne la cible, l'allure et ce qui se passe à l'arrivée. */
 function intent(seed,i,now,siege,site){
  const total=site.homes.reduce((n,h)=>n+h.weight,0);let pick=hash(seed,i,4)*total,home=site.homes[site.homes.length-1].b;
  for(const h of site.homes){if(pick<h.weight){home=h.b;break;}pick-=h.weight;}
  // Place du dépôt : un anneau autour de son emprise, jamais dessus.
  const core=site.core,square=salt=>{const a=hash(seed,i,salt)*Math.PI*2,r=placeInner(core)+hash(seed,i,salt+1)*D.square;return{x:core.x+Math.cos(a)*r,y:core.y+Math.sin(a)*r*.8};};
  const at=door(home),tint=Math.floor(hash(seed,i,5)*TINTS.length),skin=Math.floor(hash(seed,i,6)*SKINS.length),xFirst=hash(seed,i,7)<.5;
  if(siege){
   // Côté perdu : on ne rentre pas chez soi, on court vers le dépôt et on y reste à découvert.
   if(home!==core&&site.lost.has(sideOf(core,home)))return{home,target:square(20),speed:D.flee,hide:false,fleeing:true,tint,skin,xFirst};
   return{home,target:at,speed:D.flee,hide:true,fleeing:false,tint,skin,xFirst};
  }
  const period=D.cycle[0]+hash(seed,i,8)*(D.cycle[1]-D.cycle[0]),turn=(Math.max(0,now)+hash(seed,i,9)*period*3)/period,leg=Math.floor(turn)%3,round=Math.floor(turn/3);
  if(leg===2)return{home,target:at,speed:D.walk,hide:true,fleeing:false,tint,skin,xFirst};
  if(leg===0&&site.works.length){
   const w=site.works[Math.floor(hash(seed,i*131+round,10)*site.works.length)],p=door(w);
   return{home,target:{x:p.x+(hash(seed,i,11)-.5)*22,y:p.y+hash(seed,i,12)*8},speed:D.walk,hide:false,fleeing:false,tint,skin,xFirst};
  }
  return{home,target:square(30+(round%5)*2),speed:D.walk,hide:false,fleeing:false,tint,skin,xFirst};
 }
 // Un pas vers la cible, en équerre (un axe puis l'autre) : la marche suit les rues plutôt que la diagonale.
 function stride(w,target,distance,xFirst){
  let left=distance,moved=false;
  for(const axis of xFirst?['x','y']:['y','x']){
   const gap=target[axis]-w[axis];if(!gap||!(left>0))continue;
   const step=Math.min(Math.abs(gap),left);w[axis]+=Math.sign(gap)*step;left-=step;moved=true;
  }
  return moved;
 }
 // Teintes éteintes de la palette : toiles brunes, bleus de travail, ocres passés. Aucune couleur d'uniforme.
 const TINTS=Object.freeze(['#6f6558','#59636b','#7a6a4c','#5f6a58','#74595a','#807868']);
 const SKINS=Object.freeze(['#d8b79a','#b98e6c','#8f6a4f','#e2c6ac']);
 const OUTLINE='rgba(12,10,9,.78)';
 // Habitant : la figure d'ouvrier du jeu, plus petite qu'une unité et passée aux toiles éteintes de la palette. Sans page ou avant le
 // chargement des planches, rend faux : la silhouette en code ci-dessous sert alors.
 const SCRATCH=192;let scratch=null;
 function paintFigure(ctx,g,w,i,still){
  const doc=root.document;if(!g?.art?.drawActor||typeof ctx.drawImage!=='function'||!doc?.createElement)return false;
  if(!scratch){scratch=doc.createElement('canvas');scratch.width=scratch.height=SCRATCH;}
  const c=scratch.getContext?.('2d');if(!c||typeof c.setTransform!=='function')return false;
  c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.clearRect(0,0,SCRATCH,SCRATCH);c.setTransform(3,0,0,3,SCRATCH/2,SCRATCH/2);
  if(!g.art.drawActor(c,{id:218500+i,visualIdentity:'habitant:'+i,x:0,y:0,facing:w.facing||0,health:1,maxHealth:1,visualMoving:w.moving},'worker',Number(g.elapsed)||0,still,false))return false;
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-atop';c.globalAlpha=.42;c.fillStyle=TINTS[w.tint]||TINTS[0];c.fillRect(0,0,SCRATCH,SCRATCH);c.globalAlpha=1;c.globalCompositeOperation='source-over';
  ctx.drawImage(scratch,w.x-27,w.y-31,54,54);return true;
 }
 // Silhouette civile de repli, sans arme : ombre, manteau, tête.
 function paintWalker(ctx,w,lift){
  const x=w.x,y=w.y-(lift||0);
  ctx.save();
  ctx.fillStyle='rgba(8,10,9,.32)';ctx.beginPath();ctx.ellipse(w.x,w.y+1,8.5,3.6,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=OUTLINE;ctx.beginPath();ctx.ellipse(x,y-10.5,6.8,11.2,0,0,Math.PI*2);ctx.arc(x,y-23.5,5.4,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=TINTS[w.tint]||TINTS[0];ctx.beginPath();ctx.ellipse(x,y-10.5,5.4,9.8,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=SKINS[w.skin]||SKINS[0];ctx.beginPath();ctx.arc(x,y-23.5,4,0,Math.PI*2);ctx.fill();
  ctx.restore();
 }
 function install(g){
  if(g.citizens218)return g.citizens218;if(!g.expansions)throw Error('Installer les opérations avant les habitants.');
  let state=initial(),announce=0;
  const active=()=>state.active,seed=()=>Number(g.world?.seed)||0,live=u=>Boolean(u&&!u.dead&&u.health>0);
  const wave=()=>whole(g.wave,0,MAX_WAVE)?g.wave:0;
  const taken=()=>new Set([...state.figures.map(f=>f.name),...state.losses.map(l=>l.name)]);
  function enter(name,trade,fate){
   state.losses.push({name,trade,wave:wave(),fate});
   while(state.losses.length>R.registerMax)state.losses.shift();
   state.lost=Math.min(MAX_LOST,state.lost+1);
  }
  function lose(figure,fate){
   const at=state.figures.indexOf(figure);if(at<0)return;
   state.figures.splice(at,1);enter(figure.name,figure.trade,fate);announce=Math.min(R.figures,announce+1);
   g.notify?.(fate==='perte'?'Registre des pertes : '+figure.name+', '+figure.trade+'.':figure.name+', '+figure.trade+', a quitté la cité. Son nom reste au registre.','danger');
  }
  // Une perte qui n'est pas une figure (un compagnon, plus tard) entre au même registre, sans autre effet.
  function record(entry){
   if(!active()||!entry||!label(entry.name)||!label(entry.trade)||taken().has(entry.name))return false;
   enter(entry.name,entry.trade,FATES.includes(entry.fate)?entry.fate:'perte');return true;
  }
  // Suivi : une figure dont l'unité a disparu sans passer par le chemin de mort est partie ; les places libres
  // reviennent aux unités vivantes les plus anciennes. Aucune unité n'est créée, déplacée ni modifiée.
  function tick(){
   if(!active()||g.state!=='playing'||g.gameOver||!Array.isArray(g.units))return;
   const byId=new Map(g.units.map(u=>[u.id,u]));
   for(const figure of [...state.figures]){const u=byId.get(figure.id);if(!u||u.dead)lose(figure,'depart');}
   if(state.figures.length>=R.figures)return;
   const known=new Set(state.figures.map(f=>f.id));
   const ready=g.units.filter(u=>live(u)&&whole(u.id,1,Number.MAX_SAFE_INTEGER)&&!known.has(u.id)&&Object.hasOwn(DATA.trades,u.kind)).sort((a,b)=>a.id-b.id);
   for(const u of ready){
    if(state.figures.length>=R.figures)break;
    const figure={id:u.id,name:nameFor(seed(),u.id,taken()),trade:tradeFor(seed(),u.id,u.kind),since:wave()};
    state.figures.push(figure);
    if(announce>0){announce--;g.notify?.(figure.name+', '+figure.trade+', sort du rang : la cité connaît désormais son nom.');}
   }
  }
  // Chemin de mort ordinaire : toute mort d'unité passe par `g.damageUnit` (combat, soif, maladie).
  const damage=g.damageUnit;
  if(typeof damage==='function')g.damageUnit=function(unit,...rest){
   const was=live(unit),result=damage.call(this,unit,...rest);
   if(state.active&&was&&unit.dead){const figure=state.figures.find(f=>f.id===unit.id);if(figure)lose(figure,'perte');}
   return result;
  };
  const economy=g.economyTick;
  if(typeof economy==='function')g.economyTick=function(...args){const result=economy.apply(this,args);tick();return result;};

  /* ---- Présentation : silhouettes de rue ---- */
  const low=()=>g.settings?.quality==='low',home=view=>!g.frontier?.active?.()||view?.homeProjection===true;
  let walkers=[],clock=null,site=null,siteAt=-Infinity,siteWorld=null;
  const forget=()=>{walkers=[];clock=null;site=null;siteAt=-Infinity;siteWorld=null;};
  function read(now){
   if(site&&siteWorld===g.world&&now>=siteAt&&now-siteAt<1)return site;
   siteWorld=g.world;siteAt=now;site=null;
   let core=null;try{core=typeof g.core==='function'?g.core():null;}catch(error){core=null;}
   const all=g.world?.buildings;if(!core||!all||typeof all.values!=='function')return null;
   const homes=[],works=[];
   for(const b of all.values()){
    if(!b||b.dead||!b.completed||!b.def||b.def.wall)continue;
    if(b.def.housing>0)homes.push({b,weight:b.def.housing});
    // Lieux de travail : ateliers et services de la cité, jamais un ouvrage de défense.
    if(b!==core&&b.def.category!=='defense'&&(!(b.def.housing>0)||b.def.production))works.push(b);
   }
   if(!homes.length)homes.push({b:core,weight:1});
   const lost=new Set(),siege=g.phase==='warning'||g.phase==='assault';
   if(siege)try{for(const s of g.fallbackOrder?.sectors?.()||[])if(s.state==='lost')lost.add(s.id);}catch(error){/* lecture facultative */}
   return site={core,homes,works,lost};
  }
  // Avance les silhouettes jusqu'à l'heure de jeu `now`. Sans effet tant que l'heure ne bouge pas (pause comprise).
  function advance(now){
   const s=read(now);if(!s){walkers=[];clock=now;return walkers;}
   const count=drawnCount(g.population,low()),siege=g.phase==='warning'||g.phase==='assault';
   const gap=clock===null?-1:now-clock,snap=gap<0||gap>5,dt=snap?0:Math.min(gap,.5);
   if(walkers.length>count)walkers.length=count;
   for(let i=0;i<count;i++){
    const plan=intent(seed(),i,now,siege,s);let w=walkers[i];
    // Une silhouette nouvelle, ou retrouvée après une reprise, sort de son logis.
    if(!w||snap){const p=door(plan.home);w=walkers[i]={x:p.x,y:p.y,hidden:true,moving:false,fleeing:false,tint:plan.tint,skin:plan.skin};}
    const fx=w.x,fy=w.y;w.moving=dt>0&&stride(w,plan.target,plan.speed*dt,plan.xFirst);
    if(w.moving)w.facing=Math.atan2(w.y-fy,w.x-fx);
    const arrived=w.x===plan.target.x&&w.y===plan.target.y;
    w.hidden=plan.hide&&arrived;w.fleeing=plan.fleeing;w.tint=plan.tint;w.skin=plan.skin;
   }
   clock=now;return walkers;
  }
  const depth=g.depthEntries;
  if(typeof depth==='function')g.depthEntries=function(view,...rest){
   const entries=depth.call(this,view,...rest);
   if(!state.active||!Array.isArray(entries)||!home(view)||g.state==='menu')return entries;
   try{
    const now=Number(g.elapsed)||0,list=advance(now),still=Boolean(g.settings?.reducedMotion);let added=0;
    for(let i=0;i<list.length;i++){
     const w=list[i];if(w.hidden||view&&typeof g.visible==='function'&&!g.visible(w.x,w.y,32,view))continue;
     const lift=w.moving&&!still?Math.abs(Math.sin(now*(w.fleeing?13:8)+i))*1.6:0;
     entries.push({kind:2,id:-218500-i,depth:w.y,order:entries.length,draw:ctx=>{try{if(!paintFigure(ctx,g,w,i,still))paintWalker(ctx,w,lift);}catch(error){/* dessin facultatif */}}});added++;
    }
    if(added)entries.sort((a,b)=>a.depth-b.depth||a.kind-b.kind||a.id-b.id||(a.order||0)-(b.order||0));
   }catch(error){/* un dessin facultatif ne bloque jamais le jeu */}
   return entries;
  };
  // Le prénom d'une figure se lit au-dessus de son unité, de près seulement.
  const unit=g.drawUnit;
  if(typeof unit==='function')g.drawUnit=function(ctx,u,...rest){
   const result=unit.call(this,ctx,u,...rest);
   if(state.active&&u&&ctx&&!low()&&(Number(g.camera?.zoom)||1)>=D.labelZoom){
    const figure=state.figures.find(f=>f.id===u.id);
    if(figure)try{ctx.save();ctx.font='600 9px sans-serif';ctx.textAlign='center';ctx.lineWidth=2.5;ctx.strokeStyle='rgba(10,12,11,.8)';ctx.strokeText?.(figure.name,u.x,u.y-44);ctx.fillStyle='#d9d2c0';ctx.fillText?.(figure.name,u.x,u.y-44);ctx.restore();}catch(error){/* dessin facultatif */}
   }
   return result;
  };

  const many=(n,one,several)=>n+' '+(n>1?several:one);
  function figures(){const byId=new Map((g.units||[]).map(u=>[u.id,u]));return state.figures.map(f=>({...f,kind:byId.get(f.id)?.kind||null}));}
  function overview(){
   if(!active())return{summary:'Campagne créée avant les habitants nommés : la rue reste vide et le registre des pertes n’est pas tenu.',rows:[{label:'Habitants',value:'Non suivis'}]};
   const shown=drawnCount(g.population,low()),siege=g.phase==='warning'||g.phase==='assault';
   const rows=[{label:'Dans la rue',value:many(shown,'silhouette','silhouettes')+' pour '+many(g.population||0,'habitant','habitants')+' ('+(low()?D.maxLow:D.max)+' au plus)'+(siege?' ; à l’alerte, chacun rentre.':' ; elles rentrent à l’alerte.')},
    {label:'Figures nommées',value:state.figures.length+' / '+R.figures}];
   for(const f of figures())rows.push({label:f.name,value:f.trade+(f.kind?' · '+(C.SURVIVORS[f.kind]?.name||'habitant').toLowerCase():'')+' · depuis la vague '+f.since});
   rows.push({label:'Registre des pertes',value:state.lost?many(state.lost,'nom','noms'):'Aucun nom'});
   for(const l of state.losses.slice(-8).reverse())rows.push({label:l.name,value:l.trade+' · '+FATE_TEXT[l.fate]+', vague '+l.wave});
   return{summary:state.figures.length?'La cité connaît '+many(state.figures.length,'habitant','habitants')+' par '+(state.figures.length>1?'leur':'son')+' nom. Quand l’un tombe, un autre sort du rang ; le nom perdu reste au registre.':'Personne encore à nommer : les premiers habitants arrivent avec les premières recrues.',rows};
  }
  const api=Object.freeze({active,tick,record,overview,figures,isFigure:id=>state.figures.some(f=>f.id===id),losses:()=>state.losses.map(l=>({...l})),lost:()=>state.lost,
   drawn:()=>active()?drawnCount(g.population,low()):0,walkers:()=>walkers.map(w=>({...w})),advance:now=>active()?advance(now).map(w=>({...w})):[],snapshot:()=>validate(state)});
  g.citizens218=api;
  g.expansions.register({id:'citizens218',title:'Habitants',overview,actions:()=>[],validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);announce=0;forget();},reset:()=>{state=fresh();announce=0;forget();}});
  return api;
 }
 const api=Object.freeze({RULES:R,FATES:Object.freeze([...FATES]),initial,fresh,validate,hash,nameFor,tradeFor,drawnCount,intent,stride,paintWalker,paintFigure,install});
 root.DeadwallCitizens218=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
