/* Crownless player character (GDD §5): creation, attributes, skills, equipment and the
 * derived numbers other systems use (hero combat stats, travel speed).
 * State: CL.campaign.character (null until created) and CL.campaign.equipment. Pure logic. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const ATTRIBUTES = ['str', 'agi', 'int', 'cha'];
  const ATTRIBUTE_NAMES = { str: 'Strength', agi: 'Agility', int: 'Intelligence', cha: 'Charisma' };
  // P11-02: `weapon2`, a second weapon carried (any weapon); `ammo`, a quiver or bolt case (P11-07).
  const SLOTS = ['weapon', 'weapon2', 'offhand', 'head', 'body', 'hands', 'feet', 'horse', 'ring', 'ammo'];
  const SLOT_NAMES = {
    weapon: 'Weapon',
    weapon2: 'Second weapon',
    offhand: 'Shield',
    head: 'Helmet',
    body: 'Chest',
    hands: 'Gloves',
    feet: 'Boots',
    horse: 'Horse',
    ring: 'Ring',
    ammo: 'Quiver',
  };
  /** Does an item go in this slot? A weapon also goes in the second weapon's. @param {any} it @param {string} slot */
  const fits = (it, slot) => Boolean(it?.slot) && (it.slot === slot || (slot === 'weapon2' && it.slot === 'weapon'));
  const GENDERS = ['man', 'woman']; // P17-41 (D-P17q): anything else reads as a man
  const CLOAKS = ['crimson', 'forest', 'violet', 'ash'];
  // P12-07 (D-P12n): the hero's look. Colours are #rrggbb; the four old cloak names still name theirs.
  const CLOAK_COLOURS = { crimson: '#a8423a', forest: '#4f7b4f', violet: '#6b4f8a', ash: '#7f8387' };
  // P14-01 (D-P14e): the appearance contract, the Stonebridge lab's ids (tools/stonebridge-art). Every
  // renderer reads these; the original art draws them through ORIGINAL (below), so nothing looks different
  // until the painted figures come.
  const HAIR_STYLES = ['short', 'crop', 'side-part', 'fringe', 'receding', 'court-curls', 'long', 'bun', 'braid', 'tied', 'braided-crown', 'half-up', 'waves', 'double-braid', 'bob', 'over-shoulder', 'low-knot', 'wrapped-braid', 'bald'];
  /** P17-40: small things of her own, as choices: never by default. */
  const ORNAMENTS = ['earrings', 'ribbon', 'comb'];
  const BEARD_STYLES = ['clean', 'stubble', 'moustache', 'short', 'full', 'goatee', 'forked'];
  // Face shapes: the plan's six, and heart and broad (the lab draws all eight; today's "broad" face is one).
  const FACE_SHAPES = ['oval', 'chiseled', 'round', 'square', 'long', 'tapered', 'heart', 'broad'];
  const EYE_SHAPES = ['natural', 'almond', 'round', 'hooded', 'wide', 'downturned'];
  const NOSES = ['natural', 'straight', 'button', 'broad', 'long', 'arched'];
  const MOUTHS = ['natural', 'narrow', 'wide', 'thin', 'full'];
  /** P17-41: on a woman's face only when chosen, never by chance. */
  const HARD = ['grim', 'sneer', 'scowl'];
  const EXPRESSIONS = ['easy', 'warm', 'gentle', 'curious', 'thoughtful', 'focused', 'grim', 'wary', 'sneer', 'scowl'];
  const MARKINGS = ['freckles', 'brow-scar', 'cheek-scar', 'beauty-mark', 'sun-lines'];
  const MAX_MARKINGS = 2;
  /**
   * The original art's parts for each id (its face is four numbers 0–2: shape round, oval, broad; brow
   * stern, soft, heavy; nose button, broad, long; mouth level, wide, small). From the lab's catalogue and
   * its maps. Today's 81 faces, six cuts and four beards go there and back unchanged.
   */
  const ORIGINAL = {
    hair: { short: 'short', crop: 'short', 'side-part': 'short', fringe: 'short', receding: 'short', 'court-curls': 'short', long: 'long', bun: 'bun', braid: 'braid', tied: 'tied', 'braided-crown': 'braid', 'half-up': 'long', waves: 'long', 'double-braid': 'braid', bob: 'long', 'over-shoulder': 'long', 'low-knot': 'bun', 'wrapped-braid': 'bun', bald: 'bald' },
    beard: { clean: 0, stubble: 1, moustache: 0, short: 2, full: 3, goatee: 2, forked: 3 },
    shape: { round: 0, oval: 1, broad: 2, chiseled: 2, square: 2, long: 1, tapered: 1, heart: 0 },
    brow: { focused: 0, easy: 1, grim: 2, warm: 1, gentle: 1, curious: 2, thoughtful: 2, wary: 1, sneer: 2, scowl: 0 },
    nose: { button: 0, broad: 1, long: 2, natural: 0, straight: 0, arched: 2 },
    mouth: { natural: 0, wide: 1, narrow: 2, thin: 2, full: 1 },
  };
  /** Today's numbers back to ids: each number's own id (the first above). */
  const FROM_ORIGINAL = {
    beard: ['clean', 'stubble', 'short', 'full'],
    shape: ['round', 'oval', 'broad'],
    brow: ['focused', 'easy', 'grim'],
    nose: ['button', 'broad', 'long'],
    mouth: ['natural', 'wide', 'narrow'],
  };
  const COLOUR = /^#[0-9a-f]{6}$/;
  /** A colour as the look keeps it (#rrggbb, lower case), or null. @param {any} v */
  const colour = (v) => (typeof v === 'string' && COLOUR.test(v.toLowerCase()) ? v.toLowerCase() : null);
  const one = (list, v) => (list.includes(v) ? v : null);
  /** A number 0–2 of today's face as its id, or null. @param {'shape' | 'brow' | 'nose' | 'mouth'} k @param {any} v */
  const fromNumber = (k, v) => (Number.isInteger(v) && v >= 0 && v <= 2 ? FROM_ORIGINAL[k][v] : null);
  /**
   * The default look: before 6.7.0's (light skin, chestnut hair, green eyes, a crimson cloak, a braid for a
   * woman and short hair otherwise, no beard), with one steady face for everyone (it no longer follows
   * the name). P14-01: the face in ids (the same face as before: round, soft brows, a button nose, level).
   * @param {string} [gender]
   */
  function defaultLook(gender = 'man') {
    return {
      skin: '#e2b48c',
      hair: '#a8743e',
      hairStyle: gender === 'woman' ? 'braid' : 'short',
      beardStyle: 'clean',
      beard: '#976838', // the hair a shade darker
      eyes: '#5a6e48',
      cloak: CLOAK_COLOURS.crimson,
      face: { shape: 'round', eyes: 'natural', nose: 'button', mouth: 'natural', expression: 'easy' },
      markings: [],
    };
  }
  /** A face kept part by part (ids; today's numbers are read too). @param {any} raw @param {any} d */
  function sanitizeFace(raw, d) {
    const f = raw && typeof raw === 'object' ? raw : {};
    return {
      shape: one(FACE_SHAPES, f.shape) ?? fromNumber('shape', f.shape) ?? d.shape,
      eyes: one(EYE_SHAPES, f.eyes) ?? d.eyes,
      nose: one(NOSES, f.nose) ?? fromNumber('nose', f.nose) ?? d.nose,
      mouth: one(MOUTHS, f.mouth) ?? fromNumber('mouth', f.mouth) ?? d.mouth,
      expression: one(EXPRESSIONS, f.expression) ?? fromNumber('brow', f.brow) ?? d.expression,
    };
  }
  /** Markings: known ids, each once, at most two, in the catalogue's order. @param {any} raw */
  /** P17-40: what a woman wears in her hair and ears; a look without any has no such field, so older looks stay as they are. */
  const sanitizeOrnaments = (v, gender) => {
    const ornaments = gender === 'woman' && Array.isArray(v) ? ORNAMENTS.filter((o) => v.includes(o)) : [];
    return ornaments.length ? { ornaments } : {};
  };
  const sanitizeMarkings = (raw) => (Array.isArray(raw) ? MARKINGS.filter((m) => raw.includes(m)).slice(0, MAX_MARKINGS) : []);
  /**
   * A look kept field by field: each valid field as given, each other from the default. `cloak` may be
   * one of the old names (a save or a caller from before 6.7.0). P14-01: a caller's `beardKind` (0–3) and
   * today's face numbers are read as their ids when no id is given. @param {any} raw @param {string} [gender]
   */
  function sanitizeLook(raw, gender = 'man') {
    const d = defaultLook(gender);
    const r = raw && typeof raw === 'object' ? raw : {};
    return {
      skin: colour(r.skin) || d.skin,
      hair: colour(r.hair) || d.hair,
      hairStyle: one(HAIR_STYLES, r.hairStyle) ?? d.hairStyle,
      beardStyle: one(BEARD_STYLES, r.beardStyle) ?? (Number.isInteger(r.beardKind) ? FROM_ORIGINAL.beard[r.beardKind] : null) ?? d.beardStyle,
      beard: colour(r.beard) || d.beard,
      eyes: colour(r.eyes) || d.eyes,
      cloak: colour(r.cloak) || CLOAK_COLOURS[r.cloak] || d.cloak,
      face: sanitizeFace(r.face, d.face),
      markings: sanitizeMarkings(r.markings),
      ...sanitizeOrnaments(r.ornaments, gender),
    };
  }
  /** P17-41: the choices of a list (data/character.js `appearance`) a man or a woman is offered. @param {string} list @param {string} gender @returns {any[]} */
  const offered = (list, gender) => (CL.content.table('appearance')?.[list] || []).filter((x) => !x.for || x.for === (gender === 'woman' ? 'women' : 'men'));
  /** P17-41: a hero's look, valid and from their own lists: a hair style or beard of the other's turns into its nearest. @param {any} raw @param {string} [gender] */
  function suitLook(raw, gender = 'man') {
    const L = sanitizeLook(raw, gender);
    const near = (list, id) => (offered(list, gender).some((x) => x.id === id) ? id : CL.content.table('appearance')?.[list]?.find((x) => x.id === id)?.near || id);
    return { ...L, hairStyle: near('hairStyles', L.hairStyle), beardStyle: near('beards', L.beardStyle) };
  }
  /**
   * P17-41: a man's look made a woman's, or the other way round. The skin, colours, face and markings stay;
   * the hair style, beard and small things are each one's own: those in `own` (what this one had before)
   * come back, else the nearest. @param {any} look @param {string} gender @param {any} [own] a look, or nothing
   */
  const changeGender = (look, gender, own) => suitLook(own ? { ...look, hairStyle: own.hairStyle, beardStyle: own.beardStyle, ornaments: own.ornaments } : look, gender);
  /**
   * The original art's parts of a look (P14-01): its cut among the six, its beard 0–3 and its face as four
   * numbers. @param {any} look a sanitized look
   */
  function originalOf(look) {
    const L = look || {};
    const f = L.face || {};
    return {
      hairStyle: ORIGINAL.hair[L.hairStyle] || 'short',
      beardKind: ORIGINAL.beard[L.beardStyle] ?? 0,
      face: { shape: ORIGINAL.shape[f.shape] ?? 0, brow: ORIGINAL.brow[f.expression] ?? 1, nose: ORIGINAL.nose[f.nose] ?? 0, mouth: ORIGINAL.mouth[f.mouth] ?? 0 },
    };
  }
  /**
   * The contract's ids from the original art's parts: a cut among the six, a beard 0–3 and a face of four
   * numbers (townsfolk, soldiers, companions). The eyes' shape comes from `seed` (none is drawn yet).
   * @param {{ hairStyle?: string, beardKind?: number, face?: any, seed?: number }} parts
   */
  function fromOriginal({ hairStyle, beardKind, face, seed = 1 }) {
    const f = face || {};
    const n = Math.abs(Math.floor(Number(seed) || 0));
    return {
      hairStyle: one(HAIR_STYLES, hairStyle) ?? 'short',
      beardStyle: FROM_ORIGINAL.beard[beardKind] ?? 'clean',
      face: { shape: fromNumber('shape', f.shape) ?? 'round', eyes: EYE_SHAPES[n % EYE_SHAPES.length], nose: fromNumber('nose', f.nose) ?? 'button', mouth: fromNumber('mouth', f.mouth) ?? 'natural', expression: fromNumber('brow', f.brow) ?? 'easy' },
      markings: [],
    };
  }
  /** A look's signature: what the hero's cached art is keyed by, so a change shows at once. @param {any} look */
  const lookSig = (look) => {
    const L = look || {};
    const f = L.face || {};
    return [L.skin, L.hair, L.hairStyle, L.beardStyle, L.beard, L.eyes, L.cloak, f.shape, f.eyes, f.nose, f.mouth, f.expression, (L.markings || []).join('+'), (L.ornaments || []).join('+')].join(',');
  };
  /** A character's look, sanitized (a character from before 6.7.0, or a gallery's sketch, gets the default). */
  const lookOf = (ch) => sanitizeLook(ch?.look ?? { cloak: ch?.cloak }, ch?.gender);
  /**
   * Randomise (P12-07): a look from the palettes' presets. Only the look: never the name, origin, kingdom,
   * attributes, skills or gear. P17-41: hair and beard from a man's or a woman's list; no hard face for a woman by chance. P14-08: every hair style
   * and beard, and every part of the face (shape, eyes, nose, mouth, expression); no marking half the time,
   * one most of the rest, two now and then.
   * @param {string} [gender] @param {() => number} [rnd]
   */
  /**
   * P14-09: a face from a name culture's leanings (data/character.js `appearance.cultures`): every id of
   * the shape, eyes, nose and mouth is possible, the culture's own likelier. `rnd` a seeded random.
   */
  function cultureFace(culture, rnd = Math.random) {
    const lean = CL.content.table('appearance')?.cultures?.[culture] || {};
    const pick = (field, ids) => {
      const w = ids.map((id) => 1 + (Number(lean[field]?.[id]) || 0));
      let r = rnd() * w.reduce((a, b) => a + b, 0);
      for (let i = 0; i < ids.length; i++) {
        r -= w[i];
        if (r < 0) return ids[i];
      }
      return ids[ids.length - 1];
    };
    return { shape: pick('shape', FACE_SHAPES), eyes: pick('eyes', EYE_SHAPES), nose: pick('nose', NOSES), mouth: pick('mouth', MOUTHS) };
  }
  function randomLook(gender = 'man', rnd = Math.random) {
    const A = CL.content.table('appearance') || {};
    const pick = (list) => list[Math.floor(rnd() * list.length) % list.length];
    const hair = pick(A.hair || [{ color: '#a8743e' }]).color;
    return sanitizeLook(
      {
        skin: pick(A.skin || [{ color: '#e2b48c' }]).color,
        hair,
        hairStyle: pick(offered('hairStyles', gender)).id,
        beardStyle: pick(offered('beards', gender)).id,
        beard: hair,
        eyes: pick(A.eyes || [{ color: '#5a6e48' }]).color,
        cloak: pick(A.cloak || [{ color: CLOAK_COLOURS.crimson }]).color,
        face: { shape: pick(FACE_SHAPES), eyes: pick(EYE_SHAPES), nose: pick(NOSES), mouth: pick(MOUTHS), expression: pick(gender === 'woman' ? EXPRESSIONS.filter((e) => !HARD.includes(e)) : EXPRESSIONS) },
        markings: ((n) => {
          const left = [...MARKINGS];
          return Array.from({ length: n }, () => left.splice(Math.floor(rnd() * left.length) % left.length, 1)[0]);
        })(((r) => (r < 0.5 ? 0 : r < 0.85 ? 1 : 2))(rnd())),
      },
      gender,
    );
  }
  // P12-08 (D-P12k): attributes and skills start at 1 (a beginner), to 20; five attribute points to place
  // at creation (or keep); a skill point every level and an attribute point every second, to level 99.
  const BASE_ATTRIBUTE = 1;
  const BASE_SKILL = 1;
  const MAX_ATTRIBUTE = 20;
  const MAX_SKILL = 20;
  const CREATION_POINTS = 5;
  const MAX_NAME = 20;
  const UNARMED_DAMAGE = 6;
  // P12-08 (D-P12k, D-P12l): the cap 99 (data/character.js `budget.cap`, checked equal by
  // tests/requirements.test.js). Levels 1–10 cost what they did; from 10 the curve is RuneScape's shape
  // (the cumulative total doubling about every 7 levels), scaled by S (provisional, Q-6).
  const MAX_LEVEL = 99;
  const CURVE_FROM = 10;
  const CURVE_S = 5; // P12-23: from 11 (P12-08), with XP that grows with your deeds: levels 25, 40 and 99 near Q-6's days; docs/changes/p12-23.md
  // P12-23 (D-P12t): XP grows with your deeds (data/character.js `experience`), not with the level; P12-08's
  // provisional growth by level is gone.
  CL.tuning?.register('progression.xpReward', { group: 'Progression', label: 'XP reward multiplier', help: 'Every XP award the hero earns is multiplied by this (debug only; Intelligence and the source weights still apply).', default: 1, min: 0, max: 50, step: 0.5, kind: 'number' });
  const XP_RULES = () => CL.content.table('experience') || {};
  const XP_SOURCES = ['battle', 'personal', 'trade', 'business', 'conquest', 'holdings', 'ruling', 'contract', 'quest', 'tourney', 'other'];
  for (const s of XP_SOURCES) CL.tuning?.register(`progression.xp.${s}`, { group: 'Progression', label: `XP weight: ${s}`, help: `Every ${s} XP award is multiplied by this (P12-23, debug only).`, default: 1, min: 0, max: 50, step: 0.25, kind: 'number' });
  CL.tuning?.register('progression.curveScale', { group: 'Progression', label: 'XP curve scale (S)', help: 'The scale of the XP curve past level 10: each level from 10 costs S × (level + 300 × 2^(level/7)) / 4. Levels 1 to 10 are unchanged.', default: CURVE_S, min: 1, max: 50, step: 0.5, kind: 'number' });
  const curveScale = () => CL.tuning?.get('progression.curveScale') ?? CURVE_S;

  // ---- The rank contract (P12-08, D-P12m): every rank-dependent effect is max × curve(rank) ----

  /**
   * A curve's value at an effective rank: bounded (0 to 1), monotonic, rank 1 gives `from` (a functional
   * beginner), and ranks above the effective ceiling give no more. `linear` grows evenly; `concave`
   * (`k`) grows faster early and eases off (for an effect with a safety cap). @param {any} def @param {number} rank
   */
  function curveValue(def, rank) {
    const R = rankCeiling();
    const r = Math.min(R, Math.max(1, Number.isFinite(rank) ? rank : 1));
    const g = def.shape === 'concave' ? (1 - Math.exp(-def.k * (r - 1))) / (1 - Math.exp(-def.k * (R - 1))) : (r - 1) / (R - 1);
    return def.from + (1 - def.from) * g;
  }
  const rankCurves = () => CL.content.table('rankCurves') || {};
  /** The effective ceiling: base plus bonuses may pass 20, to here (provisional 25). */
  const rankCeiling = () => rankCurves().ceiling || 25;
  /**
   * What breaks the contract in a curve, in words (none: it keeps it): bounded, monotonic, rank 1
   * functional, 90% of the maximum not before base rank 15, a small gain past 20 up to the ceiling.
   * @param {any} def
   */
  function curveProblems(def) {
    const out = [];
    if (!def || !['linear', 'concave'].includes(def.shape)) return ['shape must be linear or concave'];
    if (!(def.from > 0 && def.from < 1)) out.push('from (rank 1) must be above 0 and below 1');
    if (def.shape === 'concave' && !(def.k > 0)) out.push('k must be above 0');
    if (out.length) return out;
    const R = rankCeiling();
    let last = -1;
    for (let r = 1; r <= R + 5; r++) {
      const v = curveValue(def, r);
      if (!(v >= 0 && v <= 1)) out.push(`rank ${r}: ${v} outside 0 to 1`);
      if (r <= R && v <= last) out.push(`rank ${r}: no gain over rank ${r - 1}`);
      if (r > R && v !== curveValue(def, R)) out.push(`rank ${r}: past the ceiling ${R}`);
      if (r < 15 && v >= 0.9) out.push(`rank ${r}: 90% before rank 15`);
      last = v;
    }
    return out;
  }
  /** An effect by the contract: `max` × the named curve at an effective rank. @param {string} id @param {number} rank @param {number} max */
  function rankEffect(id, rank, max) {
    const def = rankCurves().curves?.[id];
    if (!def) throw new Error(`No rank curve ${id}`);
    return max * curveValue(def, rank);
  }

  // ---- P12-09: every effect on the contract (data/character.js `rankEffects`) ----
  /** The effects a rank drives, each with a Debug scale (P12-01); content.js checks the table names exactly these. */
  const EFFECT_IDS = ['health', 'capacity', 'pace', 'loadRelief', 'learning', 'bargaining', 'crossbowDraw', 'weaponDamage', 'weaponRecovery', 'weaponAim', 'shieldHold', 'shieldArc', 'archeryDraw', 'archeryAim', 'ridingTurn', 'ridingGather', 'saddle', 'leadership', 'tactics', 'trade', 'sightRange', 'travel'];
  const EFFECT_LABELS = { health: 'Health (Strength)', capacity: 'Carrying (Strength)', pace: 'Walking pace (Agility)', loadRelief: 'Load relief (Agility)', learning: 'Experience (Intelligence)', bargaining: 'Bargains (Charisma)', crossbowDraw: 'Crossbow loading (Strength)', weaponDamage: 'Weapon damage (weapon skills)', weaponRecovery: 'Weapon recovery (weapon skills)', weaponAim: 'Blows landing (weapon skills)', shieldHold: 'Shield hold (Shield)', shieldArc: 'Shield arc (Shield)', archeryDraw: 'Bow draw (Archery)', archeryAim: 'Steady aim (Archery)', ridingTurn: 'Horse turning (Riding)', ridingGather: 'Horse gathering speed (Riding)', saddle: 'Saddle penalty relief (Riding)', leadership: 'Company places (Leadership)', tactics: 'Simulated strength (Tactics)', trade: 'Prices (Trade)', sightRange: 'Map sight (Pathfinding)', travel: 'Map travel (Pathfinding)' };
  for (const id of EFFECT_IDS) CL.tuning?.register(`ranks.${id}`, { group: 'Ranks', label: `${EFFECT_LABELS[id]} ×`, help: `P12-09: multiplies this effect's maximum (data/character.js rankEffects.${id}); 1 is the game's.`, default: 1, min: 0, max: 5, step: 0.05, kind: 'number' });
  const rankEffects = () => CL.content.table('rankEffects') || {};
  const ofList = (def) => (Array.isArray(def.of) ? def.of : [def.of]);
  const isAttribute = (id) => ATTRIBUTES.includes(id);
  /**
   * The rank an effect reads: its attribute's (base or effective) or its skill's effective rank; an effect
   * of several skills (a weapon's) names which. @param {any} def @param {any} c @param {string} [which]
   */
  function rankFor(def, c, which) {
    const id = which || ofList(def)[0];
    if (isAttribute(id)) return def.base ? baseAttribute(id, c) : attribute(id, c);
    return def.base ? baseSkill(id, c) : skill(id, c);
  }
  /**
   * An effect's value: `max` × its curve at the rank (`rank` given, or the hero's), × its Debug scale.
   * @param {string} id @param {any} [c] @param {{rank?: number, skill?: string}} [opt]
   */
  function effect(id, c = camp(), { rank, skill: which } = {}) {
    const def = rankEffects()[id];
    if (!def) throw new Error(`No rank effect ${id}`);
    const r = rank ?? rankFor(def, c, which);
    const v = rankEffect(def.curve, r, def.max) * (CL.tuning?.get(`ranks.${id}`) ?? 1);
    return def.floor ? Math.floor(v) : v;
  }
  /**
   * An effect in the sheet's words at a rank: "84 health", "+9% walking pace"; `fine`: a decimal more (so
   * a small gain still shows). @param {string} id @param {number} rank @param {boolean} [fine]
   */
  function effectSaid(id, rank, fine = false) {
    const def = rankEffects()[id];
    const v = effect(id, null, { rank });
    const n = Number(v.toFixed((def.digits ?? 0) + (fine ? 1 : 0)));
    return def.say.replace('{n}', String(n)).replace('{p}', String(Number((v * 100).toFixed(fine ? 1 : 0))));
  }
  /**
   * P12-09: what an attribute or skill does now and at the next rank, for the sheet: "Strength 3: 84
   * health, carry 14.2; at 4: 87 health, carry 15.2". '' for one no effect reads yet (Pathfinding).
   * @param {string} id @param {any} [c]
   */
  function rankWords(id, c = camp()) {
    const ids = Object.entries(rankEffects())
      .filter(([, d]) => ofList(d).includes(id))
      .map(([k]) => k);
    if (!ids.length) return '';
    const attr = isAttribute(id);
    const name = attr ? ATTRIBUTE_NAMES[id] : CL.content.get('skills', id)?.name || id;
    const now = attr ? attribute(id, c) : skill(id, c);
    const max = attr ? MAX_ATTRIBUTE : MAX_SKILL;
    const base = attr ? baseAttribute(id, c) : baseSkill(id, c);
    // A gain the rounding would hide is said a decimal finer, at both ranks.
    const fine = new Set(ids.filter((k) => base < max && effectSaid(k, now) === effectSaid(k, now + 1)));
    const words = (r) => ids.map((k) => effectSaid(k, r, fine.has(k))).join(', ');
    return `${name} ${now}: ${words(now)}${base < max ? `; at ${now + 1}: ${words(now + 1)}` : ''}`;
  }

  const camp = () => CL.campaign;
  const skillIds = () => Object.keys(CL.content.table('skills'));
  const blankEquipment = () => Object.fromEntries(SLOTS.map((s) => [s, null]));

  function cleanName(name) {
    // Drop control characters and angle brackets; names are only ever shown via textContent.
    const s = [...String(name ?? '')]
      .filter((ch) => ch >= ' ' && ch !== '<' && ch !== '>')
      .join('')
      .trim()
      .slice(0, MAX_NAME);
    return s || 'Wanderer';
  }

  /** A new character from creator choices. Unknown choices fall back to safe defaults. */
  /** P10-05: the origins a new hero chooses from (data/origins.js); the first is the default. */
  const origins = () => CL.content.table('origins');
  const defaultOrigin = () => (origins().farmhand ? 'farmhand' : Object.keys(origins())[0]);

  /**
   * P12-08: the creation points placed: whole numbers, none negative, five at most in all, and no
   * attribute past its cap with the origin's +1. Anything else places none. @param {any} raw @param {any} attributes
   */
  function cleanStrengths(raw, attributes) {
    const out = {};
    if (!raw || typeof raw !== 'object') return out;
    let n = 0;
    for (const a of ATTRIBUTES) {
      const v = raw[a] ?? 0;
      if (!Number.isInteger(v) || v < 0 || attributes[a] + v > MAX_ATTRIBUTE) return {};
      if (v) out[a] = v;
      n += v;
    }
    return n <= CREATION_POINTS ? out : {};
  }

  /** P12-08: an origin's suggested placing of the five points (Q-7), or none. @param {string} origin */
  const suggestedStrengths = (origin) => ({ ...(origins()[origin]?.strengths || {}) });

  function create({ name, gender, cloak, origin, look, strengths }) {
    const bg = origins()[origin] || origins()[defaultOrigin()];
    const attributes = Object.fromEntries(ATTRIBUTES.map((a) => [a, BASE_ATTRIBUTE]));
    const skills = Object.fromEntries(skillIds().map((s) => [s, BASE_SKILL]));
    attributes[bg.attribute] += 1;
    skills[bg.skill] += 1;
    // P12-08: the five points: those placed count as spent (retraining gives them back); the rest are kept.
    const placed = cleanStrengths(strengths, attributes);
    for (const [a, v] of Object.entries(placed)) attributes[a] += v;
    const used = Object.values(placed).reduce((x, y) => x + y, 0);
    const who = one(GENDERS, gender) ?? 'man';
    return {
      name: cleanName(name),
      gender: who,
      // P12-07: the look (the cloak is one of its colours; an old cloak name still works).
      look: suitLook({ ...(look && typeof look === 'object' ? look : {}), ...(look?.cloak ? {} : { cloak }) }, who),
      origin: bg.id,
      attributes,
      skills,
      level: 1,
      xp: 0, // toward the next level
      skillPoints: 0,
      attributePoints: CREATION_POINTS - used,
      // P11-03: the points spent on each (what retraining gives back), and the training done (P11-17).
      spent: { attributes: { ...placed }, skills: {} },
      training: {},
    };
  }

  // ---- Levels (GDD §5) ----

  /**
   * XP needed to go from level L to L + 1: round(100 × L^1.35) to level 10 (as the GDD); from 10,
   * P12-08's exponential: round(S × (L + 300 × 2^(L/7)) / 4), the cumulative total doubling about every 7
   * levels. P12-23: never less than the GDD's own cost at that level (with S 5 the two cross near 36), so
   * no level costs less than the one before.
   */
  const xpToNext = (level) => {
    const gdd = Math.round(100 * level ** 1.35);
    return level < CURVE_FROM ? gdd : Math.max(gdd, Math.round((curveScale() * (level + 300 * 2 ** (level / 7))) / 4));
  };
  /** All the XP from level 1 to `level`. */
  const xpTotal = (level) => {
    let n = 0;
    for (let L = 1; L < level; L++) n += xpToNext(L);
    return n;
  };
  /**
   * The points a character has had to place by a level: a skill point each level, an attribute point each
   * even one, and (P12-08) the five at creation.
   */
  const pointsAt = (level) => ({ skills: level - 1, attributes: CREATION_POINTS + Math.floor(level / 2) });

  /**
   * P12-23: the XP guards' record (saved, `c.xpLog`): today's XP by farmable source (`day`, `by`), the
   * days each lair was cleared lately (`sites`) and the day you lost each holding (`lost`).
   * @param {Campaign} c
   */
  function xpLog(c) {
    if (!c.xpLog) c.xpLog = { day: Math.floor(c.day || 0), by: {}, sites: {}, lost: {} };
    return c.xpLog;
  }
  /** Today's XP by source, for the daily caps. @param {Campaign} c */
  function xpDay(c) {
    const log = xpLog(c);
    const today = Math.floor(c.day || 0);
    if (log.day !== today) Object.assign(log, { day: today, by: {} });
    return log;
  }
  /**
   * The share a lair's clearing is worth: each clear of the same site within `repeat.respawns` of its
   * respawn time gives `share` of the one before. Records this clear. @param {Campaign} c @param {string} siteId
   */
  function repeatShare(c, siteId) {
    const R = XP_RULES().repeat || { days: 6, share: 0.5 };
    const site = CL.world?.map?.().sites?.[siteId];
    const window = site?.respawnDays && R.respawns ? site.respawnDays * R.respawns : R.days;
    const log = xpLog(c);
    const recent = (log.sites[siteId] || []).filter((d) => c.day - d < window);
    log.sites[siteId] = [...recent, c.day].slice(-8);
    return R.share ** recent.length;
  }
  /** Repair the XP guards' record onto `s`. @param {Campaign} s @param {any} d */
  function sanitizeXp(s, d) {
    const raw = d?.xpLog;
    const num = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;
    const log = { day: Math.floor(s.day || 0), by: {}, sites: {}, lost: {} };
    if (raw && typeof raw === 'object') {
      if (raw.day === log.day) for (const [k, v] of Object.entries(raw.by || {})) if (XP_SOURCES.includes(k) && num(v)) log.by[k] = Math.round(v);
      for (const [k, v] of Object.entries(raw.sites || {})) if (/^[a-z0-9_]{1,40}$/.test(k) && Array.isArray(v)) log.sites[k] = v.filter(num).slice(-8);
      for (const [k, v] of Object.entries(raw.lost || {})) if (/^[a-z0-9_]{1,40}$/.test(k) && num(v)) log.lost[k] = v;
    }
    s.xpLog = log;
  }
  /** Measurements listen here (scripts/progression.js): (source, xp, campaign). */
  const listeners = [];
  const onXp = (fn) => listeners.push(fn);

  /**
   * P12-23: award XP from a source (data/character.js `experience.sources`): Intelligence once, the
   * source's Debug weight and the overall multiplier, a farmable source's daily cap. Returns
   * { xp, levels }: what was added after all of that, and the levels it brought. Nothing at level 99.
   * @param {string} source @param {number} amount @param {Campaign} [c]
   */
  function award(source, amount, c = camp()) {
    const ch = c?.character;
    if (!ch || !(amount > 0) || ch.level >= MAX_LEVEL) return { xp: 0, levels: 0 };
    const src = XP_SOURCES.includes(source) ? source : 'other';
    let xp = Math.round(amount * (1 + effect('learning', c)) * (CL.tuning?.get(`progression.xp.${src}`) ?? 1) * (CL.tuning?.get('progression.xpReward') ?? 1));
    const cap = XP_RULES().dailyCap?.[src === 'personal' ? 'battle' : src];
    if (cap) {
      const day = xpDay(c);
      const key = src === 'personal' ? 'battle' : src;
      const room = Math.max(0, Math.round(cap * xpToNext(ch.level)) - (day.by[key] || 0));
      xp = Math.min(xp, room);
      day.by[key] = (day.by[key] || 0) + xp;
    }
    if (xp <= 0) return { xp: 0, levels: 0 };
    const levels = gainXp(xp, c, { raw: true });
    for (const fn of listeners) fn(src, xp, c);
    return { xp, levels };
  }

  /**
   * Add XP. Each level: +1 skill point; every 2nd level: +1 attribute point. Returns the levels gained.
   * `raw` (the debug grant, and `award` once it has scaled it): exactly `amount`. Otherwise it is an
   * award from no particular source ('other').
   */
  function gainXp(amount, c = camp(), { raw = false } = {}) {
    const ch = c.character;
    if (!ch || amount <= 0 || ch.level >= MAX_LEVEL) return 0;
    if (!raw) return award('other', amount, c).levels;
    ch.xp += Math.round(amount);
    let gained = 0;
    while (ch.level < MAX_LEVEL && ch.xp >= xpToNext(ch.level)) {
      ch.xp -= xpToNext(ch.level);
      ch.level++;
      ch.skillPoints++;
      if (ch.level % 2 === 0) ch.attributePoints++;
      gained++;
    }
    if (ch.level >= MAX_LEVEL) ch.xp = 0;
    if (gained) CL.audio?.play('level');
    if (gained) CL.diag.log('info', 'Level up', { level: ch.level, skillPoints: ch.skillPoints, attributePoints: ch.attributePoints });
    return gained;
  }

  /**
   * Debug (P12-08): the hero at a level, with the points that level brings (none taken back going down
   * past what is spent: the unspent ones only). @param {number} level
   */
  function setLevel(level, c = camp()) {
    const ch = c.character;
    if (!ch || !Number.isInteger(level) || level < 1 || level > MAX_LEVEL) return false;
    const spentA = Object.values(ch.spent.attributes).reduce((a, b) => a + b, 0);
    const spentS = Object.values(ch.spent.skills).reduce((a, b) => a + b, 0);
    const pts = pointsAt(level);
    ch.level = level;
    ch.xp = 0;
    ch.attributePoints = Math.max(0, pts.attributes - spentA);
    ch.skillPoints = Math.max(0, pts.skills - spentS);
    return true;
  }

  /**
   * P12-08's bridge until P12-09: the ranks above a beginner's, what the effects of 6.7.0 read (so a new
   * hero at 1 plays as one at 5 and 0 did). @param {string} id
   */
  const attributeAbove = (id, c = camp()) => attribute(id, c) - BASE_ATTRIBUTE;
  const skillAbove = (id, c = camp()) => Math.max(0, skill(id, c) - BASE_SKILL);

  function spendSkill(id, c = camp()) {
    const ch = c.character;
    if (!ch?.skillPoints || !(id in ch.skills) || ch.skills[id] >= MAX_SKILL) return false;
    ch.skills[id]++;
    ch.skillPoints--;
    ch.spent.skills[id] = (ch.spent.skills[id] || 0) + 1;
    return true;
  }

  function spendAttribute(id, c = camp()) {
    const ch = c.character;
    if (!ch?.attributePoints || !ATTRIBUTES.includes(id) || ch.attributes[id] >= MAX_ATTRIBUTE) return false;
    ch.attributes[id]++;
    ch.attributePoints--;
    ch.spent.attributes[id] = (ch.spent.attributes[id] || 0) + 1;
    return true;
  }

  /**
   * P11-03 (D-P11i): give back every point spent, to spend again. Only a master does it, for crowns
   * (P11-17); never in battle. The origin's and the story's grants stay. Returns the points returned.
   */
  function retrain(c = camp()) {
    const ch = c.character;
    if (!ch || CL.game?.mode === 'battle') return null;
    const back = { attributes: 0, skills: 0 };
    for (const [a, n] of Object.entries(ch.spent.attributes)) {
      ch.attributes[a] -= n;
      back.attributes += n;
    }
    for (const [k, n] of Object.entries(ch.spent.skills)) {
      ch.skills[k] -= n;
      back.skills += n;
    }
    ch.attributePoints += back.attributes;
    ch.skillPoints += back.skills;
    ch.spent = { attributes: {}, skills: {} };
    CL.diag.log('info', 'Retrained', back);
    return back;
  }

  /** Apply an origin's starting kit to a fresh campaign (gold, equipped gear, pack items). */
  function applyKit(c, originId) {
    const kit = (origins()[originId] || origins()[defaultOrigin()]).kit;
    c.gold = kit.gold;
    c.equipment = { ...blankEquipment(), ...kit.equipment };
    c.inventory = { ...kit.items };
  }

  function defaultEquipment() {
    const kit = origins()[defaultOrigin()].kit;
    return { ...blankEquipment(), ...kit.equipment };
  }

  // ---- Derived numbers ----

  const equippedItems = (c = camp(), equipment = c.equipment) =>
    SLOTS.map((s) => equipment?.[s])
      .filter(Boolean)
      .map((id) => CL.content.item(id));

  /**
   * P11-03 (plan §7.4): a skill's **base** value, what requirements read: the points spent, the origin's,
   * the story's and training's grants; never an item's, a companion's or the retinue's bonus.
   */
  function baseSkill(id, c = camp()) {
    const ch = c.character;
    if (!ch) return BASE_SKILL;
    const taught = CL.content.table('training');
    let n = ch.skills?.[id] ?? BASE_SKILL;
    for (const t of Object.keys(ch.training || {})) n += taught[t]?.skills?.[id] || 0;
    return Math.min(MAX_SKILL, n);
  }

  /** P11-03: an attribute's base value (the same as `attribute`: nothing yet adds to one for a while). */
  const baseAttribute = (id, c = camp()) => c.character?.attributes?.[id] ?? BASE_ATTRIBUTE;

  /** Skill level including bonuses from equipped items (e.g. Ring of Roads → pathfinding): effective, for what a skill does. */
  function skill(id, c = camp()) {
    const base = baseSkill(id, c);
    return base + equippedItems(c).reduce((sum, it) => sum + (it.stats[id] || 0), 0) + (CL.companion?.skillBonus(id, c) || 0) + (CL.retinue?.skillBonus(id, c) || 0);
  }

  function attribute(id, c = camp()) {
    return c.character?.attributes?.[id] ?? BASE_ATTRIBUTE;
  }

  /**
   * The hero's battle numbers (GDD §5–6). `equipment`: the gear to fight in (the hero's own, or the
   * tournament's loaner kit, P7-09); the hero's own gear is never moved for it.
   */
  function heroCombat(c = camp(), equipment = c.equipment, which = CL.gear.bestLoadout(c, equipment)) {
    // P11-01: one profile (js/profile.js); P11-02: from the loadout in hand (a slung shield doesn't count).
    const p = CL.profile.resolve({ hero: c, equipment: CL.gear.kitFor(c, equipment, which), carried: equipment });
    return { hp: p.hp, maxhp: p.maxhp, damage: p.damage, armor: p.armor, canBlock: p.canBlock };
  }

  /**
   * World-map speed multiplier from Pathfinding and a horse. P12-11: Pathfinding by the rank contract
   * (rankEffects.travel); the horse's bonus fades with your company's size `n` (CL.world.horseFade).
   */
  function travelFactor(c = camp(), n = CL.world.playerStrength(c)) {
    const horse = c.equipment?.horse ? CL.content.item(c.equipment.horse) : null;
    return (1 + effect('travel', c)) * (1 + (horse?.stats.travel || 0) * CL.world.horseFade(n));
  }

  // ---- Equipment (atomic: an item is always in exactly one place) ----

  /** Put an item from the pack in its slot (a weapon in `weapon2` to carry it second); what was there goes to the pack. */
  function equip(itemId, c = camp(), slot = null) {
    const it = CL.content.table('items')[itemId];
    const to = slot || it?.slot;
    if (!fits(it, to) || !SLOTS.includes(to) || !(c.inventory[itemId] > 0)) return false;
    const previous = c.equipment[to];
    c.inventory[itemId] -= 1;
    if (!c.inventory[itemId]) delete c.inventory[itemId];
    if (previous) c.inventory[previous] = (c.inventory[previous] || 0) + 1;
    c.equipment[to] = itemId;
    CL.diag.log('info', 'Equipped', { item: itemId, slot: to, replaced: previous });
    CL.firstDay?.note(c, 'wear'); // P17-09
    return true;
  }

  function unequip(slot, c = camp()) {
    const id = c.equipment?.[slot];
    if (!id) return false;
    c.equipment[slot] = null;
    c.inventory[id] = (c.inventory[id] || 0) + 1;
    CL.diag.log('info', 'Unequipped', { item: id, slot });
    // P11-02: the active weapon taken off: the second weapon becomes the first.
    if (slot === 'weapon' && c.equipment.weapon2) swapWeapons(c);
    if (c.loadout?.start === 'secondary' && !c.equipment.weapon2) c.loadout.start = 'primary';
    return true;
  }

  /** P11-02: the first and second weapons change places (nothing goes to the pack). */
  function swapWeapons(c = camp()) {
    const eq = c.equipment;
    if (!eq || (!eq.weapon && !eq.weapon2)) return false;
    [eq.weapon, eq.weapon2] = [eq.weapon2 || null, eq.weapon || null];
    if (!eq.weapon2 && c.loadout?.start === 'secondary') c.loadout.start = 'primary';
    CL.diag.log('info', 'Weapons swapped', { weapon: eq.weapon, weapon2: eq.weapon2 });
    return true;
  }

  /**
   * Finish the creator. A new game replaces the campaign with a fresh one built from the
   * background's kit; an older save that predates characters just gains one.
   */
  function begin(choices) {
    const g = CL.game;
    if (g.newGame) {
      // P10-04: the kingdom you chose; P10-05: your origin. `plain` (bots and scripts): the bare GDD
      // start, in the start town with the common quest, whatever the origin.
      CL.campaign = CL.save.starter(choices.origin, choices.realm, { plain: Boolean(choices.plain) });
      Object.assign(g, { newGame: false, travel: null, siteId: null, godMode: false });
    }
    const fresh = !CL.campaign.character;
    CL.campaign.character = create(choices);
    if (fresh) CL.story.opening(CL.campaign, { plain: Boolean(choices.plain), skip: Boolean(choices.skip), guide: choices.guide }); // the rescue begins (P13-04), with or without its lessons (P17-04), or is skipped
    CL.save.existed = true;
    CL.save.write();
    CL.diag.log('info', 'Character created', { name: CL.campaign.character.name, origin: CL.campaign.character.origin });
    if (CL.party.currentSettlement()) CL.town.enterPlace();
    else CL.ui.changeMode('map');
  }

  // ---- Save validation ----

  const isInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;

  function sanitize(d) {
    if (!d || typeof d !== 'object' || !origins()[d.origin]) return null;
    const ch = create({ name: d.name, gender: d.gender, cloak: d.cloak, origin: d.origin, look: d.look });
    for (const a of ATTRIBUTES) if (isInt(d.attributes?.[a], BASE_ATTRIBUTE, MAX_ATTRIBUTE)) ch.attributes[a] = d.attributes[a];
    for (const s of skillIds()) if (isInt(d.skills?.[s], BASE_SKILL, MAX_SKILL)) ch.skills[s] = d.skills[s];
    if (isInt(d.level, 1, MAX_LEVEL)) ch.level = d.level;
    if (isInt(d.xp, 0, 1e12)) ch.xp = d.xp;
    // P12-08: never more points than the cap brings (the creation five included): a save can't mint them.
    const most = pointsAt(MAX_LEVEL);
    if (isInt(d.skillPoints, 0, 1e6)) ch.skillPoints = Math.min(d.skillPoints, most.skills);
    if (isInt(d.attributePoints, 0, 1e6)) ch.attributePoints = Math.min(d.attributePoints, most.attributes);
    // P11-03: what was spent on each (never more than it holds), and the training done.
    for (const a of ATTRIBUTES) if (isInt(d.spent?.attributes?.[a], 1, ch.attributes[a])) ch.spent.attributes[a] = d.spent.attributes[a];
    for (const k of skillIds()) if (isInt(d.spent?.skills?.[k], 1, ch.skills[k])) ch.spent.skills[k] = d.spent.skills[k];
    if (d.training && typeof d.training === 'object') for (const [t, v] of Object.entries(d.training)) if (v === true && /^[a-z0-9_]{1,40}(?::[a-z0-9_]{1,40})?$/.test(t) && !CL.content.table('training')[t]?.teaches) ch.training[t] = true;
    return ch;
  }

  /** Keep only real items in the slot they belong to; a missing block means "use the kit". */
  function sanitizeEquipment(d) {
    if (!d || typeof d !== 'object') return defaultEquipment();
    const eq = blankEquipment();
    for (const s of SLOTS) {
      const it = CL.content.table('items')[d[s]];
      if (fits(it, s)) eq[s] = it.id;
    }
    return eq;
  }

  CL.character = {
    cultureFace,
    ATTRIBUTES,
    ATTRIBUTE_NAMES,
    SLOTS,
    SLOT_NAMES,
    GENDERS,
    CLOAKS,
    CLOAK_COLOURS,
    HAIR_STYLES,
    HARD,
    ORNAMENTS,
    BEARD_STYLES,
    FACE_SHAPES,
    EYE_SHAPES,
    NOSES,
    MOUTHS,
    EXPRESSIONS,
    MARKINGS,
    MAX_MARKINGS,
    ORIGINAL,
    defaultLook,
    sanitizeLook,
    offered,
    suitLook,
    changeGender,
    originalOf,
    fromOriginal,
    lookOf,
    lookSig,
    randomLook,
    /** Change the hero's look (the sheet's editor: free, at once). @param {any} look */
    setLook(look, c = camp()) {
      if (!c?.character) return false;
      c.character.look = suitLook(look, c.character.gender);
      return true;
    },
    MAX_NAME,
    MAX_LEVEL,
    MAX_SKILL,
    MAX_ATTRIBUTE,
    BASE_ATTRIBUTE,
    BASE_SKILL,
    CREATION_POINTS,
    UNARMED_DAMAGE,
    CURVE_FROM,
    CURVE_S,
    xpToNext,
    xpTotal,
    pointsAt,
    gainXp,
    award,
    onXp,
    xpDay,
    xpLog,
    repeatShare,
    sanitizeXp,
    XP_RULES,
    XP_SOURCES,
    setLevel,
    cleanStrengths,
    suggestedStrengths,
    attributeAbove,
    skillAbove,
    rank: { value: curveValue, effect: rankEffect, problems: curveProblems, ceiling: rankCeiling, curves: () => ({ ...(rankCurves().curves || {}) }), effects: () => ({ ...rankEffects() }), EFFECT_IDS },
    effect,
    effectSaid,
    rankWords,
    retrain,
    baseSkill,
    baseAttribute,
    spendSkill,
    spendAttribute,
    create,
    begin,
    applyKit,
    defaultEquipment,
    blankEquipment,
    equippedItems,
    skill,
    attribute,
    heroCombat,
    travelFactor,
    equip,
    unequip,
    swapWeapons,
    fits,
    sanitize,
    sanitizeEquipment,
  };
})(typeof window !== 'undefined' ? window : globalThis);
