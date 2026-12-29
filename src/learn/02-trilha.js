/* ---------- trilha ---------- */
const ICON = {
  'pecas-torre': 'R',
  'pecas-bispo': 'B',
  'pecas-dama': 'Q',
  'pecas-cavalo': 'N',
  'pecas-rei': 'K',
  'pecas-peao': 'P',
  'pecas-roque': 'K',
  'pecas-valor': 'Q',
  'mates-torrerei': 'R',
  'mates-corredor': 'R',
  'mates-escada': 'R',
  'mates-sufocado': 'N',
  'mates-legal': 'B',
  'mates-pastor': 'B',
  'mates-oque': 'K',
  'taticas-cravada': 'B',
  'taticas-espeto': 'R',
  'taticas-descoberto': 'B',
  'taticas-duplo': 'Q',
  'taticas-defensor': 'R',
  'finais-ruptura': 'P',
  'finais-quadrado': 'P',
  'finais-lucena': 'R',
  'finais-philidor': 'R',
  'aberturas-ideias': 'K',
  'aberturas-gambito': 'Q',
  'aberturas-siciliana': 'P',
  'aberturas-francesa': 'P',
  'aberturas-caro': 'P',
  'plano-pecaruim': 'N',
  'plano-colunaaberta': 'R',
  'plano-casaforte': 'N',
  'plano-trocar': 'R'
};
// as casas se encostam pelas quinas, como numa diagonal do tabuleiro
const XS = [0, 40, 80, 120, 80, 40, 0, 40, 80, 120];
const stars = n =>
  '<span class="str" role="img" aria-label="' +
  n +
  ' de 3 estrelas">' +
  [1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('') +
  '</span>';

function drawLearn() {
  const nx = nextLesson();
  const n = Object.keys(S.done).length;
  const d = streak();
  const u0 = S.open || (nx ? nx.unit.id : LS.units[0].id);
  face($('lnPic'), 'calm');
  const td = root.Puz.S.day;
  const did = td && td.d === root.Puz.day() && td.done;
  $('lnHi').textContent = !n
    ? 'Oi, eu sou o Brasa. A gente começa pelas peças. Se você já sabe jogar, faça a prova da unidade e pule direto para o que interessa.'
    : nx ? `A próxima é ${nx.n}, na unidade ${nx.unit.n}.`
    : did ? 'Trilha completa e treino de hoje feito. Se quiser mais, eu monto outro treino agora.'
    : 'Você terminou a trilha. Daqui para a frente eu monto um treino novo por dia, no tema em que você mais erra.';
  if (nx) {
    $('lnGo').textContent = n ? 'Continuar' : 'Começar';
    $('lnGo').dataset.l = nx.id;
  } else {
    delete $('lnGo').dataset.l;
    $('lnGo').textContent = did ? 'Fazer mais um treino' : 'Fazer o treino de hoje';
  }
  $('lnStat').innerHTML = `<span><b>${n}</b>de ${LS.all.length} lições</span><span><b>${d}</b>${d === 1 ? 'dia seguido' : 'dias seguidos'}</span><span><b data-n="${S.xp}">${S.xp}</b>pontos</span>`;
  $('lnErr').hidden = !S.wrong.length;
  $('lnErr').textContent = `Rever meus erros (${S.wrong.length})`;
  $('units').innerHTML = LS.units.map(u => {
    const on = u.id === u0;
    const c = u.lessons.filter(l => S.done[l.id]).length;
    const H = 76;
    let h = `<div class="un"><button class="uh" data-u="${u.id}" aria-expanded="${on}"><i class="til" style="background-image:${K.pic('w' + u.icon)}"></i><span><b>${u.n}</b><span class="dim">${S.tests[u.id] ? 'Prova feita. ' : ''}${u.about}</span></span><output>${c} de ${u.lessons.length}</output></button>`;
    if (on) {
      h += `<div class="tr" style="height:${u.lessons.length * H}px">` + u.lessons.map((l, j) => {
          const o = open(u, j);
          const st = S.done[l.id];
          const cur = nx && nx.id === l.id;
          return `<button class="nd${st ? ' ok' : ''}${cur ? ' cur' : ''}" data-l="${l.id}" style="--k:${Math.min(j, 6)};top:${j * H}px;padding-left:${XS[j % XS.length] + 4}px"${o ? '' : ' aria-disabled="true"'}><i class="til${j % 2 ? ' dk' : ''}" style="background-image:${K.pic((o ? 'w' : 'b') + (ICON[l.id] || u.icon))}"></i><span><b>${l.n}</b>${st ? stars(st) : `<span class="dim">${o ? l.steps.length + ' passos' : 'Fechada'}</span>`}</span></button>`;
        }).join('') + `</div><button class="pv" data-t="${u.id}">${S.tests[u.id] ? 'Refazer a prova' : 'Fazer a prova da unidade'}</button>`;
    }
    return h + '</div>';
  }).join('');
  drawWhere();
}

function drawWhere() {
  const c = S.cam;
  for (const n of ['lnw', 'pzw']) {
    for (const e of document.querySelectorAll(`input[name=${n}]`)) e.checked = (e.value === 'c') === c;
  }
  $('lnCal').hidden = !(c && K.cam.on && !calib);
  const t = !c ? ''
    : calib ? 'Câmera pronta. Eu mostro a posição, você monta com as suas peças e eu confiro casa por casa.'
    : K.cam.on
      ? 'Deixe o tabuleiro inteiro na imagem. Eu acho a grade sozinho, e as peças podem estar em qualquer lugar.'
    : 'Abra a câmera aqui em cima. As peças podem estar em qualquer lugar.';
  $('lnWhere').textContent = t || 'As peças andam com o toque.';
  $('pzWhere').textContent = t || 'Você toca a peça e depois a casa.';
  $('camWrap').classList.toggle('mini', calib && K.cam.on);
}

async function calibrate() {
  // a grade foi confirmada; as cores são aprendidas na primeira posição que der para conferir
  const img = K.grab();
  if (!img || !K.cam.corners) return K.msg('Espere a imagem da câmera aparecer.', true);
  const tr = K.cam.tr;
  tr.reset();
  tr.corners = K.cam.corners;
  $('lnCal').disabled = true;
  if (!E.ready && E.state !== 'dead') K.msg('Preparando o leitor de peças…');
  const r = await E.read(img, tr.corners).catch(() => null);
  $('lnCal').disabled = false;
  if (!K.cam.on) return;
  const pl0 = V.placement(INI);
  if (!r) {
    // sem o leitor, volta ao jeito antigo: precisa ver a posição inicial
    const q = tr.calibrate(img, INI);
    if (q.bad.length > 6 || q.swapped) {
      return K.msg(
        'O leitor de peças não abriu neste celular. Deixe as peças na posição inicial, confira a grade e toque de novo.',
        true
      );
    }
  } else {
    const m = E.match(r.P, pl0);
    const b = E.match(E.turned(r.P), pl0);
    if (b.bad.length + b.soft.length < 6 && m.bad.length > 8) {
      K.cam.corners = [2, 3, 0, 1].map(i => K.cam.corners[i]);
      const p2 = await E.read(img, K.cam.corners).catch(() => null);
      if (p2) return calibrate();
    }
    if (m.bad.length + m.soft.length < 4) {
      tr.calibrate(img, INI);
      E.learn(r.o, pl0, m.bad);
    } else {
      tr.quiet(img, 0);
      if (tr.swapped(E.decode(r.P).place)) {
        return K.msg(
          'As casas claras e escuras estão trocadas. Toque em "Trocar o lado das brancas" e confira a grade.',
          true
        );
      }
    }
  }
  calib = true;
  K.lock();
  K.msg('');
  SD.notify('ok', '');
  $('lnCal').hidden = true;
  if (held) {
    const r = held;
    held = null;
    run = r;
    run.cam = true;
    run.phys = null;
    K.show('lesson');
    enter();
  } else {
    const v = K.view();
    K.show(v);
    v === 'learn' ? drawLearn() : drawWhere();
  }
}

// a grade foi achada sozinha: segue sem perguntar
let going = false;

async function auto() {
  if (going || calib || !S.cam || !K.cam.on) return;
  going = true;
  try { await calibrate(); } finally { going = false; }
}

function camLost() {
  calib = false;
  $('camWrap').classList.remove('mini');
}
