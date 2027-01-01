/* P17-28: what the Realms screen shows at a glance, worked out from the campaign and never stored:
 * who holds what (the map of powers), what needs you, a house as a tree, and how two realms stand.
 * js/ui.js puts these on the page. Nothing here runs, and nothing is drawn, until the screen is open.
 *
 * A realm is told by its colour and by its pattern, so the map reads without the colour (P17-24's rule). */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const PLAYER = 'player';
  const R = () => CL.realm;
  const place = (sid) => CL.content.table('settlements')[sid];
  const placeName = (sid) => place(sid)?.name || sid;
  const short = (f) => R().faction(f)?.short || f;
  const you = (c) => c.character?.name || 'You';
  const titled = (c, pid) => (pid === PLAYER ? you(c) : R().titled(pid, c));
  const dayNo = (d) => CL.party.dayNumber(d);
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const alive = (c, pid) => pid === PLAYER || Boolean(c.people?.[pid] && c.people[pid].status !== 'dead');

  // ---- The pages ----

  /** The screen's tabs, and the pages behind each. The first page of a tab is the one it opens. */
  const TABS = {
    world: ['World', ['world']],
    people: ['People', ['people']],
    diplomacy: ['Diplomacy', ['diplomacy']],
    you: ['You', ['allegiance', 'fief', 'rule']],
    all: ['All details', ['holdings', 'lords', 'treaties']],
  };
  const PAGES = Object.values(TABS).flatMap((t) => t[1]);
  const tabOf = (page) => Object.keys(TABS).find((t) => TABS[t][1].includes(page)) || 'world';

  // ---- Colours and patterns ----

  // Two of the coast's banners are near twins of the March's, so here they take colours of their own.
  const OWN_TONE = { valedorn: ['#3b6ea5', 'plain'], aurelian: ['#a53b3b', 'slash'], hrothmark: ['#4f7a5a', 'bars'], vessaro: ['#b5862a', 'dots'], ostrand: ['#6f5aa0', 'plus'], saltreach: ['#8a5a33', 'pale'], player: ['#c9a24a', 'check'] };
  const SPARE = ['back', 'cross', 'rings', 'steps', 'check', 'grid', 'slash', 'bars', 'dots', 'plus', 'pale'];

  /** Realms that still stand, in the world's order. */
  const standing = (c) => R().realms(c).filter((f) => !CL.armies?.isGone?.(c, f.id));

  /** Each power's colour and pattern: { id: { color, pattern } }; no two alike while there are patterns left. */
  function tones(c) {
    const out = {};
    const used = new Set();
    const all = [...standing(c), { id: PLAYER, color: OWN_TONE.player[0] }];
    for (const f of all) {
      if (!OWN_TONE[f.id]) continue;
      out[f.id] = { color: OWN_TONE[f.id][0], pattern: OWN_TONE[f.id][1] };
      used.add(OWN_TONE[f.id][1]);
    }
    for (const f of all) {
      if (out[f.id]) continue;
      const pattern = SPARE.find((p) => !used.has(p)) || SPARE[0];
      used.add(pattern);
      out[f.id] = { color: f.color, pattern };
    }
    return out;
  }

  /** The land's marks over its colour, on a tile of side s. */
  function marks(g, pattern, s) {
    const line = (...p) => {
      g.beginPath();
      g.moveTo(p[0], p[1]);
      for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
      g.stroke();
    };
    const round = (r, fill) => {
      g.beginPath();
      g.arc(s / 2, s / 2, r, 0, Math.PI * 2);
      if (fill) g.fill();
      else g.stroke();
    };
    g.strokeStyle = 'rgba(255,255,255,0.27)';
    g.fillStyle = 'rgba(255,255,255,0.27)';
    g.lineWidth = s / 7;
    if (pattern === 'slash' || pattern === 'cross') for (const k of [-s, 0, s]) line(k, s, k + s, 0);
    if (pattern === 'back' || pattern === 'cross') for (const k of [-s, 0, s]) line(k, 0, k + s, s);
    if (pattern === 'bars' || pattern === 'grid') line(0, s / 2, s, s / 2);
    if (pattern === 'pale' || pattern === 'grid') line(s / 2, 0, s / 2, s);
    if (pattern === 'dots') round(s / 6, true);
    if (pattern === 'rings') round(s / 4, false);
    if (pattern === 'plus') {
      line(s / 2, s * 0.2, s / 2, s * 0.8);
      line(s * 0.2, s / 2, s * 0.8, s / 2);
    }
    if (pattern === 'steps') line(0, s * 0.7, s / 2, s * 0.3, s, s * 0.7);
    if (pattern === 'check') {
      g.fillRect(0, 0, s / 2, s / 2);
      g.fillRect(s / 2, s / 2, s / 2, s / 2);
    }
  }

  function tile(tone, s) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = s;
    const g = cv.getContext('2d');
    g.fillStyle = tone.color;
    g.fillRect(0, 0, s, s);
    marks(g, tone.pattern, s);
    return cv;
  }

  /** A realm's small shield in its colour and pattern, for the key and the cards. */
  function shield(tone, size = 22) {
    const cv = document.createElement('canvas');
    const w = size * 2;
    cv.width = cv.height = w;
    cv.className = 'realmShield';
    cv.dataset.pattern = tone.pattern;
    cv.setAttribute('aria-hidden', 'true');
    const x = cv.getContext('2d');
    x.fillStyle = x.createPattern(tile(tone, Math.round(w / 2.6)), 'repeat');
    x.beginPath();
    x.moveTo(3, 3);
    x.lineTo(w - 3, 3);
    x.lineTo(w - 3, w * 0.55);
    x.quadraticCurveTo(w - 4, w * 0.85, w / 2, w - 3);
    x.quadraticCurveTo(4, w * 0.85, 3, w * 0.55);
    x.closePath();
    x.fill();
    x.lineWidth = 3;
    x.strokeStyle = '#e9d9b0';
    x.stroke();
    return cv;
  }

  // ---- The symbols, drawn in code: no font's own picture of a sword ----

  const ICONS = {
    war: 'M5 4 18 17M19 4 6 17M14.5 19.5 20.5 13.5M3.5 13.5 9.5 19.5M17.5 16.5 21 20M6.5 16.5 3 20',
    truce: 'M6 3H18M6 21H18M8 3C8 9 16 15 16 21M16 3C16 9 8 15 8 21',
    ally: 'M12 3 14.7 8.8 21 9.6 16.4 14 17.6 20.3 12 17.2 6.4 20.3 7.6 14 3 9.6 9.3 8.8Z',
    pact: 'M12 4V20M8 20H16M4.5 7H19.5M5 7 2 13.5H8ZM19 7 16 13.5H22Z',
    tense: 'M12 3V14.5M12 19V20.5',
    peace: 'M5 12H19',
    letter: 'M3 6H21V18H3ZM3 6 12 13 21 6',
    trouble: 'M4 6 12 18 20 6Z',
    keep: 'M4 20V6H7.5V9H10V6H14V9H16.5V6H20V20ZM10 20V15H14V20',
    banner: 'M6 21V3M6 4H19L15.5 8.5 19 13H6',
    crown: 'M4 18 3 7 8.5 12 12 5 15.5 12 21 7 20 18Z',
    person: 'M12 12A4 4 0 1 0 12 4 4 4 0 0 0 12 12ZM4.5 20C5 15.5 8 14 12 14S19 15.5 19.5 20',
    warm: 'M5 17 12 7 19 17Z',
    cool: 'M5 12H19',
    cold: 'M5 7 12 17 19 7Z',
  };
  const FILLED = ['ally', 'trouble', 'warm', 'cold'];
  const SVG = 'http://www.w3.org/2000/svg';

  function icon(name, cls = '') {
    const s = document.createElementNS(SVG, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', `realmIcon ${cls}`.trim());
    s.setAttribute('aria-hidden', 'true');
    s.dataset.icon = name;
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', ICONS[name]);
    if (FILLED.includes(name)) p.setAttribute('class', 'full');
    s.append(p);
    return s;
  }

  /** The same symbol on a canvas, in a dark disc at (x, y) of radius r. */
  function stamp(x, name, px, py, r, color) {
    x.save();
    x.beginPath();
    x.arc(px, py, r, 0, Math.PI * 2);
    x.fillStyle = '#101a2b';
    x.fill();
    x.lineWidth = r / 6;
    x.strokeStyle = color;
    x.stroke();
    const k = (r * 1.25) / 24;
    x.translate(px - 12 * k, py - 12 * k);
    x.scale(k, k);
    x.lineWidth = 2.6;
    x.lineCap = x.lineJoin = 'round';
    const p = new Path2D(ICONS[name]);
    if (FILLED.includes(name)) {
      x.fillStyle = color;
      x.fill(p);
    }
    x.stroke(p);
    x.restore();
  }

  // ---- How two realms stand ----

  /** The one symbol for a pair, and its words. `tone`: good, warn, bad or plain. */
  const STANDS = {
    war: { word: 'War', tone: 'bad' },
    truce: { word: 'Truce', tone: 'warn' },
    ally: { word: 'Alliance', tone: 'good' },
    tense: { word: 'Tension', tone: 'warn' },
    pact: { word: 'Trade or pact', tone: 'good' },
    peace: { word: 'Peace', tone: 'plain' },
  };
  const TREATY = { peace: 'Peace', truce: 'Truce', nonaggression: 'Pact of nonaggression', alliance: 'Alliance', access: 'Passage', trade: 'Trade', tribute: 'Tribute' };

  /** How `a` and `b` stand: { kind, word, tone, since, treaties, trust: [a in b, b in a] }. War first, then what holds it off. */
  function between(c, a, b) {
    const state = R().relation(c, a, b);
    const list = CL.diplomacy?.between(c, a, b) || [];
    const has = (...kinds) => list.some((t) => kinds.includes(t.kind));
    const kind = state === 'war' ? 'war' : has('truce') ? 'truce' : has('alliance') ? 'ally' : state === 'tension' ? 'tense' : has('trade', 'nonaggression', 'access', 'tribute') ? 'pact' : 'peace';
    return {
      kind,
      ...STANDS[kind],
      since: c.relations?.[R().pairKey(a, b)]?.since ?? null,
      treaties: list.map((t) => ({
        kind: t.kind,
        text: `${TREATY[t.kind] || t.kind}${t.kind === 'tribute' ? `: ${short(t.terms.from)} pays ${CL.count(t.terms.amount, 'crown')} a week` : ''}${t.until ? `, until day ${dayNo(t.until)}` : ''}`,
      })),
      trust: [CL.diplomacy?.trust(c, a, b) || 0, CL.diplomacy?.trust(c, b, a) || 0],
    };
  }

  /** Every pair of standing realms: [{ a, b, ...between }]. */
  function pairs(c) {
    const ids = standing(c).map((f) => f.id);
    return ids.flatMap((a, i) => ids.slice(i + 1).map((b) => ({ a, b, ...between(c, a, b) })));
  }

  /** The realm you rule, are sworn to or serve, or null. */
  const yours = (c) => CL.founding?.mine(c) || CL.allegiance?.serves(c) || null;

  /** What you are to a realm, in a few words. */
  function youTo(c, f) {
    if (CL.founding?.mine(c) === f) return 'Your own realm';
    const a = CL.allegiance?.state(c);
    if (a?.realm === f && a.kind === 'vassal') return `Sworn to ${titled(c, R().rulerOf(f, c))}`;
    if (a?.realm === f && a.kind === 'mercenary') return 'In its pay';
    return R().STANDING_LABEL[R().standing(c, f)] || 'Neutral';
  }

  // ---- What needs you ----

  const TROUBLE = {
    deserting: 'is losing its men',
    unpaid: 'has unpaid men',
    revolt: 'is close to revolt',
    restless: 'is uneasy',
    dry: 'is running out of money',
    thin: 'is short of men',
    walls: 'has broken walls',
  };

  /**
   * What needs you, the most pressing first: [{ kind, icon, tone, title, line, button, go }]. `go` is where the
   * button leads: a page (with a person), a place on the map, or the grant's own question. Empty: all quiet.
   */
  function needs(c) {
    const out = [];
    const add = (kind, pic, tone, title, line, button, go) => out.push({ kind, icon: pic, tone, title, line, button, go });
    const day = (d) => `by day ${dayNo(d)}`;
    const mine = R().fiefsOf(PLAYER, c);
    const at = (sid) => ({ map: { x: place(sid).mapX, y: place(sid).mapY }, sid });

    for (const sid of mine) {
      const s = CL.sieges?.at(c, sid);
      if (!s || s.by === PLAYER) continue;
      const men = CL.sieges.attack ? (s.lords || []).reduce((n, pid) => n + CL.fiefs.count(CL.lords?.partyOf(c, pid)?.troops), 0) : 0;
      const food = CL.sieges.foodDays(c, sid);
      const who = short(s.realm);
      if (s.phase === 'gathering') add('siege', 'war', 'bad', `${placeName(sid)} is threatened`, `${who} gathers to besiege it`, 'Show', at(sid));
      else add('siege', 'war', 'bad', `${placeName(sid)} is under siege`, `${who}${men ? `, ${CL.count(men, 'soldier')}` : ''} · food for ${CL.count(Math.floor(food), 'day')}`, 'Show', at(sid));
    }

    const m = CL.nobles?.state(c).summons;
    if (m && !m.answered) add('summons', 'banner', 'warn', `${titled(c, R().rulerOf(m.realm, c))} calls you to war`, `To the siege of ${placeName(m.sid)}, before it ends`, 'Show', at(m.sid));
    const call = c.armyCall;
    const army = call && CL.armies?.byId(c, call.army);
    if (army && !call.answered) add('army', 'banner', 'warn', `You are summoned to the ${short(army.realm)} army`, 'Ride to its banner to answer', 'Answer', { page: 'allegiance' });

    const RB = CL.rebellion;
    const st = RB?.state(c);
    const x = st?.summons && RB.byId(c, st.summons.id);
    if (x) add('rising', 'crown', 'bad', `Civil war in ${short(x.realm)}`, 'Both sides summon you', 'Choose', { page: 'allegiance' });
    if (st?.refuge && c.day <= st.refuge.until) add('refuge', 'keep', 'warn', `${short(st.refuge.realm)} offers you refuge`, `Answer ${day(st.refuge.until)}`, 'Answer', { page: 'allegiance' });

    const own = CL.founding?.mine(c);
    const court = own && RB?.active(c, own);
    if (court && court.warned >= 1 && court.stage !== 'rising') add('court', 'crown', court.stage === 'demands' ? 'bad' : 'warn', court.stage === 'demands' ? 'Your lords make demands' : 'A faction at your court', RB.line(c, court), 'Answer', { page: 'rule' });

    const g = CL.fiefs?.grantDue(c);
    if (g) add('grant', 'keep', 'good', `${placeName(g.sid)} is offered to you`, `By ${titled(c, R().rulerOf(R().sovereignOf(g.sid, c), c))}`, 'Answer', { grant: true });

    const sp = CL.houses?.spouseOf(c);
    if (sp && c.people[sp].status === 'captive') add('spouse', 'person', 'bad', 'Your spouse is a prisoner', `Held by ${short(c.people[sp].heldBy)}`, 'Ransom', { page: 'people', yours: true });

    for (const a of own ? CL.founding.rule(c).asks : []) add('swear', 'person', 'good', `${titled(c, a.lord)} asks to swear to you`, 'Answer on your realm’s page', 'Answer', { page: 'rule' });

    const p = CL.nobles?.petition(c);
    if (p && alive(c, p.lord)) {
      const words = cap(CL.nobles.petitionText(c, p));
      if (p.accepted) add('promise', 'letter', 'plain', `Your promise to ${c.people[p.lord].name}`, `${words}, ${day(p.until)}`, 'Read', { page: 'people', person: p.lord });
      else add('petition', 'letter', 'plain', `Petition: ${c.people[p.lord].name}`, `${words}. Answer ${day(p.until)}`, 'Hear', { page: 'people', person: p.lord });
    }

    for (const sid of mine) {
      const list = (CL.fiefs?.alerts(c, sid) || []).filter((a) => a.kind !== 'siege');
      if (!list.length) continue;
      const [a, ...more] = list;
      add('fief', 'trouble', ['deserting', 'revolt'].includes(a.kind) ? 'bad' : 'warn', `${placeName(sid)} ${TROUBLE[a.kind] || 'needs you'}`, `${cap(a.text)}${more.length ? ` And ${more.length} more.` : ''}`, 'Open', { page: 'fief', sid });
    }
    return out;
  }

  // ---- The houses ----

  /** A realm's houses that still live, its ruler's first, then by land held, then by name. */
  function housesOf(c, f) {
    const H = CL.houses;
    const ruler = R().rulerOf(f, c);
    const land = (h) => h.members.reduce((n, m) => n + R().fiefsOf(m, c).length, 0);
    return (H?.list(c) || [])
      .filter((h) => !h.members.includes(PLAYER) && h.members.some((m) => alive(c, m) && c.people[m]?.realm === f))
      .sort((a, b) => Number(b.members.includes(ruler)) - Number(a.members.includes(ruler)) || land(b) - land(a) || a.name.localeCompare(b.name));
  }
  /** A realm's living people of no house at all: nobody is left out of the page. */
  const unhoused = (c, f) => Object.values(c.people || {}).filter((p) => p.realm === f && p.status !== 'dead' && !CL.houses?.houseOf(c, p.id)).map((p) => p.id);

  /** How people feel about you, taken together: 'warm', 'cool' or 'cold' (js/nobles.js's own steps). */
  function feeling(c, pids) {
    const list = pids.filter((p) => p !== PLAYER && alive(c, p));
    if (!list.length) return 'cool';
    const n = list.reduce((sum, p) => sum + CL.nobles.opinion(c, p, PLAYER), 0) / list.length;
    return n >= 10 ? 'warm' : n <= -10 ? 'cold' : 'cool';
  }

  const STEP = { parent: -1, child: 1, sibling: 0, cousin: 0, spouse: 0 };

  /**
   * A house as a tree: rows of people, the eldest first: [[{ pid, role, by }]]. `role` is what they are to the
   * head; `by`: married in, beside whom.
   */
  function tree(c, h) {
    const living = h.members.filter((m) => alive(c, m));
    const head = living.includes(h.head) ? h.head : living[0];
    if (!head) return [];
    const kin = (pid) => (pid === PLAYER ? [] : c.people[pid]?.kin || []);
    const level = new Map([[head, 0]]);
    const queue = [head];
    while (queue.length) {
      const at = queue.shift();
      const near = [
        ...kin(at).map((k) => [k.person, STEP[k.tie] ?? 0]),
        ...living.flatMap((m) => kin(m).filter((k) => k.person === at).map((k) => [m, -(STEP[k.tie] ?? 0)])),
      ];
      for (const [pid, step] of near) {
        if (level.has(pid) || !living.includes(pid)) continue;
        level.set(pid, level.get(at) + step);
        queue.push(pid);
      }
    }
    const heir = head !== PLAYER && c.people[head] && CL.houses.heirs(c, head).cands[0]?.pid;
    const roleOf = (pid) => {
      if (pid === head) return R().rules(pid, c) ? (pid === PLAYER ? 'you rule' : 'rules') : pid === PLAYER ? 'you' : 'head';
      const k = kin(head).find((q) => q.person === pid);
      const word = k ? R().tieWord(k.tie, c.people[pid]) : pid === PLAYER ? 'you' : 'kin';
      return pid === heir ? `${word}, heir` : word;
    };
    const rows = new Map();
    const put = (n, one) => rows.set(n, [...(rows.get(n) || []), one]);
    const shown = new Set(living);
    for (const pid of living) {
      const n = level.get(pid) ?? 0;
      put(n, { pid, role: roleOf(pid) });
      const wed = pid === PLAYER ? CL.houses.spouseOf(c) : c.people[pid]?.spouse;
      if (!wed || shown.has(wed) || !alive(c, wed)) continue;
      shown.add(wed);
      put(n, { pid: wed, role: wed === PLAYER ? 'you, married in' : R().person(wed, c)?.gender === 'female' ? 'wife' : 'husband', by: pid });
    }
    return [...rows.keys()].sort((a, b) => a - b).map((n) => rows.get(n));
  }

  // ---- The map of powers ----

  /** Every place of this world: { sid, x, y, kind, who } with `who` the realm that has its gates, 'free' or 'player'. */
  function places(c) {
    return Object.values(CL.content.table('settlements'))
      .filter((s) => Number.isFinite(s.mapX))
      .map((s) => {
        const f = R().owner(s.id, c);
        return { sid: s.id, x: s.mapX, y: s.mapY, kind: s.type, who: !f || R().faction(f, c)?.freeCity ? 'free' : f, mine: R().holderOf(s.id, c) === PLAYER, siege: Boolean(CL.sieges?.at(c, s.id)) };
      });
  }

  const REACH = 27; // map units a place's land goes, where nothing else is nearer

  /**
   * Whose land each cell of a W × H picture is: { cols, rows, step, near (a place's index or -1), all, X, Y }.
   * The nearest place has it, on a line that wanders a little, as a border does.
   */
  function ground(c, W, H, inset = {}, step = 3) {
    const { left = 0, right = 0, top = 0, bottom = 0 } = inset;
    const b = CL.world.bounds();
    const kx = (W - left - right) / b.w;
    const ky = (H - top - bottom) / (b.h + 4);
    const X = (u) => left + u * kx;
    const Y = (v) => top + (v + 2) * ky;
    const all = places(c);
    const cols = Math.ceil(W / step);
    const rows = Math.ceil(H / step);
    const near = new Int16Array(cols * rows).fill(-1);
    for (let j = 0; j < rows; j++) {
      const v = ((j + 0.5) * step - top) / ky - 2;
      if (v < -1 || v > b.h + 1) continue;
      for (let i = 0; i < cols; i++) {
        const u = ((i + 0.5) * step - left) / kx;
        const wander = Math.sin(u * 0.21 + v * 0.13) * 1.8 + Math.sin(v * 0.33 - u * 0.09) * 1.6;
        if (u < 0 || u > b.w - 3 + wander || v > b.h - 2 + wander) continue;
        let best = REACH * REACH;
        let n = -1;
        for (let q = 0; q < all.length; q++) {
          const p = all[q];
          const dx = u + wander - p.x;
          const dy = (v + wander - p.y) * 1.1;
          const k = p.who === 'free' ? 3.6 : p.kind === 'town' ? 0.81 : 1;
          const d = (dx * dx + dy * dy) * k;
          if (d < best) [best, n] = [d, q];
        }
        near[j * cols + i] = n;
      }
    }
    return { W, H, cols, rows, step, near, all, X, Y };
  }

  /** Whose the point (px, py) of a picture is: { who, sid } — `sid` when it is on a place's mark. */
  function atPoint(g, px, py, reach = 14) {
    const i = Math.floor(px / g.step);
    const j = Math.floor(py / g.step);
    let sid = null;
    let least = reach;
    for (const p of g.all) {
      const d = Math.hypot(g.X(p.x) - px, g.Y(p.y) - py);
      if (d < least) [least, sid] = [d, p.sid];
    }
    const n = i >= 0 && j >= 0 && i < g.cols && j < g.rows ? g.near[j * g.cols + i] : -1;
    const who = sid ? g.all.find((p) => p.sid === sid).who : n < 0 ? null : g.all[n].who;
    return { who, sid };
  }

  const hit = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  /** Where a realm's name stands: the box with the most of its own land under it and the fewest marks. */
  function nameSpot(g, f, w, h, taken) {
    let best = null;
    let most = Number.NEGATIVE_INFINITY;
    const hop = Math.max(1, Math.round(h / g.step / 2));
    let [n0, mx, my] = [0, 0, 0];
    g.near.forEach((n, k) => {
      if (n < 0 || g.all[n].who !== f) return;
      n0++;
      mx += k % g.cols;
      my += Math.floor(k / g.cols);
    });
    for (let j = hop; j < g.rows; j += hop) {
      for (let i = hop; i < g.cols; i += hop) {
        const n = g.near[j * g.cols + i];
        if (n < 0 || g.all[n].who !== f) continue;
        const box = { x: i * g.step - w / 2, y: j * g.step - h / 2, w, h };
        if (box.x < 2 || box.y < 2 || box.x + w > g.W - 2 || box.y + h > g.H - 2) continue;
        let score = -Math.hypot(i - mx / n0, (j - my / n0) * 1.4) * (24 / g.cols); // the middle of its land, if all else is equal
        for (let q = 0; q <= 8; q++) {
          for (const r of [0.15, 0.5, 0.85]) {
            const m = g.near[Math.floor((box.y + h * r) / g.step) * g.cols + Math.floor((box.x + (w * q) / 8) / g.step)];
            score += m >= 0 && g.all[m].who === f ? 1 : -0.6;
          }
        }
        for (const t of taken) if (hit(box, t)) score -= t.name ? 30 : 5;
        if (score > most) [most, best] = [score, { x: i * g.step, y: j * g.step, box }];
      }
    }
    return best;
  }

  /** Where two realms' lands meet: the middle of their border and its length in cells, or null. */
  function meeting(g, a, b, taken, r) {
    const cells = [];
    const who = (k) => (g.near[k] < 0 ? null : g.all[g.near[k]].who);
    for (let j = 0; j < g.rows - 1; j++) {
      for (let i = 0; i < g.cols - 1; i++) {
        const k = j * g.cols + i;
        const w = who(k);
        if (w !== a && w !== b) continue;
        const other = w === a ? b : a;
        if (who(k + 1) === other || who(k + g.cols) === other) cells.push([(i + 1) * g.step, (j + 1) * g.step]);
      }
    }
    if (!cells.length) return null;
    const mx = cells.reduce((n, q) => n + q[0], 0) / cells.length;
    const my = cells.reduce((n, q) => n + q[1], 0) / cells.length;
    let best = null;
    let least = Number.POSITIVE_INFINITY;
    for (const [x, y] of cells) {
      const box = { x: x - r, y: y - r, w: r * 2, h: r * 2 };
      const cost = Math.hypot(x - mx, y - my) + taken.filter((t) => hit(box, t)).length * 400 + (x < r || y < r || x > g.W - r || y > g.H - r ? 900 : 0);
      if (cost < least) [least, best] = [cost, { x, y }];
    }
    return best;
  }

  const INK = '#0b111c';
  const LINE = { bad: '#ff8b6b', warn: '#ffd27a', good: '#a6dc9c' };

  /** Draw the map on `cv` as it stands on the page. `keep` holds the last one: the same world is not drawn twice. */
  function paint(cv, c, { inset, dpr = 1, font = 13, chosen = null, sid = null } = {}, keep = {}) {
    const W = Math.round(cv.clientWidth * dpr);
    const H = Math.round(cv.clientHeight * dpr);
    if (!W || !H) return null;
    const px = Object.fromEntries(Object.entries(inset || {}).map(([k, v]) => [k, v * dpr]));
    const all = pairs(c);
    const sides = CL.gfx?.sides?.colours?.();
    const key = JSON.stringify([W, H, px, font, sides?.edge.foe, places(c), all.map((p) => p.kind), tones(c)]);
    if (keep.key !== key) Object.assign(keep, { key, ...base(c, W, H, px, dpr, font, all, sides) });
    if (cv.width !== W || cv.height !== H) Object.assign(cv, { width: W, height: H });
    const x = cv.getContext('2d');
    x.drawImage(keep.picture, 0, 0);
    const g = keep.ground;
    if (chosen) {
      // The realm that is chosen: its borders in gold.
      x.fillStyle = '#ffe28a';
      const who = (k) => (g.near[k] < 0 ? null : g.all[g.near[k]].who);
      const t = 2.4 * dpr;
      for (let j = 0; j < g.rows - 1; j++) {
        for (let i = 0; i < g.cols - 1; i++) {
          const k = j * g.cols + i;
          const w = who(k) === chosen;
          if (w !== (who(k + 1) === chosen) || w !== (who(k + g.cols) === chosen)) x.fillRect((i + 1) * g.step - t / 2, (j + 1) * g.step - t / 2, t + 1, t + 1);
        }
      }
      for (const again of keep.over) again(x);
    }
    const p = sid && g.all.find((q) => q.sid === sid);
    if (p) {
      x.beginPath();
      x.arc(g.X(p.x), g.Y(p.y), 13 * dpr, 0, Math.PI * 2);
      x.lineWidth = 5 * dpr;
      x.strokeStyle = INK;
      x.stroke();
      x.lineWidth = 2.5 * dpr;
      x.strokeStyle = '#ffe28a';
      x.stroke();
    }
    return keep.ground;
  }

  /** The picture itself, and what stands over a chosen realm's gold border. */
  function base(c, W, H, inset, dpr, font, all, sides) {
    const picture = document.createElement('canvas');
    Object.assign(picture, { width: W, height: H });
    const x = picture.getContext('2d');
    const step = Math.max(2, Math.round(1.5 * dpr));
    const g = ground(c, W, H, inset, step);
    const tone = tones(c);
    const wars = new Set(all.filter((p) => p.kind === 'war').map((p) => `${p.a}|${p.b}`));
    const atWar = (a, b) => wars.has(`${a}|${b}`) || wars.has(`${b}|${a}`);
    const red = sides?.edge.foe || '#ff5a3c';
    x.fillStyle = '#1c3346';
    x.fillRect(0, 0, W, H);
    // The land: runs of one power's cells at a time.
    const fill = { free: '#8d8a7c' };
    for (const f of Object.keys(tone)) fill[f] = x.createPattern(tile(tone[f], Math.round(13 * dpr)), 'repeat');
    const who = (k) => (g.near[k] < 0 ? null : g.all[g.near[k]].who);
    for (let j = 0; j < g.rows; j++) {
      for (let i = 0; i < g.cols; ) {
        const w = who(j * g.cols + i);
        let n = i + 1;
        while (n < g.cols && who(j * g.cols + n) === w) n++;
        if (w) {
          x.fillStyle = fill[w] || '#777';
          x.fillRect(i * step, j * step, (n - i) * step, step);
        }
        i = n;
      }
    }
    // Rivers and lakes, under the borders.
    const map = CL.world.map();
    x.lineCap = x.lineJoin = 'round';
    x.strokeStyle = 'rgba(111,163,196,0.67)';
    x.lineWidth = 2.5 * dpr;
    for (const line of [map.river, ...(map.waters || []).map((w) => w.line)]) {
      if (!line?.length) continue;
      x.beginPath();
      for (const [u, v] of line) x.lineTo(g.X(u), g.Y(v)); // the first only moves there
      x.stroke();
    }
    // The borders: a thin line between two places of one power, a cream one between powers, a thick red one at war.
    const edges = { thin: [], plain: [], war: [] };
    for (let j = 0; j < g.rows - 1; j++) {
      for (let i = 0; i < g.cols - 1; i++) {
        const k = j * g.cols + i;
        for (const m of [k + 1, k + g.cols]) {
          if (g.near[k] === g.near[m]) continue;
          const [a, b] = [who(k), who(m)];
          edges[a === b ? 'thin' : a && b && atWar(a, b) ? 'war' : 'plain'].push((i + 1) * step, (j + 1) * step);
        }
      }
    }
    for (const [kind, color, t] of [['thin', 'rgba(11,17,28,0.33)', 1], ['plain', '#f2e4bd', 2], ['war', INK, 6.5], ['war', red, 4.2]]) {
      x.fillStyle = color;
      const z = t * dpr;
      for (let i = 0; i < edges[kind].length; i += 2) x.fillRect(edges[kind][i] - z / 2, edges[kind][i + 1] - z / 2, z, z);
    }
    // The places: a round one for a town, a square for a fort, a small one for a village; gold when yours.
    const taken = [];
    const over = [];
    const draw = (fn) => over.push(fn);
    for (const p of g.all) {
      const z = (p.kind === 'town' ? 6.3 : p.kind === 'fort' ? 4.8 : 3.2) * dpr;
      const [u, v] = [g.X(p.x), g.Y(p.y)];
      taken.push({ x: u - z, y: v - z, w: z * 2, h: z * 2 });
      draw((q) => {
        q.fillStyle = p.mine ? '#ffd873' : '#fff';
        q.strokeStyle = INK;
        q.lineWidth = 1.5 * dpr;
        q.beginPath();
        if (p.kind === 'fort') q.rect(u - z, v - z, z * 2, z * 2);
        else q.arc(u, v, z, 0, Math.PI * 2);
        q.fill();
        q.stroke();
      });
      if (p.siege) {
        const r = font * 0.75 * dpr;
        taken.push({ x: u - r, y: v - z - r * 2, w: r * 2, h: r * 2 });
        draw((q) => stamp(q, 'war', u, v - z - r, r, LINE.bad));
      }
    }
    // Each power's name on its own land.
    const size = Math.round(font * 1.7 * dpr);
    const write = (q) => {
      q.font = `700 ${size}px Alegreya, Georgia, serif`;
      q.textAlign = 'center';
      q.textBaseline = 'middle';
      q.lineJoin = 'round';
      q.lineWidth = size / 4.5;
      q.strokeStyle = 'rgba(11,17,28,0.87)';
    };
    write(x);
    const spots = {};
    for (const f of [...standing(c).map((k) => k.id), PLAYER]) {
      if (!g.all.some((p) => p.who === f)) continue;
      const text = f === PLAYER ? 'Yours' : short(f);
      const w = x.measureText(text).width;
      const s = nameSpot(g, f, w, size, taken);
      if (!s) continue;
      spots[f] = s;
      taken.push({ ...s.box, name: true });
      draw((q) => {
        write(q);
        q.strokeText(text, s.x, s.y);
        q.fillStyle = '#fff4d6';
        q.fillText(text, s.x, s.y);
      });
    }
    // Between two powers: war, a truce or an alliance, on their border; across others' land, along a line.
    const r = font * 0.95 * dpr;
    for (const p of all) {
      if (!['war', 'truce', 'ally'].includes(p.kind)) continue;
      const color = LINE[p.tone];
      const m = meeting(g, p.a, p.b, taken, r);
      const [a, b] = [spots[p.a], spots[p.b]];
      if (!m && (!a || !b)) continue;
      const mid = m || { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      if (!m) {
        const free = [0.5, 0.42, 0.58, 0.34, 0.66].map((t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }));
        Object.assign(mid, free.find((q) => !taken.some((t) => hit({ x: q.x - r, y: q.y - r, w: r * 2, h: r * 2 }, t))) || free[0]);
        x.save();
        x.setLineDash(p.kind === 'war' ? [] : [6 * dpr, 6 * dpr]);
        for (const [z, col] of [[(p.kind === 'war' ? 6 : 4) * dpr, 'rgba(11,17,28,0.7)'], [(p.kind === 'war' ? 3.4 : 2) * dpr, color]]) {
          x.lineWidth = z;
          x.strokeStyle = col;
          x.beginPath();
          x.moveTo(a.x, a.y + size * 0.7);
          x.lineTo(mid.x, mid.y);
          x.lineTo(b.x, b.y + size * 0.7);
          x.stroke();
        }
        x.restore();
      }
      taken.push({ x: mid.x - r, y: mid.y - r, w: r * 2, h: r * 2 });
      over.push((q) => stamp(q, p.kind, mid.x, mid.y, r, color));
    }
    for (const again of over) again(x); // the names and marks stand over the lines
    return { picture, ground: g, over };
  }

  /** The map in words, for who cannot see it. */
  function mapWords(c) {
    const all = places(c);
    const held = standing(c).map((f) => `${f.short} holds ${CL.count(all.filter((p) => p.who === f.id).length, 'place')}`);
    const say = (kind, word) => pairs(c).filter((p) => p.kind === kind).map((p) => `${short(p.a)} and ${short(p.b)} ${word}`);
    return `The map of powers. ${[...held, ...say('war', 'are at war'), ...say('truce', 'keep a truce'), ...say('ally', 'are allied')].join('; ')}.`;
  }

  // ---- The web of realms ----

  /**
   * The realms in a ring, and where each line's symbol stands: clear of the realms' boxes and of each other.
   * @returns {{ nodes: { id: string, x: number, y: number }[], lines: any[] }}
   */
  function ring(ids, list, W, H, box, r) {
    const rx = Math.max(0, W / 2 - box.w / 2 - 4);
    const ry = Math.max(0, H / 2 - box.h / 2 - 4);
    const nodes = ids.map((id, i) => {
      const a = -Math.PI / 2 + (i * Math.PI * 2) / ids.length;
      return { id, x: W / 2 + Math.cos(a) * rx, y: H / 2 + Math.sin(a) * ry };
    });
    const at = (id) => nodes.find((n) => n.id === id);
    const set = [];
    const lines = list
      .filter((p) => p.kind !== 'peace')
      .map((p) => {
        const [a, b] = [at(p.a), at(p.b)];
        let best = null;
        let most = Number.NEGATIVE_INFINITY;
        for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.27, 0.73]) {
          const m = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
          const clear = Math.min(r * 4, ...set.map((q) => Math.hypot(q.x - m.x, q.y - m.y)), ...nodes.map((n) => Math.hypot(Math.max(0, Math.abs(n.x - m.x) - box.w / 2), Math.max(0, Math.abs(n.y - m.y) - box.h / 2)) + r));
          const score = clear - Math.abs(t - 0.5) * r;
          if (score > most) [most, best] = [score, m];
        }
        set.push(best);
        return { ...p, from: a, to: b, mark: best };
      });
    return { nodes, lines };
  }

  CL.realmView = { TABS, PAGES, tabOf, STANDS, ICONS, standing, tones, shield, icon, between, pairs, yours, youTo, needs, housesOf, unhoused, feeling, tree, places, ground, atPoint, paint, mapWords, ring };
})(typeof window !== 'undefined' ? window : globalThis);
