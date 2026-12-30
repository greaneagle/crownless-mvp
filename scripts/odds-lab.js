// P17-19 · Are the quoted odds right? Fights a grid of battles in the field and sets what the game quoted
// beside how often they were won: five strengths (the enemy's part of yours) × sizes of company × battle sizes.
//   node scripts/odds-lab.js [seeds=10] [--sizes 40,100,200] [--men 8,20,45,90] [--ratio 0.6,0.8,1,1.25,1.6]
//     [--mix band|army|both] [--pilot masher] [--preset balanced] [--from 0] [--set id=value,...] [--jobs 5]
//     [--out file.json] [--json]
// "Strength" is the odds' own (js/autoresolve.js oddsStrength, troopsPower), before numbers are counted, so the
// same row means the same fight whatever the odds are changed to. `--out` keeps every fight, to fit odds to.
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const { spread, setup, fight } = require('./parity');

/** Who fights: robbers met by a young company, or a realm's soldiers met by a grown one. */
const MIX = {
  band: { company: ['footman', 'levy', 'hunter'], enemy: ['looter', 'reaver'] },
  army: { company: ['footman', 'guard', 'hunter', 'footman', 'longbowman', 'levy', 'spearman', 'hunter'], enemy: ['spearman', 'skirmisher', 'legionary', 'spearman'] },
};

const args = process.argv.slice(2);
const opt = (name, d) => (args.includes(name) ? args[args.indexOf(name) + 1] : d);
const list = (name, d) => opt(name, d).split(',').map(Number);

function cellsOf() {
  const mixes = opt('--mix', 'both') === 'both' ? ['band', 'army'] : [opt('--mix')];
  const out = [];
  for (const mix of mixes) for (const men of list('--men', '8,20,45,90')) for (const size of list('--sizes', '40,100,200')) for (const ratio of list('--ratio', '0.6,0.8,1,1.25,1.6')) out.push({ mix, men, size, ratio });
  return out;
}

const levers = () => opt('--set', '').split(',').filter(Boolean).map((s) => s.split('='));

/** One fight. @param {{ mix: string, men: number, size: number, ratio: number }} c @param {number} i the seed's number */
function one(c, i) {
  const m = MIX[c.mix];
  const company = Array.from({ length: c.men }, (_, k) => m.company[k % m.company.length]);
  const tweak = (CL) => {
    for (const [id, v] of levers()) CL.tuning.set(id, Number(v));
  };
  const probe = setup({ company, enemy: { [m.enemy[0]]: 1 } }, spread(i), tweak);
  const A = probe.autoresolve;
  const mine = A.oddsStrength(probe.campaign);
  const enemy = {};
  for (let k = 0, p = 0; k < 400; k++) {
    const t = m.enemy[k % m.enemy.length];
    if (k > 0 && p + A.troopPower(t) / 2 > mine * c.ratio) break;
    enemy[t] = (enemy[t] || 0) + 1;
    p += A.troopPower(t);
  }
  const CL = setup({ company, enemy, size: c.size }, spread(i), tweak);
  const e = CL.parties.current();
  const est = CL.parties.autoEstimate(CL.campaign, e);
  const share = CL.combat.fieldShare(e.def);
  const r = fight(CL, opt('--preset', 'balanced'), opt('--pilot', 'masher'));
  const g = CL.game;
  const left = (l) => l.filter((u) => u.alive && !u.routing).length;
  return { ...c, i, na: est.ownBodies, nb: est.otherBodies, pa: est.ownPower, pb: est.otherPower, onA: share.allies, onB: share.enemies, odds: est.odds, win: r.win, ended: r.ended, seconds: Math.round(r.seconds), leftA: left(g.allies) + (g.allyReserve?.length || 0), leftB: left(g.enemies) + (g.enemyReserve?.length || 0) };
}

/** The table: a row a kind of fight, a pair (quoted, won) a battle size. @param {any[]} rows */
function print(rows) {
  const sizes = [...new Set(rows.map((r) => r.size))];
  const pct = (l, f) => Math.round((100 * l.reduce((n, r) => n + f(r), 0)) / l.length);
  console.log(`mix   men  foes  part ${sizes.map((s) => `| size ${String(s).padEnd(4)} quoted won  off`).join(' ')}`);
  let sum = 0;
  let bad = 0;
  let n = 0;
  for (const mix of Object.keys(MIX)) for (const men of [...new Set(rows.map((r) => r.men))]) for (const ratio of [...new Set(rows.map((r) => r.ratio))]) {
    const l = rows.filter((r) => r.mix === mix && r.men === men && r.ratio === ratio);
    if (!l.length) continue;
    const cells = sizes.map((s) => {
      const k = l.filter((r) => r.size === s);
      if (!k.length) return `| ${''.padEnd(27)}`;
      const [q, w] = [pct(k, (r) => r.odds), pct(k, (r) => Number(r.win))];
      n++;
      sum += Math.abs(w - q);
      if (Math.abs(w - q) > 10) bad++;
      return `| ${`${Math.round(k.reduce((t, r) => t + r.seconds, 0) / k.length)} s`.padStart(9)} ${`${q}%`.padStart(6)} ${`${w}%`.padStart(4)} ${String(w - q).padStart(4)} `;
    });
    console.log(`${mix} ${String(men + 1).padStart(4)} ${String(l[0].nb).padStart(5)} ${String(ratio).padStart(5)} ${cells.join(' ')}`);
  }
  console.log(`${n} cells: ${bad} more than 10 points off; ${(sum / n).toFixed(1)} points off on average${rows.some((r) => !r.ended) ? `; ${rows.filter((r) => !r.ended).length} never ended` : ''}`);
}

if (require.main === module) {
  const seeds = Number(/^\d+$/.test(args[0] || '') ? args[0] : 10);
  const from = Number(opt('--from', 0));
  if (args.includes('--child')) {
    // A child fights whatever number it is sent, and answers with the row.
    const cells = cellsOf();
    process.on('message', ([k, i]) => process.send(one(cells[k], i)));
  } else {
    const todo = [];
    cellsOf().forEach((c, k) => {
      for (let i = from; i < from + seeds; i++) todo.push([k, i, c.men * c.size]);
    });
    todo.sort((a, b) => b[2] - a[2]); // the long ones first
    const rows = [];
    let live = Math.min(Number(opt('--jobs', 5)), todo.length);
    for (let j = live; j > 0; j--) {
      const kid = spawn(process.execPath, [__filename, ...args, '--child'], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] });
      const next = () => (todo.length ? kid.send(todo.shift().slice(0, 2)) : kid.disconnect());
      kid.on('message', (r) => {
        rows.push(r);
        next();
      });
      kid.on('exit', () => {
        if (--live) return;
        rows.sort((a, b) => a.men - b.men || a.ratio - b.ratio || a.i - b.i);
        if (opt('--out')) fs.writeFileSync(opt('--out'), JSON.stringify(rows));
        if (args.includes('--json')) console.log(JSON.stringify(rows));
        else print(rows);
      });
      next();
    }
  }
}

module.exports = { MIX, one, print };
