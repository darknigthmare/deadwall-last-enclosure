'use strict';
// Graines au décor saturé (docs/GAME_BIBLE.md §11.2, §11.4) : elles doivent démarrer avec LEUR
// carte, se jouer, se sauvegarder et se reprendre, sans passer par la reprise de carte
// (src/map-recovery216.js), qui reste chargée comme filet de sécurité.
const test=require('node:test'),assert=require('node:assert/strict');
const {bootDocument134}=require('../scripts/qa-startup134.cjs');
// Les trois graines relevées par la CI, plus la carte la plus saturée d'un balayage de 5 012 graines
// (cinq pièces replacées au palier d'un demi-mètre de C.Scenery217Rules).
const SEEDS=['3033422227','139741324','4075956896','3782534468'];
const DT=1/30;
const current=(g,seed)=>g.startNew('standard',seed,'classic','classic',true);
const rows=g=>g.world.nodes.map(n=>[n.id,n.type,n.sceneryKind||'',n.x,n.y,n.amount,n.depleted?1:0]);

test('218 les graines relevées démarrent avec leur carte, se jouent, se sauvegardent et se reprennent',{timeout:900000},()=>{
  const {g}=bootDocument134();assert.ok(g.mapRecovery216,'le filet de sécurité reste chargé');
  let drawn=0;const draw=g.freshMapSeed.bind(g);g.freshMapSeed=()=>{drawn++;return draw();};
  const notes=[],notify=g.notify.bind(g);g.notify=(text,tone)=>{notes.push(String(text));return notify(text,tone);};
  for(const seed of SEEDS){
    notes.length=0;
    assert.notEqual(current(g,seed),false);g.campaignIntro132?.skip?.();
    assert.equal(g.state,'playing');assert.equal(g.world.seed,Number(seed),'la carte porte la graine demandée');
    assert.equal(g.exploration125.plan.seed,Number(seed),'le plan des abords est celui de la graine');
    assert.equal(g.mapRecovery216.last(),null,'aucune reprise de carte');assert.equal(drawn,0,'aucune autre graine tirée');
    assert.equal(notes.some(text=>text.includes('ne pouvait pas accueillir')),false,'aucune annonce de reprise');
    // Jouable : la simulation avance, le Commandant reste dans le monde.
    const start={x:g.player.x,y:g.player.y};
    g.input.keys.add('KeyD');
    for(let i=0;i<180;i++)g.update(DT);
    g.input.keys.delete('KeyD');
    assert.equal(g.state,'playing',`graine ${seed} : la partie s’interrompt`);
    assert.ok(Number.isFinite(g.player.x)&&Number.isFinite(g.player.y));
    assert.ok(g.player.x>=0&&g.player.y>=0&&g.player.x<=g.local.size&&g.player.y<=g.local.size,`graine ${seed} : Commandant hors du monde`);
    assert.ok(Math.hypot(g.player.x-start.x,g.player.y-start.y)>1,`graine ${seed} : le Commandant ne se déplace pas`);
    // Sauvegarde et reprise : la carte de la graine revient au bit près.
    const before=rows(g),runId=g.runId;
    assert.equal(g.save(false),true);g.returnToMenu();assert.equal(g.load(),true);g.campaignIntro132?.skip?.();
    assert.equal(g.runId,runId);assert.equal(g.world.seed,Number(seed));
    assert.deepEqual(rows(g),before,`graine ${seed} : Continuer a déplacé le décor`);
    assert.equal(drawn,0);assert.equal(g.mapRecovery216.last(),null);
  }
});

test('218 la recette de carte rejouée redonne la même carte, sans reprise',{timeout:600000},()=>{
  const {g}=bootDocument134();
  let drawn=0;const draw=g.freshMapSeed.bind(g);g.freshMapSeed=()=>{drawn++;return draw();};
  assert.notEqual(current(g,SEEDS[1]),false);g.campaignIntro132?.skip?.();
  const first=rows(g);
  assert.notEqual(g.replayCurrentMap(),false);g.campaignIntro132?.skip?.();
  assert.equal(g.world.seed,Number(SEEDS[1]));assert.deepEqual(rows(g),first);
  assert.equal(drawn,0);assert.equal(g.mapRecovery216.last(),null);
});
