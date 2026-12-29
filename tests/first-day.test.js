// P17-09: the first day in town (js/first-day.js): when it is on, what ticks each step, the money, and the
// first parties on the road. The pages and cards are driven by real input in tests/browser/first-day.spec.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const { newCampaign } = require('../scripts/simulate-campaign');

const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];
const ORIGINS = ['traveller', 'noble', 'farmhand', 'scout', 'peddler'];
const plain = (x) => JSON.parse(JSON.stringify(x));

/** The rescue behind you with the guide still on, as playing it through leaves things. */
function rescued(origin = 'traveller', realm = 'valedorn', seed = 7) {
  const { CL } = newCampaign(seed, origin, { realm, plain: false });
  const c = CL.campaign;
  assert.equal(CL.firstDay.steps(c), null, 'not during the rescue');
  assert.equal(CL.story.skipOpening(c), true);
  c.story.guide.level = 'full';
  c.story.guide.done = [];
  return { CL, c };
}

function arrive(CL, c, sid = CL.story.castOf(c).home) {
  const s = CL.content.table('settlements')[sid];
  Object.assign(c.world, { location: sid, x: s.mapX, y: s.mapY });
  CL.game.mode = 'settlement';
  return sid;
}

function deliver(CL) {
  let v = CL.story.talk('story_elder');
  const words = [v.text];
  while (v?.options?.length) {
    v = CL.story.choose(v, v.options[0].index);
    if (v) words.push(v.text);
  }
  return words;
}

const states = (CL, c) => Object.fromEntries(CL.firstDay.steps(c).steps.map((s) => [s.id, s.state]));

test('P17-09: the list is for a player with the guide, after the rescue, until a week after the letter', () => {
  const { CL, c } = rescued();
  c.world.location = null; // on the road
  assert.deepEqual(plain(CL.firstDay.steps(c).steps.map((s) => [s.id, s.state, s.show])), [['letter', 'open', true], ['food', 'open', false], ['wear', 'open', false], ['hire', 'open', false], ['job', 'open', false]]);
  for (const level of ['story', 'off']) {
    c.story.guide.level = level;
    assert.equal(CL.firstDay.steps(c), null, level);
    assert.equal(CL.firstDay.sighting(c), null, level);
  }
  c.story.guide.level = 'full';
  arrive(CL, c);
  deliver(CL);
  c.day += 6.9;
  assert.ok(CL.firstDay.steps(c), 'a second visit still has it');
  c.day += 0.2;
  assert.equal(CL.firstDay.steps(c), null, 'a week on it folds away');
  const bot = newCampaign(7, 'traveller', {}).CL;
  assert.deepEqual([bot.story.guideLevel(bot.campaign), bot.firstDay.steps(bot.campaign)], ['off', null], 'the bots’ plain start has no guide');
});

test('P17-09: the letter: paid once, the charter in three lines, the next name before you go, none longer than 25 words', () => {
  for (const realm of REALMS) {
    const { CL, c } = rescued('noble', realm);
    arrive(CL, c);
    const gold = c.gold;
    const words = deliver(CL);
    assert.equal(words.length, 3, realm);
    assert.equal(c.gold, gold + 50, 'the wage, as before');
    assert.equal(CL.story.questStatus(c, 'q1'), 'done');
    assert.match(words[1], /charter/);
    assert.ok(words[1].includes(CL.story.format('{cast:fort.place}', c)), `${realm}: names the fort`);
    assert.ok(words[2].includes(CL.story.person('caravan', c).name), `${realm}: names the caravan master`);
    for (const w of words) assert.ok(w.split(/\s+/).length <= 25, `${realm}: ${w}`);
    for (const w of words) assert.doesNotMatch(w, /[{}]|undefined/);
  }
});

test('P17-09: each step is ticked by the thing itself, in any order, and pays nothing', () => {
  const does = {
    food(CL, c) {
      assert.equal(CL.upkeep.buyFood(c, CL.upkeep.dailyRations(c) * 3), true);
    },
    wear(CL, c) {
      const id = CL.firstDay.better(c);
      assert.equal(id.own, false, 'nothing better in the pack');
      assert.equal(CL.trade.buyGear(c, c.world.location, id.id).ok, true);
      assert.equal(states(CL, c).wear, 'open', 'bought is not worn');
      assert.deepEqual(plain(CL.firstDay.better(c)), { id: id.id, own: true });
      assert.equal(CL.character.equip(id.id, c), true);
    },
    hire(CL, c) {
      const men = c.roster.length;
      assert.equal(CL.party.recruit(CL.party.troopsOffered()[0]), true);
      assert.equal(c.roster.length, men + 1);
    },
    job(CL, c) {
      const o = CL.contracts.offersAt(c, c.world.location).find((x) => !x.deposit || x.deposit <= c.gold);
      assert.equal(CL.contracts.accept(c, c.world.location, o.template).ok, true);
    },
  };
  const ids = Object.keys(does);
  for (let turn = 0; turn < ids.length; turn++) {
    const { CL, c } = rescued();
    arrive(CL, c);
    deliver(CL);
    c.gold += 200; // the money has its own test
    const order = [...ids.slice(turn), ...ids.slice(0, turn)];
    for (const [i, id] of order.entries()) {
      const before = states(CL, c);
      assert.notEqual(before[id], 'done', `${id} first`);
      const [renown, xp] = [c.renown, c.character.xp];
      does[id](CL, c);
      assert.deepEqual([c.renown, c.character.xp], [renown, xp], 'a tick pays nothing');
      assert.ok(c.story.guide.done.includes(id), id);
      if (i < ids.length - 1) assert.equal(CL.firstDay.steps(c).n, i + 2);
    }
    assert.equal(CL.firstDay.steps(c), null, 'all done: the list is over');
  }
});

test('P17-09: the robbers’ piece worn at the mill counts, the village’s volunteers do not', () => {
  const { CL } = newCampaign(9, 'traveller', { plain: false });
  const c = CL.campaign;
  CL.story.emit('recruit', { troop: 'levy' }, c);
  assert.equal(c.story.guide.done.includes('hire'), false);
  c.inventory.leather_cap = 1;
  CL.character.equip('leather_cap', c);
  assert.equal(c.story.guide.done.includes('wear'), true);
});

test('P17-09: five origins in six kingdoms can feed the company, hire one man and still pay the first week', () => {
  for (const realm of REALMS) {
    for (const origin of ORIGINS) {
      const { CL, c } = rescued(origin, realm);
      arrive(CL, c);
      deliver(CL);
      const who = `${origin} in ${realm}`;
      assert.equal(states(CL, c).hire, 'open', who);
      assert.equal(CL.upkeep.buyFood(c, CL.upkeep.dailyRations(c) * 3), true, who);
      const [cheap] = CL.party.troopsOffered().sort((a, b) => CL.party.recruitPrice(a) - CL.party.recruitPrice(b));
      assert.equal(CL.party.recruit(cheap), true, who);
      assert.ok(c.gold >= CL.upkeep.weeklyWages(c), `${who}: ${c.gold} for ${CL.upkeep.weeklyWages(c)}`);
      assert.ok(CL.contracts.offersAt(c, c.world.location).length, `${who}: there is a job`);
    }
  }
});

test('P17-09: an empty purse: hiring waits and says how much is missing; nothing is pointed at that cannot be paid', () => {
  const { CL, c } = rescued();
  arrive(CL, c);
  c.gold = 5;
  const hire = CL.firstDay.steps(c).steps.find((s) => s.id === 'hire');
  assert.deepEqual([hire.state, hire.show], ['later', false]);
  assert.match(hire.where, /^Later: with \d+ crowns more/);
  assert.equal(CL.firstDay.better(c), null);
  assert.equal(CL.firstDay.ask(c, 'wear'), null);
  const step = (id) => CL.firstDay.steps(c).steps.find((s) => s.id === id);
  c.food = 0;
  assert.equal(step('food').show, false);
  assert.match(step('food').where, /^Later: 3 days’ food costs \d+ crowns here/);
  c.gold = 500;
  assert.equal(step('food').show, true);
  assert.equal(step('hire').show, true);
  const men = CL.party.menHere;
  CL.party.menHere = () => 0;
  assert.deepEqual([step('hire').show, step('hire').where], [false, 'No men today.']);
  CL.party.menHere = men;
  const may = CL.rights.may;
  CL.rights.may = (camp, who, act, at) => (act === 'contract' ? { ok: false, reason: 'No work for enemies.' } : may(camp, who, act, at));
  assert.deepEqual([step('job').show, step('job').where], [false, 'No work for enemies.']);
  CL.rights.may = may;
  // A village with no board: no Show me that leads nowhere.
  const v = Object.values(CL.content.table('settlements')).find((s) => !s.services.includes('contracts'));
  arrive(CL, c, v.id);
  assert.equal(CL.firstDay.steps(c).steps.find((s) => s.id === 'job').show, false);
});

test('P17-09: armour against what you wear, in a word; weapons keep their own words', () => {
  const { CL, c } = rescued();
  c.equipment.head = 'leather_cap';
  assert.equal(CL.gear.verdict(c, 'iron_helm').text, 'Better than you wear: +1 armor');
  assert.equal(CL.gear.verdict(c, 'leather_cap').word, 'Same');
  c.equipment.head = 'iron_helm';
  assert.equal(CL.gear.verdict(c, 'leather_cap').text, 'Worse than you wear: −1 armor');
  assert.equal(CL.gear.verdict(c, 'bascinet') === null, !CL.gear.meets(c, 'bascinet'), 'not of what you cannot use yet');
  assert.equal(CL.gear.verdict(c, c.equipment.weapon), null);
});

test('P17-09: the road: the first friend, the first foe and the speed button, once each; the ride waits and goes on; the speed is not touched', () => {
  const { CL, c } = rescued();
  const s = CL.content.table('settlements').stonebridge;
  Object.assign(c.world, { location: null, x: s.mapX + 9, y: s.mapY + 5 });
  c.day = 0.5; // noon
  const by = (kind, hostile) => c.parties.find((p) => {
    const t = CL.content.get('party_templates', p.template);
    return !p.questTag && t.kind === kind && CL.parties.hostileTo(c, t) === hostile;
  });
  const [friend, foe] = [by('patrol', false), by('bandit', true)];
  assert.ok(friend && foe);
  c.parties = [];
  assert.deepEqual(plain(CL.firstDay.sighting(c).map((x) => x.id)), ['pace'], 'an empty road: the speed button alone');
  c.story.flags.origin_done = true;
  assert.equal(CL.firstDay.paceWaits(c), true, 'the longer hint on speed stands back for the road’s own card');
  c.parties = [foe, friend];
  Object.assign(friend, { x: c.world.x + 2, y: c.world.y });
  Object.assign(foe, { x: c.world.x - 3, y: c.world.y });
  const speed = CL.settings.get('mapSpeed');
  CL.game.mode = 'map';
  const ride = { type: 'settlement', id: 'stonebridge', x: s.mapX, y: s.mapY };
  CL.game.travel = ride;
  assert.equal(CL.tips.lookAround(CL.game, 10_000), true);
  assert.equal(CL.game.travel, null, 'the ride waits');
  const told = [];
  for (let i = 0; i < 5 && CL.tips.looking(); i++) {
    told.push(CL.tips.showing().text);
    CL.tips.dismiss();
  }
  assert.equal(told.length, 3);
  assert.match(told[0], /no enemies of yours/);
  assert.match(told[1], /Enemies, and (stronger|weaker|about as strong)/);
  assert.match(told[2], /how fast time runs/);
  for (const t of told) assert.ok(t.split(/\s+/).length <= 25, t);
  assert.equal(CL.game.travel, ride, 'and goes on');
  assert.equal(CL.settings.get('mapSpeed'), speed, 'D-P17l');
  assert.equal(CL.firstDay.paceWaits(c), false);
  assert.equal(CL.tips.lookAround(CL.game, 20_000), false, 'never twice');
  const kept = CL.save.sanitize(plain(c));
  assert.deepEqual(['friend', 'foe', 'pace'].filter((x) => kept.story.guide.done.includes(x)).length, 3, 'kept in the save');
});
