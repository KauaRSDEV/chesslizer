const fs = require('fs');
const { Chess } = require('chess.js');
const V = require('../src/vision.js');
const w = 960;
const h = 540;
const data = new Uint8ClampedArray(fs.readFileSync('foto/real.rgba'));
const img = { data, width: w, height: h };
const r = V.findBoard(img);
console.log(
  'auto',
  r && r.score,
  r && r.corners.map(p => [p.x * 1600 / 960, p.y * 1600 / 960].map(Math.round))
);
// a8,h8,h1,a1 na foto
const g = [[1165, 225], [1393, 765], [196, 760], [395, 130]].map(([x, y]) => ({ x: x * .6, y: y * .6 }));
const q = V.findBoard(img, g);
console.log('com dica', q.score, q.corners.map(p => [p.x / .6, p.y / .6].map(Math.round)));
fs.writeFileSync('foto/c.json', JSON.stringify({ auto: r && r.corners, man: g, ref: q.corners }));
