import numpy as np, onnxruntime as ort, chess, random, time
o=ort.SessionOptions()
o.intra_op_num_threads=1
O='/caminho/do/chesslizer/maia/'
S={k:ort.InferenceSession(O+k+'.onnx',o,providers=['CPUExecutionProvider']) for k in('fp32','int8')}
def pol(k,b,e):
    bb=b if b.turn else b.mirror()
    t=np.zeros((1,64,12),np.float32)
    for s,p in bb.piece_map().items():
        t[0,s,(p.piece_type-1)+(0 if p.color else 6)]=1
    l=S[k].run(['logits_move'],{'tokens':t,'elo_self':np.array([e],np.float32),'elo_oppo':np.array([e],np.float32)})[0][0]
    lm=list(bb.legal_moves)
    ix=[m.from_square*64+m.to_square if not m.promotion else 4096+chess.square_file(m.from_square)*32+chess.square_file(m.to_square)*4+{5:0,4:1,3:2,2:3}[m.promotion] for m in lm]
    p=np.exp(l[ix]-l[ix].max())
    return lm,p/p.sum()
rng=random.Random(3)
kl=[]
top=[]
tv=[]
for g in range(6):
    b=chess.Board()
    e=[600,1000,1400,1800,2200,2600][g]
    while not b.is_game_over() and b.ply()<50:
        lm,q=pol('int8',b,e)
        if b.ply()%2==0:
            _,r=pol('fp32',b,e)
            kl.append((r*np.log((r+1e-9)/(q+1e-9))).sum())
            top.append(q.argmax()==r.argmax())
            tv.append(abs(q-r).sum()/2)
        mv=rng.choices(lm,q)[0]
        b.push(mv if b.turn else chess.Move(chess.square_mirror(mv.from_square),chess.square_mirror(mv.to_square),mv.promotion))
print(len(kl),'posicoes KL %.4f favorito igual %.3f distancia %.3f'%(np.mean(kl),np.mean(top),np.mean(tv)))
