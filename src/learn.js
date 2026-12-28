/* Mentor: trilha de lições, prática no tabuleiro de verdade pela câmera e dicas para o treino. */
(function (root) {
  const R = root.Review, V = root.Vision, E = root.Eye, SD = root.Sound, LS = root.LESSONS, INI = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';'), KEY = 'chesslizer-mentor';
  const PN = SD.PN, fem = k => k === 'q' || k === 'r', art = k => (fem(k) ? 'a ' : 'o ') + PN[k], calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
  const S = { done: {}, tests: {}, xp: 0, days: [], wrong: [], cam: false, narr: false, coach: 'ambos', rate: 800, col: 'w', open: '' };
  try { Object.assign(S, JSON.parse(localStorage.getItem(KEY)) || {}); } catch {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const BYID = Object.fromEntries(LS.all.map(l => [l.id, l])); for (const u of LS.units) u.lessons = u.lessons.map(l => BYID[l.id]);
  let K, run = null, s = null, calib = false, held = null; // K: funções do app | run: lição aberta | s: passo atual | held: lição esperando a câmera

  /* ---------- Brasa, o mentor: o dragão de bronze das peças, com três expressões ---------- */
  const FACE = {};
  function faces(b) { for (const k in b) FACE[k] = 'url("data:image/svg+xml,' + encodeURIComponent(b[k]) + '")'; }
  const face = (el, k) => { el.style.backgroundImage = FACE[k]; };

  /* ---------- texto para a voz: "Cf6" vira "cavalo éfe seis" ---------- */
  const PL = { R: 'rei', D: 'dama', T: 'torre', B: 'bispo', C: 'cavalo' };
  const spoken = t => t.replace(/\bO-O-O\b/g, 'roque grande').replace(/\bO-O\b/g, 'roque pequeno').replace(/\b([RDTBC])[a-h1-8]?(x?)([a-h][1-8])\b([+#]?)/g, (_, p, x, q, k) => PL[p] + (x ? ' captura em ' : ' ') + SD.at(q) + (k === '+' ? ', xeque' : k ? ', mate' : '')).replace(/\b([a-h][1-8])\b/g, q => SD.at(q));
  const tell = t => { SD.hush(); SD.notify('tip', spoken(t)); };

  /* ---------- progresso ---------- */
  const day = d => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  function streak() { const d = new Date(); let n = 0; if (!S.days.includes(day(d))) d.setDate(d.getDate() - 1); while (S.days.includes(day(d))) { n++; d.setDate(d.getDate() - 1); } return n; }
  const open = (u, j) => j === 0 || S.tests[u.id] || S.done[u.lessons[j].id] || S.done[u.lessons[j - 1].id];
  const nextLesson = () => { for (const u of LS.units) if (!S.tests[u.id]) for (const l of u.lessons) if (!S.done[l.id]) return l; return LS.all.find(l => !S.done[l.id]) || null; };

  /* ---------- trilha ---------- */
  const ICON = { 'pecas-torre': 'R', 'pecas-bispo': 'B', 'pecas-dama': 'Q', 'pecas-cavalo': 'N', 'pecas-rei': 'K', 'pecas-peao': 'P', 'pecas-roque': 'K', 'pecas-valor': 'Q', 'mates-torrerei': 'R', 'mates-corredor': 'R', 'mates-escada': 'R', 'mates-sufocado': 'N', 'mates-legal': 'B', 'mates-pastor': 'B', 'mates-oque': 'K', 'taticas-cravada': 'B', 'taticas-espeto': 'R', 'taticas-descoberto': 'B', 'taticas-duplo': 'Q', 'taticas-defensor': 'R', 'finais-ruptura': 'P', 'finais-quadrado': 'P', 'finais-lucena': 'R', 'finais-philidor': 'R', 'aberturas-ideias': 'K', 'aberturas-gambito': 'Q', 'aberturas-siciliana': 'P', 'aberturas-francesa': 'P', 'aberturas-caro': 'P', 'plano-pecaruim': 'N', 'plano-colunaaberta': 'R', 'plano-casaforte': 'N', 'plano-trocar': 'R' };
const XS = [0, 40, 80, 120, 80, 40, 0, 40, 80, 120]; // as casas se encostam pelas quinas, como numa diagonal do tabuleiro
  const stars = n => '<span class="str" role="img" aria-label="' + n + ' de 3 estrelas">' + [1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('') + '</span>';
  function drawLearn() {
    const nx = nextLesson(), n = Object.keys(S.done).length, d = streak(), u0 = S.open || (nx ? nx.unit.id : LS.units[0].id);
    face($('lnPic'), 'calm'); const td = root.Puz.S.day, did = td && td.d === root.Puz.day() && td.done;
    $('lnHi').textContent = !n ? 'Oi, eu sou o Brasa. A gente começa pelas peças. Se você já sabe jogar, faça a prova da unidade e pule direto para o que interessa.' : nx ? `A próxima é ${nx.n}, na unidade ${nx.unit.n}.` : did ? 'Trilha completa e treino de hoje feito. Se quiser mais, eu monto outro treino agora.' : 'Você terminou a trilha. Daqui para a frente eu monto um treino novo por dia, no tema em que você mais erra.';
    if (nx) { $('lnGo').textContent = n ? 'Continuar' : 'Começar'; $('lnGo').dataset.l = nx.id; } else { delete $('lnGo').dataset.l; $('lnGo').textContent = did ? 'Fazer mais um treino' : 'Fazer o treino de hoje'; }
    $('lnStat').innerHTML = `<span><b>${n}</b>de ${LS.all.length} lições</span><span><b>${d}</b>${d === 1 ? 'dia seguido' : 'dias seguidos'}</span><span><b data-n="${S.xp}">${S.xp}</b>pontos</span>`;
    $('lnErr').hidden = !S.wrong.length; $('lnErr').textContent = `Rever meus erros (${S.wrong.length})`;
    $('units').innerHTML = LS.units.map(u => {
      const on = u.id === u0, c = u.lessons.filter(l => S.done[l.id]).length, H = 76; let h = `<div class="un"><button class="uh" data-u="${u.id}" aria-expanded="${on}"><i class="til" style="background-image:${K.pic('w' + u.icon)}"></i><span><b>${u.n}</b><span class="dim">${S.tests[u.id] ? 'Prova feita. ' : ''}${u.about}</span></span><output>${c} de ${u.lessons.length}</output></button>`;
      if (on) h += `<div class="tr" style="height:${u.lessons.length * H}px">` + u.lessons.map((l, j) => { const o = open(u, j), st = S.done[l.id], cur = nx && nx.id === l.id; return `<button class="nd${st ? ' ok' : ''}${cur ? ' cur' : ''}" data-l="${l.id}" style="--k:${Math.min(j, 6)};top:${j * H}px;padding-left:${XS[j % XS.length] + 4}px"${o ? '' : ' aria-disabled="true"'}><i class="til${j % 2 ? ' dk' : ''}" style="background-image:${K.pic((o ? 'w' : 'b') + (ICON[l.id] || u.icon))}"></i><span><b>${l.n}</b>${st ? stars(st) : `<span class="dim">${o ? l.steps.length + ' passos' : 'Fechada'}</span>`}</span></button>`; }).join('') + `</div><button class="pv" data-t="${u.id}">${S.tests[u.id] ? 'Refazer a prova' : 'Fazer a prova da unidade'}</button>`;
      return h + '</div>';
    }).join('');
    drawWhere();
  }
  function drawWhere() {
    const c = S.cam; for (const n of ['lnw', 'pzw']) for (const e of document.querySelectorAll(`input[name=${n}]`)) e.checked = (e.value === 'c') === c;
    $('lnCal').hidden = !(c && K.cam.on && !calib);
    const t = !c ? '' : calib ? 'Câmera pronta. Eu mostro a posição, você monta com as suas peças e eu confiro casa por casa.' : K.cam.on ? 'Deixe o tabuleiro inteiro na imagem. Eu acho a grade sozinho, e as peças podem estar em qualquer lugar.' : 'Abra a câmera aqui em cima. As peças podem estar em qualquer lugar.';
    $('lnWhere').textContent = t || 'As peças andam com o toque.'; $('pzWhere').textContent = t || 'Você toca a peça e depois a casa.';
    $('camWrap').classList.toggle('mini', calib && K.cam.on);
  }
  async function calibrate() { // a grade foi confirmada; as cores são aprendidas na primeira posição que der para conferir
    const img = K.grab(); if (!img || !K.cam.corners) return K.msg('Espere a imagem da câmera aparecer.', true);
    const tr = K.cam.tr; tr.reset(); tr.corners = K.cam.corners; $('lnCal').disabled = true; if (!E.ready && E.state !== 'dead') K.msg('Preparando o leitor de peças…');
    const r = await E.read(img, tr.corners).catch(() => null); $('lnCal').disabled = false; if (!K.cam.on) return; const pl0 = V.placement(INI);
    if (!r) { // sem o leitor, volta ao jeito antigo: precisa ver a posição inicial
      const q = tr.calibrate(img, INI); if (q.bad.length > 6 || q.swapped) return K.msg('O leitor de peças não abriu neste celular. Deixe as peças na posição inicial, confira a grade e toque de novo.', true);
    } else {
      const m = E.match(r.P, pl0), b = E.match(E.turned(r.P), pl0); if (b.bad.length + b.soft.length < 6 && m.bad.length > 8) { K.cam.corners = [2, 3, 0, 1].map(i => K.cam.corners[i]); const p2 = await E.read(img, K.cam.corners).catch(() => null); if (p2) return calibrate(); }
      if (m.bad.length + m.soft.length < 4) { tr.calibrate(img, INI); E.learn(r.o, pl0, m.bad); } else { tr.quiet(img, 0); if (tr.swapped(E.decode(r.P).place)) return K.msg('As casas claras e escuras estão trocadas. Toque em "Trocar o lado das brancas" e confira a grade.', true); }
    }
    calib = true; K.lock(); K.msg(''); SD.notify('ok', ''); $('lnCal').hidden = true;
    if (held) { const r = held; held = null; run = r; run.cam = true; run.phys = null; K.show('lesson'); enter(); } else { const v = K.view(); K.show(v); v === 'learn' ? drawLearn() : drawWhere(); }
  }
  let going = false; async function auto() { if (going || calib || !S.cam || !K.cam.on) return; going = true; try { await calibrate(); } finally { going = false; } } // a grade foi achada sozinha: segue sem perguntar
  function camLost() { calib = false; $('camWrap').classList.remove('mini'); }

  /* ---------- abrir lição, prova e revisão dos erros ---------- */
  const key = (l, i) => l.id + '#' + i, touch = t => ['move', 'line', 'path', 'play'].includes(t);
  function expand(l) { const o = []; l.steps.forEach((st, i) => { const k = key(l, i); if (st.t === 'line' && l.unit.id === 'aberturas') o.push({ ...st, k, guided: true }, { ...st, k, x: 'Agora sem as setas. Repita a linha de memória.', mem: true, nm: `${l.n}. Jogue a linha de memória.` }); else o.push({ ...st, k }); }); return o; }
  const mix = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function start(steps, meta) {
    if (S.cam && !calib) { const v = K.view() === 'puz' ? 'puz' : 'learn'; K.tab(v); scrollTo(0, 0); return K.msg(K.cam.on ? 'Espere um instante, ainda estou procurando o tabuleiro.' : 'Antes de começar, abra a câmera. Se preferir, escolha "Na tela".', true); }
    meta.from = meta.from || (K.view() === 'lesson' && run ? run.meta.from : K.view()); run = { steps, meta, i: -1, errs: 0, cam: S.cam && calib, phys: null }; K.show('lesson'); K.wake(); K.loop(); next();
  }
  const lesson = id => { const l = BYID[id]; S.open = l.unit.id; save(); start(expand(l), { kind: 'lesson', l }); };
  function test(uid) {
    const u = LS.units.find(u => u.id === uid), all = u.lessons.flatMap(expand).filter(x => x.t !== 'say' && x.t !== 'play' && !x.guided).map(x => x.mem ? { ...x, x: x.nm } : x), hard = mix(all.filter(x => x.t !== 'quiz')).slice(0, 6), qz = mix(all.filter(x => x.t === 'quiz')).slice(0, 8 - hard.length);
    start(mix([...hard, ...qz]), { kind: 'test', u });
  }
  function again() { const a = S.wrong.slice(0, 8).map(k => { const [id, i] = k.split('#'), l = BYID[id]; return l && l.steps[i] ? l.steps[i].t === 'line' && l.unit.id === 'aberturas' ? { ...l.steps[i], k, mem: true, x: `${l.n}. Jogue a linha de memória.` } : { ...l.steps[i], k } : null; }).filter(Boolean); if (a.length) start(a, { kind: 'again' }); }

  /* ---------- puzzles e treino do dia ---------- */
  const PZ = root.Puz;
  function puzzles(th) { const next = () => { const p = PZ.pick(PZ.S.r + (Math.random() * 160 - 80), th, run ? run.last || [] : []); if (run) run.last = [...(run.last || []), p.id].slice(-20); return PZ.step(p); }; run = null; start([next()], { kind: 'puz', th, more: next }); }
  function today(extra) { const o = PZ.daily(extra); start(PZ.dailySteps(o), { kind: 'day', o }); }
  function rating(d) { $('lsRt').innerHTML = `<b>${PZ.S.r}</b>${d ? `<span class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</span>` : PZ.S.run > 1 ? `${PZ.S.run} seguidos` : ''}`; }
  // conta o resultado do puzzle uma vez: no primeiro erro, ou no acerto
  function score(v) { if (!s.st.puz || s.scored) return; s.scored = true; s.delta = PZ.result(s.st.puz, v); if (run.meta.kind === 'puz') rating(s.delta); }

  /* ---------- passo a passo ---------- */
  const turn = f => f.split(' ')[1], other = c => c === 'w' ? 'b' : 'w', side = c => c === 'w' ? 'as brancas' : 'as pretas', Side = c => c === 'w' ? 'As brancas' : 'As pretas';
  function next() { run.i++; if (run.i >= run.steps.length) { if (!run.meta.more) return end(); run.steps = [run.meta.more()]; run.i = 0; } enter(); }
  function say(t, mood) { $('lsT').textContent = t; face($('lsPic'), mood || 'calm'); if (S.narr || (run && run.cam)) tell(t); }
  function bar(t, kind) { const b = $('lsBar'), f = $('lsFb'); b.className = kind || ''; if (f.innerHTML !== (t || '')) { f.innerHTML = t || ''; f.classList.remove('nw'); void f.offsetWidth; f.classList.add('nw'); } }
  function enter() {
    const st = run.steps[run.i]; const fen = st.fen;
    s = { st, fen, k: 0, n: 0, errs: 0, hint: 0, helped: false, found: [], out: [], me: st.me || (fen ? turn(fen) : 'w'), hit: null, sel: null, arrows: null, mark: null, done: false, lock: false, id: Math.random() };
    s.act = touch(st.t); s.line = st.t === 'line' ? st.line.split(' ') : null; run.phase = run.cam && s.act ? 'setup' : ''; run.reply = null;
    $('lsMain').hidden = false; $('lsEnd').hidden = true; $('lsF').hidden = !fen; $('lsQ').hidden = st.t !== 'quiz';
    $('lsPg').style.transform = `scaleX(${run.i / run.steps.length})`; const pz = run.meta.kind === 'puz'; $('lsRt').hidden = !pz; $('lsPg').parentNode.hidden = pz; if (pz) rating(0); $('lsPg').parentNode.setAttribute('aria-valuenow', Math.round(100 * run.i / run.steps.length));
    $('lsHint').hidden = st.t === 'say' || run.meta.kind === 'test' || !!st.guided; $('lsGo').hidden = st.t !== 'say'; $('lsGo').textContent = 'Continuar'; $('lsScr').hidden = run.phase !== 'setup';
    say(st.x); bar('');
    if (st.t === 'quiz') { const o = mix(st.a.map((t, i) => ({ t, i }))); $('lsQ').innerHTML = o.map(x => `<button data-q="${x.i}">${esc(x.t)}</button>`).join(''); }
    if (st.t === 'say') { s.arrows = st.ar; s.mark = st.hl; }
    if (st.t === 'tap') { s.want = Array.isArray(st.sq) ? st.sq : [...new Set(new Chess(fen).moves({ square: st.sq, verbose: true }).map(m => m.to))]; if (!Array.isArray(st.sq)) s.sel = st.sq; bar(`Faltam ${s.want.length}.`); }
    draw(); scrollTo(0, 0);
    if (st.prev && run.phase !== 'setup') { s.hit = [st.prev.slice(0, 2), st.prev.slice(2, 4)]; s.lock = true; draw(); const id = s.id; glide(s.hit[0], s.hit[1], 420).then(() => { if (s && s.id === id) { s.lock = false; draw(); ready(); } }); } else if (st.t === 'say' && st.ar) demo(st.ar); else if (run.phase === 'setup') askSetup(); else ready();
  }
  function ready() { if (s.st.t === 'line') line(); else if (s.act) bar(s.st.t === 'path' ? `Lance 1 de ${s.st.max}.` : s.st.t === 'play' ? `Até ${s.st.max} lances.` : ''); }
  function draw(fen) {
    if (!s.fen) return; const c = !s.done && !s.lock && s.act, f = fen || s.fen;
    const dots = c && s.sel ? legal(s.fen).filter(m => m.from === s.sel).map(m => m.to) : null;
    $('lsB').dataset.vez = c && !run.reply && (!run.phase || run.phase === 'act') ? s.me : ''; /* o notebook só deixa arrastar as peças de quem joga */
    K.board($('lsB'), f, { flip: s.me === 'b', hit: s.hit, sel: s.sel, dots, click: c || s.st.t === 'tap', arrows: s.arrows, mark: s.mark, good: s.found, no: s.out, ac: s.ac });
  }
  // peça que desliza de uma casa para outra
  function glide(a, b, ms, src) {
    const el = $('lsB'), A = el.querySelector(`[data-s=${a}]`), B = el.querySelector(`[data-s=${b}]`); if (!A || !B || calm() || !el.animate || (root.Arrasta.agora && !src)) return Promise.resolve();
    const from = src ? A : B, p = [...from.classList].find(c => c.startsWith('p-')); if (!p) return Promise.resolve();
    const g = document.createElement('i'), dx = A.offsetLeft - B.offsetLeft, dy = A.offsetTop - B.offsetTop; g.className = 'gho ' + p; g.style.cssText = `left:${B.offsetLeft}px;top:${B.offsetTop}px;width:${B.offsetWidth}px;height:${B.offsetHeight}px`; el.append(g); from.classList.add('hid');
    return g.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: ms || 260, easing: 'cubic-bezier(.3,.7,.3,1)' }).finished.catch(() => {}).then(() => { g.remove(); from.classList.remove('hid'); });
  }
  async function demo(ar) { const id = s.id; await wait(500); for (const a of ar.slice(0, 4)) { if (!s || s.id !== id) return; await glide(a.slice(0, 2), a.slice(2, 4), 620, true); await wait(140); } }
  const wait = ms => new Promise(r => setTimeout(r, ms)), legal = f => new Chess(f).moves({ verbose: true }).filter(m => m.captured !== 'k');
  const strip = m => m.lan, pt = m => R.pt(m.san);

  function good(text) {
    s.done = true; s.lock = true; s.sel = null; s.arrows = null; s.mark = null; SD.notify('ok', ''); draw(); face($('lsPic'), 'happy');
    bar(`<b>${s.errs || s.helped ? 'Agora foi.' : ['Isso.', 'Certo.', 'Boa.'][run.i % 3]}</b> ${esc(text || '')}`, 'yes'); if (S.narr || run.cam) tell(text || 'Certo.');
    $('lsHint').hidden = $('lsScr').hidden = true; $('lsGo').hidden = false; $('lsGo').textContent = run.meta.kind === 'puz' ? 'Próximo puzzle' : 'Continuar'; run.phase = ''; if (s.hit) { const q = $('lsB').querySelector(`[data-s=${s.hit[1]}]`); if (q) q.classList.add('win'); }
    const clean = !s.errs && !s.helped, i = S.wrong.indexOf(s.st.k); score(clean ? 1 : s.errs ? 0 : 0.5); if (s.st.puz && run.meta.kind === 'puz') { S.xp += clean ? 5 : 2; mark(); } if (s.st.puz || !s.st.k) { if (!clean) run.errs++; } else if (!clean) { run.errs++; if (i < 0) S.wrong.push(s.st.k); } else if (i >= 0 && run.meta.kind === 'again') S.wrong.splice(i, 1); save();
  }
  function oops(text, o = {}) { // erro explicado; "Tentar de novo" volta a posição
    if (!o.soft) { s.errs++; score(0); } SD.notify('no', ''); if (!o.soft && !calm()) { const f = $('lsF'); f.classList.remove('shk'); void f.offsetWidth; f.classList.add('shk'); } s.lock = true; face($('lsPic'), 'hmm'); bar(esc(text), o.soft ? '' : 'not'); if (run.phase === 'act') run.phase = 'restore'; if (S.narr || run.cam) tell(text + (run.phase === 'restore' ? ' Volte a peça.' : ''));
    if (run.phase === 'restore') $('lsFb').innerHTML += ' Volte a peça.'; else if (s.act) { $('lsGo').hidden = false; $('lsGo').textContent = 'Tentar de novo'; }
  }
  function retry() { s.lock = false; s.sel = null; s.arrows = null; s.out = []; if (s.st.t !== 'line') s.hit = null; $('lsGo').hidden = true; face($('lsPic'), 'calm'); bar(''); draw(); if (s.st.t === 'line') prompt(); else if (s.st.t === 'path') bar(`Lance ${s.n + 1} de ${s.st.max}.`); }
  function restart(text) { // caminho ou partida que não deu certo: volta ao começo do passo
    oops(text); s.reset = true; run.phase = ''; $('lsGo').hidden = false; $('lsGo').textContent = 'Recomeçar';
  }

  /* por que o lance está errado: resposta escrita na lição, regra do mate ou o Stockfish */
  async function judge(m) {
    const w = s.st.wrong && s.st.wrong[strip(m)]; if (w) return { t: w };
    const c = new Chess(m.after), opp = c.moves({ verbose: true });
    if (s.st.ok === 'mate' || (s.line && /#$/.test(s.line[s.k]))) {
      if (c.isStalemate()) return { t: 'Esse lance afoga o rei: ele fica sem casa e sem xeque. Daria empate.' };
      if (!c.inCheck()) return { t: 'Esse lance não dá xeque, e todo mate é um xeque.' };
      const cap = opp.find(x => x.to === m.to), run_ = opp.find(x => x.piece === 'k'), x = cap || run_ || opp[0];
      return { t: 'É xeque, mas ' + (cap ? `${art(x.piece)} captura em ${x.to}.` : run_ ? `o rei foge para ${x.to}.` : `${art(x.piece)} bloqueia em ${x.to}.`), a: x.from + x.to };
    }
    try {
      const B = root.Bot, a = await B.scores(s.fen), b = c.isGameOver() ? null : await B.scores(m.after), mine = b ? -b[0].score : 0, loss = a[0].score - mine, off = s.st.mem || s.st.guided;
      if (loss < 70) return { t: s.st.puz ? 'Esse também é bom, mas existe um mais forte.' : off ? 'Dá para jogar assim, mas a linha da lição é outra.' : 'Esse lance também serve. Aqui eu quero outro, que usa a ideia da lição.', soft: true };
      if (!b) return { t: 'Assim a partida empata.' };
      const r = new Chess(m.after).move({ from: b[0].move.slice(0, 2), to: b[0].move.slice(2, 4), promotion: b[0].move[4] });
      if (r.san.endsWith('#')) return { t: `Depois disso vem ${pt(r)}, mate.`, a: r.from + r.to };
      if (r.captured && loss >= R.VAL[r.captured] * 80 - 60) return { t: `A resposta é ${pt(r)}, e você perde ${art(r.captured)}.`, a: r.from + r.to };
      return { t: `Aqui havia coisa melhor. Depois de ${pt(m)}, ${side(r.color)} respondem ${pt(r)} e a chance passa.`, a: r.from + r.to };
    } catch { return { t: 'Não é esse. Olhe de novo e tente outro.' }; }
  }
  async function bad(m) {
    const id = s.id; s.lock = true; s.sel = null; s.hit = [m.from, m.to]; s.out = [m.to]; s.arrows = null; draw(m.after); if (!run.cam) glide(m.from, m.to); bar('Deixa eu ver…'); run.judging = true; if (run.phase === 'act') run.phase = 'restore';
    const j = await judge(m); if (!s || s.id !== id) return; s.arrows = j.a ? [j.a] : null; s.ac = '#c62828'; run.judging = false; draw(m.after); oops(j.t, j);
  }
  // recebe um lance legal do aluno; devolve se ele valeu
  function attempt(u) {
    if (s.lock || s.done || run.reply) return null;
    const m = legal(s.fen).find(x => strip(x).slice(0, 4) === u.slice(0, 4) && (!x.promotion || x.promotion === (u[4] || 'q'))); if (!m) return null; const st = s.st;
    if (st.t === 'move') { const ok = st.ok === 'mate' ? m.san.endsWith('#') : st.ok.includes(strip(m)); if (!ok) return bad(m), false; put(m); good(st.why); return true; }
    if (st.t === 'line') { const w = new Chess(s.fen).move(s.line[s.k]), last = s.k === s.line.length - 1; if (m.san !== w.san && !(last && m.san.endsWith('#'))) return bad(m), false; put(m); s.k++; line(true); return true; }
    if (st.t === 'path') {
      if (m.piece === 'k') { oops('Aqui o rei fica parado. Mexa a outra peça.', { soft: true }); return false; }
      put(m, true); s.n++; const f = s.fen.split(' ')[0], win = st.goal === 'all' ? !f.includes('p') : m.to === st.goal;
      if (win) good(st.why); else if (s.n >= st.max) restart(`Dá para fazer em ${st.max}. Planeje a ordem antes de mexer.`); else bar(`Lance ${s.n + 1} de ${st.max}.`); return true;
    }
    put(m); s.n++; const c = new Chess(s.fen), left = st.max - s.n;
    if (c.isCheckmate()) { good(st.why); return true; }
    if (m.promotion && st.goal === 'promo' && !c.moves({ verbose: true }).some(x => x.to === m.to)) { good(st.why); return true; }
    if (c.isStalemate()) { restart('Afogou. O rei ficou sem casa e sem xeque, e isso é empate.'); return true; }
    if (c.isDraw() || left <= 0) { restart(left <= 0 ? `Passaram os ${st.max} lances. Tente apertar o rei mais cedo.` : 'Assim empata. Recomece com calma.'); return true; }
    bar(`${left} ${left === 1 ? 'lance' : 'lances'} para terminar.`); foe(); return true;
  }
  function put(m, solo) { // coloca o lance na posição; no exercício de caminho só um lado joga
    s.fen = solo ? m.after.split(' ').map((x, i) => i === 1 ? m.color : i === 3 ? '-' : x).join(' ') : m.after; s.hit = [m.from, m.to]; s.sel = null; s.arrows = null; s.mark = null; s.out = []; s.hint = 0; draw(); if (!run.cam || run.phase !== 'act') glide(m.from, m.to);
  }
  function foe() { // resposta do computador nos finais jogados até o fim
    const id = s.id, f = s.fen, ask = () => s && s.id === id && s.fen === f && s.lock; s.lock = true; setTimeout(() => { if (ask()) foe(); }, 9000);
    root.Bot.stock(Chess, f.replace(/\d+$/, x => Math.max(10, +x)), 3200).then(u => { if (!ask() || !u) return; s.lock = false; reply(new Chess(f).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })); });
  }
  function reply(m) { // lance do outro lado: na tela anda sozinho, no tabuleiro quem mexe é você
    if (run.phase === 'act') { run.reply = m; s.arrows = [m.from + m.to]; s.ac = '#d9a648'; draw(); const t = `${Side(m.color)} jogam ${pt(m)}. Leve ${art(m.piece)} de ${m.from} para ${m.to}${m.san.startsWith('O-O') ? ', com a torre junto' : m.captured ? ' e retire a peça capturada' : ''}.`; bar(esc(t)); SD.notify('bot', `${Side(m.color)} jogam ${SD.route(m)}`); return; }
    put(m); replied(m);
  }
  function replied(m) {
    s.ac = null; const c = new Chess(s.fen); if (s.st.t === 'line') { s.k++; return line(); }
    if (c.isDraw()) return restart(c.isInsufficientMaterial() ? 'Você perdeu a peça que dava o mate. Recomece e deixe ela longe do rei.' : 'Assim empata. Recomece com calma.');
  }
  function line(mine) { // anda na sequência até a próxima vez do aluno
    const n = s.st.note, done = s.k >= s.line.length; if (mine && n[s.k - 1] && !done) say(n[s.k - 1], 'calm');
    if (done) return good(s.st.why); const m = new Chess(s.fen).move(s.line[s.k]), id = s.id;
    if (m.color !== s.me) { if (run.phase === 'act') return reply(m); s.lock = true; bar(''); return void setTimeout(() => { if (s && s.id === id) { s.lock = false; reply(m); } }, mine ? 750 : 500); }
    prompt();
  }
  function prompt() { if (!s.line || s.k >= s.line.length) return; const m = new Chess(s.fen).move(s.line[s.k]); if (s.st.guided) { s.arrows = [m.from + m.to]; s.ac = null; draw(); bar(`Jogue <b>${pt(m)}</b>.`); if (run.cam) tell(`Jogue ${pt(m)}.`); } else bar(s.k > 1 ? 'Sua vez de novo.' : 'Sua vez.'); }

  /* ---------- dicas, da mais vaga à seta ---------- */
  function route(fen, st) { // menor caminho do exercício, para a dica
    const p0 = legal(fen).find(m => m.piece !== 'k'), seen = new Set(), q = [[fen, p0 && p0.from, null]]; let g = 0;
    while (q.length && g++ < 4000) { const [f, sq, first] = q.shift(); for (const m of legal(f).filter(m => m.from === sq)) { const nf = m.after.split(' ').map((x, i) => i === 1 ? m.color : i === 3 ? '-' : x).join(' '), k = nf.split(' ')[0]; if (seen.has(k)) continue; seen.add(k); if (st.goal === 'all' ? !k.includes('p') : m.to === st.goal) return first || m; q.push([nf, m.to, first || m]); } } return null;
  }
  async function target() {
    const st = s.st; if (st.t === 'move') return legal(s.fen).find(m => st.ok === 'mate' ? m.san.endsWith('#') : strip(m) === st.ok[0]); if (st.t === 'line') return new Chess(s.fen).move(s.line[s.k]); if (st.t === 'path') return route(s.fen, st);
    const id = s.id, u = await root.Bot.stock(Chess, s.fen.replace(/\d+$/, x => Math.max(10, +x)), 3200); return s && s.id === id ? new Chess(s.fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }) : null;
  }
  async function hint() {
    if (s.lock || s.done || run.reply) return; const st = s.st;
    if (st.t === 'quiz') { const b = [...$('lsQ').children].find(b => b.dataset.q !== '0' && !b.disabled); if ($('lsQ').querySelectorAll('button:not(:disabled)').length > 2 && b) { b.disabled = true; s.helped = true; bar('Essa não é. Ficaram menos opções.'); } else bar('Restam duas. Olhe a posição outra vez.'); return; }
    if (st.t === 'tap') { const q = s.want.find(q => !s.found.includes(q)); s.helped = true; s.mark = [q]; draw(); bar(`Olhe para ${q}.`); return; }
    s.hint++; if (s.hint === 1 && st.hint) { bar(esc(st.hint)); if (run.cam || S.narr) tell(st.hint); return; } if (s.hint === 1) s.hint = 2; s.helped = true;
    if (st.t === 'play') bar('Pensando…'); const m = await target(); if (!m) return; const t = s.hint === 2 ? `Olhe para ${art(m.piece)} de ${m.from}.` : `${pt(m)}: ${art(m.piece)} vai de ${m.from} para ${m.to}.`; s.mark = [m.from]; if (s.hint > 2) { s.arrows = [m.from + m.to]; s.ac = null; } draw(); bar(esc(t)); if (run.cam || S.narr) tell(t);
  }

  /* ---------- toque na tela ---------- */
  function tapBoard(q) {
    const st = s.st; if (s.done) return;
    if (st.t === 'tap') {
      if (s.found.includes(q)) return; if (s.want.includes(q)) { s.found.push(q); s.mark = null; s.out = []; const n = s.want.length - s.found.length; if (!n) return good(st.why); bar(`${n === 1 ? 'Falta' : 'Faltam'} ${n}.`); draw(); }
      else if (q !== st.sq) { s.errs++; s.out = [q]; draw(); SD.notify('no', ''); bar(Array.isArray(st.sq) ? 'Não é essa.' : `Dali não se chega a ${q}.`, 'not'); face($('lsPic'), 'hmm'); }
      return;
    }
    if (!s.act || s.lock) return; if (run.reply) { const m = run.reply; if (s.sel === m.from && q === m.to) { run.reply = null; s.sel = null; put(m); run.phase = 'setup'; run.then = () => replied(m); askSetup(); return; } s.sel = q === m.from ? q : null; return draw(); }
    if (run.phase && run.phase !== 'act') return;
    const p = new Chess(s.fen).get(q), mv = s.sel && legal(s.fen).find(m => m.from === s.sel && m.to === q);
    if (mv) { const was = run.phase; if (was) run.phase = ''; const ok = attempt(mv.from + mv.to); if (was && !s.done && s.act && ok) { run.phase = 'setup'; run.then = null; askSetup(); } else if (was && !s.done) run.phase = was === 'act' ? 'act' : was; return; }
    if (s.sel && s.sel !== q && !(p && p.color === s.me)) { s.sel = null; bar('Essa peça não pode ir para lá.', 'not'); return draw(); }
    s.sel = p && p.color === s.me && s.sel !== q ? q : null; draw();
  }
  function answer(b) { if (s.done) return; if (b.dataset.q === '0') { b.classList.add('yes'); for (const x of $('lsQ').children) x.disabled = true; b.disabled = false; good(s.st.why); } else { b.disabled = true; b.classList.add('not'); s.errs++; SD.notify('no', ''); face($('lsPic'), 'hmm'); bar('Não é essa. Tente outra.', 'not'); if (S.narr) tell('Não é essa.'); } }

  /* ---------- tabuleiro de verdade ---------- */
  function askSetup() { run.bad = null; run.eye = null; run.okT = 0; $('lsScr').hidden = false; bar('Monte esta posição no tabuleiro.'); if (run.phys !== s.fen.split(' ')[0]) SD.notify('tip', 'Monte esta posição no tabuleiro'); }
  function placed() { // a câmera confirmou a posição na mesa
    run.phase = 'act'; run.phys = s.fen.split(' ')[0]; $('lsScr').hidden = true; s.mark = null; draw(); SD.notify('ok', ''); const f = run.then; run.then = null; if (f) f(); else if (s.st.t === 'line') line(); else if (s.st.t === 'path') bar(`Lance ${s.n + 1} de ${s.st.max}.`); else bar('Pode jogar.');
  }
  const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' e ' + a[a.length - 1];
  // pede uma leitura das peças; enquanto o tabuleiro está parado, renova a cada segundo e pouco
  function peek(img, t, tr) {
    const y = run.eye, r = run; if (E.state === 'dead') return null; if (y && y.t0 === tr.t0 && (y.busy || t - y.t < 1300)) return y.r ? y : null;
    const n = run.eye = { t0: tr.t0, t, busy: true, r: y && y.t0 === tr.t0 ? y.r : null, n: y && y.t0 === tr.t0 ? y.n : 0 }; E.read(img, tr.corners).then(o => { n.r = o; n.busy = false; n.n++; n.t = performance.now(); }, () => { n.busy = false; }).then(() => { if (run === r && !E.ready) run.eye = null; }); return n.r ? n : null;
  }
  const seen = (m, pl) => { const s = m.bad[0], w = pl[s]; return `${m.bad.length > 1 ? `Veja ${list(m.bad.map(V.sq))}. ` : ''}Em ${V.sq(s)} ${m.see[s] ? 'eu vejo ' + E.name(m.see[s]) : 'não vejo peça'}, e ${w ? 'o certo é ' + E.name(w) : 'a casa fica vazia'}.${m.bad.length < 3 ? ' Se já está igual, toque em Já montei.' : ''}`; };
  function wrongs(m, pl) { const k = m.bad.join(); if (k === run.bad || run.phase !== 'setup') return; run.bad = k; const many = m.bad.length > 12; s.mark = many ? null : m.bad.map(V.sq); draw(); bar(many ? 'Monte esta posição no tabuleiro.' : seen(m, pl)); }
  // primeira posição desta sessão: as cores ainda não foram aprendidas, então quem confere é só o leitor de peças
  function meet(img, t, tr) {
    if (tr.quiet(img, t)) { if (!tr.t0) run.eye = null; return; } const y = peek(img, t, tr); if (!y || y.used === y.n) return; y.used = y.n; const pl = V.placement(s.fen), m = E.match(y.r.P, pl);
    if (m.bad.length > 5) { const b = E.match(E.turned(y.r.P), pl); if (b.bad.length < 2 && b.soft.length < 8) { K.cam.corners = [2, 3, 0, 1].map(i => K.cam.corners[i]); run.eye = null; tr.last = null; return bar('Virei a grade: as brancas estão do outro lado.'); } }
    if (m.bad.length > 5 && y.n > 1 && run.tried !== s.id + tr.t0) { // muitas casas erradas com o número certo de peças: pode ser a grade uma casa para o lado
      const n = E.decode(y.r.P).place.filter(Boolean).length; if (Math.abs(n - pl.filter(Boolean).length) < 4) { run.tried = s.id + tr.t0; const r = run, id = s.id; bar('Conferindo a grade…'); E.grid(img, tr.corners, pl, V).then(g => { if (run === r && s && s.id === id && g && g.ok >= 54 && !tr.ref) { K.cam.corners = g.corners; run.eye = null; tr.last = null; run.bad = null; bar('Ajustei a grade pelas peças.'); } else if (run === r) run.bad = null; }, () => {}); return; } }
    if (m.bad.length) return wrongs(m, pl); if (m.soft.length > 10 || (m.soft.length && y.n < 2)) return; tr.first(img, s.fen, m.soft.map(V.sq)); E.learn(y.r.o, pl, m.soft); placed();
  }
  function check(img, t, tr) { // cores (rápido, casa a casa) e depois o tipo de cada peça
    const e = tr.look(img, t, s.fen); if (e.type !== 'look') { run.okT = 0; return; } run.look = e; const pl = V.placement(s.fen), set = run.phase === 'setup', y = set || e.bad.length ? peek(img, t, tr) : null, m = y && E.match(y.r.P, pl), sure = m && !m.bad.length && m.soft.length < 5 && y.n > 1;
    if (!e.bad.length || sure) {
      if (!run.okT) run.okT = t; if (t - run.okT < (e.weak && set ? 2000 : e.soft.length ? 900 : 350)) return;
      if (set && E.state !== 'dead') { if (!m) return; if (m.bad.length) { run.okT = 0; return wrongs(m, pl); } if (y.n < 2 && m.soft.length > 4) return; E.learn(y.r.o, pl, m.soft); }
      run.okT = 0; if (run.phase === 'restore' && run.judging) return; tr.place(s.fen, e.bad.length ? e.bad.concat(e.soft) : e.soft); if (set) return placed();
      run.phase = 'act'; s.lock = false; s.out = []; s.hit = null; s.arrows = null; s.ac = null; draw(); $('lsFb').innerHTML = $('lsFb').innerHTML.replace(' Volte a peça.', ' Tente de novo.'); return;
    }
    run.okT = 0; if (!set) return; if (m && m.bad.length) return wrongs(m, pl); if (E.state !== 'dead' && !m) return; const k = e.bad.join(); if (k !== run.bad) { run.bad = k; s.mark = e.bad.length > 12 ? null : e.bad; draw(); bar(e.bad.length > 12 ? 'Monte esta posição no tabuleiro.' : `Falta acertar ${list(e.bad)}.${e.bad.length < 3 ? ' Se já está igual, toque em Já montei.' : ''}`); }
  }
  // lance que as cores não resolveram: compara a forma das peças
  function second(img, t, tr, op) { const y = peek(img, t, tr); if (!y) return E.state !== 'dead'; const c = E.choose(y.r.P, tr.hypotheses().filter(h => h.kind === 'move' || h.kind === 'none')); if (!c || c.h.kind !== 'move' || c.margin < 4 || c.own < (op && op.length === 1 && op[0].moves[0] === c.h.moves[0] ? -9 : -3)) return false; return c.h.moves[0]; }
  /* ---------- o leitor de peças acompanha tudo: montar, voltar a peça, responder e jogar ---------- */
  let eb = false, et = 0, ek = '', en = 0, es = 0; const sg = new root.Segue.Segue(root.Chess); let sgOn = '';
  const follow = (y, t) => { if (sgOn !== s.fen) { sg.strict = true; sg.set(s.fen); sgOn = s.fen; } return sg.feed(y.P, t); }; // olha o que mudou de cor nas casas
  function eyes(img, t, tr) {
    if (!E.ready) return false; if (eb || t - et < 280) return true; eb = true; et = t; const r = run, id = s.id, ph = r.phase, rp = r.reply, f = s.fen;
    E.read(img, tr.corners).then(y => { eb = false; if (!y || run !== r || !s || s.id !== id || r.phase !== ph || r.reply !== rp || s.fen !== f) { ek = ''; return; } try { see(y, img, t, tr); } catch (e) { console.error(e); } }, () => { eb = false; }); return true;
  }
  function see(y, img, t, tr) {
    const hit = k => { if (k === ek) en++; else { ek = k; en = 1; es = t; } return en; }; run.eye = { r: y };
    if (run.phase !== 'act') {
      const pl = V.placement(s.fen), m = E.match(y.P, pl), set = run.phase === 'setup', back = !set && follow(y, t).type === 'none';
      if (back || (!m.bad.length && m.soft.length < 6)) { if (hit('ok') < 2 || (!set && run.judging)) return; ek = ''; tr.ref ? tr.place(s.fen, m.soft.map(V.sq)) : tr.first(img, s.fen, m.soft.map(V.sq)); if (set) { E.learn(y.o, pl, m.soft); sg.wipe(); sgOn = ''; follow(y, t); sg.begin(y.P); return placed(); }
        run.phase = 'act'; s.lock = false; s.out = []; s.hit = null; s.arrows = null; s.ac = null; draw(); $('lsFb').innerHTML = $('lsFb').innerHTML.replace(' Volte a peça.', ' Tente de novo.'); return; }
      if (hit('x' + m.bad) < 2 || !set) return;
      if (m.bad.length > 5) { const b = E.match(E.turned(y.P), pl); if (b.bad.length < 2 && b.soft.length < 8) { K.cam.corners = [2, 3, 0, 1].map(i => K.cam.corners[i]); ek = ''; tr.last = null; return bar('Virei a grade: as brancas estão do outro lado.'); }
        const n = E.decode(y.P).place.filter(Boolean).length; if (Math.abs(n - pl.filter(Boolean).length) < 4 && run.tried !== s.id + ek && t - es > 1500) { run.tried = s.id + ek; const r = run, id = s.id; eb = true; bar('Conferindo a grade…'); E.grid(img, tr.corners, pl, V).then(g => { eb = false; if (run !== r || !s || s.id !== id) return; run.bad = null; if (g && g.ok >= 56) { K.cam.corners = g.corners; tr.last = null; bar('Ajustei a grade pelas peças.'); } }, () => { eb = false; }); return; } }
      return void (m.bad.length && wrongs(m, pl));
    }
    if (tr.fen !== s.fen) tr.setPosition(s.fen); const e = follow(y, t); if (K.gone(sg.D.size > 9, t)) return void K.refind(s.fen);
    if (run.reply) { // já se sabe qual é o lance da resposta
      const m = run.reply, u = m.from + m.to; if (e.type === 'move' && e.moves.length === 1 && e.moves[0].slice(0, 4) === u) { run.reply = null; run.warn = ''; put(m); sgOn = ''; tr.place(s.fen, []); run.phys = s.fen.split(' ')[0]; replied(m); return; }
      const k = 'w' + (e.moves || e.from + e.to); if ((e.type === 'move' || e.type === 'illegal') && run.warn !== k) { run.warn = k; bar(`Não foi esse. Leve ${art(m.piece)} de ${m.from} para ${m.to}.`, 'not'); SD.notify('no', ''); } return;
    }
    if (e.type === 'none') { if (run.warn && hit('same') === 2) { run.warn = ''; bar('Pode jogar.'); } return; } ek = '';
    if (e.type === 'move' && e.moves.length === 1) { if (s.lock) return; if (attempt(e.moves[0])) { if (s.fen) { sgOn = ''; tr.setPosition(s.fen); tr.accept(); run.phys = s.fen.split(' ')[0]; } } return; }
    if (s.lock) return;
    if (e.type === 'illegal') { const k = e.from + e.to; if (run.warn !== k) { run.warn = k; bar(`${art(e.piece.toLowerCase()).replace(/^./, c => c.toUpperCase())} não pode ir de ${e.from} para ${e.to}. Volte a peça.`, 'not'); SD.notify('bad', 'Lance inválido'); } return; }
    if (e.type === 'doubt' && run.warn !== 'ask') { run.warn = 'ask'; bar('Não reconheci o lance. Toque nele aqui na tela.', 'not'); SD.notify('ask', 'Não reconheci o lance'); }
  }
  function frame(img, t) {
    if (!run || !s || !run.cam || !run.phase) return; const tr = K.cam.tr; if (!tr.last) tr.quiet(img, t); if (eyes(img, t, tr)) return;
    if (run.phase === 'setup' || run.phase === 'restore') return tr.ref ? check(img, t, tr) : meet(img, t, tr);
    if (run.reply) { // já se sabe qual é o lance: basta conferir se o tabuleiro ficou igual
      const m = run.reply, e = tr.look(img, t, m.after); if (e.type !== 'look') { run.okT = 0; return; } if (!run.okT) run.okT = t;
      if (e.bad.length) { const y = peek(img, t, tr), z = y && E.match(y.r.P, V.placement(m.after)); if (z && !z.bad.length && z.soft.length < 4) { e.soft = e.soft.concat(e.bad); e.bad = []; } else if (!y && E.state !== 'dead') return; } // a cor deixou dúvida: a forma das peças decide
      if (e.bad.length) { const A = V.placement(s.fen), B = V.placement(m.after), out = e.bad.filter(q => { for (let i = 0; i < 64; i++) if (V.sq(i) === q) return A[i] === B[i]; }), k = out.join(); if (out.length && t - run.okT > 1500 && run.warn !== k) { run.warn = k; bar(`Não foi esse. Leve ${art(m.piece)} de ${m.from} para ${m.to}.`, 'not'); SD.notify('no', ''); } if (run.badK !== e.bad.join()) { run.badK = e.bad.join(); run.okT = t; } return; }
      if (t - run.okT < (e.weak ? 900 : 350)) return; run.okT = 0; run.reply = null; run.warn = ''; put(m); tr.place(s.fen, e.soft); run.phys = s.fen.split(' ')[0]; replied(m); return;
    }
    let e = tr.update(img, t); if (e.type === 'ask' && !s.lock) { const u = second(img, t, tr, e.options); if (u === true) return; if (u) e = { type: 'move', moves: [u] }; } else if (e.type === 'move' && e.moves.length === 1 && !s.lock && E.ready && E.steep(tr.corners, img.width, img.height)) { const y = peek(img, t, tr); if (!y) return; e.moves = E.agree(y.r.P, tr.hypotheses().filter(h => h.kind === 'move' || h.kind === 'none'), e.moves); }
    if (e.type === 'move' && e.moves.length === 1) {
      const u = e.moves[0];
      if (s.lock) return; const ok = attempt(u); if (ok) { if (s.fen) { tr.setPosition(s.fen); tr.accept(); run.phys = s.fen.split(' ')[0]; } } return;
    }
    if (e.type === 'illegal') { const k = e.from + e.to; if (run.warn !== k) { run.warn = k; bar(`${art(e.piece.toLowerCase()).replace(/^./, c => c.toUpperCase())} não pode ir de ${e.from} para ${e.to}. Volte a peça.`, 'not'); SD.notify('bad', 'Lance inválido'); } }
    else if (e.type === 'ask' || e.type === 'lost') { if (run.warn !== e.type) { run.warn = e.type; bar(e.type === 'lost' ? 'Perdi o tabuleiro de vista. Confira a câmera ou toque o lance na tela.' : 'Não entendi o lance. Toque nele aqui na tela.', 'not'); SD.notify('ask', 'Não entendi o lance'); } }
    else if (e.type === 'none' && run.warn) { run.warn = ''; bar(run.reply ? `Leve ${art(run.reply.piece)} de ${run.reply.from} para ${run.reply.to}.` : 'Pode jogar.'); }
  }

  /* ---------- fim da lição ---------- */
  function mark() { const d = day(new Date()); if (S.days.includes(d)) return false; S.days.push(d); S.days = S.days.slice(-400); return true; }
  function end() {
    const m = run.meta, e = run.errs, k = m.kind, l = m.l; let st = 0, xp = 0, h, t, nx = null; s = null; SD.hush(); $('lsMain').hidden = true; $('lsEnd').hidden = false; $('lsPg').style.transform = 'none';
    const first = k === 'lesson' && !S.done[l.id], pass = e <= 2;
    if (k === 'lesson') { st = e === 0 ? 3 : e <= 2 ? 2 : 1; S.done[l.id] = Math.max(st, S.done[l.id] || 0); xp = (first ? 10 : 5) + (st === 3 ? 5 : 0); nx = nextLesson(); if (nx) S.open = nx.unit.id; h = l.n; t = e === 0 ? 'Sem nenhum erro.' : `${e === 1 ? 'Um passo deu' : e + ' passos deram'} trabalho. Guardei em Rever meus erros.`; }
    if (k === 'test') { h = pass ? 'Passou na prova' : 'Ainda não'; xp = pass ? 20 : 5; t = pass ? `A unidade ${m.u.n} está toda aberta.` : `Você errou ${e} de ${run.steps.length}. Para passar, no máximo 2.`; if (pass) { S.tests[m.u.id] = true; nx = nextLesson(); if (nx) S.open = nx.unit.id; } }
    if (k === 'again') { h = 'Revisão feita'; xp = 5; t = S.wrong.length ? `Ainda ${S.wrong.length === 1 ? 'sobrou 1 passo' : `sobraram ${S.wrong.length} passos`} para rever.` : 'Não sobrou nenhum erro na lista.'; }
    if (k === 'day') { const n = run.steps.filter(x => x.puz).length; h = 'Treino feito'; xp = 20 + (e === 0 ? 10 : 0); st = e === 0 ? 3 : e <= 2 ? 2 : 1; t = `${n - Math.min(n, e)} de ${n} sem erro. Seu rating de puzzles está em ${PZ.S.r}.`; if (!m.o.extra) { m.o.done = true; PZ.S.day = m.o; PZ.save(); } }
    S.xp += xp; const newDay = mark(); save(); const n = streak(), ok = k !== 'test' || pass;
    face($('lsEPic'), ok ? 'happy' : 'hmm'); $('lsEH').textContent = h; $('lsES').innerHTML = st ? stars(st) : ''; $('lsET').textContent = t; $('lsEX').textContent = `+${xp} pontos${newDay && n > 1 ? `. ${n} dias seguidos` : ''}`;
    $('lsNext').hidden = !(nx && ok); if (nx) { $('lsNext').textContent = 'Próxima: ' + nx.n; $('lsNext').dataset.l = nx.id; } $('lsAgain').textContent = k === 'test' && !pass ? 'Tentar a prova de novo' : 'Refazer'; $('lsAgain').hidden = k === 'again'; if (k === 'day') { $('lsNext').hidden = true; $('lsAgain').textContent = 'Fazer mais um treino'; } $('lsBack').textContent = run.meta.from === 'learn' ? 'Voltar à trilha' : 'Voltar';
    if (ok) SD.notify('ok', S.narr || run.cam ? h + '. ' + t : ''); scrollTo(0, 0);
  }
  function leave() { const to = run && run.meta.from; run = s = null; SD.hush(); root.Bot.cancel(); if (to === 'puz' || to === 'setup') return K.tab(to); K.tab('learn'); const c = document.querySelector('.nd.cur'); if (c) c.scrollIntoView({ block: 'center' }); }

  /* ---------- dica para uma partida ----------
     line: melhor linha do Stockfish na posição. Devolve três níveis: ideia, peça e lance. */
  function tip(Chess, fen, ln) {
    if (!ln || !ln.pv || !ln.pv[0]) return null; const c = new Chess(fen), me = c.turn(), u = ln.pv[0]; let m; try { m = new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return null; }
    const V_ = R.VAL, bd = c.board().flat().filter(Boolean), mate = ln.mate !== undefined && (ln.mate > 0) === (me === 'w') ? Math.abs(ln.mate) : 0, nul = f => f.split(' ').map((x, i) => i === 1 ? other(me) : i === 3 ? '-' : x).join(' ');
    let hang = null; if (!c.inCheck()) for (const p of bd) if (p.color === me && p.type !== 'k') { let v = 0; try { v = R.see(Chess, nul(fen), p.square); } catch {} if (v >= (p.type === 'p' ? 1 : 2) && (!hang || v > hang.v)) hang = { v, p }; }
    const gain = m.captured ? V_[m.captured] - R.see(Chess, m.after, m.to) : 0, af = new Chess(m.after), hits = af.board().flat().filter(p => p && p.color !== me && p.type !== 'p' && af.attackers(p.square, me).includes(m.to) && (p.type === 'k' || V_[p.type] > V_[m.piece] || !af.attackers(p.square, other(me)).length)), safe = R.see(Chess, m.after, m.to) <= 0;
    const back = me === 'w' ? '1' : '8', full = +fen.split(' ')[5]; let idea;
    if (c.inCheck()) idea = 'Você está em xeque. Veja se dá para capturar quem ataca, colocar algo na frente ou fugir.';
    else if (mate) idea = mate === 1 ? 'Tem mate em um. Procure o xeque certo.' : `Tem mate em ${mate}. Comece olhando os xeques.`;
    else if (gain >= 2) idea = 'Tem uma captura que ganha material. Conte quem ataca e quem defende.';
    else if (hits.length > 1 && safe) idea = 'Existe um lance que ataca duas peças ao mesmo tempo.';
    else if (hang) idea = `Cuidado com ${art(hang.p.type)} de ${hang.p.square}, que está em perigo. Dá para defender, tirar dali ou responder com uma ameaça maior.`;
    else if (m.san.startsWith('O-O')) idea = 'O seu rei ainda está no centro. É uma boa hora para resolver isso.';
    else if (m.captured === 'p' && gain > 0) idea = 'Tem um peão para capturar sem prejuízo.';
    else if (m.captured) idea = 'Vale pensar numa troca.';
    else if (full <= 12 && (m.piece === 'n' || m.piece === 'b') && m.from[1] === back) idea = 'Você ainda tem peça parada na fileira de trás. Traga mais uma para o jogo.';
    else if (full <= 4 && m.piece === 'p') idea = 'Um peão no centro abre caminho para as outras peças.';
    else if (m.san.includes('+')) idea = 'Um xeque pode ajudar aqui.';
    else if (hits.length) idea = `Dá para atacar ${art(hits[0].type)} do adversário.`;
    else if (m.piece === 'p') idea = 'Um avanço de peão melhora a sua posição. Procure o que ganha espaço ou expulsa uma peça.';
    else if (m.piece === 'r') idea = 'Uma das suas torres pode ir para uma coluna melhor.';
    else if (m.piece === 'k') idea = full > 25 ? 'Com poucas peças, o rei também joga. Traga ele para perto da ação.' : 'O seu rei pode ficar mais seguro.';
    else idea = `Nada urgente. Procure uma casa melhor para ${m.piece === 'q' ? 'a dama' : 'as peças leves'}.`;
    return { m, levels: [idea, `Olhe para ${art(m.piece)} de ${m.from}.`, `Eu jogaria ${pt(m)}.`], arrow: m.from + m.to };
  }

  function init(core) {
    K = core; faces(K.BRASA); face($('coPic'), 'calm');
    $('learn').addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.u) { S.open = S.open === b.dataset.u || (!S.open && b.getAttribute('aria-expanded') === 'true') ? '-' : b.dataset.u; save(); drawLearn(); const n = document.querySelector(`[data-u="${b.dataset.u}"]`); n.focus({ preventScroll: true }); n.scrollIntoView({ block: 'nearest' }); }
      else if (b.dataset.t) test(b.dataset.t);
      else if (b.id === 'lnGo' && !b.dataset.l) { const t = PZ.S.day; today(!!(t && t.d === PZ.day() && t.done)); }
      else if (b.dataset.l) { if (b.getAttribute('aria-disabled')) { const sp = b.querySelector('.dim'); sp.textContent = 'Termine a anterior ou faça a prova'; return; } lesson(b.dataset.l); }
    });
    $('lnErr').onclick = again; $('today').onclick = () => { const t = PZ.S.day; today(!!(t && t.d === PZ.day() && t.done)); }; $('pzGo').onclick = () => puzzles(); $('pzMy').onclick = () => puzzles('jogo'); $('pzT').onclick = e => { const b = e.target.closest('[data-th]'); if (b) puzzles(b.dataset.th); }; $('lnCal').onclick = calibrate;
    for (const e of document.querySelectorAll('input[name=lnw],input[name=pzw]')) e.onchange = () => { S.cam = e.value === 'c'; save(); if (!S.cam) K.camOff(); const v = K.view(); K.show(v); v === 'learn' ? drawLearn() : drawWhere(); if (S.cam) { E.load(); scrollTo(0, 0); } };
    $('lnPlay').onclick = () => { const o = $('lnBox').hidden; $('lnBox').hidden = !o; $('lnPlay').setAttribute('aria-expanded', o); if (o) $('lnBox').scrollIntoView({ block: 'nearest' }); };
    const coach = () => { $('lnRn').textContent = S.rate; $('lnRt').value = S.rate; for (const n of ['coach', 'col']) { const e = document.querySelector(`input[name=ln${n}][value="${S[n]}"]`); if (e) e.checked = true; } $('lnCd').textContent = { dicas: 'Antes de cada lance seu, eu digo o que vale olhar.', feedback: 'Depois do seu lance, eu digo se foi bom e por quê. Se for ruim, você pode voltar.', ambos: 'Dica antes do lance e comentário depois.', pedir: 'Fico quieto até você tocar em Dica.' }[S.coach]; };
    $('lnRt').oninput = e => { S.rate = +e.target.value; save(); coach(); }; for (const n of ['coach', 'col']) for (const e of document.querySelectorAll(`input[name=ln${n}]`)) e.onchange = () => { S[n] = e.value; save(); coach(); }; coach();
    $('lnStart').onclick = () => { if (S.cam && !K.cam.on) { scrollTo(0, 0); return K.msg('Abra a câmera para jogar no tabuleiro, ou escolha "Na tela".', true); } K.train({ r: S.rate, c: other(S.col === 'r' ? 'wb'[Math.floor(Math.random() * 2)] : S.col), s: 'normal', m: S.coach }); camLost(); };
    $('lsB').onclick = e => { const q = e.target.closest('[data-s]'); if (q && s) tapBoard(q.dataset.s); }; $('lsQ').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) answer(b); };
    root.Arrasta($('lsB'), { vez: () => run && s && !run.cam ? $('lsB').dataset.vez || '' : '', avisa: true });
    $('lsHint').onclick = hint; $('lsX').onclick = leave; $('lsBack').onclick = leave;
    $('lsGo').onclick = () => { if (!s) return; if (s.st.t === 'say' || s.done) return next(); if (s.reset) { const e = s.errs, k = run.steps[run.i]; enter(); s.errs = e; return void k; } retry(); };
    $('lsScr').onclick = () => { if (!s || run.phase !== 'setup') return; const tr = K.cam.tr, img = K.grab(); if (!img) return; const y = run.eye; if (y && y.r) E.learn(y.r.o, V.placement(s.fen)); tr.ref ? tr.place(s.fen) : tr.first(img, s.fen); placed(); }; // quem montou garante: o leitor aprende com isso
    $('lsNext').onclick = e => lesson(e.target.dataset.l); $('lsAgain').onclick = () => { const m = run.meta; m.kind === 'day' ? today(true) : m.kind === 'test' ? test(m.u.id) : lesson(m.l.id); };
    $('lsSay').onclick = () => { S.narr = !S.narr; save(); sayBtn(); if (S.narr && s) tell($('lsT').textContent); else SD.hush(); }; const sayBtn = () => { $('lsSay').setAttribute('aria-pressed', S.narr); $('lsSay').textContent = S.narr ? 'Voz ligada' : 'Ouvir'; }; sayBtn();
    $('lsCam').onclick = () => { held = run; s = null; run = null; calib = false; K.unlock(); const v = held.meta.from === 'puz' ? 'puz' : 'learn'; K.show(v); v === 'learn' ? drawLearn() : drawWhere(); scrollTo(0, 0); };
  }
  function entry(v) { // linha do treino de hoje, na aba Jogar e na de puzzles
    $('today').hidden = !(v === 'setup' || v === 'puz'); if ($('today').hidden) return; const o = PZ.daily(), T = PZ.TH[o.t], art_ = PZ.TH_ART[o.t], n = o.k.length;
    $('tdPic').className = 'til' + (art_[0] === 'b' ? '' : ' dk'); $('tdPic').style.backgroundImage = K.pic(art_).slice(0); $('tdT').textContent = o.done ? 'Treino de hoje feito' : 'Treino de hoje'; $('tdS').textContent = o.done ? 'Toque para fazer mais um' : `${T[0]}, ${n} puzzles`; $('tdN').textContent = o.done ? '' : '+20';
  }
  // resumo do progresso para o notebook
  const info = () => { const P = root.Puz, Q = P.S, nx = nextLesson(), td = Q.day, hoje = td && td.d === P.day() && td.done; return { xp: S.xp, dias: streak(), jogou: S.days.slice(-120), licoes: Object.keys(S.done).length, total: LS.all.length, estrelas: Object.values(S.done).reduce((a, b) => a + b, 0), erros: S.wrong.length, proxima: nx ? { n: nx.n, u: nx.unit.n } : null,
    unidades: LS.units.map(u => ({ n: u.n, i: u.icon, sobre: u.about, feitas: u.lessons.filter(l => S.done[l.id]).length, total: u.lessons.length, estrelas: u.lessons.reduce((a, l) => a + (S.done[l.id] || 0), 0), prova: !!S.tests[u.id] })),
    puzzles: { r: Q.r, n: Q.n, ok: Q.ok, seguidos: Q.run, hist: Q.hist, hoje: !!hoje, tema: td && td.t && P.TH[td.t] ? P.TH[td.t][0] : '', temas: Object.entries(P.TH).filter(([k]) => Q.th[k]).map(([k, t]) => [t[0], ...Q.th[k], P.TH_ART[k]]), suas: Q.made.filter(p => p.g).length } }; };
  root.Learn = { faces: () => Object.entries(FACE).map(([k, v]) => ['f:' + k, v]), info, auto, init, frame, tip, spoken, tell, face, draw: drawLearn, where: drawWhere, leave, entry, camLost, S, get cam() { return S.cam; }, get run() { return run; }, get mid() { return !!(run && s && run.meta.kind !== 'puz' && (run.i > 0 || s.k || s.errs)); }, get from() { return run ? run.meta.from : ''; }, get step() { return s; }, get calib() { return calib; }, lesson, test, puzzles, today };
})(self);
