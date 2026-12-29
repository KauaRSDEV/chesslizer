/* Resumo da partida para a revisão: como cada lado foi em cada parte, os momentos que decidiram e um texto curto.
   Só usa o que a análise já calculou, sem pedir nada novo ao motor. */
(function (root) {
  const R = typeof module !== 'undefined' && module.exports ? require('./review.js') : root.Review;
  const RUIM = ['inaccuracy', 'mistake', 'miss', 'blunder'];
  const NOMES = { abertura: 'Abertura', tatica: 'Tática', estrategia: 'Estratégia', final: 'Final' };
  /* onde acaba a abertura e começa o final: pela quantidade de peças e pela primeira fileira, como faz o Lichess */
  const grandes = f => (f.split(' ')[0].match(/[qrbnQRBN]/g) || []).length;

  const vazia = f => {
    const l = f.split(' ')[0].split('/');
    const n = x => (x.match(/[a-z]/gi) || []).length;
    return n(l[0].replace(/[A-Z]/g, '')) < 4 || n(l[7].replace(/[a-z]/g, '')) < 4;
  };

  function partes(fens) {
    let p = 0;
    return fens.map(f => {
      const g = grandes(f);
      if (g <= 6) {
        p = 2;
      } else if (p < 1 && (g <= 10 || vazia(f))) p = 1;
      return p;
    });
  }

  /* posição tática: tem captura, xeque ou promoção como melhor lance, ou só um lance segura o jogo */
  function tatica(Chess, mv, e) {
    const a = e.lines[0];
    const b = e.lines[1];
    const s = mv.color === 'w' ? 1 : -1;
    if (a.mate) return true;
    if (b && (R.win(a) - R.win(b)) * s >= 0.1) return true;
    const m = R.playLine(Chess, mv.before, a.pv, 1).san[0];
    return !!m && (!!m.captured || !!m.promotion || /[+#]/.test(m.san));
  }

  /* tipos de erro que dá para treinar: o que juntar, como dizer e a lição que trata disso */
  const TEMA = {
    solta: {
      k: ['solta', 'ameaca', 'defesa'],
      n: 'Peças sem defesa',
      x: 'uma peça ficou sem defesa',
      l: 'taticas-semdefesa'
    },
    captura: {
      k: ['captura'],
      n: 'Capturas que passaram',
      x: 'dava para capturar uma peça',
      l: 'taticas-semdefesa'
    },
    garfo: { k: ['garfo', 'garfop'], n: 'Garfo', x: 'havia um garfo', l: 'taticas-garfo' },
    cravada: { k: ['cravada'], n: 'Cravada', x: 'havia uma cravada', l: 'taticas-cravada' },
    espeto: { k: ['espeto'], n: 'Espeto', x: 'havia um espeto', l: 'taticas-espeto' },
    descoberto: {
      k: ['descoberto'],
      n: 'Ataque descoberto',
      x: 'havia um ataque descoberto',
      l: 'taticas-descoberto'
    },
    corredor: {
      k: ['corredor'],
      n: 'Última fileira',
      x: 'a última fileira ficou aberta',
      l: 'mates-corredor'
    }
  };
  const selo = n =>
    n >= 92 ? 'great'
      : n >= 80 ? 'excellent'
      : n >= 65 ? 'good'
      : n >= 50 ? 'inaccuracy'
      : n >= 35 ? 'mistake'
      : 'blunder';
  /* Desempenho na partida, pela conta de torneio: o rating do adversário, mais 400 na vitória e menos 400 na derrota. Só existe quando se
     sabe o rating do outro. Tirar o nível só da precisão não funciona: em 320 jogadores reais a correlação entre as duas coisas foi de 0,41. */
  const desempenho = (rival, pontos) =>
    rival && pontos !== null ? Math.max(100, Math.round((rival + 400 * pontos) / 10) * 10) : null;

  function motivo(Chess, fens, moves) {
    if (!moves.length) return '';
    const f = fens[fens.length - 1];
    let c;
    try { c = new Chess(f); } catch { return ''; }
    if (c.isCheckmate()) return 'mate';
    if (c.isStalemate()) return 'afogamento';
    if (c.isInsufficientMaterial()) return 'material';
    const k = x => x.split(' ').slice(0, 4).join(' ');
    const u = k(f);
    if (fens.filter(x => k(x) === u).length > 2) return 'repetição';
    return +f.split(' ')[4] >= 100 ? '50 lances' : '';
  }

  const COMO = {
    mate: 'por xeque-mate',
    afogamento: 'por afogamento',
    material: 'por falta de peças para dar mate',
    'repetição': 'por repetição',
    '50 lances': 'pela regra dos 50 lances'
  };

  /* d: { moves, fens, evals: i => análise, grades, omit: i => sem nota, names, result, bot, elo: { w, b }, num: i => número do lance } */
  function faz(Chess, d) {
    const { moves, fens, grades, names } = d;
    const n = moves.length;
    const P = partes(fens);
    const cnt = { w: {}, b: {} };
    const cx = { w: {}, b: {} };
    const ok = i => !(d.omit && d.omit(i)) && d.evals(i) && d.evals(i + 1);
    for (const c of 'wb') {
      for (const k in NOMES) cx[c][k] = [];
    }
    moves.forEach((m, i) => {
      const g = grades[i];
      if (g) cnt[m.color][g.k] = (cnt[m.color][g.k] || 0) + 1;
      if (!ok(i)) return;
      const a = d.evals(i);
      const p = R.peso(Chess, a, m);
      if (!p) return;
      const x = { l: R.perda(a, d.evals(i + 1), m), p };
      if (P[i] !== 1) cx[m.color][P[i] ? 'final' : 'abertura'].push(x);
      cx[m.color][tatica(Chess, m, a) ? 'tatica' : 'estrategia'].push(x);
    });

    const nota = l => {
      if (l.length < MIN) return null;
      /* com menos lances, um erro só decide a nota */
      const v = R.nota(l);
      return { a: Math.round(v), k: selo(v), n: l.length };
    };

    const fases = Object.entries(NOMES).map(([k, x]) => ({ k, n: x, w: nota(cx.w[k]), b: nota(cx.b[k]) }));
    const acc = R.accuracy(fens.map((f, i) => d.evals(i)), moves, i => d.omit && d.omit(i), Chess);
    const ponto = c =>
      d.result === '1/2-1/2' ? 0
        : d.result === '1-0' ? (c === 'w' ? 1 : -1)
        : d.result === '0-1' ? (c === 'b' ? 1 : -1)
        : null;
    const elo = { ...(d.elo || {}) };
    if (d.bot) elo[d.bot.c] = d.bot.r;
    const nv = c => d.bot && c === d.bot.c ? null : desempenho(elo[c === 'w' ? 'b' : 'w'], ponto(c));
    const fim = motivo(Chess, fens, moves);
    const pct = v => Math.round(v * 100);

    const pv = i => {
      const a = d.evals(i);
      return a && a.lines[0];
    };

    /* momentos: os lances que mais mudaram a partida, e um ou dois acertos difíceis */
    const erros = moves
      .map((m, i) => ({ i, m, g: grades[i] }))
      .filter(x => x.g && RUIM.includes(x.g.k) && x.g.loss >= 0.08)
      .sort((a, b) => b.g.loss - a.g.loss)
      .slice(0, 5);
    const bons = moves
      .map((m, i) => ({ i, m, g: grades[i] }))
      .filter(x => x.g && (x.g.k === 'brilliant' || x.g.k === 'great'))
      .sort((a, b) => (b.g.k === 'brilliant') - (a.g.k === 'brilliant'))
      .slice(0, 2);
    const momentos = [...erros, ...bons].sort((a, b) => a.i - b.i).map(({ i, m, g }) => {
      const t = pv(i);
      const b = !g.isBest && t && t.pv && R.playLine(Chess, m.before, t.pv, 1).san[0];
      return {
        i: i + 1,
        s: R.pt(m.san),
        num: d.num(i),
        k: g.k,
        c: m.color,
        de: pct(g.before),
        a: pct(g.after),
        m: b ? R.pt(b.san) : '',
        t: g.motivo || ''
      };
    });
    /* o tipo de erro que mais se repetiu em cada lado, quando se repetiu */
    const treino = [];
    for (const c of 'wb') {
      if (d.bot && c === d.bot.c) continue;
      const l = moves.map((m, i) => ({ i, g: grades[i] })).filter(
        x => moves[x.i].color === c && x.g && x.g.k !== 'inaccuracy' && RUIM.includes(x.g.k)
      );
      const v = Object
        .entries(TEMA)
        .map(([k, T]) => ({ k, T, i: l.filter(x => T.k.includes(x.g.tema)).map(x => x.i) }))
        .sort((a, b) => b.i.length - a.i.length)[0];
      if (v.i.length > 1 && v.i.length * 4 >= l.length) {
        treino.push({ c, k: v.k, n: v.T.n, l: v.T.l, q: v.i.length, de: l.length, i: v.i.map(i => i + 1) });
      }
    }

    /* texto: como acabou, onde virou e o que ficou para trás */
    const cor = { Brancas: 'As brancas', Pretas: 'As pretas' };
    const pl = c => !!cor[c === 'w' ? names.w : names.b];
    const quem = c => cor[c === 'w' ? names.w : names.b] || (c === 'w' ? names.w : names.b);
    const v = (c, um, dois) => `${quem(c)} ${pl(c) ? dois : um}`;
    const meio = s => s.replace(/^As /, 'as ');
    const frases = [];
    const total = n ? Math.ceil((n + (fens[0].split(' ')[1] === 'b' ? 1 : 0)) / 2) : 0;

    const chance = (i, c) => {
      const e = pv(i);
      return !e ? null : c === 'w' ? R.win(e) : 1 - R.win(e);
    };

    const lance = i => `${d.num(i)} ${R.pt(moves[i].san)}`;
    const gan = fim === 'mate' ? moves[n - 1].color
      : d.result === '1-0' ? 'w'
      : d.result === '0-1' ? 'b'
      : '';
    const emp = !gan && (d.result === '1/2-1/2' || !!fim);
    if (gan) {
      frases.push(`${v(gan, 'venceu', 'venceram')}${fim === 'mate' ? ` por xeque-mate no lance ${total}` : ` em ${total} ${total === 1 ? 'lance' : 'lances'}`}.`);
    } else if (emp) frases.push(`Empate${COMO[fim] ? ' ' + COMO[fim] : ''} no lance ${total}.`);
    let liv = 0;
    while (liv < n && grades[liv] && grades[liv].k === 'book') liv++;
    if (liv > 3 && liv < n) frases.push(`Os lances seguiram a teoria até ${lance(liv - 1)}.`);
    if (fens.every((f, i) => (d.omit && d.omit(i)) || pv(i))) {
      let escapou = false;
      for (const c of 'wb') {
        if (c !== gan && (gan || emp)) {
          // tinha a partida ganha e não ganhou
          let ult = -1, de = -1, r = 0;
          for (let i = 0; i <= n; i++) {
            const x = chance(i, c);
            if (x !== null && x >= 0.9) {
              r++;
              if (r === 3 && de < 0) de = i - 2;
              ult = i;
            } else {
              r = 0;
            }
          }
          if (de < 0 || ult < 0) continue;
          const j = ult < n && moves[ult].color === c ? ult : ult > 0 ? ult - 1 : 0;
          escapou = true;
          frases.push(`${v(c, 'teve', 'tiveram')} a partida ganha a partir do lance ${Math.floor((de + (fens[0].split(' ')[1] === 'b' ? 1 : 0)) / 2) + 1} e ${pl(c) ? 'deixaram' : 'deixou'} escapar com ${lance(j)}.`);
        }
      }
      if (gan && !escapou) {
        /* o erro que mais pesou depois da última vez em que a partida estava em jogo */
        let de = n;
        while (de > 0 && (chance(de, gan) ?? 1) > 0.6) de--;
        let j = -1, q = 0.08;
        for (let i = de; i < n; i++) {
          if (moves[i].color !== gan && ok(i)) {
            const x = (chance(i + 1, gan) ?? 0) - (chance(i, gan) ?? 0);
            if (x > q) {
              q = x;
              j = i;
            }
          }
        }
        if (j >= 0) {
          frases.push(`O lance que mais pesou foi ${lance(j)}: a chance ${gan === 'w' ? 'das brancas' : 'das pretas'} passou de ${pct(chance(j, gan))}% para ${pct(chance(j + 1, gan))}%.`);
        }
      }
      for (const c of 'wb') {
        if (d.bot && c === d.bot.c) continue;
        const l = moves
          .map((m, i) => ({ m, i, e: pv(i) }))
          .filter(
            x =>
              x.m.color === c &&
              grades[x.i] &&
              grades[x.i].k === 'miss' &&
              x.e.mate * (c === 'w' ? 1 : -1) > 0 &&
              Math.abs(x.e.mate) < 6
          )
          .slice(0, 3);
        if (l.length) {
          frases.push(`${v(c, 'deixou', 'deixaram')} passar ${l.map(x => `mate em ${Math.abs(x.e.mate)} no lance ${d.num(x.i).replace(/\D/g, '')}`).join(', ').replace(/, ([^,]*)$/, ' e $1')}.`);
        }
      }
      for (const c of 'wb') {
        if (d.bot && c === d.bot.c) continue;
        const f = fases.filter(x => x[c]).sort((a, b) => b[c].a - a[c].a);
        const a = f[0];
        const z = f[f.length - 1];
        if (f.length > 1 && a[c].a - z[c].a >= 10) {
          frases.push(`${v(c, 'foi', 'foram')} melhor ${EM[a.k]} (${a[c].a}) e pior ${EM[z.k]} (${z[c].a}).`);
        }
      }
    }
    for (const x of treino) {
      const N = names[x.c];
      const de = N === 'Brancas' ? ' das brancas'
        : N === 'Pretas' ? ' das pretas'
        : N === 'Você' ? ''
        : ' de ' + N;
      const S = N === 'Você' ? 'seus ' : '';
      frases.push(`${x.q === x.de ? `Nos ${S}${x.de} erros` : `Em ${x.q} dos ${S}${x.de} erros`}${de}, ${TEMA[x.k].x}.`);
    }
    return { treino, cnt, acc, fases, desempenho: { w: nv('w'), b: nv('b') }, fim, momentos, frases };
  }

  const MIN = 4;
  const EM = { abertura: 'na abertura', tatica: 'na tática', estrategia: 'na estratégia', final: 'no final' };
  const api = { faz, partes, desempenho, motivo, selo, NOMES, COMO, MIN };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Resumo = api;
  }
})(typeof self !== 'undefined' ? self : globalThis);
