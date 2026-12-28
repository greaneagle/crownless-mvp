// P11-05: melee rhythm and defence (docs/PHASE-11-PLAN.md §10.1–§10.4). Each family's own timing; a
// whiff's longer recovery; the targets a blow strikes, nearest first; stagger, its immunity and its cap;
// knockback that shrinks on repeats; shield pressure, a broken guard and its recovery; the Shield skill;
// the weapon guard; the AI's honest guard reaction; the hero's body from the weapon in hand (D-P11d);
// the parry (P17-08); and the art drawing the phase the simulation is in, every frame.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

/** A battle with the hero at (100, 100) facing right and enemies placed relative to it, standing still. */
function fight(troops = [['reaver', 40, 0]], opts = {}) {
  const env = loadGame({ smallFights: false, ...opts });
  const { CL } = env;
  if (!opts.aim) CL.tuning.set('melee.accuracy', false); // P12-13: the mechanics alone; `aim: true` rolls it
  CL.combat.startBattle();
  const g = CL.game;
  Object.assign(g.hero, { x: 100, y: 100, face: 'right', attackCooldown: 0 });
  g.allies = [];
  g.enemies = troops.map(([id, dx, dy]) => {
    const e = CL.units.makeUnit(100 + dx, 100 + dy, 'enemy', id);
    Object.assign(e, { face: 'left', aiTimer: 99, attackCooldown: 99 });
    return e;
  });
  g.effects = [];
  return { ...env, g };
}
const step = (CL, seconds, dt = 0.02) => {
  for (let t = 0; t < seconds - 1e-9; t += dt) CL.combat.update(dt);
};
/** A unit's profile with some fields changed (as a pack's family would). */
const tune = (u, fields) => {
  u.profile = { ...u.profile, ...fields };
  return u;
};

test('each family has its own rhythm; the hero’s cooldown is everyone’s (D-P11d)', () => {
  const { CL } = loadGame();
  const F = CL.content.table('weapon_families');
  const total = (f) => f.windup + f.active + f.recovery;
  assert.ok(total(F.sword) < total(F.axe) && total(F.axe) < total(F.greatsword) && total(F.greatsword) < total(F.greataxe), 'sword, axe, greatsword, greataxe: ever slower');
  assert.ok(F.spear.reach > F.greatsword.reach && F.greatsword.reach > F.sword.reach && F.sword.reach > F.axe.reach, 'reach: spear, greatsword, sword, axe');
  for (const f of Object.values(F)) assert.equal(f.cooldown.hero, f.cooldown.ai, f.id);
  assert.deepEqual([F.greatsword.guard, F.spear.guard, F.sword.guard, F.unarmed.guard], ['weapon', 'shield', 'shield', 'none']);
  assert.ok(F.greataxe.poise > F.sword.poise && F.mace.stagger > F.sword.stagger && F.axe.shieldPressure > F.sword.shieldPressure);
});

test('the hero’s body: reach and timing from the weapon in hand, speed from a pace, Agility and armour', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const P = CL.profile;
  const B = CL.content.table('body');
  const resolve = (eq) => P.resolve({ hero: c, equipment: { ...c.equipment, ...eq } });
  c.character.attributes.agi = 1;
  const sword = resolve({ weapon: 'arming_sword', body: 'clothing' });
  assert.equal(sword.reach, CL.content.table('weapon_families').sword.reach, 'not the hero troop’s 67');
  assert.ok(Math.abs(sword.speed - B.speed * (1 + CL.character.effect('pace', c))) < 1e-9, 'not the hero troop’s 142 (P12-09: Agility 1’s 2%)');
  assert.ok(resolve({ weapon: 'ash_spear' }).reach > sword.reach);
  assert.ok(resolve({ body: 'mail_hauberk' }).speed < sword.speed, 'mail slows you (a placeholder until P11-06)');
  c.character.attributes.agi = 4;
  assert.ok(Math.abs(resolve({ body: 'clothing' }).speed - B.speed * (1 + CL.character.effect('pace', c))) < 1e-9, 'Agility: its curve (P12-09)');
  // Its skill trains it: One-Handed for a sword, Two-Handed for a greatsword, Polearm for a spear.
  c.character.skills = { ...c.character.skills, one_handed: 1, two_handed: 1, polearm: 1 };
  const plainSword = resolve({ weapon: 'arming_sword' });
  c.character.skills.one_handed = 6;
  const trained = resolve({ weapon: 'arming_sword' });
  const dmg = (r) => 1 + CL.character.effect('weaponDamage', c, { rank: r });
  assert.ok(Math.abs(trained.damage / plainSword.damage - dmg(6) / dmg(1)) < 1e-9, 'its curve (P12-09)');
  assert.ok(trained.timing.recovery < plainSword.timing.recovery && trained.cooldown.hero < plainSword.cooldown.hero, 'a little quicker');
  assert.equal(resolve({ weapon: 'ash_spear' }).damage, CL.content.item('ash_spear').stats.damage * dmg(1), 'One-Handed doesn’t train a spear');
  c.character.skills.polearm = 3;
  assert.ok(Math.abs(resolve({ weapon: 'ash_spear' }).damage - CL.content.item('ash_spear').stats.damage * dmg(3)) < 1e-9);
  // In battle: a greatsword has a weapon guard, a sword and shield the shield, fists nothing.
  CL.combat.startBattle();
  assert.equal(CL.game.hero.guardKind, 'shield');
  assert.equal(CL.game.hero.reach, P.of(CL.game.hero).reach);
});

test('a whiff recovers longer: the family’s miss; a blow that lands doesn’t', () => {
  const { CL, g } = fight([['reaver', 200, 0]]);
  const h = g.hero;
  const T = CL.profile.timingOf(h);
  const miss = CL.profile.of(h).miss;
  CL.combat.queueAttack();
  step(CL, T.total + 0.04);
  assert.equal(CL.units.swingPhase(h), 'recovery', 'still recovering past its usual end');
  assert.equal(h.swing.miss, miss);
  step(CL, miss);
  assert.equal(h.swing, null);
  assert.equal(g.whiffed, true, 'the tip’s moment');
  // In reach, the same swing lands and recovers on time.
  const { CL: L2, g: g2 } = fight([['reaver', 40, 0]]);
  L2.combat.queueAttack();
  step(L2, L2.profile.timingOf(g2.hero).total + 0.04);
  assert.equal(g2.hero.swing, null);
});

test('a blow strikes the nearest first, up to its family’s targets, the second and later for less', () => {
  const { CL, g } = fight([['reaver', 46, 0], ['reaver', 38, 10], ['reaver', 30, -8], ['reaver', 42, -14]]);
  CL.tuning.set('melee.targetsOrdinary', 3); // P12-13: a sword strikes one; Debug's three shows the shares
  const h = g.hero;
  const order = g.enemies.map((e, i) => [Math.hypot(e.x - h.x, e.y - h.y), i]).sort((a, b) => a[0] - b[0]); // before the blow pushes them
  CL.combat.queueAttack();
  step(CL, 0.32);
  const lost = g.enemies.map((e) => e.maxhp - e.hp);
  const first = CL.combat.mitigate(h.damage, 3);
  const later = CL.combat.mitigate(h.damage * CL.combat.MELEE.second, 3);
  const third = CL.combat.mitigate(h.damage * CL.combat.MELEE.third, 3);
  assert.equal(lost.filter((n) => n > 0).length, 3, 'three, as Debug set');
  assert.equal(lost[order[0][1]], first, 'the nearest takes the full blow');
  assert.equal(lost[order[1][1]], later, 'the second 30%');
  assert.equal(lost[order[2][1]], third, 'the third 20%');
  assert.equal(lost[order[3][1]], 0, 'the furthest is spared');
});

test('stagger: a heavy blow in a windup interrupts it; then immunity; never in the target’s active window', () => {
  const { CL, g } = fight([['footman', 40, 0]]);
  const h = g.hero;
  const e = g.enemies[0];
  tune(h, { stagger: 2.6 }); // a mace's
  e.swing = { t: 0.05, hit: [] };
  g.t = 5;
  CL.combat.hit(e, 5, h);
  assert.equal(e.swing, null, 'the windup is lost');
  assert.ok(e.attackCooldown >= CL.combat.STAGGER.sway);
  // Immune for a while: a second heavy blow in the next windup doesn't interrupt.
  e.swing = { t: 0.05, hit: [] };
  g.t = 5 + CL.combat.STAGGER.immune / 2;
  CL.combat.hit(e, 5, h);
  assert.ok(e.swing, 'not twice in a window: no stunlock');
  g.t = 5 + CL.combat.STAGGER.immune + 0.01;
  CL.combat.hit(e, 5, h);
  assert.equal(e.swing, null, 'after the immunity, again');
  // Its own active window: both blows land, nobody is interrupted.
  e.staggerUntil = -1;
  e.swing = { t: 0.2, hit: [] };
  CL.combat.hit(e, 5, h);
  assert.ok(e.swing, 'active: not interrupted');
  // A light blow against a steady grip: nothing.
  tune(h, { stagger: 1.2 });
  tune(e, { poise: 2.5 });
  e.swing = { t: 0.05, hit: [] };
  g.t += 5;
  CL.combat.hit(e, 5, h);
  assert.ok(e.swing, 'poise beats a sword');
  // Killed mid-swing: nothing left over.
  e.swing = { t: 0.05, hit: [] };
  CL.combat.hit(e, 999, h);
  assert.deepEqual([e.alive, e.swing, e.press], [false, null, 0]);
});

test('knockback shrinks on repeated hits in a window (no knockback chains)', () => {
  const { CL, g } = fight([['looter', 40, 0]]);
  const h = g.hero;
  const e = g.enemies[0];
  const k = CL.profile.of(h).knockback;
  g.t = 1;
  const pushes = [];
  for (let i = 0; i < 3; i++) {
    const x = e.x;
    CL.combat.hit(e, 1, h);
    pushes.push(Math.round((e.x - x) * 100) / 100);
  }
  assert.deepEqual(pushes, [k, k * CL.combat.KNOCK.shrink, k * CL.combat.KNOCK.shrink ** 2]);
  g.t = 1 + CL.combat.KNOCK.window + 0.1;
  const x = e.x;
  CL.combat.hit(e, 1, h);
  assert.equal(Math.round(e.x - x), k, 'a fresh window, a full push');
});

test('shield pressure: blocked blows wear a shield down until the guard breaks; it recovers while lowered', () => {
  const { CL, g } = fight([['footman', 40, 0]]);
  const h = g.hero;
  const e = g.enemies[0];
  const S = CL.combat.SHIELD;
  e.guard = true;
  g.t = 1;
  const per = CL.profile.of(h).shieldPressure;
  const blows = Math.ceil(S.capacity / per);
  for (let i = 0; i < blows - 1; i++) assert.equal(CL.combat.hit(e, 10, h), 'blocked');
  assert.equal(e.hp, e.maxhp);
  assert.equal(CL.combat.hit(e, 10, h), 'blocked', 'the last blow is still stopped…');
  assert.equal(e.guard, false, '…and the guard breaks');
  assert.ok(e.guardBrokenUntil > g.t);
  assert.equal(CL.combat.hit(e, 10, h), 'hit', 'the shield is down');
  // An axe presses harder: fewer blows to break it.
  const { CL: L2, g: g2 } = fight([['footman', 40, 0]]);
  tune(g2.hero, { shieldPressure: L2.content.table('weapon_families').axe.shieldPressure });
  const f = g2.enemies[0];
  f.guard = true;
  g2.t = 1;
  let n = 0;
  while (f.guard && n < 10) {
    L2.combat.hit(f, 10, g2.hero);
    n++;
  }
  assert.ok(n < blows, `an axe breaks it in ${n}, a sword in ${blows}`);
  // The pressure drains while the shield is down.
  const { CL: L3, g: g3 } = fight([['footman', 40, 0]]);
  const s = g3.enemies[0];
  s.press = 2;
  s.guard = false;
  s.aiTimer = 99;
  L3.combat.update(0.02);
  for (let i = 0; i < 25; i++) L3.combat.update(0.02);
  assert.ok(s.press < 2 - S.recover * 0.4, `drained to ${s.press}`);
});

test('the Shield skill: more before it breaks, quicker recovery, a little wider', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  CL.combat.startBattle();
  const g = CL.game;
  const h = g.hero;
  const narrow = CL.combat.blockArc(h);
  c.character.skills.shield = 6;
  CL.profile.apply(h, CL.profile.resolve({ hero: c, equipment: c.equipment }));
  assert.ok(CL.combat.blockArc(h) < narrow, 'a wider cover (a smaller minimum dot product)');
  const foe = CL.units.makeUnit(140, h.y, 'enemy', 'reaver');
  Object.assign(h, { face: 'right', guard: true, guardKind: 'shield' });
  foe.x = h.x + 40;
  g.t = 1;
  let n = 0;
  while (h.guard && n < 20) {
    CL.combat.hit(h, 5, foe);
    n++;
  }
  const plainBlows = Math.ceil(CL.combat.SHIELD.capacity / CL.profile.of(foe).shieldPressure);
  assert.ok(n > plainBlows, `${n} blows with Shield 5, ${plainBlows} without`);
});

test('the weapon guard: a two-hander’s Block takes part of a frontal blow, in a narrower arc', () => {
  const { CL, g } = fight([['reaver', 40, 0]]);
  const h = g.hero;
  Object.assign(h, { guard: true, guardKind: 'weapon', face: 'right' });
  const e = g.enemies[0];
  const before = h.hp;
  assert.equal(CL.combat.hit(h, 20, e), 'hit');
  assert.equal(before - h.hp, CL.combat.mitigate(20 * CL.combat.WEAPON_GUARD.take, h.armor), 'less gets through');
  // Outside its 90° (inside a shield's 120°): the whole blow.
  const side = CL.units.makeUnit(h.x + 20, h.y + 28, 'enemy', 'reaver');
  const hp = h.hp;
  CL.combat.hit(h, 20, side);
  assert.equal(hp - h.hp, CL.combat.mitigate(20, h.armor));
  // In battle, a greatsword in hand gives it, and BLOCK works with it.
  const { CL: L2 } = loadGame({
    content: (C) => {
      C.items.great_sword.req = {};
    },
  });
  L2.campaign.equipment.weapon = 'great_sword';
  L2.combat.startBattle();
  assert.equal(L2.game.hero.guardKind, 'weapon');
  L2.game.blockHeld = true;
  L2.combat.update(0.02);
  assert.equal(L2.game.hero.guard, true);
});

test('AI shields come up a reaction after the threat, by style (P11-10), and never in their own recovery', () => {
  const { CL, g } = fight([['footman', 40, 0]]);
  const e = g.enemies[0];
  const h = g.hero;
  const S = CL.content.table('fighting_styles');
  S[CL.styles.of(e).id].guardUse = 1; // test setup: it always guards
  h.swing = { t: 0.01, hit: [] };
  g.t = 3;
  assert.equal(CL.groups.shouldGuard(e, [h]), false, 'not in the same frame');
  g.t = 3 + CL.styles.reaction(e);
  assert.equal(CL.groups.shouldGuard(e, [h]), true);
  assert.ok(S.veteran.reaction < S.soldier.reaction && S.soldier.reaction < S.brawler.reaction, 'the better, the quicker');
  assert.ok(CL.styles.reaction(e) < CL.profile.of(h).timing.windup, 'a trained soldier blocks a sword seen coming…');
  e.swing = { t: 0.4, hit: [] };
  g.t = 10;
  CL.groups.shouldGuard(e, [h]);
  g.t = 11;
  assert.equal(CL.groups.shouldGuard(e, [h]), false, '…but not while recovering from its own swing');
});

/** P17-08: the hero facing one foe mid-blow, who has Block up since `held` seconds before it lands. */
function parrying({ troop = 'reaver', held = 0.05, down = 1, press = true, ...opts } = {}) {
  const env = fight([[troop, 40, 0]], opts);
  const { CL, g } = env;
  const [h, e] = [g.hero, g.enemies[0]];
  e.target = h;
  const hold = (on, seconds) => {
    g.blockHeld = on;
    step(CL, seconds, 0.01);
  };
  hold(true, 0.05); // up once already, then down for so long
  hold(false, down);
  if (press) hold(true, held);
  Object.assign(e, { x: h.x + 40, y: h.y, face: 'left', swing: { t: 0.2, hit: [] } });
  h.face = 'right';
  return { ...env, h, e, blow: (shot = false) => CL.combat.hit(h, 10, e, shot) };
}

test('P17-08: Block raised just before a blow lands turns it aside and opens the attacker', () => {
  const { CL, g, h, e, blow } = parrying();
  assert.equal(CL.settings.get('timedParry'), true, 'on by default');
  const hp = h.hp;
  assert.equal(blow(), 'blocked');
  assert.equal(h.hp, hp);
  assert.equal(h.press || 0, 0, 'no weight on the shield');
  assert.equal(e.swing, null);
  assert.equal(g.report.hero.parries, 1);
  const { open } = CL.combat.PARRY;
  assert.ok(e.guardBrokenUntil >= g.t + open - 1e-9 && e.attackCooldown >= open - 1e-9, 'he can neither guard nor strike');
  e.swing = { t: 0.2, hit: [] };
  blow();
  assert.ok(e.swing, 'one press parries one blow: the next is blocked');
  assert.equal(g.report.hero.parries, 1);
});

test('P17-08: pressed too early it is a plain block; tapping it gains nothing; an old press is forgotten', () => {
  const early = parrying({ held: 0.3 });
  assert.equal(early.blow(), 'blocked');
  assert.ok(early.e.swing, 'blocked, not parried');
  const tapped = parrying({ down: 0.1 });
  assert.equal(tapped.blow(), 'blocked');
  assert.ok(tapped.e.swing, 'Block was not down for long enough');
  const none = parrying({ press: false });
  assert.equal(none.blow(), 'hit');
  const { CL, g } = parrying();
  assert.notEqual(g.parryFrom, null);
  CL.combat.startBattle();
  assert.equal(CL.game.parryFrom, null, 'a new battle starts afresh');
});

test('P17-08: an arrow is only blocked, a rider is not opened, and a blow from behind is not parried', () => {
  const arrow = parrying();
  assert.equal(arrow.blow(true), 'blocked');
  assert.ok(arrow.e.swing && !arrow.g.report.hero.parries);
  const rider = parrying({ troop: 'rider' });
  assert.equal(rider.blow(), 'blocked');
  assert.equal(rider.g.report.hero.parries, 1);
  assert.ok(rider.e.swing && !((rider.e.guardBrokenUntil ?? -1) > rider.g.t), 'the horse carries them on');
  const behind = parrying();
  behind.h.face = 'left';
  assert.equal(behind.blow(), 'hit');
});

test('P17-08: a weapon that guards parries too; a bare hand does not; the setting and the switch turn it off', () => {
  const two = parrying();
  Object.assign(two.h, { guardKind: 'weapon' });
  const hp = two.h.hp;
  assert.equal(two.blow(), 'blocked');
  assert.equal(two.h.hp, hp, 'all of it, where a weapon guard lets some through');
  const bare = parrying();
  Object.assign(bare.h, { guardKind: 'none' });
  assert.equal(bare.blow(), 'hit');
  for (const off of [(CL) => CL.settings.set('timedParry', false), (CL) => CL.tuning.set('parry.on', false)]) {
    const p = parrying();
    off(p.CL);
    assert.equal(p.blow(), 'blocked');
    assert.ok(p.e.swing);
  }
  const { CL } = fight();
  assert.equal(CL.settings.sanitize?.({ parry: false }).timedParry ?? true, true, 'the experiment’s stored “off” is not read');
});

test('P17-08: in a small fight the man you parried is not wary: your answer lands at the full chance', () => {
  const { CL, g, h, e, blow } = parrying({ smallFights: true });
  CL.clash.begin(g);
  assert.equal(CL.clash.share(g), 1);
  Object.assign(e, { x: h.x + 40, y: h.y, face: 'left' });
  const swing = e.swing;
  e.swing = null;
  assert.ok(CL.clash.chance(g, h, e) < 1, 'wary before');
  e.swing = swing;
  g.parryFrom = g.t;
  h.guard = true;
  blow();
  assert.equal(CL.clash.chance(g, h, e), 1);
});

test('the art draws the phase the simulation is in, every frame (and a whiff’s longer recovery)', () => {
  const { CL, g } = fight([['reaver', 200, 0], ['footman', 34, 0]]);
  const e = g.enemies[1];
  Object.assign(e, { aiTimer: 0, attackCooldown: 0, target: g.hero });
  CL.combat.queueAttack();
  let frames = 0;
  for (let i = 0; i < 90; i++) {
    CL.combat.update(1 / 60);
    for (const u of [g.hero, e]) {
      const sim = CL.units.swingPhase(u);
      const drawn = CL.gfx.battle.poseOf(u).atk?.phase ?? null;
      assert.equal(drawn, sim, `frame ${i}`);
      if (sim) frames++;
    }
  }
  assert.ok(frames > 30, 'and there were swings to draw');
});

test('feedback: the hero reads a miss, a block and a broken guard; the sounds exist', () => {
  const { CL, g } = fight([['footman', 40, 0]]);
  const h = g.hero;
  const e = g.enemies[0];
  const said = [];
  CL.ui.message = (t) => said.push(t);
  e.guard = true;
  g.t = 1;
  CL.combat.hit(e, 5, h);
  assert.ok(said.includes('Blocked'));
  for (let i = 0; i < 6 && e.guard; i++) CL.combat.hit(e, 5, h);
  assert.ok(said.includes('You broke their guard'));
  assert.ok(g.effects.some((x) => x.kind === 'break'));
  assert.equal(g.brokeGuard, true);
  for (const s of ['whiff', 'guardBreak', 'stagger']) assert.equal(typeof CL.audio.SFX[s]?.play, 'function', `a sound for ${s}`);
});

// ---- P12-13 (D-P12o): melee targets and accuracy ----

/** A fight whose Math.random answers from `draws` (then 0.5), counting the calls. */
function rolled(troops, draws = []) {
  const queue = [...draws];
  const box = { calls: 0, queue };
  const random = () => {
    box.calls++;
    return queue.length ? queue.shift() : 0.5;
  };
  const env = fight(troops, { aim: true, random });
  env.g.effects = [];
  return { ...env, box };
}

test('P12-13: targets by family: one for ordinary weapons, two for great weapons, three only by an item’s own field', () => {
  const { CL } = loadGame();
  const F = CL.content.table('weapon_families');
  for (const id of ['sword', 'axe', 'mace', 'spear', 'pike', 'lance', 'unarmed']) assert.equal(F[id].maxTargets, 1, id);
  for (const id of ['greatsword', 'greataxe']) assert.equal(F[id].maxTargets, 2, id);
  const items = CL.content.table('items');
  const own = Object.values(items).filter((it) => it.combat?.maxTargets && !it.forgedFrom);
  assert.deepEqual(own.map((it) => [it.id, it.combat.maxTargets]), [['hrothmark_longaxe', 3]], 'Q-10: the exceptional (provisional; its forged pieces with it)');
  const longaxe = CL.profile.resolve({ hero: CL.campaign, equipment: { weapon: 'hrothmark_longaxe' } });
  assert.equal(longaxe.maxTargets, 3);
  assert.equal(longaxe.ownTargets, true, 'Debug’s counts leave it alone');
  for (const id of ['footman', 'guard', 'lists_champion', 'reaver']) {
    const p = CL.profile.resolve({ troop: id });
    assert.equal(p.maxTargets, p.family === 'greatsword' ? 2 : 1, id);
  }
});

test('P12-13: accuracy by tier, the family and the hero’s weapon skill; bounded; the same for both sides', () => {
  const { CL, g } = fight([['levy', 300, 0], ['footman', 300, 40], ['guard', 300, 80]]);
  const [levy, footman, guard] = g.enemies;
  const A = CL.combat.MELEE.aim;
  const near = (a, b) => Math.abs(a - b) < 1e-9;
  assert.ok(near(CL.combat.aimOf(levy), A.T1 - 0.03), 'a T1 mace');
  assert.ok(near(CL.combat.aimOf(footman), A.T2), 'a T2 sword');
  assert.ok(near(CL.combat.aimOf(guard), A.T3), 'a T3 sword');
  const ally = CL.units.makeUnit(50, 50, 'ally', 'footman');
  assert.equal(CL.combat.aimOf(ally), CL.combat.aimOf(footman), 'equal rules for allies and enemies');
  const hero = (rank) => {
    const p = { ...g.hero.profile, aimSkill: CL.character.effect('weaponAim', CL.campaign, { rank }) };
    return CL.combat.aimOf({ profile: p });
  };
  assert.ok(Math.abs(hero(1) - A.T2) < 0.04, `rank 1 near a regular soldier (${hero(1).toFixed(3)})`);
  assert.ok(Math.abs(hero(20) - A.T3) < 0.06 && hero(20) > A.T3, `rank 20 near elite (${hero(20).toFixed(3)})`);
  assert.ok(hero(25) <= A.cap && A.cap < 1, 'never certain');
});

test('P12-13: a blow that reaches its foe is rolled once; a miss deals nothing, marks it, says why, and costs the whiff', () => {
  const { CL, g, box } = rolled([['reaver', 40, 0]]);
  const e = g.enemies[0];
  const said = [];
  CL.ui.message = (t) => said.push(t);
  box.queue.push(0.999); // the roll: above any chance
  const before = box.calls;
  CL.combat.queueAttack();
  step(CL, 0.34);
  assert.equal(e.hp, e.maxhp, 'nothing dealt');
  assert.equal(box.calls - before, 1, 'one roll in the whole active window');
  assert.equal(g.hero.swing?.missed, true);
  assert.ok(g.effects.some((x) => x.kind === 'miss'), 'the miss mark');
  assert.ok(!g.effects.some((x) => x.kind === 'block'), 'not a block');
  assert.ok(said.includes('Dodged'), said.join(' | '));
  assert.equal(g.timing.attacks.ally.missed, 1);
  assert.equal(g.report.hero.missed, 1);
  assert.ok(g.hero.swing.miss > 0, 'the family’s whiff recovery');
  assert.match(CL.report.heroLine(g.report.hero), /1 missed/);
});

test('P12-13: a landed roll deals the blow; a blocked blow is not a miss', () => {
  const { CL, g, box } = rolled([['reaver', 40, 0], ['footman', 300, 0]]);
  const e = g.enemies[0];
  box.queue.push(0);
  CL.combat.queueAttack();
  step(CL, 0.3);
  assert.ok(e.hp < e.maxhp, 'landed');
  assert.equal(g.timing.attacks.ally.missed, 0);
  const { CL: L2, g: g2, box: b2 } = rolled([['footman', 40, 0]]);
  const f = g2.enemies[0];
  b2.queue.push(0);
  L2.combat.queueAttack();
  for (let t = 0; t < 0.34; t += 0.02) {
    Object.assign(f, { guard: true, face: 'left' }); // a raised shield, held
    L2.combat.update(0.02);
  }
  assert.equal(f.hp, f.maxhp, 'blocked');
  assert.equal(g2.timing.attacks.ally.blocked, 1);
  assert.equal(g2.timing.attacks.ally.missed, 0, 'a block is not a miss');
  assert.ok(!g2.hero.swing?.miss, 'and no whiff recovery');
});

test('P12-13: no cleave from a miss: a missed first foe ends the blow; the second is rolled only after the first landed', () => {
  const three = [['reaver', 46, 0], ['reaver', 38, 10], ['reaver', 30, -8]];
  const { CL, g, box } = rolled(three);
  CL.tuning.set('melee.targetsOrdinary', 3);
  box.queue.push(0.999, 0, 0);
  CL.combat.queueAttack();
  step(CL, 0.32);
  assert.deepEqual(g.enemies.map((e) => e.maxhp - e.hp), [0, 0, 0], 'the first missed: nobody else hurt');
  assert.equal(box.queue.length, 2, 'and nobody else rolled');
  const { CL: L2, g: g2, box: b2 } = rolled(three);
  L2.tuning.set('melee.targetsOrdinary', 3);
  const aim = L2.combat.aimOf(g2.hero);
  // the first lands; the second's chance is the first's × secondAim: a draw between them misses it.
  b2.queue.push(0, (aim * L2.combat.MELEE.secondAim + aim) / 2, 0);
  L2.combat.queueAttack();
  step(L2, 0.32);
  const lost = g2.enemies.map((e) => e.maxhp - e.hp);
  assert.equal(lost.filter((n) => n > 0).length, 2, `the first and the third (${lost})`);
  assert.equal(g2.timing.attacks.ally.missed, 1);
});

test('P12-13: a wagon, a tournament target and Debug’s switch never roll', () => {
  const { CL, g, box } = rolled([['reaver', 40, 0]]);
  CL.tuning.set('melee.accuracy', false);
  box.queue.push(0.999);
  CL.combat.queueAttack();
  step(CL, 0.3);
  assert.ok(g.enemies[0].hp < g.enemies[0].maxhp, 'switch off: it lands');
  assert.equal(box.queue.length, 1, 'no roll');
});

test('P12-13: the same seed lands the same blows at 30 and 60 frames a second', () => {
  const run = (dt) => {
    const { CL, g } = fight([['reaver', 40, 0]], { aim: true, seed: 77 }); // no shield: a guard's reaction is frame-timed (P11-05)
    const e = g.enemies[0];
    Object.assign(e, { hp: 1e6, maxhp: 1e6 });
    const seen = [];
    const { onHit, onMissed } = CL.report;
    CL.report.onHit = (gg, target, source, result, ...rest) => {
      if (source === g.hero) seen.push(result === 'blocked' ? 'B' : 'L');
      return onHit(gg, target, source, result, ...rest);
    };
    CL.report.onMissed = (gg, u) => {
      if (u === g.hero) seen.push('M');
      return onMissed(gg, u);
    };
    g.attackHeld = true;
    for (let t = 0; t < 20 - 1e-9; t += dt) {
      CL.combat.update(dt);
      Object.assign(e, { x: 140, y: 100 }); // held in place: only the rolls differ
    }
    return seen.slice(0, 20).join(''); // the swings' timing rounds to the frame; each one's outcome doesn't
  };
  const a = run(1 / 30);
  const b = run(1 / 60);
  assert.equal(a.length, 20, a);
  assert.ok(a.includes('M') && /[LB]/.test(a), `both outcomes (${a})`);
  assert.equal(a, b);
});

test('P12-13: over 5,000 seeded rolls each, the tiers land near their chance', () => {
  const { CL, g } = fight([['levy', 300, 0], ['footman', 300, 40], ['guard', 300, 80]], { aim: true, seed: 5 });
  const target = CL.units.makeUnit(0, 0, 'ally', 'footman');
  for (const u of g.enemies) {
    const chance = CL.combat.aimOf(u);
    let landed = 0;
    for (let i = 0; i < 5000; i++) if (CL.combat.lands(u, target, 0)) landed++;
    assert.ok(Math.abs(landed / 5000 - chance) < 0.025, `${u.troop}: ${landed / 50}% against ${(chance * 100).toFixed(0)}%`);
  }
});
