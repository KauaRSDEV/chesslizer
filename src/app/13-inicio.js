/* ---------- início: modo, bot e tempo ---------- */
const radio = n => document.querySelector(`input[name=${n}]:checked`).value;

const pickRadio = (n, v) => {
  const e = document.querySelector(`input[name=${n}][value="${v}"]`);
  if (e) e.checked = true;
};

const num = (id, a, b) => Math.min(b, Math.max(a, Math.round(+$(id).value) || a));

function tcVal() {
  const v = $('tc').value;
  return !v ? [0, 0] : v === 'c' ? [num('tcMin', 1, 180), num('tcInc', 0, 60)] : v.split('|').map(Number);
}

$('sty').innerHTML = Object
  .entries(Maia.STYLES)
  .map(([k, x]) => `<option value="${k}">${x.n}</option>`)
  .join('');

function drawSetup() {
  const b = radio('mode') === 'bot';
  const r = +$('rate').value;
  const t = Bot.tier(r);
  const v = $('tc').value;
  $('two').hidden = b;
  $('botSet').hidden = !b;
  $('tcOwn').hidden = v !== 'c';
  $('tcHint').hidden = !v;
  $('botNum').textContent = r;
  $('botName').textContent = t.name;
  const hi = r > Maia.TOP;
  $('botAbout').textContent = t.about;
  $('sty').disabled = hi;
  $('styD').textContent = hi
    ? `Acima de ${Maia.TOP} quem joga é o Stockfish, sem personalidade.`
    : Maia.STYLES[$('sty').value].d;
  if (b && !hi) Maia.load().then(() => view === 'play' && drawFoe());
  $('botPic').style.backgroundImage = pic(r, radio('col') === 'b' ? 'w' : 'b');
  if (!camOn) {
    $('startHint').textContent = b
      ? 'Abra a câmera para jogar no tabuleiro de verdade. Em "Sem câmera", a partida fica só na tela.'
      : 'Em "Sem câmera", você faz os lances na tela. A análise é a mesma.';
  }
  try {
    localStorage.setItem(
      'chesslizer-inicio',
      JSON.stringify(
        {
          mode: radio('mode'),
          col: radio('col'),
          r,
          sty: $('sty').value,
          tc: v,
          m: $('tcMin').value,
          i: $('tcInc').value
        }
      )
    );
  } catch {}
}

try {
  const v = JSON.parse(localStorage.getItem('chesslizer-inicio'));
  if (v) {
    pickRadio('mode', v.mode);
    pickRadio('col', v.col);
    $('rate').value = v.r;
    if (v.sty) $('sty').value = v.sty;
    $('tc').value = v.tc;
    $('tcMin').value = v.m;
    $('tcInc').value = v.i;
  }
} catch {}
for (const e of document.querySelectorAll('#setup input[type=radio],#rate,#sty,#tc,#tcMin,#tcInc')) {
  e.addEventListener('input', drawSetup);
}
for (const [id, d] of [['rDown', -50], ['rUp', 50]]) {
  $(id).onclick = () => {
    $('rate').value = +$('rate').value + d;
    drawSetup();
  };
}
drawSetup();
