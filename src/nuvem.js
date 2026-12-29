/* O progresso na nuvem: um arquivo num repositório privado do GitHub da própria pessoa. Celular e computador não precisam estar ligados ao
   mesmo tempo: cada um lê o arquivo, junta com o que tem (junta.js) e grava de volta. O GitHub só guarda; se dois gravarem juntos, ele recusa o
   segundo, que lê de novo e repete.
   A chave de acesso fica só neste aparelho, fora da cópia do progresso, e só vai para api.github.com. */
(function (root) {
  const API = 'https://api.github.com';
  const REPO = 'chesslizer-progresso';
  const ARQUIVO = 'progresso.json.gz';
  const KEY = 'nuvem';
  const ESPERA = 6000; // depois da última mudança
  // entre uma gravação e outra: cada uma vira uma versão no repositório
  const ENTRE = 120000;
  const OLHA = 120000; // procura novidade com o app aberto
  const $ = id => document.getElementById(id);
  const LINKS = {
    repo: `https://github.com/new?name=${REPO}&visibility=private&description=${encodeURIComponent('Progresso do Chesslizer')}`,
    chave: `https://github.com/settings/personal-access-tokens/new?name=Chesslizer&description=${encodeURIComponent('Guardar o progresso do Chesslizer')}&contents=write&expires_in=none`
  };
  let K = null;
  let C = null; // { chave, conta, em }
  let est = 'nao'; // nao, indo, ok, rede, erro
  let porque = '';
  let sha = null;
  let etag = '';
  let la = ''; // o que está na nuvem, na forma comparável
  let copia = null;
  let indo = null;
  let outra = null;
  let t = 0;
  let gravou = 0;
  try { C = JSON.parse(localStorage.getItem(KEY)); } catch {}
  if (!C || !C.chave || !C.conta) C = null;

  const guarda = () => {
    try { C ? localStorage.setItem(KEY, JSON.stringify(C)) : localStorage.removeItem(KEY); } catch {}
  };

  class Erro extends Error {
    constructor(tipo, texto) {
      super(texto);
      this.tipo = tipo;
    }
  }

  /* ---------- o arquivo ---------- */
  const passa = async (b, f) =>
    new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(f)).arrayBuffer());

  async function fecha(o) {
    let b = new TextEncoder().encode(JSON.stringify(o));
    if (root.CompressionStream) b = await passa(b, new CompressionStream('gzip'));
    let s = '';
    for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192));
    return btoa(s);
  }

  async function abre(x) {
    const s = atob(x.replace(/\s/g, ''));
    let b = Uint8Array.from(s, c => c.charCodeAt(0));
    if (b[0] === 31 && b[1] === 139) b = await passa(b, new DecompressionStream('gzip'));
    return JSON.parse(new TextDecoder().decode(b));
  }

  const serve = v => !!v && v.v === 1 && !!v.id && !!v.mentor && !!v.puzzles && Array.isArray(v.partidas);

  /* ---------- a conversa ---------- */
  async function pede(caminho, o = {}, chave = C.chave) {
    let r;
    try {
      r = await fetch(
        API + caminho,
        {
          method: o.m || 'GET',
          cache: 'no-store',
          credentials: 'omit',
          signal: AbortSignal.timeout(25000),
          headers: {
            Authorization: 'Bearer ' + chave,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
            ...(o.etag ? { 'If-None-Match': o.etag } : {})
          },
          ...(o.x ? { body: JSON.stringify(o.x) } : {})
        }
      );
    } catch {
      throw new Erro(
        'rede',
        'Sem internet agora. O progresso continua guardado aqui e vai para a nuvem depois.'
      );
    }
    if (r.status === 401) {
      throw new Erro(
        'chave',
        'O GitHub não aceitou a chave. Ela pode ter sido apagada ou estar incompleta. Crie outra e cole aqui.'
      );
    }
    if (
      r.status === 429 ||
      r.status >= 500 ||
      (r.status === 403 && r.headers.get('x-ratelimit-remaining') === '0')
    ) {
      throw new Erro('rede', 'O GitHub não respondeu agora. Eu tento de novo daqui a pouco.');
    }
    return r;
  }

  const lugar = () => `/repos/${encodeURIComponent(C.conta)}/${REPO}/contents/${ARQUIVO}`;

  async function le() {
    const r = await pede(lugar(), { etag });
    if (r.status === 304) return;
    if (r.status === 404) {
      sha = null;
      etag = '';
      la = '';
      copia = null;
      return;
    }
    if (!r.ok) throw recusa(r.status);
    const j = await r.json();
    const e = r.headers.get('etag') || '';
    if (j.sha !== sha) {
      let x = j.content;
      if (!x) {
        // passou de 1 MB: o GitHub entrega por outro caminho
        const b = await pede(`/repos/${encodeURIComponent(C.conta)}/${REPO}/git/blobs/${j.sha}`);
        if (!b.ok) throw recusa(b.status);
        x = (await b.json()).content;
      }
      let v = null;
      try { v = await abre(x); } catch {}
      if (!serve(v)) {
        throw new Erro(
          'arquivo',
          `O arquivo ${ARQUIVO} do repositório não é um progresso do Chesslizer. Não mexi nele.`
        );
      }
      copia = v;
      la = root.Junta.forma(v);
      sha = j.sha;
    }
    etag = e;
  }

  const recusa = n =>
    new Erro(
      'chave',
      n === 403 || n === 404
        ? `A chave não consegue gravar no repositório ${REPO}. Confira se ele foi escolhido na chave e se Contents está em "Read and write".`
        : `O GitHub recusou o pedido (código ${n}).`
    );

  async function volta() {
    for (let k = 0; k < 5; k++) {
      const era = sha;
      await le();
      let eu = K.dados();
      if (sha && sha === era && root.Junta.forma(eu) === la) return;
      if (copia) {
        // ao receber, as lições podem devolver uma estrela: vale o que ficou guardado
        K.recebe(copia);
        eu = K.dados();
      }
      const x = copia ? { ...root.Junta.tudo(eu, copia), v: 1, id: eu.id } : eu;
      const f = root.Junta.forma(x);
      if (f === la) return;
      const r = await pede(
        lugar(),
        {
          m: 'PUT',
          x: {
            message: root.NUCLEO ? 'Computador' : 'Celular',
            content: await fecha(x),
            ...(sha ? { sha } : {})
          }
        }
      );
      if (r.ok) {
        sha = (await r.json()).content.sha;
        etag = '';
        la = f;
        copia = x;
        gravou = Date.now();
        return;
      }
      // o outro aparelho gravou no meio: lê de novo e junta
      if (r.status !== 409 && r.status !== 422) throw recusa(r.status);
      etag = '';
      sha = null;
      await new Promise(z => setTimeout(z, 300 + Math.random() * 900));
    }
    throw new Erro('rede', 'Outro aparelho está gravando agora. Eu tento de novo daqui a pouco.');
  }

  function troca() {
    if (!C || !K) return Promise.resolve();
    if (indo) {
      // a volta em andamento pode já ter lido o progresso: faço outra em seguida, e quem pediu espera por ela
      if (!outra) {
        outra = indo.then(() => {
          outra = null;
          return troca();
        });
      }
      return outra;
    }
    clearTimeout(t);
    t = 0;
    const eu = C;
    poe('indo');
    indo = volta().then(
      () => {
        if (C !== eu) return;
        C.em = Date.now();
        guarda();
        poe('ok');
      },
      e => {
        if (C !== eu) return;
        if (!(e instanceof Erro)) console.error(e);
        poe(
          e.tipo === 'rede' ? 'rede' : 'erro',
          e instanceof Erro ? e.message : 'Não consegui trocar o progresso com a nuvem.'
        );
      }
    ).then(() => { indo = null; });
    return indo;
  }

  const falta = () => !!C && !!K && root.Junta.forma(K.dados()) !== la;

  function marca() {
    if (!C || est === 'erro') return;
    clearTimeout(t);
    t = setTimeout(
      () => {
        t = 0;
        falta() && troca();
      },
      Math.max(ESPERA, gravou + ENTRE - Date.now())
    );
  }

  /* ---------- ligar e desligar ---------- */
  async function liga(chave) {
    chave = String(chave || '').trim();
    if (!/^[\w-]{20,255}$/.test(chave)) {
      throw new Erro('chave', 'Isso não parece uma chave do GitHub. Ela começa com github_pat_.');
    }
    const u = await pede('/user', {}, chave);
    if (!u.ok) throw recusa(u.status);
    const conta = (await u.json()).login;
    const r = await pede(`/repos/${encodeURIComponent(conta)}/${REPO}`, {}, chave);
    if (r.status === 404) {
      throw new Erro(
        'chave',
        `Não achei o repositório ${REPO} na conta ${conta}. Crie o repositório e escolha ele na chave.`
      );
    }
    if (!r.ok) throw recusa(r.status);
    const j = await r.json();
    if (!j.private) {
      throw new Erro(
        'chave',
        `O repositório ${REPO} está público. Deixe ele privado para as suas partidas não ficarem à mostra.`
      );
    }
    C = { chave, conta, em: 0 };
    sha = null;
    etag = la = '';
    copia = null;
    guarda();
    await (indo || 0);
    await troca();
  }

  function desliga() {
    C = null;
    clearTimeout(t);
    sha = null;
    etag = la = '';
    copia = null;
    guarda();
    poe('nao');
  }

  /* ---------- a tela dos ajustes ---------- */
  const hora = q => {
    const d = new Date(q);
    const h = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    return d.toDateString() === new Date().toDateString()
      ? 'às ' + h
      : d.toLocaleDateString('pt-BR') + ' às ' + h;
  };

  const info = () => ({ on: !!C, est, x: porque, conta: C ? C.conta : '', em: C ? C.em : 0 });

  function draw() {
    if (!$('nuv')) return;
    $('nvNao').hidden = !!C;
    $('nvSim').hidden = !C;
    if (C) {
      $('nvC').textContent = `Ligada à conta ${C.conta} do GitHub.`;
      $('nvQ').textContent = est === 'indo' ? 'Trocando…'
        : est === 'rede' || est === 'erro' ? porque
        : C.em ? `Última troca ${hora(C.em)}.`
        : '';
      $('nvT').disabled = est === 'indo';
    }
    $('nvM').hidden = !!C || !porque;
    $('nvM').textContent = porque;
  }

  function poe(e, x = '') {
    est = e;
    porque = x;
    draw();
    root.Elo && root.Elo.passa && root.Elo.passa();
  }

  async function entra(chave) {
    $('nvL').disabled = true;
    try {
      await liga(chave);
      $('nvK').value = '';
    } catch (e) {
      if (!(e instanceof Erro)) console.error(e);
      poe(C ? 'erro' : 'nao', e instanceof Erro ? e.message : 'Não consegui ligar a nuvem.');
    }
    $('nvL').disabled = false;
  }

  function init(core) {
    K = core;
    $('nvR').onclick = () => K.link(LINKS.repo);
    $('nvA').onclick = () => K.link(LINKS.chave);
    $('nvL').onclick = () => entra($('nvK').value);
    $('nvT').onclick = () => troca();
    $('nvD').onclick = desliga;
    draw();
    if (C) setTimeout(troca, 1200);
    setInterval(
      () => {
        // no meio de uma partida o aparelho já tem o que fazer
        if (C && !document.hidden && est !== 'erro' && !indo && !K.ocupado()) troca();
      },
      OLHA
    );
    addEventListener('online', () => C && troca());
    document.addEventListener('visibilitychange', () => {
      // ao sair, manda o que faltava; ao voltar, busca o que mudou
      if (C && est !== 'erro' && (!document.hidden || falta())) troca();
    });
  }

  root.Nuvem = {
    init,
    draw,
    troca,
    falta,
    entra,
    desliga,
    info,
    muda: marca,
    get chave() { return C ? C.chave : ''; }
  };
})(self);
