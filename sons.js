// junta os sons de art/sons no batida.js: cada um vira amostras de 16 bits, um canal, em base64
const fs = require('fs');
const TAXA = 44100;

/* tira o que fica abaixo de 150 Hz, que alto-falante de celular não toca. O som de derrota do PyChess é quase
   todo grave: sem isto, o volume dele seria medido pelo que ninguém ouve, e ele sairia baixo demais */
function semGrave(x) {
  const w = 2 * Math.PI * 150 / TAXA;
  const c = Math.cos(w);
  for (const q of [0.541, 1.307]) {
    const a = Math.sin(w) / 2 / q;
    const g = (1 + c) / 2;
    let [x1, x2, y1, y2] = [0, 0, 0, 0];
    for (let i = 0; i < x.length; i++) {
      const y = (g * (x[i] - 2 * x1 + x2) + 2 * c * y1 - (1 - a) * y2) / (1 + a);
      [x2, x1, y2, y1] = [x1, x[i], y1, y];
      x[i] = y;
    }
  }
  return x;
}

function amostras(arq) {
  const b = fs.readFileSync(arq);
  let canais = 0;
  for (let i = 12; i + 8 <= b.length;) {
    const nome = b.toString('latin1', i, i + 4);
    const n = b.readUInt32LE(i + 4);
    const de = i + 8;
    if (nome === 'fmt ') {
      canais = b.readUInt16LE(de + 2);
      if (b.readUInt16LE(de) !== 1 || b.readUInt32LE(de + 4) !== TAXA || b.readUInt16LE(de + 14) !== 16) {
        throw Error(arq + ': precisa ser WAV de 16 bits em 44100 Hz');
      }
    }
    if (nome === 'data') {
      const total = Math.floor(Math.min(n, b.length - de) / 2 / canais);
      const bruto = new Float64Array(total);
      for (let k = 0; k < total; k++) {
        let s = 0;
        for (let c = 0; c < canais; c++) s += b.readInt16LE(de + (k * canais + c) * 2);
        bruto[k] = s / canais;
      }
      semGrave(bruto);
      const pico = bruto.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
      const x = Int16Array.from(bruto, v => Math.round(v / pico * 32000));
      // tira o silêncio das pontas, menos 1 ms no começo e 10 ms no fim
      let ini = 0;
      let ate = total;
      while (ini < ate && Math.abs(x[ini]) < 100) ini++;
      while (ate > ini && Math.abs(x[ate - 1]) < 100) ate--;
      return x.slice(Math.max(0, ini - 44), ate + 441);
    }
    i = de + n + n % 2;
  }
  throw Error(arq + ': sem som');
}

function batida() {
  const l = {};
  for (const f of fs.readdirSync('art/sons').filter(f => f.endsWith('.wav')).sort()) {
    l[f.slice(0, -4)] = Buffer.from(amostras('art/sons/' + f).buffer).toString('base64');
  }
  const t = fs.readFileSync('src/batida.js', 'utf8');
  if (!t.includes("'@SONS@'")) throw Error('batida.js sem @SONS@');
  return t.replace("'@SONS@'", () => JSON.stringify(l));
}

module.exports = { batida };
