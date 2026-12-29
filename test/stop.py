exec(open('apk.py').read().split("with sync_playwright")[0].replace("sys.argv[1]","'dark12'"))
with sync_playwright() as p:
    b=p.chromium.launch()
    g=b.new_page()
    g.route('**/*',route)
    g.goto(HOST+'index.html')
    g.click('#start')
    g.wait_for_function('__app.s.done==1',timeout=20000)
    print('stop demora ms:', g.evaluate("""()=>new Promise(r=>{const e=__app.eng,o=e.line.bind(e);e.next=()=>{};let t;e.w.onmessage=m=>{if(String(m.data).startsWith('bestmove'))r(Math.round(performance.now()-t))};e.say('go movetime 5000');setTimeout(()=>{t=performance.now();e.say('stop')},400)})"""))
    # motor morto no meio: o vigia recupera?
    g.reload()
    g.click('#start')
    time.sleep(1.5)
    g.evaluate("__app.eng.w.terminate()")
    for u in ('e2e4','e7e5'):
        g.click(f'#lb [data-s={u[:2]}]')
        g.click(f'#lb [data-s={u[2:]}]')
    t=time.time()
    while time.time()-t<40 and None in g.evaluate('__app.s.grades'):
        time.sleep(.5)
    print('motor morto -> recuperou em',round(time.time()-t),'s',g.evaluate('__app.s.grades'))
    b.close()
