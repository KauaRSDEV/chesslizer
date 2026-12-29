/* Histórico de partidas. Guarda os lances, o resultado, a precisão e um resumo da análise; a análise completa é refeita ao abrir. */
(function (root) {
  /* fora: as apagadas, para saírem também do outro aparelho */
  const KEY = 'chesslizer-partidas', FORA = 'chesslizer-apagadas', MAX = 300;
  let l = [];
  let fora = {};
  try {
    const v = JSON.parse(root.localStorage.getItem(KEY));
    if (Array.isArray(v)) l = v.filter(p => p && p.g && Array.isArray(p.m) && p.n);
  } catch {}
  try { fora = JSON.parse(root.localStorage.getItem(FORA)) || {}; } catch {}

  // sem espaço: ficam as mais novas
  const save = () => {
    try {
      root.localStorage.setItem(FORA, JSON.stringify(fora));
      root.localStorage.setItem(KEY, JSON.stringify(l));
    } catch {
      if (l.length > 10) {
        l.length = Math.floor(l.length / 2);
        save();
      }
    }
  };

  /* p: { g: código, fen: posição montada ou '', m: lances, n: {w, b}, r: resultado, bot, a: {w, b} ou null, o: 'pgn' se veio de fora, e: rating de cada um, se souber, em: quando foi, ci: quando entrou na lista, mt: última mudança,
     x: { c: notas por lado, f: { fase: [brancas, pretas] }, l: desempenho em rating, op: abertura, fim: como acabou } } */
  function guarda(p) {
    if (!p.g || !p.m.length) return;
    const i = l.findIndex(x => x.g === p.g);
    const old = i < 0 ? null : l[i];
    const same = old && old.m.join() === p.m.join();
    const n = {
      ...p,
      em: old ? old.em : p.em || Date.now(),
      a: p.a || (same ? old.a : null),
      x: p.x || (same && old.x) || null,
      ci: old ? old.ci || old.em : Date.now(),
      mt: old ? old.mt || old.ci || old.em : 0
    };
    for (const k of ['bot', 'x', 'o', 'e']) {
      if (!n[k]) delete n[k];
    }
    if (same && root.Junta.igual({ ...n, ci: 0, mt: 0 }, { ...old, ci: 0, mt: 0 })) return;
    n.mt = Date.now();
    if (i < 0) {
      l.unshift(n);
    } else {
      l[i] = n;
    }
    l.sort((a, b) => b.em - a.em);
    if (l.length > MAX) l.length = MAX;
    save();
  }

  const apaga = g => {
    l = l.filter(p => p.g !== g);
    fora[g] = Date.now();
    save();
  };

  const acha = g => l.find(p => p.g === g) || null;
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

  function dia(t, now = Date.now()) {
    const d = new Date(t);
    const h = new Date(now);
    const z = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const k = Math.round((z(h) - z(d)) / 864e5);
    return k === 0 ? 'Hoje'
      : k === 1 ? 'Ontem'
      : `${d.getDate()} de ${MES[d.getMonth()]}${d.getFullYear() !== h.getFullYear() ? ' de ' + d.getFullYear() : ''}`;
  }

  function fim(p) {
    if (p.r === '1/2-1/2') return 'empate';
    if (p.r !== '1-0' && p.r !== '0-1') return 'em aberto';
    const c = p.r === '1-0' ? 'w' : 'b';
    return p.bot
      ? (c === p.bot.c ? 'derrota' : 'vitória')
      : `vitória ${p.n[c] === 'Brancas' ? 'das brancas' : p.n[c] === 'Pretas' ? 'das pretas' : 'de ' + p.n[c]}`;
  }

  const resumo = (now, v = l) => v.map(p => {
      const k = Math.ceil((p.m.length + (p.fen && p.fen.split(' ')[1] === 'b' ? 1 : 0)) / 2);
      return {
        g: p.g,
        t: `${p.n.w} × ${p.n.b}`,
        s: `${dia(p.em, now)}, ${k} ${k === 1 ? 'lance' : 'lances'}, ${fim(p)}`,
        a: p.a ? [p.a.w, p.a.b].map(v => v == null ? '–' : v.toFixed(1).replace('.', ',')).join(' × ') : '',
        em: p.em,
        op: (p.x && p.x.op) || ''
      };
    });

  /* quem jogou, do que mais aparece para o que menos aparece; "Brancas" e "Pretas" são nomes de quem não preencheu */
  const humano = (p, c) => !(p.bot && p.bot.c === c);
  const nome = (p, c) => p.n[c] === 'Brancas' || p.n[c] === 'Pretas' ? '' : p.n[c];

  function quem() {
    const m = new Map();
    for (const p of l) {
      for (const c of 'wb') {
        if (humano(p, c) && nome(p, c)) m.set(p.n[c], (m.get(p.n[c]) || 0) + 1);
      }
    }
    return [...m].sort((a, b) => b[1] - a[1]);
  }

  const lado = (p, q) => 'wb'.split('').find(c => humano(p, c) && p.n[c] === q) || '';
  const ponto = (p, c) =>
    p.r === '1/2-1/2' ? 'e'
      : p.r === '1-0' ? (c === 'w' ? 'v' : 'd')
      : p.r === '0-1' ? (c === 'b' ? 'v' : 'd')
      : '';

  /* f: { q: nome ou '', t: '' | 'bot' | 'dois' | 'pgn', r: '' | 'v' | 'e' | 'd' | '*' }; o resultado só faz sentido com um nome escolhido */
  function filtra(f = {}) {
    return l.filter(
      p =>
        (!f.q || lado(p, f.q)) &&
        (!f.t || (f.t === 'pgn' ? p.o === 'pgn' : f.t === 'bot' ? !!p.bot : !p.bot && p.o !== 'pgn')) &&
        (
          !f.r ||
          (
            f.r === '*' ? !ponto(p, 'w')
              : f.r === 'e' ? ponto(p, 'w') === 'e'
              : !!f.q && ponto(p, lado(p, f.q)) === f.r
          )
        )
    );
  }

  const media = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;

  function conta(v, q) {
    const o = {
      n: v.length,
      v: 0,
      e: 0,
      d: 0,
      prec: null,
      melhor: null,
      linha: [],
      fases: {},
      notas: {},
      lances: 0,
      op: []
    };
    const F = {};
    const A = new Map();
    let pr = [];
    for (const p of v) {
      const L = q ? [lado(p, q)] : 'wb'.split('').filter(c => humano(p, c));
      if (q) {
        const r = ponto(p, L[0]);
        if (r) o[r]++;
      } else if (ponto(p, 'w') === 'e') o.e++;
      for (const c of L) {
        const a = p.a && p.a[c];
        if (a != null) {
          pr.push(a);
          if (q) o.linha.push({ g: p.g, a });
        }
        if (!p.x) continue;
        for (const k in p.x.f) {
          const z = p.x.f[k][c === 'w' ? 0 : 1];
          if (z != null) (F[k] = F[k] || []).push(z);
        }
        for (const k in p.x.c[c]) {
          o.notas[k] = (o.notas[k] || 0) + p.x.c[c][k];
          o.lances += p.x.c[c][k];
        }
      }
      if (p.x && p.x.op) {
        const n = p.x.op.split(/[:,]/)[0].replace(/^[A-E]\d\d\s+/, '');
        const x = A.get(n) || { n, q: 0, v: 0, e: 0, d: 0 };
        x.q++;
        if (q) {
          const r = ponto(p, L[0]);
          if (r) x[r]++;
        }
        A.set(n, x);
      }
    }
    o.prec = media(pr);
    o.melhor = pr.length ? Math.max(...pr) : null;
    o.linha = o.linha.slice(0, 30).reverse();
    for (const k in F) o.fases[k] = Math.round(media(F[k]));
    o.op = [...A.values()].sort((a, b) => b.q - a.q).slice(0, 5);
    return o;
  }

  const dados = () => ({ partidas: l, fora });

  const recebe = d => {
    l = d.partidas;
    fora = d.fora;
    save();
  };

  const api = {
    dados,
    recebe,
    guarda,
    quem,
    filtra,
    conta,
    lado,
    ponto,
    apaga,
    acha,
    resumo,
    dia,
    fim,
    get n() { return l.length; }
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Partidas = api;
  }
})(typeof self !== 'undefined' ? self : globalThis);
