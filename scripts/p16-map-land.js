// P16-06: the exact landscape reference for Phase 16 (D-P16c). The painted land (js/art/map-landscape.js)
// built in Node on a canvas that only listens: a hash of the base picture's pixels, of every record the
// tiles are painted from (trees, farms, lanes, groves, relief…), and of the ground texture of some tiles.
// tests/fixtures/p16/map-land.json, recorded before P16-06 changed anything.
//   node scripts/p16-map-land.js            compare
//   node scripts/p16-map-land.js --write    record it (only on purpose, from an unchanged landscape)
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('../tests/helpers/load');

const FILE = path.join(__dirname, '..', 'tests', 'fixtures', 'p16', 'map-land.json');
const sha = (x) => crypto.createHash('sha256').update(x).digest('hex').slice(0, 24);
const VIEWS = [[2.4, 100, 100], [2.4, 60, 120], [7, 110, 95], [7, 200, 60], [4.2, 300, 150]]; // zoom, and where it looks

/** A document whose canvases keep the pixels put on them and nothing else. */
function listening(put) {
  const ctx = () =>
    new Proxy({}, {
      get: (o, k) =>
        k in o ? o[k]
        : k === 'createImageData' ? (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) })
        : k === 'putImageData' ? (im) => put(im)
        : k === 'createRadialGradient' || k === 'createLinearGradient' ? () => ({ addColorStop() {} })
        : k === 'measureText' ? () => ({ width: 10 })
        : () => {},
      set: Reflect.set,
    });
  return { createElement: () => { const c = ctx(); return { width: 0, height: 0, getContext: () => c }; }, ctx };
}

function land(world) {
  const pixels = [];
  const { CL, sandbox } = loadGame({ seed: 1, world });
  const doc = listening((im) => pixels.push(`${im.width}x${im.height}:${sha(im.data)}`));
  sandbox.document = doc;
  const L = CL.gfx.mapLandscape;
  const V = CL.mapView;
  const m = CL.world.map();
  const t0 = performance.now();
  Object.assign(V.state, { zoom: V.fitZoom(), cx: 50, cy: 50, following: false });
  V.clamp();
  L.draw(doc.ctx(), m, V, 1, 0);
  const ms = performance.now() - t0;
  const base = pixels.shift();
  for (const [zoom, cx, cy] of VIEWS) {
    Object.assign(V.state, { zoom, cx, cy });
    V.clamp();
    L.draw(doc.ctx(), m, V, 1, 0);
  }
  const records = L.records?.() || null;
  return { base, ground: pixels, records: records && Object.fromEntries(Object.entries(records).map(([k, v]) => [k, `${v.length}:${sha(JSON.stringify(v))}`])), stats: L.stats(), ms };
}

const recorded = () => JSON.parse(fs.readFileSync(FILE, 'utf8'));
module.exports = { land, listening, recorded, FILE };

if (require.main === module) {
  const r = land();
  const { ms, ...rest } = r;
  console.log(JSON.stringify(r, null, 1), `${ms.toFixed(0)} ms`);
  if (process.argv.includes('--write')) fs.writeFileSync(FILE, `${JSON.stringify(rest, null, 1)}\n`);
}
