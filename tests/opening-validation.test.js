// P13-T: the guided opening's acceptance checks that run headless (docs/PHASE-13-PLAN.md, P13-T;
// the roadmap's §3.4). Save and reload at every beat of the rescue and after it; after the rescue, ride
// away, do a contract, come back and carry on from the Journal. Every realm and origin through the
// rescue by the story bot is tests/slow/origins.test.js; by real input, tests/browser/opening.spec.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const { newCampaign } = require('../scripts/simulate-campaign');
const { takeTask, meetWitness, hearDriver } = require('../scripts/play-opening');

const opt = (conv, re) => {
  const o = conv.options.find((x) => re.test(x.text));
  assert.ok(o, `no option ${re} in ${conv.options.map((x) => x.text).join(' | ')}`);
  return o;
};

/** Close the browser and come back: the campaign as the save gives it. */
function reload(CL) {
  CL.save.write();
  CL.campaign = CL.save.load();
  Object.assign(CL.game, { travel: null, partyId: null, siteId: null, talk: null });
  return CL.campaign;
}

/** Travel on the real map until arrival; any band met on the way is fought and beaten. */
function travel(CL, sid) {
  const s = CL.content.get('settlements', sid);
  if (CL.campaign.world.location) CL.world.leaveSettlement();
  for (let i = 0; i < 20000 && CL.campaign.world.location !== sid; i++) {
    if (CL.game.mode === 'encounter') {
      CL.parties.attack();
      CL.debugTools.endBattleNow(true);
      CL.world.returnToMap();
    }
    if (CL.game.mode === 'map' && !CL.game.travel) CL.world.travelTo({ type: 'settlement', id: sid, x: s.mapX, y: s.mapY });
    CL.world.update(0.05);
  }
  assert.equal(CL.campaign.world.location, sid, `arrived at ${sid}`);
}

test('P13-T: save and reload at every beat resume the same stage, with every grant once', () => {
  const { CL } = newCampaign(41, 'scout', { realm: 'valedorn', plain: false });
  const S = CL.story;
  let c = CL.campaign;
  const k = c.story.cast;
  const stage = () => S.state(CL.campaign).quests.q0?.stage;
  // 1. Speak to the giver: held in the village, the giver waiting, the card already shown not shown again.
  S.cueShown(c);
  c = reload(CL);
  assert.equal(stage(), 'q0_ask');
  assert.equal(c.world.location, k.start);
  assert.ok(S.holdAt(c, k.start));
  assert.equal(S.guide(c).due, false, 'the card is not shown twice for one stage');
  takeTask(CL, c);
  // 2. The witness by the cart joins once; the volunteers counted across a reload.
  c = reload(CL);
  assert.equal(stage(), 'q0_witness');
  assert.equal(c.roster.length, 0, 'nobody rides with you yet');
  assert.ok(S.holdAt(c, k.start));
  const go = opt(S.talk('opening_witness', c), /Show me the way/);
  meetWitness(CL, c);
  c = reload(CL);
  assert.equal(stage(), 'q0_gather');
  assert.equal(c.roster.length, 1);
  S.apply(go.do, c, { quest: 'q0' });
  assert.equal(c.roster.length, 1, 'the witness joins once, after a reload too');
  assert.equal(S.enlist(c), true);
  c = reload(CL);
  assert.equal(S.volunteers(c, k.start).left, 1);
  assert.ok(S.holdAt(c, k.start), 'still held at two');
  assert.equal(S.enlist(c), true);
  assert.equal(stage(), 'q0_mill');
  // 3. The ride: the robbers wait on the hideout after a reload; a stray told once stays told.
  CL.world.leaveSettlement();
  c = reload(CL);
  let band = c.parties.find((p) => p.questTag === 'q0_robbers');
  assert.deepEqual([band.x, band.y], [k.hideout.x, k.hideout.y]);
  assert.ok(S.route(c));
  assert.deepEqual([...S.marks(c).map((m) => m.id)], ['hideout']);
  S.route(c).r.strayed = true;
  c = reload(CL);
  assert.equal(S.route(c).r.strayed, true);
  // Lost from the map some other way: the stage brings it back, on the hideout.
  c.parties = c.parties.filter((p) => p.questTag !== 'q0_robbers');
  c = reload(CL);
  CL.parties.ensure(c);
  band = c.parties.find((p) => p.questTag === 'q0_robbers');
  assert.deepEqual([band.x, band.y], [k.hideout.x, k.hideout.y], 'back on the hideout');
  // 4. The fight won; the driver's scene survives a reload.
  Object.assign(c.world, { x: k.hideout.x, y: k.hideout.y, location: null });
  CL.parties.open(band.id);
  CL.parties.attack();
  CL.debugTools.endBattleNow(true);
  CL.world.returnToMap();
  c = reload(CL);
  assert.equal(stage(), 'q0_free');
  assert.equal(S.scene(c), 'opening_driver');
  const agi = c.character.attributes.agi;
  // The gift taken, the page closed: the scene opens again at the letter, and the gift is not given twice.
  let v = S.talk('opening_driver', c);
  while (!v.options.some((o) => /Put it on/.test(o.text))) v = S.choose(v, v.options[0].index); // P17-17: by way of the kingdom's own turn
  S.choose(v, opt(v, /Put it on/).index);
  const gear = JSON.stringify([c.equipment, c.inventory]);
  c = reload(CL);
  assert.equal(S.talk('opening_driver', c).node, 'letter');
  S.apply([{ gift: 'wear' }, { gift: 'pack' }], c);
  assert.equal(JSON.stringify([c.equipment, c.inventory]), gear, 'one gift');
  hearDriver(CL, c);
  // 5. After the rescue: the letter once, the edge once, every restriction gone, after a reload too.
  c = reload(CL);
  assert.equal(S.questStatus(c, 'q0'), 'done');
  assert.equal(S.questStatus(c, 'q1'), 'active');
  assert.equal(c.inventory.sealed_letter, 1);
  assert.equal(c.character.attributes.agi, agi + 1, 'the scout’s Agility, once');
  S.apply([{ origin: 'handoff' }], c);
  assert.equal(c.character.attributes.agi, agi + 1);
  assert.equal(S.holdAt(c, k.start), null);
  assert.equal(S.route(c), null);
  assert.equal(S.scene(c), null);
  assert.deepEqual([...S.marks(c).map((m) => m.id)], [k.home]);
});

test('P13-T: after the rescue, ride away, do a contract, come back and carry on from the Journal', () => {
  const { CL } = newCampaign(42, 'farmhand', { realm: 'valedorn', plain: false });
  const S = CL.story;
  let c = CL.campaign;
  const k = c.story.cast;
  // The rescue, played through.
  takeTask(CL, c);
  meetWitness(CL, c);
  while (S.enlist(c));
  const band = c.parties.find((p) => p.questTag === 'q0_robbers');
  CL.world.leaveSettlement();
  Object.assign(c.world, { x: k.hideout.x, y: k.hideout.y, location: null });
  CL.parties.open(band.id);
  CL.parties.attack();
  CL.debugTools.endBattleNow(true);
  CL.world.returnToMap();
  hearDriver(CL, c);
  assert.equal(S.questStatus(c, 'q1'), 'active');
  // Ride away to the town and take a letter to deliver elsewhere, nothing to do with the story.
  c.food = 999;
  travel(CL, k.home);
  const o = CL.contracts.offerAt(c, k.home, 'delivery');
  assert.ok(o, 'work on the board');
  Object.assign(o, { to: 'highmere', letter: true, good: undefined, qty: undefined, deposit: undefined });
  assert.equal(CL.contracts.accept(c, k.home, 'delivery').ok, true);
  const gold = c.gold;
  travel(CL, 'highmere');
  assert.equal(c.contract, null, 'the contract is done');
  assert.ok(c.gold > gold, 'and paid');
  c = reload(CL);
  // Away from the story, the Journal still says what to do next, and the map marks it.
  const glance = CL.journal.glance(c).map((x) => x.text).join(' ');
  assert.match(glance, /Take the sealed letter to Elder Maren in Stonebridge\. Marked on the map: Stonebridge\./);
  assert.equal(S.currentQuest(c).objective, 'Take the sealed letter to Elder Maren in Stonebridge.');
  assert.deepEqual([...S.marks(c).map((m) => m.id)], [k.home]);
  // Come back, and carry on: the Elder takes the letter and the story goes on to Eastwatch.
  travel(CL, k.home);
  let v = S.talk('story_elder', c);
  assert.equal(v.node, 'q1_deliver');
  v = S.choose(v, opt(v, /What does it mean/).index);
  assert.equal(S.questStatus(c, 'q1'), 'done');
  v = S.choose(v, opt(v, /Where is it now/).index); // P17-09
  assert.match(v.text, /Caravan Master Oswin, in Eastwatch/);
  c.world.location = 'eastwatch';
  v = S.talk('caravan_master', c);
  assert.match(v.text, /that letter you carry/);
  S.choose(v, opt(v, /find your packet/).index);
  assert.equal(S.questStatus(c, 'q2'), 'active', 'the story goes on');
});

// P13-06: the opening's loose ends. Until the handoff no world encounter, no hunger, no payday, in
// every realm: the company waits ten days on the way to the hideout with a band beside it.
test('P13-06: until the handoff the road is quiet, the giver feeds the company and no wage falls, in every realm', () => {
  const { CL: CL0 } = require('./helpers/load').loadGame();
  const realms = Array.from(CL0.story.startRealms());
  assert.ok(realms.length >= 3);
  let seed = 60;
  for (const realm of realms) {
    const { CL } = newCampaign(seed++, 'farmhand', { realm, plain: false });
    const S = CL.story;
    const c = CL.campaign;
    const k = c.story.cast;
    assert.equal(S.openingOn(c), true, `${realm}: the opening is on`);
    takeTask(CL, c);
    meetWitness(CL, c);
    while (S.enlist(c));
    assert.equal(S.state(c).quests.q0.stage, 'q0_mill', `${realm}: the ride`);
    CL.world.leaveSettlement();
    const way = S.openingWay(c);
    assert.ok(way, `${realm}: the way is known`);
    // Halfway to the hideout, on the map, with a strong band of the world's own beside the company.
    Object.assign(c.world, { x: (way.from.x + way.to.x) / 2, y: (way.from.y + way.to.y) / 2, location: null });
    CL.game.mode = 'map';
    // Where each party of the world's forms (js/parties.js logs it as it spawns).
    const formed = new Map();
    const log = CL.diag.log;
    CL.diag.log = (lvl, msg, d) => {
      if (msg === 'Party spawned') {
        const p = c.parties.find((x) => x.id === d.id);
        if (p) formed.set(p.id, { x: p.x, y: p.y, template: p.template });
      }
      return log.call(CL.diag, lvl, msg, d);
    };
    const band = CL.parties.spawn(c, 'bandits');
    for (const id of Object.keys(band.troops)) band.troops[id] = 60;
    Object.assign(band, { x: c.world.x + 0.5, y: c.world.y });
    c.food = 1; // less than a day's rations: they would be hungry by morning
    const [gold, food, morale] = [c.gold, c.food, c.morale];
    for (let i = 0; i < 40; i++) {
      CL.party.advanceDays(0.25, c);
      const met = CL.game.contactParty != null && c.parties.find((p) => p.id === CL.game.contactParty);
      assert.ok(!met || met.questTag, `${realm}: day ${c.day.toFixed(2)}: no world encounter before the handoff (${met?.template})`);
      for (const p of c.parties) {
        const f = formed.get(p.id);
        if (!f || p === band || p.questTag) continue;
        // A world event's band is placed by its event after it spawns, and kept near that place.
        if (p.eventId) assert.equal(CL.parties.nearOpeningWay(c, p), false, `${realm}: a world event's band near the way ${JSON.stringify([p.x, p.y, S.openingWay(c)])}`);
        else assert.equal(CL.parties.nearOpeningWay(c, { ...p, x: f.x, y: f.y }), false, `${realm}: ${p.template} formed near the way ${JSON.stringify([f, p.contractId, p.lordId])}`);
      }
    }
    CL.diag.log = log;
    assert.equal(c.food, food, `${realm}: the giver feeds the company`);
    assert.equal(c.starving, false, `${realm}: nobody hungry`);
    assert.ok(c.morale >= morale, `${realm}: morale not falling`);
    assert.equal(c.gold, gold, `${realm}: no wage paid in ten days`);
    assert.equal(CL.tips.WHEN.lowFood(c), false, `${realm}: the low-food card waits`);
    // The handoff: the rescue won and the driver's scene; then food is eaten and the week's wage falls after it.
    c.parties = c.parties.filter((p) => p !== band);
    const robbers = c.parties.find((p) => p.questTag === 'q0_robbers');
    Object.assign(c.world, { x: k.hideout.x, y: k.hideout.y, location: null });
    CL.parties.open(robbers.id);
    CL.parties.attack();
    CL.debugTools.endBattleNow(true);
    CL.world.returnToMap();
    hearDriver(CL, c);
    assert.equal(S.openingOn(c), false, `${realm}: the handoff ends the opening`);
    assert.equal(S.openingWay(c), null);
    const handoff = c.day;
    assert.ok(c.nextWagesDay >= Math.floor(handoff) + 6, `${realm}: the first wage is about a week after the handoff (day ${c.nextWagesDay} from ${handoff.toFixed(2)})`);
    c.food = 50;
    CL.party.advanceDays(1, c);
    assert.ok(c.food < 50, `${realm}: the company eats its own food after the handoff`);
    const g = c.gold;
    const payday = c.nextWagesDay;
    while (c.day < payday + 0.5) CL.party.advanceDays(0.5, c);
    assert.ok(c.gold < g, `${realm}: the first wage is paid`);
  }
});
