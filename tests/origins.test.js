// P10-05: origins replace the backgrounds. P13-05 (D-P13d): every origin begins the same way, in your
// realm's village with the rescue (q0), keeping its situation, a line from the giver and its edge, given
// once where the owner decided. Each ends the rescue within the band set in data.
// tests/slow/origins.test.js plays every origin from every kingdom with the bot.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, loadContent } = require('./helpers/load');
const { newCampaign } = require('../scripts/simulate-campaign');
const { endState } = require('./helpers/origins');

const opt = (conv, re) => {
  const o = conv.options.find((x) => re.test(x.text));
  assert.ok(o, `no option ${re} in ${conv.options.map((x) => x.text).join(' | ')}`);
  return o;
};

const ORIGINS = ['traveller', 'noble', 'farmhand', 'scout', 'peddler'];

function inBand(CL, c, who) {
  const band = CL.content.get('origin_rules', 'band');
  const s = endState(CL, c);
  for (const k of ['gold', 'soldiers', 'gear', 'level', 'renown']) assert.ok(s[k] >= band[k][0] && s[k] <= band[k][1], `${who}: ${k} ${s[k]} outside ${band[k].join('–')}`);
  assert.equal(CL.story.questStatus(c, 'q0'), 'done', `${who}: the rescue done`);
  assert.equal(CL.story.questStatus(c, 'q1'), 'active', `${who}: into the delivery`);
  assert.equal(CL.story.state(c).flags.origin_done, true);
  return s;
}

/** Play the rescue as a player would: the giver, the volunteers, the robbers beaten, the driver heard. */
function rescue(CL, c) {
  const S = CL.story;
  const k = c.story.cast;
  let v = S.talk('opening_giver', c);
  const said = v.text;
  S.choose(v, opt(v, /bring .+ back/).index);
  while (S.enlist(c));
  assert.equal(S.state(c).quests.q0.stage, 'q0_mill', 'three gathered');
  const p = c.parties.find((x) => x.questTag === 'q0_robbers');
  CL.world.leaveSettlement();
  Object.assign(c.world, { x: k.hideout.x, y: k.hideout.y, location: null });
  CL.parties.open(p.id);
  CL.parties.attack();
  CL.debugTools.endBattleNow(true);
  CL.world.returnToMap();
  assert.equal(S.scene(c), 'opening_driver');
  v = S.talk('opening_driver', c);
  S.choose(v, opt(v, /take it/).index);
  return said;
}

test('five origins, one opening: each starts in the village with the rescue, its situation and edge; no opening quests of their own', () => {
  const { CL } = loadGame({ party: false });
  const O = CL.content.table('origins');
  assert.deepEqual(JSON.parse(JSON.stringify(Object.keys(O))), ORIGINS);
  for (const o of Object.values(O)) {
    assert.equal(o.quest, undefined, `${o.id}: no quest of its own`);
    assert.equal(o.start, '@start', `${o.id}: the village`);
    assert.ok(o.situation && o.edge, o.id);
  }
  const quests = Object.keys(CL.content.table('quests'));
  assert.equal(quests.some((id) => id.startsWith('o_')), false, 'the old opening quests are retired');
  assert.equal(Object.keys(CL.content.table('dialogue')).some((id) => id.startsWith('origin_')), false, 'and their people');
  assert.deepEqual(Array.from(CL.content.validate()), []);
});

test('every origin through the rescue in Valedorn and Ostrand: its line, its edge once, within the band', () => {
  const rows = [];
  let seed = 11;
  for (const realm of ['valedorn', 'ostrand']) {
    for (const origin of ORIGINS) {
      const who = `${origin} in ${realm}`;
      const { CL, messages } = newCampaign(seed++, origin, { realm, plain: false });
      const c = CL.campaign;
      const k = c.story.cast;
      const o = CL.content.get('origins', origin);
      assert.equal(c.world.location, k.start, `${who}: begins in the village`);
      assert.equal(CL.story.state(c).quests.q0?.stage, 'q0_ask', `${who}: the rescue begun`);
      assert.ok(messages.some((m) => m.includes(CL.story.format(o.situation, c))), `${who}: its situation`);
      // The farmhand's two villagers come at the start; the noble's axe is worn from the start.
      assert.equal(c.roster.length, origin === 'farmhand' ? 2 : 0, `${who}: men at the start`);
      assert.equal(c.equipment.weapon, origin === 'noble' ? 'hand_axe' : 'worn_sword', `${who}: the weapon`);
      const before = { gold: c.gold, agi: c.character.attributes.agi };
      const said = rescue(CL, c);
      const line = CL.content.get('dialogue', 'opening_giver').nodes.ask.text.find((x) => x.if?.origin === origin);
      assert.ok(said.includes(CL.story.format(line.text, c)), `${who}: the giver's own line`);
      assert.equal(c.roster.length, 3, `${who}: three in the company`);
      assert.equal(c.roster.filter((s) => s.name === CL.story.person('witness', c).name).length, 1, `${who}: the witness among them`);
      // The edges at the hideout and the handoff.
      assert.equal(c.equipment.horse || null, origin === 'traveller' ? 'nag' : null, `${who}: the horse`);
      assert.equal(c.character.attributes.agi, before.agi + (origin === 'scout' ? 1 : 0), `${who}: Agility`);
      const purse = c.gold - before.gold;
      // Given once: the same moments again change nothing.
      CL.story.apply([{ origin: 'hideout' }, { origin: 'handoff' }], c);
      assert.equal(c.character.attributes.agi, before.agi + (origin === 'scout' ? 1 : 0), `${who}: once`);
      assert.equal(c.gold - before.gold, purse, `${who}: once`);
      assert.equal(CL.tips.openingDone(), true, `${who}: this device has played the opening`);
      const s = inBand(CL, c, who);
      rows.push({ who, purse, ...s });
    }
  }
  const peddler = rows.find((r) => r.who === 'peddler in valedorn');
  const scout = rows.find((r) => r.who === 'scout in valedorn');
  assert.equal(peddler.purse - scout.purse, 45, 'the peddler’s 45 crowns at the handoff');
});

test('Skip the opening: the state after the rescue, with the company and the edges; the device remembers, the save does not', () => {
  for (const origin of ORIGINS) {
    const { CL, messages } = newCampaign(31, origin, { realm: 'valedorn', plain: false, skip: true });
    const c = CL.campaign;
    const o = CL.content.get('origins', origin);
    assert.equal(CL.story.questStatus(c, 'q0'), 'done', origin);
    assert.equal(CL.story.questStatus(c, 'q1'), 'active', origin);
    assert.equal(c.inventory.sealed_letter, 1, origin);
    assert.equal(c.roster.length, 3, `${origin}: the company of three`);
    assert.equal(c.roster.filter((s) => s.name === 'Tam the cowherd').length, 1, `${origin}: Tam among them`);
    assert.equal(c.equipment.horse || null, origin === 'traveller' ? 'nag' : null, `${origin}: the horse`);
    assert.equal(c.gold, 60 + (origin === 'peddler' ? 45 : 0), `${origin}: the purse`);
    assert.equal(messages.some((m) => m.includes('New quest: The Missing Driver')), false, `${origin}: no rescue begun`);
    assert.equal(messages.some((m) => m.includes(CL.story.format(o.situation, c))), false, `${origin}: no situation line`);
    inBand(CL, c, `${origin} skipped`);
  }
  // The device flag lives beside the seen tips, not in the save.
  const { CL } = loadGame({ party: false });
  assert.equal(CL.tips.openingDone(), false, 'a new device');
  CL.tips.markOpeningDone();
  assert.equal(CL.tips.openingDone(), true);
  assert.equal(JSON.stringify(CL.save.sanitize(JSON.parse(JSON.stringify(CL.campaign)))).includes('opening_done'), false, 'never in the save');
});

test('bots and tests keep the bare start: right after the rescue, with no men or edges', () => {
  const { CL } = newCampaign(15, 'farmhand'); // plain
  const c = CL.campaign;
  assert.equal(c.world.location, 'stonebridge');
  assert.equal(c.roster.length, 0);
  assert.equal(c.gold, 60);
  assert.equal(CL.story.questStatus(c, 'q1'), 'active');
  assert.equal(c.inventory.sealed_letter, 1);
});

test('the content checks name a bad origin moment', () => {
  const { CL } = loadGame({ party: false });
  const C = loadContent();
  C.origins.scout.handoff = [{ origin: 'market' }];
  const errors = [];
  CL.story.validate(C, (e) => errors.push(e));
  assert.ok(errors.some((e) => /origin scout handoff: origin effect is hideout or handoff/.test(e)), errors.join(' | '));
});
