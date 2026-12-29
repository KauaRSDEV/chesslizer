// lê fotos inteiras com o mesmo código do celular: grade certa ou achada sozinha, com e sem a memória das
// peças
const fs = require('fs');
const ort = require('onnxruntime-web');
const V = require('../src/vision.js');
const E = require('../src/eye.js');
ort.env.wasm.numThreads = 1;
const NC = 13;
const valida = pl =>
  pl.filter(x => x === 'K').length === 1 &&
  pl.filter(x => x === 'k').length === 1 &&
  !pl.some((x, i) => /p/i.test(x) && (i < 8 || i > 55));
(async () => {
  const s = await ort.InferenceSession.create(
    fs.readFileSync('olho/eye.onnx'),
    { executionProviders: ['wasm'] }
  );

  const rd = async (img, c) => {
    const { x } = E.patches(img, c);
    const o = await s.run({ x: new ort.Tensor('float32', x, [64, E.PH, E.PW, 5]) });
    return { e: o.e.data, l: o.l.data };
  };

  const L = JSON.parse(fs.readFileSync('olho/ts/l.json')).map(
    q => ({ ...q, d: `olho/ts/${q.i}.rgba`, w: 960, h: 720 })
  );
  L.push(
    {
      i: 'FOTO',
      tilt: 50,
      own: 1,
      fen: '7r/4pppp/8/8/8/8/PPPPPPPP/RNBQKBNR',
      d: 'foto/real.rgba',
      w: 960,
      h: 540,
      c: JSON.parse(fs.readFileSync('foto/cantos.json')).map(p => [p[0] * .6, p[1] * .6])
    }
  );
  const T = {};
  for (const q of L) {
    const img = { data: fs.readFileSync(q.d), width: q.w, height: q.h };
    const pl = V.placement(q.fen);
    const t = q.c.map(p => ({ x: p[0], y: p[1] }));
    const g = V.findBoard(img);
    let a = null, e = 1e9;
    if (g) {
      for (let k = 0; k < 4; k++) {
        const c = [0, 1, 2, 3].map(i => g.corners[(i + k) % 4]);
        const z = Math.max(...c.map((p, i) => Math.hypot(p.x - t[i].x, p.y - t[i].y)));
        if (z < e) {
          e = z;
          a = c;
        }
      }
    }

    const cf = async c => {
      const z = await E.careful(img, c, async (i, c) => {
        const o = await rd(i, c);
        return { o, P: E.probs(o, null) };
      });
      return z;
    };

    const r = await cf(t);
    const b = a ? await cf(a) : null;

    const err = o => {
      if (!o) return 64;
      const d = E.decode(o.P);
      return d.place.filter((x, i) => x !== pl[i]).length;
    };

    if (q.i !== 'FOTO' && !valida(pl)) continue;
    const er = err(r);
    const eb = err(b);
    const k =
      (q.i === 'FOTO' ? 'foto' : q.own ? 'dele' : 'outro') +
      ' ' +
      (q.tilt < 12 ? '0-8' : q.tilt < 25 ? '15-22' : q.tilt < 40 ? '30-38' : '46-52');
    (T[k] ??= []).push([er, eb]);
    if (q.i === 'FOTO') {
      const d = E.decode(r.P);
      console.log(
        'FOTO erros',
        d.place
          .map((x, i) => x !== pl[i] ? V.sq(i) + ':' + (pl[i] || '-') + '>' + (x || '-') : '')
          .filter(Boolean)
          .join(' '),
        'dúvidas',
        d.doubt.map(V.sq).join(' ')
      );
    }
  }
  for (const k of Object.keys(T).sort()) {
    console.log(
      k,
      'fotos',
      T[k].length,
      '| erros por foto, grade certa:',
      T[k].map(x => x[0]).join(' '),
      '| grade automática:',
      T[k].map(x => x[1]).join(' ')
    );
  }
})();
