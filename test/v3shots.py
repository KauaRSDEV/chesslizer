from learnui import *
import sys
with sync_playwright() as p:
    b,g=page(p,rm='no-preference')
    J=g.evaluate
    S=lambda n:(time.sleep(.7),g.screenshot(path=f'{n}.png'))
    S('w0')
    g.click('#tabs [data-v=learn]')
    S('w1')
    g.click('#tabs [data-v=puz]')
    S('w2')
    g.click('#pzGo')
    S('w3')
    for _ in range(4):
        solve(g)
        time.sleep(.6)
    solve_=J("Learn.step.st")
    print(solve_['x'],solve_['line'])
    u=J("(()=>{const s=Learn.step,c=new Chess(s.fen),w=c.moves({verbose:true}).filter(m=>m.san!==s.line[s.k]&&!m.captured&&!m.promotion)[0];return w.lan})()")
    tap(g,u)
    time.sleep(3.5)
    S('w4')
    g.click('#lsX')
    S('w5')
    g.click('#today')
    S('w6')
    n=0
    while J("!!Learn.step") and n<12:
        solve(g)
        n+=1
        time.sleep(.5)
    S('w7')
    print(J("document.getElementById('lsEnd').innerText"))
    g.click('#lsBack')
    time.sleep(.3)
    g.click('#tabs [data-v=setup]')
    g.click('text=Contra o bot')
    S('w8')
    g.click('#noCam')
    time.sleep(3)
    g.click('#lb [data-s=e2]')
    S('w9')
    g.click('#home')
    g.click('#set')
    S('w10')
    print('largura',J('document.documentElement.scrollWidth'))
    b.close()
import cv2,numpy as np
im=[cv2.imread(f'w{k}.png') for k in range(11)]
cv2.imwrite('wa.png',np.hstack(im[:4]))
cv2.imwrite('wb.png',np.hstack(im[4:8]))
cv2.imwrite('wc.png',np.hstack(im[8:]))
