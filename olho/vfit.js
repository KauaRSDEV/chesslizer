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
  let nr = 0;

  const rd = async (img, c) => {
    nr++;
    const { x } = E.patches(img, c);
    const o = await s.run({ x: new ort.Tensor('float32', x, [64, E.PH, E.PW, 5]) });
    return { P: E.probs({ e: o.e.data, l: o.l.data }, null) };
  };

  const L = JSON.parse(fs.readFileSync('vid/g.json')).map(
    q => ({ n: 'v' + q.i, d: `vid/g${q.i}.rgba`, c: q.c, fen: q.fen })
  );
  L.push(
    {
      n: 'FOTO',
      fen: '7r/4pppp/8/8/8/8/PPPPPPPP/RNBQKBNR',
      d: 'foto/real.rgba',
      c: JSON.parse(fs.readFileSync('foto/cantos.json')).map(p => [p[0] * .6, p[1] * .6])
    }
  );
  for (const q of L) {
    const img = { data: fs.readFileSync(q.d), width: 960, height: 540 };
    const t0 = Date.now();
    nr = 0;
    const g = V.findBoard(img);
    const t1 = Date.now();
    const r = await E.grid(img, g.corners, V.placement(q.fen), V, rd);
    const e = r && Math.max(...r.corners.map((p, i) => Math.hypot(p.x - q.c[i][0], p.y - q.c[i][1])));
    console.log(
      q.n,
      'erro',
      e | 0,
      'px; casas certas',
      r && r.ok,
      'leituras',
      nr,
      'ms',
      t1 - t0,
      Date.now() - t1
    );
  }
})();
