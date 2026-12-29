// compara as nossas notas com as que o Chess.com deu a uma partida (contagem por lado). uso: compara.js
// <analise.jsonl> <lite|full> [lista]
const { le } = require('./base.js');
const R = require('../src/review.js');
const { Chess } = require('../node_modules/chess.js');
const [, , f, mot, lista] = process.argv;
const w = {};
new Function(
  'window',
  'self',
  require('fs').readFileSync(__dirname + '/../site/data.js', 'utf8') +
  ';window.BOOK=window.BOOK||(typeof BOOK!=="undefined"?BOOK:null)'
)(w, w);
const BK = w.BOOK && (w.BOOK.has ? w.BOOK : new Set(w.BOOK));
const CC = {
  w: { great: 1, book: 2, best: 20, excellent: 12, good: 4, inaccuracy: 3, mistake: 1, miss: 6, blunder: 0 },
  b: { great: 0, book: 2, best: 14, excellent: 11, good: 6, inaccuracy: 3, mistake: 3, miss: 0, blunder: 2 }
};
for (const g of le(f)) {
  if (mot === 'lite') {
    for (const e of g.ev) {
      for (const l of e.lines) {
        if (l.cp !== undefined) l.cp = R.regua(l.cp, false);
      }
    }
  }
  let book = true, prev = null;
  const n = { w: {}, b: {} };
  const out = [];
  g.mv.forEach((m, i) => {
    book = book && BK && BK.has(R.hash(R.epd(m.after)));
    const r = R.classify(Chess, g.mv, g.ev, i, book, prev);
    prev = r;
    n[m.color][r.k] = (n[m.color][r.k] || 0) + 1;
    out.push(`${i / 2 + 1 | 0}${m.color === 'w' ? '.' : '…'} ${m.san} ${r.k} ${(r.before * 100).toFixed(0)}>${(r.after * 100).toFixed(0)} perda ${(r.loss * 100).toFixed(1)}${g.ev[i].lines[0].mate !== undefined ? ' M' + g.ev[i].lines[0].mate : ''}>${g.ev[i + 1].lines[0].mate !== undefined ? 'M' + g.ev[i + 1].lines[0].mate : ''}`);
  });
  const a = R.accuracy(g.ev, g.mv, null, Chess);
  console.log(mot, 'precisão', a.w.toFixed(1), a.b.toFixed(1), '| Chess.com', g.acc.join(' '));
  for (const k of Object.keys(R.CLASSES)) {
    console.log(
      k.padEnd(11),
      'brancas',
      String(n.w[k] || 0).padStart(3),
      '/',
      String(CC.w[k] ?? '').padEnd(3),
      'pretas',
      String(n.b[k] || 0).padStart(3),
      '/',
      CC.b[k] ?? ''
    );
  }
  if (lista) console.log(out.join('\n'));
}
