/* Notas dos lances: usa a chance de vitória perdida em cada lance (mesma ideia do "expected points"). */
(function (root) {
  /* desenho dos selos que não são letra: assim ficam iguais em qualquer aparelho e no vídeo */
  const TR = {
    best: 'M12 3.2l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 17l-5.4 3 1.1-6.1L3.200 9.6l6.1-.8z',
    excellent: 'M12 5v14M5 12h14',
    good: 'M5 12.8l4.600 4.600L19 7.600',
    book: 'M12 7.500C10 6 7.500 5.500 4 5.500V18c3.500 0 6 .5 8 2 2-1.500 4.500-2 8-2V5.500c-3.500 0-6 .5-8 2zM12 7.500V20',
    forced: 'M4.500 12H19M13 6l6 6-6 6',
    miss: 'M6.500 6.500l11 11M17.500 6.500l-11 11'
  };
  const selo = k =>
    TR[k]
      ? `<svg class="sl0" viewBox="0 0 24 24" aria-hidden="true"><path d="${TR[k]}" fill="${k === 'best' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${k === 'best' ? 1 : k === 'book' ? 2.200 : 3.200}" stroke-linecap="round" stroke-linejoin="round"/></svg>`
      : CLASSES[k].mark;
  const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const NAME = { p: 'o peão', n: 'o cavalo', b: 'o bispo', r: 'a torre', q: 'a dama', k: 'o rei' };
  const CLASSES = {
    brilliant: { name: 'Brilhante', mark: '!!', color: '#0f8f8c' },
    great: { name: 'Ótimo', mark: '!', color: '#3b6fc9' },
    best: { name: 'Melhor', mark: '★', color: '#2f8540' },
    excellent: { name: 'Excelente', mark: '+', color: '#4c8f3a' },
    good: { name: 'Bom', mark: '✓', color: '#6b8250' },
    book: { name: 'Teoria', mark: '≡', color: '#8a6a4a' },
    forced: { name: 'Forçado', mark: '→', color: '#6b7280' },
    inaccuracy: { name: 'Imprecisão', mark: '?!', color: '#f2c230', dark: 1 },
    mistake: { name: 'Erro', mark: '?', color: '#e98a2b', dark: 1 },
    miss: { name: 'Chance perdida', mark: '×', color: '#c2476f' },
    blunder: { name: 'Capivarada', mark: '??', color: '#c62828' }
  };
  for (const k in CLASSES) CLASSES[k].k = k;
  const pt = san =>
    san.replace(/=([QRBN])/, (_, p) => '=' + { Q: 'D', R: 'T', B: 'B', N: 'C' }[p]).replace(
      /^[KQRBN]/,
      p => ({ K: 'R', Q: 'D', R: 'T', B: 'B', N: 'C' }[p])
    );
  // e: {cp} ou {mate}, sempre do ponto de vista das brancas -> chance das brancas (0..1)
  const win = e =>
    e.mate !== undefined
      ? (e.mate > 0 ? 1 : e.mate < 0 ? 0 : e.won === 'w' ? 1 : 0)
      : 1 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, e.cp))));
  /* O Stockfish leve encolhe as vantagens (dá +4,3 onde o completo dá +5,2). A escala põe os dois na mesma régua, para a nota não mudar
     conforme o motor. Medida em partidas reais com nota/escala.js. */
  const LEVE = 1.14;
  const regua = (cp, full) => full ? cp : Math.round(cp * LEVE);
  // do melhor ao pior; as duas últimas não medem qualidade
  const ORDEM = [
    'brilliant', 'great', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'miss', 'blunder', 'book',
    'forced'
  ];

  const hash = s => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(36);
  };

  const epd = fen => fen.split(' ').slice(0, 3).join(' ');

  // Quanto o lado que joga ganha capturando na casa (troca completa, só com capturas legais)
  function see(Chess, fen, square) {
    const c = new Chess(fen);
    const caps = c.moves({ verbose: true }).filter(m => m.to === square && m.captured);
    if (!caps.length) return 0;
    caps.sort((a, b) => VAL[a.piece] - VAL[b.piece] || (a.piece === 'k') - (b.piece === 'k'));
    const m = caps.find(m => m.piece !== 'k') || caps[0];
    return Math.max(0, VAL[m.captured] - see(Chess, m.after, square));
  }

  // Peça que o lance deixou de graça de propósito (valor líquido entregue)
  function sacrifice(Chess, mv) {
    const gained = mv.captured ? VAL[mv.captured] : 0;
    let best = null;
    const tried = new Set();
    for (const m of new Chess(mv.after).moves({ verbose: true })) {
      if (!m.captured || m.captured === 'p' || tried.has(m.to)) continue;
      tried.add(m.to);
      const net = see(Chess, mv.after, m.to) - gained;
      if (net >= 2 && (!best || net > best.net)) best = { net, piece: m.captured, square: m.to };
    }
    return best;
  }

  /* único lance permitido: não é escolha, então não entra na precisão */
  const unico = new WeakMap();

  function so(Chess, mv) {
    if (!unico.has(mv)) unico.set(mv, new Chess(mv.before).moves().length === 1);
    return unico.get(mv);
  }

  const material = fen => {
    let v = 0;
    for (const c of fen.split(' ')[0]) {
      if (/[a-z]/i.test(c)) v += (c < 'a' ? 1 : -1) * VAL[c.toLowerCase()];
    }
    return v;
  };

  function playLine(Chess, fen, ucis, max) {
    const c = new Chess(fen);
    const san = [];
    let f = fen;
    for (const u of (ucis || []).slice(0, max)) {
      try {
        const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
        san.push(m);
        f = m.after;
      } catch {
        break;
      }
    }
    return { san, fen: f };
  }

  /* Quanto o lance custou, de 0 a 1. Com mate no tabuleiro a chance já é 100% ou 0%, então o que conta é o tempo:
     quem está ganhando não pode demorar mais, e quem está perdendo não pode ajudar a acabar antes. */
  function cost(a, b, mv) {
    const s = mv.color === 'w' ? 1 : -1;
    const me = e => s > 0 ? win(e) : 1 - win(e);
    const top = a.lines[0];
    const now = b.lines[0];
    const uci = mv.from + mv.to + (mv.promotion || '');
    if (top.pv && top.pv[0] === uci) return 0;
    let loss = Math.max(0, me(top) - me(now));
    if (top.mate === undefined || mv.san.endsWith('#')) return loss;
    // deixou o mate passar, mesmo que continue ganhando
    if (top.mate * s > 0 && !(now.mate !== undefined && now.mate * s > 0)) {
      return Math.max(loss, top.mate * s < 4 ? 0.06 : top.mate * s < 8 ? 0.035 : 0.02);
    }
    if (now.mate === undefined) return loss;
    const m = top.mate * s;
    const n = now.mate * s;
    if (m > 0 && n > 0) {
      const late = n - m + 1;
      if (late > 0) loss = Math.max(loss, Math.min(0.045, 0.012 * late), m < 3 ? 0.025 : 0);
    } else if (m < 0 && n < 0 && n > m) loss = Math.max(loss, Math.min(0.045, 0.012 * (n - m)));
    return loss;
  }

  const LONGE = 5; // mate que fica mais longe do que isso conta como perdido

  /* moves: lances verbose do chess.js; evals[i]: análise da posição antes do lance i
     {lines:[{cp|mate, pv:[uci]}]} do ponto de vista das brancas */
  function classify(Chess, moves, evals, i, book, prev) {
    const mv = moves[i];
    const a = evals[i];
    const b = evals[i + 1];
    if (!a || !b || !a.lines[0] || !b.lines[0]) return null;
    const w = mv.color === 'w';
    const me = e => w ? win(e) : 1 - win(e);
    const uci = mv.from + mv.to + (mv.promotion || '');
    const top = a.lines[0];
    const second = a.lines[1];
    const isBest = top.pv && top.pv[0] === uci;
    const before = me(top);
    const after = isBest ? Math.max(me(b.lines[0]), before) : me(b.lines[0]);
    const loss = cost(a, b, mv);
    const r = { loss, before, after, isBest, sac: null };
    const byLoss = loss <= 0.02 ? 'excellent'
      : loss <= 0.05 ? 'good'
      : loss <= 0.1 ? 'inaccuracy'
      : loss <= 0.2 ? 'mistake'
      : 'blunder';
    if (so(Chess, mv)) {
      r.k = 'forced';
    } else if (book && loss < 0.07) {
      r.k = 'book';
    } else {
      // mate no mesmo prazo vale tanto quanto o primeiro da lista
      const nx = b.lines[0];
      const tie = loss === 0 && top.mate !== undefined && nx.mate !== undefined;
      r.k = isBest || tie || mv.san.endsWith('#') ? 'best' : byLoss;
      const recapture = i > 0 && mv.captured && moves[i - 1].captured && moves[i - 1].to === mv.to;
      if (loss <= 0.02) {
        const alt = isBest ? (second ? me(second) : 0) : before;
        const sac = alt < 0.93 && after >= 0.45 ? sacrifice(Chess, mv) : null;
        if (sac && !recapture) {
          r.k = 'brilliant';
          r.sac = sac;
        } else if (
          isBest &&
          second &&
          before - me(second) >= 0.1 &&
          after >= 0.4 &&
          !recapture &&
          !mv.san.endsWith('#')
        ) {
          r.k = 'great';
        }
      } else if (loss > 0.05 && prev && prev.loss >= 0.1 && after >= 0.42) r.k = 'miss';
      // mate curto que ficou para trás
      const sg = w ? 1 : -1;
      if (
        !isBest &&
        top.mate * sg > 0 &&
        top.mate * sg < 4 &&
        !(nx.mate * sg > 0 && nx.mate * sg <= top.mate * sg + LONGE) &&
        !mv.san.endsWith('#') &&
        after >= 0.42
      ) {
        r.k = 'miss';
      }
    }
    return r;
  }

  /* ---------- por que o lance foi ruim ----------
     Só diz o que dá para ver no tabuleiro: a resposta do adversário e a peça que cai, o garfo, o mate, ou o que o melhor lance ganhava.
     Sem um motivo desses devolve null, e o texto fica só com a avaliação. */
  const UM = { p: 'um peão', n: 'um cavalo', b: 'um bispo', r: 'uma torre', q: 'uma dama' };
  const com = (p, k) => NAME[k].replace(/^([oa]) /, (_, a) => p + a + ' ');
  const Cap = s => s[0].toUpperCase() + s.slice(1);
  const e2 = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1];
  const troca = fen =>
    fen.split(' ').map((x, i) => i === 1 ? (x === 'w' ? 'b' : 'w') : i === 3 ? '-' : x).join(' ');

  /* peças que o lance ataca de uma vez e que valem o golpe: o rei, algo mais caro que o atacante ou algo sem defesa */
  function garfo(Chess, m) {
    /* quem deu o garfo pode ser capturado */
    const c = new Chess(m.after);
    const foe = m.color === 'w' ? 'b' : 'w';
    const v = VAL[m.promotion || m.piece];
    const l = [];
    if (c.attackers(m.to, foe).some(q => {
        const x = c.get(q);
        return VAL[x.type] < v || !c.attackers(m.to, m.color).length;
      })) {
      return null;
    }
    for (const p of c.board().flat()) {
      if (
        p &&
        p.color === foe &&
        p.type !== 'p' &&
        c.attackers(p.square, m.color).includes(m.to) &&
        (p.type === 'k' || VAL[p.type] > v || !c.attackers(p.square, foe).length)
      ) {
        l.push(p);
      }
    }
    return l.length > 1
      ? l.sort((a, b) => (b.type === 'k') - (a.type === 'k') || VAL[b.type] - VAL[a.type])
      : null;
  }

  const alvos = l => {
    const n = {};
    for (const p of l) n[p.type] = (n[p.type] || 0) + 1;
    const PL = { n: 'nos dois cavalos', b: 'nos dois bispos', r: 'nas duas torres', q: 'nas duas damas' };
    return e2(Object.entries(n).map(([k, q]) => q > 1 ? PL[k] || com('n', k) : com('n', k)));
  };

  const corredor = m =>
    m.san.endsWith('#') && 'rq'.includes(m.piece) && m.to[1] === (m.color === 'w' ? '8' : '1');

  function causa(Chess, mv, a, b) {
    // { k: tipo, t: frase, r: resposta do adversário em lance do motor, bom: frase sobre o melhor lance }
    const s = mv.color === 'w' ? 1 : -1;
    const foe = s > 0 ? 'b' : 'w';
    const top = a.lines[0];
    const e = b.lines[0];
    const o = {};
    const L = playLine(Chess, mv.after, e.pv, 6);
    const r = L.san[0];
    const m = playLine(Chess, mv.before, top.pv, 1).san[0];

    /* material depois da linha, parando sempre após a resposta de quem foi capturado, para não contar meia troca */
    const saldo = l => {
      const z = l.san[2 * Math.floor(l.san.length / 2) - 1];
      return z ? (material(z.after) - material(mv.before)) * s : 0;
    };

    const perdeu = saldo(L);
    if (e.mate !== undefined && e.mate * s < 0 && !(top.mate !== undefined && top.mate * s < 0)) {
      const n = Math.abs(e.mate);
      const z = playLine(Chess, mv.after, e.pv, 2 * n - 1).san;
      const x = z[z.length - 1];
      o.k = x && corredor(x) ? 'corredor' : 'mate';
      o.t = n === 1
        ? `Permite ${pt(r.san).replace('#', '')} mate${o.k === 'corredor' ? ', na última fileira' : ''}.`
        : `Permite mate em ${n}${r ? `, começando por ${pt(r.san)}` : ''}.`;
    } else if (r && perdeu <= -1) {
      const x = r.to;
      const g = r.captured && r.captured !== 'p' ? see(Chess, mv.after, x) : 0;
      const ganho = mv.captured ? VAL[mv.captured] : 0;
      const q = r.captured && NAME[r.captured];
      const f = garfo(Chess, r);
      const c0 = new Chess(mv.before);
      const c1 = new Chess(mv.after);
      if (g - (x === mv.to ? ganho : 0) >= 2 || (g >= 2 && x !== mv.to)) {
        const solta = !c1.attackers(x, mv.color).length;
        const R = pt(r.san);
        if (x === mv.to) {
          o.k = 'solta';
          o.t = solta
            ? `${Cap(q)} fica sem defesa em ${x}, e ${R} captura.`
            : `${R} captura ${q}, que vale mais do que o que volta na troca.`;
        } else {
          let ja = 0;
          if (!c0.inCheck()) {
            try { ja = see(Chess, troca(mv.before), x); } catch {}
          }
          const largou =
            c0.attackers(x, mv.color).includes(mv.from) && !c1.attackers(x, mv.color).includes(mv.to);
          if (ja >= 2) {
            o.k = 'ameaca';
            o.t = `${Cap(q)} de ${x} já estava em perigo, e o lance não resolve. ${R} captura.`;
          } else if (largou) {
            o.k = 'defesa';
            o.t = `${Cap(NAME[mv.piece])} defendia ${q} de ${x}. Agora ${R} captura.`;
          } else {
            o.k = 'solta';
            o.t = solta
              ? `${Cap(q)} de ${x} fica sem defesa, e ${R} captura.`
              : `${R} captura ${q}, que vale mais do que o que volta na troca.`;
          }
        }
      } else if (f && perdeu <= -2) {
        o.k = 'garfo';
        o.t = `Permite ${pt(r.san)}, garfo ${alvos(f)}.`;
      } else if (perdeu <= -2) {
        o.k = 'conta';
        o.t = `Depois de ${pt(r.san)}, a sequência custa ${-perdeu} pontos de material.`;
      }
      if (o.k) o.r = r.from + r.to;
    }
    if (o.k && !o.r && r && o.k !== 'conta') o.r = r.from + r.to;
    /* o que o melhor lance fazia */
    if (m && !(top.pv && top.pv[0] === mv.from + mv.to + (mv.promotion || ''))) {
      const B = pt(m.san);
      const T = playLine(Chess, mv.before, top.pv, 6);
      const ganha = saldo(T);
      const f = garfo(Chess, m);
      const g = m.captured ? see(Chess, mv.before, m.to) : 0;
      let k = '';
      if (top.mate !== undefined && top.mate * s > 0) {
        if (!(e.mate !== undefined && e.mate * s > 0)) {
          const n = Math.abs(top.mate);
          k = 'matep';
          o.bom = n === 1 ? `${B.replace('#', '')} dava mate.` : `Com ${B} havia mate em ${n}.`;
        }
      } else if (g >= 2 && ganha >= 2 && m.to === mv.to) {
        o.bom = `Melhor era capturar com ${B}.`;
      } else if (g >= 2 && ganha >= 2) {
        k = 'captura';
        o.bom = `Dava para capturar ${NAME[m.captured]} de ${m.to} com ${B}.`;
      } else if (f && ganha >= 2) {
        k = 'garfop';
        o.bom = `Melhor era ${B}, garfo ${alvos(f)}.`;
      } else if (ganha >= 2 && ganha - Math.max(0, perdeu) >= 2) {
        k = 'contap';
        o.bom = `Melhor era ${B}, que ganha ${ganha} pontos de material.`;
      }
      if (k && !o.k) o.k = k;
    }
    return o.k ? o : null;
  }

  const side = w => w ? 'As brancas' : 'As pretas';

  function verdict(e) {
    if (e.mate !== undefined) {
      return e.mate === 0 ? '' : `${side(e.mate > 0)} têm mate em ${Math.abs(e.mate)}.`;
    }
    const p = win(e);
    const w = p >= 0.5;
    const q = w ? p : 1 - p;
    return q < 0.55
      ? 'A posição está igual.'
      : `${side(w)} estão ${q < 0.65 ? 'um pouco melhor' : q < 0.82 ? 'melhor' : 'ganhando'}.`;
  }

  function comment(Chess, moves, evals, i, r) {
    const mv = moves[i];
    const a = evals[i];
    const b = evals[i + 1];
    const w = mv.color === 'w';
    const sgn = w ? 1 : -1;
    const s = pt(mv.san);
    const out = [];
    const best = playLine(Chess, mv.before, a.lines[0].pv, 1).san[0];
    const bestS = best && !r.isBest ? pt(best.san) : null;
    const e = b.lines[0];
    const wasMate = a.lines[0].mate !== undefined && a.lines[0].mate * sgn > 0
      ? Math.abs(a.lines[0].mate)
      : 0;
    if (mv.san.endsWith('#')) return r.k === 'brilliant' ? 'Xeque-mate com sacrifício.' : 'Xeque-mate.';
    if (new Chess(mv.after).isStalemate()) {
      out.push('O rei ficou sem lance e sem xeque. É afogamento, e a partida empata.');
    }
    const text = {
      brilliant: r.sac && `${s} entrega ${NAME[r.sac.piece]}, e é o lance mais forte da posição.`,
      great: `Só ${s} segurava a posição.`,
      best: `${s} é o melhor lance.`,
      excellent: `${s} é quase o melhor lance.`,
      good: `${s} é bom, mas havia um mais preciso.`,
      book: `${s} é teoria de abertura.`,
      forced: `${s} era o único lance legal.`,
      inaccuracy: `${s} piora um pouco a posição.`,
      mistake: `${s} é erro.`,
      miss: wasMate && (r.k === 'miss' && wasMate < 4)
        ? `${s} deixa o mate passar.`
        : `O adversário errou no lance anterior, e ${s} não aproveita.`,
      blunder: `${s} é uma capivarada.`
    }[r.k];
    out.push(text);
    r.curto = text;
    const bad = ['inaccuracy', 'mistake', 'blunder', 'miss'].includes(r.k);
    if (bad) {
      const lostMate =
        wasMate && !(e.mate !== undefined && e.mate * sgn > 0 && e.mate * sgn <= wasMate + LONGE);
      const c = causa(Chess, mv, a, b);
      const reply = playLine(Chess, mv.after, e.pv, 1).san[0];
      if (c) {
        r.tema = c.k;
        r.motivo = [c.t, c.bom].filter(Boolean).join(' ');
        if (c.r) r.resp = c.r;
      }
      if (bestS) {
        r.curto += lostMate
          ? wasMate === 1
            ? ` ${bestS.replace('#', '')} dava mate.`
            : ` Com ${bestS} havia mate em ${wasMate}.`
          : ` Melhor era ${bestS}.`;
      }
      if (c && c.t) {
        out.push(c.t);
      } else if (e.mate !== undefined && e.mate * sgn < 0) out.push(`O mate vem em ${Math.abs(e.mate)}.`);
      if (c && c.bom) {
        out.push(c.bom);
      } else if (bestS) out.push(
        lostMate ? `Com ${bestS} havia mate em ${wasMate}.` : `Melhor era ${bestS}.`
      );
      if (!(c && c.t) && !(e.mate !== undefined && e.mate * sgn < 0) && reply) {
        out.push(`A resposta mais forte é ${pt(reply.san)}.`);
      }
    } else if ((r.k === 'excellent' || r.k === 'good') && bestS) {
      out.push(
        wasMate > 0 && e.mate * sgn > 0
          ? `Com ${bestS} o mate vinha em ${wasMate}.`
          : `O Stockfish prefere ${bestS}.`
      );
    }
    if (!(bad && e.mate !== undefined)) out.push(verdict(e));
    return out.filter(Boolean).join(' ');
  }

  /* Precisão por jogador, de 0 a 100: sai da perda média de chance de vitória por lance, Lance forçado não entra, e lance de partida
     já decidida (97% ou mais para um lado) pesa metade. Um lance sozinho conta no máximo TETO pontos, para um desastre não apagar o resto. Demorar mais para dar mate não tira precisão.
     K e TETO foram ajustados em partidas reais, com a precisão que o Chess.com deu a cada jogador (nota/formas.js). */
  const K = 0.075, TETO = 42, DECIDIDA = 0.97;

  const nota = l => {
    let s = 0, p = 0;
    for (const x of l) {
      s += x.p * Math.min(TETO, x.l);
      p += x.p;
    }
    return p ? 100 * Math.exp(-K * s / p) : null;
  };

  function peso(Chess, a, mv) {
    if (Chess ? so(Chess, mv) : a.lines.length < 2) return 0;
    const p = win(a.lines[0]);
    return p > DECIDIDA || p < 1 - DECIDIDA ? 0.5 : 1;
  }

  function perda(a, b, mv) {
    const top = a.lines[0];
    const d = win(top) - win(b.lines[0]);
    return top.pv && top.pv[0] === mv.from + mv.to + (mv.promotion || '')
      ? 0
      : 100 * Math.max(0, mv.color === 'w' ? d : -d);
  }

  function accuracy(evals, moves, omit, Chess) {
    const out = { w: [], b: [] };
    if (!moves.length) return null;
    for (let i = 0; i < moves.length; i++) {
      if (omit && omit(i)) continue;
      const mv = moves[i];
      const a = evals[i];
      const b = evals[i + 1];
      if (!a || !b || !a.lines[0] || !b.lines[0]) return null;
      out[mv.color].push({ l: perda(a, b, mv), p: peso(Chess, a, mv) });
    }
    return { w: nota(out.w), b: nota(out.b) };
  }

  const api = {
    CLASSES,
    ORDEM,
    TR,
    selo,
    VAL,
    pt,
    win,
    regua,
    LEVE,
    cost,
    hash,
    epd,
    see,
    sacrifice,
    classify,
    comment,
    verdict,
    causa,
    garfo,
    accuracy,
    nota,
    peso,
    perda,
    playLine
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Review = api;
  }
})(typeof self !== 'undefined' ? self : this);
