# notebook: setas, casas marcadas, arrastar peça e pré-jogadas contra o bot, com o mouse de verdade
from elo import *
with sync_playwright() as p:
    m=Mesa(p,2); g,n=m.g,m.n; mal=[]
    def ok(t,v): print('ok   ' if v else 'FALHA',t,flush=True); v or mal.append(t)
    m.gira(.6); g.click('#set'); m.gira(.2); g.click('#eOn'); m.gira(.8); g.click('#cfgX'); info=json.loads(m.j.info)
    n.goto('http://127.0.0.1:47800/'); m.gira(.8); n.fill('#cod',info['code']); n.click('#fCod button.ouro'); m.gira(1)
    def xy(q,b='lb'):
        r=n.evaluate("([b,q])=>{const e=document.querySelector(`#${b} [data-s=${q}]`).getBoundingClientRect();return [e.x+e.width/2,e.y+e.height/2]}",[b,q]); return r
    def leva(a,z,bot='left',b='lb',tecla=None):
        A,Z=xy(a,b),xy(z,b); tecla and n.keyboard.down(tecla); n.mouse.move(*A); n.mouse.down(button=bot); n.mouse.move((A[0]+Z[0])/2,(A[1]+Z[1])/2,steps=3); n.mouse.move(*Z,steps=3); n.mouse.up(button=bot); tecla and n.keyboard.up(tecla)
    def clica(q,bot='left',b='lb',tecla=None): A=xy(q,b); tecla and n.keyboard.down(tecla); n.mouse.click(*A,button=bot); tecla and n.keyboard.up(tecla)
    L=lambda:g.evaluate("__app.s.moves.length"); setas=lambda b='lb':n.locator(f'#{b} svg:not(.sl0) g').count(); marcas=lambda b='lb':n.evaluate("b=>[...document.querySelectorAll(`#${b} .an`)].map(e=>e.dataset.s+getComputedStyle(e).getPropertyValue('--an')).join()",b); peca=lambda q:n.evaluate("q=>document.querySelector(`#lb [data-s=${q}]`).className",q)
    # o bot joga o que o teste manda, na hora em que o teste manda
    g.evaluate("""()=>{window.__fila=[];window.__app.Bot.think=(C,fen)=>new Promise(r=>{const t=setInterval(()=>{if(__fila.length){clearInterval(t);r(__fila.shift())}},40)})}"""); solta=lambda u:g.evaluate("u=>__fila.push(u)",u)
    m.ate(lambda:n.is_visible('#novo'),5); n.click('input[name=modo][value=bot] + span'); n.click('input[name=cor][value=w] + span'); m.gira(.5); n.click('#semC'); ok('partida só na tela',m.ate(lambda:n.is_visible('#tab'),6))
    leva('g1','f3','right'); clica('e5','right'); clica('d5','right',tecla='Shift'); leva('c1','g5','right',tecla='Alt'); m.gira(.2); ok('duas setas',setas()==2); ok('casa vermelha e casa verde',marcas()=='d5#4c9f38,e5#e0463a'); n.screenshot(path='an0.png'); ok('riscar não joga',L()==0)
    A=xy('g1'); B=xy('h3'); n.mouse.move(*A); n.mouse.down(button='right'); m.gira(.15); ok('apertar ainda não pinta','g1' not in marcas()); n.mouse.move(*B,steps=4); m.gira(.1); ok('a seta aparece durante o traço',setas()==3 and 'g1' not in marcas()); n.mouse.move(*A,steps=4); n.mouse.up(button='right'); m.gira(.15); ok('sair e voltar não marca nem traça',setas()==2 and 'g1' not in marcas())
    leva('g1','f3','right'); clica('e5','right'); ok('repetir apaga só aquele',setas()==1 and marcas()=='d5#4c9f38'); leva('b1','c3','right')
    leva('e2','e4'); ok('arrastar joga',m.ate(lambda:L()==1,4)); m.gira(.4); ok('posição nova sem riscos',setas()==0 and marcas()=='')
    # pré-jogadas enquanto o bot pensa
    leva('g1','f3'); m.gira(.2); ok('pré-jogada na tela, não no celular',n.is_visible('#preT') and 'p-wN' in peca('f3') and L()==1); clica('f1'); clica('c4'); m.gira(.2); leva('e1','g1') if False else None
    ok('fila de duas',n.inner_text('#preX')=='Pré-jogadas: g1-f3, f1-c4'); n.screenshot(path='an1.png'); solta('e7e5'); ok('a primeira sai sozinha',m.ate(lambda:L()==3,8)); m.gira(.3); ok('a segunda continua na fila',n.inner_text('#preX')=='Pré-jogada: f1-c4' and 'p-wB' in peca('c4'))
    solta('b8c6'); ok('a segunda sai',m.ate(lambda:L()==5,8)); ok('lances certos',g.evaluate("__app.s.moves.join(' ')")=='e4 e5 Nf3 Nc6 Bc4'); m.gira(.3); ok('fila vazia',not n.is_visible('#preT'))
    leva('e1','g1'); m.gira(.2); ok('roque na pré-jogada','p-wK' in peca('g1') and 'p-wR' in peca('f1')); clica('h5','right'); m.gira(.2); ok('botão direito cancela e não risca',not n.is_visible('#preT') and marcas()=='' and 'p-wK' in peca('e1'))
    leva('d2','d4'); n.keyboard.press('Escape'); m.gira(.2); ok('Esc cancela',not n.is_visible('#preT')); leva('d2','d4'); m.gira(.1); n.click('#preC'); m.gira(.2); ok('botão Cancelar',not n.is_visible('#preT'))
    leva('f3','e5'); solta('d7d6'); ok('pré-jogada que retoma ou captura',m.ate(lambda:L()==7,8)); solta('d6e5'); ok('bot capturou',m.ate(lambda:L()==8,8)); leva('c4','f7'); ok('lance normal',m.ate(lambda:L()==9,4)); leva('d1','d7'); solta('e8f7'); m.ate(lambda:L()==10,8); m.gira(.6); ok('pré-jogada que não vale mais é cancelada com aviso',L()==10 and not n.is_visible('#preT') and 'não vale mais' in n.inner_text('#toque')); print('   ',n.inner_text('#toque'))
    # lance impossível arrastado e seleção que sobrevive ao lance do bot
    leva('a1','a5'); m.gira(.5); ok('lance impossível não entra',L()==10 and 'p-wR' in peca('a1')); leva('a2','a3'); m.ate(lambda:L()==11,4); clica('b1'); m.gira(.1); solta('g8f6'); m.ate(lambda:L()==12,8); m.gira(.3); ok('peça escolhida continua escolhida','sel' in peca('b1')); clica('c3'); ok('clique e clique joga',m.ate(lambda:L()==13,4))
    # Anotar com o botão esquerdo; desfazer limpa a fila
    solta('b7b6'); m.ate(lambda:L()==14,8); m.gira(.3); n.click('#barra [data-anota]'); leva('d2','d4'); clica('e4'); m.gira(.2); ok('Anotar risca com o esquerdo',setas()==1 and marcas()=='e4#e0463a' and L()==14); n.screenshot(path='an2.png'); n.click('#barra [data-anota]'); leva('d2','d3'); m.ate(lambda:L()==15,4); leva('c1','g5'); m.gira(.1); n.click('#jogo [data-id=undo]'); m.gira(.6); ok('desfazer limpa a fila',not n.is_visible('#preT'))
    # virar o tabuleiro
    n.click('#vira'); m.gira(.2); leva('a7','a5','right'); m.gira(.1); ok('virado, a seta é da casa certa',n.evaluate("JSON.stringify([...document.querySelectorAll('#lb svg:not(.sl0) path')].map(e=>e.getAttribute('d')).filter(d=>d.startsWith('M7.5 6')).length)")=='1'); n.click('#vira'); n.keyboard.press('Escape')
    # na revisão
    n.click('#fim'); m.ate(lambda:n.is_visible('#revisao'),8); m.gira(.8); n.click('.nav [data-g="0"]'); m.gira(.2); print('   ',setas('rb'),marcas('rb'),n.evaluate("localStorage.getItem('mesa-anota')")); ok('riscos do jogo aparecem na revisão',setas('rb')==2 and marcas('rb')=='d5#4c9f38'); n.click('.nav [data-g="+"]'); m.gira(.2); base=setas('rb'); leva('g8','f6','right','rb'); clica('e4','right','rb',tecla='Control'); m.gira(.2); ok('riscar na revisão',setas('rb')==base+1 and marcas('rb')=='e4#f08c1e'); n.screenshot(path='an3.png')
    n.reload(); m.gira(1.5); n.click('#abas [data-v=revisao]'); m.gira(.4); n.click('.nav [data-g="0"]'); n.click('.nav [data-g="+"]'); m.gira(.2); ok('continua lá depois de fechar e abrir',marcas('rb')=='e4#f08c1e'); clica('a4','left','rb'); m.gira(.2); ok('clique normal limpa a posição',marcas('rb')==''); n.click('.nav [data-g="0"]'); m.gira(.2); ok('sem mexer nas outras',marcas('rb')=='d5#4c9f38')
    n.click('#abas [data-v=celular]'); m.gira(.4); n.screenshot(path='an4.png',full_page=True); print('falhas:',mal); m.j.p.kill(); m.b.close(); sys.exit(1 if mal else 0)
