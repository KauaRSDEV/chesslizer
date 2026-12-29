from learnui import *
INIT3="""window.LOG=[];window.DISCO=window.name||'';window.Android={speak:t=>{LOG.push('fala: '+t);return true},buzz(){},hush(){},awake(){},share(){},voices:()=>'[]',voice(){},ttsSettings(){},store:t=>{window.name=t},stored:()=>window.name||'',saveFile:(n,t)=>{window.ARQ=[n,t];__saved(true)}}"""
import learnui
with sync_playwright() as p:
    learnui.INIT=INIT3
    b,g=page(p)
    J=g.evaluate
    # 1. progresso: resolve, apaga o armazenamento da página e reabre
    g.click('#tabs [data-v=puz]')
    g.click('#pzGo')
    for _ in range(3):
        solve(g)
    J("Learn.lesson('pecas-torre')")
    while J("!!Learn.step"):
        solve(g)
    time.sleep(.7)
    a=J("[Puz.S.r,Puz.S.n,Learn.S.xp,Object.keys(Learn.S.done).length]")
    print('antes',a)
    J("localStorage.clear()")
    g.reload()
    time.sleep(.6)
    print('reaberto sem o armazenamento',J("[Puz.S.r,Puz.S.n,Learn.S.xp,Object.keys(Learn.S.done).length]"))
    # 2. cópia: salva, zera tudo e restaura pelo arquivo
    g.click('#set')
    g.click('#bkS')
    print(J("[ARQ[0],ARQ[1].length,document.getElementById('bkM').innerText]"))
    open('/tmp/copia.json','w').write(J("ARQ[1]"))
    J("localStorage.clear();window.name=''")
    g.reload()
    time.sleep(.5)
    print('zerado',J("[Puz.S.r,Learn.S.xp]"))
    g.click('#set')
    with g.expect_navigation(timeout=60000):
        g.set_input_files('#bkF','/tmp/copia.json')
    g.wait_for_function('window.__app&&window.Puz')
    time.sleep(1)
    print('restaurado',J("[Puz.S.r,Puz.S.n,Learn.S.xp]"))
    open('/tmp/ruim.json','w').write('{"x":1}')
    g.click('#set')
    g.set_input_files('#bkF','/tmp/ruim.json')
    time.sleep(.3)
    print(J("document.getElementById('bkM').innerText"))
    g.click('#cfgX')
    # 3. trilha terminada: o botão vira treino, e os pontos continuam subindo
    J("LESSONS.all.forEach(l=>Learn.S.done[l.id]=3)")
    g.click('#tabs [data-v=learn]')
    print(J("[document.getElementById('lnGo').innerText,document.getElementById('lnHi').innerText]"))
    x0=J("Learn.S.xp")
    for k in range(3):
        g.click('#lnGo')
        n=0
        while J("!!Learn.step") and n<9:
            solve(g)
            n+=1
        print('treino',k+1,J("[document.getElementById('lsEH').innerText,document.getElementById('lsET').innerText,Puz.S.day.t]"))
        g.click('#lsBack')
        time.sleep(.1)
        print('  ',J("document.getElementById('lnGo').innerText"))
    print('pontos',x0,'->',J("Learn.S.xp"))
    # 4. acervo zerado: o celular fabrica
    J("Puz.IDS.forEach(i=>Puz.seen.add(i))")
    g.click('#tabs [data-v=puz]')
    t=time.time()
    while J("Puz.S.made.length")<3 and time.time()-t<200:
        time.sleep(1)
    print('fabricados em',round(time.time()-t),'s:',J("Puz.S.made.map(p=>[p.r,p.s,p.t.join(' ')])"))
    g.click('#pzGo')
    print(J("[Learn.step.st.x,Learn.step.st.puz.id===Puz.S.made[0].id||Puz.S.made.some(p=>p.id===Learn.step.st.puz.id)]"))
    solve(g)
    print('ainda na tela',J("__back()"),J("__app.s.view"))
    b.close()
