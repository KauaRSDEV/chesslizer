const fs = require('fs');
const ort = require('onnxruntime-web');
const V = require('../src/vision.js');
const E = require('../src/eye.js');
ort.env.wasm.numThreads = 1;
(async () => {
  const s = await ort.InferenceSession.create(
    fs.readFileSync('olho/eye.onnx'),
    { executionProviders: ['wasm'] }
  );

  const rd = async (img, c) => {
    const { x } = E.patches(img, c);
    const o = await s.run({ x: new ort.Tensor('float32', x, [64, 56, 40, 5]) });
    return { P: E.probs({ e: o.e.data, l: o.l.data }, null) };
  };

  const img = { data: fs.readFileSync('/tmp/f0.rgba'), width: 960, height: 540 };
  const g = V.findBoard(img);
  console.log(g && g.corners.map(p => [p.x | 0, p.y | 0].join()).join(' '));
  const r = await E.grid(img, g.corners, V.placement('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR'), V, rd);
  console.log(r.ok);
  fs.writeFileSync('vid2/c0.json', JSON.stringify(r.corners.map(p => [p.x / .75, p.y / .75])));
})();
