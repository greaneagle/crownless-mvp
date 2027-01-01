// P17-28: the Realms screen at a glance, by real input at desktop and phone size: the map of powers and what
// needs you (each line opens the place to act), a realm's houses as trees with a card for each lord, and the ring
// of realms. (What they say is tests/realm-view.test.js's; today's lists are realm.spec.js's.)
const { test, expect, open, waitMode, game, press, newGame, toMap, dock, realmPage, isTouch } = require('./helpers');

/** Late in a war: sworn to Valedorn, with a besieged fort, a restless village, a summons and a petition. */
const late = (page) => game(page, (CL) => {
  const c = CL.campaign;
  const R = CL.realm;
  const id = (k) => Object.keys(c.people).find((p) => c.people[p].key === k);
  Object.assign(c.allegiance, { kind: 'vassal', realm: 'valedorn', since: c.day, window: { start: c.day, days: 4 } });
  R.setRelation(c, 'valedorn', 'aurelian', 'war', 'test');
  R.setRelation(c, 'valedorn', 'hrothmark', 'tension', 'test');
  for (const sid of ['greywall_fort', 'brackenfield']) {
    R.transfer(c, sid, { holder: 'player', willing: true, reason: 'test' });
    CL.fiefs.ensure(c, sid);
  }
  c.holdings.brackenfield.unrest = CL.fiefs.RULES.unrest.warn + 5;
  CL.diplomacy.sign(c, 'alliance', 'valedorn', 'vessaro', { against: 'aurelian' });
  CL.diplomacy.sign(c, 'truce', 'valedorn', 'hrothmark');
  CL.diplomacy.sign(c, 'trade', 'aurelian', 'ostrand');
  c.sieges.push({ id: 90, sid: 'greywall_fort', realm: 'aurelian', by: 'ai', lords: [], relief: [], phase: 'encircled', began: c.day, gatherBy: null, lastDay: Math.floor(c.day), steppedTo: c.day, log: [] });
  CL.nobles.note(c, id('hamon_greymantle'), 'player', 'took_fief');
  CL.nobles.state(c).petitions.push({ id: 77, lord: id('avice_westmere'), kind: 'loan', amount: 120, day: c.day, until: c.day + 7, accepted: false });
  CL.nobles.state(c).summons = { realm: 'valedorn', sid: 'ashgate_fort', siegeId: 91, day: c.day, answered: false };
  c.gold = 1000;
});

async function realms(page, setup = late) {
  await open(page);
  await newGame(page);
  await toMap(page);
  if (setup) await setup(page);
  await dock(page, 'journal');
  await waitMode(page, 'journal');
  await press(page, '#journalRealmBtn');
  await waitMode(page, 'realm');
}

/** What is cut off or needs scrolling, by its class. */
const overflowing = (page, what) => page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => e.getClientRects().length && (e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1)).map((e) => `${e.className || e.id} ${e.scrollWidth - e.clientWidth},${e.scrollHeight - e.clientHeight}`), what);

test('World: the first page, without scrolling: the powers, and what needs you, the most pressing first', async ({ page }) => {
  await realms(page);
  await expect(page.locator('#wideBar [data-tab="world"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#wideBar button')).toHaveText(['World', 'People', 'Diplomacy', 'You', 'All details']);
  const needs = page.locator('#realmScreen .need');
  await expect(needs).toHaveCount(4);
  await expect(needs.first()).toContainText('Greywall Fort is under siege');
  expect(await needs.evaluateAll((l) => l.map((e) => e.dataset.need))).toEqual(['siege', 'summons', 'petition', 'fief']);
  expect(await overflowing(page, '#overlay .modal, #wideBar, #realmScreen, .realmPage, .realmPanel')).toEqual([]);
  await expect(page.locator('#powerMap')).toHaveAttribute('aria-label', /Valedorn and Aurelian are at war/);
  // The land under a place is painted in its realm's colour (the plain one of Valedorn).
  const px = await page.locator('#powerMap').evaluate((cv) => {
    const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] === 0x3b && d[i + 1] === 0x6e && d[i + 2] === 0xa5) n++;
    return n / (d.length / 4);
  });
  expect(px).toBeGreaterThan(0.02);
});

test('World: each line opens the place to act: the petition, the holding, the fort on the road map', async ({ page }) => {
  await realms(page);
  await press(page, '#realmScreen .need[data-need="petition"] button');
  await expect(page.locator('#realmScreen')).toHaveAttribute('data-page', 'people');
  const card = page.locator('.personCard');
  await expect(card.locator('.petitionCard')).toContainText('A petition from Lady Avice Westmere');
  await card.locator('#petitionAccept').scrollIntoViewIfNeeded();
  await press(page, card.locator('#petitionAccept'));
  await realmPage(page, 'world');
  await expect(page.locator('#realmScreen .need')).toHaveCount(3); // the money is lent: that is done
  await expect(page.locator('#realmScreen .need[data-need="petition"]')).toHaveCount(0);
  await press(page, '#realmScreen .need[data-need="fief"] button');
  await expect(page.locator('#realmScreen')).toHaveAttribute('data-page', 'fief');
  await expect(page.locator('#realmScreen .fiefCard[data-fief="brackenfield"]')).toBeInViewport();
  await realmPage(page, 'world');
  await press(page, '#realmScreen .need[data-need="siege"] button');
  await waitMode(page, 'map');
  const off = await game(page, (CL) => {
    const s = CL.content.get('settlements', 'greywall_fort');
    const [x, y] = CL.mapView.toScreen(s.mapX, s.mapY);
    return x > 0 && x < CL.view.w && y > 0 && y < CL.H;
  });
  expect(off, 'the fort is in view').toBe(true);
});

test('World: all quiet with nothing to do; a realm chosen on the map tells of itself', async ({ page }) => {
  await realms(page, null);
  await expect(page.locator('.needQuiet')).toHaveText('All quiet. Nothing needs you now.');
  const at = await game(page, (CL) => {
    const cv = document.querySelector('#powerMap');
    const b = cv.getBoundingClientRect();
    const s = CL.content.get('settlements', 'castra_nova');
    const inset = { right: b.right - document.querySelector('.realmSide').getBoundingClientRect().left + 4 };
    const key = document.querySelector('.realmKey').getBoundingClientRect();
    inset.bottom = key.height ? b.bottom - key.top + 2 : 0;
    const g = CL.realmView.ground(CL.campaign, b.width, b.height, inset, 3);
    return { x: b.left + g.X(s.mapX), y: b.top + g.Y(s.mapY) };
  });
  if (isTouch(page)) await page.touchscreen.tap(at.x, at.y);
  else await page.mouse.click(at.x, at.y);
  const card = page.locator('.realmOne');
  await expect(card).toBeVisible();
  await expect(card.locator('h2')).toHaveText('Aurelian');
  await expect(card.locator('.realmPlace')).toContainText('Castra Nova: held by');
  if (isTouch(page)) {
    await expect(page.locator('.realmNeeds')).toBeHidden();
    await press(page, '.realmBack');
    await expect(page.locator('.realmNeeds')).toBeVisible();
  } else {
    await press(page, '.realmKey button[data-realm="saltreach"]'); // and by the key, for a keyboard
    await expect(card).toContainText('At war withOstrand');
  }
});

test('the map costs nothing while the screen is closed, and the same world is drawn once', async ({ page }) => {
  await open(page);
  await newGame(page);
  await toMap(page);
  const drawn = () => game(page, () => window.grounds);
  await game(page, (CL) => {
    window.grounds = 0;
    const real = CanvasRenderingContext2D.prototype.createPattern;
    CanvasRenderingContext2D.prototype.createPattern = function (...a) {
      if (this.canvas.width > 400) window.grounds++; // the map's own patterns, not a shield's
      return real.apply(this, a);
    };
    CL.ui.openJournal();
  });
  await page.waitForTimeout(300);
  expect(await drawn()).toBe(0);
  await game(page, (CL) => CL.ui.openRealm());
  const once = await drawn();
  expect(once).toBeGreaterThan(0);
  await realmPage(page, 'people');
  await realmPage(page, 'world');
  expect(await drawn()).toBe(once);
});

test('People: a house as a tree with faces, a lord’s card with why, Ask… and back', async ({ page }) => {
  await realms(page);
  await realmPage(page, 'people');
  const list = page.locator('.houseList .houseRow[data-house]');
  await expect(list.first()).toContainText('Ardane'); // the ruler's house first
  const grey = list.filter({ hasText: 'Greymantle' });
  await grey.scrollIntoViewIfNeeded();
  await press(page, grey);
  await expect(page.locator('.houseBox h2').first()).toHaveText('House Greymantle');
  await expect(page.locator('.treeFace')).toHaveCount(3);
  await expect(page.locator('.houseGen')).toHaveCount(2);
  await expect(page.locator('.treeFace').first().locator('img')).toHaveAttribute('data-portrait', /./);
  const card = page.locator('.personCard');
  await expect(card.locator('h2').first()).toHaveText('Lord Hamon Greymantle');
  await expect(card).toContainText('you took his fief on day');
  await expect(card.locator('[data-opinion]')).toHaveClass('bad');
  await press(page, page.locator('.treeFace').filter({ hasText: 'Tancred' }));
  await expect(card.locator('h2').first()).toHaveText('Lord Tancred Greymantle');
  await card.locator('.lordAskBtn').scrollIntoViewIfNeeded();
  await press(page, card.locator('.lordAskBtn'));
  await expect(card.locator('.lordAskCard h3')).toHaveText('Ask Lord Tancred Greymantle');
  await card.locator('#lordAskClose').scrollIntoViewIfNeeded();
  await press(page, card.locator('#lordAskClose'));
  await expect(card.locator('.lordAskCard')).toHaveCount(0);
  await expect(card.locator('h2').first()).toHaveText('Lord Tancred Greymantle');
});

test('Diplomacy: a symbol for each pair not at peace, none over another; two realms chosen give their pair', async ({ page }) => {
  await realms(page);
  await realmPage(page, 'diplomacy');
  await expect(page.locator('.treatyRealm')).toHaveCount(6);
  const signs = page.locator('.treatySign');
  const boxes = await signs.evaluateAll((l) => l.map((e) => {
    const b = e.getBoundingClientRect();
    return [b.x + b.width / 2, b.y + b.height / 2, b.width / 2];
  }));
  expect(boxes.length).toBeGreaterThanOrEqual(5);
  for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1)) expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(a[2]);
  await expect(page.locator('.treatyPair h2').first()).toHaveText('Valedorn and Aurelian'); // yours, and whom it stands worst with
  await expect(page.locator('.treatyPair')).toContainText('War');
  await press(page, '.treatySign[data-stand="war"][data-pair="ostrand|saltreach"]');
  await expect(page.locator('.treatyPair h2').first()).toHaveText('Ostrand and Saltreach');
  await press(page, '.treatyRealm[data-realm="hrothmark"]');
  await press(page, '.treatyRealm[data-realm="valedorn"]');
  await expect(page.locator('.treatyPair h2').first()).toHaveText('Hrothmark and Valedorn');
  await expect(page.locator('.treatyPair')).toContainText(/Truce, until day \d+/);
});

test('a first visit shows three marks, once; no text card', async ({ page }) => {
  await open(page);
  await newGame(page);
  await toMap(page);
  await page.evaluate(() => {
    const key = window.Crownless.tips.SEEN_KEY;
    localStorage.setItem(key, JSON.stringify(JSON.parse(localStorage.getItem(key)).filter((x) => x !== 'realm_marks')));
  });
  await page.reload();
  await page.waitForFunction(() => window.Crownless?.game?.mode === 'title');
  await press(page, '#primaryBtn');
  await page.waitForFunction(() => window.Crownless.game.mode !== 'title');
  await game(page, (CL) => CL.ui.openRealm());
  await expect(page.locator('.realmMark')).toHaveCount(3);
  await page.waitForTimeout(600);
  await expect(page.locator('#tipCard')).toBeHidden();
  await realmPage(page, 'people');
  await realmPage(page, 'world');
  await expect(page.locator('.realmMark')).toHaveCount(0);
});

for (const size of ['small', 'larger']) {
  test(`at ${size} text nothing is cut at the side, and the page itself never scrolls`, async ({ page }) => {
    await realms(page);
    await game(page, (CL, s) => CL.settings.set('textSize', s), size);
    await game(page, (CL) => CL.ui.openRealm());
    for (const id of ['world', 'people', 'diplomacy']) {
      await game(page, (_CL, t) => document.querySelector(`#wideBar [data-tab="${t}"]`).click(), id);
      expect(await overflowing(page, '#overlay .modal, #realmScreen, .realmPage'), id).toEqual([]);
      const wide = await page.evaluate(() => [...document.querySelectorAll('.realmPanel, #wideBar')].filter((e) => e.getClientRects().length && e.scrollWidth > e.clientWidth + 1).map((e) => e.className));
      expect(wide, id).toEqual([]);
    }
  });
}
