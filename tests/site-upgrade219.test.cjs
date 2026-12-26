'use strict';
/* Action « RANGER LES LIEUX RÉGIONAUX » : transaction, refus hors du dépôt, rechargement, butin déjà pris. */
const test=require('node:test'),assert=require('node:assert/strict');
require('../src/core.js');require('../src/codex-context160.js');
const Ops=require('../src/world-pack131.js'),ContextOps=require('../src/context-operations160.js');
const {boot127}=require('./helpers/expansions127.cjs'),{standAt}=require('./helpers/physical-fixtures.cjs');
const copy=v=>JSON.parse(JSON.stringify(v)),checkpoint=g=>{const d=copy(g.serialize());delete d.timestamp;return d;};
const ID='siteDesign219',action=g=>g.worldOps131.actions().find(a=>a.id===ID);
let g; // une seule campagne, menée de la révision 12 à la 14 : la même transaction que le joueur
function campaign(){const {game:g}=boot127();Ops.install(g);ContextOps.install(g);g.startNew('standard','17117');standAt(g,g.player,g.core());g.input.keys.clear();g.input.pressed.clear();
 for(const r of[g.worldOps131.activateTerritories160(),g.worldOps131.upgradeDetails159(12)])assert.equal(r.ok,true,r.reason);return g;}

test('l’action attend la révision 13 et ne touche à rien avant',()=>{
 g=campaign();const before=checkpoint(g),a=action(g);
 assert.equal(a.label,'RANGER LES LIEUX RÉGIONAUX');assert.equal(a.disabled,true);assert.match(a.reason,/révision 13/);assert.equal(a.run().ok,false);assert.deepEqual(checkpoint(g),before);
});
test('refus en région, loin du dépôt et pendant un rechargement d’arme : état inchangé',()=>{
 assert.equal(g.worldOps131.upgradeDetails159(13).ok,true);const refused=why=>{const before=checkpoint(g),q=action(g);assert.equal(q.disabled,true,why);assert.equal(q.run().ok,false,why);assert.match(q.reason,/dépôt/,why);assert.deepEqual(checkpoint(g),before,why);};
 g.player.reload=1;refused('rechargement');g.player.reload=0;
 const away=copy(g.serialize()),home=copy(away);Object.assign(away.frontier,{active:true,anchor:{x:g.player.x,y:g.player.y}});assert.equal(g.restoreSave(away),true);assert.equal(g.frontier.position().active,true);refused('en région');
 assert.equal(g.restoreSave(home),true);assert.equal(action(g).disabled,false,action(g).reason);
});
test('transaction : échec sans trace, réussite limitée à la révision, butin pris conservé après rechargement',()=>{
 const W=g.frontier.world(),data=copy(g.serialize());
 // Un contenant vidé et un contenant entamé, dans deux lieux que la finition déplace réellement.
 const next=require('../src/frontier-world.js').create(data.worldSeed,data.frontier.generation,{detailVersion:14,ecologyVersion:data.frontier.ecologyVersion??0,hydrologyVersion:data.frontier.hydrologyVersion??0,...(data.frontier.landscape189?{landscape189:data.frontier.landscape189}:{})});
 const moved=[];for(const p of W.pois){const a=W.plan(p,0).objects,b=next.plan(p,0).objects,i=a.findIndex((o,k)=>o.amount>1&&(o.x!==b[k].x||o.y!==b[k].y));if(i>=0)moved.push({p,id:a[i].id,amount:a[i].amount,to:[b[i].x,b[i].y]});if(moved.length===2)break;}
 assert.equal(moved.length,2);const taken={[moved[0].id]:moved[0].amount,[moved[1].id]:1};Object.assign(data.frontier.taken,taken);data.frontier.seen.push(...moved.map(m=>m.p.id));assert.equal(g.restoreSave(data),true);
 const before=checkpoint(g),region=g.frontier.world(),home=g.world,restore=g.restoreSave;
 for(const broken of[()=>false,()=>{throw Error('écriture impossible');}]){g.restoreSave=broken;try{assert.equal(action(g).run().ok,false);assert.equal(g.world,home);assert.equal(g.frontier.world(),region);assert.deepEqual(checkpoint(g),before);}finally{g.restoreSave=restore;}}
 assert.equal(action(g).run().ok,true);const expected=copy(before);expected.frontier.detailVersion=14;assert.deepEqual(checkpoint(g),expected);
 const check=()=>{const w=g.frontier.world();assert.equal(g.frontier.snapshot().detailVersion,14);for(const m of moved){const o=w.plan(w.pois.find(p=>p.id===m.p.id),0).objects.find(o=>o.id===m.id);assert.deepEqual([o.x,o.y],m.to);assert.equal(o.amount,m.amount);assert.equal(g.frontier.takenAmount(m.id),taken[m.id]);}};
 check();assert.equal(g.save(false),true);g.returnToMenu();assert.equal(g.load(),true);assert.deepEqual(checkpoint(g),expected);check();
 const again=action(g);assert.equal(again.disabled,true);assert.match(again.reason,/déjà actifs/);assert.equal(again.run().ok,false);
});
