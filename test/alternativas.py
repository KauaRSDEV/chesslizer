# respostas certas que não são as do gabarito: o Stockfish completo aponta os lances tão bons quanto o da lição e o teste joga cada um.
# Nenhum pode contar como erro. Uso: alternativas.py <parte> <de quantas>
from learnui import *
import chess, chess.engine
MOTOR=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../pcapp/motor/stockfish')
def ganho(s):
    return s.wdl(model='lichess').expectation()
def iguais(E,b):
    """lances que valem o mesmo que o melhor: até 3 pontos de chance de vitória, ou mate no mesmo prazo"""
    r=E.analyse(b,chess.engine.Limit(depth=15,time=12),multipv=60)
    t=r[0]['score'].pov(b.turn)
    o=[]
    for x in r:
        s=x['score'].pov(b.turn)
        m=x['pv'][0]
        if t.is_mate() and t.mate()>0:
            if s.is_mate() and 0<s.mate()<=t.mate():
                o.append((m.uci(),str(s)))
        elif ganho(t)-ganho(s)<=.03 and (ganho(t)>.15 or t.score()-s.score(mate_score=9999)<=60):
            # em posição perdida toda chance é perto de zero, e aí vale a diferença em centésimos
            o.append((m.uci(),str(s)))
    return o,str(t)
if __name__=='__main__':
    k,n=int(sys.argv[1]),int(sys.argv[2])
    E=chess.engine.SimpleEngine.popen_uci(MOTOR)
    ruins=0
    vistos=0
    with sync_playwright() as p:
        b,g=page(p)
        J=g.evaluate
        ids=[x for i,x in enumerate(J("LESSONS.all.map(l=>l.id)")) if i%n==k]
        for id in ids:
            J(f"Learn.lesson('{id}')")
            st=J("Learn.run.steps")
            for i,s in enumerate(st):
                if s['t'] not in('move','line') or s.get('guided'):
                    continue
                q=chess.Board(s['fen'])
                L=[]
                me=s.get('me') and s['me']=='w' if s.get('me') else q.turn
                if s['t']=='move':
                    L=[(0,s['fen'],None)]
                else:
                    for z,x in enumerate(s['line'].split(' ')):
                        if q.turn==me:
                            L.append((z,q.fen(),q.parse_san(x).uci()))
                        q.push_san(x)
                for z,fen,certo in L:
                    c=chess.Board(fen)
                    ok=[certo] if certo else [m.uci() for m in c.legal_moves if (c.push(m),c.is_checkmate(),c.pop())[1]] if s['ok']=='mate' else s['ok']
                    bons,topo=iguais(E,c)
                    for u,v in bons:
                        if u in ok:
                            continue
                        vistos+=1
                        J(f"Learn.run.i={i-1};Learn.step.done=true;document.getElementById('lsGo').click()")
                        if not until(g,"!Learn.step.lock",6):
                            continue
                        J("([f,z])=>{const s=Learn.step;s.fen=f;s.k=z;s.lock=false;s.sel=null}",[fen,z])
                        J("u=>{for(const q of [u.slice(0,2),u.slice(2,4)])document.querySelector('#lsB [data-s='+q+']').click()}",u)
                        until(g,"Learn.step.done||Learn.step.errs||document.getElementById('lsGo').offsetParent",14)
                        e=J("Learn.step.errs")
                        r=J("document.getElementById('lsFb').innerText")
                        if e:
                            ruins+=1
                        print('ERRO ' if e else 'ok   ',f"{id}#{i}",('memória ' if s.get('mem') else '')+f"certo {c.san(chess.Move.from_uci(ok[0]))}, jogou {c.san(chess.Move.from_uci(u))} ({v}, melhor {topo}) | {r[:150]} | {s['x'][:90]}",flush=True)
        b.close()
        E.quit()
        print(f'{vistos} respostas alternativas, {ruins} contadas como erro')
        sys.exit(1 if ruins else 0)
