/* Nouveautés de la campagne (docs/CAMPAIGN_RENEWAL_219.md) : une campagne commencée avant un système peut l'adopter, par lot,
   sur décision prise au dépôt, au calme, gratuitement et sans retour. Rien ne s'ouvre seul.
   - Les lots sont une table (`C.CampaignRenewal219Rules`) ; un module s'ajoute à un lot en ajoutant son identifiant.
   - Un module s'ouvre par son propre `activate()` s'il en a un, sinon par le `reset()` de son registre, celui d'une campagne
     neuve. `ADJUST` corrige l'état de départ quand cette ouverture frapperait d'un coup une campagne avancée.
   - Tout ou rien : les états des modules sont relevés avant ; la sauvegarde entière est comparée puis validée après. Un module
     refusé, un stock ou un tirage touché, une sauvegarde invalide : tout revient à l'état relevé.
   - Aucun état propre : un lot est ouvert quand ses modules sont actifs. Rien n'est donc ajouté à la sauvegarde, et la fiche
     n'apparaît que dans une campagne à laquelle il manque un système. */
(function(root){'use strict';
 const C=root.DeadwallCore||(typeof require==='function'?require('./core.js'):null),R=C.CampaignRenewal219Rules;
 // Textes provisoires, à valider.
 const TEXTS=Object.freeze({provisoire:true,
  city:Object.freeze({name:'La cité et ses habitants',
   change:'Eau, puits, lois, habitants nommés, blessures de l’équipe, filière des corps, objectifs d’âge. Le moral agit par paliers.',
   harder:'Remplissez vos citernes avant : sans eau, la pénurie commence aussitôt. Elle finit par tuer, comme les corps laissés sur place. Les morts de la cité peuvent se relever. Au-delà de +80 %, l’attirance continue de monter.'}),
  defense:Object.freeze({name:'Défendre et commander',
   change:'Fossés, talus, carrière, défrichage, consignes par district, responsables et réserves, reconquête des secteurs. Le centre détruit en votre absence peut être repris.',
   harder:'Un pan de mur trop abîmé cède d’un bloc. Un secteur envahi est perdu jusqu’à sa reconquête. Votre mort pèse sur le moral.'}),
  horde:Object.freeze({name:'La horde',
   change:'Vagues menées, abominations, géants à rôle, préavis gagné par le guet, migrations visibles en région. La vague en cours reste sans Meneuse.',
   harder:'Les vagues menées sont plus fortes si la Meneuse vit. Au-delà de 720 contacts, une vague grossit encore et arrive en masses.'}),
  region:Object.freeze({name:'La région et les saisons',
   change:'Fronts météo, saisons comptées en assauts, milieu de D-17, lieux singuliers, avant-postes, routes et haltes. L’année commence au printemps, à cet assaut.',
   harder:'L’hiver arrête les champs. Le milieu retire à une récolte ce qu’il donne à une autre. Les véhicules s’usent et les nuits dehors coûtent.'}),
  living:Object.freeze({name:'Les autres vivants',
   change:'Des factions s’installent autour de D-17 et se découvrent en jeu : troc, accords, ralliements.',
   harder:'Certains barrent les routes, réquisitionnent ou sabotent. On peut se battre contre eux, et y laisser des hommes.'}),
  works:Object.freeze({name:'Les grands ouvrages',
   change:'De grands chantiers par tranches, posés sur la carte, chacun avec son effet une fois achevé.',
   harder:'Ils coûtent cher et la horde frappe tout ouvrage debout.'}),
  sites:Object.freeze({name:'Lieux remarquables et trouvailles',why:'Les nids changeraient les occupants et le butin de lieux que vous avez déjà pu vider.'}),
  deposits:Object.freeze({name:'Richesse des gisements',why:'Elle se fixe à la fondation. Les gisements de D-17 gardent leurs quantités.'}),
  openworld:Object.freeze({name:'Monde sans bord, sa nature et ses quartiers',why:'C’est une autre carte. Elle se choisit au lancement d’une campagne.'})});
 // État de départ d'une campagne avancée : ni rattrapage, ni coup immédiat.
 const ADJUST=Object.freeze({
  // L'année commence au printemps à la vague en cours, au lieu de tomber en plein hiver.
  seasons219:(s,g)=>{if(g.wave>1)s.from=g.wave-1;},
  // Les gisements sont ceux de la campagne : la richesse de fondation ne s'applique plus.
  biomeNature219:s=>{s.deposits='neutral';},
  // La vague en cours reste celle qui était prévue : aucune Meneuse n'apparaît au milieu de la journée.
  abominations217:(s,g)=>{if(root.DeadwallAbominations217.led(g.wave,g.world.seed))s.led={wave:g.wave,id:0,status:'absent',delta:0};},
  // Les Éteints n'attendent personne : sans délai, leur premier sabotage tomberait à la seconde de l'activation.
  factions219:(s,g)=>{const e=s.factions.eteints;if(e)e.next=g.wave+C.Factions219Rules.eteints.everyWaves;}
 });
 const no=reason=>({ok:false,reason}),copy=v=>JSON.parse(JSON.stringify(v));
 function install(g){
  if(g.campaignRenewal219)return g.campaignRenewal219;if(!g.expansions)throw Error('Installer les opérations avant les nouveautés de la campagne.');
  const get=id=>g.expansions.get(id);
  // `moraleTiers` : le seul module dont l'état ne porte pas `active` (src/balance217.js).
  const missing=id=>{const d=get(id);if(!d)return false;const s=d.snapshot();return !(s.active===true||s.moraleTiers===true);};
  const pending=lot=>lot.modules.filter(missing),find=id=>R.lots.find(l=>l.id===id);
  const lots=()=>R.lots.map(l=>{const left=pending(l);return{id:l.id,name:TEXTS[l.id].name,open:!left.length,pending:left};});
  const shut=()=>R.closed.filter(c=>c.modules.some(missing));
  // Une campagne neuve a tous ces systèmes ; le monde sans bord (`option`) lui manque sans qu'elle soit ancienne.
  const visible=()=>g.state==='playing'&&Boolean(g.world)&&(R.lots.some(l=>pending(l).length)||shut().some(c=>!c.option));
  function quote(id){
   const lot=find(id);if(!lot)return no('Nouveauté inconnue.');
   const left=pending(lot);if(!left.length)return no('Cette campagne suit déjà ces règles.');
   if(g.phase!=='calm')return no('Au calme seulement, entre la fin d’un assaut et l’alerte suivante.');
   if(!g.factions217.atDepot())return no('Décidez-le au dépôt de D-17, à pied et les mains libres.');
   for(const m of left){const own=g[m]?.activateQuote||g[m]?.activationQuote,q=own?.();if(q&&!q.ok)return no(q.reason);}
   return{ok:true};
  }
  // Tout ce que la sauvegarde contient hors des modules du lot : rien de cela ne doit bouger.
  function rest(save,lot){const out=copy({...save,timestamp:0});for(const m of lot.modules)delete out.expansions127.modules[m];return JSON.stringify(out);}
  function openModule(m){
   const d=get(m);
   if(g[m]?.activate){const r=g[m].activate();if(r===false||r?.ok===false)throw Error(r?.reason||m);}else d.reset();
   if(ADJUST[m]){const s=copy(d.snapshot());ADJUST[m](s,g);d.restore(d.validate(s));}
  }
  function open(id){
   const q=quote(id);if(!q.ok)return q;
   const lot=find(id),before=copy(g.serialize()),base=rest(before,lot),{save,notify}=g;
   // Les activations propres enregistrent et annoncent chacune de leur côté : une seule écriture et une seule annonce, à la fin.
   g.save=()=>false;g.notify=()=>{};
   try{
    for(const m of lot.modules)if(missing(m))openModule(m);
    const after=g.serialize();
    if(pending(lot).length)throw Error('Lot incomplet : '+pending(lot).join(', '));
    if(rest(after,lot)!==base)throw Error('L’ouverture a touché la campagne.');
    root.DeadwallSave.validate(copy(after));
   }catch(error){
    for(const d of g.expansions.entries()){const s=before.expansions127.modules[d.id];if(JSON.stringify(d.snapshot())!==JSON.stringify(s))d.restore(copy(s));}
    if(rest(g.serialize(),lot)!==base)g.restoreSave(before);
    root.console?.error?.('DEADWALL — nouveautés 219',error);
    return no('L’ouverture a échoué. La campagne est restée telle qu’elle était.');
   }finally{g.save=save;g.notify=notify;}
   g.lastBuildTier=null;g.refreshMetrics?.(true);
   g.notify?.(TEXTS[id].name+' : ces règles valent désormais pour cette campagne.','good');g.audio?.ui?.();g.save(false);
   return{ok:true};
  }
  function overview(){
   const rows=lots().map(l=>({label:l.name,value:l.open?'Ouvert.':'À ouvrir.'}));
   if(g.forage193?.active?.()===false)rows.push({label:'Cueillette',value:'Se prépare sur sa propre fiche, contre quatre rations.'});
   for(const c of shut())rows.push({label:'Fermé · '+TEXTS[c.id].name,value:TEXTS[c.id].why});
   return{summary:'Cette campagne a commencé avant certaines règles. Vous pouvez les ouvrir par lots, au dépôt et au calme. C’est gratuit et sans retour. Le monde, les stocks et les bâtiments ne changent pas. Tant que vous n’ouvrez rien, rien ne change.',rows};
  }
  const actions=()=>lots().filter(l=>!l.open).map(l=>{const q=quote(l.id);return{id:'open-'+l.id,label:'Ouvrir : '+l.name,description:TEXTS[l.id].change+' Plus dur : '+TEXTS[l.id].harder,describeDetails:true,disabled:!q.ok,reason:q.reason||'Gratuit, sans retour.',run:()=>open(l.id)};});
  // Fiche du carnet, sans entrée au registre sauvegardé : src/expansion-ui.js la montre quand `visible()`.
  const card=Object.freeze({id:'campaignRenewal219',title:'Nouveautés de la campagne',overview,actions});
  const api=Object.freeze({visible,lots,quote,open,overview,actions,card});g.campaignRenewal219=api;
  return api;
 }
 const api=Object.freeze({TEXTS,install});root.DeadwallCampaignRenewal219=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.DEADWALL&&root.document&&root.DEADWALL.expansions)install(root.DEADWALL);
})(globalThis);
