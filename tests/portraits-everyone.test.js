// P14-10: portraits for everyone. Every portrait in the game (companions, the story's cast, townsfolk,
// lords and ladies, soldiers) goes through one helper that paints by Settings → Art and falls back to the
// bust; lords wear a ruler's crown or a circlet (a lady sometimes over a veil); each speaker takes the
// painted role of their street role; and a list of 20 soldiers shows 20 different painted faces.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

test('a ruler wears the crown, every other lord a circlet, a lady sometimes over a veil', () => {
  const { CL } = loadGame({ party: true });
  const c = CL.campaign;
  const U = CL.gfx.ui;
  CL.lords.ensure(c, c.day, true);
  const rings = { crown: 0, circlet: 0, 'veil-circlet': 0 };
  for (const pid of Object.keys(c.people)) {
    const L = U.lordLook(c, pid);
    const rules = Boolean(CL.realm.rules(pid, c));
    if (rules) assert.equal(L.crown, true, `${pid} rules`);
    else assert.ok(L.crown === 'circlet' || (L.female && L.crown === 'veil-circlet'), `${pid}: ${L.crown}`);
    const ring = rules ? 'crown' : L.crown;
    rings[ring]++;
    // The bare option keeps the ring. A veil composites over the hair inside its opening.
    const p = CL.gfx.portrait.plan(L, { headwear: 'bare' });
    assert.equal(p.cover?.wear, ring, `${pid}: the portrait wears the ${ring}`);
    if (ring === 'veil-circlet') assert.equal(p.hair, CL.gfx.v02.design(L).hairStyle !== 'bald', `${pid}: hair under the veil`);
  }
  assert.ok(rings.crown > 0 && rings.circlet > 0 && rings['veil-circlet'] > 0, JSON.stringify(rings));
});

test('a speaker takes the painted role of their street role; companions and lords are locals', () => {
  const { CL } = loadGame();
  const U = CL.gfx.ui;
  assert.equal(U.speakerRole({ role: 'innkeeper' }), 'innkeeper');
  assert.equal(U.speakerRole({ role: 'elder' }), 'elder');
  assert.equal(U.speakerRole({ role: 'caravan' }), 'merchant');
  assert.equal(U.speakerRole({ role: 'agent' }), 'sergeant');
  assert.equal(U.speakerRole({ role: 'townsman' }), 'local');
  assert.equal(U.speakerRole({ id: 'mara', companion: 'mara', role: 'guard' }), 'local');
  assert.equal(U.speakerRole({ person: 'person:1', role: 'elder' }), 'local');
  for (const r of ['innkeeper', 'elder', 'merchant', 'sergeant', 'local', 'guard']) assert.ok(CL.gfx.v02.ROLES.includes(r), r);
});

test('the Stonebridge cast carries its street identity and cloth colours into dialogue', () => {
  const { CL } = loadGame();
  const G = CL.gfx;
  const town = 'stonebridge';
  const realm = CL.realm.owner(town, CL.campaign);
  const folk = CL.town.peopleOf(town);
  for (const [id, wear] of [['merchant', 'cap'], ['elder', 'coif'], ['innkeeper', null]]) {
    const person = folk.find((n) => n.id === id);
    const sprite = G.town.paintedLook(person, realm);
    const portrait = G.ui.speakerLook(person, CL.campaign, town);
    assert.deepEqual(G.fig.contractOf(portrait), G.fig.contractOf(sprite));
    assert.deepEqual(G.fig.features(portrait), G.fig.features(sprite));
    const gear = G.portrait.covering(portrait);
    assert.equal(gear?.wear || null, wear);
    if (wear) assert.equal(gear.color, G.v02.gearColor(sprite, wear));
  }
});

test('a list of 20 soldiers shows 20 different painted faces', () => {
  const { CL } = loadGame({ party: true });
  const c = CL.campaign;
  const U = CL.gfx.ui;
  // A company as a player would hire it: mostly one troop, a few others.
  const hires = ['levy', 'levy', 'levy', 'levy', 'levy', 'levy', 'levy', 'levy', 'footman', 'footman', 'footman', 'footman', 'hunter', 'hunter', 'hunter', 'clansman', 'clansman', 'shieldmaiden', 'shieldmaiden', 'levy'];
  for (const t of hires) if (CL.content.troop(t)) CL.save.addSoldier(c, t);
  const list = c.roster.filter((s) => s.portrait).slice(-20);
  assert.equal(list.length, 20);
  const faces = new Map();
  for (const s of list) {
    const L = U.soldierLook(s, 'player');
    const p = CL.gfx.portrait.plan(L, { role: 'guard', context: 'list' });
    const f = CL.gfx.fig.contractOf(L).face || {};
    // What the painted portrait shows: the study, the face's ids, the skin, the hair and the beard.
    const key = JSON.stringify([p.study, f.shape, f.eyes, f.nose, f.mouth, f.expression, L.skin, L.hair, p.style, p.beard]);
    assert.ok(!faces.has(key), `soldiers ${faces.get(key)} and ${s.id} share a face: ${key}`);
    faces.set(key, s.id);
  }
});
