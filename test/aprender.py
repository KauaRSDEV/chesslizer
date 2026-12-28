# o quadro da câmera na aba Aprender depois de uma partida com o mentor
from elo import *
with sync_playwright() as p:
    m=Mesa(p,2); g=m.g; J=g.evaluate; m.pic(186); g.click('#tabs [data-v=learn]'); m.gira(.4); g.click('input[name=lnw][value=c] + span'); m.gira(.5); print('ao abrir:',J("[document.getElementById('camWrap').className,Math.round(document.getElementById('intro').getBoundingClientRect().width)]")); g.screenshot(path=f'ap0.png')
    g.click('#tabs [data-v=setup]'); m.gira(.2); g.click('#start'); print('achou:',m.ate(lambda:'Achei' in g.inner_text('#msg'),40)); g.click('#tabs [data-v=learn]'); m.gira(.4); g.is_visible('#lnCal') and g.click('#lnCal'); m.gira(4); print('calibrada:',J("document.getElementById('camWrap').className")); 
    g.click('#set'); m.gira(.3); g.click('#eOn'); m.gira(.8); g.click('#cfgX'); info=json.loads(m.j.info); n=m.n; n.goto('http://127.0.0.1:47800/'); m.gira(.8); n.fill('#cod',info['code']); n.click('#fCod button.ouro'); m.gira(1); n.click('#fechaCam'); m.gira(1)
    print('câmera fechada pelo notebook:',J("[__app.s.view,document.getElementById('camWrap').className,Math.round(document.getElementById('intro').getBoundingClientRect().width)]")); g.screenshot(path='ap1.png'); m.b.close(); m.j.p.kill()
