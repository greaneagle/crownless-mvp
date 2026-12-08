// P12-19: world events (js/happenings.js) over 90 days of the living world, a company standing aside:
// how often they start, of which kinds, where (region and place), how often the same place sees one
// again, and how much of the time none, one, two or three are open.
//   node scripts/events-lab.js [days=90] [seeds=1,2,3]
const { loadGame } = require('../tests/helpers/load');

const [days = 90, seedArg = '1,2,3'] = process.argv.slice(2);
const seeds = String(seedArg).split(',').map(Number);

function run(seed) {
  const { CL } = loadGame({ seed, worldParties: true, worldEvents: true, mapSpeed: null });
  const c = CL.campaign;
  const H = CL.happenings;
  c.food = 1e4;
  c.gold = 1e6;
  const seen = new Map();
  const open = [0, 0, 0, 0];
  for (let step = 0; step < Number(days) * 4; step++) {
    CL.party.advanceDays(0.25);
    const now = H.state(c).open;
    open[Math.min(3, now.length)]++;
    for (const e of now) if (!seen.has(e.id)) seen.set(e.id, { ...e });
  }
  const region = (sid) => {
    const s = CL.content.get('settlements', sid);
    return CL.world.regionAt(s.mapX, s.mapY)?.id || 'none';
  };
  const list = [...seen.values()];
  const count = (keys) => {
    const m = {};
    for (const k of keys) m[k] = (m[k] || 0) + 1;
    return m;
  };
  const tally = (key) => count(list.map(key));
  const places = tally((e) => e.place);
  const regions = Object.fromEntries(Object.values(CL.world.map().regions || {}).map((r) => [r.id, 0]));
  for (const e of list) regions[region(e.place)] = (regions[region(e.place)] || 0) + 1;
  const gaps = list.map((e) => e.start).sort((a, b) => a - b).map((d, i, a) => (i ? d - a[i - 1] : null)).filter((x) => x != null);
  return {
    seed,
    events: list.length,
    perTenDays: +((list.length / Number(days)) * 10).toFixed(1),
    meanGap: +(gaps.reduce((a, b) => a + b, 0) / Math.max(1, gaps.length)).toFixed(1),
    kinds: tally((e) => e.kind),
    regions,
    places: Object.keys(places).length,
    twiceOrMore: Object.values(places).filter((n) => n >= 2).length,
    mostAtOnePlace: Math.max(0, ...Object.values(places)),
    openShare: open.map((n) => `${Math.round((n / (Number(days) * 4)) * 100)}%`),
    results: count(H.state(c).past.map((p) => p.result)), // the last 20 resolved
  };
}

for (const s of seeds) console.log(JSON.stringify(run(s)));
