// @ts-check
/* Crownless core: namespace, constants, math helpers and diagnostics log.
 * Classic script — every module attaches to window.Crownless (CL). */
(function (root) {
  'use strict';
  root.Crownless = root.Crownless || /** @type {CrownlessNS} */ ({}); // filled in by every module below
  const CL = root.Crownless;

  CL.BUILD = '9.33.0';

  /**
   * Developer tools (the Logs and Debug buttons) show on a local dev server, and on any build when the
   * page is opened with ?dev (remembered on this device; ?dev=0 turns them off again). F3 always
   * opens the diagnostics panel, so players can still export a report.
   */
  CL.dev = (() => {
    const loc = root.location;
    if (!loc) return false;
    try {
      const q = new URLSearchParams(loc.search).get('dev');
      if (q !== null) root.localStorage.setItem('crownless_dev', q === '0' ? '0' : '1');
      const kept = root.localStorage.getItem('crownless_dev');
      if (kept !== null) return kept === '1';
    } catch {
      // storage blocked: fall back to the host check
    }
    return /^(localhost|127.0.0.1|[::1])$/.test(loc.hostname);
  })();
  CL.SAVEKEY = 'crownless_v03_party';
  CL.W = 960; // one screen, as the rules measure it: arenas, sight, spawns
  CL.H = 540;
  /** P17-23: what the screen shows, in the same units: as wide as a phone held sideways, never less than one screen. Drawing and taps only; no rule reads it. */
  CL.view = { w: CL.W, h: CL.H };

  CL.util = {
    rand: (a, b) => a + Math.random() * (b - a),
    clamp: (n, a, b) => Math.min(b, Math.max(a, n)),
    dist: (a, b) => Math.hypot(a.x - b.x, a.y - b.y),
    normalize(x, y) {
      const l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    },
  };

  /**
   * A name for `n` of them, for every screen (P17-01): Levy → Levies, Footman → Footmen, Hunter → Hunters;
   * a militia is one word for one or many.
   * @param {string} name @param {number} n
   */
  CL.plural = (name, n) => {
    if (n === 1 || /militia$/i.test(name)) return name;
    if (/man$/i.test(name)) return `${name.slice(0, -2)}en`;
    if (/[^aeiou]y$/.test(name)) return `${name.slice(0, -1)}ies`;
    return /(s|x|z|ch|sh)$/.test(name) ? `${name}es` : `${name}s`; // Huntress → Huntresses
  };
  /** "1 day", "2 days": a number with its word (P17-01). @param {number} n @param {string} one */
  CL.count = (n, one) => `${n} ${CL.plural(one, n)}`;

  const MAX_EVENTS = 800;

  CL.diag = {
    events: [],
    errors: [],
    fps: 0,
    frames: 0,
    simMs: 0,
    drawMs: 0,
    lastFps: performance.now(),
    started: new Date().toISOString(),
    log(level, msg, data) {
      const e = { date: new Date().toISOString(), level, msg, ...(data ? { data } : {}) };
      this.events.push(e);
      if (this.events.length > MAX_EVENTS) this.events.shift();
      if (level === 'error') console.error('[Crownless]', msg, data || '');
    },
  };

  if (typeof root.addEventListener === 'function') {
    root.addEventListener('error', (e) =>
      CL.diag.log('error', e.message, {
        file: e.filename,
        line: e.lineno,
        col: e.colno,
        stack: e.error?.stack,
      }),
    );
    root.addEventListener('unhandledrejection', (e) =>
      CL.diag.log('error', 'Unhandled promise', { reason: String(e.reason) }),
    );
  }
})(typeof window !== 'undefined' ? window : globalThis);
