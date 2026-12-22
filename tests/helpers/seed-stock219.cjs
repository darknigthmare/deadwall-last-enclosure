'use strict';
// Stock d'un gisement tel que la graine l'a généré. Depuis `biomeNature219`, la richesse du milieu (±15 %) est posée à la
// fondation sur les vrais gisements, qui gardent leur quantité générée dans `origin219`. L'écart doit être exactement ce
// facteur, sur un gisement plein, et jamais sur un petit décor : une empreinte figée reste donc comparable au bit près.
const assert=require('node:assert/strict'),C=require('../../src/core.js');
function seedStock(n){
  if(n.origin219===undefined)return{amount:n.amount,maxAmount:n.maxAmount};
  const D=C.BiomeNature219Rules.deposits;
  assert.equal(n.sceneryKind,undefined,`${n.id} : un petit décor ne reçoit pas la richesse`);
  assert.ok([D.rich,D.poor].some(k=>n.maxAmount===n.origin219*k),`${n.id} : écart hors règle`);
  assert.equal(n.amount,n.depleted?0:n.maxAmount,`${n.id} : gisement entamé à la fondation`);
  return{amount:n.depleted?0:n.origin219,maxAmount:n.origin219};
}
module.exports={seedStock};
