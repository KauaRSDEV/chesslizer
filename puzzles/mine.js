// node puzzles/mine.js partidas.txt saida.jsonl parte de N
const { spawn } = require('child_process');
const fs = require('fs');
const { Chess } = require('chess.js');
const F = require('../src/forge.js');
const [, , inp, outp, part, of] = process.argv;
const p = spawn('/usr/games/stockfish');
let buf = '', job = null;
p.stdin.write('uci\nsetoption name Threads value 1\nsetoption name Hash value 64\nisready\n');
p.stdout.on('data', d => {
  buf += d;
  let i;
  while ((i = buf.indexOf('\n')) >= 0) {
    const l = buf.slice(0, i);
    buf = buf.slice(i + 1);
    if (!job) continue;
    if (l.startsWith('info ') && l.includes(' pv ') && !/bound/.test(l)) {
      const n = +(/multipv (\d+)/.exec(l) || [0, 1])[1];
      const s = /score (cp|mate) (-?\d+)/.exec(l);
      job.l[n - 1] = {
        score: s[1] === 'cp' ? Math.max(-3000, Math.min(3000, +s[2]))
          : s[2] > 0 ? 10000 - s[2]
          : -10000 - s[2],
        pv: / pv (.+)$/.exec(l)[1].split(' ')
      };
    } else if (l.startsWith('bestmove')) {
      const j = job;
      job = null;
      j.ok(j.l.filter(Boolean));
    }
  }
});
let calls = 0;

const ask = (fen, depth, n) => new Promise(ok => {
    calls++;
    job = { l: [], ok };
    p.stdin.write(`setoption name MultiPV value ${n}\nposition fen ${fen}\ngo depth ${depth}\n`);
  });

(async () => {
  let n = 0, g = 0;
  const t0 = Date.now();
  const out = fs.createWriteStream(outp, { flags: 'a' });
  const L = fs.readFileSync(inp, 'utf8').trim().split('\n').filter((_, i) => i % +of === +part);
  for (const l of L) {
    const r = await F.mine(Chess, ask, l.split(' '), 9, 14);
    g++;
    for (const x of r) {
      const ok = await F.solve(Chess, ask, x.f, 18);
      if (ok && ok.s.split(' ')[0] === x.s.split(' ')[0]) {
        ok.p = x.p;
        out.write(JSON.stringify(ok) + '\n');
        n++;
      }
    }
  }
  console.log(g, 'partidas', n, 'puzzles', calls, 'consultas', ((Date.now() - t0) / 1000).toFixed(0), 's');
  p.kill();
})();
