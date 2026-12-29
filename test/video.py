from learnui import *
with sync_playwright() as p:
    b,g=page(p)
    J=g.evaluate
    g.set_input_files('#file',sys.argv[1])
    t=time.time()
    while time.time()-t<40 and 'Achei' not in J("document.getElementById('msg').innerText"):
        g.wait_for_timeout(300)
    print(J("document.getElementById('msg').innerText"),J("document.getElementById('start').innerText"))
    g.click('#start')
    t=time.time()
    n=0
    while time.time()-t<150 and J("__app.s.view")=='play':
        g.wait_for_timeout(500)
        m=J("__app.s.moves")
        if len(m)!=n:
            n=len(m)
            print(round(time.time()-t),J("document.getElementById('stat').innerText"),' '.join(m))
        if g.is_visible('#ask'):
            print('  ',J("document.getElementById('ask').innerText").replace('\n',' ')[:160])
            g.wait_for_timeout(2000)
    print(J("[__app.s.view,__app.s.moves.join(' ')]"))
    b.close()
