/* ---------- lições e puzzles ---------- */
function pArea() {
  const t = E.tela;
  const a = E.area;
  const serve = on && a && a.t && abaDe(t) === aba && a.v === t.view;
  const cam = serve && t.pratica;
  $('arVazio').hidden = serve;
  $('arVazio').textContent = on || temNuc ? 'Abrindo…'
    : aba === 'historico' ? 'O histórico fica no celular. Conecte para ver as partidas por aqui.'
    : 'Conecte o celular para fazer as lições e os puzzles por aqui.';
  $('arCorpo').hidden = !serve;
  $('arCam').hidden = !cam;
  $('arCorpo').classList.toggle('com', !!cam);
  $('tela').classList.toggle('com', !!cam);
  if (cam) vista($('arCam'));
}

let olha = '';

/* ---------- telas ---------- */
function pinta() {
  const semCel = !temNuc && !on && !(NET.cel && NET.cel.token);
  let v = aba;
  if (semCel && !['revisao', 'progresso'].includes(v)) v = 'ligar';
  const o = on ? (aba === 'celular' ? 'cfg' : 'nada') : '';
  if (o !== olha) {
    olha = o;
    if (o) faz('olha', { v: o });
  }
  if (v === 'ligar' && celOn) v = aba = 'partida';
  for (const k of ['ligar', 'partida', 'area', 'revisao', 'progresso', 'celular']) {
    const h = k !== (['aprender', 'puzzles', 'historico'].includes(v) ? 'area' : v);
    if ($(k).hidden && !h) scrollTo(0, 0);
    $(k).hidden = h;
  }
  for (const b of $('abas').children) {
    b.dataset.v === (v === 'ligar' ? aba === 'ligar' ? 'partida' : aba : v)
      ? b.setAttribute('aria-current', 'page')
      : b.removeAttribute('aria-current');
  }
  $('onde').hidden = !temNuc || !celOn;
  for (const b of $('onde').children) b.setAttribute('aria-pressed', b.dataset.o === fonte);
  const nv = nuvem();
  $('lig').classList.toggle('sim', celOn || (nv.on && (nv.est === 'ok' || nv.est === 'indo')));
  $('lig').title = nv.em ? 'Última troca com a nuvem em ' + quando(nv.em)
    : TROCA.em ? 'Progresso trocado em ' + quando(TROCA.em)
    : '';
  $('lig').lastElementChild.textContent = celOn ? NET.cel.nome || 'Conectado'
    : nv.on
      ? (nv.est === 'erro' ? 'Nuvem com problema' : nv.est === 'rede' ? 'Nuvem sem conexão' : 'Nuvem ligada')
    : temNuc ? (NET.cel ? 'Só neste computador' : 'Conectar o celular')
    : NET.cel && NET.quer ? 'Procurando ' + (NET.cel.nome || 'o celular') + '…'
    : 'Sem celular';
  if (v !== 'partida') document.body.classList.remove('limpo');
  try {
    ({
      partida: pPartida,
      aprender: pArea,
      puzzles: pArea,
      historico: pArea,
      revisao: pRevisao,
      progresso: pProgresso,
      celular: pCelular,
      ligar: lista
    })[v]();
  } catch (e) {
    console.error(e);
  }
}

$('abas').onclick = e => {
  const b = e.target.closest('[data-v]');
  if (b) {
    if (b.dataset.v === 'revisao' && aba !== 'revisao') {
      const s = jogoR();
      idx = s ? s.d.lances.length : 0;
    }
    vaiPara(b.dataset.v);
  }
};
addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && e.target.type !== 'radio') return;
  if (e.key === 'Escape') {
    if (mJ.ativo || mR.ativo) {
      mJ.fim();
      mR.fim();
      return;
    }
    if (limpaPre()) return pPartida();
    if (sel) {
      sel = null;
      return pPartida();
    }
    if (anotando) return poeAnota(false);
    if (limpo) return poeLimpo(false);
  }
  if (aba === 'revisao') {
    if (e.key === 'ArrowLeft') {
      vai(idx - 1);
    } else if (e.key === 'ArrowRight') {
      vai(idx + 1);
    } else if (e.key === 'Home') {
      vai(0);
    } else if (e.key === 'End') {
      vai(1e4);
    } else {
      return;
    }
    e.preventDefault();
  }
});
if (NET.cel && NET.cel.token) {
  liga(NET.cel.ip, NET.cel.porta, NET.cel.nome);
} else if (!temNuc && /^http/.test(location.protocol)) liga(location.hostname, +location.port || 80);
pinta();
window.__mesa = {
  get E() { return E; },
  lados,
  TROCA,
  mudaLado,
  get fonte() { return fonte; },
  get celOn() { return celOn; },
  tela,
  telaCfg,
  get aba() { return aba; },
  get on() { return on; },
  get limpo() { return limpo; },
  NET
};
