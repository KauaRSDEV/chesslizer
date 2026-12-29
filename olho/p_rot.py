"""Partida gravada em Parte1/2/3: lances com o tempo em que terminam (s, dentro da parte)."""
import chess
INI='1qr1kbnr/pb1ppppp/1pn5/2p5/4P3/1PPB1P2/P2PN1PP/RNBQK2R b - - 0 1'
P1='''26 g8f6;33 f3f4;53 b8c7;62 h1f1;72 f6g4;79 h2h3;86 g4h2;98 f1h1;164 a7a5;183 b1a3;208 h8g8;231 f4f5;237 e7e6;240 f5e6;241 f7e6;268 h1h2;285 f8d6;308 c1b2;313 d6h2;355 e1f2;362 h2e5;396 d1c1;402 g8f8;409 f2e1;455 e5f4;470 e2f4;474 f8f4;498 c3c4;526 c7e5'''
P2='''9 b2e5;38 e8f7;44 e5f4;69 e6e5;79 f4g5;95 f7g6;118 g5e3;150 c6b4;159 e1e2;179 c8d8;184 c1f1;191 d7d5;199 e4d5;210 b4d5;231 e3f2;239 g6h6;252 c4d5;259 d8d5;293 g2g4;329 h6g5;394 f2e3;407 g5h4;460 f1g2;484 e5e4;491 d3c4;505 d5e5'''
P3='''20 f2e3;39 g5h4;88 f1g2;111 e5e4;118 d3c4;133 d5e5;154 a3c2;163 b7c8;167 a1f1;175 h7h5;200 f1f4;210 h5g4;229 f4g4;232 c8g4;239 h3g4;256 e5g5;269 c2e1;274 g5g4;294 g2f2;314 h4h3;327 e3f4;333 g4f4;337 f2f4;366 g7g5;378 f4e4;383 b6b5;384 d2d3;386 b5c4;388 b3c4;393 h3g3;398 e4e3;400 g3g4;405 e1f3;408 g4h5;412 e3e5;414 h5h6;418 e5c5;419 h6h7;421 c5a5;422 h7g7;425 a5g5;426 g7f7;427 g5f5;429 f7e7;429.5 f5e5;431 e7d7;432 f3d4;435 d7c8;437 d4c6;440 c8b7;442 e5b5;444 b7c8;447 b5a6;449 c8d7;451 a6a7;453 d7e6;458 a7e7;460 e6f5;463 e2f3;464 f5g5;468 e7g7;470 g5f5;475 d3d4'''
def lista(s):
    return [(float(a),b) for a,b in (x.split() for x in s.replace('\n','').split(';'))]
L={1:lista(P1),2:lista(P2),3:lista(P3)}
def anda():
    """devolve por parte: [(t, placement antes, placement depois, uci, legal?, xeque ignorado?)]"""
    b=chess.Board(INI)
    out={1:[],2:[],3:[]}
    out['ini']={1:b.board_fen()}
    for p in (1,2,3):
        if p==3:
            # Parte 3 comeca antes do fim da 2: volta para a posicao com Bf2/Kg5
            b=chess.Board(base+' w - - 0 1')
        out['ini'][p]=b.board_fen()
        for t,u in L[p]:
            if p==2 and u=='f2e3':
                base=b.board_fen()
            m=chess.Move.from_uci(u)
            pc=b.piece_at(m.from_square)
            a=b.board_fen()
            if pc is None:
                raise SystemExit(f'{p} {t} {u}: casa vazia\n{b}')
            motivo=''
            if pc.color!=b.turn:
                motivo='vez errada'
                b.turn=pc.color
            leg=m in b.legal_moves
            ps=m in b.pseudo_legal_moves
            if not leg:
                motivo+=' '+('deixa o rei em xeque' if ps else 'peça não anda assim')+(' (já estava em xeque)' if b.is_check() else '')
            san=b.san(m) if leg else u
            alvo=b.piece_at(m.to_square)
            b.set_piece_at(m.to_square,pc)
            b.remove_piece_at(m.from_square)
            b.turn=not pc.color
            b.clear_stack() if 0 else None
            out[p].append((t,a,b.board_fen(),u,san,motivo.strip(),b.is_check(),bool(alvo)))
    return out
if __name__=='__main__':
    o=anda()
    for p in (1,2,3):
        print('PARTE',p,o['ini'][p])
        for x in o[p]:
            print(f"{x[0]:6} {x[3]} {x[4]:7} {'CAP' if x[7] else '   '} {'xeque' if x[6] else ''} {'** '+x[5] if x[5] else ''}")
        print(o[p][-1][2])
