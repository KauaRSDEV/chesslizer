from elo import *
with sync_playwright() as p:
    m=Mesa(p,2); g,n=m.g,m.n; m.gira(1); g.click('#set'); m.gira(.2); g.click('#eOn'); m.gira(.8); g.click('#cfgX'); info=json.loads(m.j.info); n.goto('http://127.0.0.1:47800/'); m.gira(.8); n.fill('#cod',info['code']); n.click('#fCod button.ouro'); m.gira(1)
    Z=lambda:n.evaluate("[JSON.stringify(__mesa.E.area).length,/data:/.test(JSON.stringify(__mesa.E.area)),JSON.stringify(__mesa.E.cfg).length]")
    for a in('aprender','puzzles'): n.click(f'#abas [data-v={a}]'); m.gira(.8); print(a,Z())
    n.locator('#tela #pzGo').click(); m.gira(1.5); print('puzzle',Z()); n.click('#abas [data-v=celular]'); m.gira(1); print('ajustes',Z())
    # puzzle errado e dica pelo notebook; prova da unidade; tela estreita
    n.click('#abas [data-v=puzzles]'); m.gira(.6); n.locator('#tela #lsHint').click(); m.gira(.5); print('dica:',n.locator('#tela #lsFb').inner_text())
    u=g.evaluate("(()=>{const s=Learn.step,w=s.line[s.k];const l=new Chess(s.fen).moves({verbose:true}),c=new Chess(s.fen).move(w);const m=l.find(m=>m.san!==c.san&&!m.promotion);return [m.from,m.to]})()"); n.locator(f'#tela #lsB [data-s={u[0]}]').click(); m.gira(.2); n.locator(f'#tela #lsB [data-s={u[1]}]').click(); m.gira(3); print('lance errado:',n.locator('#tela #lsFb').inner_text(),'|',n.locator('#tela #lsGo').inner_text()); n.screenshot(path='r1.png'); n.locator('#tela #lsGo').click(); m.gira(.4)
    n.click('#abas [data-v=aprender]'); m.gira(.8); print('aba',n.evaluate('__mesa.aba'),n.is_visible('#certeza')); n.locator('#tela .pv').click(); m.gira(.8); print('prova:',n.locator('#tela #lsT').inner_text()[:80]); 
    if n.locator('#tela #lsQ button').count(): n.locator('#tela #lsQ button').first.click(); m.gira(.4)
    n.screenshot(path='r2.png'); n.set_viewport_size({'width':900,'height':900}); m.gira(.4); n.screenshot(path='r3.png'); n.set_viewport_size({'width':1920,'height':1080}); m.gira(.4); n.screenshot(path='r4.png'); m.j.p.kill(); n.wait_for_timeout(1500); print('sem celular:',n.inner_text('#arVazio')); m.b.close()
