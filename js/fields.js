// @ts-check
/* Crownless: fields from the land (P15-02, Phase 15, D-P15a–f). A battlefield built from the land
 * around the fight (CL.site.at, P15-01), turned to face the foe and seeded per fight, in layers:
 *
 *   ground  grass, heath (hills), rough grass (mountains), marsh or forest floor, with patches
 *   forest  trees where the land has forest, thinning toward the open; a clearing in its middle when
 *           the fight is inside it; never a wall (the checks below prove a way through)
 *   river   along its real line, turned: through the middle when it runs between the armies, to one
 *           side when it runs beside them; wading it is the ford's half speed (D-P15d); the map's fords
 *           and bridges are full-speed strips across it, and a road meeting it crosses by a ford
 *   hills   rises (`high`) where the land has hills and at the map's drawn knolls; mountains add rocks
 *           and smaller rises
 *   marsh   pools that slow (`slow` ellipses) with reeds round them
 *   road    a track along the road's line: open ground, nothing placed on it
 *   coast   the sea along an edge the land meets it, beyond the field's bounds
 *   built   (P15-03) a settlement within reach stands along the edge on its side: a fort's curtain wall
 *           and towers, a town's wall and gatehouse or its outer houses and gardens, a village's houses,
 *           fences, haystack, well and cart, in its culture; a bridge is a span with low parapets
 *   finds   (P15-03, D-P15e) on open fields, about one in six (Debug-tunable): one or two of a lone tree,
 *           statue, wayside shrine, broken cart, standing stone, old well, cairn or stub of ruined wall
 *
 * Today's rules only (D-P15d): obstacles, `slow`, `high`, bounds and clear spawns. The generator draws
 * from its own stream (the seed), never the campaign's, so the same fight builds the same field.
 *
 * CL.arena.fromSite(site, seed, size, { small }) builds one; CL.arena.forEncounter(def) is how every
 * battle gets its map (a ready map, the land's field, or the named one); CL.arena.check(map) is the
 * "always fightable" test. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  /** The generator's numbers (provisional; the river's and road's widths are the field's, not the map's travel widths). */
  const LAND = {
    screens: 3, // a large field's screens across, before it grows with the battle size (as the fixed fields)
    riverHalf: 0.045, // a river's half-width, of the field's width (the fixed ford's is 0.06)
    streamHalf: 0.035, // the March's drawn river
    crossingHalf: 70, // px: half the width of a ford's or bridge's full-speed strip
    roadHalf: 26, // px: half a track's width
    treeStep: 170, // px: the forest's spacing (about the fixed forest's 9 trees and 4 bushes a screen)
    marshSlow: 0.6,
    maxRises: 6,
    openFloor: 0.7, // the share of the field a rider can stand on, at least
  };
  /** P15-03 (D-P15e, provisional): the share of open fields with a rare find or two. */
  const FINDS = { rate: 1 / 6, second: 0.3 };
  CL.tuning?.register('field.finds', { group: 'Battlefields', label: 'Open fields with a rare find', unit: 'share', help: 'P15-03: how often an open field has one or two rare finds (a lone tree, a statue, a shrine, a broken cart, a standing stone, an old well, a cairn, a ruined wall).', default: Math.round(FINDS.rate * 100) / 100, min: 0, max: 1, step: 0.01, kind: 'number' });
  /** The finds, each an obstacle shape and a look name (P15-04 paints them; until then the plain kit). */
  const FIND_KINDS = {
    lone_tree: { shape: 'circle', r: 26, blocksArrows: true, look: 'tree' },
    statue: { shape: 'circle', r: 16, blocksArrows: true, look: 'statue' },
    shrine: { shape: 'rect', w: 34, h: 26, blocksArrows: true, look: 'shrine' },
    broken_cart: { shape: 'rect', w: 66, h: 30, blocksArrows: false, look: 'broken_cart' },
    standing_stone: { shape: 'circle', r: 13, blocksArrows: true, look: 'standing_stone' },
    old_well: { shape: 'circle', r: 16, blocksArrows: false, look: 'well' },
    cairn: { shape: 'circle', r: 15, blocksArrows: false, look: 'cairn' },
    ruin: { shape: 'rect', w: 92, h: 22, blocksArrows: true, look: 'ruin' },
  };
  /**
   * The rare finds of a field (D-P15e): none unless it is open country and its own draw says so, then one
   * or two kinds. From a stream of the seed's own, so no other layer changes them.
   * @param {number} seed @param {string} kind the field's kind @returns {string[]}
   */
  function findsFor(seed, kind) {
    if (kind !== 'open') return [];
    const r = CL.arena.mulberry((seed ^ 0x5eed_f1d5) >>> 0);
    if (r() >= (CL.tuning?.get('field.finds') ?? FINDS.rate)) return [];
    const names = Object.keys(FIND_KINDS);
    const first = names[Math.floor(r() * names.length)];
    if (r() >= FINDS.second) return [first];
    const rest = names.filter((n) => n !== first);
    return [first, rest[Math.floor(r() * rest.length)]];
  }
  const FOOT = 12; // a unit's footprint (js/units.js)
  const HORSE = 20;

  /** Bilinear sample of the land grid: how much of `kinds` around field point (u, v), 0 to 1. */
  function sampler(grid, kinds) {
    const rows = grid.length;
    const cols = grid[0].length;
    const on = grid.map((row) => row.map((k) => (kinds.includes(k) ? 1 : 0)));
    return (u, v) => {
      const cx = Math.max(0, Math.min(cols - 1, ((u + 1) / 2) * (cols - 1)));
      const cy = Math.max(0, Math.min(rows - 1, ((v + 1) / 2) * (rows - 1)));
      const [c0, r0] = [Math.floor(cx), Math.floor(cy)];
      const [c1, r1] = [Math.min(cols - 1, c0 + 1), Math.min(rows - 1, r0 + 1)];
      const [fx, fy] = [cx - c0, cy - r0];
      return on[r0][c0] * (1 - fx) * (1 - fy) + on[r0][c1] * fx * (1 - fy) + on[r1][c0] * (1 - fx) * fy + on[r1][c1] * fx * fy;
    };
  }

  /** Smooth value noise over the field, 0 to 1, from the field's own stream. */
  function noise(rand, cols = 8, rows = 5) {
    const lat = Array.from({ length: rows + 1 }, () => Array.from({ length: cols + 1 }, rand));
    const ease = (t) => t * t * (3 - 2 * t);
    return (u, v) => {
      const cx = Math.max(0, Math.min(cols, ((u + 1) / 2) * cols));
      const cy = Math.max(0, Math.min(rows, ((v + 1) / 2) * rows));
      const [c0, r0] = [Math.min(cols - 1, Math.floor(cx)), Math.min(rows - 1, Math.floor(cy))];
      const [fx, fy] = [ease(cx - c0), ease(cy - r0)];
      const a = lat[r0][c0] * (1 - fx) + lat[r0][c0 + 1] * fx;
      const b = lat[r0 + 1][c0] * (1 - fx) + lat[r0 + 1][c0 + 1] * fx;
      return a * (1 - fy) + b * fy;
    };
  }

  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax;
    const dy = by - ay;
    const len2 = dx * dx + dy * dy || 1;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
    return Math.hypot(px - ax - t * dx, py - ay - t * dy);
  }
  /** Distance from a point to a polyline. */
  function lineDist(x, y, line) {
    let best = Infinity;
    for (let i = 1; i < line.length; i++) best = Math.min(best, segDist(x, y, line[i - 1][0], line[i - 1][1], line[i][0], line[i][1]));
    return best;
  }
  /** The nearest point on a polyline to (x, y), with the segment's direction. */
  function nearestOn(line, x, y) {
    let best = { d: Infinity, x: 0, y: 0, dx: 1, dy: 0 };
    for (let i = 1; i < line.length; i++) {
      const [ax, ay] = line[i - 1];
      const [bx, by] = line[i];
      const dx = bx - ax;
      const dy = by - ay;
      const len2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / len2));
      const [qx, qy] = [ax + t * dx, ay + t * dy];
      const d = Math.hypot(x - qx, y - qy);
      if (d < best.d) {
        const len = Math.sqrt(len2);
        best = { d, x: qx, y: qy, dx: dx / len, dy: dy / len };
      }
    }
    return best;
  }
  /** Where two polylines cross, if they do (the first crossing). */
  function crossingOf(a, b) {
    for (let i = 1; i < a.length; i++) {
      for (let j = 1; j < b.length; j++) {
        const [p, p2, q, q2] = [a[i - 1], a[i], b[j - 1], b[j]];
        const r = [p2[0] - p[0], p2[1] - p[1]];
        const s = [q2[0] - q[0], q2[1] - q[1]];
        const den = r[0] * s[1] - r[1] * s[0];
        if (Math.abs(den) < 1e-9) continue;
        const t = ((q[0] - p[0]) * s[1] - (q[1] - p[1]) * s[0]) / den;
        const w = ((q[0] - p[0]) * r[1] - (q[1] - p[1]) * r[0]) / den;
        if (t >= 0 && t <= 1 && w >= 0 && w <= 1) return [p[0] + t * r[0], p[1] + t * r[1]];
      }
    }
    return null;
  }

  /**
   * A line in field units, smoothed and wobbled a little (a river meanders, a track barely), and cut
   * to the field with one point beyond each edge. @param {number[][]} line @param {() => number} rand @param {number} wobble
   */
  function shapeLine(line, rand, wobble) {
    const out = [];
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.max(1, Math.ceil(len / 0.12));
      const [nx, ny] = [-(b[1] - a[1]) / (len || 1), (b[0] - a[0]) / (len || 1)];
      for (let j = i === 1 ? 0 : 1; j <= n; j++) {
        const t = j / n;
        const w = j === 0 || j === n ? 0 : (rand() - 0.5) * 2 * wobble;
        out.push([a[0] + (b[0] - a[0]) * t + nx * w, a[1] + (b[1] - a[1]) * t + ny * w]);
      }
    }
    const inside = (p) => Math.abs(p[0]) <= 1.15 && Math.abs(p[1]) <= 1.15;
    const first = out.findIndex(inside);
    if (first < 0) return null;
    let last = first;
    for (let i = out.length - 1; i > first; i--)
      if (inside(out[i])) {
        last = i;
        break;
      }
    return out.slice(Math.max(0, first - 1), Math.min(out.length, last + 2));
  }

  /** The value of a polyline's v where it crosses u (or null), and its u where it crosses v = 0. */
  function vAt(line, u) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      if ((a[0] - u) * (b[0] - u) <= 0 && a[0] !== b[0]) return a[1] + ((u - a[0]) / (b[0] - a[0])) * (b[1] - a[1]);
    }
    return null;
  }
  const uAtMiddle = (line) => vAt(line.map(([u, v]) => [v, u]), 0);

  /**
   * Place a river so the armies can form up (D-P15c, zoomed in): one beside them is kept to a side, clear
   * of both spawns; one across them is kept between them. @param {number[][]} line field units
   */
  function settleRiver(line, heroU, foeU, rand) {
    const [a, b] = [line[0], line[line.length - 1]];
    const along = Math.abs(b[1] - a[1]) < Math.abs(b[0] - a[0]) * 0.7;
    if (along) {
      const vs = [vAt(line, heroU), vAt(line, foeU), vAt(line, 0)].filter((v) => v != null);
      if (vs.some((v) => Math.abs(v) < 0.5)) {
        const mid = vAt(line, 0) ?? vs[0] ?? 0;
        const side = Math.sign(mid) || (rand() < 0.5 ? -1 : 1);
        const shift = side * 0.62 - mid;
        return { line: line.map(([u, v]) => [u, v + shift]), along: true };
      }
      return { line, along: true };
    }
    const mu = uAtMiddle(line);
    if (mu == null) return { line, along: false };
    const target = Math.max(-0.3, Math.min(0.3, mu));
    const shift = target - mu;
    return { line: line.map(([u, v]) => [u + shift, v]), along: false };
  }

  /** A bucket grid of obstacles for quick spacing checks. */
  function buckets(cell) {
    const map = new Map();
    const key = (x, y) => Math.floor(x / cell) * 65536 + Math.floor(y / cell);
    return {
      add(o) {
        const k = key(o.x, o.y);
        const list = map.get(k);
        if (list) list.push(o);
        else map.set(k, [o]);
      },
      near(x, y, gap) {
        const [cx, cy] = [Math.floor(x / cell), Math.floor(y / cell)];
        const reach = Math.ceil(gap / cell);
        for (let i = -reach; i <= reach; i++)
          for (let j = -reach; j <= reach; j++) {
            for (const o of map.get((cx + i) * 65536 + cy + j) || []) if (Math.hypot(o.x - x, o.y - y) < gap) return true;
          }
        return false;
      },
    };
  }

  /** The field's name and kind, from what it holds. */
  function nameOf(site, river, small) {
    const n = (k) => site.counts?.[k] || 0;
    const total = site.grid.length * site.grid[0].length;
    const middle = site.grid[(site.grid.length - 1) / 2][(site.grid[0].length - 1) / 2];
    let kind = 'open';
    let name = 'Open country';
    if (river) [kind, name] = ['river', river.along ? 'Riverbank' : 'River crossing'];
    else if (n('forest') / total >= 0.3) [kind, name] = ['forest', middle === 'forest' ? 'In the forest' : 'Forest edge'];
    else if ((n('hills') + n('mountain')) / total >= 0.3) [kind, name] = ['hills', n('mountain') > n('hills') ? 'Mountain slopes' : 'Hill country'];
    else if (n('marsh') / total >= 0.25) [kind, name] = ['marsh', 'Marsh'];
    else if (n('sea')) name = 'The coast';
    return { kind, name: small ? `${name} (small)` : name };
  }

  /**
   * A battlefield from the land around a fight (P15-02). `site` from CL.site.at, `seed` the fight's,
   * `size` the battle size (the field grows as the fixed ones do, GROW); `small`: one screen (D-P15f).
   * @param {any} site @param {number} seed @param {number} [size] @param {{ small?: boolean }} [opts]
   */
  function fromSite(site, seed, size = CL.combat?.BATTLE.activeCap ?? 80, { small = false } = {}) {
    const A = CL.arena;
    const rand = A.mulberry(seed >>> 0);
    const scale = small ? 1 : Math.round(LAND.screens * A.growth(size) * 100) / 100;
    const k = scale / LAND.screens; // sizes of things drawn for a three-screen field
    const W = Math.round(CL.W * scale);
    const H = Math.round(CL.H * scale);
    const px = ([u, v]) => [Math.round(((u + 1) / 2) * W), Math.round(((v + 1) / 2) * H)];
    const fu = (x) => (x / W) * 2 - 1;
    const fv = (y) => (y / H) * 2 - 1;
    const hero = small ? { x: Math.round(W * 0.34), y: Math.round(H / 2) } : { x: Math.round(W * 0.18), y: Math.round(H / 2) };
    const enemies = small ? { x0: Math.round(W * 0.76), x1: Math.round(W * 0.92), y0: Math.round(H * 0.2), y1: Math.round(H * 0.8) } : { x0: Math.round(W * 0.76), x1: Math.round(W * 0.92), y0: Math.round(H * 0.28), y1: Math.round(H * 0.72) };
    const ex = (enemies.x0 + enemies.x1) / 2;
    const keepClear = small ? [{ x: hero.x - 50, y: hero.y, r: 150 }, { x: ex, y: H / 2, r: 140 }] : [{ x: hero.x - 120, y: hero.y, r: 300 }, { x: ex, y: H / 2, r: 330 }];
    const bounds = { minX: 47, maxX: W - 52, minY: 65, maxY: H - 50 };

    const grid = site.grid;
    const forestD = sampler(grid, ['forest']);
    const hillD = sampler(grid, ['hills']);
    const mountD = sampler(grid, ['mountain']);
    const n1 = noise(rand);
    const n2 = noise(rand, 5, 3);

    // ---- The open zones: nothing is placed in them ----
    const opens = []; // (x, y, pad) → true when the spot is kept open
    const keep = (fn) => opens.push(fn);
    keep((x, y, pad) => keepClear.some((c) => Math.hypot(x - c.x, y - c.y) < c.r + pad));
    keep((x, y, pad) => x > enemies.x0 - pad - 20 && x < enemies.x1 + pad + 20 && y > enemies.y0 - pad - 20 && y < enemies.y1 + pad + 20);
    const isOpen = (x, y, pad = 0) => opens.some((fn) => fn(x, y, pad));

    // ---- Coast: the sea beyond an edge the land meets it ----
    const sea = [];
    const edgeSea = (cells) => cells.filter((c) => c === 'sea').length / cells.length >= 0.5;
    const rows = grid.length;
    if (edgeSea(grid[0])) {
      bounds.minY = Math.round(H * 0.14) + 40;
      sea.push({ x: 0, y: 0, w: W, h: bounds.minY - 30 });
    }
    if (edgeSea(grid[rows - 1])) {
      bounds.maxY = Math.round(H * 0.86) - 40;
      sea.push({ x: 0, y: bounds.maxY + 30, w: W, h: H - bounds.maxY - 30 });
    }
    if (edgeSea(grid.map((r) => r[0]))) {
      bounds.minX = Math.min(hero.x - (small ? 140 : 300), Math.round(W * 0.07) + 40);
      sea.push({ x: 0, y: 0, w: bounds.minX - 30, h: H });
    }
    if (edgeSea(grid.map((r) => r[r.length - 1]))) {
      bounds.maxX = Math.max(enemies.x1 + 20, Math.round(W * 0.94) - 40);
      sea.push({ x: bounds.maxX + 30, y: 0, w: W - bounds.maxX - 30, h: H });
    }
    bounds.minY = Math.min(bounds.minY, enemies.y0 - 15);
    bounds.maxY = Math.max(bounds.maxY, enemies.y1 + 15);
    for (const st of sea) {
      if (st.y === 0 && st.w === W) st.h = bounds.minY - 30;
      else if (st.w === W) Object.assign(st, { y: bounds.maxY + 30, h: H - bounds.maxY - 30 });
    }
    keep((x, y, pad) => sea.some((s) => x > s.x - pad - 40 && x < s.x + s.w + pad + 40 && y > s.y - pad - 40 && y < s.y + s.h + pad + 40));

    // ---- River: one, the nearest the middle; the March's drawn river only when no other ----
    const heroU = fu(hero.x);
    const foeU = fu(ex);
    const riverIn = [...(site.rivers || [])].sort((a, b) => Number(Boolean(a.drawn)) - Number(Boolean(b.drawn)) || lineDistUV(a.line) - lineDistUV(b.line))[0];
    let river = null;
    const slow = [];
    const streams = [];
    if (riverIn) {
      const shaped = shapeLine(riverIn.line, rand, 0.035);
      if (shaped) {
        const settled = settleRiver(shaped, heroU, foeU, rand);
        const line = settled.line.map(px);
        const hw = Math.round(W * (riverIn.drawn ? LAND.streamHalf : LAND.riverHalf));
        river = { line, hw, along: settled.along, crossings: [] };
        for (const cr of riverIn.crossings || []) {
          const at = nearestOn(line, ...px([cr.u, cr.v]));
          if (at.x < 0 || at.x > W || at.y < 0 || at.y > H) continue;
          river.crossings.push(crossingAt(at, hw, cr.kind));
        }
        keep((x, y, pad) => lineDist(x, y, line) < hw + 50 + pad);
      }
    }

    // ---- Roads: tracks along their lines; a road meeting the river crosses it by a ford ----
    const tracks = [];
    for (const r of site.roads || []) {
      const shaped = shapeLine(r.line, rand, 0.008);
      if (!shaped) continue;
      const line = shaped.map(px);
      if (tracks.some((t) => lineDist(line[Math.floor(line.length / 2)][0], line[Math.floor(line.length / 2)][1], t.line) < 60)) continue; // the same road twice
      const hw = small ? 20 : LAND.roadHalf;
      tracks.push({ line, hw });
      keep((x, y, pad) => lineDist(x, y, line) < hw + 18 + pad);
      if (river) {
        const hit = crossingOf(river.line, line);
        if (hit && !river.crossings.some((c) => Math.hypot(c.at[0] - hit[0], c.at[1] - hit[1]) < LAND.crossingHalf * 3)) river.crossings.push(crossingAt(nearestOn(river.line, hit[0], hit[1]), river.hw, 'ford'));
      }
    }
    if (river) {
      const xs = river.line.map((p) => p[0]);
      const ys = river.line.map((p) => p[1]);
      const box = [Math.min(...xs) - river.hw, Math.min(...ys) - river.hw, Math.max(...xs) + river.hw, Math.max(...ys) + river.hw];
      slow.push({ kind: 'river', line: river.line, hw: river.hw, box, factor: A.FORD_SLOW, clear: river.crossings.map((c) => c.strip) });
      streams.push({ line: river.line, hw: river.hw, crossings: river.crossings.map((c) => ({ kind: c.kind, ...c.strip })) });
    }
    // P15-03: a bridge is a span with low parapets along both sides of its strip (they stop feet, not arrows).
    /** @type {any[]} the built pieces: a bridge's parapets, a settlement's edge */
    const built = [];
    for (const c of river?.crossings || []) {
      if (c.kind !== 'bridge') continue;
      const { x1, y1, x2, y2, r } = c.strip;
      const len = Math.hypot(x2 - x1, y2 - y1) || 1;
      const [nx, ny] = [-(y2 - y1) / len, (x2 - x1) / len];
      const side = r - 8;
      for (const sgn of [-1, 1])
        for (let d = 8; d <= len - 8; d += 16) {
          const [x, y] = [x1 + ((x2 - x1) * d) / len + nx * side * sgn, y1 + ((y2 - y1) * d) / len + ny * side * sgn];
          built.push({ shape: 'circle', x: Math.round(x), y: Math.round(y), r: 7, blocksArrows: false, look: 'parapet', bridge: true });
        }
    }

    // ---- Hills: rises where the land has hills, at the map's knolls, and under the company on a hill ----
    const high = [];
    const addRise = (x, y, rx, ry) => {
      if (high.length >= (small ? 3 : LAND.maxRises)) return;
      if (x < 0 || x > W || y < 0 || y > H) return;
      if (high.some((r) => Math.hypot((r.x - x) / (r.rx + rx), (r.y - y) / (r.ry + ry)) < 0.7)) return;
      if (river && lineDist(x, y, river.line) < river.hw + Math.min(rx, ry) * 0.6) return;
      high.push({ x: Math.round(x), y: Math.round(y), rx: Math.round(rx), ry: Math.round(ry) });
    };
    if (hillD(heroU, 0) + mountD(heroU, 0) >= 0.5) addRise(hero.x - 60 * k, hero.y, 210 * k, 160 * k);
    for (const [u, v] of site.knolls || []) addRise(...px([u, v]), 200 * k, 140 * k);
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < grid[r].length; c++) {
        const kind = grid[r][c];
        if (kind !== 'hills' && kind !== 'mountain') continue;
        if (rand() > (kind === 'mountain' ? 0.55 : 0.4)) continue;
        const u = -1 + (2 * c) / (grid[r].length - 1) + (rand() - 0.5) * 0.18;
        const v = -1 + (2 * r) / (rows - 1) + (rand() - 0.5) * 0.3;
        const big = kind === 'mountain' ? 0.6 : 1;
        addRise(...px([Math.max(-0.92, Math.min(0.92, u)), Math.max(-0.8, Math.min(0.8, v))]), (170 + rand() * 80) * k * big, (120 + rand() * 40) * k * big);
      }
    for (const r of high) keep((x, y, pad) => ((x - r.x) / (r.rx + 30 + pad)) ** 2 + ((y - r.y) / (r.ry + 30 + pad)) ** 2 < 1);

    // ---- Marsh: pools that slow, reeds round them ----
    const pools = [];
    const decor = [];
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < grid[r].length; c++) {
        if (grid[r][c] !== 'marsh' || rand() > 0.7) continue;
        for (let i = 0, n = 1 + Math.floor(rand() * 2); i < n; i++) {
          const u = -1 + (2 * c) / (grid[r].length - 1) + (rand() - 0.5) * 0.22;
          const v = -1 + (2 * r) / (rows - 1) + (rand() - 0.5) * 0.4;
          const [x, y] = px([Math.max(-0.9, Math.min(0.9, u)), Math.max(-0.75, Math.min(0.75, v))]);
          const rx = Math.max(45, (80 + rand() * 70) * k);
          const ry = Math.max(30, (50 + rand() * 40) * k);
          if (keepClear.some((q) => Math.hypot(x - q.x, y - q.y) < q.r * 0.7 + rx) || isOpen(x, y, 0) || pools.some((p) => Math.hypot(p.x - x, p.y - y) < p.rx + rx)) continue;
          pools.push({ x, y, rx: Math.round(rx), ry: Math.round(ry) });
          for (let j = 0; j < 5; j++) {
            const a = rand() * Math.PI * 2;
            decor.push(['reeds', Math.round(x + Math.cos(a) * (rx + 6) - 20), Math.round(y + Math.sin(a) * (ry + 4) - 30), 40, 36]);
          }
        }
      }
    for (const p of pools) {
      slow.push({ kind: 'marsh', x: p.x, y: p.y, rx: p.rx, ry: p.ry, factor: LAND.marshSlow });
      keep((x, y, pad) => ((x - p.x) / (p.rx + 24 + pad)) ** 2 + ((y - p.y) / (p.ry + 24 + pad)) ** 2 < 1);
    }

    // ---- Built: a settlement within reach stands along the edge on its side (P15-03) ----
    const place = site.settlement && !site.siege ? site.settlement : null;
    let edge = null;
    if (place && ['fort', 'town', 'village'].includes(place.type)) edge = settle(place);
    function settle(st) {
      const top = st.side === 'left' || ((st.side === 'ahead' || st.side === 'behind') && st.v < 0);
      if (sea.some((q) => (top ? q.y === 0 && q.w === W : q.w === W && q.y > 0))) return null; // the sea is on that side
      const band = Math.round((small ? 0.17 : 0.16) * H);
      const y0 = top ? 10 : bounds.maxY - band;
      const y1 = top ? bounds.minY + band : H - 10;
      const span = Math.round(W * (small ? 0.6 : 0.42));
      let want;
      if (st.side === 'ahead') want = W - 10 - span;
      else if (st.side === 'behind') want = 10;
      else want = Math.round(((st.u + 1) / 2) * W - span / 2);
      // Where the river or a road takes the stretch it would stand on, it slides along the edge to the
      // stretch where most of it fits (the same draws each try, so the field is still the seed's).
      const clamp = (x) => Math.max(10, Math.min(W - 10 - span, Math.round(x)));
      const tries = [...new Set([0, -0.25, 0.25, -0.5, 0.5].map((d) => clamp(want + d * W)))];
      const seedOf = Math.floor(rand() * 4294967296);
      let best = null;
      for (const x0 of tries) {
        const got = layout(x0, CL.arena.mulberry(seedOf));
        if (!best || got.pieces.length > best.pieces.length) best = got;
      }
      if (!best.pieces.length) return null;
      built.push(...best.pieces);
      decor.push(...best.decor);
      const plot = { x0: best.x0, x1: best.x0 + span, y0, y1, top, type: st.type, culture: st.culture, id: st.id, name: st.name };
      keep((x, y, pad) => x > plot.x0 - pad && x < plot.x1 + pad && y > plot.y0 - pad && y < plot.y1 + pad);
      return plot;

      /** The settlement's pieces on the stretch from x0. */
      function layout(x0, rand) {
      const pieces = [];
      const extra = [];
      const fits = (o) => {
        const [cx, cy, hx, hy] = o.shape === 'circle' ? [o.x, o.y, o.r, o.r] : [o.x + o.w / 2, o.y + o.h / 2, o.w / 2, o.h / 2];
        if (cx - hx < 0 || cx + hx > W || cy - hy < 0 || cy + hy > H) return false;
        if (keepClear.some((q) => Math.hypot(Math.max(Math.abs(cx - q.x) - hx, 0), Math.max(Math.abs(cy - q.y) - hy, 0)) < q.r + 10)) return false;
        if (cx + hx > enemies.x0 - 30 && cx - hx < enemies.x1 + 30 && cy + hy > enemies.y0 - 30 && cy - hy < enemies.y1 + 30) return false;
        if (tracks.some((t) => lineDist(cx, cy, t.line) < t.hw + Math.max(hx, hy) * 0.8)) return false;
        if (river && lineDist(cx, cy, river.line) < river.hw + Math.max(hx, hy) + 10) return false;
        return true;
      };
      const add = (o) => {
        if (!fits(o)) return false;
        pieces.push({ ...o, culture: st.culture, realm: st.realm, settlement: st.id });
        return true;
      };
      const foot = top ? 40 : H - 40; // the wall's line, along the field's edge
      const rnd = (a, b) => a + rand() * (b - a);
      if (st.type === 'fort' || (st.type === 'town' && rand() < 0.5)) {
        // A fort's curtain wall and towers; a town's lower wall and its gatehouse.
        const fort = st.type === 'fort';
        const h = fort ? 30 : 24;
        const wy = top ? foot : foot - h;
        const [a, b] = [x0 + 40, x0 + span - 40];
        const gate = fort ? null : Math.round((a + b) / 2);
        const pieces = gate ? [[a, gate - 50], [gate + 50, b]] : [[a, b]];
        for (const [p, q] of pieces) for (let x = p; x < q; x += 240) add({ shape: 'rect', x: Math.round(x), y: wy, w: Math.round(Math.min(240, q - x)), h, blocksArrows: true, look: fort ? 'curtain' : 'townwall' });
        if (gate) add({ shape: 'rect', x: gate - 50, y: top ? wy - 6 : wy - 30, w: 100, h: h + 36, blocksArrows: true, look: 'gatehouse' });
        const towers = fort ? [a, b, ...(span > 700 ? [Math.round((a + b) / 2)] : [])] : [];
        for (const x of towers) add({ shape: 'circle', x, y: top ? 50 : H - 50, r: 36, blocksArrows: true, look: 'tower' });
      } else {
        // A town's outer houses and gardens, or a village's houses, fences, haystack, well and cart.
        const town = st.type === 'town';
        const [hw, hh] = town ? [118, 92] : [96, 78];
        const n = town ? 4 + Math.floor(rand() * 2) : 3 + Math.floor(rand() * 2);
        let x = x0 + rnd(20, 70);
        for (let i = 0; i < n && x + hw < x0 + span; i++) {
          const y = top ? y0 + rnd(0, 20) : y1 - hh - rnd(0, 20);
          add({ shape: 'rect', x: Math.round(x), y: Math.round(y), w: hw, h: hh, blocksArrows: true, look: 'house', seed: i });
          const fx = x + hw + 12;
          if (rand() < 0.6) add({ shape: 'rect', x: Math.round(fx), y: Math.round(top ? y + hh - 10 : y + hh - 10), w: 70, h: 10, blocksArrows: false, look: 'fence' });
          if (town && rand() < 0.7) extra.push(['garden', Math.round(fx), Math.round(top ? y + hh + 6 : y - 46), 70, 40]);
          x += hw + rnd(60, 110);
        }
        if (!town) {
          const yy = top ? y1 - 30 : y0 + 30;
          add({ shape: 'circle', x: Math.round(x0 + span * rnd(0.2, 0.4)), y: Math.round(yy), r: 22, blocksArrows: false, look: 'haystack' });
          add({ shape: 'circle', x: Math.round(x0 + span * rnd(0.5, 0.65)), y: Math.round(yy), r: 16, blocksArrows: false, look: 'well' });
          add({ shape: 'rect', x: Math.round(x0 + span * rnd(0.72, 0.85)), y: Math.round(yy - 15), w: 62, h: 30, blocksArrows: false, look: 'cart' });
        }
      }
      return { x0, pieces, decor: extra };
      }
    }

    // ---- Forest: a clearing in its middle when the fight is inside it ----
    const midForest = forestD(0, 0) >= 0.5;
    if (midForest) {
      const clearing = { x: W * (0.5 + (rand() - 0.5) * 0.08), y: H * (0.5 + (rand() - 0.5) * 0.1), rx: W * 0.17, ry: H * 0.24 };
      keep((x, y, pad) => ((x - clearing.x) / (clearing.rx + pad)) ** 2 + ((y - clearing.y) / (clearing.ry + pad)) ** 2 < 1);
    }

    // ---- Obstacles ----
    const total = grid.length * grid[0].length;
    const share = (kind) => (site.counts?.[kind] || 0) / total;
    const obstacles = [...built];
    const near = buckets(120);
    for (const o of built) near.add(o.shape === 'rect' ? { x: o.x + o.w / 2, y: o.y + o.h / 2 } : o);
    const put = (o, gap) => {
      if (o.x < 60 || o.x > W - 60 || o.y < 90 || o.y > H - 70) return false;
      if (o.x < bounds.minX + 10 || o.x > bounds.maxX - 10 || o.y < bounds.minY + 10 || o.y > bounds.maxY - 10) return false;
      if (isOpen(o.x, o.y, 20) || near.near(o.x, o.y, gap)) return false;
      obstacles.push(o);
      near.add(o);
      return true;
    };
    const treeLook = (u, v) => (mountD(u, v) + hillD(u, v) > 0.6 ? 'pine' : rand() < 0.15 ? 'birch' : 'tree');
    const step = LAND.treeStep;
    for (let y = step / 2; y < H; y += step * 0.866) {
      const row = Math.round(y / step);
      for (let x = (row % 2) * (step / 2) + step / 4; x < W; x += step) {
        const jx = x + (rand() - 0.5) * step * 0.6;
        const jy = y + (rand() - 0.5) * step * 0.5;
        const [u, v] = [fu(jx), fv(jy)];
        const d = forestD(u, v) + (n1(u, v) - 0.5) * 0.6;
        const roll = rand();
        if (d > 0.5 && roll < 0.8) put({ shape: 'circle', x: Math.round(jx), y: Math.round(jy), r: 20, blocksArrows: true, look: treeLook(u, v) }, 90);
        else if (d > 0.32 && roll < 0.35) put({ shape: 'circle', x: Math.round(jx), y: Math.round(jy), r: 14, blocksArrows: false, look: 'bush', seed: Math.floor(rand() * 3) }, 60);
      }
    }
    // The open land's light scatter: a few copses, rocks and bushes (more rocks on mountains).
    const spot = () => [80 + rand() * (W - 160), 110 + rand() * (H - 200)];
    const openAt = (x, y) => forestD(fu(x), fv(y)) < 0.3;
    const copses = small ? (rand() < 0.5 ? 1 : 0) : Math.round(scale * 0.7);
    for (let i = 0; i < copses; i++) {
      const [cx, cy] = spot();
      if (!openAt(cx, cy)) continue;
      for (let t = 0; t < 8; t++) {
        const [x, y] = [Math.round(cx + (rand() - 0.5) * 240 * k), Math.round(cy + (rand() - 0.5) * 170 * k)];
        put({ shape: 'circle', x, y, r: 20, blocksArrows: true, look: treeLook(fu(x), fv(y)) }, 70);
      }
    }
    /** @type {(n: number, make: (x: number, y: number) => any, gap: number, where?: (x: number, y: number) => boolean) => void} */
    const scatter = (n, make, gap, where = () => true) => {
      for (let tries = 0, made = 0; made < n && tries < n * 12; tries++) {
        const [x, y] = spot().map(Math.round);
        if (where(x, y) && put(make(x, y), gap)) made++;
      }
    };
    const area = scale * scale;
    scatter(Math.round(area * 1.2), (x, y) => ({ shape: 'circle', x, y, r: 15, blocksArrows: false, look: 'rock' }), 80, openAt);
    scatter(Math.round(area * 1.0), (x, y) => ({ shape: 'circle', x, y, r: 14, blocksArrows: false, look: 'bush', seed: Math.floor(rand() * 3) }), 60, openAt);
    if (site.counts?.mountain) scatter(Math.round(area * 3 * share('mountain')), (x, y) => ({ shape: 'circle', x, y, r: 15, blocksArrows: false, look: 'rock' }), 70, (x, y) => mountD(fu(x), fv(y)) > 0.4);

    // ---- Rare finds on open fields (P15-03, D-P15e): never on a spawn, a road or the water ----
    const named = nameOf(site, river, small);
    const finds = [];
    for (const f of findsFor(seed, named.kind)) {
      const spec = FIND_KINDS[f];
      const fr = CL.arena.mulberry((seed ^ CL.site.hash(f)) >>> 0);
      for (let t = 0; t < 40; t++) {
        const [cx, cy] = [Math.round(W * (0.3 + fr() * 0.4)), Math.round(H * (0.2 + fr() * 0.6))];
        const o = spec.shape === 'rect' ? { ...spec, x: cx - spec.w / 2, y: cy - spec.h / 2 } : { ...spec, x: cx, y: cy };
        const reach = spec.shape === 'rect' ? Math.max(spec.w, spec.h) / 2 : spec.r;
        if (isOpen(cx, cy, reach + 30) || near.near(cx, cy, reach + 80)) continue;
        obstacles.push({ ...o, find: f, seed: Math.floor(fr() * 997) });
        near.add({ x: cx, y: cy });
        finds.push(f);
        break;
      }
    }

    // ---- Ground and decor ----
    const tint = share('marsh') >= 0.3 ? 'marsh' : share('mountain') >= 0.3 ? 'rough' : share('hills') >= 0.3 ? 'heath' : null;
    const forested = share('forest') >= 0.4;
    const patches = [];
    for (let i = 0, n = Math.round(scale * 2); i < n; i++) {
      const [x, y] = spot();
      const inWood = forestD(fu(x), fv(y)) >= 0.5;
      patches.push({ color: inWood ? '#6f8a4c' : '#a28e61', x: Math.round(x), y: Math.round(y), rx: Math.round((90 + rand() * 170) * k), ry: Math.round((60 + rand() * 90) * k) });
    }
    const wet = (x, y) => (river && lineDist(x, y, river.line) < river.hw + 30) || pools.some((p) => ((x - p.x) / (p.rx + 20)) ** 2 + ((y - p.y) / (p.ry + 20)) ** 2 < 1) || sea.some((s) => x > s.x - 40 && x < s.x + s.w + 40 && y > s.y - 40 && y < s.y + s.h + 40);
    for (let i = 0, n = Math.round(area * 3); i < n; i++) {
      const [x, y] = [Math.round(rand() * (W - 60)), Math.round(rand() * (H - 60))];
      if (wet(x + 26, y + 40) || tracks.some((t) => lineDist(x + 26, y + 40, t.line) < t.hw + 10)) continue;
      const [u, v] = [fu(x), fv(y)];
      const kind = forestD(u, v) >= 0.4 ? (rand() < 0.5 ? 'ferns' : 'leaves') : mountD(u, v) >= 0.4 || n2(u, v) > 0.8 ? 'stones' : 'flowers';
      decor.push(kind === 'ferns' || kind === 'leaves' ? [kind, x, y, 40, 31] : [kind, x, y, 52, 56]);
    }

    const { kind, name } = named;
    const map = {
      id: `land_${kind}`,
      name,
      land: {
        kind,
        seed: seed >>> 0,
        small,
        scale,
        settlement: site.settlement || null,
        edge,
        finds,
        // P15-05: what the field's words name: its river (and how it lies, how it is crossed), its forest, the sea.
        river: river ? { name: riverIn.name || null, along: river.along, crossings: river.crossings.map((c) => c.kind) } : null,
        forest: (site.counts?.forest || 0) >= grid.length ? { name: site.forest || null, inside: midForest } : null, // a column's worth or more
        ground: tint,
        coast: sea.length > 0,
      },
      small: null,
      tileset: '16x16',
      ground: { base: forested ? '#4f7140' : '#71904e', forest: forested || undefined, tint, patches, rises: high, streams, tracks, pools, sea },
      decor,
      width: W,
      height: H,
      bounds,
      obstacles,
      spawn: { hero, enemies },
    };
    if (high.length) map.high = high;
    if (slow.length) map.slow = slow;
    return clearWay(map);
  }

  /** A river's crossing at a point on it: a full-speed strip straight across. */
  function crossingAt(at, hw, kindOf) {
    const [nx, ny] = [-at.dy, at.dx];
    const reach = hw + 30;
    return { kind: kindOf === 'bridge' ? 'bridge' : 'ford', at: [Math.round(at.x), Math.round(at.y)], strip: { x1: Math.round(at.x - nx * reach), y1: Math.round(at.y - ny * reach), x2: Math.round(at.x + nx * reach), y2: Math.round(at.y + ny * reach), r: LAND.crossingHalf } };
  }

  /** How far a field-unit line passes from the field's middle. */
  const lineDistUV = (line) => lineDist(0, 0, line);

  // ---- Always fightable ----

  /** The cells of a field a unit of radius `rad` can stand in, at `cell` px. */
  function standable(map, rad, cell) {
    const b = map.bounds;
    const cols = Math.ceil((b.maxX - b.minX) / cell);
    const rows = Math.ceil((b.maxY - b.minY) / cell);
    const free = new Uint8Array(cols * rows).fill(1);
    for (const o of map.obstacles) {
      const [x0, y0, x1, y1] = o.shape === 'circle' ? [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r] : [o.x, o.y, o.x + o.w, o.y + o.h];
      const c0 = Math.max(0, Math.floor((x0 - rad - b.minX) / cell));
      const c1 = Math.min(cols - 1, Math.floor((x1 + rad - b.minX) / cell));
      const r0 = Math.max(0, Math.floor((y0 - rad - b.minY) / cell));
      const r1 = Math.min(rows - 1, Math.floor((y1 + rad - b.minY) / cell));
      for (let r = r0; r <= r1; r++)
        for (let c = c0; c <= c1; c++) {
          const [x, y] = [b.minX + (c + 0.5) * cell, b.minY + (r + 0.5) * cell];
          const inside = o.shape === 'circle' ? Math.hypot(x - o.x, y - o.y) < o.r + rad : Math.hypot(Math.max(o.x - x, 0, x - o.x - o.w), Math.max(o.y - y, 0, y - o.y - o.h)) < rad || (x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h);
          if (inside) free[r * cols + c] = 0;
        }
    }
    return { free, cols, rows, cell, b };
  }

  /** Can a unit of radius `rad` walk from (x0, y0) to (x1, y1)? A grid fill. */
  function reaches(s, x0, y0, x1, y1) {
    const at = (x, y) => [Math.max(0, Math.min(s.cols - 1, Math.floor((x - s.b.minX) / s.cell))), Math.max(0, Math.min(s.rows - 1, Math.floor((y - s.b.minY) / s.cell)))];
    const [sc, sr] = at(x0, y0);
    const [tc, tr] = at(x1, y1);
    const seen = new Uint8Array(s.cols * s.rows);
    const queue = [sr * s.cols + sc];
    seen[queue[0]] = 1;
    for (let i = 0; i < queue.length; i++) {
      const q = queue[i];
      if (q === tr * s.cols + tc) return true;
      const [c, r] = [q % s.cols, Math.floor(q / s.cols)];
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [nc, nr] = [c + dc, r + dr];
        if (nc < 0 || nr < 0 || nc >= s.cols || nr >= s.rows) continue;
        const n = nr * s.cols + nc;
        if (seen[n] || !s.free[n]) continue;
        seen[n] = 1;
        queue.push(n);
      }
    }
    return false;
  }

  /**
   * The "always fightable" checks (Phase 15 §3): both spawns clear, a way through for foot and horse,
   * room for riders, nothing outside the field, the river crossable everywhere (it only slows).
   * @param {any} map @returns {{ ok: boolean, problems: string[], open: number }}
   */
  function check(map, cell = 40) {
    const problems = [];
    const { hero, enemies } = map.spawn;
    const b = map.bounds;
    const hit = (o, x, y, pad) => (o.shape === 'circle' ? Math.hypot(x - o.x, y - o.y) < o.r + pad : x > o.x - pad && x < o.x + o.w + pad && y > o.y - pad && y < o.y + o.h + pad);
    if (map.obstacles.some((o) => hit(o, hero.x, hero.y, 40))) problems.push('hero spawn blocked');
    const box = (o) => (o.shape === 'circle' ? [o.x - o.r, o.y - o.r, o.x + o.r, o.y + o.r] : [o.x, o.y, o.x + o.w, o.y + o.h]);
    if (map.obstacles.some((o) => {
      const [x0, y0, x1, y1] = box(o);
      return x1 > enemies.x0 && x0 < enemies.x1 && y1 > enemies.y0 && y0 < enemies.y1;
    }))
      problems.push('enemy spawn blocked');
    if (hero.x < b.minX || hero.x > b.maxX || enemies.x1 > b.maxX || enemies.y0 < b.minY || enemies.y1 > b.maxY) problems.push('spawn outside bounds');
    if (map.obstacles.some((o) => {
      const [x0, y0, x1, y1] = box(o);
      return x0 < 0 || y0 < 0 || x1 > map.width || y1 > map.height;
    }))
      problems.push('obstacle outside the field');
    const ex = (enemies.x0 + enemies.x1) / 2;
    const ey = (enemies.y0 + enemies.y1) / 2;
    if (!reaches(standable(map, FOOT, cell), hero.x, hero.y, ex, ey)) problems.push('no way through on foot');
    const horse = standable(map, HORSE, cell);
    if (!reaches(horse, hero.x, hero.y, ex, ey)) problems.push('no way through on horseback');
    let open = 0;
    for (const f of horse.free) open += f;
    open /= horse.free.length;
    if (open < LAND.openFloor) problems.push(`open ${Math.round(open * 100)}% under ${LAND.openFloor * 100}%`);
    for (const z of map.slow || []) if (z.line && !(z.factor > 0)) problems.push('river not crossable');
    return { ok: !problems.length, problems, open };
  }

  /** Clear a way if the checks find none: take out what stands along the line between the armies. */
  function clearWay(map) {
    for (let pass = 0; pass < 3 && !check(map).ok; pass++) {
      const { hero, enemies } = map.spawn;
      const ex = (enemies.x0 + enemies.x1) / 2;
      const ey = (enemies.y0 + enemies.y1) / 2;
      const lane = 90 + pass * 90;
      const mid = (o) => (o.shape === 'rect' ? [o.x + o.w / 2, o.y + o.h / 2] : [o.x, o.y]);
      map.obstacles = map.obstacles.filter((o) => {
        const [x, y] = mid(o);
        return segDist(x, y, hero.x, hero.y, ex, ey) > lane && Math.hypot(x - hero.x, y - hero.y) > (o.r || 30) + 50;
      });
    }
    return map;
  }

  // ---- How a battle gets its map ----

  const cache = new Map(); // the last few fields, so Prepare, the battle and the report share one
  /** Scripts and tests that measure on the named fixed fields set this (D-P15h). */
  const fixed = { on: false };

  /**
   * The map a battle is fought on (P15-02, D-P15a): a ready map (`mapDef`: a siege, a test); the land's
   * field when the encounter carries one (`field`, from js/site.js); else the named map (`map`).
   * @param {any} def @param {number} [size]
   */
  function forEncounter(def, size = CL.combat?.BATTLE.activeCap ?? 80) {
    if (def?.mapDef) return def.mapDef;
    const f = def?.field;
    if (f?.site && Number.isFinite(f.seed) && !fixed.on) {
      const small = CL.settings?.get('battlefield') === 'small';
      const scale = small ? 1 : Math.round(LAND.screens * CL.arena.growth(size) * 100) / 100;
      const key = `${f.foe}|${f.seed}|${scale}|${small ? 's' : 'l'}`;
      let map = cache.get(key);
      if (!map) {
        map = fromSite(f.site, f.seed, size, { small });
        cache.set(key, map);
        if (cache.size > 6) cache.delete(cache.keys().next().value);
      }
      return map;
    }
    return CL.arena.mapFor(def?.map || 'open_country');
  }

  // ---- P15-05: the field in words ----

  const FIND_WORDS = {
    lone_tree: 'A lone tree stands in the open.',
    statue: 'An old statue stands alone in the grass.',
    shrine: 'A wayside shrine stands by itself.',
    broken_cart: 'A broken cart lies abandoned.',
    standing_stone: 'A standing stone rises from the grass.',
    old_well: 'An old well stands in the field.',
    cairn: 'A cairn of stones stands in the grass.',
    ruin: 'A stub of ruined wall stands in the grass.',
  };
  /** The named fixed fields, in words (tests, Debug, story battles that name one). */
  const NAMED_WORDS = { forest_wilds: 'In the forest.', forest_clearing: 'A clearing in the forest.', open_country: 'Open grass.', grass_field: 'Open grass.', river_ford: 'A river ford lies between you.', hill_slopes: 'On the hill slopes.', greywall_courtyard: 'In the courtyard of Greywall.', tourney_lists: 'In the lists.' };
  const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  /**
   * Where a fight is, in one plain line (P15-05): "At the edge of the Ashwood." "The Vess runs between
   * you." "Below the walls of Greywall." "Open grass. A broken cart lies abandoned." From the field (and,
   * for a siege, the encounter's settlement). Never empty.
   * @param {any} def the encounter (or null) @param {any} [map] its field (built if not given)
   */
  function describe(def, map = def ? forEncounter(def) : null) {
    if (map?.wall) {
      const st = def?.field?.site?.settlement;
      return st ? `Below the walls of ${st.name}.` : 'Below the walls.';
    }
    const L = map?.land;
    if (!L) return NAMED_WORDS[map?.id] || NAMED_WORDS[def?.map] || 'On open ground.';
    if (L.words) return L.words; // P17-08: a yard, a green: its own
    const parts = [];
    const e = L.edge;
    const riverName = L.river?.name;
    const crossing = L.river?.crossings?.includes('bridge') ? ' A bridge crosses it.' : L.river?.crossings?.includes('ford') ? ' A ford crosses it.' : '';
    const riverLine = L.river ? `${riverName ? cap(riverName) : 'A river'} runs ${L.river.along ? 'beside' : 'between'} you.${crossing}` : null;
    if (e) parts.push(e.type === 'fort' ? `Below the walls of ${e.name}.` : e.type === 'town' ? `At the edge of ${e.name}.` : `Beside the houses of ${e.name}.`);
    if (riverLine) parts.push(riverLine);
    else if (L.forest) {
      const n = L.forest.name;
      parts.push(L.forest.inside ? (n ? `Deep in ${n}.` : 'Deep in the forest.') : n ? `At the edge of ${n}.` : "At the forest's edge.");
    } else if (!e) {
      if (L.kind === 'hills') parts.push(L.ground === 'rough' ? 'On the mountain slopes.' : 'On the hills.');
      else if (L.kind === 'marsh') parts.push('In the marshes.');
      else if (L.coast) parts.push('By the sea.');
      else parts.push(L.ground === 'heath' ? 'Open heath.' : 'Open grass.');
    }
    for (const f of L.finds || []) if (FIND_WORDS[f]) parts.push(FIND_WORDS[f]);
    return parts.slice(0, 2).join(' ');
  }

  Object.assign(CL.arena, { describe, FIND_WORDS, LAND, FINDS, FIND_KINDS, findsFor, fromSite, forEncounter, check, fixed, lineDist, segDist });
})(typeof window !== 'undefined' ? window : globalThis);
