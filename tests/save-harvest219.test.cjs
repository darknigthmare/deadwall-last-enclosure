'use strict';
// Un ouvrier dont le gisement vient d'être vidé par un autre garde le même état après sauvegarde et relecture.
const test=require('node:test'),assert=require('node:assert/strict');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
test('sauvegarde : une récolte sur un gisement épuisé, disparu ou d’un autre type se relit à l’identique',()=>{
 bootDocument134();const g=globalThis.DEADWALL,S=globalThis.DeadwallSave;g.startNew('standard','17117');g.campaignIntro132?.skip?.();
 const units=()=>S.validate(JSON.parse(JSON.stringify(g.serialize()))).units,u=()=>g.units.find(x=>x.kind==='worker'),node=g.world.nodes.find(n=>!n.depleted),id=node.id;
 const trip=(want,setup)=>{const w=u();Object.assign(w,{state:'gather',targetNode:id,carry:0,carryType:null});setup(w);const live=w.state,saved=units(),row=saved.find(x=>x.id===w.id);assert.deepEqual([row.state,row.targetNode],want);assert.equal(w.state,live,'écrire la partie ne change pas l’ouvrier');assert.equal(g.restoreSave(JSON.parse(JSON.stringify(g.serialize())))!==false,true);assert.deepEqual(units(),saved);};
 trip(['gather',id],()=>{});
 trip(['return',-1],w=>{w.carry=3;w.carryType=node.type==='wood'?'scrap':'wood';});
 trip(['idle',-1],w=>{w.targetNode=999999999;});
 const live=g.world.nodes.find(n=>n.id===id);live.amount=0;live.depleted=true;
 trip(['idle',-1],()=>{});
 trip(['return',-1],w=>{w.carry=3;w.carryType=live.type;});
});
