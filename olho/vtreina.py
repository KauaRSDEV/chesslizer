import sys
sys.path.insert(0,'/caminho/do/chesslizer/olho')
import json,glob,copy,time
from treina import *
import chess
F=sorted(glob.glob('vid/*.jpg'))
HH=np.load('vid/H.npy')
c0=lambda G:cv2.perspectiveTransform(np.float32([[[8,8],[8,0],[0,0],[0,8]]]),G)[0]
def pos():
    b=chess.Board()
    L=[(0,2.8,b.board_fen())]
    def mv(*ms):
        for m in ms:
            a,z=chess.parse_square(m[:2]),chess.parse_square(m[2:])
            p=b.remove_piece_at(a)
            b.set_piece_at(z,p)
    for t0,t1,ms in ((27,33,('f2f4','b8c6','b2b4','c6b4','c2c3')),(36.5,40.8,('b4c6',)),(48,48.8,('d2d3','b7b5')),(55.8,56.8,('f4f5','c8a6')),(60.2,61.2,('g1f3',)),(64.5,66.2,('e7e5',)),(73.2,88.2,('g2g3','f3e5')),(92,95.5,('c6e5',)),(97.5,99.5,('f1g2',)),(105.8,110.5,('e5d3',)),(116,121.2,('e1g1','h1f1')),(125.8,127,('d3c1',)),(131.2,145.2,('g2a8',)),(148.8,154,('a6b7',))):
        mv(*ms)
        L.append((t0,t1,b.board_fen()))
    return L
Lb=pos()
def lab(f):
    y=[]
    for ch in f.replace('/',''):
        y+=[0]*int(ch) if ch.isdigit() else [KINDS.index(ch)]
    return np.array(y)
def rec(i,rng,jit,esc=None):
    im=cv2.cvtColor(cv2.imread(F[i]),cv2.COLOR_BGR2RGB)
    k=esc or .75
    im=cv2.resize(im,None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    c=c0(HH[i])*k
    if jit:
        c=c+rng.normal(0,rng.uniform(.5,3.2),(4,2))
    x,l,_=patches(im,c)
    s=np.arange(64)
    m=x.reshape(-1,3)[::7].astype(np.float32)
    return x,np.column_stack([l,(s//8+s%8)%2==0,np.tile([*m.mean(0),m.mean(1).std()+4],(64,1))]).astype(np.float32)
def junta(L,rng,nf,nj):
    X=[]
    G=[]
    Y=[]
    for t0,t1,f in L:
        a,b=int(t0*4)+1,int(t1*4)-1
        for i in np.unique(np.linspace(a,max(a,b),nf).astype(int)):
            for j in range(nj):
                x,g=rec(i,rng,j>0 or nj>1,rng.choice([.5,.6,.75,.75]))
                X.append(x)
                G.append(g)
                Y.append(lab(f))
    return torch.tensor(np.concatenate(X)),torch.tensor(np.concatenate(G)),torch.tensor(np.concatenate(Y)).long()
def teste(n,L):
    n.eval()
    e=0
    tot=0
    pe=0
    tp=0
    M=[]
    with torch.no_grad():
        for t0,t1,f in L:
            P=torch.softmax(n(norm(*map(torch.tensor,rec(int((t0+t1)*2),None,False)))),1).numpy()
            y=lab(f)
            q=P.argmax(1)
            M.append(int((q!=y).sum()))
            pe+=(q==y)[y>0].sum()
            tp+=(y>0).sum()
        fx,fg,fy=foto()
        r=n(norm(fx,fg)).argmax(1).numpy()
    return f'erros por posição {M}, peças {pe}/{tp} | foto antiga {(r==fy).sum()}/64'
def afina(L,steps,fotoTb=False,lr=6e-4):
    torch.manual_seed(1)
    rng=np.random.default_rng(3)
    X,G,Y=junta(L,rng,7,3)
    w=torch.where(Y>0,3.,1.)
    if fotoTb:
        fx,fg,fy=foto()
        X=torch.cat([X]+[fx]*6)
        G=torch.cat([G]+[fg]*6)
        Y=torch.cat([Y]+[torch.tensor(fy).long()]*6)
        w=torch.where(Y>0,3.,1.)
    q=[np.load(f) for f in sorted(glob.glob('olho/d_*.npz'))[2:16]]
    SX,SY,SG=[torch.from_numpy(np.concatenate([z[k] for z in q])) for k in 'xyg']
    SY=SY.long()
    n=Net().to(memory_format=torch.channels_last)
    n.load_state_dict(torch.load('olho/net.pt'))
    o=torch.optim.AdamW(n.parameters(),lr=lr,weight_decay=.03)
    sc=torch.optim.lr_scheduler.OneCycleLR(o,lr,total_steps=steps+1,pct_start=.15)
    n.train()
    for i in range(steps):
        k=torch.randint(0,len(SX),(112,))
        r=torch.multinomial(w,80,replacement=True)
        xb=torch.cat([norm(SX[k],SG[k],True),norm(X[r],G[r],True)])
        yb=torch.cat([SY[k],Y[r]])
        with torch.autocast('cpu',torch.bfloat16):
            out=n(aug(xb).to(memory_format=torch.channels_last))
        l=F_.cross_entropy(out.float(),yb,label_smoothing=.05)
        o.zero_grad()
        l.backward()
        o.step()
        sc.step()
    n.eval()
    return n
import torch.nn.functional as F_
def sim(n):
    v=np.load('olho/d_11_0.npz')
    with torch.no_grad():
        q=torch.cat([n(norm(torch.from_numpy(v['x'][i:i+512]),torch.from_numpy(v['g'][i:i+512]))).argmax(1) for i in range(0,len(v['x']),512)]).numpy()
    return round((q==v['y']).mean(),4)
if __name__=='__main__':
    n=Net()
    n.load_state_dict(torch.load('olho/net.pt'))
    print('antes      ',teste(n,Lb),flush=True)
    t=time.time()
    m=afina(Lb[:6],900)
    print('só o começo',teste(m,Lb),'sim',sim(m),round(time.time()-t),flush=True)
