// P17-41 (D-P17q): a hero is a man or a woman; each is offered hair, beards and small things of their own, by choice
// and by chance; changing your mind keeps the rest, and twice changes nothing. No rule, price or chance differs.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('./helpers/load');

const ROOT = path.join(__dirname, '..');
const plain = (v) => JSON.parse(JSON.stringify(v));
const seeded = (r) => () => (r = (r * 9301 + 0.49297) % 1);
const ids = (list) => plain(list.map((x) => x.id));

test('the lists: every choice is a man’s, a woman’s or both’s, and turns into one the other has', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const A = CL.content.table('appearance');
  assert.deepEqual(plain(C.GENDERS), ['man', 'woman']);
  assert.deepEqual(ids(C.offered('hairStyles', 'man')), ['short', 'crop', 'side-part', 'fringe', 'receding', 'court-curls', 'long', 'tied', 'bald']);
  assert.deepEqual(ids(C.offered('hairStyles', 'woman')), ['short', 'court-curls', 'long', 'half-up', 'waves', 'tied', 'bun', 'braid', 'double-braid', 'braided-crown', 'bob', 'over-shoulder', 'low-knot', 'wrapped-braid']);
  assert.deepEqual(ids(C.offered('beards', 'woman')), ['clean']);
  assert.equal(C.offered('beards', 'man').length, C.BEARD_STYLES.length);
  assert.deepEqual([C.offered('ornaments', 'man').length, C.offered('ornaments', 'woman').length], [0, 3]);
  assert.equal(C.offered('markings', 'man').length, C.offered('markings', 'woman').length, 'markings are both’s');
  for (const list of ['hairStyles', 'beards']) {
    for (const x of A[list]) {
      if (!x.for) continue;
      assert.ok(['men', 'women'].includes(x.for), x.id);
      assert.equal(A[list].find((o) => o.id === x.near)?.for, undefined, `${x.id}: its nearest is both’s`);
      assert.ok(x.near, x.id);
    }
  }
});

test('200 looks by chance for each: only from the right list, and every one of it; no hard face for a woman', () => {
  const { CL } = loadGame();
  const C = CL.character;
  for (const gender of ['man', 'woman']) {
    const rnd = seeded(0.37);
    const seen = new Set();
    for (let i = 0; i < 200; i++) {
      const L = C.randomLook(gender, rnd);
      assert.deepEqual(plain(C.suitLook(L, gender)), plain(L), `${gender}: ${L.hairStyle}, ${L.beardStyle}`);
      assert.ok(!('ornaments' in L));
      if (gender === 'woman') assert.ok(!C.HARD.includes(L.face.expression), L.face.expression);
      seen.add(L.hairStyle);
    }
    assert.equal(seen.size, C.offered('hairStyles', gender).length, gender);
  }
});

test('changing your mind: the rest stays, a feature the other has not becomes its nearest, and back again is the first look', () => {
  const { CL } = loadGame();
  const C = CL.character;
  for (const [from, to] of [['man', 'woman'], ['woman', 'man']]) {
    const rnd = seeded(0.61);
    for (let i = 0; i < 200; i++) {
      const first = C.randomLook(from, rnd);
      if (from === 'woman' && i % 2) first.ornaments = ['earrings', 'comb'];
      const other = C.changeGender(first, to);
      assert.deepEqual(plain(C.suitLook(other, to)), plain(other));
      for (const k of ['skin', 'hair', 'eyes', 'cloak', 'face', 'markings']) assert.deepEqual(plain(other[k]), plain(first[k]), k);
      assert.deepEqual(plain(C.changeGender(other, from, first)), plain(first));
    }
  }
  assert.equal(C.changeGender({ hairStyle: 'double-braid' }, 'man').hairStyle, 'tied');
  assert.equal(C.changeGender({ hairStyle: 'bald', beardStyle: 'forked' }, 'woman').beardStyle, 'clean');
  // Something changed in between goes along; each keeps their own hair.
  const back = C.changeGender({ ...C.defaultLook('woman'), eyes: '#638399', hairStyle: 'bun' }, 'man', C.sanitizeLook({ hairStyle: 'bald', beardStyle: 'full' }));
  assert.deepEqual([back.eyes, back.hairStyle, back.beardStyle], ['#638399', 'bald', 'full']);
});

test('the hero: a man or a woman, kept in a save; anything else reads as a man; the same strength and price', () => {
  const { CL } = loadGame({ party: true });
  const C = CL.character;
  for (const gender of [undefined, 'unspecified', 'dragon', 7]) assert.equal(C.create({ name: 'Q', gender, origin: 'scout' }).gender, 'man');
  const look = { hairStyle: 'double-braid', beardStyle: 'forked' };
  const man = C.create({ name: 'Q', gender: 'man', origin: 'scout', look });
  const woman = C.create({ name: 'Q', gender: 'woman', origin: 'scout', look });
  assert.deepEqual([man.look.hairStyle, man.look.beardStyle], ['tied', 'forked']);
  assert.deepEqual([woman.look.hairStyle, woman.look.beardStyle], ['double-braid', 'clean']);
  assert.deepEqual(plain({ ...woman, gender: 0, look: 0 }), plain({ ...man, gender: 0, look: 0 }), 'nothing else differs');
  const c = CL.campaign;
  c.character = woman;
  CL.save.write();
  const loaded = CL.save.load();
  assert.equal(loaded.character.gender, 'woman');
  assert.equal(loaded.character.look.hairStyle, 'double-braid');
  C.setLook({ ...woman.look, beardStyle: 'full' }, c);
  assert.equal(c.character.look.beardStyle, 'clean', 'the hero’s page too');
});

test('the words: a lady of her own land; and nothing says unspecified', () => {
  const { CL } = loadGame({ party: true });
  const c = CL.campaign;
  for (const [gender, title] of [['man', 'Lord'], ['woman', 'Lady']]) {
    c.character.gender = gender;
    assert.equal(CL.firstWeek.rungs(c).find((r) => r.id === 'lord').name, title);
  }
  for (const dir of ['js', 'data', 'types']) {
    for (const f of fs.readdirSync(path.join(ROOT, dir), { recursive: true })) {
      if (/\.(js|ts)$/.test(f)) assert.doesNotMatch(fs.readFileSync(path.join(ROOT, dir, f), 'utf8'), /unspecified/i, f);
    }
  }
  assert.doesNotMatch(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), /unspecified|Presentation/i);
});

test('a woman made by the game has no hard face by chance; a man may', () => {
  const { CL } = loadGame();
  const F = CL.gfx.fig;
  const seen = { true: new Set(), false: new Set() };
  for (let seed = 1; seed < 200; seed++) for (const female of [true, false]) seen[female].add(F.contractOf({ seed, female, hairStyle: 'braid' }).face.expression);
  for (const e of CL.character.HARD) assert.ok(!seen.true.has(e), e);
  assert.ok(seen.false.has('grim'));
});
