// compara fórmulas de precisão contra o Chess.com, com validação cruzada em 6 partes. uso: formas.js
// <analise.jsonl> [régua do motor leve]
const { le, m, cor } = require('./base.js');
const G = le(process.argv[2]);
const RG = +process.argv[3] || 1;
const am = [];
for (const g of G) {
  for (const [k, c] of [[0, 'w'], [1, 'b']]) {
    const l = [];
    g.mv.forEach((mv, i) => {
      if (mv.color !== c) return;
      const a = g.ev[i].lines[0];
      const b = g.ev[i + 1].lines[0];
      l.push([a, b, a.pv && a.pv[0] === g.m[i], c]);
    });
    am.push({ g: g.i, l, y: g.acc[k], r: g.r[k] });
  }
}
const W = (e, s) =>
  e.mate !== undefined
    ? (e.mate > 0 ? 1 : e.mate < 0 ? 0 : e.won === 'w' ? 1 : 0)
    : 1 / (1 + Math.exp(-s * RG * Math.max(-1500, Math.min(1500, e.cp))));
const perdas = (o, s) =>
  o.l.map(
    ([a, b, same, c]) => same ? 0 : 100 * Math.max(0, c === 'w' ? W(a, s) - W(b, s) : W(b, s) - W(a, s))
  );
const lim = x => Math.max(0, Math.min(100, x));
const FORMAS = {
  'exp + harmônica': {
    ini: [.0037, .075, .3],
    passo: [.0006, .01, .1],
    f: (o, [s, K, h]) => {
      const a = perdas(o, s).map(d => lim(103.1668 * Math.exp(-K * d) - 3.1669));
      return (1 - h) * m(a) + h * a.length / a.reduce((t, x) => t + 1 / Math.max(5, x), 0);
    }
  },
  'exp da perda média': {
    ini: [.0037, .07, 1],
    passo: [.0006, .01, .15],
    f: (o, [s, K, q]) => lim(100 * Math.exp(-K * Math.pow(m(perdas(o, s)), q)))
  },
  'perda média com teto': {
    ini: [.0037, .07, 30],
    passo: [.0006, .01, 6],
    f: (o, [s, K, t]) => lim(100 * Math.exp(-K * m(perdas(o, s).map(d => Math.min(t, d)))))
  },
  'teto, curva atual': {
    ini: [.07, 30],
    passo: [.01, 6],
    f: (o, [K, t]) => lim(100 * Math.exp(-K * m(perdas(o, .00368208).map(d => Math.min(t, d)))))
  },
  'exp + perda média': {
    ini: [.0037, .075, .05, .5],
    passo: [.0006, .01, .01, .15],
    f: (o, [s, K, k, h]) => {
      const p = perdas(o, s);
      return (1 - h) * m(p.map(d => lim(103.1668 * Math.exp(-K * d) - 3.1669))) +
        h * lim(100 * Math.exp(-k * m(p)));
    }
  },
  'raiz da perda média': {
    ini: [.0037, .06, .7],
    passo: [.0006, .01, .1],
    f: (o, [s, K, q]) => lim(100 * Math.exp(-K * Math.pow(m(perdas(o, s).map(d => Math.pow(d, q))), 1 / q)))
  }
};

const hub = e => {
  e = Math.abs(e);
  return e < 6 ? e * e / 2 : 6 * e - 18;
};

function ajusta(F, A) {
  const c = p => m(A.map(o => hub(F.f(o, p) - o.y)));
  let p = [...F.ini];
  let b = c(p);
  let st = [...F.passo];
  for (let r = 0; r < 30; r++) {
    let mud = false;
    p.forEach((_, k) => {
      for (const d of [1, -1]) {
        const q = [...p];
        q[k] += d * st[k];
        if (
          q[k] <= 0 ||
          (k === 0 && F !== FORMAS['teto, curva atual'] && (q[0] < .0015 || q[0] > .007)) ||
          (k > 1 && F === FORMAS['exp + harmônica'] && q[k] > 1) ||
          (k === 3 && q[k] > 1)
        ) {
          continue;
        }
        const e = c(q);
        if (e < b - 1e-5) {
          b = e;
          p = q;
          mud = true;
        }
      }
    });
    if (!mud) st = st.map(x => x / 2);
  }
  return p;
}

const atual = o => {
  const s = .00368208;
  const p = perdas(o, s);
  let n = 0, t = 0, hh = 0;
  p.forEach((d, i) => {
    const pr = W(o.l[i][0], s);
    const w = .15 + .85 * 4 * pr * (1 - pr);
    const a = lim(103.1668 * Math.exp(-.058 * d) - 3.1669);
    t += w;
    n += w * a;
    hh += w / Math.max(5, a);
  });
  return .75 * n / t + .25 * t / hh;
};

const Y = am.map(o => o.y);
const med = l => [...l].sort((a, b) => a - b)[l.length >> 1];

const rel = (n, v, x = '') => {
  const e = v.map((z, i) => z - Y[i]);
  console.log(
    n.padEnd(22),
    'erro médio',
    m(e.map(Math.abs)).toFixed(2),
    'mediano',
    med(e.map(Math.abs)).toFixed(2),
    'viés',
    m(e).toFixed(2),
    'corr',
    cor(v, Y).toFixed(3),
    x
  );
};

console.log(G.length, 'partidas,', am.length, 'jogadores');
rel('5.2 (atual)', am.map(atual));
const ids = [...new Set(am.map(o => o.g))];
for (const [n, F] of Object.entries(FORMAS)) {
  const v = [];
  for (let k = 0; k < 6; k++) {
    const f = new Set(ids.filter((_, i) => i % 6 === k));
    const p = ajusta(F, am.filter(o => !f.has(o.g)));
    am.forEach((o, i) => {
      if (f.has(o.g)) v[i] = F.f(o, p);
    });
  }
  rel(n, v, '| ' + ajusta(F, am).map(x => x.toFixed(4)).join(' '));
}
