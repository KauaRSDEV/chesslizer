/* Olho: descobre de onde a câmera olha e recorta cada casa em pé, da base ao topo da peça,
   para uma rede pequena dizer o que está ali. Funciona com o celular reto ou inclinado. */
(function (root) {
  const PW = 40;
  const PH = 56;
  const NC = 13;
  const KINDS = ['', 'P', 'N', 'B', 'R', 'Q', 'K', 'p', 'n', 'b', 'r', 'q', 'k'];

  /* Câmera a partir dos 4 cantos (a8, h8, h1, a1). Mundo: x = coluna 0..8, y = fileira de cima para baixo 0..8, z = altura em casas */
  function pose(c, w, h) {
    const V = root.Vision || require('./vision.js');
    const H = V.homography(c.map(p => ({ x: p.x - w / 2, y: p.y - h / 2 })));
    const a = [H[0] / 8, H[3] / 8, H[6] / 8];
    const b = [H[1] / 8, H[4] / 8, H[7] / 8];
    const t = [H[2], H[5], 1];
    let best = null;
    for (let k = 0; k <= 60; k++) {
      // distância focal que deixa as casas quadradas, sem fugir do que celulares usam
      const f = Math.max(w, h) * 0.55 * Math.pow(1.5 / 0.55, k / 60);
      const n = v => [v[0] / f, v[1] / f, v[2]];
      const A = n(a);
      const B = n(b);
      const la = Math.hypot(...A);
      const lb = Math.hypot(...B);
      const dot = (A[0] * B[0] + A[1] * B[1] + A[2] * B[2]) / (la * lb);
      const r = Math.log(la / lb);
      const pr = Math.log(f / ((Math.max(w, h) * 0.85))) / 0.2;
      const e = (dot * dot + r * r) / 0.0004 + pr * pr;
      if (!best || e < best.e) best = { e, f, A, B, la, lb };
    }
    const { f, A, B, la, lb } = best;
    const s = 2 / (la + lb);
    const r1 = A.map(x => x / la);
    const r2 = B.map(x => x / lb);
    const T = [t[0] / f * s, t[1] / f * s, s];
    // para cima do tabuleiro
    let r3 = [r1[1] * r2[2] - r1[2] * r2[1], r1[2] * r2[0] - r1[0] * r2[2], r1[0] * r2[1] - r1[1] * r2[0]];
    const l3 = Math.hypot(...r3);
    r3 = r3.map(x => -x / l3);
    const R1 = r1.map(x => x);

    const P = (x, y, z) => {
      const X = R1[0] * x + r2[0] * y + r3[0] * z + T[0];
      const Y = R1[1] * x + r2[1] * y + r3[1] * z + T[1];
      const Z = R1[2] * x + r2[2] * y + r3[2] * z + T[2];
      return [X / Z * f + w / 2, Y / Z * f + h / 2];
    };

    P.f = f;
    P.tilt = Math.acos(Math.min(1, Math.abs(r3[2]))) * 57.3;
    return P;
  }

  /* 64 recortes PW x PH x 5 (r, g, b, casa clara, quanto a peça tomba na imagem), já na ordem da rede */
  function patches(img, corners, only) {
    const { data, width: w, height: h } = img;
    const P = pose(corners, w, h);
    const N = PW * PH;
    const list = only || [...Array(64).keys()];
    const out = new Float32Array(list.length * N * 5);
    const lean = [];
    list.forEach((s, k) => {
      const x = s % 8 + 0.5;
      const y = (s >> 3) + 0.5;
      const b = P(x, y, 0);
      const t = P(x, y, 1);
      let ux = t[0] - b[0];
      let uy = t[1] - b[1];
      const L = Math.hypot(ux, uy) || 1e-6;
      ux /= L;
      uy /= L;
      const gx = P(x + 0.5, y, 0);
      const gX = P(x - 0.5, y, 0);
      const gy = P(x, y + 0.5, 0);
      const gY = P(x, y - 0.5, 0);
      const e = [gx[0] - gX[0], gx[1] - gX[1]];
      const g = [gy[0] - gY[0], gy[1] - gY[1]];
      const pr = -uy;
      const qr = ux;
      const S = Math.hypot(e[0] * pr + e[1] * qr, g[0] * pr + g[1] * qr);
      const ln = L / S;
      const wd = 1.1 + 0.6 * Math.min(1, ln / 0.6);
      const st = wd * S / PW;
      const li = ((s >> 3) + s % 8) % 2 === 0 ? 1 : 0;
      lean.push(ln);
      for (let j = 0; j < PH; j++) {
        for (let i = 0; i < PW; i++) {
          let R = 0, G = 0, Bb = 0;
          for (let v = 0; v < 2; v++) {
            for (let u = 0; u < 2; u++) {
              const a = (i + 0.25 + u * 0.5 - PW / 2) * st;
              const d = 0.976 * wd * S - (j + 0.25 + v * 0.5) * st;
              let X = b[0] + pr * a + ux * d - 0.5;
              let Y = b[1] + qr * a + uy * d - 0.5;
              X = X < 0 ? 0 : X > w - 1.01 ? w - 1.01 : X;
              Y = Y < 0 ? 0 : Y > h - 1.01 ? h - 1.01 : Y;
              const x0 = X | 0;
              const y0 = Y | 0;
              const fx = X - x0;
              const fy = Y - y0;
              const o = (y0 * w + x0) * 4;
              const q = o + w * 4;
              const A = (1 - fx) * (1 - fy);
              const B = fx * (1 - fy);
              const C = (1 - fx) * fy;
              const D = fx * fy;
              R += data[o] * A + data[o + 4] * B + data[q] * C + data[q + 4] * D;
              G += data[o + 1] * A + data[o + 5] * B + data[q + 1] * C + data[q + 5] * D;
              Bb += data[o + 2] * A + data[o + 6] * B + data[q + 2] * C + data[q + 6] * D;
            }
          }
          const n = (k * N + j * PW + i) * 5;
          out[n] = R / 4;
          out[n + 1] = G / 4;
          out[n + 2] = Bb / 4;
          out[n + 3] = li;
          out[n + 4] = ln;
        }
      }
    });
    // luz: iguala o brilho e a cor pela média do tabuleiro inteiro
    if (!only || only.length > 20) {
      const m = [0, 0, 0];
      let sd = 0, n = 0;
      for (let i = 0; i < out.length; i += 35) {
        for (let c = 0; c < 3; c++) m[c] += out[i + c];
        n++;
      }
      for (let c = 0; c < 3; c++) m[c] /= n;
      const g = (m[0] + m[1] + m[2]) / 3;
      for (let i = 0; i < out.length; i += 35) sd += (((out[i] + out[i + 1] + out[i + 2]) / 3) - g) ** 2;
      sd = Math.sqrt(sd / n) + 4;
      patches.norm = { m, sd };
    }
    const { m, sd } = patches.norm;
    const g = (m[0] + m[1] + m[2]) / 3;
    for (let i = 0; i < out.length; i += 5) {
      for (let c = 0; c < 3; c++) out[i + c] = (out[i + c] * g / m[c] - g) / sd;
    }
    return { x: out, lean, pose: P };
  }

  /* ---------- o que a rede respondeu vira posição ---------- */
  const at = c => (c ? KINDS.indexOf(c) : 0);
  const low = s => s < 8 || s > 55;
  const EPS = 1e-5;
  const XTRA = 4;

  // compara com uma posição esperada: "bad" é certeza de que está diferente, "soft" é dúvida
  // só existe um rei de cada lado: se o leitor vê dois, o outro volta para a segunda opção (quase sempre a
  // dama)
  function kings(P, place) {
    const Q = Float32Array.from(P);

    const g = (s, K) => {
      let m = 0;
      for (let k = 0; k < NC; k++) {
        if (k !== 6 && k !== 12 && P[s * NC + k] > m) m = P[s * NC + k];
      }
      return Math.log(P[s * NC + K] + EPS) - Math.log(m + EPS);
    };

    const best = (K, not) => {
      let b = -1;
      for (let s = 0; s < 64; s++) {
        if (s !== not && (b < 0 || g(s, K) > g(b, K))) b = s;
      }
      if (place) {
        const e = place.indexOf(KINDS[K]);
        if (e >= 0 && e !== not && g(e, K) > Math.max(-3, g(b, K) - 5)) b = e;
      }
      return b;
    };

    let w = best(6, -1);
    let k = best(12, -1);
    if (w === k) {
      if (g(w, 6) >= g(k, 12)) {
        k = best(12, w);
      } else {
        w = best(6, k);
      }
    }
    for (let s = 0; s < 64; s++) {
      if (s !== w) Q[s * NC + 6] = 0;
      if (s !== k) Q[s * NC + 12] = 0;
    }
    for (let s = 0; s < 64; s++) {
      let t = 0;
      for (let k = 0; k < NC; k++) t += Q[s * NC + k];
      if (t > 0) {
        for (let k = 0; k < NC; k++) Q[s * NC + k] /= t;
      }
    }
    return Q;
  }

  function match(P, place) {
    P = kings(P, place);
    const bad = [];
    const soft = [];
    const see = {};
    const conf = {};
    let v = 0;
    for (let s = 0; s < 64; s++) {
      const e = at(place[s]);
      let b = 0;
      for (let k = 1; k < NC; k++) {
        if (P[s * NC + k] > P[s * NC + b]) b = k;
      }
      const pe = P[s * NC + e];
      v += Math.log(pe + EPS);
      if (b === e) {
        if (pe < 0.5) soft.push(s);
        continue;
      }
      if (P[s * NC + b] > 0.8 && pe < 0.1) {
        bad.push(s);
        see[s] = KINDS[b];
        conf[s] = P[s * NC + b];
      } else {
        soft.push(s);
      }
    }
    return { bad, soft, see, conf, v };
  }

  // posição livre: a melhor leitura que respeita as regras (um rei de cada cor, peão fora da primeira e da
  // última fileira, contagens possíveis)
  function decode(P) {
    P = kings(P);
    const L = (s, k) => (low(s) && (k === 1 || k === 7) ? -30 : Math.log(P[s * NC + k] + EPS));
    const pl = new Array(64);

    const top = (s, not) => {
      let b = -1;
      for (let k = 0; k < NC; k++) {
        if (!not.includes(k) && (b < 0 || L(s, k) > L(s, b))) b = k;
      }
      return b;
    };

    for (const K of [6, 12]) {
      let b = -1, g = -1e9;
      for (let s = 0; s < 64; s++) {
        if (pl[s] === undefined) {
          const d = L(s, K) - L(s, top(s, [6, 12]));
          if (d > g) {
            g = d;
            b = s;
          }
        }
      }
      pl[b] = K;
    }
    for (let s = 0; s < 64; s++) {
      if (pl[s] === undefined) pl[s] = top(s, [6, 12]);
    }

    const cut = (k, max, not) => {
      for (;;) {
        const l = pl.map((x, s) => [x, s]).filter(([x]) => x === k);
        if (l.length <= max) return;
        let b = null;
        for (const [, s] of l) {
          const a = top(s, [6, 12, k, ...not]);
          const d = L(s, k) - L(s, a);
          if (!b || d < b.d) b = { s, a, d };
        }
        pl[b.s] = b.a;
      }
    };

    // terceira torre ou segunda dama só existem com promoção: sem muita certeza, a menos segura volta para a
    // segunda opção
    for (const o of [0, 6]) {
      for (const [k, n] of [[5, 1], [4, 2], [3, 2], [2, 2]]) {
        for (let z = 0; z < 4; z++) {
          const l = [];
          for (let s = 0; s < 64; s++) {
            if (pl[s] === o + k) l.push(s);
          }
          if (l.length <= n) break;
          const full = [2, 3, 4, 5].filter(
            q => pl.filter(x => x === o + q).length >= (q === 5 ? 1 : 2)
          ).map(q => o + q);
          let b = null;
          for (const s of l) {
            const a = top(s, [6, 12, ...full]);
            const d = L(s, o + k) - L(s, a);
            if (!b || d < b.d) b = { s, a, d };
          }
          if (b.d > XTRA) break;
          pl[b.s] = b.a;
        }
      }
    }
    for (const o of [0, 6]) {
      cut(o + 1, 8, []);
      cut(o + 5, 9, [o + 1]);
      for (const k of [2, 3, 4]) cut(o + k, 10, [o + 1]);
    }
    const doubt = [];
    for (let s = 0; s < 64; s++) {
      if (P[s * NC + pl[s]] < 0.75) doubt.push(s);
    }
    return { place: pl.map(k => KINDS[k]), doubt };
  }

  const N = { p: 'peão', n: 'cavalo', b: 'bispo', r: 'torre', q: 'dama', k: 'rei' };

  const name = c => {
    if (!c) return 'a casa vazia';
    const k = c.toLowerCase();
    const f = k === 'r' || k === 'q';
    const w = c !== k;
    return (f ? 'uma ' : 'um ') + N[k] + (w ? f ? ' branca' : ' branco' : f ? ' preta' : ' preto');
  };

  // tabuleiro visto do outro lado
  const turned = P => {
    const o = new Float32Array(P.length);
    for (let s = 0; s < 64; s++) o.set(P.subarray(s * NC, s * NC + NC), (63 - s) * NC);
    return o;
  };

  // qual lance legal combina com o que a rede vê
  function choose(P, hyps) {
    const r = hyps.map(h => {
      let v = 0, own = 0;
      h.place.forEach((c, s) => {
        const x = Math.log(P[s * NC + at(c)] + EPS);
        v += x;
        own = Math.min(own, x);
      });
      return { h, v, own };
    }).sort((a, b) => b.v - a.v);
    return r[0] && { h: r[0].h, margin: r[0].v - (r[1] ? r[1].v : -99), own: r[0].own };
  }

  /* ---------- memória das peças de quem joga: um ajuste leve sobre a rede, refeito a cada posição confirmada ---------- */
  const NE = 64, KEY = 'chesslizer-olho', VER = 5, CAP = 18;
  let mem = [];
  let W = null;

  function fit(items, steps = 160, lam = 0.1) {
    if (items.length < 20) return null;
    const n = items.length;
    const D = new Float32Array((NE + 1) * NC);
    const V = new Float32Array(D.length);
    const G = new Float32Array(D.length);
    const cnt = new Float32Array(NC);
    for (const t of items) cnt[t.y]++;
    const wt = items.map(t => 1 / Math.sqrt(cnt[t.y]));
    const sw = wt.reduce((a, b) => a + b, 0);
    const z = new Float32Array(NC);
    let nm = 0;
    for (const t of items) {
      for (let i = 0; i < NE; i++) nm += t.e[i] ** 2;
    }
    nm = nm / n + 1;
    const lr = 1.6 / nm;
    for (let it = 0; it < steps; it++) {
      G.fill(0);
      items.forEach((t, j) => {
        let mx = -1e9;
        for (let k = 0; k < NC; k++) {
          let v = t.l[k] + D[NE * NC + k];
          for (let i = 0; i < NE; i++) v += t.e[i] * D[i * NC + k];
          z[k] = v;
          if (v > mx) mx = v;
        }
        let S = 0;
        for (let k = 0; k < NC; k++) S += (z[k] = Math.exp(z[k] - mx));
        for (let k = 0; k < NC; k++) {
          const g = (z[k] / S - (k === t.y ? 1 : 0)) * wt[j] / sw;
          if (Math.abs(g) < 1e-7) continue;
          for (let i = 0; i < NE; i++) {
            if (t.e[i]) G[i * NC + k] += g * t.e[i];
          }
          G[NE * NC + k] += g;
        }
      });
      for (let i = 0; i < D.length; i++) {
        V[i] = V[i] * 0.9 - lr * NC * 0.25 * (G[i] + lam * D[i]);
        D[i] += V[i];
      }
    }
    return D;
  }

  function probs(o, D = W) {
    const P = new Float32Array(64 * NC);
    for (let s = 0; s < 64; s++) {
      let mx = -1e9, S = 0;
      for (let k = 0; k < NC; k++) {
        let v = o.l[s * NC + k];
        if (D) {
          v += D[NE * NC + k];
          for (let i = 0; i < NE; i++) v += o.e[s * NE + i] * D[i * NC + k];
        }
        P[s * NC + k] = v;
        if (v > mx) mx = v;
      }
      for (let k = 0; k < NC; k++) S += (P[s * NC + k] = Math.exp(P[s * NC + k] - mx));
      for (let k = 0; k < NC; k++) P[s * NC + k] /= S;
    }
    return P;
  }

  function add(list, o, place, skip) {
    for (let s = 0; s < 64; s++) {
      if (skip && skip.includes(s)) continue;
      const y = at(place[s]);
      if (!y && s % 3) continue;
      list.push(
        {
          y,
          e: Array.from(o.e.subarray(s * NE, s * NE + NE), x => Math.round(x * 100) / 100),
          l: Array.from(o.l.subarray(s * NC, s * NC + NC), x => Math.round(x * 100) / 100)
        }
      );
    }
    const c = {};
    return list.reverse().filter(t => (c[t.y] = (c[t.y] || 0) + 1) <= CAP).reverse();
  }

  function learn(o, place, skip) {
    if (!o) return;
    mem = add(mem, o, place, skip);
    W = fit(mem);
    try { localStorage.setItem(KEY, JSON.stringify({ v: VER, m: mem })); } catch {}
  }

  /* ---------- rede num worker, para a imagem não travar ---------- */
  const Net = {
    state: 'off',
    w: null,
    n: 0,
    wait: new Map(),
    load() {
      if (this.p) return this.p;
      this.state = 'loading';
      try {
        const s = JSON.parse(localStorage.getItem(KEY));
        if (s && s.v === VER) {
          mem = s.m;
          W = fit(mem);
        }
      } catch {}
      return this.p = (async () => {
        const get = async u => {
          const r = await fetch(u);
          if (!r.ok) throw Error(u + ' ' + r.status);
          return r.arrayBuffer();
        };

        const [js, mjs, wasm, model, grossa, fina, letra] = await Promise.all([
          'ort.js',
          'ortm.js',
          'ort.wasm',
          'eye.onnx',
          'grossa.onnx',
          'fina.onnx',
          'letra.onnx'
        ].map(get));
        const src = `let s,M={};onmessage=async e=>{const d=e.data;try{if(d.wasm){ort.env.wasm.numThreads=1;ort.env.wasm.wasmBinary=d.wasm;ort.env.wasm.wasmPaths={mjs:d.mjs};for(const k in d.nets)M[k]=await ort.InferenceSession.create(d.nets[k],{executionProviders:['wasm']});s=await ort.InferenceSession.create(d.model,{executionProviders:['wasm']});postMessage({ready:1});}
          else if(d.net){const o=await M[d.net].run({x:new ort.Tensor('float32',d.x,d.dims)});postMessage({id:d.id,e:o.y.data})}
          else{const o=await s.run({x:new ort.Tensor('float32',d.x,[d.x.length/${PW * PH * 5},${PH},${PW},5])});postMessage({id:d.id,e:o.e.data,l:o.l.data})}}catch(x){postMessage({id:d.id,err:String(x&&x.message||x)})}}`;
        this.w = new Worker(URL.createObjectURL(new Blob([js, '\n', src], { type: 'text/javascript' })));
        await new Promise((ok, no) => {
          this.w.onerror = e => no(Error(e.message || 'worker'));
          this.w.onmessage = e => e.data.ready ? ok() : no(Error(e.data.err));
          this.w.postMessage(
            {
              wasm,
              model,
              nets: { grossa, fina, letra },
              mjs: URL.createObjectURL(new Blob([mjs], { type: 'text/javascript' }))
            },
            [wasm, model, grossa, fina, letra]
          );
        });
        this.w.onmessage = e => {
          const q = this.wait.get(e.data.id);
          if (!q) return;
          this.wait.delete(e.data.id);
          e.data.err ? q.no(Error(e.data.err)) : q.ok({ e: e.data.e, l: e.data.l });
        };
        this.w.onerror = () => {
          this.state = 'dead';
          for (const q of this.wait.values()) q.no(Error('worker'));
          this.wait.clear();
        };
        this.state = 'ready';
      })().catch(e => {
        this.state = 'dead';
        this.why = String(e.message || e);
        console.warn('Leitor de peças indisponível: ' + this.why);
      });
    },
    async net(net, x, dims) {
      await this.load();
      if (this.state !== 'ready') throw Error('sem rede');
      const id = ++this.n;
      return (await new Promise((ok, no) => {
          this.wait.set(id, { ok, no });
          this.w.postMessage({ id, net, x, dims }, [x.buffer]);
        })).e;
    }, // redes que acham a grade
    async read(img, corners) {
      // devolve { P, o }: probabilidade de cada peça em cada casa e o material para aprender
      await this.load();
      if (this.state !== 'ready') return null;
      const { x, pose } = patches(img, corners);
      const id = ++this.n;
      const o = await new Promise((ok, no) => {
        this.wait.set(id, { ok, no });
        this.w.postMessage({ id, x }, [x.buffer]);
      });
      return { P: probs(o), o, tilt: pose.tilt };
    }
  };
  // leitura caprichada para posição livre: três olhares com a grade um tico deslocada; a média corrige casa que
  // ficou no limite
  const JIT = [[0, 0, 1], [0.05, -0.04, 1.012], [-0.05, 0.04, 0.988]];

  const nudge = (c, [dx, dy, k]) => {
    const S = Math.hypot(c[0].x - c[1].x, c[0].y - c[1].y) / 8;
    const X = c.reduce((a, p) => a + p.x, 0) / 4;
    const Y = c.reduce((a, p) => a + p.y, 0) / 4;
    return c.map(p => ({ x: X + (p.x - X) * k + dx * S, y: Y + (p.y - Y) * k + dy * S }));
  };

  async function careful(img, corners, read = (i, c) => Net.read(i, c)) {
    const l = [];
    for (const j of JIT) {
      const r = await read(img, nudge(corners, j));
      if (!r) return null;
      l.push(r);
    }
    const P = new Float32Array(64 * NC);
    for (let s = 0; s < 64; s++) {
      let S = 0;
      for (let k = 0; k < NC; k++) {
        S += (P[s * NC + k] = Math.exp(
          l.reduce((a, r) => a + Math.log(r.P[s * NC + k] + EPS), 0) / l.length
        ));
      }
      for (let k = 0; k < NC; k++) P[s * NC + k] /= S;
    }
    return { P, o: l[0].o, tilt: l[0].tilt };
  }

  // celular deitado: uma peça tapa a casa de trás, e só a cor não basta para saber onde ela está
  const steep = (c, w, h) => {
    const k = c.map(p => Math.round(p.x) + ',' + Math.round(p.y)).join();
    if (steep.k !== k) {
      steep.k = k;
      steep.v = pose(c, w, h).tilt > 24;
    }
    return steep.v;
  };

  // o lance que as cores acharam, conferido (ou trocado) pelo que o leitor vê
  function agree(P, hyps, moves) {
    const c = choose(P, hyps);
    return c && c.h.kind === 'move' && c.h.moves[0] !== moves[0] && c.margin > 3 && c.own > -3
      ? c.h.moves
      : moves;
  }

  // a posição é conhecida: entre a grade achada, as vizinhas e os quatro lados, fica a que melhor combina com
  // as peças
  async function grid(img, c0, place, V, read = (i, c) => Net.read(i, c)) {
    const rot = (c, r) => [0, 1, 2, 3].map(i => c[(i + r) % 4]);

    const hits = P => {
      let n = 0;
      for (let s = 0; s < 64; s++) {
        let b = 0;
        for (let k = 1; k < NC; k++) {
          if (P[s * NC + k] > P[s * NC + b]) b = k;
        }
        if (KINDS[b] === place[s]) n++;
      }
      return n;
    };

    const test = async (c, rs) => {
      let b = null;
      for (const r of rs) {
        const o = await read(img, rot(c, r));
        if (!o) return null;
        for (const [P, t] of [[o.P, 0], [turned(o.P), 2]]) {
          const v = match(P, place).v;
          if (!b || v > b.v) b = { v, ok: hits(P), r: (r + t) % 4, corners: rot(c, (r + t) % 4) };
        }
      }
      return b;
    };

    let best = await test(c0, [0, 1]);
    if (!best) return null;
    const done = best.ok >= 60;
    const l = done ? [] : V.near(img, c0).slice(1).sort((a, b) => b.v - a.v).slice(0, 14);
    for (const x of l) {
      const r = await test(x.corners, [0, 1]);
      if (r && r.v > best.v) best = r;
      if (best.ok >= 60) break;
    }
    for (const [dx, dy, k] of [
      [0.08, 0, 1],
      [-0.08, 0, 1],
      [0, 0.08, 1],
      [0, -0.08, 1],
      [0, 0, 1.02],
      [0, 0, 0.98]
    ]) {
      const c = nudge(best.corners, [dx, dy, k]);
      const o = await read(img, c);
      const v = o ? match(o.P, place).v : -1e9;
      if (v > best.v) best = { v, ok: hits(o.P), corners: c };
    }
    // canto por canto
    const S = Math.hypot(best.corners[0].x - best.corners[1].x, best.corners[0].y - best.corners[1].y) / 8;
    if (best.ok >= 54) {
      for (let i = 0; i < 4; i++) {
        for (const [dx, dy] of [[0.16, 0], [-0.16, 0], [0, 0.16], [0, -0.16]]) {
          const c = best.corners.map((p, k) => k === i ? { x: p.x + dx * S, y: p.y + dy * S } : p);
          const o = await read(img, c);
          const v = o ? match(o.P, place).v : -1e9;
          if (v > best.v) best = { v, ok: hits(o.P), corners: c };
        }
      }
    }
    return best;
  }

  const api = {
    kings,
    grid,
    steep,
    agree,
    careful,
    name,
    pose,
    patches,
    PW,
    PH,
    NC,
    KINDS,
    match,
    decode,
    choose,
    turned,
    fit,
    probs,
    add,
    learn,
    load: () => Net.load(),
    net: (n, x, d) => Net.net(n, x, d),
    read: (i, c) => Net.read(i, c),
    get ready() { return Net.state === 'ready'; },
    get state() { return Net.state; },
    get size() { return mem.length; }
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.Eye = api;
  }
})(typeof self !== 'undefined' ? self : this);
