// P17-38: no word of the game is selected and a held finger opens no menu of the browser's, except where text
// is typed or copied. A real phone's own handles and bubble: docs/PENDING-CHECKS.md.
const { test, expect, open, waitMode, game, press, newGame, toMap, dock, openSheet, touch } = require('./helpers');

/** What could still be selected among the words on the screen: the first few elements. */
const selectable = (page) => page.evaluate(() => {
  const found = [];
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('input, textarea, #debugPanel pre, script, style, option') || !e.getClientRects().length) continue;
    if (![...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim())) continue;
    if (getComputedStyle(e).userSelect !== 'none') found.push(`${e.tagName}#${e.id}.${e.className}`);
  }
  return found.slice(0, 5);
});
const selected = (page) => page.evaluate(() => String(getSelection()));

test('no button or label can be selected, on any main screen; what is typed or copied can', async ({ page }) => {
  await open(page);
  expect(await selectable(page)).toEqual([]);
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  await game(page, (CL) => CL.ui.setCreator({ step: 'look' }));
  expect(await selectable(page)).toEqual([]);
  const name = page.locator('#heroName');
  await name.fill('Wanderer');
  await name.selectText();
  expect(await name.evaluate((e) => [getComputedStyle(e).userSelect, e.selectionEnd - e.selectionStart])).toEqual(['text', 8]);
  await page.reload();
  await page.waitForFunction(() => window.Crownless?.game?.mode === 'title' && document.querySelector('#primaryBtn')?.offsetParent !== null);
  await newGame(page);
  expect(await selectable(page)).toEqual([]);
  // A drag across the words selects nothing, as a held finger does not.
  const box = await page.locator('#overlayTitle, #townBar, #townContactsTitle').first().boundingBox();
  if (box && !page.crownlessTouch) {
    await page.mouse.move(box.x + 2, box.y + 2);
    await page.mouse.down();
    await page.mouse.move(box.x + 300, box.y + 120, { steps: 5 });
    await page.mouse.up();
  }
  await page.keyboard.press('Control+a');
  expect(await selected(page)).toBe('');
  for (const tab of ['company', 'hero', 'journal']) {
    await dock(page, tab);
    await page.waitForTimeout(100);
    expect(await selectable(page), tab).toEqual([]);
  }
  await openSheet(page);
  expect(await selectable(page)).toEqual([]);
  await toMap(page);
  expect(await selectable(page)).toEqual([]);
  // A save's text, and the Logs.
  await game(page, (CL) => CL.ui.openSaves());
  await page.evaluate(() => Object.assign(document.querySelector('#pasteBox'), { open: true }));
  const text = page.locator('#importText');
  await text.fill('a save');
  await text.selectText();
  expect(await text.evaluate((e) => [getComputedStyle(e).userSelect, e.selectionEnd - e.selectionStart])).toEqual(['text', 6]);
  await game(page, (CL) => CL.ui.toggleDebug());
  await page.locator('#debugEvents').selectText();
  expect((await selected(page)).length).toBeGreaterThan(5);
});

test('BLOCK held for two seconds: the guard holds, nothing is selected, and no menu opens', async ({ page }) => {
  await open(page);
  await newGame(page);
  await game(page, (CL) => {
    CL.combat.startBattle('captains_trial');
    window.menus = [];
    window.addEventListener('contextmenu', (e) => window.menus.push(e.defaultPrevented));
  });
  await waitMode(page, 'battle');
  const b = await page.locator('#blockBtn').boundingBox();
  const at = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  const t = page.crownlessTouch ? await touch(page) : null;
  if (t) await t.down([{ id: 1, ...at }]);
  else {
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
  }
  await page.waitForTimeout(2000);
  expect(await game(page, (CL) => CL.game.blockHeld)).toBe(true);
  expect(await selected(page)).toBe('');
  if (t) await t.up();
  else await page.mouse.up();
  expect(await game(page, (CL) => CL.game.blockHeld)).toBe(false);
  // The long press's menu: stopped after a finger on the game, left alone on a text field and for a mouse.
  await game(page, (CL) => CL.ui.togglePause());
  const asked = (sel) => page.evaluate((s) => !document.querySelector(s).dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })), sel);
  expect([await asked('#pauseBtn'), await asked('#overlayTitle'), await asked('#importText')]).toEqual(t ? [true, true, false] : [false, false, false]);
});
