# aluno que acerta tudo e não pede dica: toda lição tem de terminar com 3 estrelas. Uso: estrelas.py [lições...]
from learnui import *
CAMINHO="""()=>{const s=Learn.step,st=s.st,leg=f=>new Chess(f).moves({verbose:true}).filter(m=>m.captured!=='k'),p0=leg(s.fen).find(m=>m.piece!=='k');let q=[[s.fen,p0.from,[]]],seen=new Set(),g=0;while(q.length&&g++<20000){const [f,sq,h]=q.shift();for(const m of leg(f).filter(m=>m.from===sq)){const nf=m.after.split(' ').map((x,i)=>i===1?m.color:i===3?'-':x).join(' '),k=nf.split(' ')[0];if(seen.has(k))continue;seen.add(k);const H=[...h,m.lan];if(st.goal==='all'?!k.includes('p'):m.to===st.goal)return H;q.push([nf,m.to,H])}}return null}"""
def passo(g):
    J=g.evaluate
    i=J("Learn.run.i")
    t=J("Learn.step.st.t")
    same=f"Learn.step&&Learn.run.i==={i}"
    if t=='say':
        g.click('#lsGo')
        return
    if t=='quiz':
        g.click('#lsQ [data-q="0"]')
    elif t=='tap':
        for q in J("Learn.step.want"):
            g.click(f'#lsB [data-s={q}]')
    else:
        for n in range(70):
            if not until(g,f"!({same})||Learn.step.done||!Learn.step.lock||document.getElementById('lsGo').offsetParent",25):
                break
            if not J(same) or J("Learn.step.done"):
                break
            if J("document.getElementById('lsGo').offsetParent!==null"):
                print('   !',J("Learn.step.st.k||Learn.step.st.t"),J("document.getElementById('lsFb').innerText"))
                g.click('#lsGo')
                continue
            if t=='path':
                c=J(CAMINHO)
                u=c and c[0]
            else:
                u=J("""async()=>{const s=Learn.step,st=s.st,c=new Chess(s.fen);if(st.t==='move')return st.ok==='mate'?c.moves({verbose:true}).find(m=>m.san.endsWith('#')).lan:st.ok[0];if(st.t==='line')return c.move(s.line[s.k]).lan;return Bot.stock(Chess,s.fen.replace(/\\d+$/,x=>Math.max(10,+x)),3200)}""")
            if not u:
                print('   sem lance')
                break
            tap(g,u)
            time.sleep(.03)
    if not until(g,f"!({same})||Learn.step.done",8):
        print('   preso',i,t)
        return
    if J(f"{same}&&(Learn.step.errs||Learn.step.helped)"):
        print('   erro contado em',J("Learn.step.st.k||(Learn.run.i+' '+Learn.step.st.t)"),'errs',J("Learn.step.errs"),J("document.getElementById('lsFb').innerText")[:120])
    g.click('#lsGo')
if __name__=='__main__':
    with sync_playwright() as p:
        b,g=page(p)
        J=g.evaluate
        g.click('#tabs [data-v=learn]')
        time.sleep(.3)
        ruins=[]
        for i in sys.argv[1:] or J("LESSONS.all.map(l=>l.id)"):
            J(f"Learn.lesson('{i}')")
            n=0
            while J("!!Learn.step") and n<60:
                n+=1
                passo(g)
            e=J("Learn.S.done")[i]
            print(('ok   ' if e==3 else 'FALHA'),i,e,'estrelas',flush=True)
            e==3 or ruins.append(i)
        print('sem 3 estrelas:',ruins)
        b.close()
        sys.exit(1 if ruins else 0)
