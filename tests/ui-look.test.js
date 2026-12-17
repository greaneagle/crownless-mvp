// P14-12 (D-P14b): the weathered interface. It is colours, backgrounds and shadows over the Original's
// layout: the stylesheet's block may set nothing that moves or sizes anything, its text reads, and what the
// canvas draws of the interface keeps its box. The browser half (tests/browser/art.spec.js) measures it.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('./helpers/load');

const CSS = fs.readFileSync(path.join(__dirname, '..', 'style.css'), 'utf8');
const AT = CSS.indexOf('/* ==== P14-12');
const plainCss = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const BLOCK = plainCss(CSS.slice(AT));
const rules = (s) => [...s.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
const tokensOf = (s) => Object.fromEntries([...s.matchAll(/(--[a-z0-9-]+):(#[0-9a-f]{6})[;}]/g)].map((m) => [m[1], m[2]]));

test('P14-12: the weathered block is the last one and sets only colours, backgrounds and shadows', () => {
  assert.ok(AT > 0, 'the block is in style.css');
  const allowed = /^(--[a-z0-9-]+|color|background|border-color|box-shadow|text-shadow|outline-color)$/;
  const found = rules(BLOCK);
  assert.ok(found.length > 30);
  for (const { sel, body } of found) {
    // Every selector of every rule is under the attribute, so Original never sees one.
    for (const s of sel.split(/,(?![^(]*\))/)) assert.match(s.trim(), /^(:root\[data-ui="weathered"\]$|:where\(:root\[data-ui="weathered"\]\) )/, s);
    for (const d of body.split(/;(?![^(]*\))/).map((x) => x.trim()).filter(Boolean)) assert.match(d.slice(0, d.indexOf(':')), allowed, `${sel}: ${d}`);
  }
  // No size is hidden in a token the layout reads.
  assert.doesNotMatch(BLOCK, /--ui-scale|--ui-grow|!important|\.(png|jpe?g|webp|svg)/);
});

const channel = (v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const light = (hex) => {
  const n = Number.parseInt(hex.slice(1), 16);
  return 0.2126 * channel(n >> 16) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
};
const contrast = (a, b) => {
  const [x, y] = [light(a), light(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

test('P14-12: text reads on the weathered panels and buttons (4.5:1), whatever its colour says', () => {
  const t = tokensOf(BLOCK);
  // Every plain text colour the screens use (the developer panels apart), and the look's own inks.
  const inks = new Set([t['--ink'], t['--ink-dim'], t['--gold-hi']]);
  for (const { sel, body } of rules(plainCss(CSS.slice(0, AT)))) {
    if (/cheat|debug|tuning|swatch/i.test(sel)) continue;
    for (const m of body.matchAll(/(?:^|;)color:(#[0-9a-f]{6})(?=;|$)/g)) inks.add(m[1]);
  }
  assert.ok(inks.size > 20, `${inks.size} text colours`);
  for (const ink of inks) for (const ground of ['--navy', '--navy-2', '--well']) assert.ok(contrast(ink, t[ground]) >= 4.5, `${ink} on ${ground}: ${contrast(ink, t[ground]).toFixed(2)}`);
  for (const ground of ['--navy-3', '--wine', '--wine-hi']) assert.ok(contrast(t['--ink'], t[ground]) >= 4.5, `a button's ink on ${ground}: ${contrast(t['--ink'], t[ground]).toFixed(2)}`);
  assert.ok(contrast(t['--gold'], t['--navy']) >= 3, 'a rim stands out from its panel');
});

test('P14-12: the look follows Places, and the canvas frames keep their box', () => {
  const { CL } = loadGame();
  const U = CL.gfx.ui;
  const doc = { documentElement: { dataset: {} } };
  U.applyLook(doc);
  assert.equal(doc.documentElement.dataset.ui, 'weathered', 'the default');
  CL.settings.set('artFigures', 'original');
  U.applyLook(doc);
  assert.equal(doc.documentElement.dataset.ui, 'weathered', 'Figures leaves it alone');
  CL.settings.set('artSetting', 'original');
  U.applyLook(doc);
  assert.equal(doc.documentElement.dataset.ui, 'original');
  assert.equal(U.chrome(), U.CHROME.original);
  assert.deepEqual(Object.keys(U.CHROME.weathered), Object.keys(U.CHROME.original));

  const draw = (variant, w, h) => {
    const strokes = [];
    const fills = [];
    U.frame({ strokeRect: (...r) => strokes.push(r), fillRect: (...r) => fills.push(r) }, 100, 20, w, h, variant);
    return { strokes, fills };
  };
  for (const [w, h] of [[180, 100], [700, 420], [60, 240]]) {
    const plain = draw('original', w, h);
    const worn = draw('weathered', w, h);
    assert.deepEqual(plain, { strokes: [[100, 20, w, h]], fills: [] }, 'Original is the one stroke it was');
    assert.deepEqual(worn.strokes, plain.strokes);
    // The rubs and studs stay on the frame's line: at most 2.5 px either side of it.
    for (const [x, y, fw, fh] of worn.fills) {
      assert.ok(fw > 0 && fh > 0 && x >= 97.5 && y >= 17.5 && x + fw <= 102.5 + w && y + fh <= 22.5 + h, `${[x, y, fw, fh]} in ${w}×${h}`);
      const off = Math.min(Math.abs(x - 100), Math.abs(x + fw - 100 - w), Math.abs(y - 20), Math.abs(y + fh - 20 - h));
      assert.ok(off <= 2.5, 'on the line');
    }
  }
});
