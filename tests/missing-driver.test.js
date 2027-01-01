// P17-06: the Missing Driver, told clearly. The words kept short and true to the company, the giver who comes
// to you, the people beside you, the ride's three places, the gift, the scene before the result, the steps.
// Real input on a desktop and a phone: tests/browser/opening-play.spec.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const { newCampaign } = require('../scripts/simulate-campaign');
const { takeTask, meetWitness, hearDriver } = require('../scripts/play-opening');

const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];
const ORIGINS = ['traveller', 'noble', 'farmhand', 'scout', 'peddler'];
const LIMIT = 25; // words a speech or a card may hold (docs/PHASE-17-PLAN.md §3)
const count = (s) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length;
const plain = (x) => JSON.parse(JSON.stringify(x));

function begin(realm, origin = 'traveller') {
  const env = loadGame({ party: false });
  env.CL.game.newGame = true;
  env.CL.character.begin({ name: 'Edda', gender: 'woman', cloak: 'forest', origin, realm });
  return { ...env, c: env.CL.campaign, t: env.CL.game.town };
}
const run = (CL, seconds, stop = () => CL.game.mode !== 'town') => {
  for (let s = 0; s < seconds && !stop(); s += 0.05) CL.town.update(0.05);
};
/** On the road with three, the robbers not met. */
function road(seed, origin, realm) {
  const env = newCampaign(seed, origin, { realm, plain: false });
  const { CL } = env;
  takeTask(CL);
  meetWitness(CL);
  while (CL.story.enlist(CL.campaign));
  CL.world.leaveSettlement();
  return { ...env, c: CL.campaign };
}
/** Beat the robbers, as the game ends a battle; the result screen or the scene follows. */
function beat(CL, c, win = true) {
  const h = CL.story.castOf(c).hideout;
  Object.assign(c.world, { x: h.x, y: h.y, location: null });
  CL.parties.open(c.parties.find((p) => p.questTag === 'q0_robbers').id);
  CL.parties.attack();
  CL.debugTools.endBattleNow(win);
}

/** Every line a conversation can say to this campaign, by any choice from its opening node (nothing is applied). */
function everyLine(CL, id, c) {
  const tree = CL.content.get('dialogue', id);
  const out = [];
  const seen = new Set();
  const walk = (node) => {
    if (!node || seen.has(node)) return;
    seen.add(node);
    const n = tree.nodes[node];
    const lines = n.text.filter((l) => typeof l === 'string' || CL.story.test(l.if, c)).map((l) => (typeof l === 'string' ? l : l.text));
    out.push(...(n.cycle ? lines : [lines.join(' ')]));
    for (const o of n.options) if (CL.story.test(o.if, c)) walk(o.next);
  };
  walk(CL.story.talk(id, c)?.node);
  return out.map((l) => CL.story.format(l, c));
}

test('thirty starts: everything said on the way to the letter is short, cast, and true of the company', () => {
  for (const [i, realm] of REALMS.entries()) {
    for (const origin of ORIGINS) {
      const who = `${origin} in ${realm}`;
      const { CL } = newCampaign(300 + i, origin, { realm, plain: false });
      const c = CL.campaign;
      const S = CL.story;
      const all = [];
      const hear = (id) => all.push(...everyLine(CL, id, c));
      const cards = () => {
        const st = CL.content.get('quests', 'q0').stages.find((x) => x.id === S.state(c).quests.q0.stage);
        for (const t of [st.guide?.text, st.hold?.text, st.route && S.route(c)?.text]) if (t) all.push(S.format(t, c));
        for (const s of S.firstSteps(c).steps) all.push(s.text, s.where);
      };
      const names = c.roster.map((s) => s.name);
      hear('opening_giver');
      const asked = all.join(' ');
      if (origin === 'farmhand') {
        assert.equal(names.length, 2, who);
        for (const n of names) assert.ok(asked.includes(n), `${who}: ${n} thanked by name`);
        assert.doesNotMatch(asked, /pay them|their fee|two of ours/, `${who}: nobody is hired`);
      } else assert.match(asked, /two of ours\. I will pay them/, who);
      cards();
      takeTask(CL, c);
      hear('opening_giver');
      hear('opening_witness');
      cards();
      meetWitness(CL, c);
      if (origin === 'farmhand') {
        assert.equal(S.state(c).quests.q0.stage, 'q0_mill', `${who}: no hiring`);
        assert.equal(S.firstSteps(c).steps.some((s) => /Enlist/.test(s.text)), false, who);
      } else {
        hear('opening_giver');
        cards();
        while (S.enlist(c));
      }
      hear('opening_giver');
      CL.world.leaveSettlement();
      cards();
      const looks = S.looks(c);
      assert.equal(looks.length, 3, `${who}: three places`);
      all.push(...looks.map((l) => l.text));
      S.emit('battle', { win: true, tag: 'q0_robbers' }, c);
      hear('opening_driver');
      const left = hearDriver(CL, c);
      assert.match(left.at(-1), /Both crowns would kill for this seal/);
      hear('opening_giver');
      assert.deepEqual([S.questStatus(c, 'q0'), S.questStatus(c, 'q1'), c.roster.length], ['done', 'active', 3], who);
      for (const line of all) {
        assert.ok(count(line) <= LIMIT, `${who}: ${count(line)} words: ${line}`);
        assert.doesNotMatch(line, /[{}]|undefined|null|\bNaN\b/, `${who}: ${line}`);
      }
    }
  }
});

test('who rules, and the three places, are as the map has them', () => {
  for (const realm of REALMS) {
    const { CL, c } = road(1, 'traveller', realm);
    const S = CL.story;
    const looks = S.looks(c);
    for (const l of looks) assert.ok(l.text.includes(l.spot.name), `${realm}: ${l.text} shows ${l.spot.name}`);
    const [home, border, rival] = looks.map((l) => CL.content.get('settlements', l.spot.id));
    assert.deepEqual([home.ownerFaction, border.ownerFaction], [realm, realm]);
    assert.notEqual(rival.ownerFaction, realm, `${realm}: the other crown`);
    const word = (w) => S.format(w, c);
    assert.ok(looks[0].text.includes(word('{cast:home.lord}')), `${realm}: ${looks[0].text}`);
    assert.ok(looks[1].text.includes(word('{cast:border.lord}')), `${realm}: ${looks[1].text}`);
    const rules = word('{opening:rules}');
    assert.ok(rules.includes(word('{cast:start.lord}')), `${realm}: ${rules}`);
    assert.ok(rules.includes(word('{cast:home.lord}')), `${realm}: ${rules}`);
  }
});

test('the giver comes to you and speaks by themselves, in every kingdom; walk about, and they still find you', () => {
  for (const realm of REALMS) {
    const { CL, t } = begin(realm);
    assert.equal(t.comer.role, 'giver');
    run(CL, 10);
    assert.equal(CL.game.mode, 'talk', realm);
    assert.equal(CL.game.talk.npc.dialogue, 'opening_giver');
    // Left at once: nobody follows you about; the giver goes back to the spot and can be asked.
    CL.town.backToPlace();
    assert.equal(CL.game.town.comer, null);
    run(CL, 20, () => false);
    const g = CL.game.town.npcs.find((n) => n.dialogue === 'opening_giver');
    assert.ok(Math.hypot(g.x - g.home.x, g.y - g.home.y) < 8, `${realm}: back in place`);
    assert.equal(CL.game.mode, 'town');
  }
});

test('the company stands beside you on the green: neighbours from the start, the witness when met, the volunteers as they join', () => {
  const beside = (CL) => Array.from(CL.game.town.company, (n) => n.name);
  const a = begin('ostrand', 'farmhand');
  assert.deepEqual(beside(a.CL), Array.from(a.c.roster, (s) => s.name));
  assert.equal(beside(a.CL).length, 2);
  takeTask(a.CL);
  meetWitness(a.CL);
  a.CL.town.refresh();
  assert.equal(beside(a.CL).length, 3);
  const b = begin('ostrand', 'noble');
  assert.deepEqual(beside(b.CL), []);
  takeTask(b.CL);
  meetWitness(b.CL);
  b.CL.town.refresh();
  assert.deepEqual(beside(b.CL), [b.CL.story.person('witness', b.c).name]);
  const v = b.CL.game.town.npcs.find((n) => n.action === 'volunteer');
  b.CL.story.enlist(b.c, v);
  b.CL.town.refresh();
  assert.ok(beside(b.CL).includes(v.name));
  assert.equal(b.CL.game.town.npcs.some((n) => n.name === v.name), false, 'not in two places');
});

test('on the ride the witness points out three places, one at a time, and the ride goes on; not for Just the story', () => {
  const ride = (level) => {
    const { CL, c } = road(3, 'traveller', 'saltreach');
    Object.assign(CL.ui, { showTip: () => {}, hideTip: () => {} });
    CL.settings.set('tips', 'all');
    if (level === 'story') CL.story.leaveGuide(c);
    CL.game.mode = 'map';
    const h = CL.story.castOf(c).hideout;
    CL.game.travel = { type: 'point', x: h.x, y: h.y };
    const rt = CL.story.route(c);
    assert.equal(CL.tips.lookAround(), false, 'not at the gate');
    Object.assign(c.world, { x: rt.from.x + (rt.to.x - rt.from.x) * 0.4, y: rt.from.y + (rt.to.y - rt.from.y) * 0.4 });
    return { CL, c };
  };
  const { CL, c } = ride();
  const was = CL.game.travel;
  const want = CL.story.looks(c);
  assert.equal(CL.tips.lookAround(), true);
  assert.equal(CL.game.travel, null, 'the company halts');
  for (const w of want) {
    assert.equal(CL.tips.showing().text, w.text);
    assert.equal(CL.mapView.shown().x, w.spot.x);
    CL.tips.dismiss();
  }
  assert.equal(CL.tips.looking(), null);
  assert.equal(CL.mapView.shown(), null);
  assert.equal(CL.game.travel, was, 'and rides on');
  assert.equal(CL.tips.lookAround(), false, 'once');
  assert.ok(c.story.guide.done.includes('look'));
  assert.equal(ride('story').CL.tips.lookAround(), false, 'nothing for Just the story');
});

test('the fight won: the driver speaks before the result, the gift is the armour won, once; a loss changes nothing', () => {
  for (const [i, origin] of ORIGINS.entries()) {
    const { CL, c } = road(20 + i, origin, 'hrothmark');
    const talks = [];
    CL.ui.talkTo = (id) => {
      talks.push(id);
      CL.game.mode = 'talk';
    };
    beat(CL, c, false);
    assert.deepEqual([talks.length, CL.game.mode, CL.game.result.gift], [0, 'result', undefined], 'lost: the result alone');
    CL.world.returnToMap();
    assert.equal(CL.story.state(c).quests.q0.stage, 'q0_mill', 'and the robbers still wait');
    const worn = { ...c.equipment };
    beat(CL, c, true);
    assert.deepEqual([talks.join(), CL.game.mode, CL.game.resultNext], ['opening_driver', 'talk', true]);
    const r = CL.game.result;
    assert.ok(['leather_cap', 'gloves', 'boots'].includes(r.gift), `${origin}: ${r.gift}`);
    assert.equal(Object.keys(r.loot).some((id) => CL.content.table('items')[id]?.slot), false, 'the gift is the gear of the fight');
    assert.equal(CL.story.skipOpening(c), false, 'no skip in between');
    hearDriver(CL, c);
    const slot = CL.content.get('items', r.gift).slot;
    assert.equal(worn[slot] || null, null, 'an empty place');
    assert.equal(c.equipment[slot], r.gift, 'worn');
    CL.town.backToPlace();
    assert.deepEqual([CL.game.mode, CL.game.resultNext], ['result', false]);
  }
  const { CL, c } = road(30, 'scout', 'valedorn');
  beat(CL, c, true);
  const gift = CL.game.result.gift;
  hearDriver(CL, c, 'pack');
  assert.equal(c.inventory[gift], 1, 'or kept in the pack');
  assert.equal(Object.values(c.equipment).includes(gift), false);
});

test('eight first steps, each with where it is; the marks kept in the save, and what is unknown is not', () => {
  for (const origin of ['traveller', 'farmhand']) {
    const { CL } = newCampaign(50, origin, { realm: 'aurelian', plain: false });
    let c = CL.campaign;
    const now = () => {
      const s = CL.story.firstSteps(c);
      assert.equal(s.steps.length, 8);
      assert.ok(s.steps.every((x) => x.text && x.where), JSON.stringify(plain(s.steps)));
      return s.steps.find((x) => x.state === 'now').id;
    };
    assert.equal(now(), 'ask');
    takeTask(CL, c);
    assert.equal(now(), 'witness');
    meetWitness(CL, c);
    while (CL.story.enlist(c));
    assert.equal(now(), 'drill');
    CL.story.lessonDone(c, 'drill');
    assert.equal(now(), 'look');
    CL.story.lessonDone(c, 'look');
    c = CL.campaign = CL.save.sanitize(plain(c));
    assert.equal(now(), 'ride', 'after a reload');
    const raw = plain(c);
    raw.story.guide.done.push('moon', 7, null);
    assert.deepEqual(plain(CL.save.sanitize(raw).story.guide), plain(c.story.guide));
  }
});

// ---- P17-17: six kingdoms, six openings ----

/** Each kingdom's small choice: what is kept, in the order the answers stand. */
const CHOICES = { valedorn: ['law', 'run'], aurelian: ['front', 'back'], hrothmark: ['sack', 'all'], vessaro: ['wages', 'lamp'], ostrand: ['cart', 'roof'], saltreach: ['truth', 'kind'] };
/** To the driver's scene with the fight won, the way in chosen where there are two. */
function won(realm, pick, seed = 2) {
  const env = road(seed, 'traveller', realm);
  const { CL, c } = env;
  const at = CL.story.castOf(c).hideout;
  Object.assign(c.world, { x: at.x, y: at.y, location: null });
  if (realm === 'aurelian') CL.drill.goBy(CHOICES.aurelian[pick], c);
  CL.story.emit('battle', { win: true, tag: 'q0_robbers' }, c);
  return env;
}

test('P17-17: twelve small choices: each kept in one flag, spoken of once on the road later, and worth nothing either way', () => {
  for (const realm of REALMS) {
    const gains = [];
    const later = [];
    for (const pick of [0, 1]) {
      const who = `${realm}, ${CHOICES[realm][pick]}`;
      const { CL, c } = won(realm, pick);
      const said = hearDriver(CL, c, 'pack', pick);
      assert.ok(CL.story.test({ flag: 'q0_choice', is: CHOICES[realm][pick] }, c), `${who}: kept`);
      assert.ok(said.length >= 3, who);
      gains.push(JSON.stringify([c.gold, c.renown, c.inventory, c.equipment, c.roster.map((x) => [x.name, x.woundedUntil]), c.character.xp]));
      const hail = CL.story.talk('road_driver', c);
      assert.equal(hail.node, 'hail', who);
      const v = CL.story.choose(hail, 0);
      assert.equal(v.node, 'news', who);
      later.push(v.text);
      assert.equal(CL.story.choose(v, 0).node, 'meet', who);
      assert.match(CL.story.view('road_driver', 'meet', c).text, /^I hear/, who);
      for (const line of [...said, hail.text, v.text]) {
        assert.ok(count(line) <= LIMIT, `${who}: ${count(line)} words: ${line}`);
        assert.doesNotMatch(line, /[{}]|undefined|null/, who);
      }
    }
    assert.equal(gains[0], gains[1], `${realm}: neither choice gains or costs`);
    assert.notEqual(later[0], later[1], realm);
  }
});

test('P17-17: the choice outlives a reload at every answer, and with the witness down somebody else speaks', () => {
  for (const realm of REALMS) {
    for (const fell of [false, 'wounded', 'gone']) {
      const { CL } = won(realm, 1);
      let c = CL.campaign;
      const S = CL.story;
      const witness = S.person('witness', c);
      if (fell === 'gone') c.roster.splice(c.roster.findIndex((x) => x.name === witness.name), 1);
      if (fell === 'wounded') c.roster.find((x) => x.name === witness.name).woundedUntil = c.day + 3;
      let v = S.talk('opening_driver', c);
      for (let i = 0; i < 9 && v && !v.options.some((o) => /Put it on/.test(o.text)); i++) {
        if (fell) {
          assert.notEqual(v.who, 'opening_witness', `${realm}: not by one who fell`);
          assert.ok(!v.text.includes(`${witness.short}, give`), realm);
        }
        v = S.choose(v, v.options.at(-1).index);
        const kept = c.story.flags.q0_choice;
        CL.save.write();
        c = CL.campaign = CL.save.load();
        assert.equal(c.story.flags.q0_choice, kept, realm);
        if (kept && realm !== 'valedorn' && realm !== 'aurelian') assert.equal(S.talk('opening_driver', c).node, 'gift', `${realm}: not asked again`);
        if (v) v = S.view('opening_driver', v.node, c);
      }
      assert.equal(v?.node, 'gift', realm);
      assert.equal(c.story.flags.q0_choice, CHOICES[realm][1], realm);
    }
  }
});

test('P17-17: whoever makes no choice hears of none; the first picture has its words in every kingdom', () => {
  const seen = new Set();
  for (const realm of REALMS) {
    const { CL, c } = road(1, 'traveller', realm);
    const v = CL.story.talk('road_driver', c);
    assert.equal(v.node, 'meet', realm);
    assert.match(v.text, /^There you are! A mended cart/, realm);
    assert.equal(CL.story.view('opening_giver', 'ask', c).moment, 'first', realm);
    seen.add(CL.story.format('{opening:picture}', c));
  }
  assert.equal(seen.size, 6);
});

test('P17-17: every kingdom a line is kept for is one the game has', () => {
  const { CL } = loadGame();
  const named = new Set([...JSON.stringify(CL.content.table('dialogue')).matchAll(/"crown":"([^"]*)"/g)].map((m) => m[1]));
  assert.deepEqual([...named].sort(), [...REALMS].sort());
});
