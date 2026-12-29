import time
exec(open("bot.py").read().split("\nwith sync_playwright")[0])
with sync_playwright() as p:
    b=p.chromium.launch()
    c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    g=c.new_page()
    g.route('**/*',route)
    g.add_init_script(INIT)
    J=g.evaluate
    g.on('pageerror',lambda e:print('ERRO',e))
    g.on('console',lambda m:m.type=='error' and '404' not in m.text and print('console',m.text[:300]))
    g.goto(HOST+'index.html')
    g.click('text=Contra o bot')
    g.fill('#rate','600')
    g.click('#noCam')
    for u in ['e2e4','g1f3','f1c4','b1c3','d2d3','a2a3']:
        n=len(J('__app.s.moves'))
        g.click(f'#lb [data-s={u[:2]}]')
        g.click(f'#lb [data-s={u[2:]}]')
        t=time.time()
        while len(J('__app.s.moves'))<n+2 and time.time()-t<15:
            time.sleep(.1)
    time.sleep(1.5)
    print('ao vivo',J('__app.s.moves'),J('__app.s.grades'))
    g.click('#end')
    t=time.time()
    while time.time()-t<60:
        s=J('__app.s')
        if s['done']==s['all']:
            break
        time.sleep(1)
    print('revisao',s['view'],s['done'],'/',s['all'],s['grades'])
    print(g.inner_text('#rt'),'|',g.inner_text('#score').replace('\n',' ')[:90])
    b.close()
