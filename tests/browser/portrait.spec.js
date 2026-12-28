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

/**
 * UX-DOCK: the town's contact portraits load their records too; wait until they are all painted and nothing
 * more is asked for. P16-T: a quiet moment alone is not enough: a record let go before its face is painted
 * is asked for again. P17-13: those on the page now; a face under More people waits until it is seen.
 */
async function townFaces(page, seen) {
  await page.waitForFunction(() => {
    const faces = [...document.querySelectorAll('#townMainPeople img.contactPortrait')];
    return faces.length > 0 && faces.every((f) => f.dataset.portrait === 'painted');
  }, null, { timeout: 20_000 });
  for (let n = -1; n !== seen.records.length; ) {
    n = seen.records.length;
    await page.waitForTimeout(750);
  }
}

test('the street, a battle and the map ask for no vector record', async ({ page }) => {
  const seen = watch(page);
  await open(page);
  await newGame(page);
  await townFaces(page, seen);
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
  await townFaces(page, seen);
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

// P14-09 (the modular-face pilot): one head plate and a part per group, each its own record. Swapping the
// nose fetches the nose alone; each swap repaints one band (the eyes above the nose above the mouth).
test('modular faces: the plate and its parts load; each swap fetches and repaints only its own part', async ({ page }) => {
  const seen = watch(page);
  await open(page);
  seen.records.length = 0;
  const paint = (face) =>
    game(
      page,
      (CL, face) =>
        new Promise((resolve) => {
          const L = { seed: 41, female: true, skin: '#c98f63', eyes: '#5a6e48', realm: 'valedorn', lookChosen: true, contract: { hairStyle: 'bald', beardStyle: 'clean', markings: [], face: { shape: 'oval', expression: 'easy', ...face } } };
          const attempt = () => {
            const c = CL.gfx.portrait.canvas(L, 240, { role: 'hero', faces: 'modular', context: 'list' });
            if (!c) return setTimeout(attempt, 50);
            window.__faces ||= [];
            window.__faces.push(c.getContext('2d').getImageData(0, 0, c.width, c.height));
            resolve(window.__faces.length - 1);
          };
          attempt();
        }),
      face,
    );
  const a = await paint({ eyes: 'almond', nose: 'straight', mouth: 'natural' });
  expect([...seen.records].sort()).toEqual(['eyes/almond.json', 'heads/oval.json', 'mouth/natural.json', 'nose/straight.json']);
  seen.records.length = 0;
  const b = await paint({ eyes: 'almond', nose: 'broad', mouth: 'natural' });
  expect(seen.records).toEqual(['nose/broad.json']);
  // Where each swap changes the portrait: one band each, the eyes above the nose above the mouth.
  const band = (i, j) =>
    game(
      page,
      (_CL, [i, j]) => {
        const x = window.__faces[i];
        const y = window.__faces[j];
        const per = [];
        for (let r = 0; r < x.height; r++) {
          let n = 0;
          for (let k = r * x.width * 4; k < (r + 1) * x.width * 4; k++) if (Math.abs(x.data[k] - y.data[k]) > 12) n++;
          per.push(n);
        }
        const total = per.reduce((a, b) => a + b, 0);
        const mid = per.reduce((a, n, r) => a + n * r, 0) / Math.max(1, total);
        const near = per.reduce((a, n, r) => a + (Math.abs(r - mid) < x.height * 0.12 ? n : 0), 0);
        return { total, mid: mid / x.height, near: near / Math.max(1, total) };
      },
      [i, j],
    );
  const c = await paint({ eyes: 'hooded', nose: 'straight', mouth: 'natural' });
  const d = await paint({ eyes: 'almond', nose: 'straight', mouth: 'thin' });
  const nose = await band(a, b);
  const eyes = await band(a, c);
  const mouth = await band(a, d);
  for (const s of [nose, eyes, mouth]) {
    expect(s.total).toBeGreaterThan(300);
    expect(s.near).toBeGreaterThan(0.85);
  }
  expect(eyes.mid).toBeLessThan(nose.mid);
  expect(nose.mid).toBeLessThan(mouth.mid);
  // The second head shape: its own plate, the same parts. The face's middle (eyes, nose, mouth) stays.
  seen.records.length = 0;
  const e = await paint({ shape: 'square', eyes: 'almond', nose: 'straight', mouth: 'natural' });
  expect(seen.records).toEqual(['heads/square.json']);
  // A shape without a plate moves the jaw in code: nothing fetched, and the face's middle stays too.
  seen.records.length = 0;
  const f = await paint({ shape: 'tapered', eyes: 'almond', nose: 'straight', mouth: 'natural' });
  expect(seen.records).toEqual([]);
  const moved = (i, j) =>
    game(
    page,
    (_CL, [i, j]) => {
      const x = window.__faces[i];
      const y = window.__faces[j];
      let inner = 0;
      let outer = 0;
      for (let r = 0; r < x.height; r++)
        for (let q = 0; q < x.width; q++) {
          const k = (r * x.width + q) * 4;
          let diff = false;
          for (let c = 0; c < 4; c++) if (Math.abs(x.data[k + c] - y.data[k + c]) > 12) diff = true;
          if (!diff) continue;
          if (q > x.width * 0.36 && q < x.width * 0.64 && r > x.height * 0.3 && r < x.height * 0.72) inner++;
          else outer++;
        }
      return { inner, outer };
    },
    [i, j],
  );
  for (const head of [await moved(a, e), await moved(a, f)]) {
    expect(head.outer).toBeGreaterThan(300);
    expect(head.inner).toBeLessThan(head.outer * 0.05);
  }
  expect(seen.images).toEqual([]);
});
