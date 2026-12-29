/* ---------- engine ---------- */
function mkWorker() {
  // o wasm vai embutido: o worker recebe os bytes prontos no lugar do download
  const pre =
    'self.fetch=async()=>{const b=atob("' +
    ENGINE_WASM +
    '"),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Response(a,{headers:{"Content-Type":"application/wasm"}})};\n';
  return new Worker(
    URL.createObjectURL(new Blob([pre, ENGINE_JS], { type: 'text/javascript' })) +
    '#' +
    encodeURIComponent('x.wasm')
  );
}

// o bot continua com o motor do aparelho, em que o rating dele foi medido
Bot.boot = (f => function (m) { return f.call(this, m || mkWorker); })(Bot.boot);
// análise: o Stockfish completo do notebook, se houver
const mkBest = () => Elo.motor ? Elo.worker() : mkWorker();
// nós por ms: 30 mil na partida, 84 mil na revisão
const NOS = 42;
const vai = (ms, full) => full ? 'go movetime ' + ms : `go nodes ${ms * NOS} movetime ${ms}`;
const eng = {
  w: null,
  job: null,
  dead: false,
  full: false,
  /* No celular o motor trabalha pouco: na partida, só a conta curta de cada posição; na revisão, uma conta única. O limite é por nós, então
     o gasto não muda com o aparelho quente ou frio, e "ms" vira o teto. O completo, no notebook, chega mais fundo em menos tempo. */
  get curto() { return this.full ? 500 : coach ? 2 * LIVE_MS : LIVE_MS; },
  get quick() {
    return !this.full && view === 'review' ? Math.max(deepMs, LIVE_MS) : this.curto;
  },
  get fundo() { return this.full ? deepMs / 2 : deepMs; },
  /* Onde a nota se decide: antes e depois de um lance que perdeu alguma coisa, e dos lances raros. Só o completo volta a essas posições, com o
     dobro do tempo; medido em nota/duas.js. No motor leve o ganho não paga o gasto. */
  decide(f) {
    if (!this.full || view !== 'review') return false;
    return fens.some(
      (x, i) =>
        x === f &&
        [grades[i - 1], grades[i]].some(
          g =>
            g &&
            g.k !== 'book' &&
            g.k !== 'forced' &&
            (g.loss > 0.015 || g.k === 'great' || g.k === 'brilliant')
        )
    );
  },
  good(f) {
    const e = evals.get(f);
    if (!e || (this.full && !e.sf)) return false;
    return e.ms >= (e.sf ? deepMs / 2 : deepMs) * (this.decide(f) ? 2 : 1);
  },
  swap() {
    this.w && this.w.terminate();
    this.w = null;
    this.job = null;
    this.ready = false;
    this.t0 = 0;
    this.fails = 0;
    if (this.full !== !!Elo.motor) this.dead = false;
    if (live()) this.start();
    if (view === 'review') drawReview();
  },
  start() {
    if (this.w || this.dead) return;
    this.full = !!Elo.motor;
    try { this.w = mkBest(); } catch (e) { return this.fail(); }
    this.w.onerror = () => {
      this.job = null;
      this.t0 = 1;
      this.ready = false;
    };
    this.w.onmessage = e => this.line(String(e.data));
    this.ready = false;
    this.t0 = Date.now();
    this.say('uci');
    this.say('setoption name MultiPV value 2');
    this.say('setoption name Hash value 16');
    this.say('isready');
  },
  fail() {
    this.dead = true;
    this.w = null;
    msg('O Stockfish não abriu neste aparelho. A partida fica gravada, só que sem notas.', true);
  },
  say(s) { this.w && this.w.postMessage(s); },
  line(l) {
    if (l.startsWith('readyok')) {
      this.ready = true;
      return this.next();
    }
    const j = this.job;
    if (!j) return;
    if (l.startsWith('info ') && l.includes(' pv ') && !/bound/.test(l)) {
      const n = +(/multipv (\d+)/.exec(l) || [0, 1])[1];
      const d = +/depth (\d+)/.exec(l)[1];
      const s = /score (cp|mate) (-?\d+)/.exec(l);
      if (!s) return;
      const k = j.fen.split(' ')[1] === 'w' ? 1 : -1;
      j.lines[n - 1] = {
        [s[1]]: s[1] === 'cp' ? R.regua(+s[2] * k, this.full) : +s[2] * k,
        pv: / pv (.+)$/.exec(l)[1].split(' ').slice(0, 10),
        d
      };
      if (n === 1) j.depth = d;
    } else if (l.startsWith('bestmove')) {
      this.job = null;
      this.fails = 0;
      const old = evals.get(j.fen);
      if (j.lines[0] && (!old || (this.full && !old.sf) || j.depth >= old.depth || !j.cut)) {
        evals.set(
          j.fen,
          {
            lines: j.lines.filter(x => x && x.d >= j.depth - 2),
            depth: j.depth,
            ms: j.cut ? (old && !(this.full && !old.sf) ? old.ms : this.curto) : j.ms,
            sf: this.full
          }
        );
      }
      changed(j.fen);
      this.next();
    }
  },
  next() {
    if (!this.ready || this.job || this.dead) return;
    if (!live()) return;
    let fen = fens.find((f, i) => !evals.has(f) && !skip(i));
    let ms = this.quick;
    // na partida, a posição da mesa vem antes das antigas
    if (
      !fen &&
      view === 'play' &&
      this.full &&
      evals.has(fens[fens.length - 1]) &&
      !this.good(fens[fens.length - 1])
    ) {
      fen = fens[fens.length - 1];
      ms = this.fundo;
    }
    if (!fen && (this.full || view === 'review')) {
      fen = fens.find(f => evals.has(f) && !this.good(f));
      ms = this.fundo * (fen && this.decide(fen) ? 2 : 1);
    }
    if (!fen) return;
    const c = new Chess(fen);
    if (c.isGameOver()) {
      evals.set(
        fen,
        {
          lines: [
            c.isCheckmate() ? { mate: 0, won: c.turn() === 'w' ? 'b' : 'w', pv: [] } : { cp: 0, pv: [] }
          ],
          depth: 99,
          ms: 1e9,
          sf: true
        }
      );
      changed(fen);
      return this.next();
    }
    this.job = { fen, ms, lines: [], depth: 0, t: Date.now() };
    this.say('position fen ' + fen);
    this.say(vai(ms, this.full));
  },
  // vigia: se o motor não responder, reinicia e refaz a posição
  watch() {
    if (this.dead || !live()) return;
    const late = this.job
      ? Date.now() - this.job.t > this.job.ms + 6000
      : !this.ready && this.t0 && Date.now() - this.t0 > 30000;
    if (late) {
      if (this.full) return Elo.lost();
      if (++this.fails > 3) return this.fail();
      this.w && this.w.terminate();
      this.w = null;
      this.job = null;
      this.ready = false;
      this.start();
    } else if (this.ready && !this.job) this.next();
  },
  fails: 0,
  t0: 0,
  poke() {
    this.start();
    if (this.job && this.job.ms > this.quick && fens.some((f, i) => !evals.has(f) && !skip(i))) {
      this.job.cut = true;
      this.say('stop');
    } else {
      this.next();
    }
  }
};
setInterval(() => eng.watch(), 2000);

/* posições avulsas, fora da fila da partida: uma depois da outra, no mesmo motor. Devolve a melhor linha de cada uma, pelas brancas */
function avalia(l, ms) {
  return new Promise((ok, no) => {
    const full = !!Elo.motor;
    const w = mkBest();
    const r = [];
    let v = null, foi = false;

    const fim = (f, x) => {
      clearTimeout(t);
      try { w.terminate(); } catch {}
      f(x);
    };

    const t = setTimeout(() => fim(no, Error('demorou')), ms * l.length + 20000);

    const pede = () => {
      v = null;
      w.postMessage('position fen ' + l[r.length]);
      w.postMessage(vai(ms, full));
    };

    w.onerror = () => fim(no, Error('motor'));
    w.onmessage = e => {
      const x = String(e.data);
      const k = (l[r.length] || '').split(' ')[1] === 'w' ? 1 : -1;
      if (x.startsWith('readyok') && !foi) {
        foi = true;
        pede();
      } else if (x.startsWith('info ') && x.includes(' pv ') && !/bound/.test(x)) {
        const s = /score (cp|mate) (-?\d+)/.exec(x);
        if (s) {
          v = {
            [s[1]]: s[1] === 'cp' ? R.regua(+s[2] * k, full) : +s[2] * k,
            pv: / pv (.+)$/.exec(x)[1].split(' ')
          };
        }
      } else if (x.startsWith('bestmove')) {
        if (!v) return fim(no, Error('sem lance'));
        r.push(v);
        r.length < l.length ? pede() : fim(ok, r);
      }
    };
    for (const s of ['uci', 'setoption name MultiPV value 1', 'isready']) w.postMessage(s);
  });
}

const umaVez = (fen, ms) => avalia([fen], ms).then(r => r[0]);

// um erro numa nota não pode travar a fila
function grade(i) {
  try { gradeOne(i); } catch (e) { console.error(e); }
}

function gradeOne(i) {
  if (i < 0 || i >= moves.length) return;
  const inBook = k => BOOK.has(R.hash(R.epd(fens[k + 1])));
  let book = true;
  for (let k = 0; k <= i && book; k++) book = inBook(k);
  if (moves[i].irr) return;
  const ev = [evals.get(fens[i]), evals.get(fens[i + 1])];
  if (!ev[0] || !ev[1]) return;
  const all = [];
  all[i] = ev[0];
  all[i + 1] = ev[1];
  const g = R.classify(Chess, moves, all, i, book, grades[i - 1]);
  if (g) {
    g.text = R.comment(Chess, moves, all, i, g);
    grades[i] = g;
  }
}

let dirty = 0;

function changed(fen) {
  fens.forEach((f, i) => {
    if (f === fen) {
      grade(i - 1);
      grade(i);
      grade(i + 1);
    }
  });
  if (view === 'play') {
    drawLive();
    sayGrade();
    coachStep();
  }
  if (view === 'review' && !dirty) {
    dirty = setTimeout(
      () => {
        dirty = 0;
        drawReview();
      },
      60
    );
  }
}
