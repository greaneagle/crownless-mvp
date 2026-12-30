/* Crownless seeded randomness and auto-resolve (GDD §7).
 *
 *   Power = Σ(Count × ProfilePower × HealthFactor) × (1 + 0.03 × LeaderTactics)
 *   (from 1.19.0, V2-T2: your company's soldiers count × 1.5 for fighting in ranks behind shields,
 *   as they do in a fought battle since 1.11.0; enemy bands don't)
 *   ProfilePower = HP × damage rate × armour factor, relative to a looter
 *   WinChance(A) = clamp(PowerA² / (PowerA² + PowerB²), 0.1, 0.9)
 *   (from 2.11.0, B-01: powers squared, as Lanchester's law has it for a melee: in a fought battle the
 *   stronger side wins far more often than its share of the strength, and the odds now say so. Before,
 *   a company at 2.5 : 1 was told 71% and won every fight in person.)
 *
 * The winner always takes losses (no guaranteed zero-casualty victories): each of its troops falls
 * with a chance that grows as the fight gets closer. Rolls come from the campaign's seeded RNG
 * (CL.campaign.rngSeed) so outcomes are reproducible from a save. The other named streams
 * (casualties, loot, upkeep; V2-02) are here too: `roll(c, stream)`. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const TIER_POWER = { T1: 1, T2: 1.7, T3: 2.5 }; // Kept for old tools and packs; never used for combat power.
  const ARMOUR_FACTOR = 0.08;
  // A looter's profile is the unit of military strength. The result is intentionally a constant rather
  // than a content lookup: it keeps a pack's unusual troop bounded by the same scale as built-in troops.
  const T1_BASELINE = 45 * (7 / 0.74) * (1 + ARMOUR_FACTOR);
  const SHIELD_FACTOR = 1.5;
  // The hero uses the same profile formula, but one person cannot count as a whole ranked company.
  // This keeps a new shielded Farmhand near the former reference while gear and skills still change
  // their profile-derived result. P11-20's final parity correction is deliberately modest.
  // P12-14: 1.05 → 0.6 with the re-anchoring after P12-13 (one blow, one foe; blows can miss). 0.3 matched
  // parity's lone hero against three looters but quoted a lone reaver at 54% (won 100%): the campaign bot,
  // which fights at 55%, never started (economy: 2.5 wins in 30 days). 0.6: 41.8 wins in 60 days (6.13.0
  // 53.8), renown as before; the lone hero's parity −30 is open. No single weight fits small and big fights.
  // P12-24: kept at 0.6 with the tempo back at 1. 0.3 again mended parity's lone hero (65 against 45) but the
  // Gate C bot then fought nothing in 7 of 12 openings (0.6: none); the lone hero's −22 stays open.
  // P12-27 (the owner, 2026-12-12): 1.0 with the fighters counted (P12-26's fit: the lone hero 54, close 82,
  // outnumbered 11 against fought 65, 100, 5), the opening's contracts made smaller to match.
  const HERO_FACTOR = 1;
  const WIN_CLAMP = [0.1, 0.9];
  // B-01: the square law (2); P12-24: 3, as fought skirmishes are near certain with the tempo at 1. P12-25 tried 6 and 4:
  // both mended the close fight but sank the players who fight in person (docs/changes/p12-25.md), so 3 stays.
  // P12-27 (the owner, 2026-12-12): 4 with the fighters counted (P12-26's fit).
  const ODDS_POWER = 4;
  // P9-T: in a big battle a steady edge tells more surely: the power grows with the weaker side's strength,
  // from the square law at a skirmish (20 and less) to BIG.power at a battle (BIG.at and more). The fought big
  // battles ran 29–37 points over the square law's odds (P9-B2's open item).
  const BIG = { from: 20, at: 80, power: 4.2 };
  // V2-T2: soldiers of the company count this much more (ranks, shields and cover: fought battles
  // since 1.11.0 are far kinder to a company than auto-resolve was, SC-37).
  // P12-24: 1.5 → 1.2 with the tempo back at 1.
  const COMPANY = { factor: 1.2 }; // read as COMPANY_FACTOR; an object so a measurement can try another (scripts/parity.js)
  // Winner's per-troop chance to fall: 0.25 × (loser power / winner power), within these bounds
  // (V2-T2: was 0.35, 8–60%; a won fight in person costs far less).
  const WINNER_LOSS = { scale: 0.2, min: 0.05, max: 0.5 };
  // Loser's per-troop chance to fall (for a beaten player party; NPC losers are wiped out).
  const LOSER_LOSS = { scale: 0.6, min: 0.4, max: 0.9 };

  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const troopPowerCache = new Map();
  const reachFactor = (p) => (p.reach >= 65 ? 1.05 : 1);
  /** Ranged fighters do not also make their weapon's melee attacks before the lines meet. */
  const rangedRate = (p, reload) => (p.damage * (p.ranged.hits ?? p.ranged.accuracy) * clamp(p.ranged.range / 62.5, 1, 4)) / Math.max(0.1, reload);
  // P12-14: a melee blow counts by its chance to land (js/combat.js aimOf: the tier, the weapon, the hero's
  // skill), against a looter's, so the unit of strength stays a looter.
  const aimOf = (p) => CL.combat?.aimOf?.({ profile: p }) ?? 1;
  const aimFactor = (p) => (CL.tuning?.get('melee.accuracy') === false ? 1 : aimOf(p) / aimOf(CL.profile.resolve({ troop: 'looter' })));
  const profileRate = (p, cooldown) => (p.ranged ? rangedRate(p, cooldown) : (p.damage / Math.max(0.1, cooldown)) * reachFactor(p) * aimFactor(p));
  // P12-14: the hero's and the company's weights in the odds, in Debug (Odds) to measure against fought battles.
  CL.tuning?.register('odds.hero', { group: 'Odds', label: 'The hero counts', unit: '×', help: "P12-14: the hero's profile strength in Simulate's odds is multiplied by this.", default: () => HERO_FACTOR, min: 0.2, max: 3, step: 0.05, kind: 'number' });
  CL.tuning?.register('odds.company', { group: 'Odds', label: 'Soldiers of the company count', unit: '×', help: "P12-14: each soldier of yours counts this much more than an enemy's of the same kind in Simulate's odds (ranks and shields).", default: () => COMPANY.factor, min: 0.5, max: 3, step: 0.05, kind: 'number' });
  CL.tuning?.register('odds.power', { group: 'Odds', label: 'Numbers count (skirmish)', unit: 'power', help: "P12-14: the odds compare each side's strength raised to this power in a skirmish (Lanchester's square law is 2); a big battle's rises toward the battle power.", default: () => ODDS_POWER, min: 1, max: 8, step: 0.1, kind: 'number' });
  // P12-25: an assault on a wall's own power (P9-B5 tuned it at the square law; 6.24.0 moved it with ODDS_POWER).
  const WALLS_POWER = 3; // kept as 6.24.0 had it (5 quoted the defence over what it fights)
  CL.tuning?.register('odds.walls', { group: 'Odds', label: 'Numbers count (walls)', unit: 'power', help: "P12-25: the odds of an assault on a fort's walls compare each side's strength raised to this power.", default: () => WALLS_POWER, min: 1, max: 8, step: 0.1, kind: 'number' });
  // P12-26: Lanchester's square law counts a side's numbers as well as its strength: a lone hero is struck by
  // three looters at once, a band twice the size has twice the blows. Each side's strength is multiplied by its
  // number of fighters raised to this power (0: numbers count only through the summed strength, as before).
  // P12-27 (the owner, 2026-12-12): on, at the square law's 1.
  const NUMBERS = 1;
  CL.tuning?.register('odds.numbers', { group: 'Odds', label: 'Fighters count', unit: 'power', help: "P12-26: each side's strength in the odds is multiplied by its number of fighters raised to this power (Lanchester's square law is 1; 0 leaves the summed strength alone).", default: () => NUMBERS, min: 0, max: 1.5, step: 0.05, kind: 'number' });
  // P12-26: the least odds an assault on walls is quoted (the clamp's floor elsewhere stays WIN_CLAMP[0]).
  CL.tuning?.register('odds.wallsLeast', { group: 'Odds', label: 'An assault on walls, at least', unit: 'odds', help: "P12-26: the odds of an assault on a fort's walls are never quoted below this.", default: () => WIN_CLAMP[0], min: 0.02, max: 0.5, step: 0.01, kind: 'number' });
  // P12-27: an assault on walls counts its fighters by its own setting (0: as before), so the world's sieges keep the
  // odds P9-B5 and P12-25 tuned when the field counts them.
  CL.tuning?.register('odds.wallsNumbers', { group: 'Odds', label: 'Fighters count (walls)', unit: 'power', help: "P12-27: an assault on a fort's walls multiplies each side's strength by its fighters raised to this power (0: the summed strength alone).", default: 0, min: 0, max: 1.5, step: 0.05, kind: 'number' });
  const numbersPower = () => CL.tuning?.get('odds.numbers') ?? NUMBERS;
  /** P12-26: a side's strength as the odds weigh it, its fighters counted (`odds.numbers`; 0: the strength itself). */
  const counted = (power, fighters) => (numbersPower() > 0 && fighters > 0 ? power * fighters ** numbersPower() : power);
  const wallsPower = () => CL.tuning?.get('odds.walls') ?? WALLS_POWER;
  const skirmishPower = () => CL.tuning?.get('odds.power') ?? ODDS_POWER;
  const heroFactor = () => CL.tuning?.get('odds.hero') ?? HERO_FACTOR;
  const companyFactor = () => CL.tuning?.get('odds.company') ?? COMPANY.factor;

  // ---- Seeded RNG (mulberry32), state kept in the campaign so it is saved ----

  function next(c = CL.campaign) {
    c.rngSeed = (c.rngSeed + 0x6d2b79f5) >>> 0;
    let t = c.rngSeed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  const int = (c, lo, hi) => lo + Math.floor(next(c) * (hi - lo + 1));
  // New-campaign seed from the clock (not Math.random, so other rolls are untouched).
  const newSeed = () => (Date.now() ^ Math.floor(performance.now() * 1000)) >>> 0;

  // ---- Named random streams (V2-02, design §24.8) ----
  // The world stream is `rngSeed` above: world parties, skirmishes, contract offers, auto-resolve
  // and retreat. Each other campaign roll has its own stream in `c.rng`, so one system's rolls
  // never reshuffle another's, and the same save replays the same outcomes:
  //   casualties  who dies and who is wounded after a fought battle (auto-resolve rolls all of its
  //               outcome, its casualties included, on the world stream, as before)
  //   loot        battle loot, and the item taken on capture
  //   upkeep      desertion
  //   names       soldiers' names (V2-03)
  // Moment-to-moment rolls inside a fought battle (aim, AI timing) stay unseeded: they depend on the
  // player's real-time input anyway. News and cosmetics never use any of these.
  /** @type {Array<keyof Campaign["rng"]>} */
  const STREAMS = ['casualties', 'loot', 'upkeep', 'names', 'recruits']; // recruits: who answers a hire (P10-09)

  /** A stream's starting seed from the campaign seed and the stream's name (FNV-1a, then mixed). */
  function streamSeed(base, name) {
    let h = (0x811c9dc5 ^ base) >>> 0;
    for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193) >>> 0;
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  }

  /** Every named stream's seed, derived from one campaign seed. */
  const streamSeeds = (base) => Object.fromEntries(STREAMS.map((s) => [s, streamSeed(base >>> 0, s)]));

  /** Next number in [0, 1) from a named stream (mulberry32; the state lives in c.rng, so it is saved). */
  function roll(c, stream) {
    if (!c.rng) c.rng = streamSeeds(c.rngSeed);
    if (!Number.isInteger(c.rng[stream])) c.rng[stream] = streamSeed(c.rngSeed, stream);
    c.rng[stream] = (c.rng[stream] + 0x6d2b79f5) >>> 0;
    let t = c.rng[stream];
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // ---- Power ----

  /** One troop's profile-derived military facts, cached until a pack or world changes active content. */
  function troopStats(id) {
    const key = `${id}|${CL.tuning?.summary() ?? ''}`; // P12-14: Debug's tempo and accuracy change a troop's strength
    if (troopPowerCache.has(key)) return troopPowerCache.get(key);
    const t = CL.content.troop(id);
    const p = CL.profile.resolve({ troop: id });
    const stats = {
      power: clamp((p.hp * profileRate(p, p.ranged?.cooldown ?? p.cooldown.ai) * (1 + ARMOUR_FACTOR * p.armor)) / T1_BASELINE, 0.1, 12),
      role: t.role,
      brace: p.brace,
      shield: p.canBlock,
      heavy: p.armor >= 6 && p.speed <= 88,
    };
    troopPowerCache.set(key, stats);
    return stats;
  }

  /** One troop's profile-derived power. */
  const troopPower = (id) => troopStats(id).power;

  /** Power of a troop table { troopId: count }. */
  function troopsPower(troops) {
    let p = 0;
    for (const [id, n] of Object.entries(troops || {})) p += n * troopPower(id);
    return p;
  }

  function heroPower(c = CL.campaign, weight = heroFactor()) {
    const h = CL.profile.resolve({ hero: c, equipment: CL.gear.kitFor(c, c.equipment, CL.gear.bestLoadout(c)), carried: c.equipment }); // P11-01: the hero's profile; P11-02: in the loadout they fight with
    // A hero's ranged profile has its skill-, load- and armour-adjusted draw or reload time.
    const rate = profileRate(h, h.ranged?.draw ?? h.ranged?.cooldown ?? h.cooldown.hero);
    return clamp((h.hp * rate * (1 + ARMOUR_FACTOR * h.armor)) / T1_BASELINE, 0.1, 20) * weight * (h.canBlock ? SHIELD_FACTOR : 1);
  }

  /** P12-26: how many fight on a troop table's side. */
  const bodies = (troops) => Object.values(troops || {}).reduce((n, k) => n + k, 0);
  /** P12-26: the player's fighters besides the soldiers: the hero and the companions who are fit. */
  const playerExtra = (c = CL.campaign) => 1 + (CL.companion?.fit?.() ? 1 : 0) + (CL.retinue?.fighters?.(c)?.length ?? 0);
  /** P12-26: the player's fighters: the hero, fit companions and the healthy soldiers. */
  const playerBodies = (c = CL.campaign) => playerExtra(c) + c.roster.filter((s) => s.woundedUntil === null).length;

  /** Healthy company soldiers by troop, for a composition estimate. */
  function playerTroops(c = CL.campaign) {
    const troops = {};
    for (const s of c.roster) if (s.woundedUntil === null) troops[s.troop] = (troops[s.troop] || 0) + 1;
    return troops;
  }

  /** The player's fighting power: healthy soldiers plus the hero, boosted by Tactics. */
  // P12-27: the hero's weight in the world's own judgements (a band's chase, intimidation, an army's and a host's
  // strength, a battle's XP), as P12-14 tuned them; Simulate's odds weigh the hero by `odds.hero` (oddsStrength).
  const WORLD_HERO = 0.6;
  function playerPower(c = CL.campaign, heroWeight = WORLD_HERO) {
    let p = heroPower(c, heroWeight);
    for (const s of c.roster) if (s.woundedUntil === null) p += troopPower(s.troop) * companyFactor() * (CL.blacksmith?.powerFactor(s) ?? 1) * (CL.traits?.power(s) ?? 1); // fine kit (P7-03), trait (P7-07)
    p += CL.companion?.power(c) || 0; // Mara, if she is fit
    p += CL.retinue?.power(c) || 0; // the other companions with you (P7-06)
    return p * (1 + CL.character.effect('tactics', c)); // P12-09: at most +30%, at the ceiling
  }

  /** P12-27: the company's strength as Simulate's odds weigh it (the hero at `odds.hero`). */
  const oddsStrength = (c = CL.campaign) => playerPower(c, heroFactor());

  const roles = (troops) => {
    const out = { total: 0, foot: 0, cavalry: 0, archer: 0, brace: 0 };
    for (const [id, n] of Object.entries(troops || {})) {
      const t = troopStats(id);
      out.total += n;
      if (t.role === 'infantry') out.foot += n;
      if (t.role === 'cavalry') out.cavalry += n;
      if (t.role === 'archer') out.archer += n;
      if (t.brace) out.brace += n;
    }
    for (const key of Object.keys(out)) if (key !== 'total') out[key] = out.total ? out[key] / out.total : 0;
    return out;
  };

  /**
   * P11-14's consistently measured counters. Each modifier is proportional to both sides' relevant
   * share, so a mixed army receives only a mixed benefit. The cap keeps a content pack from creating a
   * one-line auto-resolve answer.
   */
  function composition(ownTroops, otherTroops) {
    const own = roles(ownTroops);
    const other = roles(otherTroops);
    const effects = [];
    const add = (amount, text) => {
      if (amount >= 0.01) effects.push({ amount, text });
    };
    add(0.15 * own.brace * other.cavalry, 'spears blunt enemy horse');
    add(0.1 * own.cavalry * other.archer * Math.max(0, 1 - other.foot), 'horse ride down archers without a foot screen');
    const modifier = clamp(1 + effects.reduce((n, e) => n + e.amount, 0), 1, 1.15);
    return { modifier, effects, roles: own };
  }

  /** A read-only estimate shared by displayed odds, the roll and off-screen fights. */
  // P17-19: `hero`: this is a battle of the player's own, and the hero's part of `ownPower` (fieldOdds); without it,
  // a fight between others or a detachment's, by the law as it was.
  // P12-26: `ownExtra`/`otherExtra` fighters not in the tables (the hero and companions: playerExtra).
  function estimate(ownTroops, otherTroops, ownPower = troopsPower(ownTroops), otherPower = troopsPower(otherTroops), walls = false, ownExtra = 0, otherExtra = 0, hero = null) {
    const own = composition(ownTroops, otherTroops);
    const other = composition(otherTroops, ownTroops);
    const pa = ownPower * own.modifier;
    const pb = otherPower * other.modifier;
    const [na, nb] = [bodies(ownTroops) + ownExtra, bodies(otherTroops) + otherExtra];
    return { ownPower: pa, otherPower: pb, ownBase: ownPower, otherBase: otherPower, ownBodies: na, otherBodies: nb, ownEffects: own.effects, otherEffects: other.effects, odds: hero == null || walls ? winChance(pa, pb, walls, na, nb) : fieldOdds(pa, pb, na, nb, hero * own.modifier), field: hero != null && !walls };
  }

  /**
   * P17-12: a chance in words, always beside its number: the same five everywhere. By the rounded number
   * the player reads, so the word and the number never disagree.
   */
  const RISK = [
    [85, 'safe'],
    [60, 'likely'],
    [45, 'even'],
    [35, 'risky'],
  ];
  const LOSE = 'you will probably lose';
  /** @param {number} odds 0 to 1 @param {string} [bad] the last word, where losing is not the word for it */
  const riskWord = (odds, bad = LOSE) => RISK.find(([from]) => Math.round(odds * 100) >= from)?.[1] ?? bad;
  /** "Likely: about 70% to win". @param {number} odds @param {string} [what] @param {string} [bad] */
  function riskLine(odds, what = 'to win', bad = LOSE) {
    const w = riskWord(odds, bad);
    return `${w[0].toUpperCase()}${w.slice(1)}: about ${Math.round(odds * 100)}% ${what}`;
  }

  /**
   * P12-26: the odds the battle AI plans by (Auto's setup, js/prep.js; the enemy's, js/combat.js enemyPlan):
   * the sums and thresholds it was tuned on (P11-14, P12-24), whatever Simulate's odds are set to in Debug.
   * Pass the player's power from playerPower(c, PLAN.hero).
   */
  const PLAN = { hero: 0.6, power: 3 };
  function planOdds(ownTroops, otherTroops, ownPower, otherPower) {
    const pa = ownPower * composition(ownTroops, otherTroops).modifier;
    const pb = otherPower * composition(otherTroops, ownTroops).modifier;
    const k = oddsPowerFrom(PLAN.power, pa, pb);
    return clamp(pa ** k / Math.max(1e-9, pa ** k + pb ** k), WIN_CLAMP[0], WIN_CLAMP[1]);
  }
  /** P12-27: the world's own fights, neither side the player's (armies, patrols' skirmishes, a siege's relief),
   * keep the odds the kingdoms were balanced on (6.26.0's: the cube, the fighters uncounted), as the AI's plan does. */
  const worldOdds = planOdds;

  const clearProfileCache = () => troopPowerCache.clear();
  // Data scripts load before game logic. Warm the built-in table once; packs and worlds explicitly clear
  // this small cache after they replace or merge content.
  const warmProfileCache = () => Object.keys(CL.content.table('troops')).forEach(troopStats);

  /**
   * Why the odds are what they are (V2-07, "Simulate ... with reasons"): each side's strength, part by
   * part, in the same units as playerPower and troopsPower. Lines of plain text.
   */
  function explain(c, enemyTroops, estimateForBattle = null) {
    const own = [];
    own.push(`your hero ${heroPower(c).toFixed(1)}`);
    let wounded = 0;
    for (const s of c.roster) {
      if (s.woundedUntil !== null) wounded++;
    }
    for (const [id, n] of Object.entries(playerTroops(c))) own.push(`${CL.count(n, CL.content.troop(id).name)} ${(n * troopPower(id) * companyFactor()).toFixed(1)}`);
    const mara = CL.companion?.power(c) || 0;
    if (mara) own.push(`your companion ${mara.toFixed(1)}`);
    const others = CL.retinue?.power(c) || 0;
    if (others) own.push(`your other companions ${others.toFixed(1)}`);
    const tactics = CL.character.effect('tactics', c);
    const assessed = estimateForBattle || estimate(playerTroops(c), enemyTroops, oddsStrength(c), troopsPower(enemyTroops), false, playerExtra(c), 0, heroPart(c));
    const pp = assessed.ownPower;
    const pe = assessed.otherPower;
    const foes = Object.entries(enemyTroops).map(([id, n]) => `${CL.count(n, CL.content.troop(id).name)}`);
    const lines = [`Your side ${pp.toFixed(1)}: ${own.join(', ')}${tactics ? `, then +${Math.round(tactics * 100)}% for Tactics` : ''}. Soldiers count a fifth more for fighting in ranks.`];
    if (wounded) lines.push(`${wounded} wounded soldier${wounded === 1 ? '' : 's'} sat it out.`);
    lines.push(`Their side ${pe.toFixed(1)}: ${foes.join(', ')}.`);
    for (const e of assessed.ownEffects) lines.push(`Your ${e.text}.`);
    for (const e of assessed.otherEffects) lines.push(`Their ${e.text}.`);
    if (assessed.field) lines.push(`Odds ${Math.round(assessed.odds * 100)}%: ${assessed.ownBodies <= 1 ? 'alone, what counts most is how many come at you at once' : 'an enemy with four fifths to nine tenths of your strength is an even fight, and a small edge decides more surely the bigger the battle'} (kept between 10% and 90%).`);
    else lines.push(`Odds ${Math.round(assessed.odds * 100)}%: ${numbersPower() > 0 ? `each side's strength counts its fighters too${assessed.ownBodies && assessed.otherBodies ? ` (${assessed.ownBodies} against ${assessed.otherBodies})` : ''}: many strike at once. ` : ''}The stronger side wins more often than its share of the strength, and more surely still in a big battle (kept between 10% and 90%).`);
    return lines;
  }

  const oddsPowerFrom = (s, pa, pb) => s + (Math.max(BIG.power, s) - s) * clamp((Math.min(pa, pb) - BIG.from) / (BIG.at - BIG.from), 0, 1);
  const oddsPower = (pa, pb) => oddsPowerFrom(skirmishPower(), pa, pb);
  /** `walls`: an assault on a stretch of wall (js/sieges.js) keeps the square law it was tuned on (P9-B5). */
  // P12-26: `na`, `nb`: each side's fighters, when known; with `odds.numbers` above 0 they multiply the strength.
  const winChance = (pa, pb, walls = false, na = null, nb = null) => {
    const k = walls ? wallsPower() : oddsPower(pa, pb);
    const m = walls ? (CL.tuning?.get('odds.wallsNumbers') ?? 0) : numbersPower(); // P12-27: the walls keep their own (fighters uncounted)
    const [sa, sb] = m > 0 && na > 0 && nb > 0 ? [pa * na ** m, pb * nb ** m] : [pa, pb];
    const [a, b] = [sa ** k, sb ** k];
    return clamp(a / Math.max(1e-9, a + b), walls ? (CL.tuning?.get('odds.wallsLeast') ?? WIN_CLAMP[0]) : WIN_CLAMP[0], WIN_CLAMP[1]);
  };

  // P17-19: your own battles in the field have odds of their own, fitted to 3,000 fought by scripts/odds-lab.js
  // (companies of 1 to 90, battle sizes 40 to 200). What decides them is the strength of the two sides, not the
  // heads: an enemy with four fifths to nine tenths of your strength is an even fight, and the bigger the battle the more
  // surely a small edge tells. `from` to `to`: the fighters on the smaller side between which `steep` and
  // `even` go from their first value to their second. `hero`: the part of the hero's strength that tells
  // among others. `modest`: small fights are quoted a little low, so that fighting them yourself does a little better
  // than the number (B-01's aim), gone by some 16 fighters. The odds do not know the battle size: the fight itself is the same at any (js/combat.js
  // startBattle, js/morale.js reserveOf), so Simulate has one answer on every device.
  const FIELD = { from: 5, to: 50, steep: [7.1, 24.4], even: [-0.13, -0.15], hero: 0.65, modest: { by: 0.12, until: 0.5 } };
  // Alone, what tells is how many come at you: they won 99, 64, 14 and 0% against 2, 3, 4 and 5 looters.
  const ALONE = { steep: 5.7, even: -0.53, foe: 0.32, heads: 1.18 };
  /**
   * The odds of a battle of yours in the field. @param {number} pa your side's strength @param {number} pb theirs
   * @param {number} na your fighters @param {number} nb theirs @param {number} [hero] the hero's part of `pa`
   */
  function fieldOdds(pa, pb, na, nb, hero = 0) {
    if (!(pa > 0)) return WIN_CLAMP[0];
    if (!(pb > 0)) return WIN_CLAMP[1];
    let z;
    if (na <= 1) z = ALONE.steep * (Math.log(pa) - ALONE.foe * Math.log(pb) - ALONE.heads * Math.log(Math.max(1, nb)) + ALONE.even);
    else {
      const x = clamp(Math.log(Math.max(1, Math.min(na, nb)) / FIELD.from) / Math.log(FIELD.to / FIELD.from), 0, 1);
      const at = ([a, b]) => a + (b - a) * x;
      const shade = FIELD.modest.by * Math.max(0, 1 - x / FIELD.modest.until);
      z = at(FIELD.steep) * (Math.log(Math.max(0.1, pa - (1 - FIELD.hero) * hero) / pb) + at(FIELD.even) - shade);
    }
    return clamp(1 / (1 + Math.exp(-z)), WIN_CLAMP[0], WIN_CLAMP[1]);
  }
  /** P17-19: the hero's part of oddsStrength. */
  const heroPart = (c = CL.campaign) => heroPower(c) * (1 + CL.character.effect('tactics', c));
  /** P17-19: the odds of your company, as it stands, against these troops, with nobody else near. */
  const companyOdds = (c, troops) => estimate(playerTroops(c), troops, oddsStrength(c), troopsPower(troops), false, playerExtra(c), 0, heroPart(c)).odds;

  const lossChance = (spec, ownPower, otherPower) => clamp(spec.scale * (otherPower / ownPower), spec.min, spec.max);

  /**
   * Roll which of `units` fall. `units` is a list of anything; at least one falls when `atLeastOne`
   * (the winner of a real fight is never untouched).
   */
  function rollFallen(c, units, chance, atLeastOne, factor = null) {
    const fallen = units.filter((u) => next(c) < (factor ? Math.min(1, chance * factor(u)) : chance)); // factor: a soldier's trait (P7-07)
    if (atLeastOne && units.length && !fallen.length) fallen.push(units[Math.floor(next(c) * units.length)]);
    return fallen;
  }

  /** Expand { id: n } into ['id', 'id', …] and back. */
  const expand = (troops) => Object.entries(troops).flatMap(([id, n]) => Array(n).fill(id));
  function collapse(list) {
    const out = {};
    for (const id of list) out[id] = (out[id] || 0) + 1;
    return out;
  }

  /** Remove `fallen` (a list of troop ids) from a troop table, in place. */
  function removeTroops(troops, fallen) {
    for (const id of fallen) {
      troops[id] -= 1;
      if (troops[id] <= 0) delete troops[id];
    }
  }

  /** Off-screen fight between two NPC parties. Loser is destroyed; winner suffers attrition. */
  function resolveParties(c, a, b) {
    const estimated = estimate(a.troops, b.troops);
    const [pa, pb] = [estimated.ownPower, estimated.otherPower];
    const aWins = next(c) < estimated.odds;
    const [winner, loser] = aWins ? [a, b] : [b, a];
    const [pw, pl] = aWins ? [pa, pb] : [pb, pa];
    const fallen = rollFallen(c, expand(winner.troops), lossChance(WINNER_LOSS, pw, pl), true);
    removeTroops(winner.troops, fallen);
    return { winner, loser, winnerLosses: fallen.length };
  }

  CL.autoresolve = {
    LOSE,
    riskWord,
    riskLine,
    TIER_POWER,
    ARMOUR_FACTOR,
    COMPANY,
    get COMPANY_FACTOR() {
      return companyFactor();
    },
    heroPower,
    playerTroops,
    bodies,
    counted,
    playerExtra,
    playerBodies,
    troopPower,
    clearProfileCache,
    WINNER_LOSS,
    LOSER_LOSS,
    next,
    int,
    newSeed,
    STREAMS,
    streamSeed,
    streamSeeds,
    roll,
    troopsPower,
    playerPower,
    oddsStrength,
    WORLD_HERO,
    composition,
    estimate,
    PLAN,
    planOdds,
    worldOdds,
    explain,
    winChance,
    FIELD,
    ALONE,
    fieldOdds,
    heroPart,
    companyOdds,
    ODDS_POWER,
    BIG,
    oddsPower,
    lossChance,
    rollFallen,
    expand,
    collapse,
    removeTroops,
    resolveParties,
  };
  warmProfileCache();
})(typeof window !== 'undefined' ? window : globalThis);
