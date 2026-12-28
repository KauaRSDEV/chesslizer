/* Vídeos da partida. São dois: a gravação da câmera e a partida animada no tabuleiro do app.
   Os dois saem em MP4, comprimidos pelo codificador do próprio aparelho (WebCodecs), sem biblioteca e sem internet. */
(function (root) {
  const R = root.Review, enc = new TextEncoder(), US = 1e6;

  /* ---------- MP4 ---------- */
  const u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255], u16 = n => [n >> 8 & 255, n & 255], junta = l => { let n = 0; for (const x of l) n += x.length; const o = new Uint8Array(n); n = 0; for (const x of l) { o.set(x, n); n += x.length; } return o; };
  const box = (t, ...p) => { const b = junta(p.map(x => x instanceof Uint8Array ? x : Uint8Array.from(x))); return junta([u32(b.length + 8), enc.encode(t), b]); }, full = (t, v, ...p) => box(t, u32(v), ...p);
  const lista = (n, f) => { const o = new Uint8Array(n * 4), d = new DataView(o.buffer); for (let i = 0; i < n; i++) d.setUint32(i * 4, f(i)); return o; };
  /* s: [{ n: bytes, k: quadro completo, d: duração em ms }]; dados: pedaços do vídeo na mesma ordem */
  function mp4({ w, h, codec, desc, s, dados }) {
    const N = s.length, dur = s.reduce((a, x) => a + x.d, 0), bytes = s.reduce((a, x) => a + x.n, 0), mat = [...u32(65536), ...u32(0), ...u32(0), ...u32(0), ...u32(65536), ...u32(0), ...u32(0), ...u32(0), ...u32(0x40000000)], zeros = n => new Uint8Array(n), tt = [];
    for (const x of s) { const u = tt[tt.length - 1]; if (u && u[1] === x.d) u[0]++; else tt.push([1, x.d]); } const keys = s.map((x, i) => x.k ? i + 1 : 0).filter(Boolean), avc = codec.startsWith('avc1');
    let conf; if (avc) conf = box('avcC', new Uint8Array(desc)); else { const p = codec.split('.').map(Number); conf = full('vpcC', 1 << 24, [p[1] || 0, p[2] || 31, 8 << 4 | 1 << 1, 1, 1, 1, 0, 0]); }
    const entry = box(avc ? 'avc1' : 'vp09', zeros(6), u16(1), zeros(16), u16(w), u16(h), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(65535), conf);
    const monta = off => box('moov', full('mvhd', 0, u32(0), u32(0), u32(1000), u32(dur), u32(65536), u16(256), zeros(10), mat, zeros(24), u32(2)),
      box('trak', full('tkhd', 3, u32(0), u32(0), u32(1), u32(0), u32(dur), zeros(8), u16(0), u16(0), u16(0), u16(0), mat, u32(w * 65536), u32(h * 65536)),
        box('mdia', full('mdhd', 0, u32(0), u32(0), u32(1000), u32(dur), u16(0x55c4), u16(0)), full('hdlr', 0, u32(0), enc.encode('vide'), zeros(12), enc.encode('Video\0')),
          box('minf', full('vmhd', 1, zeros(8)), box('dinf', full('dref', 0, u32(1), full('url ', 1))),
            box('stbl', full('stsd', 0, u32(1), entry), full('stts', 0, u32(tt.length), lista(tt.length * 2, i => tt[i >> 1][i & 1])), full('stss', 0, u32(keys.length), lista(keys.length, i => keys[i])),
              full('stsc', 0, u32(1), u32(1), u32(N), u32(1)), full('stsz', 0, u32(0), u32(N), lista(N, i => s[i].n)), full('stco', 0, u32(1), u32(off)))))));
    const ini = box('ftyp', enc.encode('isom'), u32(512), enc.encode('isomiso2' + (avc ? 'avc1' : 'vp09') + 'mp41')), off = ini.length + monta(0).length + 8;
    return new Blob([ini, monta(off), Uint8Array.from(u32(bytes + 8)), enc.encode('mdat'), ...dados], { type: 'video/mp4' });
  }

  /* outra velocidade é só trocar a escala de tempo gravada no cabeçalho, nada é comprimido de novo */
  const acelera = (b, k) => k === 1 ? b : new Blob([b.slice(0, 60), Uint8Array.from(u32(1000 * k)), b.slice(64, 276), Uint8Array.from(u32(1000 * k)), b.slice(280)], { type: 'video/mp4' });

  /* ---------- codificador: o do aparelho primeiro, que quase não gasta ---------- */
  let semHw = false; // vira verdade se o codificador do aparelho falhar; daí em diante vai o de software
  async function escolhe(w, h, bitrate, fps, leve) {
    if (!root.VideoEncoder || !root.VideoFrame) return null; const mb = Math.ceil(w / 16) * Math.ceil(h / 16), nv = mb <= 1620 ? '1e' : mb <= 3600 ? '1f' : '28';
    for (const codec of [`avc1.42e0${nv}`, `avc1.4200${nv}`, 'vp09.00.31.08']) for (const hw of semHw ? ['prefer-software', 'no-preference'] : ['prefer-hardware', 'no-preference']) { // H.264 abre em qualquer lugar, então vem antes
      const c = { codec, width: w, height: h, bitrate, framerate: fps, latencyMode: leve ? 'realtime' : 'quality', hardwareAcceleration: hw }; if (codec[0] === 'a') c.avc = { format: 'avc' };
      try { const r = await VideoEncoder.isConfigSupported(c); if (r.supported) return { c, hw: hw === 'prefer-hardware' }; } catch { }
    } return null;
  }
  /* sai(chunk em bytes, é quadro completo, instante em µs, descrição) */
  function codifica(cfg, sai, erro) { let desc = null; const e = new VideoEncoder({ output: (c, m) => { if (m && m.decoderConfig && m.decoderConfig.description) desc = new Uint8Array(m.decoderConfig.description.slice ? m.decoderConfig.description.slice(0) : m.decoderConfig.description); const b = new Uint8Array(c.byteLength); c.copyTo(b); sai(b, c.type === 'key', c.timestamp, desc); }, error: erro }); e.configure(cfg.c); return e; }

  /* ---------- partida animada ---------- */
  const W = 832, H_ = 1040, B = 768, X0 = 40, Y0 = 88, C = B / 8, COR = { bg: '#161513', deep: '#0f0e0d', ink: '#efe9de', dim: '#b3aca0', mute: '#938b80', gold: '#d9a648', tile: '#cfc1ae', slate: '#4a5157' }, GOT = "'Grenze Gotisch',Grenze,serif", TXT = 'Grenze,Georgia,serif';
  const RITMO = { rapido: 0.7, normal: 1.15, lento: 2 }, DESTAQUE = ['brilliant', 'great', 'miss', 'mistake', 'blunder'], easing = x => 1 - Math.pow(1 - x, 4), VAL = R.VAL;
  const casas = fen => { const o = []; for (const c of fen.split(' ')[0].replace(/\//g, '')) if (c > '0' && c < '9') for (let i = 0; i < +c; i++) o.push(''); else o.push(c); return o; }, idx = q => (8 - q[1]) * 8 + q.charCodeAt(0) - 97, img = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
  let arte = null; // desenhos prontos no tamanho certo, uma vez só
  async function artes(P) {
    if (arte) return arte; const pc = {}, k = Math.round(C * 1.08); await Promise.all(Object.entries(P.pecas).map(async ([n, s]) => { const i = await img('data:image/svg+xml,' + encodeURIComponent(s)), c = document.createElement('canvas'); c.width = c.height = k; c.getContext('2d').drawImage(i, 0, 0, k, k); pc[n] = c; }));
    const tab = document.createElement('canvas'); tab.width = tab.height = B; tab.getContext('2d').drawImage(await img(P.tabuleiro), 0, 0, B, B); const marca = await img('data:image/svg+xml,' + encodeURIComponent(P.marca.includes('xmlns') ? P.marca : P.marca.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="124" height="124"'))); try { await Promise.all([document.fonts.load("500 40px 'Grenze Gotisch'"), document.fonts.load('500 30px Grenze'), document.fonts.load('400 24px Grenze')]); } catch { } return arte = { pc, tab, marca, k };
  }
  /* d: a partida no formato que o celular manda para o notebook; o: { gira, notas, ritmo } */
  const marca_ = (c, k, x, y, r, cor) => { const g = R.CLASSES[k], tr = R.TR[k]; c.fillStyle = c.strokeStyle = cor; if (!tr) { c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(g.mark, x, y + 1); return; } c.save(); c.translate(x - r, y - r); c.scale(r / 12, r / 12); c.lineCap = c.lineJoin = 'round'; c.lineWidth = k === 'best' ? 1 : k === 'book' ? 2.2 : 3.2; const p = new Path2D(tr); if (k === 'best') c.fill(p); c.stroke(p); c.restore(); };
  async function cine(d, o, P) {
    const A = await artes(P), n = d.lances.length, notas = o.notas !== false, fen = i => i ? d.lances[i - 1].a : d.ini, vira = d.ini.split(' ')[1] === 'b' ? 1 : 0, passo = RITMO[o.ritmo] || RITMO.normal, T = [0]; let t = 1;
    for (let i = 1; i <= n; i++) { T[i] = t; t += passo * (notas && DESTAQUE.includes(d.lances[i - 1].g) ? 1.7 : 1); } const fim = t, dur = t + 3, base = document.createElement('canvas'); base.width = W; base.height = H_; const bx = base.getContext('2d'); let pronto = -2;
    const xy = i => { let x = i % 8, y = i >> 3; if (o.gira) { x = 7 - x; y = 7 - y; } return [X0 + x * C, Y0 + y * C]; }, peca = (c, p, x, y) => c.drawImage(A.pc[(p < 'a' ? 'w' : 'b') + p.toUpperCase()], x - C * 0.04, y - C * 0.027), corta = (c, s, max) => { while (s.length > 3 && c.measureText(s).width > max) s = s.slice(0, -2) + '…'; return s; };
    function jogador(c, cor, y, i) {
      c.textBaseline = 'middle'; c.textAlign = 'left'; c.font = '500 32px ' + TXT; c.fillStyle = COR.ink; const nome = corta(c, cor === 'w' ? d.nomes.w : d.nomes.b, 300); c.fillText(nome, X0, y); let x = X0 + c.measureText(nome).width + 20; const got = { q: 0, r: 0, b: 0, n: 0, p: 0 }; let v = 0;
      for (const q of fen(i).split(' ')[0]) if (/[a-z]/i.test(q)) v += (q < 'a' ? 1 : -1) * VAL[q.toLowerCase()]; for (let k = 0; k < i; k++) { const m = d.lances[k]; if (m.c === cor && m.k) got[m.k]++; } const l = Object.entries(got).filter(e => e[1]); if (l.length) { let w = 12; for (const [, q] of l) w += q * 18 + 10; c.fillStyle = COR.tile; c.beginPath(); c.roundRect(x, y - 18, w + 6, 36, 6); c.fill(); let z = x + 4; for (const [k, q] of l) { for (let j = 0; j < q; j++) { c.drawImage(A.pc[(cor === 'w' ? 'b' : 'w') + k.toUpperCase()], z, y - 17, 32, 32); z += 18; } z += 10; } x += w + 20; }
      const adv = cor === 'w' ? v : -v; if (adv > 0) { c.fillStyle = COR.gold; c.font = '500 28px ' + TXT; c.fillText('+' + adv, x, y); }
    }
    function fundo(i) { // tudo que fica parado durante um lance
      if (pronto === i) return; pronto = i; const c = bx, m = i > 0 ? d.lances[i - 1] : null; c.fillStyle = COR.bg; c.fillRect(0, 0, W, H_); c.drawImage(A.tab, X0, Y0); const pl = casas(fen(i));
      if (m) { c.fillStyle = 'rgba(217,166,72,.5)'; for (const q of [m.f, m.t]) { const [x, y] = xy(idx(q)); c.fillRect(x + 3, y + 3, C - 6, C - 6); } } const vez = fen(i).split(' ')[1], rei = pl.indexOf(vez === 'w' ? 'K' : 'k'), xq = m && /[+#]$/.test(m.s); if (xq && rei >= 0) { const [x, y] = xy(rei); c.fillStyle = 'rgba(200,64,54,.62)'; c.fillRect(x + 3, y + 3, C - 6, C - 6); }
      c.font = '500 20px ' + TXT; c.textBaseline = 'alphabetic'; for (let k = 0; k < 8; k++) { c.fillStyle = COR.mute; c.textAlign = 'center'; c.fillText('abcdefgh'[o.gira ? 7 - k : k], X0 + k * C + C / 2, Y0 + B + 20); c.fillText(String(o.gira ? k + 1 : 8 - k), X0 + B + 14, Y0 + k * C + C / 2 + 6); }
      const alvo = m ? idx(m.t) : -1; pl.forEach((p, k) => { if (p && k !== alvo) peca(c, p, ...xy(k)); });
      jogador(c, o.gira ? 'w' : 'b', 48, i); jogador(c, o.gira ? 'b' : 'w', 900, i);
      c.drawImage(A.marca, W - 196, 966, 36, 36); c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillStyle = COR.mute; c.font = '500 28px ' + GOT; c.fillText('Chesslizer', W - 152, 985);
      if (m) { const k = i - 1 + vira; c.font = '400 28px ' + TXT; c.fillStyle = COR.mute; const num = Math.floor(k / 2) + 1 + (k % 2 ? '…' : '.'); c.fillText(num, X0, 985); let x = X0 + c.measureText(num).width + 12; c.font = '500 44px ' + GOT; c.fillStyle = COR.ink; c.fillText(m.s, x, 982); x += c.measureText(m.s).width + 20; const g = notas && m.g && R.CLASSES[m.g]; if (g) { c.font = '500 24px ' + TXT; const w = c.measureText(g.name).width + 56, cor = g.dark ? '#24140a' : '#fff'; c.fillStyle = g.color; c.beginPath(); c.roundRect(x, 966, w, 38, 6); c.fill(); marca_(c, m.g, x + 24, 985, 12, cor); c.textAlign = 'left'; c.fillStyle = cor; c.fillText(g.name, x + 44, 986); } }
      else { c.font = '400 28px ' + TXT; c.fillStyle = COR.dim; c.textAlign = 'left'; c.fillText(corta(c, d.abertura || (d.montada ? 'Posição montada' : 'Posição inicial'), 520), X0, 985); }
    }
    function draw(c, t) {
      t = Math.max(0, Math.min(dur, t)); let i = 0; while (i < n && t >= T[i + 1]) i++; fundo(i); c.drawImage(base, 0, 0); const m = i ? d.lances[i - 1] : null, dt = t - T[i], s = i ? easing(Math.min(1, dt / 0.24)) : 1;
      if (notas) { const a = d.v[Math.max(0, i - 1)] ?? 50, b = d.v[i] ?? a, v = (a + (b - a) * s) / 100, k = o.gira ? 1 - v : v; c.fillStyle = COR.deep; c.fillRect(12, Y0, 14, B); c.fillStyle = COR.tile; if (o.gira) c.fillRect(12, Y0, 14, B * v); else c.fillRect(12, Y0 + B * (1 - k), 14, B * k); }
      if (m) { const a = xy(idx(m.f)), b = xy(idx(m.t)), p = casas(m.a)[idx(m.t)], x = a[0] + (b[0] - a[0]) * s, y = a[1] + (b[1] - a[1]) * s; if (s < 1 && m.k) peca(c, m.c === 'w' ? m.k : m.k.toUpperCase(), ...b); if (p) peca(c, p, x, y);
        const g = notas && m.g && R.CLASSES[m.g], z = Math.min(1, Math.max(0, (dt - 0.2) / 0.16)); if (g && z > 0) { const r = 19 * easing(z), cx = Math.min(X0 + B - 14, b[0] + C - 8), cy = Math.max(Y0 + 14, b[1] + 8); c.beginPath(); c.arc(cx, cy, r + 2.5, 0, 7); c.fillStyle = COR.ink; c.fill(); c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fillStyle = g.color; c.fill(); if (z > 0.5) { c.font = '500 22px ' + TXT; marca_(c, m.g, cx, cy, 13, g.dark ? '#24140a' : '#fff'); } } }
      if (t >= fim) { // placar
        const a = easing(Math.min(1, (t - fim) / 0.36)), y = Y0 + B / 2; c.globalAlpha = a; c.fillStyle = 'rgba(15,14,13,.86)'; c.fillRect(X0, Y0, B, B); c.textAlign = 'center'; c.textBaseline = 'middle'; const cx = X0 + B / 2; c.fillStyle = COR.ink; c.font = '500 72px ' + GOT; const ven = d.res === '1-0' ? 'w' : d.res === '0-1' ? 'b' : '', nv = ven && d.nomes[ven]; c.fillText(corta(c, d.res === '1/2-1/2' ? 'Empate' : !ven ? 'Partida em aberto' : nv === 'Brancas' || nv === 'Pretas' ? `Vitória das ${nv.toLowerCase()}` : nv === 'Você' ? 'Vitória sua' : `${nv} venceu`, B - 60), cx, y - 150);
        c.font = '400 32px ' + TXT; c.fillStyle = COR.dim; const ult = n ? d.lances[n - 1].s : ''; c.fillText(ult.endsWith('#') ? `Xeque-mate em ${Math.ceil((n + vira) / 2)} lances` : `${Math.ceil((n + vira) / 2)} lances`, cx, y - 88);
        const pr = notas && d.prec; if (pr && pr.w != null && pr.b != null) { c.fillText('Precisão', cx, y + 36); for (const [k, x] of [['w', cx - 220], ['b', cx + 220]]) { c.font = '500 32px ' + TXT; c.fillStyle = COR.ink; c.fillText(corta(c, d.nomes[k], 220), x, y + 0); c.font = '500 84px ' + GOT; c.fillStyle = k === ven ? COR.gold : COR.ink; c.fillText(pr[k].toFixed(1).replace('.', ','), x, y + 72); c.font = '400 32px ' + TXT; c.fillStyle = COR.dim; } } c.globalAlpha = 1;
      }
    }
    /* instantes que valem um quadro: muitos enquanto a peça anda, quase nenhum com tudo parado */
    function quadros() { const q = [0, 0.5]; for (let i = 1; i <= n; i++) { const a = T[i], b = T[i + 1] || fim; for (let k = 0; k < 12; k++) q.push(a + k / 30); for (let x = a + 0.65; x < b - 0.1; x += 0.3) q.push(x); } for (let k = 0; k < 12; k++) q.push(fim + k / 30); for (let x = fim + 0.7; x < dur - 0.1; x += 0.3) q.push(x); return q; }
    const lanceEm = t => { let i = 0; while (i < n && t >= T[i + 1]) i++; return i; }; return { W, H: H_, dur, draw, quadros, lanceEm, em: i => T[Math.max(0, Math.min(n, i))] + (i ? 0.4 : 0) };
  }
  async function animado(d, o, P, anda, para) { const era = semHw; try { return await comprime(d, o, P, anda, para); } catch (e) { if (era || e.message === 'sem codificador') throw e; semHw = true; return comprime(d, o, P, anda, para); } }
  async function comprime(d, o, P, anda, para) { // devolve o MP4
    const c = await cine(d, o, P), cfg = await escolhe(W, H_, 2200000, 30, false); if (!cfg) throw Error('sem codificador'); const cv = document.createElement('canvas'); cv.width = W; cv.height = H_; const x = cv.getContext('2d'), q = c.quadros(), s = [], dados = []; let desc = null, err = null;
    const e = codifica(cfg, (b, k, t, ds) => { desc = ds; s.push({ n: b.length, k, t }); dados.push(b); }, z => { err = z; });
    for (let i = 0; i < q.length; i++) { if (err) throw err; if (para && para()) { e.close(); return null; } c.draw(x, q[i]); const f = new VideoFrame(cv, { timestamp: Math.round(q[i] * US) }); e.encode(f, { keyFrame: i % 90 === 0 }); f.close(); while (e.encodeQueueSize > 4 && !err) await new Promise(r => setTimeout(r, 4)); if (i % 12 === 0) { anda && anda(i / q.length); await new Promise(r => setTimeout(r, 0)); } }
    await e.flush(); e.close(); if (err) throw err; tempos(s, c.dur * US); anda && anda(1); return mp4({ w: W, h: H_, codec: cfg.c.codec, desc, s, dados });
  }
  const tempos = (s, fim) => { let ant = 0; s.forEach((x, i) => { const p = Math.round((i + 1 < s.length ? s[i + 1].t : Math.max(fim, x.t + 400000)) / 1000); x.d = Math.max(1, p - ant); ant += x.d; }); return s; };

  /* ---------- gravação da câmera ----------
     Aproveita a imagem que o app já lê do tabuleiro, até 8 por segundo e só quando algo se mexe. Parado, guarda uma a cada 2 segundos.
     Vai para o banco do app em pedaços, para não encher a memória e não perder tudo se o app fechar. */
  const GUARDA = 3; let bd = null;
  const abre = () => bd || (bd = new Promise((ok, no) => { const r = indexedDB.open('chesslizer-video', 1); r.onupgradeneeded = () => { r.result.createObjectStore('rec', { keyPath: 'id' }); r.result.createObjectStore('pc', { keyPath: ['id', 'n'] }); }; r.onsuccess = () => ok(r.result); r.onerror = () => { bd = null; no(r.error); }; }));
  const tx = async (l, m, f) => { const b = await abre(); return new Promise((ok, no) => { const t = b.transaction(l, m); let r; t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error); r = f(...l.map(n => t.objectStore(n))); }); };
  const faixa = id => IDBKeyRange.bound([id, 0], [id, 1e9]);
  const Rec = {
    on: false, meta: null, e: null, pend: [], psz: 0, t0: 0, ult: -1e9, mov: -1e9, base: 0, ant: null, kf: 0, pula: 0, gravando: Promise.resolve(), vez: 0,
    async begin(id, info) {
      await this.end(); const v = ++this.vez; if (!root.VideoEncoder || !root.indexedDB) return false; try { const q = navigator.storage && navigator.storage.estimate && await navigator.storage.estimate(); if (q && q.quota - q.usage < 3e8) return false; } catch { }
      let m = null; try { m = await tx(['rec'], 'readonly', s => s.get(id)); } catch { return false; } if (v !== this.vez) return false; this.meta = m || { id, em: Date.now(), n: 0, bytes: 0, dur: 0, marcas: [], w: 0, h: 0, codec: '', desc: null, info }; this.meta.info = info; this.base = m ? m.dur + 400000 : 0; Object.assign(this, { on: true, e: null, pend: [], psz: 0, t0: 0, ult: -1e9, mov: performance.now(), ant: null, kf: 0, pula: 0, err: false }); return true;
    },
    // uma amostra de pontos basta para saber se tem mão ou peça andando
    // compara com a imagem de até 0,3 s atrás, para pegar também o gesto lento
    mexeu(img, now) { const troca = !this.ant || now - this.at > 300; if (troca) this.at = now; const N = 700, D = img.data, st = Math.floor(D.length / 4 / N) * 4 + 4, a = this.ant || new Uint8Array(N), novo = !this.ant; let n = 0; for (let i = 0, k = 0; i < N && k < D.length; i++, k += st) { const v = D[k] + D[k + 1] * 2 + D[k + 2] >> 2; if (Math.abs(v - a[i]) > 16) n++; if (troca) a[i] = v; } this.ant = a; return novo || n > 6; },
    async liga(w, h) { this.e = 'abrindo'; const v = this.vez, c = await escolhe(w, h, 500000, 8, true); if (v !== this.vez || !this.on) return; if (!c) { this.on = false; this.e = null; return; } this.hw = c.hw; const M = this.meta; this.w = w; this.h = h; this.cod = c.c.codec; this.e = codifica(c, (b, k, t, ds) => { if (v !== this.vez) return; if (!M.codec || (ds && M.desc && ds.join() !== M.desc.join()) || M.w !== w || M.h !== h || M.codec !== this.cod) this.novo(M, w, h, ds); this.pend.push({ b, k, t }); this.psz += b.length; M.dur = t; if (this.psz > 400000 || this.pend.length > 160) this.grava(); }, () => { if (v !== this.vez) return; this.e = null; if (this.hw && !semHw) semHw = true; else { this.err = true; this.on = false; } }); this.gv = performance.now(); },
    novo(M, w, h, ds) { if (M.n) { const id = M.id; this.gravando = this.gravando.then(() => tx(['pc'], 'readwrite', s => s.delete(faixa(id)))).catch(() => { }); M.n = 0; M.bytes = 0; M.marcas = []; } Object.assign(M, { w, h, codec: this.cod, desc: ds }); },
    frame(cv, img, now) {
      if (!this.on || this.meta.bytes > 6e8) return; const mv = this.mexeu(img, now); if (mv) this.mov = now; const vivo = now - this.mov < 900; if (now - this.ult < (vivo ? this.hw === false ? 240 : 115 : 2000)) return; const w = cv.width & ~15, h = cv.height & ~15; if (!this.e) { this.liga(w, h); return; } if (typeof this.e === 'string') return; if (this.w !== w || this.h !== h) { try { this.e.close(); } catch { } this.e = null; return; }
      if (this.e.encodeQueueSize > 2) { if (++this.pula > 60) { this.on = false; this.end(); } return; } this.pula = 0; if (!this.t0) this.t0 = now; this.ult = now; const ts = this.base + Math.round((now - this.t0) * 1000);
      try { const f = new VideoFrame(cv, { timestamp: ts, visibleRect: { x: (cv.width - w) >> 1 & ~1, y: (cv.height - h) >> 1 & ~1, width: w, height: h } }), k = now - this.kf > 12000; if (k) this.kf = now; this.e.encode(f, { keyFrame: k }); f.close(); if (now - this.gv > 20000) { this.gv = now; this.grava(); } } catch { this.on = false; }
    },
    agora() { return this.t0 ? this.base + Math.round((performance.now() - this.t0) * 1000) : this.base; },
    lance(n) { if (!this.on || !this.meta) return; const l = this.meta.marcas; while (l.length && l[l.length - 1][0] >= n) l.pop(); l.push([n, this.agora()]); }, volta(n) { if (this.meta) this.meta.marcas = this.meta.marcas.filter(m => m[0] <= n); },
    grava() { if (!this.pend.length || !this.meta) return this.gravando; const M = this.meta, l = this.pend, n = M.n++; this.pend = []; M.bytes += this.psz; this.psz = 0; const v = { id: M.id, n, b: new Blob(l.map(x => x.b)), s: l.map(x => [x.b.length, x.k ? 1 : 0, x.t]) }, c = { ...M, marcas: M.marcas.slice() }; return this.gravando = this.gravando.then(() => tx(['rec', 'pc'], 'readwrite', (r, p) => { p.put(v); return r.put(c); })).catch(() => { this.on = false; }); },
    async end() { this.on = false; const e = this.e; this.e = null; if (e && typeof e !== 'string') { try { if (e.state === 'configured') await e.flush(); } catch { } try { e.close(); } catch { } } if (this.meta && (this.pend.length || this.meta.n)) { if (!this.pend.length) { const c = { ...this.meta, marcas: this.meta.marcas.slice() }; this.gravando = this.gravando.then(() => tx(['rec'], 'readwrite', r => r.put(c))).catch(() => { }); } else this.grava(); await this.gravando; this.poda(); } this.meta = null; this.vez++; },
    async poda() { try { const l = (await this.todas()).sort((a, b) => b.em - a.em); for (const x of l.slice(GUARDA)) await this.apaga(x.id); } catch { } },
    todas: () => tx(['rec'], 'readonly', s => s.getAll()), tem: async id => { try { const m = id && await tx(['rec'], 'readonly', s => s.get(id)); return m && m.n ? m : null; } catch { return null; } },
    apaga: id => tx(['rec', 'pc'], 'readwrite', (r, p) => { p.delete(faixa(id)); return r.delete(id); }),
    /* o vídeo pronto. Sem as pausas, é o mesmo vídeo com outro relógio: nada é comprimido de novo */
    async filme(id, semPausa) {
      const M = await this.tem(id); if (!M) return null; const P = await tx(['pc'], 'readonly', (p) => p.getAll(faixa(id))), s = P.flatMap(x => x.s.map(([n, k, t]) => ({ n, k: !!k, t }))); if (!s.length) return null; const z = s[0].t; for (const x of s) x.t -= z; tempos(s, M.dur - z);
      let ac = 0; const mapa = []; let velho = 0, novo = 0; for (const x of s) { mapa.push([velho, novo]); velho += x.d; if (semPausa) { if (x.d >= 1200) { const d = ac < 1200 ? Math.min(x.d, 600) : 10; ac += d; x.d = d; } else ac = 0; } novo += x.d; }
      const marcas = M.marcas.map(([n, t]) => { const q = (t - z) / 1000; let i = mapa.findIndex(m => m[0] > q); i = (i < 0 ? mapa.length : i) - 1; return [n, Math.max(0, mapa[Math.max(0, i)][1]) / 1000]; }); return { blob: mp4({ w: M.w, h: M.h, codec: M.codec, desc: M.desc, s, dados: P.map(x => x.b) }), dur: novo / 1000, marcas, w: M.w, h: M.h, em: M.em };
    }
  };

  /* ---------- a tela dos vídeos, igual no celular e no notebook ----------
     H: { arte: {pecas, tabuleiro, marca}, partida(), gira(), camera(): dados da gravação ou null, filme(semPausa, anda), salva(blob, nome, anda): texto, envia?() , onde: 'no celular' } */
  const ICO = { play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3" fill="none"/>' }, ico = k => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">${ICO[k]}</svg>`, mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const seg = (n, nome, l) => `<div class="seg" role="radiogroup" aria-label="${nome}">${l.map(([v, t], i) => `<label><input type="radio" name="${n}" value="${v}"${i ? '' : ' checked'}><span>${t}</span></label>`).join('')}</div>`;
  function painel(raiz, H) {
    raiz.innerHTML = `${seg('fmq', 'Qual vídeo', [['a', 'Partida animada'], ['c', 'Gravação da câmera']])}
<div class="fm-tela"><canvas width="${W}" height="${H_}"></canvas><video playsinline muted hidden></video><p class="fm-vazio dim fraco" hidden></p></div>
<div class="fm-ctl"><button class="fm-play" aria-label="Tocar">${ico('play')}</button><input type="range" class="fm-pos" min="0" max="1000" value="0" aria-label="Posição no vídeo"><output class="fm-t">0:00</output></div>
<div class="fm-op" data-q="a">${seg('fmr', 'Ritmo', [['normal', 'Normal'], ['rapido', 'Rápido'], ['lento', 'Lento']])}<label class="sw liga"><input type="checkbox" class="fm-n" checked><span>Mostrar as notas dos lances</span></label></div>
<div class="fm-op" data-q="c" hidden>${seg('fmv', 'Velocidade', [['1', '1×'], ['2', '2×'], ['4', '4×'], ['8', '8×']])}<label class="sw liga"><input type="checkbox" class="fm-p" checked><span>Pular o tempo em que ninguém mexe</span></label></div>
<div class="row linha"><button class="go ouro grow cresce fm-s">Salvar ${H.onde}</button><button class="fm-e" hidden>Compartilhar</button></div><p class="fm-m dim fraco" aria-live="polite"></p>`;
    const q = s => raiz.querySelector(s), cv = q('canvas'), cx = cv.getContext('2d'), vd = q('video'), val = n => (raiz.querySelector(`input[name=${n}]:checked`) || {}).value, diz = t => { q('.fm-m').textContent = t || ''; }; let c = null, t = 0, toca = false, raf = 0, ant = 0, aberto = false, fazendo = 0, cam = null, url = '', aut = 0, chave = '';
    const qual = () => val('fmq'), vel = () => +val('fmv') || 1, dur = () => qual() === 'a' ? (c ? c.dur : 0) : (cam ? cam.dur / vel() : 0), opc = () => ({ gira: H.gira(), notas: q('.fm-n').checked, ritmo: val('fmr') });
    function barra() { const a = qual() === 'a', x = a ? t : vd.currentTime; if (document.activeElement !== q('.fm-pos') || toca) q('.fm-pos').value = dur() ? Math.round(1000 * x / dur()) : 0; q('.fm-t').textContent = `${mmss(x)} de ${mmss(dur())}`; const p = a ? toca : !vd.paused; if (q('.fm-play').v !== p) { q('.fm-play').v = p; q('.fm-play').innerHTML = ico(p ? 'pause' : 'play'); q('.fm-play').setAttribute('aria-label', p ? 'Pausar' : 'Tocar'); } }
    function passo(n) { raf = 0; if (!toca || !c || !aberto) return; t += Math.min(0.1, (n - ant) / 1000); ant = n; if (t >= c.dur) { t = c.dur; toca = false; } c.draw(cx, t); barra(); if (toca) raf = requestAnimationFrame(passo); }
    const play = v => { toca = v; ant = performance.now(); if (v && c && t >= c.dur) t = 0; if (v && !raf) raf = requestAnimationFrame(passo); barra(); };
    async function monta() { const v = ++aut, k = t; const n = await cine(H.partida(), opc(), H.arte); if (v !== aut || !aberto) return; const i = c ? c.lanceEm(k) : -1; c = n; t = i > 0 ? c.em(i) : Math.min(k, c.dur); c.draw(cx, t); barra(); }
    function larga() { vd.pause(); vd.removeAttribute('src'); vd.load(); if (url) URL.revokeObjectURL(url); url = ''; }
    function poe(p) { const toc = !vd.paused; larga(); url = URL.createObjectURL(cam.pronto = acelera(cam.blob, vel())); vd.src = url; if (p) vd.currentTime = p * dur(); if (toc) vd.play().catch(() => { }); }
    async function camera() { // só busca a gravação quando alguém pede para ver
      const sp = q('.fm-p').checked, k = String(sp); if (cam && cam.k === k) return; const v = ++aut, info = await H.camera(); if (v !== aut) return; const vz = q('.fm-vazio'); if (!info) { cam = null; larga(); vd.hidden = true; vz.hidden = false; vz.textContent = H.semCamera || 'Esta partida não tem gravação da câmera.'; q('.fm-s').disabled = true; return barra(); }
      vz.hidden = false; vz.textContent = 'Preparando o vídeo…'; vd.hidden = true; q('.fm-s').disabled = true; let f = null; try { f = await H.filme(sp, p => { if (v === aut) vz.textContent = `Trazendo do celular: ${Math.round(p * 100)}%`; }); } catch (e) { console.error(e); } if (v !== aut || !aberto) return; if (!f) { vz.textContent = 'Não consegui abrir a gravação.'; return; }
      cam = { ...f, k }; poe(0); vd.hidden = false; vz.hidden = true; q('.fm-s').disabled = false; barra();
    }
    function troca() { const a = qual() === 'a'; play(false); vd.pause(); cv.hidden = !a; for (const e of raiz.querySelectorAll('.fm-op')) e.hidden = e.dataset.q !== (a ? 'a' : 'c'); q('.fm-e').hidden = true; diz(''); if (a) { q('.fm-vazio').hidden = true; vd.hidden = true; q('.fm-s').disabled = false; monta(); } else camera(); barra(); }
    raiz.addEventListener('change', e => { const n = e.target.name; if (n === 'fmq') troca(); else if (n === 'fmr' || e.target.className === 'fm-n') monta(); else if (n === 'fmv') { if (cam) { poe(vd.duration ? vd.currentTime / vd.duration : 0); barra(); } } else if (e.target.className === 'fm-p') camera(); });
    q('.fm-play').onclick = () => { if (qual() === 'a') play(!toca); else if (cam) vd.paused ? vd.play().catch(() => { }) : vd.pause(); }; q('.fm-pos').oninput = e => { const x = e.target.value / 1000 * dur(); if (qual() === 'a') { t = x; if (c) c.draw(cx, t); } else if (cam) vd.currentTime = x; barra(); }; cv.onclick = vd.onclick = () => q('.fm-play').click(); for (const k of ['timeupdate', 'play', 'pause', 'ended', 'loadedmetadata']) vd.addEventListener(k, barra);
    const nome = () => { const d = H.partida(), x = s => s.normalize('NFD').replace(/[^\w -]/g, ''); return `Chesslizer ${x(d.nomes.w)} x ${x(d.nomes.b)} ${new Date().toISOString().slice(0, 10)}${qual() === 'a' ? '' : ' camera'}.mp4`; };
    q('.fm-s').onclick = async () => {
      if (fazendo) { fazendo = -1; return; } fazendo = 1; const b = q('.fm-s'), era = b.textContent, a = qual() === 'a'; q('.fm-e').hidden = true; play(false); vd.pause(); for (const e of raiz.querySelectorAll('.seg input,.fm-op input')) e.disabled = true; b.textContent = 'Cancelar';
      try { const v = a ? await animado(H.partida(), opc(), H.arte, p => diz(`Montando o vídeo: ${Math.round(p * 100)}%`), () => fazendo < 0) : cam.pronto; if (!v) diz('Cancelado'); else { diz('Salvando…'); const r = await H.salva(v, nome(), p => diz(`Salvando: ${Math.round(p * 100)}%`)); diz(r.x); q('.fm-e').hidden = !(r.ok && H.envia); } } catch (e) { console.error(e); diz(e && e.message === 'sem codificador' ? 'Este aparelho não consegue montar vídeos.' : 'Não consegui montar o vídeo.'); }
      fazendo = 0; b.textContent = era; for (const e of raiz.querySelectorAll('.seg input,.fm-op input')) e.disabled = false;
    };
    q('.fm-e').onclick = () => H.envia && H.envia();
    return { abre() { aberto = true; const k = H.partida().pgn; if (k !== chave) { chave = k; t = 0; c = null; cam = null; larga(); } troca(); }, fecha() { aberto = false; if (fazendo) fazendo = -1; play(false); larga(); cam = null; aut++; } };
  }
  root.Filme = { mp4, escolhe, cine, animado, Rec, RITMO, painel, acelera, get pode() { return !!(root.VideoEncoder && root.VideoFrame); } };
})(self);
