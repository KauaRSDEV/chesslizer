# o computador com o núcleo dele, do jeito que o aplicativo abre, e o celular ligado quando pedido
from elo import *

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pcapp')
MESA = """if (location.host === 'pc.test') window.Mesa = {
  nucleo: location.protocol + '//nucleo.test/index.html',
  achados: f => { window.__achou = f; },
  baixou: f => { window.__baixou = f; },
  motor: { info: async () => ({ ok: false, nome: 'Stockfish 19', fios: 1 }), diz() {}, fecha() {}, ouve() {} }
};"""


def serve(pasta, host):
    def f(r):
        nome = r.request.url.split(host, 1)[1].split('?')[0].lstrip('/') or 'index.html'
        arq = os.path.join(RAIZ, pasta, nome)
        if not os.path.exists(arq):
            return r.fulfill(status=404, body='')
        tipo = {'html': 'text/html; charset=utf-8', 'js': 'text/javascript; charset=utf-8', 'css': 'text/css; charset=utf-8'}.get(nome.split('.')[-1], 'application/octet-stream')
        r.fulfill(body=open(arq, 'rb').read(), content_type=tipo)
    return f


class Pc:
    """n: a página do computador; k: o núcleo dentro dela; g: o celular, só se celular=True"""
    def __init__(s, p, celular=False, parte=2, vw=1366, vh=768):
        s.erros = []
        s.m = Mesa(p, parte) if celular else None
        s.b = s.m.b if s.m else p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        c = s.b.new_context(viewport={'width': vw, 'height': vh}, bypass_csp=True, accept_downloads=True)
        c.set_default_timeout(8000)
        n = s.n = c.new_page()
        n.route('**://pc.test/**', serve('pc', 'pc.test'))
        n.route('**://nucleo.test/**', serve('nucleo', 'nucleo.test'))
        n.add_init_script(MESA)
        n.on('pageerror', lambda e: s.erros.append(str(e)))
        n.on('console', lambda m: m.type == 'error' and '404' not in m.text and s.erros.append(m.text[:300]))
        s.g = s.m.g if s.m else None

    def abre(s):
        # em endereço seguro, como no aplicativo, o navegador deixa montar vídeo
        s.n.goto(('http' if s.m else 'https') + '://pc.test/index.html')
        return s.ate(lambda: s.n.evaluate('__mesa.on'), 15)

    @property
    def k(s):
        return next(f for f in s.n.frames if 'nucleo.test' in f.url)

    def gira(s, seg=.3):
        s.m.gira(seg) if s.m else s.n.wait_for_timeout(int(seg * 1000))

    def ate(s, f, seg=20):
        a = time.time()
        while time.time() - a < seg:
            s.gira(.12)
            if f():
                return True
        return False

    def liga(s):
        """abre a conexão no celular e entra com o código"""
        g, n = s.g, s.n
        g.click('#set')
        s.gira(.2)
        g.click('#eOn')
        s.gira(.8)
        g.click('#cfgX')
        cod = json.loads(s.m.j.info)['code']
        n.click('#lig')
        if not n.is_visible('#ip'):
            n.click('#cD')  # com a nuvem ligada, a barra leva aos ajustes
        n.fill('#ip', '127.0.0.1')
        n.click('#fIp button')
        s.ate(lambda: n.is_visible('#cod'), 6)
        n.fill('#cod', cod)
        n.click('#fCod button.ouro')
        return s.ate(lambda: n.evaluate('__mesa.celOn'), 6)
