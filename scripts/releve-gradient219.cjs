#!/usr/bin/env node
'use strict';
// Relevé par bande de distance du monde sans bord (T7.2, docs/BALANCING.md) : lieux, relais, infestés, infectés et butin.
// Lecture seule. Usage : node scripts/releve-gradient219.cjs [graines…]
const S = require('../src/world-sites217.js');
const C = globalThis.DeadwallCore;
const K = globalThis.DeadwallWorldCantons217 || require('../src/world-cantons217.js');

function survey(seeds, options = {}, perBand = 16) {
  const bands = C.WorldGradient219Rules.bands, rows = bands.map(b => ({ band: b.id, name: b.name, cantons: 0, places: 0, rural: 0, allied: 0, infested: 0, threat: 0, containers: 0, loot: 0 }));
  for (const seed of seeds) {
    const w = S.create(seed, options);
    bands.forEach((b, k) => {
      const lo = k ? bands[k - 1].max : 0, r = b.max === null ? lo * 1.4 : (lo + b.max) / 2, seen = new Set();
      for (let i = 0; i < perBand; i++) {
        const a = i / perBand * Math.PI * 2, c = K.at(w.home.x + Math.cos(a) * r, w.home.y + Math.sin(a) * r), id = K.id(c.cx, c.cy);
        if (seen.has(id)) continue;
        seen.add(id); const row = rows[k]; row.cantons++;
        for (const p of w.placesOf(c.cx, c.cy)) {
          // Un canton peut chevaucher deux bandes : chaque lieu compte dans la sienne.
          if (S.bandOf(Math.hypot(p.anchor.x - w.home.x, p.anchor.y - w.home.y)) !== b) continue;
          const n = w.threatCount(p); row.places++; if (!p.town) row.rural++; if (p.occupation === 'allied') row.allied++; if (n) row.infested++; row.threat += n;
          for (const z of p.levels) for (const o of w.plan(p, z).objects) if (o.amount > 0) { row.containers++; row.loot += o.amount; }
        }
      }
    });
  }
  return rows;
}
module.exports = { survey };

if (require.main === module) {
  const seeds = process.argv.slice(2).map(Number), used = seeds.length ? seeds : [0, 1, 42, 17117, 84329, 967313470, 1947648717, 4294967295];
  const n = (v, d = 2) => (Number.isFinite(v) ? v : 0).toFixed(d);
  for (const [title, options] of [['Avec gradient', {}], ['Sans gradient (révision 1)', { gradient: false }]]) {
    console.log('\n' + title + ' — graines ' + used.join(' ') + '\n| Bande | Cantons | Lieux/canton | Relais | Infestés | Infectés/lieu infesté | Butin/contenant | Butin/lieu |\n|---|---|---|---|---|---|---|---|');
    for (const r of survey(used, options)) console.log(`| ${r.name} | ${r.cantons} | ${n(r.places / r.cantons)} | ${n(100 * r.allied / r.places, 1)} % | ${n(100 * r.infested / r.places, 1)} % | ${n(r.threat / r.infested)} | ${n(r.loot / r.containers, 1)} | ${n(r.loot / r.places, 0)} |`);
  }
}
