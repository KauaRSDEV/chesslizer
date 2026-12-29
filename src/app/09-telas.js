/* ---------- telas ---------- */
function show(v) {
  const was = view;
  view = v;
  if (was === 'review' && v !== 'review') soltaNiveis();
  if (was === 'play' && v !== 'play') Elo.muda();
  if (v !== was) {
    const e = $(v);
    e.classList.remove('in');
    void e.offsetWidth;
    e.classList.add('in');
  }
  for (const k of ['setup', 'learn', 'puz', 'hist', 'lesson', 'pos', 'play', 'review']) {
    $(k).hidden = v !== k;
  }
  {
    const T = ['setup', 'learn', 'puz', 'hist'];
    const t = T.indexOf(v);
    $('tabs').hidden = t < 0;
    $('home').hidden = t >= 0;
    if (t >= 0) {
      $('tabs').style.setProperty('--t', t);
      for (const b of $('tabs').children) {
        b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current');
      }
    }
  }
  Learn.entry(v);
  $('open').hidden = v === 'setup';
  const prac = v === 'learn' || v === 'puz';
  $('camWrap').hidden =
    v === 'review' ||
    v === 'hist' ||
    ((v === 'play' || v === 'pos') && !camOn) ||
    ((prac || v === 'lesson') && !Learn.cam);
  $('afterCam').hidden = !camOn || !(v === 'setup' || (prac && !Learn.calib));
  if (!prac) $('lnCal').hidden = true;
  $('lsCam').hidden = v !== 'lesson';
  document.body.classList.toggle('ls', v === 'lesson');
  document.body.classList.toggle('lc', v === 'lesson' && Learn.cam);
  if (!camOn) {
    $('camWrap').classList.remove('mini');
  } else if (!prac && v !== 'lesson') $('camWrap').classList.toggle('mini', v === 'pos');
  $('resume').hidden = !stored();
  if (v === 'setup') drawPartidas();
  clockUI();
  scrollTo(0, 0);
}

async function wake() {
  if (native) return native.awake(true);
  if (window.NUCLEO) return;
  try { lock = await navigator.wakeLock.request('screen'); } catch {}
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden && (view === 'play' || view === 'lesson')) wake();
});

function begin(going, train, fen) {
  keep = true;
  velha = false;
  origem = '';
  elos = null;
  if (!going) gid = '';
  if (!going) {
    bot = null;
    if (train) {
      bot = train;
    } else if (radio('mode') === 'bot' && !fromVideo) {
      const c = radio('col');
      const me = c === 'r' ? 'wb'[Math.floor(Math.random() * 2)] : c;
      bot = { r: +$('rate').value, c: me === 'w' ? 'b' : 'w', s: $('sty').value };
    }
    names = bot
      ? { [bot.c]: 'Bot ' + bot.r, [bot.c === 'w' ? 'b' : 'w']: 'Você' }
      : { w: $('nw').value.trim() || 'Brancas', b: $('nb').value.trim() || 'Pretas' };
    const [m, i] = tcVal();
    clk = m && !fromVideo && !train ? new Clock(m, i) : null;
  }
  coach = bot && bot.m ? { m: bot.m, lvl: -1 } : null;
  pending = null;
  thinking = '';
  over = null;
  lowSaid = {};
  wrong = null;
  botLog = {};
  flipL = !!bot && bot.c === 'w';
  if (bot) Bot.cancel();
  if (camOn) {
    const img = grab();
    if (!img || !corners) {
      return msg('Ainda estou procurando o tabuleiro. Ele precisa aparecer inteiro na imagem.', true);
    }
    if (!going) newGame(fen);
    tr.reset();
    tr.corners = corners;
    const q = tr.calibrate(img, fens[fens.length - 1], fens[fens.length - 2]);
    const eye = Eye.ready;
    if (q.bad.length > 6 && !begin.force && !eye) {
      /* com o leitor de peças pronto, quem confere é ele, logo abaixo */
      if (view !== 'setup' && view !== 'learn') show('setup');
      begin.force = true;
      setTimeout(() => begin.force = false, 15000);
      return msg(
        `Estou em dúvida em ${q.bad.length} casas (${q.bad.slice(0, 6).join(', ')}). Tire as mãos do tabuleiro e veja os cantos, o lado das brancas e a luz. Para começar assim mesmo, toque de novo.`,
        true
      );
    }
    editing = false;
    overlay();
    msg(
      eye ? ''
        : q.swapped ? 'A casa a1 parece clara. O tabuleiro está girado de lado ou a imagem está espelhada.'
        : q.bad.length ? `Dá para jogar. Só estou em dúvida em ${q.bad.join(', ')}.`
        : 'Li as 64 casas sem dúvida.',
      q.swapped
    );
    setTimeout(
      () => {
        if (view === 'play' && !editing) msg('');
      },
      9000
    );
  } else if (!going) newGame(fen);
  if (!gid) gid = Date.now().toString(36);
  if (camOn && !fromVideo && gravar.on) {
    Filme.Rec.begin(gid, { ...names });
  } else {
    Filme.Rec.end();
  }
  if (clk && !going) clk.turn = game.turn();
  sg.wipe();
  proof.told = proof.warn = false;
  taught = '';
  sync();
  sharp = false;
  et = -1e9;
  if (camOn) proof(begin.said);
  said = moves.length - 1;
  if (!fromVideo) {
    wake();
    if (!botTurn()) say('move', bot || !moves.length ? 'Pode começar' : 'Partida retomada');
  }
  $('stat').textContent = camOn ? STAT.none : 'Arraste a peça, ou toque nela e depois na casa.';
  $('pause').hidden = $('fix').hidden = !camOn;
  $('res').value = result;
  show('play');
  eng.poke();
  drawLive();
  if (camOn) loop();
  askBot();
  coachStep();
}

/* confere o tipo de cada peça no começo da partida e aproveita para conhecer as peças de quem joga */
let late = null;
/* quem acompanha a partida é o Segue: ele olha quais casas mudaram de cor e procura o lance que explica a mudança */
const sg = new G.Segue(Chess);
let sharp = false, eb = false, et = 0, calm = 0, seen = '', pt = 0, taught = '';

async function eyeTick(img, t) {
  if (eb || over || tr.paused || editing || t - et < 240) return;
  eb = true;
  et = t;
  const f = fens[fens.length - 1];
  const c = corners;
  const r = await Eye.read(img, c).catch(() => null);
  eb = false;
  if (!r || view !== 'play' || fens[fens.length - 1] !== f || corners !== c || tr.paused || editing || over) {
    return;
  }
  if (sg.fen !== f) sync();
  const e = sg.feed(r.P, t);
  seen = e.type;
  if (!fromVideo && gone(sg.D.size > 9, t)) return void refind(f);
  if (e.type === 'none') {
    if (++calm === 4 && taught !== f && !moves.some(m => m.irr)) {
      taught = f;
      teach(r, f);
    }
  } else if (e.type !== 'wait' && e.type !== 'illegal') calm = 0;
  if (e.type === 'castle') {
    $('stat').textContent = `Falta a torre do roque, de ${e.from} para ${e.to}.`;
    seen = 'x';
    STAT.x = $('stat').textContent;
    return;
  }
  if (e.type !== 'wait' && e.type !== 'follow') onEvent(e);
}

// posição confirmada, mas o leitor trocou o tipo de alguma peça: ele aprende com ela
function teach(r, f) {
  const pl = V.placement(f);
  const off = [...sg.cron.keys()];
  let n = 0;
  for (let s = 0; s < 64; s++) {
    if (pl[s] && !off.includes(s) && r.P[s * Eye.NC + Eye.KINDS.indexOf(pl[s])] < 0.5) n++;
  }
  if (n && n < 9) Eye.learn(r.o, pl, off);
}

async function proof(trust) {
  begin.said = false;
  late = null;
  sharp = false;
  pt = performance.now();
  const img = grab();
  const f = fens[fens.length - 1];
  const pl = V.placement(f);
  if (!img) return;
  const r = await Eye.read(img, corners).catch(() => null);
  if (!r || view !== 'play' || fens[fens.length - 1] !== f) return;
  // só vira memória depois que a partida anda
  sync();
  const off = sg.begin(r.P);
  const m = Eye.match(r.P, pl);
  sharp = trust || off < 5;
  if (!sharp) {
    const l = [...sg.cron.keys()].map(V.sq);
    sg.cron.clear();
    if (!proof.warn) {
      proof.warn = true;
      msg(
        `As peças não batem com a posição em ${l.length} casas (${l.slice(0, 6).join(', ')}${l.length > 6 ? '…' : ''}). Confira o tabuleiro. Se estiver certo, toque em "Achar o tabuleiro de novo".`,
        true
      );
    }
    return;
  }
  if (proof.warn) {
    proof.warn = false;
    msg('');
  }
  if (trust) return Eye.learn(r.o, pl);
  if (m.bad.length <= 16) late = { o: r.o, pl };
  const sure = m.bad.filter(s => m.conf[s] > 0.97);
  if (sure.length && sure.length < 3 && !moves.length && !proof.told) {
    proof.told = true;
    const L = sure.map(s => `em ${V.sq(s)} eu vejo ${Eye.name(m.see[s])}`).join(' e ');
    msg(`Confira as peças: ${L}. Se estiver tudo certo, pode jogar.`, true);
    setTimeout(
      () => {
        if (view === 'play' && !editing) msg('');
      },
      12000
    );
  }
}

let checking = false;

async function sureOf(e) {
  if (checking) return;
  checking = true;
  const f = fens[fens.length - 1];
  const t0 = tr.t0;
  const img = grab();
  const r = img && await Eye.read(img, corners).catch(() => null);
  checking = false;
  if (view !== 'play' || fens[fens.length - 1] !== f || tr.t0 !== t0 || tr.paused || editing) return;
  e.ok = true;
  if (r) {
    e.moves = Eye.agree(r.P, tr.hypotheses().filter(h => h.kind === 'move' || h.kind === 'none'), e.moves);
  }
  onEvent(e);
}

// a câmera ficou em dúvida entre lances: o leitor de peças olha a forma e tenta decidir
let look2 = 0;

async function second(e) {
  const f = fens[fens.length - 1];
  const t0 = tr.t0;
  if (look2 === t0) return;
  look2 = t0;
  const img = grab();
  if (!img) return;
  const r = await Eye.read(img, corners).catch(() => null);
  if (!r || view !== 'play' || fens[fens.length - 1] !== f || tr.t0 !== t0 || tr.paused || editing) {
    return;
  }
  const c = Eye.choose(r.P, tr.hypotheses().filter(h => h.kind === 'move' || h.kind === 'none'));
  if (
    c &&
    c.h.kind === 'move' &&
    c.margin > 4 &&
    c.own > (e.options.length === 1 && e.options[0].moves[0] === c.h.moves[0] ? -9 : -3)
  ) {
    onEvent({ type: 'move', moves: c.h.moves, margin: c.margin, ok: true });
  }
}
