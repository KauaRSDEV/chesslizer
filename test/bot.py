import time, json
exec(open('apk.py').read().split("with sync_playwright")[0].replace("sys.argv[1]","'bot1'"))
meta=json.load(open('bot1.json'))
log=[l for l in meta['log'] if 'san' in l]
INIT="""window.LOG=[];window.T0=performance.now();const L=x=>LOG.push([((performance.now()-T0)/1000).toFixed(1),x]);window.Android={speak:t=>{L('fala: '+t);return true},buzz:t=>L('vibra '+t),hush(){},awake:x=>0,share:t=>0,voices:()=>JSON.stringify([{id:'pt-br-x-afs-local',lang:'pt-BR',net:false},{id:'pt-br-x-pte-network',lang:'pt-BR',net:true},{id:'pt-pt-x-jfb-local',lang:'pt-PT',net:false}]),voice:(n,r,p)=>L('voz '+n+' '+r+' '+p),ttsSettings:()=>L('ajustes android')}"""
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/caminho/do/chesslizer/test/bot1.mjpeg'])
    c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,is_mobile=True,has_touch=True)
    g=c.new_page()
    g.route('**/*',route)
    g.add_init_script(INIT)
    g.on('pageerror',lambda e:print('ERRO',e))
    g.on('console',lambda m:m.type=='error' and '404' not in m.text and print('console',m.text[:300]))
    g.goto(HOST+'index.html')
    g.click('text=Contra o bot')
    g.fill('#rate','1500')
    g.select_option('#tc','3|2')
    g.screenshot(path='b0.png',full_page=True)
    g.click('#set')
    time.sleep(.3)
    g.screenshot(path='b1.png')
    g.evaluate("document.getElementById('cfg').scrollTop=820")
    time.sleep(.2)
    g.screenshot(path='b2.png')
    g.select_option('#sVoice','pt-pt-x-jfb-local')
    g.click('text=Só bipe')
    g.click('text=Voltar ao padrão')
    g.click('#cfgX')
    g.evaluate("__app.Bot.force=['e7e5','b8c6','a7a6','g8f6','f6e4','b7b5','d7d5']")
    g.click('#start')
    time.sleep(3.2)
    g.click('#start')
    t=time.time()
    shot=0
    prev=None
    seen=[]
    while time.time()-t<meta['frames']/10+6:
        s=g.evaluate("({n:__app.s.moves,p:__app.pending,w:__app.clkText('w'),b:__app.clkText('b'),turn:__app.clk.turn,ask:document.getElementById('ask').hidden?'':document.getElementById('ask').innerText.slice(0,70)})")
        k=(len(s['n']),s['p'],s['ask'])
        if k!=prev:
            seen.append((round(time.time()-t,1),len(s['n']),s['n'][-1:],s['p'],'vez '+s['turn'],s['w'],s['b'],s['ask']))
            prev=k
        if s['ask'] and not shot:
            shot=1
            g.screenshot(path='b3.png',full_page=True)
        if len(s['n'])==6 and shot==1 and s['p'] is None:
            pass
        if len(s['n'])==7 and s['p'] and shot==1:
            shot=2
            time.sleep(.2)
            g.screenshot(path='b4.png',full_page=True)
        if len(s['n'])==len(log):
            break
        time.sleep(.12)
    for x in seen:
        print(*x)
    print([l['san'] for l in log]==s['n'], s['n'], s['w'], s['b'])
    f=[l['frame']/10 for l in log]
    w=180
    bl=180
    for i in range(1,len(f)):
        d=f[i]-f[i-1]
        if i%2:
            bl-=d-2
        else:
            w-=d-2
    print('esperado  brancas %.1f  pretas %.1f'%(w,bl))
    print('\n'.join(' '.join(x) for x in g.evaluate('LOG')))
    b.close()
