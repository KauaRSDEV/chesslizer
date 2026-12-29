// quantas vezes o "Tricky" do Chess.com apareceria: lance Bom ou Imprecisão que deixa ao adversário uma só
// resposta boa e difícil de ver.
// uso: tricky.js <analises.jsonl> [lite]
const { le } = require('./base.js');
const R = require('../src/review.js');
const { Chess } = require('../node_modules/chess.js');
const [, , f, mot] = process.argv;
let n = 0, base = 0, t = 0, err = 0, jogos = 0, com = 0, todos = 0, errT = 0;
const por = { good: 0, inaccuracy: 0 };
for (const g of le(f)) {
  if (mot === 'lite') {
    for (const e of g.ev) {
      for (const l of e.lines) {
        if (l.cp !== undefined) l.cp = R.regua(l.cp, false);
      }
    }
  }
  let prev = null, k = 0;
  const gr = g.mv.map((m, i) => prev = R.classify(Chess, g.mv, g.ev, i, i < 4, prev));
  jogos++;
  g.mv.forEach((m, i) => {
    n++;
    const a = gr[i];
    const r = g.ev[i + 1];
    if (!a || !g.mv[i + 1]) return;
    const falhou = gr[i + 1] && gr[i + 1].loss >= .1;
    todos++;
    if (falhou) errT++;
    if (a.k !== 'good' && a.k !== 'inaccuracy') return;
    base++;
    if (r.lines.length < 2) return;
    const s = m.color === 'w' ? -1 : 1;
    const gap = (R.win(r.lines[0]) - R.win(r.lines[1])) * s;
    const x = R.playLine(Chess, m.after, r.lines[0].pv, 1).san[0];
    if (gap < .15 || !x) return;
    if (new Chess(m.after).moves().length < 4 || x.captured || x.san.includes('+')) return;
    t++;
    k++;
    por[a.k]++;
    if (falhou) err++;
  });
  if (k) com++;
}
console.log(
  {
    mot: mot || 'full',
    jogos,
    lances: n,
    bonsOuImprecisoes: base,
    tricky: t,
    porPartida: +(t / jogos).toFixed(2),
    partidasComAlgum: com,
    ...por,
    adversarioErrou: (100 * err / t).toFixed(0) + '%',
    erroEmQualquerLance: (100 * errT / todos).toFixed(0) + '%'
  }
);
