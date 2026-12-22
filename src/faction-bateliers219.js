/* Les Bateliers (bible §4.3) : familles fluviales. Un fret payé d'avance, des charges lourdes livrées loin des routes. */
(function(root){'use strict';
 const A=root.DeadwallFactions219||(typeof require==='function'?require('./factions219.js'):null);
 const back=(k,food)=>food?{...k.r.back,food}:k.r.back,frozen=k=>k.g.seasons219?.riverFrozen?.()===true;
 A.define({id:'bateliers',name:'Les Bateliers',tag:'QUAI DES BATELIERS',color:'#8fc3d6',uses:/^port de plaisance|^entrep[ôo]t portuaire|^cabane de p[êe]cheur|^maison d.[ée]clusier/i,
  initial:()=>({due:0,food:0}),
  valid:(s,r)=>[0,r.ententeFood].includes(s.food)&&(s.due>0||!s.food),
  tick(k){
   const{s}=k,bag=back(k,s.food);
   if(!s.due||k.wave<s.due||!k.room(bag))return false;
   k.credit(bag);s.due=s.food=0;k.shift(1);k.say('landed','good',bag);return true;
  },
  offer(k){
   const{s,r}=k;
   if(s.due)return'Une barge est en route : '+k.bag(back(k,s.food))+(k.wave>=s.due?', déchargés dès que le dépôt a la place.':' à la vague '+s.due+'.');
   return frozen(k)?k.text.frozen:'Un fret de '+k.bag(r.freight)+' rapporte '+k.bag(back(k,k.entente?r.ententeFood:0))+', sans route à garder.';
  },
  actions(k){
   const{s,r}=k,food=k.entente?r.ententeFood:0,waves=k.held()?r.heldWaves:r.waves;
   return[k.deal({id:'freight',label:'Confier un fret aux Bateliers',description:'Coût : '+k.bag(r.freight)+'. Retour : '+k.bag(back(k,food))+', '+(waves>1?waves+' vagues plus tard. Un avant-poste près du quai gagne une vague.':'à la vague suivante : l’avant-poste tient le quai.'),cost:r.freight,why:()=>s.due?'Une barge est déjà en route.':frozen(k)?k.text.frozen:'',note:'Une barge à la fois.',
    done(){s.due=k.wave+waves;s.food=food;k.g.notify?.('Une barge est partie pour D-17. Retour attendu à la vague '+s.due+'.','good');}})];
  },
  glyph(c,x,y){c.beginPath();c.moveTo(x-10,y-7);c.lineTo(x+10,y-7);c.lineTo(x+7,y-1);c.lineTo(x-7,y-1);c.closePath();c.stroke();c.strokeRect(x-6,y-12,7,5);}
 });
})(globalThis);
