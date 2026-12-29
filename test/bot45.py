# a partida contra o bot (partes 4 e 5) com a câmera, no modo bot. as respostas do bot são as que ele deu na partida. uso: bot45.py <parte> <t0> <t1> [velocidade] ; AVISO=0 desliga o aviso de lance inválido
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
R=json.load(open('../olho/b_rot.json'))
V='/caminho/do/chesslizer/p%d/%%05d.jpg'%p_
P_=R['pos'][str(p_)]
i0=P_[int(T0*3)]
pl=R['F'][i0].split()[0]
vez=R['F'][i0].split()[1]
RESP={' '.join(f.split()[:4]):u for f,u in zip(R['F'],R['U'])}
BOT=os.environ.get('BOT')!='0'
with sync_playwright() as p:
    b,g=page(p)
    g.add_init_script(CAM)
    g.reload()
    g.wait_for_timeout(500)
    J=g.evaluate
    falas=[]
    J("()=>{window.__f=[];const n=Sound.notify;Sound.notify=(k,t,o)=>{__f.push([k,t]);return n(k,t,o)}}")
    J("a=>{Sound.S.fair=a}",os.environ.get('AVISO')!='0')
    J("r=>{const t=Bot.think;Bot.think=async(C,f)=>{const k=f.split(' ').slice(0,4).join(' ');await new Promise(z=>setTimeout(z,300));if(!r[k])console.error('sem resposta para '+k);return r[k]||null}}",RESP)
    def pic(t):
        g.evaluate('b=>__pic(b)',base64.b64encode(open(V%(min(int(t*3),len(P_)-1)+1),'rb').read()).decode())
    pic(T0)
    BOT and g.click('input[name=mode][value=bot] + span')
    i0 and g.click('text=Montada por mim')
    g.click('#start')
    t=time.time()
    while time.time()-t<60 and 'Achei' not in J("document.getElementById('msg').innerText"):
        g.wait_for_timeout(200)
    print('achou em',round(time.time()-t,1),J("document.getElementById('msg').innerText"))
    g.click('#start')
    t=time.time()
    while i0 and time.time()-t<30 and 'Li ' not in J("document.getElementById('poT').innerText"):
        g.wait_for_timeout(200)
    if i0:
        lido=J("Pos.fen").split()[0]
        print('posição lida',lido,'CERTA' if lido==pl else 'DIFERENTE de '+pl,'|',J("document.getElementById('poT').innerText"))
        g.screenshot(path='p0.png')
    if i0 and lido.replace('/','')[::-1]==pl.replace('/',''):
        g.click('#poX')
        print('virou o lado')
        lido=J('Pos.fen').split()[0]
    if i0 and lido!=pl:
        J("p=>{Pos.place=p}",[('' if not c else c) for c in sum([[None]*int(x) if x.isdigit() else [x] for x in pl.replace('/','')],[])])
    if i0:
        J("v=>{document.querySelector(`input[name=pot][value=${v}]`).checked=true}",vez)
        g.click('#poG')
        g.wait_for_timeout(1200)
        print('jogando',J("[__app.s.view,document.getElementById('msg').innerText,document.getElementById('poT').innerText]"))
    INI={k:int(P_.index(k+1)) for k in range(max(P_)) if k+1 in P_ and k>0}
    esp=0
    trav=0
    atraso=[]
    t0=time.time()
    n=0
    a=''
    nf=0
    got=[]
    shot=0
    while True:
        s=T0+(time.time()-t0)*VEL
        lim=INI.get(i0+n+1)  # a partida de verdade espera: o lance seguinte só acontece depois que o app registrou este
        if lim and s>lim/3-.4 and os.environ.get('HOLD')!='0':
            s=lim/3-.4
            t0=time.time()-(s-T0)/VEL
            esp=esp or time.time()
            if time.time()-esp>25:
                print(f'  TRAVOU em {s:.0f}s no lance {R["U"][i0+n]}; toquei na tela',flush=True)
                J('u=>__toca(u)',R['U'][i0+n])
                esp=0
                trav+=1
                g.wait_for_timeout(900)
        elif esp:
            atraso.append(time.time()-esp)
            esp=0
        if s>T1:
            break
        pic(s)
        g.wait_for_timeout(110)
        m=J("__app.s.moves")
        pos=P_[min(int(s*3),len(P_)-1)]-i0
        q=J("document.getElementById('ask').hidden?'':document.getElementById('ask').innerText.replace(/\\n+/g,' ').slice(0,190)")
        f=J("__f")
        if len(m)!=n:
            print(f'{s:6.1f}s [{pos}]',' '.join(m[n:]) if len(m)>n else 'voltou para '+str(len(m)),flush=True)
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
    w=R['U'][i0:P_[min(int(T1*3)-3,len(P_)-1)]]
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
