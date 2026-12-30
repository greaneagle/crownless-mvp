// P17-31: the painted studies at the detail a portrait can show (scripts/lighten-vectors.js). What a
// first hour asks for is tests/browser/loading.spec.js's. The picture is compared by scripts/portrait-compare.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const { shapes, fewest, lighten } = require('../scripts/lighten-vectors');

const box = (pts) => [Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))];

test('a traced path is read as its shapes: absolute and short commands, curves by their points, a shape after a z', () => {
  const [a, b] = shapes('M10 10h20v10H10zm50 0c0 10 20 10 20 0z');
  assert.deepEqual(a, [[10, 10], [30, 10], [30, 20], [10, 20]]);
  assert.deepEqual(b[0], [60, 10], 'm after z counts from where the shape closed');
  assert.deepEqual(b.at(-1), [80, 10]);
  assert.ok(Math.abs(box(b)[3] - 17.5) < 0.1, 'the curve, not its handles');
  assert.deepEqual(shapes('M0 0 10 0 10 10Z'), shapes('M0 0l10 0 0 10z'));
  assert.throws(() => shapes('M0 0A5 5 0 0 1 10 10'), /does not know/);
});

test('an outline keeps the fewest points within the tolerance', () => {
  const line = Array.from({ length: 50 }, (_, i) => [i, i % 2 ? 0.2 : 0]);
  assert.equal(fewest(line, 0.35).length, 2);
  assert.deepEqual(fewest([[0, 0], [5, 3], [10, 0]], 0.35), [[0, 0], [5, 3], [10, 0]]);
});

test('a lightened record keeps its frame, clips, colours and order; specks go', () => {
  const full = {
    width: 100, height: 100, silhouette: 'M0 0C1.1 2.2 3.3 4.4 5.5 6.6Z', mask: 'M1 1Z', placement: [1.234, 2, 3, 4],
    underpaint: [['#112233', 'M10 10q20 0 20 20 0 20-20 20zM50.2 50.1l.4 0 0 .4z']],
    layers: [['#445566', 'M50 50l.5 0 0 .5z'], ['#778899', 'M12.3 14.2l30.1.1 0 9.8-30.2.1z']],
  };
  const light = lighten(full);
  for (const k of ['width', 'height', 'silhouette', 'mask', 'placement']) assert.deepEqual(light[k], full[k], k);
  assert.deepEqual(light.layers, [['#778899', 'M12.5 14l30 .5 0 9.5-30.5 0z']], 'a colour left with nothing goes');
  assert.equal(light.underpaint[0][1].split('M').length, 2, 'one shape of two');
  const [was, now] = [shapes(full.underpaint[0][1])[0], shapes(light.underpaint[0][1])[0]].map(box);
  assert.ok(was.every((v, i) => Math.abs(v - now[i]) <= 0.5), `${was} ${now}`);
});
