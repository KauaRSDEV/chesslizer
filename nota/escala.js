// mede quanto o motor leve encolhe a avaliação em relação ao completo. uso: escala.js <full.jsonl>
// <lite.jsonl>
const { le, m, cor } = require('./base.js');
const F = new Map(le(process.argv[2]).map(g => [g.i, g]));
const L = new Map(le(process.argv[3]).map(g => [g.i, g]));
const x = [];
const y = [];
const pf = [];
const pl = [];
for (const [i, a] of F) {
  const b = L.get(i);
  if (!b) continue;
  a.ev.forEach((e, k) => {
    const p = e.lines[0];
    const q = b.ev[k].lines[0];
    pf.push(e.depth);
    pl.push(b.ev[k].depth);
    if (p.cp === undefined || q.cp === undefined) return;
    x.push(q.cp);
    y.push(p.cp);
  });
}
const W = (c, s) => 1 / (1 + Math.exp(-s * Math.max(-1500, Math.min(1500, c))));
console.log(
  'posições',
  x.length,
  'corr cp',
  cor(x, y).toFixed(4),
  'prof. mediana completo',
  pf.sort((a, b) => a - b)[pf.length >> 1],
  'leve',
  pl.sort((a, b) => a - b)[pl.length >> 1]
);
for (const [a, b] of [[0, 50], [50, 150], [150, 300], [300, 600], [600, 1500]]) {
  const r = x.map((v, i) => [v, y[i]])
    .filter(([v, w]) => {
      const z = Math.abs(v + w) / 2;
      return z >= a && z < b;
    })
    .map(([v, w]) => (v + w) >= 0 ? [v, w] : [-v, -w]);
  console.log(`|aval| ${a}-${b}: n ${r.length} leve ${m(r.map(z => z[0])).toFixed(0)} completo ${m(r.map(z => z[1])).toFixed(0)}`);
}
let best = [1e9];
for (let s = .0024; s < .0052; s += .0001) {
  const e = m(x.map((v, i) => Math.abs(W(v, s) - W(y[i], .00368208))));
  if (e < best[0]) best = [e, s];
}
console.log(
  'escala do leve que mais se aproxima do completo:',
  best[1].toFixed(5),
  'erro',
  (100 * best[0]).toFixed(2),
  '| com a mesma escala',
  (100 * m(x.map((v, i) => Math.abs(W(v, .00368208) - W(y[i], .00368208))))).toFixed(2)
);
