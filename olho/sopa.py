import sys
sys.argv=['x']+[a for a in sys.argv[1:]]
ARG=sys.argv[1:]
sys.argv=['x','x']
sys.path.insert(0,'olho')
from b_treina import *
L={'v5':'olho/net_v5.pt'}
g=lambda k: torch.load(L.get(k,f'olho/n_{k}.pt'))
for a in ARG:
    ks=a.split('+')
    d=[g(k) for k in ks]
    m={k:(sum(x[k].float() for x in d)/len(d)).to(d[0][k].dtype) for k in d[0]}
    n=Net()
    n.load_state_dict(m)
    print(a,'\n  ',prova(n),'|',teste2(n),flush=True)
    torch.save(m,'olho/s_'+a.replace('+','_')+'.pt')
