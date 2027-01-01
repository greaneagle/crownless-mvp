// @ts-check
/* Crownless units: construction, facing, swing phases and movement. Pure logic, no DOM. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const { rand, clamp, normalize } = CL.util;

  const BOUNDS = { minX: 47, maxX: 908, minY: 65, maxY: 490 };
  // A larger arena (PROTO-A, V2-05) brings its own movement bounds; one-screen maps use BOUNDS.
  const bounds = () => CL.game?.battleMap?.bounds || BOUNDS;
  const FACE_VECTORS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  // GDD §6 arcs, as minimum dot products against the facing vector.
  const ARC = {
    attack: Math.cos(Math.PI / 4), // 90° frontal swing
    block: Math.cos(Math.PI / 3), // 120° frontal shield cover
  };

  // GDD §6 one-handed sword timing (seconds): only the sword family's default now. Every unit's own
  // timing is its combat profile's (js/profile.js, P11-01).
  const SWING = CL.profile.DEFAULT_TIMING;

  let uid = 0;

  /**
   * Build a battle unit from a troop definition (data/troops.js).
   * `soldierId` links an allied unit back to its campaign roster entry.
   * @param {number} x @param {number} y @param {'ally' | 'enemy'} team @param {ContentId} troopId
   * @param {number | null} [soldierId] @returns {Unit}
   */
  function makeUnit(x, y, team, troopId, soldierId = null) {
    const t = CL.content.troop(troopId);
    const p = CL.profile.resolve({ troop: t.id }); // P11-01: the troop's combat profile
    return {
      id: ++uid,
      x,
      y,
      team,
      troop: t.id,
      role: t.role, // 'hero' | 'infantry' | 'archer' | 'cavalry'
      // P11-04: on a horse is a state, not a role (cavalry troops ride; the hero doesn't yet, P11-08).
      mounted: t.role === 'cavalry',
      mount: t.role === 'cavalry' ? t.look?.mount || null : null,
      soldierId,
      alive: true,
      hp: p.hp,
      maxhp: p.maxhp,
      speed: p.speed,
      damage: p.damage,
      armor: p.armor,
      reach: p.reach,
      ranged: p.ranged,
      profile: p,
      face: 'down',
      anim: rand(0, 1),
      swing: null, // { t, hit: [ids] } while a melee swing is in progress
      shot: 0, // archer release flash timer
      attackCooldown: rand(0, 0.4),
      guard: false,
      aiTimer: rand(0.05, 0.4),
      target: null,
      flash: 0,
      holdX: x,
      holdY: y,
      ground: false,
      downAt: 0,
    };
  }

  /** True when b lies inside a's frontal arc of the given minimum dot product. */
  function inArc(a, b, minDot) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const f = FACE_VECTORS[a.face];
    return dx * f[0] + dy * f[1] > Math.hypot(dx, dy) * minDot;
  }

  /**
   * P16-04: is b surely further from a than r, by the squares alone? The cheap test before the exact
   * distance: a hair's margin leaves every close call to the exact one, so no answer changes.
   */
  function beyond(a, b, r) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    return dx * dx + dy * dy > r * r * 1.000001;
  }

  /** 'windup' | 'active' | 'recovery' | null */
  function swingPhase(u) {
    return CL.profile.phaseOf(u); // the unit's own timing (P11-01)
  }

  /** Windup and active frames commit the unit: facing locks and block is unavailable. */
  function isCommitted(u) {
    const p = swingPhase(u);
    return p === 'windup' || p === 'active';
  }

  function faceFromVector(x, y) {
    if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'left' : 'right';
    return y < 0 ? 'up' : 'down';
  }

  function aim(u, v) {
    if (isCommitted(u)) return;
    u.face = faceFromVector(v.x - u.x, v.y - u.y);
  }

  // ---- Battle-map obstacles (GDD §8: shared collision system) ----

  const UNIT_RADIUS = 12; // a unit's footprint
  const FEELER = 34; // how far ahead AI soldiers look for obstacles
  const STEER_ANGLES = [0.5, 1.0, 1.5, 2.1];

  const obstacles = () => CL.game?.battleMap?.obstacles || [];

  // Large arenas (PROTO-A, V2-05) have a hundred or more obstacles: a uniform grid finds the few near a
  // point instead of checking them all. Each cell keeps obstacles in their original order, so results
  // are exactly those of the full scan. Small maps (the three battle maps, the town) skip the grid.
  const GRID_CELL = 128;
  const GRID_FROM = 30; // obstacles before a map gets a grid
  const GRID_PAD = UNIT_RADIUS + 4; // queries reach this far past a point
  const grids = new WeakMap();
  function gridOf(map) {
    let grid = grids.get(map);
    if (grid) return grid;
    grid = new Map();
    for (const o of map.obstacles) {
      const [x0, y0, x1, y1] = o.shape === 'circle' ? [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r] : [o.x, o.y, o.x + o.w, o.y + o.h];
      for (let cy = Math.floor((y0 - GRID_PAD) / GRID_CELL); cy <= Math.floor((y1 + GRID_PAD) / GRID_CELL); cy++) {
        for (let cx = Math.floor((x0 - GRID_PAD) / GRID_CELL); cx <= Math.floor((x1 + GRID_PAD) / GRID_CELL); cx++) {
          const k = cx * 65536 + cy;
          if (!grid.has(k)) grid.set(k, []);
          grid.get(k).push(o);
        }
      }
    }
    grids.set(map, grid);
    return grid;
  }
  const NONE = [];
  /** The obstacles that could touch a unit or arrow at (x, y). */
  function obstaclesNear(x, y) {
    const map = CL.game?.battleMap;
    const all = map?.obstacles || NONE;
    if (all.length < GRID_FROM) return all;
    return gridOf(map).get(Math.floor(x / GRID_CELL) * 65536 + Math.floor(y / GRID_CELL)) || NONE;
  }

  /** Is (x, y) inside obstacle o grown by pad? Rectangles grow with rounded corners, matching collision. */
  function inside(o, x, y, pad = 0) {
    // P16-04: a gap on one axis alone settles it (a distance is never less than either of its parts).
    if (o.shape === 'circle') {
      const [cx, cy, r] = [x - o.x, y - o.y, o.r + pad];
      if (cx >= r || cx <= -r || cy >= r || cy <= -r) return false;
      return Math.hypot(cx, cy) < r;
    }
    const dx = Math.max(o.x - x, 0, x - (o.x + o.w));
    if (dx > 0 && dx >= pad) return false;
    const dy = Math.max(o.y - y, 0, y - (o.y + o.h));
    if (dy > 0 && dy >= pad) return false;
    return Math.hypot(dx, dy) < pad || (dx === 0 && dy === 0);
  }

  /** Would a unit standing at (x, y) overlap any obstacle? */
  const blocked = (x, y) => touches(x, y, UNIT_RADIUS);
  function touches(x, y, pad) {
    const near = obstaclesNear(x, y);
    for (let i = 0; i < near.length; i++) if (inside(near[i], x, y, pad)) return true;
    return false;
  }

  /**
   * Push a unit out of every obstacle it overlaps (so movement slides along edges). Repeats a few
   * times: where two walls meet, leaving one can put the unit inside the other.
   */
  function resolveObstacles(u) {
    for (let pass = 0; pass < 4; pass++) {
      // P16-04: nothing touched and nothing clamped: the check below could only say the same.
      if (!resolveOnce(u) || !touches(u.x, u.y, UNIT_RADIUS - 0.01)) return;
    }
  }

  // P16-04: this far off on one axis an obstacle can't touch a unit (a hair over, so rounding never decides it).
  const CLEAR = UNIT_RADIUS + 1e-6;

  /** One pass over the obstacles near a unit. Returns whether it moved the unit. */
  function resolveOnce(u) {
    const [wasX, wasY] = [u.x, u.y];
    const near = obstaclesNear(u.x, u.y);
    for (let i = 0; i < near.length; i++) {
      const o = near[i];
      if (o.shape === 'circle') {
        const dx = u.x - o.x;
        const dy = u.y - o.y;
        const far = o.r + CLEAR;
        if (dx > far || dx < -far || dy > far || dy < -far) continue;
        const d = Math.hypot(dx, dy);
        const min = o.r + UNIT_RADIUS;
        if (d >= min) continue;
        const [nx, ny] = d < 1e-6 ? [1, 0] : [dx / d, dy / d];
        u.x = o.x + nx * min;
        u.y = o.y + ny * min;
      } else {
        if (u.x > o.x + o.w + CLEAR || u.x < o.x - CLEAR || u.y > o.y + o.h + CLEAR || u.y < o.y - CLEAR) continue;
        const cx = clamp(u.x, o.x, o.x + o.w);
        const cy = clamp(u.y, o.y, o.y + o.h);
        const dx = u.x - cx;
        const dy = u.y - cy;
        const d = Math.hypot(dx, dy);
        if (d >= UNIT_RADIUS) continue;
        if (d > 1e-6) {
          u.x = cx + (dx / d) * UNIT_RADIUS;
          u.y = cy + (dy / d) * UNIT_RADIUS;
        } else {
          // Centre inside the rectangle: leave through the nearest side.
          const exits = [
            [u.x - o.x, -1, 0],
            [o.x + o.w - u.x, 1, 0],
            [u.y - o.y, 0, -1],
            [o.y + o.h - u.y, 0, 1],
          ].sort((a, b) => a[0] - b[0]);
          const [dist, ex, ey] = exits[0];
          u.x += ex * (dist + UNIT_RADIUS);
          u.y += ey * (dist + UNIT_RADIUS);
        }
      }
    }
    keepIn(u, bounds());
    return u.x !== wasX || u.y !== wasY;
  }

  /** Keep a unit inside the arena's movement bounds. */
  function keepIn(u, b) {
    u.x = clamp(u.x, b.minX, b.maxX);
    u.y = clamp(u.y, b.minY, b.maxY);
  }

  /**
   * AI steering: if the way ahead is blocked, turn by increasing angles toward the side that is
   * free, remembering the chosen side so the unit doesn't dither.
   */
  function steer(u, vx, vy) {
    if (!obstacles().length || !blocked(u.x + vx * FEELER, u.y + vy * FEELER)) {
      u.steerSide = 0;
      return [vx, vy];
    }
    const sides = u.steerSide ? [u.steerSide, -u.steerSide] : [1, -1];
    for (const a of STEER_ANGLES) {
      for (const s of sides) {
        const c = Math.cos(a * s);
        const sn = Math.sin(a * s);
        const rx = vx * c - vy * sn;
        const ry = vx * sn + vy * c;
        if (!blocked(u.x + rx * FEELER, u.y + ry * FEELER) && !blocked(u.x + rx * FEELER * 0.5, u.y + ry * FEELER * 0.5)) {
          u.steerSide = s;
          return [rx, ry];
        }
      }
    }
    return [vx, vy];
  }

  // ---- Bodies: soldiers crowd but don't stack (owner playtest finding F-2) ----

  // Two living units closer than SPACING push apart. SPACING is half of two footprints (12 px):
  // shoulder to shoulder, with plenty of overlap in a melee scrum (owner request after 0.36.0's
  // 0.7 felt too loose), but twenty soldiers can no longer share one spot.
  const SPACING = UNIT_RADIUS * 2 * 0.5;
  const PUSH = 0.5; // share of an overlap removed each frame: firm but smooth, no jitter
  // Heavier units give way less: the hero isn't shoved around by their own soldiers, riders less than footmen.
  /** P11-04: is this fighter on a horse? (A state: `u.mounted`, from the troop for now.) */
  const mounted = (u) => Boolean(u?.mounted);
  /**
   * P11-18: on a field horses can't go (the walls: the map's `mounts: false`), a rider fights on foot,
   * at a foot soldier's pace, with the same weapon. The hero's own horse is P11-08's (js/gear.js).
   * @param {any} u @param {any} [map] the battle map (the current one by default)
   */
  const AFOOT = { speed: 90 };
  function afoot(u, map = CL.game?.battleMap) {
    if (map?.mounts !== false || !u?.mounted || u.role === 'hero') return u;
    Object.assign(u, { mounted: false, mount: null, afoot: true, speed: Math.min(u.speed, AFOOT.speed) });
    return u;
  }
  const mass = (u) => (u.role === 'hero' ? 3 : mounted(u) ? 2 : 1);
  const GOLDEN = 2.399963; // spreads units that stand on exactly the same point, deterministically
  // GDD §7: cavalry "accelerate toward a target, pass through, and turn for another run". A rider at
  // charge speed (or riding on after a pass) goes through enemy bodies; it still keeps clear of its own side.
  const CHARGE_THROUGH = 0.6; // = CAVALRY.chargeMomentum in combat.js
  const charging = (u) => mounted(u) && (u.overrun > 0 || (u.momentum || 0) >= CHARGE_THROUGH);
  const passesThrough = (u, v) => u.team !== v.team && (charging(u) || charging(v));

  // P16-04: separation's grid, kept from step to step: `heads` holds the first unit (its index + 1) of each
  // SPACING-sized square over the living units' own box, `next` the one after it in the same square, in
  // the list's order. Only the squares used are cleared again.
  const MAX_CELLS = 1 << 20; // a wider box than this (8 MB) uses the plain Map below
  let heads = new Int32Array(1 << 14);
  let next = new Int32Array(256);
  let cellAt = new Int32Array(256);
  let free = true; // the scratch is one step's at a time

  /**
   * One separation step over the living units. A uniform grid with SPACING-sized cells means each
   * unit only checks its own and neighbouring cells, so the cost grows with the number of units, not
   * with every pair. Returns how many pairs were pushed apart.
   * P16-04: units move during the pass, so the order of the visits is part of the fight: each unit in
   * the list's order, then the squares column by column, then each square's units in the list's order.
   * @param {Unit[]} units @returns {number}
   */
  function separate(units) {
    const live = [];
    for (const u of units) if (u?.alive) live.push(u);
    const n = live.length;
    if (n < 2) return 0;
    let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const u of live) {
      x0 = Math.min(x0, u.x);
      x1 = Math.max(x1, u.x);
      y0 = Math.min(y0, u.y);
      y1 = Math.max(y1, u.y);
    }
    const left = Math.floor(x0 / SPACING);
    const top = Math.floor(y0 / SPACING);
    const cols = Math.floor(x1 / SPACING) - left + 1;
    const rows = Math.floor(y1 / SPACING) - top + 1;
    if (!free || !(cols * rows <= MAX_CELLS)) return separateFar(live); // also a position that isn't a number
    free = false;
    try {
      if (heads.length < cols * rows) heads = new Int32Array(cols * rows);
      if (next.length < n) [next, cellAt] = [new Int32Array(n * 2), new Int32Array(n * 2)];
      // Last to first, so that each square's chain runs in the list's order.
      for (let i = n - 1; i >= 0; i--) {
        const k = (Math.floor(live[i].x / SPACING) - left) * rows + Math.floor(live[i].y / SPACING) - top;
        cellAt[i] = k;
        next[i] = heads[k];
        heads[k] = i + 1;
      }
      let pushes = 0;
      const moved = new Uint8Array(n);
      for (let i = 0; i < n; i++) {
        const u = live[i];
        const cx = Math.floor(u.x / SPACING) - left; // where it stands now: earlier pairs may have moved it
        const cy = Math.floor(u.y / SPACING) - top;
        for (let gx = Math.max(0, cx - 1); gx <= cx + 1 && gx < cols; gx++) {
          for (let gy = Math.max(0, cy - 1); gy <= cy + 1 && gy < rows; gy++) {
            for (let e = heads[gx * rows + gy]; e; e = next[e - 1]) {
              if (e - 1 <= i || !shovePair(u, live[e - 1], i, e - 1)) continue; // each pair once
              moved[i] = 1;
              moved[e - 1] = 1;
              pushes++;
            }
          }
        }
      }
      const b = bounds();
      for (let i = 0; i < n; i++) if (moved[i]) settle(live[i], b);
      return pushes;
    } finally {
      for (let i = 0; i < n; i++) heads[cellAt[i]] = 0;
      free = true;
    }
  }

  /** Push two overlapping units apart (the lighter one more). False when they don't touch, or ride through. */
  function shovePair(u, v, i, j) {
    let dx = v.x - u.x;
    let dy = v.y - u.y;
    if (dx >= SPACING || dx <= -SPACING || dy >= SPACING || dy <= -SPACING) return false; // too far on one axis alone
    let d = Math.hypot(dx, dy);
    if (d >= SPACING || passesThrough(u, v)) return false; // charging riders ride through
    if (d < 1e-6) {
      const a = (i * GOLDEN + j * 1.3) % (Math.PI * 2);
      [dx, dy, d] = [Math.cos(a), Math.sin(a), 1];
    }
    const shove = (SPACING - Math.min(d, SPACING)) * PUSH;
    const [nx, ny] = [dx / d, dy / d];
    const [mu, mv] = [mass(u), mass(v)];
    u.x -= nx * shove * (mv / (mu + mv));
    u.y -= ny * shove * (mv / (mu + mv));
    v.x += nx * shove * (mu / (mu + mv));
    v.y += ny * shove * (mu / (mu + mv));
    return true;
  }

  /** After the shoving: inside the arena, and a crowd never squeezes anyone into a wall. */
  function settle(u, b) {
    keepIn(u, b);
    resolveObstacles(u);
  }

  /** The same step for units spread wider than the kept grid: the squares in a Map. @param {Unit[]} live */
  function separateFar(live) {
    const cellOf = (v) => Math.floor(v / SPACING);
    const grid = new Map();
    live.forEach((u, i) => {
      const k = `${cellOf(u.x)},${cellOf(u.y)}`;
      const bucket = grid.get(k);
      if (bucket) bucket.push(i);
      else grid.set(k, [i]);
    });
    const moved = new Set();
    let pushes = 0;
    live.forEach((u, i) => {
      const cx = cellOf(u.x);
      const cy = cellOf(u.y);
      for (let gx = cx - 1; gx <= cx + 1; gx++) {
        for (let gy = cy - 1; gy <= cy + 1; gy++) {
          for (const j of grid.get(`${gx},${gy}`) || NONE) {
            if (j <= i || !shovePair(u, live[j], i, j)) continue;
            moved.add(u).add(live[j]);
            pushes++;
          }
        }
      }
    });
    for (const u of moved) settle(u, bounds());
    return pushes;
  }

  /**
   * P9-B1: "is any of these within r of a point?" without testing every one: the list goes into a grid
   * of `cell`-sized squares once, and a query looks only at the squares that reach the point. The
   * answer is exactly the plain test's (a distance strictly under r). For the checks that ran every
   * fighter against every opponent: morale's regrouping and giving up, the group states, sight.
   * @param {{ x: number, y: number }[]} list @param {number} [cell]
   */
  function proximity(list, cell = 128) {
    const cells = new Map();
    const keyOf = (cx, cy) => (cx + 4096) * 8192 + (cy + 4096);
    for (const v of list) {
      const k = keyOf(Math.floor(v.x / cell), Math.floor(v.y / cell));
      const bucket = cells.get(k);
      if (bucket) bucket.push(v);
      else cells.set(k, [v]);
    }
    return {
      /** Is any within `r` of (x, y)? @param {number} x @param {number} y @param {number} r */
      any(x, y, r) {
        if (!cells.size) return false;
        const [x0, x1, y0, y1] = [Math.floor((x - r) / cell), Math.floor((x + r) / cell), Math.floor((y - r) / cell), Math.floor((y + r) / cell)];
        for (let cx = x0; cx <= x1; cx++) {
          for (let cy = y0; cy <= y1; cy++) {
            for (const v of cells.get(keyOf(cx, cy)) || NONE) if (Math.hypot(v.x - x, v.y - y) < r) return true;
          }
        }
        return false;
      },
    };
  }

  /** Does a flying arrow at (x, y) hit cover that stops arrows (trees, walls, crates)? */
  function arrowBlocked(x, y) {
    const near = obstaclesNear(x, y);
    for (let i = 0; i < near.length; i++) if (near[i].blocksArrows !== false && inside(near[i], x, y)) return true;
    return false;
  }

  /** Distance from (px, py) to the segment a–b. */
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }

  /**
   * Is (x, y) in a slow zone? A rectangle (the fixed ford, a ladder); P15-02: an ellipse (a marsh pool),
   * or a river along its line (`line`, half-width `hw`) less its crossings (`clear` strips, full speed).
   */
  function inZone(z, x, y) {
    if (z.line) {
      const b = z.box;
      if (b && (x < b[0] || x > b[2] || y < b[1] || y > b[3])) return false;
      let near = false;
      for (let i = 1; i < z.line.length && !near; i++) near = segDist(x, y, z.line[i - 1][0], z.line[i - 1][1], z.line[i][0], z.line[i][1]) <= z.hw;
      return near && !(z.clear || []).some((c) => segDist(x, y, c.x1, c.y1, c.x2, c.y2) <= c.r);
    }
    if (z.rx) return ((x - z.x) / z.rx) ** 2 + ((y - z.y) / z.ry) ** 2 <= 1;
    return x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h;
  }

  /**
   * How fast a unit can move where it stands: a map's `slow` ground (a ford's shallows, W-05a; a
   * generated field's river or marsh, P15-02) gives its factor; anywhere else 1.
   */
  function groundFactor(x, y) {
    for (const z of CL.game?.battleMap?.slow || []) if (inZone(z, x, y)) return z.factor;
    return 1;
  }

  function move(u, dx, dy, dt) {
    let [vx, vy] = normalize(dx, dy);
    if (Math.abs(dx) + Math.abs(dy) < 0.5) return;
    if (u.role !== 'hero') [vx, vy] = steer(u, vx, vy); // the player steers the hero
    const speed = u.speed * groundFactor(u.x, u.y);
    const b = bounds();
    u.x = clamp(u.x + vx * speed * dt, b.minX, b.maxX);
    u.y = clamp(u.y + vy * speed * dt, b.minY, b.maxY);
    resolveObstacles(u);
    if (!isCommitted(u)) u.face = faceFromVector(vx, vy);
    u.anim += dt * 6;
  }

  /** Shove u by distance px directly away from point (sx, sy), within the arena. */
  function push(u, sx, sy, distance) {
    const [vx, vy] = normalize(u.x - sx, u.y - sy);
    u.x = clamp(u.x + vx * distance, bounds().minX, bounds().maxX);
    u.y = clamp(u.y + vy * distance, bounds().minY, bounds().maxY);
    resolveObstacles(u);
  }

  CL.units = {
    mounted,
    afoot,
    AFOOT,
    charging, // P11-08: the mounted hero rides through foot by the same rule
    passesThrough,
    FACE_VECTORS,
    BOUNDS,
    proximity,
    ARC,
    SWING,
    UNIT_RADIUS,
    SPACING,
    separate,
    makeUnit,
    inArc,
    inZone,
    beyond,
    swingPhase,
    isCommitted,
    aim,
    move,
    groundFactor,
    push,
    inside,
    blocked,
    resolveObstacles,
    steer,
    arrowBlocked,
  };
})(typeof window !== 'undefined' ? window : globalThis);
