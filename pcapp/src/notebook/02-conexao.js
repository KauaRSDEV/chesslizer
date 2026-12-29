/* ---------- conexão ---------- */
const NET = { ws: null, cel: mem.get('cel', null), vez: 0, ouvi: 0, quer: true, foi: 0 };

function liga(ip, porta = 47800, nome) {
  NET.quer = true;
  clearTimeout(NET.t);
  const id = ++NET.vez;
  if (NET.ws) {
    try { NET.ws.close(); } catch {}
  }
  NET.alvo = { ip, porta, nome };
  let w;
  try {
    w = new WebSocket(`ws://${ip}:${porta}/ws`);
  } catch {
    return aviso('Esse endereço não é válido. Ele se parece com 192.168.0.12.');
  }
  NET.ws = w;
  w.binaryType = 'blob';
  NET.ouvi = Date.now();
  const lento = setTimeout(
    () => {
      if (w.readyState === 0) w.close();
    },
    6000
  );
  w.onmessage = e => {
    if (id !== NET.vez) return;
    NET.ouvi = Date.now();
    if (typeof e.data !== 'string') return fonte === 'cel' ? foto(e.data) : undefined;
    let m;
    try { m = JSON.parse(e.data); } catch { return; }
    chega(m, 'cel');
  };
  w.onclose = () => {
    clearTimeout(lento);
    if (id !== NET.vez) return;
    const era = celOn;
    celOn = false;
    NET.ws = null;
    TROCA.indo = false;
    if (fonte === 'cel') {
      on = false;
      if (MOT.tem) Mesa.motor.fecha();
    }
    if (era && fonte === 'cel') {
      toque('A conexão com o celular caiu. Tentando de novo…');
      if (temNuc) {
        clearTimeout(NET.larga);
        NET.larga = setTimeout(
          () => {
            if (!celOn && fonte === 'cel') {
              mudaLado('aqui');
              toque('O celular saiu. Você continua neste computador.');
            }
          },
          9000
        );
      }
    } else if (era) {
      toque('O celular saiu.');
    } else if (!NET.cel || !NET.cel.token) {
      aviso(`Não achei o Chesslizer em ${ip}. Confira se os dois estão no mesmo Wi-Fi e se a opção está ligada nos Ajustes do celular.`);
    }
    pinta();
    if (NET.quer && NET.cel && NET.cel.token) {
      // o celular pode passar o dia fora: depois das primeiras tentativas, espero mais; se ele se anunciar, ligo na
      // hora
      NET.t = setTimeout(() => liga(NET.cel.ip, NET.cel.porta, NET.cel.nome), ++NET.foi > 5 ? 20000 : 2500);
    }
  };
}

const aoCel = o => {
  if (NET.ws && NET.ws.readyState === 1) NET.ws.send(JSON.stringify(o));
};

const aoNuc = o => nucleo && nucleo.contentWindow.postMessage(['msg', JSON.stringify(o)], '*');
const manda = o => fonte === 'aqui' ? aoNuc(o) : aoCel(o);
const faz = (c, o = {}) =>
  on
    ? manda({ t: 'faz', c, ...o })
    : toque(fonte === 'aqui' ? 'O Chesslizer ainda está abrindo.' : 'O celular não está conectado.');

function aviso(t) {
  $('ligM').textContent = t || '';
  $('ligM').hidden = !t;
}

function chega(m, de) {
  if (m.t === 'pronto') {
    nucOn = true;
    if (fonte === 'aqui') {
      on = true;
      acorda();
    }
    if (celOn) sincroniza();
    return pinta();
  }
  if (m.t === 'mudou') return sincroniza();
  if (m.t === 'sinc') return chegouDado(de, m.x);
  if (m.t === 'junto') return juntou(de);
  if (de === 'aqui' && m.t === 'link') {
    return void (/^https:\/\/github\.com\//.test(m.x) && window.open(m.x));
  }
  if (de === 'aqui' && m.t === 'chave') {
    if (m.x && celOn) {
      aoCel({ t: 'faz', c: 'nuvem', x: m.x });
      toque('Chave enviada. O celular está ligando a nuvem.');
    }
    return;
  }
  if (de !== fonte && m.t === 'estado') {
    lados[de][m.q] = m.d;
    if (de === 'cel' && m.q === 'tela') segueCel();
    if (m.q === 'nuvem') pinta();
    return;
  }
  if (de !== fonte && !['oi', 'codigo', 'ok', 'copia'].includes(m.t)) return;
  if (m.t === 'oi') {
    NET.alvo.nome = m.nome;
    const c = NET.cel;
    if (c && c.token && c.nome === m.nome) return aoCel({ t: 'entrar', token: c.token });
    return aoCel({ t: 'entrar' });
  }
  if (m.t === 'codigo') {
    if (NET.cel && NET.cel.token) {
      NET.cel = null;
      mem.set('cel', null);
    }
    $('fCod').hidden = false;
    $('fIp').hidden = $('achados').hidden = true;
    $('codT').textContent = `Código que aparece em ${NET.alvo.nome || 'seu celular'}`;
    aviso(
      m.espera ? 'Foram muitas tentativas. Espere um minuto e use o código novo que está no celular.'
        : m.errado ? 'O código não bateu. Confira no celular.'
        : ''
    );
    if (m.errado || m.espera) $('cod').value = '';
    $('cod').focus();
    return pinta();
  }
  if (m.t === 'ok') {
    celOn = true;
    NET.foi = 0;
    clearTimeout(NET.larga);
    if (fonte === 'cel') on = true;
    NET.cel = { ...NET.alvo, token: m.token };
    mem.set('cel', NET.cel);
    $('fCod').hidden = true;
    $('fIp').hidden = $('achados').hidden = false;
    $('cod').value = '';
    aviso('');
    aoCel({ t: 'faz', c: 'imagem', v: fonte === 'cel' ? mem.get('q', 'normal') : 'nao' });
    anuncia();
    if (temNuc) {
      if (aba === 'ligar') aba = 'partida';
      sincroniza(true);
    }
    return pinta();
  }
  if (m.t === 'sf') {
    if (m.m === MOT.m && MOT.usa) Mesa.motor.diz(m.id, m.x);
    return;
  }
  if (m.t === 'motor') return anuncia();
  if (m.t === 'video') return FITA.vem && FITA.vem(m);
  if (m.t === 'aviso') return toque(m.x, 6500);
  if (m.t === 'copia') {
    baixa(`Chesslizer progresso ${new Date().toISOString().slice(0, 10)}.json`, m.x, 'application/json');
    return salvo('Cópia do progresso salva em Downloads.');
  }
  if (m.t !== 'estado') return;
  const era = E[m.q];
  E[m.q] = m.d;
  if (m.q === 'vivo') m.d.em = performance.now();
  if (m.q === 'partida') {
    if (m.d.lances.length) mem.set('partida', { em: Date.now(), d: m.d });
    mudouPartida(era, m.d);
    if (aba === 'revisao') idx = Math.min(idx, m.d.lances.length);
  }
  if (m.q === 'tela' && VIVAS.includes(aba) && (!era || era.view !== m.d.view || era.de !== m.d.de)) {
    aba = abaDe(m.d);
  }
  if (m.q === 'progresso') mem.set('progresso', { em: Date.now(), d: m.d });
  if (m.q === 'tela' && m.d.view === 'review' && (verRev || era && era.view === 'hist')) {
    verRev = false;
    aba = 'revisao';
    idx = 0;
  } else if (m.q === 'tela' && era && era.view === 'play' && m.d.view === 'review' && !limpo) {
    idx = E.partida ? E.partida.lances.length : 0;
    if (ver.notas) aba = 'revisao';
  }
  if (m.q === 'area') tela.poe(m.d);
  if (m.q === 'cfg') telaCfg.poe(m.d);
  if (m.q === 'partida' || m.q === 'vivo' || m.q === 'tela') andaPre();
  pinta();
}
