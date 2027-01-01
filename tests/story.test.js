// Quest and dialogue interpreter (GDD §4, §13 event-driven quest flags; Gate D 4.7).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, loadContent } = require('./helpers/load');

/** A game with a fixture quest and conversation added to the content tables. */
function withFixture(opts) {
  const env = loadGame(opts);
  const { CL } = env;
  CL.content.table('quests').tq = {
    id: 'tq',
    title: 'Test Quest',
    giver: 'tq_giver',
    summary: 'A quest for tests.',
    stages: [
      {
        id: 'tq_fight',
        journal: 'Clear the looter camp.',
        on: [{ event: 'battle', match: { win: true, site: 'looter_camp' }, do: [{ stage: 'tq_return' }, { note: 'The camp is cleared.' }] }],
      },
      {
        id: 'tq_return',
        journal: 'Return to Eastwatch.',
        on: [{ event: 'enter', match: { settlement: ['eastwatch'] }, if: { flag: 'allowed' }, do: [{ complete: 'tq' }] }],
      },
    ],
    rewards: { gold: 30, renown: 4, rep: { aurelian: 5 } },
  };
  CL.content.table('dialogue').tq_giver = {
    id: 'tq_giver',
    speaker: 'Quest Giver',
    place: 'eastwatch',
    visible: { not: { quest: 'tq', is: 'done' } },
    start: [{ if: { quest: 'tq', is: 'active' }, node: 'waiting' }, 'offer'],
    nodes: {
      offer: {
        text: 'Will you help?',
        options: [
          { text: 'Yes', do: [{ start: 'tq' }], next: 'thanks' },
          { text: 'Pay me first', if: { gold: 1000 }, next: 'thanks' },
          { text: 'No' },
        ],
      },
      thanks: { text: 'Thank you, {name}.', services: false },
      waiting: { text: 'The camp, {name}.' },
    },
  };
  return env;
}

test('conditions: flags, numbers, quests, kingdoms, the hero and the world', () => {
  const { CL } = loadGame();
  const S = CL.story;
  const c = CL.campaign;
  c.gold = 100;
  c.inventory.sealed_letter = 1;
  S.state(c).flags.seen = 'yes';
  const yes = [
    { flag: 'seen' },
    { flag: 'seen', is: 'yes' },
    { not: { flag: 'other' } },
    { gold: 100 },
    { gold: { gte: 50, lte: 150 } },
    { any: [{ gold: 999 }, { renown: 0 }] },
    [{ gold: 1 }, { flag: 'seen' }],
    { quest: 'q1', is: 'unstarted' },
    { rep: 'valedorn', gte: 0 },
    { standing: 'aurelian', is: 'neutral' },
    { origin: 'farmhand' },
    { has: 'sealed_letter' },
    { has: 'worn_sword' }, // equipped counts
    { owner: 'greywall_fort', is: 'valedorn' },
    { at: 'stonebridge' },
    { level: 1 },
    { soldiers: 5 },
    { skill: 'trade', gte: 0 },
    { attribute: 'str', gte: 1 },
  ];
  for (const cond of yes) assert.equal(S.test(cond, c), true, JSON.stringify(cond));
  const no = [{ flag: 'other' }, { flag: 'seen', is: 'no' }, { gold: 101 }, { gold: { lte: 99 } }, { all: [{ gold: 1 }, { gold: 1000 }] }, { quest: 'q1' }, { origin: 'scout' }, { has: 'mara_token' }, { soldiers: 6 }];
  for (const cond of no) assert.equal(S.test(cond, c), false, JSON.stringify(cond));
});

test('effects change the campaign, never below zero; recruits respect the party cap', () => {
  const { CL } = loadGame();
  const S = CL.story;
  const c = CL.campaign;
  c.gold = 10;
  S.apply([{ set: 'a' }, { set: 'b', to: 3 }, { gold: -50 }, { renown: 5 }, { give: 'courier_packet' }, { rep: 'aurelian', by: 30 }, { owner: 'ashgate_fort', to: 'valedorn' }], c);
  assert.deepEqual({ ...S.state(c).flags }, { a: true, b: 3 });
  assert.equal(c.gold, 0);
  assert.equal(c.renown, 5);
  assert.equal(c.inventory.courier_packet, 1);
  assert.equal(CL.realm.standing(c, 'aurelian'), 'friendly');
  assert.equal(CL.realm.owner('ashgate_fort', c), 'valedorn');
  S.apply([{ take: 'courier_packet' }, { clear: 'a' }], c);
  assert.equal('courier_packet' in c.inventory, false);
  assert.equal('a' in S.state(c).flags, false);
  const cap = CL.party.partyCap(c);
  S.apply([{ recruit: 'levy', n: 50 }], c);
  assert.equal(c.roster.length, cap);
});

test('quests start once, move through stages and pay their rewards once', () => {
  const { CL } = withFixture();
  const S = CL.story;
  const c = CL.campaign;
  assert.equal(S.start(c, 'tq'), true);
  assert.equal(S.start(c, 'tq'), false, 'already started');
  assert.equal(S.test({ quest: 'tq', stage: 'tq_fight' }, c), true);
  assert.equal(S.setStage(c, 'tq', 'nope'), false);
  const gold = c.gold;
  assert.equal(S.finish(c, 'tq', 'done'), true);
  assert.equal(S.finish(c, 'tq', 'done'), false, 'paid once');
  assert.equal(c.gold, gold + 30);
  assert.equal(c.reputation.aurelian, 5);
  assert.equal(S.questStatus(c, 'tq'), 'done');
});

test('a won battle at the right site moves the quest on; the wrong event or a loss does not', () => {
  const { CL } = withFixture({ random: () => 0.99 });
  const S = CL.story;
  const c = CL.campaign;
  S.start(c, 'tq');
  assert.equal(S.emit('battle', { win: true, site: 'reaver_hideout' }), 0);
  assert.equal(S.emit('battle', { win: false, site: 'looter_camp' }), 0);
  assert.equal(S.emit('enter', { settlement: 'eastwatch' }), 0, 'not the current stage');
  // The real battle path emits the event.
  CL.game.siteId = 'looter_camp';
  CL.game.partyId = null;
  CL.combat.startBattle(CL.content.encounter('looter_band'));
  CL.debugTools.endBattleNow(true);
  assert.equal(S.state(c).quests.tq.stage, 'tq_return');
  assert.deepEqual(Array.from(S.state(c).quests.tq.notes), ['The camp is cleared.']);
  // A trigger with a failing condition waits.
  assert.equal(S.emit('enter', { settlement: 'eastwatch' }), 0);
  S.state(c).flags.allowed = true;
  assert.equal(S.emit('enter', { settlement: 'stonebridge' }), 0, 'match lists are any-of');
  assert.equal(S.emit('enter', { settlement: 'eastwatch' }), 1);
  assert.equal(S.questStatus(c, 'tq'), 'done');
});

test('game actions emit story events: arriving, recruiting, trading, collecting a contract', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const seen = [];
  const emit = CL.story.emit;
  CL.story.emit = (name, payload, camp) => {
    seen.push([name, payload]);
    return emit(name, payload, camp);
  };
  c.gold = 1000;
  CL.party.recruit('levy');
  CL.trade.buy(c, 'stonebridge', 'grain');
  CL.trade.sell(c, 'stonebridge', 'grain');
  c.food = 99;
  CL.contracts.accept(c, 'stonebridge');
  const p = CL.parties.find(c, c.contract.partyId);
  CL.contracts.onTargetDefeated(c, p);
  CL.contracts.collect(c);
  const names = seen.map((s) => s[0]);
  for (const n of ['recruit', 'trade', 'contract']) assert.ok(names.includes(n), n);
  assert.deepEqual({ ...seen.find((s) => s[0] === 'trade')[1] }, { settlement: 'stonebridge', good: 'grain', side: 'buy', qty: 1 });
});

test('Elder Maren: background lines compose, choices set flags, the start node follows them', () => {
  const { CL } = loadGame();
  const S = CL.story;
  const c = CL.campaign;
  let v = S.talk('story_elder');
  assert.equal(v.node, 'first');
  assert.match(v.text, /Welcome to Stonebridge, .*farmer’s hands/);
  assert.doesNotMatch(v.text, /peddler/);
  assert.deepEqual(
    Array.from(v.options.map((o) => o.text)),
    ['What troubles Stonebridge?', 'Only passing through.'], // P13-04: work (the grain wagon) comes after the letter
  );
  v = S.choose(v, v.options[0].index);
  assert.equal(v.node, 'troubles');
  assert.equal(v.services, false, 'no shop menu during the story beat');
  assert.equal(S.state(c).flags.met_elder, true);
  v = S.choose(v, 0);
  assert.match(v.text, /Crown’s blue/);
  CL.realm.setOwner(c, 'greywall_fort', 'aurelian');
  v = S.view('story_elder', 'greywall');
  assert.match(v.text, /Aurelian red/);
  assert.equal(S.choose(v, 0), null, 'the talk ends');
  assert.equal(S.state(c).flags.heard_charter, true);
  v = S.talk('story_elder');
  assert.equal(v.node, 'again');
  assert.ok(v.options.some((o) => /Greywall/.test(o.text)), 'the follow-up question unlocks');
});

test('cycling nodes rotate through their matching lines', () => {
  const { CL } = loadGame();
  const a = CL.story.talk('crown_agent').text;
  const b = CL.story.talk('crown_agent').text;
  assert.notEqual(a, b);
});

test('an option whose condition fails cannot be chosen', () => {
  const { CL } = withFixture();
  const v = CL.story.talk('tq_giver');
  assert.deepEqual(
    Array.from(v.options.map((o) => o.text)),
    ['Yes', 'No'],
  );
  const pay = { ...v, options: v.options };
  assert.equal(CL.story.choose(pay, 1), pay, 'hidden option ignored');
  assert.equal(CL.story.questStatus(CL.campaign, 'tq'), 'unstarted');
});

test('people at menu-only settlements; the journal and HUD show the current quest', () => {
  const { CL } = withFixture();
  const S = CL.story;
  const c = CL.campaign;
  assert.ok(S.peopleAt('eastwatch').some((t) => t.id === 'tq_giver'));
  assert.deepEqual(Array.from(S.peopleAt('stonebridge').map((t) => t.id)), ['crown_agent'], 'P10-04: your realm’s envoy, cast to your start town');
  assert.deepEqual(Array.from(S.journal()), []);
  assert.equal(S.currentQuest(), null);
  const v = S.choose(S.talk('tq_giver'), 0);
  assert.equal(v.text, `Thank you, ${c.character.name}.`);
  assert.equal(S.talk('tq_giver').node, 'waiting');
  assert.deepEqual({ ...S.currentQuest() }, { id: 'tq', title: 'Test Quest', objective: 'Clear the looter camp.' });
  const [row] = S.journal();
  assert.equal(row.status, 'active');
  assert.equal(row.objective, 'Clear the looter camp.');
  S.finish(c, 'tq', 'done');
  assert.equal(
    S.peopleAt('eastwatch').some((t) => t.id === 'tq_giver'),
    false,
    'hidden once done',
  );
  assert.equal(S.journal()[0].status, 'done');
});

test('story state survives save and reload; junk is dropped', () => {
  const { CL } = withFixture();
  const c = CL.campaign;
  CL.story.start(c, 'tq');
  CL.story.setStage(c, 'tq', 'tq_return');
  CL.story.state(c).flags.picked = 'valedorn';
  CL.story.talk('story_elder');
  const s = CL.save.sanitize(JSON.parse(JSON.stringify(c)));
  assert.equal(s.story.quests.tq.stage, 'tq_return');
  assert.equal(s.story.flags.picked, 'valedorn');
  assert.equal(s.story.visits.story_elder, 1);

  const junk = CL.save.sanitize({
    version: 2,
    roster: [],
    story: {
      flags: { ok: 1, bad: { x: 1 }, worse: [1] },
      quests: { tq: { status: 'active', stage: 'gone' }, nope: { status: 'active' }, q2: { status: 'weird' } },
      visits: { nobody: 3, mara: -1 },
    },
  });
  assert.deepEqual({ ...junk.story.flags }, { ok: 1 });
  assert.deepEqual(Object.keys(junk.story.quests), ['tq']);
  assert.equal(junk.story.quests.tq.stage, 'tq_fight', 'an unknown stage falls back to the first');
  assert.deepEqual({ ...junk.story.visits }, {});
  assert.deepEqual({ ...CL.save.sanitize({ version: 2, roster: [] }).story.quests }, {}, 'older saves start blank');
});

test('content checks catch broken dialogue and quests', () => {
  const { CL } = loadGame();
  const C = loadContent();
  C.dialogue.broken = {
    id: 'broken',
    speaker: 'X',
    start: 'nowhere',
    nodes: { a: { text: 'hi', options: [{ text: 'go', next: 'missing', if: { dragons: 1 }, do: [{ give: 'unicorn' }, { explode: true }] }] } },
  };
  C.quests.bad = { id: 'bad', title: 'Bad', giver: 'nobody', stages: [{ id: 's', journal: 'x', on: [{ event: 'sneeze', do: [{ stage: 'zzz' }] }] }] };
  const errors = [];
  CL.story.validate(C, (e) => errors.push(e));
  for (const want of [/start goes to unknown node/, /unknown node missing/, /unknown condition/, /unknown item unicorn/, /unknown effect/, /no dialogue for giver/, /unknown event sneeze/, /unknown stage zzz/]) {
    assert.ok(
      errors.some((e) => want.test(e)),
      `${want} in ${errors.join(' | ')}`,
    );
  }
  assert.deepEqual(Array.from(CL.content.validate()), [], 'the shipped content is clean');
});

test('P13-00: every start realm casts the opening: a village that hires, a hideout an hour away, its people', () => {
  const { CL } = loadGame();
  const S = CL.content.table('settlements');
  const m = CL.world.map();
  const k = m.aspect ?? CL.world.MAP_ASPECT_DEFAULT;
  const realms = CL.story.startRealms();
  assert.deepEqual([...realms].sort(), ['aurelian', 'hrothmark', 'ostrand', 'saltreach', 'valedorn', 'vessaro']);
  for (const realm of realms) {
    const cast = CL.story.castFor(realm);
    const c = { story: { cast } };
    assert.equal(cast.start, cast.village, `${realm}: the opening starts at the village (D-P13a)`);
    assert.ok(S[cast.start].services.includes('recruit'), `${realm}: the start offers hiring`);
    // The hideout: off the road, clear of every place, a ride of 0.5–1.5 hours over open ground.
    const h = cast.hideout;
    assert.ok(h, `${realm}: a hideout`);
    const st = S[cast.start];
    let hours = 0;
    for (let i = 0; i < 200; i++) {
      const [ax, ay] = [st.mapX + ((h.x - st.mapX) * i) / 200, st.mapY + ((h.y - st.mapY) * i) / 200];
      const [bx, by] = [st.mapX + ((h.x - st.mapX) * (i + 1)) / 200, st.mapY + ((h.y - st.mapY) * (i + 1)) / 200];
      const t = CL.world.terrainOn(m, S, (ax + bx) / 2, (ay + by) / 2);
      assert.ok(['road', 'grass', 'forest', 'hills', 'ford', 'bridge'].includes(t), `${realm}: open ground on the way (${t})`);
      hours += Math.hypot(bx - ax, (by - ay) * k) / (m.baseSpeed * m.terrain[t]);
    }
    assert.ok(hours >= 0.5 && hours <= 1.5, `${realm}: the ride is ${hours.toFixed(2)} hours`);
    assert.notEqual(CL.world.terrainOn(m, S, h.x, h.y), 'road', `${realm}: the hideout is off the road`);
    for (const s of [...Object.values(S), ...Object.values(m.sites)]) assert.ok(Math.hypot(s.mapX - h.x, (s.mapY - h.y) * k) >= 2.5, `${realm}: the hideout is clear of ${s.id}`);
    // The people: the realm's giver, witness and driver; the recipient is home's elder or official.
    for (const role of ['giver', 'witness', 'driver']) {
      const p = CL.story.person(role, c);
      assert.ok(p?.name && p.short && ['he', 'she', 'they'].includes(p.he), `${realm}: ${role}`);
    }
    assert.equal(CL.story.person('recipient', c)?.npc, CL.town.cast(cast.home, 'elder').id, `${realm}: the recipient is met in ${cast.home}`);
    assert.equal(CL.story.format('{cast:hideout}', c), CL.realm.faction(realm).story.opening.hideout);
  }
  // Valedorn's, as the plan names them: Oakford, the old mill, Elder Maren in Stonebridge.
  const v = { story: { cast: CL.story.castFor('valedorn') } };
  assert.equal(CL.story.format('{cast:start} · {Cast:hideout} · {cast:recipient}', v), 'Oakford · The old mill · Elder Maren');
  assert.equal(JSON.stringify(CL.story.castFor('valedorn')), JSON.stringify(CL.story.castFor('valedorn')), 'the same cast every time');
});

test('P13-00: content checks catch a broken opening', () => {
  const { CL } = loadGame();
  const C = loadContent();
  const errorsOf = (C2) => {
    const errors = [];
    CL.story.validate(C2, (e) => errors.push(e));
    return errors;
  };
  assert.deepEqual(errorsOf(C), [], 'the shipped opening is clean');
  const broken = loadContent();
  delete broken.factions.valedorn.story.opening.witness;
  broken.factions.aurelian.story.opening.hideout = '';
  broken.settlements.oakford.services = ['trade', 'rest'];
  broken.town_hubs.stonebridge.npcs = broken.town_hubs.stonebridge.npcs.filter((n) => !['elder', 'official'].includes(n.role));
  // Hrothmark's village walled in by mountains: no hideout within a ride.
  const eld = broken.settlements.eldmoor;
  const map = Object.values(broken.world_map)[0];
  map.areas = [...(map.areas || []), { kind: 'mountain', poly: [[eld.mapX - 8, eld.mapY - 14], [eld.mapX + 8, eld.mapY - 14], [eld.mapX + 8, eld.mapY + 14], [eld.mapX - 8, eld.mapY + 14]] }];
  const errors = errorsOf(broken);
  for (const want of [/valedorn: story opening witness needs a name/, /aurelian: story opening needs a hideout name/, /opening of valedorn: the start oakford offers no hiring/, /opening of valedorn: no recipient/, /opening of hrothmark: no hideout/]) {
    assert.ok(
      errors.some((e) => want.test(e)),
      `${want} in ${errors.join(' | ')}`,
    );
  }
});

/** P13-01: a quest that uses the four guidance fields, in Valedorn's opening (Oakford, the old mill). */
function withGuidance() {
  const env = loadGame();
  const { CL } = env;
  CL.content.table('quests').gq = {
    id: 'gq',
    title: 'Guided',
    giver: 'story_elder',
    stages: [
      { id: 'speak', journal: 'Speak to {cast:giver}.', guide: { text: 'Talk to {cast:giver.short}.', point: '@giver' }, hold: { place: '@start', text: 'Not yet: {cast:giver.short} is waiting.' } },
      { id: 'gather', journal: 'Gather three.', guide: { text: 'Enlist two more.', point: '#volunteersBtn' }, hold: { place: '@start', until: { soldiers: 3 }, text: 'Gather three first.' }, volunteers: { troop: '@crown', n: 3, fee: 'giver' } },
      { id: 'ride', journal: 'Ride to {cast:hideout}.', mark: '@hideout', guide: { text: 'Ride to the mill.', point: '@hideout' } },
    ],
  };
  const c = CL.campaign;
  c.roster = [];
  c.world.location = CL.story.castOf(c).start;
  CL.game.mode = 'settlement';
  return env;
}

test('P13-01: a guide card shows when its stage begins and after a refused Leave, never more often; it ends with its stage', () => {
  const { CL, uiCalls } = withGuidance();
  const c = CL.campaign;
  const S = CL.story;
  assert.equal(S.guide(c), null, 'no quest, no guide');
  S.start(c, 'gq');
  const g = S.guide(c);
  assert.deepEqual({ ...g }, { quest: 'gq', title: 'Guided', text: 'Talk to Edda.', point: '@giver', due: true });
  assert.notEqual(CL.tips.check('map')?.story, true, 'a person is pointed at in the place, not on the map');
  CL.tips.dismiss();
  assert.equal(S.guide(c).due, true, 'still due');
  const card = CL.tips.check('settlement');
  assert.equal(card?.story, true, 'the card is the guide');
  assert.equal(card.text, 'Talk to Edda.');
  CL.tips.dismiss();
  assert.equal(S.guide(c).due, false, 'shown once');
  assert.notEqual(CL.tips.check('settlement')?.story, true, 'not again by itself');
  CL.tips.dismiss();
  // Leave is refused at the start, with the hold's words and the card again (once).
  assert.equal(CL.world.leaveSettlement(), false);
  assert.equal(c.world.location, 'oakford', 'still in the village');
  assert.ok(uiCalls.some(([k, t]) => k === 'message' && t === 'Not yet: Edda is waiting.'));
  assert.equal(CL.tips.showing()?.story, true, 'the refusal brings the card back at once');
  // P17-02: it waits: a change of screen puts it away, not past; only Not now (or the stage's end) does.
  CL.tips.putAway();
  assert.equal(CL.tips.check('settlement')?.story, true, 'back on the screen, it is back');
  CL.tips.dismiss();
  assert.equal(S.guide(c).due, false);
  // Elsewhere the hold does not apply; the next stage's guide is due again.
  assert.equal(S.holdAt(c, 'stonebridge'), null);
  S.setStage(c, 'gq', 'gather');
  assert.equal(S.guide(c).due, true, 'a new stage, a new card');
  assert.equal(S.guide(c).point, '#volunteersBtn');
  S.setStage(c, 'gq', 'ride');
  assert.notEqual(CL.tips.check('settlement')?.story, true, 'a map place is pointed at on the map');
  CL.tips.dismiss();
  assert.equal(CL.tips.check('map')?.text, 'Ride to the mill.');
  CL.tips.dismiss();
  S.finish(c, 'gq', 'done');
  assert.equal(S.guide(c), null, 'the guide ends with the quest');
  assert.equal(S.holdAt(c, 'oakford'), null, 'and so does the hold');
  assert.equal(CL.world.leaveSettlement(), undefined, 'Leave works again');
  assert.equal(c.world.location, null);
});

test('P13-01: volunteers fill the company free, outside the place\'s own men; followers count; the hold lifts at three', () => {
  const { CL } = withGuidance();
  const c = CL.campaign;
  const S = CL.story;
  S.start(c, 'gq');
  assert.equal(S.volunteers(c, 'oakford'), null, 'not before their stage');
  S.setStage(c, 'gq', 'gather');
  S.apply([{ recruit: 'levy' }], c); // a follower the origin brought
  const v = S.volunteers(c, 'oakford');
  assert.equal(v.troop, CL.realm.faction('valedorn').recruits[0]);
  assert.equal(v.left, 2, 'the follower counts toward three');
  assert.equal(v.fee, 0, 'the giver pays');
  assert.equal(S.volunteers(c, 'stonebridge'), null, 'only at the start');
  const gold = c.gold;
  const men = CL.party.menHere ? CL.party.menHere(c, 'oakford') : null;
  assert.ok(S.holdAt(c, 'oakford'));
  assert.equal(S.enlist(c), true);
  assert.equal(S.enlist(c), true);
  assert.equal(S.enlist(c), false, 'no more than three');
  assert.equal(c.roster.length, 3);
  assert.equal(c.gold, gold, 'they cost nothing');
  if (men != null) assert.equal(CL.party.menHere(c, 'oakford'), men, 'the village\'s own men are untouched');
  assert.equal(S.holdAt(c, 'oakford'), null, 'three in the company: the hold lifts');
  // A fixed fee is paid, and refused without the money.
  CL.content.table('quests').gq.stages[1].volunteers = { troop: 'levy', n: 4, fee: 7 };
  c.gold = 5;
  assert.equal(S.enlist(c), false, 'not without the fee');
  c.gold = 10;
  assert.equal(S.enlist(c), true);
  assert.equal(c.gold, 3);
});

test('P13-01: a mark shows on the map, in the Journal and in Where you stand; a reload keeps the stage, the mark and the shown card', () => {
  const { CL } = withGuidance();
  const c = CL.campaign;
  const S = CL.story;
  S.start(c, 'gq');
  S.setStage(c, 'gq', 'ride');
  const h = S.castOf(c).hideout;
  assert.deepEqual([...S.marks(c).map((m) => ({ ...m }))], [{ quest: 'gq', id: 'hideout', x: h.x, y: h.y, name: 'The old mill' }]);
  const row = S.journal(c).find((r) => r.id === 'gq');
  assert.equal(row.mark, 'Marked on the map: The old mill.');
  assert.ok(CL.journal.glance(c).some((l) => l.key === 'story' && l.text.endsWith('Marked on the map: The old mill.')), 'Where you stand, in the same words');
  S.cueShown(c);
  const back = CL.save.sanitize(JSON.parse(JSON.stringify(c)));
  assert.equal(back.story.quests.gq.stage, 'ride');
  assert.equal(back.story.quests.gq.cue, 'ride', 'the card is not shown again after a reload');
  assert.deepEqual([...S.marks(back).map((m) => m.name)], ['The old mill']);
  S.setStage(c, 'gq', 'speak');
  assert.deepEqual([...S.marks(c)], [], 'the mark ends with its stage');
  // A settlement can be marked too.
  CL.content.table('quests').gq.stages[0].mark = '@home';
  assert.deepEqual([...S.marks(c).map((m) => m.id)], ['stonebridge']);
});

test('P13-01: content checks name a bad guide point, hold, mark or volunteers', () => {
  const { CL } = loadGame();
  const C = loadContent();
  C.quests.bad = {
    id: 'bad',
    title: 'Bad',
    giver: 'story_elder',
    stages: [
      { id: 'a', journal: 'x', guide: { text: 'Tap it.', point: '#nowhere' }, hold: { place: '@moon', text: '' }, mark: 'atlantis', volunteers: { troop: 'dragon', n: 0, fee: 'free' } },
      { id: 'b', journal: 'x', guide: { text: 'Talk.', point: '@dragon' }, mark: '@giver' },
      { id: 'c', journal: 'x', guide: { text: 'Fine.', point: '@hideout' }, mark: '@hideout', hold: { place: '@start', text: 'Stay.', until: { soldiers: 3 } }, volunteers: { troop: '@crown', n: 3, fee: 'giver' } },
    ],
  };
  const errors = [];
  CL.story.validate(C, (e) => errors.push(e));
  for (const want of [/bad\.a: guide points at unknown #nowhere/, /bad\.a: hold needs a known place, not @moon/, /bad\.a: hold needs text/, /bad\.a: mark needs a known place, not atlantis/, /bad\.a: volunteers need a troop/, /bad\.a: volunteers need a number/, /bad\.a: volunteers' fee/, /bad\.b: guide points at unknown @dragon/, /bad\.b: mark needs a known place, not @giver/]) {
    assert.ok(
      errors.some((e) => want.test(e)),
      `${want} in ${errors.join(' | ')}`,
    );
  }
  assert.ok(!errors.some((e) => /bad\.c/.test(e)), `a good stage passes: ${errors.filter((e) => /bad\.c/.test(e)).join(' | ')}`);
});

test('P13-01: in the streets, the gate is refused while a stage holds the player there; the hero is turned back', () => {
  const { CL, uiCalls } = withGuidance();
  const c = CL.campaign;
  CL.content.table('quests').gq.stages[0].hold.place = '@home';
  c.world.location = 'stonebridge';
  CL.story.start(c, 'gq');
  assert.equal(CL.town.enter('stonebridge'), true);
  const t = CL.game.town;
  const z = t.hub.exitZone;
  [t.hero.x, t.hero.y] = [z.x + z.w / 2, z.y + z.h / 2];
  CL.town.update(0.016); // standing in the gate
  assert.equal(CL.game.town, t, 'still in the streets');
  assert.deepEqual([t.hero.x, t.hero.y], [t.hub.spawn.x, t.hub.spawn.y], 'turned back from the gate');
  assert.equal(c.world.location, 'stonebridge');
  assert.ok(uiCalls.some(([k, m]) => k === 'message' && m === 'Not yet: Edda is waiting.'));
  CL.story.finish(c, 'gq', 'done');
  CL.town.leave();
  assert.equal(c.world.location, null, 'the gate opens with the quest done');
});

/** P13-02: ride with the map's own travel until it stops (arrived, or halted). Returns the hours ridden. */
function ride(CL, x, y) {
  CL.game.mode = 'map';
  CL.world.travelTo({ type: 'point', id: null, x, y });
  let hours = 0;
  for (let i = 0; i < 5000 && CL.game.travel; i++) hours += CL.world.update(0.1);
  return hours;
}

/** The guidance fixture with a route stage, the company at Oakford on the map. */
function withRoute() {
  const env = withGuidance();
  const { CL } = env;
  CL.content.table('quests').gq.stages[2].route = { to: '@hideout' };
  const c = CL.campaign;
  const s = CL.content.table('settlements').oakford;
  Object.assign(c.world, { location: null, x: s.mapX, y: s.mapY });
  CL.story.start(c, 'gq');
  CL.story.setStage(c, 'gq', 'ride');
  return env;
}

test('P13-02: a straight ride and a small detour reach the hideout; a stray is stopped once, and the next tap rides on', () => {
  const { CL, uiCalls } = withRoute();
  const c = CL.campaign;
  const S = CL.story;
  const h = S.castOf(c).hideout;
  const o = CL.content.table('settlements').oakford;
  // Straight there.
  ride(CL, h.x, h.y);
  assert.deepEqual([c.world.x, c.world.y], [h.x, h.y], 'arrived');
  assert.ok(!uiCalls.some(([k, m]) => k === 'message' && /Wrong road/.test(m)), 'never stopped');
  // A small detour: a little to the side of the line, then on.
  Object.assign(c.world, { x: o.mapX, y: o.mapY });
  const [mx, my] = [(o.mapX + h.x) / 2, (o.mapY + h.y) / 2];
  const [dx, dy] = [h.x - o.mapX, h.y - o.mapY];
  ride(CL, mx - dy * 0.2, my + dx * 0.2);
  ride(CL, h.x, h.y);
  assert.deepEqual([c.world.x, c.world.y], [h.x, h.y], 'the detour arrives too');
  assert.ok(!uiCalls.some(([k, m]) => k === 'message' && /Wrong road/.test(m)));
  // A stray: away from the hideout. Stopped once, near the start, with the words and the card.
  Object.assign(c.world, { x: o.mapX, y: o.mapY });
  const away = [o.mapX - dx * 3, o.mapY - dy * 3];
  S.cueShown(c);
  ride(CL, ...away);
  assert.equal(CL.game.travel, null, 'stopped');
  const direct = CL.world.mapDist(o.mapX, o.mapY, h.x, h.y);
  assert.ok(CL.world.mapDist(c.world.x, c.world.y, o.mapX, o.mapY) < direct * 0.25, `soon after setting off the wrong way (${CL.world.mapDist(c.world.x, c.world.y, o.mapX, o.mapY).toFixed(2)} of ${direct.toFixed(2)})`);
  const told = uiCalls.filter(([k, m]) => k === 'message' && /^Wrong road\. The old mill lies \w/.test(m));
  assert.equal(told.length, 1, 'the guide\'s line');
  assert.equal(CL.tips.showing()?.text, 'Ride to the mill.', 'the card again, at once on the map');
  CL.tips.dismiss();
  assert.ok(S.route(c).r.strayed);
  // The next tap rides on, wherever the player chooses, and is not stopped again on this stray.
  ride(CL, ...away);
  assert.deepEqual([c.world.x, c.world.y], away, 'rode on');
  assert.equal(uiCalls.filter(([k, m]) => k === 'message' && /^Wrong road/.test(m)).length, 1, 'once for the stray');
  // Back on the way, a new stray is told again.
  Object.assign(c.world, { x: o.mapX, y: o.mapY });
  ride(CL, h.x, h.y);
  assert.equal(S.route(c).r.strayed, undefined, 'back on the way');
  Object.assign(c.world, { x: o.mapX, y: o.mapY });
  ride(CL, ...away);
  assert.equal(uiCalls.filter(([k, m]) => k === 'message' && /^Wrong road/.test(m)).length, 2, 'a new stray, a new reminder');
  // The leash ends with its stage.
  S.finish(c, 'gq', 'done');
  Object.assign(c.world, { x: o.mapX, y: o.mapY });
  ride(CL, ...away);
  assert.deepEqual([c.world.x, c.world.y], away, 'no leash after the stage');
});

test('P13-02: the way is 1.5 times the direct ride, never further from the goal than the start; a reload keeps a told stray', () => {
  const { CL } = withRoute();
  const c = CL.campaign;
  const S = CL.story;
  const rt = S.route(c);
  const [fx, fy, tx, ty] = [rt.from.x, rt.from.y, rt.to.x, rt.to.y];
  assert.equal(rt.slack, 1.5);
  assert.ok(S.onTheWay(rt, (fx + tx) / 2, (fy + ty) / 2), 'halfway');
  assert.ok(S.onTheWay(rt, tx, ty), 'the goal');
  assert.ok(!S.onTheWay(rt, fx - (tx - fx) * 0.3, fy - (ty - fy) * 0.3), 'behind the start');
  // Far to the side of halfway: the way there and on is more than 1.5 times the ride.
  const [dx, dy] = [tx - fx, ty - fy];
  assert.ok(!S.onTheWay(rt, (fx + tx) / 2 - dy * 0.8, (fy + ty) / 2 + dx * 0.8), 'too far aside');
  rt.r.strayed = true;
  const back = CL.save.sanitize(JSON.parse(JSON.stringify(c)));
  assert.equal(back.story.quests.gq.strayed, true);
  // Content checks.
  const C = loadContent();
  C.quests.bad = { id: 'bad', title: 'Bad', giver: 'story_elder', stages: [{ id: 'a', journal: 'x', route: { to: 'oakford', from: '@giver', slack: 0.5, text: '' } }, { id: 'b', journal: 'x', route: { to: '@hideout', slack: 2, text: 'East.' } }] };
  const errors = [];
  CL.story.validate(C, (e) => errors.push(e));
  for (const want of [/bad\.a: route needs a place role to ride to, not oakford/, /bad\.a: route from needs a place role/, /bad\.a: route slack/, /bad\.a: route text/]) assert.ok(errors.some((e) => want.test(e)), `${want} in ${errors.join(' | ')}`);
  assert.ok(!errors.some((e) => /bad\.b/.test(e)));
});

// ---- P13-04: the rescue (q0, "The Missing Driver") and the handoff to Q1 ----

/** A new game from `realm` standing in its start village, the rescue just begun (as an origin hands into it). */
function rescueFrom(realm, seed = 1) {
  const { newCampaign } = require('../scripts/simulate-campaign');
  const env = newCampaign(seed, 'farmhand', { realm });
  const { CL } = env;
  const c = CL.campaign;
  c.story.quests = {}; // the plain start skipped the rescue: play it instead
  delete c.inventory.sealed_letter;
  c.roster = [];
  const k = c.story.cast;
  const s = CL.content.get('settlements', k.start);
  Object.assign(c.world, { location: k.start, x: s.mapX, y: s.mapY });
  CL.story.start(c, 'q0');
  return { ...env, c, k };
}

const opt = (_CL, conv, re) => {
  const o = conv.options.find((x) => re.test(x.text));
  assert.ok(o, `no option ${re} in ${conv.options.map((x) => x.text).join(' | ')}`);
  return o;
};

const { takeTask, meetWitness, hearDriver } = require('../scripts/play-opening');

test('P13-04: the rescue walks through every realm’s cast: the giver, three gathered, the hideout, the driver, the letter to the recipient', () => {
  const realms = Array.from(loadGame().CL.story.startRealms());
  assert.equal(realms.length, 6);
  realms.forEach((realm, i) => {
    const { CL, c, k, messages } = rescueFrom(realm, i + 1);
    const S = CL.story;
    const at = `${realm}`;
    const op = CL.content.get('factions', realm).story.opening;
    const stage = () => S.state(c).quests.q0?.stage;
    const words = [];
    // 1. Speak to the giver, held in the village, the card pointing at them.
    assert.equal(stage(), 'q0_ask', at);
    assert.equal(S.guide(c).point, '@giver');
    assert.ok(S.holdAt(c, k.start), `${at}: held in ${k.start}`);
    assert.equal(S.refuseLeave(c), true);
    assert.ok(S.peopleAt(k.start, c).some((t) => t.id === 'opening_giver'), `${at}: on the village's Talk to list`);
    let v = S.talk('opening_giver', c);
    assert.equal(v.node, 'ask');
    assert.equal(v.speaker, op.giver.name);
    const told = takeTask(CL, c);
    for (const who of [op.driver.short, op.witness.short, op.hideout]) assert.ok(told.join(' ').includes(who), `${at}: the giver names ${who}`);
    words.push(...told);
    // 2. The witness, met by the cart, joins, named; the purse pays two more; the hold lifts at three.
    assert.equal(stage(), 'q0_witness');
    assert.equal(c.roster.length, 0);
    assert.ok(S.holdAt(c, k.start), `${at}: held until the witness is met`);
    v = S.talk('opening_witness', c);
    assert.equal(v.speaker, op.witness.name);
    const go = opt(CL, v, /Show me the way/);
    words.push(...meetWitness(CL, c));
    assert.equal(c.roster.length, 1);
    assert.equal(c.roster[0].name, op.witness.name, `${at}: the witness rides with you`);
    assert.equal(stage(), 'q0_gather');
    S.apply(go.do, c, { quest: 'q0' }); // the same answer again (a reload, say): the witness joins once
    assert.equal(c.roster.length, 1, `${at}: the witness joins once`);
    assert.equal(S.talk('opening_giver', c).node, 'gather');
    const gold = c.gold;
    assert.deepEqual({ ...S.volunteers(c, k.start), quest: 'q0' }, { quest: 'q0', troop: CL.content.get('factions', realm).recruits[0], left: 2, fee: 0 });
    assert.equal(S.enlist(c), true);
    assert.equal(stage(), 'q0_gather');
    assert.ok(S.holdAt(c, k.start), 'still held at two');
    assert.equal(S.enlist(c), true);
    assert.equal(c.gold, gold, `${at}: the giver's purse paid`);
    assert.equal(stage(), 'q0_mill');
    assert.equal(S.enlist(c), false, 'no more volunteers');
    assert.equal(S.holdAt(c, k.start), null, 'free to go');
    // 3. The hideout: marked, the ride leashed, the robbers on the hideout itself, the first fight.
    assert.equal(S.guide(c).point, '@hideout');
    assert.deepEqual([...S.marks(c).map((m) => m.id)], ['hideout']);
    const rt = S.route(c);
    assert.deepEqual([rt.to.x, rt.to.y, rt.from.x, rt.from.y], [k.hideout.x, k.hideout.y, CL.content.get('settlements', k.start).mapX, CL.content.get('settlements', k.start).mapY]);
    assert.match(rt.text, new RegExp(`^“Not this way,” says ${op.witness.short}\\. “${op.hideout.replace(/^t/, 'T')} lies (north|south|east|west)`));
    const band = c.parties.find((p) => p.questTag === 'q0_robbers');
    assert.ok(band, `${at}: the robbers wait`);
    assert.deepEqual([band.x, band.y], [k.hideout.x, k.hideout.y], `${at}: at the hideout`);
    assert.ok(band.camp, 'they hold their ground');
    for (let t = 0; t < 20; t++) CL.parties.tick(c, 0.05);
    assert.deepEqual([band.x, band.y], [k.hideout.x, k.hideout.y], `${at}: and stay on the hideout`);
    CL.game.partyId = band.id;
    const e = CL.parties.current();
    assert.deepEqual([...CL.parties.choices(c, e)], ['attack'], 'the first fight: Attack alone');
    assert.equal(e.def.map, `yard_${realm}`, 'its own yard (P17-08)');
    assert.ok(e.text.includes(op.driver.name));
    CL.game.partyId = null;
    S.emit('battle', { win: true, tag: 'q0_robbers' }, c);
    // 4. The driver, freed, speaks on the map (again after a reload) and hands over the letter.
    assert.equal(stage(), 'q0_free');
    assert.equal(S.scene(c), 'opening_driver');
    assert.equal(c.parties.some((p) => p.questTag === 'q0_robbers'), false, 'the robbers are gone');
    CL.save.write();
    CL.campaign = CL.save.load();
    const c2 = CL.campaign;
    assert.equal(S.scene(c2), 'opening_driver', `${at}: the scene survives a reload`);
    assert.equal(S.view('opening_driver', 'letter', c2).speaker, op.driver.name);
    const recipient = S.person('recipient', c2).name;
    const home = CL.content.get('settlements', k.home).name;
    const heard = hearDriver(CL, c2);
    assert.ok(heard.at(-1).includes(`${recipient} in ${home}`), `${at}: the letter is for ${recipient} in ${home}`);
    words.push(...heard);
    // The rescue ends, every restriction lifts, the delivery begins: one letter, marked home, no deadline.
    assert.equal(S.questStatus(c2, 'q0'), 'done');
    assert.equal(S.questStatus(c2, 'q1'), 'active');
    assert.equal(c2.inventory.sealed_letter, 1, `${at}: one letter`);
    assert.equal(S.scene(c2), null);
    assert.equal(S.route(c2), null);
    assert.equal(S.holdAt(c2, k.start), null);
    assert.equal(S.currentQuest(c2).objective, `Take the sealed letter to ${recipient} in ${home}.`);
    assert.deepEqual([...S.marks(c2).map((m) => m.id)], [k.home]);
    assert.equal(S.talk('opening_giver', c2).node, 'after');
    // The recipient knows the seal, pays and sends you on.
    v = S.talk('story_elder', c2);
    assert.equal(v.node, 'q1_deliver');
    assert.equal(v.speaker, recipient);
    words.push(v.text);
    v = S.choose(v, opt(CL, v, /What does it mean/).index);
    words.push(v.text);
    words.push(S.choose(v, opt(CL, v, /Where is it now/).index).text); // P17-09: the goodbye
    assert.equal(S.questStatus(c2, 'q1'), 'done');
    assert.equal(c2.inventory.sealed_letter, 1, 'kept for the caravan master');
    for (const w of [...words, ...messages]) assert.doesNotMatch(w, /\{|\}|undefined/, `${at}: every word cast: ${w}`);
  });
});

test('P13-04: the plain start skips the rescue (bots, scripts); a lost first fight leaves the rescue whole', () => {
  const { newCampaign } = require('../scripts/simulate-campaign');
  const { CL } = newCampaign(2, 'farmhand');
  const c = CL.campaign;
  assert.equal(CL.story.questStatus(c, 'q0'), 'done');
  assert.equal(CL.story.questStatus(c, 'q1'), 'active');
  assert.equal(c.inventory.sealed_letter, 1);
  assert.equal(c.roster.length, 0, 'the bare start keeps its company');
  assert.equal(CL.story.skipQuest(c, 'q0'), false, 'once');
  assert.equal(c.inventory.sealed_letter, 1);
  // The content checks name a bad scene, skip and recruit name.
  const C = loadContent();
  C.quests.q0.stages.at(-1).scene = 'nobody';
  C.quests.q0.skip = [{ give: 'nothing' }];
  C.dialogue.opening_giver.nodes.task.options[0].do = [{ recruit: '@crown', name: 'witness' }];
  const errors = [];
  CL.story.validate(C, (e) => errors.push(e));
  const errs = errors.join('\n');
  assert.match(errs, /q0\.q0_free: scene needs a dialogue, not nobody/);
  assert.match(errs, /quest q0 skip: unknown item nothing/);
  assert.match(errs, /recruit name needs a person role, not witness/);
});

// ---- P13-07: the narrative's small words and the remarks table ----

const { newCampaign: newGame } = require('../scripts/simulate-campaign');

/** A campaign past the opening, in Stonebridge, with three soldiers and Sigrun; remarks reset. */
function wordsGame(seed = 71) {
  const { CL } = newGame(seed, 'farmhand', { realm: 'valedorn', plain: true });
  const c = CL.campaign;
  c.roster.length = 0;
  for (const t of ['levy', 'levy', 'hunter']) CL.save.addSoldier(c, t);
  c.roster[0].joined = 5;
  c.roster[1].joined = 1; // the longest in the company
  c.roster[2].joined = 3;
  c.day = 10;
  Object.assign(c.world, { location: 'stonebridge' });
  const said = [];
  CL.ui.message = (m) => said.push(m);
  return { CL, c, said };
}

test('P13-07: the condition words: companion, lastBattle, visited, loyalty, motive, region', () => {
  const { CL, c } = wordsGame();
  const S = CL.story;
  // companion: one of the retinue too; fit means with you and unhurt.
  assert.equal(S.test({ companion: 'sigrun' }, c), false);
  assert.equal(CL.retinue.join(c, 'sigrun'), true);
  assert.equal(S.test({ companion: 'sigrun' }, c), true);
  assert.equal(S.test({ companion: 'sigrun', is: 'fit' }, c), true);
  CL.retinue.find(c, 'sigrun').woundedUntil = c.day + 2;
  assert.equal(S.test({ companion: 'sigrun', is: 'fit' }, c), false);
  assert.equal(S.test({ companion: 'sigrun' }, c), true);
  CL.retinue.find(c, 'sigrun').woundedUntil = null;
  // lastBattle: what the last battle was.
  assert.equal(S.test({ lastBattle: 'won' }, c), false);
  S.emit('battle', { win: true }, c);
  assert.equal(S.test({ lastBattle: 'won' }, c), true);
  S.emit('battle', { win: false }, c);
  assert.equal(S.test({ lastBattle: 'lost' }, c), true);
  // visited: a place reached, by id or role; where you stand counts.
  assert.equal(S.test({ visited: 'eastwatch' }, c), false);
  S.emit('enter', { settlement: 'eastwatch' }, c);
  assert.equal(S.test({ visited: 'eastwatch' }, c), true);
  c.world.location = 'stonebridge';
  assert.equal(S.test({ visited: '@home' }, c), c.story.cast.home === 'stonebridge' || S.state(c).words.visited.includes(c.story.cast.home));
  // loyalty: a retinue companion's, at least min.
  const m = CL.retinue.find(c, 'sigrun');
  m.loyalty = 70;
  assert.equal(S.test({ loyalty: { id: 'sigrun', min: 60 } }, c), true);
  assert.equal(S.test({ loyalty: { id: 'sigrun', min: 80 } }, c), false);
  assert.equal(S.test({ loyalty: { id: 'livia', min: 0 } }, c), false, 'not with you');
  // motive: the lord spoken of (a scene's lord, else whoever holds the place you stand in).
  const pid = Object.keys(c.people).find((p) => CL.nobles.motives(c, p).length);
  const mv = CL.nobles.motives(c, pid)[0];
  const other = ['guard', 'glory', 'loyal', 'restless', 'coin', 'land'].find((x) => !CL.nobles.motives(c, pid).includes(x));
  assert.equal(S.withScope({ lord: pid }, () => S.test({ motive: mv }, c)), true);
  assert.equal(S.withScope({ lord: pid }, () => S.test({ motive: other }, c)), false);
  // region: where the company is.
  const r = CL.world.regionAt(c.world.x, c.world.y, c);
  assert.ok(r, 'the company stands in a region');
  assert.equal(S.test({ region: r.id }, c), true);
  assert.equal(S.test({ region: 'nowhere' }, c), false);
});

test('P13-07: the placeholder words: veteran, fallen, lastPlace, companion, lord, region', () => {
  const { CL, c } = wordsGame();
  const S = CL.story;
  // {veteran}: one born here with the most battles, else the longest in the company.
  for (const s of c.roster) s.origin = 'oakford';
  assert.equal(S.format('{veteran}', c), c.roster[1].name);
  c.roster[2].origin = 'stonebridge';
  c.roster[2].record.battles = 4;
  assert.equal(S.format('{veteran}', c), c.roster[2].name, 'born here comes first (the homecoming)');
  // {fallen}: the last soldier lost, by name.
  assert.equal(S.format('{fallen}', c), 'a fallen comrade');
  const lost = c.roster[0];
  CL.events.emit(c, 'SoldierKilled', { soldier: lost, encounterName: 'Looters', kills: 0, win: true });
  assert.equal(S.format('{fallen}', c), lost.name);
  // {lastPlace}: the last place reached.
  S.emit('enter', { settlement: 'eastwatch' }, c);
  assert.equal(S.format('{lastPlace}', c), 'Eastwatch');
  // {companion}: a companion with you, never the one speaking.
  assert.equal(S.format('{companion}', c), 'your companion');
  CL.retinue.join(c, 'sigrun');
  CL.retinue.join(c, 'livia');
  assert.equal(S.format('{companion}', c), 'Sigrun Ashfoot');
  assert.equal(S.withScope({ speaker: 'sigrun' }, () => S.format('{companion}', c)), 'Livia Corvo');
  // {lord}: a scene's lord, else the holder of the place you stand in.
  const pid = Object.keys(c.people)[0];
  assert.equal(S.withScope({ lord: pid }, () => S.format('{lord}', c)), CL.realm.titled(pid, c));
  c.world.location = 'eastwatch';
  const holder = CL.realm.holderOf('eastwatch', c);
  assert.equal(S.format('{lord}', c), holder && holder !== CL.realm.PLAYER ? CL.realm.titled(holder, c) : 'the lord');
  // {region}: the region the company is in.
  assert.equal(S.format('{region}', c), CL.world.regionAt(c.world.x, c.world.y, c).name);
});

test('P13-07: a remark: one said, in the message line and the chronicle; cooldown, a day each, saved', () => {
  const { CL, c, said } = wordsGame();
  const S = CL.story;
  const R = CL.content.table('remarks');
  for (const k of Object.keys(R)) delete R[k]; // P13-08: the fixture's lines alone
  R.t_soldier = { id: 't_soldier', who: 'soldier', on: 'battle_won', text: 'We held, captain.' };
  R.t_a = { id: 't_a', who: 'sigrun', on: 'battle_won', text: 'For the steadings, {name}.' };
  R.t_b = { id: 't_b', who: 'sigrun', on: 'battle_won', when: { lastBattle: 'won' }, text: 'Again!' };
  R.t_home = { id: 't_home', who: 'soldier', on: 'place_reached', match: { place: 'eastwatch' }, text: 'Eastwatch at last.' };
  // Nobody to say Sigrun's lines yet: the soldier's line for a win is said.
  const first = S.remark(c, 'battle_won');
  assert.equal(first.who, 'soldier');
  assert.equal(first.name, c.roster[1].name, 'the longest-serving fit soldier speaks');
  assert.equal(S.remark(c, 'battle_won'), null, 'one line a day for a speaker, and none of the others can say it');
  // Sigrun joins: of her two lines the first (never said, table order); her second the next day; then both rest.
  CL.retinue.join(c, 'sigrun');
  said.length = 0;
  S.state(c).words.lastBattle = 'won';
  assert.equal(S.remark(c, 'battle_won'), null, 'P13-08: one remark a moment');
  c.day += 0.05; // a little over an hour later
  const a = S.remark(c, 'battle_won');
  assert.equal(a.id, 't_a');
  assert.equal(a.text, `For the steadings, ${c.character.name}.`);
  assert.deepEqual(said, [`Sigrun Ashfoot: “For the steadings, ${c.character.name}.”`]);
  assert.deepEqual(JSON.parse(JSON.stringify(c.chronicle.at(-1))), { day: c.day, kind: 'remark', who: 'sigrun', name: 'Sigrun Ashfoot', text: a.text });
  c.day += 0.05;
  assert.match(CL.chronicle.text(c.chronicle.at(-1)), /^Sigrun Ashfoot: “For the steadings/);
  assert.equal(S.remark(c, 'battle_won'), null, 'Sigrun has spoken today');
  c.day = 11;
  assert.equal(S.remark(c, 'battle_won').id, 't_b', 'the line never said comes first');
  c.day = 12;
  const third = S.remark(c, 'battle_won');
  assert.notEqual(third?.who, 'sigrun', 'both her lines rest their seven days');
  c.day = 18.5;
  assert.equal(S.remark(c, 'battle_won', {}, 'sigrun').id, 't_a', 'of hers, the one said longest ago, once rested');
  // Facts and conditions: a place's line only there; a wounded speaker says nothing.
  c.day = 30;
  assert.equal(S.remark(c, 'place_reached', { place: 'oakford' }), null);
  assert.equal(S.remark(c, 'place_reached', { place: 'eastwatch' }).id, 't_home');
  c.day = 31;
  CL.retinue.find(c, 'sigrun').woundedUntil = 40;
  assert.equal(S.remark(c, 'battle_won', {}, 'sigrun'), null);
  // The memory is saved; a line or speaker unknown is dropped.
  c.story.remarks.said.gone = 3;
  c.story.remarks.by.nobody = 3;
  const back = CL.save.sanitize(JSON.parse(JSON.stringify(c)));
  assert.equal(back.story.remarks.said.t_a, 18.5);
  assert.equal(back.story.remarks.by.sigrun, 18);
  assert.equal(back.story.remarks.at, c.story.remarks.at);
  assert.equal(back.story.remarks.said.gone, undefined);
  assert.equal(back.story.remarks.by.nobody, undefined);
  assert.equal(back.story.words.lastPlace, c.story.words.lastPlace);
  assert.deepEqual(JSON.parse(JSON.stringify(back.chronicle.at(-1))), JSON.parse(JSON.stringify(c.chronicle.at(-1))));
});

test('P13-07: remarks answer the retinue, battles, a fallen soldier and tournaments', () => {
  const { CL, c, said } = wordsGame();
  const S = CL.story;
  CL.retinue.join(c, 'sigrun');
  CL.retinue.join(c, 'iacopo');
  said.length = 0;
  CL.retinue.onEvent(c, 'bandits_beaten');
  assert.ok(said.some((m) => /^Sigrun Ashfoot: “One band fewer/.test(m)), said.join(' | '));
  // A companion's own pay: only they speak of it.
  c.day += 0.5;
  c.gold = 1000;
  said.length = 0;
  CL.retinue.payday(c);
  assert.ok(said.some((m) => /^Iacopo Lanza: “Paid to the day/.test(m)), said.join(' | '));
  // A soldier lost: remembered and spoken of.
  said.length = 0;
  c.day = 12;
  CL.events.emit(c, 'SoldierKilled', { soldier: c.roster[0], encounterName: 'Looters', kills: 0, win: true });
  assert.ok(said.some((m) => m.includes(`${c.roster[0].name} stood with us`)), said.join(' | '));
  // P13-08: a battle won against raiders is one moment: the win and the raiders' beating answer it together, once.
  c.day = 13;
  said.length = 0;
  S.emit('battle', { win: true, kind: 'bandit' }, c);
  CL.retinue.onEvent(c, 'bandits_beaten');
  assert.equal(said.length, 1, said.join(' | '));
  // A tournament's result reaches the remarks with its facts.
  const R = CL.content.table('remarks');
  R.t_champ = { id: 't_champ', who: 'iacopo', on: 'tourney', match: { result: 'champion', place: 'eastwatch' }, text: 'Champion! Drinks are on you.' };
  c.day = 13;
  assert.equal(S.remark(c, 'tourney', { place: 'stonebridge', result: 'final' }, 'iacopo').id, 'iacopo_tourney3'); // P13-13
  c.day = 14;
  assert.equal(S.remark(c, 'tourney', { place: 'eastwatch', result: 'champion' }, 'iacopo').id, 'iacopo_tourney', 'his own line first, in table order');
  c.day = 15;
  assert.equal(S.remark(c, 'tourney', { place: 'eastwatch', result: 'champion' }, 'iacopo').id, 't_champ');
  // Every retinue event is one a remark may answer.
  for (const e of CL.retinue.EVENTS) assert.ok(S.REMARK_EVENTS.includes(e), e);
});

test('P13-07: the content checks know every word, placeholder and event', () => {
  const { CL } = loadGame();
  const C = loadContent();
  C.remarks.r_who = { id: 'r_who', who: 'nobody', on: 'battle_won', text: 'Hm.' };
  C.remarks.r_on = { id: 'r_on', who: 'soldier', on: 'feast', text: 'Hm.' };
  C.remarks.r_match = { id: 'r_match', who: 'soldier', on: 'battle_won', match: { place: 'eastwatch' }, text: 'Hm.' };
  C.remarks.r_word = { id: 'r_word', who: 'soldier', on: 'battle_won', text: 'For {king}!' };
  C.remarks.r_lord = { id: 'r_lord', who: 'soldier', on: 'battle_won', text: 'Tell {lord}.' };
  C.remarks.r_lord_ok = { id: 'r_lord_ok', who: 'soldier', on: 'place_reached', text: '{lord} holds {lastPlace}, in {region}.' };
  C.remarks.r_cool = { id: 'r_cool', who: 'soldier', on: 'battle_won', cooldown: -1, text: 'Hm.' };
  C.remarks.r_when = { id: 'r_when', who: 'mara', on: 'battle_lost', when: [{ lastBattle: 'draw' }, { visited: 'atlantis' }, { loyalty: { id: 'mara', min: 10 } }, { motive: 'greed' }, { region: 'moon' }], text: 'Hm.' };
  C.dialogue.story_elder.nodes[Object.keys(C.dialogue.story_elder.nodes)[0]].options.push({ text: 'Greet {nobody}.' });
  const errors = [];
  CL.story.validate(C, (e) => errors.push(e));
  for (const want of [
    /remark r_who: unknown speaker nobody/,
    /remark r_on: unknown event feast/,
    /remark r_match: battle_won has no fact place/,
    /remark r_word: unknown placeholder \{king\}/,
    /remark r_lord: \{lord\} can't be cast here/,
    /remark r_cool: cooldown needs days/,
    /remark r_when: lastBattle is won or lost/,
    /remark r_when: unknown settlement atlantis/,
    /remark r_when: loyalty needs a retinue companion's id/,
    /remark r_when: unknown motive greed/,
    /remark r_when: unknown region moon/,
    /dialogue story_elder\.\w+: unknown placeholder \{nobody\}/,
  ]) assert.ok(errors.some((e) => want.test(e)), `${want} in ${errors.join(' | ')}`);
  assert.ok(!errors.some((e) => /r_lord_ok/.test(e)), errors.join(' | '));
});

test('P13-14: a word on your own sale: a gain or a loss, one a visit, after the word on arriving', () => {
  const { CL, c } = wordsGame();
  const S = CL.story;
  CL.retinue.join(c, 'iacopo');
  const on = (id) => CL.content.table('remarks')[id]?.on;
  const ids = () => Object.keys(c.story.remarks.said);
  S.emit('enter', { settlement: 'stonebridge' }, c);
  assert.equal(ids().length, 1, 'a word on arriving');
  const good = CL.trade.goods()[0].id;
  // Test setup: goods that cost a crown each sell at a gain; then goods that cost a fortune.
  c.cargo = { [good]: 6 };
  c.cargoPaid = { [good]: 1 };
  const r = CL.trade.sell(c, 'stonebridge', good, 2);
  assert.equal(r.ok, true);
  assert.equal(on(r.said.id), 'sold_gain');
  assert.equal(CL.trade.sell(c, 'stonebridge', good, 2).said, null, 'one word a visit, however many sales');
  c.day += 1;
  c.cargoPaid = { [good]: 900 };
  assert.equal(on(CL.trade.sell(c, 'stonebridge', good, 1).said.id), 'sold_loss');
  c.day += 1;
  c.cargoPaid = {};
  assert.equal(CL.trade.sell(c, 'stonebridge', good, 1).said, null, 'goods that cost nothing are no trade');
  c.cargo = {};
  const stock = { [good]: 2 };
  assert.equal(CL.trade.sell(c, 'stonebridge', good, 1, { hold: stock, by: 'Merchant' }).said, null, 'nor is the hired merchant’s sale');
});

test('P13-14: a quiet road: someone speaks on a new day, only after three days of silence', () => {
  const { CL, c } = wordsGame();
  const S = CL.story;
  CL.game.mode = 'map';
  c.world.location = null;
  c.story.remarks = { said: {}, by: {}, at: 10 };
  c.day = 12.1;
  assert.equal(S.roadDay(c, 11.9), null, 'two days of silence');
  c.day = 13.4;
  assert.equal(S.roadDay(c, 13.2), null, 'the same day');
  c.day = 14.1;
  c.world.location = 'stonebridge';
  assert.equal(S.roadDay(c, 13.9), null, 'not in a town');
  c.world.location = null;
  const r = S.roadDay(c, 13.9);
  assert.equal(CL.content.table('remarks')[r.id].on, 'road_quiet');
  c.day = 15.1;
  assert.equal(S.roadDay(c, 14.9), null, 'silence starts again');
});

test('P13-14: between lines never said, the speaker silent longest goes first', () => {
  const { CL, c } = wordsGame();
  CL.retinue.join(c, 'sigrun');
  CL.retinue.join(c, 'iacopo');
  c.story.remarks = { said: {}, by: { soldier: 8, sigrun: 5, iacopo: 7 }, at: 8 };
  assert.equal(CL.story.remark(c, 'battle_won').who, 'sigrun');
});
