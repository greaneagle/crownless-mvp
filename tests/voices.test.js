// P13-V · Every voice of Phase 13 (P13-07 to P13-13), read through: each line's words known and each
// placeholder cast, no line twice, speech marks closed, plain type, and no remark twice in a week. (What
// the bots hear over long campaigns is in tests/slow/voices-bots.test.js; each task's own rules are in
// its tests.)
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

// The talks and quests these tasks added (the main story's are older).
const TALKS = /^(sigrun|iacopo|livia|sigrun_torch|mara_post|donna_orsola|tribune_varro|adv_.+)$/;
const QUESTS = /^(sq_sigrun_torch|sq_iacopo_orsola|sq_livia_tribune|sq_mara_post|sq_cups|sq_pollo|sq_store|sq_wind|sq_answer|sq_letter)$/;
const NOT_WORDS = new Set(['id', 'if', 'when', 'match', 'who', 'on', 'at', 'cast', 'place', 'mark', 'stage', 'quest', 'next', 'start', 'set', 'to', 'band', 'scene', 'giver', 'kind']);
const TEXT = new Set(['text', 'message', 'note', 'title', 'journal', 'desc', 'summary', 'name', 'speaker', 'hint', 'words', 'lines', 'greet', 'customs', 'history', 'saying', 'loss', 'cheer']);

/** Every sentence of a table entry: [where, words]. */
function lines(x, where, out = [], key = '') {
  if (typeof x === 'string') {
    if (TEXT.has(key) || /\s/.test(x)) out.push([where, x]);
  } else if (Array.isArray(x)) for (const [i, y] of x.entries()) lines(y, `${where}[${i}]`, out, key);
  else if (x && typeof x === 'object') for (const [k, y] of Object.entries(x)) if (!NOT_WORDS.has(k) || (k === 'stage' && typeof y === 'object')) lines(y, `${where}.${k}`, out, k);
  return out;
}

/** Everything Phase 13's voices can say, by table. */
function voices(CL) {
  const T = (t) => CL.content.table(t);
  const pick = (t, re) => Object.fromEntries(Object.entries(T(t)).filter(([id]) => re.test(id)));
  return {
    remarks: lines(Object.fromEntries(Object.values(T('remarks')).map((r) => [r.id, r.text])), 'remarks'),
    nobles: lines(T('noble_voices'), 'noble_voices'),
    lore: lines(T('lore'), 'lore'),
    lists: lines(CL.tourney.rules().scenes, 'scenes'),
    talks: lines(pick('dialogue', TALKS), 'dialogue'),
    quests: lines(pick('quests', QUESTS), 'quests'),
    towns: lines(Object.fromEntries(Object.values(T('town_hubs')).map((h) => [h.id, (h.npcs || []).map((n) => n.lines || [])])), 'town_hubs'),
  };
}

test('every line of Phase 13: its words are known and cast, its type is plain, its speech marks close', () => {
  const { CL } = loadGame({ party: true });
  const c = CL.campaign;
  assert.deepEqual(Array.from(CL.content.validate()), []);
  c.world.location = 'stonebridge';
  const all = voices(CL);
  const counts = Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v.length]));
  console.log(`Phase 13's lines: ${JSON.stringify(counts)}, ${Object.values(counts).reduce((a, b) => a + b, 0)} in all`);
  for (const [k, v] of Object.entries(all)) assert.ok(v.length >= 30, `${k}: ${v.length} lines read`);
  for (const [where, text] of Object.values(all).flat()) {
    const said = CL.story.format(text, c);
    assert.doesNotMatch(said, /[{}]|undefined|null|NaN|\[object/, `${where}: ${said}`);
    assert.doesNotMatch(text, / {2}|\s$|^\s|"|\w'\w|\.\.\.|\bTODO\b|\bTBD\b/, `${where}: plain type: ${text}`);
  }
  // Speech may run over a node's plain entries (the panel joins them): counted together.
  const spoken = {};
  for (const [where, text] of Object.values(all).flat()) {
    const at = where.replace(/\.text\[\d+\]$/, '.text');
    spoken[at] = `${spoken[at] || ''} ${text}`;
  }
  for (const [where, text] of Object.entries(spoken)) assert.equal((text.match(/“/g) || []).length, (text.match(/”/g) || []).length, `${where}: speech marks: ${text}`);
});

test('no voice repeats another: every remark, lord, land and tournament line is its own', () => {
  const { CL } = loadGame();
  const { remarks, nobles, lore, lists } = voices(CL);
  const seen = new Map();
  for (const [where, text] of [...remarks, ...nobles, ...lore, ...lists]) {
    assert.ok(!seen.has(text), `${where} says what ${seen.get(text)} says: ${text}`);
    seen.set(text, where);
  }
});

test('no remark comes back within a week, and one fits the message line', () => {
  const { CL } = loadGame();
  for (const r of Object.values(CL.content.table('remarks'))) {
    assert.ok((r.cooldown ?? 7) >= 7, `${r.id} rests ${r.cooldown} days`);
    assert.ok(r.text.length <= 130, `${r.id}: ${r.text.length} letters`);
  }
});
