import sys
sys.path.insert(0,'olho')
net_=sys.argv[1]
out=sys.argv[2]
PP=[int(x) for x in (sys.argv[3] if len(sys.argv)>3 else '1,2,3').split(',')]
sys.argv=['x']
import os
from grade import *
from recorte import patches
from treina import Net,norm
A=G()
A.load_state_dict(torch.load('olho/gA2.pt'))
A.eval()
B=G()
B.load_state_dict(torch.load('olho/gB2.pt'))
B.eval()
n=Net()
n.load_state_dict(torch.load(net_))
n.eval()
t=time.time()
def orienta(q):
    s=q.sum(1)
    d=q[:,0]-q[:,1]
    # câmera do lado da coluna h
    if p>3:
        return np.float32([q[d.argmax()],q[s.argmax()],q[d.argmin()],q[s.argmin()]])
    return orienta_(q)
def orienta_(q):  # a8 embaixo à esquerda, h8 em cima à esquerda, h1 em cima à direita, a1 embaixo à direita
    s=q.sum(1)
    d=q[:,0]-q[:,1]
    return np.float32([q[d.argmin()],q[s.argmin()],q[d.argmax()],q[s.argmax()]])
for p in PP:
    F=sorted(glob.glob(f'p{p}/*.jpg'))
    cf=f'p{p}/C.npy'
    if os.path.exists(cf):
        C=np.load(cf)
    else:
        C=[]
        c=None
        for i in range(0,len(F),4):
            im=cv2.resize(cv2.cvtColor(cv2.imread(F[i]),cv2.COLOR_BGR2RGB),None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA)
            q,u,_=acha(A,B,im,c)
            if u>-5:
                q,u,_=acha(A,B,im)
            if u<-5:
                c=q
            C.append(orienta(c)*2)
        C=np.array(C)
        K=np.stack([np.median(C[max(0,i-6):i+7],0) for i in range(len(C))])
        C=np.stack([K[min(i//4,len(K)-1)] for i in range(len(F))]).astype(np.float32)
        np.save(cf,C)
    PR=np.zeros((len(F),64,13),np.float32)
    s=np.arange(64)
    for i,f in enumerate(F):
        im=cv2.cvtColor(cv2.imread(f),cv2.COLOR_BGR2RGB)
        x,l,_=patches(im,C[i])
        m=x.reshape(-1,3)[::7].astype(np.float32)
        g=np.column_stack([l,(s//8+s%8)%2==0,np.tile([*m.mean(0),m.mean(1).std()+4],(64,1))]).astype(np.float32)
        with torch.no_grad():
            PR[i]=torch.softmax(n(norm(torch.tensor(x),torch.tensor(g))),1).numpy()
    np.save(f'p{p}/{out}.npy',PR)
    print(p,len(F),round(time.time()-t),flush=True)
