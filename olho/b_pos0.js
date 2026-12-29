// posição inteira: quantos quadros limpos o app aceitaria ao conferir, e quantos ele lê certo sozinho. uso:
// b_pos.js <probs> [partes]
const E = require('../site/eye.js');
const V = require('../src/vision.js');
const fs = require('fs');
const T = JSON.parse(fs.readFileSync('olho/b_ok.json'));
const pr = process.argv[2];
if (process.env.KEYS) console.log(Object.keys(E));

function npy(f) {
  const b = fs.readFileSync(f);
  const n = b.readUInt16LE(8);
  const h = b.slice(10, 10 + n).toString();
  const sh = /shape': \(([^)]*)\)/.exec(h)[1].split(',').filter(x => x.trim()).map(Number);
  const t = /descr': '([^']+)'/.exec(h)[1];
  const raw = b.buffer.slice(b.byteOffset + 10 + n, b.byteOffset + b.length);
  let a;
  if (t === '<f4') {
    a = new Float32Array(raw);
  } else if (t === '<f8') {
    a = new Float64Array(raw);
  } else {
    throw t;
  }
  return { a, sh };
}

for (const p of (process.argv[3] || '4,5').split(',')) {
  const { a, sh } = npy(`p${p}/${pr}.npy`);
  let n = 0;
  let ac = 0;
  let ex = 0;
  let wr = {};
  let rec = 0;
  for (const [j, f] of T[p]) {
    const P = Float32Array.from(a.subarray(j * 64 * 13, (j + 1) * 64 * 13));
    const pl = V.placement(f);
    const m = E.match(P, pl);
    const d = E.decode(P);
    n++;
    if (!m.bad.length && m.soft.length < 5) ac++;
    for (const s of m.bad) {
      const k = V.sq(s) + ':' + pl[s] + '>' + m.see[s];
      wr[k] = (wr[k] || 0) + 1;
    }
    if (m.bad.length) rec++;
    if (d.place.every((x, i) => (x || '') === (pl[i] || ''))) ex++;
  }
  console.log(
    `parte ${p}: ${n} quadros | confere e aceita ${(100 * ac / n).toFixed(1)}% | reclama de peça certa ${(100 * rec / n).toFixed(1)}% | lê a posição inteira ${(100 * ex / n).toFixed(1)}%`,
    Object.entries(wr).sort((a, b) => b[1] - a[1]).slice(0, 7).map(x => x.join(' ')).join(', ')
  );
}
