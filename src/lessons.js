/* Lições do mentor. Cada passo é um destes:
   S  explicação       S(fen, texto, {ar:[setas], hl:[casas]})
   Q  pergunta         Q(fen, pergunta, [opções, a certa primeiro], porquê)
   T  tocar casas      T(fen, pedido, 'd4' (destinos legais da peça) ou [casas], porquê)
   M  achar o lance    M(fen, pedido, [lances certos] ou 'mate', porquê, dica, {lanceErrado: resposta, lanceQueServe: [resposta]})
   L  sequência        L(fen, pedido, 'e4 e5 ...', {índice: comentário}, fechamento)   quem joga é o lado do primeiro lance, ou o:'b'
   A  caminho          A(fen, pedido, 'all' (capturar todos os peões) ou casa, máximo de lances, porquê)
   P  jogar até o fim  P(fen, pedido, 'mate' ou 'promo', máximo de lances, porquê)
   Tudo aqui passa por test/lessons_check.py antes de entrar no app. */
(function (root) {
  const INI = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const f = x => !x ? null : x === 'ini' ? INI : x.split(' ').length > 2 ? x : x + ' - - 0 1';
  const S = (fen, x, o) => ({ t: 'say', fen: f(fen), x, ...o });
  const Q = (fen, x, a, why) => ({ t: 'quiz', fen: f(fen), x, a, why });
  const T = (fen, x, sq, why) => ({ t: 'tap', fen: f(fen), x, sq, why });
  const M = (fen, x, ok, why, hint, wrong) => ({ t: 'move', fen: f(fen), x, ok, why, hint, wrong });
  const L = (fen, x, line, note, why, o) => ({
    t: 'line',
    fen: f(fen),
    x,
    line,
    note: note || {},
    why,
    ...o
  });
  const A = (fen, x, goal, max, why) => ({ t: 'path', fen: f(fen), x, goal, max, why });
  const P = (fen, x, goal, max, why, hint) => ({ t: 'play', fen: f(fen), x, goal, max, why, hint });
  const U = (id, n, icon, about, lessons) => ({
    id,
    n,
    icon,
    about,
    lessons: lessons.map(([id2, n2, steps]) => ({ id: id + '-' + id2, n: n2, steps }))
  });

  const units = [
    U(
      'pecas',
      'As peças',
      'R',
      'Como cada uma anda e quanto vale.',
      [
        [
          'torre',
          'A torre',
          [
            S(
              '4k3/8/8/8/3R4/8/8/4K3 w',
              'Eu sou o Brasa. Vou te ensinar mostrando no tabuleiro, então pode errar à vontade. A torre anda em linha reta, para a frente, para trás e para os lados, quantas casas quiser.',
              { ar: ['d4d8', 'd4a4', 'd4h4', 'd4d1'] }
            ),
            S(
              '4k3/8/8/3p4/3R2P1/8/8/4K3 w',
              'Ela para quando encontra alguém. Se for peça sua, a torre fica uma casa antes. Se for do adversário, ela captura e ocupa a casa.',
              { ar: ['d4d5', 'd4f4'] }
            ),
            T(
              '4k3/8/8/3p4/3R2P1/8/8/4K3 w',
              'Toque em todas as casas para onde esta torre pode ir.',
              'd4',
              'A casa d5 entra na conta porque ali dá para capturar. A g4 não, porque o peão é seu.'
            ),
            A(
              '4k3/8/p6p/8/8/8/8/R3K3 w',
              'Capture os dois peões com a torre em 2 lances. Aqui só você joga.',
              'all',
              2,
              'Subiu pela coluna e atravessou pela fileira.'
            ),
            A(
              '4k3/7p/8/2p4p/8/8/2R5/4K3 w',
              'Agora são três peões em 3 lances.',
              'all',
              3,
              'Cada captura já deixou a torre na linha da próxima. É assim que ela rende.'
            ),
            Q(
              null,
              'Uma torre em d4 consegue chegar a qual destas casas em um lance, com o tabuleiro vazio?',
              ['d8', 'e5', 'f6', 'c2'],
              'Só d8 fica na mesma coluna ou fileira. As outras são diagonais ou nem isso.'
            )
          ]
        ],
        [
          'bispo',
          'O bispo',
          [
            S(
              '4k3/8/8/8/3B4/8/8/4K3 w',
              'O bispo anda pelas diagonais. Repare que ele nunca muda de cor: se nasceu na casa escura, vai morrer na casa escura.',
              { ar: ['d4a7', 'd4h8', 'd4a1', 'd4g1'] }
            ),
            T(
              '4k3/8/5p2/8/3B4/8/1P6/4K3 w',
              'Para onde este bispo pode ir? Toque em todas as casas.',
              'd4',
              'O peão de b2 é seu e fecha o caminho para a1. O de f6 pode ser capturado, mas o bispo não passa por cima dele.'
            ),
            A(
              '4k3/2p5/8/p7/8/8/3B4/4K3 w',
              'Capture os dois peões em 2 lances.',
              'all',
              2,
              'De d2 para a5, e de a5 para c7. Dois peões na mesma cor de casa.'
            ),
            Q(
              '4k3/8/8/8/8/8/8/2B1K3 w',
              'Este bispo está numa casa escura. Quantos lances ele leva para chegar a uma casa clara?',
              ['Nunca chega', '1 lance', '2 lances', '3 lances'],
              'Por isso o par de bispos vale tanto: um cobre as claras, o outro cobre as escuras.'
            )
          ]
        ],
        [
          'dama',
          'A dama',
          [
            S(
              '4k3/8/8/8/3Q4/8/8/4K3 w',
              'A dama junta a torre e o bispo numa peça só. Anda reto ou na diagonal, quanto quiser.',
              { ar: ['d4d8', 'd4h8', 'd4h4', 'd4g1', 'd4d1', 'd4a1', 'd4a4', 'd4a7'] }
            ),
            A(
              '4k3/8/1p3p2/8/8/1p6/8/3QK3 w',
              'Capture os três peões em 3 lances.',
              'all',
              3,
              'Uma diagonal, uma coluna, uma fileira.'
            ),
            M(
              'r3k3/pp6/8/3n4/8/8/8/3QK3 w',
              'Uma peça preta está de graça. Capture com a dama.',
              ['d1d5'],
              'Ninguém defendia o cavalo de d5.',
              'Olhe a coluna da dama.'
            ),
            S(
              'ini',
              'Um aviso de quem já viu muito iniciante sofrer: não saia com a dama cedo. Ela vale muito, então todo mundo corre atrás dela, e você perde tempo fugindo.',
              { hl: ['d1'] }
            ),
            Q(
              null,
              'Por que não vale a pena sair com a dama nos primeiros lances?',
              [
                'As peças do adversário ganham tempo atacando ela',
                'A dama não pode sair antes do roque',
                'Ela só anda uma casa no começo'
              ],
              'Cada ataque à dama é um lance de graça para o outro lado desenvolver uma peça.'
            )
          ]
        ],
        [
          'cavalo',
          'O cavalo',
          [
            S(
              '4k3/8/8/8/3N4/8/8/4K3 w',
              'O cavalo anda em L: duas casas para um lado e uma para o outro. E ele pula por cima de quem estiver no caminho.',
              { ar: ['d4e6', 'd4f5', 'd4f3', 'd4e2', 'd4c2', 'd4b3', 'd4b5', 'd4c6'] }
            ),
            T(
              '4k3/8/8/8/3N4/8/8/4K3 w',
              'Toque nas oito casas que este cavalo alcança.',
              'd4',
              'No meio do tabuleiro ele tem oito saídas. Num canto, só duas.'
            ),
            T(
              'ini',
              'Na posição inicial, para onde o cavalo de g1 pode ir?',
              'g1',
              'Ele é a única peça que sai antes dos peões, porque pula. A casa e2 está ocupada por um peão seu.'
            ),
            A(
              '4k3/8/8/8/8/8/8/1N2K3 w',
              'Leve o cavalo de b1 até d5 em 2 lances.',
              'd5',
              2,
              'b1, c3, d5. Esse caminho aparece em muitas aberturas.'
            ),
            A(
              '4k3/8/8/3p4/8/2p5/8/1N2K3 w',
              'Capture os dois peões em 2 lances.',
              'all',
              2,
              'O cavalo é péssimo para correr longe e ótimo em espaço curto.'
            ),
            Q(
              null,
              'O cavalo está numa casa clara. Depois de um lance, ele cai numa casa…',
              ['escura, sempre', 'clara, sempre', 'de qualquer cor'],
              'A cada lance o cavalo troca de cor. Isso ajuda muito na hora de calcular.'
            )
          ]
        ],
        [
          'rei',
          'O rei e o xeque',
          [
            S(
              '4k3/8/8/8/3K4/8/8/8 w',
              'O rei anda uma casa por vez, para qualquer lado. Só não pode entrar numa casa atacada.',
              { ar: ['d4d5', 'd4e5', 'd4e4', 'd4e3', 'd4d3', 'd4c3', 'd4c4', 'd4c5'] }
            ),
            T(
              '4k3/8/8/8/3r4/8/8/4K3 w',
              'A torre preta controla a coluna d. Para onde o rei de e1 pode ir?',
              'e1',
              'As casas d1 e d2 estão na mira da torre.'
            ),
            S(
              '4k3/8/8/8/8/2b5/1P6/4K3 w',
              'Rei atacado é xeque, e você tem de resolver na hora. Há três saídas: capturar quem ataca, colocar uma peça na frente ou fugir com o rei.',
              { ar: ['c3e1'], hl: ['e1'] }
            ),
            M(
              '4k3/8/8/8/8/2b5/1P6/4K3 w',
              'Você está em xeque. Capture quem ataca.',
              ['b2c3'],
              'Peão captura na diagonal. O bispo sumiu e o xeque também.',
              'Tem um peão bem ao lado do bispo.',
              {
                e1d1: 'Fugir resolve o xeque, mas você deixou passar um bispo de graça.',
                e1e2: 'Fugir resolve o xeque, mas você deixou passar um bispo de graça.',
                e1f1: 'Fugir resolve o xeque, mas você deixou passar um bispo de graça.',
                e1f2: 'Fugir resolve o xeque, mas você deixou passar um bispo de graça.'
              }
            ),
            M(
              '4r1k1/8/8/8/8/8/3B1P2/4K3 w',
              'Xeque da torre. Use o bispo como escudo.',
              ['d2e3'],
              'O bispo entrou no meio da linha e o rei ficou protegido.',
              'O bispo precisa parar na coluna e.'
            ),
            M(
              '6k1/8/8/8/8/8/3P1P2/r3K3 w',
              'Outro xeque. Desta vez só dá para fugir.',
              ['e1e2'],
              'Na primeira fileira a torre alcança tudo. Subir uma casa resolveu.',
              'Saia da primeira fileira.'
            )
          ]
        ],
        [
          'peao',
          'O peão',
          [
            S(
              '4k3/8/8/8/8/8/4P3/4K3 w',
              'O peão anda uma casa para a frente. No primeiro lance dele, pode andar duas. Nunca volta.',
              { ar: ['e2e3', 'e2e4'] }
            ),
            S(
              '4k3/8/8/8/3p1p2/4P3/8/4K3 w',
              'Para capturar ele muda o jeito: só na diagonal, uma casa à frente.',
              { ar: ['e3d4', 'e3f4'] }
            ),
            T(
              '4k3/8/8/8/3p1p2/4P3/8/4K3 w',
              'Para onde o peão de e3 pode ir?',
              'e3',
              'Duas capturas na diagonal e um passo reto.'
            ),
            M(
              '7k/4P3/8/8/8/8/8/4K3 w',
              'O peão que chega à última fileira vira outra peça. Faça uma dama.',
              ['e7e8q'],
              'Promoção. Quase sempre se escolhe a dama, que vale mais.',
              'Empurre o peão.'
            ),
            S(
              '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
              'Falta a regra mais esquisita, o en passant. O peão preto acabou de andar duas casas e parou ao lado do seu. Você pode capturar como se ele tivesse andado só uma.',
              { ar: ['e5d6'], hl: ['d5'] }
            ),
            M(
              '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
              'Capture en passant.',
              ['e5d6'],
              'O seu peão vai para d6 e o de d5 sai do tabuleiro. Só vale no lance seguinte, depois a chance acaba.',
              'O seu peão vai para a casa que o outro pulou.'
            )
          ]
        ],
        [
          'roque',
          'O roque',
          [
            S(
              'r3k2r/pppq1ppp/2npbn2/4p3/4P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1',
              'O roque é o único lance que mexe duas peças. O rei anda duas casas na direção da torre, e a torre pula para o outro lado dele.',
              { ar: ['e1g1', 'h1f1'] }
            ),
            M(
              'r3k2r/pppq1ppp/2npbn2/4p3/4P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1',
              'Faça o roque pequeno. Mexa o rei de e1 para g1.',
              ['e1g1'],
              'O rei ficou atrás dos peões e a torre entrou no jogo.',
              'O rei anda duas casas para o lado da torre de h1.'
            ),
            M(
              'r3k2r/pppq1ppp/2npbn2/4p3/4P3/2NPBN2/PPPQ1PPP/R3K2R w KQkq - 0 1',
              'Agora o roque grande, para o outro lado.',
              ['e1c1'],
              'O rei vai a c1 e a torre a d1.',
              'Duas casas na direção da torre de a1.'
            ),
            S(
              '4k3/8/8/8/8/5r2/8/4K2R w K - 0 1',
              'Não pode rocar se o rei ou aquela torre já se mexeu, se há peça no meio, ou se o rei está em xeque. O rei também não pode passar por casa atacada.',
              { ar: ['f3f1'], hl: ['f1'] }
            ),
            Q(
              '4k3/8/8/8/8/5r2/8/4K2R w K - 0 1',
              'As brancas podem fazer o roque pequeno aqui?',
              [
                'Não, o rei passaria por f1, que está atacada',
                'Sim, não há peça no caminho',
                'Sim, porque o rei não está em xeque'
              ],
              'A torre preta controla a coluna f. O rei não pode passar por ali.'
            )
          ]
        ],
        [
          'valor',
          'Quanto vale cada peça',
          [
            S(
              '4k3/8/8/8/8/8/8/RNBQK3 w',
              'Peão vale 1. Cavalo e bispo, 3. Torre, 5. Dama, 9. O rei não tem preço, porque sem ele acabou.',
              { hl: ['a1', 'b1', 'c1', 'd1'] }
            ),
            M(
              '4k3/8/8/2r1n3/3P4/8/8/4K3 w',
              'O peão pode capturar duas peças. Pegue a mais valiosa.',
              ['d4c5'],
              'Torre vale 5, cavalo vale 3.',
              'Compare torre com cavalo.',
              { d4e5: 'Capturou o cavalo, que vale 3. A torre ali do lado valia 5.' }
            ),
            Q(
              null,
              'O adversário oferece uma torre em troca do seu cavalo e de um peão. Aceita?',
              ['Aceito: ganho 5 e entrego 4', 'Recuso: entrego duas peças', 'Tanto faz, dá empate'],
              'Cavalo 3 mais peão 1 dá 4. Você sai com um ponto de lucro.'
            ),
            M(
              '3r2k1/5ppp/2p5/3n4/8/8/3R1PPP/3R2K1 w',
              'O cavalo de d5 tem dois defensores: o peão e a torre. Capturar com a torre daria prejuízo. Faça um lance que abra uma casa para o seu rei.',
              ['h2h3', 'g2g3', 'h2h4', 'f2f3', 'g2g4', 'f2f4'],
              'Boa. Conte atacantes e defensores antes de capturar. Evita muito desastre.',
              'Mexa um peão perto do seu rei.',
              { d2d5: 'Você entrega 5 pelo cavalo, que vale 3. O peão de c6 recaptura.' }
            )
          ]
        ]
      ]
    ),
    U(
      'mates',
      'Xeque-mate',
      'Q',
      'Os desenhos que terminam a partida.',
      [
        [
          'oque',
          'Xeque, mate ou empate',
          [
            S(
              '4R1k1/5ppp/8/8/8/8/8/4K3 b',
              'Xeque-mate é o xeque sem saída. Não dá para capturar, nem bloquear, nem fugir.',
              { ar: ['e8g8'], hl: ['g8'] }
            ),
            Q(
              '4R1k1/5pp1/8/8/8/8/8/4K3 b',
              'E aqui, o que é?',
              ['Só xeque, o rei foge para h7', 'Xeque-mate', 'Empate'],
              'Faltou o peão em h7. A casa vazia salva o rei.'
            ),
            S(
              '7k/5Q2/6K1/8/8/8/8/8 b',
              'Este é o afogamento. As pretas não estão em xeque, mas não têm nenhum lance legal. A partida empata, mesmo com você cheio de peças.',
              { hl: ['h8'] }
            ),
            Q(
              '7k/5Q2/6K1/8/8/8/8/8 b',
              'Você joga de brancas e estava com uma dama a mais. Qual é o resultado?',
              ['Empate', 'Vitória das brancas', 'Vitória das pretas'],
              'Dói, eu sei. Quando estiver ganhando fácil, confira se o outro rei ainda tem para onde ir.'
            ),
            M(
              '7k/8/6K1/8/8/8/5Q2/8 w',
              'Mesmo rei, com a dama mais longe. Dê o mate, sem afogar.',
              'mate',
              'Xeque-mate. O seu rei tirou as casas de fuga e a dama terminou.',
              'Procure um xeque na última fileira ou colado no rei preto, com o seu rei protegendo.'
            )
          ]
        ],
        [
          'corredor',
          'Mate do corredor',
          [
            S(
              '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w',
              'O rei preto rocou e está seguro atrás dos três peões. Seguro demais: eles também fecham a saída.',
              { hl: ['f7', 'g7', 'h7'] }
            ),
            M(
              '6k1/5ppp/8/8/8/8/5PPP/3R2K1 w',
              'Dê o mate.',
              'mate',
              'A torre domina a última fileira e os próprios peões prendem o rei.',
              'Leve a torre até a última fileira.'
            ),
            M(
              '3r2k1/5ppp/8/8/8/8/5PPP/3RR1K1 w',
              'Agora há uma torre na defesa. Mesmo assim tem mate.',
              'mate',
              'A torre que defendia sumiu, e a sua ocupou o lugar dela já com xeque.',
              'Quem defende a última fileira pode ser capturado.',
              { e1e8: 'A torre preta captura em e8 e o mate some.' }
            ),
            L(
              '1r4k1/5ppp/8/8/8/8/4QPPP/4R1K1 w',
              'Entregue a dama para abrir a última fileira. São dois lances seus.',
              'Qe8+ Rxe8 Rxe8#',
              { 0: 'Dama por torre parece loucura. Mas o defensor foi obrigado a sair de b8.' },
              'O defensor capturou a dama e a sua segunda torre deu o mate.'
            ),
            Q(
              '3r2k1/5ppp/8/8/8/8/R4PPP/6K1 w',
              'Agora o perigo é seu: as pretas ameaçam Td1 mate. Qual lance resolve?',
              ['h3, para o rei ter uma saída', 'Ta7, atacando a sétima fileira', 'Ta5, melhorando a torre'],
              'Um passo de peão custa um lance e salva muitas partidas. Aqui no app eu vou te lembrar disso.'
            )
          ]
        ],
        [
          'escada',
          'A escada de duas torres',
          [
            S(
              '8/8/4k3/8/R7/1R6/8/6K1 w',
              'Duas torres dão mate sozinhas. Uma fecha uma fileira, a outra dá xeque na seguinte, e o rei vai sendo empurrado até a borda.',
              { ar: ['a4h4', 'b3b5'] }
            ),
            M(
              '4k3/R7/8/8/8/8/1R6/6K1 w',
              'A sétima fileira já está fechada. Termine.',
              'mate',
              'Uma torre fecha a sétima fileira e a outra dá xeque na oitava.',
              'A torre de b2 está livre para dar xeque.'
            ),
            L(
              '8/4k3/R7/1R6/8/8/8/6K1 w',
              'Faltam dois degraus. Dê os dois xeques na ordem certa.',
              'Rb7+ Kd8 Ra8#',
              { 0: 'O rei teve de recuar para a última fileira.' },
              'Fechou a sétima, deu mate na oitava.'
            ),
            P(
              '8/8/8/4k3/8/R7/1R6/6K1 w',
              'Agora você contra o computador. Dê o mate com as duas torres. Se o rei chegar perto de uma torre, leve ela para o outro lado do tabuleiro.',
              'mate',
              16,
              'Mate dado só com as duas torres.',
              'Uma torre fecha a fileira ao lado do rei, a outra dá xeque.'
            )
          ]
        ],
        [
          'beijo',
          'Dama colada no rei',
          [
            S(
              '3k4/8/3K4/8/Q7/8/8/8 w',
              'Dama e rei trabalham em dupla. A dama encosta no rei adversário e o seu rei protege a dama, para ela não ser capturada.',
              { ar: ['a4d7'], hl: ['d6'] }
            ),
            M(
              '3k4/8/3K4/8/Q7/8/8/8 w',
              'Dê o mate.',
              'mate',
              'O rei branco protege a dama e tira as casas de fuga.',
              'A casa colada no rei preto, na frente do seu rei.'
            ),
            M(
              'k7/8/1K6/8/8/8/8/5Q2 w',
              'No canto o desenho é outro: a dama pode ficar longe. Dê o mate.',
              'mate',
              'No canto o rei tem poucas casas, e o seu rei já cobre duas delas.',
              'Tente a última fileira.'
            ),
            Q(
              'k7/8/1K6/8/8/8/8/2Q5 w',
              'Cuidado agora. Qual destes lances joga a vitória fora?',
              ['Dc7, porque afoga o rei', 'Dc8, porque a dama fica longe', 'Dh1, porque sai da coluna'],
              'Com a dama em c7 o rei preto não está em xeque e não tem casa. Empate.'
            )
          ]
        ],
        [
          'pastor',
          'O mate do pastor',
          [
            S(
              'ini',
              'Quatro lances e acabou. O alvo é f7, a casa mais fraca das pretas, porque só o rei a defende.',
              { hl: ['f7'] }
            ),
            L(
              'ini',
              'Jogue o mate do pastor de brancas: peão do rei, dama em h5 e bispo em c4.',
              'e4 e5 Qh5 Nc6 Bc4 Nf6 Qxf7#',
              {
                0: 'Abriu caminho para a dama e o bispo.',
                2: 'A dama mira f7 e também o peão de e5.',
                4: 'Duas peças em cima de f7. As pretas não viram.'
              },
              'O bispo protege a dama, e o rei não tem casa.'
            ),
            S(
              'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
              'Funciona uma vez com cada pessoa. Quem conhece defende f7 e ainda ganha tempo em cima da sua dama. Agora você está de pretas e o mate vem no próximo lance.',
              { ar: ['h5f7', 'c4f7'] }
            ),
            M(
              'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3',
              'Defenda o mate. O melhor lance ainda ataca a dama.',
              ['g7g6'],
              'A dama tem de fugir, e você ganhou um tempo. Depois vem Cf6 com calma.',
              'Um peão pode expulsar a dama.',
              {
                g8f6: 'Ataca a dama, mas Dxf7 é mate. Era essa a armadilha.',
                d8e7: ['Defende também. Só que g6 defende e ainda faz a dama correr.'],
                d8f6: ['Defende, mas deixa a sua dama exposta. Com g6 quem corre é a dama branca.']
              }
            ),
            Q(
              null,
              'Depois de sobreviver ao mate do pastor, por que você está melhor?',
              [
                'O adversário gastou lances com a dama',
                'Porque f7 ficou protegida para sempre',
                'Porque as brancas não podem mais rocar'
              ],
              'Ela saiu cedo e vai passar a abertura fugindo.'
            )
          ]
        ],
        [
          'sufocado',
          'Mate sufocado',
          [
            S(
              '6rk/6pp/8/6N1/8/8/8/6K1 w',
              'O rei preto está cercado pelas próprias peças. Qualquer outro xeque dava para bloquear, mas o cavalo pula.',
              { hl: ['g8', 'g7', 'h7'] }
            ),
            M(
              '6rk/6pp/8/6N1/8/8/8/6K1 w',
              'Dê o mate com o cavalo.',
              'mate',
              'Mate sufocado. O rei morreu sem ar.',
              'Que casa ataca h8?'
            ),
            L(
              '5rk1/5Npp/8/8/2Q5/8/8/6K1 w',
              'Este é famoso, tem mais de 500 anos. Você vai entregar a dama para o rei se trancar sozinho.',
              'Nh6+ Kh8 Qg8+ Rxg8 Nf7#',
              {
                0: 'Xeque duplo, do cavalo e da dama. Só resta ir para o canto.',
                2: 'A dama se joga na frente do rei. Ele não pode capturar porque o cavalo protege.'
              },
              'A torre capturou e tapou a última casa. O cavalo voltou para f7.'
            )
          ]
        ],
        [
          'legal',
          'O mate de Légal',
          [
            S(
              'rn1qkbnr/ppp2p1p/3p2p1/4p3/2B1P1b1/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 0 5',
              'O bispo de g4 prende o cavalo de f3 na frente da dama. Parece que ele não pode sair dali. Pode, se o que vem depois for mate.',
              { ar: ['g4d1'], hl: ['f3'] }
            ),
            L(
              'ini',
              'Jogue a partida desde o começo, de brancas. Primeiro o peão do rei, depois o cavalo de g1, o bispo em c4 e o cavalo de b1.',
              'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#',
              {
                4: 'Bispo mirando f7. Falta o cavalo de b1.',
                6: 'As pretas gastaram um lance com g6. Olhe bem para e5.',
                8: 'O cavalo sai e larga a dama. Se o bispo capturar, vem mate.',
                10: 'Só existe uma casa para o rei.'
              },
              'Três peças leves deram o mate enquanto o bispo preto comemorava a dama.'
            ),
            Q(
              'rn1qkbnr/ppp2p1p/3p2p1/4N3/2B1P1b1/2N5/PPPP1PPP/R1BQK2R b KQkq - 0 5',
              'As pretas não precisam cair. Qual resposta perde menos?',
              ['dxe5, e as brancas ganham só um peão', 'Bxd1, ganhando a dama', 'h6, atacando a casa g5'],
              'Depois de dxe5, a dama branca captura o bispo de g4. Um peão de prejuízo é bem melhor que levar mate.'
            )
          ]
        ],
        [
          'damarei',
          'Rei e dama contra rei',
          [
            S(
              '8/8/8/4k3/8/8/8/3QK3 w',
              'Você vai cair neste final muitas vezes. A dama sozinha não dá mate: ela diminui o espaço do rei preto, e o seu rei vem ajudar.',
              { hl: ['e5'] }
            ),
            S(
              '8/8/8/4k3/8/2Q5/8/4K3 b',
              'O jeito mais fácil: coloque a dama a um salto de cavalo do rei preto e copie os passos dele. Se ele vai para a direita, a dama vai para a direita.',
              { ar: ['c3e5'] }
            ),
            Q(
              '7k/4Q3/8/8/8/8/8/K7 w',
              'O rei preto chegou ao canto e só anda entre h8 e g8. O que fazer agora?',
              [
                'Deixar a dama parada e trazer o rei branco',
                'Dama para f7, mais perto do rei',
                'Dar xeque sem parar'
              ],
              'Com a dama em f7 o rei fica sem casa e sem xeque: empate por afogamento. No canto, pare de copiar os passos dele.'
            ),
            P(
              '8/8/8/4k3/8/8/8/3QK3 w',
              'Sua vez. Dê o mate no computador em até 25 lances e não afogue o rei.',
              'mate',
              25,
              'Mate dado. Com treino, isso sai em menos de dez lances.',
              'Feche o rei numa caixa com a dama, depois traga o seu rei.'
            )
          ]
        ],
        [
          'torrerei',
          'Rei e torre contra rei',
          [
            S(
              '4k3/8/4K3/8/8/8/8/7R w',
              'Com torre é parecido, só que o seu rei trabalha mais. Os dois reis precisam ficar frente a frente, com uma casa no meio.',
              { ar: ['h1h8'], hl: ['e6', 'e8'] }
            ),
            M(
              '4k3/8/4K3/8/8/8/8/7R w',
              'Os reis estão frente a frente. Dê o mate.',
              'mate',
              'O seu rei cobre as três casas de fuga e a torre fecha a fileira.',
              'Xeque na última fileira.'
            ),
            L(
              '3k4/8/4K3/8/8/8/8/7R w',
              'Quase. O rei preto está um passo ao lado, e o xeque em h8 deixaria ele fugir para c7. Feche a coluna c com a torre e espere ele voltar.',
              'Rc1 Ke8 Rc8#',
              { 0: 'Sem a coluna c, só sobrou e8, bem na frente do seu rei.' },
              'Você só esperou, e o rei andou para o mate.'
            ),
            P(
              '8/8/8/3k4/8/3K4/7R/8 w',
              'Agora inteiro, contra o computador, em até 40 lances. Se o rei atacar a torre, leve ela para longe na mesma linha.',
              'mate',
              40,
              'Mate dado. Este é mais demorado que o da dama, porque o rei precisa ajudar em todos os lances.',
              'Corte o rei com a torre, traga o seu rei e dê xeque quando os dois estiverem frente a frente.'
            )
          ]
        ]
      ]
    ),
    U(
      'taticas',
      'Táticas',
      'N',
      'Golpes curtos que ganham peças.',
      [
        [
          'semdefesa',
          'Peça sem defesa',
          [
            S(
              '6k1/5ppp/8/3r4/8/1B6/5PPP/6K1 w',
              'Antes de qualquer golpe bonito, faça a pergunta chata: tem peça solta? Muita partida de amador se decide aí.',
              { hl: ['d5'] }
            ),
            M(
              '6k1/5ppp/8/3r4/8/1B6/5PPP/6K1 w',
              'Ganhe material.',
              ['b3d5'],
              'A torre estava solta na diagonal do bispo.',
              'Olhe a diagonal do bispo.'
            ),
            M(
              'r1bqk2r/pppp1ppp/2n5/2b1p3/4n3/2NP1N2/PPP2PPP/R1BQKB1R w KQkq - 0 6',
              'Tem um cavalo preto largado no meio. Capture.',
              ['d3e4', 'c3e4'],
              'Peça inteira de lucro.',
              'O cavalo de e4 é atacado por duas peças suas.'
            ),
            T(
              'rnbqkbnr/pp3ppp/2p5/3pp3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 w kq - 0 4',
              'Agora o contrário. Qual peça sua está atacada por um peão?',
              ['c4'],
              'O peão de d5 ataca o bispo. Quando um peão ataca uma peça, quase sempre ela tem de sair.'
            ),
            Q(
              null,
              'O adversário acabou de jogar. Qual é a primeira coisa a olhar?',
              ['O que esse lance está ameaçando', 'Qual peça minha é mais bonita', 'Se já dá para rocar'],
              'Pergunte isso em todo lance, até virar costume.'
            )
          ]
        ],
        [
          'garfo',
          'O garfo',
          [
            S(
              'r3k3/2N5/8/8/8/8/8/4K3 b',
              'Garfo é uma peça atacando duas ao mesmo tempo. Aqui o cavalo dá xeque no rei e mira a torre. O rei foge, a torre fica.',
              { ar: ['c7e8', 'c7a8'] }
            ),
            M(
              'r3k3/8/8/3N4/8/8/6PP/4K3 w',
              'Faça o garfo com o cavalo.',
              ['d5c7'],
              'Xeque e torre no mesmo pulo.',
              'De qual casa o cavalo ataca a8 e e8?'
            ),
            M(
              '2q1k3/8/8/8/4N3/8/8/4K3 w',
              'Outro garfo, este no rei e na dama.',
              ['e4d6'],
              'Rei e dama no mesmo garfo. Não aparece todo dia.',
              'Uma casa que ataca c8 e e8.'
            ),
            M(
              '6k1/5ppp/8/2r1r3/8/3P3P/5PPK/8 w',
              'Peão também dá garfo. Ataque duas peças de uma vez.',
              ['d3d4'],
              'Duas torres na mira de um peão. Uma delas vai cair.',
              'Avance o peão entre as duas.'
            ),
            M(
              '6k1/5pp1/7p/r7/8/8/5PPP/3Q2K1 w',
              'A dama também dá garfo, e de longe. Dê xeque atacando a torre.',
              ['d1d8'],
              'O rei sai para h7 e a dama volta para buscar a torre em a5.',
              'Xeque na última fileira.'
            )
          ]
        ],
        [
          'cravada',
          'A cravada',
          [
            S(
              '4k3/8/8/4n3/8/8/3K4/4R3 b',
              'O cavalo preto não pode sair, porque atrás dele está o rei. Isso é uma cravada.',
              { ar: ['e1e8'], hl: ['e5'] }
            ),
            Q(
              '4k3/8/8/4n3/8/8/3K4/4R3 b',
              'O cavalo de e5 pode dar xeque em f3?',
              [
                'Não, sair dali deixaria o próprio rei em xeque',
                'Sim, xeque vale mais que cravada',
                'Sim, porque o cavalo pula'
              ],
              'Nenhum lance pode deixar o próprio rei em xeque.'
            ),
            M(
              '4k3/8/5p2/4n3/8/3P4/3K4/4R3 w',
              'O cavalo está cravado e defendido por um peão. Ataque ele com algo barato.',
              ['d3d4'],
              'Peça cravada não foge. No próximo lance o peão captura.',
              'Use o peão.',
              {
                e1e5: 'Você entrega a torre, o peão de f6 recaptura. O cavalo não vai fugir, então dá para atacar com calma.'
              }
            ),
            M(
              'r1bqkbnr/ppp2ppp/2np4/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 1 4',
              'Agora de pretas. Crave o cavalo de f3 na dama branca.',
              ['c8g4'],
              'Essa cravada é relativa: o cavalo até pode sair, mas perde a dama. Você viu no mate de Légal quando isso dá errado.',
              'O bispo de c8 tem a diagonal aberta.'
            )
          ]
        ],
        [
          'espeto',
          'O espeto',
          [
            S(
              '8/8/8/q2k3R/8/8/6K1/8 b',
              'O espeto é a cravada ao contrário: a peça mais valiosa está na frente. Ela sai e você captura quem estava atrás.',
              { ar: ['h5a5'] }
            ),
            M(
              '8/8/8/q2k4/8/8/6K1/7R w',
              'Espete o rei e ganhe a dama.',
              ['h1h5'],
              'O rei é obrigado a sair e a dama cai.',
              'Rei e dama estão na mesma fileira.'
            ),
            M(
              '8/6q1/8/4k3/8/8/7K/2B5 w',
              'O mesmo golpe na diagonal.',
              ['c1b2'],
              'De b2 o bispo atravessa o rei e chega na dama de g7.',
              'Coloque o bispo na diagonal grande.'
            ),
            Q(
              null,
              'Qual é a diferença entre cravada e espeto?',
              [
                'Na cravada a peça valiosa está atrás; no espeto, na frente',
                'A cravada é só com torre e o espeto é só com bispo',
                'O espeto só funciona com xeque'
              ],
              'Torre, bispo e dama fazem os dois.'
            )
          ]
        ],
        [
          'descoberto',
          'Ataque descoberto',
          [
            S(
              '1q2k3/8/8/8/8/4B3/8/4RK2 w',
              'O bispo está na frente da torre. Quando ele sai, a torre dá xeque. E o bispo ganha um lance de graça para fazer o que quiser.',
              { ar: ['e1e8'], hl: ['e3'] }
            ),
            M(
              '1q2k3/8/8/8/8/4B3/8/4RK2 w',
              'Tire o bispo com xeque e ataque a dama de b8.',
              ['e3f4', 'e3a7'],
              'As pretas precisam resolver o xeque, e a dama fica para você.',
              'Qual casa do bispo mira b8?'
            ),
            L(
              'r5k1/5ppp/8/8/3q4/3B4/5PPP/3Q2K1 w',
              'A sua dama olha para a dama preta, com o bispo no meio. Tire o bispo de um jeito que as pretas não possam ignorar.',
              'Bxh7+ Kxh7 Qxd4',
              { 0: 'Xeque. As pretas gastam o lance com o rei.' },
              'Um bispo por uma dama e um peão.'
            ),
            Q(
              null,
              'O que faz o ataque descoberto ser tão forte?',
              ['São duas ameaças num lance só', 'Ele sempre dá mate', 'O adversário não pode capturar nada'],
              'O outro lado só tem um lance para responder às duas.'
            )
          ]
        ],
        [
          'duplo',
          'O xeque duplo',
          [
            S(
              '4k3/8/3N4/8/8/8/8/4RK2 b',
              'Quando a peça que sai da frente também dá xeque, são dois ao mesmo tempo. Não adianta capturar nem bloquear, porque sobra o outro. O rei tem de andar.',
              { ar: ['d6e8', 'e1e8'] }
            ),
            L(
              'rnb1kb1r/pp3ppp/2p5/4q3/4n3/3Q4/PPPB1PPP/2KR1BNR w kq - 0 9',
              'Réti jogou isto em Viena, em 1910. Dê mate em três, começando pelo lance mais absurdo.',
              'Qd8+ Kxd8 Bg5+ Kc7 Bd8#',
              { 0: 'Dama entregue. O rei é obrigado a pegar.', 2: 'Bispo e torre dão xeque juntos.' },
              'Se o rei tivesse ido para e8, a torre dava mate em d8.'
            ),
            Q(
              null,
              'Contra um xeque duplo, o que dá para fazer?',
              ['Só mexer o rei', 'Capturar uma das peças', 'Colocar uma peça na frente'],
              'Capturar ou bloquear resolve um xeque e deixa o outro.'
            )
          ]
        ],
        [
          'defensor',
          'Tirar o defensor',
          [
            S(
              '6k1/5ppp/5n2/3b2B1/8/8/5PPP/3R2K1 w',
              'O bispo de d5 parece seguro, mas quem segura ele é o cavalo de f6. Sem o cavalo, cai.',
              { ar: ['f6d5'], hl: ['f6', 'd5'] }
            ),
            L(
              '6k1/5ppp/5n2/3b2B1/8/8/5PPP/3R2K1 w',
              'Elimine o defensor e colha a peça.',
              'Bxf6 gxf6 Rxd5',
              { 0: 'Bispo por cavalo, troca igual. Só que o bispo de d5 ficou órfão.' },
              'Trocou 3 por 3 e ganhou mais 3.'
            ),
            M(
              '3q2k1/5ppp/8/8/8/8/4QPPP/4R1K1 w',
              'A dama preta é a única que cuida da última fileira. Obrigue ela a sair de lá.',
              ['e2e8'],
              'A dama preta captura, a sua torre recaptura e é mate.',
              'Você já viu esse golpe no mate do corredor.'
            ),
            Q(
              null,
              'Como achar esse tipo de golpe numa partida?',
              [
                'Procurando peças que defendem duas coisas ou defendem sozinhas',
                'Trocando tudo o que der',
                'Atacando sempre com peões'
              ],
              'Tire o defensor único e a peça cai. Se ele cuida de duas coisas, force ele a escolher uma.'
            )
          ]
        ],
        [
          'mista',
          'Misturado',
          [
            S('ini', 'Na partida ninguém avisa se é garfo ou cravada. Aqui também não vou avisar.', {}),
            M(
              '3r2k1/r4ppp/8/4N3/8/7P/5PP1/6K1 w',
              'Brancas jogam e ganham material.',
              ['e5c6'],
              'Garfo nas duas torres.',
              'O cavalo tem uma casa que ataca as duas torres.'
            ),
            M(
              '6k1/pp3ppp/8/8/3r4/8/PPP2PPP/R3R1K1 w',
              'Brancas jogam. Dá para terminar agora.',
              'mate',
              'Corredor outra vez. Esse desenho volta sempre.',
              'Olhe a última fileira.'
            ),
            M(
              '5k2/2b2p2/8/8/3K4/8/8/6Q1 b',
              'Agora de pretas. O bispo resolve.',
              ['c7b6'],
              'Espeto: o rei branco sai e a dama fica.',
              'Rei e dama brancos estão na mesma diagonal.'
            )
          ]
        ]
      ]
    ),
    U(
      'aberturas',
      'Aberturas',
      'B',
      'Como começar bem, de brancas e de pretas.',
      [
        [
          'ideias',
          'Três ideias antes de decorar',
          [
            S(
              'r1bqk1nr/pppp1ppp/2n5/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4',
              'Decorar lance sem entender dura até o adversário sair do livro. Guarde isto: peão no centro, peças para fora, rei no roque.',
              { hl: ['e4', 'c4', 'f3', 'g1'] }
            ),
            L(
              'ini',
              'Aplique as três ideias, de brancas.',
              'e4 e5 Nf3 Nc6 Bc4 Bc5 O-O',
              {
                0: 'Peão no centro, e abriu a dama e o bispo.',
                2: 'Cavalo para fora, já atacando e5.',
                4: 'Bispo mirando f7.'
              },
              'Quatro lances e você já está pronto para jogar.'
            ),
            Q(
              null,
              'Qual destes começos desrespeita as três ideias?',
              ['a4, h4 e Ta3', 'e4, Cf3 e Bc4', 'd4, Cf3 e Bf4'],
              'Os peões da borda não ajudam o centro, e a torre vira alvo dos bispos.'
            ),
            M(
              'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R w KQkq - 1 5',
              'Seu rei ainda está no centro. Resolva.',
              ['e1g1'],
              'Rocar cedo quase nunca é erro.',
              'O caminho até g1 está livre.'
            )
          ]
        ],
        [
          'italiana',
          'Abertura Italiana',
          [
            S(
              'r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
              'Para uma primeira abertura, eu fico com a Italiana. O bispo de c4 aponta para f7 e as outras peças têm caminho livre.',
              { ar: ['c4f7'] }
            ),
            L(
              'ini',
              'Jogue a versão calma, de brancas.',
              'e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6 d3 d6 O-O O-O',
              {
                4: 'Este é o lance que dá nome à abertura.',
                6: 'O peão de c3 prepara d4 mais tarde e dá uma casa de fuga para o bispo.',
                8: 'Segura e4 sem pressa.'
              },
              'Daqui o plano é Te1, Cbd2 e, na hora certa, d4.'
            ),
            Q(
              'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2PP1N2/PP3PPP/RNBQ1RK1 w - - 0 7',
              'Para que serve o peão em c3?',
              ['Preparar o avanço d4', 'Defender o peão de b2', 'Abrir espaço para a torre'],
              'Com c3 e d4 você tenta um centro de dois peões.'
            )
          ]
        ],
        [
          'espanhola',
          'Ruy López, a Espanhola',
          [
            S(
              'r1bqkbnr/pppp1ppp/2n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R b KQkq - 3 3',
              'Aqui o bispo vai uma casa além, até b5. Ele pressiona o cavalo que defende o peão de e5.',
              { ar: ['b5c6', 'c6e5'] }
            ),
            L(
              'ini',
              'A linha principal, de brancas.',
              'e4 e5 Nf3 Nc6 Bb5 a6 Ba4 Nf6 O-O Be7 Re1 b5 Bb3 d6 c3',
              {
                4: 'A Espanhola.',
                6: 'O bispo recua e mantém a pressão.',
                8: 'O peão de e4 parece solto, mas se o cavalo capturar, a coluna e se abre em cima do rei preto.',
                10: 'Agora e4 está defendido de verdade.',
                12: 'De b3 ele volta a olhar para f7.'
              },
              'Mais adiante vem d4, com o peão de c3 pronto para recapturar.'
            ),
            S(
              'r1bqkbnr/1ppp1ppp/p1n5/1B2p3/4P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 0 4',
              'Pergunta que todo mundo faz: depois de a6, não dá para trocar no cavalo e ganhar o peão de e5? Veja pelo lado das pretas.',
              { ar: ['b5c6', 'f3e5'] }
            ),
            M(
              'r1bqkbnr/1pp2ppp/p1p5/4N3/4P3/8/PPPP1PPP/RNBQK2R b KQkq - 0 5',
              'As brancas pegaram o peão. Recupere com um ataque duplo.',
              ['d8d4', 'd8g5'],
              'A dama ataca o cavalo e um peão ao mesmo tempo. O peão volta.',
              'A dama tem uma casa que ataca e5 e e4.'
            )
          ]
        ],
        [
          'frito',
          'O fígado frito',
          [
            S(
              'r1bqkb1r/pppp1ppp/2n2n2/4p1N1/2B1P3/8/PPPP1PPP/RNBQK2R b KQkq - 5 4',
              'Sim, o nome é esse. Contra Cf6, o cavalo pula para g5 e ataca f7 junto com o bispo.',
              { ar: ['g5f7', 'c4f7'] }
            ),
            L(
              'ini',
              'Jogue o ataque de brancas. Tem sacrifício no meio.',
              'e4 e5 Nf3 Nc6 Bc4 Nf6 Ng5 d5 exd5 Nxd5 Nxf7 Kxf7 Qf3+',
              {
                6: 'Quebra a regra de não mexer a mesma peça duas vezes. Aqui vale, porque a ameaça é real.',
                10: 'Lá se foi um cavalo. Em troca, o rei preto vem passear no meio do tabuleiro.'
              },
              'Xeque, com o cavalo de d5 atacado duas vezes. Para não perder a peça, o rei tem de ir para e6. Boa sorte para ele.'
            ),
            S(
              'r1bqkb1r/ppp2ppp/2n2n2/3Pp1N1/2B5/8/PPPP1PPP/RNBQK2R b KQkq - 0 5',
              'De pretas, o erro foi capturar em d5 com o cavalo.',
              { ar: ['f6d5'] }
            ),
            M(
              'r1bqkb1r/ppp2ppp/2n2n2/3Pp1N1/2B5/8/PPPP1PPP/RNBQK2R b KQkq - 0 5',
              'Ache o lance que ataca o bispo e estraga a festa.',
              ['c6a5'],
              'O bispo tem de sair e o ataque a f7 perde força. Você fica com um peão a menos e com a iniciativa.',
              'Um cavalo na borda, desta vez com motivo.',
              {
                f6d5: 'É o erro que permite o sacrifício em f7.',
                c6d4: ['Também se joga. O mais seguro para começar é atacar o bispo.']
              }
            )
          ]
        ],
        [
          'gambito',
          'Gambito da Dama',
          [
            S(
              'rnbqkbnr/ppp1pppp/8/3p4/2PP4/8/PP2PPPP/RNBQKBNR b KQkq - 0 2',
              'As brancas oferecem o peão de c4 para tirar o de d5 do centro. Chamam de gambito, mas o peão quase sempre volta.',
              { ar: ['d5c4', 'c4d5'] }
            ),
            L(
              'ini',
              'De brancas, contra a defesa mais comum.',
              'd4 d5 c4 e6 Nc3 Nf6 Bg5 Be7 e3 O-O Nf3',
              {
                2: 'O gambito.',
                6: 'Crava o cavalo que defende d5.',
                8: 'Só agora, com o bispo já do lado de fora.'
              },
              'Todas as peças têm casa, e o centro é seu.'
            ),
            S(
              'rnbqkbnr/p3pppp/8/1p6/2pP4/4P3/1P3PPP/RNBQKBNR w KQkq - 0 6',
              'E se as pretas pegarem o peão e tentarem segurar com b5? Depois de a4 e das trocas, chega-se aqui.',
              { hl: ['b5', 'c4'] }
            ),
            M(
              'rnbqkbnr/p3pppp/8/1p6/2pP4/4P3/1P3PPP/RNBQKBNR w KQkq - 0 6',
              'Castigue a ganância.',
              ['d1f3'],
              'A dama ataca a torre de a8 e não há defesa sem perder peça.',
              'Olhe a diagonal que vai até a8.'
            )
          ]
        ],
        [
          'londres',
          'Sistema Londres',
          [
            S(
              'rnbqkbnr/ppp1pppp/8/3p4/3P1B2/8/PPP1PPPP/RN1QKBNR b KQkq - 1 2',
              'A Londres é boa para quem tem pouco tempo de estudo. Você monta quase a mesma posição contra qualquer coisa.',
              { hl: ['f4', 'd4'] }
            ),
            L(
              'ini',
              'Monte a Londres.',
              'd4 d5 Bf4 Nf6 e3 e6 Nf3 Bd6 Bg3 O-O Nbd2 c5 c3',
              {
                2: 'O bispo sai antes de e3, senão fica preso.',
                4: 'Agora sim.',
                8: 'Se as pretas trocarem, você captura com o peão de h e abre a coluna da torre.',
                12: 'Uma pirâmide de peões: c3, d4, e3.'
              },
              'Depois vem Bd3 e o cavalo salta para e5.'
            ),
            Q(
              null,
              'Por que o bispo sai para f4 antes do peão ir a e3?',
              [
                'O peão em e3 fecharia a diagonal dele',
                'Porque e3 é ilegal antes disso',
                'Para defender o rei'
              ],
              'Se o peão andar primeiro, o bispo fica preso atrás dele.'
            )
          ]
        ],
        [
          'siciliana',
          'Defesa Siciliana',
          [
            S(
              'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
              'Agora de pretas. A Siciliana briga pelo centro pelo lado, com o peão c. Dá partida desequilibrada, boa para quem quer ganhar.',
              { ar: ['c5d4'] }
            ),
            L(
              'ini',
              'Jogue de pretas até a Najdorf.',
              'e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6',
              {
                1: 'O peão c vigia d4.',
                3: 'Controla e5 e abre o bispo.',
                5: 'Trocou um peão da ala por um do centro. Bom negócio.',
                7: 'Ataca e4 com ganho de tempo.'
              },
              'O a6 tira a casa b5 das peças brancas e prepara b5 seu.',
              { me: 'b' }
            ),
            Q(
              'rnbqkb1r/1p2pppp/p2p1n2/8/3NP3/2N5/PPP2PPP/R1BQKB1R w KQkq - 0 6',
              'Qual coluna semiaberta é o presente da Siciliana para as pretas?',
              ['A coluna c', 'A coluna h', 'A coluna e'],
              'A torre vai para c8 e pressiona c2 e c3.'
            )
          ]
        ],
        [
          'francesa',
          'Defesa Francesa',
          [
            S(
              'rnbqkbnr/ppp2ppp/4p3/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3',
              'A Francesa é uma muralha. Você deixa as brancas ocuparem o centro e depois derruba pela base.',
              { ar: ['d5e4'], hl: ['e6'] }
            ),
            L(
              'ini',
              'De pretas.',
              'e4 e6 d4 d5 Nc3 Nf6 e5 Nfd7 f4 c5 Nf3 Nc6',
              {
                1: 'Modesto, e prepara d5.',
                3: 'Desafia o centro na hora.',
                5: 'Mais pressão em e4.',
                7: 'O cavalo recua, mas o centro branco ficou fixo.',
                9: 'Bate na base da corrente de peões, em d4.'
              },
              'O seu bispo de c8 vai sofrer um pouco atrás de e6. É o preço da Francesa.',
              { me: 'b' }
            ),
            Q(
              'r1bqkb1r/pp1n1ppp/2n1p3/2ppP3/3P1P2/2N2N2/PPP3PP/R1BQKB1R w KQkq - 0 7',
              'Onde se ataca uma corrente de peões?',
              ['Na base', 'Na ponta', 'Tanto faz'],
              'A base não tem outro peão para defender.'
            )
          ]
        ],
        [
          'caro',
          'Defesa Caro-Kann',
          [
            S(
              'rnbqkbnr/pp2pppp/2p5/3p4/3PP3/8/PPP2PPP/RNBQKBNR w KQkq - 0 3',
              'Parente da Francesa, com uma vantagem: o bispo de c8 sai antes de o peão fechar a porta.',
              { ar: ['c8f5'] }
            ),
            L(
              'ini',
              'De pretas.',
              'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6',
              {
                1: 'Prepara d5 sem trancar o bispo.',
                5: 'Alivia o centro.',
                7: 'Olha o bispo do lado de fora.',
                9: 'Recua e continua vivo.'
              },
              'O h6 dá uma casa ao bispo. Sem ele, h5 prendia a peça.',
              { me: 'b' }
            ),
            M(
              'rn1qkbnr/pp2pppp/2p3b1/8/3P3P/6N1/PPP2PP1/R1BQKBNR b KQkq h3 0 6',
              'As brancas ameaçam h5 e prender o seu bispo. Garanta uma casa para ele.',
              ['h7h6', 'h7h5'],
              'O bispo pode ir para h7 se precisar.',
              'Um peão ao lado do bispo resolve.'
            )
          ]
        ]
      ]
    ),
    U(
      'finais',
      'Finais',
      'K',
      'Poucas peças, muita conta.',
      [
        [
          'quadrado',
          'A regra do quadrado',
          [
            S(
              '8/8/8/5k2/P7/8/8/K7 b',
              'Será que o rei alcança o peão? Em vez de contar lance por lance, desenhe um quadrado do peão até a última fileira. Se o rei entra nele, alcança.',
              { hl: ['a4', 'e4', 'e8', 'a8'] }
            ),
            Q(
              '8/8/8/5k2/P7/8/8/K7 b',
              'É a vez das pretas. O rei alcança o peão?',
              ['Alcança, ele entra no quadrado agora', 'Não, está longe demais', 'Só se o peão parar'],
              'De f5 ele pisa na coluna e, que ainda faz parte do quadrado.'
            ),
            M(
              '8/8/8/5k2/P7/8/8/K7 w',
              'Mesma posição, com as brancas para jogar. Ganhe.',
              ['a4a5'],
              'O quadrado encolheu e o rei ficou de fora por um lance.',
              'Corra com o peão.'
            ),
            Q(
              null,
              'E se o peão ainda estiver na casa inicial?',
              [
                'Conte como se ele já estivesse uma casa à frente',
                'O quadrado não vale',
                'O quadrado fica uma casa maior'
              ],
              'Ele pode dar o passo duplo, então ganha uma casa na conta.'
            )
          ]
        ],
        [
          'oposicao',
          'A oposição',
          [
            S(
              '8/8/4k3/8/4K3/8/8/8 w',
              'Reis frente a frente com uma casa no meio: isso é oposição. Quem tem de jogar perde, porque precisa abrir passagem.',
              { hl: ['e6', 'e4', 'e5'] }
            ),
            M(
              '8/4k3/8/8/4K3/8/4P3/8 w',
              'Pegue a oposição.',
              ['e4e5'],
              'Agora as pretas têm de sair do caminho.',
              'Fique de frente para o rei preto, com uma casa no meio.'
            ),
            M(
              '4k3/8/8/4K3/4P3/8/8/8 b',
              'De pretas, só um lance empata.',
              ['e8e7'],
              'Tomou a oposição. As brancas não passam.',
              'Mesma ideia, do outro lado.',
              {
                e8d7: 'O rei branco toma a oposição em d5 e o peão passa.',
                e8f7: 'O rei branco toma a oposição em f5 e o peão passa.',
                e8d8: 'O rei branco toma a oposição em d6 e o peão passa.',
                e8f8: 'O rei branco toma a oposição em f6 e o peão passa.'
              }
            ),
            L(
              '3k4/8/3K4/3P4/8/8/8/8 w',
              'O seu rei já está na sexta fileira, na frente do peão. Assim ganha sempre. Mostre como.',
              'Ke6 Ke8 d6 Kd8 d7 Kc7 Ke7',
              {
                0: 'Dá um passo para o lado e abre caminho.',
                2: 'Peão atrás, rei do lado.',
                4: 'Entrou na sétima sem dar xeque. Esse detalhe decide.'
              },
              'O peão vira dama no próximo lance.'
            )
          ]
        ],
        [
          'reifrente',
          'Rei na frente do peão',
          [
            S(
              '4k3/8/8/8/4K3/8/4P3/8 w',
              'Erro comum: empurrar o peão e deixar o rei atrás. No final o rei vai primeiro, abrindo a estrada.',
              { ar: ['e4e6'], hl: ['e2'] }
            ),
            Q(
              '8/8/4k3/8/4P3/4K3/8/8 w',
              'Rei atrás do peão e rei preto na frente. O que costuma dar?',
              ['Empate', 'Vitória das brancas', 'Vitória das pretas'],
              'Se as pretas jogarem direito, o rei delas não sai da frente.'
            ),
            P(
              '4k3/8/8/8/4K3/8/4P3/8 w',
              'Agora com o rei na frente. Leve o peão à dama contra o computador.',
              'promo',
              25,
              'Rei primeiro, peão depois. Pode anotar.',
              'Avance o rei até a sexta fileira antes de mexer o peão.'
            )
          ]
        ],
        [
          'ruptura',
          'A ruptura',
          [
            S(
              '5k2/ppp5/8/PPP5/8/8/8/5K2 w',
              'Três peões contra três, e o rei preto está longe. Parece travado. Com um sacrifício duplo, um deles passa.',
              { hl: ['a5', 'b5', 'c5'] }
            ),
            L(
              '5k2/ppp5/8/PPP5/8/8/8/5K2 w',
              'Faça a ruptura.',
              'b6 axb6 c6 bxc6 a6',
              { 0: 'O do meio sempre começa.', 2: 'Mais um entregue, pelo outro lado.' },
              'Dois peões a menos e o de a6 chega sozinho na frente do rei.'
            ),
            Q(
              null,
              'Por que o peão do meio começa?',
              [
                'Ele abre a passagem dos dois lados',
                'Ele está mais perto da dama',
                'Porque os da ponta não podem capturar'
              ],
              'Se as pretas capturarem com o peão a, quem passa é o c, e o contrário também vale.'
            )
          ]
        ],
        [
          'lucena',
          'A ponte de Lucena',
          [
            S(
              '1K6/1P1k4/8/8/8/8/r7/2R5 w',
              'Se for aprender um único final de torres, aprenda este. O peão está a um passo, mas o seu rei tampa a saída. Se ele sair agora, leva xeque para sempre.',
              { hl: ['b8', 'b7'] }
            ),
            L(
              '1K6/1P1k4/8/8/8/8/r7/2R5 w',
              'Construa a ponte. Comece levando a torre para a quarta fileira.',
              'Rc4 Ra1 Rd4+ Ke7 Kc7 Rc1+ Kb6 Rb1+ Kc6 Rc1+ Kb5 Rb1+ Rb4',
              {
                0: 'Você já vai ver para que serve a torre ali. Agora afaste o rei preto com um xeque.',
                2: 'Ele saiu. Tire o seu rei da frente do peão.',
                4: 'Vão vir xeques. Desça com o rei, sempre perto do peão.',
                6: 'Mais um passo para baixo.',
                8: 'Desça mais uma vez.',
                10: 'Tape o xeque com a torre que está na quarta fileira.'
              },
              'A torre bloqueou o último xeque. O peão vira dama.'
            )
          ]
        ],
        [
          'philidor',
          'A defesa de Philidor',
          [
            S(
              '4k3/7R/r7/3KP3/8/8/8/8 b',
              'Com um peão a menos você ainda empata, se souber onde colocar a torre. Ela fica na sexta fileira e não deixa o rei branco passar.',
              { ar: ['a6h6'] }
            ),
            M(
              '4k3/7R/r7/3KP3/8/8/8/8 b',
              'De pretas, faça um lance de espera sem largar a sexta fileira.',
              ['a6b6', 'a6g6'],
              'O rei branco não consegue entrar.',
              'Mexa a torre de lado.',
              {
                a6h6: 'A torre branca captura a sua.',
                a6c6: 'O rei captura a torre.',
                a6d6: 'O peão captura a torre.',
                a6e6: 'O rei captura a torre.',
                a6f6: 'O peão captura a torre.'
              }
            ),
            M(
              '4k3/7R/1r2P3/3K4/8/8/8/8 b',
              'O peão avançou para a sexta. Mudou tudo: vá para longe e prepare xeques por trás.',
              ['b6b1', 'b6b2', 'b6b3'],
              'O peão já não protege o rei branco dos xeques. Empate.',
              'Desça a torre o máximo que der.'
            )
          ]
        ]
      ]
    ),
    U(
      'plano',
      'Plano de jogo',
      'P',
      'O que fazer quando não há golpe.',
      [
        [
          'pecaruim',
          'Peça boa e peça ruim',
          [
            S(
              '6k1/1p3ppp/p3p3/P2pP3/1P1P4/3N4/5PPP/6K1 w',
              'Quando não tiver golpe, procure a sua peça mais infeliz e dê um emprego melhor para ela. Eu uso isso o tempo todo.',
              { hl: ['d3'] }
            ),
            Q(
              '2b3k1/1p3ppp/p3p3/P2pP3/1P1P4/3N4/5PPP/6K1 w',
              'Quem é a peça ruim nesta posição?',
              [
                'O bispo preto, preso atrás dos próprios peões',
                'O cavalo branco, porque cavalo anda pouco',
                'O rei branco, porque está no canto'
              ],
              'Os peões pretos estão nas casas claras, as mesmas do bispo.'
            ),
            M(
              '2b3k1/1p3ppp/p3p3/P2pP3/1P1P4/3N4/5PPP/6K1 w',
              'Leve o cavalo para uma casa de onde nenhum peão preto o expulsa.',
              ['d3c5'],
              'Em c5 ele ataca b7 e e6, e o bispo nunca vai conseguir trocar.',
              'Uma casa defendida pelo seu peão de b4.'
            )
          ]
        ],
        [
          'colunaaberta',
          'Coluna aberta',
          [
            S(
              'r4rk1/pp3ppp/2p5/8/8/2P5/PP3PPP/R4RK1 w',
              'Coluna sem peões é estrada de torre. Quem chega primeiro manda nela.',
              { hl: ['d1', 'd8', 'e1', 'e8'] }
            ),
            M(
              'r4rk1/pp3ppp/2p5/8/8/2P5/PP3PPP/R4RK1 w',
              'Ocupe uma coluna aberta com uma torre.',
              ['a1d1', 'f1d1', 'a1e1', 'f1e1'],
              'O próximo passo é dobrar as torres ou invadir a sétima fileira.',
              'As colunas d e e não têm peões.'
            ),
            T(
              'r4rk1/pp3ppp/2p5/8/8/2P5/PP3PPP/3R1RK1 w',
              'Se a torre de d1 entrar na sétima fileira, qual peão ela ataca primeiro à esquerda?',
              ['b7'],
              'Torre na sétima incomoda muito: ataca peões e prende o rei.'
            )
          ]
        ],
        [
          'peoes',
          'Os peões contam a história',
          [
            S(
              '6k1/pp3ppp/8/3p4/8/8/PP3PPP/6K1 b',
              'Peão não volta, então cada avanço deixa marca. Peão isolado é o que não tem vizinho para defender.',
              { hl: ['d5'] }
            ),
            T(
              '6k1/ppp2ppp/8/8/8/2P5/P1P2PPP/6K1 w',
              'Toque nos peões dobrados, os dois na mesma coluna.',
              ['c2', 'c3'],
              'Um atrapalha o outro. Em troca, costumam abrir uma coluna para a torre.'
            ),
            T(
              '6k1/5ppp/8/1P6/8/8/5PPP/6K1 w',
              'Peão passado é o que não tem peão inimigo na frente nem dos lados. Qual é?',
              ['b5'],
              'Peão passado se empurra, com escolta.'
            ),
            T(
              '6k1/pp3ppp/8/3p4/3P4/8/PP3PPP/6K1 w',
              'Qual peão preto está isolado?',
              ['d5'],
              'Sem peões nas colunas c e e, só peças podem defender d5.'
            ),
            M(
              '6k1/5ppp/8/1P6/8/8/5PPP/6K1 w',
              'Brancas jogam. Use o seu trunfo.',
              ['b5b6'],
              'O rei preto está longe demais.',
              'Quem não tem ninguém no caminho?'
            )
          ]
        ],
        [
          'casaforte',
          'Casa forte',
          [
            S(
              'r2q1rk1/pp3ppp/3p4/4p3/4P3/2N5/PPP2PPP/R2Q1RK1 w',
              'As pretas não têm mais peão em c ou e que ataque d5. Um cavalo ali fica morando.',
              { ar: ['c3d5'], hl: ['d5'] }
            ),
            M(
              'r2q1rk1/pp3ppp/3p1b2/4p3/4P3/2N5/PPP2PPP/R2Q1RK1 w',
              'Ocupe a casa forte.',
              ['c3d5'],
              'O cavalo domina o centro e pressiona f6, e nenhum peão expulsa.',
              'O salto do cavalo de c3 para o centro.'
            ),
            Q(
              null,
              'O que faz de uma casa um bom posto para o cavalo?',
              [
                'Nenhum peão inimigo consegue atacá-la',
                'Ela ser da mesma cor do bispo',
                'Ficar na primeira fileira'
              ],
              'E melhor ainda se um peão seu defende a casa.'
            )
          ]
        ],
        [
          'trocar',
          'Quando trocar peças',
          [
            S(
              '3r2k1/5pp1/7p/8/8/8/3R1PPP/3R2K1 w',
              'Está com material a mais? Troque peças. Quanto menos peças no tabuleiro, mais pesa a sua vantagem.',
              { ar: ['d2d8'] }
            ),
            M(
              '3r2k1/5pp1/7p/8/8/8/3R1PPP/3R2K1 w',
              'Você tem uma torre a mais. Simplifique.',
              ['d2d8'],
              'Sobrou uma torre contra nada.',
              'Torre por torre.'
            ),
            Q(
              null,
              'E quando você está perdendo por uma peça?',
              [
                'Evito trocas e procuro complicar',
                'Troco tudo para o jogo acabar logo',
                'Troco só os cavalos'
              ],
              'Com mais peças sobram chances de o outro errar.'
            ),
            S(
              'ini',
              'Você chegou ao fim da trilha. Agora jogue comigo no treino: eu aviso antes do lance, depois, ou fico quieto. Você escolhe.',
              {}
            )
          ]
        ]
      ]
    )
  ];
  const api = { units, all: units.flatMap(u => u.lessons.map(l => ({ ...l, unit: u }))) };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.LESSONS = api;
  }
})(typeof self !== 'undefined' ? self : this);
