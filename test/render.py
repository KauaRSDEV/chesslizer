# Filma uma partida simulada: tabuleiro em perspectiva, peças com altura, mão, sombra, ruído, exposição variando
import sys, numpy as np, cv2, chess, math, json, subprocess
name, tilt, style, seed, pgn = sys.argv[1], float(sys.argv[2]), sys.argv[3], int(sys.argv[4]), sys.argv[5]
yaw = float(sys.argv[6]) if len(sys.argv) > 6 else 0
rng = np.random.default_rng(seed)
FPS = 10
VW, VH = 960, 720
ST = {'wood': dict(l=(217,179,130), d=(140,92,54), w=(228,202,152), b=(62,38,26), t=(96,74,60)),
      'vinyl': dict(l=(236,232,214), d=(78,120,82), w=(240,236,222), b=(34,34,36), t=(170,170,165)),
      'dark': dict(l=(200,170,130), d=(92,58,40), w=(222,196,150), b=(48,30,24), t=(60,50,45)),
      # tabuleiro e peças da foto do dono: casas bege e preta, com e sem o dourado
      'liso': dict(l=(196,178,148), d=(50,52,54), w=(214,213,208), b=(38,37,35), t=(168,168,158)),
      'ouro': dict(l=(196,178,148), d=(50,52,54), w=(214,211,202), b=(42,39,34), t=(168,168,158), wg=(188,158,104), bg=(126,104,60)),
      # casas soltas com chanfro, em cima da mesa clara e brilhante
      'mesa': dict(l=(199,187,172), d=(74,79,83), w=(216,216,212), b=(38,37,35), t=(172,177,173), wg=(192,164,112), bg=(112,96,58), solto=1)}[style]
import os
LUZ = np.array([float(x) for x in os.environ.get('LUZ','1,1,1').split(',')])
FORTE = float(os.environ.get('FORTE','0'))
D = 24.0
f = 1000 if tilt < 25 else 900
def cam():
    t = math.radians(tilt)
    y = math.radians(yaw)
    C = np.array([4 + D*math.sin(t)*math.sin(y), 4 - D*math.sin(t)*math.cos(y), D*math.cos(t)*0.98])
    T = np.array([4, 4 - (.4 if tilt else 0), 0.])
    z = (T-C)/np.linalg.norm(T-C)
    up = np.array([0,1,0.]) if tilt < 80 else np.array([0,0,1.])
    x = np.cross(z, up)
    x /= np.linalg.norm(x)
    yv = np.cross(z, x)
    return C, np.stack([x, yv, z])
C, R = cam()
def P(p):
    q = (np.asarray(p, float) - C) @ R.T
    return np.stack([q[...,0]/q[...,2]*f + VW/2, q[...,1]/q[...,2]*f + VH/2], -1)
an = np.linspace(0, 2*np.pi, 22, endpoint=False)
circ = np.stack([np.cos(an), np.sin(an)], -1)
def poly(img, pts, col):
    cv2.fillConvexPoly(img, np.round(pts*8).astype(np.int32), tuple(map(float, col)), cv2.LINE_AA, 3)
base = np.full((VH, VW, 3), ST['t'], np.uint8)
tex = cv2.GaussianBlur(rng.normal(0, 26, (VH, VW)).astype(np.float32), (0,0), 14, sigmaY=2)
SOLTO = ST.get('solto')
if SOLTO:  # reflexos da janela na mesa
    m = np.zeros((VH, VW), np.uint8)
    for x, w in ((-2.2,.7),(3.1,.9),(9.4,.8)):
        cv2.fillConvexPoly(m, np.round(P([[x,-5,0],[x+w,-5,0],[x+w+2.4,13,0],[x+2.4,13,0]])).astype(np.int32), 255)
    m = cv2.GaussianBlur(m,(0,0),9)[...,None]/255.
    base = np.clip(base*(1-m*.5) + np.array((236,240,244))*m*.5,0,255).astype(np.uint8)
else:
    poly(base, P([[-.6,-.6,0],[8.6,-.6,0],[8.6,8.6,0],[-.6,8.6,0]]), np.array(ST['d'])*.7)
for r in range(8):
    for c in range(8):
        k = np.array(ST['l'] if (r+c)%2 else ST['d'])*(1+rng.normal(0,.03))
        if SOLTO:
            jx, jy = rng.normal(0,.012,2)
            q = lambda i: P([[c+jx+i,r+jy+i,0],[c+1+jx-i,r+jy+i,0],[c+1+jx-i,r+1+jy-i,0],[c+jx+i,r+1+jy-i,0]])
            poly(base, q(.02)+1.5, np.array(ST['t'])*.62)
            poly(base, q(.025), np.clip(k*.8,0,255))
            poly(base, q(.09), np.clip(k*1.02,0,255))
            continue
        poly(base, P([[c,r,0],[c+1,r,0],[c+1,r+1,0],[c,r+1,0]]), np.clip(k,0,255))
base = np.clip(base + tex[...,None]*.7, 0, 255).astype(np.uint8)
GK = [min(1, k + FORTE) for k in [.55,.15,.5,.2,.45,.3,.75,.7,.85]]
H = {'p':(.9,.27),'n':(1.25,.32),'b':(1.45,.31),'r':(1.1,.33),'q':(1.75,.35),'k':(1.95,.36)}
def piece(img, pc, x, y, z0=0):
    h, r = H[pc.symbol().lower()]
    body = col = np.array(ST['w' if pc.color else 'b'], float)
    g = ST.get('wg' if pc.color else 'bg')
    g = None if g is None else np.array(g, float)
    for i in range(9):
        t = i/8
        rad = r*(1 if t < .12 else .82 - .45*t if t < .7 else .5 + .1*math.sin((t-.7)*10))
        if pc.piece_type == chess.ROOK and t > .75:
            rad = r*.8
        sh = .55 + .5*t + (.12 if i % 3 == 0 else 0)
        # pincel seco: aros e topo pegam mais ouro
        if g is not None:
            col = body*(1-GK[i]) + g*GK[i]
        poly(img, P(np.column_stack([x + circ[:,0]*rad, y + circ[:,1]*rad, np.full(22, z0 + h*t)])), np.clip(col*sh,0,255))
    poly(img, P(np.column_stack([x-.05 + circ[:,0]*r*.2, y+.05 + circ[:,1]*r*.2, np.full(22, z0+h*1.01)])), np.clip(col*1.25+14,0,255))
def shadow(img, blobs):
    m = np.zeros((VH//4, VW//4), np.uint8)
    for x, y, r in blobs:
        cv2.fillConvexPoly(m, np.round(P(np.column_stack([x+circ[:,0]*r, y+circ[:,1]*r, np.zeros(22)]))/4).astype(np.int32), 255)
    m = cv2.resize(cv2.GaussianBlur(m, (0,0), 2), (VW, VH))
    return (img*(1 - .4*(m[...,None]/255.))).astype(np.uint8)
jit = {}
def draw(place, hand=None, held=None):
    img = shadow(base, [(jit[s][0]+chess.square_file(s)+.62, jit[s][1]+chess.square_rank(s)+.4, .33) for s in place])
    items = [(np.linalg.norm(C - [chess.square_file(s)+.5, chess.square_rank(s)+.5, 0]), pc, chess.square_file(s)+.5+jit[s][0], chess.square_rank(s)+.5+jit[s][1], 0) for s, pc in place.items()]
    for _, pc, x, y, z in sorted(items, key=lambda a: -a[0]):
        piece(img, pc, x, y, z)
    if hand:
        x, y, w = hand
        ys = -6 if w else 14
        if held:
            piece(img, held, x, y, .6)
        sk = (196, 142, 112)
        a = P([[x-.5,y,1.8],[x+.5,y,1.8],[x+1.3,ys,2.2],[x+.1,ys,2.2]])
        poly(img, a, sk)
        poly(img, P(np.column_stack([x+circ[:,0]*.75, y+(-.35 if w else .35)+circ[:,1]*.75, np.full(22,1.9)])), (206,152,122))
    return img
def setj(s):
    jit[s] = rng.normal(0, .06, 2).clip(-.13,.13)
board = chess.Board()
place = dict(board.piece_map())
[setj(s) for s in place]
corners = P([[0,8,0],[8,8,0],[8,0,0],[0,0,0]]).tolist()
out = subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{VW}x{VH}','-r',str(FPS),'-i','-','-c:v','libx264','-preset','ultrafast','-crf','26','-pix_fmt','yuv420p',name+'.mp4'], stdin=subprocess.PIPE)
n = 0
log = []
def emit(img, k=1):
    global n
    for _ in range(k):
        g = 1 + .10*math.sin(n/90)
        wb = np.array([1+.03*math.sin(n/130),1,1-.03*math.sin(n/130)])
        im = np.clip(img.astype(np.float32)*g*wb*LUZ + rng.normal(0,4,(VH,VW,1)).astype(np.float32),0,255).astype(np.uint8)
        out.stdin.write(im.tobytes())
        n += 1
ctr = lambda s: (chess.square_file(s)+.5, chess.square_rank(s)+.5)
def go(a, b, w, held=None, k=4):
    for i in range(1,k+1):
        t=i/k
        emit(draw(place, (a[0]+(b[0]-a[0])*t, a[1]+(b[1]-a[1])*t, w), held))
still = draw(place)
emit(still, 25)
for san in pgn.split():
    if san[0] == '!':
        a, b = chess.parse_square(san[1:3]), chess.parse_square(san[3:5])
        pc = place[a]
        w = pc.color
        h = (4, -3 if w else 11)
        go(h, ctr(a), w)
        pc = place.pop(a)
        go(ctr(a), ctr(b), w, pc)
        old = place.pop(b, None)
        place[b] = pc
        setj(b)
        go(ctr(b), h, w)
        log.append(dict(bad=san[1:], frame=n))
        emit(draw(place), 32)
        go(h, ctr(b), w)
        place.pop(b)
        go(ctr(b), ctr(a), w, pc)
        place[a] = pc
        setj(a)
        if old:
            place[b] = old
        go(ctr(a), h, w)
        emit(draw(place), 14)
        continue
    mv = board.parse_san(san)
    w = board.turn
    home = (4+rng.uniform(-2,2), -3 if w else 11)
    pos = home
    cap = (chess.square(chess.square_file(mv.to_square), chess.square_rank(mv.from_square)) if board.is_en_passant(mv) else mv.to_square) if board.is_capture(mv) else None
    if cap is not None and rng.random() < .5:  # tira a peça capturada antes
        go(pos, ctr(cap), w)
        h = place.pop(cap)
        go(ctr(cap), (9.6, 4), w, h)
        pos = (9.6,4)
        cap = None
        # pausa com a peça já fora
        if rng.random() < .5:
            emit(draw(place), 7)
    go(pos, ctr(mv.from_square), w)
    pc = place.pop(mv.from_square)
    # segura a peça pensando
    if rng.random() < .3:
        emit(draw(place, (*ctr(mv.from_square), w), pc), 9)
    go(ctr(mv.from_square), ctr(mv.to_square), w, pc)
    if cap is not None:
        place.pop(cap)
    if mv.promotion:
        pc = chess.Piece(mv.promotion, pc.color)
    place[mv.to_square] = pc
    setj(mv.to_square)
    pos = ctr(mv.to_square)
    if board.is_castling(mv):
        ks = chess.square_file(mv.to_square) == 6
        r0 = chess.square_rank(mv.to_square)
        a, b = chess.square(7 if ks else 0, r0), chess.square(5 if ks else 3, r0)
        if rng.random() < .6:
            go(pos, home, w)
            emit(draw(place), 8)
            pos = home
        go(pos, ctr(a), w)
        rk = place.pop(a)
        go(ctr(a), ctr(b), w, rk)
        place[b] = rk
        setj(b)
        pos = ctr(b)
    go(pos, home, w)
    board.push(mv)
    log.append(dict(san=san, frame=n))
    emit(draw(place), int(rng.integers(11, 20)))
emit(draw(place), 15)
out.stdin.close()
out.wait()
assert {s:p.symbol() for s,p in place.items()} == {s:p.symbol() for s,p in board.piece_map().items()}
json.dump(dict(corners=corners, log=log, frames=n, w=VW, h=VH, fps=FPS), open(name+'.json','w'))
print(name, n, 'frames')
