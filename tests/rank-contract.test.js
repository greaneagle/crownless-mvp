// P12-08 (D-P12m): the rank contract. Every rank-dependent effect is `max × curve(rank)`, its curve one of
// data/character.js `rankCurves`: bounded, monotonic, a functional beginner at rank 1, 90% of the most
// not before base rank 15, a small gain past 20 to the effective ceiling (provisional 25) and nothing
// beyond. Requirements read base ranks only. P12-09 puts each effect on a registered curve.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

test('every registered curve keeps the contract', () => {
  const { CL } = loadGame();
  const R = CL.character.rank;
  const curves = R.curves();
  assert.ok(Object.keys(curves).length >= 3, 'the shapes P12-09 chooses from');
  assert.equal(R.ceiling(), 25, 'the effective ceiling (provisional)');
  for (const [id, def] of Object.entries(curves)) {
    assert.deepEqual(Array.from(R.problems(def)), [], id);
    const v = (r) => R.value(def, r);
    assert.ok(v(1) > 0 && v(1) < 1, `${id}: rank 1 is a functional beginner`);
    for (let r = 2; r <= 25; r++) assert.ok(v(r) > v(r - 1), `${id}: rank ${r} gains`);
    for (let r = 1; r < 15; r++) assert.ok(v(r) < 0.9, `${id}: not 90% at ${r}`);
    assert.ok(v(25) > v(20), `${id}: a small gain past 20`);
    assert.ok(v(25) - v(20) < v(20) - v(1), `${id}: small beside the road to 20`);
    for (const r of [25, 26, 40, 1e6]) assert.equal(v(r), 1, `${id}: the most, and nothing past the ceiling (${r})`);
    for (const r of [0, -3, Number.NaN]) assert.equal(v(r), v(1), `${id}: below 1 counts as 1 (${r})`);
  }
});

test('the contract’s checker refuses a curve that breaks it', () => {
  const { CL } = loadGame();
  const P = CL.character.rank.problems;
  assert.match(P({ shape: 'step' }).join(), /shape/);
  assert.match(P({ shape: 'linear', from: 0 }).join(), /rank 1/);
  assert.match(P({ shape: 'linear', from: 0.92 }).join(), /90% before rank 15/);
  assert.match(P({ shape: 'concave', from: 0.1, k: 0.5 }).join(), /90% before rank 15/, 'too quick to saturate');
  assert.match(P({ shape: 'concave', from: 0.1 }).join(), /k must be above 0/);
  assert.deepEqual(Array.from(P({ shape: 'concave', from: 0.3, k: 0.05 })), []);
});

test('an effect is max × curve(rank); an unknown curve is an error', () => {
  const { CL } = loadGame();
  const R = CL.character.rank;
  const def = R.curves().steady;
  assert.equal(R.effect('steady', 10, 30), 30 * R.value(def, 10));
  assert.equal(R.effect('steady', 25, 30), 30);
  assert.equal(R.effect('steady', 99, 30), 30, 'the effective ceiling holds');
  assert.throws(() => R.effect('nothing', 3, 1), /No rank curve/);
});

test('effective rank passes 20 with bonuses, base rank never does; requirements read base', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const c = CL.campaign;
  c.character.skills.pathfinding = C.MAX_SKILL;
  c.inventory.ring_of_roads = 1;
  C.equip('ring_of_roads');
  assert.equal(C.baseSkill('pathfinding', c), 20);
  assert.equal(C.skill('pathfinding', c), 21, 'the ring takes it past 20');
  assert.equal(C.rank.value(C.rank.curves().easing, C.skill('pathfinding', c)) > C.rank.value(C.rank.curves().easing, 20), true, 'and gains a little');
  // A requirement is met by base ranks only: an item's own bonus never qualifies it.
  c.character.skills.one_handed = 3;
  CL.companion.skillBonus = (id) => (id === 'one_handed' ? 5 : 0);
  assert.equal(CL.gear.meets(c, 'knights_sword'), false);
});
