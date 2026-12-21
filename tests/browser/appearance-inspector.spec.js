const { test, expect, open, newGame, game, press, waitMode } = require('./helpers');

test('debug inspector previews speakers in any town and discards all appearance edits', async ({ page }) => {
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
  await expect(page.getByRole('button', { name: 'Browse characters' })).toBeDisabled();
  await page.getByRole('checkbox', { name: 'Inspect characters' }).check();
  await press(page, '#closeCheats');
  const before = await game(page, (CL) => ({ hero: CL.campaign.character, npc: CL.game.talk.npc, gold: CL.campaign.gold, saved: localStorage.getItem(CL.SAVEKEY) }));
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
  const after = await game(page, (CL) => ({ hero: CL.campaign.character, npc: CL.game.talk.npc, gold: CL.campaign.gold, saved: localStorage.getItem(CL.SAVEKEY) }));
  expect(after).toEqual(before);
  await press(page, page.getByRole('button', { name: 'Inspect appearance' }));
  await expect(editor.getByRole('combobox', { name: 'Headwear' })).toHaveValue('worn');
  await page.keyboard.press('Escape');
  await expect(editor).toHaveCount(0);
  const visitor = await game(page, (CL) => {
    const hub = Object.values(CL.content.table('town_hubs')).find((h) => h.settlement !== 'stonebridge' && h.npcs.some((n) => n.role === 'merchant'));
    const npc = CL.town.peopleOf(hub.settlement).find((n) => n.role === 'merchant');
    CL.campaign.world.location = hub.settlement;
    CL.game.talk = { npc, line: npc.lines[0] };
    CL.ui.changeMode('talk');
    return npc.name;
  });
  await press(page, page.getByRole('button', { name: 'Inspect appearance' }));
  await expect(page.getByRole('dialog', { name: visitor })).toBeVisible();
  await press(page, page.getByRole('dialog', { name: visitor }).getByRole('button', { name: 'Close' }));
  await game(page, (CL) => CL.debugTools.toggle(true));
  await page.getByRole('checkbox', { name: 'Inspect characters' }).uncheck();
  await press(page, '#closeCheats');
  await expect(page.getByRole('button', { name: 'Inspect appearance' })).toHaveCount(0);
});

test('debug character browser finds remote townspeople, companions, nobles and battle units', async ({ page }) => {
  await open(page, { storage: { crownless_dev: '1' } });
  await newGame(page);
  const { town, name, groups } = await game(page, (CL) => {
    const hub = Object.values(CL.content.table('town_hubs')).find((h) => h.settlement !== CL.campaign.world.location && h.npcs.length);
    const before = JSON.stringify(CL.campaign);
    const entries = CL.debugTools.appearanceEntries();
    for (const entry of entries) entry.look();
    if (JSON.stringify(CL.campaign) !== before) throw new Error('Browsing appearances changed the campaign');
    return { town: CL.content.get('settlements', hub.settlement).name, name: hub.npcs[0].name, groups: [...new Set(entries.map((entry) => entry.group))] };
  });
  expect(groups).toEqual(expect.arrayContaining(['Company', 'Townspeople', 'Nobles', 'Story speakers', 'Instructors', 'Companions']));
  await press(page, '#cheatBtn');
  await page.getByRole('checkbox', { name: 'Inspect characters' }).check();
  await press(page, page.getByRole('button', { name: 'Browse characters' }));
  const browser = page.getByRole('dialog', { name: 'Browse characters' });
  const search = browser.getByRole('searchbox', { name: 'Find a character' });
  await browser.getByRole('combobox', { name: 'Group' }).selectOption('Townspeople');
  await search.fill(town);
  await press(page, browser.getByRole('button').filter({ hasText: name }).first());
  const editor = page.getByRole('dialog', { name, exact: true });
  await expect(editor).toBeVisible();
  await expect(editor.getByRole('button', { name: /apply|save/i })).toHaveCount(0);
  await press(page, editor.getByRole('button', { name: 'Randomise' }));
  await press(page, editor.getByRole('button', { name: 'Close' }));
  await expect(search).toHaveValue(town);
  await press(page, browser.getByRole('button', { name: 'Close' }));
  await press(page, '#closeCheats');

  const enemy = await game(page, (CL) => {
    CL.debugTools.stressBattle(20);
    return CL.debugTools.appearanceEntries().find((entry) => entry.group === 'Current battle' && entry.detail === 'Enemy').name;
  });
  await waitMode(page, 'battle');
  await press(page, '#cheatBtn');
  await press(page, page.getByRole('button', { name: 'Browse characters' }));
  expect(await game(page, (CL) => CL.game.paused)).toBe(true);
  await expect(browser.getByRole('combobox', { name: 'Group' })).toHaveValue('Current battle');
  await search.fill(enemy);
  await press(page, browser.getByRole('button').filter({ hasText: enemy }).first());
  const fighter = page.getByRole('dialog', { name: enemy, exact: true });
  await expect(fighter.locator('#inspect-heroPreview')).toHaveAttribute('data-portrait', 'v02');
  await press(page, fighter.getByRole('button', { name: 'Close' }));
  await press(page, browser.getByRole('button', { name: 'Close' }));
  await expect.poll(() => game(page, (CL) => CL.game.paused)).toBe(false);
  await waitMode(page, 'battle');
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

test('V02 fits hair and every head covering and preserves only exposed locks', async ({ page }) => {
  await open(page);
  const result = await game(page, (CL) => {
    const G = CL.gfx;
    const canvas = Object.assign(document.createElement('canvas'), { width: 120, height: 144 });
    const ctx = canvas.getContext('2d');
    const view = (face, shape, hairStyle, wear, fit) => {
      const crown = ['crown', 'circlet', 'veil-circlet'].includes(wear);
      const L = {
        skin: '#d8a580', hair: '#c18e50', seed: 1,
        helmet: crown ? null : wear, crown: crown ? wear : null,
        contract: { hairStyle, beardStyle: 'clean', face: { shape } },
      };
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.translate(60, 238);
      ctx.scale(face === 'left' ? -2 : 2, 2);
      G.v02.head(ctx, L, G.fig.features(L), face, { reduced: true, spriteScalpFit: fit });
      ctx.restore();
      return canvas.toDataURL();
    };
    const failures = [];
    for (const face of ['down', 'right', 'left', 'up']) {
      const bare = view(face, 'long', 'bald', null, true);
      for (const style of G.v02.HAIR_STYLES.filter((id) => id !== 'bald')) {
        if (view(face, 'long', style, null, true) === bare) failures.push(`hair missing for ${face}/${style}`);
      }
      for (const wear of [null, ...G.v02.GEAR]) {
        const style = wear ? 'bald' : 'double-braid';
        if (view(face, 'long', style, wear, true) === view(face, 'long', style, wear, false))
          failures.push(`fit unchanged for ${face}/${wear}`);
      }
      if (view(face, 'broad', 'double-braid', 'kettle', true) === view(face, 'broad', 'bald', 'kettle', true))
        failures.push(`kettle hid the braids in ${face}`);
      if (view(face, 'broad', 'double-braid', 'great', true) !== view(face, 'broad', 'bald', 'great', true))
        failures.push(`closed helm leaked hair in ${face}`);
    }
    const rear = 'up';
    for (const wear of ['hood', 'coif', 'kerchief', 'veil-circlet']) {
      if (view(rear, 'broad', 'waves', wear, true) !== view(rear, 'broad', 'bald', wear, true))
        failures.push(`wrap leaked hair behind ${wear}`);
    }
    return failures;
  });
  expect(result).toEqual([]);
});

test('menu portraits use the sprite eye colour and keep pale stubble visible', async ({ page }) => {
  await open(page);
  const result = await game(page, async (CL) => {
    const G = CL.gfx;
    const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
    const portrait = (L, faces) => new Promise((resolve, reject) => {
      const cv = canvas(72, 72);
      const ctx = cv.getContext('2d');
      function draw() {
        const status = G.portrait.paint(ctx, 72, 72, L, { faces, context: 'dialogue', onSettle: draw });
        if (status === 'ready') resolve(ctx.getImageData(0, 0, 72, 72).data);
        if (status === 'error') reject(new Error(`portrait failed in ${faces}`));
      }
      draw();
    });
    const sprite = (L) => {
      const ctx = canvas(42, 58).getContext('2d');
      G.ui.figure(ctx, 42, 58, L, { face: 'down', reduced: true, art: 'v02' });
      return ctx.getImageData(0, 0, 42, 58).data;
    };
    const changed = (a, b) => {
      let n = 0;
      for (let i = 0; i < a.length; i += 4) {
        if (a[i + 3] < 180 || b[i + 3] < 180) continue;
        if (Math.max(...[0, 1, 2].map((c) => Math.abs(a[i + c] - b[i + c]))) > 8) n++;
      }
      return n;
    };
    const npc = CL.town.peopleOf('stonebridge').find((n) => n.id === 'innkeeper');
    const look = G.ui.speakerLook(npc, CL.campaign, 'stonebridge');
    const explicit = { ...look, eyes: G.fig.features(look).eyes };
    const style = {
      skin: '#edc6a9', hair: '#d9b36a', beard: '#d9b36a', seed: 1,
      contract: { hairStyle: 'fringe', beardStyle: 'clean', face: { shape: 'long', eyes: 'hooded', nose: 'button', mouth: 'wide', expression: 'scowl' } },
    };
    const stubble = { ...style, contract: { ...style.contract, beardStyle: 'stubble' } };
    const counts = { sprite: changed(sprite(style), sprite(stubble)) };
    const failures = [];
    for (const faces of ['studies', 'modular', 'drawn']) {
      const implicit = await portrait(look, faces);
      const chosen = await portrait(explicit, faces);
      if (implicit.some((value, i) => value !== chosen[i])) failures.push(faces);
      counts[faces] = changed(await portrait(style, faces), await portrait(stubble, faces));
    }
    return { failures, counts };
  });
  expect(result.failures).toEqual([]);
  expect(result.counts.sprite).toBeGreaterThan(3);
  for (const variant of ['studies', 'modular', 'drawn']) expect(result.counts[variant]).toBeGreaterThan(30);
});
