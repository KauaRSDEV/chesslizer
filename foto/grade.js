const V = require('/tmp/vt2.js');
const fs = require('fs');
const img = { data: fs.readFileSync('foto/real.rgba'), width: 960, height: 540 };
const t = JSON.parse(fs.readFileSync('foto/cantos.json')).map(p => ({ x: p[0] * .6, y: p[1] * .6 }));
const r = V.findBoard(img);
const G = V.grayBlur(img);
console.log('achada', r.corners.map(q => [q.x | 0, q.y | 0].join()).join(' | '), r.score);
console.log(
  'certa',
  t.map(q => [q.x | 0, q.y | 0].join()).join(' | '),
  V.cornerScore(G, 960, 540, t),
  V.cornerScore(G, 960, 540, t, .12 / 8, 160),
  'x',
  V.cornerScore(G, 960, 540, r.corners),
  V.cornerScore(G, 960, 540, r.corners, .12 / 8, 160)
);
const q = V.findBoard(img, t);
console.log(
  'ajuste fino a partir da certa',
  q.corners.map(q => [q.x | 0, q.y | 0].join()).join(' | '),
  q.score
);
fs.writeFileSync('/tmp/fa.json', JSON.stringify([r.corners, t]));
