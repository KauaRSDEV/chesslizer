// o que a revisão diz de cada lance (papel, em src/review.js): uma posição montada para cada tipo, e as que
// não podem dizer nada
const R = require('../src/review.js');
const { Chess } = require('../node_modules/chess.js');
const CASOS = [
  [
    'r1bqkb1r/ppp2ppp/2np1n2/4p3/4P3/3P1N2/PPP1BPPP/RNBQK2R w KQkq - 0 5',
    'Bg5',
    'que crava o cavalo de f6 na dama'
  ],
  ['4k3/8/2n5/8/8/8/4B3/4K3 w - - 0 1', 'Bb5', 'que crava o cavalo de c6 no rei'],
  ['4k2r/8/8/8/8/8/8/R3K3 w Q - 0 1', 'Ra8+', 'que dá xeque com a torre de h8 atrás do rei'],
  ['6k1/5ppp/8/8/8/8/5PPP/3QR1K1 b - - 0 1', 'h6', 'que impede Dd8 mate'],
  ['6k1/5ppp/8/8/8/8/5PPP/3Q2K1 w - - 0 1', 'h3', null],
  ['4k3/8/8/3n4/8/8/4K3/8 w - - 0 20', 'Kd3', null], // o rei só ameaça o que está sem defesa e ao alcance
  ['4k3/8/4p3/3n4/8/4K3/8/8 w - - 0 20', 'Kd4', null], // cavalo defendido
  ['4k3/8/8/8/8/2n5/8/R3K3 w - - 0 20', 'Kd2', 'que ataca o cavalo de c3, sem defesa'],
  ['4k3/8/8/8/3P4/8/8/R3K1r1 b - - 0 20', 'Kd7', null],
  ['6k1/P7/8/8/8/8/8/6K1 w - - 0 40', 'a8=N', 'que promove o peão'],
  ['8/6k1/P7/8/8/8/8/6K1 w - - 0 40', 'a7', 'que deixa o peão a um passo de promover'],
  ['6k1/8/8/8/8/p7/8/1K6 w - - 0 40', 'Ka2', 'que para o peão passado de a3'],
  [
    'r1bqk2r/ppppbppp/2n2n2/4p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 6 5',
    'O-O',
    'que põe o rei em segurança'
  ],
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e4', 'que ocupa o centro'],
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'Nf3', 'que desenvolve o cavalo'],
  ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'a3', null]
];
let ruim = 0;
for (const [fen, san, quer] of CASOS) {
  const m = new Chess(fen).move(san);
  const p = R.papel(Chess, m, [m.lan]);
  const deu = p ? p.t : null;
  if (deu !== quer) {
    ruim++;
    console.log('FALHA', san, fen, '| quis:', quer, '| deu:', deu);
  }
}
console.log(`${CASOS.length} frases sobre lances, ${ruim} FALHA`);
process.exit(ruim ? 1 : 0);
