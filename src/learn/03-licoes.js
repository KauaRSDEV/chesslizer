/* ---------- abrir lição, prova e revisão dos erros ---------- */
const key = (l, i) => l.id + '#' + i;
const touch = t => ['move', 'line', 'path', 'play'].includes(t);

function expand(l) {
  const o = [];
  l.steps.forEach((st, i) => {
    const k = key(l, i);
    if (st.t === 'line' && l.unit.id === 'aberturas') {
      o.push(
        { ...st, k, guided: true },
        {
          ...st,
          k,
          x: 'Agora sem as setas. Repita a linha de memória.',
          mem: true,
          nm: `${l.n}. Jogue a linha de memória.`
        }
      );
    } else {
      o.push({ ...st, k });
    }
  });
  return o;
}

const mix = a => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function start(steps, meta) {
  if (S.cam && !calib) {
    const v = K.view() === 'puz' ? 'puz' : 'learn';
    K.tab(v);
    scrollTo(0, 0);
    return K.msg(
      K.cam.on
        ? 'Espere um instante, ainda estou procurando o tabuleiro.'
        : 'Antes de começar, abra a câmera. Se preferir, escolha "Na tela".',
      true
    );
  }
  meta.from = meta.from || (K.view() === 'lesson' && run ? run.meta.from : K.view());
  run = { steps, meta, i: -1, errs: 0, custo: [], novos: new Set(), cam: S.cam && calib, phys: null };
  K.show('lesson');
  K.wake();
  K.loop();
  next();
}

const lesson = (id, from) => {
  const l = BYID[id];
  S.open = l.unit.id;
  save();
  start(expand(l), { kind: 'lesson', l, from });
};

function test(uid) {
  const u = LS.units.find(u => u.id === uid);
  const all = u.lessons
    .flatMap(expand)
    .filter(x => x.t !== 'say' && x.t !== 'play' && !x.guided)
    .map(x => x.mem ? { ...x, x: x.nm } : x);
  const hard = mix(all.filter(x => x.t !== 'quiz')).slice(0, 6);
  const qz = mix(all.filter(x => x.t === 'quiz')).slice(0, 8 - hard.length);
  start(mix([...hard, ...qz]), { kind: 'test', u });
}

function again() {
  const a = S.wrong
    .slice(0, 8)
    .map(k => {
      const [id, i] = k.split('#');
      const l = BYID[id];
      return l && l.steps[i]
        ? l.steps[i].t === 'line' && l.unit.id === 'aberturas'
          ? { ...l.steps[i], k, mem: true, x: `${l.n}. Jogue a linha de memória.` }
          : { ...l.steps[i], k }
        : null;
    })
    .filter(Boolean);
  if (a.length) start(a, { kind: 'again' });
}

/* ---------- puzzles e treino do dia ---------- */
const PZ = root.Puz;

function puzzles(th) {
  const next = () => {
    const p = PZ.pick(PZ.S.r + (Math.random() * 160 - 80), th, run ? run.last || [] : []);
    if (run) run.last = [...(run.last || []), p.id].slice(-20);
    return PZ.step(p);
  };

  run = null;
  start([next()], { kind: 'puz', th, more: next });
}

function today(extra) {
  const o = PZ.daily(extra);
  start(PZ.dailySteps(o), { kind: 'day', o });
}

function rating(d) {
  $('lsRt').innerHTML = `<b>${PZ.S.r}</b>${d ? `<span class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>` : PZ.S.run > 1 ? `${PZ.S.run} seguidos` : ''}`;
}

// conta o resultado do puzzle uma vez: no primeiro erro, ou no acerto
function score(v) {
  if (!s.st.puz || s.scored) return;
  s.scored = true;
  s.delta = PZ.result(s.st.puz, v);
  if (run.meta.kind === 'puz') rating(s.delta);
}
