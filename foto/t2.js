const fs = require('fs');
const { Chess } = require('chess.js');
const V = require('../src/vision.js');
const img = { data: new Uint8ClampedArray(fs.readFileSync('foto/real.rgba')), width: 960, height: 540 };
const t = new V.Tracker(Chess);
t.corners = JSON.parse(fs.readFileSync('foto/cantos.json')).map(([x, y]) => ({ x: x * .6, y: y * .6 }));
const fen = '7r/4pppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1';
const q = t.calibrate(img, fen);
console.log('aprendendo com a própria foto, erradas:', q.bad.length, q.bad.join(' '));
