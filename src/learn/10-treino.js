/* ---------- dica para uma partida ----------
   line: melhor linha do Stockfish na posição. Devolve três níveis: ideia, peça e lance. */
function tip(Chess, fen, ln) {
  if (!ln || !ln.pv || !ln.pv[0]) return null;
  const c = new Chess(fen);
  const me = c.turn();
  const u = ln.pv[0];
  let m;
  try {
    m = new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  } catch {
    return null;
  }
  const V_ = R.VAL;
  const bd = c.board().flat().filter(Boolean);
  const mate = ln.mate !== undefined && (ln.mate > 0) === (me === 'w') ? Math.abs(ln.mate) : 0;
  const nul = f => f.split(' ').map((x, i) => i === 1 ? other(me) : i === 3 ? '-' : x).join(' ');
  let hang = null;
  if (!c.inCheck()) {
    for (const p of bd) {
      if (p.color === me && p.type !== 'k') {
        let v = 0;
        try { v = R.see(Chess, nul(fen), p.square); } catch {}
        if (v >= (p.type === 'p' ? 1 : 2) && (!hang || v > hang.v)) hang = { v, p };
      }
    }
  }
  const gain = m.captured ? V_[m.captured] - R.see(Chess, m.after, m.to) : 0;
  const af = new Chess(m.after);
  const hits = af.board()
    .flat()
    .filter(
      p =>
        p &&
        p.color !== me &&
        p.type !== 'p' &&
        af.attackers(p.square, me).includes(m.to) &&
        (p.type === 'k' || V_[p.type] > V_[m.piece] || !af.attackers(p.square, other(me)).length)
    );
  const safe = R.see(Chess, m.after, m.to) <= 0;
  const back = me === 'w' ? '1' : '8';
  const full = +fen.split(' ')[5];
  let idea;
  if (c.inCheck()) {
    idea = 'Você está em xeque. Veja se dá para capturar quem ataca, colocar algo na frente ou fugir.';
  } else if (mate) {
    idea = mate === 1
      ? 'Tem mate em um. Procure o xeque certo.'
      : `Tem mate em ${mate}. Comece olhando os xeques.`;
  } else if (gain >= 2) {
    idea = 'Tem uma captura que ganha material. Conte quem ataca e quem defende.';
  } else if (hits.length > 1 && safe) {
    idea = 'Existe um lance que ataca duas peças ao mesmo tempo.';
  } else if (hang) {
    idea = `Cuidado com ${art(hang.p.type)} de ${hang.p.square}, que está em perigo. Dá para defender, tirar dali ou responder com uma ameaça maior.`;
  } else if (m.san.startsWith('O-O')) {
    idea = 'O seu rei ainda está no centro. É uma boa hora para resolver isso.';
  } else if (m.captured === 'p' && gain > 0) {
    idea = 'Tem um peão para capturar sem prejuízo.';
  } else if (m.captured) {
    idea = 'Vale pensar numa troca.';
  } else if (full <= 12 && (m.piece === 'n' || m.piece === 'b') && m.from[1] === back) {
    idea = 'Você ainda tem peça parada na fileira de trás. Traga mais uma para o jogo.';
  } else if (full <= 4 && m.piece === 'p') {
    idea = 'Um peão no centro abre caminho para as outras peças.';
  } else if (m.san.includes('+')) {
    idea = 'Um xeque pode ajudar aqui.';
  } else if (hits.length) {
    idea = `Dá para atacar ${art(hits[0].type)} do adversário.`;
  } else if (m.piece === 'p') {
    idea = 'Um avanço de peão melhora a sua posição. Procure o que ganha espaço ou expulsa uma peça.';
  } else if (m.piece === 'r') {
    idea = 'Uma das suas torres pode ir para uma coluna melhor.';
  } else if (m.piece === 'k') {
    idea = full > 25
      ? 'Com poucas peças, o rei também joga. Traga ele para perto da ação.'
      : 'O seu rei pode ficar mais seguro.';
  } else {
    idea = `Nada urgente. Procure uma casa melhor para ${m.piece === 'q' ? 'a dama' : 'as peças leves'}.`;
  }
  return {
    m,
    levels: [idea, `Olhe para ${art(m.piece)} de ${m.from}.`, `Eu jogaria ${pt(m)}.`],
    arrow: m.from + m.to
  };
}

function init(core) {
  K = core;
  devolve();
  faces(K.BRASA);
  face($('coPic'), 'calm');
  $('learn').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.u) {
      S.open = S.open === b.dataset.u || (!S.open && b.getAttribute('aria-expanded') === 'true')
        ? '-'
        : b.dataset.u;
      save();
      drawLearn();
      const n = document.querySelector(`[data-u="${b.dataset.u}"]`);
      n.focus({ preventScroll: true });
      n.scrollIntoView({ block: 'nearest' });
    } else if (b.dataset.t) {
      test(b.dataset.t);
    } else if (b.id === 'lnGo' && !b.dataset.l) {
      const t = PZ.S.day;
      today(!!(t && t.d === PZ.day() && t.done));
    } else if (b.dataset.l) {
      if (b.getAttribute('aria-disabled')) {
        const sp = b.querySelector('.dim');
        sp.textContent = 'Termine a anterior ou faça a prova';
        return;
      }
      lesson(b.dataset.l);
    }
  });
  $('lnErr').onclick = again;
  $('today').onclick = () => {
    const t = PZ.S.day;
    today(!!(t && t.d === PZ.day() && t.done));
  };
  $('pzGo').onclick = () => puzzles();
  $('pzMy').onclick = () => puzzles('jogo');
  $('pzT').onclick = e => {
    const b = e.target.closest('[data-th]');
    if (b) puzzles(b.dataset.th);
  };
  $('lnCal').onclick = calibrate;
  for (const e of document.querySelectorAll('input[name=lnw],input[name=pzw]')) {
    e.onchange = () => {
      S.cam = e.value === 'c';
      save();
      if (!S.cam) K.camOff();
      const v = K.view();
      K.show(v);
      v === 'learn' ? drawLearn() : drawWhere();
      if (S.cam) {
        E.load();
        scrollTo(0, 0);
      }
    };
  }
  $('lnPlay').onclick = () => {
    const o = $('lnBox').hidden;
    $('lnBox').hidden = !o;
    $('lnPlay').setAttribute('aria-expanded', o);
    if (o) $('lnBox').scrollIntoView({ block: 'nearest' });
  };

  const coach = () => {
    $('lnRn').textContent = S.rate;
    $('lnRt').value = S.rate;
    for (const n of ['coach', 'col']) {
      const e = document.querySelector(`input[name=ln${n}][value="${S[n]}"]`);
      if (e) e.checked = true;
    }
    $('lnCd').textContent = {
      dicas: 'Antes de cada lance seu, eu digo o que vale olhar.',
      feedback: 'Depois do seu lance, eu digo se foi bom e por quê. Se for ruim, você pode voltar.',
      ambos: 'Dica antes do lance e comentário depois.',
      pedir: 'Fico quieto até você tocar em Dica.'
    }[S.coach];
  };

  $('lnRt').oninput = e => {
    S.rate = +e.target.value;
    save();
    coach();
  };
  for (const n of ['coach', 'col']) {
    for (const e of document.querySelectorAll(`input[name=ln${n}]`)) {
      e.onchange = () => {
        S[n] = e.value;
        save();
        coach();
      };
    }
  }
  coach();
  $('lnStart').onclick = () => {
    if (S.cam && !K.cam.on) {
      scrollTo(0, 0);
      return K.msg('Abra a câmera para jogar no tabuleiro, ou escolha "Na tela".', true);
    }
    K.train(
      {
        r: S.rate,
        c: other(S.col === 'r' ? 'wb'[Math.floor(Math.random() * 2)] : S.col),
        s: 'normal',
        m: S.coach
      }
    );
    camLost();
  };
  $('lsB').onclick = e => {
    const q = e.target.closest('[data-s]');
    if (q && s) tapBoard(q.dataset.s);
  };
  $('lsQ').onclick = e => {
    const b = e.target.closest('button');
    if (b && !b.disabled) answer(b);
  };
  root.Arrasta($('lsB'), { vez: () => run && s && !run.cam ? $('lsB').dataset.vez || '' : '', avisa: true });
  $('lsHint').onclick = hint;
  $('lsX').onclick = leave;
  $('lsBack').onclick = leave;
  $('lsGo').onclick = () => {
    if (!s) return;
    if (s.st.t === 'say' || s.done) return next();
    if (s.reset) {
      const e = s.errs;
      const k = run.steps[run.i];
      enter();
      s.errs = e;
      return void k;
    }
    retry();
  };
  // quem montou garante: o leitor aprende com isso
  $('lsScr').onclick = () => {
    if (!s || run.phase !== 'setup') return;
    const tr = K.cam.tr;
    const img = K.grab();
    if (!img) return;
    const y = run.eye;
    if (y && y.r) E.learn(y.r.o, V.placement(s.fen));
    tr.ref ? tr.place(s.fen) : tr.first(img, s.fen);
    placed();
  };
  $('lsNext').onclick = e => lesson(e.target.dataset.l, run && run.meta.from);
  $('lsAgain').onclick = () => {
    const m = run.meta;
    m.kind === 'day' ? today(true) : m.kind === 'test' ? test(m.u.id) : lesson(m.l.id, m.from);
  };
  $('lsSay').onclick = () => {
    S.narr = !S.narr;
    save();
    sayBtn();
    if (S.narr && s) {
      tell($('lsT').textContent);
    } else {
      SD.hush();
    }
  };

  const sayBtn = () => {
    $('lsSay').setAttribute('aria-pressed', S.narr);
    $('lsSay').textContent = S.narr ? 'Voz ligada' : 'Ouvir';
  };

  sayBtn();
  $('lsCam').onclick = () => {
    held = run;
    s = null;
    run = null;
    calib = false;
    K.unlock();
    const v = held.meta.from === 'puz' ? 'puz' : 'learn';
    K.show(v);
    v === 'learn' ? drawLearn() : drawWhere();
    scrollTo(0, 0);
  };
}

function entry(v) {
  // linha do treino de hoje, na aba Jogar e na de puzzles
  $('today').hidden = !(v === 'setup' || v === 'puz');
  if ($('today').hidden) return;
  const o = PZ.daily();
  const T = PZ.TH[o.t];
  const art_ = PZ.TH_ART[o.t];
  const n = o.k.length;
  $('tdPic').className = 'til' + (art_[0] === 'b' ? '' : ' dk');
  $('tdPic').style.backgroundImage = K.pic(art_).slice(0);
  $('tdT').textContent = o.done ? 'Treino de hoje feito' : 'Treino de hoje';
  $('tdS').textContent = o.done ? 'Toque para fazer mais um' : `${T[0]}, ${n} puzzles`;
  $('tdN').textContent = o.done ? '' : '+20';
}

// resumo do progresso para o notebook
const info = () => {
  const P = root.Puz;
  const Q = P.S;
  const nx = nextLesson();
  const td = Q.day;
  const hoje = td && td.d === P.day() && td.done;
  return {
    xp: S.xp,
    dias: streak(),
    jogou: S.days.slice(-120),
    licoes: Object.keys(S.done).length,
    total: LS.all.length,
    estrelas: Object.values(S.done).reduce((a, b) => a + b, 0),
    erros: S.wrong.length,
    proxima: nx ? { n: nx.n, u: nx.unit.n } : null,
    unidades: LS.units.map(
      u => ({
        n: u.n,
        i: u.icon,
        sobre: u.about,
        feitas: u.lessons.filter(l => S.done[l.id]).length,
        total: u.lessons.length,
        estrelas: u.lessons.reduce((a, l) => a + (S.done[l.id] || 0), 0),
        prova: !!S.tests[u.id]
      })
    ),
    puzzles: {
      r: Q.r,
      n: Q.n,
      ok: Q.ok,
      seguidos: Q.run,
      hist: Q.hist,
      hoje: !!hoje,
      tema: td && td.t && P.TH[td.t] ? P.TH[td.t][0] : '',
      temas: Object.entries(P.TH).filter(([k]) => Q.th[k]).map(([k, t]) => [t[0], ...Q.th[k], P.TH_ART[k]]),
      suas: Q.made.filter(p => p.g).length
    }
  };
};

/* para a troca com o outro aparelho: o que se junta, e como entra o resultado. O resto de S (câmera, voz, mentor) é escolha de cada um */
const JUNTA = ['done', 'tests', 'xp', 'px', 'days', 'wrong', 'wl'];
const dados = () => Object.fromEntries(JUNTA.filter(k => S[k] !== undefined).map(k => [k, S[k]]));

function recebe(d) {
  for (const k of JUNTA) {
    if (d[k] !== undefined) S[k] = d[k];
  }
  devolve();
  save();
}

root.Learn = {
  dados,
  recebe,
  faces: () => Object.entries(FACE).map(([k, v]) => ['f:' + k, v]),
  info,
  auto,
  init,
  frame,
  tip,
  spoken,
  tell,
  face,
  draw: drawLearn,
  where: drawWhere,
  leave,
  entry,
  camLost,
  S,
  get cam() { return S.cam; },
  get run() { return run; },
  get mid() {
    return !!(run && s && run.meta.kind !== 'puz' && (run.i > 0 || s.k || s.errs));
  },
  get from() { return run ? run.meta.from : ''; },
  get step() { return s; },
  get calib() { return calib; },
  lesson,
  test,
  puzzles,
  today
};
