/* ---------- som das peças ----------
   Nas partidas, lições e puzzles quem toca é o app, aqui ou no celular. A revisão e o vídeo são desta janela. */
let audio = null;
const somDe = () => (temNuc ? lados.aqui : E).ajustes || {};
const comSom = () => !somDe().mudo && somDe().pecas !== false;

function bate(qual, pretas) {
  try {
    audio = audio || new AudioContext();
    audio.resume();
    Batida.toca(audio, qual, temNuc ? somDe().vol : 60, pretas);
  } catch {}
}

/* ---------- tabuleiro ---------- */
const casas = fen => {
  const o = [];
  for (const c of fen.split(' ')[0].replace(/\//g, '')) {
    if (c > '0' && c < '9') {
      for (let i = 0; i < +c; i++) o.push('');
    } else {
      o.push(c);
    }
  }
  return o;
};

const sq = i => 'abcdefgh'[i % 8] + (8 - (i >> 3));
const NOME = { p: 'peão', n: 'cavalo', b: 'bispo', r: 'torre', q: 'dama', k: 'rei' };

function board(el, pl, o = {}) {
  const ord = [...Array(64).keys()];
  if (o.gira) ord.reverse();
  let h = '';
  const an = o.an || Anota.nova();
  const ra = o.rasc;
  const mc = an.c;
  ord.forEach((i, k) => {
    const s = sq(i);
    const p = pl[i];
    const w = p && p < 'a';
    h +=
      `<button type="button" data-s="${s}"${mc[s] ? ` style="--an:${Anota.COR[mc[s]]}"` : ''} class="${[p ? 'p-' + (w ? 'w' : 'b') + p.toUpperCase() : '', (o.hit || []).includes(s) ? 'hit' : '', o.sel === s ? 'sel' : '', (o.pts || []).includes(s) ? 'dot' : '', (o.mk || []).includes(s) ? 'mk' : '', (o.pre || []).includes(s) ? 'pre' : '', mc[s] ? 'an' : ''].join(' ')}" aria-label="${s}${p ? ' ' + NOME[p.toLowerCase()] + (w ? ' branco' : ' preto') : ''}${mc[s] ? ', marcada' : ''}" tabindex="-1">` +
      (k % 8 ? '' : `<span class="co r">${s[1]}</span>`) +
      (k > 55 ? `<span class="co f">${s[0]}</span>` : '') +
      (
        o.bub && o.bub.s === s
          ? `<span class="bub" style="background:${o.bub.c.color};color:${o.bub.c.dark ? '#24140a' : '#fff'}">${Review.selo(o.bub.c.k)}</span>`
          : ''
      ) +
      '</button>';
  });
  const fl = [
    ...(o.seta ? [Anota.flecha(o.seta, o.cor || '#3f9a63', o.gira, .9)] : []),
    ...(o.resp ? [Anota.flecha(o.resp, '#c62828', o.gira, .9)] : []),
    ...Object.entries(an.s).map(([u, c]) => Anota.flecha(u, Anota.COR[c], o.gira, .85, true)),
    ...(ra ? [Anota.flecha(ra.de + ra.para, Anota.COR[ra.k], o.gira, .6, true)] : [])
  ];
  if (fl.length) h += `<svg viewBox="0 0 8 8" aria-hidden="true">${fl.join('')}</svg>`;
  if (el.h !== h) {
    el.h = h;
    el.innerHTML = h;
    if (el.refaz) el.refaz();
  }
}

const selo = k => {
  const c = C[k];
  return `<span class="selo" style="background:${c.color}${c.dark ? ';color:#24140a' : ''}">${Review.selo(k)} ${c.name}</span>`;
};

const FORA = '<span class="selo fora">Fora da regra</span>';

function lado(el, c, d, n, relogio) {
  const got = { q: 0, r: 0, b: 0, n: 0, p: 0 };
  const fen = n ? d.lances[n - 1].a : d.ini;
  let v = 0;
  for (const x of fen.split(' ')[0]) {
    if (/[a-z]/i.test(x)) v += (x < 'a' ? 1 : -1) * R.VAL[x.toLowerCase()];
  }
  for (let i = 0; i < n; i++) {
    const m = d.lances[i];
    if (m.c === c && m.k) got[m.k]++;
  }
  const adv = c === 'w' ? v : -v;
  el.innerHTML =
    `<b>${esc(c === 'w' ? d.nomes.w : d.nomes.b)}</b><span class="cap">` +
    Object
      .entries(got)
      .filter(x => x[1])
      .map(
        ([k, q], g) =>
          Array.from(
            { length: q },
            (_, i) => `<i class="${g && !i ? 'vao ' : ''}p-${(c === 'w' ? 'b' : 'w') + k.toUpperCase()}"></i>`
          ).join('')
      )
      .join('') +
    '</span>' +
    (adv > 0 ? `<span class="adv">+${adv}</span>` : '') +
    (relogio ? `<output class="rel" data-c="${c}"></output>` : '');
}

function barra(el, v, g) {
  const p = v == null ? 50 : v;
  const i = el.firstElementChild;
  i.style.transform = `scaleY(${(p / 100).toFixed(3)})`;
  i.style.transformOrigin = g ? '50% 0' : '50% 100%';
  el.title = 'Chance das brancas: ' + Math.round(p) + '%';
}

const vira = d => (d.ini.split(' ')[1] === 'b' ? 1 : 0);

function lances(el, d, cur, notas) {
  const o = vira(d);
  const h = d.lances.map(
    (m, i) =>
      ((i + o) % 2 ? (i ? '' : '<span>1.</span><span>…</span>') : `<span>${(i + o) / 2 + 1}.</span>`) +
      `<button data-i="${i + 1}"${cur === i + 1 ? ' aria-current="true"' : ''}>${esc(m.s)}${notas && m.g ? `<i style="background:${C[m.g].color}${C[m.g].dark ? ';color:#24140a' : ''}" title="${C[m.g].name}">${Review.selo(m.g)}</i>` : m.irr ? '<i class="fora" title="Fora da regra">x</i>' : ''}</button>`
  ).join('');
  if (el.h === h) return;
  el.h = h;
  el.innerHTML = h;
  const b = el.querySelector('[aria-current]');
  if (b) el.scrollTop = b.offsetTop - el.clientHeight / 2;
}
