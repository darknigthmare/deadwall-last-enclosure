/* Les Éteints (bible §4.3) : ils vivent sans lumière ni bruit. Ils abîment un générateur ou un éclairage isolé, jamais une personne.
   L'accord se lit sur les faits, éclairages allumés la nuit et bruit de la cité : circuits coupés à la main ou loi « extinction des
   feux » (src/city-laws219.js), peu importe. Abroger cette loi rompt l'accord. Le ralliement, lui, demande la loi en vigueur,
   là où la campagne peut l'appliquer ; ailleurs, les faits suffisent. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const A=need('DeadwallFactions219','./factions219.js'),E=need('DeadwallFactionCombat219','./faction-combat219.js'),C=need('DeadwallCore','./core.js');
 const works=g=>[...(g.world?.buildings?.values?.()||[])].filter(b=>!b.dead&&b.completed&&b.health>0);
 const lamp=b=>b.def.urbanKind==='lamp'||b.type==='perimeterLight';
 const night=(g,b)=>!g.cityLaws219?.inForce?.('lightsOut')&&!['off','day'].includes(g.powerGrid?.circuitMode?.(b.id));
 const noise=g=>Math.round(100*g.signature/Math.max(1,g.cityScore));
 function light(k){const lamps=works(k.g).filter(b=>lamp(b)&&b.def.powerUse);return{on:lamps.filter(b=>night(k.g,b)).length,max:Math.floor(lamps.length*k.r.lit)};}
 const loud=k=>k.s.mark>0&&noise(k.g)>k.s.mark*k.r.margin,dim=k=>{const l=light(k);return l.on<=l.max&&!loud(k);};
 const unlawful=k=>Boolean(k.g.cityLaws219?.offers?.('lightsOut'))&&!k.g.cityLaws219.inForce('lightsOut');
 function broken(k,line){Object.assign(k.s,{pact:false,mark:0,kept:0,next:k.wave+1});k.shift(-1);k.say(line,'danger');k.g.refreshMetrics?.(true);}
 const far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)/C.TILE;
 // Cible : générateur ou éclairage loin du dépôt, sans fusilier ni Commandant à côté ; le plus éloigné d'abord.
 function target(k){
  const{g,r}=k,core=g.core?.();if(!core)return null;
  const watch=g.units.filter(u=>!u.dead&&u.health>0&&u.kind!=='worker'&&!u.regionAbsent).concat(g.frontier?.active?.()?[]:[g.player]);
  return works(g).filter(b=>(b.def.powerGen||lamp(b))&&far(b,core)>=r.isolated&&!watch.some(u=>far(u,b)<=r.guarded)).sort((a,b)=>far(b,core)-far(a,core)||a.id-b.id)[0]||null;
 }
 A.define({id:'eteints',name:'Les Éteints',tag:'LES ÉTEINTS',color:'#a79fb8',armed:true,roaming:true,uses:/^chapelle|^[ée]glise|^ancien presbyt[èe]re|^temple/i,
  initial:()=>({...E.arms(),target:0,next:0,pact:false,mark:0,checked:0,kept:0}),
  valid:(s,r)=>E.valid(s,r)&&!s.war&&!(s.pact&&!s.mark)&&!(s.pact&&E.ended(s)),
  fate:E.fate,guards:k=>k.s.rallied?'side':null,out:(s,b)=>s.target===b.id,quiet:k=>k.s.pact?k.r.quiet:0,
  law(k,id,on){if(id==='lightsOut'&&!on&&k.s.pact&&!E.ended(k.s)){broken(k,'repealed');E.bond(k,false);}},
  tick(k){
   const{g,s,r,wave}=k;let changed=false;
   if(s.target){const b=g.world.buildings.get(s.target);if(!b||b.dead||b.health>=b.maxHealth*r.repaired){s.target=0;changed=true;}}
   if(E.ended(s))return changed;
   // L'accord se relève une fois par vague ; tenu `keptWaves` vagues, il rapproche.
   if(s.pact&&wave>s.checked){
    s.checked=wave;changed=true;
    if(!dim(k))broken(k,'broken');
    else if(++s.kept%r.keptWaves===0)k.shift(1);
   }
   changed=E.bond(k,s.pact)||changed;
   if(s.pact||s.target||wave<Math.max(r.firstWave,s.next))return changed;
   const b=target(k);if(!b)return changed;
   b.health=Math.min(b.health,b.maxHealth*r.damaged);s.met=true;s.target=b.id;s.next=wave+r.everyWaves;
   k.say('sabotage','danger',null,{quoi:b.def.name});g.refreshMetrics?.(true);return true;
  },
  offer(k){
   const{s,r}=k,l=light(k);
   if(s.destroyed)return'Ils sont partis. Personne ne sait où.';if(s.rallied)return'Ils vivent à D-17. Leur salle garde la route de son côté.';
   const facts='Éclairages allumés la nuit : '+l.on+' ('+l.max+' au plus). ';
   return(s.asked?unlawful(k)?'Ils demandent à entrer, si l’extinction des feux est appliquée. ':'Ils demandent à entrer dans une cité sombre. ':'')+(s.pact?facts+'Bruit de la cité : '+noise(k.g)+' ('+Math.floor(s.mark*r.margin)+' au plus). Accord relevé à chaque vague.'+(k.g.cityLaws219?.inForce?.('lightsOut')?' Abroger l’extinction des feux le romprait.':'')
    :facts+'Sans accord, un générateur ou un éclairage isolé peut être saboté. Un fusilier à côté suffit à les tenir loin.');
  },
  actions(k){
   const{g,s,r}=k;if(E.ended(s))return[];
   const list=[];
   if(!s.pact)list.push(k.deal({id:'pact',label:'Promettre l’extinction aux Éteints',description:'La moitié des éclairages au plus restent allumés la nuit (circuits électriques), et la cité ne devient pas plus bruyante pour sa taille. En échange : aucun sabotage, signature réduite de '+r.quiet+'. Relevé à chaque vague.',cost:{},
    why:()=>{const l=light(k);return l.on>l.max?'Trop d’éclairages la nuit : '+l.on+' allumés, '+l.max+' au plus. Coupez des circuits d’abord.':'';},note:'Un accord rompu se paie.',
    done(){Object.assign(s,{pact:true,mark:Math.max(1,noise(g)),checked:k.wave,kept:0});g.refreshMetrics?.(true);k.say('promise','good');}}));
   if(s.asked)list.push(E.RALLY(k,()=>!s.pact||!dim(k)?'Ils n’entrent que dans une cité éteinte : l’accord doit être tenu.':unlawful(k)?'Les Éteints n’entrent que dans une cité où l’extinction des feux est appliquée.':''));
   const F=g.factionCombat219;
   if(F?.active()&&g.frontier?.active?.()){
    const q=F.takeQuote(k);
    list.push({id:'eteints-scatter',label:'Chasser les Éteints de leur salle',description:'Ils partent sans se défendre. Les sabotages cessent. Moral de D-17 : −'+r.morale+'. Reste sur place : '+k.bag(r.cache)+'.',disabled:!q.ok,reason:q.reason||'Définitif.',run(){
     const now=F.takeQuote(k);if(!now.ok)return now;
     k.credit(r.cache);Object.assign(s,{destroyed:true,pact:false,mark:0,asked:false,entente:0});g.morale=Math.max(0,g.morale-r.morale);g.refreshMetrics?.(true);k.say('scattered','danger');g.save(false);return{ok:true};}});
   }
   return list;
  },
  glyph(c,x,y){c.strokeRect(x-3,y-11,6,10);c.beginPath();c.moveTo(x,y-11);c.lineTo(x,y-14);c.moveTo(x-7,y-18);c.lineTo(x+7,y-6);c.stroke();}
 });
})(globalThis);
