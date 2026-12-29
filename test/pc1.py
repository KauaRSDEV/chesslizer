# o computador sozinho: bot, lição, puzzle, revisão, histórico, progresso e ajustes, sem nenhum celular
from pc import *
ruim = 0


def ok(t, v, x=''):
    global ruim
    ruim += not v
    print('ok   ' if v else 'FALHA', t, x, flush=True)


with sync_playwright() as p:
    m = Pc(p)
    t0 = time.time()
    ok('abriu sem celular', m.abre(), f'{time.time() - t0:.1f} s')
    n, k = m.n, m.k
    J = n.evaluate
    ok('aba Jogar pronta', m.ate(lambda: n.is_visible('#novo'), 6))
    ok('nada de câmera na tela', not n.is_visible('#cam') and not n.is_visible('#abreCam') and n.is_visible('#mesaR'))
    ok('sem escolha de lado', not n.is_visible('#onde'))
    print('  ', n.inner_text('#lig'), '|', n.inner_text('#mesaR').replace('\n', ' | '), '|', n.inner_text('#comeca'))
    n.screenshot(path='pc_jogar.png')

    # partida contra o bot
    n.click('#novo label:has(input[value=bot])')
    m.gira(.5)
    n.click('#comeca')
    ok('partida contra o bot', m.ate(lambda: n.is_visible('#jogo') and n.locator('#lb [data-s]').count() == 64, 8))
    casa = lambda q: n.locator(f'#lb [data-s={q}]')
    casa('e2').click()
    casa('e4').click()
    ok('o bot respondeu', m.ate(lambda: len(J('__mesa.E.partida.lances')) >= 2, 40), J('__mesa.E.partida.lances.map(l=>l.s).join(" ")'))
    n.screenshot(path='pc_bot.png')
    casa('g1').click()
    casa('f3').click()
    ok('segundo lance', m.ate(lambda: len(J('__mesa.E.partida.lances')) >= 4, 40), J('__mesa.E.partida.lances.map(l=>l.s).join(" ")'))
    n.click('#fim')
    ok('revisão', m.ate(lambda: n.is_visible('#revisao') and 'Revisada' in n.inner_text('#rq'), 60), n.inner_text('#rq'))
    n.screenshot(path='pc_rev.png')

    # lição
    n.click('#abas [data-v=aprender]')
    ok('trilha de lições', m.ate(lambda: J("!!__mesa.tela.acha('#units .nd')"), 8))
    ok('sem escolha de câmera na lição', not J("!!__mesa.tela.acha('input[name=lnw]')"))
    n.screenshot(path='pc_aprender.png')
    n.locator('#tela #lnGo').click()
    ok('lição aberta', m.ate(lambda: J("!!__mesa.tela.acha('#lsB')"), 6))
    k.evaluate("""async () => {
      for (let i = 0; i < 400 && Learn.step; i++) {
        const s = Learn.step, st = s.st, casa = q => document.querySelector(`#lsB [data-s=${q}]`).click();
        if (st.t === 'say' || s.done) document.getElementById('lsGo').click();
        else if (st.t === 'quiz') document.querySelector('#lsQ [data-q="0"]').click();
        else if (st.t === 'tap') for (const q of [...s.want]) casa(q);
        else if (!s.lock) {
          const c = new Chess(s.fen);
          let u = st.t === 'move' ? (st.ok === 'mate' ? c.moves({ verbose: true }).find(m => m.san.endsWith('#')).lan : st.ok[0]) : st.t === 'line' ? c.move(s.line[s.k]).lan : null;
          if (st.t === 'path') { document.getElementById('lsHint').click(); document.getElementById('lsHint').click(); document.getElementById('lsHint').click(); await new Promise(r => setTimeout(r, 60)); u = s.arrows && s.arrows[0]; }
          if (u) { casa(u.slice(0, 2)); casa(u.slice(2, 4)); }
        }
        await new Promise(r => setTimeout(r, 120));
      }
    }""")
    ok('lição terminada', m.ate(lambda: k.evaluate('Object.keys(Learn.S.done).length') == 1, 10), str(k.evaluate('JSON.stringify([Learn.S.done,Learn.S.xp])')))
    n.screenshot(path='pc_licao.png')

    # puzzles
    n.click('#abas [data-v=puzzles]')
    if n.is_visible('#ceS'):
        n.click('#ceS')
    ok('puzzles', m.ate(lambda: J("!!__mesa.tela.acha('#pzGo')"), 8))
    n.screenshot(path='pc_puzzles.png')

    # histórico e progresso
    n.click('#abas [data-v=historico]')
    ok('partida no histórico', m.ate(lambda: J("__mesa.tela.raiz.querySelectorAll('#hiL button').length") == 1, 8))
    n.screenshot(path='pc_hist.png')
    n.click('#abas [data-v=progresso]')
    m.gira(.5)
    ok('progresso', '1' in n.inner_text('#pN') and 'lições' in n.inner_text('#pN'), n.inner_text('#pN').replace('\n', ' '))
    n.click('#abas [data-v=celular]')
    ok('ajustes', m.ate(lambda: J("!!__mesa.telaCfg.acha('#sMute')"), 6))
    A = J("__mesa.telaCfg.raiz.querySelector('.corpo').innerText")
    ok('ajustes sem câmera, voz nem vibração', not any(x in A.lower().split('nuvem')[0] for x in ['narrador', 'vibra', 'câmera', 'celular']), A.replace('\n', ' | ')[:300])
    J("__mesa.telaCfg.acha('#vsB').click()")
    ok('o que mudou', m.ate(lambda: J("(__mesa.telaCfg.acha('#vsL') || {}).innerText || ''").count('celular') >= 1, 5), J("__mesa.telaCfg.acha('#vsN').innerText"))
    n.screenshot(path='pc_ajustes.png', full_page=True)

    # fecha e abre: nada se perde
    n.reload()
    ok('reabriu', m.ate(lambda: n.evaluate('__mesa.on'), 15))
    n.click('#abas [data-v=historico]')
    ok('a partida continua guardada', m.ate(lambda: J("__mesa.tela.raiz.querySelectorAll('#hiL button').length") == 1, 8))
    ok('a lição também', m.k.evaluate('Object.keys(Learn.S.done).length') == 1)
    ok('sem erros na página', not m.erros, m.erros[:4])
    print('falhas:', ruim)
    sys.exit(1 if ruim else 0)
