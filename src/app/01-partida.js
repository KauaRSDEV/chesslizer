const $ = id => document.getElementById(id);
const R = Review;
const V = Vision;
const C = R.CLASSES;
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const LIVE_MS = 700;
let deepMs = 2000;
let view = 'setup';
let idx = 0;
let flipL = false;
let flipR = false;
let sel = null;
let fromVideo = false;

/* ---------- partida ---------- */
let game;
let moves;
let fens;
let grades;
let names = { w: 'Brancas', b: 'Pretas' };
let result = '*';
const evals = new Map(); // fen -> {lines, depth, ms}
let begun = ''; // posição de partida, quando não é a inicial
// lances das pretas contam como ímpares mesmo numa posição montada
const ply = i => i + (fens[0].split(' ')[1] === 'b' ? 1 : 0);

function newGame(fen) {
  begun = fen || '';
  game = fen ? new Chess(fen) : new Chess();
  moves = [];
  fens = [game.fen()];
  grades = [];
  result = '*';
  idx = 0;
}

newGame();
const SD = Sound;
const native = SD.native;
const notesOn = () => SD.S.notes && (!coach || coachFb());
// treino com o mentor: {m: dicas | feedback | ambos | pedir}
let coach = null;
const coachFb = () => coach && (coach.m === 'feedback' || coach.m === 'ambos');
const coachTip = () => coach && (coach.m === 'dicas' || coach.m === 'ambos');
const live = () => view === 'play' || view === 'review';
// bot: {r, c}; pending: lance que o bot escolheu e que ainda não foi feito no tabuleiro
let bot = null;
let pending = null;
let thinking = '';
let botLog = {};
let clk = null;
let over = null;
const nm = c => c === 'w' ? names.w : names.b;
const ended = () => over || game.isGameOver();
const botTurn = () => bot && !ended() && game.turn() === bot.c;
/* lance que a regra não deixa, mas que ficou no tabuleiro: "b4d5!"; posição ajustada pela câmera: "=" e a posição */
const G = Segue;
let oddly = new Map();

// posição impossível: o motor não analisa
const skip = i => {
  if (!moves.some(m => m.irr)) return false;
  const f = fens[i];
  if (!oddly.has(f)) oddly.set(f, G.odd(Chess, f));
  return oddly.get(f);
};

const evAt = i => evals.get(fens[i]) || (i > 0 && skip(i) ? evAt(i - 1) : undefined);
const code = m => m.set ? '=' + m.after : m.from + m.to + (m.promotion || '') + (m.irr ? '!' : '');

function irregular(uci) {
  const last = fens[fens.length - 1];
  let m;
  if (uci[0] === '=') {
    const a = G.place(last);
    const b = G.place(uci.slice(1));
    const d = a.map((p, i) => p !== b[i] ? V.sq(i) : '').filter(Boolean);
    const w = last.split(' ')[1];
    m = {
      color: w,
      from: d[0] || 'a1',
      to: d[1] || d[0] || 'a1',
      before: last,
      after: uci.slice(1),
      irr: true,
      set: true,
      san: 'posição ajustada',
      flags: '',
      lan: ''
    };
  } else {
    m = G.force(Chess, last, uci.slice(0, 2), uci.slice(2, 4));
    if (!m) return null;
    m.san =
      (m.piece === 'p' ? m.captured ? m.from[0] : '' : m.piece.toUpperCase()) +
      (m.captured ? 'x' : '') +
      m.to;
  }
  try { game = G.load(Chess, m.after); } catch { return null; }
  return m;
}

function push(uci) {
  let m;
  if (uci[0] === '=' || uci.endsWith('!')) {
    m = irregular(uci);
    if (!m) return null;
  } else {
    try {
      m = game.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
    } catch {
      return null;
    }
  }
  // a posição pode já ter sido analisada em outra partida
  moves.push(m);
  fens.push(m.after);
  grades.push(null);
  grade(moves.length - 1);
  store();
  Filme.Rec.lance(moves.length);
  return m;
}

function pop() {
  if (!moves.length) return;
  if (clk) clk.undo();
  const m = moves.pop();
  fens.pop();
  grades.pop();
  Filme.Rec.volta(moves.length);
  let ok = false;
  if (!m.irr) {
    try { ok = !!game.undo(); } catch {}
  }
  if (!ok) game = G.load(Chess, fens[fens.length - 1]);
  store();
}

function pgnText() {
  const g = Partidas.acha(gid);
  const d = new Date(g ? g.em : Date.now());
  const z = n => String(n).padStart(2, '0');
  const tags = {
    Event: 'Partida na mesa',
    Date: `${d.getFullYear()}.${z(d.getMonth() + 1)}.${z(d.getDate())}`,
    White: names.w,
    Black: names.b,
    Result: result,
    ...(begun ? { SetUp: '1', FEN: begun } : {})
  };
  // PGN não aceita lance irregular: dali em diante a sequência vai como anotação
  const txt = l => l.map((m, i) => (ply(i) % 2 ? (i ? '' : '1... ') : ply(i) / 2 + 1 + '. ') + m.san);
  const all = txt(moves);
  const k = moves.findIndex(m => m.irr);
  return Object.entries(tags).map(([k, v]) => `[${k} "${v.replace(/["\\]/g, '')}"]`).join('\n') +
    '\n\n' +
    (
      k < 0
        ? all.join(' ')
        : `${all.slice(0, k).join(' ')} { ${all[k]} foi um lance irregular. A partida seguiu assim: ${all.slice(k).join(' ')} }`
    ) +
    ' ' +
    result;
}

let keep = true; // exemplo e PGN colado não apagam a última partida jogada
// gid liga a partida à gravação dela; velha: aberta da lista de partidas, não é a que está em andamento
let gid = '', velha = false, volta = '', origem = '', elos = null;

function store() {
  if (keep) {
    try {
      localStorage.setItem(
        'xadrez-mesa',
        JSON.stringify(
          {
            em: Date.now(),
            g: gid,
            fen: begun,
            m: moves.map(code),
            names,
            result,
            bot,
            clk: clk &&
            {
              base: clk.base,
              inc: clk.inc,
              left: { w: clk.remaining('w', performance.now()), b: clk.remaining('b', performance.now()) }
            }
          }
        )
      );
    } catch {}
  }
}

function stored() {
  try {
    const s = JSON.parse(localStorage.getItem('xadrez-mesa'));
    return s && s.m && s.m.length ? s : null;
  } catch {
    return null;
  }
}
