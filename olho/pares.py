import sys
sys.path.insert(0,'/caminho/do/chesslizer/olho')
import json
from sim import *
sys.argv=['x','89','0','0']
from gera import pos,INI
from playwright.sync_api import sync_playwright
import os
os.makedirs('olho/tp',exist_ok=True)
random.seed(5)
L=[]
with sync_playwright() as p:
    s=Sim(p,1,0,8312)
    for i in range(20):
        r=np.random.default_rng(700+i)
        s.o.update(seed=9000+i,tilt=float([3,10,18,26,36][i%5]),yaw=float(r.choice([0,180])+r.normal(0,8)),own=1,D=720*9.4/(600*r.uniform(.75,.95)),fixo=1)
        s.g.evaluate('()=>{window.EF=null}')
        s.wb=r.uniform(.9,1.1,3)
        for k in range(4):
            f=INI if k==0 else pos()
            im=cv2.resize(cv2.imdecode(s.foto(f),1),(960,720),interpolation=cv2.INTER_CUBIC)
            open(f'olho/tp/{i}_{k}.rgba','wb').write(cv2.cvtColor(im,cv2.COLOR_BGR2RGBA).tobytes())
            L.append(dict(i=i,k=k,fen=f,tilt=s.o['tilt'],c=[[x*1.2,y*1.2] for x,y in s.c]))
json.dump(L,open('olho/tp/l.json','w'))
