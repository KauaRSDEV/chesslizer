/* ---------- vídeos ---------- */
const FITA = { v: 0, vem: null };

const traz = (sp, anda) => new Promise((ok, no) => {
    // a gravação mora no celular e vem em pedaços
    const v = ++FITA.v;
    const P = [];
    let N = 0;
    let ult = Date.now();
    let pedi = 0;
    let topo = {};

    const pede = () => {
      while (pedi < (N || 1) && pedi - P.filter(Boolean).length < 3) faz('video', { v, i: pedi++, sp });
    };

    const fim = (f, x) => {
      clearInterval(t);
      if (FITA.v === v) FITA.vem = null;
      f(x);
    };

    const t = setInterval(
      () => {
        if (FITA.v !== v) {
          fim(ok, null);
        } else if (!on || Date.now() - ult > 25000) fim(no, Error('parou'));
      },
      500
    );
    FITA.vem = m => {
      if (m.v !== v) return;
      if (m.i < 0) return fim(ok, null);
      ult = Date.now();
      N = m.n;
      if (m.i === 0) topo = { marcas: m.marcas, dur: m.dur };
      P[m.i] = Uint8Array.from(atob(m.x), c => c.charCodeAt(0));
      const k = P.filter(Boolean).length;
      anda(k / N);
      if (k === N) return fim(ok, { ...topo, blob: new Blob(P, { type: 'video/mp4' }) });
      pede();
    };
    pede();
  });

const cinema = Filme.painel($('fmP'), {
  arte: { pecas: PIECES, tabuleiro: TABULEIRO, marca: MARCA },
  partida: () => jogoR().d,
  gira: () => giraR,
  comSom,
  bate,
  camera: async () => on && E.tela.rec,
  filme: traz,
  salva: async (b, n) => {
    baixa(n, b);
    return { ok: true, x: 'Vídeo salvo em Downloads.' };
  },
  onde: 'neste computador',
  get semCamera() {
    return on && E.tela.view === 'review' ? 'Esta partida não tem gravação da câmera.'
      : fonte === 'aqui' && celOn
        ? 'A gravação da câmera fica no celular. Escolha Celular, no alto da janela, e abra esta partida para trazer o vídeo.'
      : 'A gravação da câmera fica no celular. Conecte e abra a revisão da partida nele para trazer o vídeo.';
  }
});
$('film').onclick = () => {
  if (!jogoR()) return;
  $('filme').showModal();
  cinema.abre();
};
$('fmX').onclick = () => $('filme').close();
$('filme').addEventListener('close', () => {
  FITA.v++;
  cinema.fecha();
});
if (!Filme.pode) $('film').hidden = true;
