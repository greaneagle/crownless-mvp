// P17-19 Honest odds: your own battles in the field and your assaults have odds of their own, fitted to
// fought battles (scripts/odds-lab.js, scripts/siege-lab.js); every screen quotes the same; the world's
// battles and the kingdoms' sieges keep theirs; a small battle size makes no army weaker.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

function game() {
  const env = loadGame();
  const c = env.CL.campaign;
  c.roster = [];
  c.parties = [];
  return { CL: env.CL, c, A: env.CL.autoresolve };
}
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a.toFixed(2)}, wanted ${b} ± ${by}`);

test('field odds: an enemy a little weaker than you is about even, a small edge tells more in a big battle, 10% to 90%', () => {
  const { A } = game();
  near(A.fieldOdds(100, 87, 30, 30), 0.5, 0.05, 'even, mid-sized');
  for (const n of [5, 20, 90]) {
    assert.ok(A.fieldOdds(100, 100, n, n) < 0.45, `${n}: equal strength is not an even fight`);
    assert.ok(A.fieldOdds(100, 60, n, n) > 0.85, `${n}: well the stronger`);
  }
  assert.ok(A.fieldOdds(100, 80, 90, 90) > A.fieldOdds(100, 80, 5, 5));
  assert.equal(A.fieldOdds(1000, 1, 50, 1), 0.9);
  assert.equal(A.fieldOdds(1, 1000, 1, 50), 0.1);
  assert.equal(A.fieldOdds(0, 0, 0, 0), 0.1);
  assert.equal(A.fieldOdds(5, 0, 1, 0), 0.9);
  // More strength never lowers them.
  for (const n of [2, 6, 20, 90]) {
    let last = 0;
    for (let pa = 20; pa < 200; pa += 5) {
      const o = A.fieldOdds(pa, 80, n, 30, 9);
      assert.ok(o >= last, `${n} fighters at ${pa}`);
      last = o;
    }
  }
});

test('field odds: heads do not count twice among others; alone, they are what counts', () => {
  const { A } = game();
  assert.equal(A.fieldOdds(100, 80, 60, 50), A.fieldOdds(100, 80, 90, 50), 'the same strength in more men');
  const { CL, c } = game();
  // Won by the bot in 80 fights each: 99, 64, 14 and 0%.
  for (const [n, won] of [[2, 0.9], [3, 0.64], [4, 0.14], [5, 0.1]]) near(CL.autoresolve.companyOdds(c, { looter: n }), won, 0.1, `alone against ${n} looters`);
});

test('one number everywhere: the encounter, Simulate’s roll, the map and the contract board, at any battle size', () => {
  const { CL, c, A } = game();
  for (let i = 0; i < 6; i++) CL.save.addSoldier(c, 'footman');
  const p = CL.parties.spawn(c, 'bandits');
  Object.assign(p, { troops: { reaver: 9 }, x: c.world.x, y: c.world.y, tx: null, ty: null });
  c.world.location = null;
  CL.parties.open(p.id);
  const odds = CL.parties.autoEstimate(c).odds;
  assert.equal(odds, A.companyOdds(c, p.troops), 'nobody else near');
  for (const size of [20, 40, 200]) {
    CL.combat.setActiveCap(size);
    assert.equal(CL.parties.autoEstimate(c).odds, odds, `Simulate has one answer, at ${size} too`);
  }
  const o = { template: 'bandit_hunt', giver: 'stonebridge', troops: { reaver: 9 }, x: c.world.x + 60, y: c.world.y };
  assert.equal(CL.contracts.danger(c, o).odds, odds);
  assert.equal(CL.contracts.danger(c, o).joined, 0);
});

test('a contract and a band seen from afar count the bands near them, not the ones near you', () => {
  const { CL, c } = game();
  for (let i = 0; i < 6; i++) CL.save.addSoldier(c, 'footman');
  const o = { template: 'bandit_hunt', giver: 'stonebridge', troops: { reaver: 6 }, x: c.world.x + 60, y: c.world.y };
  const alone = CL.contracts.danger(c, o).odds;
  const q = CL.parties.spawn(c, 'bandits');
  Object.assign(q, { troops: { reaver: 6 }, x: c.world.x, y: c.world.y, tx: null, ty: null });
  assert.equal(CL.contracts.danger(c, o).odds, alone, 'a band beside you is far from the camp');
  Object.assign(q, { x: o.x + 0.5, y: o.y });
  const both = CL.contracts.danger(c, o);
  assert.equal(both.joined, 1);
  assert.ok(both.odds < alone, `${both.odds} < ${alone}`);
});

test('the world’s own battles, detachments and the AI’s plans keep the odds they were balanced on', () => {
  const { A } = game();
  assert.equal(A.estimate({ looter: 3 }, { looter: 3 }).odds, 0.5);
  const e = A.estimate({ footman: 10 }, { reaver: 12 });
  assert.equal(e.odds, A.winChance(e.ownPower, e.otherPower, false, 10, 12));
  assert.equal(e.field, false);
});

test('your assault: the ram makes the difference, more strength helps, and the kingdoms’ sieges keep their own', () => {
  const { CL, c } = game();
  const S = CL.sieges;
  const P = (men) => 9.4 + 186.6 * men; // the lab's company, in its own strength
  const G = 249.4; // and its garrison
  // Fought (8 to 52 assaults a line, at battle sizes 40 and 150): ladders 0% at 1.2 and 100% at 1.9; with the ram 10% at 0.85, 48% at 1 and 73% at 1.2.
  near(S.stormOdds(P(1.2), G * 1.6, false), 0.1, 0.05, 'ladders, a little stronger');
  near(S.stormOdds(P(1.9), G * 1.6, false), 0.9, 0.05, 'ladders, twice as strong');
  near(S.stormOdds(P(0.85), G * 1.3, true), 0.1, 0.1, 'ram, a little weaker');
  near(S.stormOdds(P(1), G * 1.3, true), 0.48, 0.1, 'ram, equal numbers');
  near(S.stormOdds(P(1.2), G * 1.3, true), 0.73, 0.1, 'ram, a little stronger');
  const sid = Object.keys(c.holdings).find((id) => CL.content.get('settlements', id).type === 'fort' || c.holdings[id].garrison && c.holdings[id].walls);
  const base = { sid, phase: 'encircled', began: c.day - 2, lords: [], relief: [] };
  const mine = { ...base, by: 'player' };
  const theirs = { ...base, by: 'ai', realm: 'valedorn' };
  assert.equal(S.odds(c, mine), S.stormOdds(S.attack(c, mine), S.defence(c, mine).power, false));
  assert.equal(S.odds(c, theirs), S.wallOdds(c, theirs));
});

test('morale counts the men in reserve: the same losses shake an army no more at a small battle size', () => {
  const { CL, c } = game();
  for (let i = 0; i < 30; i++) CL.save.addSoldier(c, i % 3 ? 'footman' : 'hunter');
  const at = (size) => {
    CL.combat.setActiveCap(size);
    CL.combat.startBattle({ id: 't', name: 't', map: 'grass_field', share: true, waves: [{ looter: 20, hunter: 10 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 } });
    const g = CL.game;
    CL.morale.update(g, 0.25);
    const foes = g.enemies.filter((u) => CL.content.troop(u.troopId || u.troop).role === 'infantry');
    for (const u of foes.slice(0, 3)) u.alive = false;
    return { g, loss: CL.morale.targetFor(g, 'enemy', 'infantry').parts.groupLoss, archers: g.enemies.length - foes.length };
  };
  const small = at(24);
  assert.ok(small.g.enemyReserve.length > 5, 'some wait');
  assert.ok(small.archers >= 2, 'and archers are among the first on the field');
  const large = at(200);
  assert.equal(large.g.enemyReserve.length, 0);
  assert.ok(Math.abs(small.loss - large.loss) < 1e-9, `${small.loss} and ${large.loss}`);
});
