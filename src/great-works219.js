/* Ouvrages de cité (docs/GAME_BIBLE.md §8.4), pour les NOUVELLES campagnes ; une campagne plus ancienne les suit par une
   décision prise au dépôt. Quatre grands ouvrages de plus, bâtis par le même chantier que ceux de src/great-works217.js
   (`yard` : tranches payées, emprise choisie, silhouette). Un ouvrage inachevé n'a aucun effet :
   - Chemin de ronde continu : fusiliers plus rapides de l'alerte à la fin de l'assaut ; la première brèche de la nuit le coupe.
   - Grand dépôt : réserves des districts commandés mises en commun (src/district-command219.js lit `pooled()`) ; s'il perd une
     tranche, toutes ces réserves sont perdues.
   - Pont-levis : la porte la plus proche se ferme à tous, encaisse moins et ne pèse plus comme un point faible.
   - Gare de convois : lot des convois multiplié (src/outposts217.js lit `convoyLot()`) ; signature et attrait plus grands.
   Ouvrage du monde, pour les six ouvrages : pendant l'assaut, les infectés proches d'un ouvrage debout s'en détournent et le
   frappent avec leurs dégâts ordinaires (src/game.js appelle `engage`). À zéro, la tranche la plus haute est détruite.
   Voisinage : la nécropole achevée plafonne le moral selon les logements proches.
   Aucune ressource créée, aucun tirage, aucun bâtiment posé. */
(function(root){'use strict';
 const load=typeof require==='function'?require:null,C=root.DeadwallCore||load?.('./core.js'),W=root.DeadwallGreatWorks217||load?.('./great-works217.js');
 const R=C.GreatWorks219Rules,TILE=C.TILE,A=R.target,M=R.morale,IDS=Object.keys(R.works),ALL=Object.keys(R.health),MAX_ID=0x7ffffffe;
 const KEYS=['version','active','ground','works','sites','hits','raised','cut'];
 const NAMES={rampartWalk:'Chemin de ronde continu',greatDepot:'Grand dépôt',drawbridge:'Pont-levis',convoyStation:'Gare de convois'};
 const TAGS={rampartWalk:'CHEMIN DE RONDE',greatDepot:'GRAND DÉPÔT',drawbridge:'PONT-LEVIS',convoyStation:'GARE'};
 const amount=n=>(Math.round(n*100)/100).toLocaleString('fr-FR'),title=s=>s.charAt(0)+s.slice(1).toLowerCase();
 const B=R.works.drawbridge,S=R.works.convoyStation;
 const TERMS={
  rampartWalk:{effect:'fusiliers ×'+amount(R.works.rampartWalk.speed)+' en déplacement, de l’alerte à la fin de l’assaut',price:'la première brèche de la nuit coupe la circulation jusqu’au matin',done:'les sections passent d’un front à l’autre par les murs.'},
  greatDepot:{effect:'réserves des districts commandés mises en commun pour les réparations',price:'s’il perd une tranche, toutes ces réserves sont perdues',done:'les réserves des districts sont mises en commun.'},
  drawbridge:{effect:'la porte la plus proche, à '+B.reach+' cases au plus, peut être levée : elle encaisse ×'+amount(B.damage)+' et n’est plus un point faible',price:'pont levé, personne ne sort ni ne rentre par là',done:'le pont se lève et se baisse au dépôt, hors assaut.'},
  convoyStation:{effect:'lot de chaque convoi d’avant-poste ×'+S.lot,price:'signature +'+S.signature+' et la horde s’en détourne à '+S.reach+' cases au lieu de '+A.reach,done:'chaque convoi charge un lot double.'}
 };
 const table=(keys,value)=>Object.fromEntries(keys.map(k=>[k,value()]));
 function initial(){return{version:1,active:false,ground:false,works:table(IDS,()=>({steps:0,left:0,wave:null})),sites:table(IDS,()=>null),hits:table(ALL,()=>0),raised:null,cut:false};}
 const fresh=()=>({...initial(),active:true,ground:true});
 const plain=v=>Boolean(v)&&typeof v==='object'&&!Array.isArray(v),only=(v,keys)=>plain(v)&&Object.keys(v).every(k=>keys.includes(k));
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Ouvrages de cité 219 invalides.');},blank=initial();
  if(!only(raw,KEYS)||KEYS.some(k=>!Object.hasOwn(raw,k))||raw.version!==1||typeof raw.active!=='boolean'||raw.ground!==raw.active||typeof raw.cut!=='boolean'||!raw.active&&raw.cut
   ||!only(raw.works,IDS)||!only(raw.sites,IDS)||!only(raw.hits,ALL))bad();
  // Un ouvrage ajouté à la table après la sauvegarde en est absent : il part de zéro.
  const {works,sites}=W.readWorks(R,raw.active,{...blank.works,...raw.works},{...blank.sites,...raw.sites},bad),hits={...blank.hits,...raw.hits};
  for(const id of ALL)if(typeof hits[id]!=='number'||!(hits[id]>=0&&hits[id]<R.health[id])||!raw.active&&hits[id]>0)bad();
  for(const id of IDS)if(works[id].wave!==null&&!sites[id])bad();
  if(raw.raised!==null&&(!Number.isInteger(raw.raised)||raw.raised<1||raw.raised>MAX_ID||works.drawbridge.steps<R.works.drawbridge.steps.length))bad();
  return{version:1,active:raw.active,ground:raw.ground,works,sites,hits,raised:raw.raised,cut:raw.cut};
 }
 // Écart, en cases, entre deux rectangles en pixels (0 s'ils se touchent).
 const gap=(a,b)=>Math.hypot(Math.max(0,a.left-b.right,b.left-a.right),Math.max(0,a.top-b.bottom,b.top-a.bottom))/TILE;
 function paint(ctx,v){
  const {left,top,right,bottom,height:H}=v,w=right-left,d=bottom-top,cx=left+w/2;
  W.paintVolume(ctx,v,'#857d70','#9c9383');
  if(!(H>0))return true;
  // Un signe par ouvrage : créneaux, portes de quai, tablier, portail et rails.
  ctx.fillStyle='rgba(28,24,19,.85)';ctx.strokeStyle='rgba(28,24,19,.85)';ctx.lineWidth=2;
  if(v.id==='rampartWalk')for(let x=left+6;x<right-10;x+=22)ctx.fillRect(x,bottom-H,11,9);
  else if(v.id==='greatDepot')for(let k=0;k<3;k++){const x=left+w*(k+.5)/3-14;ctx.fillRect(x,bottom-Math.min(H-6,34),28,Math.min(H-6,34));}
  else if(v.id==='drawbridge'){ctx.fillStyle='#5a4631';ctx.fillRect(cx-w*.28,bottom-Math.min(H-6,54),w*.56,Math.min(H-6,54));ctx.beginPath();ctx.moveTo(cx-w*.28,bottom-H);ctx.lineTo(cx-w*.28,bottom-6);ctx.moveTo(cx+w*.28,bottom-H);ctx.lineTo(cx+w*.28,bottom-6);ctx.stroke();}
  else{ctx.fillRect(cx-34,bottom-Math.min(H-6,46),68,Math.min(H-6,46));ctx.beginPath();for(const x of [-18,18]){ctx.moveTo(cx+x,top-H+4);ctx.lineTo(cx+x,top-H+d-4);}ctx.stroke();}
  if(v.done){ctx.fillStyle='#d2a84a';ctx.fillRect(left,bottom-H-3,w,4);}
  return true;
 }
 function install(g){
  if(g.greatWorks219)return g.greatWorks219;if(!g.expansions||!g.greatWorks217)throw Error('Installer les grands ouvrages avant les ouvrages de cité.');
  const {state,use,...yard}=W.yard(g,{R,kind:'greatWorks219',entry:'greatWork219',NAMES,TERMS,TAGS,blank:initial,paint});
  const {active,open,done,sieged}=yard,no=reason=>({ok:false,reason}),first=g.greatWorks217;
  const nameOf=id=>NAMES[id]||W.NAMES[id],ownerOf=id=>IDS.includes(id)?yard:first;
  const DEPOT='Décidez-le au dépôt de D-17, à pied et les mains libres.',AGE=title(C.CITY_TIERS[R.startAge].name);
  // Ouvrages posés de tous les propriétaires, en pixels.
  const placed=()=>[first,yard].flatMap(owner=>Object.entries(owner.sites()).flatMap(([id,t])=>t?[{id,owner,left:t.gx*TILE,top:t.gy*TILE,right:(t.gx+t.w)*TILE,bottom:(t.gy+t.h)*TILE}]:[]));

  // ——— Ouvrage du monde ———
  let targets=[];
  const wear=id=>active()&&R.health[id]?state().hits[id]/R.health[id]:0;
  const reachOf=id=>id==='convoyStation'?S.reach:A.reach;
  function strike(t,damage){
   const hits=state().hits;if(!(damage>0))return;
   if(!(hits[t.id]>0))g.notify?.(nameOf(t.id)+' : la horde frappe l’ouvrage. À zéro, sa tranche la plus haute est détruite et se repaie.','danger');
   hits[t.id]+=damage;if(hits[t.id]>=R.health[t.id])fell(t);
  }
  function fell(t){
   const was=t.owner.done(t.id),left=(t.owner.raze(t.id),t.owner.steps(t.id));
   state().hits[t.id]=0;t.standing=left>0;
   let text=nameOf(t.id)+' : tranche '+(left+1)+' détruite par la horde'+(was?', l’ouvrage n’agit plus':'')+'. Elle se relance et se repaie au dépôt.';
   if(was&&t.id==='greatDepot'){const lost=C.bagTotal(g.districtCommand219?.forfeit?.()||{});if(lost>0)text+=' Les réserves des districts sont perdues : '+amount(lost)+' unités.';}
   if(was&&t.id==='drawbridge'&&state().raised!==null){state().raised=null;text+=' La porte reste verrouillée, sans la protection du pont.';reroute();}
   g.notify?.(text,'danger');
  }
  // Appelé pour chaque infecté sans victime à portée. Vrai s'il s'occupe d'un ouvrage pendant ce pas.
  function engage(z,def,dt,speed){
   if(!targets.length||z.prey||z.kind==='charger'&&['windup','rush'].includes(z.charge?.stage))return false;
   let best=null,at=null,far=Infinity;
   for(const t of targets){
    if(!t.standing||t.busy>=A.attackers)continue;
    const x=C.clamp(z.x,t.left,t.right),y=C.clamp(z.y,t.top,t.bottom),d=Math.hypot(x-z.x,y-z.y);
    if(d<far&&d<=reachOf(t.id)*TILE){best=t;at={x,y};far=d;}
   }
   // Un mur entre les deux garde l'ouvrage à l'abri : la horde s'en tient à son chemin.
   if(!best||!g.hostileLineClear(z,at,false))return false;
   const dir=far>1e-6?{x:(at.x-z.x)/far,y:(at.y-z.y)/far}:{x:Math.cos(z.facing||0),y:Math.sin(z.facing||0)};z.facing=Math.atan2(dir.y,dir.x);
   if(far>z.radius+C.ENEMY_RULES.structureReach){
    // Décor contourné comme en marche ordinaire ; bloqué, il reprend le chemin de la horde et laisse sa place.
    const pace=Math.min(far,speed*dt);if(!g.moveOrdinaryZombie(z,g.fieldcraft?.steerZombie?.(z,dir,pace)||dir,pace))return false;
    best.busy++;return true;
   }
   best.busy++;
   if(z.attackCooldown<=0){z.attackCooldown=1/def.attackRate;g.recordActorAction159?.(z,'attack',1/def.attackRate,{facing:z.facing});strike(best,def.damage*g.difficulty.enemyDamage*(def.structureDamage||1));}
   return true;
  }
  const zombies=g.updateZombies;
  g.updateZombies=function(...args){
   targets=active()&&this.phase==='assault'?placed().filter(t=>t.owner.steps(t.id)>0).map(t=>({...t,standing:true,busy:0})):[];
   try{return zombies.apply(this,args);}finally{targets=[];}
  };

  // ——— Pont-levis ———
  const gateById=id=>{const b=g.world?.buildings?.get(id);return b&&!b.dead&&b.completed&&b.def.gate?b:null;};
  const raised=id=>active()&&state().raised!==null&&state().raised===id;
  const reroute=()=>{if(g.world){g.world.navigationVersion++;g.world.flowDirty=true;}g.flowTimer=0;};
  // Porte servie : celle qui est levée, sinon la plus proche de l'emprise.
  function bridgeGate(){
   if(!done('drawbridge'))return null;if(state().raised!==null)return gateById(state().raised);
   const t=placed().find(p=>p.id==='drawbridge');let best=null,far=B.reach+1e-9;
   for(const b of g.world.buildings.values())if(!b.dead&&b.completed&&b.def.gate){const d=gap(t,b);if(d<=far&&(!best||d<far)){best=b;far=d;}}
   return best;
  }
  function bridgeQuote(){
   if(!done('drawbridge'))return no('Le pont-levis n’est pas achevé.');
   if(!bridgeGate())return no('Aucune porte achevée à '+B.reach+' cases de l’emprise.');
   if(g.phase==='assault')return no('Le pont ne se manœuvre pas pendant l’assaut.');
   return yard.atDepot()?{ok:true}:no(DEPOT);
  }
  let moving=false;
  const turn=(gate,mode)=>{moving=true;try{return g.setGateMode(mode,gate);}finally{moving=false;}};
  function moveBridge(up){
   const q=bridgeQuote();if(!q.ok)return q;
   if(up===(state().raised!==null))return no(up?'Le pont est déjà levé.':'Le pont est déjà baissé.');
   const gate=bridgeGate();if(!turn(gate,up?'closed':'auto'))return no('La porte ne peut pas être manœuvrée : passage occupé.');
   state().raised=up?gate.id:null;reroute();
   g.notify?.(up?'Pont levé : la porte est fermée à tous et encaisse ×'+amount(B.damage)+'. Personne ne sort ni ne rentre par là.':'Pont baissé : la porte rouvre aux alliés.',up?'normal':'good');
   g.save?.(false);return{ok:true};
  }
  const gateMode=g.setGateMode;
  g.setGateMode=function(mode,b=this.selectedBuilding,...rest){
   if(!moving&&b&&raised(b.id)){this.notify?.('Pont levé : baissez-le au dépôt avant de changer cette porte.','danger');return false;}
   return gateMode.call(this,mode,b,...rest);
  };
  const damage=g.damageBuilding;
  g.damageBuilding=function(b,n,...rest){return damage.call(this,b,b&&raised(b.id)?n*B.damage:n,...rest);};
  let bound=null;
  function bind(){
   const w=g.world;if(!w||bound===w||typeof w.movementCost!=='function')return;bound=w;
   const cost=w.movementCost.bind(w);
   w.movementCost=(gx,gy,...rest)=>{const v=cost(gx,gy,...rest);return state().raised!==null&&raised(w.atCell(gx,gy)?.id)?Math.max(v,B.flowCost):v;};
   if(state().raised!==null)reroute();
  }
  for(const name of ['startNew','restoreSave']){const old=g[name];g[name]=function(...args){const result=old.apply(this,args);bind();return result;};}

  // ——— Chemin de ronde, voisinage, suivi ———
  const walking=()=>done('rampartWalk')&&sieged()&&!state().cut;
  // Plafond du moral : logements à portée de la nécropole achevée.
  function homes(){
   const t=active()&&first.done('necropolis')?placed().find(p=>p.id==='necropolis'):null;if(!t)return 0;
   let n=0;for(const b of g.world.buildings.values())if(!b.dead&&b.completed&&b.type!=='core'&&b.def.housing>0&&gap(t,b)<=M.radius)n++;
   return n;
  }
  const moraleCap=()=>100-Math.min(M.most,homes()*M.perHome);
  let seen=null;
  function watch(){
   const s=state(),list=(g.fallbackOrder?.breachList?.()||[]).map(b=>b.id);
   if(!sieged()){s.cut=false;for(const id of ALL)s.hits[id]=0;}
   else if(seen&&!s.cut&&list.some(id=>!seen.has(id))){
    const live=walking();s.cut=true;if(live)g.notify?.('Chemin de ronde coupé : une brèche arrête la circulation jusqu’au matin.','danger');
   }
   seen=new Set(list);
   if(s.raised!==null&&!gateById(s.raised)){s.raised=null;reroute();g.notify?.('Pont-levis : la porte qu’il servait est détruite.','danger');}
  }
  const economy=g.economyTick;
  g.economyTick=function(dt,...rest){
   const before=this.morale,result=economy.call(this,dt,...rest);
   if(!open()||!(dt>0)||this.state!=='playing'||this.gameOver)return result;
   bind();watch();
   if(walking())for(const u of this.units)if(u.kind==='soldier'&&!u.dead)u.speed*=R.works.rampartWalk.speed;
   const cap=moraleCap();if(this.morale>cap)this.morale=Math.max(cap,Math.min(before,this.morale)-dt*M.drain);
   return result;
  };

  // ——— Campagne ancienne ———
  function activateQuote(){
   if(active())return no('Cette campagne suit déjà les ouvrages de cité.');
   if((g.tier?.id||0)<R.startAge)return no('Les ouvrages de cité viendront à l’âge '+AGE+'.');
   if(sieged())return no('Jamais de l’alerte à la fin de l’assaut.');
   return yard.atDepot()?{ok:true}:no(DEPOT);
  }
  function activate(){
   const q=activateQuote();if(!q.ok)return q;
   first.activate();restart(fresh());
   g.notify?.('La cité suit désormais les grands ouvrages et les ouvrages de cité. Tout ouvrage debout devient une cible pendant l’assaut.','good');
   g.save?.(false);return{ok:true};
  }

  // ——— Lecture ———
  const targetText='Pendant l’assaut, les infectés à '+A.reach+' cases d’un ouvrage debout, sans mur entre eux, s’en détournent ; '+A.attackers+' au plus le frappent à la fois. À zéro, sa tranche la plus haute est détruite avec le chantier posé dessus : elle se repaie. Une tranche qui a tenu est reprise au matin.';
  const wearText=()=>ALL.filter(id=>wear(id)>0).map(id=>nameOf(id)+' : '+Math.ceil(R.health[id]-state().hits[id])+' / '+R.health[id]).join(' · ');
  function bridgeText(){const gate=bridgeGate();return gate?gate.def.name+(state().raised!==null?' : pont levé, fermée à tous':' : pont baissé'):'aucune porte à '+B.reach+' cases';}
  // Une ligne pour la carte « Grands ouvrages » du dossier de situation (src/great-works217.js).
  function line(){
   if(!open())return'';
   const w=state().works;return[...IDS.filter(id=>w[id].wave!==null).map(id=>NAMES[id]+' '+(done(id)?'achevé'+(['convoyStation'].includes(id)?'e':''):w[id].steps+'/'+R.works[id].steps.length)),...(wearText()?['frappés — '+wearText()]:[])].join(' · ');
  }
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant les ouvrages de cité. Elle peut les suivre par une décision prise au dépôt à partir de l’âge '+AGE+', gratuite et sans retour.',rows:[{label:'Ouvrages de cité',value:'Non suivis'},{label:'Ce que la décision change',value:'Six grands ouvrages à bâtir. '+targetText}]};
   if(!open())return{summary:'La cité est encore trop petite pour de tels chantiers. Les ouvrages de cité viendront à l’âge '+AGE+'.',rows:[{label:'Ouvrages de cité',value:'Aucun avant l’âge '+AGE}]};
   const live=IDS.filter(done).map(id=>NAMES[id]),near=homes(),rows=[...yard.workRows().map((r,i)=>({...r,value:r.value+' Emprise '+R.works[IDS[i]].site.size.join(' × ')+' : '+yard.siteText(IDS[i])+'.'})),{label:'Cible de la horde',value:targetText+(wearText()?' Points restants — '+wearText()+'.':'')}];
   if(done('drawbridge'))rows.push({label:'Porte du pont-levis',value:bridgeText()+'.'});
   if(done('rampartWalk')&&state().cut)rows.push({label:'Circulation',value:'Coupée par une brèche jusqu’au matin.'});
   rows.push({label:'Voisinage de la nécropole',value:first.done('necropolis')?near+' logement'+(near>1?'s':'')+' à '+M.radius+' cases : moral plafonné à '+moraleCap()+'.':'Achevée, elle retire '+M.perHome+' au plafond du moral par logement à '+M.radius+' cases, '+M.most+' au plus.'});
   return{summary:live.length?'Achevés : '+live.join(', ')+'. Chaque ouvrage résout un problème et en crée un.':'Aucun ouvrage de cité achevé. Un ouvrage inachevé ne sert à rien, mais la horde peut déjà le détruire.',rows};
  }
  function actions(){
   if(!active()){const q=activateQuote();return[{id:'activate',label:'Suivre les ouvrages de cité',description:'Gratuit et sans retour. Ouvre aussi le beffroi et la nécropole. '+targetText,disabled:!q.ok,reason:q.reason||'La décision vaut pour toute la campagne.',run:activate}];}
   const list=yard.actions();
   if(done('drawbridge')){const up=state().raised===null,q=bridgeQuote();list.unshift({id:'bridge',label:up?'Lever le pont-levis':'Baisser le pont-levis',description:bridgeText()+'. '+(up?'Porte fermée à tous, dégâts ×'+amount(B.damage)+' ; elle n’est plus un point faible pour la horde.':'La porte rouvre aux alliés et retrouve sa solidité ordinaire.'),disabled:!q.ok,reason:q.reason||'',run:()=>moveBridge(up)});}
   return list;
  }
  function restart(next){use(next);seen=null;targets=[];bind();}
  const api=Object.freeze({...yard,overview,actions,line,engage,wear,hits:()=>({...state().hits}),raised,bridgeGate,bridgeQuote,raise:()=>moveBridge(true),lower:()=>moveBridge(false),
   walking,cut:()=>state().cut,pooled:()=>done('greatDepot'),convoyLot:()=>done('convoyStation')?S.lot:1,homes,moraleCap,activateQuote,activate,snapshot:()=>validate(state())});g.greatWorks219=api;
  g.expansions.register({id:'greatWorks219',title:'Ouvrages de cité',overview,actions,validate,snapshot:api.snapshot,restore:raw=>restart(validate(raw)),reset:()=>restart(fresh())});
  return api;
 }
 const api=Object.freeze({IDS:Object.freeze(IDS),NAMES:Object.freeze(NAMES),initial,fresh,validate,install});root.DeadwallGreatWorks219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
