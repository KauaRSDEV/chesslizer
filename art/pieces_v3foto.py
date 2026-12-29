# Peças do Chesslizer, redesenhadas a partir das fotos do jogo do dono: corpo branco ou preto e pincel seco dourado
# nas quinas, nos aros da base e nos ramos entalhados. Luz de cima, à esquerda.
import re
PAL = {'w': dict(l='#ffffff', m='#f1efea', d='#bdb6a9', cut='#d5cfc3', cut2='#aaa191', ln='#3f2d12', gh='#f7dc98', g='#cf9a3c', gd='#8a5c18', ge='#a8772a', b1='#ffffff', b2='#f0dcae', b3='#c08c3c', eye='#c3392b'),
       'b': dict(l='#3a3a3e', m='#1b1b1e', d='#09090a', cut='#030303', cut2='#000000', ln='#050403', gh='#f6dc8e', g='#bf963f', gd='#5e4414', ge='#8d6a2a', b1='#e9cf82', b2='#8d7130', b3='#2f2611', eye='#ff7a2e')}
def sil(d, w=2.4):
    return f'<path d="{d}" fill="url(#gB)" stroke="LN" stroke-width="{w}" stroke-linejoin="round"/>'
def gold(d, w=2, f='none'):  # traço dourado: fundo escuro, ouro e um fio de luz
    return f'<path d="{d}" fill="{f}" stroke="GD" stroke-width="{w+1:g}" stroke-linecap="round" stroke-linejoin="round"/><path d="{d}" fill="none" stroke="url(#gG)" stroke-width="{w:g}" stroke-linecap="round" stroke-linejoin="round"/>'
def lit(d, w=.9):
    return f'<path d="{d}" fill="none" stroke="GH" stroke-width="{w}" stroke-linecap="round"/>'
def ring(x, y, rx, ry, w=2.1):  # taça da base: fundo escavado e aro dourado
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="url(#gC)" stroke="GD" stroke-width="{w+1:g}"/><ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="none" stroke="url(#gG)" stroke-width="{w}"/>' + lit(f'M{x-rx*.7:g} {y-ry*.72:g}A{rx} {ry} 0 0 1 {x+rx*.3:g} {y-ry*.95:g}')
def base(a=20, y=37, t=8, w=10.5, k=1):  # corpo inteiro: pescoço que abre em sino, três taças e os degraus do pé
    b = 100 - a
    m = (y + 62) / 2
    body = sil(f'M{a+3.5} 87C{a} 79 {a+2} 71 {a+9} 66C{50-w-4} 62.5 {50-w} 58 {50-t+.8:g} {m:g}C{50-t+1.6:g} {m-5:g} {50-t+.6:g} {y+4} {50-t} {y}H{50+t}C{50+t-.6:g} {y+4} {50+t-1.6:g} {m-5:g} {50+t-.8:g} {m:g}C{50+w} 58 {50+w+4} 62.5 {b-9} 66C{b-2} 71 {b} 79 {b-3.5} 87Z') if k else sil(f'M{a+3.5} 87C{a} 79 {a+2} 71 {a+9} 66C{a+17} 62 {b-17} 62 {b-9} 66C{b-2} 71 {b} 79 {b-3.5} 87Z')
    return (body
      + ring(a+9.2, 76.6, 4.3, 5.6, 1.8) + ring(b-9.2, 76.6, 4.3, 5.6, 1.8) + ring(50, 77.4, 8, 6.3)
      + gold(f'M{a+11} 67.5C{a+17} 66 {a+19} 70 {a+20.5} 72.5M{b-11} 67.5C{b-17} 66 {b-19} 70 {b-20.5} 72.5', 1.5)
      + sil(f'M{a+1} 95.6C{a-2} 92 {a-1} 87.6 {a+3} 86.4H{b-3}C{b+1} 87.6 {b+2} 92 {b-1} 95.6Z')
      + f'<path d="M{a+2.5} 90H{b-2.5}" stroke="D" stroke-width="1.2" fill="none"/>' + gold(f'M{a+1.2} 93.8H{b-1.2}', 1.9) + lit(f'M{a+4} 87.6H{b-24}', 1))
def collar(y, w, h=5.5):  # disco com quina dourada
    a, b = 50 - w, 50 + w
    return sil(f'M{a+2} {y}H{b-2}C{b+1.6} {y+h*.2:g} {b+1.6} {y+h*.8:g} {b-3} {y+h}H{a+3}C{a-1.6} {y+h*.8:g} {a-1.6} {y+h*.2:g} {a+2} {y}Z', 2) + gold(f'M{a+1.2} {y+h*.42:g}C{a+w*.6:g} {y+h*.8:g} {b-w*.6:g} {y+h*.8:g} {b-1.2} {y+h*.42:g}', 1.7) + lit(f'M{a+3} {y+h*.4:g}C{a+w*.4:g} {y+h*.62:g} {a+w*.7:g} {y+h*.66:g} 50 {y+h*.68:g}', .8)
def ball(x, y, r, strokes=True):
    s = f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#gO)" stroke="LN" stroke-width="2.2"/>'
    if strokes:
        s += f'<path d="M{x-r*.75:g} {y+r*.1:g}C{x-r*.2:g} {y+r*.34:g} {x+r*.3:g} {y+r*.34:g} {x+r*.8:g} {y+r*.08:g}M{x-r*.6:g} {y+r*.48:g}C{x-r*.1:g} {y+r*.68:g} {x+r*.3:g} {y+r*.66:g} {x+r*.62:g} {y+r*.46:g}M{x-r*.1:g} {y-r*.5:g}C{x+r*.2:g} {y-r*.42:g} {x+r*.45:g} {y-r*.45:g} {x+r*.6:g} {y-r*.52:g}" fill="none" stroke="GD" stroke-width="1" stroke-linecap="round" opacity=".55"/>'
    return s + f'<path d="M{x-r*.62:g} {y-r*.18:g}C{x-r*.52:g} {y-r*.5:g} {x-r*.3:g} {y-r*.66:g} {x-r*.02:g} {y-r*.7:g}" stroke="GH" stroke-width="{r*.17:g}" fill="none" stroke-linecap="round"/>'
P = {}
P['P'] = base(23, 48, 8, 11) + gold('M46 55C49 58 51 62 50 66M54.500 55C53 58 55 61 58 63', 1.4) + collar(45.5, 13, 6) + ball(50, 32, 13.5)
VI = gold('M45.500 41C44 48 50 51 48 57C47 61 42.500 62 41.500 66M54.500 41C56 47 51.500 50 53.500 56C55 60 57.500 61 58.500 65', 1.7) + gold('M48.500 50C51 48 52 45 51 42', 1.3)
P['K'] = base(20) + VI + collar(31.5, 13, 6) + sil('M39.500 32L35.500 19C41 14.800 59 14.800 64.500 19L60.500 32Z') \
  + gold('M36.500 21C40 30.500 46 29.500 50 21.500C54 29.500 60 30.500 63.500 21', 1.7) + gold('M36 18.600C42 15.200 58 15.200 64 18.600', 1.8) + lit('M38.500 17.600C42 16 46 15.500 49 15.500', 1) \
  + f'<path d="M47 15.500L48.200 10.800L43.500 12V5L48.200 6.200L47.300 1.800H52.700L51.800 6.200L56.500 5V12L51.800 10.800L53 15.500Z" fill="url(#gO)" stroke="LN" stroke-width="1.900" stroke-linejoin="round"/>' + lit('M48.800 3.500V7.800M45 6.800V10', 1)
P['Q'] = base(20, 37, 7.5) + VI + collar(31.5, 12, 6) + sil('M40.500 32L38 22L29 13.500C33 15.500 36 15 37.500 11C39.500 14.500 42.500 14.500 44.500 9.500C46 13 48 13.500 50 9C52 13.500 54 13 55.500 9.500C57.500 14.500 60.500 14.500 62.500 11C64 15 67 15.500 71 13.500L62 22L59.500 32Z') \
  + gold('M30.500 13.800C33 15.800 36 15.200 37.500 11.500C39.500 15 42.500 15 44.500 10.500C46 13.800 48 14 50 10.500C52 14 54 13.800 55.500 10.500C57.500 15 60.500 15 62.500 11.500C64 15.200 67 15.800 69.500 13.800', 1.6) \
  + gold('M39.500 23C44 25.500 56 25.500 60.500 23M44.500 24.500L45.500 30M55.500 24.500L54.500 30M50 25V30.500', 1.4) + ball(50, 6.2, 4.4, False)
P['R'] = base(20, 36, 11.5, 13) \
  + gold('M39.500 40C43 43 45.500 42 50 37.500C54.500 42 57 43 60.500 40M50 38C45 43 44 48 50 53C56 48 55 43 50 38ZM50 53C46 55 43 58 41 63M50 53C54 55 57 58 59 63M40.500 51C43 52 44.500 50 45 48M59.500 51C57 52 55.500 50 55 48', 1.5) \
  + collar(31, 15, 6) + sil('M33 32L30.500 13H38V19H44.500V13H55.500V19H62V13H69.500L67 32Z') + gold('M31.800 13.600H37M45.500 13.600H54.500M63 13.600H68.200', 1.9) + gold('M34 25.500C42 28 58 28 66 25.500', 1.7) + lit('M35.500 17L36.800 24M38 19.800H44', 1)
# bispo: chama aberta, com a bolinha na ponta mais alta
P['B'] = base(21, 42, 9, 11) + gold('M44.500 46C50 49 53 53 51 58C50 61.500 45 62 43.500 66M55.500 46C52 49 55 53 57 57C58 60 57 63 58 65', 1.6) + collar(37.5, 14, 6.2) \
  + sil('M41.500 11.500C43.700 14.800 42.800 18 42.800 21.500C42.800 26 45 29.200 48.700 29.200C53 29.200 54.600 25.500 53.900 21C53.300 17.300 51 15 51.200 11.300C51.300 9.300 52.300 8 52.600 6H57.400C57.900 10.200 62 13 64.700 17.800C68.500 24.700 67.500 33.500 59.500 38.500H41.500C33.500 34.500 30.800 26.500 34.300 20C36.200 16.500 39.500 14.800 41.500 11.500Z') \
  + gold('M41.700 15.500C41.300 19 41 22.500 42 25.800C43.300 29.800 46.500 31.300 49.500 30.900C54.300 30.200 56.200 25.800 55.500 21C55 17.500 52.900 15 53.100 11.500', 1.5) + gold('M36.300 22.500C34.800 28 37.300 33.800 42 37M45 32.500C46 34.800 47 36 48 37.300M58.300 14.500C62.200 20 62.800 27 57.800 33.200C56.700 34.500 55.700 36 55.200 37.500', 1.6) \
  + '<path d="M58.300 18.500C60.200 22.500 59.900 27 57.700 30C56.700 26 57.200 22.200 58.300 18.500ZM63 21.500C64.300 26 63.200 30.800 60 34.200C59.500 30.500 61.400 26 63 21.500ZM38.500 23.500C39.500 27.500 41.500 31 42 34.200C38.500 31.500 37.300 27.500 38.500 23.500Z" fill="url(#gC)"/>' + lit('M36.300 20C37.400 18 39 17 40.200 15.500', 1.3) + ball(55, 4.7, 3.7, False)
# cavalo: o dragão da versão anterior (chifre, espinhos, dentinhos) com o pincel dourado
NECK = 'M32 72C30 60 38 53 42 48.500C44 46 42.500 44 39 45C35 46.500 32 49.500 27 49C22.500 48.700 18 45 17 40.500C16.300 37 18 34.500 21 33C25 31 27 26 31 21.500C35 17 40 15 44 14C43 9 45 5 49 2.500C49.500 7.500 52 11 56 14C67 19 73.500 30 72.500 42C71.700 52 67 60 68 72Z'
HORN = 'M53 15C52 9 55 4 62 1C61 7 62 11 65 16Z'
SPK = ['M61 17L74 13L69 25Z', 'M67 25L81 25L72 35Z', 'M70 35L83 39L71.500 45.500Z', 'M69 46L80 53L66 56Z', 'M66 56.500L74.500 63.500L66 66Z']
EYE = '<path d="M34.500 28.500C37.500 24.800 41.500 25 44 27.800C41 30.500 37.500 30.800 34.500 28.500Z" fill="EYE" stroke="LN" stroke-width="1.200"/><path d="M39.700 25.900V29.800" stroke="LN" stroke-width="1.500"/>'
BROW, MOUTH = 'M33 25C37 21 42 20.500 46.500 23', 'M18.500 41C25 41.500 30 39.500 35 37'
TEETH = '<path d="M23.200 41.300L25.300 45.600L27.800 40.700ZM29 40.200L31 44L33.200 38.600Z" stroke="LN" stroke-width="1" stroke-linejoin="round" fill="GH"/>'
def knight(eye=EYE, brow=BROW, mouth=MOUTH, extra='', teeth=TEETH):
    G = lambda d: f'<path d="{d}" fill="url(#gO)" stroke="LN" stroke-width="1.900" stroke-linejoin="round"/>'
    return ''.join(map(G, SPK)) + G(HORN) + sil(NECK) \
      + gold('M57.500 18C66 23 70 32 69.700 42C69 52 64 58 64.500 65', 1.7) + gold('M50.500 26.500C55 27 57 30 57 34M55.500 34.500C60 35.500 62.500 39 62 43.500M49.500 37.500C54.500 38.500 56.500 42 55 46.500M56 47.500C60 49 61 52.500 59.500 56.500M47 50C51.500 51 53.500 54.500 52 59M39.500 57C44 57.500 46.500 60.500 46 65', 1.6) \
      + gold(brow, 1.6) + eye + teeth + f'<path d="{mouth}" stroke="LN" stroke-width="2.200" fill="none" stroke-linecap="round"/>' \
      + '<path d="M21.500 36.300C22.500 35 24 34.800 25 35.500" stroke="LN" stroke-width="1.900" fill="none" stroke-linecap="round"/>' + lit('M28.500 28C32 22 37 18.500 43.500 17.300', 1.8) + lit('M46.300 12.500C46 9.500 46.700 7 48 5.300', 1.4) + base(20, k=0) + extra
P['N'] = knight()
# Brasa, o mentor: o mesmo dragão preto e dourado, com três expressões
FLAME = '<path d="M17 42C10 40 7 45 5 41C5 47 1 47 3 53C5 58 12 58 14 53C15.500 50 14 47 17 46Z" fill="#e8703a" stroke="#0b0806" stroke-width="1.600" stroke-linejoin="round"/><path d="M11 47C8 49 7 52 9 54C11 54.500 12.500 52 11 47Z" fill="#ffd9a0"/>'
BRASA = {'calm': knight(), 'happy': knight('<path d="M34.500 29.500C37 24.600 41.500 24.600 44 29" fill="none" stroke="EYE" stroke-width="2.600" stroke-linecap="round"/>', 'M32 22.300C36 18 42 17.500 46.500 20', 'M18.500 38.500C24 44 31 43 36 36', FLAME, TEETH.replace('<path', '<path transform="translate(.5 1.400)"')), 'hmm': knight(EYE, 'M33 20.500C37 21 42 23 46.500 26.500', 'M19 40.500C24 39 30 40 35 41.500')}
def paint(s, c, gid):
    p = PAL[c]
    for a, b in (('LN', 'ln'), ('EYE', 'eye'), ('GD', 'gd'), ('GH', 'gh'), ('D', 'd')):
        s = s.replace(f'"{a}"', f'"{p[b]}"')
    s = re.sub(r'(\.\d*?)0+(?=[^\d])', lambda m: m[1] if m[1] != '.' else '', s)
    s = re.sub(r'url\(#g([BGCO])\)', rf'url(#{gid}\1)', s)
    G = lambda i, x1, y1, x2, y2, *st: f'<linearGradient id="{gid}{i}" gradientUnits="userSpaceOnUse" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">' + ''.join(f'<stop offset="{o}" stop-color="{k}"/>' for o, k in st) + '</linearGradient>'
    return (G('B', 24, 20, 78, 34, (0, p['l']), (.45, p['m']), (1, p['d'])) + G('G', 25, 0, 72, 40, (0, p['gh']), (.4, p['g']), (.75, p['g']), (1, p['ge']))
      + f'<linearGradient id="{gid}C" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{p["cut2"]}"/><stop offset="1" stop-color="{p["cut"]}"/></linearGradient><radialGradient id="{gid}O" cx=".34" cy=".28" r=".85"><stop offset="0" stop-color="{p["b1"]}"/><stop offset=".45" stop-color="{p["b2"]}"/><stop offset="1" stop-color="{p["b3"]}"/></radialGradient>'), s
def svg(k, c, gid='g', wrap=True, vb='0 0 100 100'):
    d, s = paint(P[k] if k in P else BRASA[k], c, gid)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}"><defs>{d}</defs>{s}</svg>' if wrap else d + s
if __name__ == '__main__':
    for c in 'wb':
        for k in P:
            open(f'{c}{k}.svg', 'w').write(svg(k, c))
    for k in BRASA:  # virado para a direita, para olhar o balão de fala
        d, s = paint(BRASA[k], 'b', 'g')
        open(f'brasa-{k}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 0 90 78"><defs>{d}</defs><g transform="translate(100 1) scale(-1 1)">{s}</g></svg>')
