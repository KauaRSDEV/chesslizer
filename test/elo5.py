# lições, puzzles e ajustes do celular, usados pelo notebook
from elo import *
with sync_playwright() as p:
    m=Mesa(p,2)
    g,n=m.g,m.n
    m.gira(1)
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
    n.screenshot(path='n0.png')
    n.click('#abas [data-v=aprender]')
    m.gira(.8)
    print('celular em',V(),'| aba',n.evaluate('__mesa.aba'))
    n.screenshot(path='n1.png')
    n.locator('#tela .uh').nth(2).click()
    m.gira(.5)
    print('unidade aberta:',n.locator('#tela .uh[aria-expanded=true] b').inner_text())
    n.locator('#tela .uh').nth(0).click()
    m.gira(.4)
    n.screenshot(path='n2.png')
    n.locator('#tela #lnGo').click()
    m.gira(1)
    print('celular em',V(),':',n.locator('#tela #lsT').inner_text()[:70])
    n.screenshot(path='n3.png')
    for k in range(40):  # faz a lição inteira pelo notebook, com a resposta certa tirada do celular
        st=g.evaluate("(()=>{const r=Learn.run,s=Learn.step;if(!r||!s)return null;const t=s.st.t;return {t,done:s.done,i:r.i,lock:s.lock,want:s.want&&s.want.filter(q=>!s.found.includes(q)),ok:s.st.ok,line:s.line&&s.line[s.k],fen:s.fen,sq:s.st.sq}})()")
        if not st:
            break
        T=n.locator('#tela')
        if st['t']=='say' or st['done']:
            T.locator('#lsGo').click()
            m.gira(.45)
            continue
        if st['t']=='quiz':
            T.locator('#lsQ [data-q="0"]').click()
            m.gira(.45)
            continue
        if st['t']=='tap':
            for q in st['want']:
                T.locator(f'#lsB [data-s={q}]').click()
                m.gira(.12)
            if k<6:
                n.screenshot(path='n4.png')
            m.gira(.4)
            continue
        if st['t'] in('move','line'):
            u=g.evaluate("(()=>{const s=Learn.step,l=new Chess(s.fen).moves({verbose:true});const m=s.line?new Chess(s.fen).move(s.line[s.k]):l.find(m=>s.st.ok==='mate'?m.san.endsWith('#'):m.lan===s.st.ok[0]);return m&&[m.from,m.to]})()")
            T.locator(f'#lsB [data-s={u[0]}]').click()
            m.gira(.15)
            T.locator(f'#lsB [data-s={u[1]}]').click()
            m.gira(.7)
            continue
        if st['t']=='path':
            T.locator('#lsHint').click()
            m.gira(.2)
            T.locator('#lsHint').click()
            m.gira(.3)
            T.locator('#lsHint').click()
            m.gira(.3)
            print('dica:',T.locator('#lsFb').inner_text())
            import re
            a=re.search(r'de ([a-h]\d) para ([a-h]\d)',T.locator('#lsFb').inner_text())
            T.locator(f'#lsB [data-s={a[1]}]').click()
            m.gira(.15)
            T.locator(f'#lsB [data-s={a[2]}]').click()
            m.gira(.5)
            continue
        print('passo sem resposta',st)
        break
    m.gira(.5)
    n.screenshot(path='n5.png')
    print('fim da lição:',n.locator('#tela #lsEnd').inner_text().replace('\n',' | '))
    n.locator('#tela #lsBack').click()
    m.gira(.5)
    n.click('#abas [data-v=puzzles]')
    m.gira(.8)
    print('celular em',V())
    n.screenshot(path='n6.png')
    th=n.locator('#tela #pzT button').nth(1)
    print('tema:',th.inner_text().replace('\n',' '))
    th.click()
    m.gira(1.6)
    print('celular em',V(),n.evaluate('__mesa.aba'))
    n.screenshot(path='n7.png')
    for k in range(3):
        for z in range(8):
            u=g.evaluate("(()=>{const s=Learn.step;if(!s||s.done)return null;if(s.lock)return 0;const m=new Chess(s.fen).move(s.line?s.line[s.k]:s.st.ok[0]);return [m.from,m.to]})()")
            if u is None:
                break
            if u==0:
                m.gira(.3)
                continue
            n.locator(f'#tela #lsB [data-s={u[0]}]').click()
            m.gira(.15)
            n.locator(f'#tela #lsB [data-s={u[1]}]').click()
            m.gira(.9)
        print('puzzle',k+1,':',n.locator('#tela #lsFb').inner_text(),'| rating',n.locator('#tela #lsRt').inner_text().replace('\n',' '))
        if k==0:
            n.screenshot(path='n8.png')
        n.keyboard.press('Enter')
        m.gira(1.2)
    n.click('#logo')
    m.gira(.8)
    print('logo levou o celular para',V(),'| aba',n.evaluate('__mesa.aba'))
    n.click('#abas [data-v=celular]')
    m.gira(1)
    n.screenshot(path='n9.png',full_page=True)
    c=n.locator('#telaCfg #sFair')
    print('aviso ligado?',c.is_checked())
    c.click()
    m.gira(.5)
    print('no celular:',g.evaluate('Sound.S.fair'),'| aqui:',c.is_checked())
    n.locator('#telaCfg #sVol').evaluate("e=>{e.value=40;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}")
    m.gira(.5)
    print('volume no celular:',g.evaluate('Sound.S.vol'),'|',n.locator('#telaCfg #oVol').inner_text())
    with n.expect_download(timeout=9000) as d:
        n.locator('#telaCfg #bkS').click()
        m.gira(1)
    t=open(d.value.path()).read()
    print('cópia:',d.value.suggested_filename,len(t),'letras',json.loads(t)['app'])
    g.evaluate("localStorage.setItem('chesslizer-mentor','{}')")
    n.set_input_files('#copia',d.value.path())
    m.gira(3.5)
    print('restaurou:',g.evaluate("Learn.S.xp"),'pontos | conectado:',n.evaluate('__mesa.on'),n.inner_text('#lig'))
    n.click('#abas [data-v=aprender]')
    m.gira(1)
    print('celular em',V(),'| mostra',n.locator('#tela #lnStat').inner_text().replace('\n',' '))
    m.b.close()
    m.j.p.kill()
