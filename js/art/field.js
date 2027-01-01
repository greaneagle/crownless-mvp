// @ts-check
/* Crownless art: the field in the town look (P15-04, Phase 15, D-P15g). With Settings → Places
 * "Weathered", a field built from the land (js/fields.js; `map.land`) is drawn in the weathered town's
 * palette and painters (js/art/story.js): grass in broad tonal bands under seeded small marks, tracks
 * with ruts and puddles, rivers with cut banks, reeds and stones in the shallows and a slow current,
 * paler broken fords, bridges in masonry or timber by the land's culture, shade and leaf litter under
 * the trees, hills lit from the towns' light, marsh pools, the coast, and the field's edge as a hedgerow
 * so the land reads as going on. Trees, bushes, rocks, what people built and the rare finds are drawn
 * with the town's own painters in the settlement's culture.
 *
 * Art only: nothing here changes a shape, a place or a rule; Places → Original draws the same field in
 * the battle kit (js/art/battle.js). The ground is baked once per field into tiles as they come into
 * view (its own cache pool), every piece once per look; only the river's current is drawn live. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;
  const { ellipse, fill } = G;

  /** The weathered palette (js/art/story.js) and a few field colours of its family. */
  const WP = () => G.story.WEATHERED;
  const C = {
    mud: '#6b5d44',
    bankGrass: '#77744f',
    water: '#5a777b',
    waterDeep: '#4a6467',
    waterLight: '#86a0a0',
    shallows: '#7f9894',
    shade: 'rgba(40,44,26,0.2)',
    litter: '#7d6a45',
    hedge: '#55603d',
    hedgeLight: '#6a7448',
    flower: ['#d8c88e', '#c99b8f', '#e2dccb', '#a9a2bf'],
    reed: '#55603d',
    reedHead: '#6f5a3e',
    lichen: '#9a9a6a',
    moss: '#6f7a4c',
  };
  /** The ground tints of a field from the land, weathered. */
  const TINT = { heath: '#9b8c5c', rough: '#8e8a74', marsh: '#5c6c52' };
  /** A ground tile's size in world pixels, and the most baked at once (its own pool). */
  const TILE = 384;
  const BAKE = { tiles: 30, pieces: 260 };
  /**
   * Whether the ground is baked into tiles (drawn as seen) or painted where it is in view each frame.
   * Measured on the 4× phone profile in headless Chromium (software drawing), copying the baked tiles cost
   * more than painting (P15-04's numbers in docs/PHASE-15-VALIDATION.md), so painting is the default; the
   * owner's phone (a real GPU) is the measure: Debug → Tuning → Battlefields switches the bake on to compare.
   */
  CL.tuning?.register('field.bakeGround', { group: 'Battlefields', label: 'Bake the weathered ground into tiles', help: 'P15-04: draw a weathered field from the land from tiles baked once (on), or paint its ground in view each frame (off, the default). For comparing on a phone.', default: false, kind: 'switch' });
  const baking = () => Boolean(CL.tuning?.get('field.bakeGround'));

  const ids = new WeakMap();
  let nextId = 1;
  /** A field's id for the cache keys (each built field is its own object). */
  function idOf(m) {
    let id = ids.get(m);
    if (!id) {
      id = nextId++;
      ids.set(m, id);
    }
    return id;
  }

  /** Is this field drawn here? A field from the land, with Places → Weathered. */
  const ours = (m) => Boolean(m?.land) && G.art?.style?.().setting === 'weathered';

  /** The bake scale for a device scale: a few steps, at most 1.5 (the ground is soft texture). */
  const bakeScale = (k) => Math.min(3, Math.max(0.25, Math.round(k * 4) / 4));

  // ---- What the ground is drawn from, worked out once per field ----

  const preps = new WeakMap();
  /** The field's bands, marks, puddles, stones and reeds, from its seed (never the game's stream). */
  function prep(m) {
    let p = preps.get(m);
    if (p) return p;
    const r = G.rng((m.land?.seed || 1) % 2147483647 || 1);
    const W = m.width;
    const H = m.height;
    const bands = [];
    for (let i = 0, n = Math.round((W * H) / 300000); i < n; i++) bands.push({ x: r() * W, y: r() * H, rx: 180 + r() * 260, ry: 110 + r() * 170, light: r() < 0.5 });
    const marks = [];
    for (let i = 0, n = Math.round((W * H) / 7400); i < n; i++) {
      const roll = r();
      marks.push({ x: r() * W, y: r() * H, kind: roll < 0.62 ? 'tuft' : roll < 0.8 ? 'flower' : roll < 0.92 ? 'earth' : 'stone', s: 0.8 + r() * 0.6, c: Math.floor(r() * 4) });
    }
    const gr = m.ground || {};
    const puddles = [];
    for (const tr of gr.tracks || []) {
      for (let i = 1; i < tr.line.length; i++) {
        if (r() > 0.22) continue;
        const [a, b] = [tr.line[i - 1], tr.line[i]];
        const t = r();
        puddles.push({ x: a[0] + (b[0] - a[0]) * t + (r() - 0.5) * tr.hw * 0.8, y: a[1] + (b[1] - a[1]) * t + (r() - 0.5) * tr.hw * 0.6, w: 9 + r() * 9 });
      }
    }
    const shallows = [];
    const reeds = [];
    for (const s of gr.streams || []) {
      for (let i = 1; i < s.line.length; i++) {
        const [a, b] = [s.line[i - 1], s.line[i]];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        const [nx, ny] = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len];
        for (let d = 0; d < len; d += 38) {
          const t = d / len;
          const [x, y] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
          const side = r() < 0.5 ? -1 : 1;
          if (r() < 0.55) shallows.push({ x: x + nx * side * (s.hw - 6 - r() * 18), y: y + ny * side * (s.hw - 6 - r() * 18), rx: 3 + r() * 5, ry: 2 + r() * 3 });
          if (r() < 0.6) reeds.push({ x: x + nx * side * (s.hw + 8 + r() * 14), y: y + ny * side * (s.hw + 8 + r() * 14), n: 3 + Math.floor(r() * 3) });
        }
      }
    }
    for (const pl of gr.pools || []) {
      for (let i = 0; i < 8; i++) {
        const a = r() * Math.PI * 2;
        reeds.push({ x: pl.x + Math.cos(a) * (pl.rx + 4), y: pl.y + Math.sin(a) * (pl.ry + 3), n: 3 + Math.floor(r() * 3) });
      }
    }
    p = { bands, marks, puddles, shallows, reeds };
    preps.set(m, p);
    return p;
  }

  const near = (x, y, pad, a) => x + pad > a.x && x - pad < a.x + a.w && y + pad > a.y && y - pad < a.y + a.h;
  function polyline(ctx, line) {
    ctx.beginPath();
    ctx.moveTo(line[0][0], line[0][1]);
    for (let i = 1; i < line.length; i++) ctx.lineTo(line[i][0], line[i][1]);
  }
  function lineSeen(line, pad, a) {
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of line) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    return x1 + pad > a.x && x0 - pad < a.x + a.w && y1 + pad > a.y && y0 - pad < a.y + a.h;
  }
  const wet = (gr, x, y) =>
    (gr.streams || []).some((s) => CL.arena.lineDist(x, y, s.line) < s.hw + 6) ||
    (gr.pools || []).some((p) => ((x - p.x) / (p.rx + 4)) ** 2 + ((y - p.y) / (p.ry + 4)) ** 2 < 1) ||
    (gr.sea || []).some((s) => near(x, y, 4, s)) ||
    (gr.pans || []).some(([px, py, w, h]) => near(x, y, 10, { x: px, y: py, w, h })) ||
    (gr.snow || []).some((s) => s.deep && ((x - s.x) / (s.rx + 8)) ** 2 + ((y - s.y) / (s.ry + 10)) ** 2 < 1) ||
    (gr.tracks || []).some((t) => CL.arena.lineDist(x, y, t.line) < t.hw);

  // ---- The ground, painted over an area `a` (a tile, or the view when nothing can be baked) ----

  /** P17-17: what two of the opening's yards have underfoot: snow, thin and deep, and the white pans of a saltworks. */
  function snow(ctx, s, n = 1) {
    ctx.globalAlpha = s.deep ? 1 : 0.5;
    ctx.beginPath(); // one shape, so that thin snow has no seams
    for (const [dx, dy, k] of [[0, 0, 1], [-0.45, 0.25, 0.6], [0.5, -0.2, 0.62], [0.28, 0.4, 0.55]]) {
      const [x, y] = [s.x + dx * s.rx, s.y + dy * s.ry];
      ctx.moveTo(x + s.rx * k, y);
      ctx.ellipse(x, y, s.rx * k, s.ry * k, 0, 0, Math.PI * 2);
    }
    fill(ctx, s.deep ? '#b9c7cd' : '#dfe5e3');
    if (s.deep) for (const [dx, dy, k] of [[0, -0.12, 0.92], [-0.42, 0.14, 0.52], [0.47, -0.3, 0.54], [0.28, 0.27, 0.46]]) {
      ellipse(ctx, s.x + dx * s.rx, s.y + dy * s.ry, s.rx * k, s.ry * k);
      fill(ctx, '#f1f4f2');
    }
    ctx.globalAlpha = n;
  }
  function yardGround(ctx, gr) {
    for (const s of gr.snow || []) snow(ctx, s);
    if (gr.gate) {
      // The old gate: two posts, and a leaf of rusted iron swung in.
      const [x, y] = gr.gate;
      for (const py of [y - 34, y + 38]) G.story.masonry(ctx, x - 9, py - 30, 18, 32, '#a39d8c', 7, 4, 'weathered');
      ctx.strokeStyle = '#6e4a33';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 5; i++) {
        ctx.moveTo(x - 10 - i * 8, y - 56 + i * 2);
        ctx.lineTo(x - 10 - i * 8, y - 34 + i * 2);
      }
      for (const dy of [-54, -38]) {
        ctx.moveTo(x - 9, y + dy);
        ctx.lineTo(x - 52, y + dy + 10);
      }
      ctx.stroke();
    }
    for (const [x, y, w, h] of gr.pans || []) {
      G.rrect(ctx, x - 6, y - 6, w + 12, h + 12, 9);
      fill(ctx, '#8d7b55');
      G.rrect(ctx, x, y, w, h, 7);
      fill(ctx, '#e9e6da');
      G.rrect(ctx, x + w * 0.12, y + h * 0.5, w * 0.5, h * 0.34, 7);
      fill(ctx, '#c9d2cc'); // brine under the crust
      ctx.strokeStyle = '#c2bda9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (const [x1, y1, x2, y2] of [[0.1, 0.2, 0.34, 0.32], [0.34, 0.32, 0.4, 0.1], [0.34, 0.32, 0.62, 0.4], [0.62, 0.4, 0.88, 0.22], [0.62, 0.4, 0.76, 0.78]]) {
        ctx.moveTo(x + w * x1, y + h * y1);
        ctx.lineTo(x + w * x2, y + h * y2);
      }
      ctx.stroke();
    }
  }

  /** P17-17: the one on the roof, throwing the shields that cover it. They hurt nobody. `down`: those that lie in the yard. */
  function shield(ctx, x, y, i, s = 1, squash = 1) {
    ellipse(ctx, x, y, 11 * s, 11 * s * squash);
    G.fillLine(ctx, ['#8a3f35', '#3f5f74', '#b08a3a', '#5b6b45'][i % 4], 1.2);
    ellipse(ctx, x, y, 3.4 * s, 3.4 * s * squash);
    G.fillLine(ctx, '#a9aaa6', 0.9);
  }
  function roof(ctx, g, down) {
    const R = g.roof;
    if (!R) return;
    const { flight, shields } = CL.drill.ROOF;
    for (const [i, s] of R.thrown.entries()) {
      const k = (g.t - s.t) / flight;
      if (down === k >= 1) {
        const q = Math.min(1, k);
        const x = R.at.x + (s.x - R.at.x) * q;
        const y = R.at.y - 24 + (s.y - R.at.y + 24) * q - Math.sin(q * Math.PI) * 60;
        shield(ctx, x, y, i, 0.9, q < 1 ? 0.35 + 0.65 * Math.abs(Math.cos(q * 12)) : 0.55);
      }
    }
    if (down) return;
    for (let i = R.thrown.length; i < shields + 5; i++) shield(ctx, R.at.x - 76 + i * 19, R.at.y + (i % 2) * 5, i, 0.8, 0.8);
    const c = CL.campaign;
    if (CL.story.state(c).quests.q0?.status !== 'active') return;
    const last = R.thrown.at(-1);
    const since = last ? g.t - last.t : 9;
    const as = CL.story.lookOf(CL.content.get('dialogue', 'opening_driver'), c);
    R.look ||= G.town.personLook({ id: 'opening_driver', role: as.role, gender: as.gender, figure: as.figure }, c.startRealm);
    G.fig.figure(ctx, R.at.x, R.at.y - 6 - (since < 0.3 ? 4 : 0), R.look, { face: 'down', walk: 0, move: since < 0.3 ? 0.8 : 0, t: g.t, scale: 1, art: G.art.style().figures === 'painted' ? 'v02' : null, role: 'local' });
    if (since > 1.5 && R.thrown.length < shields) shield(ctx, R.at.x + 11, R.at.y - 22, R.thrown.length, 0.8);
  }

  /** Paint everything of the ground that lies over `a`. */
  function paintGround(ctx, m, a) {
    const P = WP();
    const gr = m.ground || {};
    const p = prep(m);
    // Grass, its tint, broad tonal bands, worn earth.
    ctx.fillStyle = gr.forest ? '#6f7450' : P.meadow;
    ctx.fillRect(a.x - 2, a.y - 2, a.w + 4, a.h + 4);
    if (gr.tint && TINT[gr.tint]) {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = TINT[gr.tint];
      ctx.fillRect(a.x - 2, a.y - 2, a.w + 4, a.h + 4);
    }
    for (const b of p.bands) {
      if (!near(b.x, b.y, Math.max(b.rx, b.ry), a)) continue;
      ctx.globalAlpha = 0.2;
      ellipse(ctx, b.x, b.y, b.rx, b.ry);
      fill(ctx, b.light ? P.meadowLight : P.meadowDark);
    }
    for (const pt of gr.patches || []) {
      if (!near(pt.x, pt.y, Math.max(pt.rx, pt.ry), a)) continue;
      const dirt = Number.parseInt(String(pt.color || '').slice(1, 3), 16) > Number.parseInt(String(pt.color || '').slice(3, 5), 16);
      ctx.globalAlpha = dirt ? 0.3 : 0.22;
      ellipse(ctx, pt.x, pt.y, pt.rx, pt.ry);
      fill(ctx, dirt ? '#8f7d5c' : P.meadowLight);
    }
    ctx.globalAlpha = 1;
    // Shade under the trees (the leaf litter is the forest's own decor).
    for (const o of m.obstacles || []) {
      if (!['tree', 'pine', 'birch'].includes(o.look) || !near(o.x, o.y, 70, a)) continue;
      ellipse(ctx, o.x + 14, o.y + o.r * 0.6, o.r * 2.3, o.r * 1.3);
      fill(ctx, C.shade);
    }
    // Rises, lit from the upper left as the towns are.
    for (const rs of gr.rises || []) {
      if (!near(rs.x, rs.y, Math.max(rs.rx, rs.ry) + 20, a)) continue;
      ctx.globalAlpha = 0.35;
      ellipse(ctx, rs.x + 14, rs.y + 12, rs.rx, rs.ry);
      fill(ctx, '#545b38');
      ctx.globalAlpha = 1;
      for (const [k, color] of [[1, '#8b8e62'], [0.72, '#979a6c'], [0.44, '#a3a476']]) {
        ellipse(ctx, rs.x - (1 - k) * 10, rs.y - (1 - k) * 16, rs.rx * k, rs.ry * k);
        fill(ctx, color);
      }
    }
    // Tracks: worn earth, a trodden middle, two ruts, puddles.
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const tr of gr.tracks || []) {
      if (!lineSeen(tr.line, tr.hw + 12, a)) continue;
      polyline(ctx, tr.line);
      ctx.strokeStyle = P.roadEdge;
      ctx.lineWidth = tr.hw * 2 + 6;
      ctx.stroke();
      ctx.strokeStyle = P.road;
      ctx.lineWidth = tr.hw * 2 - 2;
      ctx.stroke();
      ctx.strokeStyle = '#5a463024';
      ctx.lineWidth = tr.hw * 0.9;
      ctx.stroke();
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(0, 0);
        const off = tr.line.map(([x, y], i, l) => {
          const [px, py] = l[Math.max(0, i - 1)];
          const [qx, qy] = l[Math.min(l.length - 1, i + 1)];
          const len = Math.hypot(qx - px, qy - py) || 1;
          return [x - ((qy - py) / len) * side * tr.hw * 0.42, y + ((qx - px) / len) * side * tr.hw * 0.42];
        });
        polyline(ctx, off);
        ctx.strokeStyle = '#7a654a';
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();
      }
    }
    ctx.restore();
    for (const pd of p.puddles) {
      if (!near(pd.x, pd.y, pd.w + 4, a)) continue;
      ellipse(ctx, pd.x, pd.y, pd.w + 2, pd.w * 0.5 + 1.5);
      fill(ctx, C.mud);
      ellipse(ctx, pd.x, pd.y, pd.w, pd.w * 0.5);
      fill(ctx, P.waterDeep);
      ctx.globalAlpha = 0.5;
      ellipse(ctx, pd.x - pd.w * 0.3, pd.y - pd.w * 0.12, pd.w * 0.35, pd.w * 0.14);
      fill(ctx, C.waterLight);
      ctx.globalAlpha = 1;
    }
    yardGround(ctx, gr); // P17-17
    // Marsh pools.
    for (const pl of gr.pools || []) {
      if (!near(pl.x, pl.y, Math.max(pl.rx, pl.ry) + 12, a)) continue;
      ellipse(ctx, pl.x + 2, pl.y + 2, pl.rx + 9, pl.ry + 7);
      fill(ctx, C.mud);
      ellipse(ctx, pl.x, pl.y, pl.rx, pl.ry);
      fill(ctx, C.water);
      ctx.globalAlpha = 0.45;
      ellipse(ctx, pl.x - pl.rx * 0.25, pl.y - pl.ry * 0.3, pl.rx * 0.4, pl.ry * 0.22);
      fill(ctx, C.waterLight);
      ctx.globalAlpha = 1;
    }
    // Rivers: cut banks of mud, a grass lip, the water, the deeper middle, stones in the shallows.
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (const s of gr.streams || []) {
      if (!lineSeen(s.line, s.hw + 30, a)) continue;
      polyline(ctx, s.line);
      ctx.strokeStyle = C.bankGrass;
      ctx.lineWidth = s.hw * 2 + 24;
      ctx.stroke();
      ctx.strokeStyle = C.mud;
      ctx.lineWidth = s.hw * 2 + 12;
      ctx.stroke();
      ctx.strokeStyle = C.water;
      ctx.lineWidth = s.hw * 2;
      ctx.stroke();
      ctx.strokeStyle = C.waterDeep;
      ctx.lineWidth = s.hw * 1.05;
      ctx.stroke();
    }
    ctx.restore();
    for (const st of p.shallows) {
      if (!near(st.x, st.y, 8, a)) continue;
      ellipse(ctx, st.x, st.y, st.rx, st.ry);
      G.fillLine(ctx, P.stone, 0.7);
    }
    for (const s of gr.streams || []) for (const c of s.crossings || []) if (lineSeen([[c.x1, c.y1], [c.x2, c.y2]], c.r + 10, a)) crossing(ctx, m, c, P);
    // The sea, its shore and foam.
    for (const s of gr.sea || []) {
      if (!near(s.x, s.y, 0, { x: a.x - s.w - 20, y: a.y - s.h - 20, w: a.w + s.w + 40, h: a.h + s.h + 40 })) continue;
      ctx.fillStyle = C.mud;
      ctx.fillRect(s.x - 14, s.y - 14, s.w + 28, s.h + 28);
      ctx.fillStyle = '#c2b28a';
      ctx.fillRect(s.x - 8, s.y - 8, s.w + 16, s.h + 16);
      ctx.fillStyle = C.waterDeep;
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = '#d9d3bf88';
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x + 4, s.y + 4, s.w - 8, s.h - 8);
    }
    // Reeds at the banks and pools.
    for (const rd of p.reeds) if (near(rd.x, rd.y, 16, a)) reeds(ctx, rd.x, rd.y, rd.n);
    // The map's decor: flowers, ferns, leaves, stones, reeds, gardens.
    for (const [kind, x, y, w, h] of m.decor || []) {
      if (!near(x + w / 2, y + h / 2, 40, a)) continue;
      const cx = x + w / 2;
      const cy = y + h * 0.8;
      if (kind === 'ferns') for (let i = 0; i < 3; i++) G.story.tuft(ctx, cx + (i - 1) * 7, cy + (i % 2) * 3, 1.4, '#4f5a35');
      else if (kind === 'leaves') {
        ctx.fillStyle = C.litter;
        for (let i = 0; i < 5; i++) {
          ellipse(ctx, cx + ((i * 37) % 20) - 10, cy + ((i * 23) % 10) - 5, 2.4, 1.4);
          ctx.fill();
        }
      } else if (kind === 'stones') for (let i = 0; i < 3; i++) {
        ellipse(ctx, cx + (i - 1) * 7, cy + (i % 2) * 2, 3, 2);
        G.fillLine(ctx, P.stone, 0.8);
      }
      else if (kind === 'reeds') reeds(ctx, cx, cy, 4);
      else if (kind === 'garden') {
        ctx.fillStyle = '#5b4a35';
        ctx.globalAlpha = 0.6;
        ctx.fillRect(x, y, w, h);
        ctx.globalAlpha = 1;
        for (let rr = 0; rr < 3; rr++) for (let i = 0; i < 5; i++) G.story.tuft(ctx, x + 8 + i * ((w - 16) / 4), y + 10 + rr * ((h - 16) / 2), 1, '#5f6c3c');
      } else for (let i = 0; i < 4; i++) G.story.tuft(ctx, cx + (i - 1.5) * 8, cy + (i % 2) * 4, 1.2, P.meadowDark, C.flower[(i + x) % 4]);
    }
    // Seeded small marks: tufts, a few dull flowers, worn earth, stones.
    for (const mk of p.marks) {
      if (!near(mk.x, mk.y, 10, a) || wet(gr, mk.x, mk.y)) continue;
      if (mk.kind === 'tuft') G.story.tuft(ctx, mk.x, mk.y, mk.s, P.meadowDark);
      else if (mk.kind === 'flower') G.story.tuft(ctx, mk.x, mk.y, mk.s, P.meadowDark, C.flower[mk.c]);
      else if (mk.kind === 'earth') {
        ctx.globalAlpha = 0.35;
        ellipse(ctx, mk.x, mk.y, 7 * mk.s, 3 * mk.s);
        fill(ctx, '#8b7756');
        ctx.globalAlpha = 1;
      } else {
        ellipse(ctx, mk.x, mk.y, 2.6 * mk.s, 1.8 * mk.s);
        G.fillLine(ctx, P.stone, 0.7);
      }
    }
    edge(ctx, m, a);
  }

  /** A ford (paler, broken water and stepping stones) or a bridge (masonry or timber, by the land's culture). */
  function crossing(ctx, m, c, P) {
    const len = Math.hypot(c.x2 - c.x1, c.y2 - c.y1) || 1;
    const [ux, uy] = [(c.x2 - c.x1) / len, (c.y2 - c.y1) / len];
    const [nx, ny] = [-uy, ux];
    ctx.save();
    if (c.kind !== 'bridge') {
      ctx.globalAlpha = 0.55;
      for (let d = 0; d < len; d += 22) {
        const w = c.r * (0.7 + ((d * 7) % 5) / 10);
        ellipse(ctx, c.x1 + ux * d, c.y1 + uy * d, w * 0.5, 12);
        fill(ctx, C.shallows);
      }
      ctx.globalAlpha = 1;
      for (let d = 18; d < len - 10; d += 30) {
        ellipse(ctx, c.x1 + ux * d + nx * ((d % 3) - 1) * 6, c.y1 + uy * d + ny * ((d % 3) - 1) * 6, 7, 5);
        G.fillLine(ctx, P.stone, 0.8);
      }
      ctx.restore();
      return;
    }
    const culture = m.land?.settlement?.culture || 'border';
    const timber = ['hrothmark', 'border'].includes(culture);
    const half = c.r - 8;
    const corner = (s, d) => [c.x1 + ux * d + nx * half * s, c.y1 + uy * d + ny * half * s];
    G.poly(ctx, [...corner(-1, 0), ...corner(1, 0), ...corner(1, len), ...corner(-1, len)]);
    G.fillLine(ctx, timber ? P.wood : P.stone, 1.2);
    ctx.strokeStyle = timber ? P.woodShade : P.stoneShade;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let d = timber ? 9 : 14; d < len; d += timber ? 9 : 14) {
      const [ax, ay] = corner(-1, d);
      const [bx, by] = corner(1, d);
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
    }
    if (!timber) {
      // Masonry: the courses' joints staggered along the deck.
      for (let d = 7; d < len; d += 28) {
        for (const s of [-0.5, 0.5]) {
          const [ax, ay] = [c.x1 + ux * d + nx * half * s, c.y1 + uy * d + ny * half * s];
          ctx.moveTo(ax, ay);
          ctx.lineTo(ax + ux * 14, ay + uy * 14);
        }
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  /** A clump of reeds with their brown heads. */
  function reeds(ctx, x, y, n) {
    ctx.strokeStyle = C.reed;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const rx = x + (i - (n - 1) / 2) * 4;
      ctx.moveTo(rx, y + 3);
      ctx.lineTo(rx + (i % 2 ? 2 : -2), y - 11 - (i % 3) * 3);
    }
    ctx.stroke();
    ctx.fillStyle = C.reedHead;
    for (let i = 0; i < n; i += 2) {
      ellipse(ctx, x + (i - (n - 1) / 2) * 4 + (i % 2 ? 2 : -2), y - 12 - (i % 3) * 3, 1.5, 3.2);
      ctx.fill();
    }
  }

  /**
   * The field's edge as land going on: beyond the bounds the grass darkens a little under a hedgerow of
   * seeded clumps along the line, broken where a road or the river leaves, never a hard box.
   */
  function edge(ctx, m, a) {
    const b = m.bounds;
    const gr = m.ground || {};
    const W = m.width;
    const H = m.height;
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#4d5434';
    for (const [x, y, w, h] of [[0, 0, W, b.minY - 18], [0, b.maxY + 18, W, H - b.maxY - 18], [0, 0, b.minX - 18, H], [b.maxX + 18, 0, W - b.maxX - 18, H]]) if (w > 0 && h > 0 && near(x + w / 2, y + h / 2, Math.max(w, h) / 2, a)) ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    const sea = gr.sea || [];
    const r = G.rng((m.land?.seed || 7) % 9973 || 7);
    const lines = [
      [b.minX, b.minY - 26, b.maxX, b.minY - 26],
      [b.minX, b.maxY + 26, b.maxX, b.maxY + 26],
      [b.minX - 26, b.minY, b.minX - 26, b.maxY],
      [b.maxX + 26, b.minY, b.maxX + 26, b.maxY],
    ];
    for (const [x1, y1, x2, y2] of lines) {
      const len = Math.hypot(x2 - x1, y2 - y1);
      for (let d = 0; d < len; d += 22) {
        const [x, y] = [x1 + ((x2 - x1) * d) / len, y1 + ((y2 - y1) * d) / len];
        const roll = r();
        const size = 10 + r() * 9;
        if (!near(x, y, 26, a) || roll < 0.18) continue; // gaps, as a hedge has
        if (sea.some((s) => near(x, y, 30, s)) || wet(gr, x, y) || (gr.tracks || []).some((t) => CL.arena.lineDist(x, y, t.line) < t.hw + 14)) continue;
        ellipse(ctx, x + 3, y + 4, size, size * 0.7);
        fill(ctx, 'rgba(30,34,20,0.25)');
        ellipse(ctx, x, y, size, size * 0.8);
        fill(ctx, C.hedge);
        ellipse(ctx, x - size * 0.3, y - size * 0.3, size * 0.55, size * 0.45);
        fill(ctx, C.hedgeLight);
      }
    }
  }

  /** The baked tiles, most recently used last (their own cache: plain 2D canvases the size of a tile). */
  const tiles = () => G.pool('field-ground'); // P16-01: counted with the other pictures (js/art/kit.js)
  function tileOf(key, q, a, paint) {
    const id = `${key}@${q}`;
    const kept = tiles().get(id);
    if (kept) return kept;
    const c = root.document.createElement('canvas');
    c.width = Math.ceil(TILE * q);
    c.height = Math.ceil(TILE * q);
    const cx = c.getContext('2d', { willReadFrequently: true });
    cx.setTransform(q, 0, 0, q, -a.x * q, -a.y * q);
    paint(cx);
    return tiles().set(id, c, BAKE.tiles);
  }

  /**
   * The ground in view (P15-04): baked tiles of the field, then the river's slow current live over them.
   * `k`: device pixels per world pixel. Where nothing can be baked (Node's tests), painted directly.
   */
  function ground(ctx, m, v, t, k = 1) {
    const W = m.width;
    const H = m.height;
    ctx.fillStyle = WP().meadowDark;
    ctx.fillRect(v.x, v.y, v.w, v.h); // beyond the field, if the view reaches past it
    if (!root.document || !baking() || m.ground?.tide) paintGround(ctx, m, v);
    else {
      const q = bakeScale(k);
      const id = idOf(m);
      const [tx0, ty0] = [Math.max(0, Math.floor(v.x / TILE)), Math.max(0, Math.floor(v.y / TILE))];
      const [tx1, ty1] = [Math.min(Math.ceil(W / TILE) - 1, Math.floor((v.x + v.w) / TILE)), Math.min(Math.ceil(H / TILE) - 1, Math.floor((v.y + v.h) / TILE))];
      for (let ty = ty0; ty <= ty1; ty++)
        for (let tx = tx0; tx <= tx1; tx++) {
          const a = { x: tx * TILE, y: ty * TILE, w: TILE, h: TILE };
          const img = tileOf(`ft:${id}:${tx},${ty}`, q, a, (c) => paintGround(c, m, a));
          ctx.drawImage(img, a.x, a.y, TILE, TILE);
        }
    }
    // The current: pale streaks drifting down the river.
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const s of m.ground?.streams || []) {
      if (!lineSeen(s.line, s.hw, v)) continue;
      polyline(ctx, s.line);
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = C.waterLight;
      ctx.lineWidth = Math.max(2, s.hw * 0.12);
      ctx.setLineDash([26, 120]);
      ctx.lineDashOffset = -t * 14;
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // ---- The pieces: trees, bushes, rocks, what people built, the finds ----

  /** A weathered palette for the kit's painters that take one (fence, wagon, wall). */
  let kitPal = null;
  const wpal = () => {
    if (!kitPal) {
      const P = WP();
      kitPal = { ...G.PAL, wood: P.wood, woodShade: P.woodShade, stone: P.stone, stoneShade: P.stoneShade, stoneDark: P.stoneDark, cloth: P.cloth, grass: P.meadow };
    }
    return kitPal;
  };

  /** How much room a piece's picture needs above and around its footprint. */
  function boxOf(o) {
    const tall = { tower: 190, gatehouse: 90, curtain: 70, townwall: 60, house: 150, tree: 110, pine: 120, birch: 110, statue: 70, standing_stone: 70, shrine: 60, well: 60 }[o.look] || 50;
    const fw = o.shape === 'rect' ? o.w : o.r * 2;
    const fh = o.shape === 'rect' ? o.h : o.r * 2;
    const side = o.look === 'tower' ? 40 : o.look === 'tree' || o.look === 'pine' || o.look === 'birch' ? 45 : 30;
    return { w: fw + side * 2, h: fh + tall + 30, ox: side, oy: tall };
  }

  /** Paint a piece with its footprint's top-left at (0, 0) (the cache puts it in place). */
  function paintPiece(ctx, o, t) {
    const P = WP();
    const at = o.shape === 'rect' ? { ...o, x: 0, y: 0 } : { ...o, x: o.r, y: o.r };
    const foot = at.shape === 'circle' ? at.y + at.r * 0.5 : at.y + at.h;
    const seed = o.seed ?? Math.abs(Math.round(o.x * 7 + o.y * 13)) % 997;
    const culture = G.CULTURES[o.culture] ? o.culture : 'border';
    switch (o.look) {
      case 'tree':
      case 'pine':
      case 'birch': {
        const sc = (o.r / 20) * 1.2;
        if (o.look === 'tree' && seed % 5 === 0) G.story.wornTree(ctx, at.x, foot, sc, seed);
        else G.story.tree(ctx, at.x, foot, sc, seed, o.look === 'tree' ? 'broad' : o.look, 0, 'weathered');
        break;
      }
      case 'bush':
        G.story.bush(ctx, at.x, foot, (o.r / 14) * 1.15, seed, null, 'weathered');
        break;
      case 'rock':
        stone(ctx, at.x, foot, (o.r / 15) * 1.1, seed, P);
        break;
      case 'curtain':
      case 'townwall': {
        const h = o.look === 'curtain' ? 36 : 26;
        G.story.masonry(ctx, at.x, foot - h, at.w, h, P.stone, 9, seed, 'weathered');
        for (let x = at.x + 4; x < at.x + at.w - 8; x += 16) {
          G.story.masonry(ctx, x, foot - h - 8, 9, 8, P.stone, 8, seed + x, 'weathered');
        }
        break;
      }
      case 'gatehouse': {
        G.story.masonry(ctx, at.x, foot - 50, at.w, 50, P.stone, 9, seed, 'weathered');
        for (let x = at.x + 4; x < at.x + at.w - 8; x += 16) G.story.masonry(ctx, x, foot - 58, 9, 8, P.stone, 8, seed + x, 'weathered');
        G.story.door(ctx, at.x + at.w / 2, foot, 30, 34, G.story.materialsOf(culture).door, true, 'weathered');
        break;
      }
      case 'tower':
        G.story.tower(ctx, at.x, foot, o.r / 22, 50, 15, G.CULTURES[culture].roofs[0], t, o.realm ? G.realm(o.realm) : null, 'weathered');
        break;
      case 'house': {
        const spec = G.town.specOf({ ...at, look: 'house' }, o.seed || 0, { culture });
        G.building(ctx, { ...spec, variant: 'weathered', culture }, 0, 0);
        break;
      }
      case 'well':
        G.story.well(ctx, at.x, at.y + at.r * 0.6, o.r / 15, 'weathered');
        break;
      case 'haystack':
        ellipse(ctx, at.x + 4, foot + 1, o.r * 1.1, o.r * 0.4);
        fill(ctx, 'rgba(30,26,18,0.25)');
        ellipse(ctx, at.x, at.y - o.r * 0.2, o.r, o.r * 1.05);
        G.fillLine(ctx, '#a48a54', 1);
        ctx.strokeStyle = '#7d6a3e';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = -2; i <= 2; i++) {
          ctx.moveTo(at.x + i * o.r * 0.3, at.y - o.r * 0.9);
          ctx.lineTo(at.x + i * o.r * 0.42, at.y + o.r * 0.6);
        }
        ctx.stroke();
        break;
      case 'fence':
        if (at.w >= at.h) G.fence(ctx, at.x, foot, at.x + at.w, foot, 1.2, wpal());
        else G.fence(ctx, at.x + at.w / 2, at.y, at.x + at.w / 2, foot, 1.2, wpal());
        break;
      case 'cart':
        G.wagon(ctx, at.x + at.w / 2, foot, 0.8, seed % 2 ? 1 : -1, 0, P.cloth, wpal());
        break;
      case 'broken_cart':
        ctx.save();
        ctx.translate(at.x + at.w / 2, foot);
        ctx.rotate(seed % 2 ? 0.18 : -0.18);
        G.wagon(ctx, 0, 0, 0.75, seed % 2 ? 1 : -1, 0, P.woodShade, wpal());
        ctx.restore();
        ellipse(ctx, at.x + (seed % 2 ? -6 : at.w + 6), foot - 4, 9, 4);
        G.fillLine(ctx, P.wood, 1);
        break;
      case 'statue':
        ellipse(ctx, at.x + 4, foot + 1, o.r, o.r * 0.4);
        fill(ctx, 'rgba(30,26,18,0.25)');
        G.story.masonry(ctx, at.x - o.r * 0.8, foot - 14, o.r * 1.6, 14, P.stone, 7, seed, 'weathered');
        G.rrect(ctx, at.x - 6, foot - 42, 12, 29, 5);
        G.fillLine(ctx, P.stone, 1);
        ellipse(ctx, at.x, foot - 46, 5.5, 5.5);
        G.fillLine(ctx, P.stone, 1);
        ellipse(ctx, at.x - 3, foot - 30, 3, 5);
        fill(ctx, C.moss);
        break;
      case 'shrine':
        ellipse(ctx, at.x + at.w / 2 + 4, foot + 1, at.w / 2, 5);
        fill(ctx, 'rgba(30,26,18,0.25)');
        G.story.masonry(ctx, at.x + 4, foot - 26, at.w - 8, 26, P.stone, 7, seed, 'weathered');
        G.poly(ctx, [at.x, foot - 24, at.x + at.w / 2, foot - 40, at.x + at.w, foot - 24]);
        G.fillLine(ctx, '#595c60', 1);
        ctx.fillStyle = G.story.INK;
        G.rrect(ctx, at.x + at.w / 2 - 5, foot - 18, 10, 12, 4);
        ctx.fill();
        break;
      case 'standing_stone':
        ellipse(ctx, at.x + 4, foot + 1, o.r, o.r * 0.4);
        fill(ctx, 'rgba(30,26,18,0.25)');
        G.poly(ctx, [at.x - o.r * 0.8, foot, at.x - o.r * 0.6, foot - 42, at.x + o.r * 0.2, foot - 48, at.x + o.r * 0.8, foot - 36, at.x + o.r * 0.7, foot]);
        G.fillLine(ctx, P.stoneShade, 1);
        ellipse(ctx, at.x - 2, foot - 30, 4, 6);
        fill(ctx, C.lichen);
        break;
      case 'cairn':
        for (const [dx, dy, sc] of [[-6, 0, 0.7], [6, 0, 0.7], [0, -8, 0.6], [0, -15, 0.45]]) stone(ctx, at.x + dx, foot + dy, sc, seed + dx, P);
        break;
      case 'ruin':
        G.story.masonry(ctx, at.x, foot - 24, at.w * 0.6, 24, P.stone, 8, seed, 'weathered');
        G.story.masonry(ctx, at.x + at.w * 0.66, foot - 12, at.w * 0.34, 12, P.stone, 8, seed + 1, 'weathered');
        ellipse(ctx, at.x + at.w * 0.3, foot - 24, 8, 3);
        fill(ctx, C.moss);
        break;
      case 'parapet':
        G.rrect(ctx, at.x - o.r, at.y - o.r - 3, o.r * 2, o.r * 1.6, 2);
        G.fillLine(ctx, P.stoneShade, 0.8);
        break;
      default:
        return false;
    }
    return true;
  }
  /** A weathered stone: an uneven block, lit from the upper left. */
  function stone(ctx, x, y, s, seed, P) {
    const r = G.rng(seed * 13 + 5);
    const w = 14 * s;
    const h = 10 * s;
    ellipse(ctx, x + 3, y + 1, w * 1.05, h * 0.45);
    fill(ctx, 'rgba(30,26,18,0.25)');
    G.poly(ctx, [x - w, y, x - w * (0.7 + r() * 0.2), y - h * (0.8 + r() * 0.3), x - w * 0.1, y - h * (1.2 + r() * 0.3), x + w * (0.6 + r() * 0.2), y - h * (0.9 + r() * 0.2), x + w, y]);
    G.fillLine(ctx, P.stone, 1);
    G.poly(ctx, [x + w * 0.1, y - h * 0.2, x + w * 0.6, y - h * 0.8, x + w, y, x + w * 0.2, y]);
    fill(ctx, P.stoneShade);
  }

  const LOOKS = new Set(['tree', 'pine', 'birch', 'bush', 'rock', 'curtain', 'townwall', 'gatehouse', 'tower', 'house', 'well', 'haystack', 'fence', 'cart', 'broken_cart', 'statue', 'shrine', 'standing_stone', 'cairn', 'ruin', 'parapet']);

  /**
   * Draw an obstacle of a field from the land in the town look; false when it is not one of ours (the kit
   * draws it). Each piece is baked once per look and device scale, in its own pool.
   */
  function obstacle(ctx, o, _t, _g, k = 1) {
    if (!LOOKS.has(o.look)) return false;
    const box = boxOf(o);
    const left = o.shape === 'rect' ? o.x : o.x - o.r;
    const top = o.shape === 'rect' ? o.y : o.y - o.r;
    if (!root.document) {
      ctx.save();
      ctx.translate(left, top);
      paintPiece(ctx, o, 0);
      ctx.restore();
      return true;
    }
    const seed = o.seed ?? Math.abs(Math.round(o.x * 7 + o.y * 13)) % 997;
    const size = o.shape === 'rect' ? `${o.w}x${o.h}` : `r${o.r}`;
    const key = `fp:${o.look}:${size}:${seed}:${o.culture || ''}:${o.realm || ''}`;
    const q = Math.min(2, Math.max(0.5, Math.round(k * 4) / 4));
    const img = G.cached(key, q, box.w, box.h, box.ox, box.oy, (c) => paintPiece(c, o, 0), BAKE.pieces, 'field-pieces');
    ctx.drawImage(img, left - box.ox, top - box.oy, box.w, box.h);
    return true;
  }

  G.field = { TILE, BAKE, ours, ground, obstacle, paintGround, paintPiece, yardGround, snow, roof, bakeScale, tilesBaked: () => tiles().entries.size };
})(typeof window !== 'undefined' ? window : globalThis);
