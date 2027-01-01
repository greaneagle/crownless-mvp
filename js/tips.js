/* Crownless first-time tips (Gate E tutorial; content in data/help.js). The first time a screen or
 * situation comes up, a short card explains it once — per device, so a second campaign on the same
 * phone isn't lectured again. Tips can be turned off or shown again from Settings. The first battle
 * waits while its controls card is read. The rescue (q0, P13-04) is the playable tutorial.
 * P17-11: a hint is never about something the guide has taught in this campaign, or is still there to teach
 * (`taught`), nor about something you cannot do yet (`when`). One setting, Guide and hints: All; Few (money,
 * food and danger: `few`, and FEW of the guide's own cards); Off (no card comes by itself; the lists and the
 * Journal stay). "Show hints again" forgets what was seen.
 * P17-02: one thing at a time, and never in the way. A story guide's card and a fight's step wait until
 * the thing is done (a new stage; a blow landed); Not now passes them. The guide comes first, then the
 * hints, money, food and danger before the rest, the longest waiting first; a hint about a passing moment that waited too long is dropped. Nothing
 * is shown whose control is not on the screen (CL.ui.canPoint, a tip's `needs`). In battle a tip is one
 * line (`short`); where any of them goes is js/ui.js placeTip.
 * How to Play opens at your stage (`stage`: captain, vassal, lord or ruler).
 * Seen tips live in their own storage key, like the settings, never in the save. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const SEEN_KEY = 'crownless_tips_seen';
  const CHECK_EVERY = 1000; // ms between checks of the situation tips on the map
  const LATE = 8000; // ms a hint about a passing moment may wait its turn
  const HELP_AFTER = 20_000; // ms before a step still waiting adds its line of help

  const tips = () => Object.values(CL.content.table('tips'));
  let seen = null;
  let showing = null;
  let lastCheck = 0;
  let waiting = new Map(); // P17-02: the hints due while another card shows: id → when each began to wait

  function loadSeen() {
    if (seen) return seen;
    try {
      const list = JSON.parse(root.localStorage.getItem(SEEN_KEY) || '[]');
      seen = new Set(Array.isArray(list) ? list.filter((x) => typeof x === 'string') : []);
    } catch {
      seen = new Set();
    }
    return seen;
  }

  function markSeen(id) {
    loadSeen().add(id);
    try {
      root.localStorage.setItem(SEEN_KEY, JSON.stringify([...seen]));
    } catch {
      // storage blocked: the tip may show again next session, which is harmless
    }
  }

  // P13-05 (D-P13i): this device has played the opening once (beside the seen tips, never in the save).
  // P17-04: the skip is offered to everyone; a new game here then begins on Just the story.
  const OPENING_KEY = 'crownless_opening_done';
  function openingDone() {
    try {
      return root.localStorage.getItem(OPENING_KEY) === '1';
    } catch {
      return false;
    }
  }
  function markOpeningDone() {
    try {
      root.localStorage.setItem(OPENING_KEY, '1');
    } catch {
      // storage blocked: the next new game begins with the guide on, which is harmless
    }
  }

  /** Forget every seen tip (Settings → Show tips again). */
  function reset() {
    seen = new Set();
    try {
      root.localStorage.removeItem(SEEN_KEY);
    } catch {
      // nothing to forget
    }
    CL.diag.log('info', 'Tips reset');
  }

  /** P17-11: how much is said by itself: 'all', 'few' or 'off'. */
  const amount = () => CL.settings?.get('tips') || 'all';
  const FEW = ['foe', 'board', 'choice', 'wound', 'wages', 'hunger']; // of the guide's cards after the rescue
  /** The guide's cards after the rescue that the setting lets through. */
  const allowed = (list) => (amount() === 'all' ? list || [] : amount() === 'few' ? (list || []).filter((x) => FEW.includes(x.id)) : []);

  /** Is the guide still there to teach: the rescue, the first day or the first week? */
  const guiding = (c) => CL.story.guideLevel(c) === 'full' && (CL.story.openingOn(c) || CL.firstDay.on(c) || CL.firstWeek.on(c));
  /** Has the guide taught what this hint says, or is it about to? */
  const taught = (t, c) => Boolean(t.taught) && (guiding(c) || t.taught.some((id) => CL.story.state(c).guide?.done.includes(id)));

  const living = (list) => (list || []).filter((u) => u.alive);
  const apart = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // Situations a tip can wait for.
  const WHEN = {
    // P17-09: with the guide on, the road's own card says it, shorter.
    originDone: (c) => !CL.firstDay?.paceWaits(c) && (Boolean(CL.story.state(c).flags.origin_done) || (c.contractsDone || 0) > 0),
    lowFood: (c) => c.roster.length > 0 && CL.upkeep.foodDays(c) < 2 && !CL.story.openingOn(c), // P13-06: the giver feeds the company until the handoff
    points: (c) => Boolean(c.character?.skillPoints || c.character?.attributePoints),
    wounded: () => CL.party.woundedSoldiers().length > 0,
    captured: () => Boolean(CL.game.result?.captured), // P17-01: only when someone took you (js/party.js), not a lost bout, lesson or assault
    // W-05c: the party has left the story's home land, for a named region of the world that isn't
    // `home` (data/world_map.js regions).
    awayFromHome: (c) => {
      const r = CL.world.regionAt(c.world.x, c.world.y, c);
      return Boolean(r) && !r.home;
    },
    // In a settlement with no soldiers yet, where some are for hire and you can pay for one.
    canHire: (c) => c.roster.length === 0 && !CL.story.openingOn(c) && Boolean(CL.firstDay.purse(c)?.ok),
    payday: (c) => c.roster.length > 0 && !CL.story.openingOn(c) && c.nextWagesDay - c.day < 1.5,
    foeInSight: (c) => {
      if (c.world.location || CL.story.openingOn(c)) return false;
      const view = CL.sight.view(c);
      return (c.parties || []).some((p) => !p.questTag && !p.contractId && view.sees(p) && CL.parties.measure(c, p));
    },
    mayChoose: (c) => {
      const e = CL.parties.current(c);
      return Boolean(e?.hostile && !e.tutorial);
    },
    mayWork: (c) => !c.contract && CL.contracts.offersAt(c, c.world?.location).length > 0,
    onTheirOwn: (c) => !CL.story.openingOn(c),
    // A day on the road: time to say the game saves itself.
    secondDay: (c) => c.day >= 1,
    // P10-07: deeper hints. You are summoned to ride with your realm's army.
    summoned: (c) => Boolean(c.armyCall),
    // The Realms screen's Lords tab (houses and marriage) is open.
    lordsTab: () => ['lords', 'people'].includes(CL.game.realmTab),
    // P8-04: at a kingdom's capital, where you may take service now.
    mayServe: (c) => {
      const sid = c.world?.location;
      const f = sid ? CL.realm.owner(sid, c) : null;
      return Boolean(f) && CL.realm.isRealm(f) && CL.realm.capitalOf(f) === sid && !CL.allegiance.serves(c) && CL.rights.may(c, 'player', 'serve', sid).ok;
    },
    // P8-07: a lord's petition is waiting for your answer.
    petition: (c) => Boolean(CL.nobles?.petition(c)) && ['lords', 'people'].includes(CL.game.realmTab), // P17-28: where it is answered
    // P9-03: the Your realm tab is open, and you rule.
    ruleTab: (c) => CL.game.realmTab === 'rule' && stage(c) === 'ruler',
    // P17-11: what the guide's fights teach, for who fights without it.
    facingFoes: () => living(CL.game.enemies).some((e) => apart(e, CL.game.hero) < STEP_FRONT),
    menToLead: () => living(CL.game.allies).some((a) => !a.companion && !a.outside) && living(CL.game.enemies).some((e) => apart(e, CL.game.hero) < STEP_FRONT),
    blocked: () => CL.game.report?.hero.blocks > 0 && CL.settings.get('timedParry') !== false && CL.tuning?.get('parry.on') !== false,
    wideField: () => CL.camera.scrolls(CL.game) && !CL.game.overview && living(CL.game.allies).some((a) => !a.companion && !a.outside),
    // P11-05: the hero swung at nothing; the hero broke a shield's guard.
    whiff: () => Boolean(CL.game.whiffed),
    bowInHand: () => Boolean(CL.game.hero?.ranged), // P11-07
    shieldPressure: () => Boolean(CL.game.brokeGuard),
    // P11-09: a second weapon to bring to hand; riders on the field (yours, the enemy's, or you).
    secondWeapon: () => Boolean(CL.game.loadout?.can),
    riders: () => Boolean(CL.game.hero?.mounted || CL.game.enemies?.some((e) => e.alive && CL.units.mounted(e))),
  };

  /** P17-02: hints about a passing moment, and how each is forgotten when it has waited too long. */
  const MOMENTS = {
    whiff: () => (CL.game.whiffed = false),
    shieldPressure: () => (CL.game.brokeGuard = false),
  };

  /** Is the player on a touch screen? By the last thing used (js/input.js), else by the device. */
  function touchy() {
    const last = CL.input?.lastUsed?.();
    if (last) return last === 'touch';
    try {
      return Boolean(root.matchMedia?.('(pointer: coarse)').matches);
    } catch {
      return false;
    }
  }

  const CLICK = { '': '', s: 's', ping: 'ing', ped: 'ed' };
  /** Written for a finger ("tap it"): a mouse clicks. P17-15: the one helper for hints, help, titles and buttons. */
  const say = (raw, text = CL.keys.fill(raw)) => (touchy() ? text : text.replace(/\b([Tt])ap(s|ping|ped|)\b/g, (_, t, end) => (t === 'T' ? 'Click' : 'click') + CLICK[end]));

  /** The text for this device: touch phones get the touch wording, keyboards the key wording. */
  function textFor(t) {
    return CL.keys.fill(t.text || (touchy() ? t.textTouch : t.textKeys)); // P17-24: the player's own keys
  }

  /** P17-02: a battle tip's one line. */
  const shortFor = (t) => CL.keys.fill(t.short || (touchy() ? t.shortTouch : t.shortKeys)) || textFor(t);

  /**
   * Your stage, for How to Play (P10-07): a ruler of a realm, a lord holding land, a vassal sworn to a
   * crown, or a captain of a free company.
   */
  function stage(c = CL.campaign) {
    if (!c) return 'captain';
    if (Object.values(c.rulers || {}).includes(CL.realm.PLAYER)) return 'ruler';
    if (Object.values(c.holdings || {}).some((h) => h.holder === CL.realm.PLAYER)) return 'lord';
    if (CL.allegiance?.state(c).kind === 'vassal') return 'vassal';
    return 'captain';
  }

  /** Every unseen tip for this screen whose situation holds and whose controls are there, in the table's order. */
  function allDue(mode) {
    if (amount() === 'off' || !CL.campaign) return [];
    if (mode === 'map' && CL.story?.looks(CL.campaign)) return []; // P17-06: the witness speaks first on this ride
    loadSeen();
    return tips().filter((t) => t.on === mode && !seen.has(t.id) && (t.few || amount() === 'all') && !taught(t, CL.campaign) && (!t.when || WHEN[t.when]?.(CL.campaign))
      && (!t.needs || !CL.ui.onScreen || t.needs.every(CL.ui.onScreen)));
  }

  /** The next tip for this screen, or null: money, food and danger first, then the hint that has waited longest. */
  function due(mode) {
    const list = allDue(mode);
    const since = (t) => waiting.get(t.id) ?? Infinity;
    return list.find((t) => t.few) || list.reduce((a, t) => (a && since(a) <= since(t) ? a : t), null);
  }

  /** P17-02: who is waiting for the card to be free; a moment that has gone by is dropped, not told late. */
  function queue(mode, now) {
    const list = allDue(mode).filter((t) => t.id !== showing?.id);
    waiting = new Map(list.map((t) => [t.id, waiting.get(t.id) ?? now]));
    for (const [id, since] of waiting) {
      if (!MOMENTS[id] || now - since <= LATE) continue;
      MOMENTS[id]();
      waiting.delete(id);
    }
  }

  // P13-01: a story stage's guide card, on the screens where what it points at can be tapped. It lives in
  // the campaign (CL.story.guide), not with the seen tips. P17-11: with Guide and hints off it shows only when something is refused.
  const GUIDE_MODES = ['map', 'town', 'settlement'];

  // The screens where a guide's point can be tapped: a map place on the map, a person or a menu button in
  // the place, a HUD button on any of the three.
  const HUD_BUTTONS = ['#waitBtn'];
  function guideScreens(point) {
    if (!point || HUD_BUTTONS.includes(point)) return GUIDE_MODES;
    if (point[0] === '#') return CL.town.pointAt(point) ? ['settlement', 'town'] : ['settlement'];
    return CL.story.spotOf(point, CL.campaign) ? ['map'] : ['settlement', 'town'];
  }

  /** P17-02: the story guide, if it can be shown here: its thing is on this screen, and you are not on your way to it (a refusal, `asked`, stops the ride). */
  function guideHere(mode, asked = false) {
    if (!CL.campaign || !GUIDE_MODES.includes(mode)) return null;
    const g = CL.story?.guide(CL.campaign);
    if (mode === 'town' && CL.game.town?.comer && !asked) return null; // P17-06: the giver is on the way to you
    if (!g?.due || !guideScreens(g.point).includes(mode) || (mode === 'map' && CL.game.travel && !asked)) return null;
    return !CL.ui.canPoint || CL.ui.canPoint(g.point) ? g : null;
  }

  /** P17-05: a guide's words; on the green, the first of them say how to walk there. */
  function guideText(text, point) {
    const walk = CL.game.mode === 'town' && point === '@giver';
    return walk ? `${say(text)} ${touchy() ? 'Tap a person and you walk to them.' : `Click a person to walk to them, or use ${CL.keys.fill('{walk}')}.`}` : say(text);
  }

  /** What a guide's card adds when its step has waited a while: how its thing is marked. */
  function guideHelp(point) {
    if (!point) return '';
    if (point[0] !== '#' && CL.story.spotOf(point, CL.campaign)) return 'A gold ring marks it.';
    return CL.game.mode === 'town' ? 'A gold ring marks who it is.' : 'The button has a gold edge.';
  }

  /** Show the story guide's card if it is due here; it waits for its stage to end, or for Not now. Returns it, or null. */
  function guideCard(mode, asked = false) {
    if (amount() === 'off' && !asked) return null;
    const g = guideHere(mode, asked);
    if (!g) return null;
    showing = { id: `guide:${g.quest}`, story: true, title: g.title, raw: g.text, point: g.point, text: guideText(g.text, g.point), help2: guideHelp(g.point) };
    CL.ui.showTip?.(showing);
    CL.diag.log('info', 'Guide card shown', { quest: g.quest });
    return showing;
  }

  /** A refused action: the guide's card again, now, in place of any tip showing. */
  function cue() {
    if (showing && !showing.story) CL.ui.hideTip?.();
    if (!showing) guideCard(CL.game.mode, true);
  }

  /*
   * P13-03: the first fight's steps (a story band's `tutorial.steps`): short prompts naming the key on a
   * keyboard and the button on a phone. 'order' is two prompts in the guide's voice: Hold, then Charge.
   * P17-02: each stays until it is done, leaves when its moment passes (and comes back with it), and the
   * first time it shows the fight all but stops until you act on it (pace).
   */
  const STEP_TEXT = {
    move: { textKeys: 'Walk toward them: {walk}.', textTouch: 'Walk toward them with the stick on the left.', help2: 'Hold it until they are in reach.', control: '#joystick' },
    attack: { textKeys: 'One is in reach: strike with {k:attack} or the left mouse button.', textTouch: 'One is in reach: tap ATTACK to strike.', help2: 'Face him, and stand close.', control: '#attackBtn' },
    block: { textKeys: 'He winds up a blow: {hold:block} {k:block} or the right mouse button to block.', textTouch: 'He winds up a blow: {hold:block} BLOCK to raise your guard.', help2: 'Raise it before the blow lands.', control: '#blockBtn' },
    hold: { textKeys: 'Hold them together: press {k:hold}.', textTouch: 'Hold them together: ORDERS, then Hold.', help2: 'Your men stand where they are.', control: '#ordersBtn' },
    charge: { textKeys: 'Now send them in: press {k:charge}.', textTouch: 'Now send them in: ORDERS, then Charge.', help2: 'Your men go for the nearest foe.', control: '#ordersBtn' },
    // P17-10: later, one order from the overview (js/first-week.js lesson).
    overview: { textKeys: 'Look at the whole field: press {k:overview}. The fight stops while you look.', textTouch: 'Look at the whole field: tap MAP. The fight stops while you look.', help2: 'You can give orders from there.', control: '#mapBtn' },
    send: { textKeys: 'Click where your men should go. The buttons choose which men.', textTouch: 'Tap where your men should go. The buttons choose which men.', help2: 'They go there and hold.', control: null },
    back: { textKeys: 'Order given. Press {k:overview} to go back to the fight.', textTouch: 'Order given. Tap MAP to go back to the fight.', help2: 'They set off as you do.', control: '#mapBtn' },
  };
  const COMMAND = ['overview', 'send', 'back'];
  // P17-08: the drill's tasks (js/drill.js), in the witness's words. An order is two of them.
  const DRILL_TEXT = {
    walk: { textKeys: 'Walk to the post: click it, or use {walk}.', textTouch: 'Walk to the post: tap it, or use the stick on the left.', help2: 'It stands in the middle of the green.', control: '#joystick' },
    strike: { textKeys: 'Now a left click strikes, and so does {k:attack}. Hit the post. Watch your swing: a miss costs time.', textTouch: 'Hit it: tap ATTACK. Watch your swing: a miss costs time.', help2: 'Face it, and stand close.', control: '#attackBtn' },
    guard: { textKeys: 'I’ll swing slowly. {Hold:block} {k:block} or the right mouse button to raise your guard.', textTouch: 'I’ll swing slowly. {Hold:block} BLOCK to raise your guard.', help2: 'Face me, and keep it up.', control: '#blockBtn' },
    parry: { textKeys: 'Now lower it, and raise it just as my blow comes.', textTouch: 'Now let BLOCK go, and press it just as my blow comes.', help2: 'Watch my blade: it glints before I strike.', control: '#blockBtn' },
    call: { textKeys: 'Call your men to you: press {k:follow}.', textTouch: 'Call your men to you: ORDERS, then Follow.', help2: 'They come and walk with you.', control: '#ordersBtn' },
    send: { textKeys: 'Now send them in: press {k:charge}.', textTouch: 'Now send them in: ORDERS, then Charge.', help2: 'They go for the nearest foe.', control: '#ordersBtn' },
  };
  const STEPS = ['move', 'attack', 'block', 'order'];
  const STEP_NEAR = 150; // px: your men are with you
  const STEP_FRONT = 320; // px: the foe is in front of you
  const STEP_WALKED = 12; // px walked: moving is done
  const STEP_STAY = 1.5; // s a prompt stays at least, unless it is done or a blow is coming
  const SLOW = 0.08; // the fight's pace while a new step waits for you…
  const SLOW_FOR = 6; // …for so many real seconds at most

  /** Has the player done it? */
  function stepDone(g, s, k) {
    const mine = g.report?.hero || {};
    if (k === 'back') return Boolean(s.given.map) && !g.overview;
    if (COMMAND.includes(k)) return Boolean(s.given.map);
    if (k === 'move') return Math.hypot(g.hero.x - s.from.x, g.hero.y - s.from.y) >= STEP_WALKED;
    if (k === 'attack') return mine.landed > 0;
    if (k === 'block') return mine.blocks > 0;
    if (k === 'hold') return Object.keys(s.given).length > 0; // any order is the lesson
    return Boolean(s.given.charge || s.given.follow);
  }

  /** Is it useful now (what its words say is so)? */
  function stepHolds(g, s, k) {
    const h = g.hero;
    const foes = g.enemies.filter((e) => e.alive);
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    if (k === 'overview') { // once the lines have met, where there is an overview and someone to send
      s.met ||= CL.tactics.active(g) && foes.some((e) => [h, ...g.allies].some((a) => a.alive && d(a, e) < 60));
      return s.met && !g.overview && foes.length > 0 && g.allies.some((a) => a.alive && !a.companion && !a.outside);
    }
    if (COMMAND.includes(k)) return Boolean(g.overview);
    if (k === 'move') return true;
    if (k === 'block') return foes.some((e) => e.target === h && CL.units.swingPhase(e) === 'windup' && d(e, h) < (e.reach || 40) + 30);
    if (k === 'attack') return foes.some((e) => d(e, h) <= (h.reach || 40) + 10);
    if (s.wait) return k === 'charge' && Boolean(g.waiting); // P17-08: they hold already, and wait to be sent
    if (k === 'hold') return g.allies.some((a) => a.alive && d(a, h) < STEP_NEAR) && foes.some((e) => d(e, h) < STEP_FRONT);
    return Boolean(s.given.hold) && g.allies.some((a) => a.alive);
  }

  /** Is this one of the fight's lessons? */
  const lessonOf = (s, k) => s.steps.includes(COMMAND.includes(k) ? 'command' : k === 'hold' || k === 'charge' ? 'order' : k);
  /** P17-10: is the lesson in command on, its own words on the screen? */
  const commanding = (g) => Boolean(amount() !== 'off' && g.fightSteps && lessonOf(g.fightSteps, 'send') && !g.fightSteps.passed.send && !CL.story.state(CL.campaign).guide.done.includes('command'));

  /** The step to ask for now: the first of these still to do whose moment it is. */
  function stepDue(g, s) {
    if (!g.hero?.alive) return null;
    const want = (k) => lessonOf(s, k) && !s.done[k] && !s.passed[k];
    const able = (k) => !touchy() || !CL.ui.onScreen || !STEP_TEXT[k].control || CL.ui.onScreen(STEP_TEXT[k].control);
    return ['move', 'block', 'attack', 'hold', 'charge', ...COMMAND].find((k) => want(k) && stepHolds(g, s, k) && able(k)) || null;
  }

  /** The card or prompt goes, its step or stage not passed. */
  function clear() {
    if (CL.ui.hideTip) CL.ui.hideTip();
    if (showing) putAway();
  }

  /** P17-08: the drill's prompt, kept until its task is done or passed (null: none). */
  function prompt(k, title = '') {
    if (showing) clear();
    const t = DRILL_TEXT[k];
    if (!t) return;
    showing = { id: `drill:${k}`, step: true, key: k, title, tip: t, text: textFor(t), help2: t.help2, control: t.control };
    CL.ui.showTip?.(showing);
  }
  const prompted = () => (showing?.id.startsWith('drill:') ? showing.key : null);

  /** From the battle's frame: what the first fight asks for now. Returns the step newly shown, or null. */
  function steps(g = CL.game) {
    const s = g.fightSteps;
    if (!s || g.mode !== 'battle') return null;
    s.from ||= { x: g.hero.x, y: g.hero.y };
    for (const k of Object.keys(STEP_TEXT)) {
      if (s.done[k] || !lessonOf(s, k) || !stepDone(g, s, k)) continue;
      s.done[k] = true;
      CL.story.lessonDone?.(CL.campaign, k === 'hold' || k === 'charge' ? 'order' : COMMAND.includes(k) ? 'command' : k);
    }
    if (amount() === 'off') return null; // P17-11
    const cur = showing?.step ? showing.key : null;
    if (showing && !cur) return null; // another card
    const k = stepDue(g, s);
    if (k && k === cur) return null;
    if (cur && !s.done[cur] && k !== 'block' && !COMMAND.includes(cur) && g.t - s.at < STEP_STAY) return null; // long enough to read
    if (cur) clear();
    if (!k) return null;
    const first = !s.shown[k];
    s.shown[k] = true;
    s.at = g.t;
    s.slow = first ? { key: k, left: SLOW_FOR, swings: g.report?.hero.swings || 0, orders: Object.keys(s.given).length, x: g.hero.x, y: g.hero.y } : null;
    const t = STEP_TEXT[k];
    showing = { id: `step:${k}`, step: true, key: k, title: s.title, tip: t, text: textFor(t), help2: t.help2, control: t.control, ...(k === 'back' ? { ok: 'Got it' } : {}) };
    CL.ui.showTip?.(showing);
    if (first) CL.diag.log('info', 'Fight step shown', { step: k });
    return k;
  }

  /** Has the player begun what the new step asks for? */
  function acted(g, s, k) {
    if (k === 'move') return Math.hypot(g.hero.x - s.x, g.hero.y - s.y) > 1;
    if (k === 'attack') return (g.report?.hero.swings || 0) > s.swings;
    if (k === 'block') return Boolean(g.hero.guard);
    if (COMMAND.includes(k)) return Boolean(g.overview);
    return Object.keys(g.fightSteps.given).length > s.orders;
  }

  /**
   * P17-02: the time a battle's frame should run for: nearly none while a step shown for the first time
   * waits for the player to act on it or tap it away, and never for more than SLOW_FOR real seconds.
   */
  function pace(dt, g = CL.game) {
    const s = g.fightSteps?.slow;
    if (!s || g.mode !== 'battle' || g.paused) return dt;
    s.left -= dt;
    if (s.left > 0 && showing?.key === s.key && g.hero?.alive && !acted(g, s, s.key)) return dt * SLOW;
    g.fightSteps.slow = null;
    return dt;
  }

  // ---- P17-06: the ride's three places, pointed out by the witness (a stage's `look`) ----

  const LOOK_AFTER = 0.2; // of the way to the goal ridden before the first
  let looking = null; // { i, list, travel }: the ride waits while they are shown

  /** Each frame of a ride: is it time to look around? The company halts, and the first place is shown. */
  function lookAround(g = CL.game, now = null) {
    if (looking || g.mode !== 'map' || !g.travel || (showing && !showing.story) || !CL.campaign) return false;
    if (!CL.story.openingOn(CL.campaign)) return onTheRoad(g, now);
    const rt = CL.story.route?.(CL.campaign);
    const list = amount() !== 'off' && rt && CL.story.looks(CL.campaign);
    if (!list?.length) return false;
    const w = CL.campaign.world;
    const d = CL.world.mapDist;
    if (d(w.x, w.y, rt.from.x, rt.from.y) < LOOK_AFTER * d(rt.from.x, rt.from.y, rt.to.x, rt.to.y)) return false;
    if (showing) CL.ui.hideTip?.(); // the card that sent you here
    looking = { i: -1, list, travel: g.travel };
    g.travel = null;
    lookOn();
    return true;
  }

  const ROAD_EVERY = 250; // ms between looks for the first party to point out
  let roadAt = 0;
  /** P17-09: the first friend and the first foe in sight after the rescue, and the speed button, each once: the ride waits. */
  function onTheRoad(g, now, list = null) {
    if (now != null && now - roadAt < ROAD_EVERY) return false;
    roadAt = now ?? roadAt;
    if (!list) {
      list = allowed(CL.firstDay.sighting(CL.campaign));
      if (!list.length) list = allowed(CL.firstWeek.cards(CL.campaign, 'map'));
    }
    if (!list.length) return false;
    if (showing) CL.ui.hideTip?.();
    looking = { i: -1, list, travel: g.travel, road: true };
    g.travel = null;
    lookOn();
    return true;
  }

  /** P17-10: a place asked about (*Show on the map*): the view turns to it, ringed, with its words, until Go on. */
  const showPlace = (title, text, spot) => onTheRoad(CL.game, null, [{ id: 'place', title, text, spot }]);

  /** P17-10: a card of the first week, here and now: { id, title, text, control?, hints? }. On the map they are told as the road's are. */
  function weekCard(mode) {
    if (mode === 'map') return onTheRoad(CL.game, null, allowed(CL.firstWeek.cards(CL.campaign, 'map'))) ? showing : null;
    const w = allowed(CL.firstWeek.cards(CL.campaign, mode))[0];
    if (!w) return null;
    showing = { id: `week:${w.id}`, week: w.id, title: w.title, text: say(w.text), control: w.control || null, hints: w.hints, ok: 'Got it' };
    CL.ui.showTip?.(showing);
    CL.diag.log('info', 'First week', { card: w.id });
    return showing;
  }
  /** A card of the road or the week was read: never again, and the older hints that say the same rest too. */
  function read(x) {
    CL.story.lessonDone(CL.campaign, x.week || x.id);
    for (const h of [...(x.hints || []), ...(x.id === 'pace' ? ['speed'] : [])]) markSeen(h);
  }

  /** The next place, or on with the ride. */
  function lookOn() {
    const l = looking;
    if (!l) return;
    if (showing?.look) {
      showing = null;
      CL.ui.hideTip?.();
    }
    const at = l.list[++l.i];
    if (!at) {
      looking = null;
      if (!l.road) CL.story.lessonDone(CL.campaign, 'look');
      CL.save.write();
      CL.mapView.show(null);
      if (CL.game.mode === 'map' && !CL.game.travel) CL.game.travel = l.travel;
      return;
    }
    if (l.road) read(at); // told: never again
    showing = { id: 'look', look: true, title: l.road ? at.title || 'On the road' : CL.story.format('{cast:witness.short}', CL.campaign), text: say(at.text), spot: at.spot || null, control: at.control || null, ok: l.list.length > 1 ? `Go on (${l.i + 1} of ${l.list.length})` : 'Go on' };
    CL.ui.showTip?.(showing);
    CL.mapView.show(at.spot || null); // after the card: the zoom buttons have stepped aside for it
    CL.diag.log('info', 'Pointed out', { place: at.spot?.id || at.id });
  }

  // ---- P17-09: *Show me*, asked for from the first day's list ----

  /** The card beside the control a step is done with, on the page just opened. It stays until it is done or put away. */
  function point({ id, title, text, control }) {
    if (showing) CL.ui.hideTip?.();
    if (id === 'job') CL.story.lessonDone(CL.campaign, 'board'); // P17-10: it reads the board
    showing = { id: `day:${id}`, day: id, title, text: say(text), control, ok: 'Got it' };
    CL.ui.showTip?.(showing);
    CL.diag.log('info', 'Shown how', { step: id });
  }

  /** The thing was done: its card goes. */
  function told(id) {
    if (showing?.day === id) CL.ui.hideTip?.();
  }

  /** Show a due tip for this screen, if any and none is showing. Returns the tip shown. */
  function check(mode = CL.game.mode) {
    if ((mode === 'battle' && (CL.game.encounterDef?.lesson || CL.game.drill || CL.game.encounterDef?.drill || (CL.game.encounterDef?.tutorial && CL.game.fightSteps))) || (mode === 'result' && CL.game.result?.training)) return null; // P13-03: the first fight teaches by its own steps, if the guide is with you
    if (showing || CL.game.practice) return null;
    const card = guideCard(mode);
    if (card) return card;
    const week = weekCard(mode); // P17-10
    if (week) return week;
    const t = due(mode);
    if (!t) return null;
    showing = t;
    waiting.delete(t.id);
    markSeen(t.id);
    if (t.pause && mode === 'battle') CL.ui.setPaused?.(true, 'tip');
    CL.ui.showTip?.({ ...t, text: mode === 'battle' ? shortFor(t) : textFor(t) });
    CL.diag.log('info', 'Tip shown', { tip: t.id });
    return t;
  }

  /** The card is off the screen, for now: the screen moved on, or its thing went. A guide's step still waits. */
  function putAway() {
    const t = showing;
    showing = null;
    if (t?.look && looking) { // the screen moved on: it is told on the next stretch of road
      looking = null;
      CL.mapView.show(null);
    }
    if (t?.pause && CL.game.mode === 'battle') CL.ui.setPaused?.(false, 'tip');
    return t;
  }

  /** The player closed it: Got it, or Not now, which passes a guide's step until it is asked for again. */
  function dismiss() {
    if (showing?.look) {
      const t = showing;
      showing = null;
      lookOn();
      return t;
    }
    if (showing?.story) CL.story.cueShown(CL.campaign);
    if (showing?.step && CL.game.fightSteps) {
      const all = COMMAND.includes(showing.key); // P17-10: passed as one
      for (const k of all ? COMMAND : [showing.key]) CL.game.fightSteps.passed[k] = true;
      if (all) CL.story.lessonDone(CL.campaign, 'command');
    }
    if (showing?.week) read(showing);
    const t = putAway();
    if (t?.id.startsWith('drill:')) CL.drill.pass(); // P17-08
    return t;
  }

  /** P17-02: a card that waits: gone when its thing is done or gone, in the words of what is in hand, with help after a while. */
  function tend(now) {
    const t = showing;
    if (t?.week && CL.ui.tipSeen?.()) read(t); // P17-10: it has been on the screen
    if (!t || !(t.story || t.step)) return;
    if (t.story) {
      const g = guideHere(CL.game.mode);
      if (!g || g.text !== t.raw) return clear();
    }
    t.since ??= now;
    const text = t.story ? guideText(t.raw, t.point) : textFor(t.tip);
    const late = Boolean(t.help2) && now - t.since > HELP_AFTER;
    if (text === t.text && late === Boolean(t.late)) return;
    Object.assign(t, { text, late });
    CL.ui.showTip?.(t);
  }

  /** From the main loop: situation tips (low food, points, wounded) are checked once a second. */
  function tick(now) {
    CL.ui.keepTipClear?.(now); // P17-02: the card out of the way of what has moved
    if (lookAround(CL.game, now)) return;
    if (now - lastCheck < CHECK_EVERY) return;
    lastCheck = now;
    // P13-04: a stage's scene (the freed driver) opens on the map, again after a reload, until it is answered.
    const sc = CL.game.mode === 'map' && !CL.game.travel && CL.story.scene?.();
    if (sc) {
      if (showing) CL.ui.hideTip?.();
      return CL.ui.talkTo?.(sc);
    }
    // P17-08: ready to ride, the witness offers to show you how to fight.
    const lesson = !root.document?.querySelector?.('dialog[open]') && CL.drill.offer();
    if (lesson) {
      if (showing) CL.ui.hideTip?.();
      return CL.ui.talkTo?.(lesson);
    }
    // P17-10: the first job is paid: the week's list opens by itself, once.
    if (!showing && !CL.game.travel && ['map', 'town', 'settlement'].includes(CL.game.mode) && amount() === 'all' && CL.firstWeek.opens() && CL.ui.openWeek?.()) return;
    tend(now);
    queue(CL.game.mode, now);
    if (['map', 'town', 'settlement', 'battle'].includes(CL.game.mode)) check();
    CL.ui.pointGuide?.(); // P13-01: the guide's pulse follows its stage
    CL.ui.renderSteps?.(); // P17-02: the first steps, ticked
  }

  /** Content checks (from content.validate). */
  function validate(C, err) {
    for (const t of Object.values(C.tips || {})) {
      if (!t.title || !(t.text || (t.textTouch && t.textKeys))) err(`tip ${t.id}: needs a title and text (or textTouch and textKeys)`);
      if (!C.help_topics?.[t.help]) err(`tip ${t.id}: unknown help topic ${t.help}`);
      if (t.when && !WHEN[t.when]) err(`tip ${t.id}: unknown situation ${t.when}`);
      if (t.on === 'battle' && !(t.short || (t.shortTouch && t.shortKeys))) err(`tip ${t.id}: a battle's tip needs a line (short, or shortTouch and shortKeys)`);
      if (t.taught && !(Array.isArray(t.taught) && t.taught.every((x) => CL.story.lessons().includes(x)))) err(`tip ${t.id}: taught names an unknown lesson`);
      if (t.needs && !(Array.isArray(t.needs) && t.needs.every((x) => typeof x === 'string'))) err(`tip ${t.id}: needs is a list of controls`);
    }
    // P13-03: a story band's first fight names known steps and a battle map.
    for (const [id, q] of Object.entries(C.quests || {})) {
      for (const st of q.stages || []) {
        for (const b of [st.band, ...(st.bands || [])].filter(Boolean)) {
          const t = b.tutorial;
          if (!t) continue;
          if (t.field === '@yard') {
            for (const f of Object.values(C.factions || {})) if (f.story?.opening && !C.battle_maps?.[f.story.opening.yard]) err(`faction ${f.id}: story.opening needs a yard, a battle map`);
          } else if (!C.battle_maps?.[t.field]) err(`quest ${id}.${st.id}: tutorial needs a battle map, not ${t.field}`);
          if (t.first != null && !(Number.isInteger(t.first) && t.first > 0)) err(`quest ${id}.${st.id}: tutorial first is a number of men`);
          for (const k of Object.keys(t.retry || {})) if (!C.troops?.[k]) err(`quest ${id}.${st.id}: tutorial retry has an unknown troop ${k}`);
          if (!Array.isArray(t.steps) || t.steps.some((k) => !STEPS.includes(k))) err(`quest ${id}.${st.id}: tutorial steps are ${STEPS.join(', ')}`);
        }
      }
    }
    const STAGES = ['captain', 'vassal', 'lord', 'ruler'];
    for (const h of Object.values(C.help_topics || {})) if (h.stage != null && !STAGES.includes(h.stage)) err(`help ${h.id}: stage is captain, vassal, lord or ruler`);
    for (const h of Object.values(C.help_topics || {})) {
      if (!h.title || !Array.isArray(h.body) || !h.body.length) err(`help ${h.id}: needs a title and text`);
      for (const row of h.controls || []) if (!Array.isArray(row) || row.length !== 3) err(`help ${h.id}: controls rows are [touch, keys, action]`);
      for (const sec of h.sections || []) if (!sec?.title || !Array.isArray(sec.body) || !sec.body.length) err(`help ${h.id}: a section needs a title and text`); // P11-09
    }
  }

  CL.tips = { commanding, showPlace, point, told, lookAround, lookOn, looking: () => looking, SEEN_KEY, WHEN, STAGES: ['captain', 'vassal', 'lord', 'ruler'], STEPS, STEP_TEXT, DRILL_TEXT, prompt, prompted, SLOW, LATE, steps, pace, check, cue, dismiss, putAway, tick, reset, due, textFor, shortFor, say, touchy, validate, amount, FEW, openingDone, markOpeningDone, known: (id) => loadSeen().has(id), know: markSeen, OPENING_KEY, stage, showing: () => showing };
})(typeof window !== 'undefined' ? window : globalThis);
