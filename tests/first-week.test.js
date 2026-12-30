// P17-10: the first week (js/first-week.js): the first job's odds in every kingdom, when the cards and the list
// are on, what you could become against the real rules, and the four roads. The screens: tests/browser/first-week.spec.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const { newCampaign } = require('../scripts/simulate-campaign');

const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];
const ORIGINS = ['traveller', 'noble', 'farmhand', 'scout', 'peddler'];
const plain = (x) => JSON.parse(JSON.stringify(x));
const words = (t) => t.split(/\s+/).length;

/** The letter delivered in your home town, the guide still on. */
function week(origin = 'traveller', realm = 'valedorn', seed = 7) {
  const { CL } = newCampaign(seed, origin, { realm, plain: false });
  const c = CL.campaign;
  CL.story.skipOpening(c);
  c.story.guide = { level: 'full', done: [] };
  CL.story.finish(c, 'q1', 'done');
  const s = CL.content.table('settlements')[CL.story.castOf(c).home];
  Object.assign(c.world, { location: s.id, x: s.mapX, y: s.mapY });
  CL.game.mode = 'settlement';
  return { CL, c, home: s.id };
}

test('P17-10: the board’s first hunt suits the company, in six kingdoms, 40 seeds, by the normal pay, and nothing is drawn for it', () => {
  let smaller = 0;
  for (const realm of REALMS) {
    const { CL, c, home } = week('traveller', realm);
    for (let seed = 1; seed <= 40; seed++) {
      while (c.roster.length > seed % 5) c.roster.pop();
      while (c.roster.length < seed % 5) CL.save.addSoldier(c, 'levy');
      const roll = (level) => {
        c.story.guide.level = level;
        c.contractOffers = {};
        c.rngSeed = seed * 7919;
        const o = plain(CL.contracts.offerAt(c, home));
        return { o, seed: c.rngSeed };
      };
      const [bare, fit] = [roll('off'), roll('full')];
      const who = `${realm} ${seed}: ${JSON.stringify(fit.o)}`;
      assert.equal(fit.seed, bare.seed, `${who}: the same dice`);
      assert.ok(CL.contracts.danger(c, fit.o).odds >= CL.firstWeek.SUITS, who);
      assert.ok(CL.contracts.rideDays(c, home, fit.o.x, fit.o.y, 'hunt') <= 1, who);
      const [n, m] = [CL.autoresolve.bodies(fit.o.troops), CL.autoresolve.bodies(bare.o.troops)];
      assert.ok(n >= 1 && n <= m, who);
      if (n < m) smaller++;
      const t = CL.content.get('contracts', 'bandit_hunt').reward;
      assert.equal(fit.o.reward.gold, Math.round((t.goldBase + t.goldPerTroop * n) * (fit.o.why ? CL.contracts.WORLD.raidPay : 1)), who);
      if (n === m && bare.o.x === fit.o.x) assert.deepEqual({ ...fit.o, id: 0 }, { ...bare.o, id: 0 }, 'one that suits is left alone');
      assert.ok(CL.firstWeek.fits(c, fit.o));
      assert.ok(words(CL.firstWeek.boardText(c)) <= 25, CL.firstWeek.boardText(c));
    }
  }
  assert.ok(smaller > 0, 'some had to be made smaller');
});

test('P17-10: only the first job: a job in hand, one paid, or no guide, and the board is as ever', () => {
  const { CL, c, home } = week();
  const hard = () => ({ ...plain(CL.contracts.makeOffer(c, home)), troops: { reaver: 12 } });
  const same = (why) => {
    const o = hard();
    const was = plain(o);
    assert.deepEqual(plain(CL.firstWeek.suit(c, o)), was, why);
    assert.equal(CL.firstWeek.fits(c, o), false, why);
  };
  assert.ok(CL.autoresolve.bodies(CL.firstWeek.suit(c, hard()).troops) < 12);
  c.contractsDone = 1;
  same('one paid');
  c.contractsDone = 0;
  CL.contracts.accept(c, home);
  same('one in hand');
  c.contract = null;
  for (const level of ['story', 'off']) {
    c.story.guide.level = level;
    same(level);
  }
  c.story.guide.level = 'full';
  c.day += 7.5;
  same('a week on');
});

test('P17-10: it folds a week after the letter, two once a job is paid; the bots have none of it', () => {
  const { CL, c } = week();
  assert.equal(CL.firstWeek.on(c), true);
  c.day += 6.9;
  assert.equal(CL.firstWeek.on(c), true);
  c.day += 0.2;
  assert.equal(CL.firstWeek.on(c), false);
  c.contractsDone = 1;
  assert.equal(CL.firstWeek.on(c), true, 'the work is paid: there is more to say');
  c.day += 7;
  assert.equal(CL.firstWeek.on(c), false);
  assert.equal(CL.firstWeek.steps(c), null);
  const bot = newCampaign(7, 'traveller', {}).CL;
  assert.equal(bot.firstWeek.on(bot.campaign), false);
  assert.deepEqual(plain(bot.firstWeek.cards(bot.campaign, 'map')), []);
});

test('P17-10: the cards: each at its moment, once, 25 words at most', () => {
  const { CL, c, home } = week('farmhand');
  const ids = (mode) => CL.firstWeek.cards(c, mode).map((x) => x.id);
  c.world.location = null;
  c.food = 50;
  c.news.events = [];
  assert.deepEqual(plain(ids('map')), []);
  c.roster[0].woundedUntil = c.day + 2;
  c.food = 1;
  c.gold = 500;
  CL.upkeep.payWages(c);
  assert.deepEqual(plain(ids('map')), ['wound', 'wages', 'hunger']);
  for (const x of CL.firstWeek.cards(c, 'map')) {
    assert.ok(words(x.text) <= 25, `${words(x.text)}: ${x.text}`);
    assert.doesNotMatch(x.text, /undefined|NaN/);
  }
  c.gold = 1;
  CL.upkeep.payWages(c);
  const short = CL.firstWeek.cards(c, 'map').find((x) => x.id === 'wages').text;
  assert.match(short, /^You owed \d+ crowns and paid 1\. Unpaid/);
  assert.ok(words(short) <= 25, short);
  for (const id of ['wound', 'wages', 'hunger']) CL.story.lessonDone(c, id);
  assert.deepEqual(plain(ids('map')), []);
  assert.equal(home, c.story.cast.home);
});

test('P17-10: the choice is told in words that agree with the odds, at the first fight that has one', () => {
  const { CL, c } = week();
  const p = c.parties.find((x) => CL.content.get('party_templates', x.template).kind === 'bandit' && !x.questTag);
  Object.assign(c.world, { location: null, x: p.x, y: p.y });
  CL.parties.open(p.id);
  const said = {};
  for (const men of [0, 3, 6, 12, 30]) {
    while (c.roster.length < men) CL.save.addSoldier(c, 'levy');
    for (const troops of [{ looter: 1 }, { looter: 4 }, { looter: 7 }, { reaver: 5 }, { reaver: 8 }, { reaver: 9 }, { reaver: 20 }]) {
      p.troops = troops;
      const text = CL.firstWeek.cards(c, 'encounter')[0].text;
      const odds = CL.parties.autoEstimate(c).odds;
      const word = CL.autoresolve.riskWord(odds);
      said[word] = text;
      assert.ok(words(text) <= 25, `${words(text)}: ${text}`);
      assert.equal(/should win/.test(text), Math.round(odds * 100) >= 60, `${odds} ${text}`);
      if (Math.round(odds * 100) < 45) assert.doesNotMatch(text, /and may lose/);
    }
  }
  assert.ok(Object.keys(said).length >= 3, Object.keys(said).join());
  CL.story.lessonDone(c, 'choice');
  assert.deepEqual(plain(CL.firstWeek.cards(c, 'encounter')), []);
});

test('P17-10: a messenger only brings what truly happened, near and lately, and not to you', () => {
  const { CL, c, home } = week();
  c.news.events = [];
  c.world.location = null;
  c.food = 50;
  assert.equal(CL.firstWeek.messenger(c), null);
  const near = Object.values(CL.content.table('settlements')).find((s) => s.type === 'village' && CL.world.mapDist(s.mapX, s.mapY, c.world.x, c.world.y) < 40);
  CL.news.record(c, 'fief_granted', { place: near.id, text: `${c.character.name} is granted ${near.name}.` });
  assert.equal(CL.firstWeek.messenger(c), null, 'yours is no news to you');
  CL.news.record(c, 'fief_granted', { place: near.id, text: `Lord Osric is granted ${near.name} by King Edmund.` });
  const [card] = CL.firstWeek.cards(c, 'map');
  assert.equal(card.text, `Lord Osric is granted ${near.name} by King Edmund. The world goes on without you.`);
  assert.equal(card.spot.id, near.id);
  c.day += 4;
  assert.equal(CL.firstWeek.messenger(c), null, 'old news');
  assert.ok(home);
});

test('P17-10: what you could become: the numbers are the rules’ own', () => {
  const { CL, c } = week();
  const crown = c.story.cast.crown;
  const may = (act, at) => CL.rights.may(c, 'player', act, at).ok;
  const ready = () => CL.firstWeek.needs(c).lines.every((l) => l.done);
  const now = () => CL.firstWeek.rungs(c).find((r) => r.state === 'now').id;
  // Captain: ready exactly when the crown would take your oath.
  const V = CL.allegiance.RULES.vassal;
  assert.deepEqual([now(), ready(), may('swear', crown)], ['captain', false, false]);
  assert.match(CL.firstWeek.needs(c).lines[1].text, new RegExp(`of ${V.renown}$`));
  c.reputation[crown] = 24;
  c.renown = V.renown;
  c.allegiance.history = [{ kind: 'mercenary', realm: crown, from: 0, to: 0, end: 'term', serviceDays: V.serviceDays }];
  assert.deepEqual([ready(), may('swear', crown)], [false, false], 'one short of a friend');
  c.reputation[crown] = 25;
  assert.deepEqual([ready(), may('swear', crown)], [true, true]);
  // Vassal, then lord by a real grant, then ruler by the real declaration.
  assert.ok(CL.allegiance.act(c, 'swear', crown));
  assert.equal(now(), 'vassal');
  assert.match(CL.firstWeek.needs(c).lines[0].text, new RegExp(`of ${CL.fiefs.RULES.longService}$`));
  c.story.flags.ending = 'sandbox'; // the forts are free
  const fort = Object.keys(c.holdings).find((sid) => c.holdings[sid].sovereign === crown && c.holdings[sid].kind === 'fort');
  assert.equal(CL.realm.transfer(c, fort, { holder: 'player', willing: true, reason: 'grant' }), true);
  assert.equal(now(), 'lord');
  assert.deepEqual([ready(), may('declare', fort)], [false, false]);
  c.renown = CL.founding.RULES.renown;
  while (c.roster.length < CL.founding.RULES.soldiers) CL.save.addSoldier(c, 'levy');
  assert.deepEqual([ready(), may('declare', fort), CL.firstWeek.needs(c).where.id], [true, true, fort]);
  assert.ok(CL.founding.declare(c, 'player', fort));
  assert.equal(now(), 'ruler');
  assert.deepEqual(plain(CL.firstWeek.needs(c).lines), []);
});

test('P17-10: four roads always exist, for five origins in six kingdoms, sworn or not', () => {
  for (const [i, realm] of REALMS.entries()) {
    const { CL, c } = week(ORIGINS[i % 5], realm);
    const check = (why) => {
      const roads = CL.firstWeek.roads(c);
      assert.deepEqual(plain(roads.map((r) => r.id)), plain(CL.firstWeek.ROADS));
      for (const r of roads) {
        assert.ok(CL.content.table('settlements')[r.spot.id], `${why} ${realm} ${r.id}`);
        assert.ok(words(r.text) <= 25 && !/undefined|null|NaN/.test(r.text), r.text);
      }
      return roads;
    };
    assert.equal(check('day one')[0].spot.id, c.story.cast.rival_town, 'the caravan master');
    c.day += 30;
    CL.tourney.tick(c);
    check('a month on');
    for (const k of Object.keys(c.reputation)) c.reputation[k] = -60;
    check('hated');
    for (const k of Object.keys(c.reputation)) c.reputation[k] = 0;
    CL.allegiance.act(c, 'serve', c.story.cast.crown);
    assert.match(check('in service')[2].text, /^You serve the/);
  }
});

test('P17-10: a road is only a mark: the first choice after a paid job ends the guide, it is saved, and reaching it takes it off', () => {
  const { CL, c } = week();
  assert.equal(CL.firstWeek.choose(c, 'story'), false, 'before the first job it ends nothing');
  assert.equal(CL.firstWeek.on(c), true);
  c.contractsDone = 1;
  assert.equal(CL.firstWeek.opens(c), true);
  assert.equal(CL.firstWeek.steps(c).steps.find((s) => s.id === 'road').state, 'open');
  const quests = plain(c.story.quests);
  assert.equal(CL.firstWeek.choose(c, 'lord'), true);
  assert.equal(CL.firstWeek.on(c), false);
  assert.deepEqual(plain(c.story.quests), quests);
  const spot = CL.firstWeek.road(c).spot;
  assert.equal(CL.story.marks(c)[0].id, spot.id);
  const saved = {};
  saved.world = c.world;
  CL.story.sanitize(Object.assign(saved, plain(c), { story: undefined }), plain(c));
  assert.equal(saved.story.guide.road, 'lord');
  assert.ok(saved.story.guide.done.includes('road'));
  const bad = plain(c);
  bad.story.guide.road = 'moon';
  CL.story.sanitize(Object.assign(saved, plain(c), { story: undefined }), bad);
  assert.equal(saved.story.guide.road, undefined);
  c.world.location = spot.id;
  CL.story.emit('enter', { settlement: spot.id }, c);
  assert.equal(CL.firstWeek.road(c), null);
  assert.deepEqual(plain(CL.story.marks(c)), []);
});

test('P17-10: the mark for work stays where it was put as you ride, and goes when you arrive', () => {
  const { CL, c } = week();
  CL.firstWeek.choose(c, 'work');
  const { spot } = CL.firstWeek.road(c);
  const other = Object.values(CL.content.table('settlements')).filter((s) => s.id !== spot.id);
  for (const s of other) { // beside every other place, and in it
    Object.assign(c.world, { location: null, x: s.mapX, y: s.mapY });
    assert.equal(CL.firstWeek.road(c).spot.id, spot.id, s.id);
    c.world.location = s.id;
    CL.story.emit('enter', { settlement: s.id }, c);
    assert.equal(CL.firstWeek.road(c)?.spot.id, spot.id, s.id);
  }
  Object.assign(c.world, { location: spot.id, x: spot.x, y: spot.y }); // the game says where you are, then that you entered
  CL.story.emit('enter', { settlement: spot.id }, c);
  assert.equal(CL.firstWeek.road(c), null);
});

test('P17-10: a job that runs out, or whose band someone else beat, leaves the first job still to come', () => {
  for (const lose of [(CL, c) => { c.day = c.contract.deadline + 0.1; CL.contracts.tick(c); }, (CL, c) => CL.contracts.onTargetLost(c, c.parties.find((p) => p.id === c.contract.partyId))]) {
    const { CL, c, home } = week();
    CL.contracts.accept(c, home);
    assert.ok(c.contract);
    assert.equal(CL.firstWeek.steps(c).steps[0].show, true);
    lose(CL, c);
    assert.equal(c.contract, null);
    assert.equal(CL.firstWeek.on(c), true);
    assert.equal(CL.firstWeek.steps(c)?.steps[0].state ?? 'open', 'open');
    c.world.location = home;
    c.contractOffers = {};
    assert.equal(CL.firstWeek.fits(c, CL.contracts.offerAt(c, home)), true, 'another that suits');
  }
});

test('P17-19: the first job keeps clear of other bands, one at the town’s gate too, and the camp does not creep nearer', () => {
  for (const realm of REALMS) {
    const { CL, c, home } = week('traveller', realm);
    while (c.roster.length < 5) CL.save.addSoldier(c, 'levy');
    const s = CL.content.table('settlements')[home];
    const o = CL.contracts.offerAt(c, home);
    const far = CL.world.mapDist(s.mapX, s.mapY, o.x, o.y);
    // A band beside the camp, then one between the camp and the town, read again and again.
    for (const k of [1, 0.75, 1, 0.75, 1, 0.75]) {
      const q = CL.parties.spawn(c, 'bandits');
      Object.assign(q, { troops: { reaver: 6 }, x: s.mapX + (o.x - s.mapX) * k, y: s.mapY + (o.y - s.mapY) * k, tx: null, ty: null });
      const b = CL.contracts.offerAt(c, home);
      assert.equal(CL.contracts.danger(c, b).joined, 0, realm);
      assert.equal(CL.firstWeek.fits(c, b), true, realm);
      c.parties.splice(c.parties.indexOf(q), 1);
    }
    assert.ok(CL.world.mapDist(s.mapX, s.mapY, o.x, o.y) > far * 0.3, `${realm}: ${far} then ${CL.world.mapDist(s.mapX, s.mapY, o.x, o.y)}`);
  }
});
