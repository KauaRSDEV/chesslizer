/* Progresso guardado em dois lugares: no armazenamento da página e num arquivo do próprio app.
   Roda antes de tudo, para devolver o que faltar. */
(function (root) {
  /* quem é este aparelho: as parcelas de pontos dependem disso (junta.js). Fora da cópia, porque não é progresso */
  const APARELHO = 'aparelho';
  let id = '';
  const nat = root.Android && root.Android.store ? root.Android : null;
  const MINE = /^(chesslizer-|xadrez-mesa)/;
  const T = 'chesslizer-hora';
  const TROCA = /^chesslizer-(mentor|puzzles|partidas|apagadas)$/;

  const all = () => {
    const d = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (MINE.test(k)) d[k] = localStorage.getItem(k);
    }
    return d;
  };

  const put = Storage.prototype.setItem;
  let timer = 0;

  function apply(d) {
    for (const [k, v] of Object.entries(d)) {
      if (MINE.test(k) && typeof v === 'string') put.call(localStorage, k, v);
    }
  }

  const poeId = v => {
    id = v;
    try { put.call(localStorage, APARELHO, v); } catch {}
  };

  function flush() {
    clearTimeout(timer);
    timer = 0;
    if (!nat) return;
    try { nat.store(JSON.stringify({ app: 'chesslizer', de: id, d: all() })); } catch {}
  }

  try { id = localStorage.getItem(APARELHO) || ''; } catch {}
  try {
    // vale a cópia mais recente
    const s = nat && nat.stored();
    const o = s ? JSON.parse(s) : null;
    if (o && o.d && (+o.d[T] || 1) > (+localStorage.getItem(T) || 0)) {
      apply(o.d);
      if (o.de) poeId(o.de);
    }
  } catch (e) {
    console.warn('cópia ilegível', e.message);
  }
  if (!id) poeId(Date.now().toString(36) + Math.random().toString(36).slice(2, 7));
  try {
    Storage.prototype.setItem = function (k, v) {
      put.call(this, k, v);
      if (this === localStorage && MINE.test(k) && k !== T) {
        put.call(this, T, String(Date.now()));
        if (!timer) timer = setTimeout(flush, 400);
        if (root.Save.muda && TROCA.test(k)) root.Save.muda();
      }
    };
    addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => document.hidden && flush());
    if (!localStorage.getItem(T) && Object.keys(all()).length) {
      put.call(localStorage, T, String(Date.now()));
    }
    if (nat && !nat.stored()) flush();
  } catch {}

  function backup() {
    return JSON.stringify({ app: 'chesslizer', quando: new Date().toISOString(), de: id, d: all() });
  }

  function restore(text) {
    const o = JSON.parse(text);
    if (!o || o.app !== 'chesslizer' || !o.d || !Object.keys(o.d).some(k => MINE.test(k))) {
      throw Error('outro arquivo');
    }
    const M = 'chesslizer-mentor';
    if (o.de && o.de !== id && o.d[M]) {
      o.d[M] = JSON.stringify(root.Junta.adota(JSON.parse(o.d[M]), id, o.de));
    }
    apply(o.d);
    put.call(localStorage, T, String(Date.now()));
    flush();
  }

  root.Save = { flush, backup, restore, native: nat, muda: null, get id() { return id; } };
})(self);
