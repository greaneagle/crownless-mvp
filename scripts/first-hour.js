// P17-00: the first hour measured (docs/PHASE-17-PLAN.md §3 and §6). A new game in each kingdom, on a
// desktop and a phone screen, played by real input (Playwright: clicks and keys, or taps and a finger on
// the stick) from the main menu, through the rescue, to the town the letter is for and its first day
// (P17-09: the letter given, then each step of "Before you ride on" by Show me). At every beat it
// writes down what a player sees: the words, the card, what the card names, the goal, the hero, the
// nearest foe, and every overlap between them. It only reads the game; it changes nothing in it.
//
//   node scripts/first-hour.js [--realms valedorn,...] [--origins farmhand,traveller] [--screens desktop,phone]
//        [--begin full|story|skip] [--week] [--text normal|small|large|larger] [--seed 1] [--jobs 6] [--fights 100] [--out <folder>] [--no-shots] [--draw-all] [--json]
//
// `--begin` is the way in (P17-04). `--week` (P17-16) plays on through chapter 3: a job from the board, the ride,
// the fight led by hand with one order from the overview, the pay, what you could become, and a road chosen.
//
// Time is the page's own clock, held still and moved on by the script, so frames are always 16 ms apart
// however busy the machine is: the same seed gives the same numbers (the digest on the last line).
// Port: CROWNLESS_TEST_PORT (Claude 8131, Codex 8133). Screenshots, words and rectangles go to
// test-results/first-hour (git-ignored). `--fights 0` leaves out the weak pilot.
//
// The player it plays is a learner who does what each prompt asks, one second after it appears, and
// raises the guard at a red windup once told how. It is a script, not a person: it says what is on the
// screen and when, never whether it was understood.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { fork, spawn } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const PORT = Number(process.env.CROWNLESS_TEST_PORT || 8131);
const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];
const ALL_ORIGINS = ['traveller', 'noble', 'farmhand', 'scout', 'peddler'];
const SCREENS = {
  desktop: { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 },
  phone: { viewport: { width: 812, height: 375 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
};
// A new device's own settings, but silent, not full screen, and the canvas at its plain size (faster; the
// layout is the same). The hints stay on, as a new player has them.
const SETTINGS = { music: 0, sfx: 0, fullscreen: false, sharpness: 'fast' };
const START = new Date('2026-11-18T10:00:00Z');
const PROMPT = 1; // s from a prompt appearing to the learner doing it
const REACT = 0.3; // s from a windup to the guard going up
const SWING_EVERY = 0.5; // s between the learner's presses of Attack
const CLEAR = 24; // px a goal should be clear of every panel (P17-03's acceptance)

const wordsIn = (s) => (String(s || '').match(/[\p{L}\p{N}’'-]*[\p{L}\p{N}][\p{L}\p{N}’'-]*/gu) || []).length;
const r1 = (n) => (n == null ? null : Math.round(n * 10) / 10);

// ---- In the page ----

/**
 * Runs before the game's own scripts: a new player's empty device, a seeded Math.random, and a clock that
 * only moves when the script says so (window.__clock.run), a frame every 16 ms. (Playwright's own clock
 * does the same, but spends about 7 real ms on every frame.)
 */
function pagePrepare({ seed, settings, start }) {
  const mulberry = (a) => () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Drawing has dice of its own: a face that arrives late, or a frame not drawn, must not change a fight.
  const [play, art] = [mulberry(seed >>> 0), mulberry((seed ^ 0x5bd1e995) >>> 0)];
  // No sound: it keeps the sound card's time, not this clock's, and rolls the same dice as the fight.
  delete window.AudioContext;
  delete window.webkitAudioContext;
  let rolls = 0;
  const dice = () => {
    rolls++;
    return play();
  };
  Math.random = dice;

  const FRAME = 16;
  const RealDate = Date;
  const realFrame = window.requestAnimationFrame.bind(window);
  let now = 0;
  let next = 1;
  let frames = new Map();
  const timers = new Map();
  performance.now = () => now;
  window.Date = class extends RealDate {
    constructor(...a) {
      super(...(a.length ? a : [start + now]));
    }

    static now() {
      return start + now;
    }
  };
  const timer = (every) => (fn, ms = 0, ...args) => {
    timers.set(next, { fn, args, at: now + Math.max(1, Number(ms) || 0), every: every ? Math.max(1, Number(ms) || 0) : 0 });
    return next++;
  };
  window.setTimeout = timer(false);
  window.setInterval = timer(true);
  window.clearTimeout = window.clearInterval = (id) => timers.delete(id);
  window.requestAnimationFrame = (fn) => {
    frames.set(next, fn);
    return next++;
  };
  window.cancelAnimationFrame = (id) => frames.delete(id);
  window.__clock = {
    /** The game's time and dice so far: where two runs that should be the same first differ. */
    at: () => ({ now, rolls }),
    async run(ms) {
      for (const end = now + ms; now < end; ) {
        now += FRAME;
        for (const [id, t] of [...timers].filter(([, t]) => t.at <= now).sort((x, y) => x[1].at - y[1].at || x[0] - y[0])) {
          if (!timers.has(id)) continue;
          if (t.every) t.at += t.every;
          else timers.delete(id);
          t.fn(...t.args);
        }
        const due = frames;
        frames = new Map();
        for (const fn of due.values()) fn(now);
        await null; // the game's promises, as between two real frames
      }
    },
    /** Let the browser hand over what the player just did: it keeps a finger's moves for its next real frame. */
    input: () => new Promise((r) => realFrame(() => realFrame(() => r()))),
    /** Let the browser lay out what the game changed (its resize observers answer), then one frame more. */
    async settle() {
      for (let i = 0; i < 2; i++) {
        await new Promise((r) => realFrame(() => realFrame(r)));
        await window.__clock.run(FRAME);
      }
    },
    /** Something that only draws: its dice are the art's. */
    drawing(fn) {
      Math.random = art;
      try {
        return fn();
      } finally {
        Math.random = dice;
      }
    },
  };
  localStorage.setItem('crownless_settings', JSON.stringify(settings));
  localStorage.setItem('crownless_dev', '0'); // Logs and Debug hidden, as on the published site
  // P16-09's loading cover waits for real downloads, which the held clock does not: without it, as the browser tests.
  document.addEventListener('DOMContentLoaded', () => Object.assign(window.Crownless?.loading?.options || {}, { screen: false, ahead: false }));
}

/** Runs once the game is up: window.__fh, which looks at the screen, and a reader after each battle frame. */
function pageProbe({ CLEAR, drawAll }) {
  const CL = window.Crownless;
  const $ = (s) => document.querySelector(s);
  const round = (r) => r && { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) };
  const rectOf = (e) => {
    const b = e.getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  };
  const seen = (e) => Boolean(e) && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && e.getBoundingClientRect().width > 0;
  const hit = (a, b) => Boolean(a && b) && Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
  /** Between two rectangles: the px from one to the other, 0 when they touch. */
  const gap = (a, b) => Math.hypot(Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w)), Math.max(0, a.y - (b.y + b.h), b.y - (a.y + a.h)));
  const contains = (r, p) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
  /** A rectangle of the 960×540 canvas, on the page. */
  const onPage = (x, y, w, h) => {
    const c = $('#game').getBoundingClientRect();
    const [kx, ky] = [c.width / CL.view.w, c.height / CL.H];
    return { x: c.x + x * kx, y: c.y + y * ky, w: w * kx, h: h * ky };
  };
  /** The same of the street, through its view (P17-23). */
  const inStreet = (x, y, w, h) => {
    const v = CL.town.view();
    return onPage(x * v.k, (y - v.y) * v.k, w * v.k, h * v.k);
  };
  const nameOf = (e) => e.dataset?.cast ? `@${e.dataset.cast}` : e.id ? `#${e.id}` : (e.textContent || e.className || e.tagName).trim().replace(/\s+/g, ' ').slice(0, 40);
  /** Can the middle of an element be pressed, or is something else on top (or is it off the screen)? */
  const topAt = (p) => document.elementFromPoint(p.x, p.y);
  const pressable = (e) => {
    if (!seen(e) || e.disabled) return false;
    const r = rectOf(e);
    const t = topAt({ x: r.x + r.w / 2, y: r.y + r.h / 2 });
    return Boolean(t) && (t === e || e.contains(t));
  };
  const card = () => (seen($('#tipCard')) ? $('#tipCard') : null);

  /** What the panels over the map are: each button alone, since the boxes holding them are see-through. */
  function panels() {
    const out = [];
    for (const s of ['#topLeft', '#topRight > *', '#mapZoom', '#campaignDock', '#message']) {
      for (const e of document.querySelectorAll(s)) if (seen(e) && (e.id !== 'message' || e.textContent.trim())) out.push(e);
    }
    return out;
  }

  /** The goal on the map: its middle (what a player taps) and its ring (radius 19, js/render.js drawStoryMark). */
  function goal() {
    if (CL.game.mode !== 'map') return null;
    const m = window.__fh.aim || CL.story.marks(CL.campaign)[0] || CL.story.route(CL.campaign)?.to;
    if (!m) return null;
    const [x, y] = CL.mapView.toScreen(m.x, m.y);
    const p = onPage(x, y - 2, 0, 0);
    const ring = onPage(x - 19, y - 21, 38, 38);
    const stage = onPage(0, 0, CL.view.w, CL.H);
    const near = panels().map((e) => ({ by: nameOf(e), gap: gap(ring, rectOf(e)), over: contains(rectOf(e), p) }));
    near.sort((a, b) => a.gap - b.gap);
    const c = card();
    return {
      name: m.name, at: { x: Math.round(p.x), y: Math.round(p.y) }, ring: round(ring),
      onScreen: contains(stage, p),
      under: near.filter((n) => n.over).map((n) => n.by),
      nearest: near[0] ? { by: near[0].by, gap: Math.round(near[0].gap) } : null,
      underCard: Boolean(c) && contains(rectOf(c), p),
      cardTouches: Boolean(c) && hit(rectOf(c), ring),
      tappable: topAt(p)?.id === 'game',
      clear: contains(stage, p) && near.every((n) => n.gap >= CLEAR),
    };
  }

  /** A fighter as drawn: about 28 px wide, from the head to the feet. */
  const fighter = (u) => {
    const s = CL.camera.toScreen(CL.game, u.x, u.y);
    const z = CL.camera.zoomOf(CL.game);
    return onPage(s.x - 14 * z, s.y - 44 * z, 28 * z, 50 * z);
  };
  const nearestFoe = () => {
    const h = CL.game.hero;
    return CL.game.enemies.filter((e) => e.alive).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0] || null;
  };

  /** The control or place the card is about: { what, el } or { what: 'goal' }. */
  const STEP_CONTROL = { move: '#joystick', attack: '#attackBtn', block: '#blockBtn', hold: '#ordersBtn', charge: '#ordersBtn' };
  function named(t) {
    if (!t) return null;
    if (t.step) {
      const s = STEP_CONTROL[t.id.slice(5)];
      return seen($('#touch')) && matchMedia('(pointer: coarse)').matches ? { what: s, el: $(s) } : null; // keys are not on the screen
    }
    if (t.control) return { what: nameOf($(t.control)), el: $(t.control) }; // P17-09: Show me, and the speed button
    if (t.story) {
      const p = CL.story.guide(CL.campaign)?.point;
      if (!p) return null;
      if (p[0] === '#') {
        // On the way to it, the button that leads there (the one that pulses, or Recruit in More in town).
        const way = [$(p), $('[data-town-panel="more"] [data-town-open="recruit"]'), $('#townPriority button')].find(seen);
        return { what: way ? nameOf(way) : p, el: way || $(p) };
      }
      if (CL.story.spotOf(p, CL.campaign)) return { what: 'goal' };
      const npc = CL.story.person(p.slice(1), CL.campaign)?.npc;
      const el = $(`#prep button[data-cast="${p.slice(1)}"]`) || (npc && $(`#prep button[data-npc="${npc}"]`));
      return { what: el ? nameOf(el) : p, el };
    }
    if (t.id === 'prepare') {
      const el = [...document.querySelectorAll('#prepPanel button')].find((b) => b.textContent.trim().startsWith('Fight'));
      return { what: 'Fight', el };
    }
    return null;
  }

  // The buttons a card may speak of by name (as written on them). Keys and gestures are not controls on the screen.
  const LABELS = ['ATTACK', 'BLOCK', 'ORDERS', 'Fight', 'Simulate', 'Balanced', 'Defensive', 'Aggressive', 'Custom', 'Centre', 'Wait', 'Company', 'Journal', 'Buy food'];
  const buttons = () => [...document.querySelectorAll('#stage button')].filter((b) => seen(b) && !b.closest('#tipCard'));

  /** Every word on the screen in HTML (the canvas's own labels are not text a script can read). */
  function words() {
    const out = [];
    const walk = document.createTreeWalker($('#stage'), NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const text = n.nodeValue.trim();
      if (!text || !n.parentElement || !seen(n.parentElement)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      const b = range.getBoundingClientRect();
      if (b.width && b.right > 0 && b.bottom > 0 && b.left < innerWidth && b.top < innerHeight) out.push(text);
    }
    return out.join(' ').replace(/\s+/g, ' ');
  }

  /** P17-05: who or what the guide marks on the village's green: a person, or the gate. */
  function spot() {
    const at = CL.game.mode === 'town' ? CL.town.pointAt(CL.story.guide(CL.campaign)?.point) : null;
    if (!at) return null;
    const p = inStreet(at.x, at.y - (at.npc ? 16 : 0), 0, 0);
    const c = card();
    return { name: at.npc?.name || 'the gate', at: { x: Math.round(p.x), y: Math.round(p.y) }, underCard: Boolean(c) && hit(rectOf(c), inStreet(at.x - 18, at.y - 50, 36, 60)), tappable: topAt(p)?.id === 'game' };
  }

  function look() {
    const g = CL.game;
    const c = card();
    const t = c ? CL.tips.showing() : null;
    const cr = c ? rectOf(c) : null;
    const n = named(t);
    const go = goal();
    const sp = spot();
    const hero = g.mode === 'battle' && g.hero?.alive ? fighter(g.hero) : null;
    const f = g.mode === 'battle' ? nearestFoe() : null;
    const foe = f ? fighter(f) : null;
    const text = $('#tipText').textContent;
    const covers = [];
    if (c) {
      if (n?.el && seen(n.el) && hit(cr, rectOf(n.el))) covers.push(`target ${n.what}`);
      if (go?.underCard) covers.push('goal');
      if (sp?.underCard) covers.push(`target ${sp.name}`);
      if (g.mode === 'town' && hit(cr, inStreet(g.town.hero.x - 18, g.town.hero.y - 50, 36, 60))) covers.push('hero');
      if (hit(cr, hero)) covers.push('hero');
      if (hit(cr, foe)) covers.push('foe');
      for (const b of buttons()) if (b !== n?.el && hit(cr, rectOf(b))) covers.push(`control ${nameOf(b)}`);
    }
    const missing = c ? LABELS.filter((l) => new RegExp(`(^|[^\\p{L}])${l}([^\\p{L}]|$)`, 'u').test(text) && !buttons().some((b) => b.textContent.toLowerCase().includes(l.toLowerCase()))) : [];
    return {
      mode: g.mode,
      page: g.mode === 'settlement' ? g.townPage || 'home' : null,
      words: words(),
      speech: g.mode === 'talk' ? $('#overlayText').textContent.trim() : null,
      cards: c ? 1 : 0,
      card: c && { id: t?.id || null, title: $('#tipTitle').textContent, text, rect: round(cr) },
      target: n && (n.el || n.what !== 'goal' ? { what: n.what, shown: seen(n.el), pressable: pressable(n.el), rect: seen(n.el) ? round(rectOf(n.el)) : null } : { what: 'goal', shown: Boolean(go?.onScreen), pressable: Boolean(go?.tappable), rect: go?.ring || null }),
      goal: go,
      spot: sp,
      clock: window.__clock.at(),
      hero: round(hero),
      foe: round(foe),
      covers,
      missing,
    };
  }

  // The first fight, read after every frame of it (the game's own tally is js/report.js).
  let fight = null;
  const update = CL.combat.update;
  CL.combat.update = (dt) => {
    const g = CL.game;
    if (g.mode === 'battle' && fight?.of !== g.report) {
      fight = { of: g.report, x: g.hero.x, y: g.hero.y, hp: g.hero.hp, taken: 0, shown: {}, told: {}, moment: {}, orders: [], was: { ...g.orders }, last: g.t, covered: { hero: 0, foe: 0, either: 0 }, card: 0 };
    }
    update(dt);
    if (!fight || fight.done) return;
    const h = g.hero;
    const at = (k) => (fight.moment[k] ??= g.t);
    if (Math.hypot(h.x - fight.x, h.y - fight.y) > 2) at('move');
    if (g.report.hero.swings) at('attack');
    if (h.hp < fight.hp) fight.taken++;
    if (h.hp < fight.hp || g.report.hero.blocks) at('block'); // the first blow that reaches the hero
    fight.hp = h.hp;
    for (const k of Object.keys(g.fightSteps?.shown || {})) {
      fight.shown[k] ??= g.t;
      fight.told[k] ??= window.__clock.at().now / 1000; // the player's own seconds: P17-02 slows the fight for a new prompt
    }
    for (const [grp, o] of Object.entries(g.orders)) if (o !== fight.was[grp]) fight.orders.push({ t: g.t, group: grp, order: o });
    fight.was = { ...g.orders };
    // A card over a living fighter while time runs.
    const step = g.t - fight.last;
    fight.last = g.t;
    const c = g.mode === 'battle' ? card() : null;
    if (c && step > 0) {
      const r = rectOf(c);
      const [onHero, onFoe] = [h.alive && hit(r, fighter(h)), g.enemies.some((e) => e.alive && hit(r, fighter(e)))];
      fight.card += step;
      if (onHero) fight.covered.hero += step;
      if (onFoe) fight.covered.foe += step;
      if (onHero || onFoe) fight.covered.either += step;
    }
    if (g.mode !== 'battle') {
      fight.done = true;
      fight.end = g.t;
      fight.contact = g.timing.firstContact;
      fight.tally = { ...g.report.hero };
      fight.win = Boolean(g.result?.win);
    }
  };

  // Only the frames somebody looks at are drawn (a picture, a look at the screen); --draw-all draws every one.
  const draw = CL.render.draw;
  CL.render.draw = () => {
    if (drawAll) window.__clock.drawing(draw);
  };
  // What the main loop does between frames for the pictures to come (map tiles, faces).
  for (const o of [CL.gfx.mapLandscape, CL.loading]) {
    const idle = o.idle;
    o.idle = (...a) => (drawAll ? window.__clock.drawing(() => idle(...a)) : undefined);
  }

  window.__fh = {
    look,
    aim: null, // P17-16: a place the player means to ride to that is not the story's own mark: { name, x, y }
    /** Draw the screen as it is now (the status text is written as it is drawn), and let it settle. */
    async draw() {
      for (let i = 0; i < 2; i++) {
        window.__clock.drawing(draw);
        await window.__clock.settle();
      }
      window.__clock.drawing(draw);
    },
    pressable: (s) => pressable($(s)),
    fight: () => fight && { ...fight, of: undefined },
    /** What the learner can see of the fight, for its next move. */
    sees() {
      const g = CL.game;
      const h = g.hero;
      const f = nearestFoe();
      const wind = g.enemies.some((e) => e.alive && e.target === h && ['windup', 'active'].includes(CL.units.swingPhase(e)) && Math.hypot(e.x - h.x, e.y - h.y) < (e.reach || 40) + 30);
      return { mode: g.mode, t: window.__clock.at().now / 1000, paused: g.paused, card: Boolean(card()), hint: card() && !CL.tips.showing()?.step ? CL.tips.showing()?.id : null, alive: h.alive, dx: f ? f.x - h.x : 0, dy: f ? f.y - h.y : 0, reach: h.reach || 40, wind, shown: { ...(fight?.told || {}) } };
    },
  };
}

// ---- The player ----

class Player {
  constructor(page, touch, shots) {
    this.page = page;
    this.touch = touch;
    this.shots = shots;
    this.taps = 0;
    this.tapLog = [];
    this.beats = [];
    this.lostClicks = 0; // printed, not in the result: it is the browser's doing
  }

  /** Let `ms` of the game's time pass; after a press or a finger's move, only once the page has it. */
  wait(ms, input = false) {
    return this.page.evaluate(async ([n, first]) => {
      if (first) await window.__clock.input();
      await window.__clock.run(n);
    }, [ms, input]);
  }

  async until(modes, ms = 60_000) {
    const list = [].concat(modes);
    for (let t = 0; t < ms; t += 200) {
      const m = await this.mode();
      if (list.includes(m)) return m;
      await this.wait(200);
    }
    throw new Error(`still ${await this.mode()} after ${ms / 1000} s of game time, wanted ${list.join(' or ')}`);
  }

  mode() {
    return this.page.evaluate(() => window.Crownless.game.mode);
  }

  async look() {
    await this.page.evaluate(() => window.__fh.draw());
    return this.page.evaluate(() => window.__fh.look());
  }

  /** Write down what is on the screen now. */
  async see(beat) {
    const s = await this.look();
    s.wordCount = wordsIn(s.words);
    if (s.card) s.card.words = wordsIn(s.card.text);
    if (s.speech) s.speechWords = wordsIn(s.speech);
    this.beats.push({ beat, taps: this.taps, ...s });
    if (this.shots) await this.page.screenshot({ path: path.join(this.shots, `${String(this.beats.length).padStart(2, '0')}-${beat.replace(/\W+/g, '-')}.png`), scale: 'css' });
    return s;
  }

  note(what) {
    this.taps++;
    this.tapLog.push(what);
  }

  /** Press a control as a player would: if the card is over it, the card is closed first. */
  async press(target, what) {
    const l = typeof target === 'string' ? this.page.locator(target).first() : target.first();
    await l.scrollIntoViewIfNeeded();
    const under = await l.evaluate((e) => {
      const b = e.getBoundingClientRect();
      return Boolean(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)?.closest('#tipCard'));
    });
    if (under && target !== '#tipOk') await this.press('#tipOk', 'Got it (the card was over it)');
    if (this.touch) await this.tap(l);
    else await l.click({ timeout: 5000 });
    this.note(what || String(target));
    await this.wait(200, true);
  }

  /**
   * A tap, and the click that follows it. Chromium sometimes sends no click for a clean tap (seen on Continue,
   * 0.35 s after a finger slid off the stick): after a second without one, the button is given it, and it is said.
   */
  async tap(l) {
    const button = await l.elementHandle();
    await button.evaluate((e) => {
      const b = e.getBoundingClientRect();
      window.__clicked = new Promise((ok) => {
        const seen = (c) => {
          if (c.clientX < b.left || c.clientX > b.right || c.clientY < b.top || c.clientY > b.bottom) return;
          window.removeEventListener('click', seen, true);
          ok(true);
        };
        window.addEventListener('click', seen, true);
      });
    });
    await l.tap({ timeout: 5000 });
    const came = await Promise.race([this.page.evaluate(() => window.__clicked), new Promise((r) => setTimeout(() => r(false), 1000))]);
    if (came) return;
    this.lostClicks++;
    await button.evaluate((e) => e.click());
  }

  async at(x, y) {
    if (this.touch) await this.page.touchscreen.tap(x, y);
    else await this.page.mouse.click(x, y);
  }

  /** Tap the goal on the map; if a panel is over it, Centre, then zoom in, as someone hunting for it would; if it is off the screen (P17-03: an arrow names it), zoom out. */
  /** P17-05: walk on the green to whoever the guide marks, or out by the gate. */
  async tapSpot() {
    let { spot } = await this.look();
    if (!spot) throw new Error('nothing is marked on the green');
    if (spot.underCard) {
      await this.press('#tipOk', 'Got it (the card was over the one it names)');
      ({ spot } = await this.look());
    }
    if (!spot.tappable) throw new Error(`${spot.name} cannot be tapped`);
    await this.at(spot.at.x, spot.at.y);
    this.note(`green: ${spot.name}`);
    await this.until(['talk', 'map'], 20_000);
  }

  /** On to the robbers; what the witness points out on the way is read and gone on from (P17-06). */
  async ride() {
    for (let t = 0, seen = 0; t < 240_000; t += 200) {
      if ((await this.mode()) === 'encounter') return;
      const look = await this.page.evaluate(() => window.Crownless.tips.looking()?.i ?? null);
      if (look != null) {
        await this.wait(1500); // the view turns
        await this.see(`the road: place ${++seen}`);
        await this.press('#tipOk', 'Go on');
      } else await this.wait(200);
    }
    throw new Error('the robbers were never reached');
  }

  async tapGoal() {
    let away = false;
    for (const step of [null, '#centreBtn', '#zoomInBtn', '#zoomInBtn', '#zoomInBtn']) {
      const help = step === '#zoomInBtn' && away ? '#zoomOutBtn' : step;
      if (help) await this.press(help, `${help} (the goal could not be tapped)`);
      let { goal } = await this.look();
      if (goal.underCard) {
        await this.press('#tipOk', 'Got it (the card was over the goal)');
        ({ goal } = await this.look());
      }
      away = !goal.onScreen;
      if (!goal.tappable) continue;
      await this.at(goal.at.x, goal.at.y);
      this.note(`goal: ${goal.name}`);
      await this.wait(200, true);
      if (await this.page.evaluate(() => Boolean(window.Crownless.game.travel || window.Crownless.tips.looking()) || window.Crownless.game.mode !== 'map')) return; // P17-09: or the ride already waits for a card
    }
    throw new Error('the goal could not be reached by tapping');
  }
}

/** The fight by keys and mouse, or by one finger at a time on the stick and the buttons. `knows`: a later fight, played as the first one taught, without its prompts. */
async function fightAsLearner(p, knows = false) {
  const { page, touch } = p;
  const box = async (s) => {
    const b = await page.locator(s).boundingBox();
    return b && { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width };
  };
  const cdp = touch ? await page.context().newCDPSession(page) : null;
  const finger = (type, at) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at.x, y: at.y, id: 1, radiusX: 4, radiusY: 4, force: 1 }] : [] });
  const spots = touch ? { stick: await box('#joystick'), attack: await box('#attackBtn'), block: await box('#blockBtn') } : null;
  const down = new Set();
  let held = null; // the finger's place: 'stick' or 'block'
  const keys = async (want) => {
    for (const k of [...down]) if (!want.includes(k)) { await page.keyboard.up(k); down.delete(k); }
    for (const k of want) if (!down.has(k)) { await page.keyboard.down(k); down.add(k); }
  };
  const lift = async () => {
    if (held) await finger('touchEnd');
    held = null;
  };
  const walk = async (s) => {
    const d = Math.hypot(s.dx, s.dy) || 1;
    if (!touch) return keys([s.dx > 8 ? 'KeyD' : s.dx < -8 ? 'KeyA' : null, s.dy > 8 ? 'KeyS' : s.dy < -8 ? 'KeyW' : null].filter(Boolean));
    if (held !== 'stick') {
      await lift();
      await finger('touchStart', spots.stick);
      held = 'stick';
    }
    await finger('touchMove', { x: spots.stick.x + (s.dx / d) * spots.stick.w * 0.4, y: spots.stick.y + (s.dy / d) * spots.stick.w * 0.4 });
  };
  const guard = async () => {
    if (!touch) return keys(['ShiftLeft']);
    if (held === 'block') return;
    await lift();
    await finger('touchStart', spots.block);
    held = 'block';
  };
  const stop = () => (touch ? lift() : keys([]));
  const give = async (cmd) => {
    await stop();
    if (!touch) await page.keyboard.press(cmd === 'hold' ? 'KeyH' : 'KeyC');
    else {
      if (await page.locator('#ordersPanel').isHidden()) await p.press('#ordersBtn', 'ORDERS');
      await p.press(`#ordersPanel [data-order="${cmd}"]`, cmd);
      await p.press('#closeOrders', 'close orders');
    }
  };
  const gave = {};
  const shot = {};
  let swungAt = -9;
  let windAt = null;
  let hintAt = null;
  for (let i = 0; i < 1200; i++) {
    const s = await page.evaluate(() => window.__fh.sees());
    if (s.mode !== 'battle') break;
    if (s.paused && s.card) {
      await p.see('fight: the card that pauses');
      await p.press('#tipOk', 'Got it');
      continue;
    }
    if (knows && s.hint) { // a hint is read for two seconds, then closed: while it is up no lesson can come
      hintAt ??= s.t;
      if (s.t - hintAt >= 2) {
        hintAt = null;
        await stop();
        await p.see(`fight: the hint ${s.hint}`);
        await p.press('#tipOk', 'Got it');
        continue;
      }
    } else hintAt = null;
    if (s.shown.overview != null && s.t - s.shown.overview >= PROMPT && !gave.overview) { // P17-16: the week's lesson in command
      gave.overview = true;
      await stop();
      await oneOrder(p);
      continue;
    }
    for (const k of Object.keys(s.shown)) {
      if (shot[k]) continue;
      shot[k] = true;
      await p.see(`fight: ${k}`);
    }
    const told = (k) => s.shown[k] != null && s.t - s.shown[k] >= PROMPT;
    const cmd = knows ? (gave.charge ? null : 'charge') : ['hold', 'charge'].find((k) => told(k) && !gave[k]);
    windAt = s.wind ? windAt ?? s.t : null;
    if (!s.alive) await stop();
    else if (cmd) {
      gave[cmd] = true;
      await give(cmd);
    } else if (s.wind && (knows || told('block')) && s.t - windAt >= REACT) await guard();
    else if (Math.hypot(s.dx, s.dy) > s.reach * 0.8) await walk(s);
    else {
      await stop();
      if (s.t - swungAt >= SWING_EVERY) {
        swungAt = s.t;
        if (touch) await p.at(spots.attack.x, spots.attack.y);
        else await page.keyboard.press('Space');
      }
    }
    await p.wait(96, true);
  }
  await stop();
  await cdp?.detach();
}

/** P17-16: the overview opened, the men sent to the middle of the field, and back to the fight. */
async function oneOrder(p) {
  const { page, touch } = p;
  const map = async () => {
    if (touch) return p.press('#mapBtn', 'MAP');
    await page.keyboard.press('KeyM');
    p.note('M');
    return p.wait(200, true);
  };
  await map();
  await p.see('fight: the overview');
  const at = await page.evaluate(() => {
    const CL = window.Crownless;
    const r = CL.tactics.overviewRect(CL.game);
    const b = document.querySelector('#game').getBoundingClientRect();
    return { x: b.x + ((r.x + r.w * 0.5) * b.width) / CL.view.w, y: b.y + ((r.y + r.h * 0.62) * b.height) / CL.H };
  });
  await p.at(at.x, at.y);
  p.note('send them there');
  await p.wait(400, true);
  await p.see('fight: the order given');
  await map();
}

/** Ride to a place, whatever is met on the way: cards are gone on from, bands left alone. `there` says it is reached. */
async function rideTo(p, row, there, beatName) {
  const { page } = p;
  for (let i = 0; i < 16; i++) {
    if (await page.evaluate(there)) return;
    const s = await page.evaluate(() => ({ mode: window.Crownless.game.mode, going: Boolean(window.Crownless.game.travel) }));
    if (await page.evaluate(() => Boolean(window.Crownless.tips.looking()))) {
      await p.wait(1500); // P17-09: the first friend, the first foe, the speed button
      await p.see(`${beatName}: a card`);
      await p.press('#tipOk', 'Go on');
      i--;
      continue;
    }
    if (s.mode === 'map' && !s.going) await p.tapGoal();
    else if (s.mode === 'encounter') {
      row.met = (row.met || 0) + 1;
      const away = page.locator('#encounterOptions button:not([disabled])').filter({ hasText: /Retreat|Leave|Ride on|Let them|toll/i });
      if (!(await away.count())) throw new Error('a band on the road that cannot be left');
      await p.press(away, 'leave the band');
    } else if (s.mode === 'result') await p.press('#primaryBtn', 'Continue');
    else if (s.mode === 'battle') throw new Error('caught by a band on the road');
    await p.until(['encounter', 'settlement', 'town', 'result', 'battle', 'map'], 1000);
    for (let k = 0; k < 600; k++) {
      if (!(await page.evaluate(() => window.Crownless.game.mode === 'map' && Boolean(window.Crownless.game.travel)))) break;
      await p.wait(500);
    }
  }
  if (!(await page.evaluate(there))) throw new Error(`${beatName}: not reached`);
}

/** P17-16: chapter 3 from the town, by real input: a job, the fight, the pay, what you could become, and a road. */
async function playWeek(p, row) {
  const { page } = p;
  const from = p.taps;
  const w = {};
  row.week = w;
  const cl = (fn, arg) => page.evaluate(fn, arg);
  if (await page.locator('#firstDayDialog').isVisible()) await p.press('#firstDayClose', 'close the list');
  // The board: the job it points at; without the guide, the hunt with the best chances.
  const board = page.locator('#prep button', { hasText: 'Contracts' });
  if (!(await board.first().isVisible())) await p.press('#townMoreBtn', 'More in town');
  if (!(await board.first().isVisible())) await p.press(await board.first().evaluate((e) => `[data-town-open="${e.closest('[data-town-panel]').dataset.townPanel}"]`), 'the page with the board');
  await p.press(board, 'Contracts');
  await p.until('contracts');
  await p.wait(1200);
  await p.see('week: the board');
  const taken = await cl(() => {
    const k = window.Crownless.campaign.contract;
    return k && { suits: true, odds: Math.round(window.Crownless.contracts.danger(window.Crownless.campaign, k)?.odds * 100) || null };
  });
  const best = taken || await cl(() => {
    const list = [...document.querySelectorAll('.contractCard')].map((e, i) => ({ i, suits: e.classList.contains('suits'), hunt: /Destroy the marked band/.test(e.textContent), odds: Number(e.textContent.match(/(\d+)%/)?.[1] || 0), take: [...e.querySelectorAll('button')].some((b) => b.textContent.startsWith('Accept') && !b.disabled) }));
    const open = list.filter((x) => x.take && x.odds && x.hunt);
    return open.find((x) => x.suits) || open.sort((a, b) => b.odds - a.odds)[0] || null;
  });
  if (!best) throw new Error('week: no hunt on the board');
  Object.assign(w, { suits: best.suits, odds: best.odds });
  if (!taken) await p.press(page.locator('.contractCard').nth(best.i).locator('button', { hasText: 'Accept' }), 'Accept contract');
  await cl(() => {
    const k = window.Crownless.campaign.contract;
    window.__fh.aim = { name: 'the camp', x: k.x, y: k.y };
  });
  await p.press('#campaignDock [data-dock="road"]', 'Road');
  await p.until('map');
  await p.wait(1200);
  await p.see('week: to the camp');
  let won = false;
  await rideTo(p, row, () => {
    const CL = window.Crownless;
    return CL.game.mode === 'encounter' && CL.parties.current()?.party?.contractId != null;
  }, 'week: the ride out');
  await p.wait(1200);
  await p.see('week: the choice');
  w.oddsThere = await cl(() => Number([...document.querySelectorAll('#encounterOptions button')].map((b) => b.textContent.match(/^Auto-resolve.*?(\d+)%/)?.[1]).find(Boolean) ?? 0) || null);
  const option = (hasText) => page.locator('#encounterOptions button', { hasText });
  await p.press(option('Attack'), 'Attack');
  const again = option('Think again');
  if (await again.isVisible()) { // the game asks "are you sure": this player believes it, and rides away
    w.left = true;
    await p.see('week: think again');
    await p.press(again, 'Think again');
    await p.press(option('Retreat'), 'Retreat');
  }
  const mode = await p.until(['prepare', 'battle', 'map', 'result']);
  if (mode === 'prepare') await p.press(page.locator('#prepPanel button', { hasText: /^Fight$/ }), 'Fight');
  if (mode === 'prepare' || mode === 'battle') {
    await p.until('battle');
    await fightAsLearner(p, true);
    const f = await cl(() => window.__fh.fight());
    won = f.win;
    Object.assign(w, { fought: true, contact: r1(f.end - (f.contact ?? f.end)), orders: f.orders.length });
    await p.until(['result', 'map']);
    await p.wait(1200);
    await p.see(won ? 'week: the fight won' : 'week: the fight lost');
  }
  if ((await p.mode()) === 'result') await p.press('#primaryBtn', 'Continue');
  await p.until(['map', 'settlement']);
  w.won = won;
  w.command = await cl(() => window.Crownless.campaign.story.guide.done.includes('command'));
  // Back for the pay.
  if (won) {
    await cl(() => {
      const CL = window.Crownless;
      const k = CL.campaign.contract;
      const s = CL.content.get('settlements', k.payAt || k.giver);
      window.__fh.aim = { name: s.name, id: s.id, x: s.mapX, y: s.mapY };
    });
    await rideTo(p, row, () => window.Crownless.campaign.world.location === window.__fh.aim.id, 'week: the ride back');
    await cl(() => (window.__fh.aim = null));
    await p.wait(1200);
    if (!(await board.first().isVisible())) await p.press('#townMoreBtn', 'More in town');
    await p.press(board, 'Contracts');
    await p.press(page.locator('.contractCard button', { hasText: 'Collect payment' }), 'Collect payment');
    await p.press('#campaignDock [data-dock="town"]', 'Town');
    await p.wait(1500);
  } else await cl(() => (window.__fh.aim = null));
  // What you could become, then a road: from the list that opens by itself, or without the guide from the Journal.
  const list = page.locator('#firstDayDialog');
  w.listOpened = await list.isVisible();
  if (w.listOpened) {
    await p.see('week: the list');
    await p.press('#firstDayDialog li[data-step="become"] button', 'Show me: become');
  } else {
    await p.press('#campaignDock [data-dock="journal"]', 'Journal');
    await p.press('#journalBecomeBtn', 'What you could become');
  }
  await p.see('week: what you could become');
  await p.press('#becomeDialog [data-close]', 'close');
  if (w.listOpened) {
    if (!(await list.isVisible())) await p.press('#townStepsBtn', 'the list');
    await p.press('#firstDayDialog li[data-step="road"] button', 'Show me: road');
  } else await p.press('#journalRoadsBtn', 'Your road');
  await p.see('week: the roads');
  await p.press('#roadsDialog li[data-road="work"] button', 'More work');
  await p.see('week: the road marked');
  Object.assign(w, await cl(() => {
    const c = window.Crownless.campaign;
    return { road: c.story.guide.road, day: Math.floor(c.day), gold: c.gold, men: c.roster.length };
  }));
  if (!w.road) throw new Error('week: no road was marked');
  await p.press('#campaignDock [data-dock="road"]', 'Road');
  await p.until('map');
  await p.wait(1200);
  await p.see('week: the map, marked');
  w.taps = p.taps - from;
  row.reached = 'week';
}

/** From the main menu to the town the letter is for, its first day, and with `week` to the end of chapter 3. */
async function playOne(browser, { realm, origin, screen, seed, text, begin = 'full', week = false, out, shots, drawAll }) {
  const id = `${realm}-${origin}-${screen}${begin === 'full' ? '' : `-${begin}`}`;
  const folder = shots ? path.join(out, id) : null;
  if (folder) {
    fs.rmSync(folder, { recursive: true, force: true });
    fs.mkdirSync(folder, { recursive: true });
  }
  const ctx = await browser.newContext({ ...SCREENS[screen], serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const row = { realm, origin, screen, seed, ...(begin === 'full' ? {} : { begin }), taps: {}, reached: 'menu' };
  const p = new Player(page, Boolean(SCREENS[screen].hasTouch), folder);
  try {
    await page.addInitScript(pagePrepare, { seed: seed * 7919 + REALMS.indexOf(realm) * 101 + ALL_ORIGINS.indexOf(origin), settings: { ...SETTINGS, textSize: text }, start: START.getTime() });
    await page.goto(`http://127.0.0.1:${PORT}/index.html`);
    await page.evaluate(() => document.fonts.ready.then(() => undefined)); // goto has waited for the scripts
    await page.evaluate(pageProbe, { CLEAR, drawAll });
    await p.until('title');
    await p.wait(500);
    await p.see('main menu');
    await p.press('#primaryBtn', 'New game');
    await p.until('create');
    // The kingdom and the origin, unless they are already the ones chosen.
    const names = await page.evaluate(([r, o]) => {
      const CL = window.Crownless;
      return { realm: CL.realm.faction(r).short, origin: CL.content.get('origins', o).name, ready: [CL.story.defaultRealm() === r, o === 'farmhand'] };
    }, [realm, origin]);
    await p.see('creation');
    row.skipOffered = await page.locator('[data-begin="skip"]').isVisible();
    // P17-04: the recommended captain begins from the first screen; anyone else goes through the four steps.
    const own = !names.ready[0] || !names.ready[1];
    if (own) await p.press('#secondaryBtn', 'Make my own');
    if (!names.ready[0]) await p.press(page.locator('#realmChoices button', { hasText: names.realm }), `kingdom: ${names.realm}`);
    if (!names.ready[1]) await p.press(page.locator('#bgChoices button', { hasText: names.origin }), `origin: ${names.origin}`);
    for (let i = 0; own && i < 3; i++) await p.press('#primaryBtn', 'Next');
    if (begin !== 'full') await p.press(`[data-begin="${begin}"]`, `how to begin: ${begin}`);
    await p.press('#primaryBtn', own ? 'Begin' : 'Start with a recommended captain');
    await p.until(['settlement', 'town']);
    row.taps.village = p.taps;
    row.reached = 'village';
    await p.wait(1200);
    await p.see('village');

    if (begin === 'skip') {
      await p.press('#campaignDock [data-dock="road"]', 'Road');
      await p.until('map');
      await p.wait(1200);
      await p.see('map with the letter');
    } else {
      // The ask, on the village's green: the giver comes over (P17-06); then the witness by the cart, each volunteer, and out.
      await p.until('talk', 20_000);
      for (let i = 0; i < 8 && (await p.mode()) === 'talk'; i++) {
        await p.see(`the ask ${i + 1}`);
        await p.press('#talkOptions button', 'an answer');
      }
      await p.until('town');
      await p.wait(1200);
      await p.see('meet the witness');
      await p.tapSpot();
      await p.see('the witness');
      await p.press('#talkOptions button', 'an answer');
      await p.until(['town', 'talk']);
      await p.wait(1200);
      await p.see('gather');
      for (let i = 0; i < 3 && (await page.evaluate(() => window.Crownless.campaign.roster.length)) < 3; i++) {
        await p.tapSpot();
        await p.until('talk');
        await p.see(`gather: volunteer ${i + 1}`);
        await p.press('#talkOptions button', 'Enlist');
        await p.until(['town', 'talk']);
      }
      if (begin !== 'full') await p.wait(3000);
      if (begin === 'full' ? await p.until('talk') : (await p.mode()) === 'talk') { // P17-08: the witness offers the drill; this player says they know it
        await p.wait(1200);
        await p.see('the drill offered');
        await p.press(page.locator('#talkOptions button', { hasText: 'I know this' }), 'I know this');
      }
      await p.until('town');
      await p.wait(1200);
      await p.see('ready to leave');
      await p.tapSpot();
      await p.until('map');
      row.taps.map = p.taps;
      row.reached = 'map';
      await p.wait(1200);
      const open = await p.see('map opens');
      if (open.card) {
        await p.press('#tipOk', 'Got it');
        p.taps--; // only to see the map without it; counted again below if the card was in the way
        p.tapLog.pop();
        if (open.goal?.underCard) p.note('Got it (the card was over the goal)');
        await p.wait(3000); // the opening message gone
        await p.see('map, first card closed');
      }
      await p.tapGoal();
      await p.ride();
      await p.wait(1200);
      await p.see('encounter');
      await p.press('#encounterOptions button', 'Go in');
      if ((await p.until(['prepare', 'battle'])) === 'prepare') {
        await p.wait(1200);
        await p.see('prepare');
        await p.press(page.locator('#prepPanel button', { hasText: 'Fight' }), 'Fight');
        await p.until('battle');
      }
      row.taps.fight = p.taps;
      row.reached = 'fight';
      row.fightTries = 0;
      for (let won = false; !won && row.fightTries < 4; row.fightTries++) {
        if (row.fightTries) {
          await p.tapGoal();
          await p.until('encounter', 240_000);
          await p.press('#encounterOptions button', 'Go in');
          if ((await p.until(['prepare', 'battle'])) === 'prepare') await p.press(page.locator('#prepPanel button', { hasText: 'Fight' }), 'Fight');
        }
        await fightAsLearner(p);
        const f = await page.evaluate(() => window.__fh.fight());
        row.fight ??= fightRow(f);
        won = f.win;
        await p.until(['result', 'map', 'talk']);
        if (won) break; // P17-06: the driver speaks first
        if (!row.fightTries) {
          await p.wait(1200);
          await p.see('after the fight');
        }
        if ((await p.mode()) === 'result') await p.press('#primaryBtn', 'Continue');
        if (!won) await p.until('map');
      }
      await p.until('talk');
      for (let i = 0; i < 10 && (await p.mode()) === 'talk'; i++) {
        await p.wait(1200);
        await p.see(`the driver ${i + 1}`);
        await p.press('#talkOptions button', 'an answer');
      }
      await p.until('result');
      await p.wait(1200);
      await p.see('after the fight');
      await p.press('#primaryBtn', 'Continue');
      await p.until('map');
      row.reached = 'letter';
      await p.wait(1200);
      await p.see('map with the letter');
    }

    // To the town. A band met on the way is left alone if it lets you.
    row.met = 0;
    await rideTo(p, row, () => {
      const c = window.Crownless.campaign;
      return c.world.location === window.Crownless.story.castOf(c).home;
    }, 'the road home');
    row.taps.town = p.taps;
    row.reached = 'town';
    await p.wait(1200);
    await p.see('the town');

    // P17-09: the letter given, then the list, each step by its Show me.
    await p.press('#townMainPeople button[data-quest="q1"]', 'the letter’s person');
    for (let i = 0; i < 6 && (await p.mode()) === 'talk'; i++) {
      await p.wait(1200);
      await p.see(`the letter ${i + 1}`);
      await p.press('#talkOptions button', 'an answer');
    }
    row.taps.letter = p.taps;
    await p.wait(1200);
    if (begin === 'full') {
      await p.see('the list');
      const next = () => page.evaluate(() => window.Crownless.firstDay.steps(window.Crownless.campaign)?.steps.find((s) => s.show)?.id);
      for (let id = await next(), i = 0; id && i < 8; id = await next(), i++) {
        if (!(await page.locator('#firstDayDialog').isVisible())) await p.press('#townStepsBtn', 'the list');
        await p.press(`#firstDayDialog li[data-step="${id}"] button`, `Show me: ${id}`);
        await p.wait(1200);
        const { target } = await p.see(`Show me: ${id}`);
        if (!target?.pressable) throw new Error(`Show me: ${id} points at nothing that can be pressed`);
        await p.press(await page.evaluate(() => window.Crownless.tips.showing().control), `do it: ${id}`);
        await p.press('#campaignDock [data-dock="town"]', 'Town');
        await p.until('settlement');
    }
    Object.assign(row, await page.evaluate(() => {
      const c = window.Crownless.campaign;
      return { day: { done: window.Crownless.firstDay.TOWN.filter((x) => c.story.guide.done.includes(x)), gold: c.gold, wages: window.Crownless.upkeep.weeklyWages(c) } };
    }));
    row.taps.day = p.taps;
    row.reached = 'day';
    await p.see('the list done');
    }
    if (week) await playWeek(p, row);
  } catch (e) {
    row.stopped = String(e.message).split('\n')[0];
    if (folder) await page.screenshot({ path: path.join(folder, 'stopped.png'), scale: 'css' }).catch(() => {});
  }
  row.errors = [...errors, ...(await page.evaluate(() => (window.Crownless?.diag?.events || []).filter((e) => e.level === 'error').map((e) => e.msg)).catch(() => []))];
  row.tapLog = p.tapLog;
  row.beats = p.beats;
  await ctx.close();
  if (p.lostClicks) console.error(`${id}: ${p.lostClicks} tap(s) the browser sent no click for, given by the script`);
  return row;
}

/** The fight in a player's terms. Each prompt against its moment: the first step, blow, blow taken, contact, or the end. */
function fightRow(f) {
  const end = f.end;
  const contact = f.contact ?? end;
  const moment = { move: f.moment.move, attack: f.moment.attack, block: f.moment.block, hold: contact, charge: end };
  const prompts = {};
  for (const k of ['move', 'attack', 'block', 'hold', 'charge']) {
    const at = f.shown[k];
    prompts[k] = at == null ? null : { at: r1(at), beforeItsMoment: moment[k] == null || at <= moment[k], left: r1(end - at) };
  }
  const t = f.tally;
  return {
    win: f.win,
    walk: r1(contact),
    contact: r1(end - contact),
    blows: t.swings,
    landed: t.landed,
    blocked: t.blocks,
    taken: f.taken,
    orders: f.orders.length,
    lessons: { move: f.moment.move != null, strike: t.landed > 0, block: t.blocks > 0, order: f.orders.length > 0 },
    prompts,
    cardOver: { hero: r1(f.covered.hero), foe: r1(f.covered.foe), either: r1(f.covered.either), shown: r1(f.card) },
  };
}

// ---- The weak pilot (headless, in Node) ----

/** One first fight by a player who walks in, strikes slowly (every 1.5 s), never blocks and gives no order. */
function weakFight(seed, where = null, way = null) {
  const { takeTask, meetWitness } = require('./play-opening');
  const { newCampaign } = require('./simulate-campaign');
  const [realm, origin] = [where || REALMS[seed % REALMS.length], ALL_ORIGINS[seed % ALL_ORIGINS.length]];
  const { CL } = newCampaign(seed, origin, { realm, plain: false });
  const c = CL.campaign;
  const S = CL.story;
  takeTask(CL, c);
  meetWitness(CL, c);
  while (S.enlist(c));
  const at = c.story.cast.hideout;
  CL.world.leaveSettlement();
  Object.assign(c.world, { x: at.x, y: at.y, location: null });
  CL.parties.open(c.parties.find((x) => x.questTag === 'q0_robbers').id);
  if (way) CL.drill.goBy(way, c); // P17-17: the front or the back
  CL.parties.attack();
  const g = CL.game;
  if (g.mode !== 'battle') throw new Error(`seed ${seed}: no battle (${g.mode})`);
  g.paused = false;
  let next = 0;
  for (let i = 0; i < 30_000 && g.mode === 'battle'; i++) {
    const h = g.hero;
    const foe = g.enemies.filter((e) => e.alive).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0];
    if (foe && h.alive) {
      const [dx, dy] = [foe.x - h.x, foe.y - h.y];
      const d = Math.hypot(dx, dy) || 1;
      const near = d <= (h.reach || 40) * 0.8;
      g.joystick = near && CL.units.inArc(h, foe, CL.units.ARC.attack) ? { x: 0, y: 0 } : { x: dx / d, y: dy / d };
      if (near && g.t >= next) {
        CL.combat.queueAttack();
        next = g.t + 1.5;
      }
    }
    if (g.paused) CL.tips.dismiss();
    g.paused = false;
    CL.combat.update(0.02);
  }
  if (g.mode === 'battle') throw new Error(`seed ${seed}: the fight did not end`);
  return { seed, realm, origin, win: Boolean(g.result?.win), contact: g.t - (g.timing.firstContact ?? g.t) };
}

/** Many of them, over a few processes; each is seeded alone, so how they are shared out changes nothing. */
async function weakFights(seeds, n = 3) {
  const parts = Array.from({ length: n }, (_, k) => seeds.filter((_, i) => i % n === k)).filter((p) => p.length);
  const done = await Promise.all(parts.map((part) => new Promise((ok, fail) => {
    const child = fork(__filename, ['--weak', part.join(',')], { stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
    let got = null;
    child.on('message', (m) => (got = m));
    child.on('exit', (code) => (got ? ok(got) : fail(new Error(`the weak pilot's process ended (${code})`))));
  })));
  return done.flat().sort((a, b) => a.seed - b.seed);
}

// ---- The report ----

const beat = (row, name) => row.beats.find((b) => b.beat === name);
/** The cards on a start's way that hide what they name, the goal, the hero, a foe or a control. */
const covering = (row) => row.beats.filter((b) => b.covers.length);

function table(rows) {
  return rows.map((r) => {
    const [open, bare] = [beat(r, 'map opens'), beat(r, 'map, first card closed')];
    const f = r.fight;
    const under = (g) => (!g ? '-' : g.under.length ? g.under.join(' ') : !g.onScreen ? 'off screen' : 'no');
    return {
      kingdom: r.realm,
      screen: r.screen,
      origin: r.origin,
      'goal under card': open?.goal ? (open.goal.underCard ? 'YES' : open.goal.cardTouches ? 'touches' : 'no') : '-',
      'goal under panel': under(bare?.goal || open?.goal),
      'nearest panel px': (bare?.goal || open?.goal)?.nearest?.gap ?? '-',
      'cards covering': covering(r).length,
      'walk s': f?.walk ?? '-',
      'contact s': f?.contact ?? '-',
      'blows/landed': f ? `${f.blows}/${f.landed}` : '-',
      'blocked/taken': f ? `${f.blocked}/${f.taken}` : '-',
      orders: f?.orders ?? '-',
      'card over fighters s': f?.cardOver.either ?? '-',
      'taps village/map/fight/town': ['village', 'map', 'fight', 'town'].map((k) => r.taps[k] ?? '-').join('/'),
      reached: r.stopped ? `${r.reached}: ${r.stopped.slice(0, 40)}` : r.reached,
    };
  });
}

/** The rows of docs/PHASE-17-VALIDATION.md's first table. A start is a kingdom on a screen, whatever the origin. */
function summary(rows, weak) {
  const out = {};
  const count = (screen, test) => {
    const of = new Set(rows.filter((r) => r.screen === screen).map((r) => r.realm));
    return `${[...of].filter((realm) => rows.some((r) => r.screen === screen && r.realm === realm && test(r))).length} of ${of.size}`;
  };
  const all = rows.flatMap((r) => r.beats.map((b) => ({ ...b, who: `${r.realm} ${r.origin} ${r.screen}` })));
  const span = (xs) => (xs.length ? `${Math.min(...xs)} to ${Math.max(...xs)}` : '-');
  const fights = rows.map((r) => r.fight).filter(Boolean);
  out['Taps, menu to village: as it opens (nothing chosen)'] = span(rows.filter((r) => r.realm === 'valedorn' && r.origin === 'farmhand' && r.taps.village).map((r) => r.taps.village));
  out['Taps, menu to village: kingdom and origin chosen'] = span(rows.filter((r) => r.realm !== 'valedorn' && r.origin !== 'farmhand' && r.taps.village).map((r) => r.taps.village));
  out['Taps to the map, the fight, the town'] = ['map', 'fight', 'town'].map((k) => span(rows.map((r) => r.taps[k]).filter((x) => x != null))).join(' · ');
  const days = rows.map((r) => r.day).filter(Boolean);
  if (days.length) out['First day: lists done, taps, crowns left, first week payable'] = `${days.filter((d) => d.done.length === 4).length} of ${rows.length} · ${span(rows.map((r) => r.taps.day).filter((x) => x != null))} · ${span(days.map((d) => d.gold))} · ${days.filter((d) => d.gold >= d.wages).length}`;
  out['Skip the opening offered to a new player'] = rows.some((r) => r.skipOffered) ? 'yes' : 'no';
  const speech = all.filter((b) => b.speechWords).sort((a, b) => b.speechWords - a.speechWords)[0];
  const card = all.filter((b) => b.card).sort((a, b) => b.card.words - a.card.words)[0];
  out['Longest speech, words'] = speech ? `${speech.speechWords} (${speech.beat}, ${speech.who})` : '-';
  out['Longest card, words'] = card ? `${card.card.words} (${card.card.title}, ${card.beat})` : '-';
  out['Most cards on screen at once'] = Math.max(0, ...all.map((b) => b.cards));
  for (const screen of Object.keys(SCREENS)) {
    if (!rows.some((r) => r.screen === screen)) continue;
    const goal = (r, name) => beat(r, name)?.goal;
    const bare = (r) => goal(r, 'map, first card closed') || goal(r, 'map opens'); // no card came: the map as it opened
    out[`${screen}: starts with a card covering something it should not`] = count(screen, (r) => covering(r).length > 0 || r.fight?.cardOver.either > 0);
    out[`${screen}: … its own target`] = count(screen, (r) => r.beats.some((b) => b.covers.some((c) => c.startsWith('target'))));
    out[`${screen}: … a living fighter while time runs`] = count(screen, (r) => r.fight?.cardOver.either > 0);
    out[`${screen}: goal covered as the map opens, card or panel`] = count(screen, (r) => goal(r, 'map opens') && (goal(r, 'map opens').underCard || !goal(r, 'map opens').tappable));
    out[`${screen}: … or by the next card, before it is tapped`] = count(screen, (r) => ['map opens', 'map, first card closed'].some((b) => goal(r, b) && !goal(r, b).tappable));
    out[`${screen}: goal under a panel, whatever the cards`] = count(screen, (r) => bare(r)?.under.length);
    out[`${screen}: goal ${CLEAR} px clear of every panel, whatever the cards`] = count(screen, (r) => bare(r)?.clear);
    out[`${screen}: the town of the letter covered, card or panel`] = count(screen, (r) => goal(r, 'map with the letter') && !goal(r, 'map with the letter').tappable);
  }
  const missing = [...new Set(all.filter((b) => b.missing.length).map((b) => `${b.card.title}: ${b.missing.join(', ')}`))];
  out['Cards naming a control that is not there'] = missing.length ? missing.join(' | ') : 'none';
  out['Contact, s'] = span(fights.map((f) => f.contact));
  out['Walk, s'] = span(fights.map((f) => f.walk));
  out['Fights where each lesson was done'] = `${['move', 'strike', 'block', 'order'].map((k) => `${k} ${fights.filter((f) => f.lessons[k]).length}`).join(', ')} (of ${fights.length})`;
  out['Fights with all four lessons done'] = `${fights.filter((f) => Object.values(f.lessons).every(Boolean)).length} of ${fights.length}`;
  out['Prompts: shown, before their moment'] = ['move', 'attack', 'block', 'hold', 'charge'].map((k) => {
    const shown = fights.map((f) => f.prompts[k]).filter(Boolean);
    return `${k} ${shown.length}, ${shown.filter((x) => x.beforeItsMoment).length}`;
  }).join(' · ');
  out['First fight won by the learner'] = `${fights.filter((f) => f.win).length} of ${fights.length}`;
  if (weak?.length) out['Weak pilot’s wins'] = `${weak.filter((w) => w.win).length} of ${weak.length}`;
  return out;
}

async function run({ realms = REALMS, origins = ['farmhand', 'traveller'], screens = Object.keys(SCREENS), seed = 1, text = 'normal', begin = 'full', week = false, jobs = Math.max(1, Math.min(6, Math.floor(os.cpus().length / 2))), fights = 100, out = path.join(ROOT, 'test-results', 'first-hour'), shots = true, drawAll = false } = {}) {
  const { chromium } = require('@playwright/test');
  fs.mkdirSync(out, { recursive: true });
  const list = [];
  for (const screen of screens) for (const realm of realms) for (const origin of origins) list.push({ realm, origin, screen, seed, text, begin, week, out, shots, drawAll });
  const rows = new Array(list.length);
  const server = spawn(process.execPath, [path.join(ROOT, 'scripts/static-server.js'), String(PORT)], { stdio: 'ignore' });
  let gone = false;
  const weakly = weakFights(Array.from({ length: fights }, (_, i) => seed * 1000 + i));
  weakly.catch(() => {}); // reported where it is awaited
  server.on('exit', () => (gone = true));
  const browsers = [];
  try {
    await new Promise((r) => setTimeout(r, 500));
    if (gone) throw new Error(`port ${PORT} is in use: stop what runs there, or set CROWNLESS_TEST_PORT`);
    let next = 0;
    await Promise.all(Array.from({ length: Math.min(jobs, list.length) }, async () => {
      const browser = await chromium.launch(); // one each, so they use the machine's cores
      browsers.push(browser);
      while (next < list.length) {
        const i = next++;
        rows[i] = await playOne(browser, list[i]);
        console.error(`${rows[i].realm} ${rows[i].origin} ${rows[i].screen}: ${rows[i].stopped || rows[i].reached}`);
      }
    }));
  } finally {
    await Promise.all(browsers.map((b) => b.close()));
    server.kill();
  }
  const weak = await weakly;
  const digest = crypto.createHash('sha1').update(JSON.stringify([rows, weak])).digest('hex').slice(0, 12);
  const result = { seed, digest, summary: summary(rows, weak), rows, weak };
  fs.writeFileSync(path.join(out, 'first-hour.json'), `${JSON.stringify(result, null, 2)}\n`);
  return result;
}

if (require.main === module && process.argv[2] === '--weak') {
  process.send(process.argv[3].split(',').map((x) => weakFight(Number(x))), () => process.exit(0));
} else if (require.main === module) {
  const args = process.argv.slice(2);
  const opt = (name) => {
    const i = args.indexOf(name);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const list = (name, known) => {
    const v = opt(name)?.split(',');
    const odd = v?.find((x) => !known.includes(x));
    if (odd) throw new Error(`${name}: ${odd} is not one of ${known.join(', ')}`);
    return v;
  };
  const num = (name) => (opt(name) == null ? undefined : Number(opt(name)));
  const began = Date.now();
  run({
    realms: list('--realms', REALMS), origins: list('--origins', ALL_ORIGINS), screens: list('--screens', Object.keys(SCREENS)),
    text: list('--text', ['small', 'normal', 'large', 'larger'])?.[0], seed: num('--seed'), jobs: num('--jobs'), fights: num('--fights'), begin: list('--begin', ['full', 'story', 'skip'])?.[0], week: args.includes('--week'), out: opt('--out'), shots: !args.includes('--no-shots'), drawAll: args.includes('--draw-all'),
  }).then((r) => {
    if (args.includes('--json')) console.log(JSON.stringify(r, null, 2));
    else {
      console.table(table(r.rows));
      const cards = {};
      for (const row of r.rows) {
        for (const b of covering(row)) {
          const k = `${row.screen} · ${b.beat} · card ${b.card.id} over ${b.covers.join(', ')}`;
          cards[k] ||= new Set();
          cards[k].add(row.realm);
        }
      }
      console.log('\nCards that cover something, and in how many kingdoms:');
      for (const [k, v] of Object.entries(cards)) console.log(`  ${v.size}  ${k}`);
      console.log('');
      for (const [k, v] of Object.entries(r.summary)) console.log(`${k}: ${v}`);
      for (const row of r.rows) if (row.week) console.log(`Chapter 3, ${row.realm} ${row.origin} ${row.screen}: ${JSON.stringify(row.week)}${row.stopped ? ` STOPPED ${row.stopped}` : ''}`);
      for (const row of r.rows) if (row.errors.length) console.log(`Errors, ${row.realm} ${row.origin} ${row.screen}: ${row.errors.join(' | ')}`);
      console.log(`\nSeed ${r.seed}, digest ${r.digest}, ${Math.round((Date.now() - began) / 1000)} s`);
    }
    if (r.rows.some((row) => row.stopped || row.errors.length)) process.exitCode = 1;
  }).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}

module.exports = { run, summary, table, fightRow, weakFight, wordsIn, REALMS };
