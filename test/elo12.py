# notebook: arrastar peça em todo lugar em que se joga na tela: lições, puzzles, contra o bot e dois jogadores, com o mouse de verdade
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
    V=lambda:g.evaluate("__app.s.view")
    T=n.locator('#tela')
    sel=lambda:g.evaluate("Learn.step&&Learn.step.sel||''")
    solto=lambda:n.locator('body>.voa').count()==0
    def xy(q,b):
        r=(T.locator(f'#lsB [data-s={q}]') if b=='ls' else n.locator(f'#lb [data-s={q}]')).bounding_box()
        return r['x']+r['width']/2,r['y']+r['height']/2
    def leva(a,z,b,espera=0,foto=None):
        A,Z=xy(a,b),xy(z,b)
        n.mouse.move(*A)
        n.mouse.down()
        m.gira(espera) if espera else None
        n.mouse.move((A[0]+Z[0])/2,(A[1]+Z[1])/2,steps=3)
        n.mouse.move(*Z,steps=3)
        foto and n.screenshot(path=foto)
        n.mouse.up()
    PASSO="(()=>{const s=Learn.step;if(!s)return null;const t=s.st.t,o={t,done:!!s.done,lock:!!s.lock,fen:s.fen,me:s.me,want:s.want&&s.want.filter(q=>!s.found.includes(q))};if((t==='move'||t==='line')&&!s.done&&!s.lock){const m=s.line?new Chess(s.fen).move(s.line[s.k]):new Chess(s.fen).moves({verbose:true}).find(m=>s.st.ok==='mate'?m.san.endsWith('#'):m.lan===s.st.ok[0]);o.u=m&&[m.from,m.to]}return o})()"
    # lição inteira arrastando
    n.click('#abas [data-v=aprender]')
    m.gira(.8)
    T.locator('#lnGo').click()
    m.gira(.8)
    arr=0
    tocou=False
    for k in range(60):
        st=g.evaluate(PASSO)
        if not st or T.locator('#lsEnd').is_visible():
            break
        if st['t']=='say' or st['done']:
            T.locator('#lsGo').click()
            m.gira(.4)
            continue
        if st['lock']:
            m.gira(.2)
            continue
        if st['t']=='quiz':
            T.locator('#lsQ [data-q="0"]').click()
            m.gira(.4)
            continue
        if st['t']=='tap':
            for q in st['want']:
                T.locator(f'#lsB [data-s={q}]').click()
                m.gira(.1)
            m.gira(.3)
            continue
        if st['t']=='path':
            for _ in range(3):
                T.locator('#lsHint').click()
                m.gira(.25)
            import re
            a=re.search(r'de ([a-h]\d) para ([a-h]\d)',T.locator('#lsFb').inner_text())
            u=[a[1],a[2]]
        else:
            u=st['u']
        if not tocou:  # as situações em volta do arraste, uma vez só
            tocou=True
            A=xy(u[0],'ls')
            n.mouse.move(*A)
            n.mouse.down()
            ok('lição: a peça sobe ao apertar',m.ate(lambda:sel()==u[0],3) and not solto())
            n.mouse.up()
            m.gira(.2)
            ok('lição: soltar na mesma casa deixa escolhida',sel()==u[0] and solto())
            T.locator(f'#lsB [data-s={u[0]}]').click()
            m.gira(.2)
            ok('lição: clicar de novo desfaz a escolha',sel()=='')
            n.mouse.move(*A)
            n.mouse.down()
            n.mouse.move(A[0],A[1]-20,steps=2)
            n.mouse.move(5,300,steps=3)
            n.mouse.up()
            m.gira(.3)
            ok('lição: soltar fora do tabuleiro não joga',g.evaluate("Learn.step.fen")==st['fen'] and solto())
        leva(u[0],u[1],'ls',0 if arr%2 else .15,'ar1.png' if arr==1 else None)
        foi=m.ate(lambda:g.evaluate("Learn.step&&Learn.step.fen")!=st['fen'],3)
        ok(f"lição: arrastar {u[0]}-{u[1]} ({st['t']})",foi)
        arr+=1
        m.gira(.5)
        if not foi:
            break
    ok('lição terminada arrastando',arr>0 and T.locator('#lsEnd').is_visible())
    m.gira(.2)
    T.locator('#lsBack').click()
    m.gira(.5)
    # puzzles
    n.click('#abas [data-v=puzzles]')
    m.gira(.8)
    T.locator('#pzT button').nth(1).click()
    m.gira(1.4)
    lances=0
    cores=set()
    for k in range(4):
        for z in range(40):
            st=g.evaluate(PASSO)
            if not st or st['done']:
                break
            if st['lock'] or not st.get('u'):
                m.gira(.2)
                continue
            cores.add(st['me'])
            u=st['u']
            f=st['fen']
            leva(u[0],u[1],'ls',0,'ar2.png' if not lances else None)
            lances+=1
            if not m.ate(lambda:g.evaluate("Learn.step.fen")!=f,3):
                ok(f'puzzle {k+1}: arrastar {u}',False)
                break
            m.gira(.25)
        ok(f'puzzle {k+1} resolvido arrastando',g.evaluate("!!Learn.step.done"))
        m.gira(.4)
        ok('nada preso na tela',solto())
        n.keyboard.press('Enter')
        m.gira(1.1)
    print('    lances nos puzzles:',lances,'| cores:',cores)
    # lance errado: a peça volta
    st=None
    for z in range(20):
        st=g.evaluate(PASSO)
        if st and st.get('u'):
            break
        m.gira(.2)
    vazia=g.evaluate("(()=>{const s=Learn.step,c=new Chess(s.fen),u=c.moves({verbose:true}).map(m=>m.from+m.to);const a=new Chess(s.fen).move(s.line?s.line[s.k]:s.st.ok[0]).from;for(const x of 'abcdefgh')for(let y=1;y<9;y++)if(!c.get(x+y)&&!u.includes(a+x+y))return [a,x+y]})()")
    leva(vazia[0],vazia[1],'ls')
    m.gira(.9)
    ok('puzzle: lance impossível volta',g.evaluate("Learn.step.fen")==st['fen'] and solto())
    n.click('#logo')
    m.gira(.8)
    # partidas na tela
    L=lambda:g.evaluate("__app.s.moves.length")
    g.evaluate("()=>{window.__fila=[];window.__app.Bot.think=()=>new Promise(r=>{const t=setInterval(()=>{if(__fila.length){clearInterval(t);r(__fila.shift())}},40)})}")
    def nova(modo,cor=None):
        m.ate(lambda:n.is_visible('#novo'),5)
        n.click(f'input[name=modo][value={modo}] + span')
        cor and n.click(f'input[name=cor][value={cor}] + span')
        m.gira(.5)
        n.click('#semC')
        return m.ate(lambda:n.is_visible('#tab'),6)
    ok('dois jogadores',nova('dois') if n.locator('input[name=modo][value=dois]').count() else nova(n.evaluate("[...document.querySelectorAll('input[name=modo]')].find(e=>e.value!=='bot').value")))
    for i,(a,z) in enumerate([('e2','e4'),('e7','e5'),('g1','f3'),('b8','c6'),('f1','c4'),('g8','f6'),('e1','g1')]):
        leva(a,z,'lb')
        ok(f'dois jogadores: {a}-{z}',m.ate(lambda:L()==i+1,4))
        m.gira(.15)
    n.click('#fim')
    m.gira(1)
    n.click('#logo')
    m.gira(.8)
    ok('contra o bot, de pretas',nova('bot','b'))
    g.evaluate("__fila.push('e2e4')")
    m.ate(lambda:L()==1,8)
    m.gira(.3)
    A=xy('e7','lb')
    n.mouse.move(*A)
    n.mouse.down()
    m.gira(.1)
    ok('bot: a peça sobe ao apertar, com as casas possíveis',not solto() and n.locator('#lb .dot').count()==2)
    n.mouse.up()
    m.gira(.1)
    ok('bot: continua escolhida',n.locator('#lb .sel').count()==1)
    n.locator('#lb [data-s=e5]').click()
    ok('bot: clicar também joga',m.ate(lambda:L()==2,4))
    g.evaluate("__fila.push('g1f3')")
    m.ate(lambda:L()==3,8)
    m.gira(.3)
    leva('b8','c6','lb')
    ok('bot: arrastar joga',m.ate(lambda:L()==4,4))
    leva('d7','d6','lb')
    m.gira(.1)
    ok('bot: pré-jogada arrastando',n.is_visible('#preT'))
    g.evaluate("__fila.push('f1c4')")
    ok('bot: a pré-jogada sai',m.ate(lambda:L()==6,8))
    ok('nenhum erro na página',not erros)
    print(erros[:3],'falhas:',mal)
    m.j.p.kill()
    m.b.close()
    sys.exit(1 if mal else 0)
