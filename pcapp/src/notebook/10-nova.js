/* ---------- partidas guardadas no celular ---------- */
function pLista(menu) {
  const l = (E.partidas && E.partidas.l) || [];
  $('ph').hidden = !menu || !l.length;
  if ($('ph').hidden) return;
  const h = l.slice(0, 5)
    .map(
      p => `<button type="button" data-g="${esc(p.g)}"><span><b>${esc(p.t)}</b><small>${esc(p.s)}</small></span><output>${esc(p.a)}</output></button>`
    )
    .join('');
  if (pLista.h !== h) $('phL').innerHTML = pLista.h = h;
}

$('phL').onclick = e => {
  const b = e.target.closest('[data-g]');
  if (b) {
    faz('abre', { g: b.dataset.g });
    verRev = true;
  }
};
$('phM').onclick = () => vaiPara('historico');

/* ---------- nova partida ---------- */
const rad = n => (document.querySelector(`input[name=${n}]:checked`) || {}).value;

const poe = (n, v) => {
  const e = document.querySelector(`input[name=${n}][value="${v}"]`);
  if (e) e.checked = true;
};

let mexeu = false;

function pNovo() {
  const a = E.ajustes;
  if (!a) return;
  if (!$('tc').options.length) {
    $('tc').innerHTML = a.tempos.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
    $('est').innerHTML = a.estilos.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
  }
  if (!mexeu) {
    const n = a.novo;
    poe('modo', n.modo);
    poe('cor', n.cor);
    poe('pos', n.pos);
    $('rat').value = n.rating;
    $('est').value = n.estilo;
    $('tc').value = n.tempo;
    $('tcM').value = n.min;
    $('tcI').value = n.inc;
    $('nw').value = n.nw;
    $('nb').value = n.nb;
  }
  const bot = rad('modo') === 'bot';
  const r = +$('rat').value;
  $('nBot').hidden = !bot;
  $('nDois').hidden = bot;
  $('ratN').textContent = r + (a.novo.rating === r && a.nivel ? ', ' + a.nivel.name : '');
  const forte = r > a.topo;
  $('est').disabled = forte;
  $('estD').textContent = forte
    ? `Acima de ${a.topo} quem joga é o Stockfish, sem personalidade.`
    : (a.estilos.find(x => x[0] === $('est').value) || ['', '', ''])[2];
  $('tcP').hidden = $('tc').value !== 'c';
  const t = E.tela;
  const mesa = rad('pos') === 'm';
  const aqui = fonte === 'aqui';
  $('posM').textContent = aqui ? 'Montar na tela' : 'Como está na mesa';
  $('comeca').textContent = aqui ? (mesa ? 'Montar a posição' : 'Começar partida')
    : !t.cam ? 'Abrir a câmera'
    : mesa ? 'Ler o tabuleiro'
    : 'Começar partida';
  $('comeca').disabled = t.cam && !t.grade;
  $('semC').hidden = aqui || !!t.cam;
  $('semC').textContent = mesa ? 'Montar na tela' : 'Jogar só na tela';
  $('volta').hidden = !t.guardada;
}

const escolhas = () => ({
  modo: rad('modo'),
  cor: rad('cor'),
  pos: rad('pos'),
  rating: +$('rat').value,
  estilo: $('est').value,
  tempo: $('tc').value,
  min: +$('tcM').value,
  inc: +$('tcI').value,
  nw: $('nw').value.trim() || 'Brancas',
  nb: $('nb').value.trim() || 'Pretas'
});
$('novo').oninput = () => {
  mexeu = true;
  pNovo();
  clearTimeout(pNovo.t);
  pNovo.t = setTimeout(() => faz('novo', { o: escolhas() }), 250);
};
$('novo').onsubmit = e => {
  e.preventDefault();
  clearTimeout(pNovo.t);
  faz('novo', { o: escolhas() });
  if (fonte === 'aqui') {
    mexeu = false;
    return faz('toque', { id: 'noCam' });
  }
  if (!E.tela.cam) return faz('camera', { on: true });
  mexeu = false;
  faz('toque', { id: 'start' });
};
$('semC').onclick = () => {
  clearTimeout(pNovo.t);
  faz('novo', { o: escolhas() });
  mexeu = false;
  faz('toque', { id: 'noCam' });
};
$('volta').onclick = () => faz('toque', { id: 'resume' });

/* ---------- posição da mesa ---------- */
let pincel = null;
const PC = ['K', 'Q', 'R', 'B', 'N', 'P', 'k', 'q', 'r', 'b', 'n', 'p', ''];

function pMonta() {
  const m = E.montagem;
  if (!m.pl) return;
  $('moH').textContent = fonte === 'aqui' ? 'Montar a posição' : 'Posição na mesa';
  $('moT').textContent = m.x;
  $('moD').textContent = fonte === 'aqui'
    ? 'Escolha uma peça e clique nas casas.'
    : 'Se alguma peça veio errada, escolha a certa e clique na casa.';
  poe('mvez', m.vez);
  board($('mb'), m.pl, { mk: m.duvida, seta: m.seta });
  $('moR').hidden = !E.tela.cam;
  $('moA').disabled = $('moG').disabled = !m.cheio;
  $('moP').innerHTML = PC.map(
    k => `<button type="button" data-k="${k}" role="radio" aria-checked="${pincel === k}" class="${k ? 'p-' + (k < 'a' ? 'w' : 'b') + k.toUpperCase() : 'apaga'}" aria-label="${k ? NOME[k.toLowerCase()] + (k < 'a' ? ' branco' : ' preto') : 'Apagar'}">${k ? '' : 'Apagar'}</button>`
  ).join('');
}

$('moP').onclick = e => {
  const b = e.target.closest('[data-k]');
  if (b) {
    pincel = pincel === b.dataset.k ? null : b.dataset.k;
    pMonta();
  }
};
$('mb').onclick = e => {
  const b = e.target.closest('[data-s]');
  if (!b) return;
  if (pincel === null) return toque('Escolha a peça certa embaixo do tabuleiro e clique na casa.');
  faz('casa', { s: b.dataset.s, p: pincel });
};
for (const e of qs('input[name=mvez]')) e.onchange = () => faz('vez', { v: rad('mvez') });
