/* ---------- desenho ---------- */
{
  const st = document.createElement('style');
  st.textContent = Object
    .entries(PIECES)
    .map(([k, v]) => `.board .p-${k}{background-image:url("data:image/svg+xml,${encodeURIComponent(v)}")}`)
    .join('');
  document.head.append(st);
}

function board(el, fen, o) {
  const pl = V.placement(fen);
  const order = [...Array(64).keys()];
  if (o.flip) order.reverse();
  const N = { p: 'peão', n: 'cavalo', b: 'bispo', r: 'torre', q: 'dama', k: 'rei' };
  let h = '';
  order.forEach((i, k) => {
    const s = V.sq(i);
    const p = pl[i];
    const w = p && p === p.toUpperCase();
    const cl = [
      ((i >> 3) + i % 8) % 2 ? 'd' : 'l',
      p ? 'p-' + (w ? 'w' : 'b') + p.toUpperCase() : '',
      o.hit && o.hit.includes(s) ? 'hit' : '',
      o.sel === s ? 'sel' : '',
      o.dots && o.dots.includes(s) ? 'dot' : '',
      o.mark && o.mark.includes(s) ? 'mk' : '',
      o.good && o.good.includes(s) ? 'okq' : '',
      o.no && o.no.includes(s) ? 'noq' : ''
    ].join(' ');
    h +=
      `<button data-s="${s}" class="${cl}" aria-label="${s}${p ? ' ' + N[p.toLowerCase()] + (w ? ' branco' : ' preto') : ''}"${o.click ? '' : ' tabindex="-1"'}>` +
      (k % 8 === 0 ? `<span class="co r">${s[1]}</span>` : '') +
      (k > 55 ? `<span class="co f">${s[0]}</span>` : '') +
      (
        o.bub && o.bub.s === s
          ? `<span class="bub" style="background:${o.bub.c.color};color:${o.bub.c.dark ? '#24140a' : '#fff'}">${R.selo(o.bub.c.k)}</span>`
          : ''
      ) +
      '</button>';
  });
  const list = o.arrows || (o.arrow ? [o.arrow] : []);
  const col = o.ac || '#3f9a63';
  if (list.length) {
    h += '<svg viewBox="0 0 8 8" aria-hidden="true">' + list.map(ar => {
        const c = s => {
          let x = s.charCodeAt(0) - 97;
          let y = 8 - s[1];
          if (o.flip) {
            x = 7 - x;
            y = 7 - y;
          }
          return [x + 0.5, y + 0.5];
        };

        const [a, b] = [c(ar.slice(0, 2)), c(ar.slice(2, 4))];
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const ux = (b[0] - a[0]) / L;
        const uy = (b[1] - a[1]) / L;
        const e = [b[0] - ux * 0.35, b[1] - uy * 0.35];
        const cor = ar.slice(4) || col;
        return `<g fill="${cor}" stroke="none" opacity=".9"><path d="M${a[0] + ux * 0.42} ${a[1] + uy * 0.42}L${e[0]} ${e[1]}" stroke="${cor}" stroke-width=".17"/><path d="M${b[0]} ${b[1]}L${e[0] - uy * 0.25} ${e[1] + ux * 0.25}L${e[0] + uy * 0.25} ${e[1] - ux * 0.25}z"/></g>`;
      }).join('') + '</svg>';
  }
  el.innerHTML = h;
  if (el.refaz) el.refaz();
}

/* material: peças que cada lado capturou e quem está na frente (peão 1, cavalo e bispo 3, torre 5, dama 9) */
const PCSS = Object.fromEntries(Object.entries(PIECES).map(
  ([k, v]) => [k, `url("data:image/svg+xml,${encodeURIComponent(v)}")`]
));

function material(fen) {
  let v = 0;
  for (const c of fen.split(' ')[0]) {
    if (/[a-z]/i.test(c)) v += (c < 'a' ? 1 : -1) * R.VAL[c.toLowerCase()];
  }
  return v;
}

function drawMat(pre, n, flip) {
  const d = material(fens[n]);
  const PL = {
    q: ['dama', 'damas'],
    r: ['torre', 'torres'],
    b: ['bispo', 'bispos'],
    n: ['cavalo', 'cavalos'],
    p: ['peão', 'peões']
  };
  for (const c of 'wb') {
    const el = $(pre + ((c === 'w') === !flip ? '0' : '1'));
    const foe = c === 'w' ? 'b' : 'w';
    const got = { q: 0, r: 0, b: 0, n: 0, p: 0 };
    const adv = c === 'w' ? d : -d;
    for (let i = 0; i < n; i++) {
      if (moves[i].color === c && moves[i].captured) got[moves[i].captured]++;
    }
    const say = Object.entries(got).filter(x => x[1]).map(([k, q]) => q + ' ' + PL[k][+(q > 1)]).join(', ');
    el.innerHTML =
      `<span class="who">${esc(nm(c))}</span><span class="cap${Object.values(got).reduce((x, y) => x + y, 0) > 9 ? ' mui' : ''}" role="img" aria-label="${say ? 'Capturou ' + say : 'Nenhuma captura'}">` +
      Object
        .entries(got)
        .filter(x => x[1])
        .map(
          ([k, q], g) =>
            Array.from(
              { length: q },
              (_, i) => `<i class="${g && !i ? 'gap' : ''}" data-p="${foe + k.toUpperCase()}"></i>`
            ).join('')
        )
        .join('') +
      '</span>' +
      (adv > 0 ? `<span class="adv" aria-label="Vantagem de ${adv} em material">+${adv}</span>` : '');
    for (const i of el.querySelectorAll('i')) i.style.backgroundImage = PCSS[i.dataset.p];
  }
}

const tag = g => {
  const c = C[g.k];
  return `<span class="tag" style="background:${c.color}${c.dark ? ';color:#24140a' : ''}">${R.selo(g.k)} ${c.name}</span>`;
};

function evbar(el, fen, flip) {
  const e = evals.get(fen) || evAt(fens.indexOf(fen));
  const i = el.firstElementChild;
  const p = e ? R.win(e.lines[0]) * 100 : 50;
  i.style.transform = `scaleY(${(p / 100).toFixed(3)})`;
  i.style.transformOrigin = flip ? '50% 0' : '50% 100%';
  el.title = 'Chance das brancas: ' + Math.round(p) + '%';
}

function list(el, cur, notes) {
  el.innerHTML = moves.map(
    (m, i) =>
      (ply(i) % 2 ? (i ? '' : '<span>1.</span><span>…</span>') : `<span>${ply(i) / 2 + 1}.</span>`) +
      `<button data-i="${i + 1}" aria-current="${cur === i + 1}">${R.pt(m.san)}${notes && grades[i] ? `<i style="background:${C[grades[i].k].color}${C[grades[i].k].dark ? ';color:#24140a' : ''}" title="${C[grades[i].k].name}">${R.selo(grades[i].k)}</i>` : m.irr ? '<i class="irr" title="Fora da regra">x</i>' : ''}</button>`
  ).join('');
  const b = el.querySelector('[aria-current=true]');
  if (b) el.scrollTop = b.offsetTop - el.clientHeight / 2;
}

const pts = e =>
  !e ? ''
    : e.lines[0].mate !== undefined
      ? e.lines[0].mate ? (e.lines[0].mate < 0 ? '-' : '') + 'M' + Math.abs(e.lines[0].mate) : '#'
    : (e.lines[0].cp > 0 ? '+' : e.lines[0].cp < 0 ? '-' : '') +
    (Math.abs(e.lines[0].cp) / 100).toFixed(1).replace('.', ',');
const IRR = '<span class="tag irr">Fora da regra</span>';
const still = matchMedia('(prefers-reduced-motion:reduce)');
const seenAt = {};

function slide(el, m, key) {
  // só anima quando o lance é novo naquela tela
  const k = m ? m.after : '';
  if (seenAt[key] === k) return;
  const had = seenAt[key] !== undefined;
  seenAt[key] = k;
  if (!m || !had || still.matches || !el.animate || Arrasta.agora) return;
  const A = el.querySelector(`[data-s=${m.from}]`);
  const B = el.querySelector(`[data-s=${m.to}]`);
  const p = [...B.classList].find(c => c.startsWith('p-'));
  if (!p || !B.offsetWidth) return;
  const g = document.createElement('i');
  g.className = 'gho ' + p;
  g.style.cssText = `left:${B.offsetLeft}px;top:${B.offsetTop}px;width:${B.offsetWidth}px;height:${B.offsetHeight}px`;
  el.append(g);
  B.classList.add('hid');
  g.animate(
    [
      { transform: `translate(${A.offsetLeft - B.offsetLeft}px,${A.offsetTop - B.offsetTop}px)` },
      { transform: 'none' }
    ],
    { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' }
  )
    .finished
    .catch(() => {})
    .then(() => {
      g.remove();
      B.classList.remove('hid');
    });
}

function drawLive() {
  const n = moves.length;
  const m = moves[n - 1];
  const g = grades[n - 1];
  const on = notesOn();
  const fen = fens[n];
  const bm = botTurn() && !fromVideo && botMove();
  const legal = sel ? new Chess(fen).moves({ verbose: true, square: sel }).map(x => x.to) : null;
  board(
    $('lb'),
    fen,
    {
      flip: flipL,
      hit: m && [m.from, m.to],
      sel,
      dots: legal,
      click: true,
      bub: on && g ? { s: m.to, c: C[g.k] } : null,
      arrow: bm ? bm.from + bm.to : coach && coach.arrow,
      ac: bm ? '#d9a648' : coach && coach.ac
    }
  );
  slide($('lb'), m, 'l');
  drawFoe();
  drawMat('lm', n, flipL);
  $('lev').hidden = !on;
  evbar($('lev'), fen, flipL);
  $('now').innerHTML = m
    ? `<b>${R.pt(m.san)}</b>${m.irr ? IRR : on ? g ? tag(g) : skip(n - 1) || skip(n) ? '' : '<span class="dim">analisando…</span>' : ''}`
    : botTurn() ? ''
    : `<span class="dim">Vez das ${game.turn() === 'w' ? 'brancas' : 'pretas'}: ${esc(nm(game.turn()))}</span>`;
  $('now').hidden = $('lcom').hidden = !!coach;
  drawCoach();
  $('lcom').textContent = m && m.irr
    ? m.set ? 'Segui com as peças como estavam na mesa.' : why(m.before, m.from, m.to)[0]
    : on && g ? g.text
    : '';
  list($('lm'), n, on);
}

$('lb').onclick = e => {
  if (over) return;
  const s = e.target.closest('[data-s]');
  if (!s) return;
  const q = s.dataset.s;
  const c = new Chess(fens[fens.length - 1]);
  const p = c.get(q);
  if (sel && sel !== q) {
    const m = c.moves({ verbose: true, square: sel }).filter(x => x.to === q);
    if (m.length === 1) return manual([m[0].lan]);
    if (m.length > 1) {
      $('ask').hidden = false;
      shown = 'promo';
      $('ask').innerHTML =
        '<p><b>Promover a quê?</b></p><div class="row">' +
        [['q', 'Dama'], ['r', 'Torre'], ['b', 'Bispo'], ['n', 'Cavalo']].map(
          ([k, t]) => `<button data-u="${sel + q + k}">${t}</button>`
        ).join('') +
        '</div>';
      return;
    }
  }
  if (sel && sel !== q && !(p && p.color === c.turn())) {
    const a = c.get(sel);
    shown = '';
    heard.delete('i' + sel + q);
    ask({ type: 'illegal', from: sel, to: q, piece: a.type, bad: [], options: [] });
    sel = null;
    return drawLive();
  }
  sel = p && p.color === c.turn() && sel !== q ? q : null;
  drawLive();
};
/* com a câmera ligada quem manda é a mesa: rolar a tela com o dedo em cima de uma peça não pode virar lance */
Arrasta(
  $('lb'),
  { vez: () => view !== 'play' || over || ended() || camOn || fromVideo || botTurn() ? '' : game.turn() }
);
const KEY = ['brilliant', 'great', 'miss', 'mistake', 'blunder'];
const semNota = i => i < moves.length ? !!moves[i].irr || skip(i) || skip(i + 1) : skip(i);
const precisao = () => R.accuracy(fens.map((f, i) => evAt(i)), moves, semNota, Chess);
const numero = i => Math.ceil(ply(i + 1) / 2) + (ply(i) % 2 ? '…' : '.');
let rz = ['', null];

function resumir() {
  // guarda a última conta: a tela é redesenhada a cada lance visitado
  const k = [
    gid,
    result,
    names.w,
    names.b,
    moves.length && moves[moves.length - 1].after,
    grades.map(g => g ? g.k + g.loss : '').join()
  ].join('|');
  if (rz[0] !== k) {
    rz = [
      k,
      Resumo.faz(
        Chess,
        { moves, fens, evals: evAt, grades, omit: semNota, names, result, bot, elo: elos, num: numero }
      )
    ];
  }
  return rz[1];
}
