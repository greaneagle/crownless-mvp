/* Each record contains Canvas commands and colours. Initial street art needs only the sprite masks. */
(function (root) {
  'use strict';
  const base = new URL('../artwork/', root.document.currentScript.src);
  const transfers = new Map();
  let pending = 0;
  let revision = 0;

  const keyOf = (group, id) => group + '/' + id;
  const has = (group, id) => root.stonebridgeArtworkIndex[group]?.includes(id) ?? false;
  const get = (group, id) => transfers.get(keyOf(group, id))?.value;

  function request(group, id) {
    const key = keyOf(group, id);
    if (transfers.has(key)) return transfers.get(key);
    const entry = { state: has(group, id) ? 'loading' : 'error' };
    transfers.set(key, entry);
    if (entry.state === 'error') return entry;
    pending++;
    root.fetch(new URL(key + '.json', base))
      .then(response => {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
      })
      .then(value => {
        if (!value.silhouette || !Array.isArray(value.layers) || !Array.isArray(value.underpaint)) {
          throw new Error('Invalid vector study');
        }
        entry.value = value;
        entry.state = 'ready';
      })
      .catch(error => {
        entry.state = 'error';
        root.console.warn('Could not load portrait study ' + key, error);
      })
      .finally(() => {
        revision++;
        pending--;
        if (!pending) root.dispatchEvent(new Event('stonebridge-portraits-settled'));
      });
    return entry;
  }

  function prepare(parts) {
    const states = parts.map(([group, id]) => request(group, id).state);
    return states.includes('error') ? 'error' : states.includes('loading') ? 'loading' : 'ready';
  }

  root.stonebridgeArtwork = { has, get, prepare, revision: () => revision };
})(window);
