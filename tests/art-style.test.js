// P14-01 (D-P14b, D-P14e): the appearance contract and the art setting. The look gains the Stonebridge
// lab's ids (15 hair styles, 7 beards, a face of shape, eyes, nose, mouth and expression, markings) with
// defaults through sanitizeLook; the original art draws them through `originalOf`, so nothing looks
// different yet. Settings → Art (figures, places) is a device setting, never in the save, read through one
// resolver, CL.gfx.art.style().
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

const plain = (x) => JSON.parse(JSON.stringify(x));

test('P14-01: every contract id round-trips through sanitizeLook, and a bad one falls back alone', () => {
  const { CL } = loadGame();
  const C = CL.character;
  assert.equal(C.HAIR_STYLES.length, 19, 'the lab’s 15 and the four of P17-40');
  assert.equal(C.BEARD_STYLES.length, 7);
  const base = C.defaultLook('man');
  const lists = [
    ['hairStyle', C.HAIR_STYLES],
    ['beardStyle', C.BEARD_STYLES],
    ['face.shape', C.FACE_SHAPES],
    ['face.eyes', C.EYE_SHAPES],
    ['face.nose', C.NOSES],
    ['face.mouth', C.MOUTHS],
    ['face.expression', C.EXPRESSIONS],
  ];
  for (const [field, ids] of lists) {
    for (const id of ids) {
      const look = field.startsWith('face.') ? { ...base, face: { ...base.face, [field.slice(5)]: id } } : { ...base, [field]: id };
      assert.deepEqual(plain(C.sanitizeLook(look, 'man')), plain(look), `${field} ${id}`);
    }
    const bad = field.startsWith('face.') ? { ...base, face: { ...base.face, [field.slice(5)]: 'nonsense' } } : { ...base, [field]: 'nonsense' };
    assert.deepEqual(plain(C.sanitizeLook(bad, 'man')), plain(base), `a bad ${field} falls back to the default`);
  }
  for (const m of C.MARKINGS) assert.deepEqual(plain(C.sanitizeLook({ ...base, markings: [m] }).markings), [m]);
  assert.deepEqual(plain(C.sanitizeLook({ ...base, markings: 'freckles' }).markings), [], 'a list, or none');
});

test('P14-01: lookSig changes with every field of the contract', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const L = C.sanitizeLook({ hairStyle: 'crop', beardStyle: 'goatee', face: { shape: 'heart', eyes: 'almond', nose: 'arched', mouth: 'full', expression: 'warm' }, markings: ['freckles'] }, 'man');
  const sig = C.lookSig(L);
  const patches = [{ hairStyle: 'fringe' }, { beardStyle: 'forked' }, { face: { ...L.face, shape: 'long' } }, { face: { ...L.face, eyes: 'round' } }, { face: { ...L.face, nose: 'button' } }, { face: { ...L.face, mouth: 'thin' } }, { face: { ...L.face, expression: 'scowl' } }, { markings: ['freckles', 'brow-scar'] }, { skin: '#5e3a26' }, { hair: '#2a2421' }, { beard: '#2a2421' }, { eyes: '#638399' }, { cloak: '#355783' }];
  for (const p of patches) assert.notEqual(C.lookSig(C.sanitizeLook({ ...L, ...p }, 'man')), sig, JSON.stringify(p));
});

test('P14-01: nothing drawn differently: today\'s 81 faces, six cuts and four beards come back as they were', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const six = ['short', 'long', 'braid', 'bun', 'bald', 'tied'];
  for (let n = 0; n < 81; n++) {
    const face = { shape: n % 3, brow: Math.floor(n / 3) % 3, nose: Math.floor(n / 9) % 3, mouth: Math.floor(n / 27) % 3 };
    for (let beardKind = 0; beardKind < 4; beardKind++) {
      const hairStyle = six[(n + beardKind) % 6];
      const look = C.sanitizeLook({ face, beardKind, hairStyle });
      assert.deepEqual(plain(C.originalOf(look)), { hairStyle, beardKind, face }, `face ${n}, beard ${beardKind}, ${hairStyle}`);
    }
  }
  // Every new id has an original part (the lab's fallbacks): nothing falls through to a blank.
  for (const h of C.HAIR_STYLES) assert.ok(six.includes(C.originalOf({ hairStyle: h }).hairStyle), h);
  for (const b of C.BEARD_STYLES) assert.ok([0, 1, 2, 3].includes(C.originalOf({ beardStyle: b }).beardKind), b);
  for (const [k, ids] of [['shape', C.FACE_SHAPES], ['nose', C.NOSES], ['mouth', C.MOUTHS], ['expression', C.EXPRESSIONS]]) {
    for (const id of ids) {
      const f = C.originalOf({ face: { ...C.defaultLook().face, [k]: id } }).face;
      assert.ok(Object.values(f).every((v) => [0, 1, 2].includes(v)), `${k} ${id}`);
    }
  }
  // The hero is drawn from those parts; the chosen ids ride along for the painted renderers.
  const ch = { name: 'Ada', gender: 'woman', look: C.sanitizeLook({ hairStyle: 'braided-crown', beardStyle: 'goatee', face: { shape: 'square', expression: 'grim' } }, 'woman') };
  const L = CL.gfx.fig.heroFrom(ch, {}, { campaign: null });
  assert.equal(L.hairStyle, 'braid', 'the crown braid is drawn as the braid (the lab\'s Original fallback)');
  assert.equal(L.beardKind, 2);
  assert.deepEqual(plain(L.face), plain(C.originalOf(ch.look).face));
  assert.equal(L.contract.hairStyle, 'braided-crown');
});

test('P14-01: the appearance presets name valid ids, each one of today\'s faces', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const A = CL.content.table('appearance');
  for (const s of A.hairStyles) assert.ok(C.HAIR_STYLES.includes(s.id), s.id);
  for (const b of A.beards) assert.ok(C.BEARD_STYLES.includes(b.id), String(b.id));
  const seen = new Set();
  for (const p of A.faces) {
    const f = C.sanitizeLook({ face: p.face }).face;
    for (const [k, v] of Object.entries(p.face)) assert.equal(f[k], v, `${p.name} ${k}`);
    const back = C.sanitizeLook({ face: C.originalOf({ face: f }).face }).face;
    assert.deepEqual(plain(back), plain(f), `${p.name} is one of the 81`);
    seen.add(JSON.stringify(f));
  }
  assert.equal(seen.size, A.faces.length, 'ten different faces');
});

test('P14-01: companions, troops, townsfolk, soldiers and lords resolve to the same contract', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const F = CL.gfx.fig;
  const valid = (k, where) => {
    assert.ok(C.HAIR_STYLES.includes(k.hairStyle), `${where}: hair ${k.hairStyle}`);
    assert.ok(C.BEARD_STYLES.includes(k.beardStyle), `${where}: beard ${k.beardStyle}`);
    assert.ok(C.FACE_SHAPES.includes(k.face.shape) && C.EYE_SHAPES.includes(k.face.eyes) && C.NOSES.includes(k.face.nose) && C.MOUTHS.includes(k.face.mouth) && C.EXPRESSIONS.includes(k.face.expression), `${where}: face ${JSON.stringify(k.face)}`);
    assert.ok(Array.isArray(k.markings), `${where}: markings`);
  };
  const looks = [];
  for (const id of Object.keys(CL.content.table('companions'))) looks.push([F.companionLook(id), `companion ${id}`]);
  for (const id of Object.keys(CL.content.table('troops'))) for (const seed of [1, 2, 3]) looks.push([F.troopLook(id, 'valedorn', seed), `troop ${id} ${seed}`]);
  for (const role of Object.keys(F.ROLE_LOOKS)) for (const seed of [1, 7, 42]) looks.push([F.townLook(role, seed), `townsperson ${role} ${seed}`]);
  for (const [hub, h] of Object.entries(CL.content.table('town_hubs'))) for (const n of h.npcs || []) if (CL.gfx.ui.speakerLook(n, CL.campaign)) looks.push([CL.gfx.ui.speakerLook(n, CL.campaign), `${hub} ${n.id}`]);
  for (const s of CL.campaign.roster.slice(0, 20)) looks.push([CL.gfx.ui.soldierLook(s), `soldier ${s.id}`]);
  assert.ok(looks.length > 100, `${looks.length} looks`);
  for (const [L, where] of looks) {
    const k = F.contractOf(L);
    valid(k, where);
    assert.deepEqual(plain(F.contractOf({ ...L })), plain(k), `${where}: the same look, the same contract (seeded, not random)`);
    // The original art's parts of it are what that person is drawn with today.
    const O = C.originalOf(k);
    assert.equal(O.beardKind, F.features(L).beardKind, `${where}: beard`);
  }
});

test('P14-01: Settings → Art: a device setting with one resolver, painted and weathered by default, never saved', () => {
  const { CL } = loadGame();
  const S = CL.settings;
  assert.deepEqual([S.get('artFigures'), S.get('artSetting')], ['painted', 'weathered'], 'the defaults (D-P14b)');
  assert.deepEqual(plain(CL.gfx.art.style()), { figures: 'painted', setting: 'weathered', key: 'pw' });
  assert.equal(S.set('artFigures', 'original'), true);
  assert.deepEqual(plain(CL.gfx.art.style()), { figures: 'original', setting: 'weathered', key: 'ow' }, 'figures alone');
  assert.equal(S.set('artSetting', 'original'), true);
  assert.equal(CL.gfx.art.style().key, 'oo', 'places alone');
  assert.equal(S.set('artFigures', 'sprites'), false, 'an unknown value is refused');
  assert.equal(S.get('artFigures'), 'original');
  assert.deepEqual([S.sanitize({ artFigures: 'x', artSetting: 7 }).artFigures, S.sanitize({ artSetting: 7 }).artSetting], ['painted', 'weathered']);
  const save = JSON.stringify(CL.campaign);
  assert.doesNotMatch(save, /artFigures|artSetting|weathered|painted/, 'the art is the device\'s, not the save\'s');
});

// P14-04 (D-P14b): Weathered Stonebridge. The Places setting picks the variant a town is drawn in; only a
// town with its weathered dressing (Stonebridge until P14-05) is weathered. Its hub is the same either way.
test('P14-04: the Places setting picks the town variant; the hub, collision and people are untouched', () => {
  const { CL } = loadGame();
  const T = CL.gfx.town;
  const stonebridge = CL.town.hubFor('stonebridge');
  assert.ok(stonebridge, 'Stonebridge has a hub');
  assert.ok(stonebridge.weathered && Array.isArray(stonebridge.weathered.puddles), 'its weathered dressing is data');
  const before = JSON.stringify(stonebridge);
  assert.equal(T.variantOf(stonebridge), 'weathered', 'the default');
  CL.settings.set('artSetting', 'original');
  assert.equal(T.variantOf(stonebridge), 'original');
  CL.settings.set('artSetting', 'weathered');
  assert.equal(JSON.stringify(stonebridge), before, 'reading the variant changes nothing in the hub');
  // A town without the dressing stays original.
  assert.equal(T.variantOf({ ...stonebridge, weathered: undefined }), 'original');
  // Every painter names its variant: the palettes are separate objects, never swapped.
  const S = CL.gfx.story;
  assert.deepEqual([...S.VARIANTS], ['original', 'weathered']);
  assert.notEqual(S.palOf('weathered'), S.SPAL);
  assert.equal(S.palOf('original'), S.SPAL);
  assert.equal(S.palOf('nonsense'), S.SPAL);
  assert.equal(S.SPAL.meadow, '#96ad79', 'the original palette is never changed');
  for (const f of ['wornCourses', 'wornThatch', 'roofWear', 'wornPlaster', 'wornStone', 'wornCloth', 'wornTree']) assert.equal(typeof S[f], 'function', f);
});

// P14-05: every walkable town is weathered, from its own data: its seed, its ground and its puddles (a list
// or a count the seed places), and its culture's materials. Drawing only: the hubs are untouched.
test('P14-05: every walkable town has its weathered dressing; puddles land on its roads, clear of every footprint', () => {
  const { CL } = loadGame();
  const T = CL.gfx.town;
  const S = CL.gfx.story;
  const hubs = Object.values(CL.content.table('town_hubs'));
  assert.ok(hubs.length >= 8, 'every capital and free city');
  const seeds = new Set();
  for (const hub of hubs) {
    const W = hub.weathered;
    assert.ok(W && Number.isInteger(W.seed) && /^#[0-9a-f]{6}$/i.test(W.ground), `${hub.id} has its dressing`);
    seeds.add(W.seed);
    assert.equal(T.variantOf(hub), 'weathered', hub.id);
    const before = JSON.stringify(hub);
    const spots = Array.isArray(W.puddles) ? W.puddles : T.puddleSpots(hub, W.puddles, CL.gfx.rng(W.seed + 31));
    if (!Array.isArray(W.puddles)) {
      assert.equal(spots.length, W.puddles, `${hub.id}: as many puddles as it asks for`);
      assert.deepEqual(T.puddleSpots(hub, W.puddles, CL.gfx.rng(W.seed + 31)), spots, `${hub.id}: the same every time`);
      const gr = hub.ground;
      for (const [x, y] of spots) {
        const on = (a) => x >= a.x && x <= a.x + a.w && y >= a.y && y <= a.y + a.h;
        assert.ok([...(gr.roads || []), ...(gr.stone ? [gr.stone] : [])].some(on), `${hub.id}: a puddle on a road or paving`);
        assert.ok(!(gr.waters || []).some(on), `${hub.id}: never on the water`);
        assert.ok(!hub.obstacles.some((o) => (o.shape === 'rect' ? x > o.x && x < o.x + o.w && y > o.y && y < o.y + o.h : Math.hypot(x - o.x, y - o.y) < o.r)), `${hub.id}: never in a footprint`);
      }
    }
    assert.equal(JSON.stringify(hub), before, `${hub.id}: placing the puddles changes nothing in the hub`);
    // Its culture has its own weathered materials.
    const culture = T.culture(hub).culture;
    assert.ok(S.WEATHERED_CULTURES[culture], `${hub.id}: ${culture} has weathered materials`);
  }
  assert.equal(seeds.size, hubs.length, 'each town its own seed');
  // Every culture's set names a wall, a roof, a door and an awning; a town's own colours are dulled, not replaced.
  for (const [id, set] of Object.entries(S.WEATHERED_CULTURES)) {
    assert.ok(set.wall.stone && set.wall.other && set.roof.other && set.door && set.awning, id);
  }
  assert.equal(S.materialsOf('valedorn'), S.materialsOf('nowhere'), 'an unknown culture falls back to Valedorn');
  assert.notEqual(S.soil('#e6dcc4'), '#e6dcc4');
  assert.match(S.soil('#e6dcc4'), /^#[0-9a-f]{6}$/);
  assert.equal(S.soil('not a colour'), 'not a colour');
});
