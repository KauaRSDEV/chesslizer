/* Chesslizer no computador. A janela conversa com um de dois lados, pela mesma linguagem (src/elo.js):
     'aqui'  o núcleo, que é o app do celular rodando neste computador sem a câmera;
     'cel'   o celular, pelo Wi-Fi, com a câmera dele.
   Com os dois ligados, o progresso é trocado entre eles. Aberta pelo navegador, sem o aplicativo, só existe o lado do celular. */
const $ = id => document.getElementById(id);
const R = Review;
const C = R.CLASSES;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const qs = (s, e = document) => [...e.querySelectorAll(s)];
const mem = {
  get(k, d) {
    try { return JSON.parse(localStorage.getItem('mesa-' + k)) ?? d; } catch { return d; }
  },
  set(k, v) {
    try { localStorage.setItem('mesa-' + k, JSON.stringify(v)); } catch {}
  }
};
const PIC = Object.fromEntries(Object.entries(PIECES).map(
  ([k, v]) => [k, `url("data:image/svg+xml,${encodeURIComponent(v)}")`]
));
{
  const st = document.createElement('style');
  st.textContent = Object.entries(PIC).map(([k, v]) => `.p-${k}{background-image:${v}!important}`).join('');
  document.head.append(st);
}
const vazio = () => ({
  tela: {},
  partida: null,
  vivo: {},
  progresso: null,
  ajustes: null,
  montagem: {},
  partidas: null,
  area: null,
  cfg: null
});
const lados = { aqui: vazio(), cel: vazio() };
const temNuc = !!(window.Mesa && Mesa.nucleo);
let fonte = temNuc ? 'aqui' : 'cel';
let E = lados[fonte];
let nucOn = false;
let celOn = false;
let aba = 'partida';
let on = false;
let sel = null;
let gira = false;
let giraR = false;
let idx = 0;
const ver = Object.assign({ lances: true, notas: true, dicas: true, grade: false }, mem.get('ver', {}));
let limpo = false, verRev = false;

const toque = (t, ms = 4200) => {
  $('toque').textContent = t;
  $('toque').hidden = !t;
  clearTimeout(toque.t);
  toque.t = setTimeout(() => $('toque').hidden = true, ms);
};

const quando = t =>
  new Date(t).toLocaleString(
    'pt-BR',
    { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }
  );

/* ---------- a tela do celular aqui ---------- */
const tela = Espelho($('tela'), 'area', o => faz(o.c, o));
const telaCfg = Espelho(
  $('telaCfg'),
  'cfg',
  o => faz(o.c, o),
  b => {
    if (b.id === 'bkS') {
      faz('copia');
      return true;
    }
    if (b.id === 'bkL') {
      $('copia').click();
      return true;
    }
  }
);
const VIVAS = ['partida', 'aprender', 'puzzles', 'historico'];
const abaDe = t =>
  t.view === 'learn' ? 'aprender'
    : t.view === 'puz' ? 'puzzles'
    : t.view === 'hist' ? 'historico'
    : t.view === 'lesson' ? (t.de === 'learn' || t.de === 'review' ? 'aprender' : 'puzzles')
    : 'partida';

function pergunta(h, x, f) {
  $('ceT').textContent = h;
  $('ceX').textContent = x;
  $('ceS').onclick = () => {
    $('certeza').close();
    f();
  };
  $('certeza').showModal();
}

$('ceN').onclick = () => $('certeza').close();

function vaiPara(v, inicio) {
  // troca a aba daqui e a tela do celular junto
  const alvo = { partida: 'setup', aprender: 'learn', puzzles: 'puz', historico: 'hist' }[v];
  const t = E.tela;
  if (!on || !alvo || (inicio ? t.view === 'setup' : abaDe(t) === v)) {
    aba = v;
    return pinta();
  }

  const sai = () => {
    aba = v;
    faz('area', { v: alvo, sair: true });
    pinta();
  };

  if (t.view === 'play' && E.partida && E.partida.lances.length && !E.partida.fim) {
    return pergunta(
      'Sair da partida?',
      'Ela fica guardada. Para voltar, abra Jogar e escolha Continuar a última partida.',
      sai
    );
  }
  if (t.view === 'lesson' && t.meio) {
    return pergunta(
      t.de === 'learn' ? 'Sair da lição?' : 'Sair do treino?',
      t.de === 'learn'
        ? 'Se você sair agora, ela recomeça do primeiro passo.'
        : 'Se você sair agora, ele recomeça do primeiro puzzle.',
      sai
    );
  }
  sai();
}

$('logo').onclick = () => {
  if (limpo) poeLimpo(false);
  vaiPara('partida', true);
};
$('copia').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  const x = await f.text();
  const k = 12000;
  const n = Math.ceil(x.length / k);
  if (n > 200 || !/"app":\s*"chesslizer"/.test(x)) {
    return toque('Esse arquivo não é uma cópia do Chesslizer.');
  }
  for (let i = 0; i < n; i++) faz('restaura', { i, n, x: x.slice(i * k, i * k + k) });
};

const baixa = (nome, x, tipo) => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(x instanceof Blob ? x : new Blob([x], { type: tipo }));
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};

if (window.Mesa && Mesa.baixou) {
  Mesa.baixou(
    d => toque(d.ok ? `Salvo na pasta ${d.pasta}: ${d.nome}` : 'Não consegui salvar o arquivo.', 6500)
  );
}

const salvo = t => {
  if (!(window.Mesa && Mesa.baixou)) toque(t);
};
