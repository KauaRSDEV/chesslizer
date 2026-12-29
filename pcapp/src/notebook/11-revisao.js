/* ---------- revisão ---------- */
const CHAVE = ['brilliant', 'great', 'miss', 'mistake', 'blunder'];
const jogoR = () =>
  on && E.partida && E.partida.lances.length ? { d: E.partida, em: 0 } : mem.get('partida', null);

function pRevisao() {
  const s = jogoR();
  const d = s && s.d;
  $('rVazio').hidden = !!d;
  $('rCorpo').hidden = !d;
  if (!d) return;
  const n = d.lances.length;
  idx = Math.max(0, Math.min(n, idx));
  const m = d.lances[idx - 1];
  const g = m && m.g;
  $('rt').textContent = `${d.nomes.w} × ${d.nomes.b}${d.res !== '*' ? ' (' + d.res.replace('1/2-1/2', '½–½').replace('-', '–') + ')' : ''}`;
  $('ro').textContent = d.abertura;
  if (!s.em && E.tela.view === 'review') trazVivas(d);
  board(
    $('rb'),
    casas(m ? m.a : d.ini),
    {
      gira: giraR,
      an: anR(d, idx),
      rasc: riscoR,
      hit: m && [m.f, m.t],
      bub: g ? { s: m.t, c: C[g] } : null,
      seta: m && m.b,
      resp: det && m && m.q
    }
  );
  barra($('rev'), d.v[idx], giraR);
  lado($('r1'), giraR ? 'w' : 'b', d, idx);
  lado($('r0'), giraR ? 'b' : 'w', d, idx);
  const o = vira(d);
  const num = m ? `${Math.floor((idx - 1 + o) / 2) + 1}${(idx - 1 + o) % 2 ? '…' : '.'}` : '';
  $('rc').innerHTML = !m
    ? `<p>${d.montada ? 'A posição que você montou.' : 'Posição inicial.'} As setas do teclado passam os lances. Com o botão direito do mouse, você marca casas e traça setas. Elas ficam guardadas neste computador.</p>`
    : `<div class="t">${num} ${esc(m.s)} ${g ? selo(g) : m.irr ? FORA : ''}${d.p[idx] && d.p[idx] !== '#' ? `<span class="fraco">${d.p[idx]}</span>` : ''}</div><p>${esc((det ? m.x : m.y || m.x) || m.irr || (d.feitas < d.todas ? 'Analisando…' : 'Sem nota neste lance.'))}</p>${det && m.l ? `<p class="fraco">O Stockfish seguiria com ${esc(m.l)}${d.p[idx - 1] ? ` (${d.p[idx - 1]})` : ''}</p>` : ''}${det && m.q ? '<p class="fraco">Seta vermelha, a resposta. Verde, o melhor lance.</p>' : ''}`;
  pNiveis(s, m);
  $('det').textContent = det ? 'Menos detalhes' : 'Mais detalhes';
  lances($('rm'), d, idx, true);
  const W = $('rg').clientWidth || 640;
  const H = 120;
  const x = i => 6 + (W - 12) * i / Math.max(1, n);
  const y = i => H - 6 - (d.v[i] == null ? 50 : d.v[i]) / 100 * (H - 12);
  $('rg').setAttribute('viewBox', `0 0 ${W} ${H}`);
  $('rg').innerHTML =
    `<path class="a" d="M${x(0)} ${H}L${d.v.map((_, i) => x(i).toFixed(1) + ' ' + y(i).toFixed(1)).join('L')}L${x(n)} ${H}z"/><path class="m" d="M0 ${H / 2}H${W}"/><path class="c" d="M${x(idx)} 0V${H}"/>` +
    d.lances.map(
      (q, i) =>
        CHAVE.includes(q.g) ? `<circle cx="${x(i + 1)}" cy="${y(i + 1)}" r="5" fill="${C[q.g].color}"/>` : ''
    ).join('');
  const c = { w: {}, b: {} };
  for (const q of d.lances) {
    if (q.g) c[q.c][q.g] = (c[q.c][q.g] || 0) + 1;
  }
  const pc = v => v == null ? '–' : v.toFixed(1).replace('.', ',');
  const P = d.prec || {};
  const bola = k => `<i style="background:${C[k].color}${C[k].dark ? ';color:#24140a' : ''}">${Review.selo(k)}</i>`;
  const z = d.resumo;
  const cel = x => `<b class="no">${x ? `${x.a}<em><u style="width:${x.a}%"></u></em>` : '–'}</b>`;
  const conta = (k, l) => `<button data-k="${k}" data-c="${l}"${c[l][k] ? '' : ' disabled'} title="Ver os lances">${c[l][k] || 0}</button>`;
  const dz = z && (z.desempenho.w || z.desempenho.b);
  const fr = z && det ? z.frases : [];
  $('rz').hidden = !fr.length;
  $('rz').innerHTML = fr.length ? '<h2>Resumo</h2>' + fr.map(x => `<p>${esc(x)}</p>`).join('') : '';
  $('rc').classList.toggle('curto', !det);
  $('rMo').hidden = !det || !z || !z.momentos.length;
  $('rMo').innerHTML = z
    ? '<h2>Momentos decisivos</h2><div>' +
    z.momentos.map(
      x => `<button data-i="${x.i}">${bola(x.k)}<span><b>${esc(x.num)} ${esc(x.s)}</b><small>${C[x.k].name}${x.m && !(x.t && x.t.includes(x.m.replace('#', ''))) ? `, melhor era ${esc(x.m)}` : ''}</small>${x.t ? `<small>${esc(x.t)}</small>` : ''}</span><output>${x.de}% → ${x.a}%</output></button>`
    ).join('') +
    '</div>'
    : '';
  const tr = det && z && z.treino && z.treino.length ? z.treino : null;
  $('rTr').hidden = !tr;
  $('rTr').innerHTML = tr
    ? '<h2>Para treinar</h2><div>' +
    tr.map(
      x => `<button data-l="${esc(x.l)}"${on ? '' : ' disabled'}><span><b>${esc(x.n)}</b><small>${x.q} de ${x.de} erros ${d.nomes[x.c] === 'Brancas' ? 'das brancas' : d.nomes[x.c] === 'Pretas' ? 'das pretas' : d.nomes[x.c] === 'Você' ? 'seus' : 'de ' + esc(d.nomes[x.c])}</small></span><output>Abrir lição</output></button>`
    ).join('') +
    '</div>'
    : '';
  $('rs').innerHTML =
    `<b>${esc(d.nomes.w)}</b><span></span><b>${esc(d.nomes.b)}</b><strong>${pc(P.w)}</strong><span class="pr">Precisão</span><strong>${pc(P.b)}</strong>` +
    (
      z && det
        ? z.fases
          .filter(x => x.w || x.b)
          .map(x => cel(x.w) + `<span class="pr">${x.n}</span>` + cel(x.b))
          .join('') +
        (
          dz
            ? `<b>${z.desempenho.w || '–'}</b><span class="pr" title="O rating do adversário, mais 400 na vitória ou menos 400 na derrota">Desempenho</span><b>${z.desempenho.b || '–'}</b>`
            : ''
        ) +
        '<hr>'
        : ''
    ) +
    (
      !det
        ? ''
        : Review.ORDEM
          .filter(k => k !== 'forced' || c.w[k] || c.b[k])
          .map(k => conta(k, 'w') + `<span>${bola(k)}${C[k].name}</span>` + conta(k, 'b'))
          .join('')
    );
  $('prof').hidden = !!s.em || E.tela.view !== 'review';
  if (E.tela.prof) $('prof').value = E.tela.prof;
  $('rq').textContent = s.em
    ? 'Guardada neste computador em ' + quando(s.em) + '.'
    : (
      d.feitas < d.todas
        ? `${d.motor || fonte === 'aqui' ? 'Revisando neste computador' : 'O celular está revisando'}: ${d.feitas} de ${d.todas} posições`
        : `${d.completo ? 'Revisada com o Stockfish completo' : fonte === 'aqui' ? 'Revisada com o motor leve' : 'Revisada no celular'}${d.fundo ? `, profundidade ${d.fundo}` : ''}`
    );
}

let det = mem.get('detalhes', true);
$('det').onclick = () => {
  det = !det;
  mem.set('detalhes', det);
  pRevisao();
};

function pNiveis(s, m) {
  // o que a Maia, no celular, diz que cada rating jogaria
  const v = E.niveis || {};
  const vivo = on && !s.em && E.tela.view === 'review';
  const l = vivo && v.l && v.l[idx];
  const b = $('niv');
  b.hidden = !det || !vivo || !m || !!m.irr;
  b.disabled = !!v.faz;
  b.textContent = v.faz ? 'Consultando…' : l ? 'Esconder os outros níveis' : 'O que outros níveis jogariam';
  $('rn').hidden = !det || !vivo || !m || !(l || v.erro);
  if (!l) {
    $('rn').innerHTML = v.erro ? '<p class="fraco">Não consegui consultar a Maia.</p>' : '';
    return;
  }
  const c = x =>
    x
      ? `<span class="${x[0] === m.s ? 'j' : ''}">${esc(x[0])} <small>${x[1]}%</small></span>`
      : '<span></span>';
  $('rn').innerHTML = `<div class="nv"><small>Rating</small><small>Mais jogado</small><small>Segundo</small><small>${esc(m.s)}</small>${l.map(x => `<b>${x.r}</b>${c(x.m[0])}${c(x.m[1])}<span class="j">${x.j < 1 ? 'menos de 1' : x.j}%</span>`).join('')}</div><p class="fraco">Previsão da Maia-3, treinada com partidas de pessoas. Não diz qual lance é melhor, só qual aparece mais.</p>`;
}

$('niv').onclick = () => faz('niveis', { i: idx });
$('rTr').onclick = e => {
  const b = e.target.closest('[data-l]');
  if (b) {
    faz('licao', { id: b.dataset.l });
    aba = 'aprender';
    pinta();
  }
};

const vai = i => {
  const era = idx;
  idx = i;
  pRevisao();
  if (idx === era || !comSom()) return;
  const { d } = jogoR();
  const m = idx > era && d.lances[idx - 1];
  bate(m ? Batida.tipos(m.s, m.k, Filme.fimDe(d, idx)) : 'lance');
};

document.querySelector('.nav').onclick = e => {
  const b = e.target.closest('[data-g]');
  const g = b && b.dataset.g;
  if (g) vai(g === '0' ? 0 : g === '9' ? 1e4 : idx + (g === '+' ? 1 : -1));
};
$('rs').onclick = e => {
  const b = e.target.closest('[data-k]');
  const s = jogoR();
  if (!b || !s) return;
  const l = s.d.lances.map((m, i) => m.g === b.dataset.k && m.c === b.dataset.c ? i + 1 : 0).filter(Boolean);
  if (l.length) vai(l.find(i => i > idx) || l[0]);
};
$('rm').onclick = $('rMo').onclick = e => {
  const b = e.target.closest('[data-i]');
  if (b) vai(+b.dataset.i);
};
$('rg').onclick = e => {
  const s = jogoR();
  const b = $('rg').getBoundingClientRect();
  if (s) vai(Math.round((e.clientX - b.left) / b.width * s.d.lances.length));
};
$('rk').onclick = () => {
  const s = jogoR();
  if (!s) return;
  const k = s.d.lances.map((m, i) => CHAVE.includes(m.g) ? i + 1 : 0).filter(Boolean);
  if (k.length) {
    vai(k.find(i => i > idx) || k[0]);
  } else {
    toque('Nenhum lance decisivo nesta partida.');
  }
};
$('prof').onchange = () => faz('prof', { v: +$('prof').value });
$('rv').onclick = () => {
  giraR = !giraR;
  pRevisao();
};
$('pgnC').onclick = async () => {
  const s = jogoR();
  try {
    await navigator.clipboard.writeText(s.d.pgn);
    toque('PGN copiado.');
  } catch {
    toque('Não deu para copiar. Use Salvar PGN.');
  }
};
$('pgnS').onclick = () => {
  const s = jogoR();
  if (s) {
    baixa('partida.pgn', s.d.pgn, 'application/x-chess-pgn');
    salvo('PGN salvo em Downloads.');
  }
};
