// @ts-check
/* Crownless tournaments (P7-09; decision D-P7c: foot-melee duels in the great towns). The rules and
 * numbers are in data/tournaments.js.
 *
 * Each host town holds a tournament every `every` days, announced in the news; entries stay open for
 * `openDays`. Eight fighters on foot: the hero and seven named fighters of the town's people (your
 * rival among them, if you have one, seeded to meet you only in the final). Three bouts: the first,
 * the semi-final and the final, each harder. The other fighters' bouts are settled by their skill.
 *
 * A bout is a duel on the battle engine (js/combat.js, `duel`): the hero alone against one fighter on a
 * one-screen tourney ground, no soldiers, reserves, help, morale or orders. The hero fights in the
 * tournament's loaner kit: their own gear is never moved (so nothing can be lost, even by reloading
 * mid-bracket). A bout's result goes to the bracket, never the encounter commit path: no casualties,
 * loot, time or reputation from bouts themselves.
 *
 * Entry costs a fee that rises with renown. The champion wins crowns, renown, standing with the host's
 * kingdom and a chronicle line; the finalist less; falling in the first bout costs a little renown,
 * never the company. Whoever beats you becomes your named rival (or, if you win, the finalist you beat).
 * Anti-farm: a cooldown per town, prizes that fall with each earlier win in that town (never below a
 * floor) and fees that rise with renown, so winning again and again in one town soon pays nothing.
 *
 * A bout left unfinished (the page reloaded mid-fight) counts as lost: the bracket keeps `bout` until the
 * bout ends, and `settle` forfeits it outside a battle.
 * P11-19 (plan §14, D-P11h): formats. Each host has a tradition (data/tournaments.js) and the schedule
 * rolls a format when it announces a tournament: the standard lists (the loaner kit, as before),
 * own-arms duels (your own kit through the gear check), heavy weapons (a loaned greatsword), the mounted
 * lists (a loaned lance and horse) and the archery contest (your own bow at the butts: each round is
 * won by scoring more than that round's entrant, whose score is rolled from their skill). The rules,
 * kit, eligibility, prizes and fee are announced before you pay; a format you can't enter is refused
 * before the fee. A town's prize falls with each earlier win in that town and format.
 * P13-13: the people of the lists (data/tournaments.js `scenes`): your rival speaks before and after a bout
 * with you, a lord of the town's realm in the stands when your tournament ends, and a companion through
 * the remarks. Words on the board and the result screen: nothing in the rules or the save.
 * State: c.tourney = { hosts, open, bracket, rival } (saved, schema v17; P11-19: `format` on hosts, open
 * tournaments and the bracket, and each host's wins by format in `won`). */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const RIVAL_SKILL_MAX = 1.5;
  const RESULTS = ['champion', 'final', 'out'];

  const rules = () => Object.values(CL.content.table('tournaments'))[0];
  // P11-19: the formats (a world without them has the standard lists only, from the shared rules).
  const formats = () => rules().formats || { lists: { id: 'lists', name: 'The standard lists', kit: 'loan', loan: rules().kit, mount: 'foot', weapons: 'melee', bouts: 'duel', rounds: rules().rounds, words: 'Eight fighters on foot, three bouts.' } };
  /** A format by id (an unknown one is the standard lists). @param {string | null | undefined} id */
  const formatOf = (id) => formats()[id] || formats().lists || Object.values(formats())[0];
  const roundsOf = (f) => f.rounds || rules().rounds;
  const settlement = (id) => CL.content.table('settlements')[id] || null;
  const num = (n) => typeof n === 'number' && Number.isFinite(n);
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const short = (s, n = 40) => (typeof s === 'string' ? s.slice(0, n) : '');

  /** @param {number} [day] */
  function blank(day = 0) {
    const R = rules();
    /** @type {Record<string, { next: number, wins: number, entered: number | null, format: string | null, won: Record<string, number> }>} */
    const hosts = {};
    (R?.hosts || []).forEach((sid, i) => {
      if (!settlement(sid)) return; // a world without this town (the old March, in tests): no lists there
      const first = R.first + R.stagger * i;
      const next = day <= first ? first : first + Math.ceil((day - first) / R.every) * R.every;
      hosts[sid] = { next, wins: 0, entered: null, format: null, won: {} };
    });
    return { hosts, open: [], bracket: null, rival: null };
  }
  /** @param {Campaign} c */
  const state = (c) => {
    if (!c.tourney) c.tourney = blank(c.day);
    return c.tourney;
  };

  /** The tournament's own roll in [0, 1): from the campaign's seed, a day and a salt; never the world stream. */
  function roll(c, day, salt) {
    let h = (Math.imul((c.rngSeed >>> 0) ^ 0x7f4a7c15, 0x85ebca6b) + Math.imul(Math.floor(day) + 3, 0xc2b2ae35) + Math.imul(salt + 7, 0x27d4eb2f)) | 0;
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  }

  const hostName = (sid) => settlement(sid)?.name || 'the town';
  const ownerOf = (c, sid) => CL.realm.owner(sid, c);

  // ---- Schedule ----

  /** P11-19: the format a host holds on a day: rolled from its tradition (its own roll, as the draw's). */
  function pickFormat(c, sid, day) {
    const R = rules();
    const tr = Object.entries(R.traditions?.[sid] || { lists: 1 }).filter(([id, w]) => formats()[id] && w > 0);
    if (!tr.length) return formatOf(null).id;
    const total = tr.reduce((n, [, w]) => n + w, 0);
    let x = roll(c, day, R.hosts.indexOf(sid) * 101 + 77) * total;
    for (const [id, w] of tr) {
      x -= w;
      if (x < 0) return id;
    }
    return tr[tr.length - 1][0];
  }

  /** The seven fighters of a tournament: the host's people, and your rival perhaps. */
  function fighters(c, sid, day) {
    const R = rules();
    const salt = R.hosts.indexOf(sid) * 101;
    const culture = CL.soldiers.cultureFor('', sid, c);
    const rival = state(c).rival;
    const taken = new Set([c.character?.name, rival?.name].filter(Boolean));
    let k = 0;
    const rand = () => roll(c, day, salt + 50 + k++);
    const out = [];
    for (let i = 0; i < R.entrants - 1; i++) {
      const name = CL.soldiers.makeName(culture, sid, rand, taken, 'any');
      taken.add(name);
      out.push({ name, culture, skill: Number((R.skill[0] + (R.skill[1] - R.skill[0]) * roll(c, day, salt + i)).toFixed(2)) });
    }
    // The rival takes the last place, in the other half of the draw: you meet only in the final.
    if (rival && roll(c, day, salt + 99) < R.rivalChance) out[out.length - 1] = { name: rival.name, culture: rival.culture, skill: rival.skill, rival: true };
    return out;
  }

  /** From the campaign clock: open each host's tournament when it is due; close those past. */
  function tick(c) {
    const R = rules();
    const t = state(c);
    for (const [sid, h] of Object.entries(t.hosts)) {
      let guard = 0;
      while (c.day >= h.next && guard++ < 50) {
        const day = h.next;
        h.next += R.every;
        if (c.day >= day + R.openDays) continue; // long past (a long wait): never announced
        t.open = t.open.filter((o) => o.host !== sid);
        const format = pickFormat(c, sid, day);
        h.format = format;
        t.open.push({ host: sid, start: day, until: day + R.openDays, fighters: fighters(c, sid, day), format });
        const text = `A tournament at ${hostName(sid)}: ${formatOf(format).name.toLowerCase()}. Entries close on day ${CL.party.dayNumber(day + R.openDays)}.`;
        CL.news.record(c, 'tourney', { place: sid, text });
        CL.diag.log('info', 'Tournament announced', { host: sid, day });
      }
    }
    t.open = t.open.filter((o) => c.day < o.until);
    settle(c);
  }

  /** The tournament open at a town now, or null. */
  const openAt = (c, sid) => state(c).open.find((o) => o.host === sid && c.day < o.until) || null;

  // ---- Entering ----

  /** The entry fee: rises with renown, within its bounds. */
  function fee(c) {
    const f = rules().fee;
    return Math.round(clamp(f.base + f.perRenown * Math.max(0, c.renown || 0), f.min, f.max));
  }

  /** The format of the tournament open (or being fought) at a town. */
  function formatAt(c, sid) {
    const b = state(c).bracket;
    if (b?.host === sid) return formatOf(b.format);
    return formatOf(openAt(c, sid)?.format);
  }

  /**
   * What a win is worth in this town: each earlier win here in this format takes a share off, down to
   * the floor (P11-19: a different town or format is fresh).
   */
  function prizeFactor(c, sid, format = formatAt(c, sid).id) {
    const r = rules().repeat;
    return Math.max(r.floor, r.factor ** (state(c).hosts[sid]?.won?.[format] || 0));
  }

  // ---- P12-22: the field and the stakes by the hero's level ----

  /** How far a level is along a span from 1 to `full`, 0 to 1. @param {Campaign} c @param {number} full */
  function along(c, full) {
    const level = c.character?.level || 1;
    return full > 1 ? clamp((level - 1) / (full - 1), 0, 1) : 0;
  }
  /** The field's strength at the hero's level: multipliers on health, blows and the contest's scores (a format may set its own growth). @param {Campaign} c @param {any} [F] */
  function field(c, F) {
    const base = rules().field;
    if (!base) return { hp: 1, damage: 1, score: 1 };
    const f = { ...base, ...(F?.field || {}) };
    const g = along(c, f.full);
    return { hp: 1 + (f.hp || 0) * g, damage: 1 + (f.damage || 0) * g, score: 1 + (f.score || 0) * g };
  }
  /** The stakes at the hero's level: multipliers on the prizes' crowns and renown. @param {Campaign} c */
  function stakes(c) {
    const s = rules().stakes;
    if (!s) return { gold: 1, renown: 1 };
    const g = along(c, s.full);
    return { gold: 1 + (s.gold || 0) * g, renown: 1 + (s.renown || 0) * g };
  }

  /** The prizes on offer in this town now. */
  function prizes(c, sid, format = formatAt(c, sid).id) {
    const p = rules().prize;
    const f = prizeFactor(c, sid, format);
    const s = stakes(c);
    return {
      champion: { gold: Math.round(p.champion * f * s.gold), renown: Math.max(1, Math.round(p.renown.champion * f * s.renown)), rep: p.rep.champion },
      finalist: { gold: Math.round(p.finalist * f * s.gold), renown: Math.max(0, Math.round(p.renown.finalist * f * s.renown)), rep: p.rep.finalist },
    };
  }

  // ---- P11-19: the format's kit and who may enter ----

  /** Can this weapon be used for the format's kind of fighting (melee or ranged)? @param {string} id @param {any} f */
  function fits(c, id, f) {
    if (!id || !CL.gear.meets(c, id)) return false;
    const { family } = CL.profile.weaponOf(id);
    return f.weapons === 'ranged' ? Boolean(family.ranged) : f.weapons === 'melee' ? !family.ranged : true;
  }

  /**
   * The kit a format's bouts are fought in: its loaned gear, or (own arms) a copy of yours with the
   * weapon that fits the format in hand; null when yours has none. Your own gear is never moved: the
   * bout reads this copy. @param {Campaign} c @param {any} f
   */
  function kitFor(c, f) {
    if (f.kit !== 'own') return { ...(f.loan || rules().kit) };
    const own = { ...c.equipment };
    if (f.mount !== 'horse') delete own.horse;
    const weapon = [own.weapon, own.weapon2].find((id) => fits(c, id, f));
    if (!weapon) return null;
    const other = weapon === own.weapon ? own.weapon2 : own.weapon;
    own.weapon = weapon;
    own.weapon2 = other && fits(c, other, f) ? other : null;
    if (f.weapons === 'ranged') own.offhand = null;
    return own;
  }

  /** Why the hero can't fight this format (said before the fee), or ''. @param {Campaign} c @param {any} f */
  function ineligible(c, f) {
    if (!c.character) return '';
    const kit = kitFor(c, f);
    if (!kit) return f.weapons === 'ranged' ? `${f.name} needs a bow or crossbow you can use.` : `${f.name} needs a weapon you can use.`;
    if (f.kit !== 'own') {
      const w = CL.gear.unmet(c, kit.weapon);
      if (w.length) return `${f.name}: ${w[0].text}`;
    }
    if (f.mount === 'horse') {
      const st = CL.gear.rideState({ ...c, loadout: { ...c.loadout, ride: true } }, kit, 'primary', { mounts: true });
      if (!st.ride) return `${f.name}: ${st.reason || 'you need a horse you can ride'}`;
    }
    const e = f.eligibility || {};
    if (e.renown && (c.renown || 0) < e.renown) return `${f.name} needs ${e.renown} renown.`;
    if (e.level && (c.character.level || 1) < e.level) return `${f.name} needs level ${e.level}.`;
    return '';
  }

  /** Why the company cannot enter here now, or ''. */
  function blocked(c, sid) {
    const t = state(c);
    const o = openAt(c, sid);
    if (!o) return 'No tournament here now';
    if (c.world?.location !== sid) return `You must be in ${hostName(sid)}`;
    if (t.bracket) return 'You are already in a tournament';
    const h = t.hosts[sid];
    const R = rules();
    if (h?.entered != null && c.day < h.entered + R.cooldown) return `You fought here lately: again from day ${CL.party.dayNumber(h.entered + R.cooldown)}`;
    const right = CL.rights.may(c, 'player', 'enterTourney', sid); // P8-03
    if (!right.ok) return right.why;
    if (!c.character) return 'Create your hero first';
    const why = ineligible(c, formatOf(openAt(c, sid).format)); // P11-19: before the fee
    if (why) return why;
    if (c.gold < fee(c)) return `The fee is ${CL.count(fee(c), 'crown')}`;
    return '';
  }

  /** Enter the tournament here: pay the fee and take your place in the draw. */
  function enter(c, sid) {
    const why = blocked(c, sid);
    if (why) return { ok: false, reason: why };
    const t = state(c);
    const o = openAt(c, sid);
    const paid = fee(c);
    CL.accounts.spend(c, paid, `tournament entry at ${hostName(sid)}`);
    t.hosts[sid].entered = c.day;
    t.bracket = { host: sid, start: o.start, fee: paid, fighters: o.fighters.map((f) => ({ ...f })), rounds: [[0, 1, 2, 3, 4, 5, 6, 7]], round: 0, bout: null, format: formatOf(o.format).id };
    CL.training?.report(c, 'challenge', { host: sid, round: 1 });
    CL.diag.log('info', 'Tournament entered', { host: sid, fee: paid });
    CL.ui.message(`You pay ${CL.count(paid, 'crown')} and take your place in the lists of ${hostName(sid)}.`);
    return { ok: true };
  }

  // ---- P13-13: the people of the lists ----

  const STANDS_REACH = 12; // map units: a lord riding this near the town is in the stands

  const speech = (w) => `${w.name}: “${w.text}”`;
  const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

  /** A rival's line of this kind, in turn by how often you have met, or null. @param {Campaign} c @param {string} name @param {string} kind */
  function rivalSays(c, name, kind) {
    const lines = rules().scenes?.rival?.[kind];
    if (!lines?.length) return null;
    const r = state(c).rival;
    return { name, text: lines[((r?.beatYou || 0) + (r?.beaten || 0)) % lines.length] };
  }
  /** Your rival's word before a bout with them, by who is ahead between you. @param {Campaign} c @param {string} name */
  function rivalBefore(c, name) {
    const r = state(c).rival;
    const d = (r?.beatYou || 0) - (r?.beaten || 0);
    return rivalSays(c, name, d > 0 ? 'ahead' : d < 0 ? 'behind' : 'level');
  }
  /** The lord in the stands: one of the realm's that holds the town, free and there (a ruler in their hall, or a lord riding close by), or null. */
  function lordInStands(c, sid, day) {
    const s = settlement(sid);
    const realm = ownerOf(c, sid);
    const there = Object.keys(c.people || {}).filter((pid) => {
      const p = c.people[pid];
      if (p.realm !== realm || p.status !== 'free') return false;
      if (CL.realm.rules(pid, c)) return CL.realm.capitalOf(realm, c) === sid;
      const at = CL.lords.partyOf(c, pid);
      return Boolean(at) && Math.hypot(at.x - s.mapX, at.y - s.mapY) <= STANDS_REACH;
    });
    return there[Math.floor(roll(c, day, rules().hosts.indexOf(sid) * 101 + 88) * there.length)] || null;
  }
  /** What they say of your showing, by their motive, or null. @param {Campaign} c @param {string} sid @param {number} day @param {string} result */
  function standsSay(c, sid, day, result) {
    const T = rules().scenes?.stands;
    const pid = T && lordInStands(c, sid, day);
    const text = pid && (T[CL.nobles.voiceOf(c, pid)] || T.plain)?.[result];
    return text ? { name: `${CL.realm.titled(pid, c)}, from the stands`, text } : null;
  }

  // ---- The bracket ----

  /** A slot's fighter: 0 is the hero, 1–7 the others. */
  const fighterAt = (b, slot) => (slot === 0 ? null : b.fighters[slot - 1]);

  /** The fighter you meet in this round (the other one of your pair). */
  function opponentSlot(b) {
    return b.rounds[b.round]?.[1] ?? null;
  }

  /**
   * The fighter of a bout: a troop's body, made harder each round and by each earlier win in this town,
   * then by the fighter's own skill.
   */
  function boutFighter(c, b, round = b.round, slot = opponentSlot(b)) {
    const R = rules();
    const F = formatOf(b.format);
    const r = roundsOf(F)[round];
    const f = fighterAt(b, slot);
    const town = 1 + R.townWins * (state(c).hosts[b.host]?.wins || 0);
    const sk = f?.skill ?? 1;
    const fl = field(c, F); // P12-22: the field at your level
    if (F.bouts === 'targets') {
      // P11-19: the archery contest: the entrant's score to beat, from their skill and a roll of the day.
      const score = Math.round(r.score * town * sk * fl.score * (0.85 + 0.3 * roll(c, b.start, 300 + round * 10 + (slot || 0))));
      return { name: f?.name || 'an archer', rival: Boolean(f?.rival), troop: null, round: r.name, score, style: null };
    }
    const t = CL.content.troop(r.troop);
    return {
      name: f?.name || 'a fighter',
      rival: Boolean(f?.rival),
      troop: r.troop,
      round: r.name,
      hp: Math.round(t.hp * r.hp * town * sk * fl.hp),
      damage: Number((t.damage * r.damage * town * (0.5 + 0.5 * sk) * fl.damage).toFixed(2)),
      armor: t.armor + r.armor,
      style: f?.rival ? rivalStyle(f.name) : r.style || null, // P11-10: by round; a rival keeps theirs
    };
  }

  /** P11-10: a rival's own style, the same every time (from their name), among the tournament styles. */
  function rivalStyle(name) {
    const duel = Object.values(CL.content.table('fighting_styles')).filter((s) => s.duel).map((s) => s.id);
    if (!duel.length) return null;
    let h = 0;
    for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return duel[h % duel.length];
  }

  /** Settle the other bouts of a round by skill, once the hero's is decided; returns the winners. */
  function settleRound(c, b, heroWon) {
    const list = b.rounds[b.round];
    const next = [];
    for (let i = 0; i < list.length; i += 2) {
      const [a, z] = [list[i], list[i + 1]];
      if (a === 0) {
        next.push(heroWon ? 0 : z);
        continue;
      }
      const [sa, sz] = [fighterAt(b, a).skill, fighterAt(b, z).skill];
      next.push(roll(c, b.start, b.round * 10 + i) < sa / (sa + sz) ? a : z);
    }
    b.rounds[b.round + 1] = next;
    return next;
  }

  /** The battle definition of the next bout (the duel, or the archery contest's round at the butts). */
  function encounter(c) {
    const b = state(c).bracket;
    const R = rules();
    const F = formatOf(b.format);
    const o = boutFighter(c, b);
    const kit = kitFor(c, F) || { ...R.kit };
    const base = { id: 'tourney_bout', name: `${hostName(b.host)} lists: ${o.round}`, reward: { goldBase: 0, goldPerKill: 0, renown: 0 }, format: F.id };
    if (F.bouts === 'targets') {
      const opponent = { name: 'Target', hp: 1, damage: 0, armor: 0, style: null };
      return { ...base, mapDef: CL.arena.mapFor(R.map), waves: [{ looter: F.targets.length }], duel: { opponent, kit }, contest: { seconds: F.seconds, mark: F.mark, targets: F.targets, against: o.score } };
    }
    const map = F.mount === 'horse' ? { mapDef: { ...CL.arena.mapFor(R.map), mounts: true } } : { map: R.map };
    return { ...base, ...map, waves: [{ [o.troop]: 1 }], duel: { opponent: o, kit } };
  }

  // ---- P11-19: the archery contest on the battle engine ----

  /** Set up a contest round: the targets stand still and can't strike; the hero shoots from the mark. @param {any} g */
  function beginContest(g) {
    const k = g.encounterDef?.contest;
    g.contest = null;
    if (!k) return;
    g.contest = { score: 0, hits: 0, shots: 0, until: k.seconds, mark: k.mark, against: k.against };
    g.enemies.forEach((u, i) => {
      const [x, y] = k.targets[i % k.targets.length];
      Object.assign(u, { contestTarget: true, drillTarget: 'range', x, y, speed: 0, reach: 0, hp: 1e6, maxhp: 1e6, damage: 0, armor: 0, ranged: null, canBlock: false, guardKind: 'none', attackCooldown: 1e9, aiTimer: 1e9, face: 'left' });
    });
    Object.assign(g.hero, { x: Math.min(g.hero.x, k.mark), face: 'right' });
  }

  /** Points for a hit at this distance: 1, and 1 more for each 150 px. */
  const POINTS_EVERY = 150;
  const pointsAt = (d) => 1 + Math.floor(d / POINTS_EVERY);

  /** A shot struck a target (from combat.strike): scored, never hurt. @param {any} g @param {any} target @param {any} source @param {boolean} shot */
  function onTarget(g, target, source, shot) {
    if (!g.contest || source !== g.hero || !shot) return 'blocked';
    const pts = pointsAt(Math.hypot(target.x - source.x, target.y - source.y));
    g.contest.score += pts;
    g.contest.hits += 1;
    target.flash = 0.15;
    g.effects.push({ x: target.x, y: target.y - 18, t: 0.4, color: '#f7c86a', kind: 'hit' });
    return 'hit';
  }

  /** Each step of a contest round: the hero stays behind the mark; the time decides it. @param {any} g @param {number} dt */
  function update(g, dt) {
    const k = g.contest;
    if (!k || g.mode !== 'battle') return null;
    if (g.hero.x > k.mark) g.hero.x = k.mark;
    k.until -= dt;
    if (k.until > 0) return null;
    return k.score > k.against;
  }

  /** Step into the lists for the next bout. Returns false if there is no bout to fight. */
  function fight(c) {
    const b = state(c).bracket;
    if (!b || b.bout || c.world?.location !== b.host) return false;
    b.bout = { round: b.round };
    CL.save.write(); // the bout is on: reloading now forfeits it, never replays it
    CL.combat.startBattle(encounter(c));
    beginContest(CL.game);
    const o = boutFighter(c, b);
    if (formatOf(b.format).bouts === 'targets') CL.ui.message(`The ${o.round}: beat ${o.name}'s ${CL.count(o.score, 'point')}. Shoot from behind the mark.`);
    else CL.ui.message(`The ${o.round}: you face ${o.name}${o.rival ? ', your rival' : ''}.`);
    return true;
  }

  /**
   * A bout ended (from CL.party.endBattle). The bracket moves on; the result screen says how.
   * @param {boolean} win
   */
  function endBout(win) {
    const c = CL.campaign;
    const g = CL.game;
    const k = g.contest;
    const scored = k ? `You scored ${k.score} (${CL.count(k.hits, 'hit')}); ${boutFighter(c, state(c).bracket).name} scored ${k.against}. ` : '';
    /** @type {{ name: string, text: string }[]} */
    const words = []; // P13-13: who says what of it
    const text = scored + decide(c, win, words);
    g.contest = null;
    const said = words.map((w) => `<p class="listsWord">${escapeHtml(speech(w))}</p>`).join('');
    if (words.length) g.messageUntil = 0; // a companion's word is on this screen: not behind it too
    g.result = { win, duel: { text, words }, html: `<p>${text}</p>${said}` };
    CL.save.write();
    CL.ui.changeMode('result');
    return g.result;
  }

  /**
   * Record the bout's result in the bracket; returns what happened, in words. P13-13: `words` (a bout fought
   * to its end, not one given up) gathers what people say of it.
   * @param {Campaign} c @param {boolean} win @param {{ name: string, text: string }[] | null} [words]
   */
  function decide(c, win, words = null) {
    const t = state(c);
    const b = t.bracket;
    if (!b?.bout) return 'The bout is over.';
    const o = boutFighter(c, b);
    const mine = t.rival?.name === o.name; // P13-13: your rival, or someone about to be
    const had = Boolean(t.rival);
    const rivalWord = win ? (mine ? 'bested' : b.round === 2 && !had ? 'sworn_bested' : null) : mine ? 'beats' : 'sworn_beats';
    const word = words && rivalWord ? rivalSays(c, o.name, rivalWord) : null;
    if (word) words?.push(word);
    b.bout = null;
    settleRound(c, b, win);
    const lines = [];
    if (win && o.rival && t.rival) {
      t.rival.beaten += 1;
      c.renown += rules().rivalRenown;
      lines.push(`You have bested your rival, ${o.name}.`);
    }
    if (!win) {
      // P11-19: why, in words: the style they fought with (a contest: the score said it already).
      const how = o.style ? CL.content.table('fighting_styles')[o.style]?.words : null;
      lines.unshift(`${o.name} beats you in the ${o.round}.${how ? ` Their style: ${how}.` : ''}`);
      lines.push(finish(c, b.round === 2 ? 'final' : 'out', o, words));
    }
    // P12-23: XP for a round won, by the round and the field's strength at your level; the title on top
    // (after the prizes, so they are the level you entered at).
    const X = CL.character.XP_RULES().tourney;
    const xp = win ? ((X.round?.[b.round] || 0) + (b.round === 2 ? X.champion || 0 : 0)) * field(c, formatOf(b.format)).hp : 0;
    if (win && b.round === 2) {
      lines.unshift(`You beat ${o.name} in the final!`);
      lines.push(finish(c, 'champion', o, words));
    } else if (win) {
      lines.unshift(`You beat ${o.name} in the ${o.round}.`);
      b.round += 1;
      CL.training?.report(c, 'challenge', { host: b.host, round: b.round + 1 });
      const n = boutFighter(c, b);
      lines.push(`Next, the ${n.round}: ${n.name}${n.rival ? ', your rival' : ''}.`);
    }
    if (xp) CL.character.award('tourney', xp, c);
    CL.diag.log('info', 'Tournament bout', { host: b.host, round: o.round, win, foe: o.name });
    return lines.filter(Boolean).join(' ');
  }

  /** The bracket is over for you: prizes or losses, the rival, the chronicle and the news. */
  function finish(c, result, foe, words = null) {
    const t = state(c);
    const b = t.bracket;
    const sid = b.host;
    const p = prizes(c, sid, formatOf(b.format).id);
    let text = '';
    if (result === 'champion') {
      CL.accounts.earn(c, p.champion.gold, `the tournament at ${hostName(sid)}`);
      c.renown += p.champion.renown;
      CL.realm.adjust(c, ownerOf(c, sid), p.champion.rep, 'tournament champion');
      t.hosts[sid].wins += 1;
      const fmt = formatOf(b.format).id;
      t.hosts[sid].won = { ...(t.hosts[sid].won || {}), [fmt]: (t.hosts[sid].won?.[fmt] || 0) + 1 }; // P11-19: per format
      text = `Champion of ${hostName(sid)}! ${CL.count(p.champion.gold, 'crown')} and ${p.champion.renown} renown.`;
      if (!t.rival) t.rival = { name: foe.name, culture: fighterAt(b, opponentSlotOf(b, foe.name))?.culture || CL.soldiers.cultureFor('', sid, c), skill: 1, from: sid, beatYou: 0, beaten: 1 };
    } else if (result === 'final') {
      CL.accounts.earn(c, p.finalist.gold, `the tournament at ${hostName(sid)}`);
      c.renown += p.finalist.renown;
      CL.realm.adjust(c, ownerOf(c, sid), p.finalist.rep, 'tournament finalist');
      text = `Finalist: ${CL.count(p.finalist.gold, 'crown')} and ${p.finalist.renown} renown.`;
    } else if (b.round === 0) {
      const lost = Math.min(c.renown, rules().lossRenown);
      c.renown -= lost;
      text = lost ? `Out in the first bout: ${lost} renown lost, and the fee.` : 'Out in the first bout, and the fee lost.';
    } else text = 'Out in the semi-final. The fee is gone, but you fought well.';
    if (result !== 'champion') {
      const f = fighterAt(b, opponentSlotOf(b, foe.name));
      const same = t.rival?.name === foe.name;
      const skill = Math.min(RIVAL_SKILL_MAX, (same ? t.rival.skill : f?.skill || 1) + 0.05);
      t.rival = { name: foe.name, culture: f?.culture || t.rival?.culture || CL.soldiers.cultureFor('', sid, c), skill: Number(skill.toFixed(2)), from: sid, beatYou: (same ? t.rival.beatYou : 0) + 1, beaten: same ? t.rival.beaten : 0 };
      text += ` ${foe.name} is your rival now.`;
    }
    CL.chronicle.add(c, { day: c.day, kind: 'tourney', place: sid, result, foe: short(foe.name), round: b.round, format: formatOf(b.format).id });
    const lord = words && standsSay(c, sid, b.start, result); // P13-13
    if (lord) words.push(lord);
    const friend = CL.story?.remark(c, 'tourney', { place: sid, result }); // P13-07
    if (friend && words) words.push({ name: friend.name, text: friend.text });
    const hero = c.character?.name || 'A wanderer';
    const news = { champion: `${hero} won the tournament at ${hostName(sid)}, beating ${foe.name} in the final.`, final: `${foe.name} won the tournament at ${hostName(sid)}, beating ${hero} in the final.`, out: `The tournament at ${hostName(sid)} is over; ${hero} went out early.` }[result];
    CL.news.record(c, 'tourney_end', { place: sid, text: news });
    t.bracket = null;
    CL.diag.log('info', 'Tournament over', { host: sid, result });
    return text;
  }

  /** The slot of a fighter by name (for their culture and skill). */
  function opponentSlotOf(b, name) {
    const i = b.fighters.findIndex((f) => f.name === name);
    return i < 0 ? null : i + 1;
  }

  /** Leave the bracket between bouts: it counts as losing the next bout. */
  function withdraw(c) {
    const b = state(c).bracket;
    if (!b || b.bout) return { ok: false, reason: 'Not now' };
    b.bout = { round: b.round };
    const text = decide(c, false);
    CL.ui.message(text);
    return { ok: true, text };
  }

  /** A bout left unfinished (the page reloaded mid-fight) counts as lost. Outside a battle only. */
  function settle(c) {
    const b = state(c).bracket;
    if (!b?.bout || CL.game?.mode === 'battle' || CL.game?.mode === 'result') return null;
    const text = `Your bout was left unfinished: it counts as lost. ${decide(c, false)}`;
    CL.ui.message(text);
    return text;
  }

  /** For the town screen: the tournament here, as text and the buttons it offers. */
  function view(c, sid) {
    settle(c);
    const t = state(c);
    const b = t.bracket;
    if (b && b.host === sid) {
      const o = boutFighter(c, b);
      const F = formatOf(b.format);
      const done = b.rounds
        .slice(1)
        .map((list, r) => `${roundsOf(F)[r].name}: ${list.includes(0) ? 'you won' : 'others went on'}`)
        .join(' · ');
      const before = o.rival ? rivalBefore(c, o.name) : null; // P13-13
      const next = F.bouts === 'targets' ? `Next: the ${o.round}: beat ${o.name}'s score.` : `Next: the ${o.round} against ${o.name}${o.rival ? ', your rival' : ''}.`;
      return {
        kind: 'bracket',
        format: F.id,
        title: `${F.name} at ${hostName(sid)} · the ${o.round}`,
        lines: [`${next}${done ? ` ${done}.` : ''}`, ...(before ? [speech(before)] : []), kitLine(c, F)],
        fight: `Fight the ${o.round}`,
      };
    }
    const o = openAt(c, sid);
    if (!o) return null;
    const F = formatOf(o.format);
    const p = prizes(c, sid, F.id);
    const rival = o.fighters.find((f) => f.rival);
    // P11-19: the announcement, before the fee: the rules, the kit, who may enter, the prizes.
    const why = c.character && !kitFor(c, F) ? ineligible(c, F) : ''; // with a kit, the gear check's rows say it
    return {
      kind: 'open',
      format: F.id,
      title: `${F.name} at ${hostName(sid)} · entries close day ${CL.party.dayNumber(o.until)}`,
      lines: [
        F.words,
        kitLine(c, F),
        'The field is drawn to your level.', // P12-22
        why ? `You can't enter: ${why}` : '',
        `Champion: ${CL.count(p.champion.gold, 'crown')} and ${p.champion.renown} renown; finalist: ${CL.count(p.finalist.gold, 'crown')}. Falling in the first ${F.bouts === 'targets' ? 'round' : 'bout'} costs a little renown.`,
        ...(rival ? [`Your rival ${rival.name} is in the draw.`] : []),
      ].filter(Boolean),
      enter: `Enter (${CL.count(fee(c), 'crown')})`,
      reason: blocked(c, sid),
    };
  }

  /** The format's kit, in words: the loaner gear provided, or your own (which weapon). */
  function kitLine(c, F) {
    if (F.kit !== 'own') {
      const k = F.loan || rules().kit;
      const names = [k.weapon, k.offhand, k.horse].filter(Boolean).map((id) => CL.content.item(id)?.name).filter(Boolean);
      return `The loaner kit is provided (${names.join(', ')}); your own stays in your pack.`;
    }
    const kit = kitFor(c, F);
    return kit ? `You fight in your own arms: ${CL.gear.describe(c, kit, 'primary')}.` : 'You fight in your own arms.';
  }

  // ---- Save ----

  /** Repair the saved tournaments onto `s`. */
  function sanitize(s, d) {
    const raw = d?.tourney;
    const t = blank(s.day);
    const R = rules();
    const fighter = (f) => (f && typeof f.name === 'string' && f.name ? { name: short(f.name, 24), culture: CL.content.table('cultures')[f.culture] ? f.culture : Object.keys(CL.content.table('cultures'))[0], skill: num(f.skill) ? clamp(f.skill, 0.5, RIVAL_SKILL_MAX) : 1, ...(f.rival === true ? { rival: true } : {}) } : null);
    if (raw && typeof raw === 'object') {
      for (const sid of Object.keys(t.hosts)) {
        const h = raw.hosts?.[sid];
        if (!h) continue;
        if (num(h.next)) t.hosts[sid].next = h.next;
        if (Number.isInteger(h.wins) && h.wins >= 0) t.hosts[sid].wins = Math.min(h.wins, 999);
        if (num(h.entered)) t.hosts[sid].entered = h.entered;
        if (formats()[h.format]) t.hosts[sid].format = h.format; // P11-19
        for (const [f, n] of Object.entries(h.won && typeof h.won === 'object' ? h.won : {})) if (formats()[f] && Number.isInteger(n) && n > 0) t.hosts[sid].won[f] = Math.min(n, 999);
      }
      for (const o of Array.isArray(raw.open) ? raw.open.slice(0, R.hosts.length) : []) {
        if (!t.hosts[o?.host] || !num(o.start) || !num(o.until) || t.open.some((x) => x.host === o.host)) continue;
        const fs = (Array.isArray(o.fighters) ? o.fighters : []).map(fighter).filter(Boolean);
        if (fs.length !== R.entrants - 1) continue;
        t.open.push({ host: o.host, start: o.start, until: o.until, fighters: fs, format: formatOf(o.format).id }); // P11-19: none is the standard lists
      }
      const b = raw.bracket;
      if (b && t.hosts[b.host] && num(b.start) && Array.isArray(b.rounds) && Number.isInteger(b.round) && b.round >= 0 && b.round < R.rounds.length) {
        const fs = (Array.isArray(b.fighters) ? b.fighters : []).map(fighter).filter(Boolean);
        const rounds = b.rounds.slice(0, b.round + 1).map((l) => (Array.isArray(l) ? l.filter((x) => Number.isInteger(x) && x >= 0 && x < R.entrants) : []));
        const sizes = rounds.every((l, r) => l.length === R.entrants >> r && l[0] === 0);
        if (fs.length === R.entrants - 1 && rounds.length === b.round + 1 && sizes) {
          t.bracket = { host: b.host, start: b.start, fee: num(b.fee) ? Math.max(0, Math.round(b.fee)) : 0, fighters: fs, rounds, round: b.round, bout: b.bout && Number.isInteger(b.bout.round) ? { round: b.round } : null, format: formatOf(b.format).id };
        }
      }
      const r = fighter(raw.rival);
      if (r && t.hosts[raw.rival.from]) {
        t.rival = { name: r.name, culture: r.culture, skill: r.skill, from: raw.rival.from, beatYou: Number.isInteger(raw.rival.beatYou) ? clamp(raw.rival.beatYou, 0, 999) : 0, beaten: Number.isInteger(raw.rival.beaten) ? clamp(raw.rival.beaten, 0, 999) : 0 };
      }
    }
    s.tourney = t;
  }

  /** Save migration 16 → 17 (pure): no tournaments fought yet; the first are announced as they come due. */
  const migrate = (d) => ({ ...d, version: 17, tourney: blank(Number.isFinite(d.day) ? d.day : 0) });

  /** Content checks (from content.validate). */
  function validate(C, err) {
    const all = Object.values(C.tournaments || {});
    if (all.length !== 1) return err('tournaments: needs exactly one set of rules');
    const R = all[0];
    // A host this world lacks is skipped (a world package may leave some out); one it has must be a town.
    for (const sid of R.hosts || []) if (C.settlements?.[sid] && C.settlements[sid].type !== 'town') err(`tournaments: host ${sid} is not a town`);
    for (const [slot, id] of Object.entries(R.kit || {})) if (C.items?.[id]?.slot !== slot) err(`tournaments: kit ${slot} is not a ${slot} item: ${id}`);
    if (!C.battle_maps?.[R.map] || C.battle_maps[R.map].generate) err(`tournaments: map ${R.map} must be a one-screen battle map`);
    if (R.entrants !== 8 || (R.rounds || []).length !== 3) err('tournaments: eight entrants, three rounds');
    for (const r of R.rounds || []) if (!C.troops?.[r.troop]) err(`tournaments: unknown troop ${r.troop}`);
    for (const k of ['every', 'openDays', 'cooldown']) if (!(num(R[k]) && R[k] > 0)) err(`tournaments: needs a positive ${k}`);
    if (!(R.repeat?.factor > 0 && R.repeat.factor < 1 && R.repeat.floor > 0 && R.repeat.floor <= 1)) err('tournaments: repeat factor and floor must be between 0 and 1');
    checkScenes(R.scenes, C, err); // P13-13
    // P11-19: the formats and the traditions.
    const F = R.formats || {};
    for (const [id, f] of Object.entries(F)) {
      const at = `tournaments: format ${id}`;
      if (f.id !== id || typeof f.name !== 'string' || typeof f.words !== 'string') err(`${at} needs its id, name and words`);
      if (!['loan', 'own'].includes(f.kit)) err(`${at}: kit is loan or own`);
      if (!['foot', 'horse'].includes(f.mount)) err(`${at}: mount is foot or horse`);
      if (!['melee', 'ranged', 'mixed'].includes(f.weapons)) err(`${at}: weapons is melee, ranged or mixed`);
      if (!['duel', 'targets'].includes(f.bouts)) err(`${at}: bouts is duel or targets`);
      if ((f.rounds || []).length !== 3) err(`${at}: three rounds`);
      if (f.kit === 'loan') {
        for (const [slot, item] of Object.entries(f.loan || {})) if (C.items?.[item]?.slot !== slot) err(`${at}: loan ${slot} is not a ${slot} item: ${item}`);
        if (!f.loan?.weapon) err(`${at}: a loaned kit needs a weapon`);
        if (f.mount === 'horse' && !f.loan?.horse) err(`${at}: the mounted lists lend a horse`);
      }
      if (f.bouts === 'duel') for (const r of f.rounds || []) if (!C.troops?.[r.troop]) err(`${at}: unknown troop ${r.troop}`);
      if (f.bouts === 'targets') {
        if (!(num(f.seconds) && f.seconds > 0 && num(f.mark) && Array.isArray(f.targets) && f.targets.length)) err(`${at}: targets need seconds, a mark and their places`);
        for (const r of f.rounds || []) if (!(num(r.score) && r.score > 0)) err(`${at}: each round needs a score to beat`);
      }
    }
    for (const [sid, tr] of Object.entries(R.traditions || {})) {
      if (!(R.hosts || []).includes(sid)) err(`tournaments: tradition for ${sid}, not a host`);
      for (const [id, w] of Object.entries(tr || {})) {
        if (!F[id]) err(`tournaments: ${sid}'s tradition names an unknown format ${id}`);
        else if (F[id].mount === 'horse' && !(R.grounds?.horse || []).includes(sid)) err(`tournaments: ${sid}'s lists are on foot only: no ${id}`);
        if (!(num(w) && w >= 0)) err(`tournaments: ${sid}'s weight for ${id}`);
      }
    }
  }

  // P13-13: the people of the lists: every kind of line there, in plain words (no placeholders).
  const RIVAL_WORDS = ['ahead', 'behind', 'level', 'beats', 'bested', 'sworn_beats', 'sworn_bested'];
  function checkScenes(S, C, err) {
    if (!S) return; // a world may have none
    const plain = (x, at) => (typeof x === 'string' && x ? /[{}]/.test(x) && err(`${at}: no placeholders here`) : err(`${at}: needs words`));
    for (const k of Object.keys(S.rival || {})) if (!RIVAL_WORDS.includes(k)) err(`tournaments: rival: unknown kind ${k}`);
    for (const k of RIVAL_WORDS) {
      if (!S.rival?.[k]?.length) err(`tournaments: rival: no ${k} line`);
      else for (const x of S.rival[k]) plain(x, `tournaments: rival ${k}`);
    }
    const motives = Object.keys(C.noble_voices || {});
    for (const m of Object.keys(S.stands || {})) if (!motives.includes(m)) err(`tournaments: stands: unknown motive ${m}`);
    for (const m of motives) for (const r of RESULTS) plain(S.stands?.[m]?.[r], `tournaments: stands ${m} ${r}`);
  }

  /** A chronicle entry in words (js/chronicle.js). */
  function chronicleText(e) {
    const at = hostName(e.place);
    if (e.result === 'champion') return `Won the tournament at ${at}, beating ${e.foe} in the final.`;
    if (e.result === 'final') return `Lost the final of the tournament at ${at} to ${e.foe}.`;
    return `Fell in the ${roundsOf(formatOf(e.format))[e.round]?.name || 'first bout'} of the tournament at ${at} to ${e.foe}.`;
  }

  CL.tourney = {
    RESULTS,
    rules,
    blank,
    state,
    roll,
    tick,
    openAt,
    fee,
    prizeFactor,
    prizes,
    field,
    stakes,
    blocked,
    enter,
    boutFighter,
    opponentSlot,
    encounter,
    fight,
    endBout,
    decide,
    withdraw,
    settle,
    view,
    chronicleText,
    rivalBefore,
    lordInStands,
    standsSay,
    sanitize,
    migrate,
    validate,
    formats,
    formatOf,
    formatAt,
    pickFormat,
    kitFor,
    ineligible,
    beginContest,
    onTarget,
    update,
    pointsAt,
  };
})(typeof window !== 'undefined' ? window : globalThis);
