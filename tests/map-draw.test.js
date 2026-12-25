// P16-06: the painted land (js/art/map-landscape.js) is the same land, built in one go or in slices; what a
// menu's spare time builds is what the map then uses; tiles are painted ahead only within the tiles kept.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const { land, listening, recorded } = require('../scripts/p16-map-land');

test('the land equals the one recorded before P16-06: base picture, ground texture and every record', () => {
  const [now, was] = [land(), recorded()];
  assert.equal(now.base, was.base, 'the base picture, pixel for pixel');
  assert.deepEqual(now.ground, was.ground, "the tiles' ground texture, pixel for pixel");
  assert.deepEqual(now.records, was.records, 'trees, farms, lanes, groves, relief and the rest');
  assert.deepEqual({ ...now.stats, lastDraw: null }, { ...was.stats, lastDraw: null });
});

/** A game whose canvases listen, with a clock that ticks a little at every look. */
function painted(step = 1) {
  const { CL, sandbox } = loadGame({ seed: 1 });
  let clock = 0;
  sandbox.performance = { now: () => (clock += step) };
  const doc = listening(() => {});
  sandbox.document = doc;
  const V = CL.mapView;
  const L = CL.gfx.mapLandscape;
  const draw = (zoom, cx, cy, backing = 1) => {
    Object.assign(V.state, { zoom, cx, cy, following: false });
    V.clamp();
    L.draw(doc.ctx(), CL.world.map(), V, backing, 0);
  };
  return { CL, L, V, draw };
}

test('built in slices while a menu is up, it is the same land; the map finishes what is left at once', () => {
  const was = recorded();
  const { sizes } = { sizes: Object.fromEntries(Object.entries(was.records).map(([k, v]) => [k, Number(v.split(':')[0])])) };
  const count = (L) => Object.fromEntries(Object.entries(L.records()).map(([k, v]) => [k, v.length]));
  const a = painted();
  let frames = 0;
  while (!a.L.stats() && frames++ < 100000) a.L.idle('title', 0, 1);
  assert.ok(frames > 50, `in slices: ${frames} frames`);
  assert.deepEqual(count(a.L), sizes);
  const b = painted();
  for (let i = 0; i < 40; i++) b.L.idle('create', 0, 1);
  assert.equal(b.L.stats(), null, 'half built');
  b.draw(2.4, 100, 100); // the map opens first
  assert.deepEqual(count(b.L), sizes);
  const c = painted();
  for (let i = 0; i < 40; i++) c.L.idle('battle', 0, 1);
  c.L.options.ahead = false;
  c.L.idle('title', 0, 1);
  assert.equal(c.L.stats(), null, 'never during a battle, nor with the switch off');
});

test('in a settlement the tiles the map will open on are painted before it opens', () => {
  const { CL, L, V } = painted();
  const was = { ...V.state };
  for (let i = 0; i < 60000 && !(L.stats()?.tiles && CL.game.done); i++) {
    const n = L.stats()?.tiles;
    L.idle('settlement', 0, 1);
    if (n && n === L.stats().tiles && i % 500 === 0) CL.game.done = n === CL.game.last;
    if (i % 500 === 0) CL.game.last = L.stats()?.tiles;
  }
  assert.deepEqual({ ...V.state }, was, 'the camera is not moved');
  const ready = L.stats().tiles;
  assert.ok(ready > 0);
  V.reset();
  CL.game.mode = 'map';
  V.update(0);
  L.draw(listening(() => {}).ctx(), CL.world.map(), V, 1, 0);
  assert.equal(L.stats().tiles, ready, 'the first map frame paints nothing new');
});

test('ahead of the camera: the way it moves first, never past the tiles kept, not while zooming', () => {
  const { L, draw } = painted(0.05);
  draw(2.4, 100, 100);
  const seen = L.stats().tiles;
  L.idle('map', 0, 1);
  assert.equal(L.stats().tiles, seen, 'the first frame at a zoom: nothing yet');
  draw(2.4, 101, 100);
  for (let i = 0; i < 4000; i++) L.idle('map', 0, 1);
  const ring = L.stats().tiles;
  assert.ok(ring > seen, 'the ring is painted');
  for (let x = 102; x < 115; x++) draw(2.4, x, 100); // less than a tile further, the same way
  assert.equal(L.stats().tiles, ring, 'moving on, nothing is painted in the frame');
  for (const z of [7, 4.2, 2.4, 7]) {
    draw(z, 120, 100, 2);
    draw(z, 121, 100, 2);
    for (let i = 0; i < 3000; i++) L.idle('map', 0, 2);
    assert.ok(L.stats().cachedPixels <= 26e6, `${z}: ${L.stats().cachedPixels}`);
    const n = L.stats().tiles;
    for (let i = 0; i < 300; i++) L.idle('map', 0, 2);
    draw(z, 121, 100, 2);
    assert.equal(L.stats().tiles, n, `${z}: settled, nothing painted over and over`);
  }
});
