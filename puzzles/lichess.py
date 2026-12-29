# banco do Lichess (CC0), recorte de github.com/ethlee4/chess-puzzles -> formato do app. Lido só como texto.
import chess, json, collections
M={'fork':'garfo','pin':'cravada','skewer':'espeto','discoveredAttack':'descoberto','discoveredCheck':'descoberto','doubleCheck':'duplo','sacrifice':'sacrificio','deflection':'desvio','attraction':'atracao','capturingDefender':'defensor','promotion':'promocao','endgame':'final','quietMove':'silencioso','hangingPiece':'solta','trappedPiece':'presa','intermezzo':'intermedio','zugzwang':'zugzwang','defensiveMove':'defesa','backRankMate':'corredor','smotheredMate':'sufocado','anastasiaMate':'anastacia','arabianMate':'arabe','bodenMate':'boden','doubleBishopMate':'bispos','hookMate':'gancho','operaMate':'opera','morphysMate':'morphy','epauletteMate':'dragonas','swallowstailMate':'andorinha','mateIn1':'mate1','mateIn2':'mate2','mateIn3':'mate3','mateIn4':'mate4','mateIn5':'mate5'}
out=[]
why=collections.Counter()
seen=set()
for l in open('/home/claude/terceiros/lichess/repo/public/puzzles.txt',encoding='utf-8'):
    id,fen,mv,r,th=l.rstrip('\n').split(',')
    th=th.split()
    mv=mv.split()
    if not id.isalnum() or len(id)!=5:
        why['id']+=1
        continue
    if not set(th)&{'crushing','advantage','mate'}:
        why['sem vantagem']+=1
        continue
    if len(mv)%2 or len(mv)>14:
        why['tamanho']+=1
        continue
    try:
        b=chess.Board(fen)
        assert b.is_valid()
        b.push(b.parse_uci(mv[0]))
        f=' '.join(b.fen(en_passant='legal').split(' ')[:4])
        for u in mv[1:]:
            b.push(b.parse_uci(u))
    except Exception as e:
        why['ilegal']+=1
        continue
    mate='mate' in th
    if b.is_checkmate()!=mate:
        why['mate não confere']+=1
        continue
    if f in seen:
        why['repetido']+=1
        continue
    seen.add(f)
    t=[]
    for x in th:
        k=M.get(x)
        if k and k not in t:
            t.append(k)
    if mate and not any(x.startswith('mate') for x in t):
        t.append('mate%d'%min(5,len(mv)//2))
    out.append((int(r),'|'.join([f,' '.join(mv[1:]),mv[0],r,' '.join(t),id])))
print(len(out),'aceitos; recusados:',dict(why))
json.dump(out,open('puzzles/lichess.json','w'))
