import time
exec(open("bot.py").read().split("\nwith sync_playwright")[0])
with sync_playwright() as p:
    b=p.chromium.launch(); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,is_mobile=True,has_touch=True); g=c.new_page(); g.route('**/*',route); g.add_init_script(INIT)
    g.on('pageerror',lambda e:print('ERRO',e)); g.on('console',lambda m:m.type=='error' and '404' not in m.text and print('console',m.text[:300])); J=g.evaluate
    log=lambda: J("LOG.splice(0).map(x=>x[1])")
    g.goto(HOST+'index.html'); g.click('text=Contra o bot'); g.check('input[name=col][value=b]',force=True)
    for r in (250,900,1500,2200,3200):   # o bot de verdade pensa e joga
        J(f"document.getElementById('rate').value={r};document.getElementById('rate').dispatchEvent(new Event('input'))"); g.click('#noCam'); t=time.time()
        while len(J('__app.s.moves'))<1 and time.time()-t<20: time.sleep(.1)
        print(r,'bot abriu com',J('__app.s.moves'),round(time.time()-t,1),'s |',g.inner_text('#now').split('\n')[0]);
        for mine in ['a7a6','h7h6','b7b6']:
            n=len(J('__app.s.moves')); g.click(f'#lb [data-s={mine[:2]}]'); g.click(f'#lb [data-s={mine[2:]}]'); t=time.time()
            while len(J('__app.s.moves'))<n+2 and time.time()-t<20: time.sleep(.1)
        print('   ',J('__app.s.moves')); g.click('#home')
    print(log()[-6:])
    # tempo esgotado, dois jogadores, 1 minuto com relógio adiantado
    g.click('text=Dois jogadores'); g.select_option('#tc','1|0'); g.click('#noCam')
    mv=lambda u:(g.click(f'#lb [data-s={u[:2]}]'),g.click(f'#lb [data-s={u[2:]}]'))
    mv('e2e4'); mv('e7e5'); J("__app.clk.left.w=31500"); time.sleep(2); print('30s:',log()[-2:]); J("__app.clk.left.w=2500"); time.sleep(3.5); print('fim:',log()[-3:],J('__app.s.result'),g.inner_text('#stat')); mv('d2d4'); print('trava:',J('__app.s.moves').__len__()); g.screenshot(path='u1.png')
    g.click('#undo'); print('desfez, tempo volta:',J("__app.clkText('w')"),J('__app.clk.turn')); g.click('#ckp'); a=J("__app.clkText('b')"); time.sleep(1.2); print('pausa segura:',a==J("__app.clkText('b')")); g.click('#ckp')
    # ajustes persistem; só vibração
    g.click('#set'); g.click('text=Só vibração'); g.check('#sMute'); g.uncheck('#sMute'); g.evaluate("document.getElementById('evs').scrollIntoView()"); time.sleep(.2); g.screenshot(path='u2.png'); g.click('text=Fantasia'); g.click('#cfgX'); log(); mv('e7e5'); mv('g1f3'); time.sleep(1.5); print('só vibra:',log())
    g.click('#set'); g.click('text=Só voz'); g.click('#cfgX'); log(); mv('b8c6'); mv('f3e5'); mv('c6e5'); time.sleep(1.5); print('fantasia:',log())
    print('voltar fecha ajustes:'); g.click('#set'); print(J('__back()'),J("document.getElementById('cfg').open"),J('__app.s.view'))
    g.reload(); g.click('#resume'); time.sleep(.5); print('retomou:',J('__app.s.moves').__len__(),J("__app.clkText('w')"),J("__app.clkText('b')")); g.click('#home'); g.screenshot(path='u0.png',full_page=True); g.click('text=Contra o bot'); time.sleep(.2); g.evaluate("document.getElementById('botSet').scrollIntoView()"); g.screenshot(path='u3.png'); b.close()
import cv2,numpy as np
i=[cv2.imread(f'u{k}.png') for k in (1,2,3)];cv2.imwrite('u.png',np.hstack(i))
