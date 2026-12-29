/* ---------- vídeos da partida ---------- */
const gravar = {
  on: true,
  fim: null,
  info: null,
  async olha() {
    gravar.info = (keep || velha) && !fromVideo && gid ? await Filme.Rec.tem(gid) : null;
    $('film').hidden = !moves.length || !Filme.pode;
  },
  async lista() {
    const l = await Filme.Rec.todas().catch(() => []);
    const mb = l.reduce((a, x) => a + x.bytes, 0) / 1e6;
    $('gvL').hidden = !l.length;
    $('gvT').textContent = l.length
      ? `${l.length === 1 ? 'Uma gravação guardada' : l.length + ' gravações guardadas'}, ${mb < 1 ? 'menos de 1' : Math.round(mb)} MB`
      : '';
  },
  dados: () => gravar.estado()
};
{
  try {
    const v = JSON.parse(localStorage.getItem('chesslizer-gravar'));
    if (v === false) gravar.on = false;
  } catch {}
  $('gvBox').hidden = !Filme.pode;
  $('sRec').checked = gravar.on;
  $('sRec').onchange = e => {
    gravar.on = e.target.checked;
    try { localStorage.setItem('chesslizer-gravar', JSON.stringify(gravar.on)); } catch {}
    if (!gravar.on) Filme.Rec.end();
  };
  $('gvD').onclick = async () => {
    for (const x of await Filme.Rec.todas().catch(() => [])) await Filme.Rec.apaga(x.id);
    gravar.info = null;
    gravar.lista();
  };
  const arte = {
    pecas: PIECES,
    tabuleiro: getComputedStyle($('lb')).backgroundImage.replace(/^url\(["']?|["']?\)$/g, ''),
    marca: $('logo').querySelector('svg').outerHTML
  };

  const b64 = b => new Promise((ok, no) => {
      const r = new FileReader();
      r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
      r.onerror = no;
      r.readAsDataURL(b);
    });

  async function salva(blob, nome, anda) {
    // no Android vai para a galeria, em pedaços, para não encher a memória
    if (native && native.fileOpen) {
      const a = native.fileOpen(nome, 'video/mp4');
      if (a !== 'ok') {
        return {
          x: a === 'permissao'
            ? 'Libere o armazenamento e toque em salvar de novo.'
            : 'Não consegui criar o arquivo na galeria.'
        };
      }
      const k = 393216;
      for (let i = 0; i < blob.size; i += k) {
        if (!native.fileWrite(await b64(blob.slice(i, i + k)))) {
          native.fileClose(false);
          return { x: 'Não coube no celular. Libere espaço e tente de novo.' };
        }
        anda && anda(Math.min(1, (i + k) / blob.size));
      }
      return native.fileClose(true)
        ? { ok: true, x: 'Vídeo salvo na galeria, no álbum Chesslizer.' }
        : { x: 'Não consegui terminar o arquivo.' };
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = nome;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    return { x: 'Vídeo salvo nos downloads.' };
  }

  const tela = Filme.painel(
    $('fmP'),
    {
      arte,
      partida: () => gravar.dados(),
      gira: () => flipR,
      comSom: () => SD.S.pecas && !SD.S.mute,
      bate: SD.bate,
      camera: async () => gravar.info,
      filme: sp => Filme.Rec.filme(gid, sp),
      salva,
      envia: native && native.fileShare ? () => native.fileShare() : null,
      onde: native ? 'na galeria' : 'o vídeo',
      semCamera: 'Esta partida não tem gravação da câmera. Para gravar as próximas, deixe a opção ligada nos Ajustes.'
    }
  );
  $('film').onclick = () => {
    $('filme').showModal();
    $('filme').scrollTop = 0;
    tela.abre();
  };
  $('fmX').onclick = () => $('filme').close();
  $('filme').addEventListener('close', () => tela.fecha());
}
const gro = new ResizeObserver(() => view === 'review' && graph());
gro.observe($('graph'));
Learn.init({
  mede: l => avalia(l, 1500),
  BRASA,
  tab,
  view: () => view,
  board,
  PIECES,
  pic: k => PCSS[k].replace(/"/g, "'"),
  show,
  grab,
  msg,
  wake,
  loop,
  camOff,
  gone,
  refind,
  lock: () => {
    editing = false;
    overlay();
  },
  unlock: () => {
    editing = true;
    overlay();
    find();
  },
  train: b => begin(false, b),
  cam: {
    tr,
    get on() { return camOn; },
    get corners() { return corners; },
    set corners(c) {
      corners = c;
      tr.corners = c;
      overlay();
    }
  }
});
Pos.init({
  show,
  board,
  grab,
  msg,
  radio,
  pic: k => PCSS[k],
  cam: {
    get on() { return camOn; },
    get corners() { return corners; },
    set corners(c) {
      corners = c;
      overlay();
    }
  },
  analisa: f => umaVez(f, 1500),
  lock: () => {
    editing = false;
    overlay();
  },
  play: (fen, seen) => {
    begin.said = seen;
    begin(false, null, fen);
  }
});
show('setup');
