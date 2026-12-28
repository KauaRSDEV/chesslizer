# bot inteiro pela Maia na câmera: a mão "joga" o que o bot pedir não dá para filmar antes, então confere fala, reserva e revisão
import time
exec(open("bot.py").read().split("\nwith sync_playwright")[0])
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/caminho/do/chesslizer/test/bot1.mjpeg'])
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,is_mobile=True,has_touch=True); g=c.new_page(); g.route('**/*',route); g.add_init_script(INIT); J=g.evaluate
    g.on('pageerror',lambda e:print('ERRO',e)); g.goto(HOST+'index.html'); g.click('text=Contra o bot'); g.fill('#rate','800'); g.select_option('#sty','ataque'); g.select_option('#tc','10|0'); g.click('#open'); time.sleep(4); g.click('#start'); t=time.time()
    while not J('__app.pending') and time.time()-t<25: time.sleep(.1)
    print('1) câmera leu',J('__app.s.moves'),'e a Maia pediu',J('__app.pending'),'| vez no relógio:',J('__app.clk.turn')); time.sleep(1.5); print([x[1] for x in J('LOG') if 'Bot' in x[1]]); g.screenshot(path='f1.png'); b.close()
    # Maia quebrada: entra o reserva
    b=p.chromium.launch(); g=b.new_page(); g.route('**/*',route); g.route('**/maia.onnx',lambda r:r.fulfill(status=404,body='')); g.add_init_script(INIT); J=g.evaluate; g.goto(HOST+'index.html'); g.click('text=Contra o bot'); g.fill('#rate','1200'); g.click('#noCam')
    for u in ['e2e4','g1f3']:
        g.click(f'#lb [data-s={u[:2]}]'); g.click(f'#lb [data-s={u[2:]}]'); time.sleep(4.5)
    print('2) sem Maia:',J('__app.Maia.state'),J('__app.s.moves')); g.click('#end'); time.sleep(12); print('revisão',J('__app.s')['done'],'/',J('__app.s')['all'],J('__app.s.grades')); b.close()
