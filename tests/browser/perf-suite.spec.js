// P16-00 (D-P16g): Debug → Performance, desktop and phone. The section opens; one short scene runs from its
// button, the campaign comes back as it was, the panel reopens on the report, and Copy results and
// Download results give it; the switches list the existing one. The older Debug measures still work: the
// map drawing test, the map stress test and the battle benchmark.
const fs = require('node:fs');
const { test, expect, open, waitMode, game, press, newGame, toMap, debug } = require('./helpers');

/** Show the Debug button (the tests play with developer tools hidden) and open Debug → Performance. */
async function openPerformance(page) {
  await page.evaluate(() => {
    document.querySelector('#stage').dataset.dev = 'on';
  });
  if (await page.locator('#cheatPanel').isHidden()) await press(page, '#cheatBtn');
  const sec = page.locator('#perfSection');
  await expect(sec).toBeVisible();
  return sec;
}

test('Debug → Performance runs a scene, puts everything back, and gives the report to copy and download', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page);
  await newGame(page);
  await toMap(page);
  const before = await game(page, (CL) => ({ campaign: JSON.stringify(CL.campaign), cap: CL.combat.BATTLE.activeCap, settings: localStorage.getItem('crownless_settings') }));
  const sec = await openPerformance(page);
  await expect(sec.locator('[data-perf="quick"]')).toHaveText(/^Quick test \(about \d+ min\)$/);
  await expect(sec.locator('[data-perf="full"]')).toHaveText(/^Full test \(about \d+ min\)$/);
  await expect(sec.locator('[data-perf="copy"]')).toBeDisabled();
  await expect(sec.locator('#perfScene option')).toHaveCount(await game(page, (CL) => CL.perf.SCENES.length));
  await expect(sec.locator('#perfSwitches input')).toHaveCount(1); // field.bakeGround, until later tasks add theirs
  // Test setup: a scene of a second and a half, not thirteen (the flow is under test, not the numbers).
  await game(page, (CL) => Object.assign(CL.perf.TIMES.quick, { warm: 0.5, seconds: 1.5 }));
  await sec.locator('#perfScene').selectOption('battle-small-40');
  await press(page, sec.locator('[data-perf="one"]'));
  await expect(page.locator('#cheatPanel')).toBeHidden();
  await waitMode(page, 'battle');
  // Done: back on the map, the panel open again on the report.
  await expect(page.locator('#perfResults')).toContainText('Battle 40 mixed, Small field', { timeout: 30_000 });
  await expect(page.locator('#cheatPanel')).toBeVisible();
  await waitMode(page, 'map');
  const after = await game(page, (CL) => ({ campaign: JSON.stringify(CL.campaign), cap: CL.combat.BATTLE.activeCap, settings: localStorage.getItem('crownless_settings') }));
  expect(after).toEqual(before);
  const rep = await game(page, (CL) => CL.perf.last());
  expect(rep.rows.map((r) => r.id)).toEqual(['battle-small-40']);
  expect(rep.rows[0].frames).toBeGreaterThan(10);
  expect(Object.keys(rep.rows[0].stages)).toContain('figures.baked');
  expect(rep.device.canvas).toMatch(/^\d+×\d+$/);
  // Copy results: the text report on the clipboard.
  await expect(sec.locator('[data-perf="copy"]')).toBeEnabled();
  await press(page, sec.locator('[data-perf="copy"]'));
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toMatch(/^Crownless performance · one:battle-small-40 · /);
  const text = await page.evaluate(() => navigator.clipboard.readText());
  expect(text).toMatch(/\nbattle-small-40 \| /);
  // Download results: the full JSON.
  const [file] = await Promise.all([page.waitForEvent('download'), press(page, sec.locator('[data-perf="download"]'))]);
  expect(file.suggestedFilename()).toMatch(/^crownless-perf-.+\.json$/);
  const json = JSON.parse(fs.readFileSync(await file.path(), 'utf8'));
  expect(json.kind).toBe('crownless-perf');
  expect(json.rows[0].id).toBe('battle-small-40');
  // Kept on the device: one past report, listed.
  await expect(sec.locator('#perfPast option')).toHaveCount(1);
});

test('the older Debug measures still work: map drawing, map stress and the battle benchmark', async ({ page }) => {
  await open(page);
  await newGame(page);
  await toMap(page);
  await debug(page, '[data-cheat="mapTest"]');
  await expect.poll(() => game(page, (CL) => Boolean(CL.game.mapTestResult)), { timeout: 30_000 }).toBe(true);
  await debug(page, '[data-cheat="mapStress"][data-n="80"]');
  await expect.poll(() => game(page, (CL) => Boolean(CL.game.mapStressResult)), { timeout: 30_000 }).toBe(true);
  await game(page, (CL) => Object.assign(CL.debugTools.BENCH, { sizes: [40], seconds: 1 }));
  await debug(page, '[data-cheat="benchmark"]');
  await waitMode(page, 'result', 30_000);
  expect(await game(page, (CL) => CL.game.result.practice.rows.map((r) => r.cap))).toEqual([40]);
});
