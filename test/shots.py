exec(open('apk.py').read().split("with sync_playwright")[0].replace("sys.argv[1]","'dark12'"))
with sync_playwright() as p:
    b=p.chromium.launch(args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-video-capture=/caminho/do/chesslizer/test/bad1.mjpeg']); c=b.new_context(viewport={'width':390,'height':844},device_scale_factor=1.5,is_mobile=True,has_touch=True); g=c.new_page(); g.route('**/*',route)
    g.on('pageerror',lambda e:print('ERRO',e)); g.goto(HOST+'index.html'); time.sleep(.5); g.screenshot(path='t1.png',full_page=True)
    g.click('#open'); time.sleep(3); g.click('#start'); time.sleep(11.5); g.screenshot(path='t2.png',full_page=True); g.click('#home'); g.click('#sample'); time.sleep(32); 
    for _ in range(3): g.click('#key')
    time.sleep(.4); g.screenshot(path='t3.png',full_page=True); print('largura',g.evaluate('document.documentElement.scrollWidth')); b.close()
import cv2,numpy as np
i=[cv2.imread(f't{k}.png') for k in (1,2,3)];h=max(x.shape[0] for x in i)
cv2.imwrite('t.png',np.hstack([cv2.copyMakeBorder(x,0,h-x.shape[0],0,20,cv2.BORDER_CONSTANT,value=(128,128,128)) for x in i]))
