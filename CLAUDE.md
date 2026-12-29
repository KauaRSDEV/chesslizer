# Chesslizer

App Android que lê um tabuleiro de xadrez de verdade pela câmera do celular, classifica os lances e revisa a partida. Tem um app irmão para Linux (Zorin OS), que funciona sozinho e, ligado ao celular pelo Wi-Fi, usa a câmera dele e troca o progresso. É usado com o celular num tripé. Versão atual: **6.2.0**, de 29/12/2026. O que mudou em cada uma está em [HISTORICO.md](HISTORICO.md).

Fale com o dono em português do Brasil. Entregue sempre os instaladores prontos e diga o que foi e o que não foi testado.

## Construir

```
bash prepara.sh     # uma vez: dependências, Electron e arquivos gerados
npm run apk         # Chesslizer.apk
npm run deb         # chesslizer_<versão>_amd64.deb (Z=0 na frente deixa rápido e maior, bom para teste)
npm test            # regras do seguidor de lances, junção do progresso e pré-jogadas, sem navegador
npm run arruma      # deixa o código no formato do projeto e confere que ele não mudou
TESTE=1 npm run apk # Chesslizer-teste.apk: app separado (br.chesslizer.teste), com inspeção ligada, sem tocar no app nem nos dados do usuário
```

Sem as ferramentas do Android instaladas, `SDK=<pasta>` aponta para uma cópia extraída dos pacotes `.deb`. `prepara.sh` também corrige os caminhos fixos dos scripts de `test/` e `olho/`. Rode de novo se a pasta mudar de lugar.

Para lançar uma versão: `npm run versao 6.1.0`, escreva a seção dela em `HISTORICO.md` e monte os instaladores. O número mora só em `package.json`; `page.js`, `apk/build.sh` e `pcapp/deb.sh` leem de lá, e o versionCode do Android sai dele (6.1.0 vira 60100). Os dois apps levam sempre o mesmo número. A primeira parte sobe quando muda o jeito de usar o app, a segunda quando entra algo novo e a terceira quando só há correções. Sem a seção no histórico a montagem para. A lista de cada seção, antes de "Por dentro", aparece nos Ajustes dos dois apps: escreva para quem usa.

**`apk/chave.jks` assina o app. Sem ela o Android recusa a atualização, e desinstalar apaga o progresso do usuário.** Se o arquivo faltar, `build.sh` para com um aviso; recupere a cópia em vez de criar outra. Não apague e não mande para repositório público (já está no `.gitignore`, portanto precisa de backup à parte). A senha fica em `apk/senha.txt`, também fora do git. SHA-256 do certificado começa com `5541d71a`.

## Mapa

Tudo é JavaScript sem framework, num WebView. Não edite `site/`, `pcapp/pc/`, `pcapp/nucleo/` nem `apk/out/`: são gerados. A exceção é `site/puz.js`, o banco de puzzles, que só `puzzles/build.py` refaz.

| Onde | O que faz |
|---|---|
| `src/app/` | telas, partida, câmera, fila de análise (`eng`), gravação (`gravar`). Um arquivo por assunto, na ordem do número |
| `src/vision.js`, `malha.js`, `eye.js`, `segue.js`, `pos.js` | câmera: achar o tabuleiro e o lado das brancas, ler as peças, decidir o lance, posição montada |
| `src/review.js` | classificação dos lances, precisão e explicação dos erros. `causa` diz o que o lance perdeu; `papel`, o que faz um lance bom (crava, ataca, protege); `deslize`, o detalhe que uma perda pequena estragou |
| `src/resumo.js` | resumo da revisão, igual nos dois apps: texto, nota por parte da partida (abertura, tática, estratégia, final), momentos decisivos e desempenho. Só usa o que o motor já calculou |
| `src/partidas.js` | guarda as 300 últimas partidas, com lances, resultado, precisão e números do resumo; filtros e estatísticas. A análise das 40 últimas revisadas fica guardada à parte (`analise-<código>`, em `src/app/12-revisao.js`), fora da cópia do progresso; as outras são refeitas ao abrir |
| `src/historico.js` | aba Partidas: totais, evolução, aberturas, lista com filtros e PGN. O computador mostra a mesma tela pelo espelho |
| `src/filme.js`, `filme.css` | vídeo animado, gravação da câmera e a tela dos dois (WebCodecs e MP4 próprio) |
| `src/elo.js` | conversa com o computador, vista do celular. No núcleo, troca "celular" por "computador" e "toque" por "clique" nos textos; `data-fiel` deixa o texto como está, `data-mesa` some e `data-pc` traz o texto do computador |
| `src/junta.js` | junta o progresso de dois aparelhos: lições, pontos, erros, puzzles, partidas e a partida pela metade |
| `src/nuvem.js` | progresso na nuvem: um arquivo num repositório privado do GitHub do usuário (ver Nuvem) |
| `src/maia.js`, `bot.js` | bot: Maia-3 até 2450, Stockfish acima disso |
| `src/arrasta.js` | arrastar peça com o dedo. Só transforma o gesto em dois toques; as regras ficam em quem cuida do tabuleiro |
| `src/learn/`, `lessons.js` | mentor Brasa e lições. `04-passos.js` julga as respostas |
| `src/puzzle.js`, `forge.js` | puzzles, treino do dia e fábrica de puzzles novos |
| `src/batida.js`, `art/sons/`, `sons.js` | sons das peças e da partida (lance, captura, roque, xeque, promoção, mate, derrota, empate, lance inválido e pouco tempo). São gravações escolhidas pelo dono; `sons.js` tira delas o grave que alto-falante de celular não toca e as põe no lugar de `@SONS@` na montagem. Um WAV novo em `art/sons/` com o nome do som passa a valer sozinho; anote a origem em `ORIGEM.md`. `Batida.tipos` diz o que toca em cada lance e `sequencia`, em que ordem e com que espera. Usado nos lances da tela, na revisão e na trilha do vídeo |
| `src/sound.js`, `clock.js`, `save.js` | voz, bipe, vibração, cronômetro e progresso |
| `apk/src/` | `MainActivity.java` (ponte `window.Android`) e `Link.java` (HTTP e WebSocket na 47800, UDP na 47801) |
| `pcapp/src/` | página do computador. `notebook/` é a lógica, um arquivo por assunto; `espelho.js` copia as telas do app; `area.css` as arruma na tela larga |
| `pcapp/shell/ponte.js` | primeiro script do núcleo: faz o papel do Android para o app do celular rodar no computador |
| `pcapp/src/anota.js` | setas, casas marcadas e pré-jogadas do computador: regras e mouse. `notebook/07-marcas.js` desenha e guarda no `localStorage`, por partida e lance |
| `pcapp/shell/` | janela Electron e processo do Stockfish (`main.js` só aceita comandos UCI de uma lista) |
| `pcapp/motor/` | Stockfish 19 nativo e rede completa |
| `gen.js`, `page.js`, `partes.js`, `pcapp/monta.js` | geram `site/`, `pcapp/pc/` e `pcapp/nucleo/`. `partes.js` junta as pastas `src/app/`, `src/learn/` e `pcapp/src/notebook/` num arquivo cada |
| `versao.js`, `HISTORICO.md` | número da versão e o que mudou em cada uma |
| `arruma/` | organizadores de JavaScript, CSS, Java e Python, sem dependências |
| `art/` | peças, tabuleiro e Brasa (SVG gerado por `pieces.py`, `scene.py`, `stone.py`) |
| `olho/` | treino das redes da câmera. Em uso: `eye.onnx` (de `net_v6.pt`), `grossa.onnx`, `fina.onnx`, `letra.onnx` |
| `nota/` | calibração das notas e da precisão com partidas reais (ver Precisão) |
| `calib/`, `puzzles/` | calibração do bot, conversão da Maia e montagem do banco de puzzles |

Um arquivo novo em `src/app/`, `src/learn/` ou `pcapp/src/notebook/` entra sozinho, pela ordem do número. Um arquivo novo direto em `src/` precisa entrar na lista de `page.js` e numa tag em `src/index.html`. Se o computador também usar, em `pcapp/monta.js` e `pcapp/src/index.html`.

### Celular e computador

A janela do computador conversa com um de dois lados, com as mesmas mensagens (`pcapp/src/notebook/03-lados.js`):
- `aqui`, o núcleo: o app do celular inteiro, sem as redes da câmera, num quadro escondido em `nucleo://app/`. Tem o próprio `localStorage`. É por isso que quase tudo que se faz em `src/` já vale no computador;
- `cel`, o celular pelo Wi-Fi, com a câmera dele.

A janela começa em `aqui`, passa para `cel` quando o celular abre a câmera ou começa uma partida (se nada estiver em andamento no computador) e volta sozinha se ele some por uns 9 segundos. Aberta pelo navegador, só existe `cel`.

**Troca do progresso** (`04-troca.js` e `src/junta.js`): o computador pede a cópia dos dois lados (`sinc`), entrega a cada um a do outro, e cada um junta e responde `junto`. Um lado avisa que algo mudou com `mudou`. A conta é a mesma nos dois e dá o mesmo resultado em qualquer ordem e quantas vezes for. Cuidados ao mexer:
- os pontos são guardados por aparelho (`S.px`), e uma cópia restaurada continua sendo do aparelho que os ganhou, senão contam em dobro;
- `S.wl` e `chesslizer-apagadas` lembram o que saiu da lista de erros e o que foi apagado. Sem eles, a cópia do outro aparelho traria tudo de volta;
- `node test/junta_u.js` sorteia 300 histórias e confere.

**Nuvem** (`src/nuvem.js`): opcional, cada aparelho lê `progresso.json.gz` do repositório `chesslizer-progresso`, junta com `junta.js` e grava de volta com o `sha` que leu. O GitHub só guarda. Troca ao abrir, ao voltar para o app, 6 s depois de uma mudança (no mínimo 2 min entre gravações, porque cada uma vira um commit), a cada 2 min com o app aberto e ao sair. Cuidados:
- a chave é do usuário, fica só no `localStorage` (`nuvem`, fora da cópia do progresso) e só vai para `api.github.com`. O computador a passa ao celular quando a pessoa clica em "Ligar a nuvem no celular"; esse trecho viaja pelo Wi-Fi sem criptografia do app;
- repositório público é recusado, e um arquivo que não é do Chesslizer nunca é sobrescrito;
- no Android, `MainActivity` só deixa passar `api.github.com`; o resto da internet continua bloqueado para a página.

Quem manda na partida é o lado escolhido; a janela mostra e pede. Mensagens em JSON:
- do app para a janela: `estado`, `aviso`, `copia`, `motor` (pergunta se há Stockfish), `sf` (texto UCI), `video` (pedaço da gravação) e quadros JPEG em binário;
- da janela para o app: `{t:'faz', c:...}`, inclusive `motor`, `sf` e `video`. O limite de entrada no celular é 64 KB por mensagem.

Com o Stockfish completo à mão, `Elo.worker()` imita um Worker e a análise roda nele, tanto para o celular quanto para o núcleo. Se a conexão cai, o celular volta ao Stockfish leve. O bot usa sempre o motor leve do app, no celular ou no núcleo, porque o rating foi calibrado nele.

### Consumo no celular

O dono quer o celular bem leve. Não aumente estes limites sem medir no aparelho:
- motor leve limitado por nós, não por tempo (`vai` e `NOS` em `app.js`): cerca de 30 mil por posição na partida e 84 mil na revisão, uma conta só por posição. Durante a partida ele não aprofunda nada por trás;
- a câmera não tem modo de descanso: chegou a existir na 5.3 e o dono mandou tirar, porque quer ver sempre ao vivo o que ela está vendo. Não reduza o ritmo da imagem nem da leitura.

Medido no moto g86: 16 lances gastavam 66 s de processador na 5.2 e gastam 12 s; a revisão de uma partida caiu de uns 2 minutos para menos de 20 s. A leitura da câmera gasta uns 2 núcleos o tempo todo; pedir menos imagens por segundo a ela não economizou nada. O notebook, quando conectado, continua com a análise completa.

Só o motor completo faz a segunda passada (`eng.decide`): volta, com o dobro do tempo, às posições em volta dos lances que perderam mais de 0,015 e dos raros. O erro médio da perda contra uma análise de 8 milhões de nós cai de 0,71 para 0,54 ponto em 132 lances, e a nota fica do lado certo (boa ou ruim) em 99,2% deles, contra 97,7%. No motor leve o erro cairia de 2,08 para 1,38, mas com 4,5 vezes mais conta, então o celular ficou como estava.

### Precisão

Precisão = `100 * exp(-K * média(min(TETO, perda)))`, onde a perda é a chance de vitória que o lance custou, em pontos. Lance forçado não conta, e lance de partida já decidida (97% ou mais para um lado) pesa metade. `K` e `TETO`, em `review.js`, foram ajustados em partidas reais do Chess.com, contra a precisão que o próprio Chess.com deu a cada jogador. A fórmula deles não é pública: a nossa fica perto, não igual. Em 45 partidas, medindo sempre nas que ficaram fora do ajuste, o erro médio por jogador é de 4,1 pontos (a fórmula da 5.2 errava 6,4). Entre os dois motores a precisão difere 1,8 ponto em média, e 97% das notas ficam no máximo a um degrau.

O Stockfish leve encolhe as vantagens (dá +4,3 onde o completo dá +5,2). `R.regua` multiplica a avaliação dele por `LEVE` (1,14) logo na chegada, em `eng.line`, para os dois motores usarem a mesma régua. Não multiplique de novo depois.

Faixas de perda, iguais às que o Chess.com publica: até 0,02 Excelente; 0,05 Bom; 0,10 Imprecisão; 0,20 Erro; acima, Capivarada. "Melhor" é só o primeiro lance do Stockfish ou mate no mesmo prazo. Perder um mate de até 3 lances vira "Chance perdida".

Os pesos entraram na 5.4 e baixaram o erro, na validação cruzada, de 4,4 para 4,1 (`nota/pesos.js`). Na partida `nota/sven.pgn`, que o Chess.com avaliou em 73,4 × 67,6, damos cerca de 80 × 74: lá a nota é mais dura com quem demora a dar mate.

A nota por parte da partida (`resumo.js`) só aparece com `MIN` = 4 lances ou mais daquele jogador. Com 3, um erro só derrubava a nota, e a tabela contradizia o texto do resumo (corrigido na 5.4.1; `nota/partes.js` confere).

"Chance perdida" é uma perda acima de 0,05 logo depois de um erro do adversário (sem ficar pior que 0,42), ou perder um mate de até 3. Ficar com um mate até 5 lances mais longo não conta como mate perdido.

O "Desempenho" é a conta de torneio (rating do adversário, mais ou menos 400) e só aparece quando se sabe o rating do outro. Não tire nível da precisão: em 320 jogadores reais a correlação foi de 0,41. O "Tricky" do Chess.com ficou de fora porque, pela regra que montamos para imitá-lo, apareceria cerca de uma vez a cada 10 partidas (`nota/tricky.js`); a regra exata deles não é pública.

Para refazer o ajuste, a partir da raiz:

```
python3 nota/coleta.py nota/reais.json                                  # partidas públicas com a precisão do Chess.com, sem nomes
node nota/analisa.js nota/reais.json saida.jsonl full 400000 4 14       # o mesmo com lite 80000; pode parar e continuar
node nota/formas.js nota/reais_completo.jsonl                           # compara fórmulas, com validação cruzada
node nota/escala.js nota/reais_completo.jsonl nota/reais_leve.jsonl     # quanto o leve encolhe
node nota/concorda.js nota/reais_completo.jsonl nota/reais_leve.jsonl   # quanto os dois motores concordam
node nota/funda.js ref.jsonl full 3 8000 3                              # análise funda de trechos, como referência; demora
node nota/duas.js ref.jsonl full medida.jsonl                           # compara jeitos de gastar o motor com a referência
node nota/papel.js nota/reais_completo.jsonl > p.jsonl && python3 nota/papel.py p.jsonl   # confere as frases da revisão
```

`afere.js`, `ajusta.js` e `ajusta2.js` são da calibração antiga, com partidas da Maia contra ela mesma, e não valem mais como alvo.

### Estrelas das lições

3 estrelas é lição sem nenhum passo contra o aluno; 2, até dois passos; 1, mais que isso. Num passo, a primeira dica é de graça e a segunda custa. Lance que não é o do gabarito passa por `judge` (`04-passos.js`): se perde menos de 70 centésimos ou menos de 4 pontos de chance de vitória (6 quando os dois ganham a partida), vira aviso e não conta como erro. Sem o motor, também não conta. Refazer o passo em "Rever meus erros" devolve a estrela. Conferem isso `estrelas.py`, `estrelas2.py` e `alternativas.py`.

## Decisões do dono

- O nome é Chesslizer. Tudo roda no celular ou no computador e funciona sem internet. A única coisa que usa a internet é a nuvem do progresso, que ele pediu e é opcional.
- O app do celular é só na vertical.
- O computador funciona sem o celular. Só a câmera depende dele.
- Os detalhes da revisão têm um botão para esconder, nos dois apps.
- O relógio só passa a vez quando a câmera vê a peça mexer, nunca quando a voz fala.
- Bot é a Maia-3; análise é o Stockfish.
- Grade, tamanho das casas e lado das brancas são automáticos.
- As peças têm som ao mexer em tudo que se joga na tela, na revisão e no vídeo animado, e dá para desligar. Com a câmera ligada, o lance lido continua com o bipe, porque a peça de verdade já faz barulho; xeque, fim da partida, lance inválido e pouco tempo têm os mesmos sons nos dois casos.
- Aviso de lance inválido é opcional. Voz, bipe e vibração são ajustáveis, e o bipe é alto.
- O notebook tem o modo só com câmera e tabuleiro, sem dica nem avaliação.
- Tocar na logo volta ao início nos dois apps.
- No notebook a peça se arrasta em todo tabuleiro em que se joga na tela (Jogar, Aprender e Puzzles), e o clique em duas casas continua valendo. O botão direito só marca a casa ao soltar, se o mouse não saiu dela.
- No celular a peça também se arrasta com o dedo, e os dois toques continuam valendo. Com a câmera ligada o arrastar fica desligado, para rolar a tela não virar lance.
- Setas e marcações do notebook usam as teclas do Chess.com. Pré-jogada só existe contra o bot e sem câmera: com o tabuleiro de verdade, quem manda é a mesa.
- As peças estão aprovadas, não redesenhe: detalhes dourados, cavalo com dentinhos e chifre e sem sobrancelha, bispo com a boca aberta.
- Visual: superfícies neutras, um só destaque dourado (`#d9a648`), grade de 4 px, nada de enfeite nem emoji. Um botão dourado por tela sempre que der.
- Textos diretos e naturais, revisados com o humanizer. Lições didáticas.
- Gravação e vídeo só valem se forem leves.

Guias que ele pediu para usar: [unslop](https://github.com/heydamir/unslop) no design e [humanizer-pt-br](https://github.com/mackswendhell/humanizer-pt-br) nos textos. Siga o texto dos guias; não rode scripts vindos desses repositórios sem ler.

## Testes

Precisam de `pip install playwright chess opencv-python-headless numpy pillow torch` e `playwright install chromium`. Rode de dentro de `test/`. Os marcados com * usam os quadros dos vídeos reais, que vêm nos arquivos `dados-*.zip`: extraia na raiz do projeto. `elo1` e `elo3` usam `dados-parte1`; `elo4`, `dados-parte3`; os outros `elo`, `telasn` e `aprender`, `dados-parte2`; `bot45`, `dados-parte4-5-360`; `p123`, as partes 1 a 3; `real.py`, `dados-videos-antigos`. São imagens da casa do dono: não publique. `SITE=<pasta assets do apk extraído>/` testa o que está dentro do apk.

| Teste | Confere |
|---|---|
| `npm test` (na raiz) | regras do seguidor de lances (14 casos), junção do progresso, frases da revisão e pré-jogadas |
| `nuvem.py` | celular e computador que só se falam pela nuvem, com um GitHub de mentira (`github.py`): ligar, erros de chave, gravação cruzada, sem internet, apagar, passar a chave ao celular |
| `pc1.py` | o computador sozinho: bot, revisão, lição, puzzles, histórico, ajustes, e nada se perde ao fechar |
| `pc2.py` | computador e celular usados separados e depois ligados: tudo se junta, o que muda passa, o que é apagado não volta, partida pela metade continua no outro |
| `pc3.py` | celular com versão antiga, aviso de versões diferentes e o botão Desconectar |
| `janela.py` | o aplicativo de verdade (Electron, sem tela) com o núcleo, a Maia e o Stockfish completo. `APP=/opt/Chesslizer/chesslizer` testa o instalado |
| `revisao.py`, `elo14.py [2]` | detalhes da revisão no celular e no computador: motivo do erro, níveis, treino, esconder detalhes, análise guardada |
| `estrelas.py [lições]`, `estrelas2.py` | quem acerta tudo termina com 3 estrelas; dicas, refazer e rever os erros |
| `alternativas.py <parte> <de quantas>` | lances tão bons quanto o do gabarito não contam como erro. Demora: divida em 8 partes |
| `ajustes.py` | a versão e o que mudou |
| `som.py`, `som2.py` | som das peças no celular e no computador: a batida certa em cada lugar, o botão de desligar, e o vídeo com cada batida no instante do lance |
| `som3.py` | sons da partida no celular: mate, derrota, empate, lance inválido e relógio, cada um uma vez só e sem bipe em cima; a voz espera o som acabar |
| `ANTES=<assets do apk antigo>/ atualiza.py` | gera progresso com uma versão antiga, abre a atual por cima e troca com um computador vazio: nada pode se perder |
| `learnui.py` | todas as lições, do começo ao fim |
| `bot45.py 4 0 527 1` e `bot45.py 5 0 84 1` * | partida real contra o bot em tempo real: 92 de 92 e 15 de 15 |
| `p123.py <parte> <t0> <t1> 1` * | partida das partes 1 a 3 |
| `elo1.py` a `elo8.py` * | celular, servidor Java e notebook juntos. `elo8` é a gravação |
| `elo4.py`, `elo9.py` * | o .deb instalado. Precisam de root, `xvfb` e um usuário `tester`; `elo9` é o Stockfish do notebook |
| `partidas.py` | lista de partidas no celular: encerrar, reabrir, apagar, e o mate na posição montada |
| `historico.py` | PGN de verdade na revisão completa, aba Partidas, filtros, voltar e apagar |
| `elo10.py` * | o histórico no notebook, abrindo a revisão, e PGN enviado por ele |
| `elo11.py` | setas, marcações, arrastar peça e pré-jogadas no notebook, com mouse. As regras: `node pcapp/anota_u.js` (na raiz) |
| `elo12.py`, `elo13.py` | arrastar peça no notebook em todo lugar em que se joga na tela: lição, puzzles, dois jogadores e bot; `elo13` passa por cada tipo de exercício |
| `dedo.py`, `dedo2.py` * | arrastar com o dedo no celular: dois jogadores, bot, promoção, puzzles e lições; `dedo2` confere que com a câmera ligada o dedo não joga |
| `filme.py`, `filme2.py` | vídeo animado, falha do codificador, salvar em pedaços |
| `telas.py`, `telasn.py` * | fotos das telas para olhar o design |
| `aprender.py` * | o quadro da câmera na aba Aprender |
| `bash olho/bateria.sh V5p` (na raiz) * | leitura quadro a quadro com a rede atual. Esperado: 28/29, 26/26, 63/63, 90/92 e 15/15. No passo 1 a parte 4 para em 16/92, ponto fraco conhecido deste teste; no app, em tempo real, saem 92 de 92 |

Scripts de `test/` fora dessa tabela são de versões antigas e podem depender de vídeos sintéticos que não vieram.

## Armadilhas

- Uma instrução por linha, até 110 colunas. Depois de editar, rode `npm run arruma`: ele põe no formato e só grava se a árvore do programa for a mesma. Usa o acorn que vem dentro do Node (`--expose-internals`); se um Node novo tirar, troque o `require` pelo pacote `acorn`.
- Os arquivos de `src/app/`, `src/learn/` e `pcapp/src/notebook/` são pedaços de um arquivo só: compartilham as variáveis, e a ordem do número importa para `const` e `let`.
- `app.js` roda dentro de um bloco. Para testes, o que precisa ser visto vai em `window.__app`.
- `pcapp/monta.js` tira o estilo do celular para dentro do espelho trocando `:root` e `body`. Se mudar esses seletores em `style.css`, confira `celular.css`.
- O núcleo não tem câmera, voz nem vibração. Código novo do app que dependa do Android tem de tolerar a falta (`Sound.native` é nulo lá).
- `camOff()` tem de zerar a calibração da lição. Esquecer isso causou o erro da tela Aprender na 5.1.
- Os sons do Chess.com e o tema padrão do Lichess têm direitos autorais e não podem entrar no app.
- O Java compila contra a API 23. Constantes mais novas vão como texto (`"relative_path"`).
- Num mesmo lance só um lado toca: no computador, partidas, lições e puzzles soam pelo núcleo, e a revisão e o vídeo, pela janela. No celular, a batida entra no lugar do bipe de lance, e os sons de `DO_JOGO` (`sound.js`) no lugar do bipe dos outros avisos, ligados de fábrica. `S.fora` guarda os que o usuário desmarcou na coluna Som dos avisos; o botão "Sons das peças e da partida" desliga todos.
- O MP4 da gravação da câmera não tem som, e `acelera` depende disso: ela muda a escala de tempo em posições fixas do arquivo.
- Codificadores de vídeo de celular pedem lados múltiplos de 16 (`filme.js` já corta).
- O Electron no Ubuntu 24.04 e Zorin 18 precisa do perfil AppArmor que o `postinst` instala.
- No Chromium aberto pode faltar H.264; o vídeo cai para VP9.

## Situação

O que cada versão trouxe está em `HISTORICO.md`. Aqui fica o que já foi conferido em aparelho de verdade.

Em 29/12/2026, na 6.2.0: a bateria da tabela passou em navegador simulado, menos `elo4`, `elo9`, `elo10`, `estrelas`, `alternativas`, `telas`, `telasn`, `bot45` e `p123`, que não rodaram. `janela.py` passou no Electron de verdade, com a nuvem. No moto g86, um app de teste alcançou o GitHub (com uma chave falsa, recusada como devia), não alcançou outro endereço e ficou preso na vertical. As 3.074 frases que `papel` escreveu em partidas reais bateram com o python-chess. Falta usar a nuvem com uma conta de verdade.

Em 29/12/2026, na 6.1.0: passaram em navegador simulado as suítes que tocam nos sons, nas partidas, nas lições, na revisão, no vídeo e na troca entre os aparelhos, além de `janela.py` no Electron de verdade. Os sons em si só foram medidos, não ouvidos no celular.

Em 29/12/2026, na 6.0.0: todas as suítes da tabela passaram em navegador simulado, menos `elo4`, `elo9` (precisam de root), `telas`, `telasn`, `bot45` e `p123`, que não rodaram. `janela.py` passou no Electron de verdade. A leitura quadro a quadro deu os números esperados. No moto g86 foi conferido que o app grava AAC e monta o vídeo com som: 27 segundos de vídeo em 7,5 s, com cada batida no lugar. O pacote instalado no computador passou no `janela.py`. O bot é idêntico ao da 5.6, no código e na rede.

Falta conferir em aparelho desde a 6.0.0: a troca de progresso pelo Wi-Fi entre o celular e o computador de verdade, e uma partida inteira com a câmera.

Em 28/12/2026 o dono jogou uma partida inteira na 5.4 diante da câmera, com o notebook ligado: 41 de 41 lances, dois roques, sem dúvida nem correção. Bateria nessa partida (câmera, gravação e envio ao notebook, brilho médio): de 71% para 69% em 7 minutos, com 1% em 2 min 31 s no único intervalo inteiro medido, o que daria umas 4 horas de carga cheia. É pouca amostra.

Falta conferir no aparelho: a bateria numa partida longa, com e sem o computador.

Não vieram, por tamanho: recortes de treino em `olho/` (uns 6 GB, refeitos por `sim.py`, `gera.py`, `geraq.py`, `p_dados.py` e `b_dados.py`; os últimos usam os quadros reais), a Maia em fp32 (`calib/quant.py` refaz a partir do repositório [maia-platform-frontend](https://github.com/CSSLab/maia-platform-frontend)) e o código do Stockfish. Esse último é a tag `sf_19`, sem alteração:

```
make build ARCH=x86-64-universal COMP=gcc EXTRALDFLAGS="-static -Wl,--allow-multiple-definition"
```

`calib/quant.py` e `puzzles/lichess.py` apontam para `/home/claude/terceiros`, onde ficavam esses repositórios; ajuste se for usar.

## Licenças

O código do projeto é AGPLv3 (`LICENSE`), escolha do dono em 28/12/2026. Stockfish é GPLv3, Maia-3 é AGPLv3, os sons do PyChess são GPLv3, os do Freesound são CC0, puzzles e aberturas do Lichess são CC0, fontes Grenze são OFL. Se o app for distribuído para outras pessoas, o código precisa ir junto.
