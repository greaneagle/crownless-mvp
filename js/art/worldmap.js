/* Crownless art: the strategic map (P10-G4, D-P10k). What js/render.js calls to draw the world map in
 * the art kit: the terrain (into the renderer's cached layer, one per zoom step), the settlements and
 * sites as miniatures, the parties as small figures with their banners, siege camps, and your company.
 *
 * Everything the map already did stays the renderer's: which places and parties show (sight and the
 * fog), where a party is drawn (beside a landmark), the labels and count badges, the rings for contract
 * and quest targets, the edge markers, night and every tap target.
 *
 * P12-04 (D-P12e): the miniatures are physical, in world scale. Each kind has a size in map units
 * (`SIZE`), drawn at that size × the zoom (`scaleOf`), never under `MIN_PX` across (Debug switches: `map.miniatureMinimum`, `map.miniatureMinimumPx`); labels, badges,
 * rings and tap areas stay screen-sized (the renderer's). The legacy switch `map.constantMiniatures`
 * keeps the old screen-sized icons.
 *
 * P14-11 (D-P14b): the weathered map. `variantOf()` is 'weathered' or 'original', the device's Settings →
 * Art (Places): the land, the places and the camps take it as an argument and read their palette from
 * `palOf`, never a swapped one. The figures follow the Figures setting on their own (`artOf`): V02 or the
 * original. Both are in every stamp's key. Sizes, anchors, rings and banners are the same in either.
 * A miniature is drawn once per kind, culture, side, facing, step
 * and bake scale (`cached`, the bake scale one of `BAKE`) and stamped: 200 parties stay cheap. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;
  const { PAL, STYLE, ellipse, fill, poly, rrect, fillLine, tone } = G;

  const FIGURE = 0.62; // legacy party figures (the approved artwork uses the demo's single figure)

  // ---- The two looks (P14-11) ----
  /**
   * The weathered map's palette: the weathered town's dry grass, grey stone and dulled roofs. The grass is
   * lighter than a town's, as the fog of sight lies over most of it, and the roads stand out from it at
   * least as much as the original's do (tests/art-map.test.js measures both).
   */
  const WORN = {
    ...PAL,
    grass: '#92966b',
    grassLight: '#a2a577',
    grassDark: '#7a8054',
    meadow: '#aaa575',
    field: '#b8a065',
    fieldGreen: '#8e9558',
    forestDark: '#4d5836',
    road: '#dcc292',
    roadEdge: '#8a7350',
    cobble: '#a99d83',
    stone: '#aba18a',
    stoneShade: '#807663',
    stoneDark: '#635a48',
    timber: '#493b2d',
    water: '#658e98',
    waterDeep: '#48686f',
    waterLight: '#a3bcb8',
    sand: '#c3b082',
    bank: '#8f7f58',
    rock: '#948c79',
    rockShade: '#746c5b',
    snow: '#dcd8c8',
    mountain: '#8f8671',
    mountainShade: '#6d6554',
    wood: '#8c6b47',
    woodShade: '#4f3d2c',
    cloth: '#d3c4a4',
    door: '#594331',
    mound: '#8f9363',
    moundShade: '#777b50',
    marsh: '#74805a',
    reeds: '#59663c',
    tent: ['#6e4434', '#4d2d22', '#857866', '#685d4e'],
    roofs: { slate: ['#5f6a76', '#474f5a'], shingle: ['#655747', '#4b4035'] },
  };
  /** The original's colours that were written beside their shapes, under the same names. */
  const PLAIN = { ...PAL, mound: '#8fae6c', moundShade: '#7f9d5f', marsh: '#87a77c', reeds: '#5f7f4a', tent: ['#6a3a2a', '#4e2a20', '#8a7a6a', '#6e6252'] };
  const palOf = (variant) => (variant === 'weathered' ? WORN : PLAIN);
  const variantOf = () => G.art.style().setting;
  /** The figures' art: the painted figure (V02) or the original, by the Figures setting. */
  const artOf = () => (G.art.style().figures === 'painted' ? 'v02' : null);

  // ---- World scale (P12-04) ----
  /** Each miniature's width in map units (1 unit = 8.8 world px across): a town larger than a fort larger
   * than a village, a party smaller than a village. At 1× (the opening zoom) close to the old sizes. */
  const SIZE = { town: 11, fort: 10.2, village: 8.7, site: 4.6, party: 7.4, company: 8.4 };
  /** The art's box width in px at scale 1 (what each miniature was drawn at before P12-04). */
  const BOX = { town: 90, fort: 90, village: 90, site: 40, party: 70, company: 74 };
  const MIN_PX = 14; // nothing is drawn narrower than this, at "fit" on the largest map
  const BAKE = [0.5, 1, 1.6, 2.6]; // the bake scales: a miniature is baked at the smallest at or above its scale
  CL.tuning?.register('map.constantMiniatures', { group: 'Map', label: 'Constant-size miniatures', help: 'Towns, sites and parties keep the same size on screen at every zoom (as before 6.4.0). Only the picture: taps, travel and distances are the same either way.', default: false, kind: 'switch', legacy: true });
  // The owner (2026-12-06): the minimum can be turned off, or its size changed, to judge the map without it.
  CL.tuning?.register('map.miniatureMinimum', { group: 'Map', label: 'Minimum miniature size', help: 'Nothing on the map is drawn narrower than the minimum size below. Off: everything shrinks with the land at every zoom, camps too. Only the picture.', default: true, kind: 'switch' });
  CL.tuning?.register('map.miniatureMinimumPx', { group: 'Map', label: 'Minimum size', unit: 'px', help: 'The narrowest a town, camp or party is drawn when the minimum is on.', default: MIN_PX, min: 4, max: 40, step: 1, kind: 'number' });
  /** A kind's size: its own, or (a pack's new settlement type) a village's. */
  const kindOf = (kind) => (SIZE[kind] ? kind : 'village');
  // The approved lab used twice VIEW.sx/sy. Flying through the map magnifies the land, not the people.
  const artRatio = (kind) => SIZE[kind] * CL.world.VIEW.sx / BOX[kind];
  const artZoom = (kind, zoom) => kind === 'party' || kind === 'company'
    ? 2 * G.mapLandscape.partyZoom(zoom / 2)
    : Math.min(zoom, 4.2);
  /** Miniature scale in screen pixels, with the approved soft party cap and the existing minimum. */
  function scaleOf(kind, zoom) {
    if (CL.tuning?.get('map.constantMiniatures') === true) return 1;
    const k = kindOf(kind);
    const s = artRatio(k) * artZoom(k, zoom);
    if (CL.tuning?.get('map.miniatureMinimum') === false) return s;
    return Math.max((CL.tuning?.get('map.miniatureMinimumPx') ?? MIN_PX) / BOX[k], s);
  }
  /** The bake scale for a drawn scale: the smallest step at or above it (the largest beyond them). */
  const bakeOf = (m) => BAKE.find((b) => b >= m - 1e-6) ?? m;
  /** Draw at (x, y) scaled by `m`: `draw(x, y, k)` in the miniature's own units, baked sharp for `m`. */
  function scaled(ctx, x, y, m, k, draw) {
    screen = k;
    if (m === 1) return draw(x, y, k);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(m, m);
    const out = draw(0, 0, k * bakeOf(m));
    ctx.restore();
    return out;
  }

  let screen = 1; // the pixels a unit of the picture being drawn has at scale 1 (`scaled`)
  const exactAt = new Map(); // a picture's key → the last scale it was painted at beyond the steps
  /**
   * P16-07 (D-P16j): a miniature's picture (`G.cached`). While the zoom changes, one that is not kept at its
   * scale may be drawn from another it is kept at, and is painted when the frame has time, a few a frame.
   * Beyond the bake steps every zoom has a scale of its own (a town from 2.4× to 4.2×): painted at rest only.
   */
  function kept(key, k, w, h, ox, oy, paint) {
    const ease = G.mapLandscape.easing;
    const beyond = k > screen * BAKE[BAKE.length - 1] + 1e-6;
    if (!ease.on || G.held(key, k) || (ease.spent < ease.allow && !(beyond && ease.moving))) {
      const t0 = ease.on ? performance.now() : 0;
      const img = G.cached(key, k, w, h, ox, oy, paint);
      if (ease.on) ease.spent += performance.now() - t0;
      if (beyond) {
        if (exactAt.size > 500) exactAt.clear(); // only a hint: which scale to look for
        exactAt.set(key, k);
      }
      return img;
    }
    const scales = [...BAKE.map((b) => b * screen), exactAt.get(key) ?? 0].filter((q) => q && G.held(key, q)).sort((a, b) => a - b);
    const near = scales.find((q) => q >= k) ?? scales.pop();
    ease.waits = true;
    return G.cached(key, near ?? Math.min(k, screen * BAKE[BAKE.length - 1]), w, h, ox, oy, paint);
  }

  // ---- Terrain (map units through CL.world.toPx into the layer's world pixels) ----

  /** What a stamp's key carries of the look ('' for the original's, as before). */
  const keyOf = (variant) => (variant === 'weathered' ? ':w' : '');

  /** The weathered land: worn patches, then small dry flecks and grass strokes (seeded, drawn into the layer). */
  function landWear(ctx, e) {
    const r = G.rng(28419);
    const area = e.w * e.h;
    for (let i = 0; i < area / 26000; i++) {
      ellipse(ctx, r() * e.w, r() * e.h, 18 + r() * 46, 8 + r() * 18);
      fill(ctx, r() > 0.5 ? '#4a45261c' : '#c9b98a20');
    }
    // One path a tone, so the bake stays cheap.
    for (const [colour, n] of [['#4b4a2a2e', area / 900], ['#d4c79a2e', area / 1100]]) {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const x = r() * e.w;
        const y = r() * e.h;
        const w = 1 + r() * 3.4;
        ctx.moveTo(x + w, y);
        ctx.ellipse(x, y, w, 0.5 + r(), 0, 0, Math.PI * 2);
      }
      fill(ctx, colour);
    }
    ctx.strokeStyle = '#5f663e66';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (let i = 0; i < area / 2600; i++) {
      const x = r() * e.w;
      const y = r() * e.h;
      for (const d of [-1.6, 0, 1.6]) {
        ctx.moveTo(x + d, y);
        ctx.lineTo(x + d * 1.7, y - 2.4 - r() * 1.6);
      }
    }
    ctx.stroke();
  }
  /** The wood's floor breaks up along its edge: soft clumps of undergrowth, its shape as before. */
  function forestEdge(ctx, pts, P) {
    const r = G.rng(pts.length * 91 + 5);
    ctx.globalAlpha = 0.3;
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i];
      const [bx, by] = pts[(i + 1) % pts.length];
      const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 13);
      for (let j = 0; j < n; j++) {
        const t = (j + r() * 0.6) / n;
        ellipse(ctx, ax + (bx - ax) * t, ay + (by - ay) * t, 6 + r() * 7, 3 + r() * 3);
        fill(ctx, P.forestDark);
      }
    }
    ctx.globalAlpha = 1;
  }
  /** Points along a smoothed line, `gap` px apart: [x, y, angle]. */
  function along(pts, gap) {
    const out = [];
    let left = gap / 2;
    const step = (ax, ay, bx, by) => {
      const d = Math.hypot(bx - ax, by - ay);
      let at = left;
      for (; at < d; at += gap) out.push([ax + ((bx - ax) * at) / d, ay + ((by - ay) * at) / d, Math.atan2(by - ay, bx - ax)]);
      left = at - d;
    };
    let [px, py] = pts[0] || [0, 0];
    const curve = (cx, cy, ex, ey) => {
      const [sx, sy] = [px, py];
      for (let i = 1; i <= 10; i++) {
        const t = i / 10;
        const x = (1 - t) ** 2 * sx + 2 * t * (1 - t) * cx + t * t * ex;
        const y = (1 - t) ** 2 * sy + 2 * t * (1 - t) * cy + t * t * ey;
        step(px, py, x, y);
        [px, py] = [x, y];
      }
    };
    // The same curve as `smooth` draws.
    for (let i = 1; i < pts.length - 1; i++) curve(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    if (pts.length > 1) step(px, py, ...pts[pts.length - 1]);
    return out;
  }
  /** Broken cart ruts down a road and loose stones beside it. The road's own edge stays clean and clear. */
  function roadWear(ctx, pts) {
    const r = G.rng(Math.round(pts.length * 131 + (pts[0]?.[0] || 0)));
    const at = along(pts, 7);
    ctx.strokeStyle = '#6b523657';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (const [x, y, a] of at) {
      for (const side of [-1.1, 1.1]) {
        if (r() < 0.3) continue;
        const [ox, oy] = [x - Math.sin(a) * side, y + Math.cos(a) * side];
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(a) * 5, oy + Math.sin(a) * 5);
      }
    }
    ctx.stroke();
    ctx.beginPath();
    for (const [x, y, a] of at) {
      if (r() < 0.78) continue;
      const side = (r() < 0.5 ? -1 : 1) * (4.8 + r() * 2);
      const [ox, oy] = [x - Math.sin(a) * side, y + Math.cos(a) * side];
      ctx.moveTo(ox + 1.1, oy);
      ctx.ellipse(ox, oy, 1.1, 0.8, 0, 0, Math.PI * 2);
    }
    fill(ctx, '#b3a684');
  }
  /** Slow water: short pale and dark strokes with the stream. */
  function ripples(ctx, pts, width, P) {
    const r = G.rng(Math.round(width * 17 + pts.length));
    const at = along(pts, 12);
    for (const [colour, skip] of [[P.waterDeep, 0.45], [P.waterLight, 0.6]]) {
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = colour;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (const [x, y, a] of at) {
        const side = (r() - 0.5) * width * 0.7;
        if (r() < skip) continue;
        const [ox, oy] = [x - Math.sin(a) * side, y + Math.cos(a) * side];
        ctx.moveTo(ox, oy);
        ctx.lineTo(ox + Math.cos(a) * 5, oy + Math.sin(a) * 5);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** Draw the whole terrain into the cached layer. `e` is its extent, `k` its pixels per world pixel. */
  function terrain(ctx, m, e, k, variant = variantOf()) {
    const P = palOf(variant);
    const aged = variant === 'weathered';
    const W = CL.world;
    const { toPx, terrainAt } = W;
    const sx = W.VIEW.sx; // world px per map unit
    const b = W.bounds();
    const [left, top] = toPx(0, 0);
    const [right, bottom] = toPx(b.w, b.h);
    ctx.fillStyle = P.grass;
    ctx.fillRect(0, 0, e.w, e.h);
    // Soft variation in the grass: big pale and dark blobs, fixed to the map.
    const r = G.rng(1907);
    for (let i = 0; i < Math.round((e.w * e.h) / 90000); i++) {
      ctx.globalAlpha = 0.28;
      ellipse(ctx, r() * e.w, r() * e.h, 60 + r() * 140, 40 + r() * 80);
      fill(ctx, r() < 0.55 ? P.grassLight : r() < 0.5 ? P.meadow : P.grassDark);
    }
    ctx.globalAlpha = 1;
    if (aged) landWear(ctx, e);
    // The sea beyond a coast, with a sand rim and a pale shallows band.
    for (const side of m.coast || []) {
      const rect = { north: [0, 0, e.w, top], south: [0, bottom, e.w, e.h - bottom], west: [0, 0, left, e.h], east: [right, 0, e.w - right, e.h] }[side];
      if (!rect) continue;
      ctx.fillStyle = P.sand;
      const pad = 9;
      const [x, y, w, h] = rect;
      ctx.fillRect(side === 'east' ? x - pad : x, side === 'south' ? y - pad : y, side === 'east' || side === 'west' ? w + pad : w, side === 'north' || side === 'south' ? h + pad : h);
      ctx.fillStyle = P.water;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = P.waterLight;
      ctx.globalAlpha = 0.55;
      if (side === 'east') ctx.fillRect(x, y, 8, h);
      if (side === 'west') ctx.fillRect(x + w - 8, y, 8, h);
      if (side === 'north') ctx.fillRect(x, y + h - 8, w, 8);
      if (side === 'south') ctx.fillRect(x, y, w, 8);
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = P.waterLight;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < Math.max(4, (w * h) / 6000); i++) {
        const px = x + 14 + r() * Math.max(1, w - 28);
        const py = y + 14 + r() * Math.max(1, h - 28);
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(px + 6, py - 4, px + 12, py);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // Fields round the villages (looks only).
    for (const s of Object.values(CL.content.table('settlements'))) {
      if (s.type !== 'village') continue;
      const fr = G.rng([...s.id].reduce((a, c) => a + c.charCodeAt(0), 0));
      const [cx, cy] = toPx(s.mapX, s.mapY);
      for (let i = 0; i < 4; i++) {
        const a = fr() * Math.PI * 2;
        const d = 22 + fr() * 16;
        const fx = cx + Math.cos(a) * d;
        const fy = cy + Math.sin(a) * d * 0.6 + 8;
        if (terrainAt(...W.fromPx(fx, fy)) !== 'grass') continue;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate((fr() - 0.5) * 0.5);
        const [fw, fh] = [18 + fr() * 10, 10 + fr() * 6];
        const colour = fr() < 0.5 ? P.field : P.fieldGreen;
        rrect(ctx, -fw / 2, -fh / 2, fw, fh, 2);
        fill(ctx, colour);
        ctx.strokeStyle = tone(colour, -0.12);
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        for (let yy = -fh / 2 + 2.5; yy < fh / 2; yy += 3) {
          ctx.moveTo(-fw / 2 + 2, yy);
          ctx.lineTo(fw / 2 - 2, yy);
        }
        ctx.stroke();
        if (aged) {
          // A trampled corner and a fallow strip.
          ellipse(ctx, fw * 0.22, fh * 0.1, fw * 0.2, fh * 0.2);
          fill(ctx, '#5a46302e');
        }
        ctx.restore();
      }
    }
    // Areas: marsh pools and reeds, hills as mounds, mountains as shaded peaks (snow up high).
    for (const a of m.areas || []) {
      const box = polyBox(a.poly);
      if (a.kind === 'marsh') {
        G.poly(ctx, a.poly.flatMap((p) => toPx(...p)));
        ctx.globalAlpha = 0.5;
        fill(ctx, P.marsh);
        ctx.globalAlpha = 1;
      }
      const stepX = a.kind === 'mountain' ? 5.2 : a.kind === 'hills' ? 5 : 3;
      const stepY = a.kind === 'mountain' ? 4.4 : a.kind === 'hills' ? 4.5 : 3.6;
      const marks = [];
      for (let y = box.y0; y <= box.y1; y += stepY) {
        for (let x = box.x0; x <= box.x1; x += stepX) {
          const jx = x + (G.hash(Math.round(x * 10), Math.round(y * 10)) - 0.5) * stepX * 0.6;
          const jy = y + (G.hash(Math.round(y * 10), Math.round(x * 10)) - 0.5) * stepY * 0.5;
          if (terrainAt(jx, jy) !== a.kind) continue;
          marks.push([...toPx(jx, jy), G.hash(Math.round(jx * 7), Math.round(jy * 7))]);
        }
      }
      marks.sort((p, q) => p[1] - q[1]);
      for (const [px, py, h] of marks) {
        if (a.kind === 'marsh') {
          if (h < 0.35) {
            ellipse(ctx, px, py, 6, 2.6);
            fill(ctx, P.waterDeep);
          } else {
            ctx.strokeStyle = P.reeds;
            ctx.lineWidth = 1.3;
            ctx.beginPath();
            for (const dx of [-2.5, 0, 2.5]) {
              ctx.moveTo(px + dx, py);
              ctx.lineTo(px + dx * 1.4, py - 6 - h * 3);
            }
            ctx.stroke();
          }
        } else if (a.kind === 'hills') mound(ctx, px, py, 0.8 + h * 0.4, variant);
        else {
          const s = 0.55 + h * 0.4;
          const img = G.cached(`mpeak${Math.floor(h * 4)}${s.toFixed(1)}${keyOf(variant)}`, k, 60, 52, 30, 46, (c) => peak(c, s, Math.floor(h * 4), variant));
          ctx.drawImage(img, px - 30, py - 46, 60, 52);
        }
      }
    }
    // Forests: a darker floor and grouped trees (pines in the north, the broadleaf elsewhere).
    for (const forest of m.forests || []) {
      G.poly(ctx, forest.flatMap((p) => toPx(...p)));
      ctx.globalAlpha = 0.5;
      fill(ctx, P.forestDark);
      ctx.globalAlpha = 1;
      if (aged) forestEdge(ctx, forest.map((p) => toPx(...p)), P);
      const box = polyBox(forest);
      const trees = [];
      for (let y = box.y0; y <= box.y1; y += 3) {
        for (let x = box.x0; x <= box.x1; x += 2.6) {
          const jx = x + (G.hash(Math.round(x * 13), Math.round(y * 5)) - 0.5) * 2;
          const jy = y + (G.hash(Math.round(y * 13), Math.round(x * 5)) - 0.5) * 1.6;
          if (terrainAt(jx, jy) !== 'forest') continue;
          trees.push([...toPx(jx, jy), jy < b.h * 0.3 ? 'pine' : G.hash(Math.round(jx), Math.round(jy)) < 0.15 ? 'birch' : 'broad', Math.floor(G.hash(Math.round(jx * 3), Math.round(jy * 3)) * 5)]);
        }
      }
      trees.sort((p, q) => p[1] - q[1]);
      for (const [px, py, kind, v] of trees) {
        const img = G.cached(`mtree:${kind}${v}${keyOf(variant)}`, k * 0.5, 60, 66, 30, 58, (c) => G.tree(c, 0, 0, 1, v + 1, kind, 0, variant));
        ctx.drawImage(img, px - 15, py - 29, 30, 33);
      }
    }
    for (const [hx, hy] of m.hills || []) mound(ctx, ...toPx(hx, hy), 1, variant);
    // Rivers and the waters that cost travel, with their banks; fords as stones, bridges as stone spans.
    const stream = (line, width) => {
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      for (const [w, colour, a] of [[width + 6, P.bank, 1], [width, P.water, 1], [Math.max(1, width * 0.35), P.waterLight, 0.55]]) {
        ctx.globalAlpha = a;
        smooth(ctx, line.map((p) => toPx(...p)));
        ctx.strokeStyle = colour;
        ctx.lineWidth = w;
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (aged) ripples(ctx, line.map((p) => toPx(...p)), width, P);
    };
    if (m.river?.length) stream(m.river, 9);
    for (const w of m.waters || []) {
      stream(w.line, Math.max(5, w.width * 2 * sx * 0.6));
      for (const c of w.crossings || []) crossing(ctx, ...toPx(c.x, c.y), c.r * sx * 0.7, c.kind, w.line, variant);
    }
    // Roads: an edge and a warm tan, curving through their points.
    const roads = (m.roads || []).map((road) => road.map((id) => {
      const s = CL.content.get('settlements', id);
      return toPx(s.mapX, s.mapY);
    }));
    for (const [w, colour] of [[7, P.roadEdge], [4.5, P.road]]) {
      ctx.strokeStyle = colour;
      ctx.lineWidth = w;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (const pts of roads) {
        smooth(ctx, pts);
        ctx.stroke();
      }
    }
    if (aged) for (const pts of roads) roadWear(ctx, pts);
    ctx.lineCap = 'butt';
  }

  function polyBox(p) {
    const xs = p.map((q) => q[0]);
    const ys = p.map((q) => q[1]);
    return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
  }
  /** A path through points, curved through their midpoints. */
  function smooth(ctx, pts) {
    ctx.beginPath();
    if (!pts.length) return;
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length - 1; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1]);
  }
  function mound(ctx, x, y, s, variant = 'original') {
    const P = palOf(variant);
    ctx.fillStyle = STYLE.shadow;
    ellipse(ctx, x + 5 * s, y + 1, 17 * s, 4 * s);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 17 * s, y);
    ctx.quadraticCurveTo(x - 8 * s, y - 12 * s, x + 1 * s, y - 11 * s);
    ctx.quadraticCurveTo(x + 11 * s, y - 10 * s, x + 17 * s, y);
    ctx.closePath();
    fillLine(ctx, P.mound, STYLE.line * 0.8);
    ctx.fillStyle = P.moundShade;
    ctx.beginPath();
    ctx.moveTo(x + 1 * s, y - 11 * s);
    ctx.quadraticCurveTo(x + 11 * s, y - 10 * s, x + 17 * s, y);
    ctx.lineTo(x + 6 * s, y);
    ctx.closePath();
    ctx.fill();
    if (variant !== 'weathered') return;
    // Worn slopes: a few strokes down the hill.
    ctx.strokeStyle = '#4c4c2e7a';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (const [dx, top, len] of [[-9, -6.5, 4], [-4, -9, 5], [3, -8.5, 5], [8, -6.5, 4]]) {
      ctx.moveTo(x + dx * s, y + top * s);
      ctx.lineTo(x + dx * 1.22 * s, y + (top + len) * s);
    }
    ctx.stroke();
  }
  function peak(ctx, s, v, variant = 'original') {
    const P = palOf(variant);
    const r = G.rng(v * 11 + 1);
    const w = (24 + r() * 6) * s;
    const h = (34 + r() * 8) * s;
    const tx = (r() - 0.5) * 6 * s;
    ctx.fillStyle = STYLE.shadow;
    poly(ctx, [w, 0, w + h * 0.3, 3, tx + h * 0.2, -h * 0.4]);
    ctx.fill();
    poly(ctx, [-w, 0, tx, -h, w, 0]);
    fillLine(ctx, P.mountain);
    poly(ctx, [tx, -h, w, 0, tx + w * 0.15, 0]);
    fill(ctx, P.mountainShade);
    poly(ctx, [tx, -h, tx - h * 0.2, -h * 0.66, tx - h * 0.06, -h * 0.71, tx + h * 0.05, -h * 0.63, tx + h * 0.19, -h * 0.69]);
    fillLine(ctx, P.snow, STYLE.line * 0.7);
    if (variant !== 'weathered') return;
    // Weathered rock: cracks down the lit face and scree at the foot.
    ctx.strokeStyle = '#5b53438c';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    for (const [a, b] of [[-0.42, 0.45], [-0.18, 0.62], [0.02, 0.5]]) {
      ctx.moveTo(tx + w * a * 0.5, -h * b);
      ctx.lineTo(tx + w * a * 0.95 - 1, -h * b * 0.55);
      ctx.lineTo(tx + w * a * 1.15 + 1, -h * b * 0.28);
    }
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      ellipse(ctx, -w * 0.8 + i * w * 0.36, 0.5 + (i % 2), 1.6, 1);
      fill(ctx, P.rockShade);
    }
  }
  /** A ford (stepping stones and pale shallows) or a bridge (a stone span across the line). */
  function crossing(ctx, x, y, r, kind, line, variant = 'original') {
    const P = palOf(variant);
    if (kind === 'ford') {
      ellipse(ctx, x, y, r * 1.1, r * 0.7);
      ctx.globalAlpha = 0.65;
      fill(ctx, P.waterLight);
      ctx.globalAlpha = 1;
      for (let i = -2; i <= 2; i++) {
        ellipse(ctx, x + i * r * 0.32, y + (i % 2) * 2, 2.6, 1.8);
        fillLine(ctx, P.rock, 0.8);
      }
      return;
    }
    // Across the water: perpendicular to the line where it is nearest.
    let ang = 0;
    if (line?.length > 1) {
      const pts = line.map((p) => CL.world.toPx(...p));
      let best = Infinity;
      for (let i = 1; i < pts.length; i++) {
        const d = Math.hypot((pts[i][0] + pts[i - 1][0]) / 2 - x, (pts[i][1] + pts[i - 1][1]) / 2 - y);
        if (d < best) [best, ang] = [d, Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0]) + Math.PI / 2];
      }
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = STYLE.shadow;
    ctx.fillRect(-r + 2, -3, r * 2, 9);
    rrect(ctx, -r, -5, r * 2, 10, 2);
    fillLine(ctx, P.stone);
    ctx.fillStyle = P.stoneShade;
    ctx.fillRect(-r + 1, 2, r * 2 - 2, 2.5);
    ctx.restore();
  }

  // ---- Settlements ----

  /** A tiny house: a wall, a roof (gable end, ridge or long hall), a door; light from the left. */
  function house(ctx, x, y, w, h, wall, roof, form, variant = 'original') {
    const P = palOf(variant);
    const rh = h * 0.95;
    ctx.fillStyle = STYLE.shadow;
    ctx.fillRect(x - w / 2 + 2, y, w + 2, 2.5);
    rrect(ctx, x - w / 2, y - h, w, h, 0.8);
    fillLine(ctx, wall, STYLE.line * 0.7);
    ctx.fillStyle = tone(wall, -0.14);
    ctx.fillRect(x + w * 0.25, y - h + 0.6, w * 0.24, h - 1);
    if (form === 'end') {
      poly(ctx, [x - w / 2 - 1.5, y - h + 0.5, x, y - h - rh, x + w / 2 + 1.5, y - h + 0.5]);
      fillLine(ctx, roof, STYLE.line * 0.7);
      poly(ctx, [x, y - h - rh, x + w / 2 + 1.5, y - h + 0.5, x + 0.5, y - h + 0.5]);
      fill(ctx, tone(roof, -0.18));
    } else {
      const inset = form === 'long' ? w * 0.05 : w * 0.12;
      poly(ctx, [x - w / 2 - 1.5, y - h + 0.5, x + w / 2 + 1.5, y - h + 0.5, x + w / 2 - inset, y - h - rh * 0.75, x - w / 2 + inset, y - h - rh * 0.75]);
      fillLine(ctx, roof, STYLE.line * 0.7);
      ctx.fillStyle = tone(roof, -0.18);
      ctx.fillRect(x + w * 0.2, y - h - rh * 0.72, w * 0.28, rh * 0.72);
    }
    ctx.fillStyle = P.door;
    ctx.fillRect(x - 1.2, y - h * 0.55, 2.4, h * 0.55);
    if (variant !== 'weathered') return;
    // Missing plaster low on the wall, and mended and mossy spots on the roof (read at 1.6× and closer).
    ctx.fillStyle = tone(wall, -0.22);
    ctx.fillRect(x - w * 0.4, y - h * 0.3, w * 0.16, h * 0.26);
    ctx.fillStyle = tone(roof, 0.16);
    ctx.fillRect(x - w * 0.22, y - h - rh * 0.4, w * 0.18, rh * 0.16);
    ctx.fillStyle = '#6f7a4c';
    ctx.fillRect(x + w * 0.02, y - h - rh * 0.22, w * 0.14, rh * 0.14);
  }

  const WALL = { plaster: PAL.plaster, stone: PAL.stone, timber: '#a5835a', whitewash: '#ece3cc' };
  const ROOF = { terracotta: PAL.terracotta, slate: PAL.slate, thatch: PAL.thatch, shingle: PAL.shingle, turf: '#7d9156' };

  /** A settlement's body (cached): a village's houses, a town's walls and roofs, a castle, a harbour. */
  function body(ctx, s, culture, coastal, variant = 'original') {
    const P = palOf(variant);
    const aged = variant === 'weathered';
    const M = aged ? G.story.materialsOf(culture) : null; // the weathered town's own materials (P14-05)
    const wallOf = (w) => (M ? M.wall[w] || M.wall.other : WALL[w]);
    const roofOf = (f) => (M ? M.roof[f] || M.roof.other : ROOF[f]);
    const C = G.CULTURES[culture] || G.CULTURES.border;
    const r = G.rng([...s.id].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0);
    const pick = (list) => list[Math.floor(r() * list.length)];
    const houses = (spots, scale = 1) => {
      for (const [dx, dy] of spots.sort((a, b) => a[1] - b[1])) {
        const form = pick(C.forms);
        house(ctx, dx, dy, (form === 'long' ? 14 : 10) * scale, 5.5 * scale, wallOf(pick(C.walls)), roofOf(pick(C.roofs)), form, variant);
      }
    };
    G.shadow(ctx, 2, 3, s.type === 'village' ? 18 : 24, 5, 0);
    if (s.type === 'fort') {
      // A rise, the curtain wall, two towers and the keep: unmistakably a castle.
      ellipse(ctx, 0, 2, 22, 7);
      fill(ctx, P.mound);
      G.cityWall(ctx, -16, -8, 16, 0.42, 22, P);
      G.tower(ctx, -16, -6, 0.42, 30, 13, 'slate', 'flat', 0, null, P);
      G.tower(ctx, 16, -6, 0.42, 30, 13, 'slate', 'flat', 0, null, P);
      rrect(ctx, -6, -25, 12, 18, 1);
      fillLine(ctx, P.stone, STYLE.line * 0.8);
      ctx.fillStyle = P.stoneShade;
      ctx.fillRect(1.5, -24.5, 4, 17);
      for (let i = -1; i <= 1; i++) {
        rrect(ctx, i * 4 - 1.6, -28, 3.2, 3.6, 0.6);
        fillLine(ctx, P.stone, STYLE.line * 0.6);
      }
      G.cityWall(ctx, -18, 3, 18, 0.42, 22, P);
      rrect(ctx, -3.5, -3, 7, 6, 3);
      fill(ctx, '#4a3a2c');
    } else if (s.type === 'town') {
      const big = s.capital ? 1.15 : 1;
      ellipse(ctx, 0, -2, 24 * big, 8 * big);
      fill(ctx, P.cobble);
      G.cityWall(ctx, -20 * big, -9 * big, 20 * big, 0.4, 20, P);
      houses([[-13, -6], [-3, -8], [8, -7], [-8, -1], [4, -1], [14, -2]].map(([x, y]) => [x * big, y * big]), big);
      G.tower(ctx, s.capital ? 0 : 6, -4 * big, 0.45, s.capital ? 48 : 36, 12, culture === 'hrothmark' ? 'shingle' : 'slate', 'cone', 0, null, P);
      G.cityWall(ctx, -22 * big, 4, -4, 0.4, 22, P);
      G.cityWall(ctx, 4, 4, 22 * big, 0.4, 22, P);
      G.tower(ctx, -22 * big, 5, 0.38, 26, 12, 'slate', 'cone', 0, null, P);
      G.tower(ctx, 22 * big, 5, 0.38, 26, 12, 'slate', 'cone', 0, null, P);
      rrect(ctx, -4, -3, 8, 7, 3.5);
      fill(ctx, '#4a3a2c');
    } else {
      houses(culture === 'hrothmark' || culture === 'ostrand' ? [[-9, -2], [7, -4], [0, 4]] : [[-10, -1], [3, -5], [11, 1], [-2, 5]]);
      G.tree(ctx, 16, -3, 0.32, r() * 9, culture === 'hrothmark' ? 'pine' : 'broad', 0, variant);
      G.fence(ctx, -18, 7, -6, 8, 0.32, P);
    }
    if (coastal) {
      ctx.strokeStyle = STYLE.outline;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(18, 6);
      ctx.lineTo(30, 10);
      ctx.stroke();
      ctx.strokeStyle = P.wood;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      boat(ctx, 34, 14, 0.38, P.cloth, P);
    }
  }

  /** A small boat with a sail (a harbour's). */
  function boat(ctx, x, y, s, sail, P = PLAIN) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.beginPath();
    ctx.moveTo(-16, -4);
    ctx.lineTo(16, -4);
    ctx.quadraticCurveTo(12, 4, 0, 4);
    ctx.quadraticCurveTo(-12, 4, -16, -4);
    fillLine(ctx, P.wood);
    ctx.strokeStyle = P.timber;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, -28);
    ctx.stroke();
    poly(ctx, [1, -27, 14, -8, 1, -7]);
    fillLine(ctx, sail, 1);
    ctx.restore();
  }

  /** Is a settlement on the coast (near a sea edge of the map)? */
  function coastal(s) {
    const m = CL.world.map();
    const b = CL.world.bounds();
    const d = { north: s.mapY, south: b.h - s.mapY, west: s.mapX, east: b.w - s.mapX };
    return (m.coast || []).some((side) => d[side] < 16);
  }

  /**
   * A settlement at (x, y) on screen: its miniature, its holder's banner, an occupier's pennant when
   * another holds its gates, and a siege camp round it while it is besieged (P8-06a).
   */
  function settlement(ctx, x0, y0, s, k0, opts = {}) {
    scaled(ctx, x0, y0, opts.scale ?? 1, k0, (x, y, k) => settlementAt(ctx, x, y, s, k, opts));
  }
  function settlementAt(ctx, x, y, s, k, opts) {
    const culture = CL.realm?.faction?.(s.ownerFaction)?.culture || CL.content.table('factions')[s.ownerFaction]?.culture || 'border';
    const sea = coastal(s);
    const variant = opts.variant || variantOf();
    const approved = variant === 'weathered';
    const ratio = 1 / (2 * artRatio(kindOf(s.type)));
    const h = approved ? 86 : 60, oy = approved ? 54 : 40;
    const img = kept(`mset:${s.id}:${culture}:${sea ? 1 : 0}${keyOf(variant)}`, k, 90, h, 45, oy, (c) => {
      if (!approved) body(c, s, culture, sea, variant);
      else {
        c.save(); c.scale(ratio, ratio);
        G.mapLandscape.settlementBody(c, s, true);
        c.restore();
      }
    });
    if (opts.siege) camp(ctx, x, y, opts.siege, opts.t, false, variant);
    ctx.drawImage(img, x - 45, y - oy, 90, h);
    const t = opts.t ?? 0;
    if (approved) {
      ctx.save(); ctx.translate(x, y); ctx.scale(ratio, ratio);
      G.mapLandscape.settlementDetails(ctx, s, t, opts.holder || s.ownerFaction, !CL.settings?.get('reducedEffects'));
      ctx.restore();
    } else G.banner(ctx, x + 14, y - (s.type === 'fort' ? 18 : 12), s.type === 'village' ? 0.5 : 0.6, opts.holder || s.ownerFaction, t, s.type === 'village' ? 26 : 32);
    if (opts.controller && opts.controller !== opts.holder) G.banner(ctx, x - 14, y - 10, 0.45, opts.controller, t + 1, 24);
    if (opts.siege) camp(ctx, x, y, opts.siege, t, true, variant);
  }

  /** The besiegers' camp: tents round the walls (behind and in front), a ram and ladders before the gate. */
  function camp(ctx, x, y, realm, t, front, variant = 'original') {
    const P = palOf(variant);
    const R = G.realm(typeof realm === 'string' ? realm : 'reavers'); // a band's siege: the outlaws' colours
    const spots = front ? [[-26, 12], [24, 14], [0, 18]] : [[-30, -14], [28, -12]];
    for (const [dx, dy] of spots) {
      const px = x + dx;
      const py = y + dy;
      G.shadow(ctx, px + 2, py, 7, 2, 4);
      poly(ctx, [px - 6, py, px, py - 9, px + 6, py]);
      fillLine(ctx, R.color, STYLE.line * 0.8);
      poly(ctx, [px, py - 9, px + 6, py, px + 1, py]);
      fill(ctx, tone(R.color, -0.2));
    }
    if (front) {
      // A ram shed and a ladder at the gate.
      ctx.save();
      ctx.translate(x - 4, y + 9);
      poly(ctx, [-7, 0, -5, -6, 5, -6, 7, 0]);
      fillLine(ctx, '#8a6a48', STYLE.line * 0.8);
      ctx.restore();
      ctx.strokeStyle = P.wood;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x + 9, y + 6);
      ctx.lineTo(x + 13, y - 6);
      ctx.moveTo(x + 12, y + 7);
      ctx.lineTo(x + 16, y - 5);
      for (let i = 0; i < 4; i++) {
        ctx.moveTo(x + 9.5 + i, y + 4 - i * 3);
        ctx.lineTo(x + 12.5 + i, y + 5 - i * 3);
      }
      ctx.stroke();
      // Smoke from the camp's fires.
      for (let i = 0; i < 2; i++) {
        const k = ((t || 0) * 0.3 + i / 2) % 1;
        ctx.globalAlpha = 0.3 * (1 - k);
        ellipse(ctx, x - 26 + i * 50 + k * 4, y + 4 - k * 20, 3 + k * 4, 2.5 + k * 3);
        fill(ctx, '#e8e2d6');
      }
      ctx.globalAlpha = 1;
    }
  }

  /** A lair or camp on the map: a tent and a fire while it is active, the cold ashes once cleared. */
  function site(ctx, x0, y0, active, k0, t, m = 1) {
    scaled(ctx, x0, y0, m, k0, (x, y, k) => siteAt(ctx, x, y, active, k, t));
  }
  function siteAt(ctx, x, y, active, k, t) {
    const variant = variantOf();
    const P = palOf(variant);
    const img = kept(`msite:${active ? 1 : 0}${keyOf(variant)}`, k, 40, 34, 20, 26, (c) => {
      if (variant === 'weathered') {
        c.save(); const r = 1 / (2 * artRatio('site')); c.scale(r, r);
        G.mapLandscape.siteBody(c, active); c.restore(); return;
      }
      G.shadow(c, 1, 2, 13, 3.5, 0);
      poly(c, [-12, 3, -3, -14, 6, 3]);
      fillLine(c, active ? P.tent[0] : P.tent[2]);
      poly(c, [-3, -14, 6, 3, -2, 3]);
      fill(c, active ? P.tent[1] : P.tent[3]);
      poly(c, [-5, 3, -3, -6, -1, 3]);
      fill(c, '#2a1d14');
      if (variant === 'weathered') {
        // A sewn patch on the hide.
        poly(c, [-8.6, 0.5, -7.4, -4, -5.2, -3.4, -6, 0.8]);
        fill(c, tone(active ? P.tent[0] : P.tent[2], 0.18));
      }
      c.strokeStyle = P.timber;
      c.lineWidth = 1.4;
      c.beginPath();
      c.moveTo(6, 4);
      c.lineTo(12, 0);
      c.moveTo(12, 4);
      c.lineTo(6, 0);
      c.stroke();
    });
    ctx.save();
    ctx.globalAlpha = active ? 1 : 0.6;
    ctx.drawImage(img, x - 20, y - 26, 40, 34);
    ctx.restore();
    if (active) {
      const f = 0.7 + 0.3 * Math.sin(t * 9);
      ellipse(ctx, x + 9, y - 1, 2.6 * f, 3.8 * f);
      fill(ctx, '#f0a040');
      ellipse(ctx, x + 9, y - 0.5, 1.2, 1.8);
      fill(ctx, '#ffe2a0');
      G.banner(ctx, x - 13, y + 2, 0.45, 'reavers', t, 26);
    }
  }

  // ---- Parties ----

  /** Who a party is on the map: its figures and banner by kind. */
  const PARTY = {
    patrol: { troops: 2, banner: 1 },
    lord: { troops: 1, mounted: true, banner: 1.15, gold: true },
    army: { troops: 2, mounted: true, banner: 1.35, gold: true },
    caravan: { wagon: true, troops: 1, banner: 0 },
    bandit: { troops: 2, banner: 0.95 },
    detachment: { troops: 2, banner: 1, gold: true },
  };

  /** The troops a party's figures wear: its own (the first two of its template), else its realm's first. */
  function figuresOf(t, realm) {
    const ids = Object.keys(t?.troops || {});
    const tr = CL.content.table('troops');
    const valid = ids.filter((id) => tr[id] && tr[id].role !== 'cavalry' && tr[id].role !== 'hero');
    const mounted = ids.find((id) => tr[id]?.role === 'cavalry');
    const first = CL.content.table('factions')[realm]?.recruits?.[0];
    return { foot: valid.length ? valid : [first || 'levy'], mounted: mounted || null };
  }

  const faces = new WeakMap();
  /** A party's facing on the map, from how it moved (kept per party object). */
  function facing(p, x, y) {
    let f = faces.get(p);
    if (!f) {
      f = { x, y, face: 'down', moving: 0 };
      faces.set(p, f);
    }
    const dx = x - f.x;
    const dy = y - f.y;
    if (Math.hypot(dx, dy) > 0.4) {
      f.face = Math.abs(dx) > Math.abs(dy) * 0.8 ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
      f.moving = 1;
    } else f.moving = Math.max(0, f.moving - 0.05);
    f.x = x;
    f.y = y;
    return f;
  }

  /** Who a soldier is to the painted figure, as in a battle (P14-03): a side's tabard makes a guard. */
  const roleOf = (L) => (L.tabard ? 'guard' : 'local');

  /** The party's miniature, baked (kind, side, the troops it shows, facing, step, scale) and stamped. */
  function partyBody(ctx, x, y, kind, realm, fig, face, step, k, arms = null) {
    const P = PARTY[kind] || PARTY.patrol;
    const side = kind === 'bandit' ? 'reavers' : kind === 'detachment' ? 'player' : realm;
    const art = artOf();
    const variant = variantOf();
    const key = `mparty${keyOf(variant)}${art ? ':p' : ''}:${kind}:${typeof side === 'object' ? side.color : side}:${arms ? `${arms.house}.${arms.device}.${arms.trim}` : ''}:${fig.foot.join(',')}:${fig.mounted || ''}:${face}:${step}`;
    const img = kept(key, k, 70, 64, 35, 50, (c) => {
      const pose = { face, walk: step >= 0 ? ((step + 0.5) * Math.PI) / 2 : 0, move: step >= 0 ? 1 : 0, t: 0, scale: FIGURE, art };
      if (variant === 'weathered') {
        const pose = { face, walk: step >= 0 ? ((step + .5) * Math.PI) / 2 : 0, move: step >= 0 ? 1 : 0, t: 0, scale: .975 / (2 * artRatio('party')), art };
        if (P.wagon) {
          c.save(); const r = 1 / (2 * artRatio('party')); c.scale(r, r); G.mapLandscape.wagon(c, 0, 0); c.restore(); return;
        }
        const id = P.mounted ? fig.mounted || 'rider' : fig.foot[0];
        const base = G.fig.troopLook(id, side, P.mounted ? 2 : 3);
        const L = P.gold ? { ...base, helmet: 'plumed', plume: PAL.gold, cloak: G.realm(side).color } : base;
        if (P.mounted) {
          const hf = face === 'left' ? 'left' : 'right';
          G.fig.horse(c, 0, 0, { ...(L.mount || { coat: '#8a5a3a', mane: '#3b2a20' }), cloth: side }, { ...pose, face: hf, hface: hf }, () => G.fig.figure(c, 0, 0, L, { ...pose, face: hf, mounted: true, role: P.gold ? 'sergeant' : roleOf(L) }));
        } else G.fig.figure(c, 0, 0, L, { ...pose, role: kind === 'patrol' ? 'guard' : roleOf(L) });
        // Only a lord or army carries the little real heraldic standard. No overlapping soldiers.
        if (arms || kind === 'army') G.banner(c, -20, 1, .42 * P.banner, arms ? { ...arms, edge: PAL.gold } : side, 0, 38);
        return;
      }
      if (P.wagon) {
        G.wagon(c, 6, 0, 0.55, face === 'left' ? -1 : 1, Math.max(step, 0), palOf(variant).cloth, palOf(variant));
        G.fig.figure(c, -12, 2, G.fig.townLook('merchant', 5, side), { ...pose, role: 'merchant' });
        return;
      }
      // A lord rides under their house's arms (P10-G5, asset row 10), others under their realm's.
      if (P.banner) G.banner(c, kind === 'army' ? -16 : -13, 2, 0.62 * P.banner, arms ? { ...arms, edge: PAL.gold } : side, 0, 44);
      const foot = fig.foot.map((id, i) => G.fig.troopLook(id, side, i + 3));
      const offs = [[-6, -2], [6, 0]];
      for (let i = 0; i < Math.min(P.troops, foot.length + (P.troops > foot.length ? 1 : 0)); i++) {
        if (P.mounted && i === 0) continue;
        const L = foot[i % foot.length];
        G.fig.figure(c, offs[i % 2][0], offs[i % 2][1], L, { ...pose, role: roleOf(L), walk: pose.walk + i * 1.3 });
      }
      if (P.mounted) {
        const id = fig.mounted || 'rider';
        const L = { ...G.fig.troopLook(id, side, 2), helmet: P.gold ? 'plumed' : G.fig.troopLook(id, side, 2).helmet, plume: PAL.gold, cloak: P.gold ? G.realm(side).color : null };
        const hf = face === 'left' ? 'left' : 'right';
        G.fig.horse(c, 2, 4, { ...(L.mount || { coat: '#d9d2c4', mane: '#8a8278' }), cloth: side }, { ...pose, hface: hf }, () => G.fig.figure(c, 2, 4, L, { ...pose, role: P.gold ? 'sergeant' : roleOf(L), face: hf, mounted: true }));
      }
    });
    ctx.drawImage(img, x - 35, y - 50, 70, 64);
  }

  /**
   * A party at (x, y) on screen: a ring by stance (P17-24: round for a friend, broken for neither, a diamond for a foe), its
   * figures and banner, an army's bigger banner. `info`: { kind, realm, template, hostile, friendly, army }.
   */
  function party(ctx, x0, y0, p, info, k0, t) {
    const f = facing(p, x0, y0);
    const step = f.moving > 0.3 ? Math.floor(t * 6) % 4 : -1;
    scaled(ctx, x0, y0, info.scale ?? 1, k0, (x, y, k) => partyAt(ctx, x, y, f, step, info, k));
  }
  function partyAt(ctx, x, y, f, step, info, k) {
    ctx.lineWidth = 1.8;
    const stance = info.hostile ? 'foe' : info.friendly ? 'friend' : 'neither';
    ctx.strokeStyle = G.sides.colours().party[stance];
    if (stance === 'neither') ctx.setLineDash([6, 3.5]);
    G.sides.path(ctx, stance, x, y + 4, 15, 5.5);
    ctx.stroke();
    if (stance === 'neither') ctx.setLineDash([]);
    const kind = info.army ? 'army' : info.kind;
    partyBody(ctx, x, y + 4, kind, info.realm, figuresOf(info.template, info.realm), f.face, step, k, info.arms || null);
  }

  /** Where the company last saw a party: its banner faded, and a question mark. */
  function ghost(ctx, x0, y0, info) {
    scaled(ctx, x0, y0, info.scale ?? 1, 1, (x, y) => {
      ctx.save();
      ctx.globalAlpha = 0.5;
      G.banner(ctx, x - 4, y + 6, 0.62, info.kind === 'bandit' ? 'reavers' : info.realm, 0, 34);
      ctx.restore();
    });
  }

  /** The approved map marker shows the actual hero, on their equipped horse when they have one. */
  function company(ctx, x0, y0, moving, face, k0, t, m = 1) {
    const b = scaled(ctx, x0, y0, m, k0, (x, y, k) => companyAt(ctx, x, y, moving, face, k, t, m));
    return m === 1 ? b : { x: x0 + b.x * m, y: y0 + b.y * m, w: b.w * m, h: b.h * m };
  }
  let rideFace = 'right';
  function companyAt(ctx, x, y, moving, face, k, t, m) {
    const c = CL.campaign;
    const ch = c?.character;
    const heroL = ch ? G.fig.heroFrom(ch, c.equipment, { which: CL.gear.bestLoadout(c), campaign: c }) : G.fig.heroLook();
    const art = artOf();
    const ride = Boolean(heroL.mount);
    if (face === 'left' || face === 'right') rideFace = face;
    const hf = rideFace;
    const step = moving ? Math.floor(t * 7) % 4 : -1;
    const ratio = 1 / (2 * artRatio('company'));
    ctx.strokeStyle = '#f4cf77';
    ctx.lineWidth = 1.6 / Math.max(.1, m);
    ellipse(ctx, x, y + 3 * ratio, (ride ? 34 : 19) * ratio, (ride ? 11 : 7) * ratio);
    ctx.stroke();
    const key = `mcompany${art ? ':p' : ''}:${heroL.cloak}:${ch?.gender}:${heroL.sig || ''}:${heroL.lookSig || ''}:${ride ? hf : face}:${step}:${ride ? JSON.stringify(heroL.mount) : 'foot'}`;
    const img = kept(key, k, 74, 66, 37, 54, (cx) => {
      const pose = { face, walk: step >= 0 ? ((step + .5) * Math.PI) / 2 : 0, move: step >= 0 ? 1 : 0, t: 0, scale: 1.45 * ratio, art, role: 'hero' };
      if (ride) G.fig.horse(cx, 0, 0, { ...heroL.mount, cloth: 'player' }, { ...pose, face: hf, hface: hf }, () => G.fig.figure(cx, 0, 0, heroL, { ...pose, face: hf, mounted: true }));
      else G.fig.figure(cx, 0, 0, heroL, pose);
    });
    ctx.drawImage(img, x - 37, y - 54, 74, 66);
    return { x: x - (ride ? 25 : 16), y: y - 40, w: ride ? 50 : 32, h: 42 };
  }

  G.worldmap = { FIGURE, PARTY, SIZE, BOX, MIN_PX, BAKE, scaleOf, bakeOf, terrain, settlement, site, party, ghost, company, coastal, figuresOf, palOf, variantOf, artOf };
})(typeof window !== 'undefined' ? window : globalThis);
