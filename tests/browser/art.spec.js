// P10-G1 (D-P10k): the art kit in the game. The Sharpness setting sizes the canvas to the screen's
// real pixels (Fast keeps the classic 960×540), kept on the device; the Art gallery opens from the
// Debug panel, turns its pages, and closes with the save untouched; from P10-G6 no screen asks for an image.
const { test, expect, open, waitMode, game, press, pressAt, isTouch, newGame, toMap, debug, pressTown, openSheet } = require('./helpers');

const storage = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));

/** The canvas width Sharpness should give here: CSS width × pixels per CSS pixel (capped), never under the view's own. */
function expected(css, dpr, sharpness, view = 960) {
  const cap = { sharp: 3, balanced: 2, fast: 0 }[sharpness];
  if (!cap) return view;
  const same = cap < 3 ? Math.sqrt(960 / view) : 1; // P17-23: a wider picture keeps the pixel count, unless Sharp
  return Math.round(view * Math.max(1, Math.round(((css * Math.min(dpr, cap) * same) / view) * 100) / 100));
}

test('Sharpness sets the canvas to the screen’s pixels, and is kept on the device', async ({ page }) => {
  await open(page, { settings: { sharpness: undefined } }); // the device's own default, as a new player has
  await press(page, '#titleSettingsBtn');
  await expect(page.locator('#settingsPanel')).toBeVisible();
  const info = await page.evaluate(() => ({ css: document.querySelector('#game').getBoundingClientRect().width, dpr: devicePixelRatio, view: window.Crownless.view.w }));
  const width = () => page.evaluate(() => document.querySelector('#game').width);
  expect(await page.locator('#setSharpness').inputValue()).toBe('balanced');
  expect(await width()).toBe(expected(info.css, info.dpr, 'balanced', info.view));
  for (const s of ['sharp', 'fast', 'balanced', 'sharp']) {
    await page.locator('#setSharpness').selectOption(s);
    expect(await width()).toBe(expected(info.css, info.dpr, s, info.view));
    expect(await page.evaluate(() => document.querySelector('#game').style.imageRendering)).toBe(s === 'fast' ? 'pixelated' : 'auto');
  }
  await page.reload();
  await waitMode(page, 'title');
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('crownless_settings')).sharpness)).toBe('sharp');
  expect(await width()).toBe(expected(info.css, info.dpr, 'sharp', info.view));
});

test('the map and a battle still draw at the new sharpness', async ({ page }) => {
  await open(page, { settings: { sharpness: 'balanced' } });
  await newGame(page);
  await toMap(page);
  const k = await game(page, (CL) => CL.render.backingScale());
  const info = await page.evaluate(() => ({ css: document.querySelector('#game').getBoundingClientRect().width, dpr: devicePixelRatio, view: window.Crownless.view.w }));
  expect(Math.round(info.view * k)).toBe(expected(info.css, info.dpr, 'balanced', info.view));
  await debug(page, '[data-cheat="camera"][data-n="30"]');
  await waitMode(page, 'battle');
  await page.waitForTimeout(500);
  const r = await game(page, (CL) => ({ errors: CL.diag.events.filter((e) => e.level === 'error').length, fps: CL.diag.fps }));
  expect(r.errors).toBe(0);
});

test('the Art gallery: every realm’s troops and more, page by page; it closes with the game and save as they were', async ({ page }) => {
  await open(page);
  await newGame(page);
  await toMap(page);
  const before = { storage: await storage(page), campaign: await game(page, (CL) => JSON.stringify(CL.campaign)) };
  await debug(page, '[data-cheat="artGallery"]');
  await page.waitForFunction(() => window.Crownless.artGallery?.active === true);
  await expect(page.locator('#galleryCanvas')).toBeVisible();
  const pages = await game(page, (CL) => CL.gfx.scenes.gallery.pages().map((p) => p.realm || p.kind));
  expect(pages).toEqual(['storybook', 'mounted', 'valedorn', 'aurelian', 'hrothmark', 'vessaro', 'neutral', 'ostrand', 'saltreach', 'people', 'arms', 'regional', 'buildings', 'night', 'props']);
  // Next page: a tap on the bottom line (phone) or Tab (desktop).
  if (isTouch(page)) {
    const b = await page.locator('#galleryCanvas').boundingBox();
    await pressAt(page, b.x + b.width / 2, b.y + b.height * 0.97);
  } else await page.keyboard.press('Tab');
  expect(await game(page, (CL) => CL.artGallery.state.gallery.page)).toBe(1);
  // While it is open nothing is saved, and the world stands still.
  expect(await game(page, (CL) => CL.save.write())).toBe(false);
  expect(await game(page, (CL) => CL.diag.events.filter((e) => e.level === 'error').length)).toBe(0);
  await press(page, '#galleryExit');
  await page.waitForFunction(() => !window.Crownless.artGallery.active);
  await waitMode(page, 'map');
  await expect(page.locator('#galleryCanvas')).toHaveCount(0);
  await expect(page.locator('#galleryUi')).toHaveCount(0);
  await expect(page.locator('#galleryCss')).toHaveCount(0);
  expect(await game(page, (CL) => ({ listeners: CL.artGallery.listenerCount(), stage: document.querySelector('#stage').dataset.gallery ?? null, campaign: JSON.stringify(CL.campaign) }))).toEqual({ listeners: 0, stage: null, campaign: before.campaign });
  expect(await storage(page)).toEqual(before.storage);
  // Opened again, it is loaded once, and the old graphics demo is gone.
  await debug(page, '[data-cheat="artGallery"]');
  await page.waitForFunction(() => window.Crownless.artGallery.active);
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => !window.Crownless.artGallery.active);
  expect(await game(page, (CL) => ({ entries: CL.artGallery.entries, viewer: [...document.scripts].filter((s) => s.src.includes('/js/gfx/viewer.js')).length, demo: typeof CL.gfxDemo, button: Boolean(document.querySelector('[data-cheat="gfxDemo"]')) }))).toEqual({ entries: 2, viewer: 1, demo: 'undefined', button: false });
});

test('P10-G6: no screen requests an image: the menus, the party sheet, the Realm, a town, talk, the map and a battle', async ({ page }) => {
  const asked = [];
  page.on('request', (r) => {
    const url = r.url();
    if (/^(data|blob):/.test(url) || /\/icons\//.test(url)) return; // drawn pictures, and the home-screen icons
    if (r.resourceType() === 'image' || /\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(url)) asked.push(url.replace(/^https?:\/\/[^/]+/, ''));
  });
  await open(page, { settings: { sharpness: 'balanced' } });
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  await game(page, (CL) => (CL.game.plainStart = true));
  await press(page, '#primaryBtn');
  await waitMode(page, 'settlement');
  await game(page, (CL) => CL.save.addSoldier(CL.campaign, 'levy'));
  for (const mode of ['character', 'journal', 'realm', 'trade']) {
    await game(page, (CL, m) => CL.ui.changeMode(m), mode);
    await page.waitForTimeout(150);
  }
  await game(page, (CL) => CL.ui.changeMode('settlement'));
  await press(page, page.locator('#secondaryBtn', { hasText: 'Walk the streets' }));
  await waitMode(page, 'town');
  await game(page, (CL) => CL.town.open(CL.game.town.npcs[0]));
  await waitMode(page, 'talk');
  await game(page, (CL) => {
    CL.town.leave();
  });
  await waitMode(page, 'map');
  await page.waitForTimeout(600);
  await debug(page, '[data-cheat="camera"][data-n="30"]');
  await waitMode(page, 'battle');
  await page.waitForTimeout(800);
  expect(asked).toEqual([]);
  expect(await game(page, (CL) => CL.diag.events.filter((e) => e.level === 'error').length)).toBe(0);
});

test('a battle draws no sprite image: every soldier and obstacle is the art kit’s (P10-G2)', async ({ page }) => {
  await open(page, { settings: { sharpness: 'balanced' } });
  await newGame(page);
  await toMap(page);
  await debug(page, '[data-cheat="camera"][data-n="30"]');
  await waitMode(page, 'battle');
  const sprites = await page.evaluate(async () => {
    const seen = new Set();
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (img, ...rest) {
      if (img instanceof HTMLImageElement) seen.add(img.src.replace(location.origin, ''));
      return draw.call(this, img, ...rest);
    };
    await new Promise((r) => setTimeout(r, 1500));
    CanvasRenderingContext2D.prototype.drawImage = draw;
    return [...seen];
  });
  expect(sprites).toEqual([]);
  expect(await game(page, (CL) => CL.diag.events.filter((e) => e.level === 'error').length)).toBe(0);
});

test('a town’s streets draw no sprite image, and its people still talk (P10-G3)', async ({ page }) => {
  await open(page, { settings: { sharpness: 'balanced' } });
  await newGame(page);
  await press(page, page.locator('#secondaryBtn', { hasText: 'Walk the streets' }));
  await waitMode(page, 'town');
  const sprites = await page.evaluate(async () => {
    const seen = new Set();
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (img, ...rest) {
      if (img instanceof HTMLImageElement) seen.add(img.src.replace(location.origin, ''));
      return draw.call(this, img, ...rest);
    };
    await new Promise((r) => setTimeout(r, 1200));
    CanvasRenderingContext2D.prototype.drawImage = draw;
    return [...seen];
  });
  expect(sprites).toEqual([]);
  // Walk to the innkeeper and talk (the hero set beside them is setup; TALK is pressed for real).
  await game(page, (CL) => {
    const n = CL.game.town.npcs.find((x) => x.role === 'innkeeper');
    Object.assign(CL.game.town.hero, { x: n.x + 14, y: n.y });
  });
  await page.waitForFunction(() => window.Crownless.game.town?.near?.role === 'innkeeper');
  await press(page, '#attackBtn');
  await waitMode(page, 'talk');
});

for (const figures of ['painted', 'original']) {
  test(`P14-02: a town in the ${figures} figures asks for no image and draws its people in that style`, async ({ page }) => {
    const asked = [];
    page.on('request', (r) => {
      const url = r.url();
      if (/^(data|blob):/.test(url) || /\/icons\//.test(url)) return;
      if (r.resourceType() === 'image' || /\.(png|jpe?g|gif|webp|avif|json)(\?|$)/i.test(url)) asked.push(url.replace(/^https?:\/\/[^/]+/, ''));
    });
    await open(page, { settings: { artFigures: figures } });
    await newGame(page);
    // P16-08: the settlement's own screen asks for its people's faces as it opens: let those end first.
    for (let n = -1; n !== asked.length; ) {
      n = asked.length;
      await page.waitForTimeout(500);
    }
    asked.length = 0; // P14-08: the creator's preview paints the face it begins with (its vector records)
    await press(page, page.locator('#secondaryBtn', { hasText: 'Walk the streets' }));
    await waitMode(page, 'town');
    const styles = await page.evaluate(async () => {
      const fig = window.Crownless.gfx.fig;
      const figure = fig.figure;
      const seen = new Set();
      fig.figure = (ctx, x, y, L, P) => {
        seen.add(P.art || 'original');
        return figure(ctx, x, y, L, P);
      };
      await new Promise((r) => setTimeout(r, 800));
      fig.figure = figure;
      return [...seen];
    });
    expect(styles).toEqual([figures === 'painted' ? 'v02' : 'original']);
    expect(asked).toEqual([]);
  });
}

// P14-04 (D-P14b): Weathered Stonebridge and the Places setting; P14-05: every walkable town. The same
// street in both: every footprint, collision, entrance and person; only the drawing changes. With
// CROWNLESS_SHOTS_DIR set it leaves a screenshot of each for the validation doc.
test('P14-04/05: every town in Weathered and Original keeps its layout, collision, people and doors; each draws its own places', async ({ page }, info) => {
  test.setTimeout(240_000);
  const asked = [];
  page.on('request', (r) => {
    const url = r.url();
    if (/^(data|blob):/.test(url) || /\/icons\//.test(url)) return;
    if (/\/art\/vectors\//.test(url)) return; // P14-10: whoever you talk to is painted from vector records (no image)
    if (r.resourceType() === 'image' || /\.(png|jpe?g|gif|webp|avif|json)(\?|$)/i.test(url)) asked.push(url.replace(/^https?:\/\/[^/]+/, ''));
  });
  await open(page, { settings: { artSetting: 'weathered' } });
  await newGame(page);
  asked.length = 0;
  // The street as the rules see it: the hub, the people, and a scripted walk through every collision.
  const street = () =>
    game(page, (CL) => {
      const t = CL.game.town;
      const hub = t.hub;
      const walker = { ...t.hero, x: hub.spawn.x, y: hub.spawn.y };
      const path = [];
      for (const [dx, dy, n] of [[1, 0, 160], [0, -1, 60], [1, 0, 120], [0, 1, 140], [-1, 0, 200], [0, -1, 60]]) {
        for (let i = 0; i < n; i++) CL.units.move(walker, dx, dy, 0.05);
        path.push([Math.round(walker.x * 100) / 100, Math.round(walker.y * 100) / 100]);
      }
      return {
        id: hub.id,
        variant: CL.gfx.town.variantOf(hub),
        obstacles: JSON.stringify(hub.obstacles),
        exit: JSON.stringify(hub.exitZone),
        spawn: JSON.stringify(hub.spawn),
        people: t.npcs.map((n) => [n.id, n.role, n.action || null]).sort(),
        path,
      };
    });
  // What the street is drawn with, over a few frames: the stamps it asks for carry the variant.
  const drawn = () =>
    page.evaluate(async () => {
      const G = window.Crownless.gfx;
      const cached = G.cached;
      const seen = new Set();
      G.cached = (key, ...rest) => {
        if (/^town-(ground|bld):/.test(key)) seen.add(key.endsWith(':w') ? 'weathered' : 'original');
        return cached(key, ...rest);
      };
      await new Promise((r) => setTimeout(r, 700));
      G.cached = cached;
      return [...seen];
    });
  // Talking still works: beside the innkeeper (P17-05: a village's first neighbour), TALK opens the talk.
  const talk = async () => {
    const who = await game(page, (CL) => {
      const n = CL.game.town.npcs.find((x) => x.role === 'innkeeper') || CL.game.town.npcs[0];
      Object.assign(CL.game.town.hero, { x: n.x + 14, y: n.y });
      return n.id;
    });
    await page.waitForFunction((id) => window.Crownless.game.town?.near?.id === id, who);
    await press(page, '#attackBtn');
    await waitMode(page, 'talk');
    await game(page, (CL) => CL.ui.changeMode('town'));
    await waitMode(page, 'town');
    await game(page, (CL) => Object.assign(CL.game.town.hero, { x: CL.game.town.hub.spawn.x + 60, y: CL.game.town.hub.spawn.y }));
  };
  const shot = async (id, setting) => {
    const dir = process.env.CROWNLESS_SHOTS_DIR;
    if (dir) await page.screenshot({ path: require('node:path').join(dir, `${id}-${setting}-${info.project.name}.png`) });
  };
  const ids = await game(page, (CL) => Object.values(CL.content.table('town_hubs')).map((h) => h.settlement));
  expect(ids.length).toBeGreaterThanOrEqual(14);
  for (const id of ids) {
    // Arrive by the settlement menu and walk in, as a player does.
    await game(page, (CL, sid) => {
      CL.settings.set('artSetting', 'weathered');
      CL.campaign.world.location = sid;
      CL.town.enterPlace();
    }, id);
    await waitMode(page, 'settlement');
    await press(page, page.locator('#secondaryBtn', { hasText: /^Walk the (streets|green)$/ }));
    await waitMode(page, 'town');
    const weathered = await street();
    expect(weathered.id).toBe(id);
    expect(weathered.variant).toBe('weathered');
    expect(await drawn()).toEqual(['weathered']);
    await shot(id, 'weathered');
    await talk();
    await game(page, (CL) => CL.settings.set('artSetting', 'original'));
    const original = await street();
    expect(original.variant).toBe('original');
    expect(await drawn()).toEqual(['original']);
    await shot(id, 'original');
    await talk();
    expect({ ...original, variant: null }, id).toEqual({ ...weathered, variant: null });
  }
  expect(asked).toEqual([]);
  expect(await game(page, (CL) => CL.diag.events.filter((e) => e.level === 'error').length)).toBe(0);
});

// P14-11 (D-P14b): the world map in both settings, at each zoom step: the land is redrawn in its own
// look, one look's layers kept at a time; what a tap lands on is the same; switching back gives the same
// picture. With CROWNLESS_SHOTS_DIR set it leaves a screenshot of each.
test('P14-11: the map in Weathered and Original: its own land, the same taps at every zoom', async ({ page }, info) => {
  const asked = [];
  page.on('request', (r) => {
    const url = r.url();
    if (/^(data|blob):/.test(url) || /\/icons\//.test(url)) return;
    if (r.resourceType() === 'image' || /\.(png|jpe?g|gif|webp|avif|json)(\?|$)/i.test(url)) asked.push(url.replace(/^https?:\/\/[^/]+/, ''));
  });
  await open(page, { settings: { artSetting: 'weathered' } });
  await newGame(page);
  await toMap(page);
  asked.length = 0;
  const look = async (setting, zoom) => {
    await game(page, (CL, [s, z]) => {
      CL.settings.set('artSetting', s);
      const V = CL.mapView;
      V.setZoom(z === 'fit' ? V.fitZoom() : z);
    }, [setting, zoom]);
    await page.waitForTimeout(250);
    const dir = process.env.CROWNLESS_SHOTS_DIR;
    if (dir) await page.screenshot({ path: require('node:path').join(dir, `map-${zoom}-${setting}-${info.project.name}.png`) });
    return game(page, (CL) => {
      const taps = [];
      for (let x = 60; x < 960; x += 60) for (let y = 60; y < 540; y += 60) taps.push(CL.world.targetAt(x, y));
      const c = document.querySelector('#game');
      const g = c.getContext('2d');
      // The land's own colour: the commonest pixel in a band across the middle.
      const d = g.getImageData(0, Math.floor(c.height * 0.55), c.width, 40).data;
      const n = new Map();
      for (let i = 0; i < d.length; i += 4) {
        const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
        n.set(k, (n.get(k) || 0) + 1);
      }
      const top = [...n].sort((a, b) => b[1] - a[1])[0][0];
      return { taps: JSON.stringify(taps.map((t) => [t?.type, t?.id])), green: ((top >> 8) & 255) - (top >> 16), color: top, landscape: CL.gfx.mapLandscape.stats() };
    });
  };
  for (const zoom of ['fit', 1, 2.4]) {
    const weathered = await look('weathered', zoom);
    const original = await look('original', zoom);
    expect(original.taps, `taps at ${zoom}`).toBe(weathered.taps);
    expect(weathered.landscape.settlements, `approved landscape at ${zoom}`).toBe(44);
    expect(weathered.color, `different ground at ${zoom}`).not.toBe(original.color);
    expect(original.green, `green grass at ${zoom}`).toBeGreaterThan(12);
  }
  const layers = await game(page, (CL) => CL.diag.events.filter((e) => e.message === 'Map terrain layer drawn' || e.msg === 'Map terrain layer drawn').length);
  expect(layers).toBeGreaterThanOrEqual(6);
  expect(asked).toEqual([]);
  expect(await game(page, (CL) => CL.diag.events.filter((e) => e.level === 'error').length)).toBe(0);
});

test('Map Lab: rural detail stays procedural and sharp at the closest zoom', async ({ page }, info) => {
  test.setTimeout(90_000);
  await open(page, { settings: { artSetting: 'weathered', sharpness: 'balanced' } });
  await newGame(page);
  await toMap(page);
  const original = await game(page, (CL) => JSON.stringify(CL.campaign));
  for (const [zoom, level] of [[1.2, 1], [2.4, 2], [7, 3]]) {
    await game(page, (CL, z) => CL.mapView.setZoom(z), zoom);
    await page.waitForFunction((l) => window.Crownless.gfx.mapLandscape.stats()?.lastDraw?.level === l, level);
    const result = await game(page, (CL) => ({ stats: CL.gfx.mapLandscape.stats(), backing: CL.render.backingScale(), hero: CL.gfx.worldmap.scaleOf('company', CL.mapView.state.zoom) }));
    expect(result.stats.settlements).toBe(44);
    expect(result.stats.farms).toBe(612);
    expect(result.stats.clusters).toBe(183);
    expect(result.stats.lanes).toBe(186);
    expect(result.stats.drives).toBe(result.stats.farms);
    expect(result.stats.groves).toBe(165);
    expect(result.stats.cachedPixels).toBeLessThanOrEqual(26e6);
    expect(result.stats.lastDraw.scale).toBeGreaterThanOrEqual(zoom * result.backing / 2);
    expect(result.hero).toBeLessThan(2);
    const dir = process.env.CROWNLESS_SHOTS_DIR;
    if (dir) await page.screenshot({ path: require('node:path').join(dir, `map-lab-${zoom}-${info.project.name}.png`) });
  }
  expect(await game(page, (CL) => JSON.stringify(CL.campaign))).toBe(original);
  expect(await game(page, (CL) => CL.diag.events.filter((e) => e.level === 'error').length)).toBe(0);
});

// Changing the scenery leaves menu geometry and paint consistent across the shared game screens.
test('Pixel Keep Fine is consistent across art settings and screens', async ({ page }, info) => {
  test.setTimeout(120_000);
  const asked = [];
  page.on('request', (r) => {
    const url = r.url();
    if (/^(data|blob):/.test(url) || /\/icons\//.test(url)) return; // drawn here, not fetched
    if (r.resourceType() === 'image' || /\.(png|jpe?g|gif|webp|avif|svg)(\?|$)/i.test(url)) asked.push(url);
  });
  const same = async (screen) => {
    await page.evaluate(() => document.fonts.ready);
    const r = await game(page, (CL) => {
      const measure = () => [...document.querySelectorAll('body, body *')]
        .filter((e) => e.getClientRects().length)
        .map((e) => {
          const b = e.getBoundingClientRect();
          const cs = getComputedStyle(e);
          return `${e.tagName}#${e.id}.${e.className} ${[b.x, b.y, b.width, b.height].map((v) => v.toFixed(2))} ${e.scrollWidth}×${e.scrollHeight} ${cs.fontSize} ${cs.borderTopWidth} ${cs.paddingTop}`;
        });
      const paint = () => [...document.querySelectorAll('.modal, .panel, button')].filter((e) => e.getClientRects().length).map((e) => getComputedStyle(e).background);
      CL.settings.set('artSetting', 'original');
      const [a, ap] = [measure(), paint()];
      CL.settings.set('artSetting', 'weathered');
      const [b, bp] = [measure(), paint()];
      return { n: a.length, moved: a.length === b.length ? a.map((x, i) => (x === b[i] ? null : `${x} → ${b[i]}`)).filter(Boolean) : [`${a.length} elements → ${b.length}`], repainted: ap.filter((x, i) => x !== bp[i]).length };
    });
    expect(r.n, `${screen}: elements`).toBeGreaterThan(10);
    expect(r.moved, `${screen}: nothing moves or changes size`).toEqual([]);
    expect(r.repainted, `${screen}: interface appearance stays consistent`).toBe(0);
    const dir = process.env.CROWNLESS_SHOTS_DIR;
    if (!dir) return;
    for (const look of ['original', 'weathered']) {
      await game(page, (CL, l) => CL.settings.set('artSetting', l), look);
      await page.screenshot({ path: require('node:path').join(dir, `ui-${screen.replace(/ /g, '-')}-${look}-${info.project.name}.png`) });
    }
  };
  await open(page, { settings: { artSetting: 'weathered' } });
  await same('title');
  await press(page, '#titleSettingsBtn');
  await same('settings');
  await press(page, '#doneSettings');
  await press(page, '#titleHelpBtn');
  await same('help');
  await press(page, '#closeHelp');
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  await same('create');
  await game(page, (CL) => (CL.game.plainStart = true));
  await press(page, '#primaryBtn');
  await waitMode(page, 'settlement');
  await debug(page, '[data-cheat="soldier"][data-n="5"]');
  await same('settlement');
  for (const [btn, mode] of [['#tradeBtn', 'trade'], ['#contractsBtn', 'contracts'], ['#accountsBtn', 'accounts'], ['#savesBtn', 'saves']]) {
    await pressTown(page, btn);
    await waitMode(page, mode);
    await same(mode);
    if (mode === 'character') {
      await press(page, page.locator('.soldierRow').first());
      await expect(page.locator('.soldierCard')).toBeVisible();
      await same('soldier card');
    }
    await press(page, '#primaryBtn');
    await waitMode(page, 'settlement');
  }
  await game(page, (CL) => CL.ui.openRealm());
  await same('realm');
  await press(page, '#primaryBtn');
  // The town, and a conversation in it.
  await game(page, (CL) => CL.town.enter('stonebridge'));
  await waitMode(page, 'town');
  await same('town');
  await game(page, (CL) => CL.town.open(CL.game.town.npcs.find((n) => n.id === 'innkeeper')));
  await waitMode(page, 'talk');
  await same('talk');
  // The map's HUD, then a battle's, its orders, the pause and the result.
  await game(page, (CL) => CL.ui.changeMode('map'));
  await debug(page, '[data-cheat="clearParties"]');
  await same('map');
  await debug(page, '[data-cheat="camera"][data-n="30"]');
  await waitMode(page, 'battle');
  await same('battle');
  await press(page, '#ordersBtn');
  await same('orders');
  await press(page, '#closeOrders');
  await press(page, '#mapBtn');
  await same('tactical map');
  await press(page, '#mapBtn');
  await debug(page, '[data-cheat="win"]');
  await waitMode(page, 'result');
  await same('result');
  const type = await page.evaluate(() => ({
    loaded: [...document.fonts].some((face) => /^"?Alegreya"?$/.test(face.family) && face.status === 'loaded'),
    title: getComputedStyle(document.querySelector('#overlayTitle')).fontFamily,
    reading: getComputedStyle(document.querySelector('#overlayText')).fontFamily,
  }));
  expect(type.loaded).toBe(true);
  expect(type.title).toMatch(/^Alegreya,/);
  expect(type.reading).toMatch(/^"Alegreya Sans"/);
  expect(asked, 'no image is asked for').toEqual([]);
});

test('the world map draws no sprite image: terrain, places, parties and your company are the art kit’s (P10-G4)', async ({ page }) => {
  await open(page, { settings: { sharpness: 'balanced' } });
  await newGame(page);
  await toMap(page);
  const sprites = await page.evaluate(async () => {
    const seen = new Set();
    const draw = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (img, ...rest) {
      if (img instanceof HTMLImageElement) seen.add(img.src.replace(location.origin, ''));
      return draw.call(this, img, ...rest);
    };
    await new Promise((r) => setTimeout(r, 1200));
    CanvasRenderingContext2D.prototype.drawImage = draw;
    return [...seen];
  });
  expect(sprites).toEqual([]);
  expect(await game(page, (CL) => CL.diag.events.filter((e) => e.level === 'error').length)).toBe(0);
});

test('P11-04: the hero is drawn in what they carry: the sheet, a battle and a tournament bout, with no image asked for', async ({ page }) => {
  const asked = [];
  page.on('request', (r) => {
    const url = r.url();
    if (/^(data|blob):/.test(url) || /\/icons\//.test(url)) return;
    if (r.resourceType() === 'image' || /\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(url)) asked.push(url);
  });
  await open(page);
  await newGame(page);
  // Test setup: a known kit (the pieces need nothing of a new Farmhand).
  await game(page, (CL) => Object.assign(CL.campaign.equipment, { weapon: 'hand_axe', offhand: 'oak_shield', head: 'leather_cap', body: 'gambeson' }));
  await openSheet(page);
  await expect(page.locator('#sheetStats .heroPortrait')).toHaveAttribute('data-sig', 'hand_axe|on|leather_cap|gambeson|none');
  // The sheet's gear rows have their icons, named in words.
  await expect(page.locator('#sheetEquip li', { hasText: 'Hand Axe' }).locator('.itemIco')).toHaveAttribute('aria-label', 'Axe');
  await expect(page.locator('#sheetEquip li', { hasText: 'Oak Shield' }).locator('.itemIco')).toHaveAttribute('aria-label', 'Round shield'); // P11-12d: the icon by the shield's look
  // Another kit, and the portrait follows.
  await game(page, (CL) => {
    Object.assign(CL.campaign.equipment, { head: null, body: 'clothing' });
    CL.ui.refresh();
  });
  await expect(page.locator('#sheetStats .heroPortrait')).toHaveAttribute('data-sig', 'hand_axe|on|none|clothing|none');
  // A battle: the look the battle draws.
  await game(page, (CL) => CL.ui.changeMode('settlement'));
  await toMap(page);
  await debug(page, '[data-cheat="camera"][data-n="30"]');
  await waitMode(page, 'battle');
  const look = () => game(page, (CL) => {
    const L = CL.gfx.battle.lookOf(CL.game.hero);
    return [L.weapon, L.shield, L.helmet, L.armour];
  });
  expect(await look()).toEqual(['axe', 'wood', null, null]);
  await page.waitForTimeout(400);
  expect(asked).toEqual([]);
});

test('P11-04: in a tournament bout the hero is drawn in the loaner kit, not their own', async ({ page }) => {
  await open(page);
  await newGame(page);
  await game(page, (CL) => {
    const c = CL.campaign;
    const s = CL.content.get('settlements', 'stonebridge');
    Object.assign(c.world, { x: s.mapX, y: s.mapY, location: 'stonebridge' });
    Object.assign(c.equipment, { weapon: 'hand_axe', head: null, body: 'clothing' });
    c.gold = 300;
    c.tourney.hosts.stonebridge.next = c.day;
    CL.tourney.tick(c);
    CL.tourney.openAt(c, 'stonebridge').format = 'lists'; // This assertion checks the standard loaned kit.
    CL.ui.refreshRoster();
  });
  await pressTown(page, '#tourneyEnter');
  await pressTown(page, '#tourneyFight');
  await waitMode(page, 'battle');
  const looks = await game(page, (CL) => [CL.game.hero, CL.game.enemies[0]].map((u) => {
    const L = CL.gfx.battle.lookOf(u);
    return [L.weapon, L.shield, L.helmet, L.armour];
  }));
  expect(looks).toEqual([['sword', 'kite', 'plumed', 'gambeson'], ['sword', 'kite', 'plumed', 'gambeson']]);
});

test('P15-04: every kind of field from the land in Weathered and Original: the same field, its own look, no image', async ({ page }) => {
  test.setTimeout(120_000);
  const asked = [];
  page.on('request', (r) => {
    const url = r.url();
    if (/^(data|blob):/.test(url) || /\/icons\//.test(url) || /\/art\/vectors\//.test(url)) return;
    if (r.resourceType() === 'image' || /\.(png|jpe?g|gif|webp|avif|json)(\?|$)/i.test(url)) asked.push(url.replace(/^https?:\/\/[^/]+/, ''));
  });
  await open(page, { settings: { artSetting: 'weathered' } });
  await newGame(page);
  await toMap(page);
  asked.length = 0;
  // Open country, forest edge, river, hills, marsh, beside a fort: spots on the real map (tests/arena-site.test.js's).
  const spots = { open: [160, 20, 0], edge: [88.6, 76, 0], river: [110.5, 95, 0], hills: [25, 15, 0], marsh: [20, 158, 0], fort: [90, 80, -Math.PI / 2] };
  for (const [name, spot] of Object.entries(spots)) {
    const looks = {};
    for (const setting of ['weathered', 'original']) {
      // Test setup: the fight on that field, the armies held so the view stays on the company.
      await game(
        page,
        (CL, [spot, s]) => {
          CL.settings.set('artSetting', s);
          if (CL.game.mode === 'battle') CL.ui.changeMode('map');
          const map = CL.arena.fromSite(CL.site.at(...spot), 9, 40);
          CL.combat.startBattle({ ...CL.debugTools.benchDef(40, { reserve: 0 }), mapDef: map });
          CL.game.godMode = true;
          for (const grp of ['infantry', 'archer', 'cavalry']) CL.game.orders[grp] = 'hold';
        },
        [spot, setting],
      );
      await waitMode(page, 'battle');
      await page.waitForTimeout(400);
      looks[setting] = await game(page, (CL) => {
        const c = document.querySelector('#game');
        const d = c.getContext('2d').getImageData(0, Math.floor(c.height * 0.2), c.width, 30).data;
        const n = new Map();
        for (let i = 0; i < d.length; i += 4) {
          const k = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
          n.set(k, (n.get(k) || 0) + 1);
        }
        const top = [...n].sort((a, b) => b[1] - a[1])[0][0];
        const m = CL.game.battleMap;
        return { field: JSON.stringify([m.id, m.obstacles.map((o) => [o.look, o.x, o.y]), m.slow?.length || 0, m.high?.length || 0]), green: ((top >> 8) & 255) - (top >> 16) };
      });
    }
    expect(looks.original.field, `${name}: the same field in both`).toBe(looks.weathered.field);
    expect(looks.weathered.green, `${name}: the weathered grass`).toBeLessThan(10);
    expect(looks.original.green, `${name}: the kit's grass is greener`).toBeGreaterThan(looks.weathered.green + 6);
  }
  expect(asked).toEqual([]);
});
