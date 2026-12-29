# lição no tabuleiro de verdade: a "câmera" mostra quadros desenhados na hora, conforme o app pede
import sys, base64, random
from learnui import *
import cv2, numpy as np, chess
TILT=float(sys.argv[1]) if len(sys.argv)>1 else 12
STY=sys.argv[2] if len(sys.argv)>2 else 'dark'
argv=sys.argv
sys.argv=['r','x',str(TILT),STY,'7','']
exec(open('render.py').read().split('\nboard = chess.Board()')[0])
sys.argv=argv
last={}
def frame(fen, hand=None):
    place=dict(chess.Board(fen).piece_map() if ' ' in fen else chess.BaseBoard(fen).piece_map())
    for s,pc in place.items():
        if last.get(s)!=pc:
            setj(s)
    last.clear()
    last.update(place)
    im=np.clip(draw(place,hand).astype(np.float32)*random.uniform(.93,1.06),0,255).astype(np.uint8)
    return base64.b64encode(cv2.imencode('.jpg',im[:,:,::-1],[1,88])[1]).decode()
CAM="""(()=>{const c=document.createElement('canvas');c.width=960;c.height=720;const x=c.getContext('2d');let im=null;window.__pic=b=>new Promise(r=>{const i=new Image;i.onload=()=>{im=i;r(1)};i.src='data:image/jpeg;base64,'+b});
setInterval(()=>{if(im)x.drawImage(im,0,0);x.fillStyle='rgba(0,0,0,'+Math.random()*.02+')';x.fillRect(0,0,960,720)},80);navigator.mediaDevices.getUserMedia=async()=>c.captureStream(12);navigator.mediaDevices.enumerateDevices=async()=>[]})()"""
def show(g,fen,hand=True):
    if hand:
        g.evaluate("b=>__pic(b)",frame(fen,(4,3,True)))
        time.sleep(.35)
    g.evaluate("b=>__pic(b)",frame(fen))
def camstep(g, log, err=False):
    J=g.evaluate
    st=J("Learn.step.st")
    t=st['t']
    if t in('say','quiz','tap'):
        return solve(g)
    id=J("Learn.step.id")
    t0=time.time()
    shown=None
    n=0
    fbs=[]
    while J(f"Learn.step&&Learn.step.id==={id}&&!Learn.step.done"):
        if time.time()-t0>(150 if t=='play' else 45):
            print('  TRAVOU',st['k'],J("[Learn.run.phase,document.getElementById('lsFb').innerText]"))
            print('   ',J("(()=>{const t=__tr(),r=t.score(t.last,t.hypotheses());return JSON.stringify({look:Learn.run.look,ph:Learn.run.phase,fen:Learn.step.fen,tf:t.fen,rep:Learn.run.reply&&Learn.run.reply.san,b:r.bad,s:r.soft,m:r.margin,own:r.own,al:r.alien,top:r.top.slice(0,3).map(x=>x.san+' '+x.v.toFixed(1))})})()"),'mostrado',shown)
            g.screenshot(path='trav.png')
            return False
        ph,fen,rep,lock=J("[Learn.run.phase,Learn.step.fen,Learn.run.reply&&Learn.run.reply.after,Learn.step.lock]")
        if ph=='setup':
            if shown!=fen:
                show(g,fen)
                shown=fen
        elif ph=='restore':
            (shown!=fen) and (time.sleep(1.2), log.append('erro: '+J("document.getElementById('lsFb').innerText")), show(g,fen))
            shown=fen
            time.sleep(.5)
        elif ph=='act' and rep:
            if shown!=rep:
                show(g,rep)
                shown=rep
        elif ph=='act' and not lock:
            if err and n==0:
                w=J("""()=>{const s=Learn.step,ok=s.st.ok;return new Chess(s.fen).moves({verbose:true}).filter(m=>!m.promotion&&m.captured!=='k'&&(s.st.t==='line'?m.san!==s.line[s.k]:Array.isArray(ok)&&!ok.includes(m.lan)||ok==='mate'&&!m.san.endsWith('#'))).map(m=>m.after)[0]}""")
                n=1
                if w and t in('move','line'):
                    show(g,w)
                    shown=w
                    time.sleep(1.5)
                    continue
            a=J("""async()=>{const s=Learn.step,st=s.st,c=new Chess(s.fen);let u;if(s.done)return null;if(st.t==='move')u=st.ok==='mate'?c.moves({verbose:true}).find(m=>m.san.endsWith('#')).lan:st.ok[0];else if(st.t==='line')u=c.move(s.line[s.k]).lan;else if(st.t==='path'){for(let i=0;i<3;i++)document.getElementById('lsHint').click();await new Promise(r=>setTimeout(r,60));u=s.arrows&&s.arrows[0];if(!u)return null}else u=await Promise.race([Bot.stock(Chess,s.fen.replace(/\\d+$/,'30'),3200),new Promise(r=>setTimeout(r,5000))]);if(!u)return null;if(Learn.step!==s)return null;try{return new Chess(s.fen).move({from:u.slice(0,2),to:u.slice(2,4),promotion:'q'}).after}catch{return null}}""")
            if a and J(f"Learn.step&&Learn.step.id==={id}&&Learn.step.fen")==fen and shown!=a:
                show(g,a)
                shown=a
                time.sleep(.3)
        time.sleep(.1)
        q=J("document.getElementById('lsFb').innerText")
        (not fbs or fbs[-1]!=q) and fbs.append(q)
    log.append(f"{st['k']} ok {time.time()-t0:.0f}s")
    time.time()-t0>20 and t!='play' and t!='line' and print('   lento',st['k'],fbs)
    g.click('#lsGo')
if __name__=='__main__':
    with sync_playwright() as p:
        b,g=page(p)
        g.add_init_script(CAM)
        g.reload()
        time.sleep(.5)
        J=g.evaluate
        ini=chess.STARTING_FEN
        show(g,ini,False)
        g.click('#tabs [data-v=learn]')
        g.click('text=No tabuleiro, com a câmera')
        time.sleep(.3)
        g.screenshot(path='c0.png')
        g.click('#open')
        time.sleep(2.5)
        g.screenshot(path='c1.png')
        g.click('#lnCal')
        time.sleep(.5)
        print('calibrou',J("Learn.calib"),J("document.getElementById('msg').innerText"))
        g.screenshot(path='c2.png')
        if J("Learn.calib"):
            for i in (argv[3:] or ['taticas-garfo','mates-corredor','aberturas-italiana','pecas-torre','mates-escada']):
                J(f"Learn.lesson('{i}')")
                log=[]
                k=0
                while J("!!Learn.step") and k<40:
                    k+=1
                    if J("Learn.step.act") and not os.path.exists('c3_done'):
                        time.sleep(.6)
                        g.screenshot(path='c3.png')
                        open('c3_done','w')
                    if camstep(g,log,err=k%2==0) is False:
                        break
                print(i,'|',J("document.getElementById('lsET').innerText"),'|',log)
            g.screenshot(path='c4.png')
            print([x for x in J("LOG") if 'fala' in x][:14])
        b.close()
