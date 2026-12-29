import sys, time, json, threading, http.server, functools
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):
        super().__init__(*a, directory='/caminho/do/chesslizer/site', **k)
    def log_message(s,*a):
        pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8123), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
real = [l['san'] for l in json.load(open('dark12.json'))['log']]
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/caminho/do/chesslizer/test/dark12.mjpeg'])
    c = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=1.5, is_mobile=True, has_touch=True)
    g = c.new_page()
    g.on('pageerror', lambda e: print('ERRO', e))
    g.on('console', lambda m: m.type in ('error','warning') and print('console', m.text[:200]))
    g.goto('http://127.0.0.1:8123/index.html')
    g.screenshot(path='s1.png', full_page=True)
    g.click('#sample')
    t=time.time()
    while time.time()-t < 150:
        s = g.evaluate('__app.s')
        if s['done'] == s['all']:
            break
        time.sleep(1)
    print('exemplo', round(time.time()-t), 's', s['done'], s['all'], 'prof', s['depth'])
    print(list(zip(s['moves'], s['grades'])))
    g.click('#key')
    time.sleep(.3)
    g.screenshot(path='s2.png', full_page=True)
    print('largura', g.evaluate('document.documentElement.scrollWidth'))
    g.click('#home')
    g.click('#open')
    time.sleep(2.5)
    g.screenshot(path='s3.png', full_page=True)
    print(g.inner_text('#msg'))
    b.close()
