# computador e celular usados separados e depois ligados: o progresso dos dois se junta, e as mudanças passam enquanto a conexão dura
from pc import *
ruim = 0


def ok(t, v, x=''):
    global ruim
    ruim += not v
    print('ok   ' if v else 'FALHA', t, x, flush=True)


PARTIDA = "Partidas.guarda({g:'%s',fen:'',m:['e2e4','e7e5','g1f3'],n:{w:'%s',b:'Rui'},r:'1-0',bot:null,a:{w:90,b:70}})"
FEITO = "(()=>{Learn.S.done[%r]=%d;Learn.S.xp+=%d;Learn.S.wrong=%s;Junta.erros(Learn.S);localStorage.setItem('chesslizer-mentor',JSON.stringify(Learn.S))})()"
RESUMO = "JSON.stringify([Learn.S.done,Learn.S.xp,[...Learn.S.wrong].sort(),Puz.S.r,Puz.S.n,Partidas.filtra().map(p=>p.g).sort()])"

with sync_playwright() as p:
    m = Pc(p, celular=True)
    g, n = m.g, m.n
    G, J = g.evaluate, n.evaluate
    m.gira(.6)
    ok('computador aberto', m.abre())
    k = m.k
    K = k.evaluate

    # cada um vive um pouco sem o outro
    G(FEITO % ('pecas-torre', 3, 15, '["pecas-bispo#1"]'))
    G(PARTIDA % ('cel1', 'Ana'))
    G("for(let i=0;i<4;i++)Puz.result(Puz.pick(900),1)")
    m.gira(.3)
    K(FEITO % ('pecas-torre', 2, 10, '[]'))
    K(FEITO % ('pecas-bispo', 3, 20, '["pecas-dama#2"]'))
    K(PARTIDA % ('pc1', 'Bia'))
    K("for(let i=0;i<3;i++)Puz.result(Puz.pick(800),i%2)")
    print('  celular ', G(RESUMO))
    print('  computador', K(RESUMO))

    ok('conectou', m.liga())
    ok('o progresso se juntou', m.ate(lambda: G(RESUMO) == K(RESUMO) and G('Partidas.n') == 2, 10), G(RESUMO))
    r = json.loads(G(RESUMO))
    ok('estrelas, pontos e puzzles somados', r[0] == {'pecas-torre': 3, 'pecas-bispo': 3} and r[1] == 45 and r[4] == 7 and r[2] == ['pecas-bispo#1', 'pecas-dama#2'], str(r[:5]))
    ok('a janela ficou no computador', J('__mesa.fonte') == 'aqui' and n.is_visible('#onde'))
    print('  ', n.inner_text('#toque') if n.is_visible('#toque') else '(sem aviso)', '|', n.inner_text('#mesaR').replace('\n', ' | '))
    n.screenshot(path='pc2_a.png')

    # com os dois ligados, o que muda de um lado aparece no outro
    K(PARTIDA % ('pc2', 'Caio'))
    ok('partida nova do computador chega ao celular', m.ate(lambda: G("!!Partidas.acha('pc2')"), 8))
    G(FEITO % ('pecas-dama', 3, 15, '[]'))
    ok('lição do celular chega ao computador', m.ate(lambda: K("Learn.S.done['pecas-dama']") == 3, 8))
    ok('a lista de erros esvaziou nos dois', m.ate(lambda: K("Learn.S.wrong.length") == 0 and G("Learn.S.wrong.length") == 0, 6))
    G("Partidas.apaga('cel1')")
    ok('partida apagada no celular sai do computador', m.ate(lambda: K("!Partidas.acha('cel1')"), 8))
    m.gira(2.5)
    ok('e não volta', G("!Partidas.acha('cel1')") and K("!Partidas.acha('cel1')") and G(RESUMO) == K(RESUMO))
    a = J('__mesa.TROCA.em')
    m.gira(4)
    ok('sem mudança, sem conversa', J('__mesa.TROCA.em') == a)

    # usar o celular pela janela
    n.click('#onde [data-o=cel]')
    ok('mostrando o celular', m.ate(lambda: J("__mesa.fonte") == 'cel' and J("__mesa.on") and n.is_visible('#abreCam'), 6))
    n.screenshot(path='pc2_cel.png')
    n.click('#abas [data-v=aprender]')
    ok('a aba muda no celular', m.ate(lambda: g.is_visible('#learn'), 6) and K("document.getElementById('learn').hidden"))
    n.click('#onde [data-o=aqui]')
    ok('de volta ao computador', m.ate(lambda: J("__mesa.fonte") == 'aqui' and n.is_visible('#novo'), 6), J('__mesa.aba'))

    # partida pela metade: começa no computador e continua no celular
    n.click('#novo label:has(input[value=two])')
    m.gira(.4)
    n.click('#comeca')
    m.ate(lambda: n.is_visible('#jogo'), 6)
    for q in ('d2', 'd4', 'd7', 'd5'):
        n.click(f'#lb [data-s={q}]')
        m.gira(.2)
    n.click('#abas [data-v=historico]')
    n.click('#ceS')
    ok('a partida interrompida passa para o celular', m.ate(lambda: G("(JSON.parse(localStorage.getItem('xadrez-mesa'))||{m:[]}).m.join()") == 'd2d4,d7d5', 8))
    G("window.__back()")
    m.gira(.5)
    ok('e dá para continuar lá', g.is_visible('#resume'))
    g.click('#resume')
    m.gira(.6)
    ok('continuou com os lances', G("__app.s.moves.join()") == 'd4,d5')
    ok('a janela acompanhou o celular', m.ate(lambda: J("__mesa.fonte") == 'cel' and n.is_visible('#jogo'), 6))
    n.screenshot(path='pc2_jogo.png')

    # o celular some
    J("__mesa.NET.ws.close()")
    m.gira(1)
    ok('e volta sozinho', m.ate(lambda: J('__mesa.celOn'), 10))
    # o celular some de vez: a janela continua no computador
    J("void (window.WebSocket = class { constructor() { setTimeout(() => this.onclose && this.onclose(), 20); } close() {} send() {} })")
    J("__mesa.NET.ws.close()")
    ok('sem o celular, volta para o computador', m.ate(lambda: J("__mesa.fonte") == 'aqui' and J('__mesa.on'), 14))
    n.click('#abas [data-v=historico]')
    ok('com tudo o que os dois tinham', m.ate(lambda: J("__mesa.tela.raiz.querySelectorAll('#hiL button').length") == 2, 8), str(J("__mesa.tela.raiz.querySelectorAll('#hiL button').length")))
    n.screenshot(path='pc2_fim.png')
    ok('sem erros na página', not m.erros, m.erros[:4])
    print('falhas:', ruim)
    sys.exit(1 if ruim else 0)
