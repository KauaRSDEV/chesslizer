const fs = require('fs');
const ort = require('onnxruntime-web');
const V = require('../src/vision.js');
const E = require('../src/eye.js');
ort.env.wasm.numThreads = 1;
(async () => {
  const s = await ort.InferenceSession.create(
    fs.readFileSync(process.argv[2] || 'olho/eye.onnx'),
    { executionProviders: ['wasm'] }
  );

  const rd = async (img, c) => {
    const { x } = E.patches(img, c);
    const o = await s.run({ x: new ort.Tensor('float32', x, [64, E.PH, E.PW, 5]) });
    return E.probs({ e: o.e.data, l: o.l.data }, null);
  };

  const L = JSON.parse(fs.readFileSync('vid/g.json')).map(
    q => ({ n: 'v' + q.i, d: `vid/g${q.i}.rgba`, c: q.c, h: 540 })
  );
  L.push(
    {
      n: 'FOTO',
      d: 'foto/real.rgba',
      h: 540,
      c: JSON.parse(fs.readFileSync('foto/cantos.json')).map(p => [p[0] * .6, p[1] * .6])
    }
  );
  if (process.argv[3]) {
    for (const q of JSON.parse(fs.readFileSync('olho/ts/l.json'))) {
      if (q.tilt > 14) L.push({ n: q.i + ' ' + q.tilt, d: `olho/ts/${q.i}.rgba`, c: q.c, h: 720 });
    }
  }
  let ok = [0, 0, 0];
  let n = 0;
  for (const q of L) {
    n++;
    const img = { data: fs.readFileSync(q.d), width: 960, height: q.h };

    const er = cs => {
      let e = 1e9;
      for (let k = 0; k < 4; k++) {
        e = Math.min(
          e,
          Math.max(
            ...[0, 1, 2, 3].map(i => Math.hypot(cs[(i + k) % 4].x - q.c[i][0], cs[(i + k) % 4].y - q.c[i][1]))
          )
        );
      }
      return e;
    };

    const g = V.findBoard(img);
    const N = V.near(img, g.corners)
      .map((x, i) => ({ ...x, v: x.v || V.tot(img, x.corners) }))
      .sort((a, b) => b.v - a.v)
      .slice(0, 10);
    const R = [];
    for (const x of N) {
      let b = -1e9, bk = 0;
      for (const k of [0, 1]) {
        const c = [0, 1, 2, 3].map(i => x.corners[(i + k) % 4]);
        const z = E.clear(await rd(img, c));
        if (z > b) {
          b = z;
          bk = k;
        }
      }
      R.push({ e: er(x.corners), v: x.v, z: b });
    }
    const S = q.h == 540 ? 40 : 35;
    const p = f => R.slice().sort((a, b) => f(b) - f(a))[0];
    const a = p(x => x.v);
    const z = p(x => x.z);
    const m = p(x => x.z * 40 + x.v);
    [a, z, m].forEach((x, i) => ok[i] += x.e < S);
    if (q.n[0] == 'v' || q.n == 'FOTO' || m.e > S) {
      console.log(
        q.n,
        'só grade',
        a.e | 0,
        '| rede',
        z.e | 0,
        z.z.toFixed(1),
        '| soma',
        m.e | 0,
        '| melhor possível',
        Math.min(...R.map(x => x.e)) | 0,
        'z dele',
        R.slice().sort((x, y) => x.e - y.e)[0].z.toFixed(1)
      );
    }
  }
  console.log(ok, 'de', n);
})();
