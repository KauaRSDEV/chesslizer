/* Mentor: trilha de lições, prática no tabuleiro de verdade pela câmera e dicas para o treino. */
const R = root.Review;
const V = root.Vision;
const E = root.Eye;
const SD = root.Sound;
const LS = root.LESSONS;
const INI = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const KEY = 'chesslizer-mentor';
const PN = SD.PN;
const fem = k => k === 'q' || k === 'r';
const art = k => (fem(k) ? 'a ' : 'o ') + PN[k];
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const S = {
  done: {},
  tests: {},
  xp: 0,
  days: [],
  wrong: [],
  cam: false,
  narr: false,
  coach: 'ambos',
  rate: 800,
  col: 'w',
  open: ''
};
try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
root.Junta.erros(S);

const save = () => {
  root.Junta.erros(S);
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
};

const BYID = Object.fromEntries(LS.all.map(l => [l.id, l]));
for (const u of LS.units) u.lessons = u.lessons.map(l => BYID[l.id]);
// K: funções do app | run: lição aberta | s: passo atual | held: lição esperando a câmera
let K, run = null, s = null, calib = false, held = null;

/* ---------- Brasa, o mentor: o dragão de bronze das peças, com três expressões ---------- */
const FACE = {};

function faces(b) {
  for (const k in b) FACE[k] = 'url("data:image/svg+xml,' + encodeURIComponent(b[k]) + '")';
}

const face = (el, k) => { el.style.backgroundImage = FACE[k]; };

/* ---------- texto para a voz: "Cf6" vira "cavalo éfe seis" ---------- */
const PL = { R: 'rei', D: 'dama', T: 'torre', B: 'bispo', C: 'cavalo' };
const spoken = t =>
  t.replace(/\bO-O-O\b/g, 'roque grande')
    .replace(/\bO-O\b/g, 'roque pequeno')
    .replace(
      /\b([RDTBC])[a-h1-8]?(x?)([a-h][1-8])\b([+#]?)/g,
      (_, p, x, q, k) =>
        PL[p] + (x ? ' captura em ' : ' ') + SD.at(q) + (k === '+' ? ', xeque' : k ? ', mate' : '')
    )
    .replace(/\b([a-h][1-8])\b/g, q => SD.at(q));

const tell = t => {
  SD.hush();
  SD.notify('tip', spoken(t));
};

/* ---------- progresso ---------- */
const day = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

function streak() {
  const d = new Date();
  let n = 0;
  if (!S.days.includes(day(d))) d.setDate(d.getDate() - 1);
  while (S.days.includes(day(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

const open = (u, j) => j === 0 || S.tests[u.id] || S.done[u.lessons[j].id] || S.done[u.lessons[j - 1].id];

const nextLesson = () => {
  for (const u of LS.units) {
    if (!S.tests[u.id]) {
      for (const l of u.lessons) {
        if (!S.done[l.id]) return l;
      }
    }
  }
  return LS.all.find(l => !S.done[l.id]) || null;
};
