// analisa partidas inteiras com um dos motores e vai gravando uma por linha (pode parar e continuar).
// uso: analisa.js <partidas.json> <saida.jsonl> <lite|full> <nós por posição> <processos> [máximo de partidas
// por faixa]
const { spawn } = require('child_process');
const fs = require('fs');
const { Chess } = require('../node_modules/chess.js');
const [, , inp, out, mot, nos, np, por] = process.argv;
const FX = [300, 700, 1000, 1300, 1600, 1900, 2200, 3000];
const G = JSON.parse(fs.readFileSync(inp)).map((g, i) => ({ ...g, i }));
const B = FX.slice(1).map((b, k) => G.filter(g => {
    const r = (g.r[0] + g.r[1]) / 2;
    return r >= FX[k] && r < b;
  }).slice(0, +por || 99));
const fila = [];
for (let k = 0; k < 99; k++) {
  for (const b of B) {
    if (b[k]) fila.push(b[k]);
  }
}
const feito = new Set(
  fs.existsSync(out)
    ? fs.readFileSync(out, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l).i)
    : []
);
const falta = fila.filter(g => !feito.has(g.i));
let vivos = 0;

function um() {
  const p = mot === 'lite'
    ? spawn(
      'nice',
      ['-n', '10', process.execPath, __dirname + '/../node_modules/stockfish/bin/stockfish-19-lite-single.js']
    )
    : spawn('nice', ['-n', '10', './stockfish'], { cwd: __dirname + '/../pcapp/motor' });
  vivos++;
  let buf = '', job = null, g = null, fens, ev, i;
  p.stdin.write(`uci\nsetoption name MultiPV value 2\nsetoption name Hash value 32\nisready\n`);

  const nova = () => {
    g = falta.shift();
    if (!g) {
      p.stdin.write('quit\n');
      if (!--vivos) process.exit();
      return;
    }
    const c = new Chess();
    fens = [c.fen()];
    for (const u of g.m) {
      c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      fens.push(c.fen());
    }
    ev = [];
    i = -1;
    p.stdin.write('ucinewgame\n');
    prox();
  };

  const prox = () => {
    for (;;) {
      if (++i >= fens.length) {
        fs.appendFileSync(out, JSON.stringify({ i: g.i, m: g.m, r: g.r, acc: g.acc, ev }) + '\n');
        return nova();
      }
      const c = new Chess(fens[i]);
      if (c.isGameOver()) {
        ev[i] = {
          lines: [
            c.isCheckmate() ? { mate: 0, won: c.turn() === 'w' ? 'b' : 'w', pv: [] } : { cp: 0, pv: [] }
          ],
          depth: 99
        };
        continue;
      }
      job = { l: [], d: 0, k: fens[i].split(' ')[1] === 'w' ? 1 : -1 };
      p.stdin.write(`position fen ${fens[i]}\ngo nodes ${nos}\n`);
      return;
    }
  };

  p.stdout.on('data', d => {
    buf += d;
    let k;
    while ((k = buf.indexOf('\n')) >= 0) {
      const l = buf.slice(0, k).trim();
      buf = buf.slice(k + 1);
      if (l === 'readyok') {
        nova();
      } else if (job && l.startsWith('info ') && l.includes(' pv ') && !/bound/.test(l)) {
        const n = +(/multipv (\d+)/.exec(l) || [0, 1])[1];
        const s = /score (cp|mate) (-?\d+)/.exec(l);
        const dp = +/depth (\d+)/.exec(l)[1];
        job.l[n - 1] = { [s[1]]: +s[2] * job.k, pv: / pv (.+)$/.exec(l)[1].split(' ').slice(0, 6), d: dp };
        if (n === 1) job.d = dp;
      } else if (l.startsWith('bestmove')) {
        ev[i] = { lines: job.l.filter(x => x && x.d >= job.d - 2), depth: job.d };
        job = null;
        prox();
      }
    }
  });
}

for (let k = 0; k < +np; k++) um();
