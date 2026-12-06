// @ts-check
/* Crownless sight on the world map (P7-04): who can see whom.
 *
 * A party sees as far as its template's `detection` (map units, gameplay distance); the company sees
 * PLAYER_SIGHT. Both are scaled by the moment and the ground, never rolled:
 *   night (20:00–05:00)                 × NIGHT        everyone sees less in the dark
 *   the watcher on hills or mountains   × HIGH_GROUND  a view from above
 *   the watched in a forest             × FOREST       trees hide
 * and, for parties looking for the company, by how easy the company is to spot:
 *   its size                            × 0.7 (alone) up to × 1.3 (twenty), a long column shows
 *   the Hide stance (in a forest, standing still)  × HIDDEN
 * A sighting is remembered: parties chase where they last saw you, then search there (js/parties.js);
 * the map shows the parties the company sees and a faded mark where it last saw the rest (js/render.js).
 * Story bands and the caravan you escort are always shown, so nothing a quest needs is ever lost.
 *
 * P10-08: sight that grows (the world's `sight` numbers, data/world_map.js). The company sees
 * `base` map units, times the scout follower's 1.5 (js/scout.js), and further by each point of
 * Pathfinding, with Mara riding along (a scout) and on a horse. Its other eyes: each fort or town
 * you hold watches its own circle, and each of your patrols out on the map (js/detachments.js) its
 * own. Night, high ground and forest scale every one of them as above. The map draws what none of
 * them reaches a little darker (js/render.js, unless reduced effects).
 *
 * P12-10 (D-P12f): sight rebalanced so you usually see what is near in time to choose. The world's
 * `sight` row holds every number (base 16; your night 0.8 and forest 0.75; Mara 20%; forts 15, towns
 * 12, patrols 12), each a Debug value (Tuning: Sight). Pathfinding's share is on the rank contract
 * (data/character.js rankEffects.sightRange). Parties looking for you keep their own night and forest
 * (`npc`: 6.9.0's 0.6), so they do not see further because you do; and the company's radius, all its
 * multipliers together, never passes `ceiling` × base. The scout's warnings and route estimates, the
 * map's parties and its fog all read these same radii. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const PLAYER_SIGHT = 16; // map units (P12-10; the world's `sight.base` over it)
  const NIGHT = { from: 20, to: 5, factor: 0.6 }; // the hours; `factor` is the parties' (P12-10: `npc.night`)
  const HIGH_GROUND = 1.3;
  const FOREST = 0.6; // the parties' (P12-10: `npc.forest`); the company's is the world's `sight.forest`
  const HIDDEN = 0.4;
  const SIZE = { alone: 0.7, perSoldier: 0.03, max: 1.3 };
  const MEMORY_DAYS = 1; // how long the map keeps a faded mark where a party was last seen
  /** For tests of other systems: `rules: false` is sight as before 2.14 (a party sees as far as its
   * detection; the company sees everything). */
  const options = { rules: true };

  /** The hour of the campaign day (0–24). @param {number} day */
  const hourOf = (day) => (((day % 1) + 1) % 1) * 24;
  /** Is it night? @param {number} day */
  const isNight = (day) => {
    const h = hourOf(day);
    return h >= NIGHT.from || h < NIGHT.to;
  };

  const terrain = (x, y) => CL.world.terrainAt(x, y);
  const high = (x, y) => ['hills', 'mountain'].includes(terrain(x, y));
  const inForest = (x, y) => terrain(x, y) === 'forest';

  /**
   * The scale on a watcher's sight from the moment and the ground: the company's eyes (P12-10: its own
   * night and forest), or with `npc` a party looking for the company (6.9.0's).
   */
  function factor(day, from, to, npc = false) {
    const R = rules();
    const N = npc ? R.npc || {} : R;
    let f = 1;
    if (isNight(day)) f *= N.night ?? NIGHT.factor;
    if (high(from.x, from.y)) f *= R.highGround ?? HIGH_GROUND;
    if (inForest(to.x, to.y)) f *= N.forest ?? FOREST;
    return f;
  }
  /** P12-10: a party's scale looking for the company. */
  const npcFactor = (day, from, to) => factor(day, from, to, true);

  /** Can the company hide here (a forest, not travelling)? @param {Campaign} c */
  const canHide = (c) => !c.world.location && inForest(c.world.x, c.world.y) && !CL.game?.travel;

  /** Is the company hidden right now? @param {Campaign} c */
  const hidden = (c) => Boolean(c.world.hidden) && canHide(c);

  /** Take or break the Hide stance. Returns whether hidden now. @param {Campaign} c */
  function setHidden(c, on) {
    if (on && canHide(c)) c.world.hidden = true;
    else delete c.world.hidden; // only kept while true, so older saves read back unchanged
    return Boolean(c.world.hidden);
  }

  /** How easy the company is to spot: its size, and the Hide stance. @param {Campaign} c */
  function visibility(c) {
    const people = c.roster.length + (CL.companion?.slots(c) || 0);
    const size = Math.min(SIZE.max, SIZE.alone + SIZE.perSoldier * people);
    return size * (hidden(c) ? HIDDEN : 1);
  }

  /** How far a party can see the company from where it is now. @param {Campaign} c */
  function partyRange(c, p, day = c.day) {
    const t = CL.content.get('party_templates', p.template);
    return options.rules ? t.detection * npcFactor(day, p, c.world) * visibility(c) : t.detection;
  }

  /** Does a party see the company? @param {Campaign} c */
  const partySees = (c, p, day = c.day) => CL.world.mapDist(p.x, p.y, c.world.x, c.world.y) <= partyRange(c, p, day);

  /** P10-08: the world's sight numbers, over the defaults; P12-10: each a Debug value over those. */
  const DEFAULTS = { base: PLAYER_SIGHT, night: 0.8, forest: 0.75, highGround: HIGH_GROUND, companion: 0.2, horse: 0.1, holdings: { fort: 15, town: 12 }, detachment: 12, ceiling: 2.5, npc: { night: NIGHT.factor, forest: FOREST } };
  const world = () => ({ ...DEFAULTS, ...(CL.world?.map?.().sight || {}) });
  // P12-10 (P12-01): every value in Debug's Tuning, its default the world's.
  const TUNED = [
    ['base', 'Company sight (map units)', 4, 40, 0.5],
    ['night', 'Your sight at night ×', 0.2, 1, 0.05],
    ['forest', 'Your sight into a forest ×', 0.2, 1, 0.05],
    ['highGround', 'Sight from high ground ×', 1, 2, 0.05],
    ['companion', 'Mara’s share', 0, 1, 0.05],
    ['horse', 'A horse’s share', 0, 1, 0.05],
    ['fort', 'A fort you hold watches (map units)', 0, 40, 0.5],
    ['town', 'A town you hold watches (map units)', 0, 40, 0.5],
    ['detachment', 'Your patrols watch (map units)', 0, 40, 0.5],
    ['ceiling', 'The company’s most, × base', 1, 5, 0.1],
    ['npcNight', 'Parties’ sight at night ×', 0.2, 1, 0.05],
    ['npcForest', 'Parties’ sight into a forest ×', 0.2, 1, 0.05],
  ];
  const worldValue = (k) => {
    const w = world();
    if (k === 'fort' || k === 'town') return w.holdings?.[k] ?? DEFAULTS.holdings[k];
    if (k === 'npcNight') return w.npc?.night ?? DEFAULTS.npc.night;
    if (k === 'npcForest') return w.npc?.forest ?? DEFAULTS.npc.forest;
    return w[k];
  };
  for (const [k, label, min, max, step] of TUNED) CL.tuning?.register(`sight.${k}`, { group: 'Sight', label, help: `P12-10: the world's sight.${k} (data/world_map.js) until changed here.`, default: () => worldValue(k), min, max, step, kind: 'number' });
  const tuned = (k) => CL.tuning?.get(`sight.${k}`) ?? worldValue(k);
  /** The sight numbers in force: the world's, under any Debug value. */
  function rules() {
    const w = world();
    return { ...w, base: tuned('base'), night: tuned('night'), forest: tuned('forest'), highGround: tuned('highGround'), companion: tuned('companion'), horse: tuned('horse'), holdings: { ...w.holdings, fort: tuned('fort'), town: tuned('town') }, detachment: tuned('detachment'), ceiling: tuned('ceiling'), npc: { night: tuned('npcNight'), forest: tuned('npcForest') } };
  }

  /**
   * How far the company sees in the open, by day, on flat ground: the base, the scout follower,
   * Pathfinding, Mara and a horse (P10-08). @param {Campaign} c
   */
  function companyRange(c) {
    const R = rules();
    let r = R.base * (CL.scout?.sightFactor(c) ?? 1); // a scout sees further (P7-02)
    r *= 1 + (c.character ? CL.character.effect('sightRange', c) : 0); // P12-10: Pathfinding on the rank contract
    if (CL.companion?.has(c, 'mara')) r *= 1 + R.companion; // a scout of the old empire
    if (c.equipment?.horse) r *= 1 + R.horse; // a view from the saddle
    return r;
  }

  /** P12-10: the company's radius, all its multipliers together, never past `ceiling` × base. */
  const capped = (r) => Math.min(r, rules().ceiling * rules().base);

  /** How far the company sees a party from where it stands. @param {Campaign} c */
  const playerRange = (c, p, day = c.day) => capped(companyRange(c) * factor(day, c.world, p));

  /**
   * P12-10: one source's radius toward a point (the company's capped), what every reader uses: the
   * parties shown, the scout's warnings and estimates, the fog. @param {{ x: number, y: number, r: number, kind: string }} s
   */
  const reach = (s, day, to) => {
    const r = s.r * factor(day, s, to);
    return s.kind === 'company' ? capped(r) : r;
  };

  /**
   * Everything that watches for you (P10-08), as circles { x, y, r, kind } before night and ground:
   * the company, each fort or town you hold, each of your patrols on the map. @param {Campaign} c
   */
  function sources(c) {
    const R = rules();
    const out = [{ x: c.world.x, y: c.world.y, r: companyRange(c), kind: 'company' }];
    const S = CL.content.table('settlements');
    for (const [sid, h] of Object.entries(c.holdings || {})) {
      const r = R.holdings?.[h.kind];
      if (r && h.holder === CL.realm?.PLAYER && S[sid]) out.push({ x: S[sid].mapX, y: S[sid].mapY, r, kind: 'holding' });
    }
    if (R.detachment) for (const p of c.parties || []) if (p.detachment != null) out.push({ x: p.x, y: p.y, r: R.detachment, kind: 'patrol' });
    return out;
  }

  /** Does the company see this party? Story bands and an escorted caravan always show. @param {Campaign} c */
  function playerSees(c, p, day = c.day) {
    if (p.questTag || p.escortTo || p.detachment != null || !options.rules) return true; // your own patrols always show (P7-05)
    return sources(c).some((s) => CL.world.mapDist(s.x, s.y, p.x, p.y) <= reach(s, day, p));
  }

  /** Note what the company sees now: each party's last-seen spot (saved with the party). @param {Campaign} c */
  function look(c, day = c.day) {
    for (const p of c.parties || []) if (playerSees(c, p, day)) p.seenAt = { x: p.x, y: p.y, day };
  }

  /**
   * What the map may show of a party: { x, y, live } where the company sees it now, or a faded mark
   * where it was last seen (a contract target's is kept however old), or null. @param {Campaign} c
   */
  function shown(c, p, day = c.day) {
    if (playerSees(c, p, day)) return { x: p.x, y: p.y, live: true };
    const s = p.seenAt;
    if (!s) return null;
    if (p.contractId || day - s.day <= MEMORY_DAYS) return { x: s.x, y: s.y, live: false };
    return null;
  }

  CL.sight = { options, PLAYER_SIGHT, DEFAULTS, rules, companyRange, sources, reach, capped, NIGHT, HIGH_GROUND, FOREST, HIDDEN, SIZE, MEMORY_DAYS, hourOf, isNight, factor, npcFactor, canHide, hidden, setHidden, visibility, partyRange, partySees, playerRange, playerSees, look, shown };
})(typeof window !== 'undefined' ? window : globalThis);
