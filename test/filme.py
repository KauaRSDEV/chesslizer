# vídeo animado e gravação da câmera, na página do app
import sys,os,time,json,base64; sys.path.insert(0,'/caminho/do/chesslizer/test'); os.chdir('/caminho/do/chesslizer/test')
from learnui import *
PGN=open('../nota/jogo.pgn').read()
CH=os.environ.get('CH')
with sync_playwright() as p:
    b=p.chromium.launch(**({'executable_path':CH} if CH else {})); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=2,is_mobile=True,has_touch=True,accept_downloads=True); g=c.new_page(); g.route('**/*',route); g.add_init_script("window.__dl=[]")
    g.on('pageerror',lambda e:print('ERRO',e)); g.on('console',lambda m:m.type=='error' and '404' not in m.text and print('console',m.text[:300])); g.goto(HOST+'index.html'); time.sleep(.6); J=g.evaluate
    print('codecs',J("""async()=>{const o=[];for(const c of ['avc1.42e01f','vp09.00.31.08'])for(const h of ['prefer-hardware','no-preference']){try{o.push(c+' '+h+' '+(await VideoEncoder.isConfigSupported({codec:c,width:832,height:1040,bitrate:2e6,framerate:30,hardwareAcceleration:h})).supported)}catch(e){o.push(c+' '+e.name)}}return o}"""))
    J("pgn=>{document.getElementById('pgn').value=pgn;document.getElementById('load').click()}",PGN)
    time.sleep(8); print('visível',g.is_visible('#film')); g.screenshot(path='f0.png'); g.click('#film'); time.sleep(1); g.screenshot(path='f1.png')
    J("()=>{const r=document.querySelector('.fm-pos');r.value=430;r.dispatchEvent(new Event('input'))}"); time.sleep(.3); g.screenshot(path='f2.png')
    t=time.time(); r=J("""async()=>{const P={pecas:PIECES,tabuleiro:getComputedStyle(document.getElementById('lb')).backgroundImage.replace(/^url\\(["']?|["']?\\)$/g,''),marca:document.querySelector('#logo svg').outerHTML},t=performance.now();const b=await Filme.animado(__app.gravar.dados(),{gira:false,notas:true,ritmo:'normal'},P,()=>{});const u=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});return{ms:performance.now()-t,n:b.size,u}}""")
    open('anim.mp4','wb').write(base64.b64decode(r['u'].split(',')[1])); print('animado',round(r['ms']/1000,1),'s',round(r['n']/1e6,2),'MB'); b.close()
