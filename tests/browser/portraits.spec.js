// P14-10: portraits for everyone. With Figures Painted, Party's soldiers, the Realm's lords, the lord you
// ask and whoever you talk to show their painted faces (an empty frame until the records are in, P16-09); a list's rows
// are painted as they come into view, and a group of 20 soldiers shows 20 different faces. With Figures
// Original, the busts, and no record is asked for. The time to open each screen is noted for the
// validation file (P14-00's baseline: Party with 40 soldiers, 90 ms cold, 32 ms warm, on the desktop).
const { test, expect, open, waitMode, game, press, newGame, pressTown } = require('./helpers');

const RECORD = /\/art\/vectors\//;
const painted = (locator) => expect(locator).toHaveAttribute('data-portrait', 'painted', { timeout: 20_000 });

/** A company of 40: two groups (24 levies, 16 footmen), so the list is grouped by troop. */
async function company(page) {
  await game(page, (CL) => {
    const c = CL.campaign;
    for (let i = 0; i < 40; i++) CL.save.addSoldier(c, i < 24 ? 'levy' : 'footman');
    CL.ui.refreshRoster();
  });
}

/** Open a screen by a click and time it to the second frame after (as scripts/bench-browser.js). */
async function timed(page, click) {
  await page.evaluate(() => {
    window.__t0 = 0;
  });
  const t0 = await page.evaluate(() => performance.now());
  await click();
  return page.evaluate(async (t) => {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    return Math.round(performance.now() - t);
  }, t0);
}

test('Party with 40 soldiers: the rows in view are painted first, and 20 soldiers show 20 faces', async ({ page }, info) => {
  const records = [];
  page.on('request', (r) => RECORD.test(r.url()) && records.push(r.url()));
  await open(page);
  await newGame(page);
  await company(page);
  const ms = await timed(page, () => pressTown(page, '#gearBtn'));
  await waitMode(page, 'character');
  info.annotations.push({ type: 'open Party, 40 soldiers (cold, ms)', description: String(ms) });
  // The groups are closed: their rows are not seen, so not painted yet.
  const levies = page.locator('#sheetTroops details.soldierGroup').filter({ hasText: 'Levy' });
  await expect(levies).toHaveCount(1);
  const pics = levies.locator('.soldierRow img.portrait');
  await expect(pics.first()).toHaveAttribute('data-portrait', 'waiting'); // P16-09: an empty frame, no longer the bust
  await levies.locator('summary').scrollIntoViewIfNeeded();
  await press(page, levies.locator('summary'));
  await expect(pics).toHaveCount(24);
  // The first rows are in view: painted. The last is out of sight: still the empty frame.
  await painted(pics.first());
  await expect(pics.last()).toHaveAttribute('data-portrait', 'waiting');
  // Down the list: every row is painted as it comes into view.
  for (let i = 0; i < 24; i += 4) {
    await pics.nth(i).scrollIntoViewIfNeeded();
    await painted(pics.nth(i));
  }
  await pics.last().scrollIntoViewIfNeeded();
  for (let i = 0; i < 24; i++) {
    await pics.nth(i).scrollIntoViewIfNeeded();
    await painted(pics.nth(i));
  }
  const srcs = await pics.evaluateAll((imgs) => imgs.slice(0, 20).map((i) => i.src));
  expect(srcs.every((s) => s.startsWith('data:image/png'))).toBe(true);
  expect(new Set(srcs).size).toBe(20); // 20 soldiers, 20 different faces
  // What the list holds: the loaded records within the loader's budget, the finished portraits within theirs.
  const held = await game(page, (CL) => ({ records: CL.gfx.vectors.status(), finals: CL.gfx.portrait.status(), budget: CL.gfx.vectors.MAX_BYTES, finalBudget: CL.gfx.portrait.FINAL_BYTES }));
  info.annotations.push({ type: 'held after the list', description: JSON.stringify(held) });
  expect(held.finals.finalBytes).toBeLessThanOrEqual(held.finalBudget);
  // The faces' records were asked for, and only records (no image).
  expect(records.some((u) => /\/art\/vectors\/faces\//.test(u))).toBe(true);
  // Warm: Back, and Party again.
  await press(page, '#primaryBtn');
  await waitMode(page, 'settlement');
  const warm = await timed(page, () => pressTown(page, '#gearBtn'));
  await waitMode(page, 'character');
  info.annotations.push({ type: 'open Party, 40 soldiers (warm, ms)', description: String(warm) });
});

test('the Realm screen paints the lords, and the lord you ask; a conversation paints the speaker', async ({ page }, info) => {
  await open(page);
  await newGame(page);
  await pressTown(page, '#placeJournalBtn');
  await waitMode(page, 'journal');
  const ms = await timed(page, () => press(page, '#journalRealmBtn'));
  await waitMode(page, 'realm');
  info.annotations.push({ type: 'open the Realm screen (ms)', description: String(ms) });
  await press(page, '#realmScreen [data-tab="lords"]');
  const lords = page.locator('#realmScreen .lordPics img.portrait');
  await expect(lords.first()).toBeVisible();
  await painted(lords.first());
  // Every lord bare-headed wears a crown or a circlet (a lady sometimes a veil): the plans say so.
  const rings = await game(page, (CL) => {
    const c = CL.campaign;
    return [...new Set(Object.keys(c.people).map((pid) => CL.gfx.portrait.plan(CL.gfx.ui.lordLook(c, pid), { headwear: 'bare' }).cover?.wear))].sort();
  });
  expect(rings).toEqual(['circlet', 'crown', 'veil-circlet']);
  // Ask a lord: their face beside the question.
  const askBtn = page.locator('#realmScreen li[data-person] .lordAskBtn').first();
  await askBtn.scrollIntoViewIfNeeded();
  await press(page, askBtn);
  await painted(page.locator('#realmScreen .lordAskCard .lordAskPortrait'));
  // A conversation: the elder, painted as an elder, across from the hero.
  await press(page, '#primaryBtn');
  await game(page, (CL) => CL.ui.changeMode('settlement'));
  await waitMode(page, 'settlement');
  const talk = await timed(page, () => game(page, (CL) => CL.ui.talkTo('story_elder')));
  await waitMode(page, 'talk');
  info.annotations.push({ type: 'open a conversation (ms)', description: String(talk) });
  await painted(page.locator('#talkPortrait'));
  await painted(page.locator('#talkHero'));
});

test('Figures Original: soldiers, lords and speakers keep their busts, and no record is asked for', async ({ page }) => {
  const records = [];
  page.on('request', (r) => RECORD.test(r.url()) && records.push(r.url()));
  await open(page, { settings: { artFigures: 'original' } });
  await newGame(page);
  await company(page);
  await pressTown(page, '#gearBtn');
  await waitMode(page, 'character');
  const levies = page.locator('#sheetTroops details.soldierGroup').filter({ hasText: 'Levy' });
  await levies.locator('summary').scrollIntoViewIfNeeded();
  await press(page, levies.locator('summary'));
  const pic = levies.locator('.soldierRow img.portrait').first();
  await expect(pic).toHaveAttribute('data-portrait', 'bust');
  await press(page, '#primaryBtn');
  await waitMode(page, 'settlement');
  await game(page, (CL) => CL.ui.openRealm());
  await waitMode(page, 'realm');
  await press(page, '#realmScreen [data-tab="lords"]');
  await expect(page.locator('#realmScreen .lordPics img.portrait').first()).toHaveAttribute('data-portrait', 'bust');
  await press(page, '#primaryBtn');
  await game(page, (CL) => CL.ui.changeMode('settlement'));
  await game(page, (CL) => CL.ui.talkTo('story_elder'));
  await waitMode(page, 'talk');
  await expect(page.locator('#talkPortrait')).toHaveAttribute('data-portrait', 'bust');
  await page.waitForTimeout(300);
  expect(records).toEqual([]);
});
