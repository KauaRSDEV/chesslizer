# confere toda lição: regras, mates, e se o lance pedido é mesmo bom segundo o Stockfish
import json, subprocess, chess, chess.engine, sys
D=json.loads(subprocess.check_output(['node','-e',"console.log(JSON.stringify(require('../src/lessons.js').units))"]))
E=chess.engine.SimpleEngine.popen_uci('/usr/games/stockfish')
E.configure({'Threads':2,'Hash':128})
bad=0
def err(*a):
    global bad
    bad+=1
    print('✗',*a)
def ev(b,n=1,d=16):
    return E.analyse(b,chess.engine.Limit(depth=d),multipv=n)
def cp(s):
    return s.score(mate_score=10000)
nl=ns=0
for u in D:
  for l in u['lessons']:
    nl+=1
    for i,s in enumerate(l['steps']):
      ns+=1
      W=f"{l['id']}#{i} {s['t']}"
      fen=s.get('fen')
      if fen:
        b=chess.Board(fen)
        st=b.status()
        if st not in (chess.STATUS_VALID,):
            err(W,'FEN inválido',st,fen)
      for a in s.get('ar',[]):
        if len(a)!=4:
            err(W,'seta',a)
      if s['t']=='quiz' and len(set(s['a']))!=len(s['a']):
          err(W,'opções repetidas')
      if s['t']=='tap':
        q=s['sq']
        if isinstance(q,str):
          t=sorted({chess.square_name(m.to_square) for m in b.legal_moves if chess.square_name(m.from_square)==q})
          if not t:
              err(W,'nenhum destino')
        else:
          for x in q:
            if not b.piece_at(chess.parse_square(x)):
                err(W,'casa vazia',x)
      if s['t']=='move':
        lm={m.uci():m for m in b.legal_moves}
        ok=s['ok']
        if ok=='mate':
          mm=[]
          for m in lm.values():
            b.push(m)
            if b.is_checkmate():
                mm.append(m.uci())
            b.pop()
          if not mm:
              err(W,'não há mate',fen)
          else:
              print('  ',W,'mates',mm)
        else:
          for x in ok:
            if x not in lm:
                err(W,'ilegal',x,fen)
          inf=ev(b,min(8,len(lm)))
          best=cp(inf[0]['score'].relative)
          sc={}
          for x in ok:
            if x in lm:
                sc[x]=cp(E.analyse(b,chess.engine.Limit(depth=16),root_moves=[lm[x]])['score'].relative)
          lo=min(sc.values()) if sc else 0
          if best-lo>130 and not(best>900 and lo>600):
              err(W,'lance pedido é fraco: melhor',inf[0]['pv'][0].uci(),best,'pedidos',sc)
          other=[(x['pv'][0].uci(),cp(x['score'].relative)) for x in inf if x['pv'][0].uci() not in ok and best-cp(x['score'].relative)<50]
          if other:
              print('  ',W,'também servem',other[:5],'pedido',sc)
        for x in (s.get('wrong') or {}):
          if x not in lm:
              err(W,'resposta para lance ilegal',x)
      if s['t']=='line':
        me=s.get('me') or ('w' if b.turn else 'b')
        for k,m in enumerate(s['line'].split()):
          try:
              mv=b.parse_san(m)
          except Exception as e:
              err(W,'lance',m,e)
              break
          mine=(b.turn==(me=='w'))
          if mine and u['id']!='aberturas':
            r=ev(b)
            x=cp(r[0]['score'].relative)
            y=cp(E.analyse(b,chess.engine.Limit(depth=16),root_moves=[mv])['score'].relative)
            if x-y>90 and not (x>900 and y>600):
                err(W,'lance',m,y,'melhor',r[0]['pv'][0].uci(),x)
          if mine and u['id']=='aberturas':
            x=cp(ev(b,1,14)[0]['score'].relative)
            y=cp(E.analyse(b,chess.engine.Limit(depth=14),root_moves=[mv])['score'].relative)
            if x-y>110:
                err(W,'abertura: lance',m,y,'melhor',x)
          if str(k) in s['note'] and not mine:
              err(W,'comentário em lance do adversário',k)
          san=b.san(mv)
          b.push(mv)
          if san!=m:
              err(W,'SAN',m,san)
        if s['line'].endswith('#') and not b.is_checkmate():
            err(W,'não é mate')
      if s['t']=='path':
        # menor número de lances jogando só um lado
        from collections import deque
        g=s['goal']
        pc=[q for q,p in b.piece_map().items() if p.color and p.piece_type!=chess.KING][0]
        def key(bd):
            return bd.board_fen()
        q=deque([(b,pc,0)])
        seen={key(b)}
        best=None
        while q:
          bd,sq,n=q.popleft()
          if (g=='all' and not bd.pieces(chess.PAWN,False)) or (g!='all' and chess.square_name(sq)==g):
              best=n
              break
          if n>=5:
              continue
          for m in list(bd.legal_moves):
            if m.from_square!=sq or (bd.piece_at(m.to_square) and bd.piece_at(m.to_square).piece_type==chess.KING):
                continue
            c=bd.copy()
            c.push(m)
            c.turn=True
            c.ep_square=None
            if key(c) not in seen:
                seen.add(key(c))
                q.append((c,m.to_square,n+1))
        if best!=s['max']:
            err(W,'mínimo de lances',best,'pedido',s['max'])
      if s['t']=='play':
        r=ev(b,1,18)[0]
        print('  ',W,'avaliação',r['score'].white())
        if cp(r['score'].white())<400:
            err(W,'não está ganho')
E.quit()
print(nl,'lições',ns,'passos',bad,'problemas')
