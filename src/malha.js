/* Malha: acha sozinha o tabuleiro na imagem, o tamanho das casas e o lado das brancas.
   Duas redes pequenas: a grossa parte de um chute e chega perto; a fina encaixa os cantos e diz se tem certeza. */
(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const V = root.Vision || require('./vision.js');
  const E = root.Eye || require('./eye.js');
  // SURE: dúvida máxima da rede fina para confiar na grade
  const N = 128;
  const MG = 0.2;
  const NC = E.NC;
  const SURE = -4.85;
  const rot = (c, r) => [0, 1, 2, 3].map(i => c[(i + r) % 4]);
  const INI = V.placement('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR');

  const cell = c => {
    let a = 0;
    for (let i = 0; i < 4; i++) {
      const p = c[i];
      const q = c[(i + 1) % 4];
      a += p.x * q.y - q.x * p.y;
    }
    return Math.sqrt(Math.abs(a) / 2) / 8;
  };

  const gap = (a, b) => Math.max(...a.map((p, i) => Math.hypot(p.x - b[i].x, p.y - b[i].y))) / cell(b);

  // a imagem pela metade, tirando a média: a rede foi treinada nessa escala
  function shrink(img) {
    const { data, width: W, height: H } = img;
    const k = Math.max(1, Math.round(Math.max(W, H) / 480));
    const w = Math.floor(W / k);
    const h = Math.floor(H / k);
    const d = new Float32Array(w * h * 3);
    const n = k * k;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        let r = 0, g = 0, b = 0;
        for (let j = 0; j < k; j++) {
          let o = ((y * k + j) * W + x * k) * 4;
          for (let i = 0; i < k; i++, o += 4) {
            r += data[o];
            g += data[o + 1];
            b += data[o + 2];
          }
        }
        const o = (y * w + x) * 3;
        d[o] = r / n;
        d[o + 1] = g / n;
        d[o + 2] = b / n;
      }
    }
    return { d, w, h, k };
  }

  function cut(s, c, out, at) {
    // endireita pelo palpite, com folga em volta
    const H = V.homography(c);
    const { d, w, h } = s;
    const n = N * N;
    let m = 0, v = 0;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        const p = V.project(H, (i / N - MG) / (1 - 2 * MG), (j / N - MG) / (1 - 2 * MG));
        const X = p.x;
        const Y = p.y;
        const q = at + j * N + i;
        let r = 110, g = 110, b = 110;
        if (X > 0 && Y > 0 && X < w - 1.001 && Y < h - 1.001) {
          const x = X | 0;
          const y = Y | 0;
          const a = X - x;
          const e = Y - y;
          const o = (y * w + x) * 3;
          const l = o + w * 3;
          const A = (1 - a) * (1 - e);
          const B = a * (1 - e);
          const C = (1 - a) * e;
          const D = a * e;
          r = d[o] * A + d[o + 3] * B + d[l] * C + d[l + 3] * D;
          g = d[o + 1] * A + d[o + 4] * B + d[l + 1] * C + d[l + 4] * D;
          b = d[o + 2] * A + d[o + 5] * B + d[l + 2] * C + d[l + 5] * D;
        }
        out[q] = r;
        out[q + n] = g;
        out[q + 2 * n] = b;
        m += r + g + b;
      }
    }
    m /= 3 * n;
    for (let i = at; i < at + 3 * n; i++) v += (out[i] - m) ** 2;
    const sd = Math.sqrt(v / (3 * n - 1)) + 5;
    for (let i = at; i < at + 3 * n; i++) out[i] = (out[i] - m) / sd;
  }

  const convex = c => {
    let s = 0;
    for (let i = 0; i < 4; i++) {
      const a = c[i];
      const b = c[(i + 1) % 4];
      const d = c[(i + 2) % 4];
      const z = (b.x - a.x) * (d.y - b.y) - (b.y - a.y) * (d.x - b.x);
      if (!z || (s && Math.sign(z) !== s)) return false;
      s = Math.sign(z);
    }
    return true;
  };

  async function step(run, net, s, g) {
    const x = new Float32Array(g.length * 3 * N * N);
    g.forEach((c, i) => cut(s, c, x, i * 3 * N * N));
    const o = await run(net, x, [g.length, 3, N, N]);
    const Q = [[0, 0], [1, 0], [1, 1], [0, 1]];
    return g.map((c, i) => {
      const H = V.homography(c);
      const t = Q.map(([u, v], j) => V.project(H, u + o[i * 9 + j * 2], v + o[i * 9 + j * 2 + 1]));
      return {
        c: convex(t) && cell(t) > 3 && t.every(p => Math.abs(p.x) < 6 * s.w && Math.abs(p.y) < 6 * s.w)
          ? t
          : c,
        u: o[i * 9 + 8]
      };
    });
  }

  /* acha a grade; com um palpite (from), só confere e acerta o encaixe. good = dá para confiar */
  async function locate(img, from, run = E.net) {
    const s = shrink(img);
    const sc = (c, k) => c.map(p => ({ x: p.x * k, y: p.y * k }));
    let g;
    if (from) {
      g = [{ c: sc(from, 1 / s.k) }];
    } else {
      g = [];
      for (const a of [0, Math.PI / 4]) {
        for (const z of [0.62, 0.95]) {
          const L = [Math.min(s.w, s.h * 1.25) * z / 2, Math.min(s.h, s.w * 1.25) * z / 2];
          const C = Math.cos(a);
          const S = Math.sin(a);
          g.push(
            {
              c: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(
                ([x, y]) => ({
                  x: s.w / 2 + x * L[0] * C - y * L[1] * S,
                  y: s.h / 2 + x * L[0] * S + y * L[1] * C
                })
              )
            }
          );
        }
      }
      for (let i = 0; i < 3; i++) g = await step(run, 'grossa', s, g.map(x => x.c));
    }
    for (let i = 0; i < (from ? 2 : 4); i++) g = await step(run, 'fina', s, g.map(x => x.c));
    const f = await step(run, 'fina', s, g.map(x => x.c));
    let b = 0;
    f.forEach((x, i) => {
      if (x.u < f[b].u) b = i;
    });
    const c = sc(f[b].c, s.k);
    const w = img.width;
    const h = img.height;
    return {
      corners: c,
      u: f[b].u,
      good: f[b].u < SURE &&
      c.every(p => p.x > -0.06 * w && p.y > -0.06 * h && p.x < 1.06 * w && p.y < 1.06 * h)
    };
  }

  /* ---------- lado das brancas ---------- */
  // quanto cada peça "prefere" a metade de baixo do seu lado, contado em 27 mil posições reais (em décimos)
  const W6 = [
    [
      0, 0, 0, 0, 0, 0, 0, 0, -48, -49, -48, -36, -37, -47, -49, -51, -30, -29, -22, -23, -20, -24, -24, -27,
      -11, -8, -7, -7, -7, -11, -12, -12, 12, 12, 11, 7, 7, 7, 8, 11, 27, 24, 24, 20, 23, 22, 29, 30, 51, 49,
      47, 37, 36, 48, 49, 48, 0, 0, 0, 0, 0, 0, 0, 0
    ],
    [
      11, -57, -18, -11, -7, -3, -58, 7, -13, -2, 4, -18, -21, 4, 1, 0, -11, -15, -23, 2, 5, -25, -10, -3,
      -15, 5, -2, -2, 2, 3, 21, -4, 4, -21, -3, -2, 2, 2, -5, 15, 3, 10, 25, -5, -2, 23, 15, 11, 0, -1, -4,
      21, 18, -4, 2, 13, -7, 58, 3, 7, 11, 18, 57, -11
    ],
    [
      -4, -3, -52, -6, -11, -49, -15, -10, -5, -27, -6, -28, -21, -8, -26, -6, -8, -15, -14, -16, -20, -8,
      -13, 1, -10, 8, -13, 0, -3, -16, 13, 3, -3, -13, 16, 3, 0, 13, -8, 10, -1, 13, 8, 20, 16, 14, 15, 8, 6,
      26, 8, 21, 28, 6, 27, 5, 10, 15, 49, 11, 6, 52, 3, 4
    ],
    [
      -41, -20, -34, -29, -29, -29, -27, -48, 9, 5, -2, -1, -4, 1, 2, 0, -3, -7, -4, -3, -2, 0, -1, 1, -2, -2,
      -2, -2, 1, 4, 2, 3, -3, -2, -4, -1, 2, 2, 2, 2, -1, 1, 0, 2, 3, 4, 7, 3, 0, -2, -1, 4, 1, 2, -5, -9, 48,
      27, 29, 29, 29, 34, 20, 41
    ],
    [
      13, 9, -2, -6, -41, -9, -6, 3, 11, 6, -1, -14, -14, -11, -5, 7, -3, -11, -12, -7, -9, -5, -7, 12, -8,
      -7, -6, -2, -3, 0, 5, 5, -5, -5, 0, 3, 2, 6, 7, 8, -12, 7, 5, 9, 7, 12, 11, 3, -7, 5, 11, 14, 14, 1, -6,
      -11, -3, 6, 9, 41, 6, 2, -9, -13
    ],
    [
      -53, -63, -37, -59, -28, -43, -36, -26, -38, -34, -29, -29, -25, -18, -14, -15, -24, -17, -19, -18, -14,
      -8, -4, -2, -12, -10, -10, -8, -5, 1, 5, 4, -4, -5, -1, 5, 8, 10, 10, 12, 2, 4, 8, 14, 18, 19, 17, 24,
      15, 14, 18, 25, 29, 29, 34, 38, 26, 36, 43, 28, 59, 37, 63, 53
    ]
  ];

  function lean(P) {
    let v = 0, n = 0;
    for (let s = 0; s < 64; s++) {
      const m = (7 - (s >> 3)) * 8 + s % 8;
      n += 1 - P[s * NC];
      for (let k = 0; k < 6; k++) v += (P[s * NC + k + 1] * W6[k][s] + P[s * NC + k + 7] * W6[k][m]) / 10;
    }
    return { v, n };
  }

  const dir = c => Math.atan2(c[0].y + c[1].y - c[2].y - c[3].y, c[0].x + c[1].x - c[2].x - c[3].x);
  const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  /* as letras e os números impressos na borda: 32 recortes de 30x20 logo fora das casas, com o tabuleiro sempre para cima.
     Cada um diz quanto parece a letra daquela casa e quanto parece a da casa oposta. Positivo: o lado está certo. */
  const LS = 40;
  const LW = 30;
  const LH = 20;
  const C0 = [0, 1, 2, 3].flatMap(
    k => [...Array(8).keys()].map(i => k === 0 ? i : k === 1 ? 15 - i : k === 2 ? 7 - i : 8 + i)
  );

  function border(img, c) {
    const f = Math.max(1, Math.round(cell(c) / 60));
    const w = Math.floor(img.width / f);
    const h = Math.floor(img.height / f);
    const D = img.data;
    const H = V.homography(c);
    const out = new Float32Array(32 * LW * LH);
    const L = 8 * LS;

    const px = (x, y) => {
      x = Math.max(0, Math.min(w - 1, x)) * f;
      y = Math.max(0, Math.min(h - 1, y)) * f;
      let t = 0;
      for (let j = 0; j < f; j++) {
        for (let i = 0; i < f; i++) {
          const o = ((y + j) * img.width + x + i) * 4;
          t += D[o] * 0.299 + D[o + 1] * 0.587 + D[o + 2] * 0.114;
        }
      }
      return t / f / f;
    };

    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < 8; i++) {
        for (let r = 0; r < LH; r++) {
          for (let q = 0; q < LW; q++) {
            const t = i * LS + 5 + q;
            const p = V.project(
              H,
              ...(
                k === 0 ? [t / L, 1 + r / L]
                  : k === 1 ? [-(r + 1) / L, t / L]
                  : k === 2 ? [(L - 1 - t) / L, -(r + 1) / L]
                  : [1 + r / L, (L - 1 - t) / L]
              )
            );
            const X = (p.x + 0.5) / f - 0.5;
            const Y = (p.y + 0.5) / f - 0.5;
            const x = Math.floor(X);
            const y = Math.floor(Y);
            const a = X - x;
            const b = Y - y;
            out[((k * 8 + i) * LH + r) * LW + q] =
              (px(x, y) * (1 - a) + px(x + 1, y) * a) * (1 - b) +
              (px(x, y + 1) * (1 - a) + px(x + 1, y + 1) * a) * b;
          }
        }
      }
    }
    const n = LW * LH;
    for (let z = 0; z < 32; z++) {
      let m = 0, v = 0;
      for (let i = z * n; i < z * n + n; i++) m += out[i];
      m /= n;
      for (let i = z * n; i < z * n + n; i++) v += (out[i] - m) ** 2;
      const sd = Math.sqrt(v / (n - 1)) + 6;
      for (let i = z * n; i < z * n + n; i++) out[i] = (out[i] - m) / sd;
    }
    return out;
  }

  async function letters(img, c, run = E.net) {
    const l = await run('letra', border(img, c), [32, 1, LH, LW]);
    let v = 0;
    for (let z = 0; z < 32; z++) {
      const d = l[z * 16 + C0[z]] - l[z * 16 + C0[(z + 16) % 32]];
      v += Math.max(-3, Math.min(3, d));
    }
    return v;
  }

  /* devolve os cantos na ordem a8, h8, h1, a1. A cor das casas resolve o giro de 90 graus; as peças resolvem quem está de cada lado.
     place: posição já conhecida (partida em andamento, puzzle); hint: direção usada da última vez, para quando há poucas peças */
  async function sides(img, c, { place, hint, read = E.read, run = E.net } = {}) {
    if (V.parity(img, c) < 0) c = rot(c, 1);
    const r = await read(img, c);
    if (!r) return null;
    const T = E.turned(r.P);
    const a = E.match(r.P, INI);
    const b = E.match(T, INI);
    const hit = m => 64 - m.bad.length - m.soft.length;
    let flip, sure = true;
    const ini = Math.max(hit(a), hit(b)) > 54;
    if (place) {
      const x = E.match(r.P, place);
      const y = E.match(T, place);
      flip = y.v > x.v;
      sure = Math.max(hit(x), hit(y)) > 50;
    } else if (ini) {
      flip = hit(b) > hit(a);
    } else {
      const l = lean(r.P);
      flip = l.v < 0;
      sure = Math.abs(l.v) > 4 && l.n > 9.5;
    }
    // poucas peças: quem decide são as letras da borda
    if (!sure) {
      const z = await letters(img, c, run).catch(() => 0);
      if (Math.abs(z) > 6) {
        flip = z < 0;
        sure = true;
      } else if (!place && hint !== null && hint !== undefined) flip = turn(dir(c), hint) > Math.PI / 2;
    }
    return { corners: flip ? rot(c, 2) : c, sure, ini, P: flip ? T : r.P };
  }

  const api = { locate, sides, letters, border, dir, turn, gap, cell, rot, lean, shrink, cut, SURE };
  if (node) {
    module.exports = api;
  } else {
    root.Mesh = api;
  }
})(typeof self !== 'undefined' ? self : this);
