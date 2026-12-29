# som das peças: toca o som certo em cada lugar em que uma peça anda na tela, some com o botão, e vai no vídeo
import io
import wave
import numpy as np
from learnui import *

ruim = 0


def ok(t, v, x=''):
    global ruim
    ruim += not v
    print('ok   ' if v else 'FALHA', t, x, flush=True)


# anota cada batida e cada bipe, sem deixar de tocar
ESPIA = """(() => {
  window.__t = [];
  const toca = Batida.toca;
  Batida.toca = (c, q, v, d) => { __t.push([].concat(q).join('+')); return toca(c, q, v, d); };
  const osc = AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator = function () {
    if (__t[__t.length - 1] !== 'bipe') __t.push('bipe');
    return osc.call(this);
  };
})()"""

with sync_playwright() as p:
    b, g = page(p, args=['--autoplay-policy=no-user-gesture-required'])
    er = []
    g.on('pageerror', lambda e: er.append(str(e)))
    J = g.evaluate
    J(ESPIA)

    def ouve():
        l = J('__t.splice(0)')
        return l

    # as ondas: sem estouro, curtas, e cada uma diferente da outra
    for q in ('lance', 'captura', 'roque', 'promocao', 'xeque', 'mate', 'derrota', 'empate', 'invalido', 'tempo'):
        x = np.array(J(f"[...Batida.onda('{q}', 48000)]"))
        f = np.abs(np.fft.rfft(x)) ** 2
        cen = (f * np.fft.rfftfreq(len(x), 1 / 48000)).sum() / f.sum()
        perto = np.abs(x[-240:]).max()
        forte = max(np.sqrt((x[i:i + 2400] ** 2).mean()) for i in range(0, max(1, len(x) - 2400), 240)) if len(x) > 2400 else np.sqrt((x ** 2).sum() / 2400)
        ok(f'onda {q}', np.abs(x).max() < .91 and .1 < forte < .165 and len(x) / 48000 < 2 and perto < .02, f'força {forte:.2f}, {len(x) / 48:.0f} ms, centro {cen:.0f} Hz, fim {perto:.4f}')

    # dois jogadores na tela
    g.click('#noCam')
    g.wait_for_timeout(300)
    ouve()
    for u, q in (('e2e4', 'lance'), ('d7d5', 'lance'), ('e4d5', 'captura'), ('d8d5', 'captura'), ('g1f3', 'lance'), ('d5e4', 'xeque'),
                 ('f1e2', 'lance'), ('g8f6', 'lance'), ('e1g1', 'roque')):
        a, c = u[:2], u[2:]
        g.click(f'#lb [data-s={a}]')
        g.click(f'#lb [data-s={c}]')
        g.wait_for_timeout(350)
        l = ouve()
        ok(f'partida {u}', l == ([q] if q != 'xeque' else ['lance', 'xeque']), l)

    # desligado: volta o bipe do lance lido
    J('__ajustes()')
    ok('vem ligado de fábrica', J("document.getElementById('sPeca').checked"))
    J("document.getElementById('sPeca').click()")
    ouve()
    J("__toca('b8c6')")
    g.wait_for_timeout(300)
    l = ouve()
    ok('desligado, só o bipe', l == ['bipe'], l)
    J("document.getElementById('sPeca').click()")
    l = ouve()
    ok('ligar já mostra o som', l == ['lance'], l)
    J("document.getElementById('sMute').click()")
    J("__toca('b1c3')")
    g.wait_for_timeout(300)
    l = ouve()
    ok('silenciado, nada toca', l == [], l)
    J("document.getElementById('sMute').click()")
    g.click('#end') if g.is_visible('#end') else None
    g.wait_for_timeout(600)

    # revisão: um som por passo, do lance certo, e nenhum quando a tela só se redesenha
    g.wait_for_function("document.getElementById('prog').textContent.startsWith('Revisão completa')", timeout=60000)
    ouve()
    g.click('#r0')
    ok('revisão, voltar ao começo', ouve() == ['lance'])
    J("(document.getElementById('det').click(), document.getElementById('det').click())")
    ok('redesenhar não toca', ouve() == [])
    l = []
    for _ in range(4):
        g.click('#r2')
        l += ouve()
    ok('revisão, para a frente', l == ['lance', 'lance', 'captura', 'captura'], l)
    g.click('#r1')
    ok('revisão, para trás', ouve() == ['lance'])
    g.click('#r3')
    ouve()
    g.click('#r2')
    ok('no fim, nada', ouve() == [])

    # vídeo: a trilha bate com os lances
    d = J("""async () => {
      const P = { pecas: PIECES, tabuleiro: getComputedStyle(document.getElementById('lb')).backgroundImage.replace(/^url\\(["']?|["']?\\)$/g, ''), marca: document.querySelector('#logo svg').outerHTML };
      const d = __app.gravar.dados();
      const o = { gira: false, notas: true, ritmo: 'normal', som: true };
      const c = await Filme.cine(d, o, P);
      const t = performance.now();
      const v = await Filme.animado(d, o, P, () => {});
      const ms = performance.now() - t;
      const m = await Filme.animado(d, { ...o, som: false }, P, () => {});
      const u = x => new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result.split(',')[1]); f.readAsDataURL(x); });
      const ctx = new OfflineAudioContext(1, 48000, 48000);
      let som = null;
      try { som = [...(await ctx.decodeAudioData(await v.arrayBuffer())).getChannelData(0)].map(x => Math.round(x * 32767)); } catch (e) { som = String(e); }
      const tag = document.createElement('video');
      tag.src = URL.createObjectURL(v);
      await new Promise((r, n) => { tag.onloadedmetadata = r; tag.onerror = () => n(tag.error.message); });
      return { b: c.batidas, dur: c.dur, tag: tag.duration, mudo: v.mudo, n: v.size, nm: m.size, ms, som, v: await u(v), m: await u(m) };
    }""")
    import base64
    open('som.mp4', 'wb').write(base64.b64decode(d['v']))
    open('som_mudo.mp4', 'wb').write(base64.b64decode(d['m']))
    ok('vídeo com som', not d['mudo'] and d['n'] > d['nm'], f"{d['n'] / 1e6:.2f} MB, sem som {d['nm'] / 1e6:.2f} MB, {d['ms'] / 1000:.1f} s")
    ok('a duração não mudou', abs(d['tag'] - d['dur']) < .3, f"{d['tag']:.2f} e {d['dur']:.2f}")
    x = np.array(d['som'], dtype=float) if isinstance(d['som'], list) else np.zeros(1)
    fora = []
    for k, q in enumerate(d['b']):
        i = int(q['t'] * 48000)
        junto = k and q['t'] - d['b'][k - 1]['t'] < .5
        antes = np.abs(x[max(0, i - 4800):max(1, i - 960)]).max(initial=0)
        l = np.nonzero(np.abs(x[max(0, i - 960):i + 9600]) > 6000)[0]
        at = (l[0] - 960) / 48 if len(l) else 999
        if antes > 1500 and not junto or not -15 < at < 60:
            fora.append((round(q['t'], 2), q['q'], round(at), int(antes)))
    ok('cada batida no instante do lance', len(x) > 48000 and not fora, fora or f"{len(d['b'])} batidas")
    w = wave.open('som.wav', 'wb')
    w.setparams((1, 2, 48000, 0, 'NONE', ''))
    w.writeframes(x.astype('<i2').tobytes())
    w.close()

    # a prévia do vídeo toca junto
    g.click('#film')
    g.wait_for_timeout(700)
    ouve()
    J("document.querySelector('.fm-play').click()")
    g.wait_for_timeout(4200)
    l = ouve()
    ok('a prévia toca', l[:3] == ['lance', 'lance', 'captura'], l)
    J("document.querySelector('.fm-b').click()")
    g.wait_for_timeout(2500)
    ok('desmarcado, a prévia cala', ouve() == [])
    g.screenshot(path='som_v.png')
    J("document.getElementById('fmX').click()")

    # lições e puzzles
    g.click('#logo')
    g.click('#tabs [data-v=learn]')
    J("Learn.lesson('mates-legal')")
    n = 0
    tudo = []
    while J('!!Learn.step') and n < 25:
        n += 1
        solve(g)
        tudo += ouve()
    ok('lição: peças, xeque e mate', len(tudo) >= 10 and any('xeque' in x for x in tudo) and tudo[-1] == 'lance+mate', tudo[:16])
    ok('sem erros na página', not er, er[:3])
    b.close()
print('falhas:', ruim)
sys.exit(1 if ruim else 0)
