/* ---------- bot ---------- */
const uciOf = code;
const same = (a, b) => a && b && a.slice(0, 4) === b.slice(0, 4);

function askBot() {
  drawFoe();
  if (!botTurn() || pending || (coach && coach.wait === fens[fens.length - 1])) return;
  const fen = fens[fens.length - 1];
  if (botLog[fen]) {
    pending = botLog[fen];
    return tellBot();
  }
  if (thinking === fen) return;
  thinking = fen;
  drawFoe();
  Bot.think(
    Chess,
    fen,
    bot.r,
    moves.length ? uciOf(moves[moves.length - 1]) : '',
    bot.s,
    m => R.sacrifice(Chess, m)
  ).then(u => {
    if (!u) return;
    if (thinking === fen) thinking = '';
    if (!bot || view !== 'play' || fens[fens.length - 1] !== fen || ended()) return;
    botLog[fen] = pending = u;
    drawLive();
    // a nota do seu lance sai antes, para não falar por cima do lance do bot
    const t0 = Date.now();

    const wait = () => {
      if (pending !== u || fens[fens.length - 1] !== fen) return;
      if (moves.length && notesOn() && !grades[moves.length - 1] && Date.now() - t0 < 1600) {
        return setTimeout(wait, 80);
      }
      tellBot();
    };

    wait();
  });
}

const botMove = () =>
  pending &&
  new Chess(fens[fens.length - 1]).move(
    { from: pending.slice(0, 2), to: pending.slice(2, 4), promotion: pending[4] }
  );

function tellBot() {
  drawLive();
  say('bot', 'Bot joga ' + SD.route(botMove()));
  // sem câmera não há peça de verdade para mexer: a tela faz o lance
  if (!camOn) {
    const u = pending;
    setTimeout(
      () => {
        if (pending === u && botTurn() && !camOn) manual([u]);
      },
      900
    );
  }
}

function drawFoe() {
  const on = botTurn() && !fromVideo;
  $('foe').hidden = !on || (!!coach && !camOn) || !!(coach && coach.hold);
  if (!on) return;
  const m = botMove();
  $('foePic').style.backgroundImage = pic(bot.r, bot.c);
  $('again').hidden = !m;
  $('foeT').textContent = m ? 'O bot joga'
    : Maia.state === 'loading' && bot.r <= Maia.TOP ? 'Chamando o bot, só um instante…'
    : 'O bot está pensando…';
  $('foeM').textContent = m ? R.pt(m.san) : '';
  $('foeH').textContent = m
    ? camOn
      ? `Leve ${m.piece === 'q' || m.piece === 'r' ? 'a' : 'o'} ${PN[m.piece]} de ${m.from} para ${m.to}${m.san.startsWith('O-O') ? ' e a torre junto' : m.captured ? ' e retire a peça capturada' : ''}.${clk ? ' O tempo dele só para quando a peça parar.' : ''}`
      : 'Fazendo o lance…'
    : '';
}

const pic = (r, c) => `url("data:image/svg+xml,${encodeURIComponent(PIECES[c + Bot.tier(r).piece])}")`;
$('again').onclick = () => {
  const m = botMove();
  if (m) SD.speak('Bot joga ' + SD.route(m));
};
let wrong = null;

function wrongBot(u, t) {
  // a peça movida não foi a que o bot mandou
  if (!wrong || wrong.u !== u) {
    wrong = { u, t };
    return;
  }
  if (t - wrong.t < 900 || !pending) return;
  ask({ type: 'wrong', from: u.slice(0, 2), to: u.slice(2, 4), bad: [], options: [] });
}
