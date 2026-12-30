#!/usr/bin/env node
// P17-31: the painted faces from two sets of vector records, compared pixel by pixel in headless Chromium.
//   node scripts/portrait-compare.js REF CANDIDATE [--sheet FILE.png] [--size 120] [--set studies|modular]
// REF and CANDIDATE are folders that hold art/vectors/ (as scripts/lighten-vectors.js --out writes), or a commit.
// Every record is drawn at least once. At 120 px and three device pixels each it is the largest portrait the game shows.
// Printed: the mean difference (0 to 255 a channel), and the share of pixels more than 16, 32 and 64 off.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawn } = require('node:child_process');
const { chromium } = require('@playwright/test');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.CROWNLESS_SHOTS_PORT || 8141);
const argv = process.argv.slice(2);
const value = (k, d) => (argv.includes(k) ? argv[argv.indexOf(k) + 1] : d);
const read = (from, file) => (fs.existsSync(from) ? fs.readFileSync(path.join(from, file)) : execFileSync('git', ['show', `${from}:${file}`], { cwd: ROOT, maxBuffer: 1 << 26 }));

/** In the page: looks that between them draw every record of a set, painted, as pixels. */
async function paintAll({ size, set }) {
  const CL = window.Crownless;
  const P = CL.gfx.portrait;
  const I = CL.gfx.vectorIndex;
  const contract = (o = {}, face = {}) => ({ hairStyle: 'bald', beardStyle: 'clean', markings: [], ...o, face: { shape: 'oval', eyes: 'natural', nose: 'natural', mouth: 'natural', expression: 'easy', ...face } });
  const base = { seed: 41, skin: '#e2b48c', eyes: '#5a6e48', hair: '#a8743e', realm: 'valedorn', lookChosen: true };
  const jobs = [];
  const add = (name, L, opts) => jobs.push({ name, L: { ...base, ...L }, opts: { role: 'hero', context: 'list', ...opts } });
  if (set === 'modular') {
    const M = { faces: 'modular' };
    for (const shape of ['oval', 'square']) add(`head ${shape}`, { female: true, contract: contract({}, { shape, eyes: 'almond' }) }, M);
    for (const [b, L] of [['', { female: true }], ['man-', {}], ['old-woman-', { female: true, hair: '#d8d4cc' }], ['old-man-', { hair: '#d8d4cc' }]])
      for (const g of ['eyes', 'nose', 'mouth'])
        for (const id of Object.keys(I[g])) {
          const own = b ? id.startsWith(b) : !/^(man|old)-/.test(id);
          if (own) add(`${g} ${id}`, { ...L, contract: contract({}, { [g]: id.slice(b.length) }) }, M);
        }
  } else {
    for (const shape of ['oval', 'round', 'tapered', 'square', 'long']) add(`face ${shape}`, { contract: contract({}, { shape }) });
    add('face woman', { female: true, contract: contract() });
    add('face elder', { female: true, hair: '#d8d4cc', contract: contract() }, { role: 'local' });
    for (let seed = 1; seed < 9; seed++) add('face scout', { female: true, seed, contract: contract() }, { role: 'guard' });
    add('face veteran', { contract: contract() }, { role: 'sergeant' });
    for (const id of ['short', ...Object.keys(I.hair)]) for (const hair of ['#a8743e', '#2a2320', '#d8c08a']) add(`hair ${id}`, { hair, female: !['short', 'crop', 'receding'].includes(id), contract: contract({ hairStyle: id }) });
    for (const id of ['short', 'full', 'forked', 'goatee', 'moustache']) for (const hair of ['#a8743e', '#2a2320']) add(`beard ${id}`, { hair, contract: contract({ beardStyle: id }) });
    for (const id of Object.keys(I.gear)) {
      const ring = ['crown', 'circlet', 'veil-circlet'].includes(id);
      add(`gear ${id}`, { ...(ring ? { crown: id === 'crown' ? true : id } : { helmet: id }), female: id === 'veil-circlet', contract: contract({ hairStyle: 'short' }) });
    }
  }
  const out = [];
  const drawn = new Set();
  let ms = 0;
  for (const j of jobs) {
    const parts = P.plan(j.L, j.opts).parts;
    const key = parts.join() + j.L.hair;
    if (j.name === 'face scout' && !parts.join().includes('scout')) continue;
    if (out.some((x) => x.key === key)) continue;
    let c = null;
    for (let i = 0; !c && i < 2000; i++) {
      c = P.canvas(j.L, size, j.opts);
      if (!c) await new Promise((r) => setTimeout(r, 10));
    }
    if (!c) throw new Error(`${j.name} was never painted`);
    P.clear();
    const t = performance.now();
    c = P.canvas(j.L, size, j.opts);
    const d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    ms += performance.now() - t;
    for (const p of parts) drawn.add(p.join('/'));
    out.push({ name: j.name, key, d });
  }
  window.__sets ||= [];
  window.__sets.push(out);
  const mine = set === 'modular' ? ['heads', 'eyes', 'nose', 'mouth'] : ['faces', 'hair', 'beard', 'gear', 'reference'];
  return { faces: out.length, ms, missed: mine.flatMap((g) => Object.keys(I[g]).map((id) => `${g}/${id}`)).filter((x) => !drawn.has(x)) };
}
/** In the page: how far two painted sets are apart, and a sheet of the worst (reference, candidate, difference ×4). */
function compare(worst) {
  const [A, B] = window.__sets;
  const rows = A.map((a, i) => {
    const [x, y] = [a.d.data, B[i].d.data];
    let sum = 0;
    const over = [0, 0, 0];
    for (let k = 0; k < x.length; k += 4) {
      const e = [0, 1, 2].map((c) => Math.abs(x[k + c] - y[k + c]));
      sum += e[0] + e[1] + e[2];
      const m = Math.max(...e);
      for (const n of [0, 1, 2]) if (m > 16 << n) over[n]++;
    }
    const px = x.length / 4;
    return { i, name: a.name, mean: sum / px / 3, over: over.map((n) => (100 * n) / px) };
  }).sort((p, q) => q.over[1] - p.over[1]);
  const w = A[0].d.width;
  const show = rows.slice(0, worst);
  const sheet = Object.assign(document.createElement('canvas'), { width: w * 6, height: w * Math.ceil(show.length / 2) });
  const g = sheet.getContext('2d');
  show.forEach((r, n) => {
    const [x, y] = [A[r.i].d, B[r.i].d];
    const d = new ImageData(w, w);
    for (let k = 0; k < d.data.length; k++) d.data[k] = k % 4 === 3 ? 255 : Math.min(255, 4 * Math.abs(x.data[k] - y.data[k]));
    for (const [c, v] of [x, y, d].entries()) g.putImageData(v, ((n % 2) * 3 + c) * w, Math.floor(n / 2) * w);
  });
  return { rows, sheet: sheet.toDataURL().split(',')[1] };
}

async function main() {
  const [ref, cand] = argv;
  const size = Number(value('--size', 120));
  const set = value('--set', 'studies');
  const server = spawn(process.execPath, [path.join(ROOT, 'scripts/static-server.js'), String(PORT)], { stdio: 'ignore' });
  const browser = await chromium.launch();
  try {
    await new Promise((r) => setTimeout(r, 600));
    const page = await browser.newPage({ deviceScaleFactor: 3 });
    let from = ref;
    await page.route('**/art/vectors/**', (route) => route.fulfill({ contentType: 'application/json', body: read(from, new URL(route.request().url()).pathname.slice(1)) }));
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => Object.assign(window.Crownless?.loading?.options || {}, { screen: false, ahead: false })));
    await page.goto(`http://localhost:${PORT}/index.html`);
    await page.waitForFunction(() => window.Crownless?.game?.mode === 'title');
    const times = [];
    for (from of [ref, cand]) {
      await page.evaluate(() => {
        window.Crownless.gfx.vectors.reset({});
        window.Crownless.gfx.portrait.clear();
      });
      const r = await page.evaluate(paintAll, { size, set });
      if (r.missed.length) throw new Error(`never drawn: ${r.missed.join(' ')}`);
      times.push(r.ms / r.faces);
    }
    const { rows, sheet } = await page.evaluate(compare, 12);
    const mean = (f) => rows.reduce((n, r) => n + f(r), 0) / rows.length;
    console.log(`${cand} · ${set}, ${rows.length} faces at ${size} px ×3: mean ${mean((r) => r.mean).toFixed(2)}, pixels over 16/32/64: ${[0, 1, 2].map((i) => mean((r) => r.over[i]).toFixed(2)).join(' / ')} %; ${times.map((t) => t.toFixed(0)).join(' → ')} ms a face`);
    for (const r of rows.slice(0, 6)) console.log(`   ${r.name}: mean ${r.mean.toFixed(2)}, ${r.over.map((v) => v.toFixed(2)).join(' / ')} %`);
    if (value('--sheet')) fs.writeFileSync(value('--sheet'), Buffer.from(sheet, 'base64'));
  } finally {
    await browser.close();
    server.kill();
  }
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
