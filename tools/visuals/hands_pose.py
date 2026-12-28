# how the fingers lie for each thing he holds -> visuals/art-hand.js   (after hands.py)      python3 hands_pose.py [write]
import numpy as np,sys,base64,json,cv2
D=np.load('/tmp/hand/h.npz'); P,w,Fq,J=D['P'],D['w'],D['F'],D['J']; NB=len(J); OUT='/home/claude/reycevaneeghen/high-ground/visuals/art-hand.js'
ix=lambda f,k:5+(f-1)*3+k-1     # finger 1 is the thumb
par=[-1,0,0,0,0]+[0,ix(1,1),ix(1,2)]+[1,ix(2,1),ix(2,2)]+[2,ix(3,1),ix(3,2)]+[3,ix(4,1),ix(4,2)]+[4,ix(5,1),ix(5,2)]
nz=lambda v:v/np.linalg.norm(v)
dom=w.argmax(1); TIP=[]
for f in range(1,6):
    b=ix(f,3); d=nz(J[b]-J[b-1]); q=P[dom==b]; TIP.append(J[b]+d*((q-J[b])@d).max())
TIP=np.array(TIP); PN=np.array([-1.,0,0])
def rot(a,t):
    a=nz(a); K=np.array([[0,-a[2],a[1]],[a[2],0,-a[0]],[-a[1],a[0],0]]); return np.eye(3)+np.sin(t)*K+(1-np.cos(t))*K@K
AX={}   # each joint's own bending axis
for f in range(2,6):
    d=nz(TIP[f-1]-J[ix(f,1)]); 
    for k in(1,2,3): AX[ix(f,k)]=nz(np.cross(d,PN))
td=nz(TIP[0]-J[ix(1,1)]); TA=nz(np.cross(td,nz(np.array([-.55,.75,-.35]))))   # the thumb folds across the palm
AX[ix(1,2)]=AX[ix(1,3)]=TA
RAD={}
for f in range(1,6):
    for k in(1,2,3):
        b=ix(f,k); a=J[b]; e=J[b+1] if k<3 else TIP[f-1]; q=P[dom==b]; d=nz(e-a); m=(q-a)-np.outer((q-a)@d,d); RAD[b]=np.percentile(np.linalg.norm(m,axis=1),45)
print('thickness',{k:round(v*1000,1) for k,v in RAD.items()})
# a pose: 4 fingers x (knuckle, middle, end, sideways) then thumb (turn about x,y,z, middle, end), radians
def fk(p):
    G=[None]*NB
    for b in range(NB):
        L=np.eye(3)
        if b>=ix(2,1):
            f=(b-5)//3+1; k=(b-5)%3; q=p[(f-2)*4:(f-2)*4+4]; L=rot(AX[b],q[k])
            if k==0: L=rot(np.array([-1.,0,0]),q[3])@L
        elif b>=5:
            k=b-5; t=p[16:]
            L=rot([1,0,0],t[0])@rot([0,1,0],t[1])@rot([0,0,1],t[2]) if k==0 else rot(AX[b],t[2+k])
        M=np.eye(4); M[:3,:3]=L; M[:3,3]=J[b]-L@J[b]; G[b]=M if par[b]<0 else G[par[b]]@M
    return np.array(G)
def pts(p):
    G=fk(p); o={}
    for f in range(1,6):
        c=[(G[ix(f,k)]@np.r_[J[ix(f,k)],1])[:3] for k in(1,2,3)]+[(G[ix(f,3)]@np.r_[TIP[f-1]-nz(TIP[f-1]-J[ix(f,3)])*RAD[ix(f,3)]*.8,1])[:3]]; o[f]=np.array(c)
    return o
def segd(a,b,c=(0,0)):
    a=a[:2]-c; b=b[:2]-c; d=b-a; t=np.clip(-(a@d)/(d@d+1e-12),0,1); return np.linalg.norm(a+t*d)
OFF=lambda g:np.array([g+.0160,-.0745,0.])     # where the wrist sits when the fist is round a bar of half-thickness g on the origin
def fist(g,only=(2,3,4,5),lim=(1.55,1.85,1.25),ex=0.):
    p=np.zeros(21); O=OFF(g)
    for f in only:
        for k in(1,2,3):
            b=ix(f,k); best=0
            for a in np.arange(0,lim[k-1],.02):
                p[(f-2)*4+k-1]=a; c=pts(p)[f]+O; need=g+RAD[b]*.92+ex
                if segd(c[k-1],c[k])<need: break
                best=a
            p[(f-2)*4+k-1]=best
    p[3],p[7],p[11],p[15]=.02,0,-.02,-.04
    return p
rng=np.random.default_rng(4)
def thumb(p,g,target,clear,n=5000,reg=.012):
    """search for the thumb that puts its pad on the target without going through the bar"""
    O=OFF(g); lo=np.array([-.9,-1.0,-.9,-.15,-.2]); hi=np.array([.9,1.0,.9,.95,1.2]); best=None
    def cost(t):
        q=p.copy(); q[16:]=t; c=pts(q)[1]+O; e=np.linalg.norm(c[3]-target)
        for i in range(3): e+=3*max(0,clear-segd(c[i],c[i+1])) if i else 0
        # stay out of the palm and the other fingers
        o=pts(q)
        for f in(2,3):
            for i in range(3):
                for s in(0,.5,1):
                    x=o[f][i]*(1-s)+o[f][i+1]*s+O
                    for u in(.4,1): y=c[2]*(1-u)+c[3]*u; e+=1.5*max(0,.0165-np.linalg.norm(x-y))
        return e+reg*np.sum(np.array([.5,.5,.5,.25,.25])*t*t)
    for _ in range(n//4): 
        t=lo+(hi-lo)*rng.random(5); c=cost(t)
        if best is None or c<best[0]: best=(c,t)
    s=.35
    for i in range(n):
        t=np.clip(best[1]+rng.normal(0,s,5),lo,hi); c=cost(t)
        if c<best[0]: best=(c,t)
        s=max(.01,s*.9993)
    q=p.copy(); q[16:]=best[1]; print('  thumb miss %.1f mm'%(np.linalg.norm(pts(q)[1][3]+O-target)*1000),np.round(best[1],2)); return q
def skin(p):
    G=fk(p); X=np.c_[P,np.ones(len(P))]; return np.einsum('vb,bij,vj->vi',w,G,X)[:,:3]
POSE={}
for g in(.0090,.0150,.0200,.0250): p=fist(g); POSE['fist%d'%round(g*1e4)]=(g,thumb(p,g,np.array([-(g+.0235),.004,.020]),g+.0085))
g=.0165; p=fist(g); p[0:4]=[.42,.62,.35,.10]; POSE['trig']=(g,thumb(p,g,np.array([-(g+.012),.012,.030]),g+.0085))
g=.0220; p=fist(g,ex=.001); p[1:3]*=.8; POSE['cradle']=(g,thumb(p,g,np.array([-(g+.011),.012,.052]),g+.0085))
g=.0150; p=np.zeros(21); p[0:12]=[.80,.72,.30,.03, .88,.75,.34,0, 1.05,.95,.45,-.02]; p[12:16]=[1.2,1.05,.5,-.04]; c=pts(p); tgt=(c[2][3]+c[3][3])/2+OFF(g)+np.array([-.006,-.013,.004]); POSE['pinch']=(g,thumb(p,g,tgt,0)); PINCH=(c[2][3]+c[3][3])/2+OFF(g)+np.array([-.003,-.0065,.002])
p=np.zeros(21); p[:16]=[.22,.30,.18,.06,.28,.34,.2,0,.34,.4,.22,-.05,.42,.45,.25,-.12]; p[16:]=[.05,-.1,.0,.12,.1]; POSE['open']=(.015,p)
p=np.zeros(21); p[:16]=[.12,.14,.08,.03,.12,.14,.08,0,.13,.15,.08,-.03,.15,.17,.1,-.06]; p[16:]=[0,.1,.1,.1,.05]; POSE['flat']=(.015,p)
for k,(g,p) in POSE.items(): print(k,g,np.round(p,2).tolist())
# ---- look
def view(X,yaw,pit,S=1500,sz=330,bar=None,barz=.12):
    c,s=np.cos(yaw),np.sin(yaw); R1=np.array([[c,0,s],[0,1,0],[-s,0,c]]); c,s=np.cos(pit),np.sin(pit); R2=np.array([[1,0,0],[0,c,-s],[0,s,c]]); R_=R2@R1; Y=X@R_.T; T=np.concatenate([Fq[:,[0,1,2]],Fq[:,[0,2,3]]]); col=np.full((len(T),3),(120,150,205.)); Q=Y
    if bar:
        a=np.linspace(0,2*np.pi,25)[:-1]; ring=lambda z:np.c_[bar*np.cos(a),bar*np.sin(a),np.full(24,z)]; zs=np.linspace(-barz,barz,14); B=np.vstack([ring(z) for z in zs])@R_.T; o=len(Q); I=[]
        for r in range(13):
            for i in range(24): j=(i+1)%24; I+=[[o+r*24+i,o+r*24+j,o+r*24+24+j],[o+r*24+i,o+r*24+24+j,o+r*24+24+i]]
        Q=np.vstack([Q,B]); T=np.vstack([T,I]); col=np.vstack([col,np.full((len(I),3),(70,70,75.))])
    A,B_,C=Q[T[:,0]],Q[T[:,1]],Q[T[:,2]]; n=np.cross(B_-A,C-A); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; z=(A+B_+C)[:,2]; im=np.full((sz,sz,3),235,np.uint8); L=nz(np.array([.4,.7,.6])); sh=np.clip(np.abs(n@L)*.0+np.clip(n@L,-.2,1)*.75+.35,.1,1.1)
    for i in np.argsort(z):
        if i<len(Fq)*2 and n[i,2]<-.05: pass
        q=np.c_[Q[T[i],0]*S+sz/2,sz*.62-Q[T[i],1]*S].round().astype(np.int32); cv2.fillConvexPoly(im,q,tuple(float(v) for v in np.clip(col[i]*sh[i],0,255)),cv2.LINE_AA)
    return im
if 'look' in sys.argv:
    rows=[]
    for k,(g,p) in POSE.items():
        X=skin(p)+OFF(g); r=[view(X,a,b,bar=g if k[0] in'ftc' and k!='flat' else None) for a,b in((-1.2,.25),(-2.2,.2),(.6,.3),(1.9,.3),(0,1.3))]; im=np.hstack(r); cv2.putText(im,k,(6,22),0,.7,(0,0,200),2); rows.append(im)
    cv2.imwrite('/tmp/hand/look.jpg',np.vstack(rows))
np.savez('/tmp/hand/p.npz',**{k:v[1] for k,v in POSE.items()}); np.save('/tmp/hand/pinch.npy',PINCH)

# ---- pack
if 'write' in sys.argv:
    T=np.concatenate([Fq[:,[0,1,2]],Fq[:,[0,2,3]]]); n=np.zeros_like(P); fn=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
    for k in range(3): np.add.at(n,T[:,k],fn)
    n/=np.linalg.norm(n,axis=1,keepdims=True)
    out=(n*(P-P.mean(0))).sum(1).mean(); 
    if out<0: T=T[:,[0,2,1]]; n=-n; print('turned the right way out')
    # hollows are darker, ridges lighter: how far each point lies below the plane of its neighbours, at two sizes
    nb=[[] for _ in P]
    for f in Fq:
        for a,b in zip(f,np.roll(f,-1)): nb[a].append(b); nb[b].append(a)
    nb=[np.unique(x) for x in nb]
    def sm(v,k):
        for _ in range(k): v=np.array([v[x].mean(0)*.7+v[i]*.3 for i,x in enumerate(nb)])
        return v
    c1=((sm(P,2)-P)*n).sum(1); c2=((sm(P,14)-P)*n).sum(1); sh=1-np.clip(c1/.00035,-.4,1)*.30-np.clip(c2/.0025,-.35,1)*.34
    nail=np.zeros(len(P)); red=np.zeros(len(P))
    for f in range(1,6):
        b=ix(f,3); d=nz(TIP[f-1]-J[b]); L=np.linalg.norm(TIP[f-1]-J[b]); ax=AX[b]; dor=nz(np.cross(ax,d)); dor=dor if (n[(dom==b)]@dor).max()>0 and dor[0]>0 else -dor
        if f==1: dor=nz(np.cross(d,TA)); dor=dor if dor@np.array([.55,-.75,.35])>0 else -dor
        q=P-J[b]; t=(q@d)/L; s=np.abs(q@ax)/RAD[b]; m=(dom==b)&(n@dor>.45)&(t>.50)&(t<.97)&(s<.80); nail[m]=1
        for k in(1,2,3):
            j=ix(f,k); red+=np.exp(-(np.linalg.norm(P-J[j],axis=1)/.013)**2)*np.clip(n@dor,0,1)*(.9 if k==1 else .6)
        red+=np.exp(-(np.linalg.norm(P-TIP[f-1],axis=1)/.011)**2)*.7
    nail=sm(nail[:,None],1)[:,0]; print('nail points',int((nail>.5).sum()))
    order=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,order,1); ww/=ww.sum(1,keepdims=True); wi=np.round(ww*255).astype(int); wi[:,0]+=255-wi.sum(1)
    b64=lambda a:base64.b64encode(a.tobytes()).decode()
    d=dict(n=len(P),p=b64(np.round(P*1.5e5).astype(np.int16)),t=b64(T.astype(np.uint16)),wi=b64(order.astype(np.uint8)),ww=b64(wi.astype(np.uint8)),c=b64(np.stack([np.clip(sh*160,0,255),nail*255,np.clip(red,0,1)*255],1).astype(np.uint8)),
     J=np.round(J,5).tolist(),A=[np.round(AX[b],4).tolist() if b in AX else 0 for b in range(NB)],par=par,pose={k:[g]+np.round(p,3).tolist() for k,(g,p) in POSE.items()},pinch=np.round(PINCH,4).tolist(),off=[.0160,-.0745])
    open(OUT,'w').write('/* One hand, 20 joints: MakeHuman base mesh (CC0), prepared by tools/visuals/hands.py and hands_pose.py */\nif(window.HGV)HGV.artHand='+json.dumps(d,separators=(',',':'))+';\n'); import os; print(os.path.getsize(OUT))
