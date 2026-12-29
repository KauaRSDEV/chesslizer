// roda o leitor sobre um vídeo e compara com os lances reais
const { spawnSync, spawn } = require('child_process');
const fs = require('fs');
const { Chess } = require('chess.js');
const V = require('../src/vision.js');
const name = process.argv[2];
const auto = process.argv[3] !== 'manual';
const meta = JSON.parse(fs.readFileSync(name + '.json'));
const SKIP = +process.env.SKIP || 1;
const GAP = (process.env.GAP || '0-0').split('-').map(Number);
const W = meta.w;
const H = meta.h;
const sz = W * H * 4;
const ff = spawn(
  'ffmpeg',
  ['-loglevel', 'error', '-i', name + '.mp4', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-']
);
let lastBad = '';
let buf = [];
let len = 0;
let n = 0;
const game = new Chess();
const fens = [game.fen()];
const tr = new V.Tracker(Chess);
const notes = [];
let ms = 0;
const sync = () => tr.setPosition(fens[fens.length - 1], fens[fens.length - 2]);

function frame(data) {
  const img = { data, width: W, height: H };
  n++;
  if (n === 5) {
    const real = meta.corners.map(([x, y]) => ({ x, y }));
    let c = real;
    if (auto) {
      const t = Date.now();
      const r = V.findBoard(img);
      if (!r) {
        console.log(name, 'tabuleiro NÃO encontrado');
        process.exit();
      }
      c = V.orient(img, r.corners);
      const err = Math.max(...c.map((p, i) => Math.hypot(p.x - real[i].x, p.y - real[i].y)));
      console.log(
        name,
        `cantos: score ${r.score.toFixed(0)}, erro máx ${err.toFixed(1)}px, ${Date.now() - t}ms`
      );
    }
    tr.corners = c;
    const q = tr.calibrate(img, fens[0]);
    console.log(
      '  calibração: casas duvidosas',
      q.bad.join(' ') || 'nenhuma',
      q.swapped ? 'PARIDADE TROCADA' : ''
    );
    return;
  }
  if (n < 5 || n % SKIP || (n > GAP[0] && n < GAP[1])) return;
  const t0 = Date.now();
  const e = tr.update(img, n * 100);
  ms += Date.now() - t0;
  if (e.guessed) notes.push(`f${n} recuperou ${e.moves}`);
  if (e.type === 'move') {
    for (const u of e.moves) {
      game.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      fens.push(game.fen());
    }
    sync();
    tr.accept();
  } else if (e.type === 'back' || e.type === 'replace') {
    notes.push(`f${n} ${e.type} ${game.history().pop()}→${e.moves}`);
    game.undo();
    fens.pop();
    for (const u of e.moves) {
      game.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
      fens.push(game.fen());
    }
    sync();
    tr.accept();
  }
  {
    const k = game.history().length;
    const L = meta.log[k];
    const f = L && L.frame + 9;
    if (L && n === f && process.env.DBG) {
      const g = new Chess(game.fen());
      let m;
      try { m = g.move(L.san); } catch {}
      if (m && (!tr.dbgk || tr.dbgk < 3)) {
        tr.dbgk = (tr.dbgk || 0) + 1;
        const r = tr.score(tr.last, tr.hypotheses());
        const x = tr.score(tr.last, tr.hypotheses().filter(h => h.san === m.san && h.kind === 'move'));
        console.log(
          '   DBG',
          n,
          L.san,
          e.type,
          'still',
          tr.still,
          'best',
          r.best.san,
          r.best.kind,
          'mg',
          r.margin.toFixed(1),
          'own',
          r.own.toFixed(1),
          'bad',
          r.bad.join(','),
          '| real own',
          x.own.toFixed(1),
          'bad',
          x.bad.join(','),
          'soft',
          x.soft.join(','),
          'alien',
          x.alien
        );
        for (const q of [m.from, m.to, ...x.bad]) {
          const s = (8 - q[1]) * 8 + 'abcdefgh'.indexOf(q[0]);
          console.log(
            '      ',
            q,
            'P',
            tr.model.probs(tr.last, s).map(v => v.toFixed(2)).join('/'),
            'f',
            [...tr.last.feats.subarray(s * 5, s * 5 + 5)].map(v => v.toFixed(0)).join(' '),
            tr.model.stats[+(((8 - q[1]) + 'abcdefgh'.indexOf(q[0])) % 2 === 0)].map(
              c => c && c.m.map((v, i) => v.toFixed(0) + '±' + c.sd[i].toFixed(0)).join(' ')
            ).join(' | ')
          );
        }
      }
    }
  }
  if (
    e.type === 'ask' ||
    e.type === 'lost' ||
    (e.type === 'illegal' && lastBad !== e.from + e.to && (lastBad = e.from + e.to))
  ) {
    notes.push(`f${n} ${e.type} ${e.from || ''}${e.to || ''} ${e.why || ''} bad=${e.bad} opts=${(e.options || []).map(o => o.san)}`);
  }
}

ff.stdout.on('data', d => {
  buf.push(d);
  len += d.length;
  if (len >= sz) {
    let b = Buffer.concat(buf);
    while (b.length >= sz) {
      frame(b.subarray(0, sz));
      b = b.subarray(sz);
    }
    buf = [b];
    len = b.length;
  }
});
ff.on('close', () => {
  const real = meta.log.filter(l => l.san).map(l => l.san);
  const got = game.history();
  let i = 0;
  while (i < real.length && got[i] === real[i]) i++;
  console.log(`  ${i}/${real.length} lances certos${i < real.length ? ` | divergiu: real ${real[i]} (f${meta.log[i].frame}), lido ${got[i]}` : ''}${got.length > real.length ? ' EXTRA' : ''} | ${(ms / n).toFixed(0)}ms/quadro`);
  notes.slice(0, 8).forEach(x => console.log('   ', x));
});
