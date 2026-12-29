/* ---------- passo a passo ---------- */
const turn = f => f.split(' ')[1];
const other = c => c === 'w' ? 'b' : 'w';
const side = c => c === 'w' ? 'as brancas' : 'as pretas';
const Side = c => c === 'w' ? 'As brancas' : 'As pretas';

function next() {
  run.i++;
  if (run.i >= run.steps.length) {
    if (!run.meta.more) return end();
    run.steps = [run.meta.more()];
    run.i = 0;
  }
  enter();
}

function say(t, mood) {
  $('lsT').textContent = t;
  face($('lsPic'), mood || 'calm');
  if (S.narr || (run && run.cam)) tell(t);
}

function bar(t, kind) {
  const b = $('lsBar');
  const f = $('lsFb');
  b.className = kind || '';
  if (f.innerHTML !== (t || '')) {
    f.innerHTML = t || '';
    f.classList.remove('nw');
    void f.offsetWidth;
    f.classList.add('nw');
  }
}

function enter() {
  const st = run.steps[run.i];
  const fen = st.fen;
  s = {
    st,
    fen,
    k: 0,
    n: 0,
    errs: 0,
    hint: 0,
    helped: false,
    found: [],
    out: [],
    me: st.me || (fen ? turn(fen) : 'w'),
    hit: null,
    sel: null,
    arrows: null,
    mark: null,
    done: false,
    lock: false,
    id: Math.random()
  };
  s.act = touch(st.t);
  s.line = st.t === 'line' ? st.line.split(' ') : null;
  run.phase = run.cam && s.act ? 'setup' : '';
  run.reply = null;
  $('lsMain').hidden = false;
  $('lsEnd').hidden = true;
  $('lsF').hidden = !fen;
  $('lsQ').hidden = st.t !== 'quiz';
  $('lsPg').style.transform = `scaleX(${run.i / run.steps.length})`;
  const pz = run.meta.kind === 'puz';
  $('lsRt').hidden = !pz;
  $('lsPg').parentNode.hidden = pz;
  if (pz) rating(0);
  $('lsPg').parentNode.setAttribute('aria-valuenow', Math.round(100 * run.i / run.steps.length));
  $('lsHint').hidden = st.t === 'say' || run.meta.kind === 'test' || !!st.guided;
  $('lsGo').hidden = st.t !== 'say';
  $('lsGo').textContent = 'Continuar';
  $('lsScr').hidden = run.phase !== 'setup';
  say(st.x);
  bar('');
  if (st.t === 'quiz') {
    const o = mix(st.a.map((t, i) => ({ t, i })));
    $('lsQ').innerHTML = o.map(x => `<button data-q="${x.i}">${esc(x.t)}</button>`).join('');
  }
  if (st.t === 'say') {
    s.arrows = st.ar;
    s.mark = st.hl;
  }
  if (st.t === 'tap') {
    s.want = Array.isArray(st.sq)
      ? st.sq
      : [...new Set(new Chess(fen).moves({ square: st.sq, verbose: true }).map(m => m.to))];
    if (!Array.isArray(st.sq)) s.sel = st.sq;
    bar(`Faltam ${s.want.length}.`);
  }
  draw();
  scrollTo(0, 0);
  if (st.prev && run.phase !== 'setup') {
    s.hit = [st.prev.slice(0, 2), st.prev.slice(2, 4)];
    s.lock = true;
    draw();
    const id = s.id;
    if (!run.cam) {
      SD.peca({ san: new Chess(s.fen).inCheck() ? '+' : '', color: s.me === 'w' ? 'b' : 'w' });
    }
    glide(s.hit[0], s.hit[1], 420).then(() => {
      if (s && s.id === id) {
        s.lock = false;
        draw();
        ready();
      }
    });
  } else if (st.t === 'say' && st.ar) {
    demo(st.ar);
  } else if (run.phase === 'setup') {
    askSetup();
  } else {
    ready();
  }
}

function ready() {
  if (s.st.t === 'line') {
    line();
  } else if (s.act) {
    bar(s.st.t === 'path' ? `Lance 1 de ${s.st.max}.` : s.st.t === 'play' ? `Até ${s.st.max} lances.` : '');
  }
}

function draw(fen) {
  if (!s.fen) return;
  const c = !s.done && !s.lock && s.act;
  const f = fen || s.fen;
  const dots = c && s.sel ? legal(s.fen).filter(m => m.from === s.sel).map(m => m.to) : null;
  /* o notebook só deixa arrastar as peças de quem joga */
  $('lsB').dataset.vez = c && !run.reply && (!run.phase || run.phase === 'act') ? s.me : '';
  K.board(
    $('lsB'),
    f,
    {
      flip: s.me === 'b',
      hit: s.hit,
      sel: s.sel,
      dots,
      click: c || s.st.t === 'tap',
      arrows: s.arrows,
      mark: s.mark,
      good: s.found,
      no: s.out,
      ac: s.ac
    }
  );
}

// peça que desliza de uma casa para outra
function glide(a, b, ms, src) {
  const el = $('lsB');
  const A = el.querySelector(`[data-s=${a}]`);
  const B = el.querySelector(`[data-s=${b}]`);
  if (!A || !B || calm() || !el.animate || (root.Arrasta.agora && !src)) return Promise.resolve();
  const from = src ? A : B;
  const p = [...from.classList].find(c => c.startsWith('p-'));
  if (!p) return Promise.resolve();
  const g = document.createElement('i');
  const dx = A.offsetLeft - B.offsetLeft;
  const dy = A.offsetTop - B.offsetTop;
  g.className = 'gho ' + p;
  g.style.cssText = `left:${B.offsetLeft}px;top:${B.offsetTop}px;width:${B.offsetWidth}px;height:${B.offsetHeight}px`;
  el.append(g);
  from.classList.add('hid');
  return g.animate(
    [{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }],
    { duration: ms || 260, easing: 'cubic-bezier(.3,.7,.3,1)' }
  )
    .finished
    .catch(() => {})
    .then(() => {
      g.remove();
      from.classList.remove('hid');
    });
}

async function demo(ar) {
  const id = s.id;
  await wait(500);
  for (const a of ar.slice(0, 4)) {
    if (!s || s.id !== id) return;
    await glide(a.slice(0, 2), a.slice(2, 4), 620, true);
    await wait(140);
  }
}

const wait = ms => new Promise(r => setTimeout(r, ms));
const legal = f => new Chess(f).moves({ verbose: true }).filter(m => m.captured !== 'k');
const strip = m => m.lan;
const pt = m => R.pt(m.san);

function good(text) {
  s.done = true;
  s.lock = true;
  s.sel = null;
  s.arrows = null;
  s.mark = null;
  SD.notify('ok', '');
  draw();
  face($('lsPic'), 'happy');
  bar(
    `<b>${s.errs || s.helped ? 'Agora foi.' : ['Isso.', 'Certo.', 'Boa.'][run.i % 3]}</b> ${esc(text || '')}`,
    'yes'
  );
  if (S.narr || run.cam) tell(text || 'Certo.');
  $('lsHint').hidden = $('lsScr').hidden = true;
  $('lsGo').hidden = false;
  $('lsGo').textContent = run.meta.kind === 'puz' ? 'Próximo puzzle' : 'Continuar';
  run.phase = '';
  if (s.hit) {
    const q = $('lsB').querySelector(`[data-s=${s.hit[1]}]`);
    if (q) q.classList.add('win');
  }
  const clean = !s.errs && !s.helped;
  const i = S.wrong.indexOf(s.st.k);
  score(clean ? 1 : s.errs ? 0 : 0.5);
  if (s.st.puz && run.meta.kind === 'puz') {
    S.xp += clean ? 5 : 2;
    mark();
  }
  if (!clean) {
    run.errs++;
    run.custo.push({ x: s.st.x, erro: !!s.errs });
  }
  if (!s.st.puz && s.st.k) {
    if (!clean) {
      run.novos.add(s.st.k);
      if (i < 0) S.wrong.push(s.st.k);
    } else if (i >= 0 && !run.novos.has(s.st.k)) S.wrong.splice(i, 1);
  }
  save();
}

function oops(text, o = {}) {
  // erro explicado; "Tentar de novo" volta a posição
  if (!o.soft) {
    s.errs++;
    score(0);
  }
  SD.notify('no', '');
  if (!o.soft && !calm()) {
    const f = $('lsF');
    f.classList.remove('shk');
    void f.offsetWidth;
    f.classList.add('shk');
  }
  s.lock = true;
  face($('lsPic'), 'hmm');
  bar(esc(text), o.soft ? '' : 'not');
  if (run.phase === 'act') run.phase = 'restore';
  if (S.narr || run.cam) tell(text + (run.phase === 'restore' ? ' Volte a peça.' : ''));
  if (run.phase === 'restore') {
    $('lsFb').innerHTML += ' Volte a peça.';
  } else if (s.act) {
    $('lsGo').hidden = false;
    $('lsGo').textContent = 'Tentar de novo';
  }
}

function retry() {
  s.lock = false;
  s.sel = null;
  s.arrows = null;
  s.out = [];
  if (s.st.t !== 'line') s.hit = null;
  $('lsGo').hidden = true;
  face($('lsPic'), 'calm');
  bar('');
  draw();
  if (s.st.t === 'line') {
    prompt();
  } else if (s.st.t === 'path') bar(`Lance ${s.n + 1} de ${s.st.max}.`);
}

function restart(text) {
  // caminho ou partida que não deu certo: volta ao começo do passo
  oops(text);
  s.reset = true;
  run.phase = '';
  $('lsGo').hidden = false;
  $('lsGo').textContent = 'Recomeçar';
}

/* por que o lance está errado: resposta escrita na lição, regra do mate ou o Stockfish */
async function judge(m) {
  /* entre colchetes: o lance também está certo, só não é o que a lição quer mostrar */
  const w = s.st.wrong && s.st.wrong[strip(m)];
  if (w) return Array.isArray(w) ? { t: w[0], soft: true } : { t: w };
  const c = new Chess(m.after);
  const opp = c.moves({ verbose: true });
  if (s.st.ok === 'mate' || (s.line && /#$/.test(s.line[s.k]))) {
    if (c.isStalemate()) {
      return { t: 'Esse lance afoga o rei: ele fica sem casa e sem xeque. Daria empate.' };
    }
    if (!c.inCheck()) return { t: 'Esse lance não dá xeque, e todo mate é um xeque.' };
    const cap = opp.find(x => x.to === m.to);
    const run_ = opp.find(x => x.piece === 'k');
    const x = cap || run_ || opp[0];
    return {
      t: 'É xeque, mas ' +
      (
        cap ? `${art(x.piece)} captura em ${x.to}.`
          : run_ ? `o rei foge para ${x.to}.`
          : `${art(x.piece)} bloqueia em ${x.to}.`
      ),
      a: x.from + x.to
    };
  }
  /* sem o motor não dá para saber se era erro */
  try {
    const [a, b] = await K.mede(c.isGameOver() ? [s.fen] : [s.fen, m.after]);
    const k = m.color === 'w' ? 1 : -1;
    const cp = e =>
      e.mate !== undefined ? (e.mate * k > 0 ? 1200 : -1200) : Math.max(-1200, Math.min(1200, e.cp * k));
    const g = e => k > 0 ? R.win(e) : 1 - R.win(e);
    const loss = cp(a) - (b ? cp(b) : 0);
    const off = s.st.mem || s.st.guided;
    /* com vantagem grande, 70 centésimos quase não mudam a chance de vitória: ali vale a chance, como na revisão.
       Em posição perdida não, porque nela todo lance parece igual */
    const folga = b && g(b) > 0.85 ? 0.06 : 0.04;
    const parecido = !s.st.puz && b && a.mate === undefined && g(b) > 0.15 && g(a) - g(b) < folga;
    if (loss < 70 || parecido) {
      return {
        t: s.st.puz ? 'Esse também é bom, mas existe um mais forte.'
          : off ? 'Dá para jogar assim, mas a linha da lição é outra.'
          : 'Esse lance também serve. Aqui eu quero outro, que usa a ideia da lição.',
        soft: true
      };
    }
    if (!b) return { t: 'Assim a partida empata.' };
    const u = b.pv[0];
    const r = new Chess(m.after).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    if (r.san.endsWith('#')) return { t: `Depois disso vem ${pt(r)}, mate.`, a: r.from + r.to };
    if (r.captured && loss >= R.VAL[r.captured] * 80 - 60) {
      return { t: `A resposta é ${pt(r)}, e você perde ${art(r.captured)}.`, a: r.from + r.to };
    }
    const depois = `Depois de ${pt(m)}, ${side(r.color)} respondem ${pt(r)}`;
    return {
      t: s.st.puz
        ? `Aqui havia coisa melhor. ${depois} e a chance passa.`
        : `Esse lance não faz o que a lição pede. ${depois}.`,
      a: r.from + r.to
    };
  } catch {
    return { t: 'Não é esse. Olhe de novo e tente outro.', soft: true };
  }
}

async function bad(m) {
  const id = s.id;
  s.lock = true;
  s.sel = null;
  s.hit = [m.from, m.to];
  s.out = [m.to];
  s.arrows = null;
  draw(m.after);
  if (!run.cam) {
    glide(m.from, m.to);
    SD.peca(m);
  }
  bar('Deixa eu ver…');
  run.judging = true;
  if (run.phase === 'act') run.phase = 'restore';
  const j = await judge(m);
  if (!s || s.id !== id) return;
  s.arrows = j.a ? [j.a] : null;
  s.ac = '#c62828';
  run.judging = false;
  draw(m.after);
  oops(j.t, j);
}

// recebe um lance legal do aluno; devolve se ele valeu
function attempt(u) {
  if (s.lock || s.done || run.reply) return null;
  const m = legal(s.fen).find(
    x => strip(x).slice(0, 4) === u.slice(0, 4) && (!x.promotion || x.promotion === (u[4] || 'q'))
  );
  if (!m) return null;
  const st = s.st;
  if (st.t === 'move') {
    const ok = st.ok === 'mate' ? m.san.endsWith('#') : st.ok.includes(strip(m));
    if (!ok) return bad(m), false;
    put(m);
    good(st.why);
    return true;
  }
  if (st.t === 'line') {
    const w = new Chess(s.fen).move(s.line[s.k]);
    const last = s.k === s.line.length - 1;
    if (m.san !== w.san && !(last && m.san.endsWith('#'))) return bad(m), false;
    put(m);
    s.k++;
    line(true);
    return true;
  }
  if (st.t === 'path') {
    if (m.piece === 'k') {
      oops('Aqui o rei fica parado. Mexa a outra peça.', { soft: true });
      return false;
    }
    put(m, true);
    s.n++;
    const f = s.fen.split(' ')[0];
    const win = st.goal === 'all' ? !f.includes('p') : m.to === st.goal;
    if (win) {
      good(st.why);
    } else if (s.n >= st.max) {
      restart(`Dá para fazer em ${st.max}. Planeje a ordem antes de mexer.`);
    } else {
      bar(`Lance ${s.n + 1} de ${st.max}.`);
    }
    return true;
  }
  put(m);
  s.n++;
  const c = new Chess(s.fen);
  const left = st.max - s.n;
  if (c.isCheckmate()) {
    good(st.why);
    return true;
  }
  if (m.promotion && st.goal === 'promo' && !c.moves({ verbose: true }).some(x => x.to === m.to)) {
    good(st.why);
    return true;
  }
  if (c.isStalemate()) {
    restart('Afogou. O rei ficou sem casa e sem xeque, e isso é empate.');
    return true;
  }
  if (c.isDraw() || left <= 0) {
    restart(
      left <= 0
        ? `Passaram os ${st.max} lances. Tente apertar o rei mais cedo.`
        : 'Assim empata. Recomece com calma.'
    );
    return true;
  }
  bar(`${left} ${left === 1 ? 'lance' : 'lances'} para terminar.`);
  foe();
  return true;
}

function put(m, solo) {
  // coloca o lance na posição; no exercício de caminho só um lado joga
  s.fen = solo ? m.after.split(' ').map((x, i) => i === 1 ? m.color : i === 3 ? '-' : x).join(' ') : m.after;
  s.hit = [m.from, m.to];
  s.sel = null;
  s.arrows = null;
  s.mark = null;
  s.out = [];
  s.hint = 0;
  draw();
  if (!run.cam || run.phase !== 'act') glide(m.from, m.to);
  if (!run.cam) SD.peca(m);
}

function foe() {
  // resposta do computador nos finais jogados até o fim
  const id = s.id;
  const f = s.fen;
  const ask = () => s && s.id === id && s.fen === f && s.lock;
  s.lock = true;
  setTimeout(
    () => {
      if (ask()) foe();
    },
    9000
  );
  root.Bot.stock(Chess, f.replace(/\d+$/, x => Math.max(10, +x)), 3200).then(u => {
    if (!ask() || !u) return;
    s.lock = false;
    reply(new Chess(f).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }));
  });
}

function reply(m) {
  // lance do outro lado: na tela anda sozinho, no tabuleiro quem mexe é você
  if (run.phase === 'act') {
    run.reply = m;
    s.arrows = [m.from + m.to];
    s.ac = '#d9a648';
    draw();
    const t = `${Side(m.color)} jogam ${pt(m)}. Leve ${art(m.piece)} de ${m.from} para ${m.to}${m.san.startsWith('O-O') ? ', com a torre junto' : m.captured ? ' e retire a peça capturada' : ''}.`;
    bar(esc(t));
    SD.notify('bot', `${Side(m.color)} jogam ${SD.route(m)}`);
    return;
  }
  put(m);
  replied(m);
}

function replied(m) {
  s.ac = null;
  const c = new Chess(s.fen);
  if (s.st.t === 'line') {
    s.k++;
    return line();
  }
  if (c.isDraw()) {
    return restart(
      c.isInsufficientMaterial()
        ? 'Você perdeu a peça que dava o mate. Recomece e deixe ela longe do rei.'
        : 'Assim empata. Recomece com calma.'
    );
  }
}

function line(mine) {
  // anda na sequência até a próxima vez do aluno
  const n = s.st.note;
  const done = s.k >= s.line.length;
  if (mine && n[s.k - 1] && !done) say(n[s.k - 1], 'calm');
  if (done) return good(s.st.why);
  const m = new Chess(s.fen).move(s.line[s.k]);
  const id = s.id;
  if (m.color !== s.me) {
    if (run.phase === 'act') return reply(m);
    s.lock = true;
    bar('');
    return void setTimeout(
      () => {
        if (s && s.id === id) {
          s.lock = false;
          reply(m);
        }
      },
      mine ? 750 : 500
    );
  }
  prompt();
}

function prompt() {
  if (!s.line || s.k >= s.line.length) return;
  const m = new Chess(s.fen).move(s.line[s.k]);
  if (s.st.guided) {
    s.arrows = [m.from + m.to];
    s.ac = null;
    draw();
    bar(`Jogue <b>${pt(m)}</b>.`);
    if (run.cam) tell(`Jogue ${pt(m)}.`);
  } else {
    bar(s.k > 1 ? 'Sua vez de novo.' : 'Sua vez.');
  }
}
