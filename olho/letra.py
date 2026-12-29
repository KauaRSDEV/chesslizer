"""lê as letras e os números da borda, casa por casa, para saber de que lado ficam as brancas -> olho/letra.pt"""
import sys,cv2,time,numpy as np,torch,torch.nn as nn,torch.nn.functional as F
S=40
M=24
N=8*S+2*M
LH,LW=20,30
def anel(g,c):  # g cinza, cantos a8 h8 h1 a1 -> 32 recortes 20x30 logo fora das casas, com o tabuleiro sempre para cima: lado das brancas, coluna a ou h, pretas, a outra
    H=cv2.getPerspectiveTransform(np.float32(c),np.float32([[M,M],[M+8*S,M],[M+8*S,M+8*S],[M,M+8*S]]))
    w=cv2.warpPerspective(g,H,(N,N),flags=cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
    o=[]
    for k in range(4):
        f=np.rot90(w,k)[M+8*S:M+8*S+LH]
        o+=[f[:,M+i*S+5:M+i*S+5+LW] for i in range(8)]
    return np.stack(o)
# rot90(w,k) gira no sentido anti-horário: k=1 traz a direita para baixo? conferido em rotulo()
class Letra(nn.Module):
    def __init__(s):
        super().__init__()
        c=lambda a,b,t:nn.Sequential(nn.Conv2d(a,b,3,t,1,bias=False),nn.BatchNorm2d(b),nn.ReLU())
        s.f=nn.Sequential(c(1,20,1),c(20,28,2),c(28,40,1),c(40,48,2))
        s.o=nn.Sequential(nn.Flatten(),nn.Dropout(.4),nn.Linear(48*5*8,48),nn.ReLU(),nn.Linear(48,16))
    def forward(s,x):
        x=x.float()
        x=x-x.mean((1,2),keepdim=True)
        x=x/(x.std((1,2),keepdim=True)+6)
        return s.o(s.f(x[:,None]))
CERTO=np.array([list(range(8)),[15-i for i in range(8)],[7-i for i in range(8)],[8+i for i in range(8)]]).reshape(-1)  # A-H = 0-7, 1-8 = 8-15; embaixo A..H, coluna a 8..1, em cima H..A, coluna h 1..8
VIRADO=np.array([[7-i for i in range(8)],[8+i for i in range(8)],list(range(8)),[15-i for i in range(8)]]).reshape(-1)
def reais(p,n,rng):
    C=np.load(f'p{p}/C.npy')
    L=len(C)
    X=[]
    for j in rng.choice(L,min(n,L),replace=False):
        g=cv2.imread(f'p{p}/{j+1:05d}.jpg',0)
        u=np.linalg.norm(C[j]-np.roll(C[j],1,0),axis=1).mean()/8
        X.append(anel(g,C[j]+rng.normal(0,u*.05,(4,2))))
    return np.concatenate(X),np.tile(CERTO,len(X))
def falsas(n,rng):  # letras desenhadas, para não decorar a luz nem o lado da câmera
    import glob
    from PIL import Image,ImageDraw,ImageFont
    fs=[f for f in glob.glob('/usr/share/fonts/**/*.ttf',recursive=True) if any(k in f for k in('Sans','Arimo','Carlito','Lato','Roboto','Serif','Tinos')) and not any(k in f for k in('Math','Symbol','Noto','Emoji','Condensed','Italic','Oblique'))]
    X=[]
    Y=[]
    for _ in range(n):
        y=int(rng.integers(16))
        t='ABCDEFGH12345678'[y]
        z=Image.new('L',(120,120),0)
        f=ImageFont.truetype(fs[rng.integers(len(fs))],int(rng.integers(44,64)))
        ImageDraw.Draw(z).text((60,60),t,255,font=f,anchor='mm')
        m=np.array(z)
        if y>7:
            m=np.rot90(m,1 if rng.random()<.75 else 3)
        a=rng.normal(0,4)
        M_=cv2.getRotationMatrix2D((60,60),a,rng.uniform(.18,.3))
        M_[:,2]+= [15-60+rng.normal(0,1.6),8-60+rng.normal(0,1.6)]
        M_[0,1]+=rng.normal(0,.05)
        M_[1]*=1
        m=cv2.warpAffine(m.copy(),M_,(LW,LH),flags=cv2.INTER_AREA)/255.
        fundo=rng.uniform(60,170)
        im=np.full((LH,LW),fundo)
        k=int(rng.integers(11,21))
        im[k:]=rng.uniform(40,220)
        im=im+(rng.uniform(25,90)*(1 if rng.random()<.8 else -1))*m
        X.append(np.clip(im+rng.normal(0,3,(LH,LW)),0,255).astype(np.uint8))
        Y.append(y)
    return np.stack(X),np.array(Y)
def aug(x):
    n=len(x)
    x=x.float()
    x=x*(1+torch.randn(n,1,1)*.2)+torch.randn(n,1,1)*15
    th=torch.zeros(n,2,3)
    a=torch.randn(n)*.07
    th[:,0,0]=th[:,1,1]=1
    th[:,0,0]+=torch.randn(n)*.1
    th[:,1,1]+=torch.randn(n)*.12
    th[:,0,1]=torch.randn(n)*.15
    th[:,1,0]=torch.randn(n)*.06
    th[:,0,2]=torch.randn(n)*.12
    th[:,1,2]=torch.randn(n)*.1
    x=F.grid_sample(x[:,None],F.affine_grid(th,(n,1,LH,LW),align_corners=False),padding_mode='border',align_corners=False)
    q=torch.rand(n)<.35
    x[q]=F.avg_pool2d(F.pad(x[q],(1,1,1,1),mode='replicate'),3,1)
    q=torch.rand(n)<.2
    x[q]=F.interpolate(F.avg_pool2d(x[q],2),scale_factor=2,mode='bilinear',align_corners=False)
    r=torch.linspace(-1,1,LW)[None,None,None]*torch.randn(n,1,1,1)*14+torch.linspace(-1,1,LH)[None,None,:,None]*torch.randn(n,1,1,1)*14
    x=x+r+torch.randn_like(x)*torch.rand(n,1,1,1)*8
    return x[:,0]
MASC=torch.zeros(16,16)
MASC[:8,8:]=-30
MASC[8:,:8]=-30
def treino(ps,passos=2500,seed=0):
    rng=np.random.default_rng(seed)
    torch.manual_seed(seed)
    R=[reais(p,160,rng) for p in ps]
    fx,fy=falsas(9000,rng)
    R=[(torch.from_numpy(a),torch.from_numpy(b)) for a,b in R+[(fx,fy)]]
    n=Letra()
    o=torch.optim.AdamW(n.parameters(),2e-3,weight_decay=.05)
    sc=torch.optim.lr_scheduler.OneCycleLR(o,4e-3,total_steps=passos+1)
    for i in range(passos):
        X=[]
        Y=[]
        for a,b in R:
            k=torch.randint(0,len(a),(160//len(R)+1,))
            X.append(a[k])
            Y.append(b[k])
        x=aug(torch.cat(X))
        y=torch.cat(Y).long()
        l=F.cross_entropy(n(x)+MASC[y],y,label_smoothing=.1)
        o.zero_grad()
        l.backward()
        o.step()
        sc.step()
    n.eval()
    return n
def lado(n,a):  # a: 32 recortes; soma das provas de cada casa, com teto para nenhuma mandar sozinha
    with torch.no_grad():
        l=torch.log_softmax(n(torch.from_numpy(a))+MASC[torch.from_numpy(CERTO)],1).numpy()
    d=l[np.arange(32),CERTO]-l[np.arange(32),VIRADO]
    return np.clip(d,-3,3).sum(),(l[:, :].argmax(1)==CERTO).mean()
def prova(n,p,seed=9,m=150):
    rng=np.random.default_rng(seed)
    C=np.load(f'p{p}/C.npy')
    z=np.array([lado(n,anel(cv2.imread(f'p{p}/{j+1:05d}.jpg',0),C[j])) for j in rng.choice(len(C),m,replace=False)])
    s=z[:,0]
    return f'{p}: certo {(s>0).mean():.3f}, com certeza {(abs(s)>6).mean():.3f}, errado com certeza {(s<-6).mean():.3f}, mediana {np.median(s):.1f}, letras {z[:,1].mean():.2f}'
if __name__=='__main__':
    torch.set_num_threads(1)
    t=time.time()
    if len(sys.argv)>1:
        n=treino([],5000)
        torch.save(n.state_dict(),'olho/letra.pt')
        print([prova(n,p) for p in range(1,6)])
    else:
        for fora in ([4,5],[1,2,3],[]):
            n=treino([p for p in range(1,6) if p not in fora] if fora else [])
            print('sem ver',fora or 'nada real',*[prova(n,p) for p in (fora or range(1,6))],round(time.time()-t),sep='\n  ',flush=True)
