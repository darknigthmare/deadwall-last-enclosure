'use strict';
// Monde sans bord ordinaire : tournée, bureau et matériel posé à l'ouest ou au nord de D-17 n'empêchent jamais de sauvegarder.
const test=require('node:test'),assert=require('node:assert/strict'),{bootDocument134}=require('../scripts/qa-startup134.cjs');
const{g}=bootDocument134(),C=globalThis.DeadwallCore,F=globalThis.DeadwallFactions217,copy=v=>JSON.parse(JSON.stringify(v));
test('tournée et bureau en monde sans bord : étapes gardées, budget calculé, noms étrangers refusés',()=>{
 g.startNew('standard','17117','classic','classic',true,undefined,true);g.campaignIntro132?.skip?.();const w=g.frontier.world();assert.equal(w.unbounded,true);assert.equal(w.surveyed,false);assert.equal(w.blind('K9_9:site:0'),false);
 const list=F.around(w),stops=[list[0],list.at(-1)].map(p=>p.id);g.frontier.revealSites(stops);for(const id of stops)assert.equal(g.fieldAtlas.add(id),true);assert.equal(g.fieldAtlas.overview().districts.length,4);
 const plan=g.fieldAtlas.planning();assert.equal(plan.legs.length>0,true);const d=g.serialize();assert.deepEqual(d.fieldAtlas.tour.stops,stops);assert.equal(g.restoreSave(copy(d)),true);assert.deepEqual(g.fieldAtlas.snapshot().tour.stops,stops);
 for(const edit of [q=>q.fieldAtlas.tour.stops.push('K0_0:site:9999'),q=>{q.fieldAtlas.reports=[{id:list[2].id,town:'t0',at:1}];},q=>{const o=C.FieldAtlas.districts(w).find(t=>t.id!==C.FieldAtlas.district(list[2],w).id);q.fieldAtlas.reports=[{id:list[2].id,town:o.id,at:1}];}]){const q=copy(d);edit(q);assert.throws(()=>globalThis.DeadwallSave.validate(q));}
});
test('torche posée en coordonnées négatives : la partie se sauvegarde et se relit',()=>{
 const d=g.serialize(),torch=C.NightGearRules.types.torch;d.nightGear={version:1,serial:2,devices:[{id:1,kind:'torch',location:'placed',left:torch.duration,on:false,used:false,domain:'region',x:-300,y:-900,z:0,inside:null,angle:0}]};
 assert.equal(g.restoreSave(copy(d)),true);assert.deepEqual(g.serialize().nightGear.devices,d.nightGear.devices);
 const old=copy(d);old.frontier={...old.frontier,generation:5};assert.throws(()=>globalThis.DeadwallSave.validate(old),'une région finie garde ses bornes');
});
