/* ---------- câmera ---------- */
const cx = $('img').getContext('2d');
let ft = 0;

async function foto(b) {
  try {
    const i = await createImageBitmap(b);
    if ($('img').width !== i.width || $('img').height !== i.height) {
      $('img').width = i.width;
      $('img').height = i.height;
      $('cam').style.aspectRatio = i.width + '/' + i.height;
      $('cam').classList.toggle('pe', i.height > i.width);
    }
    cx.drawImage(i, 0, 0);
    i.close();
    ft = Date.now();
    if ($('cam').dataset.v !== '1') camera();
  } catch {}
}

function camera() {
  const t = E.tela;
  const viva = on && t.cam && Date.now() - ft < 5000;
  $('cam').dataset.v = viva ? '1' : '';
  $('semCam').hidden = viva;
  const jogo = t.view === 'play';
  $('semCam').firstElementChild.textContent = !on ? 'Sem conexão com o celular.'
    : t.cam ? 'Esperando a imagem…'
    : jogo ? 'Esta partida está sendo jogada só na tela.'
    : 'A câmera do celular está fechada.';
  $('abreCam').hidden = !on || t.cam || jogo;
  const g = t.grade;
  const s = $('grade');
  if (!viva || !g || !t.w || !(ver.grade || t.ajuste)) {
    s.innerHTML = '';
    return;
  }
  s.setAttribute('viewBox', `0 0 ${t.w} ${t.h}`);
  const P = homo(g);
  let d = '';
  for (let i = 0; i <= 8; i++) d += `M${P(i / 8, 0)}L${P(i / 8, 1)}M${P(0, i / 8)}L${P(1, i / 8)}`;
  const k =
    `<path d="${d}"/>` +
    (
      t.ajuste
        ? `<text x="${P(.5, 1.07).split(' ')[0]}" y="${P(.5, 1.07).split(' ')[1]}">brancas</text><text x="${P(.5, -.07).split(' ')[0]}" y="${P(.5, -.07).split(' ')[1]}">pretas</text>`
        : ''
    );
  if (s.k !== k) {
    s.k = k;
    s.innerHTML = k;
  }
}

function homo([a, b, c, d]) {
  const dx1 = b[0] - c[0];
  const dx2 = d[0] - c[0];
  const dx3 = a[0] - b[0] + c[0] - d[0];
  const dy1 = b[1] - c[1];
  const dy2 = d[1] - c[1];
  const dy3 = a[1] - b[1] + c[1] - d[1];
  const D = dx1 * dy2 - dx2 * dy1;
  const g = (dx3 * dy2 - dx2 * dy3) / D;
  const h = (dx1 * dy3 - dx3 * dy1) / D;
  return (u, v) => {
    const w = g * u + h * v + 1;
    return (((b[0] - a[0] + g * b[0]) * u + (d[0] - a[0] + h * d[0]) * v + a[0]) / w).toFixed(1) +
      ' ' +
      (((b[1] - a[1] + g * b[1]) * u + (d[1] - a[1] + h * d[1]) * v + a[1]) / w).toFixed(1);
  };
}

setInterval(
  () => {
    if (VIVAS.includes(aba)) camera();
  },
  1200
);
const jogando = t => t.view === 'play' && !!E.partida;

function vista(onde) {
  // a câmera, os avisos e os botões dela acompanham a tela em uso
  const t = E.tela;
  const aqui = fonte === 'aqui';
  if ($('vista').parentNode !== onde) onde.prepend($('vista'));
  $('vista').hidden = aqui && !t.msg;
  $('mesaR').hidden = !aqui || t.view !== 'setup';
  $('mesa').classList.toggle('so', aqui && !jogando(t));
  $('soTab').textContent = t.cam ? 'Só câmera e tabuleiro' : 'Só o tabuleiro';
  if (!$('mesaR').hidden) {
    $('mesaT').textContent = celOn
      ? 'O celular está conectado. A câmera dele lê o tabuleiro e a partida aparece nesta janela.'
      : 'Para o app ler as suas peças, conecte o celular e use a câmera dele.';
    $('mesaB').textContent = celOn ? 'Usar a câmera do celular' : 'Conectar o celular';
  }
  camera();
  $('cam').hidden = aqui || (on && t.view === 'play' && !t.cam);
  $('msg').hidden = !t.msg || !on;
  $('msg').textContent = t.msg || '';
  $('msg').classList.toggle('ruim', !!t.ruim);
  $('camBt').hidden = !on || !t.cam || t.view === 'play' || t.view === 'pos';
  const h = (t.bt || []).map(
    ([i, x]) => `<button data-id="${i}"${i === 'lnCal' ? ' class="ouro"' : ''}>${esc(x)}</button>`
  ).join('');
  if ($('camMais').h !== h) {
    $('camMais').h = h;
    $('camMais').innerHTML = h;
  }
}
