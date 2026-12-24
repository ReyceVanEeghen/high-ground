# How men carry a gun when nobody is shooting: musket on the shoulder, held across the chest, or butt on the ground. Legs and body come from the same CC0 clips, the arms are placed on the gun by us.
# Appends to visuals/art-eras.js and art-units.js; run again to replace its own clips.
import re,json,base64,sys
V='/home/claude/reycevaneeghen/high-ground/visuals/'
src=open('/home/claude/reycevaneeghen/high-ground/tools/visuals/units_era.py').read()
head=src[:src.index("def bodyset(")]; mid=src[src.index("# ---- clips ----"):src.index("# shared firearms")]; exec(compile(head,'head','exec')); exec(compile(mid,'mid','exec'))
fr_=[]; clips={}
FING=('index','middle','ring','pinky','thumb'); fin=lambda s:[RN[b] for b in RN if b.endswith('_'+s) and b.startswith(FING)]
LX=np.sign(REST[RN['hand_l']][0,3]); print('left is x',LX)
F0=smp('rifle-idle',12)[0]; W0=wmat(F0,'hands'); REL={s:np.linalg.inv(W0)@F0[RN['hand_'+s]] for s in 'lr'}; GRIP={s:{j:np.linalg.inv(F0[RN['hand_'+s]])@F0[j] for j in fin(s)} for s in 'lr'}
def rotab(a,b):
    a=a/np.linalg.norm(a); b=b/np.linalg.norm(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); R=np.eye(4); R[:3,:3]=np.eye(3)+K+K@K/(1+c+1e-9); return R
def about(p,R): return Tr(p)@R@Tr(-p)
def reach(M,s,T,pole,hand=None):
    """bend one arm so its hand comes to T, elbow toward pole; hand = full matrix, or None to follow the forearm"""
    u,l,h=RN['upperarm_'+s],RN['lowerarm_'+s],RN['hand_'+s]; S,E,H=M[u][:3,3],M[l][:3,3],M[h][:3,3]; a,b=np.linalg.norm(E-S),np.linalg.norm(H-E); d=T-S; L=min(np.linalg.norm(d),(a+b)*.995); d=d/np.linalg.norm(d); T=S+d*L
    x=(a*a-b*b+L*L)/(2*L); y=math.sqrt(max(0,a*a-x*x)); q=np.array(pole,float); q-=d*(q@d); q/=np.linalg.norm(q); E2=S+d*x+q*y; R1=about(S,rotab(E-S,E2-S)); O=dict(M); O[u]=R1@M[u]; l1=R1@M[l]; h1=R1@M[h]; R2=about(E2,rotab(h1[:3,3]-E2,T-E2)); O[l]=R2@l1; hm=R2@h1
    if hand is not None: hm=hand.copy()
    O[h]=hm
    for j,g in GRIP[s].items(): O[j]=hm@g
    return O
def norm(F): return [dict(M) if isinstance(M,dict) else {j:m for j,m in enumerate(M)} for M in F]
def out(key,F,W,fps):
    clips[key]=[len(fr_),len(F),fps]
    for M,w in zip(F,W): fr_.append(np.stack([M[RN[b]] for b in BONES[:-3]]+[w,w@Tr([0,0,-.15]),ZERO])@IB)
C3=RN['spine_03']; IR3=np.linalg.inv(REST[C3])
def chest(M,k=.6):
    D=M[C3]@IR3; R=D.copy(); U,_,Vt=np.linalg.svd(np.eye(3)*(1-k)+D[:3,:3]*k); R[:3,:3]=U@Vt; p=REST[C3][:3,3]; R[:3,3]=M[C3][:3,3]-R[:3,:3]@p; return R
def shoulder(key,base,fps,free):
    F=norm(smp(base,fps)); O=[];Ws=[]
    for M in F:
        X=chest(M); W=X@Tr([LX*.205,1.335,.125])@Rb((LX*-.045,1,-.15),(0,0,1)); T=(W@np.array([0,-.01,-.37,1]))[:3]; O.append(reach(M,'l',T,(LX*.5,-.6,-.7))); Ws.append(W)
    out(key,O,Ws,fps)
def port(key,base,fps):
    F=norm(smp(base,fps)); O=[];Ws=[]
    for M in F:
        X=chest(M); W=X@Tr([-LX*.150,1.13,.245])@Rb((LX*.66,.74,.10),(-LX*.2,.1,1)); O2=reach(M,'r',(W@REL['r'])[:3,3],(-LX*.75,-.6,-.35),W@REL['r']); Lh=W@REL['l']; O.append(reach(O2,'l',Lh[:3,3],(LX*.55,-.85,.0),Lh)); Ws.append(W)
    out(key,O,Ws,fps)
def order(key,base,fps,butt,hold):
    F=norm(smp(base,fps)); O=[];Ws=[]
    for M in F: W=Tr([-LX*.335,butt+.015,.16])@Rb((LX*.03,1,-.055),(0,0,1)); O.append(reach(M,'r',(W@np.array([0,-.02,hold,1]))[:3]+np.array([LX*.02,.03,-.03]),(-LX*.5,-.4,-.8))); Ws.append(W)
    out(key,O,Ws,fps)
shoulder('msh','walk',24,'r'); shoulder('ish','polearm-idle',10,'r'); port('mpt','rifle-walk',24); port('ipt','polearm-idle',10); order('iord','polearm-idle',10,.43,.53); order('iordw','polearm-idle',10,.36,.58)
A=np.stack(fr_)[:,:,:3,:].reshape(len(fr_),-1,4).astype(np.float16); print(clips,'bad',int(np.isnan(A).sum()))
def merge(f,keys):
    s=open(V+f).read(); i,j=s.index('{'),s.rindex(')'); d=json.loads(s[i:j]); an=d['anim']; nb=an['bones']; b0=an.get('carry',an['frames']); X=np.frombuffer(base64.b64decode(an['d']),np.float16).reshape(an['frames'],nb*3,4)[:b0]; c={k:v for k,v in an['clips'].items() if v[0]<b0}; q=[X]; n=b0
    for k in keys: a,m,fps=clips[k]; q.append(A[a:a+m,:nb*3]); c[k]=[n,m,fps]; n+=m
    an.update(d=base64.b64encode(np.concatenate(q).tobytes()).decode(),frames=n,clips=c,carry=b0); open(V+f,'w').write(s[:i]+json.dumps(d,separators=(',',':'))+s[j:]); print(f,n,len(s)/1e6)
merge('art-eras.js',['msh','ish','mpt','ipt','iord']); merge('art-units.js',['mpt','ipt','iordw'])
