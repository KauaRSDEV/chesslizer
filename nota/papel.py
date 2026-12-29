"""Confere com o python-chess as frases de papel() (src/review.js). uso: papel.py <saida.jsonl>..."""
import collections
import json
import re
import sys
import chess
T = {'peão': 1, 'cavalo': 2, 'bispo': 3, 'torre': 4, 'dama': 5, 'rei': 6}
V = [0, 1, 3, 3, 5, 9, 99]
conta, ruim = collections.Counter(), []


def passa(b, cor):
    """a mesma posição com a vez de outro"""
    c = b.copy(stack=False)
    c.turn = cor
    c.ep_square = None
    return c


def mate1(b):
    for m in list(b.legal_moves):
        b.push(m)
        x = b.is_checkmate()
        b.pop()
        if x:
            return True
    return False


def passado(b, q, cor):
    f, r = chess.square_file(q), chess.square_rank(q)
    return not any(abs(chess.square_file(p) - f) < 2 and ((chess.square_rank(p) > r) if cor else (chess.square_rank(p) < r)) for p in b.pieces(1, not cor))


def certo(x):
    a = chess.Board(x['a'])
    m = chess.Move.from_uci(x['u'])
    eu = a.turn
    b = a.copy(stack=False)
    b.push(m)
    k, t = x['k'], x['t']
    citadas = [(T[n], chess.parse_square(q)) for n, q in re.findall(r'(peão|cavalo|bispo|torre|dama|rei)(?: passado)? de ([a-h][1-8])', t)]
    for tipo, q in citadas:
        p = (a if k in ('foge',) else b).piece_at(q)
        if not p or p.piece_type != tipo:
            return False
    if k == 'evita':
        return not a.is_check() and mate1(passa(a, not eu)) and not mate1(b)
    if k == 'ameacam':
        return not b.is_check() and mate1(passa(b, eu))
    if k == 'cravada':
        tipo, q = citadas[0]
        tras = T[re.search(r' n[ao] (\w+)$', t)[1]]
        if tras == 6:
            return b.is_pinned(not eu, q)
        c = b.copy(stack=False)
        c.remove_piece_at(q)
        return any(b.piece_type_at(z) == tras and m.to_square in c.attackers(eu, z) and m.to_square not in b.attackers(eu, z) for z in b.pieces(tras, not eu))
    if k == 'espeto':
        if 'xeque' in t and not b.is_check():
            return False
        return bool(b.attacks(m.to_square) & b.occupied_co[not eu])
    if k == 'descoberto':
        if 'xeque' in t:
            return b.is_check() and citadas[0][1] in b.checkers()
        return citadas[0][1] in b.attackers(eu, citadas[1][1]) and citadas[0][1] not in a.attackers(eu, citadas[1][1])
    if k == 'ataca':
        tipo, q = citadas[0]
        s = b.piece_type_at(m.to_square)
        if 'sem defesa' in t and b.attackers(not eu, q):
            return False
        return b.color_at(q) != eu and m.to_square in b.attackers(eu, q) and (V[tipo] > V[s] or 'sem defesa' in t)
    if k == 'garfo':
        n = [z for z in b.attacks(m.to_square) if b.color_at(z) == (not eu) and b.piece_type_at(z) != 1]
        return len(n) > 1
    if k == 'protege':
        return b.color_at(citadas[0][1]) == eu
    if k == 'passado':
        return passado(b, m.to_square, eu)
    if k == 'para':
        q = citadas[0][1]
        return passado(b, q, not eu) and m.to_square == q + (-8 if eu else 8)
    if k == 'coluna':
        return not any(b.piece_type_at(z) == 1 for z in chess.SquareSet(chess.BB_FILES[chess.square_file(m.to_square)]))
    if k == 'roque':
        return a.is_castling(m)
    if k == 'captura':
        return a.is_capture(m)
    return True


for f in sys.argv[1:]:
    for l in open(f):
        x = json.loads(l)
        conta[x.get('k', '-')] += 1
        if 'k' in x and not certo(x):
            ruim.append(x)
print(dict(conta.most_common()))
print('com problema:', len(ruim))
for x in ruim[:15]:
    print(x)
sys.exit(bool(ruim))
