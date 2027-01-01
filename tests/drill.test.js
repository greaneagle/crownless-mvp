// P17-08: the drill on the green and the first fight (js/drill.js): each task waits for its action, nothing
// is spent, a way out at every moment; the yards; one robber, then two; your men wait for the order; a second try.
// Real mouse, keys and touch: tests/browser/opening-play.spec.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const { newCampaign } = require('../scripts/simulate-campaign');
const { takeTask, meetWitness } = require('../scripts/play-opening');

const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];
const plain = (x) => JSON.parse(JSON.stringify(x));

/** On the green with three at your back, the witness ready to teach. */
function ready(realm = 'valedorn', origin = 'traveller', seed = 3) {
  const { CL } = newCampaign(seed, origin, { realm, plain: false });
  const c = CL.campaign;
  takeTask(CL, c);
  meetWitness(CL, c);
  while (CL.story.enlist(c));
  CL.town.enter();
  CL.game.paused = false;
  const said = [];
  CL.ui.message = (m) => said.push(m);
  return { CL, c, g: CL.game, said };
}
const step = (CL, s, each = () => {}) => {
  for (let t = 0; t < s && CL.game.mode === 'battle'; t += 0.02) {
    each();
    CL.game.paused = false;
    CL.combat.update(0.02);
  }
};
/** Do the task that is asked for, as a player would. */
function perform(CL) {
  const g = CL.game;
  const h = g.hero;
  const post = g.drill?.post;
  const k = CL.drill.task(g);
  const go = (x, y) => {
    const d = Math.hypot(x - h.x, y - h.y) || 1;
    g.joystick = { x: (x - h.x) / d, y: (y - h.y) / d };
  };
  g.joystick = { x: 0, y: 0 };
  if (k !== 'guard' && k !== 'parry') g.blockHeld = false;
  if (k === 'walk') go(post.x - 34, post.y);
  if (k === 'strike') {
    if (Math.hypot(post.x - h.x, post.y - h.y) > 38 || !CL.units.inArc(h, post, CL.units.ARC.attack)) go(post.x, post.y);
    else CL.combat.queueAttack();
  }
  const m = g.drill?.master;
  if ((k === 'guard' || k === 'parry') && Math.hypot(m.x - h.x, m.y - h.y) > 1) CL.combat.aim(h, m);
  if (k === 'guard') g.blockHeld = true;
  if (k === 'parry') {
    const s = m.swing;
    const lands = CL.profile.timingOf(m).windup;
    g.blockHeld = Boolean(s && s.t < lands && s.t > lands - 0.03);
  }
  if (k === 'order') CL.combat.order(null, g.drill.given.follow ? 'charge' : 'follow');
}

test('the witness offers the drill once, ready to ride; not for Just the story, nor before three are gathered', () => {
  const { CL, c, g } = ready();
  assert.equal(CL.drill.offer(), 'opening_drill');
  assert.equal(CL.drill.offer(), null, 'once');
  assert.ok(CL.drill.open(), 'but still to be had from the first steps');
  assert.equal(CL.story.firstSteps(c).steps.find((s) => s.state === 'now').id, 'drill');
  CL.world.leaveSettlement();
  assert.equal(CL.story.firstSteps(c).steps.find((s) => s.state === 'now').id, 'look', 'off without it');
  const b = ready();
  b.CL.story.leaveGuide(b.c);
  assert.equal(b.CL.drill.offer(), null);
  const { CL: D } = newCampaign(3, 'traveller', { realm: 'valedorn', plain: false });
  assert.equal(D.drill.offer(), null);
  assert.equal(D.drill.start(), false);
  assert.equal(g.drill || null, null);
});

test('each task waits for its action, in every kingdom; the drill spends nothing and ends on the green', () => {
  for (const [i, realm] of REALMS.entries()) {
    const { CL, c, g } = ready(realm, ['traveller', 'noble', 'farmhand', 'scout', 'peddler'][i % 5], 3 + i);
    const of = (x) => {
      const y = plain(x);
      delete y.story.guide;
      return y;
    };
    const before = of(c);
    assert.ok(CL.drill.start(), realm);
    const tasks = plain(g.drill.tasks);
    step(CL, 12);
    assert.equal(g.drill.i, 0, 'twelve seconds of nothing: still the first');
    const seen = [];
    step(CL, 90, () => {
      const k = CL.drill.task();
      if (k && seen.at(-1) !== k) seen.push(k);
      perform(CL);
    });
    assert.deepEqual(seen, tasks, realm);
    assert.equal(g.mode, 'town', realm);
    assert.equal(g.drill, null);
    assert.equal(g.battleMap, g.town.hub);
    assert.deepEqual(of(c), before, `${realm}: no health, time, skill, gold or random stream spent`);
    const done = c.story.guide.done;
    for (const k of ['move', 'attack', 'order', 'drill']) assert.ok(done.includes(k), `${realm}: ${k}`);
    if (tasks.includes('parry')) assert.ok(done.includes('parry') && done.includes('block'), realm);
    assert.equal(CL.drill.open(), false, 'over');
  }
});

/** P17-37: a tap (or a mouse's click) at a place on the field. */
const tapAt = (CL, x, y, mouse = false) => {
  const s = CL.camera.toScreen(CL.game, x, y);
  return CL.drill.tap(CL.game, s.x, s.y, mouse);
};

test('P17-37: one tap on the post walks there, passes the lesson and leaves you facing it, in reach, in every kingdom', () => {
  for (const realm of REALMS) {
    const { CL, g } = ready(realm);
    CL.drill.start();
    assert.ok(tapAt(CL, g.drill.post.x, g.drill.post.y - 15, true), realm);
    step(CL, 4, () => CL.drill.task() === 'strike' && assert.equal(g.drill.walkTo, null));
    assert.equal(CL.drill.task(), 'strike', realm);
    CL.combat.queueAttack();
    step(CL, 1.5);
    assert.ok(g.drill.struck > 0, `${realm}: one blow lands from there`);
    assert.equal(tapAt(CL, g.hero.x - 60, g.hero.y, true), false, 'a click strikes from now on');
    assert.ok(tapAt(CL, g.hero.x - 60, g.hero.y), 'a finger still walks');
  }
});

test('P17-37: a tapped walk goes round the post and the people, and stops at a key, a strike or a block', () => {
  const { CL, g } = ready();
  CL.drill.start();
  const { post, master } = g.drill;
  CL.drill.pass();
  step(CL, 0.1);
  Object.assign(g.hero, { x: post.x - 60, y: post.y });
  assert.ok(tapAt(CL, post.x + 60, post.y));
  step(CL, 4);
  assert.ok(Math.hypot(g.hero.x - post.x - 60, g.hero.y - post.y) < 8, 'the other side of it');
  const [mx, my] = [master.x, master.y];
  assert.ok(tapAt(CL, post.x - 130, post.y - 66));
  step(CL, 5);
  assert.ok(Math.hypot(g.hero.x - post.x + 130, g.hero.y - post.y + 66) < 8, 'past the witness');
  assert.ok(Math.hypot(master.x - mx, master.y - my) < 2, 'who was not pushed aside');
  for (const stop of [() => (g.joystick = { x: 1, y: 0 }), () => CL.combat.queueAttack(), () => (g.blockHeld = true)]) {
    g.joystick = { x: 0, y: 0 };
    g.blockHeld = false;
    step(CL, 1.2);
    assert.ok(tapAt(CL, post.x - 60, post.y + 60));
    step(CL, 0.02);
    assert.ok(g.drill.walkTo);
    stop();
    step(CL, 0.02);
    assert.equal(g.drill.walkTo, null);
    Object.assign(g.hero, { x: post.x - 130, y: post.y });
  }
});

test('P17-37: no tap to walk in a real battle, and none is left over from the drill', () => {
  const { CL, g } = atYard('valedorn');
  CL.parties.attack();
  const at = [g.hero.x, g.hero.y];
  assert.equal(tapAt(CL, at[0] + 80, at[1]), false);
  assert.equal(tapAt(CL, at[0] + 80, at[1], true), false);
  step(CL, 1);
  assert.deepEqual([g.hero.x, g.hero.y, g.drill || null], [...at, null]);
});

test('three parries missed and it goes on, the lesson not marked; nobody is hurt', () => {
  const { CL, c, g, said } = ready();
  CL.drill.start();
  const hp = g.hero.hp;
  step(CL, 90, () => {
    if (CL.drill.task() === 'parry') {
      g.joystick = { x: 0, y: 0 };
      g.blockHeld = true;
      assert.ok(g.hero.hp === hp);
    } else perform(CL);
  });
  assert.equal(g.mode, 'town');
  assert.equal(c.story.guide.done.includes('parry'), false);
  assert.ok(said.some((m) => /takes practice/.test(m)));
});

test('Not now passes one task; I know this ends it at once; nothing in hand that guards: no guard, no parry', () => {
  const { CL, c, g } = ready();
  CL.drill.start();
  CL.drill.pass();
  step(CL, 0.1);
  assert.equal(CL.drill.task(), 'strike');
  assert.equal(c.story.guide.done.includes('move'), false);
  CL.party.endBattle(false);
  assert.deepEqual([g.mode, g.drill, c.story.guide.done.includes('drill')], ['town', null, true]);
  assert.equal(c.encounter?.open || false, false, 'no encounter opened');
  const b = ready('ostrand');
  const real = b.CL.combat.startBattle;
  b.CL.combat.startBattle = (...a) => {
    real(...a);
    Object.assign(b.g.hero, { guardKind: 'none', canBlock: false });
  };
  b.CL.drill.start();
  assert.deepEqual(plain(b.g.drill.tasks), ['walk', 'strike', 'order']);
});

// ---- The first fight ----

/** Before the robbers' yard. */
function atYard(realm, seed = 3, origin = 'traveller') {
  const env = ready(realm, origin, seed);
  const { CL, c } = env;
  CL.world.leaveSettlement();
  const h = CL.story.castOf(c).hideout;
  Object.assign(c.world, { x: h.x, y: h.y, location: null });
  CL.parties.open(c.parties.find((p) => p.questTag === 'q0_robbers').id);
  return env;
}

test('six yards, each its realm’s own: a way through, spawns clear, the door clear, its own words', () => {
  for (const realm of REALMS) {
    const { CL } = atYard(realm);
    const map = CL.arena.forEncounter(CL.parties.current().def);
    assert.equal(map.id, `yard_${realm}`);
    const r = CL.arena.check(map);
    assert.ok(r.ok, `${realm}: ${r.problems}`);
    const { door } = map.spawn;
    const behind = CL.arena.check({ ...map, spawn: { ...map.spawn, enemies: door } });
    assert.ok(behind.ok, `${realm}, the door: ${behind.problems}`);
    assert.equal(CL.arena.describe(CL.parties.current().def, map), map.land.words);
  }
});

test('one robber outside; when he is beaten two come from the door, the last with a shield, and your men wait for you', () => {
  const { CL, g, said } = atYard('hrothmark');
  CL.parties.attack();
  assert.equal(g.enemies.length, 1);
  step(CL, 2);
  assert.ok(Object.values(g.orders).every((o) => o === 'hold'));
  for (const e of g.enemies) e.hp = 0.01;
  CL.combat.hit(g.enemies[0], 50, g.hero);
  for (let i = 0; i < 300 && g.wave < 2; i++) step(CL, 0.02);
  assert.equal(g.wave, 2);
  const two = g.enemies.filter((e) => e.alive);
  assert.equal(two.length, 2);
  assert.ok(two[1].canBlock && two[1].guardKind === 'shield' && !two[0].canBlock);
  assert.ok(two.every((e) => Math.abs(e.x - 705) < 60), 'by the door');
  assert.ok(g.waiting);
  assert.equal(said.filter((m) => /wait for your order/.test(m)).length, 1, 'said once');
  CL.combat.order(null, 'charge');
  assert.equal(g.waiting, null);
});

test('no order in ten seconds: your men go in by themselves, not before', () => {
  const { CL, g } = atYard('ostrand');
  CL.parties.attack();
  CL.combat.hit(g.enemies[0], 500, g.hero);
  step(CL, 60, () => {
    g.hero.hp = g.hero.maxhp;
    if (g.wave === 2 && g.waiting) assert.ok(g.t - g.waiting.since <= CL.drill.FIGHT.alone + 0.03);
    if (g.wave === 2 && !g.waiting) g.went = true;
  });
  assert.ok(g.went);
});

test('lost once: one robber fewer, and your men can do it instead, with nothing won in the fight', () => {
  const { CL, c } = atYard('valedorn');
  assert.deepEqual([...CL.parties.choices(c, CL.parties.current())], ['attack']);
  assert.equal(CL.parties.leaveIt(), false, 'not at first');
  CL.parties.attack();
  CL.debugTools.endBattleNow(false);
  CL.world.returnToMap();
  const id = c.parties.find((p) => p.questTag === 'q0_robbers').id;
  CL.parties.open(id);
  const e = CL.parties.current();
  assert.deepEqual(plain(e.troops), { looter: 2 });
  assert.deepEqual([...CL.parties.choices(c, e)], ['attack', 'leave_it']);
  const had = [c.gold, c.renown, c.roster.length];
  assert.equal(CL.parties.leaveIt(), true);
  assert.equal(CL.parties.leaveIt(), false, 'once');
  assert.deepEqual([c.gold, c.renown, c.roster.length], had);
  assert.equal(CL.story.state(c).quests.q0.stage, 'q0_free');
  assert.equal(CL.story.scene(c), 'opening_driver');
});

test('prompts only for the lessons not yet done; the fight never asks for a parry', () => {
  const { CL, c, g } = atYard('saltreach');
  for (const k of ['move', 'attack', 'block', 'order']) CL.story.lessonDone(c, k);
  CL.parties.attack();
  assert.deepEqual(plain(g.fightSteps.steps), []);
  assert.equal(CL.tips.STEPS.includes('parry'), false);
});

test('P17-11: the drill again, in any practice yard: with or without soldiers, a drillmaster in the witness’s place, and nothing gained or lost', () => {
  const { newCampaign: make } = require('../scripts/simulate-campaign');
  for (const men of [0, 3, 12]) {
    const { CL } = make(5, 'traveller', { realm: 'valedorn' });
    const c = CL.campaign;
    CL.ui.showTip = () => {};
    c.world.location = null;
    assert.equal(CL.drill.practise(c), false, 'not on the road');
    const s = CL.content.table('settlements').stonebridge;
    Object.assign(c.world, { location: s.id, x: s.mapX, y: s.mapY });
    c.roster = [];
    for (let i = 0; i < men; i++) CL.save.addSoldier(c, 'levy');
    CL.town.enterPlace(s.id);
    const before = JSON.stringify({ ...c, story: { ...c.story, guide: null } });
    assert.equal(CL.drill.practise(c), true);
    const g = CL.game;
    assert.ok(g.allies.length <= CL.drill.YARD.men);
    assert.equal(g.enemies.length, 2, 'the post and the drillmaster');
    assert.equal(CL.tips.showing().title, 'The drillmaster');
    assert.ok(g.drill.tasks.includes('order'), 'an order to give, if only to the drillmaster');
    const seen = [];
    for (let i = 0; i < 12 && g.drill; i++) {
      const k = CL.drill.task(g);
      if (k && seen.at(-1) !== k) seen.push(k);
      CL.drill.pass();
      for (let j = 0; j < 10 && g.drill; j++) CL.combat.update(0.02);
    }
    assert.deepEqual(seen, ['walk', 'strike', ...(seen.includes('guard') ? ['guard', 'parry'] : []), 'order']);
    assert.equal(g.drill, null);
    assert.ok(['settlement', 'town'].includes(g.mode), g.mode);
    assert.equal(JSON.stringify({ ...c, story: { ...c.story, guide: null } }), before, 'the campaign is as it was');
  }
});

// ---- P17-17: one thing of its own in each yard ----

test('the waystation by the back: the same fight the other way round, and its words', () => {
  const at = {};
  for (const way of ['front', 'back']) {
    const { CL, c, g } = atYard('aurelian', 5);
    assert.deepEqual(plain(CL.drill.ways(c).options.map((o) => o[0])), ['front', 'back']);
    CL.drill.goBy(way, c);
    CL.parties.attack(CL.prep.plan('balanced', CL.arena.forEncounter(CL.parties.current().def), {}));
    at[way] = [g.hero, ...g.allies, ...g.enemies].map((u) => [u.x, u.y, u.holdX]);
    at[`${way}Map`] = g.battleMap;
    at[`${way}Face`] = [g.hero.face, ...g.allies.map((a) => a.face), ...g.enemies.map((e) => e.face)];
    step(CL, 0.5);
    for (const e of g.enemies) CL.combat.hit(e, 500, g.hero);
    for (let i = 0; i < 300 && g.wave < 2; i++) step(CL, 0.02);
    const { door } = g.battleMap.spawn;
    for (const e of g.enemies.filter((x) => x.alive)) assert.ok(Math.abs(e.x - (door.x0 + door.x1) / 2) < 60, `${way}: out of the door`);
  }
  at.front.forEach(([x, y], i) => {
    assert.ok(Math.abs(960 - x - at.back[i][0]) < 0.01, 'as far apart');
    assert.equal(y, at.back[i][1]);
  });
  const turned = { left: 'right', right: 'left' };
  assert.deepEqual(plain(at.backFace), plain(at.frontFace.map((f) => turned[f] || f)));
  assert.equal(at.backMap.id, 'yard_aurelian_back');
  const { CL } = atYard('aurelian');
  const r = CL.arena.check(CL.content.table('battle_maps').yard_aurelian_back);
  assert.ok(r.ok, String(r.problems));
  for (const realm of REALMS.filter((x) => x !== 'aurelian')) assert.equal(atYard(realm).CL.drill.ways(), null, realm);
});

test('the chapel: the water creeps, never to the middle, and the next fight begins with it low', () => {
  const { CL, g } = atYard('vessaro');
  const own = CL.content.table('battle_maps').yard_vessaro;
  const first = JSON.stringify([own.slow, own.ground.pools]);
  CL.parties.attack();
  const top = () => g.battleMap.slow[0].y - g.battleMap.slow[0].ry;
  const before = top();
  step(CL, 80, () => {
    g.hero.hp = g.hero.maxhp;
    for (const e of g.enemies) e.hp = e.maxhp;
    for (const a of g.allies) a.hp = a.maxhp;
  });
  assert.ok(top() < before - 30, 'it rose');
  assert.ok(top() > own.spawn.hero.y + 40, `never to the middle (${top()})`);
  const [s, p] = [g.battleMap.slow[0], g.battleMap.ground.pools[0]];
  assert.deepEqual([s.x, s.y, s.rx, s.ry], [p.x, p.y, p.rx, p.ry], 'what slows is what is drawn');
  assert.equal(JSON.stringify([own.slow, own.ground.pools]), first);
});

test('deep snow and salt pans slow you and them alike, clear of where anyone starts; the roof’s four shields hurt nobody', () => {
  for (const realm of ['hrothmark', 'saltreach', 'vessaro']) {
    const { CL, g } = atYard(realm);
    CL.parties.attack();
    const { slow, spawn } = g.battleMap;
    const starts = [g.hero, ...g.allies, ...g.enemies, { x: (spawn.door.x0 + spawn.door.x1) / 2, y: spawn.door.y0 }];
    for (const z of slow) for (const u of starts) assert.ok(!CL.units.inZone(z, u.x, u.y), `${realm}: a clear start`);
  }
  const { CL, g } = atYard('ostrand');
  CL.parties.attack();
  const hp = g.enemies.map((e) => e.hp);
  for (const e of g.enemies) Object.assign(e, { speed: 0, damage: 0 });
  for (const a of g.allies) a.damage = 0;
  const random = JSON.stringify(g.rng ?? null);
  for (let t = 0; t < 30; t += 0.5) {
    g.t = t;
    CL.drill.tick(g);
  }
  assert.equal(g.roof.thrown.length, CL.drill.ROOF.shields);
  assert.deepEqual(g.enemies.map((e) => e.hp), hp);
  assert.equal(JSON.stringify(g.rng ?? null), random);
});
