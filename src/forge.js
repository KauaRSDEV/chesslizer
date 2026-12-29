/* Fábrica de puzzles: procura, numa partida, o momento em que só um lance resolve, e segue a linha até a ideia acabar.
   Roda igual aqui (para montar o banco) e no celular (para fazer puzzles novos). */
(function (root) {
  const V = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const wc = s => 2 / (1 + Math.exp(-0.00368208 * Math.max(-1500, Math.min(1500, s)))) - 1;

  const mat = (fen, c) => {
    let v = 0;
    for (const x of fen.split(' ')[0]) {
      if (/[a-z]/i.test(x)) v += ((x < 'a') === (c === 'w') ? 1 : -1) * V[x.toLowerCase()];
    }
    return v;
  };

  const mv = (C, fen, u) =>
    new C(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });
  const MATE = 9000;

  // só há um lance bom? (a segunda opção tem de ser bem pior)
  function only(l) {
    const a = l[0];
    const b = l[1];
    if (!a) return false;
    if (a.score < 180) return false;
    if (!b) return true;
    if (a.score > MATE && b.score > MATE) return false;
    return wc(a.score) - wc(b.score) > (a.score > MATE ? 0.35 : 0.42);
  }

  /* fen: posição de quem vai resolver. ask(fen, depth, linhas) -> [{score, pv}] do ponto de vista de quem joga */
  async function solve(C, ask, fen, depth, max = 6) {
    const me = fen.split(' ')[1];
    const m0 = mat(fen, me);
    const sol = [];
    let f = fen;
    for (let k = 0; k < max; k++) {
      const n = new C(f).moves().length;
      const l = await ask(f, depth, 2);
      if (!l.length) return null;
      // mate em um: aceita qualquer mate, então não precisa ser único
      const m1 = l[0].score === 10000 - 1;
      if (!(m1 || only(l))) {
        if (!k) return null;
        break;
      }
      if (n === 1 && !k) return null;
      const a = mv(C, f, l[0].pv[0]);
      sol.push(a);
      f = a.after;
      const c = new C(f);
      if (c.isGameOver()) break;
      const r = await ask(f, depth, 1);
      if (!r.length) return null;
      const b = mv(C, f, r[0].pv[0]);
      sol.push(b);
      f = b.after;
      if (new C(f).isGameOver()) break;
    }
    while (sol.length % 2 === 0) sol.pop();
    if (!sol.length) return null;
    // lances finais que só recolhem o que já estava ganho não ensinam nada
    while (
      sol.length > 2 &&
      !sol[sol.length - 1].san.endsWith('#') &&
      mat(sol[sol.length - 3].after, me) - m0 >= 3 &&
      !sol[sol.length - 1].captured &&
      !/\+/.test(sol[sol.length - 1].san)
    ) {
      sol.splice(-2);
    }
    const last = sol[sol.length - 1];
    const end = last.after;
    const gain = mat(end, me) - m0;
    const mate = last.san.endsWith('#');
    if (!mate) {
      // confere o ganho depois da melhor resposta
      const r = await ask(end, depth, 1);
      if (!r.length || -r[0].score < 180) return null;
      let g = gain;
      if (r[0].pv[0]) {
        const x = mv(C, end, r[0].pv[0]);
        g = mat(x.after, me) - m0;
      }
      if (g < 1 && !(-r[0].score > 450)) return null;
    }
    const t = themes(C, fen, sol, mate, gain);
    return {
      f: fen,
      s: sol.map(m => m.from + m.to + (m.promotion || '')).join(' '),
      t,
      san: sol.map(m => m.san)
    };
  }

  function themes(C, fen, sol, mate, gain) {
    const T = new Set();
    const me = fen.split(' ')[1];
    const op = me === 'w' ? 'b' : 'w';
    const mine = sol.filter((_, i) => i % 2 === 0);
    const n = mine.length;
    const dir = { b: 1, r: 1, q: 1 };
    if (mate) T.add('mate' + Math.min(n, 5));
    if (sol[sol.length - 1].promotion || mine.some(m => m.promotion)) T.add('promocao');
    const big = fen.split(' ')[0].replace(/[^nbrq]/gi, '').length;
    if (big <= 4) T.add('final');
    const last = sol[sol.length - 1];
    if (mate) {
      const c = new C(last.after);
      const k = c.findPiece({ type: 'k', color: op })[0];
      const back = op === 'w' ? '1' : '8';
      if (last.piece === 'n' && ring(k).every(q => {
          const p = c.get(q);
          return p && p.color === op;
        })) {
        T.add('sufocado');
      } else if (
        k[1] === back &&
        (last.piece === 'r' || last.piece === 'q') &&
        last.to[1] === back &&
        ring(k).filter(q => q[1] !== back).every(q => {
          const p = c.get(q);
          return p && p.color === op;
        })
      ) {
        T.add('corredor');
      }
    }
    mine.forEach((m, i) => {
      const a = new C(m.after);
      const chk = a.inCheck();
      const kq = a.findPiece({ type: 'k', color: op })[0];
      const att = chk ? a.attackers(kq, me) : [];
      if (att.length > 1) T.add('duplo');
      if (chk && !att.includes(m.to)) T.add('descoberto');
      // garfo: a peça que mexeu ataca duas coisas de valor
      if (!m.san.endsWith('#') && i < n - 1 || (n === 1 && !mate)) {
        const h = a.board()
          .flat()
          .filter(
            p =>
              p &&
              p.color === op &&
              p.type !== 'p' &&
              a.attackers(p.square, me).includes(m.to) &&
              (p.type === 'k' || V[p.type] > V[m.piece] || !a.attackers(p.square, op).length)
          );
        if (h.length > 1) T.add('garfo');
      }
      // cravada e espeto
      if (dir[m.piece] && !(mate && i === n - 1)) {
        const L = line(a, m.to, m.piece, op);
        for (const [x, y] of L) {
          if (y.type === 'k' && x.type !== 'p' && x.type !== 'k') {
            T.add('cravada');
          } else if (
            (x.type === 'k' || V[x.type] > V[y.type]) &&
            y.type !== 'p' &&
            y.type !== 'k' &&
            i < n - 1 &&
            sol[2 * i + 2].to === y.square
          ) {
            T.add('espeto');
          }
        }
      }
      // entrega: a peça pode ser capturada com prejuízo na hora
      const rep = sol[2 * i + 1];
      if (rep && rep.to === m.to && rep.captured && V[m.piece] - (m.captured ? V[m.captured] : 0) >= 2) {
        T.add('sacrificio');
      }
      if (!m.captured && !chk && !m.promotion && i < n - 1) T.add('silencioso');
    });
    const f = mine[0];
    if (
      f.captured &&
      f.captured !== 'p' &&
      n <= 2 &&
      !T.has('garfo') &&
      !mate &&
      V[f.captured] > 1 &&
      !new C(fen).attackers(f.to, op).length
    ) {
      T.add('solta');
    }
    if (n >= 2 && sol[1] && mine[1].captured && !mate && f.captured) {
      const d = new C(fen).attackers(mine[1].to, op);
      if (d.includes(f.to)) T.add('defensor');
    }
    if (
      n >= 2 &&
      sol[1] &&
      sol[1].from &&
      !mate &&
      mine[1].captured &&
      new C(fen).attackers(mine[1].to, op).includes(sol[1].from) &&
      sol[1].to === f.to
    ) {
      T.add('desvio');
    }
    return [...T];
  }

  const ring = k => {
    const o = [];
    for (let a = -1; a < 2; a++) {
      for (let b = -1; b < 2; b++) {
        if (a || b) {
          const f = k.charCodeAt(0) + a;
          const r = +k[1] + b;
          if (f > 96 && f < 105 && r > 0 && r < 9) o.push(String.fromCharCode(f) + r);
        }
      }
    }
    return o;
  };

  function line(c, from, type, op) {
    const D = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
    const ds = type === 'q' ? [...D.b, ...D.r] : D[type];
    const o = [];
    for (const [a, b] of ds) {
      let f = from.charCodeAt(0) + a;
      let r = +from[1] + b;
      let x = null;
      while (f > 96 && f < 105 && r > 0 && r < 9) {
        const p = c.get(String.fromCharCode(f) + r);
        if (p) {
          if (p.color !== op) break;
          if (x) {
            o.push([x, { ...p, square: String.fromCharCode(f) + r }]);
            break;
          }
          x = { ...p, square: String.fromCharCode(f) + r };
        }
        f += a;
        r += b;
      }
    }
    return o;
  }

  /* Passa por uma partida e devolve os puzzles dela. fast/deep: profundidade da triagem e da conferência */
  async function mine(C, ask, ucis, fast, deep, stop) {
    const c = new C();
    const out = [];
    let prev = 0, skip = 0;
    for (let i = 0; i < ucis.length; i++) {
      if (stop && stop()) break;
      const u = ucis[i];
      const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      if (c.isGameOver()) break;
      if (i < 7) continue;
      const fen = c.fen();
      const l = await ask(fen, fast, 1);
      if (!l.length) continue;
      const s = l[0].score;
      const was = prev;
      prev = s;
      // o adversário acabou de errar: antes ele não estava perdido, agora está
      if (i > 7 && i >= skip && s > 180 && -was < 150 && wc(s) - wc(-was) > 0.35) {
        const p = await solve(C, ask, fen, deep);
        if (p) {
          p.p = m.lan;
          out.push(p);
          skip = i + 2 * p.san.length;
        }
      }
    }
    return out;
  }

  /* Joga uma partida contra si mesmo olhando só um ou dois lances à frente, e colhe os puzzles.
     Quem joga assim não larga peça à toa, mas cai em toda tática de dois lances: é daí que sai puzzle bom. */
  async function farm(C, ask, T, deep, stop, rnd = Math.random) {
    const c = new C();
    const out = [];
    let prev = 0, skip = 0, last = null;
    for (let i = 0; i < 130 && !c.isGameOver(); i++) {
      if (stop && stop()) break;
      const fen = c.fen();
      const l = await ask(fen, i < 8 ? 5 : 1 + (rnd() < 0.5), 5);
      if (!l.length) break;
      if (i > 9 && i >= skip) {
        const q = await ask(fen, 7, 1);
        if (!q.length) break;
        const s = q[0].score;
        const was = prev;
        prev = s;
        if (s > 180 && -was < 260 && wc(s) - wc(-was) > 0.3) {
          const p = await solve(C, ask, fen, deep);
          if (p && good(p, last)) {
            p.p = last.lan;
            out.push(p);
            skip = i + p.san.length;
          }
        }
        if (Math.abs(s) > 1100 && rnd() < 0.3) break; // partida resolvida: melhor começar outra
      }
      const w = l.map(x => Math.exp(-(Math.min(1500, l[0].score) - Math.min(1500, x.score)) / T));
      let r = rnd() * w.reduce((a, b) => a + b, 0);
      let k = 0;
      while (k < l.length - 1 && (r -= w[k]) > 0) k++;
      const u = l[k].pv[0];
      last = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
    }
    return out;
  }

  // pegar uma peça solta ou recapturar não é puzzle
  const good = (p, last) =>
    p.san.length > 1 ||
    /#/.test(p.san[0]) ||
    (
      !(last.captured && p.s.slice(2, 4) === last.to) &&
      ['garfo', 'descoberto', 'cravada'].some(t => p.t.includes(t))
    );

  // rating do puzzle: onde metade das pessoas acertaria (pr: chance de acerto em cada rating de E)
  function level(E, pr) {
    const q = 0.5;
    if (pr[0] >= q) return Math.max(350, Math.round(E[0] - 260 * (pr[0] - q) / q));
    for (let i = 1; i < E.length; i++) {
      if (pr[i] >= q) {
        return Math.round(E[i - 1] + (E[i] - E[i - 1]) * (q - pr[i - 1]) / Math.max(0.01, pr[i] - pr[i - 1]));
      }
    }
    const l = Math.max(...pr);
    return Math.round(Math.min(3000, E[E.length - 1] - 700 + 900 * (q - l) / q));
  }

  const api = { level, solve, mine, farm, good, themes, wc, mat };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Forge = api;
  }
})(typeof self !== 'undefined' ? self : this);
