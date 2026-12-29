import sys
sys.path.insert(0,'olho')
import json
from p_lab import *
R=json.load(open('olho/b_rot.json'))
YF=[yy(f.split()[0]) for f in R['F']]
def quadros(p,P):
    """quadros sem mão: discordância de cor só em casas que discordam quase sempre naquela posição"""
    pos=np.array(R['pos'][str(p)])
    C=np.stack([P[:,:,0],P[:,:,1:7].sum(2),P[:,:,7:].sum(2)],2)
    Y=np.stack([YF[k] for k in pos])
    b=C.argmax(2)==cor(Y)
    cro=np.zeros(b.shape,bool)
    for k in set(pos):
        i=np.where(pos==k)[0]
        r=(~b[i]).sum(1)
        q=r<=r.min()+2
        f=(~b[i[q]]).mean(0)
        cro[i]=f>.6
    ok=((~b)&~cro).sum(1)==0
    return ok,pos,Y,cro,b
if __name__=='__main__':
    for p in (4,5):
        P=np.load(f'p{p}/{sys.argv[1]}.npy')
        ok,pos,Y,cro,b=quadros(p,P)
        q=P.argmax(2)
        pc=Y>0
        e=(q!=Y)
        print(p,'quadros',ok.sum(),'de',len(P),'| peças',round((~e)[ok][pc[ok]].mean(),4),'quadro inteiro',round((~e)[ok].all(1).mean(),3),'| cor de todas as casas',round(b[ok].all(1).mean(),3))
        for nome,m in (('cor',~b),('tipo',b&e)):
            c={}
            for i,s in zip(*np.where(m&ok[:,None])):
                k='abcdefgh'[s%8]+str(8-s//8)+':'+(K[Y[i,s]] or '-')+'>'+(K[q[i,s]] or '-')
                c.setdefault(k,[0,set()])
                c[k][0]+=1
                c[k][1].add(R['S'][pos[i]-1] if pos[i] else 'ini')
            print('  ',nome,[(k,v[0],list(v[1])[:4]) for k,v in sorted(c.items(),key=lambda x:-x[1][0])[:16]])
