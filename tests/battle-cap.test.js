// P12-02 (D-P12c): the battle size is a real cap. Your company deploys by the field's capacity, not by
// role; both sides together never hold more active fighters (alive and not running) than the size,
// whoever rides in; nobody living is taken off the field to make room; the old limits by role are only
// a legacy debug switch.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

function mulberry(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ROLE = { infantry: 'footman', archer: 'hunter', cavalry: 'rider' };
const MIXES = {
  infantry: ['footman'],
  archer: ['hunter'],
  cavalry: ['rider'],
  mixed: ['footman', 'footman', 'hunter', 'levy', 'rider', 'guard'],
};

/** A battle with a company of `n` soldiers of `mix` against `theirs` of `foe`, shared or in waves. */
function battle({ size = 40, n = 20, mix = MIXES.mixed, theirs = 20, foe = 'looter', share = false, seed = 7 } = {}) {
  const env = loadGame({ random: mulberry(seed) });
  const { CL } = env;
  CL.combat.setActiveCap(size);
  const c = CL.campaign;
  c.roster = [];
  for (let i = 0; i < n; i++) CL.save.addSoldier(c, mix[i % mix.length]);
  CL.combat.startBattle({ id: 'cap', name: 'Band', map: 'open_country', share, waves: [{ [foe]: theirs }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, loot: 'low' });
  Object.assign(CL.game, { hold: {}, joystick: { x: 0, y: 0 } });
  return { ...env, g: CL.game };
}
const soldiersOn = (g) => g.allies.filter((a) => a.soldierId != null).length;

test('the legacy switch: off by default, registered as a legacy experiment, and it toggles', () => {
  const { CL } = loadGame();
  const spec = CL.tuning.entries().find((e) => e.id === 'battle.roleDeployLimits');
  assert.ok(spec, 'registered');
  assert.deepEqual([spec.kind, spec.default, spec.legacy], ['switch', false, true]);
  assert.equal(CL.combat.roleLimits(), false, 'off');
  assert.equal(CL.tuning.set('battle.roleDeployLimits', true), true);
  assert.equal(CL.combat.roleLimits(), true, 'on');
  CL.tuning.reset('all');
  assert.equal(CL.combat.roleLimits(), false, 'reset');
  const on = battle({ n: 15, mix: ['footman'], theirs: 8 });
  assert.equal(soldiersOn(on.g), 15, 'production: all fifteen foot deploy');
  on.CL.tuning.set('battle.roleDeployLimits', true);
  on.CL.combat.startBattle({ ...on.g.encounterDef });
  assert.equal(soldiersOn(on.g), 12, 'legacy: twelve, as before 6.2.0');
  assert.equal(on.g.allyReserve.length, 3);
});

test('every composition deploys whole when the field has room, at every size', () => {
  for (const size of [40, 100, 150, 200]) {
    for (const [name, mix] of Object.entries(MIXES)) {
      for (const share of [false, true]) {
        const n = Math.floor(size / 2) - 2; // with the hero and the enemy, everyone fits
        const { CL, g } = battle({ size, n, mix, theirs: Math.floor(size / 2) - 1, share });
        const where = `${name} at ${size}${share ? ', shared' : ''}`;
        assert.equal(g.allyReserve.length, 0, `${where}: no fake reserve at the start`);
        assert.equal(soldiersOn(g), n, `${where}: all ${n} on the field`);
        assert.ok(CL.combat.activeCount(g) <= size, `${where}: within the size`);
      }
    }
  }
});

test('bigger forces fill exactly their share, whatever the roles, and never pass the size', () => {
  for (const size of [40, 100, 150, 200]) {
    for (const [name, mix] of Object.entries(MIXES)) {
      const { CL, g } = battle({ size, n: size * 2, mix, theirs: size, share: true });
      const where = `${name} at ${size}`;
      assert.equal(g.allyCap + g.enemyCap, size, `${where}: the shares sum to the size`);
      assert.equal(1 + g.allies.length, g.allyCap, `${where}: the company fills its share`);
      assert.equal(g.enemies.length, g.enemyCap, `${where}: the enemy fills theirs`);
      assert.equal(CL.combat.activeCount(g), size, `${where}: the field full, not over`);
      if (mix.length === 1) assert.ok(g.allies.every((a) => a.role === CL.content.troop(mix[0]).role), `${where}: one role only`);
    }
  }
  // Uneven: 150 against 30 at 100 (the floor of 10 kept for the smaller side).
  const { CL, g } = battle({ size: 100, n: 149, theirs: 30, share: true });
  assert.deepEqual([g.allyCap, g.enemyCap], [83, 17]);
  assert.equal(CL.combat.activeCount(g), 100);
});

test('the formation blocks are sized by those placed and stay inside the field', () => {
  for (const [role, troop] of Object.entries(ROLE)) {
    const { g } = battle({ size: 200, n: 90, mix: [troop], theirs: 100 });
    const b = g.battleMap.bounds;
    const mine = g.allies.filter((a) => a.soldierId != null);
    assert.equal(mine.length, 90, `${role}: all 90 deploy`);
    assert.ok(mine.every((a) => a.x >= b.minX && a.x <= b.maxX && a.y >= b.minY && a.y <= b.maxY), `${role}: inside the field`);
    assert.equal(new Set(mine.map((a) => `${Math.round(a.x)},${Math.round(a.y)}`)).size, 90, `${role}: nobody on another's spot`);
  }
});

test('a lone hero always fields the hero; a fallen hero and the running free their places', () => {
  const { CL, g } = battle({ size: 20, n: 0, theirs: 100 });
  assert.equal(g.hero.alive, true);
  assert.equal(CL.combat.activeCount(g), 20, 'the hero and 19 of theirs');
  const room = CL.combat.roomOf(g);
  g.hero.alive = false;
  assert.equal(CL.combat.roomOf(g), room + 1, 'the hero’s place is free');
  for (const e of g.enemies.slice(0, 4)) e.routing = true;
  assert.equal(CL.combat.roomOf(g), room + 5, 'the running hold no place');
});

test('across a seeded battle with arrivals on both sides in the same second, the cap holds every frame and nobody living is removed', () => {
  const { CL, g, uiCalls } = battle({ size: 40, n: 59, mix: ['levy', 'recruit'], theirs: 40, foe: 'reaver', share: true, seed: 11 });
  for (const div of ['infantry', 'archer', 'cavalry']) CL.combat.order(div, 'charge');
  const party = (id, side, name, troops, dir) => ({ id, side, name, troops, size: Object.values(troops).reduce((a, b) => a + b, 0), dir, from: 'south', arriveAt: 3, warned: true, arrived: false, seen: true });
  g.joining.push(party(-1, 'ally', 'Grey Company', { footman: 12 }, { x: 0, y: -1 }), party(-2, 'enemy', 'Road Reavers', { reaver: 15 }, { x: 0, y: 1 }));
  const seen = new Set([g.hero, ...g.allies, ...g.enemies]);
  let peak = 0;
  let sharedAgain = false;
  for (let t = 0; g.mode === 'battle' && t < 240; t += 0.05) {
    CL.combat.update(0.05);
    if (g.mode !== 'battle') break;
    const n = CL.combat.activeCount(g);
    peak = Math.max(peak, n);
    assert.ok(n <= 40, `${n} active at ${t.toFixed(2)} s`);
    if (g.joining.every((j) => j.arrived) && !sharedAgain) {
      sharedAgain = true;
      assert.equal(g.allyCap + g.enemyCap, 40, 'shared again: the shares sum to the size');
    }
    for (const u of seen) assert.ok(u === g.hero || g.allies.includes(u) || g.enemies.includes(u), 'nobody is taken off the field');
    for (const u of [...g.allies, ...g.enemies]) seen.add(u);
  }
  assert.ok(sharedAgain, 'both parties arrived');
  assert.equal(peak, 40, 'the field was full');
  const words = uiCalls.filter((x) => x[0] === 'message').map((x) => x[1]);
  assert.ok(words.some((w) => /Your reserves: \d+ step in/.test(w)), 'your own reserves are named as yours');
  assert.ok(words.some((w) => /The Grey Company: \d+ ride in/.test(w) || /The Grey Company \(12\) arrive/.test(w)), 'the party that rode in is named');
  assert.ok(!words.some((w) => /join the fight \(/.test(w)), 'no longer one word for both');
});

test('a fixed-wave lair at 200 and the walls with a big garrison keep to the size', () => {
  const lair = battle({ size: 200, n: 150, mix: MIXES.mixed, theirs: 160 });
  assert.ok(lair.CL.combat.activeCount(lair.g) <= 200);
  assert.equal(lair.g.allyReserve.length, 150 - (lair.g.allyCap - 1), 'the rest of the company waits');
  const { CL } = loadGame({ random: mulberry(3) });
  CL.combat.setActiveCap(40);
  const def = CL.assault.practice(80, 'defend');
  CL.combat.startBattle(def);
  assert.ok(CL.combat.activeCount(CL.game) <= 40, `the walls: ${CL.combat.activeCount(CL.game)} active`);
});
