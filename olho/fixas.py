# fotos fixas para medir a grade e a leitura completa (nunca entram no treino)
import sys
sys.path.insert(0,'/caminho/do/chesslizer/olho')
import json,random
from sim import *
sys.argv=['x','88','0','0']
from gera import pos,INI
from playwright.sync_api import sync_playwright
random.seed(77)
L=[]
with sync_playwright() as p:
    s=Sim(p,1,0,8311)
    for i in range(48):
        r=np.random.default_rng(900+i)
        s.o.update(seed=5000+i,tilt=float([0,8,15,22,30,38,46,52][i%8]),yaw=float(r.choice([0,180,90])+r.normal(0,8)),own=1 if i%6 else 0,D=720*9.4/(600*r.uniform(.7,.98)),tx=float(r.normal(0,.3)),tz=float(r.normal(0,.3)),fixo=0)
        s.wb=r.uniform(.9,1.1,3)
        f=INI if i%3==0 else pos()
        im=cv2.imdecode(s.foto(f),1)
        im=cv2.resize(im,(960,720),interpolation=cv2.INTER_CUBIC)
        cv2.imwrite(f'olho/ts/{i}.jpg',im,[1,92])
        open(f'olho/ts/{i}.rgba','wb').write(cv2.cvtColor(im,cv2.COLOR_BGR2RGBA).tobytes())
        L.append(dict(i=i,fen=f,tilt=s.o['tilt'],own=s.o['own'],c=[[x*1.2,y*1.2] for x,y in s.c]))
json.dump(L,open('olho/ts/l.json','w'))
