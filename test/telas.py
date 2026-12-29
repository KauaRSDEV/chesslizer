# fotos de todas as telas do celular para a revisão de design
import sys
from learnui import *
from PIL import Image
PGN=open('../nota/jogo.pgn').read()
def folha(nomes,saida,alt=1700):
    im=[Image.open(x).convert('RGB') for x in nomes]
    h=min(alt,max(i.height for i in im))
    o=Image.new('RGB',(sum(i.width for i in im)+12*(len(im)-1),h),(90,90,90))
    x=0
    for i in im:
        o.paste(i.crop((0,0,i.width,min(h,i.height))),(x,0))
        x+=i.width+12
    o.save(saida)
if __name__=='__main__':
    T=sys.argv[1] if len(sys.argv)>1 else 't'
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream'])
        c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True,reduced_motion='reduce')
        g=c.new_page()
        g.route('**/*',route)
        g.add_init_script(INIT)
        g.on('pageerror',lambda e:print('ERRO',e))
        g.goto(HOST+'index.html')
        time.sleep(.5)
        J=g.evaluate
        f=lambda n,full=True:g.screenshot(path=f'{T}_{n}.png',full_page=full)
        f('a1')
        g.click('input[name=mode][value=bot] + span')
        time.sleep(.2)
        f('a2')
        g.click('#tabs [data-v=learn]')
        time.sleep(.3)
        f('a3')
        g.click('#tabs [data-v=puz]')
        time.sleep(.3)
        f('a4')
        folha([f'{T}_a{i}.png' for i in (1,2,3,4)],f'{T}_A.png')
        g.click('#today')
        time.sleep(.6)
        f('b1',False)
        J("Learn.lesson(LESSONS.all[3].id)")
        time.sleep(.5)
        f('b2',False)
        g.goto(HOST+'index.html')
        time.sleep(.5)
        g.click('input[name=mode][value=bot] + span')
        g.select_option('#tc','10|0')
        g.click('#noCam')
        time.sleep(1.5)
        for a in ('e2e4',):
            g.click(f'#lb [data-s={a[:2]}]')
            g.click(f'#lb [data-s={a[2:]}]')
        time.sleep(9)
        f('b3')
        folha([f'{T}_b{i}.png' for i in (1,2,3)],f'{T}_B.png')
        g.click('#logo')
        time.sleep(.3)
        g.is_visible('#suY') and g.click('#suY')
        time.sleep(.4)
        J("pgn=>{document.getElementById('pgn').value=pgn;document.getElementById('load').click()}",PGN)
        time.sleep(1)
        J("document.getElementById('lvl').value='800';document.getElementById('lvl').onchange({target:document.getElementById('lvl')})")
        time.sleep(110)
        g.click('#r0')
        [g.click('#r2') for _ in range(20)]
        time.sleep(.3)
        f('c1')
        g.click('#set')
        time.sleep(.3)
        h=J("document.getElementById('cfg').scrollHeight")
        g.set_viewport_size({'width':390,'height':h})
        time.sleep(.3)
        f('c2',False)
        folha([f'{T}_c{i}.png' for i in (1,2)],f'{T}_C.png',2600)
        b.close()
