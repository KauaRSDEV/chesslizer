const fs = require('fs');
const ort = require('onnxruntime-web');
const V = require('../src/vision.js');
const E = require(process.argv[2] || '../src/eye.js');
ort.env.wasm.numThreads = 1;
const NET = process.argv[3] || 'olho/eye.onnx';
const valida = pl =>
  pl.filter(x => x === 'K').length === 1 &&
  pl.filter(x => x === 'k').length === 1 &&
  !pl.some((x, i) => /p/i.test(x) && (i < 8 || i > 55));
(async () => {
  const s = await ort.InferenceSession.create(fs.readFileSync(NET), { executionProviders: ['wasm'] });
  const L = JSON.parse(fs.readFileSync('olho/tp/l.json'));
  const G = {};
  for (const q of L) {
    const img = { data: fs.readFileSync(`olho/tp/${q.i}_${q.k}.rgba`), width: 960, height: 720 };
    const t = q.c.map(p => ({ x: p[0] + (Math.random() - .5) * 3, y: p[1] + (Math.random() - .5) * 3 }));
    const { x } = E.patches(img, t);
    const o = await s.run({ x: new ort.Tensor('float32', x, [64, E.PH, E.PW, 5]) });
    (G[q.i] ??= [])[q.k] = { o: { e: o.e.data, l: o.l.data }, pl: V.placement(q.fen), tilt: q.tilt };
  }

  const test = (st, lam, seq) => {
    const T = {};
    let tot = 0, full = 0, n = 0, bad = 0;
    for (const g of Object.values(G)) {
      let mem = [];
      let W = null;
      for (let k = 0; k < 4; k++) {
        if (k && valida(g[k].pl)) {
          const P = E.probs(g[k].o, W);
          const d = E.decode(P);
          const e = d.place.filter((x, i) => x !== g[k].pl[i]).length;
          tot += e;
          full += !e;
          n++;
          (T[g[k].tilt] ??= []).push(e);
          bad += E.match(P, g[k].pl).bad.length;
        }
        if (st && (k === 0 || seq)) {
          mem = E.add(mem, g[k].o, g[k].pl);
          W = E.fit(mem, st, lam);
        }
      }
    }
    return `erros ${tot} em ${n} posições, ${full} perfeitas, falsos avisos ${bad} | ` +
      Object.entries(T).map(([k, v]) => k + '°:' + v.join(',')).join('  ');
  };

  console.log('sem memória      ', test(0));
  for (const [a, b] of [[60, .02], [160, .02], [160, .005], [160, .1], [400, .005]]) {
    console.log('inicial', a, b, test(a, b));
  }
  console.log('vai aprendendo', test(160, .02, 1), '\n', test(160, .005, 1));
})();
