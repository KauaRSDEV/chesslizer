function snap() {
  const img = grab();
  if (!img || !corners) return;
  corners = V.findBoard(img, corners).corners;
  overlay();
  msg('Grade ajustada. As linhas têm de cair entre as casas.');
}

$('open').onclick = () => openCam();
$('camSel').onchange = e => openCam(e.target.value);
$('find').onclick = () => {
  locked = false;
  byHand(false);
  find();
};
$('hand').onclick = () => {
  byHand(true);
  msg('Arraste os cantos até a borda das casas. As linhas têm de cair entre as casas.');
};
$('snap').onclick = snap;
$('turn').onclick = () => {
  if (corners) {
    found = corners = Mesh.rot(corners, 2);
    locked = sideOk = true;
    keepSide();
    overlay();
  }
};
vid.addEventListener('resize', () => {
  if (!camOn || !vid.videoWidth || !vw || Math.abs(vid.videoWidth / vid.videoHeight - vw / vh) < 0.02) {
    return;
  }
  corners = found = null;
  if (view === 'play' && !fromVideo) {
    msg('O celular girou. Procurando o tabuleiro…');
    refind(fens[fens.length - 1]).then(ok => {
      if (ok) return msg('');
      editing = true;
      byHand(true);
      $('fix').textContent = 'Pronto';
      msg('O celular girou e eu não achei o tabuleiro. Arraste os cantos e toque em "Pronto".', true);
    });
  } else {
    editing = true;
    find();
  }
});

/* leitura contínua */
let loopOn = false, lastT = -1;

async function loop() {
  if (loopOn) return;
  loopOn = true;
  while (camOn && (view === 'play' || view === 'lesson')) {
    const t0 = performance.now();
    const t = fromVideo ? vid.currentTime * 1000 : t0;
    if (!editing && (!fromVideo || t - lastT > 100)) {
      lastT = t;
      const img = grab();
      if (img && view === 'play' && !fromVideo) Filme.Rec.frame(cv, img, t0);
      if (img && corners) follow(img, t);
      if (img && corners) {
        try {
          if (view === 'lesson') {
            Learn.frame(img, t);
          } else if (sharp && Eye.ready) {
            const e = tr.update(img, t);
            $('stat').textContent = tr.paused ? STAT.paused
              : e.type === 'moving' ? STAT.moving
              : STAT[seen] || STAT.none;
            eyeTick(img, t);
          } else {
            if (Eye.ready && performance.now() - pt > 2500) proof();
            onEvent(tr.update(img, t));
          }
        } catch (e) {
          console.error(e);
        }
      }
    }
    if (fromVideo) {
      if (vid.ended) {
        finishVideo();
        break;
      }
      $('stat').textContent = `Lendo o vídeo: ${Math.round(100 * vid.currentTime / (vid.duration || 1))}%`;
    }
    await new Promise(
      r => setTimeout(r, Math.max(fromVideo ? 8 : 25, (fromVideo ? 40 : 125) - (performance.now() - t0)))
    );
  }
  loopOn = false;
}

const STAT = {
  moving: 'Mão no tabuleiro…',
  wait: 'Conferindo…',
  illegal: 'Lance inválido no tabuleiro.',
  doubt: 'Procurando o lance…',
  lost: 'Procurando o tabuleiro…',
  follow: 'Faça este lance também no tabuleiro de verdade.',
  none: 'Pronto para o próximo lance.',
  paused: 'Leitura pausada: toque o lance na tela.'
};
let shown = '';

function onEvent(e) {
  if (over) return;
  if (
    e.type === 'move' &&
    !e.ok &&
    e.moves.length === 1 &&
    Eye.ready &&
    !fromVideo &&
    Eye.steep(corners, vw, vh)
  ) {
    return void sureOf(e);
  }
  if (['move', 'replace', 'back'].includes(e.type)) {
    const now = performance.now();
    if (bot && e.type !== 'back') {
      // no jogo contra o bot, só vale o lance que ele escolheu
      const mover = e.type === 'move' ? game.turn() : game.turn() === 'w' ? 'b' : 'w';
      if (mover === bot.c) {
        if (e.type === 'replace' || !same(e.moves[0], pending) || e.moves.length > 2) {
          return wrongBot(e.moves[0], now);
        }
        e.moves[0] = pending;
      } else if (e.moves.length > 1) return;
      if (e.moves.some(u => u.endsWith('!'))) return;
    }
    // a vez passa no instante em que a peça parou
    wrong = null;
    const at = fromVideo ? now : e.at || Math.min(now, tr.t0 || now);
    if (e.type !== 'move') {
      pop();
      pending = null;
    }
    const last = commit(e.moves, at);
    sync();
    tr.accept();
    ask(null);
    said = Math.min(said, moves.length - (last ? 2 : 1));
    if (!last) said = moves.length - 1;
    if (late && moves.length > 1) {
      Eye.learn(late.o, late.pl);
      late = null;
    }
    if (last) {
      sayMove(bot && last.color === bot.c);
    } else {
      say('ask', 'Lance desfeito');
    }
    afterMove();
    if (e.guessed && e.moves.length > 1) {
      $('msg').textContent = `Peguei ${e.moves.length} lances de uma vez: ${moves.slice(-e.moves.length).map(m => R.pt(m.san)).join(', ')}. Confira se a ordem está certa.`;
      setTimeout(
        () => {
          if (view === 'play' && !editing) msg('');
        },
        12000
      );
    }
    return;
  }
  // aviso desligado ou vídeo gravado: anota e segue
  if (e.type === 'illegal' && (fromVideo || !SD.S.fair) && !bot) {
    return onEvent({ type: 'move', moves: [e.from + e.to + '!'], ok: true, at: e.at });
  }
  if (e.type === 'none' || e.type === 'moving') wrong = null;
  if (e.type === 'ask' && !e.ok && Eye.ready && look2 !== tr.t0) return void second(e);
  if (['ask', 'lost', 'illegal', 'doubt'].includes(e.type)) return ask(e);
  if (e.type === 'none' || e.type === 'moving') ask(null);
  if (!fromVideo && STAT[e.type]) $('stat').textContent = STAT[e.type];
}

function commit(list, at) {
  let last = null;
  const t1 = sg.bad && sg.bad.at;
  for (const u of list) {
    const m = push(u);
    if (!m) break;
    last = m;
    if (clk) clk.pass(m.color, m.irr && t1 ? t1 : at);
    pending = null;
  }
  if (last) store();
  clockUI();
  return last;
}

function sync() {
  const f = fens[fens.length - 1];
  const p = fens[fens.length - 2];
  tr.setPosition(f, p);
  sg.strict = !!bot;
  sg.set(f, p && !moves[moves.length - 1].irr ? p : null);
  calm = 0;
  heard.clear();
}

// o mesmo aviso não se repete enquanto a posição for a mesma
const heard = new Map();

const once = (key, kind, text, gap = 1e9) => {
  const n = performance.now();
  if (n - (heard.get(key) ?? -1e9) < gap) return;
  heard.set(key, n);
  say(kind, text);
};

function ask(e) {
  const key = e
    ? e.type + (e.options || []).map(o => o.san) + e.bad.length + (e.from || '') + (e.to || '')
    : '';
  if (key === shown) return;
  shown = key;
  $('ask').hidden = !e;
  if (!e) return;
  if (e.type === 'illegal') {
    const w = why(fens[fens.length - 1], e.from, e.to);
    $('ask').innerHTML =
      `<p><b>Lance inválido: ${PN[e.piece.toLowerCase()]} de ${e.from} para ${e.to}.</b> ${w[0]}</p><p class="dim">Volte a peça e jogue outro lance. Se eu li errado, toque o lance certo na tela.</p>` +
      (
        bot || !camOn
          ? ''
          : `<div class="row"><button data-u="${e.from + e.to}!">Seguir assim mesmo</button></div>`
      );
    $('stat').textContent = 'Esperando a peça voltar.';
    if (!heard.has('i' + e.from + e.to) || calm > 3) {
      heard.set('i' + e.from + e.to, 1);
      sayBad(e, w[1]);
    }
    calm = 0;
    return;
  }
  if (e.type === 'wrong') {
    const m = botMove();
    $('ask').innerHTML = `<p><b>Não foi esse o lance do bot.</b> A peça saiu de ${e.from} para ${e.to}, mas ele jogou ${R.pt(m.san)}: de ${m.from} para ${m.to}.</p><p class="dim">Volte a peça e faça o lance dele.'+(clk?' O tempo do bot continua correndo.':'')+'</p>`;
    say('bad', 'Esse não é o lance do bot. Ele joga ' + SD.route(m));
    return;
  }
  if (e.type === 'lost') {
    $('ask').innerHTML =
      '<p><b>Perdi o tabuleiro de vista.</b> Se ele ou o celular saiu do lugar, toque em "Achar o tabuleiro de novo".</p>';
    once('lost', 'ask', 'Perdi o tabuleiro de vista', 60000);
    return;
  }
  if (e.type === 'doubt') {
    $('ask').innerHTML =
      `<p><b>Ainda não sei que lance foi.</b> ${e.bad.length > 6 ? 'Várias casas mudaram' : 'Mudou em ' + e.bad.join(', ')}. Continuo olhando. Se quiser adiantar, escolha:</p>` +
      (
        e.options.length
          ? '<div class="row">' +
          e.options.map(
            o => `<button data-u="${o.moves.join(' ')}">${esc(o.san.split(' ').map(R.pt).join(' '))}</button>`
          ).join('') +
          '</div>'
          : ''
      ) +
      (
        bot
          ? ''
          : '<p class="dim">Ou siga com as peças como estão na mesa.</p><div class="row"><button data-set="w">Vez das brancas</button><button data-set="b">Vez das pretas</button></div>'
      );
    if (fromVideo) vid.pause();
    once('doubt', 'ask', 'Não reconheci o lance. Veja a tela');
    return;
  }
  $('ask').innerHTML =
    '<p><b>Não tenho certeza deste lance.</b> ' +
    (e.options.length ? 'Qual foi?' : 'Toque o lance no tabuleiro da tela.') +
    '</p><div class="row">' +
    e.options.map(
      o => `<button data-u="${o.moves.join(' ')}">${esc(o.san.split(' ').map(R.pt).join(' '))}</button>`
    ).join('') +
    '</div>' +
    (e.options.length ? '<p class="dim">Se for outro, toque nele no tabuleiro da tela.</p>' : '');
  once('doubt', 'ask', e.options.length ? 'Não tenho certeza deste lance' : 'Não entendi o lance');
}

$('ask').onclick = e => {
  const u = e.target.dataset.u;
  const t = e.target.dataset.set;
  if (t) {
    adopt(t);
  } else if (u) u.endsWith('!') ? take([u]) : manual(u.split(' '));
};

function take(list) {
  if (over || !commit(list, performance.now())) return;
  sync();
  tr.accept();
  ask(null);
  said = moves.length - 1;
  afterMove();
}

// segue com as peças que a câmera vê, quando nenhum lance explica o que mudou
function adopt(turn) {
  const pl = sg.table();
  const n = c => pl.filter(p => p === c).length;
  const f = fens[fens.length - 1].split(' ');
  const at = q => pl[G.un(q)];
  if (n('K') !== 1 || n('k') !== 1 || pl.some((p, i) => p && 'pP'.includes(p) && (i < 8 || i > 55))) {
    return msg(
      'A leitura da mesa está incompleta. Tire a mão da frente e tente de novo, ou toque os lances na tela.',
      true
    );
  }
  const ca =
    [...f[2]].filter(
      c =>
        at(c < 'a' ? 'e1' : 'e8') === (c < 'a' ? 'K' : 'k') &&
        at({ K: 'h1', Q: 'a1', k: 'h8', q: 'a8' }[c]) === (c < 'a' ? 'R' : 'r')
    ).join('') ||
    '-';
  take([`=${G.rows(pl)} ${turn} ${ca} - 0 ${f[5]}`]);
}

function manual(list) {
  // lance informado na tela: a câmera passa a confiar nesta posição
  if (over) return;
  const byBot = botTurn();
  if (byBot) {
    if (!pending) return;
    if (!same(list[0], pending)) {
      return ask({ type: 'wrong', from: list[0].slice(0, 2), to: list[0].slice(2, 4), bad: [], options: [] });
    }
    list = [pending];
  }
  const was = fens[fens.length - 1];
  if (!commit(list, performance.now())) return;
  sync();
  if (camOn) {
    sg.expect(was);
    tr.paused = false;
    tr.trust = true;
    $('pause').textContent = 'Pausar leitura';
  }
  ask(null);
  sayMove(byBot);
  afterMove();
}

function afterMove() {
  // estava parado esperando a resposta
  if (fromVideo && vid.paused && !vid.ended && view === 'play') vid.play().catch(() => {});
  sel = null;
  coachMove();
  eng.poke();
  drawLive();
  askBot();
  coachStep();
  if (game.isGameOver()) {
    if (clk) clk.pause(performance.now());
    result = game.isCheckmate() ? (game.turn() === 'w' ? '0-1' : '1-0') : '1/2-1/2';
    $('res').value = result;
    store();
    if (!fromVideo && (game.isCheckmate() || game.isStalemate() || game.isInsufficientMaterial())) {
      setTimeout(
        () => {
          if (view === 'play' && game.isGameOver()) finish();
        },
        5000
      );
    }
  }
}
