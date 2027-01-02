// P16-00 (D-P16g): Debug → Performance's suite in headless Chromium (Playwright, the browser tests' own),
// so the agent's numbers and the owner's phone report line up: the same scenes, the same report. A new
// game in Stonebridge, out to the map, then CL.perf.start(...) exactly as the Quick or Full button does.
//   node scripts/phone-suite.js [--suite quick|full] [--profiles desktop,phone4x] [--scenes map-fit,battle-open-40]
//        [--seconds 10] [--warm 3] [--art original] [--out <folder>] [--json]
// Writes each profile's text report (as Copy results gives) and JSON (as Download results) to --out
// (default test-results/phone-suite, git-ignored) and prints the text. Headless Chromium draws in
// software and phone4x slows the CPU 4×: comparative numbers, never the owner's phone (D-P16g).
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('@playwright/test');
const { PROFILES } = require('./bench-browser');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.CROWNLESS_BENCH_PORT || 8139);
const SETTINGS = { music: 0, sfx: 0, tips: false, fullscreen: false, mapSpeed: 'fast', battleSizeChosen: true, prepSkip: true, sharpness: 'balanced' };

/** One profile: a fresh game on the map, the suite, its report. */
async function one(browser, profile, { suite, scenes, seconds, warm, art }) {
  const { throttle, ...opts } = PROFILES[profile];
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  if (throttle) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: throttle });
  await page.addInitScript((settings) => {
    if (!sessionStorage.getItem('suite_ready')) {
      sessionStorage.setItem('suite_ready', '1');
      localStorage.clear();
      localStorage.setItem('crownless_settings', JSON.stringify(settings));
    }
  }, { ...SETTINGS, ...art });
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  const mode = (m, timeout = 60_000) => page.waitForFunction((x) => window.Crownless?.game?.mode === x, m, { timeout });
  await mode('title');
  await page.locator('#primaryBtn').click(); // New game
  await mode('create');
  await page.evaluate(() => window.Crownless.ui.setCreator({ name: 'Bench', gender: 'man', strengths: {}, begin: 'full' })); // P17-04: the last step
  await page.evaluate(() => (window.Crownless.game.plainStart = true));
  await page.locator('#primaryBtn').click(); // Begin
  await mode('settlement');
  await page.locator('#primaryBtn', { hasText: 'Leave' }).dispatchEvent('click'); // on the phone the Logs button covers it
  await mode('map');
  await page.waitForTimeout(1000);
  const started = await page.evaluate(({ suite, scenes, seconds, warm }) => {
    const CL = window.Crownless;
    window.__suiteReport = null;
    return CL.perf.start(suite, { scenes, seconds, warm, done: (r) => (window.__suiteReport = r) });
  }, { suite, scenes, seconds, warm });
  if (!started) throw new Error(`The suite did not start on ${profile}`);
  const n = await page.evaluate(({ suite, scenes }) => (scenes ? scenes.length : window.Crownless.perf.suiteScenes(suite).length), { suite, scenes });
  await page.waitForFunction(() => window.__suiteReport, null, { timeout: (n * ((seconds ?? 12) + (warm ?? 3) + 30) + 60) * 1000 * (throttle || 1), polling: 1000 });
  const report = await page.evaluate(() => window.__suiteReport);
  const text = await page.evaluate(() => window.Crownless.perf.text());
  report.profile = profile;
  await ctx.close();
  return { report, text: `[headless ${profile}]\n${text}` };
}

async function run({ suite = 'quick', profiles = ['desktop', 'phone4x'], scenes = null, seconds, warm, art = {}, out = path.join(ROOT, 'test-results', 'phone-suite') } = {}) {
  const server = spawn(process.execPath, [path.join(ROOT, 'scripts/static-server.js'), String(PORT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();
  const results = [];
  try {
    for (const profile of profiles) results.push(await one(browser, profile, { suite, scenes, seconds, warm, art }));
  } finally {
    await browser.close();
    server.kill();
  }
  if (out) {
    fs.mkdirSync(out, { recursive: true });
    const stamp = new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-');
    for (const r of results) {
      const base = path.join(out, `${stamp}-${suite}-${r.report.profile}`);
      fs.writeFileSync(`${base}.txt`, `${r.text}\n`);
      fs.writeFileSync(`${base}.json`, `${JSON.stringify(r.report, null, 2)}\n`);
    }
  }
  return results;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const opt = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const num = (name) => (opt(name) == null ? undefined : Number(opt(name)));
  run({
    suite: opt('--suite') || 'quick',
    profiles: opt('--profiles') ? opt('--profiles').split(',') : ['desktop', 'phone4x'],
    scenes: opt('--scenes') ? opt('--scenes').split(',') : null,
    seconds: num('--seconds'),
    warm: num('--warm'),
    art: opt('--art') === 'original' ? { artFigures: 'original', artSetting: 'original' } : {},
    out: opt('--out') ? path.resolve(opt('--out')) : undefined,
  }).then(
    (results) => {
      if (args.includes('--json')) return console.log(JSON.stringify(results.map((r) => r.report), null, 2));
      for (const r of results) console.log(`${r.text}\n`);
      console.log('Headless Chromium draws in software: compare builds on this machine; the phone is the real measure (D-P16g).');
    },
    (e) => {
      console.error(e);
      process.exitCode = 1;
    },
  );
}

module.exports = { run };
