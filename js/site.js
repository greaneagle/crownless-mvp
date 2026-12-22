// @ts-check
/* Crownless: the land around a fight (P15-01, Phase 15 "fields from the land", D-P15b, D-P15c).
 * Reads the world map over a battlefield's footprint, turned to the fight's facing, so a field can be
 * built from it: js/fields.js (P15-02) turns it into the battlefield. This file reads; it places nothing.
 *
 * The field's frame: `u` runs along the facing, from your side (−1) to the foe's (+1); `v` across it,
 * from the left of the facing (−1, the top of the battle screen) to its right (+1, the bottom). With
 * the fight facing east, the field's top is north, as on the map. The footprint is `reach` map units
 * either side along the facing and `reach × DEPTH` across (a battle screen is 16:9).
 *
 * CL.site.at(x, y, facing, opts) → {
 *   x, y, facing, reach, depth,
 *   ground,                     the kind under the fight (CL.world.terrainAt)
 *   grid: string[][],           GRID.rows × GRID.cols kinds, row 0 the left edge (v = −1), column 0 your side (u = −1);
 *                               off the map: 'sea' on a coast side, else 'edge'
 *   counts: { [kind]: n },      how many grid cells of each kind
 *   rivers: [{ line: [[u, v]], width, drawn?, crossings: [{ kind, u, v, r }] }]   (field units; `drawn`: the
 *                               March's river, drawn on the map but not slowing travel)
 *   roads: [{ line: [[u, v]], width }],
 *   knolls: [[u, v]],           the map's drawn hills within the footprint
 *   settlement: null | { id, name, type, realm, culture, u, v, dist, side },   the nearest within settlementReach;
 *                               side: 'ahead', 'behind', 'left' or 'right' of the facing
 *   siege: null | settlement id,
 * }
 * CL.site.facing(c, party) and CL.site.seed(...) give an encounter its facing and seed; CL.site.forParty
 * and CL.site.forSite build `{ foe, seed, site }` (`foe` names the encounter it belongs to), which js/parties.js keeps on CL.game.field while the
 * encounter is open, and js/assault.js puts on a siege's encounter (its seed the settlement's). */
(function (root) {
  'use strict';
  const CL = root.Crownless;

  /** The grid the land is sampled on: odd, so the middle cell is the fight's own spot. */
  const GRID = { cols: 9, rows: 5 };
  /** A battle screen's depth for its width (16:9): the footprint across the facing. */
  const DEPTH = 9 / 16;
  /** Provisional (Debug → Tuning → Battlefields): the footprint's half-length, and how far a settlement is read. */
  const READ = { reach: 1.5, settlementReach: 3, marchRiverWidth: 1.0 };
  CL.tuning?.register('field.reach', { group: 'Battlefields', label: 'Land read around a fight', unit: 'map units', help: "P15-01: half the length of a battlefield's footprint on the world map, along the fight's facing. Phase 15 builds the field from the land inside it.", default: READ.reach, min: 0.5, max: 5, step: 0.1, kind: 'number' });
  CL.tuning?.register('field.settlementReach', { group: 'Battlefields', label: 'Settlement seen from a fight', unit: 'map units', help: 'P15-01: a fort, town or village this close to a fight stands at the edge of its field.', default: READ.settlementReach, min: 0, max: 10, step: 0.5, kind: 'number' });
  const tun = (id, fallback) => CL.tuning?.get(id) ?? fallback;
  const reachNow = () => tun('field.reach', READ.reach);

  const W = () => CL.world;
  const aspect = () => W().aspect();
  const places = () => CL.content.table('settlements');

  /** A frame for a fight at (x, y) facing `facing` (radians, in gameplay distance: east 0, south +π/2). */
  function frame(x, y, facing, reach) {
    const k = aspect();
    const c = Math.cos(facing);
    const s = Math.sin(facing);
    const across = reach * DEPTH;
    return {
      /** Field (u, v) → map (x, y). */
      toMap(u, v) {
        const a = u * reach;
        const b = v * across;
        return [x + a * c - b * s, y + (a * s + b * c) / k];
      },
      /** Map (x, y) → field (u, v). */
      toField(mx, my) {
        const dx = mx - x;
        const dy = (my - y) * k;
        return [(dx * c + dy * s) / reach, (-dx * s + dy * c) / across];
      },
      across,
    };
  }

  /** The kind at a map point, or 'sea' / 'edge' off the map's bounds. */
  function kindAt(m, x, y) {
    const b = m.bounds;
    if (b && (x < 0 || y < 0 || x > b.w || y > b.h)) {
      const side = y > b.h ? 'south' : y < 0 ? 'north' : x > b.w ? 'east' : 'west';
      return (m.coast || []).includes(side) ? 'sea' : 'edge';
    }
    return W().terrainAt(x, y);
  }

  const round = (n) => Math.round(n * 1000) / 1000;
  const pt = (p) => [round(p[0]), round(p[1])];

  /**
   * A map polyline in field units, if any of it crosses the footprint (with a margin), else null. The
   * whole line is kept from the vertex before the first point near the field to the one after the last,
   * so a field builder can draw it running off the edges.
   */
  function clip(fr, line, margin = 0.25) {
    const pts = line.map(([px, py]) => fr.toField(px, py));
    const inside = (p) => Math.abs(p[0]) <= 1 + margin && Math.abs(p[1]) <= 1 + margin;
    // A segment crosses the box if a sample along it falls inside (segments are long: sample finely).
    const near = [];
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]];
      const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 8));
      for (let j = 0; j <= n; j++) {
        const t = j / n;
        if (inside([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) {
          near.push(i);
          break;
        }
      }
    }
    if (!near.length) return null;
    return pts.slice(near[0] - 1, near[near.length - 1] + 1).map(pt);
  }

  /** The side of the field a point (u, v) lies toward. */
  const sideOf = (u, v) => (Math.abs(u) >= Math.abs(v) ? (u >= 0 ? 'ahead' : 'behind') : v < 0 ? 'left' : 'right');

  /** A realm's culture for the art's materials, as js/art/town.js reads it ('border' when it has none). */
  function cultureOf(s) {
    const f = CL.realm?.faction?.(s.ownerFaction);
    return f?.culture || 'border';
  }

  /**
   * The land around a fight at (x, y). `facing` in radians (east 0). Options: `reach` (map units),
   * `siege` (a settlement id: the fight is at its walls, and it is the settlement read).
   * @param {number} x @param {number} y @param {number} [facing] @param {{ reach?: number, siege?: string | null }} [opts]
   */
  function at(x, y, facing = 0, { reach = reachNow(), siege = null } = {}) {
    const m = W().map();
    const fr = frame(x, y, facing, reach);
    const grid = [];
    const counts = {};
    const woods = {}; // P15-05: which forest the field's forest cells lie in (its name)
    for (let r = 0; r < GRID.rows; r++) {
      const row = [];
      const v = -1 + (2 * r) / (GRID.rows - 1);
      for (let col = 0; col < GRID.cols; col++) {
        const u = -1 + (2 * col) / (GRID.cols - 1);
        const [mx, my] = fr.toMap(u, v);
        const kind = kindAt(m, mx, my);
        if (kind === 'forest') {
          const i = (m.forests || []).findIndex((poly) => W().inPolygon?.(mx, my, poly));
          if (i >= 0) woods[i] = (woods[i] || 0) + 1 + (u === 0 && v === 0 ? GRID.cols * GRID.rows : 0);
        }
        row.push(kind);
        counts[kind] = (counts[kind] || 0) + 1;
      }
      grid.push(row);
    }
    const unit = 1 / reach; // map units → field units along the facing
    const rivers = [];
    for (const w of m.waters || []) {
      const line = clip(fr, w.line);
      if (!line) continue;
      const crossings = (w.crossings || [])
        .map((cr) => {
          const [u, v] = fr.toField(cr.x, cr.y);
          return { kind: cr.kind, u: round(u), v: round(v), r: round(cr.r * unit) };
        })
        .filter((cr) => Math.abs(cr.u) <= 1.25 && Math.abs(cr.v) <= 1.25);
      rivers.push({ line, width: round(w.width * unit), crossings, name: w.name || null });
    }
    // The March's river is drawn on the map without slowing travel (W-05a); the player sees it, so the field has it.
    if (m.river?.length) {
      const line = clip(fr, m.river);
      if (line) rivers.push({ line, width: round(READ.marchRiverWidth * unit), drawn: true, crossings: [], name: m.riverName || null });
    }
    const roads = [];
    const S = places();
    for (const road of m.roads || []) {
      for (let i = 1; i < road.length; i++) {
        const a = S[road[i - 1]];
        const b = S[road[i]];
        if (!a || !b) continue;
        const line = clip(fr, [[a.mapX, a.mapY], [b.mapX, b.mapY]]);
        if (line) roads.push({ line, width: round((m.roadWidth || 1.6) * unit) });
      }
    }
    const knolls = (m.hills || []).map(([hx, hy]) => fr.toField(hx, hy)).filter(([u, v]) => Math.abs(u) <= 1.1 && Math.abs(v) <= 1.1).map(pt);
    let settlement = null;
    const sr = tun('field.settlementReach', READ.settlementReach);
    const k = aspect();
    for (const s of Object.values(S)) {
      const dist = Math.hypot(s.mapX - x, (s.mapY - y) * k);
      if (siege ? s.id !== siege : dist > sr || (settlement && dist >= settlement.dist)) continue;
      const [u, v] = fr.toField(s.mapX, s.mapY);
      settlement = { id: s.id, name: s.placeName || s.name, type: s.type, realm: s.ownerFaction, culture: cultureOf(s), u: round(u), v: round(v), dist: round(dist), side: sideOf(u, v) };
    }
    const wood = Object.entries(woods).sort((a, b) => b[1] - a[1])[0];
    const forest = wood ? m.forestNames?.[Number(wood[0])] || null : null;
    return { x: round(x), y: round(y), facing: round(facing), reach, depth: DEPTH, ground: W().terrainAt(x, y), grid, counts, rivers, roads, knolls, settlement, siege: siege || null, forest };
  }

  /**
   * The facing of a fight with `party` (radians, gameplay distance, east 0): from your company toward
   * it; if it stands on you, the way you were heading (`heading`, a map point: the journey's target);
   * otherwise east. @param {any} c @param {{ x: number, y: number } | null} party @param {{ x: number, y: number } | null} [heading]
   */
  function facing(c, party, heading = null) {
    const w = c.world;
    const k = aspect();
    const toward = (p) => (p && Math.hypot(p.x - w.x, (p.y - w.y) * k) > 0.05 ? Math.atan2((p.y - w.y) * k, p.x - w.x) : null);
    return toward(party) ?? toward(heading) ?? 0;
  }

  /** FNV-1a over a string: a 32-bit seed. @param {string} text */
  function hash(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h >>> 0;
  }

  /**
   * A field's seed (D-P15b): from the exact place, the hour and the foe, so no two fights share a field;
   * a siege's from its settlement alone, so a fort's walls stand the same every time.
   * @param {{ x?: number, y?: number, day?: number, foe?: string | number, siege?: string | null }} at
   */
  function seed({ x = 0, y = 0, day = 0, foe = '', siege = null }) {
    if (siege) return hash(`siege:${siege}`);
    return hash(`${Math.round(x * 100)}:${Math.round(y * 100)}:${Math.floor(day * 24)}:${foe}`);
  }

  /** `{ seed, site }` for a fight with a party on the map. @param {any} c @param {any} party @param {{ x: number, y: number } | null} [heading] */
  function forParty(c, party, heading = null) {
    const w = c.world;
    const f = facing(c, party, heading);
    const foe = `party:${party?.id ?? ''}`;
    return { foe, seed: seed({ x: w.x, y: w.y, day: c.day, foe }), site: at(w.x, w.y, f) };
  }

  /** `{ seed, site }` for a fight at a site (a camp or lair): its place is fixed, so the hour varies it. @param {any} c @param {string} siteId */
  function forSite(c, siteId, heading = null) {
    const st = W().map().sites?.[siteId];
    const w = c.world;
    const f = facing(c, st ? { x: st.mapX, y: st.mapY } : null, heading);
    const foe = `site:${siteId}`;
    return { foe, seed: seed({ x: w.x, y: w.y, day: c.day, foe }), site: at(w.x, w.y, f) };
  }

  /** `{ seed, site }` for an assault on a settlement's walls: facing the walls from outside (or out of them, defending). @param {string} sid @param {'attack' | 'defend'} side */
  function forSiege(sid, side = 'attack') {
    const s = places()[sid];
    if (!s) return null;
    // The walls face whichever way; the assault's own map is fixed (D-P15b), so read the land facing east.
    return { foe: `siege:${sid}`, seed: seed({ siege: sid }), site: at(s.mapX, s.mapY, side === 'defend' ? Math.PI : 0, { siege: sid }) };
  }

  CL.site = { GRID, DEPTH, READ, at, facing, seed, hash, forParty, forSite, forSiege, sideOf };
  // The plan's name for it: CL.world.siteAt(x, y, facing).
  if (CL.world) CL.world.siteAt = at;
})(typeof window !== 'undefined' ? window : globalThis);
