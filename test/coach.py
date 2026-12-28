# treino com o mentor na tela: dica, comentário, voltar o lance
from learnui import *
with sync_playwright() as p:
    b,g=page(p,rm='no-preference'); J=g.evaluate; g.evaluate("Bot.force=['e7e5','b8c6','g8f6','f6e4','c6d4','d7d6','d8d6','a7a6']")
    C=lambda:J("[...document.querySelectorAll('#coach p,#coach button')].filter(e=>e.offsetParent).map(e=>e.innerText)")
    def mv(u): g.click(f'#lb [data-s={u[:2]}]'); g.click(f'#lb [data-s={u[2:]}]')
    g.click('#tabs [data-v=learn]'); g.click('#lnPlay'); g.click('#lnStart'); time.sleep(2.5); print(C()); g.screenshot(path='m0.png')
    mv('e2e4'); time.sleep(3.5); print(C()); g.click('#coHint'); g.click('#coHint'); time.sleep(.3); print(C()); g.screenshot(path='m1.png')
    mv('d1h5'); time.sleep(4); print(C()); mv('h5f7') ; time.sleep(3); print('dama entregue:',C(), J("__app.s.moves")); g.screenshot(path='m2.png')
    g.click('#coBack'); time.sleep(1.5); print('voltou:',C(),J("__app.s.moves")); mv('f1c4'); time.sleep(4.5); print(C(),J("__app.s.moves")); 
    mv('h5f7'); time.sleep(2); print(C(),J("__app.s.result")); g.screenshot(path='m3.png'); print([x for x in J('LOG') if 'fala' in x]); print('largura',J('document.documentElement.scrollWidth')); time.sleep(5); print(J("__app.s.view")); J("Bot.force=['e7e5','d7d5','e7e5']")
    # modo só dicas: sem notas
    g.click('#home'); g.click('#tabs [data-v=learn]'); g.click('#lnPlay') if J("document.getElementById('lnBox').hidden") else None; g.click('text=Dou dicas'); g.click('#lnStart'); time.sleep(1.5); mv('f2f3'); time.sleep(4); print('dicas:',C()); g.click('#home'); g.click('#tabs [data-v=learn]'); g.click('#lnPlay') if J("document.getElementById('lnBox').hidden") else None; g.click('text=Só se você pedir'); g.click('#lnStart'); time.sleep(1.5); print('pedir:',C()); mv('f2f3'); time.sleep(4); print('pedir:',C()); g.click('#coHint'); print(C())
    b.close()
import cv2,numpy as np
cv2.imwrite('m.png',np.hstack([cv2.imread(f'm{k}.png') for k in range(4)]))
