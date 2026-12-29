const fs = require('fs');
const ort = require('onnxruntime-web');
const V = require('../src/vision.js');
const E = require('../src/eye.js');
const M = require('../src/malha.js');
ort.env.wasm.numThreads = 1;
(async () => {
  const S = {};
  for (const k of ['eye', 'grossa', 'fina']) {
    S[k] = await ort.InferenceSession.create(
      fs.readFileSync(`olho/${k}.onnx`),
      { executionProviders: ['wasm'] }
    );
  }
  const run = async (n, x, d) => (await S[n].run({ x: new ort.Tensor('float32', x, d) })).y.data;

  const read = async (img, c) => {
    const { x } = E.patches(img, c);
    const o = await S.eye.run({ x: new ort.Tensor('float32', x, [64, 56, 40, 5]) });
    const q = { e: o.e.data, l: o.l.data };
    return { P: E.probs(q, null), o: q };
  };

  const R = {};
  let T = 0;
  for (const q of JSON.parse(fs.readFileSync('olho/tm/l.json'))) {
    const img = { data: fs.readFileSync(`olho/tm/${q.n}.rgba`), width: q.w, height: q.h };
    const t = q.c.map(p => ({ x: p[0], y: p[1] }));
    const t0 = Date.now();
    const r = await M.locate(img, null, run);
    T += Date.now() - t0;
    const e = Math.min(...[0, 1, 2, 3].map(k => M.gap(M.rot(r.corners, k), t)));
    const o = await M.sides(img, r.corners, { read });
    const side = [0, 1, 2, 3].findIndex(k => M.gap(M.rot(o.corners, k), t) < .6);
    const pl = V.placement(q.fen);
    let bad = 0;
    const d = E.decode(o.P).place;
    d.forEach((x, i) => {
      if (x !== pl[i]) bad++;
    });
    const nm = q.nm.startsWith('3d')
      ? (+q.nm.slice(2) < 26 ? '3d até 22°' : +q.nm.slice(2) < 45 ? '3d 30-38°' : '3d 46-52°')
      : q.nm;
    (R[nm] ??= []).push(
      { e, u: r.u, good: r.good, side, sure: o.sure, bad, n: pl.filter(Boolean).length, k: q.k, i: q.n }
    );
  }
  for (const k in R) {
    const a = R[k];
    console.log(
      k,
      a.length,
      '| erro (casas)',
      a.map(x => x.e.toFixed(2)).join(' '),
      '\n    confia',
      a.filter(x => x.good).length,
      'confia e erra >0.3:',
      a.filter(x => x.good && x.e > .3).length,
      'dúvida',
      a.map(x => x.u.toFixed(1)).join(' '),
      '\n    lado errado com certeza:',
      a.filter(x => x.good && x.e < .3 && x.side && x.sure)
        .map(x => x.i + ':' + x.side + ' n' + x.n)
        .join(' ') ||
      '0',
      '| sem certeza:',
      a.filter(x => x.good && !x.sure).map(x => 'n' + x.n).join(' '),
      '| casas lidas erradas',
      a.filter(x => x.e < .3 && !x.side).map(x => x.bad).join(' ')
    );
  }
  console.log('ms por busca', T / Object.values(R).flat().length | 0);
})();
