# mede a força relativa do bot em função da "temperatura" T, jogando níveis vizinhos entre si
import chess, chess.engine, math, random, sys, json
S='/usr/games/stockfish'
def pick(e,b,T,rng):
    inf=e.analyse(b,chess.engine.Limit(depth=5),multipv=min(40,b.legal_moves.count()),info=chess.engine.INFO_SCORE|chess.engine.INFO_PV)
    s=[max(-1200,min(1200,i['score'].relative.score(mate_score=3000))) for i in inf]
    best=s[0]
    w=[math.exp(-(best-x)/T) for x in s]
    return rng.choices([i['pv'][0] for i in inf],w)[0]
def game(e,sf,A,B,rng):
    b=chess.Board()
    for _ in range(rng.choice([2,4])):
        b.push(rng.choice(list(b.legal_moves)))
    if b.is_game_over():
        return .5
    while not b.is_game_over(claim_draw=False) and b.ply()<140 and not b.is_repetition(3):
        X=A if b.turn else B
        if isinstance(X,str):
            m=sf[X].play(b,chess.engine.Limit(nodes=20000,time=.05)).move
        else:
            m=pick(e,b,X,rng)
        b.push(m)
    if b.is_checkmate():
        return 0. if b.turn else 1.
    if b.ply()>=140:
        v=e.analyse(b,chess.engine.Limit(depth=8))['score'].white().score(mate_score=3000)
        return 1. if v>300 else 0. if v<-300 else .5
    return .5
pairs=json.loads(sys.argv[1])
N=int(sys.argv[2])
rng=random.Random(int(sys.argv[3]))
e=chess.engine.SimpleEngine.popen_uci(S)
e.configure({'Hash':8})
sf={}
for p in pairs:
    for x in p:
        if isinstance(x,str) and x not in sf:
            sf[x]=chess.engine.SimpleEngine.popen_uci(S)
            sf[x].configure({'UCI_LimitStrength':True,'UCI_Elo':int(x)})
for A,B in pairs:
    s=0
    for g in range(N):
        s+= game(e,sf,A,B,rng) if g%2 else 1-game(e,sf,B,A,rng)
    p=min(max(s/N,.5/N),1-.5/N)
    print(A,B,f'{s/N:.3f}',round(-400*math.log10(1/p-1)),flush=True)
e.quit()
[x.quit() for x in sf.values()]
