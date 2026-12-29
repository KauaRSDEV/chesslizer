// escreve o que papel() diz de cada melhor lance e de cada resposta, para nota/papel.py conferir com outra
// biblioteca.
// uso: papel.js <analises.jsonl> <parte/partes> > saida.jsonl
const { le } = require('./base.js');
const R = require('../src/review.js');
const { Chess } = require('../node_modules/chess.js');
const [p, n] = (process.argv[3] || '0/1').split('/').map(Number);
le(process.argv[2]).filter((_, i) => i % n === p).forEach(g => {
  for (const [i, e] of g.ev.entries()) {
    const m = i < g.mv.length && R.playLine(Chess, g.mv[i].before, e.lines[0].pv, 1).san[0];
    if (!m) continue;
    const x = R.papel(Chess, m, e.lines[0].pv, g.mv[i - 1]);
    console.log(JSON.stringify({ a: m.before, u: m.lan, ...x }));
  }
});
