import cv2,glob,json,numpy as np,sys,torch
sys.path.insert(0,'olho')
from treina import *
F=sorted(glob.glob('vid2/*.jpg'))
HH=np.load('vid2/H.npy')
c=lambda G:cv2.perspectiveTransform(np.float32([[[8,8],[8,0],[0,0],[0,8]]]),G)[0]
g=[cv2.resize(cv2.imread(f,0),(320,180)).astype(np.float32) for f in F]
d=[0]+[np.percentile(cv2.absdiff(cv2.GaussianBlur(a,(0,0),2),cv2.GaussianBlur(b,(0,0),2)),99.5) for a,b in zip(g,g[1:])]
S=[]
i=0
while i<len(F):
    j=i
    while j+1<len(F) and d[j+1]<7:
        j+=1
    if j-i>=3:
        S.append((i,j))
    i=j+1
net=Net()
net.load_state_dict(torch.load('olho/net_final.pt'))
net.eval()
sq=lambda s:'abcdefgh'[s%8]+str(8-s//8)
prev=None
O=[]
def ler(i):
    im=cv2.cvtColor(cv2.imread(F[i]),cv2.COLOR_BGR2RGB)
    x,l,_=patches(im,c(HH[i]))
    s=np.arange(64)
    m=x.reshape(-1,3)[::7].astype(np.float32)
    gg=np.column_stack([l,(s//8+s%8)%2==0,np.tile([*m.mean(0),m.mean(1).std()+4],(64,1))]).astype(np.float32)
    with torch.no_grad():
        return torch.softmax(net(norm(torch.tensor(x),torch.tensor(gg))),1).numpy()
if __name__=='__main__':
    for a,b in S:
        P=np.mean([ler(k) for k in {a+1,(a+b)//2,b-1}],0)
        y=P.argmax(1)
        if prev is not None:
            print(f'{a/4:.1f}-{b/4:.1f}s',' '.join(f'{sq(s)}:{KINDS[prev[s]] or "."}>{KINDS[y[s]] or "."}' for s in range(64) if prev[s]!=y[s]))
        else:
            print(f'{a/4:.1f}-{b/4:.1f}s')
            print('\n'.join(' '.join(KINDS[y[r*8+k]] or '.' for k in range(8)) for r in range(8)))
        prev=y
        im=cv2.resize(cv2.imread(F[(a+b)//2])[:,0:1200],(560,357))
        cv2.putText(im,f'{(a+b)/8:.1f}',(470,30),0,.8,(0,0,255),2)
        O.append(im)
    json.dump(S,open('vid2/S.json','w'))
    print(len(S))
    while len(O)%5:
        O.append(np.zeros_like(O[0]))
    R=[np.hstack(O[i:i+5]) for i in range(0,len(O),5)]
    for k in range(0,len(R),4):
        cv2.imwrite(f'/tmp/vt{k//4}.png',np.vstack(R[k:k+4]))
