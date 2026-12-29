# celular: arrastar peça com o dedo (toque de verdade, pelo protocolo do navegador) em Jogar, Aprender e Puzzles
import re
from learnui import *
mal=[]
def ok(t,v):
    print('ok   ' if v else 'FALHA',t,flush=True)
    v or mal.append(t)
with sync_playwright() as p:
    b,g=page(p,rm='no-preference')
    J=g.evaluate
    erros=[]
    g.on('pageerror',lambda e:erros.append(str(e)))
    cdp=g.context.new_cdp_session(g)
    def ate(f,s=5):
        a=time.time()
        while time.time()-a<s:
            if f():
                return True
            time.sleep(.04)
        return False
    xy=lambda q,b:J("([b,q])=>{const e=document.querySelector(`#${b} [data-s=${q}]`).getBoundingClientRect();return [e.x+e.width/2,e.y+e.height/2]}",[b,q])
    toque=lambda t,*pt: cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':x,'y':y} for x,y in pt]})
    def mexe(A,Z,n=6):
        for i in range(1,n+1):
            toque('touchMove',(A[0]+(Z[0]-A[0])*i/n,A[1]+(Z[1]-A[1])*i/n))
            time.sleep(.012)
    def leva(a,z,b,foto=None):
        A,Z=xy(a,b),xy(z,b)
        toque('touchStart',A)
        time.sleep(.03)
        mexe(A,Z)
        foto and g.screenshot(path=foto)
        toque('touchEnd')
    def toca(q,b):
        A=xy(q,b)
        toque('touchStart',A)
        time.sleep(.03)
        toque('touchEnd')
        time.sleep(.06)
    livre=lambda:g.locator('.mao').count()==0 and g.locator('.indo,.alvo').count()==0
    L=lambda:J("__app.s.moves.length")
    sel=lambda:J("(document.querySelector('#lb .sel')||{dataset:{}}).dataset.s||''")
    # dois jogadores, sem câmera
    g.click('input[name=mode][value=two] + span') if g.locator('input[name=mode][value=two]').count() else None
    g.click('#noCam')
    ok('tabuleiro aberto',ate(lambda:J("__app.s.view")=='play'))
    toca('e2','lb')
    ok('tocar escolhe',sel()=='e2')
    toca('e4','lb')
    ok('dois toques ainda jogam',ate(lambda:L()==1))
    time.sleep(.35)
    leva('e7','e5','lb','dedo1.png')
    ok('arrastar joga',ate(lambda:L()==2))
    ok('nada preso',livre())
    ok('a peça solta não desliza de novo',g.locator('#lb .gho').count()==0)
    leva('g1','g5','lb')
    time.sleep(.2)
    ok('casa impossível: a peça volta, sem aviso',L()==2 and livre() and sel()=='' and not g.locator('#ask').is_visible())
    leva('g1','e2','lb')
    ok('arrastar outra',ate(lambda:L()==3))
    leva('b8','c6','lb')
    ate(lambda:L()==4)
    toca('a2','lb')
    toca('a2','lb')
    ok('tocar duas vezes desfaz a escolha',sel()=='')
    A=xy('d2','lb')
    toque('touchStart',A)
    mexe(A,(A[0],A[1]-60))
    mexe((A[0],A[1]-60),(2,A[1]-60))
    J("window.dispatchEvent(new Event('resize'))")
    toque('touchCancel')
    time.sleep(.15)
    ok('gesto interrompido não joga',L()==4 and livre())
    # rolagem: em peça do outro lado ou casa vazia a tela rola; na própria, não
    J("document.body.style.paddingBottom='1200px';scrollTo(0,0)")
    A=xy('e4','lb')
    J("0")
    def rola(q):
        J("scrollTo(0,0)")
        time.sleep(.1)
        A=xy(q,'lb')
        toque('touchStart',A)
        mexe(A,(A[0],A[1]-90),10)
        toque('touchEnd')
        time.sleep(.4)
        return J("scrollY")
    r1=rola('d4')
    r2=rola('b1')
    ok(f'casa vazia rola a tela ({round(r1)}), a própria peça não ({round(r2)})',r1>20 and r2==0)
    J("document.body.style.paddingBottom='';scrollTo(0,0)")
    n0=L()
    # promoção arrastando, e contra o bot (o bot joga o que o teste manda)
    J("""()=>{window.__fila=[];__app.Bot.think=()=>new Promise(r=>{const t=setInterval(()=>{if(__fila.length){clearInterval(t);r(__fila.shift())}},40)})}""")
    g.reload()
    time.sleep(.6)
    J("""()=>{window.__fila=[];__app.Bot.think=()=>new Promise(r=>{const t=setInterval(()=>{if(__fila.length){clearInterval(t);r(__fila.shift())}},40)})}""")
    g.click('input[name=mode][value=two] + span')
    g.click('#noCam')
    ate(lambda:J("__app.s.view")=='play')
    for i,(x,z) in enumerate([('a2','a4'),('b7','b5'),('a4','b5'),('a7','a6'),('b5','a6'),('b8','c6'),('a6','a7'),('c6','b4')]):
        leva(x,z,'lb')
        ate(lambda:L()==i+1)
        time.sleep(.05)
    leva('a7','b8','lb')
    time.sleep(.2)
    ok('casa vazia na diagonal não aceita o peão',L()==8)
    leva('a7','a8','lb')
    time.sleep(.2)
    r=L()
    ok('torre na frente: peão não anda',r==8)
    leva('a8','b8','lb')
    time.sleep(.2)
    ok('peça do outro lado não se arrasta',L()==8 and livre())
    leva('h2','h3','lb')
    ate(lambda:L()==9)
    leva('a8','b8','lb')
    ate(lambda:L()==10)
    leva('a7','b8','lb')
    ok('promoção pergunta a peça',ate(lambda:g.locator('#ask [data-u=a7b8q]').is_visible()))
    g.click('#ask [data-u=a7b8q]')
    ok('promoção feita',ate(lambda:L()==11) and J("__app.s.moves[10]").startswith('axb8=Q'))
    g.reload()
    time.sleep(.6)
    J("""()=>{window.__fila=[];__app.Bot.think=()=>new Promise(r=>{const t=setInterval(()=>{if(__fila.length){clearInterval(t);r(__fila.shift())}},40)})}""")
    g.click('input[name=mode][value=bot] + span')
    g.click('input[name=col][value=w] + span') if g.locator('input[name=col][value=w]').count() else None
    g.click('#noCam')
    ate(lambda:J("__app.s.view")=='play')
    leva('e2','e4','lb')
    ok('contra o bot: arrastar joga',ate(lambda:L()==1))
    leva('d2','d4','lb')
    time.sleep(.2)
    ok('na vez do bot não arrasta',L()==1 and livre())
    J("__fila.push('e7e5')")
    ok('o bot responde',ate(lambda:L()==2,12))
    time.sleep(.3)
    leva('g1','f3','lb')
    ok('e a vez volta',ate(lambda:L()==3))
    # puzzles
    J("Learn.puzzles()")
    ok('puzzle aberto',ate(lambda:J("!!Learn.step")))
    n=0
    cores=set()
    for k in range(3):
        for z in range(80):
            st=J("(()=>{const s=Learn.step;if(!s||s.done)return null;if(s.lock)return 0;const m=new Chess(s.fen).move(s.line?s.line[s.k]:s.st.ok[0]);return [m.from,m.to,s.fen,s.me]})()")
            if st is None:
                break
            if not st:
                time.sleep(.1)
                continue
            leva(st[0],st[1],'lsB','dedo2.png' if not n else None)
            n+=1
            cores.add(st[3])
            if not ate(lambda:J("Learn.step.fen")!=st[2],3):
                ok(f'puzzle: {st[:2]}',False)
                break
            time.sleep(.1)
        ok(f'puzzle {k+1} resolvido com o dedo',J("!!Learn.step.done") and livre())
        g.click('#lsGo')
        time.sleep(.5)
    print('    lances:',n,'cores:',cores)
    # um exercício de cada tipo
    J("""()=>{const P=LESSONS.units.flatMap(u=>u.lessons.flatMap(l=>l.steps)).filter(x=>x.fen),e=[];for(const [t,n] of [['move',4],['line',2],['path',1],['play',1]]){const l=P.filter(x=>x.t===t);for(let i=0;i<n;i++)e.push(l[Math.floor(i*l.length/n)])}Learn.lesson(LESSONS.all[0].id);Learn.run.steps=[Learn.run.steps[0],...e];window.__N=e.length}""")
    time.sleep(.3)
    feito={}
    t0=time.time()
    while time.time()-t0<40:
        st=J("(async()=>{const s=Learn.step;if(!s)return null;const t=s.st.t,o={i:Learn.run.i,t,done:!!s.done,lock:!!s.lock,fen:s.fen};if(o.done||o.lock||t==='say')return o;const v=new Chess(s.fen).moves({verbose:true}),x=t==='line'?new Chess(s.fen).move(s.line[s.k]):t==='move'?v.find(m=>s.st.ok==='mate'?m.san.endsWith('#'):m.lan===s.st.ok[0]):t==='play'?await Bot.stock(Chess,s.fen.replace(/\\d+$/,x=>Math.max(10,+x)),3200).then(u=>new Chess(s.fen).move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]})):v.filter(m=>m.piece!=='k')[0];o.u=[x.from,x.to];return o})()")
        if not st:
            break
        k=(st['i'],st['t'])
        if st['t'] in('path','play') and feito.get(k):
            if st['i']>=J('__N'):
                break
            J("Learn.step.done=true;document.querySelector('#lsGo').click()")
            time.sleep(.2)
            continue
        if st['t']=='say' or st['done']:
            g.click('#lsGo')
            time.sleep(.2)
            continue
        if st['lock']:
            time.sleep(.1)
            continue
        leva(*st['u'],'lsB')
        foi=ate(lambda:J("Learn.step.fen")!=st['fen'],3)
        feito[k]=1
        ok(f"exercício {st['i']} ({st['t']}): {st['u'][0]}-{st['u'][1]}",foi)
        time.sleep(.1)
        if not foi:
            break
    ok('os quatro tipos',{t for _,t in feito}=={'move','line','path','play'})
    ok('nada preso',livre())
    ok('nenhum erro',not erros)
    print(erros[:2],'falhas:',mal)
    b.close()
    sys.exit(1 if mal else 0)
