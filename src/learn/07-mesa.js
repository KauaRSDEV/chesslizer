/* ---------- tabuleiro de verdade ---------- */
function askSetup() {
  run.bad = null;
  run.eye = null;
  run.okT = 0;
  $('lsScr').hidden = false;
  bar('Monte esta posição no tabuleiro.');
  if (run.phys !== s.fen.split(' ')[0]) SD.notify('tip', 'Monte esta posição no tabuleiro');
}

function placed() {
  // a câmera confirmou a posição na mesa
  run.phase = 'act';
  run.phys = s.fen.split(' ')[0];
  $('lsScr').hidden = true;
  s.mark = null;
  draw();
  SD.notify('ok', '');
  const f = run.then;
  run.then = null;
  if (f) {
    f();
  } else if (s.st.t === 'line') {
    line();
  } else if (s.st.t === 'path') {
    bar(`Lance ${s.n + 1} de ${s.st.max}.`);
  } else {
    bar('Pode jogar.');
  }
}

const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];

// pede uma leitura das peças; enquanto o tabuleiro está parado, renova a cada segundo e pouco
function peek(img, t, tr) {
  const y = run.eye;
  const r = run;
  if (E.state === 'dead') return null;
  if (y && y.t0 === tr.t0 && (y.busy || t - y.t < 1300)) return y.r ? y : null;
  const n = run.eye = {
    t0: tr.t0,
    t,
    busy: true,
    r: y && y.t0 === tr.t0 ? y.r : null,
    n: y && y.t0 === tr.t0 ? y.n : 0
  };
  E.read(img, tr.corners)
    .then(
      o => {
        n.r = o;
        n.busy = false;
        n.n++;
        n.t = performance.now();
      },
      () => { n.busy = false; }
    )
    .then(() => {
      if (run === r && !E.ready) run.eye = null;
    });
  return n.r ? n : null;
}

const seen = (m, pl) => {
  const s = m.bad[0];
  const w = pl[s];
  return `${m.bad.length > 1 ? `Veja ${list(m.bad.map(V.sq))}. ` : ''}Em ${V.sq(s)} ${m.see[s] ? 'eu vejo ' + E.name(m.see[s]) : 'não vejo peça'}, e ${w ? 'o certo é ' + E.name(w) : 'a casa fica vazia'}.${m.bad.length < 3 ? ' Se já está igual, toque em Já montei.' : ''}`;
};

function wrongs(m, pl) {
  const k = m.bad.join();
  if (k === run.bad || run.phase !== 'setup') return;
  run.bad = k;
  const many = m.bad.length > 12;
  s.mark = many ? null : m.bad.map(V.sq);
  draw();
  bar(many ? 'Monte esta posição no tabuleiro.' : seen(m, pl));
}

// primeira posição desta sessão: as cores ainda não foram aprendidas, então quem confere é só o leitor de
// peças
function meet(img, t, tr) {
  if (tr.quiet(img, t)) {
    if (!tr.t0) run.eye = null;
    return;
  }
  const y = peek(img, t, tr);
  if (!y || y.used === y.n) return;
  y.used = y.n;
  const pl = V.placement(s.fen);
  const m = E.match(y.r.P, pl);
  if (m.bad.length > 5) {
    const b = E.match(E.turned(y.r.P), pl);
    if (b.bad.length < 2 && b.soft.length < 8) {
      K.cam.corners = [2, 3, 0, 1].map(i => K.cam.corners[i]);
      run.eye = null;
      tr.last = null;
      return bar('Virei a grade: as brancas estão do outro lado.');
    }
  }
  if (m.bad.length > 5 && y.n > 1 && run.tried !== s.id + tr.t0) {
    // muitas casas erradas com o número certo de peças: pode ser a grade uma casa para o lado
    const n = E.decode(y.r.P).place.filter(Boolean).length;
    if (Math.abs(n - pl.filter(Boolean).length) < 4) {
      run.tried = s.id + tr.t0;
      const r = run;
      const id = s.id;
      bar('Conferindo a grade…');
      E.grid(img, tr.corners, pl, V).then(
        g => {
          if (run === r && s && s.id === id && g && g.ok >= 54 && !tr.ref) {
            K.cam.corners = g.corners;
            run.eye = null;
            tr.last = null;
            run.bad = null;
            bar('Ajustei a grade pelas peças.');
          } else if (run === r) run.bad = null;
        },
        () => {}
      );
      return;
    }
  }
  if (m.bad.length) return wrongs(m, pl);
  if (m.soft.length > 10 || (m.soft.length && y.n < 2)) return;
  tr.first(img, s.fen, m.soft.map(V.sq));
  E.learn(y.r.o, pl, m.soft);
  placed();
}

function check(img, t, tr) {
  // cores (rápido, casa a casa) e depois o tipo de cada peça
  const e = tr.look(img, t, s.fen);
  if (e.type !== 'look') {
    run.okT = 0;
    return;
  }
  run.look = e;
  const pl = V.placement(s.fen);
  const set = run.phase === 'setup';
  const y = set || e.bad.length ? peek(img, t, tr) : null;
  const m = y && E.match(y.r.P, pl);
  const sure = m && !m.bad.length && m.soft.length < 5 && y.n > 1;
  if (!e.bad.length || sure) {
    if (!run.okT) run.okT = t;
    if (t - run.okT < (e.weak && set ? 2000 : e.soft.length ? 900 : 350)) return;
    if (set && E.state !== 'dead') {
      if (!m) return;
      if (m.bad.length) {
        run.okT = 0;
        return wrongs(m, pl);
      }
      if (y.n < 2 && m.soft.length > 4) return;
      E.learn(y.r.o, pl, m.soft);
    }
    run.okT = 0;
    if (run.phase === 'restore' && run.judging) return;
    tr.place(s.fen, e.bad.length ? e.bad.concat(e.soft) : e.soft);
    if (set) return placed();
    run.phase = 'act';
    s.lock = false;
    s.out = [];
    s.hit = null;
    s.arrows = null;
    s.ac = null;
    draw();
    $('lsFb').innerHTML = $('lsFb').innerHTML.replace(' Volte a peça.', ' Tente de novo.');
    return;
  }
  run.okT = 0;
  if (!set) return;
  if (m && m.bad.length) return wrongs(m, pl);
  if (E.state !== 'dead' && !m) return;
  const k = e.bad.join();
  if (k !== run.bad) {
    run.bad = k;
    s.mark = e.bad.length > 12 ? null : e.bad;
    draw();
    bar(
      e.bad.length > 12
        ? 'Monte esta posição no tabuleiro.'
        : `Falta acertar ${list(e.bad)}.${e.bad.length < 3 ? ' Se já está igual, toque em Já montei.' : ''}`
    );
  }
}

// lance que as cores não resolveram: compara a forma das peças
function second(img, t, tr, op) {
  const y = peek(img, t, tr);
  if (!y) return E.state !== 'dead';
  const c = E.choose(y.r.P, tr.hypotheses().filter(h => h.kind === 'move' || h.kind === 'none'));
  if (
    !c ||
    c.h.kind !== 'move' ||
    c.margin < 4 ||
    c.own < (op && op.length === 1 && op[0].moves[0] === c.h.moves[0] ? -9 : -3)
  ) {
    return false;
  }
  return c.h.moves[0];
}
