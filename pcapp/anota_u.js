// regras das setas e pré-jogadas do notebook. uso: node pcapp/anota_u.js
const A = require('./src/anota.js');
const { Chess } = require('../node_modules/chess.js');
let mal = 0;

const ok = (t, v) => {
  console.log(v ? 'ok   ' : 'FALHA', t);
  if (!v) mal++;
};

const casas = f => {
  const o = [];
  for (const c of f.split(' ')[0].replace(/\//g, '')) {
    if (c > '0' && c < '9') {
      for (let i = 0; i < +c; i++) o.push('');
    } else {
      o.push(c);
    }
  }
  return o;
};

const e = (s, c, a) => ({ shiftKey: s, ctrlKey: c, altKey: a });
ok(
  'cores: seta',
  [A.cor(e(), 1), A.cor(e(0, 1), 1), A.cor(e(1), 1), A.cor(e(0, 0, 1), 1)].join('') === 'orgb'
);
ok(
  'cores: casa',
  [A.cor(e(), 0), A.cor(e(0, 1), 0), A.cor(e(1), 0), A.cor(e(0, 0, 1), 0)].join('') === 'rogb'
);
let a = A.risca(A.nova(), 'e4', 'e4', 'r');
ok('marca', a.c.e4 === 'r');
a = A.risca(a, 'e4', 'e4', 'g');
ok('troca a cor', a.c.e4 === 'g');
a = A.risca(a, 'e4', 'e4', 'g');
ok('repetir apaga', A.vazia(a));
a = A.risca(a, 'g1', 'f3', 'o');
ok('seta', a.s.g1f3 === 'o');
ok(
  'lixo guardado é ignorado',
  A.vazia(A.limpa({ c: { '"><x': 'r', e4: 'zz' }, s: { e9e4: 'o' } })) && A.vazia(A.limpa(null))
);
ok(
  'seta do cavalo dobra',
  (A.flecha('g1f3', '#fff', false, 1, true).match(/L/g) || []).length === 4 &&
  (A.flecha('e2e4', '#fff', false, 1, true).match(/L/g) || []).length === 3
);
/* todo lance legal tem de caber na pré-jogada, e o tabuleiro depois dela tem de ser o mesmo do chess.js */
let n = 0, fora = 0, dif = 0;
let r = 7;

const rnd = k => {
  r = (r * 1103515245 + 12345) & 0x7fffffff;
  return r % k;
};

for (let j = 0; j < 60; j++) {
  const g = new Chess();
  for (let i = 0; i < 120 && !g.isGameOver(); i++) {
    const pl = casas(g.fen());
    const ro = g.fen().split(' ')[2];
    const l = g.moves({ verbose: true });
    for (const m of l) {
      n++;
      if (!A.alcance(pl, m.from, ro).includes(m.to)) fora++;
      if (!m.promotion || m.promotion === 'q') {
        if (A.depois(pl, [{ f: m.from, t: m.to }]).join() !== casas(m.after).join()) dif++;
      }
    }
    g.move(l[rnd(l.length)]);
  }
}
ok(`${n} lances legais cabem`, n > 50000 && !fora);
ok('tabuleiro previsto igual ao real', !dif);
const ini = casas(new Chess().fen());
ok('passa por cima das peças', A.alcance(ini, 'f1').includes('b5') && A.alcance(ini, 'd1').includes('d8'));
ok('retoma na própria peça', A.alcance(ini, 'g1').includes('e2'));
ok(
  'roque só com direito',
  !A.alcance(casas('4k3/8/8/8/8/8/8/4K2R w - - 0 1'), 'e1', '-').includes('g1') &&
  A.alcance(casas('4k3/8/8/8/8/8/8/4K2R w K - 0 1'), 'e1', 'K').includes('g1')
);
ok(
  'fila de três',
  A.depois(ini, [{ f: 'e2', t: 'e4' }, { f: 'f1', t: 'c4' }, { f: 'd1', t: 'h5' }]).filter(Boolean).length ===
  32
);
process.exit(mal ? 1 : 0);
