// @ts-check
/* Crownless: the first day in town (P17-09), chapter 2 of the guided opening (docs/PHASE-17-PLAN.md §4).
 *
 * After the rescue the guide goes on, for a player who has it (`c.story.guide.level` 'full'):
 *   the road   the first friendly and the first hostile party in sight are pointed out, once each, with
 *              what they are and how strong; then the map's speed button (js/tips.js shows them, and the
 *              ride waits). The map's speed is never changed for the player (D-P17l).
 *   the list   "Before you ride on": the letter, then four things in any order: food for five days,
 *              something better to wear, a soldier, a job. Each can be shown (`ask`), never done for you,
 *              and is ticked by the thing itself wherever it is done.
 * Nothing is locked and nothing is paid (D-P17g). The list ends when all is done, when the guide is left,
 * or a week after the letter is delivered; js/first-week.js takes it on (P17-10).
 * What is done is kept with the guide's other steps, in `c.story.guide.done`. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const FOOD_DAYS = 5;
  const WEEK = 7; // days the list stays after the letter
  const TOWN = ['food', 'wear', 'hire', 'job'];
  const ROAD = ['friend', 'foe', 'pace'];
  const QUEST = 'q1'; // the letter
  const STRONGER = 0.45; // P17-12's words: below 'even', they are the stronger
  const WEAKER = 0.6; // from 'likely' on, you are

  const camp = () => CL.campaign;
  const say = (text, c) => CL.story.format(text, c);
  const done = (c, id) => CL.story.state(c).guide?.done.includes(id) || false;
  const settlement = (id) => CL.content.table('settlements')[id];

  /** Is the second chapter on: the guide with you, the rescue behind you, and the list not over? @param {Campaign} c */
  function on(c = camp()) {
    if (!c?.story || CL.story.guideLevel(c) !== 'full' || CL.story.openingOn(c)) return false;
    const r = CL.story.state(c).quests[QUEST];
    if (!r || !['active', 'done'].includes(r.status)) return false;
    return r.status === 'active' || (c.day <= (r.endedDay ?? c.day) + WEEK && !TOWN.every((id) => over(c, id)));
  }

  /** Has the letter been delivered? */
  const delivered = (c) => CL.story.questStatus(c, QUEST) === 'done';

  /** Is this one done? What you hold counts too, however it came to you. */
  function over(c, id) {
    if (id === 'letter') return delivered(c);
    if (done(c, id)) return true;
    if (id === 'food') return CL.upkeep.foodDays(c) >= FOOD_DAYS;
    if (id === 'job') return Boolean(c.contract) || (c.contractsDone || 0) > 0;
    return false;
  }

  /** What five days' food still costs here. */
  const foodCost = (c) => (over(c, 'food') ? 0 : Math.ceil(Math.max(0, FOOD_DAYS - CL.upkeep.foodDays(c)) * CL.upkeep.dailyRations(c) * CL.upkeep.rationPrice(c)));

  /**
   * Can your purse take one more on here: his price, the food you still need, and a week's wages for all?
   * { ok, short } (crowns missing), or null where nobody can be hired.
   */
  function purse(c) {
    const offers = CL.party.troopsOffered().filter((id) => CL.content.troop(id));
    if (!c.world?.location || !offers.length) return null;
    const least = Math.min(...offers.map((id) => CL.party.recruitPrice(id) + CL.content.troop(id).wage));
    const short = Math.ceil(least + foodCost(c) + CL.upkeep.weeklyWages(c) - c.gold);
    return { ok: short <= 0, short: Math.max(0, short) };
  }

  const WORDS = {
    letter: ['Take the letter to {cast:recipient.short}', '{Cast:recipient.short} is in {cast:home}. A gold ring marks the town on the map.'],
    food: [`Buy food for ${FOOD_DAYS} days`, 'Towns sell food. {Cast:home} does.'],
    wear: ['Wear something better', 'Look in your pack, or in a town’s market.'],
    hire: ['Hire a soldier', 'Towns have men for hire. {Cast:home} does.'],
    job: ['Take a job', 'Towns post jobs. {Cast:home} does.'],
  };
  const SERVICE = { food: 'trade', hire: 'recruit', job: 'contracts' };

  /**
   * The list, or null: { title, n, of, any: true, steps: [{ id, text, where, state: 'done' | 'open' | 'later', show }] }.
   * `n` are done; `show`: *Show me* leads somewhere from here; 'later': the purse is not up to it yet. @param {Campaign} c
   */
  function steps(c = camp()) {
    if (!on(c)) return null;
    const list = ['letter', ...TOWN].map((id) => {
      const did = over(c, id);
      const money = id === 'hire' && !did ? purse(c) : null;
      const later = Boolean(money && !money.ok);
      const [text, where] = WORDS[id].map((t) => say(t, c));
      return {
        id, text, point: id === 'letter' ? '@home' : null, show: !did && !later && reach(c, id), state: did ? 'done' : later ? 'later' : 'open',
        where: later && money ? `Later: with ${CL.count(money.short, 'crown')} more you could also feed and pay him for a week.` : (!did && stop(c, id)) || where,
      };
    });
    return { title: 'Before you ride on', any: true, n: list.filter((s) => s.state === 'done').length, of: list.length, steps: list };
  }

  /** Sold, offered or posted here, but not to you now: why, in a few words. Null when it can be done. */
  function stop(c, id) {
    const sid = c.world?.location;
    if (!sid || !settlement(sid)?.services.includes(SERVICE[id])) return null;
    if (id === 'food') return c.gold < foodFor(c, 3) ? `Later: 3 days’ food costs ${CL.count(foodFor(c, 3), 'crown')} here.` : null;
    const may = CL.rights.may(c, 'player', id === 'hire' ? 'recruit' : 'contract', sid);
    if (!may.ok) return may.reason || 'Not here: they are your enemies.';
    const why = id === 'hire' ? CL.troopTree.hireStop(c, sid, CL.party.troopsOffered()) : null;
    return why ? `${why.title}. ${why.text}`.trim() : null;
  }

  const foodFor = (c, days) => CL.upkeep.dailyRations(c) * days * CL.upkeep.rationPrice(c);

  /** Can *Show me* lead to it from where you are? */
  function reach(c, id) {
    const s = settlement(c.world?.location);
    if (!s) return id === 'letter';
    if (id === 'letter') return s.id !== CL.story.spotOf('@home', c)?.id || Boolean(CL.story.person('recipient', c));
    if (id === 'wear') return Boolean(better(c));
    return s.services.includes(SERVICE[id]) && !stop(c, id);
  }

  /** Something better to put on: the best in your pack, else the cheapest this place sells that leaves food and a week's wages paid. { id, own } or null. */
  function better(c) {
    const good = (ids) => ids.map((id) => ({ id, v: CL.gear.verdict(c, id) })).filter((x) => x.v?.word === 'Better').sort((a, b) => b.v.by - a.v.by || CL.content.item(a.id).value - CL.content.item(b.id).value);
    const own = good(Object.keys(c.inventory || {}))[0];
    if (own) return { id: own.id, own: true };
    const sid = c.world?.location;
    if (!sid || !CL.trade.hasMarket(sid)) return null;
    const spare = c.gold - foodCost(c) - CL.upkeep.weeklyWages(c);
    const price = (x) => CL.trade.gearBuyPrice(c, x.id);
    const buy = good(CL.trade.gearStock(sid)).filter((x) => price(x) <= spare).sort((a, b) => price(a) - price(b))[0];
    return buy ? { id: buy.id, own: false } : null;
  }

  /** *Show me*: the page to open, what to point at and what to say there: { page | screen, control, text }, or null. It never does the thing. */
  function ask(c, id) {
    if (id === 'food') {
      const d = CL.upkeep.foodDays(c);
      const few = d + 3 >= FOOD_DAYS || c.gold < foodFor(c, 7);
      return { page: 'provisions', control: few ? '#buyFoodA' : '#buyFoodB', text: `You have food for ${d.toFixed(1)} days. This makes it ${(d + (few ? 3 : 7)).toFixed(1)}. A company that runs out loses heart.` };
    }
    if (id === 'hire') return { page: 'recruit', control: '#prep .hireCard:not(.hidden) button[data-troop]:not(:disabled)', text: 'Each card says what he is good at, his price now and his wage every week.' };
    const suits = id === 'job' && CL.firstWeek.boardText(c); // P17-10: the one that suits you
    if (suits) return { screen: 'contracts', control: '#contractsScreen .contractCard.suits button:not(:disabled)', text: suits };
    if (id === 'job') return { screen: 'contracts', control: '#contractsScreen .contractCard .row button:not(:disabled)', text: 'Each job says how far, how long, what it pays and your chances. You can hold one at a time.' };
    const b = id === 'wear' ? better(c) : null;
    if (!b) return null;
    const name = CL.content.item(b.id).name;
    return b.own
      ? { screen: 'character', control: `#sheetPack li[data-item="${b.id}"] button`, text: `${name} is better than what you wear there. Put it on here.` }
      : { screen: 'trade', control: `#tradeArmoury li[data-item="${b.id}"] button`, text: `${name} is better than what you wear, and you can pay for it. Buy it, then put it on.` };
  }

  /** Something was done: tick it, if the guide is with you. The road's and the town's steps alike. @param {Campaign} c @param {string} id */
  function note(c, id) {
    if (!c?.story || CL.story.guideLevel(c) !== 'full' || done(c, id)) return;
    if (id !== 'wear' && CL.story.openingOn(c)) return; // the robbers' piece counts; the village's volunteers do not
    if (id === 'food' && !over(c, 'food')) return;
    CL.story.lessonDone(c, id);
    CL.tips?.told?.(id);
  }

  /** From the story's events (js/story.js emit). */
  function heard(c, name) {
    if (name === 'recruit') note(c, 'hire');
    if (name === 'enter') note(c, 'food');
  }

  // ---- The road ----

  /** What there is to point out on the map now: [{ id, text, spot | control }], or null. @param {Campaign} c */
  function sighting(c = camp()) {
    if (!on(c) || ROAD.every((id) => done(c, id)) || c.world.location) return null;
    const out = [];
    const view = CL.sight.view(c);
    const { mapDist } = CL.world;
    const near = (p) => mapDist(p.x, p.y, c.world.x, c.world.y);
    const parties = (c.parties || []).filter((p) => !p.questTag && !p.contractId && !p.escortTo && view.sees(p)).sort((a, b) => near(a) - near(b));
    const spot = (p, name) => ({ id: p.id, x: p.x, y: p.y, name });
    if (!done(c, 'friend')) {
      const p = parties.find((x) => CL.parties.friendly(c, x));
      if (p) {
        const name = CL.parties.nameOf(c, p);
        out.push({ id: 'friend', text: `${name}, ${CL.scout.about(CL.parties.troopCount(p))}. They are no enemies of yours: they will let you pass.`, spot: spot(p, name) });
      }
    }
    if (!done(c, 'foe')) {
      const hit = parties.map((p) => ({ p, m: CL.parties.measure(c, p) })).find((x) => x.m);
      if (hit?.m) {
        const { name, about, odds } = hit.m;
        const how = odds < STRONGER ? 'stronger than you' : odds < WEAKER ? 'about as strong as you' : 'weaker than you';
        out.push({ id: 'foe', text: `${name}, ${about}. Enemies, and ${how}. You may ride around them. Tap a band to see your chances.`, spot: spot(hit.p, name) });
      }
    }
    if (!done(c, 'pace')) out.push({ id: 'pace', text: 'This button sets how fast time runs on the map. It stays as you leave it.', control: '#speedBtn' });
    return out.length ? out : null;
  }

  /** The speed button is still to be pointed out on the road. */
  const paceWaits = (c = camp()) => on(c) && !done(c, 'pace');

  // ---- P17-11: First steps, to read again in the Journal ----

  const YARD = 'Any large town with a practice yard has the drill.';
  /** What a captain should know, for everyone and at any time: [{ id, title, text, show, where }]; `show`: *Show me* leads somewhere from here. @param {Campaign} c */
  function basics(c = camp()) {
    const at = (id) => reach(c, id);
    const why = (id) => stop(c, id) || say(WORDS[id][1], c);
    const yard = Boolean(c.world?.location && CL.training.yard(c));
    return [
      { id: 'drill', title: 'Fight', text: 'Walk, strike, guard, and send your men. The drill takes a minute and hurts nobody.', show: yard, where: YARD },
      { id: 'overview', title: 'Command', text: 'In a wide field, the map button or M shows it all. The fight stops while you give orders.', show: false, where: 'In a fight.' },
      { id: 'choice', title: 'Choose your fights', text: 'Tap a band to see your chances. Fight it yourself, or let your captain-at-arms do it, or ride around.', show: false, where: 'On the map.' },
      { id: 'food', title: 'Food', text: 'Your company eats every day. Keep five days of food: hungry soldiers lose heart and leave.', show: at('food'), where: why('food') },
      { id: 'wear', title: 'Gear', text: 'Wear the best you have. Each piece says if it is better than what you wear.', show: at('wear'), where: why('wear') },
      { id: 'hire', title: 'Soldiers', text: 'Hire men you can feed and pay. Wages fall every seven days.', show: at('hire'), where: why('hire') },
      { id: 'job', title: 'Work', text: 'Jobs pay crowns and renown. Read the distance, the days and your chances first.', show: at('job') && !c.contract, where: c.contract ? 'You have a job in hand.' : why('job') },
      { id: 'pace', title: 'Time', text: 'You set how fast time runs on the map. Wait lets hours or days pass.', show: !c.world?.location, where: 'On the map.' },
      { id: 'become', title: 'What you could become', text: 'A captain can become a vassal, a lord, and a ruler.', show: true, where: '' },
    ];
  }

  CL.firstDay = { FOOD_DAYS, WEEK, TOWN, ROAD, IDS: [...ROAD, ...TOWN, 'list'], on, delivered, over, purse, steps, basics, better, ask, note, heard, sighting, paceWaits };
})(typeof window !== 'undefined' ? window : globalThis);
