// P14-06 (D-P14d): the painted portrait's loading in the game. The street, a battle and the map ask for no
// vector record; a portrait's first open fetches its records, the second reuses them; with the records
// out of reach the bust stays and nothing breaks, and a later open gets them; no image is requested.
const { test, expect, open, waitMode, game, press, newGame } = require('./helpers');

const RECORD = /\/art\/vectors\//;
function watch(page) {
  const seen = { records: [], images: [] };
  page.on('request', (r) => {
    const url = r.url();
    if (RECORD.test(url)) seen.records.push(url.split('/art/vectors/')[1]);
    if (!/^(data|blob):/.test(url) && !/\/icons\//.test(url) && (r.resourceType() === 'image' || /\.(png|jpe?g|gif|webp|avif)(\?|$)/i.test(url))) seen.images.push(url);
  });
  return seen;
}

/** In the page: open a look's painted portrait (192 px), waiting for its records; how long it took. */
const openPortrait = (page) =>
  game(
    page,
    (CL) =>
      new Promise((resolve) => {
        const L = { seed: 9728740, skin: '#f1c9a5', hair: '#d9b36a', beard: '#c9a35a', eyes: '#638399', realm: 'valedorn', lookChosen: true, contract: { hairStyle: 'braided-crown', beardStyle: 'goatee', face: { shape: 'chiseled', eyes: 'natural', nose: 'natural', mouth: 'natural', expression: 'focused' }, markings: [] } };
        const t0 = performance.now();
        const attempt = () => {
          const c = CL.gfx.portrait.canvas(L, 192, { role: 'hero', onSettle: attempt });
          if (c) resolve({ ms: performance.now() - t0, w: c.width });
        };
        attempt();
      }),
  );

test('the street, a battle and the map ask for no vector record', async ({ page }) => {
  const seen = watch(page);
  await open(page);
  await newGame(page);
  seen.records.length = 0; // P14-08: the creator's preview paints the face it begins with
  await press(page, page.locator('#secondaryBtn', { hasText: 'Walk the streets' }));
  await waitMode(page, 'town');
  await page.waitForTimeout(800);
  await game(page, (CL) => {
    CL.combat.startBattle(CL.debugTools.benchDef(40, { reserve: 0 }));
  });
  await waitMode(page, 'battle');
  await page.waitForTimeout(800);
  await game(page, (CL) => CL.ui.changeMode('map'));
  await waitMode(page, 'map');
  await page.waitForTimeout(800);
  expect(seen.records).toEqual([]);
  expect(seen.images).toEqual([]);
});

test('a portrait fetches its records on its first open and reuses them on the second; no image is asked for', async ({ page }) => {
  const seen = watch(page);
  await open(page);
  await newGame(page);
  seen.records.length = 0; // P14-08: the creator's preview paints the face it begins with
  const first = await openPortrait(page);
  expect(first.w).toBeGreaterThan(0);
  const fetched = [...seen.records].sort();
  expect(fetched).toEqual(['faces/man.json', 'beard/goatee.json', 'beard/lip-goatee.json', 'hair/braided-crown.json'].sort());
  const second = await openPortrait(page);
  expect(seen.records.length).toBe(fetched.length);
  expect(second.ms).toBeLessThan(first.ms);
  expect(seen.images).toEqual([]);
});

test('with the records out of reach the bust stays and nothing breaks; a later open gets them', async ({ page }) => {
  await page.route(RECORD, (route) => route.abort());
  page.allowedErrors.push(/Failed to load resource: net::ERR_FAILED/); // the refused requests themselves
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await open(page);
  await newGame(page);
  const drawn = () =>
    game(
      page,
      (CL) =>
        new Promise((resolve) => {
          const L = { ...CL.gfx.fig.heroFrom(CL.campaign.character, CL.campaign.equipment) };
          const cv = document.createElement('canvas');
          let busts = 0;
          const bust = CL.gfx.ui.portrait;
          CL.gfx.ui.portrait = (...a) => {
            busts++;
            return bust(...a);
          };
          const attempt = (last) => {
            const state = CL.gfx.portrait.draw(cv.getContext('2d'), 0, 0, 96, L, { role: 'hero', onSettle: () => attempt(true) });
            if (state !== 'loading' || last) {
              // ready, or failed (now or recently: P14-08's creator may have asked first), or settled
              CL.gfx.ui.portrait = bust;
              resolve({ state, busts, loader: CL.gfx.vectors.status() });
            }
          };
          attempt(false);
        }),
    );
  const off = await drawn();
  expect(off.state).not.toBe('ready');
  expect(off.busts).toBeGreaterThan(0);
  expect(off.loader.failures).toBeGreaterThan(0);
  await page.unroute(RECORD);
  await page.waitForTimeout(5200); // the loader asks again after RETRY_MS
  const on = await drawn();
  expect(on.state).toBe('ready');
  expect(errors).toEqual([]);
});
