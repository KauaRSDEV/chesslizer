# cena de abertura (a mesa da foto: casas soltas e peças pintadas), marca e ícone, com as mesmas peças
import subprocess
from pieces import svg
B, G = dict(t='#cfc1ae', f='#a99a84', l='#e4dacb', r='#94866f'), dict(t='#4a5157', f='#2f353a', l='#646c73', r='#262b2f')
def tile(x, y, w, c, sk=0):  # casa vista de frente, um pouco por cima; y = borda da frente
    d = w*.36
    b = w*.41
    i = w*.055
    X = x+sk*d
    face = f'M{x-w/2+i:g} {y-i*.7:g}L{x+w/2-i:g} {y-i*.7:g}L{X+b-i*.8:g} {y-d+i*.4:g}L{X-b+i*.8:g} {y-d+i*.4:g}Z'
    return (f'<path d="M{x-w/2-4:g} {y+9:g}L{x+w/2+8:g} {y+9:g}L{X+b+10:g} {y-d+6:g}L{X-b:g} {y-d+6:g}Z" fill="#000" opacity=".22"/>'
      f'<path d="M{x-w/2:g} {y+5:g}V{y:g}L{X-b:g} {y-d:g}H{X+b:g}L{x+w/2:g} {y:g}V{y+5:g}Z" fill="{c["l"]}"/><path d="M{x+w/2:g} {y+5:g}V{y:g}L{X+b:g} {y-d:g}L{X+b-i:g} {y-d+i*.4:g}L{x+w/2-i:g} {y-i*.7:g}Z" fill="{c["r"]}"/><path d="M{x-w/2:g} {y+5:g}V{y:g}L{x-w/2+i:g} {y-i*.7:g}H{x+w/2-i:g}L{x+w/2:g} {y:g}V{y+5:g}Z" fill="{c["f"]}"/><path d="{face}" fill="{c["t"]}"/>')
def at(k, c, x, y, s, i):
    return f'<ellipse cx="{x+s*.05:g}" cy="{y-s*.02:g}" rx="{s*.36:g}" ry="{s*.075:g}" fill="#000" opacity=".3"/><g transform="translate({x-s*.5:g} {y-s*.885:g}) scale({s/100:g})">{svg(k, c, i, False)}</g>'
P = [(96,214,118,B,('B','w',140,'a')),(236,264,206,G,('K','w',236,'b')),(392,222,110,B,None),(468,280,134,B,('P','b',130,'d')),(640,288,244,G,('N','b',282,'e'))]
scene = '''<svg viewBox="0 0 780 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="wl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b1917"/><stop offset="1" stop-color="#3a352f"/></linearGradient><linearGradient id="tp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f9490"/><stop offset="1" stop-color="#b9beba"/></linearGradient><linearGradient id="rf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".3" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity=".08"/></linearGradient></defs><rect width="780" height="320" fill="url(#wl)"/><path d="M0 162H780V320H0Z" fill="url(#tp)"/><path d="M0 162H780" stroke="#6c706c" stroke-width="2"/><path d="M150 162H196L128 320H52ZM330 162H352L330 320H296ZM560 162H590L640 320H590Z" fill="url(#rf)"/>'''
for x, y, w, c, _ in P:
    scene += tile(x, y, w, c)
for x, y, w, c, p in P:
    if p:
        scene += at(p[0], p[1], x, y-w*.13 if w<200 else y-w*.1, p[2], p[3])
open('scene.svg','w').write(scene + '</svg>')
open('mark.svg','w').write(f'<svg viewBox="18 4 62 62" aria-hidden="true">{svg("N","w","mk",False)}</svg>')
def cel(c, m):
    return f'<rect width="432" height="432" fill="{c["t"]}"/><path d="M0 0H432L{432-m} {m}H{m}Z" fill="{c["l"]}"/><path d="M0 0L{m} {m}V{432-m}L0 432Z" fill="{c["l"]}" opacity=".6"/><path d="M432 0V432L{432-m} {432-m}V{m}Z" fill="{c["r"]}" opacity=".75"/><path d="M0 432L{m} {432-m}H{432-m}L432 432Z" fill="{c["f"]}"/>'
head = lambda s, x, y: f'<svg x="{x}" y="{y}" width="{s}" height="{s}" viewBox="18 4 62 62">{svg("N","b","ic",False)}</svg>'
X = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 432 432">'
open('ibg.svg','w').write(X + cel(B, 82) + '</svg>')
open('ifg.svg','w').write(X + head(236, 98, 98) + '</svg>')
open('ileg.svg','w').write(X + '<clipPath id="r"><rect x="14" y="14" width="404" height="404" rx="64"/></clipPath><g clip-path="url(#r)">' + cel(B, 40) + head(330, 52, 56) + '</g></svg>')
