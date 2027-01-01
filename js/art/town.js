/* Crownless art: the walkable towns (P10-G3, D-P10k). What js/render.js calls to draw a town's streets
 * in the art kit: the ground (streets, squares, flagstones, water), every building, stall, well and
 * tree, the townsfolk and the hero, life (smoke, banners, gulls or hens, a child at the well), the
 * light of the campaign's own hour, and the few words on screen.
 *
 * The layouts are the towns' own (data/town_hubs.js, P10-03): every footprint and collision is as it
 * was. A building is drawn inside its footprint from a spec: its `spec` in the data when it has one
 * (a landmark), else one made from its kind (tavern, barracks, house), its town's colours (`colors`)
 * and its realm's culture (CULTURES in js/art/kit.js). A person is drawn from their role (and gender),
 * a companion from their look.
 *
 * P11-12b (D-P11m): a town marked `art: 'storybook'` in its hub (Stonebridge, the vertical slice) is drawn
 * with the storybook kit (js/art/story.js): the approved concept's palette, buildings, cobbles, trees and
 * props, in the same footprints. P11-12c brings the other towns over. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;
  const { PAL, ellipse, fill } = G;

  /** P11-12b: people in a storybook town are drawn at the concept's size (about 48 px); drawing only. */
  const STORY_FIG = 1.25;
  const TALK_VERB = { trade: 'trade', recruit: 'recruit', tavern: 'drink', talk: 'talk', leave: 'leave' };
  /** A townsperson's role (town hubs and the story) to the kit's role looks. */
  const ROLE_LOOK = { innkeeper: 'innkeeper', merchant: 'merchant', recruiter: 'recruiter', elder: 'elder', official: 'noble', guard: 'guard', caravan: 'merchant', agent: 'recruiter' };
  /** P14-02: a townsperson's role to the painted figure's (G.v02.ROLES); anyone else is 'local'. */
  const PAINTED_ROLE = { innkeeper: 'innkeeper', merchant: 'merchant', caravan: 'merchant', recruiter: 'sergeant', agent: 'sergeant', elder: 'elder', guard: 'guard' };
  /** P14-02: the painted figures' names sit a little higher, clear of their taller hair (drawing only). */
  const PAINTED_LABEL = 6;

  /** P11-12b: is this town drawn in the storybook look (the slice)? */
  const story = (hub) => hub.art !== 'classic' && Boolean(G.story); // P11-12c: every town

  /**
   * P14-04 (D-P14b): how a town's places are drawn: 'weathered' when the device's Settings → Art (Places)
   * says so and the town has its weathered dressing (`weathered` in its hub: every walkable town from
   * P14-05), else 'original'. Drawing only: the layout, collision and entrances are the hub's either way.
   */
  const variantOf = (hub) => (story(hub) && hub.weathered && G.art.style().setting === 'weathered' ? 'weathered' : 'original');

  const culture = (hub) => {
    const s = CL.content.table('settlements')[hub.settlement];
    const f = s && (CL.realm?.faction?.(s.ownerFaction) || CL.content.table('factions')[s.ownerFaction]);
    return { realm: s?.ownerFaction || 'valedorn', culture: G.CULTURES[f?.culture] ? f.culture : 'border' };
  };

  // ---- Buildings ----

  /**
   * A building's spec inside its footprint (o.x, o.y, o.w, o.h: the old picture's box, which is also its
   * collision): the front wall's foot on the box's bottom edge, the roof up to its top.
   */
  function specOf(o, i, C) {
    const S = G.CULTURES[C.culture];
    const kind = o.look;
    const pick = (list, k) => list[k % list.length];
    const wall = pick(S.walls, i);
    const timber = wall === 'timber' || wall === 'plaster';
    const base = {
      x: o.x + o.w / 2,
      y: o.y + o.h,
      w: o.w,
      h: o.h * 0.46,
      d: o.h * 0.5,
      wall,
      roof: pick(S.roofs, i),
      form: pick(S.forms, i + 1),
      beams: timber,
      chimney: i % 2 ? 0.55 : -0.5,
      windows: Math.max(1, Math.round(o.w / 45)),
      seed: i * 31 + o.x,
    };
    if (kind === 'tavern') Object.assign(base, { form: S.forms.includes('long') ? 'long' : 'gable', base: wall !== 'stone', beams: true, sign: { kind: 'tavern', at: 'left' }, awning: '#a54f3a', door: 'left', chimney: 0.6 });
    if (kind === 'barracks') Object.assign(base, { wall: C.culture === 'hrothmark' ? 'timber' : 'stone', roof: pick(S.roofs, 1), form: 'long', beams: C.culture === 'hrothmark', sign: { kind: 'barracks', at: 'right' }, door: 'center', chimney: null, shields: true, banner: true });
    if (o.colors) Object.assign(base, { wallColor: o.colors.wall, roofColor: o.colors.roof, doorColor: o.colors.door });
    const b = { ...base, ...(o.spec || {}) };
    if (C.story && b.banner) Object.assign(b, { banner: false, hanging: true, realm: C.realm });
    return b;
  }

  /** Small things on a building's front: shields by the barracks door, a banner on its roof. */
  function trimmings(ctx, b, realm, t) {
    if (b.shields) {
      for (const dx of [-0.32, 0.32]) G.shieldShape(ctx, b.x + dx * b.w, b.y - b.h * 0.55, 6, G.realm(realm).shield, G.realm(realm));
    }
    if (b.banner) G.banner(ctx, b.x + b.w * 0.42, b.y - b.h - b.d * 0.35, 0.9, realm, t, 30);
  }

  /** Where a building's chimney smokes from (or null). */
  function chimneyTop(b, storybook = false) {
    if (b.chimney == null || b.form === 'end') return null;
    if (storybook) return { x: b.x + b.chimney * b.w * 0.3, y: b.y - b.h - b.d * 0.85 - 11 };
    return { x: b.x + b.chimney * b.w * 0.3, y: b.y - b.h - b.d + b.d * 0.2 - 8 };
  }

  // ---- The ground ----

  /** P11-12b: the storybook ground: the meadow, soft patches, sandy roads with an edge, single cobbles. */
  function storyGround(ctx, hub, variant = 'original') {
    const S = G.story;
    const P = S.palOf(variant);
    const gr = variant === 'weathered' && hub.weathered?.ground ? { ...hub.ground, base: hub.weathered.ground } : hub.ground || {};
    // The meadow, leaning toward the town's own ground (Hrothgard's snow, Calder's salt): its identity kept.
    const mix = (x, y, k) => `#${[1, 3, 5].map((i) => Math.round(parseInt(x.slice(i, i + 2), 16) * (1 - k) + parseInt(y.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('')}`;
    ctx.fillStyle = gr.base ? mix(P.meadow, G.tone(gr.base, 0.28), 0.5) : P.meadow;
    ctx.fillRect(0, 0, 960, 540);
    ctx.globalAlpha = 0.35;
    for (const p of gr.patches || []) {
      ellipse(ctx, p.x, p.y, p.rx, p.ry);
      fill(ctx, P.meadowLight);
    }
    ctx.globalAlpha = 1;
    for (const w of gr.waters || []) G.battle.water(ctx, w, { x: 0, y: 0, w: 960, h: 540 }, 0);
    if (gr.stone) S.paving(ctx, gr.stone, gr.stone.color || P.cobble, variant);
    for (const [pad, colour] of [[3, P.roadEdge], [0, gr.road ? G.tone(gr.road, 0.3) : P.road]]) {
      for (const r of gr.roads || []) {
        G.rrect(ctx, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, 12);
        fill(ctx, colour);
      }
    }
    if (gr.plaza) S.plaza(ctx, gr.plaza, gr.plaza.color ? G.tone(gr.plaza.color, 0.3) : P.cobble, variant);
    for (const [kind, x, y, w, h] of hub.decor || []) {
      const cx = x + w / 2;
      const cy = y + h * 0.8;
      if (kind === 'fence') G.fence(ctx, x + 4, cy, x + w - 4, cy, 1);
      else if (kind === 'planks') planks(ctx, x, y, w, h);
      else if (kind === 'turf') turf(ctx, x, y, w, h);
      else if (kind === 'ferns') for (let i = 0; i < 3; i++) S.tuft(ctx, cx + (i - 1) * 7, cy + (i % 2) * 3, 1.4, P.crownDark);
      else for (let i = 0; i < 4; i++) S.tuft(ctx, cx + (i - 1.5) * 8, cy + (i % 2) * 4, 1.2, P.meadowDark, ['#f2e2a0', '#e9a6a0', '#ffffff', '#c9c2e8'][(i + x) % 4]);
    }
    // Grass tufts scattered off the streets and clear of the buildings (seeded: never flicker).
    const r = G.rng(hub.id.length * 977 + 13);
    const inBox = (x, y) => hub.obstacles.some((o) => (o.shape === 'rect' ? x > o.x - 6 && x < o.x + o.w + 6 && y > o.y - 6 && y < o.y + o.h + 8 : Math.hypot(x - o.x, y - o.y) < (o.r || 0) + 6));
    for (let i = 0; i < 110; i++) {
      const x = 14 + r() * 932;
      const y = 14 + r() * 512;
      if (onStreet(gr, x, y) || inBox(x, y)) continue;
      S.tuft(ctx, x, y, 0.65 + r() * 0.45, P.meadowDark, i % 11 === 0 ? ['#efe5b7', '#f3d0c8', '#ffffff'][i % 3] : null);
    }
  }

  // ---- P14-04: the weathered ground (from the Stonebridge lab): broad wear first, then small marks ----

  const onRoad = (gr, x, y, pad = 0) => (gr.roads || []).some((r) => x >= r.x - pad && x <= r.x + r.w + pad && y >= r.y - pad && y <= r.y + r.h + pad);
  /** P14-05: on a town's water (a harbour, a river, the sea): the wear stays off it. */
  const onWater = (gr, x, y, pad = 0) => (gr.waters || []).some((w) => x >= w.x - pad && x <= w.x + w.w + pad && y >= w.y - pad && y <= w.y + w.h + pad);
  const onPlaza = (p, x, y, pad = 0) => Boolean(p) && Math.hypot((x - p.x) / (p.rx + pad), (y - p.y) / (p.ry + pad)) <= 1;

  /** The weathered ground: the storybook ground in the weathered palette, then its wear in that order. */
  function weatheredGround(ctx, hub) {
    storyGround(ctx, hub, 'weathered');
    const gr = hub.ground || {};
    const W = hub.weathered;
    // P14-05: the wear never lies on the water or on a pier's or bridge's planks.
    const dry = [...(gr.waters || []), ...(hub.decor || []).filter(([kind]) => kind === 'planks').map(([, x, y, w, h]) => ({ x, y, w, h }))];
    ctx.save();
    if (dry.length) {
      ctx.beginPath();
      ctx.rect(0, 0, 960, 540);
      for (const a of dry) ctx.rect(a.x, a.y, a.w, a.h);
      ctx.clip('evenodd');
    }
    for (const [x, y, rx, ry] of W.snow || []) G.field.snow(ctx, { x, y, rx, ry }); // P17-17: late snow, thin, on high ground
    wearBands(ctx, gr, G.rng((W.seed || 1) + 7));
    const r = G.rng(W.seed || 1);
    stains(ctx, gr, r);
    ruts(ctx, gr, r);
    puddles(ctx, Array.isArray(W.puddles) ? W.puddles : puddleSpots(hub, W.puddles || 0, G.rng((W.seed || 1) + 31)));
    verges(ctx, gr, r);
    ctx.restore();
  }
  /**
   * P14-05: a town's puddles from a count (`weathered.puddles: 4`) instead of a list: seeded spots on its
   * roads and paving, off the square and the water, clear of every footprint and of each other.
   */
  function puddleSpots(hub, n, r) {
    const gr = hub.ground || {};
    const out = [];
    const areas = [...(gr.roads || []), ...(gr.stone ? [gr.stone] : [])];
    if (!areas.length) return out;
    const inside = (a, x, y, pad) => x >= a.x + pad && x <= a.x + a.w - pad && y >= a.y + pad && y <= a.y + a.h - pad;
    const blocked = (x, y) => hub.obstacles.some((o) => (o.shape === 'rect' ? x > o.x - 24 && x < o.x + o.w + 24 && y > o.y - 8 && y < o.y + o.h + 8 : Math.hypot(x - o.x, y - o.y) < (o.r || 0) + 26));
    for (let tries = 0; out.length < n && tries < 400; tries++) {
      const a = areas[Math.floor(r() * areas.length)];
      const x = a.x + r() * a.w;
      const y = a.y + r() * a.h;
      const w = 10 + r() * 9;
      if (!inside(a, x, y, Math.min(12, a.h / 3)) || x - w < 6 || x + w > 954) continue;
      if (onPlaza(gr.plaza, x, y, 10) || (gr.waters || []).some((wa) => inside(wa, x, y, -14)) || blocked(x, y)) continue;
      if (out.some(([px, py]) => Math.hypot(px - x, py - y) < 70)) continue;
      out.push([Math.round(x), Math.round(y), Math.round(w)]);
    }
    return out;
  }
  /**
   * Broad wear that reads at a phone's size: the trodden middle of each road a little darker, its sides
   * dustier, a worn ring round the square, and wide soft mottles in the grass. A few large shapes only.
   */
  function wearBands(ctx, gr, r) {
    for (const road of gr.roads || []) {
      const vertical = road.h > road.w;
      const length = vertical ? road.h : road.w;
      for (let at = 20; at < length - 10; at += 46) {
        const along = (vertical ? road.y : road.x) + at + (r() - 0.5) * 12;
        const mid = vertical ? road.x + road.w / 2 : road.y + road.h / 2;
        const [x, y] = vertical ? [mid, along] : [along, mid];
        if (onPlaza(gr.plaza, x, y, 4) || onWater(gr, x, y, 20)) continue;
        const [rx, ry] = vertical ? [road.w * 0.3, 30] : [30, road.h * 0.3];
        ellipse(ctx, x, y, rx, ry);
        fill(ctx, '#5a46301a');
      }
      ctx.save();
      ctx.strokeStyle = '#d9c39a22';
      ctx.lineWidth = 7;
      G.rrect(ctx, road.x + 3, road.y + 3, road.w - 6, road.h - 6, 10);
      ctx.stroke();
      ctx.restore();
    }
    const p = gr.plaza;
    if (p) {
      ctx.save();
      ctx.strokeStyle = '#4a3b2a26';
      ctx.lineWidth = 9;
      ellipse(ctx, p.x, p.y, p.rx + 9, p.ry + 8);
      ctx.stroke();
      ctx.restore();
    }
    for (let i = 0; i < 16; i++) {
      const x = r() * 960;
      const y = r() * 540;
      if (onRoad(gr, x, y, 20) || onPlaza(p, x, y, 20) || onWater(gr, x, y, 70)) continue;
      ellipse(ctx, x, y, 40 + r() * 60, 16 + r() * 22);
      fill(ctx, r() > 0.5 ? '#3f3a2414' : '#c9b98a12');
    }
  }
  /** Small stains and scuffs over the meadow and the roads (none on the square): light and dark, seeded. */
  function stains(ctx, gr, r) {
    for (let i = 0; i < 1450; i++) {
      const x = r() * 960;
      const y = r() * 540;
      if (onPlaza(gr.plaza, x, y, 2) || onWater(gr, x, y, 8)) continue;
      const road = onRoad(gr, x, y, 1);
      const light = r() > 0.54;
      ellipse(ctx, x, y, 1 + r() * (road ? 3.4 : 9), 0.5 + r() * 2.4);
      fill(ctx, light ? '#dfcc9c18' : '#3f372719');
    }
  }
  /** Two cart ruts along each road, broken where the square is and here and there. */
  function ruts(ctx, gr, r) {
    for (const road of gr.roads || []) {
      const vertical = road.h > road.w;
      const length = vertical ? road.h : road.w;
      const nominal = vertical ? road.x + road.w / 2 : road.y + road.h / 2;
      for (const offset of [-9, 9]) {
        ctx.beginPath();
        for (let i = 0; i < length - 8; i += 6) {
          const along = (vertical ? road.y : road.x) + 7 + i;
          const across = nominal + offset + Math.sin(i / 37) * 2.4 + (r() - 0.5) * 2;
          const [x, y] = vertical ? [across, along] : [along, across];
          if (i === 0 || onPlaza(gr.plaza, x, y, 5) || r() < 0.2 || onWater(gr, x, y, 2)) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = '#58432f55';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
    }
  }
  /** Puddles: a still grey pool with a dark rim and a pale glint, at the hub's places ([x, y, w]). */
  function puddles(ctx, list) {
    for (const [x, y, w] of list) {
      ctx.beginPath();
      const pts = [x - w, y, x - w * 0.45, y - 3, x + w * 0.2, y - 2, x + w * 0.6, y - 4, x + w, y, x + w * 0.2, y + 3, x - w * 0.5, y + 2];
      ctx.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
      ctx.closePath();
      fill(ctx, '#666959');
      ctx.strokeStyle = '#4b463855';
      ctx.lineWidth = 0.8;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - w * 0.68, y + 0.3);
      ctx.lineTo(x - w * 0.2, y - 0.8);
      ctx.lineTo(x + w * 0.25, y + 0.1);
      ctx.strokeStyle = '#b7b9a477';
      ctx.stroke();
    }
  }
  /** Loose stones and grass along the roads' edges and the square's rim. */
  function verges(ctx, gr, r) {
    for (let i = 0; i < 280; i++) {
      const x = r() * 960;
      const y = r() * 540;
      const edge = onRoad(gr, x, y, 10) && !onRoad(gr, x, y, -2);
      const paving = onPlaza(gr.plaza, x, y, 7) && !onPlaza(gr.plaza, x, y, -3);
      if ((!edge && !paving) || onWater(gr, x, y, 4)) continue;
      ctx.beginPath();
      const pts = [x - 3, y + 1, x - 1, y - 2, x + 2, y - 2, x + 3, y, x + 1, y + 1.6];
      ctx.moveTo(pts[0], pts[1]);
      for (let k = 2; k < pts.length; k += 2) ctx.lineTo(pts[k], pts[k + 1]);
      ctx.closePath();
      fill(ctx, r() > 0.5 ? '#b5aa86' : '#726b51');
      ctx.strokeStyle = '#534d3c60';
      ctx.lineWidth = 0.55;
      ctx.stroke();
      if (r() > 0.6) G.story.tuft(ctx, x, y + 2, 0.45, '#656e46');
    }
  }
  /** Barrels, a crate and grass at a weathered building's front (drawn with the building). */
  function frontDressing(ctx, b, kind) {
    const S = G.story;
    if (kind === 'tavern') {
      S.barrel(ctx, b.x - b.w * 0.35, b.y + 2, 0.76, 'weathered');
      S.crate(ctx, b.x + b.w * 0.39, b.y + 4, 0.75, 18, 'weathered');
    } else if (kind === 'barracks') S.crate(ctx, b.x + b.w * 0.4, b.y + 3, 0.72, 18, 'weathered');
    for (const offset of [-0.42, 0.24, 0.33]) S.tuft(ctx, b.x + offset * b.w, b.y + 2, 0.58, '#626747');
  }

  function ground(ctx, hub, variant = 'original') {
    if (story(hub) && variant === 'weathered' && hub.weathered) return weatheredGround(ctx, hub);
    if (story(hub)) return storyGround(ctx, hub);
    const gr = hub.ground || {};
    ctx.fillStyle = G.tone(gr.base || PAL.grass, 0.28);
    ctx.fillRect(0, 0, 960, 540);
    ctx.globalAlpha = 0.3;
    for (const p of gr.patches || []) {
      ellipse(ctx, p.x, p.y, p.rx, p.ry);
      fill(ctx, PAL.grassLight);
    }
    ctx.globalAlpha = 1;
    for (const w of gr.waters || []) G.battle.water(ctx, w, { x: 0, y: 0, w: 960, h: 540 }, 0);
    if (gr.stone) {
      const st = gr.stone;
      G.rrect(ctx, st.x, st.y, st.w, st.h, 6);
      fill(ctx, PAL.cobble);
      ctx.strokeStyle = PAL.cobbleLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let y = st.y + 20; y < st.y + st.h; y += 20) {
        ctx.moveTo(st.x + 4, y);
        ctx.lineTo(st.x + st.w - 4, y);
        for (let x = st.x + ((y / 20) % 2) * 16; x < st.x + st.w; x += 32) {
          ctx.moveTo(x, y - 20);
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
    }
    const road = gr.road ? G.tone(gr.road, 0.3) : PAL.road;
    for (const [pad, colour] of [[4, G.tone(road, -0.12)], [0, road]]) {
      for (const r of gr.roads || []) {
        G.rrect(ctx, r.x - pad, r.y - pad, r.w + pad * 2, r.h + pad * 2, 10);
        fill(ctx, colour);
      }
    }
    if (gr.plaza) {
      const p = gr.plaza;
      ellipse(ctx, p.x, p.y, p.rx + 6, p.ry + 5);
      fill(ctx, PAL.cobbleLine);
      ellipse(ctx, p.x, p.y, p.rx, p.ry);
      fill(ctx, gr.plaza.color ? G.tone(gr.plaza.color, 0.3) : PAL.cobble);
      ctx.strokeStyle = PAL.cobbleLine;
      ctx.lineWidth = 1.2;
      for (const k of [0.45, 0.75]) {
        ellipse(ctx, p.x, p.y + 4, p.rx * k, p.ry * k);
        ctx.stroke();
      }
    }
    for (const [kind, x, y, w, h] of hub.decor || []) {
      const cx = x + w / 2;
      const cy = y + h * 0.8;
      if (kind === 'fence') G.fence(ctx, x + 4, cy, x + w - 4, cy, 1);
      else if (kind === 'planks') planks(ctx, x, y, w, h);
      else if (kind === 'turf') turf(ctx, x, y, w, h);
      else if (kind === 'ferns') for (let i = 0; i < 3; i++) G.tuft(ctx, cx + (i - 1) * 7, cy + (i % 2) * 3, 1.4, PAL.forestDark);
      else for (let i = 0; i < 4; i++) G.tuft(ctx, cx + (i - 1.5) * 8, cy + (i % 2) * 4, 1.2, PAL.grassDark, ['#f2e2a0', '#e9a6a0', '#ffffff', '#c9c2e8'][(i + x) % 4]);
    }
    for (let i = 0; i < 40; i++) {
      const x = (i * 167 + 53) % 960;
      const y = 70 + ((i * 113 + 39) % 420);
      if (!onStreet(gr, x, y)) G.tuft(ctx, x, y, 1, PAL.grassDark);
    }
  }
  /** A boardwalk or pier of planks over the water (a town's own decor), with its posts. */
  function planks(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(40,60,70,0.25)';
    ctx.fillRect(x + 4, y + 6, w, h);
    G.rrect(ctx, x, y, w, h, 3);
    G.fillLine(ctx, PAL.wood);
    ctx.strokeStyle = PAL.woodShade;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let yy = y + 7; yy < y + h - 2; yy += 7) {
      ctx.moveTo(x + 2, yy);
      ctx.lineTo(x + w - 2, yy);
    }
    ctx.stroke();
    for (const px of [x + 3, x + w - 7]) for (const py of [y + 2, y + h - 6]) {
      G.rrect(ctx, px, py, 4, 5, 1);
      G.fillLine(ctx, PAL.woodShade, 0.8);
    }
  }
  /** A grassy earth bank (a cliff's or a terrace's edge): green on top, earth on its face. */
  function turf(ctx, x, y, w, h) {
    ctx.fillStyle = '#8a6a48';
    ctx.fillRect(x, y + h * 0.45, w + 1, h * 0.55);
    ctx.fillStyle = PAL.grassDark;
    ctx.fillRect(x, y, w + 1, h * 0.5);
    ctx.fillStyle = G.tone('#8a6a48', -0.18);
    ctx.fillRect(x, y + h - 4, w + 1, 4);
  }

  function onStreet(gr, x, y) {
    const inR = (r) => x > r.x - 8 && x < r.x + r.w + 8 && y > r.y - 8 && y < r.y + r.h + 8;
    if ((gr.roads || []).some(inR) || (gr.waters || []).some(inR) || (gr.stone && inR(gr.stone))) return true;
    const p = gr.plaza;
    return Boolean(p && ((x - p.x) / (p.rx + 10)) ** 2 + ((y - p.y) / (p.ry + 10)) ** 2 < 1);
  }

  // ---- People ----

  const looks = new WeakMap();
  /** A townsperson's look: a companion's own, else their role's (seeded by their id), in the town's colours. */
  function personLook(n, realm) {
    let L = looks.get(n);
    if (L) return L;
    // P11-12b: the portrait's own seed and face (js/art/ui.js speakerLook), so the street and the dialogue agree.
    const seed = G.fig.num(n.id || n.name);
    if (n.companion && CL.content.table('companions')[n.companion]) L = G.fig.companionLook(n.companion, realm);
    else {
      // A woman when the data says so (`gender`), else a man: never left to chance.
      const base = G.fig.townLook(ROLE_LOOK[n.role] || n.role || 'townsman', seed % 997, realm);
      const female = n.gender === 'female';
      L = { ...base, female, dress: female && base.dress !== false && !base.armour, beard: female ? null : base.beard, hairStyle: female ? (base.female ? base.hairStyle : seed % 2 ? 'bun' : 'braid') : ['bun', 'braid', 'long'].includes(base.hairStyle) ? 'short' : base.hairStyle, apron: base.apron && !female && n.role === 'innkeeper' ? '#e9dcc0' : base.apron, face: G.fig.faceOf(n.id || n.name) };
    }
    if (n.figure) Object.assign(L, { seed: G.fig.num(n.name || n.id) % 997 }, n.figure); // P17-01: a person with a look of their own, in every style
    if (n.weapon) {
      G.fig.dress(L, { weapon: n.weapon }, null, { only: true });
      L.shield = null;
    }
    looks.set(n, L);
    return L;
  }
  /**
   * P14-02: a townsperson as the painted figures draw them: their look, with what the data says they
   * wear (`npcs[].look`, e.g. Maren's coif). Original keeps its own look (D-P14b). Gender alone never
   * adds a covering.
   */
  const paintedLooks = new WeakMap();
  function paintedLook(n, realm) {
    const L = personLook(n, realm);
    if (!n.look) return L;
    let P = paintedLooks.get(n);
    if (!P || P.base !== L) {
      P = { base: L, look: { ...L, ...n.look } };
      paintedLooks.set(n, P);
    }
    return P.look;
  }

  /** The walk of a person in the streets, from how they moved since the last frame. */
  const tracks = new WeakMap();
  function stride(p, dt) {
    let tr = tracks.get(p);
    if (!tr) {
      tr = { x: p.x, y: p.y, walk: 0, move: 0 };
      tracks.set(p, tr);
    }
    const sp = dt > 0 ? Math.hypot(p.x - tr.x, p.y - tr.y) / dt : 0;
    tr.move += (Math.min(1, sp / 50) - tr.move) * Math.min(1, dt * 12);
    tr.walk += dt * 10 * Math.min(1.4, sp / 60);
    tr.x = p.x;
    tr.y = p.y;
    return tr;
  }

  // ---- Life ----

  /** Gulls over a harbour's water, a few hens by the houses of a northern or salt town, a child at the well. */
  function life(ctx, hub, C, t, items, art) {
    const gr = hub.ground || {};
    const wellO = hub.obstacles.find((o) => o.look === 'well');
    if (wellO) {
      const a = t * 1.1;
      const x = wellO.x + Math.cos(a) * (wellO.r + 34);
      const y = wellO.y + Math.sin(a) * (wellO.r + 20) * 0.6 + 4;
      const face = Math.abs(Math.cos(a + Math.PI / 2)) > 0.6 ? (Math.cos(a + Math.PI / 2) < 0 ? 'left' : 'right') : Math.sin(a + Math.PI / 2) < 0 ? 'up' : 'down';
      items.push([y, () => G.fig.figure(ctx, x, y, G.fig.townLook('child', hub.id.length), { face, move: 1, walk: t * 12, t, scale: C.story ? STORY_FIG : 1, art, keep: true, role: 'local' })]);
    }
    if (hub.village || ['hrothmark', 'ostrand', 'saltreach'].includes(C.culture)) {
      const house = hub.obstacles.find((o) => o.look === 'house');
      if (house) {
        for (let i = 0; i < 3; i++) {
          const x = house.x + 20 + i * 16 + Math.sin(t * 0.7 + i) * 6;
          const y = house.y + house.h + 14 + (i % 2) * 6;
          items.push([y, () => hen(ctx, x, y, t + i)]);
        }
      }
    }
    return (gr.waters || []).length > 0;
  }
  function hen(ctx, x, y, t) {
    const peck = Math.max(0, Math.sin(t * 3)) > 0.8 ? 2 : 0;
    G.shadow(ctx, x + 1, y, 5, 2, 0);
    ellipse(ctx, x, y - 5, 5, 4);
    G.fillLine(ctx, '#f0e8d8', 1);
    ellipse(ctx, x + 4, y - 9 + peck, 2.6, 2.6);
    G.fillLine(ctx, '#f0e8d8', 1);
    ctx.fillStyle = PAL.crimson;
    ctx.fillRect(x + 3.5, y - 12.5 + peck, 2, 1.6);
  }
  function gulls(ctx, t) {
    ctx.strokeStyle = 'rgba(250,250,245,0.9)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 3; i++) {
      const x = ((t * (22 + i * 7) + i * 300) % 1100) - 70;
      const y = 90 + i * 34 + Math.sin(t * 1.3 + i) * 8;
      const flap = Math.sin(t * 6 + i) * 3;
      ctx.moveTo(x - 7, y - flap);
      ctx.quadraticCurveTo(x - 3, y - 4, x, y);
      ctx.quadraticCurveTo(x + 3, y - 4, x + 7, y - flap);
    }
    ctx.stroke();
    ctx.lineCap = 'butt';
  }
  function smoke(ctx, tops, t) {
    for (const [j, p] of tops.entries()) {
      for (let i = 0; i < 4; i++) {
        const k = (t * 0.25 + i / 4 + j * 0.17) % 1;
        ctx.globalAlpha = 0.32 * (1 - k);
        ellipse(ctx, p.x + Math.sin(k * 3 + i) * 5 + k * 12, p.y - k * 46, 5 + k * 8, 4 + k * 6);
        fill(ctx, '#efeae0');
      }
    }
    ctx.globalAlpha = 1;
  }

  // ---- Light ----

  /** How dark it is at the campaign's hour: 0 by day, 0.5 at dusk and dawn, 1 at night. */
  function nightOf(day) {
    if (day == null || !CL.sight?.hourOf) return 0;
    const h = CL.sight.hourOf(day);
    if (h >= 20 || h < 5) return 1;
    if (h >= 18 || h < 7) return 0.5;
    return 0;
  }

  // P12-03 (D-P12d): the world looks like day at every hour. The old day-and-night picture is a legacy
  // debug switch; the clock, night sight and every time rule are unchanged (they never read this).
  CL.tuning?.register('map.dayNightPicture', {
    group: 'Map',
    label: 'Day-and-night picture',
    help: 'The map and the towns darken at dusk and at night (as before 6.3.0). Only the picture: the clock and night sight are the same either way.',
    default: false,
    kind: 'switch',
    legacy: true,
  });
  /** P12-03: how dark the picture is at this campaign day: 0 unless the legacy switch is on, then `nightOf`. The one reader of the clock for a picture. */
  const lightOf = (day) => (CL.tuning?.get('map.dayNightPicture') === true ? nightOf(day) : 0);

  // ---- The whole street, from js/render.js ----

  /**
   * Draw the town (`t` is CL.game.town). The caller has set the 960×540 transform; labels are drawn last,
   * above the night's shade. `font(px)` is the player's text size.
   */
  function draw(ctx, t, opts) {
    const hub = t.hub;
    const C = culture(hub);
    C.story = story(hub);
    const time = opts.preview ? 0 : performance.now() / 1000;
    const last = draw.last || time;
    const dt = Math.min(0.1, Math.max(0, time - last));
    if (!opts.preview) draw.last = time;
    const night = opts.night ?? lightOf(CL.campaign?.day); // P12-03: 0 by default; the gallery passes its own
    // P14-04: the places' variant ('weathered' or 'original'); every cache key below carries it.
    const variant = opts.variant || variantOf(hub);
    const vk = variant === 'weathered' ? ':w' : '';
    // The ground never changes: drawn once per town and scale, then stamped (P10-G3's budget).
    const P = CL.perf; // P16-00: the streets and the people apart (Debug → Performance)
    P?.begin('town.streets');
    if (opts.k && root.document) ctx.drawImage(G.cached(`town-ground:${hub.id}${story(hub) ? ':sb' : ''}${vk}`, opts.k, 960, 540, 0, 0, (c) => ground(c, hub, variant)), 0, 0, 960, 540);
    else ground(ctx, hub, variant);
    const items = [];
    const chimneys = [];
    let i = 0;
    for (const o of hub.obstacles) {
      if (!o.look) continue; // the sea and the cliffs: walls you cannot see
      if (['tavern', 'barracks', 'house'].includes(o.look)) {
        const idx = i++;
        const b = { ...specOf(o, idx, C), variant, culture: C.culture };
        const top = chimneyTop(b, C.story);
        if (top) chimneys.push(top);
        const paint = (c, at) => {
          if (C.story) {
            if (b.tower) G.story.tower(c, b.x + (b.tower === 'left' ? -1 : 1) * b.w * 0.4, b.y - b.h * 0.1, 1, b.h + b.d * 0.9 + 22, 14, b.roof === 'thatch' ? 'slate' : b.roof, at, null, variant);
            G.story.building(c, b, at, night);
            trimmings(c, { ...b, banner: false }, C.realm, at);
            if (variant === 'weathered') frontDressing(c, b, o.look);
            return;
          }
          if (b.tower) G.tower(c, b.x + (b.tower === 'left' ? -1 : 1) * b.w * 0.36, b.y - b.h * 0.2, 1, b.h + b.d + 30, 13, b.roof === 'thatch' ? 'slate' : b.roof, 'cone', at, C.realm);
          G.building(c, b, at, night);
          trimmings(c, { ...b, banner: false }, C.realm, at);
        };
        const lit = night > 0.3 ? 'n' : 'd';
        const [bx, by, bw, bh] = [o.x - 40, o.y - 110, o.w + o.h * 0.5 + 70, o.h + 140];
        items.push([o.y + o.h, () => {
          // A building is still: drawn once per town, scale and light, then stamped; its banner moves.
          if (opts.k && root.document) ctx.drawImage(G.cached(`town-bld:${hub.id}:${idx}:${lit}${C.story ? ':sb' : ''}${vk}`, opts.k, bw, bh, -bx, -by, (c) => paint(c, 0)), bx, by, bw, bh);
          else paint(ctx, time);
          if (b.banner) G.banner(ctx, b.x + b.w * 0.42, b.y - b.h - b.d * 0.35, 0.9, C.realm, time, 30);
        }]);
      } else if (o.look === 'stall') {
        const s = o.w / 52;
        const awnings = { valedorn: '#3b6ea5', aurelian: '#a54f3a', hrothmark: '#6b8a4a', vessaro: '#c08a3e', border: '#8a5a8a', ostrand: '#5a6a7a', saltreach: '#b0782a' };
        const kit = C.story ? G.story : G;
        // P14-04: the weathered stall's faded cloth (Stonebridge's lab blue; P14-05: each culture's own
        // colour, dulled) and duller goods, its cloth worn.
        const faded = C.culture === 'valedorn' ? '#566d82' : G.story.soil(awnings[C.culture] || PAL.crimson, 0.36);
        if (variant === 'weathered') items.push([o.y + o.h, () => G.story.stall(ctx, o.x + o.w / 2, o.y + o.h, s, faded, ['#ab8c50', '#965a45', '#777f48'], variant)]);
        else items.push([o.y + o.h, () => kit.stall(ctx, o.x + o.w / 2, o.y + o.h, s, awnings[C.culture] || PAL.crimson)]);
      } else if (o.look === 'well') items.push([o.y + o.r * 0.5, () => (C.story ? G.story.well(ctx, o.x, o.y + o.r * 0.6, o.r / 15, variant) : G.well(ctx, o.x, o.y + o.r * 0.6, o.r / 15))]);
      else if (C.story && (o.look === 'tree' || o.look === 'bush')) {
        const seed = Math.round(o.x * 7 + o.y * 13);
        if (o.look === 'tree' && hub.village) {
          // P17-05: a village's trees are its land's own (`trees` in its hub) and in leaf, still, and drawn once.
          const sc = (o.r / 20) * 1.25;
          const kind = hub.trees?.[seed % hub.trees.length] || 'broad';
          const [x, y] = [o.x, o.y + o.r * 0.5];
          items.push([y, () => {
            if (opts.k && root.document) ctx.drawImage(G.cached(`village-tree:${kind}:${seed}:${Math.round(sc * 100)}${vk}`, opts.k, 90, 100, 45, 90, (c) => G.story.tree(c, 0, 0, sc, seed, kind, 0, variant)), x - 45, y - 90, 90, 100);
            else G.story.tree(ctx, x, y, sc, seed, kind, 0, variant);
          }]);
        } else if (o.look === 'tree' && variant === 'weathered') {
          // P14-04: the weathered tree is still (no sway): drawn once per scale, then stamped.
          const sc = (o.r / 20) * 1.25;
          const [x, y] = [o.x, o.y + o.r * 0.5];
          items.push([o.y + o.r * 0.5, () => {
            if (opts.k && root.document) ctx.drawImage(G.cached(`town-tree:${seed}:${Math.round(sc * 100)}:w`, opts.k, 78, 74, 39, 67, (c) => G.story.wornTree(c, 0, 0, sc, seed)), x - 39, y - 67, 78, 74);
            else G.story.wornTree(ctx, x, y, sc, seed);
          }]);
        } else if (o.look === 'tree') items.push([o.y + o.r * 0.5, () => G.story.tree(ctx, o.x, o.y + o.r * 0.5, (o.r / 20) * 1.25, seed, 'broad', Math.sin(time * 0.7 + o.x) * 0.02)]);
        else items.push([o.y + o.r * 0.5, () => G.story.bush(ctx, o.x, o.y + o.r * 0.5, (o.r / 14) * 1.15, seed, null, variant)]);
      } else if (hub.village && variant === 'weathered') items.push([G.battle.baseOf(o), () => G.field.obstacle(ctx, o, time, CL.game, opts.k || 1) || G.battle.obstacle(ctx, o, time, CL.game)]); // P17-05: its cart, fence and landmark in the fields' weathered look
      else items.push([G.battle.baseOf(o), () => G.battle.obstacle(ctx, o, time, CL.game)]);
    }
    // P14-02 (D-P14b): the painted figures or the original ones, by the device's art setting.
    const art = G.art.style().figures === 'painted' ? 'v02' : null;
    const hasWater = life(ctx, hub, C, time, items, art);
    for (const n of t.company?.length ? [...t.npcs, ...t.company] : t.npcs) {
      const tr = stride(n, dt);
      const L = art ? paintedLook(n, C.realm) : personLook(n, C.realm);
      items.push([n.y, () => {
        P?.begin('town.people');
        G.fig.figure(ctx, n.x, n.y + 4, L, { face: n.face || 'down', walk: n.pace ? n.anim || tr.walk : tr.walk, move: tr.move, t: time + (n.x % 7), scale: C.story ? STORY_FIG : 1, art, keep: true, role: PAINTED_ROLE[n.role] || 'local' });
        P?.end('town.people');
      }]);
    }
    if (t.hero) {
      const h = t.hero;
      const htr = stride(h, dt);
      // P11-04: the hero in their own gear (the loadout they'd fight in), the look kept while it is the same.
      const heroInTown = () => {
        const c = CL.campaign;
        const which = c ? CL.gear.bestLoadout(c) : 'primary';
        const L = c ? G.fig.heroFrom(c.character, c.equipment, { which, campaign: c }) : G.fig.heroLook();
        if (t.heroLook?.sig === L.sig && t.heroLook.lookSig === L.lookSig && t.heroLook.cloak === L.cloak) return t.heroLook; // P12-07: a new look redraws
        t.heroLook = L;
        return L;
      };
      items.push([h.y, () => {
        P?.begin('town.people');
        ctx.strokeStyle = 'rgba(216,178,90,0.85)';
        ctx.lineWidth = 1.6;
        ellipse(ctx, h.x, h.y + 5, C.story ? 14 : 11, C.story ? 5.2 : 4.2);
        ctx.stroke();
        G.fig.figure(ctx, h.x, h.y + 5, heroInTown(), { face: h.face || 'down', walk: htr.walk, move: htr.move, t: time, scale: C.story ? STORY_FIG * 1.04 : 1.05, art, keep: true, role: 'hero' });
        P?.end('town.people');
      }]);
    }
    items.sort((a, b) => a[0] - b[0]);
    for (const [, paint] of items) paint();
    smoke(ctx, chimneys, time);
    if (hasWater) gulls(ctx, time);
    if (night > 0) shade(ctx, hub, night, chimneys);
    if (!opts.preview) labels(ctx, t, hub, opts, art ? PAINTED_LABEL : 0);
    P?.end('town.streets');
  }

  /** The menu's still of the real streets in daylight. Drawing it creates no town state. */
  function preview(canvas, hub, settlement) {
    const ctx = canvas.getContext('2d');
    ctx.setTransform(canvas.width / 960, 0, 0, canvas.height / 540, 0, 0);
    ctx.clearRect(0, 0, 960, 540);
    if (hub) {
      draw(ctx, { hub, npcs: [] }, { preview: true, night: 0 });
    } else {
      const holder = CL.realm.owner(settlement.id, CL.campaign);
      const sky = ctx.createLinearGradient(0, 0, 0, 540);
      sky.addColorStop(0, '#566454');
      sky.addColorStop(1, '#263d3d');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 960, 540);
      G.worldmap.settlement(ctx, 550, 265, settlement, 1, { holder, controller: holder, t: 0, scale: 4 });
    }
  }

  /**
   * P17-22: a wide strip of the same street with one building in it, right of the middle, for the head
   * of a service. `look`: the building's (none: the middle of the place). @param {HTMLCanvasElement} canvas
   */
  function strip(canvas, hub, settlement, look) {
    const whole = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
    preview(whole, hub, settlement);
    const o = hub?.obstacles.find((x) => x.look === look && x.shape === 'rect') || null;
    const w = 760; // of the street's 960
    const h = (w * canvas.height) / canvas.width;
    const [cx, cy] = o ? [o.x + o.w / 2, o.y + o.h * 0.42] : [500, hub ? 270 : 250];
    const x = Math.max(0, Math.min(960 - w, cx - w * 0.55));
    const y = Math.max(0, Math.min(540 - h, cy - h / 2));
    canvas.getContext('2d').drawImage(whole, x * 2, y * 2, w * 2, h * 2, 0, 0, canvas.width, canvas.height);
  }

  /** Dusk and night: a cool shade over the street, then warm light at the doors and the well. */
  function shade(ctx, hub, night) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = night >= 1 ? '#5a6890' : '#c9a98e';
    ctx.fillRect(0, 0, 960, 540);
    ctx.globalCompositeOperation = 'lighter';
    for (const o of hub.obstacles) {
      if (['tavern', 'barracks', 'house'].includes(o.look)) G.glow(ctx, o.x + o.w / 2, o.y + o.h - 8, 36, 0.28 * night);
      if (o.look === 'well') G.glow(ctx, o.x, o.y, 30, 0.12 * night);
    }
    ctx.restore();
  }

  /** The few words: a building's name and the people's titles when near; who is in reach, and how to talk. */
  function labels(ctx, t, hub, opts, lift = 0) {
    const font = opts.font || ((px) => `bold ${px}px serif`);
    const C = G.ui.chrome(); // P14-12
    const pill = (text, x, y, colour, strong) => {
      ctx.font = font(strong ? 14 : 12);
      const w = ctx.measureText(text).width + 14;
      const hh = strong ? 22 : 18;
      const px = Math.max(w / 2 + 8, Math.min(952 - w / 2, x));
      ctx.fillStyle = strong ? C.labelNear : C.label;
      G.rrect(ctx, px - w / 2, y - hh / 2, w, hh, hh / 2);
      ctx.fill();
      if (strong) {
        ctx.strokeStyle = C.labelRim;
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.fillStyle = colour;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, px, y + 0.5);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    };
    const h = t.hero;
    for (const o of hub.obstacles) {
      if (!o.label || t.near) continue;
      const cx = o.x + (o.w || 0) / 2;
      const cy = o.y + (o.h || 0);
      if (Math.hypot(h.x - cx, h.y - cy) > 190) continue;
      // P11-12b: in the storybook look a building's name sits on its front (the concept's), clear of the people.
      pill(o.label, cx, story(hub) && o.shape === 'rect' ? o.y + o.h * (o.look === 'stall' ? 0.15 : 0.5) : cy + 12, '#f3e3b5', false);
    }
    for (const n of t.npcs) {
      if (t.near === n) continue;
      if (n.matter) { // P17-13: someone with something for you: the mark, seen from anywhere in the streets
        pill(`! ${n.tag || n.name}`, n.x, story(hub) ? n.y - 52 - lift : n.y + 22, '#ffd34d', true);
        continue;
      }
      if (Math.hypot(h.x - n.x, h.y - n.y) > 230) continue;
      pill(n.tag || n.name, n.x, story(hub) ? n.y - 52 - lift : n.y + 22, '#e8f0ff', false);
    }
    if (t.near) {
      const n = t.near;
      pill(`${n.matter ? '! ' : ''}${n.name} — TALK: ${(opts.verbs || TALK_VERB)[n.action] || 'Talk'}`, n.x, n.y - 58 - lift, '#ffe7a8', true);
    }
    // "To the road" by the exit, pointing out of the town on whichever side the gate is.
    const z = hub.exitZone;
    const [cx, cy] = [z.x + z.w / 2, z.y + z.h / 2];
    const side = Math.min(cx, 960 - cx) < Math.min(cy, 540 - cy) ? (cx < 480 ? 'left' : 'right') : cy < 270 ? 'up' : 'down';
    const [text, lx, ly] = {
      left: ['◀ To the road', z.x + 60, z.y + z.h + 16],
      right: ['To the road ▶', z.x - 46, z.y + z.h + 16],
      up: ['▲ To the road', cx, z.y + z.h + 18],
      down: ['▼ To the road', cx, z.y - 10],
    }[side];
    pill(text, lx, ly, '#ffe7a8', false);
  }

  G.town = { TALK_VERB, ROLE_LOOK, PAINTED_ROLE, draw, preview, strip, specOf, personLook, paintedLook, nightOf, culture, variantOf, ground, puddleSpots };
  G.lightOf = lightOf;
})(typeof window !== 'undefined' ? window : globalThis);
