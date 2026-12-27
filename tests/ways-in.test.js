// P17-04: three ways into the game, and leaving the opening from any point of it: one state at the end,
// each grant once. The creator and the window are driven by real input in tests/browser/ways-in.spec.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const { newCampaign } = require('../scripts/simulate-campaign');

const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];
const ORIGINS = ['traveller', 'noble', 'farmhand', 'scout', 'peddler'];
const pick = (CL, v, re) => CL.story.choose(v, v.options.find((o) => re.test(o.text)).index);

/** What the story and the company look like, leaving out what the road itself brings (days, food, battle XP). */
function end(CL) {
  const c = CL.campaign;
  const S = CL.story;
  return JSON.parse(JSON.stringify({
    q0: S.questStatus(c, 'q0'), q1: S.state(c).quests.q1?.stage, now: S.currentQuest(c)?.objective,
    letter: c.inventory.sealed_letter, flags: S.state(c).flags, soldiers: c.roster.length,
    witness: c.roster.filter((s) => s.name === S.person('witness', c).name).length,
    horse: c.equipment.horse || null, attributes: c.character.attributes, gold: c.gold, renown: c.renown,
    robbers: c.parties.filter((p) => p.questTag === 'q0_robbers').length, guide: S.guideLevel(c), steps: S.firstSteps(c), held: S.holdAt(c, S.castOf(c).start),
  }));
}

/** Play up to a point of the opening. */
const POINTS = {
  ask() {},
  gather(CL, c) {
    const v = CL.story.talk('opening_giver', c);
    pick(CL, v, /bring .+ back/);
  },
  one(CL, c) {
    POINTS.gather(CL, c);
    CL.story.enlist(c);
  },
  road(CL, c) {
    POINTS.gather(CL, c);
    while (CL.story.enlist(c));
    CL.world.leaveSettlement();
    CL.game.travel = { type: 'point', x: c.world.x + 5, y: c.world.y };
  },
  fight(CL, c, win = false) {
    POINTS.road(CL, c);
    CL.game.travel = null;
    const h = CL.story.castOf(c).hideout;
    Object.assign(c.world, { x: h.x, y: h.y, location: null });
    CL.parties.open(c.parties.find((p) => p.questTag === 'q0_robbers').id);
    assert.equal(CL.story.skipOpening(c), false, 'not before a fight');
    CL.parties.attack();
    assert.equal(CL.story.skipOpening(c), false, 'nor in it');
    CL.debugTools.endBattleNow(win);
    assert.equal(CL.story.skipOpening(c), false, 'nor on its result');
    CL.world.returnToMap();
  },
  won: (CL, c) => POINTS.fight(CL, c, true),
};

for (const origin of ORIGINS) {
  test(`P17-04: ${origin}: the opening skipped at any point, in six kingdoms, ends in one state; a second skip changes nothing`, () => {
    for (const [i, realm] of REALMS.entries()) {
      const { CL } = newCampaign(40 + i, origin, { realm, plain: false, skip: true });
      const want = end(CL);
      assert.deepEqual([want.q0, want.letter, want.soldiers, want.witness, want.renown, want.guide], ['done', 1, 3, 1, 3, 'off'], `${origin} in ${realm}`);
      assert.ok(CL.campaign.character.xp >= 30); // and what Intelligence adds
      for (const at of Object.keys(POINTS)) {
        const who = `${origin} in ${realm}, ${at}`;
        const env = newCampaign(40 + i, origin, { realm, plain: false });
        const c = env.CL.campaign;
        POINTS[at](env.CL, c);
        const before = c.renown;
        assert.equal(env.CL.story.skipOpening(c), true, who);
        const got = end(env.CL);
        if (['fight', 'won'].includes(at)) { // a battle pays its own renown and loot
          assert.equal(got.renown, before + 3, who);
          got.renown = want.renown;
          got.gold = want.gold;
        }
        assert.deepEqual(got, want, who);
        assert.equal(env.CL.game.travel, null, `${who}: the ride is over`);
        const once = JSON.stringify(c);
        assert.equal(env.CL.story.skipOpening(c), false, who);
        assert.equal(JSON.stringify(c), once, `${who}: twice`);
      }
    }
  });
}

test('P17-04: a skip cut short by a closed page gives only what is missing when it is asked again', () => {
  const { CL } = newCampaign(7, 'peddler', { realm: 'valedorn', plain: false });
  const c = CL.campaign;
  // The page closed after the witness, a soldier and the purse, before the rest.
  CL.story.apply(CL.content.get('quests', 'q0').skipKeeps.slice(0, 3), c);
  CL.story.apply([{ origin: 'handoff' }], c);
  CL.campaign = CL.save.sanitize(JSON.parse(JSON.stringify(c)));
  assert.equal(CL.campaign.gold, 105);
  assert.equal(CL.story.skipOpening(CL.campaign), true);
  assert.deepEqual([CL.campaign.gold, CL.campaign.roster.length, CL.campaign.inventory.sealed_letter], [105, 3, 1]);
});

test('P17-04: a wounded witness is not replaced, and a full company takes nobody more', () => {
  const { CL } = newCampaign(8, 'noble', { realm: 'ostrand', plain: false });
  const c = CL.campaign;
  POINTS.gather(CL, c);
  c.roster[0].woundedUntil = c.day + 5;
  CL.story.skipOpening(c);
  assert.deepEqual([c.roster.length, c.roster[0].woundedUntil > c.day], [3, true]);
  const full = newCampaign(9, 'noble', { realm: 'ostrand', plain: false }).CL;
  const cap = full.party.partyCap(full.campaign);
  while (full.party.headcount(full.campaign) < cap) full.save.addSoldier(full.campaign, 'levy');
  full.story.skipOpening(full.campaign);
  assert.equal(full.party.headcount(full.campaign), cap);
  assert.equal(full.story.questStatus(full.campaign, 'q1'), 'active');
});

test('P17-04: Just the story: the rescue and its marks, no cards, list or drill; the guide can be left on the way; both kept in the save', () => {
  const { CL } = newCampaign(12, 'farmhand', { realm: 'valedorn', plain: false });
  let c = CL.campaign;
  assert.ok(CL.story.guide(c).due && CL.story.firstSteps(c));
  assert.equal(CL.story.leaveGuide(c), true);
  assert.equal(CL.story.leaveGuide(c), false, 'once');
  c = CL.campaign = CL.save.sanitize(JSON.parse(JSON.stringify(c)));
  assert.equal(CL.story.guideLevel(c), 'story');
  assert.equal(CL.story.guide(c).due, false);
  assert.equal(CL.story.firstSteps(c), null);
  assert.ok(CL.story.marks(c).length, 'the marks stay');
  assert.ok(CL.story.holdAt(c, 'oakford'), 'and the village still holds you');
  POINTS.road(CL, c);
  CL.game.travel = null;
  const h = CL.story.castOf(c).hideout;
  Object.assign(c.world, { x: h.x, y: h.y, location: null });
  CL.parties.open(c.parties.find((p) => p.questTag === 'q0_robbers').id);
  CL.parties.attack();
  assert.equal(CL.game.fightSteps, null, 'no drill');
  assert.ok(CL.game.encounterDef.tutorial, 'still the fight that takes nothing when lost');
});

test('P17-04: the recommended captain is one of the game’s own; every origin and kingdom has its plain words', () => {
  const { CL } = newCampaign(1);
  const r = CL.story.recommended();
  assert.ok(CL.story.startRealms().includes(r.realm) && CL.content.get('origins', r.origin));
  for (const o of Object.values(CL.content.table('origins'))) assert.ok(o.gain && /first days\.$/.test(o.days), o.id);
  for (const id of CL.story.startRealms()) assert.match(CL.realm.faction(id).fights, /^Fights .+\.$/, id);
});
