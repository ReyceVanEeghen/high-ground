# strip.py in.json out.png clip[,clip] : side and front, 8 phases
import json,sys
from PIL import Image,ImageDraw
D=json.load(open(sys.argv[1]));cl=sys.argv[3].split(',');N=int(sys.argv[4]) if len(sys.argv)>4 else 8;W,Hh=150,(int(sys.argv[5]) if len(sys.argv)>5 else 230);S=105
im=Image.new('RGB',(W*N,Hh*2*len(cl)),(238,236,230));dr=ImageDraw.Draw(im)
L=[(0,1),(1,2),(2,3),(3,4),(4,5),(5,22)];LA=[(3,6),(6,7),(7,8),(8,9),(9,27)];RA=[(3,10),(10,11),(11,12),(12,13),(13,28)];LL=[(0,14),(14,15),(15,16),(16,25),(16,17),(25,17),(17,23)];RL=[(0,18),(18,19),(19,20),(20,26),(20,21),(26,21),(21,24)]
for r,c in enumerate(cl):
  F=D[c]['F'];n=len(F)
  for k in range(N):
    P=F[min(n-1,int(k*n/N))]
    for v in range(2):
      ox=W*k+W/2;oy=Hh*(2*r+v)+Hh-22
      pj=(lambda p:(ox+p[2]*S,oy-p[1]*S)) if v==0 else (lambda p:(ox+p[0]*S,oy-p[1]*S))
      dr.line([(W*k+4,oy),(W*k+W-4,oy)],fill=(150,140,120))
      for seg,col,w in((RL,(190,70,50),6),(RA,(210,110,70),5),(L,(60,60,60),9),(LL,(40,90,160),6),(LA,(70,140,200),5)):
        for a,b in seg:dr.line([pj(P[a]),pj(P[b])],fill=col,width=w)
      h=pj(P[22]);q=pj(P[5]);cx,cy=(h[0]+q[0])/2,(h[1]+q[1])/2;dr.ellipse([cx-11,cy-13,cx+11,cy+13],outline=(30,30,30),width=3)
      dr.line([pj(P[29]),pj(P[30])],fill=(0,0,0),width=3)
  dr.text((4,Hh*2*r+3),f"{c} {n}f @{D[c]['fps']}",fill=(0,0,0))
im.save(sys.argv[2])
