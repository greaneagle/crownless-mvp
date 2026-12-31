// Pixel Keep Fine shares one menu palette across art settings.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('./helpers/load');

const CSS = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
const theme = CSS.slice(CSS.indexOf('/* Pixel Keep Fine:'));

const channel = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const light = (hex) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('Pixel Keep Fine reading text, selected actions and borders have sufficient contrast', () => {
  const tokens = Object.fromEntries([...theme.matchAll(/(--[a-z0-9-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]));
  for (const ink of ['--ink', '--ink-dim', '--gold-hi', '--gold', '--ink-good', '--ink-bad', '--ink-warn']) {
    for (const ground of ['--navy', '--navy-2', '--navy-3', '--ui-hover', '--ui-priority']) {
      assert.ok(contrast(tokens[ink], tokens[ground]) >= 4.5, `${ink} on ${ground}`);
    }
  }
  assert.ok(contrast(tokens['--ui-on-gold'], tokens['--gold']) >= 4.5);
  assert.ok(contrast(tokens['--ui-frame'], tokens['--navy-2']) >= 3);
});

test('the canvas keeps its palette and frame when the player changes figures or scenery', () => {
  const { CL } = loadGame();
  const U = CL.gfx.ui;
  const chrome = U.chrome();
  CL.settings.set('artFigures', 'original');
  CL.settings.set('artSetting', 'original');
  assert.equal(U.chrome(), chrome);
  const strokes = [];
  const ctx = { strokeRect: (...r) => strokes.push(r) };
  U.frame(ctx, 100, 20, 180, 100);
  assert.deepEqual(strokes, [[100, 20, 180, 100]]);
  assert.equal(ctx.strokeStyle, chrome.rim);
});

test('P17-26: the menus use one set of reading colours, not tints of their own', () => {
  const own = [...CSS.matchAll(/[{;\s]color: ?(#[0-9a-f]+)/g)].map((m) => m[1]);
  assert.deepEqual(own, ['#e7e9e6a9'], 'only the faint touch hint (and what comes with a ground of its own uses a name)');
});
