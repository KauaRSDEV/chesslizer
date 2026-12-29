# prévia lado a lado, em fundo claro e escuro, com as cores ajustáveis
from pieces import svg, THEME
N = dict(K='Rei', Q='Dama', R='Torre', B='Bispo', N='Cavalo', P='Peão')
O = 'KQRBNP'
row = lambda c, bg: f'<div class="r {bg}">' + ''.join(f'<figure>{svg(k, c)}</figure>' for k in O) + '</div>'
FEN = ['rnbqkbnr','pppppppp','........','........','........','........','PPPPPPPP','RNBQKBNR']
b = ''
for y, l in enumerate(FEN):
    for x, p in enumerate(l):
        b += f'<i class="{"l" if (x+y)%2==0 else "d"}">' + ('' if p == '.' else svg(p.upper(), 'w' if p.isupper() else 'b')) + '</i>'
lab = {'--piece-light': 'Peças brancas', '--piece-dark': 'Peças pretas', '--piece-stroke': 'Contorno', '--piece-accent': 'Dourado'}
html = f'''<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Peças do Chesslizer</title><style>
:root{{{";".join(f"{k}:{v}" for k, v in THEME.items())}}}*{{box-sizing:border-box}}body{{margin:0;background:#161513;color:#efe9de;font:18px/1.4 Georgia,serif;padding:20px 16px 40px;max-width:760px;margin:0 auto}}h1{{font-size:26px;font-weight:500;margin:0 0 16px}}h2{{font-size:18px;font-weight:500;margin:28px 0 10px;color:#b3aca0}}
.r{{display:grid;grid-template-columns:repeat(6,1fr);padding:8px;border-radius:10px;margin-bottom:8px}}.r svg{{display:block;width:100%}}figure{{margin:0}}.cl{{background:#cfc1ae}}.es{{background:#59616a}}
.n{{display:grid;grid-template-columns:repeat(6,1fr);text-align:center;font-size:16px;color:#b3aca0;padding:0 8px}}.b{{display:grid;grid-template-columns:repeat(8,1fr);max-width:376px;border-radius:6px;overflow:hidden}}.b i{{aspect-ratio:1;display:block}}.b svg{{display:block;width:100%}}.l{{background:#cfc1ae}}.d{{background:#59616a}}
.c{{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;max-width:376px}}label{{display:flex;gap:10px;align-items:center;font-size:16px}}input{{width:44px;height:36px;padding:0;border:0;background:none}}</style></head><body>
<h1>Peças do Chesslizer</h1>{row('w','cl')}{row('b','cl')}<div class="n">{"".join(f"<span>{N[k]}</span>" for k in O)}</div><h2>Fundo escuro</h2>{row('w','es')}{row('b','es')}
<h2>Tamanho real no celular</h2><div class="b">{b}</div><h2>Testar cores</h2><div class="c">{"".join(f'<label><input type="color" value="{v}" data-v="{k}">{lab[k]}</label>' for k, v in THEME.items())}</div>
<script>document.querySelectorAll('input').forEach(e=>e.oninput=()=>document.documentElement.style.setProperty(e.dataset.v,e.value))</script></body></html>'''
open('../Previa das pecas.html', 'w').write(html)
