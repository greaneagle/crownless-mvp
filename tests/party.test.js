const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

/** A deterministic Math.random that replays `rolls`, then returns `rest`. */
const scripted = (rolls, rest = 0.99) => () => (rolls.length ? rolls.shift() : rest);

test('recruiting costs the troop recruitCost and respects the 15-soldier cap (wounded count)', () => {
  const { CL } = loadGame();
  assert.equal(CL.party.recruit('levy'), true);
  assert.equal(CL.campaign.gold, 115);
  assert.equal(CL.party.recruit('hunter'), true);
  assert.equal(CL.campaign.gold, 90);
  assert.equal(CL.campaign.roster.length, 7);
  assert.equal(CL.party.recruit('guard'), false, 'not hireable at camp');

  CL.campaign.gold = 1000;
  while (CL.campaign.roster.length < 15) CL.save.addSoldier(CL.campaign, 'levy', 9);
  assert.equal(CL.party.recruit('levy'), false, 'full, even though some are wounded');

  CL.campaign.roster.length = 5;
  CL.campaign.gold = 14;
  assert.equal(CL.party.recruit('levy'), false, 'not enough gold');
});

test('casualties: each fallen soldier rolls 35% killed, otherwise wounded', () => {
  const { CL } = loadGame({ random: scripted([0.1, 0.5, 0.34, 0.35]) });
  const fallen = (soldierId) => ({ alive: false, soldierId });
  const r = CL.party.rollCasualties([fallen(1), fallen(2), fallen(3), fallen(4), { alive: true, soldierId: 5 }]);
  assert.deepEqual([...r.killed], [1, 3]);
  assert.deepEqual([...r.wounded], [2, 4]);
});

test('victory pays the encounter reward, applies casualties and wound timers', () => {
  const { CL } = loadGame({ random: scripted([], 0.99) }); // 0.99 → no loot drops
  const c = CL.campaign;
  const r = CL.party.applyBattleResult(c, {
    battleId: 1,
    encounterId: 'captains_trial',
    win: true,
    kills: 10,
    killed: [1],
    wounded: [2, 4],
  });
  assert.equal(r.gold, 52 + 30);
  assert.equal(c.gold, 130 + 82);
  assert.equal(c.renown, 4);
  assert.equal(c.victories, 1);
  assert.equal(c.battles, 1);
  assert.equal(c.day, CL.clock.hours('battle') / 24); // a battle's fixed time (V2-04)
  assert.deepEqual(
    Array.from(c.roster, (s) => s.id),
    [2, 3, 4, 5],
  );
  assert.equal(c.roster.find((s) => s.id === 2).woundedUntil, CL.clock.hours('battle') / 24 + 2, 'heals 2 days after the battle');
  assert.equal(CL.party.healthySoldiers().length, 2);
});

test('a battle pays out exactly once', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const outcome = { battleId: 1, encounterId: 'captains_trial', win: true, kills: 5, killed: [], wounded: [] };
  assert.ok(CL.party.applyBattleResult(c, outcome));
  const gold = c.gold;
  assert.equal(CL.party.applyBattleResult(c, outcome), null);
  assert.equal(c.gold, gold);
  assert.equal(c.battles, 1);
});

test('loot: one roll per kill at the encounter chance, picked by weight', () => {
  // kill 1: 0.1 < 0.3 → drop, pick 0 → first entry (food). kill 2: 0.5 → no drop.
  // kill 3: 0.2 → drop, pick 0.999 → last entry of the 'mid' table (nag).
  const { CL } = loadGame({ random: scripted([0.1, 0, 0.5, 0.2, 0.999]) });
  const enc = CL.content.encounter('captains_trial');
  const loot = CL.party.rollLoot(enc, 3);
  assert.deepEqual({ ...loot }, { food_3_days: 1, nag: 1 });
});

test('loot is added to the pack on victory', () => {
  const { CL } = loadGame({ random: scripted([0.1, 0]) });
  const before = CL.campaign.food;
  const r = CL.party.applyBattleResult(CL.campaign, {
    battleId: 1, encounterId: 'captains_trial', win: true, kills: 1, killed: [], wounded: [],
  });
  assert.deepEqual({ ...r.loot }, { food_3_days: 1 });
  const eaten = CL.upkeep.dailyRations(CL.campaign) * (CL.clock.hours('battle') / 24); // the battle's fixed time (V2-04)
  assert.equal(CL.campaign.food, before - eaten + 3, 'looted food goes into the ration stock');
  assert.equal('food_3_days' in CL.campaign.inventory, false);
});

test('capture keeps 80% of crowns and takes one non-quest item, never a quest item', () => {
  const { CL } = loadGame({ random: scripted([0]) });
  const c = CL.campaign;
  c.gold = 99;
  c.inventory = { courier_packet: 1, boots: 1 };
  const r = CL.party.applyBattleResult(c, {
    battleId: 1, encounterId: 'captains_trial', win: false, kills: 2, killed: [], wounded: [],
  });
  assert.equal(c.gold, 79);
  assert.equal(r.gold, -20);
  assert.equal(r.lostItem, 'boots');
  assert.deepEqual({ ...c.inventory }, { courier_packet: 1 });
  assert.equal(c.victories, 0);
});

test('wounded soldiers recover when two campaign days have passed', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  c.roster[0].woundedUntil = 2;
  assert.deepEqual([...CL.party.advanceDays(1)], []);
  assert.equal(CL.party.woundedSoldiers().length, 1);
  assert.deepEqual([...CL.party.advanceDays(1)], [1]);
  assert.equal(CL.party.woundedSoldiers().length, 0);
});

test('rest advances one day, heals and saves', () => {
  const { CL, storage, uiCalls } = loadGame();
  CL.campaign.roster[1].woundedUntil = 1;
  CL.party.rest();
  assert.equal(CL.campaign.day, 1);
  assert.equal(CL.party.dayNumber(), 2);
  assert.equal(CL.campaign.roster[1].woundedUntil, null);
  assert.equal(JSON.parse(storage.data.crownless_save).day, 1);
  assert.ok(uiCalls.some((c) => c[0] === 'message' && /back on their feet/.test(c[1])));
});

test('endBattle resolves once and links casualties to roster soldiers', () => {
  const { CL } = loadGame({ random: scripted([], 0.5) }); // 0.5 → every fallen soldier is wounded
  CL.combat.startBattle();
  const fallen = CL.game.allies[0];
  fallen.alive = false;
  CL.party.endBattle(true);
  const s = CL.campaign.roster.find((x) => x.id === fallen.soldierId);
  assert.equal(s.woundedUntil, CL.clock.hours('battle') / 24 + 2);
  const gold = CL.campaign.gold;
  CL.party.endBattle(true);
  assert.equal(CL.campaign.gold, gold);
  assert.equal(CL.campaign.battles, 1);
  assert.match(CL.game.result.html, /Wounded: 1/);
});

// ---- P12-17: the men a place offers ----

/** A rich company with room for 200, standing in Stonebridge (a town). */
function richInTown() {
  const { CL } = loadGame();
  const c = CL.campaign;
  Object.assign(c, { gold: 1e6, renown: 1e5 });
  const s = CL.content.get('settlements', 'stonebridge');
  Object.assign(c.world, { x: s.mapX, y: s.mapY, location: s.id });
  return { CL, c };
}

test('P12-17: a town offers so many men; hiring takes them, and they come back over the days', () => {
  const { CL, c } = richInTown();
  const P = CL.party;
  const full = P.offerFull('stonebridge');
  assert.equal(full, P.OFFER.town);
  assert.ok(P.offerFull('greywall_fort') < full && P.offerFull('brackenfield') < P.offerFull('greywall_fort'), 'a fort offers fewer, a village fewest');
  assert.equal(P.menHere(c, 'stonebridge'), full, 'a place no one has hired from is full');
  assert.equal(P.canHireMany(c, 'levy', 1000), full, 'five at once stops at the men here');
  let hired = 0;
  while (P.recruit('levy', { write: false })) hired++;
  assert.equal(hired, full, 'one visit hires what the place has, no more');
  assert.equal(P.menHere(c, 'stonebridge'), 0);
  assert.equal(P.canRecruit(c, 'levy'), false);
  assert.match(P.offerWords(c, 'stonebridge'), /^No men are left to join here\. More men in about \d+ days?\.$/);
  // They come back: at prosperity 50 in peace, the whole offer in OFFER.days.
  c.holdings.stonebridge.prosperity = 50;
  for (const k of Object.keys(c.relations)) c.relations[k].state = 'peace';
  const pace = P.offerPace(c, 'stonebridge');
  assert.ok(Math.abs(pace - full / P.OFFER.days) < 1e-9, `pace ${pace}`);
  c.day += 2;
  assert.equal(P.menHere(c, 'stonebridge'), Math.floor(2 * pace));
  assert.match(P.offerWords(c, 'stonebridge'), new RegExp(`^${Math.floor(2 * pace)} of ${full} men are left`));
  c.day += P.OFFER.days;
  assert.equal(P.menHere(c, 'stonebridge'), full, 'never more than full');
  assert.equal(P.offerWords(c, 'stonebridge'), `${full} men are ready to join here.`);
});

test('P12-17: men come back faster in rich places, slower at war, and not at all for a month after a raid', () => {
  const { CL, c } = richInTown();
  const P = CL.party;
  for (const k of Object.keys(c.relations)) c.relations[k].state = 'peace';
  const h = c.holdings.stonebridge;
  h.prosperity = 50;
  const base = P.offerPace(c, 'stonebridge');
  h.prosperity = 75;
  assert.ok(P.offerPace(c, 'stonebridge') > base, 'richer, faster');
  h.prosperity = 0;
  assert.ok(P.offerPace(c, 'stonebridge') > 0 && P.offerPace(c, 'stonebridge') < base, 'poor, slower, never stopped');
  h.prosperity = 50;
  const k = Object.keys(c.relations).find((key) => key.split('|').includes(h.controller)) || Object.keys(c.relations)[0];
  c.relations[k].state = 'war';
  if (Object.keys(c.relations).some((key) => key.split('|').includes(h.controller))) assert.ok(Math.abs(P.offerPace(c, 'stonebridge') - base * P.OFFER.war) < 1e-9, 'at war, half the pace');
  c.relations[k].state = 'peace';
  h.raided = Math.floor(c.day);
  assert.equal(P.offerPace(c, 'stonebridge'), 0, 'raided: none come forward');
  P.takeMen(c, 'stonebridge', 1000);
  assert.equal(P.daysUntil(c, 'stonebridge', 5), null);
  assert.match(P.offerWords(c, 'stonebridge'), /recovers from a raid/);
});

test('P12-17: the offers are saved, and a save without them starts every place full', () => {
  const { CL, c } = richInTown();
  CL.party.takeMen(c, 'stonebridge', 12);
  const back = CL.save.fromRaw(JSON.parse(JSON.stringify(c))).campaign;
  assert.equal(JSON.stringify(back.recruitOffers), JSON.stringify(c.recruitOffers));
  assert.equal(CL.party.menHere(back, 'stonebridge'), CL.party.OFFER.town - 12);
  const raw = JSON.parse(JSON.stringify(c));
  raw.recruitOffers = { stonebridge: { n: 'lots', day: 0 }, nowhere: { n: 3, day: 0 }, greywall_fort: { n: 999, day: 0 } };
  const fixed = CL.save.fromRaw(raw).campaign;
  assert.deepEqual(Object.keys(fixed.recruitOffers), ['greywall_fort']);
  assert.equal(fixed.recruitOffers.greywall_fort.n, CL.party.OFFER.fort, 'no more than full');
  delete raw.recruitOffers;
  assert.equal(JSON.stringify(CL.save.fromRaw(raw).campaign.recruitOffers), '{}');
});
