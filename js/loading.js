/* Crownless loading (P16-09, D-P16i): the map and the faces made ready before they are looked at.
 * - After Continue, New game or Load a cover hides the game (`open`), and the loop (js/main.js) calls `frame`
 *   instead of the game until the work is done. It never waits for its own sake: with nothing to do it is not shown.
 * - It opens the game when the map and the faces you see first are ready and SOFT ms have gone into the rest,
 *   or at LIMIT ms whatever is missing. A slow or missing connection never holds the game back.
 * - What is left goes on quietly (`idle`): one face at a time, about a seventh of the time, on the main menu
 *   and in the menus only: never on the map, in a street or in a battle, where a hitch would show.
 * - Faces are painted by the parts they share, so a record is fetched and a base face painted once. Only
 *   finished faces are kept (js/art/portrait/rig.js, FINAL_BYTES); the records keep to the loader's budget.
 */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  const LIMIT = 6000;
  const SOFT = 3000;
  const FRAME = 40; // ms of work between two pictures of the bar
  const ASK_BYTES = 8 * 1024 * 1024; // records asked for ahead: within the loader's budget, so none is dropped unused
  const ROOM = 0.85; // of the finished faces' budget: the rest is for faces met in play
  const QUIET = new Set(['title', 'settlement', 'company', 'hero', 'roster', 'character', 'journal', 'realm', 'trade', 'contracts', 'accounts', 'talk', 'saves', 'detachments']);
  const options = { screen: true, ahead: true };

  let now = () => performance.now();
  let run = null; // the loading screen's run: { t0, mode, warmed, total, shown }
  let queue = []; // faces still to paint: { L, size, opts, group, need, parts, base }
  let planned = ''; // what the queue was made for
  let checked = -Infinity;
  let rest = 0; // the time before which `idle` does nothing
  const stats = { painted: 0, failed: 0, runs: 0, last: null };

  const P = () => CL.gfx.portrait;
  const V = () => CL.gfx.vectors;
  const painted = () => Boolean(P()) && CL.gfx.art.style().figures === 'painted';

  // ---- The faces ----

  /** Put `groups` ([{ id, need, faces: [{ L, size, opts }] }], the most wanted first) in the queue: none ready, none twice. */
  function fill(groups) {
    const seen = new Set();
    queue = [];
    for (const g of groups) {
      const jobs = [];
      for (const f of g.faces) {
        const key = P().keyFor(f.L, f.size, f.opts);
        if (seen.has(key) || P().ready(f.L, f.size, f.opts)) continue;
        seen.add(key);
        const p = P().plan(f.L, f.opts);
        jobs.push({ ...f, group: g.id, need: Boolean(g.need), parts: p.parts, base: `${p.study}|${f.L.skin}|${CL.gfx.fig.features(f.L).eyes}|${p.style}|${p.beard}` });
      }
      queue.push(...jobs.sort((a, b) => (a.base < b.base ? -1 : a.base > b.base ? 1 : 0)));
    }
    return queue.length;
  }

  /** The next jobs whose records fit the loader together; the first always. */
  function next() {
    const seen = new Set();
    const out = [];
    let bytes = 0;
    for (const j of queue) {
      for (const [g, id] of j.parts) {
        if (seen.has(`${g}/${id}`)) continue;
        seen.add(`${g}/${id}`);
        bytes += CL.gfx.vectorIndex?.[g]?.[id] || 0;
      }
      if (out.length && (bytes > ASK_BYTES || seen.size > 16)) break;
      out.push(j);
      if (out.length >= 24) break;
    }
    return out;
  }

  /** Ask for the next records without painting: the network works while the map is drawn. */
  const ask = () => next().forEach((j) => void V().prepare(j.parts));

  /** Paint faces until the clock reaches `until`, one at least. Returns how many jobs it finished with. */
  function paint(until) {
    let done = 0;
    while (queue.length && (!done || now() < until)) {
      if (!queue[0].need && P().status().finalBytes > P().FINAL_BYTES * ROOM) {
        queue = [];
        break;
      }
      let at = null;
      let state = '';
      for (const j of next()) {
        state = V().prepare(j.parts);
        if (state === 'loading') continue;
        at = j;
        break;
      }
      if (!at) break; // all on their way
      queue.splice(queue.indexOf(at), 1);
      // The hero is drawn from the canvas; everyone else is an <img>, made here too.
      if (state === 'ready' && (at.canvas ? P().canvas(at.L, at.size, at.opts) : P().url(at.L, at.size, at.opts))) stats.painted++;
      else stats.failed++; // the menu asks again, and shows the basic face if it must
      done++;
    }
    return done;
  }

  /** Plan again when the company, its look or the place has changed. */
  function refresh() {
    const c = CL.campaign;
    if (!painted() || !c?.character) {
      queue = [];
      planned = '';
      return;
    }
    const sig = CL.ui.facesSig(c);
    if (sig === planned) return;
    planned = sig;
    fill(CL.ui.facesNeeded(c));
  }

  // ---- The map ----

  /** Paint the map until `until`: how much of it is ready, 0 to 1. */
  function map(until) {
    if (CL.gfx.worldmap.variantOf() !== 'weathered') return 1; // the Original map paints its one layer in `warm`
    return CL.gfx.mapLandscape.prepare(until, CL.render.backingScale(), now);
  }

  // ---- The screen ----

  const $ = (id) => root.document.getElementById(id);
  const LINES = { map: 'Drawing the map', hero: 'Painting your hero', town: 'Painting the people here', company: 'Painting your company', others: 'Painting the faces you may meet' };

  function show(part, share) {
    run.share = Math.max(run.share, Math.min(1, share)); // the bar only moves forward
    run.part = part;
    $('loadingText').textContent = `${LINES[part] || LINES.others}…`;
    $('loadingBar').value = Math.round(run.share * 100);
  }

  /**
   * Cover the game and make it ready (js/input.js, after Continue, New game or Load has set it up).
   * Returns false when there is nothing to wait for, or nothing should: the screen is not shown then.
   */
  function open() {
    if (!options.screen || run || CL.perf?.running() || CL.game.mapStress || !['map', 'settlement', 'town', 'talk', 'journal', 'character'].includes(CL.game.mode)) return false;
    planned = '';
    refresh();
    if (!queue.some((j) => j.need) && map(now()) >= 1) return false;
    const needs = queue.filter((j) => j.need).length;
    run = { t0: now(), mode: CL.game.mode, warmed: 0, frames: 0, mapMs: null, needs, others: queue.length - needs, share: 0, map: 0, painted: stats.painted };
    stats.runs++;
    $('stage').dataset.preparing = '1';
    $('loading').classList.remove('hidden');
    show('map', 0);
    return true;
  }

  function close(why) {
    stats.last = { why, ms: now() - run.t0, left: queue.length, map: run.map, mapMs: run.mapMs, painted: stats.painted - run.painted };
    run = null;
    delete $('stage').dataset.preparing;
    $('loading').classList.add('hidden');
    CL.diag?.log('info', 'Loading done', { why, ms: Math.round(stats.last.ms), mapMs: Math.round(stats.last.mapMs ?? -1), faces: stats.last.painted, facesLeft: queue.length });
  }

  /** One frame of the loading screen, in place of the game's own (js/main.js). */
  function frame() {
    const g = CL.game;
    if (g.mode !== run.mode || CL.perf?.running() || g.mapStress) return close('left'); // a script or a Debug test went on
    const t = now();
    if (t - run.t0 >= LIMIT) return close('limit');
    if (queue.length) ask();
    if (!run.frames++) CL.render.cover(); // the picture is still: every frame's time is for the work
    else if (run.map < 1) {
      run.map = map(t + FRAME);
      if (run.map >= 1) run.mapMs = now() - run.t0;
    } else if (run.warmed < 2) {
      CL.render.warm(run.warmed++); // the towns and parties of the view, and the screen behind
      CL.render.cover();
    } else paint(t + FRAME);
    const needs = queue.filter((j) => j.need).length;
    const others = queue.length - needs;
    const part = run.map < 1 ? 'map' : (queue[0]?.group ?? 'others');
    show(part, 0.4 * run.map + (run.needs ? 0.4 * (1 - needs / run.needs) : 0.4) + (run.others ? 0.2 * (1 - others / run.others) : 0.2));
    if (run.map < 1 || run.warmed < 2) return;
    if (!queue.length) close('done');
    else if (!needs && now() - run.t0 >= SOFT) close('soft');
  }

  /** After a drawn frame of the game: go on with what is left, a face at a time, with long rests between. */
  function idle(mode) {
    if (!options.ahead || run || !QUIET.has(mode) || CL.perf?.running() || CL.game.mapStress) return;
    const t = now();
    if (t < rest) return;
    if (mode === 'title' && !CL.save.existed) return; // nobody to paint yet
    if (t - checked > 500) {
      checked = t;
      refresh();
    }
    if (!queue.length) return;
    rest = paint(t) ? now() + Math.max(50, 6 * (now() - t)) : t + 100;
  }

  CL.loading = {
    LIMIT, SOFT, options, open, frame, idle, fill, paint,
    active: () => Boolean(run),
    status: () => ({ ...stats, active: Boolean(run), left: queue.length, share: run?.share ?? null }),
    /** Tests: a fake clock and a clean slate. */
    reset: ({ clock } = {}) => {
      if (clock) now = clock;
      run = null;
      queue = [];
      planned = '';
      checked = -Infinity;
      rest = 0;
      Object.assign(stats, { painted: 0, failed: 0, runs: 0, last: null });
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
