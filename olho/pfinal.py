import sys; sys.path.insert(0,'olho'); import ptreina as P; from ptreina import *; from p360 import recorta
x,g,y=recorta(12); ex=(torch.tensor(x),torch.tensor(g),torch.tensor(y).long()); t=time.time(); print('360:',len(x),flush=True)
m=treino([1,3],1600,extra=ex,lr=1.3e-3,seed=4,bs=(88,48,72)); print('partes 1 e 3 + 360 (parte 2 nunca vista)\n ',tudo(m),round(time.time()-t),flush=True)
m=treino([1,2,3],3600,extra=ex,lr=1.5e-3,seed=7,bs=(88,48,80),out='olho/net_v5.pt'); print('final\n ',tudo(m),round(time.time()-t),flush=True)
