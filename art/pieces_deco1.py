# Peças Art Déco do Chesslizer: blocos retos, círculos e degraus, com o ouro das peças de verdade.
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
def foot(a=24, bell=(37, 60)):  # dois degraus e o sino com as três taças
    b = 100 - a
    x, y = bell
    X = 100 - x
    return (body(f'M{a+7} 76L{x} {y}H{X}L{b-7} 76Z') + shade(f'M50 {y+1}H{X-.8}L{b-8.300} 75H50Z')
      + f'<circle cx="50" cy="69.500" r="3.700" fill="none" stroke="{AC}" stroke-width="2.200"/>' + line(f'M{a+10.500} 73.800A3.600 3.600 0 0 0 {a+15.500} 67.500M{b-10.500} 73.800A3.600 3.600 0 0 1 {b-15.500} 67.500', 2)
      + body(f'M{a+4} 76H{b-4}V82H{a+4}Z') + body(f'M{a} 82H{b}V88H{a}Z') + shade(f'M50 77H{b-5}V81H50ZM50 83H{b-1}V87H50Z') + line(f'M{a+5.200} 79H{b-5.200}', 2.200))
def collar(y, w, h=5):
    return gold(f'M{50-w} {y}H{50+w}L{50+w-2.500} {y+h}H{50-w+2.500}Z')
P = {}
# peão: esfera com meia-lua dourada
P['P'] = foot(27, (40.500, 63)) + collar(58.500, 11, 4.500) + '<circle cx="50" cy="47.300" r="10.300" fill="BODY" stroke="%s" stroke-width="2.200"/>' % ST + f'<path d="M50 38.100A9.200 9.200 0 0 1 50 56.500A13 13 0 0 0 50 38.100Z" fill="{AC}"/>' + f'<path d="M50 38.100A9.200 9.200 0 0 1 50 56.500" fill="none" stroke="{AC}" stroke-width="1"/>' + light('M43.300 44.500A7.300 7.300 0 0 1 47.500 40.600L47.900 42.800A5 5 0 0 0 45.400 45.300Z')
# torre: três ameias e a treliça em losango
P['R'] = foot() + body('M39 38H61L63 60H37Z') + shade('M50 39H60.200L62 59H50Z') + line('M50 40L58 49.500L50 59L42 49.500Z', 2.200) + body('M33 38L31 21H39.500V27H45.700V21H54.300V27H60.500V21H69L67 38Z') + shade('M50 28H61.500V22H67.800L66 37H50Z') + gold('M32.300 32.300H67.700L67 38H33Z') + line('M32.500 22.300H38.300M46.900 22.300H53.100M61.700 22.300H67.500', 2)
# bispo: a mitra aberta em cima, garra curta à esquerda e a ponta com bolinha à direita
P['B'] = foot() + body('M42 47H58L63 60H37Z') + shade('M50 48H57.300L61.500 59H50Z') + collar(42.500, 13.500) + body('M39 42.500L31.500 33.500L39.500 22.500L43.300 26.500V33L48.500 37.600L54.800 32.500L51.600 25H58.200L68.500 33.500L61 42.500Z') + shade('M55 36L56.200 32.600L53.200 26.200H57.800L67 33.600L60.400 41.400H51Z') + line('M39.900 25.200L41.900 27.300V33.700L48.500 39.500L56.400 33L53.400 26', 1.900) + line('M35.800 33.500L42 41.500M63 34L57.300 41.500', 1.800) + dot(55, 23.300, 3.300)
# dama: leque de cinco pontas
P['Q'] = foot() + body('M43 46H57L63 60H37Z') + shade('M50 47H56.300L61.500 59H50Z') + line('M46.800 47L42.500 59M53.200 47L57.500 59', 1.900) + collar(41, 13) + body('M39 41L29.500 22L39.200 28.500L40.500 17.500L47 27L50 15L53 27L59.500 17.500L60.800 28.500L70.500 22L61 41Z') + shade('M50 19L52.300 29.300L58.700 20.200L59.900 30.300L68 25L60.300 40H50Z') + line('M38.600 37.700H61.400', 2.200) + line('M50 27V36.500M44.500 29L46 36.500M55.500 29L54 36.500', 1.700) + dot(29.500, 21.500, 2.600) + dot(40.500, 16.700, 2.600) + dot(59.500, 16.700, 2.600) + dot(70.500, 21.500, 2.600) + dot(50, 13.300, 3.300)
# rei: coroa em taça com raios e a cruz
P['K'] = foot() + body('M42.500 45H57.500L63 60H37Z') + shade('M50 46H56.800L61.500 59H50Z') + line('M50 46.500V59M46 46.500L42 59M54 46.500L58 59', 1.900) + collar(40, 14) + body('M39.500 40L34 21H66L60.500 40Z') + shade('M50 22H64.600L59.600 39H50Z') + line('M50 39L41 24M50 39L59 24M50 39V24', 1.900) + gold('M33 18.500H67L65.800 23.500H34.200Z') + gold('M47.800 18.500V13H42.500V8.200H47.800V3.800H52.200V8.200H57.500V13H52.200V18.500Z')
# cavalo: o dragão em facetas, com chifre, espinhos e dentinhos
SP = ['M58 28L68 25L65.500 35Z', 'M64 34.500L75 34L69.500 43.500Z', 'M68 43.500L78 46L70 54Z', 'M69 53.500L77 59L68 64Z']
EYE, TEETH = '<path d="M39.500 35.500L44.500 32.300L47 35.500L42.500 37.300Z" fill="EYE" stroke="%s" stroke-width="1.200" stroke-linejoin="round"/>' % ST, f'<path d="M26.300 48.300L28.900 53.800L31.300 47.700ZM32 47.600L34.600 53L37 46.800Z" fill="#fffaf0" stroke="{ST}" stroke-width="1" stroke-linejoin="round"/>'
def knight(eye=EYE, mouth='M24.500 48.500L38.500 46.500', brow='M37.500 32L46.500 28.500', extra='', teeth=TEETH):
    return (foot(24, (35, 63)) + ''.join(map(gold, SP)) + gold('M54.500 29L55 21.500L64 16.800L61 30Z')
      + body('M33 66L36.500 57L44 50.500L38.500 51.500L33 55.500L25.500 54.500L21.500 47L23.500 41.500L31.500 36.500L36.500 29.500L46 26L47.500 20L54.500 27.500L64 33L69.500 43.500L70 55L66.500 66Z')
      + shade('M54.500 29L63.200 34L68.300 44L68.800 55L65.700 65H52L58.500 53L58 40Z') + light('M37.500 30.500L46 27.300L41.500 31.200L33 37.500L25.500 42Z')
      + line('M49 37.500L55 45L51.500 55L43 65M56 33.500L62.500 43L60.500 55L54 65', 2) + line(brow, 2) + eye + teeth + f'<path d="{mouth}" stroke="{ST}" stroke-width="2" fill="none"/><path d="M26 43.800L28.500 42.500" stroke="{ST}" stroke-width="2"/>' + extra)
P['N'] = knight()
FLAME = '<path d="M21 47L12 42L13.500 48L5 48L10 53L6 58L14.500 57L17 61.500L20 55L24 53Z" fill="#e8703a" stroke="%s" stroke-width="1.600" stroke-linejoin="round"/><path d="M18 49.500L13 51.500L15.500 55L19.500 52.500Z" fill="#ffd9a0"/>' % ST
BRASA = {'calm': P['N'], 'happy': knight('<path d="M39 36.500L43 32.500L47 36" fill="none" stroke="EYE" stroke-width="2.400" stroke-linejoin="miter"/>', 'M24.500 46.500L31 50L39.500 44.500', 'M36.500 29.800L46.500 26.800', FLAME), 'hmm': knight(EYE, 'M25 49.500L38.500 48.500', 'M36.500 29.500L47.500 31.800')}
import re
def paint(s, c):
    s = s.replace('BODY', v('light' if c == 'w' else 'dark')).replace('SH"', '.2"' if c == 'w' else '.45"').replace('LT"', '.8"' if c == 'w' else '.16"').replace('"EYE"', '"#c3392b"' if c == 'w' else '"#ff7a2e"')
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
        open(f'brasa-{k}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="8 12 90 78"><g transform="translate(100 0) scale(-1 1)">{paint(BRASA[k], "b")}</g></svg>')
