// P15-02 (slow tier): the "always fightable" sweep of Phase 15 §3. 2,000 random sites on the map, each
// at three battle sizes (40, 100, 200), built and checked: both spawns clear, a way through on foot and
// on horseback, room for riders, nothing outside the field, the river crossable. Then the same sites at
// "Battlefield: Small". About a minute. tests/arena-site.test.js runs 150 in the fast tier.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('../helpers/load');

test('2,000 random sites at three sizes, and Small, are all fightable', () => {
  const { CL } = loadGame({ seed: 1 });
  const b = CL.world.map().bounds;
  const rand = CL.arena.mulberry(1502);
  const bad = [];
  const kinds = {};
  let least = 1;
  for (let i = 0; i < 2000; i++) {
    const site = CL.site.at(rand() * b.w, rand() * b.h, rand() * Math.PI * 2);
    const seed = Math.floor(rand() * 4294967296);
    for (const [size, small] of [[40, false], [100, false], [200, false], [40, true]]) {
      const m = CL.arena.fromSite(site, seed, size, { small });
      kinds[m.id] = (kinds[m.id] || 0) + 1;
      const c = CL.arena.check(m);
      least = Math.min(least, c.open);
      if (!c.ok) bad.push(`${site.x},${site.y} facing ${site.facing} seed ${seed} @${size}${small ? ' small' : ''}: ${c.problems.join(', ')}`);
    }
  }
  assert.deepEqual(bad.slice(0, 10), [], `${bad.length} unfightable`);
  for (const k of ['land_open', 'land_forest', 'land_river', 'land_hills', 'land_marsh']) assert.ok(kinds[k] > 0, `some ${k}`);
  assert.ok(least >= CL.arena.LAND.openFloor);
});
