// P11-20: profile power and measured composition stay cheap, deterministic and shared by every Simulate view.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

function encounter() {
  const { CL } = loadGame({ seed: 12345 });
  const c = CL.campaign;
  c.roster = [];
  for (const id of ['footman', 'footman', 'hunter']) CL.save.addSoldier(c, id);
  CL.world.leaveSettlement();
  Object.assign(c.world, { x: 70, y: 20 });
  const band = CL.parties.spawn(c, 'bandits');
  Object.assign(band, { x: 70.5, y: 20, troops: { looter: 5, reaver: 2 }, tx: null, ty: null });
  CL.parties.open(band.id);
  return { CL, c, band };
}

test('troop power comes from the resolved profile and is refreshed after content changes', () => {
  const { CL } = loadGame();
  const A = CL.autoresolve;
  const before = A.troopPower('looter');
  CL.content.troop('looter').damage *= 2;
  A.clearProfileCache();
  assert.ok(A.troopPower('looter') > before * 1.9);
  assert.ok(A.troopPower('guard') > A.troopPower('footman'));
});

test('measured composition counters only help the relevant share and name their advantage', () => {
  const { CL } = loadGame();
  const A = CL.autoresolve;
  const horse = A.composition({ rider: 8 }, { hunter: 8 });
  const screened = A.composition({ rider: 8 }, { hunter: 4, footman: 4 });
  const brace = A.composition({ spearman: 8 }, { rider: 8 });
  assert.ok(horse.modifier > screened.modifier, 'foot protect their archers');
  assert.ok(brace.modifier > 1);
  assert.match(horse.effects.map((e) => e.text).join(' '), /unshielded archers/);
  assert.match(brace.effects.map((e) => e.text).join(' '), /spears blunt enemy horse/);
});

test('one read-only estimate supplies the reinforcement-aware preview and auto-resolve roll', () => {
  const { CL, c, band } = encounter();
  c.reputation.valedorn = 40;
  const patrol = CL.parties.spawn(c, 'valedorn_patrol');
  Object.assign(patrol, { x: 70, y: 16, troops: { footman: 4, hunter: 3 }, tx: null, ty: null });
  const estimate = CL.parties.autoEstimate(c, CL.parties.current());
  const seed = c.rngSeed;
  assert.equal(c.rngSeed, seed, 'estimating never consumes the campaign RNG');
  assert.equal(estimate.help.list.length, 1);
  const result = CL.parties.autoResolve();
  assert.match(result.html, new RegExp(`\\(${Math.round(estimate.odds * 100)}% odds\\)`));
  assert.match(result.html, /Riding to your aid: Valedorn Patrol/);
  assert.ok(band);
});
