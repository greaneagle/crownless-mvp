// P16-03: one pass's sight (js/sight.js `view`) answers exactly as the old standalone sums did, reads its
// sources once, and the world map's thirty recorded days (scripts/p16-map-trace.js) are lived again.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame, mulberry } = require('./helpers/load');
const { SCENARIOS, compare } = require('../scripts/p16-map-trace');

/** The referee: sight as it was before P16-03 (9.2.4), every number read for every party. */
function referee(CL) {
  const S = CL.sight;
  const W = CL.world;
  const factor = (day, from, to, npc = false) => {
    const R = S.rules();
    const N = npc ? R.npc : R;
    let f = 1;
    if (S.isNight(day)) f *= N.night;
    if (['hills', 'mountain'].includes(W.terrainAt(from.x, from.y))) f *= R.highGround;
    if (W.terrainAt(to.x, to.y) === 'forest') f *= N.forest;
    return f;
  };
  const capped = (r) => Math.min(r, S.rules().ceiling * S.rules().base);
  const reach = (s, day, to) => (s.kind === 'company' ? capped(s.r * factor(day, s, to)) : s.r * factor(day, s, to));
  const sees = (c, p, day) => Boolean(p.questTag || p.escortTo || p.detachment != null || !S.options.rules) || S.sources(c).some((s) => W.mapDist(s.x, s.y, p.x, p.y) <= reach(s, day, p));
  const seen = (c, p, day) => {
    const t = CL.content.get('party_templates', p.template);
    return W.mapDist(p.x, p.y, c.world.x, c.world.y) <= (S.options.rules ? t.detection * factor(day, p, c.world, true) * S.visibility(c) : t.detection);
  };
  return { sees, seen, reach };
}

/** A crowded map: parties everywhere, a fort and a town held, a patrol of yours out. */
function crowded(seed) {
  const { CL } = loadGame({ seed });
  const c = CL.campaign;
  const rnd = mulberry(seed);
  CL.world.leaveSettlement();
  CL.game.mode = 'map';
  const b = CL.world.bounds();
  c.parties = [];
  const ids = Object.values(CL.content.table('party_templates')).filter((t) => t.count > 0).map((t) => t.id);
  for (let k = 0; k < 160; k++) {
    const p = CL.parties.spawn(c, ids[k % ids.length]);
    Object.assign(p, { x: rnd() * b.w, y: rnd() * b.h });
  }
  const places = Object.values(CL.content.table('settlements'));
  for (const kind of ['fort', 'town']) {
    const s = places.find((x) => x.type === kind);
    c.holdings[s.id] = { ...(c.holdings[s.id] || {}), kind, holder: CL.realm.PLAYER };
  }
  Object.assign(c.parties[0], { detachment: 1 });
  c.parties[1].questTag = 'x';
  c.parties[2].escortTo = places[0].id;
  return { CL, c, b, rnd };
}

test('a pass answers exactly as the old sums: places, hours, helpers and Debug values', () => {
  for (const seed of [1, 2, 3]) {
    const { CL, c, b, rnd } = crowded(seed);
    const ref = referee(CL);
    const S = CL.sight;
    const changes = [
      () => {},
      () => (c.equipment.horse = 'rouncey'),
      () => (c.followers.scout = { name: 'S', unpaid: 0, log: [] }),
      () => CL.tuning.set('sight.forest', 1),
      () => CL.tuning.set('sight.ceiling', 1), // the cap bites
      () => CL.tuning.set('sight.highGround', 2),
      () => CL.tuning.set('sight.base', 40),
      () => (S.options.rules = false),
    ];
    let seen = 0;
    for (const change of changes) {
      change();
      for (const day of [10, 10 + 5 / 24, 10 + 20 / 24, 10.5]) {
        Object.assign(c.world, { x: rnd() * b.w, y: rnd() * b.h });
        // Some stand just about at the edge of the company's sight, inside and outside.
        const v0 = S.view(c, day);
        const me = S.options.rules ? v0.eyes()[0] : { open: 16 };
        for (let k = 3; k < 23; k++) Object.assign(c.parties[k], { x: c.world.x + me.open + (k - 13) * 1e-9, y: c.world.y });
        const v = S.view(c, day);
        for (const p of c.parties) {
          assert.equal(v.sees(p), ref.sees(c, p, day), `seed ${seed} day ${day} party ${p.id}`);
          assert.equal(S.playerSees(c, p, day), ref.sees(c, p, day));
          assert.equal(S.partySees(c, p, day), ref.seen(c, p, day), 'and theirs of you');
          if (ref.sees(c, p, day)) seen++;
        }
        for (const [i, s] of S.sources(c).entries()) assert.equal(v.eyes()[i].own, ref.reach(s, day, s), "the fog's radius");
      }
    }
    assert.ok(seen > 200, `parties were seen: ${seen}`);
  }
});

test('what is noted and what the map shows are the same with a shared pass', () => {
  const { CL, c } = crowded(5);
  const S = CL.sight;
  const ref = referee(CL);
  const day = 12.4;
  c.parties[5].seenAt = { x: 1, y: 2, day: day - 0.5 };
  c.parties[6].seenAt = { x: 1, y: 2, day: day - 9 };
  Object.assign(c.parties[7], { seenAt: { x: 1, y: 2, day: day - 9 }, contractId: 3 });
  const want = c.parties.map((p) => {
    const s = p.seenAt;
    if (ref.sees(c, p, day)) return { x: p.x, y: p.y, live: true };
    return s && (p.contractId || day - s.day <= S.MEMORY_DAYS) ? { x: s.x, y: s.y, live: false } : null;
  });
  const v = S.view(c, day);
  assert.equal(JSON.stringify(c.parties.map((p) => S.shown(c, p, day, v))), JSON.stringify(want));
  assert.ok(want.some((w) => w && !w.live) && want.some((w) => w === null));
  S.look(c, day, v);
  for (const [i, p] of c.parties.entries()) assert.equal(p.seenAt?.day === day, Boolean(want[i]?.live));
});

test('a pass reads its sources once; a fresh call sees every change at once', () => {
  const { CL, c } = crowded(9);
  const S = CL.sight;
  let asked = 0;
  const range = CL.scout.sightFactor;
  CL.scout.sightFactor = (x) => {
    asked++;
    return range(x);
  };
  const before = JSON.stringify(c);
  const v = S.view(c);
  assert.equal(asked, 0, 'nothing is read until a party is judged');
  for (const p of c.parties) v.sees(p);
  assert.equal(asked, 1, 'once for 160 parties');
  assert.equal(JSON.stringify(c), before, 'nothing is kept in the campaign');
  const p = c.parties[10];
  Object.assign(p, { x: c.world.x, y: c.world.y });
  assert.equal(S.playerSees(c, p), true);
  Object.assign(c.world, { x: c.world.x > 100 ? 3 : 190, y: 3 });
  for (const h of Object.values(c.holdings)) h.holder = null;
  c.parties[0].detachment = null;
  assert.equal(S.playerSees(c, p), false, 'the company rode away within the same frame');
  c.parties = [];
  assert.doesNotThrow(() => S.look(c));
});

for (const name of Object.keys(SCENARIOS)) {
  test(`the recorded map days are lived again exactly: ${name}`, () => {
    assert.equal(compare(name, 4), null); // four of the thirty; all of them: node scripts/p16-map-trace.js
  });
}
