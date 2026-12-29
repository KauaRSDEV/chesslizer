# mesma abertura em partidas seguidas: a nota aparece?
exec(open('apk.py').read().split("with sync_playwright")[0].replace("sys.argv[1]","'dark12'"))
import sys
with sync_playwright() as p:
    b=p.chromium.launch()
    c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    g=c.new_page()
    g.route('**/*',route)
    g.on('pageerror',lambda e:print('ERRO',e))
    g.goto(HOST+'index.html')
    g.select_option('#voice','0')
    def mv(u):
        g.click(f'#lb [data-s={u[:2]}]')
        g.click(f'#lb [data-s={u[2:]}]')
    for n in range(4):
        g.click('#start')
        for u in ['g1f3','d7d5','g2g3'][:1 if n<2 else 3]:
            mv(u)
            time.sleep([4,4,.3,2.5][n])
        t=time.time()
        while time.time()-t<12 and None in g.evaluate('__app.s.grades'):
            time.sleep(.2)
        print('partida',n+1,g.evaluate('__app.s.grades'),'espera',round(time.time()-t,1),'s |',g.inner_text('#now').replace('\n',' '))
        g.click('#home')
    b.close()
