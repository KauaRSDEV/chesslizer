/* ---------- setas, casas marcadas e pré-jogadas ---------- */
// viva: anotações da partida em andamento, pela posição
const viva = new Map();
let riscoJ = null;
let riscoR = null;
let anotando = false;
let pre = [];
let indo = null;
let preN = -1;

const chaveR = d => {
  let h = 5381;
  for (const c of d.ini + d.lances.map(l => l.f + l.t).join('')) h = (h * 33 ^ c.charCodeAt(0)) >>> 0;
  return d.lances.length + '-' + h.toString(36);
};

const fenEm = (d, i) => i ? d.lances[i - 1].a : d.ini;

const guardadas = d => {
  const g = mem.get('anota', {})[chaveR(d)];
  return (g && g.p) || {};
};

const anR = (d, i) => Anota.limpa(guardadas(d)[i]);

function guardaR(d, muda) {
  const t = mem.get('anota', {});
  const k = chaveR(d);
  const p = (t[k] && t[k].p) || {};
  for (const [i, a] of muda) {
    if (Anota.vazia(a)) {
      delete p[i];
    } else {
      p[i] = a;
    }
  }
  if (Object.keys(p).length) {
    t[k] = { em: Date.now(), p };
  } else {
    delete t[k];
  }
  const v = Object.entries(t).sort((a, b) => b[1].em - a[1].em).slice(0, 100);
  mem.set('anota', Object.fromEntries(v));
}

// o que foi riscado jogando reaparece na revisão, no mesmo lance
function trazVivas(d) {
  if (!viva.size) return;
  const m = [];
  for (let i = 0; i <= d.lances.length; i++) {
    const a = viva.get(fenEm(d, i));
    if (a && !Anota.vazia(a)) m.push([i, a]);
  }
  viva.clear();
  if (m.length) guardaR(d, m);
}

const agoraJ = () => {
  const d = E.partida;
  return d && E.tela.view === 'play' ? fenEm(d, d.lances.length) : '';
};

/* pré-jogada só existe contra o bot e sem câmera: com o tabuleiro de verdade, quem manda é a mesa */
const minha = () => {
  const d = E.partida;
  return on && d && d.bot && !d.fim && E.tela.view === 'play' && !E.tela.cam
    ? (d.bot.c === 'w' ? 'b' : 'w')
    : '';
};

const esperando = () => {
  const c = minha();
  return !!c && (E.partida.vez !== c || !!indo);
};

const filaPl = d => Anota.depois(casas(fenEm(d, d.lances.length)), [...(indo ? [indo] : []), ...pre]);
const nomeL = m => m.f + '-' + m.t;

const limpaPre = () => {
  const tinha = pre.length > 0;
  pre = [];
  if (tinha) sel = null;
  return tinha;
};

function envia(m) {
  const x = indo = { ...m, n: E.partida.lances.length };
  faz('lance', { u: m.f + m.t });
  setTimeout(
    () => {
      if (indo === x) {
        indo = null;
        limpaPre();
        pPartida();
      }
    },
    1800
  );
}

function andaPre() {
  const d = E.partida;
  const c = minha();
  if (!pre.length) return;
  if (!c) return void limpaPre();
  if (d.vez !== c || indo || E.vivo.ask || preN === d.lances.length) return;
  const m = pre[0];
  preN = d.lances.length;
  if (legais(fenEm(d, preN)).some(x => x.from === m.f && x.to === m.t)) {
    pre.shift();
    envia(m);
  } else {
    limpaPre();
    toque(`A pré-jogada ${nomeL(m)} não vale mais nesta posição e foi cancelada.`);
  }
}

function mudouPartida(era, d) {
  // chegou uma partida nova do celular
  const n = d.lances.length;
  const a = era ? era.lances.length : 0;
  const segue = era && era.ini === d.ini && n >= a && era.lances.every((l, i) => l.a === d.lances[i].a);
  if (!segue) {
    limpaPre();
    indo = null;
    preN = -1;
    sel = null;
    if (!n) viva.clear();
    return;
  }
  if (n === a) return;
  if (indo && n > indo.n) indo = null;
  if (sel) {
    const p = filaPl(d)[(8 - sel[1]) * 8 + sel.charCodeAt(0) - 97];
    const c = minha();
    if (!c || !p || (p < 'a') !== (c === 'w')) sel = null;
  }
}

function clicaJ(q) {
  // clique ou arraste no tabuleiro da partida
  const d = E.partida;
  const c = minha();
  const esp = esperando();
  const pl = filaPl(d);
  const p = pl[(8 - q[1]) * 8 + q.charCodeAt(0) - 97];
  const cor = c || d.vez;
  const meu = p && (p < 'a') === (cor === 'w');
  if (
    sel && sel !== q && esp && Anota.alcance(pl, sel, fenEm(d, d.lances.length).split(' ')[2]).includes(q)
  ) {
    if (pre.length < 12) pre.push({ f: sel, t: q });
    sel = null;
  } else if (sel && sel !== q && !meu && !esp) {
    const m = { f: sel, t: q };
    sel = null;
    if (legais(fenEm(d, d.lances.length)).some(x => x.from === m.f && x.to === m.t)) {
      envia(m);
    } else {
      faz('lance', { u: m.f + m.t });
    }
  } else {
    sel = meu && sel !== q ? q : null;
  }
}
