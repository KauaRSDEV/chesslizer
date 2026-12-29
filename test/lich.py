# o app aceita os 28 mil? tempo de abertura num celular lento (CPU 5x mais lenta), escolha por nível e tema, e resolver de verdade
from learnui import *
with sync_playwright() as p:
    b,g=page(p,rm='no-preference')
    J=g.evaluate
    cd=g.context.new_cdp_session(g)
    print('no banco',J("Puz.N"),J("(()=>{let bad=0;for(let i=0;i<Puz.N;i++){try{const q=Puz.at(i),st=Puz.step(q);if(!st.why||!st.hint)bad++}catch(e){bad++;if(bad<4)console.error(q.f,e.message)}}return 'com problema: '+bad})()"))
    cd.send('Emulation.setCPUThrottlingRate',{'rate':5})
    t=time.time()
    g.reload()
    g.wait_for_function('window.__app')
    print('abre em',round(time.time()-t,2),'s com CPU 5x mais lenta')
    print('ms: tela, sorteio, treino',J("(()=>{const f=x=>{const t=performance.now();x();return Math.round(performance.now()-t)};return [f(()=>Puz.draw()),f(()=>Puz.pick(1200)),f(()=>Puz.daily(true))]})()"))
    cd.send('Emulation.setCPUThrottlingRate',{'rate':1})
    print('sorteio perto do rating',J("[500,900,1500,2200,2700].map(r=>{const a=Array.from({length:40},()=>Puz.pick(r).r);return r+': '+Math.min(...a)+' a '+Math.max(...a)})"))
    print('por tema',J("Puz.counts()"))
    print('temas',J("Object.keys(Puz.TH).every(t=>Array.from({length:10},()=>Puz.pick(1200,t)).every(p=>Puz.tms(p.t).includes(t)))"))
    g.click('#tabs [data-v=puz]')
    g.click('#pzGo')
    n=0
    for k in range(25):
        x=J("[Learn.step.st.puz.r,Learn.step.st.puz.id,Learn.step.st.line]")
        if solve(g,False) is False:
            print('travou',x)
            break
        n+=1
    print('resolvidos em sequência',n,'rating',J("Puz.S.r"))
    g.screenshot(path='y0.png')
    g.click('#lsX')
    time.sleep(.6)
    g.screenshot(path='y1.png',full_page=True)
    for th in ('defesa','atracao','presa'):
        g.click(f'[data-th={th}]')
        time.sleep(.7)
        print(th,J("[Learn.step.st.x,Learn.step.st.hint,Learn.step.st.why]"))
        g.screenshot(path='y2.png')
        solve(g)
        g.click('#lsX')
    b.close()
