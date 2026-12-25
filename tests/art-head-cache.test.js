// P16-02: a live figure's painted head comes from a kept image (js/art/figures-v02.js keptHead). The key holds
// everything the head's painting reads, so a changed look, a blink or a word paints anew; anything out of the
// ordinary is painted straight; a bake, a portrait and the original art never use it.
const test = require('node:test');
const assert = require('node:assert/strict');
const { loadGame } = require('./helpers/load');

/** A context that writes down what is painted, with a transform the test chooses. */
function pen(m = { a: 1.26, b: 0, c: 0, d: 1.1025 }, over = {}) {
  const calls = [];
  const grad = (...a) => {
    const g = { stops: a, addColorStop: (...s) => g.stops.push(...s) };
    return g;
  };
  const say = (v) => (v && typeof v === 'object' ? JSON.stringify(v.stops || 'image') : String(v));
  const own = { calls, globalAlpha: 1, globalCompositeOperation: 'source-over', getTransform: () => m, createLinearGradient: grad, createRadialGradient: grad, ...over };
  return new Proxy(own, {
    get: (o, k) => (k in o ? o[k] : (...a) => void calls.push(`${String(k)} ${a.map(say).join()}`)),
    set: (o, k, v) => {
      o[k] = v;
      calls.push(`${String(k)}=${say(v)}`);
      return true;
    },
  });
}
function game() {
  const { CL, sandbox } = loadGame({ seed: 1 });
  const made = [];
  sandbox.document = {
    createElement: () => {
      const c = pen();
      const el = { width: 0, height: 0, getContext: () => c, pen: c };
      made.push(el);
      return el;
    },
  };
  const V = CL.gfx.v02;
  const F = (L) => CL.gfx.fig.features(L);
  return { CL, sandbox, made, V, F, heads: () => CL.gfx.cacheStats().byPool.heads || { entries: 0, hits: 0, misses: 0 } };
}
const look = (more = {}) => ({ seed: 2, skin: '#e0b48c', hair: '#5a4030', eyes: '#334455', tunic: '#884422', contract: { hairStyle: 'short', beardStyle: 'clean', face: { shape: 'oval', expression: 'easy', nose: 'natural', eyes: 'natural', mouth: 'natural' } }, ...more });
const face = (more) => ({ contract: { ...look().contract, face: { ...look().contract.face, ...more } } });

test('the kept image is painted by the head itself, once, then reused', () => {
  const { V, F, heads } = game();
  const L = look();
  const [one, two] = [pen(), pen()];
  V.keptHead(one, L, F(L), 'down', { t: 0 });
  V.keptHead(two, look(), F(L), 'down', { t: 0.2 }); // someone else with the very same looks
  assert.equal(heads().misses, 1);
  assert.equal(heads().hits, 1);
  assert.deepEqual(one.calls, two.calls);
  assert.equal(one.calls.filter((c) => c.startsWith('drawImage')).length, 1);
  assert.equal(one.calls.filter((c) => /^(fill|stroke) ?/.test(c)).length, 0, 'nothing else is painted');
});

test('two heads share a key only if they are painted the same: every look, face and state', () => {
  const { V, F } = game();
  const looks = [look(), look({ skin: '#8a5a3a' }), look({ hair: '#d8d4cc' }), look({ eyes: '#118833' }), look({ old: true }), look({ helmet: 'plumed' }), look({ helmet: 'plumed', plume: '#112233' }), look({ hat: 'cap', capColor: '#225588' }), look({ hat: 'cap', capColor: '#aa5588' }), look({ hat: 'kerchief', hatColor: '#aa5588' }), look({ helmet: 'hood', hoodColor: '#334422' }), look({ helmet: 'hood', cloak: '#992222' }), look({ helmet: 'hood', tunic: '#229922' }), look({ crown: true }), look({ crown: 'circlet' }), look({ crown: 'veil-circlet' }), look({ crown: true, helmet: 'nasal' })];
  for (const wear of V.GEAR.filter((g) => !/crown|circlet/.test(g))) looks.push(look({ helmet: wear }));
  for (const shape of V.FACE_SHAPES) looks.push(look(face({ shape })));
  for (const expression of V.EXPRESSIONS) looks.push(look(face({ expression })));
  for (const nose of Object.keys(V.NOSES)) looks.push(look(face({ nose })));
  for (const eyes of Object.keys(V.EYES)) looks.push(look(face({ eyes })));
  for (const mouth of Object.keys(V.LIPS)) looks.push(look(face({ mouth })));
  for (const hairStyle of V.HAIR_STYLES) looks.push(look({ contract: { ...look().contract, hairStyle } }));
  for (const beardStyle of V.BEARD_STYLES) for (const beard of ['#5a4030', '#aa7744']) looks.push(look({ beard, contract: { ...look().contract, beardStyle } }));
  const shut = 1.5708 / 1.3 - 2 / 1.3; // the sine at its top for seed 2: the eyes are shut
  const states = [{ t: 0 }, { t: shut }, { t: shut, reduced: true }, { t: 0, talk: 0.6 }, { t: 0, talk: 0.15 }];
  const byKey = new Map();
  let shared = 0;
  for (const L of looks)
    for (const f of ['down', 'left', 'right', 'up'])
      for (const P of states) {
        const c = pen();
        V.head(c, L, F(L), f, P);
        const drawn = c.calls.join('\n');
        const key = V.headKey(L, F(L), f, P);
        if (byKey.has(key)) {
          shared++;
          assert.equal(drawn, byKey.get(key), key);
        } else byKey.set(key, drawn);
      }
  assert.ok(byKey.size > 500 && shared > 500, `${byKey.size} keys, ${shared} shared`);
  const L = look();
  const k = (P, f = 'down') => V.headKey(L, F(L), f, P);
  assert.notEqual(k(states[0]), k(states[1]), 'a blink');
  assert.equal(k(states[0]), k(states[2]), 'no blink with Reduced effects');
  assert.notEqual(k(states[0]), k(states[3]), 'a word');
  assert.equal(k(states[0]), k(states[4]), 'at 0.15 the mouth is still closed');
  assert.equal(k(states[1], 'up'), k(states[0], 'up'), 'no face behind');
  assert.equal(k({}, 'left'), k({}, 'right'), 'the figure mirrors the west view');
  L.plume = '#00ff00'; // the same object changed: a new key at once
  assert.notEqual(k(states[0]), V.headKey(look(), F(look()), 'down', states[0]));
});

test('turned, see-through, out of shape, a debugging view, the switch off or no canvas: painted straight', () => {
  const { V, F, heads, sandbox } = game();
  const L = look();
  const direct = pen();
  V.head(direct, L, F(L), 'down', { t: 0 });
  const straight = (ctx, P = {}) => {
    V.keptHead(ctx, L, F(L), 'down', { t: 0, ...P });
    return ctx.calls.filter((c) => c.startsWith('fill ')).length;
  };
  const fills = direct.calls.filter((c) => c.startsWith('fill ')).length;
  assert.ok(fills > 3);
  assert.equal(straight(pen({ a: 1.2, b: 0.1, c: -0.1, d: 1.05 })), fills, 'a stagger');
  assert.equal(straight(pen(undefined, { globalAlpha: 0.5 })), fills, 'see-through');
  assert.equal(straight(pen(undefined, { globalCompositeOperation: 'multiply' })), fills);
  assert.equal(straight(pen({ a: 1, b: 0, c: 0, d: 1 })), fills, 'another shape');
  assert.equal(straight(pen(undefined, { getTransform: undefined })), fills);
  for (const P of [{ showHairAnchors: true }, { showHeadwearAnchors: true }, { showBeardAnchors: true }, { spriteScalpFit: false }, { spriteBeardFit: false }]) assert.ok(straight(pen(), P) >= fills, JSON.stringify(P));
  V.headCache.on = false;
  assert.equal(straight(pen()), fills);
  V.headCache.on = true;
  delete sandbox.document;
  assert.equal(straight(pen()), fills);
  assert.equal(heads().entries, 0);
});

test('only a live figure keeps its head: a bake, a portrait and the original art never', () => {
  const { CL, heads } = game();
  const L = look();
  const G = CL.gfx;
  G.fig.figure(pen(), 0, 0, L, { face: 'down', art: 'v02' });
  G.fig.figure(pen(), 0, 0, L, { face: 'down', keep: true });
  G.fig.bust(pen(), L);
  assert.equal(heads().entries, 0);
  G.fig.figure(pen(), 0, 0, L, { face: 'left', art: 'v02', keep: true });
  G.fig.figure(pen(), 0, 0, L, { face: 'left', art: 'v02', keep: true, mounted: true, walk: 2, move: 1 });
  assert.equal(heads().entries, 1);
  assert.equal(heads().hits, 1);
});

test('twice as fine as the screen, and never more than its share of memory', () => {
  const { V, F, made, heads } = game();
  const L = look();
  for (const s of [0.4, 1.26, 3, 5]) {
    made.length = 0;
    V.keptHead(pen({ a: -s, b: 0, c: 0, d: s * 0.875 }), look({ skin: '#aa8866' }), F(L), 'left', {});
    const fine = made[0].width / V.HEAD_BOX.w / s;
    assert.ok(fine > 1.9 && fine < 2.2, `${s}: ${fine}`);
  }
  for (let i = 0; i < 900; i++) V.keptHead(pen({ a: 3, b: 0, c: 0, d: 2.625 }), look({ skin: `#${(0x100000 + i * 257).toString(16)}` }), F(L), 'down', {});
  assert.ok(heads().bytes <= V.headCache.bytes * 1.05, `${heads().bytes}`);
  assert.ok(heads().entries >= 40);
});
