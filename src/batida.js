/* O som das peças: madeira batendo no tabuleiro, calculada aqui mesmo, sem arquivo de áudio.
   Cada tipo de lance tem o seu. Vale para os dois apps: o celular chama pelo sound.js, e a revisão do computador, direto. */
(function (root) {
  /* cada batida: t começo (s), f nota de base (Hz), g força, d quanto dura (s), r quanto tem do estalo inicial */
  const BATIDAS = {
    lance: [{ t: 0, f: 410, g: 1, d: 0.045, r: 0.35 }],
    captura: [{ t: 0, f: 820, g: 0.85, d: 0.022, r: 0.9 }, { t: 0.055, f: 440, g: 1, d: 0.05, r: 0.4 }],
    roque: [{ t: 0, f: 410, g: 0.9, d: 0.045, r: 0.35 }, { t: 0.13, f: 465, g: 1, d: 0.045, r: 0.35 }],
    xeque: [{ t: 0, f: 430, g: 1, d: 0.045, r: 0.45 }, { t: 0.085, f: 980, g: 0.7, d: 0.075, r: 0.1 }],
    promocao: [
      { t: 0, f: 410, g: 1, d: 0.045, r: 0.35 },
      { t: 0.09, f: 660, g: 0.6, d: 0.07, r: 0.05 },
      { t: 0.18, f: 990, g: 0.7, d: 0.1, r: 0.05 }
    ]
  };
  /* como a madeira vibra: [vezes a nota de base, força, vezes a duração] */
  const MADEIRA = [[1, 1, 1], [2.32, 0.6, 0.6], [3.9, 0.32, 0.4], [6.1, 0.16, 0.25]];

  /* as pretas soam um pouco mais graves */
  const tom = pretas => pretas ? 0.94 : 1;

  function onda(tipo, taxa, pretas = false) {
    const k = tom(pretas);
    const l = BATIDAS[tipo].map(b => ({ ...b, f: b.f * k, d: b.d / k }));
    const fim = Math.max(...l.map(b => b.t + b.d * 7));
    const x = new Float32Array(Math.ceil(fim * taxa));
    let acaso = 7;
    for (const b of l) {
      const de = Math.round(b.t * taxa);
      let antes = 0;
      for (let i = de; i < x.length; i++) {
        const t = (i - de) / taxa;
        let v = 0;
        for (const [m, a, d] of MADEIRA) {
          v += a * Math.exp(-t / (b.d * d)) * Math.sin(2 * Math.PI * b.f * m * t);
        }
        acaso = (acaso * 16807) % 2147483647;
        antes += 0.5 * (acaso / 1073741823.5 - 1 - antes);
        x[i] += b.g * Math.min(1, t / 0.0006) * (v / 2 + b.r * antes * Math.exp(-t / 0.004));
      }
    }
    const maior = x.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
    return x.map(v => v / maior * 0.9);
  }

  /* o tipo pela notação, em inglês ou em português: só os sinais importam */
  const tipo = (lance, captura) =>
    /[+#]/.test(lance) ? 'xeque'
      : lance.includes('=') ? 'promocao'
      : lance.startsWith('O-O') ? 'roque'
      : captura || lance.includes('x') ? 'captura'
      : 'lance';

  const prontas = new WeakMap();

  /* toca e devolve quando a batida termina, para o próximo som não cair em cima dela */
  function toca(ctx, qual, volume = 100, pretas = false) {
    let l = prontas.get(ctx);
    if (!l) prontas.set(ctx, l = {});
    const k = qual + (pretas ? '-' : '');
    if (!l[k]) {
      const x = onda(qual, ctx.sampleRate, pretas);
      l[k] = ctx.createBuffer(1, x.length, ctx.sampleRate);
      l[k].copyToChannel(x, 0);
    }
    const s = ctx.createBufferSource();
    const g = ctx.createGain();
    const em = ctx.currentTime + 0.005;
    s.buffer = l[k];
    /* nenhuma batida sai igual à anterior */
    s.playbackRate.value = 0.98 + Math.random() * 0.04;
    g.gain.value = Math.pow(volume / 100, 1.3);
    s.connect(g).connect(ctx.destination);
    s.start(em);
    const ultima = BATIDAS[qual][BATIDAS[qual].length - 1];
    return em + ultima.t + ultima.d * 2.5;
  }

  root.Batida = { BATIDAS, onda, tipo, toca };
})(typeof self === 'undefined' ? globalThis : self);
