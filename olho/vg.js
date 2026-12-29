const V = require('../src/vision.js');
const fs = require('fs');
const L = JSON.parse(fs.readFileSync('vid/g.json')).map(
  q => ({ n: 'v' + q.i, d: `vid/g${q.i}.rgba`, c: q.c })
);
L.push(
  {
    n: 'FOTO',
    d: 'foto/real.rgba',
    c: JSON.parse(fs.readFileSync('foto/cantos.json')).map(p => [p[0] * .6, p[1] * .6])
  }
);
const S = 68;
for (const q of L) {
  const img = { data: fs.readFileSync(q.d), width: 960, height: 540 };
  const t = Date.now();
  const g = V.findBoard(img);
  let e = 1e9, b;
  if (g) {
    for (let k = 0; k < 4; k++) {
      const c = [0, 1, 2, 3].map(i => g.corners[(i + k) % 4]);
      const z = Math.max(...c.map((p, i) => Math.hypot(p.x - q.c[i][0], p.y - q.c[i][1])));
      if (z < e) {
        e = z;
        b = c;
      }
    }
  }
  const h = V.findBoard(img, q.c.map(p => ({ x: p[0], y: p[1] })));
  const eh = h.corners.map((p, i) => Math.hypot(p.x - q.c[i][0], p.y - q.c[i][1]).toFixed(0)).join();
  const T = V.tot
    ? [V.tot(img, q.c.map(p => ({ x: p[0], y: p[1] }))), V.tot(img, g.corners)].map(x => x | 0).join(' x ')
    : '';
  console.log(
    q.n,
    'erro',
    e.toFixed(0),
    'px por canto',
    b.map((p, i) => Math.hypot(p.x - q.c[i][0], p.y - q.c[i][1]).toFixed(0)).join(),
    '| fino a partir da certa',
    eh,
    T,
    Date.now() - t + 'ms'
  );
}
