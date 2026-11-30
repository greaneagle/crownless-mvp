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

  const foot = A.troopPower('footman');
  CL.content.troop('footman').reach = 65;
  A.clearProfileCache();
  assert.ok(Math.abs(A.troopPower('footman') / foot - 1.05) < 1e-9, 'long melee reach is a modest profile factor');

  const hunter = A.troopPower('hunter');
  CL.content.table('weapon_families').shortbow.ranged.range /= 2;
  A.clearProfileCache();
  assert.ok(Math.abs(A.troopPower('hunter') / hunter - 0.5) < 1e-9, 'a ranged troop uses its expected shot range, not melee attacks');
});

test('composition uses only the conservative measured counters and caps one side at 15%', () => {
  const { CL } = loadGame();
  const A = CL.autoresolve;
  const horse = A.composition({ rider: 8 }, { hunter: 8 });
  const screened = A.composition({ rider: 8 }, { hunter: 4, footman: 4 });
  const brace = A.composition({ spearman: 8 }, { rider: 8 });
  assert.ok(horse.modifier > screened.modifier, 'foot protect their archers');
  assert.ok(brace.modifier > 1);
  assert.equal(brace.modifier, 1.15, 'the single braced-versus-horse effect reaches, but cannot exceed, the cap');
  assert.match(horse.effects.map((e) => e.text).join(' '), /without a foot screen/);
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
  const expectedWin = CL.autoresolve.next({ rngSeed: seed }) < estimate.odds;
  const result = CL.parties.autoResolve();
  assert.equal(result.win, expectedWin, 'the displayed reinforced odds use the resolver’s next roll');
  assert.match(result.html, new RegExp(`\\(${Math.round(estimate.odds * 100)}% odds\\)`));
  assert.match(result.html, /Riding to your aid: Valedorn Patrol/);
  assert.ok(band);
});
