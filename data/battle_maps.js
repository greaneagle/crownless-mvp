/* Crownless content: battle_maps. Plain classic script; no modules, no fetch.
 * GDD §8: battle scenes sharing one collision system and spawn anchors, drawn by the art kit
 * (js/art/battle.js, P10-G2). Coordinates are battle-canvas pixels (960×540; the playable area is
 * x 47–908, y 65–490).
 *   ground:    base colour, optional patches of dirt or grass, a courtyard's `stone`
 *   decor:     [kind, x, y, w, h] drawn under everyone, no collision: 'flowers', 'ferns', 'leaves',
 *              'fence' (a short piece), 'stones'
 *   obstacles: circles { shape:'circle', x, y, r } or rects { shape:'rect', x, y, w, h } that block
 *              movement; blocksArrows: false for low cover (rocks, bushes, fences)
 *              look: what the kit draws: 'tree' | 'pine' | 'birch' | 'bush' | 'rock' (circles),
 *              'wall' | 'fence' | 'crate' | 'wagon' (rects); a `seed` varies its shape
 *   spawn:     hero anchor (allies form up behind it) and the box enemies appear in
 * Large maps (V2-05, from 1.8.0) are generated in code (js/arena.js) from a spec instead:
 *   generate:  { kind: 'forest' | 'field', scale: screens each way, seed } — the same map every time
 *   small:     the one-screen map used instead with the device setting "Battlefield: Small"
 * Ordinary battles in forest and on open ground use the large maps; the Greywall courtyard stays one
 * screen (its walls make the fight). */
(function (root) {
  root.CROWNLESS_CONTENT = root.CROWNLESS_CONTENT || {};
  var C = root.CROWNLESS_CONTENT;
  var rock = function (x, y) {
    return { shape: 'circle', x: x, y: y, r: 15, blocksArrows: false, look: 'rock' };
  };
  var tree = function (x, y) {
    return { shape: 'circle', x: x, y: y, r: 20, blocksArrows: true, look: 'tree' };
  };
  var bush = function (x, y, t) {
    return { shape: 'circle', x: x, y: y, r: 14, blocksArrows: false, look: 'bush', seed: t || 2 };
  };
  // P17-08: the yards of the opening's hideouts, one for each realm a game begins in (data/factions.js
  // story.opening.yard). One screen: you come in from the road at the left; one robber is outside, and the
  // rest come out of the `door`. The land's own words name the place, and its town look draws it (js/art/field.js).
  var yard = function (id, name, culture, seed, words, base, home, props, ground) {
    var piece = function (look, x, y, w, h, extra) {
      return Object.assign({ shape: 'rect', x: x, y: y, w: w, h: h, look: look, culture: culture, blocksArrows: true }, extra);
    };
    var main = piece('house', home.x, home.y, home.w, home.h, Object.assign({ seed: home.seed || 0 }, home.spec && { spec: home.spec }));
    var door = { x: home.x + home.w / 2, y: home.y + home.h + 30 };
    return Object.assign({
      id: id,
      name: name,
      mounts: false,
      mountsWhere: 'the yard',
      yard: true,
      tileset: '16x16',
      width: 960,
      height: 540,
      bounds: { minX: 47, maxX: 908, minY: 65, maxY: 490 },
      land: { kind: 'yard', seed: seed, words: words },
      ground: Object.assign({ base: base, tracks: [{ line: [[0, 352], [250, 344], [470, 330], [door.x, door.y]], hw: 20 }], patches: [{ color: '#a28e61', x: 560, y: 330, rx: 230, ry: 110 }] }, ground),
      decor: props.decor || [],
      obstacles: [main].concat(props.pieces.map(function (p) {
        return typeof p[2] === 'string' ? { shape: 'circle', x: p[0], y: p[1], look: p[2], r: p[3], culture: culture, blocksArrows: ['tree', 'pine', 'birch', 'well'].indexOf(p[2]) >= 0, seed: p[4] || 1 } : piece(p[4], p[0], p[1], p[2], p[3], { blocksArrows: p[4] !== 'fence', seed: p[5] || 1 });
      })),
      spawn: { hero: { x: 215, y: 345 }, enemies: { x0: 545, x1: 565, y0: 330, y1: 350 }, door: { x0: door.x - 24, x1: door.x + 24, y0: door.y, y1: door.y + 22 } }
    }, props.slow && { slow: props.slow });
  };
  // P17-17: the same yard come at from behind: everything the other way round, so every distance is the same.
  var behind = function (m, id, words) {
    var flip = function (x) { return m.width - x; };
    var turn = function (o) {
      var t = Object.assign({}, o, { x: o.shape === 'rect' ? flip(o.x + o.w) : flip(o.x) });
      if (t.spec) t.spec = Object.assign({}, t.spec);
      return t;
    };
    var box = function (b) { return Object.assign({}, b, { x0: flip(b.x1), x1: flip(b.x0) }); };
    return Object.assign({}, m, {
      id: id,
      bounds: Object.assign({}, m.bounds, { minX: flip(m.bounds.maxX), maxX: flip(m.bounds.minX) }),
      land: Object.assign({}, m.land, { words: words }),
      ground: Object.assign({}, m.ground, {
        gate: [flip(m.bounds.minX) - 2, 352], // the way you came
        tracks: m.ground.tracks.map(function (t) { return Object.assign({}, t, { line: t.line.map(function (p) { return [flip(p[0]), p[1]]; }) }); }),
        patches: m.ground.patches.map(function (p) { return Object.assign({}, p, { x: flip(p.x) }); })
      }),
      decor: m.decor.map(function (d) { return [d[0], flip(d[1] + d[3])].concat(d.slice(2)); }),
      obstacles: m.obstacles.map(turn),
      spawn: { hero: { x: flip(m.spawn.hero.x), y: m.spawn.hero.y }, enemies: box(m.spawn.enemies), door: box(m.spawn.door), turned: true }
    });
  };
  /** Deep ground that slows whoever steps in it, you and them alike. */
  var deep = function (list) {
    return list.map(function (e) { return { shape: 'ellipse', x: e[0], y: e[1], rx: e[2], ry: e[3], factor: 0.6 }; });
  };
  var round = function (list, more) {
    return list.map(function (e) { return Object.assign({ x: e[0], y: e[1], rx: e[2], ry: e[3] }, more); });
  };
  var DRIFTS = [[345, 265, 62, 24], [440, 410, 72, 27], [640, 405, 66, 25], [800, 290, 52, 24]];
  var PANS = [[262, 196, 122, 88], [404, 196, 112, 88], [262, 398, 122, 74], [404, 398, 122, 74], [546, 398, 122, 60], [690, 398, 118, 74]];
  C.battle_maps = {
    yard_valedorn: yard('yard_valedorn', 'The Old Mill', 'valedorn', 81101, 'In the yard of the old mill.', '#7f9450', { x: 600, y: 110, w: 170, h: 116, seed: 1 }, {
      pieces: [[800, 170, 66, 24, 'cart'], [540, 150, 'haystack', 20, 3], [860, 300, 'well', 18], [840, 420, 6, 70, 'fence'], [380, 84, 150, 8, 'fence'], [120, 130, 'tree', 20, 4], [300, 470, 'tree', 20, 7], [700, 470, 'bush', 14, 2]],
      decor: [['leaves', 420, 430, 36, 28], ['flowers', 170, 220, 52, 56]]
    }, { streams: [{ line: [[820, 0], [790, 60], [905, 110], [960, 125]], hw: 16, crossings: [] }] }),
    yard_aurelian: yard('yard_aurelian', 'The Ruined Waystation', 'aurelian', 81102, 'In the yard of the ruined waystation.', '#8d9454', { x: 620, y: 100, w: 190, h: 104, seed: 1, spec: { chimney: null } }, {
      pieces: [[420, 120, 110, 24, 'ruin', 2], [840, 260, 60, 24, 'ruin', 5], [540, 440, 'standing_stone', 13, 3], [470, 210, 'statue', 13], [250, 450, 'rock', 15, 2], [820, 420, 62, 24, 'broken_cart', 3], [130, 120, 'tree', 20, 3]],
      decor: [['stones', 560, 250, 52, 56], ['stones', 380, 440, 52, 56]]
    }),
    yard_hrothmark: yard('yard_hrothmark', 'The Charcoal Burners’ Hut', 'hrothmark', 81103, 'In the charcoal burners’ clearing.', '#6f8048', { x: 630, y: 126, w: 150, h: 96, seed: 0 }, {
      pieces: [[500, 130, 'cairn', 18, 2], [850, 330, 'cairn', 18, 6], [820, 190, 60, 24, 'cart', 2], [110, 110, 'pine', 20, 1], [230, 90, 'pine', 20, 5], [380, 95, 'pine', 20, 3], [160, 470, 'pine', 20, 6], [420, 470, 'pine', 20, 2], [700, 465, 'pine', 20, 8], [880, 460, 'pine', 20, 4]],
      decor: [['ferns', 300, 130, 40, 31], ['leaves', 560, 440, 40, 31], ['ferns', 60, 230, 40, 31]],
      slow: deep(DRIFTS)
    }, { snow: round([[150, 250, 130, 46], [560, 300, 120, 38], [300, 420, 150, 44], [760, 420, 130, 50], [480, 180, 110, 34], [850, 130, 90, 44]]).concat(round(DRIFTS, { deep: true })) }),
    yard_vessaro: yard('yard_vessaro', 'The Drowned Chapel', 'vessaro', 81104, 'By the drowned chapel, on the last dry ground.', '#7c8a56', { x: 620, y: 96, w: 150, h: 116, seed: 2, spec: { chimney: null, roof: 'slate', form: 'gable' } }, {
      pieces: [[820, 210, 40, 26, 'shrine'], [470, 120, 90, 24, 'ruin', 4], [540, 460, 'standing_stone', 12, 2], [840, 400, 'standing_stone', 12, 5], [130, 470, 'bush', 14, 3], [280, 100, 'birch', 18, 2]],
      decor: [['reeds', 420, 440, 40, 31], ['reeds', 860, 300, 40, 31]],
      slow: deep([[420, 505, 200, 50]])
    }, { tint: 'marsh', pools: round([[420, 505, 200, 50], [870, 110, 70, 34]]), tide: { rx: 340, ry: 104, seconds: 45 } }), // P17-17: the first pool creeps to this size while you fight (js/drill.js), and never to the middle
    yard_ostrand: yard('yard_ostrand', 'The Old Boathouse', 'ostrand', 81105, 'By the old boathouse, above the water.', '#7d8a5e', { x: 610, y: 118, w: 180, h: 104, seed: 1, spec: { form: 'long', chimney: null } }, {
      pieces: [[480, 126, 62, 24, 'broken_cart', 2], [850, 250, 6, 90, 'fence'], [430, 455, 'rock', 15, 2], [470, 470, 'rock', 13, 5], [800, 450, 'rock', 15, 7], [180, 120, 'birch', 18, 3], [320, 470, 'bush', 14, 2]],
      decor: [['stones', 560, 420, 52, 56], ['reeds', 380, 90, 40, 31]]
    }, { sea: [{ x: -30, y: -30, w: 1020, h: 88 }], roof: { x: 700, y: 138 } }), // P17-17: who is on the roof
    yard_saltreach: yard('yard_saltreach', 'The Abandoned Saltworks', 'saltreach', 81106, 'Among the pans of the abandoned saltworks.', '#a39a6c', { x: 630, y: 108, w: 170, h: 100, seed: 0, spec: { chimney: null } }, {
      pieces: [[500, 130, 60, 24, 'cart', 2], [840, 200, 'haystack', 18, 4], [860, 340, 6, 90, 'fence'], [546, 472, 122, 8, 'fence'], [200, 110, 110, 24, 'ruin', 3], [130, 460, 'rock', 15, 2]],
      slow: PANS.map(function (p) { return { x: p[0], y: p[1], w: p[2], h: p[3], factor: 0.6 }; })
    }, { pans: PANS }),
    grass_field: {
      id: 'grass_field',
      name: 'Grass Field',
      tileset: '16x16',
      ground: { base: '#71904e', patch: { color: '#a28e61', x: 481, y: 271, rx: 320, ry: 182 } },
      decor: [['flowers', 40, 70, 49, 57], ['flowers', 850, 75, 58, 63], ['flowers', 71, 430, 65, 72], ['flowers', 864, 411, 65, 72], ['flowers', 550, 90, 54, 55], ['flowers', 120, 89, 57, 62]],
      obstacles: [rock(560, 205), rock(610, 360), rock(420, 420)],
      spawn: { hero: { x: 330, y: 270 }, enemies: { x0: 735, x1: 887, y0: 91, y1: 450 } }
    },
    forest_clearing: {
      id: 'forest_clearing',
      name: 'Forest Clearing',
      tileset: '16x16',
      ground: { base: '#4f7140', patch: { color: '#6f8a4c', x: 500, y: 290, rx: 260, ry: 150 } },
      decor: [['ferns', 300, 120, 44, 34], ['leaves', 690, 455, 36, 28], ['ferns', 830, 300, 40, 31], ['leaves', 150, 455, 36, 28]],
      obstacles: [
        tree(110, 120), tree(250, 450), tree(420, 140), tree(470, 330), tree(560, 210),
        tree(640, 420), tree(720, 130), tree(860, 470), tree(900, 210),
        bush(380, 250, 1), bush(600, 300, 2), bush(770, 300, 3), bush(180, 300, 2)
      ],
      spawn: { hero: { x: 300, y: 330 }, enemies: { x0: 700, x1: 880, y0: 100, y1: 440 } }
    },
    // V2-05: the large battlefields (the camera test passed at 60 fps on the owner's phone).
    forest_wilds: { id: 'forest_wilds', name: 'Forest Wilds', generate: { kind: 'forest', scale: 3, seed: 7 }, small: 'forest_clearing' },
    open_country: { id: 'open_country', name: 'Open Country', generate: { kind: 'field', scale: 3, seed: 11 }, small: 'grass_field' },
    // W-05a: a river crossing, fought in the shallows (they slow everyone wading through them).
    river_ford: { id: 'river_ford', name: 'River Ford', generate: { kind: 'ford', scale: 3, seed: 13 }, small: 'grass_field' },
    // P7-11: hill country, with rises that give archers range.
    hill_slopes: { id: 'hill_slopes', name: 'Hill Slopes', generate: { kind: 'hills', scale: 3, seed: 17 }, small: 'grass_field' },
    // P7-09: the tourney ground, one screen: a fenced list of beaten sand for a single bout.
    tourney_lists: {
      id: 'tourney_lists',
      name: 'The Lists',
      mounts: false, // P11-08: a bout is fought on foot (P11-19's formats may allow horses)
      mountsWhere: 'the lists',
      tileset: '16x16',
      ground: { base: '#6f8a4c', patch: { color: '#b49a68', x: 480, y: 275, rx: 300, ry: 150 } },
      decor: [['fence', 90, 90, 52, 37], ['fence', 860, 90, 52, 37], ['fence', 90, 450, 52, 37], ['fence', 860, 450, 52, 37]],
      obstacles: [
        { shape: 'rect', x: 150, y: 110, w: 660, h: 14, blocksArrows: false, look: 'fence' },
        { shape: 'rect', x: 150, y: 430, w: 660, h: 14, blocksArrows: false, look: 'fence' },
        { shape: 'rect', x: 150, y: 110, w: 14, h: 334, blocksArrows: false, look: 'fence' },
        { shape: 'rect', x: 796, y: 110, w: 14, h: 334, blocksArrows: false, look: 'fence' }
      ],
      spawn: { hero: { x: 330, y: 275 }, enemies: { x0: 610, x1: 650, y0: 255, y1: 295 } }
    },
    greywall_courtyard: {
      id: 'greywall_courtyard',
      name: 'Greywall Courtyard',
      mounts: false, // P11-08: no horses in a courtyard
      mountsWhere: 'a courtyard',
      tileset: '16x16',
      ground: { base: '#7a7055', stone: { x: 580, y: 110, w: 330, h: 320, color: '#8d8a80' } },
      decor: [['fence', 120, 120, 52, 37], ['fence', 120, 400, 52, 37], ['stones', 300, 460, 34, 25]],
      obstacles: [
        { shape: 'rect', x: 560, y: 90, w: 350, h: 22, blocksArrows: true, look: 'wall' },
        { shape: 'rect', x: 560, y: 430, w: 350, h: 22, blocksArrows: true, look: 'wall' },
        { shape: 'rect', x: 560, y: 90, w: 24, h: 125, blocksArrows: true, look: 'wall' },
        { shape: 'rect', x: 560, y: 320, w: 24, h: 132, blocksArrows: true, look: 'wall' },
        { shape: 'rect', x: 690, y: 185, w: 40, h: 40, blocksArrows: true, look: 'crate' },
        { shape: 'rect', x: 770, y: 330, w: 44, h: 38, blocksArrows: true, look: 'crate' },
        rock(380, 170), rock(420, 380)
      ],
      spawn: { hero: { x: 300, y: 270 }, enemies: { x0: 620, x1: 880, y0: 135, y1: 410 } }
    }
  };
  C.battle_maps.yard_aurelian_back = behind(C.battle_maps.yard_aurelian, 'yard_aurelian_back', 'Behind the ruined waystation, inside the old gate.');
})(typeof window !== 'undefined' ? window : globalThis);
