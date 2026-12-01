// P12-00: measurement is observational. These checks pin the seeded timing shape without changing combat.
const test = require('node:test');
const assert = require('node:assert/strict');
const { duel } = require('../scripts/duel-lab');
const { loadGame } = require('./helpers/load');

test('a seeded battle records its timing and attack facts', () => {
  const { timing } = duel({ seed: 1, pilot: 'masher', opponent: 'looter' });
  assert.ok(timing.firstContact > 0);
  assert.ok(timing.firstCasualty >= timing.firstContact);
  assert.equal(timing.end, timing.firstCasualty);
  assert.equal(timing.casualties.length, 1);
  assert.ok(timing.attacks.ally.attempted >= timing.attacks.ally.landed);
  assert.equal(typeof timing.attacks.ally.damagePerLanded, 'number');
  assert.ok(timing.active.max <= timing.active.cap);
  assert.ok(timing.morale.length >= 1);
});

test('a battle ended before contact records no contact time', () => {
  const { CL } = loadGame({ seed: 4 });
  CL.combat.startBattle({ id: 'timing', name: 'Timing', map: 'grass_field', waves: [{ looter: 1 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 } });
  const timing = CL.report.timing(CL.game, true);
  assert.equal(timing.firstContact, null);
  assert.equal(timing.firstCasualty, null);
  assert.equal(timing.attacks.ally.attempted, 0);
});
