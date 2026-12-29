import cv2,glob,json,numpy as np
P={0:[(65,667),(197,666),(329,664),(457,662),(583,661),(707,659),(830,657),(951,656),(1069,656)],1:{2:(338,555),3:(459,552),4:(577,551),5:(693,548),6:(806,547)},2:{2:(352,463),3:(464,463),4:(574,462),5:(683,461),6:(787,460)},3:{2:(366,383),3:(469,383),4:(570,383),5:(672,381)},4:{3:(472,312),4:(567,314),5:(662,315),6:(755,315)},5:{3:(475,250),4:(565,257),5:(652,260)},6:{3:(476,194),4:(560,202),5:(643,207),6:(722,211)},7:{3:(477,145),4:(558,153),5:(637,159)},8:{3:(478,98),4:(557,107),5:(634,117)}}
A=[]
B=[]
for v,d in P.items():
    for u,p in (enumerate(d) if isinstance(d,list) else d.items()):
        A.append((u,v))
        B.append(p)
H,_=cv2.findHomography(np.float32(A),np.float32(B))
e=np.linalg.norm(cv2.perspectiveTransform(np.float32([A]),H)[0]-np.float32(B),axis=1)
print('ajuste',e.mean().round(1),e.max().round(1))
F=sorted(glob.glob('vid/*.jpg'))
S=cv2.SIFT_create(5000)
g0=cv2.imread(F[0],0)
k0,d0=S.detectAndCompute(g0,None)
HH=[]
M=cv2.BFMatcher()
for i,f in enumerate(F):
    if i%2 and i:
        HH.append(HH[-1])
        continue
    k,d=S.detectAndCompute(cv2.imread(f,0),None)
    m=[a for a,b in M.knnMatch(d0,d,k=2) if a.distance<.7*b.distance]
    x=np.float32([k0[a.queryIdx].pt for a in m])
    y=np.float32([k[a.trainIdx].pt for a in m])
    q=cv2.perspectiveTransform(x[None],np.linalg.inv(H))[0]
    on=(q>-.6).all(1)&(q<8.6).all(1)
    T,z=cv2.findHomography(x[on],y[on],cv2.RANSAC,3)
    G=T@H
    HH.append(G/G[2,2])
np.save('vid/H.npy',np.array(HH))
# cantos a8 h8 h1 a1 : u=fileira(0 em 1), v = coluna (0 em h)
c=lambda G:cv2.perspectiveTransform(np.float32([[[8,8],[8,0],[0,0],[0,8]]]),G)[0]
for i in (0,80,160,320,480,610):
    print(i,np.round(c(HH[i])).astype(int).tolist())
O=[]
for i in (0,320):
    im=cv2.imread(F[i])
    for k in range(9):
        for a,b in (((k,0),(k,8)),((0,k),(8,k))):
            q=cv2.perspectiveTransform(np.float32([[a,b]]),HH[i])[0].astype(int)
            cv2.line(im,tuple(map(int,q[0])),tuple(map(int,q[1])),(0,0,255),1)
    O.append(im)
cv2.imwrite('/tmp/vg.png',np.vstack(O))
