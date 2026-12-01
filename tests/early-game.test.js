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
