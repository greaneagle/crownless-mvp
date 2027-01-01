// P17-17: six kingdoms, six openings, on both screens: the first picture before anyone speaks, each kingdom's
// own turn and choice at the hideout by real input, the two ways into the waystation, and the line on the road later.
// The ride and the fight are skipped here (tests/browser/opening-play.spec.js plays them by hand).
const { test, expect, open, waitMode, inVillage, game, press, say } = require('./helpers');

const SIX = {
  valedorn: { first: /An old horse walks in/, ways: ['Stay down.', 'Run. Do not come back.', 'Now for Hob.', 'Up you get, Hob.'], flag: 'run', later: 'Someone left a sack of flour at my door.' },
  aurelian: { first: /Every line is filled but one/, ways: ['Up you get, Septimus.'], flag: 'back', later: 'by a gate that does not open' },
  hrothmark: { first: /Snow on the green/, ways: ['Where is Thora?', 'Up you get, Thora.', 'Leave them one sack.', 'That is fair.'], flag: 'sack', later: 'He brought a hare' },
  vessaro: { first: /half sunk in brown water/, ways: ['Up you get, Matteo.', 'The lamp.', 'I will hold you to the wine.'], flag: 'lamp', later: 'The lamp burns in my mother’s window.' },
  ostrand: { first: /A bell on a post/, ways: ['Nail this one to your cart.', 'They would be fools to.'], flag: 'cart', later: 'started forty conversations' },
  saltreach: { first: /Five people round a table/, ways: ['Up you get, Carlo.', 'She must. She blames Tonio.', 'I will be there.'], flag: 'truth', later: 'Then she poured one for Tonio.' },
};

/** Every answer on the screen, whole, and the page no wider than it. */
async function whole(page, at) {
  for (const b of await page.locator('#talkOptions button:visible, #encounterOptions button:visible').all()) {
    await b.scrollIntoViewIfNeeded();
    await expect(b, at).toBeInViewport({ ratio: 1 });
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), at).toBe(true);
}

for (const [realm, six] of Object.entries(SIX)) {
  test(`${realm}: its first picture, its turn at the hideout, and what comes of the choice`, async ({ page }) => {
    await open(page);
    await press(page, '#primaryBtn');
    await waitMode(page, 'create');
    await game(page, (CL, realm) => CL.ui.setCreator({ name: 'Ada', origin: 'scout', realm, begin: 'full' }), realm);
    await press(page, '#primaryBtn');
    await inVillage(page);
    await waitMode(page, 'talk');
    await expect(page.locator('#talkMoment')).toBeVisible();
    await expect(page.locator('#talkMoment')).toHaveAttribute('aria-label', six.first);
    await whole(page, 'the first words');
    await say(page, 'What happened');
    if (realm === 'saltreach') {
      await say(page, 'Who would sell it?');
      await expect(page.locator('#overlayText')).toContainText('I only count.');
    } else await expect(page.locator('#talkOptions button', { hasText: 'Who would sell it?' })).toHaveCount(0);
    await say(page, 'What can I do?');
    await say(page, /^I’ll bring .+ back/);
    await waitMode(page, 'town');
    // Test setup: the witness, two volunteers and the ride.
    await game(page, (CL) => {
      const c = CL.campaign;
      let v = CL.story.talk('opening_witness', c);
      while (v) v = CL.story.choose(v, (v.options.find((o) => /Show me the way/.test(o.text)) || v.options[0]).index);
      while (CL.story.enlist(c));
      CL.world.leaveSettlement();
      const at = CL.story.castOf(c).hideout;
      Object.assign(c.world, { x: at.x, y: at.y, location: null });
      CL.parties.open(c.parties.find((p) => p.questTag === 'q0_robbers').id);
    });
    await waitMode(page, 'encounter');
    await whole(page, 'outside the hideout');
    if (realm === 'aurelian') {
      await expect(page.locator('#overlayText')).toContainText('“Front or back?” says Julia.');
      await press(page, page.locator('#encounterOptions button', { hasText: 'The back. Show me.' }));
    } else await press(page, page.locator('#encounterOptions button', { hasText: 'Go in' }));
    await waitMode(page, 'battle');
    await page.waitForTimeout(700); // the yard drawn, with what moves in it
    if (realm === 'aurelian') expect(await game(page, (CL) => [CL.game.battleMap.id, CL.game.hero.face])).toEqual(['yard_aurelian_back', 'left']);
    await game(page, (CL) => CL.debugTools.endBattleNow(true));
    await waitMode(page, 'talk');
    for (const words of six.ways) {
      await whole(page, words);
      await say(page, words);
    }
    await expect(page.locator('#talkOptions button', { hasText: 'Put it on.' })).toBeVisible();
    expect(await game(page, (CL) => CL.campaign.story.flags.q0_choice)).toBe(six.flag);
    await say(page, 'Put it on.');
    await say(page, 'I’ll take it to');
    await waitMode(page, 'result');
    // Test setup: the road, later in the story.
    expect(await game(page, (CL) => CL.story.view('road_driver', 'news', CL.campaign).text)).toContain(six.later);
  });
}
