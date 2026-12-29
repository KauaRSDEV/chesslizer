/* ---------- análise guardada ----------
   Reabrir uma partida não refaz a conta. Fica fora da cópia de segurança do progresso, porque dá para calcular de novo. */
const AN = 'analise-', ANL = 'analise-lista', ANMAX = 40;
let anJa = '';

function anGuarda() {
  if (!gid || fromVideo || !Partidas.acha(gid)) return;
  const d = fens.map(f => {
    const e = evals.get(f);
    return e && e.depth < 99
      ? [
        e.sf ? 1 : 0,
        e.depth,
        e.ms,
        e.lines.map(l => [l.mate !== undefined ? 'm' : 'c', l.mate ?? l.cp, l.pv.join(' '), l.d])
      ]
      : 0;
  });
  const k = gid + JSON.stringify(d).length + (eng.full ? 'c' : 'l') + deepMs;
  if (anJa === k) return;
  anJa = k;
  let l = [];
  try { l = JSON.parse(localStorage.getItem(ANL)) || []; } catch {}
  l = [gid, ...l.filter(g => g !== gid)];
  for (const g of l.splice(ANMAX)) localStorage.removeItem(AN + g);
  try {
    localStorage.setItem(AN + gid, JSON.stringify(d));
    localStorage.setItem(ANL, JSON.stringify(l));
  } catch {
    for (const g of l.splice(10)) localStorage.removeItem(AN + g);
    try { localStorage.setItem(ANL, JSON.stringify(l)); } catch {}
  }
}

function anTraz(g) {
  let d;
  try { d = JSON.parse(localStorage.getItem(AN + g)); } catch {}
  if (!Array.isArray(d) || d.length !== fens.length) return;
  d.forEach((x, i) => {
    const e = evals.get(fens[i]);
    if (x && !(e && (e.sf || !x[0]) && e.ms >= x[2])) {
      evals.set(
        fens[i],
        {
          sf: !!x[0],
          depth: x[1],
          ms: x[2],
          lines: x[3].map(
            l => ({ [l[0] === 'm' ? 'mate' : 'cp']: l[1], pv: l[2] ? l[2].split(' ') : [], d: l[3] })
          )
        }
      );
    }
  });
}

const anTira = g => { localStorage.removeItem(AN + g); };

const fundura = () => {
  const l = fens.map(f => evals.get(f))
    .filter(e => e && e.depth < 99)
    .map(e => e.depth)
    .sort((a, b) => a - b);
  return l.length ? l[l.length >> 1] : 0;
};

const inteira = () => fens.every((f, i) => skip(i) || (evals.has(f) && evals.get(f).sf));

/* ---------- detalhes da revisão, que dá para desligar ---------- */
let det = localStorage.getItem('chesslizer-detalhes') !== '0';
$('det').onclick = () => {
  det = !det;
  try { localStorage.setItem('chesslizer-detalhes', det ? '1' : '0'); } catch {}
  drawReview();
};

/* ---------- o que outros níveis jogariam ----------
   A Maia prevê o lance de uma pessoa de cada rating. Só roda quando pedem, e sai da memória ao deixar a revisão. */
const NV = [800, 1200, 1600, 2000];
const niveis = new Map();
let nvFaz = '', nvErro = false, nvLigou = false;

async function pedeNiveis(i) {
  const m = moves[i - 1];
  if (!m || m.irr || nvFaz || view !== 'review') return;
  const f = m.before;
  if (niveis.has(f)) {
    niveis.delete(f);
    return drawReview();
  }
  nvFaz = f;
  nvErro = false;
  if (Maia.state === 'off') nvLigou = true;
  drawReview();
  try {
    const l = [];
    for (const r of NV) {
      const p = (await Maia.policy(Chess, f, Maia.scale(r))).sort((a, b) => b.p - a.p);
      l.push(
        {
          r,
          m: p.slice(0, 2).map(x => [R.pt(x.m.san), Math.round(x.p * 100)]),
          j: Math.round(100 * (p.find(x => x.m.san === m.san) || { p: 0 }).p)
        }
      );
    }
    niveis.set(f, l);
  } catch (e) {
    console.warn(e);
    nvErro = true;
  }
  nvFaz = '';
  if (view === 'review') {
    drawReview();
  } else {
    soltaNiveis();
  }
}

function soltaNiveis() {
  if (!nvLigou || nvFaz) return;
  nvLigou = false;
  if (bot && view === 'play') return;
  try { Maia.w && Maia.w.terminate(); } catch {}
  Maia.w = Maia.p = null;
  if (Maia.state !== 'dead') Maia.state = 'off';
}

$('niv').onclick = () => pedeNiveis(idx);

function drawNiveis(m) {
  const l = m && niveis.get(m.before);
  const b = $('niv');
  b.hidden = !det || !m || !!m.irr || Maia.state === 'dead';
  b.disabled = !!nvFaz;
  b.textContent = nvFaz ? 'Consultando…' : l ? 'Esconder os outros níveis' : 'O que outros níveis jogariam';
  $('nivs').hidden = !det || !(l || nvErro);
  if (!l) {
    $('nivs').innerHTML = nvErro ? '<p class="dim">Não consegui consultar a Maia neste aparelho.</p>' : '';
    return;
  }
  const s = R.pt(m.san);
  const c = x =>
    x ? `<span class="${x[0] === s ? 'j' : ''}">${x[0]} <small>${x[1]}%</small></span>` : '<span></span>';
  $('nivs').innerHTML = `<div class="nv"><small>Rating</small><small>Mais jogado</small><small>Segundo</small><small>${esc(s)}</small>${l.map(x => `<b>${x.r}</b>${c(x.m[0])}${c(x.m[1])}<span class="j">${x.j < 1 ? 'menos de 1' : x.j}%</span>`).join('')}</div><p class="dim">Previsão da Maia-3, treinada com partidas de pessoas. Não diz qual lance é melhor, só qual aparece mais.</p>`;
}

function drawReview() {
  const n = moves.length;
  const m = moves[idx - 1];
  const g = grades[idx - 1];
  const fen = fens[idx];
  const bad = g && !g.isBest && g.k !== 'best' && g.k !== 'forced' && g.k !== 'book';
  const before = m && evals.get(m.before);
  const bestU = before && before.lines[0] && before.lines[0].pv[0];
  $('rt').textContent = `${names.w} × ${names.b}${result !== '*' ? ' (' + result.replace('1/2-1/2', '½–½').replace('-', '–') + ')' : ''}`;
  let op = '';
  for (let i = 1; i <= n; i++) {
    const o = OPENINGS[R.hash(R.epd(fens[i]))];
    if (o) op = o;
  }
  $('ro').textContent = op;
  board(
    $('rb'),
    fen,
    {
      flip: flipR,
      hit: m && [m.from, m.to],
      bub: g ? { s: m.to, c: C[g.k] } : null,
      arrows: bad ? [bestU, det && g.resp && g.resp + '#c62828'].filter(Boolean) : null
    }
  );
  slide($('rb'), m, 'r');
  evbar($('rev'), fen, flipR);
  drawMat('rm', idx, flipR);
  if (!m) {
    $('rcom').innerHTML = begun
      ? '<p>A posição que você montou. As setas passam os lances.</p>'
      : '<p>Posição inicial. As setas passam os lances.</p>';
  } else {
    const alt = bad && before ? R.playLine(Chess, m.before, before.lines[0].pv, 6).san : [];

    const num = k => {
      const x = ply(idx - 1) + k;
      return x % 2 ? (k ? '' : (x + 1) / 2 + '… ') : x / 2 + 1 + '. ';
    };

    $('rcom').innerHTML =
      `<div class="t">${Math.ceil(ply(idx) / 2)}${ply(idx) % 2 ? '.' : '…'} ${R.pt(m.san)} ${g ? tag(g) : m.irr ? IRR : ''}${pts(evals.get(fen)) && pts(evals.get(fen)) !== '#' ? `<span class="dim num">${pts(evals.get(fen))}</span>` : ''}</div><p>${g ? esc(det ? g.text : g.curto || g.text) : m.set ? 'Aqui a câmera perdeu algum lance, e a partida seguiu com as peças como estavam na mesa.' : m.irr ? esc(why(m.before, m.from, m.to)[0]) + (skip(idx) ? ' Sem uma posição válida, o Stockfish não analisa este trecho.' : '') : skip(idx - 1) || skip(idx) ? 'Sem nota, porque a posição antes ou depois deste lance não existe na regra.' : 'Analisando…'}</p>` +
      (
        det && alt.length > 1
          ? `<p class="dim">O Stockfish seguiria com ${alt.map((x, k) => num(k) + R.pt(x.san)).join(' ')}${pts(before) ? ` (${pts(before)})` : ''}</p>`
          : ''
      ) +
      (det && bad && g.resp ? `<p class="dim">Seta vermelha, a resposta. Verde, o melhor lance.</p>` : '');
  }
  drawNiveis(m);
  $('det').textContent = det ? 'Menos detalhes' : 'Mais detalhes';
  const need = fens.filter((f, i) => !skip(i));
  const done = need.filter(f => eng.good(f)).length;
  const all = need.length;
  $('prog').textContent = eng.dead ? 'Sem análise neste navegador.'
    : done < all ? `${eng.full ? 'Revisando no computador' : 'Revisando'}: ${done} de ${all} posições`
    : `Revisão completa${fundura() ? `, ${inteira() ? 'no Stockfish completo, ' : ''}profundidade ${fundura()}` : ''}`;
  $('bar').firstElementChild.style.transform = `scaleX(${done / all})`;
  if (done === all && !mined && !fromVideo) {
    mined = true;
    Puz.fromGame(fens.slice(), moves.slice(), grades.slice(), mkBest).then(n => {
      if (n && view === 'review') {
        $('prog').textContent = n === 1
          ? 'Um erro desta partida virou puzzle.'
          : `${n} erros desta partida viraram puzzles.`;
      }
    });
  }
  $('bar').hidden = done === all;
  const acc = precisao();
  const z = done === all ? resumir() : null;
  const cnt = { w: {}, b: {} };
  moves.forEach((x, i) => {
    if (grades[i]) cnt[x.color][grades[i].k] = (cnt[x.color][grades[i].k] || 0) + 1;
  });
  if (acc && z) {
    arquiva(
      acc,
      {
        c: z.cnt,
        f: Object.fromEntries(z.fases.map(x => [x.k, [x.w && x.w.a, x.b && x.b.a]])),
        l: z.desempenho,
        op,
        fim: z.fim
      }
    );
  }
  if (z) anGuarda();
  const pc = v => v == null ? '–' : v.toFixed(1).replace('.', ',');
  const bola = k => `<i class="sel0" style="background:${C[k].color}${C[k].dark ? ';color:#24140a' : ''}">${R.selo(k)}</i>`;
  const cel = x => `<div class="n">${x ? `${x.a}<span class="tb"><i style="width:${x.a}%"></i></span>` : '–'}</div>`;
  const conta = (k, c) => `<button class="n" data-k="${k}" data-c="${c}"${cnt[c][k] ? '' : ' disabled'} aria-label="${C[k].name}, ${esc(names[c])}: ${cnt[c][k] || 0}">${cnt[c][k] || 0}</button>`;
  $('score').innerHTML = `<div class="top">${esc(names.w)}</div><div class="top dim">Precisão</div><div class="top">${esc(names.b)}</div><div class="acc">${pc(acc && acc.w)}</div><div class="acc"></div><div class="acc">${pc(acc && acc.b)}</div>`;
  $('fas').innerHTML = z && det
    ? z.fases.filter(x => x.w || x.b).map(x => cel(x.w) + `<div class="c">${x.n}</div>` + cel(x.b)).join('') +
    (
      z.desempenho.w || z.desempenho.b
        ? `<div class="n">${z.desempenho.w || '–'}</div><div class="l">Desempenho</div><div class="n">${z.desempenho.b || '–'}</div>`
        : ''
    )
    : '';
  $('nivT').hidden = !z || !det || !(z.desempenho.w || z.desempenho.b);
  $('nivT').textContent =
    'O desempenho é a conta usada em torneios: o rating do adversário, mais 400 na vitória ou menos 400 na derrota. No empate, fica igual ao dele.';
  $('resm').hidden = !det || !z || !z.frases.length;
  $('notB').hidden = $('precT').hidden = !det;
  $('rcom').classList.toggle('curto', !det);
  $('resm').innerHTML = z ? '<h3>Resumo</h3>' + z.frases.map(x => `<p>${esc(x)}</p>`).join('') : '';
  $('momB').hidden = !det || !z || !z.momentos.length;
  $('mom').innerHTML = z
    ? z.momentos.map(
      x => `<button data-i="${x.i}">${bola(x.k)}<span><b>${x.num} ${esc(x.s)}</b><span>${C[x.k].name}${x.m && !(x.t && x.t.includes(x.m.replace('#', ''))) ? `, melhor era ${esc(x.m)}` : ''}</span>${x.t ? `<span>${esc(x.t)}</span>` : ''}</span><output>${x.de}% → ${x.a}%</output></button>`
    ).join('')
    : '';
  $('treB').hidden = !det || !z || !z.treino.length;
  $('tre').innerHTML = z
    ? z.treino.map(
      x => `<button data-l="${x.l}"><span><b>${x.n}</b><span>${x.q} de ${x.de} erros ${names[x.c] === 'Brancas' ? 'das brancas' : names[x.c] === 'Pretas' ? 'das pretas' : names[x.c] === 'Você' ? 'seus' : 'de ' + esc(names[x.c])}</span></span><output>Abrir lição</output></button>`
    ).join('')
    : '';
  $('notas').innerHTML = R.ORDEM
    .filter(k => k !== 'forced' || cnt.w[k] || cnt.b[k])
    .map(k => conta(k, 'w') + `<div class="c">${bola(k)}${C[k].name}</div>` + conta(k, 'b'))
    .join('');
  graph();
  list($('rm'), idx, true);
}

function graph() {
  const s = $('graph');
  const w = s.clientWidth || 300;
  const h = 110;
  const n = Math.max(1, moves.length);
  const x = i => 6 + (w - 12) * i / n;

  const y = i => {
    const e = evAt(i);
    return h - (e ? R.win(e.lines[0]) : 0.5) * (h - 8) - 4;
  };

  const pts = fens.map((f, i) => x(i).toFixed(1) + ' ' + y(i).toFixed(1));
  s.setAttribute('viewBox', `0 0 ${w} ${h}`);
  s.innerHTML =
    `<path d="M${x(0)} ${h}L${pts.join('L')}L${x(moves.length)} ${h}z" fill="#cfc1ae"/><path d="M0 ${h / 2}H${w}" stroke="#efe9de" stroke-opacity=".25"/><path d="M${x(idx)} 0V${h}" stroke="#d9a648" stroke-width="2"/>` +
    grades.map(
      (g, i) =>
        g && KEY.includes(g.k)
          ? `<circle cx="${x(i + 1)}" cy="${y(i + 1)}" r="5" fill="${C[g.k].color}" stroke="#fff" stroke-width="1.5"/>`
          : ''
    ).join('');
}

const goto = i => {
  const era = idx;
  idx = Math.max(0, Math.min(moves.length, i));
  drawReview();
  if (idx > era) SD.peca(moves[idx - 1], fimEm(idx));
  if (idx < era) SD.peca();
};

$('graph').onclick = e => {
  const b = e.currentTarget.getBoundingClientRect();
  goto(Math.round((e.clientX - b.left - 6) / (b.width - 12) * moves.length));
};
$('notas').onclick = e => {
  const b = e.target.closest('[data-k]');
  if (!b) return;
  const l = grades.map(
    (g, i) => g && g.k === b.dataset.k && moves[i].color === b.dataset.c ? i + 1 : 0
  ).filter(Boolean);
  if (l.length) {
    goto(l.find(i => i > idx) || l[0]);
    $('rb').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
};
$('mom').onclick = e => {
  const b = e.target.closest('[data-i]');
  if (b) {
    goto(+b.dataset.i);
    $('rb').scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
};
$('tre').onclick = e => {
  const b = e.target.closest('[data-l]');
  if (b) Learn.lesson(b.dataset.l);
};
$('rm').onclick = e => {
  const b = e.target.closest('[data-i]');
  if (b) goto(+b.dataset.i);
};
$('r0').onclick = () => goto(0);
$('r1').onclick = () => goto(idx - 1);
$('r2').onclick = () => goto(idx + 1);
$('r3').onclick = () => goto(moves.length);
$('key').onclick = () => {
  const k = grades.map((g, i) => g && KEY.includes(g.k) ? i + 1 : 0).filter(Boolean);
  if (k.length) goto(k.find(i => i > idx) || k[0]);
};
$('lvl').onchange = e => {
  deepMs = +e.target.value;
  drawReview();
  eng.poke();
};
addEventListener('keydown', e => {
  if (view !== 'review' || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
  if (e.key === 'ArrowLeft') {
    goto(idx - 1);
  } else if (e.key === 'ArrowRight') goto(idx + 1);
});
$('copy').onclick = async () => {
  let ok = true;
  try { await navigator.clipboard.writeText(pgnText()); } catch { ok = false; }
  $('copy').textContent = ok ? 'Copiado' : 'Não deu para copiar';
  setTimeout(() => $('copy').textContent = 'Copiar PGN', 1800);
};
{
  // baixar PGN: pela permissão do Claude ou, no arquivo solto, pelo navegador
  const file = () => new Blob([pgnText()], { type: 'application/x-chess-pgn' });
  if (native) {
    $('save').hidden = false;
    $('save').textContent = 'Compartilhar';
    $('save').onclick = () => native.share(pgnText());
  } else if (window.claude && claude.use) {
    claude
      .use('downloads')
      .then(d => {
        if (d) {
          $('save').hidden = false;
          $('save').onclick = () => d.save({ filename: 'partida.pgn', data: file() }).catch(() => {});
        }
      })
      .catch(() => {});
  } else {
    $('save').hidden = false;
    $('save').onclick = () => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(file());
      a.download = 'partida.pgn';
      a.click();
    };
  }
}
