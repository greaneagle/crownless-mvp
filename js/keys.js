/* Crownless keys (P17-24): which key does what, on this device.
 *
 * An action has two keys at most. A key does one thing at a time: where two actions could be asked for on the
 * same screen (`where`), giving one the other's key takes it away there, and Settings says so. The rest of the
 * game never sees the player's own keys: js/input.js turns each into its action, and a held one into the key the
 * battle and the map have always read (`canon`), so the rules know nothing of this.
 *
 * Keys are known by their place on the board (KeyboardEvent.code), so another country's board plays the same,
 * and are named by what is printed there where the browser can say (`label`).
 * Texts name them by tokens, filled in by `fill`: {k:charge} the key, {walk} and {walkKeys} the four to walk
 * with, {hold:block} and {hold:draw} "hold" or "press", {let:draw} "let go" or "press again".
 * Esc, Enter and F3 are fixed: they leave, press and open the logs everywhere. */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const BATTLE = ['battle'];
  const FEET = ['battle', 'town'];
  const MAP = ['map'];
  const PAGES = ['map', 'town', 'menu'];
  /** id → its name in Settings, its group there, the screens it works on, and its keys to begin with. */
  const ACTIONS = {
    up: { name: 'Walk up', group: 'Walking', where: FEET, keys: ['KeyW', 'ArrowUp'] },
    left: { name: 'Walk left', group: 'Walking', where: FEET, keys: ['KeyA', 'ArrowLeft'] },
    down: { name: 'Walk down', group: 'Walking', where: FEET, keys: ['KeyS', 'ArrowDown'] },
    right: { name: 'Walk right', group: 'Walking', where: FEET, keys: ['KeyD', 'ArrowRight'] },
    talk: { name: 'Talk', group: 'Walking', where: ['town'], keys: ['KeyE', 'Space'] },
    attack: { name: 'Attack, or draw a bow', group: 'Fighting', where: BATTLE, keys: ['Space', null] },
    block: { name: 'Block', group: 'Fighting', where: BATTLE, keys: ['ShiftLeft', 'ShiftRight'] },
    switch: { name: 'Switch weapon', group: 'Fighting', where: BATTLE, keys: ['KeyQ', null] },
    dismount: { name: 'Get off your horse', group: 'Fighting', where: BATTLE, keys: ['KeyX', null] },
    overview: { name: 'The whole field', group: 'Fighting', where: BATTLE, keys: ['KeyM', null] },
    look: { name: 'The whole field, while held', group: 'Fighting', where: BATTLE, keys: ['Tab', null] },
    battleZoom: { name: 'Zoom the battle', group: 'Fighting', where: BATTLE, keys: ['KeyZ', null] },
    orders: { name: 'Open orders', group: 'Orders', where: BATTLE, keys: ['KeyO', null] },
    follow: { name: 'Follow', group: 'Orders', where: BATTLE, keys: ['KeyF', null] },
    hold: { name: 'Hold', group: 'Orders', where: BATTLE, keys: ['KeyH', null] },
    charge: { name: 'Charge', group: 'Orders', where: BATTLE, keys: ['KeyC', null] },
    rally: { name: 'Rally', group: 'Orders', where: BATTLE, keys: ['KeyR', null] },
    infantry: { name: 'Pick the infantry', group: 'Orders', where: BATTLE, keys: ['Digit1', null] },
    archer: { name: 'Pick the archers', group: 'Orders', where: BATTLE, keys: ['Digit2', null] },
    cavalry: { name: 'Pick the cavalry', group: 'Orders', where: BATTLE, keys: ['Digit3', null] },
    infantry2: { name: 'Pick the second infantry', group: 'Orders', where: BATTLE, keys: ['Digit4', null] },
    archer2: { name: 'Pick the second archers', group: 'Orders', where: BATTLE, keys: ['Digit5', null] },
    cavalry2: { name: 'Pick the second cavalry', group: 'Orders', where: BATTLE, keys: ['Digit6', null] },
    wait: { name: 'Wait, or stop', group: 'The map', where: MAP, keys: ['Space', null] },
    hide: { name: 'Hide in the forest', group: 'The map', where: MAP, keys: ['KeyH', null] },
    centre: { name: 'Back to your company', group: 'The map', where: MAP, keys: ['KeyC', null] },
    zoomIn: { name: 'Zoom in', group: 'The map', where: MAP, keys: ['Equal', 'NumpadAdd'] },
    zoomOut: { name: 'Zoom out', group: 'The map', where: MAP, keys: ['Minus', 'NumpadSubtract'] },
    panUp: { name: 'Look up', group: 'The map', where: MAP, keys: ['ArrowUp', null] },
    panLeft: { name: 'Look left', group: 'The map', where: MAP, keys: ['ArrowLeft', null] },
    panDown: { name: 'Look down', group: 'The map', where: MAP, keys: ['ArrowDown', null] },
    panRight: { name: 'Look right', group: 'The map', where: MAP, keys: ['ArrowRight', null] },
    town: { name: 'Town', group: 'The bar', where: PAGES, keys: ['Digit1', null] },
    road: { name: 'Road', group: 'The bar', where: PAGES, keys: ['Digit2', null] },
    company: { name: 'Company', group: 'The bar', where: PAGES, keys: ['Digit3', null] },
    hero: { name: 'Hero', group: 'The bar', where: PAGES, keys: ['Digit4', null] },
    journal: { name: 'Journal', group: 'The bar', where: PAGES, keys: ['Digit5', null] },
  };
  const WALK = ['up', 'left', 'down', 'right'];
  const IDS = Object.keys(ACTIONS);
  const NONE = 'no key';

  // Fixed keys, those the browser or the system takes, and those that do not say when they are let go.
  const REFUSED = /^(Escape|Enter|NumpadEnter|F\d+|Control|Alt|Meta|OS|ContextMenu|CapsLock|NumLock|ScrollLock|PrintScreen|Pause|Fn|Power|Sleep|WakeUp|Audio|Media|Browser|Launch|Volume|Unidentified)/;
  const allowed = (code, id) => typeof code === 'string' && /^[A-Z][A-Za-z0-9]{1,23}$/.test(code) && !REFUSED.test(code)
    && (code !== 'Tab' || ACTIONS[id].where === BATTLE); // elsewhere Tab goes from button to button

  /** The player's own choices, by action (only what differs from the start): Settings' `keys`. */
  const own = () => CL.settings?.get?.('keys') || {};
  const keysOf = (id, mine = own()) => mine[id] || ACTIONS[id].keys;
  const meet = (a, b) => ACTIONS[a].where.some((w) => ACTIONS[b].where.includes(w));

  /** Only what is known, allowed and no other action's on the same screen; two keys each. @param {any} raw */
  function sanitize(raw) {
    const r = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const out = {};
    for (const id of IDS) {
      if (!Array.isArray(r[id])) continue;
      const pair = [0, 1].map((i) => (allowed(r[id][i], id) ? r[id][i] : null));
      if (pair[1] === pair[0]) pair[1] = null;
      if (pair.join() !== ACTIONS[id].keys.join()) out[id] = pair;
    }
    // A key two actions claim on one screen stays with the one that asked for it, or else the first of them.
    const taken = [];
    for (const id of [...IDS.filter((x) => out[x]), ...IDS.filter((x) => !out[x])]) {
      const pair = keysOf(id, out).map((code) => (code && !taken.some((t) => t.code === code && meet(t.id, id)) ? code : null));
      if (pair.join() !== keysOf(id, out).join()) out[id] = pair;
      for (const code of pair) if (code) taken.push({ code, id });
    }
    return Object.fromEntries(IDS.filter((id) => out[id]).map((id) => [id, out[id]]));
  }

  /** Give an action a key in one of its two places (null clears it). Returns the actions that lost it, or null if the key cannot be used. */
  function assign(id, slot, code) {
    if (code !== null && !allowed(code, id)) return null;
    const next = Object.fromEntries(IDS.map((x) => [x, [...keysOf(x)]]));
    const lost = [];
    if (code) {
      for (const x of IDS) {
        const i = next[x].indexOf(code);
        if (i < 0 || (x !== id && !meet(x, id))) continue;
        next[x][i] = null;
        if (x !== id) lost.push(x);
      }
    }
    next[id][slot] = code;
    save(next);
    return lost;
  }

  function save(next) {
    CL.settings.set('keys', sanitize(next));
    refresh();
  }
  const reset = () => save({});

  /** The screen a key is pressed on. */
  const place = (mode) => (mode === 'battle' || mode === 'town' || mode === 'map' ? mode : 'menu');

  /** What a key asks for on this screen, or null. */
  function actionFor(code, mode) {
    const w = place(mode);
    const mine = own();
    return IDS.find((id) => ACTIONS[id].where.includes(w) && keysOf(id, mine).includes(code)) || null;
  }

  /** The key the game's own code reads for a held action: its first to begin with, or its second for the second. */
  function canon(id, code) {
    const [a, b] = ACTIONS[id].keys;
    return (keysOf(id).indexOf(code) === 1 && b) || a;
  }

  // ---- What a key is called ----

  const NAMES = {
    Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Shift', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
    Minus: '−', Equal: '+', NumpadAdd: 'Num +', NumpadSubtract: 'Num −', NumpadMultiply: 'Num ×', NumpadDivide: 'Num ÷', NumpadDecimal: 'Num .',
    Comma: ',', Period: '.', Slash: '/', Semicolon: ';', Quote: '’', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Backquote: '`', IntlBackslash: '<',
    PageUp: 'Page Up', PageDown: 'Page Down',
  };
  let layout = null; // what is printed on this board, where the browser says (Chromium)
  const seen = {}; // …and elsewhere, the letters it has typed

  /** A letter's or a sign's place, whose print differs from country to country. */
  const PRINTED = /^(Key[A-Z]|Bracket(Left|Right)|Semicolon|Quote|Comma|Period|Slash|Backslash|Backquote|IntlBackslash)$/;

  function label(code) {
    if (!code) return '';
    if (PRINTED.test(code)) {
      const c = layout?.get(code) || seen[code];
      if (c && c.trim().length === 1) return c.toUpperCase();
    }
    return NAMES[code] || code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ');
  }

  /** The two Shifts apart, for Settings, where each has a place of its own. */
  const longLabel = (code) => (code === 'ShiftLeft' ? 'Left Shift' : code === 'ShiftRight' ? 'Right Shift' : label(code));

  /** An action's first key, by name. */
  const of = (id) => label(keysOf(id).find(Boolean)) || NONE;
  /** Before a word on a button: "F ", or nothing where no key is left. */
  const mark = (id) => (of(id) === NONE ? '' : `${of(id)} `);
  /** Both of them: "E / Space". */
  const both = (id) => [...new Set(keysOf(id).filter(Boolean).map(label))].join(' / ') || NONE;

  /** A key typed: remember what it prints, for the browsers that do not say. @param {KeyboardEvent} e */
  function learn(e) {
    if (layout || !PRINTED.test(e.code || '') || e.key?.length !== 1 || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey) return;
    const c = e.key.toUpperCase();
    if (label(e.code) === c) return;
    seen[e.code] = c;
    refresh();
  }

  function bind() {
    try {
      root.navigator?.keyboard?.getLayoutMap?.().then((m) => {
        layout = m;
        refresh();
      }).catch(() => {}); // not in this page: the letters are learned as they are typed
    } catch {
      // the same
    }
    refresh();
  }

  // ---- In words ----

  const pressed = (what) => Boolean(CL.settings?.get?.(what === 'draw' ? 'drawPress' : 'blockPress'));
  const cap = (s, like) => (/^[A-Z]/.test(like) ? s[0].toUpperCase() + s.slice(1) : s);

  function walk(long) {
    const row = (i) => WALK.map((id) => keysOf(id)[i]);
    const [a, b] = [row(0), row(1)];
    const say = (r) => (r.every((c, i) => c === ACTIONS[WALK[i]].keys[1]) ? 'the arrow keys' : r.map((c) => label(c) || '–').join(' '));
    const rows = [a, b].filter((r) => r.every(Boolean));
    if (!rows.length) return WALK.map(of).join(' ');
    return (long ? rows : rows.slice(0, 1)).map(say).join(' or ');
  }

  /** Put the player's own keys in a text. @param {string} text */
  function fill(text) {
    if (typeof text !== 'string' || !text.includes('{')) return text;
    return text
      .replace(/\{k:(\w+)\}/g, (t, id) => (ACTIONS[id] ? of(id) : t))
      .replace(/\{both:(\w+)\}/g, (t, id) => (ACTIONS[id] ? both(id) : t))
      .replace(/\{walk\}/g, () => walk(true))
      .replace(/\{walkKeys\}/g, () => walk(false))
      .replace(/\{([Hh]old):(block|draw)\}/g, (_, w, what) => cap(pressed(what) ? 'press' : 'hold', w))
      .replace(/\{([Ll]et):draw\}/g, (_, w) => cap(pressed('draw') ? 'press again' : 'let go', w));
  }

  /** The keys on the buttons (data-does), and in the notes that come up over them (data-hint-title) or beside them (data-hint-text). */
  function refresh() {
    const d = root.document;
    if (!d?.querySelectorAll) return;
    for (const b of d.querySelectorAll('[data-does]')) b.dataset.key = of(b.dataset.does);
    for (const b of d.querySelectorAll('[data-hint-title]')) b.title = fill(b.dataset.hintTitle);
    for (const b of d.querySelectorAll('[data-hint-text]')) b.textContent = fill(b.dataset.hintText).replace(`${NONE} `, '');
  }

  CL.keys = { ACTIONS, WALK, NONE, allowed, keysOf, sanitize, assign, reset, actionFor, canon, label, longLabel, of, mark, both, learn, bind, fill, refresh };
})(typeof window !== 'undefined' ? window : globalThis);
