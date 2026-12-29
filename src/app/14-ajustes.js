/* ---------- ajustes ---------- */
{
  const S = SD.S;
  const f1 = v => (+v).toFixed(1).replace('.', ',') + '×';
  let tries = 0;

  function voices() {
    const l = SD.voices();
    const el = $('sVoice');
    const old = l.some(v => v.id === S.voice);
    el.innerHTML =
      '<option value="">Padrão do celular</option>' +
      l.map(v => `<option value="${esc(v.id)}">${esc(v.name)}</option>`).join('');
    el.value = old ? S.voice : '';
    $('sVoiceMsg').hidden = l.length > 0;
    $('sVoiceMsg').textContent = tries < 6
      ? 'Procurando as vozes instaladas…'
      : 'Não achei nenhuma voz em português. Instale uma nos ajustes do Android.';
    if (!l.length && tries++ < 6 && ($('cfg').open || Elo.n)) setTimeout(voices, 600);
  }

  function fill() {
    $('sMute').checked = S.mute;
    $('sPeca').checked = S.pecas;
    $('sNotes').checked = S.notes;
    $('sFair').checked = S.fair;
    pickRadio('sty', S.style);
    pickRadio('bz', S.buzz);
    $('sRate').value = S.rate;
    $('sPitch').value = S.pitch;
    $('sVol').value = S.vol;
    $('sTone').value = S.tone;
    $('oRate').textContent = f1(S.rate);
    $('oPitch').textContent = S.pitch < 0.85 ? 'Grave' : S.pitch > 1.15 ? 'Agudo' : 'Natural';
    $('oVol').textContent = S.vol + '%';
    $('evs').innerHTML =
      '<span class="h"></span><span class="h">Voz</span><span class="h">Som</span><span class="h">Vibra</span><span class="h"></span>' +
      Object
        .entries(SD.EVENTS)
        .map(
          ([k, e]) =>
            `<span>${e.n}</span>` +
            [
              'voz',
              'som',
              'vibração'
            ].map(
              (n, i) => `<label><input type="checkbox" id="ev-${k}-${i}" data-k="${k}" data-i="${i}"${ligado(k, i) ? ' checked' : ''} aria-label="${e.n}: ${n}"></label>`
            ).join('') +
            `<button data-try="${k}" aria-label="Testar ${e.n}">Testar</button>`
        )
        .join('');
  }

  // com os sons da partida ligados, a coluna do bipe vale para eles
  const ligado = (k, i) => i === 1 && SD.doJogo(k) ? !S.fora.includes(k) : S.ev[k][i];

  const done = () => {
    SD.apply();
    fill();
    if (view === 'play') drawLive();
  };

  $('sTone').innerHTML = Object
    .entries(SD.TONES)
    .map(([k, t]) => `<option value="${k}">${t.n}</option>`)
    .join('');

  const prep = () => {
    tries = 0;
    fill();
    voices();
  };

  window.__ajustes = prep;
  $('set').onclick = () => {
    $('sMore').hidden = !(native && native.ttsSettings);
    Elo.draw();
    gravar.lista();
    $('cfg').showModal();
    $('cfg').scrollTop = 0;
    prep();
  };
  $('cfgX').onclick = () => $('cfg').close();
  $('sMore').onclick = () => native.ttsSettings();

  const demo = () => {
    SD.hush();
    SD.speak(
      SD.fan()
        ? 'O dragão devora a torre em dê cinco. Xeque! O rei está em perigo.'
        : 'Cavalo captura torre em dê cinco. Xeque.'
    );
  };

  $('sTry').onclick = demo;
  $('sMute').onchange = e => {
    S.mute = e.target.checked;
    if (S.mute) SD.hush();
    done();
  };
  $('sPeca').onchange = e => {
    S.pecas = e.target.checked;
    done();
    SD.peca();
  };
  $('sNotes').onchange = e => {
    S.notes = e.target.checked;
    done();
  };
  $('sFair').onchange = e => {
    S.fair = e.target.checked;
    done();
  };
  $('sVoice').onchange = e => {
    S.voice = e.target.value;
    done();
    demo();
  };
  $('sRate').onchange = e => {
    S.rate = +e.target.value;
    done();
    demo();
  };
  $('sPitch').onchange = e => {
    S.pitch = +e.target.value;
    done();
    demo();
  };
  $('sTone').onchange = e => {
    S.tone = e.target.value;
    done();
    SD.notify('ok', '', 'b');
  };
  $('sVol').onchange = e => {
    S.vol = +e.target.value;
    done();
    SD.peca();
    SD.notify('ok', '', 'b');
  };
  for (const e of document.querySelectorAll('input[name=sty]')) {
    e.onchange = () => {
      S.style = radio('sty');
      done();
      demo();
    };
  }
  for (const e of document.querySelectorAll('input[name=bz]')) {
    e.onchange = () => {
      S.buzz = +radio('bz');
      done();
      SD.notify('check', '', 'x');
    };
  }
  // ao ligar, já mostra como é
  $('evs').onchange = e => {
    const { k, i } = e.target.dataset;
    if (i === '1' && SD.doJogo(k)) {
      S.fora = S.fora.filter(x => x !== k).concat(e.target.checked ? [] : k);
    } else {
      S.ev[k][i] = +e.target.checked;
    }
    SD.save();
    if (e.target.checked) SD.notify(k, SD.EVENTS[k].ex, 'vbx'[i]);
  };
  $('evs').onclick = e => {
    const k = e.target.dataset.try;
    if (!k) return;
    SD.hush();
    'vbx'.split('').forEach((c, i) => ligado(k, i) && SD.notify(k, SD.EVENTS[k].ex, c));
  };

  const said_ = t => {
    $('bkM').hidden = false;
    $('bkM').textContent = t;
  };

  $('bkS').onclick = () => {
    const t = Save.backup();
    const n = `Chesslizer progresso ${new Date().toISOString().slice(0, 10)}.json`;
    if (native && native.saveFile) return void native.saveFile(n, t);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' }));
    a.download = n;
    a.click();
    said_('Cópia salva.');
  };
  window.__saved = ok =>
    said_(ok ? 'Cópia salva. Guarde o arquivo no Drive ou mande para você mesmo.' : 'A cópia não foi salva.');
  $('bkL').onclick = () => $('bkF').click();
  $('bkF').onchange = async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      Save.restore(await f.text());
      said_('Progresso restaurado. Reabrindo…');
      setTimeout(() => location.reload(), 900);
    } catch {
      said_('Esse arquivo não é uma cópia do Chesslizer.');
    }
  };
  $('cfg').addEventListener('click', e => {
    const a = e.target.dataset.all;
    if (!a) return;
    for (const [k, d] of Object.entries(SD.EVENTS)) {
      S.ev[k] = a === '0' ? [d.v, d.b, d.x] : ['v', 'b', 'x'].map(c => +(c === a));
    }
    S.fora = a === 'v' || a === 'x' ? Object.keys(SD.EVENTS).filter(SD.doJogo) : [];
    done();
  });
  $('vsN').textContent = `Chesslizer ${VERSAO.n}, de ${VERSAO.data}.`;
  $('vsL').innerHTML = VERSAO.mudou.map(x => `<li>${esc(x)}</li>`).join('');
  $('vsB').onclick = () => {
    const abre = $('vsL').hidden;
    $('vsL').hidden = !abre;
    $('vsB').setAttribute('aria-expanded', abre);
    $('vsB').textContent = abre ? 'Esconder' : 'O que mudou';
  };
}
