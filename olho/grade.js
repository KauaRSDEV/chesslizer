const V = require(
  '/caminho/do/chesslizer/src/vision.js'
);
const fs = require('fs');
const L = JSON.parse(fs.readFileSync(
  '/caminho/do/chesslizer/olho/ts/l.json'
));
let ok = 0;
let out = [];
for (const q of L) {
  const img = {
    data: fs.readFileSync(`/caminho/do/chesslizer/olho/ts/${q.i}.rgba`),
    width: 960,
    height: 720
  };
  const t = Date.now();
  const r = V.findBoard(img);
  const S = Math.hypot(q.c[0][0] - q.c[1][0], q.c[0][1] - q.c[1][1]) / 8;
  let e = 99;
  if (r) {
    for (let k = 0; k < 4; k++) {
      e = Math.min(
        e,
        Math.max(
          ...[0, 1, 2, 3].map(
            i => Math.hypot(r.corners[(i + k) % 4].x - q.c[i][0], r.corners[(i + k) % 4].y - q.c[i][1])
          )
        ) /
        S
      );
    }
  }
  if (e < .2) ok++;
  out.push([
    q.i,
    'inc',
    q.tilt,
    q.own ? 'dele' : 'outro',
    q.fen.length > 40 ? 'cheia' : 'pouca',
    'erro',
    e.toFixed(2),
    Date.now() - t + 'ms'
  ].join(' '));
}
console.log(ok, 'de', L.length);
console.log(out.join('\n'));
