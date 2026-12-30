/* Crownless contracts (GDD §4 repeatable work): one reusable lifecycle for three templates —
 *   offered → accepted (active) → done → paid
 *                               ↘ deadline passed (failed) / abandoned / target lost (void)
 *   hunt:     destroy a marked band; paid when you return to the giver.
 *   escort:   a marked caravan rolls toward its destination only while you stay close; a Reaver
 *             ambush waits on the route. Paid on arrival at the destination.
 *   delivery: carry goods (a refundable deposit at their value) or a sealed message; paid on
 *             arrival at the destination.
 * State: CL.campaign.contract (one at a time), contractOffers[settlementId][templateId], contractsDone. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const A = () => CL.autoresolve;

  const OFFER_REFRESH_DAYS = 3;
  const Y_ASPECT = 0.5636; // the map is wider than tall; offsets look round on screen
  const TARGET_EDGE = 5; // map units: contract targets are placed this far inside the map's edges
  const xy = ([x, y]) => ({ x, y });
  const tpl = (id) => CL.content.get('contracts', id);
  const templates = () => Object.values(CL.content.table('contracts'));
  /** The templates a board rolls its own offers from (P9-02: not the envoy, which the game posts). */
  const rolled = () => templates().filter((t) => t.board !== false);
  const settlement = (id) => CL.content.get('settlements', id);
  const offersContracts = (sid) => Boolean(sid && settlement(sid).services.includes('contracts'));
  const fill = (text, k) => text.replace('{giver}', settlement(k.giver).name).replace('{to}', k.to ? settlement(k.to).name : '').replace('{treaty}', k.envoy ? TREATY[k.envoy.kind] || 'terms' : '');
  const TREATY = { truce: 'a truce', peace: 'peace', alliance: 'an alliance', trade: 'a treaty of trade' };
  const between = (lo, hi, r) => lo + (hi - lo) * r;

  // ---- Offers ----

  // P12-27: the opening under honest odds, in Debug (Contracts): a band's least size and its strength. With the
  // fighters counted a lone new hero is quoted 54% against three looters and 11% against four: bands of two, sized
  // at 0.7 of the templates' strength, give it contracts it can win (the owner, 2026-12-12; docs/changes/p12-27.md).
  const CONTRACT_BAND = { least: 2, strength: 0.7 };
  CL.tuning?.register('contracts.least', { group: 'Contracts', label: 'A contract band, at least', unit: 'fighters', help: "P12-27: a hunt's or an ambush's band is never smaller than this (or its template's own least, if smaller).", default: CONTRACT_BAND.least, min: 1, max: 6, step: 1, kind: 'number' });
  CL.tuning?.register('contracts.strength', { group: 'Contracts', label: 'Contract bands sized at', unit: '× the template', help: "P12-27: every contract band's strength range, against yours, times this.", default: CONTRACT_BAND.strength, min: 0.3, max: 2, step: 0.05, kind: 'number' });
  const tun = (id, fallback) => CL.tuning?.get(id) ?? fallback;

  /** Build a band whose power is the given multiple range of the player's, from a troop pool. */
  function rollTroops(c, t, strength = t.strength, most = t.maxTroops) {
    const k = tun('contracts.strength', CONTRACT_BAND.strength);
    const [lo, hi] = strength.map((x) => x * k);
    const least = Math.min(t.minTroops, tun('contracts.least', CONTRACT_BAND.least));
    const target = A().counted(A().oddsStrength(c), A().playerBodies(c)) * between(lo, hi, A().next(c)); // P12-26: fighters counted, as the odds weigh them
    const troops = {};
    let power = 0;
    let n = 0;
    while (n < most && (n < least || A().counted(power, n) < target)) {
      const id = t.troopPool[Math.floor(A().next(c) * t.troopPool.length)];
      troops[id] = (troops[id] || 0) + 1;
      power += A().troopPower(id);
      n++;
    }
    return troops;
  }

  /** A destination for escort and delivery: another settlement within the template's distance. */
  function pickDestination(c, sid, t) {
    const s = settlement(sid);
    const dist = (o) => CL.world.mapDist(s.mapX, s.mapY, o.mapX, o.mapY);
    const all = Object.values(CL.content.table('settlements')).filter((o) => o.id !== sid);
    let pool = all.filter((o) => dist(o) >= t.distance[0] && dist(o) <= t.distance[1]);
    if (!pool.length) pool = all;
    return pool[Math.floor(A().next(c) * pool.length)];
  }

  /**
   * P9-B3: the work a board offers fits the company. Bands and ambushes are matched to the company's
   * strength as always, but no longer stop at the template's largest band (14) once the company passes
   * `from` (the hero, companions and soldiers): the most grows in proportion. A hunt pays by the band's
   * size; an escort by the same factor.
   */
  const WORK = { from: 20 };
  const workScale = (c) => Math.max(1, (1 + CL.party.headcount(c)) / WORK.from);

  /** P9-L1: what an escort from one place to another pays (as the board's escort would). */
  function escortPay(c, from, to) {
    const t = tpl('escort');
    const a = settlement(from);
    const b = settlement(to);
    return Math.round((t.reward.goldBase + t.reward.goldPerLeague * Math.round(CL.world.mapDist(a.mapX, a.mapY, b.mapX, b.mapY))) * workScale(c));
  }

  /**
   * P12-19: a contract's time limit follows the ride it asks for (the company's pace when it is offered;
   * an escort's is its caravan's): `slack` times the ride and `extra` days to find the target or wait out
   * a storm, in half days, at least `min`, never more than the template's limit. A rush job (`rush`) has
   * less time and pays more.
   */
  const DEADLINE = { slack: 2.5, extra: 1, min: 2, rush: { slack: 1.5, extra: 0.5, min: 1, pay: 1.4, chance: 0.3 } };
  /**
   * P12-19: work shaped by the world when it is offered (`why`): a raid near the board this month makes a
   * hunt urgent and better paid; a war of the board's realm puts a bigger ambush on an escort's road, and
   * pays for it; a delivery may carry what its destination is short of. Never a new kind of work.
   */
  const WORLD = { raidReach: 25, raidDays: 30, raidPay: 1.25, warAmbush: 1.2, warPay: 1.25, short: 1.2, shortPay: 1.2, shortChance: 0.5 };
  const WHY = {
    raids: 'Raiders struck near here this month. The work is urgent, and it pays more.',
    war: 'With the war, the roads are dangerous: a bigger ambush waits, and the pay is better.',
    short: '{to} is short of {good}, and pays more for it.',
    rush: 'It must arrive quickly: less time, and better pay.',
  };
  const whyWords = (o) => (o.why ? WHY[o.why].replace('{to}', o.to ? settlement(o.to).name : '').replace('{good}', o.good ? CL.content.get('markets', o.good).name : '') : '');

  /** A caravan's pace on the map, map units a day: a wagon and its drivers. */
  function caravanPace() {
    const W = CL.world;
    const t = Object.values(CL.content.table('party_templates')).find((x) => x.kind === 'caravan');
    return W.baseOf(t) * W.sizeFactor(3) * 24;
  }
  /** Days to ride from a settlement to a point, at the company's pace (an escort: its caravan's). */
  function rideDays(c, sid, x, y, kind) {
    const s = settlement(sid);
    const W = CL.world;
    let pace = W.speedOf(null, c, s.mapX, s.mapY) * 24;
    if (kind === 'escort') pace = Math.min(pace, caravanPace());
    return W.mapDist(s.mapX, s.mapY, x, y) / Math.max(1e-6, pace);
  }
  function timeLimit(ride, t, rush) {
    const r = rush ? DEADLINE.rush : DEADLINE;
    return Math.min(t.timeLimitDays, Math.max(r.min, Math.ceil((ride * r.slack + r.extra) * 2) / 2));
  }
  /** Was a place within `raidReach` of this one raided in the last `raidDays`? */
  function raidedNear(c, s) {
    for (const [id, h] of Object.entries(c.holdings || {})) {
      const o = CL.content.table('settlements')[id];
      if (o && h?.raided != null && h.raided > c.day - WORLD.raidDays && CL.world.mapDist(s.mapX, s.mapY, o.mapX, o.mapY) <= WORLD.raidReach) return true;
    }
    return false;
  }
  /** Is the board's realm at war with anyone? */
  function atWar(c, sid) {
    const owner = CL.realm.owner(sid, c);
    return Boolean(owner) && CL.realm.realms(c).some((f) => f.id !== owner && CL.realm.relation(c, owner, f.id) === 'war');
  }

  /** A hunt's time and pay, by its band and its ride. */
  function price(c, o) {
    const t = tpl(o.template);
    const size = Object.values(o.troops).reduce((a, b) => a + b, 0);
    o.days = timeLimit(rideDays(c, o.giver, o.x, o.y, t.kind), t, false);
    o.reward.gold = Math.round((t.reward.goldBase + t.reward.goldPerTroop * size) * (o.why === 'raids' ? WORLD.raidPay : 1));
    o.reward.xp = t.reward.xpBase + t.reward.xpPerTroop * size;
    return o;
  }

  function makeOffer(c, sid, templateId = 'bandit_hunt', dest = null) {
    const t = tpl(templateId);
    const s = settlement(sid);
    const base = { id: c.nextContractId++, template: t.id, giver: sid, days: t.timeLimitDays, offeredUntil: c.day + OFFER_REFRESH_DAYS };
    const k = workScale(c);
    if (t.kind === 'hunt') {
      const troops = rollTroops(c, t, t.strength, Math.round(t.maxTroops * Math.sqrt(k)));
      const angle = A().next(c) * Math.PI * 2;
      const dist = between(t.distance[0], t.distance[1], A().next(c));
      const at = CL.world.clampToMap(s.mapX + Math.cos(angle) * dist, s.mapY + (Math.sin(angle) * dist) / Y_ASPECT, TARGET_EDGE);
      const raids = raidedNear(c, s);
      return price(c, {
        ...base,
        troops,
        ...xy(at),
        reward: { gold: 0, renown: t.reward.renown, xp: 0 },
        ...(raids ? { why: 'raids' } : {}),
      });
    }
    const to = dest ? settlement(dest) : pickDestination(c, sid, t);
    const leagues = Math.round(CL.world.mapDist(s.mapX, s.mapY, to.mapX, to.mapY));
    const reward = { gold: t.reward.goldBase + t.reward.goldPerLeague * leagues, renown: t.reward.renown, xp: t.reward.xpBase + t.reward.xpPerLeague * leagues };
    const ride = rideDays(c, sid, to.mapX, to.mapY, t.kind);
    const rush = !dest && A().next(c) < DEADLINE.rush.chance;
    const days = dest ? base.days : timeLimit(ride, t, rush);
    const paid = (gold, why) => ({ reward: { ...reward, gold: Math.round(gold) }, ...(why ? { why } : {}) });
    if (t.kind === 'escort') {
      // The ambush waits 40–70% of the way along the road; bigger in a war, which pays for it.
      const f = between(0.4, 0.7, A().next(c));
      const war = !dest && atWar(c, sid);
      const strength = war ? t.ambushStrength.map((n) => n * WORLD.warAmbush) : t.ambushStrength;
      const gold = reward.gold * k * (war ? WORLD.warPay : rush ? DEADLINE.rush.pay : 1);
      return { ...base, days: war ? timeLimit(ride, t, false) : days, to: to.id, troops: rollTroops(c, t, strength, Math.round(t.maxTroops * Math.sqrt(k))), x: s.mapX + (to.mapX - s.mapX) * f, y: s.mapY + (to.mapY - s.mapY) * f, ...paid(gold, war ? 'war' : rush ? 'rush' : null) };
    }
    // Delivery: goods or a letter.
    if (A().next(c) < t.letterChance) return { ...base, days, to: to.id, letter: true, ...paid(reward.gold * (rush ? DEADLINE.rush.pay : 1), rush ? 'rush' : null) };
    const goods = CL.trade.goods();
    let good = goods[Math.floor(A().next(c) * goods.length)].id;
    // Half the loads are what the destination is shortest of; when it is truly short, it pays more for it.
    if (A().next(c) < WORLD.shortChance) good = goods.map((g) => g.id).sort((a, b) => CL.trade.scarcity(c, to.id, b) - CL.trade.scarcity(c, to.id, a))[0];
    const short = CL.trade.scarcity(c, to.id, good) >= WORLD.short;
    const qty = Math.round(between(t.goodsQty[0], t.goodsQty[1], A().next(c)));
    const deposit = CL.content.get('markets', good).basePrice * qty;
    const gold = reward.gold * (short ? WORLD.shortPay : rush ? DEADLINE.rush.pay : 1) + deposit;
    return { ...base, days: short ? timeLimit(ride, t, false) : days, to: to.id, good, qty, deposit, ...paid(gold, short ? 'short' : rush ? 'rush' : null) };
  }

  /**
   * P12-19: how a fight for this offer looks for the company as it stands: its odds (null: no fight) and
   * a word for them, shown before you accept.
   */
  function danger(c, o) {
    if (!o.troops) return null;
    // P17-19: with the parties near enough to the camp or the ambush to join in, as they stand now.
    const t = CL.content.get('party_templates', tpl(o.template).band);
    const est = CL.parties.autoEstimate(c, { kind: 'party', party: { id: null }, t, troops: o.troops, at: { x: o.x, y: o.y } });
    const { odds } = est;
    return { odds, joined: est.help.list.filter((j) => j.side === 'enemy').length, word: A().riskWord(odds) }; // P17-12: the same words as every fight
  }

  /** Every offer on a settlement's board (one per template), refreshed when stale. */
  function offersAt(c, sid) {
    if (!offersContracts(sid) || !CL.rights.may(c, 'player', 'contract', sid).ok) return []; // no work for enemies (P8-03)
    if (!c.contractOffers[sid]) c.contractOffers[sid] = {};
    const board = c.contractOffers[sid];
    expireEnvoy(c, sid);
    for (const t of rolled()) {
      const o = board[t.id];
      if (o === null && c.day < (board[`${t.id}_until`] || 0)) continue; // taken; the board refills later
      if (!o || c.day >= o.offeredUntil) {
        board[t.id] = makeOffer(c, sid, t.id);
        delete board[`${t.id}_until`];
      }
      CL.firstWeek?.suit(c, board[t.id]); // P17-10: the first job is one you should win
    }
    return templates()
      .map((t) => board[t.id])
      .filter(Boolean);
  }

  /**
   * P9-02: a realm's offer of a treaty, posted on its capital's board as an envoy's errand: a sealed
   * letter to the other capital. Returns the offer posted, or null (a board without one, or one taken).
   */
  function postEnvoy(c, from, to, envoy, rules) {
    if (!offersContracts(from) || from === to) return null;
    c.contractOffers[from] ||= {};
    const board = c.contractOffers[from];
    if (board.envoy) return null;
    const t = tpl('envoy');
    board.envoy = { id: c.nextContractId++, template: 'envoy', giver: from, days: t.timeLimitDays, offeredUntil: c.day + rules.days, to, letter: true, reward: { gold: rules.gold, renown: t.reward.renown, xp: t.reward.xpBase }, envoy };
    CL.diag.log('info', 'Envoy posted', { at: from, to, kind: envoy.kind });
    return board.envoy;
  }
  /** P9-02: an envoy's errand left on the board too long: the offer goes without you. */
  function expireEnvoy(c, sid) {
    const board = c.contractOffers?.[sid];
    const o = board?.envoy;
    if (!o || c.day < o.offeredUntil) return;
    delete board.envoy;
    CL.diag.log('info', 'Envoy not taken', { at: sid, kind: o.envoy.kind });
    CL.diplomacy?.onEnvoy(c, o.envoy, false);
  }

  /** The offer of one template at a settlement (the bandit hunt by default). Null if none. */
  function offerAt(c, sid, templateId = 'bandit_hunt') {
    return offersAt(c, sid).find((o) => o.template === templateId) || null;
  }

  // ---- Lifecycle ----

  const active = (c = CL.campaign) => c.contract;

  /** A marked party on the map for this contract, placed at x, y. */
  function markParty(c, templateId, troops, x, y, extra) {
    const p = CL.parties.spawn(c, templateId);
    Object.assign(p, { troops: { ...troops }, x, y, tx: null, ty: null, anchor: { x, y }, ...extra });
    p.seenAt = { x, y, day: c.day }; // P7-04: the giver tells you where it is; the map keeps that mark
    return p;
  }

  function accept(c, sid, templateId = 'bandit_hunt') {
    if (c.contract) return { ok: false, reason: 'Finish your current contract first' };
    const o = offerAt(c, sid, templateId);
    if (!o) return { ok: false, reason: 'No contracts here' };
    if (o.deposit && c.gold < o.deposit) return { ok: false, reason: `You need ${CL.count(o.deposit, 'crown')} for the deposit` };
    start(c, o);
    c.contractOffers[sid][templateId] = null; // the board refills when offers refresh
    c.contractOffers[sid][`${templateId}_until`] = o.offeredUntil;
    CL.firstDay?.note(c, 'job'); // P17-09
    return { ok: true };
  }

  /**
   * P9-L1: a lord's petition, an escort of their own caravan from their fief to a town of their realm
   * (`gold`: what they pay; `days` to do it). The board's escort rules, the petition's reward.
   */
  function forLord(c, from, to, { gold, days, petition }) {
    if (c.contract) return { ok: false, reason: 'Finish your current contract first' };
    const o = makeOffer(c, from, 'escort', to);
    Object.assign(o, { days, petition, reward: { ...o.reward, gold } });
    start(c, o);
    return { ok: true };
  }

  /** Begin a contract from its offer: its marked parties on the map. */
  function start(c, o) {
    const sid = o.giver;
    const t = tpl(o.template);
    const k = { ...o, status: 'active', deadline: c.day + o.days };
    if (t.kind === 'hunt') {
      k.partyId = markParty(c, t.band, o.troops, o.x, o.y, { contractId: o.id }).id;
    } else if (t.kind === 'escort') {
      const s = settlement(sid);
      const owner = CL.realm.owner(sid, c);
      const caravanTpl = Object.values(CL.content.table('party_templates')).find((x) => x.kind === 'caravan' && x.faction === owner) || Object.values(CL.content.table('party_templates')).find((x) => x.kind === 'caravan');
      const caravan = markParty(c, caravanTpl.id, { levy: 2 }, s.mapX, s.mapY, { contractId: o.id, escortTo: o.to });
      delete caravan.anchor;
      k.partyId = caravan.id;
      k.ambushId = markParty(c, t.band, o.troops, o.x, o.y, { contractId: o.id, ambush: true }).id;
    } else if (o.good) {
      CL.accounts.spend(c, o.deposit, 'contract deposit');
      c.cargo[o.good] = (c.cargo[o.good] || 0) + o.qty;
    }
    c.contract = k;
    CL.diag.log('info', 'Contract accepted', { id: o.id, template: o.template, giver: sid, to: o.to, reward: o.reward, ...(o.petition != null ? { petition: o.petition } : {}) });
    return k;
  }

  /** Remove this contract's marked parties from the map (escort caravan and ambush). */
  function clearParties(c, k) {
    for (const id of [k.kind === 'hunt' ? null : k.partyId, k.ambushId]) {
      const p = id != null && CL.parties.find(c, id);
      if (p) c.parties.splice(c.parties.indexOf(p), 1);
    }
  }

  function end(c, status, note) {
    const k = c.contract;
    CL.diag.log(status === 'collected' ? 'info' : 'warn', `Contract ${status}`, { id: k.id, note });
    if (tpl(k.template).kind !== 'hunt') clearParties(c, { ...k, kind: tpl(k.template).kind });
    c.contract = null;
    if (k.petition != null) CL.nobles?.onContract(c, k, status); // P9-L1: a lord's escort, done or failed
    if (k.envoy) CL.diplomacy?.onEnvoy(c, k.envoy, status === 'collected'); // P9-02: the offer is put
  }

  /** The marked band was destroyed by the player. */
  function onTargetDefeated(c, p) {
    const k = c.contract;
    if (!k || k.partyId !== p.id || k.status !== 'active' || tpl(k.template).kind !== 'hunt') return;
    k.status = 'done';
    CL.ui.message(fill(tpl(k.template).done, k));
    CL.diag.log('info', 'Contract target defeated', { id: k.id });
  }

  /**
   * An escort's ambush took the wagon (P7-11): it burned in the fight, or the fight was lost. The
   * caravan is lost and the contract fails, as abandoning it would.
   */
  function onCaravanLost(c, p) {
    const k = c.contract;
    if (k?.status !== 'active' || tpl(k.template).kind !== 'escort' || k.ambushId !== p.id) return;
    CL.ui.message(`The caravan bound for ${settlement(k.to).name} is lost. Your contract from ${settlement(k.giver).name} has failed, and your name suffers for it.`);
    fail(c, 'caravan lost');
  }

  /** The marked band was destroyed by someone else (a patrol, off-screen): void, no penalty. */
  function onTargetLost(c, p) {
    const k = c.contract;
    if (!k || k.partyId !== p.id || k.status !== 'active') return;
    CL.ui.message(`Another company broke the band before you could. Your contract from ${settlement(k.giver).name} is void.`);
    end(c, 'void', 'target destroyed by others');
  }

  /** Release the marked band back into the world as an ordinary band. */
  function releaseTarget(c) {
    const k = c.contract;
    if (tpl(k.template).kind !== 'hunt') return;
    const p = CL.parties.find(c, k.partyId);
    if (p) {
      delete p.contractId;
      delete p.anchor;
    }
  }

  function fail(c, reason) {
    const t = tpl(c.contract.template);
    c.renown = Math.max(0, c.renown - t.failRenown);
    releaseTarget(c);
    end(c, 'failed', reason);
  }

  /** Escort and delivery pay on arrival: the job is done and paid in one go. */
  function finishOnArrival(c) {
    const k = c.contract;
    tradeArrives(c, k);
    k.status = 'done';
    k.payAt = k.to;
    CL.ui.message(fill(tpl(k.template).done, k));
    return collect(c, true); // paid on the spot, even if the caravan rolls in a moment before you
  }

  /**
   * Trade-world: what an escort or delivery brings in eases that good's price at the destination
   * (as a regular caravan does, GDD §9), and the road hears of it (regional news).
   */
  function tradeArrives(c, k) {
    const kind = tpl(k.template).kind;
    const p = kind === 'escort' ? CL.parties.find(c, k.partyId) : null;
    const good = kind === 'escort' ? p?.good : k.good;
    const T = CL.trade;
    if (good && c.markets[k.to]?.[good] != null) {
      c.markets[k.to][good] = Math.max(T.SCARCITY.min, Math.round((c.markets[k.to][good] - CL.parties.CARAVAN_EFFECT) * 1000) / 1000);
    }
    if (kind === 'escort') {
      CL.news.record(c, 'escort_arrived', { dest: k.to, good, faction: CL.realm.owner(k.giver, c) });
      CL.retinue?.onEvent(c, 'caravan_saved'); // some companions like this (P7-06)
    }
    else if (good) CL.news.record(c, 'delivered', { dest: k.to, good });
  }

  /**
   * The player entered a settlement. A delivery is handed over; an escort is done if its caravan
   * is close behind.
   */
  function onArrive(c, sid) {
    const k = c.contract;
    if (!k) scoutWord(c, sid); // P12-19: a scout reads the board as you ride in
    if (k?.status !== 'active' || k.to !== sid) return null;
    const kind = tpl(k.template).kind;
    if (kind === 'delivery') {
      if (k.good && (c.cargo[k.good] || 0) < k.qty) {
        CL.ui.message(`You need ${k.qty} ${CL.content.get('markets', k.good).name} to complete the delivery.`);
        return null;
      }
      if (k.good) {
        c.cargo[k.good] -= k.qty;
        if (!c.cargo[k.good]) delete c.cargo[k.good];
      }
      return finishOnArrival(c);
    }
    if (kind === 'escort') {
      const p = CL.parties.find(c, k.partyId);
      const s = settlement(sid);
      if (p && CL.world.mapDist(p.x, p.y, s.mapX, s.mapY) <= tpl(k.template).escortRange) return finishOnArrival(c);
      CL.ui.message('The caravan is not with you. Go back for it.');
    }
    return null;
  }

  // ---- Where the player looks (P12-19) ----

  /** What a job pays you after any deposit is handed back. */
  const net = (o) => o.reward.gold - (o.deposit || 0);

  /** The settlement menu's note on its board: "3 posted · one pays more than usual". */
  function boardWords(c, sid) {
    if (!offersContracts(sid)) return '';
    const offers = offersAt(c, sid);
    if (!offers.length) return 'Nothing posted';
    const more = offers.filter((o) => o.why).length;
    return `${offers.length} posted${more ? ` · ${more === 1 ? 'one pays' : `${more} pay`} more than usual` : ''}`;
  }

  /** A scout reads the board as you ride in, and names the best work on it you can win. */
  function scoutWord(c, sid) {
    const s = CL.scout?.get(c);
    if (!s || c.contract || !offersContracts(sid)) return null;
    const best = offersAt(c, sid)
      .map((o) => ({ o, d: danger(c, o) }))
      .filter((x) => !x.d || x.d.odds >= 0.6)
      .sort((a, b) => net(b.o) - net(a.o))[0];
    if (!best) return null;
    const text = `Scout ${s.name}: the board here has a ${tpl(best.o.template).name.toLowerCase()} for ${CL.count(net(best.o), 'crown')}${best.d ? `, ${Math.round(best.d.odds * 100)}% to win (${best.d.word})` : ''}.${best.o.why ? ' It pays more than usual.' : ''}`;
    CL.ui.message(text);
    return text;
  }

  /**
   * The Journal: your contract, and the work still posted on boards you have read, nearest first
   * (what you saw there; it is not rolled again from afar).
   */
  function journal(c, n = 5) {
    const here = c.world;
    const lines = [];
    if (c.contract) lines.push(`Your contract: ${summary(c)}.`);
    const seen = [];
    for (const [sid, board] of Object.entries(c.contractOffers || {})) {
      const s = CL.content.table('settlements')[sid];
      if (!s) continue;
      for (const o of Object.values(board)) {
        if (!o?.template || c.day >= o.offeredUntil) continue;
        seen.push({ o, s, d: CL.world.mapDist(here.x, here.y, s.mapX, s.mapY) });
      }
    }
    seen.sort((a, b) => a.d - b.d);
    for (const { o, s } of seen.slice(0, n)) {
      const where = o.to ? ` to ${settlement(o.to).name}` : '';
      lines.push(`${s.name}: ${tpl(o.template).name.toLowerCase()}${where}, ${CL.count(net(o), 'crown')}${o.why ? ' (pays more than usual)' : ''}; posted until day ${CL.party.dayNumber(o.offeredUntil)}.`);
    }
    return lines;
  }

  /** Called by the world sim: the escorted caravan reached its destination. */
  function onCaravanArrived(c, p) {
    const k = c.contract;
    if (k?.status !== 'active' || k.partyId !== p.id) return;
    const w = c.world;
    const s = settlement(k.to);
    const near = CL.world.mapDist(w.x, w.y, s.mapX, s.mapY) <= tpl(k.template).escortRange;
    if (near) finishOnArrival(c);
  }

  /** Daily check from the campaign clock: an active contract past its deadline fails. */
  function tick(c) {
    for (const sid of Object.keys(c.contractOffers || {})) expireEnvoy(c, sid); // P9-02
    const k = c.contract;
    if (k?.status === 'active' && c.day > k.deadline) {
      CL.ui.message(`Your contract from ${settlement(k.giver).name} has run out. Your name suffers for it.`);
      fail(c, 'deadline');
    }
  }

  function abandon(c) {
    if (!c.contract) return false;
    if (c.contract.status === 'done') return false; // just collect it
    fail(c, 'abandoned');
    return true;
  }

  /** Collect the reward where it is paid: the giver for hunts, the destination for escort and delivery. */
  function collect(c, onTheSpot = false) {
    const k = c.contract;
    if (k?.status !== 'done' || (!onTheSpot && c.world.location !== (k.payAt || k.giver))) return null;
    CL.accounts.earn(c, k.reward.gold, 'contract reward');
    c.renown += k.reward.renown;
    CL.audio?.play('coin');
    const levels = CL.character.award('contract', k.reward.xp, c).levels; // P12-23: by the contract's size and ride, as set when posted
    c.contractsDone += 1;
    CL.story.emit('contract', { template: k.template, giver: k.giver }, c);
    CL.training?.report(c, 'favour', k);
    CL.realm.adjust(c, CL.realm.owner(k.giver, c), tpl(k.template).standing ?? CL.realm.REP.help, 'contract'); // GDD §10: helping a faction
    end(c, 'collected');
    return { ...k.reward, levels };
  }

  /** Days left (negative once late), for the HUD. */
  const daysLeft = (c = CL.campaign) => (c.contract?.status === 'active' ? c.contract.deadline - c.day : null);

  /** One line for the HUD and the board. */
  function summary(c = CL.campaign) {
    const k = c.contract;
    if (!k) return null;
    if (k.status === 'done') return 'contract done — collect pay';
    const left = `${Math.max(0, daysLeft(c)).toFixed(1)}d left`;
    const kind = tpl(k.template).kind;
    if (kind === 'escort') return `escort to ${settlement(k.to).name} · ${left}`;
    if (kind === 'delivery') return `deliver to ${settlement(k.to).name} · ${left}`;
    return `contract ${left}`;
  }

  // ---- Save ----

  function sanitizeContract(k, d) {
    const t = k && typeof k === 'object' && CL.content.table('contracts')[k.template];
    const lords = Number.isInteger(k?.petition) && CL.content.table('settlements')[k.giver]?.services.includes('trade'); // P9-L1: a lord's escort from their fief
    if (!t || !(offersContracts(k.giver) || lords) || !Number.isInteger(k.id)) return null;
    const num = (n) => typeof n === 'number' && Number.isFinite(n);
    const troops = {};
    for (const [id, n] of Object.entries(k.troops || {})) {
      if (CL.content.table('troops')[id] && Number.isInteger(n) && n > 0) troops[id] = n;
    }
    if (t.kind !== 'delivery' && !Object.keys(troops).length) return null;
    if (t.kind !== 'hunt' && (!CL.content.table('settlements')[k.to] || k.to === k.giver)) return null;
    const r = k.reward || {};
    // Same field order as the game writes them (offer, then accept), so a reload is byte-identical.
    const out = { id: k.id, template: k.template, giver: k.giver, days: num(k.days) ? k.days : t.timeLimitDays, offeredUntil: num(k.offeredUntil) ? k.offeredUntil : d.day };
    if (t.kind !== 'hunt') out.to = k.to;
    if (t.kind === 'delivery') {
      if (k.letter === true) out.letter = true;
      else if (CL.content.table('markets')[k.good]?.tradeGood && Number.isInteger(k.qty) && k.qty > 0) {
        Object.assign(out, { good: k.good, qty: Math.min(k.qty, 99), deposit: num(k.deposit) ? Math.max(0, k.deposit) : 0 });
      } else return null;
    }
    if (Object.keys(troops).length) out.troops = troops;
    // Off the map's edge is pulled back onto it; no position at all falls back to the world's start.
    if (t.kind !== 'delivery') Object.assign(out, num(k.x) && num(k.y) ? xy(CL.world.clampToMap(k.x, k.y)) : { x: CL.world.start().mapX, y: CL.world.start().mapY });
    out.reward = { gold: num(r.gold) ? Math.max(0, r.gold) : 0, renown: num(r.renown) ? r.renown : 0, xp: num(r.xp) ? r.xp : 0 };
    if (Object.hasOwn(WHY, k.why ?? '')) out.why = k.why; // P12-19: what in the world shaped the offer
    if (k.status) out.status = ['active', 'done'].includes(k.status) ? k.status : 'active';
    if (num(k.deadline)) out.deadline = k.deadline;
    if (Number.isInteger(k.partyId)) out.partyId = k.partyId;
    if (Number.isInteger(k.ambushId)) out.ambushId = k.ambushId;
    if (k.payAt && CL.content.table('settlements')[k.payAt]) out.payAt = k.payAt;
    if (lords) out.petition = k.petition;
    if (k.template === 'envoy') {
      const e = k.envoy;
      if (!e || !CL.realm.isRealm(e.from) || !CL.realm.isRealm(e.to) || !['truce', 'peace', 'alliance', 'trade'].includes(e.kind)) return null;
      const terms = {};
      if (Number.isInteger(e.terms?.amount) && e.terms.amount > 0 && [e.from, e.to].includes(e.terms.to)) Object.assign(terms, { from: e.terms.from, to: e.terms.to, amount: e.terms.amount });
      if (CL.realm.isRealm(e.terms?.against)) terms.against = e.terms.against;
      out.envoy = { kind: e.kind, from: e.from, to: e.to, terms };
    }
    return out;
  }

  function sanitize(s, d) {
    s.contractOffers = {};
    for (const [sid, raw] of Object.entries(d?.contractOffers || {})) {
      if (!offersContracts(CL.content.table('settlements')[sid] ? sid : null)) continue;
      // Older saves kept one offer object per board; newer ones keep one per template, plus
      // 'taken' markers (template: null, template_until: day) until the board refills.
      const board = {};
      if (raw?.template) {
        const clean = sanitizeContract(raw, s);
        if (clean && clean.giver === sid) board[clean.template] = clean;
      } else {
        for (const t of templates()) {
          const o = raw?.[t.id];
          const untilKey = `${t.id}_until`;
          const until = raw?.[untilKey];
          if (o === null && typeof until === 'number' && Number.isFinite(until)) {
            board[t.id] = null;
            board[untilKey] = until;
            continue;
          }
          const clean = o && sanitizeContract(o, s);
          if (clean && clean.giver === sid && clean.template === t.id) board[t.id] = clean;
        }
      }
      s.contractOffers[sid] = board;
    }
    s.contract = sanitizeContract(d?.contract, s);
    if (s.contract && (!s.contract.status || s.contract.deadline == null)) s.contract = null;
    // An active hunt or escort whose marked party is missing from the saved world can't be completed: void it.
    const kind = s.contract && tpl(s.contract.template).kind;
    if (s.contract?.status === 'active' && kind !== 'delivery' && !s.parties.some((p) => p.id === s.contract.partyId)) s.contract = null;
    s.contractsDone = Number.isInteger(d?.contractsDone) && d.contractsDone >= 0 ? d.contractsDone : 0;
    const ids = [s.contract?.id || 0, ...Object.values(s.contractOffers).flatMap((b) => Object.values(b).map((o) => o?.id || 0))];
    s.nextContractId = Math.max(Number.isInteger(d?.nextContractId) ? d.nextContractId : 1, Math.max(...ids) + 1);
  }

  CL.contracts = {
    Y_ASPECT,
    TARGET_EDGE,
    fill,
    DEADLINE,
    WORLD,
    rideDays,
    danger,
    whyWords,
    boardWords,
    scoutWord,
    journal,
    escortPay,
    forLord,
    postEnvoy,
    OFFER_REFRESH_DAYS,
    WORK,
    workScale,
    makeOffer,
    price,
    offersContracts,
    rollTroops,
    offersAt,
    offerAt,
    active,
    accept,
    onTargetDefeated,
    onTargetLost,
    onCaravanLost,
    onArrive,
    onCaravanArrived,
    tick,
    abandon,
    collect,
    daysLeft,
    summary,
    sanitize,
  };
})(typeof window !== 'undefined' ? window : globalThis);
