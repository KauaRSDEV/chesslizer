# celular com a câmera ligada (quadros da parte 2): passar o dedo em cima de uma peça não joga, e dois toques continuam jogando
from elo import *
with sync_playwright() as p:
    m=Mesa(p,2)
    g=m.g
    mal=[]
    m.gira(.5)
    def ok(t,v):
        print('ok   ' if v else 'FALHA',t,flush=True)
        v or mal.append(t)
    m.pic(3)
    g.click('#start')
    ok('câmera achou o tabuleiro',m.ate(lambda:g.evaluate("document.getElementById('start').innerText")!='Abrir câmera' and g.evaluate("__app.s.view")=='setup',30))
    m.gira(4)
    g.click('#start')
    ok('partida com câmera',m.ate(lambda:g.evaluate("__app.s.view")=='play',25))
    L=lambda:g.evaluate("__app.s.moves.length")
    m.gira(1)
    n0=L()
    print('    lances lidos:',n0)
    cdp=g.context.new_cdp_session(g)
    g.evaluate("document.getElementById('lb').scrollIntoView({block:'center'})")
    m.gira(.2)
    def xy(q):
        r=g.locator(f'#lb [data-s={q}]').bounding_box()
        return r['x']+r['width']/2,r['y']+r['height']/2
    ok('nenhuma peça marcada para arrastar',g.evaluate("document.getElementById('lb').dataset.dedo")=='')
    A,Z=xy('e2'),xy('e4')
    T=lambda t,*q:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y} for x,y in q]})
    T('touchStart',A)
    for i in range(1,7):
        T('touchMove',(A[0],A[1]+(Z[1]-A[1])*i/6))
    T('touchEnd')
    m.gira(.4)
    ok('passar o dedo não joga',L()==n0 and g.locator('.mao').count()==0)
    g.evaluate("document.getElementById('lb').scrollIntoView({block:'center'})")
    m.gira(.4)
    g.tap('#lb [data-s=e2]')
    m.gira(.2)
    g.tap('#lb [data-s=e4]')
    ok('dois toques jogam',m.ate(lambda:L()==n0+1,4))
    print('falhas:',mal)
    m.j.p.kill()
    m.b.close()
    sys.exit(1 if mal else 0)
