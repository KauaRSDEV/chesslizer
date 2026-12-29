import time, json, threading, http.server, sys
from playwright.sync_api import sync_playwright
CSP="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:; worker-src blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src data: blob:; media-src blob: data:; connect-src 'self'"
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k):
        super().__init__(*a, directory='/caminho/do/chesslizer/site', **k)
    def log_message(s,*a):
        pass
    def end_headers(s):
        s.send_header('Content-Security-Policy',CSP)
        super().end_headers()
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 8124), H)
threading.Thread(target=srv.serve_forever, daemon=True).start()
def real(n):
    return [l['san'] for l in json.load(open(n+'.json'))['log']]
def cmp(tag, got, r):
    i=0
    while i<len(r) and i<len(got) and got[i]==r[i]:
        i+=1
    print(tag, f'{i}/{len(r)} certos, lidos {len(got)}', '' if i==len(r) else (r[i:i+2], got[i:i+2]))
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/caminho/do/chesslizer/test/dark12.mjpeg'])
    c = b.new_context(viewport={'width':390,'height':844}, device_scale_factor=1.5, is_mobile=True, has_touch=True, color_scheme='dark')
    g = c.new_page()
    g.on('pageerror', lambda e: print('ERRO', e))
    g.on('console', lambda m: m.type in ('error','warning') and print('console', m.text[:250]))
    g.goto('http://127.0.0.1:8124/index.html')
    g.fill('#nw','Ana')
    g.fill('#nb','Rui')
    g.click('#open')
    time.sleep(3)
    print(g.inner_text('#msg'))
    g.click('#start')
    print(g.inner_text('#msg'))
    t=time.time()
    shot=0
    while time.time()-t<130:
        s=g.evaluate('__app.s')
        if len(s['moves'])==25 and s['grades'][-1] and not shot:
            shot=1
            g.screenshot(path='l1.png', full_page=True)
        if s['view']=='review':
            break
        time.sleep(.3)
    s=g.evaluate('__app.s')
    cmp('AO VIVO', s['moves'], real('dark12'))
    print(s['view'], s['result'], s['done'], '/', s['all'], s['grades'])
    time.sleep(1)
    g.screenshot(path='l2.png', full_page=True)
    b.close()
    if len(sys.argv)>1:  # arquivo solto + video gravado (webm)
        b = p.chromium.launch()
        g = b.new_page(viewport={'width':1200,'height':800})
        g.on('pageerror', lambda e: print('ERRO', e))
        g.on('console', lambda m: m.type=='error' and print('console', m.text[:250]))
        g.goto('file:///caminho/do/chesslizer/xadrez-na-mesa.html')
        g.set_input_files('#file', sys.argv[1]+'.webm')
        time.sleep(3)
        print(g.inner_text('#msg'))
        g.screenshot(path='l3.png', full_page=True)
        g.click('#start')
        t=time.time()
        while time.time()-t<200:
            s=g.evaluate('__app.s')
            if s['view']=='review':
                break
            time.sleep(1)
        cmp('VIDEO GRAVADO', s['moves'], real(sys.argv[1]))
        print(s['view'], round(time.time()-t),'s')
        time.sleep(2)
        g.screenshot(path='l4.png', full_page=True)
        print(g.evaluate('__app.s')['grades'])
        b.close()
