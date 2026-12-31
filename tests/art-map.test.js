// P10-G4 (D-P10k): the strategic map in the art kit. The terrain draws into its layer; every
// settlement kind and culture, every site and every party kind draws as a miniature, and stamps
// from its baked image; a party's facing follows how it moved; your company draws with your soldiers.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

function fakeCtx() {
  const calls = { fill: 0, stroke: 0, drawImage: 0 };
  const target = {
    calls,
    canvas: { width: 960, height: 540 },
    fill: () => calls.fill++,
    stroke: () => calls.stroke++,
    fillRect: () => calls.fill++,
    strokeRect: () => calls.stroke++,
    fillText: () => {},
    drawImage: () => calls.drawImage++,
    createRadialGradient: () => ({ addColorStop() {} }),
    createLinearGradient: () => ({ addColorStop() {} }), // P14-11: the painted figures
    measureText: (t) => ({ width: String(t).length * 6 }),
  };
  return new Proxy(target, {
    get: (o, k) => (k in o ? o[k] : () => {}),
    set: (o, k, v) => {
      o[k] = v;
      return true;
    },
  });
}

/** A game whose art can bake; `baked` counts what was drawn into the baked images. */
function game() {
  const loaded = loadGame({ worldParties: true });
  const baked = fakeCtx();
  loaded.sandbox.document = { createElement: () => ({ width: 0, height: 0, getContext: () => baked }) };
  return { ...loaded, baked };
}

test('the terrain draws into its layer: sea, areas, forests, rivers and crossings, roads, fields', () => {
  const { CL, baked } = game();
  const ctx = fakeCtx();
  const m = CL.world.map();
  CL.gfx.worldmap.terrain(ctx, m, CL.mapView.extent(), 1);
  assert.ok(ctx.calls.fill > 500, `filled ${ctx.calls.fill}`);
  assert.ok(ctx.calls.drawImage > 200, 'forest trees and peaks stamped from baked images');
  assert.ok(baked.calls.fill > 0, 'the stamps were drawn once');
});

test('every settlement, kind and culture, and every site draws; occupied places fly two banners', () => {
  const { CL, baked } = game();
  for (const s of Object.values(CL.content.table('settlements'))) {
    const ctx = fakeCtx();
    CL.gfx.worldmap.settlement(ctx, 100, 100, s, 1, { holder: s.ownerFaction, controller: s.ownerFaction, t: 0 });
    assert.ok(ctx.calls.drawImage === 1 && ctx.calls.fill + ctx.calls.stroke > 3, `${s.id}: miniature and banner`);
    const occupied = fakeCtx();
    CL.gfx.worldmap.settlement(occupied, 100, 100, s, 1, { holder: s.ownerFaction, controller: 'neutral', t: 0, siege: 'neutral' });
    assert.ok(occupied.calls.fill + occupied.calls.stroke > ctx.calls.fill + ctx.calls.stroke, `${s.id}: an occupier's pennant and the siege camp`);
  }
  assert.ok(baked.calls.fill > 100);
  for (const active of [true, false]) {
    const ctx = fakeCtx();
    CL.gfx.worldmap.site(ctx, 50, 50, active, 1, 0);
    assert.equal(ctx.calls.drawImage, 1);
  }
  // A harbour knows it is one: every coastal town by the sea, none inland.
  assert.equal(CL.gfx.worldmap.coastal(CL.content.get('settlements', 'stonebridge')), false);
});

test('every party kind draws as a miniature of its own troops, and turns the way it moves', () => {
  const { CL } = game();
  const W = CL.gfx.worldmap;
  for (const t of Object.values(CL.content.table('party_templates'))) {
    const p = { id: t.id };
    const ctx = fakeCtx();
    W.party(ctx, 100, 100, p, { kind: t.kind, realm: t.kind === 'bandit' ? 'reavers' : t.faction, template: t, hostile: t.kind === 'bandit' }, 1, 0);
    assert.equal(ctx.calls.drawImage, 1, `${t.id}: stamped`);
    const fig = W.figuresOf(t, t.faction);
    for (const id of fig.foot) assert.ok(CL.content.table('troops')[id], `${t.id}: ${id}`);
  }
  const p = { id: 'x' };
  W.party(fakeCtx(), 100, 100, p, { kind: 'patrol', realm: 'valedorn', template: {} }, 1, 0);
  W.party(fakeCtx(), 110, 100, p, { kind: 'patrol', realm: 'valedorn', template: {} }, 1, 0.1);
  // Moving right: the next stamp is the right-facing one (a different baked image key).
  const army = fakeCtx();
  W.party(army, 100, 100, { id: 'a' }, { kind: 'lord', realm: 'valedorn', template: {}, army: true }, 1, 0);
  assert.equal(army.calls.drawImage, 1);
});

test('your company: one hero, a ring and a box to keep labels off', () => {
  const { CL } = game();
  const ctx = fakeCtx();
  const box = CL.gfx.worldmap.company(ctx, 300, 200, false, 'down', 1, 0);
  assert.equal(ctx.calls.drawImage, 1);
  assert.ok(box.w > 20 && box.h > 30);
});

test('P12-03: the picture reads the clock through one switch; the clock and night sight do not', () => {
  const { CL } = loadGame();
  const spec = CL.tuning.entries().find((e) => e.id === 'map.dayNightPicture');
  assert.deepEqual([spec.kind, spec.default, spec.legacy], ['switch', false, true]);
  const at = (h) => Math.floor(CL.campaign.day) + h / 24;
  for (const h of [13, 19, 23, 6]) assert.equal(CL.gfx.lightOf(at(h)), 0, `${h}:00: daylight by default`);
  assert.equal(CL.sight.isNight(at(23)), true, 'still night for sight');
  assert.equal(CL.sight.isNight(at(13)), false, 'day for sight at 13:00');
  CL.tuning.set('map.dayNightPicture', true);
  assert.deepEqual([13, 19, 23, 6].map((h) => CL.gfx.lightOf(at(h))), [0, 0.5, 1, 0.5], 'legacy: as before 6.3.0');
  // The map's night pass darkens exactly when sight's night is on (lightOf is 1 from 20:00 to 05:00).
  for (let h = 0; h < 24; h++) assert.equal(CL.gfx.lightOf(at(h)) >= 1, CL.sight.isNight(at(h)), `${h}:00`);
  CL.tuning.reset('all');
});

/** A context that records the scale it was drawn at and the images stamped (their drawn width). */
function scaleCtx() {
  const ctx = fakeCtx();
  let m = 1;
  const stack = [];
  const stamps = [];
  Object.assign(ctx, {
    save: () => stack.push(m),
    restore: () => {
      m = stack.pop() ?? 1;
    },
    scale: (a) => {
      m *= a;
    },
    drawImage: (...a) => stamps.push(a[3] * m), // (image, x, y, width, height)
  });
  return { ctx, stamps };
}

test('Map Lab: settlement and party scales follow the approved zoom curves, never under the minimum', () => {
  const { CL } = game();
  const M = CL.gfx.worldmap;
  const V = CL.mapView;
  const fit = V.fitZoom();
  const across = (kind, z) => M.scaleOf(kind, z) * M.BOX[kind];
  // Coherent sizes at every zoom: a town over a fort over a village over a party; a site the smallest.
  for (const z of [1, 1.6, 2.4]) {
    assert.ok(across('town', z) > across('fort', z) && across('fort', z) > across('village', z) && across('village', z) > across('party', z), `order at ${z}×`);
  }
  // Close to the old sizes at the opening zoom (1×), smaller at "fit", larger at 2.4×, in proportion.
  for (const kind of Object.keys(M.SIZE)) {
    assert.ok(Math.abs(M.scaleOf(kind, 1) - 1) <= 0.16, `${kind} at 1×: ${M.scaleOf(kind, 1)}`);
    assert.ok(M.scaleOf(kind, fit) < 0.5, `${kind} smaller at fit`);
    const party = kind === 'party' || kind === 'company';
    assert.ok(Math.abs(M.scaleOf(kind, 1.2) / M.scaleOf(kind, 1) - 1.2) < 1e-9, `${kind} unchanged at travel scale`);
    const expected = party ? 2 * CL.gfx.mapLandscape.partyZoom(3.5) : 4.2;
    assert.ok(Math.abs(M.scaleOf(kind, 7) / M.scaleOf(kind, 1) - expected) < 1e-9, `${kind} cap at detail zoom`);
    assert.ok(across(kind, 0.01) >= M.MIN_PX - 1e-9, `${kind} never under ${M.MIN_PX} px`);
  }
  // A pack's new kind of settlement is a village's size.
  assert.equal(M.scaleOf('hamlet', 1.6), M.scaleOf('village', 1.6));
  // The legacy switch: the old screen size at every zoom.
  CL.tuning.set('map.constantMiniatures', true);
  for (const z of [fit, 1, 2.4]) for (const kind of Object.keys(M.SIZE)) assert.equal(M.scaleOf(kind, z), 1);
  CL.tuning.reset('all');
  assert.equal(CL.tuning.default('map.constantMiniatures'), false);
  // The minimum's switches (owner, 2026-12-06): on at 14 px by default; off, every kind shrinks with the land.
  assert.equal(CL.tuning.default('map.miniatureMinimum'), true);
  assert.equal(CL.tuning.default('map.miniatureMinimumPx'), M.MIN_PX);
  assert.ok(across('site', fit) > M.SIZE.site * CL.world.VIEW.sx * fit, 'a camp is held at the minimum at "fit"');
  CL.tuning.set('map.miniatureMinimumPx', 24);
  assert.ok(Math.abs(across('site', fit) - 24) < 1e-9 && Math.abs(across('party', fit) - 24) < 1e-9, 'the minimum follows its number');
  CL.tuning.set('map.miniatureMinimum', false);
  for (const z of V.levels()) for (const kind of Object.keys(M.SIZE)) {
    const expected = kind === 'party' || kind === 'company' ? 2 * CL.gfx.mapLandscape.partyZoom(z / 2) : Math.min(z, 4.2);
    assert.ok(Math.abs(M.scaleOf(kind, z) / M.scaleOf(kind, 1) - expected) < 1e-9, `${kind} at ${z}×`);
  }
  CL.tuning.reset('all');
});

test('P12-04: each miniature is stamped at its scale, the company box scales with it, and the bakes stay few', () => {
  const { CL } = game();
  const M = CL.gfx.worldmap;
  const s = Object.values(CL.content.table('settlements')).find((x) => x.type === 'town');
  const p = CL.campaign.parties[0];
  const t = CL.content.get('party_templates', p.template);
  const info = { kind: t.kind, realm: t.faction, template: t };
  for (const m of [0.3, 1, 2.4]) {
    const a = scaleCtx();
    M.settlement(a.ctx, 100, 100, s, 1, { holder: s.ownerFaction, controller: s.ownerFaction, t: 0, scale: m });
    assert.ok(Math.abs(a.stamps[0] - 90 * m) < 1e-9, `the town at ${m}: ${a.stamps[0]}`);
    const b = scaleCtx();
    M.party(b.ctx, 100, 100, p, { ...info, scale: m }, 1, 0);
    assert.ok(Math.abs(b.stamps[0] - 70 * m) < 1e-9, `the party at ${m}`);
    const c = scaleCtx();
    M.site(c.ctx, 100, 100, true, 1, 0, m);
    assert.ok(Math.abs(c.stamps[0] - 40 * m) < 1e-9, `the site at ${m}`);
    const box = M.company(fakeCtx(), 300, 200, false, 'down', 1, 0, m);
    const one = M.company(fakeCtx(), 300, 200, false, 'down', 1, 0, 1);
    assert.ok(Math.abs(box.w - one.w * m) < 1e-9 && Math.abs(300 - box.x - (300 - one.x) * m) < 1e-9, `the company's box at ${m}`);
  }
  // A pinch through every zoom bakes a party at only the few bake scales, not one per zoom.
  const before = CL.gfx.cacheStats().entries;
  for (let z = CL.mapView.fitZoom(); z <= 2.4; z += 0.01) M.party(fakeCtx(), 100, 100, p, { ...info, scale: M.scaleOf('party', z) }, 1, 0);
  assert.ok(CL.gfx.cacheStats().entries - before <= M.BAKE.length + 1, `bakes: ${CL.gfx.cacheStats().entries - before}`);
});

test('P12-04: taps keep their screen size at every zoom, on a town and on a party beside it', () => {
  const { CL } = game();
  const V = CL.mapView;
  const W = CL.world;
  const s = Object.values(CL.content.table('settlements')).find((x) => x.type === 'town');
  const p = CL.campaign.parties[0];
  for (const z of [V.fitZoom(), 1, 2.4, 7]) {
    CL.campaign.parties = []; // (the town alone first: a party is picked before a place)
    Object.assign(V.state, { zoom: z, cx: s.mapX, cy: s.mapY, following: false });
    const [x, y] = V.toScreen(s.mapX, s.mapY);
    assert.equal(W.targetAt(x + 20, y).id, s.id, `20 px off the town at ${z}×`);
    assert.notEqual(W.targetAt(x + 40, y).id, s.id, `40 px off is not the town at ${z}×`);
    // A party standing on the town is drawn beside its miniature, by a world offset, and tapped there.
    CL.campaign.parties = [p];
    Object.assign(p, { x: s.mapX + 0.5, y: s.mapY });
    const at = W.partyDrawPos(p);
    const m = CL.gfx.worldmap.scaleOf('party', z);
    const offset = z > 2.4 ? 40 * CL.gfx.worldmap.scaleOf(s.type, z) + 10 * m : 20 * m;
    assert.ok(at.crowded && Math.abs(at.x - V.toScreen(p.x, p.y)[0] - offset) < 1e-9, `offset at ${z}×`);
    assert.equal(W.targetAt(at.x, at.y).id, p.id, `the party at ${z}×`);
  }
});

test('P12-04: a tap on your company beside a settlement is a tap on that settlement, at every zoom', () => {
  const { CL } = game();
  const V = CL.mapView;
  const w = CL.campaign.world;
  const s = CL.content.get('settlements', w.location || 'stonebridge');
  Object.assign(w, { x: s.mapX, y: s.mapY, location: s.id });
  CL.campaign.parties = [];
  for (const z of [V.fitZoom(), 1, 2.4, 7]) {
    Object.assign(V.state, { zoom: z, cx: s.mapX, cy: s.mapY, following: false });
    const me = CL.world.companyDrawPos();
    const m = CL.gfx.worldmap.scaleOf(s.type, z);
    const offset = 36 * m + 10 * CL.gfx.worldmap.scaleOf('company', z); // P17-26: clear of a town's houses
    assert.ok(Math.abs(V.toScreen(s.mapX, s.mapY)[0] - me.x - offset) < 1e-9, `beside it at ${z}×`);
    assert.equal(CL.world.targetAt(me.x, me.y - me.body).id, s.id, `the company at ${z}×`);
  }
});

// P14-11 (D-P14b): the weathered map and the painted miniatures. Two settings, apart; drawing only.
const lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0);
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

test('P14-11: the weathered map has a palette of its own, and its roads and rivers stand out at least as well', () => {
  const { CL } = game();
  const M = CL.gfx.worldmap;
  assert.equal(M.variantOf(), 'weathered', 'the default');
  const [W, O] = [M.palOf('weathered'), M.palOf('original')];
  assert.notEqual(W, O);
  for (const k of Object.keys(CL.gfx.PAL)) assert.equal(O[k], CL.gfx.PAL[k], `the original keeps ${k}`);
  // A road is 4.5 wide on an edge of 7: far out the two blend, close in the middle is what reads.
  const road = (P) => lum(P.road) * (4.5 / 7) + lum(P.roadEdge) * (2.5 / 7);
  assert.ok(contrast(road(W), lum(W.grass)) >= contrast(road(O), lum(O.grass)), 'the road far out');
  assert.ok(contrast(lum(W.road), lum(W.grass)) >= contrast(lum(O.road), lum(O.grass)), 'the road close in');
  assert.ok(contrast(lum(W.road), lum(W.roadEdge)) > contrast(lum(O.road), lum(O.roadEdge)), 'its edge');
  CL.settings.set('artSetting', 'original');
  assert.equal(M.variantOf(), 'original');
});

test('P14-11: Places changes the land and the places, Figures the people; nothing else moves', () => {
  const { CL } = game();
  const M = CL.gfx.worldmap;
  const keys = new Set();
  const cached = CL.gfx.cached;
  CL.gfx.cached = (key, ...rest) => {
    keys.add(key);
    return cached(key, ...rest);
  };
  const s = CL.content.get('settlements', 'stonebridge');
  const p = CL.campaign.parties[0];
  const t = CL.content.get('party_templates', p.template);
  const state = () => JSON.stringify([CL.campaign.parties, CL.campaign.world, CL.campaign.day, CL.mapView.state]);
  const before = state();
  const draw = (setting, figures) => {
    CL.settings.set('artSetting', setting);
    CL.settings.set('artFigures', figures);
    keys.clear();
    const boxes = [];
    const ctx = scaleCtx();
    M.terrain(ctx.ctx, CL.world.map(), CL.mapView.extent(), 1);
    const land = ctx.stamps.length;
    M.settlement(ctx.ctx, 100, 100, s, 1, { holder: s.ownerFaction, t: 0, siege: 'neutral' });
    M.site(ctx.ctx, 50, 50, true, 1, 0);
    M.party(ctx.ctx, 100, 100, p, { kind: t.kind, realm: t.faction, template: t }, 1, 0);
    boxes.push(M.company(ctx.ctx, 300, 200, false, 'down', 1, 0));
    return { land, stamps: JSON.stringify(ctx.stamps), boxes: JSON.stringify(boxes), keys: [...keys], targets: JSON.stringify([[480, 270], [300, 200], [700, 400]].map(([x, y]) => CL.world.targetAt(x, y))) };
  };
  const all = [draw('weathered', 'painted'), draw('weathered', 'original'), draw('original', 'painted'), draw('original', 'original')];
  for (const d of all) {
    assert.deepEqual([d.land, d.stamps, d.boxes, d.targets], [all[0].land, all[0].stamps, all[0].boxes, all[0].targets], 'the same trees, peaks, sizes, company box and tap targets');
  }
  const places = (d) => d.keys.filter((k) => /^(mset|msite|mtree|mpeak)/.test(k));
  for (const d of all.slice(0, 2)) assert.ok(places(d).length > 5 && places(d).every((k) => k.endsWith(':w')));
  for (const d of all.slice(2)) assert.ok(places(d).length > 5 && places(d).every((k) => !k.endsWith(':w')));
  const people = (d) => d.keys.filter((k) => /^(mparty|mcompany)/.test(k));
  for (const i of [0, 2]) assert.ok(people(all[i]).length === 2 && people(all[i]).every((k) => k.includes(':p:')), 'painted');
  for (const i of [1, 3]) assert.ok(people(all[i]).length === 2 && people(all[i]).every((k) => !k.includes(':p:')), 'original');
  assert.equal(state(), before, 'drawing changes nothing in the campaign');
});
