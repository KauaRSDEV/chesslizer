/* Primeiro script do núcleo: o app do celular rodando escondido no computador, sem câmera. Para ele, a janela em volta é "o notebook conectado",
   então tudo o que o computador já sabia fazer com o celular vale aqui também (src/elo.js). */
(() => {
  const diz = x => parent.postMessage(x, '*');

  window.NUCLEO = true;
  window.Android = {
    link: () => true,
    linkInfo: () => '{"on":true,"n":0}',
    linkSend: diz,
    linkFrame: () => 0,
    linkForget() {}
  };

  const comeca = (chave, valor) => {
    if (!localStorage.getItem(chave)) localStorage.setItem(chave, JSON.stringify(valor));
  };

  comeca('chesslizer-elo', { on: true });
  /* no computador os lances têm o som das peças, e os bipes ficam para o resto, curtos e sem voz.
     v, b, x: voz, bipe e vibração */
  const bipe = [0, 1, 0];
  const nada = [0, 0, 0];
  comeca(
    'chesslizer-sons',
    {
      tone: 'madeira',
      vol: 60,
      loud: 1,
      ev: {
        move: nada,
        grade: nada,
        bot: nada,
        check: nada,
        mate: bipe,
        draw: bipe,
        bad: nada,
        ask: nada,
        time: bipe,
        tip: nada,
        ok: bipe,
        no: bipe,
        flag: bipe
      }
    }
  );

  addEventListener('message', e => {
    if (e.source !== parent || !Array.isArray(e.data)) return;
    const [tipo, dado] = e.data;
    if (window.__elo) window.__elo(tipo, dado);
  });
  addEventListener('load', () => diz('{"t":"pronto"}'));
})();
