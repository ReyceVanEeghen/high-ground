# find the cleanest cycle in every take: speed, stride length, how well its ends meet
from rt import *
import warnings;warnings.filterwarnings('ignore')
def cycle(c,lo,hi,out=1):
    s=Bvh('bvh/%s.bvh'%c);n=len(s.D);st=4;F=retarget(s,range(2,min(n,3000),st));fps=s.fps/st
    J=np.array([fk(R,h) for R,h in F]);H=J[:,0];yaw=np.unwrap([face(R) for R,h in F])
    Q=np.array([(ry(-y)@(j-np.array([h[0],0,h[2]])).T).T for j,h,y in zip(J,H,yaw)]).reshape(len(F),-1);V=np.gradient(Q,axis=0)
    best=None;D=np.arange(len(F))
    for L in range(int(lo*fps),int(hi*fps)):
        if len(F)-L<3:break
        d=H[L:]-H[:-L];dist=np.hypot(d[:,0],d[:,2]);sp=dist/(L/fps)
        e=np.linalg.norm(Q[L:]-Q[:-L],axis=1)/4.7+np.linalg.norm(V[L:]-V[:-L],axis=1)/2+abs(yaw[L:]-yaw[:-L])*.4+(sp<.4)*9
        i=int(e.argmin())
        if best is None or e[i]<best[0]:best=(e[i],i,L,dist[i],sp[i])
    if best is None:
        print(c,'none');return
    e,a,L,dist,sp=best;hy=H[a:a+L,1]
    if out:print(c,'err %.3f start %d len %d (%.2fs) stride %.2f speed %.2f hip %.2f..%.2f'%(e,a,L,L/fps,dist,sp,hy.min(),hy.max()),flush=True)
    return F[a:a+L+1],fps
if __name__=='__main__':
    for g,lo,hi in(('07_01 07_02 07_03 08_01 35_01 35_02 104_02',.85,1.4),('35_17 35_18 35_19 16_35 16_45 09_01 09_05 02_03 104_04',.55,.9),('136_09 136_10 136_13 77_14 77_30 139_29 139_32',.8,2.2),('139_19 139_20 139_22 139_23 139_24 77_19 91_16 105_16',.8,2.0)):
        for c in g.split():
            try:cycle(c,lo,hi)
            except Exception as x:print(c,x)
        print()
