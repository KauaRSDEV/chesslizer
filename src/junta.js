/* Junta o progresso de dois aparelhos que foram usados separados. As duas pontas fazem a mesma conta com os mesmos dados e
   chegam ao mesmo resultado, em qualquer ordem e quantas vezes for: nada some e nada conta duas vezes.
     lições   fica a maior quantidade de estrelas; provas e dias de treino se somam
     pontos   cada aparelho tem a sua parcela (S.px guarda as dos outros), e o total é a soma
     erros    vale o que aconteceu por último em cada passo: entrou na lista ou saiu dela
     puzzles  um ponto de partida e a lista do que foi resolvido depois; o rating é refeito na ordem em que tudo aconteceu
     partidas pelo código de cada uma; a que foi apagada num aparelho sai do outro também */
(function (root) {
  const TETO = 1500;
  const FICA = 900;
  const ord = o =>
    o && typeof o === 'object'
      ? Array.isArray(o)
        ? o.map(ord)
        : Object.fromEntries(Object.keys(o).sort().filter(k => o[k] !== undefined).map(k => [k, ord(o[k])]))
      : o;
  const txt = o => JSON.stringify(ord(o)) || '';
  const igual = (a, b) => txt(a) === txt(b);
  const soma = o => Object.values(o).reduce((a, b) => a + b, 0);

  const maior = (a = {}, b = {}) => {
    const o = { ...a };
    for (const k in b) {
      if (!(o[k] >= b[k])) o[k] = b[k];
    }
    return o;
  };

  const quem = (a, b) => txt(a) >= txt(b) ? a : b;

  const dia = d => {
    const [a, m, x] = String(d).split('-').map(Number);
    return a * 400 + m * 32 + x;
  };

  /* ---------- lições ---------- */
  const parcelas = (S, id) => {
    const o = { ...(S.px || {}) };
    delete o[id];
    o[id] = Math.max(0, (S.xp || 0) - soma(o));
    return o;
  };

  const separa = (P, id) => {
    const px = { ...P };
    delete px[id];
    return { xp: soma(P), px };
  };

  function erros(S, agora = Date.now()) {
    // chamado antes de guardar: anota quando cada passo entrou na lista de erros ou saiu dela
    const l = S.wl || (S.wl = {});
    const tem = new Set(S.wrong);
    S.wrong.forEach((k, i) => {
      if (!(l[k] > 0)) l[k] = Math.max(agora + i, Math.abs(l[k] || 0) + 1);
    });
    for (const k in l) {
      if (l[k] > 0 && !tem.has(k)) l[k] = -Math.max(agora, l[k] + 1);
    }
  }

  function licoes(a, b, id, de) {
    // a: o deste aparelho, b: o que chegou; id e de: os aparelhos
    const wl = { ...(a.wl || {}) };
    for (const k in b.wl || {}) {
      if (
        !wl[k] ||
        Math.abs(b.wl[k]) > Math.abs(wl[k]) ||
        (Math.abs(b.wl[k]) === Math.abs(wl[k]) && b.wl[k] < wl[k])
      ) {
        wl[k] = b.wl[k];
      }
    }
    return {
      done: maior(a.done, b.done),
      tests: { ...a.tests, ...b.tests },
      days: [...new Set([...(a.days || []), ...(b.days || [])])].sort((x, y) => dia(x) - dia(y)).slice(-400),
      ...separa(maior(parcelas(a, id), parcelas(b, de)), id),
      wl,
      wrong: Object.keys(wl).filter(k => wl[k] > 0).sort((x, y) => wl[x] - wl[y] || (x < y ? -1 : 1))
    };
  }

  /* ---------- puzzles ---------- */
  const passo = (r, n, p, nota) => {
    const e = 1 / (1 + Math.pow(10, (p - r) / 400));
    const k = n < 12 ? 72 : n < 40 ? 40 : 24;
    let d = Math.round(k * (nota - e));
    if (nota === 1 && d < 2) d = 2;
    return Math.max(300, Math.min(3000, r + d));
  };

  // o que já havia antes de existir a lista
  const inicio = (S, agora = Date.now()) => ({
    r: S.r,
    n: S.n,
    ok: S.ok,
    run: S.run,
    h: S.hist.slice(-60),
    th: JSON.parse(JSON.stringify(S.th)),
    t: S.n ? agora : 0
  });

  function refaz(b, l) {
    // l: [quando, rating do puzzle, nota, 1 se foi a primeira vez, temas]
    const o = { r: b.r, n: b.n, ok: b.ok, run: b.run, hist: [...b.h], th: JSON.parse(JSON.stringify(b.th)) };
    for (const [, p, nota, nova, t] of l) {
      o.n++;
      if (nota === 1) {
        o.ok++;
        o.run++;
      } else {
        o.run = 0;
      }
      if (nova) o.r = passo(o.r, o.n, p, nota);
      for (const k of t) {
        const a = o.th[k] || (o.th[k] = [0, 0]);
        a[1]++;
        if (nota === 1) a[0]++;
      }
      o.hist.push(o.r);
    }
    o.hist = o.hist.slice(-60);
    return o;
  }

  function encolhe(S) {
    // lista comprida: as mais antigas entram no ponto de partida
    if (S.l.length <= TETO) return;
    const v = S.l.slice(0, S.l.length - FICA);
    const o = refaz(S.b, v);
    S.b = { r: o.r, n: o.n, ok: o.ok, run: o.run, h: o.hist, th: o.th, t: v[v.length - 1][0] };
    S.l = S.l.slice(-FICA);
  }

  function puzzles(a, b) {
    const A = a.b || inicio(a);
    const B = b.b || inicio(b);
    const base = A.t !== B.t ? (A.t > B.t ? A : B) : A.n !== B.n ? (A.n > B.n ? A : B) : quem(A, B);
    const m = new Map();
    for (const x of [...(a.l || []), ...(b.l || [])]) {
      if (x[0] > base.t) {
        const k = x[0] + '|' + x[1];
        const y = m.get(k);
        m.set(k, y ? quem(x, y) : x);
      }
    }
    const l = [...m.values()].sort((x, y) => x[0] - y[0] || x[1] - y[1]);
    const seen = [...new Set([...(a.seen || []), ...(b.seen || [])])].slice(-40000);
    const vi = new Set(seen);
    const M = new Map();
    for (const p of [...(a.made || []), ...(b.made || [])]) {
      const y = M.get(p.id);
      M.set(p.id, y ? quem(p, y) : p);
    }
    const D = [a.day, b.day].filter(Boolean);
    const hoje = D.length < 2 ? D[0] || null
      : dia(D[0].d) !== dia(D[1].d) ? (dia(D[0].d) > dia(D[1].d) ? D[0] : D[1])
      : !D[0].done !== !D[1].done ? (D[0].done ? D[0] : D[1])
      : quem(D[0], D[1]);
    const S = {
      b: base,
      l,
      seen,
      made: [...M.values()].filter(p => !vi.has(p.id) || p.g).slice(-400),
      day: hoje
    };
    encolhe(S);
    return { ...S, ...refaz(S.b, S.l) };
  }

  /* ---------- partidas ---------- */
  function partidas(a, b, foraA = {}, foraB = {}, max = 300) {
    // fora: { código: quando foi apagada }; ci: quando entrou na lista, mt: última mudança
    const fora = maior(foraA, foraB);
    const m = new Map();
    const q = p => p.mt || p.em || 0;
    const ci = p => p.ci || p.em || 0;
    for (const p of [...a, ...b]) {
      const y = m.get(p.g);
      m.set(
        p.g,
        !y ? p
          : ci(p) !== ci(y) ? (ci(p) > ci(y) ? p : y)
          : q(p) !== q(y) ? (q(p) > q(y) ? p : y)
          : quem(p, y)
      );
    }
    return {
      l: [...m.values()]
        .filter(p => !(fora[p.g] >= ci(p)))
        .sort((x, y) => y.em - x.em || (x.g < y.g ? -1 : 1))
        .slice(0, max),
      fora: Object.fromEntries(Object.entries(fora).sort((x, y) => y[1] - x[1]).slice(0, 500))
    };
  }

  // a partida que ficou pela metade
  const mesa = (a, b, fora = {}) => {
    const v = [a, b].filter(x => x && x.m && x.m.length && !(x.g && fora[x.g] >= (x.em || 0)));
    return v.length < 2 ? v[0] || null
      : (v[0].em || 0) !== (v[1].em || 0) ? ((v[0].em || 0) > (v[1].em || 0) ? v[0] : v[1])
      : quem(v[0], v[1]);
  };

  /* tudo de uma vez. eu e vem: { id, mentor, puzzles, partidas, fora, mesa } */
  function tudo(eu, vem) {
    const p = partidas(eu.partidas || [], vem.partidas || [], eu.fora, vem.fora);
    return {
      mentor: licoes(eu.mentor, vem.mentor, eu.id, vem.id),
      puzzles: puzzles(eu.puzzles, vem.puzzles),
      partidas: p.l,
      fora: p.fora,
      mesa: mesa(eu.mesa, vem.mesa, p.fora)
    };
  }

  /* o conteúdo sem a ordem nem o aparelho que gravou: duas cópias com a mesma forma têm o mesmo progresso */
  const forma = d => {
    const m = d.mentor;
    const z = d.puzzles;
    const nome = (a, b) => a < b ? -1 : a > b ? 1 : 0;
    return txt(
      {
        m: [
          m.done || {},
          m.tests || {},
          [...new Set(m.days || [])].sort((x, y) => dia(x) - dia(y)).slice(-400),
          Object.fromEntries(Object.entries(parcelas(m, d.id)).filter(x => x[1])),
          m.wl || {}
        ],
        z: [
          z.b || null,
          z.l || [],
          [...(z.seen || [])].sort(nome),
          [...(z.made || [])].sort((x, y) => nome(x.id, y.id)),
          z.day || null
        ],
        p: [...d.partidas].sort((x, y) => nome(x.g, y.g)),
        f: d.fora || {},
        j: d.mesa || null
      }
    );
  };

  /* cópia restaurada: os pontos continuam sendo do aparelho que os ganhou, senão contariam duas vezes quando os dois se encontrassem */
  const adota = (S, id, de) => ({ ...S, ...separa(parcelas(S, de), id) });

  const api = {
    tudo,
    licoes,
    puzzles,
    partidas,
    mesa,
    erros,
    inicio,
    refaz,
    encolhe,
    passo,
    adota,
    forma,
    parcelas,
    igual,
    soma
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Junta = api;
  }
})(typeof self !== 'undefined' ? self : globalThis);
