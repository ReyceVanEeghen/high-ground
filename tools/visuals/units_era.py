# Roman, medieval and Napoleonic soldiers: same CC0 body and clips as units.py, gear modelled here. -> build/units/eras.json
import re
src=open('/home/claude/work/bl/units.py').read(); src=src[:src.index("K_={'rifleP'")]
src=src.replace("'weapon']\nBI=","'weapon','string','arrow']\nBI=")
exec(compile(src,'units_head','exec'))
full=open('/home/claude/work/bl/units.py').read()
bsrc=full[full.index('def build(ps'):full.index("reset(); out=")].replace("gun=B[:,BI['weapon']]>.5","gun=B[:,BI['weapon']:].sum(1)>.5").replace("b[f][:,BI['weapon']]>.5","b[f][:,BI['weapon']:].sum(1)>.5")
exec(compile(bsrc,'build','exec'))
arms=ms['Male_Peasant_Arms']; NONE=-1
def wild(P,U): return np.ones(len(P))
def bodyset(tun=0xe8e8e8,tm=1,leg=0xb8b4a8,lm=0,ll='outfit',feet=(0xb0ab9c,0x7d7256,0x3a2a1e),bare=False,short=False,slv=None,sm=None,sl='cloth',skin=0xc08a68,tl='outfit'):
    q=[]; sk=lin(skin)
    for m in ms['Male_Peasant_Body']:
        if 'Regular' in m['mat']['name']: continue
        q.append(part(m,lambda c:np.abs(c[:,0])<.215,tl,lin(tun),tm))
    for m in ms['Male_Peasant_Legs']: q.append(part(m,yes,'none' if bare else ll,sk if bare else lin(leg),0 if bare else lm))
    for m in ms['Male_Peasant_Feet']: q.append(part(m,yes,'outfit',lambda P,U:np.where((P[:,1]>.30)[:,None],lin(feet[0]) if not bare else sk*.62,np.where((P[:,1]>.14)[:,None],lin(feet[1]) if not bare else sk*.62,lin(feet[2]))),0))
    for m in arms:
        if 'Regular' in m['mat']['name']: q.append(part(m,lambda c:np.abs(c[:,0])>.655,'none',sk,0))
    for nm in('SuperHero_Male','Eyes'):
        for m in prims(sup,nm): q.append(part(m,lambda c:c[:,1]>1.505,'skin' if nm!='Eyes' else 'none',np.array([.8,.8,.8]) if nm!='Eyes' else np.array([.05,.04,.035]),0))
    sc=lin(slv if slv is not None else tun); sM=tm if sm is None else sm
    for s in(1,-1):
        a=sleeve(s); a['L']=LAY.get(sl,-1); a['C']=np.tile(sc,(len(a['P']),1)); a['M'][:]=sM
        if short:
            t=a['I'].reshape(-1,3); far=np.abs(a['P'][t][:,:,0]).mean(1)>.37; b=dict(a); b['P']=a['P'].copy(); ce=np.array([0,1.455,-.067]); r=b['P'][:,1:]-ce[1:]; b['P'][:,1:]=ce[1:]+r*np.array([.83,.80]); b['L']=NONE; b['C']=np.tile(sk,(len(a['P']),1)); b['M']=np.zeros(len(a['P'])); b['I']=t[far|(np.abs(a['P'][t][:,:,0]).mean(1)>.32)].reshape(-1); a=dict(a); a['I']=t[~far].reshape(-1); q+=[a,b]
        else: q.append(a)
    return q
ZC=lambda y:(fr(y)+bk(y))/2
def skirt(y0,y1,r0,r1,lay,col,team,n=18,ez=.74,wav=.012,open_=0):
    f=lambda a,i,r:0
    q=lathe([(r0,y0),(r0*.6+r1*.4,(y0*2+y1)/3),(r0*.25+r1*.75,(y0+2*y1)/3),(r1,y1),(r1-.012,y1+.005)],(0,0,ZC(1.0)),1,ez,lay,col,'pelvis',team,n)
    a=np.arctan2(q['P'][:,0],q['P'][:,2]-ZC(1.0)); k=np.clip((y0-q['P'][:,1])/(y0-y1),0,1); w=1+wav/.2*np.sin(a*9)*k*4; q['P'][:,0]*=w; q['P'][:,2]=ZC(1.0)+(q['P'][:,2]-ZC(1.0))*w
    t=np.clip((.95-q['P'][:,1])/.30,0,1)*.62; s=np.clip(q['P'][:,0]/.18+.5,0,1); B=np.zeros((len(t),len(BONES))); B[:,BI['pelvis']]=1-t; B[:,BI['thigh_l']]=t*s; B[:,BI['thigh_r']]=t*(1-s); q['B']=B; return q
def belt(y=1.0,col=0x4a3020,h=.05,lay='leather',r=.176,buckle=0xb08d3a): return [lathe([(r,y-h/2),(r+.006,y),(r,y+h/2)],(0,0,ZC(y)),1,.76,lay,col,'spine_01',0,16),box(.05,h*1.05,.014,(0,y,fr(y)+.026),'paint',buckle,'spine_01')]
def cuirass(y0,y1,bands,lay,col,team=0,r=.196,ez=.78):
    out=[]; n=len(bands) if isinstance(bands,list) else bands; h=(y1-y0)/n
    for i in range(n):
        y=y0+i*h; yy=y+h/2; f=1+.05*math.sin((yy-1.0)/.45*3.1); bn='spine_02' if yy<1.2 else 'spine_03'; out.append(lathe([(r*f-.004,y+h*1.06),(r*f+.006,y+h*.8),(r*f+.008,y+h*.1),(r*f-.004,y)],(0,0,ZC(min(yy,1.36))),1,ez,lay,col,bn,team,16))
    return out
def shoulder(lay,col,team=0,n=3,w=.15):
    q=[]
    for s in(-1,1):
        for k in range(n): q.append(box(w-.02*k,.022,.23-.02*k,(s*(.135+.045*k),1.515-.018*k-.006*k*k,-.06),lay,col,'clavicle_l' if s>0 else 'clavicle_r',team,(0,0,-s*(.18+.22*k))))
    return q
def hair(col,beard=True,long=True,hat=False):
    pr=[(.80,.080),(.97,.036),(1.03,-.02),(1.0,-.055)] if hat else [(.02,.118),(.48,.108),(.80,.080),(.97,.036),(1.03,-.02),(1.0,-.055)]
    k0=1 if hat else 3; ex=1.02 if hat else 1.09
    q=[lathe(pr,(0,ty-.085,cz-.012),hx*ex,hz*(ex+.01),'thatch',col,'head',0,14,lambda a,i,r:(-.09*max(0,-math.cos(a))**.7+.035*max(0,math.cos(a)) if i>k0 else 0),-.06)]
    if long: q+=[box(.15,.16,.05,(0,ty-.235,cz-hz*1.02),'thatch',col,'head',0,(.12,0,0))]
    if beard: q+=[box(.105,.10,.055,(0,ty-.262,cz+hz*.83),'thatch',col,'head',0,(-.25,0,0)),box(.05,.06,.04,(0,ty-.325,cz+hz*.86),'thatch',col,'head',0,(-.2,0,0))]
    return q
MET=0xb4b9bc; BRS=0xc0973f
def galea(crest=0,col=MET,team=1):
    e,z=hx*1.15,hz*1.15; q=[lathe([(.02,.135),(.46,.122),(.76,.092),(.95,.045),(1.02,-.005),(1.03,-.03),(1.0,-.034)],(0,ty-.085,cz-.004),e,z,'paint',col,'head',0,16,None,-.05),box(.21,.012,.13,(0,ty-.215,cz-hz*1.42),'paint',col,'head',0,(.5,0,0)),box(.22,.10,.014,(0,ty-.17,cz-hz*1.14),'paint',col,'head',0,(.1,0,0)),box(.21,.016,.05,(0,ty-.098,cz+hz*1.16),'paint',BRS,'head',0,(-.1,0,0)),rod((0,ty+.045,cz-.01),(0,ty+.072,cz-.01),.014,.010,'paint',BRS,'head')]
    for s in(-1,1): q+=[box(.014,.125,.075,(s*hx*1.03,ty-.20,cz+.028),'paint',col,'head',0,(-.1,0,s*.10))]
    if crest:
        for k in range(9): a=-.95+k*.24; q.append(box(.035,.105,.052,(0,ty-.085+math.cos(a)*.205,cz-.01+math.sin(a)*.185),'hessian',0xdadada,'head',team,(a,0,0)))
    return q
def scutum(w=.64,h=1.04,lay='paint'):
    P=[];I=[];nx,nz=7,5
    for side in(0,1):
        for j in range(nz):
            for i in range(nx): x=(i/(nx-1)-.5)*w; z=(j/(nz-1)-.5)*h; P.append((x,-.30*(x/w*2)**2*.42-(.018 if side else 0),z))
    for sd in(0,1):
        o=sd*nx*nz
        for j in range(nz-1):
            for i in range(nx-1): a=o+j*nx+i; t=[a,a+nx,a+1,a+1,a+nx,a+nx+1]; I+=t if not sd else t[::-1]
    c=np.array([.56,1.565,-.02]); q=[prim(np.array(P)+c,I,lay,0xe8e8e8,'lowerarm_l',1)]; y=lambda x:-.30*(x/w*2)**2*.42
    for s in(-1,1): q+=[box(.02,.03,h,(c[0]+s*w/2,c[1]+y(w/2),c[2]),'plate',BRS,'lowerarm_l',0)]
    for s in(-1,1):
        for k in range(4): x=(k-1.5)*w/4; q.append(box(w/4+.012,.028,.022,(c[0]+x,c[1]+y(x)+.0,c[2]+s*h/2),'plate',BRS,'lowerarm_l',0,(0,0,math.atan2(y(x+.01)-y(x-.01),.02))))
    q+=[lathe([(.002,.078),(.05,.066),(.082,.03),(.095,.006),(.13,.004)],(c[0],c[1],c[2]),1,1,'plate',MET,'lowerarm_l',0,12),box(.016,.012,h*.72,(c[0],c[1]+.006,c[2]),'plate',BRS,'lowerarm_l')]
    for s in(-1,1): q+=[box(w*.36,.010,.018,(c[0]+s*w*.2,c[1]-.012,c[2]+t*h*.2),'plate',BRS,'lowerarm_l',0,(0,s*t*.7,-s*.16)) for t in(-1,1)]
    for x in q:
        if x['L']==LAY['plate']: x['C']=np.minimum(x['C']*1.1,1.9)
    return q
def roundsh(r=.36,team=1,boss=MET,rim=0x5a4a34,col=0xe8e8e8):
    c=(.56,1.555,-.03); return [lathe([(.001,.045),(r*.5,.034),(r*.96,.004),(r,-.006),(r*.97,-.016),(.001,.022)],c,1,1,'paint',col,'lowerarm_l',team,18),lathe([(r*.95,.012),(r*1.02,.004),(r*1.02,-.014),(r*.96,-.016)],c,1,1,'leather',rim,'lowerarm_l',0,18),lathe([(.002,.105),(.045,.092),(.072,.06),(.082,.044)],c,1,1,'paint',boss,'lowerarm_l',0,10)]
def kitesh():
    c=np.array([.56,1.560,.02]); out=[(0,.36),(.17,.34),(.27,.24),(.29,.08),(.24,-.16),(.14,-.40),(0,-.62)]; ring=[(x,z) for x,z in out]+[(-x,z) for x,z in out[-2:0:-1]]; n=len(ring); P=[(0,.05,-.02)]+[(x*.55,.04-.5*(x*.55)**2,z*.55-.01) for x,z in ring]+[(x,.02-.9*x*x,z) for x,z in ring]; I=[]
    for j in range(n): k=(j+1)%n; I+=[0,1+j,1+k,1+j,1+n+j,1+k,1+k,1+n+j,1+n+k]
    P=np.array(P); bP=P.copy(); bP[:,1]-=.03; I=np.array(I).reshape(-1,3); f=prim(P+c,I,'paint',0xe8e8e8,'lowerarm_l',1)
    if f['N'][:,1].mean()<0: f['N']=-f['N']; f['I']=f['I'].reshape(-1,3)[:,::-1].reshape(-1)
    b=prim(bP+c,I[:,::-1],'paint',0xd8bd92,'lowerarm_l',0)
    if b['N'][:,1].mean()>0: b['N']=-b['N']; b['I']=b['I'].reshape(-1,3)[:,::-1].reshape(-1)
    q=[f,b,box(.055,.012,.80,(c[0],c[1]+.050,c[2]-.10),'cloth',0xe9e2cf,'lowerarm_l'),box(.46,.012,.055,(c[0],c[1]+.042,c[2]+.10),'cloth',0xe9e2cf,'lowerarm_l')]
    for j in range(n): x0,z0=ring[j]; x1,z1=ring[(j+1)%n]; q.append(rod((c[0]+x0,c[1]+.016-.9*x0*x0,c[2]+z0),(c[0]+x1,c[1]+.016-.9*x1*x1,c[2]+z1),.011,.011,'leather',0x4a3626,'lowerarm_l',n=4))
    return q
def sword(L=.5,w=.05,gr=BRS,tip=.1,guard=.1,pom=.026): return wep([box(w,.012,L-tip,(0,0,.08+(L-tip)/2),'paint',0xc4cacd,'weapon',0,(0,0,0),.4),box(w*.62,.010,tip,(0,0,.08+L-tip/2),'paint',0xc4cacd,'weapon',0,(0,0,0),.45),box(guard,.026,.026,(0,0,.065),'paint',gr,'weapon'),rod((0,0,-.05),(0,0,.06),.015,.016,'leather',0x3a2a1e,'weapon',0,6),rod((0,0,-.085),(0,0,-.045),pom,pom*.8,'paint',gr,'weapon',0,8)])
def spear(L=2.1,back=.75,r=.0135,pen=False,head=.2):
    q=[rod((0,0,-back),(0,0,L-back),r,r*.85,'planks',0xd8b48a,'weapon',0,6),rod((0,0,L-back-.02),(0,0,L-back+head*.4),.014,.024,'paint',0xc4cacd,'weapon',0,6),rod((0,0,L-back+head*.4),(0,0,L-back+head),.024,.002,'paint',0xc4cacd,'weapon',0,6)]
    if pen: q+=[box(.006,.16,.30,(0,-.07,L-back-.22),'cloth',0xe8e8e8,'weapon',1)]
    return wep(q)
def bow(h=.62,col=0x8a6238):
    q=[]; pts=[(0,0,.02),(0,h*.35,.015),(0,h*.68,-.04),(0,h*.9,-.10),(0,h,-.15)]
    for s in(1,-1):
        for k in range(4): a,b=pts[k],pts[k+1]; q.append(rod((0,s*a[1],a[2]),(0,s*b[1],b[2]),.017-.003*k,.014-.003*k,'planks',col,'weapon',0,6))
        r=rod((0,s*h,-.15),(0,0,0),.0035,.0035,'none',0xe9e2cf,'weapon',0,3); top=np.abs(r['P'][:,1])>h*.5; B=np.zeros((len(top),len(BONES))); B[top,BI['weapon']]=1; B[~top,BI['string']]=1; r['B']=B; q.append(r)
    q+=[rod((0,-.05,.02),(0,.05,.02),.021,.021,'leather',0x4a3020,'weapon',0,6)]
    ar=[rod((0,0,0),(0,0,.72),.0055,.0055,'planks',0xe0c49a,'arrow',0,4),rod((0,0,.72),(0,0,.77),.011,.002,'paint',0x9aa0a4,'arrow',0,4),box(.034,.003,.09,(0,0,.06),'cloth',0xe9e2cf,'arrow'),box(.003,.034,.09,(0,0,.06),'cloth',0xe9e2cf,'arrow')]
    return q+ar
def quiver(x=.07,col=0x5a3d24):
    z=bk(1.28)-.06; a,b=np.array([-x-.03,1.08,z]),np.array([x+.06,1.50,z-.02]); d=(b-a)/np.linalg.norm(b-a); q=[rod(a,b,.048,.056,'leather',col,'spine_03',0,10)]; rr=np.random.default_rng(2)
    for k in range(6): o=np.array([rr.uniform(-.03,.03),0,rr.uniform(-.03,.03)]); q+=[rod(b+o,b+o+d*.12,.005,.005,'planks',0xe0c49a,'spine_03',n=3),box(.03,.07,.004,tuple(b+o+d*.10),'cloth',0xe9e2cf,'spine_03')]
    q+=[strip([(.10,1.02,fr(1.03)+.016),(.02,1.2,fr(1.2)+.016),(-.06,1.36,fr(1.36)+.016),(-.12,1.49,-.03)],.03,'leather',0x4a3020,['spine_01','spine_02','spine_03','spine_03'])]; return q
def cloak(col=0xe0e0e0,team=1,y1=.62,w=.21,lay='cloth'):
    P=[];I=[];rows=7;n=7;B=[]
    for i in range(rows):
        t=i/(rows-1); y=1.50-(1.50-y1)*t
        for j in range(n): a=j/(n-1)*2-1; P.append((a*w*(1+.28*t),y,(bk(max(min(y,1.45),1.0))-.035-.10*t+.05*a*a+.018*math.sin(j*2.1+i*.4)*t))); b=np.zeros(len(BONES)); k=np.clip((1.2-y)/.35,0,1); b[BI['spine_03']]=1-k; b[BI['pelvis']]=k; B.append(b)
    for i in range(rows-1):
        for j in range(n-1): a=i*n+j; I+=[a,a+1,a+n,a+1,a+n+1,a+n]
    q=prim(P,I,lay,col,'spine_03',team); 
    if q['N'][:,2].mean()>0: q['N']=-q['N']; q['I']=q['I'].reshape(-1,3)[:,::-1].reshape(-1)
    q['B']=np.array(B); r=dict(q); r['P']=q['P']+np.array([0,0,.012]); r['N']=-q['N']; r['I']=q['I'].reshape(-1,3)[:,::-1].reshape(-1); r['C']=q['C']*.6; return [q,r]
def xbow(): return wep([box(.045,.05,.62,(0,.0,.12),'planks',0xd0a070,'weapon'),box(.40,.022,.03,(-.0,.015,.40),'paint',0x4a4f52,'weapon'),box(.17,.02,.026,(.26,.015,.365),'paint',0x4a4f52,'weapon',0,(0,.42,0)),box(.17,.02,.026,(-.26,.015,.365),'paint',0x4a4f52,'weapon',0,(0,-.42,0)),rod((.335,.018,.33),(0,.03,.16),.004,.004,'none',0xe9e2cf,'weapon',0,3),rod((-.335,.018,.33),(0,.03,.16),.004,.004,'none',0xe9e2cf,'weapon',0,3),rod((0,.034,.16),(0,.034,.46),.006,.006,'planks',0xe0c49a,'weapon',0,4),rod((-.03,.0,.46),(.03,.0,.46),.012,.012,'paint',0x3a3f42,'weapon',0,5),box(.02,.06,.10,(0,-.045,-.06),'paint',0x3a3f42,'weapon',0,(.5,0,0))])
def musket(bay=True,L=1.08,br=True):
    q=[box(.045,.095,.30,(0,-.035,-.28),'planks',0xc08a5a,'weapon',0,(-.16,0,0)),box(.036,.05,.30,(0,.0,-.02),'planks',0xc08a5a,'weapon',0,(-.05,0,0)),rod((0,.008,.1),(0,.012,L-.16),.019,.015,'planks',0xc08a5a,'weapon',0,6),rod((0,.032,.06),(0,.032,L),.0115,.0095,'paint',0xaeb4b8 if br else 0x4a3a30,'weapon',0,8),box(.012,.045,.11,(.024,.02,.05),'paint',0x9aa0a4,'weapon'),box(.010,.05,.02,(.026,.055,.03),'paint',0x9aa0a4,'weapon',0,(.4,0,0)),box(.014,.03,.08,(0,-.045,.02),'paint',BRS,'weapon')]+[rod((0,.018,z),(0,.018,z+.025),.021,.021,'paint',BRS,'weapon',0,8) for z in(.42,.72)]
    if bay: q+=[rod((.018,.03,L-.04),(.018,.03,L+.40),.009,.002,'paint',0xc4cacd,'weapon',0,4)]
    return wep(q)
def shako(col=0x1c1d1f,plume=0xc8322a,h=.16,pt=0,flare=1.10):
    e,z=hx*1.10,hz*1.08; y=ty-.10; q=[lathe([(.02,h),(1.06*flare,h),(1.07*flare,h-.014),(1.0,.02),(1.0,-.012),(.97,-.014)],(0,y,cz),e,z,'leather',col,'head',0,16),box(.16,.010,.075,(0,y+.002,cz+hz*1.30),'paint',0x101112,'head',0,(.32,0,0)),lathe([(1.015,.028),(1.02,.018),(1.01,.0)],(0,y,cz),e,z,'leather',0x3a2c20,'head',0,16),box(.065,.07,.012,(0,y+.075,cz+hz*1.14),'paint',BRS,'head'),rod((-hx*1.0,y,cz+.02),(0,ty-.275,cz+hz*.72),.006,.006,'paint',BRS,'head',n=4),rod((hx*1.0,y,cz+.02),(0,ty-.275,cz+hz*.72),.006,.006,'paint',BRS,'head',n=4)]
    if plume is not None: q+=[lathe([(.002,.14),(.02,.12),(.026,.06),(.018,0)],(0,y+h-.02,cz+hz*1.12),1,1,'hessian',plume,'head',pt,8)]
    q+=[rod((-hx*1.12,y+h*.8,cz+.06),(0,y+h*.42,cz+hz*1.2),.006,.006,'cloth',0xf0ece0,'head',n=4),rod((hx*1.12,y+h*.8,cz+.06),(0,y+h*.42,cz+hz*1.2),.006,.006,'cloth',0xf0ece0,'head',n=4)]; return q
def bearskin(pl=0xc0392b,pt=0): return [lathe([(.02,.30),(.55,.292),(.88,.25),(1.03,.17),(1.05,.08),(1.0,.0),(.96,-.03)],(0,ty-.10,cz),hx*1.16,hz*1.16,'hessian',0x2a2320,'head',0,14,lambda a,i,r:.012*math.sin(a*5+i*2)),box(.10,.085,.012,(0,ty-.03,cz+hz*1.19),'paint',BRS,'head',0,(-.06,0,0)),lathe([(.002,.17),(.022,.15),(.026,.06),(.014,0)],(hx*1.12,ty+.02,cz+.01),1,1,'hessian',pl,'head',pt,8),rod((-hx*1.0,ty-.11,cz+.02),(0,ty-.275,cz+hz*.72),.007,.007,'paint',BRS,'head',n=4),rod((hx*1.0,ty-.11,cz+.02),(0,ty-.275,cz+hz*.72),.007,.007,'paint',BRS,'head',n=4)]
def crossbelts(col=0xece6d6,both=True,plate=True):
    q=[]
    for s in((1,-1) if both else(1,)):
        q+=[strip([(s*.15,.99,fr(1.03)+.012),(s*.085,1.12,fr(1.12)+.018),(s*.0,1.24,fr(1.24)+.020),(-s*.085,1.37,fr(1.37)+.018),(-s*.13,1.495,-.03)],.048,'leather',col,['spine_01','spine_02','spine_02','spine_03','spine_03']),strip([(s*.15,.99,bk(1.03)-.012),(s*.08,1.14,bk(1.14)-.018),(-s*.02,1.28,bk(1.28)-.018),(-s*.13,1.495,-.06)],.048,'leather',col,['spine_01','spine_02','spine_03','spine_03'],)]
    if plate: q+=[box(.05,.06,.012,(0,1.24,fr(1.24)+.030),'paint',BRS,'spine_02')]
    return q
def tails(col,team,turn=0xe8e2d0):
    q=[]
    for s in(-1,1): q+=[box(.135,.40,.018,(s*.075,.80,bk(1.0)-.035),'cloth',col,'pelvis',team,(.10,s*.12,s*.02)),box(.05,.15,.022,(s*.115,.68,bk(1.0)-.052),'cloth',turn,'pelvis',0,(.10,s*.12,s*.25))]
    return q
def lapel(col,team=0): return [box(.17,.34,.016,(0,1.25,fr(1.25)+.010),'cloth',col,'spine_02',team,(-.08,0,0))]+[box(.016,.016,.010,(s*.066,1.12+k*.062,fr(1.2)+.024),'paint',BRS,'spine_02') for s in(-1,1) for k in range(5)]
def epaul(col,fr_=True): return [box(.13,.026,.12,(s*.195,1.535,-.065),'cloth',col,'clavicle_l' if s>0 else 'clavicle_r',0,(0,0,-s*.22)) for s in(-1,1)]+([box(.03,.05,.14,(s*.262,1.502,-.065),'hessian',col,'upperarm_l' if s>0 else 'upperarm_r',0) for s in(-1,1)] if fr_ else [])
def collar(col,team=0): return [lathe([(.078,.05),(.084,.02),(.10,-.01)],(0,1.515,-.065),1,.95,'cloth',col,'neck_01',team,12)]
def cuffs(col,team=0): return [rod((s*.60,1.455,-.068),(s*.665,1.455,-.068),.058,.054,'cloth',col,'lowerarm_l' if s>0 else 'lowerarm_r',team,10) for s in(-1,1)]
def knap(): z=bk(1.28)-.075; return [box(.30,.28,.13,(0,1.27,z),'leather',0x7a5a3a,'spine_03'),rod((-.18,1.45,z),(.18,1.45,z),.058,.058,'cloth',0x9a968a,'spine_03',0,10)]+[box(.024,.30,.145,(s*.09,1.275,z),'leather',0xd8d0bc,'spine_03') for s in(-1,1)]
def cart(): return [box(.18,.13,.07,(-.10,.90,bk(1.0)-.065),'leather',0x1c1b1a,'pelvis',0,(0,0,0)),box(.05,.04,.01,(-.10,.90,bk(1.0)-.103),'paint',BRS,'pelvis'),box(.15,.15,.06,(.18,.89,-.07),'hessian',0xd9d2c0,'pelvis',0,(0,1.3,0)),rod((-.17,.96,-.10),(-.19,.60,-.14),.016,.013,'leather',0x1c1b1a,'pelvis',0,6)]
MAIL=0x9aa0a4
def bascinet(visor=False): 
    q=[lathe([(.02,.175),(.30,.145),(.66,.10),(.93,.045),(1.02,-.01),(1.03,-.05)],(0,ty-.085,cz-.006),hx*1.17,hz*1.17,'paint',MET,'head',0,16,lambda a,i,r:(-.07*max(0,-math.cos(a))**.6-.05*abs(math.sin(a)) if i>4 else 0),-.04),lathe([(.80,.0),(.98,-.06),(1.35,-.13),(1.75,-.165)],(0,ty-.20,cz-.02),hx*1.1,hz*1.1,'hessian',MAIL,'neck_01',0,14)]
    return q
def greathelm(): y=ty-.085; return [lathe([(.02,.115),(.80,.11),(.98,.095),(1.04,.02),(1.06,-.10),(1.0,-.20),(.97,-.205)],(0,y,cz),hx*1.22,hz*1.24,'paint',MET,'head',0,16),box(.19,.014,.012,(0,y+.0,cz+hz*1.28),'none',0x08090a,'head'),box(.018,.24,.012,(0,y-.05,cz+hz*1.31),'paint',BRS,'head'),box(.20,.020,.012,(0,y+.026,cz+hz*1.27),'paint',BRS,'head')]+[box(.008,.008,.012,(s*(.035+.022*i),y-.075-.022*j,cz+hz*1.27),'none',0x08090a,'head') for s in(-1,1) for i in range(2) for j in range(3)]
def kettle(): return [lathe([(.02,.125),(.46,.112),(.78,.08),(.96,.035),(1.0,.005),(1.52,-.030),(1.54,-.038),(1.0,-.008)],(0,ty-.085,cz-.004),hx*1.14,hz*1.14,'paint',MET,'head',0,16),lathe([(.80,.0),(.98,-.06),(1.30,-.13),(1.65,-.16)],(0,ty-.20,cz-.02),hx*1.1,hz*1.1,'cloth',0x8a7a5c,'neck_01',0,12)]
def hood(team=1): return [lathe([(.02,.128),(.50,.118),(.82,.086),(1.0,.035),(1.08,-.03),(1.02,-.09)],(0,ty-.085,cz-.016),hx*1.13,hz*1.14,'cloth',0xe0e0e0,'head',team,14,lambda a,i,r:(-.05*max(0,-math.cos(a))**.6+.05*max(0,math.cos(a)) if i>3 else 0),-.12),lathe([(.78,.02),(1.0,-.05),(1.55,-.12),(2.15,-.175)],(0,ty-.20,cz-.02),hx*1.1,hz*1.15,'cloth',0xe0e0e0,'spine_03',team,14)]
def greaves(lay='paint',col=MET): return [lathe([(.062,.0),(.068,-.10),(.056,-.26)],(s*abs(REST[RN['calf_l']][0,3]),REST[RN['calf_l']][1,3]+.0,REST[RN['calf_l']][2,3]+.004),1,1.1,lay,col,'calf_l' if s>0 else 'calf_r',0,10) for s in(-1,1)]+[lathe([(.002,.05),(.04,.035),(.05,.0),(.04,-.035)],(s*abs(REST[RN['calf_l']][0,3]),REST[RN['calf_l']][1,3]+.01,REST[RN['calf_l']][2,3]+.055),1,.7,lay,col,'calf_l' if s>0 else 'calf_r',0,8) for s in(-1,1)]
def baldric(): return [strip([(-.15,.98,fr(1.03)+.014),(-.05,1.14,fr(1.14)+.016),(.05,1.30,fr(1.30)+.016),(.125,1.49,-.03)],.034,'leather',0x4a3020,['spine_01','spine_02','spine_03','spine_03'])]
def scab(L=.55,x=.185,col=0x5a2a1c): return [rod((x,.97,-.04),(x+.03,.97-L,-.16),.026,.020,'leather',col,'pelvis',0,6),rod((x+.028,.97-L+.03,-.155),(x+.032,.97-L-.02,-.165),.024,.016,'paint',BRS,'pelvis',0,6)]
def ptery(team=0): return [box(.042,.17,.012,((k-3.5)*.047,.86,fr(1.0)+.030-.0035*(k-3.5)**2),'leather',0x7a5236,'pelvis',0,(-.12,(k-3.5)*.16,0)) for k in range(8)]+[box(.02,.02,.012,((k-3.5)*.047,.80,fr(1.0)+.045-.0035*(k-3.5)**2),'paint',BRS,'pelvis') for k in range(8)]
sand=(0x6a4a30,0x6a4a30,0x4a3222); WR=dict(bare=True,short=True,feet=sand); SKe=0xcf9a78
wb=lambda tun=0xcfcfcf:bodyset(tun,.85,leg=0x6b5a42,ll='hessian',feet=(0x6b5a42,0x7a6548,0x43301f),short=True,skin=SKe)
gam=lambda:bodyset(0xb8a47c,0,leg=0x6a5d4a,feet=(0x6a5d4a,0x4a3a2a,0x3a2a1e),slv=0xb8a47c)
mailb=lambda leg=MAIL:bodyset(MAIL,0,leg=leg,ll='hessian',feet=(MAIL,0x8a8f92,0x6a6e70),slv=MAIL,sl='hessian',tl='hessian')
def nap(coat=0xe8e8e8,cm=1,br=0xbdb7a6,gait=True,cuf=0xc8322a,g2=0x1c1c1e): return bodyset(coat,cm,leg=br,ll='outfit',feet=(g2 if gait else br,g2,0x141414))
DEF={
 'leg_P':(lambda:bodyset(0xe0e0e0,1,**WR)+[skirt(1.0,.60,.172,.225,'cloth',0xe0e0e0,1)]+cuirass(1.02,1.44,5,'paint',MET)+shoulder('paint',MET)+[box(.10,.05,.012,(0,1.43,fr(1.4)+.03),'paint',BRS,'spine_03')]+belt()+ptery()+galea()+scutum()+scab(.46,-.185),lambda:sword(.48,.052)),
 'leg_E':(lambda:wb()+[skirt(1.0,.66,.172,.22,'cloth',0xcfcfcf,.85)]+belt(1.0,0x4a3020,.055)+hair(0x5e4024,hat=True)+[lathe([(.02,.165),(.40,.135),(.75,.092),(.96,.034),(1.0,-.012)],(0,ty-.085,cz-.004),hx*1.22,hz*1.22,'paint',0x9aa0a4,'head',0,14),lathe([(1.0,.016),(1.07,.0),(1.0,-.022)],(0,ty-.092,cz-.004),hx*1.22,hz*1.22,'paint',BRS,'head',0,14)]+cloak(0xa8a8a8,.7,.72)+roundsh(.40)+[lathe([(.085,.012),(.092,.0),(.085,-.012)],(0,1.50,-.06),1,.95,'paint',BRS,'spine_03',0,12)],lambda:sword(.68,.055,0x8a7a5a,.12,.13)),
 'archer_P':(lambda:bodyset(0xe0e0e0,1,**WR)+[skirt(1.0,.60,.172,.222,'cloth',0xe0e0e0,1)]+cuirass(1.02,1.42,4,'hessian',MAIL,0,.188)+belt()+[lathe([(.02,.20),(.28,.16),(.66,.105),(.95,.045),(1.02,-.01),(1.0,-.03)],(0,ty-.085,cz-.004),hx*1.15,hz*1.15,'paint',MET,'head',0,14),box(.20,.10,.012,(0,ty-.18,cz-hz*1.12),'hessian',MAIL,'head')]+quiver(),lambda:bow(.60)),
 'archer_E':(lambda:wb(0xb8b8b8)+[skirt(1.0,.68,.172,.22,'cloth',0xb8b8b8,.85)]+belt()+hair(0x3e2a1a)+quiver(),lambda:bow(.60,0x7a5a3a)),
 'velite_P':(lambda:bodyset(0xe0e0e0,1,**WR)+[skirt(1.0,.60,.172,.222,'cloth',0xe0e0e0,1)]+belt()+[lathe([(.02,.135),(.5,.122),(.82,.088),(1.0,.035),(1.06,-.03),(1.0,-.05)],(0,ty-.085,cz-.012),hx*1.14,hz*1.16,'hessian',0x8a7a60,'head',0,14,lambda a,i,r:(-.07*max(0,-math.cos(a)) if i>3 else 0)),box(.04,.07,.03,(.06,ty+.045,cz-.03),'hessian',0x8a7a60,'head'),box(.04,.07,.03,(-.06,ty+.045,cz-.03),'hessian',0x8a7a60,'head')]+cloak(0x8a7a60,0,1.0,.17,'hessian')+roundsh(.27),lambda:spear(1.45,.55,.011,False,.22)),
 'velite_E':(lambda:wb(0xc0c0c0)+[skirt(1.0,.68,.172,.22,'cloth',0xc0c0c0,.85)]+belt()+hair(0x5a3a20)+roundsh(.28),lambda:spear(1.45,.55,.012,False,.20)),
 'eques_P':(lambda:bodyset(0xe0e0e0,1,**WR)+[skirt(1.0,.74,.172,.225,'cloth',0xe0e0e0,1)]+cuirass(1.02,1.44,4,'hessian',MAIL,0,.190)+belt()+galea(1)+cloak(0xe0e0e0,1,.80)+roundsh(.36),lambda:spear(2.3,.8,.014)),
 'eques_E':(lambda:wb()+[skirt(1.0,.76,.172,.22,'cloth',0xcfcfcf,.85)]+belt()+hair(0x6e4c2a)+cloak(0xa8a8a8,.7,.85)+roundsh(.36),lambda:spear(2.3,.8,.014)),
 'rcrew_P':(lambda:bodyset(0xe0e0e0,1,**WR)+[skirt(1.0,.62,.172,.22,'cloth',0xe0e0e0,1)]+belt()+galea(),None),
 'rcrew_E':(lambda:wb()+[skirt(1.0,.68,.172,.22,'cloth',0xcfcfcf,.85)]+belt()+hair(0x3e2a1a),None),
 'maa':(lambda:mailb()+cuirass(1.0,1.47,1,'cloth',0xe8e8e8,1,.186)+[box(.05,.40,.012,(0,1.23,fr(1.23)+.030),'cloth',0xe9e2cf,'spine_02',0,(-.06,0,0)),box(.30,.05,.012,(0,1.30,fr(1.3)+.026),'cloth',0xe9e2cf,'spine_03')]+[skirt(1.0,.56,.176,.23,'cloth',0xe8e8e8,1)]+belt(.99,0x3a2a1c)+shoulder('paint',MET,0,2,.14)+greaves()+bascinet()+kitesh()+scab(.6,-.185,0x3a2a1c),lambda:sword(.74,.05,0xb08d3a,.14,.19,.03)),
 'longbow':(lambda:bodyset(0xa89468,0,leg=0x7a6a4c,ll='cloth',feet=(0x7a6a4c,0x5a4028,0x3a2a1e),slv=0xa89468)+[skirt(1.0,.68,.172,.215,'cloth',0xa89468,0)]+belt()+hood()+quiver(.07,0x6a4a2c),lambda:bow(.84,0x9a7442)),
 'xbow':(lambda:gam()+cuirass(1.02,1.46,1,'cloth',0xe8e8e8,1,.184)+[skirt(1.0,.66,.174,.215,'cloth',0xb8a47c,0)]+belt()+kettle()+[box(.11,.17,.06,(-.19,.90,-.05),'leather',0x5a3d24,'pelvis')],lambda:xbow()),
 'knight':(lambda:mailb()+cuirass(1.0,1.47,1,'cloth',0xe8e8e8,1,.188)+[box(.05,.40,.012,(0,1.23,fr(1.23)+.032),'cloth',0xe9e2cf,'spine_02',0,(-.06,0,0)),box(.30,.05,.012,(0,1.30,fr(1.3)+.028),'cloth',0xe9e2cf,'spine_03')]+[skirt(1.0,.74,.178,.24,'cloth',0xe8e8e8,1)]+belt(.99,0x3a2a1c)+shoulder('paint',MET,0,3,.15)+greaves()+greathelm()+[box(.028,.14,.20,(0,ty+.08,cz-.01),'paint',0xe8e8e8,'head',1)]+kitesh(),lambda:spear(3.2,.75,.021,True,.2)),
 'mcrew':(lambda:gam()+[skirt(1.0,.68,.172,.215,'cloth',0xe0e0e0,1)]+belt()+hood(),None),
 'line_P':(lambda:nap()+crossbelts()+tails(0xe8e8e8,1,0xc8322a)+epaul(0xc8322a)+collar(0xc8322a)+cuffs(0xc8322a)+shako()+knap()+cart()+lapel(0xe8e2d0),lambda:musket()),
 'line_E':(lambda:nap(br=0xa9a79e)+crossbelts()+tails(0xe8e8e8,1)+epaul(0xe8e2d0)+collar(0xf0d060)+cuffs(0xf0d060)+shako(0x1c1d1f,0xe8e2d0,.18,0,1.0)+[box(.17,.17,.014,(0,ty-.01,cz+hz*1.12),'leather',0x1c1d1f,'head')]+knap()+cart(),lambda:musket(True,1.08,False)),
 'gren_P':(lambda:nap()+crossbelts()+tails(0xe8e8e8,1,0xc8322a)+epaul(0xb02a22)+collar(0xc8322a)+cuffs(0xc8322a)+bearskin()+knap()+cart()+lapel(0xe8e2d0),lambda:musket()),
 'gren_E':(lambda:nap(br=0xa9a79e)+crossbelts()+tails(0xe8e8e8,1)+epaul(0xe8e2d0)+collar(0x2a4a9a)+cuffs(0x2a4a9a)+bearskin(0xe8e2d0)+knap()+cart(),lambda:musket(True,1.08,False)),
 'skirm_P':(lambda:nap(0x3f5a3c,0,0x3f5a3c,True)+crossbelts(0x1c1b1a,False,False)+tails(0x3f5a3c,0,0xe8e8e8)+collar(0xe8e8e8,1)+cuffs(0xe8e8e8,1)+shako(0x1c1d1f,0x3a7a3c,.15)+cart(),lambda:musket(False,.92,False)),
 'skirm_E':(lambda:nap(0x5a6450,0,0x5f6258,True)+crossbelts(0x1c1b1a,False,False)+tails(0x5a6450,0,0xe8e8e8)+collar(0xe8e8e8,1)+cuffs(0xe8e8e8,1)+shako(0x1c1d1f,0x3a7a3c,.15)+cart(),lambda:musket(False,.92,False)),
 'hussar':(lambda:nap(0xe8e8e8,1,0xb8b4a8,True)+[box(.19-.004*k,.012,.012,(0,1.08+k*.05,fr(1.2)+.018),'paint',0xd8b24a,'spine_02' if k<4 else 'spine_03') for k in range(8)]+[box(.20,.36,.07,(.16,1.30,bk(1.3)-.05),'cloth',0xd0d0d0,'spine_03',1,(0,-.2,.2)),box(.21,.05,.085,(.17,1.48,bk(1.3)-.045),'hessian',0x4a4038,'spine_03',0,(0,-.2,.2)),box(.16,.18,.02,(.21,.78,-.14),'leather',0x8a2a22,'pelvis',0,(0,1.2,0))]+belt(1.0,0xb08d3a,.06,'cloth')+[lathe([(.02,.21),(.95,.205),(1.06,.19),(1.07,.02),(1.0,-.015)],(0,ty-.10,cz),hx*1.12,hz*1.12,'hessian',0x2a2320,'head',0,14),box(.06,.16,.03,(hx*1.1,ty+.0,cz+.0),'cloth',0xe8e8e8,'head',1,(0,0,.25)),lathe([(.002,.17),(.02,.15),(.024,.06),(.012,0)],(0,ty+.06,cz+hz*1.1),1,1,'hessian',0xe8e2d0,'head',0,8)]+collar(0xd8b24a)+scab(.75,.185,0x8a8f92),lambda:sab()),
 'ncrew':(lambda:nap(br=0xb8b4a8)+crossbelts(0xece6d6,False,False)+tails(0xe8e8e8,1,0xc8322a)+collar(0xc8322a)+cuffs(0xc8322a)+shako(0x1c1d1f,0xc8322a,.15),None)}
import sys
only=[a for a in sys.argv if a.startswith('k=')]; only=only[0][2:].split(',') if only else list(DEF)
TG=[(3400,.16),(1250,.10),(470,.12)]
import os
CA='/home/claude/work/build/units/era/'; os.makedirs(CA,exist_ok=True)
for k in only:
    b,w=DEF[k]; ps=b()+(w() if w else [])
    for x in ps:
        if x['L']==LAY['planks']: x['C']=np.minimum(x['C']*1.0,1.9)
    reset(); m=[build(ps,t,ws if w else 0) for t,ws in TG]; json.dump(m,open(CA+k+'.json','w')); print(k,[(x['t'],x['n']) for x in m],flush=True)
# ---- clips ----
ARMS=('clavicle','upperarm','lowerarm','hand','index','middle','ring','pinky','thumb')
def mixed(low,up,side,fps,t0=0,t1=None,loop=True,up0=0):
    """legs and spine from one clip, the named arm(s) from another"""
    def load(n):
        g=G(C+n+'.glb'); a=g.j['animations'][0]; N=[x.get('name','').lower() for x in g.j['nodes']]; ch={}
        for c in a['channels']: s=a['samplers'][c['sampler']]; ch[(N[c['target']['node']],c['target']['path'])]=(g.acc(s['input'])[:,0].astype(float),g.acc(s['output']).astype(float))
        return ch,max(v[0][-1] for v in ch.values())
    A,TA=load(low); B,TB=load(up); t1=t1 or TA; out=[]
    def rot(ch,n,t):
        k,v=ch[(n,'rotation')]
        if len(k)<2: return v[0]/np.linalg.norm(v[0])
        j=min(max(np.searchsorted(k,t)-1,0),len(k)-2); f=np.clip((t-k[j])/(k[j+1]-k[j]),0,1); q0,q1=v[j],v[j+1]; q1=q1 if q0@q1>=0 else -q1; q=q0*(1-f)+q1*f; return q/np.linalg.norm(q)
    for t in np.arange(t0,t1-(1e-3 if loop else -1e-3),1/fps):
        ov={}
        for n,i in RN.items():
            o={}; useB=any(n.startswith(a) and n.endswith('_'+s) for a in ARMS for s in side)
            ch,tt=(B,(t+up0)%TB) if useB else (A,t)
            if (n,'rotation') in ch: o['rotation']=rot(ch,n,tt)
            if n in('pelvis','hips','root') and (n,'translation') in A: k,v=A[(n,'translation')]; o['translation']=np.array([np.interp(t,k,v[:,d]) for d in range(3)])
            if o: ov[i]=o
        out.append(peas.globals(ov))
    return out
IB=np.stack([np.linalg.inv(REST[RN[b]]) for b in BONES[:-3]]+[np.eye(4)]*3); fr_=[]; clips={}
csrc=full[full.index('def frame_dir'):full.index("def add(key")]; exec(compile(csrc,'w','exec'))
ksrc=full[full.index('def kneel'):full.index("add('idle'")]; exec(compile(ksrc,'k','exec'))
def Rb(z,y): z=np.array(z,float);z/=np.linalg.norm(z); x=np.cross(y,z); x/=np.linalg.norm(x); y=np.cross(z,x); R=np.eye(4); R[:3,0],R[:3,1],R[:3,2]=x,y,z; return R
def Tr(p): M=np.eye(4); M[:3,3]=p; return M
gr=(REST[RN['hand_r']][:3,3]*.42+REST[RN['middle_01_r']][:3,3]*.58)+np.array([0,-.032,.012]); gl=(REST[RN['hand_l']][:3,3]*.42+REST[RN['middle_01_l']][:3,3]*.58)+np.array([0,-.030,.012])
FIXS=np.linalg.inv(REST[RN['hand_r']])@Tr(gr)@Rb((-.30,-.05,1),(0,1,0)); FIXJ=np.linalg.inv(REST[RN['hand_r']])@Tr(gr)@Rb((-.02,0,1),(0,1,0)); FIXB=np.linalg.inv(REST[RN['hand_l']])@Tr(gl)@Rb((1,0,0),(0,0,1))
ZERO=np.zeros((4,4)); ZERO[3,3]=1
def put(key,F,mode,fps,**kw):
    clips[key]=[len(fr_),len(F),fps]; n=len(F); fix0=None
    if mode=='reload': fix0=np.linalg.inv(F[0][RN['hand_r']])@wmat(F[0],'hands')
    for i,M in enumerate(F):
        S=None; Ar=ZERO
        if mode in('hands','aim'): W=wmat(M,mode)
        elif mode=='reload': W=M[RN['hand_r']]@fix0
        elif mode=='sword': W=M[RN['hand_r']]@FIXS
        elif mode=='jav': W=M[RN['hand_r']]@FIXJ
        elif mode=='lance': p=(M[RN['middle_01_r']][:3,3]+M[RN['hand_r']][:3,3])/2; W=Tr(p+np.array([-.03,.03,kw.get('th',lambda i:0)(i)]))@Rb((.05,-.035,1),(0,1,0))
        elif mode in('bow','draw','loose'):
            W=M[RN['hand_l']]@FIXB
            if mode!='bow':
                rp=(M[RN['middle_01_r']][:3,3]*.75+M[RN['hand_r']][:3,3]*.25); lp=W[:3,3]; d=lp-rp; L=np.linalg.norm(d); d/=L; W=Tr(lp)@Rb(d,(0,1,0)); t=i/fps
                if mode=='draw' and t>=.34:
                    k=min(1,(t-.34)/.10); S=Tr(rp*k+(lp-d*.17)*(1-k))@Rb(d,(0,1,0)); Ar=S
        if S is None: S=W@Tr([0,0,-.15])
        fr_.append(np.stack([M[RN[b]] for b in BONES[:-3]]+[W,S,Ar])@IB)
    print(key,clips[key])
def smp(n,fps,t0=0,t1=None,loop=True): return sample(n,fps,peas,t0,t1,loop)[0]
def tilt(F,a,bones0='spine_02'):
    """lean the upper body back so arrows leave on an arc"""
    ups=[RN[b] for b in RN if any(b.startswith(x) for x in('spine_02','spine_03','neck','head','clavicle','upperarm','lowerarm','hand','index','middle','ring','pinky','thumb'))]; out=[]
    for i,M in enumerate(F): k=a(i) if callable(a) else a; p=M[RN['spine_02']][:3,3]; c,s=math.cos(-k),math.sin(-k); R=np.eye(4); R[1:3,1:3]=[[c,-s],[s,c]]; X=Tr(p)@R@Tr(-p); out.append({j:(X@m if j in ups else m) for j,m in M.items()})
    return out
# shared firearms
put('idle',smp('rifle-idle',12),'hands',12); put('walk',smp('rifle-walk',24),'hands',24); put('run',smp('rifle-run',24),'hands',24); put('aim',smp('rifle-fire',12),'aim',12); put('kaim',kneel(smp('rifle-fire',12)),'aim',12); put('reload',smp('rifle-reload',16),'reload',16); put('stab',smp('spear-thrust',24),'hands',24)
# sword or javelin and shield
put('sidle',smp('idle-shield',12),'sword',12); put('swalk',mixed('walk','idle-shield','l',24),'sword',24); put('srun',mixed('jog','idle-shield','l',24),'sword',24); put('sslash',mixed('one-hand-slash-combo','idle-shield','l',24),'sword',24); put('scut',mixed('one-hand-slash-combo','idle-shield','l',24,.42,1.2),'sword',24)
put('jidle',smp('idle-shield',12),'jav',12); put('jwalk',mixed('walk','idle-shield','l',24),'jav',24); put('jrun',mixed('jog','idle-shield','l',24),'jav',24); put('jthrow',mixed('spear-throw','idle-shield','l',24,loop=False),'jav',24)
# bows
put('bidle',smp('idle-a',10),'bow',10); put('bwalk',smp('walk',24),'bow',24); put('brun',smp('jog',24),'bow',24); put('bdraw',tilt(smp('bow-pull',20,0,1.75,False),lambda i:.42*min(1,max(0,(i/20-.4)/.7))),'draw',20); put('bloose',tilt(smp('bow-release',20,0,.95,False),.42),'loose',20)
# the fallen, riders, gunners
put('die0',smp('death-a',16,0,2.6,False),'sword',16); put('die1',smp('death-b',20,loop=False),'sword',20); put('die2',smp('death-c',20,loop=False),'sword',20); put('die3',smp('death-d',20,loop=False),'sword',20)
put('mount',smp('mount-idle',12),'sword',12); put('lance',smp('mount-idle',12),'lance',12); put('lstab',smp('mount-idle',12),'lance',12,th=lambda i:.22*max(0,math.sin(i/8*6.283))); put('slash',smp('one-hand-slash-combo',20,0,1.2),'sword',20); put('work',smp('fixing-kneeling',12),'sword',12); put('idle2',smp('idle-a',10),'sword',10); put('cheer',smp('cheer-one-arms',16),'sword',16)
A=np.stack(fr_)[:,:,:3,:].reshape(len(fr_),-1,4); out={'mesh':{k:json.load(open(CA+k+'.json')) for k in DEF},'anim':{'bones':len(BONES),'frames':len(fr_),'d':b64(A.astype(np.float16)),'clips':clips}}
json.dump(out,open(OUT+'eras.json','w')); print('eras MB',os.path.getsize(OUT+'eras.json')/1e6)
# ---- horse barding: the horse's own body, inflated into a cloth trapper ----
hsrc=full[full.index("HG=G('/home"):full.index("bk2=P[")]; PK=pack; exec(compile(hsrc,'h','exec'))
t=HM['I'].reshape(-1,3); c=HM['P'][t].mean(1); zN=c[:,2]; keep=(c[:,1]>.86)&(zN<.86)&~((zN>.55)&(c[:,1]<1.0))&(zN>-.92)
P2=HM['P']+HM['N']*np.array([.035,.02,.035]); low=np.clip((1.12-P2[:,1])/.3,0,1); P2[:,1]-=low*.22; P2[:,0]*=1+low*.22
Cc=np.tile(lin(0xe8e8e8),(len(P2),1)); hem=P2[:,1]<-9; Cc[hem]=lin(0xe9d9a0)
BD=dict(P=P2,N=HM['N'],U=np.stack([P2[:,2]*1.2,P2[:,1]*1.2],1),B=np.c_[HM['B'],np.zeros(len(P2))],C=Cc,M=np.where(hem,0.,1.),L=LAY['cloth'],I=t[keep].reshape(-1)); back=dict(BD); back['N']=-BD['N']; back['I']=t[keep][:,::-1].reshape(-1); back['C']=Cc*.5
exec(compile(full[full.index('def build(ps'):full.index("reset(); out=")],'build','exec')); BONES=HB; BI={'weapon':len(HB)}; reset()
out['bard']=[build([BD,back],n,0) for n in(1500,600,240)]; print('barding',[x['t'] for x in out['bard']]); json.dump(out,open(OUT+'eras.json','w'))
