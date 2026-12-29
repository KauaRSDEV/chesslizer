/* Puzzles: escolhe no seu nível, mede o seu rating, monta o treino do dia e fabrica puzzles novos quando faltam. */
(function (root) {
  const KEY = 'chesslizer-puzzles';
  const $ = id => document.getElementById(id);
  const F = root.Forge;
  const R = root.Review;
  const S = { r: 800, n: 0, ok: 0, run: 0, seen: [], hist: [], th: {}, made: [], day: null };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
  /* b e l: ponto de partida e o que foi resolvido depois, ver junta.js */
  if (!S.b) {
    S.b = root.Junta.inicio(S);
    S.l = [];
  }

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  };

  /* nome na lista, dica antes de resolver e o que dizer depois */
  const TH = {
    mate: ['Xeque-mate', 'Tem mate. Comece pelos xeques.', 'Mate.', 'mates-corredor', 0],
    garfo: [
      'Garfo',
      'Procure um lance que ataca duas coisas ao mesmo tempo.',
      'Foi um garfo: uma peça atacou duas.',
      'taticas-garfo',
      0
    ],
    cravada: [
      'Cravada',
      'Uma peça deles está presa na frente de outra mais importante.',
      'A peça cravada não podia sair.',
      'taticas-cravada',
      0
    ],
    espeto: [
      'Espeto',
      'Ataque a peça mais valiosa e veja quem está atrás dela.',
      'Espeto. A da frente saiu e a de trás caiu.',
      'taticas-espeto',
      0
    ],
    descoberto: [
      'Ataque descoberto',
      'Tire uma peça da frente de outra.',
      'A peça que saiu abriu o ataque da que ficou.',
      'taticas-descoberto',
      0
    ],
    sacrificio: [
      'Sacrifício',
      'O melhor lance entrega material.',
      'Você entregou uma peça e recebeu mais de volta.',
      'taticas-duplo',
      0
    ],
    desvio: [
      'Desvio',
      'Uma peça deles está segurando duas coisas. Tire ela dali.',
      'O defensor foi puxado para longe.',
      'taticas-defensor',
      0
    ],
    atracao: [
      'Atração',
      'Entregue algo para puxar uma peça deles até a casa ruim.',
      'A peça foi puxada para a casa errada.',
      'mates-corredor',
      3
    ],
    presa: [
      'Peça presa',
      'Uma peça deles está quase sem saída.',
      'A peça ficou sem casa para fugir.',
      'plano-pecaruim',
      0
    ],
    intermedio: [
      'Lance intermediário',
      'Antes da captura óbvia, existe um lance que não pode esperar.',
      'O lance no meio do caminho mudou a conta.',
      'taticas-descoberto',
      0
    ],
    defesa: [
      'Defesa',
      'A ameaça deles vem primeiro. Procure o lance que segura.',
      'Você se defendeu e continuou melhor.',
      'taticas-semdefesa',
      3
    ],
    promocao: ['Promoção', 'Olhe para o peão que está perto do fim.', 'O peão chegou.', 'finais-ruptura', 0],
    final: ['Finais', 'Poucas peças. Conte os lances antes de jogar.', '', 'finais-oposicao', 0],
    silencioso: [
      'Lance silencioso',
      'Desta vez não é xeque nem captura.',
      'Sem xeque e sem captura, e mesmo assim não havia defesa.',
      'plano-pecaruim',
      0
    ]
  };
  const EXTRA = {
    corredor: 'Mate do corredor. Os próprios peões trancaram o rei.',
    sufocado: 'Mate sufocado. O rei morreu cercado pelas peças dele.',
    duplo: 'Xeque duplo. Só restava mexer o rei.',
    defensor: 'Primeiro caiu quem defendia, depois a peça.',
    zugzwang: 'Zugzwang. Qualquer lance deles piora a posição.',
    anastacia: 'Este desenho se chama mate de Anastácia: cavalo e torre, com o rei na borda.',
    arabe: 'Este é o mate árabe: o cavalo protege a torre, colada no rei.',
    boden: 'Mate de Boden. Os dois bispos se cruzam na frente do rei.',
    bispos: 'Mate dos dois bispos.',
    gancho: 'Mate do gancho: torre, cavalo e peão, um protegendo o outro.',
    opera: 'Mate da ópera, o mesmo que Morphy deu em Paris.',
    morphy: 'Mate de Morphy: bispo e torre contra o rei no canto.',
    dragonas: 'Mate das dragonas. As duas torres do rei tomaram as saídas dele.',
    andorinha: 'Mate da cauda de andorinha. As peças do próprio rei fecharam a fuga.'
  };
  const tms = t =>
    [
      ...new Set(t.map(
        x => x.startsWith('mate') ? 'mate' : x === 'duplo' ? 'descoberto' : x === 'defensor' ? 'desvio' : x
      ))
    ].filter(x => TH[x]);
  const lead = t =>
    [
      'mate', 'defesa', 'garfo', 'espeto', 'descoberto', 'atracao', 'desvio', 'presa', 'intermedio',
      'promocao', 'sacrificio', 'cravada', 'silencioso', 'final'
    ].find(k => tms(t).includes(k));

  /* ---------- acervo ---------- */
  // 28 mil linhas: cada uma só vira objeto quando é escolhida
  const RAW = (root.PUZ || '').split('\n').filter(Boolean);
  const N = RAW.length;
  const IDS = new Array(N);
  const RT = new Uint16Array(N);
  const MASK = new Uint32Array(N);
  const TK = Object.keys(TH);
  const bit = Object.fromEntries(TK.map((k, i) => [k, 1 << i]));
  const maskOf = {};
  RAW.forEach((l, i) => {
    const a = l.split('|');
    const t = a[4] || '';
    IDS[i] = a[5] || R.hash(a[0]);
    RT[i] = +a[3];
    MASK[i] = maskOf[t] ??= tms(t.split(' ')).reduce((m, k) => m | bit[k], 0);
  });
  const seen = new Set(S.seen);

  const at = i => {
    const [f, s, p, r, t, id] = RAW[i].split('|');
    return { f: f + ' 0 20', s, p, r: +r, t: t ? t.split(' ') : [], id: IDS[i], l: !!id };
  };

  const has = (p, th) => !th || (th === 'jogo' ? !!p.g : tms(p.t).includes(th));
  const fits = (i, th) => th !== 'jogo' && (!th || MASK[i] & bit[th]);

  function count(th, lo = 0, hi = 9999) {
    let n = 0;
    for (let i = 0; i < N; i++) {
      if (RT[i] >= lo && RT[i] <= hi && fits(i, th) && !seen.has(IDS[i])) n++;
    }
    for (const p of S.made) {
      if (p.r >= lo && p.r <= hi && has(p, th) && !seen.has(p.id)) n++;
    }
    return n;
  }

  function counts() {
    const c = Object.fromEntries(TK.map(k => [k, 0]));
    for (let i = 0; i < N; i++) {
      if (!seen.has(IDS[i])) {
        for (let b = 0; b < TK.length; b++) {
          if (MASK[i] & (1 << b)) c[TK[b]]++;
        }
      }
    }
    for (const p of S.made) {
      if (!seen.has(p.id)) {
        for (const t of tms(p.t)) c[t]++;
      }
    }
    return c;
  }

  // sorteia entre os que estão perto do rating pedido, abrindo a faixa até achar o bastante
  function pick(target, th, not = []) {
    const no = new Set(not);
    for (const again of [false, true]) {
      for (const w of [50, 110, 220, 450, 900, 3000]) {
        const l = [];
        const ok = (id, r) => Math.abs(r - target) <= w && !no.has(id) && (again || !seen.has(id));
        for (let i = 0; i < N; i++) {
          if (fits(i, th) && ok(IDS[i], RT[i])) l.push(i);
        }
        for (const p of S.made) {
          if (has(p, th) && ok(p.id, p.r)) l.push(p);
        }
        if (l.length >= (w < 3000 ? 12 : 1)) {
          const x = l[Math.floor(Math.random() * l.length)];
          return typeof x === 'number' ? at(x) : x;
        }
      }
    }
    return th ? pick(target, '', not) : at(0);
  }

  const day = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

  /* passo de lição feito a partir de um puzzle */
  function step(p) {
    const w = p.f.split(' ')[1] === 'w';
    const c = new Chess(p.f);
    const san = p.s.split(' ').map(
      u => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san
    );
    const n = (san.length + 1) / 2;
    const k = lead(p.t);
    const mate = san[san.length - 1].endsWith('#');
    const who = w ? 'Brancas jogam. ' : 'Pretas jogam. ';
    const x =
      who +
      (
        mate ? `Mate em ${n === 1 ? 'um' : n}.`
          : p.g ? 'Isto apareceu numa partida sua. Qual é o lance?'
          : n > 1 ? 'Ache a sequência que ganha.'
          : 'Ache o melhor lance.'
      );
    const ex = p.t.find(t => EXTRA[t]);
    const g = F.mat(c.fen(), w ? 'w' : 'b') - F.mat(p.f, w ? 'w' : 'b');
    const why = [
      ex ? EXTRA[ex] : k ? TH[k][2] : '',
      mate ? ''
        : g > 1 ? `Rendeu ${g} pontos de material.`
        : g === 1 ? 'Rendeu um peão, e a posição está ganha.'
        : 'A posição está ganha.'
    ].filter(Boolean).join(' ');
    return {
      t: 'line',
      fen: p.f,
      x,
      line: san.join(' '),
      note: {},
      why,
      hint: k && !(mate && n === 1) ? TH[k][1] : 'Olhe todos os xeques primeiro.',
      k: 'pz#' + p.id,
      puz: p,
      prev: p.p
    };
  }

  /* ---------- rating ---------- */
  function result(p, score) {
    // 1 sem erro, 0.5 com dica, 0 com erro; só a primeira vez conta
    const first = !seen.has(p.id);
    const d0 = S.r;
    const u = S.l[S.l.length - 1];
    seen.add(p.id);
    S.seen = [...seen].slice(-40000);
    S.l.push([Math.max(Date.now(), u ? u[0] + 1 : 0, S.b.t + 1), p.r, score, +first, tms(p.t)]);
    root.Junta.encolhe(S);
    Object.assign(S, root.Junta.refaz(S.b, S.l));
    save();
    return S.r - d0;
  }

  /* ---------- treino do dia: um tema, do fácil ao difícil ---------- */
  function theme() {
    // o tema em que você acerta menos, sem repetir o de ontem
    const q = counts();
    const c = TK.filter(t => q[t] > 5 && !(S.day && S.day.t === t));
    if (!c.length) return 'mate';

    const sc = t => {
      const a = S.th[t];
      return (a ? (a[0] + 1) / (a[1] + 2) : 0.5) + Math.random() * 0.25 + (a ? Math.min(0.2, a[1] / 60) : 0);
    };

    return c.sort((a, b) => sc(a) - sc(b))[0];
  }

  function daily(extra) {
    // extra: mais um treino no mesmo dia
    const d = day();
    if (!extra && S.day && S.day.d === d && S.day.k) return S.day;
    const t = theme();
    const ids = [];

    const add = (r, th) => {
      const p = pick(r, th, ids);
      if (p) ids.push(p.id);
    };

    for (const x of [-250, -120, 0, 60]) add(S.r + x, t);
    if (count('jogo')) {
      add(S.r, 'jogo');
    } else {
      add(S.r + 120, t);
    }
    const o = { d, t, k: ids, done: false };
    if (extra) {
      o.extra = true;
      return o;
    }
    S.day = o;
    save();
    return o;
  }

  const find = id => S.made.find(p => p.id === id) || (i => i < 0 ? undefined : at(i))(IDS.indexOf(id));

  function dailySteps(o) {
    const L = root.LESSONS.all.find(l => l.id === TH[o.t][3]);
    const s = L && L.steps[TH[o.t][4]];
    const st = o.k.map(find).filter(Boolean).map(step);
    return s ? [{ ...s, k: '' }, ...st] : st;
  }

  /* ---------- fábrica no celular ---------- */
  const smith = {
    w: null,
    job: null,
    on: false,
    last: 0,
    boot(make) {
      if (this.w) return;
      this.w = make();
      this.ready = new Promise(ok => this.up = ok);
      this.w.onmessage = e => {
        const l = String(e.data);
        const j = this.job;
        if (l.startsWith('readyok')) return this.up();
        if (!j) return;
        if (l.startsWith('info ') && l.includes(' pv ') && !/bound/.test(l)) {
          const n = +(/multipv (\d+)/.exec(l) || [0, 1])[1];
          const s = /score (cp|mate) (-?\d+)/.exec(l);
          if (s) {
            j.l[n - 1] = {
              score: s[1] === 'cp' ? Math.max(-3000, Math.min(3000, +s[2]))
                : s[2] > 0 ? 10000 - s[2]
                : -10000 - s[2],
              pv: / pv (.+)$/.exec(l)[1].split(' ')
            };
          }
        } else if (l.startsWith('bestmove')) {
          this.job = null;
          j.ok(j.l.filter(Boolean));
        }
      };
      this.w.onerror = () => this.stop();
      this.w.postMessage('uci');
      this.w.postMessage('setoption name Hash value 16');
      this.w.postMessage('isready');
    },
    async ask(fen, depth, n) {
      await this.ready;
      return new Promise(ok => {
        this.job = { l: [], ok };
        this.w.postMessage('setoption name MultiPV value ' + n);
        this.w.postMessage('position fen ' + fen);
        this.w.postMessage('go depth ' + depth);
      });
    },
    stop() {
      this.on = false;
      const j = this.job;
      this.job = null;
      try { this.w && this.w.terminate(); } catch {}
      this.w = null;
      if (j) j.ok([]);
    }
  };

  async function rate(p) {
    // a Maia diz quantas pessoas de cada rating achariam a solução
    const c = new Chess(p.f);
    const mv = p.s.split(' ');
    const E = [600, 1000, 1400, 1800, 2200, 2600];
    const pr = E.map(() => 1);
    const M = root.Maia;
    try {
      if (!M || M.state === 'dead') throw 0;
      for (let i = 0; i < mv.length; i++) {
        const f = c.fen();
        const m = c.move({ from: mv[i].slice(0, 2), to: mv[i].slice(2, 4), promotion: mv[i][4] });
        if (i % 2) continue;
        for (let e = 0; e < E.length; e++) {
          const l = await M.policy(Chess, f, E[e]);
          const x = l.find(y => y.m.lan === m.lan);
          pr[e] *= x ? x.p : 0.001;
        }
      }
    } catch {
      return Math.round(Math.min(
        2400,
        700 +
        260 * (mv.length - 1) +
        (p.t.includes('sacrificio') ? 250 : 0) +
        (p.t.includes('silencioso') ? 300 : 0)
      ));
    }
    return F.level(E, pr);
  }

  const need = () => count('', S.r - 350, S.r + 350) < 40;

  async function forge(make, busy) {
    // trabalha só enquanto a tela de puzzles está aberta
    if (smith.on || !need()) return;
    smith.on = true;
    smith.boot(make);
    const t0 = Date.now();
    try {
      while (smith.on && !busy() && need() && Date.now() - t0 < 240000) {
        const l = await F.farm(
          Chess,
          (a, b, n) => smith.on ? smith.ask(a, b, n) : [],
          [25, 40, 60, 90][Math.floor(Math.random() * 4)],
          12,
          () => !smith.on || busy()
        );
        for (const p of l) await keep(p);
      }
    } catch (e) {
      console.warn('fábrica', e && e.message);
    }
    smith.stop();
  }

  async function keep(p, g) {
    const id = R.hash(p.f.split(' ').slice(0, 4).join(' '));
    if (seen.has(id) || find(id)) return false;
    const o = { f: p.f, s: p.s, p: p.p, t: p.t, id, r: await rate(p) };
    if (g) o.g = 1;
    S.made.push(o);
    S.made = S.made.filter(x => !seen.has(x.id) || x.g).slice(-400);
    save();
    if (root.Puz.onNew) root.Puz.onNew();
    return true;
  }

  // erros das suas partidas viram puzzles: quem devia punir era o outro lado
  async function fromGame(fens, moves, grades, make) {
    if (smith.on) smith.stop();
    smith.on = true;
    smith.boot(make);
    let n = 0;
    try {
      for (let i = 0; i < moves.length && n < 4; i++) {
        const g = grades[i];
        if (!g || !['mistake', 'blunder', 'miss'].includes(g.k)) continue;
        const p = await F.solve(Chess, (a, b, c) => smith.ask(a, b, c), fens[i + 1], 13);
        if (p && F.good(p, moves[i])) {
          p.p = moves[i].lan;
          if (await keep(p, 1)) n++;
        }
      }
    } catch (e) {
      console.warn(e && e.message);
    }
    smith.stop();
    return n;
  }

  /* ---------- tela ---------- */
  function graph() {
    const h = S.hist;
    const el = $('pzG');
    const W = 320;
    const H = 96;
    el.setAttribute('viewBox', `0 0 ${W} ${H}`);
    el.style.display = h.length < 3 ? 'none' : '';
    if (h.length < 3) return;
    const a = Math.floor(Math.min(...h) / 50) * 50;
    const b = Math.max(a + 100, Math.ceil(Math.max(...h) / 50) * 50);
    const X = i => 4 + (W - 48) * i / (h.length - 1);
    const Y = v => H - 8 - (H - 16) * (v - a) / (b - a);
    const T = v => `<path d="M4 ${Y(v)}H${W - 40}" stroke="#efe9de" stroke-opacity=".1"/><text x="${W}" y="${Y(v) + 4}" text-anchor="end" font-size="13" fill="#938b80">${v}</text>`;
    el.innerHTML =
      T(a) +
      T(b) +
      `<path d="M${h.map((v, i) => X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('L')}" fill="none" stroke="#d9a648" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${X(h.length - 1)}" cy="${Y(h[h.length - 1])}" r="4" fill="#d9a648"/>`;
  }

  const mil = n => String(n).replace(/\B(?=(\d{3})+$)/g, '.');

  function draw() {
    $('pzR').textContent = S.r;
    $('pzS').innerHTML = S.n
      ? `${mil(S.ok)} de ${mil(S.n)} sem erro${S.run > 1 ? `<br>${S.run} seguidos` : ''}`
      : 'Seu rating de puzzles<br>se ajusta nos dez primeiros';
    graph();
    const g = count('jogo');
    const q = counts();
    $('pzMy').hidden = !g;
    $('pzMy').textContent = `Das suas partidas (${g})`;
    $('pzT').innerHTML = Object
      .entries(TH)
      .filter(([k]) => q[k] || S.th[k])
      .map(([k, t]) => {
        const a = S.th[k];
        return `<button data-th="${k}"><span>${t[0]}</span>${a ? `<span class="tb" style="align-self:center"><i style="width:${Math.round(100 * a[0] / a[1])}%"></i></span>` : '<span></span>'}<output>${a ? `${a[0]} de ${a[1]}` : ''}</output></button>`;
      })
      .join('');
    $('pzB').textContent = `${mil(count())} puzzles que você ainda não viu. Quando faltarem no seu nível, o app faz outros sozinho. A maior parte vem do banco aberto do Lichess (CC0).`;
  }

  const dados = () => ({ b: S.b, l: S.l, seen: S.seen, made: S.made, day: S.day });

  function recebe(d) {
    Object.assign(S, d);
    for (const id of S.seen) seen.add(id);
    save();
  }

  root.Puz = {
    dados,
    recebe,
    S,
    TH,
    TH_ART: {
      mate: 'wK',
      garfo: 'wN',
      cravada: 'bB',
      espeto: 'wR',
      descoberto: 'wB',
      sacrificio: 'wQ',
      desvio: 'bR',
      promocao: 'wP',
      final: 'bK',
      silencioso: 'bN',
      atracao: 'wR',
      presa: 'bN',
      intermedio: 'wB',
      defesa: 'wK'
    },
    step,
    pick,
    result,
    daily,
    dailySteps,
    draw,
    day,
    save,
    count,
    counts,
    forge,
    fromGame,
    stop: () => smith.stop(),
    tms,
    IDS,
    at,
    N,
    rate,
    seen
  };
})(self);
