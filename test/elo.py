# celular (página de verdade + câmera com o vídeo da partida) <-> servidor Java <-> notebook
import subprocess,threading,queue,sys,os,time,base64,json
sys.path.insert(0,'/caminho/do/chesslizer/test')
os.chdir('/caminho/do/chesslizer/test')
src=open('cam3d.py').read()
i=src.index('CAM="""')+7
CAM=src[i:src.index('"""',i)].replace('1280,960','848,478').replace('c.width=1280','c.width=848').replace('c.height=960','c.height=478')
from learnui import *
class Java:
    def __init__(s):
        s.p=subprocess.Popen(['java','-cp','jv/out','br.chesslizer.app.Prova'],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,text=True,bufsize=1)
        s.q=queue.Queue()
        s.info='{}'
        threading.Thread(target=s.le,daemon=True).start()
    def le(s):
        for l in s.p.stdout:
            if l[0]=='I':
                s.info=l[2:].strip()
            else:
                s.q.put(l[2:].rstrip('\n'))
    def diz(s,t):
        s.p.stdin.write(t.replace('\n',' ')+'\n')
        s.p.stdin.flush()
BR="""window.__li='{}';Object.assign(window.Android,{link:on=>{__j(on?'on':'off');return true},linkInfo:()=>window.__li,linkSend:t=>{__j('send '+t)},linkFrame:b=>{__j('frame '+b);return 0},linkForget:()=>__j('forget')})"""
class Mesa:
    def __init__(s,p,parte=1,vw=1366,vh=768):
        s.j=Java()
        s.parte=parte
        s.t=0
        s.b=p.chromium.launch(args=['--disable-features=LocalNetworkAccessChecks,LocalNetworkAccessChecksWebSockets','--autoplay-policy=no-user-gesture-required'])
        c=s.b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='reduce')
        g=s.g=c.new_page()
        g.route('**/*',route)
        g.expose_function('__j',lambda t:s.j.diz(t))
        g.add_init_script(INIT+';'+BR)
        g.add_init_script(CAM)
        g.on('pageerror',lambda e:print('ERRO celular',e))
        g.on('console',lambda m:m.type=='error' and '404' not in m.text and print('celular:',m.text[:200]))
        g.goto(HOST+'index.html')
        c2=s.b.new_context(viewport={'width':vw,'height':vh},device_scale_factor=1)
        n=s.n=c2.new_page()
        n.on('pageerror',lambda e:print('ERRO notebook',e))
        n.on('console',lambda m:m.type=='error' and print('notebook:',m.text[:200]))
        s.t0=None
    def pic(s,t):
        s.g.evaluate('b=>__pic(b)',base64.b64encode(open('../p%d/%05d.jpg'%(s.parte,min(int(t*3),1582)+1),'rb').read()).decode())
    def gira(s,seg=.5,vel=1):  # deixa o tempo correr: vídeo, eventos do Java e as duas telas
        a=time.time()
        while time.time()-a<seg:
            if s.t0 is not None:
                s.pic(s.T+(time.time()-s.t0)*vel)
            while not s.j.q.empty():
                k,_,d=s.j.q.get().partition(' ')
                s.g.evaluate('([a,b])=>window.__elo&&__elo(a,b)',[k,d])
            try:
                s.g.evaluate('i=>{window.__li=i}',s.j.info)
            except Exception as e:  # o app se recarrega sozinho ao restaurar uma cópia
                if 'navigation' not in str(e):
                    raise
                s.g.wait_for_load_state()
            s.g.wait_for_timeout(60)
            s.n.wait_for_timeout(20)
    def roda(s,T):
        s.T=T
        s.t0=time.time()
    def ate(s,f,seg=20,vel=1):
        a=time.time()
        while time.time()-a<seg:
            s.gira(.15,vel)
            if f():
                return True
        return False
