// Character creation, derived stats and equipment (GDD §5).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

test('origins add +1 attribute and +1 skill to the 1/1/1/1 base (P12-08), and five points to place', () => {
  const { CL } = loadGame();
  const make = (origin) => CL.character.create({ name: 'A', origin });
  const f = make('farmhand');
  assert.deepEqual({ ...f.attributes }, { str: 2, agi: 1, int: 1, cha: 1 });
  assert.equal(f.skills.one_handed, 2);
  assert.equal(f.skills.trade, 1, 'every skill starts at 1');
  assert.equal(f.attributePoints, 5, 'the five, none placed');
  const s = make('scout');
  assert.equal(s.attributes.agi, 2);
  assert.equal(s.skills.pathfinding, 2);
  const p = make('peddler');
  assert.equal(p.attributes.cha, 2);
  assert.equal(p.skills.trade, 2);
  assert.equal(Object.keys(f.skills).length, 10, 'the 8 MVP skills, and Two-Handed and Polearm (P11-03, D-P11c)');
  assert.equal(make('wizard').origin, 'farmhand', 'unknown origin falls back');
});

test('names are cleaned: control characters and angle brackets dropped, 20 chars max', () => {
  const { CL } = loadGame();
  const name = (n) => CL.character.create({ name: n, origin: 'scout' }).name;
  assert.equal(name('  Aldric of Oakford  '), 'Aldric of Oakford');
  assert.equal(name('<b>Mara</b>'), 'bMara/b');
  assert.equal(name('Tab\there'), 'Tabhere');
  assert.equal(name('x'.repeat(40)).length, 20);
  assert.equal(name('   '), 'Wanderer');
  const ch = CL.character.create({ name: 'Q', gender: 'dragon', cloak: 'neon', origin: 'scout' });
  assert.equal(ch.gender, 'man', 'P17-41: anything else reads as a man');
  assert.equal(ch.look.cloak, '#a8423a', 'an unknown cloak: crimson'); // P12-07: the cloak is the look's colour
});

test('hero combat stats: HP from Strength’s curve, sword × One-Handed’s, armor from gear, shield allows block', () => {
  const { CL } = loadGame(); // fixture: Farmhand with the starting kit, Strength 2, One-Handed 2 (P12-09)
  const h = CL.character.heroCombat();
  assert.equal(h.hp, 81, 'Strength 2 on the curve (78 at 1)');
  assert.ok(Math.abs(h.damage - 17 * (1 + CL.character.effect('weaponDamage', CL.campaign, { rank: 2 }))) < 1e-9);
  assert.equal(h.armor, 1, 'clothing');
  assert.equal(h.canBlock, true);
});

test('equip swaps through the pack atomically; unequip returns the item', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  c.inventory.leather_chest = 1;
  assert.equal(CL.character.equip('leather_chest'), true);
  assert.equal(c.equipment.body, 'leather_chest');
  assert.equal(c.inventory.clothing, 1, 'old chest back in the pack');
  assert.equal('leather_chest' in c.inventory, false);
  assert.equal(CL.character.heroCombat().armor, 3, 'Leather Jerkin');

  assert.equal(CL.character.equip('leather_chest'), false, 'none left in the pack');
  assert.equal(CL.character.equip('food_3_days'), false, 'not equipment');

  assert.equal(CL.character.unequip('offhand'), true);
  assert.equal(c.inventory.oak_shield, 1);
  assert.equal(CL.character.heroCombat().canBlock, false);
  assert.equal(CL.character.unequip('offhand'), false, 'slot already empty');

  CL.character.unequip('weapon');
  assert.equal(CL.character.heroCombat().damage, CL.character.UNARMED_DAMAGE, 'P11-05: fists are trained by no skill');
});

test('travel factor: Pathfinding on the rank contract, a horse and the Ring of Roads stack (P12-11)', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  c.character = CL.character.create({ name: 'S', origin: 'scout' });
  const path = (r) => 1 + CL.character.effect('travel', c, { rank: r });
  assert.ok(Math.abs(CL.character.travelFactor() - path(2)) < 1e-9);
  c.inventory.nag = 1;
  c.inventory.ring_of_roads = 1;
  CL.character.equip('nag');
  CL.character.equip('ring_of_roads');
  assert.equal(CL.character.skill('pathfinding'), 3, 'P12-08: 1, the origin and the ring');
  const n = CL.world.playerStrength(c);
  const horse = 1 + 0.1 * CL.world.horseFade(n);
  assert.ok(Math.abs(CL.character.travelFactor() - path(3) * horse) < 1e-9);
  assert.ok(Math.abs(CL.world.speedAt(125, 70) - 3.2 * path(3) * horse * CL.world.sizeFactor(n)) < 1e-9, 'world speed uses it (open grass)');
  // The horse fades as the company grows: full alone, gone at 50 (Q-5, provisional).
  assert.equal(CL.world.horseFade(1), 1);
  assert.equal(CL.world.horseFade(50), 0);
  assert.ok(Math.abs(CL.character.travelFactor(c, 50) - path(3)) < 1e-9, 'no horse bonus at 50');
});

test('a battle hero uses the character; without a shield block never engages', () => {
  const { CL } = loadGame();
  CL.character.unequip('offhand');
  CL.combat.startBattle();
  const h = CL.game.hero;
  assert.equal(h.maxhp, 81);
  assert.equal(h.canBlock, false);
  CL.game.blockHeld = true;
  CL.combat.update(0.02);
  assert.equal(h.guard, false);
});

test('starting a new game builds a fresh campaign from the kit and enters the village, the rescue begun (P13-05)', () => {
  const { CL, storage, uiCalls } = loadGame({ party: false });
  CL.campaign.gold = 999; // must not survive a new game
  CL.game.newGame = true;
  CL.character.begin({ name: 'Edda', gender: 'woman', cloak: 'forest', origin: 'peddler' });
  const c = CL.campaign;
  assert.equal(c.gold, 60);
  assert.equal(c.character.name, 'Edda');
  assert.equal(c.character.look.cloak, '#4f7b4f', 'an old cloak name gives its colour (P12-07)');
  assert.equal(c.roster.length, 0);
  assert.equal(CL.save.existed, true);
  assert.equal(CL.game.newGame, false);
  assert.equal(JSON.parse(storage.data.crownless_save).character.origin, 'peddler');
  assert.ok(uiCalls.some((x) => x[0] === 'changeMode' && x[1] === 'town'), 'starts on the village green (P17-05)');
  assert.equal(CL.campaign.world.location, 'oakford');
  assert.equal(CL.story.state(c).quests.q0?.stage, 'q0_ask');
});

test('an older save gains a character without losing its party or gold', () => {
  const { CL } = loadGame();
  CL.campaign.character = null;
  CL.campaign.gold = 444;
  CL.game.newGame = false;
  CL.character.begin({ name: 'Old Hand', origin: 'scout' });
  assert.equal(CL.campaign.gold, 444);
  assert.equal(CL.campaign.roster.length, 5);
  assert.equal(CL.campaign.character.origin, 'scout');
});

test('saved characters and equipment are validated', () => {
  const { CL } = loadGame();
  assert.equal(CL.character.sanitize({ origin: 'wizard' }), null);
  const ch = CL.character.sanitize({
    name: 'Ok',
    origin: 'farmhand',
    attributes: { str: 50, agi: 7, int: 'x' },
    skills: { trade: 3, one_handed: -1, juggling: 5 },
    level: 2,
  });
  assert.equal(ch.attributes.str, 2, 'out of range → origin default');
  assert.equal(ch.attributes.agi, 7);
  assert.equal(ch.skills.trade, 3);
  assert.equal(ch.skills.one_handed, 2, 'below a beginner’s 1 → the origin’s 2');
  assert.equal('juggling' in ch.skills, false);
  assert.equal(ch.level, 2);
  const eq = CL.character.sanitizeEquipment({ weapon: 'oak_shield', offhand: 'oak_shield', head: 'crown_of_x' });
  assert.equal(eq.weapon, null, 'a shield is not a weapon');
  assert.equal(eq.offhand, 'oak_shield');
  assert.equal(eq.head, null);
});

test('content validator checks origins and their kits', () => {
  const { CL } = loadGame();
  CL.content.table('origins').scout.kit = { gold: 60, equipment: { weapon: 'boots' }, items: { ghost: 1 } };
  const errors = Array.from(CL.content.validate()).join('\n');
  assert.match(errors, /kit item boots does not fit weapon/);
  assert.match(errors, /unknown kit item ghost/);
});

// ---- P12-07: your look (D-P12n) ----

// P14-01: in the appearance contract's ids.
const LOOK = { skin: '#9c6a45', hair: '#2a2421', hairStyle: 'tied', beardStyle: 'full', beard: '#3b2a20', eyes: '#638399', cloak: '#355783', face: { shape: 'broad', eyes: 'hooded', nose: 'long', mouth: 'natural', expression: 'focused' }, markings: ['brow-scar'] };

test('P12-07: the look: the default (the old look, one face), kept field by field, an old cloak name', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const d = C.defaultLook('man');
  assert.deepEqual(JSON.parse(JSON.stringify(d)), { skin: '#e2b48c', hair: '#a8743e', hairStyle: 'short', beardStyle: 'clean', beard: '#976838', eyes: '#5a6e48', cloak: '#a8423a', face: { shape: 'round', eyes: 'natural', nose: 'button', mouth: 'natural', expression: 'easy' }, markings: [] });
  assert.equal(C.defaultLook('woman').hairStyle, 'braid', 'a braid for a woman, as before');
  assert.deepEqual(JSON.parse(JSON.stringify(C.sanitizeLook(LOOK, 'man'))), LOOK, 'a valid look is kept whole');
  // Bad fields fall back one by one; the rest are kept.
  const bad = C.sanitizeLook({ ...LOOK, skin: 'pink', hair: '#12345', hairStyle: 'mohawk', beardStyle: 'braided', eyes: '#ABCDEF', face: { shape: 'egg', eyes: 7, nose: -1, mouth: 'x', expression: 'smug' }, markings: ['tattoo', 'freckles', 'freckles', 'sun-lines', 'cheek-scar'] }, 'man');
  assert.deepEqual([bad.skin, bad.hair, bad.hairStyle, bad.beardStyle, bad.eyes, bad.cloak], ['#e2b48c', '#a8743e', 'short', 'clean', '#abcdef', '#355783']);
  assert.deepEqual({ ...bad.face }, { ...C.defaultLook().face });
  assert.deepEqual([...bad.markings], ['freckles', 'cheek-scar'], 'known markings, once each, two at most');
  assert.equal(C.sanitizeLook({ cloak: 'violet' }).cloak, '#6b4f8a', 'an old cloak name gives its colour');
  // The face no longer follows the name: two names, one default face.
  const a = C.create({ name: 'Ada', origin: 'farmhand' });
  const b = C.create({ name: 'Bram', origin: 'farmhand' });
  assert.deepEqual({ ...a.look.face }, { ...b.look.face });
  assert.deepEqual({ ...CL.gfx.fig.heroFrom(a, {}, { campaign: null }).face }, { ...CL.gfx.fig.heroFrom(b, {}, { campaign: null }).face });
});

test('P12-07: Randomise changes only the look; Reset gives the default; the sheet changes it free', () => {
  const { CL } = loadGame();
  const C = CL.character;
  CL.character.begin({ name: 'Edda', gender: 'woman', origin: 'peddler', look: LOOK });
  const c = CL.campaign;
  assert.deepEqual(JSON.parse(JSON.stringify(c.character.look)), { ...LOOK, beardStyle: 'clean' }, 'the creator\'s look is kept; P17-41: no beard on a woman');
  const before = JSON.stringify({ ...c.character, look: null, equipment: c.equipment, gold: c.gold });
  let r = 0.37;
  const rnd = () => {
    r = (r * 9301 + 0.49297) % 1;
    return r;
  };
  const looks = new Set();
  for (let i = 0; i < 12; i++) {
    const L = C.randomLook('woman', rnd);
    assert.deepEqual(JSON.parse(JSON.stringify(C.sanitizeLook(L, 'woman'))), JSON.parse(JSON.stringify(L)), 'a valid look');
    assert.equal(L.beardStyle, 'clean', 'no beard by chance for a woman');
    assert.notEqual(L.hairStyle, 'bald');
    looks.add(C.lookSig(L));
    assert.equal(C.setLook(L, c), true);
  }
  assert.ok(looks.size > 6, 'Randomise varies');
  assert.equal(JSON.stringify({ ...c.character, look: null, equipment: c.equipment, gold: c.gold }), before, 'name, origin, attributes, skills, gear and gold untouched');
  C.setLook(C.defaultLook('woman'), c);
  assert.deepEqual(JSON.parse(JSON.stringify(c.character.look)), JSON.parse(JSON.stringify(C.defaultLook('woman'))), 'Reset');
  // Renaming keeps the face.
  const face = JSON.stringify(C.originalOf(c.character.look).face);
  c.character.name = 'Someone Else';
  assert.equal(JSON.stringify(CL.gfx.fig.heroFrom(c.character, {}, { campaign: null }).face), face);
});

// ---- P12-08: points at creation and their accounting (D-P12k) ----

test('P12-08: the five creation points: placed, kept, and checked', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const a = C.create({ name: 'A', origin: 'farmhand', strengths: { str: 2, int: 1 } });
  assert.deepEqual({ ...a.attributes }, { str: 4, agi: 1, int: 2, cha: 1 }, 'the origin’s +1 once, and the points');
  assert.equal(a.attributePoints, 2, 'two kept for the sheet');
  assert.deepEqual({ ...a.spent.attributes }, { str: 2, int: 1 }, 'placed counts as spent: retraining gives them back');
  assert.equal(C.create({ name: 'B', origin: 'farmhand', strengths: { str: 5 } }).attributes.str, 7, 'all five into one');
  for (const bad of [{ str: 6 }, { str: -1, agi: 2 }, { str: 1.5 }, { str: 3, agi: 3 }, { luck: 1 }, 'str', null]) {
    const ch = C.create({ name: 'C', origin: 'farmhand', strengths: bad });
    assert.deepEqual([ch.attributes.str, ch.attributes.agi, ch.attributePoints], [2, 1, 5], `${JSON.stringify(bad)}: none placed`);
  }
  // An origin whose bonus attribute is already high: never past the cap.
  assert.deepEqual({ ...C.cleanStrengths({ str: 3 }, { str: 18, agi: 1, int: 1, cha: 1 }) }, {});
  assert.deepEqual({ ...C.cleanStrengths({ str: 2 }, { str: 18, agi: 1, int: 1, cha: 1 }) }, { str: 2 });
  // The suggestions (Q-7): all five, a placing the creator accepts as it is.
  for (const o of Object.keys(CL.content.table('origins'))) {
    const s = C.suggestedStrengths(o);
    assert.equal(Object.values(s).reduce((x, y) => x + y, 0), 5, o);
    assert.equal(C.create({ name: 'D', origin: o, strengths: s }).attributePoints, 0, o);
  }
  // A new character is level 1 with no XP, whatever was placed.
  assert.deepEqual([a.level, a.xp, a.skillPoints], [1, 0, 0]);
});

test('P12-08: kept points survive save and load; no second creation reward', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const ch = C.create({ name: 'K', origin: 'scout', strengths: { str: 1, agi: 1 } });
  ch.attributePoints -= 1;
  ch.attributes.cha += 1;
  ch.spent.attributes.cha = 1;
  const back = C.sanitize(JSON.parse(JSON.stringify(ch)));
  assert.deepEqual([back.attributePoints, back.attributes.str, back.attributes.agi, back.attributes.cha], [2, 2, 3, 2]);
  assert.deepEqual({ ...back.spent.attributes }, { str: 1, agi: 1, cha: 1 });
  const again = C.sanitize(JSON.parse(JSON.stringify(back)));
  assert.equal(again.attributePoints, 2, 'loading twice gives nothing more');
});

test('P12-08: point accounting holds over 2,000 random creations, level-ups, spending and retraining', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const c = CL.campaign;
  let seed = 12345;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const pick = (list) => list[Math.floor(rnd() * list.length)];
  const origins = Object.values(CL.content.table('origins'));
  const skills = Object.keys(CL.content.table('skills'));
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  CL.game.mode = 'map';
  for (let i = 0; i < 2000; i++) {
    const o = pick(origins);
    const raw = Object.fromEntries(C.ATTRIBUTES.map((a) => [a, Math.floor(rnd() * 4) - (rnd() < 0.05 ? 1 : 0)]));
    c.character = C.create({ name: 'R', origin: o.id, strengths: raw });
    const ch = c.character;
    const placed = sum(ch.spent.attributes);
    assert.ok(placed <= 5 && ch.attributePoints === 5 - placed, 'never overspent at creation');
    for (const a of C.ATTRIBUTES) assert.equal(ch.attributes[a], 1 + (o.attribute === a ? 1 : 0) + (ch.spent.attributes[a] || 0), 'the origin once');
    for (let k = 0; k < 8; k++) {
      const r = rnd();
      if (r < 0.3) C.gainXp(Math.floor(rnd() * 5000 * 2 ** (ch.level / 10)));
      else if (r < 0.55) C.spendAttribute(pick(C.ATTRIBUTES));
      else if (r < 0.85) C.spendSkill(pick(skills));
      else if (r < 0.9) C.retrain(c);
      else if (r < 0.95) C.gainXp(C.xpToNext(ch.level) - ch.xp, c, { raw: true }); // exactly one level
      else C.gainXp(1e12);
      const pts = C.pointsAt(ch.level);
      assert.ok(ch.attributePoints >= 0 && ch.skillPoints >= 0, 'never negative');
      assert.equal(ch.attributePoints + sum(ch.spent.attributes), pts.attributes, `attribute points at level ${ch.level}`);
      assert.equal(ch.skillPoints + sum(ch.spent.skills), pts.skills, `skill points at level ${ch.level}`);
      for (const a of C.ATTRIBUTES) assert.ok(ch.attributes[a] >= 1 && ch.attributes[a] <= C.MAX_ATTRIBUTE);
      for (const s of skills) assert.ok(ch.skills[s] >= 1 && ch.skills[s] <= C.MAX_SKILL);
      for (const a of C.ATTRIBUTES) assert.equal(ch.attributes[a], 1 + (o.attribute === a ? 1 : 0) + (ch.spent.attributes[a] || 0));
      for (const s of skills) assert.equal(ch.skills[s], 1 + (o.skill === s ? 1 : 0) + (ch.spent.skills[s] || 0));
      assert.ok(ch.level >= 1 && ch.level <= 99 && (ch.level < 99 || ch.xp === 0), 'level 99: XP stops cleanly');
    }
  }
});

// ---- P14-08: the creator's and Appearance's choices ----

test('P14-08: the editor offers every id of the appearance contract once, with a name', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const A = CL.content.table('appearance');
  const ids = (list) => [...list].map((o) => String(o.id));
  const same = (list, want, what) => {
    assert.deepEqual(ids(list).sort(), [...want].map(String).sort(), what);
    assert.equal(new Set(ids(list)).size, list.length, `${what}: each once`);
    for (const o of list) assert.ok(typeof o.name === 'string' && o.name.length > 0, `${what} ${o.id} has a name`);
  };
  same(A.hairStyles, C.HAIR_STYLES, 'hair styles');
  same(A.beards, C.BEARD_STYLES, 'beards');
  same(A.markings, C.MARKINGS, 'markings');
  const want = { shape: C.FACE_SHAPES, eyes: C.EYE_SHAPES, nose: C.NOSES, mouth: C.MOUTHS, expression: C.EXPRESSIONS };
  assert.deepEqual([...A.faceParts].map((p) => String(p.field)), Object.keys(want));
  for (const p of A.faceParts) same(p.options, want[p.field], p.label);
});

test('P14-08: Randomise reaches every hair style, beard and part of the face, and up to two markings', () => {
  const { CL } = loadGame();
  const C = CL.character;
  let r = 0.21;
  const rnd = () => {
    r = (r * 9301 + 0.49297) % 1;
    return r;
  };
  const seen = { hairStyle: new Set(), beardStyle: new Set(), shape: new Set(), eyes: new Set(), nose: new Set(), mouth: new Set(), expression: new Set(), marks: new Set(), counts: new Set() };
  for (let i = 0; i < 600; i++) {
    const L = C.randomLook('man', rnd);
    assert.deepEqual(JSON.parse(JSON.stringify(C.sanitizeLook(L, 'man'))), JSON.parse(JSON.stringify(L)), 'a valid look');
    seen.hairStyle.add(L.hairStyle);
    seen.beardStyle.add(L.beardStyle);
    for (const k of ['shape', 'eyes', 'nose', 'mouth', 'expression']) seen[k].add(L.face[k]);
    for (const m of L.markings) seen.marks.add(m);
    seen.counts.add(L.markings.length);
    assert.equal(new Set(L.markings).size, L.markings.length, 'a marking once');
  }
  assert.deepEqual([...seen.hairStyle].sort(), [...C.offered('hairStyles', 'man')].map((s) => s.id).sort(), 'the men’s list (P17-41)');
  assert.equal(seen.beardStyle.size, C.BEARD_STYLES.length);
  assert.equal(seen.shape.size, C.FACE_SHAPES.length);
  assert.equal(seen.eyes.size, C.EYE_SHAPES.length);
  assert.equal(seen.nose.size, C.NOSES.length);
  assert.equal(seen.mouth.size, C.MOUTHS.length);
  assert.equal(seen.expression.size, C.EXPRESSIONS.length);
  assert.equal(seen.marks.size, C.MARKINGS.length);
  assert.deepEqual([...seen.counts].sort(), [0, 1, 2]);
});

// P14-09: culture is a seeded leaning over the shared face ids, never a separate face: every id stays
// possible in every culture, the culture's own likelier; seeded people carry it, a chosen look never.
test('a culture leans over the shared face ids: every id possible, its own likelier, seeded, never the hero', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const leanings = CL.content.table('appearance').cultures;
  const ids = { shape: C.FACE_SHAPES, eyes: C.EYE_SHAPES, nose: C.NOSES, mouth: C.MOUTHS };
  assert.deepEqual(Object.keys(leanings).sort(), Object.keys(CL.content.table('cultures')).sort(), 'a leaning for every name culture');
  const draws = (culture, n = 3000) => {
    const rnd = CL.gfx.rng(77);
    const count = { shape: {}, eyes: {}, nose: {}, mouth: {} };
    for (let i = 0; i < n; i++) for (const [k, v] of Object.entries(C.cultureFace(culture, rnd))) count[k][v] = (count[k][v] || 0) + 1;
    return count;
  };
  for (const [culture, lean] of Object.entries(leanings)) {
    for (const [field, weights] of Object.entries(lean)) for (const id of Object.keys(weights)) assert.ok(ids[field].includes(id), `${culture} ${field} ${id} is a contract id`);
    const count = draws(culture);
    for (const [field, list] of Object.entries(ids)) for (const id of list) assert.ok(count[field][id] > 0, `${culture}: ${field} ${id} possible`);
  }
  // Leanings show: Hrothmark's broad noses, Saltreach's button noses, Ostrand's hooded eyes.
  const h = draws('hrothmark');
  const v = draws('valedorn');
  assert.ok(h.nose.broad > 2 * v.nose.broad, 'Hrothmark leans broad');
  assert.ok(draws('saltreach').nose.button > 2 * v.nose.button, 'Saltreach leans button');
  assert.ok(draws('ostrand').eyes.hooded > 2 * v.eyes.hooded, 'Ostrand leans hooded');
  // Seeded: the same seed, the same face.
  assert.deepEqual(C.cultureFace('aurelian', CL.gfx.rng(5)), C.cultureFace('aurelian', CL.gfx.rng(5)));
  // Troops and townsfolk carry their culture; their contract follows it; a chosen look keeps its own face.
  const F = CL.gfx.fig;
  const troops = Array.from({ length: 300 }, (_, i) => F.contractOf(F.troopLook('axeman', 'hrothmark', i + 1)).face.nose);
  const levies = Array.from({ length: 300 }, (_, i) => F.contractOf(F.troopLook('levy', 'valedorn', i + 1)).face.nose);
  assert.equal(F.troopLook('axeman', 'hrothmark', 1).culture, 'hrothmark');
  assert.ok(troops.filter((n) => n === 'broad').length > 2 * levies.filter((n) => n === 'broad').length);
  assert.equal(F.townLook('townsman', 4, 'valedorn').culture, 'valedorn');
  const hero = { seed: 1, culture: 'hrothmark', lookChosen: true, contract: { hairStyle: 'short', beardStyle: 'clean', markings: [], face: { shape: 'oval', eyes: 'almond', nose: 'button', mouth: 'thin', expression: 'easy' } } };
  assert.equal(F.contractOf(hero).face.nose, 'button');
  const chosen = { seed: 1, culture: 'hrothmark', lookChosen: true, face: { shape: 0, brow: 0, nose: 0, mouth: 0 } };
  assert.deepEqual(F.contractOf(chosen).face, F.contractOf({ ...chosen, culture: undefined }).face);
});
