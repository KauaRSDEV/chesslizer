/* ---------- celular ---------- */
function pCelular() {
  const c = NET.cel;
  const aqui = fonte === 'aqui';
  $('cN').textContent = c ? c.nome || c.ip : 'Celular';
  $('cE').textContent = celOn
    ? `Conectado em ${c.ip}. ${TROCA.velho ? 'Atualize o Chesslizer dele para trocar o progresso.' : TROCA.em ? `Progresso trocado em ${quando(TROCA.em)}.` : 'Deixe o Chesslizer aberto no celular.'}`
    : c
      ? (
        NET.quer
          ? 'Sem conexão agora. Eu continuo tentando.'
          : 'Desconectado. As partidas e o progresso ficam neste computador até você conectar de novo.'
      )
    : 'Nenhum celular conectado. As partidas e o progresso ficam neste computador.';
  const dele = lados.cel.tela.versao;
  $('cV').hidden = !celOn || !dele || dele === VERSAO.n;
  $('cV').textContent = `O celular está na versão ${dele} e este computador na ${VERSAO.n}. Deixe os dois na mesma para tudo funcionar.`;
  $('cD').textContent = !c ? 'Conectar o celular' : celOn || NET.quer ? 'Desconectar' : 'Conectar';
  $('cF').hidden = !c;
  $('imgCard').hidden = aqui;
  $('cfgH').hidden = !on || !temNuc;
  $('cfgH').textContent = aqui ? 'Neste computador' : 'No celular';
  $('telaCfg').hidden = !on;
  poe('q', mem.get('q', 'normal'));
  $('cG').checked = ver.grade;
}

const caiCel = () => {
  celOn = false;
  TROCA.indo = false;
  if (temNuc) {
    mudaLado('aqui');
  } else {
    on = false;
  }
};

$('cD').onclick = () => {
  if (!NET.cel) {
    aba = 'ligar';
    return pinta();
  }
  if (celOn || NET.quer) {
    NET.quer = false;
    clearTimeout(NET.t);
    NET.vez++;
    if (NET.ws) NET.ws.close();
    NET.ws = null;
    caiCel();
  } else {
    liga(NET.cel.ip, NET.cel.porta, NET.cel.nome);
  }
  pinta();
};
$('cF').onclick = () => {
  NET.quer = false;
  NET.vez++;
  clearTimeout(NET.t);
  if (NET.ws) NET.ws.close();
  NET.ws = null;
  NET.cel = null;
  caiCel();
  mem.set('cel', null);
  aba = 'ligar';
  pinta();
};
for (const e of qs('input[name=q]')) {
  e.onchange = () => {
    mem.set('q', rad('q'));
    faz('imagem', { v: rad('q') });
  };
}
$('cG').onchange = e => {
  ver.grade = e.target.checked;
  mem.set('ver', ver);
};
