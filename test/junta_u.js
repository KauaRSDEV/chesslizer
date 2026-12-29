// node test/junta_u.js: a junção dos dois progressos não perde nada, não conta em dobro e dá o mesmo
// resultado em qualquer ordem
const J = require('../src/junta.js');
let ruim = 0;
let sem = +process.argv[2] || 7;
const R = () => (sem = (sem * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const I = n => Math.floor(R() * n);

const ok = (n, v, x = '') => {
  if (!v) {
    ruim++;
    console.log('FALHA', n, x);
  }
};

let T = 1735000000000;
const agora = () => T += 1000 + I(1e6);
const novo = id => ({
  id,
  mentor: { done: {}, tests: {}, xp: 0, days: [], wrong: [], cam: id === 'cel' },
  puzzles: (S => ({ ...S, b: J.inicio(S), l: [] }))(
    { r: 800, n: 0, ok: 0, run: 0, seen: [], hist: [], th: {}, made: [], day: null }
  ),
  partidas: [],
  fora: {},
  mesa: null
});
const passos = ['a#0', 'a#1', 'b#0', 'c#3'];
const TM = ['mate', 'garfo', 'final'];

function vive(A, real) {
  // um pouco de uso; real: o que de fato aconteceu, somando os aparelhos
  const S = A.mentor;
  const P = A.puzzles;
  const k = I(7);
  const t = agora();
  if (k === 0) {
    const l = 'abc'[I(3)];
    const e = 1 + I(3);
    S.done[l] = Math.max(e, S.done[l] || 0);
    S.xp += 10;
    real.xp += 10;
    real.done[l] = Math.max(e, real.done[l] || 0);
    const d = `2026-${1 + I(12)}-${1 + I(28)}`;
    if (!S.days.includes(d)) S.days.push(d);
    real.days.add(d);
  }
  if (k === 1) {
    const p = passos[I(4)];
    const i = S.wrong.indexOf(p);
    i < 0 ? S.wrong.push(p) : S.wrong.splice(i, 1);
    real.err[p] = i < 0;
    J.erros(S, t);
  }
  if (k === 2 || k === 3) {
    const id = 'p' + t;
    const nota = [0, .5, 1][I(3)];
    const pr = 500 + I(1500);
    const th = [TM[I(3)]];
    const nova = !P.seen.includes(id);
    P.seen.push(id);
    P.l.push([t, pr, nota, +nova, th]);
    J.encolhe(P);
    Object.assign(P, J.refaz(P.b, P.l));
    real.n++;
    real.ok += nota === 1;
    real.log.push([t, pr, nota, 1, th]);
  }
  if (k === 4) {
    const g = 'g' + t.toString(36);
    A.partidas.unshift({ g, em: t, ci: t, mt: t, m: ['e2e4', 'e7e5'], n: { w: 'A', b: 'B' }, r: '*' });
    real.g.add(g);
  }
  if (k === 5 && A.partidas.length) {
    const p = A.partidas[I(A.partidas.length)];
    if (R() < .3) {
      A.partidas = A.partidas.filter(x => x !== p);
      A.fora[p.g] = t;
      real.g.delete(p.g);
    } else {
      A.partidas = A.partidas.map(x => x === p ? { ...p, r: '1-0', mt: t } : x);
      real.r[p.g] = '1-0';
    }
  }
  if (k === 6) {
    A.mesa = { g: 'm' + t, m: ['e2e4'], em: t };
    real.mesa = t;
  }
}

const troca = (A, B) => {
  const a = J.tudo(A, B);
  const b = J.tudo(B, A);
  for (const [X, m] of [[A, a], [B, b]]) {
    Object.assign(X, { ...m, mentor: { ...X.mentor, ...m.mentor } });
  }
};

const vista = A => {
  const { px, cam, ...m } = A.mentor;
  return {
    m,
    P: J.parcelas(A.mentor, A.id),
    p: { ...A.puzzles, seen: [...A.puzzles.seen].sort(), made: 0 },
    g: A.partidas,
    f: A.fora,
    mesa: A.mesa
  };
};

for (let v = 0; v < 300; v++) {
  const A = novo('cel');
  const B = novo('pc');
  const real = {
    xp: 0,
    done: {},
    days: new Set(),
    err: {},
    n: 0,
    ok: 0,
    log: [],
    g: new Set(),
    r: {},
    mesa: null
  };
  for (let i = 0; i < 4 + I(8); i++) {
    for (let j = I(25); j > 0; j--) vive(A, real);
    for (let j = I(25); j > 0; j--) vive(B, real);
    troca(A, B);
    ok('os dois ficam iguais', J.igual(vista(A), vista(B)), v);
    const x = J.tudo(A, B);
    ok(
      'juntar de novo não muda nada',
      J.igual(
        { ...x, mentor: { ...A.mentor, ...x.mentor } },
        { mentor: A.mentor, puzzles: A.puzzles, partidas: A.partidas, fora: A.fora, mesa: A.mesa }
      ),
      v
    );
  }
  ok(
    'pontos',
    A.mentor.xp === real.xp && B.mentor.xp === real.xp,
    `${A.mentor.xp} ${B.mentor.xp} ${real.xp}`
  );
  ok('estrelas', J.igual(A.mentor.done, real.done));
  ok('dias', A.mentor.days.length === real.days.size);
  ok('a câmera continua sendo escolha de cada um', A.mentor.cam === true && B.mentor.cam === false);
  ok(
    'lista de erros',
    J.igual([...A.mentor.wrong].sort(), Object.keys(real.err).filter(k => real.err[k]).sort()),
    JSON.stringify([A.mentor.wrong, real.err])
  );
  ok('puzzles feitos', A.puzzles.n === real.n && A.puzzles.ok === real.ok, `${A.puzzles.n} ${real.n}`);
  const unico = J.refaz(novo('x').puzzles.b, real.log.sort((a, b) => a[0] - b[0]));
  ok(
    'rating igual ao de quem fez tudo num aparelho só',
    A.puzzles.r === unico.r,
    `${A.puzzles.r} ${unico.r}`
  );
  ok(
    'partidas',
    A.partidas.length === real.g.size &&
    A.partidas.every(p => real.g.has(p.g) && (!real.r[p.g] || p.r === real.r[p.g])),
    `${A.partidas.length} ${real.g.size}`
  );
  ok('partida pela metade', (A.mesa ? A.mesa.em : null) === real.mesa);
}
{
  // celular que já vinha sendo usado antes de existir a troca, com um computador que já tem alguns puzzles
  const A = novo('cel');
  const B = novo('pc');
  A.mentor = { done: { a: 2 }, tests: {}, xp: 850, days: ['2026-12-27'], wrong: ['a#1'], cam: false };
  J.erros(A.mentor, agora());
  A.puzzles = {
    r: 1240,
    n: 300,
    ok: 200,
    run: 3,
    seen: ['x'],
    hist: [1200, 1240],
    th: { mate: [5, 9] },
    made: [],
    day: null
  };
  A.puzzles.b = J.inicio(A.puzzles, agora());
  A.puzzles.l = [];
  B.puzzles.l = [[agora(), 700, 1, 1, ['mate']], [agora(), 720, 1, 1, ['mate']]];
  Object.assign(B.puzzles, J.refaz(B.puzzles.b, B.puzzles.l));
  B.mentor.xp = 10;
  troca(A, B);
  ok(
    'rating de quem já jogava não pula',
    Math.abs(B.puzzles.r - 1240) < 10 && B.puzzles.n === 302,
    B.puzzles.r
  );
  ok('pontos do celular chegam', B.mentor.xp === 860 && A.mentor.xp === 860 && B.mentor.wrong.length === 1);
  const c = { ...novo('novo'), mentor: J.adota(A.mentor, 'novo', 'cel') };
  ok('cópia restaurada mantém o total', c.mentor.xp === 860);
  c.mentor.xp += 5;
  const x = J.tudo(B, { ...A, ...c, id: 'novo' });
  ok('e não conta em dobro', x.mentor.xp === 865, x.mentor.xp);
}
{
  // apagar e trazer de volta
  const A = novo('cel');
  const B = novo('pc');
  const t = agora();
  A.partidas = [{ g: 'z', em: 5, ci: t, mt: t, m: ['a', 'b'] }];
  troca(A, B);
  B.partidas = [];
  B.fora.z = agora();
  A.partidas[0].mt = agora();
  troca(A, B);
  ok('apagada sai dos dois, mesmo mexida depois', !A.partidas.length && !B.partidas.length);
  A.partidas = [{ g: 'z', em: 5, ci: agora(), mt: T, m: ['a', 'b'] }];
  troca(B, A);
  ok('importada de novo, volta nos dois', A.partidas.length === 1 && B.partidas.length === 1);
}
{
  const S = novo('a').puzzles;
  for (let i = 0; i < 4000; i++) {
    S.l.push([agora(), 900, i % 2, 1, []]);
    J.encolhe(S);
  }
  ok('a lista de puzzles não cresce sem fim', S.l.length <= 1500 && J.refaz(S.b, S.l).n === 4000);
}
console.log(ruim ? ruim + ' falhas' : 'junção ok: 300 histórias sorteadas');
process.exit(ruim ? 1 : 0);
