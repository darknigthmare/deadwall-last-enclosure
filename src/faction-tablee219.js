/* La Tablée (bible §4.3) : un hameau trop accueillant, trop bien nourri. Rien n'est montré : des indices, et des gens seuls qui ne
   rentrent pas. Jamais ralliée. Une fois comprise, D-17 cesse de traiter, ou décide autre chose sur place. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const A=need('DeadwallFactions219','./factions219.js'),E=need('DeadwallFactionCombat219','./faction-combat219.js'),C=need('DeadwallCore','./core.js');
 function clue(k){
  const{g,s,r}=k;if(s.known)return;
  s.clues++;s.at=k.wave;k.say('clue'+s.clues,s.clues>=r.knownAt?'danger':undefined);
  if(s.clues<r.knownAt)return;
  s.known=true;if(s.ate)g.morale=Math.max(0,g.morale-r.morale);
 }
 // Une personne seule : hors des murs, personne à `alone` cases, jamais le dernier ouvrier ni une figure nommée.
 function lone(k){
  const{g,r}=k,near=C.TILE*r.alone,others=[...g.units.filter(u=>!u.dead&&u.health>0&&!u.regionAbsent),...(g.frontier?.active?.()?[]:[g.player])];
  return E.spare(g,'worker').find(u=>g.factions217.outside(u)&&!others.some(o=>o!==u&&Math.hypot(o.x-u.x,o.y-u.y)<=near))||null;
 }
 A.define({id:'tablee',name:'La Tablée',tag:'LA TABLÉE',color:'#d3a07a',armed:true,uses:/^auberge(?! de jeunesse)|^ferme-auberge|^g[îi]te|^maison d.h[ôo]tes/i,
  initial:()=>({...E.arms(),clues:0,known:false,ate:false,broken:false,at:0,next:0,traded:0}),
  valid:(s,r)=>E.valid(s,r)&&!s.rallied&&!s.entente&&s.clues<=r.knownAt&&s.known===(s.clues===r.knownAt)&&!(s.broken&&!s.known),
  meet(s,wave){s.at=wave;s.next=wave+C.Factions219Rules.tablee.everyWaves;},fate:E.fate,
  tick(k){
   const{g,s,r,wave}=k;if(s.destroyed)return false;
   let changed=false;
   if(wave>=s.next){
    const u=lone(k);s.next=wave+(s.broken?r.brokenWaves:r.everyWaves);changed=true;
    if(u){E.depart(g,u);if(Number.isFinite(g.stats?.unitsLost))g.stats.unitsLost++;k.say('gone','danger');clue(k);}
   }
   if(!s.known&&wave>=s.at+r.clueWaves){clue(k);changed=true;}
   return changed;
  },
  offer(k){
   const{s,r}=k;
   if(s.destroyed)return'La table n’est plus dressée.';
   if(s.war)return'Ils tirent sur qui approche. Une trêve se demande au dépôt.';
   if(s.broken)return'Plus aucun échange. Ne laissez personne seul hors des murs.';
   return s.known?'D-17 sait. Cesser de traiter se décide au dépôt ; le reste, sur place.':'De la viande fumée : '+k.bag(r.meat)+' contre '+k.bag(r.cost)+'. Ils demandent toujours qui voyage seul.';
  },
  actions(k){
   const{g,s,r}=k;if(s.destroyed)return[];
   const list=[];
   if(!s.known&&!s.war)list.push(k.deal({id:'meat',label:'Échanger avec La Tablée',description:k.bag(r.cost)+' contre '+k.bag(r.meat)+' de viande fumée. L’équipe reste le temps d’un repas.',cost:r.cost,get:r.meat,why:()=>s.traded===k.wave?'Un échange par vague.':'',note:'La relation progresse.',
    done(){k.credit(r.meat);s.ate=true;s.traded=k.wave;k.shift(1);g.notify?.('La Tablée a livré '+k.bag(r.meat)+'.','good');clue(k);}}));
   if(s.known&&!s.broken)list.push(k.deal({id:'break',label:'Ne plus traiter avec La Tablée',description:'Plus d’échange. L’équipe ne dit plus qui sort ni quand : les disparitions s’espacent, sans cesser.',cost:{},note:'Décidé au dépôt.',done(){s.broken=true;s.rep=0;s.next=k.wave+r.brokenWaves;k.say('broken');}}));
   if(s.war)list.push(E.TRUCE(k));
   return s.known||s.war?[...list,...E.field(k)]:list;
  },
  glyph(c,x,y){c.beginPath();c.moveTo(x-10,y-10);c.lineTo(x+10,y-10);c.moveTo(x-7,y-10);c.lineTo(x-7,y-2);c.moveTo(x+7,y-10);c.lineTo(x+7,y-2);c.stroke();c.beginPath();c.arc(x,y-14,3,Math.PI,0);c.stroke();}
 });
})(globalThis);
