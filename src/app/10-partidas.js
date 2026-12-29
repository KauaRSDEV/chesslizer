function finish() {
  if (!moves.length) return msg('Ainda não há lances para revisar.', true);
  result = $('res').value;
  store();
  gravar.fim = Filme.Rec.end();
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
  vid.pause();
  camOn = false;
  Bot.cancel();
  try { native ? native.awake(!!Elo.n) : lock && lock.release(); } catch {}
  review();
}

/* a lista de partidas: entra ao encerrar e ganha a precisão quando a revisão termina */
function arquiva(a, x) {
  if ((keep || velha) && gid && moves.length > 1 && !fromVideo) {
    Partidas.guarda(
      {
        g: gid,
        fen: begun,
        m: moves.map(code),
        n: { ...names },
        r: result,
        bot,
        a: a || null,
        ...(origem ? { o: origem, em: quando, e: elos } : {}),
        ...(x ? { x } : {})
      }
    );
  }
}

function abreVelha(g) {
  const p = Partidas.acha(g);
  if (!p) return false;
  if (camOn) camOff();
  keep = false;
  velha = true;
  gid = p.g;
  origem = p.o || '';
  elos = p.e || null;
  quando = p.em;
  clk = null;
  bot = p.bot || null;
  loadMoves(p.m, p.fen);
  anTraz(p.g);
  names = { ...p.n };
  result = p.r;
  $('res').value = result;
  review();
  return true;
}

function drawPartidas() {
  const l = Partidas.resumo(Date.now(), Partidas.filtra().slice(0, 3));
  $('phBox').hidden = !l.length;
  $('ph').innerHTML = l.map(
    p => `<button data-g="${esc(p.g)}"><span><b>${esc(p.t)}</b><span>${esc(p.s)}</span></span><output>${p.a}</output></button>`
  ).join('');
}

$('ph').onclick = e => {
  const b = e.target.closest('[data-g]');
  if (b) abreVelha(b.dataset.g);
};
$('phM').onclick = () => tab('hist');
Historico.init({ abre: abreVelha, fitas: () => Filme.Rec.todas() });
$('phX').onclick = () => $('apa').showModal();
$('apN').onclick = () => $('apa').close();
$('apY').onclick = () => {
  $('apa').close();
  Partidas.apaga(gid);
  {
    const s = stored();
    if (s && s.g === gid) localStorage.removeItem('xadrez-mesa');
  }
  anTira(gid);
  Filme.Rec.apaga(gid).catch(() => {});
  if (keep) {
    try { localStorage.removeItem('xadrez-mesa'); } catch {}
  }
  keep = velha = false;
  gid = '';
  sai();
};
function regrade() { moves.forEach((_, i) => grade(i)); }
let mined = false;
// a revisão aberta pelo histórico volta para ele
let quando = 0;

const sai = () => {
  const h = volta === 'hist';
  goHome();
  if (h) tab('hist');
};

function review() {
  volta = view === 'hist' ? 'hist' : view === 'review' ? volta : '';
  Promise.resolve(gravar.fim).then(gravar.olha);
  pending = null;
  coach = null;
  mined = !keep || !moves.length;
  arquiva();
  $('phX').hidden = !Partidas.acha(gid) || !(keep || velha);
  regrade();
  idx = moves.length;
  show('review');
  eng.poke();
  drawReview();
}

// botão voltar do Android
window.__back = () => {
  if ($('filme').open) {
    $('filme').close();
    return true;
  }
  for (const d of ['sure', 'apa']) {
    if ($(d).open) {
      $(d).close();
      return true;
    }
  }
  if ($('cfg').open) {
    $('cfg').close();
    return true;
  }
  if (view === 'setup' && !camOn) return false;
  if (view === 'learn' || view === 'puz' || view === 'hist') {
    tab('setup');
    return true;
  }
  back();
  return true;
};

function back() {
  if (view === 'lesson') return Learn.leave();
  if (view === 'pos') {
    editing = true;
    overlay();
    show('setup');
    if (camOn && !handOn) find();
    return;
  }
  view === 'review' ? sai() : goHome();
}

function camOff() {
  // sem câmera não existe quadro pequeno nem tabuleiro calibrado
  Learn.camLost();
  if (stream) stream.getTracks().forEach(t => t.stop());
  stream = null;
  camOn = false;
  vid.pause();
  vid.srcObject = null;
  vid.removeAttribute('src');
  fromVideo = false;
  corners = null;
  overlay();
  $('intro').hidden = false;
  $('cam').hidden = true;
  startTxt();
  $('noCam').hidden = false;
  $('startHint').hidden = false;
  msg('');
}

function goHome() {
  Filme.Rec.end();
  if (native) native.awake(!!Elo.n);
  SD.hush();
  Bot.cancel();
  pending = null;
  coach = null;
  camOff();
  ask(null);
  show('setup');
}

function loadMoves(list, fen) {
  newGame(fen);
  for (const u of list) {
    if (!push(u)) break;
  }
}

$('start').onclick = () => radio('pos') === 'm' && !fromVideo ? Pos.open(camOn) : begin(false);
$('resume').onclick = () => {
  const s = stored();
  if (!s) return;
  keep = true;
  velha = false;
  origem = '';
  elos = null;
  gid = s.g || '';
  loadMoves(s.m, s.fen);
  names = s.names;
  result = s.result;
  bot = s.bot || null;
  clk = null;
  if (s.clk) {
    clk = new Clock(1, 0);
    clk.base = s.clk.base;
    clk.inc = s.clk.inc;
    clk.left = s.clk.left;
    clk.turn = game.turn();
    clk.since = performance.now();
  }
  if (!bot) {
    $('nw').value = names.w;
    $('nb').value = names.b;
  }
  if (game.isGameOver() || (s.result && s.result !== '*')) return review();
  begin(true);
};
$('home').onclick = back;
// a marca leva ao início
$('logo').onclick = () => {
  if (view === 'setup') return scrollTo({ top: 0, behavior: 'smooth' });
  if (view === 'play' && moves.length && !ended()) return $('sure').showModal();
  volta = '';
  view === 'learn' || view === 'puz' || view === 'hist' ? tab('setup') : back();
};
$('suN').onclick = () => $('sure').close();
$('suY').onclick = () => {
  $('sure').close();
  back();
};

function tab(v) {
  // troca de área sem perder a câmera de quem pratica no tabuleiro
  if (v !== 'puz') Puz.stop();
  if (camOn && !((v === 'learn' || v === 'puz') && Learn.cam) && !Learn.calib) camOff();
  show(v);
  if (v === 'learn') Learn.draw();
  if (v === 'hist') Historico.abre();
  if (v === 'puz') {
    Learn.where();
    Puz.draw();
    Puz.forge(mkWorker, () => view !== 'puz' && view !== 'lesson');
  }
}

$('tabs').onclick = e => {
  const b = e.target.closest('[data-v]');
  if (b && b.dataset.v !== view) tab(b.dataset.v);
};
$('noCam').onclick = () => radio('pos') === 'm' ? Pos.open(false) : begin(false);
$('end').onclick = finish;
$('undo').onclick = () => {
  if (!moves.length) return;
  over = null;
  if (clk) clk.resume(performance.now());
  $('res').value = result = '*';
  pop();
  pending = null;
  if (bot && game.turn() === bot.c && moves.length) pop();
  sync();
  if (camOn && !fromVideo) {
    tr.paused = true;
    $('pause').textContent = 'Retomar leitura';
    $('stat').textContent = STAT.paused;
  }
  said = Math.min(said, moves.length - 1);
  ask(null);
  if (coach) Object.assign(coach, { wait: null, hold: false, fb: null, fen: '' });
  drawLive();
  eng.poke();
  askBot();
  coachStep();
};
$('pause').onclick = () => {
  tr.paused = !tr.paused;
  $('pause').textContent = tr.paused ? 'Retomar leitura' : 'Pausar leitura';
  if (!tr.paused) tr.stuck = 0;
};
$('fix').onclick = async () => {
  if (!editing) {
    $('fix').disabled = true;
    msg('Procurando o tabuleiro…');
    const ok = Eye.ready && await refind(fens[fens.length - 1]);
    $('fix').disabled = false;
    if (!ok) {
      editing = true;
      byHand(true);
      $('camWrap').classList.remove('mini');
      overlay();
      $('fix').textContent = 'Pronto';
      msg('Não achei sozinho. Arraste os cantos até a borda das casas e toque em "Pronto".');
      scrollTo(0, 0);
      return;
    }
  }
  const img = grab();
  if (!img) return;
  editing = false;
  handOn = false;
  overlay();
  $('fix').textContent = 'Achar o tabuleiro de novo';
  tr.ref = null;
  tr.corners = corners;
  tr.paused = false;
  sg.wipe();
  sharp = false;
  pt = 0;
  $('pause').textContent = 'Pausar leitura';
  const q = tr.calibrate(img, fens[fens.length - 1], fens[fens.length - 2]);
  ask(null);
  msg(
    q.bad.length > 4
      ? `Ainda há casas confusas: ${q.bad.slice(0, 8).join(', ')}. Confira se as peças estão como na tela.`
      : 'Leitura retomada.',
    q.bad.length > 4
  );
};
$('flipL').onclick = () => {
  flipL = !flipL;
  drawLive();
};
$('flipR').onclick = () => {
  flipR = !flipR;
  drawReview();
};
$('file').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  e.target.value = '';
  fromVideo = true;
  vid.srcObject = null;
  vid.src = URL.createObjectURL(f);
  vid.onloadeddata = () => {
    vid.onloadeddata = null;
    camReady();
    $('start').textContent = 'Ler este vídeo';
  };
  vid.onerror = () => {
    if (fromVideo) msg('Este navegador não conseguiu abrir o vídeo. Tente MP4.', true);
  };
  vid.load();
  try {
    await vid.play();
    vid.pause();
    vid.currentTime = 0;
  } catch {}
  $('cam').scrollIntoView();
};

function startTxt() {
  const m = radio('pos') === 'm';
  $('start').textContent = !camOn ? 'Abrir câmera' : m && !fromVideo ? 'Ler o tabuleiro' : 'Começar partida';
  $('noCam').textContent = m ? 'Montar na tela' : 'Sem câmera';
  $('posHint').hidden = !m;
}

for (const e of document.querySelectorAll('input[name=pos]')) e.onchange = startTxt;

function finishVideo() {
  $('stat').textContent = 'Vídeo lido até o fim.';
  if (moves.length) {
    finish();
  } else {
    msg(
      'Não reconheci nenhum lance. O vídeo precisa começar na posição inicial, com os cantos bem marcados.',
      true
    );
  }
}

{
  const b = $('start').onclick;
  $('start').onclick = () => {
    if (!camOn) return openCam();
    b();
    if (fromVideo && view === 'play') {
      lastT = -1;
      vid.playbackRate = 2;
      vid.play();
    }
  };
}

function fromPgn(t, solta) {
  // solta: o exemplo, que não entra no histórico
  const c = new Chess();
  try { c.loadPgn(t); } catch { return false; }
  const h = c.history({ verbose: true });
  if (!h.length) return false;
  const f0 = h[0].before === new Chess().fen() ? '' : h[0].before;
  const g = c.getHeaders ? c.getHeaders() : c.header();
  const n = x => x && x !== '?' ? x : null;
  keep = false;
  velha = !solta;
  origem = solta ? '' : 'pgn';
  elos = +g.WhiteElo || +g.BlackElo ? { w: +g.WhiteElo || 0, b: +g.BlackElo || 0 } : null;
  bot = null;
  clk = null;
  loadMoves(h.map(m => m.lan), f0);
  names = { w: n(g.White) || $('nw').value, b: n(g.Black) || $('nb').value };
  result = g.Result || '*';
  $('res').value = result;
  {
    const D = (g.UTCDate || g.Date || '').split('.').map(Number);
    const H = (g.UTCTime || '').split(':').map(Number);
    const e = D.length === 3 && D.every(x => x > 0)
      ? g.UTCDate && H.length === 3
        ? Date.UTC(D[0], D[1] - 1, D[2], ...H)
        : new Date(D[0], D[1] - 1, D[2], 12).getTime()
      : NaN;
    quando = e < Date.now() ? e : Date.now();
    gid = solta
      ? ''
      : 'pgn' +
      R.hash(
        h.map(m => m.lan).join() + names.w + '|' + names.b + (g.UTCDate || g.Date || '') + (g.UTCTime || '')
      );
  }
  store();
  review();
  return true;
}

$('load').onclick = () => {
  const ok = fromPgn($('pgn').value.trim());
  $('pgnM').hidden = ok;
  $('pgnM').textContent = ok ? '' : 'Não consegui ler esse PGN. Confira se copiou o texto inteiro.';
  if (ok) $('pgn').value = '';
};
$('sample').onclick = () =>
  fromPgn(
    '[White "Paul Morphy"]\n[Black "Duque e Conde"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0',
    true
  );
