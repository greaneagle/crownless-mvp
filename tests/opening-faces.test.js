// P17-01: the opening's 18 people, three in each realm: a gender, an age and a face of their own, the same
// on the green, in the talk, in the driver's scene and in the company.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

const plain = (x) => JSON.parse(JSON.stringify(x));
const GREY = ['#d8d4cc', '#8a8a86'];

test('the opening’s people have looks that fit them, and no two look alike', () => {
  const { CL } = loadGame();
  const G = CL.gfx;
  const c = CL.campaign;
  const realms = Object.values(CL.content.table('factions')).filter((f) => f.story?.opening);
  assert.equal(realms.length, 6);
  const seen = new Set();
  for (const f of realms) {
    c.story.cast = { ...c.story.cast, crown: f.id };
    c.startRealm = f.id;
    for (const role of ['giver', 'witness', 'driver']) {
      const p = f.story.opening[role];
      const t = CL.content.get('dialogue', `opening_${role}`);
      const n = { id: t.id, name: p.name, ...CL.story.lookOf(t) };
      const L = G.town.personLook(n, f.id);
      assert.equal(Boolean(L.female), p.he === 'she', p.name);
      for (const k of ['skin', 'hair', 'hairStyle', 'tunic']) assert.equal(L[k], p.look[k], `${p.name}: ${k}`);
      const F = G.fig.features(L);
      assert.equal(Boolean(F.old), GREY.includes(p.look.hair), `${p.name}: age`);
      if (role === 'giver') assert.ok(L.female && F.old, `${p.name} is an old woman`);
      if (role === 'witness') assert.ok(!F.old, `${p.name} is young`);
      if (p.he !== 'he') assert.equal(F.beardKind, 0, `${p.name}: no beard`);
      seen.add(JSON.stringify([L.female, L.skin, L.hair, L.hairStyle, L.hat, L.hatColor, L.tunic, L.beardKind, L.face]));
      // The talk's portrait is the same person.
      const talk = G.ui.speakerLook({ ...n }, c, null);
      for (const k of ['seed', 'skin', 'hair', 'hairStyle', 'hat', 'tunic', 'beardKind', 'culture']) assert.equal(talk[k], L[k], `${p.name} in talk: ${k}`);
      assert.deepEqual(plain(talk.face), plain(L.face));
      if (role !== 'witness') continue;
      // And as a soldier of yours, in a soldier's clothes.
      const s = G.ui.soldierLook({ id: 7, name: p.name, troop: f.recruits[0], portrait: 'm-1-2-3-0' }, f.id);
      for (const k of ['seed', 'skin', 'hair', 'hairStyle', 'beardKind', 'culture']) assert.equal(s[k], L[k] ?? 0, `${p.name} in the company: ${k}`);
      assert.equal(s.female, p.he === 'she');
      const other = G.ui.soldierLook({ id: 7, name: 'Somebody Else', troop: f.recruits[0], portrait: 'm-1-2-3-0' }, f.id);
      assert.equal(other.seed, 7, 'any other soldier keeps their own face');
    }
  }
  assert.equal(seen.size, 18);
});
