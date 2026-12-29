import sys
sys.path.insert(0,'olho')
from grade import *
import random
I,C,T,FE=load(sorted(glob.glob('olho/q/*.json')))
k=np.random.default_rng(0).permutation(len(I))
va=k[:120]
tr=k[120:]
VI=[I[i] for i in va]
VC=[C[i] for i in va]
VT=np.array([T[i] for i in va])
TI=[I[i] for i in tr]
TC=[C[i] for i in tr]
def video2(step=5,esc=.4):
    F2=sorted(glob.glob('vid2/*.jpg'))
    HH=np.load('vid2/H.npy')
    return [cv2.cvtColor(cv2.resize(cv2.imread(F2[i]),None,fx=esc,fy=esc,interpolation=cv2.INTER_AREA),cv2.COLOR_BGR2RGB) for i in range(0,len(F2),step)],[cv2.perspectiveTransform(np.float32([[[8,8],[8,0],[0,0],[0,8]]]),HH[i])[0]*esc for i in range(0,len(F2),step)]
R1,RC1=video(4)
R2,RC2=video2()
ft=fotor()
def giros(im,c,k):  # celular em pé ou de cabeça para baixo
    h,w=im.shape[:2]
    M=np.array([[1,0,0],[0,1,0]],float) if k==0 else None
    if k==0:
        return im,c
    a=np.rot90(im,k).copy()
    c=c.copy()
    for _ in range(k):
        c=np.stack([c[:,1],w-1-c[:,0]],1)
        w,h=h,w
    return a,np.float32(c)
def avalia(A,B,sims=True):
    o=[]
    for nm,Is,Cs in (('v1',R1[::6],RC1[::6]),('v2',R2[::3],RC2[::3]),('foto',[ft[0]],[ft[1]]),('3d',VI if sims else [],VC)):
        if not len(Is):
            continue
        e=[]
        u=[]
        for i,(im,c) in enumerate(zip(Is,Cs)):
            im,c=giros(im,c,i%4 if nm!='foto' else 0)
            q,z,_=acha(A,B,im)
            e.append(erro(q,c))
            u.append(z)
        e=np.array(e)
        u=np.array(u)
        o.append(f'{nm}: mediana {np.median(e):.3f} casa, <0.15: {(e<.15).mean():.2f}, <0.3: {(e<.3).mean():.2f}; dúvida certa {np.percentile(u[e<.3],[50,95]).round(2) if (e<.3).any() else ""} errada {u[e>=.3].min().round(2) if (e>=.3).any() else "-"}')
    return '\n   '.join(o)
if __name__=='__main__':
    fase=sys.argv[1]
    r=len(TI)
    IA=TI+R1
    CA=TC+RC1
    p=np.r_[np.full(r,.8/r),np.full(len(R1),.2/len(R1))]
    if fase=='1':
        A=treina(IA,CA,0,1900,bs=96,pr=p)
        torch.save(A.state_dict(),'olho/gA.pt')
        B=treina(IA,CA,1,3200,bs=96,pr=p,seed=1)
        torch.save(B.state_dict(),'olho/gB.pt')
        print(avalia(A,B),flush=True)
    else:
        IA+=R2+[ft[0]]*4
        CA+=RC2+[ft[1]]*4
        p=np.r_[np.full(r,.7/r),np.full(len(R1),.12/len(R1)),np.full(len(R2),.16/len(R2)),np.full(4,.005)]
        p/=p.sum()
        A=treina(IA,CA,0,600,'olho/gA.pt',8e-4,bs=96,pr=p,seed=5)
        torch.save(A.state_dict(),'olho/gA2.pt')
        B=treina(IA,CA,1,1500,'olho/gB.pt',9e-4,bs=96,pr=p,seed=6)
        torch.save(B.state_dict(),'olho/gB2.pt')
        print(avalia(A,B),flush=True)
