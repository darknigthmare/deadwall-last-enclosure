// Signes avant-coureurs d'une brèche (docs/GAME_BIBLE.md §8.6) : fissures sur les pans menacés, poids de l'amas,
// abomination en approche.
// La carte propose aussi les trois décisions du district menacé : ce sont les actions de src/breach217.js, qui posent la
// consigne du district (src/city-radio217.js), avec les effets chiffrés de src/sectors219.js.
// Présentation seulement : ce module lit les pans relevés par src/breach217.js, la charge de corps des ouvrages et les
// abominations déjà présentes. Il ne modifie aucun stock, aucun ouvrage, aucune règle, aucun tirage, aucune sauvegarde.
// Sans pan menacé (ou sur une campagne d'avant la règle des pans), il ne dessine et n'annonce rien.
(function(root,factory){
 const api=factory(root);
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.DeadwallBreachSigns219=api;
 if(root.document){
  const mount=()=>root.setTimeout(()=>{if(root.DEADWALL)api.install(root.DEADWALL,root.document);},0);
  if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
 }
})(globalThis,function(root){
 'use strict';
 const REFRESH_SECONDS=.5,QUIET_SECONDS=1;
 const core=()=>root.DeadwallCore||(typeof require==='function'?require('./core.js'):null);
 const SIDES=Object.freeze({north:'nord',east:'est',south:'sud',west:'ouest'});
 // Hachage entier d'un identifiant d'ouvrage : la fissure d'un ouvrage est toujours la même, sans tirage.
 function hash(id,salt){let h=(Math.imul(id|0,0x9e3779b1)^Math.imul((salt|0)+1,0x85ebca6b))>>>0;h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;return h>>>0;}
 // Tracé des fissures d'un ouvrage : `count` lignes brisées qui traversent son emprise, dans son petit sens.
 function cracks(b,count){
  const out=[],w=b.right-b.left,h=b.bottom-b.top;if(!(w>0&&h>0))return out;
  const tall=h>=w;
  for(let i=0;i<count;i++){
   const k=hash(b.id,i),steps=4,points=[],at=(i+.5)/count+((k&255)/255-.5)*.5/count;
   for(let s=0;s<=steps;s++){
    const t=s/steps,jitter=(((k>>>(8+s*4))&15)/15-.5)*.22;
    const along=Math.max(.04,Math.min(.96,at+jitter));
    points.push(tall?{x:b.left+w*t,y:b.top+h*along}:{x:b.left+w*along,y:b.top+h*t});
   }
   out.push(points);
  }
  return out;
 }
 const building=(g,id)=>g.world?.buildings?.get?.(id)||null;
 const live=b=>Boolean(b&&!b.dead&&b.health>0);
 const gap=(p,b)=>Math.hypot(p.x-Math.max(b.left,Math.min(b.right,p.x)),p.y-Math.max(b.top,Math.min(b.bottom,p.y)));
 // Abominations déjà présentes, lues chez leurs propriétaires : géants, Comble-fossé ou Traîne-épave, Meneuse.
 function abominations(g){
  const C=core(),out=[];
  try{for(const e of g.vertical175?.presentation?.()?.giants||[])if(e&&e.health>0)out.push({name:C.VerticalCitadel175.siege.kinds[e.kind]?.name||'Géant',x:e.x,y:e.y,target:e.target??null});}catch(error){/* siège vertical absent */}
  try{const m=g.abominationsSiege217?.mark?.();if(m&&m.x!==null)out.push({name:m.name,x:m.x,y:m.y,target:null});}catch(error){/* abominations du siège absentes */}
  try{const l=g.abominations217?.leader?.();if(l&&g.abominations217.escort?.()?.woken)out.push({name:'Meneuse',x:l.x,y:l.y,target:null});}catch(error){/* vagues menées absentes */}
  return out;
 }
 // Relevé des signes, pan par pan. Lecture seule de l'état du jeu.
 function signs(g){
  const C=core(),R=C.BreachSigns219Rules,out=[];
  let pans=[];try{pans=g.breach217?.threatened?.()||[];}catch(error){pans=[];}
  if(!pans.length)return out;
  const threats=abominations(g),ratio=Math.round(C.BATTLEFIELD_RULES.fragileWallRatio*100);
  for(const pan of pans){
   const works=pan.ids.map(id=>building(g,id)).filter(live);if(!works.length)continue;
   const load=works.reduce((n,b)=>n+Math.max(0,Number(b.corpseLoad)||0),0),weak=works.reduce((a,b)=>b.health/b.maxHealth<a.health/a.maxHealth?b:a,works[0]);
   const near=threats.filter(t=>pan.ids.includes(t.target)||works.some(b=>gap(t,b)<=R.approach)).map(t=>t.name);
   out.push({key:pan.key,side:pan.side,name:pan.name||SIDES[pan.side],length:works.length,gates:pan.gates,ids:pan.ids,
    integrity:Math.round(weak.health/weak.maxHealth*100),threshold:ratio,load:Math.round(load),heavy:load/works.length>=R.heapLoad,approach:[...new Set(near)]});
  }
  return out;
 }
 function sentence(sign){
  const parts=['mur '+sign.name+', '+sign.length+' ouvrage'+(sign.length>1?'s':'')+(sign.gates?', porte comprise':'')+' : fissuré, le plus faible à '+sign.integrity+' %'];
  if(sign.heavy)parts.push('l’amas pèse au pied ('+sign.load+' de charge de corps)');
  if(sign.approach.length)parts.push(sign.approach.join(', ')+' en approche');
  return parts.join(' ; ')+'.';
 }
 function install(g,doc=root.document){
  if(!g||g.breachSigns219)return false;
  const C=core(),R=C.BreachSigns219Rules;
  let clock=-Infinity,list=[],ids=new Set(),node=null,title=null,text=null,choices=null,shown=null,choiceKey='',quietUntil=null;
  const heavyTold=new Set(),approachTold=new Set();
  const reset=()=>{clock=-Infinity;list=[];ids=new Set();shown=null;quietUntil=null;heavyTold.clear();approachTold.clear();};
  const playing=()=>g.state==='playing'&&!g.gameOver&&Boolean(g.world);
  function refresh(){
   list=playing()?signs(g):[];ids=new Set();for(const s of list)for(const id of s.ids)ids.add(id);
   // Annonces : une fois par pan et par signe. La première seconde d'une campagne ouverte ou reprise est silencieuse,
   // le temps que la règle des pans ait fait son propre relevé : un signe déjà là au chargement n'est pas réannoncé.
   const now=Number(g.elapsed)||0;if(quietUntil===null||now<quietUntil-QUIET_SECONDS)quietUntil=now+QUIET_SECONDS;const primed=now>quietUntil;
   const heavy=new Set(),approach=new Set();
   for(const s of list){
    if(s.heavy){heavy.add(s.key);if(primed&&!heavyTold.has(s.key))g.notify?.('Signe de brèche : l’amas pèse sur le mur '+s.name+' déjà fissuré ('+s.load+' de charge de corps). Déblayez ou brûlez avant qu’il ne cède.','danger');}
    for(const name of s.approach){const k=s.key+':'+name;approach.add(k);if(primed&&!approachTold.has(k))g.notify?.('Signe de brèche : '+name+' en approche du mur '+s.name+' déjà fissuré. Réparez un ouvrage du pan ou préparez le repli.','danger');}
   }
   heavyTold.clear();for(const k of heavy)heavyTold.add(k);approachTold.clear();for(const k of approach)approachTold.add(k);
  }
  // Décisions : un bouton par action offerte par la règle des pans. Un DOM factice sans écouteur n'en reçoit pas.
  const IDS=[['hold','Tenir'],['evacuate','Évacuer'],['sacrifice','Sacrifier']],buttons=new Map();
  function decide(){
   const rule=list.length?g.breach217:null,offers=new Map((rule?.actions?.()||[]).map(a=>[a.id,a])),targets=offers.size?rule.districts():[];
   const rows=targets.flatMap(d=>IDS.filter(([id])=>offers.has('decide-'+d.rank+'-'+id)).map(([id,label])=>({d,id,label,key:'decide-'+d.rank+'-'+id})));
   const key=rows.map(r=>r.key+r.d.side).join();choices.hidden=!rows.length;
   if(key!==choiceKey){
    choiceKey=key;buttons.clear();choices.replaceChildren();let rank=0;
    for(const r of rows){
     if(r.d.rank!==rank){rank=r.d.rank;const head=doc.createElement('strong');head.textContent=r.d.name+', mur '+SIDES[r.d.side]+' : votre décision';choices.appendChild(head);}
     const button=doc.createElement('button'),label=doc.createElement('span'),effect=doc.createElement('small');button.type='button';button.id='breachSigns219-'+r.key;label.textContent=r.label.toUpperCase();
     button.appendChild(label);button.appendChild(effect);button.addEventListener('click',()=>{const a=g.breach217.actions().find(o=>o.id===r.key);if(a&&!a.disabled){a.run();render();}});
     choices.appendChild(button);buttons.set(r.key,{button,effect});
    }
    const note=doc.createElement('p');note.className='siege-readout-note';choices.appendChild(note);buttons.set('note',{effect:note});
   }
   const write=(n,value)=>{if(n.textContent!==value)n.textContent=value;};
   for(const r of rows){
    const {button,effect}=buttons.get(r.key),offer=offers.get(r.key),held=g.cityRadio217.districtOrder(r.d.rank)===r.id;
    write(effect,g.sectors219?.stakes?.(r.d.rank,r.id)||offer.description);button.disabled=offer.disabled;button.title=offer.reason;button.setAttribute('aria-pressed',String(held));
   }
   if(rows.length)write(buttons.get('note').effect,g.phase==='warning'||g.phase==='assault'?'La décision devient la consigne du district et s’applique aussitôt, sauf si un repli est déjà en cours.':'La décision devient la consigne du district. Elle s’appliquera dès l’alerte si le mur menace encore.');
  }
  function render(){
   refresh();
   if(!doc?.createElement||!doc.getElementById)return false;
   const value=list.map(sentence).join(' ');
   if(!node){
    const host=doc.getElementById('rightPanel');if(!host)return false;
    node=doc.createElement('section');node.id='breachSigns219Readout';node.className='siege-readout';node.setAttribute?.('aria-label','Signes de brèche');
    const card=doc.createElement('article');card.className='siege-readout-card';
    const small=doc.createElement('small');small.textContent='SIGNES DE BRÈCHE';title=doc.createElement('h3');title.id='breachSigns219Title';text=doc.createElement('p');text.id='breachSigns219Line';text.className='siege-readout-note';
    choices=doc.createElement('div');choices.id='breachSigns219Choices';choices.className='breach-decision';choices.setAttribute?.('role','group');choices.setAttribute?.('aria-label','Décision pour le district menacé');
    if(card.append)card.append(small,title,text,choices);else[small,title,text,choices].forEach(n=>card.appendChild(n));node.appendChild(card);
    const box=doc.getElementById('siegeReadout');
    if(box&&box.parentNode===host&&typeof host.insertBefore==='function')host.insertBefore(node,box.nextSibling||null);else host.appendChild(node);
   }
   node.hidden=!value;
   if(value!==shown){shown=value;title.textContent=list.length>1?list.length+' pans menacent de céder':list.length?'Le mur '+list[0].name+' menace de céder':'Aucun pan menacé';text.textContent=value;}
   decide();
   return true;
  }
  // Fissures : dans la file de profondeur, juste après l'ouvrage concerné.
  const draw=g.drawBuilding;
  if(typeof draw==='function')g.drawBuilding=function(...args){
   const result=draw.apply(this,args);
   try{
    const ctx=args[0],b=args[1];
    if(ctx&&b&&ids.has(b.id)&&live(b)&&typeof ctx.moveTo==='function'){
     ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
     for(const points of cracks(b,R.cracks)){
      for(const [color,width]of [['rgba(214,201,160,.35)',3],['rgba(14,11,9,.92)',1.4]]){
       ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();
      }
     }
     ctx.restore();
    }
   }catch(error){/* affichage facultatif */}
   return result;
  };
  // Carte réduite : un trait clair le long de chaque pan menacé.
  const minimap=g.renderMinimap;
  if(typeof minimap==='function')g.renderMinimap=function(...args){
   const result=minimap.apply(this,args);
   try{
    const ctx=this.mctx;
    if(ctx&&this.minimap&&list.length&&typeof ctx.moveTo==='function'){
     const size=(this.local||C.LOCAL_MAP217).size,sx=this.minimap.width/size,sy=this.minimap.height/size;
     ctx.save();ctx.strokeStyle='#e0c98c';ctx.lineWidth=2;
     for(const s of list){const works=s.ids.map(id=>building(g,id)).filter(live);if(works.length<2)continue;const a=works[0],b=works[works.length-1];ctx.beginPath();ctx.moveTo(a.x*sx,a.y*sy);ctx.lineTo(b.x*sx,b.y*sy);ctx.stroke();}
     ctx.restore();
    }
   }catch(error){/* affichage facultatif */}
   return result;
  };
  const updateUI=g.updateUI;
  if(typeof updateUI==='function')g.updateUI=function(...args){const result=updateUI.apply(this,args);const now=Number(g.elapsed)||0;if(now<clock||now-clock>=REFRESH_SECONDS||g.state!=='playing'){clock=now;try{render();}catch(error){/* DOM partiel */}}return result;};
  for(const name of ['startNew','restoreSave']){const old=g[name];if(typeof old!=='function')continue;g[name]=function(...args){const result=old.apply(this,args);reset();try{render();}catch(error){/* DOM partiel */}return result;};}
  g.breachSigns219=Object.freeze({render,signs:()=>signs(g),line:()=>signs(g).map(sentence).join(' '),cracked:id=>ids.has(id)});
  try{render();}catch(error){/* DOM partiel */}
  return true;
 }
 return Object.freeze({install,signs,sentence,cracks,hash});
});
