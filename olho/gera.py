import sys,random,time,json,numpy as np,cv2
sys.path.insert(0,'/caminho/do/chesslizer/olho')
from prova import srv,abre,tira
from recorte import patches,KINDS
from playwright.sync_api import sync_playwright
sd,secs,port=int(sys.argv[1]),float(sys.argv[2]),int(sys.argv[3])
random.seed(sd)
rng=np.random.default_rng(sd)
U=rng.uniform
L=json.load(open('puzzles/lichess.json'))
INI='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'
def pos():
    r=random.random()
    if r<.2:
        return INI
    if r<.55:
        return random.choice(L)[1].split('|')[0].split(' ')[0]
    d=random.uniform(.15,.6)
    out=[]
    for _ in range(8):
        t=''
        n=0
        for _ in range(8):
            if random.random()<d:
                t+=(str(n) if n else '')+random.choice('PNBRQKpnbrqk')
                n=0
            else:
                n+=1
        out.append(t+(str(n) if n else ''))
    return '/'.join(out)
def cls(f):
    o=[]
    for ch in f.replace('/',''):
        o+= [0]*int(ch) if ch.isdigit() else [KINDS.index(ch)]
    return np.array(o,np.uint8)
def cam():
    r=random.random()
    t=U(0,12) if r<.38 else U(12,28) if r<.72 else U(28,54)
    f=U(560,860)
    return dict(tilt=t,yaw=random.choice([0,90,180,270])+rng.normal(0,14) if random.random()<.8 else U(0,360),D=f*9.4/(600*U(.62,1.1)),f=f,tx=rng.normal(0,.35),tz=rng.normal(0,.35),roll=random.choice([0,0,0,1.57,3.14])+rng.normal(0,.15),rz=rng.normal(0,.1))
def suja(im):
    im=im.astype(np.float32)
    if random.random()<.5:
        im=cv2.GaussianBlur(im,(0,0),U(.3,1.3))
    if random.random()<.15:
        k=np.zeros((7,7),np.float32)
        a=U(0,3.14)
        cv2.line(k,(int(3-3*np.cos(a)),int(3-3*np.sin(a))),(int(3+3*np.cos(a)),int(3+3*np.sin(a))),1)
        im=cv2.filter2D(im,-1,k/k.sum())
    im=255*(im/255)**U(.75,1.35)*U(.7,1.12)
    im*=np.array([U(.82,1.12),1,U(.88,1.15)],np.float32)
    im+=rng.normal(0,U(1,9),im.shape[:2]+(1,))+rng.normal(0,U(0,4),im.shape)
    return cv2.imdecode(cv2.imencode('.jpg',im.clip(0,255).astype(np.uint8),[1,int(U(55,95))])[1],1)
if __name__=='__main__':
    srv(port)
    X=[]
    Y=[]
    G=[]
    part=0
    t0=time.time()
    n=0
    def grava():
        global X,Y,G,part
        np.savez(f'olho/d_{sd}_{part}.npz',x=np.concatenate(X),y=np.concatenate(Y),g=np.concatenate(G))
        X,Y,G=[],[],[]
        part+=1
    with sync_playwright() as p:
        b,g=abre(p,port)
        while time.time()-t0<secs:
            f=pos()
            o=dict(seed=random.randrange(1<<30),fen=f,**cam())
            c,im=tira(g,o)
            c=np.array(c)
            if (c[:,0]<-60).any() or (c[:,0]>860).any() or (c[:,1]<-60).any() or (c[:,1]>660).any():
                continue
            im=suja(im)[:,:,::-1]
            c=c+rng.normal(0,U(0,2.6),(4,2))
            x,l,_=patches(np.ascontiguousarray(im),c)
            y=cls(f)
            s=np.arange(64)
            li=((s//8+s%8)%2==0)
            m=x.reshape(-1,3)[::7].astype(np.float32)
            mu=m.mean(0)
            gm=mu.mean()
            dv=m.mean(1).std()+4
            keep=(y>0)|(rng.random(64)<.5)
            k=keep.sum()
            X.append(x[keep])
            Y.append(y[keep])
            G.append(np.column_stack([l[keep],li[keep],np.tile([*mu,dv],(k,1))]).astype(np.float32))
            n+=1
            if n%150==0:
                grava()
                print(n,round(time.time()-t0),flush=True)
        if X:
            grava()
        b.close()
    print('fim',n)
