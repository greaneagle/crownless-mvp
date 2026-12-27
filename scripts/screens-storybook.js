// P11-12 (D-P11m): the storybook overhaul's before-and-after screenshots of the real game, in headless
// Chromium (Playwright, the browser tests' own), for review beside the references. Not a test: it writes
// PNGs to docs/graphics-demo/p11-12/<label>/ (git-ignored, as the graphics demo's), at 960×540 and as a
// landscape phone (812×375, device scale 3).
//   node scripts/screens-storybook.js <label> [--scenes stonebridge-day,battle-40,…] [--profiles desktop,phone]
//        [--phase p14]   (P14-00: the folder under docs/graphics-demo/, p11-12 by default)
//        [--art original]  (P14-02: Settings → Art, both Figures and Places; painted and weathered by default)
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { chromium } = require('@playwright/test');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.CROWNLESS_SHOTS_PORT || 8141);
const PROFILES = {
  desktop: { viewport: { width: 960, height: 540 }, deviceScaleFactor: 1 },
  hires: { viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 }, // for close review
  phone: { viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};
const SETTINGS = { music: 0, sfx: 0, tips: false, fullscreen: false, battleSizeChosen: true, prepSkip: true, sharpness: 'sharp' };
/** P14-02: the art setting the shots are taken in (`--art`): the device defaults unless asked. */
const ART = {};

/** Each scene: get there from a fresh game in Stonebridge's menu, then wait a moment. */
const SCENES = {
  'stonebridge-day': (CL) => town(CL, 'stonebridge', 13),
  'stonebridge-dusk': (CL) => town(CL, 'stonebridge', 19),
  'stonebridge-night': (CL) => town(CL, 'stonebridge', 23),
  'stonebridge-talk': (CL) => {
    town(CL, 'stonebridge', 13);
    const n = CL.game.town.npcs.find((x) => x.id === 'innkeeper');
    Object.assign(CL.game.town.hero, { x: n.x + 30, y: n.y + 10, face: 'left' });
  },
  'stonebridge-dialogue': (CL) => {
    town(CL, 'stonebridge', 13);
    CL.town.open(CL.game.town.npcs.find((x) => x.id === 'innkeeper'));
  },
  'eastwatch-day': (CL) => town(CL, 'eastwatch', 13),
  'hrothgard-day': (CL) => town(CL, 'hrothgard', 13),
  'battle-40': (CL) => battle(CL, 40),
  'battle-200': (CL) => battle(CL, 200),
  'battle-mounted': (CL) => {
    Object.assign(CL.campaign.equipment, { horse: 'rouncey' });
    CL.campaign.character.skills.riding = 4; // the Rouncey's (P12-09)
    battle(CL, 40);
  },
  'battle-archer': (CL) => {
    Object.assign(CL.campaign.equipment, { weapon: 'short_bow', offhand: null });
    battle(CL, 40);
  },
  'siege-60': (CL) => {
    CL.combat.setActiveCap(60);
    CL.combat.startBattle(CL.assault.practice(60, 'attack'));
    CL.game.godMode = true;
  },
  map: (CL) => CL.ui.changeMode('map'),
  party: () => document.querySelector('#partyBtn')?.click(),
  gallery: () => gallery([]),
  'gallery-east': () => gallery(['ArrowRight']),
  'gallery-back': () => gallery(['ArrowRight', 'ArrowRight']),
  'gallery-west': () => gallery(['ArrowLeft']),
  'gallery-attack': () => gallery(['ArrowRight', 'Space', 'Space']),
  'gallery-mounted': () => gallery(['Tab', 'ArrowRight', 'Space', 'Space']),
};

// P11-12c: every walkable town by day and night, and every battlefield with a fight on it.
for (const id of ['vessara', 'merrow', 'gullhaven', 'harrowgate', 'calder']) SCENES[`${id}-day`] = new Function('CL', `town(CL, '${id}', 13)`);
for (const id of ['stonebridge', 'eastwatch', 'hrothgard', 'vessara', 'merrow', 'gullhaven', 'harrowgate', 'calder']) SCENES[`${id}-night`] = new Function('CL', `town(CL, '${id}', 23)`);
for (const id of ['grass_field', 'forest_clearing', 'forest_wilds', 'river_ford', 'hill_slopes', 'tourney_lists', 'greywall_courtyard']) SCENES[`field-${id}`] = new Function('CL', `fieldOn(CL, '${id}')`);
// P15-00: the large fields at 150 too (each grows with the battle size), and open country, for Phase 15's baseline.
SCENES['field-open_country'] = new Function('CL', "fieldOn(CL, 'open_country')");
for (const id of ['forest_wilds', 'open_country', 'river_ford', 'hill_slopes']) SCENES[`field-${id}-150`] = new Function('CL', `fieldOn(CL, '${id}', 150)`);
// …and each whole, as the battle's overview (MAP) shows it.
for (const id of ['forest_wilds', 'open_country', 'river_ford', 'hill_slopes']) SCENES[`field-${id}-overview`] = new Function('CL', `fieldOn(CL, '${id}'); CL.game.overview = true;`);
// P15-02: fields from the land, at spots on the real map (tests/arena-site.test.js's), whole and at 40.
const LAND_SPOTS = { forest: [70, 80, 0], edge: [88.6, 76, 0], river: [110.5, 95, 0], riverbank: [110.5, 95, Math.PI / 2], ford: [106.5, 164, 0], hills: [25, 15, 0], mountain: [100, 42, 0], marsh: [20, 158, 0], coast: [349, 100, 0], open: [160, 20, 0], fort: [90, 80, -Math.PI / 2], town: [98, 105, -Math.PI / 2], village: [105, 72.5, Math.PI / 2], bridge: [273.6, 141, -Math.PI / 2], finds: [160, 20, 0, 1] };
for (const id of Object.keys(LAND_SPOTS)) {
  SCENES[`land-${id}`] = new Function('CL', `landOn(CL, ${JSON.stringify(LAND_SPOTS[id])})`);
  // P15-03: the hero beside what was built at the edge, or beside the finds (test setup: the camera follows the hero).
  SCENES[`land-${id}-near`] = new Function('CL', `landOn(CL, ${JSON.stringify(LAND_SPOTS[id])}); const m = CL.game.battleMap; const e = m.land.edge; const f = m.obstacles.find((o) => o.find || o.bridge); if (e) Object.assign(CL.game.hero, { x: (e.x0 + e.x1) / 2, y: e.top ? 250 : m.height - 250 }); else if (f) Object.assign(CL.game.hero, { x: f.x - 120, y: f.y + 60 }); for (const grp of ['infantry', 'archer', 'cavalry']) CL.game.orders[grp] = 'hold';`);
  SCENES[`land-${id}-overview`] = new Function('CL', `landOn(CL, ${JSON.stringify(LAND_SPOTS[id])}); CL.game.overview = true;`);
}

// P14-00: the rest of the Phase 14 baseline. A village has no scene of its own: its menu sits over the map.
Object.assign(SCENES, {
  'battle-100': (CL) => battle(CL, 100),
  'map-fit': (CL) => mapAt(CL, 'fit'),
  'map-1.6': (CL) => mapAt(CL, 1.6),
  'map-2.4': (CL) => mapAt(CL, 2.4),
  appearance: () => {
    document.querySelector('#gearBtn')?.click();
    setTimeout(() => {
      const d = document.querySelector('#sheetLook');
      if (d) d.open = true;
      d?.scrollIntoView();
    }, 300);
  },
  realm: (CL) => CL.ui.openRealm(),
  creator: (CL) => CL.ui.changeMode('create'),
});
for (const id of ['oakford', 'brindle', 'marlow']) SCENES[`village-${id}`] = new Function('CL', `village(CL, '${id}')`);

function village(CL, id) {
  const s = CL.content.get('settlements', id);
  Object.assign(CL.campaign.world, { x: s.mapX, y: s.mapY, location: id });
  if (CL.game.town) CL.town.leave?.();
  CL.town.enterPlace(id);
  CL.mapView.state.following = true;
  CL.mapView.setZoom(CL.mapView.state.zoom); // centres the map behind the menu on the village
}
function mapAt(CL, z) {
  CL.ui.changeMode('map');
  CL.mapView.setZoom(z === 'fit' ? CL.mapView.fitZoom() : z);
}
function fieldOn(CL, id, size = 40) {
  const m = CL.content.get('battle_maps', id);
  CL.combat.setActiveCap(size);
  const def = CL.debugTools.benchDef(size, { reserve: 0 });
  CL.combat.startBattle({ ...def, mapDef: m.generate ? CL.arena.build(m, size) : m });
  CL.game.godMode = true;
  for (const grp of ['infantry', 'archer', 'cavalry']) CL.game.orders[grp] = 'charge';
}
function landOn(CL, [x, y, facing, seed = 5], size = 40) {
  CL.combat.setActiveCap(size);
  const def = CL.debugTools.benchDef(size, { reserve: 0 });
  CL.combat.startBattle({ ...def, mapDef: CL.arena.fromSite(CL.site.at(x, y, facing), seed, size) });
  CL.game.godMode = true;
  for (const grp of ['infantry', 'archer', 'cavalry']) CL.game.orders[grp] = 'charge';
}
function town(CL, id, hour) {
  const c = CL.campaign;
  c.day = Math.floor(c.day) + hour / 24;
  c.world.location = id;
  CL.town.enter(id);
}
/** The Art gallery (Debug → Art gallery), then keys: ← → turn, Space the next pose, Tab the next page. */
function gallery(keys) {
  document.querySelector('#stage').dataset.dev = 'on';
  document.querySelector('#cheatBtn').click();
  document.querySelector('#artGalleryBtn').click();
  setTimeout(() => {
    for (const code of keys) window.dispatchEvent(new KeyboardEvent('keydown', { code, key: code }));
    document.querySelector('#stage').dataset.dev = 'off';
  }, 700);
}
function battle(CL, size) {
  CL.combat.setActiveCap(size);
  CL.combat.startBattle(CL.debugTools.benchDef(size, { reserve: 0 }));
  CL.game.godMode = true;
  for (const grp of ['infantry', 'archer', 'cavalry']) CL.game.orders[grp] = 'charge';
}

async function waitMode(page, mode, timeout = 30_000) {
  await page.waitForFunction((m) => window.Crownless?.game?.mode === m, mode, { timeout });
}

async function shoot(browser, profile, scene, dir) {
  const ctx = await browser.newContext({ ...PROFILES[profile] });
  const page = await ctx.newPage();
  await page.addInitScript((settings) => {
    localStorage.clear();
    localStorage.setItem('crownless_settings', JSON.stringify(settings));
    let s = 77;
    Math.random = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }, { ...SETTINGS, ...ART });
  await page.goto(`http://127.0.0.1:${PORT}/index.html`);
  await waitMode(page, 'title');
  await page.locator('#primaryBtn').click();
  await waitMode(page, 'create');
  await page.evaluate(() => window.Crownless.ui.setCreator({ name: 'Aldo', strengths: {}, begin: 'full' })); // P17-04: the last step
  await page.evaluate(() => (window.Crownless.game.plainStart = true));
  await page.locator('#primaryBtn').click();
  await waitMode(page, 'settlement');
  // The scene and its helpers run in the page (they are plain functions of CL).
  await page.evaluate(`(() => { document.querySelector('#stage').dataset.dev = 'off'; const town = ${town}; const battle = ${battle}; const gallery = ${gallery}; const fieldOn = ${fieldOn}; const landOn = ${landOn}; const village = ${village}; const mapAt = ${mapAt}; (${SCENES[scene]})(window.Crownless); })()`);
  await page.waitForTimeout(scene.startsWith('battle') || scene.startsWith('siege') || scene.startsWith('field') ? 6000 : 1500);
  const file = path.join(dir, `${profile}-${scene}.png`);
  await page.screenshot({ path: file });
  await ctx.close();
  return file;
}

async function run(label, scenes, profiles, phase = 'p11-12') {
  const dir = path.join(ROOT, 'docs', 'graphics-demo', phase, label);
  fs.mkdirSync(dir, { recursive: true });
  const server = spawn(process.execPath, [path.join(ROOT, 'scripts/static-server.js'), String(PORT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();
  const out = [];
  try {
    for (const profile of profiles) for (const scene of scenes) out.push(await shoot(browser, profile, scene, dir));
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
  const label = args[0] && !args[0].startsWith('--') ? args[0] : 'shots';
  const scenes = opt('--scenes') ? opt('--scenes').split(',') : Object.keys(SCENES);
  const profiles = opt('--profiles') ? opt('--profiles').split(',') : ['desktop', 'phone'];
  if (opt('--art') === 'original') Object.assign(ART, { artFigures: 'original', artSetting: 'original' });
  run(label, scenes, profiles, opt('--phase')).then((files) => console.log(files.map((f) => path.relative(ROOT, f)).join('\n')));
}

module.exports = { run, SCENES };
