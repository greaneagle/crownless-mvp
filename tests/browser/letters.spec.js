// P17-14: the game's lettering. No letter is taken for another at the smallest size the game uses, the
// name is never cut off, and the first screen opens in the game's own faces even when they come late.
const { test, expect } = require('@playwright/test');
const { open } = require('./helpers');

test('letters: Il1, O0, C, rn and m are told apart at the smallest size, in both faces', async ({ page }) => {
  await open(page);
  const alike = await page.evaluate(() => {
    const { FACES } = window.Crownless.settings;
    const K = 3; // a phone's screen draws three dots a pixel
    const drawn = (text, font) => {
      const c = document.createElement('canvas');
      c.width = 90;
      c.height = 60;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.scale(K, K);
      x.font = font;
      x.fillText(text, 2, 14);
      const d = x.getImageData(0, 0, 90, 60).data;
      return Array.from({ length: d.length / 4 }, (_, i) => d[i * 4 + 3] / 255);
    };
    const out = [];
    for (const [weight, face] of [['bold', FACES.title], ['normal', FACES.reading], ['bold', FACES.reading]]) {
      const font = `${weight} 9px ${face}`;
      for (const [a, b] of [['I', 'l'], ['I', '1'], ['l', '1'], ['O', '0'], ['C', 'O'], ['rn', 'm'], ['5', 'S'], ['8', 'B']]) {
        const [p, q] = [drawn(a, font), drawn(b, font)];
        const ink = Math.min(...[p, q].map((l) => l.reduce((n, v) => n + v, 0)));
        const apart = p.reduce((n, v, i) => n + Math.abs(v - q[i]), 0) / ink;
        out.push({ pair: `${a} ${b}`, font, apart: Math.round(apart * 100) / 100 });
      }
    }
    return out;
  });
  // How much ink differs. In the old pixel face C and O were 0.03 apart and O and 0 not at all; here C and O are 0.34.
  expect(alike.filter((x) => x.apart < 0.25)).toEqual([]);
});

test('letters: the name on the main menu is whole, at every text size', async ({ page }) => {
  for (const textSize of ['small', 'normal', 'large', 'larger']) {
    await open(page, { settings: { textSize } });
    const r = await page.evaluate(() => {
      const el = document.querySelector('#overlayTitle');
      const words = document.createRange();
      words.selectNodeContents(el);
      const text = words.getBoundingClientRect();
      const box = el.closest('.modal').getBoundingClientRect();
      return { over: Math.round(text.right - box.right), face: getComputedStyle(el).fontFamily };
    });
    expect(r.over, `${textSize}: the name ends inside its panel`).toBeLessThanOrEqual(0);
    expect(r.face).toMatch(/^Alegreya,/);
  }
});

test('letters: a slow connection holds the first screen until the lettering is here', async ({ page }) => {
  await page.route('**/*.woff2', async (route) => {
    await new Promise((r) => setTimeout(r, 700));
    await route.continue();
  });
  await page.addInitScript(() => {
    window.atOpen = null;
    // From the start: the game's scripts run before DOMContentLoaded.
    new MutationObserver(() => {
      const stage = document.querySelector('#stage');
      if (window.atOpen || !stage || stage.dataset.loading) return;
      window.atOpen = [...document.fonts].map((f) => `${f.family} ${f.weight} ${f.status}`.replaceAll('"', ''));
    }).observe(document, { attributes: true, childList: true, subtree: true });
  });
  await open(page);
  expect((await page.evaluate(() => window.atOpen)).sort()).toEqual(['Alegreya 700 loaded', 'Alegreya Sans 400 loaded', 'Alegreya Sans 700 loaded']);
});

test('letters: without the font files the game still opens', async ({ page }) => {
  await page.route('**/*.woff2', (route) => route.abort());
  await open(page);
  await expect(page.locator('#primaryBtn')).toBeVisible();
});
