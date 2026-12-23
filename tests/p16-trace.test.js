// P16-00 (D-P16c): Phase 16's exact battle references (scripts/p16-trace.js; tests/fixtures/p16/trace.json).
// Every frame of four seeded battles (positions, HP, morale, targets, threat clocks, guards, swings and
// hits, cooldowns, AI timers, hold points, arrows, kills and the Math.random count) must match the
// recording frame by frame: an optimization (P16-02 to P16-06) may not change one decision. The golden
// fixtures (tests/fixtures/golden/) are a separate contract and stay unchanged.
const test = require('node:test');
const assert = require('node:assert/strict');
const { SCENARIOS, compare, recorded, trace } = require('../scripts/p16-trace');

test('the recorded trace covers every scenario, with real fighting in each', () => {
  const rec = recorded();
  assert.deepEqual(Object.keys(rec.scenarios), Object.keys(SCENARIOS));
  for (const [name, r] of Object.entries(rec.scenarios)) {
    assert.equal(r.frames, SCENARIOS[name].frames, `${name} ran its frames`);
    assert.ok(r.summary.fallen > 0, `${name}: someone fell`);
    assert.ok(r.summary.rngCalls > 1000, `${name}: the dice were rolled`);
  }
});

for (const name of Object.keys(SCENARIOS)) {
  test(`the ${name} battle is fought exactly as recorded, frame by frame`, () => {
    assert.equal(compare(name), null);
  });
}

test('the profiler marks change nothing: the battle with them on is the same', () => {
  assert.equal(compare('mixed-40', trace('mixed-40', null, { profile: true })), null);
});
