# mármore gerado por ruído: laje clara, pedra escura e o tabuleiro pronto
import numpy as np, cv2
def noise(h, w, s, rng, oct=5):
    o = np.zeros((h, w), np.float32)
    a = 1
    for i in range(oct):
        n = max(2, int(s * 2**i))
        g = rng.random((n + 1, n + 1)).astype(np.float32)
        g[-1] = g[0]
        g[:, -1] = g[:, 0]
        o += a * cv2.resize(g, (w + w // n, h + h // n), interpolation=cv2.INTER_CUBIC)[:h, :w]
        a *= .5
    return (o - o.min()) / (o.max() - o.min())
def marble(h, w, seed, base, dark, vein, k=.5, scale=3):
    r = np.random.default_rng(seed)
    a = noise(h, w, scale, r)
    b = noise(h, w, scale, r)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    ww = cv2.remap(noise(h, w, scale, r, 4), (x + (a - .5) * w * .5) % (w - 1), (y + (b - .5) * h * .5) % (h - 1), cv2.INTER_LINEAR)
    v = np.exp(-np.abs(ww - .5) * 46) * (.35 + .65 * noise(h, w, 4, r, 2))
    c = noise(h, w, 2, r)
    f = lambda q: np.array([int(q[i:i+2], 16) for i in (5, 3, 1)], np.float32)
    im = f(base) * (1 - c[..., None] * k) + f(dark) * c[..., None] * k
    im = im * (1 - v[..., None] * .75) + f(vein) * v[..., None] * .75
    return np.clip(im + r.normal(0, 1.6, (h, w, 1)), 0, 255)
S = 96
N = S * 8
L = marble(N, N, 5, '#e4dccb', '#cabfaa', '#a3937a', .7)
D = marble(N, N, 9, '#8b8071', '#6c6256', '#b9ab95', .7)
b = np.zeros((N, N, 3), np.float32)
for r in range(8):
    for c in range(8):
        s = (slice(r*S, r*S+S), slice(c*S, c*S+S))
        src = L if (r+c) % 2 == 0 else D
        y0, x0 = (r*157 + c*83) % (N - S - 60), (c*193 + r*101) % (N - S - 60)
        q = src[y0:y0+S, x0:x0+S].copy()
        q *= 1 + (((r*5+c*3) % 7) - 3) * .012
        q[:2] *= 1.07
        q[:, :2] *= 1.05
        q[-2:] *= .8
        q[:, -2:] *= .84
        b[s] = q
cv2.imwrite('board.webp', np.clip(b, 0, 255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 86])
cv2.imwrite('slab.webp', marble(480, 480, 21, '#ded6c7', '#d4cab9', '#c3b7a2', .6, 2).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
cv2.imwrite('rock.webp', marble(480, 480, 33, '#272320', '#1b1816', '#453c33', .8, 2).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 82])
