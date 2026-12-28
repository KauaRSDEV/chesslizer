import sys; sys.path.insert(0,'olho'); from vtreina import *
t=time.time(); m=afina(Lb,1000,True); torch.save(m.state_dict(),'olho/net_final.pt'); print('final',teste(m,Lb),'sim',sim(m),round(time.time()-t),flush=True)
