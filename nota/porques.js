// confere as explicações dos erros em partidas reais: cada frase tem de bater com o tabuleiro. uso:
// porques.js <analises.jsonl> [quantos exemplos] [parte/partes]
const { le } = require('./base.js');
const R = require('../src/review.js');
const { Chess } = require('../node_modules/chess.js');
const N = {};
const ex = {};
let ruins = 0, erro = 0, m = 0;
const RUIM = ['inaccuracy', 'mistake', 'miss', 'blunder'];
let com = 0;
const parte = (process.argv[4] || '0/1').split('/').map(Number);
for (const g of le(process.argv[2]).filter((_, i) => i % parte[1] === parte[0])) {
  const gr = [];
  g.mv.forEach((x, i) => {
    const r = R.classify(Chess, g.mv, g.ev, i, i < 4, gr[i - 1]);
    gr.push(r);
    if (!r || !RUIM.includes(r.k)) return;
    const t = R.comment(Chess, g.mv, g.ev, i, r);
    m++;
    com += !!r.tema || /, (que|garfo) |rocar|par de bispos|próprio rei/.test(t);
    const k = (r.tema || 'sem motivo');
    N[k] = (N[k] || 0) + 1;
    (ex[k] = ex[k] || []).push(R.pt(x.san) + ' | ' + t + ' | ' + x.before);
    /* conferência à parte: a peça citada está mesmo na casa citada e é mesmo capturada, e o garfo ataca os dois alvos */
    let e = '';
    const c = new Chess(x.after);
    if (r.resp && ['solta', 'ameaca', 'defesa'].includes(r.tema)) {
      const q = c.get(r.resp.slice(2));
      if (!q || q.color !== x.color) e = 'casa sem peça do lado que errou';
      if (/sem defesa/.test(t.split('. ')[1] || '') && c.attackers(r.resp.slice(2), x.color).length) {
        e = 'disse sem defesa e tem defesa';
      }
    }
    if (r.tema === 'garfo') {
      const f = new Chess(x.after);
      const v = f.move({ from: r.resp.slice(0, 2), to: r.resp.slice(2), promotion: 'q' });
      const n = f.board()
        .flat()
        .filter(
          p => p && p.color === x.color && p.type !== 'p' && f.attackers(p.square, v.color).includes(v.to)
        )
        .length;
      if (n < 2) e = 'garfo com menos de dois alvos';
    }
    if (/undefined|null|NaN|  |\.\./.test(t)) e = 'texto quebrado';
    if (e) {
      erro++;
      console.log('ERRO', e, '|', t, '|', x.before, x.san);
    }
  });
}
console.log(m, 'erros,', com, 'com explicação;', N, '; com problema:', erro);
const n = +process.argv[3] || 0;
for (const k in ex) {
  for (let i = 0; i < Math.min(n, ex[k].length); i++) {
    console.log(k, '·', ex[k][Math.floor(i * ex[k].length / n)]);
  }
}
process.exit(erro ? 1 : 0);
