// @ts-check
/* Crownless: the first week (P17-10), chapter 3 of the guided opening (docs/PHASE-17-PLAN.md §4).
 *
 * For a player who has the guide (`c.story.guide.level` 'full'), after the rescue:
 *   the job     until the first job is paid, each board's hunt suits the company (`suit`): within a day's
 *               ride, and about two chances in three or better by the game's own odds. It is made smaller
 *               or nearer, never bigger, by the normal rules and pay, and nothing is drawn for it.
 *   the cards   each once, at its moment: the board, the choice before a fight, the first wound, wages and
 *               low food, and a messenger when land has truly changed hands (js/tips.js shows them).
 *   the lesson  one order from the overview, in the first fight you lead (js/tips.js steps, 'command').
 *   the list    "Your first week" (`steps`), and the end of the guide once a road is chosen.
 * For everyone, in the Journal: what you could become (`rungs`, from the real rules), and four roads
 * (`roads`), one of which may be marked on the map. A mark closes nothing.
 * It folds a week after the letter, or two once a job is paid. What is done is kept with the guide's other
 * steps, in `c.story.guide.done`; the marked road in `c.story.guide.road`. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const SUITS = 0.67; // the first job's odds, at least
  const DAY_RIDE = 0.95; // and its ride, days at most
  const LOW_FOOD = 2; // days
  const NEAR = 60; // map units: a messenger brings news from this far
  const FRESH = 3; // days: and no older than this
  const LAND = ['fief_granted', 'fief_revoked', 'fort_fell'];
  const ROADS = ['story', 'work', 'lord', 'lists'];
  const A = () => CL.autoresolve;
  const R = () => CL.realm;

  const camp = () => CL.campaign;
  const guide = (c) => CL.story.state(c).guide || { level: 'off', done: [] };
  const done = (c, id) => guide(c).done.includes(id);
  const place = (id) => CL.content.table('settlements')[id];
  const spot = (id) => ({ id, x: place(id).mapX, y: place(id).mapY, name: place(id).name });
  const court = (f, c) => R().capitalOf(f, c) || CL.story.castOf(c).home; // a realm with no seat left: home
  const far = (c, s) => CL.world.mapDist(c.world.x, c.world.y, s.mapX, s.mapY);
  const paid = (c) => (c.contractsDone || 0) > 0;

  /** Is the guide still with you in the days after the rescue? @param {Campaign} c */
  function on(c = camp()) {
    if (!c?.story || CL.story.guideLevel(c) !== 'full' || CL.story.openingOn(c) || done(c, 'road')) return false;
    const r = CL.story.state(c).quests.q1; // the letter
    if (r?.status === 'active') return true;
    return r?.status === 'done' && c.day <= (r.endedDay ?? c.day) + CL.firstDay.WEEK * (paid(c) ? 2 : 1);
  }

  // ---- The first job ----

  const wantsJob = (c) => on(c) && !paid(c) && !c.contract;
  const suits = (c, o) => Boolean(o.troops) && CL.contracts.danger(c, o).odds >= SUITS && CL.contracts.rideDays(c, o.giver, o.x, o.y, 'hunt') <= 1;

  /**
   * P17-19: a camp for this hunt where no other band would join the fight: as far from the town, on another side of
   * it (the nearest side first), else a little nearer. Null if there is none. No random draws.
   */
  function clearCamp(c, o) {
    const s = place(o.giver);
    const [dx, dy] = [o.x - s.mapX, (o.y - s.mapY) * CL.contracts.Y_ASPECT];
    for (const k of [1, 0.85, 0.7])
      for (const deg of [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180]) {
        const a = (deg * Math.PI) / 180;
        const [x, y] = [s.mapX + (dx * Math.cos(a) - dy * Math.sin(a)) * k, s.mapY + ((dx * Math.sin(a) + dy * Math.cos(a)) * k) / CL.contracts.Y_ASPECT];
        const [ix, iy] = CL.world.clampToMap(x, y, CL.contracts.TARGET_EDGE);
        if (Math.abs(ix - x) + Math.abs(iy - y) > 0.01) continue; // off the map
        if (CL.contracts.danger(c, { ...o, x, y }).joined || CL.contracts.rideDays(c, o.giver, x, y, 'hunt') > DAY_RIDE) continue;
        return { x, y };
      }
    return null;
  }

  /** The board's hunt made to suit, if the first job is still to come. Only smaller, nearer or on another side of town; no random draws. */
  function suit(c, o) {
    if (!o || CL.content.get('contracts', o.template).kind !== 'hunt' || !wantsJob(c)) return o;
    const ride = CL.contracts.rideDays(c, o.giver, o.x, o.y, 'hunt');
    if (ride > DAY_RIDE) {
      const s = place(o.giver);
      const k = DAY_RIDE / ride;
      Object.assign(o, { x: s.mapX + (o.x - s.mapX) * k, y: s.mapY + (o.y - s.mapY) * k });
    }
    const clear = CL.contracts.danger(c, o).joined ? clearCamp(c, o) : null; // P17-19
    if (clear) Object.assign(o, clear);
    let fewer = false;
    while (A().bodies(o.troops) > 1 && A().companyOdds(c, o.troops) < SUITS) { // P17-19: the band itself; another near it is no reason to thin it
      const [strongest] = Object.keys(o.troops).sort((a, b) => A().troopPower(b) - A().troopPower(a));
      if (!--o.troops[strongest]) delete o.troops[strongest];
      fewer = true;
    }
    if (fewer || clear || ride > DAY_RIDE) CL.contracts.price(c, o);
    return o;
  }

  /** Is this the job to point at? */
  const fits = (c, o) => wantsJob(c) && CL.content.get('contracts', o.template).kind === 'hunt' && suits(c, o);

  /** The board in a line: how far, how long, what it pays, your chances. */
  function boardText(c, sid = c.world?.location) {
    const o = sid && CL.contracts.offersAt(c, sid).find((x) => fits(c, x));
    if (!o) return null;
    const d = CL.contracts.danger(c, o);
    const ride = CL.scout.howLong(CL.contracts.rideDays(c, sid, o.x, o.y, 'hunt') * 24);
    return `The camp is ${ride} away; you have ${CL.count(o.days, 'day')}. It pays ${CL.count(o.reward.gold, 'crown')}. Your chances: ${d.word}, about ${Math.round(d.odds * 100)}%. One job at a time.`;
  }

  // ---- The cards ----

  const VERDICT = { safe: 'You should win this easily', likely: 'You should win this', even: 'This could go either way', risky: 'You may well lose this' };

  /** Before a fight: the odds in words, and who fights it. */
  function choiceText(c, e) {
    const est = CL.parties.autoEstimate(c, e);
    const word = A().riskWord(est.odds);
    const men = CL.party.healthySoldiers().length;
    const lost = men * A().lossChance(A().WINNER_LOSS, est.ownPower, est.otherPower);
    const loss = !men || est.odds < 0.445 ? '' : `, and may lose ${lost < 1 ? 'one' : lost < 2 ? 'one or two' : `about ${Math.round(lost)}`}`;
    const away = loss || !men || !CL.parties.choices(c, e).includes('retreat') ? '' : ' Retreat is no shame.';
    return `${VERDICT[word] || 'You will probably lose this'}${loss}. Attack: you fight it yourself. Auto-resolve: your captain-at-arms does.${away}`;
  }

  let wages = null; // the last payday this session: { c, owed, paid }
  CL.events.on('WagesPaid', (e, c) => {
    if (e.owed) wages = { c, owed: e.owed, paid: e.paid };
  });

  const COMPANY = '#campaignDock [data-dock="company"]';
  const JOURNAL = '#campaignDock [data-dock="journal"]';

  /** What there is to say on this screen now, each once: [{ id, title, text, control?, spot?, hints? }]. `hints`: the older hints it stands for. @param {Campaign} c @param {string} mode */
  function cards(c = camp(), mode = CL.game.mode) {
    if (!on(c)) return [];
    const out = [];
    const add = (id, title, text, more = {}) => text && !done(c, id) && out.push({ id, title, text, ...more });
    if (mode === 'contracts' && !done(c, 'board')) add('board', 'Your first job', boardText(c), { control: '#contractsScreen .contractCard.suits button:not(:disabled)', hints: ['contracts'] });
    if (mode === 'encounter' && !done(c, 'choice')) {
      const e = CL.parties.current(c);
      if (e?.hostile && !e.tutorial) add('choice', 'Fight, or leave it to others', choiceText(c, e));
    }
    if (mode !== 'map') return out;
    const hurt = c.roster.filter((s) => s.woundedUntil !== null).length;
    if (hurt) add('wound', 'Wounded', `${hurt === 1 ? 'One of your soldiers is hurt' : `${hurt} of your soldiers are hurt`}. They miss fights for about two days. A town is the safest place to heal. Company shows them.`, { control: COMPANY, hints: ['wounded'] });
    if (wages?.c === c) {
      const next = CL.party.dayNumber(c.nextWagesDay);
      add('wages', 'The first wages', wages.paid < wages.owed
        ? `You owed ${CL.count(wages.owed, 'crown')} and paid ${wages.paid}. Unpaid soldiers lose heart and may leave. The next wages are due on day ${next}.`
        : `You paid your soldiers ${CL.count(wages.owed, 'crown')}. Wages fall every ${CL.upkeep.WAGE_INTERVAL} days, next on day ${next}. The Journal shows what you owe.`, { control: JOURNAL });
    }
    if (CL.upkeep.foodDays(c) < LOW_FOOD) add('hunger', 'Low on food', 'Less than two days of food is left. Hungry soldiers lose heart. Towns and villages sell it. The Journal says how long it lasts.', { control: JOURNAL, hints: ['lowFood'] });
    if (!done(c, 'messenger') && delivered(c)) {
      const e = messenger(c);
      if (e) add('messenger', 'A messenger passes', `${e.text} The world goes on without you.`, { spot: spot(e.place) });
    }
    return out;
  }

  const delivered = (c) => CL.story.questStatus(c, 'q1') === 'done';

  /** Land that truly changed hands near you lately, by the news's own record; never yours. */
  function messenger(c) {
    const me = c.character?.name;
    return [...(c.news?.events || [])].reverse().find((e) => LAND.includes(e.kind) && e.text && place(e.place) && c.day - e.day <= FRESH && far(c, place(e.place)) <= NEAR
      && !(me && e.text.includes(me)) && e.text.split(/\s+/).length <= 19) || null;
  }

  /** The lesson in command for a fight you lead yourself: one order from the overview (js/tips.js steps), or null. */
  function lesson(enc, c = camp()) {
    if (!on(c) || done(c, 'command') || enc.practice || enc.duel || enc.drill || enc.lesson) return null;
    return { steps: ['command'], wait: false, shown: {}, done: {}, passed: {}, given: {}, title: 'Command' };
  }

  // ---- What you could become ----

  const RUNGS = {
    captain: ['Captain', 'You lead a free company and serve who you please.'],
    vassal: ['Vassal', 'You are sworn to a crown, ride to its wars, and may be granted land.'],
    lord: ['Lord', 'You hold a village, a fort or a town. It pays you, and needs you.'],
    ruler: ['Ruler', 'You wear a crown of your own. Lords swear to you.'],
  };

  /** The crown nearest to taking your oath: the one you serve, else the one you served most, or that thinks best of you, your own first. */
  function crownFor(c) {
    const serves = CL.allegiance.serves(c);
    if (serves) return serves;
    const mine = CL.story.castOf(c)?.crown;
    const days = (f) => CL.allegiance.mercenaryDays(c, f);
    return R().realms(c).map((f) => f.id).sort((a, b) => days(b) - days(a) || R().score(c, b) - R().score(c, a) || Number(b === mine) - Number(a === mine))[0];
  }

  /** What the next rung takes, from the rules themselves: { lines: [{ text, done }], where: spot | null, here, after }. @param {Campaign} c */
  function needs(c) {
    const of = (text, have, need) => ({ text: `${text}: ${Math.floor(have)} of ${need}`, done: have >= need });
    const V = CL.allegiance.RULES.vassal;
    const stage = CL.tips.stage(c);
    const a = CL.allegiance.state(c);
    if (stage === 'captain') {
      const f = crownFor(c);
      const name = R().faction(f, c)?.name || 'crown';
      const favour = CL.story.state(c).flags.q4_side === f;
      return {
        lines: [
          of(`Standing with the ${name}`, R().score(c, f), R().REP.friendlyAbove + 1),
          of('Renown', c.renown, V.renown),
          favour ? { text: 'You have their favour from the story', done: true } : of('Days served as their mercenary', CL.allegiance.mercenaryDays(c, f), V.serviceDays),
        ],
        after: `Then swear fealty at ${place(court(f, c)).name}. You take service there too.`,
        here: 'You take service and swear fealty here, at the court.',
        where: spot(court(f, c)),
      };
    }
    if (stage === 'vassal') {
      const F = CL.fiefs.RULES;
      return {
        lines: [of('For a village, days of service', a.serviceDays, F.longService), of('For a fort, days of service', a.serviceDays, F.fort.serviceDays), of('For a fort, renown', c.renown, F.fort.renown)],
        after: 'Then your liege may grant you land, when there is some to give.',
        here: 'Your liege’s court. Land is granted from here.',
        where: spot(court(a.realm, c)),
      };
    }
    if (stage === 'lord') {
      const F = CL.founding.RULES;
      const mine = R().fiefsOf(R().PLAYER, c);
      const seat = mine.find((sid) => place(sid).type !== 'village' && !R().isCapital(sid) && !R().locked(c, sid));
      return {
        lines: [{ text: 'A fort of your own to rule from', done: Boolean(seat) }, of('Renown', c.renown, F.renown), of('Soldiers', c.roster.length, F.soldiers), { text: 'The story’s quarrel settled', done: Boolean(CL.story.state(c).flags.ending) }],
        after: seat ? `Then declare your realm at ${place(seat).name}.` : 'Then declare your realm there.',
        here: seat ? 'You could declare your realm here.' : 'Your land.',
        where: spot(seat || mine[0]),
      };
    }
    return { lines: [], after: 'There is no higher rung. Keep your crown.', here: '', where: null };
  }

  /** The four rungs, lowest first: [{ id, name, text, state: 'done' | 'now' | 'next' | 'later' }]. */
  function rungs(c = camp()) {
    const at = CL.tips.STAGES.indexOf(CL.tips.stage(c));
    return CL.tips.STAGES.map((id, i) => ({ id, name: id === 'lord' && c.character?.gender === 'woman' ? 'Lady' : RUNGS[id][0], text: RUNGS[id][1], state: i < at ? 'done' : i === at ? 'now' : i === at + 1 ? 'next' : 'later' }));
  }

  // ---- Your road ----

  const nearest = (c, list) => list.sort((a, b) => far(c, a) - far(c, b) || a.id.localeCompare(b.id))[0];
  const places = () => Object.values(CL.content.table('settlements'));

  /** The tournament you could be at first: { host, open, from, until }, or null. */
  function nextLists(c) {
    const T = CL.tourney.state(c);
    const pace = Math.max(1e-6, CL.world.speedOf(null, c) * 24);
    const list = Object.entries(T.hosts).filter(([sid]) => place(sid)).map(([host, h]) => {
      const o = T.open.find((x) => x.host === host);
      const ride = far(c, place(host)) / pace;
      const open = Boolean(o) && c.day + ride < o.until;
      return { host, open, from: h.next, until: o?.until ?? null, wait: open ? ride : Math.max(ride, h.next - c.day) };
    });
    return list.sort((a, b) => a.wait - b.wait || a.host.localeCompare(b.host))[0] || null;
  }

  const TITLES = { story: 'Follow the letter', work: 'Work for hire', lord: 'Serve a crown', lists: 'Fight in a tournament' };
  /** Where the letter's story goes on: its own mark, else the next person's town. */
  const storySpot = (c) => CL.story.marks(c, false)[0] || spot(CL.story.castOf(c).rival_town);

  /** The four roads, each a place: [{ id, title, text, spot }]. @param {Campaign} c */
  function roads(c = camp()) {
    const mark = CL.story.marks(c, false)[0];
    const q = CL.story.currentQuest(c);
    const caravan = CL.story.person('caravan', c)?.name;
    const story = storySpot(c);
    const works = places().filter((s) => CL.contracts.offersContracts(s.id) && CL.rights.may(c, 'player', 'contract', s.id).ok);
    const work = nearest(c, works.filter((s) => s.id !== c.world.location)) || place(CL.story.castOf(c).home);
    const seats = R().realms(c).map((f) => place(court(f.id, c)));
    const lord = nearest(c, seats.filter((s) => CL.rights.may(c, 'player', 'serve', s.id).ok)) || nearest(c, seats) || place(CL.story.castOf(c).home);
    const serves = CL.allegiance.serves(c);
    const liege = serves && place(court(serves, c));
    const lists = nextLists(c);
    return [
      { id: 'story', title: TITLES.story, text: q && mark ? q.objective : `${caravan || 'The caravan master'}, in ${story.name}, knows more of the charter.`, spot: story },
      { id: 'work', title: TITLES.work, text: `The nearest ${works.some((s) => s.id === c.world.location) ? 'other ' : ''}board is in ${work.name}. Jobs bring crowns and renown.`, spot: spot(work.id) },
      { id: 'lord', title: TITLES.lord, text: liege ? `You serve the ${R().faction(serves, c).name}. Their court is in ${liege.name}.` : `${lord.name} hires companies by the month, paid every week.`, spot: spot((liege || lord).id) },
      { id: 'lists', title: TITLES.lists, text: !lists ? 'None is announced.' : lists.open ? `${place(lists.host).name} takes entries until day ${CL.party.dayNumber(lists.until)}.` : `The next is in ${place(lists.host).name}, from day ${CL.party.dayNumber(lists.from)}.`, spot: spot(lists?.host || work.id) },
    ];
  }

  /** The road marked on the map: { id, title, spot }, or null. The story's mark goes on with the story; the others stay where they were put. */
  function road(c = camp()) {
    const { road: id, at } = guide(c);
    if (id === 'story') return { id, title: TITLES.story, spot: storySpot(c) };
    return ROADS.includes(id) && place(at) ? { id, title: TITLES[id], spot: spot(at) } : null;
  }

  /** Mark a road (null: none). The first choice, once a job is paid, ends the guide. Returns true when it did. */
  function choose(c, id) {
    const last = on(c) && paid(c) && Boolean(id);
    const g = CL.story.state(c).guide;
    if (id) Object.assign(g, { road: id, at: roads(c).find((r) => r.id === id).spot.id });
    else {
      delete g.road;
      delete g.at;
    }
    if (last) CL.story.lessonDone(c, 'road');
    CL.diag.log('info', 'Road marked', { road: id, guideEnds: last });
    return last;
  }

  /** From the story's events: you are where the mark led. */
  function heard(c, name, payload = {}) {
    if (name === 'enter' && guide(c).road && road(c)?.spot.id === payload.settlement) choose(c, null);
  }

  // ---- The list ----

  /** "Your first week", or null: { title, n, of, steps: [{ id, text, where, state, show }] }, as the first day's. @param {Campaign} c */
  function steps(c = camp()) {
    if (!on(c) || !(paid(c) || c.contract || (delivered(c) && !CL.firstDay.on(c)))) return null;
    const k = c.contract;
    const sid = c.world?.location;
    const home = CL.story.spotOf('@home', c)?.name;
    const job = !k ? `Towns post jobs. ${home} does.` : k.status === 'done' ? `Done. Collect your pay in ${place(k.payAt || k.giver).name}.` : `You have one: ${CL.contracts.summary(c)}.`;
    const row = (id, text, over, where, show) => ({ id, text, where, state: over ? 'done' : 'open', show: !over && show });
    const list = [
      row('paid', 'Do a job and be paid', paid(c), job, Boolean(k) || Boolean(sid && CL.contracts.offersContracts(sid) && CL.rights.may(c, 'player', 'contract', sid).ok)),
      row('command', 'Give an order from the overview', done(c, 'command'), 'In the next fight you lead.', false),
      row('become', 'See what you could become', done(c, 'become'), 'The Journal has the page.', true),
      { ...row('road', 'Choose your road', false, 'After your first job.', paid(c)), state: paid(c) ? 'open' : 'later' },
    ];
    return { title: 'Your first week', n: list.filter((s) => s.state === 'done').length, of: list.length, steps: list };
  }

  /** Where the job in hand leads: a spot. */
  function jobSpot(c) {
    const k = c.contract;
    if (!k) return null;
    if (k.status === 'done') return spot(k.payAt || k.giver);
    return k.to ? spot(k.to) : { id: 'job', x: k.x, y: k.y, name: 'The band' };
  }

  /** The list opens by itself once, the first job paid. */
  const opens = (c = camp()) => on(c) && paid(c) && !done(c, 'week');

  CL.firstWeek = { SUITS, ROADS, LAND, IDS: ['board', 'choice', 'command', 'wound', 'wages', 'hunger', 'messenger', 'week', 'become', 'road'], on, suit, suits, fits, boardText, choiceText, cards, lesson, messenger, needs, rungs, roads, road, choose, heard, steps, jobSpot, opens };
})(typeof window !== 'undefined' ? window : globalThis);
