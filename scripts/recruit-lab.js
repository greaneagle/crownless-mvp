// P12-17: how long rebuilding takes, and whether the world's lords keep their men.
//   node scripts/recruit-lab.js [days=180] [seeds=1,2,3] [--open]
// 1. A rich company (gold and room for 200) rebuilds 50 and 150 soldiers from nothing: it hires all a
//    place offers, then rides to the place it can reach and hire from soonest. Days and stops.
// 2. Recovery: after that rebuild, the company loses every man; the days to the nearest place that
//    will give it five men (riding, then waiting there).
// 3. The landed world for `days` days: the lords' households (men against full strength, monthly) and
//    the forts' garrisons. `--open` sets every offer to 100000 men, as before P12-17, to compare.
const { loadGame } = require('../tests/helpers/load');

const args = process.argv.slice(2);
const open = args.includes('--open');
const [days = 180, seedArg = '1,2,3'] = args.filter((a) => !a.startsWith('--'));
const seeds = String(seedArg).split(',').map(Number);

function openUp(CL) {
  if (!open) return;
  const get = CL.tuning.get;
  CL.tuning.get = (id) => (['offer.town', 'offer.fort', 'offer.village'].includes(id) ? 100000 : get(id));
}

/** Places this company may hire at, and the days it takes to ride there from where it is. */
function places(CL) {
  const c = CL.campaign;
  const speed = CL.world.speedOf(null, c) * 24; // map units a day
  return Object.values(CL.content.table('settlements'))
    .filter((s) => s.services.includes('recruit') && CL.rights.may(c, 'player', 'recruit', s.id).ok)
    .map((s) => ({ s, ride: s.id === c.world.location ? 0 : CL.world.mapDist(c.world.x, c.world.y, s.mapX, s.mapY) / speed }));
}

/** Ride to the place that gives `want` men soonest (riding, then waiting there). Returns the days spent. */
function goNext(CL, want) {
  const c = CL.campaign;
  let best = null;
  for (const { s, ride } of places(CL)) {
    const wait = CL.party.daysUntil(c, s.id, want);
    if (wait == null) continue;
    const t = Math.max(ride, wait); // the men come back while you ride
    if (!best || t < best.t) best = { s, t };
  }
  if (!best) return null;
  c.day += best.t;
  Object.assign(c.world, { x: best.s.mapX, y: best.s.mapY, location: best.s.id });
  return best.t;
}

function hireAll(CL, target) {
  const c = CL.campaign;
  let n = 0;
  while (c.roster.length < target) {
    const id = CL.party.recruitsHere().sort((a, b) => CL.party.recruitPrice(a) - CL.party.recruitPrice(b))[0];
    if (!id || !CL.party.recruit(id, { write: false })) break;
    n++;
  }
  return n;
}

function rebuild(seed, target) {
  const { CL } = loadGame({ seed, mapSpeed: null }); // the game's own map speed (Relaxed)
  openUp(CL);
  const c = CL.campaign;
  Object.assign(c, { gold: 1e6, renown: 1e5 });
  c.roster.length = 0;
  const start = CL.content.get('settlements', CL.world.map().start);
  Object.assign(c.world, { x: start.mapX, y: start.mapY, location: start.id });
  const day0 = c.day;
  let stops = 0;
  for (let i = 0; i < 100 && c.roster.length < target; i++) {
    if (hireAll(CL, target)) stops++;
    if (c.roster.length >= target) break;
    if (goNext(CL, Math.min(5, target - c.roster.length)) == null) break;
  }
  const out = { days: c.day - day0, stops, men: c.roster.length, cost: 1e6 - c.gold };
  // Recovery: every man lost here.
  c.roster.length = 0;
  const d1 = c.day;
  const back = goNext(CL, 5);
  out.recover = back == null ? null : c.day - d1;
  return out;
}

function world(seed, n) {
  const { CL } = loadGame({ party: true, worldParties: true, worldEvents: true, seed });
  openUp(CL);
  const c = CL.campaign;
  const free = CL.realm.kingdoms(c).find((f) => f.freeCity);
  const s = Object.values(CL.content.table('settlements')).find((x) => x.ownerFaction === free?.id) || CL.content.get('settlements', CL.world.map().start);
  Object.assign(c.world, { x: s.mapX, y: s.mapY, location: s.id });
  CL.game.mode = 'settlement';
  CL.story.state(c).flags.ending ||= CL.realm.realms(c)[0].id;
  const count = (t) => Object.values(t || {}).reduce((a, b) => a + b, 0);
  const months = [];
  let low = 1;
  for (let d = 1; d <= n; d++) {
    Object.assign(c, { food: 1e4, gold: 1e4 });
    CL.party.advanceDays(1);
    CL.game.contactParty = null;
    const lords = c.parties.filter((p) => p.lordId && c.people[p.lordId]);
    const share = lords.reduce((a, p) => a + count(p.troops) / Math.max(1, CL.lords.sizeFor(c, p.lordId)), 0) / Math.max(1, lords.length);
    low = Math.min(low, share);
    if (d % 30 === 0) {
      const forts = Object.entries(c.holdings).filter(([, h]) => h.kind === 'fort' && h.garrison);
      const garrison = forts.reduce((a, [, h]) => a + count(h.garrison), 0) / Math.max(1, forts.length);
      const thin = lords.filter((p) => CL.lords.thin(c, p)).length;
      months.push(`${Math.round(share * 100)}%/${thin}/${Math.round(garrison)}`);
    }
  }
  return { months, low: Math.round(low * 100), wars: Object.values(c.relations).filter((r) => r.state === 'war').length };
}

console.log(open ? 'Offers open (as before P12-17)' : 'Offers as tuned');
for (const seed of seeds) {
  const a = rebuild(seed, 50);
  const b = rebuild(seed, 150);
  const f = (r) => `${r.men} men in ${r.days.toFixed(1)} days, ${r.stops} stops, ${r.cost} crowns; recovery ${r.recover == null ? 'none' : `${r.recover.toFixed(1)} days`}`;
  console.log(`seed ${seed}: rebuild 50: ${f(a)}`);
  console.log(`seed ${seed}: rebuild 150: ${f(b)}`);
}
for (const seed of seeds) {
  const w = world(seed, Number(days));
  console.log(`seed ${seed}, ${days} days: lords' strength/thin lords/men a fort, monthly: ${w.months.join(' ')}; lowest strength ${w.low}%`);
}
