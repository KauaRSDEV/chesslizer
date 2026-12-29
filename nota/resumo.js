// mostra o resumo da revisão para partidas já analisadas. uso: resumo.js <analise.jsonl> <lite|full> [nome
// brancas] [nome pretas] [resultado]
const { le } = require('./base.js');
const R = require('../src/review.js');
const Z = require('../src/resumo.js');
const { Chess } = require('../node_modules/chess.js');
const [, , f, mot, a = 'Brancas', b = 'Pretas', res = '*', lim = 1] = process.argv;
for (const g of le(f).slice(0, +lim)) {
  if (mot === 'lite') {
    for (const e of g.ev) {
      for (const l of e.lines) {
        if (l.cp !== undefined) l.cp = R.regua(l.cp, false);
      }
    }
  }
  const gr = [];
  g.mv.forEach((m, i) => gr.push(R.classify(Chess, g.mv, g.ev, i, i < 4, gr[i - 1])));
  const t = process.hrtime.bigint();
  const r = Z.faz(
    Chess,
    {
      moves: g.mv,
      fens: [g.mv[0].before, ...g.mv.map(m => m.after)],
      evals: i => g.ev[i],
      grades: gr,
      names: { w: a, b },
      result: res === 'auto'
        ? (
          R.win(g.ev[g.ev.length - 1].lines[0]) > .7 ? '1-0'
            : R.win(g.ev[g.ev.length - 1].lines[0]) < .3 ? '0-1'
            : '1/2-1/2'
        )
        : res,
      num: i => (i / 2 + 1 | 0) + (i % 2 ? '…' : '.')
    }
  );
  console.log(r.frases.join(' '));
  console.log(r.fases.map(
    x => `${x.n}: ${x.w ? x.w.a + ' ' + x.w.k + ' (' + x.w.n + ')' : '–'} / ${x.b ? x.b.a + ' ' + x.b.k + ' (' + x.b.n + ')' : '–'}`
  ).join(' | '));
  console.log('desempenho', r.desempenho.w, r.desempenho.b, 'fim', r.fim);
  for (const m of r.momentos) console.log(' ', m.num, m.s, m.k, m.de + '>' + m.a, m.m);
  console.log(Number(process.hrtime.bigint() - t) / 1e6, 'ms\n');
}
