/* ---------- cronômetro ---------- */
let lowSaid = {};

const clockUI = () => {
  $('clock').hidden = !clk || view !== 'play';
  if (!clk) return;
  const now = performance.now();
  for (const c of 'wb') {
    const el = $('ck' + c);
    const ms = clk.remaining(c, now);
    el.firstElementChild.textContent = nm(c);
    el.lastElementChild.textContent = Clock.text(ms);
    el.classList.toggle('on', clk.turn === c && !ended() && over !== c);
    el.classList.toggle('low', ms < 30000);
    el.classList.toggle('out', over === c);
  }
  $('ckp').textContent = clk.stop === null ? 'Pausar' : 'Seguir';
  $('ckp').disabled = !!ended();
};

setInterval(
  () => {
    if (!clk || view !== 'play') return;
    const now = performance.now();
    const c = clk.turn;
    const ms = clk.remaining(c, now);
    if (!ended() && clk.since !== null && clk.stop === null) {
      if (!(bot && bot.c === c)) {
        for (const [lim, t] of [[30000, 'Trinta segundos'], [10000, 'Dez segundos']]) {
          if (ms < lim && ms > lim - 3000 && clk.base > lim && !lowSaid[c + lim]) {
            lowSaid[c + lim] = 1;
            say('time', `${t} para ${para(nm(c))}`);
          }
        }
      }
      // a peça já parou antes de o tempo acabar e o app ainda está conferindo: espera a leitura
      const T = sharp ? sg.D && sg.D.size ? sg.at : 0 : tr.t0;
      const saved = camOn && T && T > clk.since && clk.left[c] - (T - clk.since) > 0 && now - T < 3500;
      if (ms <= 0 && !saved) flagFall(c);
    }
    clockUI();
  },
  100
);

function flagFall(c) {
  over = c;
  clk.pause(performance.now());
  const o = c === 'w' ? 'b' : 'w';
  const pl = fens[fens.length - 1].split(' ')[0].replace(/[^a-z]/gi, '');
  const mat = [...pl]
    .filter(p => (p === p.toUpperCase()) === (o === 'w'))
    .join('')
    .toLowerCase()
    .replace('k', '');
  const draw = mat === '' || mat === 'b' || mat === 'n';
  result = draw ? '1/2-1/2' : o === 'w' ? '1-0' : '0-1';
  $('res').value = result;
  store();
  const t = `Tempo esgotado. ${draw ? 'Empate, porque não sobrou peça para dar mate' : 'Vitória ' + de(nm(o))}`;
  say('flag', t, draw ? 'empate' : nm(c) === 'Você' ? 'derrota' : '');
  ask(null);
  $('stat').textContent = t + '.';
  drawLive();
}

$('ckp').onclick = () => {
  const n = performance.now();
  clk.stop === null ? clk.pause(n) : clk.resume(n);
  clockUI();
};
