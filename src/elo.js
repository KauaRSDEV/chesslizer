/* Elo com o computador. O mesmo código roda no celular e no núcleo do computador (pcapp/shell/ponte.js), que é este app sem a câmera;
   lá, quem lê as mensagens é a janela em volta. No celular, ele manda em tudo: aqui ele só conta o que está acontecendo, manda a imagem da câmera
   e obedece aos botões apertados do outro lado. */
(function (root) {
  const N = root.Android && root.Android.linkSend ? root.Android : null;
  const $ = id => document.getElementById(id);
  const KEY = 'chesslizer-elo';
  let K = null;
  let n = 0;
  let PC = !!root.NUCLEO;
  let last = {};
  let soon = 0;
  let tick = 0;
  let shot = 0;
  let late = 0;
  const S = { on: false };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}

  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {}
  };

  const PIC = { leve: [480, 0.5, 200], normal: [720, 0.6, 120], alta: [960, 0.72, 90], nao: null };
  let pic = 'normal';
  const cv = document.createElement('canvas');
  const cx = cv.getContext('2d');

  const info = () => {
    try { return JSON.parse(N.linkInfo()); } catch { return {}; }
  };

  const send = o => N.linkSend(JSON.stringify(o));

  /* ---------- tela dos ajustes ---------- */
  function draw() {
    if (!$('elo')) return;
    $('elo').hidden = !N;
    if (!N) return;
    const i = info();
    $('eOn').checked = !!i.on;
    $('eBox').hidden = !i.on;
    $('eOff').hidden = !!i.on;
    if (!i.on) return;
    $('eCode').textContent = (i.code || '').replace(/(...)/, '$1 ');
    $('eN').textContent = i.n
      ? (i.n === 1 ? 'Computador conectado' : `${i.n} computadores conectados`) +
      (motor ? '. A análise está rodando nele, com o Stockfish completo.' : '')
      : 'Esperando o computador';
    $('eIp').textContent = i.ips && i.ips.length ? i.ips.join(' ou ') : '';
    $('eNo').hidden = !!(i.ips && i.ips.length);
    $('eHave').hidden = !(i.ips && i.ips.length);
    $('eWeb').textContent = i.ips && i.ips[0] ? `http://${i.ips[0]}:${i.port}` : '';
    $('eF').hidden = !i.known;
  }

  function turn(on) {
    const ok = N.link(on);
    S.on = on && ok;
    save();
    if (on && !ok) {
      $('eMsg').hidden = false;
      $('eMsg').textContent = 'Não consegui abrir a conexão. Feche e abra o app e tente de novo.';
    } else {
      $('eMsg').hidden = true;
    }
    if (!on) {
      n = 0;
      setMotor(null);
      loop();
    }
    if (on && N.awake) N.awake(true);
    draw();
  }

  /* ---------- a tela do celular, para usar pelo notebook ----------
     Vai a árvore da página, não a imagem: cada nó leva um número, e o notebook devolve o número do que foi clicado. */
  const ids = new WeakMap();
  const vistos = {};
  const SKIP = /^(SCRIPT|STYLE|VIDEO|CANVAS)$/;
  let nid = 0;
  let cfg = false;
  let pics = null;
  let memo = new Map();
  const TROCAS = [
    [/celular/g, 'computador'],
    [/\b([Tt])oque\b/g, (_, t) => t === 'T' ? 'Clique' : 'clique'],
    [/\btocar\b/g, 'clicar'],
    [/\btocou\b/g, 'clicou'],
    [/\btoca\b/g, 'clica']
  ];
  // os textos do app falam do aparelho em que ele roda
  const fala = t => PC ? TROCAS.reduce((x, [de, para]) => x.replace(de, para), t) : t;

  function look(v) {
    // os desenhos das peças e do Brasa o notebook já tem: vai só o nome
    if (!v.includes('data:')) return v;
    let r = memo.get(v);
    if (r === undefined) {
      r = v;
      if (!pics) {
        pics = K.pics().map(([k, u]) => [k, u.slice(u.indexOf('data:'), u.lastIndexOf(')') - 1)]);
      }
      for (const [k, u] of pics) {
        if (r.includes(u)) {
          r = r.split(u).join(k);
          break;
        }
      }
      if (memo.size > 300) memo.clear();
      memo.set(v, r);
    }
    return r;
  }

  function read(el, M) {
    if (el.nodeType === 3) {
      if (!el.data.trim()) return el.data ? ' ' : null;
      return el.parentNode.closest('[data-fiel]') ? el.data : fala(el.data);
    }
    if (
      el.nodeType !== 1 ||
      el.hidden ||
      SKIP.test(el.tagName) ||
      (el.dataset && (el.dataset.cel !== undefined || (PC && el.dataset.mesa !== undefined))) ||
      el.type === 'file' ||
      el.classList.contains('gho')
    ) {
      return null;
    }
    let i = ids.get(el);
    if (!i) ids.set(el, i = ++nid);
    M.set(i, el);
    const a = {};
    for (const { name: k, value: v } of el.attributes) {
      if (!k.startsWith('on')) {
        a[k] = k === 'style' ? look(v) : k === 'class' ? v.replace(/\b(hid|in|indo|alvo)\b/g, '').trim() : v;
      }
    }
    if (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA') {
      if (el.type === 'checkbox' || el.type === 'radio') {
        a.checked = el.checked;
      } else {
        a.value = el.value;
      }
    }
    if (PC && el.dataset && el.dataset.pc) return [i, el.tagName.toLowerCase(), a, [el.dataset.pc]];
    const c = [];
    for (const n of el.childNodes) {
      const r = read(n, M);
      if (r !== null) c.push(r);
    }
    return [i, el.tagName.toLowerCase(), a, c];
  }

  function mirror(q) {
    const r = K.tela()[q];
    if (!r || (q === 'cfg' && !cfg)) {
      vistos[q] = null;
      return { v: '' };
    }
    const M = new Map();
    const d = { v: r[0], t: read(r[1], M), h: r[2] ? read(r[2], M) : null, c: r[3] };
    vistos[q] = M;
    return d;
  }

  function press(m) {
    // um clique ou um valor novo, vindo da cópia da tela
    const el = vistos[m.q] && vistos[m.q].get(m.u);
    if (!el || !el.isConnected || el.disabled || el.closest('[hidden]')) return;
    if (m.e === 'clique') return void el.click();
    if (el.type === 'checkbox' || el.type === 'radio') {
      if (el.checked !== !!m.v) el.click();
      return;
    }
    if (!/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) return;
    el.value = String(m.v).slice(0, 60000);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    if (m.fim) el.dispatchEvent(new Event('change', { bubbles: true }));
  }

  let vem = null;

  function bring(m) {
    // cópia do progresso guardada no notebook, em pedaços
    if (m.i === 0) vem = [];
    if (!vem || m.i !== vem.length || m.n > 200) {
      vem = null;
      return 'A cópia chegou pela metade. Tente de novo.';
    }
    vem.push(String(m.x));
    if (vem.length < m.n) return;
    const t = vem.join('');
    vem = null;
    try { root.Save.restore(t); } catch { return 'Esse arquivo não é uma cópia do Chesslizer.'; }
    setTimeout(() => location.reload(), 900);
    return 'Progresso restaurado. O celular está reabrindo o app.';
  }

  /* ---------- Stockfish do notebook ----------
     Quem usa vê um Worker comum: manda e recebe texto UCI. Só que a conta roda no computador. */
  let motor = null, sid = 0;
  const fila = new Map();

  function worker() {
    const id = ++sid;
    const m = motor;
    const w = {
      onmessage: null,
      onerror: null,
      postMessage(x) { send({ t: 'sf', m, id, x }); },
      terminate() {
        if (fila.delete(id) && n) send({ t: 'sf', m, id, x: null });
      }
    };
    fila.set(id, w);
    return w;
  }

  function setMotor(m) {
    if (m === motor) return;
    motor = m;
    const l = [...fila.values()];
    fila.clear();
    K.motor();
    for (const w of l) {
      if (w.onerror) w.onerror(new Error('o notebook saiu'));
    }
    draw();
  }

  function uci(m) {
    const w = fila.get(m.id);
    if (!w || !w.onmessage || m.m !== motor || !Array.isArray(m.x)) return;
    for (const l of m.x) w.onmessage({ data: String(l) });
  }

  /* ---------- a gravação da câmera vai em pedaços, um por pedido ---------- */
  let fita = null;
  const PED = 196608;

  async function leva(m) {
    if (!fita || fita.sp !== !!m.sp || m.i === 0) {
      const f = await K.filme(!!m.sp).catch(() => null);
      fita = f ? { ...f, sp: !!m.sp } : null;
    }
    if (!fita) return send({ t: 'video', v: m.v, i: -1 });
    const b = fita.blob;
    const n = Math.ceil(b.size / PED);
    const i = m.i | 0;
    const r = new FileReader();
    r.onload = () => {
      send(
        {
          t: 'video',
          v: m.v,
          i,
          n,
          x: r.result.slice(r.result.indexOf(',') + 1),
          ...(i ? {} : { marcas: fita.marcas, dur: fita.dur })
        }
      );
      if (i === n - 1) fita = null;
    };
    r.onerror = () => send({ t: 'video', v: m.v, i: -1 });
    r.readAsDataURL(b.slice(i * PED, i * PED + PED));
  }

  /* ---------- a troca do progresso ----------
     O computador pede os dados às duas pontas e entrega a cada uma os da outra; cada ponta junta por conta própria (junta.js).
     Quando algo muda aqui, só avisa, e ele repete a volta. */
  let dito = '', junto = null, avisa = 0;
  const copia = () => JSON.stringify(K.dados());

  function muda() {
    root.Nuvem.muda();
    if (!K || (!n && !PC)) return;
    clearTimeout(avisa);
    avisa = setTimeout(
      () => {
        const j = copia();
        if (j !== dito) {
          dito = j;
          send({ t: 'mudou' });
        }
      },
      900
    );
  }

  function troca(m) {
    if (m.x === undefined) {
      dito = copia();
      return void send({ t: 'sinc', x: dito });
    }
    if (m.i === 0) junto = [];
    if (!junto || m.i !== junto.length || m.n > 1200) {
      junto = null;
      return;
    }
    junto.push(String(m.x));
    if (junto.length < m.n) return;
    const t = junto.join('');
    junto = null;
    let v;
    try { v = JSON.parse(t); } catch { return; }
    const novo = copia() !== dito;
    K.recebe(v);
    dito = copia();
    if (novo) {
      dito = '';
      muda();
    }
    send({ t: 'junto' });
  }

  /* ---------- o que vai para o notebook ---------- */
  function state(tela) {
    for (const [k, f] of [
      ...(tela ? [] : Object.entries(K.state)),
      ['area', () => mirror('area')],
      ['cfg', () => mirror('cfg')]
    ]) {
      let d;
      try {
        d = f();
      } catch (e) {
        console.error(k, e);
        continue;
      }
      if (PC && d.stat) d.stat = fala(d.stat);
      const j = JSON.stringify(d.k !== undefined ? d.k : d);
      if (last[k] === j) continue;
      last[k] = j;
      send({ t: 'estado', q: k, d });
    }
  }

  function photo() {
    const p = PIC[pic];
    const v = K.video();
    if (!p || !v || !v.videoWidth || v.readyState < 2) return;
    if (late > 0 && Math.random() < 0.5) {
      late = 0;
      return;
    }
    const k = Math.min(1, p[0] / Math.max(v.videoWidth, v.videoHeight));
    const w = Math.round(v.videoWidth * k);
    const h = Math.round(v.videoHeight * k);
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
    cx.drawImage(v, 0, 0, w, h);
    const d = cv.toDataURL('image/jpeg', p[1]);
    late = N.linkFrame(d.slice(d.indexOf(',') + 1));
  }

  function loop() {
    clearInterval(tick);
    clearInterval(shot);
    tick = shot = 0;
    if (!n) return;
    last = {};
    tick = setInterval(() => state(), 180);
    shot = PIC[pic]
      ? setInterval(
        () => {
          try { photo(); } catch (e) { console.error(e); }
        },
        PIC[pic][2]
      )
      : 0;
    state();
  }

  root.__elo = (type, data) => {
    if (type === 'notebooks') {
      const was = n;
      n = +data;
      if (n < was) setMotor(null);
      if (n) send({ t: 'motor' });
      if (n && N.awake) N.awake(true);
      loop();
      draw();
      if (n > was) K.hello();
      return;
    }
    if (type === 'codigo') return draw();
    if (type === 'msg') {
      let m;
      try { m = JSON.parse(data); } catch { return; }
      if (m.t !== 'faz') return;
      if (m.c === 'sinc') return troca(m);
      if (m.c === 'chave') {
        // só o núcleo entrega a chave da nuvem, e só para a janela em volta dele
        if (PC) send({ t: 'chave', x: root.Nuvem.chave });
        return;
      }
      if (m.c === 'nuvem') return void root.Nuvem.entra(m.x);
      if (m.c === 'sf') return uci(m);
      if (m.c === 'video') return void leva(m);
      if (m.c === 'motor') {
        if (m.on) {
          setMotor(String(m.m));
        } else if (m.m === motor) setMotor(null);
        return;
      }
      if (m.c === 'imagem') {
        if (m.v in PIC) {
          pic = m.v;
          loop();
        }
        return;
      }
      if (m.c === 'tudo') {
        last = {};
        return state();
      }
      if (m.c === 'olha') {
        const c = m.v === 'cfg';
        if (c && !cfg) K.prep();
        cfg = c;
        return state();
      }
      if (m.c === 'copia') return send({ t: 'copia', x: root.Save.backup() });
      try {
        const r = m.c === 'mexe' ? press(m) : m.c === 'restaura' ? bring(m) : K.run(m);
        if (r) send({ t: 'aviso', x: fala(r) });
      } catch (e) {
        console.error(e);
        send({ t: 'aviso', x: fala('O celular não conseguiu fazer isso agora.') });
      }
      setTimeout(() => n && state(), 20);
    }
  };

  function init(core) {
    K = core;
    root.Save.muda = muda;
    if (!N) return draw();
    $('eOn').onchange = e => turn(e.target.checked);
    $('eF').onclick = () => {
      N.linkForget();
      draw();
    };
    if (S.on) {
      turn(true);
      const k = +info().n || 0;
      if (k) root.__elo('notebooks', k);
    }
    draw();
    const o = new MutationObserver(() => {
      if (n && !soon) {
        soon = setTimeout(
          () => {
            soon = 0;
            n && state(true);
          },
          25
        );
      }
    });
    for (const i of ['learn', 'puz', 'lesson']) {
      o.observe(
        $(i),
        {
          subtree: true,
          childList: true,
          characterData: true,
          attributes: true,
          attributeFilter: ['class', 'hidden', 'disabled']
        }
      );
    }
  }

  root.Elo = {
    init,
    draw,
    worker,
    muda,
    passa: () => n && setTimeout(() => n && state(), 20),
    link: u => send({ t: 'link', x: u }),
    lost: () => {
      setMotor(null);
      setTimeout(() => n && !motor && send({ t: 'motor' }), 60000);
    },
    get motor() { return motor; },
    get n() { return n; },
    get ok() { return !!N; }
  };
})(self);
