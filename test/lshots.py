from learnui import *
with sync_playwright() as p:
    b,g=page(p,rm='no-preference'); J=g.evaluate; S=lambda n:(time.sleep(.35),g.screenshot(path=f'{n}.png'))
    S('s0'); g.click('#toLearn'); S('s1'); g.click('#lnGo'); time.sleep(3.6); S('s2'); solve(g); solve(g); S('s3'); g.click('#lsB [data-s=a5]'); S('s4'); solve(g); 
    J("Learn.lesson('taticas-garfo')"); solve(g); g.click('#lsHint'); g.click('#lsHint'); S('s5'); tap(g,'d5f6'); until(g,"document.getElementById('lsGo').offsetParent"); S('s6'); g.click('#lsGo'); tap(g,'d5c7'); S('s7')
    J("Learn.lesson('aberturas-italiana')"); solve(g); time.sleep(.3); S('s8'); J("Learn.lesson('pecas-valor')");
    while J("!!Learn.step"): solve(g)
    S('s9'); g.click('#lsBack'); S('s10'); g.click('#lnPlay'); S('s11'); b.close()
import cv2,numpy as np
im=[cv2.imread(f's{k}.png') for k in range(12)]; cv2.imwrite('sa.png',np.hstack(im[:6])); cv2.imwrite('sb.png',np.hstack(im[6:]))
