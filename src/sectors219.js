/* Secteurs perdus, sacrifiés et repris (docs/GAME_BIBLE.md §8.3), pour les NOUVELLES campagnes.
   Un secteur est la zone d'un district : une enceinte fermée moins l'enceinte intérieure (src/districts.js). L'enceinte
   intérieure (rang 1) garde le centre : elle peut être contestée, jamais « perdue » par cette règle.
   - Une enceinte percée garde son rang : le relevé est refait avec ses brèches (src/fallback-order.js) tenues pour bouchées.
   - Perte : assez d'infectés dans le secteur, plus nombreux que ses défenseurs, assez longtemps. Ses bâtiments s'arrêtent,
     ne comptent plus dans les logements ni le stockage, gardent leur signature et se dégradent jusqu'à un plancher.
   - Sacrifice : l'ordre et ses portes appartiennent à src/city-radio217.js ; ce module en tire les conséquences, toujours
     plus douces que celles d'une perte.
   - Une part des infectés entrés stagne dans le secteur et n'empêche pas la fin de l'assaut : elle attend la reconquête.
   - Reconquête : isoler, nettoyer, rétablir, lue sur l'état réel. Les structures reviennent à leur intégrité restante.
   Aucun tirage, aucune unité créée, aucun bâtiment supprimé, aucune horloge autre que le pas de simulation. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),R=C.Sectors219Rules,CHECK_SECONDS=.5,MAX_RANK=8,MAX_ID=0x7ffffffe,MAX_WAVE=1e6;
 const STATES=Object.freeze({held:'tenu',threatened:'menacé',lost:'perdu',contested:'contesté',retaken:'repris'});
 const KEYS=['version','active','losses','night'],LOSS=['rank','wave','chosen','ids'],NIGHT=['wave','lost','retaken'];
 function initial(){return{version:1,active:false,losses:[],night:null};}
 function fresh(){return{...initial(),active:true,shelter:true};}
 const shaped=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Secteurs 219 invalides.');},int=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
  // `shelter` : repli dans l'enceinte choisie, campagnes neuves ; absent, tout le monde rentre au centre comme avant.
  const sheltered=Boolean(raw&&typeof raw==='object'&&Object.hasOwn(raw,'shelter'));
  if(sheltered&&(raw.shelter!==true||raw.active!==true)||!shaped(raw,sheltered?[...KEYS,'shelter']:KEYS)||raw.version!==1||typeof raw.active!=='boolean'||!Array.isArray(raw.losses)||raw.losses.length>=MAX_RANK)bad();
  // Un rang n'est perdu qu'une fois, un bâtiment n'appartient qu'à un secteur perdu.
  const once=(seen,v,min,max)=>{if(!int(v,min,max)||seen.has(v))bad();seen.add(v);return v;};
  const ranks=new Set(),ids=new Set();
  const losses=raw.losses.map(l=>{
   if(!shaped(l,LOSS)||!int(l.wave,0,MAX_WAVE)||typeof l.chosen!=='boolean'||!Array.isArray(l.ids)||!l.ids.length)bad();
   return{rank:once(ranks,l.rank,2,MAX_RANK),wave:l.wave,chosen:l.chosen,ids:l.ids.map(id=>once(ids,id,1,MAX_ID))};
  });
  let night=null;
  if(raw.night!==null){
   const n=raw.night,list=v=>{if(!Array.isArray(v))bad();const seen=new Set();return v.map(r=>once(seen,r,2,MAX_RANK));};
   if(!shaped(n,NIGHT)||!int(n.wave,0,MAX_WAVE))bad();
   night={wave:n.wave,lost:list(n.lost),retaken:list(n.retaken)};
  }
  if(!raw.active&&(losses.length||night))bad();
  return{version:1,active:raw.active,losses,night,...(sheltered?{shelter:true}:{})};
 }
 // Ce que devient un secteur : `chosen` pour un sacrifice, sinon une perte. Fonction pure, pour comparer les deux issues.
 // `share` : part du stockage de la cité tenue par le secteur ; `room` : stockage restant ; `reserve` : réserve du district.
 function outcome({resources,share,room,reserve,morale},chosen){
  const rule=chosen?R.sacrifice:R.loss,kept=1-share*(1-rule.saved),out={};
  for(const k of Object.keys(resources))out[k]=Math.min(room,resources[k]*kept+(chosen?reserve?.[k]||0:0));
  return{resources:out,morale:Math.max(0,morale-rule.morale)};
 }
 const alive=e=>Boolean(e&&!e.dead&&e.health>0),many=(n,one,several)=>n+' '+(n>1?several:one);
 const percent=n=>Math.round(n*100)+' %';
 function install(g,doc=root.document){
  if(g.sectors219)return g.sectors219;if(!g.expansions)throw Error('Installer les opérations avant les secteurs.');
  const D=need('DeadwallDistricts','./districts.js'),F=need('DeadwallFallbackOrder','./fallback-order.js'),T=need('DeadwallTactics','./tactics.js');
  let state=initial(),clock=0,view=Object.freeze([]),plan=null,out=new Map(),lingering=new Map(),walls=new Map(),wide=false;
  const pressure=new Map();
  const index=()=>{out=new Map();for(const l of state.losses)for(const id of l.ids)out.set(id,l);};
  const forget=()=>{clock=0;view=Object.freeze([]);plan=null;lingering=new Map();walls=new Map();wide=false;pressure.clear();index();};
  const active=()=>state.active,playing=()=>active()&&g.state==='playing'&&!g.gameOver&&Boolean(g.world);
  const sieged=()=>g.phase==='warning'||g.phase==='assault',nameOf=rank=>D.ringName(rank),low=rank=>nameOf(rank).toLowerCase();
  const wave=()=>Number.isInteger(g.wave)&&g.wave>=0?Math.min(g.wave,MAX_WAVE):0;
  const lossOf=rank=>state.losses.find(l=>l.rank===rank)||null;

  // ——— Relevé ———
  // Enceintes, brèches tenues pour bouchées : une enceinte percée garde sa zone et son rang jusqu'à sa refermeture.
  function rings(){
   const real=g.districts?.rings?.()||[],gaps=g.fallbackOrder?.breachList?.()||[];
   if(!gaps.length)return real;
   const key=g.world.navigationVersion+':'+gaps.map(b=>b.id).join();
   if(!plan||plan.world!==g.world||plan.key!==key){
    const plugs=gaps.map(({id,of,cells:c})=>({id:-id,type:'breach219',plug:true,of:of??id,gx:c.x,gy:c.y,x:(c.x+c.width/2)*C.TILE,y:(c.y+c.height/2)*C.TILE,health:1,completed:true,def:{wall:true,size:[c.width,c.height]}}));
    plan={world:g.world,key,rings:D.survey(C,T,[...g.world.buildings.values(),...plugs],g.world.terrain217?T.terrainGrid217?.(g.world)||null:null).rings};
   }
   return plan.rings;
  }
  const zoneOf=(list,i)=>e=>list[i].contains(e)&&!list[i-1]?.contains(e);
  const crew=()=>[g.player,...g.units].filter(e=>alive(e)&&!e.regionAbsent);
  const standing=l=>l.ids.map(id=>g.world.buildings.get(id)).filter(alive);
  // Isoler : une enceinte réellement fermée reprend le secteur, par l'un de ses anciens murs ou en contenant tous ses bâtiments.
  function closedAround(l,works){
   const real=g.districts?.rings?.()||[],ids=new Set(l.ids),inner=works.filter(b=>!b.def.wall);
   const ring=real.find(r=>r.works.some(w=>ids.has(w.id)))||inner.length&&real.find(r=>inner.every(r.contains));
   return ring?zoneOf(real,ring.rank-1):null;
  }
  function stepsOf(l,infected){
   if(l.chosen)return g.cityRadio217?.reconquest?.()?.steps||null;
   const around=closedAround(l,standing(l)),inside=around?g.zombies.filter(z=>alive(z)&&around(z)).length:Math.max(1,infected);
   const steps=F.reconquest({breaches:around?0:1,intruders:inside,order:g.fallbackOrder?.status?.().mode||null});
   // Rétablir est une affaire de jour.
   return Object.freeze(steps.map(s=>s.id==='restore'&&s.done&&g.phase!=='calm'?Object.freeze({...s,done:false}):s));
  }
  function survey(){
   const list=rings(),people=crew(),foes=g.zombies.filter(alive),fighting=sieged(),ratio=C.BATTLEFIELD_RULES.fragileWallRatio,next=[];
   // Le rang d'un mur est retenu après sa chute : la brèche est annoncée un instant plus tard.
   for(const ring of list)for(const w of ring.works)walls.set(w.id,ring.rank);
   wide=wide||list.length>1;
   const pans=g.breach217?.districts?.()||[];
   // Seule la ligne la plus extérieure encore tenue est au contact de ce qui approche.
   const exposed=list.reduce((n,r)=>lossOf(r.rank)?n:Math.max(n,r.rank),0);
   const contacts=fighting?(g.fallbackOrder?.sectors?.()||[]).reduce((n,s)=>n+s.contacts,0):0;
   const ranks=[...new Set([...list.map(r=>r.rank),...state.losses.map(l=>l.rank)])].filter(r=>r<=MAX_RANK).sort((a,b)=>a-b);
   for(const rank of ranks){
    const ring=list[rank-1]||null,zone=ring?zoneOf(list,rank-1):()=>false,loss=lossOf(rank);
    const infected=foes.filter(zone),defenders=people.filter(zone).length,breached=ring?ring.works.some(w=>w.plug):Boolean(loss);
    const steps=loss?stepsOf(loss,infected.length):null;
    const fragile=pans.some(p=>p.rank===rank)||Boolean(ring?.works.some(w=>!w.plug&&w.health/w.maxHealth<=ratio));
    // Un secteur perdu devient contesté quand il est isolé et que le jour est revenu : la reconquête a commencé.
    const key=loss?(steps?.[0].done&&!fighting?'contested':'lost')
     :breached||infected.length?'contested':fighting&&(fragile||contacts>0&&rank===exposed)?'threatened'
     :!fighting&&state.night?.retaken.includes(rank)?'retaken':'held';
    next.push({zone,infected,row:Object.freeze({rank,name:nameOf(rank),state:key,label:STATES[key]+(loss?.chosen&&key==='lost'?' par choix':''),lost:Boolean(loss),chosen:Boolean(loss?.chosen),breached,breaches:new Set((ring?.works||[]).filter(w=>w.plug).map(w=>w.of)).size,infected:infected.length,defenders,steps})});
   }
   view=Object.freeze(next.map(n=>n.row));return next;
  }

  // ——— Perte ———
  // Bâtiments du secteur : ceux de sa zone et les murs de son enceinte, jamais ceux de la ligne intérieure ni le centre.
  function worksOf(rank){
   const list=rings(),ring=list[rank-1];if(!ring)return[];
   const zone=zoneOf(list,rank-1),others=new Set(list.filter(r=>r!==ring).flatMap(r=>r.works)),own=new Set(ring.works);
   return[...g.world.buildings.values()].filter(b=>alive(b)&&b.type!=='core'&&!out.has(b.id)&&!others.has(b)&&(own.has(b)||zone(b)));
  }
  const storageOf=works=>works.reduce((n,b)=>n+(b.completed&&b.def.storage||0),0);
  function night(){if(state.night?.wave!==wave())state.night={wave:wave(),lost:[],retaken:[]};return state.night;}
  function facts(works,reserve){const total=Math.max(1,Number(g.storage)||0),stored=Math.min(total,storageOf(works));return{resources:g.resources,share:stored/total,room:Math.max(100,total-stored),reserve,morale:g.morale};}
  // Ce que coûterait le secteur maintenant, perdu (`lost`) ou sacrifié (`given`), stocks et réserve confondus. Lecture seule.
  function forecast(rank){
   if(!playing()||lossOf(rank))return null;
   const list=rings(),ring=list[rank-1];if(!ring)return null;
   const inner=list[rank-2]||null,works=rank>1?worksOf(rank):[],reserve=g.districtCommand219?.reserve?.(rank)||null,base=facts(works,reserve),row=status(rank);
   const cost=chosen=>{const after=outcome(base,chosen),bag={};for(const k of Object.keys(base.resources)){const n=Math.round(base.resources[k]+(reserve?.[k]||0)-after.resources[k]);if(n>0)bag[k]=n;}return Object.freeze({resources:Object.freeze(bag),morale:Math.round(base.morale-after.morale)});};
   const built=works.filter(b=>!b.def.wall),line=inner||ring;
   return Object.freeze({rank,name:ring.name,line:line.name,gates:line.gates.length,moving:crew().filter(e=>!line.contains(e)).length,defenders:row?.defenders||0,infected:row?.infected||0,buildings:built.length,housing:built.reduce((n,b)=>n+(b.completed&&b.def.housing||0),0),
    lost:rank>1?cost(false):null,given:rank>1?cost(true):null});
  }
  // Effets chiffrés des trois décisions sur un pan menacé (src/breach217.js), tels que les règles les appliquent.
  function stakes(rank,id){
   const f=forecast(rank);if(!f)return'';
   const bag=c=>Object.entries(c.resources).map(([k,n])=>n+' '+C.RESOURCE_META[k].label.toLowerCase()).join(', ')||'aucun stock';
   const halted=many(f.buildings,'bâtiment arrêté','bâtiments arrêtés')+', '+many(f.housing,'logement en moins','logements en moins');
   const fold=many(f.moving,'personne se replie','personnes se replient')+' dans '+the(rank>1?rank-1:1)+', puis '+(f.gates?many(f.gates,'porte est verrouillée','portes sont verrouillées'):'aucune porte n’est à verrouiller')+'.';
   if(id==='evacuate')return fold+(f.lost?' Les stocks du secteur restent sur place : s’il tombe, mêmes pertes que « tenir ».':' Le centre est dans cette enceinte : rien d’autre n’est à sauver.');
   if(id==='sacrifice')return f.given?'Secteur perdu aussitôt, jusqu’à sa reconquête. Laissés sur place : '+bag(f.given)+' ; le reste et la réserve sont sauvés. Moral −'+f.given.morale+' au lieu de −'+f.lost.morale+'. '+halted+'. '+fold:'';
   return'Aucun repli : '+many(f.defenders,'défenseur','défenseurs')+', '+many(f.infected,'infecté','infectés')+' dans le secteur.'+(f.lost?' S’il tombe, perdus : '+bag(f.lost)+'. Moral −'+f.lost.morale+'. '+halted+'.':' Derrière ce mur, il ne reste que le centre.');
  }
  function take(rank,chosen){
   if(!playing()||!Number.isInteger(rank)||rank<2||rank>MAX_RANK||lossOf(rank))return false;
   const works=worksOf(rank);if(!works.length)return false;
   const after=outcome(facts(works,g.districtCommand219?.withdraw?.(rank)||null),chosen);
   Object.assign(g.resources,after.resources);g.morale=after.morale;
   state.losses.push({rank,wave:wave(),chosen,ids:works.map(b=>b.id)});index();
   const log=night();if(!log.lost.includes(rank))log.lost.push(rank);log.retaken=log.retaken.filter(r=>r!==rank);
   for(const b of works)b.siegeOffline=true;
   g.refreshMetrics?.(true);survey();
   const rule=chosen?R.sacrifice:R.loss,built=works.filter(b=>!b.def.wall).length;
   g.notify?.(nameOf(rank)+(chosen?' évacuée : '+percent(rule.saved)+' des stocks du secteur et toute sa réserve sauvés.':' perdue : ses stocks et sa réserve sont perdus.')+' '+many(built,'bâtiment arrêté','bâtiments arrêtés')+' jusqu’à la reconquête.','danger');
   g.save?.(false);return true;
  }
  const lose=rank=>take(rank,false);
  // Bâtir dans un secteur perdu ne le contourne pas : l'ouvrage neuf partage son arrêt jusqu'à la reprise. Les murs, eux, servent à isoler.
  function join(){
   let added=false;
   for(const l of state.losses)for(const b of worksOf(l.rank))if(!b.def.wall){l.ids.push(b.id);b.siegeOffline=true;added=true;}
   if(added){index();g.refreshMetrics?.(true);}
  }
  function retake(l){
   const works=standing(l);state.losses=state.losses.filter(x=>x!==l);index();
   if(works.length){
    const log=state.night||night();if(!log.retaken.includes(l.rank))log.retaken.push(l.rank);
    const mean=works.reduce((n,b)=>n+b.health/b.maxHealth,0)/works.length;
    g.notify?.(nameOf(l.rank)+' reprise : '+many(works.length,'structure rendue','structures rendues')+' à leur intégrité restante ('+percent(mean)+' en moyenne).','good');
   }else g.notify?.(nameOf(l.rank)+' : il ne reste rien à reprendre.','normal');
   // Le feu garde son propre arrêt : le siège repose sa marque au pas suivant.
   for(const b of works)b.siegeOffline=false;
   g.refreshMetrics?.(true);g.save?.(false);
  }

  // ——— Stagnation ———
  // Un infecté sur `every` reste dans le secteur perdu, `stay` au plus par secteur, choisi par son identifiant.
  function settle(rows){
   const next=new Map(),people=crew(),leader=g.abominations217?.leader?.()?.id;
   for(const {row,infected}of rows)if(row.lost){
    for(const z of infected.filter(z=>z.id%R.linger.every===0&&z.id!==leader).sort((a,b)=>a.id-b.id).slice(0,R.linger.stay)){
     let prey=null,best=R.linger.wake**2;
     for(const p of people){const d=(p.x-z.x)**2+(p.y-z.y)**2;if(d<best&&g.hostileLineClear(z,p)){best=d;prey=p;}}
     next.set(z,prey);
    }
   }
   lingering=next;
  }
  const lingers=z=>lingering.has(z);
  // Ils ne marchent plus sur le centre et ne frappent plus les murs ; ils vont sur qui s'approche.
  function drift(z,distance){
   const prey=lingering.get(z);if(!alive(prey)||prey.regionAbsent)return;
   const d=Math.hypot(prey.x-z.x,prey.y-z.y);if(!(d>0))return;
   const x=z.x+(prey.x-z.x)/d*Math.min(d,distance),y=z.y+(prey.y-z.y)/d*Math.min(d,distance);
   z.facing=Math.atan2(prey.y-z.y,prey.x-z.x);if(g.hostilePositionClear(z,x,y)){z.x=x;z.y=y;}
  }

  // ——— Suivi ———
  function decay(dt){
   for(const row of view)if(row.state==='lost'){
    const l=lossOf(row.rank),rule=l?.chosen?R.sacrifice:R.loss;if(!l)continue;
    for(const b of standing(l)){const floor=b.maxHealth*rule.floor;if(b.completed&&b.health>floor)b.health=Math.max(floor,b.health-b.maxHealth*rule.decay*dt);}
   }
  }
  function tick(dt){
   if(!playing()||g.paused||!(dt>0)||!Number.isFinite(dt))return;
   decay(dt);clock+=dt;if(clock<CHECK_SECONDS)return;const lapse=clock;clock=0;
   if(sieged())night();
   // Sacrifice ordonné ailleurs (radio, consigne) : ses conséquences ici ; levé par la radio, le secteur est repris.
   // La radio compte les enceintes encore fermées ; ici une enceinte percée garde son rang : l'accord se fait par les portes.
   const given=g.cityRadio217?.sacrificed?.()||null;
   if(given&&!state.losses.some(l=>l.chosen))take(rings().find(r=>r.gates.some(b=>given.gates.includes(b.id)))?.rank||given.ring,true);
   for(const l of [...state.losses])if(!standing(l).length||l.chosen&&!given)retake(l);
   join();let rows=survey();
   for(const {row}of rows){
    if(row.lost||row.rank<2){pressure.delete(row.rank);if(row.lost&&!row.chosen&&row.steps.every(s=>s.done))retake(lossOf(row.rank));continue;}
    const held=row.infected>=R.loss.infected&&row.infected>row.defenders?(pressure.get(row.rank)||0)+lapse:0;
    pressure.set(row.rank,held);if(held>=R.loss.seconds){pressure.delete(row.rank);lose(row.rank);}
   }
   rows=survey();settle(rows);
  }

  // ——— Sacrifice ordonné sur place ———
  function sacrificeQuote(rank){
   if(!active())return{ok:false,reason:'Cette campagne a commencé avant la règle des secteurs.'};
   if((g.tier?.id||0)<R.sacrifice.startAge)return{ok:false,reason:'Le sacrifice s’ordonne à partir de l’âge '+C.tierLabel(R.sacrifice.startAge)+'.'};
   if(lossOf(rank))return{ok:false,reason:'Ce secteur est déjà perdu.'};
   // Une enceinte percée ne se sacrifie plus ; celle de la radio doit être la même que celle-ci.
   if(g.districts?.rings?.()[rank-1]?.works[0]!==rings()[rank-1]?.works[0])return{ok:false,reason:'Une ligne est ouverte : trop tard pour un sacrifice ordonné.'};
   return g.cityRadio217?.sacrificeQuote?.(rank)||{ok:false,reason:'Consignes indisponibles.'};
  }
  function sacrifice(rank){
   const q=sacrificeQuote(rank);if(!q.ok)return q;
   if(!g.cityRadio217.sacrifice(rank))return{ok:false,reason:'L’ordre n’a pas pu être donné.'};
   take(rank,true);return{ok:true};
  }
  const title=s=>s.charAt(0)+s.slice(1).toLowerCase();

  // ——— Lecture ———
  const status=rank=>view.find(r=>r.rank===rank)||null,lost=()=>Object.freeze(view.filter(r=>r.lost));
  const nightly=()=>state.night?Object.freeze({wave:state.night.wave,lost:Object.freeze([...state.night.lost]),retaken:Object.freeze([...state.night.retaken])}):null;
  // Ligne qui reçoit l'assaut : l'enceinte la plus extérieure encore tenue.
  function front(){const row=view.filter(r=>!r.lost).at(-1);return row?Object.freeze({rank:row.rank,name:row.name}):null;}
  const wallRank=id=>walls.get(id)||0;
  // Vrai dès que la cité a eu deux enceintes : une ligne qui vient de tomber compte encore.
  const inUse=()=>active()&&(wide||state.losses.length>0);
  const the=rank=>(/^[eéo]/.test(low(rank))?'l’':'la ')+low(rank);
  const doneText=steps=>steps.map(s=>(s.done?'fait':'à faire')+' : '+s.label.toLowerCase()).join(', ');
  const nightText=n=>'Vague '+n.wave+' : '+(n.lost.length?'perte de '+n.lost.map(the).join(', '):'aucun secteur perdu')+(n.retaken.length?' ; reprise de '+n.retaken.map(the).join(', '):'')+'.';
  // Salubrité du secteur (src/corpse-chain217.js), quand des corps y pèsent.
  const illness=r=>{const t=g.corpseChain217?.sectorText?.(r.rank);return t?' · '+t:'';};
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant la règle des secteurs : l’état des côtés reste un constat. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[{label:'Secteurs',value:'Sans objet.'}]};
   const rows=[{label:'Perte',value:'Dès deux enceintes : '+R.loss.infected+' infectés ou plus dans un secteur, plus nombreux que ses défenseurs, pendant '+R.loss.seconds+' s. Il ne produit plus, ne loge plus, ne stocke plus ; sa signature reste. Ses structures se dégradent jusqu’à '+percent(R.loss.floor)+' au pire, sans disparaître.'},
    {label:'Sacrifice',value:'À partir de l’âge '+C.tierLabel(R.sacrifice.startAge)+', à donner avant la perte : '+percent(R.sacrifice.saved)+' des stocks du secteur et toute sa réserve sauvés, dégradation deux fois plus lente, arrêtée à '+percent(R.sacrifice.floor)+'.'},
    {label:'Reconquête',value:'Isoler : refermer la ligne. Nettoyer : éliminer ceux qui sont restés. Rétablir : au jour, repli levé. Le secteur isolé cesse de se dégrader.'}];
   for(const r of view)rows.push({label:r.name,value:r.label+illness(r)+(r.infected?' · '+many(r.infected,'infecté','infectés'):'')+(r.breached?' · ligne ouverte'+(r.breaches?' : '+many(r.breaches,'brèche','brèches'):''):'')+(r.steps?' · '+doneText(r.steps):'')});
   rows.push({label:'Dernière nuit',value:state.night?nightText(state.night):'Aucun relevé.'});
   const n=state.losses.length;
   return{summary:n?many(n,'secteur perdu','secteurs perdus')+' : à reprendre de jour.':view.length>1?'Tous les secteurs sont à vous.':'Il faut deux enceintes fermées pour avoir un secteur à perdre.',rows};
  }
  function actions(){
   if(!active()||(g.tier?.id||0)<R.sacrifice.startAge)return[];
   return view.filter(r=>r.rank>=2&&!r.lost).map(r=>{const q=sacrificeQuote(r.rank);return{id:'sacrifice-'+r.rank,label:'Sacrifier : '+low(r.rank),
    description:'Tout le monde se replie derrière '+the(r.rank-1)+', verrouillée ensuite ; les portes du secteur restent ouvertes. '+percent(R.sacrifice.saved)+' de ses stocks et sa réserve sont sauvés. Il faudra le reprendre.',disabled:!q.ok,reason:q.reason||'Ordre immédiat.',run:()=>sacrifice(r.rank)};});
  }

  // ——— Branchements ———
  const metrics=g.refreshMetrics;
  if(typeof metrics==='function')g.refreshMetrics=function(...args){
   const result=metrics.apply(this,args);
   if(out.size&&this.world){
    let housing=0,storage=0;for(const id of out.keys()){const b=this.world.buildings.get(id);if(b&&!b.dead&&b.completed){housing+=b.def.housing||0;storage+=b.def.storage||0;}}
    this.housing=Math.max(1,this.housing-housing);this.storage=Math.max(100,this.storage-storage);
   }
   return result;
  };
  const update=g.update;
  if(typeof update==='function')g.update=function(dt,...rest){const result=update.call(this,dt,...rest);tick(dt);return result;};
  // Affichage : posé au premier rafraîchissement, après les sections de repli et de districts du même onglet. Mêmes styles
  // que l'état des côtés (src/fallback-order.js) : une étiquette par district, puis les étapes de reconquête.
  let panel=null,shown='';
  const el=(tag,text,cls)=>{const node=doc.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
  function paint(){
   if(!panel){
    const host=doc?.getElementById?.('commandPanel-enclosure');if(!host)return;
    panel={box:el('section',undefined,'fallback-order'),list:el('ul',undefined,'fallback-sectors'),steps:el('ol',undefined,'fallback-reconquest'),log:el('p',undefined,'fallback-order-state')};
    panel.box.id='sectors219';panel.list.id='sectors219List';panel.steps.id='sectors219Steps';panel.log.id='sectors219Night';panel.box.setAttribute('aria-label','État des districts');
    panel.box.append(el('h3','ÉTAT DES DISTRICTS'),panel.list,panel.steps,panel.log);host.appendChild(panel.box);
   }
   const {box,list,steps,log}=panel;box.hidden=!playing()||!view.length;if(box.hidden)return;
   const key=JSON.stringify([view,state.night,view.map(illness)]);if(key===shown)return;shown=key;
   list.replaceChildren(...view.map(r=>{const chip=el('li',r.name.toUpperCase()+' · '+r.label+illness(r)+(r.breaches?' · '+many(r.breaches,'brèche','brèches'):'')+(r.infected?' · '+many(r.infected,'infecté','infectés'):''));chip.dataset.district=String(r.rank);chip.dataset.state=r.state;return chip;}));
   steps.replaceChildren(...view.filter(r=>r.steps).flatMap(r=>r.steps.map(s=>{const item=el('li',(s.done?'Fait — ':'À faire — ')+r.name+', '+s.label.toLowerCase()+' : '+s.detail+'.');item.dataset.done=String(s.done);return item;})));
   steps.hidden=!state.losses.length;log.textContent=state.night?nightText(state.night):'';log.hidden=!state.night;
  }
  const updateUI=g.updateUI;
  if(typeof updateUI==='function')g.updateUI=function(...args){const result=updateUI.apply(this,args);paint();return result;};
  const api=Object.freeze({active,shelter:()=>state.shelter===true,inUse,rings,status,all:()=>view,lost,night:nightly,front,wallRank,out:b=>out.has(b?.id),lose,forecast,stakes,sacrificeQuote,sacrifice,lingers,drift,tick,overview,actions,snapshot:()=>validate(state)});
  g.sectors219=api;
  g.expansions.register({id:'sectors219',title:'Secteurs perdus et repris',overview,actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);forget();},reset:()=>{state=fresh();forget();}});
  return api;
 }
 const api=Object.freeze({RULES:R,STATES,initial,fresh,validate,outcome,install});root.DeadwallSectors219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL,root.document);
})(globalThis);
