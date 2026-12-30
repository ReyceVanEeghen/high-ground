# look.py out.png c[:t0:t1] ... : a take as stick men, side and front, N moments, with their times
from rt import *
from PIL import Image,ImageDraw
import os
N=int(os.environ.get('N','14'));W=105;Hh=150;S=68
L=[((0,1),(1,2),(2,3),(3,4),(4,5),(5,22)),((3,6),(6,7),(7,8),(8,9),(9,27)),((3,10),(10,11),(11,12),(12,13),(13,28)),((14,15),(15,16),(16,23)),((18,19),(19,20),(20,24))];C=[(50,50,50),(60,130,210),(220,120,60),(30,80,160),(180,50,40)]
if __name__=='__main__':
    T=sys.argv[2:];im=Image.new('RGB',(W*N,Hh*2*len(T)),(236,236,232));d=ImageDraw.Draw(im)
    for r,a in enumerate(T):
        q=a.split(':');c=q[0]
        if '_' in c:s=Bvh('bvh/%s.bvh'%c);rest=None;o=1
        else:s=M2m(c);rest=M2m('rest-pose').pose(0);o=0
        t0=float(q[1]) if len(q)>1 else 0;t1=float(q[2]) if len(q)>2 else len(s.D)/s.fps
        f=[min(len(s.D)-1,o+int((t0+(t1-t0)*k/(N-1))*s.fps)) for k in range(N)];F=retarget(s,f,rest);y0=face(F[0][0][0:1]);Q=ry(-y0)
        for k,(R,h) in enumerate(F):
            P=np.array(pts([Q@x for x in R],Q@h));P[:,[0,2]]-=P[0,[0,2]]
            for v in(0,1):
                ox=W*k+W/2;oy=Hh*(2*r+v)+Hh-14;d.line([(W*k,oy),(W*k+W,oy)],fill=(170,160,140))
                pj=lambda p:(ox+(p[2] if v==0 else p[0])*S,oy-p[1]*S)
                for g,col in zip(L,C):
                    for i,j in g:d.line([pj(P[i]),pj(P[j])],fill=col,width=3)
            d.text((W*k+3,Hh*2*r+12),'%.2f'%(f[k]/s.fps),fill=(120,120,120))
        d.text((3,Hh*2*r+1),'%s  %.1fs %.0f fps  moved %.2f'%(a,len(s.D)/s.fps,s.fps,np.hypot(*(F[-1][1]-F[0][1])[[0,2]])),fill=(0,0,0))
    im.save(sys.argv[1])
