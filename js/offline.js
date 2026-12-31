/* Crownless offline play (P17-32): the page's side of the service worker (scripts/site/sw.js).
 * Only the published site has the worker: scripts/make-site.js marks its page. Anywhere else (a local server, a
 * page opened from a file) this does nothing.
 * - After one visit the game opens without a connection, with the faces already met.
 * - A new version is fetched quietly and offered on the main menu only. Nothing changes until it is pressed, so
 *   never in a fight. A second tab goes on as it is, and finds the offer on its own main menu. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const $ = (id) => root.document.getElementById(id);
  const CHECK_MS = 60 * 60 * 1000; // an installed game can stay open for days: ask again when it is looked at
  const LINES = {
    getting: 'Getting ready to play without a connection…',
    ready: 'Ready to play without a connection. Faces you have not met yet look plainer until you are online again.',
    failed: 'Not ready to play without a connection yet. The game tries again at your next visit.',
  };

  let reg = null;
  let state = ''; // '' where there is no worker
  let offered = false;
  let asked = false;
  let checked = 0;

  function show() {
    $('titleUpdateBtn').classList.toggle('hidden', !offered);
    $('offlineNote').textContent = LINES[state] || '';
    $('offlineNote').classList.toggle('hidden', !state);
  }

  function watch(worker) {
    const first = !reg.active;
    worker.addEventListener('statechange', () => {
      if (worker.state === 'installed' && !first) offered = true;
      if (worker.state === 'activated') state = 'ready';
      if (worker.state === 'redundant' && first && state === 'getting') state = 'failed';
      show();
    });
  }

  /** The main menu's button: change to the new version, then load the page again. */
  function update() {
    if (!offered || asked || CL.game.mode !== 'title') return false;
    asked = true;
    reg.waiting?.postMessage({ type: 'update' });
    // The change of worker reloads the page (below); if it was changed already by another tab, this does.
    root.setTimeout(() => root.location.reload(), reg.waiting ? 4000 : 0);
    return true;
  }

  function check() {
    if (!reg || root.document.visibilityState !== 'visible' || Date.now() - checked < CHECK_MS) return;
    checked = Date.now();
    reg.update().catch(() => {}); // no connection: next time
  }

  function start() {
    const workers = root.navigator?.serviceWorker;
    if (!root.document?.querySelector?.('meta[name="crownless-site"]') || !workers || !/^http/.test(root.location.protocol)) return;
    let had = Boolean(workers.controller);
    $('titleUpdateBtn').onclick = update;
    workers.addEventListener('controllerchange', () => {
      if (asked) return root.location.reload();
      state = 'ready';
      if (had) offered = true; // another tab changed the version
      else {
        had = true;
        workers.controller?.postMessage({ type: 'keep', urls: CL.gfx.vectors.urls() });
      }
      show();
    });
    workers
      .register('sw.js', { updateViaCache: 'none' })
      .then((r) => {
        reg = r;
        checked = Date.now();
        state = reg.active ? 'ready' : 'getting';
        offered ||= Boolean(reg.waiting && reg.active);
        if (reg.installing) watch(reg.installing);
        reg.addEventListener('updatefound', () => reg.installing && watch(reg.installing));
        show();
      })
      .catch((e) => {
        CL.diag?.log('warn', 'No offline play', { error: String(e) });
        state = workers.controller ? 'ready' : 'failed';
        show();
      });
    root.document.addEventListener('visibilitychange', check);
  }

  CL.offline = { start, update, status: () => ({ state, offered }) };
  if (root.document?.readyState === 'complete') start();
  else root.addEventListener?.('load', start); // after the game: its own files come first
})(typeof window !== 'undefined' ? window : globalThis);
