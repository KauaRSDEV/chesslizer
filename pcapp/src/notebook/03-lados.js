/* ---------- os dois lados ---------- */
let nucleo = null;
const acorda = () => { nucleo.contentWindow.postMessage(['notebooks', '1'], '*'); };
if (temNuc) {
  nucleo = document.createElement('iframe');
  nucleo.id = 'nucleo';
  nucleo.title = 'Chesslizer';
  nucleo.allow = 'autoplay';
  nucleo.tabIndex = -1;
  nucleo.setAttribute('aria-hidden', 'true');
  addEventListener('message', e => {
    if (e.source !== nucleo.contentWindow || typeof e.data !== 'string') return;
    let m;
    try { m = JSON.parse(e.data); } catch { return; }
    chega(m, 'aqui');
  });
  nucleo.src = Mesa.nucleo;
  document.body.append(nucleo);
}

function mudaLado(v) {
  if (v === fonte || !temNuc || (v === 'cel' && !celOn)) return;
  if (MOT.tem) {
    manda({ t: 'faz', c: 'motor', m: MOT.m, on: false });
    Mesa.motor.fecha();
  }
  fonte = v;
  E = lados[v];
  on = v === 'aqui' ? nucOn : celOn;
  olha = '';
  indo = null;
  sel = null;
  preN = -1;
  mexeu = false;
  verRev = false;
  limpaPre();
  viva.clear();
  tela.poe({ v: '' });
  telaCfg.poe({ v: '' });
  if (v === 'aqui') {
    aoCel({ t: 'faz', c: 'imagem', v: 'nao' });
    acorda();
  } else {
    nucleo.contentWindow.postMessage(['notebooks', '0'], '*');
    aoCel({ t: 'faz', c: 'imagem', v: mem.get('q', 'normal') });
    aoCel({ t: 'faz', c: 'tudo' });
  }
  if (E.area) tela.poe(E.area);
  if (VIVAS.includes(aba) || aba === 'revisao') {
    aba = E.tela.view === 'review' ? 'revisao' : abaDe(E.tela);
  }
  anuncia();
  pinta();
}

const ocupado = () => {
  const t = lados.aqui.tela;
  const p = lados.aqui.partida;
  return t.view === 'lesson' || t.view === 'pos' || (t.view === 'play' && !(p && p.fim));
};

/* o celular abriu a câmera ou começou uma partida: a janela vai para lá, se aqui não houver nada em andamento */
let segui = false;

function segueCel() {
  const t = lados.cel.tela;
  const mesa = !!t.cam || t.view === 'play';
  if (mesa && !segui && fonte === 'aqui' && !ocupado()) {
    mudaLado('cel');
    toque('Mostrando o celular.');
  }
  segui = mesa;
}

$('onde').onclick = e => {
  const b = e.target.closest('[data-o]');
  if (b) mudaLado(b.dataset.o);
};
