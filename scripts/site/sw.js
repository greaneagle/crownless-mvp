/* Crownless offline play (P17-32): the service worker of the published site.
 * scripts/make-site.js writes it into the site with SITE filled in: { build, id, core, faces }, where `core` and
 * `faces` give each file's SHA-256. It is never registered from the repository itself, so a local server shows
 * the files as they are.
 *
 * Every file is kept under its name AND its content's hash, so two versions can never mix: a version answers
 * only with the exact files it was built with.
 * - Install: all the core files or nothing. What a visit that was cut off had already fetched is used next time.
 * - Faces (art/vectors): kept as they are used.
 * - A new version waits until the player presses "Update now" (js/offline.js), or every tab is closed.
 * - Only this game's own cache is touched. Saves live in localStorage, which a service worker cannot reach. */
'use strict';
const SITE = __SITE__;
const CACHE = 'crownless-files';
const SCOPE = new URL('./', self.location.href);
const AT_ONCE = 8;

const hashOf = (rel) => SITE.core[rel] || SITE.faces[rel];
const keyOf = (rel) => new URL(`${rel}?h=${hashOf(rel)}`, SCOPE).href;

async function matches(buffer, hash) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', buffer));
  return [...d].map((b) => b.toString(16).padStart(2, '0')).join('') === hash;
}

/** Fetch `rel` and keep it if it is this version's file: the browser's own copy first, then the site's. */
async function keep(cache, rel) {
  if (await cache.match(keyOf(rel))) return true;
  for (const mode of ['default', 'reload']) {
    const r = await fetch(new URL(rel, SCOPE).href, { cache: mode });
    if (!r.ok) continue;
    const body = await r.arrayBuffer();
    if (!(await matches(body, hashOf(rel)))) continue;
    await cache.put(keyOf(rel), new Response(body, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } }));
    return true;
  }
  return false;
}

async function install() {
  const cache = await caches.open(CACHE);
  const had = new Set((await cache.keys()).map((r) => r.url));
  const todo = Object.keys(SITE.core);
  let failed = null;
  const work = async () => {
    while (todo.length && !failed) {
      const rel = todo.pop();
      try {
        if (!(await keep(cache, rel))) throw new Error(`${rel} is not the file of version ${SITE.build}`);
      } catch (e) {
        failed ||= e;
      }
    }
  };
  await Promise.all(Array.from({ length: AT_ONCE }, work));
  if (!failed) return;
  // A full disk: give back what this try took. Any other failure keeps it for the next visit.
  if (failed.name === 'QuotaExceededError') for (const rel of Object.keys(SITE.core)) if (!had.has(keyOf(rel))) await cache.delete(keyOf(rel));
  throw failed;
}

async function activate() {
  const cache = await caches.open(CACHE);
  const mine = new Set([...Object.keys(SITE.core), ...Object.keys(SITE.faces)].map(keyOf));
  for (const r of await cache.keys()) if (!mine.has(r.url)) await cache.delete(r);
  await self.clients.claim();
}

async function answer(event, rel) {
  let cache = null;
  try {
    cache = await caches.open(CACHE);
    const kept = await cache.match(keyOf(rel));
    if (kept) return kept;
  } catch {
    // The browser's storage is in trouble: play from the network.
  }
  const r = await fetch(event.request);
  if (cache && r.ok) {
    // Kept only when it is this version's own; a newer site's face is shown but not kept.
    const copy = r.clone();
    event.waitUntil(
      copy
        .arrayBuffer()
        .then(async (body) => {
          if (await matches(body, hashOf(rel))) await cache.put(keyOf(rel), new Response(body, { headers: { 'Content-Type': r.headers.get('Content-Type') || 'application/octet-stream' } }));
        })
        .catch(() => {}),
    );
  }
  return r;
}

self.addEventListener('install', (e) => e.waitUntil(install()));
self.addEventListener('activate', (e) => e.waitUntil(activate()));

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== SCOPE.origin || !url.pathname.startsWith(SCOPE.pathname)) return;
  const rel = url.pathname.slice(SCOPE.pathname.length) || 'index.html';
  if (hashOf(rel)) e.respondWith(answer(e, rel));
});

self.addEventListener('message', (e) => {
  if (e.data?.type === 'update') self.skipWaiting();
  // The faces the first visit loaded before this worker was there.
  if (e.data?.type === 'keep') {
    e.waitUntil(
      (async () => {
        const cache = await caches.open(CACHE);
        for (const u of e.data.urls || []) {
          const rel = new URL(u, SCOPE).pathname.slice(SCOPE.pathname.length);
          if (SITE.faces[rel]) await keep(cache, rel).catch(() => {});
        }
      })(),
    );
  }
});
