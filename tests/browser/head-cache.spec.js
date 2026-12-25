// P16-02: no head reaches the edge of the box its image is kept in, and a kept head looks as the painted one does.
const { test, expect, open, game } = require('./helpers');

test('every face, hair, beard and headwear lies inside the box', async ({ page }) => {
  await open(page);
  const e = await game(page, (CL) => {
    const V = CL.gfx.v02;
    const box = V.HEAD_BOX;
    const c = document.createElement('canvas');
    Object.assign(c, { width: 260, height: 260 });
    const x = c.getContext('2d', { willReadFrequently: true });
    const out = [999, 999, -999, -999];
    for (const shape of V.FACE_SHAPES)
      for (const face of ['down', 'right', 'up']) {
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.clearRect(0, 0, 260, 260);
        x.setTransform(2, 0, 0, 2, 130, 250); // one over another: only the outermost pixels matter
        const paint = (hair, beard, wear) => {
          const ring = /crown|circlet/.test(wear || '');
          const L = { seed: 2, skin: '#e0b48c', hair: '#5a4030', helmet: ring ? null : wear, crown: ring ? (wear === 'crown' ? true : wear) : null, contract: { hairStyle: hair, beardStyle: beard, face: { shape, expression: 'warm', nose: 'broad', eyes: 'round', mouth: 'wide' } } };
          V.head(x, L, CL.gfx.fig.features(L), face, { t: 0 });
        };
        for (const h of V.HAIR_STYLES) paint(h, 'clean', null);
        for (const b of V.BEARD_STYLES) paint('short', b, null);
        for (const w of V.GEAR) paint('long', 'full', w);
        const d = x.getImageData(0, 0, 260, 260).data;
        for (let j = 0; j < 260; j++)
          for (let i = 0; i < 260; i++)
            if (d[(j * 260 + i) * 4 + 3]) {
              const [u, v] = [(i - 130) / 2, (j - 250) / 2];
              out[0] = Math.min(out[0], u);
              out[1] = Math.min(out[1], v);
              out[2] = Math.max(out[2], u + 0.5);
              out[3] = Math.max(out[3], v + 0.5);
            }
      }
    return { out, box };
  });
  expect(e.out[0]).toBeGreaterThan(e.box.x + 1);
  expect(e.out[1]).toBeGreaterThan(e.box.y + 1);
  expect(e.out[2]).toBeLessThan(e.box.x + e.box.w - 1);
  expect(e.out[3]).toBeLessThan(e.box.y + e.box.h - 1);
});

test('kept or painted straight, a figure differs less than from a quarter of a pixel of movement', async ({ page }) => {
  await open(page);
  const r = await game(page, (CL) => {
    const G = CL.gfx;
    const c = document.createElement('canvas');
    Object.assign(c, { width: 260, height: 260 });
    const x = c.getContext('2d', { willReadFrequently: true });
    const shot = (L, face, k, keep, dx) => {
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.fillStyle = '#7d9a55';
      x.fillRect(0, 0, 260, 260);
      x.setTransform(k, 0, 0, k, 130.3 + dx, 220.6);
      G.fig.figure(x, 0, 0, L, { face, atk: { phase: 'windup', k: 0.4 }, t: 1, scale: 1.12, art: 'v02', role: 'local', keep });
      return x.getImageData(0, 0, 260, 260).data;
    };
    const apart = (a, b) => {
      let [sum, sharpA, sharpB] = [0, 0, 0];
      for (let i = 4; i < a.length; i += 4) {
        sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
        sharpA += (a[i + 1] - a[i - 3]) ** 2;
        sharpB += (b[i + 1] - b[i - 3]) ** 2;
      }
      return { sum, sharp: sharpB / sharpA };
    };
    const out = [];
    Object.keys(CL.content.table('troops')).slice(0, 12).forEach((t, i) => {
      const L = G.fig.troopLook(t, 'valedorn', 1 + (i % 4));
      for (const k of [1.4, 2.6, 4]) {
        const face = ['down', 'left', 'right', 'up'][i % 4];
        const straight = shot(L, face, k, false, 0);
        const kept = apart(straight, shot(L, face, k, true, 0));
        out.push({ t, k, kept: kept.sum, sharp: kept.sharp, moved: apart(straight, shot(L, face, k, false, 0.25)).sum });
      }
    });
    return { out, kept: G.v02.headCache.hits };
  });
  expect(r.kept).toBe(36);
  for (const o of r.out) {
    expect(o.kept, `${o.t} at ${o.k}`).toBeLessThan(o.moved);
    expect(o.sharp, `${o.t} at ${o.k}: as sharp`).toBeGreaterThan(0.97);
  }
});
