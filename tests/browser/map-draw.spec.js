// P16-06: the map opens on land already painted, and the land's index changes no pixel.
const { test, expect, open, newGame, toMap, game } = require('./helpers');

test('the land and its first tiles are ready before the map opens', async ({ page }) => {
  await open(page);
  await newGame(page);
  // The whole land small comes right after the opening view's own tiles (P16-07): once it is kept, all are.
  await expect.poll(() => game(page, (CL) => Boolean(CL.gfx.mapLandscape.stats()?.overview)), { timeout: 40_000 }).toBe(true);
  await game(page, (CL) => {
    window.__bakes = 0;
    const begin = CL.perf.begin;
    CL.perf.begin = (n) => {
      if (n === 'map.tileBake' || n === 'map.build' || n === 'map.overview') window.__bakes++;
      return begin(n);
    };
  });
  await toMap(page);
  await expect.poll(() => game(page, (CL) => Boolean(CL.gfx.mapLandscape.stats().lastDraw))).toBe(true);
  expect(await page.evaluate(() => window.__bakes)).toBe(0);
});

test('tiles painted from the index equal tiles painted from the whole lists', async ({ page }) => {
  await open(page);
  await newGame(page);
  await toMap(page);
  const same = await game(page, (CL) => {
    const L = CL.gfx.mapLandscape;
    const V = CL.mapView;
    window.requestAnimationFrame = () => 0; // the loop stops: only the pictures below are drawn
    const shot = (z, cx, cy, index) => {
      L.reset();
      L.options.index = index;
      const c = document.createElement('canvas');
      Object.assign(c, { width: 960, height: 540 });
      const x = c.getContext('2d', { willReadFrequently: true });
      Object.assign(V.state, { zoom: z, cx, cy, following: false });
      V.clamp();
      L.draw(x, CL.world.map(), V, 1, 0);
      return x.getImageData(0, 0, 960, 540).data;
    };
    const out = [];
    for (const [z, x, y] of [[1.6, 279, 20], [2.4, 110, 95], [4.2, 177, 185], [7, 100, 13]]) {
      const [a, b] = [shot(z, x, y, true), shot(z, x, y, false)];
      out.push(a.every((v, i) => v === b[i]));
    }
    return out;
  });
  expect(same).toEqual([true, true, true, true]);
});
