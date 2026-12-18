// P14-T (milestone M9): the painted look's acceptance checks across the game, beside the tasks' own
// specs (art, portrait, portraits, hero-portrait, world-map) and Node tests (art-v02, art-battle-v02,
// portrait, portraits-everyone). Here: the two Art settings stay independent in all four pairs; the
// same hero and companion in the street, a battle, the menus and a conversation; colour at five
// complexions and every expression its own; a portrait's loading cold and warm, measured.
const { test, expect, open, waitMode, game, press, newGame } = require('./helpers');

/** In the page, for `ms`: the figure styles drawn and the place stamps baked. */
const drawnStyles = (page, ms = 700) =>
  page.evaluate(async (wait) => {
    const G = window.Crownless.gfx;
    const { figure } = G.fig;
    const cached = G.cached;
    const figures = new Set();
    const places = new Set();
    G.fig.figure = (ctx, x, y, L, P) => {
      figures.add(P.art || 'original');
      return figure(ctx, x, y, L, P);
    };
    G.cached = (key, ...rest) => {
      if (/^town-(ground|bld):/.test(key)) places.add(key.endsWith(':w') ? 'weathered' : 'original');
      return cached(key, ...rest);
    };
    await new Promise((r) => setTimeout(r, wait));
    G.fig.figure = figure;
    G.cached = cached;
    return { figures: [...figures].sort(), places: [...places].sort() };
  }, ms);

test('the two Art settings are independent: each of the four pairs draws its own figures and places', async ({ page }) => {
  await open(page);
  await newGame(page);
  await press(page, page.locator('#secondaryBtn', { hasText: 'Walk the streets' }));
  await waitMode(page, 'town');
  for (const figures of ['painted', 'original']) {
    for (const places of ['weathered', 'original']) {
      await game(page, (CL, [f, p]) => {
        CL.settings.set('artFigures', f);
        CL.settings.set('artSetting', p);
      }, [figures, places]);
      const seen = await drawnStyles(page);
      expect(seen.figures, `${figures} figures with ${places} places`).toEqual([figures === 'painted' ? 'v02' : 'original']);
      expect(seen.places, `${places} places with ${figures} figures`).toEqual([places]);
      const style = await game(page, (CL) => CL.gfx.art?.style?.() ?? null);
      if (style) expect(style.figures).toBe(figures);
    }
  }
});

test('one hero and one companion: the same look in the street, a battle, the menus and a conversation', async ({ page }) => {
  await open(page);
  await newGame(page);
  const r = await game(page, (CL) => {
    const G = CL.gfx;
    const c = CL.campaign;
    // A look of its own, so nothing passes by being the default.
    c.character.look = { ...c.character.look, hairStyle: 'braid', beardStyle: 'forked', face: { ...(c.character.look?.face || {}), shape: 'square', expression: 'grim' } };
    CL.companion?.join?.(c, 'mara');
    const sig = (L) => JSON.stringify({ contract: L.contract, lookSig: L.lookSig, skin: L.skin, hair: L.hair, eyes: L.eyes });
    const plan = (L, role) => JSON.stringify(G.portrait.plan(L, { role, headwear: 'bare' }).parts);
    const which = CL.gear.bestLoadout(c);
    const street = G.fig.heroFrom(c.character, c.equipment, { which, campaign: c }); // what the town draws (js/art/town.js)
    const menu = G.ui.heroLook(c.character); // the sheet, Appearance, the Journal
    // A band's fight from your own company (the benchmark's practice roster leaves companions out).
    CL.combat.startBattle({ id: 'band', name: 'Band', map: 'open_country', waves: [{ looter: 3 }], reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, loot: 'low' });
    const g = CL.game;
    const battle = G.battle.lookOf(g.hero);
    const mara = g.allies.find((u) => u.companion === 'mara');
    const out = {
      street: sig(street),
      menu: sig(menu),
      battle: sig(battle),
      plans: [plan(street, 'hero'), plan(menu, 'hero'), plan(battle, 'hero')],
      // The conversation's portrait is G.ui.portraitFor with the speaker's role and 'bare'.
      talk: G.ui.portraitFor(menu, 96, { role: 'hero', headwear: 'bare', context: 'dialogue', paint: false }).state,
      mara: null,
    };
    if (mara) {
      const inBattle = G.battle.lookOf(mara);
      const inMenu = G.fig.companionLook('mara');
      out.mara = { battle: JSON.stringify(inBattle.contract), menu: JSON.stringify(inMenu.contract), plans: [plan(inBattle, 'local'), plan(inMenu, 'local')], skin: [inBattle.skin, inMenu.skin] };
    }
    CL.ui.changeMode('map');
    return out;
  });
  expect(r.battle).toBe(r.menu);
  expect(r.street).toBe(r.menu);
  expect(new Set(r.plans).size, `one painted face: ${r.plans.join(' | ')}`).toBe(1);
  expect(r.plans[0]).toContain('["hair","braid"]');
  expect(r.talk).not.toBe('error');
  expect(r.mara, 'Mara fights beside the hero').not.toBeNull();
  if (r.mara) {
    expect(r.mara.battle).toBe(r.mara.menu);
    expect(r.mara.plans[0]).toBe(r.mara.plans[1]);
    expect(r.mara.skin[0]).toBe(r.mara.skin[1]);
  }
});

test('colour at five complexions, every expression its own, and a portrait cold then warm', async ({ page }, info) => {
  test.setTimeout(120_000);
  await open(page);
  await newGame(page);
  const r = await game(
    page,
    (CL) =>
      new Promise((resolve) => {
        const G = CL.gfx;
        const base = { seed: 4242, hair: '#3b2a20', eyes: '#493427', realm: 'valedorn', lookChosen: true, contract: { hairStyle: 'short', beardStyle: 'clean', face: { shape: 'oval', eyes: 'natural', nose: 'natural', mouth: 'natural', expression: 'easy' }, markings: [] } };
        const settle = (L, opts) =>
          new Promise((done) => {
            const t0 = performance.now();
            const attempt = () => {
              const c = G.portrait.canvas(L, 192, { role: 'hero', ...opts, onSettle: attempt });
              if (c) done({ c, ms: performance.now() - t0 });
            };
            attempt();
          });
        // The middle of the face: the cheeks, nose and mouth (the plate's own frame, in the square).
        const sample = (c) => {
          const x = c.getContext('2d');
          const w = c.width;
          const d = x.getImageData(Math.round(w * 0.36), Math.round(w * 0.5), Math.round(w * 0.22), Math.round(w * 0.14)).data;
          let lum = 0;
          for (let i = 0; i < d.length; i += 4) lum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
          return lum / (d.length / 4);
        };
        const hash = (c) => {
          const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
          let h = 2166136261;
          for (let i = 0; i < d.length; i += 16) h = Math.imul(h ^ d[i] ^ (d[i + 1] << 8) ^ (d[i + 2] << 16), 16777619);
          return h >>> 0;
        };
        (async () => {
          G.portrait.clear?.();
          const cold = await settle({ ...base, skin: G.fig.SKINS[1] });
          const warm = await settle({ ...base, skin: G.fig.SKINS[1] }, { context: 'list' });
          const skins = [];
          for (const skin of G.fig.SKINS) skins.push({ skin, lum: sample((await settle({ ...base, skin })).c) });
          const expressions = [];
          for (const e of G.v02.EXPRESSIONS) expressions.push({ e, h: hash((await settle({ ...base, skin: G.fig.SKINS[1], contract: { ...base.contract, face: { ...base.contract.face, expression: e } } })).c) });
          resolve({ cold: cold.ms, warm: warm.ms, skins, expressions });
        })();
      }),
  );
  info.annotations.push({ type: 'portrait cold / warm ms', description: `${r.cold.toFixed(0)} / ${r.warm.toFixed(0)}` });
  info.annotations.push({ type: 'complexions (face luminance)', description: r.skins.map((s) => `${s.skin} ${s.lum.toFixed(0)}`).join(', ') });
  // Lighter skin paints a lighter face, in order, each its own.
  for (let i = 1; i < r.skins.length; i++) expect(r.skins[i].lum, `${r.skins[i].skin} darker than ${r.skins[i - 1].skin}`).toBeLessThan(r.skins[i - 1].lum - 3);
  expect(new Set(r.expressions.map((x) => x.h)).size, `expressions: ${r.expressions.map((x) => x.e).join(', ')}`).toBe(r.expressions.length);
  // The second open of the same records needs no fetch.
  expect(r.warm).toBeLessThan(r.cold);
});
