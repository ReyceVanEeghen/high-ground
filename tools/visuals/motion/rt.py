# recorded and authored motion -> the game's 22-bone table. Every bone: rotation away from the T pose, plus where the hips are
import sys,json,re,numpy as np
sys.path.insert(0,'/home/claude/work')
from glb import G,q2m
PV=np.array([[0,1.02,0],[0,1.0742,-.012],[0,1.1778,.0038],[0,1.3109,.0069],[0,1.5204,-.0415],[0,1.5999,-.0175],[.0314,1.4953,.0334],[.1919,1.4555,-.0654],[.4429,1.4554,-.073],[.6845,1.4555,-.0657],[-.0314,1.4953,.0334],[-.1919,1.4555,-.0654],[-.4429,1.4555,-.0729],[-.6845,1.4555,-.0657],[.0906,.9712,-.036],[.1077,.5425,-.0361],[.0906,.0865,-.0875],[.0905,.0152,.0547],[-.0906,.9712,-.036],[-.0932,.5425,-.0361],[-.0905,.0865,-.0875],[-.0905,.0151,.0547]])
PAR=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20]
NB=22
def rx(a,ax):
    c,s=np.cos(a),np.sin(a); return np.array({'X':[[1,0,0],[0,c,-s],[0,s,c]],'Y':[[c,0,s],[0,1,0],[-s,0,c]],'Z':[[c,-s,0],[s,c,0],[0,0,1]]}[ax])
def arc(a,b):
    a=a/np.linalg.norm(a);b=b/np.linalg.norm(b);c=np.cross(a,b);s=np.linalg.norm(c)
    if s<1e-7:return np.eye(3)
    k=c/s;K=np.array([[0,-k[2],k[1]],[k[2],0,-k[0]],[-k[1],k[0],0]]);an=np.arctan2(s,a@b);return np.eye(3)+np.sin(an)*K+(1-np.cos(an))*K@K
def orth(M):
    u,_,v=np.linalg.svd(M);return u@v
class Bvh:
    MAP=dict(zip(range(22),['Hips','LowerBack','Spine','Spine1','Neck1','Head','LeftShoulder','LeftArm','LeftForeArm','LeftHand','RightShoulder','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','LeftToeBase','RightUpLeg','RightLeg','RightFoot','RightToeBase']))
    def __init__(s,p):
        L=open(p).read().split('\n');s.n=[];s.par=[];s.off=[];s.ch=[];st=[];i=0
        while 'MOTION' not in L[i]:
            w=L[i].split()
            if w and w[0] in('ROOT','JOINT'):s.n.append(w[1]);s.par.append(st[-1] if st else -1);st.append(len(s.n)-1)
            elif w and w[0]=='End':s.n.append('_e%d'%i);s.par.append(st[-1]);st.append(len(s.n)-1);s.ch.append([]) if 0 else None;s.ch.append(None)
            elif w and w[0]=='OFFSET':s.off.append(np.array(list(map(float,w[1:]))))
            elif w and w[0]=='CHANNELS':s.ch.append(w[2:])
            elif w and w[0]=='}':st.pop()
            i+=1
        s.fps=1/float(L[i+2].split()[-1]);s.D=np.array([list(map(float,l.split())) for l in L[i+3:] if l.strip()]);s.ix={n:i for i,n in enumerate(s.n)}
    def pose(s,f):
        d=s.D[f];o=0;R=[];P=[]
        for i in range(len(s.n)):
            t=s.off[i].copy();r=np.eye(3)
            for c in s.ch[i] or []:
                v=d[o];o+=1
                if 'pos' in c:t['XYZ'.index(c[0])]=(0 if c[0]!='_' else 0)+v
                else:r=r@rx(np.radians(v),c[0])
            p=s.par[i]
            if p<0:R.append(r);P.append(t)
            else:R.append(R[p]@r);P.append(P[p]+R[p]@t)
        return R,P
    def rest(s):return s.pose(0)
class Glb:
    N=['pelvis','spine_01','spine_02','spine_03','neck_01','Head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r']
    MAP=dict(zip(range(22),N))
    def __init__(s,p,clip,fps=30):
        s.g=G(p);s.ix={n.get('name'):i for i,n in enumerate(s.g.j['nodes'])};s.ix.setdefault('Head',s.ix.get('head'));s.fps=fps;a=[a for a in s.g.j['animations'] if a['name']==clip][0];s.ch=[]
        for c in a['channels']:
            q=a['samplers'][c['sampler']];s.ch.append((c['target']['node'],c['target']['path'],s.g.acc(q['input'])[:,0].astype(float),s.g.acc(q['output']).astype(float)))
        s.T=max(c[2][-1] for c in s.ch);s.D=range(int(round(s.T*fps))+1)
    def pose(s,f):
        t=f/s.fps;ov={}
        for n,p,k,v in s.ch:
            if p=='rotation':
                j=min(max(np.searchsorted(k,t)-1,0),max(len(k)-2,0));q=v[0]
                if len(k)>1:
                    x=np.clip((t-k[j])/(k[j+1]-k[j]),0,1);q1=v[j+1]
                    if v[j]@q1<0:q1=-q1
                    q=v[j]*(1-x)+q1*x
                ov.setdefault(n,{})['rotation']=q/np.linalg.norm(q)
            else:ov.setdefault(n,{})[p]=np.array([np.interp(t,k,v[:,d]) for d in range(3)])
        M=s.g.globals(ov);R=[orth(M[i][:3,:3]) for i in range(len(M))];P=[M[i][:3,3] for i in range(len(M))];return R,P
def retarget(src,frames,rest=None):
    """list of (R[22], hip) per frame. rest: (R,P) of the source standing with arms out"""
    ix=[src.ix[src.MAP[b]] for b in range(22)];R0,P0=rest or src.rest();R0=[R0[i] for i in ix];P0=[P0[i] for i in ix]
    child={7:8,8:9,11:12,12:13,14:15,15:16,18:19,19:20}
    A=[np.eye(3)]*22
    for b,c in child.items():A[b]=arc(PV[c]-PV[b],P0[c]-P0[b])
    A[9]=A[8];A[13]=A[12]
    leg=lambda P,a,b,c:np.linalg.norm(P[a]-P[b])+np.linalg.norm(P[b]-P[c]);k=leg(PV,14,15,16)/leg(P0,14,15,16)
    out=[]
    for f in frames:
        R,P=src.pose(f);R=[R[ix[b]]@R0[b].T@A[b] for b in range(22)];
        m=(np.array(P[ix[14]])+np.array(P[ix[18]]))/2*k   # between the hip joints
        hip=m-R[0]@((PV[14]+PV[18])/2-PV[0]);out.append((R,hip))
    return out
def fk(R,hip):
    J=np.zeros((22,3));J[0]=hip
    for b in range(1,22):J[b]=J[PAR[b]]+R[PAR[b]]@(PV[b]-PV[PAR[b]])
    return J
PT=[(5,[0,1.80,.01]),(17,[.0905,.0,.13]),(21,[-.0905,.0,.13]),(16,[.0906,0,-.125]),(20,[-.0906,0,-.125]),(9,[.80,1.45,-.06]),(13,[-.80,1.45,-.06]),(3,[0,1.3,0]),(3,[0,1.3,0]),(3,[0,1.3,0])]
def pts(R,hip):
    J=fk(R,hip);return [[round(float(v),4) for v in p] for p in J]+[[round(float(v),4) for v in J[b]+R[b]@(np.array(p)-PV[b])] for b,p in PT]
def face(R):
    f=R[0]@np.array([0,0,1.]);return np.arctan2(f[0],f[2])
def ry(a):return rx(a,'Y')
def show(name,F,D,fps=24):D[name]=dict(fps=fps,x=[],F=[pts(*f) for f in F])
def straight(F,trav=True):
    """turn the whole take so that he goes (or looks) along +z and starts at the origin"""
    h0=F[0][1];d=F[-1][1]-h0;a=np.arctan2(d[0],d[2]) if trav and np.hypot(d[0],d[2])>.4 else face(F[0][0]);Q=ry(-a);return [([Q@r for r in R],Q@(h-[h0[0],0,h0[2]])) for R,h in F]
class M2m(Glb):
    def __init__(s,name,fps=30):
        p='/home/claude/work/build/clips/%s.glb'%name;g=G(p);super().__init__(p,g.j['animations'][0]['name'],fps)
def m2m(name,fps=30):
    s=M2m(name,fps);r=M2m('rest-pose');return retarget(s,s.D,r.pose(0)),s
