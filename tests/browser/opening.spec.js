// P13-01: the guidance a story stage gives (docs/PHASE-13-PLAN.md): the guide's card and its pulse on
// what to tap, a refused Leave, volunteers, and a place marked on the map, at desktop and phone size.
// The quest is a test fixture in Valedorn's opening (Oakford, the old mill); P13-04 writes the real one.
const { test, expect, open, waitMode, game, press, newGame } = require('./helpers');

/** Add the fixture quest and stand the company in Oakford's menu, the quest begun. */
async function guided(page) {
  await game(page, (CL) => {
    CL.content.table('quests').gq = {
      id: 'gq',
      title: 'Guided',
      giver: 'story_elder',
      stages: [
        { id: 'gather', journal: 'Gather three.', guide: { text: 'Enlist two men with the purse.', point: '#volunteersBtn' }, hold: { place: '@start', until: { soldiers: 3 }, text: 'Not yet: gather three first.' }, volunteers: { troop: '@crown', n: 3, fee: 'giver' } },
        { id: 'ride', journal: 'Ride to {cast:hideout}.', mark: '@hideout', guide: { text: 'Ride to the old mill.', point: '@hideout' } },
      ],
    };
    const c = CL.campaign;
    const s = CL.content.table('settlements').oakford;
    c.roster = [];
    Object.assign(c.world, { location: 'oakford', x: s.mapX, y: s.mapY });
    CL.save.addSoldier(c, 'levy'); // a follower the origin brought
    CL.story.start(c, 'gq');
    CL.town.enterPlace('oakford');
    CL.ui.refreshRoster();
  });
  await waitMode(page, 'settlement');
}

test.beforeEach(async ({ page }) => {
  await open(page);
  await newGame(page);
  await guided(page);
});

test('the guide card shows with a pulse on what to tap; Leave is refused and the card comes back; volunteers lift the hold', async ({ page }) => {
  const card = page.locator('#tipCard');
  await expect(card).toBeVisible();
  await expect(page.locator('#tipText')).toHaveText('Enlist two men with the purse.');
  await expect(page.locator('#tipTitle')).toHaveText('Guided');
  await expect(page.locator('#tipMore')).toBeHidden();
  const vol = page.locator('#volunteersBtn');
  await expect(vol).toBeVisible();
  await expect(vol).toHaveText(/Enlist an? .+ · paid for you \(2 more\)/);
  await expect(vol).toHaveClass(/guidePulse/);
  await press(page, '#tipOk');
  await expect(card).toBeHidden();
  // Leave is refused, with the hold's words and the card again.
  await press(page, page.locator('#primaryBtn', { hasText: 'Leave' }));
  await expect(page.locator('#message')).toHaveText('Not yet: gather three first.');
  await expect(card).toBeVisible();
  expect(await game(page, (CL) => [CL.game.mode, CL.campaign.world.location])).toEqual(['settlement', 'oakford']);
  await press(page, '#tipOk');
  // Two volunteers, free, and the company is three: the button goes and the hold lifts.
  const gold = await game(page, (CL) => CL.campaign.gold);
  await press(page, vol);
  await press(page, vol);
  await expect(vol).toBeHidden();
  expect(await game(page, (CL) => [CL.campaign.roster.length, CL.campaign.gold])).toEqual([3, gold]);
  await press(page, page.locator('#primaryBtn', { hasText: 'Leave' }));
  await waitMode(page, 'map');
});

test('with reduced effects the guide frames the button instead of pulsing', async ({ page }) => {
  await game(page, (CL) => {
    CL.settings.set('reducedEffects', true);
    CL.ui.pointGuide();
  });
  const vol = page.locator('#volunteersBtn');
  await expect(vol).toHaveClass(/guideFrame/);
  await expect(vol).not.toHaveClass(/guidePulse/);
});

test('a marked place: the gold ring on the map, and the same words in the Journal', async ({ page }) => {
  await game(page, (CL) => {
    for (let i = 0; i < 2; i++) CL.story.enlist(CL.campaign);
    CL.story.setStage(CL.campaign, 'gq', 'ride');
    CL.ui.refreshRoster();
  });
  await press(page, page.locator('#primaryBtn', { hasText: 'Leave' }));
  await waitMode(page, 'map');
  await expect(page.locator('#tipText')).toHaveText('Ride to the old mill.');
  await press(page, '#tipOk');
  // The ring: gold pixels round the hideout's point on the canvas.
  const gold = await game(page, (CL) => {
    const h = CL.story.castOf(CL.campaign).hideout;
    CL.mapView.release(); // look at the mill, not the company
    Object.assign(CL.mapView.state, { cx: h.x, cy: h.y });
    return new Promise((done) =>
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const cv = document.querySelector('#game');
          const k = cv.width / 960;
          const [x, y] = CL.mapView.toScreen(h.x, h.y);
          const img = cv.getContext('2d').getImageData(Math.round((x - 26) * k), Math.round((y - 28) * k), Math.round(52 * k), Math.round(52 * k));
          let n = 0;
          for (let i = 0; i < img.data.length; i += 4) if (img.data[i] > 225 && img.data[i + 1] > 185 && img.data[i + 2] < 120) n++;
          done({ n, inView: CL.mapView.inView(h.x, h.y, 0) });
        }),
      ),
    );
  });
  expect(gold.inView).toBe(true);
  expect(gold.n).toBeGreaterThan(20);
  await press(page, '#journalBtn');
  await waitMode(page, 'journal');
  await expect(page.locator('#journalScreen .questMark')).toHaveText('Marked on the map: The old mill.');
  await expect(page.locator('#journalScreen .glanceCard')).toContainText('Guided: Ride to the old mill. Marked on the map: The old mill.');
});
