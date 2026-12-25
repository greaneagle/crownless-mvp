// P16-07: zooming the map paints within each frame's time: what is kept stands in, the true pictures come
// after, middle first, and at rest the picture is complete. A single drawing never uses a stand-in.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');
const { listening } = require('../scripts/p16-map-land');

function game(step = 0.05) {
  const { CL, sandbox } = loadGame({ seed: 1 });
  let clock = 0;
  sandbox.performance = { now: () => (clock += step) };
  const doc = listening(() => {});
  sandbox.document = doc;
  const V = CL.mapView;
  const L = CL.gfx.mapLandscape;
  const counts = {};
  CL.perf.count = (n) => (counts[n] = (counts[n] || 0) + 1);
  /** One drawing: the pictures put on the screen, as [x, y, w, h]. */
  const draw = (zoom, cx = 120, cy = 100, backing = 1) => {
    Object.assign(V.state, { zoom, cx, cy, following: false });
    V.clamp();
    const ctx = doc.ctx();
    const put = [];
    ctx.drawImage = (_img, ...at) => put.push(at);
    L.draw(ctx, CL.world.map(), V, backing, 0);
    return put;
  };
  const idle = (n = 1, backing = 1, frame = 1000 / 60) => {
    for (let i = 0; i < n; i++) L.idle('map', 4, backing, frame);
  };
  /** Frames as the game's: drawn, then the spare time. */
  const rest = (zoom, n, backing = 1) => {
    for (let i = 0; i < n; i++) {
      draw(zoom, 120, 100, backing);
      idle(1, backing);
    }
  };
  return { CL, L, V, draw, idle, rest, counts };
}

test("the display's frame time: 60, 90 and 120 Hz are told apart, and a slow scene is not a slow screen", () => {
  const { L } = game();
  const run = (p, ms, n) => {
    for (let i = 0; i < n; i++) p.note(ms + (i % 3) * 0.1);
    return p.ms();
  };
  for (const hz of [60, 90, 120]) assert.ok(Math.abs(run(L.framePace(), 1000 / hz, 60) - 1000 / hz) < 0.3, `${hz} Hz`);
  const p = L.framePace();
  run(p, 1000 / 90, 60);
  assert.ok(run(p, 22.2, 600) < 11.5, 'ten seconds at 45 fps on a 90 Hz screen: still 90 Hz');
  assert.ok(run(p, 1000 / 60, 1500) > 16, 'a screen really turned down to 60 Hz is believed in the end');
  assert.ok(run(L.framePace(), 35, 2000) <= 1000 / 60, 'never slower than 60 Hz');
  const q = L.framePace();
  for (const bad of [0, 1, 500, Number.NaN, undefined]) for (let i = 0; i < 40; i++) q.note(bad);
  assert.equal(q.ms(), 1000 / 60);
});

test('the time to paint in fits what the frame has left', () => {
  const { L } = game();
  for (const hz of [60, 90, 120]) {
    const f = 1000 / hz;
    for (const spent of [0, 2, 4, 8, 30]) {
      const a = L.allowance(f, spent, false);
      assert.ok(a >= 1.5 && a <= 6, `${hz} Hz, ${spent} ms: ${a}`);
      if (f - spent > 7) assert.ok(spent + a <= f, `${hz} Hz, ${spent} ms: within the frame`);
      assert.ok(L.allowance(f, spent, true) >= a - 1e-9, 'more while the view waits');
      assert.ok(L.allowance(f, spent, true, true) >= 6, 'and more yet when nothing moves');
    }
  }
  assert.ok(L.allowance(1000 / 90, 5, false) < L.allowance(1000 / 60, 5, false));
});

test('zooming paints no tile in the frame, leaves no hole, and ends complete', () => {
  const { CL, L, draw, idle, rest, counts, V } = game();
  rest(1.6, 1500, 2); // the view, its ring and the overview
  assert.equal(L.stats().overview, true, 'the whole land small is kept early: what a zoom out is drawn from');
  counts.tileBakes = 0;
  let soft = 0;
  for (let i = 1; i <= 40; i++) {
    const put = draw(1.6 * (7 / 1.6) ** (i / 40), 120, 100, 2);
    idle(1, 2);
    if (!L.soft()) continue;
    soft++;
    // Every spot of the view (inside the land) lies under some picture.
    const r = V.visibleRect();
    for (const a of [0.02, 0.25, 0.5, 0.75, 0.98])
      for (const b of [0.02, 0.25, 0.5, 0.75, 0.98]) {
        const x = (r.x0 + (r.x1 - r.x0) * a) * CL.world.VIEW.sx * 2;
        const y = (r.y0 + (r.y1 - r.y0) * b) * CL.world.VIEW.sy * 2;
        assert.ok(put.some(([px, py, w, h]) => x >= px && x <= px + w && y >= py && y <= py + h), `a hole at ${a}, ${b}`);
      }
  }
  assert.ok(soft > 0, 'stand-ins were used');
  assert.equal(counts.tileBakes, 0, 'not one tile painted inside a frame');
  rest(7, 1500, 2);
  assert.equal(L.soft(), false, 'sharp at rest');
  const n = L.stats().tiles;
  rest(7, 200, 2);
  assert.equal(L.stats().tiles, n, 'and nothing is painted over and over');
  assert.equal(counts.tileBakes, 0);
});

test('a view with nothing kept is drawn over the whole land; the tiles kept stay within their cap', () => {
  const { L, draw, idle, rest, V } = game();
  rest(2.4, 40, 2);
  const E = V.extent();
  const put = draw(7, 300, 40, 2); // somewhere nothing was painted
  assert.equal(L.soft(), true);
  assert.ok(put.some(([x, y, w, h]) => x === 0 && y === 0 && w > E.w && h > E.h), 'the whole land under it');
  idle(1, 2);
  for (const z of [7, 1, 4.2, 0.3, 2.4, 7, 1.6]) {
    rest(z, 600, 2);
    assert.ok(L.stats().cachedPixels <= 26e6, `${z}: ${L.stats().cachedPixels}`);
    assert.equal(L.soft(), false, `${z}: sharp at rest`);
  }
});

test('at rest the next zoom step is made ready', () => {
  const { L, draw, idle, rest, counts, V } = game();
  rest(2.4, 3000);
  counts.softFrames = 0;
  counts.tileBakes = 0;
  const next = V.levels().find((l) => l > 2.4 + 1e-3);
  draw(next);
  idle();
  assert.deepEqual([counts.softFrames, counts.tileBakes, L.soft()], [0, 0, false], 'one step in: sharp at once');
});

test('a single drawing is always complete, and so is every one with the switch off', () => {
  const { L, draw, idle, counts } = game();
  draw(1.6);
  draw(7);
  assert.equal(L.soft(), false, 'no spare time given in between: no stand-in');
  assert.equal(L.easing.on, false);
  L.options.soft = false;
  idle();
  draw(2.4);
  assert.equal(L.soft(), false);
  assert.equal(counts.softFrames || 0, 0);
  assert.ok(counts.tileBakes > 0, 'painted in the frame, as before');
});

test("a town's picture while zooming: from one that is kept, then its own at rest", () => {
  const { CL, L } = game();
  const G = CL.gfx;
  const town = CL.content.get('settlements', 'stonebridge');
  const ctx = () => {
    const c = G && listening(() => {}).ctx();
    c.seen = [];
    c.drawImage = (img, _x, _y, w) => c.seen.push([img.width, w]);
    return c;
  };
  const paint = (scale) => {
    const c = ctx();
    G.worldmap.settlement(c, 100, 100, town, 1, { scale, t: 0 });
    return c.seen[0][0];
  };
  const widthAt = (k) => Math.ceil(90 * k);
  assert.equal(paint(0.9), widthAt(1), 'at rest: the step at or above');
  Object.assign(L.easing, { on: true, moving: true, spent: 99, waits: false });
  assert.equal(paint(1.4), widthAt(1), 'moving, no time left: the kept one, a little soft');
  assert.equal(L.easing.waits, true);
  Object.assign(L.easing, { moving: false, spent: 0, waits: false });
  assert.equal(paint(1.4), widthAt(1.6), 'time again: its own');
  assert.equal(L.easing.waits, false);
  Object.assign(L.easing, { moving: true, spent: 0 });
  const misses = G.cacheStats().misses;
  for (let s = 2.7; s < 4; s += 0.05) paint(s);
  assert.equal(G.cacheStats().misses, misses, 'beyond the steps nothing is painted while it moves');
  Object.assign(L.easing, { on: false, moving: false });
  assert.equal(paint(3.3), widthAt(3.3), 'and at rest it is exact');
});

test('the overview waits while the tiles of a view are needed, and goes on after', () => {
  const { L } = game(1); // a slow machine: a few steps a frame
  const idle = (backing) => L.idle('settlement', 0, backing);
  for (let i = 0; i < 100000 && !L.stats()?.tiles; i++) idle(1);
  const tiles = () => L.stats().tiles;
  for (let n = tiles(), still = 0; still < 200; still++) {
    idle(1);
    if (tiles() !== n) [n, still] = [tiles(), 0];
  }
  assert.equal(L.stats().overview, false, 'the view is done, the overview is on its way');
  // The map would now open sharper: its tiles come before the rest of the overview.
  const before = tiles();
  for (let i = 0; i < 100000 && tiles() < before + 3; i++) idle(3);
  assert.ok(tiles() >= before + 3);
  assert.equal(L.stats().overview, false, 'the tiles first');
  for (let i = 0; i < 100000 && !L.stats().overview; i++) idle(3);
  assert.equal(L.stats().overview, true);
});

test('soft only for a zoom: what a pan brings into view is painted in full, as before', () => {
  const { L, draw, idle, rest, counts } = game(1); // a slow machine
  rest(2.4, 400, 2);
  draw(7, 120, 100, 2);
  assert.equal(L.soft(), true);
  counts.tileBakes = 0;
  let x = 120;
  for (; x < 200 && L.soft(); x += 2) {
    idle(1, 2);
    draw(7, x, 100, 2);
  }
  assert.ok(x < 160, `sharp once the zoomed view is behind: ${x}`);
  assert.ok(counts.tileBakes > 0, 'the new tiles painted in the frame');
});

test('on the map the whole land small comes first, even when the player zooms at once', () => {
  const { L, draw, idle } = game(0.5);
  draw(1.6);
  let n = 0;
  for (; n < 2000 && !L.stats().overview; n++) {
    draw(1.6 + (n % 40) * 0.02); // never still
    idle();
  }
  assert.equal(L.stats().overview, true, `${n} frames`);
});
