/* Vale a pena voltar às posições decisivas? Compara as notas de cada jeito de gastar o motor com as da análise funda.
   uso: duas.js <ref.jsonl> <lite|full> <medida.jsonl>, os três de funda.js */
const fs = require('fs');
const R = require('../src/review.js');
const { Chess } = require('../node_modules/chess.js');
const [, , fr, modo, fm] = process.argv;
const le = f => fs.readFileSync(f, 'utf8').trim().split('\n').map(l => JSON.parse(l));
const ch = x => x.g + ':' + x.i;
const ref = new Map(le(fr).map(x => [ch(x), x]));
const med = new Map(le(fm).map(x => [ch(x), x]));
const lite = modo === 'lite';
const linhas = s =>
  s.l.filter(Boolean).map(l => (l.cp === undefined ? l : { ...l, cp: R.regua(l.cp, !lite) }));
const lances = [];
for (const x of ref.values()) {
  const d = ch({ g: x.g, i: x.i + 1 });
  if (!x.u || !ref.has(d) || !med.has(ch(x)) || !med.has(d)) continue;
  const m = new Chess(x.fen).move({ from: x.u.slice(0, 2), to: x.u.slice(2, 4), promotion: x.u[4] });
  if (m.after.split(' ').slice(0, 2).join() !== ref.get(d).fen.split(' ').slice(0, 2).join()) {
    continue;
  }
  lances.push({ a: ch(x), b: d, m });
}
const M = med.values().next().value.f.length;
const ultimo = x => ({ lines: x.f[x.f.length - 1].l.filter(Boolean) });
const nota = (L, a, b) => R.classify(Chess, [L.m], [a, b], 0, false, null);
const alvo = lances.map(L => nota(L, ultimo(ref.get(L.a)), ultimo(ref.get(L.b))));
const ORD = ['excellent', 'good', 'inaccuracy', 'mistake', 'blunder'];
const grau = k => Math.max(0, ORD.indexOf(k === 'miss' ? 'mistake' : k));

function mede(nome, quais) {
  // quais: posição -> índice do marco
  const pos = new Set(lances.flatMap(L => [L.a, L.b]));
  const em = k => med.get(k).f[Math.min(quais(k), med.get(k).f.length - 1)];
  let vies = 0;
  let ig = 0, lado = 0, erro = 0, mel = 0, n = 0, longe = 0, nos = 0;
  for (const k of pos) nos += em(k).n;
  lances.forEach((L, i) => {
    const t = alvo[i];
    if (!t || t.k === 'forced') return;
    const r = nota(L, { lines: linhas(em(L.a)) }, { lines: linhas(em(L.b)) });
    n++;
    ig += r.k === t.k;
    lado += (grau(r.k) > 1) === (grau(t.k) > 1);
    longe += Math.abs(grau(r.k) - grau(t.k)) > 1;
    erro += Math.abs(r.loss - t.loss);
    vies += r.loss - t.loss;
    mel += linhas(em(L.a))[0].pv[0] === ultimo(ref.get(L.a)).lines[0].pv[0];
  });
  console.log(
    nome.padEnd(34),
    `${(nos / pos.size / 1000).toFixed(0)} mil nós`.padEnd(14),
    `mesma nota ${(100 * ig / n).toFixed(1)}%  mesmo lado ${(100 * lado / n).toFixed(1)}%  longe ${(100 * longe / n).toFixed(1)}%  melhor lance ${(100 * mel / n).toFixed(1)}%  erro ${(100 * erro / n).toFixed(2)}  viés ${(100 * vies / n).toFixed(2)}`
  );
}

console.log(lances.length, 'lances');
for (let i = 0; i < M; i++) mede('tudo igual, marco ' + i, () => i);
const FAIXAS = [0.02, 0.05, 0.1, 0.2];
for (let a = 0; a < M; a++) {
  for (let b = a + 1; b < M; b++) {
    for (const [nome, f] of [
      ['perda > 1,5', r => r.loss > 0.015],
      ['perda > 4', r => r.loss > 0.04],
      ['perto de mudar', r => r.loss > 0.01 && FAIXAS.some(x => Math.abs(r.loss - x) < x * 0.4)],
      ['perda > 1,5 ou raro', r => r.loss > 0.015 || r.k === 'great' || r.k === 'brilliant']
    ]) {
      const s = new Set();
      for (const L of lances) {
        const r = nota(L, { lines: linhas(med.get(L.a).f[a]) }, { lines: linhas(med.get(L.b).f[a]) });
        if (r && f(r)) s.add(L.a).add(L.b);
      }
      mede(`${a} e depois ${b}: ${nome}`, k => s.has(k) ? b : a);
    }
  }
}
