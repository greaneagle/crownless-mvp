// @ts-check
/* Crownless: the Journal's first page (P12-22, areas L and O narrowed; D-P12a). Coming back after a
 * break, one card says where you are and what is pending, each line from a record the game already
 * keeps: the company and its morale, money and wages, food, your contract and its deadline, the story's
 * next step, the lists, your oath and any summons, a lord's petition, your fiefs (only what needs you),
 * the mill. Nothing here is saved and nothing changes: it only reads.
 *
 * `glance(c)` gives the lines as { key, text, warn }; `warn` marks one that needs you soon (food for less
 * than LOW_FOOD days, less money than a week's wages, a deadline within a day, a summons, a fief's alert). */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const LOW_FOOD = 3; // days
  const SOON = 1; // a day: a deadline this close is marked
  const FIEF_ALERTS = 3; // fief alerts shown here (the rest on the Realm screen)

  const place = (id) => CL.content.table('settlements')[id]?.name || 'somewhere';
  const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const dayNo = (d) => CL.party.dayNumber(d);
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

  // ---- Lore (P13-11, data/lore.js) ----

  /** The lore of the land a place lies in: the kingdom or free city it belonged to when the world began. */
  const loreAt = (sid) => CL.content.table('lore')[CL.content.table('settlements')[sid]?.ownerFaction] || null;

  /** The Lore page: the land you began in and those you have been to ({ id, name, history, customs, saying }), and the names of the rest. @param {Campaign} c */
  function lore(c) {
    const been = new Set([CL.story.castOf(c)?.start, ...(CL.story.state(c).words?.visited || []), c.world?.location].map((sid) => loreAt(sid)?.id));
    const lands = (CL.world.map().factions || []).filter((f) => CL.content.table('lore')[f]).map((f) => ({ ...CL.content.table('lore')[f], name: CL.realm.faction(f)?.name || f }));
    return { known: lands.filter((l) => been.has(l.id)), unseen: lands.filter((l) => !been.has(l.id)).map((l) => l.name) };
  }

  /** Content checks: each land's entry is whole, and its turns of phrase fit a news line. */
  function validate(C, err) {
    const text = (t) => typeof t === 'string' && t && !/[{}]/.test(t);
    const pair = (a) => Array.isArray(a) && a.length === 2 && a.every(text);
    for (const [id, l] of Object.entries(C.lore || {})) {
      if (l.id !== id) err(`lore ${id}: id is '${l.id}'`);
      for (const k of ['history', 'saying']) if (!text(l[k])) err(`lore ${id}: needs ${k}, without placeholders`);
      for (const k of ['customs', 'greet']) if (!pair(l[k])) err(`lore ${id}: needs two ${k}, without placeholders`);
      for (const k of ['loss', 'cheer']) if (!text(l.turns?.[k]) || l.turns[k].length > 100) err(`lore ${id}: needs a turn of phrase for a ${k}, at most 100 letters`);
    }
  }

  /** The Journal's summary: the lines, in order. @param {Campaign} c @returns {{ key: string, text: string, warn: boolean }[]} */
  function glance(c) {
    /** @type {{ key: string, text: string, warn: boolean }[]} */
    const out = [];
    const add = (key, text, warn = false) => text && out.push({ key, text, warn: Boolean(warn) });
    const ch = c.character;

    // Who and where.
    const here = c.world?.location ? ` At ${place(c.world.location)}.` : '';
    add('hero', `Day ${dayNo(c.day)}.${here}${ch ? ` ${ch.name}, level ${ch.level}, renown ${Math.round(c.renown || 0)}.` : ''}`);

    // The company.
    const n = c.roster.length;
    const wounded = c.roster.filter((s) => s.woundedUntil !== null).length;
    const morale = Math.round(c.morale ?? 0);
    add('company', `${n ? plural(n, 'soldier') : 'No soldiers yet'}${wounded ? ` (${wounded} wounded)` : ''}; morale ${morale} of ${CL.upkeep.MORALE.max}.`, n > 0 && morale < 30);

    // Money and wages.
    const chest = c.accounts?.chest || 0;
    const wages = CL.upkeep.weeklyWages(c);
    const money = `${CL.count(c.gold, 'crown')} in your purse${chest ? `, ${chest} in the chest` : ''}.`;
    const pay = wages ? ` Wages ${wages} a week, due on day ${dayNo(c.nextWagesDay)}.` : '';
    add('money', money + pay, wages > 0 && c.gold + chest < wages);

    // Food.
    const days = CL.upkeep.foodDays(c);
    add('food', `Food for ${days >= 99 ? 'many' : Math.floor(days)} ${Math.floor(days) === 1 ? 'day' : 'days'} (${CL.count(Math.floor(c.food), 'ration')}).`, days < LOW_FOOD);

    // The contract and its deadline.
    const k = c.contract;
    if (k) {
      const left = CL.contracts.daysLeft(c);
      const name = CL.content.get('contracts', k.template)?.name || 'Contract';
      const to = k.to ? ` to ${place(k.to)}` : '';
      const when = k.status === 'done' ? 'done: collect your pay' : left != null ? `${Math.max(0, left).toFixed(1)} days left (day ${dayNo(k.deadline)})` : '';
      add('contract', `Your contract: ${name.toLowerCase()}${to}${when ? `, ${when}` : ''}.`, k.status === 'done' || (left != null && left < SOON));
    }

    // The story's next step (the latest quest begun).
    const rows = (CL.story?.journal(c) || []).filter((r) => r.status === 'active' && r.objective);
    const q = rows[0];
    if (q) add('story', `${q.title}: ${q.objective}${q.mark ? ` ${q.mark}` : ''}`); // P13-01: and its mark, in the Journal's words
    for (const r of rows.slice(1)) if (r.mark) add('story', `${r.title}: ${r.objective} ${r.mark}`); // another quest's mark

    // P17-13: who here has something for you, in the words of the mark beside them.
    const sid = c.world?.location;
    const waiting = sid && CL.story && !CL.story.openingOn(c) ? CL.town?.waiting(c, sid) || [] : [];
    if (waiting.length) add('people', `Waiting for you here: ${waiting.map((p) => `${p.name} (${p.words})`).join(', ')}.`);

    // The lists: a bout to fight, or a tournament open.
    const t = CL.tourney?.state(c);
    if (t?.bracket) add('tourney', `In the lists at ${place(t.bracket.host)}: the ${CL.tourney.boutFighter(c, t.bracket).round} is next.`, true);
    else {
      const open = (t?.open || []).filter((o) => c.day < o.until);
      if (open.length) add('tourney', `${open.length === 1 ? 'A tournament is' : `${open.length} tournaments are`} open: ${open.map((o) => `${place(o.host)} (until day ${dayNo(o.until)})`).join(', ')}.`);
    }

    // Your oath, and a summons.
    const a = CL.allegiance?.state(c);
    if (a && a.kind !== 'independent') add('oath', CL.allegiance.summary(c).lines[0]);
    const m = CL.nobles?.state(c).summons;
    if (m && !m.answered) add('summons', `Summoned to the siege of ${place(m.sid)}: ride there before it ends.`, true);

    // A lord's petition.
    const p = CL.nobles?.petition(c);
    if (p && c.day < p.until) add('petition', `${CL.realm.titled(p.lord, c)} asks you to ${CL.nobles.petitionText(c, p)} (until day ${dayNo(p.until)}).`);

    // Your fiefs: how many, and only what needs you.
    const fiefs = CL.realm?.fiefsOf?.('player', c) || [];
    if (fiefs.length) {
      const alerts = fiefs.flatMap((sid) => CL.fiefs.alerts(c, sid).map((x) => `${place(sid)}: ${x.text}`));
      add('fiefs', `${plural(fiefs.length, 'fief')}: ${fiefs.map(place).join(', ')}.${alerts.length ? '' : ' All well.'}`);
      for (const line of alerts.slice(0, FIEF_ALERTS)) add('fiefAlert', cap(line), true);
      if (alerts.length > FIEF_ALERTS) add('fiefAlert', `And ${alerts.length - FIEF_ALERTS} more on the Realm screen.`, true);
    }

    // The mill.
    const b = CL.business?.get(c);
    if (b) add('business', `The mill at ${place(b.place)}: ${CL.count(CL.business.cash(c), 'crown')} in hand, ${b.profit >= 0 ? '+' : '−'}${Math.abs(b.profit)} over ${plural(b.weeks, 'week')}.`, b.seizeOn != null);
    return out;
  }

  CL.journal = { LOW_FOOD, SOON, FIEF_ALERTS, glance, loreAt, lore, validate };
})(typeof window !== 'undefined' ? window : globalThis);
