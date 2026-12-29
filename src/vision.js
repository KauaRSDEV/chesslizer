/* Leitura do tabuleiro pela câmera.
   Ideia central: a posição inicial é conhecida. O programa aprende na hora como são
   casas vazias, peças brancas e peças pretas NESTE tabuleiro, e depois só pergunta:
   "qual lance legal explica o que mudou?" */
(function (root) {
  const S = 48;
  const W = S * 8;
  const B = 6;
  const BS = S / B;
  const NF = 5;
  const sq = i => 'abcdefgh'[i % 8] + (8 - (i >> 3));
  const light = i => ((i >> 3) + (i % 8)) % 2 === 0;

  function placement(fen) {
    const out = [];
    for (const c of fen.split(' ')[0]) {
      if (c === '/') continue;
      if (c >= '1' && c <= '8') {
        for (let k = 0; k < +c; k++) out.push('');
      } else {
        out.push(c);
      }
    }
    return out;
  }

  const cls = p => !p ? 0 : p === p.toUpperCase() ? 1 : 2; // 0 vazia, 1 branca, 2 preta

  // Homografia do quadrado unitário para 4 cantos (a8, h8, h1, a1)
  function homography(c) {
    const [p0, p1, p2, p3] = c;
    const dx1 = p1.x - p2.x;
    const dx2 = p3.x - p2.x;
    const sx = p0.x - p1.x + p2.x - p3.x;
    const dy1 = p1.y - p2.y;
    const dy2 = p3.y - p2.y;
    const sy = p0.y - p1.y + p2.y - p3.y;
    const d = dx1 * dy2 - dx2 * dy1 || 1e-9;
    const g = (sx * dy2 - dx2 * sy) / d;
    const h = (dx1 * sy - sx * dy1) / d;
    return [
      p1.x - p0.x + g * p1.x,
      p3.x - p0.x + h * p3.x,
      p0.x,
      p1.y - p0.y + g * p1.y,
      p3.y - p0.y + h * p3.y,
      p0.y,
      g,
      h
    ];
  }

  function project(H, u, v) {
    const w = H[6] * u + H[7] * v + 1;
    return { x: (H[0] * u + H[1] * v + H[2]) / w, y: (H[3] * u + H[4] * v + H[5]) / w };
  }

  function warp(img, corners) {
    const H = homography(corners);
    const out = new Uint8ClampedArray(W * W * 3);
    const { data, width, height } = img;
    let o = 0;
    for (let y = 0; y < W; y++) {
      const v = (y + 0.5) / W;
      for (let x = 0; x < W; x++, o += 3) {
        const u = (x + 0.5) / W;
        const w = H[6] * u + H[7] * v + 1;
        let px = (H[0] * u + H[1] * v + H[2]) / w - 0.5;
        let py = (H[3] * u + H[4] * v + H[5]) / w - 0.5;
        px = px < 0 ? 0 : px > width - 1.01 ? width - 1.01 : px;
        py = py < 0 ? 0 : py > height - 1.01 ? height - 1.01 : py;
        const x0 = px | 0;
        const y0 = py | 0;
        const fx = px - x0;
        const fy = py - y0;
        const a = (y0 * width + x0) * 4;
        const b = a + width * 4;
        const wa = (1 - fx) * (1 - fy);
        const wb = fx * (1 - fy);
        const wc = (1 - fx) * fy;
        const wd = fx * fy;
        out[o] = data[a] * wa + data[a + 4] * wb + data[b] * wc + data[b + 4] * wd;
        out[o + 1] = data[a + 1] * wa + data[a + 5] * wb + data[b + 1] * wc + data[b + 5] * wd;
        out[o + 2] = data[a + 2] * wa + data[a + 6] * wb + data[b + 2] * wc + data[b + 6] * wd;
      }
    }
    return out;
  }

  // Resume a imagem retificada: blocos médios (para comparar) e características por casa
  function observe(w, refMeans) {
    const blocks = new Float32Array(64 * B * B * 3);
    const means = new Float32Array(64 * 3);
    const lum = new Float32Array(W * W);
    for (let y = 0; y < W; y++) {
      for (let x = 0; x < W; x++) {
        const p = y * W + x;
        const o = p * 3;
        const s = (y / S | 0) * 8 + (x / S | 0);
        const bi = (s * B * B + ((y % S) / BS | 0) * B + ((x % S) / BS | 0)) * 3;
        blocks[bi] += w[o];
        blocks[bi + 1] += w[o + 1];
        blocks[bi + 2] += w[o + 2];
        lum[p] = 0.3 * w[o] + 0.59 * w[o + 1] + 0.11 * w[o + 2];
      }
    }
    for (let i = 0; i < blocks.length; i++) blocks[i] /= BS * BS;
    for (let s = 0; s < 64; s++) {
      for (let b = 0; b < B * B; b++) {
        for (let c = 0; c < 3; c++) means[s * 3 + c] += blocks[(s * B * B + b) * 3 + c] / (B * B);
      }
    }
    // compensa mudança de exposição e de balanço de branco da câmera
    const gain = [1, 1, 1];
    if (refMeans) {
      for (let c = 0; c < 3; c++) {
        const r = [];
        for (let s = 0; s < 64; s++) r.push((refMeans[s * 3 + c] + 4) / (means[s * 3 + c] + 4));
        r.sort((a, b) => a - b);
        gain[c] = Math.min(2.5, Math.max(0.4, (r[31] + r[32]) / 2));
      }
    }
    for (let i = 0; i < blocks.length; i++) blocks[i] *= gain[i % 3];
    for (let i = 0; i < means.length; i++) means[i] *= gain[i % 3];
    const gl = 0.3 * gain[0] + 0.59 * gain[1] + 0.11 * gain[2];
    const feats = new Float32Array(64 * NF);
    const R2 = 14 * 14;
    for (let s = 0; s < 64; s++) {
      const ox = (s % 8) * S;
      const oy = (s >> 3) * S;
      let n = 0, L = 0, L2 = 0, r = 0, g = 0, b = 0, gr = 0, gn = 0;
      for (let y = 7; y < S - 7; y++) {
        for (let x = 7; x < S - 7; x++) {
          const p = (oy + y) * W + ox + x;
          const l = lum[p];
          gr += Math.abs(lum[p + 1] - lum[p - 1]) + Math.abs(lum[p + W] - lum[p - W]);
          gn++;
          const dx = x - 23.5;
          const dy = y - 23.5;
          if (dx * dx + dy * dy > R2) continue;
          n++;
          L += l;
          L2 += l * l;
          r += w[p * 3];
          g += w[p * 3 + 1];
          b += w[p * 3 + 2];
        }
      }
      const m = L / n;
      feats.set(
        [
          m * gl,
          (r * gain[0] - b * gain[2]) / n,
          (r * gain[0] - g * gain[1]) / n,
          Math.sqrt(Math.max(0, L2 / n - m * m)) * gl,
          gr / gn * gl
        ],
        s * NF
      );
    }
    return { blocks, means, feats };
  }

  function blockDiff(a, b, s) {
    // diferença média no miolo da casa
    let d = 0;
    for (let y = 1; y < B - 1; y++) {
      for (let x = 1; x < B - 1; x++) {
        const i = (s * B * B + y * B + x) * 3;
        d += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
      }
    }
    return d / ((B - 2) * (B - 2) * 3);
  }

  const FLOOR = [7, 5, 4, 3, 2];
  const EPS = 0.02;

  class Model {
    constructor() {
      this.samples = [0, 1].map(() => [[], [], []]);
      this.own = new Array(64).fill(null);
    }

    learn(obs, place, skip) {
      for (let s = 0; s < 64; s++) {
        if (skip && skip.has(sq(s))) continue;
        const f = Array.from(obs.feats.subarray(s * NF, s * NF + NF));
        const c = cls(place[s]);
        const bag = this.samples[+light(s)][c];
        bag.push(f);
        if (bag.length > 90) bag.shift();
        if (!c) this.own[s] = this.own[s] ? this.own[s].map((v, k) => v * 0.7 + f[k] * 0.3) : f;
      }
      this.stats = this.samples.map(byClass => byClass.map(bag => {
          if (!bag.length) return null;
          const m = new Array(NF).fill(0);
          const v = new Array(NF).fill(0);
          for (const f of bag) f.forEach((x, k) => m[k] += x / bag.length);
          for (const f of bag) f.forEach((x, k) => v[k] += (x - m[k]) ** 2 / bag.length);
          return { m, sd: v.map((x, k) => Math.sqrt(x + FLOOR[k] ** 2)) };
        }));
    }

    probs(obs, s) {
      const st = this.stats[+light(s)];
      const lp = [];
      let fit = 99;
      for (let c = 0; c < 3; c++) {
        // peça que só apareceu na outra cor de casa vale para as duas
        const q = st[c] || (c ? this.stats[1 - light(s)][c] : null);
        if (!q) {
          lp.push(-6);
          continue;
        }

        const score = (m, sd) => {
          let z = 0;
          for (let k = 0; k < NF; k++) {
            z += Math.min(16, ((obs.feats[s * NF + k] - m[k]) / sd[k]) ** 2) / 3 + Math.log(sd[k]) * 0.5;
          }
          return -z;
        };

        let v = score(q.m, q.sd);
        if (c === 0 && this.own[s]) v = Math.max(v, score(this.own[s], q.sd));
        for (const m of c === 0 && this.own[s] ? [q.m, this.own[s]] : [q.m]) {
          let z = 0;
          for (let k = 0; k < 3; k++) z += Math.min(40, ((obs.feats[s * NF + k] - m[k]) / q.sd[k]) ** 2);
          fit = Math.min(fit, z / 3);
        }
        lp.push(v);
      }
      const mx = Math.max(...lp);
      const e = lp.map(x => Math.exp(x - mx));
      const t = e[0] + e[1] + e[2];
      const out = e.map(x => x / t * (1 - 3 * EPS) + EPS);
      out.fit = fit;
      return out;
    }
  }

  // Acha os 4 cantos maximizando a resposta de "quina de xadrez" nas 49 interseções internas
  function cornerScore(L, w, h, c, d = 0.18 / 8, cap = 70) {
    const H = homography(c);
    let t = 0, out = 0;

    const at = (u, v) => {
      const p = project(H, u, v);
      const x = p.x | 0;
      const y = p.y | 0;
      return x < 0 || y < 0 || x >= w || y >= h ? NaN : L[y * w + x];
    };

    for (let i = 0; i < 9; i++) {
      for (let j = 0; j < 9; j++) {
        const u = i / 8;
        const v = j / 8;
        const edge = !(i % 8) || !(j % 8);
        const a = at(u - d, v - d);
        const b = at(u + d, v + d);
        const e = at(u + d, v - d);
        const f = at(u - d, v + d);
        if (a !== a || b !== b || e !== e || f !== f) {
          if (edge) continue;
          return 0;
        }
        const lo = Math.min(a, b) - Math.max(e, f);
        const hi = Math.min(e, f) - Math.max(a, b);
        const r = lo > 0 ? lo : hi > 0 ? -hi : 0;
        const q = Math.max(-cap, Math.min(cap, r)) * ((i + j) % 2 ? -1 : 1);
        // na borda NÃO pode haver quina: senão o tabuleiro continua
        if (edge) {
          out += q;
        } else {
          t += q;
        }
      }
    }
    return Math.abs(t) - Math.abs(out);
  }

  function grayBlur(img) {
    const { data, width: w, height: h } = img;
    const a = new Float32Array(w * h);
    const b = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      a[i] = 0.3 * data[i * 4] + 0.59 * data[i * 4 + 1] + 0.11 * data[i * 4 + 2];
    }
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const p = y * w + x;
        b[p] = (a[p] * 2 + a[p - 1] + a[p + 1] + a[p - w] + a[p + w]) / 6;
      }
    }
    return b;
  }

  function refine(L, w, h, c0, step0, d, cap) {
    let c = c0.map(p => ({ ...p }));
    let best = cornerScore(L, w, h, c, d, cap);
    for (let st = step0; st >= 0.6; st /= 1.7) {
      for (let it = 0; it < 5; it++) {
        let moved = false;

        const tryC = n => {
          const v = cornerScore(L, w, h, n, d, cap);
          if (v > best + 1e-6) {
            best = v;
            c = n;
            moved = true;
            return true;
          }
          return false;
        };

        for (const [dx, dy] of [[st, 0], [-st, 0], [0, st], [0, -st]]) {
          tryC(c.map(p => ({ x: p.x + dx, y: p.y + dy })));
        }
        const cx = c.reduce((a, p) => a + p.x, 0) / 4;
        const cy = c.reduce((a, p) => a + p.y, 0) / 4;
        const size = Math.hypot(c[0].x - c[2].x, c[0].y - c[2].y) / 2 || 1;
        for (const k of [1 + st / size, 1 - st / size]) {
          tryC(c.map(p => ({ x: cx + (p.x - cx) * k, y: cy + (p.y - cy) * k })));
        }
        for (const r of [st / size, -st / size]) {
          tryC(c.map(
            p => ({
              x: cx + (p.x - cx) * Math.cos(r) - (p.y - cy) * Math.sin(r),
              y: cy + (p.x - cx) * Math.sin(r) + (p.y - cy) * Math.cos(r)
            })
          ));
        }
        for (let i = 0; i < 4; i++) {
          for (const [dx, dy] of [[st, 0], [-st, 0], [0, st], [0, -st]]) {
            tryC(c.map((p, k) => k === i ? { x: p.x + dx, y: p.y + dy } : p));
          }
        }
        if (!moved) break;
      }
    }
    return { corners: c, score: best };
  }

  // Encaixe final: várias tentativas perto da melhor, para não parar num encaixe torto
  function polish(L, w, h, c0) {
    let seed = 7;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - 0.5;
    const side = Math.hypot(c0[0].x - c0[1].x, c0[0].y - c0[1].y) / 8;
    let c = c0;
    let best = cornerScore(L, w, h, c0, 0.12 / 8, 160);
    for (let k = 0; k < 36; k++) {
      const j = k % 3 === 0 ? 0.9 : 0.45;
      const r = refine(
        L,
        w,
        h,
        k ? c.map(p => ({ x: p.x + rnd() * side * j, y: p.y + rnd() * side * j })) : c,
        side * 0.25,
        0.12 / 8,
        160
      );
      if (r.score > best) {
        best = r.score;
        c = r.corners;
      }
    }
    return refine(L, w, h, c, 2, 0.07 / 8, 160).corners;
  }

  // As quatro fileiras da borda têm mesmo casas claras e escuras alternadas? Moldura e mesa não têm
  function rim(L, w, h, c) {
    const H = homography(c);

    const at = (u, v) => {
      const p = project(H, u / 8, v / 8);
      const x = p.x | 0;
      const y = p.y | 0;
      return x < 0 || y < 0 || x >= w || y >= h ? NaN : L[y * w + x];
    };

    const S = [];

    const q = (f, r) => {
      const a = [[0.2, 0.2], [0.8, 0.2], [0.2, 0.8], [0.8, 0.8], [0.5, 0.15], [0.5, 0.85]]
        .map(([x, y]) => at(f + x, r + y))
        .filter(x => x === x)
        .sort((x, y) => x - y);
      return a.length ? (a[a.length >> 1] + a[(a.length - 1) >> 1]) / 2 : NaN;
    };

    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) S.push(q(f, r));
    }

    const line = a => {
      let t = 0, n = 0;
      for (let k = 0; k < 7; k++) {
        const x = S[a[k]] - S[a[k + 1]];
        if (x !== x) continue;
        const g = ((a[k] >> 3) + a[k] % 8) % 2 ? -1 : 1;
        t += Math.max(-50, Math.min(50, x * g));
        n++;
      }
      return n > 3 ? t / n : 0;
    };

    const R_ = r => line([0, 1, 2, 3, 4, 5, 6, 7].map(f => r * 8 + f));
    const C_ = f => line([0, 1, 2, 3, 4, 5, 6, 7].map(r => r * 8 + f));
    let mid = 0;
    for (let k = 1; k < 7; k++) mid += R_(k) + C_(k);
    const g = Math.sign(mid) || 1;
    return [R_(0), R_(7), C_(0), C_(7)].map(x => x * g);
  }

  // formas que o tabuleiro toma na imagem: giro, quanto o fundo encolhe e quanto achata (as últimas são de
  // celular bem inclinado)
  const SHAPES = [];
  for (const rot of [0, -0.12, 0.12]) {
    for (const k of [0, 0.16, -0.16]) {
      for (const asp of [1, 0.82]) SHAPES.push([rot, k, asp]);
    }
  }
  for (const rot of [0, -0.14, 0.14]) {
    for (const k of [0.2, -0.2]) {
      for (const asp of [0.7, 0.55]) SHAPES.push([rot, k, asp]);
    }
  }
  const NEAR = [];
  for (let q = 0; q < 81; q++) {
    const n = [q % 3, (q / 3 | 0) % 3, (q / 9 | 0) % 3, q / 27 | 0].map(x => (x - 1) / 8);
    const k = n.filter(Boolean).length;
    if (k && (k < 3 || (k === 4 && (n[0] === n[1]) === (n[2] === n[3])))) NEAR.push(n);
  }

  function findBoard(img, hint) {
    const L = grayBlur(img);
    const w = img.width;
    const h = img.height;
    const m = Math.min(w, h);
    if (hint) {
      const side = Math.hypot(hint[0].x - hint[1].x, hint[0].y - hint[1].y);
      const r = refine(L, w, h, hint, side / 8 * 0.45);
      return { corners: polish(L, w, h, r.corners), score: r.score };
    }
    const seeds = [];
    for (let size = 0.42; size <= 1.02; size += 0.05) {
      for (let ty = 0.25; ty <= 0.76; ty += 0.05) {
        for (let tx = 0.2; tx <= 0.81; tx += 0.05) {
          for (const [rot, k, asp] of SHAPES) {
            const r = size * m / 2;
            const cs = Math.cos(rot);
            const sn = Math.sin(rot);
            const c = [[-1 + k, -asp], [1 - k, -asp], [1 + k, asp], [-1 - k, asp]].map(
              ([x, y]) => ({ x: tx * w + (x * cs - y * sn) * r, y: ty * h + (x * sn + y * cs) * r })
            );
            const v = cornerScore(L, w, h, c);
            if (v > 60) seeds.push({ c, v, r });
          }
        }
      }
    }
    seeds.sort((a, b) => b.v - a.v);
    let best = null;
    const used = [];
    for (const s of seeds) {
      const cx = (s.c[0].x + s.c[2].x) / 2;
      const cy = (s.c[0].y + s.c[2].y) / 2;
      if (used.some(q => Math.hypot(q.cx - cx, q.cy - cy) < 6 && Math.abs(q.r - s.r) < 6)) continue;
      used.push({ cx, cy, r: s.r });
      if (used.length > 80) break;
      const r = refine(L, w, h, s.c, s.r / 4 * 0.45);
      if (!best || r.score > best.score) best = r;
    }
    const tot = r => r.score + 8 * rim(L, w, h, r.corners).reduce((a, b) => a + b, 0);
    if (best) best.v = tot(best);
    if (best) {
      for (let round = 0; round < 4; round++) {
        // confere se não ficou uma casa para o lado
        const H = homography(best.corners);
        let up = null;
        for (const [a, b, e, f] of NEAR) {
          // cada lado da grade pode estar uma casa para fora ou para dentro
          const c = [[a, e], [1 + b, e], [1 + b, 1 + f], [a, 1 + f]].map(([u, v]) => project(H, u, v));
          const r = refine(L, w, h, c, Math.hypot(c[0].x - c[1].x, c[0].y - c[1].y) / 8 * 0.3);
          r.v = tot(r);
          if (r.v > best.v + 5 && (!up || r.v > up.v)) up = r;
        }
        if (!up) break;
        best = up;
      }
    }
    if (!best || best.score < 350) return null;
    return { corners: polish(L, w, h, best.corners), score: best.score };
  }

  // Descobre de que lado estão as brancas: gira os cantos até as fileiras 1 e 2 serem as peças claras
  function orient(img, corners) {
    let best = null;
    for (let r = 0; r < 4; r++) {
      const c = [0, 1, 2, 3].map(i => corners[(i + r) % 4]);
      const o = observe(warp(img, c));
      let detail = 0, bright = 0;
      for (let s = 0; s < 64; s++) {
        const row = s >> 3;
        const d = o.feats[s * NF + 3] + o.feats[s * NF + 4];
        const l = o.feats[s * NF];
        detail += (row < 2 || row > 5) ? d : -d;
        bright += row > 5 ? l : row < 2 ? -l : 0;
      }
      const v = detail + bright;
      if (!best || v > best.v) best = { v, c };
    }
    return best.c;
  }

  class Tracker {
    constructor(Chess) {
      this.Chess = Chess;
      this.corners = null;
      this.reset();
    }

    reset() {
      this.model = new Model();
      this.ref = null;
      this.last = null;
      this.still = 0;
      this.pend = null;
      this.stuck = 0;
      this.fen = null;
      this.prevFen = null;
      this.paused = false;
      this.trust = false;
      this.trustT = 0;
      this.same = false;
    }

    // Começa (ou recomeça) a leitura a partir de uma posição conhecida
    calibrate(img, fen, prevFen) {
      const o = observe(warp(img, this.corners), this.ref && this.ref.means);
      this.setPosition(fen, prevFen);
      this.model.learn(o, placement(fen));
      this.ref = o;
      this.last = o;
      this.still = 0;
      this.t0 = 0;
      this.pend = null;
      this.stuck = 0;
      return this.quality(o, placement(fen));
    }

    quality(o, place) {
      const bad = [];
      for (let s = 0; s < 64; s++) {
        if (this.model.probs(o, s)[cls(place[s])] < 0.6) bad.push(sq(s));
      }
      let lt = 0, dk = 0;
      for (let s = 16; s < 48; s++) {
        if (!place[s]) light(s) ? lt += o.feats[s * NF] : dk += o.feats[s * NF];
      }
      return { bad, swapped: lt < dk };
    }

    setPosition(fen, prevFen) {
      this.fen = fen;
      this.prevFen = prevFen || null;
      this.hyp = null;
      this.wrong = null;
      this.deepT = 0;
      this.pend = null;
      this.stuck = 0;
    }

    hypotheses() {
      if (this.hyp) return this.hyp;

      const mk = (fen, kind, bias) => {
        const seen = new Map();
        for (const m of new this.Chess(fen).moves({ verbose: true })) {
          if (m.promotion && m.promotion !== 'q') continue;
          seen.set(
            m.lan,
            {
              kind,
              moves: [m.from + m.to + (m.promotion || '')],
              san: m.san,
              place: placement(m.after),
              bias
            }
          );
        }
        return [...seen.values()];
      };

      const h = [
        { kind: 'none', moves: [], place: placement(this.fen), bias: 0 },
        ...mk(this.fen, 'move', 0)
      ];
      if (this.prevFen) {
        h.push({ kind: 'back', moves: [], place: placement(this.prevFen), bias: -1.5 });
        const now = placement(this.fen).join('.');
        h.push(...mk(this.prevFen, 'replace', -1).filter(x => x.place.join('.') !== now));
      }
      return this.hyp = h;
    }

    /* Uma peça só saiu do lugar, mas de um jeito que a regra não permite */
    illegal(o, eye) {
      const base = placement(this.fen);
      const l = eye || this.table(o, base);
      const turn = this.fen.split(' ')[1];
      const g = new this.Chess(this.fen);
      const legal = g.moves({ verbose: true });
      const ok = new Set(legal.map(m => m.from + m.to));
      const keep = base.map((p, s) => l(s, p));
      let best = null, second = -1e9;
      const tot = keep.reduce((a, b) => a + b, 0);
      for (const m of legal) {
        const pl = placement(m.after);
        let v = tot;
        for (let s = 0; s < 64; s++) {
          if (pl[s] !== base[s]) v += l(s, pl[s]) - keep[s];
        }
        second = Math.max(second, v);
      }
      for (let a = 0; a < 64; a++) {
        if (base[a]) {
          for (let b = 0; b < 64; b++) {
            if (
              a === b ||
              cls(base[a]) === cls(base[b]) ||
              ok.has(sq(a) + sq(b)) ||
              base[b].toLowerCase() === 'k'
            ) {
              continue;
            }
            const x = l(a, '');
            const y = l(b, base[a]);
            const v = tot + x + y - keep[a] - keep[b];
            if (!best || v > best.v) {
              if (best) second = Math.max(second, best.v);
              best = { a, b, v, own: Math.min(x, y) };
            } else {
              second = Math.max(second, v);
            }
          }
        }
      }
      if (!best || best.own < -2 || best.v - second < 2.5) return null;
      for (let s = 0; s < 64; s++) {
        if (s !== best.a && s !== best.b && keep[s] < -2.2 && l.P[s][cls(base[s])] < 0.6) return null;
      }
      const from = sq(best.a);
      const to = sq(best.b);
      const piece = base[best.a];
      const mine = (piece === piece.toUpperCase()) === (turn === 'w');
      let why = 'move';
      if (!mine) {
        why = 'turn';
      } else {
        // o movimento seria normal, mas deixa o próprio rei em xeque?
        const f = this.fen.split(' ');
        const c = new this.Chess();
        try {
          c.load(this.fen, { skipValidation: true });
          const p = c.get(from);
          const k = p.type === 'k' ? to : 'x';
          const reach = p.type === 'p'
            ? (
              base[best.b]
                ? from[0] !== to[0] &&
                Math.abs(from.charCodeAt(0) - to.charCodeAt(0)) === 1 &&
                +to[1] - from[1] === (p.color === 'w' ? 1 : -1)
                : from[0] === to[0] && ((+to[1] - from[1]) * (p.color === 'w' ? 1 : -1) === 1)
            )
            : c.attackers(to, p.color).includes(from);
          if (reach) {
            c.remove(from);
            c.put(p, to);
            if (
              c.isAttacked(
                k === 'x' ? c.findPiece({ type: 'k', color: p.color })[0] : to,
                p.color === 'w' ? 'b' : 'w'
              )
            ) {
              why = 'check';
            }
          }
        } catch {}
      }
      return { type: 'illegal', from, to, piece, why, bad: [], options: [] };
    }

    /* Perdeu alguns lances (alguém jogou rápido ou tapou a câmera)? Procura a sequência
       curta de lances legais que leva exatamente ao que está no tabuleiro agora. */
    recover(o, plies = 6, width = 30, eye) {
      const base = placement(this.fen);
      const l = eye || this.table(o, base);

      const sum = pl => {
        let v = 0;
        for (let s = 0; s < 64; s++) v += l(s, pl[s]);
        return v;
      };

      let beam = [{ fen: this.fen, moves: [], sans: [] }];
      const all = [];
      for (let d = 1; d <= plies; d++) {
        const next = new Map();
        for (const n of beam) {
          for (const m of new this.Chess(n.fen).moves({ verbose: true })) {
            if (m.promotion && m.promotion !== 'q') continue;
            const place = placement(m.after);
            const key = m.after.split(' ').slice(0, 3).join(' ');
            if (!next.has(key)) {
              next.set(
                key,
                {
                  fen: m.after,
                  moves: [...n.moves, m.lan],
                  sans: [...n.sans, m.san],
                  place,
                  v: sum(place) - d * 0.7,
                  d,
                  ch: place.filter((x, s) => x !== base[s]).length
                }
              );
            }
          }
        }
        beam = [...next.values()].sort((a, b) => b.v - a.v).slice(0, width);
        all.push(...beam.filter(x => x.ch >= x.d).slice(0, 8)); // sem idas e voltas inventadas
        if (d > 1 && all.some(x => x.place.every((p, s) => l(s, p) > -1.2))) break;
      }
      all.sort((a, b) => b.v - a.v);
      const b = all[0];
      if (!b) return null;
      const bk = b.place.join('.');
      const other = all.find(x => x.place.join('.') !== bk);
      const wrong = b.place.filter((p, s) => l(s, p) < -2.4).length;
      return wrong === 0 && (!other || b.v - other.v > 2.5)
        ? { type: 'move', moves: b.moves, margin: 0, guessed: b.moves.length > 1 }
        : null;
    }

    table(o, base) {
      const P = [];
      const C = [];
      for (let s = 0; s < 64; s++) {
        P.push(this.model.probs(o, s));
        const d = blockDiff(o.blocks, this.ref.blocks, s);
        C.push(Math.min(0.98, Math.max(0.02, 1 / (1 + Math.exp(-(d - 6.5) / 1.4)))));
      }
      // a cor da peça pesa mais; "mudou ou não" ajuda a separar capturas da mesma cor
      const l = (s, p) => Math.log(P[s][cls(p)]) + 0.8 * Math.log(p === base[s] ? 1 - C[s] : C[s]);
      l.P = P;
      l.C = C;
      return l;
    }

    score(o, hyps) {
      const base = placement(this.fen);
      const l = this.table(o, base);
      const { P, C } = l;
      const keep = base.map((p, s) => l(s, p));
      const total = keep.reduce((a, b) => a + b, 0);
      const res = hyps.map(h => {
        let v = total + h.bias;
        let own = 0;
        const ch = [];
        for (let s = 0; s < 64; s++) {
          if (h.place[s] !== base[s]) {
            const x = l(s, h.place[s]);
            v += x - keep[s];
            own = Math.min(own, x);
            ch.push(s);
          }
        }
        return { h, v, own, ch };
      }).sort((a, b) => b.v - a.v);
      const b = res[0];
      const bad = [];
      const soft = [];
      let alien = 0;
      // vizinha de uma casa mexida pode mudar só porque uma peça alta aparece por cima dela
      const near = s => b.ch.some(q => Math.abs((q >> 3) - (s >> 3)) <= 1 && Math.abs(q % 8 - s % 8) <= 1);
      for (let s = 0; s < 64; s++) {
        if (P[s].fit > 7 && C[s] > 0.5) alien++; // cor que não é casa nem peça: provavelmente a mão
        // na lição, casa igual à referência conferida não é dúvida
        if (b.ch.includes(s) || keep[s] >= -2.2 || (this.same && C[s] < 0.5)) continue;
        (P[s][cls(base[s])] >= 0.6 ? near(s) ? [] : soft : bad).push(s);
      }
      return {
        best: b.h,
        margin: b.v - (res[1] ? res[1].v : -99),
        own: b.own,
        bad: bad.map(sq),
        soft: soft.map(sq),
        alien,
        top: res.slice(0, 6).map(r => ({ ...r.h, v: r.v }))
      };
    }

    /* Recebe um quadro e devolve o que aconteceu:
       moving | wait | none | move | replace | back | ask | lost */
    update(img, t) {
      const o = observe(warp(img, this.corners), this.ref && this.ref.means);
      const last = this.last;
      this.last = o;
      if (!this.ref || !last) return { type: 'wait' };
      let mv = 0;
      for (let s = 0; s < 64; s++) mv = Math.max(mv, blockDiff(o.blocks, last.blocks, s));
      if (mv > 4) {
        this.still = 0;
        this.t0 = 0;
        this.pend = null;
        this.stuck = 0;
        this.deepT = 0;
        this.wrong = null;
        return { type: 'moving' };
      }
      if (!this.t0) this.t0 = t;
      // "quadros" de 100 ms parados, valha a câmera a taxa que valer
      this.still = 2 + (t - this.t0) / 100;
      if (this.still < 4) return { type: 'wait' };
      if (this.trust) {
        // lance tocado na tela: espera as peças de verdade chegarem lá
        if (!this.trustT) this.trustT = t;
        if (this.score(o, this.hypotheses()).best.kind === 'back' && t - this.trustT < 12000) {
          return { type: 'follow' };
        }
        this.accept(o, 0.5);
        this.trust = false;
        this.trustT = 0;
        return { type: 'none' };
      }
      if (this.paused) return { type: 'paused' };
      let r = this.score(o, this.hypotheses());
      // aceita direto quando tudo combina; casa meio tapada por peça alta exige mais tempo e folga
      const ok = r =>
        !(r.alien >= 2 && this.still < 16) &&
        (
          (r.own > -2.4 && r.margin > 2 && r.bad.length + r.soft.length <= 1) ||
          (
            this.still >= 6 &&
            r.own > -4.6 &&
            r.margin > 3.5 &&
            !r.bad.length &&
            r.soft.length <= (this.still >= 9 ? 4 : 0)
          )
        );
      if (r.best.kind === 'none' && r.bad.length === 0) {
        this.stuck = 0;
        this.pend = null;
        if (r.soft.length) {
          if (this.still > 10 && !r.alien) this.accept(o, 0);
          return { type: 'none' };
        }
        for (let i = 0; i < o.blocks.length; i++) {
          this.ref.blocks[i] += (o.blocks[i] - this.ref.blocks[i]) * 0.04;
        }
        return { type: 'none' };
      }
      if (
        !ok(r) &&
        this.still > (r.bad.length > 2 ? 11 : 17) &&
        r.alien < 2 &&
        (!this.deepT || t - this.deepT > 1500)
      ) {
        this.deepT = t;
        this.wrong = this.illegal(o);
        const g = this.wrong ? null : this.recover(o);
        if (g) {
          this.pend = null;
          this.obs = o;
          return g;
        }
      }
      if (this.wrong && this.still > 12 && !ok(r)) return this.wrong;
      if (r.best.kind !== 'none' && ok(r)) {
        const key = r.best.kind + r.best.moves;
        if (this.pend && this.pend.key === key) {
          this.pend.n = 1 + (t - this.pend.t) / 100;
          // desfazer/trocar o lance anterior exige mais certeza do que um lance novo
          if (this.pend.n >= (r.best.kind === 'move' ? 2 : 4)) {
            this.pend = null;
            this.obs = o;
            return { type: r.best.kind, moves: r.best.moves, margin: r.margin };
          }
        } else {
          this.pend = { key, n: 1, t };
        }
        return { type: 'wait' };
      }
      this.pend = null;
      if (!this.stuck) this.stuck = t;
      const dt = t - this.stuck;
      if (r.bad.length >= 10 && dt > 4000) return { type: 'lost', bad: r.bad };
      if (dt > 2500) {
        const v0 = r.top[0].v;
        const opts = r.top.filter(x => x.kind === 'move' && v0 - x.v < 9).slice(0, 4);
        return { type: 'ask', options: opts, bad: r.bad };
      }
      return { type: 'wait' };
    }

    // Lição: compara o tabuleiro com uma posição pedida, sem depender da anterior
    // O tabuleiro está parado? É o que basta para o leitor de peças olhar
    quiet(img, t) {
      const o = observe(warp(img, this.corners), this.ref && this.ref.means);
      const last = this.last;
      this.last = o;
      if (!last) return 'wait';
      let mv = 0;
      for (let s = 0; s < 64; s++) mv = Math.max(mv, blockDiff(o.blocks, last.blocks, s));
      if (mv > 4) {
        this.t0 = 0;
        return 'moving';
      }
      if (!this.t0) this.t0 = t;
      return t - this.t0 < 300 ? 'wait' : '';
    }

    // Casas claras mais claras que as escuras? Usa só as vazias
    swapped(place) {
      let a = 0, b = 0, n = 0, m = 0;
      for (let s = 0; s < 64; s++) {
        if (!place[s]) light(s) ? (a += this.last.feats[s * NF], n++) : (b += this.last.feats[s * NF], m++);
      }
      return n > 3 && m > 3 && a / n < b / m;
    }

    // Aprende as cores numa posição qualquer que já foi conferida
    first(img, fen, soft) {
      this.last = this.last || observe(warp(img, this.corners));
      this.ref = null;
      this.skip = new Set(soft);
      this.setPosition(fen);
      this.model.learn(this.last, placement(fen), this.skip);
      this.ref = this.last;
      this.place(fen, soft || []);
    }

    look(img, t, fen) {
      const w = this.quiet(img, t);
      const o = this.last;
      if (w) return { type: w };
      // casa vazia tapada pelo topo da peça vizinha não conta como erro: vai em "soft"
      const pl = placement(fen);
      const bad = [];
      const soft = [];
      let weak = false;
      for (let s = 0; s < 64; s++) {
        const p = this.model.probs(o, s);
        const c = cls(pl[s]);
        if (p[c] >= 0.6) continue;
        let near = false, sure = false;
        // peça tapada pela vizinha da outra cor
        if (!c) {
          for (let a = -1; a < 2; a++) {
            for (let b = -1; b < 2; b++) {
              const r = (s >> 3) + a;
              const f = s % 8 + b;
              if ((a || b) && r >= 0 && r < 8 && f >= 0 && f < 8 && cls(pl[r * 8 + f])) {
                near = true;
                if (p.fit > 2.2 || p[cls(pl[r * 8 + f])] > 0.3) sure = true;
              }
            }
          }
        } else {
          for (let a = -1; a < 2; a++) {
            for (let b = -1; b < 2; b++) {
              const r = (s >> 3) + a;
              const f = s % 8 + b;
              const k = r >= 0 && r < 8 && f >= 0 && f < 8 ? cls(pl[r * 8 + f]) : 0;
              if (k && k !== c && p[k] > 0.4) near = true;
            }
          }
        }
        (near ? soft : bad).push(sq(s));
        if (near && !sure) weak = true;
      }
      this.softs = soft;
      return { type: 'look', bad: soft.length > 4 ? bad.concat(soft) : bad, soft, weak };
    }

    place(fen, soft) {
      this.setPosition(fen);
      this.still = 0;
      this.t0 = 0;
      this.trust = false;
      this.paused = false;
      this.same = true;
      this.skip = new Set(soft);
      this.accept(this.last);
      this.skip = null;
    }

    // O app confirmou a posição: vira a nova referência
    accept(o, weight) {
      o = o || this.obs || this.last;
      if (!o) return;
      const g = this.ref;
      this.ref = { blocks: Float32Array.from(o.blocks), means: Float32Array.from(o.means), feats: o.feats };
      if (g && weight !== 0) this.model.learn(o, placement(this.fen), this.skip);
      this.obs = null;
    }
  }

  // casas claras onde deveriam estar? positivo = a8 clara, negativo = tabuleiro lido de lado
  function parity(img, c) {
    const { data, width: w, height: h } = img;
    const H = homography(c);
    const S = [];
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const a = [];
        for (const [x, y] of [
          [0.22, 0.22],
          [0.78, 0.22],
          [0.22, 0.78],
          [0.78, 0.78],
          [0.5, 0.16],
          [0.5, 0.84],
          [0.16, 0.5],
          [0.84, 0.5]
        ]) {
          const p = project(H, (f + x) / 8, (r + y) / 8);
          const X = p.x | 0;
          const Y = p.y | 0;
          if (X >= 0 && Y >= 0 && X < w && Y < h) {
            const o = (Y * w + X) * 4;
            a.push(data[o] * 0.3 + data[o + 1] * 0.59 + data[o + 2] * 0.11);
          }
        }
        a.sort((x, y) => x - y);
        S.push(a.length ? a[a.length >> 1] : NaN);
      }
    }
    let t = 0, n = 0;
    for (let s = 0; s < 64; s++) {
      for (const [k, ok] of [[s + 1, s % 8 < 7], [s + 8, s < 56]]) {
        if (ok) {
          const x = S[s] - S[k];
          if (x === x) {
            t += Math.max(-60, Math.min(60, x)) * (light(s) ? 1 : -1);
            n++;
          }
        }
      }
    }
    return n ? t / n : 0;
  }

  // a grade achada e as vizinhas possíveis, para o leitor de peças escolher
  function near(img, c0) {
    const L = grayBlur(img);
    const w = img.width;
    const h = img.height;
    const H = homography(c0);
    const out = [{ corners: c0, v: 0 }];
    for (const [a, b, e, f] of NEAR) {
      const c = [[a, e], [1 + b, e], [1 + b, 1 + f], [a, 1 + f]].map(([u, v]) => project(H, u, v));
      const S = Math.hypot(c0[0].x - c0[1].x, c0[0].y - c0[1].y) / 8;
      const r = refine(L, w, h, c, S * 0.2);
      if (
        r.score > 300 &&
        !out.some(
          o =>
            Math.max(...o.corners.map((p, i) => Math.hypot(p.x - r.corners[i].x, p.y - r.corners[i].y))) <
            S * 0.4
        )
      ) {
        out.push({ corners: r.corners, v: r.score + 8 * rim(L, w, h, r.corners).reduce((x, y) => x + y, 0) });
      }
    }
    return out;
  }

  function tot(img, c) {
    const L = grayBlur(img);
    const w = img.width;
    const h = img.height;
    return cornerScore(L, w, h, c) + 8 * rim(L, w, h, c).reduce((x, y) => x + y, 0);
  }

  const api = {
    parity,
    near,
    tot,
    Tracker,
    placement,
    homography,
    project,
    warp,
    observe,
    findBoard,
    orient,
    sq,
    cls
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Vision = api;
  }
})(typeof self !== 'undefined' ? self : this);
