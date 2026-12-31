// P17-22: which arrangement a screen's size gets, and where an arrow key goes (js/wide.js).
const test = require('node:test');
const assert = require('node:assert');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const root = { Crownless: {} };
new Function('window', 'document', readFileSync(join(__dirname, '..', 'js', 'wide.js'), 'utf8'))(root, {});
const { layoutFor, nearest } = root.Crownless.wide;

test('P17-22: phones keep their own arrangement, tablets get the middle one, computers the wide one', () => {
  for (const [w, h] of [[667, 375], [812, 375], [915, 412], [932, 430]]) assert.equal(layoutFor(w, h), 'phone', `${w}×${h}`);
  assert.equal(layoutFor(1024, 576), 'middle');
  for (const [w, h] of [[1276, 716], [1436, 806], [1916, 1076], [2556, 1436]]) {
    for (const scale of [0.9, 1, 1.15, 1.3]) assert.equal(layoutFor(w, h, scale), 'wide', `${w}×${h} at ${scale}`);
  }
});

test('P17-22: larger text needs more room', () => {
  assert.equal(layoutFor(1120, 630), 'wide');
  assert.equal(layoutFor(1120, 630, 1.3), 'middle');
  assert.equal(layoutFor(900, 506, 1.3), 'phone');
});

test('P17-22: an arrow key goes to the nearest control that way, the one straight on first', () => {
  const box = (left, top, w = 100, h = 40) => ({ left, top, right: left + w, bottom: top + h });
  const grid = [box(0, 0), box(110, 0), box(220, 0), box(0, 50), box(110, 50), box(220, 50)];
  const from = grid[1];
  const others = grid.filter((b) => b !== from);
  const to = (way) => grid.indexOf(others[nearest(from, others, way)]);
  assert.equal(to('left'), 0);
  assert.equal(to('right'), 2);
  assert.equal(to('down'), 4);
  assert.equal(nearest(from, others, 'up'), -1, 'nothing above');
  assert.equal(nearest(box(0, 0), [box(400, 200), box(300, 10)], 'right'), 1);
});
