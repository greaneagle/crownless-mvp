// @ts-check
/* Crownless battle simulation: waves, swings, blocks, AI, arrows, win/loss checks.
 * Touches the DOM only through CL.ui hooks so it can run under Node tests. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const { rand, dist, normalize } = CL.util;
  const { ARC, makeUnit, beyond, inArc, swingPhase, isCommitted, aim, move, push } = CL.units;
  const P = CL.profile; // P11-01: each fighter's timing, cooldown, arc and targets come from its profile

  // Time from one melee attack start to the next (archers use their troop's ranged.cooldown): each
  // fighter's profile (`P.cooldownOf`). These are the defaults of a fighter without one.
  const COOLDOWN = { hero: P.DEFAULT_COOLDOWN.hero, melee: P.DEFAULT_COOLDOWN.ai };
  const ARROW = { life: 1.6, hitRadius: 19, rangeSlack: 20, aimHeight: 16 };
  // P11-07 (docs/PHASE-11-PLAN.md §10.6): a shot's flight. Past its effective range its damage falls to
  // `farDamage` at the far end, where it drops; a troop's far end is its range × `far` unless it says.
  const FLIGHT = { far: 1.5, farDamage: 0.5, cell: 64 };
  // The hero's bow: walking while drawing, the arc a target is chosen in, how far a shot may lead.
  const BOW = { drawWalk: 0.5, cone: Math.cos(Math.PI / 3), leadMax: 0.9 };
  const AIM_SETTLE = 0.25; // P12-15: s for the aim to steady after you stop walking
  const AIM_MIN_PX = 3; // P12-15: the area drawn never smaller than this (very close range)
  // A missed shot (1 - accuracy) is thrown off by 0.12–0.25 rad: enough to miss a standing target.
  const MISS_ANGLE = [0.12, 0.25];
  const SHOT_FLASH = 0.2;
  const KNOCKBACK = 6; // a blow's push when the striker has no profile (the family's `knockback` otherwise)
  // P11-05 (docs/PHASE-11-PLAN.md §10.1–§10.4): the melee rhythm's limits. The numbers are measured
  // (scripts/duel-lab.js), each with its test in tests/melee.test.js.
  // P12-13 (D-P12o, provisional): an ordinary blow strikes one foe, a great weapon two, an exceptional
  // weapon of the hero's three (data/weapons.js, data/items.js); the second and third take less. A blow
  // lands by a chance rolled once for each foe it reaches in a swing (the battle's seeded stream), from
  // the striker's tier (the hero's: the weapon's skill) and the weapon's family; never certain.
  const MELEE = {
    second: 0.3, // a blow's second target takes this share of its damage (nearest first; 0.7 before P12-13)
    third: 0.2, // and a third this
    secondAim: 0.8, // a later target is struck at this share of the first one's chance
    aim: { T1: 0.65, T2: 0.75, T3: 0.85, companion: 0.8, hero: 0.72, floor: 0.4, cap: 0.95 },
  };
  /** P12-13: the two great weapons, which strike two (Debug's count for them). */
  const GREAT = new Set(['greatsword', 'greataxe']);
  const STAGGER = {
    sway: 0.3, // a staggered fighter's swing is lost, and they can't start another for this long (s)
    immune: 0.9, // then no stagger again for this long: at most one in a window, no stunlock
  };
  const KNOCK = { window: 1.2, shrink: 0.5 }; // repeated pushes on one fighter in a window halve each time
  const SHIELD = {
    capacity: 4, // the pressure a raised shield takes before the guard breaks (a sword's blow is 1)
    recover: 1.5, // pressure shed a second while the shield is down
    broken: 1.0, // seconds the shield stays down once the guard breaks
    // P12-09: the Shield skill's share of capacity and recovery and its degrees either side wider (from the
    // 120° cover) are the profile's `shieldHold` and `shieldArc` (data/character.js rankEffects).
    shot: 0.25, // an arrow or bolt stopped presses a shield a quarter as hard as a sword's blow (measured: the night run of 5.7.0, the walls' defenders' shields broken by volleys)
  };
  const WEAPON_GUARD = { arc: Math.cos(Math.PI / 4), take: 0.45 }; // a 90° guard that lets 45% through
  // P11-09 (the night run of 5.7.0): a soldier on a ladder is off balance: no guard, and a blow lands harder.
  // P17-18: 3.2 before, when most defenders came out over their own wall; with a real wall 2 is enough.
  const CLIMB = { exposed: 2 };
  // P17-08 (D-P17k): the parry, the hero's skill move. Block raised just before a blow lands turns it aside
  // and leaves the attacker open. All in Debug → Tuning, "Parry".
  const PARRY = {
    window: 0.15, // s: Block raised at most this long before the blow lands…
    rest: 0.4, // …after being down at least this long: timing, not tapping
    open: 0.8, // s the attacker cannot strike, guard or be wary
  };
  {
    const reg = (id, label, help, min, max, step) => CL.tuning?.register(`parry.${id}`, { group: 'Parry', label, unit: 's', help, default: PARRY[id], min, max, step, kind: 'number' });
    reg('window', 'Block raised at most', 'This long before a blow lands, Block turns it aside and opens the attacker.', 0, 1, 0.01);
    reg('rest', 'Block down before it', 'Block must have been down this long, so tapping it gains nothing.', 0, 2, 0.05);
    reg('open', 'The attacker is open for', 'They cannot strike, raise a shield or turn your blow aside.', 0, 3, 0.05);
    CL.tuning?.register('parry.on', { group: 'Parry', label: 'The hero can parry', help: 'Off: Block only blocks, as before P17-08 (to measure or test the other rules alone).', default: true, kind: 'switch' });
  }
  const GUARD_DELAY = { T1: 0.2, T2: 0.13, T3: 0.1 }; // an AI shield's reaction (by tier; by style from P11-10)
  const FEEDBACK = { every: 1.5 }; // the hero's own whiff and out-of-reach words, at most this often (s)
  const INPUT_BUFFER = 0.1; // GDD §6: a press up to 100 ms before recovery ends still swings
  // P12-13: melee targets and accuracy in Debug (each the game's value until changed).
  {
    const reg = (id, label, help, def, min, max, step) => CL.tuning?.register(`melee.${id}`, { group: 'Melee', label, help, default: def, min, max, step, kind: 'number' });
    reg('targetsOrdinary', 'Targets: ordinary weapons', 'How many foes one blow of a sword, axe, mace, spear, pike or lance can strike (an item with its own count keeps it).', 1, 1, 5, 1);
    reg('targetsGreat', 'Targets: great weapons', 'How many foes one blow of a greatsword or greataxe can strike (an item with its own count keeps it).', 2, 1, 5, 1);
    reg('second', 'Second target share', "The share of a blow's damage its second target takes.", MELEE.second, 0, 1, 0.05);
    reg('third', 'Third target share', "The share of a blow's damage its third target takes.", MELEE.third, 0, 1, 0.05);
    reg('secondAim', 'Later targets: chance ×', "A second or third target is struck at this share of the first one's chance.", MELEE.secondAim, 0, 1, 0.05);
    for (const k of ['T1', 'T2', 'T3']) reg(`aim${k}`, `Blows landing: ${k} soldiers`, `The chance a ${k} soldier's blow lands on the foe it reaches (before the weapon's own part).`, MELEE.aim[k], 0.2, 1, 0.01);
    reg('aimHero', 'Blows landing: the hero at rank 0', "The hero's chance before the weapon skill's part (Ranks: Blows landing).", MELEE.aim.hero, 0.2, 1, 0.01);
    CL.tuning?.register('melee.accuracy', { group: 'Melee', label: 'Blows can miss', help: 'Off: every blow that reaches its foe lands, as before 6.13.0 (to measure the rest alone).', default: true, kind: 'switch' });
    // P12-25: a blow's damage can vary by up to this share either way (0: every blow the same, as before).
    // P12-25: the fortune of the day: each side's blows and shots, the whole battle, times one draw between
    // 1 − this and 1 + this (0: no draw, as before). Not in a duel or a tournament bout.
    reg('fortune', 'Fortune of the day', "Each side's blows, the whole battle, do their damage times one draw between 1 − this and 1 + this.", 0, 0, 0.6, 0.05);
    reg('spread', 'Blows vary by', "Each blow and shot does its damage times a draw between 1 − this and 1 + this.", 0, 0, 0.8, 0.05);
  }
  const tun = (id, fallback) => CL.tuning?.get(id) ?? fallback;
  // P12-02 (D-P12c): the old limits by role on your side's starting deployment, now only a legacy debug switch.
  const DEPLOY_CAP = { infantry: 12, archer: 8, cavalry: 6 };
  CL.tuning?.register('battle.roleDeployLimits', {
    group: 'Battle',
    label: 'Role deployment limits',
    help: 'Your side starts with at most 12 foot, 8 archers and 6 horse for each 40 of battle size; the rest wait in reserve (as before 6.2.0).',
    default: false,
    kind: 'switch',
    legacy: true,
  });
  const roleLimits = () => CL.tuning?.get('battle.roleDeployLimits') === true;
  // GDD §7: cavalry accelerate toward a target, pass through, and turn for another run.
  // P11-08 (docs/PHASE-11-PLAN.md §10.7): the hero in the saddle. A horse's pace, gallop and turning are
  // its own (data/items.js `mount`); Riding turns and gathers it faster and eases a weapon's or a bow's
  // penalty from the saddle; half of each blow that lands on a mounted hero falls on the horse.
  const SADDLE = { penalty: 0.2, bowDraw: 1.2, horseShare: 0.5, slowest: 0.25, unhorsed: 0.6, lanceStill: 0.15, reared: 0.5, braceWound: 2 };
  const CAVALRY = {
    rampSeconds: 0.8, // from half to full speed while charging straight
    chargeBonus: 1.2, // GDD §6 AttackModifier for a simple cavalry charge (AI only)
    chargeMomentum: 0.6, // momentum needed for the bonus
    passDistance: 22, // this close, the rider rides on through
    overrunSeconds: 0.6, // how long they keep going before wheeling round
    followRange: 180, // on Follow, engage enemies this close
    holdRange: 160, // on Hold, engage enemies this close
    followGap: 80, // otherwise stay this near the hero
  };
  /**
   * GDD §6 scaling: at most `activeCap` units fight at once (hero, companion, soldiers and enemies
   * together). Each side's share is fixed when the battle starts; the rest wait in reserve and step in
   * as others fall, a stack at a time. The cap is a device setting, 20 to 200 in steps of 10 (P9-B1,
   * D-P9a; 20 / 30 / 40 before 3.1.0, up to 150 in 3.1.0). `base` is the size the battle's numbers were tuned at: above it,
   * the deployment grows with the size (`scaleOf`).
   */
  const BATTLE = { activeCap: 40, capChoices: Array.from({ length: 19 }, (_, i) => 20 + i * 10), base: 40, stack: 3, minEnemies: 6, minShare: 10, stall: 45 }; // stall: seconds without a blow (V2-T2)
  // P9-B2: in a shared battle, reserves come in groups that grow with the size (3 at 40, 8 at 200), and
  // say so at most every few seconds a side.
  const RESERVES = { groupPer: 25, noteEvery: 6, behind: 150 };
  /** How many reserves step in at once. */
  const stackOf = (g) => (g?.share ? Math.max(BATTLE.stack, Math.round(BATTLE.activeCap / RESERVES.groupPer)) : BATTLE.stack);

  /**
   * P9-B2 (D-P9c, as in Mount & Blade): each side's places on the field are its share of all the
   * fighters. If everyone fits, everyone fights; otherwise each side gets the size in proportion to its
   * numbers (300 against 200 at 100: 60 and 40), never fewer than 10 (or all of a smaller side).
   * @param {number} size @param {number} mine @param {number} theirs
   * @returns {{ allies: number, enemies: number }}
   */
  function shareOf(size, mine, theirs) {
    if (mine + theirs <= size) return { allies: mine, enemies: theirs };
    const least = (n) => Math.min(n, BATTLE.minShare);
    const a = Math.max(least(mine), Math.min(size - least(theirs), Math.round((size * mine) / (mine + theirs))));
    return { allies: a, enemies: size - a };
  }

  /**
   * Both sides' numbers for a shared battle about to start from the campaign (the Prepare screen's
   * line): yours are the hero, the companions who are fit and the healthy soldiers.
   * @param {any} enc @returns {{ mine: number, theirs: number, allies: number, enemies: number }}
   */
  function fieldShare(enc) {
    const withMara = (CL.companion.fit() ? 1 : 0) + CL.retinue.fighters(CL.campaign).length;
    const mine = 1 + withMara + CL.party.healthySoldiers().length;
    const theirs = (enc.waves || []).reduce((n, w) => n + Object.values(w).reduce((a, b) => a + b, 0), 0);
    return { mine, theirs, ...shareOf(BATTLE.activeCap, mine, theirs) };
  }
  /** How much bigger than the tuned size this battle is: 1 up to 40, 5 at 200. */
  const scaleOf = () => Math.max(1, BATTLE.activeCap / BATTLE.base);
  const ARMY = { from: 20 }; // P9-B4: an enemy of more than this plans as an army (enemyPlan)
  /** The legacy limit (P12-02: only with Role deployment limits on): how many of a role may stand on the field at the start. @param {string} role */
  const deployCap = (role) => Math.round(DEPLOY_CAP[role] * scaleOf());
  const DEFAULT_ENCOUNTER = 'captains_trial';
  const GUARD_SPEED = 0.65;
  const USE_AIM = { on: true }; // P11-13: soldiers' blows aimed at their foe (off: the four facings, for measuring)
  const MAX_DT = 0.05;

  // AI distances (px). goal = stopping distance from destination.
  const AI = {
    archer: { chase: 145, followGoal: 98, followEngage: 205, followFight: 143, holdEngage: 218, holdFight: 150 },
    melee: { chase: 38, followGoal: 62, followEngage: 75, followFight: 37, holdEngage: 85, holdFight: 37 },
  };

  // B-01: how the enemy fights. Its foot keeps a loose line until close instead of streaming in one by
  // one (a soldier this far ahead of the rest's middle, and not yet near its target, slows to wait),
  // unless it already has the numbers (then it just swarms: the line made such fights hopeless); and
  // it picks on the exposed: archers, the badly wounded, a hero standing alone.
  // P9-B2: a band on the map now fights as one army, not in waves of 8, which made B-01's line too
  // strong in equal fights (10 against 10: fought 35% against odds of 79%) and its swarm too weak when
  // the enemy had the numbers. The line is looser and always kept: scripts/parity.js 5–15 points over again.
  const ENEMY = {
    lineSlack: 175, // px a soldier may run ahead of the line before waiting for it (55 before 3.2.0)
    lineEngage: 150, // px from its target: from here on it closes at full speed
    lineWait: 0.3, // its speed while waiting for the line
    lineOutnumber: Number.POSITIVE_INFINITY, // no line once the enemy outnumbers the company by more than this (1.25 before 3.2.0: now always a line)
    preferRange: 90, // px: an exposed target this much further than the nearest is still chosen
    prefer: { archer: 60, wounded: 45, heroAlone: 75 }, // how much further each is worth going
    woundedAt: 0.5, // hp share below which a soldier counts as wounded
    aloneRadius: 110, // px: a hero with no soldier of theirs this close is alone
    use: { line: true, target: true }, // for measuring each on its own (scripts/parity.js)
  };

  const game = () => CL.game;
  // The wagon of an escort ambush (P7-11, js/objective.js) is one more thing for the enemy to go for.
  // P16-04: the company's side is one list, built again when it changes (someone joins, the wagon burns, a new
  // step), not copied for every enemy that looks. A changed list is a new one, so a search under way keeps its own.
  const side = { hero: null, allies: null, n: 0, wagon: null, all: [] };
  function opponentsOf(u) {
    const g = game();
    if (u.team !== 'enemy') return g.enemies;
    const wagon = g.wagon?.alive ? g.wagon : null;
    if (side.allies !== g.allies || side.n !== g.allies.length || side.hero !== g.hero || side.wagon !== wagon) {
      side.hero = g.hero;
      side.allies = g.allies;
      side.n = g.allies.length;
      side.wagon = wagon;
      side.all = wagon ? [g.hero, ...g.allies, wagon] : [g.hero, ...g.allies];
    }
    return side.all;
  }
  /**
   * The nearest living one of a list (the first of equals, as a stable sort would give). One pass, no
   * sort: with 150 fighters the sort was a quarter of the battle's cost (P9-B1).
   */
  function nearestAlive(u, list) {
    let best;
    let bd = Number.POSITIVE_INFINITY;
    for (const v of list) {
      if (!v?.alive) continue;
      const d = (v.x - u.x) ** 2 + (v.y - u.y) ** 2;
      if (d < bd) [best, bd] = [v, d];
    }
    return best;
  }
  // Start a swing just inside reach; archers loose at their troop range.
  // An archer on high ground shoots further (P7-11, js/formations.js).
  const fireRange = (u) => (u.ranged ? CL.formations.rangeOf(u) : P.strikeRange(u));

  /** GDD §6: Damage = max(1, round(Raw × 100 / (100 + 4 × Armor))). */
  /** Battle sounds: the hero's own are loudest, everyone else's quieter (js/audio.js rate-limits them). */
  const sound = (name, ...units) => CL.audio?.play(name, units.some((u) => u?.role === 'hero') ? 1 : 0.4);

  /** P11-06: `pierce`, the share of the armour a blow ignores (a mace, a crossbow's bolt). */
  function mitigate(raw, armor, pierce = 0) {
    return Math.max(1, Math.round((raw * 100) / (100 + 4 * (armor || 0) * (1 - pierce))));
  }

  /** Deploy the hero plus healthy roster soldiers and start the encounter's first wave. */
  /** Start a battle from an encounter id (data/encounters.js) or a ready-made definition (a band). */
  /**
   * @param {any} [encounter] an encounter id or a ready-made definition
   * @param {{ plan?: any }} [opts] plan: a battle setup from the preparation screen (js/prep.js, V2-07)
   */
  function startBattle(encounter = DEFAULT_ENCOUNTER, opts = {}) {
    const g = game();
    const enc = typeof encounter === 'string' ? CL.content.encounter(encounter) : encounter;
    g.encounter = enc.id;
    g.encounterDef = enc;
    g.lairDefence = Boolean(g.siteId); // B-01: a band fighting for its own lair is steadier
    g.battleId = CL.campaign.battles + 1;
    g.drill = null; // P17-08: the lesson on the green (js/drill.js), set as it starts
    if (!enc.practice && !enc.duel && !enc.drill) CL.encounter.beginIfClosed(); // a failed retreat keeps its encounter; a fresh battle starts one
    g.totalWaves = enc.waves.length;
    g.mode = 'battle';
    CL.audio?.onMode('battle'); // battles don't start through ui.changeMode, so tell the music here
    g.paused = false;
    g.t = 0;
    g.wave = 0;
    g.kills = 0;
    g.heroFelled = 0; // P12-23: the troop power of the foes the hero felled (their personal XP)
    g.lastBlowAt = 0;
    g.heroDownNote = false;
    Object.assign(g, { parryFrom: null, blockDownAt: null, blockWasHeld: false }); // P17-08: its times are this battle's
    g.helpKills = 0; // enemies cut down by parties that rode in to help (V2-09): theirs, not yours
    delete g.prepPlan; // set again by the preparation screen's plan, if any (V2-07)
    // P13-03: the opening's first fight teaches its steps one by one (js/tips.js steps).
    g.fightSteps = enc.tutorial && CL.story.guideLevel() === 'full' ? { steps: (enc.tutorial.steps || []).filter((k) => !CL.story.state(CL.campaign).guide.done.includes(k)), wait: Boolean(enc.tutorial.wait), shown: {}, done: {}, passed: {}, given: {}, title: CL.story.format('{Cast:witness}') } : CL.firstWeek?.lesson(enc) ?? null; // P17-10: later, one order from the overview
    CL.report?.begin(g); // P11-15: the battle report's tally (it only counts)
    Object.assign(g, { routed: 0, allyRouted: 0, morale: {}, moraleState: {}, moraleIn: 0, routEvents: [], rallyReadyAt: 0, concededNote: false });
    g.allies = [];
    g.enemies = [];
    g.arrows = [];
    g.effects = [];
    g.attackQueuedAt = null;
    g.frameTally = { frames: 0, ms: 0 }; // this device's frame rate in this battle (js/main.js; P9-B1's slow offer)
    g.allyReserve = [];
    g.enemyReserve = [];
    g.share = Boolean(enc.share) && !enc.practice && !enc.duel; // P9-B2: one army a side, sharing the field
    const fortune = enc.duel || enc.practice ? 0 : tun('melee.fortune', 0);
    g.fortune = fortune > 0 ? { ally: 1 + fortune * (2 * Math.random() - 1), enemy: 1 + fortune * (2 * Math.random() - 1) } : null; // P12-25
    g.reserveNoteAt = {};
    // A practice battle (the debug panel's stress test) brings its own soldiers and changes nothing.
    g.practice = Array.isArray(enc.practice) ? { started: performance.now(), frames: 0, sim: 0, draw: 0, worst: 0, peak: 0, frameList: [], simList: [], drawList: [], cache: CL.gfx?.cacheStats?.() ?? null } : null;
    // A tournament bout (P7-09): the hero alone, in the loaner kit, against one fighter; its result goes
    // to the bracket (js/tourney.js), never the encounter commit path.
    g.duel = enc.duel ? { opponent: { ...enc.duel.opponent }, kit: { ...enc.duel.kit } } : null;
    g.contest = null; // P11-19: an archery contest's round (js/tourney.js beginContest)
    g.group = 'infantry';
    g.orders = CL.divisions.startOrders(); // per division (P9-B4): its role's to start with
    Object.assign(g, { formations: {}, facings: {}, captains: {}, timed: [] }); // P9-B4: each division's formation, facing and captain; layer 4's timed orders
    // A ready-made arena (the debug camera test, PROTO-A) or a battle map from the content.
    g.battleMap = CL.arena.forEncounter(enc); // P15-02: a ready map, the land's field, or the named one
    g.place = CL.arena.describe(enc, g.battleMap); // P15-05: where it is, in words (the report names it)
    g.formation = 'loose'; // the infantry's formation (P7-11): the battle setup or Orders may change it
    g.wagonLost = false;
    CL.objective.begin(g, enc); // an escort ambush's wagon (P7-11), before the company forms up round it
    CL.assault?.begin(g, enc); // a siege's assault (P8-06b): the gate, the ram, the courtyard
    const anchor = g.battleMap.spawn.hero;
    g.hero = makeUnit(anchor.x, anchor.y, 'ally', 'hero');
    // HP, damage, armour, shield and weapon from the character (and the kit worn): the hero's profile (P11-01).
    // P11-02: in the loadout you prefer if it can be used here, else the other (said, never silent).
    const kit = g.duel ? g.duel.kit : CL.campaign?.equipment;
    const lo = CL.gear.battleLoadout(CL.campaign, kit, { loaner: Boolean(g.duel) });
    const heroProfile = P.resolve({ hero: CL.campaign, equipment: CL.gear.kitFor(CL.campaign, kit, lo.which), carried: kit }); // P11-06: the whole kit is carried
    P.apply(g.hero, heroProfile);
    g.hero.canBlock = heroProfile.canBlock;
    g.hero.guardKind = heroProfile.guardKind; // P11-05: a shield, a weapon guard or none
    // P11-08: in the saddle when the horse can fight, the field allows it, the weapon can be used from it
    // and you chose to ride; said when you can't.
    const rides = CL.gear.rideState(CL.campaign, kit, lo.which, g.battleMap);
    if (rides.ride) mountHero(g.hero, kit.horse, rides.mount);
    else if (rides.reason) CL.ui.message(rides.reason);
    CL.gear.begin(g, CL.campaign, kit, lo.which);
    if (lo.message) CL.ui.message(lo.message);
    g.hero.face = 'right';
    // Units start with a random cooldown so the AI's first blows are staggered; the player's hero must
    // be ready at once, or an Attack pressed in the first moments outlasts the 100 ms input buffer and
    // is lost (found by the W-00 browser tests). The random draw is kept, so seeded battles are unchanged.
    g.hero.attackCooldown = 0;
    // Share the field: the enemies get room for their biggest wave (up to half the cap), the
    // company the rest. Soldiers beyond their formation slots or that share wait in reserve.
    const alone = Boolean(g.practice || g.duel); // nobody of the company's own comes along
    const soldiers = g.practice ? enc.practice.map((troop) => ({ troop, id: null })) : g.duel ? [] : CL.party.healthySoldiers();
    const retinue = alone ? [] : CL.retinue.fighters(CL.campaign); // the other companions (P7-06)
    const withMara = (!alone && CL.companion.fit() ? 1 : 0) + retinue.length;
    const biggestWave = Math.max(...enc.waves.map((w) => Object.values(w).reduce((a, b) => a + b, 0)));
    // P8-06b: defending a fort, its garrison fights beside you, for itself (most of it; the rest hold the other
    // walls). P9-B5: it counts on your side of the shared field, and what doesn't fit waits in reserve.
    const guard = g.siege?.side === 'defend' && enc.garrison ? CL.assault.mixed(CL.assault.onThisWall(CL.autoresolve.expand(enc.garrison), 'defend'), (x) => x) : [];
    if (g.share) {
      // P9-B2: the field shared by the armies' numbers (both sides feed in reserves to keep their share).
      const mine = 1 + withMara + soldiers.length + guard.length;
      const s = shareOf(BATTLE.activeCap, mine, biggestWave);
      if (g.siege?.side === 'defend') s.allies = CL.assault.wallShare(BATTLE.activeCap, mine, biggestWave, s.allies); // P17-18
      g.allyCap = Math.max(1 + withMara, s.allies);
      g.enemyCap = Math.max(1, BATTLE.activeCap - g.allyCap);
    } else {
      // A fixed encounter's waves: the enemies get room for their biggest wave (up to half the cap), the company the rest.
      const enemyShare = Math.max(Math.min(biggestWave, Math.floor(BATTLE.activeCap / 2)), BATTLE.minEnemies);
      g.allyCap = Math.max(1 + withMara, Math.min(1 + withMara + soldiers.length, BATTLE.activeCap - enemyShare));
      g.enemyCap = BATTLE.activeCap - g.allyCap;
    }
    const divs = CL.divisions.plan(alone ? null : CL.campaign, soldiers); // P9-B4: each soldier's division
    const divOf = (s) => divs.get(s.id ?? `#${soldiers.indexOf(s)}`);
    // P12-02 (D-P12c): your side's places are filled from every soldier, whatever the role; the rest wait in
    // reserve. The old limits by role only with the legacy switch on.
    const legacy = roleLimits();
    const room = Math.max(0, g.allyCap - 1 - withMara);
    const forming = { infantry: 0, archer: 0, cavalry: 0 }; // how many of each role form up at the start
    const placing = [];
    for (const s of g.siege || (g.share && soldiers.length > room) ? CL.assault.mixed(soldiers, (x) => x.troop, !g.siege) : soldiers) { // P17-18: archers among those who fit; P17-19: in the field too
      const role = CL.content.troop(s.troop).role;
      if (!(role in forming)) continue;
      if (placing.length >= room || (legacy && forming[role] >= deployCap(role))) {
        g.allyReserve.push({ troop: s.troop, soldierId: s.id, div: divOf(s) });
        continue;
      }
      forming[role]++;
      placing.push(s);
    }
    // The blocks are as big as those placed (legacy: as the role's limit). One no bigger than before 3.1.0 forms up as it always did.
    if (legacy) for (const role of Object.keys(forming)) forming[role] = Math.min(soldiers.filter((s) => CL.content.troop(s.troop).role === role).length, deployCap(role));
    const blocks = legacy ? { infantry: deployCap('infantry'), archer: deployCap('archer'), cavalry: deployCap('cavalry') } : forming;
    const placed = { infantry: 0, archer: 0, cavalry: 0 };
    for (const s of placing) {
      const role = CL.content.troop(s.troop).role;
      const big = forming[role] > DEPLOY_CAP[role];
      let [x, y] = startSpot(anchor, role, placed[role]++, big, blocks);
      if (big) {
        // A big company on a small field: kept inside it (separation spreads any crowd).
        const b = g.battleMap.bounds || CL.units.BOUNDS;
        [x, y] = [Math.max(b.minX, Math.min(b.maxX, x)), Math.max(b.minY, Math.min(b.maxY, y))];
      }
      const u = CL.units.afoot(CL.traits.apply(CL.blacksmith.applyKit(makeUnit(x, y, 'ally', s.troop, s.id), s), s)); // fine kit (P7-03), trait (P7-07); P11-18: on foot on the walls
      u.div = divOf(s);
      CL.units.resolveObstacles(u); // form up around trees and walls
      g.allies.push(u);
    }
    // The companion fights beside the hero (GDD §10), with the infantry's orders.
    if (!alone && CL.companion.fit()) {
      const m = CL.companion.get();
      const u = makeUnit(anchor.x - 40, anchor.y + 34, 'ally', 'mercenary');
      P.apply(u, P.resolve({ companion: CL.content.table('companions')[m.id], equipment: m.equipment }));
      Object.assign(u, { companion: m.id, role: 'infantry', div: 'infantry' });
      CL.units.resolveObstacles(u);
      g.allies.push(u);
    }
    retinue.forEach((m, i) => {
      const u = makeUnit(anchor.x - 40 - (i + 1) * 30, anchor.y + 34 + ((i % 2) * 2 - 1) * 26, 'ally', 'mercenary');
      P.apply(u, P.resolve({ companion: CL.content.table('companions')[m.id], equipment: m.equipment }));
      Object.assign(u, { companion: m.id, role: 'infantry', div: 'infantry' });
      CL.units.resolveObstacles(u);
      g.allies.push(u);
    });
    for (const a of g.allies) {
      a.holdX = a.x;
      a.holdY = a.y;
    }
    if (opts.plan && !alone) CL.prep.place(g, opts.plan); // the chosen setup (V2-07)
    if (guard.length) {
      const w = g.battleMap.wall;
      const room = Math.max(0, Math.min(Math.min(g.allyCap ?? BATTLE.activeCap, BATTLE.activeCap) - g.allies.length - 1, roomOf(g)));
      guard.slice(0, room).forEach((troopId, i) => {
        const u = CL.units.afoot(makeUnit(w.centre - w.outside * (50 + (i % 3) * 30), w.gaps[0].y + ((i * 47) % (g.battleMap.height - 200)), 'ally', troopId));
        u.outside = true;
        CL.units.resolveObstacles(u);
        g.allies.push(u);
      });
      for (const troop of guard.slice(room)) g.allyReserve.push({ troop, soldierId: null, garrison: true });
    }
    if (g.practice && g.siege?.side === 'attack') for (const div of Object.keys(g.orders)) g.orders[div] = 'charge'; // P17-18: a practice assault opens as the campaign's does (js/prep.js)
    spawnWave();
    enemyPlan(g); // P9-B4: the enemy's own plan (layer 1, and layer 3's placement), in a battle with an army
    CL.clash.begin(g); // P17-07: a small fight starts closer, and has a pace of its own
    // P8-01: a lord fights in person, at the head of the first wave: their realm's best foot soldier, stronger, with their name.
    const lead = enc.leader && !g.duel ? g.enemies.find((u) => u.troop === enc.leader.troop) || g.enemies[0] : null;
    if (lead) {
      P.apply(lead, P.resolve({ troop: lead.troop }, { leader: enc.leader }), ['hp', 'maxhp', 'damage', 'armor']); // a lord's profile: their troop's, stronger, in the best kit (P11-11)
      if (enc.leader.style) lead.styleId = enc.leader.style; // P11-11: a lord fights as a veteran
      Object.assign(lead, { named: enc.leader.name, house: enc.leader.house || null });
    }
    if (g.wagon) CL.ui.message('Keep the Reavers off the wagon: if it burns, the caravan is lost');
    CL.assault?.announce(g); // the walls (P8-06b)
    if (g.duel) {
      const f = g.enemies[0];
      P.apply(f, P.resolve({ troop: f.troop }, { duel: g.duel.opponent }), ['hp', 'maxhp', 'damage', 'armor']); // the round's fighter (js/tourney.js)
      f.duelist = g.duel.opponent.name;
      if (g.duel.opponent.style) f.styleId = g.duel.opponent.style; // P11-10: the bout's style (a rival keeps theirs)
    }
    if (enc.drill) g.joining = [];
    else CL.reinforce.begin(g); // nearby parties that will join, and when (V2-09)
    CL.drill?.begin(g); // P17-08: the first fight's men wait for your order
    Object.assign(g, { overview: false, cameraFocus: null, scanIn: 0 });
    CL.camera.snap(g); // one-screen maps keep the camera at 0,0
    CL.tactics.scan(g, 0); // what the company can see from the start
    CL.ui.hideBattleOverlays();
    CL.diag.log('info', 'Battle begun', { encounter: enc.id, battleId: g.battleId, deployed: placed, reserve: g.allyReserve.length, cap: BATTLE.activeCap });
  }

  /**
   * Where the i-th soldier of a role forms up when the battle starts (before any setup moves them):
   * infantry ahead, archers behind and below, cavalry on the left wing. A block no bigger than before
   * 3.1.0 (DEPLOY_CAP) forms up as it always did; a bigger one (`big`, P9-B1) is wider, so a big
   * company forms a line rather than a long column. P12-02: a block's files from the number in it (`blocks`).
   * @param {{ x: number, y: number }} anchor @param {string} role @param {number} i @param {boolean} big
   * @param {Record<string, number>} blocks how many form up in each role's block
   */
  function startSpot(anchor, role, i, big, blocks) {
    if (!big) {
      if (role === 'infantry') return [anchor.x - 95 + (i % 3) * 42, anchor.y - 85 + Math.floor(i / 3) * 47];
      if (role === 'archer') return [anchor.x - 166 + (i % 3) * 40, anchor.y + 58 + Math.floor(i / 3) * 44];
      return [anchor.x - 210 + (i % 2) * 52, anchor.y - 120 + Math.floor(i / 2) * 56];
    }
    // Ranks run front to back (x), files across (y): the files grow with the block, so ranks stay few.
    const filesOf = (n) => Math.max(3, Math.ceil(Math.sqrt(n * 2)));
    const files = filesOf(blocks[role]);
    const [rank, file] = [Math.floor(i / files), i % files];
    if (role === 'infantry') return [anchor.x - 10 - rank * 42, anchor.y + (file - (files - 1) / 2) * 40];
    if (role === 'archer') return [anchor.x - 230 - rank * 40, anchor.y + (file - (files - 1) / 2) * 38];
    // Cavalry wait on the left wing (up the field, -y), clear of the infantry's line.
    const cols = Math.max(2, Math.ceil(Math.sqrt(blocks[role])));
    const top = ((filesOf(blocks.infantry) - 1) / 2) * 40;
    return [anchor.x - 200 + (i % cols) * 52, anchor.y - top - 70 - Math.floor(i / cols) * 50];
  }

  function spawnWave() {
    const g = game();
    g.wave++;
    const wave = g.encounterDef.waves[g.wave - 1];
    const all = Object.entries(wave).flatMap(([id, n]) => Array(n).fill(id));
    // P12-02: up to the enemy's share, and never past the battle size for both sides together.
    const room = Math.max(0, Math.min(enemyCapOf(g) - aliveCount(g.enemies), roomOf(g)));
    const troops = g.siege || (g.share && all.length > room) ? CL.assault.mixed(all, (x) => x, !g.siege) : all; // P17-19: a fair sample of the army comes on first, at any battle size
    for (const troopId of troops.slice(0, room)) addEnemy(g, troopId);
    g.enemyReserve = troops.slice(room);
    if (g.encounterDef.drill || CL.drill?.wave(g) || (g.encounterDef.tutorial?.wait && g.wave === 1)) return; // P17-08: they say it their own way
    if (g.share) CL.ui.message(`${g.encounterDef.name}: ${troops.length} · ${g.enemies.length} on the field, the rest in reserve`);
    else if (!g.duel) CL.ui.message(`Enemy wave ${g.wave} / ${g.totalWaves}${g.enemyReserve.length ? ` · ${g.enemyReserve.length} more waiting` : ''}`);
    CL.diag.log('info', 'Enemy wave spawned', { wave: g.wave, enemies: wave, reserve: g.enemyReserve.length });
  }

  const enemyCapOf = (g) => g.enemyCap ?? Number.POSITIVE_INFINITY; // older battle states have no cap
  // Those running from the field (V2-08b) no longer hold a place in it: reserves can step in.
  const aliveCount = (list) => list.reduce((n, u) => n + (u.alive && !u.routing ? 1 : 0), 0);
  /**
   * P12-02: everyone active on the field, both sides together (the hero, companions, soldiers, the
   * garrison, those who rode in, enemies): alive and not running. The battle size caps this.
   * @param {any} g
   */
  const activeCount = (g) => (g.hero?.alive && !g.hero.routing ? 1 : 0) + aliveCount(g.allies || []) + aliveCount(g.enemies || []);
  /** How many more the field takes before the battle size is reached. @param {any} g */
  const roomOf = (g) => Math.max(0, BATTLE.activeCap - activeCount(g));

  /** Put an enemy on the field: a troop id (in its spawn area), or { troop, join } for one riding in with a party (V2-09). */
  function addEnemy(g, spec) {
    const troopId = typeof spec === 'string' ? spec : spec.troop;
    const box = (g.wave > 1 && g.battleMap.spawn.door) || g.battleMap.spawn.enemies; // P17-08: the next of them come out of the door
    let [x, y] = [rand(box.x0, box.x1), rand(box.y0, box.y1)];
    for (let tries = 0; tries < 30 && CL.units.blocked(x, y); tries++) [x, y] = [rand(box.x0, box.x1), rand(box.y0, box.y1)];
    const e = CL.units.afoot(makeUnit(x, y, 'enemy', troopId)); // P11-18: no horses on the walls
    CL.units.resolveObstacles(e);
    e.face = g.battleMap.spawn.turned ? 'right' : 'left'; // P17-17: a yard come at from behind
    const j = typeof spec === 'string' ? null : g.joining?.find((x) => x.id === spec.join);
    if (j) CL.reinforce.place(g, j, e);
    CL.objective.onEnemy(g, e, Boolean(j)); // every second one goes for an escort's wagon (P7-11)
    g.enemies.push(e);
    return e;
  }

  function addAlly(g, r) {
    const a = g.battleMap.spawn.hero;
    const u = makeUnit(a.x - 150 + rand(-30, 30), a.y + rand(-90, 90), 'ally', r.troop, r.soldierId);
    if (r.soldierId != null) {
      const s = CL.campaign.roster.find((x) => x.id === r.soldierId);
      CL.traits.apply(CL.blacksmith.applyKit(u, s), s); // fine kit (P7-03), trait (P7-07)
    }
    CL.units.afoot(u); // P11-18: no horses on the walls
    CL.units.resolveObstacles(u);
    u.face = 'right';
    u.holdX = u.x;
    u.holdY = u.y;
    if (r.garrison) u.outside = true; // a fort's garrison (P9-B5) fights for itself, as helpers do
    else if (r.join == null) u.div = r.div || u.role; // their division (P9-B4); helpers who ride in fight for themselves
    const j = r.join != null ? g.joining?.find((x) => x.id === r.join) : null;
    if (j) CL.reinforce.place(g, j, u); // a helper waiting in reserve rides in from its party's side
    g.allies.push(u);
    return u;
  }

  /**
   * Reserves step in as others fall: a stack at a time (or the last few), each side up to its
   * share of the field and never past the battle size for both together (P12-02): a side above its
   * share after a party rode in keeps everyone and receives no one until it falls below.
   * Called every frame; cheap when nothing waits.
   */
  function reinforce(g) {
    const sides = [
      { team: /** @type {'enemy'} */ ('enemy'), reserve: g.enemyReserve, alive: aliveCount(g.enemies), cap: enemyCapOf(g), add: (t) => addEnemy(g, t), who: 'Enemy reserves' },
      { team: /** @type {'ally'} */ ('ally'), reserve: g.allyReserve, alive: (g.hero.alive ? 1 : 0) + aliveCount(g.allies), cap: g.allyCap ?? Number.POSITIVE_INFINITY, add: (r) => addAlly(g, r), who: 'Your reserves' },
    ];
    const stack = stackOf(g);
    for (const s of sides) {
      if (!s.reserve?.length) continue;
      const free = Math.min(s.cap - s.alive, roomOf(g));
      if (free < Math.min(stack, s.reserve.length)) continue;
      const n = Math.min(free, s.reserve.length);
      const entry = g.share ? reserveEntry(g, s.team) : null; // P9-B2: in a group, from behind their own line
      const stepping = s.reserve.splice(0, n);
      stepping.forEach((r, i) => {
        const u = s.add(r);
        if (entry && r?.join == null) formAt(u, entry, i);
      });
      const own = stepping.filter((r) => r?.join == null).length;
      if (own) CL.report?.onArrival(g, s.team, own, 'reserve');
      // A shared battle's reserves come often: a word at most every few seconds a side.
      const quiet = g.share && g.t - (g.reserveNoteAt?.[s.team] ?? -99) < RESERVES.noteEvery;
      if (!quiet) {
        if (g.reserveNoteAt) g.reserveNoteAt[s.team] = g.t;
        CL.ui.message(`${arrivalWords(g, s, stepping, own)}${s.reserve.length ? ` (${s.reserve.length} still waiting)` : ''}`);
      }
      CL.diag.log('info', 'Reinforcements', { side: s.who, joined: n, waiting: s.reserve.length });
    }
  }

  /**
   * P12-02: who stepped in, your own reserve apart from a party that rode in ("Your reserves: 8 step in ·
   * The Grey Company: 4 ride in"). @param {any} g @param {{ team: string, who: string }} s @param {any[]} stepping @param {number} own
   */
  function arrivalWords(g, s, stepping, own) {
    const parts = own ? [`${s.who}: ${own} step in`] : [];
    const byParty = new Map();
    for (const r of stepping) if (r?.join != null) byParty.set(r.join, (byParty.get(r.join) || 0) + 1);
    for (const [id, k] of byParty) {
      const name = g.joining?.find((j) => j.id === id)?.name || 'Their allies';
      parts.push(`${s.team === 'ally' ? 'The' : 'More'} ${name}: ${k} ride in`);
    }
    return parts.join(' · ');
  }

  /**
   * P9-B4: the enemy plans by the same rules as the company's Auto setup (js/prep.js): clearly the weaker
   * by the odds Simulate would state (the company's at 75% or better), it holds its ground and waits;
   * otherwise it comes on, as it always did. Either way it forms up in blocks on its side: foot in front,
   * archers behind, horse on the flanks. Only for an army (more than ARMY.from in it, so big battles have
   * shape on both sides: a band's small fight is as B-01 tuned it) met on the map (P9-B2's shared
   * battles; not an escort's ambush, whose raiders burst from cover); a lair, a story fight, the
   * tournament and the walls keep their own. @param {any} g
   */
  function enemyPlan(g) {
    g.enemyOrders = null;
    g.enemyFootHolds = null;
    g.enemyFormations = null;
    g.enemyHorseWaits = null;
    g.enemyVolley = null;
    if (!g.share || !g.enemies.length || g.wagon || g.siege || g.enemies.length + g.enemyReserve.length <= ARMY.from) return;
    const A = CL.autoresolve;
    const theirs = {};
    for (const e of [...g.enemies, ...g.enemyReserve.map((t) => ({ troop: t.troop || t }))]) theirs[e.troop] = (theirs[e.troop] || 0) + 1;
    const odds = A.planOdds(A.playerTroops(CL.campaign), theirs, A.playerPower(CL.campaign, A.PLAN.hero), A.troopsPower(theirs)); // P12-26: the odds it was tuned on
    const weak = odds >= CL.prep.AUTO.strong;
    g.enemyOrders = { infantry: weak ? 'hold' : 'charge', archer: weak ? 'hold' : 'charge', cavalry: weak ? 'hold' : 'charge' };
    g.enemyFootHolds = weak && g.enemies.some((e) => e.role === 'infantry') ? 'holding' : null; // P12-14: see lineGone
    // P11-14: by the same choices as the company's setups (js/prep.js choose), from what it sees of the
    // company: the weaker holds in a wall (a square against horse); the much stronger comes on in a wedge;
    // between, loose with its horse held on the flank until its archers' first volley.
    const mine = [...g.allies, ...g.allyReserve.map((r) => ({ role: CL.content.troop(r.troop).role }))];
    const horse = mine.length ? mine.filter((u) => u.role === 'cavalry').length / mine.length : 0;
    const setup = weak ? 'defensive' : odds <= CL.prep.AUTO.weak ? 'aggressive' : 'balanced';
    const pick = CL.prep.choose(setup, { horse });
    g.enemyFormations = { infantry: pick.formation };
    g.enemyHorseWaits = pick.cavalryWaits && g.enemies.some((e) => e.role === 'cavalry') ? CL.prep.AUTO.cavalryBy : null;
    if (g.enemyHorseWaits != null) g.enemyOrders.cavalry = 'hold';
    // Blocks on their side (facing the company, -x): foot in front, archers behind, horse on the flanks.
    const box = g.battleMap.spawn.enemies;
    const cx = (box.x0 + box.x1) / 2;
    const cy = (box.y0 + box.y1) / 2;
    const at = { infantry: { x: box.x0 + 30, y: cy }, archer: { x: cx + 60, y: cy }, cavalry: { x: cx, y: box.y0 } };
    for (const role of ['infantry', 'archer', 'cavalry']) {
      const list = g.enemies.filter((e) => e.role === role);
      list.forEach((e, i) => {
        const o = CL.divisions.turn(CL.divisions.shape(g.enemyFormations[role] || 'loose', i, list.length), 'left');
        const flank = role === 'cavalry' && i % 2 ? box.y1 - box.y0 : 0;
        e.x = at[role].x + o.dx;
        e.y = at[role].y + flank + o.dy;
        CL.units.resolveObstacles(e);
        Object.assign(e, { holdX: e.x, holdY: e.y, face: 'left' });
      });
    }
    CL.diag.log('info', 'Enemy plan', { odds: Math.round(odds * 100), orders: g.enemyOrders, formation: g.enemyFormations.infantry });
  }

  /**
   * P9-B2: where a side's reserves come in: behind its own standing line (its rearmost fighter, a little
   * further back toward its own edge), level with its middle, slid along until no opponent is close;
   * with nobody of theirs standing, at their own start. @param {any} g @param {'ally' | 'enemy'} team
   */
  function reserveEntry(g, team) {
    const b = g.battleMap.bounds || CL.units.BOUNDS;
    const own = (team === 'ally' ? [g.hero, ...g.allies.filter((a) => !a.outside)] : g.enemies).filter((u) => u?.alive && !u.routing);
    const foes = (team === 'ally' ? g.enemies : [g.hero, ...g.allies]).filter((u) => u?.alive);
    const back = team === 'ally' ? -1 : 1;
    let x;
    let y;
    if (own.length) {
      x = team === 'ally' ? Math.min(...own.map((u) => u.x)) - RESERVES.behind : Math.max(...own.map((u) => u.x)) + RESERVES.behind;
      y = own.reduce((n, u) => n + u.y, 0) / own.length;
    } else if (team === 'ally') [x, y] = [g.battleMap.spawn.hero.x - RESERVES.behind, g.battleMap.spawn.hero.y];
    else {
      const box = g.battleMap.spawn.enemies;
      [x, y] = [box.x1, (box.y0 + box.y1) / 2];
    }
    const inset = 40;
    x = Math.max(b.minX + inset, Math.min(b.maxX - inset, x));
    for (let i = 0; i < 12; i++) {
      const yy = Math.max(b.minY + inset, Math.min(b.maxY - inset, y + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 80));
      if (!foes.some((u) => Math.hypot(u.x - x, u.y - yy) < 120)) return { x, y: yy, back };
    }
    return { x, y: Math.max(b.minY + inset, Math.min(b.maxY - inset, y)), back };
  }

  /** Put the i-th of an incoming group in its place: files of five across, ranks going back. */
  function formAt(u, entry, i) {
    u.x = entry.x + entry.back * Math.floor(i / 5) * 30;
    u.y = entry.y + ((i % 5) - 2) * 30;
    CL.units.resolveObstacles(u);
    u.face = entry.back < 0 ? 'right' : 'left';
    u.holdX = u.x;
    u.holdY = u.y;
  }

  /**
   * Apply raw damage, reduced by the target's armor. A guarding target absorbs it entirely
   * when the source is inside its 120° shield arc (GDD §6); hits from behind or the flanks land.
   * Returns 'blocked' | 'hit' | 'down' | null.
   */
  /** P11-05: a fighter's guard: 'shield', 'weapon' (two-handed and spears with no shield) or 'none'. */
  const guardOf = (u) => u.guardKind || P.of(u)?.guardKind || (u.canBlock ? 'shield' : 'none');
  /** A raised shield's cover: 120°, wider either side by the Shield skill's degrees (P12-09). */
  const blockArc = (u) => (P.of(u)?.shieldArc ? Math.cos(Math.PI / 3 + (P.of(u).shieldArc * Math.PI) / 180) : ARC.block);
  /** Is a fighter's guard broken (the shield down for a moment)? */
  const broken = (u) => (u.guardBrokenUntil ?? -1) > game().t;
  /** The hero's own words in a fight (whiff, out of reach, blocked …), at most once in a while each. */
  function feedback(kind, text) {
    const g = game();
    g.feedbackAt = g.feedbackAt || {};
    if (g.t - (g.feedbackAt[kind] ?? -99) < FEEDBACK.every) return;
    g.feedbackAt[kind] = g.t;
    CL.ui.message(text);
  }

  /**
   * P11-05: a blocked blow presses the shield by its weapon's `shieldPressure`; at the shield's capacity
   * (more with the Shield skill) the guard breaks: the shield goes down for a moment and any windup is
   * lost. The pressure drains while the shield is down (`tickTimers`).
   */
  function press(u, source, shot = false) {
    const g = game();
    const skill = 1 + (P.of(u)?.shieldHold || 0);
    const amount = shot ? SHIELD.shot : (P.of(source)?.shieldPressure ?? 1);
    // P11-13: in a shield wall the shields beside take part of it (a wall holds longer than one shield).
    u.press = (u.press || 0) + amount * CL.formations.sharePressure(g, u, amount, SHIELD.capacity * skill);
    if (u.press < SHIELD.capacity * skill) return false;
    u.press = 0;
    u.guard = false;
    u.guardBrokenUntil = g.t + SHIELD.broken;
    if (swingPhase(u) === 'windup') u.swing = null;
    sound('guardBreak', u, source);
    g.effects.push({ x: u.x, y: u.y - 17, t: 0.45, color: '#f6daa6', kind: 'break' });
    if (u.role === 'hero') feedback('broken', 'Your guard is broken!');
    else if (source?.role === 'hero') {
      feedback('break', 'You broke their guard');
      g.brokeGuard = true; // the tip about shield pressure (data/help.js)
    }
    return true;
  }

  /**
   * P11-05: a blow that lands during the target's windup interrupts it when its `stagger` beats the
   * target's `poise`; then the target is immune for a while (no stunlock). A blow during the target's
   * own active window doesn't (both land).
   */
  function stagger(target, source) {
    const g = game();
    if (!source || !target.alive || swingPhase(target) !== 'windup') return false;
    if ((target.staggerUntil ?? -1) > g.t) return false;
    if ((P.of(source)?.stagger ?? 1) <= (P.of(target)?.poise ?? 1)) return false;
    target.swing = null;
    target.attackCooldown = Math.max(target.attackCooldown, STAGGER.sway);
    target.staggeredAt = g.t;
    target.staggerUntil = g.t + STAGGER.immune;
    CL.report?.onStagger(g, target, source);
    sound('stagger', target, source);
    g.effects.push({ x: target.x, y: target.y - 26, t: 0.35, color: '#efe4c4', kind: 'stagger' });
    if (target.role === 'hero') feedback('staggered', 'Interrupted!');
    else if (source.role === 'hero') feedback('stagger', 'You staggered them');
    return true;
  }

  /** P11-05: the push of a landed blow, halving on each repeat inside a window (no knockback chains). */
  function knock(target, source) {
    const g = game();
    const k = target.knock && g.t - target.knock.at < KNOCK.window ? target.knock : { n: 0, at: g.t };
    const d = (P.of(source)?.knockback ?? KNOCKBACK) * KNOCK.shrink ** k.n;
    target.knock = { n: k.n + 1, at: g.t };
    if (d > 0.5) push(target, source.x, source.y, d);
  }

  /** A blow (or a shot) at a target: its outcome, told to the battle report (P11-15), which only counts it. */
  function hit(target, raw, source, shot = false) {
    const before = target?.hp ?? 0;
    const result = strike(target, raw, source, shot);
    CL.report?.onHit(game(), target, source, result, shot, Math.max(0, before - (target?.hp ?? before)));
    return result;
  }

  /** P17-08: does the hero's Block, raised just now, turn this blow aside? */
  const parries = (g, target, source) => target === g.hero && tun('parry.on', true) && CL.settings?.get?.('timedParry') !== false &&
    g.t - (g.parryFrom ?? -99) <= tun('parry.window', PARRY.window) && inArc(target, source, ARC.block);

  /**
   * P17-08: the blow is turned aside and the attacker is open: no strike, no shield and no turning a blow
   * aside for a moment (as with a broken guard). A rider's horse carries them on, so they are not opened.
   * One press parries one blow.
   */
  function parry(g, target, source) {
    g.parryFrom = null;
    if (g.report?.hero) g.report.hero.parries = (g.report.hero.parries || 0) + 1;
    sound('block', target, source);
    g.effects.push({ x: target.x, y: target.y - 17, t: 0.3, color: '#f6daa6', kind: 'block' });
    if (source.mounted) feedback('parry', 'Parried!');
    else {
      const open = tun('parry.open', PARRY.open);
      source.swing = null;
      source.guard = false;
      source.guardBrokenUntil = Math.max(source.guardBrokenUntil ?? -1, g.t + open);
      source.attackCooldown = Math.max(source.attackCooldown, open);
      source.restUntil = g.t; // he stands where he is, instead of stepping out of reach
      feedback('parry', 'Parried! Strike now');
    }
    return 'blocked';
  }

  function strike(target, raw, source, shot = false) {
    const g = game();
    if (!target.alive) return null;
    if (target === g.hero && g.godMode) return 'blocked'; // debug panel
    if (target.contestTarget) return CL.tourney.onTarget(g, target, source, shot); // P11-19: scored, never hurt
    const climbing = Boolean(CL.assault?.climbing?.(g, target));
    if (climbing) raw *= tun('siege.exposed', CLIMB.exposed);
    const guard = target.guard && !climbing ? guardOf(target) : 'none';
    if (!shot && source && guard !== 'none' && parries(g, target, source)) return parry(g, target, source);
    if (g.drill) return CL.drill.blow(g, target, source, guard !== 'none' && Boolean(source) && inArc(target, source, guard === 'shield' ? blockArc(target) : WEAPON_GUARD.arc));
    if (guard === 'shield' && source && inArc(target, source, blockArc(target))) {
      sound('block', target, source);
      g.effects.push({ x: target.x, y: target.y - 17, t: 0.2, color: '#f6daa6', kind: 'block' });
      if (source.role === 'hero' && !shot) feedback('blocked', 'Blocked');
      press(target, source, shot);
      return 'blocked';
    }
    // Shield cover (V2-08a, owner idea): a raised shield beside the target, on its shield side, takes a
    // frontal blow meant for it.
    const cover = !target.guard && source ? CL.groups.coverFor(target, source, target.team === 'ally' ? [g.hero, ...g.allies] : g.enemies) : null;
    if (cover) {
      sound('block', cover, source);
      g.effects.push({ x: cover.x, y: cover.y - 17, t: 0.2, color: '#f6daa6', kind: 'block' });
      press(cover, source, shot);
      return 'blocked';
    }
    // P11-05: a weapon guard takes part of a frontal blow, in a narrower arc, and isn't interrupted.
    const parried = guard === 'weapon' && source && inArc(target, source, WEAPON_GUARD.arc);
    if (parried) {
      raw *= WEAPON_GUARD.take;
      g.effects.push({ x: target.x, y: target.y - 17, t: 0.15, color: '#e8eef2', kind: 'block' });
    }
    if (g.practice && g.practice.firstHit == null) g.practice.firstHit = g.t; // camera test: time to contact
    // P11-13: a blow from a formed division's side or rear lands harder and shakes it more (morale).
    const flank = source ? CL.formations.flankOf(g, target, source) : 1;
    if (flank > 1) {
      raw *= flank;
      target.formFlankedAt = g.t;
    }
    const spread = source ? tun('melee.spread', 0) : 0; // P12-25: no draw at 0, so seeded battles are unchanged
    if (spread > 0) raw *= 1 + spread * (2 * Math.random() - 1);
    if (g.fortune && source) raw *= g.fortune[source.team === 'enemy' ? 'enemy' : 'ally'] ?? 1;
    const dealt = mitigate(CL.traits.blow(raw, source, target), target.armor, P.of(source)?.pierce || 0); // traits (P7-07); P11-06: pierce
    if (target.mounted && target.steed) {
      // P11-08 (D-P11f): half of it falls on the horse; if the horse falls, the rider is thrown.
      const horse = Math.round(dealt * SADDLE.horseShare);
      target.steed.hp = Math.max(0, target.steed.hp - horse);
      target.hp = Math.max(0, target.hp - (dealt - horse));
      if (!target.steed.hp) unhorse(target, true);
    } else target.hp = Math.max(0, target.hp - dealt);
    if (source && !inArc(target, source, ARC.block)) target.flankedAt = g.t; // hit from the flank or behind (morale, V2-08b)
    if (source && source.team !== target.team) {
      if (!target.hitBy) target.hitBy = new Set();
      target.hitBy.add(source);
    }
    target.flash = 0.14;
    g.lastBlowAt = g.t; // the stall guard (V2-T2)
    if (source && !target.wagon) knock(target, source); // a wagon doesn't budge
    if (source && !parried) stagger(target, source);
    if (source && !shot) CL.clash.onStruck(g, target, source); // P17-07: and gives ground, in a small fight
    g.effects.push({
      x: target.x,
      y: target.y - 23,
      t: 0.35,
      color: target.team === 'ally' ? '#f4bb72' : '#f77864',
      kind: 'hit',
    });
    if (target.hp) {
      sound('hit', target, source);
      return 'hit';
    }
    sound('down', target, source);
    target.alive = false;
    CL.groups.fallen(); // P16-04: the ranks close up at once
    target.ground = true;
    target.downAt = g.t;
    target.swing = null;
    target.guard = false;
    target.press = 0; // no stagger or pressure left over on the fallen
    if (target.wagon) {
      CL.objective.onDown(g); // the caravan is lost (P7-11)
      return 'down';
    }
    if (target.team === 'enemy') {
      if (source?.outside) g.helpKills = (g.helpKills || 0) + 1;
      else g.kills++;
    }
    if (target.join != null) CL.reinforce.onDown(g, target);
    if (g.practice && g.practice.firstDown == null) g.practice.firstDown = g.t; // camera test: time to first blood
    if (source) source.kills = (source.kills || 0) + 1; // soldier XP for their own kills
    if (source && source === g.hero && target.team === 'enemy') g.heroFelled = (g.heroFelled || 0) + CL.autoresolve.troopPower(target.troop); // P12-23
    // Everyone else who wounded it earns an assist (soldiers' service records, V2-03).
    for (const u of target.hitBy || []) if (u !== source) u.assists = (u.assists || 0) + 1;
    target.hitBy = null;
    CL.diag.log('info', 'Unit down', { role: target.role, team: target.team, id: target.id });
    return 'down';
  }

  /** Begin an attack if the unit is ready. Returns true when an attack started. */
  function startAttack(u) {
    if (!u.alive || u.attackCooldown > 1e-6 || u.swing) return false;
    if (u.ranged) {
      const r = u.ranged;
      u.attackCooldown = r.cooldown;
      u.shot = SHOT_FLASH;
      CL.clash.onShot(game(), u); // P17-07: archers in a small fight take their time
      sound('bow', u);
      const target = nearestAlive(u, opponentsOf(u));
      if (target && dist(u, target) < fireRange(u) + ARROW.rangeSlack) {
        let [dx, dy] = normalize(target.x - u.x, target.y - u.y);
        if (Math.random() > r.accuracy) {
          const off = rand(MISS_ANGLE[0], MISS_ANGLE[1]) * (Math.random() < 0.5 ? -1 : 1);
          [dx, dy] = [dx * Math.cos(off) - dy * Math.sin(off), dx * Math.sin(off) + dy * Math.cos(off)];
        }
        loose(u, dx, dy, u.damage * (u.moraleMul || 1), target);
        if (u.team === 'ally' && !u.outside) game().lastVolley = game().t; // the company's archers loose (P9-B4's timed orders)
        if (u.team === 'enemy') game().enemyVolley = game().t; // P11-14: the enemy's horse goes in on it
      }
      return true;
    }
    // AI soldiers turn to their target as they wind up; the hero swings where they face.
    if (u.role !== 'hero' && u.target?.alive) aim(u, u.target);
    u.attackCooldown = P.cooldownOf(u);
    u.swing = { t: 0, hit: [] };
    CL.clash.onSwing(game(), u); // P17-07
    CL.report?.onSwing(game(), u);
    // P11-13: a soldier's blow goes along the line to its foe, not only along one of the four facings
    // (a spear's 40° thrust at a foe standing at an angle missed: the crowd effect P11-11 found).
    // A rider is struck as before (P11-08's saddle fighting, accepted at M2): along the facing.
    if (u.role !== 'hero' && USE_AIM.on && u.target?.alive && !CL.units.mounted(u.target)) u.swing.dir = normalize(u.target.x - u.x, u.target.y - u.y);
    sound('swing', u);
    return true;
  }

  /** P12-13: how many one blow can strike: the item's own count, else Debug's for its kind (data's by default). */
  function targetsOf(u) {
    const p = P.of(u);
    const own = P.targetsOf(u);
    if (!p || p.ownTargets || !CL.tuning) return own;
    return tun(GREAT.has(p.family) ? 'melee.targetsGreat' : 'melee.targetsOrdinary', own);
  }

  /** P12-13: the chance a fighter's blow lands on the first foe it reaches (bounded; never certain). */
  function aimOf(u) {
    const p = P.of(u);
    if (!p) return 1;
    const A = MELEE.aim;
    const base = p.aimOf === 'hero' ? tun('melee.aimHero', A.hero) + (p.aimSkill || 0) : p.aimOf === 'companion' ? A.companion : tun(`melee.aim${p.aimOf}`, A[p.aimOf] ?? A.T2);
    return Math.min(A.cap, Math.max(A.floor, base + (p.aim || 0)));
  }

  /**
   * P12-13: does the blow land on this foe? Rolled once, the first frame the foe is in reach and arc in
   * the active window (the battle's seeded stream). A later target at a share of the chance. A wagon, a
   * tournament's target and Debug's switch off: always.
   */
  function lands(u, v, n) {
    if (v.wagon || v.contestTarget || game().drill || !tun('melee.accuracy', true)) return true;
    return Math.random() < aimOf(u) * (n ? tun('melee.secondAim', MELEE.secondAim) : 1) * CL.clash.chance(game(), u, v); // P17-07: a wary man in a small fight
  }

  /** P12-13: a blow that missed its foe: a mark where it went past, and for the hero why (short, glanced, dodged). */
  function missed(u, v, d) {
    const g = game();
    CL.report?.onMissed(g, u);
    g.effects.push({ x: v.x, y: v.y - 18, t: 0.35, kind: 'miss', face: u.face });
    if (u.role !== 'hero') return;
    sound('whiff', u);
    if (CL.clash.chance(g, u, v) < 1) feedback('whiff', 'Turned aside: strike as they swing'); // P17-07
    else feedback('whiff', d > u.reach * 0.85 ? 'Short: they were at the edge of your reach' : (v.armor || 0) >= 5 ? 'Glanced off their armour' : 'Dodged');
  }

  /**
   * During the active window, strike the foes in reach and arc, nearest first, each at most once per
   * swing. P12-13: each foe's blow is rolled once; if the first misses, nothing else is struck.
   */
  function resolveSwing(u) {
    if (u.swing.missed) return; // the first blow went past: no cleave from a miss
    const wedge = CL.formations.blow(game(), u); // a wedge's first blow lands harder (P7-11)
    const arc = P.arcOf(u);
    const most = targetsOf(u); // how many one blow can strike (P11-05: the family's, nearest first)
    if (u.swing.hit.length >= most) return;
    // P11-05: who is in reach and in the arc, nearest first; the second and later take less.
    const near = [];
    const siege = game().siege;
    for (const v of opponentsOf(u)) {
      if (!v?.alive || beyond(u, v, u.reach) || u.swing.hit.includes(v.id)) continue;
      const d = dist(u, v);
      if (d > u.reach || !(u.swing.dir ? alongArc(u, v, u.swing.dir, d, arc) : inArc(u, v, arc))) continue;
      if (siege && CL.assault.walled(game(), u, v)) continue; // P17-18: no blow through a wall
      near.push([d, v]);
    }
    if (near.length > 1) near.sort((a, b) => a[0] - b[0]);
    for (const [d, v] of near) {
      if (u.swing.hit.length >= most) break;
      if (u.swing.hit.length && !CL.formations.frontage(game(), v, u)) continue; // P11-13: a formed front meets one blow a slot
      CL.report?.onContact(game());
      const n = u.swing.hit.length; // 0: the first foe; then the second, the third
      u.swing.hit.push(v.id); // reached: never rolled again in this swing
      if (!lands(u, v, n)) {
        missed(u, v, d);
        if (!n) {
          u.swing.missed = true;
          return;
        }
        continue;
      }
      const share = n === 0 ? 1 : n === 1 ? tun('melee.second', MELEE.second) : tun('melee.third', MELEE.third);
      u.swing.struck = (u.swing.struck || 0) + 1;
      const landed = hit(v, u.damage * (u.chargeBonus || 1) * (u.moraleMul || 1) * wedge * share, u);
      if (landed === 'hit') CL.formations.atBay(game(), u, v); // P11-13: a formed line's longer weapons hold the foe off
      if (wedge > 1) {
        v.flankedAt = game().t; // the wedge's blow shakes them as a flank blow does
        CL.formations.breakRanks(game(), v); // P11-13: and breaks a formed line's ranks where it lands
      }
      u.wedgeArmed = false;
      if (!u.swing) return; // the striker fell or was interrupted by what it struck (a guard broken back)
    }
  }

  /** P11-13: is v inside the cone of a blow aimed along dir? */
  const alongArc = (u, v, dir, d, arc) => (v.x - u.x) * dir[0] + (v.y - u.y) * dir[1] > d * arc;

  function advanceSwing(u, dt) {
    if (!u.swing) return;
    u.swing.t += u.swing.slow && swingPhase(u) === 'windup' ? dt / u.swing.slow : dt; // P17-07: a wind-up the hero can see
    const phase = swingPhase(u);
    // P11-13: through the windup the aimed blow follows its foe (it is fixed once it lands).
    if (phase === 'windup' && u.swing.dir && u.target?.alive) u.swing.dir = normalize(u.target.x - u.x, u.target.y - u.y);
    if (phase === 'active') resolveSwing(u);
    else if (phase === 'recovery' && !u.swing.done) whiff(u);
    else if (phase === null) u.swing = null;
  }

  /**
   * P11-05: as the active window closes: a swing that struck nobody recovers longer (the family's
   * `miss`), so a held Attack against a patient opponent gives openings. The hero hears and reads it.
   */
  function whiff(u) {
    u.swing.done = true;
    if (u.swing.struck || u.ranged) return;
    if (!u.swing.missed) CL.report?.onMiss(game(), u); // P12-13: a missed roll is counted as it happens
    u.swing.miss = P.of(u)?.miss || 0;
    if (!u.swing.miss) return;
    const g = game();
    if (u.role !== 'hero' || u.swing.missed) return; // the missed blow's own words and mark are said
    sound('whiff', u);
    g.effects.push({ x: u.x, y: u.y - 8, t: 0.3, color: '#d9c8a2', kind: 'whiff', face: u.face });
    const foe = nearestAlive(u, opponentsOf(u));
    const close = foe && dist(u, foe) < u.reach + 30 && inArc(u, foe, P.arcOf(u));
    feedback('whiff', close ? 'Out of reach: step in, or wait for an opening' : 'Missed');
    g.whiffed = true; // the tip about whiffs (data/help.js)
  }

  function tickTimers(u, dt) {
    u.attackCooldown = Math.max(0, u.attackCooldown - dt);
    if (u.press && !u.guard) u.press = Math.max(0, u.press - SHIELD.recover * (1 + (P.of(u)?.shieldHold || 0)) * dt); // P11-05
    u.shot = Math.max(0, u.shot - dt);
    u.flash = Math.max(0, u.flash - dt);
    if (u.alive) advanceSwing(u, dt);
  }

  /** Move along a direction at a fraction of the unit's speed (charging cavalry). */
  function ride(u, dx, dy, dt, factor) {
    const s = u.speed;
    u.speed = s * factor;
    move(u, dx, dy, dt);
    u.speed = s;
  }

  function cavalryAi(u, dt) {
    tickTimers(u, dt);
    u.aiTimer -= dt;
    if (u.aiTimer <= 0 || (u.target && !u.target.alive)) {
      u.aiTimer = rand(0.17, 0.41);
      u.target = CL.styles.riderTarget(game(), u, opponentsOf(u)) || nearestAlive(u, opponentsOf(u)) || null; // P11-10: archers first, braced spears last
    }
    u.momentum ??= 0;
    const target = u.target;
    const g = game();
    if (u.routing) return; // running: js/morale.js moves them
    let cmd = u.team === 'ally' && !u.outside ? CL.divisions.orderOf(g, u) : (u.team === 'enemy' && g.enemyOrders?.[u.role]) || 'charge'; // helpers fight for themselves; the enemy by its plan (P9-B4)
    if (u.morale === 'fallback') cmd = 'fallback'; // giving ground (V2-08b)
    // Braced spears in front stop the charge and hurt the rider (V2-08a).
    if (CL.groups.braceAgainst(g, u, opponentsOf(u), CAVALRY.chargeMomentum)) return;
    // Hold and Follow keep the horsemen back until enemies come close.
    if (!target || (cmd === 'hold' && dist(u, target) > CAVALRY.holdRange) || (cmd === 'follow' && dist(u, target) > CAVALRY.followRange) || (cmd === 'fallback' && dist(u, target) > u.reach + 20)) {
      u.momentum = 0;
      u.overrun = 0;
      const home = cmd === 'fallback' ? CL.morale.fallbackPoint(g, u) : cmd === 'hold' ? { x: u.holdX, y: u.holdY } : g.hero;
      const gap = cmd === 'hold' ? 5 : cmd === 'fallback' ? 30 : CAVALRY.followGap;
      if ((u.team === 'ally' || cmd === 'fallback') && home && dist(u, home) > gap + 5) move(u, home.x - u.x, home.y - u.y, dt);
      return;
    }
    if (u.overrun > 0) {
      // Riding on through after the pass, then wheel round for another run.
      u.overrun -= dt;
      ride(u, u.runDir[0], u.runDir[1], dt, 0.5 + 0.5 * u.momentum);
      if (u.overrun <= 0) u.momentum *= 0.4;
      return;
    }
    if (CL.styles.rideOut(g, u, target, dt)) return; // P11-10: ground down among foot: ride out to charge again
    const way = CL.arena.wayThrough(g.battleMap, u.x, u.y, target.x, target.y) || target; // P8-06b: through a gap in the wall
    const [dx, dy] = normalize(way.x - u.x, way.y - u.y);
    u.runDir = [dx, dy];
    const was = u.momentum;
    u.momentum = Math.min(1, u.momentum + dt / CAVALRY.rampSeconds);
    if (was < CAVALRY.chargeMomentum && u.momentum >= CAVALRY.chargeMomentum) sound('horse', u); // hooves at full gallop
    ride(u, dx, dy, dt, 0.5 + 0.5 * u.momentum);
    if (dist(u, target) < P.strikeRange(u) && !u.swing && u.attackCooldown <= 1e-6) {
      u.chargeBonus = u.momentum >= CAVALRY.chargeMomentum ? CAVALRY.chargeBonus : 1;
      startAttack(u);
    }
    if (dist(u, target) < CAVALRY.passDistance) u.overrun = CAVALRY.overrunSeconds;
  }

  function ai(u, dt) {
    if (game().drill && CL.drill.drive(game(), u, dt)) return; // P17-08: the post, and the witness
    if (CL.units.mounted(u) && u.alive) return cavalryAi(u, dt); // P11-04: a rider's way of fighting
    if (!u.alive) return;
    tickTimers(u, dt);
    u.aiTimer -= dt;
    // Retarget at once when the current target falls, instead of swinging at a body.
    if (u.aiTimer <= 0 || (u.target && !u.target.alive)) {
      u.aiTimer = rand(0.17, 0.41);
      const foes = u.trait ? opponentsOf(u).filter((o) => CL.traits.pursues(u, o)) : opponentsOf(u); // a cautious soldier lets runners go (P7-07)
      // Your soldiers mind the escort's wagon unasked (P7-11).
      const focus = u.team === 'ally' && u.div ? game().focusAt?.[u.div] : null; // P9-B4: a charge at a spot on the tactical map
      u.target = (u.team === 'enemy' && ENEMY.use.target ? enemyTarget(u) : (u.team === 'ally' && CL.objective.pick(game(), u, foes)) || nearestAlive(focus || u, foes)) || null;
    }
    const target = u.target;
    if (u.routing) return; // running: js/morale.js moves them (V2-08b)
    CL.formations.arm(game(), u); // a wedge ready for its first blow (P7-11; P11-14: the enemy's too)
    // Shield troops raise their shields against a swing coming at them (V2-08a), and a shield wall
    // against archers too (P7-11).
    u.guard = !broken(u) && (CL.groups.shouldGuard(u, opponentsOf(u)) || (u.team === 'ally' && CL.formations.guard(game(), u, opponentsOf(u))));
    if (!target) return;
    const p = u.role === 'archer' ? AI.archer : AI.melee;
    const gap = dist(u, target); // P16-04: once; good until the step below moves them
    let dest = target;
    let goal = p.chase;

    // P11-13: a formed soldier on Hold fights only what comes within its leash of its slot (and never
    // steps further than the leash from it); on Follow it breaks ranks only for that. Loose as before.
    const tether = u.outside || u.companion || u.morale === 'fallback' ? null : CL.formations.leash(game(), u);
    const given = u.team === 'ally' ? CL.divisions.orderOf(game(), u) : game().enemyOrders?.[u.role];
    const home = tether == null ? null : given === 'hold' ? { x: u.holdX, y: u.holdY } : given === 'follow' && u.team === 'ally' ? CL.groups.followSlot(game(), u) : null;
    const inLeash = home ? dist(home, target) < tether + (u.reach || 40) + 6 : false;
    if (u.team === 'enemy' && game().enemyOrders?.[u.role] === 'hold' && (home ? !inLeash : gap >= p.holdEngage)) {
      // P9-B4: an enemy on Hold (its plan) keeps its place until the company comes within reach.
      dest = { x: u.holdX, y: u.holdY };
      goal = 5;
    }
    if (u.team === 'enemy' && u.heldBack && CL.clash.kept(game(), u, gap)) {
      dest = { x: u.holdX, y: u.holdY }; // P17-07: kept behind by their leader
      goal = 5;
    }
    if (u.team === 'ally' && !u.outside) {
      const cmd = CL.divisions.orderOf(game(), u);
      if (cmd === 'follow') {
        // Loose ranks around the hero (V2-08a); break ranks to fight anything close.
        // P11-14: on Follow a formed soldier breaks off for what comes as close as it always did (75 px) and goes
        // back to its place after; the strict leash is Hold's (the line held back while the hero fought: parity veterans).
        if (gap < CL.objective.reach(game(), target, p.followEngage * CL.traits.engage(u))) {
          dest = target;
          goal = p.followFight;
        } else {
          // P16-04: their place is worked out only when they go to it.
          dest = u.companion ? game().hero : home || CL.groups.followSlot(game(), u);
          goal = u.companion ? p.followGoal : 6;
        }
      } else if (cmd === 'hold') {
        if (home ? inLeash : gap < CL.objective.reach(game(), target, p.holdEngage * CL.traits.engage(u))) {
          dest = target;
          goal = p.holdFight;
        } else {
          dest = { x: u.holdX, y: u.holdY };
          goal = 5;
        }
      }
      // 'charge': chase the nearest enemy (defaults above).
      if (u.div && game().falling?.[u.div]) {
        // P9-B4: falling back to a spot (the tactical map): there first, fighting only what reaches them.
        dest = { x: u.holdX, y: u.holdY };
        goal = 5;
      }
    }
    if (u.morale === 'fallback' && gap > fireRange(u) + 10) {
      // Falling back (V2-08b): give ground toward their own side, fighting only what reaches them.
      dest = CL.assault?.fallBack(game(), u) || CL.morale.fallbackPoint(game(), u); // P17-18: from under a wall, out of bowshot
      goal = 30;
    }

    // P17-18: on a fort's walls: an attacker to their ladder, the ram or their place in the queue; a defender to
    // the head of the ladder, and never out over their own wall.
    const siege = game().siege;
    const walled = siege ? CL.assault.walled(game(), u, target) : false;
    let post = siege ? CL.assault.stormPost(game(), u, target) : null;
    if (siege && !post && !u.ranged && (dest === target || u.outside)) post = CL.assault.holdWall(game(), u, target);
    if (post) {
      dest = post.go ? { x: target.x, y: target.y } : { x: post.x, y: post.y };
      goal = post.goal ?? 8;
      if (post.shield && !u.swing && !broken(u) && CL.groups.canGuard(u) && (walled || gap > (u.reach || 40) + 30)) u.guard = true;
    }

    // P11-10: by style, against the one it fights: hold at a longer weapon's reach, wait outside a ready
    // opponent's, strike into an opening; an archer keeps its distance and steps back from foot.
    let strike = true;
    let backFrom = null;
    const plan = dest === target && u.morale !== 'fallback' && !u.ranged ? CL.clash.stand(game(), u, target, tether != null) || CL.styles.melee(game(), u, target, dt) : null; // P17-07: a small fight's pace first
    if (plan) [goal, strike] = [plan.goal, plan.strike];
    if (u.ranged && u.morale !== 'fallback') {
      const A = CL.styles.archer(game(), u);
      if (A?.range && dest === target) goal = A.range;
      backFrom = A?.back || null;
    }
    // P9-B5: a climber keeps climbing: up and off the ladder before anything else.
    const top = CL.assault?.ladderTop(game(), u);
    if (top) [dest, goal, backFrom] = [top, 0, null];
    const d = dest === target ? gap : dist(u, dest);
    const was = home && given === 'hold' ? dist(u, home) : null; // P11-13: the leash (below)
    if (backFrom || (plan?.keep && dest === target && d < goal - CL.styles.OPEN.keepBack)) {
      // Step back: from the foot soldier at an archer, or to the edge it keeps.
      const from = backFrom || target;
      const s = u.speed;
      u.speed *= (backFrom ? null : plan?.back) ?? CL.styles.OPEN.back; // P17-07: a small fight's own
      u.speed *= (u.guard ? GUARD_SPEED : 1);
      if (isCommitted(u)) u.speed *= P.of(u)?.moveDuringAttack ?? 1;
      move(u, u.x - from.x, u.y - from.y, dt);
      u.speed = s;
      if (!backFrom) aim(u, target);
    } else if (d > goal + 5) {
      const s = u.speed;
      if (u.guard) u.speed *= GUARD_SPEED; // a raised shield slows you, as it does the hero
      if (isCommitted(u)) u.speed *= P.of(u)?.moveDuringAttack ?? 1; // P11-05: committed to a swing
      if (u.team === 'ally') u.speed *= CL.formations.speed(game(), u); // a wall walks slower, a wedge quicker (P7-11)
      if (u.team === 'enemy' && ENEMY.use.line && aheadOfLine(u, target)) u.speed *= ENEMY.lineWait; // B-01: wait for the line
      if (u.raider && !CL.objective.sprung(game())) u.speed *= CL.objective.WAGON.lurk; // P7-T: lie in wait for the front to close
      // P8-06b: on the walls, the way across is through a ladder or the gate; some attackers carry the ram.
      const hold = siege && !post && dest === target ? CL.assault.holdWall(game(), u, target) : null; // an archer in the fort
      const to = hold || dest;
      const via = (siege ? CL.assault.way(game(), u, to.x, to.y) : CL.arena.wayThrough(game().battleMap, u.x, u.y, to.x, to.y)) || to;
      if (!CL.assault?.waitAtLadder(game(), u, via)) move(u, via.x - u.x, via.y - u.y, dt); // P9-B5: two on a ladder at a time
      u.speed = s;
    } else if (dest === target || post) aim(u, target);
    if (was != null && !top) {
      // P11-13: the leash: a formed soldier on Hold never steps further than it from their slot (going
      // back is always allowed: a crowd's shove beyond it is walked back, not followed). Hold holds.
      const away = dist(u, home);
      const most = Math.max(tether, was);
      if (away > most) {
        u.x = home.x + ((u.x - home.x) * most) / away;
        u.y = home.y + ((u.y - home.y) * most) / away;
        if (dest === target) aim(u, target);
      }
    }
    if (dist(u, target) < fireRange(u) && (u.ranged || !walled)) {
      if (u.ranged && !CL.groups.clearShot(u, target)) {
        // A tree or wall in the way: step aside for a clear shot instead of wasting arrows (V2-08a).
        CL.groups.seekShot(u, target, dt);
        if (u.team === 'ally' && game().t - (game().losNoteAt ?? -99) > 10) {
          game().losNoteAt = game().t;
          CL.ui.message('Archers: no clear shot, moving to find one');
        }
      } else {
        u.losBlocked = 0;
        if (strike && (!u.guard || CL.formations.strikesOver(game(), u)) && !CL.assault?.climbing(game(), u)) startAttack(u); // no swinging behind a raised shield, except over a shield wall (P7-11)
      }
    }
  }

  const away = []; // enemyTarget's distances, one search's at a time (it calls nothing that searches again)

  /** B-01: has the hero no standing soldier of theirs close by? @param {any} g @param {Unit} h */
  const heroAlone = (g, h) => h.alive && !g.allies.some((a) => a.alive && !a.routing && !beyond(a, h, ENEMY.aloneRadius) && Math.hypot(a.x - h.x, a.y - h.y) < ENEMY.aloneRadius);

  /**
   * B-01: who an enemy goes for. The nearest, unless someone exposed is not much further: an archer, a
   * badly wounded soldier, or the hero with none of the company close by.
   * @param {Unit} u
   */
  function enemyTarget(u) {
    const g = game();
    const foes = opponentsOf(u);
    const h = g.hero;
    let best = null;
    let score = Number.POSITIVE_INFINITY;
    // P16-04: each distance once a search; the nearest of all, and of all but the wagon (for its pull).
    let nearest = Number.POSITIVE_INFINITY;
    let nearestMan = Number.POSITIVE_INFINITY;
    for (let i = 0; i < foes.length; i++) {
      const v = foes[i];
      if (!v?.alive) continue;
      const d = dist(u, v);
      away[i] = d;
      if (d < nearest) nearest = d;
      if (d < nearestMan && !v.wagon) nearestMan = d;
    }
    for (let i = 0; i < foes.length; i++) {
      const v = foes[i];
      if (!v?.alive) continue;
      const d = away[i];
      // The escort's wagon (P7-11) is worth going a long way round for.
      if (v.wagon) {
        const pull = CL.objective.enemyPull(u, v, nearestMan);
        if (d - pull < score) [best, score] = [v, d - pull];
        continue;
      }
      if (d > nearest + ENEMY.preferRange) continue;
      let pull = 0;
      // P11-14: an archer behind a formed line is no easy mark: the line is in the way.
      if (v.role === 'archer') pull = v.screened ? -CL.formations.SCREEN.penalty : Math.max(pull, ENEMY.prefer.archer);
      if (v.hp < v.maxhp * ENEMY.woundedAt) pull = Math.max(pull, ENEMY.prefer.wounded);
      if (v === h && heroAlone(g, h)) pull = Math.max(pull, ENEMY.prefer.heroAlone);
      if (d - pull < score) [best, score] = [v, d - pull];
    }
    return best;
  }

  /**
   * B-01: is this enemy foot soldier running ahead of its line (and not yet near its target)? The line
   * is the middle of the enemy's standing foot; ahead means nearer the target by more than the slack.
   * @param {Unit} u @param {Unit} target
   */
  function aheadOfLine(u, target) {
    if (u.role !== 'infantry' || u.raider || u.morale === 'fallback' || dist(u, target) < ENEMY.lineEngage) return false;
    const line = game().enemyLine;
    if (!line) return false;
    return Math.hypot(line.x - target.x, line.y - target.y) - dist(u, target) > ENEMY.lineSlack;
  }

  /** Where the enemy's standing foot is, on average (each frame, for the loose line). @param {any} g */
  function markLine(g) {
    const foot = g.enemies.filter((e) => e.alive && !e.routing && e.role === 'infantry' && !e.raider); // wagon-raiders keep no line (P7-11)
    const mine = [g.hero, ...g.allies].filter((a) => a?.alive && !a.routing).length;
    const swarm = g.enemies.filter((e) => e.alive && !e.routing).length > mine * ENEMY.lineOutnumber;
    g.enemyLine = foot.length > 1 && !swarm ? { x: foot.reduce((n, e) => n + e.x, 0) / foot.length, y: foot.reduce((n, e) => n + e.y, 0) / foot.length } : null;
  }

  /** P11-08: put the hero on their horse for this battle. */
  function mountHero(h, horseId, m) {
    const look = CL.gfx?.fig?.itemLook?.(horseId) || {};
    Object.assign(h, { mounted: true, mount: { coat: look.coat || '#8a5a3a', mane: look.mane || '#2e2119' }, footSpeed: h.speed, heading: { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[h.face] ?? 0, momentum: 0 });
    h.steed = { id: horseId, ...m, maxhp: m.hp };
    h.speed = m.speed;
  }

  /** P11-08: off the horse, for the rest of the battle (no remount, D-P11k): thrown (a stagger) or by choice. */
  function unhorse(h, thrown) {
    const g = game();
    if (!h.mounted) return false;
    h.mounted = false;
    h.momentum = 0;
    h.overrun = 0;
    h.speed = h.footSpeed || h.speed;
    if (thrown) {
      h.swing = null;
      h.staggeredAt = g.t;
      h.attackCooldown = Math.max(h.attackCooldown, SADDLE.unhorsed);
      g.effects.push({ x: h.x, y: h.y - 26, t: 0.35, color: '#efe4c4', kind: 'stagger' });
      sound('down', h);
      CL.ui.message(CL.gear.words('horse_down', { item: CL.content.item(h.steed.id).name }));
    } else CL.ui.message('You dismount: you fight on foot');
    CL.ui.gearButtons?.();
    return true;
  }

  /** P11-08: Dismount (Orders, or X): no remount in a battle. */
  function dismount() {
    const g = game();
    if (g.mode !== 'battle' || !g.hero?.alive) return false;
    return unhorse(g.hero, false);
  }

  /**
   * P11-08: steering a horse: the stick sets a heading the horse turns toward at its turning rate, and
   * holding a direction gathers speed (a light touch turns it, letting go slows it). It rides through
   * foot at a gallop, as cavalry do, and braced spears stop it.
   */
  function rideHero(h, x, y, dt) {
    const g = game();
    const S = h.steed;
    const turn = S.turn * (1 + CL.character.effect('ridingTurn', CL.campaign)); // P12-09: Riding's curves
    const accel = S.accel / (1 + CL.character.effect('ridingGather', CL.campaign));
    if (x || y) {
      const want = Math.atan2(y, x);
      let d = want - h.heading;
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      h.heading += Math.max(-turn * dt, Math.min(turn * dt, d));
      // Turning hard sheds a little speed; going straight gathers it.
      h.momentum = Math.max(0, Math.min(1, h.momentum + (Math.abs(d) < 0.6 ? dt / accel : -dt / (accel * 2))));
    } else h.momentum = Math.max(0, h.momentum - dt / (accel * 0.7));
    const speed = h.momentum;
    const brace = CL.groups.braceAgainst(g, h, g.enemies, CAVALRY.chargeMomentum);
    if (brace) {
      // A braced spear stops the charge (as anyone's), and the horse rears: the blow is lost and the
      // horse takes a wound by how fast it hit the spears (AI riders: P11-10).
      h.swing = null;
      h.attackCooldown = Math.max(h.attackCooldown, SADDLE.reared);
      h.staggeredAt = g.t;
      if (h.mounted && h.steed) {
        h.steed.hp = Math.max(0, h.steed.hp - Math.round(brace.damage * SADDLE.braceWound * speed * (h.steed.charge || 1)));
        if (!h.steed.hp) unhorse(h, true);
      }
      return;
    }
    if (h.momentum < 0.01 && !(x || y)) return;
    const old = h.speed;
    h.speed = S.speed * (SADDLE.slowest + (1 - SADDLE.slowest) * h.momentum);
    move(h, Math.cos(h.heading), Math.sin(h.heading), dt);
    h.speed = old;
    if (h.momentum >= CAVALRY.chargeMomentum && !h.gallopHeard) {
      h.gallopHeard = true;
      sound('horse', h);
    } else if (h.momentum < CAVALRY.chargeMomentum) h.gallopHeard = false;
  }

  /** P11-08: a blow from the saddle: a charge lands harder, a lance by momentum alone, a weapon with a penalty less. */
  function saddleBlow(h) {
    const S = h.steed;
    const fam = P.of(h)?.family;
    const use = CL.content.table('weapon_families')[fam]?.mounted || 'yes';
    const pen = use === 'penalty' ? 1 - SADDLE.penalty * (1 - CL.character.effect('saddle', CL.campaign)) : 1;
    const charge = fam === 'lance' ? (SADDLE.lanceStill + (1 - SADDLE.lanceStill) * h.momentum) * S.charge * 1.5 : h.momentum >= CAVALRY.chargeMomentum ? CAVALRY.chargeBonus * S.charge : 1;
    return pen * charge;
  }

  /**
   * Record an attack press so a tap during late recovery is not lost. P11-05: the window is measured to
   * when the hero is next ready (the swing's end or the cooldown, whichever is later): a press up to
   * 100 ms before that swings as soon as it can; an earlier one is dropped after 100 ms.
   */
  function queueAttack() {
    const g = game();
    const h = g.hero;
    g.attackQueuedAt = g.t;
    const left = h ? Math.max(h.attackCooldown || 0, h.swing ? Math.max(0, P.timingOf(h).total + (h.swing.miss || 0) - h.swing.t) : 0) : 0;
    g.attackQueuedUntil = g.t + (left <= INPUT_BUFFER ? left + 0.05 : INPUT_BUFFER);
  }

  function updateHero(h, dt) {
    const g = game();
    const k = g.hold;
    tickTimers(h, dt);
    const x = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + g.joystick.x;
    const y = (k.KeyS || k.ArrowDown ? 1 : 0) - (k.KeyW || k.ArrowUp ? 1 : 0) + g.joystick.y;
    // Block input cannot interrupt a committed swing (GDD §6); it takes effect in recovery.
    const blockInput = Boolean(g.blockHeld || k.ShiftLeft || k.ShiftRight);
    // P11-02: bringing the other weapon to hand: no blow and no block until it is.
    if (g.loadout?.wanted && !h.swing) CL.gear.switchWeapon(g); // P11-09: a switch asked for mid-swing
    if (g.loadout?.switching) CL.gear.tick(g);
    CL.assault?.heroHands(g); // P11-18: a pike is slung to climb a ladder
    const drawing = CL.gear.switching(g);
    // GDD §6: blocking needs a shield equipped; P11-05: or a weapon that guards (two-handed, a spear).
    if (blockInput && !g.blockWasHeld) g.parryFrom = g.t - (g.blockDownAt ?? -99) >= tun('parry.rest', PARRY.rest) ? g.t : null; // P17-08
    if (!blockInput && g.blockWasHeld) g.blockDownAt = g.t;
    g.blockWasHeld = blockInput;
    h.guard = h.alive && blockInput && guardOf(h) !== 'none' && !(h.mounted && guardOf(h) === 'weapon') && !isCommitted(h) && !drawing && !broken(h);
    if (g.attackQueuedAt !== null && g.t > (g.attackQueuedUntil ?? g.attackQueuedAt + INPUT_BUFFER)) g.attackQueuedAt = null;
    if (!h.alive) return;
    // P11-06: a loaded hero takes a moment to reach full pace (the band's ramp, less with Agility).
    const ramp = P.of(h)?.ramp || 0;
    h.walkFor = x || y ? (h.walkFor || 0) + dt : 0;
    if (h.mounted) rideHero(h, x, y, dt); // P11-08
    else if (x || y) {
      const old = h.speed;
      if (ramp > 0) h.speed *= Math.min(1, 0.4 + (0.6 * h.walkFor) / ramp);
      if (h.guard) h.speed *= GUARD_SPEED;
      if (isCommitted(h)) h.speed *= P.of(h)?.moveDuringAttack ?? 1; // P11-05: a committed swing slows your feet
      if (h.ranged && !h.ranged.crossbow && (h.drawT || 0) > 0) h.speed *= BOW.drawWalk; // P11-07: drawing a bow
      move(h, x, y, dt);
      h.speed = old;
    }
    const wantsAttack = g.attackHeld || k.Space || g.attackQueuedAt !== null;
    if (g.drill) CL.drill.walk(g, dt, Boolean(x || y || blockInput || wantsAttack)); // P17-37: a tap's walk
    if (h.ranged) {
      // P11-07: the bow or crossbow in hand (a tap queues a loose; Space held draws like the button).
      if (g.attackQueuedAt !== null && !g.attackHeld && !k.Space) {
        g.looseQueued = true;
        g.attackQueuedAt = null;
      }
      if (!drawing) heroShoot(h, dt, Boolean(g.attackHeld || k.Space), Boolean(x || y));
      return;
    }
    if (h.mounted) h.chargeBonus = saddleBlow(h); // P11-08: set as the swing starts (resolveSwing reads it)
    if (wantsAttack && !h.guard && !drawing && startAttack(h)) g.attackQueuedAt = null;
  }

  /**
   * P11-07: a shot leaves `u` along (dx, dy): it carries its effective and far range, so how far it flies
   * decides its damage, not the moment it was loosed. @param {Unit} u
   */
  function loose(u, dx, dy, damage, target = null) {
    const r = u.ranged;
    // High ground (P7-11: a quarter further) lengthens the flight too, not only when they may shoot.
    const k = u.role === 'hero' ? 1 : Math.max(1, CL.formations.rangeOf(u) / (r.range || 1));
    const far = (r.maxRange ?? r.range * FLIGHT.far) * k;
    CL.report?.onShot(game(), u);
    if (target) CL.report?.onContact(game());
    game().arrows.push({ x: u.x, y: u.y - 20, dx, dy, speed: r.projectileSpeed, team: u.team, life: far / r.projectileSpeed + 0.2, source: u, damage, flown: 0, range: r.range * k, far, shot: true });
  }

  /** The units of a list in a grid of cells (P9-B1's idea), for the shots' swept test. */
  function gridOf(list) {
    const cells = new Map();
    for (const v of list) {
      if (!v?.alive) continue;
      const k = Math.floor(v.x / FLIGHT.cell) * 4096 + Math.floor((v.y - ARROW.aimHeight) / FLIGHT.cell);
      const b = cells.get(k);
      if (b) b.push(v);
      else cells.set(k, [v]);
    }
    return cells;
  }

  /**
   * Where along a segment (0 to 1) it first passes within r of a point, or null. @returns {number | null}
   */
  function sweep(x0, y0, x1, y1, cx, cy, r) {
    const [dx, dy] = [x1 - x0, y1 - y0];
    const [fx, fy] = [x0 - cx, y0 - cy];
    const a = dx * dx + dy * dy;
    const b = 2 * (fx * dx + fy * dy);
    const c = fx * fx + fy * fy - r * r;
    if (c < 0) return 0; // already inside
    if (a === 0) return null;
    const disc = b * b - 4 * a * c;
    if (disc < 0) return null;
    const t = (-b - Math.sqrt(disc)) / (2 * a);
    return t >= 0 && t <= 1 ? t : null;
  }

  /**
   * P11-07: shots fly their path each step, swept (a segment against each target's circle, through a
   * grid), so no speed passes through anyone; past the effective range their damage falls, and after the
   * far range they drop. Terrain stops them along the way, as before.
   */
  function updateArrows(h, dt) {
    const g = game();
    const grids = { ally: null, enemy: null };
    const gridFor = (team) => {
      if (!grids[team]) grids[team] = gridOf(team === 'ally' ? g.enemies : g.wagon?.alive ? [h, ...g.allies, g.wagon] : [h, ...g.allies]);
      return grids[team];
    };
    for (const a of g.arrows) {
      const step = a.speed * dt;
      const [x0, y0] = [a.x, a.y];
      const left = (a.far ?? Infinity) - (a.flown || 0);
      const len = Math.min(step, Math.max(0, left));
      const [x1, y1] = [x0 + a.dx * len, y0 + a.dy * len];
      a.life -= dt;
      // Terrain along the way (GDD §6: trees, walls and crates stop them).
      let stopAt = null;
      for (let d = 10; d < len + 10; d += 10) {
        const k = Math.min(1, d / Math.max(len, 1e-9));
        if (CL.units.arrowBlocked(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)) {
          stopAt = k;
          break;
        }
      }
      // The first fighter the path crosses before that.
      const cells = gridFor(a.team);
      let best = null;
      let bt = stopAt ?? 1;
      const [cx0, cx1] = [Math.floor((Math.min(x0, x1) - ARROW.hitRadius) / FLIGHT.cell), Math.floor((Math.max(x0, x1) + ARROW.hitRadius) / FLIGHT.cell)];
      const [cy0, cy1] = [Math.floor((Math.min(y0, y1) - ARROW.hitRadius) / FLIGHT.cell), Math.floor((Math.max(y0, y1) + ARROW.hitRadius) / FLIGHT.cell)];
      for (let cx = cx0; cx <= cx1; cx++) {
        for (let cy = cy0; cy <= cy1; cy++) {
          for (const v of cells.get(cx * 4096 + cy) || []) {
            if (!v.alive) continue;
            const t = sweep(x0, y0, x1, y1, v.x, v.y - ARROW.aimHeight, ARROW.hitRadius);
            if (t != null && t <= bt) [best, bt] = [v, t];
          }
        }
      }
      a.x = x0 + (x1 - x0) * bt;
      a.y = y0 + (y1 - y0) * bt;
      a.flown = (a.flown || 0) + len * bt;
      const cover = best ? Math.max(CL.formations.coverOf(best), g.siege ? CL.assault.parapet(g, best, a.source) : 0) : 0;
      if (cover > 0 && Math.random() < cover) {
        // P11-14: the trees round the target take it.
        a.life = 0;
        CL.report?.onMiss(g, a.source);
        sound('thunk');
        g.effects.push({ x: a.x, y: a.y, t: 0.15, color: '#d9c8a2', kind: 'thunk' });
        continue;
      }
      if (best) {
        const past = Math.max(0, a.flown - (a.range ?? Infinity));
        const span = Math.max(1, (a.far ?? Infinity) - (a.range ?? 0));
        hit(best, a.damage * (1 - (1 - FLIGHT.farDamage) * Math.min(1, past / span)), a.source, true);
        a.life = 0;
        continue;
      }
      if (stopAt != null) {
        a.life = 0;
        CL.report?.onMiss(g, a.source);
        sound('thunk');
        g.effects.push({ x: a.x, y: a.y, t: 0.15, color: '#d9c8a2', kind: 'thunk' });
        continue;
      }
      if (a.far != null && a.flown >= a.far - 1e-6) {
        a.life = 0; // spent: it falls
        CL.report?.onMiss(g, a.source);
        g.effects.push({ x: a.x, y: a.y + 14, t: 0.15, color: '#d9c8a2', kind: 'thunk' });
      }
    }
    g.arrows = g.arrows.filter((a) => a.life > 0);
  }

  // ---- P11-07: the hero's bow and crossbow ----

  /** The best target for an assisted shot: in the facing cone, in reach of the far range, a clear shot; the last struck first. */
  function aimTarget(h) {
    const g = game();
    const r = h.ranged;
    const far = r.maxRange ?? r.range * FLIGHT.far;
    const ok = (v) => v?.alive && !v.wagon && dist(h, v) <= far && inArc(h, v, BOW.cone) && CL.groups.clearShot(h, v);
    if (CL.settings?.get?.('aimAssist') === false) return null; // P11-09: assisted aim off: where you face
    if (ok(h.lastShot)) return h.lastShot;
    let best = null;
    let bd = Infinity;
    for (const v of g.enemies) {
      if (!ok(v)) continue;
      const d = dist(h, v);
      if (d < bd) [best, bd] = [v, d];
    }
    return best;
  }

  /** Where to aim at a moving target: ahead by its pace over the flight (a little short of it). */
  function lead(h, v) {
    const g = game();
    const tr = g.aimTrack;
    let [vx, vy] = [0, 0];
    if (tr && tr.id === v.id && g.t > tr.t) [vx, vy] = [(v.x - tr.x) / (g.t - tr.t), (v.y - tr.y) / (g.t - tr.t)];
    const t = Math.min(BOW.leadMax, dist(h, v) / h.ranged.projectileSpeed);
    return { x: v.x + vx * t, y: v.y + vy * t };
  }

  /** The hero's quiver for the weapon in hand (null for a melee weapon). */
  const quiver = (g) => (g.loadout?.ammo ? g.loadout.ammo[g.loadout.which] : null);

  /** Out of arrows: the other weapon to hand, or fists if there's none (and it's said). */
  function outOfArrows(g, h) {
    if (g.outOfArrowsAt === g.t) return;
    g.outOfArrowsAt = g.t;
    const L = g.loadout;
    const other = L.which === 'primary' ? 'secondary' : 'primary';
    const otherAmmo = L.ammo?.[other];
    const switched = L.can && otherAmmo !== 0 && CL.gear.switchWeapon(g);
    // One line, after the switch's own: what happened and what comes to hand.
    CL.ui.message(switched ? `Out of arrows: drawing your ${CL.content.item(other === 'secondary' ? L.kit.weapon2 : L.kit.weapon).name}` : 'Out of arrows: you fight with your fists');
    g.feedbackAt = g.feedbackAt || {};
    g.feedbackAt.whiff = g.t; // a held Attack's first swing with the other weapon doesn't talk over it
    if (switched) return;
    // Nothing else to use: fists.
    L.empty = true;
    P.apply(h, P.resolve({ hero: CL.campaign, equipment: { ...CL.gear.kitFor(CL.campaign, L.kit, L.which), weapon: null }, carried: L.kit }), ['damage', 'reach', 'ranged']);
    h.guardKind = 'none';
  }

  /**
   * P11-07: the hero with a bow or crossbow. A bow draws while Attack is held and looses when it's let go
   * (a tap looses as soon as the draw is full); walking is slower while drawing. A crossbow loads itself
   * on the spot (not while walking), then Attack held aims it and letting go looses. Assisted aim picks
   * the target (the ring shows it) and leads it; with manual aim the shot goes where you point.
   */
  function heroShoot(h, dt, held, moving) {
    const g = game();
    const r = h.ranged;
    const n = quiver(g);
    if (n != null && n <= 0) return outOfArrows(g, h);
    const released = g.attackWas && !held;
    g.attackWas = held;
    if (held && !g.attackWasDown) g.looseQueued = false;
    g.attackWasDown = held;
    if (r.crossbow) {
      if (!h.loaded) {
        if (!moving) h.drawT = Math.min(r.draw, (h.drawT || 0) + dt); // on the spot
        if (h.drawT >= r.draw) h.loaded = true;
      }
      if (released) g.looseQueued = true;
      if (h.loaded && g.looseQueued) return shootNow(h);
    } else {
      if (released) {
        if (h.drawT >= r.draw - 1e-9) return shootNow(h); // let go at full draw: it flies
        g.looseQueued = true; // let go early (a tap): it flies as soon as the draw is full
      }
      const pace = h.mounted && CL.content.table('weapon_families')[P.of(h)?.family]?.mounted === 'penalty' ? 1 / SADDLE.bowDraw : 1; // P11-08: a bow with a penalty draws slower from the saddle
      if (held || g.looseQueued) h.drawT = Math.min(r.draw, (h.drawT || 0) + dt * pace);
      else h.drawT = Math.max(0, (h.drawT || 0) - dt * 2); // eased off
      if (g.looseQueued && h.drawT >= r.draw - 1e-9) return shootNow(h);
    }
    // The target the shot would go to, for the ring (and its pace, for the lead).
    const v = manualAim(g) ? null : aimTarget(h);
    g.aimTarget = v;
    if (v) {
      if (!g.aimTrack || g.aimTrack.id !== v.id || g.t - g.aimTrack.t > 0.25) g.aimTrack = { id: v.id, x: v.x, y: v.y, t: g.t };
    }
    aimArea(g, h, dt);
  }

  /** P12-15: how far through the draw (a loaded crossbow at its best). */
  const drawOf = (h) => (h.ranged.crossbow ? (h.loaded ? 1 : Math.min(1, (h.drawT || 0) / (h.ranged.draw || 1))) : Math.min(1, (h.drawT || 0) / (h.ranged.draw || 1)));

  /** P12-15: the hero's motion for the aim: walking on foot (eased over AIM_SETTLE s after a stop), or the horse's momentum. */
  function aimMotion(h) {
    return h.mounted ? { momentum: h.momentum || 0 } : { walk: h.aimSway || 0 };
  }

  /** P12-15: the hero's spread for a shot at `to` now (js/profile.js aimSpread: the one calculation). */
  function aimSigma(h, to) {
    return P.aimSpread(h.ranged, { ...aimMotion(h), draw: drawOf(h), d: to ? dist(h, to) : null });
  }

  /** The point the shot goes to: the manual aim point, or the assisted target's lead point (null: nothing). */
  function aimPointOf(h) {
    const g = game();
    const point = manualAim(g);
    const v = point ? null : aimTarget(h);
    return { point, v, to: point || (v ? lead(h, v) : null) };
  }

  /**
   * P12-15: the area the shot may fly to while drawing, for the art: at the aim point, clip·σ either side
   * (σ eased over a tenth of a second so it doesn't flicker; at the release the shot reads σ itself).
   */
  function aimArea(g, h, dt) {
    const sway = !h.mounted && h.walkFor > 0 ? 1 : 0;
    h.aimSway = sway ? 1 : Math.max(0, (h.aimSway || 0) - dt / AIM_SETTLE);
    const k = drawOf(h);
    const { to } = aimPointOf(h);
    if (!k || !to) {
      g.aimArea = null;
      return;
    }
    const sigma = aimSigma(h, to);
    const was = g.aimArea?.sigma ?? sigma;
    const shown = was + (sigma - was) * Math.min(1, dt / 0.1);
    const d = dist(h, to);
    g.aimArea = { x: to.x, y: to.y, fx: h.x, fy: h.y, d, sigma: shown, actual: sigma, half: Math.max(AIM_MIN_PX, d * Math.tan((CL.tuning?.get('aim.clip') ?? P.AIM.clip) * shown)) };
  }

  /** Manual aim: where the pointer (desktop) or the aiming finger (phone, a setting) is, if anywhere. */
  function manualAim(g) {
    if (!g.aimPoint) return null;
    const on = g.aimPoint.touch ? CL.settings?.get?.('aimTouch') : CL.settings?.get?.('aimMouse') !== false;
    return on ? g.aimPoint : null;
  }

  function shootNow(h) {
    const g = game();
    const r = h.ranged;
    g.looseQueued = false;
    const { v, to: aimed } = aimPointOf(h);
    let to = aimed;
    if (!to) {
      // Nothing in the cone in reach: say why (too far, or nothing to shoot at), and shoot ahead.
      const near = CL.settings?.get?.('aimAssist') === false ? null : nearestAlive(h, g.enemies);
      if (near && inArc(h, near, BOW.cone)) {
        const far = r.maxRange ?? r.range * FLIGHT.far;
        feedback('far', dist(h, near) > far ? 'Too far' : 'No clear shot');
      }
      const f = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[h.face] || [1, 0];
      to = { x: h.x + f[0] * 100, y: h.y + f[1] * 100 };
    }
    let [dx, dy] = normalize(to.x - h.x, to.y - h.y);
    // P12-15 (D-P12p): one deviation from the spread the area showed, sampled once; the flight and its
    // collisions decide what it strikes (no second roll, nothing guaranteed).
    const off = P.aimDeviation(aimSigma(h, to));
    g.lastAim = { sigma: aimSigma(h, to), off, line: Math.atan2(dy, dx) };
    [dx, dy] = [dx * Math.cos(off) - dy * Math.sin(off), dx * Math.sin(off) + dy * Math.cos(off)];
    g.aimArea = null;
    h.face = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down';
    loose(h, dx, dy, h.damage * (h.moraleMul || 1), v);
    h.shot = SHOT_FLASH;
    h.drawT = 0;
    h.loaded = false;
    if (v) h.lastShot = v;
    if (g.loadout?.ammo && g.loadout.ammo[g.loadout.which] != null) g.loadout.ammo[g.loadout.which]--;
    sound('bow', h);
    CL.ui.quiverCount?.();
    g.drew = true; // the tip about drawing (data/help.js)
    return true;
  }

  function update(dt) {
    const g = game();
    if (g.mode !== 'battle' || g.paused || g.overview) return; // the tactical overview holds the battle still (V2-06)
    dt = Math.min(dt, MAX_DT);
    g.t += dt;
    const h = g.hero;
    const P = CL.perf; // P16-00: stage marks for Debug → Performance (nothing while no test runs)
    P?.begin('battle.hero');
    updateHero(h, dt);
    markLine(g);
    side.allies = null; // P16-04: the company's list afresh each step (opponentsOf)
    P?.end('battle.hero');
    P?.begin('battle.ai');
    CL.groups.keepRanks(true);
    try {
      for (const u of [...g.allies, ...g.enemies]) ai(u, dt);
    } finally {
      CL.groups.keepRanks(false);
    }
    P?.end('battle.ai');
    P?.begin('battle.separate');
    CL.units.separate([h, ...g.allies, ...g.enemies]); // bodies: crowd, but never stack on one spot
    P?.end('battle.separate');
    P?.begin('battle.arrows');
    updateArrows(h, dt);
    P?.end('battle.arrows');
    for (const e of g.effects) e.t -= dt;
    g.effects = g.effects.filter((e) => e.t > 0);
    P?.begin('battle.morale');
    if (!g.drill) CL.morale.update(g, dt); // hold · waver · fall back · rout (V2-08b)
    P?.end('battle.morale');
    CL.reinforce.update(g); // nearby parties riding in (V2-09)
    reinforce(g);
    CL.report?.sample(g);
    CL.tactics.scan(g, dt); // what the company can see (V2-06)
    CL.tactics.tickOrders(g); // timed orders, and divisions falling back (P9-B4)
    lineGone(g);
    if (g.enemyHorseWaits != null && (g.enemyVolley != null || g.t >= g.enemyHorseWaits)) {
      g.enemyOrders.cavalry = 'charge'; // P11-14: the enemy's horse goes in on its first volley
      g.enemyHorseWaits = null;
    }
    const before = g.groupState;
    P?.begin('battle.groups');
    const states = CL.groups.updateStates(g, dt) !== before; // forming · formed · advancing · engaged
    const formedNow = CL.formations.tick(g, dt) !== g.formWas; // P11-13: cohesion and the orders' states, every 0.25 s
    P?.end('battle.groups');
    g.formWas = g.formState;
    if (states || formedNow) CL.ui.groupStates?.(g.groupState);
    CL.camera.follow(g, dt);
    if (g.drill) return CL.drill.update(g, dt); // P17-08: nobody wins or falls
    if (g.fightSteps) CL.tips?.steps(g); // P13-03: the first fight's next useful prompt
    CL.drill?.tick(g); // P17-08: the first fight's men, waiting
    heroDownOrders(g);
    stallGuard(g);

    // P8-06b: the attackers holding the courtyard decide an assault.
    const held = CL.assault?.update(g, dt);
    if (held) return CL.party.endBattle(g.siege.side === 'attack');
    // P11-19: the archery contest's round ends when its time is up (the score decides it).
    const contest = g.contest ? CL.tourney.update(g, dt) : null;
    if (contest != null) return CL.party.endBattle(contest);
    // GDD §15 edge case: the battle only ends when no one is left waiting to step in.
    if (g.enemies.every((e) => !e.alive) && !g.enemyReserve?.length) {
      if (g.wave < g.totalWaves) {
        g.enemies = [];
        spawnWave();
      } else CL.party.endBattle(true);
    } else if (!h.alive && g.allies.every((a) => !a.alive) && !g.allyReserve?.length) CL.party.endBattle(false);
  }

  /**
   * P12-14: an enemy holding behind its foot line comes on with what it has left once that line has fallen
   * or fled (none standing, none to come): its archers and horse no longer wait behind nothing. In the
   * longer battles a passive company and such an enemy stood apart until the stall guard (45 s) ended it.
   * @param {any} g
   */
  function lineGone(g) {
    if (g.enemyFootHolds !== 'holding') return;
    const foot = (r) => CL.content.troop(r.troop || r)?.role === 'infantry';
    if (g.enemies.some((e) => e.alive && !e.routing && e.role === 'infantry') || g.enemyReserve?.some(foot)) return;
    g.enemyFootHolds = 'gone';
    for (const role of Object.keys(g.enemyOrders)) g.enemyOrders[role] = 'charge';
    CL.diag.log('info', 'Enemy line gone: the rest come on', { t: g.t });
  }

  /**
   * V2-T2: when the hero falls, nobody is left to give orders or to follow, so the company fights on
   * by itself: every group charges (once; the player may still give new orders). Before this, soldiers
   * on Follow formed up round the fallen hero and those on Hold stayed put, and a battle could stall.
   * @param {any} g
   */
  function heroDownOrders(g) {
    if (g.hero.alive || g.heroDownNote || !g.allies.some((a) => a.alive && !a.outside)) return;
    g.heroDownNote = true;
    for (const grp of Object.keys(g.orders)) g.orders[grp] = 'charge';
    CL.ui.message('You are down! Your sergeants take over: the company charges');
    CL.diag.log('info', 'Hero down: the company charges');
  }

  /**
   * V2-T2 safety net: if nobody has landed a blow for STALL seconds and nobody is left to come, the
   * battle can't go on: the enemies still standing slip away (beaten, no kill credit, as when they rout).
   * @param {any} g
   */
  function stallGuard(g) {
    if (g.duel) return; // a bout is fought out: nobody slips away (or keeping away would win it)
    // P9-B5: in a shared battle the whole army withdraws, its reserves with it (they could wait for ever).
    if (g.t - (g.lastBlowAt ?? 0) < BATTLE.stall || (g.enemyReserve?.length && !g.share)) return;
    if (g.siege?.side === 'attack') { // P17-18: before a wall it is the besiegers who give up, not the garrison
      g.siege.calledOff = true;
      CL.ui.message('Nobody goes for the wall. The assault is called off');
      return CL.party.endBattle(false);
    }
    const left = g.enemies.filter((e) => e.alive);
    if (!left.length || !(g.hero.alive || g.allies.some((a) => a.alive))) return;
    for (const e of left) CL.morale.leave(g, e);
    if (g.share) g.enemyReserve = [];
    // B-01: also with waves still to come (before, a stuck pair could hold the next wave back for ever).
    g.lastBlowAt = g.t;
    CL.ui.message(g.wave < g.totalWaves ? 'Neither side will close. Those ones slip away, and more come on' : 'Neither side will close. The enemy slips away');
    CL.diag.log('warn', 'Battle stalled: the enemy withdrew', { left: left.length, t: g.t });
  }

  /** Change the active-unit cap (Settings / debug panel); takes effect from the next battle. */
  function setActiveCap(n) {
    if (!BATTLE.capChoices.includes(n)) return false;
    BATTLE.activeCap = n;
    CL.diag.log('info', 'Battle size set', { activeCap: n });
    return true;
  }

  /** Select a unit group and/or issue an order to the selected group. */
  /**
   * Select a division and/or give it an order (layer 2, P9-B4: by division; the default divisions are the
   * roles, so a company that never changed them commands its infantry, archers and cavalry as before).
   */
  function order(group, cmd) {
    const g = game();
    if (group) g.group = group;
    const D = CL.divisions;
    const div = g.group;
    const role = D.roleOf(div);
    const plain = { infantry: 'infantry', archer: 'archers', cavalry: 'cavalry' };
    const named = D.name(CL.campaign, div);
    if (cmd && !D.members(g, div).length) {
      // An order nobody can carry out says so (V2-08a; GDD §7 shows cavalry as unavailable).
      CL.ui.message(div === role ? `No ${plain[role]} in this battle` : `Nobody in ${named} in this battle`);
      return;
    }
    if (cmd) {
      g.orders[div] = cmd;
      g.waiting = null; // P17-08: the order they waited for
      CL.assault?.ordered(g, div); // P17-18: they no longer wait for the gate
      CL.drill?.ordered(g, cmd);
      if (g.fightSteps) g.fightSteps.given[cmd] = true; // P13-03: the order the first fight's prompt asked for
      if (cmd === 'hold') {
        for (const a of D.members(g, div)) {
          a.holdX = a.x;
          a.holdY = a.y;
        }
        CL.formations.closeUp(g, div); // a formed division closes up (P7-11, P9-B4)
      }
      // A shaken group takes the order but can't carry it out yet (V2-08b; design §8.5).
      const mood = CL.morale.word(g, 'ally', role);
      if (mood === 'routing') CL.ui.message(`${named} are routing: Rally them first (${CL.keys.of('rally')})`);
      else if (mood === 'falling back') CL.ui.message(`${named} are falling back: they obey once steadied`);
      else CL.ui.message(`${div === role ? div.toUpperCase() : named.toUpperCase()} — ${cmd.toUpperCase()}`);
      CL.diag.log('info', 'Command issued', { group: div, cmd });
    }
    CL.ui.showSelectedGroup(div);
  }

  CL.combat = {
    tickTimers, // P17-08: these three for js/drill.js
    aim,
    opponentsOf, // P16-04: these two for tests/combat-spatial.test.js
    enemyTarget,
    CLIMB,
    SADDLE,
    aimSigma,
    aimMotion,
    aimPointOf,
    AIM_MIN_PX,
    dismount,
    unhorse,
    saddleBlow,
    FLIGHT,
    BOW,
    sweep,
    aimTarget,
    lead,
    MELEE,
    GREAT,
    targetsOf,
    aimOf,
    lands,
    USE_AIM,
    STAGGER,
    KNOCK,
    SHIELD,
    WEAPON_GUARD,
    PARRY,
    GUARD_DELAY,
    guardOf,
    blockArc,
    ENEMY,
    AI,
    BATTLE,
    RESERVES,
    shareOf,
    fieldShare,
    activeCount,
    roomOf,
    roleLimits,
    stackOf,
    scaleOf,
    deployCap,
    setActiveCap,
    reinforce,
    CAVALRY,
    COOLDOWN,
    INPUT_BUFFER,
    DEPLOY_CAP,
    mitigate,
    startBattle,
    spawnWave,
    addEnemy,
    hit,
    startAttack,
    queueAttack,
    ai,
    update,
    order,
  };
})(typeof window !== 'undefined' ? window : globalThis);
