"""Recortes das peças de perto (vídeo em volta delas): quadro, peça, x do centro da base, y do pé, largura da base."""
import sys
sys.path.insert(0,'olho')
import numpy as np,cv2,glob
from recorte import PW,PH,KINDS
A='''1 p 220 542 176;9 p 139 534 169;9 P 394 609 200;20 P 221 508 159;20 p 69 412 139;25 n 330 551 152;28 n 243 541 137;31 n 210 560 139;31 N 417 585 145;34 n 249 570 132;37 n 187 585 137;37 N 405 605 148;42 n 170 560 143;42 N 412 594 148;46 N 203 563 136;46 b 417 574 145;52 N 216 545 165;55 N 197 540 160;59 N 189 530 155;62 N 165 534 155;66 b 300 525 136;70 b 258 532 136;74 b 251 546 137;78 b 251 537 137;84 b 253 554 136;90 B 292 544 140;94 B 228 557 155;94 r 437 591 155;98 B 256 557 139;98 r 443 583 145;102 B 240 537 136;107 B 198 534 128;107 r 423 562 136;110 r 146 504 134;110 R 345 531 139;113 r 191 497 134;113 R 383 523 139;117 r 237 475 134;122 r 223 476 124;127 R 234 490 122;127 q 406 526 127;131 R 259 482 119;135 R 207 476 122;139 q 227 491 124;139 Q 391 516 125;143 q 316 546 141;147 q 265 541 128;151 q 217 500 122;155 Q 342 564 116;159 Q 270 508 126;163 Q 222 500 113;163 k 421 526 118;167 k 366 523 117;171 k 81 506 116;171 K 333 464 97;175 k 271 509 126;179 k 218 506 122;179 K 434 450 100;205 Q 85 596 111;205 k 251 498 98;205 K 299 407 84;207 q 79 604 109;207 Q 137 516 91;207 k 277 457 89;207 K 329 389 78;209 B 62 524 89;209 r 152 452 86;209 R 212 407 78;209 q 286 414 76;209 k 410 327 72'''
def recorta(nj=9,seed=5):
    F=sorted(glob.glob('p360/*.jpg'))
    r=np.random.default_rng(seed)
    X=[]
    G=[]
    Y=[]
    for l in A.split(';'):
        f,k,x,y,w=l.split()
        f,x,y,w=int(f),float(x),float(y),float(w)
        im=cv2.cvtColor(cv2.imread(F[f]),cv2.COLOR_BGR2RGB)
        m=im.reshape(-1,3)[::97].astype(float)
        lean=.9 if f<200 else .77
        el=np.sqrt(1-lean**2)
        for j in range(nj):
            S=w/.78*r.normal(1,.05)
            wd=1.1+.6*min(1,lean/.6)
            st=wd*S/PW
            cx=x+r.normal(0,.04*S)
            by=y-w*el/2+r.normal(0,.04*S)
            a=r.normal(0,.06)
            M=np.float32([[st*np.cos(a),-st*np.sin(a),cx-(PW/2*np.cos(a)-.976*wd*S/st*np.sin(a))*st],[st*np.sin(a),st*np.cos(a),by-(PW/2*np.sin(a)+.976*wd*S/st*np.cos(a))*st]])
            q=cv2.warpAffine(cv2.GaussianBlur(im,(0,0),max(.1,st*.42)),M,(PW,PH),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
            X.append(q)
            G.append([lean+r.normal(0,.03),r.integers(0,2),*(m.mean(0)*r.normal(1,.06)),m.mean(1).std()*r.uniform(.8,1.2)+4])
            Y.append(KINDS.index(k))
    return np.stack(X),np.float32(G),np.array(Y)
if __name__=='__main__':
    X,G,Y=recorta(1)
    print(X.shape,G[0])
    I=[cv2.resize(x,(80,112),interpolation=cv2.INTER_NEAREST) for x in X]
    for i,y in zip(I,Y):
        cv2.putText(i,KINDS[y],(2,14),0,.5,(255,0,0),1)
    while len(I)%18:
        I.append(I[0]*0)
    z=np.load('olho/p_2.npz')
    q=np.where(z['y']>0)[0][::180][:36]
    I+=[cv2.resize(z['x'][i],(80,112),interpolation=cv2.INTER_NEAREST) for i in q]
    cv2.imwrite('/tmp/s.png',cv2.cvtColor(np.vstack([np.hstack(I[k:k+18]) for k in range(0,len(I),18)]),cv2.COLOR_RGB2BGR))
