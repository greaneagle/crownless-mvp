// One result path, domain events and named random streams (V2-02; design §24.3–24.5, §24.8).
// Every way an encounter ends commits once through CL.encounter.resolve; repeats change nothing;
// events carry unique IDs; and campaign outcomes replay the same from the same save.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, memoryStorage } = require('./helpers/load');

/** The player on open grass with a Reaver band beside them, its encounter opened as the map would. */
function bandEncounter(opts = {}) {
  const env = loadGame(opts);
  const { CL } = env;
  const c = CL.campaign;
  CL.world.leaveSettlement();
  Object.assign(c.world, { x: 75, y: 20 });
  const p = CL.parties.spawn(c, 'bandits');
  Object.assign(p, { x: 76, y: 20, troops: { looter: 5, reaver: 2 }, tx: null, ty: null });
  CL.parties.open(p.id);
  return { ...env, c, p };
}

/** Game values come from the test sandbox's realm; compare them as plain JSON. */
const plain = (x) => JSON.parse(JSON.stringify(x));

/** Everything a commit could change, for "nothing happened" checks. */
const snapshot = (CL) => JSON.stringify({ c: CL.campaign, events: CL.events.recent.length });

test('a fought battle commits once: a repeated commit of the same result changes nothing', () => {
  const { CL, c } = bandEncounter({ random: () => 0.99 });
  const id = CL.game.resultId;
  assert.equal(id, c.nextResultId, 'opening the encounter gave it the next result ID');
  CL.parties.attack();
  assert.equal(CL.game.resultId, id, 'the battle keeps the encounter’s ID');
  CL.party.endBattle(true);
  assert.equal(c.nextResultId, id + 1);
  assert.equal(c.battles, 1);
  const before = snapshot(CL);
  // A stray callback replays the same commit.
  const again = CL.encounter.resolve(c, { kind: 'battle', resultId: id, outcome: { battleId: 1, encounter: CL.game.encounterDef, win: true, kills: 7, killed: [], wounded: [] } });
  assert.equal(again, null);
  assert.equal(snapshot(CL), before);
  assert.ok(CL.diag.events.some((e) => e.msg === 'Encounter result ignored (already applied)'));
});

test('auto-resolve tapped twice: one result, and the second tap draws no random numbers', () => {
  const { CL, c } = bandEncounter();
  for (let i = 0; i < 4; i++) CL.save.addSoldier(c, 'footman');
  const r = CL.parties.autoResolve();
  assert.ok(r);
  const before = snapshot(CL);
  assert.equal(CL.parties.autoResolve(), null);
  assert.equal(snapshot(CL), before, 'no battle, no rolls, no save');
  assert.equal(c.battles, 1);
});

test('a successful retreat commits through the same path, once', () => {
  const { CL, c, p } = bandEncounter();
  c.rngSeed = 7;
  let seed = 1;
  for (; seed < 500; seed++) {
    c.rngSeed = seed;
    if (CL.autoresolve.next(c) < CL.parties.retreatChance(c, CL.parties.current())) break;
  }
  c.rngSeed = seed;
  const id = CL.game.resultId;
  assert.equal(CL.parties.retreat(), true);
  assert.equal(c.nextResultId, id + 1);
  assert.ok(p.ignoreUntil > c.day);
  const e = CL.events.recent.at(-1);
  assert.deepEqual([e.type, e.kind, e.resultId], ['EncounterResolved', 'retreat', id]);
  const before = snapshot(CL);
  assert.equal(CL.parties.retreat(), false, 'a second tap does nothing');
  assert.equal(snapshot(CL), before);
});

test('a failed retreat becomes a battle under the same result ID', () => {
  const { CL, c } = bandEncounter({ random: () => 0.99 });
  let seed = 1;
  for (; seed < 500; seed++) {
    c.rngSeed = seed;
    if (CL.autoresolve.next(c) >= CL.parties.retreatChance(c, CL.parties.current())) break;
  }
  c.rngSeed = seed;
  const id = CL.game.resultId;
  assert.equal(CL.parties.retreat(), false);
  assert.equal(CL.game.mode, 'battle');
  assert.equal(c.nextResultId, id, 'nothing committed yet');
  CL.party.endBattle(false);
  assert.equal(c.nextResultId, id + 1);
  const resolved = CL.events.recent.filter((e) => e.type === 'EncounterResolved');
  assert.deepEqual(plain(resolved.map((e) => [e.resultId, e.kind])), [[id, 'battle']]);
});

test('a toll is paid once, however often the button is pressed', () => {
  const { CL, c, p } = bandEncounter();
  c.roster = [];
  p.troops = { reaver: 12 };
  c.gold = 500;
  const n = CL.parties.negotiation(c, CL.parties.current());
  assert.equal(n.kind, 'toll');
  assert.equal(CL.parties.negotiate(), true);
  assert.equal(c.gold, 500 - n.cost);
  assert.equal(CL.parties.negotiate(), false);
  assert.equal(c.gold, 500 - n.cost);
  const e = CL.events.recent.filter((x) => x.type === 'EncounterResolved');
  assert.deepEqual(plain(e.map((x) => [x.kind, x.outcome])), [['parley', 'toll']]);
});

test('a new encounter after a commit gets the next ID, and a lost battle (capture) commits once', () => {
  const { CL, c } = bandEncounter({ random: () => 0.99 });
  CL.parties.attack();
  CL.party.endBattle(true);
  const first = c.nextResultId;
  CL.combat.startBattle('captains_trial'); // a fresh battle with no encounter screen
  assert.equal(CL.game.resultId, first);
  CL.party.endBattle(false);
  assert.equal(c.nextResultId, first + 1);
  assert.ok(CL.game.releasedAt, 'captured and released');
  const day = c.day;
  assert.equal(CL.encounter.resolve(c, { kind: 'battle', resultId: first, outcome: { battleId: 2, encounterId: 'captains_trial', win: false, kills: 0, killed: [], wounded: [] } }), null);
  assert.equal(c.day, day, 'no second captivity');
});

// ---- Events ----

test('a battle emits BattleResolved, then one event per soldier killed or wounded', () => {
  const { CL, c } = bandEncounter();
  for (let i = 0; i < 6; i++) CL.save.addSoldier(c, 'levy');
  CL.parties.attack();
  for (const a of CL.game.allies) if (a.soldierId != null) a.alive = false; // everyone deployed falls
  const fallen = CL.game.allies.filter((a) => a.soldierId != null).map((a) => a.soldierId);
  const troopOf = Object.fromEntries(c.roster.map((s) => [s.id, s.troop]));
  const seen = [];
  CL.events.on('BattleResolved', (e) => seen.push(e));
  CL.events.on('SoldierKilled', (e) => seen.push(e));
  CL.events.on('SoldierWounded', (e) => seen.push(e));
  CL.party.endBattle(true);
  const [battle, ...soldiers] = seen;
  assert.equal(battle.type, 'BattleResolved');
  assert.equal(battle.win, true);
  assert.deepEqual([...battle.killed, ...battle.wounded].sort(), [...fallen].sort());
  assert.deepEqual(soldiers.map((e) => e.soldierId).sort(), [...fallen].sort());
  for (const e of soldiers) {
    assert.equal(e.resultId, battle.resultId);
    if (e.type === 'SoldierWounded') assert.ok(e.until > c.day);
    assert.equal(e.troop, troopOf[e.soldierId]);
  }
});

test('event IDs are unique and keep counting across a save and a load', () => {
  const storage = memoryStorage();
  const { CL } = loadGame({ storage });
  const c = CL.campaign;
  c.world.location = 'stonebridge';
  c.gold = 500;
  assert.ok(CL.party.recruit('levy'));
  assert.ok(CL.party.recruit('hunter'));
  const ids = CL.events.recent.map((e) => e.id);
  assert.deepEqual(plain(ids), [1, 2]);
  assert.deepEqual(
    plain(CL.events.recent.map((e) => [e.type, e.troop, e.via])),
    [
      ['SoldierRecruited', 'levy', 'hire'],
      ['SoldierRecruited', 'hunter', 'hire'],
    ],
  );
  CL.save.write();
  const back = loadGame({ storage });
  back.CL.campaign.world.location = 'stonebridge';
  back.CL.party.recruit('levy');
  assert.equal(back.CL.events.recent.at(-1).id, 3);
});

test('promotions and desertions are events too', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  c.gold = 500;
  const s = c.roster[0];
  s.xp = 100;
  assert.equal(CL.party.upgrade('levy', 'footman', 1), 1);
  const promoted = CL.events.recent.at(-1);
  assert.deepEqual([promoted.type, promoted.soldierId, promoted.from, promoted.to], ['SoldierPromoted', s.id, 'levy', 'footman']);
  c.morale = 0;
  let deserted = null;
  for (let i = 0; i < 50 && !deserted; i++) deserted = CL.upkeep.desertionCheck(c);
  assert.ok(deserted);
  assert.deepEqual([CL.events.recent.at(-1).type, CL.events.recent.at(-1).soldierId], ['SoldierDeserted', deserted.id]);
});

test('a listener that fails is logged and cannot undo or block the commit', () => {
  const { CL, c } = bandEncounter({ random: () => 0.99 });
  CL.events.on('BattleResolved', () => {
    throw new Error('broken listener');
  });
  let after = 0;
  CL.events.on('BattleResolved', () => after++);
  CL.parties.attack();
  CL.party.endBattle(true);
  assert.equal(c.victories, 1);
  assert.equal(after, 1, 'later listeners still run');
  assert.ok(CL.diag.events.some((e) => e.msg === 'Event listener failed'));
});

test('unknown event types are refused', () => {
  const { CL } = loadGame();
  assert.throws(() => CL.events.on('DragonSlain', () => {}), /Unknown event type/);
  assert.throws(() => CL.events.emit(CL.campaign, 'DragonSlain'), /Unknown event type/);
});

// ---- Named random streams: same save, same outcomes ----

test('from the same save, the same fight has the same casualties and loot', () => {
  const base = loadGame();
  for (let i = 0; i < 8; i++) base.CL.save.addSoldier(base.CL.campaign, 'levy');
  base.CL.save.write();
  const outcomes = [];
  for (let run = 0; run < 2; run++) {
    const { CL } = loadGame({ storage: memoryStorage({ ...base.storage.data }) });
    CL.combat.startBattle('captains_trial');
    for (const a of CL.game.allies) if (a.soldierId != null) a.alive = false;
    CL.game.kills = 6;
    CL.party.endBattle(true);
    const c = CL.campaign;
    outcomes.push(JSON.stringify({ roster: c.roster, inventory: c.inventory, rng: c.rng }));
  }
  assert.equal(outcomes[0], outcomes[1]);
});

test('the streams are independent: loot rolls never shift who dies', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const a = { ...c.rng };
  const first = CL.autoresolve.roll(c, 'casualties');
  c.rng = { ...a };
  for (let i = 0; i < 25; i++) CL.autoresolve.roll(c, 'loot');
  CL.autoresolve.roll(c, 'upkeep');
  assert.equal(CL.autoresolve.roll(c, 'casualties'), first);
  const world = c.rngSeed;
  CL.autoresolve.roll(c, 'loot');
  assert.equal(c.rngSeed, world, 'the world stream is untouched');
});

test('stream seeds come from the campaign seed and differ by name', () => {
  const { CL } = loadGame();
  const s = CL.autoresolve.streamSeeds(12345);
  assert.deepEqual({ ...s }, { ...CL.autoresolve.streamSeeds(12345) });
  assert.equal(new Set(Object.values(s)).size, CL.autoresolve.STREAMS.length);
  assert.notDeepEqual({ ...s }, { ...CL.autoresolve.streamSeeds(12346) });
});

/**
 * P13-03: a story stage whose band is the opening's first fight (`tutorial`), at Valedorn's hideout,
 * its encounter opened as the map would.
 */
function firstFight(opts = {}) {
  const env = loadGame(opts);
  const { CL } = env;
  const c = CL.campaign;
  CL.content.table('quests').ff = {
    id: 'ff',
    title: 'First fight',
    giver: 'story_elder',
    stages: [
      {
        id: 'fight',
        journal: 'Free the driver.',
        guide: { text: 'Ride to the mill.', point: '@hideout' },
        band: { template: 'bandits', tag: 'ff_band', troops: { looter: 3 }, camp: true, near: '@start', tutorial: { field: 'tourney_lists', steps: ['move', 'attack', 'block', 'order'] } },
        on: [{ event: 'battle', match: { win: true, tag: 'ff_band' }, do: [{ stage: 'free' }] }],
      },
      { id: 'free', journal: 'Free {cast:driver}.' },
    ],
  };
  CL.world.leaveSettlement();
  CL.story.start(c, 'ff');
  const p = c.parties.find((x) => x.questTag === 'ff_band');
  Object.assign(c.world, { x: p.x + 0.2, y: p.y });
  CL.game.mode = 'map';
  CL.parties.open(p.id);
  return { ...env, c, p };
}

test('P13-03: the first fight offers Attack alone; auto-resolve, a toll and retreat refuse; its field is the lists', () => {
  const { CL, c } = firstFight();
  for (let i = 0; i < 2; i++) CL.save.addSoldier(c, 'levy');
  const e = CL.parties.current();
  assert.deepEqual(plain(CL.parties.choices(c, e)), ['attack']);
  assert.equal(e.def.map, 'tourney_lists');
  assert.ok(e.def.tutorial);
  const before = snapshot(CL);
  assert.equal(CL.parties.autoResolve(), null);
  assert.equal(CL.parties.negotiate(), false);
  assert.equal(CL.parties.retreat(), false);
  assert.equal(snapshot(CL), before, 'nothing happened');
  // An ordinary band still offers the rest.
  const { CL: CL2, c: c2 } = bandEncounter();
  assert.deepEqual(plain(CL2.parties.choices(c2).slice(0, 2)), ['attack', 'auto']);
});

test('P13-03: a lost first fight takes nothing, nobody falls, sets the company back at the start; the band waits whole', () => {
  const { CL, c, p } = firstFight({ random: () => 0.01 }); // every roll goes against you: a capture would take all it could
  for (let i = 0; i < 2; i++) CL.save.addSoldier(c, 'levy');
  c.inventory.sealed_letter = 1;
  c.medicine = 4;
  const before = { gold: c.gold, roster: c.roster.length, inventory: JSON.stringify(c.inventory), medicine: c.medicine, morale: c.morale };
  CL.parties.attack();
  assert.ok(CL.game.fightSteps, 'the steps begin');
  for (const e of CL.game.enemies) e.kills = 0;
  CL.game.allies.forEach((a) => {
    a.alive = false; // all down: a capture would kill and wound
  });
  p.troops.looter = 1; // two of them fell
  CL.party.endBattle(false);
  assert.equal(CL.game.result.safe, true);
  assert.equal(c.gold, before.gold, 'no gold taken');
  assert.equal(c.roster.length, before.roster, 'nobody fell');
  assert.ok(c.roster.every((s) => s.woundedUntil === null), 'the wounded recover');
  assert.equal(JSON.stringify(c.inventory), before.inventory, 'no item taken');
  assert.equal(c.medicine, before.medicine, 'no medicine taken');
  assert.equal(c.morale, before.morale);
  assert.equal(CL.game.result.html.includes('Nothing is lost'), true);
  assert.equal(CL.tips.WHEN.captured(c), false, 'not told it was captured');
  const start = CL.content.table('settlements')[CL.story.castOf(c).start];
  assert.deepEqual([c.world.x, c.world.y, c.world.location], [start.mapX, start.mapY, null], 'set back at Oakford');
  assert.deepEqual(plain(c.parties.find((x) => x.questTag === 'ff_band').troops), { looter: 3 }, 'the band is whole again');
  assert.equal(CL.story.state(c).quests.ff.stage, 'fight', 'the stage waits');
  // Back on the map: the reminder and the card.
  CL.story.cueShown(c);
  CL.world.returnToMap();
  assert.equal(CL.story.guide(c).due || CL.tips.showing()?.story, true, 'the card again');
});

test('P13-03: a won first fight frees the stage', () => {
  const { CL, c } = firstFight({ random: () => 0.99 });
  CL.save.addSoldier(c, 'levy');
  CL.parties.attack();
  CL.party.endBattle(true);
  assert.equal(CL.story.state(c).quests.ff.stage, 'free');
  assert.equal(c.parties.some((x) => x.questTag === 'ff_band'), false, 'the band is gone');
});

/** The drill's lessons done (P17-06: the ride's own steps are kept beside them). */
const fightLessons = (c) => [...c.story.guide.done].filter((x) => ['move', 'attack', 'block', 'order'].includes(x)).sort();

test('P13-03, P17-02: a step comes when it is useful, waits until it is done, and is asked for again when it was not', () => {
  const { CL, c } = firstFight();
  for (let i = 0; i < 2; i++) CL.save.addSoldier(c, 'levy');
  CL.parties.attack();
  const g = CL.game;
  const h = g.hero;
  const pauses = [];
  CL.ui.showTip = () => {};
  CL.ui.hideTip = null;
  CL.ui.setPaused = (on) => pauses.push(on);
  const now = () => CL.tips.showing()?.id || null;
  const later = () => (g.t += 2); // longer than a prompt stays at least
  const foe = g.enemies[0];
  for (const e of g.enemies) Object.assign(e, { x: h.x + 600, y: h.y });
  for (const a of g.allies) Object.assign(a, { x: h.x + 500, y: h.y + 300 });
  assert.equal(CL.tips.steps(g), 'move');
  later();
  assert.equal(CL.tips.steps(g), null, 'one at a time');
  assert.equal(now(), 'step:move', 'and it waits');
  h.x += 20;
  assert.equal(CL.tips.steps(g), null, 'walked: done, and nothing else is useful yet');
  assert.equal(now(), null);
  Object.assign(foe, { x: h.x + (h.reach || 40) - 5, y: h.y });
  assert.equal(CL.tips.steps(g), 'attack');
  // A blow is coming: block at once. The blow over, unblocked: the prompt goes, and strike is asked for again.
  foe.target = h;
  const phase = CL.units.swingPhase;
  CL.units.swingPhase = (u) => (u === foe ? 'windup' : phase(u));
  assert.equal(CL.tips.steps(g), 'block', 'a blow does not wait its turn');
  CL.units.swingPhase = phase;
  later();
  assert.equal(CL.tips.steps(g), 'attack', 'not done yet');
  g.report.hero.landed = 1;
  assert.equal(CL.tips.steps(g), null);
  assert.equal(now(), null, 'a blow landed: done');
  CL.units.swingPhase = (u) => (u === foe ? 'windup' : phase(u));
  assert.equal(CL.tips.steps(g), 'block', 'asked for again at the next blow');
  g.report.hero.blocks = 1;
  CL.tips.steps(g);
  for (const a of g.allies) Object.assign(a, { x: h.x - 30, y: h.y });
  assert.equal(CL.tips.steps(g), 'hold');
  later();
  assert.equal(CL.tips.steps(g), null, 'charge waits for Hold');
  CL.combat.order('infantry', 'hold');
  assert.equal(CL.tips.steps(g), 'charge');
  CL.combat.order('infantry', 'charge');
  assert.equal(CL.tips.steps(g), null);
  assert.equal(now(), null, 'all done');
  assert.deepEqual(pauses, [], 'nothing pauses the fight');
  assert.deepEqual(fightLessons(c), ['attack', 'block', 'move', 'order'], 'the campaign remembers the lessons done');
  // Ordinary battles have no steps.
  const { CL: CL2 } = bandEncounter();
  CL2.parties.attack();
  assert.equal(CL2.game.fightSteps, null);
});

test('P17-02: Not now passes a step; two done at once both count; one whose button is not there is not asked for', () => {
  const { CL, c } = firstFight();
  for (let i = 0; i < 2; i++) CL.save.addSoldier(c, 'levy');
  CL.parties.attack();
  const g = CL.game;
  const h = g.hero;
  Object.assign(CL.ui, { showTip: () => {}, hideTip: null });
  for (const x of g.enemies) Object.assign(x, { x: h.x + 30, y: h.y });
  for (const x of g.allies) Object.assign(x, { x: h.x - 30, y: h.y });
  assert.equal(CL.tips.steps(g), 'move');
  CL.tips.dismiss(); // Not now
  assert.equal(CL.tips.steps(g), 'attack', 'passed: the next');
  h.x += 20;
  g.report.hero.landed = 1;
  // On a touch screen without the ORDERS button nothing speaks of it.
  CL.input = { lastUsed: () => 'touch' };
  CL.ui.onScreen = (sel) => sel !== '#ordersBtn';
  assert.equal(CL.tips.steps(g), null);
  assert.deepEqual(fightLessons(c), ['attack', 'move'], 'both at once');
  CL.ui.onScreen = () => true;
  assert.equal(CL.tips.steps(g), 'hold');
  assert.equal(CL.tips.showing().text, CL.tips.STEP_TEXT.hold.textTouch);
});

test('P17-02: a step’s first showing all but stops the fight, until the player acts, taps it away, or some seconds pass', () => {
  const { CL } = firstFight();
  CL.parties.attack();
  const g = CL.game;
  Object.assign(CL.ui, { showTip: () => {}, hideTip: null });
  for (const x of g.enemies) Object.assign(x, { x: g.hero.x + 600, y: g.hero.y });
  assert.equal(CL.tips.pace(0.02), 0.02, 'nothing asked yet');
  CL.tips.steps(g);
  assert.equal(CL.tips.pace(0.02), 0.02 * CL.tips.SLOW);
  g.hero.x += 2;
  assert.equal(CL.tips.pace(0.02), 0.02, 'the player walks');
  assert.equal(CL.tips.pace(0.02), 0.02, 'and it stays so');
  Object.assign(g.fightSteps, { slow: null, shown: {}, done: {}, from: null });
  CL.tips.putAway();
  CL.tips.steps(g);
  let real = 0;
  while (CL.tips.pace(0.05) < 0.05 && real < 60) real += 0.05;
  assert.ok(real > 4 && real < 8, `never for long: ${real.toFixed(1)} s`);
  Object.assign(g.fightSteps, { shown: {}, done: {}, from: null });
  CL.tips.putAway();
  CL.tips.steps(g);
  CL.tips.dismiss();
  assert.equal(CL.tips.pace(0.02), 0.02, 'tapped away');
  g.fightSteps = null;
  assert.equal(CL.tips.pace(0.02), 0.02, 'other fights keep their own time');
});

test('P13-03: content checks name a bad first-fight field or step', () => {
  const { CL } = loadGame();
  const { loadContent } = require('./helpers/load');
  const C = loadContent();
  C.quests.q1.stages[0].band = { template: 'bandits', tag: 'x', troops: { looter: 1 }, near: '@start', tutorial: { field: 'moon', steps: ['move', 'dance'] } };
  const errors = [];
  CL.tips.validate(C, (e) => errors.push(e));
  assert.ok(errors.some((e) => /tutorial needs a battle map, not moon/.test(e)), errors.join(' | '));
  assert.ok(errors.some((e) => /tutorial steps are move, attack, block, order/.test(e)));
});
