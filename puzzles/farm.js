// node puzzles/farm.js saida.jsonl segundos
const { spawn } = require('child_process');
const fs = require('fs');
const { Chess } = require('chess.js');
const F = require('../src/forge.js');
const [, , outp, secs] = process.argv;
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
  const seen = new Set();
  while (Date.now() - t0 < secs * 1000) {
    const T = [25, 40, 60, 90][g % 4];
    const r = await F.farm(Chess, ask, T, 13);
    g++;
    for (const x of r) {
      if (seen.has(x.f)) continue;
      seen.add(x.f);
      const ok = await F.solve(Chess, ask, x.f, 18);
      if (ok && ok.s.split(' ')[0] === x.s.split(' ')[0]) {
        ok.p = x.p;
        out.write(JSON.stringify(ok) + '\n');
        n++;
      }
    }
    if (g % 20 === 0) {
      console.log(g, 'partidas', n, 'puzzles', ((Date.now() - t0) / 1000).toFixed(0), 's');
    }
  }
  console.log(g, 'partidas', n, 'puzzles', calls, 'consultas');
  p.kill();
})();
