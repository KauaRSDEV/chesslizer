# o aplicativo instalado (pacote .deb), achando o celular sozinho pela rede
from elo import *
with sync_playwright() as p:
    m=Mesa(p,3); g=m.g; m.gira(.5); g.click('#set'); m.gira(.2); g.click('#eOn'); m.gira(.8); g.click('#cfgX'); info=json.loads(m.j.info)
    lg=open('app.log','w'); e=subprocess.Popen(['su','tester','-c','cd ~ && dbus-run-session -- xvfb-run -a -s "-screen 0 1366x768x24" chesslizer --remote-debugging-port=9333 --disable-gpu'],stdout=lg,stderr=lg)
    b=None
    for _ in range(60):
        m.gira(.5)
        try: b=p.chromium.connect_over_cdp('http://127.0.0.1:9333'); break
        except Exception: pass
    b.new_browser_cdp_session().send('Browser.setDownloadBehavior',{'behavior':'default'}); n=b.contexts[0].pages[0]; n.on('pageerror',lambda e:print('ERRO notebook',e)); print('janela aberta:',n.title(),n.evaluate('[innerWidth,innerHeight]'),n.evaluate('typeof Mesa')); print('achou o celular:',m.ate(lambda:n.locator('#achados button').count()>0,15),n.locator('#achados').inner_text().replace('\n',' ')); n.screenshot(path='a1.png')
    n.click('#achados button'); m.gira(1.5); n.fill('#cod',info['code']); n.click('#fCod button.ouro'); m.gira(1.2); print('conectado:',n.evaluate('__mesa.on'),n.inner_text('#lig'))
    m.pic(366); n.click('#abreCam'); m.ate(lambda:'Achei' in n.inner_text('#msg'),30); n.click('text=Como está na mesa'); m.gira(.5); n.click('#comeca'); m.ate(lambda:n.is_visible('#monta') and 'Li ' in n.inner_text('#moT'),25); print(n.inner_text('#moT')); n.click('#monta [data-id=poG]') ; m.gira(1); m.roda(376); m.gira(21); n.screenshot(path='a2.png'); print(n.evaluate("__mesa.E.partida.lances.map(l=>l.s).join(' ')"),'|',n.inner_text('#stat'))
    V=lambda:g.evaluate('__app.s.view'); n.click('#logo'); m.gira(.4); n.is_visible('#certeza') and n.click('#ceS'); m.gira(.8); print('logo:',V()); n.click('#abas [data-v=aprender]'); m.gira(1); n.locator('#tela #lnGo').click(); m.gira(1); print('lição no notebook:',V(),n.locator('#tela #lsT').inner_text()[:50]); n.screenshot(path='a3.png'); n.click('#abas [data-v=puzzles]'); m.gira(.6); n.is_visible('#certeza') and n.click('#ceS'); m.gira(.8); n.locator('#tela #pzT button').nth(2).click(); m.gira(1.5); print('puzzle por tema:',V(),n.locator('#tela #lsT').inner_text()); n.screenshot(path='a4.png')
    n.click('#abas [data-v=celular]'); m.gira(1); n.locator('#telaCfg #bkS').click(); m.gira(2); print('aviso:',n.inner_text('#toque')); print('Downloads:',subprocess.run('find /home/tester -name "Chesslizer*json" -ls',shell=True,capture_output=True,text=True).stdout)
    m.j.diz('off'); m.gira(3); print('caiu:',n.inner_text('#lig')); m.j.diz('on'); print('voltou sozinho:',m.ate(lambda:n.evaluate('__mesa.on'),12))
    b.close(); e.terminate(); subprocess.run(['pkill','-u','tester']); m.b.close(); m.j.p.kill()
