// P17-32: the published site, made as the workflow makes it: it opens without a connection after one visit,
// offers a new version on the main menu only, and never mixes two.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const helpers = require('./helpers');
const { make } = require('../../scripts/make-site');
const { serve } = require('../../scripts/static-server');
const { expect, prepare, open, waitMode, game, press, newGame, expectLayoutSound, fixtureCampaign } = helpers;

const NEXT = '99.1.0';
const test = helpers.test.extend({
  /** Two versions on disk, one for all the tests of a worker. */
  builds: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright reads the names in the braces
    async ({}, use) => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'crownless-offline-'));
      make(path.join(dir, 'now'));
      make(path.join(dir, 'next'), { edit: (f, b) => (f === 'js/core.js' ? Buffer.from(String(b).replace(/CL\.BUILD = '[^']+'/, `CL.BUILD = '${NEXT}'`)) : b) });
      await use(dir);
      fs.rmSync(dir, { recursive: true, force: true });
    },
    { scope: 'worker' },
  ],
  /** A server of its own: `site.version` changes what it serves; `site.broken` is a file it fails to give. */
  site: async ({ builds }, use) => {
    const site = { version: 'now', broken: null };
    const server = serve(() => path.join(builds, site.version), 0);
    const [answer] = server.listeners('request');
    server.removeAllListeners('request');
    server.on('request', (req, res) => (site.broken && req.url.includes(site.broken) ? res.writeHead(503).end() : answer(req, res)));
    await new Promise((r) => (server.listening ? r() : server.once('listening', r)));
    site.url = `http://127.0.0.1:${server.address().port}`;
    await use(site);
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  },
  baseURL: async ({ site }, use) => use(site.url),
});
test.use({ serviceWorkers: 'allow' });

const SAVE = () => ({ storage: { crownless_save: fixtureCampaign('saves-4.2', 'campaign-day20.json') } });
const offline = (page) => game(page, (CL) => CL.offline.status());
const ready = (page) => expect.poll(async () => (await offline(page)).state, { timeout: 20_000 }).toBe('ready');
const build = (page) => game(page, (CL) => CL.BUILD);
const kept = (page) => page.evaluate(async () => (await (await caches.open('crownless-files')).keys()).map((r) => r.url));
const reload = async (page) => {
  await page.reload();
  await waitMode(page, 'title');
};
const lookForUpdate = (page) => page.evaluate(async () => void (await (await navigator.serviceWorker.getRegistration()).update()));

test('after one visit the game opens, fights and saves without a connection', async ({ page, context }) => {
  await open(page);
  await ready(page);
  // Without a connection only faces not met before may be missing (the basic face shows then), nothing else.
  const missing = [];
  page.on('requestfailed', (r) => missing.push(new URL(r.url()).pathname));
  page.allowedErrors.push(/ERR_FAILED/, /Could not load the painted study/);
  await context.setOffline(true);
  await reload(page);
  await newGame(page);
  await game(page, (CL) => {
    CL.campaign.gold = 4321;
    CL.save.write();
    CL.debugTools.stressBattle(20);
  });
  await waitMode(page, 'battle');
  await page.waitForFunction(() => window.Crownless.game.t > 1);
  await reload(page);
  await expect(page.locator('#primaryBtn')).toHaveText('Continue');
  await press(page, '#primaryBtn');
  await page.waitForFunction(() => window.Crownless.game.mode !== 'title');
  expect(await game(page, (CL) => CL.campaign.gold)).toBe(4321);
  expect(missing.filter((u) => !u.startsWith('/art/vectors/'))).toEqual([]);
});

test('a new version is offered on the main menu, changes everything at once, and leaves the save alone', async ({ page, context, site }) => {
  await open(page, SAVE());
  await ready(page);
  const now = await build(page);
  await expect(page.locator('#titleUpdateBtn')).toBeHidden();
  const other = await context.newPage(); // a second tab, playing
  await prepare(other, SAVE());
  await other.goto('/index.html');
  await waitMode(other, 'title');
  await press(other, '#primaryBtn');
  await other.waitForFunction(() => window.Crownless.game.mode !== 'title');

  site.version = 'next';
  await reload(page);
  await expect(page.locator('#titleUpdateBtn')).toBeVisible({ timeout: 20_000 });
  expect(await build(page)).toBe(now); // until it is pressed, the old one, whole
  await expectLayoutSound(page, ['#primaryBtn', '#secondaryBtn', '#titleSavesBtn', '#titleSettingsBtn', '#titleHelpBtn', '#titleUpdateBtn'], { info: ['#titleSave', '#overlayTitle'] });
  const save = await page.evaluate(() => localStorage.getItem('crownless_save'));
  await press(page, '#titleUpdateBtn');
  await page.waitForFunction((v) => window.Crownless?.BUILD === v && window.Crownless.game?.mode === 'title', NEXT);
  expect(await page.evaluate(() => localStorage.getItem('crownless_save'))).toBe(save);
  await expect(page.locator('#titleUpdateBtn')).toBeHidden();
  // The old version is gone, and the new one opens without a connection.
  const names = (await kept(page)).map((u) => new URL(u).pathname);
  expect(new Set(names).size).toBe(names.length);
  await context.setOffline(true);
  await reload(page);
  expect(await build(page)).toBe(NEXT);
  // The other tab went on as it was, and is offered the change on its own main menu.
  expect(await build(other)).toBe(now);
  expect(await game(other, (CL) => CL.game.mode)).not.toBe('title');
  expect((await offline(other)).offered).toBe(true);
  await expect(other.locator('#titleUpdateBtn')).toBeHidden();
});

test('never offered, nor done, away from the main menu', async ({ page, site }) => {
  await open(page, SAVE());
  await ready(page);
  await press(page, '#primaryBtn');
  await page.waitForFunction(() => window.Crownless.game.mode !== 'title');
  site.version = 'next';
  await lookForUpdate(page);
  await expect.poll(async () => (await offline(page)).offered, { timeout: 20_000 }).toBe(true);
  await expect(page.locator('#titleUpdateBtn')).toBeHidden();
  expect(await game(page, (CL) => CL.offline.update())).toBe(false);
});

test('a visit cut off half way keeps nothing half: the next one finishes it', async ({ page, site }) => {
  // The page itself has the file; only the worker's own copy fails, so the page plays on.
  site.broken = 'icons/icon-512.png';
  await open(page);
  await expect.poll(async () => (await offline(page)).state, { timeout: 20_000 }).toBe('failed');
  await press(page, '#titleSettingsBtn');
  await expect(page.locator('#offlineNote')).toContainText('Not ready');
  expect(await page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(false);
  site.broken = null;
  await reload(page);
  await ready(page);
  await press(page, '#titleSettingsBtn');
  await expect(page.locator('#offlineNote')).toContainText('Ready to play');
});

test('an update that cannot be fetched whole changes nothing', async ({ page, site }) => {
  await open(page);
  await ready(page);
  const now = await build(page);
  site.version = 'next';
  site.broken = 'js/core.js';
  await lookForUpdate(page).catch(() => {});
  await expect.poll(() => page.evaluate(async () => !(await navigator.serviceWorker.getRegistration()).installing), { timeout: 20_000 }).toBe(true);
  expect((await offline(page)).offered).toBe(false);
  await reload(page);
  expect(await build(page)).toBe(now);
});

test('faces are kept as they are used, those of the first visit too', async ({ page, context }) => {
  await open(page);
  await game(page, (CL) => void CL.gfx.vectors.prepare([['heads', 'man']]));
  await expect.poll(() => game(page, (CL) => CL.gfx.vectors.status().ready)).toBe(1);
  await ready(page);
  await expect.poll(async () => (await kept(page)).some((u) => u.includes('art/vectors/heads/man.json')), { timeout: 10_000 }).toBe(true);
  await context.setOffline(true);
  await reload(page);
  await game(page, (CL) => void CL.gfx.vectors.prepare([['heads', 'man']]));
  await expect.poll(() => game(page, (CL) => CL.gfx.vectors.status().ready)).toBe(1);
});

test('from the repository itself there is no worker', async ({ page }) => {
  await page.goto(`http://127.0.0.1:${process.env.CROWNLESS_TEST_PORT || 8131}/index.html`);
  await page.waitForFunction(() => window.Crownless?.game?.mode === 'title');
  expect(await offline(page)).toEqual({ state: '', offered: false });
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
});
