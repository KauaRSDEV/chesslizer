# Peças originais do Chesslizer: marfim entalhado e bronze escurecido. Luz sempre de cima, à esquerda.
import subprocess, re
PAL = {'w': dict(hi='#fffdf6', l='#f8f2e4', m='#e6dbc4', d='#b7a688', cut='#8d7a5c', ln='#3a2f22', eye='#d9531e'),
       'b': dict(hi='#d9b98a', l='#8b7354', m='#4a3d2f', d='#1f1914', cut='#0f0b08', ln='#0b0806', eye='#ff7a2e')}
def mirror(d):  # espelha um caminho absoluto em x=50
    n = [0]
    def f(m):
        n[0] += 1
        return ('%g' % (100 - float(m[0]))) if n[0] % 2 else m[0]
    return re.sub(r'-?\d+\.?\d*', f, d)
def body(d, w=2.6):
    return f'<path d="{d}" fill="url(#g)" stroke="LN" stroke-width="{w}" stroke-linejoin="round"/>'
def cup(x, y, r, ry=None):  # as "taças" ocas da base
    ry = ry or r * .86
    return f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{ry}" fill="CUT" stroke="LN" stroke-width="1.3"/><path d="M{x-r*.8:g} {y+ry*.35:g}A{r} {ry} 0 0 0 {x+r*.85:g} {y+ry*.3:g}" fill="none" stroke="HI" stroke-width="1.7" stroke-linecap="round"/>'
def base(w=0):  # w alarga
    a, b = 21 - w, 79 + w
    return (body(f'M{a+5} 86C{a-1} 78 {a+2} 70 {a+13} 65H{b-13}C{b-2} 70 {b+1} 78 {b-5} 86Z')
      + cup(a+11.5, 76.5, 5.4) + cup(50, 77.5, 7.4) + cup(b-11.5, 76.5, 5.4)
      + body(f'M{a+1} 95.5C{a-3} 91 {a-1} 86.5 {a+3} 85.5H{b-3}C{b+1} 86.5 {b+3} 91 {b-1} 95.5Z')
      + f'<path d="M{a+3} 89.6H{b-14}" stroke="HI" stroke-width="1.5" stroke-linecap="round" fill="none"/><path d="M{a+1.5} 92.6H{b-1.5}" stroke="D" stroke-width="1.3" fill="none"/>')
def vine(d, w=2.1):
    return f'<path d="{d}" fill="none" stroke="CUT" stroke-width="{w}" stroke-linecap="round"/><path d="{d}" transform="translate(-1.3 -.5)" fill="none" stroke="HI" stroke-width="{w*.5:g}" stroke-linecap="round"/>'
def collar(y, h, w):
    return body(f'M{50-w} {y+h/2}C{50-w-2} {y+h*.1} {50-w} {y} {50-w+3} {y}H{50+w-3}C{50+w} {y} {50+w+2} {y+h*.1} {50+w} {y+h/2}C{50+w+1} {y+h} {50+w-2} {y+h} {50+w-4} {y+h}H{50-w+4}C{50-w+2} {y+h} {50-w-1} {y+h} {50-w} {y+h/2}Z', 2.2) + f'<path d="M{50-w+4} {y+h*.36}H{50+w*.25}" stroke="HI" stroke-width="1.4" stroke-linecap="round"/>'
STEM = 'M34 67C40 58 42 50 40 38H60C58 50 60 58 66 67Z'
VINES = vine('M42 41C52 46 57 53 58 65') + vine('M58 41C48 46 43 53 41 65')
P = {}
P['P'] = base(-3) + body('M39 67C43 62 44 58 43 54H57C56 58 57 62 61 67Z') + vine('M45 57C50 59 54 62 56 66', 1.7) + collar(48.5, 7, 13) + body('M50 24C58.500 24 65 30 65 37.500C65 45 58.500 50.500 50 50.500C41.500 50.500 35 45 35 37.500C35 30 41.500 24 50 24Z') + '<path d="M40.500 35.500C41.500 31.500 44.500 29.300 48 28.800" stroke="HI" stroke-width="2.600" stroke-linecap="round" fill="none"/>'
P['R'] = base() + body('M33 67C37 58 37 48 36 36H64C63 48 63 58 67 67Z') \
  + ''.join(f'<path d="{d}" fill="CUT" stroke="LN" stroke-width="1"/>' for d in ('M41 41L48 40L47 48L41 50Z', 'M52 40L59 41L59 47L51 49Z', 'M41 54L48 51L52 57L46 63L40 61Z', 'M55 52L60 51L61 60L56 61Z')) \
  + '<path d="M38.300 40C38.800 48 38.500 56 36.500 62" stroke="HI" stroke-width="1.600" fill="none" stroke-linecap="round"/>' \
  + collar(32, 7, 17) + body('M29 34L27.500 15H37V21.500H44.500V15H55.500V21.500H63V15H72.500L71 34Z') + '<path d="M31.500 19L32.500 30M47.500 18.500V22" stroke="HI" stroke-width="1.800" stroke-linecap="round"/><path d="M32 29.500H68.500" stroke="D" stroke-width="1.600"/>'
# bispo: chama viva sobre a coluna
P['B'] = base(-1) + body('M36 67C41 60 43 54 42 47H58C57 54 59 60 64 67Z') + vine('M44 50C51 54 55 59 57 66', 1.9) + vine('M56 50C49 54 45 59 43 66', 1.9) + collar(41, 7.5, 15) \
  + body('M52 4C53 13 65 19 65.500 30C66 38 60 43 50 43C40 43 33.500 38 34.500 29C35.200 23 40 20 40.500 12.500C44.500 15.500 46 19 45.800 23C50.500 18 53 11 52 4Z') \
  + '<path d="M51.500 22C53 27 58 28.500 57.500 34C57 38 54 40 50.500 40C46 40 42.500 37.500 43 33C43.300 30 45 29 45.500 26C47.500 27.500 48 29 48 31C50.500 28.500 51.800 25.500 51.500 22Z" fill="CUT" stroke="LN" stroke-width="1"/><path d="M38 33C37.500 28 40.500 25 42.500 20.500" stroke="HI" stroke-width="2" fill="none" stroke-linecap="round"/>'
P['Q'] = base() + body(STEM) + VINES + collar(33.5, 7, 15) + body('M36.500 34L28 12L38 21L42 9.500L50 19.500L58 9.500L62 21L72 12L63.500 34Z') \
  + '<path d="M37.500 29.500C45 32 55 32 62.500 29.500" stroke="D" stroke-width="1.700" fill="none"/><path d="M33.500 19.500L38.500 31M43.500 15.500L45 27" stroke="HI" stroke-width="1.800" stroke-linecap="round"/>' + body('M50 4C53 4 55 6 55 8.700C55 11.500 53 13.500 50 13.500C47 13.500 45 11.500 45 8.700C45 6 47 4 50 4Z', 2)
P['K'] = base() + body(STEM) + VINES + collar(33.5, 7, 15) + body('M37 34L31 20C40 14.500 60 14.500 69 20L63 34Z') \
  + '<path d="M33 22.500C38 29 45 28 50 21.500C55 28 62 29 67 22.500" stroke="D" stroke-width="2" fill="none"/><path d="M36 21.500C40 19.400 44 18.800 47 18.700" stroke="HI" stroke-width="2" stroke-linecap="round" fill="none"/>' \
  + body('M46.500 1.500H53.500L52 6L58 4.500V11.500L52 10L53 17H47L48 10L42 11.500V4.500L48 6Z', 2)
# cavalo: dragão
P['N'] = base() \
  + ''.join(body(d, 1.9) for d in ('M61 17L74 13L69 25Z', 'M67 25L81 25L72 35Z', 'M70 35L83 39L71.500 45.500Z', 'M69 46L80 53L66 56Z')) \
  + body('M53 15C52 9 55 4 62 1C61 7 62 11 65 16Z', 2) \
  + body('M33 68C30 58 38 53 42 48.500C44 46 42.500 44 39 45C35 46.500 32 49.500 27 49C22.500 48.700 18 45 17 40.500C16.300 37 18 34.500 21 33C25 31 27 26 31 21.500C35 17 40 15 44 14C43 9 45 5 49 2.500C49.500 7.500 52 11 56 14C67 19 73.500 30 72.500 42C71.700 52 65 58 67.500 68Z') \
  + '<path d="M18.500 41C25 41.500 30 39.500 35 37" stroke="LN" stroke-width="2.200" fill="none" stroke-linecap="round"/><path d="M24 41.200L25.500 44.200L27.500 40.600M29.500 40L31 42.600L32.600 38.500" stroke="LN" stroke-width="1" fill="HI"/>' \
  + '<path d="M21.500 36.300C22.500 35 24 34.800 25 35.500" stroke="LN" stroke-width="1.900" fill="none" stroke-linecap="round"/>' \
  + '<path d="M33 25.500C37 21.500 42 21 46.500 23.500" stroke="LN" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M34.500 28.500C37.500 24.800 41.500 25 44 27.800C41 30.500 37.500 30.800 34.500 28.500Z" fill="EYE" stroke="LN" stroke-width="1.200"/><path d="M39.700 25.900V29.800" stroke="LN" stroke-width="1.500"/>' \
  + ''.join(f'<path d="{d}" fill="none" stroke="CUT" stroke-width="1.700" stroke-linecap="round"/>' for d in ('M51 27C55 27.500 57 30 57 33.500', 'M57.500 29.500C61.500 31 63 34 62.500 38', 'M50 36C54.500 37 56 40 55 44', 'M57 40C61.500 41.500 63 45 61.500 49', 'M47 47C51.500 48 53 51 51.500 55', 'M54 51C58.500 52.500 60 56 58.500 60', 'M42 56C46.500 57 48.500 60 47.500 64')) \
  + '<path d="M29 28C32.500 22 38 19 44 18M44.500 50.500C39.500 55 36.500 59 37 64.500" stroke="HI" stroke-width="2" fill="none" stroke-linecap="round"/>'
def svg(k, c, gid='g', wrap=True):
    p = PAL[c]
    s = P[k]
    for a, b in (('HI', 'hi'), ('CUT', 'cut'), ('LN', 'ln'), ('EYE', 'eye')):
        s = s.replace(f'"{a}"', f'"{p[b]}"')
    s = s.replace('stroke="D"', f'stroke="{p["d"]}"')
    s = re.sub(r'(\.\d*?)0+(?=[^\d])', lambda m: m[1] if m[1] != '.' else '', s)
    s = s.replace('url(#g)', f'url(#{gid})')
    grad = f'<linearGradient id="{gid}" gradientUnits="userSpaceOnUse" x1="22" y1="20" x2="80" y2="34"><stop offset="0" stop-color="{p["l"]}"/><stop offset=".48" stop-color="{p["m"]}"/><stop offset="1" stop-color="{p["d"]}"/></linearGradient>'
    if not wrap:
        return grad + s
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="22" y1="20" x2="80" y2="34"><stop offset="0" stop-color="{p["l"]}"/><stop offset=".48" stop-color="{p["m"]}"/><stop offset="1" stop-color="{p["d"]}"/></linearGradient></defs>{s}</svg>'
if __name__ == '__main__':
    for c in 'wb':
        for k in P:
            open(f'{c}{k}.svg', 'w').write(svg(k, c))
