// @ts-check
/* Crownless troop tree, discovered as you play (V2-03b; owner idea 2026-11-17; settles finding F-1).
 *
 * One tree for every troop line (Valedorn, Aurelian, and the neutral and hireable troops), built from
 * the upgrade paths in data/troops.js. What the player knows of each troop is saved in the campaign
 * (`c.troopKnowledge[troopId]`):
 *   (missing)  never met: not shown (an unknown troop between two known ones shows as "?")
 *   'seen'     met in battle, or offered for hire: name and place on the tree only
 *   'owned'    hired, trained or upgraded into: full stats, upgrade costs and XP targets; what it
 *              can be trained into is then at least 'seen' (knowing a troop includes its paths)
 * A faction may name its line on the tree (`lineName` in data/factions.js). Knowledge only grows. It is learned by listening to events (BattleResolved's enemy troops,
 * SoldierRecruited, SoldierPromoted) and from the troops a settlement offers for hire. A debug toggle
 * (CL.game.revealTree, not saved) shows everything for testing.
 *
 * A troop at the end of its path is at its "max tier" (F-1): its XP keeps counting for its record. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const LEVELS = ['seen', 'owned'];
  /** Factions in troop-tree order (W-04: data/factions.js `order`, then by id). */
  const factionOrder = () =>
    Object.values(CL.realm.factionTable())
      .sort((a, b) => (a.order ?? 99) - (b.order ?? 99) || (a.id < b.id ? -1 : 1))
      .map((f) => f.id);

  const troops = () => CL.content.table('troops');
  /** @param {string} id */
  const isTroop = (id) => Boolean(troops()[id]) && id !== 'hero' && !troops()[id].lists; // P11-19: a lists-only fighter is no troop of the tree
  /** Upgrade targets of a troop, main path first. @param {string} id @returns {string[]} */
  const paths = (id) => [troops()[id]?.upgradeTo, troops()[id]?.altUpgradeTo].filter((x) => x && isTroop(x));
  /** Troops that upgrade into this one. @param {string} id */
  const parentsOf = (id) => Object.keys(troops()).filter((t) => isTroop(t) && paths(t).includes(id));
  /** The start of each line: troops nothing upgrades into. */
  const roots = () => Object.keys(troops()).filter((id) => isTroop(id) && !parentsOf(id).length);
  /** At the end of its path (F-1: "max tier"). @param {string} id */
  const maxTier = (id) => paths(id).length === 0;

  /** What the player knows of a troop: 'owned', 'seen' or null. @param {Campaign} c @param {string} id */
  function level(c, id) {
    if (CL.game?.revealTree && isTroop(id)) return 'owned';
    const k = c.troopKnowledge?.[id];
    return LEVELS.includes(k) ? k : null;
  }

  /**
   * Learn about a troop. Knowledge only grows: 'seen' never replaces 'owned'.
   * @param {Campaign} c @param {string} id @param {'seen' | 'owned'} how @returns {boolean} true if this was new
   */
  function learn(c, id, how) {
    if (!isTroop(id) || !LEVELS.includes(how)) return false;
    if (!c.troopKnowledge) c.troopKnowledge = {};
    const was = c.troopKnowledge[id];
    if (was === 'owned' || was === how) return false;
    c.troopKnowledge[id] = how;
    if (how === 'owned') for (const to of paths(id)) learn(c, to, 'seen');
    return true;
  }

  /** The troops a settlement offers for hire are seen (their names are on the hiring buttons). @param {Campaign} c */
  function seeOffers(c) {
    for (const id of CL.party.recruitsHere(c)) learn(c, id, 'seen');
  }

  CL.events.on('BattleResolved', (e, c) => {
    for (const id of /** @type {string[]} */ (e.enemyTroops || [])) learn(c, id, 'seen');
  });
  CL.events.on('SoldierRecruited', (e, c) => learn(c, /** @type {string} */ (e.troop), 'owned'));
  CL.events.on('SoldierPromoted', (e, c) => {
    learn(c, /** @type {string} */ (e.from), 'owned');
    learn(c, /** @type {string} */ (e.to), 'owned');
  });

  /**
   * The tree as the player knows it: one line per faction, each a list of root nodes. Branches with
   * nothing known are left out; an unknown troop above a known one shows as unknown.
   * @param {Campaign} c
   * @returns {Array<{ faction: string, name: string, nodes: TreeNode[] }>}
   */
  function view(c) {
    /** @param {string} id @returns {TreeNode | null} */
    const node = (id) => {
      const kids = paths(id).map(node).filter(Boolean);
      const known = level(c, id);
      if (!known && !kids.length) return null;
      const t = troops()[id];
      /** @type {TreeNode} */
      const n = { id, level: known || 'unknown', children: kids };
      if (known) n.name = t.name;
      if (known === 'owned') {
        const mine = c.roster.filter((s) => s.troop === id);
        Object.assign(n, {
          tier: t.tier,
          role: t.role,
          stats: { hp: t.hp, damage: t.damage, armor: t.armor, wage: t.wage },
          maxTier: maxTier(id),
          paths: CL.party.upgradeOptions(id).map((o) => ({ to: o.to, cost: o.cost, xp: o.xp })),
          count: mine.length,
          ready: mine.filter((s) => CL.party.readyFor(s)).length,
        });
      }
      return n;
    };
    const lines = [];
    for (const f of factionOrder()) {
      const nodes = roots()
        .filter((id) => troops()[id].faction === f)
        .map(node)
        .filter(Boolean);
      const fd = CL.realm.faction(f);
      if (nodes.length) lines.push({ faction: f, name: fd?.lineName || fd?.name || f, nodes });
    }
    return lines;
  }

  // ---- P17-13: judging who to hire ----

  const ROLE_WORDS = { infantry: 'Infantry', archer: 'Archer', cavalry: 'Cavalry' };

  /** Every way up from a troop, as lists of steps: [[{ to, name, xp, cost }, …], …]. @param {string} id @returns {Array<Array<{ to: string, name: string, xp: number, cost: number }>>} */
  const climbs = (id) => CL.party.upgradeOptions(id).flatMap((o) => {
    const step = { to: o.to, name: troops()[o.to].name, xp: o.xp, cost: o.cost };
    const on = climbs(o.to);
    return on.length ? on.map((more) => [step, ...more]) : [[step]];
  });

  /**
   * What a hire card says of a troop: the role in a word, a line on what they are good and bad at, the
   * wage, what they can become, and the longer look (gear, numbers, the way up). It teaches the troop tree nothing.
   * @param {string} id
   */
  function hireCard(id) {
    const t = troops()[id];
    const next = paths(id).map((to) => troops()[to].name);
    return {
      id,
      name: t.name,
      role: ROLE_WORDS[t.role] || t.role,
      line: t.line || '',
      wage: `${CL.count(t.wage, 'crown')} a week`,
      becomes: next.length ? `Becomes ${next.join(' or ')}.` : 'Already at the top of their line.',
      gear: CL.styles?.card(id) || '',
      numbers: `Health ${t.hp} · damage ${t.damage} · armour ${t.armor} · speed ${t.speed}`,
      ways: climbs(id).map((way) => way.map((s) => `${s.name} (${s.xp} XP, ${CL.count(s.cost, 'crown')})`).join(', then ')),
    };
  }

  /** What the company lacks, as a hint: "You have no archers." '' when it has both, has no one yet, or the opening still leads. @param {Campaign} c @param {string[]} offers */
  function gapHint(c, offers) {
    if (!c.roster.length || CL.story?.openingOn(c)) return '';
    for (const [role, many] of [['archer', 'archers'], ['infantry', 'infantry']]) {
      if (c.roster.some((s) => troops()[s.troop]?.role === role)) continue;
      const here = offers.find((id) => troops()[id].role === role);
      return `You have no ${many}.${here ? ` The ${troops()[here].name} here would be your first.` : ' None are for hire here.'}`;
    }
    return '';
  }

  /**
   * Why nobody here can join you now, or null: { kind: 'none' | 'full' | 'poor', title, text }. When more
   * men come is the offer's own line (CL.party.offerWords).
   * @param {Campaign} c @param {string} sid @param {string[]} offers
   */
  function hireStop(c, sid, offers) {
    const P = CL.party;
    if (!offers.length) return null;
    if (P.menHere(c, sid) < 1) return { kind: 'none', title: 'No men today', text: '' };
    if (P.headcount(c) >= P.partyCap(c)) return { kind: 'full', title: 'Your company is full', text: `You lead ${P.headcount(c)} of ${P.partyCap(c)}. Renown and Leadership let you lead more.` };
    const cheap = offers.reduce((a, b) => (P.recruitPrice(b, c) < P.recruitPrice(a, c) ? b : a));
    const price = P.recruitPrice(cheap, c);
    if (c.gold >= price) return null;
    return { kind: 'poor', title: 'Not enough money', text: `The cheapest here, ${/^[aeiou]/i.test(troops()[cheap].name) ? 'an' : 'a'} ${troops()[cheap].name}, costs ${CL.count(price, 'crown')}. You have ${c.gold}. Contracts pay.` };
  }

  // ---- Saves ----

  /** Keep only known troops and valid levels. @param {Campaign} s the campaign being built @param {any} d */
  function sanitize(s, d) {
    s.troopKnowledge = {};
    const k = d?.troopKnowledge;
    if (!k || typeof k !== 'object') return;
    for (const [id, how] of Object.entries(k)) if (isTroop(id) && LEVELS.includes(how)) s.troopKnowledge[id] = how;
  }

  /**
   * Save migration 5 → 6 (pure): an older company knows the troops it has now, and what they were
   * trained from (a Footman was a Levy once). Nothing else was ever recorded.
   * @param {Record<string, any>} d @returns {Record<string, any>}
   */
  function migrateKnowledge(d) {
    /** @type {Record<string, string>} */
    const known = {};
    const own = (id) => {
      if (!isTroop(id) || known[id] === 'owned') return;
      known[id] = 'owned';
      for (const p of parentsOf(id)) own(p);
    };
    for (const s of Array.isArray(d.roster) ? d.roster : []) own(s?.troop);
    for (const id of Object.keys(known)) for (const to of paths(id)) if (!known[to]) known[to] = 'seen';
    return { ...d, troopKnowledge: known };
  }

  CL.troopTree = { LEVELS, paths, parentsOf, roots, maxTier, level, learn, seeOffers, view, ROLE_WORDS, hireCard, gapHint, hireStop, sanitize, migrateKnowledge };
})(typeof window !== 'undefined' ? window : globalThis);
