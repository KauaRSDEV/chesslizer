import cv2,numpy as np,sys
# uso: p_ver.py saida parte t1 t2 ... ; endireita o tabuleiro com folga para ver as peças em pé, brancas embaixo
out=sys.argv[1]
p=sys.argv[2]
C=np.load(f'p{p}/C.npy')
I=[]
for t in map(float,sys.argv[3:]):
    i=min(int(t*3),len(C)-1)
    im=cv2.imread(f'p{p}/{i+1:05d}.jpg')
    im=im[:, 60:790]
    im=cv2.resize(im,None,fx=1.25,fy=1.25,interpolation=cv2.INTER_CUBIC)
    c=(C[i]-[60,0])*1.25
    H=cv2.getPerspectiveTransform(np.float32([[0,0],[8,0],[8,8],[0,8]]),np.float32(c))
    for f in range(8):
        for r in (0,7):
            x,y=cv2.perspectiveTransform(np.float32([[[f+.5,r+(-.35 if r==0 else 1.35)]]]),H)[0,0]
            cv2.putText(im,'abcdefgh'[f],(int(x)-8,int(y)+6),0,.6,(0,0,255),2)
    for r in range(8):
        x,y=cv2.perspectiveTransform(np.float32([[[-.12,r+.5]]]),H)[0,0]
        cv2.putText(im,str(8-r),(int(x)-6,min(590,int(y)+4)),0,.6,(0,0,255),2)
    cv2.putText(im,f'{p}:{t:g}s',(10,590),0,.8,(0,255,255),2)
    I.append(im)
w=2 if len(I)<=4 else 3 if len(I)<=9 else 5
while len(I)%w:
    I.append(np.zeros_like(I[0]))
if len(I)>9:
    I=[cv2.resize(x,(560,366)) for x in I]
cv2.imwrite(out,np.vstack([np.hstack(I[k:k+w]) for k in range(0,len(I),w)]))
