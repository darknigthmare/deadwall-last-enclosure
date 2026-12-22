/* La Colonne (bible §4.3) : convoi marchand. Passe à vagues fixes, vend une marchandise par passage contre le surplus du dépôt. */
(function(root){'use strict';
 const node=typeof require==='function',A=root.DeadwallFactions219||(node?require('./factions219.js'):null),C=root.DeadwallCore||(node?require('./core.js'):null),G=root.DeadwallFrontierGeometry||(node?require('./frontier-geometry.js'):null);
 // Offre d'un passage : fonction pure de la graine et du rang du passage. Payée sur la ressource la plus abondante.
 function offer(seed,rank,resources,r){
  const good=r.goods[(G.hash(seed,'colonne219')+rank)%r.goods.length],rate=r.rates[G.hash(seed,rank,'taux219')%r.rates.length];
  const pay=C.RESOURCE_KEYS.filter(k=>!(k in good.get)).reduce((a,b)=>resources[b]>resources[a]?b:a);
  return{get:good.get,cost:{[pay]:Math.round(good.price*rate)},rate};
 }
 const now=k=>offer(k.g.world.seed,(k.s.stop-k.r.firstWave)/k.r.everyWaves,k.g.resources,k.r);
 const left=k=>(k.entente?k.r.ententeTrades:k.r.trades)-k.s.trades;
 const next=k=>k.r.firstWave+Math.max(0,Math.ceil((k.wave+1-k.r.firstWave)/k.r.everyWaves))*k.r.everyWaves;
 A.define({id:'colonne',name:'La Colonne',tag:'ÉTAPE DE LA COLONNE',color:'#d8c79a',roaming:true,uses:/^restaurant routier|^aire d.autoroute|^h[ôo]tel routier|^station autorouti[èe]re|^gare routi[èe]re/i,
  initial:()=>({stop:0,here:false,trades:0,guarded:false}),
  valid:(s,r)=>(!s.stop||s.stop>=r.firstWave&&(s.stop-r.firstWave)%r.everyWaves===0)&&s.met===s.stop>0&&s.trades<=r.ententeTrades,
  here:s=>s.here,
  tick(k){
   const{s,r,wave}=k;
   if(s.here){
    if(wave<s.stop+r.stay)return false;
    if(wave<s.stop+r.heldStay&&k.held()){if(s.guarded)return false;s.guarded=true;k.say('guarded','good');return true;}
    s.here=false;k.shift(s.trades?1:-1);k.say('leave');return true;
   }
   if(wave<r.firstWave||(wave-r.firstWave)%r.everyWaves||s.stop===wave)return false;
   Object.assign(s,{met:true,here:true,stop:wave,trades:0,guarded:false});k.say('arrive','good');return true;
  },
  offer(k){
   if(!k.s.here)return'Sur la route. Prochain passage attendu à la vague '+next(k)+'. Gardez un surplus.';
   const o=now(k),tone=o.rate>1?' Les prix sont hauts.':o.rate<1?' Les prix sont bas.':'';
   return'Vend '+k.bag(o.get)+' contre '+k.bag(o.cost)+'. '+(left(k)>0?'Encore '+left(k)+(left(k)>1?' trocs':' troc')+' à ce passage.':'Plus rien à ce passage.')+tone;
  },
  actions(k){
   if(!k.s.here)return[];const o=now(k);
   return[k.deal({id:'trade',label:'Acheter à La Colonne : '+k.bag(o.get),description:'Prix : '+k.bag(o.cost)+', pris sur la ressource la plus abondante du dépôt.',cost:o.cost,get:o.get,why:()=>left(k)>0?'':'La Colonne n’a plus rien à vendre à ce passage.',note:'Encore '+left(k)+' à ce passage.',
    done(){k.credit(o.get);k.s.trades++;k.g.notify?.('Troc avec La Colonne : '+k.bag(o.cost)+' contre '+k.bag(o.get)+'.','good');}})];
  },
  glyph(c,x,y){c.strokeRect(x-9,y-12,11,8);c.strokeRect(x+3,y-9,6,5);c.beginPath();c.arc(x-5,y-2,2,0,Math.PI*2);c.arc(x+5,y-2,2,0,Math.PI*2);c.fill();}
 });
 const api=Object.freeze({offer});root.DeadwallFactionColonne219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
