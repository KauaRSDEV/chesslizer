from learncam import *
def go(tilt,seq):
    with sync_playwright() as p:
        b,g=page(p)
        g.add_init_script(CAM)
        g.reload()
        time.sleep(.5)
        J=g.evaluate
        show(g,chess.STARTING_FEN,False)
        g.click('#toLearn')
        g.click('text=No tabuleiro, com a câmera')
        time.sleep(.3)
        g.click('#open')
        time.sleep(2.5)
        g.click('#lnCal')
        time.sleep(.5)
        for want,pic,sqs in seq:
            J(f"Learn.lesson('{want}')")
            g.click('#lsGo')
            time.sleep(.3)
            show(g,pic)
            time.sleep(2.5)
            print(want,pic,J("[Learn.run.phase,document.getElementById('lsFb').innerText]"))
            print(J("sqs=>{const t=__tr(),o=t.last;return sqs.map(q=>{const s=(8-q[1])*8+q.charCodeAt(0)-97,p=t.model.probs(o,s);return q+' '+Array.from(p).map(x=>x.toFixed(2))+' fit '+(p.fit||0).toFixed(1)})}",sqs))
        g.screenshot(path='dbg.png')
        b.close()
go(TILT,[('mates-escada','8/4k3/R7/1R6/8/8/8/6K1',['e8','e7','a6','b5','d8']),('mates-torrerei','4k3/8/4K3/8/8/8/8/7R',['e8','e6','h1','e7'])])
