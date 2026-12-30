// P17-18: what happens in an assault on a fort's walls: who falls where and to what, who stands about
// in reach of the wall, and who wins. The fights are parity.js's (`--siege`): you three days into a siege
// of Castra Nova, the campaign bot leading as a careful captain, or holding it against Valedorn's lords.
//
//   node scripts/siege-lab.js [seeds=20] [--side attack|defend] [--size 150] [--ladders 3 (with the ram, as after three days of siege; 1 or 2: without)]
//        [--company 1] (how many times parity's company) [--garrison 1] [--from 0] [--only infantry|archer] [--orders follow|charge|hold]
//        [--set id=value,...] (Debug's levers) [--jobs 6] [--json]
//
// "Through the wall": a blow from one side of the solid wall that lands on the other. "Stood about": an
// attacker who, for over three seconds at a time, neither moved, climbed, fought, worked the ram nor held a shield up,
// within reach of the wall. It only reads the game.
const { spawn } = require('node:child_process');
const { siegeSetup, siegeFight, spread } = require('./parity');

const args = process.argv.slice(2);
const opt = (name, fallback) => (args.includes(name) ? args[args.indexOf(name) + 1] : fallback);
const REACH = 90; // px outside the wall: within a spear's reach of it, and a step

/** One assault. @param {any} o @param {number} i the seed's number */
function one(o, i) {
  const { CL, s } = siegeSetup(o.side, spread(1000 + o.from + i), o.size);
  const c = CL.campaign;
  for (const [id, v] of o.set) if (!CL.tuning.set(id, v)) throw new Error(`no such lever or value: ${id}=${v}`);
  if (o.side === 'attack') s.began = c.day - (o.ram ? 3.5 : o.ladders + 0.5);
  if (o.only) c.roster = c.roster.filter((x) => CL.content.troop(x.troop).role === o.only);
  const garrison = CL.realm.holding(s.sid, c).garrison;
  for (const t of Object.keys(garrison)) garrison[t] = Math.max(1, Math.round(garrison[t] * o.garrison)); // P17-19
  const men = [...c.roster];
  if (o.company < 1) c.roster = c.roster.filter((_, k) => Math.floor((k + 1) * o.company) > Math.floor(k * o.company)); // an even part of it
  for (let k = men.length; k < men.length * o.company; k++) CL.save.addSoldier(c, men[k % men.length].troop);
  const odds = o.side === 'attack' ? CL.sieges.odds(c, s) : null;
  const g = CL.game;
  const r = { odds, falls: {}, foes: {}, through: 0, blows: 0, idle: 0, climbed: 0, inside: 0, first: null };
  const sideOf = (u) => Math.sign(u.x - g.battleMap.wall.centre) * g.battleMap.wall.outside; // 1 outside, −1 inside
  const gapAt = (u) => g.battleMap.wall.gaps.find((x) => Math.abs(u.y - x.y) < x.h / 2 && (x.kind !== 'gate' || g.battleMap.gateOpen));
  const where = (u) => {
    const w = g.battleMap.wall;
    const d = (u.x - w.centre) * w.outside;
    if (gapAt(u)?.kind === 'ladder' && Math.abs(d) < w.w / 2 + 20) return 'ladder';
    return d < 0 ? 'inside' : d < REACH ? 'foot' : 'field';
  };
  const onHit = CL.report.onHit;
  CL.report.onHit = (gg, target, source, result, shot, dealt) => {
    if (source && !shot && result) {
      r.blows++;
      if (sideOf(source) !== sideOf(target) && !(gapAt(source) && gapAt(source) === gapAt(target))) r.through++;
    }
    if (result === 'down' && source) {
      const into = target.team === 'ally' ? r.falls : r.foes;
      const k = `${where(target)}·${shot ? 'shot' : 'blow'}`;
      into[k] = (into[k] || 0) + 1;
    }
    return onHit(gg, target, source, result, shot, dealt);
  };
  const update = CL.combat.update;
  const was = new Map();
  const up = new Set();
  CL.combat.update = (dt) => {
    if (g.t === 0 && o.orders) for (const k of Object.keys(g.orders)) CL.combat.order(k, o.orders);
    update(dt);
    if (g.mode !== 'battle') return;
    let inside = 0;
    for (const u of o.side === 'attack' ? g.allies : g.enemies) {
      if (!u.alive || u.routing) continue;
      const at = where(u);
      if (at === 'inside') {
        inside++;
        up.add(u);
        r.first ??= Math.round(g.t);
      }
      const w = was.get(u) || { x: u.x, y: u.y, t: 0 };
      if (at !== 'foot' || (u.crew && !g.battleMap.gateOpen) || u.swing || u.shot > 0 || u.guard || Math.hypot(u.x - w.x, u.y - w.y) > 12) Object.assign(w, { x: u.x, y: u.y, t: 0 });
      else {
        w.t += dt;
        if (w.t > 3) r.idle += dt;
      }
      was.set(u, w);
    }
    r.inside = Math.max(r.inside, inside);
  };
  const f = siegeFight(CL, o.side, s);
  r.climbed = up.size;
  const left = (l) => l.filter((u) => u.alive && !u.routing).length;
  return { ...r, win: f.win, ended: f.ended, seconds: Math.round(f.seconds), heroDown: !g.hero.alive, holdT: Math.round(g.siege?.holdT || 0), gate: Boolean(g.siege?.gateOpen), mine: left(g.allies), theirs: left(g.enemies) + (g.enemyReserve?.length || 0), of: [g.allies.length + (g.allyReserve?.length || 0), g.enemies.length] };
}

const o = {
  side: opt('--side', 'attack'),
  size: Number(opt('--size', 150)),
  ladders: Number(opt('--ladders', 3)),
  ram: Number(opt('--ladders', 3)) >= 3,
  from: Number(opt('--from', 0)), // P17-19: other seeds
  company: Number(opt('--company', 1)),
  garrison: Number(opt('--garrison', 1)),
  only: opt('--only', null),
  orders: opt('--orders', null),
  set: opt('--set', '').split(',').filter(Boolean).map((x) => { const [k, v] = x.split('='); return [k, v === 'true' ? true : v === 'false' ? false : Number(v)]; }),
};

async function main() {
  const seeds = Number(args.find((a, i) => /^\d+$/.test(a) && !args[i - 1]?.startsWith('--')) ?? 20);
  const jobs = Math.min(seeds, Number(opt('--jobs', 6)));
  const rows = (await Promise.all(Array.from({ length: jobs }, (_, j) => new Promise((done, fail) => {
    const p = spawn(process.execPath, [__filename, ...args, '--part', `${j}/${jobs}/${seeds}`], { stdio: ['ignore', 'pipe', 'inherit'] });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.on('close', (code) => (code ? fail(new Error(`part ${j} stopped`)) : done(JSON.parse(out))));
  })))).flat();
  if (args.includes('--json')) return console.log(JSON.stringify(rows));
  const mean = (f) => rows.reduce((n, r) => n + Number(f(r) || 0), 0) / rows.length;
  const sum = (k) => {
    const all = {};
    for (const r of rows) for (const [w, n] of Object.entries(r[k])) all[w] = (all[w] || 0) + n / rows.length;
    return Object.entries(all).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ${n.toFixed(1)}`).join(', ') || 'none';
  };
  const f = (n) => n.toFixed(1);
  console.log(`${args.join(' ')}\n  won ${f(100 * mean((r) => r.win))}%${o.side === 'attack' ? ` (odds ${f(100 * mean((r) => r.odds))}%)` : ''} · ${f(mean((r) => r.seconds))} s · hero down ${f(100 * mean((r) => r.heroDown))}% · gate ${f(100 * mean((r) => r.gate))}% · not ended ${rows.filter((r) => !r.ended).length}`);
  console.log(`  yours fell: ${sum('falls')}\n  theirs fell: ${sum('foes')}`);
  console.log(`  left standing ${f(mean((r) => r.mine))} against ${f(mean((r) => r.theirs))} · over the wall ${f(mean((r) => r.climbed))}, most at once ${f(mean((r) => r.inside))}, first at ${f(mean((r) => r.first))} s · through the wall ${f(mean((r) => r.through))} of ${f(mean((r) => r.blows))} blows · stood about ${f(mean((r) => r.idle))} s`);
}

if (require.main === module) {
  const part = opt('--part', null);
  if (part) {
    const [j, n, seeds] = part.split('/').map(Number);
    const rows = [];
    for (let i = 1; i <= seeds; i++) if (i % n === j) rows.push(one(o, i));
    process.stdout.write(JSON.stringify(rows));
  } else main();
}

module.exports = { one };
