import time
exec(open("bot.py").read().split("\nwith sync_playwright")[0])
with sync_playwright() as p:
    b=p.chromium.launch()
    c=b.new_context(viewport={'width':390,'height':780},device_scale_factor=1.5,is_mobile=True,has_touch=True)
    g=c.new_page()
    g.route('**/*',route)
    g.add_init_script(INIT)
    J=g.evaluate
    g.on('pageerror',lambda e:print('ERRO',e))
    g.goto(HOST+'index.html')
    time.sleep(.4)
    for m in ('Dois jogadores','Contra o bot'):
        g.click('text='+m)
        J("scrollTo(0,99999)")
        time.sleep(.3)
        r=J("(()=>{const r=document.getElementById('bar0').getBoundingClientRect();return [r.bottom,innerHeight,document.documentElement.scrollHeight-innerHeight-scrollY]})()")
        print(m,'barra termina em',r)
        g.screenshot(path=f"n{0 if m[0]=='D' else 1}.png")
        J("scrollTo(0,0)")
        time.sleep(.2)
        print('   no topo',J("document.getElementById('bar0').getBoundingClientRect().bottom"))
    # volume: bipe antigo x novo, medido no sinal (energia com peso A aproximado pelo ouvido)
    print(J("""async()=>{const A=f=>{const q=f*f;return 1.2589*(148693636*q*q)/((q+424.36)*Math.sqrt((q+11599.29)*(q+544496.41))*(q+148693636))};
      const meas=async fn=>{const c=new OfflineAudioContext(1,48000,48000);fn(c);const d=(await c.startRendering()).getChannelData(0);let pk=0;for(const x of d)pk=Math.max(pk,Math.abs(x));const N=8192,o=0;let e=0;for(let s=0;s<3;s++){for(let k=8;k<1400;k+=1){let r=0,i=0;const w=2*Math.PI*k/N;for(let n=0;n<N;n+=2){const v=d[960+s*2048+n];r+=v*Math.cos(w*n);i-=v*Math.sin(w*n)}e+=(r*r+i*i)*A(k*48000/N)**2}}return[pk,e]};
      const old=(T,v)=>c=>{let at=.02;for(const n of [1,1.5]){for(const[m,a,d]of T.parts){const o=c.createOscillator(),g=c.createGain();o.type=T.w;o.frequency.value=T.f*n*m;g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(v*.4*a*(T.w==='square'?.35:1),at+.008);g.gain.exponentialRampToValueAtTime(.0001,at+.01+d);o.connect(g).connect(c.destination);o.start(at);o.stop(at+d+.05)}at+=T.gap}};
      const O={sino:{f:660,parts:[[1,1,.7],[2.76,.35,.3]],w:'sine',gap:.17},madeira:{f:300,parts:[[1,1.4,.09],[1.6,.6,.05]],w:'triangle',gap:.13},bipe:{f:880,parts:[[1,.8,.1]],w:'square',gap:.14}},r=[];
      for(const k in O){Sound.S.tone=k;const a=await meas(old(O[k],.6)),b=await meas(c=>Sound.ring(c,'check',.02));r.push(k+': pico '+a[0].toFixed(2)+' -> '+b[0].toFixed(2)+', +'+(10*Math.log10(b[1]/a[1])).toFixed(0)+' dB')}Sound.S.tone='sino';return r}"""))
    g.click('text=Dois jogadores')
    J("Sound.S.vol")
    g.click('#noCam')
    def mv(u):
        g.click(f'#lb [data-s={u[:2]}]')
        g.click(f'#lb [data-s={u[2:]}]')
    for u in 'e2e4 d7d5 e4d5 d8d5 b1c3 d5e5 f1e2 c8g4 d2d4 g4e2 g1e2 e5a5 b2b4 a5b4 c1d2 b4d4 e2d4'.split():
        mv(u)
    time.sleep(1)
    print(J("[...document.querySelectorAll('#play .mat')].map(e=>e.innerText.replace(/\\n/g,' ')+' | '+e.querySelector('.cap').getAttribute('aria-label'))"))
    g.screenshot(path='n2.png')
    g.click('#flipL')
    print(J("document.getElementById('lm0').innerText"))
    g.click('#undo')
    print('desfeito:',J("document.getElementById('lm0').innerText+'/'+document.getElementById('lm1').innerText"))
    g.click('#end')
    time.sleep(1.5)
    g.screenshot(path='n3.png')
    print('largura',J('document.documentElement.scrollWidth'))
    b.close()
import cv2,numpy as np
cv2.imwrite('n.png',np.hstack([cv2.imread(f'n{k}.png') for k in range(4)]))
