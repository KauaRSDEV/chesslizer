# junta o que o gerador achou, mede o rating de cada puzzle com a Maia-3 e escreve site/puz.js
import json, sys, numpy as np, chess, onnxruntime as ort, collections, re, os
sys.argv=['x','1','0','/dev/null','2']
src=open('puzzles/games.py').read().split('class G:')[0]
exec(src)
E=[600,1000,1400,1800,2200,2600]
raw={}
for f in ('raw1','raw2'):
    if os.path.exists(f'puzzles/{f}.jsonl'):
        for l in open(f'puzzles/{f}.jsonl'):
            try:
                p=json.loads(l)
            except:
                continue
            raw.setdefault(' '.join(p['f'].split(' ')[:4]),p)
cache=json.load(open('puzzles/rate.json')) if os.path.exists('puzzles/rate.json') else {}
todo=[k for k in raw if k not in cache]
jobs=[]
for k in todo:
    b=chess.Board(raw[k]['f'])
    for i,u in enumerate(raw[k]['s'].split(' ')):
        if i%2==0:
            jobs.append((k,b.copy(stack=False),chess.Move.from_uci(u)))
        b.push_uci(u)
acc={k:np.ones(6) for k in todo}
for a in range(0,len(jobs),24):
    J=jobs[a:a+24]
    X=np.repeat(np.stack([tok(j[1]) for j in J]),6,0)
    e=np.tile(np.array(E,np.float32),len(J))
    L=S.run(['logits_move'],{'tokens':X,'elo_self':e,'elo_oppo':e})[0]
    for n,(k,b,m) in enumerate(J):
        ms=list(b.legal_moves)
        ix=[idx(x,not b.turn) for x in ms]
        for q in range(6):
            l=L[n*6+q][ix]
            p=np.exp(l-l.max())
            p/=p.sum()
            acc[k][q]*=max(p[ms.index(m)],.001)
def level(pr):
    q=.5
    if pr[0]>=q:
        return max(350,round(E[0]-260*(pr[0]-q)/q))
    for i in range(1,6):
        if pr[i]>=q:
            return round(E[i-1]+(E[i]-E[i-1])*(q-pr[i-1])/max(.01,pr[i]-pr[i-1]))
    return round(min(3000,E[5]-700+900*(q-max(pr))/q))
for k in todo:
    cache[k]=level(acc[k])
json.dump(cache,open('puzzles/rate.json','w'))
B=[(k,raw[k],cache[k]) for k in raw]
# mate em um demais cansa: limita
m1=[x for x in B if 'mate1' in x[1]['t']]
rest=[x for x in B if 'mate1' not in x[1]['t']]
B=rest+m1[:max(60,len(rest)//5)]
B.sort(key=lambda x:x[2])
lines=['|'.join([k,p['s'],p['p'],str(r),' '.join(p['t'])]) for k,p,r in B]
X=json.load(open('puzzles/lichess.json'))
mine={k for k,_,_ in B}
lines+=[l for _,l in X if l.split('|')[0] not in mine]
print(len(lines),'no total')
open('site/puz.js','w').write('// Puzzles próprios do Chesslizer (puzzles/farm.js, medidos com a Maia-3) e do banco aberto do Lichess (CC0, database.lichess.org), pelo recorte de github.com/ethlee4/chess-puzzles\nwindow.PUZ = '+json.dumps('\n'.join(lines),ensure_ascii=False)+';\n')
print(len(B),'puzzles; faixas',collections.Counter(r//300*300 for _,_,r in B))
print(collections.Counter(t for _,p,_ in B for t in p['t']))
print(collections.Counter((len(p['san'])+1)//2 for _,p,_ in B))
for k,p,r in B[::max(1,len(B)//12)]:
    print(r,p['san'],p['t'])
