// P17-39: choosing a colour of your own never throws away the field the phone's picker belongs to. An iPhone
// sends `input` and `change` at every touch; here they are sent in a row, as it does. Whether a real iPhone
// keeps its picker open: docs/PENDING-CHECKS.md.
const { test, expect, open, waitMode, game, press, newGame, openSheet, sheetPart, isWide } = require('./helpers');

/** Touch these colours one after another in an open picker, and say what became of the field. */
const touches = (input, colours) => input.evaluate(async (e, colours) => {
  e.focus();
  for (const c of colours) {
    e.value = c;
    e.dispatchEvent(new Event('input', { bubbles: true }));
    e.dispatchEvent(new Event('change', { bubbles: true }));
    await new Promise((r) => setTimeout(r, 120));
    if (!e.isConnected) return 'thrown away';
  }
  return 'kept';
}, colours);
const picture = (canvas) => canvas.evaluate((c) => c.toDataURL());
const ROWS = { Skin: 'skin', Hair: 'hair', 'Beard colour': 'beard', Eyes: 'eyes', Cloak: 'cloak' };

test('the creator: every colour row keeps its field while colours are tried, and the face follows', async ({ page }) => {
  await open(page);
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  await game(page, (CL) => CL.ui.setCreator({ step: 'look', begin: 'full', strengths: {} }));
  await game(page, (CL) => CL.ui.setCreator({ step: 'look' }));
  const ed = page.locator('#lookEditor');
  await press(page, ed.locator('.lookMore > summary'));
  await press(page, ed.getByRole('radio', { name: 'Full beard', exact: true }));
  const want = {};
  for (const [i, [label, field]] of Object.entries(ROWS).entries()) {
    const input = ed.getByLabel(`${label}: your own colour`);
    const before = await picture(ed.locator('#heroPreview'));
    want[field] = `#3${i}8a${i}f`;
    expect(await touches(input, ['#112233', '#a03020', '#20a040', want[field]]), label).toBe('kept');
    await expect.poll(() => picture(ed.locator('#heroPreview')), label).not.toBe(before);
    await page.waitForTimeout(900); // it rests: still the same field
    expect(await input.evaluate((e) => [e.isConnected, e === document.activeElement, e.value]), label).toEqual([true, true, want[field]]);
    const row = ed.locator('.lookRow', { has: page.getByLabel(`${label}: your own colour`) });
    await expect(row.locator('.lookCustomWrap')).toHaveClass(/chosen/);
    await expect(row.locator('[aria-checked="true"]')).toHaveCount(0);
  }
  // A choice made at once after a colour, the field still in focus (Safari's buttons take none), is not undone by it.
  await ed.getByLabel('Hair: your own colour').evaluate((e) => {
    e.focus();
    e.value = '#aa00aa';
    e.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('#lookEditor [aria-label="Hair: Red"]').dispatchEvent(new MouseEvent('click', { bubbles: true }));
  });
  await page.waitForTimeout(900);
  await expect(ed.getByRole('radio', { name: 'Hair: Red', exact: true })).toHaveAttribute('aria-checked', 'true');
  want.hair = '#4b4a4f';
  expect(await touches(ed.getByLabel('Hair: your own colour'), [want.hair])).toBe('kept');
  // Another choice afterwards keeps every one of them, and so does the game that begins.
  await press(page, ed.getByRole('radio', { name: 'Steady', exact: true }));
  await game(page, (CL) => {
    CL.game.plainStart = true;
    CL.ui.setCreator({ step: 'begin' });
  });
  await press(page, '#primaryBtn');
  await waitMode(page, 'settlement');
  expect(await game(page, (CL) => JSON.parse(JSON.stringify(CL.campaign.character.look)))).toMatchObject(want);
});

test('the hero’s page: the same, and the save is written once the colour rests, not at every touch', async ({ page }) => {
  await open(page);
  await newGame(page);
  await openSheet(page);
  if (await isWide(page)) await sheetPart(page, 'look');
  else await page.locator('#sheetLook > summary').click();
  await game(page, (CL) => {
    window.writes = 0;
    const real = CL.save.write;
    CL.save.write = (...a) => {
      window.writes++;
      return real(...a);
    };
  });
  const input = page.locator('#sheetLookEditor').getByLabel('Hair: your own colour');
  const portrait = () => page.locator('#sheetStats .heroPortrait').getAttribute('data-look');
  const before = await portrait();
  expect(await touches(input, ['#112233', '#a03020', '#20a040', '#3b2a8f'])).toBe('kept');
  expect(await page.evaluate(() => window.writes)).toBe(0);
  await page.waitForFunction(() => window.writes > 0);
  expect(await page.evaluate(() => window.writes)).toBe(1);
  expect(await input.evaluate((e) => [e.isConnected, e === document.activeElement])).toEqual([true, true]);
  expect(await portrait()).not.toBe(before);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('crownless_save')).character.look.hair)).toBe('#3b2a8f');
});
