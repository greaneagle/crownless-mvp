// The hints and the guide together (P10-07, P13-05, P17-02; P17-11: every hint's words and moment, what the
// guide has taught is not said again, and one setting: All, Few or Off); How to Play by stage.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const { newCampaign } = require('../scripts/simulate-campaign');

/** Show and close whatever is due on this screen; the ids shown, in order. */
function showAll(CL, mode, n = 10) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = CL.tips.check(mode);
    if (!t) break;
    out.push(t.id);
    CL.tips.dismiss();
  }
  return out;
}

/** Everyone's campaign after the opening, with the guide as given, on the road with nothing due. */
function afterwards(level = 'off', done = []) {
  const { CL } = newCampaign(35, 'traveller', { realm: 'valedorn', plain: false });
  CL.settings.set('tips', 'all');
  CL.tips.reset();
  const c = CL.campaign;
  CL.story.skipOpening(c);
  c.story.guide = { level, done };
  Object.assign(c.character, { skillPoints: 0, attributePoints: 0 });
  Object.assign(c, { food: 200, parties: [] });
  c.nextWagesDay = c.day + 7;
  c.world.location = null;
  CL.game.mode = 'map';
  for (let t = CL.tips.check('map'); t && ['save', 'speed'].includes(t.id); t = CL.tips.check('map')) CL.tips.dismiss(); // said on the first day out
  CL.tips.putAway();
  return { CL, c };
}
const words = (s) => s.split(/\s+/).length;

test('P17-11: every hint is 25 words at most (a battle’s line 15), names a real moment and topic, and the retired ones are gone', () => {
  const { CL } = loadGame({ party: false });
  const all = Object.values(CL.content.table('tips'));
  for (const t of all) {
    for (const s of [t.text, t.textTouch, t.textKeys].filter(Boolean)) assert.ok(words(s) <= 25, `${t.id}: ${words(s)}`);
    if (t.on === 'battle') for (const s of [t.short, t.shortTouch, t.shortKeys].filter(Boolean)) assert.ok(words(s) <= 15, `${t.id}: one line`);
    if (t.when) assert.ok(CL.tips.WHEN[t.when], t.id);
    assert.equal(t.guide, undefined, 'no hint is a step of the guide');
  }
  assert.deepEqual(Object.keys(CL.tips.WHEN).filter((k) => !all.some((t) => t.when === k)), [], 'no moment left over');
  for (const id of ['settlement', 'town', 'map', 'encounter', 'battle', 'reserves', 'saves', 'realm', 'diplomacy', 'fief']) assert.equal(CL.content.table('tips')[id], undefined, `${id}: retired`);
  assert.deepEqual(Array.from(CL.content.validate()), []);
});

test('with each origin, the opening meets you in the village with the rescue’s card, not the old guide steps', () => {
  for (const origin of Object.keys(loadGame({ party: false }).CL.content.table('origins'))) {
    const { CL } = newCampaign(31, origin, { realm: 'valedorn', plain: false });
    CL.settings.set('tips', 'all');
    CL.tips.reset();
    CL.game.mode = 'settlement';
    assert.deepEqual(showAll(CL, 'settlement'), ['guide:q0'], `${origin}: the giver's card`);
    assert.deepEqual(showAll(CL, 'settlement'), [], `${origin}: not again`);
    CL.game.mode = 'map';
    // P12-08: then the hint for the five creation points, kept (none placed in this start).
    assert.deepEqual(showAll(CL, 'map'), ['points'], `${origin}: no map step`);
  }
});

test('P17-11: no hint repeats what the guide has taught, or is still there to teach; without the guide each comes once', () => {
  // Every lesson a hint stands for: the guide done with it, and the hint is never due.
  const { CL, c } = afterwards();
  const taught = Object.values(CL.content.table('tips')).filter((t) => t.taught);
  assert.ok(taught.length >= 13);
  c.food = 0;
  assert.equal(CL.tips.due('map')?.id, 'lowFood');
  c.story.guide.done = ['hunger'];
  assert.equal(CL.tips.due('map'), null, 'said by the guide in this campaign');
  // The guide still with you says it itself.
  const g = afterwards('full');
  CL.game.mode = 'map';
  g.c.food = 0;
  assert.equal(g.CL.firstWeek.on(g.c), true);
  assert.equal(g.CL.tips.due('map'), null);
  g.CL.story.finish(g.c, 'q1', 'done');
  g.c.day += 40;
  g.c.nextWagesDay = g.c.day + 7;
  assert.equal(g.CL.firstWeek.on(g.c), false);
  assert.equal(g.CL.tips.due('map')?.id, 'lowFood', 'it left without saying it');
});

test('P17-11: who plays without the guide gets a hint for each thing it would have taught, at its first use', () => {
  const { CL, c } = afterwards('story');
  const next = (mode) => {
    const id = CL.tips.due(mode)?.id ?? null;
    if (id) {
      CL.tips.check(mode);
      CL.tips.dismiss();
    }
    return id;
  };
  const all = (mode) => {
    const out = [];
    for (let id = next(mode); id; id = next(mode)) out.push(id);
    return out;
  };
  assert.deepEqual(all('map'), []);
  // The road: a foe, a wound, payday, food.
  c.roster[0].woundedUntil = c.day + 2;
  c.nextWagesDay = c.day + 1;
  c.food = 0;
  const { CL: other } = newCampaign(36, 'traveller', { realm: 'valedorn' });
  const foe = JSON.parse(JSON.stringify(other.campaign.parties.find((p) => other.content.get('party_templates', p.template).kind === 'bandit' && !p.questTag)));
  c.parties = [Object.assign(foe, { x: c.world.x + 2, y: c.world.y })];
  assert.deepEqual(all('map').sort(), ['bands', 'lowFood', 'wages', 'wounded']);
  // The band, face to face.
  CL.parties.open(foe.id);
  assert.deepEqual(all('encounter'), ['choice']);
  // The town: men for hire, a job, a better coat.
  const s = CL.content.table('settlements').stonebridge;
  Object.assign(c.world, { location: s.id, x: s.mapX, y: s.mapY });
  Object.assign(c, { roster: [], gold: 500, food: 100 });
  CL.game.mode = 'settlement';
  assert.deepEqual(all('settlement'), ['hire']);
  assert.ok(all('contracts').includes('contracts'));
  assert.deepEqual(all('character'), ['character']);
  assert.deepEqual(all('journal'), ['journal']);
  // The fight, also the rescue's own: how to strike and guard, then your men, the field, and the parry after a block.
  for (let i = 0; i < 4; i++) CL.save.addSoldier(c, 'levy');
  CL.combat.startBattle({ id: 't', name: 'T', map: 'grass_field', waves: [{ looter: 4 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, loot: 'low', tutorial: { steps: ['move', 'attack'] } });
  assert.equal(CL.game.fightSteps, null, 'no steps without the guide');
  CL.settings.set('battlefield', 'large');
  Object.assign(CL.game.enemies[0], { x: CL.game.hero.x + 900, y: CL.game.hero.y });
  for (const e of CL.game.enemies) e.x = CL.game.hero.x + 900;
  assert.deepEqual(all('battle').filter((id) => ['fight', 'orders'].includes(id)), [], 'nobody near yet');
  CL.game.enemies[0].x = CL.game.hero.x + 200;
  assert.deepEqual(all('battle'), ['fight', 'orders']);
  CL.game.report.hero.blocks = 1;
  assert.deepEqual(all('battle'), ['parry']);
  // Each once, for good.
  assert.deepEqual([all('map'), all('encounter'), all('battle'), all('journal')], [[], [], [], []]);
});

test('P17-11: no hint about what you cannot do yet', () => {
  const { CL, c } = afterwards();
  const s = CL.content.table('settlements').stonebridge;
  Object.assign(c.world, { location: s.id, x: s.mapX, y: s.mapY });
  Object.assign(c, { roster: [], gold: 0 });
  CL.game.mode = 'settlement';
  assert.equal(CL.tips.due('settlement'), null, 'no money for a man');
  c.gold = 500;
  assert.equal(CL.tips.due('settlement')?.id, 'hire');
  CL.game.realmTab = 'rule';
  assert.equal(CL.tips.due('realm'), null, 'a captain has no realm to run');
  c.rulers.valedorn = CL.realm.PLAYER;
  assert.equal(CL.tips.due('realm')?.id, 'rule');
  delete c.rulers.valedorn;
  const { serve } = { serve: CL.rights.may(c, 'player', 'serve', s.id).ok };
  assert.equal(CL.tips.WHEN.mayServe(c), serve);
  CL.allegiance.act(c, 'serve', 'valedorn');
  assert.equal(CL.tips.WHEN.mayServe(c), false, 'in service already');
});

test('P17-11: Guide and hints: All, Few (money, food and danger) or Off; an old yes or no is read', () => {
  const { CL, c } = afterwards();
  c.food = 0;
  c.character.skillPoints = 1;
  const due = () => ['map', 'trade', 'siegeAlarm'].map((m) => CL.tips.due(m)?.id ?? null);
  assert.deepEqual(due(), ['lowFood', 'trade', 'siege']);
  CL.settings.set('tips', 'few');
  assert.deepEqual(due(), ['lowFood', null, 'siege']);
  c.food = 200;
  assert.equal(CL.tips.due('map'), null, 'points can wait');
  CL.settings.set('tips', 'off');
  c.food = 0;
  assert.deepEqual(due(), [null, null, null]);
  assert.equal(CL.settings.set('tips', 'loud'), false);
  for (const [was, now] of [[true, 'all'], [false, 'off'], ['few', 'few'], [undefined, 'all'], ['x', 'all']]) assert.equal(CL.settings.sanitize({ tips: was }).tips, now, String(was));
  // The guide's own cards: a wound by Few, a messenger or a friend only by All, none by Off; the lists stay.
  const g = afterwards('full');
  g.c.roster[0].woundedUntil = g.c.day + 2;
  const cards = (v) => {
    g.CL.settings.set('tips', v);
    g.c.story.guide.done = ['friend', 'foe', 'pace'];
    const t = g.CL.tips.check('map');
    if (t) g.CL.tips.putAway();
    return t?.title ?? null;
  };
  assert.deepEqual(['all', 'few', 'off'].map(cards), ['Wounded', 'Wounded', null]);
  assert.ok(g.CL.firstDay.steps(g.c) || g.CL.firstWeek.steps(g.c), 'the list is still in the Journal');
});

test('P17-11: with the setting off, the rescue’s card comes only when something is refused', () => {
  const { CL } = newCampaign(37, 'traveller', { realm: 'valedorn', plain: false });
  CL.game.mode = 'settlement';
  CL.settings.set('tips', 'off');
  assert.equal(CL.tips.check('settlement'), null);
  CL.story.remind(CL.campaign);
  assert.equal(CL.tips.showing()?.story, true);
});

test('the hints’ later moments: food low, then the first day on the road', () => {
  const { CL } = newCampaign(34, 'farmhand', { realm: 'valedorn', plain: false });
  CL.settings.set('tips', 'all');
  CL.tips.reset();
  const c = CL.campaign;
  c.food = 0;
  assert.notEqual(CL.tips.due('map')?.id, 'lowFood', 'P13-06: the giver feeds the company until the handoff');
  CL.story.state(c).quests.q0.status = 'done'; // past the handoff
  assert.equal(CL.tips.due('map').id, 'lowFood');
  CL.tips.check('map');
  CL.tips.dismiss();
  assert.equal(CL.tips.due('map')?.id === 'save', false, 'saving waits for a day on the road');
  c.day = 1.2;
  assert.equal(CL.tips.due('map').id, 'save');
  assert.equal(CL.tips.due('encounter'), null, 'the encounter step is retired: the first fight shows Attack alone');
});

test('How to Play by stage: captain, vassal, lord, ruler, from what you are', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const topics = Object.values(CL.content.table('help_topics'));
  for (const st of ['captain', 'vassal', 'lord', 'ruler']) assert.ok(topics.some((h) => h.stage === st), `topics for a ${st}`);
  assert.equal(CL.tips.stage(c), 'captain');
  CL.allegiance.state(c).kind = 'vassal';
  assert.equal(CL.tips.stage(c), 'vassal');
  const sid = Object.keys(c.holdings).find((id) => c.holdings[id].kind === 'village');
  c.holdings[sid].holder = CL.realm.PLAYER;
  assert.equal(CL.tips.stage(c), 'lord');
  c.rulers.valedorn = CL.realm.PLAYER;
  assert.equal(CL.tips.stage(c), 'ruler');
});

test('P17-02: one card at a time: the guide first, then the hint that waited longest; a moment gone by is dropped', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  Object.assign(CL.ui, { showTip: () => {}, hideTip: null });
  CL.settings.set('tips', 'all');
  CL.tips.reset();
  Object.assign(c, { food: 100 });
  Object.assign(c.character, { skillPoints: 0, attributePoints: 0 });
  c.nextWagesDay = c.day + 90;
  // On the map: points show; then a wound, and low food: danger, food and money, in the table's order.
  CL.game.mode = 'map';
  c.character.skillPoints = 1;
  CL.tips.tick(10_000);
  assert.equal(CL.tips.showing()?.id, 'points');
  c.roster[0].woundedUntil = c.day + 9;
  CL.tips.tick(12_000);
  c.food = 0;
  CL.tips.tick(14_000);
  assert.equal(CL.tips.showing()?.id, 'points', 'one at a time');
  CL.tips.dismiss();
  CL.tips.tick(16_000);
  assert.equal(CL.tips.showing()?.id, 'lowFood', 'food first');
  CL.tips.dismiss();
  CL.tips.tick(18_000);
  assert.equal(CL.tips.showing()?.id, 'wounded', 'then who was waiting');
  CL.tips.dismiss();
  // In a battle: a miss while another line shows is told in time, or not at all.
  const fight = () => CL.combat.startBattle({ id: 't', name: 'T', map: 'grass_field', waves: [{ looter: 2 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, loot: 'low' });
  fight();
  CL.game.brokeGuard = true;
  CL.tips.tick(30_000);
  assert.equal(CL.tips.showing()?.id, 'shieldPressure');
  CL.game.whiffed = true;
  CL.tips.tick(32_000);
  CL.tips.tick(32_000 + CL.tips.LATE + 1000);
  CL.tips.dismiss();
  CL.tips.tick(50_000);
  assert.equal(CL.tips.showing(), null, 'dropped, not told late');
  CL.game.whiffed = true;
  CL.tips.tick(52_000);
  assert.equal(CL.tips.showing()?.id, 'whiff', 'the next time it happens');
});

test('P17-02: a tip that names a control waits until it is on the screen; "tap" is "click" with a mouse', () => {
  const { CL } = loadGame();
  Object.assign(CL.ui, { showTip: () => {}, hideTip: null });
  CL.settings.set('tips', 'all');
  CL.tips.reset();
  for (const id of ['prepare', 'speed', 'points']) assert.ok(CL.content.get('tips', id).needs?.length, id);
  CL.ui.onScreen = () => false; // the first fight's preparation: Fight and Back alone
  assert.equal(CL.tips.due('prepare'), null);
  CL.ui.onScreen = (sel) => sel === '#prepPanel .prepPresets';
  assert.equal(CL.tips.due('prepare')?.id, 'prepare');
  CL.input = { lastUsed: () => 'mouse' };
  assert.equal(CL.tips.say('Tap it: tap the taproom.'), 'Click it: click the taproom.');
  CL.input = { lastUsed: () => 'touch' };
  assert.equal(CL.tips.say('Tap it.'), 'Tap it.');
  for (const t of Object.values(CL.content.table('tips'))) {
    if (t.on !== 'battle') continue;
    for (const s of [t.short, t.shortTouch, t.shortKeys].filter(Boolean)) assert.ok(s.split(/\s+/).length <= 15, `${t.id}: one line`);
  }
});

test('P17-02: the first steps follow the opening’s stages, in every kingdom, and end with it; the guide’s memory survives a reload', () => {
  for (const realm of ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach']) {
    const { CL } = newCampaign(35, 'traveller', { realm, plain: false });
    const c = CL.campaign;
    const seen = [];
    for (const st of ['q0_ask', 'q0_witness', 'q0_gather', 'q0_mill', 'q0_free']) {
      if (st !== 'q0_ask') CL.story.setStage(c, 'q0', st);
      const s = CL.story.firstSteps(c);
      assert.equal(s.steps.filter((x) => x.state === 'now').length, 1);
      assert.equal(s.steps.filter((x) => x.state === 'done').length, s.n - 1, `${realm} ${st}: ticked`);
      assert.equal(s.steps.length, 8);
      seen.push(s.steps[s.n - 1].text);
    }
    assert.equal(new Set(seen).size, 5);
    assert.ok(seen.every((x) => x && !/[{}]|undefined|null/.test(x)), `${realm}: ${seen.join(' | ')}`);
    CL.story.finish(c, 'q0', 'done');
    assert.equal(CL.story.firstSteps(c), null);
  }
  const { CL } = newCampaign(36, 'traveller', { realm: 'valedorn', plain: false });
  const c = CL.campaign;
  assert.deepEqual(JSON.parse(JSON.stringify(c.story.guide)), { level: 'full', done: [] });
  CL.story.lessonDone(c, 'attack');
  CL.story.lessonDone(c, 'dance');
  CL.story.setStage(c, 'q0', 'q0_gather');
  const s = {};
  const saved = JSON.parse(JSON.stringify(c));
  saved.story.guide.done.push('moon', 7);
  s.startRealm = c.startRealm;
  CL.story.sanitize(s, saved);
  assert.deepEqual(JSON.parse(JSON.stringify(s.story.guide)), { level: 'full', done: ['attack', 'ask'] }, 'the steps passed are kept; anything unknown is not');
  assert.equal(s.story.quests.q0.cue, undefined, 'a card not yet passed comes back after a reload');
  CL.story.sanitize(s, { ...saved, story: { ...saved.story, guide: 'junk' } });
  assert.deepEqual(JSON.parse(JSON.stringify(s.story.guide)), { level: 'full', done: [] });
});
