# a partida inteira comandada pelo notebook, com o vídeo da Parte 2 na câmera do celular
from elo import *
with sync_playwright() as p:
    m=Mesa(p,2); g,n=m.g,m.n; m.gira(1); g.click('#set'); m.gira(.2); g.click('#eOn'); m.gira(.8); g.click('#cfgX'); info=json.loads(m.j.info)
    n.goto('http://127.0.0.1:47800/'); m.gira(.8); n.fill('#cod',info['code']); n.click('#fCod button.ouro'); m.gira(1)
    m.pic(186); n.click('#abreCam'); print('câmera aberta pelo notebook:',m.ate(lambda:n.evaluate("document.getElementById('cam').dataset.v")=='1',12)); print('achou o tabuleiro:',m.ate(lambda:'Achei' in n.inner_text('#msg'),40),n.inner_text('#msg')); n.screenshot(path='m1.png')
    n.click('text=Como está na mesa'); n.select_option('#tc','10|0'); m.gira(.8); print('botão:',n.inner_text('#comeca')); n.click('#comeca'); print('leu:',m.ate(lambda:n.is_visible('#monta') and 'Li ' in n.inner_text('#moT'),25),n.inner_text('#moT')); n.click('input[name=mvez][value=b] + span'); m.gira(.4); n.screenshot(path='m2.png')
    n.click('#monta [data-id=poG]'); print('jogando:',m.ate(lambda:n.is_visible('#tab'),12)); m.roda(187); m.gira(17); n.screenshot(path='m3.png'); print('lances:',n.evaluate("__mesa.E.partida.lances.map(l=>l.s).join(' ')"))
    print('aviso de lance inválido no notebook:',m.ate(lambda:n.is_visible('#ask'),18)); print('  ',n.inner_text('#ask').replace('\n',' ')); n.screenshot(path='m4.png')
    n.click('[data-m=notas]'); n.click('[data-m=dicas]'); m.gira(.4); n.screenshot(path='m5.png'); print('sem avaliação, selos na tela:',n.locator('#agora .selo:not(.fora),#lb .bub,#lm i:not(.fora)').count(),'barra visível:',n.is_visible('#ev'))
    n.click('#soTab'); m.gira(3); n.screenshot(path='m6.png'); n.keyboard.press('Escape'); m.gira(.3); print('saiu do modo limpo:',n.is_visible('header'))
    b=n.locator('#ask button'); print('botões:',b.all_inner_texts()); b.first.click(); m.gira(.8); print('depois de seguir:',n.evaluate("__mesa.E.partida.lances.map(l=>l.s+(l.irr?'(fora)':'')).join(' ')"))
    n.click('[data-m=notas]'); m.gira(24); print('lances:',n.evaluate("__mesa.E.partida.lances.map(l=>l.s).join(' ')"),'| relógio',n.locator('.rel').all_inner_texts()); n.screenshot(path='m7.png')
    n.click('#fim'); print('revisão:',m.ate(lambda:n.is_visible('#revisao'),8)); m.t0=None; m.gira(14); n.click('.nav [data-g="0"]'); [n.keyboard.press('ArrowRight') for _ in range(5)]; m.gira(.5); n.screenshot(path='m8.png'); print(n.inner_text('#rc').replace('\n',' '),'|',n.inner_text('#rq'))
    print('PGN:',n.evaluate("__mesa.E.partida.pgn").split('\n\n')[1]); n.click('#abas [data-v=celular]'); m.gira(.4); n.screenshot(path='m9.png'); n.locator('#telaCfg #sFair').click(); m.gira(.6); print('ajuste chegou no celular:',g.evaluate('Sound.S.fair'))
    m.j.p.kill(); n.wait_for_timeout(1500); n.click('#abas [data-v=revisao]'); n.wait_for_timeout(300); print('sem celular:',n.inner_text('#lig'),'| revisão guardada:',n.inner_text('#rq')); n.click('#abas [data-v=progresso]'); n.wait_for_timeout(200); print('progresso guardado:',n.inner_text('#pq')); m.b.close()
