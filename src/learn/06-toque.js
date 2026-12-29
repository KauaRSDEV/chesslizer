/* ---------- toque na tela ---------- */
function tapBoard(q) {
  const st = s.st;
  if (s.done) return;
  if (st.t === 'tap') {
    if (s.found.includes(q)) return;
    if (s.want.includes(q)) {
      s.found.push(q);
      s.mark = null;
      s.out = [];
      const n = s.want.length - s.found.length;
      if (!n) return good(st.why);
      bar(`${n === 1 ? 'Falta' : 'Faltam'} ${n}.`);
      draw();
    } else if (q !== st.sq) {
      s.errs++;
      s.out = [q];
      draw();
      SD.notify('no', '');
      bar(Array.isArray(st.sq) ? 'Não é essa.' : `Dali não se chega a ${q}.`, 'not');
      face($('lsPic'), 'hmm');
    }
    return;
  }
  if (!s.act || s.lock) return;
  if (run.reply) {
    const m = run.reply;
    if (s.sel === m.from && q === m.to) {
      run.reply = null;
      s.sel = null;
      put(m);
      run.phase = 'setup';
      run.then = () => replied(m);
      askSetup();
      return;
    }
    s.sel = q === m.from ? q : null;
    return draw();
  }
  if (run.phase && run.phase !== 'act') return;
  const p = new Chess(s.fen).get(q);
  const mv = s.sel && legal(s.fen).find(m => m.from === s.sel && m.to === q);
  if (mv) {
    const was = run.phase;
    if (was) run.phase = '';
    const ok = attempt(mv.from + mv.to);
    if (was && !s.done && s.act && ok) {
      run.phase = 'setup';
      run.then = null;
      askSetup();
    } else if (was && !s.done) run.phase = was === 'act' ? 'act' : was;
    return;
  }
  if (s.sel && s.sel !== q && !(p && p.color === s.me)) {
    s.sel = null;
    SD.evento('bad');
    bar('Essa peça não pode ir para lá.', 'not');
    return draw();
  }
  s.sel = p && p.color === s.me && s.sel !== q ? q : null;
  draw();
}

function answer(b) {
  if (s.done) return;
  if (b.dataset.q === '0') {
    b.classList.add('yes');
    for (const x of $('lsQ').children) x.disabled = true;
    b.disabled = false;
    good(s.st.why);
  } else {
    b.disabled = true;
    b.classList.add('not');
    s.errs++;
    SD.notify('no', '');
    face($('lsPic'), 'hmm');
    bar('Não é essa. Tente outra.', 'not');
    if (S.narr) tell('Não é essa.');
  }
}
