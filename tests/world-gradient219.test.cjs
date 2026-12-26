'use strict';
// T7.2 (docs/GAME_BIBLE.md §7.13, specs/monde-sans-bord/tasks.md) : gradient de distance du monde sans bord. Plus loin de
// D-17, moins de relais, plus d'infestés et d'infectés, plus de butin ; jamais plus de points de vie. Révision 2 des lieux :
// une campagne créée avant garde ses cantons vus et sa cité (D-O4, « le visité reste »). Région finie inchangée.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { bootDocument134 } = require('../scripts/qa-startup134.cjs');
const { g } = bootDocument134();
const C = globalThis.DeadwallCore, S = globalThis.DeadwallWorldSites217, K = globalThis.DeadwallWorldCantons217, O = globalThis.DeadwallOpenWorld217;
const M = globalThis.DeadwallRemarkable217, G219 = C.WorldGradient219Rules, L = globalThis.DeadwallWorldLocal217;
const { survey } = require('../scripts/releve-gradient219.cjs');
const SEED = 17117, copy = x => JSON.parse(JSON.stringify(x));
const notes = []; { const n = g.notify.bind(g); g.notify = (t, k) => { notes.push(String(t)); return n(t, k); }; }
const openStart = () => { assert.notEqual(g.startNew('standard', String(SEED), 'classic', 'balanced', true, undefined, true), false); g.campaignIntro132?.skip?.(); };
const steps = n => { for (let i = 0; i < n; i++) g.update(1 / 30); };
const bare = p => { const q = copy(p); delete q.gradient219; return q; };
const home = () => S.create(SEED, {}).home;
// Campagne reprise en sortie, sur une route à `metres` de D-17.
function abroad(metres, change = () => {}) {
  const w = S.create(SEED, {}), h = w.home; let spot = null;
  for (let a = 0; a < 32 && !spot; a++) { const r = w.nearestRoad({ x: h.x + Math.cos(a * Math.PI / 16) * metres, y: h.y + Math.sin(a * Math.PI / 16) * metres }); if (r && !w.blocked(r.x, r.y, .32)) spot = r; }
  assert.ok(spot); const d = copy(g.serialize()), c = K.at(spot.x, spot.y), id = K.id(c.cx, c.cy);
  Object.assign(d.frontier, { active: true, x: spot.x, y: spot.y, anchor: { x: d.player.x, y: d.player.y } });
  if (!d.frontier.cantons.includes(id)) d.frontier.cantons.push(id);
  change(d); assert.equal(g.restoreSave(d), true); return spot;
}

test('T7.2 : règles gelées, bandes croissantes, neutres sous 2 km, sans point de vie', () => {
  assert.ok(Object.isFrozen(G219) && Object.isFrozen(G219.bands) && G219.bands.every(Object.isFrozen));
  assert.deepEqual(copy(G219.bands[0]), { id: 'near', name: 'Environs', max: 2000, keep: 1, relay: 1, infest: 0, threat: 0, riches: 1, nest: 1, lot: 1, horde: 0, roam: 0, pace: 1 });
  for (let i = 1; i < G219.bands.length; i++) {
    const a = G219.bands[i - 1], b = G219.bands[i];
    for (const k of ['infest', 'threat', 'riches', 'nest', 'lot', 'horde', 'roam']) assert.ok(b[k] > a[k], b.id + ' ' + k);
    for (const k of ['relay', 'pace']) assert.ok(b[k] < a[k], b.id + ' ' + k); assert.ok(b.keep <= a.keep);
  }
  assert.ok(!/health|vie|hp/i.test(Object.keys(G219.bands[0]).join()));
  assert.deepEqual([0, 1999, 2000, 5999, 6000, 12000, 24000, 1e6].map(d => S.bandOf(d).id), ['near', 'near', 'middle', 'middle', 'far', 'remote', 'beyond', 'beyond']);
});

test('T7.2 : sans gradient, les lieux de révision 1 sont ceux de la version précédente, au bit près', () => {
  // Empreintes relevées sur 34db865, avant le gradient (lieux, occupants, plans et décor de sept cantons).
  for (const [seed, want] of [[17117, '42d74053bda95aa41649f49cc89af37fe3bdcca5'], [42, 'b72ac266422d85392e7976cfe822ca7d0e8b6cb5']]) {
    const w = S.create(seed, { gradient: false, detailVersion: 13 }), h = crypto.createHash('sha1');
    for (const [cx, cy] of [[0, 0], [1, 0], [-2, 3], [5, -5], [12, 4], [-20, 15], [40, 1]]) {
      const ps = w.placesOf(cx, cy); h.update(JSON.stringify(ps));
      for (const p of ps) { h.update(JSON.stringify([w.threatCount(p), w.occupants(p)])); for (const z of p.levels) h.update(JSON.stringify(w.plan(p, z).objects)); }
      h.update(JSON.stringify(w.chunk(cx * 4, cy * 4)));
    }
    assert.equal(h.digest('hex'), want, String(seed)); assert.equal(w.gradientAt(w.home.x + 9000, w.home.y), null);
  }
});

test('T7.2 : à moins de 2 km, rien ne change ; au-delà, mêmes lieux et mêmes profils, effectif et butin plus grands', () => {
  const now = S.create(SEED, {}), old = S.create(SEED, { gradient: false }), h = now.home; let near = 0, richer = 0;
  for (let cy = -4; cy <= 4; cy += 2) for (let cx = -4; cx <= 4; cx++) for (const p of now.placesOf(cx, cy)) {
    const q = old.site(p.id), d = Math.hypot(p.anchor.x - h.x, p.anchor.y - h.y), band = S.bandOf(d);
    assert.equal(p.gradient219.band, band.id);
    if (band.id === 'near') { near++; assert.deepEqual(bare(p), copy(q)); assert.equal(now.threatCount(p), old.threatCount(q)); assert.deepEqual(now.plan(p, p.levels[0]), old.plan(q, p.levels[0])); continue; }
    if (!q) continue;
    assert.deepEqual([p.x, p.y, p.type, p.name, p.w, p.h], [q.x, q.y, q.type, q.name, q.w, q.h]);
    for (const e of now.occupants(p)) assert.equal(e.health, C.BiomeRules135.enemies[e.kind].health, 'points de vie du profil');
    if (q.occupation === 'infected') { assert.equal(p.occupation, 'infected'); assert.ok(now.threatCount(p) >= old.threatCount(q)); }
    if (q.occupation === 'infected') assert.deepEqual(copy(now.occupants(p)).slice(0, old.threatCount(q)), copy(old.occupants(q)));
    const a = now.plan(p, p.levels[0]).objects, b = old.plan(q, p.levels[0]).objects;
    assert.deepEqual(a.map(o => o.id), b.map(o => o.id)); a.forEach((o, i) => { assert.equal(o.amount, Math.round(b[i].amount * band.riches)); if (o.amount > b[i].amount) richer++; });
  }
  assert.ok(near > 0 && richer > 0, JSON.stringify({ near, richer }));
  // Fonction pure : même canton, même réponse, quel que soit l'ordre de visite.
  const other = S.create(SEED, {}); other.placesOf(30, 30); assert.deepEqual(copy(other.placesOf(9, -3)), copy(now.placesOf(9, -3)));
});

test('T7.2 : relevé par bande — relais plus rares, infestation, effectif et butin croissants', () => {
  const rows = survey([1, 42, SEED], {}, 12), flat = survey([1, 42, SEED], { gradient: false }, 12), per = (r, a, b) => r[a] / r[b];
  rows.forEach((r, i) => assert.ok(r.places >= 12, r.band + ' ' + r.places));
  const last = rows[4], first = rows[0];
  assert.ok(per(last, 'allied', 'places') < per(flat[4], 'allied', 'places')); assert.ok(per(last, 'infested', 'places') > per(flat[4], 'infested', 'places'));
  for (let i = 1; i < 5; i++) assert.ok(per(rows[i], 'threat', 'infested') > per(flat[i], 'threat', 'infested'), rows[i].band);
  assert.ok(per(last, 'threat', 'infested') > 1.5 * per(first, 'threat', 'infested')); assert.ok(per(last, 'loot', 'containers') > 1.6 * per(first, 'loot', 'containers'));
  assert.ok(last.places < flat[4].places, 'lieux plus rares au loin'); assert.deepEqual(rows[0], flat[0], 'environs inchangés');
});

test('T7.2 : lieux remarquables du monde sans bord — purs, espacés d’un canton, nid et lot selon la distance', () => {
  const w = S.create(SEED, {}), found = new Map();
  assert.deepEqual([...M.select(w)], [], 'aucune liste globale'); assert.deepEqual(M.known(w), []);
  for (let x = -9000; x <= 9000; x += 3072) for (let y = -9000; y <= 9000; y += 3072) for (let i = 0; i < 40 && M.advance(w, { x, y }, []); i++);
  const list = M.known(w); assert.ok(list.length >= 5, String(list.length));
  for (const e of list) {
    const p = w.site(e.id), band = S.bandOf(Math.hypot(p.anchor.x - w.home.x, p.anchor.y - w.home.y)), n = C.Remarkable217Rules;
    assert.ok(Math.hypot(e.x - w.home.x, e.y - w.home.y) >= n.homeClearance); assert.notEqual(p.occupation, 'allied');
    assert.ok(e.nest >= Math.round(n.nestMin * band.nest) && e.nest <= Math.round(n.nestMax * band.nest)); assert.equal(e.reward.amount, Math.round(n.kinds[e.kind].reward.amount * band.lot));
    assert.equal(M.extra(w, p) + w.threatCount(p), e.nest); found.set(e.id, e);
    for (const f of list) if (f !== e) assert.ok(Math.hypot(e.x - f.x, e.y - f.y) >= n.spacing, e.id + ' ' + f.id);
  }
  const alone = S.create(SEED, {}), last = list[list.length - 1]; assert.deepEqual(copy(M.entry(alone, last.id)), copy(last), 'même lieu lu seul');
  // Lieux de révision 1 : jamais promus.
  const old = S.create(SEED, { gradient: false }); for (const id of found.keys()) if (old.site(id)) { assert.equal(M.kindOf(old.site(id)), null); assert.equal(M.entry(old, id), null); }
});

test('T7.2 : nid d’un lieu remarquable sauvegardé et relu ; un infecté de trop reste refusé', () => {
  openStart(); const w = S.create(SEED, {}); for (let i = 0; i < 40 && M.advance(w, { x: w.home.x + 3000, y: w.home.y }, []); i++);
  for (let i = 0; i < 80 && !M.known(w).length; i++) M.advance(w, { x: w.home.x + i * 500, y: w.home.y + 4000 }, []);
  const e = M.known(w)[0]; assert.ok(e);
  const d = copy(g.serialize()), canton = K.parseEntity(e.id).canton; if (!d.frontier.cantons.includes(canton)) d.frontier.cantons.push(canton);
  for (let i = 0; i < e.nest; i++) d.frontier.enemies[e.id + ':e' + i] = 0; d.frontier.kills = e.nest;
  d.expansions127.modules.remarkable217 = { ...d.expansions127.modules.remarkable217, sighted: [e.id], cleared: [e.id], objective: e.id, taken: { [e.id]: 5 } };
  assert.equal(g.restoreSave(copy(d)), true); steps(90);
  const v = g.remarkable217.list().find(v => v.id === e.id); assert.ok(v && v.sighted); assert.equal(v.state, 'cleared'); assert.equal(v.reward.left, e.reward.amount - 5);
  assert.deepEqual(copy(g.serialize()).expansions127.modules.remarkable217, d.expansions127.modules.remarkable217);
  const more = copy(d); more.frontier.enemies[e.id + ':e' + e.nest] = 0; more.frontier.kills++; assert.throws(() => C.Frontier.validate(more.frontier, more), /Menace régionale/);
  const off = copy(d); off.expansions127.modules.remarkable217 = { ...M.initial() }; assert.throws(() => C.Frontier.validate(off.frontier, off), /Menace régionale/);
});

test('D-O4 : une campagne sans bord d’avant le gradient garde sa cité et ses cantons vus ; les autres suivent le gradient', () => {
  openStart(); const save = copy(g.serialize()), seen = ['K0_0', 'K1_0', 'K6_2', 'K7_2'], digest = g.world.terrain217.digest;
  save.expansions127.modules.openworld217 = { version: 1, active: true, revision: { ...G219.before } }; save.frontier.sitesVersion = 1; save.frontier.cantons = seen.slice();
  notes.length = 0; assert.equal(g.restoreSave(copy(save)), true);
  assert.equal(g.openWorld217.revised(), true); assert.equal(g.openWorld217.kept(), true); assert.ok(notes.includes(O.KEPT_TEXT));
  assert.deepEqual(copy(g.openWorld217.snapshot()), { version: 2, active: true, revision: { ...G219.before }, eras: [{ revision: O.revision(), from: seen.length }] });
  assert.equal(g.world.terrain217.digest, digest); assert.equal(digest, L.describe(SEED).digest);
  const w = g.frontier.world(), old = S.create(SEED, { gradient: false, detailVersion: 13 }), now = S.create(SEED, {});
  for (const id of seen) {
    const c = K.parse(id), b = K.bounds(c.cx, c.cy); assert.deepEqual(copy(w.placesOf(c.cx, c.cy)), copy(old.placesOf(c.cx, c.cy)), id); assert.equal(w.gradientAt(b.x + 500, b.y + 500), null, id);
    for (const p of w.placesOf(c.cx, c.cy)) { assert.equal(w.threatCount(p), old.threatCount(p)); assert.deepEqual(copy(w.plan(p, p.levels[0]).objects), copy(old.plan(p, p.levels[0]).objects)); assert.equal(M.extra(w, p), 0); }
  }
  let fresh = 0; for (const [cx, cy] of [[8, 2], [6, 3], [12, 1], [-3, 0], [2, 2]]) { assert.deepEqual(copy(w.placesOf(cx, cy)), copy(now.placesOf(cx, cy)), cx + ' ' + cy); fresh += w.placesOf(cx, cy).filter(p => p.gradient219).length; }
  assert.ok(fresh > 0); steps(5);
  // Seconde sauvegarde, seconde reprise : mêmes cantons gardés.
  const again = copy(g.serialize()); assert.equal(g.restoreSave(again), true); assert.equal(g.openWorld217.binding().kept, seen.length);
  openStart(); assert.equal(g.openWorld217.revised(), false); assert.equal(g.openWorld217.binding(), null);
});

test('T7.2 : hordes — loin de D-17 une horde neuve remplace la plus lointaine intacte ; une horde entamée reste', () => {
  openStart(); const H = G219.hordes, limit = C.WorldEvolution.RULES.groupLimit;
  const forge = d => {
    const h = home(), E = d.worldEvolution; E.serial = limit; E.clock = 10; E.nextHorde = 10.01; E.groups = [];
    for (let i = 0; i < limit; i++) E.groups.push({ id: 'W' + String(i).padStart(4, '0'), kind: 'resting', count: 100, lost: 0, wound: 0, fallen: [], injuries: {}, contacts: {}, x: h.x + 400 + i * 10, y: h.y - 400, a: 0, seen: false });
    Object.assign(E.groups[0], { lost: 1, fallen: [0], x: h.x + 300 });
  };
  const spot = abroad(9000, forge); assert.equal(g.frontier.world().gradientAt(spot.x, spot.y).id, 'far');
  steps(6); const now = copy(g.worldEvolution.snapshot()); assert.equal(now.groups.length, limit); assert.equal(now.serial, limit + 1);
  const added = now.groups.find(h => h.id === 'W' + String(limit).padStart(4, '0')); assert.ok(added); assert.ok(added.count >= 70 && added.count <= C.WorldEvolution.RULES.maxGroup);
  assert.ok(now.groups.some(h => h.id === 'W0000' && h.lost === 1), 'horde entamée gardée'); assert.ok(Math.hypot(added.x - spot.x, added.y - spot.y) >= 890);
  assert.ok(now.nextHorde - now.clock <= C.WorldEvolution.RULES.eventMax * .75 + .01); assert.equal(g.restoreSave(copy(g.serialize())), true, 'sauvegarde relue');
  assert.throws(() => C.WorldEvolution.normalize({ ...now, groups: [] }, 11), /invalide/, 'région finie : numéro borné comme avant'); assert.ok(H.serial <= 9999);
  // Sous 2 km : règle d'origine, aucune horde de plus une fois la limite atteinte.
  abroad(1200, forge); steps(6); assert.equal(g.worldEvolution.snapshot().serial, limit);
});

test('T7.2 : le joueur lit la bande au poste et l’apprend en la franchissant', () => {
  openStart(); assert.equal(g.openWorld217.distanceBand().id, 'near'); const row = () => g.openWorld217.overview().rows.find(r => r.label === 'Distance').value;
  assert.match(row(), /^Environs/); abroad(1200); steps(20); notes.length = 0;
  const far = home(); g.frontier.position(); abroad(9000); steps(20); assert.match(row(), /^Lointain : jusqu’à 6 infectés/); assert.equal(g.openWorld217.distanceBand().id, 'far'); assert.ok(far);
  assert.equal(notes.filter(t => t.startsWith('Lointain : ')).length, 1, notes.join(' | ')); steps(40); assert.equal(notes.filter(t => t.startsWith('Lointain : ')).length, 1);
});

test('T7.2 : minicarte de la cité — le décor des quartiers y est peint, en lecture seule', () => {
  openStart(); const before = copy(g.quarterDecor218.snapshot()), plan = g.quarterDecor218.plan(), c = g.mctx, old = c.fillRect; let n = 0;
  c.fillRect = () => { n++; }; try { g.renderMinimap(); } finally { c.fillRect = old; }
  assert.ok(n >= plan.pieces + plan.parcels); assert.deepEqual(copy(g.quarterDecor218.snapshot()), before);
});

test('T7.2 : région finie — ni bande, ni lieu gradué, ni choix changé', () => {
  assert.notEqual(g.startNew('standard', String(SEED)), false); g.campaignIntro132?.skip?.();
  const w = g.frontier.world(); assert.equal(w.gradientAt, undefined); assert.ok(w.pois.every(p => !('gradient219' in p))); assert.equal(g.openWorld217.distanceBand(), null);
  assert.ok(M.select(w).length > 0); assert.ok(M.select(w).every(e => e.nest <= C.Remarkable217Rules.nestMax));
});
