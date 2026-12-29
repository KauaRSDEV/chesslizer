// quanto a nota muda com mais conta: analisa trechos de 12 lances de partidas reais e guarda a avaliação em
// vários
// pontos da mesma busca. Uma posição por linha; pode parar e continuar.
// uso: funda.js <saida.jsonl> <lite|full> <linhas> <marcos em mil nós, com vírgula> <processos> [trechos]
const { spawn } = require('child_process');
const fs = require('fs');
const { Chess } = require('../node_modules/chess.js');
const [, , out, mot, npv, mk, np, qt] = process.argv;
const MARCOS = mk.split(',').map(x => x * 1000);
const G = JSON.parse(fs.readFileSync(__dirname + '/reais.json'));
let semente = 11;
const acaso = n => (semente = semente * 48271 % 2147483647) % n;
const fila = [];
const usados = new Set();
while (usados.size < (+qt || 24)) {
  const g = acaso(G.length);
  if (usados.has(g) || G[g].m.length < 40) continue;
  usados.add(g);
  const de = 14 + acaso(G[g].m.length - 14 - 13);
  const c = new Chess();
  G[g].m.forEach((u, i) => {
    if (i >= de && i <= de + 12) fila.push({ g, i, u, fen: c.fen() });
    c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  });
}
const feito = new Set(
  fs.existsSync(out)
    ? fs.readFileSync(out, 'utf8')
      .trim()
      .split('\n')
      .filter(Boolean)
      .map(l => JSON.parse(l))
      .map(x => x.g + ' ' + x.i)
    : []
);
const falta = fila.filter(x => !feito.has(x.g + ' ' + x.i));

function um() {
  const p = mot === 'lite'
    ? spawn(
      'nice',
      ['-n', '12', process.execPath, __dirname + '/../node_modules/stockfish/bin/stockfish-19-lite-single.js']
    )
    : spawn('nice', ['-n', '12', './stockfish'], { cwd: __dirname + '/../pcapp/motor' });
  let buf = '';
  let x = null;
  let l = [];
  let foto = [];
  let k = 1;
  let nos = 0;

  const prox = () => {
    x = falta.shift();
    if (!x) return void p.stdin.write('quit\n');
    l = [];
    foto = [];
    k = x.fen.split(' ')[1] === 'w' ? 1 : -1;
    p.stdin.write(`ucinewgame\nposition fen ${x.fen}\ngo nodes ${MARCOS[MARCOS.length - 1]}\n`);
  };

  const tira = () => foto.push({ n: nos, d: l[0].d, l: l.filter(y => y && y.d >= l[0].d - 2) });
  p.stdout.on('data', d => {
    buf += d;
    let q;
    while ((q = buf.indexOf('\n')) >= 0) {
      const t = buf.slice(0, q).trim();
      buf = buf.slice(q + 1);
      if (t === 'readyok') {
        prox();
      } else if (x && t.startsWith('info ') && t.includes(' pv ') && !/bound/.test(t)) {
        const n = +/ nodes (\d+)/.exec(t)[1];
        while (l[0] && foto.length < MARCOS.length - 1 && n > MARCOS[foto.length]) tira();
        nos = n;
        const s = /score (cp|mate) (-?\d+)/.exec(t);
        l[+(/multipv (\d+)/.exec(t) || [0, 1])[1] - 1] = {
          [s[1]]: s[2] * k,
          pv: / pv (.+)$/.exec(t)[1].split(' ').slice(0, 8),
          d: +/ depth (\d+)/.exec(t)[1]
        };
      } else if (x && t.startsWith('bestmove')) {
        if (l[0]) {
          while (foto.length < MARCOS.length) tira();
          fs.appendFileSync(out, JSON.stringify({ ...x, f: foto }) + '\n');
        }
        prox();
      }
    }
  });
  p.stdin.write(`uci\nsetoption name MultiPV value ${npv}\nsetoption name Hash value ${mot === 'lite' ? 16 : 64}\nisready\n`);
}

console.log(`${falta.length} de ${fila.length} posições`);
for (let i = 0; i < +np; i++) um();
