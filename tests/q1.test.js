// Q1 "A Stranger's Wage" (GDD §4 onboarding; Gate D 4.8). P13-04 (D-P13c): the delivery of the rescue's
// sealed letter; its old grain wagon route is the errand sq_wagon, the outlaws and the recruiter retired.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

/** Pick the option whose text matches. */
function say(CL, conv, re) {
  const o = conv.options.find((x) => re.test(x.text));
  assert.ok(o, `no option ${re} in ${conv.options.map((x) => x.text).join(' | ')}`);
  return CL.story.choose(conv, o.index);
}

/** Travel on the real world map until arrival (or an encounter stops us). */
function travel(CL, sid) {
  const s = CL.content.get('settlements', sid);
  if (CL.game.mode !== 'map') CL.world.leaveSettlement();
  CL.world.travelTo({ type: 'settlement', id: sid, x: s.mapX, y: s.mapY });
  for (let i = 0; i < 5000 && CL.game.travel && CL.game.mode === 'map'; i++) CL.world.update(0.1);
}

function fightAndWin(CL) {
  assert.equal(CL.game.mode, 'encounter');
  CL.parties.attack();
  CL.debugTools.endBattleNow(true);
  CL.world.returnToMap();
}

const stage = (CL, q = 'sq_wagon') => CL.story.state(CL.campaign).quests[q]?.stage;

/** P13-04: the rescue is done (as the plain start gives it): the letter in hand, Q1 begun. */
function rescued(CL) {
  CL.story.skipQuest(CL.campaign, 'q0');
  assert.equal(CL.story.questStatus(CL.campaign, 'q1'), 'active');
  assert.equal(CL.campaign.inventory.sealed_letter, 1);
}

/** Deliver the letter to the Elder and collect. */
function deliver(CL) {
  const c = CL.campaign;
  const before = { gold: c.gold, renown: c.renown, rep: c.reputation.valedorn };
  let v = CL.story.talk('story_elder');
  assert.equal(v.node, 'q1_deliver');
  assert.match(v.text, /Hob home from the old mill/);
  assert.match(v.text, /old imperial eagle/);
  v = say(CL, v, /What does it mean/);
  assert.equal(v.node, 'q1_charter');
  assert.match(v.text, /charter that says who should hold Greywall/);
  v = say(CL, v, /Where is it now/); // P17-09: the goodbye
  assert.match(v.text, /Caravan Master Oswin, in Eastwatch/, 'points the way to Q2');
  assert.equal(CL.story.questStatus(c, 'q1'), 'done');
  assert.equal(c.gold, before.gold + 50);
  assert.equal(c.renown, before.renown + 15, 'GDD: major story resolution +15 renown');
  assert.equal(c.reputation.valedorn, before.rep + 10, 'GDD: helping a faction +10');
  assert.equal(c.inventory.sealed_letter, 1, 'the letter stays with you, for the caravan master');
  assert.equal(CL.story.state(c).flags.knows_charter, true);
}

function takeWagon(CL) {
  let v = CL.story.talk('story_elder');
  v = say(CL, v, /work for me/);
  assert.equal(v.node, 'sq_wagon_offer');
  return say(CL, v, /grain wagon/);
}

function report(CL) {
  const c = CL.campaign;
  const gold = c.gold;
  const v = CL.story.talk('story_elder');
  assert.equal(v.node, 'sq_wagon_report');
  const text = v.text;
  say(CL, v, /Glad to help/);
  assert.equal(CL.story.questStatus(c, 'sq_wagon'), 'done');
  assert.equal(c.gold, gold + 40);
  return text;
}

test('Q1 is the delivery: the sealed letter to the Elder in Stonebridge, marked on the map, no deadline', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  rescued(CL);
  const q = CL.story.currentQuest(c);
  assert.equal(q.objective, 'Take the sealed letter to Elder Maren in Stonebridge.');
  assert.deepEqual([...CL.story.marks(c).map((m) => m.id)], ['stonebridge']);
  assert.equal(CL.content.get('quests', 'q1').stages[0].deadline, undefined);
  CL.party.advanceDays(20);
  assert.equal(CL.story.questStatus(c, 'q1'), 'active', 'it waits');
  deliver(CL);
  assert.equal(CL.story.marks(c).length, 0, 'every restriction and mark lifts');
  // Shown to the caravan master, the letter is known.
  c.world.location = 'eastwatch';
  assert.match(CL.story.talk('caravan_master').text, /that letter you carry\. The same eagle/);
});

test('the grain wagon is an errand after the delivery: Oakford, the ambush on the road home, then the Elder', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  rescued(CL);
  assert.equal(CL.story.talk('story_elder').options.some((o) => /work for me/.test(o.text)), false, 'not before the letter');
  deliver(CL);
  const v = takeWagon(CL);
  assert.match(v.text, /Oakford/);
  assert.equal(CL.content.get('quests', 'sq_wagon').side, true);
  assert.equal(stage(CL), 'sq_wagon_go');
  assert.equal(c.parties.some((p) => p.questTag), false, 'no ambush yet');

  travel(CL, 'oakford');
  assert.equal(c.world.location, 'oakford');
  assert.equal(stage(CL), 'sq_wagon_back');
  const band = c.parties.find((p) => p.questTag === 'sq_wagon_ambush');
  assert.ok(band, 'the ambush is waiting');
  assert.deepEqual({ ...band.troops }, { looter: 3 });

  travel(CL, 'stonebridge');
  assert.equal(CL.game.partyId, band.id, 'the Reavers stop the wagon');
  assert.match(CL.parties.current().text, /grain wagon/, 'the ambush has its own words');
  fightAndWin(CL);
  assert.equal(stage(CL), 'sq_wagon_report');
  assert.equal(c.parties.some((p) => p.questTag), false);
  travel(CL, 'stonebridge');
  assert.match(report(CL), /broke the ambush/);
});

test('the wagon: slipping past the ambush still finishes the job', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  rescued(CL);
  deliver(CL);
  takeWagon(CL);
  travel(CL, 'oakford');
  const band = c.parties.find((p) => p.questTag === 'sq_wagon_ambush');
  band.ignoreUntil = 99; // they never notice us
  travel(CL, 'stonebridge');
  assert.equal(c.world.location, 'stonebridge');
  assert.equal(stage(CL), 'sq_wagon_report');
  assert.equal(c.parties.includes(band), false, 'the ambush packs up');
  assert.match(report(CL), /slipped past/);
});

test('the wagon: losing to the ambush or losing the band does not soft-lock it', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  rescued(CL);
  deliver(CL);
  takeWagon(CL);
  travel(CL, 'oakford');
  let band = c.parties.find((p) => p.questTag === 'sq_wagon_ambush');
  CL.game.partyId = band.id;
  CL.parties.attack();
  CL.debugTools.endBattleNow(false);
  CL.world.returnToMap();
  assert.equal(stage(CL), 'sq_wagon_back');
  assert.ok(c.parties.some((p) => p.questTag === 'sq_wagon_ambush'), 'still waiting');
  // Gone some other way: it comes back.
  c.parties = c.parties.filter((p) => !p.questTag);
  CL.parties.ensure(c);
  band = c.parties.find((p) => p.questTag === 'sq_wagon_ambush');
  assert.ok(band);
  // Patrols leave it alone and it fights nobody off-screen.
  const patrol = CL.parties.spawn(c, 'valedorn_patrol');
  Object.assign(patrol, { x: band.x, y: band.y, troops: { guard: 20 } });
  c.world.location = 'stonebridge';
  CL.parties.tick(c, 1);
  assert.ok(c.parties.includes(band));
  // Saved and reloaded, it keeps its tag.
  const s = CL.save.sanitize(JSON.parse(JSON.stringify(c)));
  assert.equal(s.parties.find((p) => p.id === band.id).questTag, 'sq_wagon_ambush');
});

test('the old routes are retired: no outlaws or recruiter work, and the recruiter only talks trade', () => {
  const { CL } = loadGame();
  const q1 = CL.content.get('quests', 'q1');
  assert.deepEqual([...q1.stages.map((s) => s.id)], ['q1_deliver']);
  assert.equal(q1.common, undefined, 'the rescue is the common quest now');
  assert.equal(CL.content.get('quests', 'q0').common, true);
  assert.equal(CL.story.talk('story_recruiter').node, 'talk');
});

test('Q1 is optional: the sandbox runs without it and the Elder can wait', () => {
  const { CL } = loadGame();
  CL.party.advanceDays(20);
  assert.equal(CL.story.questStatus(CL.campaign, 'q1'), 'unstarted');
  assert.equal(CL.story.talk('story_elder').node, 'first');
});
