// P16-00: frozen-time art references for Phase 16 (D-P16d). The real game in headless Chromium, the main
// loop stopped, battles stepped a fixed number of frames with a seeded Math.random, and every frame drawn
// with the clock frozen: the same build gives the same pixels, so a later task (heads P16-02, field ground
// P16-05, the map P16-06) captures its parent and its candidate and diffs them. Not a test: PNGs go to
// docs/graphics-demo/p16/<label>/<profile>/ (git-ignored, as the graphics demo's).
//   node scripts/p16-capture.js <label> [--scenes heads-40,mounted,...] [--profiles desktop,phone]
//     --zoomed: a map scene is reached by zooming, frame by frame as the game does, then left at rest (P16-07)
//     --places original, --figures original: the older looks; --root <dir>: another checkout's game (its parent, say)
//     --off figures.keptHeads,map.smallTiles: with those of Debug → Performance's switches off (P16-T)
//   node scripts/p16-capture.js --compare <labelA> <labelB>    pixel differences, scene by scene, and diff images
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('@playwright/test');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'graphics-demo', 'p16');
const PORT = Number(process.env.CROWNLESS_SHOTS_PORT || 8141);
const PROFILES = {
  desktop: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};
const SETTINGS = { music: 0, sfx: 0, tips: false, fullscreen: false, battleSizeChosen: true, prepSkip: true, sharpness: 'balanced' };
const FROZEN = 123456.789; // the clock every capture is drawn at (ms)

/**
 * Each scene: how to set it up in the page (from the map, the loop stopped), and how many 1/60 s battle
 * steps before the picture. Battles use Debug → Performance's fields (js/perf.js LAND) and its seeds.
 */
const SCENES = {
  'heads-40': { battle: { size: 40, land: 'open', zoom: 1.5 }, steps: 240 },
  mounted: { battle: { size: 40, land: 'open', zoom: 1.5, mounted: true }, steps: 240 },
  'field-open': { battle: { size: 40, land: 'open' }, steps: 30 },
  'field-forest': { battle: { size: 40, land: 'forest' }, steps: 30 },
  'field-small': { battle: { size: 40, land: 'open', small: true }, steps: 300 },
  'battle-200': { battle: { size: 200, land: 'open' }, steps: 600 },
  siege: { battle: { size: 60, siege: true }, steps: 120 },
  'map-fit': { map: 'fit' },
  'map-2.4': { map: 2.4 },
  'map-7': { map: 7 },
  town: { town: 'stonebridge' },
  // P16-06: (after the rest, whose places give their seeds) other lands (mountains, marsh, coast, rivers) at the zooms between.
  'map-1.6-fells': { map: 1.6, at: [279, 20] },
  'map-2.4-coast': { map: 2.4, at: [177, 185] },
  'map-4.2-fells': { map: 4.2, at: [100, 13] },
  'map-4.2': { map: 4.2 },
  'map-7-coast': { map: 7, at: [48, 190] },
  'map-7-river': { map: 7, at: [110.5, 95] },
  'map-7-fells': { map: 7, at: [279, 12] },
};

async function shoot(browser, profile, label, names, { zoomed = false, places = null, figures = null, off = [] } = {}) {
  const ctx = await browser.newContext(PROFILES[profile]);
  const page = await ctx.newPage();
  await page.addInitScript((settings) => {
    // The new game itself from a fixed seed (its world, its parties' sizes), so every capture starts the same.
    let s = 1600 >>> 0;
    Math.random = () => {
      s = (s + 0x6d2b79f5) >>> 0;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    if (!sessionStorage.getItem('cap_ready')) {
      sessionStorage.setItem('cap_ready', '1');
      localStorage.clear();
      localStorage.setItem('crownless_settings', JSON.stringify(settings));
    }
  }, { ...SETTINGS, ...(places && { artSetting: places }), ...(figures && { artFigures: figures }) });
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  const mode = (m) => page.waitForFunction((x) => window.Crownless?.game?.mode === x, m, { timeout: 60_000 });
  await mode('title');
  await page.evaluate(() => (window.Crownless.autoresolve.newSeed = () => 1600)); // the world's own random stream, fixed too
  await page.locator('#primaryBtn').click();
  await mode('create');
  await page.evaluate(() => window.Crownless.ui.setCreator({ name: 'Capture', gender: 'man', strengths: {}, begin: 'full' })); // P17-04: the last step
  await page.evaluate(() => (window.Crownless.game.plainStart = true));
  await page.locator('#primaryBtn').click();
  await mode('settlement');
  await page.locator('#primaryBtn', { hasText: 'Leave' }).dispatchEvent('click'); // on the phone the Logs button covers it
  await mode('map');
  await page.waitForTimeout(1500);
  const missing = await page.evaluate((ids) => {
    const found = window.Crownless.perf.SWITCHES.filter((w) => ids.includes(w.id));
    for (const w of found) w.set(false);
    return ids.filter((id) => !found.some((w) => w.id === id));
  }, off);
  if (missing.length) throw new Error(`No such switch: ${missing.join(', ')}`);
  // Stop the main loop (it asks for its next frame each time) and freeze the clock for drawing.
  const snap = await page.evaluate(() => {
    window.requestAnimationFrame = () => 0;
    return JSON.stringify(window.Crownless.campaign);
  });
  await page.waitForTimeout(300);
  const dir = path.join(OUT, label, profile);
  fs.mkdirSync(dir, { recursive: true });
  for (const name of names) {
    const sc = SCENES[name];
    const data = await page.evaluate(
      async ({ sc, snap, frozen, seed, zoomed }) => {
        const CL = window.Crownless;
        const realNow = performance.now.bind(performance);
        let s = seed >>> 0;
        Math.random = () => {
          s = (s + 0x6d2b79f5) >>> 0;
          let t = s;
          t = Math.imul(t ^ (t >>> 15), t | 1);
          t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
        const c = CL.campaign;
        const back = JSON.parse(snap);
        for (const k of Object.keys(c)) delete c[k];
        Object.assign(c, back);
        const g = CL.game;
        if (sc.battle) {
          const b = sc.battle;
          if (b.mounted) {
            c.equipment.horse = 'rouncey';
            c.character.skills.riding = Math.max(4, c.character.skills.riding || 0);
          }
          g.siteId = null;
          g.partyId = null;
          CL.combat.setActiveCap(b.size);
          let enc = CL.debugTools.benchDef(b.size, b.siege ? { scenario: 'siege' } : {});
          if (!b.siege) {
            const [x, y, f] = CL.perf.LAND[b.land];
            enc = { ...enc, mapDef: CL.arena.fromSite(CL.site.at(x, y, f), 5, b.size, { small: Boolean(b.small) }) };
          }
          CL.combat.startBattle(enc);
          g.godMode = true;
          g.hold = {};
          g.joystick = { x: 0, y: 0 };
          for (const grp of ['infantry', 'archer', 'cavalry']) g.orders[grp] = 'follow';
          if (b.zoom) CL.camera.setZoom(g, b.zoom);
          // The simulation's own clock is dt; the drawing reads performance.now, frozen per step for repeatability.
          for (let i = 0; i < sc.steps; i++) {
            performance.now = () => frozen - (sc.steps - i) * 16.667;
            CL.combat.update(1 / 60);
          }
        } else if (sc.map != null) {
          if (g.mode !== 'map') CL.ui.changeMode('map');
          const V = CL.mapView;
          const town = CL.content.get('settlements', 'stonebridge'); // a town, its roads and parties in view
          Object.assign(V.state, { following: false, zoom: sc.map === 'fit' ? V.fitZoom() : sc.map, cx: sc.at ? sc.at[0] : town.mapX + 4, cy: sc.at ? sc.at[1] : town.mapY + 2 });
          V.clamp();
          if (zoomed) {
            const at = { ...V.state };
            const L = CL.gfx.mapLandscape;
            const frame = (z) => {
              Object.assign(V.state, at, { zoom: z });
              V.clamp();
              CL.render.draw();
              if (CL.gfx.worldmap.variantOf() === 'weathered') L.idle('map', 4, CL.render.backingScale(), 1000 / 60);
            };
            const from = at.zoom > 2 ? V.fitZoom() : 7;
            for (let i = 0; i < 40; i++) frame(from * (at.zoom / from) ** (i / 40));
            for (let i = 0; i < 150; i++) frame(at.zoom);
            performance.now = () => frozen;
            CL.render.draw(); // one live frame, as the player sees it at rest: nothing is finished for the picture
            const url = document.querySelector('#game').toDataURL('image/png');
            performance.now = realNow;
            return url;
          }
        } else if (sc.town) {
          c.day = Math.floor(c.day) + 13 / 24;
          c.world.location = sc.town;
          CL.town.enter(sc.town);
        }
        performance.now = () => frozen;
        CL.render.draw(); // the first draw fills the caches (tiles, bakes) ...
        CL.render.draw(); // ... the second is the picture, all of it from the same frozen moment
        const url = document.querySelector('#game').toDataURL('image/png');
        performance.now = realNow;
        if (g.mode === 'battle') {
          g.practice = null;
          g.mode = 'result';
        }
        return url;
      },
      { sc, snap, frozen: FROZEN, seed: 16000 + Object.keys(SCENES).indexOf(name), zoomed },
    );
    fs.writeFileSync(path.join(dir, `${name}.png`), Buffer.from(data.split(',')[1], 'base64'));
    console.log(`${label}/${profile}/${name}.png`);
  }
  await ctx.close();
}

/** Pixel differences of two labels' captures, drawn in a page (no image library), with diff PNGs. */
async function compare(browser, a, b) {
  const page = await (await browser.newContext()).newPage();
  const rows = [];
  for (const profile of Object.keys(PROFILES)) {
    const da = path.join(OUT, a, profile);
    if (!fs.existsSync(da)) continue;
    for (const file of fs.readdirSync(da).filter((f) => f.endsWith('.png'))) {
      const pb = path.join(OUT, b, profile, file);
      if (!fs.existsSync(pb)) {
        rows.push({ profile, scene: file, result: `missing in ${b}` });
        continue;
      }
      const url = (p) => `data:image/png;base64,${fs.readFileSync(p).toString('base64')}`;
      const r = await page.evaluate(
        async ({ ua, ub }) => {
          const load = (u) =>
            new Promise((ok) => {
              const im = new Image();
              im.onload = () => ok(im);
              im.src = u;
            });
          const [ia, ib] = await Promise.all([load(ua), load(ub)]);
          if (ia.width !== ib.width || ia.height !== ib.height) return { size: `${ia.width}×${ia.height} vs ${ib.width}×${ib.height}` };
          const px = (im) => {
            const cv = document.createElement('canvas');
            cv.width = im.width;
            cv.height = im.height;
            const cx = cv.getContext('2d');
            cx.drawImage(im, 0, 0);
            return cx.getImageData(0, 0, im.width, im.height);
          };
          const [pa, pb] = [px(ia), px(ib)];
          const out = new ImageData(ia.width, ia.height);
          let n = 0;
          let max = 0;
          let [x0, y0, x1, y1] = [Infinity, Infinity, -1, -1];
          for (let i = 0; i < pa.data.length; i += 4) {
            const d = Math.max(Math.abs(pa.data[i] - pb.data[i]), Math.abs(pa.data[i + 1] - pb.data[i + 1]), Math.abs(pa.data[i + 2] - pb.data[i + 2]), Math.abs(pa.data[i + 3] - pb.data[i + 3]));
            const g = pa.data[i] * 0.3 + pa.data[i + 1] * 0.59 + pa.data[i + 2] * 0.11;
            out.data[i] = d ? 255 : g * 0.35;
            out.data[i + 1] = d ? 40 : g * 0.35;
            out.data[i + 2] = d ? 40 : g * 0.35;
            out.data[i + 3] = 255;
            if (!d) continue;
            n++;
            max = Math.max(max, d);
            const p = i / 4;
            const x = p % ia.width;
            const y = Math.floor(p / ia.width);
            [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
          }
          const cv = document.createElement('canvas');
          cv.width = ia.width;
          cv.height = ia.height;
          cv.getContext('2d').putImageData(out, 0, 0);
          return { differing: n, of: ia.width * ia.height, maxDelta: max, box: n ? `${x0},${y0}–${x1},${y1}` : null, diff: n ? cv.toDataURL('image/png') : null };
        },
        { ua: url(path.join(da, file)), ub: url(pb) },
      );
      if (r.diff) {
        const dd = path.join(OUT, `diff-${a}-vs-${b}`, profile);
        fs.mkdirSync(dd, { recursive: true });
        fs.writeFileSync(path.join(dd, file), Buffer.from(r.diff.split(',')[1], 'base64'));
      }
      rows.push({ profile, scene: file.replace('.png', ''), result: r.size || (r.differing ? `${r.differing} px differ (max ${r.maxDelta}), box ${r.box}` : 'identical') });
    }
  }
  return rows;
}

async function main() {
  const args = process.argv.slice(2);
  const opt = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const server = spawn(process.execPath, [path.join(opt('--root') || ROOT, 'scripts/static-server.js'), String(PORT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();
  try {
    if (args[0] === '--compare') {
      console.table(await compare(browser, args[1], args[2]));
      return;
    }
    const label = args[0];
    if (!label || label.startsWith('--')) throw new Error('Give a label: node scripts/p16-capture.js <label>');
    const names = opt('--scenes') ? opt('--scenes').split(',') : Object.keys(SCENES);
    const profiles = opt('--profiles') ? opt('--profiles').split(',') : Object.keys(PROFILES);
    for (const p of profiles) await shoot(browser, p, label, names, { zoomed: args.includes('--zoomed'), places: opt('--places'), figures: opt('--figures'), off: opt('--off')?.split(',') || [] });
  } finally {
    await browser.close();
    server.kill();
  }
}

if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });

module.exports = { SCENES, PROFILES };
