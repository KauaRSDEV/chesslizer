from elo import *
with sync_playwright() as p:
    m=Mesa(p); g,n=m.g,m.n; m.gira(1); g.click('#set'); m.gira(.3); g.click('#eOn'); m.gira(1); g.evaluate('Elo.draw()'); g.locator('#elo').scroll_into_view_if_needed(); g.screenshot(path='e0.png'); info=json.loads(m.j.info); print(info)
    n.goto('http://127.0.0.1:47800/'); m.gira(1); n.screenshot(path='n0.png'); print('pede código:',n.is_visible('#fCod')); n.fill('#cod','000000'); n.click('#fCod button.ouro'); m.gira(.5); print('código errado:',n.inner_text('#ligM')); n.fill('#cod',info['code'][:3]+' '+info['code'][3:]); n.click('#fCod button.ouro'); m.gira(1.5); print('conectado:',n.evaluate('__mesa.on'),n.inner_text('#lig')); g.click('#cfgX'); n.screenshot(path='n1.png')
    print('largura',n.evaluate('[document.documentElement.scrollWidth,innerWidth,document.documentElement.scrollHeight,innerHeight]'))
    for v in ('progresso','celular'): n.click(f'#abas [data-v={v}]'); m.gira(.4); n.screenshot(path=f'n_{v}.png')
    m.b.close(); m.j.p.kill()
