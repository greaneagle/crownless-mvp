// P14-07: the hero's painted portrait (P14-08: the creator's too, tests/browser/look.spec.js). Party (the sheet), Appearance, a conversation and the Journal show
// the painted face once its records are in (an empty frame until then, P16-09); the gear toggle is the same face with or
// without headwear; back in the street the hero is unchanged. With Figures Original, the bust and no record.
const { test, expect, open, waitMode, game, press, newGame, openSheet, sheetPart, isWide } = require('./helpers');

const RECORD = /\/art\/vectors\//;
// The lab's seed 9728740: blond, a goatee; curls (P17-41: a man's) for the braided crown.
const SEED_LOOK = {
  skin: '#f1c9a5',
  hair: '#d9b36a',
  hairStyle: 'court-curls',
  beardStyle: 'goatee',
  beard: '#c9a35a',
  eyes: '#638399',
  face: { shape: 'chiseled', eyes: 'natural', nose: 'natural', mouth: 'natural', expression: 'focused' },
  markings: [],
};

async function seedHero(page, helm = false) {
  return game(
    page,
    (CL, [look, helm]) => {
      const c = CL.campaign;
      if (helm) c.equipment.head = 'iron_helm'; // a nasal helm (the hero's wears a gold plume), for the gear toggle
      CL.character.setLook({ ...CL.character.lookOf(c.character), ...look }, c);
      return CL.character.lookSig(c.character.look);
    },
    [SEED_LOOK, helm],
  );
}
const painted = (locator) => expect(locator).toHaveAttribute('data-portrait', 'painted', { timeout: 15_000 });

test('the sheet, Appearance, a conversation and the Journal paint the hero; the street keeps the same hero', async ({ page }) => {
  const records = [];
  page.on('request', (r) => RECORD.test(r.url()) && records.push(r.url().split('/art/vectors/')[1]));
  await open(page);
  await newGame(page);
  const sig = await seedHero(page, true);
  const streetBefore = await game(page, (CL) => {
    const c = CL.campaign;
    return CL.gfx.fig.heroFrom(c.character, c.equipment, { campaign: c }).lookSig;
  });
  records.length = 0; // P14-08: the creator's preview painted the face it began with

  // Party: the sheet's portrait, an empty frame first, then the painted face once its records are in.
  await openSheet(page);
  const sheetPic = page.locator('#sheetStats .heroPortrait');
  await painted(sheetPic);
  expect(records).toEqual(expect.arrayContaining(['faces/man.json', 'hair/court-curls.json', 'beard/goatee.json']));

  // Appearance: the same face bare-headed and in the kit's helmet.
  if (await isWide(page)) await sheetPart(page, 'look');
  else await page.locator('#sheetLook > summary').click();
  const face = page.locator('#sheetlookFace');
  await painted(face);
  const bare = await face.evaluate((cv) => cv.toDataURL());
  await page.locator('#sheetlookGear').check();
  await painted(page.locator('#sheetlookFace'));
  const plans = await game(page, (CL) => {
    const c = CL.campaign;
    const L = CL.gfx.fig.heroFrom(c.character, c.equipment, { campaign: c });
    const worn = CL.gfx.portrait.plan(L, { role: 'hero', headwear: 'worn' });
    const off = CL.gfx.portrait.plan(L, { role: 'hero', headwear: 'bare' });
    return { cover: worn.cover?.wear || null, bare: off.cover, study: [worn.study, off.study], hair: [worn.style, off.style], beard: [worn.beard, off.beard] };
  });
  expect(plans.cover).toBe('plumed');
  expect(plans.bare).toBe(null);
  expect(plans.study[0]).toBe(plans.study[1]); // the same person under the helmet
  expect(plans.beard).toEqual(['goatee', 'goatee']);
  const geared = await page.locator('#sheetlookFace').evaluate((cv) => cv.toDataURL());
  expect(geared).not.toBe(bare);
  await page.locator('#sheetlookGear').uncheck();
  await painted(page.locator('#sheetlookFace'));
  expect(await page.locator('#sheetlookFace').evaluate((cv) => cv.toDataURL())).toBe(bare);

  // A conversation: the hero across from the speaker, bare-headed.
  await game(page, (CL) => CL.ui.changeMode('settlement'));
  await game(page, (CL) => CL.ui.talkTo('story_elder'));
  await waitMode(page, 'talk');
  const talkHero = page.locator('#talkHero');
  await expect(talkHero).toBeVisible();
  await painted(talkHero);
  await expect(talkHero).toHaveAttribute('aria-label', 'Portrait of Tester');

  // The Journal's head.
  await game(page, (CL) => CL.ui.openJournal());
  await waitMode(page, 'journal');
  await expect(page.locator('#talkHero')).toBeHidden();
  await painted(page.locator('#journalHeroPortrait'));
  await expect(page.locator('#journalScreen > :first-child')).toHaveClass(/glanceCard/); // P12-22: where you stand first
  await expect(page.locator('#journalHeroPortrait')).toHaveAttribute('aria-label', 'Portrait of Tester');

  // Back in the street: the same hero, and the street asks for nothing more.
  const count = records.length;
  await game(page, (CL) => {
    CL.ui.changeMode('settlement');
    CL.ui.openTownPage('home'); // UX-DOCK: the town reopens on the page you left
  });
  await press(page, page.locator('#secondaryBtn', { hasText: 'Walk the streets' }));
  await waitMode(page, 'town');
  await page.waitForTimeout(500);
  const after = await game(page, (CL) => {
    const c = CL.campaign;
    return { look: CL.character.lookSig(c.character.look), street: CL.gfx.fig.heroFrom(c.character, c.equipment, { campaign: c }).lookSig };
  });
  expect(after).toEqual({ look: sig, street: streetBefore });
  expect(records.length).toBe(count);
});

test('Figures Original: the hero keeps the bust everywhere and no record is asked for', async ({ page }) => {
  const records = [];
  page.on('request', (r) => RECORD.test(r.url()) && records.push(r.url()));
  await open(page, { settings: { artFigures: 'original' } });
  await newGame(page);
  await seedHero(page);
  await openSheet(page);
  await expect(page.locator('#sheetStats .heroPortrait')).toHaveAttribute('data-portrait', 'bust');
  if (await isWide(page)) await sheetPart(page, 'look');
  else await page.locator('#sheetLook > summary').click();
  await expect(page.locator('#sheetlookFace')).toHaveAttribute('data-portrait', 'bust');
  await game(page, (CL) => CL.ui.changeMode('settlement'));
  await game(page, (CL) => CL.ui.talkTo('story_elder'));
  await waitMode(page, 'talk');
  await expect(page.locator('#talkHero')).toHaveAttribute('data-portrait', 'bust');
  await game(page, (CL) => CL.ui.openJournal());
  await waitMode(page, 'journal');
  await expect(page.locator('#journalHeroPortrait')).toHaveAttribute('data-portrait', 'bust');
  expect(records).toEqual([]);
});
