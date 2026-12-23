/* Les Sans-Drapeau (bible §4.3) : d'anciens soldats qui tiennent un pont ou un dépôt. Payés, ils escortent les fourgons ; oubliés
   après un premier contrat, ils retirent leurs hommes, puis tirent sur qui approche de leur barrière. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const A=need('DeadwallFactions219','./factions219.js'),E=need('DeadwallFactionCombat219','./faction-combat219.js');
 A.define({id:'sansdrapeau',name:'Les Sans-Drapeau',tag:'BARRIÈRE',color:'#b9b48a',armed:true,uses:/^d[ée]p[ôo]t (?:militaire|carburant|de bus)|^camp retranch[ée]|^batterie c[ôo]ti[èe]re|^pont rompu/i,
  initial:()=>({...E.arms(),until:0,kept:0,sold:0}),valid:E.valid,fate:E.fate,
  // `kept` : dernière vague payée ou dernier cran perdu. Sans premier contrat, ils ne courent après personne.
  guards:k=>k.s.rallied?'side':!k.s.destroyed&&!k.s.war&&k.s.until>=k.wave?'all':null,
  tick(k){
   const{s,r,wave}=k;if(E.ended(s))return false;
   let changed=E.bond(k);
   if(s.war){if(s.until){s.until=0;changed=true;}return changed;}
   if(s.until&&wave>s.until){s.until=0;s.kept=wave;k.say('withdrawn','danger');changed=true;}
   else if(!s.until&&s.kept&&s.rep>r.rep[0]&&wave>=s.kept+r.memory){s.kept=wave;E.cool(k);changed=true;}
   return changed;
  },
  offer(k){
   const{s,r}=k;
   if(s.destroyed)return'La barrière est ouverte. Personne ne la tient.';if(s.rallied)return'Leur ancien poste garde la route de son côté.';
   if(s.war)return'Ils tirent sur qui approche de leur barrière. Une trêve se demande au dépôt.';
   return(s.asked?'Ils demandent des lits. ':'')+(s.until>=k.wave?'Fourgons escortés jusqu’à la vague '+s.until+'.':k.bag(r.pay)+' paient '+r.waves+' vagues d’escorte pour les fourgons.'+(s.kept?' Sans paiement, la relation baisse.':''));
  },
  actions(k){
   const{g,s,r}=k;if(E.ended(s))return[];
   const list=[];
   if(s.war)list.push(E.TRUCE(k));
   else list.push(k.deal({id:'pay',label:'Payer la protection des Sans-Drapeau',description:'Coût : '+k.bag(r.pay)+'. Aucun barrage sur les fourgons pendant '+r.waves+' vagues, de tous les côtés. Un premier contrat engage : cesser de payer se retient.',cost:r.pay,why:()=>s.until>k.wave?'Déjà payés jusqu’à la vague '+s.until+'.':'',note:'La confiance progresse.',
     done(){s.until=Math.max(s.until,k.wave-1)+r.waves;s.kept=k.wave;k.shift(1);k.say('paid','good',null,{n:s.until});}}),
    k.deal({id:'ammo',label:'Acheter des munitions aux Sans-Drapeau',description:k.bag(r.scrap)+' contre '+k.bag(r.ammo)+'.',cost:r.scrap,get:r.ammo,why:()=>s.sold===k.wave?'Une vente par vague.':'',note:'Une vente par vague.',done(){k.credit(r.ammo);s.sold=k.wave;g.notify?.('Les Sans-Drapeau ont livré '+k.bag(r.ammo)+'.','good');}}));
   if(s.asked)list.push(E.RALLY(k));
   return[...list,...E.field(k)];
  },
  glyph(c,x,y){c.beginPath();c.moveTo(x-10,y-1);c.lineTo(x-10,y-12);c.moveTo(x-10,y-9);c.lineTo(x+11,y-9);for(const d of[-5,1,7]){c.moveTo(x+d,y-9);c.lineTo(x+d+3,y-6);}c.stroke();}
 });
})(globalThis);
