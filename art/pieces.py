# Peças do Chesslizer: geometria limpa (discos, taças, arcos espelhados) tirada das fotos das peças de verdade.
# viewBox 0 0 100 100, base em y=88, centro em x=50. Alturas: peão 52, torre/cavalo/bispo 68, dama 78, rei 85.
# Cores só por variável CSS: --piece-light, --piece-dark, --piece-stroke, --piece-accent.
THEME = {'--piece-light': '#f6f3ec', '--piece-dark': '#1d1d21', '--piece-stroke': '#17110a', '--piece-accent': '#d3a243'}
v = lambda n: f'var(--piece-{n},{THEME["--piece-"+n]})'
ST, AC = v('stroke'), v('accent')
def body(d, w=2.2):
    return f'<path d="{d}" fill="BODY" stroke="{ST}" stroke-width="{w}" stroke-linejoin="round"/>'
# lado direito, na sombra
def shade(d):
    return f'<path d="{d}" fill="{ST}" opacity="SH"/>'
# faceta que pega luz
def light(d):
    return f'<path d="{d}" fill="#fff" opacity="LT"/>'
# bloco dourado
def gold(d):
    return f'<path d="{d}" fill="{AC}" stroke="{ST}" stroke-width="1.6" stroke-linejoin="round"/>'
def line(d, w=2.4):
    return f'<path d="{d}" fill="none" stroke="{AC}" stroke-width="{w}" stroke-linejoin="miter" stroke-linecap="butt"/>'
def dot(x, y, r):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{AC}" stroke="{ST}" stroke-width="1.6"/>'
# taça vazada
def ring(x, y, rx, ry=None):
    return f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry or rx}" fill="{ST}" fill-opacity="RG" stroke="{AC}" stroke-width="2.200"/>'
def foot(a=25, x=42.500, y=45, g=39):  # dois degraus e o corpo inteiro, do sino com as três taças até o pescoço
    b = 100 - a
    X, G = 100 - x, 100 - g
    m = 58 if y < 55 else y
    up = f'C{g+1.5} 53 {x} 50 {x} {y}' if y < 55 else ''
    dn = f'C{X} 50 {G-1.500} 53 {G} 58' if y < 55 else ''
    u2 = f'{X-1} {y+1}C{X-1} 50 {G-2.500} 53 {G-1} 58' if y < 55 else f'{G-1} {y+1}'
    return (body(f'M{a+3} 77C{a+3} 69 {g-1} 66 {g} {m}{up}H{X}{dn}C{G+1} 66 {b-3} 69 {b-3} 77Z') + shade(f'M52 {y+1}L{u2}C{G} 66.500 {b-4.300} 69.500 {b-4.100} 76H57C58 69 52 65 52 {y+1}Z')
      + ring(50, 70.500, 4.600) + ring(a+9.600, 72, 2.700, 3.400) + ring(b-9.600, 72, 2.700, 3.400)
      + body(f'M{a+2} 77H{b-2}L{b} 82.500H{a}Z') + gold(f'M{a-1} 82.500H{b+1}V88H{a-1}Z') + shade(f'M52 78H{b-2.700}L{b-1.200} 81.600H52Z') + line(f'M{a+2.200} 79.700H{b-2.200}', 1.500))
def collar(y, w, h=5):  # dois discos: o de cima no corpo, o de baixo em ouro
    return body(f'M{50-w+3} {y}H{50+w-3}L{50+w} {y+h*.55}H{50-w}Z') + gold(f'M{50-w} {y+h*.55}H{50+w}L{50+w-4} {y+h+1}H{50-w+4}Z')
def branch(x, y, t):  # ramos espelhados que sobem do sino
    return line(f'M50 65.500C50 {(65.5+y)/2+2:.1f} {50-t} {(65.5+y)/2+3:.1f} {50-t} {y}M50 65.500C50 {(65.5+y)/2+2:.1f} {50+t} {(65.5+y)/2+3:.1f} {50+t} {y}', 1.900)
P = {}
# peão: a esfera dourada sobre o disco
P['P'] = foot(28, 43, 60, 43) + collar(55.500, 11, 4.500) + dot(50, 46.500, 10.500).replace('1.6"', '2.200"') + shade('M54 37A10.300 10.300 0 0 1 49 56.600A15 15 0 0 0 54 37Z').replace('SH','.14') + light('M42.800 44.500A7.800 7.800 0 0 1 47.800 39.700L48.300 42A5.500 5.500 0 0 0 45 45.200Z')
# torre: cinco ameias de ouro e a coluna trançada
P['R'] = foot(25, 39.500, 34) + line('M50 65C50 58 43 56 43 49.500C43 43 57 43.500 57 37M50 65C50 58 57 56 57 49.500C57 43 43 43.500 43 37', 1.900) + body('M37 30H63L60.500 35.500H39.500Z') + gold('M34.500 20H40V23.800H43V20H47.300V23.800H52.700V20H57V23.800H60V20H65.500L64 31H36Z')
# bispo: a taça aberta, chifre curto de um lado e a ponta alta com a bolinha do outro
P['B'] = foot(25, 42, 45) + branch(50, 47.500, 4.500) + collar(41, 13.500) + body('M42 41C34 36.500 33.500 27.500 42 21.500C44 24.500 43 29 45.500 31.500C48.500 34 52.500 32 52.500 28C52.500 25 51 23 52.300 19.500L58.200 19.500C59 24 66.500 27 65.500 33.500C65 37.500 61.500 39.800 58 41Z') + shade('M56.500 20.500C58 25.500 65 28 64.400 33.500C64 37 60.500 39.200 57.500 40.100H53C58.500 36 58.500 27 56.500 20.500Z') + line('M41.600 23.500C41.600 28 41.800 31.800 45 34C49.500 36.800 55 33.500 55 28.500C55 25.500 53.800 23.800 54.500 20.500', 1.900) + line('M36.800 30C37 35 41 37 44 40.300M61.800 28C62.500 34 59 37 55.500 40.300M50 36V40.300', 1.700) + dot(55.200, 17, 3.600)
# dama: a coroa alta de pontas e a cúpula com a bolinha
P['Q'] = foot(25, 43, 42) + branch(50, 44.500, 3.800) + collar(37, 13) + body('M40.500 37L37.500 22H62.500L59.500 37Z') + shade('M52 23H61.300L58.600 36.200H52Z') + line('M44.500 36L42.800 25M50 36V25M55.500 36L57.200 25', 1.800) + dot(50, 18.500, 6) + gold('M37.500 24.500L31.500 15.500L38.500 18.500L41.300 14L45.700 19.300L50 14.800L54.300 19.300L58.700 14L61.500 18.500L68.500 15.500L62.500 24.500Z') + dot(50, 12.300, 2.800)
# rei: a taça larga com a tampa e a cruz
P['K'] = foot(25, 42.5, 42) + branch(50, 44.500, 4) + collar(37, 14) + body('M40.500 37L42 33L35.500 19.500H64.500L58 33L59.500 37Z') + shade('M52 20.500H63L57 33L58.200 36.200H52Z') + line('M37.800 22.500C39 30 48.500 30 50 22.500C51.500 30 61 30 62.200 22.500M42.500 33.300H57.500', 1.900) + gold('M34 16H66L64 21H36Z') + gold('M44 16L46 13.300H54L56 16Z') + gold('M48.200 13.300L47.800 10.300L43 11.500V5.500L47.800 6.700L47.300 3H52.700L52.200 6.700L57 5.500V11.500L52.200 10.300L51.800 13.300Z')
# cavalo: pescoço em arco, chifre para trás, crina de espinhos e os dentinhos
def mane():  # fileira de espinhos pequenos em gancho, do alto da cabeça até a base do pescoço
    bz = lambda q, t: tuple((1-t)**3*q[0][i] + 3*t*(1-t)**2*q[1][i] + 3*t*t*(1-t)*q[2][i] + t**3*q[3][i] for i in (0, 1))
    A, B = [(48, 21.500), (62, 20.500), (71.500, 31), (71.500, 44)], [(71.500, 44), (71.500, 53), (66.500, 57), (66.500, 64.500)]
    c = [bz(A, t/60) for t in range(18, 61)] + [bz(B, t/40) for t in range(1, 32)]
    d = [0]
    for a, b in zip(c, c[1:]):
        d.append(d[-1] + ((a[0]-b[0])**2 + (a[1]-b[1])**2)**.5)
    at = lambda z: next(q for q, e in zip(c, d) if e >= z - 1e-6)
    n = 9
    o = []
    for k in range(n):
        a, b = at(d[-1]*k/n), at(d[-1]*(k+.920)/n)
        tx, ty = b[0]-a[0], b[1]-a[1]
        L = (tx*tx+ty*ty)**.5
        tx, ty = tx/L, ty/L
        nx, ny = ty, -tx
        m = 5.600
        T = (a[0]+nx*m-tx*1.200, a[1]+ny*m-ty*1.200)
        q1 = (b[0]+nx*2.600-tx*.300, b[1]+ny*2.600-ty*.300)
        q2 = (a[0]+nx*2.400+tx*1.200, a[1]+ny*2.400+ty*1.200)
        I = (-nx*1.500, -ny*1.500)
        o.append(gold(f'M{b[0]+I[0]:.1f} {b[1]+I[1]:.1f}L{b[0]:.1f} {b[1]:.1f}Q{q1[0]:.1f} {q1[1]:.1f} {T[0]:.1f} {T[1]:.1f}Q{q2[0]:.1f} {q2[1]:.1f} {a[0]:.1f} {a[1]:.1f}L{a[0]+I[0]:.1f} {a[1]+I[1]:.1f}Z').replace('1.6"', '1.300"'))
    return ''.join(o)
HORN = gold('M43.500 25.500C49.500 29.800 57 28.500 59.300 22.500C60.500 19 60 15.500 64 10.500C57.500 11.800 54.600 15.300 53.500 18.800C52 23 48.500 24.700 43.500 25.500Z')
FAR = gold('M41 25.500C41.500 18 44.500 12.500 51 9C48.500 13 49.500 18.500 47.500 23.500Z')
EYE, TEETH = '<path d="M38.500 32.800L43.500 29.800L46 32.800L41.500 34.500Z" fill="EYE" stroke="%s" stroke-width="1.200" stroke-linejoin="round"/>' % ST, f'<path d="M26.200 44.700L28.600 49.800L31 44.300ZM32 44.200L34.500 49.200L36.800 43.500Z" fill="#fffaf0" stroke="{ST}" stroke-width="1" stroke-linejoin="round"/>'
def knight(eye=EYE, mouth='M24.500 45L38.500 43', extra='', teeth=TEETH):
    return (foot(24, 36, 60, 36) + mane() + FAR
      + body('M33.500 64.500C33.500 57 43.500 55.500 46.500 48.500C47 46 45.500 45.500 43.500 46.800L38 49L33 52L26 51.300C22.300 49.500 20.500 46.300 21 42.800C21.400 39.300 22.800 37.200 25.300 36.900C27.300 36.700 28.700 36.900 30 35.400L36 28.500C39 25 43.500 22.500 48 21.500C62 20.500 71.500 31 71.500 44C71.500 53 66.500 57 66.500 64.500Z')
      + shade('M56 23.800C65 27 70.200 34.500 70.200 44C70.200 53 65.500 56.500 65.200 63.500H54C62 55 64 37 56 23.800Z') + light('M37 29.500C39.500 26.800 42 25 45 24L40.500 28.800L32.800 35.800L26 39.800C27 37.800 29.800 38.500 31.300 36.400Z')
      + line('M50 34.500C55.500 38 55.500 47 49 53C45 56.500 41 58.500 39.500 63M57.500 31.500C63 38 62.500 49 56 55.500C53 58.500 51.500 60.500 51 63M66 47C65.500 54 60.500 57 60 63', 2) + HORN + eye + teeth + f'<path d="{mouth}" stroke="{ST}" stroke-width="2" fill="none"/><path d="M25.800 40.500L28.300 39.200" stroke="{ST}" stroke-width="2"/>' + extra)
P['N'] = knight()
FLAME = '<path d="M21 43.500L12 38.500L13.500 44.500L5 44.500L10 49.500L6 54.500L14.500 53.500L17 58L20 51.500L24 49.500Z" fill="#e8703a" stroke="%s" stroke-width="1.600" stroke-linejoin="round"/><path d="M18 46L13 48L15.500 51.500L19.500 49Z" fill="#ffd9a0"/>' % ST
BRASA = {'calm': P['N'], 'happy': knight('<path d="M38 33.500L42 29.700L46 33" fill="none" stroke="EYE" stroke-width="2.400" stroke-linejoin="miter"/>', 'M24.500 43L31 46.500L39.500 41', FLAME), 'hmm': knight('<path d="M38 31.500L47 31.500L45.500 34L40 34.500Z" fill="EYE" stroke="%s" stroke-width="1.200" stroke-linejoin="round"/>' % ST, 'M25 46L38.500 45')}
import re
def paint(s, c):
    s = s.replace('BODY', v('light' if c == 'w' else 'dark')).replace('SH"', '.2"' if c == 'w' else '.45"').replace('RG"', '.24"' if c == 'w' else '.7"').replace('LT"', '.8"' if c == 'w' else '.16"').replace('"EYE"', '"#c3392b"' if c == 'w' else '"#ff7a2e"')
    return re.sub(r'(\.\d*?)0+(?=[^\d])', lambda m: m[1] if m[1] != '.' else '', s)
def flat(s):  # sem variáveis, para quem não entende CSS (ícone, cena)
    return re.sub(r'var\(--piece-\w+,(#\w+)\)', r'\1', s)
def svg(k, c, gid='g', wrap=True, vb='0 0 100 100'):
    s = paint(P[k] if k in P else BRASA[k], c)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{s}</svg>' if wrap else flat(s)
if __name__ == '__main__':
    for c in 'wb':
        for k in P:
            open(f'{c}{k}.svg', 'w').write(svg(k, c))
    for k in BRASA:
        open(f'brasa-{k}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="9 4 88 88"><g transform="translate(100 0) scale(-1 1)">{paint(BRASA[k], "b")}</g></svg>')
