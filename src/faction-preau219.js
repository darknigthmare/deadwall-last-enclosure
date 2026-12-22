/* Les Enfants du Préau (bible §4.3). Jamais des adversaires, jamais des unités : aucun combat, aucune menace, aucun danger montré.
   Ils prennent un peu de nourriture à un dépôt qui en a, sauf si on leur en laisse. La confiance tenue, ils demandent à entrer. */
(function(root){'use strict';
 const A=root.DeadwallFactions219||(typeof require==='function'?require('./factions219.js'):null),C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null);
 const ENTENTE=C.Factions219Rules.ententeAt;
 A.define({id:'preau',name:'Les Enfants du Préau',tag:'ÉCOLE',color:'#c9d6a0',uses:/^[ée]cole(?! (?:d.art|de |r[ée]utilis))|^coll[èe]ge/i,
  initial:()=>({kept:0,visit:0,gift:false,entente:0,asked:false,home:false,meal:0}),
  valid:(s,r)=>!(s.asked&&(!s.entente||s.home))&&s.home===s.meal>0&&(!s.entente||s.rep>=ENTENTE),
  meet(s,wave){s.kept=s.visit=wave;},
  beds:(s,r)=>s.home?r.beds:0,fate:s=>s.home?'sheltered':'free',here:s=>!s.home,
  tick(k){
   const{g,s,r,wave}=k;
   if(s.home){
    if(wave<=s.meal)return false;
    const fed=g.resources.food>=r.meal;s.meal=wave;if(fed)C.spend(g.resources,{food:r.meal});else k.say('hungry','danger');
    g.morale=C.clamp(g.morale+(fed?r.morale:-r.morale),0,100);return true;
   }
   let changed=false;
   if(wave>=s.visit+r.everyWaves){
    s.visit=wave;changed=true;
    if(s.gift){s.gift=false;k.say('spared','good');}
    // En Entente ils demandent, ils ne prennent plus ; un dépôt pauvre est toujours épargné.
    else if(!k.entente&&g.resources.food-r.take>=r.floor){C.spend(g.resources,{food:r.take});k.say('stolen',undefined,{food:r.take});}
   }
   if(s.rep>0&&wave>=s.kept+r.memory){k.shift(-1);s.kept=wave;k.say('wary','danger');changed=true;}
   if(s.rep<ENTENTE){if(s.entente){s.entente=0;s.asked=false;changed=true;}}
   else if(!s.entente){s.entente=wave;changed=true;}
   else if(!s.asked&&wave>=s.entente+r.askAfter){s.asked=true;k.say('asked','good');changed=true;}
   return changed;
  },
  offer(k){
   const{s,r}=k;
   if(s.home)return r.beds+' lits occupés. '+k.bag({food:r.meal})+' par vague : servis, le moral monte ; sinon il baisse.';
   if(s.asked)return'Ils demandent à entrer : '+r.beds+' logements libres et '+k.bag(r.welcome)+'.';
   return s.gift?'Un panier a été laissé. Ils ne prendront rien à la prochaine visite.':k.entente?'Ils ne prennent plus rien. Un panier de temps en temps garde leur confiance.':'De temps en temps, un peu de nourriture manque au dépôt. Un panier laissé d’avance l’évite.';
  },
  actions(k){
   const{g,s,r}=k;if(s.home)return[];
   const list=[k.deal({id:'gift',label:'Laisser un panier devant l’école',description:'Coût : '+k.bag(r.gift)+'. Rien n’est demandé en échange.',cost:r.gift,why:()=>s.kept===k.wave&&s.gift?'Un panier par vague.':'',note:'Leur confiance se gagne par des actes.',
    done(){s.gift=true;s.kept=k.wave;k.shift(1);g.notify?.('Un panier a été laissé devant l’école : '+k.bag(r.gift)+'. Personne ne s’est montré.','good');}})];
   if(s.asked)list.push(k.deal({id:'welcome',label:'Accueillir les Enfants du Préau',description:r.beds+' logements et '+k.bag(r.welcome)+', puis '+k.bag({food:r.meal})+' par vague. Ils ne travaillent pas et ne combattent pas. Définitif.',cost:r.welcome,
    why:()=>g.cityLaws219?.closed?.()?g.cityLaws219.CLOSED:g.population+r.beds>g.housing?'Logements insuffisants : '+r.beds+' places libres requises.':'',note:'Ils l’ont demandé.',
    done(){Object.assign(s,{home:true,asked:false,gift:false,meal:k.wave});g.refreshMetrics?.(true);k.say('home','good');}}));
   return list;
  },
  glyph(c,x,y){for(const[dx,dy]of[[-3,-6],[-6,-12],[0,-12],[-3,-18]])c.strokeRect(x+dx,y+dy,6,6);}
 });
})(globalThis);
