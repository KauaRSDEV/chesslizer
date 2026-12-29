// testa se lances forçados ou de partida já decidida devem pesar menos na precisão (validação cruzada). uso:
// pesos.js <analises.jsonl> [partida à parte.jsonl]
const { le, m, cor } = require('./base.js');
const R = require('../src/review.js');
const { Chess } = require('../node_modules/chess.js');

const prep = g => {
  const o = { w: [], b: [] };
  g.mv.forEach((v, i) => {
    const t = g.ev[i].lines[0];
    const d = (R.win(t) - R.win(g.ev[i + 1].lines[0])) * (v.color === 'w' ? 1 : -1);
    const me = v.color === 'w' ? R.win(t) : 1 - R.win(t);
    o[v.color].push(
      {
        l: t.pv && t.pv[0] === v.lan ? 0 : 100 * Math.max(0, d),
        f: new Chess(v.before).moves().length === 1,
        p: Math.abs(me - .5) * 2
      }
    );
  });
  return [[o.w, g.acc[0]], [o.b, g.acc[1]]];
};

const G = le(process.argv[2]).map(prep);
const X = process.argv[3] ? le(process.argv[3]).map(prep) : [];

const nota = (l, v, K, T) => {
  let s = 0, w = 0;
  for (const x of l) {
    const p = v.w(x);
    s += p * Math.min(T, x.l);
    w += p;
  }
  return w ? 100 * Math.exp(-K * s / w) : 100;
};

const V = [
  ['todos iguais', x => 1],
  ['sem forçados', x => x.f ? 0 : 1],
  ['decidida vale 1/2', x => x.f ? 0 : x.p > .94 ? .5 : 1],
  ['decidida vale 1/4', x => x.f ? 0 : x.p > .94 ? .25 : 1],
  ['decidida (90%) vale 1/2', x => x.f ? 0 : x.p > .8 ? .5 : 1],
  ['decidida (90%) vale 1/4', x => x.f ? 0 : x.p > .8 ? .25 : 1],
  ['peso contínuo', x => x.f ? 0 : 1.05 - x.p]
].map(([n, w]) => ({ n, w }));

const ajusta = (P, v) => {
  let b = [1e9];
  for (let T = 14; T <= 60; T += 4) {
    for (let K = .03; K < .14; K += .003) {
      const e = m(P.map(([l, a]) => Math.abs(nota(l, v, K, T) - a)));
      if (e < b[0]) b = [e, K, T];
    }
  }
  return b;
};

for (const v of V) {
  const er = [];
  const x = [];
  const y = [];
  for (let f = 0; f < 6; f++) {
    const b = ajusta(G.filter((_, i) => i % 6 !== f).flat(), v);
    for (const [l, a] of G.filter((_, i) => i % 6 === f).flat()) {
      const q = nota(l, v, b[1], b[2]);
      er.push(q - a);
      x.push(q);
      y.push(a);
    }
  }
  const b = ajusta(G.flat(), v);
  console.log(
    v.n.padEnd(24),
    'erro',
    m(er.map(Math.abs)).toFixed(2),
    'viés',
    m(er).toFixed(2),
    'corr',
    cor(x, y).toFixed(3),
    '| K',
    b[1].toFixed(3),
    'TETO',
    b[2],
    ...X.flat().map(([l, a]) => `| ${nota(l, v, b[1], b[2]).toFixed(1)} (eles ${a})`)
  );
}
