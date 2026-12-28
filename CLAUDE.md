# Chesslizer

App Android que lê um tabuleiro de xadrez de verdade pela câmera do celular, classifica os lances e revisa a partida. Tem um app irmão para Linux (Zorin OS), ligado ao celular pelo Wi-Fi. É usado com o celular num tripé. Versão atual: **5.6** (versionCode 19), de 28/12/2026.

Fale com o dono em português do Brasil. Entregue sempre os instaladores prontos e diga o que foi e o que não foi testado.

## Construir

```
bash prepara.sh     # uma vez: dependências, Electron e arquivos gerados
npm run apk         # Chesslizer.apk
npm run deb         # chesslizer_<versão>_amd64.deb (Z=0 na frente deixa rápido e maior, bom para teste)
npm test            # regras do seguidor de lances, sem câmera
TESTE=1 npm run apk # Chesslizer-teste.apk: app separado (br.chesslizer.teste), com inspeção ligada, sem tocar no app nem nos dados do usuário
```

Sem as ferramentas do Android instaladas, `SDK=<pasta>` aponta para uma cópia extraída dos pacotes `.deb`. `prepara.sh` também corrige os caminhos fixos dos scripts de `test/` e `olho/`. Rode de novo se a pasta mudar de lugar.

Para lançar uma versão, mude nos quatro lugares: `apk/AndroidManifest.xml` (versionCode e versionName), `versao` em `src/app.js`, `pcapp/shell/package.json` e `V=` em `pcapp/deb.sh` (junto com a data do metainfo).

**`apk/chave.jks` assina o app. Sem ela o Android recusa a atualização, e desinstalar apaga o progresso do usuário.** Se o arquivo faltar, `build.sh` para com um aviso; recupere a cópia em vez de criar outra. Não apague e não mande para repositório público (já está no `.gitignore`, portanto precisa de backup à parte). A senha fica em `apk/senha.txt`, também fora do git. SHA-256 do certificado começa com `5541d71a`.

## Mapa

Tudo é JavaScript sem framework, num WebView. Não edite `site/`, `pcapp/pc/` nem `apk/out/`: são gerados. A exceção é `site/puz.js`, o banco de puzzles, que só `puzzles/build.py` refaz.

| Onde | O que faz |
|---|---|
| `src/app.js` | telas, partida, câmera, fila de análise (`eng`), gravação (`gravar`) |
| `src/vision.js`, `malha.js`, `eye.js`, `segue.js`, `pos.js` | câmera: achar o tabuleiro e o lado das brancas, ler as peças, decidir o lance, posição montada |
| `src/review.js` | classificação dos lances e precisão |
| `src/resumo.js` | resumo da revisão, igual nos dois apps: texto, nota por parte da partida (abertura, tática, estratégia, final), momentos decisivos e desempenho. Só usa o que o motor já calculou |
| `src/partidas.js` | guarda as 300 últimas partidas, com lances, resultado, precisão e números do resumo; filtros e estatísticas. A análise é refeita ao abrir |
| `src/historico.js` | aba Partidas: totais, evolução, aberturas, lista com filtros e PGN. O notebook mostra a mesma tela pelo espelho |
| `src/filme.js`, `filme.css` | vídeo animado, gravação da câmera e a tela dos dois (WebCodecs e MP4 próprio) |
| `src/elo.js` | conversa com o notebook, vista do celular |
| `src/maia.js`, `bot.js` | bot: Maia-3 até 2450, Stockfish acima disso |
| `src/arrasta.js` | arrastar peça com o dedo. Só transforma o gesto em dois toques; as regras ficam em quem cuida do tabuleiro |
| `src/learn.js`, `lessons.js` | mentor Brasa e lições |
| `src/puzzle.js`, `forge.js` | puzzles, treino do dia e fábrica de puzzles novos |
| `src/sound.js`, `clock.js`, `save.js` | voz, bipe, vibração, cronômetro e progresso |
| `apk/src/` | `MainActivity.java` (ponte `window.Android`) e `Link.java` (HTTP e WebSocket na 47800, UDP na 47801) |
| `pcapp/src/` | página do notebook. `espelho.js` copia as telas do celular; `area.css` as arruma na tela larga |
| `pcapp/src/anota.js` | setas, casas marcadas e pré-jogadas do notebook: regras e mouse. `notebook.js` desenha e guarda no `localStorage`, por partida e lance |
| `pcapp/shell/` | janela Electron e processo do Stockfish (`main.js` só aceita comandos UCI de uma lista) |
| `pcapp/motor/` | Stockfish 19 nativo e rede completa |
| `gen.js`, `page.js`, `pcapp/monta.js` | geram `site/` e `pcapp/pc/` |
| `art/` | peças, tabuleiro e Brasa (SVG gerado por `pieces.py`, `scene.py`, `stone.py`) |
| `olho/` | treino das redes da câmera. Em uso: `eye.onnx` (de `net_v6.pt`), `grossa.onnx`, `fina.onnx`, `letra.onnx` |
| `nota/` | calibração das notas e da precisão com partidas reais (ver Precisão) |
| `calib/`, `puzzles/` | calibração do bot, conversão da Maia e montagem do banco de puzzles |

Um arquivo novo em `src/` precisa entrar na lista de `page.js` e numa tag em `src/index.html`. Se o notebook também usar, em `pcapp/monta.js` e `pcapp/src/index.html`.

### Celular e notebook

O celular manda; o notebook mostra e pede. Mensagens em JSON:
- celular para notebook: `estado`, `aviso`, `copia`, `motor` (pergunta se há Stockfish), `sf` (texto UCI), `video` (pedaço da gravação) e quadros JPEG em binário;
- notebook para celular: `{t:'faz', c:...}`, inclusive `motor`, `sf` e `video`. O limite de entrada no celular é 64 KB por mensagem.

Com o notebook ligado, `Elo.worker()` imita um Worker e a análise roda lá. Se a conexão cai, o celular volta ao Stockfish leve. O bot usa sempre o motor do celular, porque o rating foi calibrado nele.

### Consumo no celular

O dono quer o celular bem leve. Não aumente estes limites sem medir no aparelho:
- motor leve limitado por nós, não por tempo (`vai` e `NOS` em `app.js`): cerca de 30 mil por posição na partida e 84 mil na revisão, uma conta só por posição. Durante a partida ele não aprofunda nada por trás;
- a câmera não tem modo de descanso: chegou a existir na 5.3 e o dono mandou tirar, porque quer ver sempre ao vivo o que ela está vendo. Não reduza o ritmo da imagem nem da leitura.

Medido no moto g86: 16 lances gastavam 66 s de processador na 5.2 e gastam 12 s; a revisão de uma partida caiu de uns 2 minutos para menos de 20 s. A leitura da câmera gasta uns 2 núcleos o tempo todo; pedir menos imagens por segundo a ela não economizou nada. O notebook, quando conectado, continua com a análise completa.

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
```

`afere.js`, `ajusta.js` e `ajusta2.js` são da calibração antiga, com partidas da Maia contra ela mesma, e não valem mais como alvo.

## Decisões do dono

- O nome é Chesslizer. Tudo roda no celular, sem internet e sem conta.
- O relógio só passa a vez quando a câmera vê a peça mexer, nunca quando a voz fala.
- Bot é a Maia-3; análise é o Stockfish.
- Grade, tamanho das casas e lado das brancas são automáticos.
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
| `node olho/segue_u.js` (na raiz) | roque, en passant, promoção, lance inválido: 14 casos ok |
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

- O código é denso, com várias instruções por linha. Não ponha `//` no meio de uma linha; use `/* */`. Confira com `new vm.Script`.
- `app.js` roda dentro de um bloco. Para testes, o que precisa ser visto vai em `window.__app`.
- `camOff()` tem de zerar a calibração da lição. Esquecer isso causou o erro da tela Aprender na 5.1.
- O Java compila contra a API 23. Constantes mais novas vão como texto (`"relative_path"`).
- Codificadores de vídeo de celular pedem lados múltiplos de 16 (`filme.js` já corta).
- O Electron no Ubuntu 24.04 e Zorin 18 precisa do perfil AppArmor que o `postinst` instala.
- No Chromium aberto pode faltar H.264; o vídeo cai para VP9.

## Situação

A 5.6 (28/12/2026) levou o arrastar para o celular, com o dedo, em Jogar, Aprender e Puzzles (`src/arrasta.js`). No notebook nada mudou além do número da versão. Conferido no moto g86, com gestos de verdade pelo app de teste: partida com roque e um puzzle, com o celular deitado.

A 5.5.1 (28/12/2026) fez a peça subir na mão ao apertar o botão, levou o arrastar para Aprender e Puzzles no notebook e passou a marcar a casa só quando o clique termina. O celular só mudou num ponto: diz ao notebook de quem é a vez na lição (`data-vez` em `#lsB`).

A 5.5 (28/12/2026) trouxe setas, casas marcadas, arrastar peça e pré-jogadas no notebook, e a nota por parte da partida só com 4 lances ou mais. Também corrigiu os botões de navegar na revisão do notebook, que ignoravam o clique em cima do ícone.

A 5.4 (28/12/2026) trouxe a revisão mais completa, a aba Partidas e a revisão dos textos com o humanizer. Bot, câmera e leitura dos lances não mudaram.

Testado na 5.4: as partidas gravadas das partes 2, 3, 4 e 5 em tempo real no Chromium (196 de 196 lances) e, no moto g86, a revisão de `nota/sven.pgn` (97 lances em 27 s, só com o motor leve) e a aba Partidas. Não rodaram `elo4.py` e `elo9.py`, que pedem root.

Em 27/12/2026 a 5.3 foi testada no moto g86 5G (Android 17), pelo app separado `br.chesslizer.teste`, e no Zorin 18. Conferido no aparelho: câmera traseira achando o tabuleiro e o lado das brancas, imagem ao vivo no celular (20 por segundo) e no notebook (8 por segundo), tabuleiro parado sem lance fantasma, partidas contra o bot, revisão com os dois motores, notebook achado e pareado pelo Wi-Fi, codificador de vídeo e os dois vídeos salvos na galeria.

Em 28/12/2026 o dono jogou uma partida inteira na 5.4 diante da câmera, com o notebook ligado: 41 de 41 lances, dois roques, sem dúvida nem correção. Bateria nessa partida (câmera, gravação e envio ao notebook, brilho médio): de 71% para 69% em 7 minutos, com 1% em 2 min 31 s no único intervalo inteiro medido, o que daria umas 4 horas de carga cheia. É pouca amostra.

Falta conferir no aparelho: a bateria numa partida longa, com e sem o notebook.

Não vieram, por tamanho: recortes de treino em `olho/` (uns 6 GB, refeitos por `sim.py`, `gera.py`, `geraq.py`, `p_dados.py` e `b_dados.py`; os últimos usam os quadros reais), a Maia em fp32 (`calib/quant.py` refaz a partir do repositório [maia-platform-frontend](https://github.com/CSSLab/maia-platform-frontend)) e o código do Stockfish. Esse último é a tag `sf_19`, sem alteração:

```
make build ARCH=x86-64-universal COMP=gcc EXTRALDFLAGS="-static -Wl,--allow-multiple-definition"
```

`calib/quant.py` e `puzzles/lichess.py` apontam para `/home/claude/terceiros`, onde ficavam esses repositórios; ajuste se for usar.

## Licenças

O código do projeto é AGPLv3 (`LICENSE`), escolha do dono em 28/12/2026. Stockfish é GPLv3, Maia-3 é AGPLv3, puzzles e aberturas do Lichess são CC0, fontes Grenze são OFL. Se o app for distribuído para outras pessoas, o código precisa ir junto.
