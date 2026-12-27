// P17-05: a village to begin in. The six villages a game can start in share one plan: a green with the
// opening's three spots, its people and a gate; the menu is one tap away and the only way in afterwards.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];
function begin(realm, origin = 'traveller', extra = {}) {
  const env = loadGame({ party: false });
  env.CL.game.newGame = true;
  env.CL.character.begin({ name: 'Edda', gender: 'woman', cloak: 'forest', origin, realm, ...extra });
  return { ...env, c: env.CL.campaign, t: env.CL.game.town, hub: env.CL.town.hubFor(env.CL.campaign.world.location) };
}
const run = (CL, seconds, stop = () => CL.game.mode !== 'town') => {
  for (let s = 0; s < seconds && !stop(); s += 0.05) CL.town.update(0.05);
};
const tapOn = (CL, id) => {
  const n = CL.game.town.npcs.find((x) => x.id === id);
  assert.ok(n, `${id} is there`);
  CL.town.tap(n.x, n.y - 16);
  run(CL, 20);
  assert.equal(CL.game.mode, 'talk', `walked to ${id}`);
  assert.equal(CL.game.talk.npc.id, id);
};
/** Answer the giver until the talk is over. */
const answer = (CL) => {
  for (let conv = CL.game.talk.conv; conv; conv = CL.story.choose(conv, conv.options[0].index));
  CL.town.backToPlace();
};
/** The task taken from the giver, and the witness met. */
const taken = (CL) => {
  for (const id of ['opening_giver', 'opening_witness']) {
    tapOn(CL, id);
    answer(CL);
  }
};
const leave = (CL) => {
  const z = CL.game.town.hub.exitZone;
  CL.town.tap(z.x + z.w / 2, z.y + z.h / 2);
  run(CL, 20, () => CL.game.mode !== 'town' || !CL.game.town.walkTo);
  run(CL, 1);
};

/** Every 8 px cell a walker can stand on from (x, y). */
function reach(CL, hub, from) {
  CL.game.battleMap = hub;
  const S = 8;
  const B = CL.units.BOUNDS;
  const snap = (v) => Math.round(v / S) * S;
  const cells = [[snap(from.x), snap(from.y)]];
  const seen = new Set([String(cells[0])]);
  for (let i = 0; i < cells.length; i++) {
    for (const [dx, dy] of [[S, 0], [-S, 0], [0, S], [0, -S]]) {
      const p = [cells[i][0] + dx, cells[i][1] + dy];
      if (p[0] < B.minX || p[0] > B.maxX || p[1] < B.minY || p[1] > B.maxY || seen.has(String(p)) || CL.units.blocked(...p)) continue;
      seen.add(String(p));
      cells.push(p);
    }
  }
  return cells;
}

test('in every kingdom the game begins on its village’s green, near the giver, with the menu a tap away', () => {
  for (const realm of REALMS) {
    const { CL, c, t, hub } = begin(realm);
    assert.equal(CL.game.mode, 'town', realm);
    assert.equal(hub.village, true);
    assert.deepEqual([t.hero.x, t.hero.y], [hub.begin.x, hub.begin.y]);
    assert.ok(t.npcs.some((n) => n.dialogue === 'opening_giver' && n.x === hub.places.giver.x), `${realm}: the giver in their spot`);
    assert.ok(t.npcs.some((n) => n.id === 'opening_witness'), `${realm}: the witness by the cart`);
    assert.equal(t.npcs.filter((n) => hub.npcs.some((x) => x.id === n.id)).length, 4);
    assert.equal(t.npcs.filter((n) => n.action === 'volunteer').length, 0, 'nobody offers before the ask');
    CL.game.placeMode = 'settlement'; // Village menu
    CL.town.backToPlace();
    assert.equal(CL.game.mode, 'settlement');
    assert.equal(c.world.location, hub.settlement);
  }
});

test('every spot, person and the gate can be reached, clear of the controls and of each other; the drill’s patch is open', () => {
  const CORNERS = [{ x0: 0, x1: 200, y0: 380, y1: 540 }, { x0: 630, x1: 960, y0: 380, y1: 540 }, { x0: 0, x1: 960, y0: 0, y1: 95 }];
  for (const realm of REALMS) {
    const { CL, hub } = begin(realm);
    const cells = reach(CL, hub, hub.begin);
    const near = (p, d) => cells.some(([x, y]) => Math.hypot(x - p.x, y - p.y) <= d);
    const people = [hub.places.giver, hub.places.witness, ...hub.spots, ...hub.volunteers, ...hub.npcs];
    for (const [i, p] of people.entries()) {
      assert.ok(near(p, CL.town.TALK_RANGE - 6), `${realm}: ${p.x},${p.y} in reach`);
      assert.equal(CL.units.blocked(p.x, p.y), false, `${realm}: ${p.x},${p.y} in a wall`);
      assert.ok(!CORNERS.some((k) => p.x >= k.x0 && p.x <= k.x1 && p.y - 16 >= k.y0 && p.y - 16 <= k.y1), `${realm}: ${p.x},${p.y} under a control`);
      for (const q of people.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 48, `${realm}: ${p.x},${p.y} too near ${q.x},${q.y} to tap`);
    }
    const z = hub.exitZone;
    assert.ok(cells.some(([x, y]) => x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h), `${realm}: the gate`);
    const d = hub.places.drill;
    for (let a = 0; a < 16; a++) for (const r of [0, d.r / 2, d.r]) assert.equal(CL.units.blocked(d.x + Math.cos((a * Math.PI) / 8) * r, d.y + Math.sin((a * Math.PI) / 8) * r), false, `${realm}: the drill's patch is open`);
    for (const p of people) assert.ok(Math.hypot(p.x - d.x, p.y - d.y) > d.r, `${realm}: nobody stands in the drill`);
  }
});

test('the opening played on the green: the ask, two volunteers by name, and out by the gate', () => {
  for (const realm of REALMS) {
    const { CL, c, t, hub } = begin(realm);
    assert.equal(CL.town.pointAt('@giver').npc.dialogue, 'opening_giver');
    run(CL, 10); // P17-06: the giver comes over; not now
    assert.equal(CL.game.talk.npc.id, 'opening_giver');
    CL.town.backToPlace();
    leave(CL);
    assert.equal(CL.game.mode, 'town', `${realm}: held`);
    assert.deepEqual([t.hero.x, t.hero.y], [hub.spawn.x, hub.spawn.y], 'back from the gate');
    tapOn(CL, 'opening_witness');
    assert.match(CL.game.talk.conv.text, /Talk to (him|her|them) first/);
    CL.town.backToPlace();
    tapOn(CL, 'opening_giver');
    answer(CL);
    assert.equal(CL.town.pointAt('@witness').npc.dialogue, 'opening_witness');
    tapOn(CL, 'opening_witness');
    answer(CL);
    assert.equal(CL.game.town.npcs.some((n) => n.id === 'opening_witness'), false, 'the witness rides with you');
    const offered = CL.game.town.npcs.filter((n) => n.action === 'volunteer');
    assert.equal(offered.length, 2, realm);
    assert.equal(CL.town.pointAt('#volunteersBtn').npc.id, offered[0].id);
    for (const v of offered) {
      tapOn(CL, v.id);
      assert.equal(CL.story.enlist(c, CL.game.talk.npc), true);
      CL.town.backToPlace();
      assert.equal(CL.game.town.npcs.some((n) => n.id === v.id), false, `${v.name} joined`);
    }
    assert.deepEqual(Array.from(c.roster.slice(1), (s) => s.name), Array.from(offered, (v) => v.name));
    assert.equal(CL.story.state(c).quests.q0.stage, 'q0_mill');
    const z = hub.exitZone;
    assert.deepEqual({ ...CL.town.pointAt('@hideout') }, { x: z.x + z.w / 2, y: z.y + z.h / 2 }, 'the gate is the way');
    leave(CL);
    assert.equal(CL.game.mode, 'map', realm);
  }
});

test('one enlisted from the menu leaves one on the green; the Farmhand, who brings two, meets none', () => {
  const a = begin('valedorn');
  taken(a.CL);
  a.CL.story.enlist(a.c);
  a.CL.town.refresh();
  assert.equal(a.CL.game.town.npcs.filter((n) => n.action === 'volunteer').length, 1);
  const b = begin('valedorn', 'farmhand');
  taken(b.CL);
  assert.equal(b.CL.game.town.npcs.filter((n) => n.action === 'volunteer').length, 0);
  assert.equal(b.CL.story.state(b.c).quests.q0.stage, 'q0_mill');
});

test('after the opening the village opens on its menu, and can still be walked; a skip empties the green of its cast', () => {
  const skipped = begin('valedorn', 'scout', { skip: true });
  assert.equal(skipped.CL.game.mode, 'settlement', 'skipped at creation: the menu');
  const { CL, c } = begin('ostrand');
  assert.equal(CL.story.skipOpening(c), true);
  CL.town.refresh();
  assert.equal(CL.game.town.npcs.some((n) => n.id === 'opening_witness' || n.action === 'volunteer'), false);
  leave(CL);
  assert.equal(CL.game.mode, 'map');
  c.world.location = 'fenwick';
  CL.town.enterPlace();
  assert.equal(CL.game.mode, 'settlement');
  assert.equal(CL.town.enter(), true, 'Walk the green');
  assert.equal(CL.game.town.hero.x, CL.town.hubFor('fenwick').spawn.x, 'in by the gate');
});

test('a raided village has only its menu until it recovers, also while the opening is played', () => {
  const { CL, c } = begin('valedorn');
  c.holdings.oakford.raided = Math.floor(c.day);
  assert.equal(CL.town.streetsOf('oakford'), null);
  CL.town.enterPlace();
  assert.equal(CL.game.mode, 'settlement');
  c.day += CL.armies.RULES.raid.days + 1;
  CL.town.enterPlace();
  assert.equal(CL.game.mode, 'town');
});

test('neighbours name whoever holds the village now', () => {
  const { CL, c } = begin('valedorn');
  const n = CL.game.town.npcs.find((x) => x.lines[0].includes('{lord}'));
  CL.town.open(n);
  assert.ok(CL.game.talk.line.includes(CL.realm.titled(CL.realm.holderOf('oakford', c), c)), CL.game.talk.line);
});

test('P17-05: every woman on a green is drawn as one: the giver, the witness and the neighbours', () => {
  for (const realm of REALMS) {
    const { CL, t } = begin(realm);
    const women = t.npcs.filter((n) => n.gender === 'female');
    assert.ok(women.some((n) => n.id === 'opening_giver'), `${realm}: the giver`);
    for (const n of women) assert.equal(n.role, 'townswoman', `${realm}: ${n.name}`);
    assert.equal(CL.story.person('giver').he, 'she');
  }
});
