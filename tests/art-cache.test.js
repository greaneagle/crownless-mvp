'use strict';

/**
 * P16-01: the pictures the art keeps (js/art/kit.js), counted in bytes. Each pool has its budget and all of
 * them together one more; the picture unused for longest goes first, and nothing is made smaller to fit.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

const nothing = () => {};
function game() {
  const { CL, sandbox } = loadGame({ seed: 1 });
  const made = [];
  const ctx = new Proxy({}, { get: (t, k) => (k in t ? t[k] : nothing), set: (t, k, v) => Reflect.set(t, k, v) });
  sandbox.document = {
    createElement: () => {
      const c = { width: 0, height: 0, getContext: () => ctx };
      made.push(c);
      return c;
    },
  };
  const G = CL.gfx;
  let painted = 0;
  /** A picture of w×h pixels (at scale 1 unless said). */
  const draw = (key, w = 10, h = 10, { k = 1, max, pool } = {}) => G.cached(key, k, w, h, 0, 0, () => painted++, max, pool);
  /** The bytes the held pictures' own sizes add up to: the count must always agree. */
  const agrees = () => {
    const s = G.cacheStats();
    let all = 0;
    for (const [name, p] of Object.entries(s.byPool)) {
      const sum = [...G.pool(name).entries.values()].reduce((n, e) => n + e.c.width * e.c.height * 4, 0);
      assert.equal(p.bytes, sum, name);
      all += sum;
    }
    assert.equal(s.bytes, all, 'the total');
    assert.ok(s.peakBytes >= s.bytes);
    return s;
  };
  return { CL, G, made, draw, agrees, painted: () => painted };
}
const keys = (G, name) => [...G.pool(name).entries.keys()];

test('the same picture at the same scale is painted once; another scale or look is another picture', () => {
  const { draw, agrees, painted } = game();
  const a = draw('tree:oak');
  assert.equal(draw('tree:oak'), a);
  assert.equal(painted(), 1);
  const big = draw('tree:oak', 10, 10, { k: 2 });
  assert.notEqual(big, a);
  assert.deepEqual([big.width, big.height], [20, 20], 'at its full size');
  assert.notEqual(draw('tree:pine'), a);
  assert.equal(painted(), 3);
  const s = agrees();
  assert.equal(s.bytes, (100 + 400 + 100) * 4);
  assert.deepEqual([s.hits, s.misses, s.entries], [1, 3, 3]);
  assert.deepEqual([s.byPool.shared.hits, s.byPool.shared.misses, s.byPool.shared.evictions], [1, 3, 0]);
});

test('over a pool\'s bytes the picture unused for longest goes, by size and not by count', () => {
  const { G, draw, agrees } = game();
  G.BUDGET.heads = 1000 * 4; // a thousand pixels
  for (const id of ['a', 'b', 'c']) draw(id, 10, 30, { pool: 'heads' });
  draw('a', 10, 30, { pool: 'heads' }); // used again: b is now the oldest
  draw('d', 10, 20, { pool: 'heads' });
  assert.deepEqual(keys(G, 'heads'), ['c@1.00', 'a@1.00', 'd@1.00']);
  assert.equal(agrees().byPool.heads.evictions, 1);
  draw('e', 1, 1, { pool: 'heads' }); // a small one fits beside them
  assert.equal(G.pool('heads').entries.size, 4);
  assert.equal(agrees().byPool.heads.evictions, 1);
  draw('f', 10, 90, { pool: 'heads' }); // a large one takes the place of several
  assert.deepEqual(keys(G, 'heads'), ['e@1.00', 'f@1.00']);
  assert.ok(agrees().byPool.heads.bytes <= G.BUDGET.heads);
});

test('a count limit still holds where a caller gives one', () => {
  const { G, draw, agrees } = game();
  for (let i = 0; i < 9; i++) draw(`p${i}`, 4, 4, { max: 5, pool: 'field-pieces' });
  assert.deepEqual(keys(G, 'field-pieces'), [4, 5, 6, 7, 8].map((i) => `p${i}@1.00`));
  assert.equal(agrees().byPool['field-pieces'].evictions, 4);
});

test('a picture larger than its budget is drawn whole and kept only until the next one', () => {
  const { G, draw, agrees } = game();
  G.BUDGET.heads = 400;
  const huge = draw('huge', 50, 50, { pool: 'heads' });
  assert.deepEqual([huge.width, huge.height], [50, 50], 'never made smaller');
  assert.equal(draw('huge', 50, 50, { pool: 'heads' }), huge, 'not painted again each frame');
  draw('small', 5, 5, { pool: 'heads' });
  assert.deepEqual(keys(G, 'heads'), ['small@1.00']);
  assert.ok(agrees().byPool.heads.bytes <= 400);
  assert.deepEqual([huge.width, huge.height], [50, 50], 'one already handed out stays whole');
});

test('a picture with no size, or a pixel, counts what it holds', () => {
  const { G, draw, agrees } = game();
  const c = draw('none', 0, 0);
  assert.deepEqual([c.width, c.height], [1, 1]);
  assert.equal(agrees().bytes, 4);
  G.pool('map-layers').set('empty', { width: 0, height: 0 });
  assert.equal(agrees().bytes, 4);
  assert.equal(G.pool('map-layers').entries.size, 1);
});

test('one pool\'s budget never trims another; only the total does, the longest unused first', () => {
  const { G, draw, agrees } = game();
  G.BUDGET.shared = 1000 * 4;
  for (let i = 0; i < 5; i++) draw(`man${i}`, 10, 10, { pool: 'battle', max: 3000 });
  for (let i = 0; i < 40; i++) draw(`tree${i}`, 10, 10);
  let s = agrees();
  assert.equal(s.byPool.battle.entries, 5, 'the fighters stay');
  assert.equal(s.byPool.shared.entries, 10);
  G.BUDGET.total = 1500 * 4;
  draw('man0', 10, 10, { pool: 'battle', max: 3000 }); // in use: it must outlast the rest
  draw('head', 10, 30, { pool: 'heads' });
  s = agrees();
  assert.ok(s.bytes <= G.BUDGET.total, `${s.bytes}`);
  assert.ok(keys(G, 'battle').includes('man0@1.00'), 'what was just drawn stays');
  assert.ok(!keys(G, 'battle').includes('man1@1.00'), 'the longest unused went, whichever pool it was in');
  assert.equal(s.byPool.shared.entries, 10, 'the newer trees stay');
});

test('dropping clears every pool and its bytes; a reset clears the counts, not what is held', () => {
  const { G, draw, agrees, painted } = game();
  draw('a', 10, 10);
  draw('b', 20, 20, { pool: 'battle' });
  draw('a', 10, 10);
  G.pool('map-layers').set('land', { width: 100, height: 100 });
  G.cacheStats(true);
  let s = agrees();
  assert.deepEqual([s.hits, s.misses, s.byPool.shared.hits, s.byPool.battle.misses], [0, 0, 0, 0]);
  assert.equal(s.bytes, (100 + 400 + 10_000) * 4);
  assert.equal(s.peakBytes, s.bytes, 'the peak starts again from now');
  G.dropCaches();
  s = agrees();
  assert.deepEqual([s.entries, s.bytes], [0, 0]);
  assert.equal(s.peakBytes, 10_500 * 4, 'the peak is remembered');
  const before = painted();
  draw('a', 10, 10);
  assert.equal(painted(), before + 1, 'painted again: nothing stale');
  agrees();
});

test('the same key set again replaces its picture and its bytes', () => {
  const { G, agrees } = game();
  const p = G.pool('field-ground');
  p.set('t', { width: 10, height: 10 });
  const b = { width: 5, height: 5 };
  p.set('t', b);
  assert.equal(p.get('t'), b);
  assert.equal(agrees().bytes, 100);
});

test('a long session of zooms, battles and towns stays inside the budgets, and its counts exact', () => {
  const { G, draw, agrees } = game();
  G.BUDGET.total = 40_000 * 4;
  for (const [n, px] of [['shared', 20_000], ['battle', 15_000], ['heads', 5_000]]) G.BUDGET[n] = px * 4;
  for (let round = 0; round < 6; round++) {
    for (const k of [0.75, 1, 1.5, 2]) {
      for (let i = 0; i < 40; i++) draw(`man${round}:${i}`, 12, 20, { k, pool: 'battle', max: 3000 });
      for (let i = 0; i < 40; i++) draw(`tree${i}`, 7 + i, 9, { k });
      for (let i = 0; i < 10; i++) draw(`head${i}`, 8, 9, { k, pool: 'heads' });
      const s = agrees();
      assert.ok(s.bytes <= G.BUDGET.total);
      for (const n of ['shared', 'battle', 'heads']) assert.ok(s.byPool[n].bytes <= G.BUDGET[n], n);
    }
    if (round === 3) G.dropCaches();
  }
  assert.ok(G.cacheStats().peakBytes <= G.BUDGET.total + 30 * 40 * 4, 'the peak is at most one picture over');
});

test('the shipped budgets: every pool has one inside the total, and the map\'s small pictures are not counted out at 400', () => {
  const { G, draw } = game();
  const { total, ...each } = G.BUDGET;
  for (const [name, b] of Object.entries(each)) assert.ok(b > 0 && b <= total, name);
  assert.ok(Number.isFinite(total));
  for (let i = 0; i < 900; i++) draw(`peak${i}`, 20, 20);
  assert.equal(G.pool('shared').entries.size, 900);
  assert.equal(G.cacheStats().byPool.shared.evictions, 0);
});

test('without a page (Node) the numbers are there and empty', () => {
  const { CL } = loadGame({ seed: 1 });
  const s = CL.gfx.cacheStats();
  assert.deepEqual([s.entries, s.bytes, s.peakBytes, s.hits, s.misses], [0, 0, 0, 0, 0]);
  CL.gfx.dropCaches();
  assert.equal(CL.gfx.cacheSize(), 0);
});
