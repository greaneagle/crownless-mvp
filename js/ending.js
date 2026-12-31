// @ts-check
/* Crownless: how the story ends (P17-29). When a quest's ending is reached (js/story.js `showEnding`), this
 * writes down its facts once, as an entry of the company chronicle (kind 'ending', never folded away), so the
 * end can be read again in the Journal as it was: the words of its pictures, what became of the people you
 * met, who served and who fell, the count of days, battles and places, and one line about who you were.
 *
 * The words are data: a quest's `endings[key].pages` ([{ scene, text }], the scenes of js/art/ending.js) and
 * `became` ([{ who, text }]: 'giver' | 'witness' | 'driver' | 'lord'), and a companion's `after`
 * ({ with, gone, fell }, data/companions.js). It rolls nothing and changes no rule. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const SCENES = ['tent', 'fort', 'home', 'road', 'fire'];
  const WHO = ['giver', 'witness', 'driver', 'lord'];
  const NAMES_MAX = 250; // names kept of those who served to the end
  const FELL_MAX = 60; // js/chronicle.js HONOUR_MAX: older ones are counted

  const place = (sid) => CL.content.table('settlements')[sid]?.name || 'the road';
  const flags = (c) => CL.story.state(c).flags;

  /** Everyone who serves: with you, and away on a patrol. @param {Campaign} c */
  const serving = (c) => [...c.roster, ...(CL.detachments?.active(c) || []).flatMap((d) => d.soldiers)];

  /** What became of the companions who ever rode with you: [{ who, name, text }]. @param {Campaign} c */
  function companions(c) {
    const F = flags(c);
    const out = [];
    for (const d of Object.values(CL.content.table('companions'))) {
      const here = CL.companion.has(c, d.id) || Boolean(CL.retinue.find(c, d.id));
      const gone = F[`${d.id}_gone`];
      if (!d.after || (!here && !gone)) continue; // never met, or never joined
      const text = here ? d.after.with : gone === 'fell' && d.after.fell ? d.after.fell : d.after.gone;
      if (text) out.push({ who: d.id, name: d.name, text: CL.story.format(text, c) });
    }
    return out;
  }

  /** What became of everyone, for a quest's ending. @param {Campaign} c @param {string} questId */
  function became(c, questId) {
    const q = CL.content.table('quests')[questId];
    const S = CL.story;
    const out = [];
    for (const b of q?.became || []) {
      const fort = S.resolve('@fort', c);
      const pid = b.who === 'lord' ? CL.realm.holderOf(fort, c) : null;
      if (b.who === 'lord' && (!pid || pid === CL.realm.PLAYER)) continue;
      const text = S.withScope(pid ? { lord: pid } : {}, () => S.nodeText({ text: b.text }, c));
      const name = pid ? CL.realm.titled(pid, c) : S.person(b.who, c)?.name;
      if (text && name) out.push({ who: b.who, name, text, ...(pid ? { pid } : {}) });
    }
    out.splice(3, 0, ...companions(c)); // after the three of the opening
    return out;
  }

  const ORIGINS = {
    traveller: 'A traveller who lost a horse and found a company',
    noble: 'A noble with an old name and an empty purse',
    farmhand: 'A farmhand from {cast:start}',
    scout: 'A scout who knew the roads',
    peddler: 'A peddler who lived by the road',
  };
  const DEEDS = {
    crown: 'held {cast:fort.place} for {cast:crown.banner}',
    rival: 'gave {cast:fort.place} to {cast:rival.banner}',
    compromise: 'made two crowns keep the peace',
  };

  /** One line about who you were: where you came from, the best that can be said of the years, and the end. @param {Campaign} c */
  function whoYouWere(c, key, t) {
    const fiefs = CL.realm.fiefsOf('player', c);
    const champion = (c.chronicle || []).some((e) => e.kind === 'tourney' && e.result === 'champion');
    const best = fiefs.length ? `came to hold ${place(fiefs[0])}`
      : champion ? 'won the lists'
        : t.joined >= 5 && !t.lost ? 'brought every soldier home'
          : t.won >= 20 ? `won ${t.won} battles`
            : t.places >= 15 ? 'saw more of the world than most kings'
              : null;
    const end = CL.story.format(DEEDS[key] || 'saw the story through', c);
    return `${CL.story.format(ORIGINS[c.character?.origin] || 'A stranger from the road', c)}, who ${best ? `${best} and ${end}` : end}.`;
  }

  /**
   * The facts of an ending, as they stand now. @param {Campaign} c @param {string} questId @param {string} key
   * @returns {any} { title, pages, became, served, fell, more, days, battles, won, places, joined, lost, who, scene }
   */
  function facts(c, questId, key) {
    const e = CL.content.table('quests')[questId]?.endings?.[key];
    if (!e) return null;
    const S = CL.story;
    const pages = (e.pages || [{ scene: 'fort', text: e.text }]).map((p) => ({ scene: p.scene, text: S.nodeText({ text: p.text }, c) })).filter((p) => p.text);
    const all = serving(c).slice().sort((a, b) => b.record.battles - a.record.battles || a.id - b.id);
    const h = c.honour || CL.chronicle.blankHonour();
    const fell = h.list.filter((x) => x.how === 'fell');
    const lost = fell.length + (h.earlier.fell || 0);
    const T = h.tally || { battles: 0, won: 0, joined: 0 };
    // A company from before the count was kept: at least what its longest-serving soldiers have seen.
    const seen = (k) => Math.max(0, ...all.map((s) => s.record[k] || 0));
    const visited = new Set([...(S.state(c).words?.visited || []), c.world?.location].filter((sid) => CL.content.table('settlements')[sid]));
    const t = {
      title: S.format(e.title, c),
      hero: c.character?.name || 'Wanderer',
      pages,
      became: became(c, questId),
      served: all.slice(0, NAMES_MAX).map((s) => s.name),
      more: Math.max(0, all.length - NAMES_MAX),
      fell: fell.slice(-FELL_MAX).map((x) => ({ name: x.name, foe: x.foe ? x.foe.replace(/^The /, '') : null, day: CL.party.dayNumber(x.left) })),
      lost,
      days: CL.party.dayNumber(c.day),
      battles: Math.max(T.battles, seen('battles')),
      won: Math.max(T.won, seen('victories')),
      places: visited.size,
      joined: Math.max(T.joined, all.length + h.list.length + Object.values(h.earlier).reduce((n, k) => n + k, 0)),
      // What the pictures show of you: who sits at the fire, and whose place is empty.
      scene: { fire: companions(c).map((x) => x.who).filter((id) => CL.companion.has(c, id) || CL.retinue.find(c, id)), empty: flags(c).mara_gone === 'fell', witness: S.soldierState('witness', c) !== 'fell' },
    };
    return { ...t, who: whoYouWere(c, key, t) };
  }

  /** Write the ending down. @param {Campaign} c */
  function record(c, questId, key) {
    const tale = facts(c, questId, key);
    if (!tale) return null;
    return CL.chronicle.add(c, { day: c.day, kind: 'ending', quest: questId, ending: key, tale });
  }

  /** The ending this campaign reached (its chronicle entry), or null. @param {Campaign} c */
  const of = (c) => (c?.chronicle || []).filter((e) => e.kind === 'ending').pop() || null;

  /** The count, in rows: [label, value]. */
  function rows(t) {
    return [
      ['Days on the road', String(t.days)],
      ['Battles', `${t.battles} (${t.won} won)`],
      ['Places seen', String(t.places)],
      ['Soldiers who joined', String(t.joined)],
      ['Soldiers who fell', String(t.lost)],
    ];
  }

  /** One of the fallen, in a line. */
  const fellLine = (x) => `${x.name}, day ${x.day}${x.foe ? `, against the ${x.foe}` : ''}`;

  /** The whole tale as text, to keep. */
  function text(t) {
    const list = (names, more) => `${names.join(', ')}${more ? ` and ${more} more` : ''}`;
    return [
      `CROWNLESS: ${t.title}`,
      `${t.hero}. ${t.who}`,
      '',
      ...rows(t).map(([k, v]) => `${k}: ${v}`),
      '',
      'What became of them',
      ...t.became.map((b) => `- ${b.text}`),
      '',
      `Served to the end: ${t.served.length ? list(t.served, t.more) : 'nobody but you'}.`,
      `Fell on the way: ${t.fell.length ? list(t.fell.map((x) => x.name), t.lost - t.fell.length) : 'nobody'}.`,
    ].join('\n');
  }

  // ---- Saves and content ----

  const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const num = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.min(999999, Math.floor(v)) : 0);
  const arr = (v, n) => (Array.isArray(v) ? v.slice(0, n) : []);

  /** An ending entry from a save, repaired; null when there is nothing to show. @param {any} e */
  function sanitize(e) {
    const q = CL.content.table('quests')[e?.quest];
    if (!q || !Object.hasOwn(q.endings || {}, e.ending)) return null;
    const t = e.tale || {};
    const pages = arr(t.pages, 6).filter((p) => SCENES.includes(p?.scene) && str(p.text, 1200)).map((p) => ({ scene: p.scene, text: str(p.text, 1200) }));
    if (!pages.length) return null;
    const mates = CL.content.table('companions');
    return {
      quest: e.quest,
      ending: e.ending,
      tale: {
        title: str(t.title, 80) || 'The end of the story',
        hero: str(t.hero, 40) || 'Wanderer',
        pages,
        became: arr(t.became, 20).filter((b) => (WHO.includes(b?.who) || Object.hasOwn(mates, b?.who)) && str(b.name, 60) && str(b.text, 600)).map((b) => ({ who: b.who, name: str(b.name, 60), text: str(b.text, 600), ...(str(b.pid, 60) ? { pid: str(b.pid, 60) } : {}) })),
        served: arr(t.served, NAMES_MAX).map((n) => str(n, 24)).filter(Boolean),
        more: num(t.more),
        fell: arr(t.fell, FELL_MAX).filter((x) => str(x?.name, 24)).map((x) => ({ name: str(x.name, 24), foe: str(x.foe, 40) || null, day: num(x.day) })),
        lost: num(t.lost),
        days: num(t.days),
        battles: num(t.battles),
        won: num(t.won),
        places: num(t.places),
        joined: num(t.joined),
        scene: { fire: arr(t.scene?.fire, 8).filter((id) => Object.hasOwn(mates, id)), empty: Boolean(t.scene?.empty), witness: t.scene?.witness !== false },
        who: str(t.who, 300),
      },
    };
  }

  CL.ending = { SCENES, WHO, NAMES_MAX, facts, record, of, rows, text, fellLine, sanitize };
})(typeof window !== 'undefined' ? window : globalThis);
