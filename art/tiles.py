# tabuleiro das fotos: casas soltas, bege e grafite, com chanfro e pintinhas
import numpy as np, cv2
S=128
N=S*8
r=np.random.default_rng(3)
im=np.full((N,N,3),(18,19,21),np.float32)
def tile(rgb,seed):
    q=np.random.default_rng(seed)
    g=3
    w=S-2*g
    c=np.array(rgb[::-1],np.float32)
    t=np.ones((w,w,3),np.float32)*c*(1+q.normal(0,.012))
    n=cv2.GaussianBlur(q.normal(0,1,(w,w)).astype(np.float32),(0,0),1)*5+q.normal(0,1.8,(w,w))
    t+=n[...,None]
    dark=rgb[0]<120
    for _ in range(26 if dark else 34):  # pintinhas da impressão
        x,y=q.integers(9,w-9,2)
        cv2.circle(t,(int(x),int(y)),1,tuple(float(v) for v in (c*(1.35 if dark else .62))),-1,cv2.LINE_AA)
    y,x=np.mgrid[0:w,0:w]
    b=9
    d=np.minimum.reduce([y,x,w-1-y,w-1-x])
    e=d<b
    side=np.argmin(np.stack([y,x,w-1-y,w-1-x]),0)
    k=np.array([1.2,1.1,.68,.8],np.float32)[side]
    t[e]*=k[e][:,None]
    t[d==b]*=1.06
    return g,w,np.clip(t,0,255)
for i in range(8):
    for j in range(8):
        g,w,t=tile((204,190,171) if (i+j)%2==0 else (84,91,97),i*8+j)
        im[i*S+g:i*S+g+w,j*S+g:j*S+g+w]=t
cv2.imwrite('board.webp',im.astype(np.uint8),[cv2.IMWRITE_WEBP_QUALITY,84])
