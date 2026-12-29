/* Os sons das peças e da partida. As gravações ficam em art/sons e entram aqui na montagem (sons.js).
   Vale para os dois apps: o celular chama pelo sound.js, e a revisão do computador, direto. */
(function (root) {
  const GRAVADOS = '@SONS@';
  const TAXA = 44100;

  /* a gravação na taxa do aparelho, com uma curva suave entre as amostras */
  function gravada(tipo, taxa) {
    const s = atob(GRAVADOS[tipo]);
    const n = s.length / 2;

    const em = i => {
      if (i < 0 || i >= n) return 0;
      const v = s.charCodeAt(i * 2) | s.charCodeAt(i * 2 + 1) << 8;
      return (v > 32767 ? v - 65536 : v) / 32768;
    };

    const x = new Float32Array(Math.ceil(n * taxa / TAXA));
    for (let k = 0; k < x.length; k++) {
      const p = k * TAXA / taxa;
      const i = Math.floor(p);
      const t = p - i;
      const [a, b, c, d] = [em(i - 1), em(i), em(i + 1), em(i + 2)];
      x[k] = b + t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))) / 2;
    }
    return x;
  }

  /* todos com volume parecido: olha o pico e também os 50 ms mais fortes, que é o que o ouvido percebe */
  function onda(tipo, taxa) {
    const x = gravada(tipo, taxa);
    const janela = Math.round(taxa / 20);
    let pico = 0;
    let soma = 0;
    let forte = 0;
    for (let i = 0; i < x.length; i++) {
      pico = Math.max(pico, Math.abs(x[i]));
      soma += x[i] * x[i] - (i >= janela ? x[i - janela] * x[i - janela] : 0);
      forte = Math.max(forte, soma);
    }
    const k = Math.min(0.9 / pico, 0.16 / Math.sqrt(forte / janela));
    return x.map(v => v * k);
  }

  /* o que toca num lance, pela notação em inglês ou em português: a peça e, se for o caso, o que veio com ela.
     fim: 'derrota' ou 'empate', quando a partida acabou assim nesse lance */
  const tipos = (lance, captura, fim) => {
    const peca = lance.startsWith('O-O') ? 'roque' : captura || lance.includes('x') ? 'captura' : 'lance';
    const depois = lance.includes('#') ? fim === 'derrota' ? fim : 'mate'
      : fim === 'empate' ? fim
      : lance.includes('+') ? 'xeque'
      : '';
    return [peca, lance.includes('=') && 'promocao', depois].filter(Boolean);
  };

  /* o som seguinte espera a última batida do anterior */
  const PAUSA = 0.11;
  const ULTIMA = { captura: 0.15, roque: 0.3, promocao: 0.27, tempo: 0.3 };

  function sequencia(quais) {
    let em = 0;
    return quais.map(q => {
      const o = { q, em };
      em += (ULTIMA[q] || 0) + PAUSA;
      return o;
    });
  }

  const prontas = new WeakMap();

  /* toca um som ou uma sequência, sem começar antes de `desde`. Devolve quando pode entrar o próximo da
     sequência (segue) e quando tudo termina (fim), no relógio do ctx */
  function toca(ctx, quais, volume = 100, desde = 0) {
    let l = prontas.get(ctx);
    if (!l) prontas.set(ctx, l = {});
    const g = ctx.createGain();
    const t0 = Math.max(ctx.currentTime + 0.005, desde);
    const r = { segue: t0, fim: t0 };
    g.gain.value = Math.pow(volume / 100, 1.3);
    g.connect(ctx.destination);
    for (const { q, em } of sequencia([].concat(quais))) {
      if (!l[q]) {
        const x = onda(q, ctx.sampleRate);
        l[q] = ctx.createBuffer(1, x.length, ctx.sampleRate);
        l[q].copyToChannel(x, 0);
      }
      const s = ctx.createBufferSource();
      s.buffer = l[q];
      s.connect(g);
      s.start(t0 + em);
      r.segue = t0 + em + (ULTIMA[q] || 0) + PAUSA;
      r.fim = t0 + em + s.buffer.duration;
    }
    return r;
  }

  root.Batida = { onda, tipos, sequencia, toca };
})(typeof self === 'undefined' ? globalThis : self);
