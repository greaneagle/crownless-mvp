// P14-02 (D-P14b): the painted figure ("Classic Tempera V02", js/art/figures-v02.js) in town. It draws
// every hair style, beard and headwear piece in all four facings from the appearance contract, with no
// Path2D and no image; it covers every contract id; its sprite catalogue is current; the town chooses
// it by the device's art setting; and drawing it changes nothing: the people walk, block and talk the
// same in either setting.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { loadGame } = require('./helpers/load');
const sprites = require('../scripts/make-v02-sprites');

/** A counting context: every call is a no-op; fills, strokes, clips and images are counted. */
function fakeCtx() {
  const calls = { fill: 0, stroke: 0, clip: 0, drawImage: 0, path: 0, text: [] };
  const grad = { addColorStop() {} };
  const target = {
    calls,
    canvas: { width: 960, height: 540 },
    fill: () => calls.fill++,
    stroke: () => calls.stroke++,
    clip: () => calls.clip++,
    fillRect: () => calls.fill++,
    strokeRect: () => calls.stroke++,
    fillText: (t) => calls.text.push(t),
    drawImage: () => calls.drawImage++,
    bezierCurveTo: () => calls.path++,
    quadraticCurveTo: () => calls.path++,
    createRadialGradient: () => grad,
    createLinearGradient: () => grad,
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

const FACES = ['down', 'up', 'left', 'right'];
const contract = (over = {}) => ({ hairStyle: 'short', beardStyle: 'clean', face: { shape: 'oval', eyes: 'natural', nose: 'natural', mouth: 'natural', expression: 'easy' }, markings: [], ...over });
const person = (over = {}, c = {}) => ({ seed: 7, skin: '#e2b48c', hair: '#6b4a2e', beard: '#3b2a20', tunic: '#7a8a5c', hairStyle: 'short', ...over, contract: contract(c) });

test('the painted figure covers every id of the appearance contract', () => {
  const { CL } = loadGame();
  const V = CL.gfx.v02;
  const C = CL.character;
  const same = (a, b, what) => assert.deepEqual([...a].sort(), [...b].sort(), what);
  same(V.HAIR_STYLES, C.HAIR_STYLES, 'hair styles');
  same(V.BEARD_STYLES, C.BEARD_STYLES, 'beard styles');
  same(V.FACE_SHAPES, C.FACE_SHAPES, 'face shapes');
  same(V.EXPRESSIONS, C.EXPRESSIONS, 'expressions');
  same(Object.keys(V.EYES), C.EYE_SHAPES, 'eye shapes');
  same(Object.keys(V.NOSES), C.NOSES, 'noses');
  same(Object.keys(V.LIPS), C.MOUTHS, 'mouths');
  // Every helmet and hat the game's looks can wear has a painted piece (data/troops.js, the role looks, gear).
  const worn = new Set();
  for (const t of Object.values(CL.content.table('troops'))) {
    if (t.look?.helmet) worn.add(t.look.helmet);
    if (t.look?.hat) worn.add(t.look.hat);
  }
  for (const L of Object.values(CL.gfx.fig.ROLE_LOOKS)) for (const k of ['helmet', 'hat']) if (L[k]) worn.add(L[k]);
  for (const k of ['cap', 'nasal', 'bascinet', 'plumed']) worn.add(k);
  for (const w of worn) assert.ok(V.GEAR.includes(w), `a painted ${w}`);
});

test('every hair style, beard and headwear piece draws in four facings, with no Path2D and no image', () => {
  const { CL } = loadGame();
  const V = CL.gfx.v02;
  assert.equal(typeof globalThis.Path2D, 'undefined', 'Node has no Path2D: everything below is drawn by trace()');
  const looks = [
    ...V.HAIR_STYLES.map((h) => [`hair ${h}`, person({ hairStyle: h }, { hairStyle: h })]),
    ...V.BEARD_STYLES.map((b) => [`beard ${b}`, person({}, { beardStyle: b })]),
    ...V.GEAR.map((g) => [`wear ${g}`, person(g === 'crown' ? { crown: true } : ['cap', 'brim', 'coif', 'kerchief'].includes(g) ? { hat: g } : { helmet: g }, { hairStyle: 'long' })]),
    ...V.FACE_SHAPES.flatMap((s) => V.EXPRESSIONS.map((e) => [`face ${s} ${e}`, person({}, { face: { shape: s, eyes: 'hooded', nose: 'arched', mouth: 'full', expression: e } })])),
  ];
  for (const [what, L] of looks) {
    for (const face of FACES) {
      for (const role of V.ROLES) {
        const ctx = fakeCtx();
        CL.gfx.fig.figure(ctx, 100, 100, L, { face, t: 1, art: 'v02', role, talk: face === 'down' ? 0.5 : 0 });
        assert.ok(ctx.calls.fill > 10 && ctx.calls.stroke > 10, `${what} ${face} ${role} draws`);
        assert.equal(ctx.calls.drawImage, 0, `${what} ${face}: no image`);
      }
    }
  }
  // The style is what chooses: the same look and pose draw differently painted and original.
  const L = person({ hairStyle: 'braid' }, { hairStyle: 'braid', beardStyle: 'clean' });
  const painted = fakeCtx();
  const original = fakeCtx();
  CL.gfx.fig.figure(painted, 0, 0, L, { face: 'down', t: 0, art: 'v02', role: 'local' });
  CL.gfx.fig.figure(original, 0, 0, L, { face: 'down', t: 0 });
  assert.notEqual(painted.calls.path, original.calls.path, 'painted and original differ');
  // A rider's figure inside a horse keeps the style of its own call, and the next figure is original again.
  const after = fakeCtx();
  CL.gfx.fig.figure(after, 0, 0, L, { face: 'down', t: 0 });
  assert.deepEqual(after.calls, original.calls, 'the painted style does not leak into the next figure');
});

test('the sprite catalogue is made from the vector records and is current', () => {
  const text = fs.readFileSync(sprites.OUT, 'utf8');
  assert.equal(text, sprites.make(), 'js/art/sprites-v02.js is stale: run node scripts/make-v02-sprites.js');
  assert.ok(text.length < 100 * 1024, `the street's catalogue stays small (${Math.round(text.length / 1024)} KB)`);
  const { CL } = loadGame();
  const S = CL.gfx.v02Sprites;
  for (const id of ['braid', 'braided-crown', 'bun', 'court-curls', 'crop', 'fringe', 'half-up', 'long', 'receding', 'side-part', 'tied']) assert.ok(S.hair[id]?.d.startsWith('M'), `front hair ${id}`);
  for (const id of ['forked', 'full', 'goatee', 'short', 'lip-full', 'lip-goatee', 'lip-standalone']) assert.ok(S.beard[id]?.d.startsWith('M'), `beard mask ${id}`);
});

/** Walk the town for a while (to each person in turn), drawing every frame; what happened, frame by frame. */
function walk(CL, sid) {
  CL.campaign.world.location = sid;
  assert.equal(CL.town.enter(sid), true, sid);
  CL.game.mode = 'town';
  const t = CL.game.town;
  const log = [];
  const people = t.npcs.filter((n) => n.action !== 'leave');
  for (let step = 0; step < 240; step++) {
    if (step % 60 === 0) {
      const n = people[(step / 60) % people.length];
      t.walkTo = { x: n.x, y: n.y + 24 };
    }
    CL.town.update(1 / 30);
    if (CL.game.mode !== 'town') break;
    CL.gfx.town.draw(fakeCtx(), t, { night: 0, t: step / 30, dt: 1 / 30 });
    if (step % 10 === 0) log.push([Math.round(t.hero.x * 100), Math.round(t.hero.y * 100), t.near?.id || null, ...t.npcs.map((n) => `${n.id}:${Math.round(n.x * 100)},${Math.round(n.y * 100)}`)]);
  }
  // Where a tap finds someone: on each person and beside them.
  for (const n of t.npcs) log.push([n.id, CL.town.npcAt(n.x, n.y)?.id || null, CL.town.npcAt(n.x + 30, n.y)?.id || null]);
  return log;
}

test('positions, collision and the Talk targets are the same in either art setting (drawing only)', () => {
  for (const sid of Object.values(loadGame().CL.content.table('town_hubs')).map((h) => h.settlement)) {
    const runs = ['painted', 'original'].map((style) => {
      const { CL } = loadGame();
      CL.settings.set('artFigures', style);
      assert.equal(CL.gfx.art.style().figures, style);
      return walk(CL, sid);
    });
    assert.deepEqual(runs[0], runs[1], `${sid}: the same town in both settings`);
  }
});

test('the town draws the painted figures by the setting, each person in their role; Maren in her coif', () => {
  const { CL } = loadGame();
  const seen = [];
  const figure = CL.gfx.fig.figure;
  CL.gfx.fig.figure = (ctx, x, y, L, P) => {
    seen.push({ L, P });
    return figure(ctx, x, y, L, P);
  };
  CL.campaign.world.location = 'stonebridge';
  CL.town.enter('stonebridge');
  const t = CL.game.town;
  CL.gfx.town.draw(fakeCtx(), t, { night: 0 });
  const by = (id) => seen.find((s) => s.L === CL.gfx.town.paintedLook(t.npcs.find((n) => n.id === id), 'valedorn') || s.L === CL.gfx.town.personLook(t.npcs.find((n) => n.id === id), 'valedorn'));
  assert.ok(seen.length > 4 && seen.every((s) => s.P.art === 'v02'), 'painted by default (D-P14b)');
  assert.equal(seen.find((s) => s.L === t.heroLook)?.P.role, 'hero', 'the hero');
  assert.equal(by('elder').P.role, 'elder');
  assert.equal(by('elder').L.hat, 'coif', 'Maren wears her coif (data/town_hubs.js)');
  assert.equal(by('innkeeper').P.role, 'innkeeper');
  assert.ok(!by('innkeeper').L.hat && !by('innkeeper').L.helmet, 'Hilde goes bare-headed');
  assert.equal(by('sergeant').P.role, 'sergeant', 'the recruiter dresses as a sergeant');
  // Original: the figures as before, Maren in her role's look (no coif).
  seen.length = 0;
  CL.settings.set('artFigures', 'original');
  CL.gfx.town.draw(fakeCtx(), t, { night: 0 });
  assert.ok(seen.length > 4 && seen.every((s) => !s.P.art), 'original when chosen');
  assert.equal(by('elder').L.hat, undefined, 'the original Maren is unchanged');
  CL.gfx.fig.figure = figure;
});
