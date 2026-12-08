// P11-07: bows and crossbows in the hero's hands (docs/PHASE-11-PLAN.md §10.6). Hold to draw and let go
// to loose (a tap looses when ready); the assisted target and its lead; manual aim; the flight's
// effective and far range; swept hits at any speed; the quiver, its refill and "Out of arrows"; a
// switch can't skip a reload; Archery and Strength; armour heavier than the bow allows.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

/** The hero with a bow (or crossbow) at (100, 300) facing right, and foes placed relative to it, still. */
function range(weapon = 'short_bow', foes = [['looter', 150, 0]], opts = {}) {
  const env = loadGame(opts);
  const { CL } = env;
  const c = CL.campaign;
  c.equipment.weapon = weapon;
  c.equipment.offhand = null;
  if (opts.setup) opts.setup(CL, c);
  CL.combat.startBattle();
  const g = CL.game;
  Object.assign(g.hero, { x: 100, y: 300, face: 'right' });
  g.allies = [];
  g.enemies = foes.map(([id, dx, dy]) => Object.assign(CL.units.makeUnit(100 + dx, 300 + dy, 'enemy', id), { face: 'left', aiTimer: 99, attackCooldown: 99 }));
  return { ...env, g, h: g.hero };
}
const step = (CL, s, dt = 0.02) => {
  for (let t = 0; t < s - 1e-9; t += dt) CL.combat.update(dt);
};

test('a bow draws while Attack is held and looses when let go; walking is slower while drawing', () => {
  const { CL, g, h } = range();
  const r = h.ranged;
  assert.ok(r && !r.crossbow, 'a bow in hand is the hero’s own shot');
  g.attackHeld = true;
  step(CL, r.draw / 2);
  assert.ok(h.drawT > 0 && h.drawT < r.draw);
  assert.equal(g.arrows.length, 0, 'nothing flies while drawing');
  step(CL, r.draw);
  assert.equal(g.arrows.length, 0, 'held at full: still waiting');
  g.attackHeld = false;
  step(CL, 0.02);
  assert.equal(g.arrows.length, 1, 'let go: it flies');
  assert.equal(h.drawT, 0);
  // Walking while drawing: half pace.
  const { CL: L2, g: g2, h: h2 } = range('short_bow', [['looter', 300, 0]]);
  g2.hold.KeyW = true;
  L2.combat.update(0.1);
  const free = Math.abs(h2.y - 300);
  g2.attackHeld = true;
  L2.combat.update(0.02); // the draw begins
  const y0 = h2.y;
  L2.combat.update(0.1);
  assert.ok(Math.abs(h2.y - y0) < free * 0.75, 'slower while drawing');
});

test('a tap looses as soon as the draw is full', () => {
  const { CL, g, h } = range();
  g.attackHeld = true;
  step(CL, 0.04);
  g.attackHeld = false;
  step(CL, 0.02);
  assert.equal(g.arrows.length, 0, 'not yet drawn');
  step(CL, h.ranged.draw);
  assert.equal(g.arrows.length, 1, 'then it flies by itself');
});

test('assisted aim: the target in the cone in reach with a clear shot, the last struck first; it leads a mover', () => {
  const { CL, g, h } = range('short_bow', [['looter', 200, 0], ['looter', 120, 40], ['looter', -100, 0]]);
  const [far, near, behind] = g.enemies;
  assert.equal(CL.combat.aimTarget(h), near, 'the nearest in front');
  h.lastShot = far;
  assert.equal(CL.combat.aimTarget(h), far, 'the one last shot, while it is a fair target');
  h.lastShot = behind;
  assert.equal(CL.combat.aimTarget(h), near, 'not one behind you');
  far.x = 100 + h.ranged.maxRange + 50;
  h.lastShot = null;
  near.alive = false;
  assert.equal(CL.combat.aimTarget(h), null, 'nobody in reach');
  // The lead: a target walking down is aimed ahead of.
  near.alive = true;
  g.aimTrack = { id: near.id, x: near.x, y: near.y - 30, t: g.t - 0.5 };
  const to = CL.combat.lead(h, near);
  assert.ok(to.y > near.y, 'ahead of it');
  assert.ok(to.y - near.y <= 60 * CL.combat.BOW.leadMax + 1e-9);
});

test('manual aim: with a pointer the shot goes where it points (a setting)', () => {
  const { CL, g, h } = range('short_bow', [['looter', 150, 0]]);
  g.aimPoint = { x: 100, y: 450, touch: false };
  CL.settings.set('aimMouse', true);
  g.attackHeld = true;
  step(CL, h.ranged.draw + 0.02);
  g.attackHeld = false;
  CL.combat.update(0.02);
  const a = g.arrows[0];
  assert.ok(Math.abs(a.dy) > 0.9, 'straight down, at the pointer');
  CL.settings.set('aimMouse', false);
  h.face = 'right'; // the first shot turned the hero to its pointer
  g.attackHeld = true;
  step(CL, h.ranged.draw + 0.02);
  g.attackHeld = false;
  CL.combat.update(0.02);
  assert.ok(Math.abs(g.arrows.at(-1).dx) > 0.8, 'off: the game picks the looter');
});

test('the flight decides the damage: full to the effective range, falling to half at the far end, then it drops', () => {
  const { CL, g, h } = range('short_bow', []);
  const r = h.ranged;
  const at = (d) => {
    const v = CL.units.makeUnit(100 + d, 300 + CL.combat.FLIGHT.cell * 0, 'enemy', 'huscarl');
    Object.assign(v, { aiTimer: 99, attackCooldown: 99, hp: 999, maxhp: 999, armor: 0, guard: false });
    g.enemies = [v];
    g.arrows = [];
    g.arrows.push({ x: 100, y: 300 - 16, dx: 1, dy: 0, speed: r.projectileSpeed, team: 'ally', life: 9, source: h, damage: 20, flown: 0, range: r.range, far: r.maxRange });
    step(CL, 3);
    return 999 - v.hp;
  };
  assert.equal(at(100), 20, 'well within range: full');
  const past = at(r.range + (r.maxRange - r.range) / 2);
  assert.ok(past < 20 && past > 10, `half way past it: ${past}`);
  assert.equal(at(r.maxRange + 40), 0, 'past the far end: it has dropped');
});

test('swept hits: no speed passes through a target (900 px a second, a 0.05 s step)', () => {
  const { CL, g, h } = range('short_bow', []);
  const v = CL.units.makeUnit(200, 300, 'enemy', 'looter');
  Object.assign(v, { aiTimer: 99, attackCooldown: 99, hp: 999, maxhp: 999 });
  g.enemies = [v];
  for (const speed of [240, 600, 900]) {
    g.arrows = [{ x: 100, y: 300 - 16, dx: 1, dy: 0, speed, team: 'ally', life: 2, source: h, damage: 5, flown: 0, range: 600, far: 900 }];
    const hp = v.hp;
    for (let i = 0; i < 10; i++) CL.combat.update(0.05);
    assert.ok(v.hp < hp, `${speed} px/s hits`);
  }
  // The segment test itself: crossing a circle in one long step.
  assert.ok(CL.combat.sweep(0, 0, 100, 0, 50, 5, 19) > 0.3);
  assert.equal(CL.combat.sweep(0, 0, 100, 0, 50, 30, 19), null);
  // Terrain still stops a shot along its path.
  const { CL: L2, g: g2 } = range('short_bow', []);
  g2.battleMap = { ...g2.battleMap, obstacles: [...g2.battleMap.obstacles, { shape: 'rect', x: 140, y: 270, w: 20, h: 40, blocksArrows: true, look: 'crate' }] }; // a new map: its obstacle grid is built afresh
  const w = L2.units.makeUnit(200, 300, 'enemy', 'looter');
  Object.assign(w, { aiTimer: 99, attackCooldown: 99 });
  g2.enemies = [w];
  assert.ok(L2.units.arrowBlocked(150, 284), 'the crate is in the way');
  g2.arrows = [{ x: 100, y: 284, dx: 1, dy: 0, speed: 900, team: 'ally', life: 2, source: g2.hero, damage: 5, flown: 0, range: 600, far: 900 }];
  for (let i = 0; i < 10; i++) L2.combat.update(0.05);
  assert.equal(w.hp, w.maxhp, 'the crate stopped it, at 900 px a second');
});

test('the quiver: shots counted per battle (a quiver adds), fresh the next; empty: the other weapon, or fists, and it is said', () => {
  const { CL, g, h } = range('short_bow', [['looter', 150, 0]], {
    setup: (L, c) => {
      c.inventory.arrow_quiver = 1;
      L.character.equip('arrow_quiver', c, 'ammo');
      c.inventory.arming_sword = 1;
      L.character.equip('arming_sword', c, 'weapon2');
    },
  });
  const r = h.ranged;
  assert.equal(g.loadout.ammo.primary, r.ammo + CL.content.item('arrow_quiver').stats.ammo);
  assert.equal(g.loadout.ammo.secondary, null, 'a sword needs none');
  const said = [];
  CL.ui.message = (t) => said.push(t);
  g.loadout.ammo.primary = 1;
  g.attackHeld = true;
  step(CL, r.draw + 0.02);
  g.attackHeld = false;
  CL.combat.update(0.02);
  assert.equal(g.loadout.ammo.primary, 0);
  g.attackHeld = true;
  CL.combat.update(0.02);
  assert.ok(said.includes('Out of arrows: drawing your Arming Sword'), JSON.stringify(said));
  step(CL, 1);
  assert.equal(g.loadout.which, 'secondary', 'the sword to hand');
  assert.equal(h.ranged, null);
  // A new battle: a full quiver again (arrows are never bought).
  CL.combat.startBattle();
  assert.equal(CL.game.loadout.ammo.primary, r.ammo + CL.content.item('arrow_quiver').stats.ammo);
  // No other weapon: fists.
  const { CL: L2, g: g2, h: h2 } = range('short_bow', [['looter', 150, 0]]);
  g2.loadout.ammo.primary = 0;
  g2.attackHeld = true;
  L2.combat.update(0.02);
  assert.equal(h2.ranged, null);
  assert.equal(h2.damage, L2.character.UNARMED_DAMAGE);
});

test('a crossbow loads on the spot, then looses on a press; a switch loses a draw or a reload', () => {
  const { CL, g, h } = range('light_crossbow', [['looter', 150, 0]], {
    setup: (L, c) => {
      c.inventory.arming_sword = 1;
      L.character.equip('arming_sword', c, 'weapon2');
    },
  });
  const r = h.ranged;
  assert.equal(r.crossbow, true);
  g.hold.KeyW = true;
  step(CL, r.draw + 0.2);
  assert.ok(!h.loaded, 'not while walking');
  g.hold.KeyW = false;
  step(CL, r.draw * 0.6);
  const half = h.drawT;
  assert.ok(half > 0 && !h.loaded);
  // Switch away and back: the reload starts again.
  assert.ok(CL.gear.switchWeapon(g));
  assert.equal(h.drawT, 0, 'a switch loses the reload');
  step(CL, 1);
  assert.ok(CL.gear.switchWeapon(g));
  step(CL, 1);
  assert.equal(g.loadout.which, 'primary');
  step(CL, r.draw + 0.05);
  assert.equal(h.loaded, true);
  g.attackHeld = true;
  CL.combat.update(0.02);
  g.attackHeld = false;
  CL.combat.update(0.02);
  assert.equal(g.arrows.length, 1, 'loaded: a press and a release loose it');
  assert.ok(!h.loaded);
});

test('Archery draws a bow faster and aims truer; Strength loads a crossbow; heavy armour slows a longbow', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const P = CL.profile;
  const shot = (weapon, extra = {}) => {
    const eq = { ...c.equipment, offhand: null, weapon, ...extra };
    return P.resolve({ hero: c, equipment: CL.gear.kitFor(c, eq, 'primary'), carried: eq }).ranged;
  };
  // P12-08: ranks from a beginner's 1 (6.7.0's 0 and 5 are 1 and 6; Strength 6 and 10 are 2 and 6).
  c.character.skills.archery = 1;
  const plain = shot('short_bow');
  c.character.skills.archery = 6;
  const skilled = shot('short_bow');
  assert.ok(skilled.draw < plain.draw && skilled.hits > plain.hits, 'P12-15: a steadier aim (the still shot at the effective range)');
  c.character.attributes.str = 2;
  const weak = shot('light_crossbow');
  c.character.attributes.str = 6;
  const strong = shot('light_crossbow');
  assert.ok(strong.draw < weak.draw, 'Strength loads it faster');
  c.character.skills.archery = 1;
  assert.equal(shot('light_crossbow').draw, strong.draw, 'Archery doesn’t load it');
  c.character.attributes.str = 8; // P12-09: what the longbow (4, Archery 6) and the hauberk (8) need
  c.character.skills.archery = 6;
  const light = shot('hunting_longbow', { body: 'leather_chest' });
  const mail = shot('hunting_longbow', { body: 'mail_hauberk' });
  assert.ok(mail.draw > light.draw, 'mail is heavier than a longbow allows');
  assert.ok(CL.gear.check(c, { ...c.equipment, weapon: 'hunting_longbow', offhand: null, body: 'mail_hauberk' }).some((f) => f.code === 'heavy'));
});

test('troops’ shots fly by the same rule: their far end from their range', () => {
  const { CL } = loadGame();
  CL.combat.startBattle();
  const g = CL.game;
  const archer = CL.units.makeUnit(100, 300, 'enemy', 'hunter');
  const target = CL.units.makeUnit(300, 300, 'ally', 'footman');
  Object.assign(archer, { face: 'right', attackCooldown: 0, target });
  g.allies = [target];
  g.enemies = [archer];
  g.arrows = [];
  CL.combat.startAttack(archer);
  const a = g.arrows[0];
  if (a) {
    assert.equal(a.range, archer.ranged.range);
    assert.equal(a.far, archer.ranged.maxRange ?? archer.ranged.range * CL.combat.FLIGHT.far); // P11-11: the bow's own far end
  }
});

// ---- P12-15 (D-P12p): the aiming area and its dispersion ----

/** Draw to full and let go; the shot's sampled aim (g.lastAim) and its arrow. */
function fire(CL, g, h) {
  g.attackHeld = true;
  step(CL, (h.ranged.crossbow ? h.ranged.draw : h.ranged.draw) + 0.04);
  const area = g.aimArea && { ...g.aimArea };
  g.attackHeld = false;
  CL.combat.update(0.02);
  return { area, aim: g.lastAim, arrow: g.arrows.at(-1) };
}

test('P12-15: the spread narrows with every Archery rank to 20 and widens with walking, a gallop, an early release and range', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  const P = CL.profile;
  const bow = (weapon = 'short_bow') => P.resolve({ hero: c, equipment: { ...c.equipment, offhand: null, weapon } }).ranged;
  const r = bow();
  const at = (rank, m = {}) => {
    c.character.skills.archery = rank;
    return P.aimSpread(r, { c, ...m });
  };
  const ranks = [1, 2, 5, 8, 10, 12, 15, 18, 20];
  const s = ranks.map((n) => at(n));
  for (let i = 1; i < s.length; i++) assert.ok(s[i] < s[i - 1], `rank ${ranks[i]} steadier than ${ranks[i - 1]}`);
  assert.ok(s.at(-1) > 0 && s[0] < 0.12, `bounded: ${s[0].toFixed(3)} at 1, ${s.at(-1).toFixed(3)} at 20`);
  assert.ok(s[4] - s.at(-1) > 0.01, 'ranks past 10 still count (no saturation by 10)');
  // Each widening factor, at rank 10.
  const base = at(10);
  assert.ok(at(10, { walk: 1 }) > at(10, { walk: 0.5 }) && at(10, { walk: 0.5 }) > base, 'walking');
  assert.ok(at(10, { momentum: 1 }) > at(10, { momentum: 0.5 }) && at(10, { momentum: 0.5 }) > base, 'the horse’s momentum');
  assert.equal(at(10, { momentum: 0 }), base, 'mounted at a halt: as standing');
  assert.ok(at(10, { draw: 0.5 }) > base, 'an early release');
  assert.equal(at(10, { d: r.range }), base, 'to the effective range: the spread itself');
  assert.ok(at(10, { d: r.maxRange }) > at(10, { d: (r.range + r.maxRange) / 2 }) && at(10, { d: (r.range + r.maxRange) / 2 }) > base, 'past it, wider');
  // Riding takes the saddle's share off.
  c.character.skills.riding = 1;
  const green = at(10, { momentum: 1 }) - base;
  c.character.skills.riding = 20;
  const rider = at(10, { momentum: 1 }) - base;
  assert.ok(rider < green * 0.5, `Riding steadies a gallop (${green.toFixed(3)} → ${rider.toFixed(3)})`);
  // A steadier weapon (its data's accuracy) aims tighter: a crossbow over a plain bow.
  c.character.skills.archery = 10;
  c.character.attributes.str = 6;
  assert.ok(P.aimSpread(bow('light_crossbow'), { c }) < P.aimSpread(r, { c }));
  // Debug moves it.
  CL.tuning.set('aim.base', 0.2);
  assert.ok(P.aimSpread(r, { c }) > base * 2);
  CL.tuning.reset();
});

test('P12-15: deviations are a normal clipped at clip·σ, sampled from one function; seeded, the same every time', () => {
  const { CL } = loadGame();
  const P = CL.profile;
  const sigma = 0.06;
  const k = CL.tuning.get('aim.clip');
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const xs = Array.from({ length: 5000 }, () => P.aimDeviation(sigma, rnd));
  assert.ok(xs.every((x) => Math.abs(x) <= k * sigma + 1e-12), 'never past the clip');
  const sd = Math.sqrt(xs.reduce((t, x) => t + x * x, 0) / xs.length);
  // A normal clipped at 2σ has a spread of 0.880σ.
  assert.ok(Math.abs(sd / sigma - 0.88) < 0.03, `spread ${(sd / sigma).toFixed(3)}σ`);
  const inside = xs.filter((x) => Math.abs(x) < sigma).length / xs.length;
  assert.ok(Math.abs(inside - P.aimWithin(sigma, sigma)) < 0.02, `within ±σ: ${inside.toFixed(3)} against ${P.aimWithin(sigma, sigma).toFixed(3)}`);
  seed = 7;
  assert.deepEqual(Array.from({ length: 50 }, () => P.aimDeviation(sigma, rnd)), xs.slice(0, 50));
});

test('P12-15: the area drawn and the shot read one spread; the area sits on the lead point or the pointer; no second roll', () => {
  const { CL, g, h } = range('short_bow', [['looter', 200, 0]], { seed: 3 });
  g.loadout.ammo[g.loadout.which] = 999;
  Object.assign(g.enemies[0], { hp: 1e9, maxhp: 1e9 }); // it stands through every shot
  // Assisted: the area at the target (standing: its lead is itself), as wide as the spread allows.
  g.attackHeld = true;
  step(CL, h.ranged.draw + 0.6);
  const a = g.aimArea;
  assert.ok(a, 'drawn while drawing');
  assert.deepEqual([Math.round(a.x), Math.round(a.y)], [300, 300]);
  assert.equal(a.actual, CL.combat.aimSigma(h, { x: a.x, y: a.y }));
  assert.ok(Math.abs(a.sigma / a.actual - 1) < 0.02, 'settled: what it shows is the spread');
  assert.ok(Math.abs(a.half - 200 * Math.tan(CL.tuning.get('aim.clip') * a.sigma)) < 1e-9);
  g.attackHeld = false;
  CL.combat.update(0.02);
  assert.equal(g.lastAim.sigma, a.actual, 'the shot sampled from the same spread');
  assert.equal(g.aimArea, null, 'gone once loosed');
  // Every shot's deviation inside the area; many shots spread as it says.
  const offs = [];
  for (let i = 0; i < 60; i++) {
    const { aim, arrow } = fire(CL, g, h);
    offs.push(aim.off);
    assert.ok(Math.abs(aim.off) <= CL.tuning.get('aim.clip') * aim.sigma + 1e-12);
    assert.ok(Math.abs(Math.atan2(arrow.dy, arrow.dx) - aim.line - aim.off) < 1e-9, 'the arrow flies on the sampled line');
  }
  assert.ok(new Set(offs.map((x) => x.toFixed(6))).size > 50, 'a fresh deviation each shot');
  // Manual: the area on the pointer.
  g.aimPoint = { x: 100, y: 450, touch: false };
  CL.settings.set('aimMouse', true);
  g.attackHeld = true;
  step(CL, h.ranged.draw + 0.1);
  assert.deepEqual([g.aimArea.x, g.aimArea.y], [100, 450]);
  g.attackHeld = false;
  CL.combat.update(0.02);
  // No second roll: with no spread every shot flies at its mark.
  g.aimPoint = null;
  CL.tuning.set('aim.base', 0);
  CL.tuning.set('aim.walk', 0);
  for (let i = 0; i < 10; i++) assert.equal(Math.abs(fire(CL, g, h).aim.off), 0);
});

test('P12-15: walking widens the area, and it steadies a quarter second after you stop; very close, small but never nothing', () => {
  const { CL, g, h } = range('short_bow', [['looter', 200, 0]]); // inside the effective range: the distance adds nothing
  g.attackHeld = true;
  step(CL, h.ranged.draw + 0.2);
  const still = g.aimArea.actual;
  g.hold.KeyD = true; // towards the foe (the assisted target stays in front)
  step(CL, 0.1);
  const walking = g.aimArea.actual;
  assert.ok(walking > still + 0.02, `walking ${walking.toFixed(3)} > still ${still.toFixed(3)}`);
  g.hold.KeyD = false;
  step(CL, 0.1);
  assert.ok(g.aimArea.actual > still && g.aimArea.actual < walking, 'steadying');
  step(CL, 0.3);
  assert.ok(Math.abs(g.aimArea.actual - still) < 1e-9, 'steady again');
  // Very close: tiny, never zero.
  const near = range('short_bow', [['looter', 4, 0]]);
  near.g.attackHeld = true;
  step(near.CL, near.h.ranged.draw + 0.1);
  if (near.g.aimArea) assert.ok(near.g.aimArea.half >= CL.combat.AIM_MIN_PX);
});

test('P12-15: seeded battles shoot the same; a rank-1 archer still hits a group, a still rank-15 one a single foe', () => {
  const run = (archery, foes) => {
    const { CL, g, h } = range('short_bow', foes, { seed: 11, setup: (_L, c) => (c.character.skills.archery = archery) });
    g.loadout.ammo[g.loadout.which] = 999;
    const offs = [];
    let hits = 0;
    for (let i = 0; i < 40; i++) {
      g.enemies.forEach((e, j) => {
        Object.assign(e, { alive: true, hp: 9999, maxhp: 9999, x: 100 + foes[j][1], y: 300 + foes[j][2] });
      });
      const before = g.enemies.reduce((t, e) => t + e.hp, 0);
      offs.push(fire(CL, g, h).aim.off);
      step(CL, 1.2);
      if (g.enemies.reduce((t, e) => t + e.hp, 0) < before) hits++;
    }
    return { offs, hits };
  };
  const single = [['looter', 220, 0]];
  assert.deepEqual(run(15, single).offs, run(15, single).offs, 'seeded: the same deviations');
  const skilled = run(15, single).hits;
  const green = run(1, single).hits;
  const group = run(1, [['looter', 220, 0], ['looter', 220, 30], ['looter', 220, -30], ['looter', 240, 15], ['looter', 240, -15]]).hits;
  assert.ok(skilled >= 34, `rank 15, still, at 220: ${skilled}/40`);
  assert.ok(green < skilled, `rank 1 less sure (${green}/40)`);
  assert.ok(group >= 36, `rank 1 into a group: ${group}/40`);
});

