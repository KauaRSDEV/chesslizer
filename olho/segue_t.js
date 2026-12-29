/* Partida gravada -> leitor -> Segue, fora do app. uso: node olho/segue_t.js <arquivo das probabilidades> [partes] [-v] */
const fs = require('fs');
const { Chess } = require('chess.js');
const S = require('../src/segue.js');

const npy = f => {
  const b = fs.readFileSync(f);
  const n = b.readUInt16LE(8);
  const h = b.toString('latin1', 10, 10 + n);
  const sh = /\((.*?)\)/.exec(h)[1].split(',').filter(x => x.trim()).map(Number);
  return { sh, d: new Float32Array(b.buffer, b.byteOffset + 10 + n, sh.reduce((a, x) => a * x, 1)) };
};

const STR = !!process.env.STRICT;
const T = JSON.parse(fs.readFileSync('olho/p_rot.json'));
const nome = process.argv[2];
const partes = (process.argv[3] || '1,2,3').split(',');
const PASSO = +(process.env.PASSO || 1);
const V = process.argv.includes('-v');
const AVISA = !process.argv.includes('-quieto');
for (const p of partes) {
  const a = npy(`p${p}/${nome}.npy`);
  const n = a.sh[0];
  const ini = T[p].fen ? T[p].ini : T[p].ini + ' ' + (p === '1' ? 'b' : p === '2' ? 'w' : 'w') + ' - - 0 1';
  const sg = new S.Segue(Chess);
  const log = [];
  let fen = ini, prev = null, irr = null, dv = 0, last = '';
  sg.strict = STR;
  sg.set(fen);
  let first = true;
  const got = [];
  const fens = [ini];
  let t0 = Date.now();
  let mx = 0;
  for (let i = 0; i < n; i += PASSO) {
    const t = i / 3;
    const P = a.d.subarray(i * 832, i * 832 + 832);
    if (first) {
      log.push(`cron inicial ${sg.begin(P)}`);
      first = false;
    }
    const q = Date.now();
    const e = sg.feed(P, t * 1000);
    mx = Math.max(mx, Date.now() - q);

    const go = u => {
      const f = fens[fens.length - 1];
      let m;
      if (u.endsWith('!')) {
        m = S.force(Chess, f, u.slice(0, 2), u.slice(2, 4));
      } else {
        m = S.legalOf(Chess, f).find(x => x.from + x.to + (x.promotion || '') === u);
      }
      if (!m) throw Error('não deu ' + u + ' em ' + f);
      fens.push(m.after);
      got.push([t, u.replace('!', ''), !!m.irr]);
    };

    if (['move', 'replace', 'back'].includes(e.type)) {
      if (e.type !== 'move') {
        fens.pop();
        got.pop();
      }
      e.moves.forEach(go);
      log.push(`${t.toFixed(1)} ${e.type} ${e.moves}${e.guessed ? ' (de uma vez)' : ''}`);
      sg.set(fens[fens.length - 1], fens[fens.length - 2]);
      irr = null;
    } else if (e.type === 'illegal') {
      const k = e.from + e.to;
      if (last !== k + fens.length) {
        last = k + fens.length;
        log.push(`${t.toFixed(1)} INVÁLIDO ${e.piece} ${k} ${e.why} ${(e.by || []).map(b => b.type + b.s)}${e.was ? ' já estava em xeque' : ''}`);
        if (!AVISA) {
          go(k + '!');
          sg.set(fens[fens.length - 1], fens[fens.length - 2]);
        }
      }
    }
    if (process.env.D && t >= +process.env.D && t < +process.env.D + 9) {
      console.log(
        '   ',
        t.toFixed(1),
        e.type,
        'n' + sg.run.n,
        [...sg.D].map(S.sq).join(),
        'bad',
        sg.bad && sg.bad.to,
        '|',
        (sg.way || []).slice(0, 4).map(q => q.mv.join('_') + ':' + q.g.toFixed(1) + '/' + q.n).join('  ')
      );
    }
    if (e.type === 'doubt' || e.type === 'lost') {
      const k = e.type + fens.length;
      if (last !== k) {
        last = k;
        dv++;
        log.push(`${t.toFixed(1)} DÚVIDA ${e.type} ${e.bad} -> ${(e.options || []).map(o => o.san)}`);
      }
    }
  }
  const w = T[p].m;
  let ok = 0;
  let j = 0;
  let at = [];
  const falta = [];
  for (const [tt, u, san] of w) {
    const k = got.findIndex((g, q) => q >= j && g[1].slice(0, 4) === u.slice(0, 4));
    if (k >= 0 && k - j < 4) {
      ok++;
      at.push(got[k][0] - tt);
      j = k + 1;
    } else {
      falta.push(`${tt}:${san}`);
    }
  }
  at.sort((x, y) => x - y);
  console.log(
    `parte ${p}: ${ok}/${w.length} lances certos, ${got.length} registrados, dúvidas ${dv}, atraso mediano ${at[at.length >> 1].toFixed(1)} s, maior ${at[at.length - 1].toFixed(1)} s, leitura mais lenta ${mx} ms`,
    falta.length ? 'faltou ' + falta.join(' ') : ''
  );
  if (V) console.log('  ' + log.join('\n  '));
}
