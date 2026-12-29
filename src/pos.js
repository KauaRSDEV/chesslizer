/* Posição montada: a câmera lê as peças como estão na mesa, você confere na tela e joga ou analisa dali. */
(function (root) {
  const V = root.Vision;
  const E = root.Eye;
  const R = root.Review;
  const $ = id => document.getElementById(id);
  const PC = ['K', 'Q', 'R', 'B', 'N', 'P'];
  let K;
  let pl = new Array(64).fill('');
  let brush = null;
  let sel = null;
  let flip = false;
  let doubt = [];
  let arrow = null;
  let last = null;
  let turnSet = false;

  const say = (t, bad) => {
    $('poT').textContent = t;
    $('poT').classList.toggle('bad', !!bad);
  };

  const count = () => pl.filter(Boolean).length;

  function rows() {
    let o = '';
    for (let r = 0; r < 8; r++) {
      let n = 0;
      for (let f = 0; f < 8; f++) {
        const p = pl[r * 8 + f];
        if (!p) {
          n++;
          continue;
        }
        o += (n || '') + p;
        n = 0;
      }
      o += (n || '') + (r < 7 ? '/' : '');
    }
    return o;
  }

  // o roque continua valendo se rei e torre estão nas casas de origem
  function fen(turn) {
    const at = q => pl[(8 - q[1]) * 8 + q.charCodeAt(0) - 97];
    const c =
      (at('e1') === 'K' ? (at('h1') === 'R' ? 'K' : '') + (at('a1') === 'R' ? 'Q' : '') : '') +
      (at('e8') === 'k' ? (at('h8') === 'r' ? 'k' : '') + (at('a8') === 'r' ? 'q' : '') : '');
    return `${rows()} ${turn} ${c || '-'} - 0 1`;
  }

  function problem(turn) {
    const n = c => pl.filter(x => x === c).length;
    const lado = { K: 'branco', k: 'preto' };
    for (const k of 'Kk') {
      if (!n(k)) return `Falta o rei ${lado[k]}.`;
      if (n(k) > 1) return `Há ${n(k)} reis do lado ${lado[k]}. Só pode ter um.`;
    }
    const p = pl.findIndex((x, i) => (x === 'P' || x === 'p') && (i < 8 || i > 55));
    if (p >= 0) return `O peão de ${V.sq(p)} não pode ficar na primeira nem na última fileira.`;
    if (n('P') > 8 || n('p') > 8) return 'Tem peão demais de um lado. O máximo é 8.';
    let c;
    try {
      c = new Chess(fen(turn));
    } catch {
      return 'Essa posição não vale no xadrez. Confira as peças.';
    }
    const foe = turn === 'w' ? 'b' : 'w';
    const k = V.sq(pl.indexOf(foe === 'w' ? 'K' : 'k'));
    if (c.isAttacked(k, turn)) {
      return `As ${foe === 'w' ? 'brancas' : 'pretas'} estão em xeque, então a vez é delas.`;
    }
    if (c.isGameOver()) {
      return c.isCheckmate() ? 'Já é xeque-mate.' : 'Nessa posição a partida já terminou empatada.';
    }
    return '';
  }

  const turn = () => K.radio('pot');

  function draw() {
    K.board(
      $('poB'),
      rows() + ' w - - 0 1',
      { flip, sel, mark: doubt.map(V.sq), click: true, arrow, ac: '#3f9a63' }
    );
    $('poP').innerHTML = ['w', 'b'].map(c => PC.map(k => {
          const v = c === 'w' ? k : k.toLowerCase();
          return `<button data-k="${v}" role="radio" aria-checked="${brush === v}" aria-label="${E.name(v)}"></button>`;
        }).join('')).join('') + `<button data-k="" role="radio" aria-checked="${brush === ''}">Apagar</button>`;
    for (const b of $('poP').children) {
      if (b.dataset.k) {
        b.style.backgroundImage = K.pic((b.dataset.k < 'a' ? 'w' : 'b') + b.dataset.k.toUpperCase());
      }
    }
    $('poR').hidden = !K.cam.on;
    $('poG').disabled = $('poA').disabled = !count();
  }

  const changed = () => {
    arrow = null;
    last = null;
  };

  async function read() {
    for (let i = 0; i < 20 && K.cam.on && !(K.cam.corners && K.grab()); i++) {
      say('Procurando o tabuleiro…');
      await new Promise(r => setTimeout(r, 300));
    }
    const img = K.grab();
    const c = K.cam.corners;
    if (!img || !c) return say('Espere a imagem da câmera aparecer.', true);
    say(E.ready ? 'Lendo as peças…' : 'Preparando o leitor de peças…');
    $('poR').disabled = true;
    const r = await E.careful(img, c).catch(() => null);
    $('poR').disabled = false;
    if (!r) {
      return say('O leitor de peças não abriu neste celular. Monte a posição tocando na tela.', true);
    }
    const d = E.decode(r.P);
    pl = d.place.slice();
    doubt = d.doubt;
    sel = null;
    arrow = null;
    last = { o: r.o, tilt: r.tilt };
    const n = count();
    const q = doubt.map(V.sq);

    const av = c => {
      const l = pl.map((x, i) => x === c ? i >> 3 : -1).filter(x => x >= 0);
      return l.length > 2 ? l.reduce((a, b) => a + b, 0) / l.length : null;
    };

    const inv = av('P') !== null && av('p') !== null && av('P') < av('p') - 1;
    // quem está em xeque é quem joga
    for (const t of 'wb') {
      if (/então a vez é delas/.test(problem(t))) {
        document.querySelector(`input[name=pot][value=${t === 'w' ? 'b' : 'w'}]`).checked = true;
      }
    }
    draw();
    say(
      `Li ${n} peças. ` +
      (
        inv ? 'As brancas parecem estar do outro lado. Se for isso, toque em Trocar o lado das brancas.'
          : !q.length ? 'Confira com o seu tabuleiro.'
          : q.length > 10
            ? `Fiquei em dúvida em ${q.length} casas e marquei todas. Com mais luz ou o celular mais por cima, eu leio melhor.`
          : `Fiquei em dúvida em ${q.join(', ')}. Se alguma estiver errada, corrija aqui.`
      ),
      q.length > 10
    );
  }

  function open(cam) {
    K.show('pos');
    brush = null;
    sel = null;
    doubt = [];
    arrow = null;
    last = null;
    draw();
    K.msg('');
    if (cam) {
      K.lock();
      read();
    } else {
      say(count() ? 'Continue de onde parou ou limpe o tabuleiro.' : 'Escolha uma peça e toque nas casas.');
    }
  }

  async function best() {
    const e = problem(turn());
    if (e) return say(e, true);
    const f = fen(turn());
    say('Pensando…');
    $('poA').disabled = true;
    try {
      const b = await K.analisa(f);
      const u = b.pv[0];
      const m = new Chess(f).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      const w = b.mate !== undefined ? b.mate : b.cp;
      const a = Math.abs(w);
      if (f !== fen(turn())) return;
      arrow = m.from + m.to;
      draw();
      const lado = w > 0 ? 'brancas' : 'pretas';
      say(
        `Melhor lance: ${R.pt(m.san)}. ` +
        (
          b.mate !== undefined ? `As ${lado} têm mate em ${a}.`
            : a < 40 ? 'A posição está igual.'
            : `As ${lado} estão melhor, com ${(a / 100).toFixed(1).replace('.', ',')} de vantagem.`
        )
      );
    } catch {
      say('A análise não respondeu. Tente de novo.', true);
    } finally {
      $('poA').disabled = false;
    }
  }

  // o que você corrigiu ensina o leitor
  function go() {
    const e = problem(turn());
    if (e) return say(e, true);
    if (last && last.o) E.learn(last.o, pl);
    K.play(fen(turn()), !!last);
  }

  function init(core) {
    K = core;
    for (const e of document.querySelectorAll('input[name=pot]')) {
      e.onchange = () => {
        arrow = null;
        draw();
      };
    }
    $('poP').onclick = e => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      brush = brush === b.dataset.k ? null : b.dataset.k;
      sel = null;
      draw();
    };
    $('poB').onclick = e => {
      const b = e.target.closest('[data-s]');
      if (!b) return;
      const q = b.dataset.s;
      const i = (8 - q[1]) * 8 + q.charCodeAt(0) - 97;
      arrow = null;
      doubt = doubt.filter(x => x !== i);
      if (brush !== null) {
        pl[i] = pl[i] === brush ? '' : brush;
      } else if (sel) {
        const a = (8 - sel[1]) * 8 + sel.charCodeAt(0) - 97;
        if (a !== i) {
          pl[i] = pl[a];
          pl[a] = '';
          doubt = doubt.filter(x => x !== a);
        }
        sel = null;
      } else if (pl[i]) sel = q;
      draw();
    };
    $('poR').onclick = read;
    $('poC').onclick = () => {
      pl = new Array(64).fill('');
      doubt = [];
      sel = null;
      changed();
      draw();
      say('Tabuleiro limpo.');
    };
    $('poX').onclick = () => {
      pl.reverse();
      doubt = doubt.map(i => 63 - i);
      sel = null;
      changed();
      if (K.cam.on && K.cam.corners) K.cam.corners = [2, 3, 0, 1].map(i => K.cam.corners[i]);
      draw();
      say('Girei o tabuleiro.');
    };
    $('poA').onclick = best;
    $('poG').onclick = go;
  }

  root.Pos = {
    init,
    open,
    read,
    set place(p) {
      pl = p;
      draw();
    },
    get place() { return pl; },
    get fen() { return fen(turn()); },
    get doubt() { return doubt; },
    get arrow() { return arrow; }
  };
})(self);
