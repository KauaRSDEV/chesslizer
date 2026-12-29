# o aplicativo do computador de verdade (Electron), sem tela, com o núcleo e o Stockfish completo. Roda em rede isolada, com perfil próprio
# APP=/opt/Chesslizer/chesslizer testa o que está instalado
import json, os, shutil, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
from github import CHAVE, GitHub

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
ruim = 0


def ok(t, v, x=''):
    global ruim
    ruim += not v
    print('ok   ' if v else 'FALHA', t, x, flush=True)


def monta(d):
    """a mesma arrumação do pacote .deb, com atalhos no lugar das cópias"""
    e = os.path.join(RAIZ, 'ferramentas', 'electron')
    subprocess.run(['cp', '-al', e, d + '/app'], check=False, stderr=subprocess.DEVNULL)
    if not os.path.exists(d + '/app/electron'):
        shutil.rmtree(d + '/app', ignore_errors=True)
        shutil.copytree(e, d + '/app')
    r = d + '/app/resources'
    if os.path.exists(r + '/default_app.asar'):
        os.remove(r + '/default_app.asar')
    os.makedirs(r + '/app')
    for f in ('package.json', 'main.js', 'preload.js'):
        shutil.copy(f'{RAIZ}/pcapp/shell/{f}', r + '/app/' + f)
    for a, b in (('pc', 'app/pc'), ('nucleo', 'app/nucleo'), ('motor', 'motor')):
        shutil.copytree(f'{RAIZ}/pcapp/{a}', f'{r}/{b}')
    os.chmod(r + '/motor/stockfish', 0o755)


def abre(p, d, porta):
    log = open(d + '/app.log', 'a')
    e = subprocess.Popen([os.environ.get('APP') or d + '/app/electron', '--no-sandbox', '--ozone-platform=headless', '--disable-gpu', f'--user-data-dir={d}/perfil', f'--remote-debugging-port={porta}'], stdout=log, stderr=log, env={**os.environ, 'HOME': d})
    for _ in range(80):
        time.sleep(.25)
        try:
            b = p.chromium.connect_over_cdp(f'http://127.0.0.1:{porta}')
            if b.contexts and b.contexts[0].pages:
                n = b.contexts[0].pages[0]
                n.set_viewport_size({'width': 1366, 'height': 768})  # sem tela, a janela maximizada nasce com 1 ponto
                return e, b, n
        except Exception:
            pass
    print(open(d + '/app.log').read()[-2000:])
    sys.exit('a janela não abriu')


def ate(n, js, seg=20):
    a = time.time()
    while time.time() - a < seg:
        if n.evaluate(js):
            return True
        time.sleep(.15)
    return False


with sync_playwright() as p:
    e = None
    d = tempfile.mkdtemp(dir=os.path.join(RAIZ, '..', '..', 'amb', 't') if os.path.isdir(os.path.join(RAIZ, '..', '..', 'amb', 't')) else None)
    try:
        if not os.environ.get('APP'):
            monta(d)
        t0 = time.time()
        e, b, n = abre(p, d, 9341)
        erros = []
        n.on('console', lambda m: m.type == 'error' and erros.append(m.text[:300]))
        J = n.evaluate
        ok('janela aberta e núcleo pronto', ate(n, '!!window.__mesa && __mesa.on'), f'{time.time() - t0:.1f} s, {n.url[-20:]}, {[f.url for f in n.frames][1:]}')
        ok('Stockfish completo', ate(n, "(async () => (await Mesa.motor.info()).ok)()"), J("(async () => JSON.stringify(await Mesa.motor.info()))()"))
        n.click('#novo label:has(input[value=bot])')
        time.sleep(.5)
        n.click('#comeca')
        ate(n, "!document.getElementById('jogo').hidden && !!document.querySelector('#lb [data-s=e2]')")
        for a, z, q in (('e2', 'e4', 2), ('g1', 'f3', 4), ('f1', 'c4', 6)):
            n.click(f'#lb [data-s={a}]')
            n.click(f'#lb [data-s={z}]')
            r = ate(n, f'__mesa.E.partida.lances.length >= {q}', 40)
            if not r:
                break
        ok('bot (Maia) jogando dentro do aplicativo', r, J("__mesa.E.partida.lances.map(l => l.s).join(' ')"))
        n.screenshot(path='jan_bot.png')
        n.click('#fim')
        ok('revisão com o Stockfish completo', ate(n, "document.getElementById('rq').textContent.includes('Stockfish completo')", 60), n.inner_text('#rq'))
        n.screenshot(path='jan_rev.png')
        som = J("(async () => { const s = Filme.pode && await Filme.sonoriza([{ t: .5, q: 'lance', p: false }], 2); return s && s.codec; })()")
        ok('monta vídeo, e com som', bool(som), som)
        k = next(f for f in n.frames if f.url.startswith('nucleo:'))
        k.evaluate("(() => { Learn.S.done['pecas-torre'] = 3; Learn.S.xp += 15; localStorage.setItem('chesslizer-mentor', JSON.stringify(Learn.S)); })()")
        ok('sem erros', not erros, erros[:4])
        time.sleep(1)
        b.close()
        e.terminate()
        e.wait(10)
        e, b, n = abre(p, d, 9342)
        J = n.evaluate
        ok('reabriu', ate(n, '!!window.__mesa && __mesa.on'))
        n.click('#abas [data-v=historico]')
        ok('a partida continua guardada', ate(n, "__mesa.tela.raiz.querySelectorAll('#hiL button').length === 1", 8))
        k = next(f for f in n.frames if f.url.startswith('nucleo:'))
        ok('a lição também', k.evaluate("Learn.S.done['pecas-torre']") == 3)
        ps = subprocess.run(['ps', '-o', 'rss=', '--ppid', str(e.pid)], capture_output=True, text=True).stdout.split()
        print('   memória dos processos da janela (MB):', [int(x) // 1024 for x in ps])
        # a nuvem dentro do aplicativo, e o que falta enviar indo embora antes de a janela fechar
        gh = GitHub()
        b.contexts[0].route('https://api.github.com/**', gh)
        k.evaluate(f"Nuvem.entra('{CHAVE}')")
        ok('nuvem ligada no aplicativo', gh.grava == 1 and k.evaluate("Nuvem.info().est") == 'ok', k.evaluate("Nuvem.info().x"))
        k.evaluate("(() => { Learn.S.done['pecas-bispo'] = 3; localStorage.setItem('chesslizer-mentor', JSON.stringify(Learn.S)); })()")
        e.terminate()  # o Electron trata como o X da janela
        a = time.time()
        while e.poll() is None and time.time() - a < 12:
            try:
                n.wait_for_timeout(100)
            except Exception:
                time.sleep(.1)
        ok('fechar a janela manda o que faltava', gh.grava == 2 and gh.dados()['mentor']['done'].get('pecas-bispo') == 3 and e.poll() is not None, f'{time.time() - a:.1f} s')
    finally:
        if e and e.poll() is None:
            e.kill()
            e.wait(10)
        shutil.rmtree(d, ignore_errors=True)
    print('falhas:', ruim)
    sys.exit(1 if ruim else 0)
