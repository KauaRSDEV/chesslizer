/* Resumo da partida para a revisão: como cada lado foi em cada parte, os momentos que decidiram e um texto curto.
   Só usa o que a análise já calculou, sem pedir nada novo ao motor. */
(function (root) {
  const R = typeof module !== 'undefined' && module.exports ? require('./review.js') : root.Review;
  const RUIM = ['inaccuracy', 'mistake', 'miss', 'blunder'], NOMES = { abertura: 'Abertura', tatica: 'Tática', estrategia: 'Estratégia', final: 'Final' };
  /* onde acaba a abertura e começa o final: pela quantidade de peças e pela primeira fileira, como faz o Lichess */
  const grandes = f => (f.split(' ')[0].match(/[qrbnQRBN]/g) || []).length, vazia = f => { const l = f.split(' ')[0].split('/'), n = x => (x.match(/[a-z]/gi) || []).length; return n(l[0].replace(/[A-Z]/g, '')) < 4 || n(l[7].replace(/[a-z]/g, '')) < 4; };
  function partes(fens) { let p = 0; return fens.map(f => { const g = grandes(f); if (g <= 6) p = 2; else if (p < 1 && (g <= 10 || vazia(f))) p = 1; return p; }); }
  /* posição tática: tem captura, xeque ou promoção como melhor lance, ou só um lance segura o jogo */
  function tatica(Chess, mv, e) {
    const a = e.lines[0], b = e.lines[1], s = mv.color === 'w' ? 1 : -1; if (a.mate) return true; if (b && (R.win(a) - R.win(b)) * s >= 0.1) return true;
    const m = R.playLine(Chess, mv.before, a.pv, 1).san[0]; return !!m && (!!m.captured || !!m.promotion || /[+#]/.test(m.san));
  }
  const selo = n => n >= 92 ? 'great' : n >= 80 ? 'excellent' : n >= 65 ? 'good' : n >= 50 ? 'inaccuracy' : n >= 35 ? 'mistake' : 'blunder';
  /* Desempenho na partida, pela conta de torneio: o rating do adversário, mais 400 na vitória e menos 400 na derrota. Só existe quando se
     sabe o rating do outro. Tirar o nível só da precisão não funciona: em 320 jogadores reais a correlação entre as duas coisas foi de 0,41. */
  const desempenho = (rival, pontos) => rival && pontos !== null ? Math.max(100, Math.round((rival + 400 * pontos) / 10) * 10) : null;
  function motivo(Chess, fens, moves) {
    if (!moves.length) return ''; const f = fens[fens.length - 1]; let c; try { c = new Chess(f); } catch { return ''; } if (c.isCheckmate()) return 'mate'; if (c.isStalemate()) return 'afogamento'; if (c.isInsufficientMaterial()) return 'material';
    const k = x => x.split(' ').slice(0, 4).join(' '), u = k(f); if (fens.filter(x => k(x) === u).length > 2) return 'repetição'; return +f.split(' ')[4] >= 100 ? '50 lances' : '';
  }
  const COMO = { mate: 'por xeque-mate', afogamento: 'por afogamento', material: 'por falta de peças para dar mate', 'repetição': 'por repetição', '50 lances': 'pela regra dos 50 lances' };

  /* d: { moves, fens, evals: i => análise, grades, omit: i => sem nota, names, result, bot, elo: { w, b }, num: i => número do lance } */
  function faz(Chess, d) {
    const { moves, fens, grades, names } = d, n = moves.length, P = partes(fens), cnt = { w: {}, b: {} }, cx = { w: {}, b: {} }, ok = i => !(d.omit && d.omit(i)) && d.evals(i) && d.evals(i + 1);
    for (const c of 'wb') for (const k in NOMES) cx[c][k] = [];
    moves.forEach((m, i) => { const g = grades[i]; if (g) cnt[m.color][g.k] = (cnt[m.color][g.k] || 0) + 1; if (!ok(i)) return; const a = d.evals(i), p = R.peso(Chess, a, m); if (!p) return; const x = { l: R.perda(a, d.evals(i + 1), m), p }; if (P[i] !== 1) cx[m.color][P[i] ? 'final' : 'abertura'].push(x); cx[m.color][tatica(Chess, m, a) ? 'tatica' : 'estrategia'].push(x); });
    const nota = l => { if (l.length < MIN) return null; /* com menos lances, um erro só decide a nota */ const v = R.nota(l); return { a: Math.round(v), k: selo(v), n: l.length }; };
    const fases = Object.entries(NOMES).map(([k, x]) => ({ k, n: x, w: nota(cx.w[k]), b: nota(cx.b[k]) }));
    const acc = R.accuracy(fens.map((f, i) => d.evals(i)), moves, i => d.omit && d.omit(i), Chess), ponto = c => d.result === '1/2-1/2' ? 0 : d.result === '1-0' ? (c === 'w' ? 1 : -1) : d.result === '0-1' ? (c === 'b' ? 1 : -1) : null;
    const elo = { ...(d.elo || {}) }; if (d.bot) elo[d.bot.c] = d.bot.r; const nv = c => d.bot && c === d.bot.c ? null : desempenho(elo[c === 'w' ? 'b' : 'w'], ponto(c));
    const fim = motivo(Chess, fens, moves), pct = v => Math.round(v * 100), pv = i => { const a = d.evals(i); return a && a.lines[0]; };

    /* momentos: os lances que mais mudaram a partida, e um ou dois acertos difíceis */
    const erros = moves.map((m, i) => ({ i, m, g: grades[i] })).filter(x => x.g && RUIM.includes(x.g.k) && x.g.loss >= 0.08).sort((a, b) => b.g.loss - a.g.loss).slice(0, 5), bons = moves.map((m, i) => ({ i, m, g: grades[i] })).filter(x => x.g && (x.g.k === 'brilliant' || x.g.k === 'great')).sort((a, b) => (b.g.k === 'brilliant') - (a.g.k === 'brilliant')).slice(0, 2);
    const momentos = [...erros, ...bons].sort((a, b) => a.i - b.i).map(({ i, m, g }) => { const t = pv(i), b = !g.isBest && t && t.pv && R.playLine(Chess, m.before, t.pv, 1).san[0]; return { i: i + 1, s: R.pt(m.san), num: d.num(i), k: g.k, c: m.color, de: pct(g.before), a: pct(g.after), m: b ? R.pt(b.san) : '' }; });

    /* texto: como acabou, onde virou e o que ficou para trás */
    const cor = { Brancas: 'As brancas', Pretas: 'As pretas' }, pl = c => !!cor[c === 'w' ? names.w : names.b], quem = c => cor[c === 'w' ? names.w : names.b] || (c === 'w' ? names.w : names.b), v = (c, um, dois) => `${quem(c)} ${pl(c) ? dois : um}`, meio = s => s.replace(/^As /, 'as ');
    const frases = [], total = n ? Math.ceil((n + (fens[0].split(' ')[1] === 'b' ? 1 : 0)) / 2) : 0, chance = (i, c) => { const e = pv(i); return !e ? null : c === 'w' ? R.win(e) : 1 - R.win(e); }, lance = i => `${d.num(i)} ${R.pt(moves[i].san)}`;
    const gan = fim === 'mate' ? moves[n - 1].color : d.result === '1-0' ? 'w' : d.result === '0-1' ? 'b' : '', emp = !gan && (d.result === '1/2-1/2' || !!fim);
    if (gan) frases.push(`${v(gan, 'venceu', 'venceram')}${fim === 'mate' ? ` por xeque-mate no lance ${total}` : ` em ${total} ${total === 1 ? 'lance' : 'lances'}`}.`); else if (emp) frases.push(`Empate${COMO[fim] ? ' ' + COMO[fim] : ''} no lance ${total}.`);
    if (fens.every((f, i) => (d.omit && d.omit(i)) || pv(i))) {
      let escapou = false; for (const c of 'wb') if (c !== gan && (gan || emp)) { // tinha a partida ganha e não ganhou
        let ult = -1, de = -1, r = 0; for (let i = 0; i <= n; i++) { const x = chance(i, c); if (x !== null && x >= 0.9) { r++; if (r === 3 && de < 0) de = i - 2; ult = i; } else r = 0; } if (de < 0 || ult < 0) continue;
        const j = ult < n && moves[ult].color === c ? ult : ult > 0 ? ult - 1 : 0; escapou = true; frases.push(`${v(c, 'teve', 'tiveram')} a partida ganha a partir do lance ${Math.floor((de + (fens[0].split(' ')[1] === 'b' ? 1 : 0)) / 2) + 1} e ${pl(c) ? 'deixaram' : 'deixou'} escapar com ${lance(j)}.`);
      }
      if (gan && !escapou) { /* o erro que mais pesou depois da última vez em que a partida estava em jogo */
        let de = n; while (de > 0 && (chance(de, gan) ?? 1) > 0.6) de--; let j = -1, q = 0.08; for (let i = de; i < n; i++) if (moves[i].color !== gan && ok(i)) { const x = (chance(i + 1, gan) ?? 0) - (chance(i, gan) ?? 0); if (x > q) { q = x; j = i; } }
        if (j >= 0) frases.push(`O lance que mais pesou foi ${lance(j)}: a chance ${gan === 'w' ? 'das brancas' : 'das pretas'} passou de ${pct(chance(j, gan))}% para ${pct(chance(j + 1, gan))}%.`);
      }
      for (const c of 'wb') { if (d.bot && c === d.bot.c) continue; const l = moves.map((m, i) => ({ m, i, e: pv(i) })).filter(x => x.m.color === c && grades[x.i] && grades[x.i].k === 'miss' && x.e.mate * (c === 'w' ? 1 : -1) > 0 && Math.abs(x.e.mate) < 6).slice(0, 3); if (l.length) frases.push(`${v(c, 'deixou', 'deixaram')} passar ${l.map(x => `mate em ${Math.abs(x.e.mate)} no lance ${d.num(x.i).replace(/\D/g, '')}`).join(', ').replace(/, ([^,]*)$/, ' e $1')}.`); }
      for (const c of 'wb') { if (d.bot && c === d.bot.c) continue; const f = fases.filter(x => x[c]).sort((a, b) => b[c].a - a[c].a), a = f[0], z = f[f.length - 1]; if (f.length > 1 && a[c].a - z[c].a >= 10) frases.push(`${v(c, 'foi', 'foram')} melhor ${EM[a.k]} (${a[c].a}) e pior ${EM[z.k]} (${z[c].a}).`); }
    }
    return { cnt, acc, fases, desempenho: { w: nv('w'), b: nv('b') }, fim, momentos, frases };
  }
  const MIN = 4, EM = { abertura: 'na abertura', tatica: 'na tática', estrategia: 'na estratégia', final: 'no final' };
  const api = { faz, partes, desempenho, motivo, selo, NOMES, COMO, MIN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Resumo = api;
})(typeof self !== 'undefined' ? self : globalThis);
