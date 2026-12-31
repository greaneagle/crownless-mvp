// P17-29: the story's end on screen: its pictures, what became of everyone, the company, the count to keep;
// Ride on, Main menu, and the Journal's way back to it. And the three of the opening, met on the road.
const { test, expect } = require('@playwright/test');
const { prepare, game, waitMode, expectLayoutSound } = require('./helpers');

test.describe.configure({ timeout: 90_000 });

async function start(page, settings = {}) {
  await prepare(page, { settings });
  await page.goto('/');
  await waitMode(page, 'title');
  await game(page, (CL) => {
    CL.game.newGame = true;
    CL.character.begin({ name: 'Tester', origin: 'farmhand', realm: 'valedorn', plain: true });
  });
}
async function finish(page, key, { soldiers = 3, mates = [], bereft = false } = {}) {
  await game(page, (CL, { key, soldiers, mates, bereft }) => {
    const c = CL.campaign;
    const F = CL.story.state(c).flags;
    for (const id of mates) id === 'mara' ? CL.companion.join(c, id) : CL.retinue.join(c, id);
    if (mates.includes('mara')) F.mara_saved = true;
    if (bereft) F.mara_gone = 'fell';
    F.q2_choice = key === 'compromise' ? 'kept' : key;
    for (let i = 0; i < soldiers + 1; i++) CL.save.addSoldier(c, i % 2 ? 'hunter' : 'footman');
    CL.events.emit(c, 'SoldierKilled', { soldier: c.roster.pop(), encounterName: 'The Cart Robbers', win: true, kills: 1 });
    CL.story.state(c).quests.q4 = { status: 'active', stage: 'q4_terms', notes: [], startedDay: 0, stageDay: 0 };
    CL.story.apply([{ complete: 'q4' }, { ending: key, quest: 'q4' }], c, { quest: 'q4' });
  }, { key, soldiers, mates, bereft });
  await waitMode(page, 'ending');
}
const at = (page) => page.locator('#endingScreen').getAttribute('data-page');

for (const [key, scenes, o] of [
  ['crown', ['tent', 'fort', 'home', 'fire'], { mates: ['mara', 'sigrun', 'livia'], soldiers: 30 }],
  ['rival', ['tent', 'fort', 'home', 'fire'], { bereft: true, soldiers: 1 }],
  ['compromise', ['tent', 'fort', 'road', 'fire'], { soldiers: 3 }],
]) {
  test(`the ${key} ending: every page is whole, clear of the buttons, and nothing overflows`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await start(page);
    await finish(page, key, o);
    for (const scene of scenes) {
      await expect(page.locator('#endingPicture')).toHaveAttribute('data-scene', scene);
      expect(await page.locator('#endingPicture').getAttribute('aria-label')).not.toMatch(/[{}]/);
      await expect(page.locator('#endingWords p')).toHaveText(/\w/);
      // The words stay in the picture's quiet lower part, and beside the buttons, not under them.
      const box = await page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        const [stage, p, next, back] = ['#endingScreen', '#endingWords p', '#endingNext', '#endingBack'].map(r);
        return { top: (p.top - stage.top) / stage.height, over: p.bottom > stage.bottom + 1, next: p.right > next.left + 1, back: p.left < back.right - 1 };
      });
      expect(box, `${key} ${scene}`).toMatchObject({ over: false, next: false, back: false });
      expect(box.top, `${key} ${scene}`).toBeGreaterThan(0.68);
      await expectLayoutSound(page, ['#endingNext', '#endingBack']);
      await page.click('#endingNext');
    }
    expect(await at(page)).toBe('became');
    const people = page.locator('.endingPeople li');
    expect(await people.count()).toBe(4 + (o.mates || []).length + (o.bereft ? 1 : 0));
    // Every face is painted.
    await expect.poll(() => page.locator('.endingPeople img').evaluateAll((l) => l.filter((i) => !i.getAttribute('src') || i.src.startsWith('data:image/svg')).length)).toBe(0);
    await page.click('#endingNext');
    await expect(page.locator('#endingWords')).toContainText('against the Cart Robbers');
    await page.click('#endingNext');
    await expect(page.locator('.endingCount')).toContainText('Days on the road');
    await expectLayoutSound(page, ['#endingRide', '#endingMenu', '#endingCopy', '#endingBack']);
    expect(errors).toEqual([]);
  });
}

test('Ride on goes back to the road; the Journal shows the end again, also after a reload', async ({ page }) => {
  await start(page);
  await finish(page, 'compromise');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#endingAt')).toHaveText('2 of 7');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#endingAt')).toHaveText('1 of 7');
  await page.keyboard.press('Escape'); // to the last page, not out
  expect(await at(page)).toBe('tale');
  await page.click('#endingRide');
  await expect(page.locator('#endingScreen')).toHaveCount(0);
  expect(await game(page, (CL) => CL.game.mode)).not.toBe('ending');
  await game(page, (CL) => CL.save.write());
  await page.reload();
  await waitMode(page, 'title');
  await page.click('#primaryBtn');
  await page.waitForFunction(() => !['title', 'create'].includes(window.Crownless.game.mode));
  await game(page, (CL) => CL.ui.openJournal());
  await page.click('#journalEndingBtn');
  await waitMode(page, 'ending');
  await expect(page.locator('#endingScreen > h2')).toHaveText('The Road Peace');
  await page.keyboard.press('Escape');
  await waitMode(page, 'journal');
  expect(await game(page, (CL) => CL.campaign.chronicle.filter((e) => e.kind === 'ending').length)).toBe(1);
});

test('Main menu leaves from the last page, and Continue goes on with the world', async ({ page }) => {
  await start(page);
  await finish(page, 'crown');
  await page.keyboard.press('Escape');
  await page.click('#endingMenu');
  await waitMode(page, 'title');
  await expect(page.locator('#endingScreen')).toHaveCount(0);
  await page.click('#primaryBtn');
  await page.waitForFunction(() => !['title', 'create', 'ending'].includes(window.Crownless.game.mode));
});

test('the tale can be copied as text, or taken by hand where there is no clipboard', async ({ page }) => {
  await start(page, { reducedEffects: true });
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (t) => {
      window.kept = t;
    } } });
  });
  await finish(page, 'rival');
  await page.keyboard.press('Escape');
  await page.click('#endingCopy');
  await expect(page.locator('#endingCopy')).toHaveText('Copied');
  expect(await page.evaluate(() => window.kept)).toMatch(/CROWNLESS: The Remnant Takes Greywall[\s\S]*Served to the end/);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }));
  await page.click('#endingCopy');
  await expect(page.locator('#endingText')).toHaveValue(/What became of them/);
});

test('the driver, the witness and the giver meet you once each, as you leave a town or a fight', async ({ page }) => {
  await start(page);
  await game(page, (CL) => {
    CL.campaign.gold = 100;
    CL.story.apply([{ recruit: '@crown', name: '@witness' }], CL.campaign, {});
  });
  for (const [quest, stage, from, answer, flag] of [
    ['q2', 'q2_choose', 'leave', /stronger axle/, ['driver_word', 'axle']],
    ['q4', 'q4_declare', 'result', /place is with us/, ['witness_word', 'stay']],
    ['q4', 'q4_terms', 'result', /speak for/, ['giver_word', 'promised']],
  ]) {
    await game(page, (CL, { quest, stage, from }) => {
      CL.story.state(CL.campaign).quests = { [quest]: { status: 'active', stage, notes: [], startedDay: 0, stageDay: 0 } };
      if (from === 'leave') return CL.town.leave();
      CL.campaign.world.location = null;
      CL.game.mode = 'result';
      CL.ui.changeMode('map');
    }, { quest, stage, from });
    await waitMode(page, 'talk');
    await page.locator('#talkOptions button, #overlay button').filter({ hasText: answer, visible: true }).first().click();
    await waitMode(page, 'map');
    expect(await game(page, (CL, k) => CL.story.state(CL.campaign).flags[k], flag[0])).toBe(flag[1]);
    await game(page, (CL) => {
      CL.game.mode = 'result';
      CL.ui.changeMode('map');
    });
    expect(await game(page, (CL) => CL.game.mode), 'only once').toBe('map');
  }
  expect(await game(page, (CL) => CL.campaign.gold)).toBe(90);
});
