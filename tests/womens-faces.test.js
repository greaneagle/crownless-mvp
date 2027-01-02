// P17-40: faces for women. Six by the face's shape, two for the old and a weathered one; each redraws only its
// own eyes and lips when the chosen ones need it; four hairstyles on the face and on the figure; earrings, a
// ribbon and a comb, only ever by choice. A look without them is saved exactly as before.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('./helpers/load');

const plain = (x) => JSON.parse(JSON.stringify(x));
const record = (id) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'art', 'vectors', `${id}.json`), 'utf8'));
const contract = (shape = 'oval', o = {}) => ({ hairStyle: 'braid', beardStyle: 'clean', markings: [], face: { shape, eyes: 'natural', nose: 'natural', mouth: 'natural', expression: 'easy' }, ...o });
const NINE = ['woman', 'roundWoman', 'taperedWoman', 'squareWoman', 'longWoman', 'chiseledWoman', 'scout', 'elder', 'roundElder'];

test('a woman’s face follows its shape: six of them; a man never gets one', () => {
  const { CL } = loadGame();
  const P = CL.gfx.portrait;
  const study = (L, role = 'hero') => P.plan({ seed: 2, ...L }, { role }).study;
  const shapes = [...CL.character.FACE_SHAPES];
  const hers = new Set(shapes.map((s) => study({ female: true, contract: contract(s) })));
  assert.deepEqual([...hers].sort(), NINE.slice(0, 6).sort());
  for (const shape of shapes) for (const role of CL.gfx.v02.ROLES) for (const hair of ['#3b2a20', '#d8d4cc']) assert.ok(!NINE.includes(study({ hair, contract: contract(shape) }, role)), `${shape} ${role}`);
  for (const id of NINE) assert.ok(CL.gfx.portrait.STUDIES.includes(id) && CL.gfx.vectors.has('faces', id), id);
});

test('old and weathered women keep their own faces, two of the one and about one in five of the other', () => {
  const { CL } = loadGame();
  const P = CL.gfx.portrait;
  const old = new Set([...CL.character.FACE_SHAPES].map((s) => P.plan({ seed: 2, female: true, hair: '#d8d4cc', contract: contract(s) }, { role: 'local' }).study));
  assert.deepEqual([...old].sort(), ['elder', 'roundElder']);
  let worn = 0;
  for (let seed = 1; seed <= 500; seed++) if (P.plan({ seed, female: true, hair: '#3b2a20', contract: contract() }, { role: 'guard' }).study === 'scout') worn++;
  assert.ok(worn > 60 && worn < 140, `${worn} of 500`);
});

test('each woman’s record holds her eyes and lips apart, with where they and her ears are', () => {
  for (const id of NINE) {
    const r = record(`faces/${id}`);
    for (const k of ['eyes', 'lips']) assert.ok(r[k].length > 4, `${id}: ${k}`);
    assert.equal(r.irises.length, 2, id);
    assert.ok(r.lobes.every(([x, y]) => x > 120 && x < 590 && y > 540 && y < 620), `${id}: lobes`);
  }
});

test('four hairstyles more: named, seated, painted, and drawn from the front, the side and behind', () => {
  const { CL } = loadGame();
  const C = CL.character;
  assert.equal(C.WOMENS_HAIR.length, 4);
  for (const id of C.WOMENS_HAIR) {
    assert.ok(C.HAIR_STYLES.includes(id) && CL.gfx.v02.HAIR_STYLES.includes(id), id);
    assert.equal(CL.content.table('appearance').hairStyles.find((h) => h.id === id).for, 'women', id);
    const r = record(`hair/${id}`);
    assert.ok(r.placement.length === 4 && r.frame.length === 4, id);
    const p = CL.gfx.portrait.plan({ seed: 2, female: true, contract: contract('oval', { hairStyle: id }) }, { role: 'hero' });
    assert.deepEqual(plain(p.parts), [['faces', 'woman'], ['hair', id]]);
  }
});

test('earrings, a ribbon and a comb: never by default or by chance, for a woman only, kept in a fixed order', () => {
  const { CL } = loadGame();
  const C = CL.character;
  for (const g of ['woman', 'man', 'unspecified']) assert.ok(!('ornaments' in C.defaultLook(g)) && !('ornaments' in C.sanitizeLook({}, g)) && !('ornaments' in C.randomLook(g, () => 0.4)), g);
  const look = C.sanitizeLook({ ornaments: ['comb', 'earrings', 'tiara', 'comb'] }, 'woman');
  assert.deepEqual(plain(look.ornaments), ['earrings', 'comb']);
  assert.ok(!('ornaments' in C.sanitizeLook(look, 'man')));
  assert.notEqual(C.lookSig(look), C.lookSig(C.defaultLook('woman')));
  // They reach the portrait and the figure; under a helmet only what shows.
  const L = CL.gfx.fig.heroFrom({ name: 'Ada', gender: 'woman', look }, {});
  const plan = (o) => CL.gfx.portrait.plan({ ...L, ...o }, { role: 'hero' });
  assert.deepEqual([plan({}).ears, plain(plan({}).inHair)], [true, ['comb']]);
  assert.deepEqual([plan({ helmet: 'kettle' }).ears, plain(plan({ helmet: 'kettle' }).inHair)], [true, []]);
  assert.equal(plan({ helmet: 'great' }).ears, false);
  assert.notEqual(CL.gfx.v02.design(L).key, CL.gfx.v02.design(CL.gfx.fig.heroFrom({ name: 'Ada', gender: 'woman', look: C.defaultLook('woman') }, {})).key);
});
