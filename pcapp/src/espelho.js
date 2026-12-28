/* Cópia viva da tela do celular. Recebe a árvore da página, monta igual aqui e devolve o que foi clicado, pelo número do nó. */
(function (root) {
  const SVG = 'http://www.w3.org/2000/svg', url = v => `url("data:image/svg+xml,${encodeURIComponent(v)}")`, calmo = matchMedia('(prefers-reduced-motion:reduce)');
  const PIC = {}; for (const [k, v] of Object.entries(root.PIECES)) PIC['p:' + k] = url(v); for (const [k, v] of Object.entries(root.BRASA)) PIC['f:' + k] = url(v);
  const estilo = v => v.replace(/url\((["']?)([pf]:\w+)\1\)/g, (t, _, k) => PIC[k] || 'none');
  root.Espelho = function (host, q, manda, antes) {
    const raiz = host.attachShadow({ mode: 'open' }), css = document.createElement('link'), pc = document.createElement('style'), corpo = document.createElement('div'); let que = '', topo = null;
    css.rel = 'stylesheet'; css.href = 'celular.css'; corpo.hidden = true; css.onload = () => { corpo.hidden = false; }; pc.textContent = Object.keys(root.PIECES).map(k => `.board .p-${k}{background-image:${PIC['p:' + k]}}`).join(''); corpo.className = 'corpo'; raiz.append(css, pc, corpo);
    const cria = (tag, pai) => tag === 'svg' || pai.namespaceURI === SVG ? document.createElementNS(SVG, tag) : document.createElement(tag === 'dialog' ? 'section' : tag), mesma = (n, tag) => n.localName === (tag === 'dialog' ? 'section' : tag);
    function aplica(el, [u, , a, c]) {
      el.__u = u; for (const { name } of [...el.attributes]) if (!(name in a)) el.removeAttribute(name);
      for (const k in a) { if (k === 'checked' || k === 'autofocus') continue; const v = k === 'style' ? estilo(a[k]) : String(a[k]); if (el.getAttribute(k) !== v) el.setAttribute(k, v); }
      const tab = el.classList.contains('board') ? pecas(el) : null, porU = new Map(), vem = new Set(); for (const n of el.childNodes) if (n.__u) porU.set(n.__u, n); for (const x of c) if (typeof x !== 'string') vem.add(x[0]);
      c.forEach((x, i) => {
        const at = el.childNodes[i] || null; let n; if (typeof x === 'string') { if (at && at.nodeType === 3) { if (at.data !== x) at.data = x; } else el.insertBefore(document.createTextNode(x), at); return; }
        n = porU.get(x[0]); if (n && mesma(n, x[1])) { if (n !== at) el.insertBefore(n, at); } else if (at && at.nodeType === 1 && mesma(at, x[1]) && !vem.has(at.__u) && at.id === (x[2].id || '')) n = at; else { n = cria(x[1], el); el.insertBefore(n, at); } aplica(n, x);
      });
      while (el.childNodes.length > c.length) el.lastChild.remove();
      if ('checked' in a) { if (el.checked !== a.checked) el.checked = a.checked; } else if ('value' in a && 'value' in el && el.value !== a.value && !(el.__t && Date.now() - el.__t < 900)) el.value = a.value; if (tab) anda(el, tab);
    }
    /* a peça desliza quando só um lance mudou no tabuleiro */
    const pecas = el => { const o = {}; for (const b of el.children) if (b.dataset.s) o[b.dataset.s] = [...b.classList].find(c => c.startsWith('p-')) || ''; return o; };
    function anda(el, era) {
      const vai = pecas(el), novas = Object.keys(vai).filter(s => vai[s] && vai[s] !== era[s]); if (!novas.length || novas.length > 2 || calmo.matches || !Object.keys(era).length) return; const base = corpo.getBoundingClientRect();
      for (const s of novas) { const de = Object.keys(era).find(x => era[x] === vai[s] && vai[x] !== era[x]); if (!de) continue; const A = el.querySelector(`[data-s=${de}]`).getBoundingClientRect(), b = el.querySelector(`[data-s=${s}]`), B = b.getBoundingClientRect(), g = document.createElement('i');
        g.className = 'voa board'; g.innerHTML = `<b class="${vai[s]}"></b>`; g.style.cssText = `left:${B.left - base.left}px;top:${B.top - base.top}px;width:${B.width}px;height:${B.height}px`; corpo.append(g); b.classList.add('hid');
        g.animate([{ transform: `translate(${A.left - B.left}px,${A.top - B.top}px)` }, { transform: 'none' }], { duration: 240, easing: 'cubic-bezier(.22,1,.36,1)' }).finished.catch(() => {}).then(() => { g.remove(); b.classList.remove('hid'); }); }
    }
    function poe(d) { // d: { v: tela, t: árvore, h: linha do treino de hoje, c: classes do corpo }
      if (!d || !d.t) { if (topo) topo.remove(); topo = null; que = ''; return; } const t = d.t; if (d.h) t[3].unshift(d.h); corpo.className = 'corpo ' + (d.c || '');
      if (que !== d.v) { if (topo) topo.remove(); topo = cria(t[1], corpo); corpo.append(topo); que = d.v; aplica(topo, t); topo.classList.add('in'); scrollTo(0, 0); } else aplica(topo, t);
    }
    const diz = (el, o) => manda({ c: 'mexe', q, u: el.__u, ...o });
    raiz.addEventListener('click', e => { const el = e.target.closest('button'); if (!el || el.disabled || !el.__u || (antes && antes(el))) return; diz(el, { e: 'clique' }); });
    raiz.addEventListener('input', e => { const el = e.target; if (!el.__u || el.type !== 'range' && el.type !== 'text' && el.type !== 'number') return; el.__t = Date.now(); clearTimeout(el.__s); el.__s = setTimeout(() => diz(el, { e: 'valor', v: el.value }), 60); });
    raiz.addEventListener('change', e => { const el = e.target; if (!el.__u) return; clearTimeout(el.__s); if (el.type === 'checkbox' || el.type === 'radio') return diz(el, { e: 'valor', v: el.checked }); el.__t = Date.now(); diz(el, { e: 'valor', v: el.value, fim: true }); });
    return { poe, raiz, acha: s => raiz.querySelector(s), get que() { return que; } };
  };
})(self);
