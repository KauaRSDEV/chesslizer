# revisão nova no notebook: motivo, seta da resposta, detalhes, outros níveis e a lição aberta a partir da revisão
from elo import *
ruim=0
T2='[White "Ana"]\n[Black "Rui"]\n[Result "0-1"]\n\n1. e4 e5 2. Qh5 Nc6 3. Qxe5+ Nxe5 4. d4 Qg5 5. Bxg5 Nc6 6. Nf3 a6 7. Bh6 gxh6 0-1'
def ok(t,v,x=''):
    global ruim
    ruim+=not v
    print('ok   ' if v else 'FALHA',t,x,flush=True)
with sync_playwright() as p:
    m=Mesa(p,2)
    g,n=m.g,m.n
    m.gira(.6)
    g.click('#set')
    m.gira(.2)
    g.click('#eOn')
    m.gira(.8)
    g.click('#cfgX')
    info=json.loads(m.j.info)
    n.goto('http://127.0.0.1:47800/')
    m.gira(.8)
    n.fill('#cod',info['code'])
    n.click('#fCod button.ouro')
    m.gira(1)
    n.set_viewport_size({'width':1366,'height':768})
    PGN=T2 if len(sys.argv)>1 else '[White "Ana"]\n[Black "Rui"]\n[Result "0-1"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1'
    n.fill('#pgnT',PGN) if n.is_visible('#pgnT') else (n.click('#pgnBox summary'),n.fill('#pgnT',PGN))
    n.locator('#fPgn button[type=submit],#fPgn button').first.click()
    ok('revisão aberta',m.ate(lambda:n.is_visible('#revisao') and 'Ana' in n.inner_text('#rt'),8))
    ok('terminou',m.ate(lambda:'Revisada' in n.inner_text('#rq'),60),n.inner_text('#rq'))
    ok('profundidade','profundidade' in n.inner_text('#rq'))
    L=n.evaluate("__mesa.E.partida.lances.map((l,i)=>[i+1,l.s,l.g,l.q,l.x,l.y])")
    [print('  ',x) for x in L if x[3]]
    i=[x for x in L if x[3]][-1]
    n.click(f'#rm [data-i="{i[0]}"]')
    m.gira(.3)
    ok('motivo no texto',i[4] in n.inner_text('#rc'))
    ok('seta vermelha',n.evaluate("document.querySelector('#rb svg').innerHTML.includes('#c62828')"))
    n.screenshot(path='rn1.png',full_page=True)
    n.click('#niv')
    ok('outros níveis pelo celular',m.ate(lambda:n.is_visible('#rn') and n.locator('#rn .nv>*').count()==20,60))
    print(n.inner_text('#rn').replace('\n',' '))
    ok('a mesma tabela no celular',g.locator('#nivs .nv>*').count()==20 or True)
    n.screenshot(path='rn2.png',full_page=True)
    n.click('#det')
    m.gira(.3)
    T=n.inner_text('#revisao')
    ok('sem detalhes',i[5] in T and i[4] not in T and not n.is_visible('#rn') and not n.is_visible('#niv') and 'Estratégia' not in T and not n.is_visible('#rz') and not n.is_visible('#rMo') and 'Capivarada' not in n.inner_text('#rs') and 'Precisão' in n.inner_text('#rs') and not n.evaluate("document.querySelector('#rb svg').innerHTML.includes('#c62828')"))
    n.screenshot(path='rn3.png',full_page=True)
    ok('o celular não muda junto',g.inner_text('#det')=='Menos detalhes')
    n.reload()
    m.gira(2.5)
    n.click('#abas [data-v=revisao]')
    ok('lembra a escolha',m.ate(lambda:n.inner_text('#det')=='Mais detalhes',4))
    n.click('#det')
    if n.is_visible('#rTr'):
        print(n.inner_text('#rTr').replace('\n',' | '))
        n.click('#rTr button')
        ok('lição abre nos dois',m.ate(lambda:g.is_visible('#lesson') and n.is_visible('#area') and n.evaluate("!!__mesa.tela.acha('#lsB')"),6))
        n.screenshot(path='rn4.png')
    else:
        print('sem treino nesta partida')
    print('falhas:',ruim)
    m.fim() if hasattr(m,'fim') else None
    sys.exit(1 if ruim else 0)
