# the anatomical body set on the game's own skeleton, arms out, with weights for the game's bones; and the game's poses
import sys; sys.path.insert(0,'/tmp/man'); from mh import *; import base64
REST={k:np.array(v) for k,v in json.load(open('/tmp/man/rest.json')).items()}; JG=lambda n:REST[n][:3,3]
BONES=['pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r','weapon']; BI={b:i for i,b in enumerate(BONES)}
nz=lambda v:v/np.linalg.norm(v)
def between(a,b):
    a,b=nz(a),nz(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def fitted(d):
    V=shape(d); G3={}
    def seg(a,b,A,B,w=1.):
        a,b,A,B=map(np.asarray,(a,b,A,B)); R=between(b-a,B-A); k=np.linalg.norm(B-A)/np.linalg.norm(b-a); u=nz(B-A); S=np.eye(3)*w+(k-w)*np.outer(u,u); M=S@R; return M,A-M@a
    J=lambda n:joint(V,n); T={}
    for s,g,m in(('l','l',1),('r','r',-1)):
        T['ua'+g]=seg(J(s+'-shoulder'),J(s+'-elbow'),JG('upperarm_'+g),JG('lowerarm_'+g)); T['la'+g]=seg(J(s+'-elbow'),J(s+'-hand'),JG('lowerarm_'+g),JG('hand_'+g)); M,_=T['la'+g]; T['ha'+g]=(M,JG('hand_'+g)-M@J(s+'-hand'))
        T['th'+g]=seg(J(s+'-upper-leg'),J(s+'-knee'),JG('thigh_'+g),JG('calf_'+g)); T['ca'+g]=seg(J(s+'-knee'),J(s+'-ankle'),JG('calf_'+g),JG('foot_'+g)); T['fo'+g]=(np.eye(3),JG('foot_'+g)-J(s+'-ankle'))
    yh=J('l-upper-leg')[1]; ys=J('l-shoulder')[1]; k=(JG('upperarm_l')[1]-JG('thigh_l')[1])/(ys-yh)
    W3={}
    def grp(n):
        s='l' if n.endswith('.L') else 'r' if n.endswith('.R') else ''; b=n.split('.')[0]
        if b.startswith('upperarm'): return 'ua'+s
        if b.startswith('lowerarm'): return 'la'+s
        if b=='wrist' or b.startswith(('metacarpal','finger')): return 'ha'+s
        if b.startswith('upperleg'): return 'th'+s
        if b.startswith('lowerleg'): return 'ca'+s
        if b.startswith(('foot','toe')): return 'fo'+s
        return 'to'
    gs=['to']+list(T); w=np.zeros((len(V),len(gs)))
    for n,L in W.items():
        i=gs.index(grp(n))
        for v,x in L: w[int(v),i]+=x
    w/=np.maximum(w.sum(1,keepdims=True),1e-9); P=np.zeros_like(V)
    dz=np.interp(V[:,1],[yh,ys-.05,ys,.70,.75],[-.032,-.075,-.086,-.062,-.066]); To=np.c_[V[:,0]*np.interp(V[:,1],[yh-.1,yh,yh+.15],[.86,.90,1.]),np.where(V[:,1]<ys,JG('thigh_l')[1]+(V[:,1]-yh)*k,V[:,1]-ys+JG('upperarm_l')[1]),V[:,2]+dz]; P+=w[:,:1]*To
    for g,(M,t) in T.items(): i=gs.index(g); P+=w[:,i:i+1]*(V@M.T+t)
    # weights for the game's bones
    B=np.zeros((len(V),len(BONES))); sp=1-np.zeros(len(V))
    mp={'ua':'upperarm_','la':'lowerarm_','ha':'hand_','th':'thigh_','ca':'calf_','fo':'foot_'}
    for g in T: B[:,BI[mp[g[:2]]+g[2]]]+=w[:,gs.index(g)]
    cl=np.zeros((len(V),2)); hd=np.zeros(len(V)); nk=np.zeros(len(V))
    for n,L in W.items():
        if grp(n)!='to': continue
        t=cl[:,0] if n.startswith(('clavicle.L','shoulder01.L')) else cl[:,1] if n.startswith(('clavicle.R','shoulder01.R')) else nk if n.startswith('neck') else hd if n.startswith(('head','jaw','eye','levator','oculi','orbic','oris','riso','special','tempor','tongue')) else None
        if t is None: continue
        for v,x in L: t[int(v)]+=x
    B[:,BI['clavicle_l']]=cl[:,0]*.75; B[:,BI['clavicle_r']]=cl[:,1]*.75; B[:,BI['head']]=hd; B[:,BI['neck_01']]=nk
    rest=np.clip(1-B.sum(1),0,1); ks=[(JG(n)[1],BI[n]) for n in('pelvis','spine_01','spine_02','spine_03')]; ys_=[.96,1.09,1.20,1.34]
    for i,b in enumerate((0,1,2,3)): 
        v=np.interp(P[:,1],ys_,np.eye(4)[i]); B[:,b]+=rest*v
    B/=B.sum(1,keepdims=True); return V,P,B
def anims(f='art-units.js'):
    s=open('/home/claude/reycevaneeghen/high-ground/visuals/'+f).read(); i,j=s.index('{'),s.rindex(')') if s.rstrip().endswith(');') or ')' in s[-5:] else s.rindex('}')+1; d=json.loads(s[i:s.rindex('}')+1]); an=d['anim']; X=np.frombuffer(base64.b64decode(an['d']),np.float16).reshape(an['frames'],an['bones'],3,4).astype(float); return X,an['clips']
def skin(P,B,M):   # M: bones x 3 x 4
    A=np.einsum('nb,bij->nij',B[:,:M.shape[0]],M); return np.einsum('nij,nj->ni',A[:,:,:3],P)+A[:,:,3],A
