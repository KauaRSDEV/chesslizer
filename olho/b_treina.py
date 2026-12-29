"""uso: b_treina.py nome [largo] partes=1,2,3 passos=3000 ini=... lr=... semente=..."""
import sys
A=dict(a.split('=') for a in sys.argv[2:] if '=' in a)
NOME=sys.argv[1]
LARGO='largo' in sys.argv
VELHO='velho' in sys.argv
sys.argv=['x']
sys.path.insert(0,'olho')
from vt2 import *
import vf2
from p360 import recorta
from p_lab import K
torch.set_num_threads(int(A.get('th',1)))
class Largo(nn.Module):
    def __init__(s):
        super().__init__()
        s.f=nn.Sequential(cb(5,32,5,2),cb(32,48,3,1),cb(48,80,3,2),cb(80,80,3,1),cb(80,128,3,2),cb(128,128,3,1),cb(128,40,1,1))
        s.e=nn.Sequential(nn.Flatten(),nn.Dropout(.3),nn.Linear(40*35,64),nn.ReLU())
        s.o=nn.Linear(64,13)
    def forward(s,x):
        return s.o(s.e(s.f(x)))
def norma(x,g,jit):  # igual a norm, com mais variação de luz e de cor
    x=x.permute(0,3,1,2).float()
    mu=g[:,2:5]
    sd=g[:,5]
    gm=mu.mean(1)
    n=len(x)
    if jit:
        mu=mu*(1+torch.randn(n,3)*.07)
        sd=sd*(1+torch.randn(n)*.2).clamp(.55,1.6)
        gm=mu.mean(1)*(1+torch.randn(n)*.09)
    x=(x*(gm[:,None]/mu)[:,:,None,None]-gm[:,None,None,None])/sd[:,None,None,None]
    o=torch.ones(n,1,56,40)
    return torch.cat([x,o*g[:,1].view(-1,1,1,1),o*(g[:,0]*(1+torch.randn(n)*(.06 if jit else 0))).view(-1,1,1,1)],1)
H_,W_=56,40
YY,XX=torch.meshgrid(torch.linspace(-1,1,H_),torch.linspace(-1,1,W_),indexing='ij')
def aug2(x):
    n=len(x)
    f=torch.rand(n)<.5
    x[f]=x[f].flip(3)
    th=torch.zeros(n,2,3)
    a=torch.randn(n)*.09
    sc=1+torch.randn(n)*.08
    th[:,0,0]=sc*torch.cos(a)
    th[:,0,1]=-sc*torch.sin(a)*1.4
    th[:,1,0]=sc*torch.sin(a)/1.4
    th[:,1,1]=sc*(1+torch.randn(n)*.06)
    th[:,:,2]=torch.randn(n,2)*.06
    x=F_.grid_sample(x,F_.affine_grid(th,x.shape,align_corners=False),padding_mode='border',align_corners=False)
    q=torch.rand(n)<.22
    m=int(q.sum())
    x[q,:3]=F_.avg_pool2d(F_.pad(x[q,:3],(1,1,1,1),mode='replicate'),3,1)
    q=torch.rand(n)<.15
    x[q,:3]=F_.interpolate(F_.avg_pool2d(x[q,:3],2),scale_factor=2,mode='bilinear',align_corners=False)
    # contraste, brilho e tom
    q=torch.rand(n)<.5
    m=int(q.sum())
    x[q,:3]=x[q,:3]*(1+torch.randn(m,1,1,1)*.18)+torch.randn(m,1,1,1)*.2+torch.randn(m,3,1,1)*.07
    # luz de lado
    q=torch.rand(n)<.4
    m=int(q.sum())
    r=torch.randn(m,2)*.25
    x[q,:3]=x[q,:3]+(XX[None]*r[:,0,None,None]+YY[None]*r[:,1,None,None])[:,None]*1.1
    # reflexo
    q=torch.rand(n)<.15
    m=int(q.sum())
    cx=torch.rand(m)*2-1
    cy=torch.rand(m)*2-1
    s_=.08+torch.rand(m)*.25
    x[q,:3]=x[q,:3]+(torch.exp(-((XX[None]-cx[:,None,None])**2+(YY[None]-cy[:,None,None])**2*1.9)/s_[:,None,None])*(torch.rand(m)*1.6)[:,None,None])[:,None]
    q=torch.rand(n)<.35
    m=int(q.sum())
    x[q,:3]=x[q,:3]+torch.randn(m,3,H_,W_)*torch.rand(m,1,1,1)*.2
    for i in torch.where(torch.rand(n)<.22)[0].tolist():  # algo na frente, vindo de baixo ou dos lados
        w=int(8+torch.rand(1)*16)
        h=int(8+torch.rand(1)*18)
        l=int(torch.rand(1)*(W_-w)) if torch.rand(1)<.5 else (0 if torch.rand(1)<.5 else W_-w)
        t=H_-h if torch.rand(1)<.6 else int(torch.rand(1)*(H_-h))
        x[i,:3,t:t+h,l:l+w]=torch.randn(3,1,1)*.25+torch.randn(1)*1.0
    return x
def aug3(x):  # peça de verdade na frente, giro e escala mais fortes, depois o resto
    n=len(x)
    d=x.clone()
    q=torch.where(torch.rand(n)<.2)[0].tolist()
    for i in q:
        j=int(torch.randint(0,n,(1,)))
        w=int(16+torch.rand(1)*12)
        u=20-w//2
        dy=int(12+torch.rand(1)*26)
        dx=int((torch.rand(1)*2-1)*20)
        h=H_-dy
        l=max(0,u+dx)
        r=min(W_,u+dx+w)
        if r-l>5:
            x[i,:3,dy:,l:r]=d[j,:3,4:4+h,l-dx:r-dx]
    th=torch.zeros(n,2,3)
    a=torch.randn(n)*.1
    sc=1+torch.randn(n)*.1
    sh=torch.randn(n)*.12
    th[:,0,0]=sc*torch.cos(a)
    th[:,0,1]=-sc*torch.sin(a)*1.4+sh
    th[:,1,0]=sc*torch.sin(a)/1.4
    th[:,1,1]=sc*(1+torch.randn(n)*.1)
    x=F_.grid_sample(x,F_.affine_grid(th,x.shape,align_corners=False),padding_mode='border',align_corners=False)
    return aug2(x)
T_={p:np.load(f'olho/t_{p}.npz') for p in (4,5)}
def prova(n,ps=(4,5)):
    n.eval()
    o=[]
    for p in ps:
        z=T_[p]
        X=torch.from_numpy(z['x'])
        G=torch.from_numpy(z['g'])
        Y=z['y']
        with torch.no_grad():
            q=torch.cat([n(norm(X[i:i+640],G[i:i+640])).argmax(1) for i in range(0,len(X),640)]).numpy().reshape(-1,64)
        e=q!=Y
        pc=Y>0
        col=lambda v:(v>0)*1+(v>6)
        c={}
        for i,s in zip(*np.where(e)):
            k='abcdefgh'[s%8]+str(8-s//8)+':'+(K[Y[i,s]] or '-')+'>'+(K[q[i,s]] or '-')
            c[k]=c.get(k,0)+1
        o.append(f'{p}: peças {(~e)[pc].mean():.4f} quadro {(~e).all(1).mean():.3f} (até 1 erro {(e.sum(1)<2).mean():.3f}) cor {(col(q)==col(Y)).all(1).mean():.3f} {sorted(c.items(),key=lambda x:-x[1])[:6]}')
    return '\n   '.join(o)
if __name__=='__main__':
    t=time.time()
    steps=int(A.get('passos',3000))
    ps=[int(x) for x in A.get('partes','1,2,3').split(',')]
    sd=int(A.get('semente',11))
    torch.manual_seed(sd)
    rng=np.random.default_rng(sd)
    z=[np.load(f'olho/p_{p}.npz') for p in ps]
    PX,PG,PY=[torch.from_numpy(np.concatenate([a[k] for a in z])) for k in 'xgy']
    pid=np.concatenate([[i]*len(a['y']) for i,a in enumerate(z)])
    PY=PY.long()
    pw=torch.zeros(len(PY))
    for i in range(len(z)):
        m=torch.from_numpy(pid==i)
        c=torch.bincount(PY[m],minlength=13).float()
        pw[m]=(1/c.clamp(150).sqrt())[PY[m]]*torch.where(PY[m]>0,1.,float(A.get('vazio',.6)))
    X,G,Y=vf2.dados([(1,L1,7,3),(2,L2,8,4)],rng)
    fx,fg,fy=foto()
    x,g,y=recorta(12)
    X=torch.cat([X]+[fx]*6+[torch.tensor(x)])
    G=torch.cat([G]+[fg]*6+[torch.tensor(g)])
    Y=torch.cat([Y]+[torch.tensor(fy).long()]*6+[torch.tensor(y).long()])
    w=torch.where(Y>0,3.,1.)
    SX=np.load('olho/sim_x.npy',mmap_mode='r')
    q=np.load('olho/sim_yg.npz')
    SY=torch.from_numpy(q['y']).long()
    SG=torch.from_numpy(q['g'])
    n=(Largo() if LARGO else Net()).to(memory_format=torch.channels_last)
    A.get('ini') and n.load_state_dict(torch.load(A['ini']))
    nr,na=norm if VELHO else norma,aug if VELHO else (aug3 if A.get('aug')=='3' else aug2)
    ema={k:v.clone() for k,v in n.state_dict().items()}
    bs=[int(v) for v in A.get('bs','88,40,80').split(',')]
    o=torch.optim.AdamW(n.parameters(),lr=1e-3,weight_decay=.03)
    sc=torch.optim.lr_scheduler.OneCycleLR(o,float(A.get('lr',1.4e-3)),total_steps=steps+1,pct_start=.15)
    n.train()
    for i in range(steps):
        k=torch.randint(0,len(SX),(bs[0],)).sort().values
        r=torch.multinomial(w,bs[1],replacement=True)
        v=torch.multinomial(pw,bs[2],replacement=True)
        xb=torch.cat([nr(torch.from_numpy(SX[np.sort(k.numpy())]),SG[k],True),nr(X[r],G[r],True),nr(PX[v],PG[v],True)])
        yb=torch.cat([SY[k],Y[r],PY[v]])
        with torch.autocast('cpu',torch.bfloat16):
            out=n(na(xb).to(memory_format=torch.channels_last))
        l=F_.cross_entropy(out.float(),yb,label_smoothing=.05)
        o.zero_grad()
        l.backward()
        o.step()
        sc.step()
        d=min(.998,(i+1)/(i+20))
        with torch.no_grad():
            for k_,p_ in n.state_dict().items():
                ema[k_].lerp_(p_,1-d) if p_.is_floating_point() else ema[k_].copy_(p_)
        if (i+1)%int(A.get('ver',1000))==0:
            b={k_:v_.clone() for k_,v_ in n.state_dict().items()}
            n.load_state_dict(ema)
            print(NOME,i+1,round(time.time()-t),'s\n  ',prova(n),flush=True)
            torch.save(ema,f'olho/n_{NOME}.pt')
            n.load_state_dict(b)
            n.train()
    n.load_state_dict(ema)
    print(NOME,'fim\n  ',prova(n),'\n   vídeos antigos',teste2(n),'sim',sim(n),round(time.time()-t),flush=True)
