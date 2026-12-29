import cv2,numpy as np,json
# quinas visíveis: (rank, arquivo a=0..h=8) -> pixel
pts={(2,7):(541,632),(3,7):(687,636),(4,7):(829,641),(5,7):(963,644),(3,6):(686,534),(4,6):(812,540),(5,6):(940,543),(2,6):(551,528),(3,5):(686,444),(4,5):(803,451),(5,5):(918,456),(2,5):(561,440),(3,4):(682,370),(4,4):(792,378),(2,4):(569,363),(3,3):(681,304),(2,3):(576,299),(3,2):(679,247),(2,2):(581,241),(3,8):(693,765),(4,8):(847,765),(5,8):(990,763),(2,8):(533,762),(6,8):(1130,763),(7,8):(1266,765),(7,5):(1150,466),(7,4):(1118,398)}
A=np.float32(list(pts))
B=np.float32(list(pts.values()))
H,m=cv2.findHomography(A,B,cv2.RANSAC,6)
e=np.linalg.norm(cv2.perspectiveTransform(A[None],H)[0]-B,axis=1)
print('erro',e.round(1),m.ravel().sum())
c=cv2.perspectiveTransform(np.float32([[[8,0],[8,8],[0,8],[0,0]]]),H)[0]
print(c.round())
json.dump([[float(x),float(y)] for x,y in c],open('foto/cantos.json','w'))
im=cv2.imread('foto/real.png')
for i in range(9):
    for a,b in (((i,0),(i,8)),((0,i),(8,i))):
        u=cv2.perspectiveTransform(np.float32([[a,b]]),H)[0]
        cv2.line(im,tuple(map(int,u[0])),tuple(map(int,u[1])),(0,255,0),1,cv2.LINE_AA)
cv2.imwrite('/tmp/grid.png',im)
