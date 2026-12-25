// A fighter's baked image (js/art/battle.js `baked`) is never cut off by its box: no painted pixel on its
// edge, in every facing, walk step and pose, on horse, on foot and fallen, with every weapon, in both arts.
const { test, expect, open, game } = require('./helpers');

/** Bake every troop (or a fighter with every weapon item) in every pose; the images with paint on an edge. */
function sweep(CL, { figures, what }) {
  const G = CL.gfx;
  const g = CL.game;
  window.requestAnimationFrame = () => 0; // only this draws
  CL.settings.set('artFigures', figures);
  CL.combat.startBattle(CL.debugTools.benchDef(40, {}));
  g.battleMap = { ...g.battleMap, obstacles: [], decor: [] };
  Object.assign(g.hero, { x: -9999, y: -9999 });
  CL.render.busyBattle = () => true; // blows, draws and guards are baked too
  let now = 1e6;
  performance.now = () => now;
  let atk = null;
  CL.profile.attackProgress = () => atk;
  const real = G.cached;
  const seen = new Set();
  const cut = new Set();
  let fallen = 0;
  let label = '';
  let k = 1;
  G.cached = (key, ...rest) => {
    const img = real(key, ...rest);
    if (!/^[uf]:/.test(key) || seen.has(key)) return img;
    seen.add(key);
    if (key[0] === 'f') fallen++;
    const x = img.getContext('2d');
    const [w, h] = [img.width, img.height];
    const sides = { left: [0, 0, 1, h], top: [0, 0, w, 1], right: [w - 1, 0, 1, h], bottom: [0, h - 1, w, 1] };
    for (const [side, at] of Object.entries(sides)) if (x.getImageData(...at).data.some((v, i) => i % 4 === 3 && v)) cut.add(`${label}: ${side}`);
    return img;
  };
  const c = document.createElement('canvas');
  Object.assign(c, { width: 4, height: 4 });
  const ctx = c.getContext('2d');
  const poses = [['stand', null, {}], ['guard', null, { guard: true }], ['broken', null, { guardBrokenUntil: 1e9 }]];
  for (const phase of ['windup', 'active', 'recovery']) for (const q of [0.1, 0.5, 0.9]) poses.push([`${phase} ${q}`, { phase, k: q }, {}]);
  const shots = [['draw 0.1', null, { drawn: 0.1 }], ['draw 0.5', null, { drawn: 0.5 }], ['draw 0.9', null, { drawn: 0.9 }], ['shot', null, { shot: 0.2 }]];
  const bake = (troop, name, set) => {
    const kinds = CL.units.makeUnit(300, 300, 'enemy', troop).ranged ? [...poses, ...shots] : poses;
    for (const face of ['down', 'up', 'left', 'right'])
      for (const [pose, a, more] of kinds)
        for (k of [1, 2.3]) {
          const u = CL.units.makeUnit(300, 300, 'enemy', troop);
          Object.assign(u, { face, attackCooldown: 99 }, set, more);
          if (more.drawn) Object.assign(u, { target: { alive: true }, attackCooldown: (1 - more.drawn) * (u.ranged.cooldown || 1.6) });
          atk = a;
          g.allies = [];
          g.enemies = [u];
          label = `${name}, ${face}, ${pose}, ×${k}`;
          // Standing, then moving a little each frame until the six steps of the walk have been drawn.
          for (let i = 0; i < (pose === 'stand' ? 14 : 1); i++) {
            G.battle.draw(ctx, g, { x: 280, y: 280, w: 40, h: 40 }, k);
            now += 50;
            u.x += i % 2 ? -5 : 5;
          }
          if (pose !== 'stand') continue;
          Object.assign(u, { alive: false, ground: true, downAt: g.t });
          label = `${name}, fallen, ${face}, ×${k}`;
          G.battle.draw(ctx, g, { x: 280, y: 280, w: 40, h: 40 }, k);
        }
  };
  const troops = Object.entries(CL.content.table('troops')).filter(([, t]) => t.role !== 'hero');
  if (what === 'troops')
    for (const [id, t] of troops) {
      bake(id, id, {});
      if (t.role === 'cavalry') {
        bake(id, `${id} facing left`, { id: 1 });
        bake(id, `${id}, a lord`, { named: 'Lord' });
        bake(id, `${id}, off the horse`, { mounted: false, mount: null });
      }
    }
  else
    for (const [id, it] of Object.entries(CL.content.table('items')))
      if (it.slot === 'weapon') {
        g.duel = { ...(g.duel || {}), kit: { weapon: id } };
        g.battleId = `kit ${id}`;
        bake('mercenary', id, { duelist: 'Tess' });
      }
  g.mode = 'result';
  return { images: seen.size, fallen, cut: [...cut] };
}

for (const figures of ['painted', 'original'])
  for (const what of ['troops', 'weapons'])
    test(`no baked fighter is cut off: ${what}, ${figures}`, async ({ page }) => {
      test.setTimeout(120_000);
      await open(page);
      const r = await game(page, sweep, { figures, what });
      expect(r.images).toBeGreaterThan(1000);
      expect(r.fallen).toBeGreaterThan(80);
      expect(r.cut).toEqual([]);
    });
