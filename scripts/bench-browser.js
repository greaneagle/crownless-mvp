// P11-00: Debug → Battle benchmark in headless Chromium (Playwright, the browser tests' own), for each
// Sharpness on the desktop and the phone profile, so drawing is measured too (scripts/bench-battle.js
// measures the simulation alone). Headless Chromium draws in software: the numbers compare builds on
// this machine; the owner's phone (Debug → Battle benchmark there) is the real measure.
//   node scripts/bench-browser.js [seconds=15] [--sizes 40,100,200] [--sharpness sharp,balanced,fast]
//        [--profiles desktop,phone] [--scenarios mixed,realms,mounted,archer,cavalry,archers,siege] [--zoom 1,0.75] [--json]
// P11-12a: the original P11-12's scenarios (js/debug.js SCENARIOS) at each battle zoom.
// P14-00: `--profiles phone4x` (the phone with its CPU slowed 4×), and the other surfaces:
//   node scripts/bench-browser.js [seconds=10] --surfaces [town,town-hrothgard,map-fit,map-2.4,party] [--profiles desktop,phone4x] [--json]
// P14-02: `--art original` measures in Settings → Art's Original (painted and weathered by default).
// P15-00: field surfaces `field-<map>@<size>` (a named battle map, or `field-assault@<size>`; P15-02: `field-land-<spot>@<size>`; P15-T: `field-land-small-<spot>@<size>`,
// a field from the land at forest, edge, river, hills, marsh or open): the fight at that size,
//   and `fieldMs`, the same view drawn with only the hero on it (the field's own cost).
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('@playwright/test');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.CROWNLESS_BENCH_PORT || 8139);
const PROFILES = {
  desktop: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  // P14-00: the phone with its CPU slowed 4× (Chrome's own throttling), a rough stand-in for a mid phone.
  phone4x: { viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, throttle: 4 },
};

/** A page in a profile's context, its CPU slowed if the profile says so. */
async function profilePage(browser, profile) {
  const { throttle, ...opts } = PROFILES[profile];
  const ctx = await browser.newContext(opts);
  const page = await ctx.newPage();
  if (throttle) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: throttle });
  return { ctx, page };
}
const SETTINGS = { music: 0, sfx: 0, tips: false, fullscreen: false, mapSpeed: 'fast', battleSizeChosen: true, prepSkip: true };
/** P14-02: `--art original` measures Settings → Art's Original (Figures and Places); the device defaults otherwise. */
const ART = {};

async function waitMode(page, mode, timeout = 30_000) {
  await page.waitForFunction((m) => window.Crownless?.game?.mode === m, mode, { timeout });
}

/** One profile and Sharpness: a new game, then the benchmark at the sizes. */
async function one(browser, profile, sharpness, sizes, seconds, scenario = 'mixed', zoom = 1) {
  const { ctx, page } = await profilePage(browser, profile);
  await page.addInitScript((settings) => {
    if (!sessionStorage.getItem('bench_ready')) {
      sessionStorage.setItem('bench_ready', '1');
      localStorage.clear();
      localStorage.setItem('crownless_settings', JSON.stringify(settings));
    }
  }, { ...SETTINGS, ...ART, sharpness });
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await waitMode(page, 'title');
  await page.locator('#primaryBtn').click(); // New game
  await waitMode(page, 'create');
  await page.evaluate(() => window.Crownless.ui.setCreator({ name: 'Bench', gender: 'man', strengths: {}, begin: 'full' })); // P17-04: the last step
  await page.evaluate(() => (window.Crownless.game.plainStart = true));
  await page.locator('#primaryBtn').click(); // Begin
  await waitMode(page, 'settlement');
  await page.locator('#primaryBtn', { hasText: 'Leave' }).click();
  await waitMode(page, 'map');
  await page.evaluate(({ sizes, seconds, scenario, zoom }) => {
    const CL = window.Crownless;
    Object.assign(CL.debugTools.BENCH, { sizes, seconds, scenario, zoom });
    CL.debugTools.benchmark();
  }, { sizes, seconds, scenario, zoom });
  await waitMode(page, 'result', (seconds + 30) * sizes.length * 1000);
  const rows = await page.evaluate(() => window.Crownless.game.result.practice.rows);
  await ctx.close();
  return rows.map((r) => ({ profile, sharpness, scenario, zoom, ...r }));
}

/**
 * P14-00: the other surfaces the painted look will touch. A fresh game in Stonebridge's menu, then:
 *   town      Stonebridge's streets by day, standing still (its people walk)
 *   town-hrothgard   the same in Hrothgard (any walkable place: town-oakford is a village's green, P17-05)
 *   map-fit, map-2.4   the world map at the fit zoom and the closest
 *   party     the time to open Party (the sheet) with 40 soldiers: cold (the first time) and warm
 * Frame times come from the browser's own frames; `draw ms` times CL.render.draw alone.
 */
const SURFACES = ['town', 'town-hrothgard', 'map-fit', 'map-2.4', 'party'];
async function surface(browser, profile, name, seconds) {
  const { ctx, page } = await profilePage(browser, profile);
  await page.addInitScript((settings) => {
    localStorage.clear();
    localStorage.setItem('crownless_settings', JSON.stringify(settings));
    if (settings.bake) localStorage.setItem('crownless_bench_bake', '1');
  }, { ...SETTINGS, ...ART, sharpness: 'balanced', bake: process.argv.includes('--bake') });
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await waitMode(page, 'title');
  await page.locator('#primaryBtn').click();
  await waitMode(page, 'create');
  await page.evaluate(() => window.Crownless.ui.setCreator({ name: 'Bench', gender: 'man', strengths: {}, begin: 'full' })); // P17-04: the last step
  await page.evaluate(() => (window.Crownless.game.plainStart = true));
  await page.locator('#primaryBtn').click();
  await waitMode(page, 'settlement');
  let row;
  if (name === 'party') {
    row = await page.evaluate(async () => {
      const CL = window.Crownless;
      const troops = ['footman', 'hunter', 'levy', 'spearman', 'guard', 'longbowman', 'rider', 'militia'].filter((t) => CL.content.troop(t));
      for (let i = 0; i < 40; i++) CL.save.addSoldier(CL.campaign, troops[i % troops.length]);
      CL.ui.refreshRoster();
      const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const open = async () => {
        const t0 = performance.now();
        CL.ui.openSheet();
        await frame();
        const ms = performance.now() - t0;
        if (CL.game.mode !== 'character') throw new Error(`Party opened ${CL.game.mode}`);
        document.querySelector('#primaryBtn').click(); // Back
        await frame();
        return Math.round(ms);
      };
      const cold = await open();
      const warm = [await open(), await open(), await open()].sort((a, b) => a - b)[1];
      return { soldiers: CL.campaign.roster.length, coldMs: cold, warmMs: warm, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 2 ** 20) : null };
    });
  } else {
    await page.evaluate((name) => {
      const CL = window.Crownless;
      const c = CL.campaign;
      if (name.startsWith('field-')) {
        // P15-00: a fight on one named field (`field-<map>@<size>`, or `field-assault@<size>`), the company charging.
        const [id, n] = name.slice(6).split('@');
        const size = Number(n) || 40;
        CL.ui.changeMode('map');
        CL.combat.setActiveCap(size);
        if (localStorage.getItem('crownless_bench_bake')) CL.tuning.set('field.bakeGround', true); // P15-04: `--bake`, the ground from baked tiles
        const LAND = { forest: [70, 80, 0], edge: [88.6, 76, 0], river: [110.5, 95, 0], hills: [25, 15, 0], marsh: [20, 158, 0], open: [160, 20, 0], fort: [90, 80, -Math.PI / 2], village: [105, 72.5, Math.PI / 2] }; // P15-02: `field-land-<spot>@<size>`
        if (id === 'assault') CL.combat.startBattle(CL.assault.practice(size, 'attack'));
        else if (id.startsWith('land-')) {
          const small = id.startsWith('land-small-'); // P15-T: `field-land-small-<spot>@<size>`, the one-screen field
          const [x, y, f] = LAND[id.slice(small ? 11 : 5)];
          CL.combat.startBattle({ ...CL.debugTools.benchDef(size, { reserve: 0 }), mapDef: CL.arena.fromSite(CL.site.at(x, y, f), 5, size, { small }) });
        } else {
          const m = CL.content.get('battle_maps', id);
          CL.combat.startBattle({ ...CL.debugTools.benchDef(size, { reserve: 0 }), mapDef: m.generate ? CL.arena.build(m, size) : m });
        }
        CL.game.godMode = true;
        for (const grp of ['infantry', 'archer', 'cavalry']) CL.game.orders[grp] = 'charge';
      } else if (name.startsWith('town')) {
        const id = name === 'town' ? 'stonebridge' : name.slice(5);
        c.day = Math.floor(c.day) + 13 / 24;
        c.world.location = id;
        CL.town.enter(id);
      } else {
        CL.ui.changeMode('map');
        CL.mapView.setZoom(name === 'map-fit' ? CL.mapView.fitZoom() : Number(name.slice(4)));
      }
    }, name);
    await page.waitForTimeout(1500); // first draws and stamps out of the way
    row = await page.evaluate(async (seconds) => {
      const CL = window.Crownless;
      const draw = CL.render.draw;
      const update = CL.combat.update;
      const q = (a, p) => {
        const s = [...a].sort((x, y) => x - y);
        return Math.round(s[Math.min(s.length - 1, Math.floor(p * s.length))] * 10) / 10;
      };
      const mean = (a) => Math.round((a.reduce((s, x) => s + x, 0) / Math.max(1, a.length)) * 100) / 100;
      const draws = [];
      const frames = [];
      let live;
      try {
        CL.render.draw = (...a) => {
          const t = performance.now();
          const r = draw(...a);
          draws.push(performance.now() - t);
          return r;
        };
        let last = performance.now();
        let began = null; // the first frame's time: fps counts whole frames from there
        const end = last + seconds * 1000;
        await new Promise((done) => {
          const tick = (t) => {
            if (began == null) began = t;
            else frames.push(t - last);
            last = t;
            if (t < end) requestAnimationFrame(tick);
            else done();
          };
          requestAnimationFrame(tick);
        });
        // P16-00: the live statistics first, from the real elapsed time, before anything else draws.
        const elapsed = Math.max(0.001, (last - began) / 1000);
        live = { mode: CL.game.mode, fps: Math.round((frames.length / elapsed) * 10) / 10, drawMs: mean(draws), drawP95: q(draws, 0.95), frameP50: q(frames, 0.5), frameP95: q(frames, 0.95), frameP99: q(frames, 0.99), over16: frames.filter((f) => f > 16.7).length, over33: frames.filter((f) => f > 33).length, heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 2 ** 20) : null };
        // P15-00: in a fight, the same view drawn again with only the hero on it: the field's own cost
        // (ground, obstacles, decor, siegeworks), without the soldiers. P16-00: the scene frozen while it
        // is sampled (no simulation, and the main loop draws nothing), so only these samples are timed.
        const fieldMs = [];
        const g = CL.game;
        if (g.mode === 'battle') {
          CL.combat.update = () => {};
          CL.render.draw = () => {};
          for (let i = 0; i < 60; i++) {
            const keep = [g.allies, g.enemies, g.arrows, g.effects];
            Object.assign(g, { allies: [], enemies: [], arrows: [], effects: [] });
            try {
              const t = performance.now();
              draw();
              fieldMs.push(performance.now() - t);
            } finally {
              [g.allies, g.enemies, g.arrows, g.effects] = keep;
            }
            await new Promise((r) => requestAnimationFrame(r));
          }
        }
        live.fieldMs = fieldMs.length ? mean(fieldMs) : null;
      } finally {
        CL.render.draw = draw;
        CL.combat.update = update;
      }
      const { mode, ...rest } = live;
      return { mode, fieldMs: rest.fieldMs, ...rest };
    }, seconds);
  }
  await ctx.close();
  return { surface: name, profile, ...row };
}

async function runSurfaces({ seconds = 10, surfaces = SURFACES, profiles = ['desktop', 'phone4x'] } = {}) {
  const server = spawn(process.execPath, [path.join(ROOT, 'scripts/static-server.js'), String(PORT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();
  const out = [];
  try {
    for (const profile of profiles) for (const s of surfaces) out.push(await surface(browser, profile, s, seconds));
  } finally {
    await browser.close();
    server.kill();
  }
  return out;
}

async function run({ seconds = 15, sizes = [40, 100, 200], sharpness = ['sharp', 'balanced', 'fast'], profiles = ['desktop', 'phone'], scenarios = ['mixed'], zooms = [1] } = {}) {
  const server = spawn(process.execPath, [path.join(ROOT, 'scripts/static-server.js'), String(PORT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();
  const out = [];
  try {
    for (const scenario of scenarios) for (const zoom of zooms) for (const profile of profiles) for (const s of sharpness) out.push(...(await one(browser, profile, s, sizes, seconds, scenario, zoom)));
  } finally {
    await browser.close();
    server.kill();
  }
  return out;
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const opt = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const seconds = Number(args.find((a, i) => /^\d+$/.test(a) && !String(args[i - 1]).startsWith('--')) ?? 15);
  const sizes = opt('--sizes') ? opt('--sizes').split(',').map(Number) : [40, 100, 200];
  const sharpness = opt('--sharpness') ? opt('--sharpness').split(',') : ['sharp', 'balanced', 'fast'];
  const profiles = opt('--profiles') ? opt('--profiles').split(',') : ['desktop', 'phone'];
  const scenarios = opt('--scenarios') ? opt('--scenarios').split(',') : ['mixed'];
  const zooms = opt('--zoom') ? opt('--zoom').split(',').map(Number) : [1];
  if (opt('--art') === 'original') Object.assign(ART, { artFigures: 'original', artSetting: 'original' });
  if (args.includes('--surfaces')) {
    const list = opt('--surfaces') && !opt('--surfaces').startsWith('--') ? opt('--surfaces').split(',') : SURFACES;
    runSurfaces({ seconds: Number(args.find((a, i) => /^\d+$/.test(a) && !String(args[i - 1]).startsWith('--')) ?? 10), surfaces: list, profiles: opt('--profiles') ? profiles : ['desktop', 'phone4x'] }).then((rows) => {
      if (args.includes('--json')) return console.log(JSON.stringify(rows, null, 2));
      console.table(rows);
      console.log('Headless Chromium draws in software: compare builds on this machine; the phone is the real measure.');
    });
  } else run({ seconds, sizes, sharpness, profiles, scenarios, zooms }).then((rows) => {
    if (args.includes('--json')) return console.log(JSON.stringify(rows, null, 2));
    console.table(rows.map((r) => ({ scene: r.scenario, zoom: r.zoom, profile: r.profile, sharp: r.sharpness, size: r.cap, fps: r.fps, 'sim ms': r.simMs, 'draw ms': r.drawMs, p50: r.frameP50, p95: r.frameP95, p99: r.frameP99, '>16.7': r.over16, '>33': r.over33, 'sim p95': r.simP95, 'draw p95': r.drawP95, cache: r.cacheEntries, 'hit %': r.cacheHitRate == null ? null : Math.round(r.cacheHitRate * 100), looks: r.looks, 'heap MB': r.heapMB })));
    console.log('Headless Chromium draws in software: compare builds on this machine; the phone is the real measure.');
  });
}

module.exports = { run, PROFILES };
