# câmera de mentira com o tabuleiro 3D: mesma mesa, mesma luz e mesma tinta do começo ao fim
import sys,random,numpy as np,cv2
sys.path.insert(0,'/caminho/do/chesslizer/olho')
from prova import srv,abre
import base64
class Sim:
    def __init__(s,p,seed,tilt,port,yaw=0,own=1,gold=None,size=1.12,f=720):
        srv(port)
        s.b,s.g=abre(p,port)
        s.o=dict(seed=seed,tilt=tilt,yaw=yaw,D=f*9.4/(600*.86)*size/1.12,f=f,tx=0,tz=0.2,roll=0,rz=0.03,own=1 if own else 0,fixo=1)
        if gold is not None:
            s.o['gold']=gold
        s.r=np.random.default_rng(seed)
        s.wb=s.r.uniform(.92,1.08,3)
    def foto(s,fen,mao=None,mais=None):
        c=s.g.evaluate('o=>cena(o)',{**s.o,'fen':fen,**(mais or {})})
        im=cv2.imdecode(np.frombuffer(base64.b64decode(s.g.evaluate('q=>tira(q)',.95).split(',')[1]),np.uint8),1)
        s.c=c
        s.base=im
        return s.grao(im,mao)
    def grao(s,im,mao=None):
        im=im.copy()
        if mao:
            x,y=mao
            cv2.ellipse(im,(int(x),int(y)),(70,150),25,0,360,(120,150,205),-1)
            cv2.line(im,(int(x),int(y)),(int(x)+160,600),(120,150,205),110)
        im=cv2.GaussianBlur(im,(0,0),.6).astype(np.float32)*s.wb*s.r.uniform(.97,1.03)+s.r.normal(0,3,im.shape)
        return cv2.imencode('.jpg',im.clip(0,255).astype(np.uint8),[1,85])[1]
