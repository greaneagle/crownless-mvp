/* Crownless: the vector records' loader (P14-06, D-P14d; docs/PHASE-14-PLAN.md).
 * A record (art/vectors/<group>/<id>.json: a painted study as path strings and colours) is fetched the
 * first time a painted portrait needs it, never before: the street, the battle and the map ask for none.
 * - One request per record: whoever asks while it is in flight shares it.
 * - A failure leaves the caller's fallback (the bust) in place; the record is asked for again on a later
 *   open, after RETRY_MS, so a redraw on settling never starts a loop of requests.
 * - Loaded records are kept least recently used first, within MAX_BYTES of their files (the index's sizes)
 *   and MAX_RECORDS; what is compiled from a record (its Path2D) is dropped with it.
 * - When the last request in flight ends, the callers waiting (`prepare`'s `onSettle`) are called once
 *   each, so only the portraits that were waiting redraw; a 'crownless-portraits-settled' event follows.
 * Ported from the Stonebridge lab's runtime/artwork-loader.js.
 */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const G = CL.gfx;

  const BASE = 'art/vectors/';
  // About a dozen studies: a face, hair, beard and headwear for three people. (16 MB before P14-09 wrote the
  // same paths in 62% of the bytes; what a path takes once compiled did not change, so the count stays. P17-31 took half of the points out:
  // the count of records is now the bound that is met first.)
  const MAX_BYTES = 10 * 1024 * 1024;
  const MAX_RECORDS = 24;
  const RETRY_MS = 5000;

  const records = new Map(); // 'group/id' → { state: 'loading'|'ready'|'error', value, bytes, at, compiled }
  const waiting = new Set();
  const stats = { fetches: 0, failures: 0, evictions: 0, settles: 0 };
  let inflight = 0;
  let revision = 0;
  let fetcher = (url) => root.fetch(url);
  let now = () => (root.performance ? root.performance.now() : Date.now());

  const keyOf = (group, id) => `${group}/${id}`;
  const sizeOf = (group, id) => G.vectorIndex?.[group]?.[id];
  /** Is there such a record (the generated index, js/art/portrait/index.js)? */
  const has = (group, id) => sizeOf(group, id) != null;

  function touch(key, e) {
    records.delete(key);
    records.set(key, e);
  }

  /** A loaded record, or undefined (and the most recently used now). */
  function get(group, id) {
    const key = keyOf(group, id);
    const e = records.get(key);
    if (e?.state !== 'ready') return undefined;
    touch(key, e);
    return e.value;
  }

  /** What has been compiled from a loaded record (`make(value)`, once), dropped when the record is. */
  function compiled(group, id, make) {
    const e = records.get(keyOf(group, id));
    if (e?.state !== 'ready') return undefined;
    e.compiled ||= make(e.value);
    return e.compiled;
  }

  const valid = (v) => v && typeof v.silhouette === 'string' && Array.isArray(v.layers) && Array.isArray(v.underpaint);

  /**
   * Drop the least recently used loaded records past the budget: never one loading, nor one asked for
   * since the last settle (a portrait waiting for its other parts still needs it). Eviction runs only
   * when a fetch ends, never while a portrait paints.
   */
  function evict() {
    let bytes = 0;
    let count = 0;
    for (const e of records.values()) {
      if (e.state !== 'ready') continue;
      bytes += e.bytes;
      count++;
    }
    for (const [key, e] of records) {
      if (bytes <= MAX_BYTES && count <= MAX_RECORDS) break;
      if (e.state !== 'ready' || e.wanted) continue;
      records.delete(key);
      bytes -= e.bytes;
      count--;
      stats.evictions++;
    }
  }

  function settle() {
    stats.settles++;
    const callers = [...waiting];
    waiting.clear();
    for (const f of callers) {
      try {
        f();
      } catch (err) {
        root.console?.warn?.('A portrait redraw failed', err);
      }
    }
    for (const e of records.values()) e.wanted = false;
    evict();
    if (typeof root.dispatchEvent === 'function' && typeof root.Event === 'function') root.dispatchEvent(new root.Event('crownless-portraits-settled'));
  }

  /** Ask for a record: its entry ('loading', 'ready', 'error'; 'missing' when there is no such record). */
  function request(group, id) {
    const key = keyOf(group, id);
    let e = records.get(key);
    if (e && (e.state !== 'error' || now() - e.at < RETRY_MS)) {
      if (e.state === 'ready') touch(key, e);
      e.wanted = true;
      return e;
    }
    if (!has(group, id)) return { state: 'missing' };
    e = { state: 'loading', bytes: sizeOf(group, id), at: now(), wanted: true };
    records.set(key, e);
    inflight++;
    stats.fetches++;
    Promise.resolve()
      .then(() => fetcher(`${BASE}${key}.json`))
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((value) => {
        if (!valid(value)) throw new Error('not a vector record');
        e.value = value;
        e.state = 'ready';
        evict();
      })
      .catch((err) => {
        e.state = 'error';
        e.at = now();
        stats.failures++;
        root.console?.warn?.(`Could not load the painted study ${key}`, String(err));
      })
      .finally(() => {
        revision++;
        inflight--;
        if (!inflight) settle();
      });
    return e;
  }

  /**
   * Make sure every record of `parts` ([group, id] pairs) is loaded: 'ready', 'loading' (then `onSettle`
   * is called once when the requests in flight end), or 'error' (a record failed or does not exist: the
   * caller keeps its fallback).
   */
  function prepare(parts, onSettle) {
    const states = parts.map(([g, id]) => request(g, id).state);
    if (states.some((s) => s === 'error' || s === 'missing')) return 'error';
    if (states.includes('loading')) {
      if (onSettle) waiting.add(onSettle);
      return 'loading';
    }
    return 'ready';
  }

  /** What is loaded and how much (for the tests and Debug). */
  function status() {
    let bytes = 0;
    let ready = 0;
    let loading = 0;
    for (const e of records.values()) {
      if (e.state === 'ready') {
        ready++;
        bytes += e.bytes;
      } else if (e.state === 'loading') loading++;
    }
    return { ready, loading, bytes, inflight, revision, waiting: waiting.size, ...stats };
  }

  /** Tests: a fake fetch and clock, and a clean slate. */
  function reset({ fetch, clock } = {}) {
    records.clear();
    waiting.clear();
    Object.assign(stats, { fetches: 0, failures: 0, evictions: 0, settles: 0 });
    inflight = 0;
    revision = 0;
    if (fetch) fetcher = fetch;
    if (clock) now = clock;
  }

  /** The addresses of the records loaded now (js/offline.js keeps them for a visit without a connection). */
  const urls = () => [...records].filter(([, e]) => e.state === 'ready').map(([key]) => `${BASE}${key}.json`);

  G.vectors = { urls, BASE, MAX_BYTES, MAX_RECORDS, RETRY_MS, has, get, compiled, request, prepare, status, reset };
})(typeof window !== 'undefined' ? window : globalThis);
