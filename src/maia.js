/* Maia-3 (CSSLab, Universidade de Toronto): prevê o lance que uma pessoa daquele rating faria.
   https://github.com/CSSLab/maia3 (AGPLv3) - modelo oficial de 23M do maia-platform-frontend, pesos convertidos para int8. */
(function (root) {
  const PC = 'PNBRQKpnbrqk';
  const mirrorSq = s => s[0] + (9 - s[1]);
  const mirrorUci = u => mirrorSq(u.slice(0, 2)) + mirrorSq(u.slice(2, 4)) + (u[4] || '');

  // a rede enxerga sempre "pelas brancas": com as pretas, espelha o tabuleiro e troca as cores
  function tokens(fen) {
    const t = new Float32Array(768);
    const [pl, turn] = fen.split(' ');
    const b = turn === 'b';
    pl.split('/').forEach((row, r) => {
      let f = 0;
      for (const c of row) {
        if (c > '0' && c < '9') {
          f += +c;
          continue;
        }
        const rank = b ? r : 7 - r;
        t[(rank * 8 + f) * 12 + PC.indexOf(b ? (c < 'a' ? c.toLowerCase() : c.toUpperCase()) : c)] = 1;
        f++;
      }
    });
    return t;
  }

  const sq = s => s.charCodeAt(0) - 97 + (s[1] - 1) * 8;
  const index = u =>
    u[4]
      ? 4096 + (u.charCodeAt(0) - 97) * 32 + (u.charCodeAt(2) - 97) * 4 + 'qrbn'.indexOf(u[4])
      : sq(u) * 64 + sq(u.slice(2));
  // Rapid do Chess.com -> Blitz do Lichess, a escala da Maia (tabela do ChessGoals de 2026; abaixo de 800 é
  // extrapolação)
  const SCALE = [[250, 600], [600, 850], [820, 1030], [1000, 1150], [1400, 1550], [2450, 2600]];
  const TOP = 2450;

  function scale(r) {
    let i = 1;
    while (i < SCALE.length - 1 && r > SCALE[i][0]) i++;
    const [a, x] = SCALE[i - 1];
    const [b, y] = SCALE[i];
    return Math.round(Math.max(600, Math.min(2600, x + (y - x) * (r - a) / (b - a))));
  }

  /* A Maia não calcula variantes, então acima de uns 1700 jogaria abaixo do rating pedido.
     Ali o Stockfish confere: quanto maior o rating, menos ela pode errar (medido em calib/maia_match.py). */
  const CHECK = [[1700, 1500], [2000, 500], [2450, 200]];

  function strict(r) {
    if (r <= CHECK[0][0]) return 0;
    let i = 1;
    while (i < CHECK.length - 1 && r > CHECK[i][0]) i++;
    const [a, x] = CHECK[i - 1];
    const [b, y] = CHECK[i];
    return x * Math.pow(y / x, Math.min(1, (r - a) / (b - a)));
  }

  const STYLES = {
    normal: { n: 'Equilibrado', d: 'Joga como uma pessoa desse rating.' },
    ataque: { n: 'Atacante', d: 'Procura xeques e capturas, e leva as peças para perto do seu rei.' },
    defesa: { n: 'Guardião', d: 'Roca cedo e não gosta de risco.' },
    sacrificio: { n: 'Sacrificador', d: 'Entrega peças para abrir a posição.' }
  };

  // Personalidade: só reforça lances que uma pessoa deste nível já consideraria
  function bias(m, style, king, sacrifice) {
    let w = 1;
    const near = Math.max(Math.abs(m.to.charCodeAt(0) - king.charCodeAt(0)), Math.abs(m.to[1] - king[1]));
    const own = m.color === 'w' ? +m.to[1] <= 4 : +m.to[1] >= 5;
    if (style === 'ataque') {
      if (/[+#]/.test(m.san)) w *= 2.4;
      if (m.captured) w *= 1.5;
      if (m.piece !== 'p' && near <= 2) w *= 1.7;
      if (m.piece === 'p' && !own) w *= 1.35;
    } else if (style === 'defesa') {
      if (m.san.startsWith('O-O')) w *= 3;
      if (own && !m.captured) w *= 1.5;
      if (!own && !m.captured && m.piece !== 'p') w *= 0.6;
    } else if (style === 'sacrificio') {
      if (sacrifice(m)) {
        w *= 5;
      } else if (/\+/.test(m.san)) w *= 1.4;
    }
    return w;
  }

  function choose(moves, o = {}) {
    // moves: [{m, p}]
    // corta os lances que quase ninguém faria
    let l = moves.slice().sort((a, b) => b.p - a.p);
    let c = 0;
    l = l.filter(x => {
      const k = c < 0.97;
      c += x.p;
      return k;
    });
    if (o.style && o.style !== 'normal') {
      l = l.map(x => ({ m: x.m, p: x.p >= 0.01 ? x.p * bias(x.m, o.style, o.king, o.sacrifice) : x.p }));
    }
    let r = (o.rnd || Math.random)() * l.reduce((a, x) => a + x.p, 0);
    for (const x of l) {
      if ((r -= x.p) <= 0) return x.m;
    }
    return l[0].m;
  }

  const Maia = {
    state: 'off',
    w: null,
    n: 0,
    wait: new Map(),
    TOP,
    STYLES,
    tokens,
    index,
    mirrorUci,
    scale,
    strict,
    choose,
    bias,
    load() {
      if (this.p) return this.p;
      this.state = 'loading';
      return this.p = (async () => {
        const get = async u => {
          const r = await fetch(u);
          if (!r.ok) throw Error(u + ' ' + r.status);
          return r.arrayBuffer();
        };

        const [js, mjs, wasm, model] = await Promise.all([
          'ort.js',
          'ortm.js',
          'ort.wasm',
          'maia.onnx'
        ].map(get));
        const src = `let s;onmessage=async e=>{const d=e.data;try{if(d.wasm){ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=d.wasm;ort.env.wasm.wasmPaths={mjs:d.mjs};s=await ort.InferenceSession.create(d.model,{executionProviders:['wasm']});postMessage({ready:1});}
          else{const T=(a,n)=>new ort.Tensor('float32',a,n),o=await s.run({tokens:T(d.t,[1,64,12]),elo_self:T([d.a],[1]),elo_oppo:T([d.b],[1])},['logits_move']);postMessage({id:d.id,l:o.logits_move.data})}}catch(x){postMessage({id:d.id,err:String(x&&x.message||x)})}}`;
        this.w = new Worker(URL.createObjectURL(new Blob([js, '\n', src], { type: 'text/javascript' })));
        await new Promise((ok, no) => {
          this.w.onerror = e => no(Error(e.message || 'worker'));
          this.w.onmessage = e => e.data.ready ? ok() : no(Error(e.data.err));
          this.w.postMessage(
            { wasm, model, mjs: URL.createObjectURL(new Blob([mjs], { type: 'text/javascript' })) },
            [wasm, model]
          );
        });
        this.w.onmessage = e => {
          const q = this.wait.get(e.data.id);
          if (!q) return;
          this.wait.delete(e.data.id);
          e.data.err ? q.no(Error(e.data.err)) : q.ok(e.data.l);
        };
        this.w.onerror = () => {
          this.state = 'dead';
          for (const q of this.wait.values()) q.no(Error('worker'));
          this.wait.clear();
        };
        this.state = 'ready';
      })().catch(e => {
        this.state = 'dead';
        this.why = String(e.message || e);
        console.warn('Maia indisponível: ' + this.why);
      });
    },
    async policy(Chess, fen, elo, oppo) {
      await this.load();
      if (this.state !== 'ready') throw Error('sem Maia');
      const id = ++this.n;
      const l = await new Promise((ok, no) => {
        this.wait.set(id, { ok, no });
        this.w.postMessage({ id, t: tokens(fen), a: elo, b: oppo || elo });
      });
      const b = fen.split(' ')[1] === 'b';
      const ms = new Chess(fen).moves({ verbose: true });
      const v = ms.map(
        m =>
          l[index(b ? mirrorUci(m.from + m.to + (m.promotion || '')) : m.from + m.to + (m.promotion || ''))]
      );
      const mx = Math.max(...v);
      const e = v.map(x => Math.exp(x - mx));
      const s = e.reduce((a, x) => a + x, 0);
      return ms.map((m, i) => ({ m, p: e[i] / s }));
    },
    async think(Chess, fen, rating, style, sacrifice, scores) {
      const e = scale(rating);
      const T = scores && strict(rating);
      let l = await this.policy(Chess, fen, e);
      if (T) {
        try {
          const sc = new Map((await scores(fen)).map(x => [x.move, x.score]));
          const best = Math.max(...sc.values());
          l = l.map(
            x => ({
              m: x.m,
              p: x.p * Math.exp(-(best - (sc.get(x.m.from + x.m.to + (x.m.promotion || '')) ?? -1200)) / T)
            })
          );
          const s = l.reduce((a, x) => a + x.p, 0);
          l = l.map(x => ({ m: x.m, p: x.p / s }));
        } catch (x) {
          console.warn(x.message);
        }
      }
      const k = new Chess(fen);
      const foe = k.turn() === 'w' ? 'b' : 'w';
      const king = k.findPiece({ type: 'k', color: foe })[0];
      const m = choose(l, { style, king, sacrifice });
      return m.from + m.to + (m.promotion || '');
    }
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Maia;
  } else {
    root.Maia = Maia;
  }
})(typeof self !== 'undefined' ? self : this);
