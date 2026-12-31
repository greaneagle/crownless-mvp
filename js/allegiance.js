/* Crownless allegiance (P8-04, design §16, §22.5, §25.3): independent, a realm's mercenary, or its
 * sworn vassal; one at a time. `c.allegiance` = { kind, realm, since, until, serviceDays, summonsMissed,
 * history, window, lastOath, nextPay, served, hunt }.
 *
 * - **A mercenary contract** (Service, on a capital's notice board): Neutral standing or better; 30 days
 *   at a weekly pay by renown and company size, from the realm's purse (the ledger's `world`). You fight
 *   its enemies; attacking its own patrols, caravans or lords breaks the contract. Its patrols and lords
 *   take your side in a fight. Every day under contract is a day of service to that realm. It ends at
 *   its term (renewable at the capital) or on a breach.
 * - **A vassal's oath** (Swear fealty, from the ruler at the capital): Friendly standing, 150 renown, and
 *   20 days of mercenary service to that realm or the story's favour (your Q4 side). No pay; land may
 *   be granted (P8-05). Obligations: answer summons (P8-06a, P8-07), never fight the realm's people,
 *   and keep 10 days of service in every 30 (days fighting its enemies, at your fief, or at a summons).
 *   A 30-day window short of service counts as a missed summons.
 * - **Leaving:** ask for release (granted when you owe nothing and the realm is at peace; owing, it
 *   costs 15 standing; at war it is refused; a fief returns to the crown with no claim), defect (−40
 *   standing, the realm's lords hunt you for 10 days, a fief is lost with a `granted` claim kept), or be
 *   expelled (three summonses missed, a breach, or Hostile standing: as defection, without the hunt).
 *   Seven days between oaths.
 * - **The preview:** `preview(c, action, realm)` says what will change and what stays, in plain lines,
 *   before anything happens; `act` does exactly what it said. Your soldiers, money, mill and followers
 *   are never part of any change.
 * Rights to serve, swear and leave are CL.rights's (`serve`, `swear`, `leave`). */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const RULES = {
    term: 30, // days of a mercenary contract
    pay: { base: 20, wages: 1.1, perRenown: 0.1 }, // crowns a week (P9-B3: the company's wages and a tenth more, so a mercenary company pays its way; 3 a soldier before 3.3.0)
    vassal: { renown: 150, serviceDays: 20 }, // to swear (tuned in P8-T)
    window: { days: 30, service: 10 }, // a vassal's service: 10 days in every 30
    release: { owing: -15, early: -10 }, // standing lost asking for release while owing service; a contract left early
    defect: -40,
    huntDays: 10,
    oathGap: 7, // days between oaths
    missedToExpel: 3,
    revokeAt: 2, // P8-08: the second call missed takes a fief back (after a warning at the first)
    standingWarn: 10, // P8-08: a warning this close above Hostile while you hold their land
    historyMax: 12,
  };
  const KINDS = ['independent', 'mercenary', 'vassal'];
  const ENDS = ['term', 'breach', 'release', 'early', 'defect', 'expelled', 'switched'];

  const R = () => CL.realm;
  const factionName = (f) => CL.realm.faction(f)?.name || 'the realm';
  const short = (f) => CL.realm.faction(f)?.short || factionName(f);
  const placeName = (sid) => CL.content.table('settlements')[sid]?.name || sid;

  /** @returns {any} */
  const blank = () => ({ kind: 'independent', realm: null, since: 0, until: null, serviceDays: 0, summonsMissed: 0, history: [], window: null, lastOath: null, nextPay: null, served: null, hunt: null });
  const state = (c) => (c.allegiance ||= blank());
  /** The realm you serve now (mercenary or vassal), or null. */
  const serves = (c) => (state(c).kind === 'independent' ? null : state(c).realm);
  /** The realm you are sworn to as a vassal, or null. */
  const sworn = (c) => (state(c).kind === 'vassal' ? state(c).realm : null);

  /** A week's pay for a mercenary: by renown and what the company costs (P9-B3: its wages and a tenth more). */
  const weeklyPay = (c) => Math.round(RULES.pay.base + RULES.pay.wages * CL.upkeep.weeklyWages(c) + RULES.pay.perRenown * c.renown);

  /** Days of mercenary service you have given a realm, in all (for the vassal's oath). */
  function mercenaryDays(c, f) {
    const a = state(c);
    const past = a.history.filter((h) => h.kind === 'mercenary' && h.realm === f).reduce((n, h) => n + (h.serviceDays || 0), 0);
    return past + (a.kind === 'mercenary' && a.realm === f ? a.serviceDays : 0);
  }

  /** The story's favour: you stood with this realm in Q4. */
  const favour = (c, f) => CL.story?.state(c).flags.q4_side === f;

  /** The realm's capital (where you take service, swear and ask for release). */
  const capital = (f) => R().capitalOf(f);

  /** A vassal's service now: days served in this 30-day window. */
  const owed = (c) => {
    const a = state(c);
    if (a.kind !== 'vassal' || !a.window) return 0;
    return Math.max(0, RULES.window.service - a.window.days);
  };

  /** Is a realm at war with anyone? */
  const atWar = (c, f) => R().kingdoms().some((k) => R().relation(c, f, k.id) === 'war');

  // ---- What changes, before it happens ----

  /** Your holdings that would be affected by leaving a realm (none until P8-05 grants land, or debug). */
  const fiefs = (c, f) => R().fiefsOf(R().PLAYER, c).filter((sid) => R().sovereignOf(sid, c) === f);

  /** What stays yours whatever happens, said once in every preview. */
  function keeps(c) {
    const things = ['soldiers', 'money'];
    if (CL.business?.get(c)) things.push('mill');
    if (Object.values(c.followers || {}).some(Boolean) || c.retinue?.length) things.push('followers');
    return `Your ${things.slice(0, -1).join(', ')} and ${things.at(-1)} stay yours.`;
  }

  /**
   * What an action would do: { ok, why, lines, effects }. `action`: 'serve' (a mercenary contract),
   * 'renew', 'swear', 'release' (ask for release, or leave a contract), 'defect'. `effects` is what
   * `act` applies, so the preview and the change can't disagree.
   */
  function preview(c, action, f = null) {
    const a = state(c);
    const realm = f || a.realm;
    const right = CL.rights.may(c, R().PLAYER, { renew: 'serve', release: 'askRelease' }[action] || action, realm || undefined);
    const lines = [];
    /** @type {any} */
    const effects = { action, realm, rep: 0, hunt: false, lose: [], claim: null, returnTo: null, ends: null, pay: 0 };
    if (!right.ok) return { ok: false, why: right.why, lines: [], effects };
    if (action === 'serve' || action === 'renew') {
      effects.pay = weeklyPay(c);
      lines.push(`You serve the ${factionName(realm)} for ${RULES.term} days, at ${CL.count(effects.pay, 'crown')} a week from their treasury${CL.crowns ? ` (${CL.count(CL.crowns.treasury(c, realm), 'crown')} in it)` : ''}.`);
      lines.push(`Their patrols and lords will side with you; attacking theirs breaks the contract.`);
      if (action === 'serve' && serves(c) && a.realm !== realm) {
        effects.ends = a.kind;
        lines.push(`Your ${a.kind === 'vassal' ? 'oath to' : 'contract with'} the ${factionName(a.realm)} ends.`);
      }
    } else if (action === 'swear') {
      lines.push(`You swear fealty to ${R().titled(R().rulerOf(realm, c), c)} and become a vassal of the ${factionName(realm)}.`);
      lines.push(`You owe ${RULES.window.service} days of service in every ${RULES.window.days}, answer summonses, and never fight the realm's people. There is no pay; land may be granted.`);
      if (a.kind === 'mercenary' && a.realm === realm) lines.push(`Your contract with them ends, served.`);
      else if (serves(c)) {
        effects.ends = a.kind;
        lines.push(`Your ${a.kind === 'vassal' ? 'oath to' : 'contract with'} the ${factionName(a.realm)} ends.`);
      }
    } else if (action === 'release') {
      if (a.kind === 'mercenary') {
        const early = a.until != null && c.day < a.until;
        if (early) effects.rep = RULES.release.early;
        lines.push(early ? `You leave the ${factionName(realm)}'s service ${CL.count(Math.ceil(a.until - c.day), 'day')} early, and lose ${-effects.rep} standing with them.` : `Your contract with the ${factionName(realm)} ends.`);
      } else {
        if (owed(c) > 0 || a.summonsMissed > 0) effects.rep = RULES.release.owing;
        lines.push(effects.rep ? `${R().titled(R().rulerOf(realm, c), c)} releases you, but you owe service: you lose ${-effects.rep} standing with the ${factionName(realm)}.` : `${R().titled(R().rulerOf(realm, c), c)} releases you from your oath, with their thanks.`);
        effects.lose = fiefs(c, realm);
        effects.returnTo = 'crown';
        for (const sid of effects.lose) lines.push(`${placeName(sid)} returns to the crown. You keep no claim to it.`);
      }
    } else if (action === 'defect') {
      effects.rep = RULES.defect;
      effects.hunt = true;
      effects.lose = fiefs(c, realm);
      effects.claim = 'granted';
      lines.push(`You break with the ${factionName(realm)} without leave: you lose ${-RULES.defect} standing with them.`);
      for (const sid of effects.lose) lines.push(`You will lose ${placeName(sid)}. You keep a claim to it.`);
      lines.push(`${short(realm)}'s lords will hunt you for ${RULES.huntDays} days.`);
    }
    // P8-07: what the realm's lords will think of it.
    if (action === 'defect') {
      const friends = (CL.nobles ? Object.keys(c.people) : []).filter((pid) => c.people[pid].realm === realm && !R().rules(pid, c) && CL.nobles.opinion(c, pid, R().PLAYER) >= 10);
      lines.push(friends.length ? `${friends.length} of the ${short(realm)} lords who think well of you will think less of you (−${-CL.nobles.DEEDS.defected}).` : `The ${short(realm)} lords will remember it.`);
    } else if (action === 'release' && effects.rep) lines.push(`${R().titled(R().rulerOf(realm, c), c)} will think a little less of you.`);
    lines.push(keeps(c));
    return { ok: true, why: '', lines, effects };
  }

  /** Record the end of what you were, in the history. */
  function close(c, end) {
    const a = state(c);
    if (a.kind === 'independent') return;
    a.history = [...a.history, { kind: a.kind, realm: a.realm, from: a.since, to: c.day, end, serviceDays: a.serviceDays }].slice(-RULES.historyMax);
    CL.chronicle?.add(c, { day: c.day, kind: 'allegiance', event: end, as: a.kind, by: a.realm });
    Object.assign(a, { kind: 'independent', realm: null, since: c.day, until: null, serviceDays: 0, summonsMissed: 0, window: null, nextPay: null, served: null });
    delete a.warnings;
  }

  /** Give up the realm's holdings you hold: back to the crown, with or without a claim. */
  function giveUp(c, sids, claim) {
    for (const sid of sids) {
      const h = R().holding(sid, c);
      if (!h || h.holder !== R().PLAYER) continue;
      R().transfer(c, sid, { holder: R().rulerOf(h.sovereign, c), willing: !claim, claimKind: claim || 'old', reason: claim ? 'defection' : 'released' });
    }
  }

  /** Do what `preview` said. Returns the preview it acted on, or null when it may not. */
  function act(c, action, f = null) {
    const p = preview(c, action, f);
    if (!p.ok) return null;
    const a = state(c);
    const e = p.effects;
    const realm = e.realm;
    if (action === 'serve' || action === 'renew') {
      if (action === 'renew') {
        a.until = Math.max(a.until ?? c.day, c.day) + RULES.term;
      } else {
        if (serves(c)) close(c, 'switched');
        // A new contract is an oath; taking up service again after a term with the same realm isn't a change of side.
        const again = a.history.at(-1)?.end === 'term' && a.history.at(-1)?.realm === realm;
        Object.assign(a, { kind: 'mercenary', realm, since: c.day, until: c.day + RULES.term, serviceDays: 0, summonsMissed: 0, window: null, nextPay: c.day + 7, served: Math.floor(c.day), lastOath: again ? a.lastOath : c.day });
      }
      CL.ui.message(action === 'renew' ? `Your contract with the ${factionName(realm)} runs ${RULES.term} more days.` : `You take service with the ${factionName(realm)}: ${CL.count(weeklyPay(c), 'crown')} a week.`);
    } else if (action === 'swear') {
      const served = a.kind === 'mercenary' && a.realm === realm;
      if (serves(c)) close(c, served ? 'term' : 'switched');
      Object.assign(a, { kind: 'vassal', realm, since: c.day, until: null, serviceDays: 0, summonsMissed: 0, window: { start: c.day, days: 0 }, nextPay: null, served: null, lastOath: c.day });
      CL.ui.message(`You kneel before ${R().titled(R().rulerOf(realm, c), c)} and rise a vassal of the ${factionName(realm)}.`);
    } else if (action === 'release') {
      if (e.rep) R().adjust(c, realm, e.rep, 'released owing service');
      if (e.rep && a.kind === 'vassal') CL.nobles?.note(c, R().rulerOf(realm, c), R().PLAYER, 'refused', { kin: false });
      giveUp(c, e.lose, null);
      const early = a.kind === 'mercenary' && e.rep;
      close(c, early ? 'early' : a.kind === 'mercenary' ? 'term' : 'release');
      CL.ui.message(`You are free of the ${factionName(realm)}.`);
    } else if (action === 'defect') {
      R().adjust(c, realm, e.rep, 'defected');
      for (const pid of Object.keys(c.people)) if (c.people[pid].realm === realm) CL.nobles?.note(c, pid, R().PLAYER, 'defected', { kin: false }); // the realm's lords and ruler remember (P8-07)
      giveUp(c, e.lose, 'granted');
      close(c, 'defect');
      a.hunt = { realm, until: c.day + RULES.huntDays };
      CL.ui.message(`You have broken with the ${factionName(realm)}. Their lords will be looking for you.`);
    }
    CL.diag.log('info', 'Allegiance', { action, realm, kind: a.kind });
    return p;
  }

  /**
   * P9-03: you founded a realm. Your service ends; breaking with a liege that way is a defection
   * (their standing of you falls), but your land goes with you to your realm.
   */
  function crowned(c, old) {
    const a = state(c);
    if (a.kind === 'independent') return;
    const was = a.realm;
    if (a.kind === 'vassal' && was === old) R().adjust(c, was, RULES.defect, 'founded a realm');
    close(c, a.kind === 'vassal' && was === old ? 'defect' : 'switched');
  }

  /**
   * P9-04: you take the rising's side (`to`) against the crown you served (`from`): a defection, and your
   * fiefs of it go with you. With `home`, the rising is over: back to the realm (`keep`), or out (the
   * crown won).
   */
  function joinRising(c, from, to, { home = false, keep = true } = {}) {
    const a = state(c);
    if (home) {
      if (!keep) return close(c, 'expelled');
      Object.assign(a, { kind: 'vassal', realm: to, window: { start: c.day, days: 0 } });
      return;
    }
    R().adjust(c, from, RULES.defect, 'joined the rising');
    close(c, 'defect');
    for (const sid of R().fiefsOf(R().PLAYER, c)) if (c.holdings[sid].sovereign === from) R().transfer(c, sid, { controller: c.holdings[sid].controller === from ? to : undefined, sovereign: to, holder: R().PLAYER, willing: true, reason: 'rising', quiet: true });
    Object.assign(a, { kind: 'vassal', realm: to, since: c.day, until: null, serviceDays: 0, summonsMissed: 0, window: { start: c.day, days: 0 }, nextPay: null, served: null, lastOath: c.day });
  }
  /** P9-04: refuge after you were deposed: you swear to that realm at once. */
  function refuge(c, f) {
    const a = state(c);
    if (a.kind !== 'independent') close(c, 'switched');
    Object.assign(a, { kind: 'vassal', realm: f, since: c.day, until: null, serviceDays: 0, summonsMissed: 0, window: { start: c.day, days: 0 }, nextPay: null, served: null, lastOath: c.day });
  }

  /** Thrown out: as defection, without the hunt (no preview: it happens to you). */
  function expel(c, why) {
    const a = state(c);
    if (a.kind === 'independent') return false;
    const realm = a.realm;
    if (a.kind === 'mercenary') {
      close(c, 'breach');
      CL.ui.message(`The ${factionName(realm)} tear up your contract: ${why}.`);
      return true;
    }
    giveUp(c, fiefs(c, realm), 'granted');
    close(c, 'expelled');
    CL.ui.message(`The ${factionName(realm)} have cast you out: ${why}. Your lands are forfeit.`);
    return true;
  }

  /** You attacked a realm's own people (js/parties.js): a breach of contract or oath with that realm. */
  function onAttack(c, f) {
    if (serves(c) === f) expel(c, 'you attacked their own');
  }

  /** A battle won against the realm's enemies counts as a day of service (once a day). */
  function afterBattle(c, { win, faction, kind }) {
    const f = serves(c);
    if (!f || !win) return;
    const enemy = kind === 'bandit' || (R().isKingdom(faction) && faction !== f && R().relation(c, f, faction) === 'war');
    if (enemy) serve(c);
  }

  /**
   * A call missed (a short month, or a summons not answered, P8-07): the first is a warning while you
   * hold land of the realm; the second takes a fief back (a village first; no claim: it is the
   * liege's right); the third casts you out (P8-04). Returns what came of it.
   */
  function missed(c) {
    const a = state(c);
    if (a.kind !== 'vassal') return null;
    a.summonsMissed++;
    const land = fiefs(c, a.realm).filter((sid) => !R().locked(c, sid));
    const ruler = R().rulerOf(a.realm, c);
    if (a.summonsMissed === RULES.revokeAt - 1 && land.length) {
      a.warnings = { ...(a.warnings || {}), summons: Math.floor(c.day) };
      CL.ui.message(`${R().titled(ruler, c)} warns you: miss another call and the crown takes back ${placeName(land.find((x) => R().holding(x, c).kind === 'village') || land[0])}.`);
      return 'warned';
    }
    if (a.summonsMissed === RULES.revokeAt && land.length) {
      const sid = land.find((x) => R().holding(x, c).kind === 'village') || land[0];
      R().transfer(c, sid, { holder: ruler, willing: true, reason: 'revoked' });
      CL.news?.record(c, 'fief_revoked', { place: sid, faction: a.realm, text: `${R().titled(ruler, c)} takes ${placeName(sid)} back from ${c.character?.name || 'a vassal'}, who would not answer the call.` });
      CL.ui.message(`${R().titled(ruler, c)} takes ${placeName(sid)} back: you did not answer the call. You keep no claim to it.`);
      return 'revoked';
    }
    return 'missed';
  }

  /** Your standing with your liege falling toward Hostile while you hold their land: one warning first. */
  function standingWarning(c) {
    const a = state(c);
    if (a.kind !== 'vassal' || !fiefs(c, a.realm).length) return;
    const low = (c.reputation?.[a.realm] ?? 0) < R().REP.hostileBelow + RULES.standingWarn;
    if (!low) {
      if (a.warnings?.standing != null) delete a.warnings.standing;
      return;
    }
    if (a.warnings?.standing != null) return;
    a.warnings = { ...(a.warnings || {}), standing: Math.floor(c.day) };
    CL.ui.message(`The ${factionName(a.realm)} think less and less of you: fall further and they cast you out, and your land with you.`);
  }

  /** Mark today as a day of service (fighting, at your fief, at a summons). */
  function serve(c) {
    const a = state(c);
    const today = Math.floor(c.day);
    if (a.kind !== 'vassal' || a.served === today) return false;
    a.served = today;
    a.serviceDays++;
    if (a.window) a.window.days++;
    return true;
  }

  /** Is the company hunted by this realm's lords (after a defection)? */
  const hunted = (c, f) => Boolean(state(c).hunt && state(c).hunt.realm === f && c.day < state(c).hunt.until);

  /** Day by day: pay, the mercenary's days, the term, the vassal's window and expulsion. */
  function tick(c) {
    const a = state(c);
    if (a.hunt && c.day >= a.hunt.until) a.hunt = null;
    if (a.kind === 'mercenary') {
      while (a.served < Math.floor(c.day)) {
        a.served++;
        a.serviceDays++;
      }
      while (a.nextPay != null && c.day >= a.nextPay) {
        // P9-01: from the realm's treasury, only what is there.
        const want = weeklyPay(c);
        const got = CL.crowns ? CL.crowns.pay(c, CL.crowns.side(a.realm), 'purse', want, 'mercenary', { partial: true, text: `pay from the ${factionName(a.realm)}` }) : CL.accounts.earn(c, want, `pay from the ${factionName(a.realm)}`) && want;
        if (got < want) CL.ui.message(`The ${factionName(a.realm)}'s treasury is short: ${got ? `only ${got} of` : 'none of'} your ${CL.count(want, 'crown')} this week.`);
        a.nextPay += 7;
      }
      if (c.day >= a.until) {
        const f = a.realm;
        close(c, 'term');
        CL.ui.message(`Your contract with the ${factionName(f)} has run its term. Renew it at ${placeName(capital(f))}.`);
      }
    } else if (a.kind === 'vassal') {
      // Garrisoning your fief (P8-05): a day spent at one of your holdings is a day of service.
      const at = c.world?.location;
      if (at && R().holderOf(at, c) === R().PLAYER) serve(c);
      if (a.window && c.day >= a.window.start + RULES.window.days) {
        if (a.window.days < RULES.window.service) {
          CL.ui.message(`You have given the ${factionName(a.realm)} too little service this month (${a.window.days} of ${RULES.window.service} days).`);
          missed(c);
        }
        a.window = { start: a.window.start + RULES.window.days, days: 0 };
      }
      if (a.summonsMissed >= RULES.missedToExpel) expel(c, 'you have not answered their call');
      else if (R().isHostile(c, a.realm)) expel(c, 'they count you an enemy');
      else standingWarning(c);
    }
    if (a.kind === 'mercenary' && R().isHostile(c, a.realm)) expel(c, 'they count you an enemy');
  }

  /** Why you can't take service or swear here, or null — for the board's cards. */
  const offerWhy = (c, action, f) => {
    const r = CL.rights.may(c, R().PLAYER, action, f);
    return r.ok ? null : r.why;
  };

  /** The Allegiance tab's lines: what you are, the term or service, what is owed. */
  function summary(c) {
    const a = state(c);
    if (a.kind === 'independent') return { title: 'Independent', lines: ['You answer to no crown. Take service, or swear fealty, at a kingdom’s capital (its notice board).', ...(a.hunt && c.day < a.hunt.until ? [`${short(a.hunt.realm)}'s lords are hunting you for ${CL.count(Math.ceil(a.hunt.until - c.day), 'more day')}.`] : [])] };
    const lines = [];
    if (a.kind === 'mercenary') {
      lines.push(`A mercenary of the ${factionName(a.realm)} since day ${CL.party.dayNumber(a.since)}: ${Math.max(0, Math.ceil(a.until - c.day))} days left, ${CL.count(weeklyPay(c), 'crown')} a week.`);
      lines.push(`${CL.count(mercenaryDays(c, a.realm), 'day')} of service to them in all (${RULES.vassal.serviceDays} needed to swear fealty).`);
    } else {
      lines.push(`A vassal of the ${factionName(a.realm)} since day ${CL.party.dayNumber(a.since)}, sworn to ${R().titled(R().rulerOf(a.realm, c), c)}.`);
      const left = Math.ceil(a.window.start + RULES.window.days - c.day);
      lines.push(owed(c) ? `Service owed: ${CL.count(owed(c), 'more day')} in the next ${left} (fight their enemies, or stay at your fief).` : `Service: met for this month (${CL.count(a.window.days, 'day')}; ${CL.count(left, 'day')} left in it).`);
      // P8-07: a summons to a siege: answered by being there.
      const m = CL.nobles?.state(c).summons;
      if (m && m.realm === a.realm) lines.push(m.answered ? `You have answered the summons to ${placeName(m.sid)}.` : `Summoned: ${R().titled(R().rulerOf(a.realm, c), c)} calls you to the siege of ${placeName(m.sid)}. Ride there before it ends, or it is a call missed.`);
      if (a.summonsMissed) lines.push(`Calls missed: ${a.summonsMissed} of ${RULES.missedToExpel} before you are cast out.`);
      const land = fiefs(c, a.realm);
      lines.push(land.length ? `You hold ${land.map(placeName).join(', ')}.` : 'You hold no land yet.');
    }
    return { title: a.kind === 'mercenary' ? 'Mercenary' : 'Vassal', lines };
  }

  /**
   * P12-21: the paths to influence without conquest, from the actions that exist, each with where you
   * stand on it now: [{ path, text }]. Ruling a realm, there is none to list.
   */
  function paths(c) {
    const a = state(c);
    if (R().rules(R().PLAYER, c)) return [];
    const out = [];
    const add = (path, text) => out.push({ path, text });
    const V = RULES.vassal;
    // The realm you are nearest to swearing to: yours, or the one you have served most.
    const realms = R().realms(c).map((f) => f.id);
    const best = a.kind !== 'independent' ? a.realm : realms.slice().sort((x, y) => mercenaryDays(c, y) - mercenaryDays(c, x) || R().score(c, y) - R().score(c, x))[0];
    if (a.kind === 'independent') add('serve', `Sell your sword: a crown hires your company for ${RULES.term} days at about ${CL.count(weeklyPay(c), 'crown')} a week (at its capital's notice board). Its lords and patrols side with you.`);
    if (a.kind !== 'vassal' && best) {
      const need = [R().standing(c, best) !== 'friendly' ? `their friendship (you are ${R().STANDING_LABEL[R().standing(c, best)]})` : '', c.renown < V.renown ? `${V.renown} renown (you have ${c.renown})` : '', mercenaryDays(c, best) < V.serviceDays && !favour(c, best) ? `${V.serviceDays} days as their mercenary (you have ${mercenaryDays(c, best)})` : ''].filter(Boolean);
      add('swear', need.length ? `Swear fealty to the ${factionName(best)}: you need ${need.join(', ')}.` : `Swear fealty to the ${factionName(best)}: you may, at their capital. A vassal may be granted land.`);
    }
    if (a.kind === 'vassal') {
      const F = CL.fiefs?.RULES;
      const land = fiefs(c, a.realm);
      if (F && !land.length) add('land', `Land: a landless vassal is given one of the crown's villages after ${F.longService} days of service (you have ${a.serviceDays}). A fief the crown takes may be granted to you too.`);
      else if (F) add('land', `More land: a fort is granted at ${F.fort.renown} renown and ${F.fort.serviceDays} days of service (you have ${c.renown} and ${a.serviceDays}), or to whoever did most to take it. You may hold ${R().fiefCapOf(R().PLAYER, c)}.`);
    }
    if (CL.nobles) {
      const lords = Object.keys(c.people).filter((pid) => c.people[pid].status !== 'dead' && !R().rules(pid, c) && R().isRealm(c.people[pid].realm, c));
      const n = (test) => lords.filter((pid) => test(CL.nobles.opinion(c, pid, R().PLAYER))).length;
      const friends = n((x) => x >= 40);
      const well = n((x) => x >= 10 && x < 40);
      const ill = n((x) => x <= -10);
      add('lords', `The lords: ${friends} ${friends === 1 ? 'is your friend' : 'are your friends'}, ${well} think well of you, ${ill} think ill. They remember every deed: ride with them, answer their petitions, free their kin. A lord who thinks well of you asks favours and grants your requests (the People page).`);
      const x = CL.nobles.petition(c);
      if (x) add('petition', `${R().titled(x.lord, c)} asks you to ${CL.nobles.petitionText(c, x)}, by day ${CL.party.dayNumber(x.until)}.`);
    }
    if (CL.houses) {
      const sp = CL.houses.spouseOf(c);
      if (sp) add('marriage', `Married to ${R().titled(sp, c)}: your houses are allies, and answer each other's calls.`);
      else add('marriage', CL.houses.mine(c) ? `Marriage: propose to a lord of another house (the People page, Ask…). Allied houses answer each other's calls.` : 'Marriage: a house of your own comes with land; then you may propose to a lord of another house.');
    }
    const claims = CL.claims?.mine(c) || [];
    if (claims.length) add('claims', `Your claims: ${claims.map((k) => placeName(k.sid)).join(', ')}. Ask your liege to press them, buy them back, or serve for them (the You page, under Fief).`);
    add('standing', `Standing: contracts done for a crown's people and bandits beaten in its lands raise it; attacking its people lowers it.`);
    return out;
  }

  // ---- Saves ----

  /** Repair the allegiance onto `s` (after the people and holdings). @param {Campaign} s @param {any} d */
  function sanitize(s, d) {
    const x = d?.allegiance;
    const num = (n) => typeof n === 'number' && Number.isFinite(n);
    const a = blank();
    s.allegiance = a;
    if (!x || typeof x !== 'object') return;
    a.history = (Array.isArray(x.history) ? x.history : [])
      .filter((h) => h && KINDS.includes(h.kind) && h.kind !== 'independent' && R().isRealm(h.realm) && ENDS.includes(h.end) && num(h.from) && num(h.to))
      .slice(-RULES.historyMax)
      .map((h) => ({ kind: h.kind, realm: h.realm, from: h.from, to: h.to, end: h.end, serviceDays: Math.max(0, Math.floor(num(h.serviceDays) ? h.serviceDays : 0)) }));
    a.lastOath = num(x.lastOath) ? x.lastOath : null;
    if (x.hunt && R().isRealm(x.hunt.realm) && num(x.hunt.until) && x.hunt.until > s.day) a.hunt = { realm: x.hunt.realm, until: x.hunt.until };
    if (!KINDS.includes(x.kind) || x.kind === 'independent' || !R().isRealm(x.realm)) return;
    Object.assign(a, {
      kind: x.kind,
      realm: x.realm,
      since: num(x.since) ? x.since : s.day,
      serviceDays: Math.max(0, Math.floor(num(x.serviceDays) ? x.serviceDays : 0)),
      summonsMissed: Math.max(0, Math.min(RULES.missedToExpel, Math.floor(num(x.summonsMissed) ? x.summonsMissed : 0))),
    });
    // P8-08 (optional): the revocation's warnings given.
    if (a.kind === 'vassal' && x.warnings && typeof x.warnings === 'object') {
      const w = {};
      for (const k of ['summons', 'standing']) if (num(x.warnings[k])) w[k] = Math.floor(x.warnings[k]);
      if (Object.keys(w).length) a.warnings = w;
    }
    if (a.kind === 'mercenary') {
      a.until = num(x.until) ? x.until : s.day + RULES.term;
      a.nextPay = num(x.nextPay) ? x.nextPay : s.day + 7;
      a.served = num(x.served) ? Math.floor(x.served) : Math.floor(s.day);
    } else {
      a.window = num(x.window?.start) ? { start: x.window.start, days: Math.max(0, Math.floor(num(x.window.days) ? x.window.days : 0)) } : { start: s.day, days: 0 };
      a.served = num(x.served) ? Math.floor(x.served) : null;
    }
  }

  CL.allegiance = { paths, crowned, joinRising, refuge, RULES, KINDS, blank, state, serves, sworn, weeklyPay, mercenaryDays, favour, capital, owed, atWar, preview, act, expel, onAttack, afterBattle, missed, standingWarning, serve, hunted, tick, offerWhy, summary, sanitize };
})(typeof window !== 'undefined' ? window : globalThis);
