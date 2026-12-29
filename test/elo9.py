# aplicativo instalado: Stockfish completo do notebook analisando para os dois, quedas e volta, vídeo montado no notebook
from elo import *
PGN=open('../nota/jogo.pgn').read()
def abre(p,m,porta=9333):
    lg=open('app.log','w')
    e=subprocess.Popen(['su','tester','-c',f'cd ~ && dbus-run-session -- xvfb-run -a -s "-screen 0 1366x768x24" chesslizer --remote-debugging-port={porta} --disable-gpu'],stdout=lg,stderr=lg)
    b=None
    for _ in range(60):
        m.gira(.5)
        try:
            b=p.chromium.connect_over_cdp(f'http://127.0.0.1:{porta}')
            break
        except Exception:
            pass
    b.new_browser_cdp_session().send('Browser.setDownloadBehavior',{'behavior':'default'})
    n=b.contexts[0].pages[0]
    n.on('pageerror',lambda e:print('ERRO notebook',e))
    n.on('console',lambda x:x.type=='error' and print('notebook:',x.text[:200]))
    return e,b,n
if __name__=='__main__':
    with sync_playwright() as p:
        m=Mesa(p,2)
        g=m.g
        m.gira(.5)
        g.click('#set')
        m.gira(.2)
        g.click('#eOn')
        m.gira(.8)
        g.click('#cfgX')
        info=json.loads(m.j.info)
        e,b,n=abre(p,m)
        J=g.evaluate
        print('motor no notebook:',n.evaluate('Mesa.motor.info()'))
        m.ate(lambda:n.locator('#achados button').count()>0,15)
        n.click('#achados button')
        m.gira(1.5)
        n.fill('#cod',info['code'])
        n.click('#fCod button.ouro')
        m.gira(1.5)
        print('conectado:',n.evaluate('__mesa.on'),'| celular usa o motor de lá:',J("[!!Elo.motor,__app.eng.full]"))
        J("pgn=>{document.getElementById('pgn').value=pgn;document.getElementById('load').click()}",PGN)
        t=time.time()
        m.gira(2)
        n.click('#abas [data-v=revisao]')
        m.gira(1)
        print(J("document.getElementById('prog').textContent"),'|',n.inner_text('#rq'))
        n.screenshot(path='s1.png')
        print('processos:',subprocess.run("ps -eo comm,ni,%cpu | grep stockfish",shell=True,capture_output=True,text=True).stdout)
        print('revisão rápida:',m.ate(lambda:'Revisão completa' in J("document.getElementById('prog').textContent"),500),round(time.time()-t),'s',J("[document.getElementById('prog').textContent,document.getElementById('lvl').value]"),n.inner_text('#rs').replace('\n',' '))
        n.screenshot(path='s2.png')
        g.screenshot(path='s3.png')
        n.click('#film')
        m.gira(1)
        t=time.time()
        n.click('.fm-s')
        print('vídeo no notebook:',m.ate(lambda:'salvo' in n.inner_text('.fm-m').lower(),120),round(time.time()-t),'s',n.inner_text('.fm-m'))
        m.gira(1)
        print(subprocess.run('find /home/tester -name "*.mp4" -ls',shell=True,capture_output=True,text=True).stdout)
        n.click('#fmX')
        # cai no meio
        n.select_option('#prof','6000')
        m.gira(4)
        print('na precisa:',J("document.getElementById('prog').textContent"))
        m.j.diz('off')
        m.gira(4)
        print('caiu, celular segue sozinho:',J("[!!Elo.motor,__app.eng.full,document.getElementById('prog').textContent]"),'motores vivos:',subprocess.run("pgrep -c stockfish",shell=True,capture_output=True,text=True).stdout.strip())
        m.j.diz('on')
        m.ate(lambda:n.evaluate('__mesa.on'),15)
        m.gira(4)
        print('voltou:',J("[!!Elo.motor,__app.eng.full,document.getElementById('prog').textContent]"))
        n.click('#abas [data-v=celular]')
        m.gira(.5)
        n.screenshot(path='s4.png')
        n.click('#motU')
        m.gira(3)
        print('desligado nos ajustes:',J("[!!Elo.motor,__app.eng.full]"),subprocess.run("pgrep -c stockfish",shell=True,capture_output=True,text=True).stdout.strip())
        n.click('#motU')
        m.gira(2)
        print('ligado:',J("[!!Elo.motor,__app.eng.full]"))
        # o que não está na lista não passa
        n.evaluate("Mesa.motor.diz(9,'setoption name Debug Log File value /tmp/x');Mesa.motor.diz(9,'quit');Mesa.motor.diz(9,'go infinite')")
        m.gira(1)
        print('arquivo criado por comando proibido:',os.path.exists('/tmp/x'))
        b.close()
        e.terminate()
        subprocess.run(['pkill','-u','tester'])
        m.b.close()
        m.j.p.kill()
