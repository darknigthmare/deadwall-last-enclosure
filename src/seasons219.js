/* Saisons longues (docs/GAME_BIBLE.md §7.10 et §7.6), nouvelles campagnes ; les autres sur décision (src/campaign-renewal219.js).
   Printemps, été, automne, hiver, comptés en assauts : la saison est une fonction pure du numéro de vague. Ce module
   ne tient ni horloge, ni tirage, ni stock : il rend des facteurs bornés (C.Seasons219Rules), lus par les propriétaires
   existants (économie, citernes, incendies, corps, douves, véhicules, plan de vague). Sans lui, ou dans une ancienne
   campagne, tous les facteurs valent 1.
   Assaut de jour : la vague est désignée par hachage de la graine ; seule la vague retenue au début de son calme est
   sauvegardée, pour qu'un passage à l'âge Forteresse en pleine journée ne déplace pas l'heure. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.Seasons219Rules,LIST=R.seasons,DAY=R.dayAssault;
 const KEYS=['version','active','dayWave'],MAX_WAVE=1e7;
 const LABELS=Object.freeze({rain:'pluie recueillie',wells:'apport des puits',need:'eau des soins et des cultures',open:'cultures de plein air',sheltered:'serres',fire:'progression des incendies',rot:'décomposition des corps',
  mud:'détrempe du sol',offroad:'véhicules hors des routes',road:'véhicules sur route',moat:'eau des douves',warning:'préavis de l’alerte',arrivals:'intervalle entre les arrivées',calm:'durée du calme'});
 function initial(){return{version:1,active:false,dayWave:0};}
 function validate(raw,data){
  if(raw===undefined)return initial();
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||typeof raw.active!=='boolean'||KEYS.some(k=>!Object.hasOwn(raw,k))||Object.keys(raw).some(k=>!KEYS.includes(k)&&k!=='from')
   ||raw.from!==undefined&&(!Number.isInteger(raw.from)||raw.from<1||raw.from>MAX_WAVE||!raw.active||data&&raw.from>=data.wave)
   ||!Number.isInteger(raw.dayWave)||raw.dayWave<0||raw.dayWave>MAX_WAVE||!raw.active&&raw.dayWave>0||data&&raw.dayWave>data.wave)throw Error('Saisons 219 invalides.');
  return{version:1,active:raw.active,dayWave:raw.dayWave,...(raw.from?{from:raw.from}:{})};
 }
 // Saison d'une vague, son rang dans la saison (à partir de 0) et les assauts restants, celui-ci compris.
 function at(wave){
  if(!Number.isInteger(wave)||wave<1)throw Error('Numéro de vague invalide.');
  const index=Math.floor((wave-1)/R.assaults),slot=(wave-1)%R.assaults;
  return{season:LIST[index%LIST.length],next:LIST[(index+1)%LIST.length],index,slot,left:R.assaults-slot};
 }
 const season=wave=>at(wave).season;
 function hash(seed,index){let h=Math.imul(seed^219219,2654435761)^Math.imul(index+1,668265263);h=Math.imul(h^(h>>>15),1274126177);return(h^(h>>>16))>>>0;}
 // Une vague par saison peut frapper de jour ; l'âge de la cité décide si elle le fait.
 function dayWave(seed,wave){const q=at(wave);return q.slot===DAY.slots[hash(seed>>>0,q.index)%DAY.slots.length];}
 function factorOf(season,name){const v=season?.factors[name];return v===undefined?1:C.clamp(v,R.range[0],R.range[1]);}
 const number=n=>String(Math.round(n*100)/100).replace('.',','),nights=n=>n===1?'une nuit':n===2?'deux nuits':n+' nuits';
 function install(g){
  if(g.seasons219)return g.seasons219;if(!g.expansions)throw Error('Installer les opérations avant les saisons.');
  let state=initial();
  // `from` : vagues passées avant l'ouverture des saisons dans une campagne plus ancienne ; l'année y commence au printemps.
  const active=()=>state.active,year=wave=>Math.max(1,wave-(state.from||0)),
   // Vraie Terre : le climat du lieu remplace certaines saisons, à la même place et de même durée.
   local=index=>g.earth219?.climate?.()?.seasons[index%LIST.length]||LIST[index%LIST.length],now=()=>{const q=at(year(g.wave));return{...q,season:local(q.index),next:local(q.index+1)};},current=()=>active()?now().season:null;
  const factor=name=>factorOf(current(),name);
  // Rang de la saison dans l'année (0 à 3), quel que soit le climat : le soleil d'un lieu réel le lit.
  const turn=()=>active()?now().index%LIST.length:null;
  const nightsLeft=()=>active()?now().left:null;
  const dayAssault=()=>active()&&state.dayWave===g.wave;
  // Le brouillard raccourcit l'alerte ; en plein jour, la horde se voit venir.
  const warningFactor=()=>dayAssault()?1:factor('warning');
  const riverFrozen=()=>current()?.id==='winter';
  const ground=onRoad=>factor(onRoad?'road':'offroad');
  function yieldFactor(b,key){return key!=='food'||!active()?1:R.crops.open.includes(b?.type)?factor('open'):R.crops.sheltered.includes(b?.type)?factor('sheltered'):1;}
  // Plan de vague de la saison : mêmes profils, arrivées plus ou moins serrées, effectif réduit pour un assaut de jour.
  function wavePlan(plan){
   if(!active())return plan;
   const out={...plan,spawnInterval:Math.min(2,plan.spawnInterval*factor('arrivals'))};
   if(!dayAssault())return out;
   const A=root.DeadwallAbominations217||require('./abominations217.js');
   return A.shift(out,Math.max(1,Math.floor(plan.total*DAY.share))-plan.total);
  }
  function announce(before){
   const q=now();
   if(at(year(before)).index!==q.index)g.notify?.(q.season.name+' — '+q.season.effect,q.season.id==='winter'?'danger':'normal');
   else if(q.left<=R.notice)g.notify?.('Encore '+nights(q.left)+' avant '+q.next.before+'. '+q.next.prepare,'normal');
  }
  const director=g.updateDirector;
  g.updateDirector=function(dt,...rest){
   const wave=g.wave,phase=g.phase,result=director.call(this,dt,...rest);
   if(!active())return result;
   if(g.wave!==wave){
    state.dayWave=(g.tier?.id||0)>=DAY.startAge&&dayWave(g.world.seed,year(g.wave))?g.wave:0;
    announce(wave);
   }
   if(phase==='calm'&&g.phase==='warning'){
    g.phaseTime*=warningFactor();
    if(dayAssault())g.notify?.('Assaut de jour : la migration arrive en plein jour, moins nombreuse et bien visible. Rappelez les ouvriers et fermez les portes.','danger');
   }
   return result;
  };
  g.cityWater219?.seasonal?.(()=>({source:factor('wells'),need:factor('need')}));
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant les saisons : son climat ne change pas au fil des assauts. Elles ne s’activent pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[{label:'Saison',value:'Non suivie'}]};
   const q=now(),food=(g.population||0)*C.CityLaws217Rules.foodPerPersonSecond,stock=g.resources?.food||0;
   const effects=Object.keys(q.season.factors).map(k=>LABELS[k]+' ×'+number(factor(k))).join(' · ');
   return{summary:q.season.name+' — '+q.season.effect,rows:[
    {label:'Saison',value:q.season.name+' · assaut '+(q.slot+1)+' sur '+R.assaults},
    {label:'Ensuite',value:'Encore '+nights(q.left)+' avant '+q.next.before+'. '+q.next.prepare},
    {label:'Effets',value:effects.charAt(0).toUpperCase()+effects.slice(1)},
    {label:'Vivres',value:Math.floor(stock)+' au dépôt pour '+(g.population||0)+' habitants'+(food>0?' : '+C.formatTime(stock/food)+' sans aucune production':'')+(LIST.some((_,i)=>local(i).factors.open===0)?'. L’hiver arrête les fermes et les jardins et réduit les serres de moitié ; cuisines, halles, conserveries, élevage et cueillette continuent.':'. Sous ce climat, le gel n’arrête jamais les fermes ni les jardins.')},
    {label:'Assauts de jour',value:'Dès l’âge Forteresse, une fois par saison, jamais deux de suite. La cité est au travail, mais la migration est moins nombreuse et se voit de loin.'}
   ]};
  }
  const api=Object.freeze({active,season,current,turn,nightsLeft,factor,warningFactor,riverFrozen,ground,yieldFactor,dayAssault,wavePlan,overview,actions:()=>[],snapshot:()=>validate(state)});g.seasons219=api;
  g.expansions.register({id:'seasons219',title:'Saisons',overview,actions:api.actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);},reset:()=>{state={...initial(),active:true};}});
  return api;
 }
 const api=Object.freeze({initial,validate,at,season,dayWave,factorOf,install});root.DeadwallSeasons219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
