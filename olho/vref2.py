import cv2,glob,json,numpy as np
P={0:[(165,1055),(325,1050),(490,1042),(650,1037),(808,1030),(968,1022),(1124,1015),(1280,1005),(1430,998)],1:{2:(492,888),3:(645,885),4:(792,880),5:(942,872),6:(1090,866)},2:{2:(497,756),3:(639,752),4:(781,745),5:(923,740),6:(1065,733)},3:{2:(500,636),3:(635,630),4:(771,626),5:(908,620),6:(1040,613)},4:{2:(502,527),3:(633,520),4:(763,515),5:(892,508),6:(1018,505)},5:{2:(505,422),3:(630,418),4:(753,411),5:(877,408),6:(998,402)},6:{2:(508,329),3:(625,324),4:(742,322),5:(860,318),6:(978,314)},7:{2:(511,245),3:(623,241),4:(737,238),5:(851,235),6:(963,233)},8:{2:(513,168),3:(621,164),4:(734,161),5:(845,158),6:(955,157)}}
A=[]
B=[]
for v,d in P.items():
    for u,p in (enumerate(d) if isinstance(d,list) else d.items()):
        A.append((u,v))
        B.append(((p[0]+200)/1.5,p[1]/1.5))
H,_=cv2.findHomography(np.float32(A),np.float32(B))
e=np.linalg.norm(cv2.perspectiveTransform(np.float32([A]),H)[0]-np.float32(B),axis=1)
print('ajuste',e.mean().round(1),e.max().round(1))
F=sorted(glob.glob('vid2/*.jpg'))
S=cv2.SIFT_create(4000)
k0,d0=S.detectAndCompute(cv2.imread(F[1],0),None)
HH=[]
M=cv2.BFMatcher()
G=H
for i,f in enumerate(F):
    if i%2==0 or i==1:
        k,d=S.detectAndCompute(cv2.imread(f,0),None)
        m=[a for a,b in M.knnMatch(d0,d,k=2) if a.distance<.7*b.distance]
        x=np.float32([k0[a.queryIdx].pt for a in m])
        y=np.float32([k[a.trainIdx].pt for a in m])
        q=cv2.perspectiveTransform(x[None],np.linalg.inv(H))[0]
        on=(q>-.6).all(1)&(q<8.6).all(1)
        if on.sum()>40:
            T,z=cv2.findHomography(x[on],y[on],cv2.RANSAC,3)
            G=T@H
    HH.append(G/G[2,2])
np.save('vid2/H.npy',np.array(HH))
c=lambda G:cv2.perspectiveTransform(np.float32([[[8,8],[8,0],[0,0],[0,8]]]),G)[0]
for i in (0,60,160,250,390):
    print(i,np.round(c(HH[i])).astype(int).tolist())
im=cv2.imread(F[390])
for k in range(9):
    for a,b in (((k,0),(k,8)),((0,k),(8,k))):
        q=cv2.perspectiveTransform(np.float32([[a,b]]),HH[390])[0].astype(int)
        cv2.line(im,tuple(map(int,q[0])),tuple(map(int,q[1])),(0,0,255),1)
cv2.imwrite('/tmp/v1.png',im[:,150:1200])
