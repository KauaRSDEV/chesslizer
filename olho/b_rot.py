"""Partida contra o bot (partes 4 e 5): alinha os lances do PGN com os quadros pela cor das casas (DP monótona)."""
import sys
sys.path.insert(0,'olho')
import chess,chess.pgn,io,json,numpy as np
from p_lab import yy,cor,K
PGN='''1. e4 d6 2. Nf3 c6 3. Bd3 e5 4. O-O Bg4 5. Qe2 Qf6 6. h3 Bxf3 7. gxf3 Ne7 8. Na3 Qg6+ 9. Kh2 d5 10. exd5 Nxd5 11. Bxg6 hxg6 12. Qxe5+ Kd7 13. Re1 Bd6 14. Qxd6+ Kxd6 15. b3 Nf4 16. Nc4+ Kc5 17. Ne5 Rxh3+ 18. Kg1 f6 19. d3 Na6 20. Bxf4 fxe5 21. Bxe5 Rah8 22. Bxg7 Rh1+ 23. Kg2 R8h2+ 24. Kg3 Rh3+ 25. Kf4 Rxe1 26. Rxe1 Nb4 27. Bf8+ Kb5 28. Kg4 Rh8 29. Bg7 Rh7 30. Bd4 Nxc2 31. Re4 Rd7 32. Bxa7 Rxd3 33. Rc4 Rd2 34. Be3 Rd5 35. f4 Nxe3+ 36. fxe3 Rd1 37. Kg5 c5 38. Kxg6 Re1 39. f5 Rxe3 40. f6 Re2 41. f7 Rg2+ 42. Kf6 Rf2+ 43. Ke7 b6 44. a4+ Kc6 45. b4 Kd5 46. Rc2 cxb4 47. Rxf2 b3 48. Rb2 Kc4 49. f8=Q Kc3 50. Qf2 Kb4 51. Qf3 Ka3 52. Rxb3+ Kxa4 53. Qc3 b5 54. Qb4# 1-0'''
def lances():
    g=chess.pgn.read_game(io.StringIO(PGN))
    assert not g.errors,g.errors
    b=g.board()
    F=[b.fen()]
    U=[]
    S=[]
    for m in g.mainline_moves():
        S.append(b.san(m))
        U.append(m.uci())
        b.push(m)
        F.append(b.fen())
    return F,U,S
def alinha(P,F,k0=0):
    C=np.stack([P[:,:,0],P[:,:,1:7].sum(2),P[:,:,7:].sum(2)],2)
    L=np.log(C+1e-2)
    Y=np.stack([cor(yy(f.split()[0])) for f in F])
    n,m=len(P),len(F)
    E=np.zeros((n,m))
    s=np.arange(64)
    for k in range(m):
        E[:,k]=np.maximum(L[:,s,Y[k]].sum(1),-14)
    D=np.full((n,m),-1e9)
    B=np.zeros((n,m),int)
    D[0]=E[0]-np.where(np.arange(m)==k0,0,1e6 if k0>=0 else 0)
    for i in range(1,n):
        a=D[i-1]
        b=np.r_[-1e9,a[:-1]]-.5
        c=np.r_[-1e9,-1e9,a[:-2]]-9
        z=np.stack([a,b,c])
        w=z.argmax(0)
        D[i]=z.max(0)+E[i]
        B[i]=w
    k=D[-1].argmax()
    pos=np.zeros(n,int)
    for i in range(n-1,-1,-1):
        pos[i]=k
        k-=B[i,k]
    return pos,E,Y,C
if __name__=='__main__':
    F,U,S=lances()
    out={}
    for p,k0 in ((4,0),(5,-1)):
        P=np.load(f'p{p}/{sys.argv[1]}.npy')
        pos,E,Y,C=alinha(P,F,k0)
        q=P.argmax(2)
        print('parte',p,'de',pos[0],'a',pos[-1])
        T=[]
        for k in range(pos[0]+1,pos[-1]+1):
            i=np.where(pos>=k)[0][0]
            T.append((k,round(i/3,1),S[k-1],int((pos==k).sum()),int(((C.argmax(2)!=Y[k]).sum(1)[pos==k]==0).sum())))
        print(' '.join(f'{(k+1)//2}{"." if k%2 else "…"}{s}@{t}({a}/{b})' for k,t,s,a,b in T))
        out[p]=pos.tolist()
    json.dump({'F':F,'U':U,'S':S,'pos':{str(k):v for k,v in out.items()}},open('olho/b_rot.json','w'))
