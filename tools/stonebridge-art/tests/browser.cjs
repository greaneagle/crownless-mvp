/* Run on an HTTP-served build: node tools/stonebridge-art/tests/browser.cjs http://127.0.0.1:8124 */
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8124';
const executablePath = process.env.CROWNLESS_STONEBRIDGE_CHROMIUM || undefined;
const args = process.env.CROWNLESS_STONEBRIDGE_SINGLE_PROCESS === '1' ? ['--no-zygote', '--single-process'] : [];

async function showPainted(page) {
  await page.waitForFunction(() => {
    const portrait = document.querySelector('#workshop-menu-canvas');
    return portrait.getContext('2d').getImageData(0, 0, portrait.width, portrait.height).data
      .some((value, i) => i % 4 === 3 && value > 0);
  });
}

async function pair(page, fields) {
  // Drive the same fields as a player. Check the look at both renderer entry points.
  await page.evaluate(() => {
    const G = Crownless.gfx;
    const figure = G.fig.figure;
    const paint = stonebridgePortraitRig.paint;
    window.artCalls = { sprite: null, portrait: null };
    G.fig.figure = function (ctx, x, y, look, pose) {
      if (ctx.canvas.id === 'workshop-canvas') window.artCalls.sprite = look;
      return figure(ctx, x, y, look, pose);
    };
    stonebridgePortraitRig.paint = function (ctx, w, h, look, cover) {
      const result = paint(ctx, w, h, look, cover);
      if (ctx.canvas.id === 'workshop-menu-canvas' && result === 'ready') window.artCalls.portrait = look;
      return result;
    };
  });
  const seed = page.locator('[name=seed]');
  await seed.fill('9728740');
  await page.getByRole('button', { name: 'Generate', exact: true }).click();
  await page.waitForFunction(expected => {
    const { sprite, portrait } = window.artCalls;
    return [sprite, portrait].every(look => look && Object.entries(expected).every(([key, value]) => look[key] === value));
  }, fields);
}

async function checkSpriteCatalogue(page) {
  // Exercise the real Canvas paths of every option in all four facings.
  return page.evaluate(() => {
    const takeIds = name => [...document.querySelector(`[name=${name}]`).options].map(option => option.value);
    const hairstyles = takeIds('hairStyle');
    const beards = takeIds('beardStyle');
    const covers = takeIds('headwear').filter(id => id !== 'none');
    const canvas = Object.assign(document.createElement('canvas'), { width: 140, height: 140 });
    const ctx = canvas.getContext('2d');
    const base = { ...Crownless.gfx.fig.heroLook(), hair:'#d8d4cc', beard:'#d8d4cc', lookChosen:true };
    for (const face of ['down', 'right', 'up', 'left']) {
      const poses = { face, scale: 2, reduced: true };
      const looks = [
        ...hairstyles.map(portraitHairStyle => ({ portraitHairStyle })),
        ...beards.map(workshopBeard => ({ workshopBeard })),
        ...covers.map(id => {
          const slot = stonebridgeGear.catalog[id][1];
          return { [slot]: slot === 'crown' ? true : id };
        }),
      ];
      for (const options of looks) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const look = { ...base, helmet:null, hat:null, workshopBeard:'clean', ...options };
        stonebridgeClassicTempera.figureV02(ctx, 70, 116, look, poses, 'hero');
        const ink = ctx.getImageData(0, 0, 140, 140).data.some((value, i) => i % 4 === 3 && value > 0);
        if (!ink) throw Error(`Blank ${face} sprite for ${JSON.stringify(options)}`);
      }
    }
    return [hairstyles.length, beards.length, covers.length];
  });
}

async function run(browser, layout) {
  const page = await browser.newPage({ viewport: layout.viewport, isMobile: layout.mobile, hasTouch: layout.mobile });
  page.setDefaultTimeout(30_000);
  const errors = [];
  const requests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => {
    if (message.text().includes('[Crownless] Frame exception')) errors.push(message.text());
  });
  page.on('request', request => requests.push(request.url()));
  try {
    await page.goto(url);
    await page.waitForFunction(() => window.Crownless?.game?.mode === 'town');
    const figures = page.locator('#stonebridge-compare');
    const landscape = page.locator('#stonebridge-environment');
    assert.equal(await figures.locator('option').count(), 2);
    assert.equal(await landscape.locator('option').count(), 2);
    await landscape.selectOption('original');
    assert.equal(await figures.inputValue(), 'classic-tempera-v02');
    await figures.selectOption('original');
    assert.equal(await landscape.inputValue(), 'original');
    await landscape.selectOption('weathered');
    assert.equal(await figures.inputValue(), 'original');
    await figures.selectOption('classic-tempera-v02');
    assert(!requests.some(request => request.includes('/artwork/')), 'street loads no portrait payload');
    await page.locator('#stonebridge-zoom-in').click();
    assert.notEqual(await page.locator('#stonebridge-zoom-fit').textContent(), '100%');
    await page.locator('#stonebridge-zoom-fit').click();

    await page.locator('#workshop-open').click();
    await showPainted(page);
    if (!layout.mobile) assert.deepEqual(await checkSpriteCatalogue(page), [15, 7, 15]);
    assert(requests.some(request => request.endsWith('/artwork/reference/hero.json')));
    assert(!requests.some(request => request.endsWith('/artwork/gear/great.json')), 'unused headwear is not fetched');
    await pair(page, { portraitHairStyle: 'braided-crown', workshopBeard: 'goatee', hair: '#d9b36a' });
    await page.locator('#workshop-facing').selectOption('left');
    await page.locator('#workshop-motion').selectOption('walk');
    await page.locator('[name=noseShape]').selectOption('arched');
    await page.waitForFunction(() => window.artCalls.portrait?.workshopNose === 'arched');
    await page.locator('#workshop-apply').click();
    await page.locator('.stonebridge-party-portrait').waitFor();
    await page.waitForFunction(() => Boolean(stonebridgeArtwork.get('gear', 'hood')));
    assert.equal(await page.evaluate(() => Crownless.game.mode), 'character');
    assert.equal(await page.evaluate(() => stonebridgeWorkshop.heroLook(Crownless.gfx.fig.heroLook()).portraitHairStyle), 'braided-crown');
    assert.equal(await page.evaluate(() => Crownless.campaign.character.look.hairStyle), 'short', 'the workshop appearance stays in memory');

    const covers = await page.evaluate(() => {
      const CL = Crownless;
      CL.town.enter('stonebridge');
      const npcs = CL.game.town.npcs;
      const street = role => CL.gfx.town.personLook(npcs.find(npc => npc.role === role), 'valedorn').hat ?? null;
      const menu = role => {
        const speaker = CL.gfx.ui.speakerLook(npcs.find(npc => npc.role === role), CL.campaign);
        return stonebridgePortraitRig.coveringOf({ ...speaker, stonebridgeDialogue: true }, true)?.wear ?? null;
      };
      return { hilde: [street('innkeeper'), menu('innkeeper')], maren: [street('elder'), menu('elder')] };
    });
    assert.deepEqual(covers, { hilde: [null, null], maren: ['coif', 'coif'] });
    await page.evaluate(() => {
      const CL = Crownless;
      CL.game.talk = { npc: CL.game.town.npcs.find(npc => npc.role === 'elder'), line: 'Welcome to Stonebridge.' };
      CL.ui.changeMode('talk');
    });
    await page.waitForFunction(() => Boolean(stonebridgeArtwork.get('gear', 'coif')));
    await page.locator('#talkPortrait.stonebridge-dialogue-portrait').waitFor();
    await page.waitForFunction(() => Boolean(stonebridgeArtwork.get('faces', 'elder')));

    assert(requests.every(request => new URL(request).origin === new URL(url).origin || request.startsWith('data:')));
    assert(!requests.some(request => /\.(avif|gif|jpe?g|png|webp)(\?|$)/i.test(request)), 'no raster image requests');
    assert.deepEqual(errors, []);
    console.log(`Passed ${layout.name}`);
  } finally {
    await page.close();
  }
}

(async () => {
  const layouts = [
    { name: 'desktop', viewport: { width: 1280, height: 720 } },
    { name: 'landscape phone', viewport: { width: 812, height: 375 }, mobile: true },
  ];
  for (const layout of layouts) {
    const browser = await chromium.launch({ executablePath, args });
    try {
      await run(browser, layout);
    } finally {
      await browser.close();
    }
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
