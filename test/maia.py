import time, sys
exec(open("bot.py").read().split("\nwith sync_playwright")[0])
sys.argv=['x','[]','0','1']
exec(open('../calib/q2.py').read().split("rng=")[0])
with sync_playwright() as p:
    b=p.chromium.launch()
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,is_mobile=True,has_touch=True)
    g=c.new_page()
    g.route('**/*',route)
    g.add_init_script(INIT)
    J=g.evaluate
    g.on('pageerror',lambda e:print('ERRO',e))
    g.on('console',lambda m:m.type in('error','warning') and '404' not in m.text and print('console',m.text[:300]))
    g.goto(HOST+'index.html')
    t=time.time()
    g.click('text=Contra o bot')
    g.wait_for_function("__app.Maia.state!='loading'&&__app.Maia.state!='off'",timeout=90000)
    print('Maia',J('__app.Maia.state'),J('__app.Maia.why'),round(time.time()-t,1),'s')
    # o JS tem de dar as mesmas probabilidades que o Python, com brancas, pretas, roque e promoção
    for fen in ['rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1','r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/3P1N2/PPP2PPP/RNBQK2R b KQkq - 0 5','8/8/8/4k3/8/3K4/2p5/8 b - - 0 1','8/P5k1/8/8/8/8/6K1/8 w - - 0 1']:
        r=J(f"__app.Maia.policy(Chess,'{fen}',1500).then(l=>l.map(x=>[x.m.from+x.m.to+(x.m.promotion||''),x.p]))")
        bd=chess.Board(fen)
        lm,q=pol('int8',bd,1500)
        if not bd.turn:
            lm=[chess.Move(chess.square_mirror(m.from_square),chess.square_mirror(m.to_square),m.promotion) for m in lm]
        d={m.uci():x for m,x in zip(lm,q)}
        r=dict(r)
        print('dif máx %.4f'%max(abs(d[k]-r[k]) for k in d), len(d)==len(r), sorted(((round(v,2),k) for k,v in r.items()),reverse=True)[:4])
    g.click('text=Contra o bot')
    g.evaluate("document.getElementById('botSet').scrollIntoView()")
    g.screenshot(path='m1.png')
    for r,sty in [(250,'normal'),(1000,'ataque'),(1800,'sacrificio'),(2200,'defesa'),(2800,'normal')]:
        J(f"document.getElementById('rate').value={r};document.getElementById('rate').dispatchEvent(new Event('input'))")
        if r<=2450:
            g.select_option('#sty',sty)
        g.click('#noCam')
        ts=[]
        for u in ['e2e4','g1f3','f1c4','d2d3','b1c3','a2a3','h2h3']:
            n=len(J('__app.s.moves'))
            t=time.time()
            g.click(f'#lb [data-s={u[:2]}]')
            g.click(f'#lb [data-s={u[2:]}]')
            if len(J('__app.s.moves'))==n:
                continue
            while len(J('__app.s.moves'))<n+2 and time.time()-t<20:
                time.sleep(.05)
            ts.append(round(time.time()-t,1))
        print(r,sty,' '.join(J('__app.s.moves')),'| espera',ts)
        g.click('#home')
    b.close()
