// P13-12: a short adventure by real input, at desktop and phone size: the innkeeper's word of it, the
// person in the village, the mark in the Journal, a fight whose scene opens by itself, and the end.
const { test, expect, open, waitMode, game, press, newGame, pressTown, dock } = require('./helpers');
const option = (page, re) => page.locator('#talkOptions button', { hasText: re });
const inside = async (page, loc) => {
  const b = await loc.boundingBox();
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
};
const ready = (page) => game(page, (CL) => {
  const c = CL.campaign;
  CL.story.state(c).quests.q0 = { ...CL.story.state(c).quests.q0, status: 'done', stage: null };
  CL.settings.set('tips', 'off');
  CL.parties.tick = () => null; // the world holds still
});
/** Stand in a place, its menu open. */
const arrive = (page, sid) => game(page, (CL, id) => {
  const s = CL.content.get('settlements', id);
  Object.assign(CL.campaign.world, { x: s.mapX, y: s.mapY, location: id });
  CL.game.placeMode = 'settlement';
  CL.ui.changeMode('settlement');
}, sid);

test('Someone Answers: heard of in Harrowgate, taken in Thornby, fought for at the cove, ended at home', async ({ page }) => {
  await open(page);
  await newGame(page);
  await ready(page);
  await arrive(page, 'harrowgate');
  await game(page, (CL) => {
    CL.town.enter('harrowgate');
    CL.town.open(CL.game.town.npcs.find((n) => n.role === 'innkeeper'));
  });
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayText')).toContainText('something called back');

  await arrive(page, 'thornby');
  const ketil = page.locator('#townMainPeople button, #townOtherPeople button', { hasText: 'Talk to Ketil' });
  await ketil.scrollIntoViewIfNeeded();
  await inside(page, ketil);
  await pressTown(page, ketil);
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayText')).toContainText('somebody answered');
  await press(page, option(page, /find out who it is/));
  await pressTown(page, page.locator('#townMainPeople button, #townOtherPeople button', { hasText: 'Talk to Runa' }));
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayText')).toContainText('the dead do not cook');
  await inside(page, option(page, /somebody living/));
  await press(page, option(page, /somebody living/));
  expect(await game(page, (CL) => CL.story.marks(CL.campaign).map((m) => m.name))).toContain('False Light Cove'); // beside the main story's own mark

  await game(page, (CL) => {
    const c = CL.campaign;
    const p = c.parties.find((x) => x.questTag === 'sq_answer_wreckers');
    Object.assign(c.world, { x: p.x, y: p.y, location: null });
    CL.parties.open(p.id);
    CL.parties.attack();
    CL.debugTools.endBattleNow(true);
    CL.world.returnToMap();
  });
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayTitle')).toHaveText('Eskil');
  await press(page, option(page, /He should meet you/));
  await press(page, option(page, /He won’t/));
  await waitMode(page, 'map');
  await dock(page, 'journal');
  await waitMode(page, 'journal');
  await expect(page.locator('#journalScreen')).toContainText('Someone Answers');
  await expect(page.locator('#journalScreen')).toContainText('Marked on the map: Thornby.');

  await arrive(page, 'thornby');
  await pressTown(page, page.locator('#townMainPeople button, #townOtherPeople button', { hasText: 'Talk to Ketil' }));
  await press(page, option(page, /no one to go home to/));
  await expect(page.locator('#overlayText')).toHaveText(/^“There is a bed,” says Ketil\. .*does up the buttons\.$/); // not in quotes as a whole
  await press(page, option(page, /Good night/));
  expect(await game(page, (CL) => CL.story.questStatus(CL.campaign, 'sq_answer'))).toBe('done');
});

test('The Late Gaius Pollo can be given up in two presses', async ({ page }) => {
  await open(page);
  await newGame(page);
  await ready(page);
  await arrive(page, 'redfield');
  const gaius = page.locator('#townMainPeople button, #townOtherPeople button', { hasText: 'Talk to Gaius Pollo' });
  await pressTown(page, gaius);
  await press(page, option(page, /vouch for you/));
  await pressTown(page, gaius);
  await press(page, option(page, /can’t see this through/));
  await expect(page.locator('#overlayText')).toContainText('mixed up with the dead');
  await press(page, option(page, /Rest in peace/));
  expect(await game(page, (CL) => CL.story.questStatus(CL.campaign, 'sq_pollo'))).toBe('failed');
});
