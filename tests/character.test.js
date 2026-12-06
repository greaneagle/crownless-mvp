// Character creation, derived stats and equipment (GDD §5).
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

test('origins add +1 attribute and +1 skill to the 5/5/5/5 base', () => {
  const { CL } = loadGame();
  const make = (origin) => CL.character.create({ name: 'A', origin });
  const f = make('farmhand');
  assert.deepEqual({ ...f.attributes }, { str: 6, agi: 5, int: 5, cha: 5 });
  assert.equal(f.skills.one_handed, 1);
  const s = make('scout');
  assert.equal(s.attributes.agi, 6);
  assert.equal(s.skills.pathfinding, 1);
  const p = make('peddler');
  assert.equal(p.attributes.cha, 6);
  assert.equal(p.skills.trade, 1);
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
  assert.equal(ch.gender, 'unspecified');
  assert.equal(ch.look.cloak, '#a8423a', 'an unknown cloak: crimson'); // P12-07: the cloak is the look's colour
});

test('hero combat stats: HP = 60 + 5×STR, sword × One-Handed, armor from gear, shield allows block', () => {
  const { CL } = loadGame(); // fixture: Farmhand with the starting kit
  const h = CL.character.heroCombat();
  assert.equal(h.hp, 90);
  assert.ok(Math.abs(h.damage - 17 * 1.03) < 1e-9);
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

test('travel factor: +3% per Pathfinding point, a horse and the Ring of Roads stack', () => {
  const { CL } = loadGame();
  const c = CL.campaign;
  c.character = CL.character.create({ name: 'S', origin: 'scout' });
  assert.ok(Math.abs(CL.character.travelFactor() - 1.03) < 1e-9);
  c.inventory.nag = 1;
  c.inventory.ring_of_roads = 1;
  CL.character.equip('nag');
  CL.character.equip('ring_of_roads');
  assert.equal(CL.character.skill('pathfinding'), 2);
  assert.ok(Math.abs(CL.character.travelFactor() - 1.06 * 1.1) < 1e-9);
  assert.ok(Math.abs(CL.world.speedAt(75, 20) - 4 * 1.06 * 1.1) < 1e-9, 'world speed uses it');
});

test('a battle hero uses the character; without a shield block never engages', () => {
  const { CL } = loadGame();
  CL.character.unequip('offhand');
  CL.combat.startBattle();
  const h = CL.game.hero;
  assert.equal(h.maxhp, 90);
  assert.equal(h.canBlock, false);
  CL.game.blockHeld = true;
  CL.combat.update(0.02);
  assert.equal(h.guard, false);
});

test('starting a new game builds a fresh campaign from the kit and enters Stonebridge', () => {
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
  assert.ok(uiCalls.some((x) => x[0] === 'changeMode' && x[1] === 'settlement'), 'starts at the Stonebridge menu (F-3), the streets one tap away');
  assert.equal(CL.campaign.world.location, 'stonebridge');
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
  assert.equal(ch.attributes.str, 6, 'out of range → origin default');
  assert.equal(ch.attributes.agi, 7);
  assert.equal(ch.skills.trade, 3);
  assert.equal(ch.skills.one_handed, 1);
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

const LOOK = { skin: '#9c6a45', hair: '#2a2421', hairStyle: 'tied', beardKind: 3, beard: '#3b2a20', eyes: '#638399', cloak: '#355783', face: { shape: 2, brow: 0, nose: 2, mouth: 0 } };

test('P12-07: the look: the default (the old look, one face), kept field by field, an old cloak name', () => {
  const { CL } = loadGame();
  const C = CL.character;
  const d = C.defaultLook('man');
  assert.deepEqual({ ...d, face: { ...d.face } }, { skin: '#e2b48c', hair: '#a8743e', hairStyle: 'short', beardKind: 0, beard: '#976838', eyes: '#5a6e48', cloak: '#a8423a', face: { shape: 0, brow: 1, nose: 0, mouth: 0 } });
  assert.equal(C.defaultLook('woman').hairStyle, 'braid', 'a braid for a woman, as before');
  assert.deepEqual(JSON.parse(JSON.stringify(C.sanitizeLook(LOOK, 'man'))), LOOK, 'a valid look is kept whole');
  // Bad fields fall back one by one; the rest are kept.
  const bad = C.sanitizeLook({ ...LOOK, skin: 'pink', hair: '#12345', hairStyle: 'mohawk', beardKind: 7, eyes: '#ABCDEF', face: { shape: 5, brow: 1, nose: -1, mouth: 'x' } }, 'man');
  assert.deepEqual([bad.skin, bad.hair, bad.hairStyle, bad.beardKind, bad.eyes, bad.cloak], ['#e2b48c', '#a8743e', 'short', 0, '#abcdef', '#355783']);
  assert.deepEqual({ ...bad.face }, { shape: 0, brow: 1, nose: 0, mouth: 0 });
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
  assert.deepEqual(JSON.parse(JSON.stringify(c.character.look)), LOOK, 'the creator\'s look is kept, a beard on a woman too');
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
    assert.equal(L.beardKind, 0, 'no beard by chance for a woman');
    assert.notEqual(L.hairStyle, 'bald');
    looks.add(C.lookSig(L));
    assert.equal(C.setLook(L, c), true);
  }
  assert.ok(looks.size > 6, 'Randomise varies');
  assert.equal(JSON.stringify({ ...c.character, look: null, equipment: c.equipment, gold: c.gold }), before, 'name, origin, attributes, skills, gear and gold untouched');
  C.setLook(C.defaultLook('woman'), c);
  assert.deepEqual(JSON.parse(JSON.stringify(c.character.look)), JSON.parse(JSON.stringify(C.defaultLook('woman'))), 'Reset');
  // Renaming keeps the face.
  const face = JSON.stringify(c.character.look.face);
  c.character.name = 'Someone Else';
  assert.equal(JSON.stringify(CL.gfx.fig.heroFrom(c.character, {}, { campaign: null }).face), face);
});
