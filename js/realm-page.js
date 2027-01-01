/* P17-28: the Realms screen's three pages, on the page: World (the map of powers and what needs you), People
 * (a realm's houses, one as a tree, one person's card) and Diplomacy (the realms in a ring, joined by how they
 * stand). js/realm-view.js works out what they say; js/ui.js opens them and lends its faces and cards.
 * The owner chose World C, People B and Diplomacy B from the mock-ups. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const PLAYER = 'player';
  const V = () => CL.realmView;
  const R = () => CL.realm;
  const S = (sid) => CL.content.table('settlements')[sid];
  const MARKS = 'realm_marks'; // this device has seen the three marks (beside the seen tips, never in the save)

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const button = (cls, text, fn) => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.onclick = fn;
    return b;
  };
  const put = (e, ...kids) => {
    e.append(...kids.filter(Boolean));
    return e;
  };
  const short = (f) => R().faction(f)?.short || f;
  const isPhone = () => document.querySelector('#stage')?.dataset.layout === 'phone';
  const faceSize = () => (isPhone() ? 64 : 96);

  /** Whom and what the pages show now; kept while the game is open, never saved. */
  function view(c) {
    CL.game.realmPicks ||= {};
    const v = CL.game.realmPicks;
    const ids = V().standing(c).map((f) => f.id);
    const own = V().yours(c);
    if (!ids.includes(v.realm)) Object.assign(v, { realm: ids.includes(own) ? own : ids[0], picked: false, sid: null });
    return v;
  }

  /** A symbol with its word; the word is always there to be read, if only aloud. */
  function stand(p, words = true) {
    const s = put(el('span', `realmStand ${p.tone}`), V().icon(p.kind));
    if (words) s.append(el('b', '', p.word));
    else s.append(el('span', 'visuallyHidden', p.word));
    return s;
  }
  const row = (label, value) => {
    const d = el('div');
    d.append(el('dt', '', label));
    const dd = el('dd');
    dd.append(value);
    d.append(dd);
    return d;
  };
  const facts = (list) => put(el('dl', 'realmFacts'), ...list.filter((x) => x?.[1]).map(([a, b]) => row(a, b)));

  let watcher = null;
  /** Run `fit` now, and again whenever `box` changes size, until the page goes. */
  function fitted(box, fit) {
    watcher?.disconnect();
    fit();
    if (!root.ResizeObserver) return;
    let first = true;
    watcher = new root.ResizeObserver(() => {
      if (first) {
        first = false;
        return;
      }
      if (box.isConnected && box.clientWidth) fit();
      else watcher.disconnect();
    });
    watcher.observe(box);
  }

  // ---- World ----

  const drawing = {}; // the last map drawn: the same world is not drawn twice

  function world(kit) {
    const { c } = kit;
    const v = view(c);
    const tone = V().tones(c);
    const page = el('div', 'realmPage realmWorld');
    const cv = Object.assign(el('canvas', 'powerMap'), { id: 'powerMap' });
    cv.setAttribute('role', 'img');
    cv.setAttribute('aria-label', V().mapWords(c));

    const list = V().needs(c);
    const needs = el('section', 'realmPanel realmNeeds');
    needs.dataset.scroll = 'needs';
    needs.append(el('h2', '', 'What needs you'));
    if (list.length) {
      const ul = el('ul');
      for (const n of list) {
        const li = el('li', `need ${n.tone}`);
        li.dataset.need = n.kind;
        const words = put(el('div'), el('b', '', n.title), el('small', '', n.line));
        const b = button('', n.button, () => follow(kit, n.go));
        b.setAttribute('aria-label', `${n.button}: ${n.title}`);
        li.append(V().icon(n.icon), words, b);
        ul.append(li);
      }
      needs.append(ul);
    } else needs.append(put(el('p', 'needQuiet'), el('b', '', 'All quiet.'), ' Nothing needs you now.'));

    const key = el('div', 'realmPanel realmKey');
    const all = V().places(c);
    for (const f of V().standing(c)) {
      const n = all.filter((p) => p.who === f.id).length;
      const b = button(v.picked && v.realm === f.id ? 'on' : '', null, () => pick(kit, f.id));
      b.dataset.realm = f.id;
      b.setAttribute('aria-pressed', String(Boolean(v.picked && v.realm === f.id)));
      b.append(V().shield(tone[f.id], 18), ` ${f.short} `, el('b', '', String(n)));
      key.append(b);
    }
    for (const kind of ['war', 'truce', 'ally']) key.append(stand({ kind, ...V().STANDS[kind] }));

    page.append(cv, put(el('div', 'realmSide'), needs, realmCard(kit, v, tone, list.length)), key);
    page.classList.toggle('picked', Boolean(v.picked));
    if (!CL.tips?.known?.(MARKS) && CL.tips?.amount?.() !== 'off') page.append(marks(page));

    cv.onclick = (e) => {
      const g = drawing.ground;
      if (!g) return;
      const b = cv.getBoundingClientRect();
      const k = cv.width / b.width;
      const at = V().atPoint(g, (e.clientX - b.left) * k, (e.clientY - b.top) * k, 14 * k);
      if (at.who && at.who !== 'free' && at.who !== PLAYER) pick(kit, at.who, at.sid);
      else if (at.sid) pick(kit, v.realm, at.sid);
    };
    const fit = () => {
      const b = page.getBoundingClientRect();
      const n = page.querySelector('.realmSide');
      const k = key.getBoundingClientRect();
      const inset = { right: b.right - n.getBoundingClientRect().left + 4, bottom: k.height ? b.bottom - k.top + 2 : 0 };
      const draw = () => V().paint(cv, c, { inset, dpr: Math.min(2, root.devicePixelRatio || 1), font: (isPhone() ? 8.5 : 12) * (CL.settings?.textScale?.() ?? 1), chosen: v.picked ? v.realm : null, sid: v.sid }, drawing);
      draw();
    };
    // The names are written in the game's own type: drawn again if it was not there yet.
    if (document.fonts && !document.fonts.check('700 20px Alegreya')) document.fonts.load('700 20px Alegreya').then(() => cv.isConnected && kit.redo(), () => {});
    return { page, fit };
  }

  function pick(kit, f, sid = null) {
    Object.assign(view(kit.c), { realm: f, sid, picked: true });
    kit.redo();
  }

  /** The realm that is chosen (yours, to begin with): who rules it, how it stands, its army. */
  function realmCard(kit, v, tone, waiting) {
    const { c } = kit;
    const f = v.realm;
    const card = el('section', 'realmPanel realmOne');
    card.dataset.realm = f;
    const ruler = R().rulerOf(f, c);
    const n = V().places(c).filter((p) => p.who === f).length;
    const head = el('div', 'realmHead');
    head.append(...(ruler ? [kit.face(ruler)] : []), put(el('div'), el('h2', '', short(f)), el('p', '', `${ruler ? `${ruler === PLAYER ? 'You rule' : `${R().titled(ruler, c)} rules`} · ` : ''}${CL.count(n, 'place')}`)), V().shield(tone[f], 30));
    card.append(head);
    if (v.sid) card.append(el('p', 'realmPlace', R().tapLine(v.sid, c) || `${S(v.sid).name}: a free city.`));
    const own = V().yours(c);
    const p = own && own !== f ? V().between(c, own, f) : null; // said on a line of its own
    const others = (kind) => V().pairs(c).filter((q) => q.kind === kind && (q.a === f || q.b === f)).map((q) => (q.a === f ? q.b : q.a)).filter((x) => !p || x !== own).map(short).join(', ');
    const army = CL.armies?.ofRealm(c, f);
    const mine = el('span', 'realmStand');
    if (p) mine.append(stand(p), p.since != null && p.kind !== 'peace' ? ` since day ${CL.party.dayNumber(p.since)}` : '');
    card.append(facts([
      ['You', V().youTo(c, f)],
      p ? [`With ${short(own)}`, mine] : null,
      ['At war with', others('war')],
      ['Truce with', others('truce')],
      ['Allied with', others('ally')],
      army ? ['Army', CL.armies.line(c, army).split(': ').slice(1).join(': ').replace(/\.$/, '')] : null,
    ]));
    const go = el('div', 'row');
    go.append(
      button('', 'Its people', () => {
        Object.assign(v, { house: null, person: null });
        kit.go('people');
      }),
      button('', 'Its treaties', () => {
        Object.assign(v, { from: f, to: null });
        kit.go('diplomacy');
      }),
    );
    const back = button('realmBack', waiting ? `What needs you (${waiting})` : 'What needs you', () => {
      Object.assign(v, { picked: false, sid: null });
      kit.redo();
    });
    go.append(back);
    card.append(go);
    return card;
  }

  /** What a line's button does: opens the page, the place on the road map, or the grant's own question. */
  function follow(kit, go) {
    const v = view(kit.c);
    if (go.map) return kit.show(go.map);
    if (go.grant) return kit.grant();
    CL.game.realmLord = null;
    if (go.yours) Object.assign(v, { house: 'yours', person: null });
    if (go.person) Object.assign(v, { realm: kit.c.people[go.person].realm, house: null, person: go.person });
    kit.go(go.page);
    if (go.sid) document.querySelector(`#realmScreen [data-fief="${go.sid}"]`)?.scrollIntoView({ block: 'start' });
  }

  /** The first visit: three marks on the page itself. Any press puts them away for good. */
  function marks(page) {
    const box = el('div', 'realmMarks');
    box.setAttribute('role', 'note');
    for (const [n, text] of [['1', 'Who holds what. Choose a realm to read about it.'], ['2', 'What waits for you, the most pressing first.'], ['3', 'The lords, the treaties and your own lands.']]) {
      const m = put(el('div', 'realmMark'), el('b', '', n), el('span', '', text));
      m.dataset.mark = n;
      box.append(m);
    }
    const away = () => {
      CL.tips.know(MARKS);
      box.remove();
      root.removeEventListener('pointerdown', away, true);
      root.removeEventListener('keydown', away, true);
    };
    root.addEventListener('pointerdown', away, true);
    root.addEventListener('keydown', away, true);
    page.dataset.marks = '1';
    return box;
  }

  // ---- People ----

  const FEEL = { warm: ['good', 'they think well of you'], cool: ['plain', 'they hardly know you'], cold: ['bad', 'they think ill of you'] };
  function feel(c, pids) {
    const how = V().feeling(c, pids);
    return put(el('span', `realmStand ${FEEL[how][0]}`), V().icon(how), el('span', 'visuallyHidden', FEEL[how][1]));
  }

  function people(kit) {
    const { c } = kit;
    const v = view(c);
    const H = CL.houses;
    const tone = V().tones(c);
    const page = el('div', 'realmPage realmPeople');
    const mine = H?.mine(c);
    const houses = V().housesOf(c, v.realm);
    const lone = V().unhoused(c, v.realm);
    const alive = (pid) => pid && c.people[pid] && c.people[pid].status !== 'dead';
    if (!alive(v.person)) v.person = null;
    // The house shown: the one chosen, else the chosen person's, else the realm's first.
    let house = v.house === 'yours' ? mine : houses.find((h) => h.id === v.house);
    if (!house && v.person) house = houses.find((h) => h.members.includes(v.person)) || (mine?.members.includes(v.person) ? mine : null);
    const alone = !house && (v.house === 'none' || (v.person && lone.includes(v.person)) || !houses.length);
    if (!house && !alone) house = houses[0];
    const rows = house ? V().tree(c, house) : lone.length ? [lone.map((pid) => ({ pid, role: '' }))] : [];
    const shown = rows.flat().map((x) => x.pid).filter((pid) => pid !== PLAYER);
    if (!shown.includes(v.person)) v.person = (house && shown.includes(house.head) ? house.head : shown[0]) || null;

    // On the left: the realm's houses, and how each feels about you.
    const left = el('nav', 'realmPanel houseList');
    left.dataset.scroll = 'houses';
    const realms = V().standing(c);
    const toRealm = (f) => {
      Object.assign(v, { realm: f, house: null, person: null });
      CL.game.realmLord = null;
      kit.redo();
    };
    const choose = el('select', 'realmSelect');
    choose.setAttribute('aria-label', 'Realm');
    for (const f of realms) choose.add(new Option(f.short, f.id, false, f.id === v.realm));
    choose.onchange = () => toRealm(choose.value);
    left.append(choose, el('h2', '', `Houses of ${short(v.realm)}`));
    const line = (id, name, pids, h) => {
      const on = h ? h === house : alone;
      const b = button(`houseRow ${on ? 'on' : ''}`, null, () => {
        Object.assign(v, { house: id, person: null });
        CL.game.realmLord = null;
        kit.redo();
      });
      b.dataset.house = id;
      b.setAttribute('aria-pressed', String(Boolean(on)));
      const arms = h && CL.gfx.ui.houseArms(c, h);
      b.append(...(arms ? [kit.armsPic(arms, h, 22)] : []), el('b', '', name), ...(pids.some((p) => p !== PLAYER) ? [feel(c, pids)] : []));
      return b;
    };
    for (const h of houses) left.append(line(h.id, h.name, h.members, h));
    if (lone.length) left.append(line('none', 'Of no house', lone, null));
    if (mine) left.append(line('yours', 'Your house', mine.members, mine));
    const others = el('div', 'otherRealms');
    others.append(el('h2', '', 'Other realms'));
    for (const f of realms.filter((x) => x.id !== v.realm)) {
      const b = button('houseRow', null, () => toRealm(f.id));
      b.dataset.realm = f.id;
      b.append(V().shield(tone[f.id], 20), el('b', '', f.short));
      others.append(b);
    }
    left.append(others);

    page.append(left, houseBox(kit, v, house, rows), personCard(kit, v, house));
    return { page };
  }

  /** The house in the middle: its arms, its people as a tree, its friends, rivals and claims. */
  function houseBox(kit, v, house, rows) {
    const { c } = kit;
    const H = CL.houses;
    const box = el('section', 'realmPanel houseBox');
    box.dataset.scroll = 'tree';
    const members = house ? house.members.filter((m) => m === PLAYER || c.people[m]?.status !== 'dead') : rows.flat().map((x) => x.pid);
    const land = members.flatMap((m) => R().fiefsOf(m, c)).map((sid) => S(sid).name);
    const head = el('div', 'realmHead');
    const arms = house && CL.gfx.ui.houseArms(c, house);
    head.append(...(arms ? [kit.armsPic(arms, house, 36)] : []), put(el('div'), el('h2', '', house ? H.name(house) : 'Of no house'), el('p', '', `${land.length ? `Holds ${land.join(', ')}` : 'No land'} · ${rows.flat().length === 1 ? '1 person' : `${rows.flat().length} people`}`)));
    box.append(head);
    const tree = el('div', 'houseTree');
    for (const r of rows) {
      const gen = el('div', 'houseGen');
      for (const x of r) {
        const you = x.pid === PLAYER;
        const cell = el(you ? 'div' : 'button', `treeFace ${x.pid === v.person ? 'on' : ''} ${x.by ? 'wed' : ''}`.trim());
        if (!you) {
          cell.type = 'button';
          cell.setAttribute('aria-pressed', String(x.pid === v.person));
          cell.onclick = () => {
            Object.assign(v, { person: x.pid, house: v.house || house?.id || null });
            CL.game.realmLord = null;
            kit.redo();
          };
        }
        cell.dataset.person = x.pid;
        const name = you ? c.character.name : c.people[x.pid].name;
        const abroad = !you && c.people[x.pid].realm !== v.realm && !house?.members.includes(PLAYER) ? short(c.people[x.pid].realm) : '';
        cell.append(kit.face(x.pid, faceSize()), el('b', '', name.split(' ')[0]), el('small', '', [x.role, abroad].filter(Boolean).join(', ')));
        gen.append(cell);
      }
      tree.append(gen);
    }
    box.append(tree);
    if (house) {
      const names = (ids) => ids.map((id) => H.byId(c, id)).filter(Boolean).map(H.name).join(', ');
      const claims = Object.keys(c.holdings).filter((sid) => R().claimsOn(sid, c).some((k) => members.includes(k.by)));
      box.append(facts([['Friends', names(house.alliances)], ['Rivals', names(house.rivals)], ['Claims', claims.map((sid) => `${S(sid).name}${R().holderOf(sid, c) === PLAYER ? ', which you hold' : ''}`).join(', ')]]));
    }
    if (house && house === H.mine(c)) box.append(...kit.house());
    return box;
  }

  /** One person on the right: what they hold and do, what they think of you and why, and *Ask…*. */
  function personCard(kit, v, house) {
    const { c } = kit;
    const N = CL.nobles;
    const pid = v.person;
    const card = el('section', 'realmPanel personCard');
    card.dataset.scroll = 'person';
    const x = N.petition(c);
    if (!pid) {
      card.append(el('p', '', house === CL.houses?.mine(c) ? 'You stand alone in your house. A marriage would join another to it: choose a lord, then Ask…' : 'Nobody is left of this realm.'));
      return card;
    }
    card.dataset.person = pid;
    if (x?.lord === pid) card.append(...kit.petition(c));
    if (CL.game.realmLord === pid) {
      const ask = kit.ask(c);
      if (ask.length) {
        card.append(...ask);
        return card;
      }
    }
    const p = c.people[pid];
    const own = CL.houses?.houseOf(c, pid);
    const rules = R().rules(pid, c);
    const name = (id) => (id === PLAYER ? 'you' : c.people[id]?.name || 'someone');
    const head = el('div', 'realmHead');
    const arms = own && CL.gfx.ui.houseArms(c, own);
    head.append(kit.face(pid, faceSize()), put(el('div'), el('h2', '', R().titled(pid, c)), el('p', '', [rules ? `Rules ${short(p.realm)}` : short(p.realm), own ? `${own.head === pid ? 'head of ' : ''}${CL.houses.name(own)}` : 'of no house'].join(' · '))), arms ? kit.armsPic(arms, own, 30) : null);
    card.append(head);
    const party = CL.lords?.partyOf(c, pid);
    const doing = p.status === 'captive' ? (p.heldBy === PLAYER ? 'your prisoner' : `a prisoner of ${short(p.heldBy)}`) : p.status === 'wounded' ? 'recovering from wounds' : party ? CL.lords.doingLine(c, party) : `at ${S(p.home)?.name || 'court'}`;
    const n = N.opinion(c, pid, PLAYER);
    const words = n >= 40 ? 'your friend' : n >= 10 ? 'well' : n > -10 ? 'hardly knows you' : n > -40 ? 'ill' : 'hates you';
    const think = el('span', n >= 10 ? 'good' : n <= -10 ? 'bad' : '', `${n > 0 ? '+' : ''}${n} · ${words}`);
    think.dataset.opinion = String(n);
    const ties = (kind) => N.ties(c, pid, kind).map(name).join(', ');
    const held = R().fiefsOf(pid, c).map((sid) => S(sid).name);
    card.append(facts([
      ['Holds', held.join(', ') || 'no land'],
      ['Now', doing],
      p.spouse ? ['Married to', name(p.spouse)] : null,
      ['Thinks of you', think],
    ]));
    const why = N.memories(c, pid);
    if (why.length) {
      const ul = el('ul', 'personWhy');
      for (const m of why) {
        const li = el('li', m.good ? 'good' : 'bad');
        li.append(V().icon(m.good ? 'warm' : 'cold'), el('span', 'visuallyHidden', m.good ? 'For you: ' : 'Against you: '), m.text);
        ul.append(li);
      }
      card.append(ul);
    }
    const bye = CL.game.lordBye; // P13-10: a parting word, for this showing only
    if (bye?.pid === pid) {
      CL.game.lordBye = null;
      if (bye.text) card.append(el('p', 'lordSays lordBye', `“${bye.text}”`));
    }
    const need = rules ? '' : N.needLine(c, pid);
    card.append(facts([
      need ? ['Need', need] : null,
      ['Friends', ties('friend')],
      ['Rivals', ties('rival')],
      ['Feuds', ties('feud')],
    ]));
    const go = el('div', 'row');
    if (!rules && pid !== CL.houses?.spouseOf(c)) {
      const b = button('lordAskBtn', 'Ask…', () => {
        CL.game.realmLord = pid;
        CL.game.lordAnswer = null;
        kit.redo();
        const again = document.querySelector('#realmScreen .personCard');
        if (again) again.scrollTop = 0;
      });
      go.append(b);
    }
    const home = S(p.home);
    const spot = party ? { x: party.x, y: party.y } : home && p.status !== 'captive' ? { x: home.mapX, y: home.mapY } : null;
    if (spot) go.append(button('', 'Show on map', () => kit.show(spot)));
    card.append(go);
    return card;
  }

  // ---- Diplomacy ----

  const SVG = 'http://www.w3.org/2000/svg';

  function diplomacy(kit) {
    const { c } = kit;
    const v = view(c);
    const tone = V().tones(c);
    const realms = V().standing(c);
    const ids = realms.map((f) => f.id);
    const all = V().pairs(c);
    // The pair shown: the two chosen, else yours (or the first) and the one it stands worst with.
    const RANK = ['war', 'truce', 'tense', 'ally', 'pact', 'peace'];
    if (!ids.includes(v.from)) v.from = ids.includes(V().yours(c)) ? V().yours(c) : ids[0];
    if (!ids.includes(v.to) || v.to === v.from) {
      const near = all.filter((p) => p.a === v.from || p.b === v.from).sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind))[0];
      v.to = near ? (near.a === v.from ? near.b : near.a) : null;
    }
    const chosen = (a, b) => (a === v.from && b === v.to) || (a === v.to && b === v.from);
    const page = el('div', 'realmPage realmTreaties');
    const left = el('section', 'realmPanel treatyWeb');
    const web = el('div', 'treatyRing');
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    web.append(svg);
    const boxes = realms.map((f) => {
      const b = button(`treatyRealm ${f.id === v.from ? 'on' : f.id === v.to ? 'with' : ''}`.trim(), null, () => {
        // One realm, then another: the pair. The same one again starts over from it.
        if (v.half && v.from !== f.id) Object.assign(v, { to: f.id, half: false });
        else Object.assign(v, { from: f.id, to: null, half: true });
        kit.redo();
      });
      b.dataset.realm = f.id;
      b.setAttribute('aria-pressed', String(f.id === v.from || f.id === v.to));
      const ruler = R().rulerOf(f.id, c);
      b.append(...(ruler ? [kit.face(ruler)] : []), put(el('span'), V().shield(tone[f.id], 18), el('b', '', f.short)));
      return b;
    });
    const signs = all.filter((p) => p.kind !== 'peace').map((p) => {
      const b = button(`treatySign ${p.tone} ${chosen(p.a, p.b) ? 'on' : ''}`.trim(), null, () => {
        Object.assign(v, p.b === v.from ? { from: p.b, to: p.a } : { from: p.a, to: p.b }, { half: false });
        kit.redo();
      });
      b.dataset.pair = `${p.a}|${p.b}`;
      b.dataset.stand = p.kind;
      b.setAttribute('aria-label', `${short(p.a)} and ${short(p.b)}: ${p.word}`);
      b.setAttribute('aria-pressed', String(chosen(p.a, p.b)));
      b.append(V().icon(p.kind));
      return b;
    });
    web.append(...boxes, ...signs);
    const key = el('div', 'treatyKey');
    for (const kind of ['war', 'truce', 'tense', 'ally', 'pact']) key.append(stand({ kind, ...V().STANDS[kind] }));
    key.append(el('span', 'treatyNone', 'No line: peace'));
    left.append(web, key);
    page.append(left, pairCard(kit, v, all));

    const fit = () => {
      const [W, H] = [web.clientWidth, web.clientHeight];
      if (!W || !H) return;
      const box = { w: Math.max(...boxes.map((b) => b.offsetWidth)), h: Math.max(...boxes.map((b) => b.offsetHeight)) };
      const r = (signs[0]?.offsetWidth || 26) / 2;
      const { nodes, lines } = V().ring(ids, all, W, H, box, r);
      for (const [i, n] of nodes.entries()) Object.assign(boxes[i].style, { left: `${n.x}px`, top: `${n.y}px` });
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.replaceChildren(...lines.map((l, i) => {
        Object.assign(signs[i].style, { left: `${l.mark.x}px`, top: `${l.mark.y}px` });
        const e = document.createElementNS(SVG, 'line');
        for (const [k, n] of [['x1', l.from.x], ['y1', l.from.y], ['x2', l.to.x], ['y2', l.to.y]]) e.setAttribute(k, String(n));
        e.setAttribute('class', `${l.kind} ${l.tone} ${chosen(l.a, l.b) ? 'on' : ''}`.trim());
        return e;
      }));
    };
    return { page, fit, box: web };
  }

  /** The chosen pair in words, and the chosen realm's others in a list: peace has no line to press. */
  function pairCard(kit, v, all) {
    const { c } = kit;
    const card = el('section', 'realmPanel treatyPair');
    card.dataset.scroll = 'pair';
    if (!v.to) {
      card.append(el('p', '', 'No other realm is left.'));
      return card;
    }
    const p = V().between(c, v.from, v.to);
    card.dataset.pair = `${v.from}|${v.to}`;
    card.append(el('h2', '', `${short(v.from)} and ${short(v.to)}`));
    card.append(put(el('p'), stand(p), p.since != null ? el('span', 'dim', ` since day ${CL.party.dayNumber(p.since)}`) : null));
    const men = (f) => Object.values(c.people).filter((x) => x.realm === f && x.status !== 'dead').reduce((n, x) => n + CL.fiefs.count(CL.lords?.partyOf(c, x.id)?.troops), 0);
    const sign = (n) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
    card.append(facts([
      ['Treaties', p.treaties.filter((t) => t.kind !== 'peace').map((t) => t.text).join('; ') || 'none'],
      ['Trust', p.trust[0] === p.trust[1] ? `${sign(p.trust[0])}, both ways` : `${short(v.from)} ${sign(p.trust[0])}, ${short(v.to)} ${sign(p.trust[1])}`],
      ['Men in the field', `${men(v.from)} against ${men(v.to)}`],
    ]));
    const own = CL.founding?.mine(c);
    if (own && [v.from, v.to].includes(own)) card.append(put(el('div', 'row'), button('', 'Offer or break a treaty', () => kit.go('rule'))));
    else if (V().yours(c) && [v.from, v.to].includes(V().yours(c))) card.append(el('p', 'dim', 'Your ruler decides on war and peace. With a realm of your own, you would.'));
    const list = el('div', 'treatyOthers');
    list.append(el('h2', '', `${short(v.from)} with`));
    for (const q of all.filter((x) => x.a === v.from || x.b === v.from)) {
      const f = q.a === v.from ? q.b : q.a;
      const b = button(`houseRow ${f === v.to ? 'on' : ''}`.trim(), null, () => {
        Object.assign(v, { to: f, half: false });
        kit.redo();
      });
      b.dataset.with = f;
      b.setAttribute('aria-pressed', String(f === v.to));
      b.append(el('b', '', short(f)), stand(q));
      list.append(b);
    }
    card.append(list);
    return card;
  }

  // ---- ----

  const PAGES = { world, people, diplomacy };

  /** Draw one of the three pages into `box`. */
  function draw(box, page, kit) {
    let made = null;
    CL.wide.keep(box, () => {
      made = PAGES[page](kit);
      box.replaceChildren(made.page);
    });
    if (made.fit) fitted(made.box || made.page, made.fit);
    else watcher?.disconnect();
  }

  CL.realmPage = { draw, view, MARKS };
})(typeof window !== 'undefined' ? window : globalThis);
