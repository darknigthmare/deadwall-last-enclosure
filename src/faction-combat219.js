/* Combat au sol contre des vivants (docs/GAME_BIBLE.md §4.5) : rare, bref, coûteux. Deux situations seulement : l'assaut d'un
   repaire, décidé par le joueur sur place, et le tir d'une faction hostile sur qui approche de son lieu, après sommation.
   - Aucun tirage : un tireur vise, fige sa ligne, tire. Qui reste immobile à découvert est touché, qui court de côté ne l'est pas.
   - Mêmes points de vie des deux côtés, ceux d'un fusilier. Peu d'adversaires, à l'angle des murs ; décimés, ils se replient.
   - Prix : munitions, section de D-17, bruit (hordes régionales qui obliquent, signature de la cité), et des morts dont une part
     se relève selon la règle ordinaire des dépouilles (`DeadwallUnitRemains218.fate`).
   - Toujours une issue sans tir : s'éloigner, payer, demander une trêve. Jamais un assaut contre une enceinte.
   Les tireurs ne sont pas sauvegardés : la reprise rompt le contact, la section rentre, les morts restent morts.
   Une campagne commencée avant cette règle n'en a pas ; l'activation volontaire des voisins (factions219) l'ouvre aussi. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),A=need('DeadwallFactions219','./factions219.js'),G=need('DeadwallFrontierGeometry','./frontier-geometry.js'),U=need('DeadwallUnitRemains218','./unit-remains218.js'),Survey=need('DeadwallFrontierSurvey','./frontier-survey.js');
 const F=C.Factions219Rules,R=C.FactionCombat219Rules,S=C.SuccessionRules,T=C.FrontierTacticsRules,TEXT=A.TEXTS.combat,HP=C.SURVIVORS.soldier.health,MAX=1e6;
 const KEYS=['version','active','noise','serial','men','bodies'],BODY=['id','x','y','age','hp'];
 const POOL=C.Factions219Rules.pool,initial=()=>({version:1,active:false,noise:0,serial:1,men:0,bodies:[]}),fresh=()=>({...initial(),active:true});
 const int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max,exact=(o,keys)=>Boolean(o)&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Affrontements 219 invalides.');},real=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=max;
  // `crew` : factions d'où viennent les ralliés de la section dehors. Clé facultative, absente sans rallié.
  const crew=raw?.crew,keys=crew===undefined?KEYS:[...KEYS,'crew'];
  if(!exact(raw,keys)||raw.version!==1||typeof raw.active!=='boolean'||!int(raw.noise,0,MAX+R.noiseWaves)||!int(raw.serial,1,MAX)||!int(raw.men,0,R.section.men)||!Array.isArray(raw.bodies)||raw.bodies.length>R.bodies)bad();
  let last=0;
  const bodies=raw.bodies.map(b=>{if(!exact(b,BODY)||!int(b.id,last+1,raw.serial-1)||!real(b.x,1e9)||!real(b.y,1e9)||!real(b.age,S.reanimationMax)||b.age<0||!real(b.hp,S.health)||b.hp<0)bad();last=b.id;return{id:b.id,x:b.x,y:b.y,age:b.age,hp:b.hp};});
  if(crew!==undefined&&(!Array.isArray(crew)||!crew.length||crew.length>raw.men||crew.some(id=>!POOL.includes(id))))bad();
  if(!raw.active&&(raw.noise||raw.men||bodies.length||raw.serial!==1))bad();
  return{version:1,active:raw.active,noise:raw.noise,serial:raw.serial,men:raw.men,bodies,...(crew?{crew:[...crew]}:{})};
 }
 // --- Champs, règles et actes communs aux factions armées, repris par chaque fichier faction-*219.js. ---
 const arms=()=>({war:false,down:0,destroyed:false,rallied:false,entente:0,asked:false});
 const valid=(s,r)=>s.down<=r.people&&!(s.destroyed&&(s.rallied||s.down<r.people||s.war))&&!(s.rallied&&s.war)&&!(s.asked&&(!s.entente||s.rallied||s.destroyed))&&(!s.entente||s.rep>=F.ententeAt&&!s.war);
 const fate=s=>s.destroyed?'destroyed':s.rallied?'rallied':'free',ended=s=>s.destroyed||s.rallied;
 // L'Entente se tient dans la durée ; la faction demande alors à entrer. Une Entente rompue efface la demande.
 function bond(k,ready=true){
  const{s,r}=k;
  if(s.rep<F.ententeAt){if(!s.entente)return false;s.entente=0;s.asked=false;return true;}
  if(!s.entente){s.entente=k.wave;return true;}
  if(s.asked||!ready||k.wave<s.entente+r.askAfter)return false;
  s.asked=true;k.say('asked','good');return true;
 }
 // La relation baisse d'un cran ; au plus bas, une faction qui a des tireurs ouvre le feu sur qui approche de son lieu.
 const cool=k=>{k.shift(-1);if(k.r.people&&!k.s.war&&k.s.rep<=F.hostileAt){k.s.war=true;k.say('hostile','danger');}};
 // Personnes qui peuvent quitter D-17 : les dernières arrivées, jamais une figure nommée, un homme affecté ou le dernier ouvrier.
 const alive=u=>u&&!u.dead&&u.health>0;
 const spare=(g,kind)=>{const list=g.units.filter(u=>alive(u)&&u.kind===kind&&!u.regionAbsent);return kind==='worker'&&list.length<2?[]:list.filter(u=>!g.citizens218?.isFigure?.(u.id)&&!g.cityWater215?.assigned?.(u)).sort((a,b)=>(a.carry||0)-(b.carry||0)||b.id-a.id);};
 const depart=(g,u)=>{g.units=g.units.filter(o=>o!==u);g.refreshMetrics?.(true);};
 const many=(n,one,more)=>n+' '+(n>1?more:one),whom=r=>r.rally.kind==='soldier'?many(r.rally.members,'fusilier','fusiliers'):many(r.rally.members,'ouvrier','ouvriers');
 const RALLY=(k,why)=>k.deal({id:'rally',label:'Accueillir '+k.name+' à D-17',description:whom(k.r)+' de plus, contre '+k.bag(k.r.rally.cost)+' et '+k.r.rally.members+' logements. Leur lieu garde la route de son côté. Définitif.',cost:k.r.rally.cost,note:'Ils l’ont demandé.',
  why:()=>why?.()||(k.g.cityLaws219?.closed?.()?k.g.cityLaws219.CLOSED:k.g.population+k.r.rally.members>k.g.housing?'Logements insuffisants : '+k.r.rally.members+' places libres requises.':k.g.factions217.places(k.r.rally.members)?'':'Aucune place libre près du dépôt pour les accueillir.'),
  done(){k.g.factions217.welcome(k.r.rally.kind,k.r.rally.members,false,k.id);Object.assign(k.s,{rallied:true,asked:false,entente:0});k.g.refreshMetrics?.(true);k.say('home','good');}});
 const TRUCE=k=>k.deal({id:'truce',label:'Demander une trêve : '+k.name,description:'Coût : '+k.bag(F.truce)+'. Ils ne tirent plus les premiers. Les morts des deux côtés restent au registre.',cost:F.truce,note:'Une issue sans tir.',
  done(){k.s.war=false;k.s.rep=Math.max(k.r.rep[0],-1);k.g.notify?.(TEXT.truce.replace('{qui}',k.name));}});
 // Actes sur place, en sortie : assaut, puis lieu vidé une fois la défense tombée ou partie.
 function field(k){
  const E=k.g.factionCombat219;if(!E?.active()||ended(k.s))return[];
  const act=(id,label,description,quote,run)=>{const q=quote();return{id:k.id+'-'+id,label,description,disabled:!q.ok,reason:q.reason||'Définitif.',run(){const now=quote();return now.ok?run():now;}};};
  if(k.s.down>=k.r.people&&k.r.people)return[act('take','Vider le lieu : '+k.name,'Le stock restant rentre au dépôt : '+k.bag(k.r.cache)+'. Ils ne reviendront pas, ni ce qu’ils apportaient.',()=>E.takeQuote(k),()=>E.take(k))];
  if(!k.r.people||!k.g.frontier?.active?.()&&!k.s.war)return[];
  return[act('assault','Donner l’assaut : '+k.name,'Section de '+R.section.men+' fusiliers et '+k.bag(R.section.cost)+' pris à D-17. Au plus '+(k.r.people-k.s.down)+' défenseurs, à couvert. Le bruit attire les migrations et la cité s’entend de plus loin pendant '+R.noiseWaves+' vagues. Une part des morts se relève.',()=>E.assaultQuote(k),()=>E.assault(k))];
 }
 function install(g,doc){
  if(g.factionCombat219)return g.factionCombat219;if(!g.factions219||!g.succession133||!g.worldEvolution)throw Error('Installer les voisins et la succession avant les affrontements.');
  let state=initial(),fight=null,warned=new Map(),clock=0,walkers=new Map();
  const B=g.factions217,active=()=>state.active,wave=()=>g.wave||0,world=()=>g.frontier.world(),seed=()=>g.world?.seed??0;
  const position=()=>{const f=g.frontier?.position?.();return f?.active?f:null;},far=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const tell=(name,k,tone,vars={})=>g.notify?.(TEXT[name].replace(/\{(\w+)\}/g,(m,key)=>({qui:k?.name,...vars})[key]??m),tone);
  const squad=()=>spare(g,'soldier').slice(0,R.section.men);
  function onSite(k){
   const f=position(),p=k.place&&world().site(k.place.id);
   if(!f||f.z!==0||!p||far(p,f)>R.reach+Math.hypot(p.w,p.h)/2)return{ok:false,reason:'Cela se décide en sortie, devant le lieu.'};
   if(f.car?.driving)return{ok:false,reason:'Descendez du véhicule.'};
   if(fight)return{ok:false,reason:'L’affrontement est en cours.'};
   return g.expansions.canAct()?{ok:true}:{ok:false,reason:'Pas maintenant.'};
  }
  function assaultQuote(k){
   const q=onSite(k);if(!q.ok)return q;
   if(state.men)return{ok:false,reason:'La section précédente n’est pas encore rentrée.'};
   if(g.phase!=='calm')return{ok:false,reason:'D-17 garde ses fusiliers tant que la nuit n’est pas passée.'};
   if(squad().length<R.section.men)return{ok:false,reason:'Il faut '+R.section.men+' fusiliers disponibles à D-17 (hors figures nommées et hommes affectés).'};
   return C.canAfford(g.resources,R.section.cost)?{ok:true}:{ok:false,reason:'Stock insuffisant : '+k.bag(R.section.cost)+' pour la section.'};
  }
  const takeQuote=k=>{const q=onSite(k);return!q.ok||B.room(k.r.cache)?q:{ok:false,reason:'Le dépôt n’a pas la place : '+k.bag(k.r.cache)+'.'};};
  const blocked=(x,y)=>world().blocked(x,y,T.enemyRadius,0,null)||Boolean(g.worldEvolution.districtBlocked?.(x,y,T.enemyRadius));
  const line=(a,b)=>world().line(a,b,0,b.inside??null,null,.015);
  // Couverts : à chaque angle du bâtiment, une place derrière le mur et une place d'où tirer. Lus sur l'emprise, sans rien écrire.
  function covers(p){
   const out=[];
   for(const[cx,sx]of[[0,-1],[p.w,1]])for(const[cy,sy]of[[0,-1],[p.h,1]])
    for(const[hide,peek]of[[[cx+sx*.8,cy-sy*1.8],[cx+sx*.8,cy+sy*1.2]],[[cx-sx*1.8,cy+sy*.8],[cx+sx*1.2,cy+sy*.8]]]){
     const a=G.global(p,...hide),b=G.global(p,...peek);if(!blocked(a.x,a.y)&&!blocked(b.x,b.y))out.push({hide:a,peek:b});
    }
   return out;
  }
  function posts(p){
   const list=covers(p),r=Math.hypot(p.w,p.h)/2+2;
   if(!list.length)for(let i=0;i<16;i++){const q={x:p.x+Math.cos(i*Math.PI/8)*r,y:p.y+Math.sin(i*Math.PI/8)*r};if(!blocked(q.x,q.y))list.push({hide:q,peek:q});}
   return list;
  }
  const sees=(a,b)=>far(a,b)<=R.range&&line(a,b);
  const person=(side,i,x,y)=>({id:'vivant:'+side+':'+i,side,x,y,z:0,a:0,hp:HP,cool:.4*i,aim:0,shot:null,cover:null,wait:0,mode:'idle',ttl:0,gx:x,gy:y});
  function start(k,men){
   const p=world().site(k.place.id),f=position(),list=posts(p);
   // Sans section, personne ne tire sur un Commandant qu'aucun angle ne voit.
   if(!list.length||!men&&!list.some(c=>sees(c.peek,f)))return false;
   fight={k,p,covers:list,sent:men,men,people:[],lines:[],clock:0,moan:0,quiet:0,push:null};
   for(let i=0;i<k.r.people-k.s.down;i++){const c=list[(G.hash(p.id,'poste219')+i*3)%list.length],e=person('eux',i,c.hide.x,c.hide.y);e.cover=c;fight.people.push(e);}
   for(let i=0,n=0;i<48&&n<men;i++){const a=(f.a||0)+Math.PI+(i%2?1:-1)*Math.ceil(i/2)*.42,d=2+Math.floor(i/12),x=f.x+Math.cos(a)*d,y=f.y+Math.sin(a)*d;if(!blocked(x,y)&&!fight.people.some(e=>Math.hypot(e.x-x,e.y-y)<.7)&&line({x,y},f))fight.people.push(person('nous',n++,x,y));}
   // Des hommes sans place où se tenir attendent en arrière et rentrent avec les autres.
   k.s.war=true;k.s.rep=k.r.rep[0];k.s.entente=0;k.s.asked=false;
   state.noise=wave()+R.noiseWaves-1;g.refreshMetrics?.(true);tell(men?'assault':'ambush',k,'danger');g.save(false);return true;
  }
  function assault(k){
   const q=assaultQuote(k);if(!q.ok)return q;
   const going=new Set(squad()),origins=[...going].map(u=>g.cityLaws219?.from?.(u.id)||null),crew=origins.filter(Boolean);
   if(!start(k,R.section.men))return{ok:false,reason:'Aucun abord praticable pour la section.'};
   C.spend(g.resources,R.section.cost);g.units=g.units.filter(u=>!going.has(u));state.men=R.section.men;
   if(crew.length){state.crew=crew;for(const e of fight.people)if(e.side==='nous')e.from=origins[Number(e.id.split(':')[2])]||null;}
   g.refreshMetrics?.(true);g.save(false);return{ok:true};
  }
  function take(k){
   const got=B.credit(k.r.cache);Object.assign(k.s,{destroyed:true,war:false,asked:false,entente:0});
   g.notify?.(TEXT.taken.replace('{sac}',k.bag(got)).replace('{qui}',k.name),'danger');g.audio?.ui?.();g.save(false);return{ok:true};
  }
  function lay(e){state.bodies.push({id:state.serial++,x:e.x,y:e.y,age:0,hp:0});if(state.bodies.length>R.bodies)walkers.delete(state.bodies.shift().id);}
  // Un rallié tombé quitte la liste des origines ; les autres rentrent avec la leur.
  function leave(from){const i=from?(state.crew||[]).indexOf(from):-1;if(i>=0)state.crew.splice(i,1);if(!state.crew?.length)delete state.crew;}
  function wound(e,amount){
   if(e.hp<=0)return;fight.quiet=0;e.hp-=amount;e.aim=0;if(e.hp>0)return;
   e.hp=0;lay(e);
   if(e.side==='eux')fight.k.s.down++;else{state.men--;fight.men--;leave(e.from);if(g.stats&&Number.isFinite(g.stats.unitsLost))g.stats.unitsLost++;}
  }
  function noise(at){fight.quiet=0;const p={x:at.x,y:at.y,z:0,inside:null};g.frontier.signalAt?.(p,T.shotNoise.rifle);if(fight.moan<=0){fight.moan=1;g.worldEvolution.hear(p,R.alarm);}}
  function end(name){const{k,sent}=fight;fight=null;warned.delete(k.id);tell(name,k,name==='won'?'good':'normal');if(sent&&!state.men)tell('none',null,'danger');g.save(false);}
  const walk=(e,goal,dt,speed)=>{e.mode='investigate';e.ttl=5;if(e.gx!==goal.x||e.gy!==goal.y){e.gx=goal.x;e.gy=goal.y;e.path=null;e.repath=0;}
   // Cible lointaine donnée à la marche commune : elle suit le but, sans poursuite.
   Survey.step(world(),e,{x:e.x+1e4,y:e.y,z:0,quiet:true},dt,{...T,enemySpeed:speed},fight.budget,blocked);};
  function fire(e,target,damage){
   const d=far(e,target);e.a=Math.atan2(target.y-e.y,target.x-e.x);fight.lines.push({x:e.x,y:e.y,tx:target.x,ty:target.y,left:.12});noise(e);g.audio?.shot?.('rifle');
   if(damage)wound(target,damage);return d;
  }
  // Un défenseur vise le plus atteint des corps qu'il voit : attend à couvert, sort viser, fige sa ligne, tire, rentre. Le coup suit la ligne figée, pas la cible.
  function defend(e,dt,f,targets,fleeing){
   e.cool=Math.max(0,e.cool-dt);
   if(fleeing){const a=Math.atan2(e.y-f.y,e.x-f.x);walk(e,{x:e.x+Math.cos(a)*12,y:e.y+Math.sin(a)*12},dt,R.speed*1.4);return;}
   const seen=targets.filter(t=>far(e,t)<=R.range&&line(e,t)).sort((a,b)=>a.hp-b.hp||far(e,a)-far(e,b))[0];
   if(e.aim>0){
    e.aim-=dt;const t=e.target=e.target.commander?targets.find(q=>q.commander)||e.target:e.target;
    if(!e.shot){if(t.hp<=0||!line(e,t)){e.aim=0;return;}e.a=Math.atan2(t.y-e.y,t.x-e.x);if(e.aim<=R.lock)e.shot={x:t.x,y:t.y};}
    if(e.aim>0)return;
    const at=e.shot,length=far(e,at)||1,ux=(at.x-e.x)/length,uy=(at.y-e.y)/length;e.shot=null;e.cool=R.rest;
    // Premier corps touché le long de la ligne ; un mur l'arrête.
    const hit=targets.filter(q=>{const dx=q.x-e.x,dy=q.y-e.y,along=dx*ux+dy*uy;return q.hp>0&&along>0&&along<=R.range&&Math.abs(dx*uy-dy*ux)<=R.hitRadius&&line(e,q);}).sort((a,b)=>far(e,a)-far(e,b))[0];
    fire(e,hit||at,0);if(hit?.commander)g.frontier.damage(R.commander);else if(hit)wound(hit,R.damage);
    return;
   }
   if(e.cool===0&&seen){e.aim=R.aim;e.shot=null;e.target=seen;return;}
   const goal=e.cool>.5?e.cover.hide:e.cover.peek;walk(e,goal,dt,R.speed);
   // Angle devenu inutile : au bout de quelques secondes sans cible, il rejoint l'angle libre le plus proche qui en voit une.
   e.wait=seen?0:e.wait+dt;
   if(e.wait>4){e.wait=0;const taken=new Set(fight.people.filter(o=>o!==e&&o.hp>0&&o.cover).map(o=>o.cover)),next=fight.covers.filter(c=>!taken.has(c)&&targets.some(t=>far(c.peek,t)<=R.range&&line(c.peek,t))).sort((a,b)=>far(e,a.hide)-far(e,b.hide))[0];if(next)e.cover=next;}
  }
  // Angle de tir le plus proche de l'homme sur le défenseur le plus proche de lui : anneaux autour de la cible, relus toutes les 2 s.
  function angle(e,foes){
   for(const t of [...foes].sort((a,b)=>far(e,a)-far(e,b)).slice(0,2)){
    let best=null;for(const r of R.flankStep)for(let i=0;i<12;i++){const q={x:t.x+Math.cos(i*Math.PI/6)*r,y:t.y+Math.sin(i*Math.PI/6)*r};if((!best||far(e,q)<far(e,best))&&!blocked(q.x,q.y)&&line(q,t))best=q;}
    if(best)return best;
   }
   return null;
  }
  function support(e,i,dt,f,foes){
   e.cool=Math.max(0,e.cool-dt);
   const t=foes.filter(q=>far(e,q)<=R.allyRange&&line(e,q)).sort((a,b)=>far(e,a)-far(e,b))[0];
   if(t){e.a=Math.atan2(t.y-e.y,t.x-e.x);if(e.cool===0){e.cool=R.allyRest;fire(e,t,R.allyDamage);}return;}
   // Section lancée vers un angle : elle s'y tient tant que le Commandant ne l'emmène pas ailleurs.
   if(fight.push){e.wait-=dt;if(e.wait<=0){e.wait=2;e.post=angle(e,foes);}if(e.post){walk(e,e.post,dt,R.speed*1.2);return;}}
   const a=(f.a||0)+Math.PI+(i-1.5)*.7,goal={x:f.x+Math.cos(a)*3,y:f.y+Math.sin(a)*3};walk(e,blocked(goal.x,goal.y)?{x:f.x,y:f.y}:goal,dt,R.speed*1.2);
  }
  function step(dt,f){
   fight.clock+=dt;fight.moan-=dt;fight.quiet+=dt;fight.budget={left:T.pathBudget};
   for(const l of fight.lines)l.left-=dt;fight.lines=fight.lines.filter(l=>l.left>0);
   if(far(fight.p,f)>R.leave){end('left');return;}
   const me={commander:true,x:f.x,y:f.y,inside:f.inside,hp:g.player.health},us=fight.people.filter(e=>e.side==='nous'&&e.hp>0),them=fight.people.filter(e=>e.side==='eux'&&e.hp>0);
   const fleeing=them.length<=Math.floor(k0().people*R.fallback)&&fight.k.s.down>0,targets=(f.z===0?[me]:[]).concat(us);
   if(fight.push&&far(fight.push,f)>12){fight.push=null;fight.quiet=0;}
   if(!fight.push&&us.length&&fight.quiet>=R.flank){fight.push={x:f.x,y:f.y};tell('flank',fight.k,'normal');}
   for(const e of them){defend(e,dt,f,targets,fleeing);if(!fight||!g.frontier.active())return;}
   us.forEach((e,i)=>support(e,i,dt,f,them));
   // Repli : hors de vue ou assez loin, ils sont partis pour de bon.
   if(fleeing)for(const e of them)if(e.hp>0&&(far(e,fight.p)>R.gone||far(e,f)>12&&!line(e,f)||fight.quiet>=R.flank)){e.hp=0;fight.k.s.down++;}
   if(!fight.people.some(e=>e.side==='eux'&&e.hp>0))end('won');
   else if(fight.quiet>=R.stale)end(us.length?'stale':'left');
  }
  const k0=()=>fight.k.r;
  // Dépouilles du combat : règle ordinaire, sort tiré du même hachage, sous un sel propre aux morts de la région.
  function bodies(dt,f){
   for(const b of [...state.bodies]){
    if(b.hp<=0){
     const sort=U.fate(seed()+':vivants',b.id),age=b.age;b.age=Math.min(S.reanimationMax,age+dt);
     if(sort.rises&&age<sort.at&&b.age>=sort.at){b.hp=S.health;if(f&&far(b,f)<60)tell('risen',null,'danger');}
     else if(b.age>=S.reanimationMax)state.bodies.splice(state.bodies.indexOf(b),1);
     continue;
    }
    if(!f||f.z!==0||far(b,f)>100)continue;
    let e=walkers.get(b.id);if(!e){e={id:'fallen:v'+b.id,poi:null,z:0,x:b.x,y:b.y,a:0,cool:0,mode:'chase',ttl:5,gx:f.x,gy:f.y};walkers.set(b.id,e);}
    Survey.step(world(),e,f,dt,T,{left:1},blocked);b.x=e.x;b.y=e.y;
    if(far(e,f)<.9&&e.cool<=0&&line(e,f)){g.frontier.damage(S.damage);e.cool=S.attackInterval;}
   }
  }
  // Section au retour : elle rentre au dépôt dès que le contact est rompu.
  function homecoming(){
   if(fight||!state.men)return;const n=state.men;if(!B.welcome('soldier',n,true,state.crew||null))return;
   state.men=0;delete state.crew;tell('back',null,'good',{n,total:R.section.men});g.save(false);
  }
  function update(dt){
   if(!active()||!(dt>0)||g.state!=='playing'||g.paused||g.gameOver||g.activeOverlay)return;
   dt=Math.min(dt,.1);const f=position();
   if(fight&&(!f||g.player.dead))end('left');
   if(fight)step(dt,f);
   bodies(dt,position());homecoming();
   if(state.noise&&wave()>state.noise){state.noise=0;g.refreshMetrics?.(true);g.save(false);}
   clock-=dt;if(clock>0||fight)return;clock=.25;
   // Faction hostile : sommation, puis tir. Rebrousser chemin suffit.
   if(f&&f.z===0)for(const k of g.factions219.armed()){
    if(!k.s.war||k.s.down>=k.r.people||!k.place)continue;const d=far(k.place,f);
    if(d>R.leave)warned.delete(k.id);else if(d<=R.warn&&!warned.has(k.id)){warned.set(k.id,g.elapsed);tell('warning',k,'danger');}
    // Une reprise tout près du lieu laisse aussi le temps de reculer.
    else if(d<=R.engage&&g.elapsed-warned.get(k.id)>=R.grace){start(k,0);break;}
   }
  }
  const step0=g.update;g.update=function(dt,...rest){const result=step0.call(this,dt,...rest);update(dt);return result;};
  const metrics=g.refreshMetrics;g.refreshMetrics=function(...args){const result=metrics.apply(this,args);if(active()&&state.noise&&wave()<=state.noise)this.signature+=R.signature;return result;};
  // Vivants hostiles et morts relevés passent par les contacts et les coups déjà lus partout en région (tir, mêlée, fouille, soins, carte).
  const contacts=()=>!active()||!g.frontier.active()?[]:(fight?fight.people.filter(e=>e.side==='eux'&&e.hp>0).map(e=>({id:e.id,fallen:e.id,living:true,poi:null,z:0,x:e.x,y:e.y,a:e.a,hp:e.hp})):[]).concat(state.bodies.filter(b=>b.hp>0).map(b=>({id:'fallen:v'+b.id,fallen:'v'+b.id,poi:null,z:0,x:b.x,y:b.y,a:0,hp:b.hp})));
  function hit(x,y,damage,z,inside,id=null){
   if(!active()||z!==0||!Number.isFinite(damage)||damage<=0)return false;
   const c=contacts().find(e=>(id===null||e.id===id)&&Math.hypot(e.x-x,e.y-y)<.4);if(!c)return false;
   if(c.living)wound(fight.people.find(e=>e.id===c.id),damage);
   else{const b=state.bodies.find(e=>'fallen:v'+e.id===c.id);b.hp-=damage;if(b.hp<=0){state.bodies.splice(state.bodies.indexOf(b),1);walkers.delete(b.id);g.stats.kills++;}}
   return true;
  }
  // --- Présentation : lit l'état, ne modifie rien. ---
  const actor=(c,e,kind)=>{c.save();c.scale(1/32,1/32);const done=g.art?.drawActor?.(c,{id:G.hash(e.id),visualIdentity:e.id,visualActionOwner159:'region:'+e.id,x:e.x*32,y:e.y*32,facing:e.a||0,health:e.hp,maxHealth:HP,visualUpright:true},kind,g.elapsed,!!g.settings?.reducedMotion,false);c.restore();
   if(!done){c.fillStyle=kind==='walker'?'#817766':'#8fb39a';c.beginPath();c.arc(e.x,e.y,.34,0,Math.PI*2);c.fill();}};
  function drawPerson(c,e){
   actor(c,e,'soldier');
   if(e.side==='nous'){c.strokeStyle='#afe1cf';c.lineWidth=.06;c.beginPath();c.arc(e.x,e.y,.5,0,Math.PI*2);c.stroke();return;}
   c.strokeStyle='#e09a6e';c.lineWidth=.06;c.beginPath();c.arc(e.x,e.y,.5,0,Math.PI*2);c.stroke();
  }
  // Ligne de visée, claire quand elle est figée : visible même si le tireur est hors de l'écran, puisqu'elle sert à l'éviter.
  function drawAim(c,e){const t=e.shot||e.target;c.strokeStyle=e.shot?'rgba(246,206,160,.95)':'rgba(224,154,110,.5)';c.lineWidth=e.shot?.09:.05;c.beginPath();c.moveTo(e.x,e.y);c.lineTo(t.x,t.y);c.stroke();}
  function entries(v,view){
   if(!active()||v?.z!==0)return[];
   const shown=e=>(!view||e.x>view.l-2&&e.x<view.r+2&&e.y>view.t-2&&e.y<view.b+2)&&(root.DeadwallFrontierArt?.visiblePoint?.(g,{...e,z:0},v)??true),out=[];
   const add=(kind,e,draw)=>{if(shown(e))out.push({kind,id:String(e.id),x:e.x,y:e.y,depth:e.y,draw});};
   for(const b of state.bodies)if(b.hp>0)add('infected',{...b,id:'fallen:v'+b.id},c=>actor(c,{...b,id:'fallen:v'+b.id,a:walkers.get(b.id)?.a},'walker'));else add('remains',{...b,id:'corps:v'+b.id},c=>{c.save();c.translate(b.x,b.y);c.scale(1/32,1/32);U.paint(c,{id:b.id,x:0,y:0,kind:'soldier'},seed());c.restore();});
   if(fight){for(const e of fight.people)if(e.hp>0&&(e.side==='nous'||g.frontier.visibleEnemy(e)))add('companion',e,c=>drawPerson(c,e));
    for(const e of fight.people)if(e.hp>0&&e.aim>0&&e.target)out.push({kind:'companion',id:'visee:'+e.id,x:e.target.x,y:e.target.y,depth:e.target.y,draw:c=>drawAim(c,e)});
    for(const l of fight.lines)add('companion',{id:'trait',x:l.x,y:l.y},c=>{c.strokeStyle='#f4d798';c.lineWidth=.05;c.beginPath();c.moveTo(l.x,l.y);c.lineTo(l.tx,l.ty);c.stroke();});}
   return out;
  }
  const old=g.succession133;
  g.succession133=Object.freeze({...old,contacts:()=>[...old.contacts(),...contacts()],hit:(...a)=>old.hit(...a)||hit(...a),depthEntries:(domain,v,view)=>domain==='region'?[...old.depthEntries(domain,v,view),...entries(v,view)]:old.depthEntries(domain,v,view)});
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant cette règle : aucun vivant ne tire sur D-17.',rows:[{label:'Affrontements',value:'Sans objet.'}]};
   const hostile=g.factions219.armed().filter(k=>k.s.war&&k.s.down<k.r.people).map(k=>k.name);
   return{summary:'Contre des vivants, un combat est bref et se paie trois fois : munitions, bruit, morts. Il n’est jamais nécessaire.',rows:[
    {label:'Factions qui tirent',value:hostile.length?hostile.join(', ')+' : à moins de '+R.engage+' m de leur lieu, après sommation à '+R.warn+' m. Faire demi-tour suffit.':'Aucune.'},
    {label:'Section dehors',value:fight?.men?many(fight.men,'fusilier engagé','fusiliers engagés')+'.':state.men?many(state.men,'fusilier rentre','fusiliers rentrent')+' à D-17.':'Aucune.'},
    {label:'Morts sur place',value:state.bodies.length?many(state.bodies.length,'corps','corps')+'. Une part se relève, comme en cité.':'Aucun corps suivi.'},
    {label:'Bruit',value:state.noise?'La cité s’entend de plus loin jusqu’à la fin de la vague '+state.noise+' (+'+R.signature+' de signature).':'Aucun tir récent.'},
    {label:'Sous le feu',value:'Un tireur vise, puis tire droit. Courez de côté, passez derrière un mur, contournez les angles. À '+R.leave+' m, le contact est rompu.'}]};
  }
  const forget=()=>{fight=null;warned=new Map();walkers=new Map();clock=0;};
  const view=()=>fight?{id:fight.k.id,men:fight.men,people:fight.people.map(e=>({id:e.id,side:e.side,x:e.x,y:e.y,a:e.a||0,hp:e.hp,max:HP,aiming:e.aim>0,...(e.aim>0&&e.target?{at:{x:(e.shot||e.target).x,y:(e.shot||e.target).y,fixed:Boolean(e.shot)}}:{})})),lines:fight.lines.map(l=>({x:l.x,y:l.y,tx:l.tx,ty:l.ty})),clock:fight.clock}:null;
  const api=Object.freeze({active,activate:()=>{if(active())return false;state=fresh();forget();return true;},onSite,assaultQuote,assault,takeQuote,take,update,contacts,hit,entries,view,men:()=>state.men,bodies:()=>state.bodies.map(b=>({...b})),overview,actions:()=>[],snapshot:()=>validate(state)});g.factionCombat219=api;
  g.expansions.register({id:'factionCombat219',title:'Affrontements',overview,actions:api.actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({initial,fresh,validate,arms,valid,fate,ended,bond,cool,spare,depart,RALLY,TRUCE,field,install});root.DeadwallFactionCombat219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL,root.document);
})(globalThis);
