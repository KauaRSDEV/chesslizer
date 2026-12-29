# atualização por cima de uma versão antiga: gera progresso com ela, abre a atual com o mesmo armazenamento
# e confere que nada se perdeu, inclusive depois da primeira troca com um computador vazio.
# uso: ANTES=<pasta assets do apk antigo>/ python atualiza.py
import learnui
from pc import *
from learnui import page, route, solve, until

ruim = 0


def ok(t, v, x=''):
    global ruim
    ruim += not v
    print('ok   ' if v else 'FALHA', t, x, flush=True)


RESUMO = """JSON.stringify({done:Learn.S.done,xp:Learn.S.xp,dias:Learn.S.days,erros:[...Learn.S.wrong].sort(),
puz:[Puz.S.r,Puz.S.n],part:Partidas.filtra().map(p=>[p.g,p.r,p.m.join(' '),p.a]).sort()})"""
AGORA = learnui.SITE

with sync_playwright() as p:
    learnui.SITE = os.environ['ANTES']
    b, g = page(p)
    J = g.evaluate
    ok('é a versão antiga', J('!window.VERSAO'))
    g.click('#tabs [data-v=learn]')
    for i, id in enumerate(('pecas-torre', 'pecas-bispo', 'mates-escada')):
        J(f"Learn.lesson('{id}')")
        n = 0
        while J('!!Learn.step') and n < 40:
            n += 1
            t = J('Learn.step.st.t')
            solve(g, wrong=i == 1 and t == 'quiz')
    J("Puz.result(Puz.pick(900),1);Puz.result(Puz.pick(1000),0);Puz.result(Puz.pick(1000),1)")
    J("document.getElementById('lsBack').offsetParent&&document.getElementById('lsBack').click()")
    g.click('#logo')
    g.click('#noCam')
    g.wait_for_timeout(300)
    for u in ('f2f3', 'e7e5', 'g2g4', 'd8h4'):
        J(f"__toca('{u}')")
        g.wait_for_timeout(250)
    if g.is_visible('#end'):
        g.click('#end')
    g.wait_for_function("document.getElementById('prog').textContent.startsWith('Revisão completa')", timeout=60000)
    g.wait_for_timeout(600)
    antes = json.loads(J(RESUMO))
    print('  antes ', antes)
    ok('gerou progresso', len(antes['done']) == 3 and antes['xp'] > 0 and len(antes['part']) == 1 and antes['puz'][1] == 3)

    learnui.SITE = AGORA
    g.goto(learnui.HOST + 'index.html')
    g.wait_for_timeout(600)
    ok('abriu a versão nova', J('VERSAO.n'), J('VERSAO.n'))
    depois = json.loads(J(RESUMO))
    print('  depois', depois)
    for k in ('xp', 'dias', 'erros', 'puz', 'part'):
        ok(f'{k} igual', antes[k] == depois[k])
    ok('estrelas iguais ou maiores', all(depois['done'].get(k, 0) >= v for k, v in antes['done'].items()))
    g.click('#ph button')
    g.wait_for_function("document.getElementById('prog').textContent.startsWith('Revisão completa')", timeout=60000)
    ok('a partida antiga reabre na revisão', g.is_visible('#review'))
    d = J("Object.fromEntries(Object.entries(localStorage))")
    b.close()

with sync_playwright() as p:
    m = Pc(p, celular=True)
    m.gira(.5)
    m.g.evaluate("d => { localStorage.clear(); for (const k in d) localStorage.setItem(k, d[k]); }", d)
    m.g.reload()
    m.gira(1)
    G = m.g.evaluate
    tinha = G(RESUMO)
    ok('o celular tem o progresso', json.loads(tinha)['done'] == depois['done'])
    ok('computador vazio aberto', m.abre() and m.k.evaluate('Learn.S.xp') == 0)
    ok('conectou', m.liga())
    ok('o computador recebeu tudo', m.ate(lambda: m.k.evaluate(RESUMO) == tinha, 10), m.k.evaluate(RESUMO)[:200])
    ok('o celular não perdeu nada', G(RESUMO) == tinha)
    ok('sem erros na página', not m.erros, m.erros[:3])
print('falhas:', ruim)
sys.exit(1 if ruim else 0)
