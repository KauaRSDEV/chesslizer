/* ---------- notebook: o que ele vê e o que ele pode mandar ---------- */
{
  const txt = id => $(id).hidden ? '' : $(id).textContent.trim();
  const pct = e => e ? Math.round(R.win(e.lines[0]) * 1000) / 10 : null;
  const cost = new Map();

  const line = i => {
    const g = grades[i];
    const b = evals.get(moves[i].before);
    if (!g || g.isBest || g.k === 'best' || g.k === 'forced' || g.k === 'book' || !b) return null;
    const k = moves[i].before + b.depth;
    if (!cost.has(k)) {
      if (cost.size > 400) cost.clear();
      const pv = b.lines[0].pv || [];
      cost.set(
        k,
        { u: pv[0] || '', s: R.playLine(Chess, moves[i].before, pv, 6).san.map(x => R.pt(x.san)).join(' ') }
      );
    }
    return cost.get(k);
  };

  gravar.estado = () => state.partida();
  const buttons = el =>
    [...el.querySelectorAll('button')].filter(b => !b.hidden && !b.disabled).map(
      b => ({ x: b.textContent, u: b.dataset.u, set: b.dataset.set })
    );
  const state = {
    tela: () => ({
      view,
      versao: VERSAO.n,
      cam: camOn,
      video: fromVideo,
      w: vw,
      h: vh,
      grade: corners && camOn ? corners.map(p => [Math.round(p.x), Math.round(p.y)]) : null,
      ajuste: editing,
      lado: sideOk,
      mao: handOn,
      msg: txt('msg'),
      ruim: $('msg').classList.contains('bad'),
      guardada: !!stored(),
      rec: view === 'review' && gravar.info
        ? { mb: Math.round(gravar.info.bytes / 1e5) / 10, id: gid }
        : null,
      pratica: Learn.cam,
      de: Learn.from,
      meio: Learn.mid,
      bt: view === 'play'
        ? []
        : ['turn', 'lnCal', 'lsCam'].filter(i => !$(i).hidden && !$(i).closest('[hidden]')).map(
          i => [i, $(i).textContent]
        ),
      prof: +$('lvl').value
    }),
    partida: () => {
      const n = moves.length;
      const bm = botTurn() && !fromVideo ? botMove() : null;
      let op = '';
      for (let i = 1; i <= n; i++) {
        const o = OPENINGS[R.hash(R.epd(fens[i]))];
        if (o) op = o;
      }
      return {
        ini: fens[0],
        montada: !!begun,
        nomes: names,
        bot: bot && { r: bot.r, c: bot.c, n: Bot.tier(bot.r).name },
        res: result,
        fim: !!ended(),
        xeque: !ended() && game.inCheck(),
        vez: game.turn(),
        abertura: op,
        treino: !!coach,
        lances: moves.map((m, i) => {
          const g = grades[i];
          const l = line(i);
          return {
            s: R.pt(m.san),
            f: m.from,
            t: m.to,
            c: m.color,
            a: m.after,
            k: m.captured || '',
            irr: m.irr
              ? m.set
                ? 'Aqui a partida seguiu com as peças como estavam na mesa.'
                : why(m.before, m.from, m.to)[0]
              : '',
            g: g ? g.k : '',
            x: g ? g.text : '',
            b: l ? l.u : '',
            l: l ? l.s : '',
            y: g ? g.curto || '' : '',
            q: g && g.resp ? g.resp : ''
          };
        }),
        pgn: n ? pgnText() : '',
        v: fens.map((f, i) => pct(evAt(i))),
        p: fens.map((f, i) => pts(evAt(i))),
        prec: precisao(),
        resumo: view === 'review' && fens.every((f, i) => skip(i) || eng.good(f)) ? resumir() : null,
        botJoga: bm ? { u: bm.from + bm.to, s: R.pt(bm.san), x: txt('foeH') } : null,
        pensando: botTurn() && !bm,
        motor: eng.full,
        completo: inteira(),
        fundo: view === 'review' ? fundura() : 0,
        feitas: fens.filter((f, i) => !skip(i) && eng.good(f)).length,
        todas: fens.filter((f, i) => !skip(i)).length
      };
    },
    vivo: () => {
      const t = performance.now();
      const c =
        clk &&
        {
          turn: clk.turn,
          run: clk.since !== null && clk.stop === null && !ended(),
          pausa: clk.stop !== null,
          base: clk.base
        };
      const a = $('ask').hidden
        ? null
        : {
          x: [...$('ask').querySelectorAll('p')].map(p => p.textContent),
          b: buttons($('ask')),
          promo: shown === 'promo'
        };
      const d = {
        stat: txt('stat'),
        ask: a,
        pausa: tr.paused,
        relogio: c && { ...c, w: Math.round(clk.remaining('w', t)), b: Math.round(clk.remaining('b', t)) },
        mentor: coach && view === 'play'
          ? {
            fala: txt('coFb'),
            dica: txt('coTip'),
            b: ['coHint', 'coBack', 'coGo'].filter(i => !$(i).hidden && !$(i).disabled).map(
              i => ({ id: i, x: $(i).textContent })
            ),
            seta: coach.arrow || ''
          }
          : null,
        girar: flipL
      };
      return { ...d, k: [d.stat, a, d.pausa, c, clk && [clk.left, clk.since, clk.stop], d.mentor, flipL] };
    },
    niveis: () =>
      view === 'review'
        ? {
          g: gid,
          faz: nvFaz ? moves.findIndex(m => m.before === nvFaz) + 1 : 0,
          erro: nvErro,
          l: Object.fromEntries(moves.map((m, i) => [i + 1, niveis.get(m.before)]).filter(x => x[1]))
        }
        : {},
    nuvem: () => Nuvem.info(),
    progresso: () => Learn.info(),
    partidas: () => ({
      l: view === 'setup' ? Partidas.resumo(Date.now(), Partidas.filtra().slice(0, 5)) : []
    }),
    ajustes: () => ({
      mudo: SD.S.mute,
      pecas: SD.S.pecas,
      notas: SD.S.notes,
      justo: SD.S.fair,
      vol: SD.S.vol,
      novo: {
        modo: radio('mode'),
        cor: radio('col'),
        rating: +$('rate').value,
        estilo: $('sty').value,
        tempo: $('tc').value,
        min: +$('tcMin').value,
        inc: +$('tcInc').value,
        nw: $('nw').value,
        nb: $('nb').value,
        pos: radio('pos')
      },
      estilos: Object.entries(Maia.STYLES).map(([k, x]) => [k, x.n, x.d]),
      tempos: [...$('tc').options].map(o => [o.value, o.textContent]),
      topo: Maia.TOP,
      nivel: Bot.tier(+$('rate').value)
    }),
    montagem: () =>
      view === 'pos'
        ? {
          pl: Pos.place,
          x: txt('poT'),
          duvida: Pos.doubt.map(V.sq),
          vez: radio('pot'),
          seta: Pos.arrow || '',
          cheio: Pos.place.some(Boolean)
        }
        : {}
  };
  /* o progresso deste aparelho, para juntar com o do outro */
  const dados = () => ({
    v: 1,
    id: Save.id,
    mentor: Learn.dados(),
    puzzles: Puz.dados(),
    ...Partidas.dados(),
    mesa: stored()
  });

  function recebe(v) {
    if (!v || v.v !== 1 || !v.id || !v.mentor || !v.puzzles || !Array.isArray(v.partidas)) return;
    const eu = dados();
    const x = Junta.tudo(eu, v);
    const dif = (a, b) => !Junta.igual(a, b);
    let foi = false;
    if (dif(eu.mentor, x.mentor)) {
      Learn.recebe(x.mentor);
      foi = true;
    }
    {
      const { b, l, seen, made, day } = x.puzzles;
      if (dif(eu.puzzles, { b, l, seen, made, day })) {
        Puz.recebe(x.puzzles);
        foi = true;
      }
    }
    if (dif([eu.partidas, eu.fora], [x.partidas, x.fora])) {
      Partidas.recebe(x);
      foi = true;
    }
    if (view !== 'play' && view !== 'pos' && dif(eu.mesa, x.mesa)) {
      x.mesa
        ? localStorage.setItem('xadrez-mesa', JSON.stringify(x.mesa))
        : localStorage.removeItem('xadrez-mesa');
      foi = true;
    }
    if (!foi) return;
    if (view === 'setup') {
      drawPartidas();
      $('resume').hidden = !stored();
      Learn.entry('setup');
    } else if (view === 'learn') {
      Learn.draw();
    } else if (view === 'puz') {
      Puz.draw();
      Learn.entry('puz');
    } else if (view === 'hist') Historico.draw();
  }

  const CLICK = new Set(
    [
      'undo', 'pause', 'fix', 'end', 'find', 'turn', 'ckp', 'again', 'coHint', 'coGo', 'coBack', 'flipL',
      'poR', 'poC', 'poX', 'poA', 'poG', 'resume', 'home', 'noCam', 'start', 'key', 'lnCal', 'lsCam', 'sample'
    ]
  );

  const put = (id, v) => {
    const e = $(id);
    e.value = v;
    e.dispatchEvent(new Event('input', { bubbles: true }));
    if (e.onchange) e.onchange({ target: e });
  };

  const pick_ = (n, v) => {
    const e = document.querySelector(`input[name=${n}][value="${v}"]`);
    if (e && !e.checked) {
      e.checked = true;
      e.dispatchEvent(new Event('input', { bubbles: true }));
      if (e.onchange) e.onchange({ target: e });
    }
  };

  function run(m) {
    if (m.c === 'toque' && CLICK.has(m.id)) {
      const b = $(m.id);
      if (b.disabled) return 'Esse botão não está disponível agora.';
      b.click();
      return;
    }
    if (m.c === 'camera') {
      if (m.on === camOn) return;
      if (!m.on) return void (view === 'play' ? 0 : camOff());
      if (view === 'hist') {
        tab('setup');
      } else if (!['setup', 'learn', 'puz', 'lesson'].includes(view)) back();
      openCam();
      return;
    }
    if (m.c === 'area' && ['setup', 'learn', 'puz', 'hist'].includes(m.v)) {
      if (m.v === view || (!m.sair && (Learn.mid || (view === 'play' && moves.length && !ended())))) {
        return;
      }
      if ($('sure').open) $('sure').close();
      if (view === 'lesson') {
        Learn.leave();
      } else if (!['setup', 'learn', 'puz', 'hist'].includes(view)) {
        volta = '';
        back();
        if (view !== 'setup') back();
      }
      if (view !== m.v) tab(m.v);
      return;
    }
    if (m.c === 'pgn') {
      const t = $('pgn').value;
      $('pgn').value = String(m.x || '').slice(0, 60000);
      $('load').click();
      const ok = view === 'review';
      if (!ok) $('pgn').value = t;
      return ok ? '' : 'Não consegui ler esse PGN. Confira se os lances estão completos.';
    }
    if (m.c === 'abre' && typeof m.g === 'string') {
      if (view === 'play' && moves.length && !ended()) return 'Encerre a partida antes de abrir outra.';
      return abreVelha(m.g) ? '' : 'Essa partida não está mais no celular.';
    }
    if (m.c === 'prof' && [800, 2000, 6000].includes(+m.v)) {
      put('lvl', m.v);
      return;
    }
    if (m.c === 'niveis') {
      if (view === 'review' && m.i > 0 && m.i <= moves.length) pedeNiveis(m.i | 0);
      return;
    }
    if (m.c === 'licao' && LESSONS.all.some(l => l.id === m.id)) {
      if (view === 'play' && moves.length && !ended()) return 'Encerre a partida antes de abrir a lição.';
      Learn.lesson(m.id, 'learn');
      return;
    }
    if (m.c === 'inicio') {
      volta = '';
      if (view === 'review') {
        goHome();
      } else if (view !== 'setup') {
        back();
        if (view !== 'setup') tab('setup');
      }
      return;
    }
    if (m.c === 'novo') {
      const o = m.o || {};
      const t = v => String(v ?? '').slice(0, 24);
      pick_('mode', o.modo);
      if (o.modo === 'bot') {
        pick_('col', o.cor);
        put('rate', +o.rating || 800);
        put('sty', o.estilo);
      } else {
        put('nw', t(o.nw));
        put('nb', t(o.nb));
      }
      put('tc', o.tempo ?? '');
      if (o.tempo === 'c') {
        put('tcMin', +o.min || 10);
        put('tcInc', +o.inc || 0);
      }
      pick_('pos', o.pos);
      drawSetup();
      startTxt();
      return;
    }
    if (m.c === 'lance' && /^[a-h][1-8][a-h][1-8][qrbn]?$/.test(m.u)) {
      if (view !== 'play') return;
      const l = G.legalOf(Chess, fens[fens.length - 1]).filter(x => x.from + x.to === m.u.slice(0, 4));
      if (!l.length) {
        const w = why(fens[fens.length - 1], m.u.slice(0, 2), m.u.slice(2, 4));
        SD.evento('bad');
        return w[0] ? 'Esse lance não vale. ' + w[0] : '';
      }
      const x = l.find(x => x.promotion === (m.u[4] || (l[0].promotion ? 'q' : undefined))) || l[0];
      manual([x.lan]);
      return;
    }
    if (m.c === 'resposta') {
      const b = [...$('ask').querySelectorAll('button')].find(
        b => (m.u && b.dataset.u === m.u) || (m.set && b.dataset.set === m.set)
      );
      if (b) b.click();
      return;
    }
    if (m.c === 'resultado' && ['*', '1-0', '0-1', '1/2-1/2'].includes(m.v)) {
      $('res').value = m.v;
      result = m.v;
      store();
      return;
    }
    if (m.c === 'ajuste') {
      if (m.k === 'mudo') {
        SD.S.mute = !!m.v;
        if (m.v) SD.hush();
      } else if (m.k === 'notas') {
        SD.S.notes = !!m.v;
      } else if (m.k === 'justo') {
        SD.S.fair = !!m.v;
      } else if (m.k === 'vol') SD.S.vol = Math.max(10, Math.min(100, +m.v || 100));
      SD.apply();
      if (view === 'play') drawLive();
      return;
    }
    if (m.c === 'casa' && view === 'pos' && /^[prnbqkPRNBQK]?$/.test(m.p)) {
      const pl = Pos.place.slice();
      pl[G.un(m.s)] = m.p;
      Pos.place = pl;
      return;
    }
    if (m.c === 'vez' && view === 'pos') {
      pick_('pot', m.v);
      return;
    }
  }

  Elo.init(
    {
      dados,
      recebe,
      state,
      run,
      tela: () => ({
        area: ['learn', 'puz', 'hist', 'lesson'].includes(view)
          ? [view, $(view), view === 'puz' ? $('today') : null, document.body.className]
          : null,
        cfg: ['cfg', $('cfg'), null, '']
      }),
      pics: () => [...Object.entries(PCSS).map(([k, v]) => ['p:' + k, v]), ...Learn.faces()],
      video: () => camOn && !fromVideo ? vid : null,
      hello: wake,
      motor: () => eng.swap(),
      filme: sp => gravar.info ? Filme.Rec.filme(gid, sp) : null,
      prep: window.__ajustes
    }
  );
  Nuvem.init(
    {
      dados,
      recebe,
      ocupado: () => view === 'play' && !ended(),
      link: u =>
        window.NUCLEO ? Elo.link(u)
          : window.Android && Android.open ? Android.open(u)
          : window.open(u, '_blank', 'noopener')
    }
  );
}
window.__toca = u => manual([u]);
window.__tr = () => tr;
window.__sg = () => sg;
window.__cantos = () => corners;
window.__fen = () => fens[fens.length - 1];
window.__app = {
  get grades() { return grades; },
  eng,
  Bot,
  Maia,
  gravar,
  umaVez,
  get clk() { return clk; },
  get pending() { return pending; },
  clkText: c => Clock.text(clk.remaining(c, performance.now())),
  get s() {
    return {
      view,
      moves: moves.map(m => m.san),
      grades: grades.map(g => g && g.k),
      result,
      done: fens.filter(f => eng.good(f)).length,
      all: fens.length,
      depth: fens.map(f => evals.get(f)?.depth)
    };
  }
};
