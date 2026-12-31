// P16-09: the loading screen after Continue, New game and Load: the map and the faces ready when the game opens.
const { test, expect, open, waitMode, game, press, newGame, fixtureCampaign, isWide } = require('./helpers');

const SAVE = () => ({ crownless_save: fixtureCampaign('saves-4.2', 'campaign-day20.json') });
const RECORD = /\/art\/vectors\//;
const opened = (page, timeout = 25_000) => page.waitForFunction(() => window.Crownless.loading.status().runs > 0 && !window.Crownless.loading.active(), null, { timeout });
const status = (page) => game(page, (CL) => CL.loading.status());
/** Note every step of the bar, and what could be seen or pressed beside it. */
const watch = (page) =>
  page.evaluate(() => {
    window.__bar = [];
    window.__behind = 0;
    const f = () => {
      if (window.Crownless.loading.active()) {
        window.__bar.push(document.querySelector('#loadingBar').value);
        for (const e of document.querySelectorAll('#hud button')) if (getComputedStyle(e).visibility === 'visible' && e.getClientRects().length) window.__behind++;
      }
      requestAnimationFrame(f);
    };
    f();
  });
async function passedOnce(page) {
  await opened(page);
  const { bar, behind } = await page.evaluate(() => ({ bar: window.__bar, behind: window.__behind }));
  expect(bar.length).toBeGreaterThan(2);
  expect(bar.every((v, i) => !i || v >= bar[i - 1]), bar.join()).toBe(true);
  expect(behind).toBe(0);
  const s = await status(page);
  expect(s.runs).toBe(1);
  expect(s.last.map).toBe(1);
  await expect(page.locator('#loading')).toBeHidden();
  return s;
}
/** The states of the portraits in view on a screen, in its first frame. */
const first = (page, mode) =>
  game(page, (CL, m) => {
    if (m) CL.ui.changeMode(m);
    return [...document.querySelectorAll('[data-portrait]')].filter((e) => {
      if (!['painted', 'waiting', 'loading', 'error', 'bust'].includes(e.dataset.portrait)) return false; // a figure
      const r = e.getBoundingClientRect(); return r.width && r.top < innerHeight && r.bottom > 0; }).map((e) => e.dataset.portrait);
  }, mode);

test('New game passes through the loading screen once; the menus then open with painted faces and the map with its land', async ({ page }) => {
  await open(page, { loading: true });
  await game(page, (CL) => Object.assign(CL.loading.options, { ahead: false }));
  await watch(page);
  await newGame(page);
  await passedOnce(page);
  expect(await first(page)).not.toContain('bust');
  // P17-22: on a wide screen Company is the soldiers themselves, and a new hero has none yet.
  for (const mode of [...((await isWide(page)) ? [] : ['company']), 'hero', 'character', 'journal']) {
    const seen = await first(page, mode);
    expect(seen.length, mode).toBeGreaterThan(0);
    expect(seen.every((s) => s === 'painted'), `${mode}: ${seen}`).toBe(true);
  }
  const map = await game(page, (CL) => {
    const L = CL.gfx.mapLandscape;
    const before = L.stats().tiles;
    CL.ui.changeMode('map');
    CL.mapView.update(0);
    CL.render.draw();
    return { before, after: L.stats().tiles, overview: L.stats().overview };
  });
  expect(map.after).toBe(map.before); // no land painted in its first frame
  expect(map.overview).toBe(true);
  expect(map.before).toBeGreaterThan(0);
});

test('Continue passes through it once, keys do nothing meanwhile, and the second time there is nothing to wait for', async ({ page }) => {
  await open(page, { loading: true, storage: SAVE() });
  await watch(page);
  const day = await game(page, (CL) => CL.campaign.day);
  await press(page, '#primaryBtn');
  await page.waitForFunction(() => window.Crownless.loading.active());
  const mode = await game(page, (CL) => CL.game.mode);
  for (const k of ['Space', 'KeyH', 'Escape', 'KeyC']) await page.keyboard.press(k);
  expect(await game(page, (CL) => [CL.game.mode, CL.campaign.day, CL.game.paused])).toEqual([mode, day, false]);
  const s = await passedOnce(page);
  if (s.last.why !== 'limit') {
    await game(page, (CL) => CL.ui.toMainMenu());
    await press(page, '#primaryBtn');
    await waitMode(page, mode);
    expect((await status(page)).runs).toBe(1);
  }
});

test('Load passes through it once', async ({ page }) => {
  await open(page, { loading: true });
  await watch(page);
  await press(page, '#titleSavesBtn');
  await waitMode(page, 'saves');
  await press(page, '#pasteBox summary');
  // The game's own export of a saved campaign.
  const text = await game(page, (CL, raw) => {
    CL.campaign = CL.save.fromRaw(JSON.parse(raw)).campaign;
    return JSON.stringify(JSON.parse(CL.portable.serialize(CL.campaign))); // compact, as save-export.spec.js
  }, SAVE().crownless_save);
  await page.locator('#importText').fill(text);
  await press(page, '#importTextBtn');
  await passedOnce(page);
});

test('with the face files failing the game opens, and the basic face stands in', async ({ page }) => {
  page.allowedErrors.push(/Failed to load resource: net::ERR_FAILED/);
  await page.route(RECORD, (route) => route.abort());
  await open(page, { loading: true });
  await newGame(page);
  await opened(page);
  expect((await status(page)).painted).toBe(0);
  await first(page, 'hero');
  // At once, or after the retry the loader makes when five seconds have gone by.
  await expect(page.locator((await isWide(page)) ? '#sheetStats .heroPortrait' : '.overviewPortrait')).toHaveAttribute('data-portrait', 'error', { timeout: 8000 });
});

test('with the face files held back the game opens at the limit; an empty frame, then the basic face', async ({ page }) => {
  let release;
  const held = new Promise((r) => (release = r));
  await page.route(RECORD, async (route) => {
    await held;
    await route.continue().catch(() => {});
  });
  await open(page, { loading: true });
  await newGame(page);
  await opened(page);
  expect((await status(page)).last.why).toBe('limit');
  await page.waitForTimeout(100);
  const pics = page.locator('#stage img.contactPortrait');
  if (await pics.count()) {
    const face = pics.first();
    await expect(face).toHaveAttribute('data-portrait', 'loading');
    const frame = await face.getAttribute('src');
    await expect(face).not.toHaveAttribute('src', frame, { timeout: 4000 }); // slow: the basic face after all
  }
  release();
  await expect(pics.first()).toHaveAttribute('data-portrait', 'painted', { timeout: 20_000 });
});

test('P17-31: a first hour asks for less than 10 MB of faces in each kingdom, and ahead only for the lords whose land it is', async ({ page }) => {
  await open(page);
  await newGame(page);
  const seen = await game(page, (CL) => {
    const c = CL.campaign;
    const { startRealm, world } = c;
    const was = world.location;
    const lords = () => CL.ui.facesNeeded(c).at(-1).faces.filter((f) => f.L.crown).length;
    const rows = CL.story.startRealms().map((realm) => {
      c.startRealm = realm;
      const asked = new Set();
      const towns = Object.values(CL.content.table('settlements')).filter((s) => CL.realm.owner(s.id, c) === realm).slice(0, 2);
      const right = towns.every((s) => {
        world.location = s.id;
        for (const g of CL.ui.facesNeeded(c)) for (const f of g.faces) for (const p of CL.gfx.portrait.plan(f.L, f.opts).parts) asked.add(p.join('/'));
        return lords() === Object.values(c.people).filter((p) => p.realm === realm).length;
      });
      const bytes = [...asked].reduce((n, k) => n + CL.gfx.vectorIndex[k.split('/')[0]][k.split('/')[1]], 0);
      return { realm, towns: towns.length, right, bytes };
    });
    world.location = null;
    const road = lords();
    Object.assign(c, { startRealm });
    world.location = was;
    return { rows, road };
  });
  expect(seen.rows).toHaveLength(6);
  for (const r of seen.rows) {
    expect(r, r.realm).toMatchObject({ towns: 2, right: true });
    expect(r.bytes, r.realm).toBeGreaterThan(1e6);
    expect(r.bytes, r.realm).toBeLessThan(10e6);
  }
  expect(seen.road).toBe(0); // on the road none, until the Realm screen shows them
});
