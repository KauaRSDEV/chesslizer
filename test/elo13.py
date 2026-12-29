# notebook: arrastar em cada tipo de exercício das lições (lance único, sequência, caminho e final contra o computador)
from elo import *
mal=[]
def ok(t,v):
    print('ok   ' if v else 'FALHA',t,flush=True)
    v or mal.append(t)
with sync_playwright() as p:
    m=Mesa(p,2)
    g,n=m.g,m.n
    erros=[]
    n.on('pageerror',lambda e:erros.append(str(e)))
    m.gira(.6)
    g.click('#set')
    m.gira(.2)
    g.click('#eOn')
    m.gira(.8)
    g.click('#cfgX')
    info=json.loads(m.j.info)
    n.goto('http://127.0.0.1:47800/')
    m.gira(.8)
    n.fill('#cod',info['code'])
    n.click('#fCod button.ouro')
    m.gira(1)
    T=n.locator('#tela')
    n.click('#abas [data-v=aprender]')
    m.gira(.8)
    T.locator('#lnGo').click()
    m.gira(.8)
    print('    passos:',g.evaluate("""()=>{const P=LESSONS.units.flatMap(u=>u.lessons.flatMap(l=>l.steps)).filter(x=>['move','line','path','play'].includes(x.t)&&x.fen);const e=[],pega=(t,n,f=()=>true)=>{const l=P.filter(x=>x.t===t&&f(x));for(let i=0;i<n&&l.length;i++)e.push(l[Math.floor(i*l.length/n)])};pega('move',5);pega('move',2,x=>Array.isArray(x.ok)&&x.ok.some(u=>u.length>4));pega('line',2);pega('path',1);pega('play',2);const s=Learn.run.steps;Learn.run.steps=[s[0],...e];window.__N=e.length;return P.length+' no app, '+e.length+' testados'}"""))
    def xy(q):
        r=T.locator(f'#lsB [data-s={q}]').bounding_box()
        return r['x']+r['width']/2,r['y']+r['height']/2
    def leva(a,z):
        A,Z=xy(a),xy(z)
        n.mouse.move(*A)
        n.mouse.down()
        n.mouse.move((A[0]+Z[0])/2,(A[1]+Z[1])/2,steps=2)
        n.mouse.move(*Z,steps=2)
        n.mouse.up()
    PASSO="(async()=>{const s=Learn.step;if(!s)return null;const t=s.st.t,o={i:Learn.run.i,t,done:!!s.done,lock:!!s.lock,fen:s.fen,fim:!document.querySelector('#lsEnd').hidden};if(o.done||o.lock||t==='say')return o;const c=new Chess(s.fen),v=c.moves({verbose:true}),x=t==='line'?new Chess(s.fen).move(s.line[s.k]):t==='move'?v.find(m=>s.st.ok==='mate'?m.san.endsWith('#'):m.lan===s.st.ok[0]||m.lan.slice(0,4)===s.st.ok[0].slice(0,4)):t==='play'?await Bot.stock(Chess,s.fen.replace(/\\d+$/,x=>Math.max(10,+x)),3200).then(u=>new Chess(s.fen).move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]})):v.filter(m=>m.piece!=='k')[0];o.u=x&&[x.from,x.to];return o})()"
    feito={}
    t0=time.time()
    while time.time()-t0<50:
        st=g.evaluate(PASSO)
        if not st or st['fim']:
            break
        k=(st['i'],st['t'])
        if st['t'] in('path','play') and feito.get(k,0)>=2:  # dois lances bastam; o resto do exercício é igual
            if st['i']>=g.evaluate('__N'):
                break
            g.evaluate("Learn.step.done=true;document.querySelector('#lsGo').click()")
            m.gira(.4)
            continue
        if st['t']=='say' or st['done']:
            T.locator('#lsGo').click()
            m.gira(.35)
            continue
        if st['lock'] or not st.get('u'):
            m.gira(.15)
            continue
        leva(*st['u'])
        foi=m.ate(lambda:g.evaluate("Learn.step.fen")!=st['fen'],3)
        feito[k]=feito.get(k,0)+1
        ok(f"passo {st['i']} ({st['t']}): {st['u'][0]}-{st['u'][1]}",foi)
        m.gira(.2)
        if not foi:
            break
    tipos={t for _,t in feito}
    ok('os quatro tipos',tipos=={'move','line','path','play'})
    m.gira(1)
    ok('nada preso na tela',n.locator('body>.voa').count()==0)
    ok('nenhum erro na página',not erros)
    print(erros[:2],'falhas:',mal)
    m.j.p.kill()
    m.b.close()
    sys.exit(1 if mal else 0)
