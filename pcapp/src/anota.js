/* Setas, casas marcadas e pré-jogadas no tabuleiro do notebook. Aqui ficam as regras e o mouse; notebook.js desenha e fala com o celular. */
(root => {
  const COR = { o: '#f08c1e', r: '#e0463a', g: '#4c9f38', b: '#3a7fd5' };
  const i2 = q => (8 - q[1]) * 8 + q.charCodeAt(0) - 97;
  const sq = i => 'abcdefgh'[i % 8] + (8 - (i >> 3));
  /* as mesmas teclas do Chess.com: seta laranja e casa vermelha; Ctrl troca as duas, Shift é verde e Alt é azul */
  const cor = (e, seta) =>
    e.shiftKey ? 'g' : e.altKey ? 'b' : !!(e.ctrlKey || e.metaKey) === !!seta ? 'r' : 'o';
  const nova = () => ({ c: {}, s: {} });
  const vazia = a => !a || (!Object.keys(a.c).length && !Object.keys(a.s).length);

  /* repetir o mesmo traço com a mesma cor apaga; com outra cor, troca */
  function risca(a, de, para, k) {
    const o = { c: { ...a.c }, s: { ...a.s } };
    const m = de === para ? o.c : o.s;
    const q = de === para ? de : de + para;
    if (m[q] === k) {
      delete m[q];
    } else {
      m[q] = k;
    }
    return o;
  }

  /* só aceita o que tem a forma certa, porque isto volta do armazenamento */
  function limpa(a) {
    const o = nova();
    if (!a) return o;
    for (const q in a.c || {}) {
      if (/^[a-h][1-8]$/.test(q) && COR[a.c[q]]) o.c[q] = a.c[q];
    }
    for (const q in a.s || {}) {
      if (/^([a-h][1-8]){2}$/.test(q) && COR[a.s[q]]) o.s[q] = a.s[q];
    }
    return o;
  }

  /* pré-jogadas: a posição ainda vai mudar, então vale o desenho do movimento, passando por cima das peças e caindo sobre as próprias (para retomar) */
  const RETO = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  const SALTO = [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]];

  function alcance(pl, q, roque = '') {
    const p = pl[i2(q)];
    if (!p) return [];
    const b = p < 'a';
    const x = i2(q) % 8;
    const y = i2(q) >> 3;
    const o = [];

    const poe = (X, Y) => {
      if (X >= 0 && X < 8 && Y >= 0 && Y < 8) {
        o.push(sq(Y * 8 + X));
        return true;
      }
      return false;
    };

    const t = p.toLowerCase();
    if (t === 'p') {
      const d = b ? -1 : 1;
      poe(x, y + d);
      if (y === (b ? 6 : 1)) poe(x, y + 2 * d);
      poe(x - 1, y + d);
      poe(x + 1, y + d);
      return o;
    }
    if (t === 'n') {
      for (const [a, c] of SALTO) poe(x + a, y + c);
      return o;
    }
    if (t === 'k') {
      for (const [a, c] of [...RETO, ...DIAG]) poe(x + a, y + c);
      const l = b ? 7 : 0;
      if (x === 4 && y === l) {
        if (roque.includes(b ? 'K' : 'k') && pl[l * 8 + 7] === (b ? 'R' : 'r')) poe(6, l);
        if (roque.includes(b ? 'Q' : 'q') && pl[l * 8] === (b ? 'R' : 'r')) poe(2, l);
      }
      return o;
    }
    for (const [a, c] of t === 'r' ? RETO : t === 'b' ? DIAG : [...RETO, ...DIAG]) {
      for (let n = 1; poe(x + a * n, y + c * n); n++);
    }
    return o;
  }

  /* o tabuleiro depois dos lances que ainda não aconteceram */
  function depois(pl, ms) {
    const o = pl.slice();
    for (const m of ms) {
      const a = i2(m.f);
      const b = i2(m.t);
      const p = o[a];
      if (!p) continue;
      if (/k/i.test(p) && Math.abs(a - b) === 2) {
        const t = b > a ? b + 1 : b - 2;
        const n = b > a ? b - 1 : b + 1;
        o[n] = o[t];
        o[t] = '';
      }
      if (/p/i.test(p) && a % 8 !== b % 8 && !o[b]) o[(a >> 3) * 8 + b % 8] = '';
      o[b] = /p/i.test(p) && (b < 8 || b > 55) ? (p < 'a' ? 'Q' : 'q') : p;
      o[a] = '';
    }
    return o;
  }

  /* desenho de uma seta no quadro de 8 por 8; a do cavalo faz o L */
  function flecha(u, c, gira, op, dobra) {
    const P = q => {
      let x = q.charCodeAt(0) - 97;
      let y = 8 - q[1];
      if (gira) {
        x = 7 - x;
        y = 7 - y;
      }
      return [x + .5, y + .5];
    };

    const a = P(u.slice(0, 2));
    const b = P(u.slice(2, 4));
    const dx = Math.abs(a[0] - b[0]);
    const dy = Math.abs(a[1] - b[1]);
    const L = dobra && dx * dy === 2;
    const q = L ? (dy > dx ? [a[0], b[1]] : [b[0], a[1]]) : a;

    const n = (s, t) => {
      const h = Math.hypot(t[0] - s[0], t[1] - s[1]) || 1;
      return [(t[0] - s[0]) / h, (t[1] - s[1]) / h];
    };

    const i = n(a, L ? q : b);
    const [ux, uy] = n(q, b);
    const e = [b[0] - ux * .35, b[1] - uy * .35];
    const r = v => +v.toFixed(3);
    return `<g fill="${c}" opacity="${op}"><path d="M${r(a[0] + i[0] * .42)} ${r(a[1] + i[1] * .42)}${L ? `L${r(q[0])} ${r(q[1])}` : ''}L${r(e[0])} ${r(e[1])}" fill="none" stroke="${c}" stroke-width=".17"/><path d="M${r(b[0])} ${r(b[1])}L${r(e[0] - uy * .25)} ${r(e[1] + ux * .25)}L${r(e[0] + uy * .25)} ${r(e[1] - ux * .25)}z"/></g>`;
  }

  /* a peça na mão, com o centro no cursor */
  function voa(b, e) {
    const w = b.getBoundingClientRect().width;
    const f = document.createElement('i');
    const vai = (x, y) => { f.style.transform = `translate(${x - w / 2}px,${y - w / 2}px)`; };
    f.className = 'voa ' + [...b.classList].filter(c => c.startsWith('p-')).join(' ');
    f.style.width = f.style.height = w + 'px';
    vai(e.clientX, e.clientY);
    document.body.append(f);
    return { vai, tira: () => f.remove() };
  }

  /* mouse: botão direito (ou o esquerdo, com Anotar ligado) risca; o esquerdo arrasta peça.
     o: gira, anotando, cancela, risca, rascunho, sel, pega, comeca, solta. pega diz 2 se a peça sobe já ao apertar e 1 se só depois de o mouse andar.
     A casa só é marcada ao soltar, e só se o mouse não saiu dela: sair e voltar é desistir da seta. */
  function mouse(el, o) {
    let g = null, comeu = false;

    const casa = e => {
      const r = el.getBoundingClientRect();
      let x = Math.floor((e.clientX - r.left) / r.width * 8);
      let y = Math.floor((e.clientY - r.top) / r.height * 8);
      if (x < 0 || y < 0 || x > 7 || y > 7) return '';
      if (o.gira()) {
        x = 7 - x;
        y = 7 - y;
      }
      return sq(y * 8 + x);
    };

    const limpaC = () => {
      for (const b of el.querySelectorAll('.indo,.alvo')) b.classList.remove('indo', 'alvo');
    };

    const marca = () => {
      if (!g || !g.f) return;
      limpaC();
      const a = el.querySelector(`[data-s="${g.de}"]`);
      const b = g.para && el.querySelector(`[data-s="${g.para}"]`);
      if (a) a.classList.add('indo');
      if (b) b.classList.add('alvo');
    };

    const fim = () => {
      if (!g) return;
      if (g.f) g.f.tira();
      el.classList.remove('leva');
      limpaC();
      const r = g.r;
      g = null;
      if (r) o.rascunho(null);
    };

    const ergue = e => {
      const b = el.querySelector(`[data-s="${g.de}"]`);
      if (!b) return fim();
      el.setPointerCapture(e.pointerId);
      g.f = voa(b, e);
      g.para = casa(e);
      el.classList.add('leva');
      o.comeca(g.de);
      marca();
    };

    /* quem redesenha o tabuleiro no meio do arraste chama isto */
    el.refaz = marca;
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('dragstart', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      comeu = false;
      if (g) return fim();
      const q = casa(e);
      if (!q) return;
      const risco = e.button === 2 || (e.button === 0 && o.anotando());
      if (risco) {
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        if (e.button === 2 && o.cancela()) return;
        g = { r: true, de: q, para: q, id: e.pointerId };
        return;
      }
      const n = e.button === 0 ? o.pega(q) : 0;
      if (!n) return;
      g = { de: q, x: e.clientX, y: e.clientY, id: e.pointerId, era: o.sel() === q };
      if (n > 1) ergue(e);
    });
    el.addEventListener('pointermove', e => {
      if (!g || e.pointerId !== g.id) return;
      if (!e.buttons) return fim();
      const q = casa(e);
      if (g.r) {
        if (q !== g.para) {
          g.para = q;
          if (q !== g.de) g.saiu = true;
          o.rascunho(q && q !== g.de ? { de: g.de, para: q, k: cor(e, true) } : null);
        }
        return;
      }
      if (g.f && e.buttons & 2) {
        comeu = true;
        return fim();
      }
      if (!g.f) {
        if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return;
        ergue(e);
        if (!g) return;
      }
      g.f.vai(e.clientX, e.clientY);
      if (q !== g.para) {
        g.para = q;
        marca();
      }
    });
    el.addEventListener('pointerup', e => {
      if (!g || e.pointerId !== g.id) return;
      const { r, de, f, era, saiu } = g;
      const q = casa(e);
      const k = cor(e, q !== de);
      fim();
      if (r) {
        comeu = e.button === 0;
        if (q && !(q === de && saiu)) o.risca(de, q, k);
      } else if (f) {
        comeu = true;
        o.solta(de, q, era);
      }
    });
    el.addEventListener('pointercancel', fim);
    el.addEventListener(
      'click',
      e => {
        if (comeu) {
          comeu = false;
          e.stopImmediatePropagation();
        }
      },
      true
    );
    return { fim, get ativo() { return !!g; } };
  }

  const api = { COR, cor, nova, vazia, risca, limpa, alcance, depois, flecha, voa, mouse };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Anota = api;
  }
})(typeof window === 'undefined' ? globalThis : window);
