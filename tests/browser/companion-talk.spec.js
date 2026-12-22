// P13-09: the companions' conversations by real input, at desktop and phone size: the Talk button in the
// Party screen (and that it says when they have something to say), a conversation heard, a request taken;
// the fight won, the scene opens by itself on the map; and the new person waits in Vessara's menu.
const { test, expect, open, waitMode, game, press, newGame, pressTown } = require('./helpers');
const inside = async (page, loc) => {
  const b = await loc.boundingBox();
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
};
const option = (page, re) => page.locator('#talkOptions button', { hasText: re });

test('Sigrun: talk from the Party screen, take her request, win, and she speaks on the map', async ({ page }) => {
  await open(page);
  await newGame(page);
  await game(page, (CL) => {
    const c = CL.campaign;
    CL.story.state(c).quests.q0 = { ...CL.story.state(c).quests.q0, status: 'done', stage: null };
    CL.settings.set('tips', false);
    CL.retinue.join(c, 'sigrun');
    c.day += 6;
    CL.parties.tick = () => null; // the world holds still
    Object.assign(c.world, { location: null });
    CL.ui.changeMode('map');
  });
  await press(page, '#partyBtn');
  await waitMode(page, 'character');
  const talk = page.locator('.companionTalk[data-talk="sigrun"]');
  await talk.scrollIntoViewIfNeeded();
  await expect(talk).toHaveText('Talk to Sigrun Ashfoot · something to say');
  await inside(page, talk);
  await press(page, talk);
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayTitle')).toHaveText('Sigrun');
  await expect(page.locator('#talkPortrait')).toBeVisible();
  await press(page, option(page, /home like/));
  await expect(page.locator('#overlayText')).toContainText('eleven goats');
  await press(page, option(page, /sorry about your brother/));
  await press(page, option(page, /Leif/));
  await waitMode(page, 'map');
  // The request, then the fight, beaten with her there: her scene opens by itself.
  await press(page, '#partyBtn');
  await waitMode(page, 'character');
  await talk.scrollIntoViewIfNeeded();
  await press(page, talk);
  await press(page, option(page, /looking east/));
  await press(page, option(page, /find him together/));
  await waitMode(page, 'map');
  await game(page, (CL) => {
    const c = CL.campaign;
    const p = c.parties.find((x) => x.questTag === 'sq_sigrun_torch_band');
    Object.assign(c.world, { x: p.x, y: p.y, location: null });
    CL.parties.open(p.id);
    CL.parties.attack();
    CL.debugTools.endBattleNow(true);
    CL.world.returnToMap();
  });
  await waitMode(page, 'talk');
  await expect(page.locator('#overlayText')).toContainText('The burned hand');
  const axes = () => game(page, (CL) => CL.campaign.inventory.hand_axe || 0);
  const before = await axes(); // the band's loot may hold one too
  await press(page, option(page, /to the clans/));
  await press(page, option(page, /It will be/));
  await waitMode(page, 'map');
  expect(await axes()).toBe(before + 1);
  expect(await game(page, (CL) => CL.story.questStatus(CL.campaign, 'sq_sigrun_torch'))).toBe('done');
});

test('Iacopo and Livia: Donna Orsola waits in Vessara, the tribune at Castra Nova', async ({ page }) => {
  await open(page);
  await newGame(page);
  for (const [id, quest, sid, who] of [
    ['iacopo', 'sq_iacopo_orsola', 'vessara', 'Donna Orsola'],
    ['livia', 'sq_livia_tribune', 'castra_nova', 'Tribune Varro'],
  ]) {
    await game(page, (CL, [id, quest, sid]) => {
      const c = CL.campaign;
      CL.settings.set('tips', false);
      if (CL.story.questStatus(c, 'q0') === 'active') CL.story.state(c).quests.q0 = { ...CL.story.state(c).quests.q0, status: 'done', stage: null };
      CL.retinue.join(c, id);
      CL.story.start(c, quest);
      c.gold = 500;
      const s = CL.content.get('settlements', sid);
      Object.assign(c.world, { x: s.mapX, y: s.mapY, location: sid });
      CL.ui.changeMode('settlement');
    }, [id, quest, sid]);
    const b = page.locator('#townMainPeople button, #townOtherPeople button', { hasText: who });
    await b.scrollIntoViewIfNeeded();
    await pressTown(page, b);
    await waitMode(page, 'talk');
    await expect(page.locator('#overlayTitle')).toHaveText(who);
    await press(page, option(page, id === 'iacopo' ? /the sixty/ : /Let her speak/));
    await press(page, option(page, id === 'iacopo' ? /glad to/ : /Come, Livia/));
    await waitMode(page, 'settlement');
    await expect(page.locator('#townMainPeople button, #townOtherPeople button', { hasText: who })).toHaveCount(0);
  }
});
