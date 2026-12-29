# roda exatamente os arquivos que estão dentro do .apk, com a ponte nativa simulada
import time, json, zipfile, sys
from playwright.sync_api import sync_playwright
Z=zipfile.ZipFile('/caminho/do/chesslizer/Chesslizer.apk')
v=sys.argv[1]
HOST='https://appassets.androidplatform.net/'
real=[l['san'] for l in json.load(open(v+'.json'))['log'] if 'san' in l]
def route(r):
    n=r.request.url.replace(HOST,'')
    try:
        r.fulfill(body=Z.read('assets/'+n), content_type='text/html; charset=utf-8' if n.endswith('html') else 'text/javascript; charset=utf-8' if n.endswith('js') else 'application/octet-stream')
    except KeyError:
        r.fulfill(status=404, body='')
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream',f'--use-file-for-fake-video-capture=/caminho/do/chesslizer/test/{v}.mjpeg'])
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,is_mobile=True,has_touch=True)
    g=c.new_page()
    g.route('**/*',route)
    g.add_init_script("window.LOG=[];window.Android={speak:t=>{LOG.push('fala: '+t);return true},buzz:t=>LOG.push('vibra '+t),hush(){},awake:x=>LOG.push('tela '+x),share:t=>LOG.push('comp '+t.length)}")
    g.on('pageerror',lambda e:print('ERRO',e))
    g.on('console',lambda m:m.type=='error' and '404' not in m.text and print('console',m.text[:200]))
    g.goto(HOST+'index.html')
    g.fill('#nw','Ana')
    g.fill('#nb','Rui')
    g.screenshot(path=v+'_0.png',full_page=True)
    g.click('#start')
    time.sleep(3)
    g.click('#start')
    t=time.time()
    shot=0
    end=json.load(open(v+'.json'))['frames']/10+8
    while time.time()-t<end+12:
        s=g.evaluate('__app.s')
        if not shot and (g.is_visible('#ask') if v=='bad1' else 'brilliant' in s['grades']):
            shot=1
            time.sleep(.4)
            g.screenshot(path=v+'_1.png',full_page=True)
        if s['view']=='review' or (v=='bad1' and len(s['moves'])==len(real)):
            break
        time.sleep(.3)
    s=g.evaluate('__app.s')
    i=0
    while i<min(len(real),len(s['moves'])) and real[i]==s['moves'][i]:
        i+=1
    print(v,f'{i}/{len(real)}',s['view'],s['result'],'profundas',s['done'],'/',s['all'])
    print(s['grades'])
    print('\n'.join(g.evaluate('LOG')))
    if s['view']=='review':
        while s['done']<s['all']:
            time.sleep(1)
            s=g.evaluate('__app.s')
        print('revisão completa', round(time.time()-t),'s', s['grades'])
        g.click('#save')
        g.screenshot(path=v+'_2.png',full_page=True)
        print(g.evaluate('LOG').pop())
        g.evaluate('__back()')
        print('voltar ->', g.evaluate('__app.s').get('view'))
    b.close()
