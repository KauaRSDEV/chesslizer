/* ---------- treino com o mentor ---------- */
const mine = i => bot && moves[i] && moves[i].color !== bot.c;

function coachMove() {
  // acabou de sair um lance: com comentário ligado, o bot espera a nota
  if (!coach) return;
  Object.assign(coach, { lvl: -1, arrow: null, ac: null, hold: false, tip: null });
  const n = moves.length;
  const undone = n < (coach.n || 0);
  coach.n = n;
  if (undone || !mine(n - 1)) coach.wait = null;
  if (undone) {
    coach.fb = null;
    coach.fen = '';
  }
  if (mine(n - 1) && !undone) {
    coach.fb = null;
    coach.wait = coachFb() && !ended() && !eng.dead ? fens[n] : null;
    if (coach.wait) {
      const f = coach.wait;
      setTimeout(
        () => {
          if (coach && coach.wait === f && !coach.hold) {
            coach.wait = null;
            askBot();
            drawCoach();
          }
        },
        9000
      );
    }
  }
}

function coachStep() {
  if (!coach || view !== 'play') return;
  const n = moves.length;
  const fen = fens[n];
  const g = grades[n - 1];
  if (coach.wait === fen && g && !coach.hold) {
    // a nota do seu lance chegou
    coach.fb = { g, text: g.text };
    const bad = ['mistake', 'blunder', 'miss'].includes(g.k);
    if (bad) {
      coach.hold = true;
      const e = evals.get(fen);
      const u = e && e.lines[0].pv[0];
      if (u) {
        coach.arrow = u.slice(0, 4);
        coach.ac = '#c62828';
      }
      if (camOn) say('tip', 'Se quiser tentar outro, volte a peça');
    } else {
      coach.wait = null;
      askBot();
    }
    drawLive();
  } else if (coachFb() && g && mine(n - 1) && !coach.fb) {
    coach.fb = { g, text: g.text };
    drawCoach();
  }
  if (!ended() && !botTurn() && coach.fen !== fen && evals.has(fen)) {
    coach.fen = fen;
    coach.tip = Learn.tip(Chess, fen, evals.get(fen).lines[0]);
    if (coachTip() && coach.tip) {
      coach.lvl = 0;
      say('tip', Learn.spoken(coach.tip.levels[0]));
    }
    drawCoach();
  }
}

function drawCoach() {
  if (view === 'play') $('camWrap').classList.toggle('mini', !!coach && camOn && !editing);
  $('coach').hidden = !coach;
  if (!coach) return;
  const my = !ended() && !botTurn();
  const f = coach.fb;
  const t = my && coach.lvl >= 0 && coach.tip ? coach.tip.levels[coach.lvl] : '';
  $('coFb').innerHTML = f ? tag(f.g) + ' ' + esc(f.text) : coach.wait ? 'Deixa eu ver…' : '';
  $('coTip').textContent =
    t ||
    (
      my && !f ? coachTip() && !coach.tip ? 'Estou olhando a posição…' : 'Sua vez.'
        : !f && !coach.wait && !ended() ? 'Vez do adversário.'
        : ''
    );
  $('coFb').hidden = !$('coFb').innerHTML;
  $('coTip').hidden = !$('coTip').textContent;
  Learn.face(
    $('coPic'),
    f && ['mistake', 'blunder', 'miss'].includes(f.g.k) ? 'hmm'
      : f && ['brilliant', 'great', 'best'].includes(f.g.k) ? 'happy'
      : 'calm'
  );
  $('coHint').hidden = !my || coach.hold;
  $('coHint').disabled = !coach.tip;
  $('coHint').textContent = coach.lvl < 0 ? 'Me dê uma dica'
    : coach.lvl < 2 ? 'Dica mais clara'
    : 'Repetir a dica';
  $('coBack').hidden = !coach.hold;
  $('coBack').textContent = camOn ? 'Ouvir a explicação' : 'Voltar o lance';
  $('coGo').hidden = !coach.hold;
  $('coHow').hidden = !(coach.hold && camOn);
}

$('coHint').onclick = () => {
  if (!coach || !coach.tip) return;
  coach.lvl = Math.min(2, coach.lvl + 1);
  coach.fb = null;
  if (coach.lvl === 2) {
    coach.arrow = coach.tip.arrow;
    coach.ac = '#3f9a63';
  }
  SD.hush();
  say('tip', Learn.spoken(coach.tip.levels[coach.lvl]));
  drawLive();
};
$('coGo').onclick = () => {
  coach.hold = false;
  coach.wait = null;
  coach.arrow = null;
  SD.hush();
  drawLive();
  askBot();
};
$('coBack').onclick = () => {
  if (camOn) return Learn.tell(coach.fb.text);
  SD.hush();
  pop();
  Object.assign(coach, { hold: false, wait: null, arrow: null, fb: null, fen: '', lvl: -1 });
  said = moves.length - 1;
  sel = null;
  sync();
  $('res').value = result = '*';
  drawLive();
  eng.poke();
  coachStep();
};
