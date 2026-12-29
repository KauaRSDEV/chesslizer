// lances especiais, com um leitor de mentira que acerta 97% do tipo e às vezes troca
const { Chess } = require('chess.js');
const S = require('../src/segue.js');
const K = ['', 'P', 'N', 'B', 'R', 'Q', 'K', 'p', 'n', 'b', 'r', 'q', 'k'];
let sd = 7;
const rnd = () => (sd = sd * 16807 % 2147483647) / 2147483647;

const ler = (pl, troca = 0) => {
  const P = new Float32Array(832).fill(.002);
  pl.forEach((c, s) => {
    let k = K.indexOf(c);
    if (k && rnd() < troca) k = (k < 7 ? 1 : 7) + Math.floor(rnd() * 6);
    P[s * 13 + k] = .97;
  });
  return P;
};

const pl = f => S.place(f);

const poe = (p, m) => {
  const q = p.slice();
  for (const [s, c] of m) q[S.un(s)] = c;
  return q;
};

function roda(nome, fen, cenas, quer, prev) {
  const g = new S.Segue(Chess);
  g.set(fen, prev);
  g.begin(ler(pl(fen)));
  let t = 0;
  let out = [];
  for (const [p, seg] of cenas) {
    for (let a = 0; a < seg; a += .3) {
      t += 300;
      const e = g.feed(ler(p, .1), t);
      if (!['wait', 'none', 'follow'].includes(e.type)) {
        const k = e.type + ' ' + (e.moves || [e.from + e.to + ' ' + e.why]);
        if (out[out.length - 1] !== k) out.push(k);
        if (e.type === 'move' || e.type === 'replace') {
          const u = e.moves;
          let f = g.fen;
          for (const x of u) {
            const m = x.endsWith('!')
              ? S.force(Chess, f, x.slice(0, 2), x.slice(2, 4))
              : S.legalOf(Chess, e.type === 'replace' ? prev : f).find(
                y => y.from + y.to + (y.promotion || '') === x
              );
            prev = f;
            f = m.after;
          }
          g.set(f, prev);
        }
      }
    }
  }
  console.log(
    out.join(' | ') === quer ? 'ok ' : 'FALHOU',
    nome,
    '->',
    out.join(' | '),
    out.join(' | ') === quer ? '' : '(esperado ' + quer + ')'
  );
}

const R = 'r3k2r/pppq1ppp/2n2n2/3pp3/3PP3/2N2N2/PPPQ1PPP/R3K2R w KQkq - 0 1';
const p = pl(R);
roda(
  'roque pequeno, rei antes e torre 2 s depois',
  R,
  [
    [p, 1],
    [poe(p, [['e1', ''], ['g1', 'K']]), 2],
    [poe(p, [['e1', ''], ['g1', 'K'], ['h1', ''], ['f1', 'R']]), 1.5]
  ],
  'move e1g1'
);
roda(
  'roque grande de uma vez',
  R,
  [[p, 1], [poe(p, [['e1', ''], ['c1', 'K'], ['a1', ''], ['d1', 'R']]), 1.5]],
  'move e1c1'
);
roda(
  'roque esquecendo a torre',
  R,
  [[p, 1], [poe(p, [['e1', ''], ['g1', 'K']]), 5]],
  'castle h1f1 undefined'
);
const E = 'rnbqkbnr/ppp1pppp/8/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3';
const q = pl(E);
roda(
  'en passant com o peão retirado depois',
  E,
  [[q, 1], [poe(q, [['e5', ''], ['d6', 'P']]), 1.2], [poe(q, [['e5', ''], ['d6', 'P'], ['d5', '']]), 1.5]],
  'move e5d6'
);
const Z = '8/P6k/8/8/8/8/7K/8 w - - 0 1';
const z = pl(Z);
roda('promoção', Z, [[z, 1], [poe(z, [['a7', ''], ['a8', 'Q']]), 1.5]], 'move a7a8q');
roda(
  'captura: tira a peça, depois põe a sua',
  R,
  [
    [p, 1],
    [poe(p, [['e5', '']]), 2],
    [poe(p, [['e5', ''], ['d4', '']]), 1],
    [poe(p, [['e5', 'P'], ['d4', '']]), 1.5]
  ],
  'move d4e5'
);
roda('peça que não anda assim', R, [[p, 1], [poe(p, [['f3', ''], ['f5', 'N']]), 3]], 'illegal f3f5 move');
roda('vez errada', R, [[p, 1], [poe(p, [['a7', ''], ['a6', 'p']]), 3]], 'illegal a7a6 turn');
roda(
  'lance inválido desfeito e outro certo',
  R,
  [[p, 1], [poe(p, [['f3', ''], ['f5', 'N']]), 3], [p, 1], [poe(p, [['f3', ''], ['e5', 'N']]), 1.5]],
  'illegal f3f5 move | move f3e5'
);
roda(
  'mão tapando uma fileira por 4 s',
  R,
  [
    [p, 1],
    [poe(p, [['a4', 'P'], ['b4', 'b'], ['c4', 'P'], ['d4', 'p'], ['e4', '']]), 4],
    [poe(p, [['a2', ''], ['a4', 'P']]), 1.5]
  ],
  'move a2a4'
);
const V = 'rnb1kbnr/pppp1ppp/8/4p3/4P2q/5P2/PPPP2PP/RNBQKBNR w KQkq - 1 3';
const v = pl(V);
roda(
  'em xeque e joga outra coisa',
  V,
  [[v, 1], [poe(v, [['a2', ''], ['a3', 'P']]), 3]],
  'illegal a2a3 check'
);
roda('em xeque, tapa', V, [[v, 1], [poe(v, [['g2', ''], ['g3', 'P']]), 1.5]], 'move g2g3');
roda(
  'trocou o lance',
  R,
  [[p, 1], [poe(p, [['a2', ''], ['a3', 'P']]), 1], [poe(p, [['a2', ''], ['a4', 'P']]), 2]],
  'move a2a3 | replace a2a4'
);
{
  const g = new S.Segue(Chess);
  g.set(R);
  g.begin(ler(p));
  let t = 0, e;
  const nova = poe(p, [['a2', ''], ['b2', ''], ['f7', ''], ['d5', 'B'], ['h6', 'r']]);
  for (let i = 0; i < 24; i++) e = g.feed(ler(nova), t += 300);
  console.log(
    e.type === 'doubt' && S.rows(g.table()) === S.rows(nova) ? 'ok ' : 'FALHOU',
    'mesa bagunçada: dúvida e leitura da mesa ->',
    e.type,
    e.bad.join(),
    S.rows(g.table())
  );
}
