"""lê as letras e os números da borda para saber de que lado ficam as brancas. dados -> treino -> olho/lado.pt"""
import sys,cv2,time,numpy as np,torch,torch.nn as nn,torch.nn.functional as F
S,M=24,18
N=8*S+2*M
def faixas(g,c):  # g cinza, c cantos a8 h8 h1 a1 -> 4 faixas de 18x192, com o tabuleiro para cima: brancas, h, pretas, a
    H=cv2.getPerspectiveTransform(np.float32(c),np.float32([[M,M],[M+8*S,M],[M+8*S,M+8*S],[M,M+8*S]]))
    w=cv2.warpPerspective(g,H,(N,N),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)
    return np.stack([np.rot90(w,-k)[M+8*S:,M:M+8*S] for k in range(4)])
class Lado(nn.Module):
    def __init__(s):
        super().__init__()
        c=lambda a,b,t:nn.Sequential(nn.Conv2d(a,b,3,t,1,bias=False),nn.BatchNorm2d(b),nn.ReLU())
        s.f=nn.Sequential(c(1,16,1),c(16,24,2),c(24,32,1),c(32,48,2),c(48,48,1))
        s.o=nn.Sequential(nn.Flatten(),nn.Dropout(.4),nn.Linear(48*5*48,16))
        s.w=nn.Linear(16*4,1)
    def forward(s,x):
        n=len(x)
        x=x-x.mean((2,3),keepdim=True)
        x=x/(x.std((2,3),keepdim=True)+4)
        z=s.o(s.f(x.reshape(n*4,1,M,8*S))).reshape(n,4,16)
        g=lambda a:s.w(torch.tanh(a).reshape(n,64))
        return (g(z)-g(z[:,[2,3,0,1]]))[:,0]
def dados(p,n,rng,jit=1):
    C=np.load(f'p{p}/C.npy')
    L=len(C)
    X=[]
    for j in rng.choice(L,min(n,L),replace=False):
        g=cv2.imread(f'p{p}/{j+1:05d}.jpg',0)
        u=np.linalg.norm(C[j]-np.roll(C[j],1,0),axis=1).mean()/8
        for _ in range(3 if jit else 1):
            X.append(faixas(g,C[j]+(rng.normal(0,u*.07,(4,2)) if jit else 0)))
    return np.stack(X)
def aug(x):
    n=len(x)
    x=x.float()
    x=x*(1+torch.randn(n,4,1,1)*.15)+torch.randn(n,4,1,1)*12
    q=torch.rand(n)<.4
    x[q]=F.avg_pool2d(F.pad(x[q],(1,1,1,1),mode='replicate'),3,1)
    x=x+torch.randn_like(x)*torch.rand(n,1,1,1)*9
    for i in range(n):
        for k in range(4):
            # peça ou mão em cima da borda
            if torch.rand(1)<.35:
                a=int(torch.rand(1)*150)
                b=int(20+torch.rand(1)*90)
                x[i,k,:,a:a+b]=torch.rand(1)*220
        if torch.rand(1)<.3:
            x[i,int(torch.rand(1)*4)]=torch.rand(1)*200
    d=int(torch.randint(-3,4,(1,)))
    return torch.roll(x,d,3)
def treino(ps,passos=700,seed=0):
    rng=np.random.default_rng(seed)
    torch.manual_seed(seed)
    X=[torch.from_numpy(dados(p,260,rng)) for p in ps]
    n=Lado()
    o=torch.optim.AdamW(n.parameters(),2e-3,weight_decay=.05)
    sc=torch.optim.lr_scheduler.OneCycleLR(o,4e-3,total_steps=passos+1)
    for i in range(passos):
        x=torch.cat([a[torch.randint(0,len(a),(64//len(X)+1,))] for a in X])
        v=torch.rand(len(x))<.5
        x[v]=x[v][:,[2,3,0,1]]
        l=F.binary_cross_entropy_with_logits(n(aug(x)),(~v).float())
        o.zero_grad()
        l.backward()
        o.step()
        sc.step()
    n.eval()
    return n
def prova(n,p,seed=9):
    with torch.no_grad():
        z=n(torch.from_numpy(dados(p,150,np.random.default_rng(seed),0)).float()).numpy()
    return f'{p}: certo {(z>0).mean():.3f}, sem dúvida {(abs(z)>2).mean():.3f}, errado sem dúvida {(z<-2).mean():.3f}'
if __name__=='__main__':
    torch.set_num_threads(1)
    t=time.time()
    if len(sys.argv)>1 and sys.argv[1]=='fim':
        n=treino([1,2,3,4,5],1500)
        torch.save(n.state_dict(),'olho/lado.pt')
        print([prova(n,p) for p in range(1,6)])
    else:
        for fora in ([4,5],[1],[2,3]):
            n=treino([p for p in range(1,6) if p not in fora])
            print('sem ver',fora,[prova(n,p) for p in fora],round(time.time()-t),flush=True)
