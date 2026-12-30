# falls: a man of 20 jointed parts with muscles, thrown about by MuJoCo (Apache 2.0) on our side; only the pictures ship with the game.
# His muscles follow a pose with a strength that fails: first the legs, then the back, the arms last. The best of many tries is kept.
import json,sys,os,numpy as np,mujoco
from numba import njit
from rt import PV,PAR,orth,fk
NB=22
CH=[b for b in range(1,22) if b not in(17,21)]          # joints that move; the toes go with the foot
MASS={0:13,1:4,2:5,3:20,4:1.2,5:6,6:1.2,7:2.6,8:1.7,9:.7,10:1.2,11:2.6,12:1.7,13:.7,14:9.5,15:4.6,16:1.6,18:9.5,19:4.6,20:1.6}
def v(a):return ' '.join('%.4f'%x for x in a)
def geoms(b):
    P=PV[b];o=[]
    def cap(a,c,r):o.append('<geom type="capsule" fromto="%s %s" size="%.3f"/>'%(v(np.array(a)-P),v(np.array(c)-P),r))
    def box(c,s,extra=''):o.append('<geom type="box" pos="%s" size="%s" %s/>'%(v(np.array(c)-P),v(s),extra))
    if b==0:cap([-.075,.98,-.02],[.075,.98,-.02],.115)
    if b==1:cap([-.06,1.12,.0],[.06,1.12,.0],.105)
    if b==2:cap([-.06,1.22,.0],[.06,1.22,.0],.11)
    if b==3:
        cap([-.09,1.40,.005],[.09,1.40,.005],.115);box([0,1.33,-.13],[.12,.14,.05])
    if b==5:o.append('<geom type="sphere" pos="%s" size=".115"/>'%v(np.array([0,1.70,.012])-P))
    s=1 if b in(6,7,8,9,14,15,16) else -1
    if b in(7,11):cap(PV[b]+[s*.03,0,0],PV[b+1],.050)
    if b in(8,12):cap(PV[b],PV[b+1],.040)
    if b in(9,13):box([s*.755,1.45,-.06],[.075,.018,.042])
    if b in(14,18):cap(PV[b]-[0,.04,0],PV[b+1],.075)
    if b in(15,19):cap(PV[b],PV[b+1]+[0,.03,0],.055)
    if b in(16,20):box([s*.0905,.038,.0],[.045,.036,.135])
    return ''.join(o)
def body(b):
    p=PV[b]-(PV[PAR[b]] if b else 0)
    j='<freejoint/>' if b==0 else '<joint name="j%d" type="ball" damping="1"/>'%b
    m=MASS[b];r={3:(.32,.30,.24),0:(.16,.13,.14)}.get(b,(.06*m/2+.012,)*3)
    c=dict([(b,PV[b])]);mid={0:[0,.99,-.02],1:[0,1.12,0],2:[0,1.22,0],3:[0,1.37,-.03],5:[0,1.69,0]}.get(b)
    if mid is None:mid=(PV[b]+PV[b+1])/2 if b in(7,8,11,12,14,15,18,19) else PV[b]+[0,0,.03] if b in(16,20) else PV[b]+[.05 if b==9 else -.05 if b==13 else 0,0,0]
    if b in(7,8,11,12):i=(m*.0010+.002,m*.0075,m*.0075)
    elif b in(14,15,18,19):i=(m*.018,m*.0025,m*.018)
    elif b==5:i=(.03,.022,.03)
    elif b in(9,13):i=(.002,.002,.002)
    elif b in(16,20):i=(.008,.008,.003)
    elif b in(0,3):i=(m*.013,m*.012,m*.013)
    else:i=(m*.009,)*3
    ine='<inertial pos="%s" mass="%.3f" diaginertia="%s"/>'%(v(np.array(mid)-PV[b]),m,v(i))
    kids=''.join(body(k) for k in range(1,22) if PAR[k]==b and k not in(17,21))
    return '<body name="b%d" pos="%s">%s%s%s%s</body>'%(b,v(p),j,ine,geoms(b),kids)
EX=[(0,2),(0,3),(1,3),(1,14),(1,18),(2,14),(2,18),(3,5),(3,7),(3,11),(2,7),(2,11),(5,7),(5,11),(0,15),(0,19),(14,18),(3,14),(3,18),(7,9),(11,13),(4,3)]
XML='''<mujoco><option timestep="0.00125" gravity="0 -9.81 0" integrator="implicitfast" cone="elliptic" iterations="30"/><size memory="20M"/>
<default><geom friction="0.9 0.01 0.002" solref="0.012 1" solimp="0.9 0.95 0.002" condim="4"/></default>
<worldbody><geom name="floor" type="plane" size="40 40 1" quat="0.70710678 -0.70710678 0 0" friction="1.0 0.02 0.004"/>%s
<body name="gun"><freejoint/><inertial pos="0 0 .10" mass="3.8" diaginertia=".07 .07 .006"/><geom type="box" pos="0 -.005 .17" size=".018 .035 .40" friction=".6 .01 .001"/></body></worldbody>
<contact>%s</contact><equality><weld name="r" body1="b13" body2="gun" solref="0.01 1"/><connect name="l" body1="b9" body2="gun" anchor="0 0 0" solref="0.02 1"/></equality></mujoco>'''%(body(0),''.join('<exclude body1="b%d" body2="b%d"/>'%e for e in EX)+''.join('<exclude body1="b%d" body2="gun"/>'%b for b in(9,13,8,12)))
M=mujoco.MjModel.from_xml_string(XML);D=mujoco.MjData(M)
BID=[mujoco.mj_name2id(M,1,'b%d'%b) if b not in(17,21) else -1 for b in range(22)];GUN=mujoco.mj_name2id(M,1,'gun')
JQ=np.array([M.joint('j%d'%b).qposadr[0] for b in CH]);JV=np.array([M.joint('j%d'%b).dofadr[0] for b in CH]);GQ=M.jnt_qposadr[M.body_jntadr[GUN]];GV=M.jnt_dofadr[M.body_jntadr[GUN]]
# strength when he is well, and damping, joint by joint
KP=np.array([{1:260,2:260,3:240,4:40,5:30,6:120,10:120,7:45,11:45,8:30,12:30,9:8,13:8,14:320,18:320,15:260,19:260,16:110,20:110}[b] for b in CH],float)
KD=np.array([{1:9,2:9,3:9,4:1.4,5:1.1,6:4,10:4,7:1.6,11:1.6,8:.9,12:.9,9:.15,13:.15,14:8,18:8,15:4.5,19:4.5,16:1.6,20:1.6}[b] for b in CH],float)
CHA=np.array(CH);UP=np.array([1.0 if b in(7,8,14,15,11,12,18,19) else 0 for b in CH])
def m2q(R):
    q=np.zeros(4);mujoco.mju_mat2Quat(q,np.ascontiguousarray(R).reshape(9));return q
def loc(R):return np.array([m2q(R[PAR[b]].T@R[b]) for b in CH])
@njit(cache=True)
def qm(a,b):return np.array([a[0]*b[0]-a[1]*b[1]-a[2]*b[2]-a[3]*b[3],a[0]*b[1]+a[1]*b[0]+a[2]*b[3]-a[3]*b[2],a[0]*b[2]-a[1]*b[3]+a[2]*b[0]+a[3]*b[1],a[0]*b[3]+a[1]*b[2]-a[2]*b[1]+a[3]*b[0]])
@njit(cache=True)
def rv(q):
    w=q[0];x=q[1:]
    if w<0:w=-w;x=-x
    s=np.sqrt(x[0]**2+x[1]**2+x[2]**2)
    if s<1e-9:return x*2.
    return x/s*2*np.arctan2(s,w)
@njit(cache=True)
def rq(q,x):
    u=q[1:];t=2*np.cross(u,x);return x+q[0]*t+np.cross(u,t)
@njit(cache=True)
def ctrl(CHA,JQ,JV,qp,qf,T,K,ax,q0s,lim):
    """K: strength of each joint now. ax: the axis elbows and knees turn about, in the frame of the bone above; q0s: that joint when it is straight"""
    for i in range(len(CHA)):
        b=CHA[i];q=qp[JQ[i]:JQ[i]+4].copy();c=np.array([q[0],-q[1],-q[2],-q[3]])
        e=rv(qm(c,T[i]))*K[i]                       # child frame
        if b in(8,12,15,19):
            s=q0s[i];r=rv(qm(q,np.array([s[0],-s[1],-s[2],-s[3]])));a=ax[i];th=r[0]*a[0]+r[1]*a[1]+r[2]*a[2];pp=r-a*th;t=-pp*(90. if b in(15,19) else 45.)
            # an elbow or a knee has one way to go, and an end to it
            if th<.04:t=t+a*(.04-th)*160
            hi=2.25 if b in(15,19) else 2.3
            if th>hi:t=t+a*(hi-th)*160
            e=e+rq(c,t)
        elif b in(14,18,1,2,3,4,5,16,20,9,13,6,10):
            r=rv(q);t=np.zeros(3)
            for k in range(3):
                lo=lim[i,k,0];h=lim[i,k,1]
                if r[k]<lo:t[k]=(lo-r[k])*lim[i,k,2]
                elif r[k]>h:t[k]=(h-r[k])*lim[i,k,2]
            e=e+rq(c,t)
        else:                                       # the shoulder: not behind his back, not through his chest
            s=1. if b==7 else -1.;d=rq(q,np.array([s,0.,0.]));t=np.zeros(3)
            if d[2]<-.55:t=t+np.cross(d,np.array([0.,0.,1.]))*(-.55-d[2])*170
            if d[0]*s<-.45:t=t+np.cross(d,np.array([s,0.,0.]))*(-.45-d[0]*s)*170
            if d[1]>.80:t=t+np.cross(d,np.array([0.,-1.,0.]))*(d[1]-.80)*120
            e=e+rq(c,t)
        qf[JV[i]:JV[i]+3]=e
LIM=np.zeros((len(CH),3,3))
for i,b in enumerate(CH):
    s=1 if b in(14,16,9,6) else -1
    side=lambda lo,hi:(lo,hi) if s>0 else (-hi,-lo)
    if b in(14,18):L=[(-2.15,.40),side(-.45,.70),side(-.30,.80)];k=180
    elif b in(1,2,3):L=[(-.22,.42),(-.28,.28),(-.24,.24)];k=300
    elif b in(4,5):L=[(-.42,.42),(-.5,.5),(-.32,.32)];k=60
    elif b in(16,20):L=[(-.40,.75),(-.25,.25),(-.30,.30)];k=60
    elif b in(9,13):L=[(-.5,.5),(-.45,.45),(-1.0,1.0)];k=8
    else:L=[(-.12,.12),(-.3,.3),(-.12,.30) if b==6 else(-.30,.12)];k=200
    for q in range(3):LIM[i,q]=(*L[q],k)
def pose_of(row):
    A=np.array(row,float).reshape(-1,3,4);R=[orth(A[b][:,:3]) for b in range(22)];return R,A[0][:,:3]@PV[0]+A[0][:,3],A[22]
def straight0(R):
    """elbow and knee: which way they turn, and how the lower bone sits when the joint is straight"""
    ax=np.zeros((len(CH),3));q0=np.tile([1.,0,0,0],(len(CH),1))
    for i,b in enumerate(CH):
        if b in(8,12,15,19):
            r=R[PAR[b]].T@R[b];u=PV[b]-PV[b-1];u/=np.linalg.norm(u);d=PV[b+1]-PV[b];d/=np.linalg.norm(d);d=r@d
            if b in(15,19):a=np.array([1.,0,0])
            else:
                a=np.cross(u,d);n=np.linalg.norm(a);a=a/n if n>.12 else np.array([0,-1. if b==8 else 1.,0])
            th=np.arctan2(np.cross(u,d)@a,u@d);K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]);Q=np.eye(3)-np.sin(th)*K+(1-np.cos(th))*K@K;ax[i]=a;q0[i]=m2q(Q@r)
    return ax,q0
GRP={**{b:'back' for b in(1,2,3)},**{b:'neck' for b in(4,5)},**{b:'legs' for b in(14,15,16,18,19,20)},**{b:'arms' for b in(6,7,8,9,10,11,12,13)}}
def fall(pre,o,rng,fps=24,tmax=2.9):
    tmax=o.get('tmax',tmax)
    """pre: list of rows (the last but one and the last give his speed), at pfps. o: what happens to him"""
    mujoco.mj_resetData(M,D);dtp=1/o.get('pfps',24);R0,h0,_=pose_of(pre[-2]);R,h,W=pose_of(pre[-1]);j=lambda s:1+rng.normal()*s*o.get('jit',1)
    D.qpos[:3]=h;D.qpos[3:7]=m2q(R[0]);L=loc(R);
    for i in range(len(CH)):D.qpos[JQ[i]:JQ[i]+4]=L[i]
    WR=orth(W[:,:3]);armed=np.abs(W[:,0]).sum()>.2
    D.qpos[GQ:GQ+3]=W[:,3];D.qpos[GQ+3:GQ+7]=m2q(WR)
    # how fast he is going already
    D.qvel[:3]=(h-h0)/dtp+np.array(o.get('v0',[0,0,0]));w=lambda A,B:rv(m2q(A.T@B))/dtp
    D.qvel[3:6]=w(R0[0],R[0])+np.array(o.get('w0',[0,0,0]))*j(.15);L0=loc(R0)
    for i in range(len(CH)):D.qvel[JV[i]:JV[i]+3]=rv(qm(np.array([L0[i][0],*-L0[i][1:]]),L[i]))/dtp
    mujoco.mj_forward(M,D)
    gx=D.xpos[GUN].copy();vel=np.zeros(6);mujoco.mj_objectVelocity(M,D,1,BID[13],vel,0);D.qvel[GV:GV+3]=vel[3:]+np.cross(vel[:3],gx-D.xpos[BID[13]]);D.qvel[GV+3:GV+6]=WR.T@vel[:3]
    # the gun is held as it is held now
    r13=D.xmat[BID[13]].reshape(3,3);e=M.equality('r').id;M.eq_data[e][:]=0;M.eq_data[e][3:6]=r13.T@(gx-D.xpos[BID[13]]);M.eq_data[e][6:10]=m2q(r13.T@WR);M.eq_data[e][10]=1
    e2=M.equality('l').id;pl=W[:,:3]@np.array([0,.026,.180])+W[:,3];r9=D.xmat[BID[9]].reshape(3,3);M.eq_data[e2][:]=0;M.eq_data[e2][:3]=r9.T@(pl-D.xpos[BID[9]]);M.eq_data[e2][3:6]=WR.T@(pl-gx)
    D.eq_active[e]=armed;D.eq_active[e2]=armed and o.get('two',1)
    ax,q0=straight0(R);T=L.copy();dr=o.get('drop',.55)*j(.25);dl=o.get('left',.12)*j(.3)
    def tone(g,t):
        k=o['tone'][g];ts=[p[0]*tj[g] for p in k];return np.interp(t,ts,[p[1] for p in k])
    tj={g:j(.15) for g in('legs','back','neck','arms')}
    imp=[(a,b,np.array(f)*j(.2)+rng.normal(size=3)*np.linalg.norm(f)*.10,np.array(p,float)) for a,b,f,p in o['imp']]  # when, bone, N s, where on the resting body
    tg=[]                                            # poses he tries for
    for t,rel in o.get('want',[]):
        q=T.copy() if not tg else tg[-1][1].copy()
        if rel=='start':tg.append((t,T.copy()));continue
        for b,x in rel.items():
            x=np.array(x,float)+rng.normal(size=3)*.10*o.get('jit',1);i=CH.index(b)
            if b in(15,19,8,12):q[i]=qm(aq(ax[i]*x[0]),q0[i])
            elif b in(7,11):q[i]=aim_arm(b,x)
            else:q[i]=aq(x)
        tg.append((t*j(.12),q))
    sub=int(round(1/fps/M.opt.timestep));out=[];land=0;still=0;kpn=np.array([KP[i] for i in range(len(CH))]);gi=[GRP[b] for b in CH];worst=0
    for f in range(int(tmax*fps)):
        RR=[D.xmat[BID[b]].reshape(3,3).copy() if BID[b]>=0 else None for b in range(22)];RR[17]=RR[16];RR[21]=RR[20];gw=np.concatenate([D.xmat[GUN].reshape(3,3),D.xpos[GUN].reshape(3,1)],1).copy();out.append((RR,D.qpos[:3].copy(),gw))
        t0=f/fps
        if not land and D.xpos[BID[0]][1]<.36:land=t0
        sp=np.abs(D.cvel[1:-1,3:]).max();still=still+1 if t0>max(.7,o.get('tmin',0)) and D.xpos[BID[0]][1]<.3 and np.sqrt((D.qvel[:6]**2).sum())<.22 and np.abs(D.qvel[6:GV]).max()<1.3 else 0
        if still>4:break
        if D.eq_active[e] and t0>dr:D.eq_active[e]=0
        if D.eq_active[e2] and t0>dl:D.eq_active[e2]=0
        for s in range(sub):
            t=t0+s*M.opt.timestep
            if s%4==0:
                tn={g:tone(g,t) for g in tj};K=np.array([kpn[i]*tn[gi[i]]*(2.6 if 'bal' in o and t<o.get('balT',99) and gi[i]!='legs' else 1) for i in range(len(CH))]);M.dof_damping[6:GV]=np.repeat(KD*(1.7 if 'bal' in o else 1)*np.array([.45+.75*min(1,tn[g]) if land==0 else 1.5 for g in gi]),3)
                Tn=T.copy();pv=T;tp=0
                for tt,q in tg:
                    u=np.clip((t-tp)/max(tt-tp,.01),0,1);u=u*u*(3-2*u)
                    Tn=np.array([sl(a,b,u) for a,b in zip(pv,q)])
                    if u<1:break
                    pv=q;tp=tt
            D.xfrc_applied[:]=0
            bal='bal' in o and t<o.get('balT',99)
            if bal:                               # what his own feet do for him: he keeps his balance, or gets it back
                kb,ku,kv,sway=o['bal'];B0=BID[0];c=np.array(h)+np.array([np.interp(t,[p[0] for p in sway],[p[1][i] for p in sway]) for i in range(3)]);e0=c-D.qpos[:3];D.xfrc_applied[B0][:3]+=np.array([kb,kv,kb])*e0-np.array([2*np.sqrt(kb*80)*.7,2*np.sqrt(kv*80)*.7,2*np.sqrt(kb*80)*.7])*D.qvel[:3]
                D.xfrc_applied[B0][3:]+=ku*rv(m2q(R[0]@D.xmat[B0].reshape(3,3).T))-.12*ku*(D.xmat[B0].reshape(3,3)@D.qvel[3:6])
            for a,b,F,p in imp:
                if a<=t<a+.05:
                    B=BID[b];r=D.xmat[B].reshape(3,3)@(p-PV[b])-(D.xipos[B]-D.xpos[B]);D.xfrc_applied[B][:3]+=F/.05;D.xfrc_applied[B][3:]+=np.cross(r,F/.05)
            D.qfrc_applied[:]=0;ctrl(CHA,JQ,JV,D.qpos,D.qfrc_applied,Tn,K,ax,q0,LIM)
            if bal:D.qfrc_applied[6:GV]+=D.qfrc_bias[6:GV]*.92   # a man who stands carries his own weight
            mujoco.mj_step(M,D)
        if not np.isfinite(D.qpos).all() or np.abs(D.qvel).max()>90:return None
    return dict(F=out,land=land or t0,t=t0)
def aq(x):
    a=np.linalg.norm(x);return np.array([np.cos(a/2),*(np.sin(a/2)*x/a)]) if a>1e-9 else np.array([1.,0,0,0])
def sl(a,b,u):
    d=a@b;b=-b if d<0 else b;q=a+(b-a)*u;return q/np.linalg.norm(q)
def aim_arm(b,x):
    """the upper arm points along x (seen from the chest: +x his left, +y up, +z forward), elbow hanging down or out"""
    from rt import arc
    s=1. if b==7 else -1.;return m2q(arc(np.array([s,0,0]),x))
