const { test, expect, open, newGame, game, press, waitMode } = require('./helpers');

test('debug inspector previews the speaker and discards all appearance edits', async ({ page }) => {
  await open(page);
  await newGame(page);
  const speak = () =>
    game(page, (CL) => {
      const npc = CL.town.peopleOf('stonebridge').find((n) => n.role === 'merchant');
      CL.game.talk = { npc, line: npc.lines[0] };
      CL.ui.changeMode('talk');
    });
  await speak();
  await waitMode(page, 'talk');
  await expect(page.getByRole('button', { name: 'Inspect appearance' })).toHaveCount(0);
  await game(page, (CL) => CL.debugTools.toggle(true));
  await page.getByRole('checkbox', { name: 'Inspect Stonebridge speakers' }).check();
  await press(page, '#closeCheats');
  const before = await game(page, (CL) => ({ hero: CL.campaign.character, npc: CL.game.talk.npc, gold: CL.campaign.gold }));
  await press(page, page.getByRole('button', { name: 'Inspect appearance' }));
  const editor = page.getByRole('dialog', { name: before.npc.name });
  await expect(editor).toBeVisible();
  await expect(editor.getByRole('combobox', { name: 'Headwear' })).toHaveValue('worn');
  await expect(editor.getByRole('combobox', { name: 'Headwear' }).locator('option:checked')).toHaveText('Original · cap');
  await editor.getByRole('combobox', { name: 'Portrait style' }).selectOption('drawn');
  await editor.getByRole('combobox', { name: 'Headwear' }).selectOption('none');
  await editor.getByRole('combobox', { name: 'Sprite facing' }).selectOption('left');
  await expect(editor.locator('#inspect-lookFace')).toHaveAttribute('data-portrait', 'ready');
  await expect(editor.locator('#inspect-heroPreview')).toHaveAttribute('data-portrait', 'v02');
  await press(page, editor.getByRole('button', { name: 'Close' }));
  await waitMode(page, 'talk');
  const after = await game(page, (CL) => ({ hero: CL.campaign.character, npc: CL.game.talk.npc, gold: CL.campaign.gold }));
  expect(after).toEqual(before);
  await press(page, page.getByRole('button', { name: 'Inspect appearance' }));
  await expect(editor.getByRole('combobox', { name: 'Headwear' })).toHaveValue('worn');
});

test('the code-drawn portrait changes individual features and skips painted face records', async ({ page }) => {
  const faceRequests = [];
  page.on('request', (request) => {
    if (/\/art\/vectors\/(faces|heads|eyes|nose|mouth)\//.test(request.url())) faceRequests.push(request.url());
  });
  await open(page);
  const snapshot = await game(page, (CL) => {
    const P = CL.gfx.portrait;
    const base = {
      seed: 1,
      hair: '#573f37',
      eyes: '#638399',
      skin: '#d8a681',
      contract: { hairStyle: 'bald', beardStyle: 'clean', face: { shape: 'oval', eyes: 'natural', nose: 'natural', mouth: 'natural', expression: 'easy' } },
    };
    const portrait = (patch) => P.canvas({ ...base, contract: { ...base.contract, face: { ...base.contract.face, ...patch } } }, 120, { faces: 'drawn' })?.toDataURL();
    return [portrait({}), portrait({ eyes: 'hooded' }), portrait({ nose: 'button' }), portrait({ mouth: 'full' }), portrait({ expression: 'scowl' })];
  });
  expect(snapshot.every((v) => v?.startsWith('data:image/png'))).toBe(true);
  expect(new Set(snapshot).size).toBe(snapshot.length);
  expect(faceRequests).toEqual([]);
});
