// @ts-check
/* Crownless party & campaign operations: recruiting, the day clock, wounded recovery,
 * battle results (casualties, rewards, loot) applied as a single exactly-once transaction. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  // XP a soldier needs before it can be upgraded from its tier (gold cost comes from data).
  const UPGRADE_XP = { T1: 40, T2: 100 };
  // Battle XP. Hero: per battle + per enemy defeated. Soldiers: per battle they fought in (half if
  // wounded) + per enemy they personally felled in a real battle.
  const XP = { troopWin: 20, troopLoss: 8, troopPerKill: 5 }; // P12-23: the hero's battle XP is in data/character.js `experience.battle`
  const DEFEAT_GOLD_KEPT = 0.8; // GDD §6: lose ~20% of carried crowns

  const c = () => CL.campaign;
  /** @param {Soldier} s */
  const troopOf = (s) => CL.content.troop(s.troop);
  /** @param {Soldier} s */
  const isWounded = (s) => s.woundedUntil !== null;
  const healthySoldiers = () => c().roster.filter((s) => !isWounded(s));
  const woundedSoldiers = () => c().roster.filter(isWounded);
  const dayNumber = (day = c().day) => Math.floor(day) + 1;

  /** The settlement the party is standing in, or null on the open map. */
  function currentSettlement(camp = c()) {
    const id = camp.world?.location;
    return id ? CL.content.get('settlements', id) : null;
  }

  const offers = (s, service) => Boolean(s?.services.includes(service));

  /** Troops for hire here: the owner faction's recruits, if the settlement offers recruiting. */
  function recruitsHere(camp = c()) {
    const s = currentSettlement(camp);
    if (!offers(s, 'recruit') || !CL.rights.may(camp, 'player', 'recruit', s.id).ok) return []; // Hostile owners won't let you recruit (P8-03)
    return troopsOffered(camp);
  }

  /** The troops this settlement's owner offers, whether or not they will hire to you (the UI shows why not). */
  function troopsOffered(camp = c()) {
    const s = currentSettlement(camp);
    if (!offers(s, 'recruit')) return [];
    const own = [...(CL.realm.faction(CL.realm.owner(s.id, camp)).recruits || []), ...(s.recruits || [])]; // and the place's own (P9-07)
    // Towns also have sell-swords for hire: the neutral Mercenary (the 15th troop type). Listed once,
    // where the town's own recruits are sell-swords already (W-05b: the Free City of Merrow).
    return s.type === 'town' ? [...new Set([...own, 'mercenary'])] : [...new Set(own)];
  }

  const canRest = (camp = c()) => offers(currentSettlement(camp), 'rest');

  /**
   * P9-B3 (D-P9b): the company's limit, from what the hero has become, up to a ceiling of 200 (GDD §5's
   * min(20, 8 + 2×Leadership + Renown/40 + 2 Friendly) before 3.3.0). Wounded soldiers and those away
   * on detachments take slots too (GDD §7).
   *   base        8
   *   leadership  Leadership's places (data/character.js rankEffects.leadership, P12-09)
   *   renown      1 for every 20
   *   officers    10 for each companion in the company who can lead: Mara and the retinue
   *   land        15 for each fort or town you hold, 5 for each village (its levy rides with you)
   *   friendly    2 while a kingdom counts you Friendly
   */
  // P12-09 (Q-9, provisional): Leadership's places are data/character.js rankEffects.leadership (3 at 1,
  // 64 at 20, 80 at the ceiling): the same ceiling of 200, reached later in a career.
  const LIMIT = { base: 8, renownPer: 20, officer: 10, seat: 15, village: 5, ceiling: 200 };
  /** Everyone who takes a slot: the company, the companion, and soldiers away on detachments (P7-05). */
  function headcount(camp = c()) {
    return camp.roster.length + CL.companion.slots(camp) + (CL.retinue?.slots(camp) || 0) + (CL.detachments?.away(camp) || 0);
  }

  /** The limit's parts, for the Party screen (P9-B3). @param {Campaign} [camp] */
  function limitParts(camp = c()) {
    const fiefs = camp.holdings ? CL.realm.fiefsOf('player', camp).map((sid) => camp.holdings[sid]) : [];
    const parts = {
      base: LIMIT.base,
      leadership: CL.character.effect('leadership', camp),
      renown: Math.floor((camp.renown || 0) / LIMIT.renownPer),
      officers: LIMIT.officer * (CL.companion.slots(camp) + (CL.retinue?.slots(camp) || 0)),
      land: fiefs.reduce((n, h) => n + (h.kind === 'village' ? LIMIT.village : LIMIT.seat), 0),
      friendly: CL.realm.capBonus(camp),
    };
    const sum = Object.values(parts).reduce((a, b) => a + b, 0);
    return { parts, sum, total: Math.min(LIMIT.ceiling, sum) };
  }

  function partyCap(camp = c()) {
    return limitParts(camp).total;
  }

  /** P12-09 (Q-8, provisional): a soldier's price, less Charisma's bargain. @param {string} troopId @param {Campaign} [camp] */
  const recruitPrice = (troopId, camp = c()) => Math.max(1, Math.round(CL.content.troop(troopId).recruitCost * (1 - CL.character.effect('bargaining', camp))));

  /*
   * P12-17 (owner, 2026-12-08): the men a place has to offer. Each settlement has so many when full (a
   * town most, a village fewest); hiring takes them, and so do its lords refilling at home and its fort's
   * garrison (js/lords.js, js/fiefs.js). They come back over about `days` days at a prosperity of 50:
   * faster where it is richer, at `war` the pace while its realm is at war, and not at all for a month
   * after a raid. Kept as { n, day }: the count when last touched, worked forward when read.
   */
  const OFFER = { town: 30, fort: 20, village: 10, days: 10, war: 0.5, minPace: 0.25, maxPace: 1.5 };
  for (const [id, label, help, min, max, step] of [
    ['town', 'Men a town offers', 'Recruits a town has when full.', 10, 200, 5],
    ['fort', 'Men a fort offers', 'Recruits a fort has when full.', 5, 200, 5],
    ['village', 'Men a village offers', 'Recruits a village has when full.', 5, 100, 5],
    ['days', 'Days to fill again', 'Days an emptied place takes to fill again, at prosperity 50.', 1, 60, 1],
    ['war', 'Pace at war', 'How fast men come back while the realm is at war (1 = as in peace).', 0, 1, 0.05],
  ])
    CL.tuning?.register(`offer.${id}`, { group: 'Recruits', label, help, default: OFFER[id], min, max, step, kind: 'number' });
  const offerTun = (id) => CL.tuning?.get(`offer.${id}`) ?? OFFER[id];

  /** How many men a settlement has when full. */
  function offerFull(sid) {
    const s = CL.content.table('settlements')[sid];
    return s ? offerTun(s.type) || 0 : 0;
  }

  /** Men a day the place regains: its full offer over `days`, by prosperity, war and raids. */
  function offerPace(camp, sid) {
    const h = camp.holdings?.[sid];
    if (h?.raided != null && h.raided > camp.day - (CL.armies?.RULES.raid.days ?? 30)) return 0;
    const rich = Math.min(OFFER.maxPace, Math.max(OFFER.minPace, (h?.prosperity ?? 50) / 50));
    const owner = h?.controller || CL.content.table('settlements')[sid]?.ownerFaction;
    const war = owner && CL.realm.realms(camp).some((f) => f.id !== owner && CL.realm.relation(camp, owner, f.id) === 'war');
    return (offerFull(sid) / Math.max(1, offerTun('days'))) * rich * (war ? offerTun('war') : 1);
  }

  /** The men a settlement can offer now (whole men). */
  function menHere(camp, sid) {
    const full = offerFull(sid);
    const o = camp.recruitOffers?.[sid];
    if (!o) return full;
    return Math.floor(Math.min(full, o.n + offerPace(camp, sid) * Math.max(0, camp.day - o.day)));
  }

  /** Take up to `n` men from a settlement's offer; returns how many it gave. */
  function takeMen(camp, sid, n) {
    const full = offerFull(sid);
    if (!full || n <= 0) return 0;
    const o = camp.recruitOffers?.[sid];
    const now = o ? Math.min(full, o.n + offerPace(camp, sid) * Math.max(0, camp.day - o.day)) : full;
    const got = Math.max(0, Math.min(n, Math.floor(now)));
    camp.recruitOffers ||= {};
    camp.recruitOffers[sid] = { n: Math.round((now - got) * 100) / 100, day: camp.day };
    return got;
  }

  /** Days until a settlement has `want` men again (0 if it has them; null if none are coming). */
  function daysUntil(camp, sid, want) {
    const full = offerFull(sid);
    const have = menHere(camp, sid);
    if (have >= Math.min(want, full)) return 0;
    const pace = offerPace(camp, sid);
    if (!pace) return null;
    const o = camp.recruitOffers[sid];
    const now = Math.min(full, o.n + pace * Math.max(0, camp.day - o.day));
    return (Math.min(want, full) - now) / pace;
  }

  const MORE_MEN = 5; // the few more that "More men in about 3 days" speaks of

  /** P17-12: after "More men in about 3 days": what feeding the company until then takes. '' when none are awaited. */
  function waitCost(camp, sid) {
    const days = menHere(camp, sid) >= offerFull(sid) ? 0 : daysUntil(camp, sid, menHere(camp, sid) + MORE_MEN);
    if (!days || CL.story?.openingOn(camp)) return '';
    const rations = Math.ceil(CL.upkeep.outlook(camp, days * 24).eats);
    return ` Until then your company eats ${CL.count(rations, 'ration')}, worth ${CL.count(rations * CL.upkeep.rationPrice(camp), 'crown')}.`;
  }

  /** The recruit screen's line: how many men are here, and when more will come ("More men in about 3 days"). */
  function offerWords(camp, sid) {
    const have = menHere(camp, sid);
    const full = offerFull(sid);
    const about = (d) => (d <= 1 ? 'about a day' : `about ${CL.count(Math.round(d), 'day')}`);
    if (have >= full) return `${CL.count(have, 'man')} ${have === 1 ? 'is' : 'are'} ready to join here.`;
    const soon = daysUntil(camp, sid, have + MORE_MEN);
    const more = soon == null ? 'None are coming forward while the place recovers from a raid.' : `More men in ${about(soon)}.`;
    return have ? `${have} of ${CL.count(full, 'man')} ${have === 1 ? 'is' : 'are'} left to join here. ${more}` : `No men are left to join here. ${more}`;
  }

  /** Repair the offers: known settlements, numbers in range (P12-17; none means full). */
  function sanitizeOffers(s, d) {
    s.recruitOffers = {};
    for (const [sid, o] of Object.entries(d?.recruitOffers || {})) {
      const full = offerFull(sid);
      if (!full || !o || !Number.isFinite(o.n) || !Number.isFinite(o.day)) continue;
      s.recruitOffers[sid] = { n: Math.min(full, Math.max(0, o.n)), day: Math.min(o.day, s.day) };
    }
  }

  function canRecruit(camp, troopId) {
    const here = camp.world?.location;
    return camp.gold >= recruitPrice(troopId, camp) && headcount(camp) < partyCap(camp) && (!here || menHere(camp, here) >= 1);
  }

  /** How many of a troop can be hired here at once, up to `n`: by the money, the room left and the men here (P9-B3, P12-17). */
  function canHireMany(camp, troopId, n) {
    const price = recruitPrice(troopId, camp);
    const here = camp.world?.location;
    return Math.max(0, Math.min(n, Math.floor(camp.gold / price), partyCap(camp) - headcount(camp), here ? menHere(camp, here) : n));
  }

  /** P9-B3: hire several of a troop at once (a big company needs it): each as one hire, one save. Returns how many. */
  function recruitMany(troopId, n) {
    let hired = 0;
    while (hired < n && recruit(troopId, { write: false })) hired++;
    if (hired) CL.save.write();
    return hired;
  }

  // ---- Troop upgrades (GDD §7) ----

  /** Upgrade paths from a troop: main and alternate branch (Footman → Rider, Spearman → Horse Scout). */
  function upgradeOptions(troopId) {
    const t = CL.content.troop(troopId);
    return [
      [t.upgradeTo, t.upgradeCost],
      [t.altUpgradeTo, t.altUpgradeCost],
    ]
      .filter(([to]) => to)
      .map(([to, cost]) => ({ to, cost, xp: UPGRADE_XP[t.tier], locked: null }));
  }

  /** @param {Soldier} s */
  // Ready = fit, with a path to take and the XP for it. A troop at max tier is never "ready" (finding F-1).
  const readyFor = (s) => s.woundedUntil === null && upgradeOptions(s.troop).length > 0 && s.xp >= (UPGRADE_XP[CL.content.troop(s.troop).tier] ?? Infinity);

  /**
   * Upgrade up to max ready soldiers of one troop type along one branch. All-or-nothing per soldier.
   * @param {ContentId} fromId @param {ContentId} toId @param {number} [max] @param {Campaign} [camp]
   * @returns {number} soldiers upgraded
   */
  function upgrade(fromId, toId, max = Infinity, camp = c()) {
    const opt = upgradeOptions(fromId).find((o) => o.to === toId);
    if (!opt || opt.locked) return 0;
    let done = 0;
    for (const s of camp.roster) {
      if (done >= max || camp.gold < opt.cost) break;
      if (s.troop !== fromId || !readyFor(s)) continue;
      CL.accounts.spend(camp, opt.cost, 'training');
      s.xp -= opt.xp;
      s.troop = toId;
      CL.events.emit(camp, 'SoldierPromoted', { soldierId: s.id, from: fromId, to: toId, cost: opt.cost });
      done++;
    }
    if (done) CL.diag.log('info', 'Troops upgraded', { from: fromId, to: toId, count: done, cost: done * opt.cost });
    return done;
  }

  /**
   * One soldier's upgrade paths, each with whether it can be taken now and, if not, why (V2-03 profile
   * card). Same rules and costs as `upgrade`.
   * @param {Soldier} s @param {Campaign} [camp]
   * @returns {Array<UpgradeOption & { can: boolean, why: string | null }>}
   */
  function soldierUpgrades(s, camp = c()) {
    return upgradeOptions(s.troop).map((o) => {
      let why = o.locked;
      if (!why && s.woundedUntil !== null) why = `Wounded until day ${dayNumber(s.woundedUntil)}`;
      if (!why && s.xp < o.xp) why = `Needs ${o.xp} XP (has ${s.xp})`;
      if (!why && camp.gold < o.cost) why = `Needs ${CL.count(o.cost, 'crown')}`;
      return { ...o, can: !why, why };
    });
  }

  /**
   * Upgrade one named soldier along one path. Returns true when done.
   * @param {Campaign} camp @param {number} soldierId @param {ContentId} toId
   */
  /**
   * Retire a soldier from the company with honour (V2-10): they leave the roster for the roll of
   * honour. Not while a battle is on. Returns the soldier, or null. @param {Campaign} camp @param {number} soldierId
   */
  function retireSoldier(camp, soldierId) {
    const i = camp.roster.findIndex((x) => x.id === soldierId);
    if (i < 0 || CL.game.mode === 'battle') return null;
    const [s] = camp.roster.splice(i, 1);
    CL.events.emit(camp, 'SoldierRetired', { soldierId: s.id, troop: s.troop, soldier: s });
    CL.diag.log('info', 'Soldier retired', { id: s.id, troop: s.troop });
    return s;
  }

  function upgradeSoldier(camp, soldierId, toId) {
    const s = camp.roster.find((x) => x.id === soldierId);
    const opt = s && soldierUpgrades(s, camp).find((o) => o.to === toId);
    if (!opt?.can) return false;
    const from = s.troop;
    CL.accounts.spend(camp, opt.cost, 'training');
    s.xp -= opt.xp;
    s.troop = toId;
    CL.events.emit(camp, 'SoldierPromoted', { soldierId: s.id, from, to: toId, cost: opt.cost });
    CL.diag.log('info', 'Soldier upgraded', { id: s.id, from, to: toId, cost: opt.cost });
    return true;
  }

  /**
   * What "Upgrade all ready" would do (V2-03b, F-1), for the confirmation: every soldier with enough XP
   * takes their troop's first path, in the order they joined, while the crowns last. A troop with a
   * second path (Levy → Hunter) takes that one only from the soldier's card or the By type view.
   * @param {Campaign} [camp]
   * @returns {{ items: Array<{ soldierId: number, from: ContentId, to: ContentId, cost: number }>, total: number,
   *   wounded: number, unaffordable: number }}
   */
  function upgradeAllPlan(camp = c()) {
    const items = [];
    let total = 0;
    let wounded = 0;
    let unaffordable = 0;
    for (const s of camp.roster) {
      const o = upgradeOptions(s.troop)[0];
      if (!o || o.locked || s.xp < o.xp) continue; // max tier, or not enough XP yet
      if (s.woundedUntil !== null) wounded++;
      else if (total + o.cost > camp.gold) unaffordable++;
      else {
        items.push({ soldierId: s.id, from: s.troop, to: o.to, cost: o.cost });
        total += o.cost;
      }
    }
    return { items, total, wounded, unaffordable };
  }

  /**
   * Carry out "Upgrade all ready": the plan above, each soldier through the same per-soldier upgrade
   * (same cost, same events). Returns how many were upgraded and what it cost.
   * @param {Campaign} [camp] @returns {{ done: number, cost: number }}
   */
  function upgradeAll(camp = c()) {
    let done = 0;
    let cost = 0;
    for (const it of upgradeAllPlan(camp).items) {
      if (!upgradeSoldier(camp, it.soldierId, it.to)) continue;
      done++;
      cost += it.cost;
    }
    if (done) CL.diag.log('info', 'Upgraded all ready', { done, cost });
    return { done, cost };
  }

  /**
   * P12-23: what a fought battle's XP reads: the troop power beaten (all the enemies on a win, those
   * felled on a loss), your side's power (the company's and those who rode in for you), what the hero
   * felled, and whether a lord led them. @param {any} g @param {boolean} win
   */
  function battleXpFacts(g, win) {
    const P = (u) => CL.autoresolve.troopPower(u.troop);
    const foes = (g.enemies || []).filter((u) => u.troop && !u.wagon && !u.contestTarget);
    const enemyPower = foes.filter((u) => win || !u.alive).reduce((n, u) => n + P(u), 0);
    const helpers = (g.allies || []).filter((u) => u.outside && u.troop).reduce((n, u) => n + P(u), 0);
    const party = g.partyId != null ? CL.parties.find(CL.campaign, g.partyId) : null;
    return { enemyPower, ownPower: CL.autoresolve.playerPower(CL.campaign) + helpers, heroFelled: g.heroFelled || 0, lord: Boolean(party?.lordId), siteId: g.siteId ?? null };
  }

  /**
   * P12-23 (D-P12t): the hero's XP for a battle, by the strength beaten. A win: `victory` × the enemy's
   * power × the difficulty (the square root of their power against your side's, between `floor` and
   * `ceiling`), × `lord` when a lord led them; a loss gives `loss` of that for those your side felled.
   * The same lair cleared again soon gives a falling share. Personal: `personal` × the power of the foes
   * the hero felled (a fought battle only). Without the facts (an older caller), the enemies defeated
   * count one each. @param {Campaign} camp @param {any} o
   */
  function battleXp(camp, o) {
    const R = CL.character.XP_RULES().battle;
    const f = o.xpBattle || { enemyPower: o.kills || 0, ownPower: Math.max(1, CL.autoresolve.playerPower(camp)), heroFelled: 0, lord: false, siteId: null };
    const ratio = f.enemyPower / Math.max(1, f.ownPower);
    const hard = Math.min(R.ceiling, Math.max(R.floor, Math.sqrt(ratio)));
    let victory = R.victory * f.enemyPower * hard * (f.lord ? R.lord : 1) * (o.win ? 1 : R.loss);
    if (o.win && f.siteId) victory *= CL.character.repeatShare(camp, f.siteId);
    const personal = R.personal * (f.heroFelled || 0);
    return { victory: Math.round(victory), personal: Math.round(personal), ratio };
  }

  /**
   * Award battle XP to the hero (P12-23: by the strength beaten, and their own blows) and to the
   * soldiers who took part. @param {Campaign} camp @param {BattleOutcome} outcome @returns {XpAward}
   */
  function awardXp(camp, outcome) {
    const { win, wounded, participants = [], soldierKills = {} } = outcome;
    const b = battleXp(camp, outcome);
    const v = CL.character.award('battle', b.victory, camp);
    const p = CL.character.award('personal', b.personal, camp);
    const heroXp = v.xp + p.xp;
    const levels = v.levels + p.levels;
    let troopXp = 0;
    for (const s of camp.roster) {
      if (!participants.includes(s.id)) continue;
      let xp = win ? XP.troopWin : XP.troopLoss;
      if (wounded.includes(s.id)) xp = Math.round(xp / 2);
      xp += XP.troopPerKill * (soldierKills[s.id] || 0);
      s.xp += xp;
      troopXp += xp;
    }
    return { heroXp, victoryXp: v.xp, personalXp: p.xp, levels, troopXp, ready: camp.roster.filter(readyFor).length };
  }

  function recruit(troopId, { write = true } = {}) {
    if (!recruitsHere().includes(troopId) || !canRecruit(c(), troopId)) return false;
    const price = recruitPrice(troopId);
    CL.accounts.spend(c(), price, `hiring a ${CL.content.troop(troopId).name}`);
    takeMen(c(), c().world.location, 1); // P12-17: one fewer to come forward here
    // P10-09: in some lines a woman answers the call, in the line's `women.share` of hires.
    const answered = CL.soldiers.answers(c(), troopId);
    const s = CL.save.addSoldier(c(), answered);
    CL.events.emit(c(), 'SoldierRecruited', { soldierId: s.id, troop: answered, settlement: c().world.location, via: 'hire' });
    if (write) CL.save.write();
    CL.ui.refreshRoster();
    CL.diag.log('info', 'Soldier recruited', { troop: troopId, cost: price });
    CL.story.emit('recruit', { troop: answered, settlement: c().world.location });
    return true;
  }

  /**
   * Advance the campaign clock; wounded soldiers whose time is up return to duty. Game code moves
   * time through CL.clock (js/clock.js), which calls this; tests and tools may call it directly.
   * The one way campaign time passes (upkeep, markets, world parties, contracts, story, world events, news).
   * @param {number} days @param {Campaign} [camp] @returns {number[]} IDs of soldiers who healed
   */
  function advanceDays(days, camp = c()) {
    const from = camp.day;
    camp.day += days;
    CL.upkeep.tick(camp, from, camp.day); // eat, morale, desertion, weekly wages
    CL.trade.drift(camp, days); // markets restock toward their baseline
    CL.parties.tick(camp, days * 24); // patrols, caravans and bands move; may catch the player
    CL.sieges?.step(camp); // sieges: food, preparation, the day's choice, relief (P8-06a)
    CL.realm.tickRelations(camp); // tension cools, wars wear out (W-07)
    CL.contracts.tick(camp); // deadlines
    const healed = [];
    for (const s of camp.roster) {
      if (isWounded(s) && s.woundedUntil <= camp.day + 1e-9) {
        s.woundedUntil = null;
        healed.push(s.id);
      }
    }
    if (healed.length) CL.diag.log('info', 'Wounded recovered', { soldiers: healed, day: camp.day });
    CL.companion.heal(camp);
    CL.retinue.heal(camp); // the other companions (P7-06)
    CL.story.tick(camp); // quest stage deadlines
    CL.happenings?.tick(camp); // world events start, hold and end (P7-08), before the news tells them
    CL.tourney?.tick(camp); // tournaments announced and closed (P7-09)
    CL.business?.tick(camp); // your mill: who holds its village, and any seizure due (P7-10)
    CL.lords?.tick(camp); // prisoners escape or come home; free lords ride out again (P8-01)
    CL.allegiance?.tick(camp); // pay, service, terms, expulsion, the hunt (P8-04)
    CL.fiefs?.tick(camp); // deserters, castellans home, grants due (P8-05)
    CL.nobles?.tick(camp); // promises, loans, your summons, petitions, and each week the lords' grumbling (P8-07)
    CL.claims?.tick(camp); // a claim on land your liege's crown holds becomes a grant offered to you (P8-08)
    CL.training?.tick(camp);
    CL.news.tick(camp); // a regional news line every couple of days
    CL.story.roadDay(camp, from); // P13-14: a word on a quiet road
    return healed;
  }

  function rest() {
    if (!canRest()) return [];
    const healed = CL.clock.pass(c(), 'rest');
    CL.save.write();
    CL.ui.refreshRoster();
    CL.ui.message(
      healed.length ? `Day ${dayNumber()}: ${healed.length} soldier(s) back on their feet` : `Day ${dayNumber()}: the camp rests`,
    );
    return healed;
  }

  /**
   * Roll each fallen ally as killed or wounded (the seeded casualties stream). Returns soldier-id lists.
   * @param {Unit[]} allies @param {Campaign} [camp] @returns {{ killed: number[], wounded: number[] }}
   */
  /**
   * Who of the fallen dies and who is wounded: one roll each from the casualties stream, sorted by the
   * surgeon's triage (P7-01; without a surgeon, below DEATH_CHANCE dies, as in the GDD).
   * @returns {{ killed: number[], wounded: number[], saved: number[], medicineUsed: number }}
   */
  function rollCasualties(allies, camp = c()) {
    const fallen = [];
    for (const a of allies) {
      if (a.alive || a.routed || a.soldierId == null) continue; // those who fled come back unhurt (V2-08b)
      fallen.push({ id: a.soldierId, roll: CL.autoresolve.roll(camp, 'casualties') });
    }
    return CL.surgeon.triage(camp, fallen);
  }

  /** Entry whose cumulative weight first exceeds `roll` (0 ≤ roll < total weight). */
  function weightedPick(table, roll) {
    let acc = 0;
    for (const e of table) {
      acc += e.weight;
      if (roll < acc) return e;
    }
    return table[table.length - 1];
  }

  /** Weighted loot: one roll per kill at the encounter's chance. Returns { itemId: count }. */
  function rollLoot(enc, kills, camp = c()) {
    /** @type {Record<ContentId, number>} */
    const loot = {};
    const lt = CL.content.lootTable(enc.loot);
    const table = lt?.table || [];
    const total = table.reduce((sum, e) => sum + e.weight, 0);
    if (!total) return loot;
    for (let i = 0; i < kills; i++) {
      if (CL.autoresolve.roll(camp, 'loot') >= lt.chancePerKill) continue;
      const entry = weightedPick(table, CL.autoresolve.roll(camp, 'loot') * total);
      loot[entry.item] = (loot[entry.item] || 0) + 1;
    }
    return loot;
  }

  /** On capture, one random non-quest item is taken (GDD §6 "some non-essential loot"). */
  function loseItemOnCapture(camp) {
    const losable = Object.keys(camp.inventory).filter((id) => !CL.content.item(id).questItem);
    if (!losable.length) return null;
    const id = losable[Math.floor(CL.autoresolve.roll(camp, 'loot') * losable.length)];
    camp.inventory[id] -= 1;
    if (camp.inventory[id] <= 0) delete camp.inventory[id];
    return id;
  }

  /**
   * Apply one battle's outcome to the campaign. Pure with respect to the DOM.
   * Guarded by battleId so a battle can never pay out twice.
   * @param {Campaign} camp @param {BattleOutcome} outcome
   * @returns {BattleResult | null} null when this battle was already applied
   */
  function applyBattleResult(camp, outcome) {
    const { battleId, encounterId, encounter, win, kills, killed, wounded, routed = 0 } = outcome;
    if (battleId <= camp.lastResolvedBattle) return null;
    const enc = encounter || CL.content.encounter(encounterId);
    camp.lastResolvedBattle = battleId;
    camp.roster = camp.roster.filter((s) => !killed.includes(s.id));
    CL.clock.pass(camp, 'battle'); // a fixed amount of overworld time per battle (V2-04)
    const healIn = CL.surgeon.woundDays(camp); // 1.5 days with a surgeon (P7-01), else 2
    for (const s of camp.roster) if (wounded.includes(s.id)) s.woundedUntil = camp.day + healIn;
    CL.surgeon.onResult(camp, outcome); // medicine spent once, with the result
    camp.battles++;
    const safe = !win && Boolean(enc.tutorial); // P13-03 (D-P13g): the first fight lost takes nothing
    if (!safe) CL.upkeep.onBattle(camp, win);
    const result = { gold: 0, renown: 0, loot: {}, lostItem: null, xp: awardXp(camp, outcome) };
    if (win) {
      // Enemies who fled (V2-08b) count as beaten but leave half the spoils of a kill, and no kill credit.
      const spoils = kills + Math.floor(routed / 2);
      result.gold = enc.reward.goldBase + spoils * enc.reward.goldPerKill;
      result.renown = enc.reward.renown;
      result.loot = rollLoot(enc, spoils, camp);
      if (enc.tutorial && CL.story?.giftOf(camp)) {
        // P17-06: the robbers' gear is one piece, and the driver hands it over (data/quests.js `gift`): in place of any the roll gave.
        for (const id of Object.keys(result.loot)) if (CL.content.item(id).slot) delete result.loot[id];
        result.gift = CL.story.giftOf(camp).id;
      }
      camp.victories++;
      CL.accounts.earn(camp, result.gold, `spoils: ${enc.name}`);
      camp.renown += result.renown;
      for (const [id, n] of Object.entries(result.loot)) camp.inventory[id] = (camp.inventory[id] || 0) + n;
      CL.upkeep.stowFood(camp); // looted food goes into the ration stock
    } else if (safe) {
      result.safe = true; // no capture, no gold, item or medicine taken; set back at the start (js/world.js)
    } else {
      const lord = CL.lords?.captorOf(camp); // P8-01: beaten by a lord, the hero is ransomed, not robbed
      const thrownBack = enc.siege?.side === 'attack'; // P8-06b: a lost assault throws you back; nobody takes you
      result.freedPrisoners = thrownBack ? [] : CL.lords?.loseAll(camp) || []; // your prisoners get free in the confusion
      result.captured = !thrownBack; // P17-01: someone took you (js/tips.js)
      if (thrownBack) result.thrownBack = true;
      else if (lord) {
        result.gold = -CL.accounts.seize(camp, DEFEAT_GOLD_KEPT, `ransom paid to ${CL.realm.titled(lord, camp)}`);
        result.ransomedBy = lord;
      } else {
        // Captors take a share of every account, the company chest included (V2-11).
        result.gold = -CL.accounts.seize(camp, DEFEAT_GOLD_KEPT, 'taken by captors');
        result.lostItem = loseItemOnCapture(camp);
        result.medicineTaken = CL.surgeon.onCapture(camp); // captors take half the medicine (P7-01)
      }
    }
    const g = CL.game;
    const band = g.partyId != null ? CL.parties?.find(camp, g.partyId) : null;
    // V2-Q: whether it was fought in person, with which setup, and whether help rode in.
    CL.story?.emit('battle', { win, encounter: enc.id, site: g.siteId || null, party: band?.template || null, kind: band ? CL.content.get('party_templates', band.template)?.kind || null : null, tag: band?.questTag || null, contract: Boolean(band?.contractId), fought: Boolean(outcome.fought), preset: outcome.fought ? outcome.preset || null : null, reinforced: Boolean(outcome.reinforced) }, camp);
    return result;
  }

  const describeItems = (map) =>
    Object.entries(map)
      .map(([id, n]) => `${n > 1 ? `${n}× ` : ''}${CL.content.item(id).name}`)
      .join(', ');

  function endBattle(win) {
    const g = CL.game;
    if (g.mode !== 'battle') return;
    if (g.drill) return CL.drill.end(); // P17-08: nothing to write
    g.mode = 'result';
    if (g.practice) return endPractice(win);
    if (g.duel && g.encounterDef?.lesson) return CL.training.end(win);
    if (g.duel) return CL.tourney.endBout(win); // a tournament bout: to the bracket, nothing else (P7-09)
    const rolled = rollCasualties(g.allies);
    // P13-03 (D-P13g): the opening's first fight lost takes nothing: nobody falls, the wounded recover.
    const safe = !win && Boolean(g.encounterDef?.tutorial);
    const { killed, wounded, saved, medicineUsed } = safe ? { killed: [], wounded: [], saved: [], medicineUsed: 0 } : rolled;
    const deployed = g.allies.filter((a) => a.soldierId != null);
    const outcome = {
      battleId: g.battleId,
      encounter: g.encounterDef,
      win,
      kills: g.kills,
      routed: g.routed || 0,
      fought: true,
      preset: g.prepPlan || null,
      reinforced: (g.joining || []).some((j) => j.side === 'ally' && j.arrived),
      killed,
      wounded,
      saved,
      medicineUsed,
      participants: deployed.map((a) => a.soldierId),
      soldierKills: Object.fromEntries(deployed.map((a) => [a.soldierId, a.kills || 0])),
      soldierAssists: Object.fromEntries(deployed.map((a) => [a.soldierId, a.assists || 0])),
      xpBattle: battleXpFacts(g, win), // P12-23
    };
    const names = rosterNames(CL.campaign); // before the fallen leave the roster
    const before = CL.chronicle.snapshot(CL.campaign); // P12-20: what the battle makes of them
    CL.ui.holdMessages?.(); // P17-01: nothing is said behind the result
    const joined = CL.reinforce.outcome(g); // parties that rode in (V2-09)
    // The band and every party that rode in stay put while the battle's hours pass on the map (§9.5).
    CL.reinforce.lock(g, [g.partyId, ...joined.filter((j) => j.arrived).map((j) => j.id)]);
    // The one commit path (V2-02): result, companion, map, band, events and the save, exactly once.
    let r;
    try {
      r = /** @type {BattleResult | null} */ (
      CL.encounter.resolve(CL.campaign, {
        kind: 'battle',
        reinforcements: joined,
        outcome,
        companionDown: !safe && g.allies.some((a) => a.companion && a.companion === CL.campaign.companion?.id && !a.alive),
        companionsDown: safe ? [] : g.allies.filter((a) => a.companion && a.companion !== CL.campaign.companion?.id && !a.alive).map((a) => a.companion), // the retinue (P7-06)
        fallenEnemies: g.enemies.filter((e) => !e.alive && !e.routed).map((e) => e.troop), // those who fled live on
        wagonLost: CL.objective.lost(g) || Boolean(g.wagon && !win), // an escort ambush's wagon (P7-11)
        enemyTroops: [...new Set(g.enemies.map((e) => e.troop))], // the troops that took the field
      })
      );
    } finally {
      g.lock = null;
    }
    CL.report?.timing(g, true);
    const report = CL.report?.read(g, { win, fallen: killed.length, wounded: wounded.length });
    const html = resultHtml({
      win,
      r,
      kills: g.kills,
      routed: g.routed || 0,
      fled: g.allyRouted || 0,
      helped: g.helpKills || 0,
      standouts: CL.chronicle.standouts(g, names, before),
      people: r ? CL.chronicle.milestones(CL.campaign, before, killed, names) : [], // P12-20
      killed,
      wounded,
      saved,
      medicineUsed,
      survivors: g.allies.filter((u) => (u.alive || u.routed) && !u.outside).length,
      waves: `${g.wave}/${g.totalWaves}`,
      names,
      wagon: CL.objective.fate(g, win),
      siege: CL.assault?.decided(g, win) || null, // P17-18
      report, // P11-15
    });
    g.result = { win, html, ...r, slowOffer: slowOffer(g) };
    CL.diag.log('info', 'Battle ended', { ...outcome, result: r, day: CL.campaign.day });
    // P17-06: a story scene the win opened (the freed driver) is spoken here, on the field; the result comes after it.
    const scene = win && r ? CL.story?.scene() : null;
    if (scene && CL.ui.talkTo) {
      g.resultNext = true;
      CL.ui.talkTo(scene);
    } else CL.ui.changeMode('result');
  }

  /**
   * P9-B1: a battle that ran slowly on this device offers a smaller battle size on its result screen
   * (once, and only while the player hasn't chosen a size; never applied by itself). The frame rate is
   * counted from the battle's second second (js/main.js). @param {any} g
   */
  function slowOffer(g) {
    const f = g.frameTally;
    if (!f?.frames || !(f.ms > 0) || !CL.settings?.slowerOffer) return null;
    const fps = Math.round(f.frames / (f.ms / 1000));
    const size = CL.settings.slowerOffer(fps, f.ms / 1000);
    if (!size) return null;
    CL.diag.log('info', 'Battle ran slowly: a smaller size offered', { fps, size, from: CL.combat.BATTLE.activeCap });
    return { fps, size };
  }

  /**
   * P11-00: the frame-time detail of a practice battle: percentiles of the whole frame, frames over the
   * 60 and 30 fps budgets, update and draw apart, the bake cache, the looks built and the JS heap.
   * @param {any} p g.practice @returns {Record<string, any>}
   */
  function frameDetail(p) {
    const pct = (list, q) => {
      if (!list?.length) return 0;
      const s = [...list].sort((a, b) => a - b);
      return Number(s[Math.min(s.length - 1, Math.floor(s.length * q))].toFixed(1));
    };
    const f = p.frameList || [];
    const cache = CL.gfx?.cacheStats?.() ?? null;
    const was = p.cache || { hits: 0, misses: 0 };
    const hits = cache ? cache.hits - (was.hits || 0) : 0;
    const misses = cache ? cache.misses - (was.misses || 0) : 0;
    const heap = /** @type {any} */ (root.performance)?.memory?.usedJSHeapSize; // Chromium only
    return {
      frameP50: pct(f, 0.5),
      frameP95: pct(f, 0.95),
      frameP99: pct(f, 0.99),
      // A frame that missed 60 fps (or 30): over 16.7 ms (33.3), with 1 ms allowed for the display's timer jitter.
      over16: f.filter((x) => x > 17.7).length,
      over33: f.filter((x) => x > 34.3).length,
      sampled: f.length,
      simP95: pct(p.simList, 0.95),
      drawP95: pct(p.drawList, 0.95),
      cacheEntries: cache ? cache.entries : null,
      cacheHitRate: hits + misses ? Number((hits / (hits + misses)).toFixed(3)) : null,
      looks: CL.gfx?.battle?.lookCount?.() ?? null,
      heapMB: Number.isFinite(heap) ? Number((heap / 1048576).toFixed(1)) : null,
    };
  }

  /** A stress test is over: report how it ran; nothing in the campaign changes and nothing is saved. */
  function endPractice(win) {
    const g = CL.game;
    const p = g.practice;
    const secs = Math.max(0.001, (performance.now() - p.started) / 1000);
    const avg = (x) => (p.frames ? x / p.frames : 0).toFixed(1);
    /** @type {Record<string, any>} */
    const stats = {
      cap: CL.combat.BATTLE.activeCap,
      peak: p.peak,
      seconds: Number(secs.toFixed(1)),
      fps: Math.round(p.frames / secs),
      simMs: Number(avg(p.sim)),
      drawMs: Number(avg(p.draw)),
      worstFrameMs: Math.round(p.worst),
      canvas: CL.render?.backingScale?.() ?? 1, // canvas pixels per game pixel (P10-G1's Sharpness)
      sharpness: CL.settings?.get('sharpness') ?? 'balanced',
      textSize: CL.settings?.get('textSize') ?? 'normal',
      ...frameDetail(p),
    };
    // The camera test (PROTO-A) also reports the arena and how long the armies took to meet.
    const big = CL.camera.scrolls(g);
    if (big) {
      const { w, h } = CL.camera.worldSize(g.battleMap);
      Object.assign(stats, { arena: `${w}×${h}`, contactS: p.firstHit == null ? null : Number(p.firstHit.toFixed(1)), firstDownS: p.firstDown == null ? null : Number(p.firstDown.toFixed(1)), battleS: Number(g.t.toFixed(1)) });
    }
    const html = [
      `<strong>${stats.fps} fps average over ${stats.seconds} s</strong>`,
      `Up to ${stats.peak} units on the field (battle size ${stats.cap})`,
      `Per frame: simulation ${stats.simMs} ms · drawing ${stats.drawMs} ms (canvas ${Math.round(CL.view.w * stats.canvas)}×${Math.round(540 * stats.canvas)}, ${stats.sharpness}, text ${stats.textSize})`,
      `Slowest frame: ${stats.worstFrameMs} ms · frames p50 ${stats.frameP50}, p95 ${stats.frameP95}, p99 ${stats.frameP99} ms · ${stats.over16} over 16.7 ms, ${stats.over33} over 33 ms (of ${stats.sampled})`,
      `p95: simulation ${stats.simP95} ms, drawing ${stats.drawP95} ms · bake cache ${stats.cacheEntries ?? '–'} pictures, ${stats.cacheHitRate == null ? '–' : `${Math.round(stats.cacheHitRate * 100)}%`} hits · looks ${stats.looks ?? '–'} · heap ${stats.heapMB == null ? 'not reported' : `${stats.heapMB} MB`}`,
      ...(big ? [`Arena ${stats.arena}: first contact after ${stats.contactS ?? '–'} s, first fall after ${stats.firstDownS ?? '–'} s, battle ${stats.battleS} s of play`] : []),
      ...(g.joining?.length ? [`Parties that rode in: ${g.joining.filter((j) => j.arrived).map((j) => `${j.name} (${j.size}) at ${Math.round(j.arriveAt)} s`).join(', ') || 'none (the battle ended first)'}`] : []),
      'Nothing in your campaign changed.',
    ].join('<br>');
    if (CL.perf?.battleDone(stats)) return; // a scene of Debug → Performance (P16-00): no result screen
    if (CL.debugTools?.benching()) return CL.debugTools.benchDone(stats); // a size of the battle benchmark (P9-B1)
    g.result = { win, practice: stats, html };
    CL.diag.log('info', 'Stress battle', stats);
    CL.ui.changeMode('result');
  }

  /** Soldier names by ID (V2-03), for result screens. @param {Campaign} camp @returns {Record<number, string>} */
  const rosterNames = (camp) => Object.fromEntries(camp.roster.map((s) => [s.id, s.name]));

  /** @param {string} text */
  const escapeHtml = (text) => text.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

  /**
   * Result screen text for a fought or auto-resolved battle. Only numbers and data names are interpolated.
   * @param {{ win: boolean, r: BattleResult | null, kills: number, routed?: number, fled?: number, helped?: number, standouts?: string[], killed: number[], wounded: number[], saved?: number[], medicineUsed?: number,
   *   survivors: number, waves?: string, auto?: { pp: number, pe: number, odds?: number, reasons?: string[] }, names?: Record<number, string>, wagon?: 'saved' | 'lost' | null, siege?: string | null,
   *   report?: { place?: string | null, summary: string, divisions: string[], hero: string | null, notable: string[], timing: string | null, tuning?: string | null } | null, people?: string[] }} info
   *   names: soldier names by ID, taken before the battle (soldiers can be renamed, so they are escaped)
   *   report: a fought battle's report (P11-15): its summary line on top, and the rest under "More"
   *   people: what the battle made of the company's people (P12-20), shown on top"
   */
  function resultHtml({ win, r, kills, routed = 0, fled = 0, helped = 0, standouts = [], killed, wounded, saved = [], medicineUsed = 0, survivors, waves, auto, names, wagon = null, siege = null, report = null, people = [] }) {
    const recoverDay = dayNumber(CL.campaign.day + CL.surgeon.woundDays(CL.campaign));
    const lines = [
      `<strong>${win ? `+${CL.count(r.gold, 'crown')} · +${r.renown} renown` : r.safe ? 'Beaten back. Nothing is lost, and your men will mend.' : `${CL.count(-r.gold, 'crown')} lost (20%)`}</strong>`,
    ];
    /** P11-15: lines that go under More (a fought battle's report); without a report they stay in the list. */
    const more = report ? [] : lines;
    if (report?.place) lines.push(`<span class="reportPlace">${escapeHtml(report.place)}</span>`); // P15-05
    if (siege) lines.push(`<span class="reportPlace">${escapeHtml(siege)}</span>`); // P17-18: what decided it
    if (report) lines.push(`<span class="reportSummary">${escapeHtml(report.summary)}</span>`);
    if (auto) {
      const odds = Math.round((auto.odds ?? CL.autoresolve.winChance(auto.pp, auto.pe)) * 100);
      lines.push(`Auto-resolved: your strength ${auto.pp.toFixed(1)} vs ${auto.pe.toFixed(1)} (${odds}% odds)`);
      // Why those odds (V2-07): strength part by part, from before the fight.
      if (auto.reasons?.length) lines.push(`<small>${auto.reasons.map(escapeHtml).join('<br>')}</small>`);
    }
    more.push(`Enemies defeated: ${kills}${routed ? ` · ${routed} fled the field` : ''}${helped ? ` · ${helped} felled by those who came to help` : ''}`, `Killed: ${killed.length} · Wounded: ${wounded.length}${fled ? ` · ${fled} ran but came back` : ''}`);
    const who = (ids) => ids.map((id) => escapeHtml(names?.[id] || '')).filter(Boolean).join(', ');
    if (report) {
      // P11-15: the divisions, the hero and what stood out.
      for (const d of report.divisions) more.push(escapeHtml(d));
      if (report.hero) more.push(escapeHtml(report.hero));
      for (const n of report.notable) more.push(`<b class="reportNotable">${escapeHtml(n)}</b>`);
      if (report.timing) more.push(`<small>${escapeHtml(report.timing)}</small>`);
      if (report.tuning) more.push(`<small>${escapeHtml(report.tuning)}</small>`);
    }
    if (standouts.length) more.push(`Who did what: ${standouts.map(escapeHtml).join(' · ')}`); // V2-10
    if (who(killed)) more.push(`Fallen: ${who(killed)}`);
    if (who(wounded)) more.push(`Wounded: ${who(wounded)}`);
    // P7-01: the surgeon's triage, by name.
    const doc = CL.surgeon.get(CL.campaign);
    if (doc && saved.length) more.push(`Surgeon ${escapeHtml(doc.name)} saved ${who(saved) || `${saved.length}`}${medicineUsed ? ` (${medicineUsed} medicine used, ${CL.campaign.medicine} left)` : ' (no medicine left)'}`);
    more.push(`Survivors: ${survivors}${waves ? ` · Battle waves reached: ${waves}` : ''}`);
    // P12-20: what the battle made of the company's people (veterans fallen, traits, new veterans).
    for (const p of people) lines.push(`<span class="reportPeople">${escapeHtml(p)}</span>`);
    // P7-11: the escort's wagon.
    if (wagon === 'saved') lines.push('<strong>The wagon came through.</strong> The caravan rolls on');
    else if (wagon === 'lost') lines.push('<strong>The wagon is lost,</strong> and your escort contract with it');
    if (r.xp) {
      // P11-03: a level-up says what the new points could unlock, of the gear you have.
      const un = r.xp.levels ? CL.gear.unlocks(CL.campaign) : [];
      const unlock = un.length ? ` (your points would unlock ${escapeHtml(un.map((x) => CL.content.item(x.item).name).join(', '))})` : '';
      const lv = r.xp.levels ? ` · <strong>Level up! Now level ${CL.campaign.character.level}</strong>${unlock}` : '';
      const ready = r.xp.ready ? ` · ${r.xp.ready} soldier${r.xp.ready === 1 ? '' : 's'} ready to upgrade` : '';
      const how = r.xp.personalXp ? ` (${r.xp.victoryXp} for the ${win ? 'victory' : 'fight'}, ${r.xp.personalXp} for your blows)` : ''; // P12-23
      lines.push(`+${r.xp.heroXp} XP${how}${lv}${r.xp.troopXp ? ` · troops +${r.xp.troopXp} XP` : ''}${ready}`);
    }
    if (win) lines.push(`Loot: ${describeItems(r.gift ? { [r.gift]: 1, ...r.loot } : r.loot) || 'nothing of value'}`);
    else if (r.lostItem) lines.push(`Taken by your captors: ${CL.content.item(r.lostItem).name}`);
    if (!win && r.medicineTaken) lines.push(`Your captors took ${r.medicineTaken} medicine`);
    if (wounded.length) lines.push(`<small>Wounded soldiers can't fight until day ${recoverDay}. Travel or rest in a settlement to pass the time.</small>`);
    else more.push('<small>No soldiers wounded.</small>');
    if (!report) return lines.join('<br>');
    return `${lines.join('<br>')}<details class="reportMore"><summary>▸ More: your divisions, you, who did what</summary><p>${more.join('<br>')}</p></details>`;
  }

  CL.party = {
    headcount,
    UPGRADE_XP,
    XP,
    partyCap,
    canHireMany,
    recruitMany,
    LIMIT,
    OFFER,
    offerFull,
    offerPace,
    menHere,
    takeMen,
    daysUntil,
    offerWords,
    waitCost,
    MORE_MEN,
    sanitizeOffers,
    limitParts,
    upgradeOptions,
    readyFor,
    upgrade,
    soldierUpgrades,
    upgradeSoldier,
    retireSoldier,
    upgradeAllPlan,
    upgradeAll,
    awardXp,
    battleXp,
    resultHtml,
    rosterNames,
    currentSettlement,
    recruitsHere,
    troopsOffered,
    canRest,
    canRecruit,
    recruitPrice,
    recruit,
    healthySoldiers,
    woundedSoldiers,
    troopOf,
    dayNumber,
    advanceDays,
    rest,
    rollCasualties,
    rollLoot,
    applyBattleResult,
    describeItems,
    endBattle,
  };
})(typeof window !== 'undefined' ? window : globalThis);
