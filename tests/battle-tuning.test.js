// Battle tuning pass (V2-T2): a battle always ends. When the hero falls the company fights on; an
// enemy that falls back and is left alone gives up the field; and if nobody can close for long, the
// enemy slips away. Auto-resolve counts the company's soldiers for fighting in ranks (SC-37).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

function battle({ company = ['footman', 'footman', 'hunter', 'hunter'], wave = { looter: 6 } } = {}) {
  const env = loadGame({ random: () => 0.5 });
  const { CL } = env;
  const c = CL.campaign;
  c.roster = [];
  for (const t of company) CL.save.addSoldier(c, t);
  CL.combat.startBattle({ id: 't', name: 't', map: 'open_country', waves: [wave], reward: { goldBase: 0, goldPerKill: 0, renown: 0 } });
  return { ...env, c, g: CL.game };
}

test('when the hero falls, the sergeants take over: every group charges', () => {
  const { CL, g, uiCalls } = battle();
  g.orders = { infantry: 'follow', archer: 'hold', cavalry: 'hold' };
  g.hero.alive = false;
  CL.combat.update(0.05);
  assert.deepEqual({ ...g.orders }, { infantry: 'charge', archer: 'charge', cavalry: 'charge' });
  assert.ok(uiCalls.some((x) => x[0] === 'message' && /sergeants take over/.test(x[1])));
  g.orders.archer = 'hold'; // the player may still order them
  CL.combat.update(0.05);
  assert.equal(g.orders.archer, 'hold', 'only once');
});

test('an enemy group falling back that nobody presses gives up the field', () => {
  const { CL, g } = battle();
  CL.morale.update(g, 0.25);
  for (const e of g.enemies.slice(0, 3)) e.alive = false; // half of them gone: they fall back
  g.morale['enemy:infantry'].cohesion = 25;
  const far = g.enemies.filter((e) => e.alive);
  for (const e of far) Object.assign(e, { x: g.battleMap.bounds.maxX - 60 });
  Object.assign(g.hero, { x: 200 });
  for (const a of g.allies) Object.assign(a, { x: 150 });
  for (let i = 0; i < 4 * 11; i++) CL.morale.update(g, 0.25);
  assert.equal(far.some((e) => e.routing), false, 'not before 12 s');
  for (let i = 0; i < 4 * 2; i++) CL.morale.update(g, 0.25);
  assert.ok(far.every((e) => e.routing || !e.alive), 'gone after 12 s left alone');
});

test('a battle where nobody can close ends: after 45 s without a blow the enemy slips away', () => {
  const { CL, g, uiCalls } = battle({ wave: { looter: 2 } });
  for (const e of g.enemies) Object.assign(e, { x: g.battleMap.bounds.maxX - 20, y: g.battleMap.bounds.minY + 20, speed: 0 });
  for (const a of g.allies) a.speed = 0;
  g.hero.speed = 0;
  for (let i = 0; i < 20 * 44 && g.mode === 'battle'; i++) CL.combat.update(0.05);
  assert.equal(g.mode, 'battle', 'still going at 44 s');
  for (let i = 0; i < 20 * 3 && g.mode === 'battle'; i++) CL.combat.update(0.05);
  assert.equal(g.mode, 'result');
  assert.equal(g.result.win, true);
  assert.equal(g.kills, 0, 'no kill credit');
  assert.ok(uiCalls.some((x) => x[0] === 'message' && /Neither side will close/.test(x[1])));
});

test('SC-37: auto-resolve counts the company’s soldiers for fighting in ranks, and a won fight costs fewer', () => {
  const { CL } = loadGame();
  const A = CL.autoresolve;
  assert.equal(A.COMPANY_FACTOR, 1.2, 'P12-24: 1.5 before');
  assert.equal(CL.tuning.get('odds.hero'), 1, 'P12-27: the hero counts their whole profile in the odds, with the fighters counted (P12-14 0.6, 1.05 before)');
  assert.equal(A.WORLD_HERO, 0.6, 'P12-27: and 0.6 in the world’s own judgements (chases, XP)');
  assert.ok(A.lossChance(A.WINNER_LOSS, 10, 5) < 0.35 * 0.5, 'below the old 0.35 × odds');
  assert.equal(A.WINNER_LOSS.min, 0.05);
});

// ---- P12-14: tempo, morale and the re-anchored odds ----

test('P12-14, P12-24: the tempo is the data’s by default, and Debug (Tempo) still moves each part', () => {
  const { CL } = loadGame();
  const P = CL.profile;
  const t = CL.content.troop('footman');
  const foot = P.resolve({ troop: 'footman' });
  const hunter = P.resolve({ troop: 'hunter' });
  // P12-24: back to 1 (P12-14 had health and the time between blows and shots at 1.5).
  for (const id of ['troopHp', 'troopDamage', 'troopCooldown', 'troopShot']) assert.equal(P.tempoOf(id), 1, id);
  assert.equal(foot.hp, t.hp);
  assert.equal(foot.damage, t.damage);
  assert.ok(Math.abs(foot.cooldown.ai - 0.68) < 1e-9, 'a sword: 0.68 s');
  assert.ok(Math.abs(hunter.ranged.cooldown - 1.6) < 1e-9, 'a shortbow: 1.6 s');
  const hero = P.resolve({ hero: CL.campaign, equipment: CL.campaign.equipment });
  assert.ok(hero.cooldown.hero < 0.8, 'the hero keeps their own pace');
  // Debug (Tempo) moves them, and Simulate's strengths follow.
  const before = CL.autoresolve.troopPower('footman');
  assert.ok(CL.tuning.set('tempo.troopHp', 1.5));
  assert.ok(CL.tuning.set('tempo.troopCooldown', 1.5));
  assert.equal(P.resolve({ troop: 'footman' }).hp, Math.round(t.hp * 1.5));
  assert.ok(Math.abs(P.resolve({ troop: 'footman' }).cooldown.ai - 0.68 * 1.5) < 1e-9);
  assert.ok(CL.tuning.set('tempo.troopCooldown', 1));
  assert.ok(CL.autoresolve.troopPower('footman') > before);
  CL.tuning.reset('all');
  assert.equal(CL.autoresolve.troopPower('footman'), before);
});

test('P12-14: a defensive enemy whose foot line has gone comes on with its archers and horse', () => {
  const { CL, g } = battle({ wave: { looter: 2, hunter: 2 } });
  g.enemyOrders = { infantry: 'hold', archer: 'hold', cavalry: 'hold' };
  g.enemyFootHolds = 'holding';
  CL.combat.update(0.05);
  assert.equal(g.enemyOrders.archer, 'hold', 'its foot still stands');
  for (const e of g.enemies) if (e.role === 'infantry') e.alive = false;
  CL.combat.update(0.05);
  assert.deepEqual({ ...g.enemyOrders }, { infantry: 'charge', archer: 'charge', cavalry: 'charge' });
});

test('P12-14: a seeded 10 v 10 lasts long enough to look and order (a wide band, not a target)', () => {
  const L = require('../scripts/tactics-lab');
  const { spread } = require('../scripts/parity');
  const army = { footman: 4, spearman: 2, hunter: 3, rider: 1 };
  const ends = [1, 2, 3].map((i) => L.battle({ seed: spread(i), plan: 'auto', hero: 'active', map: 'open_country', army, enemy: army, size: 150 }).timing);
  const mean = (k) => ends.reduce((n, t) => n + t[k], 0) / ends.length;
  assert.ok(mean('end') >= 22 && mean('end') <= 80, `ends at ${mean('end').toFixed(1)} s`);
  assert.ok(mean('decisive') - mean('firstContact') >= 9, `contact to the decisive moment ${(mean('decisive') - mean('firstContact')).toFixed(1)} s`);
});

test('P12-25: the fortune of the day, a blow’s spread and the walls’ odds are in Debug, off or as before by default', () => {
  const { CL, g } = battle();
  assert.equal(CL.tuning.get('melee.fortune'), 0);
  assert.equal(CL.tuning.get('melee.spread'), 0);
  assert.equal(CL.tuning.get('odds.walls'), 3);
  assert.equal(g.fortune, null, 'no draw at 0, so seeded battles are unchanged');
  // On: one draw a side for the whole battle, within the share either way.
  assert.ok(CL.tuning.set('melee.fortune', 0.2));
  const on = { CL };
  CL.combat.startBattle({ id: 't', name: 't', map: 'open_country', waves: [{ looter: 6 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 } });
  const f = CL.game.fortune;
  for (const side of ['ally', 'enemy']) assert.ok(f[side] >= 0.8 && f[side] <= 1.2, `${side} ${f[side]}`);
  // Never in a tournament bout.
  on.CL.combat.startBattle({ id: 'tourney_bout', name: 'lists', map: 'tourney_lists', waves: [{ mercenary: 1 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, duel: { opponent: { name: 'Ser Halvard', troop: 'mercenary', hp: 90, damage: 9, armor: 3 }, kit: { weapon: 'arming_sword' } } });
  assert.equal(on.CL.game.fortune, null);
});
