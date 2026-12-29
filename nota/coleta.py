# junta partidas reais que já têm a precisão calculada pelo Chess.com (API pública, um pedido por vez). Não guarda nomes.
# uso: coleta.py <saida.json> <por faixa> <segundos> <semente>
import sys, json, random, time, urllib.request, io, re
import chess.pgn
out, alvo, lim, sem = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), int(sys.argv[4])
rnd = random.Random(sem)
t0 = time.time()
def pega(u):
    r = urllib.request.Request(u, headers={'User-Agent': 'chess-eval-calibration/1.0'})
    try:
        with urllib.request.urlopen(r, timeout=15) as f:
            return json.load(f)
    except urllib.error.HTTPError as e:
        if e.code == 429:
            time.sleep(5)
        return None
    except Exception:
        return None
F = [(300, 700), (700, 1000), (1000, 1300), (1300, 1600), (1600, 1900), (1900, 2200), (2200, 3000)]
B = [[] for _ in F]
vistos = set()
faixa = lambda e: next((i for i, (a, b) in enumerate(F) if a <= e < b), None)
fontes = []
for u in ['country/BR/players', 'country/US/players', 'country/IN/players', 'titled/CM', 'titled/NM', 'titled/FM']:
    d = pega('https://api.chess.com/pub/' + u)
    l = (d or {}).get('players', [])
    rnd.shuffle(l)
    fontes.append(l)
    print(u, len(l), flush=True)
n = 0
while time.time() - t0 < lim and any(len(b) < alvo for b in B):
    alto = any(len(B[i]) < alvo for i in (5, 6))
    f = fontes[rnd.choice([3, 4, 5]) if alto and rnd.random() < .3 else rnd.randrange(3)]
    if not f:
        continue
    nome = f.pop()
    a = (pega(f'https://api.chess.com/pub/player/{nome}/games/archives') or {}).get('archives', [])
    n += 1
    if not a:
        continue
    g = (pega(a[-1]) or {}).get('games', [])
    rnd.shuffle(g)
    k = 0
    for x in g:
        if k >= 2:
            break
        ac = x.get('accuracies')
        if not ac or x.get('rules') != 'chess' or x.get('time_class') not in ('rapid', 'blitz') or x['uuid'] in vistos or 'pgn' not in x:
            continue
        w, b = x['white']['rating'], x['black']['rating']
        i = faixa((w + b) / 2)
        if i is None or abs(w - b) > 250 or len(B[i]) >= alvo:
            continue
        p = chess.pgn.read_game(io.StringIO(x['pgn']))
        if p is None or p.headers.get('SetUp') == '1':
            continue
        m = [y.uci() for y in p.mainline_moves()]
        if not 24 <= len(m) <= 160:
            continue
        vistos.add(x['uuid'])
        B[i].append({'m': m, 'r': [w, b], 'acc': [ac['white'], ac['black']], 'tc': x['time_class']})
        k += 1
    json.dump([y for b in B for y in b], open(out, 'w'))
print('jogadores', n, 'partidas por faixa', [len(b) for b in B], round(time.time() - t0), 's')
