/* Blessures des compagnons (docs/GAME_BIBLE.md §2.7), pour les NOUVELLES campagnes seulement.
   - Un compagnon qui tombe est d'abord blessé gravement : évacué, indisponible jusqu'à la fin d'un assaut.
   - Chaque blessure grave laisse une marque ; la troisième est la dernière survécue, la suivante est mortelle.
   - Une convalescence de trois assauts dans un bâtiment de soins (dès la clinique) efface une marque : le compagnon ne sort ni ne s'entraîne.
   - Une mort est définitive : le nom entre au registre des pertes ; un compagnon mort dans la cité laisse une dépouille
     ordinaire (src/unit-remains218.js), qui peut se relever comme n'importe quel corps.
   Aujourd'hui, un compagnon ne s'expose qu'en sortie : il tombe quand des infectés restent à son contact. Aucun tirage :
   seuls le nombre d'infectés et la durée du contact comptent. `wound(id, lieu)` reste ouvert aux systèmes à venir
   (compagnon responsable d'un district, §8.2).
   Les marques appartiennent à la campagne : la relève du Commandant ne les efface pas (décision Q10).
   Ce module ne crée aucune ressource et ne lit aucune horloge autre que le pas de simulation. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.CompanionWounds219Rules;
 const PEOPLE=C.WorldEvolution.RULES.companions,IDS=Object.freeze(Object.keys(PEOPLE));
 const KEYS=['version','active','companions','falls','deaths'],ITEM=['marks','status','left','strain'],STATUS=['fit','wounded','care','dead'];
 const MAX_COUNT=1e6,CHECK_SECONDS=.25,EPS=1e-9;
 const blank=()=>({marks:0,status:'fit',left:0,strain:0});
 function initial(){return{version:1,active:false,companions:Object.fromEntries(IDS.map(id=>[id,blank()])),falls:0,deaths:0};}
 function fresh(){return{...initial(),active:true};}
 function validate(raw){
  if(raw===undefined)return initial();
  const bad=()=>{throw Error('Blessures des compagnons 219 invalides.');};
  const shaped=(v,keys)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&Object.keys(v).every(k=>keys.includes(k));
  const count=v=>Number.isInteger(v)&&v>=0&&v<=MAX_COUNT;
  if(!shaped(raw,KEYS)||raw.version!==1||typeof raw.active!=='boolean'||!shaped(raw.companions,IDS)||!count(raw.falls)||!count(raw.deaths))bad();
  const out={version:1,active:raw.active,companions:{},falls:raw.falls,deaths:raw.deaths};let marks=0,dead=0;
  for(const id of IDS){
   const c=raw.companions[id];
   // `owed` (facultatif) : assauts de blessure encore dus par un compagnon entré blessé en convalescence.
   const owed=c&&typeof c==='object'&&Object.hasOwn(c,'owed');
   if(!shaped(c,owed?[...ITEM,'owed']:ITEM)||!Number.isInteger(c.marks)||c.marks<0||c.marks>R.marks||!STATUS.includes(c.status)||!Number.isInteger(c.left)||typeof c.strain!=='number'||!Number.isFinite(c.strain)||c.strain<0||c.strain>=R.endurance)bad();
   const span=c.status==='wounded'?R.woundAssaults:c.status==='care'?R.careAssaults:0;
   // Un compagnon écarté a une échéance et au moins une marque ; un mort a toutes ses marques.
   if(span?c.left<1||c.left>span||c.marks<1||c.strain!==0:c.left!==0)bad();
   if(c.status==='dead'&&(c.marks!==R.marks||c.strain!==0))bad();
   if(owed&&(c.status!=='care'||!Number.isInteger(c.owed)||c.owed<1||c.owed>R.woundAssaults||c.owed>c.left))bad();
   if(c.status==='dead')dead++;marks+=c.marks;
   out.companions[id]={marks:c.marks,status:c.status,left:c.left,strain:c.strain,...(owed?{owed:c.owed}:{})};
  }
  // Chaque marque encore portée et chaque mort viennent d'une chute comptée.
  if(raw.deaths!==dead||raw.falls<marks+dead)bad();
  if(!raw.active&&(raw.falls!==0||marks!==0||IDS.some(id=>out.companions[id].strain!==0)))bad();
  return out;
 }
 const plural=(n,one,many)=>n+' '+(n>1?many:one);
 const assaults=n=>plural(n,'assaut','assauts');
 function install(g){
  if(g.companionWounds219)return g.companionWounds219;if(!g.expansions)throw Error('Installer les opérations avant les blessures des compagnons.');
  let state=initial(),lastWave=null,clock=0;
  const active=()=>state.active,name=id=>PEOPLE[id].name,known=id=>typeof id==='string'&&Object.hasOwn(state.companions,id);
  const sidelined=id=>active()&&known(id)&&state.companions[id].status!=='fit';
  const dead=id=>active()&&known(id)&&state.companions[id].status==='dead';
  const marks=id=>known(id)?state.companions[id].marks:0;
  const waves=()=>{const n=Number(g.stats?.wavesSurvived);return Number.isFinite(n)?n:0;};
  const team=()=>{try{return g.worldEvolution?.snapshot?.().companions||[];}catch(error){return[];}};
  const careOpen=()=>{try{for(const b of g.world.buildings.values())if(R.careBuildings.includes(b.type)&&b.completed&&!b.dead)return true;}catch(error){/* monde absent */}return false;};
  const careNames=()=>{const names=R.careBuildings.map(type=>(C.BUILDINGS?.[type]?.name||type).toLowerCase());return names.length>1?names.slice(0,-1).join(', ')+' ou '+names.at(-1):names.join('');};
  const count=id=>marks(id)+' marque'+(marks(id)>1?'s':'')+' sur '+R.marks;
  // Lecture courte du compte, pour la fiche de l'équipe : vide tant qu'un compagnon n'a rien.
  function tag(id){
   if(!active()||!known(id))return'';const c=state.companions[id];
   return c.status==='dead'?'décès consigné':c.marks?count(id)+(c.marks>=R.marks?' : la prochaine blessure grave sera mortelle':''):'';
  }
  // Retire de l'équipe de sortie un compagnon écarté, dès que le Commandant est rentré à D-17.
  function evacuate(){
   if(g.frontier?.active?.())return;
   for(const c of team())if(sidelined(c.id))try{g.worldEvolution.removeCompanion(c.id);}catch(error){/* réessayé au prochain passage */}
  }
  function wound(id,where){
   if(!active()||!known(id))return{ok:false,reason:'Compagnon inconnu ou règle absente de cette campagne.'};
   const c=state.companions[id];if(c.status!=='fit')return{ok:false,reason:name(id)+' n’est pas en service.'};
   state.falls=Math.min(MAX_COUNT,state.falls+1);c.strain=0;
   if(c.marks>=R.marks){
    c.status='dead';c.left=0;state.deaths=Math.min(MAX_COUNT,state.deaths+1);
    try{g.citizens218?.record?.({name:name(id),trade:PEOPLE[id].role,fate:'perte'});}catch(error){/* le registre ne bloque jamais une mort */}
    // Mort dans la cité : dépouille ordinaire, au point de chute. Hors des murs (K33) : corps nommé, au lieu réel, à ramener.
    let body=null;
    if(where&&where.domain==='local'&&Number.isFinite(where.x)&&Number.isFinite(where.y))try{body=g.unitRemains218?.lay?.({kind:R.remainsKind[id],x:where.x,y:where.y})||null;}catch(error){body=null;}
    else if(where&&where.domain==='region'&&Number.isFinite(where.x)&&Number.isFinite(where.y))try{body=g.unitRemains218?.region?.lay({x:where.x,y:where.y,z:where.z||0,inside:where.inside??null,kind:R.remainsKind[id],name:name(id)})||null;}catch(error){body=null;}
    g.notify?.('Décès de '+name(id)+' : une blessure grave de trop, après '+R.marks+' marques. Son nom entre au registre des pertes.'+(body&&where.domain==='region'?' Son corps est resté '+body.place+' : il peut être ramené, ou se relever.':body?' Son corps reste dans la cité.':where&&where.domain==='local'?'':' Son corps est resté hors des murs.'),'danger');
    evacuate();g.save?.(false);return{ok:true,dead:true,marks:c.marks,remains:Boolean(body)};
   }
   c.marks++;c.status='wounded';c.left=R.woundAssaults;
   g.notify?.('Blessure grave : '+name(id)+' est hors de combat, '+count(id)+'. Retour au service après '+assaults(c.left)+'.'+(c.marks>=R.marks?' La prochaine blessure grave sera mortelle.':''),'danger');
   evacuate();g.save?.(false);return{ok:true,dead:false,marks:c.marks,remains:false};
  }
  function careReason(id){
   if(!active())return'Cette campagne a commencé avant cette règle.';
   if(!known(id))return'Compagnon inconnu.';const c=state.companions[id];
   return c.status==='dead'?'Décès consigné au registre.':c.status==='care'?'Convalescence déjà en cours.':!c.marks?'Aucune marque à effacer.':!g.expansions.canAct()?'Commandement indisponible.':g.frontier?.active?.()?'Revenez à D-17.':g.phase!=='calm'?'Attendez la phase calme.':!careOpen()?'Il faut un bâtiment de soins achevé et debout : '+careNames()+'.':'';
  }
  function care(id){
   const reason=careReason(id);if(reason)return{ok:false,reason};
   const c=state.companions[id];
   // Entré blessé : le reste de son indisponibilité reste dû, et court pendant la convalescence.
   if(c.status==='wounded'&&c.left>0)c.owed=Math.min(c.left,R.woundAssaults,R.careAssaults);
   c.status='care';c.left=R.careAssaults;c.strain=0;evacuate();
   g.notify?.(name(id)+' entre en convalescence pour '+assaults(R.careAssaults)+' : ni sortie, ni entraînement. Une marque sera effacée au terme.','normal');
   g.audio?.ui?.();g.save?.(false);return{ok:true};
  }
  function leave(id){
   if(!active()||!known(id)||state.companions[id].status!=='care')return{ok:false,reason:'Aucune convalescence à interrompre.'};
   if(!g.expansions.canAct())return{ok:false,reason:'Commandement indisponible.'};
   const c=state.companions[id],owed=c.owed||0;delete c.owed;
   // La blessure n'a pas fini de le tenir à l'écart : il redevient blessé pour ce qui reste dû.
   c.status=owed?'wounded':'fit';c.left=owed;
   g.notify?.(name(id)+' quitte la convalescence : la marque reste, les assauts déjà passés sont perdus.'+(owed?' Sa blessure le tient encore hors de combat '+assaults(owed)+'.':''),'normal');
   g.audio?.ui?.();g.save?.(false);return{ok:true};
  }
  // Fin d'un assaut : les échéances avancent d'un cran. Sans bâtiment de soins debout, la convalescence n'avance pas.
  function assaultEnded(){
   let changed=false;const open=careOpen();
   for(const id of IDS){
    const c=state.companions[id];
    if(c.status==='wounded'){c.left--;changed=true;if(c.left<=0){c.left=0;c.status='fit';g.notify?.(name(id)+' peut reprendre le service, '+count(id)+'.','success');}}
    else if(c.status==='care'){
     // L'indisponibilité de la blessure court à chaque assaut, avec ou sans bâtiment de soins.
     if(c.owed){if(--c.owed<=0)delete c.owed;changed=true;}
     if(!open){g.notify?.('Aucun bâtiment de soins debout : cet assaut ne compte pas pour la convalescence de '+name(id)+'.','danger');continue;}
     c.left--;changed=true;
     if(c.left<=0){c.left=0;c.status='fit';delete c.owed;c.marks=Math.max(0,c.marks-1);g.notify?.('Convalescence terminée : '+name(id)+' reprend le service, une marque effacée ('+count(id)+').','success');}
    }
   }
   return changed;
  }
  // Infectés au contact d'un compagnon en sortie : même niveau, même lieu, vivants.
  function pressed(c,foes,horde){
   let n=0;const near=e=>(e.x-c.x)**2+(e.y-c.y)**2<=R.contact*R.contact;
   for(const e of foes)if(e&&e.hp>0&&e.z===c.z&&(c.z===0||e.poi===c.inside)&&near(e)&&++n>=R.maxEnemies)return n;
   if(c.z===0)for(const e of horde)if(e&&e.hp>0&&near(e)&&++n>=R.maxEnemies)return n;
   return n;
  }
  function strain(dt){
   const out=g.frontier?.active?.()&&!g.activeOverlay;let field=null;
   if(out)try{
    const view=g.worldEvolution.overview(),f=g.frontier.position();
    field={list:f.car?.driving?[]:view.companions.filter(c=>c.health>0&&!c.riding&&Number.isFinite(c.x)&&Number.isFinite(c.y)),foes:g.frontier.overview().enemies||[],horde:g.worldEvolution.groupMembers?.()||[]};
   }catch(error){field=null;}
   for(const id of IDS){
    const c=state.companions[id];if(c.status!=='fit'){c.strain=0;continue;}
    const body=field?.list.find(p=>p.id===id),n=body?pressed(body,field.foes,field.horde):0;
    if(n>0){c.strain+=n*R.harmPerEnemy*dt;if(c.strain>=R.endurance-EPS)wound(id,{domain:'region',x:body.x,y:body.y,z:body.z,inside:body.inside});}
    else if(c.strain>0)c.strain=Math.max(0,c.strain-R.recovery*dt);
   }
  }
  function tick(dt){
   if(!active()||!(dt>0)||!Number.isFinite(dt)||g.state!=='playing'||g.paused||g.gameOver)return;
   // Le premier pas après un départ ou une reprise ne fait que relever le compte des assauts.
   const now=waves();if(lastWave===null)lastWave=now;
   if(now>lastWave){lastWave=now;if(assaultEnded())g.save?.(false);}else if(now<lastWave)lastWave=now;
   clock+=Math.min(.1,dt);if(clock<CHECK_SECONDS)return;
   const step=clock;clock=0;strain(step);evacuate();
  }
  function line(id){
   const c=state.companions[id],hold=Math.round((1-c.strain/R.endurance)*100);
   if(c.status==='dead')return'Décès consigné au registre des pertes. Ne peut plus être affecté.';
   const tally=c.marks?count(id)+(c.marks>=R.marks?' : la prochaine blessure grave sera mortelle':''):'Aucune marque';
   if(c.status==='wounded')return tally+' · blessure grave, indisponible encore '+assaults(c.left)+'.';
   if(c.status==='care')return tally+' · convalescence, encore '+assaults(c.left)+' ; une marque sera effacée au terme.';
   return tally+' · en service'+(g.districtCommand219?.posted?.(id)?' · '+g.districtCommand219.postLabel(id):'')+(team().some(p=>p.id===id)?' · tenue en sortie '+hold+' %':'')+'.';
  }
  function overview(){
   if(!active())return{summary:'Cette campagne a commencé avant cette règle : ses compagnons ne sont jamais blessés. La règle ne s’active pas en cours de campagne sans votre décision : fiche « Nouveautés de la campagne ».',rows:[
    {label:'Règle',value:'Sans objet.'},...IDS.map(id=>({label:name(id)+' · '+PEOPLE[id].role,value:'Sans objet.'}))]};
   const away=IDS.filter(id=>['wounded','care'].includes(state.companions[id].status)),worn=IDS.filter(id=>state.companions[id].status!=='dead'&&state.companions[id].marks>=R.marks-1&&state.companions[id].marks>0);
   return{summary:away.length?plural(away.length,'compagnon est écarté','compagnons sont écartés')+' du service : '+away.map(name).join(', ')+'.':worn.length?'À ne plus exposer sans raison : '+worn.map(id=>name(id)+' ('+count(id)+')').join(', ')+'.':'Aucun compagnon écarté. Un compagnon qui tombe en sortie est blessé gravement avant de mourir.',rows:[
    {label:'Règle',value:'En sortie, chaque infecté à moins de '+R.contact+' m d’un compagnon use sa tenue, jusqu’à '+R.maxEnemies+' à la fois ; à zéro, il tombe : blessure grave, une marque, indisponible '+assaults(R.woundAssaults)+'. '+R.marks+' marques sont survécues ; la blessure grave suivante est mortelle et définitive.'},
    ...IDS.map(id=>({label:name(id)+' · '+PEOPLE[id].role,value:line(id)})),
    {label:'Convalescence',value:assaults(R.careAssaults)+' sans sortie ni entraînement effacent une marque. Bâtiment de soins requis : '+careNames()+' — '+(careOpen()?'disponible.':'aucun debout.')+' Un assaut passé sans bâtiment de soins ne compte pas.'},
    {label:'Relève',value:'Les marques restent quand un nouveau Commandant prend le poste.'},
    {label:'Bilan',value:plural(state.falls,'blessure grave','blessures graves')+' · '+plural(state.deaths,'décès','décès')}
   ]};
  }
  function actions(){
   if(!active())return[];const out=[];
   for(const id of IDS){
    const c=state.companions[id];if(c.status==='dead'||!c.marks)continue;
    if(c.status==='care')out.push({id:'leave-'+id,label:'Interrompre la convalescence de '+name(id)+' · la marque reste',disabled:!g.expansions.canAct(),reason:g.expansions.canAct()?'Les assauts déjà passés sont perdus.':'Commandement indisponible.',run:()=>leave(id)});
    else{const reason=careReason(id);out.push({id:'care-'+id,label:'Convalescence de '+name(id)+' · '+assaults(R.careAssaults)+' · efface une marque',disabled:!!reason,reason:reason||name(id)+' ne sortira ni ne s’entraînera pendant '+assaults(R.careAssaults)+'.',run:()=>care(id)});}
   }
   return out;
  }
  // L'affectation passe par le commandement existant : un compagnon écarté ou mort est refusé, avec la raison.
  const evolution=g.worldEvolution;
  if(evolution&&typeof evolution.assignCompanion==='function')g.worldEvolution=Object.freeze({...evolution,assignCompanion(id){
   if(sidelined(id)){const c=state.companions[id];g.notify?.(c.status==='dead'?name(id)+' est au registre des pertes.':name(id)+' est '+(c.status==='care'?'en convalescence':'hors de combat')+' : encore '+assaults(c.left)+'.','danger');return false;}
   return evolution.assignCompanion(id);
  }});
  const update=g.update;
  if(typeof update==='function')g.update=function(dt,...rest){const result=update.call(this,dt,...rest);try{tick(dt);}catch(error){/* un suivi facultatif ne bloque jamais la simulation */}return result;};
  const prime=()=>{lastWave=null;clock=0;};
  const api=Object.freeze({active,ids:()=>[...IDS],sidelined,dead,marks,status:id=>known(id)?state.companions[id].status:null,tag,careOpen,careReason,
   wound,care,leave,tick,assaultEnded,overview,actions,snapshot:()=>validate(state)});g.companionWounds219=api;
  g.expansions.register({id:'companionWounds219',title:'Blessures de l’équipe',overview,actions,validate,snapshot:api.snapshot,
   restore:raw=>{state=validate(raw);prime();},reset:()=>{state=fresh();prime();}});
  return api;
 }
 const api=Object.freeze({RULES:R,IDS,initial,fresh,validate,install});root.DeadwallCompanionWounds219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
