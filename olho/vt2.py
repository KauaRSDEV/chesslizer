import sys
sys.path.insert(0,'/caminho/do/chesslizer/olho')
import vtreina as v
from vtreina import *
F1,H1,L1=v.F,v.HH,v.Lb
F2=sorted(glob.glob('vid2/*.jpg'))
H2=np.load('vid2/H.npy')
def pos2():
    b=chess.Board()
    L=[(0,5,b.board_fen())]
    T=[('Nc3',8.6,8.9),('d5',10,10),('Nxd5',12.9,13.2),('Qxd5',16.2,20),('e4',24,29),('Qe5+',31,32.5),('Nf3',35,36),('c6',37.4,37.6),('Nxe5',41.8,52),('c5',54.2,55.2),('Bc4',56.6,57.6),('e6',59.6,62.6),('O-O',67.2,68.4),('b5',71.2,72.8),('Bxb5+',77,77),('Kd8',79.9,83),('Bc4',85.4,86.4),('Nf6',89.6,98.5)]
    for s,a,z in T:
        b.push_san(s)
        z>a and L.append((a,z,b.board_fen()))
    return L
L2=pos2()
def usa(k):
    v.F,v.HH=(F1,H1) if k==1 else (F2,H2)
def teste2(n):
    n.eval()
    o=[]
    for k,L in ((1,L1),(2,L2)):
        usa(k)
        M=[]
        det=[]
        with torch.no_grad():
            for t0,t1,f in L:
                y=lab(f)
                q=n(norm(*map(torch.tensor,rec(int((t0+t1)*2),None,False)))).argmax(1).numpy()
                M.append(int((q!=y).sum()))
                det+=['abcdefgh'[s%8]+str(8-s//8)+':'+(KINDS[y[s]] or '-')+'>'+(KINDS[q[s]] or '-') for s in np.where(q!=y)[0]]
        o.append(f'vídeo {k}: {M} {" ".join(det)}')
    return '\n  '.join(o)
if __name__=='__main__':
    for f in ('olho/net.pt','olho/net_final.pt'):
        n=Net()
        n.load_state_dict(torch.load(f))
        print(f,'\n ',teste2(n),flush=True)
