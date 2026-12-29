// analisa uma partida e grava as avaliações. uso: av.js <pgn> <saida.json> <motor: lite|caminho> <ms ou d18>
// [threads]
const { spawn } = require('child_process');
const fs = require('fs');
const { Chess } = require('../node_modules/chess.js');
const [, , pg, out, mot, lim, th] = process.argv;
const c = new Chess();
c.loadPgn(fs.readFileSync(pg, 'utf8'));
const mv = c.history({ verbose: true });
const fens = [mv[0].before, ...mv.map(m => m.after)];
const p = mot === 'lite'
  ? spawn('node', [__dirname + '/../node_modules/stockfish/bin/stockfish-19-lite-single.js'])
  : spawn(mot);
let buf = '', job = null;
p.stdin.write(`uci\nsetoption name MultiPV value 2\nsetoption name Hash value ${mot === 'lite' ? 32 : 256}\n${th ? `setoption name Threads value ${th}\n` : ''}isready\n`);
const ev = [];
let i = -1;

const next = () => {
  i++;
  if (i >= fens.length) {
    fs.writeFileSync(out, JSON.stringify({ fens, ev, moves: mv.map(m => m.san) }));
    p.stdin.write('quit\n');
    process.exit();
  }
  const g = new Chess(fens[i]);
  if (g.isGameOver()) {
    ev[i] = {
      lines: [g.isCheckmate() ? { mate: 0, won: g.turn() === 'w' ? 'b' : 'w', pv: [] } : { cp: 0, pv: [] }],
      depth: 99
    };
    return next();
  }
  job = { l: [], d: 0, k: g.turn() === 'w' ? 1 : -1 };
  p.stdin.write(`position fen ${fens[i]}\ngo ${lim[0] === 'd' ? 'depth ' + lim.slice(1) : 'movetime ' + lim}\n`);
};

p.stdout.on('data', d => {
  buf += d;
  let k;
  while ((k = buf.indexOf('\n')) >= 0) {
    const l = buf.slice(0, k).trim();
    buf = buf.slice(k + 1);
    if (l === 'readyok') {
      next();
    } else if (job && l.startsWith('info ') && l.includes(' pv ') && !/bound/.test(l)) {
      const n = +(/multipv (\d+)/.exec(l) || [0, 1])[1];
      const s = /score (cp|mate) (-?\d+)/.exec(l);
      const dp = +/depth (\d+)/.exec(l)[1];
      job.l[n - 1] = { [s[1]]: +s[2] * job.k, pv: / pv (.+)$/.exec(l)[1].split(' ').slice(0, 10), d: dp };
      if (n === 1) job.d = dp;
    } else if (l.startsWith('bestmove')) {
      ev[i] = { lines: job.l.filter(x => x && x.d >= job.d - 2), depth: job.d };
      job = null;
      next();
    }
  }
});
