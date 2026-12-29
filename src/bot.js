/* Bot por rating, na faixa do Chess.com (250 a 3200).
   Até 2450 quem joga é a Maia-3 (maia.js). O que está aqui cobre os ratings acima disso
   e serve de reserva se a Maia não abrir no aparelho.
   Abaixo do que o Stockfish consegue "se segurar", o bot escolhe entre os lances com uma
   dose de erro (T) medida em partidas entre níveis; acima disso usa o limitador do próprio Stockfish. */
(function (root) {
  /* [rating do app, T]: T maior = mais erros. Medido com calib/cal.py: 60 a 100 partidas entre níveis
     vizinhos, ancoradas no Stockfish limitado a 1320. Os ratings foram casados com a força medida
     da Maia no mesmo nível (calib/maia_match.py). */
  const TABLE = [[250, 200], [1000, 111], [1500, 57], [1834, 40]];
  const TIERS = [
    [600, 'P', 'Escudeiro', 'Está aprendendo. Larga peças e não vê ameaças.'],
    [1000, 'R', 'Guarda da torre', 'Sabe jogar, mas cai em tática simples.'],
    [1400, 'B', 'Feiticeiro da chama', 'Ataca bem e se distrai na defesa.'],
    [1900, 'N', 'Dragão', 'Pune erros. Não deixe peças soltas.'],
    [2400, 'Q', 'Rainha de bronze', 'Erra pouco. Você vai ter de construir a vitória.'],
    [9999, 'K', 'Rei ancião', 'Joga como mestre, ou melhor.']
  ];

  const tier = r => {
    const t = TIERS.find(t => r < t[0]);
    return { piece: t[1], name: t[2], about: t[3] };
  };

  function level(r) {
    const top = TABLE[TABLE.length - 1];
    if (r <= top[0]) {
      let i = 1;
      while (i < TABLE.length - 1 && r > TABLE[i][0]) i++;
      const [a, x] = TABLE[i - 1];
      const [b, y] = TABLE[i];
      const k = Math.max(0, Math.min(1, (r - a) / (b - a)));
      return { T: Math.exp(Math.log(x) + (Math.log(y) - Math.log(x)) * k) };
    }
    const elo = Math.round((r - 840) / 0.7);
    return elo > 3150 ? { full: true } : { elo: Math.max(1320, elo) };
  }

  const BOOK1 = {
    w: ['e2e4', 'e2e4', 'd2d4', 'd2d4', 'c2c4', 'g1f3'],
    e2e4: ['e7e5', 'e7e5', 'c7c5', 'e7e6', 'c7c6'],
    d2d4: ['d7d5', 'd7d5', 'g8f6'],
    c2c4: ['e7e5', 'g8f6'],
    g1f3: ['d7d5', 'g8f6']
  };

  function choose(lines, T, rnd = Math.random) {
    // lines: [{score, move}] do melhor para o pior
    const best = lines[0].score;
    const w = lines.map(l => Math.exp(-(best - l.score) / T));
    let x = rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < lines.length; i++) {
      if ((x -= w[i]) <= 0) return lines[i].move;
    }
    return lines[0].move;
  }

  const Bot = {
    w: null,
    ready: false,
    job: null,
    force: null,
    TABLE,
    tier,
    level,
    choose,
    boot(make) {
      this.make = make || this.make;
      if (this.w) return;
      this.ready = false;
      this.w = this.make();
      this.w.onmessage = e => this.line(String(e.data));
      this.w.onerror = () => this.reset();
      for (const s of ['uci', 'setoption name Hash value 16', 'isready']) this.w.postMessage(s);
    },
    reset() {
      try { this.w && this.w.terminate(); } catch {}
      this.w = null;
      this.ready = false;
    },
    line(l) {
      if (l.startsWith('readyok')) {
        this.ready = true;
        return this.go();
      }
      const j = this.job;
      if (!j || !j.sent) return;
      if (j.lv.T && l.startsWith('info ') && l.includes(' pv ') && !/bound/.test(l)) {
        const n = +(/multipv (\d+)/.exec(l) || [0, 1])[1];
        const s = /score (cp|mate) (-?\d+)/.exec(l);
        if (!s) return;
        const v = s[1] === 'cp' ? +s[2] : (s[2] > 0 ? 3000 - s[2] : -3000 - s[2]);
        j.lines[n - 1] = { score: Math.max(-1200, Math.min(1200, v)), move: / pv (\S+)/.exec(l)[1] };
      } else if (l.startsWith('bestmove')) {
        const l2 = j.lines.filter(Boolean);
        const best = l.split(' ')[1];
        this.done(j.raw ? l2 : j.lv.T && l2.length ? choose(l2, j.lv.T) : best);
      }
    },
    go() {
      const j = this.job;
      if (!j || j.sent || !this.ready) return;
      j.sent = true;
      const o = (n, v) => this.w.postMessage(`setoption name ${n} value ${v}`);
      o('MultiPV', j.lv.T ? 40 : 1);
      o('UCI_LimitStrength', !!j.lv.elo);
      if (j.lv.elo) o('UCI_Elo', j.lv.elo);
      this.w.postMessage('position fen ' + j.fen);
      this.w.postMessage(j.lv.T ? 'go depth ' + (j.raw ? 8 : 5) : 'go movetime ' + (j.lv.full ? 2000 : 700));
    },
    done(m) {
      const j = this.job;
      if (!j) return;
      clearTimeout(j.timer);
      this.job = null;
      j.ok(m);
    },
    cancel() {
      if (this.job) {
        clearTimeout(this.job.timer);
        this.job = null;
        this.reset();
      }
    },
    think(Chess, fen, rating, last, style, sacrifice) {
      const M = root.Maia;
      const me = this.turn = (this.turn || 0) + 1;
      if (M && rating <= M.TOP && M.state !== 'dead' && !(this.force && this.force.length)) {
        const t0 = Date.now();
        const slow = new Promise((_, no) => setTimeout(() => no(Error('demorou')), 45000));
        return Promise
          .race([M.think(Chess, fen, rating, style, sacrifice, f => this.scores(f)), slow])
          .then(u => new Promise(ok => setTimeout(() => ok(u), Math.max(0, 900 - (Date.now() - t0)))))
          .catch(e => {
            console.warn('Bot reserva: ' + e.message);
            return this.turn === me ? this.stock(Chess, fen, rating, last) : null;
          });
      }
      return this.stock(Chess, fen, rating, last);
    },
    // nota do Stockfish para cada lance legal: usada para conferir os lances da Maia nos ratings altos
    scores(fen) {
      this.cancel();
      return new Promise((ok, no) => {
        this.job = { fen, lv: { T: 1 }, raw: true, lines: [], ok };
        this.job.timer = setTimeout(
          () => {
            this.job = null;
            this.reset();
            no(Error('sem conferência'));
          },
          12000
        );
        this.boot();
        this.go();
      });
    },
    stock(Chess, fen, rating, last) {
      this.cancel();
      const legal = new Chess(fen).moves({ verbose: true }).map(m => m.lan);
      return new Promise(ok => {
        if (this.force && this.force.length) {
          const u = this.force.shift();
          return setTimeout(() => ok(u), 250);
        }
        const ply = (+fen.split(' ')[5] - 1) * 2 + (fen.split(' ')[1] === 'b');
        const opt =
          ply < 2 && rating >= 500 && (BOOK1[ply ? last : 'w'] || []).filter(u => legal.includes(u));
        if (opt && opt.length) {
          return setTimeout(() => ok(opt[Math.floor(Math.random() * opt.length)]), 700);
        }
        this.job = { fen, lv: level(rating), lines: [], ok };
        // se o motor falhar, o bot joga um lance legal qualquer em vez de travar a partida
        this.job.timer = setTimeout(
          () => {
            this.reset();
            this.done(legal[Math.floor(Math.random() * legal.length)]);
          },
          15000
        );
        this.boot();
        this.go();
      });
    }
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Bot;
  } else {
    root.Bot = Bot;
  }
})(typeof self !== 'undefined' ? self : this);
