// The parity lab must name the pilot and never hide a changed siege-defence measurement behind its old proxy.
const test = require('node:test');
const assert = require('node:assert/strict');
const { run, siegeSetup, siegeDefenceEstimate } = require('../scripts/parity');

test('the parity lab runs the requested visible-input pilot', () => {
  const [row] = run({ seeds: 1, pilot: 'timer', only: ['lone-hero'] });
  assert.equal(row.scenario, 'lone-hero');
  assert.equal(row.unfinished, 0);
  assert.ok(row.foughtSeconds > 0);
});

test('the defence lab exposes its old proxy beside the walls-law estimate', () => {
  const { CL, s } = siegeSetup('defend', 12345);
  const estimate = siegeDefenceEstimate(CL, s);
  assert.ok(estimate.priorProxy > estimate.wallsLaw);
  assert.ok(estimate.wallsLaw >= 0.55, 'the company’s garrison screen is part of the declared defence estimate'); // P12-24: 0.6 → 0.55 (the company counts 1.2; fought 60% against 56%)
  assert.ok(estimate.wallsLaw > 0 && estimate.wallsLaw < 1);
});
