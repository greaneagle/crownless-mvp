// P16-04 (D-P16c): the cheaper battle searches answer exactly as the plain ones they replaced. The plain
// versions are written out here (9.5.0's code), and run beside the new ones on seeded random crowds, on
// edges and ties, and inside live battles. Then six more whole battles, frame by frame, against
// tests/fixtures/p16/combat-trace.json (recorded from 9.5.0's code; tests/p16-trace.test.js has the first four).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, mulberry } = require('./helpers/load');
const { MORE, MORE_FILE, compare, recorded, setup, act, DT, DTS } = require('../scripts/p16-trace');

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const R = 12; // UNIT_RADIUS

// ---- 9.5.0's separation and obstacle checks, over the whole list ----
const plainInside = (o, x, y, pad = 0) => {
  if (o.shape === 'circle') return Math.hypot(x - o.x, y - o.y) < o.r + pad;
  const dx = Math.max(o.x - x, 0, x - (o.x + o.w));
  const dy = Math.max(o.y - y, 0, y - (o.y + o.h));
  return Math.hypot(dx, dy) < pad || (dx === 0 && dy === 0);
};
function plainResolve(u, obstacles, b) {
  for (let pass = 0; pass < 4; pass++) {
    for (const o of obstacles) {
      if (o.shape === 'circle') {
        const dx = u.x - o.x;
        const dy = u.y - o.y;
        const d = Math.hypot(dx, dy);
        const min = o.r + R;
        if (d >= min) continue;
        const [nx, ny] = d < 1e-6 ? [1, 0] : [dx / d, dy / d];
        u.x = o.x + nx * min;
        u.y = o.y + ny * min;
      } else {
        const cx = clamp(u.x, o.x, o.x + o.w);
        const cy = clamp(u.y, o.y, o.y + o.h);
        const dx = u.x - cx;
        const dy = u.y - cy;
        const d = Math.hypot(dx, dy);
        if (d >= R) continue;
        if (d > 1e-6) {
          u.x = cx + (dx / d) * R;
          u.y = cy + (dy / d) * R;
        } else {
          const [dist, ex, ey] = [
            [u.x - o.x, -1, 0],
            [o.x + o.w - u.x, 1, 0],
            [u.y - o.y, 0, -1],
            [o.y + o.h - u.y, 0, 1],
          ].sort((p, q) => p[0] - q[0])[0];
          u.x += ex * (dist + R);
          u.y += ey * (dist + R);
        }
      }
    }
    u.x = clamp(u.x, b.minX, b.maxX);
    u.y = clamp(u.y, b.minY, b.maxY);
    if (!obstacles.some((o) => plainInside(o, u.x, u.y, R - 0.01))) return;
  }
}
function plainSeparate(units, S, passes, obstacles, b) {
  const live = units.filter((u) => u?.alive);
  if (live.length < 2) return 0;
  const cellOf = (v) => Math.floor(v / S);
  const mass = (u) => (u.role === 'hero' ? 3 : u.mounted ? 2 : 1);
  const grid = new Map();
  live.forEach((u, i) => {
    const k = `${cellOf(u.x)},${cellOf(u.y)}`;
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push({ u, i });
  });
  const moved = new Set();
  let pushes = 0;
  live.forEach((u, i) => {
    const cx = cellOf(u.x);
    const cy = cellOf(u.y);
    for (let gx = cx - 1; gx <= cx + 1; gx++)
      for (let gy = cy - 1; gy <= cy + 1; gy++)
        for (const { u: v, i: j } of grid.get(`${gx},${gy}`) || []) {
          if (j <= i || passes(u, v)) continue;
          let dx = v.x - u.x;
          let dy = v.y - u.y;
          let d = Math.hypot(dx, dy);
          if (d >= S) continue;
          if (d < 1e-6) {
            const a = (i * 2.399963 + j * 1.3) % (Math.PI * 2);
            [dx, dy, d] = [Math.cos(a), Math.sin(a), 1];
          }
          const shove = (S - Math.min(d, S)) * 0.5;
          const [nx, ny] = [dx / d, dy / d];
          const [mu, mv] = [mass(u), mass(v)];
          u.x -= nx * shove * (mv / (mu + mv));
          u.y -= ny * shove * (mv / (mu + mv));
          v.x += nx * shove * (mu / (mu + mv));
          v.y += ny * shove * (mu / (mu + mv));
          moved.add(u).add(v);
          pushes++;
        }
  });
  for (const u of moved) {
    u.x = clamp(u.x, b.minX, b.maxX);
    u.y = clamp(u.y, b.minY, b.maxY);
    plainResolve(u, obstacles, b);
  }
  return pushes;
}

const at = (list) => list.map((u) => [u.x, u.y]);
const crowd = (rand, n, w, h, x0 = 0, y0 = 0) =>
  Array.from({ length: n }, (_, i) => {
    const grid = rand() < 0.3; // some exactly on the squares' edges, and some on the very same spot
    const x = x0 + rand() * w;
    const y = y0 + rand() * h;
    return { id: i, x: grid ? Math.round(x / 12) * 12 : x, y: grid ? Math.round(y / 12) * 12 : y, alive: rand() > 0.1, team: rand() < 0.5 ? 'ally' : 'enemy', role: i ? 'infantry' : 'hero', mounted: rand() < 0.25, momentum: rand(), overrun: 0 };
  });

test('separation moves every crowd exactly as the plain version does, step after step', () => {
  const { CL } = loadGame();
  const U = CL.units;
  const rand = mulberry(1604);
  let pushes = 0;
  const open = { minX: -1e9, maxX: 1e9, minY: -1e9, maxY: 1e9 };
  // Tight, loose, below zero, and spread wider than the kept grid (two crowds far apart).
  for (const [n, w, h, x0, y0, far] of [[30, 60, 60, 300, 300], [200, 300, 200, 200, 100], [150, 200, 200, -100, -100], [60, 80, 80, 0, 0, 200000], [2, 6, 6, 50, 50]])
    for (let k = 0; k < 12; k++) {
      CL.game.battleMap = { obstacles: [], bounds: open };
      const a = crowd(rand, n, w, h, x0, y0);
      if (far) for (let i = 0; i < n; i += 2) [a[i].x, a[i].y] = [a[i].x + far, a[i].y + far];
      const b = structuredClone(a);
      for (let step = 0; step < 6; step++) {
        const got = U.separate(a);
        assert.equal(got, plainSeparate(b, U.SPACING, U.passesThrough, [], open));
        assert.deepEqual(at(a), at(b));
        pushes += got;
      }
    }
  assert.ok(pushes > 5000, 'they did crowd');
});

test('walls: every point and every push is as the plain full scan answers', () => {
  const { CL } = loadGame();
  const U = CL.units;
  const rand = mulberry(1605);
  const b = { minX: 47, maxX: 700, minY: 65, maxY: 500 };
  let touched = 0;
  for (let k = 0; k < 40; k++) {
    // Whole numbers, so that points and edges meet exactly; under 30 obstacles, as the siege has.
    const obstacles = Array.from({ length: 5 + Math.floor(rand() * 20) }, () => {
      const [x, y] = [Math.round(60 + rand() * 600), Math.round(70 + rand() * 400)];
      return rand() < 0.5 ? { shape: 'circle', x, y, r: Math.round(6 + rand() * 30), blocksArrows: rand() > 0.3 } : { shape: 'rect', x, y, w: Math.round(8 + rand() * 90), h: Math.round(8 + rand() * 90) };
    });
    CL.game.battleMap = { obstacles, bounds: b };
    for (let i = 0; i < 300; i++) {
      const whole = rand() < 0.5;
      const x = whole ? Math.round(rand() * 740) : rand() * 740;
      const y = whole ? Math.round(rand() * 540) : rand() * 540;
      assert.equal(U.blocked(x, y), obstacles.some((o) => plainInside(o, x, y, R)));
      assert.equal(U.arrowBlocked(x, y), obstacles.some((o) => o.blocksArrows !== false && plainInside(o, x, y)));
      const [u, v] = [{ x, y }, { x, y }];
      U.resolveObstacles(u);
      plainResolve(v, obstacles, b);
      assert.deepEqual(u, v);
      if (u.x !== x || u.y !== y) touched++;
    }
  }
  assert.ok(touched > 2000, 'many were pushed out');
});

test('the cheap distance test never rules out what the exact one keeps', () => {
  const { CL } = loadGame();
  const rand = mulberry(1606);
  for (let i = 0; i < 20000; i++) {
    const r = rand() * 200;
    const a = rand() * Math.PI * 2;
    const from = { x: rand() * 4000, y: rand() * 2000 };
    const to = { x: from.x + Math.cos(a) * r, y: from.y + Math.sin(a) * r }; // on the edge, give or take a rounding
    if (CL.units.beyond(from, to, r)) assert.ok(Math.hypot(to.x - from.x, to.y - from.y) > r);
  }
  assert.equal(CL.units.beyond({ x: 0, y: 0 }, { x: 0, y: 0 }, 0), false);
  assert.equal(CL.units.beyond({ x: 0, y: 0 }, { x: 3, y: 4 }, 5), false);
  assert.equal(CL.units.beyond({ x: 0, y: 0 }, { x: 3, y: 4 }, 4.9), true);
});

/** 9.5.0's choice of an enemy's target, over fresh lists. */
function plainTarget(CL, g, u) {
  const E = CL.combat.ENEMY;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const foes = [g.hero, ...g.allies, ...(g.wagon?.alive ? [g.wagon] : [])].filter((v) => v?.alive);
  if (!foes.length) return null;
  const h = g.hero;
  const alone = h?.alive && !g.allies.some((a) => a.alive && !a.routing && dist(a, h) < E.aloneRadius);
  const nearest = Math.min(...foes.map((v) => dist(u, v)));
  let [best, score] = [null, Infinity];
  for (const v of foes) {
    const d = dist(u, v);
    let pull = 0;
    if (v.wagon) pull = CL.objective.enemyPull(u, v, Math.min(...foes.filter((f) => !f.wagon).map((f) => dist(u, f))));
    else {
      if (d > nearest + E.preferRange) continue;
      if (v.role === 'archer') pull = v.screened ? -CL.formations.SCREEN.penalty : Math.max(pull, E.prefer.archer);
      if (v.hp < v.maxhp * E.woundedAt) pull = Math.max(pull, E.prefer.wounded);
      if (v === h && alone) pull = Math.max(pull, E.prefer.heroAlone);
    }
    if (d - pull < score) [best, score] = [v, d - pull];
  }
  return best;
}

/** 9.5.0's place in the loose ranks. */
function plainPlace(CL, g, u) {
  const F = CL.groups.FORM;
  const div = u.div || u.role;
  const mates = g.allies.filter((a) => a.alive && (a.div || a.role) === div && !a.companion && !a.outside);
  const i = Math.max(0, mates.indexOf(u));
  const files = Math.min(F.perRank, mates.length);
  const c = CL.groups.followAnchor(g, div);
  return { x: c.x - Math.floor(i / F.perRank) * F.rankGap, y: c.y + ((i % F.perRank) - (files - 1) / 2) * F.fileGap };
}

for (const name of ['escort-60', 'hero-60', 'squares-80'])
  test(`in the ${name} battle every search made mid-step answers as the plain one`, () => {
    const { CL, g, sc } = setup(name);
    const seen = { targets: 0, places: 0, fallen: 0 };
    // Asked in the middle of the fighters' moves, as they stand at that moment: after every blow, and every place.
    const check = () => {
      const side = [g.hero, ...g.allies, ...(g.wagon?.alive ? [g.wagon] : [])];
      const e = g.enemies.find((x) => x.alive);
      if (e) assert.deepEqual(Array.from(CL.combat.opponentsOf(e), (v) => v.id), side.map((v) => v.id));
      for (const x of g.enemies) {
        if (!x.alive) continue;
        assert.equal(CL.combat.enemyTarget(x)?.id, plainTarget(CL, g, x)?.id);
        seen.targets++;
      }
    };
    const { followSlot } = CL.groups;
    CL.groups.followSlot = (gg, u) => {
      const got = followSlot(gg, u);
      if (!CL.formations.slot(gg, u)) assert.deepEqual({ ...got }, plainPlace(CL, gg, u));
      seen.places++;
      return got;
    };
    const { onContact } = CL.report;
    CL.report.onContact = (...args) => {
      check();
      return onContact(...args);
    };
    for (let i = 0; i < 700 && g.mode === 'battle'; i++) {
      act(CL, g, sc, i);
      CL.combat.update(sc.uneven ? DTS[i % DTS.length] : DT);
      if (i % 10 === 0) check();
    }
    seen.fallen = [...g.allies, ...g.enemies].filter((u) => !u.alive).length;
    assert.ok(seen.targets > 1000 && seen.fallen > (name === 'hero-60' ? 0 : 5), JSON.stringify(seen));
    if (name !== 'hero-60') assert.ok(seen.places > 100, JSON.stringify(seen));
  });

test('the shared ranks close up the moment a soldier falls, and are not kept outside the pass', () => {
  const { CL, g } = setup('mixed-40');
  const foot = g.allies.filter((a) => a.div === 'infantry' && a.alive);
  const last = foot[foot.length - 1];
  CL.groups.keepRanks(true);
  const before = CL.groups.followSlot(g, last);
  foot[0].alive = false;
  CL.groups.fallen();
  const after = CL.groups.followSlot(g, last);
  assert.notDeepEqual(before, after);
  assert.deepEqual({ ...after }, plainPlace(CL, g, last));
  CL.groups.keepRanks(false);
  foot[1].alive = false; // no word given: counted afresh
  assert.deepEqual({ ...CL.groups.followSlot(g, last) }, plainPlace(CL, g, last));
});

test('the six recorded battles saw real fighting', () => {
  const rec = recorded(MORE_FILE);
  assert.deepEqual(Object.keys(rec.scenarios), Object.keys(MORE));
  for (const [name, r] of Object.entries(rec.scenarios)) assert.ok(r.summary.fallen > 10 && r.summary.rngCalls > 1000, name);
});
for (const name of Object.keys(MORE))
  test(`the ${name} battle is fought exactly as recorded, frame by frame`, () => {
    assert.equal(compare(name), null);
  });
