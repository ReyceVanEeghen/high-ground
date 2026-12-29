# folds, hems, collar, boots; then the light copies. Everything in the arms-out pose
from cloth import *
import json
rng=np.random.default_rng(7); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def noise3(p,seed=0):
    p=np.asarray(p); i=np.floor(p).astype(int); f=p-i; f=f*f*(3-2*f); r=0
    def h(a): n=(a[:,0]*73856093^a[:,1]*19349663^a[:,2]*83492791^(seed*2654435))&0x7fffffff; return ((n*1103515245+12345)%2147483648)/2147483648.
    for dx in(0,1):
        for dy in(0,1):
            for dz in(0,1): w=(f[:,0] if dx else 1-f[:,0])*(f[:,1] if dy else 1-f[:,1])*(f[:,2] if dz else 1-f[:,2]); r=r+w*h(i+[dx,dy,dz])
    return r
def ridge(ph,k=1.6): s=np.abs(np.sin(ph)); return (1-s)**k      # narrow crests, broad hollows
def nn(P,F):
    N=np.zeros_like(P)
    for f in F:
        q=P[f]; N[f]+=np.cross(q[1]-q[0],q[2]-q[0])+(np.cross(q[2]-q[0],q[3]-q[0]) if len(f)==4 else 0)
    return N/(np.linalg.norm(N,axis=1,keepdims=True)+1e-12)
BT=BVHTree.FromPolygons([Vector(p) for p in PB],BF)
def clear(P,gap,it=2):
    P=P.copy()
    for _ in range(it):
        for i in range(len(P)):
            h=BT.find_nearest(Vector(P[i]),.12)
            if h[0] is None: continue
            n=np.array(h[1]); q=np.array(h[0]); d=(P[i]-q)@n; g=gap[i] if np.ndim(gap) else gap
            if d<g: P[i]=P[i]+n*(g-d)
    return P
def load(n): d=np.load(f'/tmp/man/{n}.npz'); return d['P'],[list(map(int,f)) if f[2]!=f[3] else list(map(int,f[:3])) for f in d['F']],d['W']
def fold(u,v,lam,seed,P,warp=1.,k=1.5):
    """creases across u: each runs a hand's breadth or so along v, wanders, forks and dies out"""
    w=noise3(P*6.5,seed)-.5; w2=noise3(P*15,seed+1)-.5; m=noise3(np.c_[u/lam*.55,v/(lam*2.6),np.zeros(len(P))]+seed*3.1,seed+2); r=ridge(u*np.pi/lam+(w*4.6+w2*1.3)*warp,k); return r*ss(.34,.68,m)
def bump_coat(P,F):
    N=nn(P,F); x=np.abs(P[:,0]); s=np.sign(P[:,0]); y=P[:,1]; z=P[:,2]; d=np.zeros(len(P)); arm=ss(.19,.25,x); to=1-arm; a=np.arctan2(z+.068,y-1.455); fr=.5+.5*np.sin(a); av=a*.055
    d+=arm*fold(x+av*.35*s,av,.050,11,P)*.0150*np.exp(-((x-.440)/.070)**2)*(.30+.70*fr)
    d+=arm*fold(x-av*.25*s,av,.042,13,P)*.0110*np.exp(-((x-.605)/.050)**2)
    d+=arm*fold(av+(x-.2)*.8,x,.052,17,P)*.0090*np.exp(-((x-.285)/.085)**2)
    th=np.arctan2(P[:,0],z+.045)*.17; d+=to*fold(th,y*1.4,.052,19,P,.8)*np.exp(-np.clip(y-1.015,0,1)/.075)*(y>1.0)*.0125
    d+=to*ss(1.0,.93,y)*fold(th,y*.8,.070,23,P,.5,1.2)*.0125
    d+=to*fold(x*.62+(1.42-y)*.78,x*.78-(1.42-y)*.62,.066,29,P,.9)*.0105*ss(.04,.12,x)*ss(1.04,1.15,y)*ss(1.47,1.36,y)
    d+=to*(z<-.10)*fold(y+x*.4,x,.070,31,P)*.0060*ss(1.12,1.24,y)*ss(1.46,1.36,y)
    d+=to*(.0150*np.exp(-((y-1.056)/.032)**2)-.0070*np.exp(-((y-1.004)/.013)**2))
    return P+N*(d-.0012)[:,None]
def bump_trou(P,F):
    N=nn(P,F); s=np.sign(P[:,0]); y=P[:,1]; z=P[:,2]; cx=s*.095; a=np.arctan2(P[:,0]-cx,z+.045); front=.5+.5*np.cos(a); d=np.zeros(len(P)); av=a*.075
    d+=fold(y+av*.22*s,av,.048,41,P)*.0165*np.exp(-((y-.325)/.080)**2)
    d+=fold(y-av*.30*s,av,.056,43,P)*.0135*np.exp(-((y-.550)/.075)**2)*(1-front*.6)
    d+=fold((y-.86)*.8+np.abs(P[:,0])*.65,z,.062,47,P)*.0115*np.exp(-((y-.80)/.085)**2)
    d+=fold(av,y,.075,53,P,.7)*.0080*ss(.58,.70,y)*ss(.98,.86,y)+.012*np.exp(-((y-.335)/.055)**2)
    return P+N*(d-.0012)[:,None]
def loops(F):
    c={}
    for f in F:
        for j in range(len(f)): c[(f[j],f[(j+1)%len(f)])]=1
    nx={a:b for (a,b) in c if (b,a) not in c}; L=[]; 
    while nx:
        s=next(iter(nx)); l=[s]; b=nx.pop(s)
        while b!=s and b in nx: l.append(b); b=nx.pop(b)
        if len(l)>8: L.append(l)
    return L
def hem(P,F,W_,turn,thick=.0045):
    """the edge turns under: cloth has a thickness and you never look into an empty shell"""
    N=nn(P,F); P=list(P); W_=list(W_); F=[list(f) for f in F]
    for l in loops(F):
        base=np.array([P[i] for i in l]); c=base.mean(0); a=len(P); m=len(l); inn=turn(c)
        for k,(t,o) in enumerate(((.0,.5),(.35,1.),(1.,1.15))):
            for q,i in enumerate(l): P.append(base[q]-N[i]*thick*o+inn*.022*t); W_.append(W_[i])
        ring=[l]+[list(range(a+k*m,a+k*m+m)) for k in range(3)]
        for r0,r1 in zip(ring,ring[1:]):
            for q in range(m): F.append([r0[(q+1)%m],r0[q],r1[q],r1[(q+1)%m]])
    return np.array(P),F,np.array(W_)
def aoc(P,F,trees,dist=.10,n=64):
    N=nn(P,F); i=np.arange(n)+.5; ph=np.arccos(1-i/n); th=np.pi*(1+5**.5)*i; D=np.c_[np.cos(th)*np.sin(ph),np.sin(th)*np.sin(ph),np.cos(ph)]; out=np.zeros(len(P))
    for v in range(len(P)):
        z=N[v]; x=np.cross(z,[0,1,0] if abs(z[1])<.9 else [1,0,0]); x/=np.linalg.norm(x)+1e-9; y=np.cross(z,x); d=D[:,:1]*x+D[:,1:2]*y+D[:,2:]*z; o=Vector(P[v]+z*.0015); s=0
        for q in d:
            b=dist
            for t in trees:
                h=t.ray_cast(o,Vector(q),dist)
                if h[0] is not None: b=min(b,h[3])
            s+=b/dist
        out[v]=s/n
    return out
def thin(P,F,W_,A,n):
    me=bpy.data.meshes.new('t'); me.from_pydata(P.tolist(),[],F); ob=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(ob); ob.modifiers.new('tr','TRIANGULATE'); m=ob.modifiers.new('d','DECIMATE'); m.ratio=n/sum(len(f)-2 for f in F); Q,T=get(ob); bpy.data.objects.remove(ob); i=cKDTree(P).query(Q)[1]; return Q,T,W_[i],A[i]
def seams(P,A):
    x=np.abs(P[:,0]); l=lambda d,w=.0028:np.exp(-(d/w)**2); s=np.maximum.reduce([l(x-.182-.03*np.clip((1.42-P[:,1]),0,.1))*(P[:,1]>1.30),l(P[:,2]+.055)*(x<.24)*(x>.10)*(P[:,1]<1.33),l(P[:,1]-1.452-.0*x)*(x>.24)*(P[:,2]<-.09)*0,l(P[:,2]+.062)*(P[:,1]>1.44)*(x<.18)*(x>.09)]); return A*(1-.45*s)
if __name__=='__main__':
    scene(1500,900,16); out={}
    P,F,W_=load('trou'); F=[f for f in F if P[f][:,1].mean()<.985]; ids=np.unique([i for f in F for i in f]); mp=np.full(len(P),-1); mp[ids]=np.arange(len(ids)); F=[[int(mp[i]) for i in f] for f in F]; P=P[ids]; W_=W_[ids]; P=clear(P,.008); P=lap(P,F,2); P=bump_trou(P,F); P,_=edge(P,F,it=20); P=clear(P,.004,1); trou=hem(P,F,W_,lambda c:np.array([0,1.,0]) if c[1]<.6 else np.array([0,-1.,0]))
    P,F,W_=load('coat'); P=clear(P,np.where(np.abs(P[:,0])>.6,.004,.009)); P=lap(P,F,2); P=bump_coat(P,F); P,_=edge(P,F,it=20); P=clear(P,.004,1); C=P
    TT=BVHTree.FromPolygons([Vector(p) for p in trou[0]],trou[1])
    for i in np.where((C[:,1]<.985)&(np.abs(C[:,0])<.3))[0]:
        h=TT.find_nearest(Vector(C[i]),.05)
        if h[0] is not None:
            n=np.array(h[1]); q=(C[i]-np.array(h[0]))@n
            if q<.010: C[i]+=n*(.010-q)
    b=((P[:,1]<.93)&(np.abs(P[:,0])<.3)).astype(float); P=lap(P,F,3,.5,b); b=np.exp(-((P[:,0]/.10)**4+((P[:,1]-.870)/.085)**4))*(P[:,2]>-.02); P=lap(P,F,45,.6,b); P,_=edge(P,F,it=10); from tailor import sew; from tailor_nap import coatee,sew_nap; nP,nF,nW=coatee(P,F,W_); nx=sew_nap(nP,nF,nW); ncoat=hem(nP,nF,nW,lambda c:np.array([-np.sign(c[0]),0,0]) if abs(c[0])>.4 else np.array([0,1.,0]) if c[1]<1.1 else np.array([0,-1.,0])); extra=sew(P,F,W_); coat=hem(P,F,W_,lambda c:np.array([-np.sign(c[0]),0,0]) if abs(c[0])>.4 else np.array([0,1.,0]) if c[1]<1. else np.array([0,-1.,0]))
    # a boot: the foot, filled out, with a sole and heel
    P,F=cut(PB,BF,lambda c:c[:,1]<.36); P=P+nn(P,F)*np.interp(P[:,1],[.0,.06,.14,.36],[.006,.009,.011,.010])[:,None]; P[:,1]=np.maximum(P[:,1],.004)
    P,F=vox(P,F,.0085,None,7); P,F=cut(P,F,lambda c:c[:,1]<.325); P,_=edge(P,F); s=ss(.030,.024,P[:,1]); N=nn(P,F); P=P+N*(s*.0045*(np.abs(N[:,1])<.6))[:,None]; P[:,1]=np.where(P[:,1]<.018,.002+(P[:,1]>.012)*.012,P[:,1]); Wb=weights(P,['calf_l','foot_l','ball_l','calf_r','foot_r','ball_r'],F=F,smooth=4)
    # toes bend at the ball
    for g in 'lr': q=(P[:,0]>0)==(g=='l'); t=ss(.045,.075,P[:,2])*q; m=Wb[:,BI['foot_'+g]]*t; Wb[:,BI['ball_'+g]]+=m; Wb[:,BI['foot_'+g]]-=m
    n1=noise3(P*30,9); P=P+N*(ridge((P[:,1]*1.+P[:,2]*.3)*np.pi/.020+n1*3)*.0032*np.exp(-((P[:,1]-.125)/.035)**2))[:,None]; boot=hem(P,F,Wb,lambda c:np.array([0,-1.,0]))
    G3=dict(coat=coat,trou=trou,boot=boot,**extra); NG=dict(coat=ncoat,**nx); print('nap',{k:len(v[0]) for k,v in NG.items()}); NT={k:BVHTree.FromPolygons([Vector(p) for p in v[0]],v[1]) for k,v in NG.items()}; NT['trou']=BVHTree.FromPolygons([Vector(p) for p in trou[0]],trou[1]); trees={k:BVHTree.FromPolygons([Vector(p) for p in v[0]],v[1]) for k,v in G3.items()}; skinT=BT
    for k,(P,F,W_) in G3.items():
        A=aoc(P,F,[trees[q] for q in trees]); A=seams(P,A) if k=='coat' else A; print(k,len(P),len(F),'ao',A.min().round(2),A.mean().round(2)); out[k]=(P,F,W_,A)
    b64=lambda a,t:base64.b64encode(np.ascontiguousarray(np.asarray(a).astype(t)).tobytes()).decode(); S_=16000
    def pk(P,F,W_,A):
        N=nn(P,[list(f) for f in F]); o=np.argsort(-W_,1)[:,:3]; w=np.take_along_axis(W_,o,1); w/=w.sum(1,keepdims=True); T=[t for f in F for t in ([[f[0],f[1],f[2]]] if len(f)==3 else [[f[0],f[1],f[2]],[f[0],f[2],f[3]]])]
        return dict(n=len(P),p=b64((P-[0,1.,0])*S_,np.int16),nn=b64(np.clip(N*127,-127,127).round(),np.int8),a=b64(np.clip(A*255,0,255),np.uint8),b=b64(o,np.uint8),w=b64((w*255).round(),np.uint8),i=b64(T,np.uint16))
    D={}
    for k,(hi,lo) in dict(coat=(9000,1100),trou=(5200,620),boot=(2600,300),cloth=(99999,170),flap=(99999,90),collar=(99999,90),web=(99999,220),metal=(99999,0)).items(): D[k]=[pk(*(thin(*out[k],n) if n<sum(len(f)-2 for f in out[k][1]) else out[k])) if n else None for n in(hi,lo)]; print(k,[base64.b64decode(q['i']).__len__()//6 for q in D[k] if q])
    t='/* The infantryman\'s coat, trousers and boots, cut on an anatomical body (MakeHuman, CC0) and hung as real cloth: tools/visuals/man_cloth.py, man_coat.py, man_finish.py */\nif(window.HGV)HGV.artCoat='+json.dumps(dict(s=S_,g=D),separators=(',',':'))+';\n'; open('/home/claude/reycevaneeghen/high-ground/visuals/art-coat.js','w').write(t); print('bytes',len(t))
    NO={k:(P,F,W_,aoc(P,F,list(NT.values()))) for k,(P,F,W_) in NG.items()}; M={}
    for k,(hi,lo) in dict(coat=(7000,820),face=(99999,260),trim=(99999,90),fringe=(99999,70),belt=(99999,200),tail=(99999,110),metal=(99999,0)).items(): M[k]=[pk(*(thin(*NO[k],n) if n<sum(len(f)-2 for f in NO[k][1]) else NO[k])) if n else None for n in(hi,lo)]; print('nap',k,[len(base64.b64decode(q['i']))//6 for q in M[k] if q])
    t='/* What the men wear, cut on an anatomical body (MakeHuman, CC0) and hung as real cloth: tools/visuals/man_*.py. g: the infantryman of the last war, n: the Napoleonic infantryman */\nif(window.HGV)HGV.artCoat='+json.dumps(dict(s=S_,g=D,n=M),separators=(',',':'))+';\n'; open('/home/claude/reycevaneeghen/high-ground/visuals/art-coat.js','w').write(t); print('bytes',len(t))
    import pickle; pickle.dump(out,open('/tmp/man/garb.pkl','wb'))
    col=dict(coat=(.17,.175,.085),trou=(.155,.15,.085),boot=(.060,.034,.018),cloth=(.17,.175,.085),flap=(.16,.165,.08),collar=(.15,.155,.075),web=(.21,.19,.11),metal=(.10,.09,.06)); BQ,_=skin(PB,WB,MP)
    ncol=dict(coat=(.02,.035,.10),face=(.33,.03,.025),trim=(.40,.05,.03),fringe=(.36,.04,.03),belt=(.55,.53,.47),tail=(.02,.035,.10),metal=(.45,.30,.09))
    for i,rz in enumerate((.3,-1.2,3.3)):
        o=(-.75+i*.75,0,0); mesh(BQ,BF,None,o,rz=rz)
        for k,(P,F,W_,A) in {**{'t':out['trou'],'b':out['boot']},**NO}.items(): Q,_=skin(P,W_,MP); mesh(Q,F,np.array(ncol.get(k,(.5,.48,.43) if k=='t' else (.02,.02,.02)))*(.30+.70*np.clip(A*1.25,0,1)[:,None]),o,.9 if k!='metal' else .3,rz=rz)
    shoot('/tmp/man/nap.jpg',(0,1.12,3.0),(0,1.06,0),50)
