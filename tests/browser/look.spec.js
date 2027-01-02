// P10-08: the UI toward the references, and the fog of sight on the map.
const { test, expect, open, waitMode, game, press, newGame, toMap, openSheet, sheetPart, isWide } = require('./helpers');

/** The brightness of the map at a point `dx` circle-radii east of the company, with the fog on or off. */
async function brightness(page, dx, { fog }) {
  return game(page, async (CL, { dx, fog }) => {
    CL.settings.set('reducedEffects', !fog);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const c = CL.campaign;
    const V = CL.mapView;
    const s = CL.sight.sources(c)[0];
    const r = s.r * CL.sight.factor(c.day, s, s);
    const [hx, hy] = V.toScreen(c.world.x, c.world.y);
    const rx = V.toScreen(c.world.x + r, c.world.y)[0] - hx;
    const canvas = document.querySelector('#game');
    const k = canvas.width / CL.view.w;
    const x = Math.round((hx + dx * rx) * k);
    const y = Math.round((hy + 30) * k); // below the hero's own sprite
    const d = canvas.getContext('2d').getImageData(x - 2, y - 2, 5, 5).data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) sum += d[i] + d[i + 1] + d[i + 2];
    return sum / (d.length / 4) / 3;
  }, { dx, fog });
}

test('the fog of sight: darker beyond what you can see, as drawn within; night shrinks it; reduced effects turn it off', async ({ page }) => {
  await open(page);
  await newGame(page);
  await toMap(page);
  await game(page, (CL) => {
    CL.campaign.day = 2.5; // midday
    CL.mapView.state.following = true;
  });
  const farOn = await brightness(page, 2.2, { fog: true });
  const farOff = await brightness(page, 2.2, { fog: false });
  expect(farOn).toBeLessThan(farOff - 8); // beyond sight: darker
  const nearOn = await brightness(page, 0.5, { fog: true });
  const nearOff = await brightness(page, 0.5, { fog: false });
  expect(Math.abs(nearOn - nearOff)).toBeLessThan(3); // within it: as drawn
  // At night sight is shorter: the same spot, measured by day's reach, falls outside it.
  const dayR = await game(page, (CL) => CL.sight.companyRange(CL.campaign));
  await game(page, (CL) => {
    CL.campaign.day = 3; // midnight
  });
  const nightR = await game(page, (CL) => CL.sight.companyRange(CL.campaign) * CL.sight.factor(CL.campaign.day, CL.campaign.world, CL.campaign.world));
  expect(nightR).toBeLessThan(dayR);
  const atDayEdge = (0.85 * dayR) / nightR; // 0.85 of day's radius, in night radii
  const nOn = await brightness(page, atDayEdge, { fog: true });
  const nOff = await brightness(page, atDayEdge, { fog: false });
  expect(nOn).toBeLessThan(nOff - 4);
  await game(page, (CL) => CL.settings.set('reducedEffects', false));
});

test('a story band is named on the map by its own name', async ({ page }) => {
  await open(page);
  await newGame(page);
  const names = await game(page, (CL) => {
    const c = CL.campaign;
    CL.story.apply([{ start: 'sq_wagon' }, { stage: 'sq_wagon_back', quest: 'sq_wagon' }], c, { quest: 'sq_wagon' });
    const p = c.parties.find((x) => x.questTag === 'sq_wagon_ambush');
    return [CL.render.questName(p)];
  });
  expect(names).toEqual(['Reaver Ambush']);
});

test('the reworked screens: the dialogue box names the speaker and what they are; the party sheet has its card and stats', async ({ page }) => {
  await open(page);
  await newGame(page);
  await press(page, page.locator('#townMainPeople').getByRole('button', { name: 'Talk to Elder Maren', exact: true }));
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayTitle')).toHaveText('Elder Maren');
  await expect(page.locator('#overlaySub')).toHaveText('Elder');
  await expect(page.locator('#talkOptions button').first()).toBeVisible();
  await press(page, page.locator('#talkOptions button', { hasText: 'Goodbye' }));
  await waitMode(page, 'settlement');
  await expect(page.locator('#rosterSummary .ico')).toHaveCount(5);
  await openSheet(page);
  await expect(page.locator('#overlayTitle')).toHaveText((await isWide(page)) ? 'Hero' : 'CHARACTER & GEAR');
  await expect(page.locator('.heroCard .who b')).toHaveText('Tester');
  await expect(page.locator('.statGrid > div')).toHaveCount(8); // P11-06: the Load line joined them
  await expect(page.locator('.statGrid .ico')).toHaveCount(8);
  // P12-11: Travel is the speed you move at on open ground, not a multiplier.
  const pace = await game(page, (CL) => CL.world.paceOf(null, CL.campaign).toFixed(1));
  await expect(page.locator('.statGrid > div', { hasText: 'Travel' })).toHaveText(`Travel${pace} an hour`);
  // The panels wear the new frame: a thin gold border on deep navy.
  const look = await page.locator('#overlay .modal').evaluate((m) => getComputedStyle(m).borderTopWidth);
  expect(look).toBe('1px');
});

test('P12-07: the sheet changes your look at once, free; the map, a town and a battle draw the new one', async ({ page }) => {
  await open(page);
  await newGame(page);
  const gold = await game(page, (CL) => CL.campaign.gold);
  await openSheet(page);
  const portrait = page.locator('#sheetStats .heroPortrait');
  const before = await portrait.getAttribute('data-look');
  if (await isWide(page)) await sheetPart(page, 'look');
  else await page.locator('#sheetLook > summary').click();
  const ed = page.locator('#sheetLookEditor');
  await press(page, ed.getByRole('radio', { name: 'Full beard', exact: true }));
  await press(page, ed.getByRole('radio', { name: 'Hair: White', exact: true }));
  await expect(ed.getByRole('radio', { name: 'Full beard', exact: true })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#sheetLook')).toHaveAttribute('open', ''); // the panel stays open
  const after = await portrait.getAttribute('data-look');
  expect(after).not.toBe(before);
  const state = await game(page, (CL) => ({ look: CL.campaign.character.look, gold: CL.campaign.gold, saved: JSON.parse(localStorage.getItem('crownless_save')).character.look }));
  expect(state.look.beardStyle).toBe('full'); // P14-01
  expect(state.look.hair).toBe('#d8d4cc');
  expect(state.gold).toBe(gold);
  expect(state.saved.beardStyle).toBe('full');
  // The same look on the map's company, in a town's streets and in a battle.
  await game(page, (CL) => CL.ui.changeMode('settlement'));
  await toMap(page);
  const looks = await game(page, async (CL) => {
    const c = CL.campaign;
    const sig = CL.character.lookSig(c.character.look);
    const map = CL.gfx.fig.heroFrom(c.character, c.equipment, { which: CL.gear.bestLoadout(c), campaign: c }).lookSig;
    CL.combat.startBattle('captains_trial');
    const battle = CL.gfx.battle.lookOf(CL.game.hero);
    return { sig, map, battle: battle.lookSig, beard: CL.gfx.fig.features(battle).beardKind, hair: battle.hair };
  });
  expect(looks.map).toBe(looks.sig);
  expect(looks.battle).toBe(looks.sig);
  expect([looks.beard, looks.hair]).toEqual([3, '#d8d4cc']);
});

test('P12-08: the sheet: a level’s points and the creation points kept, spent with +; saved', async ({ page }) => {
  await open(page);
  await newGame(page); // the five creation points kept (none placed)
  await game(page, (CL) => CL.character.gainXp(100)); // level 2: a skill point and an attribute point
  await openSheet(page);
  const stats = page.locator('#sheetStats');
  await expect(stats).toContainText('Level 2');
  await expect(stats).toContainText('6 attribute points to spend');
  await expect(stats).toContainText('1 skill point to spend');
  await press(page, stats.getByRole('button', { name: 'Raise Strength 2' }));
  await press(page, stats.getByRole('button', { name: 'Raise Leadership 1' }));
  await expect(stats).toContainText('5 attribute points to spend');
  const ch = await game(page, (CL) => ({ now: CL.campaign.character, saved: JSON.parse(localStorage.getItem('crownless_save')).character }));
  expect([ch.now.attributes.str, ch.now.skills.leadership, ch.now.attributePoints, ch.now.skillPoints]).toEqual([3, 2, 5, 0]);
  expect([ch.saved.attributes.str, ch.saved.attributePoints]).toEqual([3, 5]);
});

test('P14-08: the creator and Appearance offer every part of the look, painted side by side; Randomise covers them; kept', async ({ page }) => {
  await open(page);
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  await game(page, (CL) => CL.ui.setCreator({ step: 'look', strengths: {} })); // P17-04: the second of the creator's steps
  await page.locator('#heroGender').selectOption('man');
  const ed = page.locator('#lookEditor');
  await press(page, ed.locator('.lookMore > summary')); // the rest of the look
  const choose = (name) => press(page, ed.getByRole('radio', { name, exact: true }));
  // Every row is there, with every choice.
  const counts = await game(page, () => Object.fromEntries(['shape', 'eyes', 'nose', 'mouth', 'expression', 'markings', 'hairStyle', 'beard'].map((k) => [k, document.querySelectorAll(`#look-${k} button`).length])));
  expect(counts).toEqual({ shape: 8, eyes: 6, nose: 6, mouth: 5, expression: 10, markings: 5, hairStyle: 15, beard: 7 });
  // The lab's seed 9728740: the braided crown, blond, a goatee; and a chiselled, focused face, an arched nose, freckles and a brow scar.
  await choose('Crown braid');
  await choose('Goatee');
  await choose('Hair: Fair');
  await choose('Face shape: Chiselled');
  await choose('Eye shape: Almond');
  await choose('Nose: Arched');
  await choose('Mouth: Thin');
  await choose('Expression: Focused');
  const mark = (name) => ed.getByRole('checkbox', { name: `Marking: ${name}`, exact: true });
  await press(page, mark('Freckles'));
  await press(page, mark('Brow scar'));
  await expect(mark('Brow scar')).toHaveAttribute('aria-checked', 'true');
  await expect(mark('Sun lines')).toBeDisabled(); // two at most
  await expect(ed.getByRole('radio', { name: 'Nose: Arched', exact: true })).toHaveAttribute('aria-checked', 'true');
  // The painted portrait and the painted figure, side by side.
  await expect(page.locator('#lookFace')).toHaveAttribute('data-portrait', 'painted', { timeout: 15_000 });
  await expect(page.locator('#heroPreview')).toHaveAttribute('data-portrait', 'v02');
  const want = { hairStyle: 'braided-crown', beardStyle: 'goatee', hair: '#d9b36a', face: { shape: 'chiseled', eyes: 'almond', nose: 'arched', mouth: 'thin', expression: 'focused' }, markings: ['freckles', 'brow-scar'] };
  // Randomise changes only the look; Reset; then choose again and begin.
  await page.locator('#heroName').fill('Seed');
  for (let i = 0; i < 3; i++) await press(page, '#lookRandom');
  await expect(page.locator('#heroName')).toHaveValue('Seed');
  await expect(ed.locator('#look-shape [aria-checked="true"]')).toHaveCount(1);
  await press(page, '#lookReset');
  await expect(ed.getByRole('radio', { name: 'Steady' })).toHaveAttribute('aria-checked', 'true');
  for (const n of ['Crown braid', 'Goatee', 'Hair: Fair', 'Face shape: Chiselled', 'Eye shape: Almond', 'Nose: Arched', 'Mouth: Thin', 'Expression: Focused']) await choose(n);
  await press(page, mark('Freckles'));
  await press(page, mark('Brow scar'));
  await game(page, (CL) => {
    CL.game.plainStart = true;
    CL.ui.setCreator({ step: 'begin' });
  });
  await press(page, '#primaryBtn'); // Begin
  await waitMode(page, 'settlement');
  const look = await game(page, (CL) => ({ now: JSON.parse(JSON.stringify(CL.campaign.character.look)), saved: JSON.parse(localStorage.getItem('crownless_save')).character.look }));
  expect(look.now).toMatchObject(want);
  expect(look.saved).toMatchObject(want);
  // Appearance on the sheet: the same controls; a change is kept and the portrait follows.
  await openSheet(page);
  if (await isWide(page)) await sheetPart(page, 'look');
  else await page.locator('#sheetLook > summary').click();
  const sheet = page.locator('#sheetLookEditor');
  const before = await page.locator('#sheetStats .heroPortrait').getAttribute('data-look');
  await press(page, sheet.getByRole('radio', { name: 'Expression: Warm', exact: true }));
  await press(page, sheet.getByRole('checkbox', { name: 'Marking: Freckles', exact: true })); // off again
  await expect(sheet.getByRole('radio', { name: 'Expression: Warm', exact: true })).toHaveAttribute('aria-checked', 'true');
  await expect(page.locator('#sheetLook')).toHaveAttribute('open', '');
  expect(await page.locator('#sheetStats .heroPortrait').getAttribute('data-look')).not.toBe(before);
  const after = await game(page, (CL) => JSON.parse(JSON.stringify(CL.campaign.character.look)));
  expect(after.face.expression).toBe('warm');
  expect(after.markings).toEqual(['brow-scar']);
  await expect(page.locator('#sheetlookFace')).toHaveAttribute('data-portrait', 'painted', { timeout: 15_000 });
});

test('P17-40: a woman is offered four hairstyles more and small things to wear; none is on until chosen, and they are kept', async ({ page }, info) => {
  await open(page);
  await press(page, '#primaryBtn');
  await waitMode(page, 'create');
  await game(page, (CL) => CL.ui.setCreator({ step: 'look', strengths: {} }));
  const ed = page.locator('#lookEditor');
  await page.locator('#heroGender').selectOption('man');
  await press(page, ed.locator('.lookMore > summary'));
  await expect(page.locator('#look-hairStyle button')).toHaveCount(15);
  await expect(page.locator('#look-ornaments')).toHaveCount(0);
  await page.locator('#heroGender').selectOption('woman');
  await expect(page.locator('#look-hairStyle button')).toHaveCount(19);
  const things = page.locator('#look-ornaments [role="checkbox"]');
  await expect(things).toHaveCount(3);
  await expect(page.locator('#look-ornaments [aria-checked="true"]')).toHaveCount(0);
  await press(page, ed.getByRole('radio', { name: 'Low knot', exact: true }));
  for (const name of ['Earrings', 'Comb']) await press(page, ed.getByRole('checkbox', { name, exact: true }));
  await expect(page.locator('#look-ornaments [aria-checked="true"]')).toHaveText(['Earrings', 'Comb']);
  await expect(page.locator('#lookFace')).toHaveAttribute('data-portrait', 'painted', { timeout: 15_000 });
  await page.screenshot({ path: info.outputPath('woman.png') });
  // Begun from the creator itself, and saved.
  await game(page, (CL) => {
    CL.game.plainStart = true;
    CL.ui.setCreator({ step: 'begin' });
  });
  await press(page, '#primaryBtn');
  await waitMode(page, 'settlement');
  const look = await game(page, () => JSON.parse(localStorage.getItem('crownless_save')).character.look);
  expect(look).toMatchObject({ hairStyle: 'low-knot', ornaments: ['earrings', 'comb'] });
});
