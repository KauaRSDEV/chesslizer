/* ---------- fim da lição ---------- */
/* lição sem nenhum passo na lista de erros fica com as 3 estrelas: quem refez o que errou recupera a que perdeu */
function devolve() {
  const l = LS.all.filter(
    l => S.done[l.id] && S.done[l.id] < 3 && !S.wrong.some(k => k.startsWith(l.id + '#'))
  );
  for (const x of l) S.done[x.id] = 3;
  if (l.length) save();
  return l;
}

const trecho = x => {
  const f = x.match(/^.*?[.?!…](?=\s|$)/);
  const t = f ? f[0] : x;
  return t.length > 70 ? t.slice(0, 67).replace(/\s+\S*$/, '') + '…' : t;
};

function mark() {
  const d = day(new Date());
  if (S.days.includes(d)) return false;
  S.days.push(d);
  S.days = S.days.slice(-400);
  return true;
}

function end() {
  const m = run.meta;
  const e = run.errs;
  const k = m.kind;
  const l = m.l;
  let st = 0, xp = 0, h, t, nx = null;
  s = null;
  SD.hush();
  $('lsMain').hidden = true;
  $('lsEnd').hidden = false;
  $('lsPg').style.transform = 'none';
  const first = k === 'lesson' && !S.done[l.id];
  const pass = e <= 2;
  if (k === 'lesson') {
    st = e === 0 ? 3 : e <= 2 ? 2 : 1;
    S.done[l.id] = Math.max(st, S.done[l.id] || 0);
    xp = (first ? 10 : 5) + (st === 3 ? 5 : 0);
    nx = nextLesson();
    if (nx) S.open = nx.unit.id;
    h = l.n;
    t = e === 0
      ? 'Sem nenhum erro.'
      : `${run.custo.slice(0, 3).map(c => `${c.erro ? 'Erro' : 'Mais de uma dica'} em “${trecho(c.x)}”`).join(' ')}${e > 3 ? ` E mais ${e - 3}.` : ''} ${S.done[l.id] === 3 ? 'As 3 estrelas que você já tinha continuam.' : `Acerte ${e === 1 ? 'esse passo' : 'esses passos'} em Rever meus erros e a lição fica com 3 estrelas.`}`;
  }
  if (k === 'test') {
    h = pass ? 'Passou na prova' : 'Ainda não';
    xp = pass ? 20 : 5;
    t = pass
      ? `A unidade ${m.u.n} está toda aberta.`
      : `Você errou ${e} de ${run.steps.length}. Para passar, no máximo 2.`;
    if (pass) {
      S.tests[m.u.id] = true;
      nx = nextLesson();
      if (nx) S.open = nx.unit.id;
    }
  }
  if (k === 'again') {
    const v = devolve();
    h = 'Revisão feita';
    xp = 5;
    t =
      (
        v.length
          ? `${v.length > 1 ? 'Ficaram' : 'Ficou'} com 3 estrelas: ${v.map(x => x.n).join(', ')}. `
          : ''
      ) +
      (
        S.wrong.length
          ? `Ainda ${S.wrong.length === 1 ? 'sobrou 1 passo' : `sobraram ${S.wrong.length} passos`} para rever.`
          : 'Não sobrou nenhum erro na lista.'
      );
  }
  if (k === 'day') {
    const n = run.steps.filter(x => x.puz).length;
    h = 'Treino feito';
    xp = 20 + (e === 0 ? 10 : 0);
    st = e === 0 ? 3 : e <= 2 ? 2 : 1;
    t = `${n - Math.min(n, e)} de ${n} sem erro. Seu rating de puzzles está em ${PZ.S.r}.`;
    if (!m.o.extra) {
      m.o.done = true;
      PZ.S.day = m.o;
      PZ.save();
    }
  }
  S.xp += xp;
  const newDay = mark();
  save();
  const n = streak();
  const ok = k !== 'test' || pass;
  face($('lsEPic'), ok ? 'happy' : 'hmm');
  $('lsEH').textContent = h;
  $('lsES').innerHTML = st ? stars(st) : '';
  $('lsET').textContent = t;
  $('lsEX').textContent = `+${xp} pontos${newDay && n > 1 ? `. ${n} dias seguidos` : ''}`;
  $('lsNext').hidden = !(nx && ok);
  if (nx) {
    $('lsNext').textContent = 'Próxima: ' + nx.n;
    $('lsNext').dataset.l = nx.id;
  }
  $('lsAgain').textContent = k === 'test' && !pass ? 'Tentar a prova de novo' : 'Refazer';
  $('lsAgain').hidden = k === 'again';
  if (k === 'day') {
    $('lsNext').hidden = true;
    $('lsAgain').textContent = 'Fazer mais um treino';
  }
  $('lsBack').textContent = run.meta.from === 'learn' ? 'Voltar à trilha' : 'Voltar';
  if (ok) SD.notify('ok', S.narr || run.cam ? h + '. ' + t : '');
  scrollTo(0, 0);
}

function leave() {
  const to = run && run.meta.from;
  run = s = null;
  SD.hush();
  root.Bot.cancel();
  if (to === 'puz' || to === 'setup') return K.tab(to);
  if (to === 'review') return K.show('review');
  K.tab('learn');
  const c = document.querySelector('.nd.cur');
  if (c) c.scrollIntoView({ block: 'center' });
}
