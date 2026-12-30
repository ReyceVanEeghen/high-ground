# the recorded men: Carnegie Mellon motion capture database (mocap.cs.cmu.edu), made into loops on the spot
from rt import *
import cyc
def loop(c,lo,hi,start='walk'):
    s=Bvh('bvh/%s.bvh'%c);st=4;F=retarget(s,range(2,min(len(s.D),3000),st));fps=s.fps/st
    # same search as cyc.py, then the travel is taken out and the seam mixed
    J=np.array([fk(R,h) for R,h in F]);H=J[:,0];yaw=np.unwrap([face(R) for R,h in F])
    Q=np.array([(ry(-y)@(j-np.array([h[0],0,h[2]])).T).T for j,h,y in zip(J,H,yaw)]).reshape(len(F),-1);V=np.gradient(Q,axis=0);W=6;best=None
    for L in range(int(lo*fps),int(hi*fps)):
        if len(F)-L<3:break
        d=H[L:]-H[:-L];sp=np.hypot(d[:,0],d[:,2])/(L/fps);e=np.linalg.norm(Q[L:]-Q[:-L],axis=1)/4.7+np.linalg.norm(V[L:]-V[:-L],axis=1)/2+abs(yaw[L:]-yaw[:-L])*.4+(sp<.4)*9;e[:W]+=9;i=int(e.argmin())
        if best is None or e[i]<best[0]:best=(e[i],i,L)
    e,a,L=best;d=(H[a+L]-H[a])/L;ang=np.arctan2(d[0],d[2]);B=ry(-ang);G=[]
    P=lambda i:([B@r for r in F[i][0]],B@(F[i][1]-H[a]*[1,0,1]-d*(i-a)*[1,0,1]))
    for t in range(L):
        R,h=P(a+t);k=t-(L-W)
        if k>=0:
            w=(k+1)/(W+1);w=w*w*(3-2*w);R1,h1=P(a+t-L);R=[orth(x*(1-w)+y*w) for x,y in zip(R,R1)];h=h*(1-w)+h1*w
        G.append((R,h))
    # the mean place of the hips is over the origin sideways
    mx=np.mean([h[0] for R,h in G]);G=[(R,h-np.array([mx,0,0])) for R,h in G];mz=np.mean([h[2] for R,h in G]);G=[(R,h-np.array([0,0,mz])) for R,h in G]
    heel=lambda R,h:(fk(R,h)[16]+R[16]@(np.array([.0906,0,-.125])-PV[16]))
    z=[heel(R,h) for R,h in G];y=np.array([v[1] for v in z]);zz=np.array([v[2] for v in z])
    k=int(np.argmax(zz)) # the left heel furthest forward, then down
    n=len(G);j=k
    for q in range(n//3):
        if y[(k+q)%n]<y.min()+.045:j=(k+q)%n;break
    G=G[j:]+G[:j];print(c,'loop',n,'at',fps,'stride %.3f'%(np.hypot(d[0],d[2])*n),'err %.3f'%e)
    return G,float(np.hypot(d[0],d[2])*n)
def flat(F):return [[float('%.5f'%v) for b in range(22) for i in range(3) for v in (*R[b][i],float((fk(R,h)[b]-R[b]@PV[b])[i]))] for R,h in F]
if __name__=='__main__':
    o={}
    for k,(c,lo,hi) in dict(walk=('35_01',.85,1.4),run=('35_18',.55,.9),stalk=('136_13',.9,1.7),low=('136_09',.9,1.7),sneak=('139_29',.9,1.7),limp=('139_22',.9,1.7),limp2=('139_20',.9,1.7),run2=('16_45',.55,.9),walk2=('07_01',.85,1.4)).items():
        G,L=loop(c,lo,hi);o[k]=dict(L=L,F=flat(G))
    json.dump(o,open('rec.json','w'))
