/* ---------- partida ---------- */
const relogio = () => {
  const c = E.vivo.relogio;
  if (!c || E.tela.view !== 'play') return;
  const dt = c.run ? performance.now() - E.vivo.em : 0;
  for (const o of qs('.rel')) {
    const k = o.dataset.c;
    const ms = Math.max(0, c[k] - (c.turn === k ? dt : 0));
    const s = Math.ceil(ms / 1000);
    const z = n => String(n).padStart(2, '0');
    o.textContent = ms < 20000 ? (Math.floor(ms / 100) / 10).toFixed(1).replace('.', ',')
      : s >= 3600 ? `${Math.floor(s / 3600)}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}`
      : `${Math.floor(s / 60)}:${z(s % 60)}`;
    o.classList.toggle('vez', c.turn === k && c.run);
    o.classList.toggle('pouco', ms < 30000);
  }
};

setInterval(relogio, 100);

function pPartida() {
  const t = E.tela;
  const d = E.partida;
  const v = E.vivo;
  const jogo = t.view === 'play' && d;
  const monta = t.view === 'pos';
  const menu = on && !jogo && !monta && t.view === 'setup';
  const outra = on && !jogo && !monta && !menu;
  document.body.classList.toggle('limpo', limpo && !!jogo);
  $('saiLimpo').hidden = !(limpo && jogo);
  $('barra').hidden = !jogo;
  $('tab').hidden = !jogo;
  $('jogo').hidden = !jogo;
  $('novo').hidden = !menu;
  $('monta').hidden = !monta;
  $('outra').hidden = !outra;
  $('pgnBox').hidden = !menu;
  pLista(menu);
  vista($('vaga'));
  if (outra) {
    const rev = t.view === 'review';
    $('ouH').textContent = rev ? 'Partida encerrada' : 'Abrindo';
    $('ouT').textContent = rev ? 'A análise continua. Dá para ver tudo na revisão ou começar outra.'
      : fonte === 'aqui' ? ''
      : 'Se demorar, veja se o celular está com o app aberto.';
    $('ouR').hidden = !rev;
    $('ouN').textContent = rev ? 'Nova partida' : 'Tentar de novo';
  }
  if (menu) pNovo();
  if (monta) pMonta();
  if (!jogo) return;
  for (const b of qs('[data-m]')) b.setAttribute('aria-pressed', ver[b.dataset.m]);
  $('spoiler').hidden = ver.notas || !E.ajustes || !E.ajustes.notas || limpo;
  const n = d.lances.length;
  const m = d.lances[n - 1];
  const fen = m ? m.a : d.ini;
  const notas = ver.notas && !limpo;
  const dicas = ver.dicas && !limpo;
  const g = notas && m && m.g;
  let pts = null;
  let me = v.mentor;
  const esp = esperando();
  const pl = filaPl(d);
  if (sel) {
    try {
      pts = esp
        ? Anota.alcance(pl, sel, fen.split(' ')[2])
        : legais(fen).filter(x => x.from === sel).map(x => x.to);
    } catch {}
  }
  const bj = d.botJoga;
  const mexe = indo || pre.length;
  board(
    $('lb'),
    pl,
    {
      gira,
      an: viva.get(fen),
      rasc: riscoJ,
      pre: pre.flatMap(x => [x.f, x.t]),
      hit: indo ? [indo.f, indo.t] : m && [m.f, m.t],
      sel,
      pts,
      bub: g && !mexe ? { s: m.t, c: C[g] } : null,
      seta: bj ? bj.u : dicas && me && me.seta ? me.seta : null,
      cor: bj ? '#d9a648' : null
    }
  );
  for (const [el, c] of [['l1', gira ? 'w' : 'b'], ['l0', gira ? 'b' : 'w']]) {
    lado($(el), c, d, n, !!v.relogio);
  }
  relogio();
  $('ev').hidden = !notas;
  barra($('ev'), d.v[n], gira);
  const vez = d.vez === 'w' ? 'brancas' : 'pretas';
  $('agora').innerHTML = bj ? `<span class="fraco">O bot joga</span><b>${esc(bj.s)}</b>`
    : m
      ? `<b>${esc(m.s)}</b>${m.irr ? FORA : g ? selo(g) : ''}${d.xeque ? '<span class="xeque">Xeque</span>' : ''}`
    : `<span class="fraco">Vez das ${vez}</span>`;
  $('nota').textContent = bj ? bj.x : m && m.irr ? m.irr : g ? m.x : d.pensando ? 'O bot está pensando…' : '';
  $('nota').hidden = !$('nota').textContent;
  $('preT').hidden = !pre.length;
  $('preX').textContent = pre.length === 1
    ? `Pré-jogada: ${nomeL(pre[0])}`
    : `Pré-jogadas: ${pre.map(nomeL).join(', ')}`;
  const a = v.ask;
  $('ask').hidden = !a;
  if (a) {
    const h =
      a.x.map((x, i) => `<p${i ? ' class="fraco"' : ''}>${esc(x)}</p>`).join('') +
      (
        a.b.length
          ? '<div class="linha">' +
          a.b.map(
            b => `<button data-u="${esc(b.u || '')}" data-set="${esc(b.set || '')}">${esc(b.x)}</button>`
          ).join('') +
          '</div>'
          : ''
      );
    if ($('ask').h !== h) {
      $('ask').h = h;
      $('ask').innerHTML = h;
    }
  }
  const mt = me && dicas;
  $('mentor').hidden = !mt;
  if (mt) {
    $('mentor').innerHTML = `${me.fala && notas ? `<p>${esc(me.fala)}</p>` : ''}${me.dica ? `<p>${esc(me.dica)}</p>` : ''}<div class="linha">${me.b.map(b => `<button data-id="${b.id}">${esc(b.x)}</button>`).join('')}</div>`;
  }
  $('stat').textContent = v.stat || '';
  $('lm').hidden = !ver.lances || !n;
  lances($('lm'), d, n, notas);
  $('pausa').textContent = v.pausa ? 'Retomar leitura' : 'Pausar leitura';
  $('relP').hidden = !v.relogio || d.fim;
  $('relP').textContent = v.relogio && v.relogio.pausa ? 'Retomar o relógio' : 'Pausar o relógio';
  $('rep').hidden = !bj;
  for (const b of qs('#jogo [data-id=pause],#jogo [data-id=fix]')) b.hidden = !t.cam;
  $('res').value = d.res;
}

let lg = ['', []];

const legais = fen => {
  if (lg[0] !== fen) {
    const g = new Chess();
    g.load(fen, { skipValidation: true });
    lg = [fen, g.moves({ verbose: true })];
  }
  return lg[1];
};

$('lb').onclick = e => {
  const b = e.target.closest('[data-s]');
  const d = E.partida;
  const f = agoraJ();
  if (!b || !d) return;
  if (viva.has(f)) viva.delete(f);
  if (!d.fim) clicaJ(b.dataset.s);
  pPartida();
};

const redesenha = () => {
  if (aba === 'revisao') {
    pRevisao();
  } else if (E.partida) pPartida();
};

const poeAnota = v => {
  anotando = v;
  for (const b of qs('[data-anota]')) b.setAttribute('aria-pressed', v);
  document.body.classList.toggle('anota', v);
};

const mJ = Anota.mouse($('lb'), {
  gira: () => gira,
  anotando: () => anotando,
  cancela: () => {
    const t = limpaPre();
    if (t) pPartida();
    return t;
  },
  rascunho: r => {
    if (r === riscoJ) return;
    riscoJ = r;
    pPartida();
  },
  risca: (a, b, k) => {
    const f = agoraJ();
    if (!f) return;
    viva.set(f, Anota.risca(viva.get(f) || Anota.nova(), a, b, k));
    pPartida();
  },
  pega: q => {
    /* 1: o clique aqui pode ser a pré-jogada que retoma */
    const d = E.partida;
    if (!d || d.fim || E.tela.view !== 'play') return 0;
    const p = filaPl(d)[(8 - q[1]) * 8 + q.charCodeAt(0) - 97];
    const c = minha() || d.vez;
    if (!p || (p < 'a') !== (c === 'w')) return 0;
    return sel &&
    sel !== q &&
    esperando() &&
    Anota.alcance(filaPl(d), sel, fenEm(d, d.lances.length).split(' ')[2]).includes(q)
      ? 1
      : 2;
  },
  sel: () => sel,
  comeca: q => {
    sel = q;
    pPartida();
  },
  solta: (a, b, era) => {
    sel = null;
    if (b && mJ.minha(a)) {
      if (b === a) {
        viva.delete(agoraJ());
        sel = era ? null : a;
      } else {
        sel = a;
        clicaJ(b);
        sel = null;
      }
    }
    pPartida();
  }
});
mJ.minha = q => {
  const d = E.partida;
  if (!d || d.fim || E.tela.view !== 'play') return false;
  const p = filaPl(d)[(8 - q[1]) * 8 + q.charCodeAt(0) - 97];
  return !!p && (p < 'a') === ((minha() || d.vez) === 'w');
};
const mR = Anota.mouse($('rb'), {
  gira: () => giraR,
  anotando: () => anotando,
  cancela: () => false,
  rascunho: r => {
    if (r === riscoR) return;
    riscoR = r;
    pRevisao();
  },
  risca: (a, b, k) => {
    const s = jogoR();
    if (!s) return;
    guardaR(s.d, [[idx, Anota.risca(anR(s.d, idx), a, b, k)]]);
    pRevisao();
  },
  pega: () => 0
});
$('rb').onclick = () => {
  const s = jogoR();
  if (s && !Anota.vazia(anR(s.d, idx))) {
    guardaR(s.d, [[idx, null]]);
    pRevisao();
  }
};
$('preC').onclick = () => {
  limpaPre();
  pPartida();
};
document.addEventListener('click', e => {
  if (e.target.closest('[data-anota]')) poeAnota(!anotando);
});
poeAnota(false);
$('ask').onclick = e => {
  const b = e.target.closest('button');
  if (b) faz('resposta', { u: b.dataset.u, set: b.dataset.set });
};
document.addEventListener('click', e => {
  const b = e.target.closest('[data-id]');
  if (b) {
    e.preventDefault();
    faz('toque', { id: b.dataset.id });
  }
  const m = e.target.closest('[data-m]');
  if (m) {
    ver[m.dataset.m] = !ver[m.dataset.m];
    mem.set('ver', ver);
    pinta();
  }
});
$('vira').onclick = () => {
  gira = !gira;
  pPartida();
};
$('spoilerX').onclick = () => faz('ajuste', { k: 'notas', v: false });
$('res').onchange = e => faz('resultado', { v: e.target.value });
$('fim').onclick = () => faz('toque', { id: 'end' });

const poeLimpo = v => {
  limpo = v;
  pinta();
  if (v) toque('Aperte Esc para voltar.', 2500);
};

$('soTab').onclick = () => poeLimpo(true);
$('saiLimpo').onclick = () => poeLimpo(false);
$('mesaB').onclick = () => {
  if (!celOn) {
    aba = 'ligar';
    return pinta();
  }
  mudaLado('cel');
  faz('camera', { on: true });
};
$('abreCam').onclick = () => faz('camera', { on: true });
$('fechaCam').onclick = () => faz('camera', { on: false });
$('ouR').onclick = () => {
  aba = 'revisao';
  idx = E.partida ? E.partida.lances.length : 0;
  pinta();
};
$('ouN').onclick = () => faz('area', { v: 'setup', sair: true });
$('fPgn').onsubmit = e => {
  e.preventDefault();
  const x = $('pgnT').value.trim();
  if (!x) return $('pgnT').focus();
  faz('pgn', { x });
  verRev = true;
};
$('pgnE').onclick = () => {
  faz('toque', { id: 'sample' });
  verRev = true;
};
