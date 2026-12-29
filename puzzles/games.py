# partidas com erros humanos de verdade: a Maia-3 joga contra ela mesma, em ratings variados
import onnxruntime as ort, numpy as np, chess, random, sys, time
seed=int(sys.argv[1])
N=int(sys.argv[2])
out=open(sys.argv[3],'a')
random.seed(seed)
np.random.seed(seed)
o=ort.SessionOptions()
o.intra_op_num_threads=int(sys.argv[4]) if len(sys.argv)>4 else 2
S=ort.InferenceSession('maia/int8.onnx',o)
IDX={(a,b):a*64+b for a in range(64) for b in range(64)}
def tok(b):
    if b.turn==chess.BLACK:
        b=b.mirror()
    t=np.zeros((64,12),np.float32)
    for s,p in b.piece_map().items():
        t[s,(p.piece_type-1)+(0 if p.color else 6)]=1
    return t
def idx(m,black):
    a,b=m.from_square,m.to_square
    if black:
        a^=56
        b^=56
    if m.promotion:
        return 4096+(a%8)*32+(b%8)*4+{5:0,4:1,3:2,2:3}[m.promotion]
    return a*64+b
class G:
    def __init__(s):
        s.b=chess.Board()
        s.w=random.choice([700,900,1100,1300,1500,1700,1900])
        s.k=s.w+random.choice([-100,0,100])
B=64
gs=[G() for _ in range(B)]
done=0
t0=time.time()
pos=0
while done<N:
    X=np.stack([tok(g.b) for g in gs])
    A=np.array([g.w if g.b.turn else g.k for g in gs],np.float32)
    O=np.array([g.k if g.b.turn else g.w for g in gs],np.float32)
    L=S.run(['logits_move'],{'tokens':X,'elo_self':A,'elo_oppo':O})[0]
    pos+=B
    for i,g in enumerate(gs):
        ms=list(g.b.legal_moves)
        l=np.array([L[i,idx(m,not g.b.turn)] for m in ms])
        p=np.exp(l-l.max())
        p/=p.sum()
        p[p<.01]=0
        p/=p.sum()
        g.b.push(ms[np.random.choice(len(ms),p=p)])
        if g.b.is_game_over(claim_draw=False) or g.b.can_claim_draw() or len(g.b.move_stack)>150:
            out.write(' '.join(m.uci() for m in g.b.move_stack)+'\n')
            out.flush()
            done+=1
            gs[i]=G()
print(done,'partidas',pos,'posições',round(time.time()-t0),'s')
