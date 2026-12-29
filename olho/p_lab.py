"""Rotula os quadros das partes 1-3: posição certa por tempo + conferência de cor/ocupação para tirar quadros com mão."""
import sys
sys.path.insert(0,'olho')
import numpy as np
from p_rot import anda
K=['','P','N','B','R','Q','K','p','n','b','r','q','k']
KI={k:i for i,k in enumerate(K)}
def yy(f):
    y=[]
    for ch in f.replace('/',''):
        y+=[0]*int(ch) if ch.isdigit() else [KI[ch]]
    return np.array(y)
cor=lambda y:(y>0)*1+(y>6)
def rotula(p,P,fim={3:516}):
    """-> idx dos quadros limpos, Y (n,64), pos (n) índice do lance; e todos: Yt, bom(n,64) casas confiáveis"""
    o=anda()
    S=[(-9,yy(o['ini'][p]))]+[(x[0],yy(x[2])) for x in o[p]]
    n=len(P)
    C=np.stack([P[:,:,0],P[:,:,1:7].sum(2),P[:,:,7:].sum(2)],2)
    L=np.log(C+1e-3)
    pos=np.full(n,-1)
    ruim=np.zeros(n,int)
    Yt=np.zeros((n,64),int)
    bom=np.zeros((n,64),bool)
    for i in range(n):
        t=i/3
        c=[]
        for k,(a,y) in enumerate(S):
            b=S[k+1][0] if k+1<len(S) else fim.get(p,1e9)
            if t<a-3.5 or t>b+3.5:
                continue
            c.append((L[i,np.arange(64),cor(y)].sum()-.3*max(0,a-t,t-b),k))
        if not c or t>fim.get(p,1e9):
            ruim[i]=64
            continue
        v,k=max(c)
        y=S[k][1]
        m=C[i].argmax(1)!=cor(y)
        ruim[i]=m.sum()
        pos[i]=k
        Yt[i]=y
        bom[i]=~m
    return ruim,pos,Yt,bom,S
if __name__=='__main__':
    for p in (1,2,3):
        P=np.load(f'p{p}/P0.npy')
        r,pos,Y,b,S=rotula(p,P)
        ok=r==0
        q=P.argmax(2)
        pc=Y>0
        print(p,'limpos',ok.sum(),'de',len(P),'| acerto de casa',round((q==Y)[ok].mean(),4),'peças',round((q==Y)[ok][pc[ok]].mean(),4),'quadro inteiro',round((q==Y)[ok].all(1).mean(),3))
        print('  posições sem quadro limpo:',[k for k in range(len(S)) if not ((pos==k)&ok).any()], 'poucos:',[(k,int(((pos==k)&ok).sum())) for k in range(len(S)) if 0<((pos==k)&ok).sum()<3])
        c={}
        for a,z in zip(Y[ok][pc[ok]],q[ok][pc[ok]]):
            if a!=z:
                c[K[a]+'>'+(K[z] or '-')]=c.get(K[a]+'>'+(K[z] or '-'),0)+1
        print('  trocas',sorted(c.items(),key=lambda x:-x[1])[:14])
