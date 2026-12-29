/* Narrador, bipes e vibração. Cada acontecimento escolhe por onde sai: voz, bipe, vibração, ou nada. */
(function (root) {
  const native = root.Android && root.Android.speak ? root.Android : null;
  // n: nome | v,b,x: voz, bipe, vibração ligados de fábrica | t: notas do bipe | p: pulsos da vibração (ms)
  const EVENTS = {
    move: { n: 'Lance lido', v: 1, b: 1, x: 0, t: [1], p: [60], ex: 'cavalo éfe três' },
    grade: { n: 'Nota do lance', v: 1, b: 0, x: 0, t: [1.2, 1.5], p: [40], ex: 'Brilhante' },
    bot: {
      n: 'Lance do bot',
      v: 1,
      b: 1,
      x: 0,
      t: [1.33, 1],
      p: [120],
      ex: 'Bot joga cavalo, de gê oito para éfe seis'
    },
    check: { n: 'Xeque', v: 1, b: 0, x: 1, t: [1, 1.5], p: [180, 90, 180], ex: 'Xeque!' },
    mate: {
      n: 'Xeque-mate',
      v: 1,
      b: 0,
      x: 1,
      t: [1, 1.25, 1.5, 2],
      p: [500, 150, 500, 150, 700],
      ex: 'Xeque-mate!'
    },
    draw: { n: 'Empate', v: 1, b: 0, x: 1, t: [1, 0.75], p: [350, 200, 350], ex: 'Empate' },
    bad: {
      n: 'Lance inválido',
      v: 1,
      b: 0,
      x: 1,
      t: [0.5, 0.5],
      p: [90, 60, 90, 60, 90],
      ex: 'Lance inválido'
    },
    ask: { n: 'Dúvida na leitura', v: 0, b: 1, x: 0, t: [0.7], p: [200], ex: 'Não entendi o lance' },
    time: {
      n: 'Pouco tempo',
      v: 1,
      b: 1,
      x: 0,
      t: [1.5, 1.5, 1.5],
      p: [100, 80, 100],
      ex: 'Trinta segundos'
    },
    tip: { n: 'Fala do mentor', v: 1, b: 0, x: 0, t: [1.2], p: [60], ex: 'Procure os xeques primeiro' },
    ok: { n: 'Acerto na lição', v: 1, b: 1, x: 0, t: [1, 1.5], p: [60], ex: 'Certo' },
    no: { n: 'Erro na lição', v: 0, b: 1, x: 0, t: [0.75], p: [120, 80, 120], ex: 'Tente de novo' },
    flag: { n: 'Tempo esgotado', v: 1, b: 0, x: 1, t: [1, 0.7, 0.5], p: [700], ex: 'Tempo esgotado' }
  };
  const KEY = 'chesslizer-sons';
  const S = {
    mute: false,
    pecas: true,
    // avisos que o usuário deixou sem o som do jogo
    fora: [],
    notes: true,
    fair: true,
    tone: 'sino',
    vol: 100,
    loud: 1,
    buzz: 1,
    voice: '',
    rate: 1.1,
    pitch: 1,
    style: 'normal',
    ev: Object.fromEntries(Object.entries(EVENTS).map(([k, e]) => [k, [e.v, e.b, e.x]]))
  };
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    const old = JSON.parse(localStorage.getItem('chesslizer-avisos'));
    if (s) {
      const ev = { ...S.ev, ...s.ev };
      Object.assign(S, s, { ev });
      if (!s.loud) {
        S.vol = 100;
        S.loud = 1;
      }
    } else if (old) {
      // aproveita as escolhas da versão 1.1
      S.notes = old.live !== false;
      if (old.voice === '0') S.ev.move[0] = 0;
      if (old.voice !== '2' && old.voice) S.ev.grade[0] = 0;
      for (const [k, id] of [['check', 'aCheck'], ['mate', 'aMate'], ['draw', 'aDraw'], ['bad', 'aBad']]) {
        const on = old[id] !== false;
        S.ev[k] = [+(on && old.aTalk !== false), 0, +(on && old.aBuzz !== false)];
      }
    }
  } catch {}

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  };

  /* Bipes feitos para alto-falante de celular: notas agudas (ele quase não toca grave), com harmônicos
     e um limitador suave, para soar bem mais alto sem estourar. */
  let ac;
  const TONES = {
    sino: {
      n: 'Sino',
      f: 1250,
      parts: [[1, 1, 0.55], [2.01, 0.6, 0.35], [2.76, 0.35, 0.22]],
      w: 'triangle',
      drive: 2.2,
      gap: 0.2
    },
    madeira: {
      n: 'Madeira',
      f: 1050,
      parts: [[1, 1, 0.13], [1.58, 0.8, 0.09], [2.4, 0.5, 0.05]],
      w: 'triangle',
      drive: 3,
      gap: 0.15
    },
    bipe: {
      n: 'Bipe eletrônico',
      f: 1800,
      parts: [[1, 1, 0.16], [1.5, 0.35, 0.16]],
      w: 'square',
      drive: 2,
      gap: 0.2
    }
  };
  const CURVE = (() => {
    const c = new Float32Array(1025);
    for (let i = 0; i < 1025; i++) c[i] = Math.tanh((i / 512 - 1) * 3);
    return c;
  })();

  function ring(ctx, kind, at) {
    const T = TONES[S.tone] || TONES.sino;
    const bus = ctx.createGain();
    const sh = ctx.createWaveShaper();
    const out = ctx.createGain();
    sh.curve = CURVE;
    bus.gain.value = T.drive / 3;
    out.gain.value = Math.pow(S.vol / 100, 1.3) * 0.98;
    bus.connect(sh).connect(out).connect(ctx.destination);
    for (const n of EVENTS[kind].t) {
      for (const [m, a, d] of T.parts) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = T.w;
        o.frequency.value = T.f * n * m;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(a * 0.8, at + 0.006);
        g.gain.setValueAtTime(a * 0.8, at + d * 0.25);
        g.gain.exponentialRampToValueAtTime(0.0001, at + d);
        o.connect(g).connect(bus);
        o.start(at);
        o.stop(at + d + 0.03);
      }
      at += T.gap;
    }
  }

  /* depois de meio minuto quieto, o áudio do aparelho descansa */
  let dorme = 0;
  let segue = 0;
  let livre = 0;
  let ultimo = '';

  function acorda() {
    ac = ac || new (root.AudioContext || root.webkitAudioContext)();
    ac.resume();
    clearTimeout(dorme);
    dorme = setTimeout(() => ac.suspend(), 30000);
    return ac;
  }

  function beep(kind) {
    try {
      acorda();
      // o som do mate já é o de acerto
      if (kind === 'ok' && ultimo === 'mate' && livre > ac.currentTime) return;
      // espera o som da peça, para os dois não se misturarem
      ring(ac, kind, Math.max(ac.currentTime + 0.02, livre));
    } catch {}
  }

  /* toca sons do jogo (batida.js); os que vêm com um lance entram depois da batida da peça */
  function bate(quais, desde) {
    try {
      const r = root.Batida.toca(acorda(), quais, S.vol, desde);
      segue = r.segue;
      livre = r.fim;
      ultimo = [].concat(quais).pop();
      return (livre - ac.currentTime) * 1000;
    } catch {
      return 0;
    }
  }

  /* o som de uma peça que andou na tela; sem lance, o de uma peça qualquer.
     fim: veja Batida.tipos. so: sem o xeque e o fim da partida, que são avisados à parte */
  function peca(m, fim, so) {
    if (S.mute || !S.pecas) return;
    const l = m ? root.Batida.tipos(m.san, m.captured, fim) : ['lance'];
    bate(l.filter(q => !DE[q] || !so && !S.fora.includes(DE[q])));
  }

  /* acontecimentos que têm som próprio no lugar do bipe */
  const DO_JOGO = {
    check: 'xeque',
    mate: 'mate',
    draw: 'empate',
    bad: 'invalido',
    time: ['tempo', 'tempo', 'tempo'],
    flag: 'mate'
  };
  const DE = { xeque: 'check', mate: 'mate', derrota: 'mate', empate: 'draw' };
  const doJogo = kind => S.pecas && kind in DO_JOGO;

  // devolve quanto falta (ms) para o som acabar
  const evento = (kind, qual) =>
    S.mute || !doJogo(kind) || S.fora.includes(kind) ? 0 : bate(qual || DO_JOGO[kind], segue);

  function buzz(kind) {
    const p = EVENTS[kind].p.map((ms, i) => i % 2 ? ms : Math.round(ms * S.buzz));
    try {
      native && native.buzz ? native.buzz([0, ...p].join(',')) : navigator.vibrate && navigator.vibrate(p);
    } catch {}
  }

  // fala que espera um som acabar; o que vier depois entra na fila, para não trocar a ordem
  let espera = 0;
  let fila = [];

  function fala(ms, text) {
    fila.push(text);
    if (espera) return;
    espera = setTimeout(
      () => {
        espera = 0;
        fila.splice(0).forEach(speak);
      },
      ms
    );
  }

  function speak(text) {
    if (espera) return void fila.push(text);
    if (native) return void native.speak(text);
    try {
      const u = new SpeechSynthesisUtterance(text);
      const v = speechSynthesis.getVoices().find(v => v.name === S.voice);
      u.lang = 'pt-BR';
      if (v) u.voice = v;
      u.rate = S.rate;
      u.pitch = S.pitch;
      speechSynthesis.speak(u);
    } catch {}
  }

  function hush() {
    clearTimeout(espera);
    espera = 0;
    fila = [];
    try { native ? native.hush() : speechSynthesis.cancel(); } catch {}
  }

  // manda a escolha de voz para o Android
  function apply() {
    save();
    if (native && native.voice) native.voice(S.voice, S.rate, S.pitch);
  }

  function voices() {
    let l = [];
    try {
      l = native
        ? native.voices ? JSON.parse(native.voices()) : []
        : speechSynthesis
          .getVoices()
          .filter(v => /^pt/i.test(v.lang))
          .map(v => ({ id: v.name, lang: v.lang, net: !v.localService }));
    } catch {}
    const n = {};
    l.sort(
      (a, b) =>
        /pt/i.test(a.lang) - /pt/i.test(b.lang) ||
        /BR/.test(b.lang) - /BR/.test(a.lang) ||
        a.net - b.net ||
        (a.id < b.id ? -1 : 1)
    );
    return l.map(v => {
      const c = /BR/i.test(v.lang) ? 'Brasil' : /PT$/i.test(v.lang) ? 'Portugal' : v.lang;
      n[c] = (n[c] || 0) + 1;
      return { id: v.id, name: `${c}, voz ${n[c]}${v.net ? ' (usa internet)' : ''}` };
    });
  }

  /* Ponto único por onde passa todo aviso do app.
     only: 'v', 'b' ou 'x', para testar uma saída só. o.semBipe: outro som já avisou. o.som: som do jogo no lugar do comum */
  function notify(kind, text, only, o = {}) {
    if (S.mute && !only) return;
    const [v, b, x] = only ? [only === 'v', only === 'b', only === 'x'] : S.ev[kind];
    let falta = 0;
    if (doJogo(kind)) {
      if (!only || b) falta = evento(kind, o.som);
    } else if (b && !o.semBipe) beep(kind);
    if (x) buzz(kind);
    if (!v || !text) return;
    falta ? fala(Math.min(700, falta), text) : speak(text);
  }

  /* ---------- texto falado ---------- */
  const NUM = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito'];
  const LET = { a: 'á', b: 'bê', c: 'cê', d: 'dê', e: 'é', f: 'éfe', g: 'gê', h: 'agá' };
  const P = { p: 'peão', n: 'cavalo', b: 'bispo', r: 'torre', q: 'dama', k: 'rei' };
  const fan = () => S.style === 'fantasia';
  const pc = k => fan() && k === 'n' ? 'dragão' : P[k];
  const cap = m => (fan() ? m.piece === 'n' ? 'devora ' : 'derrota ' : 'captura ') + pc(m.captured);
  const at = q => LET[q[0]] + ' ' + NUM[q[1]];

  function words(m) {
    let t = m.san.startsWith('O-O-O') ? 'roque grande'
      : m.san.startsWith('O-O') ? 'roque pequeno'
      : `${pc(m.piece)} ${m.captured ? cap(m) + ' em ' : ''}${at(m.to)}`;
    return t + (m.promotion ? ', vira ' + P[m.promotion] : '');
  }

  // lance do bot: sempre de onde para onde, porque é você quem vai mexer a peça
  function route(m) {
    const r = m.from[1];
    if (m.san.startsWith('O-O')) {
      const g = m.san.startsWith('O-O-O');
      return `roque ${g ? 'grande' : 'pequeno'}: rei, de ${at(m.from)} para ${at(m.to)}, e torre, de ${at((g ? 'a' : 'h') + r)} para ${at((g ? 'd' : 'f') + r)}`;
    }
    return `${pc(m.piece)}, de ${at(m.from)} para ${at(m.to)}${m.captured ? ', ' + cap(m) : ''}${m.promotion ? ', e vira ' + P[m.promotion] : ''}`;
  }

  const api = {
    S,
    EVENTS,
    TONES,
    native,
    notify,
    bate,
    peca,
    evento,
    doJogo,
    ring,
    speak,
    hush,
    apply,
    save,
    voices,
    words,
    route,
    at,
    PN: P,
    fan
  };
  root.Sound = api;
  if (native && native.voice) native.voice(S.voice, S.rate, S.pitch);
})(self);
