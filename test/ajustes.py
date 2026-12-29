# a tela Ajustes do celular: a versão e o que mudou nela
from learnui import *
with sync_playwright() as p:
    b, g = page(p)
    g.click('#set')
    g.click('#vsB')
    n = g.inner_text('#vsN')
    l = g.locator('#vsL li').count()
    g.locator('#vs').scroll_into_view_if_needed()
    time.sleep(.4)
    g.screenshot(path='aj1.png')
    g.click('#vsB')
    ok = 'Chesslizer' in n and l >= 3 and not g.is_visible('#vsL')
    print('ok   ' if ok else 'FALHA', n, l, 'itens')
    print('falhas:', int(not ok))
