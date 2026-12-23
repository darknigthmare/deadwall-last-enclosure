'use strict';
// K42 : fiches des bâtiments et des zones. Le test échoue si un bâtiment n'a pas de fiche, si une fiche cite quelque chose
// qui n'existe pas, si un texte recopie un nombre, ou si un statut du Codex contredit le code.
const test=require('node:test'),assert=require('node:assert/strict');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
const {g,doc}=bootDocument134();g.startNew('standard','17117',undefined,undefined,true);g.campaignIntro132.skip();
const C=globalThis.DeadwallCore,Q=globalThis.DeadwallCodexGuide219,D=globalThis.DeadwallCodexGuide219Data,G=globalThis.DeadwallFrontierGeometry,R=globalThis.DeadwallCodex3000Runtime,X=globalThis.DeadwallCodexContext160;
const section=doc.getElementById('field-world-codex'),control=id=>doc.getElementById(id);
const cards=()=>section.querySelectorAll('article'),card=id=>cards().find(n=>n.dataset.codexId===id),rows=f=>Object.fromEntries(f.rows);
// Le document de test ne cumule pas le texte des enfants.
const say=n=>[n.textContent||'',...[...(n.children||[])].map(say)].join(' ');
const snapshot=()=>{const d=g.serialize();delete d.timestamp;return JSON.stringify(d);};
const set=(id,value,event='change')=>{control(id).value=value;control(id).dispatchEvent?.({type:event});if(control(id).dispatch)control(id).dispatch(event);};

test('chaque bâtiment de la partie a une fiche complète, calculée depuis ses règles',()=>{
 const fiches=new Map(Q.buildings(g).map(f=>[f.ref,f]));assert.deepEqual([...fiches.keys()].sort(),Object.keys(C.BUILDINGS).sort());
 for(const [id,f]of fiches){
  const d=g.world.definition(id)||C.BUILDINGS[id],r=rows(f);
  assert.equal(f.title,d.name);assert.ok(f.place.length>15&&f.avoid.length>15,id+' : conseil de pose manquant');assert.equal(f.provisoire,true);
  assert.ok(r['Emprise'].startsWith(d.size[0]+' × '+d.size[1]+' cases'),id);assert.equal(r['Âge'],C.tierLabel(d.unlockTier||0));
  if(id!=='core'&&!f.upgradeOnly)for(const [k,n]of Object.entries(d.cost))assert.ok(r['Coût'].replace(/ /g,'').includes(n+C.RESOURCE_META[k].label.toLowerCase()),id+' '+k+' : '+r['Coût']);
  for(const [key,label]of [['housing','Logement'],['storage','Stockage'],['production','Produit'],['powerGen','Énergie fournie'],['powerUse','Énergie demandée'],['range','Tir'],['battery','Réserve électrique']])assert.equal(!!d[key],Object.hasOwn(r,label),id+' : '+label);
  if(d.requires)assert.ok(f.asks.some(t=>t.includes(C.BUILDINGS[d.requires].name)),id);
  if(d.requires)assert.ok(fiches.get(d.requires).opens.join(' ').includes(d.name),d.requires+' ouvre '+id);
 }
});
test('aucune valeur recopiée dans les textes, aucune référence inconnue',()=>{
 const strings=[],walk=v=>{if(typeof v==='string')strings.push(v);else if(v&&typeof v==='object')Object.values(v).forEach(walk);};walk(D);
 for(const s of strings)assert.doesNotMatch(s.replace(/D-17/g,''),/\d/,'nombre recopié : '+s);
 assert.deepEqual(Object.keys(D.BUILDINGS).filter(id=>!C.BUILDINGS[id]),[]);
 assert.deepEqual(Object.keys(D.PLACES).sort(),G.PRESETS.map(p=>p.id).sort());
 assert.deepEqual(Object.keys(D.BIOMES).sort(),[...C.BiomeRules135.defs,...C.EcologyRules164.defs].map(b=>b.id).sort());
 assert.deepEqual(Object.keys(D.WATERS).sort(),Object.keys(C.Hydrology165Rules.kinds).sort());
 assert.deepEqual(Object.keys(D.TOWNS).sort(),Object.keys(C.WorldTownRules141.required).sort());
 assert.deepEqual(Object.keys(D.QUARTERS).sort(),C.TERRITORY_SECTORS.map(s=>s.id).sort());
 assert.deepEqual(Object.keys(D.BANDS).sort(),C.WorldGradient219Rules.bands.map(b=>b.id).sort());
 const families=new Set(R.records.map(r=>D.FAMILY_ALIASES[r.family]||r.family));assert.deepEqual([...families].sort(),Object.keys(D.FAMILIES).sort());
 const ids=Q.zones().map(z=>z.id);assert.equal(new Set(ids).size,ids.length);
 for(const [author,zone]of Object.entries(D.AUTHOR)){assert.ok(ids.includes('zone219-'+zone),author+' → '+zone);assert.ok(['pilote','jouable'].includes(g.worldCodex.entries.find(e=>e.id===author)?.status),author);}
 for(const z of Q.zones()){assert.deepEqual(z.rows.map(r=>r[0]),['On y trouve','Danger','Accès','Moment'],z.id);assert.ok(z.rows.every(r=>r[1].length>5)&&z.summary.length>10,z.id);assert.ok(z.gives.every(k=>C.RESOURCE_META[k]),z.id);assert.doesNotMatch(z.rows.flat().join(' ')+z.summary,/undefined|NaN|\bnull\b/,z.id);}
 for(const f of Q.buildings(g))assert.doesNotMatch(JSON.stringify(f),/undefined|NaN/,f.id);
});
test('chaque lieu réellement généré relève d’une zone',()=>{
 const zones=Q.zones(g).filter(z=>z.match),orphans=g.frontier.world().pois.filter(p=>!zones.some(z=>!z.id.startsWith('zone219-milieu-')&&z.match(p))&&!p.campaign205);
 assert.deepEqual(orphans.slice(0,5).map(p=>p.type),[]);
 assert.ok(g.frontier.world().pois.every(p=>zones.some(z=>z.id==='zone219-milieu-'+p.biome)));
});
test('statuts du Codex : ce que le code génère n’est plus dit absent, le reste reste un projet',()=>{
 const entry=id=>g.worldCodex.entries.find(e=>e.id===id),biomes=[...C.BiomeRules135.defs,...C.EcologyRules164.defs].map(b=>b.id),contexts=new Set(R.records.map(r=>X.get(r.id)?.context160));
 const proof={marais:biomes.includes('wetland'),clairiere:!!C.EcologyRules141.habitats.clearing,'terre-aride':contexts.has('terre-aride'),falaises:C.WorldRelief217Rules.escarpments.length>0};
 for(const [id,present]of Object.entries(proof))assert.equal(entry(id).status,present?'pilote':'plan',id);
 for(const id of ['neige','camp-allie','camp-hostile'])assert.equal(entry(id).status,'plan',id);
 for(const id of ['riviere','lac','plage','port','montagne'])assert.doesNotMatch(entry(id).source,/aucun|essentiellement plan|^Conception\.$/i,id+' : le code génère déjà une partie de ce lieu');
});
test('guide du joueur : fiches en tête, doublons d’auteur masqués, notes internes jamais montrées',()=>{
 const before=snapshot();g.worldCodex.open();
 assert.ok(cards()[0].dataset.codexId.startsWith('batiment219-'));
 set('worldCodexSearch','dispensaire','input');assert.ok(card('zone219-lieu-clinic'));assert.equal(card('place135-clinic'),undefined);assert.equal(card('seed157-clinic'),undefined);
 set('worldCodexSearch','FERME protegee','input');const farm=card('batiment219-farm');assert.ok(farm);assert.match(say(farm),/Où le poser/);assert.equal(card('city159-building:farm'),undefined);
 assert.doesNotMatch(say(farm),/provisoire|Contrôle de cohérence|Portée et référence/);
 assert.ok(g.worldCodex.entries.some(e=>e.id==='city159-building:farm'),'la fiche historique reste dans les données');
 assert.equal(snapshot(),before);
});
test('CONSTRUIRE ouvre le catalogue sur le bâtiment ; le catalogue et l’inspection ramènent à la fiche',()=>{
 assert.equal(g.worldCodex.openFiche('batiment219-farm'),true);assert.equal(cards()[0].dataset.codexId,'batiment219-farm');
 const build=cards()[0].querySelectorAll('button').find(b=>b.dataset.guideAction219==='build');assert.equal(build.disabled,false);control('buildSearch').value='tour';const stock=JSON.stringify(g.resources);build.click();
 assert.equal(g.currentCategory,C.BUILDINGS.farm.category);assert.deepEqual([...g.ui.buildCategories.children].filter(n=>n.classList.contains('active')).map(n=>n.dataset.category),[C.BUILDINGS.farm.category]);assert.ok([...g.ui.buildList.children].some(n=>n.dataset.buildId==='farm'&&!n.classList.contains('coord-filtered')));assert.equal(JSON.stringify(g.resources),stock,'ouvrir ne paie rien');
 g.worldCodex.openFiche('batiment219-megaTower');const far=cards()[0];assert.match(say(far),/à atteindre/);assert.equal(far.querySelectorAll('button').find(b=>b.dataset.guideAction219==='build').disabled,true);
 g.cityCatalogueUI150.open();g.cityCatalogueUI150.selectAge(0);
 g.cityCatalogueUI150.element.querySelectorAll('button').find(b=>b.dataset.catalogueFiche219==='house').click();assert.equal(cards()[0].dataset.codexId,'batiment219-house');
 const core=[...g.world.buildings.values()].find(b=>b.type==='core');g.showCommand(false);g.selectBuilding(core);g.updateSelectionUI();control('selectionFiche219').click();assert.equal(cards()[0].dataset.codexId,'batiment219-core');
 assert.equal(g.worldCodex.openFiche('batiment219-inconnu'),false);
});
test('utile maintenant : seulement ce qui répond à un besoin et se construit à cet âge',()=>{
 g.worldCodex.open();const wants=Q.needs(g);assert.ok(wants.length);
 const useful=Q.find({now:true},g);assert.ok(useful.length&&useful.length<Q.find({},g).length/2);
 for(const f of useful){assert.ok(Q.reasons(f,g,wants).length);if(f.kind==='building')assert.ok(f.tier<=g.tier.id&&(!C.BUILDINGS[f.ref].requires||g.world.has(C.BUILDINGS[f.ref].requires)),f.ref);}
 const all={...g.resources};for(const k of C.RESOURCE_KEYS)g.resources[k]=g.storage*.99;g.resources.food=0;
 assert.ok(Q.find({now:true},g).some(f=>f.ref==='farm'));Object.assign(g.resources,all);
});
test('les lieux inconnus restent inconnus',()=>{
 const world=g.frontier.world(),clinic=Q.zones(g).find(z=>z.id==='zone219-lieu-clinic');
 const site=world.pois.find(p=>p.type==='clinic');assert.deepEqual(Q.knownPlaces(clinic,g),[]);
 const fake={...g,frontier:{...g.frontier,discoveries:()=>[site.id]}};assert.deepEqual(Q.knownPlaces(clinic,fake).map(p=>p.id),[site.id]);
 g.worldCodex.openFiche(clinic.id);assert.match(say(cards()[0]),/Aucun lieu de ce type repéré/);assert.equal(say(cards()[0]).includes(site.name),false);
 assert.ok(!Q.zones(g).some(z=>['zone219-plateaux','zone219-cols','zone219-distance-far'].includes(z.id)),'zones du monde sans bord réservées à ces campagnes');
});
