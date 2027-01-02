/* Crownless content: character creation (GDD §5). Plain classic script; no modules, no fetch.
 * attributes: str, agi, int, cha; skills (P12-08, D-P12k): all start at 1, to 20. An origin
 * (data/origins.js, P10-05) adds +1 to one attribute and +1 to one skill, and supplies the starting kit;
 * the player places five attribute points at creation (or keeps them).
 * P11-03: `effect` is what a skill or attribute does, in the player's words; a skill whose work comes
 * with a later task says so ("From 5.5.0"). `budget` (D-P11b): the level cap, and the middle and late
 * levels the requirement rule measures an advanced and an elite piece against (docs/PHASE-11-PLAN.md
 * §7.3; tests/requirements.test.js). */
(function (root) {
  root.CROWNLESS_CONTENT = root.CROWNLESS_CONTENT || {};
  var C = root.CROWNLESS_CONTENT;
  C.skills = {
    one_handed: { id: 'one_handed', name: 'One-Handed', effect: 'More damage and a quicker recovery with a sword, axe or mace' },
    two_handed: { id: 'two_handed', name: 'Two-Handed', effect: 'More damage and a quicker recovery with a greatsword or greataxe' },
    polearm: { id: 'polearm', name: 'Polearm', effect: 'More damage and a quicker recovery with a spear or pike' },
    shield: { id: 'shield', name: 'Shield', effect: 'A shield takes more before its guard breaks, recovers sooner and covers a little wider' },
    archery: { id: 'archery', name: 'Archery', effect: 'A quicker draw with a bow, and a steadier aim with a bow or crossbow: the area your shot may fly to shrinks with every rank' },
    riding: { id: 'riding', name: 'Riding', effect: 'A horse turns and gathers speed faster; less lost to a weapon or bow from the saddle; the better horses need it' },
    leadership: { id: 'leadership', name: 'Leadership', effect: 'More soldiers in your company' },
    tactics: { id: 'tactics', name: 'Tactics', effect: 'Better odds when you simulate a battle' },
    pathfinding: { id: 'pathfinding', name: 'Pathfinding', effect: 'Faster travel and wider sight on the map' },
    trade: { id: 'trade', name: 'Trade', effect: 'Better prices when you buy and sell' }
  };
  C.attributes = {
    str: { id: 'str', name: 'Strength', effect: 'Health and what you carry easily; what heavy weapons, armour and crossbows need, and a crossbow’s loading' },
    agi: { id: 'agi', name: 'Agility', effect: 'A quicker walk, and less slowed by a heavy load' },
    int: { id: 'int', name: 'Intelligence', effect: 'More experience from all you do' },
    cha: { id: 'cha', name: 'Charisma', effect: 'Better bargains: cheaper soldiers and tolls, better ransoms; opens what some people in the story ask of you' }
  };
  // P12-08: the cap 99; an advanced piece is measured against level 25 (the end of "developing") and an
  // elite one against 50 (within "experienced"): provisional (docs/PHASE-12-ROADMAP.md, the pacing bands).
  C.budget = { cap: 99, middle: 25, late: 50 };
  // P12-23 (D-P12t): XP grows with your deeds, as in RuneScape. Every award goes through one
  // `CL.character.award(source, amount)`, with Intelligence once and a Debug weight per source.
  // All numbers provisional (Q-17); docs/PHASE-12-VALIDATION.md has the measured pace.
  //   battle     a win: `victory` × the enemy's troop power beaten × a difficulty from their power
  //              against your side's (its square root, between `floor` and `ceiling`), a lord leading
  //              them × `lord`; a loss: `loss` of that for those your side felled. On top, in a fought
  //              battle, `personal` × the troop power of each foe the hero felled.
  //   trade      a sale's realised profit over what the goods cost you: `perRoot` × its square root;
  //              your merchant's at `merchant` of that. Nothing for a loss.
  //   business   the mill's week: `perRoot` × the square root of its profit, if any.
  //   conquest   a holding taken by siege or storm, by its kind, once per change of hands; a holding
  //              taken back within `heldDays` of losing it gives nothing.
  //   holdings   each fief you hold, each week, by its kind; ruling: a monarch's week, `base`, `perHolding`
  //              for each holding of the realm and `squared` × the holdings squared (a great realm is
  //              the late game's deed: the curve doubles every 7 levels, and the company stops growing).
  //   tourney    a round won, by the round, times the field's strength (P12-22); the title on top.
  //   repeat     the same lair cleared again within `respawns` of its respawn time (else `days`): each
  //              clear gives `share` of the last.
  //   dailyCap   at most this many times the next level's cost from one farmable source in a day
  //              (battle, trade).
  C.experience = {
    battle: { victory: 20, personal: 8, loss: 0.25, floor: 0.2, ceiling: 1.5, lord: 1.25 },
    trade: { perRoot: 10, merchant: 0.5 },
    business: { perRoot: 20 },
    conquest: { village: 2000, fort: 6000, town: 16000, capital: 40000, heldDays: 7 },
    holdings: { village: 800, fort: 2000, town: 5000, capital: 12000 },
    ruling: { base: 5000, perHolding: 1000, squared: 800 },
    tourney: { round: [30, 60, 120], champion: 150 },
    repeat: { respawns: 2, days: 6, share: 0.5 },
    dailyCap: { battle: 2, trade: 1 },
    sources: ['battle', 'personal', 'trade', 'business', 'conquest', 'holdings', 'ruling', 'contract', 'quest', 'tourney']
  };
  // P12-08 (D-P12m): the rank contract. Every rank-dependent effect is `max × curve(rank)`, the curve one
  // of these: `from` is rank 1's share (a functional beginner); `linear` grows evenly, `concave` (`k`)
  // faster early, easing off. Effective rank (base plus companions, retinue, gear, training) may pass 20
  // to `ceiling` (provisional) and gains a little there; nothing past it. No curve reaches 90% before 15
  // (tests/rank-contract.test.js). P12-09: `sturdy` and `build` carry a quantity a beginner already has
  // most of (health, what you carry); the bonuses grow from a little.
  C.rankCurves = {
    ceiling: 25,
    curves: {
      steady: { shape: 'linear', from: 0.04 },
      easing: { shape: 'concave', from: 0.1, k: 0.12 },
      beginner: { shape: 'concave', from: 0.5, k: 0.08 },
      sturdy: { shape: 'linear', from: 0.52 },
      build: { shape: 'linear', from: 0.34 }
    }
  };
  // P12-09 (D-P12m): every rank-dependent effect, `max` × its curve at the rank (`of`: the attribute or
  // skills it reads; `base`: the base rank, else the effective one). `say` is the sheet's words: {n} the
  // value, {p} it as a percentage. All maxima provisional (docs/NEXT-TASKS.md P12-09); Debug scales each.
  // P12-10, P12-11: Pathfinding's sight and travel (bounded, so a big army stays slow). Archery's aim
  // (P12-15) is not here yet.
  C.rankEffects = {
    health: { of: 'str', curve: 'sturdy', max: 150, say: '{n} health' },
    capacity: { of: 'str', base: true, curve: 'build', max: 36, digits: 1, say: 'carry {n}' },
    pace: { of: 'agi', curve: 'easing', max: 0.2, say: '+{p}% walking pace' },
    loadRelief: { of: 'agi', curve: 'easing', max: 0.6, say: '{p}% less slowed by a load' },
    learning: { of: 'int', curve: 'easing', max: 0.2, say: '+{p}% experience' },
    bargaining: { of: 'cha', curve: 'easing', max: 0.2, say: '{p}% better bargains' },
    crossbowDraw: { of: 'str', base: true, curve: 'easing', max: 0.4, say: 'a crossbow loads {p}% quicker' },
    weaponDamage: { of: ['one_handed', 'two_handed', 'polearm'], curve: 'easing', max: 0.32, say: '+{p}% damage' },
    weaponRecovery: { of: ['one_handed', 'two_handed', 'polearm'], curve: 'steady', max: 0.3, say: 'recovery {p}% quicker' },
    // P12-13 (D-P12o): a blow lands more often, over the hero's base (js/combat.js MELEE.aim.hero): rank 1
    // near a regular soldier, rank 20 near an elite one, never certain.
    weaponAim: { of: ['one_handed', 'two_handed', 'polearm'], curve: 'steady', max: 0.18, say: '+{p}% blows land' },
    shieldHold: { of: 'shield', curve: 'easing', max: 0.8, say: 'holds and recovers {p}% better' },
    shieldArc: { of: 'shield', curve: 'easing', max: 20, say: 'covers {n}° wider each side' },
    archeryDraw: { of: 'archery', curve: 'easing', max: 0.4, say: 'a bow draws {p}% quicker' },
    // P12-15 (D-P12p): the aim's spread narrows with every rank to 20 (js/profile.js aimSpread).
    archeryAim: { of: 'archery', curve: 'steady', max: 0.75, say: 'aim {p}% steadier' },
    ridingTurn: { of: 'riding', curve: 'easing', max: 0.8, say: 'a horse turns {p}% faster' },
    ridingGather: { of: 'riding', curve: 'easing', max: 0.5, say: 'gathers speed {p}% faster' },
    saddle: { of: 'riding', curve: 'easing', max: 0.8, say: '{p}% less lost in the saddle' },
    leadership: { of: 'leadership', curve: 'steady', max: 80, digits: 0, floor: true, say: '+{n} places in your company' },
    tactics: { of: 'tactics', curve: 'easing', max: 0.3, say: '+{p}% strength when you simulate' },
    trade: { of: 'trade', curve: 'steady', max: 0.2, say: '{p}% better prices' },
    // P12-10: Pathfinding's sight on the map (about 6% a rank early, 57% at 20; the map's ceiling bounds the rest).
    sightRange: { of: 'pathfinding', curve: 'easing', max: 0.6, say: 'see {p}% further on the map' },
    travel: { of: 'pathfinding', curve: 'easing', max: 0.4, say: '+{p}% map travel speed' }
  };
  // P12-07 (D-P12n): what the player chooses their look from. Colours from the art kit's own (SKINS, HAIRS,
  // EYES, the four cloaks) and a few storybook ones; each list ends in Custom in the editor (any #rrggbb).
  // Faces: named picks from the kit's 81 (shape, brow, nose, mouth, each 0–2); "Other" steps through
  // the rest. docs/ART-STYLE.md "The hero's look".
  C.appearance = {
    skin: [
      { name: 'Pale', color: '#f6dcc4' },
      { name: 'Fair', color: '#f1c9a5' },
      { name: 'Light', color: '#e2b48c' },
      { name: 'Olive', color: '#c98f63' },
      { name: 'Brown', color: '#9c6a45' },
      { name: 'Dark', color: '#7a4e33' },
      { name: 'Deep', color: '#5e3a26' }
    ],
    hair: [
      { name: 'Black', color: '#2a2421' },
      { name: 'Dark brown', color: '#3b2a20' },
      { name: 'Brown', color: '#6b4a2e' },
      { name: 'Chestnut', color: '#a8743e' },
      { name: 'Fair', color: '#d9b36a' },
      { name: 'Red', color: '#b25a32' },
      { name: 'Grey', color: '#8a8a86' },
      { name: 'White', color: '#d8d4cc' }
    ],
    eyes: [
      { name: 'Brown', color: '#493427' },
      { name: 'Hazel', color: '#8d6b41' },
      { name: 'Green', color: '#5a6e48' },
      { name: 'Grey-green', color: '#59734e' },
      { name: 'Blue', color: '#638399' },
      { name: 'Grey', color: '#7a8590' }
    ],
    cloak: [
      { name: 'Crimson', color: '#a8423a' },
      { name: 'Forest', color: '#4f7b4f' },
      { name: 'Violet', color: '#6b4f8a' },
      { name: 'Ash grey', color: '#7f8387' },
      { name: 'Blue', color: '#355783' },
      { name: 'Ochre', color: '#a07a32' },
      { name: 'Black', color: '#2e2a2a' }
    ],
    // P14-08: every id of the appearance contract (js/character.js), in the order the editor shows them.
    // P17-41: `for` says whose list a choice is on, men's or women's (none: both), and `near` what it turns into on the other's.
    hairStyles: [
      { id: 'short', name: 'Short' },
      { id: 'crop', name: 'Crop', for: 'men', near: 'short' },
      { id: 'side-part', name: 'Side part', for: 'men', near: 'short' },
      { id: 'fringe', name: 'Fringe', for: 'men', near: 'short' },
      { id: 'receding', name: 'Receding', for: 'men', near: 'short' },
      { id: 'court-curls', name: 'Curls' },
      { id: 'long', name: 'Long' },
      { id: 'half-up', name: 'Half up', for: 'women', near: 'long' },
      { id: 'waves', name: 'Waves', for: 'women', near: 'long' },
      { id: 'tied', name: 'Tied' },
      { id: 'bun', name: 'Bun', for: 'women', near: 'tied' },
      { id: 'braid', name: 'Braid', for: 'women', near: 'tied' },
      { id: 'double-braid', name: 'Two braids', for: 'women', near: 'tied' },
      { id: 'braided-crown', name: 'Crown braid', for: 'women', near: 'tied' },
      { id: 'bob', name: 'Bob', for: 'women', near: 'long' },
      { id: 'over-shoulder', name: 'Over the shoulder', for: 'women', near: 'long' },
      { id: 'low-knot', name: 'Low knot', for: 'women', near: 'tied' },
      { id: 'wrapped-braid', name: 'Wrapped braid', for: 'women', near: 'tied' },
      { id: 'bald', name: 'Bald', for: 'men', near: 'short' }
    ],
    beards: [
      { id: 'clean', name: 'None' },
      { id: 'stubble', name: 'Stubble', for: 'men', near: 'clean' },
      { id: 'moustache', name: 'Moustache', for: 'men', near: 'clean' },
      { id: 'goatee', name: 'Goatee', for: 'men', near: 'clean' },
      { id: 'short', name: 'Short beard', for: 'men', near: 'clean' },
      { id: 'full', name: 'Full beard', for: 'men', near: 'clean' },
      { id: 'forked', name: 'Forked', for: 'men', near: 'clean' }
    ],
    // P14-08: the face's parts, each its own row under the named faces (`label` names the row).
    faceParts: [
      { field: 'shape', label: 'Face shape', options: [
        { id: 'oval', name: 'Oval' }, { id: 'round', name: 'Round' }, { id: 'heart', name: 'Heart' }, { id: 'long', name: 'Long' },
        { id: 'tapered', name: 'Tapered' }, { id: 'square', name: 'Square' }, { id: 'chiseled', name: 'Chiselled' }, { id: 'broad', name: 'Broad' }
      ] },
      { field: 'eyes', label: 'Eye shape', options: [
        { id: 'natural', name: 'Natural' }, { id: 'almond', name: 'Almond' }, { id: 'round', name: 'Round' },
        { id: 'hooded', name: 'Hooded' }, { id: 'wide', name: 'Wide' }, { id: 'downturned', name: 'Downturned' }
      ] },
      { field: 'nose', label: 'Nose', options: [
        { id: 'natural', name: 'Natural' }, { id: 'straight', name: 'Straight' }, { id: 'button', name: 'Button' },
        { id: 'broad', name: 'Broad' }, { id: 'long', name: 'Long' }, { id: 'arched', name: 'Arched' }
      ] },
      { field: 'mouth', label: 'Mouth', options: [
        { id: 'natural', name: 'Natural' }, { id: 'narrow', name: 'Narrow' }, { id: 'wide', name: 'Wide' }, { id: 'thin', name: 'Thin' }, { id: 'full', name: 'Full' }
      ] },
      { field: 'expression', label: 'Expression', options: [
        { id: 'easy', name: 'Easy' }, { id: 'warm', name: 'Warm' }, { id: 'gentle', name: 'Gentle' }, { id: 'curious', name: 'Curious' }, { id: 'thoughtful', name: 'Thoughtful' },
        { id: 'focused', name: 'Focused' }, { id: 'wary', name: 'Wary' }, { id: 'grim', name: 'Grim' }, { id: 'sneer', name: 'Sneer' }, { id: 'scowl', name: 'Scowl' }
      ] }
    ],
    // P14-09: each name culture's leanings over the shared face ids, for seeded people (troops, townsfolk):
    // a weight added to every id's 1, so every face stays possible and cultures overlap. Never the hero's.
    cultures: {
      valedorn: { shape: { square: 2, oval: 2 }, eyes: { almond: 1, natural: 1 }, nose: { straight: 3 }, mouth: { natural: 1 } },
      aurelian: { shape: { long: 3, chiseled: 1 }, eyes: { almond: 2 }, nose: { arched: 3, long: 2 }, mouth: { narrow: 1, thin: 1 } },
      hrothmark: { shape: { broad: 3, square: 2 }, eyes: { hooded: 2 }, nose: { broad: 3 }, mouth: { wide: 2 } },
      vessaro: { shape: { heart: 2, tapered: 2 }, eyes: { wide: 2, almond: 1 }, nose: { long: 3 }, mouth: { full: 1, narrow: 1 } },
      ostrand: { shape: { long: 2, chiseled: 2 }, eyes: { hooded: 3 }, nose: { straight: 2 }, mouth: { thin: 3 } },
      saltreach: { shape: { round: 3 }, eyes: { round: 2 }, nose: { button: 3 }, mouth: { full: 3 } },
      border: { shape: { chiseled: 2, tapered: 2 }, eyes: { downturned: 2 }, nose: { arched: 2, broad: 1 }, mouth: { thin: 1, wide: 1 } }
    },
    // P17-40: small things a woman may wear, none by default. A ribbon takes the cloak's colour.
    ornaments: [{ id: 'earrings', name: 'Earrings', for: 'women' }, { id: 'ribbon', name: 'Ribbon', for: 'women' }, { id: 'comb', name: 'Comb', for: 'women' }],
    markings: [
      { id: 'freckles', name: 'Freckles' },
      { id: 'brow-scar', name: 'Brow scar' },
      { id: 'cheek-scar', name: 'Cheek scar' },
      { id: 'beauty-mark', name: 'Beauty mark' },
      { id: 'sun-lines', name: 'Sun lines' }
    ],
    faces: [
      { name: 'Steady', face: { shape: 'round', nose: 'button', mouth: 'natural', expression: 'easy' } },
      { name: 'Stern', face: { shape: 'oval', nose: 'long', mouth: 'narrow', expression: 'focused' } },
      { name: 'Broad', face: { shape: 'broad', nose: 'broad', mouth: 'natural', expression: 'grim' } },
      { name: 'Keen', face: { shape: 'oval', nose: 'long', mouth: 'natural', expression: 'easy' } },
      { name: 'Round', face: { shape: 'round', nose: 'broad', mouth: 'narrow', expression: 'grim' } },
      { name: 'Narrow', face: { shape: 'oval', nose: 'button', mouth: 'natural', expression: 'grim' } },
      { name: 'Bold', face: { shape: 'broad', nose: 'long', mouth: 'natural', expression: 'focused' } },
      { name: 'Gentle', face: { shape: 'round', nose: 'broad', mouth: 'natural', expression: 'easy' } },
      { name: 'Weathered', face: { shape: 'broad', nose: 'long', mouth: 'narrow', expression: 'grim' } },
      { name: 'Quiet', face: { shape: 'oval', nose: 'button', mouth: 'narrow', expression: 'focused' } }
    ]
  };
  // P11-05 (D-P11d): the hero's body: a walking pace (px a second; soldiers walk 82–94). P12-09: Agility's
  // share is `rankEffects.pace`.
  C.body = { speed: 100 };
  // P11-06 (docs/PHASE-11-PLAN.md §10.3): the load. Worn and wielded gear's `weight` (a carried second
  // weapon and a slung shield too; the pack, the cargo and the horse never) against a capacity from base
  // Strength. Each band (by load / capacity, up to `upTo`) changes walking speed, the start of a walk
  // (`ramp`: seconds to full pace), a swing's recovery and (P11-07) a bow's draw. P12-09: the capacity is
  // `rankEffects.capacity`, and Agility lessens those penalties by `rankEffects.loadRelief`; speed never
  // falls below `floor` of the pace. Armour's class adds poise (resistance to stagger). `capacity` is what
  // a company's companion (no attributes) carries.
  C.encumbrance = {
    capacity: { base: 12 },
    bands: [
      { id: 'light', upTo: 0.6, speed: 1, ramp: 0, recovery: 1, draw: 1 },
      { id: 'medium', upTo: 1, speed: 0.95, ramp: 0.1, recovery: 1, draw: 1 },
      { id: 'heavy', upTo: 1.4, speed: 0.85, ramp: 0.25, recovery: 1.08, draw: 1.1 },
      { id: 'overloaded', upTo: null, speed: 0.7, ramp: 0.4, recovery: 1.18, draw: 1.2 }
    ],
    floor: 0.6,
    // Measured (the night run of 5.7.0): mail at +1 made armoured troops nearly unstaggerable by a sword while
    // they still staggered the hero, and the Phase 7 exit's company was beaten 38 times in 100 days.
    poise: { cloth: 0, rags: 0, gambeson: 0.1, fur: 0.1, leather: 0.25, mail: 0.5 }
  };
})(typeof window !== 'undefined' ? window : globalThis);
