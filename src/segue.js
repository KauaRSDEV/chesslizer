/* Segue a partida pelo que MUDOU no tabuleiro. A cor de cada casa (vazia, branca, preta) o leitor quase nunca erra;
   o tipo da peça ele às vezes confunde. Então quem decide o lance é a mudança de cor nas casas, e o tipo só desempata.
   Casa que o leitor erra sempre (peça alta tapando a de trás) fica anotada e deixa de atrapalhar. */
(function (root) {
  const NC = 13;
  const K = ['', 'P', 'N', 'B', 'R', 'Q', 'K', 'p', 'n', 'b', 'r', 'q', 'k'];
  const IX = Object.fromEntries(K.map((k, i) => [k, i]));
  const cl = c => (!c ? 0 : c < 'a' ? 1 : 2);
  const sq = s => 'abcdefgh'[s % 8] + (8 - (s >> 3));
  const un = q => (8 - q[1]) * 8 + q.charCodeAt(0) - 97;
  const SURE = 0.75;

  const place = fen => {
    const o = [];
    for (const ch of fen.split(' ')[0]) {
      if (ch === '/') {
        continue;
      } else if (ch > '0' && ch < '9') {
        for (let i = 0; i < +ch; i++) o.push('');
      } else {
        o.push(ch);
      }
    }
    return o;
  };

  const dist = (a, b) => Math.max(Math.abs((a >> 3) - (b >> 3)), Math.abs(a % 8 - b % 8));

  const rows = pl => {
    let r = '';
    for (let i = 0; i < 64; i += 8) {
      let n = 0;
      for (let j = 0; j < 8; j++) {
        const c = pl[i + j];
        if (!c) {
          n++;
        } else {
          r += (n || '') + c;
          n = 0;
        }
      }
      r += (n || '') + (i < 56 ? '/' : '');
    }
    return r;
  };

  /* ---------- regras fora do comum: lance que não vale, mas foi feito ---------- */
  // o que a posição vira se a peça for de a para b de qualquer jeito
  function force(Chess, fen, from, to, promo) {
    const f = fen.split(' ');
    const pl = place(fen);
    const a = un(from);
    const b = un(to);
    const p = pl[a];
    if (!p) return null;
    const got = pl[b];
    const w = p < 'a';
    pl[b] = p;
    pl[a] = '';
    if (p.toLowerCase() === 'p' && (b < 8 || b > 55)) {
      pl[b] = w ? (promo || 'q').toUpperCase() : (promo || 'q');
    }
    const r = rows(pl);
    let ca = f[2];
    for (const [s, k] of [['e1', 'KQ'], ['h1', 'K'], ['a1', 'Q'], ['e8', 'kq'], ['h8', 'k'], ['a8', 'q']]) {
      if (from === s || to === s) ca = [...ca].filter(c => !k.includes(c)).join('');
    }
    const after = [
      r,
      w ? 'b' : 'w',
      ca || '-',
      '-',
      got || p.toLowerCase() === 'p' ? 0 : +f[4] + 1,
      +f[5] + (w ? 0 : 1)
    ].join(' ');
    return {
      color: w ? 'w' : 'b',
      from,
      to,
      piece: p.toLowerCase(),
      captured: got ? got.toLowerCase() : undefined,
      before: fen,
      after,
      irr: true,
      flags: got ? 'c' : 'n',
      lan: from + to
    };
  }

  const kingOf = (g, c) => {
    const k = g.findPiece({ type: 'k', color: c });
    return k && k[0];
  };

  const load = (Chess, fen) => {
    const g = new Chess();
    g.load(fen, { skipValidation: true });
    return g;
  };

  // o adversário de quem joga está em xeque? A posição não existe no xadrez e o motor não aceita
  const odd = (Chess, fen) => {
    try {
      const g = load(Chess, fen);
      const t = fen.split(' ')[1];
      const o = t === 'w' ? 'b' : 'w';
      const k = kingOf(g, o);
      return !k || !kingOf(g, t) || g.isAttacked(k, t);
    } catch {
      return true;
    }
  };

  const legalOf = (Chess, fen) => {
    try {
      return load(Chess, fen).moves({ verbose: true }).filter(m => m.captured !== 'k');
    } catch {
      return [];
    }
  };

  // os mesmos lances permitidos, sem calcular a posição escrita de cada um: a busca olha centenas
  const memo = new Map();
  const xs = i => (i >> 4) * 8 + (i & 7);

  function quick(Chess, fen) {
    let r = memo.get(fen);
    if (r) return r;
    r = [];
    try {
      const g = load(Chess, fen);
      const p0 = place(fen);
      for (const m of g._moves()) {
        if (m.captured === 'k' || (m.promotion && m.promotion !== 'q')) continue;
        const a = xs(m.from);
        const b = xs(m.to);
        const pl = p0.slice();
        const w = m.color === 'w';
        pl[b] = m.promotion ? (w ? 'Q' : 'q') : pl[a];
        pl[a] = '';
        if (m.flags & 8) pl[b + (w ? 8 : -8)] = '';
        if (m.flags & 32) {
          pl[b - 1] = pl[b + 1];
          pl[b + 1] = '';
        }
        if (m.flags & 64) {
          pl[b + 1] = pl[b - 2];
          pl[b - 2] = '';
        }
        r.push({ u: sq(a) + sq(b) + (m.promotion || ''), a, b, pl });
      }
    } catch {
      r = [];
    }
    if (memo.size > 300) memo.delete(memo.keys().next().value);
    memo.set(fen, r);
    return r;
  }

  const child = (Chess, fen, u) => {
    const g = load(Chess, fen);
    g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    return g.fen();
  };

  // por que não vale
  function reason(Chess, fen, from, to) {
    const g = load(Chess, fen);
    const p = g.get(from);
    if (!p) return null;
    const turn = fen.split(' ')[1];
    const foe = p.color === 'w' ? 'b' : 'w';
    const t = g.get(to);
    const kq = kingOf(g, p.color);
    const df = to.charCodeAt(0) - from.charCodeAt(0);
    const dr = (to[1] - from[1]) * (p.color === 'w' ? 1 : -1);
    let reach;
    if (p.type === 'p') {
      const mid = from[0] + (+from[1] + (p.color === 'w' ? 1 : -1));
      reach = t
        ? Math.abs(df) === 1 && dr === 1
        : df === 0 && (dr === 1 || (dr === 2 && +from[1] === (p.color === 'w' ? 2 : 7) && !g.get(mid)));
    } else {
      reach = g.attackers(to, p.color).includes(from);
    }
    const was = kq ? g.attackers(kq, foe) : [];
    if (p.color !== turn) return { why: 'turn', piece: p };
    if (t && t.type === 'k') return { why: 'king', piece: p };
    // o desenho do lance está certo, mas há peça no caminho
    const D_ = Math.abs(df);
    const R_ = Math.abs(dr);
    const line = (p.type !== 'b' && (!D_ || !R_)) || (p.type !== 'r' && D_ === R_);
    const slide = 'brq'.includes(p.type) && line;
    if (!reach) {
      return {
        why: p.type === 'k' && D_ === 2 && !dr ? 'castle'
          : slide && !(t && t.color === p.color) ? 'block'
          : 'move',
        piece: p,
        by: was.map(s => ({ s, ...g.get(s) })),
        was: was.length > 0
      };
    }
    // quem ataca o rei depois do lance
    g.remove(from);
    if (t) g.remove(to);
    g.put(p, to);
    const k = p.type === 'k' ? to : kq;
    const by = k ? g.attackers(k, foe).map(s => ({ s, ...g.get(s) })) : [];
    return { why: 'check', piece: p, by, was: was.length > 0 };
  }

  class Segue {
    constructor(Chess) {
      this.Chess = Chess;
      this.cron = new Map();
      this.was = new Set();
      this.set('8/8/8/8/8/8/8/8 w - - 0 1');
      this.wipe();
    }

    wipe() {
      this.hold = null;
      this.cron.clear();
      this.was = new Set();
      this.run = null;
      this.bad = null;
      this.way = null;
    }

    // partida nova ou câmera em outro lugar
    set(fen, prev) {
      this.fen = fen;
      this.prev = prev || null;
      this.pl = place(fen);
      this.hy = null;
      this.bad = null;
      this.way = null;
    }

    expect(fen) {
      if (!this.hold) this.hold = place(fen);
    }

    // primeira olhada: o que não bate com a posição conhecida é erro do leitor naquela casa
    begin(P) {
      const o = this.see(P);
      this.cron.clear();
      let n = 0;
      for (let s = 0; s < 64; s++) {
        if (o.c[s] >= 0 && o.c[s] !== cl(this.pl[s])) {
          this.cron.set(s, o.c[s]);
          n++;
        }
      }
      return n;
    }

    see(P) {
      const c = new Int8Array(64);
      const L = new Float32Array(192);
      for (let s = 0; s < 64; s++) {
        let w = 0, b = 0;
        for (let k = 1; k < 7; k++) {
          w += P[s * NC + k];
          b += P[s * NC + k + 6];
        }
        const v = [P[s * NC], w, b];
        const m = v.indexOf(Math.max(...v));
        c[s] = v[m] > SURE ? m : -1;
        for (let k = 0; k < 3; k++) L[s * 3 + k] = v[k];
      }
      return { c, L, P };
    }

    hyps() {
      if (this.hy) return this.hy;
      const mk = (fen, kind) =>
        legalOf(this.Chess, fen).filter(m => !m.promotion || m.promotion === 'q').map(
          m => ({ kind, u: m.from + m.to + (m.promotion || ''), san: m.san, m, pl: place(m.after) })
        );
      const h = mk(this.fen, 'move');
      if (this.prev) {
        const now = this.pl.join('.');
        h.push(
          { kind: 'back', u: '', pl: place(this.prev) },
          ...mk(this.prev, 'replace').filter(x => x.pl.join('.') !== now)
        );
      }
      for (const x of h) x.ch = this.delta(x.pl);
      return this.hy = h;
    }

    delta(pl) {
      const o = [];
      for (let s = 0; s < 64; s++) {
        if (pl[s] !== this.pl[s]) o.push(s);
      }
      return o;
    }

    // quanto a posição pl combina com o que se vê: casas negadas, casas sem explicação e desempate pelo tipo
    fit(pl, o, D) {
      let no = 0, un_ = 0, dim = 0, v = 0;
      const ex = [];
      for (let s = 0; s < 64; s++) {
        const e = cl(pl[s]);
        const was = cl(this.pl[s]);
        const ch = pl[s] !== this.pl[s];
        if (!ch && !D.has(s)) continue;
        // a casa devia ter mudado de cor e não mudou
        if (o.c[s] === e) {
          if (ch) v += Math.log(o.L[s * 3 + e] + 1e-3);
        } else if (o.c[s] < 0) {
          const x = Math.log(o.L[s * 3 + e] + 1e-3);
          v += x;
          dim++;
          if (x < -2.3) no++;
        } else if (ch && e !== was) {
          if (this.cron.get(s) === o.c[s] && was === o.c[s]) {
            dim++;
            v -= 2;
          } else {
            no++;
          }
        } else {
          un_++;
          ex.push(s);
        }
        if (ch && pl[s]) {
          v += 0.35 * Math.max(-6, Math.log(o.P[s * NC + IX[pl[s]]] / (o.L[s * 3 + e] + 1e-6) + 1e-3));
        }
      }
      return { no, un: un_, dim, v, ex };
    }

    /* recebe uma leitura e devolve: moving | wait | none | move | replace | back | illegal | lost | doubt */
    feed(P, t, still = true) {
      const o = this.see(P);
      const r = this.run;
      let same = !!r && still;
      if (same) {
        for (let s = 0; s < 64; s++) {
          if (o.c[s] >= 0 && r.c[s] >= 0 && o.c[s] !== r.c[s]) {
            same = false;
            break;
          }
        }
      }
      if (!same) {
        this.run = { t, n: 1, c: Int8Array.from(o.c), P: Float32Array.from(P) };
      } else {
        r.n++;
        const k = 1 / Math.min(r.n, 6);
        for (let i = 0; i < P.length; i++) r.P[i] += (P[i] - r.P[i]) * k;
        for (let s = 0; s < 64; s++) {
          if (o.c[s] >= 0) r.c[s] = o.c[s];
        }
      }
      const R = this.run;
      const dt = t - R.t;
      const x = this.see(R.P);
      const D = new Set();
      x.c = R.c;
      if (!still) return { type: 'moving' };
      for (let s = 0; s < 64; s++) {
        const e = cl(this.pl[s]);
        if (x.c[s] < 0) continue;
        if (x.c[s] === e) {
          if (R.n > 2) this.cron.delete(s);
        } else if (this.cron.get(s) !== x.c[s]) D.add(s);
      }
      this.D = D;
      this.at = R.t;
      this.P = R.P;
      if (this.hold) {
        // o lance foi tocado na tela
        if (!D.size) {
          this.hold = null;
        } else if (R.n < 2) {
          return { type: 'wait' };
        } else {
          let b = true;
          for (let s = 0; s < 64 && b; s++) {
            b = x.c[s] < 0 || x.c[s] === cl(this.hold[s]) || this.cron.get(s) === x.c[s];
          }
          if (b) return { type: 'follow' };
          if (dt < 1500) return { type: 'wait' };
          this.hold = null;
          if (D.size < 4) {
            for (const s of D) this.mark(s, x.c[s]);
            return { type: 'none' };
          }
        }
      }
      if (!D.size) {
        this.bad = null;
        if (R.n >= 2) this.way = null;
        return { type: R.n < 2 ? 'wait' : 'none' };
      }
      // duas leituras iguais: não é mão, vale procurar mais fundo
      if (D.size < 14 && R.n < 4) {
        if (R.n === 1) {
          this.trail(o);
        } else if (!this.way || this.way[0].n || !this.way[0].mv.length) this.trail(x, true);
      }
      if (R.n < 2) return { type: 'wait' };
      if (D.size > 20) return { type: dt > 3000 ? 'lost' : 'wait', bad: [...D].map(sq) };
      // 1. um lance permitido explica tudo
      const f = this.hyps().map(h => ({ h, ...this.fit(h.pl, x, D) })).filter(q => !q.no);
      const clean = f.filter(q => !q.un).sort((a, b) => b.v - a.v);
      if (clean.length) {
        const b = clean[0];
        const c2 = clean.find(q => q.h.pl.join() !== b.h.pl.join());
        const gap = c2 ? b.v - c2.v : 99;
        const need = b.h.kind === 'move' ? (b.dim ? 900 : 280) : 1100;
        if (dt >= need && gap > 1.2) return this.take(b.h, x);
        if (dt < need || dt < 2500) return { type: 'wait' };
      }
      const cas = this.castle(x, D);
      if (cas && dt > 2200) return { type: 'castle', ...cas };
      // roque ou captura no meio do caminho: a mão ainda vai voltar
      const half = this.half(x, D);
      // só uma casa mudou. Peça que surge do nada, ou some e fica por isso mesmo, é o leitor sendo enganado pela
      // vizinha
      if (D.size === 1 && !clean.length) {
        const [s] = D;
        const e = cl(this.pl[s]);
        const old = this.was.has(s);
        if (!e && dt > (old ? 700 : 2600)) {
          this.mark(s, x.c[s]);
          return { type: 'none' };
        }
        if (e && x.c[s] && dt > 1800) {
          // captura em que a casa de saída continua parecendo ocupada
          const l = this.hyps()
            .filter(h => h.kind === 'move' && cl(h.pl[s]) === x.c[s] && h.u.slice(2, 4) === sq(s))
            .map(
              h => ({ h, v: Math.log(x.P[s * NC + IX[h.pl[s]]] + 1e-3) + (this.was.has(un(h.u)) ? 2 : 0) })
            )
            .sort((a, b) => b.v - a.v);
          if (l.length && (!l[1] || l[0].v - l[1].v > 1.5)) {
            this.mark(un(l[0].h.u), x.c[s]);
            return this.take(l[0].h, x);
          }
        }
      }
      // 2. explica quase tudo: sobra uma casa que não bate, longe de mão. Precisa de mais tempo parado
      const near = f.filter(q => q.un === 1 && q.h.kind === 'move' && D.size > 1).sort((a, b) => b.v - a.v);
      if (near.length && !clean.length && dt > 1700 && !half) {
        const b = near[0];
        if (!near[1] || b.v - near[1].v > 1.2) {
          const real = this.two(x, D);
          if (real) return real;
          this.mark(b.ex[0], x.c[b.ex[0]]);
          return this.take(b.h, x);
        }
      }
      // 3. dois ou mais lances de uma vez, inclusive por cima de um lance irregular
      if (dt > (D.size > 2 ? 280 : 1000) && !clean.length) {
        let g = this.seek();
        if (g && g.guessed && dt < 1000) return { type: 'wait' };
        g = g || (dt > 1400 && R.n > 2 ? this.seek(true) : null);
        if (!g && D.size > 1 && dt > 1500 && this.tried !== R.t) {
          this.tried = R.t;
          g = this.rescue(x);
        }
        if (g) return g;
      }
      // 4. uma peça só andou, e a regra não deixa
      if (dt > (half ? 5200 : 1500) && !clean.length) {
        const e = this.illegal(x, D);
        if (e) {
          e.at = this.at;
          if (this.strict) return e;
          const nova = !this.bad || this.bad.from + this.bad.to !== e.from + e.to;
          this.bad = e;
          if (nova) this.way = this.base();
          return e;
        }
      }
      if (dt > 6000) return { type: 'doubt', bad: [...D].map(sq), options: this.options(x, D) };
      return { type: 'wait' };
    }

    mark(s, c) {
      this.cron.set(s, c);
      this.was.add(s);
    }

    two(x, D) { return D.size > 2 ? this.seek() : null; }
    take(h, x) { return { type: h.kind, moves: h.u ? [h.u] : [], ok: true, at: this.at }; }

    castle(x, D) {
      // o rei já andou no roque e a torre ficou para trás
      if (D.size !== 2) return null;
      for (const h of this.hyps()) {
        if (
          h.kind === 'move' &&
          h.san[0] === 'O' &&
          x.c[un(h.u.slice(0, 2))] === 0 &&
          x.c[un(h.u.slice(2, 4))] === cl(this.pl[un(h.u)])
        ) {
          const r = h.u[1];
          const big = h.san.startsWith('O-O-O');
          return { from: (big ? 'a' : 'h') + r, to: (big ? 'd' : 'f') + r };
        }
      }
      return null;
    }

    half(x, D) {
      // só o rei andou duas casas, ou só uma peça sumiu
      const d = [...D];
      if (d.length === 1) return true;
      if (d.length !== 2) return false;
      const k = d.find(s => (this.pl[s] || '').toLowerCase() === 'k');
      const z = d.find(s => s !== k);
      return k !== undefined && x.c[k] === 0 && (k >> 3) === (z >> 3) && Math.abs(k - z) === 2;
    }

    /* lances seguidos: guarda os caminhos possíveis e confere cada um com tudo o que a câmera viu desde o último lance certo,
       mesmo que tenha visto só de passagem. O caminho que explica o conjunto ganha. */
    cost(pl, o) {
      // casas que não batem, com teto: mão na frente estraga todos por igual
      let n = 0, v = 0;
      for (let s = 0; s < 64; s++) {
        const e = cl(pl[s]);
        if (o.c[s] < 0) {
          v += Math.min(1, -Math.log(o.L[s * 3 + e] + 0.02) * 0.3);
        } else if (o.c[s] !== e && this.cron.get(s) !== o.c[s]) {
          n++;
        } else if (e && (this.D.has(s) || pl[s] !== this.pl[s])) {
          v -= 0.12 * Math.max(-5, Math.log(o.P[s * NC + IX[pl[s]]] / (o.L[s * 3 + e] + 1e-6) + 1e-3));
        }
      }
      return { n, v: v + Math.min(n, 5) };
    }

    base() {
      const root = { fen: this.fen, mv: [], pl: this.pl, g: 0 };
      const b = !this.strict && this.bad;
      const m = b && force(this.Chess, this.fen, b.from, b.to);
      return m
        ? [{ fen: m.after, mv: [m.lan + '!'], pl: place(m.after), g: 0, irr: 1 }, { ...root, g: 0.6 }]
        : [root];
    }

    trail(o, deep) {
      if (!this.way) this.way = this.base();
      const all = new Map();

      const add = (q, up) => {
        const k = q.pl.join() + q.mv.length % 2 + (q.irr || 0);
        const c = this.cost(q.pl, o);
        q.n = c.n;
        q.g = up;
        q.v = up + c.v;
        const z = all.get(k);
        if (!z || q.v < z.v) all.set(k, q);
      };

      const grow = l => {
        for (const n of l) {
          if (n.mv.length > 15) continue;
          n.fen = n.fen || child(this.Chess, n.from, n.mv[n.mv.length - 1]);
          for (const m of quick(this.Chess, n.fen)) {
            const p = n.mv[n.mv.length - 2];
            if (
              p && p.slice(0, 2) === m.u.slice(2, 4) && p.slice(2, 4) === m.u.slice(0, 2) && !n.ok
            ) continue;
            add({ from: n.fen, mv: [...n.mv, m.u], pl: m.pl, irr: n.irr, w: o }, n.g + 0.7);
          }
        }
      };

      const l0 = this.way.slice(0, 9);
      for (const q of l0) add({ ...q }, q.g);
      grow(l0);
      const top = () => [...all.values()].sort((a, b) => a.v - b.v);
      // nenhum caminho explica: é mão na frente, não conta
      let t = top();
      if (t[0].n) {
        grow(t.filter(q => q.w === o).slice(0, deep === 2 ? 40 : 6));
        t = top();
        if (deep && t[0].n) {
          grow(t.filter(q => q.w === o && q.mv.length > 1).slice(0, 10));
          t = top();
        }
      }
      if (t[0].n > 1 && !deep) return;
      const m = t[0].v;
      this.way = t.slice(0, 12);
      for (const q of this.way) {
        q.g = q.v - m;
        if (!q.n) q.ok = true;
      }
      /* ok: a câmera viu esta posição, então voltar para a casa anterior é lance de verdade */
      if (!this.way.some(q => !q.mv.length)) this.way.push({ ...this.base().pop(), g: 5 });
    }

    // tudo parado e nenhum caminho serve: joga fora o que viu de passagem e procura de novo, só com a imagem de
    // agora
    rescue(x) {
      this.way = null;
      for (let i = 0; i < 3; i++) {
        this.trail(x, 2);
        if (this.way[0].mv.length && !this.way[0].n) break;
      }
      return this.seek(true);
    }

    // parada há mais tempo (calm), só interessam os caminhos que terminam no que se vê agora
    seek(calm) {
      const w = this.way;
      if (!w || !w.length) return null;
      const l = calm ? w.filter(q => !q.n) : w;
      const b = l[0];
      if (!b || !b.mv.length || (b.mv.length === 1 && b.irr) || b.n || b.g - w[0].g > 2.5) return null;
      const o = l.find(q => q.pl.join() !== b.pl.join() || q.mv.length !== b.mv.length);
      if (o && o.g - b.g < 0.9) return null;
      return { type: 'move', moves: b.mv, ok: true, at: this.at, guessed: b.mv.length > 1 };
    }

    illegal(x, D) {
      const d = [...D];
      if (!d.length || d.length > 2) return null;
      const legal = new Set(this.hyps().map(h => h.u.slice(0, 4)));
      let best = null;
      for (const a of d) {
        const p = this.pl[a];
        if (!p || x.c[a] !== 0) continue;
        for (let b = 0; b < 64; b++) {
          if (
            b === a ||
            (d.length === 2 && !D.has(b)) ||
            x.c[b] !== cl(p) ||
            (d.length === 1 && cl(this.pl[b]) !== cl(p) && this.cron.get(b) !== cl(p)) ||
            cl(this.pl[b]) === cl(p)
          ) {
            continue;
          }
          const u = sq(a) + sq(b);
          if (legal.has(u)) continue;
          const v = Math.log(x.P[b * NC + IX[p]] / (x.L[b * 3 + cl(p)] + 1e-6) + 1e-3);
          if (!best || v > best.v) best = { a, b, v, p };
        }
      }
      if (!best) return null;
      const from = sq(best.a);
      const to = sq(best.b);
      const r = reason(this.Chess, this.fen, from, to);
      return r &&
        { type: 'illegal', from, to, piece: best.p, ...r, piece: best.p, bad: [], options: [], at: this.at };
    }

    options(x, D) {
      return this.hyps()
        .filter(h => h.kind === 'move')
        .map(h => {
          const q = this.fit(h.pl, x, D);
          return { kind: 'move', moves: [h.u], san: h.san, v: q.v - 3 * q.no - 3 * q.un };
        })
        .sort((a, b) => b.v - a.v)
        .slice(0, 4);
    }

    // posição da mesa como o leitor a vê, aproveitando tudo o que já se sabia
    table() {
      const x = this.see(this.P || new Float32Array(64 * NC));
      const pl = this.pl.slice();
      const left = [];
      if (!this.D) return pl;
      for (const s of this.D) {
        if (pl[s] && x.c[s] !== cl(pl[s])) left.push(pl[s]);
        if (x.c[s] === 0) pl[s] = '';
      }
      for (const s of this.D) {
        if (x.c[s] > 0) {
          const w = x.c[s] === 1;
          const c = K.slice(1).filter(
            k => (k < 'a') === w && k.toLowerCase() !== 'k' && !((s < 8 || s > 55) && k.toLowerCase() === 'p')
          );
          const kk = w ? 'K' : 'k';
          if (!pl.includes(kk) || pl.indexOf(kk) === s) c.push(kk);
          pl[s] = c.map(
            k => [Math.log(x.P[s * NC + IX[k]] + 1e-3) + (left.includes(k) ? 2.5 : 0), k]
          ).sort((a, b) => b[0] - a[0])[0][1];
          const i = left.indexOf(pl[s]);
          if (i >= 0) left.splice(i, 1);
        }
      }
      return pl;
    }
  }

  const api = { Segue, rows, force, reason, odd, legalOf, quick, place, sq, un, load };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Segue = api;
  }
})(typeof self !== 'undefined' ? self : this);
