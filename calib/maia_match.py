import sys, json, math, random, numpy as np, chess, chess.engine, onnxruntime as ort
exec(open('cal.py').read().split("pairs=json")[0])
o=ort.SessionOptions()
o.intra_op_num_threads=1
M=ort.InferenceSession('/caminho/do/chesslizer/maia/int8.onnx',o,providers=['CPUExecutionProvider'])
def maia(b,elo,rng,topp=.97,veto=None):
    bb=b if b.turn else b.mirror()
    t=np.zeros((1,64,12),np.float32)
    for s,p in bb.piece_map().items():
        t[0,s,(p.piece_type-1)+(0 if p.color else 6)]=1
    l=M.run(['logits_move'],{'tokens':t,'elo_self':np.array([elo],np.float32),'elo_oppo':np.array([elo],np.float32)})[0][0]
    lm=list(bb.legal_moves)
    ix=[m.from_square*64+m.to_square if not m.promotion else 4096+chess.square_file(m.from_square)*32+chess.square_file(m.to_square)*4+{5:0,4:1,3:2,2:3}[m.promotion] for m in lm]
    p=np.exp(l[ix]-l[ix].max())
    p/=p.sum()
    if veto:
        inf=E.analyse(b,chess.engine.Limit(depth=8),multipv=40)
        sc={}
        for i in inf:
            m=i['pv'][0]
            m=m if b.turn else chess.Move(chess.square_mirror(m.from_square),chess.square_mirror(m.to_square),m.promotion)
            sc[m]=max(-1200,min(1200,i['score'].relative.score(mate_score=3000)))
        bs=max(sc.values())
        p=p*np.array([math.exp(-(bs-sc.get(m,-1200))/veto) for m in lm])
        p/=p.sum()
    od=np.argsort(-p)
    cum=np.cumsum(p[od])
    keep=od[:int((cum<topp).sum())+1]
    mv=lm[rng.choices(list(keep),p[keep])[0]]
    return mv if b.turn else chess.Move(chess.square_mirror(mv.from_square),chess.square_mirror(mv.to_square),mv.promotion)
E=chess.engine.SimpleEngine.popen_uci(S)
E.configure({'Hash':8})
SF={}
def move(X,b,rng):
    k,v=X
    if k=='M':
        return maia(b,v,rng)
    if k=='H':
        return maia(b,v[0],rng,veto=v[1])
    if k=='T':
        return pick(E,b,v,rng)
    if v not in SF:
        SF[v]=chess.engine.SimpleEngine.popen_uci(S)
        SF[v].configure({'UCI_LimitStrength':True,'UCI_Elo':v})
    return SF[v].play(b,chess.engine.Limit(time=.12)).move
def g2(A,B,rng):
    b=chess.Board()
    while not b.is_game_over() and b.ply()<160 and not b.is_repetition(3):
        b.push(move(A if b.turn else B,b,rng))
    if b.is_checkmate():
        return 0. if b.turn else 1.
    if b.ply()>=160:
        v=E.analyse(b,chess.engine.Limit(depth=8))['score'].white().score(mate_score=3000)
        return 1. if v>200 else 0. if v<-200 else .5
    return .5
rng=random.Random(int(sys.argv[3]))
N=int(sys.argv[2])
for A,B in json.loads(sys.argv[1]):
    s=sum(g2(A,B,rng) if i%2 else 1-g2(B,A,rng) for i in range(N))
    p=min(max(s/N,.5/N),1-.5/N)
    print(A,B,f'{s/N:.3f}',round(-400*math.log10(1/p-1)),flush=True)
E.quit()
[x.quit() for x in SF.values()]
