# sons da partida no celular: xeque, mate, derrota, empate, lance inválido e pouco tempo, cada um no seu momento e uma vez só
from learnui import *

ruim = 0


def ok(t, v, x=''):
    global ruim
    ruim += not v
    print('ok   ' if v else 'FALHA', t, x, flush=True)


# anota cada chamada de som, com o instante marcado para começar e terminar, e cada fala
ESPIA = """(() => {
  window.__t = [];
  const toca = Batida.toca;
  Batida.toca = (c, q, v, d) => {
    const r = toca(c, q, v, d);
    __t.push([[].concat(q).join('+'), Math.max(c.currentTime, d || 0), r.segue, r.fim]);
    return r;
  };
  const osc = AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator = function () {
    if (!__t.length || __t[__t.length - 1][0] !== 'bipe') __t.push(['bipe', this.currentTime, 0, 0]);
    return osc.call(this);
  };
  const fala = Android.speak;
  window.__f = [];
  Android.speak = t => { __f.push([t, performance.now()]); return fala(t); };
})()"""

with sync_playwright() as p:
    def nova(modo='two', relogio='', cor='w', bot=()):
        b, g = page(p, args=['--autoplay-policy=no-user-gesture-required'])
        g.on('pageerror', lambda e: ok('erro na página', False, str(e)))
        g.evaluate(ESPIA)
        g.click(f'input[name=mode][value={modo}] + span')
        if modo == 'bot':
            g.click(f'input[name=col][value={cor}] + span')
            g.evaluate("l => { const f = [...l]; __app.Bot.think = async () => f.shift() || null; }", list(bot))
        if relogio:
            g.select_option('#tc', relogio)
        g.click('#noCam')
        g.wait_for_timeout(400)
        g.evaluate('__t.splice(0)')
        return b, g

    def ouve(g, ms=350):
        g.wait_for_timeout(ms)
        return g.evaluate('__t.splice(0)')

    def joga(g, lances):
        for u in lances.split():
            g.evaluate('u => __toca(u)', u)
            g.wait_for_timeout(120)

    nomes = lambda l: [x[0] for x in l]

    # mate do pastor, dois jogadores: captura, e o mate depois dela, sem bipe
    b, g = nova()
    joga(g, 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6')
    ouve(g)
    joga(g, 'h5f7')
    l = ouve(g)
    ok('mate de um dos dois', nomes(l) == ['captura', 'mate'], nomes(l))
    ok('o mate entra depois da captura', len(l) == 2 and abs(l[1][1] - l[0][2]) < .03, [round(x, 2) for x in (l[0][1], l[0][2], l[1][1])])
    g.wait_for_timeout(900)
    f = g.evaluate('__f')
    ok('a voz anuncia o mate', any('mate' in x[0].lower() for x in f), [x[0] for x in f[-3:]])
    g.evaluate("document.getElementById('end').click()")
    g.wait_for_timeout(600)
    ouve(g)
    g.click('#r1')
    ouve(g, 700)
    g.click('#r2')
    l = ouve(g)
    ok('na revisão, igual', nomes(l) == ['captura+mate'], nomes(l))
    b.close()

    # contra o bot: perder e ganhar
    b, g = nova('bot', bot=('e7e5', 'd8h4'))
    joga(g, 'f2f3')
    g.wait_for_timeout(2600)
    joga(g, 'g2g4')
    ouve(g)
    ok('o bot deu mate', until(g, "__app.s.moves.length === 4", 8))
    l = ouve(g)
    ok('derrota', nomes(l)[-2:] == ['lance', 'derrota'], nomes(l))
    g.evaluate("document.getElementById('end').click()")
    g.wait_for_timeout(600)
    ouve(g)
    g.click('#r1')
    ouve(g, 700)
    g.click('#r2')
    l = ouve(g)
    ok('derrota também na revisão', nomes(l) == ['lance+derrota'], nomes(l))
    q = g.evaluate("""async () => {
      const P = { pecas: PIECES, tabuleiro: getComputedStyle(document.getElementById('lb')).backgroundImage.replace(/^url\\(["']?|["']?\\)$/g, ''), marca: document.querySelector('#logo svg').outerHTML };
      return (await Filme.cine(__app.gravar.dados(), { gira: false, notas: true, ritmo: 'normal', som: true }, P)).batidas.map(x => x.q);
    }""")
    ok('e no vídeo', q == ['lance', 'lance', 'lance', 'lance', 'derrota'], q)
    b.close()

    b, g = nova('bot', bot=('e7e5', 'b8c6', 'g8f6'))
    for u in ('e2e4', 'f1c4', 'd1h5'):
        n = g.evaluate('__app.s.moves.length')
        joga(g, u)
        until(g, f'__app.s.moves.length === {n + 2}', 8)
    ouve(g, 900)
    joga(g, 'h5f7')
    l = ouve(g)
    ok('vitória contra o bot', nomes(l) == ['captura', 'mate'], nomes(l))
    b.close()

    # empate por repetição
    b, g = nova()
    joga(g, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1')
    ouve(g)
    joga(g, 'f6g8')
    l = ouve(g)
    ok('empate', nomes(l) == ['lance', 'empate'], nomes(l))
    b.close()

    # lance inválido, xeque com câmera desligada, e o relógio
    b, g = nova(relogio='10|0')
    g.click('#lb [data-s=e2]')
    g.click('#lb [data-s=e5]')
    l = ouve(g)
    ok('lance inválido', nomes(l) == ['invalido'], nomes(l))
    joga(g, 'e2e4 f7f6')
    ouve(g)
    joga(g, 'd1h5')
    l = ouve(g)
    ok('xeque', nomes(l) == ['lance', 'xeque'], nomes(l))
    joga(g, 'g7g6')
    ouve(g, 600)
    g.evaluate('__app.clk.left.w = 30400')
    l = ouve(g, 1500)
    ok('trinta segundos', nomes(l) == ['tempo+tempo+tempo'], nomes(l))
    g.evaluate('__app.clk.left.w = 12000')
    l = ouve(g, 1200)
    ok('dez segundos', nomes(l) == ['tempo+tempo+tempo'], nomes(l))
    g.evaluate('__app.clk.left.w = 3000')
    l = ouve(g, 1200)
    ok('tempo esgotado', nomes(l) == ['mate'], nomes(l))
    b.close()

    b, g = nova('bot', '10|0', bot=('e7e5',))
    joga(g, 'e2e4')
    until(g, '__app.s.moves.length === 2', 8)
    ouve(g, 600)
    g.evaluate('__app.clk.left.w = 1500')
    l = ouve(g, 2200)
    ok('perder no tempo para o bot', nomes(l) == ['derrota'], nomes(l))
    b.close()

    # desligado: volta tudo a ser como o usuário marcou nos avisos
    b, g = nova()
    g.evaluate("Sound.S.pecas = false; Sound.S.ev.mate[1] = 1; Sound.S.ev.bad[1] = 0")
    joga(g, 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6')
    g.click('#lb [data-s=e4]')
    g.click('#lb [data-s=e5]')
    ouve(g, 800)
    joga(g, 'h5f7')
    l = ouve(g, 900)
    ok('desligado, só bipe', set(nomes(l)) == {'bipe'}, nomes(l))
    g.evaluate("Sound.S.pecas = true; Sound.S.mute = true; Sound.notify('mate', 'x'); Sound.notify('time', 'x'); Sound.peca()")
    ok('silenciado, nada', ouve(g) == [])
    b.close()

    # promoção: a peça, o som da promoção e o que mais vier no lance
    b, g = nova()
    joga(g, 'e2e4 d7d5 e4d5 c7c6 d5c6 a7a6 c6b7 a6a5')
    ouve(g)
    joga(g, 'b7a8q')
    l = ouve(g)
    ok('promoção capturando', nomes(l) == ['captura+promocao'], nomes(l))
    t = g.evaluate("[['e8=Q', 0], ['e8=D+', 0], ['bxa8=Q#', 1], ['e8=Q#', 0, 'derrota']].map(a => Batida.tipos(...a).join('+'))")
    ok('promoção com xeque e mate', t == ['lance+promocao', 'lance+promocao+xeque', 'captura+promocao+mate', 'lance+promocao+derrota'], t)
    b.close()

    # um aviso só, desligado na tabela dos ajustes
    b, g = nova(relogio='10|0')
    g.click('#set')
    g.wait_for_timeout(300)
    marcado = lambda k: g.is_checked(f'#ev-{k}-1')
    ok('na tabela, os sons da partida vêm marcados', all(marcado(k) for k in ('check', 'mate', 'draw', 'bad', 'time', 'flag')) and not marcado('grade'))
    g.click('#ev-check-1')
    g.click('#ev-bad-1')
    g.screenshot(path='som3_a.png')
    g.click('#cfgX')
    ouve(g)
    joga(g, 'e2e4 f7f6 d1h5')
    l = ouve(g)
    ok('xeque desmarcado: só a peça', nomes(l) == ['lance'] * 3, nomes(l))
    g.click('#lb [data-s=a7]')
    g.click('#lb [data-s=a5]')
    ok('lance inválido desmarcado', ouve(g) == [])
    g.click('#set')
    g.evaluate("document.querySelector('[data-all=v]').click()")
    ok('só voz desmarca todos', not any(marcado(k) for k in ('check', 'mate', 'draw', 'bad', 'time', 'flag')))
    g.evaluate("document.querySelector('[data-all=\"0\"]').click()")
    ok('voltar ao padrão marca de novo', marcado('check') and marcado('bad'))
    g.click('#sPeca')
    ok('sem os sons, a tabela volta a ser do bipe', not marcado('check') and marcado('time'))
    b.close()

    # lições: destino impossível soa como lance inválido; o mate certo não leva bipe por cima
    b, g = nova()
    g.click('#logo')
    g.click('#tabs [data-v=learn]')
    g.evaluate("Learn.lesson('mates-legal')")
    tudo = []
    testado = False
    for _ in range(25):
        if not g.evaluate('!!Learn.step'):
            break
        solve(g)
        l = ouve(g, 50)
        tudo.append(nomes(l))
    com = [x for x in tudo if any('mate' in y for y in x)]
    ok('lição: mate soa', bool(com), com[:3])
    ok('e sem bipe em cima', com and all(x[-1:] != ['bipe'] for x in com), com[:3])
    b.close()
print('falhas:', ruim)
sys.exit(1 if ruim else 0)
