# The hands seen in first person. Shape, joints and weights: MakeHuman base mesh (makehumancommunity, CC0). Smoothed once, shaded, put in the game's own hand frame:
#   fingers up (+y), palm towards -x, thumb side +z, wrist near (.013,-.086,0) -> visuals/art-hand.js      python3 hands.py <mpfb2 folder> [write]
import json,sys,numpy as np,base64
S=sys.argv[1]+'/src/mpfb/data/'; OUT='/home/claude/reycevaneeghen/high-ground/visuals/art-hand.js'
V=[];F=[];grp='';UV=[];FU=[]
for l in open(S+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='v': V.append([float(x) for x in p[1:4]])
    elif p[0]=='g': grp=p[1]
    elif p[0]=='f' and grp=='body': F.append([int(x.split('/')[0])-1 for x in p[1:]])
V=np.array(V)*.1
W=json.load(open(S+'rigs/standard/weights.default.json'))['weights']; R=json.load(open(S+'rigs/standard/rig.default.json')); R=R.get('bones',R)
CUBE={}
cur=None
for l in open(S+'3dobjs/base.obj'):
    p=l.split()
    if not p: continue
    if p[0]=='g': cur=p[1]
    elif p[0]=='f' and cur and cur.startswith('joint-'): CUBE.setdefault(cur,set()).update(int(x.split('/')[0])-1 for x in p[1:])
J=lambda b,e='head':V[sorted(CUBE[R[b][e]['cube_name']])].mean(0)
sd='.R'
BN=['wrist']+['metacarpal%d'%i for i in range(1,5)]+['finger%d-%d'%(f,k) for f in range(1,6) for k in range(1,4)]
print('wrist',J('wrist'+sd),[ (b,np.round(J(b+sd),3).tolist()) for b in BN[:9]])
w=np.zeros((len(V),len(BN)+1))
for i,b in enumerate(BN):
    for v,x in W[b+sd]: w[int(v),i]=x
for b in('lowerarm01','lowerarm02'):
    for v,x in W[b+sd]: w[int(v),-1]+=x
# which faces: those that move with the hand, and a short cuff of forearm
hand=w[:,:-1].sum(1); wr=J('wrist'+sd); elb=J('lowerarm01'+sd); ax=(elb-wr)/np.linalg.norm(elb-wr)
keep=(hand>.02)|((w[:,-1]>.3)&((V-wr)@ax<.045))
keep&=(V-wr)@ax<.05
Fq=[f for f in F if all(keep[i] for i in f)]
ids=sorted({i for f in Fq for i in f}); mp={v:i for i,v in enumerate(ids)}; P=V[ids]; w=w[ids]; Fq=[[mp[i] for i in f] for f in Fq]
print('base verts',len(P),'quads',len(Fq))
w[:,0]+=w[:,-1]; w=w[:,:-1]; w/=w.sum(1,keepdims=True)
def cc(P,A,F):
    """one step of Catmull-Clark; A: anything else carried by the points"""
    n=len(P); X=np.hstack([P,A]); fp=np.array([X[f].mean(0) for f in F]); E={}
    for fi,f in enumerate(F):
        for a,b in zip(f,f[1:]+f[:1]): E.setdefault((min(a,b),max(a,b)),[]).append(fi)
    ek=list(E); ei={e:i for i,e in enumerate(ek)}; ep=np.array([(X[a]+X[b]+fp[E[(a,b)]].sum(0))/4 if len(E[(a,b)])==2 else (X[a]+X[b])/2 for a,b in ek])
    vf=[[] for _ in range(n)]; ve=[[] for _ in range(n)]
    for fi,f in enumerate(F):
        for a in f: vf[a].append(fi)
    for i,(a,b) in enumerate(ek): ve[a].append(i); ve[b].append(i)
    Y=X.copy()
    for v in range(n):
        bd=[e for e in ve[v] if len(E[ek[e]])==1]
        if bd: Y[v]=X[v]*.5+sum((X[ek[e][0]]+X[ek[e][1]])/2 for e in bd)/len(bd)*.5
        else: k=len(vf[v]); Y[v]=(fp[vf[v]].mean(0)+2*np.mean([(X[ek[e][0]]+X[ek[e][1]])/2 for e in ve[v]],0)+(k-3)*X[v])/k
    G=[]
    for fi,f in enumerate(F):
        m=len(f)
        for i in range(m): a,b,c=f[i-1],f[i],f[(i+1)%m]; G.append([b,n+ei[(min(b,c),max(b,c))],n+len(ek)+fi,n+ei[(min(a,b),max(a,b))]])
    Z=np.vstack([Y,ep,fp]); return Z[:,:3],Z[:,3:],G
JP=np.array([J(b+sd) for b in BN]); TIP=np.array([J('finger%d-3'%f+sd,'tail') for f in range(1,6)])
P,w,Fq=cc(P,w,Fq); print('smoothed',len(P),len(Fq))
# --- the game's frame: up = wrist to middle knuckle, palm normal, thumb side
kn=lambda f:JP[BN.index('finger%d-1'%f)]
up=kn(3)-JP[0]; up/=np.linalg.norm(up); side=kn(2)-kn(5); side-=up*(side@up); side/=np.linalg.norm(side); pn=np.cross(side,up)  # for a right hand: up x palm = thumb side  =>  palm = side x up
B=np.stack([-pn,up,side])   # rows: new x (back of the hand), y, z
if np.linalg.det(B)<0: print('mirrored!')
sc=.0985/np.linalg.norm(kn(3)-JP[0]); print('scale',sc,'hand length',np.linalg.norm(TIP[2]-JP[0])*sc)
T=lambda X:(X-JP[0])@B.T*sc
P=T(P); JP=T(JP); TIP=T(TIP)
np.savez('/tmp/hand/h.npz',P=P,w=w,F=np.array(Fq),J=JP,TIP=TIP); print('joints'); print(np.round(np.c_[JP],4)); print('tips',np.round(TIP,4))
