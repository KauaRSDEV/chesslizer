# o mesmo recorte de src/eye.js, em numpy
import numpy as np, cv2
PW,PH=40,56
KINDS=['','P','N','B','R','Q','K','p','n','b','r','q','k']
def pose(c,w,h):
    H=cv2.getPerspectiveTransform(np.float32([[0,0],[1,0],[1,1],[0,1]]),np.float32(c)-np.float32([w/2,h/2])).astype(np.float64)
    H/=H[2,2]
    a,b,t=H[:,0]/8,H[:,1]/8,H[:,2]
    f=max(w,h)*.55*(1.5/.55)**(np.arange(61)/60)
    A=np.stack([a[0]/f,a[1]/f,np.full(61,a[2])])
    B=np.stack([b[0]/f,b[1]/f,np.full(61,b[2])])
    la,lb=np.linalg.norm(A,axis=0),np.linalg.norm(B,axis=0)
    e=(((A*B).sum(0)/(la*lb))**2+np.log(la/lb)**2)/.0004+(np.log(f/(max(w,h)*.85))/.2)**2
    k=e.argmin()
    f=f[k]
    s=2/(la[k]+lb[k])
    r1,r2=A[:,k]/la[k],B[:,k]/lb[k]
    T=np.array([t[0]/f*s,t[1]/f*s,s])
    r3=-np.cross(r1,r2)
    r3/=np.linalg.norm(r3)
    M=np.column_stack([r1,r2,r3])
    def P(X):
        q=X@M.T+T
        return q[...,:2]/q[...,2:]*f+[w/2,h/2]
    P.f=f
    P.tilt=np.degrees(np.arccos(min(1,abs(r3[2]))))
    return P
def patches(img,c):  # img RGB uint8 -> (64,PH,PW,3) uint8 cru, lean
    h,w=img.shape[:2]
    P=pose(c,w,h)
    s=np.arange(64)
    xy=np.stack([s%8+.5,s//8+.5],1)
    z=lambda dx,dy,dz: P(np.column_stack([xy+[dx,dy],np.full(64,float(dz))]))
    b=z(0,0,0)
    u=z(0,0,1)-b
    L=np.linalg.norm(u,axis=1)+1e-6
    u/=L[:,None]
    e=z(.5,0,0)-z(-.5,0,0)
    g=z(0,.5,0)-z(0,-.5,0)
    r=np.stack([-u[:,1],u[:,0]],1)
    S=np.hypot((e*r).sum(1),(g*r).sum(1))
    wd=1.1+.6*np.minimum(1,L/S/.6)
    st=wd*S/PW
    i=(np.arange(PW*2)*.5+.25-PW/2)
    j=(np.arange(PH*2)*.5+.25)
    a=i[None,None,:]*st[:,None,None]
    d=(.976*wd*S)[:,None,None]-j[None,:,None]*st[:,None,None]
    X=b[:,0,None,None]+r[:,0,None,None]*a+u[:,0,None,None]*d-.5
    Y=b[:,1,None,None]+r[:,1,None,None]*a+u[:,1,None,None]*d-.5
    X=np.broadcast_to(X,(64,PH*2,PW*2)).clip(0,w-1.01).astype(np.float32)
    Y=np.broadcast_to(Y,(64,PH*2,PW*2)).clip(0,h-1.01).astype(np.float32)
    o=cv2.remap(img,X.reshape(64*PH*2,PW*2),Y.reshape(64*PH*2,PW*2),cv2.INTER_LINEAR).reshape(64,PH,2,PW,2,3).astype(np.float32).mean((2,4))
    return np.round(o).astype(np.uint8),(L/S).astype(np.float32),P
