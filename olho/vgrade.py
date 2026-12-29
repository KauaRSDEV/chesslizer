import cv2,glob,json,subprocess,numpy as np,sys
F=sorted(glob.glob('vid/*.jpg'))
K=[F[i] for i in map(int,sys.argv[1:])]
for i,f in enumerate(K):
    im=cv2.resize(cv2.imread(f),(960,540),interpolation=cv2.INTER_AREA)
    open(f'/tmp/g{i}.rgba','wb').write(cv2.cvtColor(im,cv2.COLOR_BGR2RGBA).tobytes())
js="const V=require('/caminho/do/chesslizer/src/vision.js'),fs=require('fs');console.log(JSON.stringify([%s].map(i=>{const g=V.findBoard({data:fs.readFileSync('/tmp/g'+i+'.rgba'),width:960,height:540});return g&&{c:g.corners.map(p=>[p.x,p.y]),s:g.score}})))"%','.join(map(str,range(len(K))))
R=json.loads(subprocess.run(['node','-e',js],capture_output=True,text=True).stdout)
O=[]
for f,r in zip(K,R):
    im=cv2.imread(f)
    if r:
        c=np.float32(r['c'])*(1280/960)
        H=cv2.getPerspectiveTransform(np.float32([[0,0],[8,0],[8,8],[0,8]]),c)
        print(f[-8:-4],np.round(c).astype(int).tolist(),round(r['s']))
        for i in range(9):
            for a,b in (((i,0),(i,8)),((0,i),(8,i))):
                q=cv2.perspectiveTransform(np.float32([[a,b]]),H)[0].astype(int)
                cv2.line(im,tuple(map(int,q[0])),tuple(map(int,q[1])),(0,0,255),1)
    O.append(im)
cv2.imwrite('/tmp/vg.png',np.vstack(O[:2]))
