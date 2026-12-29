"""Recortes das partes 4 e 5 -> olho/p_4.npz, p_5.npz"""
import sys
sys.path.insert(0,'olho')
from b_med import *
import cv2
from recorte import patches
def g_(x,l):
    s=np.arange(64)
    m=x.reshape(-1,3)[::7].astype(np.float32)
    return np.column_stack([l,(s//8+s%8)%2==0,np.tile([*m.mean(0),m.mean(1).std()+4],(64,1))]).astype(np.float32)
def faz(p,por=6,nj=2,seed=0,fonte='P5'):
    P=np.load(f'p{p}/{fonte}.npy')
    C=np.load(f'p{p}/C.npy')
    ok,pos,Y,cro,b=quadros(p,P)
    r=np.random.default_rng(seed+p)
    X=[]
    G=[]
    YY=[]
    for k in sorted(set(pos)):
        i=np.where(ok&(pos==k))[0]
        for j in np.unique(i[np.linspace(0,len(i)-1,por).astype(int)]) if len(i) else []:
            im0=cv2.cvtColor(cv2.imread(f'p{p}/{j+1:05d}.jpg'),cv2.COLOR_BGR2RGB)
            for z in range(nj):
                e=r.choice([1,.8,.65])
                im=cv2.resize(im0,None,fx=e,fy=e,interpolation=cv2.INTER_AREA) if e<1 else im0
                c=C[j]*e+r.normal(0,r.uniform(.4,3),(4,2))
                x,l,_=patches(im,c)
                q=(Y[j]>0)|(r.random(64)<.4)|cro[j]
                X.append(x[q])
                G.append(g_(x,l)[q])
                YY.append(Y[j][q])
    X=np.concatenate(X)
    np.savez(f'olho/p_{p}.npz',x=X,g=np.concatenate(G),y=np.concatenate(YY))
    print(p,X.shape,np.bincount(np.concatenate(YY),minlength=13))
def prova(p,passo=3,fonte='P5'):
    P=np.load(f'p{p}/{fonte}.npy')
    C=np.load(f'p{p}/C.npy')
    ok,pos,Y,cro,b=quadros(p,P)
    I=np.where(ok)[0][::passo]
    X=[]
    G=[]
    for j in I:
        x,l,_=patches(cv2.cvtColor(cv2.imread(f'p{p}/{j+1:05d}.jpg'),cv2.COLOR_BGR2RGB),C[j])
        X.append(x)
        G.append(g_(x,l))
    np.savez(f'olho/t_{p}.npz',x=np.concatenate(X),g=np.concatenate(G),y=Y[I],i=I,pos=pos[I])
    print('prova',p,len(I))
if __name__=='__main__':
    for p in (4,5):
        faz(p)
        prova(p,4 if p==4 else 1)
