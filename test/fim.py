from learncam import *
with sync_playwright() as p:
    b,g=page(p)
    J=g.evaluate
    g.click('#tabs [data-v=learn]')
    r=[]
    # prova de cada unidade, revisão de erros, botão voltar
    for u in J("LESSONS.units.map(u=>u.id)"):
        J(f"Learn.test('{u}')")
        n=0
        while J("!!Learn.step") and n<12:
            solve(g,wrong=(n==1))
            n+=1
        r.append((u,n,J("document.getElementById('lsEH').innerText")))
        if u=='pecas':
            g.screenshot(path='f0.png')
        g.click('#lsBack')
    print(r)
    print('erros guardados',J("Learn.S.wrong.length"))
    if J("Learn.S.wrong.length"):
        g.click('#lnErr')
        n=0
        while J("!!Learn.step") and n<12:
            solve(g)
            n+=1
        print(J("document.getElementById('lsET').innerText"),J("Learn.S.wrong.length"))
    print('voltar:',J("__back()"),J("__app.s.view"),J("__back()"),J("__app.s.view"))
    b.close()
    # partida com o mentor pela câmera
    b,g=page(p)
    g.add_init_script(CAM)
    g.reload()
    time.sleep(.5)
    J=g.evaluate
    show(g,chess.STARTING_FEN,False)
    J("Bot.force=['e7e5','b8c6']")
    g.click('#tabs [data-v=learn]')
    g.click('text=No tabuleiro, com a câmera')
    time.sleep(.3)
    g.click('#open')
    time.sleep(2.5)
    g.click('#lnPlay')
    g.click('#lnStart')
    time.sleep(3)
    C=lambda:(J("__app.s.moves"),J("[...document.querySelectorAll('#coach p,#coach button')].filter(e=>e.offsetParent).map(e=>e.innerText)"))
    bd=chess.Board()
    def go(s,t=4.5):
        bd.push_san(s)
        show(g,bd.fen())
        time.sleep(t)
        print(s,C())
    go('e4')
    go('e5')
    go('Qh5')
    go('Nc6')
    go('Qxf7+',5)
    g.screenshot(path='f1.png')
    bd.pop()
    show(g,bd.fen())
    time.sleep(5)
    print('peça devolvida',C())
    go('Bc4')
    g.screenshot(path='f2.png')
    print([x for x in J('LOG') if 'fala' in x][-7:])
    g.click('#home')
    time.sleep(.3)
    print(J("__app.s.view"),J("__app.s.moves"))
    b.close()
    b,g=page(p)
    g.set_viewport_size({'width':360,'height':720})
    J=g.evaluate
    g.click('#tabs [data-v=learn]')
    J("Learn.lesson('taticas-duplo')")
    solve(g)
    time.sleep(.3)
    g.screenshot(path='f3.png')
    print('360:',J('document.documentElement.scrollWidth'),J("document.documentElement.scrollHeight"))
    b.close()
im=[cv2.imread(f'f{k}.png') for k in range(4)]
h=max(i.shape[0] for i in im)
cv2.imwrite('f.png',np.hstack([cv2.copyMakeBorder(i,0,h-i.shape[0],0,10,cv2.BORDER_CONSTANT) for i in im]))
