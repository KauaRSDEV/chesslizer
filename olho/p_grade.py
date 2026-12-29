import sys
sys.path.insert(0,'olho')
sys.argv=['x']
from grade import *
A=G()
A.load_state_dict(torch.load('olho/gA2.pt'))
A.eval()
B=G()
B.load_state_dict(torch.load('olho/gB2.pt'))
B.eval()
O=[]
for p in (1,2,3):
    F=sorted(glob.glob(f'p{p}/*.jpg'))
    R=[]
    for i in range(0,len(F),60):
        im=cv2.cvtColor(cv2.imread(F[i]),cv2.COLOR_BGR2RGB)
        q,u,_=acha(A,B,cv2.resize(im,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA))
        R.append((i,(q*2).round().astype(int).tolist(),round(u,2)))
    print(p)
    [print(' ',*r) for r in R]
    for i,q,u in (R[2],R[-3]):
        im=cv2.resize(cv2.imread(F[i]),None,fx=1.5,fy=1.5)
        H=cv2.getPerspectiveTransform(Q*8,np.float32(q)*1.5)
        for k in range(9):
            for a,b in (((k,0),(k,8)),((0,k),(8,k))):
                z=cv2.perspectiveTransform(np.float32([[a,b]]),H)[0].astype(int)
                cv2.line(im,tuple(map(int,z[0])),tuple(map(int,z[1])),(0,0,255),1)
        O.append(im)
cv2.imwrite('/tmp/pg.png',np.vstack([np.hstack(O[i:i+2]) for i in (0,2,4)]))
