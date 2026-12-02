// @ts-check
/* Crownless tuning: session-only debug overrides over production defaults. */
(function (root) {
  'use strict';
  const CL = root.Crownless;
  const entries = new Map();
  const values = new Map();

  function valid(id, spec) {
    if (typeof id !== 'string' || !id || !spec || entries.has(id)) return false;
    if (!['number', 'switch'].includes(spec.kind) || typeof spec.group !== 'string' || typeof spec.label !== 'string') return false;
    if (spec.kind === 'number') return (Number.isFinite(spec.default) || typeof spec.default === 'function') && Number.isFinite(spec.min) && Number.isFinite(spec.max) && Number.isFinite(spec.step) && spec.min <= spec.max && spec.step > 0;
    return typeof spec.default === 'boolean' || typeof spec.default === 'function';
  }

  function register(id, spec) {
    if (!valid(id, spec)) throw new Error(`Invalid tuning entry: ${id}`);
    entries.set(id, Object.freeze({ id, ...spec }));
  }

  function defaultOf(spec) {
    return typeof spec.default === 'function' ? spec.default() : spec.default;
  }

  function get(id) {
    const spec = entries.get(id);
    if (!spec) return undefined;
    return values.has(id) ? values.get(id) : defaultOf(spec);
  }

  function set(id, value) {
    const spec = entries.get(id);
    if (!spec) return false;
    if (spec.kind === 'switch') {
      if (typeof value !== 'boolean') return false;
    } else {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < spec.min || value > spec.max || Math.abs((value - spec.min) / spec.step - Math.round((value - spec.min) / spec.step)) > 1e-8) return false;
    }
    if (value === defaultOf(spec)) values.delete(id);
    else values.set(id, value);
    note();
    return true;
  }

  function reset(which = 'all') {
    if (which === 'all') values.clear();
    else if (entries.has(which)) values.delete(which);
    else for (const [id, spec] of entries) if (spec.group === which) values.delete(id);
    note();
  }

  function overridden() {
    return [...values.keys()].map((id) => ({ ...entries.get(id), value: values.get(id) }));
  }

  function isDefault(id) {
    return id === undefined ? values.size === 0 : !values.has(id);
  }

  function summary() {
    const list = overridden();
    return list.length ? list.map((x) => `${x.label}: ${x.value}${x.unit ? ` ${x.unit}` : ''}`).join(', ') : 'none';
  }

  function note() {
    CL.diag?.log('warn', values.size ? 'Debug tuning on' : 'Debug tuning reset', { values: summary() });
  }

  // P12-01's sole entry proves the store and panel without changing a game number.
  register('debug.testValue', {
    group: 'Test',
    label: 'Test value',
    unit: 'points',
    help: 'A debug-only test value. It changes no game rule.',
    default: 10,
    min: 0,
    max: 20,
    step: 1,
    kind: 'number',
  });

  CL.tuning = { register, get, set, reset, overridden, isDefault, summary, entries: () => [...entries.values()], default: (id) => {
    const spec = entries.get(id);
    return spec ? defaultOf(spec) : undefined;
  } };
})(typeof window !== 'undefined' ? window : globalThis);
