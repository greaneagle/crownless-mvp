const test = require('node:test');
const assert = require('node:assert/strict');
const { runOne } = require('../scripts/early-game');

test('each early-game pilot is deterministic for one seeded new character', () => {
  for (const pilot of ['casual', 'careful']) {
    const a = runOne({ seed: 2, realm: 'valedorn', origin: 'farmhand', pilot, days: 1 });
    const b = runOne({ seed: 2, realm: 'valedorn', origin: 'farmhand', pilot, days: 1 });
    assert.deepEqual(a, b, pilot);
    assert.equal(a.pilot, pilot);
    assert.ok(a.day >= 1);
  }
});

test('a careful new character is never forced into a fight in the first week (P12-12, D-P12j)', () => {
  // Saltreach, a scout, seed 2: at 6.11.0 a band of deserters reached this start and beat it, and three
  // contract fights were lost besides. Now no band forces a fight. P12-24 (the owner's choice, 2026-12-11):
  // with the tempo back at 1 Simulate rates a new hero higher, and this start loses one contract fight it
  // chose (a careful start's defeat in the week: 23% → 47% over 30 starts); no longer asserted unbeaten.
  const r = runOne({ seed: 2, realm: 'saltreach', origin: 'scout', pilot: 'careful', days: 7 });
  assert.equal(r.forced7, 0);
  assert.equal(r.how7.met || 0, 0);
  assert.ok((r.how7.lair || 0) === 0, JSON.stringify(r.how7));
  assert.equal(r.tuning, 'none', 'the levers as shipped, not Debug values');
});
