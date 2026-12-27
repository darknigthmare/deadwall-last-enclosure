/* K49 — apparences des armes, de la tenue et du véhicule. Dessin seul : aucune valeur de jeu n'est lue ni changée ici
   au-delà du choix gardé. Une apparence s'ouvre sur un fait de la campagne (C.Skins219Rules), lu dans les registres
   existants, et reste ouverte. Peinture : src/looks-art219.js. Page : onglet « Apparences » de l'armurerie. */
(function(root){'use strict';
 const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
 const C=need('DeadwallCore','./core.js'),A=need('DeadwallLooksArt219','./looks-art219.js'),R=C.Skins219Rules,D=C.Arsenal134Rules.catalog;
 const LIST=R.catalog,BY=new Map(LIST.map(l=>[l.id,l])),KEYS=['version','unlocked','weapons','outfit','mates','vehicle'];
 const initial=()=>({version:1,unlocked:[],weapons:{},outfit:null,mates:null,vehicle:null});
 const is=(id,target)=>typeof id==='string'&&BY.get(id)?.target===target,arm=id=>typeof id==='string'&&Object.hasOwn(D,id)&&D[id].category!=='deployed';
 function validate(raw){
  if(raw===undefined)return initial();const bad=()=>{throw Error('Apparences 219 invalides.');};
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.version!==1||Object.keys(raw).length!==KEYS.length||Object.keys(raw).some(k=>!KEYS.includes(k)))bad();
  if(!Array.isArray(raw.unlocked)||raw.unlocked.length>LIST.length||raw.unlocked.some((id,i)=>!BY.has(id)||raw.unlocked.indexOf(id)!==i))bad();
  const open=id=>raw.unlocked.includes(id),one=(v,target)=>{if(v!==null&&(!is(v,target)||!open(v)))bad();return v;};
  if(!raw.weapons||typeof raw.weapons!=='object'||Array.isArray(raw.weapons))bad();const entries=Object.entries(raw.weapons);
  if(entries.length>R.maxWeapons||entries.some(([k,v])=>!arm(k)||!is(v,'weapon')||!open(v)))bad();
  return{version:1,unlocked:raw.unlocked.slice(),weapons:Object.fromEntries(entries),outfit:one(raw.outfit,'outfit'),mates:one(raw.mates,'outfit'),vehicle:one(raw.vehicle,'vehicle')};
 }
 // Clé facultative de l'image coopérative, relue sans confiance : tout nom inconnu est ignoré.
 function readFrame(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return null;
  const out={outfit:is(raw.outfit,'outfit')?raw.outfit:null,arm:arm(raw.arm)?raw.arm:null,weapon:is(raw.weapon,'weapon')?raw.weapon:null,mates:is(raw.mates,'outfit')?raw.mates:null,car:is(raw.car,'vehicle')?raw.car:null,...(Number.isFinite(raw.load)&&raw.load>0&&raw.load<1?{load:raw.load}:{})};
  return Object.values(out).some(Boolean)?out:null;
 }
 // Faits lus dans la campagne. Un registre absent (ancienne campagne) compte zéro : l'autre condition reste ouverte.
 const SEASONS=['spring','summer','autumn','winter'];
 function facts(g){
  const n=fn=>{try{const v=Number(fn());return Number.isFinite(v)?Math.max(0,v):0;}catch{return 0;}},held=Math.max(0,(g.wave||1)-1);
  const out={held,kills:n(()=>g.stats.kills),headshots:n(()=>g.stats.headshots),tier:n(()=>g.tier.id),guarded:n(()=>g.roads219?.counts()?.guarded),outposts:n(()=>g.outposts217?.posts().length),
   lost:n(()=>g.companionWounds219?.ids().filter(id=>g.companionWounds219.dead(id)).length),fallen:n(()=>g.succession133?.remains().length),
   works:n(()=>[...(root.DeadwallGreatWorks217?.IDS||[])].filter(id=>g.greatWorks217?.done(id)).length+[...(root.DeadwallGreatWorks219?.IDS||[])].filter(id=>g.greatWorks219?.done?.(id)).length),
   sites:n(()=>g.frontier?.discoveries().length),clinics:n(()=>[...g.world.buildings.values()].filter(b=>b.type==='clinic'&&b.completed&&!b.dead).length)};
  for(const s of SEASONS)out[s]=0;
  const S=root.DeadwallSeasons219;if(g.seasons219?.active()&&S){const from=g.seasons219.snapshot().from||0;for(let w=from+1;w<=Math.min(held,from+240);w++)out[S.season(w-from).id]++;}
  return out;
 }
 const LABEL={held:n=>'tenir '+n+(n>1?' vagues':' vague'),kills:n=>'abattre '+n+' infectés',headshots:n=>'réussir '+n+' tirs à la tête',tier:n=>'atteindre l’âge « '+C.CITY_TIERS[n].name+' »',guarded:n=>'garder '+n+(n>1?' tronçons de route':' tronçon de route'),outposts:n=>'tenir '+n+(n>1?' avant-postes':' avant-poste'),lost:()=>'avoir perdu un compagnon',fallen:n=>n>1?'avoir perdu '+n+' Commandants':'avoir perdu un Commandant',works:()=>'achever un grand ouvrage',sites:n=>'découvrir '+n+' lieux de la région',clinics:()=>'bâtir une clinique',spring:n=>'tenir '+n+(n>1?' vagues':' vague')+' de printemps',summer:()=>'tenir une vague d’été',autumn:()=>'tenir une vague d’automne',winter:()=>'tenir une vague d’hiver'};
 const wish=l=>{const t=Object.entries(l.need).map(([k,n])=>LABEL[k](n)).join(', ou ');return t[0].toUpperCase()+t.slice(1);};
 const met=(l,f)=>Object.entries(l.need).some(([k,n])=>f[k]>=n);

 function install(g,doc){
  if(g.looks219)return g.looks219;if(!g.expansions)throw Error('Installer les opérations avant les apparences.');
  let state=initial(),clock=-Infinity;
  const held=()=>g.arsenal134?.visualEquipment?.()?.id||null,open=id=>state.unlocked.includes(id);
  function survey(quiet=false){
   const f=facts(g),fresh=LIST.filter(l=>!open(l.id)&&met(l,f));if(!fresh.length)return[];
   state.unlocked.push(...fresh.map(l=>l.id));
   if(!quiet)g.notify?.((fresh.length===1?'Apparence ouverte : '+fresh[0].name:fresh.length+' apparences ouvertes')+' — armurerie, onglet Apparences.','good');
   return fresh.map(l=>l.id);
  }
  function choose(target,id,weapon=held()){
   const kind=target==='mates'?'outfit':target;if(!['weapon','outfit','vehicle'].includes(kind))return{ok:false,reason:'Choix inconnu.'};
   if(id!==null&&(!is(id,kind)||!open(id)))return{ok:false,reason:'Apparence fermée.'};
   if(kind==='weapon'){if(!arm(weapon))return{ok:false,reason:'Aucune arme choisie.'};if(id===null)delete state.weapons[weapon];else{if(!Object.hasOwn(state.weapons,weapon)&&Object.keys(state.weapons).length>=R.maxWeapons)return{ok:false,reason:'Trop d’armes marquées.'};state.weapons[weapon]=id;}}
   else state[target]=id;
   g.save?.(false);return{ok:true};
  }
  const update=g.update;
  g.update=function(...args){const result=update.apply(this,args);if(g.state==='playing'&&!g.gameOver&&!(g.elapsed-clock<R.every&&g.elapsed>=clock)){clock=g.elapsed;survey();}return result;};
  // Clé facultative : arme tenue (si ce n'est pas le fusil que l'invité dessine déjà) et apparences choisies.
  function frame(){
   const id=held(),weapon=id&&state.weapons[id]||null,spec=g.player?.reload>0?g.arsenal134?.weaponSpec?.()?.reload:0,load=spec>0?Math.round((1-g.player.reload/spec)*20)/20:0,looks={...(state.outfit?{outfit:state.outfit}:{}),...(id&&(weapon||id!=='rifle')?{arm:id}:{}),...(weapon?{weapon}:{}),...(state.mates?{mates:state.mates}:{}),...(state.vehicle?{car:state.vehicle}:{}),...(load>0&&load<1?{load}:{})};
   return Object.keys(looks).length&&JSON.stringify(looks).length<=R.frame?{looks}:{};
  }
  // Le peintre des acteurs reste seul juge des poses ; il reçoit seulement une vue repeinte de ses planches.
  function wear(entity,kind){
   if(Object.hasOwn(entity,'look219'))return entity.look219;
   if(entity.guest217)return state.mates?{outfit:state.mates}:null;
   if(kind!=='player')return null;const id=held(),weapon=id?state.weapons[id]:null;
   return state.outfit||weapon?{outfit:state.outfit,weapon}:null;
  }
  const art=g.art;
  if(art&&typeof art.drawActor==='function'){const paint=art.drawActor;
   art.drawActor=function(ctx,entity,kind,...rest){
    const look=entity&&wear(entity,kind);if(!look)return paint.call(this,ctx,entity,kind,...rest);
    const before=A.scope;A.scope=look.weapon?{weapon:look.weapon}:null;
    try{return paint.call(look.outfit?A.dressed(art,look.outfit,kind==='player'?'hero':'crew'):this,ctx,entity,kind,...rest);}finally{A.scope=before;}
   };}
  function overview(){const f=state.unlocked.length;return{summary:'Purement visuel : une apparence ne change ni une arme, ni une tenue, ni un véhicule. Chacune s’ouvre sur un fait de la campagne.',rows:[{label:'Ouvertes',value:f+' / '+LIST.length},{label:'Tenue',value:BY.get(state.outfit)?.name||'D’origine'},{label:'Véhicule',value:BY.get(state.vehicle)?.name||'D’origine'}]};}
  const actions=()=>[{id:'open',label:'Choisir une apparence',description:'Ouvre l’armurerie à l’onglet Apparences.',close:false,run:()=>{g.arsenalUI134?.open('looks');return{ok:true};}}];
  const api=Object.freeze({list:()=>LIST.map(l=>({...l,open:open(l.id),wish:wish(l)})),facts:()=>facts(g),survey,choose,chosen:(target,weapon=held())=>target==='weapon'?state.weapons[weapon]||null:state[target]??null,weapon:id=>state.weapons[id]||null,vehicle:()=>state.vehicle,frame,page:(host,refresh)=>page(g,doc,host,refresh,api),overview,actions,snapshot:()=>validate(state)});
  g.looks219=api;
  g.expansions.register({id:'looks219',title:'Apparences',overview,actions,validate,snapshot:api.snapshot,restore:raw=>{state=validate(raw);clock=-Infinity;},reset:()=>{state=initial();clock=-Infinity;}});
  return api;
 }

 // ——— Page : ce que l'on habille, puis les apparences avec aperçu, condition et choix ———
 let target='weapon',weapon=null,drawing=0;
 function preview(g,canvas,look,kind,id){
  const c=canvas.getContext('2d'),art=g.art,w=canvas.width,h=canvas.height;c.clearRect(0,0,w,h);if(!art)return;
  c.save();try{
   if(kind==='weapon')root.DeadwallEquipmentArt159?.drawIcon(c,art,id,10,8,w-20,h-16,{variant:0,look});
   else if(kind==='vehicle'){const type=g.worldEvolution?.overview?.()?.fleet?.active||'break',p=C.WorldEvolution?.RULES?.vehicles?.[type]||{w:4.6,h:1.85},s=Math.min((w-24)/p.w,(h-16)/p.h);c.translate(w/2,h/2);const q={identity:g.expeditions?.car?.()?.id,seed:g.world?.seed??0,look};if(!root.DeadwallVehicleArt152?.drawVehicle(c,art,type,p.w*s,p.h*s,q))root.DeadwallAssets136?.drawVehicle139(c,art,type,p.w*s,p.h*s,q);}
   else{c.translate(w/2-14,h/2+4);c.scale(4.3,4.3);const equipment=kind==='outfit'?g.arsenal134?.visualEquipment?.():null,guest=kind==='mates';
    art.drawActor(c,{id:0,x:0,y:-3,facing:0,health:100,maxHealth:100,weapon:'rifle',visualIdentity:'apparence219',visualMoving:false,visualPosture:'stand',visualArticulated:true,visualLowerFacing:0,visualUpperFacing:0,visualStride:.9,visualEquipmentId:equipment?.id||null,visualEquipmentCategory:equipment?.category||null,invulnerable:0,reload:0,meleeCooldown:0,stamina:100,look219:look?{outfit:look,weapon:guest?null:g.looks219.weapon(equipment?.id)}:null},guest?'soldier':'player',0,true,false);}
  }catch{/* aperçu facultatif : le nom et la condition restent */}finally{c.restore();}
 }
 function page(g,doc,host,refresh,api){
  const el=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
  const button=(label,key,on,fn)=>{const b=el('button',label);b.type='button';b.dataset.action=key;b.setAttribute('aria-pressed',String(on));b.addEventListener('click',fn);return b;};
  const v=g.arsenal134.view(),owned=[...new Set([...v.carried,...v.locker].map(i=>i.id).filter(arm))],current=held(v);
  function held(view){return view.carried.find(i=>i.uid===view.equipped)?.id||null;}
  if(!owned.includes(weapon))weapon=current||owned[0]||null;
  const box=el('div',undefined,'looks219'),bar=el('nav',undefined,'looks219-targets');bar.setAttribute('aria-label','À habiller');
  for(const[id,name]of [['weapon','Armes'],['outfit','Commandant'],['mates','Coéquipiers'],['vehicle','Véhicule']])bar.append(button(name,'look-target:'+id,target===id,()=>{target=id;refresh();}));
  box.append(bar);
  if(target==='weapon'){// Une seule ligne, quel que soit le râtelier : liste native, au clavier comme au toucher.
   const arms=el('label',undefined,'looks219-arms');if(owned.length){const pick=el('select');pick.dataset.action='look-arm';pick.setAttribute('aria-label','Arme à habiller');for(const id of owned){const o=el('option',D[id].name+(id===current?' · en main':'')+(api.weapon(id)?' · '+BY.get(api.weapon(id)).name:''));o.value=id;if(id===weapon)o.setAttribute('selected','');pick.append(o);}pick.value=weapon;pick.addEventListener('change',()=>{weapon=pick.value;refresh();});arms.append(el('span','Arme à habiller'),pick);}if(!owned.length)arms.append(el('p','Aucune arme au harnais ni au râtelier.'));box.append(arms);}
  else box.append(el('p',{outfit:'La tenue du Commandant, en cité comme en région.',mates:'La tenue des joueurs invités, vue par tous.',vehicle:'Le véhicule que vous conduisez.'}[target],'looks219-note'));
  const kind=target==='mates'?'outfit':target,chosen=api.chosen(target,weapon),facts=api.facts(),cards=el('div',undefined,'looks219-cards'),jobs=[];
  if(target!=='weapon'||weapon)for(const l of [null,...api.list().filter(l=>l.target===kind)]){
   const on=(l?.id??null)===chosen,isOpen=!l||l.open,card=el('article',undefined,'arsenal134-card looks219-card'+(isOpen?'':' closed')),canvas=el('canvas');canvas.width=300;canvas.height=150;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Aperçu : '+(l?.name||'d’origine'));
   card.append(canvas,el('h2',l?.name||'D’origine'),el('p',l?.text||'La planche telle qu’elle est.'));
   if(!isOpen){const note=el('small',l.wish+'. '+Object.entries(l.need).map(([k,n])=>Math.min(facts[k],n)+' / '+n).join(' · '),'arsenal134-reason');note.id='look219-'+l.id;card.append(note);}
   const b=button(on?'CHOISIE':isOpen?'CHOISIR':'FERMÉE','look:'+(l?.id||'none'),on,()=>{api.choose(target,l?.id??null,weapon);refresh();});b.disabled=!isOpen;if(!isOpen)b.setAttribute('aria-describedby','look219-'+l.id);b.setAttribute('aria-label',(on?'Choisie : ':isOpen?'Choisir : ':'Fermée : ')+(l?.name||'d’origine'));
   const controls=el('div',undefined,'arsenal134-controls');controls.append(b);card.append(controls);cards.append(card);jobs.push([canvas,l?.id||null]);
  }
  box.append(cards);host.append(box);
  // Un aperçu par image affichée : l'ouverture de la page ne bloque pas.
  const mine=++drawing,at=target,id=weapon,next=()=>{if(mine!==drawing||!jobs.length)return;const[canvas,look]=jobs.shift();preview(g,canvas,look,at,id);if(jobs.length)(root.requestAnimationFrame||(f=>f()))(next);};next();
  return cards.childElementCount;
 }
 const api=Object.freeze({initial,validate,readFrame,facts,wish,met,install});root.DeadwallLooks219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document)install(root.DEADWALL,root.document);
})(globalThis);
