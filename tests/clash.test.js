// P17-07: small fights have a pace of their own (js/clash.js): a short walk, a breath between blows, wary
// men, no crowd on one man, the hurt stepping back, a leader's call and a wind-up that can be seen. All of
// it fades out by 20 a side, and big battles, duels, wagons and walls never have it. How long such a fight
// lasts and how it compares with Simulate is measured by scripts/small-fights.js (a part of it below).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const { FIGHTS, one, summary } = require('../scripts/small-fights');

const REWARD = { goldBase: 0, goldPerKill: 0, renown: 0 };
/** A battle on Open Country: a company against one wave. */
function battle(company, enemy, { extra = {}, opts = {} } = {}) {
  const { CL, uiCalls } = loadGame(opts);
  CL.campaign.roster = [];
  for (const t of company) CL.save.addSoldier(CL.campaign, t);
  CL.combat.startBattle({ id: 't', name: 't', map: 'open_country', waves: [enemy], share: true, reward: REWARD, ...extra });
  return { CL, g: CL.game, uiCalls };
}
const men = (n) => Array(n).fill('footman');
const front = (g) => Math.min(...g.enemies.map((e) => e.x)) - Math.max(g.hero.x, ...g.allies.map((a) => a.x));

test('P17-07: all of it up to ten a side, less of it above, nothing from twenty', () => {
  assert.equal(battle(men(4), { looter: 5 }).CL.clash.share(battle(men(4), { looter: 5 }).g), 1);
  const at = (n) => {
    const { CL, g } = battle(men(n - 1), { looter: n });
    return CL.clash.share(g);
  };
  assert.deepEqual([at(10), at(15), at(20), at(30)], [1, 0.5, 0, 0]);
});

test('P17-07: a duel, a practice battle and an escort’s wagon are as they were, and so is everything with the switch off', () => {
  const share = (x) => x.CL.clash.share(x.g);
  assert.equal(share(battle(men(4), { looter: 5 }, { extra: { objective: 'wagon' } })), 0);
  assert.equal(share(battle(men(4), { looter: 5 }, { extra: { practice: men(4) } })), 0);
  assert.equal(share(battle(men(4), { looter: 5 }, { opts: { smallFights: false } })), 0);
  const { CL } = loadGame();
  CL.combat.startBattle({ id: 'd', name: 'd', map: 'open_country', waves: [{ looter: 1 }], reward: REWARD, duel: { opponent: { name: 'Odo', hp: 1, damage: 1 }, kit: { ...CL.campaign.equipment } } });
  assert.equal(CL.clash.share(CL.game), 0);
});

test('P17-07: a fight that grows as others ride in loses it, and never gets it back', () => {
  const { CL, g } = battle(men(4), { looter: 5 });
  assert.equal(CL.clash.share(g), 1);
  for (let i = 0; i < 30; i++) CL.combat.addEnemy(g, 'looter');
  assert.equal(CL.clash.share(g), 0);
  g.enemies = g.enemies.slice(0, 3);
  assert.equal(CL.clash.share(g), 0);
});

test('P17-07: the sides start close, on clear ground, on every field', () => {
  for (const map of ['open_country', 'forest_wilds', 'grass_field', 'forest_clearing', 'river_ford']) {
    for (let seed = 1; seed <= 12; seed++) {
      const { CL, g } = battle(men(4), { looter: 3, reaver: 2 }, { extra: { map }, opts: { seed } });
      assert.ok(front(g) <= CL.clash.NUM.gap + 1, `${map} ${seed}: ${front(g).toFixed(0)} px`);
      for (const e of g.enemies) assert.equal(CL.units.blocked(e.x, e.y), false, `${map} ${seed}: a man in an obstacle`);
    }
  }
});

test('P17-07: after a blow a man steps out of reach, then comes in again; one in a formation keeps his place', () => {
  const { CL, g } = battle(men(1), { looter: 1 });
  const [a, e] = [g.allies[0], g.enemies[0]];
  Object.assign(a, { x: 1000, y: 500, attackCooldown: 0, target: e });
  Object.assign(e, { x: 1040, y: 500, heldBack: false });
  assert.equal(CL.clash.stand(g, a, e), null, 'ready: he fights');
  assert.ok(CL.combat.startAttack(a));
  a.swing = null;
  const s = CL.clash.stand(g, a, e);
  assert.equal(s.strike, false);
  assert.ok(s.goal > Math.max(a.reach, e.reach), 'out of both reaches');
  assert.equal(CL.clash.stand(g, a, e, true).goal, 40, 'in a formation: where he is');
  g.t = a.restUntil + 0.01;
  assert.equal(CL.clash.stand(g, a, e), null, 'and in again');
});

test('P17-07: a man who faces you and isn’t striking is hard to hit; mid-blow, reeling or from the side he isn’t', () => {
  const { CL, g } = battle(men(1), { looter: 1 });
  const e = g.enemies[0];
  Object.assign(g.hero, { x: 1000, y: 500 });
  Object.assign(e, { x: 1040, y: 500, face: 'left', swing: null });
  assert.ok(Math.abs(CL.clash.chance(g, g.hero, e) - CL.clash.NUM.wary) < 1e-9);
  assert.equal(CL.clash.chance(g, g.hero, { ...e, swing: { t: 0, hit: [] } }), 1);
  assert.equal(CL.clash.chance(g, g.hero, { ...e, staggerUntil: g.t + 1 }), 1);
  assert.equal(CL.clash.chance(g, g.hero, { ...e, face: 'right' }), 1);
  assert.equal(CL.clash.chance(g, e, g.hero), 1, 'the hero has a guard of their own');
});

test('P17-07: no more than two press one soldier; the third waits close by', () => {
  const { CL, g } = battle(men(1), { looter: 3 });
  const a = g.allies[0];
  Object.assign(a, { x: 1000, y: 500 });
  for (const [i, e] of g.enemies.entries()) Object.assign(e, { x: 1030 + i * 6, y: 500 + i, target: a, heldBack: false });
  assert.equal(CL.clash.stand(g, g.enemies[0], a), null);
  assert.equal(CL.clash.stand(g, g.enemies[1], a), null);
  assert.equal(CL.clash.stand(g, g.enemies[2], a).strike, false);
});

test('P17-07: a badly hurt enemy falls back once, and not when he is the last', () => {
  const { CL, g } = battle(men(2), { looter: 2 });
  const [e, other] = g.enemies;
  const a = g.allies[0];
  e.hp = e.maxhp * 0.3;
  const s = CL.clash.stand(g, e, a);
  assert.ok(s && !s.strike);
  g.t += CL.clash.NUM.hurtFor + 0.1;
  assert.equal(CL.clash.stand(g, e, a), null, 'once');
  other.alive = false;
  Object.assign(e, { wasHurt: false, backUntil: -1 });
  assert.equal(CL.clash.stand(g, e, a), null, 'the last man fights on');
});

test('P17-07: a leader keeps some of his men back and calls them in; nobody is kept from a hero alone', () => {
  const { CL, g, uiCalls } = battle(men(4), { looter: 5 });
  const kept = g.enemies.filter((e) => e.heldBack);
  assert.equal(kept.length, 2);
  assert.ok(CL.clash.kept(g, kept[0], 400));
  g.t = CL.clash.HELD.most + 1;
  assert.equal(CL.clash.kept(g, kept[0], 400), false);
  assert.equal(CL.clash.kept(g, kept[1], 400), false, 'all of them');
  assert.equal(uiCalls.filter((c) => c[0] === 'message' && /rest of them/.test(c[1])).length, 1, 'said once');
  assert.equal(battle([], { looter: 5 }).g.enemies.filter((e) => e.heldBack).length, 0);
});

test('P17-07: an enemy’s wind-up at the hero is longer, and at a soldier it isn’t', () => {
  const { CL, g } = battle(men(1), { looter: 1 });
  const e = g.enemies[0];
  const windup = (target) => {
    Object.assign(e, { swing: null, attackCooldown: 0, target, x: target.x + 35, y: target.y });
    CL.combat.startAttack(e);
    return e.swing.slow ?? 1;
  };
  assert.equal(windup(g.hero), CL.clash.NUM.windup);
  assert.equal(windup(g.allies[0]), 1);
});

test('P17-07: five a side: contact of about half a minute, a short walk, and won about as often as the odds say or a little more', () => {
  const o = { pilot: 'masher', preset: 'balanced', land: false, small: false, set: [] };
  const fight = FIGHTS.find((f) => f.id === '5v5');
  const rows = Array.from({ length: 10 }, (_, i) => one(fight, i + 1, o));
  const s = summary(fight, rows);
  assert.equal(s.unfinished, 0);
  assert.ok(s.walk < 6, `walk ${s.walk}`);
  assert.ok(s.contact > 22 && s.contact < 60, `contact ${s.contact}`);
  assert.ok(s.over > -15, `over the odds ${s.over}`);
  assert.deepEqual(one(fight, 1, o), rows[0], 'the same seed, the same fight');
});

test('P17-07: an archer waits longer between shots, but not on high ground', () => {
  const { CL, g } = battle(['hunter', 'hunter', ...men(2)], { looter: 5 });
  const a = g.allies.find((u) => u.ranged);
  const extra = (rise) => {
    g.battleMap = { ...g.battleMap, high: rise ? [{ x: a.x, y: a.y, rx: 80, ry: 60 }] : [] };
    a.attackCooldown = 1;
    CL.clash.onShot(g, a);
    return a.attackCooldown - 1;
  };
  assert.ok(extra(false) >= 0.6 * CL.clash.NUM.aim, 'on the flat');
  assert.equal(extra(true), 0, 'on a rise');
  CL.formations.USE.hill = false;
  assert.ok(extra(true) > 0, 'the good of high ground switched off');
});
