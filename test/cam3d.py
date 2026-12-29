# app inteiro com a câmera 3D: puzzle montado na mesa sem mostrar a posição inicial, posição livre e partida
# uso: cam3d.py <inclinação> <semente> [puz|pos|jogo]...
import sys, base64, time, os
sys.path.insert(0,'/caminho/do/chesslizer/olho')
sys.path.insert(0,'/caminho/do/chesslizer/test')
os.chdir('/caminho/do/chesslizer/test')
A=sys.argv
sys.argv=['x']
from learnui import *
from sim import Sim
import chess, chess.pgn, io, random
TILT=float(A[1])
SEED=int(A[2])
WHAT=A[3:] or ['puz','pos','jogo']
YAW=float(os.environ.get('YAW',0))
random.seed(SEED)
CAM="""(()=>{const c=document.createElement('canvas');c.width=1280;c.height=960;const x=c.getContext('2d');let im=null;window.__pic=b=>new Promise(r=>{const i=new Image;i.onload=()=>{im=i;r(1)};i.src='data:image/jpeg;base64,'+b});
setInterval(()=>{if(im)x.drawImage(im,0,0,1280,960);x.fillStyle='rgba(0,0,0,'+Math.random()*.02+')';x.fillRect(0,0,1280,960)},80);navigator.mediaDevices.getUserMedia=async()=>c.captureStream(12);navigator.mediaDevices.enumerateDevices=async()=>[]})()"""
P=lambda f:f.split(' ')[0]
with sync_playwright() as p:
    S=Sim(p,SEED,TILT,8400+SEED%90,yaw=YAW)
    b,g=page(p)
    g.add_init_script(CAM)
    g.reload()
    time.sleep(.5)
    J=g.evaluate
    def put(f):
        g.evaluate('b=>__pic(b)',base64.b64encode(S.foto(P(f)).tobytes()).decode())
    def show(f,q=None):  # a mão passa e a peça aparece no lugar novo
        if hasattr(S,'base'):
            x,y=q or (400,300)
            g.evaluate('b=>__pic(b)',base64.b64encode(S.grao(S.base,(x,y)).tobytes()).decode())
            time.sleep(.3)
        put(f)
    def cam(sel):  # abre a câmera e espera a grade sair sozinha
        g.click(sel)
        espera()
        c=J("Learn&&JSON.stringify(__tr().corners||0)")
    def espera():  # sem tocar em nada
        t=time.time()
        while time.time()-t<25 and not J("document.getElementById('msg').innerText.startsWith('Achei')||Learn.calib"):
            g.wait_for_timeout(100)
        print('achou em',round(time.time()-t,1),'s:',J("document.getElementById('msg').innerText"))
    def erro_grade():
        c=J("__cantos()")
        if not c:
            return None
        t=[(x*1.2,y*1.2) for x,y in S.c]
        return max(((a['x']-u)**2+(a['y']-v)**2)**.5 for a,(u,v) in zip(c,t))
    if 'puz' in WHAT:
        g.click('#tabs [data-v=puz]')
        g.click('text=No meu tabuleiro')
        time.sleep(.3)
        put('8/8/8/3qk3/8/8/3QK3/8' if SEED%2 else chess.STARTING_FEN)
        cam('#open')
        print('grade: erro de',erro_grade(),'px em 960')
        g.screenshot(path='p0.png')
        None
        t=time.time()
        while time.time()-t<25 and not J("Learn.calib"):
            time.sleep(.2)
        print('aceitou',J("Learn.calib"),round(time.time()-t,1),'s',J("Eye.state"),J("document.getElementById('msg').innerText"))
        ok=0
        N=int(os.environ.get('N',6))
        for k in range(N):
            if k==0:
                g.click('#pzGo')
            time.sleep(.4)
            f=J("Learn.step.fen")
            bd=chess.Board(f)
            sq=[s for s,pc in bd.piece_map().items() if pc.piece_type in (2,3,4)]
            t0=time.time()
            viu=None
            if sq:  # primeiro monta com uma peça trocada
                s=random.choice(sq)
                pc=bd.piece_at(s)
                alt=random.choice([x for x in (2,3,4,5) if x!=pc.piece_type])
                w=bd.copy()
                w.set_piece_at(s,chess.Piece(alt,pc.color))
                show(w.fen())
                t=time.time()
                while time.time()-t<6 and 'eu vejo' not in J("document.getElementById('lsFb').innerText") and J("Learn.run.phase")=='setup':
                    time.sleep(.1)
                viu=(chess.square_name(s),J("document.getElementById('lsFb').innerText")[:110],J("Learn.run.phase"))
                if k==1:
                    g.screenshot(path='p1.png')
            show(f)
            t=time.time()
            while time.time()-t<12 and J("Learn.run.phase")=='setup':
                time.sleep(.1)
            st=J("Learn.run.phase")
            print(k,len(bd.piece_map()),'peças; troca:',viu,'| montou',st,round(time.time()-t,1),'s')
            if st=='setup':
                print('   ',J("document.getElementById('lsFb').innerText"))
                g.click('#lsScr')
            t=time.time()
            while J("Learn.step&&!Learn.step.done") and time.time()-t<40:
                r=J("[Learn.run.phase,Learn.step.fen,Learn.run.reply&&Learn.run.reply.after,Learn.step.lock,Learn.step.line&&Learn.step.line[Learn.step.k]]")
                if r[0]=='act' and r[2]:
                    if P(r[2])!=P(f):
                        f=r[2]
                        show(f)
                elif r[0]=='act' and not r[3] and r[4]:
                    c=chess.Board(r[1])
                    c.push_san(r[4])
                    if P(c.fen())!=P(f):
                        f=c.fen()
                        show(f)
                time.sleep(.15)
            d=J("Learn.step.done")
            ok+=bool(d)
            print('   resolveu',d,round(time.time()-t,1),'s',J("document.getElementById('lsFb').innerText")[:80])
            if not d:
                g.screenshot(path='pe.png')
                break
            g.click('#lsGo')
        print('PUZZLES',ok,'de',N)
        g.reload()
        time.sleep(.6)
    if 'pos' in WHAT:
        fs=['r4rk1/1bq1bppp/p2ppn2/1p6/3NP3/1BN1B3/PPP2PPP/R2Q1RK1','8/5pk1/6p1/3R4/2r4P/5KP1/5P2/8','2kr3r/ppp2ppp/2n5/2b1q3/4n3/2N1BN2/PPP1QPPP/R3K2R','4k3/8/8/3QN3/8/8/8/4K3']
        g.click('text=Montada por mim')
        put(fs[0])
        g.click('#start')
        espera()
        print('grade: erro de',erro_grade())
        for i,f in enumerate(fs):
            if i==0:
                g.click('#start')
            else:
                put(f)
                time.sleep(.5)
                g.click('#poR')
            t=time.time()
            time.sleep(.3)
            while time.time()-t<20 and 'Li ' not in J("document.getElementById('poT').innerText"):
                time.sleep(.1)
            L=J("Pos.fen").split(' ')[0]
            x,y=chess.BaseBoard(L),chess.BaseBoard(f)
            bad=[chess.square_name(s) for s in range(64) if x.piece_at(s)!=y.piece_at(s)]
            print('POSIÇÃO',i,'erros',len(bad),bad,round(time.time()-t,1),'s |',J("document.getElementById('poT').innerText")[:120])
            i==0 and g.screenshot(path='q0.png',full_page=True)
        g.reload()
        time.sleep(.6)
    if 'bot' in WHAT:  # contra o bot: eu jogo, o app diz o lance dele, e a mesa às vezes erra
        bd=chess.Board()
        g.click('text=Contra o bot')
        put(bd.fen())
        g.click('#start')
        espera()
        g.click('#start')
        g.wait_for_timeout(2500)
        print(J("__app.s.view"),'|',J("document.getElementById('msg').innerText"))
        certo=0
        for k,u in enumerate(['e2e4','g1f3','f1c4','e1g1','d2d3','c1g5']):
            m=chess.Move.from_uci(u)
            if m not in bd.legal_moves:
                m=next(iter(bd.legal_moves))
            if k==2:
                x=bd.copy()
                x.remove_piece_at(chess.G2)
                x.set_piece_at(chess.G5,chess.Piece.from_symbol('P'))
                show(x.fen())
                g.wait_for_timeout(3500)
                print('  inválido:',J("document.getElementById('ask').innerText").replace('\n',' ')[:150])
                show(bd.fen())
                g.wait_for_timeout(1500)
                print('  sumiu:',J("document.getElementById('ask').hidden"))
            bd.push(m)
            show(bd.fen())
            t=time.time()
            while time.time()-t<20 and not J("__app.pending"):
                g.wait_for_timeout(100)
            b_=J("__app.pending")
            if not b_:
                print('  sem resposta',J("__app.s.moves"))
                break
            if k==1:  # faz outro lance no lugar do que o bot pediu
                o=next(z for z in bd.legal_moves if z.uci()!=b_[:4] and z.uci()[:2]!=b_[:2])
                x=bd.copy()
                x.push(o)
                show(x.fen())
                g.wait_for_timeout(3500)
                print('  lance trocado do bot:',J("document.getElementById('ask').innerText").replace('\n',' ')[:120])
                show(bd.fen())
                g.wait_for_timeout(1200)
            bd.push(chess.Move.from_uci(b_ if len(b_)<5 else b_))
            show(bd.fen())
            t=time.time()
            while time.time()-t<12 and len(J("__app.s.moves"))<2*k+2:
                g.wait_for_timeout(100)
            certo+=J("__fen()").split()[0]==bd.fen().split()[0]
        print('BOT',certo,'de 6',' '.join(J("__app.s.moves")))
    if 'jogo' in WHAT:
        gm=chess.pgn.read_game(io.StringIO(open('pgn.txt').read()))
        bd=chess.Board()
        g.click('text=Inicial')
        put(bd.fen())
        g.click('#start')
        espera()
        print('grade: erro de',erro_grade())
        g.click('#start')
        time.sleep(2.5)
        print(J("__app.s.view"),J("document.getElementById('msg').innerText"))
        n=0
        LIM=int(os.environ.get('LANCES',99))
        for m in list(gm.mainline_moves())[:LIM]:
            bd.push(m)
            show(bd.fen())
            n+=1
            t=time.time()
            while time.time()-t<9 and J("__app.s.moves.length")<n:
                time.sleep(.08)
            if J("__app.s.moves.length")!=n or J("__fen()").split(' ')[0]!=P(bd.fen()):
                print('FALHOU no lance',n,m,J("[__app.s.moves.join(' '),__app.s.moves.length,document.getElementById('ask').innerText.slice(0,120)]"))
                g.screenshot(path='je.png')
                break
        else:
            print('PARTIDA',n,'de',n)
    b.close()
    S.b.close()
