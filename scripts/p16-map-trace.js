// P16-03: the exact map references for Phase 16 (D-P16c). Thirty seeded days on the world map at 10, 80 and
// 200 parties (with the four armies, a fort you hold and a patrol of yours), the company riding a fixed way.
// Every advance hashes every party as it is saved (place, target, chase, what was seen of it, its troops),
// the contacts and both random counts; every day the whole campaign. tests/fixtures/p16/map-trace.json.
//   node scripts/p16-map-trace.js            compare with the recorded trace (prints the first difference)
//   node scripts/p16-map-trace.js --write    record it (only on purpose, from unchanged gameplay code)
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { loadGame, mulberry } = require('../tests/helpers/load');

const FILE = path.join(__dirname, '..', 'tests', 'fixtures', 'p16', 'map-trace.json');
const DAYS = 30;
const SCENARIOS = { 'parties-10': { parties: 10, seed: 310 }, 'parties-80': { parties: 80, seed: 380, armies: true }, 'parties-200': { parties: 200, seed: 3200, armies: true } };

function setup(name) {
  const sc = SCENARIOS[name];
  const base = mulberry(sc.seed);
  const rng = { calls: 0 };
  const random = () => {
    rng.calls++;
    return base();
  };
  const { CL } = loadGame({ seed: sc.seed, random });
  const c = CL.campaign;
  CL.world.leaveSettlement();
  CL.game.mode = 'map';
  Object.assign(c, { food: 1e6, gold: 1e6 });
  const b = CL.world.bounds();
  const ids = Object.values(CL.content.table('party_templates')).filter((t) => t.count > 0).map((t) => t.id);
  if (sc.parties < 20) c.parties = c.parties.filter((p) => !p.lordId).slice(0, sc.parties);
  for (let k = 0; c.parties.filter((p) => !p.lordId).length < sc.parties; k++) {
    const p = CL.parties.spawn(c, ids[k % ids.length]);
    [p.x, p.y] = CL.world.clampToMap(random() * b.w, random() * b.h, 2);
  }
  if (sc.armies) CL.armies.testArmies(c, c.world);
  const fort = Object.values(CL.content.table('settlements')).find((s) => s.type === 'fort');
  if (c.holdings?.[fort.id]) c.holdings[fort.id].holder = CL.realm.PLAYER;
  // The opening is over (until then the world lets the company pass), and two veterans lead patrols on a road.
  for (const q of Object.values(CL.content.table('quests'))) if (q.opening && c.story.quests[q.id]) c.story.quests[q.id].status = 'done';
  if (CL.story.openingOn(c)) throw new Error('the opening is still on');
  const vet = Object.values(CL.content.table('troops')).find((t) => t.tier === CL.detachments.CAPTAIN.tier).id;
  const near = Object.values(CL.content.table('settlements')).slice(0, 2).map((s) => s.id);
  let sent = 0;
  for (const s of c.roster.slice(0, 2)) {
    s.troop = vet;
    s.record.battles = 50;
    if (CL.detachments.send(c, { captain: { kind: 'soldier', id: s.id }, soldierIds: [s.id], order: { objective: 'road', road: near, days: 14 } }).ok) sent++;
  }
  c.roster.length = Math.min(c.roster.length, 1);
  CL.tuning.set('pursuit.ratio', 0.5); // weak, and hunted by bolder bands than the game's: chases, searches and contacts happen
  return { CL, c, b, rng, sent, sc, ids, random };
}

function trace(name, count = DAYS) {
  const { CL, c, b, rng, sent, sc, ids, random } = setup(name);
  const h = crypto.createHash('sha256');
  const days = [];
  const from = c.day;
  const seen = { contacts: 0, hunted: 0, sightings: 0, chases: 0, sent };
  const start = { x: c.world.x, y: c.world.y };
  for (let d = 0; d < count; d++) {
    // The crowd thins as it fights: made up again each morning, so every day has its number.
    for (let k = d; c.parties.filter((p) => !p.lordId && p.detachment == null).length < sc.parties; k++) {
      const p = CL.parties.spawn(c, ids[k % ids.length]);
      [p.x, p.y] = CL.world.clampToMap(random() * b.w, random() * b.h, 2);
    }
    // Two bands ride up each morning, at the edge of their sight, or nobody would find the company.
    const bands = c.parties.filter((p) => CL.content.get('party_templates', p.template).kind === 'bandit' && !p.questTag && p.ignoreUntil <= c.day);
    for (const [k, p] of bands.slice(0, 2).entries()) [p.x, p.y] = CL.world.clampToMap(c.world.x + 5 + d % 4, c.world.y + (k ? 3 : -3), 2);
    const hours = d % 5 ? 1 : 0.25; // some days in the frame's small steps, most an hour at once
    for (let t = 0; t < 24 / hours; t++) {
      const rode = d * 12 + Math.min(12, t * hours); // twelve hours on the way, twelve camped, so a chase can end
      const a = (rode / 120) * Math.PI * 2; // around in ten days
      [c.world.x, c.world.y] = CL.world.clampToMap(start.x + (1 - Math.cos(a)) * b.w * 0.2, start.y + Math.sin(a) * b.h * 0.2, 2);
      CL.game.contactParty = null;
      CL.clock.advance(c, hours, 'travel');
      const met = CL.game.contactParty;
      if (met != null) {
        seen.contacts++;
        const p = c.parties.find((q) => q.id === met);
        if (p) p.ignoreUntil = c.day + 0.5;
      }
      seen.sightings += c.parties.filter((p) => p.seenAt?.day === c.day).length;
      seen.hunted += c.parties.filter((p) => p.chasing === 'player').length;
      seen.chases += c.parties.filter((p) => p.chasing != null).length;
      h.update(`${met}|${rng.calls}|${JSON.stringify(c.parties)}\n`);
    }
    // P17-41: a hero is a man or a woman now; the recording's hero, drawn as a man, was saved as 'unspecified'. Only the word.
    const hero = c.character && { ...c.character, gender: c.character.gender === 'man' ? 'unspecified' : c.character.gender };
    // The build's own number is no part of the world, nor is what the guide has taught (P17-02) or the count of battles (P17-29), both saved since the recording.
    h.update(JSON.stringify({ ...c, character: hero, contentVersion: null, story: { ...c.story, guide: undefined }, honour: { ...c.honour, tally: undefined } }));
    days.push(h.copy().digest('hex').slice(0, 16));
  }
  return { digest: h.digest('hex'), days, summary: { ...seen, days: Math.round(c.day - from), parties: c.parties.length, rngCalls: rng.calls } };
}

const recorded = () => JSON.parse(fs.readFileSync(FILE, 'utf8'));
/** The first day that differs from the recorded trace, or null (`count` days: the tests play fewer). */
function compare(name, count = DAYS, fresh = trace(name, count)) {
  const want = recorded().scenarios[name];
  const day = fresh.days.findIndex((x, i) => x !== want.days[i]);
  return day < 0 && fresh.days.length === count ? null : { scenario: name, day, fresh: fresh.summary, recorded: want.summary };
}

if (require.main === module) {
  const { execFile } = require('node:child_process');
  const write = process.argv.includes('--write');
  const one = process.argv.find((a) => SCENARIOS[a]);
  if (one) console.log(JSON.stringify(trace(one)));
  else {
    // Each scenario in its own process, side by side.
    const run = (k) => new Promise((ok, no) => execFile(process.execPath, [__filename, k], { maxBuffer: 1e8 }, (e, out) => (e ? no(e) : ok([k, JSON.parse(out)]))));
    Promise.all(Object.keys(SCENARIOS).map(run)).then((list) => {
      for (const [k, t] of list) {
        const d = write ? null : compare(k, DAYS, t);
        if (d) process.exitCode = 1;
        console.log(d ? `DIFFERS ${JSON.stringify(d)}` : `${write ? 'recorded' : 'same'} ${k} ${JSON.stringify(t.summary)}`);
      }
      if (write) fs.writeFileSync(FILE, `${JSON.stringify({ recorded: 'P16-03, before its changes (9.2.4 gameplay), scripts/p16-map-trace.js --write', scenarios: Object.fromEntries(list) }, null, 1)}\n`);
    });
  }
}

module.exports = { SCENARIOS, setup, trace, compare, recorded, FILE };
