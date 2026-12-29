# ajuste com a foto real: treina em metade do tabuleiro e confere na outra metade, para saber se ajuda de verdade
import sys,copy,glob
sys.path.insert(0,'/caminho/do/chesslizer/olho')
from treina import *
def afina(net,idx,fx,fg,fy,X,Y,G,steps=220,seed=0):
    torch.manual_seed(seed)
    n=copy.deepcopy(net)
    n.train()
    [m.eval() for m in n.modules() if isinstance(m,nn.BatchNorm2d)]
    o=torch.optim.AdamW(n.parameters(),lr=2.5e-4,weight_decay=.02)
    idx=np.array(idx)
    w=np.where(fy[idx]>0,3.,1.)
    w/=w.sum()
    for i in range(steps):
        k=torch.randint(0,len(X),(160,))
        r=np.random.choice(idx,32,p=w)
        xb=torch.cat([norm(X[k],G[k],True),norm(fx[r],fg[r],True)])
        yb=torch.cat([Y[k],torch.tensor(fy[r]).long()])
        l=F.cross_entropy(n(aug(xb)),yb,label_smoothing=.05)
        o.zero_grad()
        l.backward()
        o.step()
    n.eval()
    return n
if __name__=='__main__':
    fx,fg,fy=foto()
    net=Net()
    net.load_state_dict(torch.load('olho/net.pt'))
    net.eval()
    fs=sorted(glob.glob('olho/d_*.npz'))
    q=[np.load(f) for f in fs[1:5]]
    X,Y,G=[torch.from_numpy(np.concatenate([z[k] for z in q])) for k in 'xyg']
    Y=Y.long()
    v=np.load(fs[0])
    ac=lambda n,i: (n(norm(fx,fg)).argmax(1).numpy()==fy)[i]
    pc=np.where(fy>0)[0]
    va=lambda n: (torch.cat([n(norm(torch.from_numpy(v['x'][i:i+512]),torch.from_numpy(v['g'][i:i+512]))).argmax(1) for i in range(0,len(v['x']),512)]).numpy()==v['y']).mean()
    with torch.no_grad():
        print('antes: peças',ac(net,pc).sum(),'de',len(pc),'todas',ac(net,np.arange(64)).sum(),'sim',round(va(net),4))
    tot=0
    for h in range(4):  # quatro partes: cada uma é conferida por uma rede que nunca viu aquelas casas
        te=[i for i in range(64) if (i%8)//2==h]
        tr=[i for i in range(64) if i not in te]
        n=afina(net,tr,fx,fg,fy,X,Y,G)
        with torch.no_grad():
            t=[i for i in te if fy[i]>0]
            a,b=ac(net,t).sum(),ac(n,t).sum()
            tot+=b
            print('colunas',h,'peças novas: antes',a,'depois',b,'de',len(t),'sim',round(va(n),4),flush=True)
    print('total depois',tot,'de',len(pc))
    if len(sys.argv)>1:
        n=afina(net,range(64),fx,fg,fy,X,Y,G,300)
        torch.save(n.state_dict(),'olho/net_real.pt')
        print('salva; sim',va(n))
