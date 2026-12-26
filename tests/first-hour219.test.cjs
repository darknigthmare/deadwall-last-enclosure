'use strict';
/* Première heure (docs/GAME_BIBLE.md §6) : un joueur seul, campagne neuve, jeu complet dans l'ordre livré.
   La stratégie n'agit que par les commandes du joueur : touches, souris, poser, recruter, ordre des ouvriers, réparer.
   Aucune aide : ni ressource, ni munition, ni téléportation, ni ennemi retiré, ni réglage changé. Seul le hasard hors
   carte est figé, comme dans les autres bancs. Ce n'est pas une partie humaine : elle dit que le parcours se termine et
   en combien de temps de jeu, pas qu'il est agréable. */
const test = require('node:test'), assert = require('node:assert/strict');
const SEED = '17117', STEP = .04, HOUR = 3600, WAVES = 3, RING = 4;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

async function play({ seed = SEED, difficulty = 'standard', horizon = HOUR, trace = null } = {}) {
  const realNow = Date.now, realRandom = Math.random; let ticks = 0;
  Date.now = () => 1.8e12 + ++ticks;
  try {
    const { bootDocument134 } = require('../scripts/qa-startup134.cjs'), { g } = bootDocument134(), C = globalThis.DeadwallCore;
    const entropy = new C.Random(814721); Math.random = () => entropy.next();
    await new Promise(done => setTimeout(done, 50)); // modules montés après le chargement (enceintes, ciel…)
    assert.notEqual(g.startNew(difficulty, seed), false); g.campaignIntro132?.skip?.();
    const routeBetween = globalThis.DeadwallRecon.routeBetween, player = g.player, core = () => g.core(), T = C.TILE;
    const marks = {}, notes = [], refusals = {}, mark = id => { if (!(id in marks)) { marks[id] = Math.round(g.elapsed); trace?.(id, g); } };
    const notify = g.notify; g.notify = function (text, ...rest) { notes.push([Math.round(g.elapsed), String(text)]); return notify.call(this, text, ...rest); };
    // Enceinte carrée au plus près du centre, une porte au milieu du côté est.
    const c0 = { x: Math.round(core().x / T) - 2 - RING, y: Math.round(core().y / T) - 2 - RING }, side = 3 + 2 * RING, gate = { x: c0.x + side, y: c0.y + RING + 1 }, cells = [];
    for (let i = 0; i <= side; i++) for (const [x, y] of [[c0.x + i, c0.y], [c0.x + i, c0.y + side], [c0.x, c0.y + i], [c0.x + side, c0.y + i]])
      if (!cells.some(c => c.x === x && c.y === y) && !(x === gate.x && (y === gate.y || y === gate.y + 1))) cells.push({ x, y });
    const outer = []; for (let x = c0.x - 1; x <= c0.x + side + 1; x++) for (let y = c0.y - 1; y <= c0.y + side + 1; y++) if ((x < c0.x || y < c0.y || x > c0.x + side || y > c0.y + side) && !(x > c0.x + side && (y === gate.y || y === gate.y + 1))) outer.push({ x, y });
    const stakes = []; for (let i = -2; i <= side + 2; i += 2) for (const [x, y] of [[c0.x + side + 3, c0.y + i], [c0.x + i, c0.y + side + 3], [c0.x - 3, c0.y + i], [c0.x + i, c0.y - 3]]) stakes.push({ x, y });
    const inside = p => p.x > c0.x * T && p.x < (c0.x + side + 1) * T && p.y > c0.y * T && p.y < (c0.y + side + 1) * T;
    const has = type => [...g.world.buildings.values()].filter(b => b.type === type).length, done = type => [...g.world.buildings.values()].some(b => b.type === type && b.completed);
    const affordable = (cost, keep = {}) => Object.entries(cost).every(([k, v]) => g.resources[k] >= v + (keep[k] || 0));
    const live = kind => g.units.filter(u => !u.dead && u.kind === kind).length, first = new Set(g.units.map(u => u.id));
    // Une pose passe par la commande du joueur et doit coûter exactement son prix.
    function put(type, x, y, rot = 0) {
      const def = g.world.definition(type) || C.BUILDINGS[type]; if (!affordable(def.cost) || !g.world.placement(def, x, y, rot).valid) return false;
      const before = { ...g.resources }; if (!g.placeOne(type, x, y, rot)) { refusals[type] = (refusals[type] || 0) + 1; return false; }
      for (const [k, v] of Object.entries(def.cost)) assert.ok(Math.abs(before[k] - g.resources[k] - v) < 1e-6, type + ' payé'); return true;
    }
    function near(type, within) {
      const def = C.BUILDINGS[type], out = [];
      for (let x = c0.x - 12; x <= c0.x + side + 12; x++) for (let y = c0.y - 12; y <= c0.y + side + 12; y++) {
        const a = { x: x * T, y: y * T }, b = { x: (x + def.size[0]) * T, y: (y + def.size[1]) * T }, m = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        const inRing = x > c0.x && y > c0.y && x + def.size[0] <= c0.x + side && y + def.size[1] <= c0.y + side, outRing = x > c0.x + side + 1 || y > c0.y + side + 1 || x + def.size[0] < c0.x || y + def.size[1] < c0.y;
        if (within ? inRing : outRing) out.push({ x, y, d: dist(m, core()) });
      }
      out.sort((a, b) => a.d - b.d || a.y - b.y || a.x - b.x); return out.find(c => g.world.placement(def, c.x, c.y, 0).valid);
    }
    const PLAN = [['house', true], ['ring'], ['farm', false], ['lumber', false], ['scrapyard', false], ['watchtower', true], ['pieux'], ['watchtower', true], ['warehouse', false], ['double'], ['house', false]];
    const ringMissing = () => cells.filter(c => !g.world.atCell(c.x, c.y)).concat(g.world.atCell(gate.x, gate.y) ? [] : [{ ...gate, gate: true }]);
    let wanted = { wood: 60 };
    function manage() {
      if (g.phase === 'assault') { if (g.workerOrder !== 'retreat') g.setWorkerOrder('retreat'); return; }
      if (g.workerOrder !== 'auto') g.setWorkerOrder('auto');
      const seen = {}; wanted = null;
      for (const [type, within] of PLAN) {
        if (type === 'ring') {
          const todo = ringMissing(); if (!todo.length) continue;
          for (const c of todo) { const ok = c.gate ? put('gate', c.x, c.y, 1) : put('woodWall', c.x, c.y); if (!ok) { wanted = c.gate ? { wood: 25, scrap: 25 } : { wood: 80 }; break; } }
          if (wanted) break; continue;
        }
        // Deuxième épaisseur de palissade, contre la première, la porte restant libre.
        if (type === 'double') { for (const c of outer) if (!g.world.atCell(c.x, c.y) && !put('woodWall', c.x, c.y) && !affordable({ wood: 8 })) { wanted = { wood: 80 }; break; } if (wanted) break; continue; }
        // Pieux à deux cases du mur, un sur deux, tout autour : la seule défense sans munition du début de partie.
        if (type === 'pieux') { for (const { x, y } of stakes) { if (!g.world.atCell(x, y) && !put('spikes', x, y) && !affordable({ wood: 10, scrap: 6 })) { wanted = { wood: 60, scrap: 40 }; break; } } if (wanted) break; continue; }
        seen[type] = (seen[type] || 0) + 1; const def = C.BUILDINGS[type];
        if (has(type) >= seen[type] || def.unlockTier > g.tier.id || def.requires && !g.world.has(def.requires)) continue;
        if (g.world.incomplete().length > 3) break;
        const at = affordable(def.cost) && near(type, within); if (!at || !put(type, at.x, at.y)) { wanted = def.cost; if (affordable(def.cost)) continue; break; }
      }
      wanted ||= { wood: 200, scrap: 200, stone: 100, food: 150 };
      if (live('worker') < 6 && g.canRecruit('worker') && affordable(C.SURVIVORS.worker.cost, { food: 25 }) && g.recruit('worker')) mark('recrutement');
      if (live('soldier') < 4 && g.canRecruit('soldier') && affordable(C.SURVIVORS.soldier.cost, { food: 25, ammo: 150 })) g.recruit('soldier');
      // Doctrine : la première commande de recherche rapporte aussi des munitions (objectif « Organiser la recherche »).
      for (const id of ['logistics', 'fortification']) if (!g.hasResearch(id) && g.world.incomplete().length === 0) g.launchResearch(id);
      for (const b of g.world.buildings.values()) if (b.completed && b.health < b.maxHealth * .6 && affordable({ wood: 20, scrap: 20 }) && g.structureActionStatus('repair', b)?.ok) { g.selectBuilding(b); g.repairSelected(); g.selectBuilding(null); break; }
    }
    let goal = null, route = null, routeKey = '', routeAt = -9, unreachable = new Map();
    function choose() {
      const carried = Object.values(player.carry).reduce((n, v) => n + v, 0), siege = g.phase === 'assault' || g.phase === 'warning' && g.phaseTime < 12;
      // Au loin, le chargeur ne se remplit que de ce que l’on porte : bas, on revient au dépôt. Un rempart sur lequel on se tient
      // ne peut pas être mis en service (le jeu le dit) : on s’en écarte.
      if (!siege && player.magazine[player.weapon] < 4 && g.resources.ammo >= 12) return { at: core(), reach: 72 };
      if (!siege && g.world.incomplete().some(b => b.completionBlocked && dist(b, player) < 60)) return { at: core(), reach: 36 };
      if (carried >= 30 || siege && !(g.zombies.length && g.zombies.length <= 6 && !g.spawnQueue.length && !C.spawnCount(g.pendingSpawns))) { const z = g.phase === 'assault' && inside(player) && carried < 1 && g.zombies.filter(z => !z.dead && dist(z, player) < 420).sort((a, b) => dist(a, player) - dist(b, player))[0]; return z ? { at: z, reach: 40 } : { at: core(), reach: 72 }; }
      // Traînards : comme un joueur, on va chercher les derniers infectés pour finir la vague.
      if (siege) { const z = g.zombies.filter(z => !z.dead).sort((a, b) => dist(a, player) - dist(b, player))[0]; return z ? { at: z, reach: player.magazine[player.weapon] ? 200 : 40 } : { at: core(), reach: 72 }; }
      const open = e => (unreachable.get(e.id) || 0) < g.elapsed, site = g.world.incomplete().filter(open).sort((a, b) => dist(player, a) - dist(player, b))[0];
      if (site) return { at: site, reach: 48 };
      const score = n => dist(player, n) * (g.resources[n.type] < (wanted?.[n.type] || 0) ? .3 : 1) * (n.type === 'food' && g.resources.food < 45 ? .3 : 1);
      const node = g.world.nodes.filter(n => !n.depleted && open(n) && dist(n, core()) < 1100 && g.resources[n.type] < g.storage - 1).sort((a, b) => score(a) - score(b) || a.id - b.id)[0];
      return node ? { at: node, reach: 40 } : { at: core(), reach: 72 };
    }
    function act(step) {
      const input = g.input; input.keys.clear(); input.mouseDown = false; if (player.dead) return;
      const z = g.zombies.filter(z => !z.dead && dist(z, player) < 260).sort((a, b) => dist(a, player) - dist(b, player) || a.id - b.id)[0];
      if (z) {
        input.mouseX = (z.x - g.camera.x) * g.camera.zoom + g.width / 2; input.mouseY = (z.y - g.camera.y) * g.camera.zoom + g.height / 2; input.mouseDown = dist(z, player) > 44 && dist(z, player) < (inside(player) ? 170 : 130);
        if (dist(z, player) < 48) input.pressed.add('Space');
      }
      if (player.magazine[player.weapon] < 1 && g.playerOps131.reloadAvailable() >= 1 || player.magazine[player.weapon] < 5 && !(z && dist(z, player) < 200)) input.pressed.add('KeyR');
      if (step % 25 === 0 || !goal || goal.at.dead || goal.at.depleted || goal.at.completed && goal.at.type !== 'core') goal = choose();
      let to = goal.at;
      if (z && dist(z, player) < 90 && !inside(player)) { to = { x: 2 * player.x - z.x, y: 2 * player.y - z.y }; input.keys.add('ShiftLeft'); }
      else if (goal.at.kind ? dist(goal.at, player) < goal.reach : g.workerCanWorkAt(player, goal.at, goal.reach)) to = null;
      else {
        const service = goal.at.kind ? goal.at : g.fieldcraft.service(player, goal.at) || goal.at, key = Math.floor(service.x / T) + ':' + Math.floor(service.y / T) + ':' + g.world.navigationVersion;
        if (key !== routeKey && g.elapsed - routeAt > .5 || g.elapsed - routeAt > 2) {
          const r = routeBetween(g, player, { x: service.x, y: service.y, reach: goal.reach || 12 }); routeKey = key; routeAt = g.elapsed; route = r.ok ? r.path.slice(1) : null;
          if (!r.ok && goal.at !== core() && goal.at.id != null) { unreachable.set(goal.at.id, g.elapsed + 30); goal = null; }
        }
        while (route?.length && dist(player, route[0]) < 6) route.shift(); to = route?.length ? route[0] : service;
      }
      if (to && g.phase === 'assault' && inside(player) && goal?.at.kind && z && dist(z, player) < 48) to = null;
      if (to) { const dx = to.x - player.x, dy = to.y - player.y; if (Math.abs(dx) > 2.5) input.keys.add(dx < 0 ? 'KeyA' : 'KeyD'); if (Math.abs(dy) > 2.5) input.keys.add(dy < 0 ? 'KeyW' : 'KeyS'); }
      // Recharger demande de rester sur place, sans manipuler.
      if (player.reload > 0 && !(z && dist(z, player) < 90)) { for (const k of ['KeyW', 'KeyA', 'KeyS', 'KeyD']) input.keys.delete(k); return; }
      input.keys.add('KeyE');
    }
    const overlays = {}, carriedBy = new Map(), waves = []; let downs = 0, was = false, maxZombies = 0;
    for (let step = 0; g.elapsed < horizon && !g.gameOver && !(g.stats.wavesSurvived >= WAVES && marks.automatique != null && marks.enceinte != null); step++) {
      // Un dossier ouvert ou une pause que la stratégie n'a pas demandés : relevés, puis fermés comme le ferait un joueur.
      if (g.activeOverlay || g.paused) { const id = g.activeOverlay?.id || 'pause'; overlays[id] = (overlays[id] || 0) + 1; assert.ok(overlays[id] < 400, 'dossier impossible à fermer : ' + id);
        if (g.successionUI133?.isOpen?.()) { g.successionUI133.choose('builder'); g.successionUI133.confirm(); } else if (g.activeOverlay) g.closeOverlay?.(); if (g.paused) g.togglePause(false); }
      if (step % 50 === 0) manage(); act(step);
      const survived = g.stats.wavesSurvived, ui = g.uiTimer, map = g.minimapTimer; g.update(STEP);
      // Affichage espacé (HUD chaque seconde, mini-carte toutes les deux) : aucune règle n'y vit, comme dans scripts/balance-soak217.cjs.
      if (g.uiTimer > ui) g.uiTimer = 1; if (g.minimapTimer > map) g.minimapTimer = 2; g.input.pressed.clear();
      if (g.stats.gathered > 0) mark('récolte'); if (g.depositedResources > 0) mark('dépôt');
      if (step % 25 === 0) { if (done('house')) mark('chantier');
        if (!('enceinte' in marks) && !ringMissing().length && cells.every(c => g.world.atCell(c.x, c.y).completed) && g.world.atCell(gate.x, gate.y).completed && g.districts.rings().some(ring => ring.gates.length > 0)) mark('enceinte');
        for (const type of ['farm', 'lumber', 'scrapyard', 'watchtower', 'warehouse']) if (done(type)) mark('bâti:' + type); }
      // Collecte automatique : un ouvrier recruté rapporte lui-même sa charge au dépôt.
      for (const u of g.units) if (u.kind === 'worker' && !first.has(u.id) && !u.dead) { const n = typeof u.carry === 'number' ? u.carry : Object.values(u.carry || u.cargo || {}).reduce((a, b) => a + (Number(b) || 0), 0); if ((carriedBy.get(u.id) || 0) > .5 && n === 0) mark('automatique'); carriedBy.set(u.id, n); }
      if (g.stats.wavesSurvived > survived) { mark('vague ' + g.stats.wavesSurvived); waves.push({ t: Math.round(g.elapsed), coeur: Math.round(core()?.health || 0), stock: Object.fromEntries(Object.entries(g.resources).map(([k, v]) => [k, Math.round(v)])), ouvriers: live('worker'), gardes: live('soldier'), murs: has('woodWall') }); }
      if (player.dead && !was) downs++; was = player.dead; maxZombies = Math.max(maxZombies, g.zombies.length);
    }
    return { g, marks, notes, refusals, overlays, waves, downs, maxZombies, fell: Boolean(g.gameOver), elapsed: Math.round(g.elapsed) };
  } finally { Date.now = realNow; Math.random = realRandom; }
}
module.exports = { play };

// `node tests/first-hour219.test.cjs --mesure <graine> <difficulté>` : relevé seul, sans assertion.
if (process.argv[2] === '--mesure') play({ seed: process.argv[3] || SEED, difficulty: process.argv[4] || 'standard' }).then(r => { console.log(JSON.stringify({ ...r, g: undefined, notes: undefined })); process.exit(0); });
else test('première heure : récolter, bâtir, fermer une enceinte, recruter, automatiser et tenir trois vagues, seul et sans aide', async t => {
  const r = await play(); t.diagnostic(JSON.stringify({ étapes: r.marks, vagues: r.waves, chutes: r.downs, fin: r.elapsed }));
  assert.equal(r.fell, false, 'le centre tient'); assert.ok(r.g.stats.wavesSurvived >= WAVES);
  for (const id of ['récolte', 'dépôt', 'chantier', 'enceinte', 'recrutement', 'automatique']) assert.ok(r.marks[id] < 210, id + ' avant la première alerte : ' + r.marks[id]);
  assert.ok(r.elapsed < HOUR, 'dans la première heure'); assert.deepEqual(r.refusals, {}, 'aucune pose annoncée possible puis refusée');
  assert.ok(Object.keys(r.overlays).every(id => id === 'succession133'), 'aucun dossier ne coupe la partie, sauf la relève : ' + Object.keys(r.overlays));
});
