from playwright.sync_api import sync_playwright
import base64,time,cv2,numpy as np,http.server,threading,functools
def srv(port=8123):
    h=functools.partial(http.server.SimpleHTTPRequestHandler,directory='/caminho/do/chesslizer/olho')
    h.log_message=lambda *a:0
    class Q(http.server.SimpleHTTPRequestHandler):
        def __init__(s,*a,**k):
            super().__init__(*a,directory='/caminho/do/chesslizer/olho',**k)
        def log_message(s,*a):
            pass
    s=http.server.ThreadingHTTPServer(('127.0.0.1',port),Q)
    threading.Thread(target=s.serve_forever,daemon=True).start()
def abre(p,port=8123):
    b=p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    g=b.new_page(viewport={'width':800,'height':600})
    g.on('pageerror',lambda e:print('ERRO',e))
    g.on('console',lambda m:m.type=='error' and print(m.text[:300]))
    g.goto(f'http://127.0.0.1:{port}/cena.html')
    g.wait_for_function('window.pronto',timeout=60000)
    return b,g
def tira(g,o,q=.9):
    c=g.evaluate('o=>cena(o)',o)
    return c,cv2.imdecode(np.frombuffer(base64.b64decode(g.evaluate('q=>tira(q)',q).split(',')[1]),np.uint8),1)
if __name__=='__main__':
    srv()
    with sync_playwright() as p:
        b,g=abre(p)
        t=time.time()
        I=[]
        F='7r/4pppp/8/8/8/8/PPPPPPPP/RNBQKBNR'
        S='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'
        for i,(f,ti,y,D) in enumerate([(F,50,90,11.5),('RNBQKP2/8/8/rnbqkp2/8/8/8/8',55,0,9),(S,25,0,14),('r2q1rk1/1b3ppp/p1n1pn2/1p6/3N4/2P1B3/PP1Q1PPP/R2BR1K1',18,20,12)]):
            c,im=tira(g,dict(seed=i+3,fen=f,tilt=ti,yaw=y,D=D,f=720,tx=0,tz=0,roll=0,rz=0,own=1))
            I.append(im)
        print((time.time()-t)/4,'s por imagem')
        t=time.time()
        [tira(g,dict(seed=i+30,fen=S,tilt=15,yaw=0,D=14,f=720,tx=0,tz=0,roll=0,rz=0)) for i in range(12)]
        print((time.time()-t)/12,'s depois de aquecer')
        cv2.imwrite('/tmp/c3.png',np.vstack([np.hstack(I[:2]),np.hstack(I[2:])]))
        b.close()
