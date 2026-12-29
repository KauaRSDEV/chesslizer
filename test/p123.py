# a partida das partes 1 a 3 no lugar da câmera. uso: p123.py <parte> <t0> <t1> [velocidade] ; AVISO=0 desliga o aviso de lance inválido
import sys,os,time,base64,cv2,json
sys.path.insert(0,'/caminho/do/chesslizer/test')
os.chdir('/caminho/do/chesslizer/test')
src=open('cam3d.py').read()
i=src.index('CAM="""')+7
CAM=src[i:src.index('"""',i)].replace('1280,960','848,478').replace('c.width=1280','c.width=848').replace('c.height=960','c.height=478')
from learnui import *
p_=int(sys.argv[1])
T0=float(sys.argv[2])
T1=float(sys.argv[3])
VEL=float(sys.argv[4]) if len(sys.argv)>4 else 1
R=json.load(open('../olho/p_rot.json'))[str(p_)]
V='/caminho/do/chesslizer/p%d/%%05d.jpg'%p_
import chess
sys.path.insert(0,'/caminho/do/chesslizer/olho')
os.chdir('/caminho/do/chesslizer')
from p_rot import anda
o=anda()[p_]
os.chdir('/caminho/do/chesslizer/test')
k=[x for x in o if x[0]<T0-2]
pl=k[-1][2] if k else R['ini']
n0=len(k)
vez='b' if (p_==1)==(n0%2==0) else 'w'
with sync_playwright() as p:
    b,g=page(p)
    g.add_init_script(CAM)
    g.reload()
    g.wait_for_timeout(500)
    J=g.evaluate
    falas=[]
    J("()=>{window.__f=[];const n=Sound.notify;Sound.notify=(k,t,o)=>{__f.push([k,t]);return n(k,t,o)}}")
    J("a=>{Sound.S.fair=a}",os.environ.get('AVISO')!='0')
    def pic(t):
        g.evaluate('b=>__pic(b)',base64.b64encode(open(V%(min(int(t*3),1582)+1),'rb').read()).decode())
    pic(T0)
    g.click('text=Montada por mim')
    g.click('#start')
    t=time.time()
    while time.time()-t<60 and 'Achei' not in J("document.getElementById('msg').innerText"):
        g.wait_for_timeout(200)
    print('achou em',round(time.time()-t,1),J("document.getElementById('msg').innerText"))
    g.click('#start')
    t=time.time()
    while time.time()-t<30 and 'Li ' not in J("document.getElementById('poT').innerText"):
        g.wait_for_timeout(200)
    lido=J("Pos.fen").split()[0]
    print('posição lida',lido,'CERTA' if lido==pl else 'DIFERENTE de '+pl,'|',J("document.getElementById('poT').innerText"))
    g.screenshot(path='p0.png')
    if lido!=pl:
        J("p=>{Pos.place=p}",[('' if not c else c) for c in sum([[None]*int(x) if x.isdigit() else [x] for x in pl.replace('/','')],[])])
    J("v=>{document.querySelector(`input[name=pot][value=${v}]`).checked=true}",vez)
    g.click('#poG')
    g.wait_for_timeout(1200)
    print('jogando',J("[__app.s.view,document.getElementById('msg').innerText,document.getElementById('poT').innerText]"))
    t0=time.time()
    n=0
    a=''
    nf=0
    got=[]
    shot=0
    while True:
        s=T0+(time.time()-t0)*VEL
        if s>T1:
            break
        pic(s)
        g.wait_for_timeout(110)
        m=J("__app.s.moves")
        q=J("document.getElementById('ask').hidden?'':document.getElementById('ask').innerText.replace(/\\n+/g,' ').slice(0,190)")
        f=J("__f")
        if len(m)!=n:
            print(f'{s:6.1f}s',' '.join(m[n:]) if len(m)>n else 'voltou para '+str(len(m)),flush=True)
            n=len(m)
        if q!=a:
            q and print(f'    {s:6.1f}s TELA:',q,flush=True)
            a=q
        if q and not shot:
            shot=1
            g.screenshot(path='pask.png')
        for x in f[nf:]:
            if x[0] in('bad','ask','check'):
                print(f'    {s:6.1f}s VOZ {x[0]}: {x[1]}',flush=True)
        nf=len(f)
    g.screenshot(path='p1.png',full_page=True)
    w=[x[3] for x in o[n0:] if x[0]<T1-1]
    got=J("Object.values(JSON.parse(localStorage['xadrez-mesa']).m)")
    ok=[c.replace('!','')==d for c,d in zip(got,w)]
    print('certos',sum(ok),'de',len(w),'registrados',len(got),'primeiro diferente',next((i for i,x in enumerate(ok) if not x),None))
    print(J("__fen()"))
    print('avisos de dúvida falados:',sum(x[0]=='ask' for x in J('__f')))
    if os.environ.get('FIM'):
        g.click('#end')
        g.wait_for_timeout(float(os.environ['FIM'])*1000)
        g.screenshot(path='p2.png',full_page=True)
    print([e for e in J("window.__erros||[]")])
    b.close()
