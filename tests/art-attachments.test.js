// P14-FIXES: the attachment tables cover the production catalogues, including the two new rings.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

test('all hair, beard and headwear styles have seating landmarks', () => {
  const { CL } = loadGame();
  const { attachments: A, v02 } = CL.gfx;
  for (const id of v02.GEAR) assert.equal(A.coverSeating[id].length, 5, id);
  for (const id of v02.HAIR_STYLES.filter((s) => s !== 'bald')) assert.equal(A.hairSeating[id].length, 5, id);
  for (const id of v02.BEARD_STYLES.filter((s) => s !== 'clean')) {
    assert.equal(A.beardAnchors[id].length, 5, id);
    assert.equal(A.spriteBeardAnchors(id, true, -72).length, 3, id);
  }
});

test('all head attachments reach their marks without folding the sampled mesh', () => {
  const { CL } = loadGame();
  const { attachments: A, v02, drawnFace } = CL.gfx;
  for (const shape of v02.FACE_SHAPES) {
    const { temple } = drawnFace.layout({}, { shape, lipShape: v02.LIPS.natural, expression: 'easy' });
    const scalp = [
      [355, 85],
      [355 - temple * 0.83, 239],
      [355 + temple * 0.85, 239],
      [355 - temple, 380],
      [355 + temple, 380],
    ];
    for (const seat of [...Object.values(A.hairSeating), ...Object.values(A.coverSeating)]) {
      const { from, to, transform } = A.headAttachment(seat, scalp, true);
      assert.equal(A.headAttachment(seat, scalp, false).transform, null);
      for (const [i, point] of from.entries()) {
        const [x, y] = transform(...point);
        assert.ok(Math.hypot(x - to[i][0], y - to[i][1]) < 1e-6);
      }
      for (let y = -44; y < 930; y += 86)
        for (let x = -44; x < 772; x += 86) {
          const p = transform(x, y),
            r = transform(x + 1, y),
            d = transform(x, y + 1);
          const area = (r[0] - p[0]) * (d[1] - p[1]) - (r[1] - p[1]) * (d[0] - p[0]);
          assert.ok(area > 0, `${shape} / ${seat} at ${x},${y}`);
        }
    }
  }
});

test('sprite scalp fitting seats the crown and both temples without folding any view', () => {
  const { CL } = loadGame();
  const { v02 } = CL.gfx;
  for (const shape of v02.FACE_SHAPES) {
    for (const side of [false, true]) {
      const { from, to, point } = v02.scalpFit(shape, side);
      assert.equal(from.length, 5);
      for (const [i, anchor] of from.entries()) {
        const [x, y] = point(...anchor);
        assert.ok(Math.hypot(x - to[i][0], y - to[i][1]) < 1e-6, `${shape} landmark ${i}`);
      }
      for (let y = -118; y <= -50; y += 3)
        for (let x = -26; x <= 26; x += 3) {
          const p = point(x, y);
          const r = point(x + 1, y);
          const d = point(x, y + 1);
          const area = (r[0] - p[0]) * (d[1] - p[1]) - (r[1] - p[1]) * (d[0] - p[0]);
          assert.ok(area > 0, `${shape} / ${side ? 'profile' : 'front/back'} at ${x},${y}`);
        }
    }
  }
});
