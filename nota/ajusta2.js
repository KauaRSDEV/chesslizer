const R = require('../src/review.js');
const { S, ALVO, m, med } = require('./afere.js');
const fs = require('fs');
const { Chess } = require('../node_modules/chess.js');
const W = (e, s) =>
  e.mate !== undefined ? R.win(e) : 1 / (1 + Math.exp(-s * Math.max(-1500, Math.min(1500, e.cp))));

const G = (k, min, s, h) => g => {
  const o = { w: [], b: [] };
  g.mv.forEach((mv, i) => {
    const p = W(g.ev[i].lines[0], s);
    const q = W(g.ev[i + 1].lines[0], s);
    const c0 = R.cost(g.ev[i], g.ev[i + 1], mv);
    const same = g.ev[i].lines[0].pv && g.ev[i].lines[0].pv[0] === mv.lan;
    const mate = g.ev[i].lines[0].mate !== undefined && g.ev[i + 1].lines[0].mate !== undefined;
    const d = 100 * (same ? 0 : mate ? c0 : Math.max(0, mv.color === 'w' ? p - q : q - p));
    const w = min + (1 - min) * 4 * p * (1 - p);
    o[mv.color].push({ a: Math.max(0, 103.1668 * Math.exp(-k * d) - 3.1669), w });
  });
  return ['w', 'b'].map(c => {
    const l = o[c];
    const s = l.reduce((a, x) => a + x.w, 0);
    return (1 - h) * l.reduce((a, x) => a + x.a * x.w, 0) / s +
      h * s / l.reduce((a, x) => a + x.w / Math.max(5, x.a), 0);
  });
};

const J = ['full'].map(f => {
  const j = JSON.parse(fs.readFileSync(`nota/${f}.json`));
  const c = new Chess();
  return { mv: j.moves.map(x => c.move(x)), ev: j.ev };
});
const q = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(p * l.length)];
for (const s of [.00368, .003, .0025]) {
  for (const [k, min, h] of [
    [.04354, .15, 0],
    [.04354, .15, .5],
    [.05, .15, .33],
    [.05, .25, .33],
    [.06, .15, .25],
    [.07, .15, .25],
    [.08, .15, 0],
    [.09, .15, 0]
  ]) {
    const f = G(k, min, s, h);
    const r = [];
    for (const kk in S) {
      const l = S[kk].flatMap(g => f(g));
      r.push(`${kk}: ${m(l).toFixed(1)} [${q(l, .25).toFixed(0)}-${q(l, .75).toFixed(0)}]`);
    }
    console.log(
      s,
      k,
      min,
      h,
      '|',
      r.join(' | '),
      '| você',
      J.map(g => f(g).map(x => x.toFixed(1)).join(' ')).join(' ; ')
    );
  }
}
