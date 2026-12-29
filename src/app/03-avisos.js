/* ---------- avisos ---------- */
const PN = SD.PN;
// nomes dentro da frase: "Vitória das pretas", "Xeque no seu rei", "Vitória do Bot 1500"
const de = n =>
  n === 'Brancas' ? 'das brancas'
    : n === 'Pretas' ? 'das pretas'
    : n === 'Você' ? 'sua'
    : /^Bot \d/.test(n) ? 'do bot'
    : 'de ' + n;
const em = n => n === 'Você' ? 'no seu rei' : 'no rei ' + de(n);
const para = n => n === 'Você' ? 'você' : n === 'Brancas' || n === 'Pretas' ? 'as ' + n.toLowerCase() : n;

/* sem câmera, quem anda é a peça da tela: o som dela fica no lugar do bipe do lance */
const naTela = () => !camOn && !fromVideo;
const DE_LANCE = ['move', 'bot'];

const say = (kind, text, som) => {
  if (!fromVideo) {
    SD.notify(kind, text, '', { som, semBipe: SD.S.pecas && naTela() && DE_LANCE.includes(kind) });
  }
};

/* como a partida acabou para quem está jogando, no lance `i`: muda o som do último lance */
const fimEm = i =>
  i !== moves.length ? ''
    : result === '1/2-1/2' ? 'empate'
    : nm(moves[i - 1].color === 'w' ? 'b' : 'w') === 'Você' ? 'derrota'
    : '';

const DRAW = g =>
  g.isStalemate() ? 'Empate por afogamento'
    : g.isInsufficientMaterial() ? 'Empate. Não sobrou peça para dar mate'
    : g.isThreefoldRepetition() ? 'A posição se repetiu três vezes. Dá para pedir empate'
    : g.isDraw() ? 'Cinquenta lances sem captura. Dá para pedir empate'
    : '';

function alertMove() {
  const loser = nm(game.turn());
  const winner = nm(game.turn() === 'w' ? 'b' : 'w');
  const d = DRAW(game);
  const f = SD.fan();
  if (game.isCheckmate()) {
    say(
      'mate',
      f ? `Xeque-mate! O reino caiu. Vitória ${de(winner)}` : `Xeque-mate! Vitória ${de(winner)}`,
      loser === 'Você' ? 'derrota' : ''
    );
  } else if (d) {
    say('draw', d);
  } else if (game.inCheck()) say('check', f ? `Xeque! Perigo ${em(loser)}` : `Xeque ${em(loser)}`);
}

const lado = c => c === 'w' ? 'branco' : 'preto';
const dasp = c => c === 'w' ? 'brancas' : 'pretas';
const RULE = {
  p: 'O peão anda para a frente e captura na diagonal.',
  n: 'O cavalo anda em L.',
  b: 'O bispo anda na diagonal.',
  r: 'A torre anda em linha reta.',
  q: 'A dama anda em linha reta ou na diagonal.',
  k: 'O rei anda uma casa por vez.'
};
const by = l =>
  l.map(p => `${p.type === 'r' || p.type === 'q' ? 'da' : 'do'} ${PN[p.type]} de ${p.s}`).join(' e ');

function why(fen, from, to) {
  // [texto da tela, texto falado]
  const x = G.reason(Chess, fen, from, to);
  if (!x) return ['', ''];
  const c = x.piece.color;
  const k = x.piece.type;
  if (x.why === 'turn') {
    return [
      `Agora é a vez das ${dasp(c === 'w' ? 'b' : 'w')}.`,
      `agora é a vez das ${dasp(c === 'w' ? 'b' : 'w')}`
    ];
  }
  if (x.why === 'king') {
    return [
      'O rei não pode ser capturado. O xeque passou sem resposta no lance anterior.',
      'o rei não pode ser capturado'
    ];
  }
  if (x.why === 'check') {
    return k === 'k'
      ? [`O rei não pode ir para ${to}, que está sob ataque ${by(x.by)}.`, 'o rei não pode entrar em xeque']
      : x.was
        ? [
          `O rei ${lado(c)} já estava em xeque ${by(x.by)}, e esse lance não resolve.`,
          `o rei ${lado(c)} continua em xeque`
        ]
      : [`Esse lance abre xeque ${by(x.by)} no rei ${lado(c)}.`, `o rei ${lado(c)} ficaria em xeque`];
  }
  if (x.why === 'block') {
    return [`Tem uma peça no caminho entre ${from} e ${to}.`, 'tem uma peça no caminho'];
  }
  if (x.why === 'castle') {
    return ['O roque não está permitido nesta posição.', 'o roque não está permitido agora'];
  }
  return [RULE[k], RULE[k].replace(/^./, a => a.toLowerCase()).replace('.', '')];
}

function sayBad(e, w) { say('bad', 'Lance inválido, ' + w); }
let said = -1;

// o lance do bot já foi anunciado antes de você mexer
function sayMove(byBot) {
  const m = moves[moves.length - 1];
  if (m.set) return;
  if (naTela()) SD.peca(m, '', true);
  if (!byBot) say('move', SD.words(m));
  alertMove();
}

function sayGrade() {
  const i = moves.length - 1;
  if (fromVideo || i < 0 || said >= i || !grades[i]) return;
  said = i;
  if (notesOn() && !(bot && moves[i].color === bot.c)) {
    say(
      'grade',
      C[grades[i].k].name +
      (
        coachFb() && !game.isCheckmate()
          ? '. ' + Learn.spoken(grades[i].text.split('. ').slice(1, 3).join('. '))
          : ''
      )
    );
  }
}
