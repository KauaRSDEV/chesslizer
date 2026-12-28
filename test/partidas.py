# lista de partidas no celular (jogar, encerrar, reabrir, apagar) e a análise avulsa da posição montada
from learnui import *
with sync_playwright() as p:
    b,g=page(p); er=[]; g.on('pageerror',lambda e:er.append(str(e)))
    ok=lambda n,v:print(('ok   ' if v else 'FALHA'),n)
    ok('lista some sem partida',not g.is_visible('#phBox'))
    g.fill('#nw','Ana'); g.fill('#nb','Rui'); g.click('#noCam'); g.wait_for_timeout(300)
    for u in ['f2f3','e7e5','g2g4','d8h4']: g.evaluate(f"__toca('{u}')"); g.wait_for_timeout(250)
    if g.is_visible('#end'): g.click('#end')
    g.wait_for_function("document.getElementById('prog').textContent==='Revisão completa'",timeout=60000); g.wait_for_timeout(300)
    print('   revisão:',g.inner_text('#rt'),'|',g.inner_text('#prog'),'|',g.inner_text('#score').replace('\n',' ')[:60]); ok('botão de apagar na revisão',g.is_visible('#phX'))
    g.click('#r0'); g.click('#r2'); g.wait_for_timeout(200); print('   lance 1:',g.inner_text('#rcom').replace('\n',' ')); g.screenshot(path='h1.png')
    g.click('#logo'); g.wait_for_timeout(400); ok('lista aparece, com a precisão',g.is_visible('#phBox') and '100,0' in g.inner_text('#ph')); print('  ',g.inner_text('#ph').replace('\n',' | ')); g.locator('#phBox').scroll_into_view_if_needed(); g.screenshot(path='h2.png')
    g.click('#ph button'); g.wait_for_timeout(500); ok('reabre a revisão',g.is_visible('#review') and 'Ana' in g.inner_text('#rt')); 
    g.click('#logo'); g.wait_for_timeout(300); g.click('#resume'); g.wait_for_timeout(400); ok('continuar a última ainda funciona',g.is_visible('#play') or g.is_visible('#review'))
    g.evaluate("window.__back()"); g.wait_for_timeout(300)
    if not g.is_visible('#setup'): g.click('#logo'); g.wait_for_timeout(200); g.click('#suY') if g.is_visible('#suY') else None
    g.reload(); g.wait_for_timeout(600); ok('sobrevive ao recarregar',g.is_visible('#phBox'))
    g.click('#ph button'); g.wait_for_timeout(300); g.click('#phX'); g.wait_for_timeout(200); g.screenshot(path='h3.png'); ok('voltar fecha o diálogo',g.evaluate("window.__back()") and not g.evaluate("document.getElementById('apa').open")); g.click('#phX'); g.click('#apY'); g.wait_for_timeout(400); ok('apagou e voltou ao início',g.is_visible('#setup') and not g.is_visible('#phBox'))
    # muitas partidas: lista curta e "ver todas"
    g.evaluate("for(let i=0;i<7;i++)Partidas.guarda({g:'t'+i,fen:'',m:['e2e4','e7e5'],n:{w:'Você',b:'Bot 800'},r:'1-0',bot:{c:'b',r:800},a:{w:91.26,b:70.1}})"); g.click('#tabs [data-v=learn]'); g.click('#tabs [data-v=setup]'); g.wait_for_timeout(200); n=g.locator('#ph button').count(); g.screenshot(path='h4.png'); g.click('#phM'); g.wait_for_timeout(200); ok('3 no início e todas no histórico',n==3 and g.is_visible('#hist') and g.locator('#hiL button').count()==7)
    r=g.evaluate("__app.umaVez('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1',600)"); ok('mate na posição montada',r.get('mate')==1 and r['pv'][0]=='d1d8')
    print('erros:',er); b.close()
