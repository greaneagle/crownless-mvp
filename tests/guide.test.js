// P10-07: onboarding (P13-05: the rescue teaches the town, hiring, the map and the first fight; the
// guide keeps food and saving). A guide for the beginner steps, whatever the origin, each shown once at its
// moment and skippable one at a time or all at once; hint cards for everything deeper; one setting;
// How to Play by stage.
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

test('the guide: from P13-05 only food and saving are steps (the rescue teaches the rest), every one a card that points at How to Play', () => {
  const { CL } = loadGame({ party: false });
  const steps = CL.tips.guideSteps().map((t) => t.id);
  assert.deepEqual(JSON.parse(JSON.stringify(steps)), ['lowFood', 'save']);
  assert.deepEqual({ ...CL.tips.step(CL.content.get('tips', 'save')) }, { n: 2, of: 2 });
  for (const id of ['settlement', 'town', 'hire', 'map', 'encounter', 'battle']) assert.equal(CL.content.table('tips')[id], undefined, `${id}: retired (D-P13h)`);
  assert.equal(CL.tips.step(CL.content.get('tips', 'trade')), null, 'the market is a hint, not a step');
  // Everything deeper is a hint: the market, contracts, the Realm screen, fiefs, sieges, armies, houses, rule.
  for (const id of ['trade', 'contracts', 'realm', 'fief', 'siege', 'army', 'houses', 'rule']) {
    const t = CL.content.get('tips', id);
    assert.ok(t && !t.guide, `${id} is a hint`);
  }
  assert.deepEqual(Array.from(CL.content.validate()), []);
});

test('with each origin, the opening meets you in the village with the rescue’s card, not the old guide steps', () => {
  for (const origin of Object.keys(loadGame({ party: false }).CL.content.table('origins'))) {
    const { CL } = newCampaign(31, origin, { realm: 'valedorn', plain: false });
    CL.settings.set('tips', true);
    CL.tips.reset();
    CL.game.mode = 'settlement';
    assert.deepEqual(showAll(CL, 'settlement'), ['guide:q0'], `${origin}: the giver's card`);
    assert.deepEqual(showAll(CL, 'settlement'), [], `${origin}: not again`);
    CL.game.mode = 'map';
    // P12-08: then the hint for the five creation points, kept (none placed in this start).
    assert.deepEqual(showAll(CL, 'map'), ['points'], `${origin}: no map step`);
  }
});

test('skip one step (Got it) and the next still comes; skip the guide and only the hints are left', () => {
  const { CL } = newCampaign(32, 'traveller', { realm: 'aurelian', plain: false });
  CL.settings.set('tips', true);
  CL.tips.reset();
  const c = CL.campaign;
  CL.save.addSoldier(c, 'levy'); // lowFood waits for a company to feed
  c.food = 0;
  c.day = 1.2;
  CL.game.mode = 'map';
  assert.notEqual(CL.tips.due('map')?.id, 'lowFood', 'P13-06: the giver feeds the company until the handoff');
  CL.story.state(c).quests.q0.status = 'done'; // past the handoff
  assert.equal(CL.tips.due('map').id, 'lowFood');
  CL.tips.check('map');
  CL.tips.dismiss(); // Got it: this step only
  assert.equal(CL.tips.due('map').id, 'save');
  CL.tips.skipGuide();
  for (const mode of ['settlement', 'town', 'map', 'encounter', 'battle']) assert.equal(CL.tips.due(mode)?.guide, undefined, `${mode}: no guide step`);
  assert.equal(CL.tips.due('trade').id, 'trade', 'a hint still shows the first time');
  // Show hints again brings the guide back too.
  CL.tips.reset();
  assert.equal(CL.tips.due('map').id, 'lowFood');
});

test('one setting turns the guide and the hints off, and back on', () => {
  const { CL } = newCampaign(33, 'noble', { realm: 'valedorn', plain: false });
  CL.tips.reset();
  CL.settings.set('tips', false);
  for (const mode of ['settlement', 'map', 'trade', 'realm']) assert.equal(CL.tips.due(mode), null, mode);
  CL.settings.set('tips', true);
  assert.equal(CL.tips.due('trade').id, 'trade');
});

test('the guide’s later moments: food low, then the first day on the road', () => {
  const { CL } = newCampaign(34, 'farmhand', { realm: 'valedorn', plain: false });
  CL.settings.set('tips', true);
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
  CL.settings.set('tips', true);
  CL.tips.reset();
  Object.assign(c, { food: 100 });
  Object.assign(c.character, { skillPoints: 0, attributePoints: 0 });
  // On the map: points show; a wound comes, then low food. The guide's step (food) goes before the wound.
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
  assert.equal(CL.tips.showing()?.id, 'lowFood', 'the guide first');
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
  CL.settings.set('tips', true);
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
