/* Crownless first-time tips (Gate E tutorial; content in data/help.js). The first time a screen or
 * situation comes up, a short card explains it once — per device, so a second campaign on the same
 * phone isn't lectured again. Tips can be turned off or shown again from Settings. The first battle
 * waits while its controls card is read. The rescue (q0, P13-04) is the playable tutorial.
 * P10-07: the beginner steps are a guide (`guide: true`, in the table's order); from P13-05 only food
 * and saving: the rescue teaches the town, hiring, the map, the encounter and the first battle. Each
 * shows once at its moment; one can be passed with Got it, or the whole guide with Skip the guide.
 * Everything deeper is a hint card only. One setting turns both off; "Show hints again" resets them.
 * How to Play opens at your stage (`stage`: captain, vassal, lord or ruler).
 * Seen tips live in their own storage key, like the settings, never in the save. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const SEEN_KEY = 'crownless_tips_seen';
  const CHECK_EVERY = 1000; // ms between checks of the situation tips on the map

  const tips = () => Object.values(CL.content.table('tips'));
  let seen = null;
  let showing = null;
  let lastCheck = 0;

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

  // P13-05 (D-P13i): this device has played the opening once (beside the seen tips, never in the save):
  // character creation then offers Skip the opening.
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
      // storage blocked: the skip is not offered next time, which is harmless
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

  // Situations a tip can wait for.
  const WHEN = {
    // P10-01: the speed hint, after the first contract done; P10-05: or at the end of your origin's opening quest.
    contractDone: (c) => (c.contractsDone || 0) > 0,
    originDone: (c) => Boolean(CL.story.state(c).flags.origin_done) || (c.contractsDone || 0) > 0,
    lowFood: (c) => c.roster.length > 0 && CL.upkeep.foodDays(c) < 2 && !CL.story.openingOn(c), // P13-06: the giver feeds the company until the handoff
    points: (c) => Boolean(c.character?.skillPoints || c.character?.attributePoints),
    wounded: () => CL.party.woundedSoldiers().length > 0,
    reserves: () => Boolean(CL.game.allyReserve?.length || CL.game.enemyReserve?.length),
    captured: () => CL.game.result && !CL.game.result.win && !CL.game.result.practice && !CL.game.result.safe, // P13-03: not after the first fight
    // W-05c: the party has left the story's home land, for a named region of the world that isn't
    // `home` (data/world_map.js regions).
    awayFromHome: (c) => {
      const r = CL.world.regionAt(c.world.x, c.world.y, c);
      return Boolean(r) && !r.home;
    },
    // P10-07: the guide's moments. In a settlement with no soldiers yet, where some are for hire.
    canHire: (c) => c.roster.length === 0 && Boolean(c.world?.location) && CL.party.recruitsHere().length > 0,
    // A day on the road: time to say the game saves itself.
    secondDay: (c) => c.day >= 1,
    // P10-07: deeper hints. You are summoned to ride with your realm's army.
    summoned: (c) => Boolean(c.armyCall),
    // The Realms screen's Lords tab (houses and marriage) and Fief tab are open.
    lordsTab: () => CL.game.realmTab === 'lords',
    fiefTab: () => CL.game.realmTab === 'fief',
    // P8-04: at a kingdom's capital, where Service and fealty are offered.
    atCapital: (c) => {
      const sid = c.world?.location;
      const f = sid ? CL.realm.owner(sid, c) : null;
      return Boolean(f) && CL.realm.isRealm(f) && CL.realm.capitalOf(f) === sid;
    },
    // P8-07: a lord's petition is waiting for your answer.
    petition: (c) => Boolean(CL.nobles?.petition(c)),
    // P9-02: the Realms screen's Diplomacy tab is open.
    diplomacyTab: () => CL.game.realmTab === 'diplomacy',
    // P9-03: the Your realm tab is open.
    ruleTab: () => CL.game.realmTab === 'rule',
    // P11-05: the hero swung at nothing; the hero broke a shield's guard.
    whiff: () => Boolean(CL.game.whiffed),
    bowInHand: () => Boolean(CL.game.hero?.ranged), // P11-07
    shieldPressure: () => Boolean(CL.game.brokeGuard),
    // P11-09: a second weapon to bring to hand; riders on the field (yours, the enemy's, or you).
    secondWeapon: () => Boolean(CL.game.loadout?.can),
    riders: () => Boolean(CL.game.hero?.mounted || CL.game.enemies?.some((e) => e.alive && CL.units.mounted(e))),
  };

  /** The text for this device: touch phones get the touch wording, keyboards the key wording. */
  function textFor(t) {
    if (t.text) return t.text;
    let touch = false;
    try {
      touch = Boolean(root.matchMedia?.('(pointer: coarse)').matches);
    } catch {
      touch = false;
    }
    return touch ? t.textTouch : t.textKeys;
  }

  /** P10-07: the guide's steps, in order. */
  const guideSteps = () => tips().filter((t) => t.guide);

  /** Skip the whole guide: its steps are marked seen (the hints still show). */
  function skipGuide() {
    for (const t of guideSteps()) markSeen(t.id);
    if (showing?.guide) dismiss();
    CL.diag.log('info', 'Guide skipped');
  }

  /** "Guide 2 of 7" for a guide step, or null. */
  function step(t) {
    const all = guideSteps();
    const i = all.findIndex((x) => x.id === t.id);
    return i < 0 ? null : { n: i + 1, of: all.length };
  }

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

  /** The first unseen tip for this screen whose situation holds, or null. */
  function due(mode) {
    if (CL.settings?.get('tips') === false || !CL.campaign) return null;
    loadSeen();
    for (const t of tips()) {
      if (t.on !== mode || seen.has(t.id)) continue;
      if (t.when && !WHEN[t.when]?.(CL.campaign)) continue;
      return t;
    }
    return null;
  }

  // P13-01: a story stage's guide card, on the screens where what it points at can be tapped. It lives in
  // the campaign (CL.story.guide), not with the seen tips, and shows whatever the tips setting.
  const GUIDE_MODES = ['map', 'town', 'settlement'];

  // The screens where a guide's point can be tapped: a map place on the map, a person or a menu button in
  // the place, a HUD button on any of the three.
  const HUD_BUTTONS = ['#journalBtn', '#partyBtn', '#waitBtn'];
  function guideScreens(point) {
    if (!point || HUD_BUTTONS.includes(point)) return GUIDE_MODES;
    if (point[0] === '#') return ['settlement'];
    return CL.story.spotOf(point, CL.campaign) ? ['map'] : ['settlement', 'town'];
  }

  /** Show the story guide's card if it is due here. Returns it, or null. */
  function guideCard(mode) {
    if (!CL.campaign || !GUIDE_MODES.includes(mode)) return null;
    const g = CL.story?.guide(CL.campaign);
    if (!g?.due || !guideScreens(g.point).includes(mode)) return null;
    CL.story.cueShown(CL.campaign);
    showing = { id: `guide:${g.quest}`, story: true, title: g.title, text: g.text };
    CL.ui.showTip?.(showing);
    CL.diag.log('info', 'Guide card shown', { quest: g.quest });
    return showing;
  }

  /** A refused action: the guide's card again, now, in place of any tip showing. */
  function cue() {
    if (showing && !showing.story) CL.ui.hideTip?.();
    if (!showing) guideCard(CL.game.mode);
  }

  /*
   * P13-03: the first fight's steps (a story band's `tutorial.steps`): short prompts, each shown once when
   * it becomes useful, naming the key on a keyboard and the button on a phone. Only the first pauses the
   * fight. 'order' is two prompts in the guide's voice: Hold, then (once given) Charge.
   */
  const STEP_TEXT = {
    move: { textKeys: 'Walk toward them: W A S D or the arrow keys.', textTouch: 'Walk toward them with the stick on the left.' },
    attack: { textKeys: 'One is in reach: strike with Space or the left mouse button.', textTouch: 'One is in reach: tap ATTACK to strike.' },
    block: { textKeys: 'He winds up a blow: hold Shift or the right mouse button to block.', textTouch: 'He winds up a blow: hold BLOCK to raise your guard.' },
    hold: { textKeys: 'Hold them together: press H.', textTouch: 'Hold them together: ORDERS, then Hold.' },
    charge: { textKeys: 'Now send them in: press C.', textTouch: 'Now send them in: ORDERS, then Charge.' },
  };
  const STEPS = ['move', 'attack', 'block', 'order'];
  const STEP_NEAR = 150; // px: your men are with you
  const STEP_FRONT = 320; // px: the foe is in front of you

  /** Which prompt is useful now, of those not yet shown. */
  function stepDue(g, s) {
    const h = g.hero;
    if (!h?.alive) return null;
    const foes = g.enemies.filter((e) => e.alive);
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const want = (k) => s.steps.includes(k);
    if (want('move') && !s.shown.move) return 'move';
    if (want('block') && !s.shown.block && foes.some((e) => e.target === h && CL.units.swingPhase(e) === 'windup' && d(e, h) < (e.reach || 40) + 30)) return 'block';
    if (want('attack') && !s.shown.attack && foes.some((e) => d(e, h) <= (h.reach || 40) + 10)) return 'attack';
    if (want('order')) {
      if (!s.shown.hold && g.allies.some((a) => a.alive && d(a, h) < STEP_NEAR) && foes.some((e) => d(e, h) < STEP_FRONT)) return 'hold';
      if (s.shown.hold && !s.shown.charge && s.gave === 'hold') return 'charge'; // once you have given Hold
    }
    return null;
  }

  /** From the battle's frame: show the next useful step of the first fight, if any. */
  function steps(g = CL.game) {
    const s = g.fightSteps;
    if (!s || g.mode !== 'battle') return null;
    const k = stepDue(g, s);
    if (!k) return null;
    if (showing && !(showing.step && !showing.pause)) return null; // the paused first waits for Got it, as does any other card
    if (showing) {
      if (CL.ui.hideTip) CL.ui.hideTip(); // the next prompt replaces the last
      else dismiss();
    }
    s.shown[k] = true;
    const pause = !s.paused; // only the first pauses the fight
    s.paused = true;
    showing = { id: `step:${k}`, step: true, pause, title: s.title, text: textFor(STEP_TEXT[k]) };
    if (pause) CL.ui.setPaused?.(true, 'tip');
    CL.ui.showTip?.(showing);
    CL.diag.log('info', 'Fight step shown', { step: k });
    return k;
  }

  /** Show a due tip for this screen, if any and none is showing. Returns the tip shown. */
  function check(mode = CL.game.mode) {
    if ((mode === 'battle' && (CL.game.encounterDef?.lesson || CL.game.encounterDef?.tutorial)) || (mode === 'result' && CL.game.result?.training)) return null; // P13-03: the first fight teaches by its own steps
    if (showing || CL.game.practice) return null;
    const card = guideCard(mode);
    if (card) return card;
    const t = due(mode);
    if (!t) return null;
    showing = t;
    markSeen(t.id);
    if (t.pause && mode === 'battle') CL.ui.setPaused?.(true, 'tip');
    CL.ui.showTip?.({ ...t, text: textFor(t), step: step(t) });
    CL.diag.log('info', 'Tip shown', { tip: t.id });
    return t;
  }

  /** The card was closed ("Got it", or the screen moved on). */
  function dismiss() {
    const t = showing;
    showing = null;
    if (t?.pause && CL.game.mode === 'battle') CL.ui.setPaused?.(false, 'tip');
    return t;
  }

  /** From the main loop: situation tips (low food, points, wounded) are checked once a second. */
  function tick(now) {
    if (now - lastCheck < CHECK_EVERY) return;
    lastCheck = now;
    // P13-04: a stage's scene (the freed driver) opens on the map, again after a reload, until it is answered.
    const sc = CL.game.mode === 'map' && !CL.game.travel && CL.story.scene?.();
    if (sc) {
      if (showing) CL.ui.hideTip?.();
      return CL.ui.talkTo?.(sc);
    }
    if (['map', 'town', 'settlement', 'battle'].includes(CL.game.mode)) check();
    CL.ui.pointGuide?.(); // P13-01: the guide's pulse follows its stage
  }

  /** Content checks (from content.validate). */
  function validate(C, err) {
    for (const t of Object.values(C.tips || {})) {
      if (!t.title || !(t.text || (t.textTouch && t.textKeys))) err(`tip ${t.id}: needs a title and text (or textTouch and textKeys)`);
      if (!C.help_topics?.[t.help]) err(`tip ${t.id}: unknown help topic ${t.help}`);
      if (t.when && !WHEN[t.when]) err(`tip ${t.id}: unknown situation ${t.when}`);
    }
    // P13-03: a story band's first fight names known steps and a battle map.
    for (const [id, q] of Object.entries(C.quests || {})) {
      for (const st of q.stages || []) {
        for (const b of [st.band, ...(st.bands || [])].filter(Boolean)) {
          const t = b.tutorial;
          if (!t) continue;
          if (!C.battle_maps?.[t.field]) err(`quest ${id}.${st.id}: tutorial needs a battle map, not ${t.field}`);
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

  CL.tips = { SEEN_KEY, WHEN, STAGES: ['captain', 'vassal', 'lord', 'ruler'], STEPS, STEP_TEXT, steps, check, cue, dismiss, tick, reset, due, textFor, validate, skipGuide, guideSteps, openingDone, markOpeningDone, OPENING_KEY, step, stage, showing: () => showing };
})(typeof window !== 'undefined' ? window : globalThis);
