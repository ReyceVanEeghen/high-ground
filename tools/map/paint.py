# Paints the four campaign maps from the old map's coastline, the battles' climates and the game's own models.
import numpy as np, cv2, json, sys
K=3; W,Hh=844*K,390*K; S='/home/claude/work/map/'; N=json.load(open(S+'nodes.json')); rs=np.random.RandomState
def noise(r,sc,oct=4,seed=0):
    g=rs(seed+r); o=np.zeros((Hh,W),np.float32); a=1.; t=0
    for k in range(oct):
        h,w=max(2,int(Hh/sc*2**k)+2),max(2,int(W/sc*2**k)+2); o+=a*cv2.resize(g.rand(h,w).astype(np.float32),(W,Hh),interpolation=cv2.INTER_CUBIC); t+=a; a*=.5
    return np.clip(o/t,0,1)
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
spr={}
def sp(n,w,tint=None,flip=False):
    k=(n,w,tint,flip)
    if k in spr: return spr[k]
    a=cv2.imread(S+f'spr/{n}.png',-1).astype(np.float32); ys,xs=np.where(a[...,3]>20); a=a[ys.min():ys.max()+1,xs.min():xs.max()+1]
    if n in('mount','snowm','mesa'):   # rock faces: shade, strata and a snow cap
        h,ww=a.shape[:2]; l=a[...,:3].mean(2)/255; l=np.clip((l-.62)/.38,0,1); y=np.linspace(0,1,h)[:,None]; g=rs(3); q=cv2.resize(g.rand(h//7,ww//16).astype(np.float32),(ww,h),interpolation=cv2.INTER_CUBIC)
        base={'mount':(96,112,128),'snowm':(176,168,160),'mesa':(52,100,206)}[n]; c=np.array(base,np.float32)*(.50+.75*l[...,None])*(.82+.36*q[...,None]); cap=ss(.50,.28,y+(q-.5)*.34)*(0 if n=='mesa' else 1); c=c*(1-cap[...,None])+np.array((255,250,244))*(.70+.30*l[...,None])*cap[...,None]
        if n=='mesa': c*=1+.16*np.sin(y*46+q*3)[...,None]
        a[...,:3]=c
    if tint: a[...,:3]*=np.array(tint)
    a[...,:3]=np.clip(a[...,:3],0,255)
    if flip: a=a[:,::-1]
    h=int(a.shape[0]*w/a.shape[1]); pm=a.copy(); pm[...,:3]*=pm[...,3:]/255; pm=cv2.resize(pm,(int(w),h),interpolation=cv2.INTER_AREA); spr[k]=pm; return pm
def put(im,s,x,y,shadow=True):
    h,w=s.shape[:2]; x0,y0=int(x-w/2),int(y-h)
    def blend(al,col,x0,y0):
        hh,ww=al.shape[:2]; X0,Y0,X1,Y1=max(0,x0),max(0,y0),min(W,x0+ww),min(Hh,y0+hh)
        if X1<=X0 or Y1<=Y0: return
        A=al[Y0-y0:Y1-y0,X0-x0:X1-x0]; C=col[Y0-y0:Y1-y0,X0-x0:X1-x0] if col.ndim==3 else col; im[Y0:Y1,X0:X1]=im[Y0:Y1,X0:X1]*(1-A)+C
    if shadow:
        a=s[...,3]/255; M=np.float32([[1,-.55,h*.55],[0,.46,h*.54]]); sh=cv2.warpAffine(a,M,(int(w+h*.6),int(h*1.04))); sh=cv2.GaussianBlur(sh,(0,0),max(1.2,w*.018)); A=(sh*.46)[...,None]; blend(A,np.zeros(A.shape[:2]+(3,),np.float32)+np.array((46,52,26),np.float32)*A,x0,y0)
    A=s[...,3:]/255; blend(A,s[...,:3],x0,y0)
PAL={'meadow':((70,168,112),(84,190,150)),'ford':((76,170,110),(90,184,134)),'vale':((86,150,96),(104,168,120)),'wood':((52,122,72),(66,142,86)),'autumn':((44,134,198),(54,160,214)),'marsh':((82,128,92),(112,134,96)),'dusk':((58,142,170),(72,160,186)),'beach':((120,190,170),(140,212,226)),'dunes':((112,192,240),(92,168,226)),'canyon':((66,118,214),(84,146,226)),'salt':((92,200,226),(104,210,206)),'ash':((84,92,104),(70,78,92)),'frost':((250,244,236),(238,226,216))}
def paint(e):
    d=N[e]; sd={'ww':11,'rome':23,'med':37,'nap':51}[e]; R=rs(sd); src=cv2.imread(S+f'src_{e}.jpg'); src=cv2.resize(src,(W,Hh),interpolation=cv2.INTER_CUBIC); m=cv2.medianBlur(cv2.resize(src,(844,390),interpolation=cv2.INTER_AREA),11).astype(np.float32); sea=(m[...,0]-m[...,2])
    if e!='ww': sea[338:,664:]=40
    L=(cv2.GaussianBlur((sea<8).astype(np.float32),(0,0),2.4)); L=cv2.resize(L,(W,Hh),interpolation=cv2.INTER_CUBIC)+(noise(1,60,4,sd)-.5)*.30; land=(L>.5).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(land); 
    for i in range(1,n):
        if st[i,4]<900*K: land[lab==i]=0
    n,lab,st,_=cv2.connectedComponentsWithStats(1-land)
    for i in range(1,n):
        if st[i,4]<260*K*K: land[lab==i]=1
    nodes=[(x*K,y*K) for x,y in d['n']]
    for x,y in nodes: cv2.circle(land,(int(x),int(y)),13*K,1,-1)
    land=(cv2.GaussianBlur(land.astype(np.float32),(0,0),3)>.5).astype(np.uint8)
    di=cv2.distanceTransform(land,cv2.DIST_L2,5)/K; do=cv2.distanceTransform(1-land,cv2.DIST_L2,5)/K; yy,xx=np.mgrid[0:Hh,0:W].astype(np.float32); n1,n2,n3=noise(2,420,4,sd),noise(3,120,4,sd),noise(4,22,3,sd); nf=noise(5,7,2,sd)
    # ground: climates of the battles spread out from their markers
    g0,g1=np.array((72,164,108.)),np.array((92,186,150.)); im=g0+(g1-g0)*ss(.35,.65,n1)[...,None]; im=im*(1-.35*ss(.56,.72,n2)[...,None])+np.array((58,140,92.))*.35*ss(.56,.72,n2)[...,None]; tot=np.full((Hh,W),.22,np.float32); acc=im*tot[...,None]; bio={}
    for i,(x,y) in enumerate(nodes):
        p=d['L'][i][1]; c=PAL.get(p,PAL['meadow']); r=np.hypot(xx-x,(yy-y)*1.25)/K+(n2-.5)*46; w=np.exp(-(r/34)**2*1.25)*(1.6 if p in('dunes','frost','canyon','ash','salt','autumn') else 1.); col=np.array(c[0],np.float32)+(np.array(c[1],np.float32)-np.array(c[0],np.float32))*ss(.4,.6,n3*.5+n2*.5)[...,None]; acc+=col*w[...,None]; tot+=w; bio.setdefault(p,np.zeros((Hh,W),np.float32)); bio[p]=np.maximum(bio[p],w)
    im=acc/tot[...,None]; farm=np.clip(1-sum(bio.get(k,0) for k in('dunes','frost','canyon','ash','marsh','wood') if k in bio)*1.6,0,1)
    # patchwork fields
    an=.35+noise(6,900,1,sd)*.5; u=(xx*np.cos(an)+yy*np.sin(an))/K; v=(-xx*np.sin(an)+yy*np.cos(an))/K; cu,cv=np.floor(u/19),np.floor(v/13); hsh=np.modf(np.abs(np.sin(cu*12.98+cv*78.23+sd)*43758.5))[0]; ed=np.minimum(np.minimum(u/19-cu,1-(u/19-cu))*19,np.minimum(v/13-cv,1-(v/13-cv))*13); fm=ss(.50,.60,noise(7,200,3,sd))*farm*ss(6,10,di)*ss(.5,1.0,ed)
    for lo,hi,c,st_ in((0,.22,(60,190,236),5.),(.22,.4,(78,206,190),3.5),(.4,.55,(74,120,166),4.),(.55,.72,(70,158,88),6.)):
        q=((hsh>=lo)&(hsh<hi))*fm; im=im*(1-q[...,None]*.85)+np.array(c)*(1+.13*np.sin(v*st_*(1 if lo<.4 else .7)))[...,None]*q[...,None]*.85
    hd=noise(7,200,3,sd); hg=((ed<.55)&(hd>.53)&(farm>.5)&(di>8)&(nf>.35)); im[hg]=im[hg]*.25+np.array((44,104,52))*.75
    # relief
    hgt=cv2.GaussianBlur(n1*60+n2*24+n3*2,(0,0),5); gx=cv2.Sobel(hgt,cv2.CV_32F,1,0,ksize=5)/90; gy=cv2.Sobel(hgt,cv2.CV_32F,0,1,ksize=5)/90; im*=np.clip(1+(gx*.9+gy*1.2)*1.6,.72,1.28)[...,None]; im*=(.90+.2*nf)[...,None]
    # beaches and water
    sand=ss(4.6,2.2,di+(n3-.5)*3); im=im*(1-sand[...,None])+np.array((150,212,240.))*(.94+.12*nf)[...,None]*sand[...,None]
    dp=ss(0,34,do+(n2-.5)*14); wa=np.array((206,196,74.))*(1-dp[...,None])+np.array((150,92,26.))*dp[...,None]; dd=ss(26,90,do+(n1-.5)*40); wa=wa*(1-dd[...,None])+np.array((116,62,16.))*dd[...,None]; wa*=(.95+.10*ss(.42,.6,noise(8,34,3,sd)))[...,None]
    for c,wd,al in((1.2,.9,.95),(4.6,.55,.5),(8.4,.4,.28)): q=ss(wd,wd*.3,np.abs(do+(n3-.5)*1.6-c))*al; wa=wa*(1-q[...,None])+np.array((250,246,228.))*q[...,None]
    cl=ss(3.4,.4,np.roll(np.roll(do,-5,0),-2,1))*(1-land)*0
    im=np.where(land[...,None]>0,im,wa); im=im.astype(np.float32)
    edge=((di>0)&(di<.75)); im[edge]=im[edge]*.72
    # rivers from fords and fens to the sea
    occ=[]; fx={'smoke':[],'mill':[],'boat':[]}
    for i,(x,y) in enumerate(nodes):
        if d['L'][i][1] not in('ford','marsh'): continue
        best=None
        for a in np.linspace(0,6.28,40,endpoint=False):
            for r in range(12,150,4):
                X,Y=int(x+np.cos(a)*r*K),int(y+np.sin(a)*r*K)
                if 0<=X<W and 0<=Y<Hh and land[Y,X]==0:
                    if (best is None or r<best[0]) and all(np.hypot(X-p,Y-q)>20*K for p,q in nodes): best=(r,a)
                    break
        if best is None: continue
        r,a=best; pts=[]
        for t in np.linspace(-30,r+6,44): w=np.sin(t*.16+i)*5*min(1,max(0,(r-t)/14)); pts.append((x+(np.cos(a)*t-np.sin(a)*w)*K+9*K*np.sin(a)*(1 if t<r*.6 else max(0,1-(t-r*.6)/(r*.4+.1))),y+(np.sin(a)*t+np.cos(a)*w)*K-9*K*np.cos(a)*(1 if t<r*.6 else max(0,1-(t-r*.6)/(r*.4+.1)))))
        p=np.array(pts,np.int32); lay=im.copy(); cv2.polylines(lay,[p],False,(150,212,232),int(6.2*K),cv2.LINE_AA); cv2.polylines(lay,[p],False,(196,176,66),int(4.2*K),cv2.LINE_AA); cv2.polylines(lay,[p],False,(222,212,128),int(1.1*K),cv2.LINE_AA); im=np.where(land[...,None]>0,lay,im)
    # lanes
    P=np.array(nodes); P=np.vstack([P[0]-np.array((70*K,-6*K)),P,P[-1]]); cr=[]
    for i in range(len(P)-2 if False else len(P)-1):
        a,b,c,q=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]; 
        if np.hypot(*(c-b))<1: continue
        for t in np.linspace(0,1,24,endpoint=False): cr.append(.5*((2*b)+(c-a)*.62*t*1.0+(-(c-a)*.62*2+6*(c-b)-(q-b)*.62)*t*t+((c-a)*.62+(q-b)*.62-4*(c-b))*t**3))
    rt=np.array(cr+[P[-1]])
    lay=im.copy(); cv2.polylines(lay,[rt.astype(np.int32)],False,(90,132,168),int(5*K),cv2.LINE_AA); cv2.polylines(lay,[rt.astype(np.int32)],False,(140,190,222),int(3.6*K),cv2.LINE_AA); im=lay
    rd=cv2.distanceTransform((cv2.polylines(np.ones((Hh,W),np.uint8),[rt.astype(np.int32)],False,0,2)),cv2.DIST_L2,5)/K
    # pieces, drawn back to front
    it=[]; taken=[(x,y,15*K) for x,y in nodes]+[(x,y+20*K,15*K) for x,y in nodes]+[(x+q*K,y+21*K,9*K) for x,y in nodes for q in(-20,20)]
    def free(x,y,r,sea=False,m=7):
        if not(r<x<W-r and 8*K<y<Hh-4*K): return False
        X,Y=int(x),int(y)
        if sea: return do[Y,X]>r/K*.9 and all(np.hypot(x-a,y-b)>r+c for a,b,c in taken)
        return di[Y,X]>m and rd[Y,X]>r/K*.5+3 and all(np.hypot(x-a,(y-b)*1.3)>r*.8+c for a,b,c in taken)
    vil='vil_'+e; home={'meadow':vil,'ford':'mill_med' if e=='med' else 'mill','vale':'tower','wood':'oak','autumn':vil,'marsh':'ruin' if e!='rome' else 'temple','dusk':'church_med' if e in('med','ww') else 'temple' if e=='rome' else 'church_nap','beach':vil,'dunes':'oasis','canyon':'mesa','salt':vil,'ash':'quarry','frost':'snowm'}; wd={'mill':20,'mill_med':20,'tower':26,'oak':26,'ruin':26,'temple':28,'church_med':18,'church_nap':18,'mesa':40,'quarry':30,'snowm':42,'oasis':36}
    def add(n,x,y,w,tint=None,r=None,fl=False): it.append((y,n,x,w*K,tint,fl)); taken.append((x,y-w*K*.2,(r if r else w*.42)*K))
    for i,(x,y) in enumerate(nodes):
        p=d['L'][i][1]; n=home.get(p,vil); w=wd.get(n,42); done=False
        for s in(1,1.25,1.5,1.9):
            for a in(-2.3,-.85,3.0,.15,-1.57,2.6,.5):
                X,Y=x+np.cos(a)*(16+w*.55)*s*K,y+np.sin(a)*(16+w*.30)*s*K+w*.25*K
                if free(X,Y,w*.40*K,m=4):
                    add(n,X,Y,w); done=True
                    if n.startswith('mill'): fx['mill'].append([round(X/K,1),round(Y/K,1),w])
                    if n.startswith('vil') or n=='oasis' or n.startswith('church'): fx['smoke'].append([round(X/K+w*.12,1),round(Y/K-w*.55,1),1])
                    if n=='quarry': fx['smoke'].append([round(X/K-4,1),round(Y/K-8,1),2])
                    break
            if done: break
        for k in range(26):   # dressing that tells you the climate
            a,r=R.rand()*6.28,(20+R.rand()*30)*K; X,Y=x+np.cos(a)*r,y+np.sin(a)*r*.8
            q={'dunes':('palms',13),'frost':(('fir','snowm')[k%9==0],15 if k%9 else 30),'ash':(('burnt','quarry')[k%12==0],9 if k%12 else 22),'canyon':(('mesa','palms')[k%3>0],24 if k%3==0 else 11),'wood':(('fir','oak')[k%3==0],15),'autumn':('oak',16),'meadow':(('oak1','hay','sheep','oak')[k%4],(12,8,8,16)[k%4]),'salt':(('hay','oak1','hay','sheep')[k%4],(9,11,8,8)[k%4]),'ford':('oak',15),'vale':(('fir','mount')[k%10==0],14 if k%10 else 34),'marsh':(('oak1','fir1')[k%2],11),'dusk':(('oak','cypress')[e=='rome' and k%2==0],15),'beach':('palms' if e=='rome' else 'oak1',11)}.get(p,('oak1',12))
            t={'autumn':(.35,.62,1.35),'frost':(1.25,1.15,1.1)}.get(p) if q[0] in('oak','oak1','fir') else None
            if free(X,Y,q[1]*.34*K): add(q[0],X,Y,q[1],t,q[1]*.30,k%2==1)
    for k in range(150):       # more villages, camps, ruins
        n,w=((vil,36),('church_nap' if e=='nap' else 'church_med',15),('mill_med' if e=='med' else 'mill',17),(vil,32),('tower',20),('camp_'+e+'P',18),('temple' if e=='rome' else vil,26),('hay',8))[k%8]; X,Y=R.rand()*W,R.rand()*Hh
        if len([1 for q in it if q[1]==n])<(9 if n==vil else 4) and free(X,Y,w*.5*K,m=8) and farm[min(Hh-1,int(Y)),min(W-1,int(X))]>.45:
            add(n,X,Y,w,None,w*.5)
            if n==vil: fx['smoke'].append([round(X/K+3,1),round(Y/K-w*.55,1),1])
            if n.startswith('mill'): fx['mill'].append([round(X/K,1),round(Y/K,1),w])
    rg=noise(9,170,3,sd)
    for k in range(900):      # ranges and forests
        X,Y=R.rand()*W,R.rand()*Hh; q=rg[min(Hh-1,int(Y)),min(W-1,int(X))]
        if q>.63 and k<420: 
            if free(X,Y,12*K,m=11): add('mount',X,Y,26+R.rand()*14,None,11,k%2==1)
        elif q<.46:
            w=13+R.rand()*5; n=('oak','fir','oak1')[k%3]
            if free(X,Y,w*.28*K,m=5): add(n,X,Y,w,None,w*.24,k%2==1)
    for k in range(400):
        X,Y=R.rand()*W,R.rand()*Hh
        if len(fx['boat'])<7 and free(X,Y,12*K,True): fx['boat'].append([round(X/K,1),round(Y/K,1)]); taken.append((X,Y,40*K))
    for y,n,x,w,t,fl in sorted(it,key=lambda q:q[0]):
        if n in('oak','oak1','fir','fir1'):  # fuller crowns
            a=sp(n,w,tuple(v*.55 for v in(t or(1,1,1))),fl); b=cv2.GaussianBlur(a,(0,0),max(1,w*.035)); b[...,:]*=1.5; b=np.clip(b,0,255); b[...,:3]=np.minimum(b[...,:3],b[...,3:]*.62); put(im,b,x,y); put(im,sp(n,w,t,fl),x,y,False)
        else: put(im,sp(n,w,t,fl),x,y)
    # finish: vivid, a touch of light from the upper left, dark rim
    hsv=cv2.cvtColor(np.clip(im,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32); hsv[...,1]=np.clip(hsv[...,1]*({'ww':1.0,'rome':1.1,'med':1.08,'nap':1.1}[e]),0,255); im=cv2.cvtColor(hsv.astype(np.uint8),cv2.COLOR_HSV2BGR).astype(np.float32); tn={'ww':(.94,.98,1.0),'rome':(.93,1.0,1.05),'med':(1.04,1.0,.97),'nap':(1,1,1)}[e]; im*=np.array(tn); r=np.hypot((xx/W-.5)*1.15,(yy/Hh-.5)*1.15); im*=(1.05-.42*ss(.42,.86,r))[...,None]; b=cv2.GaussianBlur(im,(0,0),1.1); im=np.clip(im+(im-b)*.35,0,255).astype(np.uint8)
    cv2.imwrite(S+f'map_{e}.png',im); json.dump(fx,open(S+f'fx_{e}.json','w')); print(e,'pieces',len(it),{k:len(v) for k,v in fx.items()},flush=True)
for e in sys.argv[1:] or('ww','rome','med','nap'): paint(e)
