// P12-00: deterministic new-character baseline. The casual pilot accepts every first offer and uses
// the normal campaign bot with its risk check disabled; the careful pilot retains that check.
// P12-12: each defeat says how it came about: `caught` (a retreat failed and the band brought you to
// battle), `met` (a band reached you and the pilot chose to fight it), `contract` (the contract's
// target) or `lair` (a lair it rode to). `forced7` counts the caught ones in the first week; the
// safe-opening target (D-P12j, owner 2026-12-07) reads only those.
// P17-04: `--rescued` begins right after the rescue, with its company and the origin's edge (Skip the
// opening), as a player has it; without it, the bare start.
// node scripts/early-game.js [days=30] [seeds=3] [--json] [--summary] [--jobs=N] [--rescued]
const { newCampaign } = require('./simulate-campaign');
const { makeBot } = require('../tests/helpers/campaign-bot');

const REALMS = ['valedorn', 'aurelian', 'hrothmark', 'vessaro', 'ostrand', 'saltreach'];
const ORIGINS = ['traveller', 'noble', 'farmhand', 'scout', 'peddler'];
const PILOTS = ['casual', 'careful'];

function runOne({ seed = 1, realm = 'valedorn', origin = 'farmhand', pilot = 'careful', days = 30, tune = null, rescued = false } = {}) {
  const { CL } = newCampaign(seed, origin, { realm, plain: !rescued, skip: rescued });
  const c = CL.campaign;
  if (tune) for (const [id, v] of Object.entries(tune)) CL.tuning.set(id, v);
  const originalChance = CL.autoresolve.winChance;
  if (pilot === 'casual') CL.autoresolve.winChance = () => 1; // accepts and faces the first threat rather than assessing it
  // How each battle came about, read from the encounter as the pilot settles it.
  let how = null;
  const classify = () => {
    const e = CL.parties.current();
    if (!e) return 'other';
    if (e.kind === 'site') return 'lair';
    if (e.party?.contractId && c.contract?.partyId === e.party.id) return 'contract';
    return 'met';
  };
  const P = CL.parties;
  const wrap = (name, tag) => {
    const f = P[name];
    P[name] = (...a) => {
      how = tag();
      return f(...a);
    };
    return () => {
      P[name] = f;
    };
  };
  const undo = [
    wrap('retreat', () => (classify() === 'met' ? 'caught' : classify())), // fleeing a target you rode to is still that fight
    wrap('autoResolve', () => how || classify()),
  ];
  const battles = [];
  const stop = CL.events.on('BattleResolved', (event) => {
    battles.push({ day: event.day, win: event.win, by: event.enemyTroops || [], how: how || 'other' });
    how = null;
  });
  const stopRetreat = CL.events.on('EncounterResolved', (event) => {
    if (event.kind === 'retreat') how = null; // slipped away: the next battle is a new one
  });
  const bot = makeBot(CL, { style: 'hands-off' });
  const startGold = c.gold;
  const result = bot.play(days);
  stop();
  stopRetreat();
  for (const u of undo) u();
  CL.autoresolve.winChance = originalChance;
  const losses = battles.filter((x) => !x.win);
  const firstWin = battles.find((x) => x.win);
  const firstAfterLoss = losses.length ? battles.find((x) => x.win && x.day > losses.at(-1).day) : firstWin;
  const how7 = {};
  for (const x of losses) if (x.day <= 7) how7[x.how] = (how7[x.how] || 0) + 1;
  return {
    seed, realm, origin, pilot, day: +c.day.toFixed(2), defeats: losses.length,
    first3: losses.filter((x) => x.day <= 3).length, first7: losses.filter((x) => x.day <= 7).length,
    forced7: how7.caught || 0, how7,
    first30: losses.length, byWhom: losses.flatMap((x) => x.by), retreats: result.retreats,
    gold: c.gold, goldChange: c.gold - startGold, soldiers: c.roster.length,
    firstWinDay: firstWin?.day ?? null,
    daysToRecovery: firstAfterLoss && losses.length ? +(firstAfterLoss.day - losses.at(-1).day).toFixed(2) : null,
    tuning: CL.tuning.summary(),
  };
}

function jobs({ days = 30, seeds = 3, tune = null, rescued = false } = {}) {
  const list = [];
  for (const realm of REALMS) for (const origin of ORIGINS) for (const pilot of PILOTS) {
    for (let seed = 1; seed <= seeds; seed++) list.push({ seed, realm, origin, pilot, days, tune, rescued });
  }
  return list;
}

function run(opts = {}) {
  return jobs(opts).map(runOne);
}

/** The same runs over `n` child processes (each run is independent and seeded, so the rows match `run`). */
async function runParallel(opts = {}, n = 4) {
  const { fork } = require('node:child_process');
  const list = jobs(opts);
  const rows = new Array(list.length);
  let next = 0;
  const worker = () => new Promise((done, fail) => {
    const child = fork(__filename, ['--child'], { stdio: ['ignore', 'ignore', 'inherit', 'ipc'] });
    const send = () => {
      if (next >= list.length) return child.send(null);
      const i = next++;
      child.send({ i, job: list[i] });
    };
    child.on('message', ({ i, row }) => {
      rows[i] = row;
      send();
    });
    child.on('exit', (code) => (code ? fail(new Error(`early-game child exited ${code}`)) : done()));
    send();
  });
  await Promise.all(Array.from({ length: Math.min(n, list.length) }, worker));
  return rows;
}

const share = (rows, f) => (rows.length ? +(rows.filter(f).length / rows.length).toFixed(3) : 0);
const mean = (rows, f) => (rows.length ? +(rows.reduce((a, x) => a + f(x), 0) / rows.length).toFixed(2) : 0);
/** Shares of starts defeated by day 7 (any defeat, and a forced one), by pilot, realm and origin. */
function summary(rows) {
  const out = {};
  for (const pilot of PILOTS) {
    const r = rows.filter((x) => x.pilot === pilot);
    const by = (key, vals) => Object.fromEntries(vals.map((v) => {
      const s = r.filter((x) => x[key] === v);
      return [v, `${share(s, (x) => x.first7 > 0)} / ${share(s, (x) => x.forced7 > 0)}`];
    }));
    const how7 = {};
    for (const x of r) for (const [k, n] of Object.entries(x.how7)) how7[k] = (how7[k] || 0) + n;
    out[pilot] = {
      starts: r.length,
      lost3: share(r, (x) => x.first3 > 0),
      lost7: share(r, (x) => x.first7 > 0),
      forced7: share(r, (x) => x.forced7 > 0),
      defeats7: mean(r, (x) => x.first7),
      defeats: mean(r, (x) => x.defeats),
      retreats: mean(r, (x) => x.retreats),
      how7,
      'realm lost7 / forced7': by('realm', REALMS),
      'origin lost7 / forced7': by('origin', ORIGINS),
    };
  }
  return out;
}

if (require.main === module && process.argv.includes('--child')) {
  process.on('message', (m) => {
    if (!m) return process.exit(0);
    process.send({ i: m.i, row: runOne(m.job) });
  });
} else if (require.main === module) {
  const nums = process.argv.slice(2).filter((x) => /^\d+$/.test(x)).map(Number);
  const tuneArg = process.argv.find((x) => x.startsWith('--tune='));
  const opts = { days: nums[0] || 30, seeds: nums[1] || 3, tune: tuneArg ? JSON.parse(tuneArg.slice(7)) : null, rescued: process.argv.includes('--rescued') };
  const j = Number((process.argv.find((x) => x.startsWith('--jobs=')) || '').slice(7)) || 1;
  (j > 1 ? runParallel(opts, j) : Promise.resolve(run(opts))).then((rows) => {
    if (process.argv.includes('--summary')) console.log(JSON.stringify(summary(rows), null, 2));
    else if (process.argv.includes('--json')) console.log(JSON.stringify(rows, null, 2));
    else console.table(rows);
  });
}

module.exports = { REALMS, ORIGINS, PILOTS, runOne, run, runParallel, jobs, summary };
