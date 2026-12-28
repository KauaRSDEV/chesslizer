# fotos das telas do notebook
from elo import *; from telas import folha
PGN=open('../nota/jogo.pgn').read()
with sync_playwright() as p:
    m=Mesa(p,2); g,n=m.g,m.n; m.gira(1); g.click('#set'); m.gira(.2); g.click('#eOn'); m.gira(.8); g.click('#cfgX'); info=json.loads(m.j.info)
    n.goto('http://127.0.0.1:47800/'); m.gira(.8); n.fill('#cod',info['code']); n.click('#fCod button.ouro'); m.gira(1.5); n.screenshot(path='n1.png')
    n.click('#abas [data-v=aprender]'); m.gira(1); n.screenshot(path='n2.png'); n.click('#abas [data-v=puzzles]'); m.gira(1); n.screenshot(path='n3.png'); n.click('#abas [data-v=celular]'); m.gira(1); n.screenshot(path='n4.png',full_page=True)
    m.pic(186); n.click('#abas [data-v=partida]'); m.gira(.5); n.click('#abreCam'); m.ate(lambda:'Achei' in n.inner_text('#msg'),40); n.click('text=Como está na mesa'); n.select_option('#tc','10|0'); m.gira(.5); n.click('#comeca'); m.ate(lambda:n.is_visible('#monta') and 'Li ' in n.inner_text('#moT'),25); n.click('input[name=mvez][value=b] + span'); m.gira(.4); n.click('#monta [data-id=poG]'); m.ate(lambda:n.is_visible('#tab'),12); m.roda(187); m.gira(17); n.screenshot(path='n5.png'); m.t0=None
    if n.is_visible('#ask'): n.locator('#ask button').first.click(); m.gira(1)
    n.click('#fim'); m.ate(lambda:n.is_visible('#revisao'),8); m.gira(1); g.evaluate("()=>window.__back()"); m.gira(1); g.evaluate("pgn=>{document.getElementById('pgn').value=pgn;document.getElementById('load').click()}",PGN); m.gira(1); n.click('#abas [data-v=revisao]'); m.gira(70); n.click('.nav [data-g="0"]'); [n.keyboard.press('ArrowRight') for _ in range(44)]; m.gira(.5); n.screenshot(path='n6.png'); n.click('#abas [data-v=progresso]'); m.gira(.5); n.screenshot(path='n7.png'); m.b.close(); m.j.p.kill()
