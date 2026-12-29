import sys
sys.path.insert(0,'olho')
net_=sys.argv[1]
out=sys.argv[2]
PP=[int(x) for x in (sys.argv[3] if len(sys.argv)>3 else '1,2,3').split(',')]
sys.argv=['x']
import os
torch_=None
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
torch.set_num_threads(1)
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
        c=C[i]
        if os.environ.get('PIOR'):  # grade um pouco fora do lugar, imagem mais escura e borrada
            u=np.linalg.norm(c-np.roll(c,1,0),axis=1).mean()/8
            w=i/40
            c=(c+u*.11*np.float32([[np.sin(w),np.cos(w*1.3)],[np.cos(w*.7),np.sin(w*1.1)],[np.sin(w*.9+1),np.cos(w+2)],[np.cos(w*1.2+1),np.sin(w*.8+2)]])).astype(np.float32)
            im=cv2.GaussianBlur(cv2.LUT(im,np.uint8([(v/255)**1.5*225 for v in range(256)])),(0,0),1.1)
        x,l,_=patches(im,c)
        m=x.reshape(-1,3)[::7].astype(np.float32)
        g=np.column_stack([l,(s//8+s%8)%2==0,np.tile([*m.mean(0),m.mean(1).std()+4],(64,1))]).astype(np.float32)
        with torch.no_grad():
            PR[i]=torch.softmax(n(norm(torch.tensor(x),torch.tensor(g))),1).numpy()
    np.save(f'p{p}/{out}.npy',PR)
    print(p,len(F),round(time.time()-t),flush=True)
