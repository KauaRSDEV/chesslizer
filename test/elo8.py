# gravação da câmera durante a partida, vídeo na revisão do celular e trazido para o notebook
from elo import *
with sync_playwright() as p:
    m=Mesa(p,2); g,n=m.g,m.n; m.gira(1); g.click('#set'); m.gira(.2); g.click('#eOn'); m.gira(.8); g.click('#cfgX'); info=json.loads(m.j.info)
    if os.environ.get('APP'):
        from elo9 import abre; e,b9,n=abre(p,m); m.n=n; m.ate(lambda:n.locator('#achados button').count()>0,15); n.click('#achados button'); m.gira(1.5)
    else: n.goto('http://127.0.0.1:47800/'); m.gira(.8)
    n.fill('#cod',info['code']); n.click('#fCod button.ouro'); m.gira(1)
    m.pic(186); n.click('#abreCam'); m.ate(lambda:n.evaluate("document.getElementById('cam').dataset.v")=='1',12); print('achou:',m.ate(lambda:'Achei' in n.inner_text('#msg'),40))
    n.click('text=Como está na mesa'); n.select_option('#tc','10|0'); m.gira(.8); n.click('#comeca'); m.ate(lambda:n.is_visible('#monta') and 'Li ' in n.inner_text('#moT'),25); n.click('input[name=mvez][value=b] + span'); m.gira(.4)
    n.click('#monta [data-id=poG]'); print('jogando:',m.ate(lambda:n.is_visible('#tab'),12)); g.evaluate("()=>{const f=Filme.Rec.frame;window.__c=[0,0,0];Filme.Rec.frame=function(...a){const t=performance.now();f.apply(this,a);const d=performance.now()-t;__c[0]++;__c[1]+=d;__c[2]=Math.max(__c[2],d)}}"); m.roda(187); m.gira(1); print('gravando:',g.evaluate("[Filme.Rec.on,Filme.Rec.meta&&Filme.Rec.meta.id,Filme.Rec.w,Filme.Rec.h,Filme.Rec.hw]"))
    m.gira(17); m.t0=None; m.gira(8); m.t0=time.time()-0; m.T=204; m.gira(8); print('lances:',n.evaluate("__mesa.E.partida.lances.map(l=>l.s).join(' ')"),g.evaluate("JSON.stringify([Filme.Rec.meta.marcas,Filme.Rec.pend.length,Filme.Rec.psz,Filme.Rec.meta.bytes])"))
    if n.is_visible('#ask'): n.locator('#ask button').first.click(); m.gira(1)
    n.click('#fim'); print('revisão:',m.ate(lambda:n.is_visible('#revisao'),8)); m.t0=None; m.gira(3)
    print('custo por imagem (ms): média, pior',g.evaluate('[__c[1]/__c[0],__c[2],__c[0]]')); print('guardadas:',g.evaluate("Filme.Rec.todas().then(l=>l.map(x=>[x.id,x.n,x.bytes,x.dur/1e6,x.w,x.h,x.codec,x.marcas]))"))
    g.click('#film'); m.gira(1); g.click('#fmP input[value=c] + span'); print('vídeo pronto:',m.ate(lambda:g.is_visible('#fmP video'),10)); m.gira(1.5); g.screenshot(path='r1.png')
    g.click('.fm-play'); m.gira(2.5); print('tocou até',g.evaluate("document.querySelector('#fmP video').currentTime"),g.inner_text('.fm-t')); g.screenshot(path='r2.png')
    g.click('#fmP input[value="4"] + span'); m.gira(.8); print('4x:',g.inner_text('.fm-t'),g.evaluate("document.querySelector('#fmP video').duration")); g.click('#fmP input[value="1"] + span'); m.gira(.5)
    for sp in ('true','false'):
        u=g.evaluate("sp=>__app.gravar&&Filme.Rec.todas().then(l=>Filme.Rec.filme(l[l.length-1].id,sp)).then(f=>new Promise(r=>{const d=new FileReader();d.onload=()=>r([d.result,f.dur,f.marcas]);d.readAsDataURL(f.blob)}))",sp=='true'); open(f'cam_{sp}.mp4','wb').write(base64.b64decode(u[0].split(',')[1])); print('sem pausa' if sp=='true' else 'inteiro',u[1:])
    g.click('#fmX'); n.click('#film'); m.gira(1); n.screenshot(path='r3.png'); n.click('#fmP input[value=c] + span'); print('chegou no notebook:',m.ate(lambda:n.is_visible('#fmP video'),30),n.inner_text('.fm-t')); m.gira(1); n.screenshot(path='r4.png')
    if os.environ.get('APP'):
        n.click('.fm-play'); m.gira(2.5); print('tocou no aplicativo até',n.evaluate("document.querySelector('#fmP video').currentTime")); n.click('.fm-s'); m.gira(2); print(n.inner_text('.fm-m'),subprocess.run('find /home/tester -name "*camera*.mp4" -ls',shell=True,capture_output=True,text=True).stdout); b9.close(); e.terminate(); subprocess.run(['pkill','-u','tester']); m.b.close(); m.j.p.kill(); sys.exit()
    with n.expect_download() as d:
        n.click('.fm-s')
    d.value.save_as('baixado.mp4'); print('baixou',d.value.suggested_filename,os.path.getsize('baixado.mp4')); m.b.close(); m.j.p.kill()
