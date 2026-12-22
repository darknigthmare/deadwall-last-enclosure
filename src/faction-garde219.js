/* La Garde de Saint-Roch (bible §4.3) : une force publique qui réquisitionne. Honorée, elle tient la route ; ignorée, elle la ferme.
   Lien avec les lois de cité : la conscription la dispense de demander un homme, et conditionne son ralliement. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const A=need('DeadwallFactions219','./factions219.js'),E=need('DeadwallFactionCombat219','./faction-combat219.js');
 const enlisted=k=>k.g.cityLaws219?.inForce?.('conscription')===true,order=k=>k.r.orders[k.s.index%k.r.orders.length];
 const honour=k=>{const{s,r}=k;s.open=0;s.index++;s.next=k.wave+r.everyWaves;s.pact=k.wave+r.pactWaves;k.shift(1);};
 A.define({id:'garde',name:'La Garde de Saint-Roch',tag:'POSTE DE LA GARDE',color:'#9fb0cf',armed:true,uses:/^poste de (?:police|contr[ôo]le)|^mairie|^centre de gestion de crise/i,
  initial:()=>({...E.arms(),index:0,open:0,next:0,pact:0,lapsed:false}),
  valid:(s,r)=>E.valid(s,r)&&!(s.lapsed&&!s.rallied),
  meet(s,wave){s.next=wave+1;},fate:E.fate,
  guards:k=>k.s.rallied||!k.s.destroyed&&!k.s.war&&k.s.rep>=0&&k.s.pact>=k.wave?'side':null,
  closed:s=>!E.ended(s)&&s.rep<0,
  tick(k){
   const{g,s,r,wave}=k;
   if(s.rallied){const off=!enlisted(k);if(off===s.lapsed)return false;s.lapsed=off;if(off){g.morale=Math.max(0,g.morale-r.lawMorale);k.say('lapsed','danger');}return true;}
   if(s.destroyed)return false;
   let changed=E.bond(k);
   if(s.war){if(s.open){s.open=0;s.next=wave+r.everyWaves;changed=true;}return changed;}
   if(s.open&&wave>=s.open+r.openWaves){
    const before=s.rep;s.open=0;s.index++;s.next=wave+r.everyWaves;s.pact=0;k.say('refused','danger');E.cool(k);if(before>=0&&s.rep<0&&!s.war)k.say('closed','danger');changed=true;
   }else if(!s.open&&wave>=s.next){
    if(!order(k)&&enlisted(k)){honour(k);k.say('waived','good');}
    else{s.open=wave;k.say('order'+s.index%r.orders.length,undefined,order(k),{n:s.index+1});}
    changed=true;
   }
   return changed;
  },
  offer(k){
   const{s,r}=k;
   if(s.destroyed)return'Le poste est vide.';if(s.rallied)return s.lapsed?'Ils attendent que la conscription soit de nouveau appliquée.':'Leur poste tient la route de son côté.';
   if(s.war)return'Leurs sentinelles tirent sur qui approche du poste. Une trêve se demande au dépôt.';
   const now=s.asked?'Ils demandent à servir à D-17, si la conscription y est en vigueur.':s.open?'Réquisition en attente : '+(order(k)?k.bag(order(k)):'un volontaire')+', avant la fin de la vague.':'Prochaine réquisition vers la vague '+s.next+'.';
   return now+(s.rep<0?' Leur route est fermée aux véhicules à moins de '+r.closed+' m du poste.':s.pact>=k.wave?' Route tenue de leur côté jusqu’à la vague '+s.pact+'.':'');
  },
  actions(k){
   const{g,s,r}=k;if(E.ended(s))return[];
   const list=[];
   if(s.open){
    const bag=order(k);
    list.push(k.deal({id:'order',label:'Honorer la réquisition de la Garde',description:'Coût : '+(bag?k.bag(bag):'un ouvrier, qui quitte D-17')+'. La Garde tient la route de son côté pendant '+r.pactWaves+' vagues. Sans réponse, elle retire ses hommes et la relation baisse.',cost:bag||{},
     why:()=>bag||E.spare(g,'worker').length?'':'Aucun ouvrier ne peut partir.',note:'La confiance progresse.',
     done(){if(!bag)E.depart(g,E.spare(g,'worker')[0]);honour(k);k.say('kept','good',null,{n:s.pact});}}));
   }
   if(s.war)list.push(E.TRUCE(k));
   if(s.asked)list.push(E.RALLY(k,()=>enlisted(k)?'':'La Garde n’entre que dans une cité sous conscription.'));
   return[...list,...E.field(k)];
  },
  glyph(c,x,y){c.beginPath();c.moveTo(x-7,y-17);c.lineTo(x+7,y-17);c.lineTo(x+7,y-8);c.lineTo(x,y-1);c.lineTo(x-7,y-8);c.closePath();c.stroke();c.beginPath();c.moveTo(x-7,y-12);c.lineTo(x+7,y-12);c.stroke();}
 });
})(globalThis);
