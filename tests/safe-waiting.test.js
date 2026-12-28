// P17-12: a wait never starves the company unasked, says what it costs, and ends when what it is for has
// come; and a chance is said in the same five words everywhere.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

/** On the map beside home, with `n` levies, nobody about. */
function camp(n = 9) {
  const { CL, uiCalls } = loadGame();
  const c = CL.campaign;
  CL.world.leaveSettlement();
  c.parties = [];
  CL.parties.tick = () => {}; // an empty road
  c.roster = [];
  for (let i = 0; i < n; i++) CL.save.addSoldier(c, 'levy');
  Object.assign(c, { food: 100, gold: 10000 });
  const said = () => uiCalls.filter((x) => x[0] === 'message').at(-1)[1];
  return { CL, c, said };
}
const near = (a, b, by = 1e-6) => Math.abs(a - b) < by;

test('a careful wait stops as food falls under a day; going on is on purpose', () => {
  const { CL, c, said } = camp();
  c.food = CL.upkeep.dailyRations(c) * 3;
  const o = CL.upkeep.outlook(c, 7 * 24);
  assert.ok(near(o.lowIn, 48) && near(o.outIn, 72));
  const day = c.day;
  const p = CL.world.waitNow(7 * 24, { careful: true });
  assert.equal(p.cut, false);
  assert.ok(c.day - day > 1.99 && c.day - day < 2.03, `${c.day - day} days`);
  assert.ok(CL.upkeep.foodDays(c) > 0.95, 'nearly a day is left');
  assert.match(said(), /^You stop waiting after 2 days: only a day of food is left\.$/);
  // Asked again, it waits on: the screen has said what comes of it.
  CL.world.waitNow(48, { careful: true });
  assert.ok(c.day - day > 4);
  assert.equal(c.food, 0);
});

test('food bought on the way arms the stop again', () => {
  const { CL, c } = camp();
  c.food = CL.upkeep.dailyRations(c) * 0.5;
  CL.world.beginWait(7 * 24, { careful: true });
  const p = CL.game.waitPlan;
  c.food = CL.upkeep.dailyRations(c) * 2;
  for (let i = 0; i < 400 && CL.game.waitPlan; i++) CL.world.update(0.1);
  assert.equal(p.stop.why, 'only a day of food is left');
});

test('a careful wait stops before wages it cannot pay, once', () => {
  const { CL, c, said } = camp();
  c.gold = 0;
  if (c.accounts) c.accounts.chest = 0;
  const payday = c.nextWagesDay;
  const o = CL.upkeep.outlook(c, 10 * 24);
  assert.equal(o.shortDay, payday);
  assert.equal(o.due, CL.quartermaster.wagesDue(c));
  CL.world.waitNow(10 * 24, { careful: true });
  assert.ok(c.day < payday && payday - c.day < 0.03, 'just before');
  assert.equal(c.nextWagesDay, payday, 'nothing was paid or missed');
  assert.match(said(), /^You stop waiting after .+: wages of \d+ crowns are due, and you have 0\.$/);
  CL.world.waitNow(24, { careful: true });
  assert.ok(c.day > payday, 'going on is allowed');
  assert.equal(c.nextWagesDay, payday + 7);
});

test('the outlook counts each payday and finds the first you cannot meet', () => {
  const { CL, c } = camp();
  const wage = CL.quartermaster.wagesDue(c);
  c.gold = wage + 1;
  const o = CL.upkeep.outlook(c, 15 * 24);
  assert.equal(o.paydays, 2 + (c.nextWagesDay - c.day <= 1 ? 1 : 0));
  assert.equal(o.shortDay, c.nextWagesDay + 7);
  c.roster = [];
  assert.deepEqual([CL.upkeep.outlook(c, 15 * 24).paydays, CL.upkeep.outlook(c, 15 * 24).shortDay], [0, null], 'nobody to pay');
});

test('a wait that did not ask is as before: the bots’', () => {
  const { CL, c } = camp();
  c.food = 1;
  const day = c.day;
  CL.world.waitNow(5 * 24);
  assert.ok(near(c.day - day, 5));
});

test('a wait can be for a wounded soldier, or for more men, and ends when they come', () => {
  const { CL, c, said } = camp();
  assert.equal(CL.world.waitGoals().length, 0, 'nobody hurt, and the place is full');
  c.roster[0].woundedUntil = c.day + 1.2;
  c.roster[1].woundedUntil = c.day + 3;
  const home = Object.values(CL.content.table('settlements')).find((s) => s.services.includes('recruit') && CL.world.mapDist(c.world.x, c.world.y, s.mapX, s.mapY) < 1);
  CL.party.takeMen(c, home.id, 99);
  const [hurt, men] = CL.world.waitGoals();
  assert.deepEqual([hurt.kind, hurt.hours, men.kind, men.sid], ['wounded', 29, 'men', home.id]);
  let day = c.day;
  CL.world.waitNow(5 * 24, { careful: true, goal: hurt });
  assert.ok(c.day - day >= 1.2 && c.day - day < 1.25);
  assert.match(said(), /have passed\. A wounded soldier is fit again\.$/);
  day = c.day;
  CL.world.waitNow(20 * 24, { careful: true, goal: CL.world.waitGoals().find((g) => g.kind === 'men') });
  assert.equal(CL.party.menHere(c, home.id) >= 5, true);
  assert.ok(c.day - day < 20);
  assert.match(said(), new RegExp(`More men are ready to join in ${home.name}\\.$`));
  c.world.x += 9;
  assert.equal(CL.world.waitGoals().some((g) => g.kind === 'men'), false, 'away from it there is nobody to wait for');
});

test('waiting for men says what feeding the company costs until then', () => {
  const { CL, c } = camp();
  assert.equal(CL.party.waitCost(c, 'stonebridge'), '', 'the place is full');
  CL.party.takeMen(c, 'stonebridge', 99);
  const rations = Math.ceil(CL.party.daysUntil(c, 'stonebridge', 5) * CL.upkeep.dailyRations(c));
  assert.equal(CL.party.waitCost(c, 'stonebridge'), ` Until then your company eats ${CL.count(rations, 'ration')}, worth ${CL.count(rations * CL.upkeep.rationPrice(c), 'crown')}.`);
});

test('a chance has the same five words everywhere, by the number shown', () => {
  const { CL, c } = camp();
  const A = CL.autoresolve;
  assert.deepEqual([0.9, 0.85, 0.7, 0.6, 0.5, 0.45, 0.4, 0.35, 0.3, 0.1].map((o) => A.riskWord(o)), ['safe', 'safe', 'likely', 'likely', 'even', 'even', 'risky', 'risky', A.LOSE, A.LOSE]);
  assert.equal(A.riskWord(0.596), 'likely', 'it reads 60%');
  assert.equal(A.riskLine(0.7), 'Likely: about 70% to win');
  assert.equal(A.riskLine(0.2), 'You will probably lose: about 20% to win');
  assert.equal(A.riskLine(0.2, 'to get away', 'you will probably be caught'), 'You will probably be caught: about 20% to get away');
  // The map's word on a band is the encounter's.
  const p = CL.parties.spawn(c, 'bandits');
  Object.assign(p, { x: c.world.x + 1, y: c.world.y, troops: { looter: 6 } });
  const seed = JSON.stringify(c);
  const line = CL.parties.sizeUp(c, p);
  assert.equal(JSON.stringify(c), seed, 'looking changes nothing');
  CL.game.partyId = p.id;
  assert.ok(line.endsWith(`${A.riskLine(CL.parties.autoEstimate(c).odds)}.`), line);
  assert.match(line, /, about 6\. /);
  p.x += 60;
  assert.equal(CL.parties.sizeUp(c, p), null, 'out of sight, nothing is said');
});
