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

  // o rei ataca, mas só ganha o que está sem defesa
  const forca = k => k === 'k' ? 99 : VAL[k];

  /* peças que o lance ataca de uma vez e que valem o golpe: o rei, algo mais caro que o atacante ou algo sem defesa */
  function garfo(Chess, m) {
    /* quem deu o garfo pode ser capturado */
    const c = new Chess(m.after);
    const foe = m.color === 'w' ? 'b' : 'w';
    const v = forca(m.promotion || m.piece);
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

  /* ---------- para que serve um lance ----------
     Uma frase curta, conferida no tabuleiro, sobre o que o lance faz: { k: tipo, t: 'que crava o cavalo de c6 na dama' }. Descreve o lance, não
     promete que seja só por isso que ele é o melhor. Sem nada certo a dizer, devolve null. */
  const casas = c => c.board().flat().filter(Boolean);
  const RETAS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const raios = t => t === 'r' ? RETAS : t === 'b' ? DIAG : t === 'q' ? [...RETAS, ...DIAG] : [];
  const aqui = p => `${NAME[p.type]} de ${p.square}`;
  const nele = p => com('n', p.type);

  // as duas primeiras peças em cada direção de quem anda em linha
  function linhas(c, de, t) {
    const x = de.charCodeAt(0);
    const y = +de[1];
    return raios(t).map(([dx, dy]) => {
      const l = [];
      for (let k = 1; k < 8 && l.length < 2; k++) {
        const u = x + dx * k;
        const v = y + dy * k;
        if (u < 97 || u > 104 || v < 1 || v > 8) break;
        const q = String.fromCharCode(u) + v;
        const p = c.get(q);
        if (p) l.push({ ...p, square: q });
      }
      return l;
    }).filter(l => l.length === 2);
  }

  const mateEm1 = c => c.moves().find(m => m.endsWith('#'));

  // quanto o lado da vez ganha nessa casa, sem gerar lance nenhum quando ele nem ataca a casa
  const cai = (Chess, c, q) => c.attackers(q, c.turn()).length ? see(Chess, c.fen(), q) : 0;
  const papeis = new Map();

  function papel(Chess, m, pv, ant) {
    // ant: o lance anterior
    const k = [m.before, m.lan, ant ? ant.lan : '', ...(pv || []).slice(0, 6)].join();
    if (!papeis.has(k)) {
      if (papeis.size > 800) papeis.clear();
      papeis.set(k, acha(Chess, m, pv, ant));
    }
    return papeis.get(k);
  }

  function passado(c, q, cor) {
    const f = q.charCodeAt(0);
    return !casas(c).some(
      p =>
        p.type === 'p' &&
        p.color !== cor &&
        Math.abs(p.square.charCodeAt(0) - f) < 2 &&
        (cor === 'w' ? +p.square[1] > +q[1] : +p.square[1] < +q[1])
    );
  }

  function acha(Chess, m, pv, ant) {
    // pv: a linha do motor a partir do lance, para não anunciar um ganho que ela desmente
    const eu = m.color;
    const foe = eu === 'w' ? 'b' : 'w';
    const s = eu === 'w' ? 1 : -1;
    const t = m.promotion || m.piece;
    if (m.san.endsWith('#')) return null;
    if (m.promotion) return { k: 'promove', t: 'que promove o peão' };
    const c0 = new Chess(m.before);
    const c1 = new Chess(m.after);
    const xeque = c1.inCheck();
    const vez = xeque ? null : new Chess(troca(m.after)); // se ele pudesse jogar de novo
    const antes = c0.inCheck() ? null : new Chess(troca(m.before)); // se o outro jogasse agora
    const L = playLine(Chess, m.before, pv, 6).san;
    const fim = L[2 * Math.floor(L.length / 2) - 1];
    const ganha = fim ? (material(fim.after) - material(m.before)) * s : 0;
    const segura = cai(Chess, c1, m.to) <= 0; // a peça não cai na casa nova
    const livre = p => !c1.attackers(p.square, foe).length;
    const vale = (p, v) => p.type === 'k' || VAL[p.type] > v || livre(p);
    const alvo = p => p.color === foe && p.type !== 'p';
    const relativa = n => eu === 'w' ? n : 9 - n;
    const casa = relativa(+m.to[1]);

    /* mate no ar */
    if (antes) {
      const x = mateEm1(antes);
      if (x && !mateEm1(c1)) return { k: 'evita', t: `que impede ${pt(x).replace('#', '')} mate` };
    }
    if (vez) {
      const x = mateEm1(vez);
      // se o mate já estava à mão, este lance não criou a ameaça
      if (x && !mateEm1(c0)) return { k: 'ameacam', t: `que ameaça ${pt(x).replace('#', '')} mate` };
    }

    /* golpes */
    const f = garfo(Chess, m);
    if (f) return { k: 'garfo', t: `garfo ${alvos(f)}` };
    if (segura) {
      const era = new Set(linhas(c0, m.from, m.piece).map(([a, b]) => a.square + b.square));
      for (const [a, b] of linhas(c1, m.to, t)) {
        if (!alvo(a) || !alvo(b) || era.has(a.square + b.square)) continue;
        // quem está na frente pode capturar o atacante
        if (c1.attackers(m.to, foe).includes(a.square)) continue;
        if (a.type !== 'k' && (b.type === 'k' || (VAL[b.type] > VAL[a.type] && VAL[b.type] > VAL[t]))) {
          return { k: 'cravada', t: `que crava ${aqui(a)} ${nele(b)}` };
        }
        if (
          (a.type === 'k' || (VAL[a.type] > VAL[t] && VAL[a.type] > VAL[b.type])) &&
          b.type !== 'k' &&
          (VAL[b.type] > VAL[t] || livre(b))
        ) {
          return {
            k: 'espeto',
            t: a.type === 'k'
              ? `que dá xeque com ${aqui(b)} atrás do rei`
              : `que ataca ${aqui(a)} com ${NAME[b.type]} logo atrás`
          };
        }
      }
    }
    for (const p of casas(c1)) {
      if (p.color !== eu || p.square === m.to || !raios(p.type).length) continue;
      const q = casas(c1).find(
        z =>
          alvo(z) &&
          vale(z, VAL[p.type]) &&
          c1.attackers(z.square, eu).includes(p.square) &&
          !c0.attackers(z.square, eu).includes(p.square)
      );
      if (q && c0.get(p.square)) {
        return {
          k: 'descoberto',
          t: q.type === 'k'
            ? `que abre xeque ${com('d', p.type)} de ${p.square}`
            : `que abre o ataque ${com('d', p.type)} de ${p.square} sobre ${aqui(q)}`
        };
      }
    }

    /* material */
    if (ant && ant.captured && ant.to === m.to) return null; // só retoma o que o outro capturou
    if (m.captured && ganha >= 1 && cai(Chess, c0, m.to) >= 1) {
      return { k: 'captura', t: `que ganha ${ganha >= VAL[m.captured] ? UM[m.captured] : 'material'}` };
    }
    if (m.captured === 'q' && m.piece === 'q') return { k: 'troca', t: 'que troca as damas' };

    /* socorro: uma peça que ia cair */
    if (antes) {
      for (const p of casas(c0)) {
        if (p.color !== eu || p.type === 'k' || p.type === 'p') continue;
        if (p.square === m.from) {
          if (!m.captured && segura && cai(Chess, antes, p.square) >= 2) {
            return { k: 'foge', t: `que tira ${NAME[p.type]} do ataque` };
          }
        } else if (segura && cai(Chess, antes, p.square) >= 2 && cai(Chess, c1, p.square) < 1) {
          return { k: 'protege', t: `que protege ${aqui(p)}` };
        }
      }
    }

    /* ameaça simples */
    if (segura) {
      const a = casas(c1).filter(
        p =>
          alvo(p) &&
          p.type !== 'k' &&
          c1.attackers(p.square, eu).includes(m.to) &&
          !c0.attackers(p.square, eu).includes(m.from) &&
          (VAL[p.type] > forca(t) || livre(p))
      ).sort((x, y) => VAL[y.type] - VAL[x.type])[0];
      if (a) {
        return { k: 'ataca', t: `que ataca ${aqui(a)}${VAL[a.type] <= forca(t) ? ', sem defesa' : ''}` };
      }
    }

    /* peões passados */
    if (m.piece === 'p' && casa >= 5 && segura && passado(c1, m.to, eu)) {
      return {
        k: 'passado',
        t: casa === 7 ? 'que deixa o peão a um passo de promover' : 'que avança o peão passado'
      };
    }
    const para = casas(c1).find(
      p =>
        p.type === 'p' &&
        p.color === foe &&
        p.square[0] === m.to[0] &&
        +p.square[1] - +m.to[1] === s &&
        relativa(+p.square[1]) <= 4 &&
        passado(c1, p.square, foe)
    );
    if (para) return { k: 'para', t: `que para o peão passado de ${para.square}` };

    /* o que se faz numa posição calma */
    if (m.san.startsWith('O-O')) return { k: 'roque', t: 'que põe o rei em segurança' };
    if (m.piece === 'r' && !m.captured) {
      const col = c => q => !casas(c).some(p => p.type === 'p' && p.square[0] === q[0]);
      if (casa === 7) {
        return { k: 'setima', t: `que leva a torre à ${eu === 'w' ? 'sétima' : 'segunda'} fileira` };
      }
      if (m.to[0] !== m.from[0] && col(c1)(m.to)) {
        return { k: 'coluna', t: `que ocupa a coluna ${m.to[0]}, aberta` };
      }
    }
    const lance = +m.before.split(' ')[5];
    if (!m.captured && lance <= 12 && 'nb'.includes(m.piece) && relativa(+m.from[1]) === 1) {
      return { k: 'desenvolve', t: `que desenvolve ${NAME[m.piece]}` };
    }
    if (!m.captured && lance <= 10 && m.piece === 'p' && 'de'.includes(m.to[0]) && casa === 4) {
      return { k: 'centro', t: 'que ocupa o centro' };
    }
    return null;
  }

  // os que explicam por que se ganha material
  const FORTE = new Set(
    ['ameacam', 'garfo', 'cravada', 'espeto', 'descoberto', 'captura', 'ataca', 'promove']
  );

  // "Td1" vira "Td1, que ocupa a coluna d, aberta"
  const junto = (Chess, m, pv, ant) => {
    const p = papel(Chess, m, pv, ant);
    return p ? `${pt(m.san)}, ${p.t}` : pt(m.san);
  };

  // o melhor lance, com o que ele faz, a não ser que o lance jogado fizesse a mesma coisa
  const melhor = (Chess, m, pv, mv, ant) => {
    const p = papel(Chess, m, pv, ant);
    const q = p && papel(Chess, mv, null, ant);
    return p && !(q && q.t === p.t) ? `${pt(m.san)}, ${p.t}` : pt(m.san);
  };

  /* o que o lance ruim estragou, quando não há golpe nenhum. Só para perda pequena: numa capivarada, um detalhe desses enganaria */
  function deslize(Chess, mv, r) {
    const eu = mv.color;
    const c0 = new Chess(mv.before);
    const c1 = new Chess(mv.after);
    const roca = f => (f.split(' ')[2].match(eu === 'w' ? /[KQ]/g : /[kq]/g) || []).length;
    if (!mv.san.startsWith('O-O') && 'kr'.includes(mv.piece) && roca(mv.before) && !roca(mv.after)) {
      return 'O rei perde o direito de rocar.';
    }
    if (
      r &&
      r.captured &&
      r.to === mv.to &&
      'nb'.includes(mv.piece) &&
      mv.captured === 'n' &&
      mv.piece === 'b' &&
      casas(c0).filter(p => p.color === eu && p.type === 'b').length === 2
    ) {
      return 'Troca um bispo por um cavalo e abre mão do par de bispos.';
    }
    if (mv.piece === 'p' && !mv.captured) {
      const rei = casas(c1).find(p => p.color === eu && p.type === 'k').square;
      const fila = eu === 'w' ? 1 : 8;
      if (
        +rei[1] === fila &&
        'abcgh'.includes(rei[0]) &&
        !roca(mv.after) &&
        Math.abs(rei.charCodeAt(0) - mv.to.charCodeAt(0)) < 2 &&
        Math.abs(+mv.from[1] - fila) === 1 &&
        casas(c1).some(p => p.color !== eu && p.type === 'q')
      ) {
        return 'O lance tira um peão da frente do próprio rei.';
      }
    }
    return '';
  }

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
        const z = papel(Chess, r, e.pv, mv);
        o.k = z && ['cravada', 'espeto', 'descoberto'].includes(z.k) ? z.k : 'conta';
        o.t = `Depois de ${z && FORTE.has(z.k) ? junto(Chess, r, e.pv, mv) : pt(r.san)}, a sequência custa ${-perdeu} pontos de material.`;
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
        const z = papel(Chess, m, top.pv);
        k = 'contap';
        o.bom = z && FORTE.has(z.k)
          ? `Melhor era ${B}, ${z.t}. A sequência ganha ${ganha} pontos de material.`
          : `Melhor era ${B}, que ganha ${ganha} pontos de material.`;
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
      } else if (bestS) {
        const x = lostMate ? '' : melhor(Chess, best, a.lines[0].pv, mv, moves[i - 1]);
        out.push(lostMate ? `Com ${bestS} havia mate em ${wasMate}.` : `Melhor era ${x}.`);
        if (!r.motivo && x !== bestS) r.motivo = `Melhor era ${x}.`;
      }
      if (!(c && c.t) && !(e.mate !== undefined && e.mate * sgn < 0)) {
        const d = !lostMate && r.loss <= 0.12 ? deslize(Chess, mv, reply) : '';
        if (d) {
          out.splice(1, 0, d);
          r.motivo = [d, r.motivo].filter(Boolean).join(' ');
        }
        if (reply) out.push(`A resposta mais forte é ${junto(Chess, reply, e.pv, mv)}.`);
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
    papel,
    deslize,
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
