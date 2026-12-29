from learnui import *
with sync_playwright() as p:
    b,g=page(p,rm='no-preference')
    J=g.evaluate
    g.evaluate("Bot.force=['e7e5','b8c6','f8c5','g8f6','d7d6','c8g4','e8g8']")
    g.click('text=Contra o bot')
    g.click('#noCam')
    time.sleep(.5)
    def mv(u):
        g.click(f'#lb [data-s={u[:2]}]')
        g.click(f'#lb [data-s={u[2:]}]')
        time.sleep(3.2)
    for u in ('e2e4','g1f3','f1c4','f3g5','d1h5'):
        mv(u)
    print(J("__app.s.moves"))
    g.screenshot(path='x0.png')
    g.click('#end')
    t=time.time()
    while J("document.getElementById('prog').innerText").startswith('Revisando') and time.time()-t<120:
        time.sleep(1)
    print(J("__app.s.grades"))
    time.sleep(12)
    print(J("document.getElementById('prog').innerText"),J("Puz.S.made"))
    g.screenshot(path='x1.png')
    g.click('#r1')
    time.sleep(.1)
    g.screenshot(path='x2.png')
    g.click('#home')
    g.click('#tabs [data-v=puz]')
    time.sleep(.6)
    print(J("[document.getElementById('pzMy').hidden,document.getElementById('pzMy').innerText]"))
    g.screenshot(path='x3.png')
    b.close()
import cv2,numpy as np
cv2.imwrite('x.png',np.hstack([cv2.imread(f'x{k}.png') for k in range(4)]))
