import sys; sys.path.insert(0,'/tmp/man'); from mh import *
from scipy.optimize import minimize
V=shape(MALE); nz=lambda v:v/np.linalg.norm(v)
J=lambda n:joint(V,'l-'+n)
ids_all=sorted({i for f in G['body'] for i in f})
# bones of the hand: wrist, metacarpals folded into it, then five fingers
fj={f:[J(f'finger-{f}-{k}') for k in(1,2,3,4)] for f in range(1,6)}
wr=J('hand'); mid=nz(fj[3][0]-wr); side=nz(fj[2][0]-fj[5][0]); nrm=nz(np.cross(mid,side))   # side: towards the thumb
if nrm@(fj[1][2]-wr)<0: pn=nrm
else: pn=-nrm
side=nz(side-mid*(side@mid)); up=nz(np.cross(side,mid)); # game frame: x=mid, z=side, y=z cross x
R=np.stack([mid,up,side]); print('det',np.linalg.det(R),'thumb below?',(R@(fj[1][3]-wr)))
WR=np.array([.686,1.4515,-.066]); S=1.0
X=lambda p:(np.asarray(p)-wr)@R.T*S+WR
C=np.array([.7795,1.4235]); BR=.0185       # the barrel or shaft he holds: along z, through C
P=X(V); jt={f:X(np.array(fj[f])) for f in fj}; print('mcp',{f:jt[f][0].round(3) for f in jt})
# weights
names=['wrist','lowerarm02','lowerarm01']+[f'metacarpal{i}' for i in range(1,5)]+[f'finger{f}-{k}' for f in range(1,6) for k in(1,2,3)]
w=np.zeros((len(V),len(names)))
for i,n in enumerate(names):
    for v,x in W[n+'.L']: w[int(v),i]=x
rot=lambda a,t:(lambda K:np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K)(np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]))
dom=w.argmax(1)
def thick(f,k):
    b=names.index(f'finger{f}-{k}'); q=P[dom==b]; a,e=jt[f][k-1],jt[f][k]; d=nz(e-a); m=(q-a)-np.outer((q-a)@d,d); return np.percentile(np.linalg.norm(m,axis=1),40)
TH={(f,k):thick(f,k) for f in fj for k in(1,2,3)}
AX={}
for f in range(2,6):
    d=nz(jt[f][3]-jt[f][0]); d[1]=0; AX[f]=nz(np.cross(d,[0,-1.,0]))   # bends down
def fk(f,p):
    q=jt[f]; M=[];Rw=np.eye(3); base=q[0].copy(); pos=[base]
    if f>1: Ls=[rot(np.array([0,1.,0]),p[3])@rot(AX[f],p[0]),rot(AX[f],p[1]),rot(AX[f],p[2])]
    else:
        a2=nz(np.cross(q[3]-q[0],TN)); Ls=[rot(np.array([1.,0,0]),p[0])@rot(np.array([0,1.,0]),p[1])@rot(np.array([0,0,1.]),p[2]),rot(a2,p[3]),rot(a2,p[4])]
    out=[]; org=q[0]; 
    for k in range(3):
        Rw=Rw@Ls[k]; T=pos[-1]-Rw@q[k]; out.append((Rw,T)); pos.append(Rw@q[k+1]+T)
    return out,np.array(pos)
TN=np.array([.5,-.6,.62]); TN=nz(TN)
seg=lambda pos,k,t:pos[k]*(1-t)+pos[k+1]*t
POSE={}
for f in range(2,6):
    def cost(p):
        _,pos=fk(f,p); c=0
        for k in range(3):
            for t in(.35,.7,1.) if k<2 else(.3,.6,.85):
                q=seg(pos,k,t); r=np.hypot(q[0]-C[0],q[1]-C[1]); g=BR+TH[f,k+1]*.92; c+=(r-g)**2*(1 if r<g else .6)*1e4
        c+=((p[0]-1.05)**2+(p[1]-1.55)**2+(p[2]-.85)**2)*.05+p[3]**2*3; return c+sum(max(0,-x)*20+max(0,x-m)*20 for x,m in zip(p[:3],(1.4,1.75,1.15)))
    best=min((minimize(cost,x0,method='Nelder-Mead',options=dict(maxiter=4000,xatol=1e-4,fatol=1e-7)) for x0 in([1.,1.4,.8,0],[.7,1.7,.9,0],[1.3,1.2,.6,0])),key=lambda r:r.fun); POSE[f]=best.x; print(f,best.x.round(2),round(best.fun,3),fk(f,best.x)[1].round(3)[-1])
# the thumb comes round the near side and lies along the shaft, tip against the first finger
def ct(p):
    _,pos=fk(1,p); c=0
    for k,t in((0,.6),(0,1.),(1,.5),(1,1.),(2,.5),(2,.9)):
        q=seg(pos,k,t); r=np.hypot(q[0]-C[0],q[1]-C[1]); g=BR+TH[1,k+1]*.92; c+=(r-g)**2*(1.5 if r<g else .4)*1e4
    tip=pos[3]; c+=((tip-np.array([C[0]+.004,C[1]-.034,-.024]))**2).sum()*1.2e4; return c+(p[:3]**2).sum()*.25+sum(max(0,-x)*20+max(0,x-1.3)*9 for x in p[3:])
best=min((minimize(ct,x0,method='Nelder-Mead',options=dict(maxiter=9000,xatol=1e-4,fatol=1e-7)) for x0 in([0,0,0,.3,.4],[.4,0,-.3,.5,.6],[-.4,.2,.3,.3,.3],[.3,.4,.2,.6,.5])),key=lambda r:r.fun); POSE[1]=best.x; print('thumb',best.x.round(2),round(best.fun,3),fk(1,best.x)[1].round(3))
def posed():
    A=np.zeros((len(V),3,3)); T=np.zeros((len(V),3)); s=np.zeros(len(V))
    for i,n in enumerate(names):
        if n.startswith('finger'): f,k=int(n[6]),int(n[8]); Rw,t=fk(f,POSE[f])[0][k-1]
        else: Rw,t=np.eye(3),np.zeros(3)
        A+=w[:,i,None,None]*Rw; T+=w[:,i,None]*t; s+=w[:,i]
    o=P.copy(); m=s>.02; o[m]=(np.einsum('nij,nj->ni',A[m],P[m])+T[m]+(1-s[m,None])*P[m]) if False else (np.einsum('nij,nj->ni',A[m]/s[m,None,None],P[m])+T[m]/s[m,None]); return o,s
