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

// P12-09: every rank-dependent effect is on the contract, bounded at 20 and useful at 1.
test('every effect is registered on a curve, with a Debug scale; none cripples rank 1 or runs away at 20', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const E = C.rank.effects();
  assert.deepEqual(Object.keys(E).sort(), [...C.rank.EFFECT_IDS].sort(), 'the table names exactly the effects the code reads');
  assert.deepEqual(Array.from(CL.content.validate()), []);
  for (const id of C.rank.EFFECT_IDS) {
    const d = E[id];
    assert.ok(C.rank.curves()[d.curve], `${id}: a registered curve`);
    const at = (r) => C.effect(id, null, { rank: r });
    assert.ok(at(1) > 0, `${id}: rank 1 does something`);
    assert.ok(at(20) > at(10) && at(10) > at(1), `${id}: grows`);
    assert.ok(at(20) <= d.max && at(40) <= d.max, `${id}: bounded`);
    assert.ok(at(10) < 0.9 * d.max, `${id}: not saturated by rank 10`);
    assert.ok(CL.tuning.get(`ranks.${id}`) === 1, `${id}: a Debug scale`);
  }
  // The provisional maxima the brief names (docs/NEXT-TASKS.md P12-09).
  const at = (id, r) => Math.round(C.effect(id, null, { rank: r }) * 1000) / 1000;
  assert.ok(at('learning', 20) <= 0.2, 'Intelligence: at most +20% at 20');
  assert.ok(at('weaponDamage', 20) <= 0.31, 'a weapon skill: about +30% at 20');
  assert.ok(at('tactics', 25) <= 0.3 && at('trade', 25) <= 0.2);
  assert.ok(at('health', 1) >= 76 && at('health', 5) <= 94, 'Strength 1–5: within 10% of 85');
  const one = C.effect('health', null, { rank: 1 });
  CL.tuning.set('ranks.health', 2);
  assert.equal(C.effect('health', null, { rank: 1 }), 2 * one, 'the Debug scale multiplies it');
  CL.tuning.reset();
  assert.throws(() => C.effect('nothing'), /No rank effect/);
});

test('the sheet says each effect at your rank and the next', () => {
  const { CL } = loadGame(); // Farmhand: Strength 2, Leadership 1
  const C = CL.character;
  assert.equal(C.rankWords('str'), 'Strength 2: 81 health, carry 13.2, a crossbow loads 8% quicker; at 3: 84 health, carry 14.2, a crossbow loads 12% quicker');
  assert.equal(C.rankWords('leadership'), 'Leadership 1: +3 places in your company; at 2: +6 places in your company');
  assert.match(C.rankWords('one_handed'), /^One-Handed 2: \+7% damage, recovery 2% quicker, \+1% blows land; at 3: \+10% damage, recovery 4% quicker, \+2% blows land$/);
  assert.equal(C.rankWords('pathfinding'), 'Pathfinding 1: see 6% further on the map, +4% map travel speed; at 2: see 12% further on the map, +8% map travel speed', 'P12-10: its sight (its travel is P12-11’s)');
  CL.campaign.character.attributes.str = 20;
  assert.equal(C.rankWords('str'), 'Strength 20: 135 health, carry 31.1, a crossbow loads 38% quicker', 'no next rank at the cap');
});
