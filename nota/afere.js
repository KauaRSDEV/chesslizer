const R = require('../src/review.js');
const { Chess } = require('../node_modules/chess.js');
const fs = require('fs');
const S = { 750: null, 1000: null, 1600: null, 2000: null };
for (const k in S) {
  try {
    S[k] = JSON.parse(fs.readFileSync(`nota/e${k}.json`)).map(g => {
      const c = new Chess();
      return {
        mv: g.m.map(u => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })),
        ev: g.ev
      };
    });
  } catch {
    delete S[k];
  }
}

const med = l => {
  l = [...l].sort((a, b) => a - b);
  return l[l.length >> 1];
};

const m = l => l.reduce((a, b) => a + b, 0) / l.length;
const ALVO = { 750: 72.5, 1000: 75.66, 1600: 80.55, 2000: 83.93 };
module.exports = { S, ALVO, m, med };
if (require.main === module) {
  for (const k in S) {
    const a = [];
    for (const g of S[k]) {
      const x = R.accuracy(g.ev, g.mv);
      if (x) a.push(x.w, x.b);
    }
    console.log(
      k,
      'jogos',
      S[k].length,
      'média',
      m(a).toFixed(1),
      'mediana',
      med(a).toFixed(1),
      'alvo',
      ALVO[k],
      'faixa',
      Math.min(...a).toFixed(0),
      Math.max(...a).toFixed(0)
    );
  }
}
