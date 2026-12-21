// P14-06 (D-P14c/d/e): the painted portrait's engine. The loader fetches a vector record only when asked,
// shares a request in flight, leaves the fallback on a failure and asks again only later, keeps loaded
// records within a budget (least recently used first, never one still wanted), and calls the waiting
// callers once when the requests settle. The index is current. A portrait's plan reads the appearance
// contract and the headwear policy: a covering comes from the look, never from a role or a gender.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame } = require('./helpers/load');
const index = require('../scripts/make-vector-index');

/** A fake fetch: each URL resolves when the test says (`release`), ok or failing. */
function fakeFetch() {
  const calls = [];
  const fetch = (url) =>
    new Promise((resolve) => {
      calls.push({ url, resolve: (ok = true) => resolve({ ok, status: ok ? 200 : 503, json: async () => ({ silhouette: 'M0 0Z', layers: [], underpaint: [] }) }) });
    });
  return { fetch, calls };
}
const tick = () => new Promise((r) => setImmediate(r));
async function settle(calls, ok = true) {
  for (let i = 0; i < 3; i++) await tick();
  for (const c of calls.splice(0)) c.resolve(ok);
  for (let i = 0; i < 6; i++) await tick();
}

function loader({ sizes } = {}) {
  const { CL } = loadGame();
  const V = CL.gfx.vectors;
  if (sizes) CL.gfx.vectorIndex = sizes;
  let clock = 0;
  const f = fakeFetch();
  V.reset({ fetch: f.fetch, clock: () => clock });
  return { CL, V, f, advance: (ms) => (clock += ms) };
}

test('the vector index is current and every record it names is on disk', () => {
  const text = fs.readFileSync(index.OUT, 'utf8');
  assert.equal(text, index.make(), 'js/art/portrait/index.js is stale: run node scripts/make-vector-index.js');
  const { CL } = loadGame();
  const I = CL.gfx.vectorIndex;
  for (const g of ['faces', 'hair', 'beard', 'gear', 'reference']) assert.ok(Object.keys(I[g]).length > 0, g);
  for (const [g, ids] of Object.entries(I)) for (const id of Object.keys(ids)) assert.ok(fs.existsSync(path.join(__dirname, '..', 'art', 'vectors', g, `${id}.json`)), `${g}/${id}`);
  // Every face study the rig knows, every headwear the figure wears and every hair study it names exists.
  for (const id of CL.gfx.portrait.STUDIES) assert.ok(I.faces[id], `faces/${id}`);
  for (const w of CL.gfx.v02.GEAR) assert.ok(I.gear[w], `gear/${w}`);
});

test('a record is fetched once, shared while in flight, and the waiting callers are called once', async () => {
  const { V, f } = loader();
  const seen = [];
  assert.equal(V.prepare([['faces', 'man'], ['hair', 'long']], () => seen.push('a')), 'loading');
  assert.equal(V.prepare([['faces', 'man']], () => seen.push('b')), 'loading');
  await tick();
  assert.equal(f.calls.length, 2, 'two records, two requests: the second caller shares the first');
  assert.equal(f.calls[0].url, 'art/vectors/faces/man.json');
  await settle(f.calls);
  assert.deepEqual(seen.sort(), ['a', 'b'], 'each waiting caller, once');
  assert.equal(V.prepare([['faces', 'man'], ['hair', 'long']]), 'ready');
  assert.ok(V.get('faces', 'man').silhouette);
  assert.equal(V.status().fetches, 2, 'a loaded record is not asked for again');
  assert.equal(V.prepare([['faces', 'nobody']]), 'error', 'no such record: the caller keeps its fallback, nothing is fetched');
  assert.equal(V.status().fetches, 2);
});

test('a failure leaves the fallback, and the record is asked for again only on a later open', async () => {
  const { V, f, advance } = loader();
  let calls = 0;
  assert.equal(V.prepare([['faces', 'woman']], () => calls++), 'loading');
  await settle(f.calls, false);
  assert.equal(calls, 1, 'the waiting caller redraws (with its fallback)');
  // The redraw on settling asks again at once: still the failure, no new request (no loop).
  assert.equal(V.prepare([['faces', 'woman']], () => calls++), 'error');
  assert.equal(f.calls.length, 0);
  advance(V.RETRY_MS + 1);
  assert.equal(V.prepare([['faces', 'woman']], () => calls++), 'loading', 'a later open asks again');
  await tick();
  assert.equal(f.calls.length, 1);
  await settle(f.calls);
  assert.equal(V.prepare([['faces', 'woman']]), 'ready');
  assert.equal(V.status().failures, 1);
});

test('loaded records stay within the budget, least recently used first, never one still wanted', async () => {
  const MB = 1024 * 1024;
  const sizes = { faces: { a: 4 * MB, b: 4 * MB, c: 4 * MB, d: 4 * MB } };
  const { V, f } = loader({ sizes });
  // A batch over the budget is kept whole until it settles: the portraits waiting for it need all of it.
  V.prepare([['faces', 'a'], ['faces', 'b'], ['faces', 'c']]);
  await tick();
  const first = f.calls.splice(0, 2);
  await settle(first);
  assert.equal(V.status().ready, 2, 'nothing evicted while the batch is wanted');
  await settle(f.calls);
  assert.ok(V.status().bytes <= V.MAX_BYTES, `within the budget after settling (${V.status().bytes})`);
  assert.equal(V.get('faces', 'a'), undefined, 'the least recently used went first');
  assert.ok(V.get('faces', 'c'));
  // Using a record keeps it: b used now, then d loaded; c is the oldest.
  V.get('faces', 'b');
  V.prepare([['faces', 'd']]);
  await settle(f.calls);
  assert.ok(V.get('faces', 'd') && V.get('faces', 'b'), 'the recently used stay');
  assert.equal(V.get('faces', 'c'), undefined);
  assert.ok(V.status().evictions >= 2);
  // What is compiled from a record goes with it.
  assert.equal(V.compiled('faces', 'c', () => ({})), undefined);
  assert.deepEqual(V.compiled('faces', 'd', () => ({ made: 1 })), { made: 1 });
});

test('a portrait plan reads the contract and the headwear policy; a covering only from the look', () => {
  const { CL } = loadGame();
  const P = CL.gfx.portrait;
  const contract = (o = {}) => ({ hairStyle: 'short', beardStyle: 'clean', face: { shape: 'oval', eyes: 'natural', nose: 'natural', mouth: 'natural', expression: 'easy' }, markings: [], ...o });
  const parts = (L, opts) => JSON.parse(JSON.stringify(P.plan(L, opts).parts.map((p) => p.join('/')))); // out of the game's realm
  // The short cut paints from the reference hero; a study cut from its own record.
  assert.deepEqual(parts({ seed: 1, contract: contract() }, { role: 'hero' }), ['faces/man', 'reference/hero']);
  assert.deepEqual(parts({ seed: 1, contract: contract({ hairStyle: 'braid', face: { shape: 'square', eyes: 'almond', nose: 'broad', mouth: 'wide', expression: 'grim' } }) }, { role: 'hero' }), ['faces/squareMan', 'hair/braid']);
  // Beards: pieces and their lip; a moustache its lip alone; stubble painted in code.
  assert.deepEqual(parts({ seed: 1, contract: contract({ beardStyle: 'forked', hairStyle: 'bald' }) }, { role: 'hero' }), ['faces/man', 'beard/forked', 'beard/lip-full']);
  assert.deepEqual(parts({ seed: 1, contract: contract({ beardStyle: 'moustache', hairStyle: 'bald' }) }, { role: 'hero' }), ['faces/man', 'beard/lip-standalone']);
  assert.deepEqual(parts({ seed: 1, contract: contract({ beardStyle: 'stubble', hairStyle: 'waves' }) }, { role: 'hero' }), ['faces/man', 'hair/waves']);
  // Open headwear seats over the hair. A closed great helm can skip the unseen hair record.
  const helmed = { seed: 1, helmet: 'kettle', contract: contract({ hairStyle: 'long' }) };
  assert.deepEqual(parts(helmed, { role: 'guard' }), ['faces/man', 'hair/long', 'gear/kettle']);
  assert.deepEqual(parts({ ...helmed, helmet: 'great' }, { role: 'guard' }), ['faces/man', 'gear/great']);
  assert.deepEqual(parts(helmed, { role: 'guard', headwear: 'bare' }), ['faces/man', 'hair/long']);
  assert.deepEqual(parts({ ...helmed, crown: true }, { headwear: 'bare' }), ['faces/man', 'hair/long', 'gear/crown']);
  assert.deepEqual(parts({ ...helmed, crown: true }), ['faces/man', 'hair/long', 'gear/kettle', 'gear/crown']);
  // P14-09: a lord's circlet is worn the same way, and shows the hair.
  assert.deepEqual(parts({ ...helmed, crown: 'circlet' }), ['faces/man', 'hair/long', 'gear/kettle', 'gear/circlet']);
  assert.deepEqual(parts({ ...helmed, helmet: undefined, crown: 'circlet' }), ['faces/man', 'hair/long', 'gear/circlet']);
  // A lady's veil and circlet covers the hair; under a helmet or a hat only its band shows.
  assert.deepEqual(parts({ ...helmed, helmet: undefined, crown: 'veil-circlet' }), ['faces/man', 'hair/long', 'gear/veil-circlet']);
  assert.deepEqual(parts({ ...helmed, crown: 'veil-circlet' }), ['faces/man', 'hair/long', 'gear/kettle', 'gear/circlet']);
  assert.deepEqual(parts(helmed, { faces: 'drawn' }), ['hair/long', 'gear/kettle']);
  assert.equal(CL.gfx.v02.ringOf({ crown: 'veil-circlet' }), 'veil-circlet');
  // The painted double braid.
  assert.deepEqual(parts({ seed: 1, contract: contract({ hairStyle: 'double-braid' }) }, { role: 'hero' }), ['faces/man', 'hair/double-braid']);
  // No covering from a role or a gender (the lab's automatic caps are not here).
  for (const role of CL.gfx.v02.ROLES) for (const female of [false, true]) assert.equal(P.plan({ seed: 2, female, contract: contract() }, { role }).cover, null, `${role} ${female}`);
  // The study: a woman's, an elder's, a veteran's for a sergeant, the hero by the face's shape.
  assert.equal(P.plan({ seed: 2, female: true, contract: contract() }, { role: 'hero' }).study, 'woman');
  assert.equal(P.plan({ seed: 2, female: true, hair: '#d8d4cc', contract: contract() }, { role: 'local' }).study, 'elder');
  assert.equal(P.plan({ seed: 2, contract: contract() }, { role: 'sergeant' }).study, 'veteran');
  assert.equal(P.plan({ seed: 2, contract: contract({ face: { shape: 'long', eyes: 'natural', nose: 'natural', mouth: 'natural', expression: 'easy' } }) }, { role: 'hero' }).study, 'longMan');
  // Anyone's look plans: the hero, companions, townsfolk, troops (their contract from G.fig.contractOf).
  const looks = [CL.gfx.fig.heroFrom(CL.campaign.character, CL.campaign.equipment), ...Object.keys(CL.content.table('companions')).map((id) => CL.gfx.fig.companionLook(id)), ...Object.keys(CL.content.table('troops')).slice(0, 20).map((id, i) => CL.gfx.fig.troopLook(id, 'valedorn', i + 1))];
  for (const L of looks) for (const [g, id] of P.plan(L).parts) assert.ok(CL.gfx.vectors.has(g, id), `${g}/${id} exists`);
});

// P14-09 (the modular-face pilot, tools/stonebridge-art/pipeline/P14-09-MODULAR-FACES.md): a head plate
// and interchangeable parts under the contract's ids, each with its V02 counterpart.
test('every painted face part has one contract id and a V02 counterpart, and fits the plate', () => {
  const { CL } = loadGame();
  const I = CL.gfx.vectorIndex;
  const C = CL.character;
  const ids = { eyes: C.EYE_SHAPES, nose: C.NOSES, mouth: C.MOUTHS };
  const v02 = { eyes: CL.gfx.v02.EYES, nose: CL.gfx.v02.NOSES, mouth: CL.gfx.v02.LIPS };
  assert.deepEqual([...CL.gfx.portrait.PARTS], ['eyes', 'nose', 'mouth']);
  for (const h of CL.gfx.portrait.HEADS) assert.ok(I.heads[h], `heads/${h}`);
  const record = (group, id) => JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'art', 'vectors', group, `${id}.json`), 'utf8'));
const bases = CL.gfx.portrait.BASES;
  assert.deepEqual([...bases], ['oval', 'man', 'old-woman', 'old-man']);
  const plates = Object.fromEntries(bases.map((b) => [b, record('heads', b)]));
  // A plate is a base, or a contract shape in the oval's frame, so one placement fits each part to all of a base's.
  for (const h of CL.gfx.portrait.HEADS) {
    if (bases.includes(h) && h !== 'oval') continue;
    assert.ok(C.FACE_SHAPES.includes(h), `heads/${h} is a contract face shape`);
    assert.ok(CL.gfx.v02.FACE_SHAPES.includes(h), `heads/${h} has a V02 head`);
    const r = record('heads', h);
    assert.deepEqual([r.width, r.height], [plates.oval.width, plates.oval.height], `heads/${h} keeps the plate's frame`);
  }
  for (const group of CL.gfx.portrait.PARTS) {
    const list = Object.keys(I[group] || {});
    assert.ok(list.length >= 2, `${group}: two parts at least`);
    for (const name of list) {
      const base = ['old-woman', 'old-man', 'man'].find((b) => name.startsWith(`${b}-`)) || 'oval';
      const id = base === 'oval' ? name : name.slice(base.length + 1);
      const plate = plates[base];
      assert.ok(ids[group].includes(id), `${group}/${id} is a contract id`);
      assert.ok(v02[group][id], `${group}/${id} has a V02 counterpart`);
      const r = record(group, name);
      const [x, y, w, h] = r.placement;
      assert.ok(x >= 0 && y >= 0 && x + w <= plate.width && y + h <= plate.height, `${group}/${id} sits on the plate`);
      assert.equal(w, r.width, `${group}/${id} keeps the plate's scale`);
      assert.ok(typeof r.mask === 'string' && r.mask.startsWith('M') && r.feather > 0, `${group}/${id} has a soft edge`);
      if (group === 'eyes') assert.equal(r.irises.length, 2, `${group}/${id}: two irises`);
    }
  }
});

test('a modular plan takes the plate and a part per group: the chosen id, else the default and the warp', () => {
  const { CL } = loadGame();
  const P = CL.gfx.portrait;
  const contract = (face) => ({ hairStyle: 'bald', beardStyle: 'clean', markings: [], face: { shape: 'oval', eyes: 'almond', nose: 'straight', mouth: 'natural', expression: 'easy', ...face } });
  const plan = (face, opts = { faces: 'modular' }) => P.plan({ seed: 3, female: true, contract: contract(face) }, { role: 'hero', ...opts });
  const parts = (p) => JSON.parse(JSON.stringify(p.parts.map((x) => x.join('/'))));
  // Whole studies stay the default.
  assert.equal(P.faces, 'studies');
  assert.deepEqual(parts(plan({}, {})), ['faces/woman']);
  // Each group swaps alone.
  assert.deepEqual(parts(plan({})), ['heads/oval', 'eyes/almond', 'nose/straight', 'mouth/natural']);
  assert.deepEqual(parts(plan({ nose: 'broad' })), ['heads/oval', 'eyes/almond', 'nose/broad', 'mouth/natural']);
  assert.deepEqual(parts(plan({ eyes: 'hooded', mouth: 'thin' })), ['heads/oval', 'eyes/hooded', 'nose/straight', 'mouth/thin']);
  const p = plan({ eyes: 'hooded', nose: 'broad', mouth: 'thin' });
  assert.deepEqual({ ...p.exact }, { eyes: true, nose: true, mouth: true });
  assert.equal(p.study, 'oval+hooded+broad+thin', 'the face cache key carries the resolved parts');
  // An id with no part yet: the default part, not exact (the warp shapes it).
  // Every id has a part on the woman; on the man, an id with no part yet takes his default, not exact (the warp shapes it).
  const q = plan({ eyes: 'round', nose: 'button', mouth: 'full' });
  assert.deepEqual(parts(q), ['heads/oval', 'eyes/round', 'nose/button', 'mouth/full']);
  const qm = P.plan({ seed: 3, female: false, contract: contract({ eyes: 'round', nose: 'button', mouth: 'full' }) }, { role: 'hero', faces: 'modular' });
  assert.deepEqual(parts(qm), ['heads/man', 'eyes/man-almond', 'nose/man-straight', 'mouth/man-natural']);
  assert.deepEqual({ ...qm.exact }, { eyes: false, nose: false, mouth: false });
  // The head plate follows the shape id (its own plate, else the oval and the warp); the parts stay.
  const sq = plan({ shape: 'square', eyes: 'hooded', nose: 'broad', mouth: 'thin' });
  assert.deepEqual(parts(sq), ['heads/square', 'eyes/hooded', 'nose/broad', 'mouth/thin']);
  assert.equal(sq.study, 'square+hooded+broad+thin');
  assert.deepEqual({ ...sq.features }, { ...p.features }, 'switching the head keeps the chosen parts');
  assert.deepEqual(parts(plan({ shape: 'round', nose: 'broad' })), ['heads/oval', 'eyes/almond', 'nose/broad', 'mouth/natural']);
  // A man takes the man's plate and the man's parts; an id his set lacks takes his default, never the woman's.
  const man = (face) => P.plan({ seed: 3, female: false, contract: contract(face) }, { role: 'hero', faces: 'modular' });
  assert.deepEqual(parts(man({ shape: 'square', nose: 'long' })), ['heads/man', 'eyes/man-almond', 'nose/man-long', 'mouth/man-natural']);
  const m = man({ eyes: 'downturned', mouth: 'wide' });
  assert.deepEqual(parts(m), ['heads/man', 'eyes/man-almond', 'nose/man-straight', 'mouth/man-natural']);
  assert.deepEqual({ ...m.exact }, { eyes: false, nose: true, mouth: false });
  assert.deepEqual(parts(man({ eyes: 'hooded', nose: 'broad', mouth: 'thin' })), ['heads/man', 'eyes/man-hooded', 'nose/man-broad', 'mouth/man-thin']);
  // The old: an elder, or a look with grey hair, takes the old head of its sex and that head's parts.
  const old = (female, opts, extra = {}) => parts(P.plan({ seed: 3, female, ...extra, contract: contract({ eyes: 'hooded', nose: 'button' }) }, { role: 'hero', faces: 'modular', ...opts }));
  assert.deepEqual(old(true, { role: 'elder' }), ['heads/old-woman', 'eyes/old-woman-hooded', 'nose/old-woman-straight', 'mouth/old-woman-natural']);
  assert.deepEqual(old(false, {}, { hair: '#d8d4cc' }), ['heads/old-man', 'eyes/old-man-hooded', 'nose/old-man-straight', 'mouth/old-man-natural']);
  assert.deepEqual(old(true, {}), ['heads/oval', 'eyes/hooded', 'nose/button', 'mouth/natural']);
  // The switch for the whole page (the pilot's) and its absence.
  P.faces = 'modular';
  assert.deepEqual(parts(plan({}, {})), ['heads/oval', 'eyes/almond', 'nose/straight', 'mouth/natural']);
  P.faces = 'studies';
});

test('every face the contract allows has its records on the modular heads', () => {
  const { CL } = loadGame();
  const P = CL.gfx.portrait;
  const C = CL.character;
  for (const female of [true, false])
    for (const role of ['hero', 'elder'])
    for (const shape of C.FACE_SHAPES)
      for (const eyes of C.EYE_SHAPES)
        for (const nose of C.NOSES)
          for (const mouth of C.MOUTHS) {
            const p = P.plan({ seed: 3, female, contract: { hairStyle: 'bald', beardStyle: 'clean', markings: [], face: { shape, eyes, nose, mouth, expression: 'easy' } } }, { role, faces: 'modular' });
            assert.equal(p.parts.length, 4);
            for (const [g, id] of p.parts) assert.ok(CL.gfx.vectors.has(g, id), `${g}/${id}`);
          }
});

test('the image caches are bounded: data URLs by count and size', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'art', 'ui.js'), 'utf8');
  assert.match(src, /urls\.size > 400 \|\| urlBytes > URL_BYTES/);
  const rig = fs.readFileSync(path.join(__dirname, '..', 'js', 'art', 'portrait', 'rig.js'), 'utf8');
  assert.match(rig, /finalBytes > FINAL_BYTES/);
  assert.match(rig, /bases\.size > BASE_FACES/);
});
