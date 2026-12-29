# codificador do aparelho falhando, salvar na galeria em pedaços, cancelar, e a gravação partida por fechamento do app
import sys
from learnui import *
import base64
PGN=open('../nota/jogo.pgn').read()
FALHA="{const V=VideoEncoder.isConfigSupported.bind(VideoEncoder);VideoEncoder.isConfigSupported=async c=>c.hardwareAcceleration==='prefer-hardware'?{supported:true,config:c}:V(c)}"
NAT="window.__p=[];Object.assign(window.Android,{fileOpen:(n,m)=>{__p=[];__n=n+' '+m;return 'ok'},fileWrite:b=>{__p.push(b);return true},fileClose:o=>{__o=o;return o},fileShare(){__s=1}})"
with sync_playwright() as p:
    b=p.chromium.launch()
    c=b.new_context(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
    g=c.new_page()
    g.route('**/*',route)
    g.add_init_script(INIT+';'+NAT+';'+FALHA)
    g.on('pageerror',lambda e:print('ERRO',e))
    g.on('console',lambda m:m.type=='error' and '404' not in m.text and print('console',m.text[:200]))
    g.goto(HOST+'index.html')
    time.sleep(.5)
    J=g.evaluate
    J("pgn=>{document.getElementById('pgn').value=pgn;document.getElementById('load').click()}",PGN)
    time.sleep(1)
    g.click('#film')
    time.sleep(.6)
    g.click('#fmP input[value=rapido] + span')
    time.sleep(.3)
    g.click('.fm-s')
    time.sleep(.5)
    print('cancela:',g.inner_text('.fm-s'))
    g.click('.fm-s')
    time.sleep(.6)
    print(g.inner_text('.fm-m'),'|',g.inner_text('.fm-s'))
    g.click('.fm-s')
    until(g,"/galeria/.test(document.querySelector('.fm-m').textContent)",60)
    print(g.inner_text('.fm-m'),'|',J('[__n,__o,__p.length]'),'compartilhar visível:',g.is_visible('.fm-e'))
    open('gal.mp4','wb').write(b''.join(base64.b64decode(x) for x in J('__p')))
    g.click('#fmX')
    time.sleep(.2)
    # gravação com imagem de tamanho torto, cortada no meio e retomada
    r=J("""async()=>{const R=Filme.Rec,cv=document.createElement('canvas');cv.width=1078;cv.height=611;const x=cv.getContext('2d',{willReadFrequently:true});let i=0;const roda=async n=>{for(let k=0;k<n;k++){i++;x.fillStyle='#345';x.fillRect(0,0,1078,611);x.fillStyle='#fc4';x.fillRect(i*9%900,i*5%500,160,120);R.frame(cv,x.getImageData(0,0,1078,611),performance.now());await new Promise(r=>setTimeout(r,60))}};
      await R.begin('q1',{w:'A',b:'B'});await roda(60);R.lance(1);await roda(20);const hw=R.hw;await R.end();const m1=await R.tem('q1');await R.begin('q1',{w:'A',b:'B'});await roda(50);R.lance(2);await roda(10);await R.end();const m2=await R.tem('q1');const f=await R.filme('q1',true);for(const q of ['q2','q3','q4']){await R.begin(q,{});await roda(12);await R.end();await new Promise(r=>setTimeout(r,30))}await new Promise(r=>setTimeout(r,400));const l=(await R.todas()).map(x=>x.id);const u=await new Promise(r=>{const d=new FileReader();d.onload=()=>r(d.result);d.readAsDataURL(f.blob)});return{hw,a:[m1.w,m1.h,m1.dur/1e6,m1.marcas],b:[m2.n,m2.dur/1e6,m2.marcas],m:f.marcas,l,u}}""")
    open('q.mp4','wb').write(base64.b64decode(r.pop('u').split(',')[1]))
    print(r)
    b.close()
