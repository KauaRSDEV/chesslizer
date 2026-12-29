"""Recortes das partes 1-3 com rótulo: olho/p_{1,2,3}.npz (x,g,y,k,i) com k=posição e i=quadro."""
import sys
sys.path.insert(0,'olho')
from p_lab import *
import cv2
from recorte import patches
def limpos(p,P):
    r,pos,Y,b,S=rotula(p,P)
    n=len(P)
    cro=np.zeros((n,64),bool)
    for k in range(len(S)):  # casa que discorda quase sempre naquela posição não é mão: é o leitor errando
        i=np.where(pos==k)[0]
        if len(i)>=8:
            q=r[i]<=6
            f=(~b[i[q]]).mean(0) if q.any() else np.zeros(64)
            cro[i]=(f>.25)
    ok=((~b)&~cro).sum(1)==0
    ok&=pos>=0
    return ok,pos,Y,cro,S
def faz(p,por=7,nj=2,seed=0):
    P=np.load(f'p{p}/P0.npy')
    C=np.load(f'p{p}/C.npy')
    ok,pos,Y,cro,S=limpos(p,P)
    r=np.random.default_rng(seed+p)
    X=[]
    G=[]
    YY=[]
    K_=[]
    I=[]
    for k in range(len(S)):
        i=np.where(ok&(pos==k))[0]
        i=i if len(i) else np.where(pos==k)[0][:0]
        for j in np.unique(i[np.linspace(0,len(i)-1,por).astype(int)]) if len(i) else []:
            im0=cv2.cvtColor(cv2.imread(f'p{p}/{j+1:05d}.jpg'),cv2.COLOR_BGR2RGB)
            for z in range(nj):
                e=r.choice([1,.8,.65])
                im=cv2.resize(im0,None,fx=e,fy=e,interpolation=cv2.INTER_AREA) if e<1 else im0
                c=C[j]*e+r.normal(0,r.uniform(.4,3),(4,2))
                x,l,_=patches(im,c)
                s=np.arange(64)
                m=x.reshape(-1,3)[::7].astype(np.float32)
                g=np.column_stack([l,(s//8+s%8)%2==0,np.tile([*m.mean(0),m.mean(1).std()+4],(64,1))]).astype(np.float32)
                q=(Y[j]>0)|(r.random(64)<.4)|cro[j]
                X.append(x[q])
                G.append(g[q])
                YY.append(Y[j][q])
                K_+=[k]*int(q.sum())
                I+=[j]*int(q.sum())
    X=np.concatenate(X)
    print(p,'quadros limpos',int(ok.sum()),'posições',len(set(K_)),'de',len(S),'recortes',X.shape)
    np.savez(f'olho/p_{p}.npz',x=X,g=np.concatenate(G),y=np.concatenate(YY),k=np.array(K_),i=np.array(I))
if __name__=='__main__':
    for p in (1,2,3):
        faz(p)
