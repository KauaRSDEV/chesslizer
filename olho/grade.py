import sys,glob,json,time,numpy as np,cv2,torch,torch.nn as nn,torch.nn.functional as F
torch.set_num_threads(2)
cv2.setNumThreads(1)
N=128
MG=.2
def cb(a,b,k,s):
    return nn.Sequential(nn.Conv2d(a,b,k,s,k//2,bias=False),nn.BatchNorm2d(b),nn.ReLU(inplace=True))
class G(nn.Module):  # entra o recorte endireitado pelo palpite; sai quanto cada canto precisa andar e a dúvida
    def __init__(s,w=1.):
        super().__init__()
        c=[int(x*w) for x in (20,36,64,96,128)]
        s.f=nn.Sequential(cb(3,c[0],5,2),cb(c[0],c[1],3,2),cb(c[1],c[1],3,1),cb(c[1],c[2],3,2),cb(c[2],c[2],3,1),cb(c[2],c[3],3,2),cb(c[3],c[3],3,1),cb(c[3],c[4],3,2),cb(c[4],48,1,1))
        s.o=nn.Sequential(nn.Flatten(),nn.Linear(48*16,192),nn.ReLU(inplace=True),nn.Linear(192,9))
    def forward(s,x):
        return s.o(s.f(x))
Q=np.float32([[0,0],[1,0],[1,1],[0,1]])
def warp(im,q,n=N):  # q: 4 cantos do palpite (px)
    d=(Q*(1-2*MG)+MG)*n
    return cv2.warpPerspective(im,cv2.getPerspectiveTransform(q.astype(np.float32),d.astype(np.float32)),(n,n),flags=cv2.INTER_AREA if 0 else cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT,borderValue=(110,110,110))
def alvo(c,q):  # cantos verdadeiros no espaço do palpite (0..1)
    H=cv2.getPerspectiveTransform(q.astype(np.float32),Q)
    return cv2.perspectiveTransform(c[None].astype(np.float32),H)[0]
def load(js,fator=.6):
    I=[]
    C=[]
    T=[]
    FE=[]
    for j in js:
        for x in json.load(open(j)):
            im=cv2.imread(f'olho/q/{x["f"]}.jpg')
            if im is None:
                continue
            I.append(cv2.cvtColor(cv2.resize(im,None,fx=fator,fy=fator,interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB))
            C.append(np.float32(x['c'])*fator)
            T.append(x['tilt'])
            FE.append(x['fen'])
    return I,C,T,FE
def video(step=3,esc=.4):
    Fv=sorted(glob.glob('vid/*.jpg'))
    HH=np.load('vid/H.npy')
    I=[]
    C=[]
    for i in range(0,len(Fv),step):
        c=cv2.perspectiveTransform(np.float32([[[8,8],[8,0],[0,0],[0,8]]]),HH[i])[0]
        I.append(cv2.cvtColor(cv2.resize(cv2.imread(Fv[i]),None,fx=esc,fy=esc,interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB))
        C.append(c*esc)
    return I,C
def fotor(esc=.32):
    im=cv2.imread('foto/real.png')
    return cv2.cvtColor(cv2.resize(im,None,fx=esc,fy=esc,interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB),np.float32(json.load(open('foto/cantos.json')))*esc
def suja(im,r):
    im=im.copy()
    h,w=im.shape[:2]
    if r.random()<.35:  # mão ou braço
        x,y=r.uniform(0,w),r.uniform(0,h)
        a=r.uniform(0,6.28)
        col=np.array([r.uniform(120,235),0,0])
        col[1]=col[0]*r.uniform(.68,.85)
        col[2]=col[0]*r.uniform(.5,.75)
        cv2.line(im,(int(x),int(y)),(int(x+w*np.cos(a)),int(y+w*np.sin(a))),col.tolist(),int(r.uniform(.05,.16)*w))
        cv2.ellipse(im,(int(x),int(y)),(int(.09*w),int(.06*w)),np.degrees(a),0,360,(col*.95).tolist(),-1)
    for _ in range(r.integers(0,4)):  # objetos no canto da imagem
        x,y=(r.choice([r.uniform(-.1,.1),r.uniform(.9,1.1)])*w,r.uniform(0,1)*h) if r.random()<.5 else (r.uniform(0,1)*w,r.choice([r.uniform(-.1,.1),r.uniform(.9,1.1)])*h)
        s=r.uniform(.03,.16)*w
        p=np.int32([[x+s*r.uniform(-1,1)*2,y+s*r.uniform(-1,1)*2] for _ in range(4)])
        cv2.fillConvexPoly(im,cv2.convexHull(p),r.uniform(0,255,3).tolist())
    return im
def palpite(c,r,modo):  # modo 0: chute grosso | 1: quase certo
    m=c.mean(0)
    L=np.sqrt(abs(cv2.contourArea(c.astype(np.float32)))+1)
    if modo==0:
        if r.random()<.6:
            s=L*r.uniform(.55,1.9)
            a=r.uniform(-.8,.8)+r.integers(0,4)*np.pi/2
            b=(Q-.5)*s*np.array([1,r.uniform(.6,1.1)])
            q=b@np.array([[np.cos(a),np.sin(a)],[-np.sin(a),np.cos(a)]])+m+r.normal(0,.22*L,2)
        else:
            q=(c-m)*r.uniform(.7,1.45)+m+r.normal(0,.2*L,2)
            q=np.roll(q,r.integers(0,4),0)+r.normal(0,.1*L,(4,2))
        return q
    H=cv2.getPerspectiveTransform(Q,c.astype(np.float32))
    u=Q.copy().astype(np.float64)
    z=r.random()
    if z<.5:
        u+=r.choice([-1,0,1],2)*.125*r.uniform(.6,1.3)
        u=(u-.5)*r.uniform(.86,1.16,2)+.5
        u+=r.normal(0,.05,(4,2))
    else:
        u+=r.normal(0,r.uniform(.01,.07),(4,2))+r.normal(0,.03,2)
    return cv2.perspectiveTransform(np.float32([np.roll(u,r.integers(0,4),0)]),H)[0]
def perto(t):  # escolhe a ordem dos cantos (giro de 90 em 90) mais próxima do palpite
    return min((np.roll(t,k,0) for k in range(4)),key=lambda z:np.abs(z-Q).sum())
def lote(I,C,r,n,modo,pr=None):
    X=np.empty((n,N,N,3),np.uint8)
    Y=np.empty((n,8),np.float32)
    i=0
    while i<n:
        k=r.integers(len(I)) if pr is None else r.choice(len(I),p=pr)
        im,c=I[k],C[k]
        q=palpite(c,r,modo)
        if cv2.contourArea(cv2.convexHull(q.astype(np.float32)))<200 or not cv2.isContourConvex(q.astype(np.float32).reshape(-1,1,2)):
            continue
        t=perto(alvo(c,q))
        if np.abs(t-.5).max()>1.6:
            continue
        X[i]=warp(suja(im,r) if r.random()<.7 else im,q)
        Y[i]=(t-Q).ravel()
        i+=1
    x=torch.from_numpy(X).permute(0,3,1,2).float()
    f=torch.rand(n)<.5
    y=torch.from_numpy(Y)
    x[f]=x[f].flip(3)
    yy=y.view(n,4,2).clone()
    fl=yy[f][:,[1,0,3,2]]
    fl[:,:,0]*=-1
    yy[f]=fl
    g=torch.randn(n,3,1,1)*.09+1+torch.randn(n,1,1,1)*.18
    x=(255*(x/255).clamp(1e-4,1)**(1+torch.randn(n,1,1,1)*.22).clamp(.5,1.7)*g+RUIDO[torch.randint(0,64,(n,))]*torch.rand(n,1,1,1)*12).clamp(0,255)
    if r.random()<.3:
        x=F.avg_pool2d(F.pad(x,(1,1,1,1),mode='replicate'),3,1)
    return nz(x),yy.reshape(n,8)
RUIDO=torch.randn(64,3,N,N)
def nz(x):
    m=x.mean((1,2,3),keepdim=True)
    s=x.std((1,2,3),keepdim=True)+5
    return (x-m)/s
def acha(A,B,im,c0=None):  # de fora para dentro: vários chutes, três passos grossos e quatro finos; fica o de menor dúvida
    h,w=im.shape[:2]
    g=[]
    if c0 is not None:
        g=[c0]
    else:
        for a in (0,np.pi/4):
            for s in (.62,.95):
                b=(Q-.5)*np.array([min(w,h*1.25),min(h,w*1.25)])*s
                g.append(b@np.array([[np.cos(a),np.sin(a)],[-np.sin(a),np.cos(a)]])+[w/2,h/2])
    g=np.float32(g)
    with torch.no_grad():
        def passo(n,g):
            o=n(nz(torch.from_numpy(np.stack([warp(im,q) for q in g])).permute(0,3,1,2).float())).numpy()
            r=[]
            for q,z in zip(g,o):
                H=cv2.getPerspectiveTransform(Q,q)
                t=cv2.perspectiveTransform((Q+z[:8].reshape(4,2)).astype(np.float32)[None],H)[0]
                r.append(t if cv2.isContourConvex(t.reshape(-1,1,2)) and cv2.contourArea(t)>300 and np.abs(t).max()<6*w else q)
            return np.float32(r),o[:,8]
        if c0 is None:
            for _ in range(3):
                g,u=passo(A,g)
        for _ in range(4):
            g,u=passo(B,g)
        _,u=passo(B,g)
    k=int(u.argmin())
    return g[k],float(u[k]),u
def erro(c,t):
    S=np.sqrt(cv2.contourArea(t.astype(np.float32)))/8
    return min(np.abs(np.linalg.norm(np.roll(c,k,0)-t,axis=1)).max() for k in range(4))/S
def treina(I,C,modo,steps,ini=None,lr=2.5e-3,bs=128,pr=None,seed=0,teste=None,w=1.):
    torch.manual_seed(seed)
    n=G(w).to(memory_format=torch.channels_last)
    ini and n.load_state_dict(torch.load(ini))
    o=torch.optim.AdamW(n.parameters(),lr=lr,weight_decay=.02)
    sc=torch.optim.lr_scheduler.OneCycleLR(o,lr,total_steps=steps+1,pct_start=.15)
    t=time.time()
    ac=0
    from concurrent.futures import ThreadPoolExecutor
    ex=ThreadPoolExecutor(2)
    rs=[np.random.default_rng([seed,i,modo]) for i in range(4)]
    fila=[ex.submit(lote,I,C,rs[i],bs,modo,pr) for i in range(3)]
    for i in range(steps):
        x,y=fila.pop(0).result()
        fila.append(ex.submit(lote,I,C,rs[i%4],bs,modo,pr))
        n.train()
        with torch.autocast('cpu',torch.bfloat16):
            z=n(x.to(memory_format=torch.channels_last))
        z=z.float()
        e=(z[:,:8]-y).abs().mean(1)
        l=e.mean()*4+(e.detach()*torch.exp(-z[:,8])+z[:,8]).mean()*.1
        o.zero_grad()
        l.backward()
        nn.utils.clip_grad_norm_(n.parameters(),2.)
        o.step()
        sc.step()
        ac+=e.mean().item()
        if i%400==399:
            n.eval()
            print(modo,i+1,'erro',round(ac/400*8,3),'casas',round(time.time()-t),teste(n) if teste and i%800==799 else '',flush=True)
            ac=0
    n.eval()
    return n
