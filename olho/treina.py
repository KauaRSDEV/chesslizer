import sys,glob,json,time,numpy as np,cv2,torch,torch.nn as nn,torch.nn.functional as F
sys.path.insert(0,'/caminho/do/chesslizer/olho')
from recorte import patches,KINDS
torch.set_num_threads(2)
torch.manual_seed(0)
def cb(a,b,k,s):
    return nn.Sequential(nn.Conv2d(a,b,k,s,k//2,bias=False),nn.BatchNorm2d(b),nn.ReLU(inplace=True))
class Net(nn.Module):
    def __init__(s):
        super().__init__()
        s.f=nn.Sequential(cb(5,24,5,2),cb(24,32,3,1),cb(32,56,3,2),cb(56,56,3,1),cb(56,96,3,2),cb(96,96,3,1),cb(96,32,1,1))
        s.e=nn.Sequential(nn.Flatten(),nn.Dropout(.25),nn.Linear(32*7*5,64),nn.ReLU())
        s.o=nn.Linear(64,13)
    def forward(s,x):
        return s.o(s.e(s.f(x)))
def norm(x,g,jit=False):  # x uint8 N,H,W,3
    x=x.permute(0,3,1,2).float()
    mu=g[:,2:5]
    sd=g[:,5]
    gm=mu.mean(1)
    if jit:
        n=len(x)
        mu=mu*(1+torch.randn(n,3)*.05)
        sd=sd*(1+torch.randn(n)*.15).clamp(.6,1.5)
        gm=mu.mean(1)*(1+torch.randn(n)*.06)
    x=(x*(gm[:,None]/mu)[:,:,None,None]-gm[:,None,None,None])/sd[:,None,None,None]
    o=torch.ones(len(x),1,56,40)
    return torch.cat([x,o*g[:,1].view(-1,1,1,1),o*g[:,0].view(-1,1,1,1)],1)
def aug(x):
    n=len(x)
    f=torch.rand(n)<.5
    x[f]=x[f].flip(3)
    th=torch.zeros(n,2,3)
    a=torch.randn(n)*.07
    sc=1+torch.randn(n)*.06
    th[:,0,0]=sc*torch.cos(a)
    th[:,0,1]=-sc*torch.sin(a)*1.4
    th[:,1,0]=sc*torch.sin(a)/1.4
    th[:,1,1]=sc*(1+torch.randn(n)*.04)
    th[:,:,2]=torch.randn(n,2)*.05
    x=F.grid_sample(x,F.affine_grid(th,x.shape,align_corners=False),padding_mode='border',align_corners=False)
    q=torch.rand(n)<.25
    if q.any():
        x[q,:3]=F.avg_pool2d(F.pad(x[q,:3],(1,1,1,1),mode='replicate'),3,1)
    q=torch.rand(n)<.35
    x[q,:3]=x[q,:3]+torch.randn(int(q.sum()),3,56,40)*torch.rand(int(q.sum()),1,1,1)*.18
    q=torch.rand(n)<.3
    x[q,:3]=x[q,:3]*(1+torch.linspace(-1,1,40).view(1,1,1,40)*torch.randn(int(q.sum()),1,1,1)*.2)
    return x
def foto():
    im=cv2.cvtColor(cv2.imread('/caminho/do/chesslizer/foto/real.png'),cv2.COLOR_BGR2RGB)
    c=np.array(json.load(open('/caminho/do/chesslizer/foto/cantos.json')),float)
    x,l,_=patches(im,c)
    y=[]
    for ch in '7r/4pppp/8/8/8/8/PPPPPPPP/RNBQKBNR'.replace('/',''):
        y+=[0]*int(ch) if ch.isdigit() else [KINDS.index(ch)]
    s=np.arange(64)
    m=x.reshape(-1,3)[::7].astype(np.float32)
    g=np.column_stack([l,(s//8+s%8)%2==0,np.tile([*m.mean(0),m.mean(1).std()+4],(64,1))]).astype(np.float32)
    return torch.tensor(x),torch.tensor(g),np.array(y)
if __name__=='__main__':
    ep=int(sys.argv[1])
    fs=sorted(glob.glob('olho/d_*.npz'))
    va=[f for f in fs if f.endswith('_0.npz')]
    tr=[f for f in fs if f not in va]
    L=lambda fs:[torch.from_numpy(np.concatenate([np.load(f)[k] for f in fs])) for k in 'xyg']
    X,Y,G=L(tr)
    o1=[np.load(f) for f in sorted(glob.glob('olho/v1/*.npz'))]
    k1=[np.where(o['g'][:,0]>=.56)[0] for o in o1]
    X,Y,G=[torch.cat([a]+[torch.from_numpy(o[n][k]) for o,k in zip(o1,k1)]) for a,n in ((X,'x'),(Y,'y'),(G,'g'))]
    del o1
    A,B,C=L(va)
    print(len(X),len(A),flush=True)
    Y=Y.long()
    fx,fg,fy=foto()
    net=Net().to(memory_format=torch.channels_last)
    if len(sys.argv)>2:
        net.load_state_dict(torch.load(sys.argv[2]))
    BS=192
    steps=ep*(len(X)//BS)
    opt=torch.optim.AdamW(net.parameters(),lr=2e-3,weight_decay=.02)
    sch=torch.optim.lr_scheduler.OneCycleLR(opt,3.5e-3 if len(sys.argv)<3 else 1.2e-3,total_steps=steps+1,pct_start=.2)
    t=time.time()
    for e in range(ep):
        net.train()
        p=torch.randperm(len(X))
        tot=0
        for i in range(len(X)//BS):
            k=p[i*BS:i*BS+BS]
            xb=aug(norm(X[k],G[k],True)).to(memory_format=torch.channels_last)
            with torch.autocast('cpu',torch.bfloat16):
                out=net(xb)
            loss=F.cross_entropy(out.float(),Y[k],label_smoothing=.05)
            opt.zero_grad()
            loss.backward()
            opt.step()
            sch.step()
            tot+=loss.item()
        net.eval()
        with torch.no_grad():
            q=torch.cat([net(norm(A[i:i+512],C[i:i+512])).argmax(1) for i in range(0,len(A),512)]).numpy()
            b=B.numpy()
            r=net(norm(fx,fg)).argmax(1).numpy()
            col=lambda z:(z>0)*1+(z>6)
        lb=C[:,0].numpy()
        print(e,round(tot/(i+1),3),'val',round((q==b).mean(),4),'peças',round((q==b)[b>0].mean(),4),'cor',round((col(q)==col(b)).mean(),4),'por inclinação',[round((q==b)[(b>0)&(lb>=u)&(lb<v)].mean(),3) for u,v in ((0,.2),(.2,.4),(.4,.7),(.7,2))],'foto',int((r==fy).sum()),'pç',int((r==fy)[fy>0].sum()),'de',int((fy>0).sum()),round(time.time()-t),flush=True)
        torch.save(net.state_dict(),'olho/net.pt')
