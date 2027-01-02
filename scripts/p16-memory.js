// P16-01: how many bytes of pictures the art caches hold (js/art/kit.js BUDGET), scene by scene, over a long
// session: battles at several sizes, fields and zooms, the map, towns, and battles again.
//   node scripts/p16-memory.js [--profile phone|desktop|wide] [--sharpness balanced|sharp] [--art original]
//        [--free]   no budgets and no count limits: what each scene really uses
// `used`: the pictures a scene drew with (its working set); `held`: all kept after it; `let go` and `painted`
// during it. Estimates (width × height × 4), not the device's own count. Headless; no times are measured.
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('@playwright/test');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const opt = (name, or) => (args.includes(name) ? args[args.indexOf(name) + 1] : or);
const PORT = Number(process.env.CROWNLESS_BENCH_PORT || 8139);
const SIZES = {
  phone: { viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
  wide: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 },
};
const SCENES = ['battle-open-40', 'battle-small-40', 'battle-mounted-40', 'battle-open-200', 'siege-60', 'map-fit', 'map-2.4', 'map-7', 'town-walk', 'battle-forest-40', 'battle-village-40', 'battle-zoom-0.75', 'battle-zoom-1.5', 'map-4.2-pan', 'map-parties-200', 'town-walk', 'battle-small-40', 'map-2.4', 'town-walk', 'map-2.4'];

async function main() {
  const server = spawn(process.execPath, [path.join(ROOT, 'scripts/static-server.js'), String(PORT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext(SIZES[opt('--profile', 'phone')])).newPage();
    const art = opt('--art') === 'original' ? { artFigures: 'original', artSetting: 'original' } : {};
    await page.addInitScript((s) => localStorage.setItem('crownless_settings', JSON.stringify(s)), { music: 0, sfx: 0, tips: false, fullscreen: false, battleSizeChosen: true, prepSkip: true, sharpness: opt('--sharpness', 'balanced'), ...art });
    await page.goto(`http://127.0.0.1:${PORT}/index.html`);
    const mode = (m) => page.waitForFunction((x) => window.Crownless?.game?.mode === x, m, { timeout: 60_000 });
    await mode('title');
    await page.locator('#primaryBtn').click();
    await mode('create');
    await page.evaluate(() => window.Crownless.ui.setCreator({ name: 'Bench', gender: 'man', strengths: {}, begin: 'full' })); // P17-04: the last step
    await page.evaluate(() => (window.Crownless.game.plainStart = true));
    await page.locator('#primaryBtn').click();
    await mode('settlement');
    await page.locator('#primaryBtn', { hasText: 'Leave' }).dispatchEvent('click');
    await mode('map');
    if (args.includes('--free'))
      await page.evaluate(() => {
        const G = window.Crownless.gfx;
        for (const k of Object.keys(G.BUDGET)) G.BUDGET[k] = Infinity;
        const { pool } = G;
        for (const n of ['shared', 'battle', 'field-pieces', 'heads', 'field-ground', 'map-layers']) {
          const p = pool(n);
          const { set } = p;
          p.set = (id, c) => set(id, c);
        }
      });
    const names = ['shared', 'battle', 'field-pieces', 'heads', 'field-ground', 'map-layers'];
    console.log(`${opt('--profile', 'phone')} · ${opt('--sharpness', 'balanced')}${args.includes('--free') ? ' · no limits' : ''} · MB used/held by pool`);
    console.log(['scene'.padEnd(18), ...names.map((n) => n.padEnd(13)), 'used', 'held', 'let go', 'painted', 'map tiles+base'].join(' | '));
    let peak = 0;
    for (const id of SCENES) {
      const r = await page.evaluate(
        async ({ id, names }) => {
          const CL = window.Crownless;
          const G = CL.gfx;
          const mark = Math.max(0, ...names.flatMap((n) => [...G.pool(n).entries.values()].map((e) => e.at)));
          G.cacheStats(true);
          await new Promise((done) => CL.perf.start(id, { warm: 0.5, seconds: 1.5, done }));
          const s = G.cacheStats();
          const pools = names.map((n) => [[...G.pool(n).entries.values()].filter((e) => e.at > mark).reduce((a, e) => a + e.bytes, 0), G.pool(n).bytes]);
          const l = G.mapLandscape?.stats?.();
          return { pools, held: s.bytes, peak: s.peakBytes, gone: Object.values(s.byPool).reduce((a, p) => a + p.evictions, 0), painted: s.misses, land: l ? (l.cachedPixels + G.mapLandscape.fixedPixels()) * 4 : 0 };
        },
        { id, names },
      );
      const mb = (b) => (b / 1048576).toFixed(1);
      peak = Math.max(peak, r.peak);
      console.log([id.padEnd(18), ...r.pools.map(([u, h]) => `${mb(u)}/${mb(h)}`.padEnd(13)), mb(r.pools.reduce((a, [u]) => a + u, 0)), mb(r.held), r.gone, r.painted, mb(r.land)].join(' | '));
    }
    console.log(`peak held ${(peak / 1048576).toFixed(1)} MB`);
  } finally {
    await browser.close();
    server.kill();
  }
}

main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
