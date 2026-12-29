# Histórico do Chesslizer

O número tem três partes, e os dois apps usam sempre o mesmo. A primeira sobe quando muda o jeito de usar o app, a segunda quando entra algo novo e a terceira quando a versão só traz correções. Uma versão pode mexer em um app só; o número sobe nos dois do mesmo jeito.

Cada versão começa pelo que muda para quem usa. É essa lista que aparece em Ajustes, no botão "O que mudou". O resto, para quem mexe no código, fica em "Por dentro".

Para lançar uma versão: `npm run versao 6.1.0`, escrever a lista aqui e montar os instaladores. Sem a lista, a montagem para e avisa.

## 6.2.0 (29/12/2026)

- O progresso pode ficar na nuvem, num repositório privado da sua conta do GitHub. O celular e o computador leem e gravam no mesmo lugar, e um não precisa do outro ligado. Para ligar, abra Ajustes, Nuvem. Sem internet, o app funciona igual e envia depois.
- O computador não mostra mais "Procurando o celular" quando está sozinho. O canto da janela diz como está a nuvem.
- A revisão explica bem mais erros. Ela diz o que faz o melhor lance e a resposta do adversário: crava, ataca, ameaça mate, protege uma peça, ocupa uma coluna aberta e outros.
- Cravada, espeto e ataque descoberto entraram nos temas que a revisão indica para treinar.
- No computador, a revisão volta aos lances que decidiram a partida e pensa neles pelo dobro do tempo.
- O app do celular fica só na vertical.

### Por dentro
- `src/nuvem.js` guarda um arquivo só (`progresso.json.gz`) pela API do GitHub e junta com `junta.js`. Se os dois aparelhos gravam juntos, o GitHub recusa o segundo pelo `sha`, e ele lê e junta de novo. `Junta.forma` compara duas cópias, para não gravar sem novidade.
- `papel` e `deslize`, em `review.js`, escrevem as frases novas. `nota/papel.py` confere cada uma com o python-chess.
- `eng.decide` escolhe as posições da segunda passada. Medida em `nota/funda.js` e `nota/duas.js`.
- Ao fechar a janela do computador, o que falta enviar vai antes, em até 8 segundos.
- Testes novos: `nuvem` e `papel_u`; `janela` confere a nuvem no Electron.

## 6.1.0 (29/12/2026)

- Sons novos, gravados de verdade, para lance, captura, roque, xeque e promoção.
- O fim da partida tem som próprio: um para o mate ou a vitória, um para a derrota e um para o empate.
- Lance inválido faz um "bonk", e o relógio faz tique-taque quando faltam 30 e 10 segundos.
- Os mesmos sons tocam na revisão e no vídeo animado.
- Nos Ajustes, "Sons das peças e da partida" desliga tudo. Na tabela de avisos do celular, a coluna Som desliga um por um.

### Por dentro
- As gravações ficam em `art/sons/`, com a origem e a licença de cada uma em `ORIGEM.md`. `sons.js` as junta em `site/batida.js`, sem o grave abaixo de 150 Hz: o som de derrota era quase todo grave e sairia baixo demais.
- `Batida.tipos` dá os sons de um lance, e `Batida.sequencia` a ordem e a espera entre eles.
- A voz espera o som acabar, sem trocar a ordem das falas.
- Teste novo: `som3`.

## 6.0.0 (29/12/2026)

- O computador funciona sem o celular: partidas na tela, contra o bot ou a dois, lições, puzzles, revisão e histórico. Só a câmera precisa dele.
- Com os dois conectados, as partidas, as lições, os puzzles e a partida que ficou pela metade passam de um para o outro. O que for apagado em um sai do outro.
- Lição sem nenhum erro termina com 3 estrelas. Antes, alguns lances certos contavam como erro quando não eram o do gabarito.
- Quando falta uma estrela, a tela diz em que passo ela se perdeu. Acertar esses passos em "Rever meus erros" devolve a estrela.
- A revisão diz o motivo do erro, como peça sem defesa, garfo ou mate que passou, e mostra no tabuleiro a resposta do adversário. No fim, indica a lição ou o puzzle do tema que mais se repetiu.
- O botão "O que outros níveis jogariam" mostra os lances mais prováveis para ratings de 800 a 2000.
- O botão "Menos detalhes" deixa na revisão só o tabuleiro, a nota, uma frase, o gráfico e os lances.
- As peças têm som ao mexer, com uma batida para cada tipo de lance: mover, capturar, rocar, dar xeque e promover. Vale para partidas, lições, puzzles, revisão e o vídeo animado, que passou a ter áudio. Dá para desligar nos Ajustes.
- Partida já revisada reabre com a análise pronta.

### Por dentro
- Núcleo do computador: o app do celular, sem as redes da câmera, roda num quadro escondido da janela (`pcapp/nucleo/`, endereço `nucleo://app/`). `pcapp/shell/ponte.js` faz o papel do Android, e `pcapp/src/notebook/03-lados.js` escolhe com quem a janela fala.
- Troca de progresso em `src/junta.js`: os dois lados fazem a mesma conta e chegam ao mesmo resultado, em qualquer ordem. Mensagens `sinc`, `junto` e `mudou`.
- Código com uma instrução por linha. `app.js`, `learn.js` e `notebook.js` viraram pastas, um arquivo por assunto. `npm run arruma` mantém o formato e confere que o programa não mudou. Os scripts de montagem também foram reescritos.
- Versão num lugar só, em `package.json`.
- Som das peças calculado em `src/batida.js`, sem arquivo de áudio. No vídeo, `filme.js` grava a trilha em AAC ou, onde o aparelho não grava AAC, em Opus.
- Testes novos: `pc1`, `pc2`, `pc3`, `janela`, `revisao`, `elo14`, `estrelas`, `estrelas2`, `alternativas`, `atualiza`, `som`, `som2` e `junta_u.js`.

## 5.6.0 (28/12/2026)

- No celular, a peça se arrasta com o dedo nas partidas, lições e puzzles feitos na tela. Tocar na peça e depois na casa continua valendo.

### Por dentro
- `src/arrasta.js`. Com a câmera ligada o arrastar fica desligado, para rolar a tela não virar lance.

## 5.5.1 (28/12/2026)

- No computador, dá para arrastar as peças também nas lições e nos puzzles, e a peça sobe assim que o botão é apertado.
- O botão direito só marca a casa quando o clique termina.

## 5.5.0 (28/12/2026)

- No computador: setas, casas marcadas, arrastar peças e pré-jogadas contra o bot.
- Os botões de navegar na revisão do computador respondem também quando o clique cai no desenho.

### Por dentro
- `pcapp/src/anota.js`. Teste: `test/elo11.py` e `pcapp/anota_u.js`.

## 5.4.1 (28/12/2026)

- A nota de cada parte da partida só aparece quando o jogador fez pelo menos 4 lances que contam nela. Com 3, um erro só derrubava a nota.

## 5.4.0 (28/12/2026)

- A revisão ganhou um resumo escrito, a precisão na abertura, na tática, na estratégia e no final, os momentos decisivos e o desempenho.
- Aba Partidas: até 300 partidas, com filtros, evolução da precisão e aberturas. Aceita PGN de outros sites.
- A precisão ficou mais perto da do Chess.com: erro médio de 4,1 pontos, contra 6,4 na 5.2.
- Textos dos dois apps revisados.

## 5.3.0 (27/12/2026)

- A análise no celular gasta bem menos: 16 lances usavam 66 s de processador e passaram a usar 12 s. A revisão de uma partida caiu de uns 2 minutos para menos de 20 s.
- A precisão passou a ser calculada com base em partidas reais do Chess.com.
- Lista das últimas partidas, para reabrir e revisar.

## 5.2.0 (27/12/2026)

- Com o computador conectado, a análise roda nele, com o Stockfish completo.
- Vídeo da partida: animado, com notas e placar, ou a gravação da câmera, com velocidade de 1× a 8×.
- A tela Aprender não fica mais espremida quando a câmera é fechada pelo computador.
- "Melhor" vale só para o primeiro lance do Stockfish ou para o mate no mesmo prazo. Deixar passar um mate em até 3 lances vira "Chance perdida".
- Selos, listas e controles redesenhados.

### Por dentro
- Stockfish 19 nativo em `pcapp/motor/`, controlado por `pcapp/shell/main.js`, que só aceita comandos UCI de uma lista. O bot continua no motor do celular, para manter o rating calibrado.
- `src/filme.js`: MP4 próprio. A gravação guarda as três últimas partidas e vai ao computador em pedaços.
- `camOff()` zera a calibração da lição.

## 5.1.0 (26/12/2026)

- Lições, puzzles, progresso e ajustes do celular usados pelo computador.
- Tocar na logo volta ao início nos dois apps.
- Leitura da câmera melhor com a dama e no fim de jogo.

## 5.0.0 (25/12/2026)

- Aplicativo para Zorin OS e Ubuntu, ligado ao celular pelo Wi-Fi.
- Modo só com câmera e tabuleiro, sem dicas nem avaliação.
- Aviso de lance inválido, com opção para desligar.
- O lance é decidido pelas casas que mudaram, e o aviso repetido de "não identifiquei" acabou.

## 4.1.0 (25/12/2026)

- O app acha sozinho o tabuleiro, o tamanho das casas e o lado das brancas.

## 4.0.0 (25/12/2026)

- A câmera reconhece o tipo de cada peça e lê posições montadas.
- Peças redesenhadas a partir das fotos do jogo real.

## Antes da 4.0

Os números dessas versões não ficaram registrados. Em ordem:

1. Leitura do tabuleiro pela câmera, regras, aberturas e análise com o Stockfish.
2. Partida ao vivo com nota para cada lance e revisão no fim.
3. Aplicativo em `.apk`, tudo no celular, sem internet.
4. Avisos por voz, bipe e vibração.
5. Bot por rating: Maia-3 até 2450 e Stockfish acima disso.
6. Cronômetro que só passa a vez quando a câmera vê a peça mexer.
7. Contagem de material e bipe mais alto.
8. Mentor Brasa, com a trilha de lições e o treino com dicas.
9. Textos revisados com o humanizer-pt-br.
10. Detalhes dourados nas peças, animações e interface revisada.
11. Puzzles, treino do dia e progresso salvo no aparelho.
