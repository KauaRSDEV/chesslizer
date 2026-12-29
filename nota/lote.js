// avalia um lote de partidas. uso: lote.js <entrada.json> <saida.json> <ms> <ini> <fim>
const { spawn } = require('child_process');
const fs = require('fs');
const { Chess } = require('../node_modules/chess.js');
const [, , inp, out, ms, a, b] = process.argv;
const G = JSON.parse(fs.readFileSync(inp)).slice(+a, +b);
const p = spawn('./stockfish', { cwd: __dirname + '/../pcapp/motor' });
let buf = '';
let job = null;
let q = [];
let res = [];
p.stdin.write('uci\nsetoption name Hash value 64\nisready\n');
const jobs = [];
G.forEach((g, gi) => {
  const c = new Chess();
  const f = [c.fen()];
  for (const u of g) {
    c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    f.push(c.fen());
  }
  res[gi] = { m: g, ev: [] };
  f.forEach((x, i) => jobs.push([gi, i, x]));
});
let k = -1;

const next = () => {
  for (;;) {
    if (++k >= jobs.length) {
      fs.writeFileSync(out, JSON.stringify(res));
      p.stdin.write('quit\n');
      process.exit();
    }
    const [g, i, f] = jobs[k];
    const c = new Chess(f);
    if (c.isGameOver()) {
      res[g].ev[i] = {
        lines: [c.isCheckmate() ? { mate: 0, won: c.turn() === 'w' ? 'b' : 'w', pv: [] } : { cp: 0, pv: [] }],
        depth: 99
      };
      continue;
    }
    job = { k: f.split(' ')[1] === 'w' ? 1 : -1, l: null };
    p.stdin.write(`position fen ${f}\ngo movetime ${ms}\n`);
    return;
  }
};

p.stdout.on('data', d => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const l = buf.slice(0, i);
    buf = buf.slice(i + 1);
    if (l.startsWith('readyok')) {
      next();
    } else if (job && l.startsWith('info ') && l.includes(' pv ') && !/bound/.test(l)) {
      const s = /score (cp|mate) (-?\d+)/.exec(l);
      job.l = { [s[1]]: +s[2] * job.k, pv: / pv (.+)$/.exec(l)[1].split(' ').slice(0, 2) };
    } else if (l.startsWith('bestmove')) {
      const [g, z] = jobs[k];
      res[g].ev[z] = { lines: [job.l] };
      job = null;
      next();
    }
  }
});
