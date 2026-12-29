// confere a nota por parte da partida: menor número de lances usado, e se o resumo escrito cita a mesma
// melhor e pior parte que a tabela mostra. uso: partes.js <analises.jsonl>
const { le } = require('./base.js');
const R = require('../src/review.js');
const Z = require('../src/resumo.js');
const { Chess } = require('../node_modules/chess.js');
let t = 0, s = 0, ruim = 0, min = 99, frase = 0;
for (const g of le(process.argv[2])) {
  const gr = [];
  g.mv.forEach((m, i) => gr.push(R.classify(Chess, g.mv, g.ev, i, i < 4, gr[i - 1])));
  const r = Z.faz(
    Chess,
    {
      moves: g.mv,
      fens: [g.mv[0].before, ...g.mv.map(m => m.after)],
      evals: i => g.ev[i],
      grades: gr,
      names: { w: 'A', b: 'B' },
      result: '*',
      num: i => (i / 2 + 1 | 0) + '.'
    }
  );
  for (const f of r.fases) {
    for (const c of 'wb') {
      t++;
      if (!f[c]) {
        s++;
      } else {
        min = Math.min(min, f[c].n);
      }
    }
  }
  for (const c of 'wb') {
    const v = r.fases.filter(f => f[c]).map(f => f[c].a);
    const p = r.frases.find(x => x.startsWith((c === 'w' ? 'A' : 'B') + ' foi melhor'));
    if (p) {
      frase++;
      const n = p.match(/\((\d+)\)/g).map(x => +x.slice(1, -1));
      if (n[0] !== Math.max(...v) || n[1] !== Math.min(...v)) ruim++;
    }
  }
}
console.log({ partes: t, semNota: s, menorNumeroDeLances: min, frases: frase, contradicoes: ruim });
process.exit(ruim || min < Z.MIN ? 1 : 0);
