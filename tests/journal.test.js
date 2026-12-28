// P12-22: the Journal's first page (js/journal.js). Coming back after a break, one card says where you
// stand from records the game already keeps: the company, money and wages, food, the contract and its
// deadline, the story's next step, the lists, your oath and summons, a petition, your fiefs (only what
// needs you) and the mill. It only reads: nothing changes and nothing is saved.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

const plain = (v) => JSON.parse(JSON.stringify(v));
const line = (rows, key) => rows.find((r) => r.key === key);

test('a new company: who, where, the company, money and wages, food; a short larder is marked', () => {
  const { CL } = loadGame({ random: () => 0.5 });
  const c = CL.campaign;
  const J = CL.journal;
  c.food = 300;
  const before = plain(c);
  const rows = J.glance(c);
  assert.deepEqual(plain(rows.map((r) => r.key)), ['hero', 'company', 'money', 'food', 'people']);
  assert.match(line(rows, 'people').text, /^Waiting for you here: .+ \(Something to say\)/); // P17-13
  assert.match(line(rows, 'hero').text, /^Day 1\. At Stonebridge\. .+, level 1, renown 0\.$/);
  assert.equal(line(rows, 'company').text, `${c.roster.length} soldiers; morale 70 of 100.`);
  assert.equal(line(rows, 'money').text, `${c.gold} crowns in your purse. Wages ${CL.upkeep.weeklyWages(c)} a week, due on day ${CL.party.dayNumber(c.nextWagesDay)}.`);
  assert.equal(line(rows, 'food').warn, false);
  assert.deepEqual(plain(c), before, 'it only reads');
  c.food = 2;
  assert.equal(line(J.glance(c), 'food').warn, true, 'food for less than 3 days');
  c.gold = 5;
  assert.equal(line(J.glance(c), 'money').warn, true, 'less than a week’s wages');
  c.roster[0].woundedUntil = c.day + 2;
  assert.match(line(J.glance(c), 'company').text, /\(1 wounded\)/);
});

test('the contract and its deadline; the lists; a petition; a summons', () => {
  const { CL } = loadGame({ random: () => 0.5 });
  const c = CL.campaign;
  const J = CL.journal;
  c.food = 999;
  c.gold = 1000;
  assert.equal(CL.contracts.accept(c, 'stonebridge').ok, true);
  const k = line(J.glance(c), 'contract');
  assert.match(k.text, new RegExp(`^Your contract: .+, \\d+\\.\\d days left \\(day ${CL.party.dayNumber(c.contract.deadline)}\\)\\.$`));
  assert.equal(k.warn, false);
  c.contract.deadline = c.day + 0.5;
  assert.equal(line(J.glance(c), 'contract').warn, true, 'due within a day');
  // A tournament open, then a bout to fight.
  const T = CL.tourney;
  c.tourney = T.blank(c.day);
  c.tourney.hosts.stonebridge.next = c.day;
  T.tick(c);
  T.openAt(c, 'stonebridge').format = 'lists'; // test setup: the standard lists (the tradition may roll the mounted)
  assert.match(line(J.glance(c), 'tourney').text, /^A tournament is open: Stonebridge \(until day \d+\)\.$/);
  c.contract = null;
  assert.equal(T.enter(c, 'stonebridge').ok, true);
  const t = line(J.glance(c), 'tourney');
  assert.equal(t.text, 'In the lists at Stonebridge: the first bout is next.');
  assert.equal(t.warn, true);
  // A lord's petition and a summons.
  const lord = Object.keys(c.people).find((id) => c.people[id].status !== 'dead' && c.people[id].role === 'lord') || Object.keys(c.people)[0];
  CL.nobles.state(c).petitions.push({ id: 1, lord, kind: 'loan', amount: 100, day: c.day, until: c.day + 10, accepted: false });
  assert.match(line(J.glance(c), 'petition').text, / asks you to lend .+ 100 crowns, to be repaid 130 in 14 days \(until day \d+\)\.$/);
  CL.nobles.state(c).summons = { realm: 'valedorn', sid: 'greywall_fort', siegeId: 1, day: c.day, answered: false };
  const s = line(J.glance(c), 'summons');
  assert.equal(s.text, 'Summoned to the siege of Greywall Fort: ride there before it ends.');
  assert.equal(s.warn, true);
});

test('your fiefs: all well, or each alert; the mill', () => {
  const { CL } = loadGame({ random: () => 0.5 });
  const c = CL.campaign;
  const J = CL.journal;
  Object.assign(c, { gold: 3000, food: 300 });
  Object.assign(c.allegiance, { kind: 'vassal', realm: 'valedorn', since: c.day, window: { start: c.day, days: 10 } });
  CL.realm.transfer(c, 'highmere', { holder: 'player', willing: true, reason: 'test' });
  CL.fiefs.ensure(c, 'highmere');
  let rows = J.glance(c);
  assert.match(line(rows, 'oath').text, /^A vassal of the /);
  assert.equal(line(rows, 'fiefs').text, '1 fief: Highmere. All well.');
  CL.realm.holding('highmere', c).unrest = 85;
  rows = J.glance(c);
  assert.equal(line(rows, 'fiefs').text, '1 fief: Highmere.');
  const a = rows.filter((r) => r.key === 'fiefAlert');
  assert.ok(a.length >= 1 && a.every((r) => r.warn && r.text.startsWith('Highmere: ')), JSON.stringify(a));
  // The mill.
  const s = CL.content.table('settlements').oakford;
  Object.assign(c.world, { x: s.mapX, y: s.mapY, location: 'oakford' });
  assert.ok(CL.business.buy(c, 'oakford'));
  assert.equal(line(J.glance(c), 'business').text, `The mill at Oakford: ${CL.business.cash(c)} crowns in hand, +0 over 0 weeks.`);
});
