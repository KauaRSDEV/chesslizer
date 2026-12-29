# cenas inteiras (tabuleiro, peças capturadas, mão) com os cantos anotados, para a rede que acha a grade
import sys,os
sys.path.insert(0,'/caminho/do/chesslizer/olho')
A=sys.argv
sys.argv=['x',A[1],'0','0']
from gera import *
from prova import *
sd,secs,port=int(A[1]),float(A[2]),int(A[3])
os.makedirs('olho/q',exist_ok=True)
srv(port)
t0=time.time()
n=0
Lq=[]
with sync_playwright() as p:
    b,g=abre(p,port)
    while time.time()-t0<secs:
        f=pos()
        r=random.random()
        t=U(0,15) if r<.3 else U(15,35) if r<.65 else U(35,58)
        fl=U(560,900)
        o=dict(seed=random.randrange(1<<30),fen=f,tilt=t,yaw=U(0,360) if random.random()<.45 else random.choice([0,90,180,270])+rng.normal(0,12),D=fl*9.4/(600*U(.5,1.15)),f=fl,tx=rng.normal(0,.8),tz=rng.normal(0,.7),roll=random.choice([0,1.57,3.14,4.71])+rng.normal(0,.25),rz=rng.normal(0,.12),fora=1+int(rng.integers(0,14)) if random.random()<.75 else .5,own=.88)
        c,im=tira(g,o)
        c=np.array(c)
        if (c[:,0]<-90).any() or (c[:,0]>890).any() or (c[:,1]<-90).any() or (c[:,1]>690).any():
            continue
        cv2.imwrite(f'olho/q/{sd}_{n}.jpg',im,[1,90])
        Lq.append(dict(f=f'{sd}_{n}',c=np.round(c,1).tolist(),fen=f,tilt=round(float(t),1)))
        n+=1
        if n%100==0:
            json.dump(Lq,open(f'olho/q/{sd}.json','w'))
            print(n,round(time.time()-t0),flush=True)
    json.dump(Lq,open(f'olho/q/{sd}.json','w'))
    b.close()
    print('fim',n)
