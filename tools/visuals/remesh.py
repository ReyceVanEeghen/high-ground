# rebuilds the soldiers' meshes inside visuals/art-eras.js: hidden parts are dropped before trimming, so the budget goes to what can be seen.
# also real beards, a curved neck guard, cheek plates and shoulder bands. usage: remesh.py [out.js] [k=leg_P,...] [t=5200]
import sys,json
V='/home/claude/reycevaneeghen/high-ground/visuals/'
src=open('/home/claude/reycevaneeghen/high-ground/tools/visuals/units_era.py').read(); ARG=sys.argv[1:]; sys.argv=sys.argv[:1]
exec(compile(src[:src.index('import sys\nonly=')],'era','exec'))
import numpy as np,math
from mathutils import Vector
NEED=14; DBG='dbg' in ARG
RAYS=np.random.default_rng(5).normal(size=(64,3)); RAYS/=np.linalg.norm(RAYS,axis=1,keepdims=True)
def cull(ps):
    """drop triangles that no ray can leave: they sit under armour, helmets or sleeves. Joints keep theirs, since they open when a man moves"""
    for q in ps:      # any part whose faces look inward is turned the right way out (both sleeves were)
        t=q['I'].reshape(-1,3); p=q['P'][t]; fn=np.cross(p[:,1]-p[:,0],p[:,2]-p[:,0])
        if ((fn*q['N'][t].mean(1)).sum(1)>0).mean()<.5: q['I']=t[:,::-1].reshape(-1)
    P=[];T_=[];o=0;own=[]
    for i,q in enumerate(ps): t=q['I'].reshape(-1,3); P.append(q['P']); T_.append(t+o); own.append(np.full(len(t),i)); o+=len(q['P'])
    P=np.concatenate(P);T_=np.concatenate(T_);own=np.concatenate(own); B=np.concatenate([q['B'] for q in ps]); gun=B[T_[:,0]][:,BI['weapon']:].sum(1)>.5; bv=BVHTree.FromPolygons([tuple(v) for v in P],[tuple(int(a) for a in t) for t in T_[~gun]])
    A=P[T_]; n=np.cross(A[:,1]-A[:,0],A[:,2]-A[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12; keep=np.ones(len(T_),bool)
    N=np.concatenate([q['N'] for q in ps])[T_].mean(1); n=np.where((n*N).sum(1,keepdims=True)<0,-n,n)
    for i in np.where(~gun)[0]:
        c=A[i].mean(0); got=0
        for p in (c,A[i,0]*.8+c*.2,A[i,1]*.8+c*.2,A[i,2]*.8+c*.2):
            h=RAYS*np.sign(RAYS@n[i])[:,None]
            for d in h[:40]:
                if bv.ray_cast(Vector(p+n[i]*.002),Vector(d),.9)[0] is None: got+=1
        keep[i]=got>=NEED
    M_=A.mean(1); keep|=(np.abs(M_[:,0])>.125)&(np.abs(M_[:,0])<.30)&(M_[:,1]>1.33)&(M_[:,1]<1.60)&(B[T_[:,0]][:,[BI[b] for b in('upperarm_l','upperarm_r','clavicle_l','clavicle_r')]].sum(1)>.12)
    # grow the kept set twice so edges tuck under what covers them
    key=np.unique(np.round(P,4),axis=0,return_inverse=True)[1].reshape(-1)[T_]
    for _ in range(1): on=np.zeros(key.max()+1,bool); on[key[keep].reshape(-1)]=True; keep|=on[key].any(1)
    if DBG: print([(ps[i]['L'],int((own==i).sum()),round(float(keep[own==i].mean()),2)) for i in range(min(16,len(ps)))])
    out=[]
    for i,q in enumerate(ps):
        k=keep[own==i]
        if k.any(): r=dict(q); r['I']=q['I'].reshape(-1,3)[k].reshape(-1); out.append(r)
    return out,keep.mean()
def arcp(rows,a0,a1,n,c,ez,lay,col,bone,team=0,th=.006,wob=None):
    """a curved plate: rows of (radius, height), swept from angle a0 to a1 (0 = front), with real thickness"""
    P=[];I=[];m=len(rows)
    for s in(0,1):
        for i,(r,y) in enumerate(rows):
            for j in range(n+1):
                a=a0+(a1-a0)*j/n; e=1-.06*abs(j/n*2-1)**3; rr=r-(th if s else 0); dy=wob(j/n,i/(m-1)) if wob else 0; P.append((c[0]+math.sin(a)*rr*e,c[1]+y+dy,c[2]+math.cos(a)*rr*ez*e))
    w=n+1
    for s in(0,1):
        for i in range(m-1):
            for j in range(n): a=s*m*w+i*w+j; t=[a,a+1,a+w,a+1,a+w+1,a+w]; I+=t if s else t[::-1]
    def edge(L):
        for a,b in zip(L[:-1],L[1:]): I.extend([a,b,a+m*w,b,b+m*w,a+m*w])
    edge(list(range(w))); edge([(m-1)*w+j for j in range(w)][::-1]); edge([i*w for i in range(m)][::-1]); edge([i*w+n for i in range(m)])
    q=prim(np.array(P),I,lay,col,bone,team); k=np.array([math.sin((a0+a1)/2),0,math.cos((a0+a1)/2)]); T=q['I'].reshape(-1,3)
    pp=q['P'][T]; fn=np.cross(pp[:,1]-pp[:,0],pp[:,2]-pp[:,0]); gn=q['N'][T].mean(1)
    fl=(fn*gn).sum(1)<0; T[fl]=T[fl][:,::-1]; q['I']=T.reshape(-1); return q
PI=math.pi
def galea(crest=0,col=MET,team=1):
    e,z=hx*1.15,hz*1.15; ez=hz/hx; y=ty-.085
    q=[lathe([(.02,.135),(.30,.130),(.52,.116),(.76,.092),(.90,.060),(.99,.022),(1.03,-.018),(1.03,-.034),(1.0,-.036)],(0,y,cz-.004),e,z,'paint',col,'head',0,22,None,-.05),
       arcp([(hx*1.17,-.03),(hx*1.19,-.075),(hx*1.24,-.115)],PI*.60,PI*1.40,12,(0,y,cz-.004),ez,'paint',col,'head'),                                                     # back of the head
       arcp([(hx*1.24,-.113),(hx*1.44,-.128),(hx*1.66,-.150)],PI*.62,PI*1.38,14,(0,y,cz-.004),ez*.98,'paint',col,'head'),                                                  # neck guard
       arcp([(hx*1.215,.018),(hx*1.225,.006),(hx*1.215,-.008)],-PI*.36,PI*.36,12,(0,y,cz-.004),ez,'paint',BRS,'head'),                                                      # brow band
       rod((0,ty+.045,cz-.01),(0,ty+.072,cz-.01),.014,.010,'paint',BRS,'head')]
    for s in(-1,1): q+=[arcp([(hx*1.17,-.03),(hx*1.15,-.075),(hx*1.10,-.125),(hx*1.02,-.165)],s*PI*.27,s*PI*.52,5,(0,y,cz-.002),ez*.98,'paint',col,'head',0,.006,lambda u,v:-.012*math.sin(u*PI)*v)]
    if crest:
        for k in range(13): a=-1.0+k*.17; q.append(box(.030,.105,.040,(0,ty-.085+math.cos(a)*.205,cz-.01+math.sin(a)*.185),'hessian',0xdadada,'head',team,(a,0,0)))
    return q
def shoulder(lay,col,team=0,n=3,w=.15):
    """bands that wrap over the shoulder from chest to back"""
    q=[]
    for s in(-1,1):
        for k in range(n+1):
            x0=.092+.040*k; R0=.136-.005*k-.0030*k*k; yc=1.446-.003*k-.0040*k*k; P=[];I=[];m=9
            for sd in(0,1):
                for u in(0,1,2):
                    for j in range(m): t=(-.95+1.9*j/(m-1))*1.18; r=R0+(.004 if u==1 else 0)-(.006 if sd else 0)-.006*(u==2); P.append((s*(x0+.024*u),yc+r*math.cos(t),-.062+r*1.10*math.sin(t)))
            for sd in(0,1):
                for u in(0,1):
                    for j in range(m-1): a=sd*3*m+u*m+j; I+=[a,a+1,a+m,a+1,a+m+1,a+m]
            for j in range(m-1): a=2*m+j; I+=[a,a+1,a+3*m,a+1,a+3*m+1,a+3*m]
            p=prim(np.array(P),I,lay,col,'clavicle_l' if s>0 else 'clavicle_r',team); T=p['I'].reshape(-1,3); pp=p['P'][T]; c=np.array([s*x0,1.40,-.062]); out=np.where((pp.mean(1)-c)@np.array([0,1.,0])[:,None]>-9,1,1)
            fn=np.cross(pp[:,1]-pp[:,0],pp[:,2]-pp[:,0]); d=pp.mean(1)-c; d[:,0]*=.3; inner=(T.min(1)>=3*m)&(T.max(1)<6*m); want=np.where(inner,-1,1)[:,None]*d; fl=(fn*want).sum(1)<0; T[fl]=T[fl][:,::-1]; p['I']=T.reshape(-1); nn=np.zeros_like(p['P']); pp=p['P'][T]; fn=np.cross(pp[:,1]-pp[:,0],pp[:,2]-pp[:,0])
            for a in range(3): np.add.at(nn,T[:,a],fn)
            p['N']=nn/(np.linalg.norm(nn,axis=1,keepdims=True)+1e-12)
            if k>=2: f=.35*(k-1); b=p['B']; b[:]=0; b[:,BI['clavicle_l' if s>0 else 'clavicle_r']]=1-min(.7,f); b[:,BI['upperarm_l' if s>0 else 'upperarm_r']]=min(.7,f)
            q.append(p)
    return q
_bodyset=bodyset
def bodyset(*a,**k):
    """the same body, without the slab of bare shoulder that used to come through every collar"""
    q=_bodyset(*a,**k)
    for x in q:
        if x['L']==LAY['skin']:
            t=x['I'].reshape(-1,3); c=x['P'][t].mean(1); x['I']=t[(c[:,1]>1.575)|(np.abs(c[:,0])<.066)].reshape(-1)
    return q
def nap(coat=0xe8e8e8,cm=1,br=0xbdb7a6,gait=True,cuf=0xc8322a,g2=0x1c1c1e): return bodyset(coat,cm,leg=br,ll='outfit',feet=(g2 if gait else br,g2,0x141414))
def two(q,s,a,x0=.12,x1=.24):
    f=np.clip((np.abs(q['P'][:,0])-x0)/(x1-x0),0,1)*a; b=q['B']; b[:]=0; b[:,BI['clavicle_l' if s>0 else 'clavicle_r']]=1-f; b[:,BI['upperarm_l' if s>0 else 'upperarm_r']]=f; return q
def epaul(col,fr_=True):
    """a strap that lies along the shoulder, a round pad at its end and a fringe that hangs from it"""
    q=[]
    for s in(-1,1):
        P=[];I=[];n=7
        for sd in(0,1):
            for i in range(n):
                u=i/(n-1); x=.085+.125*u; y=1.572-.004*u-.012*u*u
                for v in(-1,0,1): P.append((s*x,y+(.004 if v==0 else 0)-(.010 if sd else 0),-.065+v*(.030+.016*u)))
        for sd in(0,1):
            for i in range(n-1):
                for v in(0,1): a=sd*3*n+i*3+v; I+=[a,a+1,a+3,a+1,a+4,a+3]
        t=prim(np.array(P),I,'cloth',col,'clavicle_l',0); T=t['I'].reshape(-1,3); pp=t['P'][T]; fn=np.cross(pp[:,1]-pp[:,0],pp[:,2]-pp[:,0])[:,1]; up_=T.max(1)<3*n; fl=np.where(up_,fn<0,fn>0); T[fl]=T[fl][:,::-1]; t['I']=T.reshape(-1); t['N']=np.where(np.arange(len(t['P']))[:,None]<3*n,np.array([[0,1.,0]]),np.array([[0,-1.,0]])); q.append(two(t,s,.75))
        q.append(two(lathe([(.002,.020),(.040,.018),(.066,.008),(.072,-.006)],(s*.212,1.556,-.065),1,1.12,'cloth',col,'clavicle_l',0,14),s,.75))
        if fr_: q.append(two(lathe([(.070,.002),(.077,-.018),(.082,-.060),(.075,-.058)],(s*.212,1.556,-.065),1,1.12,'hessian',col,'clavicle_l',0,18),s,.75))
    return q
def skirt(y0,y1,r0,r1,lay,col,team,n=30,ez=.80,wav=.012,open_=0):
    """follows the thighs, so a man in stride does not step through his own tunic"""
    r1=r1*1.07; q=lathe([(r0,y0),(r0*.72+r1*.28,y0+(y1-y0)*.25),(r0*.45+r1*.55,y0+(y1-y0)*.5),(r0*.2+r1*.8,y0+(y1-y0)*.75),(r1,y1),(r1-.012,y1+.005)],(0,0,ZC(1.0)),1,ez,lay,col,'pelvis',team,n)
    a=np.arctan2(q['P'][:,0],q['P'][:,2]-ZC(1.0)); k=np.clip((y0-q['P'][:,1])/(y0-y1),0,1); w=1+wav/.2*np.sin(a*11)*k*3; q['P'][:,0]*=w; q['P'][:,2]=ZC(1.0)+(q['P'][:,2]-ZC(1.0))*w
    t=np.clip((.985-q['P'][:,1])/.22,0,1)*.90; s=np.clip(q['P'][:,0]/.13+.5,0,1); s=s*s*(3-2*s); B=np.zeros((len(t),len(BONES))); B[:,BI['pelvis']]=1-t; B[:,BI['thigh_l']]=t*s; B[:,BI['thigh_r']]=t*(1-s); q['B']=B; return q
def bascinet(visor=False):
    return [lathe([(.02,.175),(.18,.160),(.34,.138),(.54,.112),(.74,.082),(.92,.045),(1.0,.015),(1.03,-.02),(1.03,-.05)],(0,ty-.085,cz-.006),hx*1.17,hz*1.17,'paint',MET,'head',0,22,lambda a,i,r:(-.07*max(0,-math.cos(a))**.6-.05*abs(math.sin(a)) if i>6 else 0),-.04),
            lathe([(.86,.01),(.98,-.022),(1.22,-.044),(1.64,-.060),(2.08,-.082),(2.40,-.135),(2.36,-.142)],(0,ty-.20,cz-.045),hx*1.0,hz*.84,'hessian',MAIL,'neck_01',0,26)]
def hood(team=1): return [lathe([(.02,.128),(.28,.125),(.50,.118),(.68,.104),(.82,.086),(.94,.058),(1.0,.035),(1.08,-.03),(1.02,-.09)],(0,ty-.085,cz-.016),hx*1.13,hz*1.14,'cloth',0xe0e0e0,'head',team,22,lambda a,i,r:(-.05*max(0,-math.cos(a))**.6+.05*max(0,math.cos(a)) if i>5 else 0),-.12),lathe([(.78,.045),(.98,.0),(1.26,-.030),(1.72,-.052),(2.14,-.082),(2.42,-.150),(2.38,-.158)],(0,ty-.20,cz-.045),hx*1.02,hz*.90,'cloth',0xe0e0e0,'spine_03',team,26)]
def kettle(): return [lathe([(.02,.125),(.24,.121),(.46,.112),(.64,.098),(.78,.08),(.90,.054),(.97,.028),(1.0,.005),(1.26,-.014),(1.52,-.030),(1.54,-.038),(1.0,-.008)],(0,ty-.085,cz-.004),hx*1.14,hz*1.14,'paint',MET,'head',0,26),lathe([(.80,.02),(.98,-.02),(1.24,-.048),(1.62,-.066),(1.98,-.090),(2.2,-.140),(2.16,-.146)],(0,ty-.20,cz-.045),hx*1.0,hz*.86,'cloth',0x8a7a5c,'neck_01',0,24)]
_cloak=cloak
def cloak(*a,**k):
    q=_cloak(*a,**k)
    for x in q: y=x['P'][:,1]; x["P"][:,2]-=.092*np.clip((y-.95)/.12,0,1)*np.clip((1.50-y)/.07,0,1)
    return q
HD=[m for m in prims(sup,'SuperHero_Male')][0]
def whisk(col,kind='full'):
    """a beard cut from the man's own jaw and swelled into hair: moustache, cheeks and chin"""
    t=HD['I'].reshape(-1,3); P=HD['P']; c=P[t].mean(1); x=np.abs(c[:,0]); y=c[:,1]; z=c[:,2]
    lip=(x<.024)&(y>1.617)&(y<1.633)&(z>.085); jaw=(y>1.553)&(y<1.640-.10*np.clip((.070-z)/.09,0,1)*0+.030*np.clip((.060-z)/.05,0,1))&(z>.002)&(x<.085); tash=(y>1.629)&(y<1.645)&(x<.034)&(z>.09)
    neck=(y<1.585)&(z<.045); k=((jaw&~lip&~neck)|tash); q=part(HD,lambda _:k,'thatch',lin(col),0); used=np.unique(q['I']); N=q['N']; p=q['P'].copy(); r=np.random.default_rng(9)
    low=np.clip((1.625-p[:,1])/.06,0,1); fwd=np.clip((p[:,2]-.02)/.07,0,1); g=.007+.017*low*fwd*(1 if kind=='full' else .35); g=g*(1+.22*np.sin(p[:,0]*190)*np.sin(p[:,1]*150)); p+=N*g[:,None]; p[:,1]-=.026*low*fwd*(1 if kind=='full' else .2); p[:,2]+=.004*fwd
    q['P']=p; q['C']=np.tile(lin(col),(len(p),1))*(.85+.3*r.random((len(p),1))); q['L']=LAY['thatch']; return [q]
_hair=hair
def hair(col,beard=True,long=True,hat=False):
    k0=1 if hat else 3; pr=[(.80,.080),(.97,.036),(1.03,-.02),(1.0,-.055)] if hat else [(.02,.118),(.30,.114),(.48,.108),(.66,.095),(.80,.080),(.91,.060),(.99,.032),(1.03,-.015),(1.02,-.05),(.99,-.075)]
    k1=1 if hat else 6; ex=1.02 if hat else 1.075; r=np.random.default_rng(4)
    q=[lathe(pr,(0,ty-.085,cz-.012),hx*ex,hz*(ex+.01),'thatch',col,'head',0,22,lambda a,i,_:(-.09*max(0,-math.cos(a))**.7+.040*max(0,math.cos(a)) if i>k1 else 0),-.06)]; p=q[0]['P']; p+=q[0]['N']*(.004*np.sin(p[:,0]*170+p[:,2]*60))[:,None]
    if long: q+=[arcp([(hx*1.10,-.03),(hx*1.17,-.10),(hx*1.14,-.17),(hx*1.02,-.215)],PI*.56,PI*1.44,12,(0,ty-.085,cz-.012),hz/hx,'thatch',col,'head',0,.02,lambda u,v:-.018*v*math.sin(u*31))]
    if beard: q+=whisk(col)
    return q
def smooth_ao(d_build):
    return d_build
bs=bsrc.replace("ao=np.array(ao);","ao=np.array(ao,float); _k=cKDTree(np.c_[P[f],N[f]*.03]); _q=_k.query(np.c_[P[f],N[f]*.03],k=min(9,len(f)))[1]; ao=ao[_q].mean(1); ao=ao[_q].mean(1); ao=.22+.78*ao;")
exec(compile(bs,'build2','exec'))
if __name__=='__main__':
    o=[a for a in ARG if a.endswith('.js')]; out=o[0] if o else V+'art-eras.js'; ks=[a[2:].split(',') for a in ARG if a.startswith('k=')]; t0=int(([a[2:] for a in ARG if a.startswith('t=')] or ['5200'])[0]); s=open(V+'art-eras.js' if not o else out).read(); i,j=s.index('{'),s.rindex(')'); d=json.loads(s[i:j])
    for k in (ks[0] if ks else list(DEF)):
        b,w=DEF[k]; ps=b()+(w() if w else []); n0=sum(len(q['I'])//3 for q in ps); ps,f=cull(ps); n1=sum(len(q['I'])//3 for q in ps)
        reset(); m=[build(ps,t,ws if w else 0) for t,ws in((t0,.13),(1350,.10),(500,.12))]; d['mesh'][k]=m; print(k,'source',n0,'seen',n1,'->',[(x['t'],x['n']) for x in m],flush=True)
    open(out,'w').write(s[:i]+json.dumps(d,separators=(',',':'))+s[j:]); print('MB',round(len(s)/1e6,2),'->',round((i+len(json.dumps(d,separators=(',',':')))+len(s)-j)/1e6,2))
