import numpy as np,sys
K=['.','P','N','B','R','Q','K','p','n','b','r','q','k']
sq=lambda s:'abcdefgh'[s%8]+str(8-s//8)
nm=sys.argv[1]
for p in (1,2,3):
    P=np.load(f'p{p}/{nm}.npy')
    n=len(P)
    y=P.argmax(2)
    # mediana temporal por casa: 5 s
    W=8
    M=np.stack([P[max(0,i-W):i+W+1].mean(0).argmax(1) for i in range(n)])
    prev=None
    print('== parte',p)
    i=0
    while i<n:
        j=i
        while j+1<n and (M[j+1]==M[i]).all():
            j+=1
        if j-i>=14 or prev is None:
            if prev is None:
                print('\n'.join(' '.join(K[M[i][r*8+c]] for c in range(8)) for r in range(8)))
            elif (M[i]!=prev).any():
                print(f'{i/3:.0f}-{j/3:.0f}s',' '.join(f'{sq(s)}:{K[prev[s]]}>{K[M[i][s]]}' for s in range(64) if prev[s]!=M[i][s]))
            prev=M[i]
        i=j+1
