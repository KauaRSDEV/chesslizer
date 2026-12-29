// leitura das partidas reais analisadas (uma por linha, feitas por analisa.js) e contas de apoio
const fs = require('fs');
const { Chess } = require('../node_modules/chess.js');

const le = f =>
  fs.readFileSync(f, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)).map(g => {
    const c = new Chess();
    g.mv = g.m.map(u => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
    return g;
  });

const m = l => l.reduce((a, b) => a + b, 0) / l.length;

const cor = (x, y) => {
  const a = m(x);
  const b = m(y);
  let s = 0, p = 0, q = 0;
  x.forEach((v, i) => {
    s += (v - a) * (y[i] - b);
    p += (v - a) ** 2;
    q += (y[i] - b) ** 2;
  });
  return s / Math.sqrt(p * q);
};

module.exports = { le, m, cor };
