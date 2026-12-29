/* ---------- o leitor de peças acompanha tudo: montar, voltar a peça, responder e jogar ---------- */
let eb = false, et = 0, ek = '', en = 0, es = 0;
const sg = new root.Segue.Segue(root.Chess);
let sgOn = '';

// olha o que mudou de cor nas casas
const follow = (y, t) => {
  if (sgOn !== s.fen) {
    sg.strict = true;
    sg.set(s.fen);
    sgOn = s.fen;
  }
  return sg.feed(y.P, t);
};

function eyes(img, t, tr) {
  if (!E.ready) return false;
  if (eb || t - et < 280) return true;
  eb = true;
  et = t;
  const r = run;
  const id = s.id;
  const ph = r.phase;
  const rp = r.reply;
  const f = s.fen;
  E.read(img, tr.corners).then(
    y => {
      eb = false;
      if (!y || run !== r || !s || s.id !== id || r.phase !== ph || r.reply !== rp || s.fen !== f) {
        ek = '';
        return;
      }
      try { see(y, img, t, tr); } catch (e) { console.error(e); }
    },
    () => { eb = false; }
  );
  return true;
}

function see(y, img, t, tr) {
  const hit = k => {
    if (k === ek) {
      en++;
    } else {
      ek = k;
      en = 1;
      es = t;
    }
    return en;
  };

  run.eye = { r: y };
  if (run.phase !== 'act') {
    const pl = V.placement(s.fen);
    const m = E.match(y.P, pl);
    const set = run.phase === 'setup';
    const back = !set && follow(y, t).type === 'none';
    if (back || (!m.bad.length && m.soft.length < 6)) {
      if (hit('ok') < 2 || (!set && run.judging)) return;
      ek = '';
      tr.ref ? tr.place(s.fen, m.soft.map(V.sq)) : tr.first(img, s.fen, m.soft.map(V.sq));
      if (set) {
        E.learn(y.o, pl, m.soft);
        sg.wipe();
        sgOn = '';
        follow(y, t);
        sg.begin(y.P);
        return placed();
      }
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
    if (hit('x' + m.bad) < 2 || !set) return;
    if (m.bad.length > 5) {
      const b = E.match(E.turned(y.P), pl);
      if (b.bad.length < 2 && b.soft.length < 8) {
        K.cam.corners = [2, 3, 0, 1].map(i => K.cam.corners[i]);
        ek = '';
        tr.last = null;
        return bar('Virei a grade: as brancas estão do outro lado.');
      }
      const n = E.decode(y.P).place.filter(Boolean).length;
      if (Math.abs(n - pl.filter(Boolean).length) < 4 && run.tried !== s.id + ek && t - es > 1500) {
        run.tried = s.id + ek;
        const r = run;
        const id = s.id;
        eb = true;
        bar('Conferindo a grade…');
        E.grid(img, tr.corners, pl, V).then(
          g => {
            eb = false;
            if (run !== r || !s || s.id !== id) return;
            run.bad = null;
            if (g && g.ok >= 56) {
              K.cam.corners = g.corners;
              tr.last = null;
              bar('Ajustei a grade pelas peças.');
            }
          },
          () => { eb = false; }
        );
        return;
      }
    }
    return void (m.bad.length && wrongs(m, pl));
  }
  if (tr.fen !== s.fen) tr.setPosition(s.fen);
  const e = follow(y, t);
  if (K.gone(sg.D.size > 9, t)) return void K.refind(s.fen);
  if (run.reply) {
    // já se sabe qual é o lance da resposta
    const m = run.reply;
    const u = m.from + m.to;
    if (e.type === 'move' && e.moves.length === 1 && e.moves[0].slice(0, 4) === u) {
      run.reply = null;
      run.warn = '';
      put(m);
      sgOn = '';
      tr.place(s.fen, []);
      run.phys = s.fen.split(' ')[0];
      replied(m);
      return;
    }
    const k = 'w' + (e.moves || e.from + e.to);
    if ((e.type === 'move' || e.type === 'illegal') && run.warn !== k) {
      run.warn = k;
      bar(`Não foi esse. Leve ${art(m.piece)} de ${m.from} para ${m.to}.`, 'not');
      SD.notify('no', '');
    }
    return;
  }
  if (e.type === 'none') {
    if (run.warn && hit('same') === 2) {
      run.warn = '';
      bar('Pode jogar.');
    }
    return;
  }
  ek = '';
  if (e.type === 'move' && e.moves.length === 1) {
    if (s.lock) return;
    if (attempt(e.moves[0])) {
      if (s.fen) {
        sgOn = '';
        tr.setPosition(s.fen);
        tr.accept();
        run.phys = s.fen.split(' ')[0];
      }
    }
    return;
  }
  if (s.lock) return;
  if (e.type === 'illegal') {
    const k = e.from + e.to;
    if (run.warn !== k) {
      run.warn = k;
      bar(
        `${art(e.piece.toLowerCase()).replace(/^./, c => c.toUpperCase())} não pode ir de ${e.from} para ${e.to}. Volte a peça.`,
        'not'
      );
      SD.notify('bad', 'Lance inválido');
    }
    return;
  }
  if (e.type === 'doubt' && run.warn !== 'ask') {
    run.warn = 'ask';
    bar('Não reconheci o lance. Toque nele aqui na tela.', 'not');
    SD.notify('ask', 'Não reconheci o lance');
  }
}

function frame(img, t) {
  if (!run || !s || !run.cam || !run.phase) return;
  const tr = K.cam.tr;
  if (!tr.last) tr.quiet(img, t);
  if (eyes(img, t, tr)) return;
  if (run.phase === 'setup' || run.phase === 'restore') {
    return tr.ref ? check(img, t, tr) : meet(img, t, tr);
  }
  if (run.reply) {
    // já se sabe qual é o lance: basta conferir se o tabuleiro ficou igual
    const m = run.reply;
    const e = tr.look(img, t, m.after);
    if (e.type !== 'look') {
      run.okT = 0;
      return;
    }
    if (!run.okT) run.okT = t;
    // a cor deixou dúvida: a forma das peças decide
    if (e.bad.length) {
      const y = peek(img, t, tr);
      const z = y && E.match(y.r.P, V.placement(m.after));
      if (z && !z.bad.length && z.soft.length < 4) {
        e.soft = e.soft.concat(e.bad);
        e.bad = [];
      } else if (!y && E.state !== 'dead') return;
    }
    if (e.bad.length) {
      const A = V.placement(s.fen);
      const B = V.placement(m.after);
      const out = e.bad.filter(q => {
        for (let i = 0; i < 64; i++) {
          if (V.sq(i) === q) return A[i] === B[i];
        }
      });
      const k = out.join();
      if (out.length && t - run.okT > 1500 && run.warn !== k) {
        run.warn = k;
        bar(`Não foi esse. Leve ${art(m.piece)} de ${m.from} para ${m.to}.`, 'not');
        SD.notify('no', '');
      }
      if (run.badK !== e.bad.join()) {
        run.badK = e.bad.join();
        run.okT = t;
      }
      return;
    }
    if (t - run.okT < (e.weak ? 900 : 350)) return;
    run.okT = 0;
    run.reply = null;
    run.warn = '';
    put(m);
    tr.place(s.fen, e.soft);
    run.phys = s.fen.split(' ')[0];
    replied(m);
    return;
  }
  let e = tr.update(img, t);
  if (e.type === 'ask' && !s.lock) {
    const u = second(img, t, tr, e.options);
    if (u === true) return;
    if (u) e = { type: 'move', moves: [u] };
  } else if (
    e.type === 'move' &&
    e.moves.length === 1 &&
    !s.lock &&
    E.ready &&
    E.steep(tr.corners, img.width, img.height)
  ) {
    const y = peek(img, t, tr);
    if (!y) return;
    e.moves = E.agree(y.r.P, tr.hypotheses().filter(h => h.kind === 'move' || h.kind === 'none'), e.moves);
  }
  if (e.type === 'move' && e.moves.length === 1) {
    const u = e.moves[0];
    if (s.lock) return;
    const ok = attempt(u);
    if (ok) {
      if (s.fen) {
        tr.setPosition(s.fen);
        tr.accept();
        run.phys = s.fen.split(' ')[0];
      }
    }
    return;
  }
  if (e.type === 'illegal') {
    const k = e.from + e.to;
    if (run.warn !== k) {
      run.warn = k;
      bar(
        `${art(e.piece.toLowerCase()).replace(/^./, c => c.toUpperCase())} não pode ir de ${e.from} para ${e.to}. Volte a peça.`,
        'not'
      );
      SD.notify('bad', 'Lance inválido');
    }
  } else if (e.type === 'ask' || e.type === 'lost') {
    if (run.warn !== e.type) {
      run.warn = e.type;
      bar(
        e.type === 'lost'
          ? 'Perdi o tabuleiro de vista. Confira a câmera ou toque o lance na tela.'
          : 'Não entendi o lance. Toque nele aqui na tela.',
        'not'
      );
      SD.notify('ask', 'Não entendi o lance');
    }
  } else if (e.type === 'none' && run.warn) {
    run.warn = '';
    bar(
      run.reply ? `Leve ${art(run.reply.piece)} de ${run.reply.from} para ${run.reply.to}.` : 'Pode jogar.'
    );
  }
}
