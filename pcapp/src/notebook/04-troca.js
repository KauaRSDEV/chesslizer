/* ---------- a troca do progresso ----------
   Pede a cópia dos dois lados e entrega a cada um a do outro. Quem junta é cada lado, em src/junta.js. */
const TROCA = { indo: false, denovo: false, em: 0, d: {}, falta: 0, diz: false };

function sincroniza(diz) {
  if (!temNuc || !nucOn || !celOn) return;
  if (diz) TROCA.diz = true;
  if (TROCA.indo) {
    TROCA.denovo = true;
    return;
  }
  Object.assign(TROCA, { indo: true, denovo: false, d: {}, falta: 2 });
  clearTimeout(TROCA.t);
  TROCA.t = setTimeout(
    () => {
      if (!TROCA.indo) return;
      TROCA.indo = false;
      TROCA.velho = !TROCA.d.cel;
      if (TROCA.velho && TROCA.diz) {
        toque('Para trocar o progresso, atualize o Chesslizer do celular.', 6500);
      }
      TROCA.diz = false;
      pinta();
    },
    8000
  );
  aoCel({ t: 'faz', c: 'sinc' });
  aoNuc({ t: 'faz', c: 'sinc' });
}

function chegouDado(de, x) {
  if (!TROCA.indo) return;
  TROCA.d[de] = String(x);
  if (!TROCA.d.aqui || !TROCA.d.cel) return;

  const leva = (f, t) => {
    const k = 12000;
    const n = Math.ceil(t.length / k);
    for (let i = 0; i < n; i++) f({ t: 'faz', c: 'sinc', i, n, x: t.slice(i * k, i * k + k) });
  };

  leva(aoCel, TROCA.d.aqui);
  leva(aoNuc, TROCA.d.cel);
}

function juntou() {
  if (!TROCA.indo || --TROCA.falta) return;
  clearTimeout(TROCA.t);
  TROCA.indo = TROCA.velho = false;
  TROCA.em = Date.now();
  if (TROCA.diz) {
    TROCA.diz = false;
    if (fonte === 'aqui') toque('Celular conectado. As partidas e o progresso estão em dia nos dois.');
  }
  if (TROCA.denovo) sincroniza();
  pinta();
}

setInterval(
  () => {
    if (!celOn) return;
    aoCel({ t: 'vivo' });
    if (Date.now() - NET.ouvi > 13000 && NET.ws) NET.ws.close();
  },
  4000
);
const vistos = new Map();

function achou(c) {
  vistos.set(c.ip, { ...c, em: Date.now() });
  if (NET.cel && NET.cel.token && !celOn && c.nome === NET.cel.nome && c.ip !== NET.cel.ip) {
    NET.cel.ip = c.ip;
    liga(c.ip, c.porta, c.nome);
  } else if (
    NET.quer && !celOn && !NET.ws && NET.foi > 5 && NET.cel && NET.cel.token && c.ip === NET.cel.ip
  ) {
    NET.foi = 0;
    liga(c.ip, c.porta, c.nome);
  }
  lista();
}

function lista() {
  const l = [...vistos.values()].filter(c => Date.now() - c.em < 9000);
  const k = l.map(c => c.ip + c.nome).join();
  if (lista.k === k && $('achados').innerHTML) return;
  lista.k = k;
  $('achados').innerHTML = l.length
    ? l.map(
      c => `<button data-ip="${esc(c.ip)}" data-p="${+c.porta || 47800}"><b>${esc(c.nome)}</b><span>${esc(c.ip)}</span></button>`
    ).join('')
    : window.Mesa ? '<p class="fraco">Procurando celulares nesta rede…</p>'
    : '';
}

if (window.Mesa) {
  Mesa.achados(achou);
  setInterval(lista, 2000);
}
$('achados').onclick = e => {
  const b = e.target.closest('[data-ip]');
  if (b) {
    aviso('Conectando…');
    liga(b.dataset.ip, +b.dataset.p);
  }
};
$('fIp').onsubmit = e => {
  e.preventDefault();
  const v = $('ip').value.trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  const [h, p] = v.split(':');
  if (!/^[\w.-]+$/.test(h || '')) {
    return aviso('Digite o endereço que aparece nos Ajustes do celular, como 192.168.0.12.');
  }
  aviso('Conectando…');
  liga(h, +p || 47800);
};
$('fCod').onsubmit = e => {
  e.preventDefault();
  const c = $('cod').value.replace(/\D/g, '');
  if (c.length !== 6) return aviso('O código tem 6 números.');
  aoCel({ t: 'entrar', codigo: c });
};
$('codX').onclick = () => {
  NET.quer = false;
  $('fCod').hidden = true;
  $('fIp').hidden = $('achados').hidden = false;
  aviso('');
  if (NET.ws) NET.ws.close();
};
$('lig').onclick = () => {
  aba = celOn || nuvem().on ? 'celular' : 'ligar';
  pinta();
};
$('area').addEventListener('keydown', e => {
  const g = tela.acha('#lsGo');
  const f = tela.raiz.activeElement;
  if (e.key === 'Enter' && g && !(f && !f.dataset.s)) {
    e.preventDefault();
    g.click();
  }
});
