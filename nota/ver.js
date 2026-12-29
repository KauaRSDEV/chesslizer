const R = require('../src/review.js');
const { Chess } = require('../node_modules/chess.js');
const fs = require('fs');
const D = process.argv.slice(2).map(f => JSON.parse(fs.readFileSync(f)));
const c = new Chess();
const mv = D[0].moves.map(m => c.move(m));
const e = x => x.mate !== undefined ? '#' + x.mate : (x.cp / 100).toFixed(1);
const G = D.map(d => {
  const g = [];
  mv.forEach((m, i) => g[i] = R.classify(Chess, mv, d.ev, i, false, g[i - 1]));
  return g;
});
mv.forEach(
  (m, i) =>
    console.log(
      ((i >> 1) + 1 + (i % 2 ? '...' : '. ') + m.san).padEnd(12),
      D.map(
        (d, k) => `${e(d.ev[i].lines[0]).padStart(6)} -> ${e(d.ev[i + 1].lines[0]).padStart(6)} perda ${(100 * G[k][i].loss).toFixed(1).padStart(5)} ${G[k][i].k.padEnd(10)}`
      ).join(' | ')
    )
);
D.forEach((d, k) => {
  const a = R.accuracy(d.ev, mv);
  const n = { w: {}, b: {} };
  G[k].forEach((g, i) => {
    const o = n[mv[i].color];
    o[g.k] = (o[g.k] || 0) + 1;
  });
  console.log('precisão', a.w.toFixed(1), a.b.toFixed(1), JSON.stringify(n));
});
