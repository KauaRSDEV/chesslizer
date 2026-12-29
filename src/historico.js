/* Tela do histórico: totais, evolução, desempenho por parte da partida, aberturas e a lista, com filtros. */
(function (root) {
  const $ = id => document.getElementById(id);
  const P = root.Partidas;
  const R = root.Review;
  const Z = root.Resumo;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const num = v => v == null ? '–' : v.toFixed(1).replace('.', ',');
  const MES = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro',
    'Novembro', 'Dezembro'
  ];
  const PASSO = 30;
  const TIPO = { v: 'Vitória', e: 'Empate', d: 'Derrota' };
  let K = null;
  let mostra = PASSO;
  let fitas = new Map();
  let vez = 0;
  let dono = null;
  let pgn = false;

  const selo = k => {
    const c = R.CLASSES[k];
    return `<i class="sel0" style="background:${c.color}${c.dark ? ';color:#24140a' : ''}" title="${c.name}">${R.selo(k)}</i>`;
  };

  const f = () => ({ q: $('hiQ').value, t: $('hiT').value, r: $('hiR').value });

  function nomes() {
    // quem mais joga já vem escolhido
    const l = P.quem();
    const h =
      '<option value="">Todos os jogadores</option>' +
      l.map(([n, q]) => `<option value="${esc(n)}">${esc(n)} (${q})</option>`).join('');
    const era = dono ?? (l.length ? l[0][0] : '');
    if ($('hiQ').h !== h) {
      $('hiQ').h = h;
      $('hiQ').innerHTML = h;
    }
    $('hiQ').value = l.some(x => x[0] === era) ? era : '';
  }

  function linha(v) {
    // precisão das últimas partidas, da mais antiga para a mais nova
    const s = $('hiG');
    s.parentNode.hidden = v.length < 3;
    if (v.length < 3) return;
    const W = 560;
    const H = 132;
    const a = Math.max(0, Math.floor((Math.min(...v.map(x => x.a)) - 4) / 10) * 10);
    const X = i => 6 + (W - 52) * i / (v.length - 1);
    const Y = q => H - 12 - (H - 24) * (q - a) / (100 - a);
    s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    s.innerHTML =
      [a, (a + 100) / 2, 100].map(
        q => `<path d="M4 ${Y(q).toFixed(1)}H${W - 42}" stroke="#efe9de" stroke-opacity=".12"/><text x="${W}" y="${(Y(q) + 5).toFixed(1)}" text-anchor="end" fill="#938b80" font-size="16">${q}</text>`
      ).join('') +
      `<path d="M${v.map((x, i) => X(i).toFixed(1) + ' ' + Y(x.a).toFixed(1)).join('L')}" fill="none" stroke="#d9a648" stroke-width="2.5" stroke-linejoin="round"/>` +
      v.map(
        (x, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(x.a).toFixed(1)}" r="${i === v.length - 1 ? 5 : 3}" fill="#d9a648"/>`
      ).join('');
    s.setAttribute(
      'aria-label',
      `Precisão nas últimas ${v.length} partidas, de ${num(v[0].a)} a ${num(v[v.length - 1].a)}`
    );
    $('hiGT').textContent = `Precisão nas últimas ${v.length} partidas.`;
  }

  function item(p, x, q) {
    const c = q ? P.lado(p, q) : '';
    const r = c && P.ponto(p, c);
    const a = q ? p.a && p.a[c] != null ? num(p.a[c]) : '' : x.a;
    const m = [
      x.s.replace(/, [^,]*$/, ''),
      r ? '' : P.fim(p),
      fitas.has(p.g) ? 'com vídeo' : ''
    ].filter(Boolean).join(', ');
    return `<button data-g="${esc(p.g)}"><span><b>${esc(x.t)}</b><span>${esc(m)}</span>${x.op ? `<span>${esc(x.op)}</span>` : ''}</span><output>${r ? `<b class="${r}">${TIPO[r]}</b>` : ''}${a}</output></button>`;
  }

  function draw() {
    nomes();
    const tem = P.n > 0;
    const o = f();
    if (!o.q && (o.r === 'v' || o.r === 'd')) $('hiR').value = o.r = '';
    for (const e of $('hiR').options) e.disabled = !o.q && (e.value === 'v' || e.value === 'd');
    $('hiV').hidden = tem;
    $('hiC').hidden = $('hiD').hidden = !tem;
    $('hiP').hidden = tem && !pgn;
    $('hiPb').setAttribute('aria-expanded', pgn);
    if (!tem) return;
    const v = P.filtra(o);
    const d = P.conta(v, o.q);
    const res = d.v + d.e + d.d;
    $('hiN').innerHTML = [
      [d.n, d.n === 1 ? 'partida' : 'partidas'],
      [num(d.prec), 'precisão média'],
      [num(d.melhor), 'melhor precisão'],
      ...(
        o.q
          ? [
            [d.v, d.v === 1 ? 'vitória' : 'vitórias'],
            [d.e, d.e === 1 ? 'empate' : 'empates'],
            [d.d, d.d === 1 ? 'derrota' : 'derrotas']
          ]
          : []
      )
    ].map(([a, b]) => `<span><b>${a}</b>${b}</span>`).join('');
    linha(d.linha);
    const F = Object.entries(Z.NOMES).filter(([k]) => d.fases[k] != null);
    $('hiF').hidden = !F.length;
    $('hiFs').innerHTML = F.map(
      (
        [k, n]
      ) => `<div><span>${n}</span><span class="tb"><i style="width:${d.fases[k]}%"></i></span><output>${d.fases[k]}</output></div>`
    ).join('');
    const N = ['brilliant', 'great', 'miss', 'mistake', 'blunder'].filter(k => d.notas[k]);
    $('hiK').hidden = !N.length;
    $('hiK').innerHTML = N.map(
      k => `<span>${selo(k)}<b>${d.notas[k]}</b>${R.CLASSES[k].name}</span>`
    ).join('');
    $('hiO').hidden = !d.op.length;
    $('hiOs').innerHTML = d.op.map(
      x => `<div><span>${esc(x.n)}<small>${o.q ? [[x.v, 'vitória', 'vitórias'], [x.e, 'empate', 'empates'], [x.d, 'derrota', 'derrotas']].filter(y => y[0]).map(([a, b, c]) => `${a} ${a === 1 ? b : c}`).join(', ') : ''}</small></span><output>${x.q} ${x.q === 1 ? 'partida' : 'partidas'}</output></div>`
    ).join('');
    const S = P.resumo(Date.now(), v.slice(0, mostra));
    const ano = new Date().getFullYear();
    let h = '', mes = '';
    v.slice(0, mostra).forEach((p, i) => {
      const t = new Date(p.em);
      const m = MES[t.getMonth()] + (t.getFullYear() === ano ? '' : ' de ' + t.getFullYear());
      if (m !== mes) {
        h += (mes ? '</div>' : '') + `<h3>${m}</h3><div class="rows">`;
        mes = m;
      }
      h += item(p, S[i], o.q);
    });
    $('hiL').innerHTML = h ? h + '</div>' : '<p class="dim">Nenhuma partida com esses filtros.</p>';
    $('hiM').hidden = v.length <= mostra;
    $('hiM').textContent = `Mostrar mais ${Math.min(PASSO, v.length - mostra)}`;
    const mb = [...fitas.values()].reduce((a, b) => a + b, 0) / 1e6;
    $('hiB').textContent = fitas.size
      ? `${fitas.size === 1 ? 'Há um vídeo guardado' : `Há ${fitas.size} vídeos guardados`} neste celular, com ${mb < 1 ? 'menos de 1' : Math.round(mb)} MB. O app guarda os três últimos.`
      : '';
    $('hiB').hidden = !fitas.size;
  }

  async function abre() {
    mostra = PASSO;
    pgn = false;
    draw();
    const v = ++vez;
    const l = await K.fitas().catch(() => []);
    const n = new Map(l.map(x => [x.id, x.bytes]));
    if (v !== vez || [...n].join() === [...fitas].join()) return;
    fitas = n;
    draw();
  }

  function init(k) {
    K = k;
    $('hiQ').onchange = () => {
      dono = $('hiQ').value;
      mostra = PASSO;
      draw();
    };
    $('hiT').onchange = $('hiR').onchange = () => {
      mostra = PASSO;
      draw();
    };
    $('hiPb').onclick = () => {
      pgn = !pgn;
      draw();
    };
    $('hiM').onclick = () => {
      mostra += PASSO;
      draw();
    };
    $('hiL').onclick = e => {
      const b = e.target.closest('[data-g]');
      if (b) K.abre(b.dataset.g);
    };
  }

  root.Historico = { init, abre, draw };
})(self);
