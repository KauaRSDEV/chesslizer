# percorre TODAS as lições tocando na tela, como um aluno que acerta (e erra de propósito uma vez por lição)
import time, sys, json, os
from playwright.sync_api import sync_playwright
HOST='https://appassets.androidplatform.net/'
SITE=os.environ.get('SITE','/caminho/do/chesslizer/site/')
def route(r):
    n=r.request.url.replace(HOST,'').split('?')[0]
    f=SITE+n
    if not os.path.exists(f):
        return r.fulfill(status=404, body='')
    r.fulfill(body=open(f,'rb').read(), content_type='text/html; charset=utf-8' if n.endswith('html') else 'text/javascript; charset=utf-8' if n.endswith('js') else 'application/octet-stream')
INIT="window.LOG=[];window.Android={speak:t=>{LOG.push('fala: '+t);return true},buzz:t=>LOG.push('vibra '+t),hush(){},awake:x=>0,share:t=>0,voices:()=>'[]',voice(){},ttsSettings(){}}"
def page(p, **k):
    b=p.chromium.launch(args=k.get('args',[]))
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,is_mobile=True,has_touch=True,reduced_motion=k.get('rm','reduce'))
    g=c.new_page()
    g.route('**/*',route)
    g.add_init_script(INIT)
    g.on('pageerror',lambda e:print('ERRO',e))
    g.on('console',lambda m:m.type=='error' and '404' not in m.text and print('console',m.text[:200]))
    g.goto(HOST+'index.html')
    time.sleep(.4)
    return b,g
def tap(g,u):
    g.click(f'#lsB [data-s={u[:2]}]')
    g.click(f'#lsB [data-s={u[2:4]}]')
def until(g,js,t=30):
    a=time.time()
    while time.time()-a<t:
        if g.evaluate(js):
            return True
        time.sleep(.05)
    print('TEMPO', js, g.evaluate("JSON.stringify({k:Learn.step&&Learn.step.st.k,fb:document.getElementById('lsFb').innerText})"))
    return False
def solve(g, wrong=False):
    J=g.evaluate
    st=J("Learn.step.st")
    t=st['t']
    id=J("Learn.step.id")
    same=f"Learn.step&&Learn.step.id==={id}"
    if t=='say':
        g.click('#lsGo')
        return
    if t=='quiz':
        if wrong:
            g.click('#lsQ button:not([data-q="0"])')
        g.click('#lsQ [data-q="0"]')
    elif t=='tap':
        for q in J("Learn.step.want"):
            g.click(f'#lsB [data-s={q}]')
    else:
        n=0
        while J(same+"&&!Learn.step.done") and n<60:
            n+=1
            if not until(g,"Learn.step&&(Learn.step.done||!Learn.step.lock||document.getElementById('lsGo').offsetParent)",25):
                break
            if J("Learn.step.done"):
                break
            if J("document.getElementById('lsGo').offsetParent!==null"):
                print('   botão:',J("document.getElementById('lsGo').innerText"),'|',J("document.getElementById('lsFb').innerText"))
                g.click('#lsGo')
                continue
            u=J("""async()=>{const s=Learn.step,st=s.st,c=new Chess(s.fen);if(st.t==='move')return st.ok==='mate'?c.moves({verbose:true}).find(m=>m.san.endsWith('#')).lan:st.ok[0];if(st.t==='line')return c.move(s.line[s.k]).lan;if(st.t==='path'){for(let i=0;i<3;i++)document.getElementById('lsHint').click();await new Promise(r=>setTimeout(r,60));return s.arrows&&s.arrows[0]}return Bot.stock(Chess,s.fen.replace(/\\d+$/,'30'),3200)}""")
            if not u:
                print('   sem lance',st['k'])
                break
            tap(g,u)
            time.sleep(.03)
    if not until(g,"!Learn.step||Learn.step.done",8):
        return False
    g.click('#lsGo')
    return True
if __name__=='__main__':
    with sync_playwright() as p:
        b,g=page(p)
        J=g.evaluate
        g.screenshot(path='l0.png')
        g.click('#tabs [data-v=learn]')
        time.sleep(.3)
        g.screenshot(path='l1.png')
        ids=J("LESSONS.all.map(l=>l.id)")
        pick=sys.argv[1:] or ids
        t0=time.time()
        for i in pick:
            J(f"Learn.lesson('{i}')")
            n=0
            while J("!!Learn.step") and n<40:
                n+=1
                k=J("Learn.step.st.k")
                solve(g)
            print(i, J("document.getElementById('lsEH').innerText+' / '+document.getElementById('lsET').innerText+' / '+document.getElementById('lsEX').innerText"), round(time.time()-t0))
        g.screenshot(path='l9.png')
        g.click('#lsBack')
        time.sleep(.3)
        print(J("document.getElementById('lnStat').innerText"))
        print('largura',J('document.documentElement.scrollWidth'))
        b.close()
