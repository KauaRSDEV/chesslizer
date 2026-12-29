const { spawnSync } = require('child_process');
const fs = require('fs');
const V = require('../src/vision.js');
const { Chess } = require('chess.js');
for (const v of process.argv.slice(2)) {
  const m = JSON.parse(fs.readFileSync(v + '.json'));
  for (const t of [0.3, 1, 1.5]) {
    const d = spawnSync(
      'ffmpeg',
      [
        '-loglevel',
        'error',
        '-ss',
        t,
        '-i',
        v + '.mp4',
        '-frames:v',
        1,
        '-f',
        'rawvideo',
        '-pix_fmt',
        'rgba',
        '-'
      ],
      { maxBuffer: 1e8 }
    ).stdout;
    const img = { data: d, width: m.w, height: m.h };
    const r = V.findBoard(img);
    const real = m.corners.map(([x, y]) => ({ x, y }));
    const h = V.findBoard(img, real);
    if (!r) {
      console.log(v, t, 'nada', h.score);
      continue;
    }
    const c = V.orient(img, r.corners);
    console.log(
      v,
      t,
      'score',
      r.score.toFixed(0),
      'na verdade',
      h.score.toFixed(0),
      'erros',
      c.map((p, i) => Math.hypot(p.x - real[i].x, p.y - real[i].y).toFixed(0)).join(' ')
    );
  }
}
