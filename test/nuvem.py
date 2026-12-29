# o progresso na nuvem: celular e computador que nunca se encontram, conversando só pelo GitHub (aqui, um GitHub de mentira)
import gzip
from pc import *
from github import CHAVE, GitHub
ruim = 0


def ok(t, v, x=''):
    global ruim
    ruim += not v
    print('ok   ' if v else 'FALHA', t, x, flush=True)


PARTIDA = "Partidas.guarda({g:'%s',fen:'',m:['e2e4','e7e5','g1f3'],n:{w:'%s',b:'Rui'},r:'1-0',bot:null,a:{w:90,b:70}})"
FEITO = "(()=>{Learn.S.done[%r]=%d;Learn.S.xp+=%d;Junta.erros(Learn.S);localStorage.setItem('chesslizer-mentor',JSON.stringify(Learn.S))})()"
RESUMO = "JSON.stringify([Object.entries(Learn.S.done).sort(),Learn.S.xp,Puz.S.r,Puz.S.n,Partidas.filtra().map(p=>p.g).sort()])"

with sync_playwright() as p:
    m = Pc(p, celular=True)
    g, n = m.g, m.n
    G = g.evaluate
    gh = GitHub()
    for q in (g, n):
        q.route('https://api.github.com/**', gh)
    m.gira(.6)
    ok('computador aberto, sem celular', m.abre() and n.inner_text('#lig').strip() == 'Conectar o celular', n.inner_text('#lig'))
    K = m.k.evaluate
    ok('sem a nuvem ligada, nada sai para a internet', not gh.fora)

    G(FEITO % ('pecas-torre', 3, 15))
    G(PARTIDA % ('cel1', 'Ana'))
    G("for(let i=0;i<4;i++)Puz.result(Puz.pick(900),1)")
    K(FEITO % ('pecas-bispo', 2, 10))
    K(PARTIDA % ('pc1', 'Bia'))

    # os ajustes do computador, com os erros de quem está ligando pela primeira vez
    n.click('#abas [data-v=celular]')
    cfg = n.locator('#telaCfg')
    cfg.locator('#nvK').wait_for()
    n.evaluate("(()=>{window.__abriu=[];window.open=u=>{__abriu.push(u);return null}})()")
    cfg.locator('#nvR').click()
    cfg.locator('#nvA').click()
    m.gira(.5)
    ab = n.evaluate('__abriu')
    ok('os botões abrem as páginas do GitHub', len(ab) == 2 and 'visibility=private' in ab[0] and 'contents=write' in ab[1], str(ab))
    n.screenshot(path='nuvem_a.png', full_page=True)

    def tenta(chave):
        c = cfg.locator('#nvK')
        c.fill(chave)
        c.dispatch_event('change')
        m.gira(.3)
        cfg.locator('#nvL').click()
        m.gira(.9)
        return cfg.locator('#nvM').inner_text() if cfg.locator('#nvM').count() else ''
    ok('texto que não é chave', 'não parece' in tenta('oi'))
    ok('chave recusada', 'não aceitou' in tenta('github_pat_' + 'x' * 40))
    gh.existe = False
    ok('repositório que falta', 'Não achei' in tenta(CHAVE))
    gh.existe, gh.privado = True, False
    ok('repositório público não serve', 'privado' in tenta(CHAVE))
    ok('e nada foi gravado', gh.grava == 0 and not K('Nuvem.info().on'))
    gh.privado = True
    tenta(CHAVE)
    ok('computador ligou e gravou', m.ate(lambda: gh.grava == 1, 6) and K('Nuvem.info().est') == 'ok')
    ok('a barra diz que a nuvem está ligada', m.ate(lambda: n.inner_text('#lig').strip() == 'Nuvem ligada', 4), n.inner_text('#lig'))
    n.screenshot(path='nuvem_b.png', full_page=True)
    ok('a chave não vai no arquivo nem na cópia', CHAVE not in json.dumps(gh.dados()) and not K("Save.backup().includes('github_pat_')"))

    # o celular entra depois, pela tela dele
    g.click('#set')
    m.gira(.3)
    g.locator('#nuv').scroll_into_view_if_needed()
    g.screenshot(path='nuvem_c.png')
    g.fill('#nvK', CHAVE)
    g.click('#nvL')
    ok('celular ligou e juntou', m.ate(lambda: gh.grava == 2 and G('Nuvem.info().est') == 'ok', 8))
    g.locator('#nuv').scroll_into_view_if_needed()
    g.screenshot(path='nuvem_d.png')
    g.click('#cfgX')
    K('Nuvem.troca()')
    m.gira(.5)
    ok('os dois iguais sem nunca se encontrarem', G(RESUMO) == K(RESUMO) and json.loads(K(RESUMO))[1] == 25, G(RESUMO) + K(RESUMO))
    a = gh.grava
    for _ in range(3):
        K('Nuvem.troca()')
        G('Nuvem.troca()')
    m.gira(.5)
    ok('sem novidade, ninguém grava', gh.grava == a and not K('Nuvem.falta()') and not G('Nuvem.falta()'))

    # os dois mudam ao mesmo tempo
    K(PARTIDA % ('pc2', 'Caio'))
    G(PARTIDA % ('cel2', 'Duda'))
    j = json.loads(gzip.decompress(gh.b))
    j['mentor']['tests'] = {'outra': 1}
    gh.antes = lambda: setattr(gh, 'b', gzip.compress(json.dumps(j).encode()))
    K('Nuvem.troca()')
    G('Nuvem.troca()')
    K('Nuvem.troca()')
    ok('gravação cruzada é refeita', gh.recusa >= 1 and G(RESUMO) == K(RESUMO) and 'cel2' in K(RESUMO) and 'pc2' in G(RESUMO) and gh.dados()['mentor']['tests'].get('outra') == 1, f'recusas {gh.recusa}')

    # apagar vale para os dois
    G("Partidas.apaga('pc1')")
    G('Nuvem.troca()')
    K('Nuvem.troca()')
    ok('partida apagada sai do outro', K("!Partidas.acha('pc1')"))

    # sem internet
    gh.no_ar = False
    K(PARTIDA % ('pc3', 'Eva'))
    K('Nuvem.troca()')
    ok('sem internet, avisa e segue', K('Nuvem.info().est') == 'rede' and K("!!Partidas.acha('pc3')") and K('Nuvem.falta()'))
    m.gira(.4)
    ok('a barra diz', n.inner_text('#lig').strip() == 'Nuvem sem conexão', n.inner_text('#lig'))
    gh.no_ar = True
    K("dispatchEvent(new Event('online'))")
    ok('volta sozinho', m.ate(lambda: K('Nuvem.info().est') == 'ok' and not K('Nuvem.falta()'), 6))

    # sozinho, depois de uma mudança
    a = gh.grava
    K(FEITO % ('pecas-dama', 3, 15))
    ok('mudança vai sem ninguém pedir', K("(()=>{const f=Date.now;Date.now=()=>f()+3e5;Nuvem.muda();Date.now=f})()") is None and m.ate(lambda: gh.grava > a, 12))

    # arquivo que não é do app não é apagado
    era = gh.b
    gh.b = b'{"outra":"coisa"}'
    K('Nuvem.troca()')
    ok('arquivo estranho fica como está', gh.b == b'{"outra":"coisa"}' and K('Nuvem.info().est') == 'erro', K('Nuvem.info().x'))
    gh.b = era
    K('Nuvem.troca()')
    ok('e volta ao normal', K('Nuvem.info().est') == 'ok')

    # chave sem permissão de gravar
    gh.escreve = False
    K(PARTIDA % ('pc4', 'Gil'))
    K('Nuvem.troca()')
    ok('chave só de leitura', 'Read and write' in K('Nuvem.info().x'))
    gh.escreve = True
    K('Nuvem.troca()')

    # reabrir
    n.reload()
    m.ate(lambda: n.evaluate('window.__mesa&&__mesa.on'), 15)
    ok('ao reabrir, continua ligada', m.ate(lambda: m.k.evaluate('Nuvem.info().est') == 'ok', 8))
    K = m.k.evaluate

    # a chave passa do computador para o celular com um clique, quando os dois estão conectados
    G('Nuvem.desliga()')
    ok('desligar tira a chave', G("localStorage.getItem('nuvem')") is None)
    ok('conectou', m.liga())
    n.click('#abas [data-v=celular]')
    ok('o computador oferece ligar no celular', m.ate(lambda: n.is_visible('#cK'), 6) and not G('Nuvem.info().on'))
    n.click('#cK')
    ok('o celular ligou', m.ate(lambda: G('Nuvem.info().on') and G('Nuvem.info().est') == 'ok', 8))
    ok('e o botão some', m.ate(lambda: not n.is_visible('#cK'), 5))
    ok('só api.github.com, e a chave nunca no endereço', all(u.startswith('https://api.github.com/') and 'github_pat' not in u for u in gh.fora), f'{len(gh.fora)} pedidos')
    er = [e for e in m.erros if 'ERR_FAILED' not in e and 'status of 4' not in e]
    ok('sem erros na página', not er, str(er[:3]))
print('FALHAS', ruim)
