import sys
sys.path.insert(0,'olho')
from vt2 import *
def dados(partes,rng):
    X=[]
    G=[]
    Y=[]
    for k,L,nf,nj in partes:
        usa(k)
        x,g,y=junta(L,rng,nf,nj)
        X.append(x)
        G.append(g)
        Y.append(y)
    return torch.cat(X),torch.cat(G),torch.cat(Y)
def treino(partes,steps,ini='olho/net.pt',lr=7e-4,foto_=True,seed=1):
    torch.manual_seed(seed)
    rng=np.random.default_rng(seed)
    X,G,Y=dados(partes,rng)
    if foto_:
        fx,fg,fy=foto()
        X=torch.cat([X]+[fx]*6)
        G=torch.cat([G]+[fg]*6)
        Y=torch.cat([Y]+[torch.tensor(fy).long()]*6)
    w=torch.where(Y>0,3.,1.)
    q=[np.load(f) for f in sorted(glob.glob('olho/d_*.npz'))[2:18]]
    SX,SY,SG=[torch.from_numpy(np.concatenate([z[k] for z in q])) for k in 'xyg']
    SY=SY.long()
    n=Net().to(memory_format=torch.channels_last)
    n.load_state_dict(torch.load(ini))
    o=torch.optim.AdamW(n.parameters(),lr=lr,weight_decay=.03)
    sc=torch.optim.lr_scheduler.OneCycleLR(o,lr,total_steps=steps+1,pct_start=.15)
    n.train()
    for i in range(steps):
        k=torch.randint(0,len(SX),(104,))
        r=torch.multinomial(w,88,replacement=True)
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
if __name__=='__main__':
    t=time.time()
    m=treino([(1,L1,7,3),(2,L2[:9],7,3)],900)
    print('metade do vídeo 2\n ',teste2(m),'sim',sim(m),round(time.time()-t),flush=True)
    m=treino([(1,L1,7,3),(2,L2,8,4)],1800,seed=2)
    torch.save(m.state_dict(),'olho/net_final2.pt')
    print('final\n ',teste2(m),'sim',sim(m),round(time.time()-t),flush=True)
