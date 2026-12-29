/* ---------- dicas, da mais vaga à seta ---------- */
function route(fen, st) {
  // menor caminho do exercício, para a dica
  const p0 = legal(fen).find(m => m.piece !== 'k');
  const seen = new Set();
  const q = [[fen, p0 && p0.from, null]];
  let g = 0;
  while (q.length && g++ < 4000) {
    const [f, sq, first] = q.shift();
    for (const m of legal(f).filter(m => m.from === sq)) {
      const nf = m.after.split(' ').map((x, i) => i === 1 ? m.color : i === 3 ? '-' : x).join(' ');
      const k = nf.split(' ')[0];
      if (seen.has(k)) continue;
      seen.add(k);
      if (st.goal === 'all' ? !k.includes('p') : m.to === st.goal) return first || m;
      q.push([nf, m.to, first || m]);
    }
  }
  return null;
}

async function target() {
  const st = s.st;
  if (st.t === 'move') {
    return legal(s.fen).find(m => st.ok === 'mate' ? m.san.endsWith('#') : strip(m) === st.ok[0]);
  }
  if (st.t === 'line') return new Chess(s.fen).move(s.line[s.k]);
  if (st.t === 'path') return route(s.fen, st);
  const id = s.id;
  const u = await root.Bot.stock(Chess, s.fen.replace(/\d+$/, x => Math.max(10, +x)), 3200);
  return s && s.id === id
    ? new Chess(s.fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })
    : null;
}

async function hint() {
  if (s.lock || s.done || run.reply) return;
  const st = s.st;

  const paga = () => {
    if (s.hint > 1) s.helped = true;
  };

  if (st.t === 'quiz') {
    s.hint++;
    const b = [...$('lsQ').children].find(b => b.dataset.q !== '0' && !b.disabled);
    if ($('lsQ').querySelectorAll('button:not(:disabled)').length > 2 && b) {
      b.disabled = true;
      paga();
      bar('Essa não é. Ficaram menos opções.');
    } else {
      bar('Restam duas. Olhe a posição outra vez.');
    }
    return;
  }
  if (st.t === 'tap') {
    s.hint++;
    const q = s.want.find(q => !s.found.includes(q));
    paga();
    s.mark = [q];
    draw();
    bar(`Olhe para ${q}.`);
    return;
  }
  s.hint++;
  if (s.hint === 1 && st.hint) {
    bar(esc(st.hint));
    if (run.cam || S.narr) tell(st.hint);
    return;
  }
  paga();
  if (s.hint === 1) s.hint = 2;
  if (st.t === 'play') bar('Pensando…');
  const m = await target();
  if (!m) return;
  const t = s.hint === 2
    ? `Olhe para ${art(m.piece)} de ${m.from}.`
    : `${pt(m)}: ${art(m.piece)} vai de ${m.from} para ${m.to}.`;
  s.mark = [m.from];
  if (s.hint > 2) {
    s.arrows = [m.from + m.to];
    s.ac = null;
  }
  draw();
  bar(esc(t));
  if (run.cam || S.narr) tell(t);
}
