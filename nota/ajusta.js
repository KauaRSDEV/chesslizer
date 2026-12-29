const R = require('../src/review.js');
const { S, ALVO, m, med } = require('./afere.js');
// a: por lance; w: peso; junta
const F = {
  liche: k => g => {
    const n = g.mv.length;
    const wp = [.5, ...g.mv.map((_, i) => R.win(g.ev[i + 1].lines[0]))].map(x => x * 100);
    const W = Math.max(2, Math.min(8, Math.floor(n / 10)));
    const o = { w: [], b: [] };
    for (let i = 0; i < n; i++) {
      const st = Math.max(0, Math.min(i + 2 - W, n + 1 - W));
      const v = wp.slice(st, st + W);
      const a = m(v);
      const sd = Math.sqrt(m(v.map(x => (x - a) ** 2)));
      const w = Math.max(.5, Math.min(12, sd));
      const d = 100 * R.cost(g.ev[i], g.ev[i + 1], g.mv[i]);
      o[g.mv[i].color].push({ a: Math.max(0, 103.1668 * Math.exp(-k * d) - 3.1669), w });
    }
    return ['w', 'b'].map(c => {
      const l = o[c];
      const s = l.reduce((a, x) => a + x.w, 0);
      return (
          l.reduce((a, x) => a + x.a * x.w, 0) / s +
          l.length / l.reduce((a, x) => a + 1 / Math.max(1, x.a), 0)
        ) /
        2;
    });
  },
  vivo: (k, min = .25) => g => {
    const o = { w: [], b: [] };
    g.mv.forEach((mv, i) => {
      const p = R.win(g.ev[i].lines[0]);
      const w = min + (1 - min) * 4 * p * (1 - p);
      const d = 100 * R.cost(g.ev[i], g.ev[i + 1], mv);
      o[mv.color].push({ a: Math.max(0, 103.1668 * Math.exp(-k * d) - 3.1669), w });
    });
    return ['w', 'b'].map(c => {
      const l = o[c];
      return l.reduce((a, x) => a + x.a * x.w, 0) / l.reduce((a, x) => a + x.w, 0);
    });
  }
};
const fs = require('fs');
const { Chess } = require('../node_modules/chess.js');
const J = ['lite800', 'full'].map(f => {
  const j = JSON.parse(fs.readFileSync(`nota/${f}.json`));
  const c = new Chess();
  return { mv: j.moves.map(x => c.move(x)), ev: j.ev };
});
for (const [n, ...a] of [
  ['liche', .04354],
  ['liche', .055],
  ['liche', .065],
  ['liche', .075],
  ['vivo', .04354],
  ['vivo', .06],
  ['vivo', .07],
  ['vivo', .08],
  ['vivo', .07, .1],
  ['vivo', .07, .5],
  ['vivo', .08, 1],
  ['vivo', .1, 1]
]) {
  const f = F[n](...a);
  const r = [];
  for (const k in S) {
    const l = S[k].flatMap(g => f(g));
    r.push(`${k}: ${m(l).toFixed(1)}/${med(l).toFixed(1)} (${ALVO[k]})`);
  }
  console.log(
    n,
    a.join(' '),
    '|',
    r.join(' | '),
    '| sua partida',
    J.map(g => f(g).map(x => x.toFixed(1)).join(' ')).join(' ; ')
  );
}
