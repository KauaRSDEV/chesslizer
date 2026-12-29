import sys
sys.path.insert(0,'olho')
from vt2 import *
import vf2, p_lab
from p_dados import limpos
_T={}
def teste_p(n,p,passo=5):
    if p not in _T:
        P=np.load(f'p{p}/P0.npy')
        C=np.load(f'p{p}/C.npy')
        ok,pos,Y,cro,S=limpos(p,P)
        X=[]
        G=[]
        I=np.where(ok)[0][::passo]
        for j in I:
            im=cv2.cvtColor(cv2.imread(f'p{p}/{j+1:05d}.jpg'),cv2.COLOR_BGR2RGB)
            x,l,_=patches(im,C[j])
            s=np.arange(64)
            m=x.reshape(-1,3)[::7].astype(np.float32)
            X.append(x)
            G.append(np.column_stack([l,(s//8+s%8)%2==0,np.tile([*m.mean(0),m.mean(1).std()+4],(64,1))]).astype(np.float32))
        _T[p]=torch.tensor(np.concatenate(X)),torch.tensor(np.concatenate(G)),Y[I],I
    X,G,Y,I=_T[p]
    n.eval()
    with torch.no_grad():
        q=torch.cat([n(norm(X[i:i+640],G[i:i+640])).argmax(1) for i in range(0,len(X),640)]).numpy().reshape(-1,64)
    e=(q!=Y)
    pc=Y>0
    c={}
    for i,s in zip(*np.where(e)):
        k='abcdefgh'[s%8]+str(8-s//8)+':'+(KINDS[Y[i,s]] or '-')+'>'+(KINDS[q[i,s]] or '-')
        c[k]=c.get(k,0)+1
    return f'parte {p}: peças {(~e)[pc].mean():.4f} quadro inteiro {(~e).all(1).mean():.3f} (até 1 erro {(e.sum(1)<2).mean():.3f}) '+str(sorted(c.items(),key=lambda x:-x[1])[:8])
def dados_p(ps):
    z=[np.load(f'olho/p_{p}.npz') for p in ps]
    return [torch.from_numpy(np.concatenate([a[k] for a in z])) for k in 'xgy']
def treino(ps,steps,ini='olho/net_final2.pt',lr=1.1e-3,seed=1,reais=True,bs=(96,40,72),out=None,extra=None):
    torch.manual_seed(seed)
    rng=np.random.default_rng(seed)
    PX,PG,PY=dados_p(ps)
    X,G,Y=vf2.dados([(1,L1,7,3),(2,L2,8,4)],rng)
    fx,fg,fy=foto()
    X=torch.cat([X]+[fx]*6)
    G=torch.cat([G]+[fg]*6)
    Y=torch.cat([Y]+[torch.tensor(fy).long()]*6)
    if extra:
        a,b_,c=extra
        X=torch.cat([X,a])
        G=torch.cat([G,b_])
        Y=torch.cat([Y,c])
    cnt=torch.bincount(PY,minlength=13).float()
    pw=(1/cnt.clamp(50).sqrt())[PY]*torch.where(PY>0,1.,.6)
    w=torch.where(Y>0,3.,1.)
    q=[np.load(f) for f in sorted(glob.glob('olho/d_*.npz'))[2:22]]
    SX,SY,SG=[torch.from_numpy(np.concatenate([z[k] for z in q])) for k in 'xyg']
    SY=SY.long()
    n=Net().to(memory_format=torch.channels_last)
    n.load_state_dict(torch.load(ini))
    o=torch.optim.AdamW(n.parameters(),lr=lr,weight_decay=.03)
    sc=torch.optim.lr_scheduler.OneCycleLR(o,lr,total_steps=steps+1,pct_start=.15)
    n.train()
    t=time.time()
    for i in range(steps):
        k=torch.randint(0,len(SX),(bs[0],))
        r=torch.multinomial(w,bs[1],replacement=True)
        v=torch.multinomial(pw,bs[2],replacement=True)
        xb=torch.cat([norm(SX[k],SG[k],True),norm(X[r],G[r],True),norm(PX[v],PG[v],True)])
        yb=torch.cat([SY[k],Y[r],PY[v].long()])
        with torch.autocast('cpu',torch.bfloat16):
            z=n(aug(xb).to(memory_format=torch.channels_last))
        l=F_.cross_entropy(z.float(),yb,label_smoothing=.05)
        o.zero_grad()
        l.backward()
        o.step()
        sc.step()
        if i==100:
            print('100 passos em',round(time.time()-t),'s',flush=True)
    n.eval()
    out and torch.save(n.state_dict(),out)
    return n
def tudo(n):
    return '\n  '.join([teste_p(n,p) for p in (1,2,3)]+[teste2(n),'sim '+str(sim(n))])
if __name__=='__main__':
    n=Net()
    n.load_state_dict(torch.load('olho/net_final2.pt'))
    print('atual\n ',tudo(n),flush=True)
    t=time.time()
    m=treino([1],900)
    print('só com a parte 1\n ',tudo(m),round(time.time()-t),flush=True)
    m=treino([1,3],1200)
    print('partes 1 e 3\n ',tudo(m),round(time.time()-t),flush=True)
