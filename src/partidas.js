/* Histórico de partidas. Guarda os lances, o resultado, a precisão e um resumo da análise; a análise completa é refeita ao abrir. */
(function (root) {
  const KEY = 'chesslizer-partidas', MAX = 300; let l = [];
  try { const v = JSON.parse(root.localStorage.getItem(KEY)); if (Array.isArray(v)) l = v.filter(p => p && p.g && Array.isArray(p.m) && p.n); } catch {}
  const save = () => { try { root.localStorage.setItem(KEY, JSON.stringify(l)); } catch { if (l.length > 10) { l.length = Math.floor(l.length / 2); save(); } } }; // sem espaço: ficam as mais novas
  /* p: { g: código, fen: posição montada ou '', m: lances, n: {w, b}, r: resultado, bot, a: {w, b} ou null, o: 'pgn' se veio de fora, e: rating de cada um, se souber, em: quando foi,
     x: { c: notas por lado, f: { fase: [brancas, pretas] }, l: desempenho em rating, op: abertura, fim: como acabou } } */
  function guarda(p) {
    if (!p.g || !p.m.length) return; const i = l.findIndex(x => x.g === p.g), old = i < 0 ? null : l[i], same = old && old.m.join() === p.m.join();
    const n = { ...p, em: old ? old.em : p.em || Date.now(), a: p.a || (same ? old.a : null), x: p.x || (same && old.x) || null }; for (const k of ['bot', 'x', 'o', 'e']) if (!n[k]) delete n[k]; if (same && JSON.stringify(n) === JSON.stringify(old)) return; if (i < 0) l.unshift(n); else l[i] = n; l.sort((a, b) => b.em - a.em); if (l.length > MAX) l.length = MAX; save();
  }
  const apaga = g => { l = l.filter(p => p.g !== g); save(); }, acha = g => l.find(p => p.g === g) || null;
  const MES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function dia(t, now = Date.now()) { const d = new Date(t), h = new Date(now), z = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(), k = Math.round((z(h) - z(d)) / 864e5); return k === 0 ? 'Hoje' : k === 1 ? 'Ontem' : `${d.getDate()} de ${MES[d.getMonth()]}${d.getFullYear() !== h.getFullYear() ? ' de ' + d.getFullYear() : ''}`; }
  function fim(p) { if (p.r === '1/2-1/2') return 'empate'; if (p.r !== '1-0' && p.r !== '0-1') return 'em aberto'; const c = p.r === '1-0' ? 'w' : 'b'; return p.bot ? (c === p.bot.c ? 'derrota' : 'vitória') : `vitória ${p.n[c] === 'Brancas' ? 'das brancas' : p.n[c] === 'Pretas' ? 'das pretas' : 'de ' + p.n[c]}`; }
  const resumo = (now, v = l) => v.map(p => { const k = Math.ceil((p.m.length + (p.fen && p.fen.split(' ')[1] === 'b' ? 1 : 0)) / 2); return { g: p.g, t: `${p.n.w} × ${p.n.b}`, s: `${dia(p.em, now)}, ${k} ${k === 1 ? 'lance' : 'lances'}, ${fim(p)}`, a: p.a ? [p.a.w, p.a.b].map(v => v == null ? '–' : v.toFixed(1).replace('.', ',')).join(' × ') : '', em: p.em, op: (p.x && p.x.op) || '' }; });
  /* quem jogou, do que mais aparece para o que menos aparece; "Brancas" e "Pretas" são nomes de quem não preencheu */
  const humano = (p, c) => !(p.bot && p.bot.c === c), nome = (p, c) => p.n[c] === 'Brancas' || p.n[c] === 'Pretas' ? '' : p.n[c];
  function quem() { const m = new Map(); for (const p of l) for (const c of 'wb') if (humano(p, c) && nome(p, c)) m.set(p.n[c], (m.get(p.n[c]) || 0) + 1); return [...m].sort((a, b) => b[1] - a[1]); }
  const lado = (p, q) => 'wb'.split('').find(c => humano(p, c) && p.n[c] === q) || '', ponto = (p, c) => p.r === '1/2-1/2' ? 'e' : p.r === '1-0' ? (c === 'w' ? 'v' : 'd') : p.r === '0-1' ? (c === 'b' ? 'v' : 'd') : '';
  /* f: { q: nome ou '', t: '' | 'bot' | 'dois' | 'pgn', r: '' | 'v' | 'e' | 'd' | '*' }; o resultado só faz sentido com um nome escolhido */
  function filtra(f = {}) { return l.filter(p => (!f.q || lado(p, f.q)) && (!f.t || (f.t === 'pgn' ? p.o === 'pgn' : f.t === 'bot' ? !!p.bot : !p.bot && p.o !== 'pgn')) && (!f.r || (f.r === '*' ? !ponto(p, 'w') : f.r === 'e' ? ponto(p, 'w') === 'e' : !!f.q && ponto(p, lado(p, f.q)) === f.r))); }
  const media = v => v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
  function conta(v, q) {
    const o = { n: v.length, v: 0, e: 0, d: 0, prec: null, melhor: null, linha: [], fases: {}, notas: {}, lances: 0, op: [] }, F = {}, A = new Map(); let pr = [];
    for (const p of v) {
      const L = q ? [lado(p, q)] : 'wb'.split('').filter(c => humano(p, c)); if (q) { const r = ponto(p, L[0]); if (r) o[r]++; } else if (ponto(p, 'w') === 'e') o.e++;
      for (const c of L) { const a = p.a && p.a[c]; if (a != null) { pr.push(a); if (q) o.linha.push({ g: p.g, a }); } if (!p.x) continue; for (const k in p.x.f) { const z = p.x.f[k][c === 'w' ? 0 : 1]; if (z != null) (F[k] = F[k] || []).push(z); } for (const k in p.x.c[c]) { o.notas[k] = (o.notas[k] || 0) + p.x.c[c][k]; o.lances += p.x.c[c][k]; } }
      if (p.x && p.x.op) { const n = p.x.op.split(/[:,]/)[0].replace(/^[A-E]\d\d\s+/, ''), x = A.get(n) || { n, q: 0, v: 0, e: 0, d: 0 }; x.q++; if (q) { const r = ponto(p, L[0]); if (r) x[r]++; } A.set(n, x); }
    }
    o.prec = media(pr); o.melhor = pr.length ? Math.max(...pr) : null; o.linha = o.linha.slice(0, 30).reverse(); for (const k in F) o.fases[k] = Math.round(media(F[k])); o.op = [...A.values()].sort((a, b) => b.q - a.q).slice(0, 5); return o;
  }
  const api = { guarda, quem, filtra, conta, lado, ponto, apaga, acha, resumo, dia, fim, get n() { return l.length; } };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Partidas = api;
})(typeof self !== 'undefined' ? self : globalThis);
