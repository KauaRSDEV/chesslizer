{
const $ = id => document.getElementById(id), R = Review, V = Vision, C = R.CLASSES;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const LIVE_MS = 700;
let deepMs = 2000, view = 'setup', idx = 0, flipL = false, flipR = false, sel = null, fromVideo = false;

/* ---------- partida ---------- */
let game, moves, fens, grades, names = { w: 'Brancas', b: 'Pretas' }, result = '*';
const evals = new Map(); // fen -> {lines, depth, ms}
let begun = ''; // posição de partida, quando não é a inicial
const ply = i => i + (fens[0].split(' ')[1] === 'b' ? 1 : 0); // lances das pretas contam como ímpares mesmo numa posição montada
function newGame(fen) { begun = fen || ''; game = fen ? new Chess(fen) : new Chess(); moves = []; fens = [game.fen()]; grades = []; result = '*'; idx = 0; }
newGame();
const SD = Sound, native = SD.native, notesOn = () => SD.S.notes && (!coach || coachFb());
let coach = null; // treino com o mentor: {m: dicas | feedback | ambos | pedir}
const coachFb = () => coach && (coach.m === 'feedback' || coach.m === 'ambos'), coachTip = () => coach && (coach.m === 'dicas' || coach.m === 'ambos'), live = () => view === 'play' || view === 'review';
let bot = null, pending = null, thinking = '', botLog = {}, clk = null, over = null; // bot: {r, c}; pending: lance que o bot escolheu e que ainda não foi feito no tabuleiro
const nm = c => c === 'w' ? names.w : names.b, ended = () => over || game.isGameOver();
const botTurn = () => bot && !ended() && game.turn() === bot.c;
/* lance que a regra não deixa, mas que ficou no tabuleiro: "b4d5!"; posição ajustada pela câmera: "=" e a posição */
const G = Segue; let oddly = new Map();
const skip = i => { if (!moves.some(m => m.irr)) return false; const f = fens[i]; if (!oddly.has(f)) oddly.set(f, G.odd(Chess, f)); return oddly.get(f); }; // posição impossível: o motor não analisa
const evAt = i => evals.get(fens[i]) || (i > 0 && skip(i) ? evAt(i - 1) : undefined), code = m => m.set ? '=' + m.after : m.from + m.to + (m.promotion || '') + (m.irr ? '!' : '');
function irregular(uci) {
  const last = fens[fens.length - 1]; let m;
  if (uci[0] === '=') { const a = G.place(last), b = G.place(uci.slice(1)), d = a.map((p, i) => p !== b[i] ? V.sq(i) : '').filter(Boolean), w = last.split(' ')[1]; m = { color: w, from: d[0] || 'a1', to: d[1] || d[0] || 'a1', before: last, after: uci.slice(1), irr: true, set: true, san: 'posição ajustada', flags: '', lan: '' }; }
  else { m = G.force(Chess, last, uci.slice(0, 2), uci.slice(2, 4)); if (!m) return null; m.san = (m.piece === 'p' ? m.captured ? m.from[0] : '' : m.piece.toUpperCase()) + (m.captured ? 'x' : '') + m.to; }
  try { game = G.load(Chess, m.after); } catch { return null; } return m;
}
function push(uci) {
  let m; if (uci[0] === '=' || uci.endsWith('!')) { m = irregular(uci); if (!m) return null; } else try { m = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' }); } catch { return null; }
  moves.push(m); fens.push(m.after); grades.push(null); grade(moves.length - 1); store(); Filme.Rec.lance(moves.length); return m; // a posição pode já ter sido analisada em outra partida
}
function pop() { if (!moves.length) return; if (clk) clk.undo(); const m = moves.pop(); fens.pop(); grades.pop(); Filme.Rec.volta(moves.length); let ok = false; if (!m.irr) try { ok = !!game.undo(); } catch {} if (!ok) game = G.load(Chess, fens[fens.length - 1]); store(); }
function pgnText() {
  
  const g = Partidas.acha(gid), d = new Date(g ? g.em : Date.now()), z = n => String(n).padStart(2, '0');
  const tags = { Event: 'Partida na mesa', Date: `${d.getFullYear()}.${z(d.getMonth() + 1)}.${z(d.getDate())}`, White: names.w, Black: names.b, Result: result, ...(begun ? { SetUp: '1', FEN: begun } : {}) };
  const txt = l => l.map((m, i) => (ply(i) % 2 ? (i ? '' : '1... ') : ply(i) / 2 + 1 + '. ') + m.san), all = txt(moves), k = moves.findIndex(m => m.irr); // PGN não aceita lance irregular: dali em diante a sequência vai como anotação
  return Object.entries(tags).map(([k, v]) => `[${k} "${v.replace(/["\\]/g, '')}"]`).join('\n') + '\n\n' + (k < 0 ? all.join(' ') : `${all.slice(0, k).join(' ')} { ${all[k]} foi um lance irregular. A partida seguiu assim: ${all.slice(k).join(' ')} }`) + ' ' + result;
}
let keep = true; // exemplo e PGN colado não apagam a última partida jogada
let gid = '', velha = false, volta = '', origem = '', elos = null; // gid liga a partida à gravação dela; velha: aberta da lista de partidas, não é a que está em andamento
function store() { if (keep) try { localStorage.setItem('xadrez-mesa', JSON.stringify({ g: gid, fen: begun, m: moves.map(code), names, result, bot, clk: clk && { base: clk.base, inc: clk.inc, left: { w: clk.remaining('w', performance.now()), b: clk.remaining('b', performance.now()) } } })); } catch {} }
function stored() { try { const s = JSON.parse(localStorage.getItem('xadrez-mesa')); return s && s.m && s.m.length ? s : null; } catch { return null; } }

/* ---------- engine ---------- */
function mkWorker() { // o wasm vai embutido: o worker recebe os bytes prontos no lugar do download
  const pre = 'self.fetch=async()=>{const b=atob("' + ENGINE_WASM + '"),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return new Response(a,{headers:{"Content-Type":"application/wasm"}})};\n';
  return new Worker(URL.createObjectURL(new Blob([pre, ENGINE_JS], { type: 'text/javascript' })) + '#' + encodeURIComponent('x.wasm'));
}
Bot.boot = (f => function (m) { return f.call(this, m || mkWorker); })(Bot.boot); // o bot continua com o motor do aparelho, em que o rating dele foi medido
const mkBest = () => Elo.motor ? Elo.worker() : mkWorker(); // análise: o Stockfish completo do notebook, se houver
const NOS = 42, vai = (ms, full) => full ? 'go movetime ' + ms : `go nodes ${ms * NOS} movetime ${ms}`; // nós por ms: 30 mil na partida, 84 mil na revisão
const eng = {
  w: null, job: null, dead: false, full: false,
  /* No celular o motor trabalha pouco: na partida, só a conta curta de cada posição; na revisão, uma conta única. O limite é por nós, então
     o gasto não muda com o aparelho quente ou frio, e "ms" vira o teto. O completo, no notebook, chega mais fundo em menos tempo. */
  get curto() { return this.full ? 500 : coach ? 2 * LIVE_MS : LIVE_MS; },
  get quick() { return !this.full && view === 'review' ? Math.max(deepMs, LIVE_MS) : this.curto; },
  get fundo() { return this.full ? deepMs / 2 : deepMs; },
  good(f) { const e = evals.get(f); return !!e && e.ms * (e.sf ? 2 : 1) >= deepMs && (e.sf || !this.full); },
  swap() { this.w && this.w.terminate(); this.w = null; this.job = null; this.ready = false; this.t0 = 0; this.fails = 0; if (this.full !== !!Elo.motor) this.dead = false; if (live()) this.start(); if (view === 'review') drawReview(); },
  start() {
    if (this.w || this.dead) return;
    this.full = !!Elo.motor; try { this.w = mkBest(); } catch (e) { return this.fail(); }
    this.w.onerror = () => { this.job = null; this.t0 = 1; this.ready = false; }; this.w.onmessage = e => this.line(String(e.data));
    this.ready = false; this.t0 = Date.now(); this.say('uci'); this.say('setoption name MultiPV value 2'); this.say('setoption name Hash value 16'); this.say('isready');
  },
  fail() { this.dead = true; this.w = null; msg('O Stockfish não abriu neste aparelho. A partida fica gravada, só que sem notas.', true); },
  say(s) { this.w && this.w.postMessage(s); },
  line(l) {
    if (l.startsWith('readyok')) { this.ready = true; return this.next(); }
    const j = this.job; if (!j) return;
    if (l.startsWith('info ') && l.includes(' pv ') && !/bound/.test(l)) {
      const n = +(/multipv (\d+)/.exec(l) || [0, 1])[1], d = +/depth (\d+)/.exec(l)[1], s = /score (cp|mate) (-?\d+)/.exec(l); if (!s) return;
      const k = j.fen.split(' ')[1] === 'w' ? 1 : -1;
      j.lines[n - 1] = { [s[1]]: s[1] === 'cp' ? R.regua(+s[2] * k, this.full) : +s[2] * k, pv: / pv (.+)$/.exec(l)[1].split(' ').slice(0, 10), d }; if (n === 1) j.depth = d;
    } else if (l.startsWith('bestmove')) {
      this.job = null; this.fails = 0; const old = evals.get(j.fen);
      if (j.lines[0] && (!old || (this.full && !old.sf) || j.depth >= old.depth || !j.cut)) evals.set(j.fen, { lines: j.lines.filter(x => x && x.d >= j.depth - 2), depth: j.depth, ms: j.cut ? (old && !(this.full && !old.sf) ? old.ms : this.curto) : j.ms, sf: this.full });
      changed(j.fen); this.next();
    }
  },
  next() {
    if (!this.ready || this.job || this.dead) return;
    if (!live()) return; let fen = fens.find((f, i) => !evals.has(f) && !skip(i)), ms = this.quick;
    if (!fen && view === 'play' && this.full && evals.has(fens[fens.length - 1]) && !this.good(fens[fens.length - 1])) { fen = fens[fens.length - 1]; ms = this.fundo; } // na partida, a posição da mesa vem antes das antigas
    if (!fen && (this.full || view === 'review')) { fen = fens.find(f => evals.has(f) && !this.good(f)); ms = this.fundo; }
    if (!fen) return;
    const c = new Chess(fen);
    if (c.isGameOver()) {
      evals.set(fen, { lines: [c.isCheckmate() ? { mate: 0, won: c.turn() === 'w' ? 'b' : 'w', pv: [] } : { cp: 0, pv: [] }], depth: 99, ms: 1e9, sf: true });
      changed(fen); return this.next();
    }
    this.job = { fen, ms, lines: [], depth: 0, t: Date.now() }; this.say('position fen ' + fen); this.say(vai(ms, this.full));
  },
  // vigia: se o motor não responder, reinicia e refaz a posição
  watch() {
    if (this.dead || !live()) return;
    const late = this.job ? Date.now() - this.job.t > this.job.ms + 6000 : !this.ready && this.t0 && Date.now() - this.t0 > 30000;
    if (late) { if (this.full) return Elo.lost(); if (++this.fails > 3) return this.fail(); this.w && this.w.terminate(); this.w = null; this.job = null; this.ready = false; this.start(); }
    else if (this.ready && !this.job) this.next();
  },
  fails: 0, t0: 0,
  poke() { this.start(); if (this.job && this.job.ms > this.quick && fens.some((f, i) => !evals.has(f) && !skip(i))) { this.job.cut = true; this.say('stop'); } else this.next(); }
};
setInterval(() => eng.watch(), 2000);
function umaVez(fen, ms) { // uma posição só, fora da fila da partida
  return new Promise((ok, no) => {
    const full = !!Elo.motor, w = mkBest(), k = fen.split(' ')[1] === 'w' ? 1 : -1; let l = null, foi = false; const fim = (f, x) => { clearTimeout(t); try { w.terminate(); } catch {} f(x); }, t = setTimeout(() => fim(no, Error('demorou')), ms + 20000); w.onerror = () => fim(no, Error('motor'));
    w.onmessage = e => { const x = String(e.data); if (x.startsWith('readyok') && !foi) { foi = true; w.postMessage('position fen ' + fen); w.postMessage(vai(ms, full)); } else if (x.startsWith('info ') && x.includes(' pv ') && !/bound/.test(x)) { const s = /score (cp|mate) (-?\d+)/.exec(x); if (s) l = { [s[1]]: s[1] === 'cp' ? R.regua(+s[2] * k, full) : +s[2] * k, pv: / pv (.+)$/.exec(x)[1].split(' ') }; } else if (x.startsWith('bestmove')) l ? fim(ok, l) : fim(no, Error('sem lance')); };
    for (const s of ['uci', 'setoption name MultiPV value 1', 'isready']) w.postMessage(s);
  });
}
function grade(i) { try { gradeOne(i); } catch (e) { console.error(e); } } // um erro numa nota não pode travar a fila
function gradeOne(i) {
  if (i < 0 || i >= moves.length) return;
  const inBook = k => BOOK.has(R.hash(R.epd(fens[k + 1]))); let book = true; for (let k = 0; k <= i && book; k++) book = inBook(k);
  if (moves[i].irr) return; const ev = [evals.get(fens[i]), evals.get(fens[i + 1])];
  if (!ev[0] || !ev[1]) return;
  const all = []; all[i] = ev[0]; all[i + 1] = ev[1];
  const g = R.classify(Chess, moves, all, i, book, grades[i - 1]);
  if (g) { g.text = R.comment(Chess, moves, all, i, g); grades[i] = g; }
}
let dirty = 0;
function changed(fen) {
  fens.forEach((f, i) => { if (f === fen) { grade(i - 1); grade(i); grade(i + 1); } });
  if (view === 'play') { drawLive(); sayGrade(); coachStep(); }
  if (view === 'review' && !dirty) dirty = setTimeout(() => { dirty = 0; drawReview(); }, 60);
}

/* ---------- avisos ---------- */
const PN = SD.PN;
// nomes dentro da frase: "Vitória das pretas", "Xeque no seu rei", "Vitória do Bot 1500"
const de = n => n === 'Brancas' ? 'das brancas' : n === 'Pretas' ? 'das pretas' : n === 'Você' ? 'sua' : /^Bot \d/.test(n) ? 'do bot' : 'de ' + n;
const em = n => n === 'Você' ? 'no seu rei' : 'no rei ' + de(n), para = n => n === 'Você' ? 'você' : n === 'Brancas' || n === 'Pretas' ? 'as ' + n.toLowerCase() : n;
const say = (kind, text) => { if (!fromVideo) SD.notify(kind, text); };
const DRAW = g => g.isStalemate() ? 'Empate por afogamento' : g.isInsufficientMaterial() ? 'Empate. Não sobrou peça para dar mate' : g.isThreefoldRepetition() ? 'A posição se repetiu três vezes. Dá para pedir empate' : g.isDraw() ? 'Cinquenta lances sem captura. Dá para pedir empate' : '';
function alertMove() {
  const loser = nm(game.turn()), winner = nm(game.turn() === 'w' ? 'b' : 'w'), d = DRAW(game), f = SD.fan();
  if (game.isCheckmate()) say('mate', f ? `Xeque-mate! O reino caiu. Vitória ${de(winner)}` : `Xeque-mate! Vitória ${de(winner)}`);
  else if (d) say('draw', d); else if (game.inCheck()) say('check', f ? `Xeque! Perigo ${em(loser)}` : `Xeque ${em(loser)}`);
}
const lado = c => c === 'w' ? 'branco' : 'preto', dasp = c => c === 'w' ? 'brancas' : 'pretas', RULE = { p: 'O peão anda para a frente e captura na diagonal.', n: 'O cavalo anda em L.', b: 'O bispo anda na diagonal.', r: 'A torre anda em linha reta.', q: 'A dama anda em linha reta ou na diagonal.', k: 'O rei anda uma casa por vez.' };
const by = l => l.map(p => `${p.type === 'r' || p.type === 'q' ? 'da' : 'do'} ${PN[p.type]} de ${p.s}`).join(' e ');
function why(fen, from, to) { // [texto da tela, texto falado]
  const x = G.reason(Chess, fen, from, to); if (!x) return ['', '']; const c = x.piece.color, k = x.piece.type;
  if (x.why === 'turn') return [`Agora é a vez das ${dasp(c === 'w' ? 'b' : 'w')}.`, `agora é a vez das ${dasp(c === 'w' ? 'b' : 'w')}`];
  if (x.why === 'king') return ['O rei não pode ser capturado. O xeque passou sem resposta no lance anterior.', 'o rei não pode ser capturado'];
  if (x.why === 'check') return k === 'k' ? [`O rei não pode ir para ${to}, que está sob ataque ${by(x.by)}.`, 'o rei não pode entrar em xeque'] : x.was ? [`O rei ${lado(c)} já estava em xeque ${by(x.by)}, e esse lance não resolve.`, `o rei ${lado(c)} continua em xeque`] : [`Esse lance abre xeque ${by(x.by)} no rei ${lado(c)}.`, `o rei ${lado(c)} ficaria em xeque`];
  if (x.why === 'block') return [`Tem uma peça no caminho entre ${from} e ${to}.`, 'tem uma peça no caminho']; if (x.why === 'castle') return ['O roque não está permitido nesta posição.', 'o roque não está permitido agora'];
  return [RULE[k], RULE[k].replace(/^./, a => a.toLowerCase()).replace('.', '')];
}
function sayBad(e, w) { say('bad', 'Lance inválido, ' + w); }
let said = -1;
function sayMove(byBot) { const m = moves[moves.length - 1]; if (m.set) return; if (!byBot) say('move', SD.words(m)); alertMove(); } // o lance do bot já foi anunciado antes de você mexer
function sayGrade() {
  const i = moves.length - 1; if (fromVideo || i < 0 || said >= i || !grades[i]) return; said = i;
  if (notesOn() && !(bot && moves[i].color === bot.c)) say('grade', C[grades[i].k].name + (coachFb() && !game.isCheckmate() ? '. ' + Learn.spoken(grades[i].text.split('. ').slice(1, 3).join('. ')) : ''));
}

/* ---------- cronômetro ---------- */
let lowSaid = {};
const clockUI = () => {
  $('clock').hidden = !clk || view !== 'play'; if (!clk) return; const now = performance.now();
  for (const c of 'wb') { const el = $('ck' + c), ms = clk.remaining(c, now); el.firstElementChild.textContent = nm(c); el.lastElementChild.textContent = Clock.text(ms); el.classList.toggle('on', clk.turn === c && !ended() && over !== c); el.classList.toggle('low', ms < 30000); el.classList.toggle('out', over === c); }
  $('ckp').textContent = clk.stop === null ? 'Pausar' : 'Seguir'; $('ckp').disabled = !!ended();
};
setInterval(() => {
  if (!clk || view !== 'play') return; const now = performance.now(), c = clk.turn, ms = clk.remaining(c, now);
  if (!ended() && clk.since !== null && clk.stop === null) {
    if (!(bot && bot.c === c)) for (const [lim, t] of [[30000, 'Trinta segundos'], [10000, 'Dez segundos']]) if (ms < lim && ms > lim - 3000 && clk.base > lim && !lowSaid[c + lim]) { lowSaid[c + lim] = 1; say('time', `${t} para ${para(nm(c))}`); }
    // a peça já parou antes de o tempo acabar e o app ainda está conferindo: espera a leitura
    const T = sharp ? sg.D && sg.D.size ? sg.at : 0 : tr.t0, saved = camOn && T && T > clk.since && clk.left[c] - (T - clk.since) > 0 && now - T < 3500;
    if (ms <= 0 && !saved) flagFall(c);
  }
  clockUI();
}, 100);
function flagFall(c) {
  over = c; clk.pause(performance.now()); const o = c === 'w' ? 'b' : 'w', pl = fens[fens.length - 1].split(' ')[0].replace(/[^a-z]/gi, ''), mat = [...pl].filter(p => (p === p.toUpperCase()) === (o === 'w')).join('').toLowerCase().replace('k', '');
  const draw = mat === '' || mat === 'b' || mat === 'n'; result = draw ? '1/2-1/2' : o === 'w' ? '1-0' : '0-1'; $('res').value = result; store();
  const t = `Tempo esgotado. ${draw ? 'Empate, porque não sobrou peça para dar mate' : 'Vitória ' + de(nm(o))}`; say('flag', t); ask(null); $('stat').textContent = t + '.'; drawLive();
}
$('ckp').onclick = () => { const n = performance.now(); clk.stop === null ? clk.pause(n) : clk.resume(n); clockUI(); };

/* ---------- bot ---------- */
const uciOf = code, same = (a, b) => a && b && a.slice(0, 4) === b.slice(0, 4);
function askBot() {
  drawFoe(); if (!botTurn() || pending || (coach && coach.wait === fens[fens.length - 1])) return; const fen = fens[fens.length - 1];
  if (botLog[fen]) { pending = botLog[fen]; return tellBot(); }
  if (thinking === fen) return; thinking = fen; drawFoe();
  Bot.think(Chess, fen, bot.r, moves.length ? uciOf(moves[moves.length - 1]) : '', bot.s, m => R.sacrifice(Chess, m)).then(u => {
    if (!u) return;
    if (thinking === fen) thinking = ''; if (!bot || view !== 'play' || fens[fens.length - 1] !== fen || ended()) return;
    botLog[fen] = pending = u; drawLive();
    // a nota do seu lance sai antes, para não falar por cima do lance do bot
    const t0 = Date.now(), wait = () => { if (pending !== u || fens[fens.length - 1] !== fen) return; if (moves.length && notesOn() && !grades[moves.length - 1] && Date.now() - t0 < 1600) return setTimeout(wait, 80); tellBot(); }; wait();
  });
}
const botMove = () => pending && new Chess(fens[fens.length - 1]).move({ from: pending.slice(0, 2), to: pending.slice(2, 4), promotion: pending[4] });
function tellBot() {
  drawLive(); say('bot', 'Bot joga ' + SD.route(botMove()));
  // sem câmera não há peça de verdade para mexer: a tela faz o lance
  if (!camOn) { const u = pending; setTimeout(() => { if (pending === u && botTurn() && !camOn) manual([u]); }, 900); }
}
function drawFoe() {
  const on = botTurn() && !fromVideo; $('foe').hidden = !on || (!!coach && !camOn) || !!(coach && coach.hold); if (!on) return; const m = botMove();
  $('foePic').style.backgroundImage = pic(bot.r, bot.c); $('again').hidden = !m;
  $('foeT').textContent = m ? 'O bot joga' : Maia.state === 'loading' && bot.r <= Maia.TOP ? 'Chamando o bot, só um instante…' : 'O bot está pensando…'; $('foeM').textContent = m ? R.pt(m.san) : '';
  $('foeH').textContent = m ? camOn ? `Leve ${m.piece === 'q' || m.piece === 'r' ? 'a' : 'o'} ${PN[m.piece]} de ${m.from} para ${m.to}${m.san.startsWith('O-O') ? ' e a torre junto' : m.captured ? ' e retire a peça capturada' : ''}.${clk ? ' O tempo dele só para quando a peça parar.' : ''}` : 'Fazendo o lance…' : '';
}
const pic = (r, c) => `url("data:image/svg+xml,${encodeURIComponent(PIECES[c + Bot.tier(r).piece])}")`;
$('again').onclick = () => { const m = botMove(); if (m) SD.speak('Bot joga ' + SD.route(m)); };
let wrong = null;
function wrongBot(u, t) { // a peça movida não foi a que o bot mandou
  if (!wrong || wrong.u !== u) { wrong = { u, t }; return; } if (t - wrong.t < 900 || !pending) return;
  ask({ type: 'wrong', from: u.slice(0, 2), to: u.slice(2, 4), bad: [], options: [] });
}

/* ---------- treino com o mentor ---------- */
const mine = i => bot && moves[i] && moves[i].color !== bot.c;
function coachMove() { // acabou de sair um lance: com comentário ligado, o bot espera a nota
  if (!coach) return; Object.assign(coach, { lvl: -1, arrow: null, ac: null, hold: false, tip: null }); const n = moves.length, undone = n < (coach.n || 0); coach.n = n; if (undone || !mine(n - 1)) coach.wait = null; if (undone) { coach.fb = null; coach.fen = ''; }
  if (mine(n - 1) && !undone) { coach.fb = null; coach.wait = coachFb() && !ended() && !eng.dead ? fens[n] : null; if (coach.wait) { const f = coach.wait; setTimeout(() => { if (coach && coach.wait === f && !coach.hold) { coach.wait = null; askBot(); drawCoach(); } }, 9000); } }
}
function coachStep() {
  if (!coach || view !== 'play') return; const n = moves.length, fen = fens[n], g = grades[n - 1];
  if (coach.wait === fen && g && !coach.hold) { // a nota do seu lance chegou
    coach.fb = { g, text: g.text }; const bad = ['mistake', 'blunder', 'miss'].includes(g.k);
    if (bad) { coach.hold = true; const e = evals.get(fen), u = e && e.lines[0].pv[0]; if (u) { coach.arrow = u.slice(0, 4); coach.ac = '#c62828'; } if (camOn) say('tip', 'Se quiser tentar outro, volte a peça'); } else { coach.wait = null; askBot(); }
    drawLive();
  } else if (coachFb() && g && mine(n - 1) && !coach.fb) { coach.fb = { g, text: g.text }; drawCoach(); }
  if (!ended() && !botTurn() && coach.fen !== fen && evals.has(fen)) { coach.fen = fen; coach.tip = Learn.tip(Chess, fen, evals.get(fen).lines[0]); if (coachTip() && coach.tip) { coach.lvl = 0; say('tip', Learn.spoken(coach.tip.levels[0])); } drawCoach(); }
}
function drawCoach() {
  if (view === 'play') $('camWrap').classList.toggle('mini', !!coach && camOn && !editing); $('coach').hidden = !coach; if (!coach) return; const my = !ended() && !botTurn(), f = coach.fb, t = my && coach.lvl >= 0 && coach.tip ? coach.tip.levels[coach.lvl] : '';
  $('coFb').innerHTML = f ? tag(f.g) + ' ' + esc(f.text) : coach.wait ? 'Deixa eu ver…' : ''; $('coTip').textContent = t || (my && !f ? coachTip() && !coach.tip ? 'Estou olhando a posição…' : 'Sua vez.' : !f && !coach.wait && !ended() ? 'Vez do adversário.' : ''); $('coFb').hidden = !$('coFb').innerHTML; $('coTip').hidden = !$('coTip').textContent;
  Learn.face($('coPic'), f && ['mistake', 'blunder', 'miss'].includes(f.g.k) ? 'hmm' : f && ['brilliant', 'great', 'best'].includes(f.g.k) ? 'happy' : 'calm');
  $('coHint').hidden = !my || coach.hold; $('coHint').disabled = !coach.tip; $('coHint').textContent = coach.lvl < 0 ? 'Me dê uma dica' : coach.lvl < 2 ? 'Dica mais clara' : 'Repetir a dica';
  $('coBack').hidden = !coach.hold; $('coBack').textContent = camOn ? 'Ouvir a explicação' : 'Voltar o lance'; $('coGo').hidden = !coach.hold; $('coHow').hidden = !(coach.hold && camOn);
}
$('coHint').onclick = () => { if (!coach || !coach.tip) return; coach.lvl = Math.min(2, coach.lvl + 1); coach.fb = null; if (coach.lvl === 2) { coach.arrow = coach.tip.arrow; coach.ac = '#3f9a63'; } SD.hush(); say('tip', Learn.spoken(coach.tip.levels[coach.lvl])); drawLive(); };
$('coGo').onclick = () => { coach.hold = false; coach.wait = null; coach.arrow = null; SD.hush(); drawLive(); askBot(); };
$('coBack').onclick = () => { if (camOn) return Learn.tell(coach.fb.text); SD.hush(); pop(); Object.assign(coach, { hold: false, wait: null, arrow: null, fb: null, fen: '', lvl: -1 }); said = moves.length - 1; sel = null; sync(); $('res').value = result = '*'; drawLive(); eng.poke(); coachStep(); };

/* ---------- câmera ---------- */
const vid = $('vid'), cv = document.createElement('canvas'), cx = cv.getContext('2d', { willReadFrequently: true });
const tr = new V.Tracker(Chess); let stream = null, corners = null, camOn = false, editing = false, lock = null, vw = 0, vh = 0;
function msg(t, bad) { $('msg').textContent = t || ''; $('msg').classList.toggle('bad', !!bad); }
function grab() {
  const w = vid.videoWidth, h = vid.videoHeight; if (!w || vid.readyState < 2) return null;
  const k = Math.min(1, 960 / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  cx.drawImage(vid, 0, 0, W, H); return cx.getImageData(0, 0, W, H);
}
async function openCam(id) {
  msg('Pedindo acesso à câmera…');
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw { name: 'NotAllowedError' };
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { width: { ideal: 1280 }, height: { ideal: 960 }, ...(id ? { deviceId: { exact: id } } : { facingMode: { ideal: 'environment' } }) } });
    vid.srcObject = stream; fromVideo = false; await vid.play(); camReady();
    const list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput'), cur = stream.getVideoTracks()[0].getSettings().deviceId;
    $('camSel').hidden = list.length < 2; const lados = list.map(d => /back|rear|environment|tras/i.test(d.label) ? 'Câmera traseira' : /front|user|frontal/i.test(d.label) ? 'Câmera frontal' : ''), vez = {}; $('camSel').innerHTML = list.map((d, i) => { const n = lados[i], k = n && lados.filter(x => x === n).length > 1 ? ' ' + (vez[n] = (vez[n] || 0) + 1) : ''; return `<option value="${esc(d.deviceId)}"${d.deviceId === cur ? ' selected' : ''}>${esc(n ? n + k : d.label || 'Câmera ' + (i + 1))}</option>`; }).join('');
  } catch (e) {
    msg(e.name === 'NotFoundError' ? 'Não achei nenhuma câmera neste aparelho.' : e.name === 'NotReadableError' ? 'Outro aplicativo está usando a câmera. Feche esse aplicativo e tente de novo.' :
      native ? 'A câmera não foi liberada. Abra Configurações, Apps, Chesslizer, Permissões e permita a câmera.' :
      'A câmera não foi liberada aqui. Se você está no aplicativo do Claude, abra este link no Chrome ou no Safari do celular. Ou grave a partida e use "Ler um vídeo gravado".', true);
  }
}
function camReady() {
  camOn = true; editing = true; $('intro').hidden = true; $('noCam').hidden = true; $('cam').hidden = false; startTxt(); $('startHint').hidden = true; show(view); if (view === 'learn' || view === 'puz') Learn.where(); Eye.load();
  corners = null; handOn = locked = false; sideOk = false; $('handBox').hidden = true; $('hand').hidden = false; $('turn').hidden = true; setTimeout(find, 400);
}
function defCorners(w, h) { const s = Math.min(w, h) * 0.38; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ x: w / 2 + x * s, y: h / 2 + y * s })); }
/* a grade é procurada sozinha até a partida começar: posição, tamanho das casas e lado das brancas */
const HK = 'chesslizer-lado'; let handOn = false, hunting = false, found = null, side = null, sideOk = false; try { side = JSON.parse(localStorage.getItem(HK)); } catch {}
const hunts = () => camOn && editing && !handOn && ['setup', 'learn', 'puz'].includes(view), nap = ms => new Promise(r => setTimeout(r, ms)), size = img => { if (vw !== img.width || vh !== img.height) { vw = img.width; vh = img.height; $('cam').style.aspectRatio = vw + '/' + vh; } };
const keepSide = () => { side = Mesh.dir(corners); try { localStorage.setItem(HK, JSON.stringify(side)); } catch {} };
async function find() {
  if (hunting) return; hunting = true; found = null; let n = 0, miss = 0; msg(Eye.ready ? 'Procurando o tabuleiro…' : 'Preparando a câmera…'); await Eye.load();
  if (Eye.state !== 'ready') { hunting = false; return findOld(); }
  while (hunts()) {
    const img = grab(); if (!img) { await nap(200); continue; } size(img); let r = await Mesh.locate(img, found).catch(() => null); if (!hunts()) break; if (r && !r.good && found) { found = null; continue; }
    if (r && r.good) {
      const o = await Mesh.sides(img, r.corners, { hint: side }).catch(() => null); if (!hunts()) break; if (o) { miss = 0; n++; found = corners = o.corners; if (locked && Mesh.turn(Mesh.dir(corners), side) > Math.PI / 2) found = corners = Mesh.rot(corners, 2); sideOk = o.sure || locked; if (o.sure && !locked) keepSide(); overlay(); $('turn').hidden = sideOk;
        msg(!sideOk ? 'Achei o tabuleiro. Com poucas peças eu não sei o lado das brancas. Se estiver trocado, toque em "Trocar o lado das brancas".' : view === 'setup' && radio('pos') === 'i' && !o.ini ? 'Achei o tabuleiro, mas as peças não estão na posição inicial.' : o.ini ? 'Achei o tabuleiro e o lado das brancas. Pode começar.' : 'Achei o tabuleiro e o lado das brancas.');
        if (n > 1 && (view === 'learn' || view === 'puz')) Learn.auto(); }
    } else if (++miss > 2) { corners = null; overlay(); msg(miss > 8 ? 'Ainda não achei. O tabuleiro precisa aparecer inteiro, com alguma folga em volta. Se não der, toque em "Ajustar à mão".' : 'Procurando o tabuleiro…', miss > 8); }
    await nap(r && r.good ? 900 : 250);
  }
  hunting = false;
}
let locked = false; // quem trocou o lado manda: a procura passa a respeitar
function findOld() { // sem as redes: jeito antigo, com ajuste à mão
  const img = grab(); if (!img) return void setTimeout(findOld, 300); size(img); const r = V.findBoard(img); if (r) corners = V.orient(img, r.corners); else corners = corners || defCorners(vw, vh); byHand(true); msg(r ? 'Achei o tabuleiro. Confira a grade e o lado das brancas.' : 'Não achei o tabuleiro. Arraste os cantos até a borda das casas.', !r);
}
function byHand(on) { handOn = on; $('handBox').hidden = !on; $('hand').hidden = on; $('turn').hidden = !on && sideOk; if (on && !corners) corners = defCorners(vw || 960, vh || 720); overlay(); }
/* durante o jogo: se o celular ou o tabuleiro sair um pouco do lugar, a grade acompanha */
let ft = 0, fb = false, fp = null;
async function follow(img, t) {
  if (fb || editing || fromVideo || t - ft < 2200 || !Eye.ready) return; fb = true; ft = t; const c = corners, r = await Mesh.locate(img, c).catch(() => null); fb = false; if (!r || !r.good || corners !== c || editing || !camOn) { fp = null; return; }
  const d = Mesh.gap(r.corners, c); if (d > 0.7 && performance.now() - rb > 4000) { fp = null; return void refind(view === 'play' ? fens[fens.length - 1] : Learn.step && Learn.step.fen); } if (d < 0.05 || d > 0.7) { fp = null; return; } if (!fp || Mesh.gap(fp, r.corners) > 0.05) { fp = r.corners; ft = t - 1500; return; } fp = null; corners = tr.corners = r.corners; tr.last = null; overlay();
}
// perdeu o tabuleiro de vista: procura de novo na imagem inteira, sabendo quais peças têm de estar lá
let rb = 0, gn = 0, gt = 0;
function gone(bad, t) { if (!bad) { gn = 0; return false; } if (!gn++) gt = t; return gn > 4 && t - gt > 1600 && performance.now() - rb > 4000; }
async function refind(fen) {
  const img = grab(); if (!img || !Eye.ready) return false; rb = performance.now(); size(img); const r = await Mesh.locate(img).catch(() => null); if (!r || !r.good || !camOn) return false;
  const o = await Mesh.sides(img, r.corners, { place: fen && V.placement(fen) }).catch(() => null); if (!o || !camOn) return false; if (!o.sure && Mesh.turn(Mesh.dir(o.corners), side) > Math.PI / 2) o.corners = Mesh.rot(o.corners, 2); if (!o.sure && view === 'play') return false; // sem certeza, só vale fora da partida, mantendo o lado que já se conhecia
  gn = 0; corners = tr.corners = o.corners; tr.last = null; keepSide(); overlay(); return true;
}
function overlay() {
  const s = $('ov'); if (!corners || !camOn) { s.innerHTML = ''; return; }
  s.setAttribute('viewBox', `0 0 ${vw} ${vh}`); const H = V.homography(corners), p = (u, v) => { const q = V.project(H, u, v); return q.x.toFixed(1) + ' ' + q.y.toFixed(1); };
  let d = ''; for (let i = 0; i <= 8; i++) d += `M${p(i / 8, 0)}L${p(i / 8, 1)}M${p(0, i / 8)}L${p(1, i / 8)}`;
  const k = vw / 640, wl = V.project(H, 0.5, 1.07), bl = V.project(H, 0.5, -0.07);
  const lab = (q, t) => `<text x="${q.x}" y="${q.y}" text-anchor="middle" dominant-baseline="middle" font-size="${20 * k}" font-weight="700" fill="#ffb07a" stroke="#24140a" stroke-width="${4 * k}" paint-order="stroke">${t}</text>`;
  s.innerHTML = `<path d="${d}" fill="none" stroke="#ffb07a" stroke-width="${(editing ? 1.6 : 0.8) * k}" opacity="${editing ? 0.9 : 0.5}"/>` + (editing ? lab(wl, 'brancas') + lab(bl, 'pretas') + (!handOn ? [] : corners).map((c, i) => `<circle class="h" data-i="${i}" cx="${c.x}" cy="${c.y}" r="${15 * k}" fill="#ffb07a" fill-opacity=".45" stroke="#24140a" stroke-width="${2 * k}"/>`).join('') : '');
}
let drag = null;
const toCam = e => { const m = $('ov').getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return { x: p.x, y: p.y }; };
$('ov').addEventListener('pointerdown', e => {
  if (!editing || !handOn || !corners) return; const p = toCam(e); let b = 0;
  corners.forEach((c, i) => { if (Math.hypot(c.x - p.x, c.y - p.y) < Math.hypot(corners[b].x - p.x, corners[b].y - p.y)) b = i; });
  if (Math.hypot(corners[b].x - p.x, corners[b].y - p.y) > vw / 8) return;
  drag = { i: b, dx: corners[b].x - p.x, dy: corners[b].y - p.y }; $('ov').setPointerCapture(e.pointerId);
});
$('ov').addEventListener('pointermove', e => { if (!drag) return; const p = toCam(e); corners[drag.i] = { x: p.x + drag.dx, y: p.y + drag.dy }; overlay(); });
for (const t of ['pointerup', 'pointercancel']) $('ov').addEventListener(t, () => drag = null);
function snap() { const img = grab(); if (!img || !corners) return; corners = V.findBoard(img, corners).corners; overlay(); msg('Grade ajustada. As linhas têm de cair entre as casas.'); }
$('open').onclick = () => openCam(); $('camSel').onchange = e => openCam(e.target.value);
$('find').onclick = () => { locked = false; byHand(false); find(); }; $('hand').onclick = () => { byHand(true); msg('Arraste os cantos até a borda das casas. As linhas têm de cair entre as casas.'); }; $('snap').onclick = snap;
$('turn').onclick = () => { if (corners) { found = corners = Mesh.rot(corners, 2); locked = sideOk = true; keepSide(); overlay(); } };
vid.addEventListener('resize', () => { if (!camOn || !vid.videoWidth || !vw || Math.abs(vid.videoWidth / vid.videoHeight - vw / vh) < 0.02) return; corners = found = null; if (view === 'play' && !fromVideo) { msg('O celular girou. Procurando o tabuleiro…'); refind(fens[fens.length - 1]).then(ok => { if (ok) return msg(''); editing = true; byHand(true); $('fix').textContent = 'Pronto'; msg('O celular girou e eu não achei o tabuleiro. Arraste os cantos e toque em "Pronto".', true); }); } else { editing = true; find(); } });

/* leitura contínua */
let loopOn = false, lastT = -1;
async function loop() {
  if (loopOn) return; loopOn = true;
  while (camOn && (view === 'play' || view === 'lesson')) {
    const t0 = performance.now(), t = fromVideo ? vid.currentTime * 1000 : t0;
    if (!editing && (!fromVideo || t - lastT > 100)) { lastT = t; const img = grab(); if (img && view === 'play' && !fromVideo) Filme.Rec.frame(cv, img, t0); if (img && corners) follow(img, t); if (img && corners) try { if (view === 'lesson') Learn.frame(img, t); else if (sharp && Eye.ready) { const e = tr.update(img, t); $('stat').textContent = tr.paused ? STAT.paused : e.type === 'moving' ? STAT.moving : STAT[seen] || STAT.none; eyeTick(img, t); } else { if (Eye.ready && performance.now() - pt > 2500) proof(); onEvent(tr.update(img, t)); } } catch (e) { console.error(e); } }
    if (fromVideo) { if (vid.ended) { finishVideo(); break; } $('stat').textContent = `Lendo o vídeo: ${Math.round(100 * vid.currentTime / (vid.duration || 1))}%`; }
    await new Promise(r => setTimeout(r, Math.max(fromVideo ? 8 : 25, (fromVideo ? 40 : 125) - (performance.now() - t0))));
  }
  loopOn = false;
}
const STAT = { moving: 'Mão no tabuleiro…', wait: 'Conferindo…', illegal: 'Lance inválido no tabuleiro.', doubt: 'Procurando o lance…', lost: 'Procurando o tabuleiro…', follow: 'Faça este lance também no tabuleiro de verdade.', none: 'Pronto para o próximo lance.', paused: 'Leitura pausada: toque o lance na tela.' };
let shown = '';
function onEvent(e) {
  if (over) return;
  if (e.type === 'move' && !e.ok && e.moves.length === 1 && Eye.ready && !fromVideo && Eye.steep(corners, vw, vh)) return void sureOf(e);
  if (['move', 'replace', 'back'].includes(e.type)) {
    const now = performance.now();
    if (bot && e.type !== 'back') { // no jogo contra o bot, só vale o lance que ele escolheu
      const mover = e.type === 'move' ? game.turn() : game.turn() === 'w' ? 'b' : 'w';
      if (mover === bot.c) { if (e.type === 'replace' || !same(e.moves[0], pending) || e.moves.length > 2) return wrongBot(e.moves[0], now); e.moves[0] = pending; }
      else if (e.moves.length > 1) return; if (e.moves.some(u => u.endsWith('!'))) return;
    }
    wrong = null; const at = fromVideo ? now : e.at || Math.min(now, tr.t0 || now); // a vez passa no instante em que a peça parou
    if (e.type !== 'move') { pop(); pending = null; }
    const last = commit(e.moves, at);
    sync(); tr.accept(); ask(null); said = Math.min(said, moves.length - (last ? 2 : 1)); if (!last) said = moves.length - 1;
    if (late && moves.length > 1) { Eye.learn(late.o, late.pl); late = null; }
    if (last) sayMove(bot && last.color === bot.c); else say('ask', 'Lance desfeito'); afterMove();
    if (e.guessed && e.moves.length > 1) { $('msg').textContent = `Peguei ${e.moves.length} lances de uma vez: ${moves.slice(-e.moves.length).map(m => R.pt(m.san)).join(', ')}. Confira se a ordem está certa.`; setTimeout(() => { if (view === 'play' && !editing) msg(''); }, 12000); }
    return;
  }
  if (e.type === 'illegal' && (fromVideo || !SD.S.fair) && !bot) return onEvent({ type: 'move', moves: [e.from + e.to + '!'], ok: true, at: e.at }); // aviso desligado ou vídeo gravado: anota e segue
  if (e.type === 'none' || e.type === 'moving') wrong = null;
  if (e.type === 'ask' && !e.ok && Eye.ready && look2 !== tr.t0) return void second(e);
  if (['ask', 'lost', 'illegal', 'doubt'].includes(e.type)) return ask(e);
  if (e.type === 'none' || e.type === 'moving') ask(null);
  if (!fromVideo && STAT[e.type]) $('stat').textContent = STAT[e.type];
}
function commit(list, at) {
  let last = null; const t1 = sg.bad && sg.bad.at; for (const u of list) { const m = push(u); if (!m) break; last = m; if (clk) clk.pass(m.color, m.irr && t1 ? t1 : at); pending = null; } if (last) store(); clockUI(); return last;
}
function sync() { const f = fens[fens.length - 1], p = fens[fens.length - 2]; tr.setPosition(f, p); sg.strict = !!bot; sg.set(f, p && !moves[moves.length - 1].irr ? p : null); calm = 0; heard.clear(); }
const heard = new Map(), once = (key, kind, text, gap = 1e9) => { const n = performance.now(); if (n - (heard.get(key) ?? -1e9) < gap) return; heard.set(key, n); say(kind, text); }; // o mesmo aviso não se repete enquanto a posição for a mesma
function ask(e) {
  const key = e ? e.type + (e.options || []).map(o => o.san) + e.bad.length + (e.from || '') + (e.to || '') : ''; if (key === shown) return; shown = key;
  $('ask').hidden = !e; if (!e) return;
  if (e.type === 'illegal') {
    const w = why(fens[fens.length - 1], e.from, e.to);
    $('ask').innerHTML = `<p><b>Lance inválido: ${PN[e.piece.toLowerCase()]} de ${e.from} para ${e.to}.</b> ${w[0]}</p><p class="dim">Volte a peça e jogue outro lance. Se eu li errado, toque o lance certo na tela.</p>` + (bot || !camOn ? '' : `<div class="row"><button data-u="${e.from + e.to}!">Seguir assim mesmo</button></div>`);
    $('stat').textContent = 'Esperando a peça voltar.'; if (!heard.has('i' + e.from + e.to) || calm > 3) { heard.set('i' + e.from + e.to, 1); sayBad(e, w[1]); } calm = 0; return;
  }
  if (e.type === 'wrong') {
    const m = botMove(); $('ask').innerHTML = `<p><b>Não foi esse o lance do bot.</b> A peça saiu de ${e.from} para ${e.to}, mas ele jogou ${R.pt(m.san)}: de ${m.from} para ${m.to}.</p><p class="dim">Volte a peça e faça o lance dele.'+(clk?' O tempo do bot continua correndo.':'')+'</p>`;
    say('bad', 'Esse não é o lance do bot. Ele joga ' + SD.route(m)); return;
  }
  if (e.type === 'lost') { $('ask').innerHTML = '<p><b>Perdi o tabuleiro de vista.</b> Se ele ou o celular saiu do lugar, toque em "Achar o tabuleiro de novo".</p>'; once('lost', 'ask', 'Perdi o tabuleiro de vista', 60000); return; }
  if (e.type === 'doubt') {
    $('ask').innerHTML = `<p><b>Ainda não sei que lance foi.</b> ${e.bad.length > 6 ? 'Várias casas mudaram' : 'Mudou em ' + e.bad.join(', ')}. Continuo olhando. Se quiser adiantar, escolha:</p>` + (e.options.length ? '<div class="row">' + e.options.map(o => `<button data-u="${o.moves.join(' ')}">${esc(o.san.split(' ').map(R.pt).join(' '))}</button>`).join('') + '</div>' : '') + (bot ? '' : '<p class="dim">Ou siga com as peças como estão na mesa.</p><div class="row"><button data-set="w">Vez das brancas</button><button data-set="b">Vez das pretas</button></div>');
    if (fromVideo) vid.pause(); once('doubt', 'ask', 'Não reconheci o lance. Veja a tela'); return;
  }
  $('ask').innerHTML = '<p><b>Não tenho certeza deste lance.</b> ' + (e.options.length ? 'Qual foi?' : 'Toque o lance no tabuleiro da tela.') + '</p><div class="row">' + e.options.map(o => `<button data-u="${o.moves.join(' ')}">${esc(o.san.split(' ').map(R.pt).join(' '))}</button>`).join('') + '</div>' + (e.options.length ? '<p class="dim">Se for outro, toque nele no tabuleiro da tela.</p>' : '');
  once('doubt', 'ask', e.options.length ? 'Não tenho certeza deste lance' : 'Não entendi o lance');
}
$('ask').onclick = e => { const u = e.target.dataset.u, t = e.target.dataset.set; if (t) adopt(t); else if (u) u.endsWith('!') ? take([u]) : manual(u.split(' ')); };
function take(list) { if (over || !commit(list, performance.now())) return; sync(); tr.accept(); ask(null); said = moves.length - 1; afterMove(); }
// segue com as peças que a câmera vê, quando nenhum lance explica o que mudou
function adopt(turn) {
  const pl = sg.table(), n = c => pl.filter(p => p === c).length, f = fens[fens.length - 1].split(' '), at = q => pl[G.un(q)];
  if (n('K') !== 1 || n('k') !== 1 || pl.some((p, i) => p && 'pP'.includes(p) && (i < 8 || i > 55))) return msg('A leitura da mesa está incompleta. Tire a mão da frente e tente de novo, ou toque os lances na tela.', true);
  const ca = [...f[2]].filter(c => at(c < 'a' ? 'e1' : 'e8') === (c < 'a' ? 'K' : 'k') && at({ K: 'h1', Q: 'a1', k: 'h8', q: 'a8' }[c]) === (c < 'a' ? 'R' : 'r')).join('') || '-'; take([`=${G.rows(pl)} ${turn} ${ca} - 0 ${f[5]}`]);
}
function manual(list) { // lance informado na tela: a câmera passa a confiar nesta posição
  if (over) return; const byBot = botTurn();
  if (byBot) { if (!pending) return; if (!same(list[0], pending)) return ask({ type: 'wrong', from: list[0].slice(0, 2), to: list[0].slice(2, 4), bad: [], options: [] }); list = [pending]; }
  const was = fens[fens.length - 1]; if (!commit(list, performance.now())) return;
  sync(); if (camOn) { sg.expect(was); tr.paused = false; tr.trust = true; $('pause').textContent = 'Pausar leitura'; } ask(null); sayMove(byBot); afterMove();
}
function afterMove() {
  if (fromVideo && vid.paused && !vid.ended && view === 'play') vid.play().catch(() => {}); // estava parado esperando a resposta
  sel = null; coachMove(); eng.poke(); drawLive(); askBot(); coachStep();
  if (game.isGameOver()) {
    if (clk) clk.pause(performance.now());
    result = game.isCheckmate() ? (game.turn() === 'w' ? '0-1' : '1-0') : '1/2-1/2'; $('res').value = result; store();
    if (!fromVideo && (game.isCheckmate() || game.isStalemate() || game.isInsufficientMaterial())) setTimeout(() => { if (view === 'play' && game.isGameOver()) finish(); }, 5000);
  }
}

/* ---------- telas ---------- */
function show(v) {
  const was = view; view = v; if (v !== was) { const e = $(v); e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); } for (const k of ['setup', 'learn', 'puz', 'hist', 'lesson', 'pos', 'play', 'review']) $(k).hidden = v !== k; { const T = ['setup', 'learn', 'puz', 'hist'], t = T.indexOf(v); $('tabs').hidden = t < 0; $('home').hidden = t >= 0; if (t >= 0) { $('tabs').style.setProperty('--t', t); for (const b of $('tabs').children) b.dataset.v === v ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); } } Learn.entry(v); $('open').hidden = v === 'setup';
  const prac = v === 'learn' || v === 'puz'; $('camWrap').hidden = v === 'review' || v === 'hist' || ((v === 'play' || v === 'pos') && !camOn) || ((prac || v === 'lesson') && !Learn.cam); $('afterCam').hidden = !camOn || !(v === 'setup' || (prac && !Learn.calib)); if (!prac) $('lnCal').hidden = true; $('lsCam').hidden = v !== 'lesson'; document.body.classList.toggle('ls', v === 'lesson'); document.body.classList.toggle('lc', v === 'lesson' && Learn.cam); if (!camOn) $('camWrap').classList.remove('mini'); else if (!prac && v !== 'lesson') $('camWrap').classList.toggle('mini', v === 'pos'); $('resume').hidden = !stored(); if (v === 'setup') drawPartidas(); clockUI(); scrollTo(0, 0);
}
async function wake() { if (native) return native.awake(true); try { lock = await navigator.wakeLock.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && (view === 'play' || view === 'lesson')) wake(); });
function begin(going, train, fen) {
  keep = true; velha = false; origem = ''; elos = null; if (!going) gid = '';
  if (!going) {
    bot = null; if (train) bot = train; else if (radio('mode') === 'bot' && !fromVideo) { const c = radio('col'), me = c === 'r' ? 'wb'[Math.floor(Math.random() * 2)] : c; bot = { r: +$('rate').value, c: me === 'w' ? 'b' : 'w', s: $('sty').value }; }
    names = bot ? { [bot.c]: 'Bot ' + bot.r, [bot.c === 'w' ? 'b' : 'w']: 'Você' } : { w: $('nw').value.trim() || 'Brancas', b: $('nb').value.trim() || 'Pretas' };
    const [m, i] = tcVal(); clk = m && !fromVideo && !train ? new Clock(m, i) : null;
  }
  coach = bot && bot.m ? { m: bot.m, lvl: -1 } : null;
  pending = null; thinking = ''; over = null; lowSaid = {}; wrong = null; botLog = {}; flipL = !!bot && bot.c === 'w'; if (bot) Bot.cancel();
  if (camOn) {
    const img = grab(); if (!img || !corners) return msg('Ainda estou procurando o tabuleiro. Ele precisa aparecer inteiro na imagem.', true);
    if (!going) newGame(fen);
    tr.reset(); tr.corners = corners; const q = tr.calibrate(img, fens[fens.length - 1], fens[fens.length - 2]);
    const eye = Eye.ready; if (q.bad.length > 6 && !begin.force && !eye) { /* com o leitor de peças pronto, quem confere é ele, logo abaixo */ if (view !== 'setup' && view !== 'learn') show('setup'); begin.force = true; setTimeout(() => begin.force = false, 15000); return msg(`Estou em dúvida em ${q.bad.length} casas (${q.bad.slice(0, 6).join(', ')}). Tire as mãos do tabuleiro e veja os cantos, o lado das brancas e a luz. Para começar assim mesmo, toque de novo.`, true); }
    editing = false; overlay();
    msg(eye ? '' : q.swapped ? 'A casa a1 parece clara. O tabuleiro está girado de lado ou a imagem está espelhada.' : q.bad.length ? `Dá para jogar. Só estou em dúvida em ${q.bad.join(', ')}.` : 'Li as 64 casas sem dúvida.', q.swapped);
    setTimeout(() => { if (view === 'play' && !editing) msg(''); }, 9000);
  } else if (!going) newGame(fen);
  if (!gid) gid = Date.now().toString(36); if (camOn && !fromVideo && gravar.on) Filme.Rec.begin(gid, { ...names }); else Filme.Rec.end();
  if (clk && !going) clk.turn = game.turn(); sg.wipe(); proof.told = proof.warn = false; taught = ''; sync(); sharp = false; et = -1e9; if (camOn) proof(begin.said);
  said = moves.length - 1; if (!fromVideo) { wake(); if (!botTurn()) say('move', bot || !moves.length ? 'Pode começar' : 'Partida retomada'); }
  $('stat').textContent = camOn ? STAT.none : 'Arraste a peça, ou toque nela e depois na casa.'; $('pause').hidden = $('fix').hidden = !camOn;
  $('res').value = result; show('play'); eng.poke(); drawLive(); if (camOn) loop(); askBot(); coachStep();
}
/* confere o tipo de cada peça no começo da partida e aproveita para conhecer as peças de quem joga */
let late = null;
/* quem acompanha a partida é o Segue: ele olha quais casas mudaram de cor e procura o lance que explica a mudança */
const sg = new G.Segue(Chess); let sharp = false, eb = false, et = 0, calm = 0, seen = '', pt = 0, taught = '';
async function eyeTick(img, t) {
  if (eb || over || tr.paused || editing || t - et < 240) return; eb = true; et = t; const f = fens[fens.length - 1], c = corners, r = await Eye.read(img, c).catch(() => null); eb = false;
  if (!r || view !== 'play' || fens[fens.length - 1] !== f || corners !== c || tr.paused || editing || over) return; if (sg.fen !== f) sync();
  const e = sg.feed(r.P, t); seen = e.type; if (!fromVideo && gone(sg.D.size > 9, t)) return void refind(f);
  if (e.type === 'none') { if (++calm === 4 && taught !== f && !moves.some(m => m.irr)) { taught = f; teach(r, f); } } else if (e.type !== 'wait' && e.type !== 'illegal') calm = 0;
  if (e.type === 'castle') { $('stat').textContent = `Falta a torre do roque, de ${e.from} para ${e.to}.`; seen = 'x'; STAT.x = $('stat').textContent; return; }
  if (e.type !== 'wait' && e.type !== 'follow') onEvent(e);
}
// posição confirmada, mas o leitor trocou o tipo de alguma peça: ele aprende com ela
function teach(r, f) { const pl = V.placement(f), off = [...sg.cron.keys()]; let n = 0; for (let s = 0; s < 64; s++) if (pl[s] && !off.includes(s) && r.P[s * Eye.NC + Eye.KINDS.indexOf(pl[s])] < 0.5) n++; if (n && n < 9) Eye.learn(r.o, pl, off); }
async function proof(trust) {
  begin.said = false; late = null; sharp = false; pt = performance.now(); const img = grab(), f = fens[fens.length - 1], pl = V.placement(f); if (!img) return; const r = await Eye.read(img, corners).catch(() => null); if (!r || view !== 'play' || fens[fens.length - 1] !== f) return;
  sync(); const off = sg.begin(r.P), m = Eye.match(r.P, pl); sharp = trust || off < 5; if (!sharp) { const l = [...sg.cron.keys()].map(V.sq); sg.cron.clear(); if (!proof.warn) { proof.warn = true; msg(`As peças não batem com a posição em ${l.length} casas (${l.slice(0, 6).join(', ')}${l.length > 6 ? '…' : ''}). Confira o tabuleiro. Se estiver certo, toque em "Achar o tabuleiro de novo".`, true); } return; } if (proof.warn) { proof.warn = false; msg(''); } if (trust) return Eye.learn(r.o, pl); if (m.bad.length <= 16) late = { o: r.o, pl }; // só vira memória depois que a partida anda
  const sure = m.bad.filter(s => m.conf[s] > 0.97); if (sure.length && sure.length < 3 && !moves.length && !proof.told) { proof.told = true; const L = sure.map(s => `em ${V.sq(s)} eu vejo ${Eye.name(m.see[s])}`).join(' e '); msg(`Confira as peças: ${L}. Se estiver tudo certo, pode jogar.`, true); setTimeout(() => { if (view === 'play' && !editing) msg(''); }, 12000); }
}
let checking = false;
async function sureOf(e) {
  if (checking) return; checking = true; const f = fens[fens.length - 1], t0 = tr.t0, img = grab(), r = img && await Eye.read(img, corners).catch(() => null); checking = false;
  if (view !== 'play' || fens[fens.length - 1] !== f || tr.t0 !== t0 || tr.paused || editing) return; e.ok = true; if (r) e.moves = Eye.agree(r.P, tr.hypotheses().filter(h => h.kind === 'move' || h.kind === 'none'), e.moves); onEvent(e);
}
// a câmera ficou em dúvida entre lances: o leitor de peças olha a forma e tenta decidir
let look2 = 0;
async function second(e) {
  const f = fens[fens.length - 1], t0 = tr.t0; if (look2 === t0) return; look2 = t0; const img = grab(); if (!img) return; const r = await Eye.read(img, corners).catch(() => null); if (!r || view !== 'play' || fens[fens.length - 1] !== f || tr.t0 !== t0 || tr.paused || editing) return;
  const c = Eye.choose(r.P, tr.hypotheses().filter(h => h.kind === 'move' || h.kind === 'none')); if (c && c.h.kind === 'move' && c.margin > 4 && c.own > (e.options.length === 1 && e.options[0].moves[0] === c.h.moves[0] ? -9 : -3)) onEvent({ type: 'move', moves: c.h.moves, margin: c.margin, ok: true });
}
function finish() {
  if (!moves.length) return msg('Ainda não há lances para revisar.', true);
  result = $('res').value; store(); gravar.fim = Filme.Rec.end(); if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } vid.pause(); camOn = false;
  Bot.cancel(); try { native ? native.awake(!!Elo.n) : lock && lock.release(); } catch {}
  review();
}
/* a lista de partidas: entra ao encerrar e ganha a precisão quando a revisão termina */
function arquiva(a, x) { if ((keep || velha) && gid && moves.length > 1 && !fromVideo) Partidas.guarda({ g: gid, fen: begun, m: moves.map(code), n: { ...names }, r: result, bot, a: a || null, ...(origem ? { o: origem, em: quando, e: elos } : {}), ...(x ? { x } : {}) }); }
function abreVelha(g) { const p = Partidas.acha(g); if (!p) return false; if (camOn) camOff(); keep = false; velha = true; gid = p.g; origem = p.o || ''; elos = p.e || null; quando = p.em; clk = null; bot = p.bot || null; loadMoves(p.m, p.fen); names = { ...p.n }; result = p.r; $('res').value = result; review(); return true; }
function drawPartidas() { const l = Partidas.resumo(Date.now(), Partidas.filtra().slice(0, 3)); $('phBox').hidden = !l.length; $('ph').innerHTML = l.map(p => `<button data-g="${esc(p.g)}"><span><b>${esc(p.t)}</b><span>${esc(p.s)}</span></span><output>${p.a}</output></button>`).join(''); }
$('ph').onclick = e => { const b = e.target.closest('[data-g]'); if (b) abreVelha(b.dataset.g); }; $('phM').onclick = () => tab('hist'); Historico.init({ abre: abreVelha, fitas: () => Filme.Rec.todas() });
$('phX').onclick = () => $('apa').showModal(); $('apN').onclick = () => $('apa').close();
$('apY').onclick = () => { $('apa').close(); Partidas.apaga(gid); Filme.Rec.apaga(gid).catch(() => {}); if (keep) try { localStorage.removeItem('xadrez-mesa'); } catch {} keep = velha = false; gid = ''; sai(); };
function regrade() { moves.forEach((_, i) => grade(i)); }
let mined = false;
let quando = 0; const sai = () => { const h = volta === 'hist'; goHome(); if (h) tab('hist'); }; // a revisão aberta pelo histórico volta para ele
function review() { volta = view === 'hist' ? 'hist' : view === 'review' ? volta : ''; Promise.resolve(gravar.fim).then(gravar.olha); pending = null; coach = null; mined = !keep || !moves.length; arquiva(); $('phX').hidden = !Partidas.acha(gid) || !(keep || velha); regrade(); idx = moves.length; show('review'); eng.poke(); drawReview(); }
window.__back = () => { if ($('filme').open) { $('filme').close(); return true; } for (const d of ['sure', 'apa']) if ($(d).open) { $(d).close(); return true; } if ($('cfg').open) { $('cfg').close(); return true; } if (view === 'setup' && !camOn) return false; if (view === 'learn' || view === 'puz' || view === 'hist') { tab('setup'); return true; } back(); return true; }; // botão voltar do Android
function back() { if (view === 'lesson') return Learn.leave(); if (view === 'pos') { editing = true; overlay(); show('setup'); if (camOn && !handOn) find(); return; } view === 'review' ? sai() : goHome(); }
function camOff() {
  Learn.camLost(); // sem câmera não existe quadro pequeno nem tabuleiro calibrado
  if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; camOn = false; vid.pause(); vid.srcObject = null; vid.removeAttribute('src'); fromVideo = false; corners = null; overlay();
  $('intro').hidden = false; $('cam').hidden = true; startTxt(); $('noCam').hidden = false; $('startHint').hidden = false; msg('');
}
function goHome() {
  Filme.Rec.end();
  if (native) native.awake(!!Elo.n); SD.hush(); Bot.cancel(); pending = null; coach = null; camOff(); ask(null); show('setup');
}
function loadMoves(list, fen) { newGame(fen); for (const u of list) if (!push(u)) break; }
$('start').onclick = () => radio('pos') === 'm' && !fromVideo ? Pos.open(camOn) : begin(false);
$('resume').onclick = () => { const s = stored(); if (!s) return; keep = true; velha = false; origem = ''; elos = null; gid = s.g || ''; loadMoves(s.m, s.fen); names = s.names; result = s.result; bot = s.bot || null; clk = null;
  if (s.clk) { clk = new Clock(1, 0); clk.base = s.clk.base; clk.inc = s.clk.inc; clk.left = s.clk.left; clk.turn = game.turn(); clk.since = performance.now(); }
  if (!bot) { $('nw').value = names.w; $('nb').value = names.b; } if (game.isGameOver() || (s.result && s.result !== '*')) return review(); begin(true); };
$('home').onclick = back;
$('logo').onclick = () => { if (view === 'setup') return scrollTo({ top: 0, behavior: 'smooth' }); if (view === 'play' && moves.length && !ended()) return $('sure').showModal(); volta = ''; view === 'learn' || view === 'puz' || view === 'hist' ? tab('setup') : back(); }; // a marca leva ao início
$('suN').onclick = () => $('sure').close(); $('suY').onclick = () => { $('sure').close(); back(); };
function tab(v) { // troca de área sem perder a câmera de quem pratica no tabuleiro
  if (v !== 'puz') Puz.stop(); if (camOn && !((v === 'learn' || v === 'puz') && Learn.cam) && !Learn.calib) camOff(); show(v); if (v === 'learn') Learn.draw(); if (v === 'hist') Historico.abre(); if (v === 'puz') { Learn.where(); Puz.draw(); Puz.forge(mkWorker, () => view !== 'puz' && view !== 'lesson'); }
}
$('tabs').onclick = e => { const b = e.target.closest('[data-v]'); if (b && b.dataset.v !== view) tab(b.dataset.v); }; $('noCam').onclick = () => radio('pos') === 'm' ? Pos.open(false) : begin(false);
$('end').onclick = finish;
$('undo').onclick = () => { if (!moves.length) return; over = null; if (clk) clk.resume(performance.now()); $('res').value = result = '*'; pop(); pending = null; if (bot && game.turn() === bot.c && moves.length) pop(); sync(); if (camOn && !fromVideo) { tr.paused = true; $('pause').textContent = 'Retomar leitura'; $('stat').textContent = STAT.paused; } said = Math.min(said, moves.length - 1); ask(null); if (coach) Object.assign(coach, { wait: null, hold: false, fb: null, fen: '' }); drawLive(); eng.poke(); askBot(); coachStep(); };
$('pause').onclick = () => { tr.paused = !tr.paused; $('pause').textContent = tr.paused ? 'Retomar leitura' : 'Pausar leitura'; if (!tr.paused) tr.stuck = 0; };
$('fix').onclick = async () => {
  if (!editing) { $('fix').disabled = true; msg('Procurando o tabuleiro…'); const ok = Eye.ready && await refind(fens[fens.length - 1]); $('fix').disabled = false; if (!ok) { editing = true; byHand(true); $('camWrap').classList.remove('mini'); overlay(); $('fix').textContent = 'Pronto'; msg('Não achei sozinho. Arraste os cantos até a borda das casas e toque em "Pronto".'); scrollTo(0, 0); return; } }
  const img = grab(); if (!img) return; editing = false; handOn = false; overlay(); $('fix').textContent = 'Achar o tabuleiro de novo';
  tr.ref = null; tr.corners = corners; tr.paused = false; sg.wipe(); sharp = false; pt = 0; $('pause').textContent = 'Pausar leitura'; const q = tr.calibrate(img, fens[fens.length - 1], fens[fens.length - 2]); ask(null);
  msg(q.bad.length > 4 ? `Ainda há casas confusas: ${q.bad.slice(0, 8).join(', ')}. Confira se as peças estão como na tela.` : 'Leitura retomada.', q.bad.length > 4);
};
$('flipL').onclick = () => { flipL = !flipL; drawLive(); }; $('flipR').onclick = () => { flipR = !flipR; drawReview(); };
$('file').onchange = async e => {
  const f = e.target.files[0]; if (!f) return; e.target.value = ''; fromVideo = true; vid.srcObject = null; vid.src = URL.createObjectURL(f);
  vid.onloadeddata = () => { vid.onloadeddata = null; camReady(); $('start').textContent = 'Ler este vídeo'; };
  vid.onerror = () => { if (fromVideo) msg('Este navegador não conseguiu abrir o vídeo. Tente MP4.', true); }; vid.load(); try { await vid.play(); vid.pause(); vid.currentTime = 0; } catch {}
  $('cam').scrollIntoView();
};
function startTxt() { const m = radio('pos') === 'm'; $('start').textContent = !camOn ? 'Abrir câmera' : m && !fromVideo ? 'Ler o tabuleiro' : 'Começar partida'; $('noCam').textContent = m ? 'Montar na tela' : 'Sem câmera'; $('posHint').hidden = !m; }
for (const e of document.querySelectorAll('input[name=pos]')) e.onchange = startTxt;
function finishVideo() { $('stat').textContent = 'Vídeo lido até o fim.'; if (moves.length) finish(); else msg('Não reconheci nenhum lance. O vídeo precisa começar na posição inicial, com os cantos bem marcados.', true); }
{ const b = $('start').onclick; $('start').onclick = () => { if (!camOn) return openCam(); b(); if (fromVideo && view === 'play') { lastT = -1; vid.playbackRate = 2; vid.play(); } }; }
function fromPgn(t, solta) { // solta: o exemplo, que não entra no histórico
  const c = new Chess(); try { c.loadPgn(t); } catch { return false; } const h = c.history({ verbose: true }); if (!h.length) return false; const f0 = h[0].before === new Chess().fen() ? '' : h[0].before;
  const g = c.getHeaders ? c.getHeaders() : c.header(), n = x => x && x !== '?' ? x : null; keep = false; velha = !solta; origem = solta ? '' : 'pgn'; elos = +g.WhiteElo || +g.BlackElo ? { w: +g.WhiteElo || 0, b: +g.BlackElo || 0 } : null; bot = null; clk = null; loadMoves(h.map(m => m.lan), f0); names = { w: n(g.White) || $('nw').value, b: n(g.Black) || $('nb').value }; result = g.Result || '*'; $('res').value = result; { const D = (g.UTCDate || g.Date || '').split('.').map(Number), H = (g.UTCTime || '').split(':').map(Number), e = D.length === 3 && D.every(x => x > 0) ? g.UTCDate && H.length === 3 ? Date.UTC(D[0], D[1] - 1, D[2], ...H) : new Date(D[0], D[1] - 1, D[2], 12).getTime() : NaN; quando = e < Date.now() ? e : Date.now(); gid = solta ? '' : 'pgn' + R.hash(h.map(m => m.lan).join() + names.w + '|' + names.b + (g.UTCDate || g.Date || '') + (g.UTCTime || '')); } store(); review(); return true;
}
$('load').onclick = () => { const ok = fromPgn($('pgn').value.trim()); $('pgnM').hidden = ok; $('pgnM').textContent = ok ? '' : 'Não consegui ler esse PGN. Confira se copiou o texto inteiro.'; if (ok) $('pgn').value = ''; };
$('sample').onclick = () => fromPgn('[White "Paul Morphy"]\n[Black "Duque e Conde"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0', true);

/* ---------- desenho ---------- */
{ const st = document.createElement('style'); st.textContent = Object.entries(PIECES).map(([k, v]) => `.board .p-${k}{background-image:url("data:image/svg+xml,${encodeURIComponent(v)}")}`).join(''); document.head.append(st); }
function board(el, fen, o) {
  const pl = V.placement(fen), order = [...Array(64).keys()]; if (o.flip) order.reverse();
  const N = { p: 'peão', n: 'cavalo', b: 'bispo', r: 'torre', q: 'dama', k: 'rei' };
  let h = '';
  order.forEach((i, k) => {
    const s = V.sq(i), p = pl[i], w = p && p === p.toUpperCase(), cl = [((i >> 3) + i % 8) % 2 ? 'd' : 'l', p ? 'p-' + (w ? 'w' : 'b') + p.toUpperCase() : '', o.hit && o.hit.includes(s) ? 'hit' : '', o.sel === s ? 'sel' : '', o.dots && o.dots.includes(s) ? 'dot' : '', o.mark && o.mark.includes(s) ? 'mk' : '', o.good && o.good.includes(s) ? 'okq' : '', o.no && o.no.includes(s) ? 'noq' : ''].join(' ');
    h += `<button data-s="${s}" class="${cl}" aria-label="${s}${p ? ' ' + N[p.toLowerCase()] + (w ? ' branco' : ' preto') : ''}"${o.click ? '' : ' tabindex="-1"'}>` + (k % 8 === 0 ? `<span class="co r">${s[1]}</span>` : '') + (k > 55 ? `<span class="co f">${s[0]}</span>` : '') + (o.bub && o.bub.s === s ? `<span class="bub" style="background:${o.bub.c.color};color:${o.bub.c.dark ? '#24140a' : '#fff'}">${R.selo(o.bub.c.k)}</span>` : '') + '</button>';
  });
  const list = o.arrows || (o.arrow ? [o.arrow] : []), col = o.ac || '#3f9a63';
  if (list.length) h += '<svg viewBox="0 0 8 8" aria-hidden="true">' + list.map(ar => {
    const c = s => { let x = s.charCodeAt(0) - 97, y = 8 - s[1]; if (o.flip) { x = 7 - x; y = 7 - y; } return [x + 0.5, y + 0.5]; }, [a, b] = [c(ar.slice(0, 2)), c(ar.slice(2, 4))], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, e = [b[0] - ux * 0.35, b[1] - uy * 0.35];
    return `<g fill="${col}" stroke="none" opacity=".9"><path d="M${a[0] + ux * 0.42} ${a[1] + uy * 0.42}L${e[0]} ${e[1]}" stroke="${col}" stroke-width=".17"/><path d="M${b[0]} ${b[1]}L${e[0] - uy * 0.25} ${e[1] + ux * 0.25}L${e[0] + uy * 0.25} ${e[1] - ux * 0.25}z"/></g>`;
  }).join('') + '</svg>';
  el.innerHTML = h; if (el.refaz) el.refaz();
}
/* material: peças que cada lado capturou e quem está na frente (peão 1, cavalo e bispo 3, torre 5, dama 9) */
const PCSS = Object.fromEntries(Object.entries(PIECES).map(([k, v]) => [k, `url("data:image/svg+xml,${encodeURIComponent(v)}")`]));
function material(fen) { let v = 0; for (const c of fen.split(' ')[0]) if (/[a-z]/i.test(c)) v += (c < 'a' ? 1 : -1) * R.VAL[c.toLowerCase()]; return v; }
function drawMat(pre, n, flip) {
  const d = material(fens[n]), PL = { q: ['dama', 'damas'], r: ['torre', 'torres'], b: ['bispo', 'bispos'], n: ['cavalo', 'cavalos'], p: ['peão', 'peões'] };
  for (const c of 'wb') {
    const el = $(pre + ((c === 'w') === !flip ? '0' : '1')), foe = c === 'w' ? 'b' : 'w', got = { q: 0, r: 0, b: 0, n: 0, p: 0 }, adv = c === 'w' ? d : -d;
    for (let i = 0; i < n; i++) if (moves[i].color === c && moves[i].captured) got[moves[i].captured]++;
    const say = Object.entries(got).filter(x => x[1]).map(([k, q]) => q + ' ' + PL[k][+(q > 1)]).join(', ');
    el.innerHTML = `<span class="who">${esc(nm(c))}</span><span class="cap${Object.values(got).reduce((x, y) => x + y, 0) > 9 ? ' mui' : ''}" role="img" aria-label="${say ? 'Capturou ' + say : 'Nenhuma captura'}">` + Object.entries(got).filter(x => x[1]).map(([k, q], g) => Array.from({ length: q }, (_, i) => `<i class="${g && !i ? 'gap' : ''}" data-p="${foe + k.toUpperCase()}"></i>`).join('')).join('') + '</span>' + (adv > 0 ? `<span class="adv" aria-label="Vantagem de ${adv} em material">+${adv}</span>` : '');
    for (const i of el.querySelectorAll('i')) i.style.backgroundImage = PCSS[i.dataset.p];
  }
}
const tag = g => { const c = C[g.k]; return `<span class="tag" style="background:${c.color}${c.dark ? ';color:#24140a' : ''}">${R.selo(g.k)} ${c.name}</span>`; };
function evbar(el, fen, flip) { const e = evals.get(fen) || evAt(fens.indexOf(fen)), i = el.firstElementChild, p = e ? R.win(e.lines[0]) * 100 : 50; i.style.transform = `scaleY(${(p / 100).toFixed(3)})`; i.style.transformOrigin = flip ? '50% 0' : '50% 100%'; el.title = 'Chance das brancas: ' + Math.round(p) + '%'; }
function list(el, cur, notes) {
  el.innerHTML = moves.map((m, i) => (ply(i) % 2 ? (i ? '' : '<span>1.</span><span>…</span>') : `<span>${ply(i) / 2 + 1}.</span>`) + `<button data-i="${i + 1}" aria-current="${cur === i + 1}">${R.pt(m.san)}${notes && grades[i] ? `<i style="background:${C[grades[i].k].color}${C[grades[i].k].dark ? ';color:#24140a' : ''}" title="${C[grades[i].k].name}">${R.selo(grades[i].k)}</i>` : m.irr ? '<i class="irr" title="Fora da regra">x</i>' : ''}</button>`).join('');
  const b = el.querySelector('[aria-current=true]'); if (b) el.scrollTop = b.offsetTop - el.clientHeight / 2;
}
const pts = e => !e ? '' : e.lines[0].mate !== undefined ? e.lines[0].mate ? (e.lines[0].mate < 0 ? '-' : '') + 'M' + Math.abs(e.lines[0].mate) : '#' : (e.lines[0].cp > 0 ? '+' : e.lines[0].cp < 0 ? '-' : '') + (Math.abs(e.lines[0].cp) / 100).toFixed(1).replace('.', ',');
const IRR = '<span class="tag irr">Fora da regra</span>', still = matchMedia('(prefers-reduced-motion:reduce)'), seenAt = {};
function slide(el, m, key) { // só anima quando o lance é novo naquela tela
  const k = m ? m.after : ''; if (seenAt[key] === k) return; const had = seenAt[key] !== undefined; seenAt[key] = k; if (!m || !had || still.matches || !el.animate || Arrasta.agora) return;
  const A = el.querySelector(`[data-s=${m.from}]`), B = el.querySelector(`[data-s=${m.to}]`), p = [...B.classList].find(c => c.startsWith('p-')); if (!p || !B.offsetWidth) return;
  const g = document.createElement('i'); g.className = 'gho ' + p; g.style.cssText = `left:${B.offsetLeft}px;top:${B.offsetTop}px;width:${B.offsetWidth}px;height:${B.offsetHeight}px`; el.append(g); B.classList.add('hid');
  g.animate([{ transform: `translate(${A.offsetLeft - B.offsetLeft}px,${A.offsetTop - B.offsetTop}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' }).finished.catch(() => {}).then(() => { g.remove(); B.classList.remove('hid'); });
}
function drawLive() {
  const n = moves.length, m = moves[n - 1], g = grades[n - 1], on = notesOn(), fen = fens[n], bm = botTurn() && !fromVideo && botMove();
  const legal = sel ? new Chess(fen).moves({ verbose: true, square: sel }).map(x => x.to) : null;
  board($('lb'), fen, { flip: flipL, hit: m && [m.from, m.to], sel, dots: legal, click: true, bub: on && g ? { s: m.to, c: C[g.k] } : null, arrow: bm ? bm.from + bm.to : coach && coach.arrow, ac: bm ? '#d9a648' : coach && coach.ac }); slide($('lb'), m, 'l'); drawFoe(); drawMat('lm', n, flipL);
  $('lev').hidden = !on; evbar($('lev'), fen, flipL);
  $('now').innerHTML = m ? `<b>${R.pt(m.san)}</b>${m.irr ? IRR : on ? g ? tag(g) : skip(n - 1) || skip(n) ? '' : '<span class="dim">analisando…</span>' : ''}` : botTurn() ? '' : `<span class="dim">Vez das ${game.turn() === 'w' ? 'brancas' : 'pretas'}: ${esc(nm(game.turn()))}</span>`;
  $('now').hidden = $('lcom').hidden = !!coach; drawCoach(); $('lcom').textContent = m && m.irr ? m.set ? 'Segui com as peças como estavam na mesa.' : why(m.before, m.from, m.to)[0] : on && g ? g.text : ''; list($('lm'), n, on);
}
$('lb').onclick = e => {
  if (over) return;
  const s = e.target.closest('[data-s]'); if (!s) return; const q = s.dataset.s, c = new Chess(fens[fens.length - 1]), p = c.get(q);
  if (sel && sel !== q) { const m = c.moves({ verbose: true, square: sel }).filter(x => x.to === q);
    if (m.length === 1) return manual([m[0].lan]);
    if (m.length > 1) { $('ask').hidden = false; shown = 'promo'; $('ask').innerHTML = '<p><b>Promover a quê?</b></p><div class="row">' + [['q', 'Dama'], ['r', 'Torre'], ['b', 'Bispo'], ['n', 'Cavalo']].map(([k, t]) => `<button data-u="${sel + q + k}">${t}</button>`).join('') + '</div>'; return; } }
  if (sel && sel !== q && !(p && p.color === c.turn())) { const a = c.get(sel); shown = ''; heard.delete('i' + sel + q); ask({ type: 'illegal', from: sel, to: q, piece: a.type, bad: [], options: [] }); sel = null; return drawLive(); }
  sel = p && p.color === c.turn() && sel !== q ? q : null; drawLive();
};
/* com a câmera ligada quem manda é a mesa: rolar a tela com o dedo em cima de uma peça não pode virar lance */
Arrasta($('lb'), { vez: () => view !== 'play' || over || ended() || camOn || fromVideo || botTurn() ? '' : game.turn() });
const KEY = ['brilliant', 'great', 'miss', 'mistake', 'blunder'];
const semNota = i => i < moves.length ? !!moves[i].irr || skip(i) || skip(i + 1) : skip(i), precisao = () => R.accuracy(fens.map((f, i) => evAt(i)), moves, semNota, Chess);
const numero = i => Math.ceil(ply(i + 1) / 2) + (ply(i) % 2 ? '…' : '.'); let rz = ['', null];
function resumir() { // guarda a última conta: a tela é redesenhada a cada lance visitado
  const k = [gid, result, names.w, names.b, moves.length && moves[moves.length - 1].after, grades.map(g => g ? g.k + g.loss : '').join()].join('|'); if (rz[0] !== k) rz = [k, Resumo.faz(Chess, { moves, fens, evals: evAt, grades, omit: semNota, names, result, bot, elo: elos, num: numero })]; return rz[1];
}
function drawReview() {
  const n = moves.length, m = moves[idx - 1], g = grades[idx - 1], fen = fens[idx], bad = g && !g.isBest && g.k !== 'best' && g.k !== 'forced' && g.k !== 'book';
  const before = m && evals.get(m.before), bestU = before && before.lines[0] && before.lines[0].pv[0];
  $('rt').textContent = `${names.w} × ${names.b}${result !== '*' ? ' (' + result.replace('1/2-1/2', '½–½').replace('-', '–') + ')' : ''}`;
  let op = ''; for (let i = 1; i <= n; i++) { const o = OPENINGS[R.hash(R.epd(fens[i]))]; if (o) op = o; } $('ro').textContent = op;
  board($('rb'), fen, { flip: flipR, hit: m && [m.from, m.to], bub: g ? { s: m.to, c: C[g.k] } : null, arrow: bad ? bestU : null }); slide($('rb'), m, 'r'); evbar($('rev'), fen, flipR); drawMat('rm', idx, flipR);
  if (!m) $('rcom').innerHTML = begun ? '<p>A posição que você montou. As setas passam os lances.</p>' : '<p>Posição inicial. As setas passam os lances.</p>';
  else {
    const alt = bad && before ? R.playLine(Chess, m.before, before.lines[0].pv, 6).san : [], num = k => { const x = ply(idx - 1) + k; return x % 2 ? (k ? '' : (x + 1) / 2 + '… ') : x / 2 + 1 + '. '; };
    $('rcom').innerHTML = `<div class="t">${Math.ceil(ply(idx) / 2)}${ply(idx) % 2 ? '.' : '…'} ${R.pt(m.san)} ${g ? tag(g) : m.irr ? IRR : ''}${pts(evals.get(fen)) && pts(evals.get(fen)) !== '#' ? `<span class="dim num">${pts(evals.get(fen))}</span>` : ''}</div><p>${g ? esc(g.text) : m.set ? 'Aqui a câmera perdeu algum lance, e a partida seguiu com as peças como estavam na mesa.' : m.irr ? esc(why(m.before, m.from, m.to)[0]) + (skip(idx) ? ' Sem uma posição válida, o Stockfish não analisa este trecho.' : '') : skip(idx - 1) || skip(idx) ? 'Sem nota, porque a posição antes ou depois deste lance não existe na regra.' : 'Analisando…'}</p>` + (alt.length > 1 ? `<p class="dim">O Stockfish seguiria com ${alt.map((x, k) => num(k) + R.pt(x.san)).join(' ')}</p>` : '');
  }
  const need = fens.filter((f, i) => !skip(i)), done = need.filter(f => eng.good(f)).length, all = need.length;
  $('prog').textContent = eng.dead ? 'Sem análise neste navegador.' : done < all ? `${eng.full ? 'Revisando no notebook' : 'Revisando'}: ${done} de ${all} posições` : 'Revisão completa'; $('bar').firstElementChild.style.transform = `scaleX(${done / all})`; if (done === all && !mined && !fromVideo) { mined = true; Puz.fromGame(fens.slice(), moves.slice(), grades.slice(), mkBest).then(n => { if (n && view === 'review') $('prog').textContent = n === 1 ? 'Um erro desta partida virou puzzle.' : `${n} erros desta partida viraram puzzles.`; }); } $('bar').hidden = done === all;
  const acc = precisao(), z = done === all ? resumir() : null, cnt = { w: {}, b: {} }; moves.forEach((x, i) => { if (grades[i]) cnt[x.color][grades[i].k] = (cnt[x.color][grades[i].k] || 0) + 1; });
  if (acc && z) arquiva(acc, { c: z.cnt, f: Object.fromEntries(z.fases.map(x => [x.k, [x.w && x.w.a, x.b && x.b.a]])), l: z.desempenho, op, fim: z.fim }); const pc = v => v == null ? '–' : v.toFixed(1).replace('.', ',');
  const bola = k => `<i class="sel0" style="background:${C[k].color}${C[k].dark ? ';color:#24140a' : ''}">${R.selo(k)}</i>`, cel = x => `<div class="n">${x ? `${x.a}<span class="tb"><i style="width:${x.a}%"></i></span>` : '–'}</div>`, conta = (k, c) => `<button class="n" data-k="${k}" data-c="${c}"${cnt[c][k] ? '' : ' disabled'} aria-label="${C[k].name}, ${esc(names[c])}: ${cnt[c][k] || 0}">${cnt[c][k] || 0}</button>`;
  $('score').innerHTML = `<div class="top">${esc(names.w)}</div><div class="top dim">Precisão</div><div class="top">${esc(names.b)}</div><div class="acc">${pc(acc && acc.w)}</div><div class="acc"></div><div class="acc">${pc(acc && acc.b)}</div>`;
  $('fas').innerHTML = z ? z.fases.filter(x => x.w || x.b).map(x => cel(x.w) + `<div class="c">${x.n}</div>` + cel(x.b)).join('') + (z.desempenho.w || z.desempenho.b ? `<div class="n">${z.desempenho.w || '–'}</div><div class="l">Desempenho</div><div class="n">${z.desempenho.b || '–'}</div>` : '') : '';
  $('nivT').hidden = !z || !(z.desempenho.w || z.desempenho.b); $('nivT').textContent = 'O desempenho é a conta usada em torneios: o rating do adversário, mais 400 na vitória ou menos 400 na derrota. No empate, fica igual ao dele.';
  $('resm').hidden = !z || !z.frases.length; $('resm').innerHTML = z ? '<h3>Resumo</h3>' + z.frases.map(x => `<p>${esc(x)}</p>`).join('') : '';
  $('momB').hidden = !z || !z.momentos.length; $('mom').innerHTML = z ? z.momentos.map(x => `<button data-i="${x.i}">${bola(x.k)}<span><b>${x.num} ${esc(x.s)}</b><span>${C[x.k].name}${x.m ? `, melhor era ${esc(x.m)}` : ''}</span></span><output>${x.de}% → ${x.a}%</output></button>`).join('') : '';
  $('notas').innerHTML = R.ORDEM.filter(k => k !== 'forced' || cnt.w[k] || cnt.b[k]).map(k => conta(k, 'w') + `<div class="c">${bola(k)}${C[k].name}</div>` + conta(k, 'b')).join('');
  graph(); list($('rm'), idx, true);
}
function graph() {
  const s = $('graph'), w = s.clientWidth || 300, h = 110, n = Math.max(1, moves.length), x = i => 6 + (w - 12) * i / n, y = i => { const e = evAt(i); return h - (e ? R.win(e.lines[0]) : 0.5) * (h - 8) - 4; };
  const pts = fens.map((f, i) => x(i).toFixed(1) + ' ' + y(i).toFixed(1));
  s.setAttribute('viewBox', `0 0 ${w} ${h}`);
  s.innerHTML = `<path d="M${x(0)} ${h}L${pts.join('L')}L${x(moves.length)} ${h}z" fill="#cfc1ae"/><path d="M0 ${h / 2}H${w}" stroke="#efe9de" stroke-opacity=".25"/><path d="M${x(idx)} 0V${h}" stroke="#d9a648" stroke-width="2"/>` +
    grades.map((g, i) => g && KEY.includes(g.k) ? `<circle cx="${x(i + 1)}" cy="${y(i + 1)}" r="5" fill="${C[g.k].color}" stroke="#fff" stroke-width="1.5"/>` : '').join('');
}
const goto = i => { idx = Math.max(0, Math.min(moves.length, i)); drawReview(); };
$('graph').onclick = e => { const b = e.currentTarget.getBoundingClientRect(); goto(Math.round((e.clientX - b.left - 6) / (b.width - 12) * moves.length)); };
$('notas').onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; const l = grades.map((g, i) => g && g.k === b.dataset.k && moves[i].color === b.dataset.c ? i + 1 : 0).filter(Boolean); if (l.length) { goto(l.find(i => i > idx) || l[0]); $('rb').scrollIntoView({ behavior: 'smooth', block: 'center' }); } };
$('mom').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { goto(+b.dataset.i); $('rb').scrollIntoView({ behavior: 'smooth', block: 'center' }); } };
$('rm').onclick = e => { const b = e.target.closest('[data-i]'); if (b) goto(+b.dataset.i); };
$('r0').onclick = () => goto(0); $('r1').onclick = () => goto(idx - 1); $('r2').onclick = () => goto(idx + 1); $('r3').onclick = () => goto(moves.length);
$('key').onclick = () => { const k = grades.map((g, i) => g && KEY.includes(g.k) ? i + 1 : 0).filter(Boolean); if (k.length) goto(k.find(i => i > idx) || k[0]); };
$('lvl').onchange = e => { deepMs = +e.target.value; drawReview(); eng.poke(); };
addEventListener('keydown', e => { if (view !== 'review' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (e.key === 'ArrowLeft') goto(idx - 1); else if (e.key === 'ArrowRight') goto(idx + 1); });
$('copy').onclick = async () => { let ok = true; try { await navigator.clipboard.writeText(pgnText()); } catch { ok = false; } $('copy').textContent = ok ? 'Copiado' : 'Não deu para copiar'; setTimeout(() => $('copy').textContent = 'Copiar PGN', 1800); };
{ // baixar PGN: pela permissão do Claude ou, no arquivo solto, pelo navegador
  const file = () => new Blob([pgnText()], { type: 'application/x-chess-pgn' });
  if (native) { $('save').hidden = false; $('save').textContent = 'Compartilhar'; $('save').onclick = () => native.share(pgnText()); }
  else if (window.claude && claude.use) claude.use('downloads').then(d => { if (d) { $('save').hidden = false; $('save').onclick = () => d.save({ filename: 'partida.pgn', data: file() }).catch(() => {}); } }).catch(() => {});
  else { $('save').hidden = false; $('save').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(file()); a.download = 'partida.pgn'; a.click(); }; }
}
/* ---------- início: modo, bot e tempo ---------- */
const radio = n => document.querySelector(`input[name=${n}]:checked`).value, pickRadio = (n, v) => { const e = document.querySelector(`input[name=${n}][value="${v}"]`); if (e) e.checked = true; };
const num = (id, a, b) => Math.min(b, Math.max(a, Math.round(+$(id).value) || a));
function tcVal() { const v = $('tc').value; return !v ? [0, 0] : v === 'c' ? [num('tcMin', 1, 180), num('tcInc', 0, 60)] : v.split('|').map(Number); }
$('sty').innerHTML = Object.entries(Maia.STYLES).map(([k, x]) => `<option value="${k}">${x.n}</option>`).join('');
function drawSetup() {
  const b = radio('mode') === 'bot', r = +$('rate').value, t = Bot.tier(r), v = $('tc').value; $('two').hidden = b; $('botSet').hidden = !b; $('tcOwn').hidden = v !== 'c'; $('tcHint').hidden = !v;
  $('botNum').textContent = r; $('botName').textContent = t.name; const hi = r > Maia.TOP; $('botAbout').textContent = t.about; $('sty').disabled = hi; $('styD').textContent = hi ? `Acima de ${Maia.TOP} quem joga é o Stockfish, sem personalidade.` : Maia.STYLES[$('sty').value].d; if (b && !hi) Maia.load().then(() => view === 'play' && drawFoe()); $('botPic').style.backgroundImage = pic(r, radio('col') === 'b' ? 'w' : 'b');
  if (!camOn) $('startHint').textContent = b ? 'Abra a câmera para jogar no tabuleiro de verdade. Em "Sem câmera", a partida fica só na tela.' : 'Em "Sem câmera", você toca os lances na tela. A análise é a mesma.';
  try { localStorage.setItem('chesslizer-inicio', JSON.stringify({ mode: radio('mode'), col: radio('col'), r, sty: $('sty').value, tc: v, m: $('tcMin').value, i: $('tcInc').value })); } catch {}
}
try { const v = JSON.parse(localStorage.getItem('chesslizer-inicio')); if (v) { pickRadio('mode', v.mode); pickRadio('col', v.col); $('rate').value = v.r; if (v.sty) $('sty').value = v.sty; $('tc').value = v.tc; $('tcMin').value = v.m; $('tcInc').value = v.i; } } catch {}
for (const e of document.querySelectorAll('#setup input[type=radio],#rate,#sty,#tc,#tcMin,#tcInc')) e.addEventListener('input', drawSetup);
for (const [id, d] of [['rDown', -50], ['rUp', 50]]) $(id).onclick = () => { $('rate').value = +$('rate').value + d; drawSetup(); };
drawSetup();

/* ---------- ajustes ---------- */
{ const S = SD.S, f1 = v => (+v).toFixed(1).replace('.', ',') + '×'; let tries = 0;
  function voices() {
    const l = SD.voices(), el = $('sVoice'), old = l.some(v => v.id === S.voice);
    el.innerHTML = '<option value="">Padrão do celular</option>' + l.map(v => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join(''); el.value = old ? S.voice : '';
    $('sVoiceMsg').hidden = l.length > 0; $('sVoiceMsg').textContent = tries < 6 ? 'Procurando as vozes instaladas…' : 'Não achei nenhuma voz em português. Instale uma nos ajustes do Android.';
    if (!l.length && tries++ < 6 && ($('cfg').open || Elo.n)) setTimeout(voices, 600);
  }
  function fill() {
    $('sMute').checked = S.mute; $('sNotes').checked = S.notes; $('sFair').checked = S.fair; pickRadio('sty', S.style); pickRadio('bz', S.buzz); $('sRate').value = S.rate; $('sPitch').value = S.pitch; $('sVol').value = S.vol; $('sTone').value = S.tone;
    $('oRate').textContent = f1(S.rate); $('oPitch').textContent = S.pitch < 0.85 ? 'Grave' : S.pitch > 1.15 ? 'Agudo' : 'Natural'; $('oVol').textContent = S.vol + '%';
    $('evs').innerHTML = '<span class="h"></span><span class="h">Voz</span><span class="h">Bipe</span><span class="h">Vibra</span><span class="h"></span>' + Object.entries(SD.EVENTS).map(([k, e]) => `<span>${e.n}</span>` + ['voz', 'bipe', 'vibração'].map((n, i) => `<label><input type="checkbox" id="ev-${k}-${i}" data-k="${k}" data-i="${i}"${S.ev[k][i] ? ' checked' : ''} aria-label="${e.n}: ${n}"></label>`).join('') + `<button data-try="${k}" aria-label="Testar ${e.n}">Testar</button>`).join('');
  }
  const done = () => { SD.apply(); fill(); if (view === 'play') drawLive(); };
  $('sTone').innerHTML = Object.entries(SD.TONES).map(([k, t]) => `<option value="${k}">${t.n}</option>`).join('');
  const prep = () => { tries = 0; fill(); voices(); }; window.__ajustes = prep;
  $('set').onclick = () => { $('sMore').hidden = !(native && native.ttsSettings); Elo.draw(); gravar.lista(); $('cfg').showModal(); $('cfg').scrollTop = 0; prep(); };
  $('cfgX').onclick = () => $('cfg').close(); $('sMore').onclick = () => native.ttsSettings();
  const demo = () => { SD.hush(); SD.speak(SD.fan() ? 'O dragão devora a torre em dê cinco. Xeque! O rei está em perigo.' : 'Cavalo captura torre em dê cinco. Xeque.'); }; $('sTry').onclick = demo;
  $('sMute').onchange = e => { S.mute = e.target.checked; if (S.mute) SD.hush(); done(); }; $('sNotes').onchange = e => { S.notes = e.target.checked; done(); };
  $('sFair').onchange = e => { S.fair = e.target.checked; done(); };
  $('sVoice').onchange = e => { S.voice = e.target.value; done(); demo(); };
  $('sRate').onchange = e => { S.rate = +e.target.value; done(); demo(); }; $('sPitch').onchange = e => { S.pitch = +e.target.value; done(); demo(); };
  $('sTone').onchange = e => { S.tone = e.target.value; done(); SD.notify('check', '', 'b'); }; $('sVol').onchange = e => { S.vol = +e.target.value; done(); SD.notify('check', '', 'b'); };
  for (const e of document.querySelectorAll('input[name=sty]')) e.onchange = () => { S.style = radio('sty'); done(); demo(); };
  for (const e of document.querySelectorAll('input[name=bz]')) e.onchange = () => { S.buzz = +radio('bz'); done(); SD.notify('check', '', 'x'); };
  $('evs').onchange = e => { const { k, i } = e.target.dataset; S.ev[k][i] = +e.target.checked; SD.save(); if (e.target.checked) SD.notify(k, SD.EVENTS[k].ex, 'vbx'[i]); }; // ao ligar, já mostra como é
  $('evs').onclick = e => { const k = e.target.dataset.try; if (!k) return; const v = S.ev[k]; SD.hush(); 'vbx'.split('').forEach((c, i) => v[i] && SD.notify(k, SD.EVENTS[k].ex, c)); };
  const said_ = t => { $('bkM').hidden = false; $('bkM').textContent = t; };
  $('bkS').onclick = () => { const t = Save.backup(), n = `Chesslizer progresso ${new Date().toISOString().slice(0, 10)}.json`; if (native && native.saveFile) return void native.saveFile(n, t); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.download = n; a.click(); said_('Cópia salva.'); };
  window.__saved = ok => said_(ok ? 'Cópia salva. Guarde o arquivo no Drive ou mande para você mesmo.' : 'A cópia não foi salva.');
  $('bkL').onclick = () => $('bkF').click(); $('bkF').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { Save.restore(await f.text()); said_('Progresso restaurado. Reabrindo…'); setTimeout(() => location.reload(), 900); } catch { said_('Esse arquivo não é uma cópia do Chesslizer.'); } };
  $('cfg').addEventListener('click', e => { const a = e.target.dataset.all; if (!a) return; for (const [k, d] of Object.entries(SD.EVENTS)) S.ev[k] = a === '0' ? [d.v, d.b, d.x] : ['v', 'b', 'x'].map(c => +(c === a)); done(); });
}
/* ---------- vídeos da partida ---------- */
const gravar = { on: true, fim: null, info: null,
  async olha() { gravar.info = (keep || velha) && !fromVideo && gid ? await Filme.Rec.tem(gid) : null; $('film').hidden = !moves.length || !Filme.pode; },
  async lista() { const l = await Filme.Rec.todas().catch(() => []), mb = l.reduce((a, x) => a + x.bytes, 0) / 1e6; $('gvL').hidden = !l.length; $('gvT').textContent = l.length ? `${l.length === 1 ? 'Uma gravação guardada' : l.length + ' gravações guardadas'}, ${mb < 1 ? 'menos de 1' : Math.round(mb)} MB` : ''; },
  dados: () => gravar.estado() };
{ try { const v = JSON.parse(localStorage.getItem('chesslizer-gravar')); if (v === false) gravar.on = false; } catch {}
  $('gvBox').hidden = !Filme.pode; $('sRec').checked = gravar.on; $('sRec').onchange = e => { gravar.on = e.target.checked; try { localStorage.setItem('chesslizer-gravar', JSON.stringify(gravar.on)); } catch {} if (!gravar.on) Filme.Rec.end(); }; $('gvD').onclick = async () => { for (const x of await Filme.Rec.todas().catch(() => [])) await Filme.Rec.apaga(x.id); gravar.info = null; gravar.lista(); };
  const arte = { pecas: PIECES, tabuleiro: getComputedStyle($('lb')).backgroundImage.replace(/^url\(["']?|["']?\)$/g, ''), marca: $('logo').querySelector('svg').outerHTML }, b64 = b => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1)); r.onerror = no; r.readAsDataURL(b); });
  async function salva(blob, nome, anda) { // no Android vai para a galeria, em pedaços, para não encher a memória
    if (native && native.fileOpen) { const a = native.fileOpen(nome, 'video/mp4'); if (a !== 'ok') return { x: a === 'permissao' ? 'Libere o armazenamento e toque em salvar de novo.' : 'Não consegui criar o arquivo na galeria.' }; const k = 393216; for (let i = 0; i < blob.size; i += k) { if (!native.fileWrite(await b64(blob.slice(i, i + k)))) { native.fileClose(false); return { x: 'Não coube no celular. Libere espaço e tente de novo.' }; } anda && anda(Math.min(1, (i + k) / blob.size)); } return native.fileClose(true) ? { ok: true, x: 'Vídeo salvo na galeria, no álbum Chesslizer.' } : { x: 'Não consegui terminar o arquivo.' }; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return { x: 'Vídeo salvo nos downloads.' };
  }
  const tela = Filme.painel($('fmP'), { arte, partida: () => gravar.dados(), gira: () => flipR, camera: async () => gravar.info, filme: sp => Filme.Rec.filme(gid, sp), salva, envia: native && native.fileShare ? () => native.fileShare() : null, onde: native ? 'na galeria' : 'o vídeo', semCamera: 'Esta partida não tem gravação da câmera. Para gravar as próximas, deixe a opção ligada nos Ajustes.' });
  $('film').onclick = () => { $('filme').showModal(); $('filme').scrollTop = 0; tela.abre(); }; $('fmX').onclick = () => $('filme').close(); $('filme').addEventListener('close', () => tela.fecha());
}
const gro = new ResizeObserver(() => view === 'review' && graph()); gro.observe($('graph'));
Learn.init({ BRASA, tab, view: () => view, board, PIECES, pic: k => PCSS[k].replace(/"/g, "'"), show, grab, msg, wake, loop, camOff, gone, refind, lock: () => { editing = false; overlay(); }, unlock: () => { editing = true; overlay(); find(); }, train: b => begin(false, b), cam: { tr, get on() { return camOn; }, get corners() { return corners; }, set corners(c) { corners = c; tr.corners = c; overlay(); } } });
Pos.init({ show, board, grab, msg, radio, pic: k => PCSS[k], cam: { get on() { return camOn; }, get corners() { return corners; }, set corners(c) { corners = c; overlay(); } }, analisa: f => umaVez(f, 1500), lock: () => { editing = false; overlay(); }, play: (fen, seen) => { begin.said = seen; begin(false, null, fen); } });
show('setup');

/* ---------- notebook: o que ele vê e o que ele pode mandar ---------- */
{
  const txt = id => $(id).hidden ? '' : $(id).textContent.trim(), pct = e => e ? Math.round(R.win(e.lines[0]) * 1000) / 10 : null, cost = new Map();
  const line = i => { const g = grades[i], b = evals.get(moves[i].before); if (!g || g.isBest || g.k === 'best' || g.k === 'forced' || g.k === 'book' || !b) return null; const k = moves[i].before + b.depth; if (!cost.has(k)) { if (cost.size > 400) cost.clear(); const pv = b.lines[0].pv || []; cost.set(k, { u: pv[0] || '', s: R.playLine(Chess, moves[i].before, pv, 6).san.map(x => R.pt(x.san)).join(' ') }); } return cost.get(k); };
  gravar.estado = () => state.partida();
  const buttons = el => [...el.querySelectorAll('button')].filter(b => !b.hidden && !b.disabled).map(b => ({ x: b.textContent, u: b.dataset.u, set: b.dataset.set }));
  const state = {
    tela: () => ({ view, versao: '5.6', cam: camOn, video: fromVideo, w: vw, h: vh, grade: corners && camOn ? corners.map(p => [Math.round(p.x), Math.round(p.y)]) : null, ajuste: editing, lado: sideOk, mao: handOn, msg: txt('msg'), ruim: $('msg').classList.contains('bad'), guardada: !!stored(), rec: view === 'review' && gravar.info ? { mb: Math.round(gravar.info.bytes / 1e5) / 10, id: gid } : null, pratica: Learn.cam, de: Learn.from, meio: Learn.mid, bt: view === 'play' ? [] : ['turn', 'lnCal', 'lsCam'].filter(i => !$(i).hidden && !$(i).closest('[hidden]')).map(i => [i, $(i).textContent]), prof: +$('lvl').value }),
    partida: () => {
      const n = moves.length, bm = botTurn() && !fromVideo ? botMove() : null; let op = ''; for (let i = 1; i <= n; i++) { const o = OPENINGS[R.hash(R.epd(fens[i]))]; if (o) op = o; }
      return { ini: fens[0], montada: !!begun, nomes: names, bot: bot && { r: bot.r, c: bot.c, n: Bot.tier(bot.r).name }, res: result, fim: !!ended(), xeque: !ended() && game.inCheck(), vez: game.turn(), abertura: op, treino: !!coach,
        lances: moves.map((m, i) => { const g = grades[i], l = line(i); return { s: R.pt(m.san), f: m.from, t: m.to, c: m.color, a: m.after, k: m.captured || '', irr: m.irr ? m.set ? 'Aqui a partida seguiu com as peças como estavam na mesa.' : why(m.before, m.from, m.to)[0] : '', g: g ? g.k : '', x: g ? g.text : '', b: l ? l.u : '', l: l ? l.s : '' }; }),
        pgn: n ? pgnText() : '', v: fens.map((f, i) => pct(evAt(i))), p: fens.map((f, i) => pts(evAt(i))), prec: precisao(), resumo: view === 'review' && fens.every((f, i) => skip(i) || eng.good(f)) ? resumir() : null, botJoga: bm ? { u: bm.from + bm.to, s: R.pt(bm.san), x: txt('foeH') } : null, pensando: botTurn() && !bm, motor: eng.full, completo: fens.every((f, i) => skip(i) || (evals.has(f) && evals.get(f).sf)), feitas: fens.filter((f, i) => !skip(i) && eng.good(f)).length, todas: fens.filter((f, i) => !skip(i)).length };
    },
    vivo: () => { const t = performance.now(), c = clk && { turn: clk.turn, run: clk.since !== null && clk.stop === null && !ended(), pausa: clk.stop !== null, base: clk.base }, a = $('ask').hidden ? null : { x: [...$('ask').querySelectorAll('p')].map(p => p.textContent), b: buttons($('ask')), promo: shown === 'promo' };
      const d = { stat: txt('stat'), ask: a, pausa: tr.paused, relogio: c && { ...c, w: Math.round(clk.remaining('w', t)), b: Math.round(clk.remaining('b', t)) }, mentor: coach && view === 'play' ? { fala: txt('coFb'), dica: txt('coTip'), b: ['coHint', 'coBack', 'coGo'].filter(i => !$(i).hidden && !$(i).disabled).map(i => ({ id: i, x: $(i).textContent })), seta: coach.arrow || '' } : null, girar: flipL };
      return { ...d, k: [d.stat, a, d.pausa, c, clk && [clk.left, clk.since, clk.stop], d.mentor, flipL] }; },
    progresso: () => Learn.info(),
    partidas: () => ({ l: view === 'setup' ? Partidas.resumo(Date.now(), Partidas.filtra().slice(0, 5)) : [] }),
    ajustes: () => ({ mudo: SD.S.mute, notas: SD.S.notes, justo: SD.S.fair, vol: SD.S.vol, novo: { modo: radio('mode'), cor: radio('col'), rating: +$('rate').value, estilo: $('sty').value, tempo: $('tc').value, min: +$('tcMin').value, inc: +$('tcInc').value, nw: $('nw').value, nb: $('nb').value, pos: radio('pos') }, estilos: Object.entries(Maia.STYLES).map(([k, x]) => [k, x.n, x.d]), tempos: [...$('tc').options].map(o => [o.value, o.textContent]), topo: Maia.TOP, nivel: Bot.tier(+$('rate').value) }),
    montagem: () => view === 'pos' ? { pl: Pos.place, x: txt('poT'), duvida: Pos.doubt.map(V.sq), vez: radio('pot'), seta: Pos.arrow || '', cheio: Pos.place.some(Boolean) } : {}
  };
  const CLICK = new Set(['undo', 'pause', 'fix', 'end', 'find', 'turn', 'ckp', 'again', 'coHint', 'coGo', 'coBack', 'flipL', 'poR', 'poC', 'poX', 'poA', 'poG', 'resume', 'home', 'noCam', 'start', 'key', 'lnCal', 'lsCam', 'sample']);
  const put = (id, v) => { const e = $(id); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); if (e.onchange) e.onchange({ target: e }); }, pick_ = (n, v) => { const e = document.querySelector(`input[name=${n}][value="${v}"]`); if (e && !e.checked) { e.checked = true; e.dispatchEvent(new Event('input', { bubbles: true })); if (e.onchange) e.onchange({ target: e }); } };
  function run(m) {
    if (m.c === 'toque' && CLICK.has(m.id)) { const b = $(m.id); if (b.disabled) return 'Esse botão não está disponível agora.'; b.click(); return; }
    if (m.c === 'camera') { if (m.on === camOn) return; if (!m.on) return void (view === 'play' ? 0 : camOff()); if (view === 'hist') tab('setup'); else if (!['setup', 'learn', 'puz', 'lesson'].includes(view)) back(); openCam(); return; }
    if (m.c === 'area' && ['setup', 'learn', 'puz', 'hist'].includes(m.v)) { if (m.v === view || (!m.sair && (Learn.mid || (view === 'play' && moves.length && !ended())))) return; if ($('sure').open) $('sure').close(); if (view === 'lesson') Learn.leave(); else if (!['setup', 'learn', 'puz', 'hist'].includes(view)) { volta = ''; back(); if (view !== 'setup') back(); } if (view !== m.v) tab(m.v); return; }
    if (m.c === 'pgn') { const t = $('pgn').value; $('pgn').value = String(m.x || '').slice(0, 60000); $('load').click(); const ok = view === 'review'; if (!ok) $('pgn').value = t; return ok ? '' : 'Não consegui ler esse PGN. Confira se os lances estão completos.'; }
    if (m.c === 'abre' && typeof m.g === 'string') { if (view === 'play' && moves.length && !ended()) return 'Encerre a partida antes de abrir outra.'; return abreVelha(m.g) ? '' : 'Essa partida não está mais no celular.'; }
    if (m.c === 'prof' && [800, 2000, 6000].includes(+m.v)) { put('lvl', m.v); return; }
    if (m.c === 'inicio') { volta = ''; if (view === 'review') goHome(); else if (view !== 'setup') { back(); if (view !== 'setup') tab('setup'); } return; }
    if (m.c === 'novo') { const o = m.o || {}, t = v => String(v ?? '').slice(0, 24); pick_('mode', o.modo); if (o.modo === 'bot') { pick_('col', o.cor); put('rate', +o.rating || 800); put('sty', o.estilo); } else { put('nw', t(o.nw)); put('nb', t(o.nb)); } put('tc', o.tempo ?? ''); if (o.tempo === 'c') { put('tcMin', +o.min || 10); put('tcInc', +o.inc || 0); } pick_('pos', o.pos); drawSetup(); startTxt(); return; }
    if (m.c === 'lance' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m.u)) { if (view !== 'play') return; const l = G.legalOf(Chess, fens[fens.length - 1]).filter(x => x.from + x.to === m.u.slice(0, 4)); if (!l.length) { const w = why(fens[fens.length - 1], m.u.slice(0, 2), m.u.slice(2, 4)); return w[0] ? 'Esse lance não vale. ' + w[0] : ''; } const x = l.find(x => x.promotion === (m.u[4] || (l[0].promotion ? 'q' : undefined))) || l[0]; manual([x.lan]); return; }
    if (m.c === 'resposta') { const b = [...$('ask').querySelectorAll('button')].find(b => (m.u && b.dataset.u === m.u) || (m.set && b.dataset.set === m.set)); if (b) b.click(); return; }
    if (m.c === 'resultado' && ['*', '1-0', '0-1', '1/2-1/2'].includes(m.v)) { $('res').value = m.v; result = m.v; store(); return; }
    if (m.c === 'ajuste') { if (m.k === 'mudo') { SD.S.mute = !!m.v; if (m.v) SD.hush(); } else if (m.k === 'notas') SD.S.notes = !!m.v; else if (m.k === 'justo') SD.S.fair = !!m.v; else if (m.k === 'vol') SD.S.vol = Math.max(10, Math.min(100, +m.v || 100)); SD.apply(); if (view === 'play') drawLive(); return; }
    if (m.c === 'casa' && view === 'pos' && /^[prnbqkPRNBQK]?$/.test(m.p)) { const pl = Pos.place.slice(); pl[G.un(m.s)] = m.p; Pos.place = pl; return; }
    if (m.c === 'vez' && view === 'pos') { pick_('pot', m.v); return; }
  }
  Elo.init({ state, run, tela: () => ({ area: ['learn', 'puz', 'hist', 'lesson'].includes(view) ? [view, $(view), view === 'puz' ? $('today') : null, document.body.className] : null, cfg: ['cfg', $('cfg'), null, ''] }), pics: () => [...Object.entries(PCSS).map(([k, v]) => ['p:' + k, v]), ...Learn.faces()], video: () => camOn && !fromVideo ? vid : null, hello: wake, motor: () => eng.swap(), filme: sp => gravar.info ? Filme.Rec.filme(gid, sp) : null, prep: window.__ajustes });
}
window.__toca = u => manual([u]); window.__tr = () => tr; window.__sg = () => sg; window.__cantos = () => corners; window.__fen = () => fens[fens.length - 1];
window.__app = { eng, Bot, Maia, gravar, umaVez, get clk() { return clk; }, get pending() { return pending; }, clkText: c => Clock.text(clk.remaining(c, performance.now())), get s() { return { view, moves: moves.map(m => m.san), grades: grades.map(g => g && g.k), result, done: fens.filter(f => eng.good(f)).length, all: fens.length, depth: fens.map(f => evals.get(f)?.depth) }; } };
}
