/* La Fonderie (bible §4.3) : récupérateurs. Nourris, ils ouvrent l'atelier quelques vagues ; oubliés, ils le ferment. */
(function(root){'use strict';
 const A=root.DeadwallFactions219||(typeof require==='function'?require('./factions219.js'):null);
 const open=k=>k.s.fed>0&&k.wave<k.s.fed+k.r.memory;
 A.define({id:'fonderie',name:'La Fonderie',tag:'FONDERIE',color:'#d99a5b',uses:/^fonderie|^petite usine|^usine(?! agro)|^atelier de m[ée]tallurgie/i,
  initial:()=>({fed:0,kept:0,due:0,ammo:0}),
  valid:(s,r)=>s.due>0===s.ammo>0&&[0,r.ammo,r.ententeAmmo].includes(s.ammo)&&s.kept>=s.fed,
  tick(k){
   const{s,r,wave}=k;let changed=false;
   if(s.due&&wave>=s.due&&k.room({ammo:s.ammo})){const bag={ammo:s.ammo};k.credit(bag);s.due=s.ammo=0;k.say('delivered','good',bag);changed=true;}
   // Sans nourriture, la relation baisse d'un cran par période, jusqu'à la Tension ; l'atelier ferme dès la première.
   if(s.fed&&s.rep>r.rep[0]&&wave>=s.kept+r.memory){if(s.kept===s.fed)k.say('lapsed','danger');k.shift(-1);s.kept=wave;changed=true;}
   return changed;
  },
  offer(k){
   const{s,r}=k,due=s.due?' Commande de '+s.ammo+' munitions '+(k.wave>=s.due?'prête : livrée dès que le dépôt a la place.':'attendue à la vague '+s.due+'.'):'';
   return(open(k)?'Atelier ouvert jusqu’à la vague '+(s.fed+r.memory-1)+' : '+k.bag(r.order)+' donnent '+(k.entente?r.ententeAmmo:r.ammo)+' munitions.':'Atelier fermé. '+k.bag(r.feed)+' l’ouvrent pour '+r.memory+' vagues.')+due;
  },
  actions(k){
   const{s,r}=k,ammo=k.entente?r.ententeAmmo:r.ammo;
   const list=[k.deal({id:'feed',label:'Ravitailler La Fonderie',description:'Coût : '+k.bag(r.feed)+'. L’atelier reste ouvert '+r.memory+' vagues. Sans suite, il ferme et la relation baisse.',cost:r.feed,why:()=>s.fed===k.wave?'Un ravitaillement par vague.':'',note:'La confiance progresse.',
    done(){s.fed=s.kept=k.wave;k.shift(1);k.g.notify?.('La Fonderie a reçu '+k.bag(r.feed)+'. L’atelier est ouvert pour '+r.memory+' vagues.','good');}})];
   if(open(k))list.push(k.deal({id:'order',label:'Commander des munitions à La Fonderie',description:k.bag(r.order)+' contre '+ammo+' munitions, livrées à la vague suivante.',cost:r.order,why:()=>s.due?'Une commande est déjà en cours.':'',note:'Une commande à la fois.',
    done(){s.due=k.wave+r.delay;s.ammo=ammo;k.g.notify?.('Commande passée à La Fonderie : '+ammo+' munitions à la vague '+s.due+'.','good');}}));
   return list;
  },
  glyph(c,x,y){c.strokeRect(x-9,y-7,18,7);c.strokeRect(x+2,y-15,4,8);c.beginPath();c.arc(x+7,y-18,2,0,Math.PI*2);c.arc(x+11,y-20,1.5,0,Math.PI*2);c.fill();}
 });
})(globalThis);
