const fs = require('fs');
const ort = require('onnxruntime-web');
const V = require('../src/vision.js');
const E = require('../src/eye.js');
const { Chess } = require('chess.js');
ort.env.wasm.numThreads = 1;
(async () => {
  const s = await ort.InferenceSession.create(
    fs.readFileSync('olho/eye.onnx'),
    { executionProviders: ['wasm'] }
  );
  const n = +process.argv[2] || 268;
  const buf = fs.readFileSync('/tmp/vv2.rgba');
  const Z = 960 * 540 * 4;
  const tr = new V.Tracker(Chess);
  let fen = new Chess().fen();
  let hist = [];
  let key = '';
  let cnt = 0;
  tr.setPosition(fen, null);
  const c = JSON.parse(process.argv[3]);
  for (let i = 8; i < n; i += 2) {
    const img = { data: buf.subarray(i * Z, (i + 1) * Z), width: 960, height: 540 };
    const { x } = E.patches(img, c);
    const o = await s.run({ x: new ort.Tensor('float32', x, [64, 56, 40, 5]) });
    const P = E.probs({ e: o.e.data, l: o.l.data }, null);
    const r = E.follow(P, tr);
    const k = r ? r.kind + (r.moves || '') : '';
    if (k && k === key) {
      cnt++;
    } else {
      key = k;
      cnt = k ? 1 : 0;
    }
    if (process.env.D) {
      const m = E.match(P, V.placement(tr.fen));
      console.log(
        (i / 4).toFixed(1),
        k,
        m.bad.map(q => V.sq(q) + (m.see[q] || '-')).join(' '),
        '~',
        m.soft.map(V.sq).join(' ')
      );
    }
    if (cnt === 2 && r.kind !== 'same') {
      if (r.kind === 'back') {
        fen = hist.pop();
        tr.setPosition(fen, hist[hist.length - 1]);
        console.log((i / 4).toFixed(1), 'volta');
      } else {
        let g = new Chess(r.kind === 'replace' ? hist.pop() : fen);
        const S = [];
        for (const u of r.moves) {
          hist.push(g.fen());
          S.push(g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san);
        }
        fen = g.fen();
        tr.setPosition(fen, hist[hist.length - 1]);
        console.log((i / 4).toFixed(1), r.kind, S.join(' '));
      }
      key = '';
      cnt = 0;
    }
  }
  console.log(fen);
})();
