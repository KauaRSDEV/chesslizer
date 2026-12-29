# regras das estrelas: a primeira dica é de graça, a segunda custa, refazer limpa a lista e rever os erros devolve a estrela
from learnui import *
from estrelas import passo
ruim=0
def ok(n,v,x=''):
    global ruim
    ruim+=not v
    print('ok   ' if v else 'FALHA',n,x)
def licao(g,id,antes=None):
    J=g.evaluate
    J(f"Learn.lesson('{id}')")
    n=0
    while J("!!Learn.step") and n<60:
        n+=1
        antes and antes(J("Learn.step.st"),J("Learn.run.i"))
        passo(g)
    return J("Learn.S.done")[id], J("document.getElementById('lsET').innerText")
with sync_playwright() as p:
    b,g=page(p)
    J=g.evaluate
    g.click('#tabs [data-v=learn]')
    hv="document.getElementById('lsHint').offsetParent!==null&&!Learn.step.lock"
    def dica(k):
        def f(st,i):
            if st['t']=='say':
                return
            until(g,"!Learn.step.lock",6)
            for _ in range(k):
                if J(hv):
                    g.click('#lsHint')
                    time.sleep(.15)
            if st['t'] in('tap',) :
                J("Learn.step.mark=null")
        return f
    for id in ['pecas-torre','mates-legal','mates-pastor','taticas-cravada']:
        e,t=licao(g,id,dica(1))
        ok(f'uma dica por passo em {id}',e==3,f'{e} {t}')
    J("Learn.S.done={};Learn.S.wrong=[]")
    e,t=licao(g,'mates-legal',dica(2))
    ok('duas dicas custam',e<3,f'{e} {t}')
    w=J("Learn.S.wrong.length")
    ok('foi para a lista de erros',w>0,w)
    J("LX=document.getElementById('lsBack').click()")
    time.sleep(.3)
    g.screenshot(path='es1.png')
    g.click('#lnAgain') if J("!!document.getElementById('lnAgain')") else J("[...document.querySelectorAll('#learn button')].find(b=>/Rever meus erros/.test(b.innerText)).click()")
    n=0
    while J("!!Learn.step") and n<40:
        n+=1
        passo(g)
    ok('rever os erros devolve a estrela',J("Learn.S.done['mates-legal']")==3 and J("Learn.S.wrong.length")==0,J("document.getElementById('lsET').innerText"))
    g.screenshot(path='es2.png')
    J("Learn.S.done={};Learn.S.wrong=[]")
    licao(g,'pecas-valor',dica(3))
    a=J("Learn.S.done['pecas-valor']")
    w=J("Learn.S.wrong.length")
    e,t=licao(g,'pecas-valor')
    ok('refazer sem erro: 3 estrelas e lista limpa',a<3 and w>0 and e==3 and J("Learn.S.wrong.length")==0,f'{a} -> {e}, lista {w} -> '+str(J("Learn.S.wrong.length")))
    # quem já tinha 2 estrelas e nenhum erro pendente recupera ao abrir o app
    J("localStorage.setItem('chesslizer-mentor',JSON.stringify({done:{'mates-legal':2,'pecas-rei':2},wrong:['pecas-rei#4']}))")
    g.reload()
    time.sleep(.6)
    d=J("Learn.S.done")
    ok('progresso antigo',d['mates-legal']==3 and d['pecas-rei']==2,d)
    # respostas certas que o app recusava
    def joga(id,i,u):
        J(f"Learn.lesson('{id}')")
        J(f"Learn.run.i=Learn.run.steps.findIndex(x=>x.k==='{id}#{i}'&&!x.guided)-1;Learn.step.done=true;document.getElementById('lsGo').click()")
        until(g,"!Learn.step.lock",6)
        tap(g,u)
        until(g,"Learn.step.done||Learn.step.errs||document.getElementById('lsGo').offsetParent",15)
        return J("[Learn.step.done,Learn.step.errs,document.getElementById('lsFb').innerText]")
    for id,i,u,certo in [('pecas-valor',3,'g2g4',True),('pecas-valor',3,'f2f4',True),('mates-pastor',3,'d8e7',False),('mates-pastor',3,'d8f6',False),('aberturas-frito',3,'c6d4',False),('taticas-cravada',3,'g7g6',False),('pecas-valor',3,'g1h1',False)]:
        r=joga(id,i,u)
        ok(f'{id} {u}',r[0]==certo and r[1]==0,r)
    r=joga('taticas-garfo',1,'d5f6')
    ok('erro de verdade ainda conta',r[1]==1,r)
    b.close()
    print('falhas:',ruim)
    sys.exit(1 if ruim else 0)
