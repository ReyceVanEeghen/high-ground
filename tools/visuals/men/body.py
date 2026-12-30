"""The anatomical body (MakeHuman, CC0) set on the game's own skeleton, arms out; the tunic the game already has; and how the men stand.
   Needs: pip install bpy ; git clone makehumancommunity/makehuman into $MH"""
import os,sys,json,re,base64,numpy as np
HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.abspath(HERE+'/../../..'); sys.path.insert(0,HERE)
MH=os.environ.get('MH','/tmp/dl/mh/makehuman/data/')
BONES=['pelvis','spine_01','spine_02','spine_03','neck_01','head','clavicle_l','upperarm_l','lowerarm_l','hand_l','clavicle_r','upperarm_r','lowerarm_r','hand_r','thigh_l','calf_l','foot_l','ball_l','thigh_r','calf_r','foot_r','ball_r','weapon','string','arrow']; BI={b:i for i,b in enumerate(BONES)}; NB=len(BONES)
_m=re.search(r'PV=(\[\[.*?\]\])',open(ROOT+'/visuals/hg-moves.js').read(),re.S).group(1)
JP=np.array(eval(_m),float)   # where each joint is, arms out
def JG(n): return JP[BI[n]]
nz=lambda v:np.asarray(v,float)/(np.linalg.norm(v)+1e-12)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
def between(a,b):
    a,b=nz(a),nz(b); v=np.cross(a,b); c=a@b; K=np.array([[0,-v[2],v[1]],[v[2],0,-v[0]],[-v[1],v[0],0]]); return np.eye(3)+K+K@K/(1+c)
def b64(s,t): return np.frombuffer(base64.b64decode(s),t)
def packed(name,var):
    """a part of the clothes the game already carries, as points, normals, faces and weights"""
    s=open(ROOT+'/visuals/'+name).read(); d=json.loads(s[s.index('{'):s.rindex('}')+1]); return d
def tunic(kind='short',tier=0,src='art-tunic.js',grp=None):
    d=packed(src,'t'); d=(d[grp] if grp else d)[kind][tier]; n=d['n']; P=b64(d['p'],np.int16).reshape(n,3)/16000.+[0,1,0]; o=b64(d['b'],np.uint8).reshape(n,3); w=b64(d['w'],np.uint8).reshape(n,3)/255.; W=np.zeros((n,NB)); 
    for j in range(3): W[np.arange(n),o[:,j]]+=w[:,j]
    W/=W.sum(1,keepdims=True); return P,b64(d['i'],np.uint16).reshape(-1,3).astype(int),W,b64(d['a'],np.uint8)/255.

# ---- the MakeHuman body, moved limb by limb on to those joints
def base():
    V=[];G={};cur=None
    for l in open(MH+'3dobjs/base.obj'):
        p=l.split()
        if not p: continue
        if p[0]=='v': V.append([float(x) for x in p[1:4]])
        elif p[0]=='g': cur=p[1]
        elif p[0]=='f': G.setdefault(cur,[]).append([int(x.split('/')[0])-1 for x in p[1:]])
    return np.array(V),G
_C='/tmp/men/body.npz'
def _fit():
    V0,G=base(); W=json.load(open(MH+'rigs/default_weights.mhw'))['weights']
    from faces import FACES
    V=V0.copy()
    for n,k in FACES['a'].items():
        for m in ([n] if '*' not in n else [n.replace('*',s) for s in 'lr']):
            for l in open(MH+'targets/'+m+'.target'):
                if l[0]=='#' or not l.strip(): continue
                a=l.split(); V[int(a[0])]+=np.array([float(x) for x in a[1:4]])*k
    V*=.1; J=lambda n:V[sorted({i for f in G['joint-'+n] for i in f})].mean(0); T={}
    def seg(a,b,A,B): R=between(b-a,B-A); k=np.linalg.norm(B-A)/np.linalg.norm(b-a); u=nz(B-A); M=(np.eye(3)+(k-1)*np.outer(u,u))@R; return M,A-M@a
    for s in 'lr':
        T['ua'+s]=seg(J(s+'-shoulder'),J(s+'-elbow'),JG('upperarm_'+s),JG('lowerarm_'+s)); T['la'+s]=seg(J(s+'-elbow'),J(s+'-hand'),JG('lowerarm_'+s),JG('hand_'+s)); M,_=T['la'+s]; T['ha'+s]=(M,JG('hand_'+s)-M@J(s+'-hand'))
        T['th'+s]=seg(J(s+'-upper-leg'),J(s+'-knee'),JG('thigh_'+s),JG('calf_'+s)); T['ca'+s]=seg(J(s+'-knee'),J(s+'-ankle'),JG('calf_'+s),JG('foot_'+s)); T['fo'+s]=(np.eye(3),JG('foot_'+s)-J(s+'-ankle'))
    yh=J('l-upper-leg')[1]; ys=J('l-shoulder')[1]; k=(JG('upperarm_l')[1]-JG('thigh_l')[1])/(ys-yh)
    def grp(n):
        s='l' if n.endswith('.L') else 'r' if n.endswith('.R') else ''; b=n.split('.')[0]
        for p,g in(('upperarm','ua'),('lowerarm','la'),('wrist','ha'),('metacarpal','ha'),('finger','ha'),('upperleg','th'),('lowerleg','ca'),('foot','fo'),('toe','fo')):
            if b.startswith(p): return g+s
        return 'to'
    gs=['to']+list(T); w=np.zeros((len(V),len(gs)))
    for n,L in W.items():
        i=gs.index(grp(n))
        for v,x in L: w[int(v),i]+=x
    w/=np.maximum(w.sum(1,keepdims=True),1e-9); dz=np.interp(V[:,1],[yh,ys-.05,ys,ys+.13,ys+.2],[-.032,-.075,-.086,-.062,-.066])
    P=w[:,:1]*np.c_[V[:,0]*np.interp(V[:,1],[yh-.1,yh,yh+.15],[.86,.90,1.]),np.where(V[:,1]<ys,JG('thigh_l')[1]+(V[:,1]-yh)*k,V[:,1]-ys+JG('upperarm_l')[1]),V[:,2]+dz]
    for g,(M,t) in T.items(): P+=w[:,gs.index(g)][:,None]*(V@M.T+t)
    B=np.zeros((len(V),NB)); mp={'ua':'upperarm_','la':'lowerarm_','ha':'hand_','th':'thigh_','ca':'calf_','fo':'foot_'}
    for g in T: B[:,BI[mp[g[:2]]+g[2]]]+=w[:,gs.index(g)]
    for n,L in W.items():
        if grp(n)!='to': continue
        b='clavicle_l' if n.startswith(('clavicle.L','shoulder01.L')) else 'clavicle_r' if n.startswith(('clavicle.R','shoulder01.R')) else 'neck_01' if n.startswith('neck') else 'head' if n.startswith(('head','jaw','eye','levator','oculi','orbic','oris','riso','special','tempor','tongue')) else None
        if b:
            for v,x in L: B[int(v),BI[b]]+=x*(.75 if b[0]=='c' else 1)
    r=np.clip(1-B.sum(1),0,1)
    for i in range(4): B[:,i]+=r*np.interp(P[:,1],[.96,1.09,1.20,1.34],np.eye(4)[i])
    B/=B.sum(1,keepdims=True); eye=(J('l-eye')+J('r-eye'))/2; ec=V[sorted({i for f in G['helper-l-eye'] for i in f})]
    H=V+(np.array([0,1.697,.0805])-np.array([0,eye[1],ec[:,2].max()]))        # the head as the faces in art-man.js have it
    np.savez(_C,P=P,W=B,H=H,F=np.array([f if len(f)==4 else f+[f[2]] for f in G['body']])); 
os.makedirs('/tmp/men',exist_ok=True)
if not os.path.exists(_C): _fit()
_d=np.load(_C); BODY=_d['P']; BW=np.pad(_d['W'],((0,0),(0,NB-_d['W'].shape[1]))); HEAD=_d['H']; BF=_d['F']
