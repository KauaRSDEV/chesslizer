/* Arrastar a peça com o dedo (ou o mouse) na tela do celular. Encostar toca na casa de saída, soltar toca na de chegada: as regras continuam em quem cuida do tabuleiro. */
(root => {
  const A = root.Arrasta = function (el, o) {
    // o.vez: 'w' ou 'b', a cor que pode ser arrastada agora, ou ''; o.avisa: casa impossível também conta como
    // toque, para a lição explicar
    let g = null, comeu = false;
    const casa = q => q && el.querySelector(`[data-s="${q}"]`);

    const limpa = () => {
      for (const b of el.querySelectorAll('.indo,.alvo')) b.classList.remove('indo', 'alvo');
    };

    const larga = () => {
      if (!g) return;
      if (g.f) g.f.remove();
      g = null;
      limpa();
    };

    const marca = () => {
      if (!g || !g.f) return;
      limpa();
      casa(g.de).classList.add('indo');
      const z = casa(g.para);
      if (z && g.para !== g.de) z.classList.add('alvo');
    };

    // no toque a peça fica acima do dedo
    const vai = e => {
      const w = g.w * (g.dedo ? 1.6 : 1);
      g.f.style.transform = `translate(${e.clientX - w / 2}px,${e.clientY - (g.dedo ? w * .95 : w / 2)}px)`;
    };

    const embaixo = e => {
      const r = el.getBoundingClientRect();
      const x = Math.floor((e.clientX - r.left) / r.width * 8);
      const y = Math.floor((e.clientY - r.top) / r.height * 8);
      return x < 0 || y < 0 || x > 7 || y > 7
        ? ''
        : el.querySelectorAll(':scope>[data-s]')[y * 8 + x].dataset.s;
    };

    // o tabuleiro foi redesenhado
    el.refaz = () => {
      const v = o.vez();
      if (el.dataset.dedo !== v) el.dataset.dedo = v;
      if (!g) return;
      const a = casa(g.de);
      if (!a || !a.classList.contains(g.p)) return larga();
      marca();
    };
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('dragstart', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      comeu = false;
      if (g) return larga();
      const c = e.button === 0 && e.isPrimary && e.target.closest('[data-s]');
      const p = c && [...c.classList].find(x => x.startsWith('p-'));
      if (!p || p[2] !== o.vez()) return;
      el.setPointerCapture(e.pointerId);
      comeu = true;
      g = {
        de: c.dataset.s,
        para: c.dataset.s,
        p,
        id: e.pointerId,
        era: c.classList.contains('sel'),
        x: e.clientX,
        y: e.clientY,
        w: c.offsetWidth,
        dedo: e.pointerType !== 'mouse',
        img: getComputedStyle(c).backgroundImage
      };
      if (!g.era) c.click();
    });
    el.addEventListener('pointermove', e => {
      if (!g || e.pointerId !== g.id) return;
      if (!e.buttons) return larga();
      if (!g.f) {
        if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 6) return;
        const f = g.f = document.createElement('i');
        const w = g.w * (g.dedo ? 1.6 : 1);
        f.className = 'mao';
        f.style.backgroundImage = g.img;
        f.style.width = f.style.height = w + 'px';
        document.body.append(f);
        marca();
      }
      vai(e);
      const q = embaixo(e);
      if (q !== g.para) {
        g.para = q;
        marca();
      }
    });
    el.addEventListener('pointerup', e => {
      if (!g || e.pointerId !== g.id) return;
      const m = g;
      const q = m.f ? embaixo(e) : m.de;
      larga();
      const a = casa(m.de);
      const z = casa(q);
      if (!a || !a.classList.contains('sel')) return;
      if (q === m.de) {
        if (m.era || m.f) a.click();
        return;
      }
      if (
        z &&
        (
          z.classList.contains('dot') ||
          (o.avisa && !z.classList.contains(m.p) && !z.className.includes('p-' + m.p[2]))
        )
      ) {
        A.agora = true;
        try { z.click(); } finally { A.agora = false; }
      } else {
        a.click();
      }
    });
    el.addEventListener('pointercancel', larga);
    el.addEventListener(
      'click',
      e => {
        if (comeu && e.isTrusted) {
          comeu = false;
          e.stopImmediatePropagation();
        }
      },
      true
    );
    el.refaz();
  };
  // verdadeiro enquanto a peça é solta: ela já está no lugar, então não desliza
  A.agora = false;
})(self);
