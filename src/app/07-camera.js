/* ---------- câmera ---------- */
const vid = $('vid');
const cv = document.createElement('canvas');
const cx = cv.getContext('2d', { willReadFrequently: true });
const tr = new V.Tracker(Chess);
let stream = null;
let corners = null;
let camOn = false;
let editing = false;
let lock = null;
let vw = 0;
let vh = 0;

function msg(t, bad) {
  $('msg').textContent = t || '';
  $('msg').classList.toggle('bad', !!bad);
}

function grab() {
  const w = vid.videoWidth;
  const h = vid.videoHeight;
  if (!w || vid.readyState < 2) return null;
  const k = Math.min(1, 960 / Math.max(w, h));
  const W = Math.round(w * k);
  const H = Math.round(h * k);
  if (cv.width !== W || cv.height !== H) {
    cv.width = W;
    cv.height = H;
  }
  cx.drawImage(vid, 0, 0, W, H);
  return cx.getImageData(0, 0, W, H);
}

async function openCam(id) {
  msg('Pedindo acesso à câmera…');
  try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw { name: 'NotAllowedError' };
    }
    if (stream) stream.getTracks().forEach(t => t.stop());
    stream = await navigator.mediaDevices.getUserMedia(
      {
        audio: false,
        video: {
          width: { ideal: 1280 },
          height: { ideal: 960 },
          ...(id ? { deviceId: { exact: id } } : { facingMode: { ideal: 'environment' } })
        }
      }
    );
    vid.srcObject = stream;
    fromVideo = false;
    await vid.play();
    camReady();
    const list = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    const cur = stream.getVideoTracks()[0].getSettings().deviceId;
    $('camSel').hidden = list.length < 2;
    const lados = list.map(
      d =>
        /back|rear|environment|tras/i.test(d.label) ? 'Câmera traseira'
          : /front|user|frontal/i.test(d.label) ? 'Câmera frontal'
          : ''
    );
    const vez = {};
    $('camSel').innerHTML = list.map((d, i) => {
      const n = lados[i];
      const k = n && lados.filter(x => x === n).length > 1 ? ' ' + (vez[n] = (vez[n] || 0) + 1) : '';
      return `<option value="${esc(d.deviceId)}"${d.deviceId === cur ? ' selected' : ''}>${esc(n ? n + k : d.label || 'Câmera ' + (i + 1))}</option>`;
    }).join('');
  } catch (e) {
    msg(
      e.name === 'NotFoundError' ? 'Não achei nenhuma câmera neste aparelho.'
        : e.name === 'NotReadableError'
          ? 'Outro aplicativo está usando a câmera. Feche esse aplicativo e tente de novo.'
        : native
          ? 'A câmera não foi liberada. Abra Configurações, Apps, Chesslizer, Permissões e permita a câmera.'
        : 'A câmera não foi liberada aqui. Se você está no aplicativo do Claude, abra este link no Chrome ou no Safari do celular. Ou grave a partida e use "Ler um vídeo gravado".',
      true
    );
  }
}

function camReady() {
  camOn = true;
  editing = true;
  $('intro').hidden = true;
  $('noCam').hidden = true;
  $('cam').hidden = false;
  startTxt();
  $('startHint').hidden = true;
  show(view);
  if (view === 'learn' || view === 'puz') Learn.where();
  Eye.load();
  corners = null;
  handOn = locked = false;
  sideOk = false;
  $('handBox').hidden = true;
  $('hand').hidden = false;
  $('turn').hidden = true;
  setTimeout(find, 400);
}

function defCorners(w, h) {
  const s = Math.min(w, h) * 0.38;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ x: w / 2 + x * s, y: h / 2 + y * s }));
}

/* a grade é procurada sozinha até a partida começar: posição, tamanho das casas e lado das brancas */
const HK = 'chesslizer-lado';
let handOn = false, hunting = false, found = null, side = null, sideOk = false;
try { side = JSON.parse(localStorage.getItem(HK)); } catch {}
const hunts = () => camOn && editing && !handOn && ['setup', 'learn', 'puz'].includes(view);
const nap = ms => new Promise(r => setTimeout(r, ms));

const size = img => {
  if (vw !== img.width || vh !== img.height) {
    vw = img.width;
    vh = img.height;
    $('cam').style.aspectRatio = vw + '/' + vh;
  }
};

const keepSide = () => {
  side = Mesh.dir(corners);
  try { localStorage.setItem(HK, JSON.stringify(side)); } catch {}
};

async function find() {
  if (hunting) return;
  hunting = true;
  found = null;
  let n = 0, miss = 0;
  msg(Eye.ready ? 'Procurando o tabuleiro…' : 'Preparando a câmera…');
  await Eye.load();
  if (Eye.state !== 'ready') {
    hunting = false;
    return findOld();
  }
  while (hunts()) {
    const img = grab();
    if (!img) {
      await nap(200);
      continue;
    }
    size(img);
    let r = await Mesh.locate(img, found).catch(() => null);
    if (!hunts()) break;
    if (r && !r.good && found) {
      found = null;
      continue;
    }
    if (r && r.good) {
      const o = await Mesh.sides(img, r.corners, { hint: side }).catch(() => null);
      if (!hunts()) break;
      if (o) {
        miss = 0;
        n++;
        found = corners = o.corners;
        if (locked && Mesh.turn(Mesh.dir(corners), side) > Math.PI / 2) {
          found = corners = Mesh.rot(corners, 2);
        }
        sideOk = o.sure || locked;
        if (o.sure && !locked) keepSide();
        overlay();
        $('turn').hidden = sideOk;
        msg(
          !sideOk
            ? 'Achei o tabuleiro. Com poucas peças eu não sei o lado das brancas. Se estiver trocado, toque em "Trocar o lado das brancas".'
            : view === 'setup' && radio('pos') === 'i' && !o.ini
              ? 'Achei o tabuleiro, mas as peças não estão na posição inicial.'
            : o.ini ? 'Achei o tabuleiro e o lado das brancas. Pode começar.'
            : 'Achei o tabuleiro e o lado das brancas.'
        );
        if (n > 1 && (view === 'learn' || view === 'puz')) Learn.auto();
      }
    } else if (++miss > 2) {
      corners = null;
      overlay();
      msg(
        miss > 8
          ? 'Ainda não achei. O tabuleiro precisa aparecer inteiro, com alguma folga em volta. Se não der, toque em "Ajustar à mão".'
          : 'Procurando o tabuleiro…',
        miss > 8
      );
    }
    await nap(r && r.good ? 900 : 250);
  }
  hunting = false;
}

let locked = false; // quem trocou o lado manda: a procura passa a respeitar

function findOld() {
  // sem as redes: jeito antigo, com ajuste à mão
  const img = grab();
  if (!img) return void setTimeout(findOld, 300);
  size(img);
  const r = V.findBoard(img);
  if (r) {
    corners = V.orient(img, r.corners);
  } else {
    corners = corners || defCorners(vw, vh);
  }
  byHand(true);
  msg(
    r
      ? 'Achei o tabuleiro. Confira a grade e o lado das brancas.'
      : 'Não achei o tabuleiro. Arraste os cantos até a borda das casas.',
    !r
  );
}

function byHand(on) {
  handOn = on;
  $('handBox').hidden = !on;
  $('hand').hidden = on;
  $('turn').hidden = !on && sideOk;
  if (on && !corners) corners = defCorners(vw || 960, vh || 720);
  overlay();
}

/* durante o jogo: se o celular ou o tabuleiro sair um pouco do lugar, a grade acompanha */
let ft = 0, fb = false, fp = null;

async function follow(img, t) {
  if (fb || editing || fromVideo || t - ft < 2200 || !Eye.ready) return;
  fb = true;
  ft = t;
  const c = corners;
  const r = await Mesh.locate(img, c).catch(() => null);
  fb = false;
  if (!r || !r.good || corners !== c || editing || !camOn) {
    fp = null;
    return;
  }
  const d = Mesh.gap(r.corners, c);
  if (d > 0.7 && performance.now() - rb > 4000) {
    fp = null;
    return void refind(view === 'play' ? fens[fens.length - 1] : Learn.step && Learn.step.fen);
  }
  if (d < 0.05 || d > 0.7) {
    fp = null;
    return;
  }
  if (!fp || Mesh.gap(fp, r.corners) > 0.05) {
    fp = r.corners;
    ft = t - 1500;
    return;
  }
  fp = null;
  corners = tr.corners = r.corners;
  tr.last = null;
  overlay();
}

// perdeu o tabuleiro de vista: procura de novo na imagem inteira, sabendo quais peças têm de estar lá
let rb = 0, gn = 0, gt = 0;

function gone(bad, t) {
  if (!bad) {
    gn = 0;
    return false;
  }
  if (!gn++) gt = t;
  return gn > 4 && t - gt > 1600 && performance.now() - rb > 4000;
}

async function refind(fen) {
  const img = grab();
  if (!img || !Eye.ready) return false;
  rb = performance.now();
  size(img);
  const r = await Mesh.locate(img).catch(() => null);
  if (!r || !r.good || !camOn) return false;
  // sem certeza, só vale fora da partida, mantendo o lado que já se conhecia
  const o = await Mesh.sides(img, r.corners, { place: fen && V.placement(fen) }).catch(() => null);
  if (!o || !camOn) return false;
  if (!o.sure && Mesh.turn(Mesh.dir(o.corners), side) > Math.PI / 2) {
    o.corners = Mesh.rot(o.corners, 2);
  }
  if (!o.sure && view === 'play') return false;
  gn = 0;
  corners = tr.corners = o.corners;
  tr.last = null;
  keepSide();
  overlay();
  return true;
}

function overlay() {
  const s = $('ov');
  if (!corners || !camOn) {
    s.innerHTML = '';
    return;
  }
  s.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
  const H = V.homography(corners);

  const p = (u, v) => {
    const q = V.project(H, u, v);
    return q.x.toFixed(1) + ' ' + q.y.toFixed(1);
  };

  let d = '';
  for (let i = 0; i <= 8; i++) d += `M${p(i / 8, 0)}L${p(i / 8, 1)}M${p(0, i / 8)}L${p(1, i / 8)}`;
  const k = vw / 640;
  const wl = V.project(H, 0.5, 1.07);
  const bl = V.project(H, 0.5, -0.07);
  const lab = (q, t) => `<text x="${q.x}" y="${q.y}" text-anchor="middle" dominant-baseline="middle" font-size="${20 * k}" font-weight="700" fill="#ffb07a" stroke="#24140a" stroke-width="${4 * k}" paint-order="stroke">${t}</text>`;
  s.innerHTML =
    `<path d="${d}" fill="none" stroke="#ffb07a" stroke-width="${(editing ? 1.6 : 0.8) * k}" opacity="${editing ? 0.9 : 0.5}"/>` +
    (
      editing
        ? lab(wl, 'brancas') +
        lab(bl, 'pretas') +
        (
          !handOn ? [] : corners
        ).map(
          (c, i) => `<circle class="h" data-i="${i}" cx="${c.x}" cy="${c.y}" r="${15 * k}" fill="#ffb07a" fill-opacity=".45" stroke="#24140a" stroke-width="${2 * k}"/>`
        ).join('')
        : ''
    );
}

let drag = null;

const toCam = e => {
  const m = $('ov').getScreenCTM().inverse();
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
  return { x: p.x, y: p.y };
};

$('ov').addEventListener('pointerdown', e => {
  if (!editing || !handOn || !corners) return;
  const p = toCam(e);
  let b = 0;
  corners.forEach((c, i) => {
    if (Math.hypot(c.x - p.x, c.y - p.y) < Math.hypot(corners[b].x - p.x, corners[b].y - p.y)) b = i;
  });
  if (Math.hypot(corners[b].x - p.x, corners[b].y - p.y) > vw / 8) return;
  drag = { i: b, dx: corners[b].x - p.x, dy: corners[b].y - p.y };
  $('ov').setPointerCapture(e.pointerId);
});
$('ov').addEventListener('pointermove', e => {
  if (!drag) return;
  const p = toCam(e);
  corners[drag.i] = { x: p.x + drag.dx, y: p.y + drag.dy };
  overlay();
});
for (const t of ['pointerup', 'pointercancel']) $('ov').addEventListener(t, () => drag = null);
