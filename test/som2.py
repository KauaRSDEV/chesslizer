# som das peças no computador: a partida e a lição tocam pelo núcleo; a revisão e o vídeo, pela janela. Nunca pelos dois
from pc import *

ruim = 0


def ok(t, v, x=''):
    global ruim
    ruim += not v
    print('ok   ' if v else 'FALHA', t, x, flush=True)


ESPIA = """void (() => {
  window.__t = [];
  const toca = Batida.toca;
  Batida.toca = (c, q, v, d) => { __t.push([[].concat(q).join('+'), v]); return toca(c, q, v, d); };
  const osc = AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator = function () {
    if (!__t.length || __t[__t.length - 1][0] !== 'bipe') __t.push(['bipe', 0]);
    return osc.call(this);
  };
})()"""

with sync_playwright() as p:
    m = Pc(p)
    n = m.n
    J = n.evaluate
    ok('aberto', m.abre())
    K = m.k.evaluate
    J(ESPIA)
    K(ESPIA)

    def ouve():
        a, b = K('__t.splice(0)'), J('__t.splice(0)')
        return [x[0] for x in a], [x[0] for x in b], {x[1] for x in a + b if x[0] != 'bipe'}

    n.click('#novo label:has(input[value=two])')
    m.gira(.4)
    n.click('#comeca')
    m.ate(lambda: n.is_visible('#jogo'), 6)
    ouve()
    for a, c, q in (('e2', 'e4', 'lance'), ('d7', 'd5', 'lance'), ('e4', 'd5', 'captura'), ('d8', 'd5', 'captura'), ('f1', 'e2', 'lance'), ('d5', 'g2', 'captura')):
        n.click(f'#lb [data-s={a}]')
        n.click(f'#lb [data-s={c}]')
        m.gira(.5)
        l = ouve()
        ok(f'partida {a}{c}', l[0] == [q] and l[1] == [] and l[2] == {60}, l)
    for a, c, q in (('b1', 'b5', ['invalido']), ('e2', 'b5', ['lance', 'xeque'])):
        n.click(f'#lb [data-s={a}]')
        n.click(f'#lb [data-s={c}]')
        m.gira(.6)
        l = ouve()
        ok(f'partida {a}{c}', l[0] == q and l[1] == [], l)
    n.click('#fim')
    ok('revisão', m.ate(lambda: n.is_visible('#revisao') and 'Revisad' in n.inner_text('#rq'), 60), n.inner_text('#rq'))
    m.gira(.5)
    ouve()
    n.click('.nav [data-g="0"]')
    l = ouve()
    ok('voltar ao começo', l[:2] == ([], ['lance']), l)
    for _ in range(4):
        n.keyboard.press('ArrowRight')
    l = ouve()
    ok('setas do teclado', l[:2] == ([], ['lance', 'lance', 'captura', 'captura']), l)
    n.click('.nav [data-g="9"]')
    ouve()
    n.keyboard.press('ArrowLeft')
    ouve()
    n.keyboard.press('ArrowRight')
    l = ouve()
    ok('xeque na revisão', l[:2] == ([], ['lance+xeque']), l)
    n.keyboard.press('ArrowLeft')
    l = ouve()
    ok('para trás', l[:2] == ([], ['lance']), l)
    m.gira(1)
    ok('parado, silêncio', ouve()[:2] == ([], []))

    # vídeo
    n.click('#film')
    m.gira(.8)
    ok('som marcado no vídeo', n.is_checked('.fm-b'))
    n.screenshot(path='som2_v.png')
    ouve()
    n.click('.fm-play')
    m.gira(4)
    l = ouve()
    ok('a prévia toca pela janela', l[0] == [] and l[1][:3] == ['lance', 'lance', 'captura'], l)
    with n.expect_download(timeout=30000) as dw:
        n.click('.fm-s')
    dw.value.save_as('som2.mp4')
    b = open('som2.mp4', 'rb').read()
    ok('vídeo salvo com som', b'soun' in b and (b'mp4a' in b or b'Opus' in b), f"{len(b) / 1e6:.2f} MB, {'AAC' if b'mp4a' in b else 'Opus'} | {n.inner_text('.fm-m')}")
    n.click('#fmX')

    # o botão dos ajustes vale para a partida e para a revisão
    n.click('#abas [data-v=celular]')
    ok('ajuste na tela', m.ate(lambda: n.locator('#telaCfg #sPeca').is_visible(), 6))
    n.locator('#telaCfg #sPeca').scroll_into_view_if_needed()
    n.screenshot(path='som2_a.png')
    print('  ', n.locator('#telaCfg fieldset', has=n.locator('#sPeca')).inner_text().replace('\n', ' | '))
    n.locator('#telaCfg #sPeca').click()
    ok('chegou ao núcleo', m.ate(lambda: not K('Sound.S.pecas'), 5))
    m.gira(.4)
    n.click('#abas [data-v=revisao]')
    m.gira(.4)
    ouve()
    n.keyboard.press('ArrowLeft')
    n.keyboard.press('ArrowRight')
    ok('desligado, a revisão cala', ouve()[:2] == ([], []))
    n.click('#film')
    m.gira(.5)
    ok('e o vídeo começa desmarcado', not n.is_checked('.fm-b'))
    n.click('#fmX')
    n.click('#abas [data-v=partida]')
    m.gira(.5)
    K("Learn.lesson('mates-legal')")
    m.gira(.5)
    ouve()
    K("SD = Sound, SD.S.pecas = true, SD.apply()")
    m.gira(1)
    J("document.querySelector('#abas [data-v=aprender]').click()")
    m.gira(.8)
    K("void document.getElementById('lsGo').click()")
    m.gira(2)
    ouve()
    for q in ('e2', 'e4'):
        n.locator(f'#tela #lsB [data-s={q}]').click()
        m.gira(.2)
    m.gira(1)
    l = ouve()
    ok('lição: o seu lance e a resposta', l[0] == ['lance', 'lance'] and l[1] == [], l)
    ok('sem erros na página', not m.erros, m.erros[:3])
print('falhas:', ruim)
sys.exit(1 if ruim else 0)
