#!/usr/bin/env node
// P17-31: what a first hour downloads for its painted faces. Plays a script through the real page with the
// loading screen on, and at each stop asks for every record the quiet painting ahead would come to if you
// stayed long enough (the worst case; the painting itself is left out, it only takes time). Each vector
// record counts once: a browser keeps what it has fetched.
//   node scripts/portrait-load.js [realm …] [--woman]   (all six by default; a few run side by side; the hero a man, or a woman)
// Bytes are the files' own, before compression, and as gzip sends them.
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const { spawn } = require('node:child_process');
const { chromium } = require('@playwright/test');
const H = require('../tests/browser/helpers');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.CROWNLESS_SHOTS_PORT || 8141);
const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];

async function play(browser, realm) {
  const page = await browser.newPage({ viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, baseURL: `http://localhost:${PORT}` });
  const seen = new Set();
  page.on('request', (r) => {
    const m = /\/(art\/vectors\/.+\.json)/.exec(r.url());
    if (m) seen.add(m[1]);
  });
  const total = () => [...seen].reduce((n, f) => n + fs.statSync(path.join(ROOT, f)).size, 0);
  const steps = [];
  const quiet = async (name) => {
    await page.waitForFunction(() => !window.Crownless.loading.active(), null, { timeout: 30_000 });
    await H.game(page, (CL) => {
      for (const g of CL.ui.facesNeeded(CL.campaign)) for (const f of g.faces) CL.gfx.vectors.prepare(CL.gfx.portrait.plan(f.L, f.opts).parts);
    });
    await page.waitForTimeout(400); // the faces of the rows in view ask by themselves
    await page.waitForFunction(() => !window.Crownless.gfx.vectors.status().inflight, null, { timeout: 60_000 });
    steps.push([name, total()]);
  };
  const go = async (mode, name = mode) => {
    await H.game(page, (CL, m) => CL.ui.changeMode(m), mode);
    await quiet(name);
  };
  await H.open(page, { loading: true });
  await H.game(page, (CL) => {
    CL.loading.options.ahead = false;
  });
  await page.click('#primaryBtn');
  await H.waitMode(page, 'create');
  await H.game(page, (CL, [r, g]) => {
    CL.ui.setCreator({ name: 'Tester', gender: g, realm: r, strengths: {}, begin: 'full' });
    CL.game.plainStart = false;
  }, [realm, process.argv.includes('--woman') ? 'woman' : 'man']);
  await page.click('#primaryBtn');
  await H.villageMenu(page);
  await quiet('the village');
  for (const m of ['company', 'hero', 'journal', 'realm']) await go(m);
  // The first town: its people, a talk with each, and six soldiers hired.
  await H.game(page, (CL) => {
    const c = CL.campaign;
    const f = CL.content.table('settlements');
    c.world.location = Object.values(f).find((s) => s.ownerFaction === c.startRealm && CL.party.recruitsHere && (s.services || []).includes('recruit') && s.id !== c.world.location)?.id || c.world.location;
    c.gold = 5000;
    CL.ui.changeMode('settlement');
  });
  await quiet('the first town');
  await H.game(page, (CL) => {
    const here = CL.party.recruitsHere();
    for (let i = 0; i < 6; i++) CL.party.recruit(typeof here[i % here.length] === 'string' ? here[i % here.length] : here[i % here.length].id);
  });
  await go('company', 'six soldiers');
  const out = { realm, soldiers: await H.game(page, (CL) => CL.campaign.roster.length), place: await H.game(page, (CL) => CL.campaign.world.location), steps, files: [...seen].sort() };
  await page.close();
  return out;
}

async function main() {
  const realms = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const server = spawn(process.execPath, [path.join(ROOT, 'scripts/static-server.js'), String(PORT)], { stdio: 'ignore' });
  const browser = await chromium.launch();
  try {
    await new Promise((r) => setTimeout(r, 600));
    const list = realms.length ? realms : REALMS;
    const all = [];
    for (let i = 0; i < list.length; i += 3) all.push(...(await Promise.all(list.slice(i, i + 3).map((r) => play(browser, r)))));
    const mb = (n) => (n / 1e6).toFixed(2);
    for (const r of all) {
      const gz = r.files.reduce((n, f) => n + zlib.gzipSync(fs.readFileSync(path.join(ROOT, f))).length, 0);
      console.log(`${r.realm} (${r.place}, ${r.soldiers} soldiers): ${r.files.length} records, ${mb(r.steps.at(-1)[1])} MB, ${mb(gz)} MB compressed`);
      console.log(`  ${r.steps.map(([n, b]) => `${n} ${mb(b)}`).join(' · ')}`);
      if (process.argv.includes('--files')) console.log(`  ${r.files.map((f) => f.slice(12, -5)).join(' ')}`);
    }
  } finally {
    await browser.close();
    server.kill();
  }
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
