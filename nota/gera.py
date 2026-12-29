# partidas Maia x Maia no nível de um rating do Chess.com, com o mesmo ajuste do app. uso: gera.py <rating> <n> <semente> <saida>
import sys,json,random,numpy as np,chess,onnxruntime as ort
o=ort.SessionOptions()
o.intra_op_num_threads=1
M=ort.InferenceSession('/caminho/do/chesslizer/maia/int8.onnx',o,providers=['CPUExecutionProvider'])
def maia(b,elo,rng,topp):
    bb=b if b.turn else b.mirror()
    t=np.zeros((1,64,12),np.float32)
    for s,p in bb.piece_map().items():
        t[0,s,(p.piece_type-1)+(0 if p.color else 6)]=1
    l=M.run(['logits_move'],{'tokens':t,'elo_self':np.array([elo],np.float32),'elo_oppo':np.array([elo],np.float32)})[0][0]
    lm=list(bb.legal_moves)
    ix=[m.from_square*64+m.to_square if not m.promotion else 4096+chess.square_file(m.from_square)*32+chess.square_file(m.to_square)*4+{5:0,4:1,3:2,2:3}[m.promotion] for m in lm]
    p=np.exp(l[ix]-l[ix].max())
    p/=p.sum()
    od=np.argsort(-p)
    cum=np.cumsum(p[od])
    keep=od[:int((cum<topp).sum())+1]
    mv=lm[rng.choices(list(keep),p[keep])[0]]
    return mv if b.turn else chess.Move(chess.square_mirror(mv.from_square),chess.square_mirror(mv.to_square),mv.promotion)
E_,N,S_,out=float(sys.argv[1]),int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
rng=random.Random(S_)
G=[]
for i in range(N):
    b=chess.Board()
    while not b.is_game_over() and b.ply()<180 and not b.is_repetition(3):
        b.push(maia(b,E_,rng,1.0))
    G.append([m.uci() for m in b.move_stack])
json.dump(G,open(out,'w'))
print(E_,N,'média',sum(map(len,G))/N)
