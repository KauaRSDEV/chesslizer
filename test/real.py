# o vídeo de verdade no lugar da câmera
import sys,os,time,base64,cv2
sys.path.insert(0,'/caminho/do/chesslizer/test')
os.chdir('/caminho/do/chesslizer/test')
src=open('cam3d.py').read()
i=src.index('CAM="""')+7
CAM=src[i:src.index('"""',i)].replace('1280,960','1280,720').replace('c.height=960','c.height=720')
from learnui import *
PE=os.environ.get('PE')
if PE:
    CAM=CAM.replace('c.width=1280;c.height=720','c.width=720;c.height=1280').replace('0,0,1280,720','0,0,720,1280')
T1=float(sys.argv[1]) if len(sys.argv)>1 else 67
V='/caminho/do/chesslizer/%s/%%04d.jpg'%(sys.argv[2] if len(sys.argv)>2 else 'vid')
with sync_playwright() as p:
    b,g=page(p)
    g.add_init_script(CAM)
    g.reload()
    g.wait_for_timeout(500)
    J=g.evaluate
    import numpy as np
    BUMP=os.environ.get('BUMP')
    def pic(i):
        d=open(V%i,'rb').read()
        t=i/4
        if BUMP and t>=30:  # esbarrão: um pouco aos 30 s, bastante aos 60 s
            im=cv2.imdecode(np.frombuffer(d,np.uint8),1)
            M=np.float32([[1,0,30],[0,1,-14]]) if t<62 else np.float32([[.86,.06,95],[-.06,.86,75]])
            d=cv2.imencode('.jpg',cv2.warpAffine(im,M,(1280,720),borderMode=cv2.BORDER_REPLICATE),[1,90])[1].tobytes()
        if PE:
            d=cv2.imencode('.jpg',np.rot90(cv2.imdecode(np.frombuffer(d,np.uint8),1)),[1,92])[1].tobytes()
        g.evaluate('b=>__pic(b)',base64.b64encode(d).decode())
    pic(4)
    g.click('#start')
    t=time.time()
    while time.time()-t<40 and not any(k in J("document.getElementById('msg').innerText") for k in ('Pode começar','posição inicial')):
        g.wait_for_timeout(200)
    g.wait_for_timeout(300)
    t2=time.time()-t
    while time.time()-t<45 and 'Conferindo' in J("document.getElementById('msg').innerText"):
        g.wait_for_timeout(200)
    print('grade em',round(time.time()-t,1),'s:',J("document.getElementById('msg').innerText"),[[round(c['x']),round(c['y'])] for c in J("__cantos()")])
    g.screenshot(path='r0.png')
    g.click('#start')
    g.wait_for_timeout(1500)
    print(J("[__app.s.view,document.getElementById('msg').innerText]"))
    t0=time.time()
    n=0
    a=''
    while True:
        s=(time.time()-t0)
        i=int(s*4)+8
        if i/4>T1:
            break
        pic(i)
        g.wait_for_timeout(60)
        m=J("__app.s.moves")
        q=J("document.getElementById('ask').hidden?'':document.getElementById('ask').innerText.replace(/\\n+/g,' ').slice(0,110)")
        if len(m)!=n:
            print(f'{i/4:.1f}s',' '.join(m))
            n=len(m)
        if q!=a:
            q and print(f'   {i/4:.1f}s AVISO',q)
            a=q
    g.screenshot(path='r1.png')
    print(J("__fen()"))
    b.close()
