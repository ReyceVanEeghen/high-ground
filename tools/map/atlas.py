# Draws the five campaign maps as real relief maps: coastline, mountains carved by rain, rivers that drain to the sea,
# woods, fields, towns, roads that follow the valleys, soundings, names. Everything is generated here; nothing is traced or borrowed.
# python3 tools/map/atlas.py [era ...]   needs terrain.so (gcc -O3 -march=native -ffast-math -shared -fPIC -o $WORK/terrain.so terrain.c -lm)
import numpy as np, cv2, ctypes, json, sys, os, math
from PIL import Image, ImageDraw, ImageFont
from lands import LANDS
WORK=os.environ.get('WORK','/home/claude/work/map/'); FD=os.environ.get('FONTS','/home/claude/work/mapfont/'); L_=ctypes.CDLL(WORK+'terrain.so'); fp=np.ctypeslib.ndpointer(np.float32,flags='C'); ub=np.ctypeslib.ndpointer(np.uint8,flags='C'); ip=np.ctypeslib.ndpointer(np.int32,flags='C')
L_.erode.argtypes=[fp,ub]+[ctypes.c_int]*4+[ctypes.c_float]*4+[ctypes.c_ulonglong]; L_.flow.argtypes=[fp,ub,ctypes.c_int,ctypes.c_int,fp,ip,fp]; L_.road.argtypes=[fp]+[ctypes.c_int]*4+[ip,ctypes.c_int]; L_.crowns.argtypes=[fp,fp,ctypes.c_int,ctypes.c_int,ctypes.c_float,ctypes.c_float,ctypes.c_ulonglong]
X0,Y0,UW,UH=-70,-80,984,550; Q=1.5; K=3.0; w,h=int(UW*Q),int(UH*Q); W,H=int(UW*K),int(UH*K)
def noise(sc,oct,seed,ww=w,hh=h,per=.5,ridge=False):   # sc in map units
    k=ww/UW; o=np.zeros((hh,ww),np.float32); a=1.; t=0; g=np.random.RandomState(seed)
    for i in range(oct):
        s=max(1.6,sc*k/2**i); gh,gw=int(hh/s)+4,int(ww/s)+4; b=g.rand(gh,gw).astype(np.float32); M=np.float32([[s,0,-s*1.5+g.rand()*0],[0,s,-s*1.5]]); n=cv2.warpAffine(b,M,(ww,hh),flags=cv2.INTER_CUBIC,borderMode=cv2.BORDER_REFLECT)
        if ridge: n=1-np.abs(2*n-1); n=n*n
        o+=a*n; t+=a; a*=per
    return o/t
def ss(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
yy,xx=np.mgrid[0:h,0:w].astype(np.float32); ux,uy=xx/Q+X0,yy/Q+Y0
def P(p): return ((p[0]-X0),(p[1]-Y0))
def poly_sd(polys):   # signed distance in map units, land positive
    m=np.zeros((h,w),np.uint8)
    for q in polys: cv2.fillPoly(m,[np.int32([[(a-X0)*Q*16,(b-Y0)*Q*16] for a,b in q])],1,cv2.LINE_8,4)
    return (cv2.distanceTransform(m,cv2.DIST_L2,5)-cv2.distanceTransform(1-m,cv2.DIST_L2,5))/Q
def smooth(pts,n=14):  # Catmull-Rom through the points
    p=[pts[0]]+list(pts)+[pts[-1]]; o=[]
    for i in range(1,len(p)-2):
        a,b,c,d=[np.array(p[i+j],float) for j in(-1,0,1,2)]
        for t in np.linspace(0,1,n,endpoint=False): o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    o.append(np.array(p[-2],float)); return np.array(o)
def pdist(pts,ww=w,hh=h):
    k=ww/UW; m=np.ones((hh,ww),np.uint8); cv2.polylines(m,[np.int32([[(a-X0)*k*16,(b-Y0)*k*16] for a,b in pts])],False,0,1,cv2.LINE_8,4); return cv2.distanceTransform(m,cv2.DIST_L2,5)/k
def pblur(m,s): return cv2.GaussianBlur(m,(0,0),s)
def land(e):
    d=LANDS[e]; sd=d['seed']; s0=poly_sd(d['land']); wx=(noise(120,3,sd+1)-.5)*46+(noise(34,3,sd+3)-.5)*22; wy=(noise(120,3,sd+2)-.5)*46+(noise(34,3,sd+4)-.5)*22
    s=cv2.remap(s0,xx+wx*Q,yy+wy*Q,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)+(noise(60,6,sd+5,per=.66)-.5)*40+(noise(15,4,sd+6,per=.6)-.5)*15*(noise(90,2,sd+13)*1.7)
    nd=d['nodes']
    for x,y,b in nd:
        r=np.hypot(ux-x,uy-y); s=np.maximum(s,(15 if b!='beach' else 7)-r*.62)
    for f in d.get('sea',[]): s=np.minimum(s,np.hypot(ux-f[0],uy-f[1])-f[2]+(noise(26,3,sd+7)-.5)*16)
    m=(s>0).astype(np.uint8); n,lab,st,_=cv2.connectedComponentsWithStats(m)
    for i in range(1,n):
        if st[i,4]<26*Q*Q: m[lab==i]=0
    n,lab,st,_=cv2.connectedComponentsWithStats(1-m)
    for i in range(1,n):
        if st[i,4]<900*Q*Q: m[lab==i]=1
    di=cv2.distanceTransform(m,cv2.DIST_L2,5)/Q
    # height: plains near the sea, hills behind them, the named ranges on top
    hh=ss(0,46,di)*.10+ss(4,60,di)*(.05+.16*noise(74,5,sd+8))+ss(6,40,di)*.05*noise(22,4,sd+9)
    R=noise(46,6,sd+10,per=.55,ridge=True); R2=noise(20,5,sd+11,per=.55,ridge=True); mt=np.zeros((h,w),np.float32)
    for pts,wd,ht in d['ranges']:
        q=pdist(smooth(pts))+(noise(40,3,sd+12)-.5)*wd*.9; mt=np.maximum(mt,ht*np.exp(-(q/wd)**2*1.15))
    mt*=ss(1,22,di); hh+=mt*(.42+.62*R+.22*R2)
    for pts in d.get('rivers',[]):   # an old valley floor for the great rivers to find
        q=pdist(smooth(pts)); n_=len(pts); hh-=np.minimum(hh*.62,.17)*np.exp(-(q/9)**2); hh-=np.minimum(hh*.75,.10)*np.exp(-(q/2.2)**2)
    for x,y,b in nd:
        r=np.hypot(ux-x,uy-y); k=np.exp(-(r/11)**2); v=hh[int((y-Y0)*Q),int((x-X0)*Q)]; hh=hh*(1-.55*k)+v*.55*k
    hh=np.maximum(hh,.004)*m; hh=hh.astype(np.float32); hh+=(np.random.RandomState(sd).rand(h,w).astype(np.float32)-.5)*.0015*m
    z=np.ascontiguousarray(hh*26); L_.erode(z,m,w,h,520000,3,.30,.28,5.2,.06,sd); hh=z/26; hh=np.where(m>0,np.maximum(hh,.002),0).astype(np.float32); hh=hh*.72+pblur(hh,.8)*.28
    fill=np.zeros((h,w),np.float32); to=np.zeros((h,w),np.int32); acc=np.zeros((h,w),np.float32); L_.flow(np.ascontiguousarray(hh),m,w,h,fill,to,acc)
    return dict(m=m,h=np.ascontiguousarray(hh),di=di,fill=fill,to=to,acc=acc,mt=mt,sd=sd)
def rivers(g,th):
    acc,to=g['acc'].ravel(),g['to'].ravel(); on=(acc>th)&(g['m'].ravel()>0); up=np.zeros(acc.size,np.int32); src=np.where(on)[0]; t=to[src]; ok=t>=0; best={}
    has=np.zeros(acc.size,bool); has[t[ok]]=True; heads=[i for i in src if not has[i]]; heads.sort(key=lambda i:-acc[i]); done=np.zeros(acc.size,bool); out=[]
    # trunk first: follow each head down until it meets water already drawn
    ln={}
    def down(i):
        p=[i]
        while to[i]>=0 and g['m'].ravel()[i]>0: i=to[i]; p.append(i)
        return p
    paths=[down(i) for i in heads]; paths.sort(key=len,reverse=True)
    for p in paths:
        q=[]
        for i in p:
            q.append(i)
            if done[i]: break
        if len(q)<20: continue
        for i in q: done[i]=True
        out.append((np.array([[i%w,i//w] for i in q],float)/Q+[X0,Y0],np.array([acc[i] for i in q])))
    return out
def soft(p,k=3):
    if len(p)<5: return p
    a=p.copy()
    for _ in range(k): a[1:-1]=(a[:-2]+2*a[1:-1]+a[2:])/4
    return a
def vline(im,pts,wd,col,al=1.,dash=None):   # a line whose width may change along the way, drawn into a mask
    m=np.zeros((H,W),np.uint8); q=(pts-[X0,Y0])*K*16
    for i in range(len(q)-1):
        if dash and (i//dash)%2: continue
        t=wd if np.isscalar(wd) else wd[i]; cv2.line(m,tuple(np.int32(q[i])),tuple(np.int32(q[i+1])),255,max(1,int(round(t))),cv2.LINE_AA,4)
    a=(m.astype(np.float32)/255*al)[...,None]; im[:]=im*(1-a)+np.array(col,np.float32)*a; return m
RGB=lambda x:np.array(((x>>16)&255,(x>>8)&255,x&255),np.float32)
# lowland colour, upland tint, woods (0..1), fields (0..1), snow line, tree colour
BIO=dict(meadow=(0x9cb06a,0xb8b27c,.34,.9,1.3,0x3f5e34),ford=(0x93ab68,0xb0ae7a,.36,.8,1.3,0x3f5f36),vale=(0x8aa663,0xaaa871,.44,.5,1.05,0x395a34),wood=(0x7f9b5c,0x9a9c68,.86,.12,1.2,0x2c4c2c),bamboo=(0x8caa5c,0xa8aa68,.80,.2,1.2,0x4a7236),
 autumn=(0xb0a45e,0xb89a60,.62,.5,1.2,0x9a5c28),momiji=(0xaca25e,0xb8965e,.66,.35,1.1,0xa8482a),sakura=(0xa0b46e,0xb8b480,.46,.8,1.05,0x6e8a4e),marsh=(0x86986a,0x98a074,.18,.15,1.3,0x4a6238),paddy=(0x90ae74,0xa8b07c,.16,1.0,1.3,0x44683a),dusk=(0xb0a468,0xb49a68,.34,.5,1.15,0x55602e),
 beach=(0xc0b684,0xb8ae7c,.22,.3,1.3,0x55703e),dunes=(0xdcc48c,0xcdb078,.05,.05,1.5,0x7a7c48),canyon=(0xcc9a68,0xb87a50,.06,.05,1.35,0x7a7440),salt=(0xcfc890,0xc8b884,.08,.5,1.4,0x6e7c42),ash=(0x9e9684,0x8c8478,.12,.1,1.25,0x52543c),frost=(0xb4b8a2,0xa8a89c,.40,.05,.36,0x3a5240),
 # the worlds of 2380: teal grass, magenta and glowing woods, red deserts, crystal flats, ice
 sfmeadow=(0x6fa08c,0x9a8fa0,.40,.45,1.3,0x2f7a72),sfford=(0x68987f,0x8f8a9c,.40,.35,1.3,0x2f7068),sfwood=(0x4f7f8a,0x7a7898,.90,.0,1.2,0x3f8fb0),sfcity=(0x7a8a94,0x8c8496,.20,.20,1.2,0x8a3a66),sfdusk=(0x8a7f92,0xa08a94,.42,.20,1.1,0xa83a68),
 sfdunes=(0xc07a4c,0xa8603c,.03,.0,1.5,0x6a4a34),sfvale=(0xa87858,0x94684c,.30,.0,1.4,0x4a6a5c),sfash=(0x6e605c,0x584c4a,.08,.0,1.5,0x3a3432),sfmarsh=(0x7a7a58,0x8a6c50,.24,.0,1.4,0x3f6458),sfautumn=(0xa8483c,0x90443a,.52,.0,1.4,0x8a2430),sfsalt=(0xd0b8b8,0xb8a0a8,.05,.0,1.6,0x7a5a6a),sfcanyon=(0xb4603c,0x924630,.04,.0,1.4,0x5a3a2c),sfbeach=(0xc09070,0xa87458,.10,.0,1.4,0x4a5f54),sffrost=(0xb0c0cc,0xa0b0c0,.10,.0,.10,0x5a7a8c))
def draw(e):
    d=LANDS[e]; g=land(e); sd=g['sd']; nd=d['nodes']; up=lambda a,i=cv2.INTER_CUBIC:cv2.resize(a.astype(np.float32),(W,H),interpolation=i)
    sm=pblur(g['m'].astype(np.float32),.8); M=up(sm)+(noise(7,3,sd+20,W,H)-.5)*.22; Lm=(M>.5).astype(np.uint8); di=cv2.distanceTransform(Lm,cv2.DIST_L2,5)/K; do=cv2.distanceTransform(1-Lm,cv2.DIST_L2,5)/K; edge=ss(.40,.60,M)[...,None]
    Z=np.maximum(up(g['h']),0); n1=noise(9,5,sd+21,W,H,.6,True); n2=noise(3,3,sd+22,W,H); mt=up(pblur(g['mt'],3)); Z+= (n1-.35)*(.012+.10*np.clip(mt,0,1)*ss(.12,.5,Z)); Z*=Lm
    U,V=np.meshgrid(np.arange(W,dtype=np.float32)/K+X0,np.arange(H,dtype=np.float32)/K+Y0)
    # climates spread out from the battles
    wn=(noise(70,4,sd+23,W,H)-.5)*70; acc=np.zeros((H,W,3),np.float32); acu=acc.copy(); act=acc.copy(); tot=np.full((H,W),1e-6,np.float32); wd=np.zeros((H,W),np.float32); fd=wd.copy(); sn=wd.copy(); dry=wd.copy(); wet=wd.copy(); BW={}
    pts=[(x,y,b,1.) for x,y,b in nd]+[(x,y,b,s) for x,y,b,s in d.get('climate',[])]
    for x,y,b,s in pts:
        B=BIO[b]; r=np.hypot(U-x,(V-y)*1.08)+wn; q=s*np.exp(-np.maximum(r,0)/27)+1e-5; q*=q; tot+=q; acc+=RGB(B[0])*q[...,None]; acu+=RGB(B[1])*q[...,None]; act+=RGB(B[5])*q[...,None]; wd+=B[2]*q; fd+=B[3]*q; sn+=B[4]*q
        if b in('dunes','canyon','salt','sfdunes','sfcanyon','sfsalt'): dry+=q
        if b in('marsh','paddy','sfmarsh'): wet+=q
    lo,hi,tc=acc/tot[...,None],acu/tot[...,None],act/tot[...,None]; wd/=tot; fd/=tot; sn/=tot; dry/=tot; wet/=tot
    gx,gy=cv2.Sobel(Z,cv2.CV_32F,1,0,ksize=3)/8*K,cv2.Sobel(Z,cv2.CV_32F,0,1,ksize=3)/8*K; slope=np.hypot(gx,gy)
    v=ss(.05,.50,Z)[...,None]; im=lo*(1-v)+hi*v; mo=ss(.42,.85,Z+(n1-.4)*.18)[...,None]; im=im*(1-mo)+RGB(d.get('rock',0x9e8a70))*mo
    t2=noise(18,5,sd+24,W,H); im*=(1+(t2-.5)*.20)[...,None]; im*=(1+(n2-.5)*.10)[...,None]
    rk=ss(.045,.11,slope)[...,None]*ss(.16,.40,Z)[...,None]; im=im*(1-rk*.62)+(np.array((140,122,102),np.float32)*(1-dry[...,None])+np.array((170,106,70),np.float32)*dry[...,None])*rk*.62
    # dunes, reeds
    dn=dry*(1-ss(.10,.24,Z))*ss(.55,.85,dry); im*=(1+.07*np.sin((U*.55+V*1.1+(t2-.5)*26)*1.5)*dn)[...,None]
    # fields: small strips that turn with the ground, thickest round the towns
    towns=[(a,b) for a,b,*_ in d['towns']]; tw=np.zeros((H,W),np.float32)
    for a,b in towns: tw=np.maximum(tw,np.exp(-(np.hypot(U-a,V-b)/26)**2))
    fm=ss(.42,.62,noise(34,3,sd+25,W,H)+tw*.34+(fd-.6)*.45)*(1-ss(.14,.26,Z))*ss(.020,.007,pblur(slope,3))*ss(3,7,di)*ss(.05,.4,fd); an=(noise(80,1,sd+26,W,H)*7).astype(np.float32); an=np.round(an*1.4)*.62; cu=(U*np.cos(an)+V*np.sin(an)); cv_=(-U*np.sin(an)+V*np.cos(an)); a1,b1=np.floor(cu/3.9),np.floor(cv_/2.3); hs=np.modf(np.abs(np.sin(a1*12.98+b1*78.23+np.round(an*9)*3.1))*43758.5)[0]
    pal=[RGB(c) for c in d.get('fields',(0xd2c07c,0xaab668,0x8aa25a,0xc8a868,0x9aae62))]; fc=np.zeros((H,W,3),np.float32)
    for i,c in enumerate(pal): fc+=((hs*len(pal)).astype(int)==i)[...,None]*c
    ed=np.minimum(np.minimum(cu/3.9-a1,1-(cu/3.9-a1))*3.9,np.minimum(cv_/2.3-b1,1-(cv_/2.3-b1))*2.3); fc*=(1-.26*ss(.40,.10,ed))[...,None]; fm=fm*(hs<.93); fm=fm*(.35+.65*noise(9,2,sd+33,W,H)); im=im*(1-.66*fm[...,None])+(fc*.72+im*.28)*.66*fm[...,None]
    # woods: crowns with their own light and shade
    fn=noise(40,5,sd+27,W,H,.6); wm=ss(.012,.055,fn-(.665-.34*wd)+ss(.004,.02,slope)*.02)*ss(2.,4.5,di)*(1-ss(.62,.86,Z+(sn>1)*0-.0))*(1-fm*.92)*(1-ss(.5,.9,dry)*.85); wm*=(1-tw*.55)
    for x,y,b in nd: wm*=ss(5,11,np.hypot(U-x,V-y))
    cr=np.zeros((H,W),np.float32); L_.crowns(cr,np.ascontiguousarray((wm*.98).astype(np.float32)),W,H,2.7,2.7,sd); wmk=(cr>0).astype(np.float32); wms=pblur(wm.astype(np.float32),1.2)
    tcol=tc*(.94+.26*(noise(4,2,sd+28,W,H)-.5)[...,None]*2); im=im*(1-wmk[...,None]*.90)+tcol*wmk[...,None]*.90
    # light: one sun in the north-west, softer light all round, dark hollows
    ZZ=Z*34+cr*.10; gx,gy=cv2.Sobel(ZZ,cv2.CV_32F,1,0,ksize=3)/8*K*.62,cv2.Sobel(ZZ,cv2.CV_32F,0,1,ksize=3)/8*K*.62; nz=1/np.sqrt(gx*gx+gy*gy+1); sh=np.zeros((H,W),np.float32)
    for az,k in((315,.62),(275,.16),(355,.16),(45,.06)): a=math.radians(az-90); lx,ly=math.cos(a),math.sin(a); sh+=k*np.clip((-(gx*lx+gy*ly)*.74+.67)*nz,0,2)
    big=pblur(cv2.resize(Z,(W//4,H//4),interpolation=cv2.INTER_AREA),7); big=cv2.resize(big,(W,H),interpolation=cv2.INTER_CUBIC); ao=np.clip(1-(big-Z)*2.1,.72,1.10); sh=sh/.67; sh=np.clip(.30+.74*sh,.28,1.62)*ao
    warm=np.clip(sh,0,1.4)[...,None]; im=im*warm*np.stack([1+.05*(sh-1),1+.02*(sh-1),1-.10*(sh-1)],-1)
    s_=ss(0,.09,Z+(n1-.4)*.16-sn*.92+.0)*ss(.13,.055,slope*.55); s_=np.maximum(s_,ss(.80,.93,Z+(n1-.4)*.12)*(sn<1.25))*(1-.55*wmk); sc=np.stack([232+0*sh,238+0*sh,246+0*sh],-1)*np.clip(.52+.50*sh,.45,1.08)[...,None]; im=im*(1-s_[...,None]*.93)+sc*s_[...,None]*.93
    # contour lines, as faint as on a printed sheet
    zc=pblur(Z,1.6); lv=zc*22; fr=np.abs(lv-np.round(lv)); gl=np.maximum(np.hypot(cv2.Sobel(lv,cv2.CV_32F,1,0,ksize=3),cv2.Sobel(lv,cv2.CV_32F,0,1,ksize=3))/8,1e-4); idx=(np.round(lv)%5==0); c_=np.clip(1.1-fr/gl,0,1)*(.16+.12*idx)*(1-s_*.5)*(zc>.03)*(gl<.42); im=im*(1-c_[...,None])+np.array((92,62,38),np.float32)*c_[...,None]
    # beach
    sand=ss(1.9,.7,di+(n2-.5)*1.4)*(1-ss(.03,.09,slope)); im=im*(1-sand[...,None]*.8)+RGB(d.get('sand',0xe2ce9e))*sand[...,None]*.8
    # sea: shelves and deeps, the engraver's lines along the shore
    dp=do+(pblur(noise(110,3,sd+29,W,H,.45),9)-.5)*46*ss(4,40,do); c0,c1,c2,c3=[RGB(c) for c in d.get('seac',(0x8fbfc4,0x5f9db4,0x3a7599,0x24557c))]; q1,q2,q3=ss(0,9,dp)[...,None],ss(9,34,dp)[...,None],ss(34,95,dp)[...,None]; se=c0*(1-q1)+c1*q1; se=se*(1-q2)+c2*q2; se=se*(1-q3)+c3*q3
    bl=pblur(cv2.resize(noise(26,6,sd+30,W,H,.6,True),(W//2,H//2)),1.5); bl=cv2.resize(bl,(W,H)); bx=cv2.Sobel(bl,cv2.CV_32F,1,1,ksize=5); se*=np.clip(1+(cv2.Sobel(bl,cv2.CV_32F,1,0,ksize=5)+cv2.Sobel(bl,cv2.CV_32F,0,1,ksize=5))*.028,.97,1.04)[...,None]; se*=(1+(n2-.5)*.04)[...,None]
    for i in range(6): r=1.5+i*1.55+i*i*.16; a=.34*(1-i/6.5); l_=np.clip(1-np.abs(do-r)*K*.85,0,1)*a; se=se*(1-l_[...,None])+np.array((226,240,238),np.float32)*l_[...,None]
    for dd,a in((26,.16),(52,.14),(88,.12)): f=np.abs(dp-dd)/np.maximum(np.hypot(cv2.Sobel(dp,cv2.CV_32F,1,0,ksize=3),cv2.Sobel(dp,cv2.CV_32F,0,1,ksize=3))/8,.05); l_=np.clip(1.2-f,0,1)*a; se=se*(1-l_[...,None])+np.array((196,222,230),np.float32)*l_[...,None]
    im=im*edge+se*(1-edge); co=np.clip(1-np.abs(M-.5)*9,0,1)*.62*(1-0); im=im*(1-co[...,None])+np.array((62,58,48),np.float32)*co[...,None]
    # rivers and lakes
    lake=((g['fill']-g['h'])>.016)&(g['di']>7); n_,lab,st,_=cv2.connectedComponentsWithStats(lake.astype(np.uint8)); LK=np.zeros((h,w),np.float32); lk=0
    for i in range(1,n_):
        if st[i,4]>55 and st[i,4]<5200: LK[lab==i]=1; lk+=1
    lm=ss(.42,.58,up(pblur(LK,.8)))[...,None]; ld=cv2.distanceTransform((lm[...,0]>.5).astype(np.uint8),cv2.DIST_L2,5)/K; im=im*(1-lm)+(RGB(0x86b4bc)*(1-ss(0,4,ld)[...,None])+RGB(0x4f8ba4)*ss(0,4,ld)[...,None])*lm; q=np.clip(1-np.abs(lm[...,0]-.5)*4,0,1)*.5; im=im*(1-q[...,None])+np.array((50,72,78),np.float32)*q[...,None]
    rv=rivers(g,d.get('rth',900)); RV=[]
    for p,a in rv: p=soft(p,7); k_=len(p); f_=np.minimum(1,np.arange(k_)/8)*np.minimum(1,np.arange(k_)[::-1]/8); tt=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; of=(np.sin(tt*.62+p[0,0])*.55+np.sin(tt*.27+p[0,1])*.9)*f_; dr=np.gradient(p,axis=0); dr/=np.hypot(dr[:,0],dr[:,1])[:,None]+1e-6; p=p+np.stack([-dr[:,1],dr[:,0]],1)*of[:,None]; wdt=np.clip(.35+np.sqrt(np.maximum(a-500,0))*.030,1.,d.get('rmax',5.6)); RV.append((p,wdt))
    keep=im*1; lk1=lm>.5
    for p,t in RV: vline(im,p,t+1.3,(58,78,76),.55)
    for p,t in RV: vline(im,p,t,(78,132,156),1.)
    for p,t in RV:
        if t.max()>3.4: vline(im,p,np.maximum(t-2.6,0)+.01 if 0 else np.where(t>3.2,t*.42,1),(112,164,182),.6)
    im=np.where(lk1,keep,im)
    # reeds
    if wet.max()>.3:
        rs=np.random.RandomState(sd); 
        for _ in range(2600):
            x,y=rs.randint(4,W-4),rs.randint(4,H-4)
            if wet[y,x]>.45 and Lm[y,x] and Z[y,x]<.16 and di[y,x]>2 and fm[y,x]<.5:
                cv2.line(im,(x-4,y),(x+4,y),(70,120,128),1,cv2.LINE_AA)
                for q in(-2,0,2): cv2.line(im,(x+q,y-1),(x+q+q//2,y-5),(74,98,60),1,cv2.LINE_AA)
    # roads: the campaign's own road and the country lanes between towns
    hq=cv2.GaussianBlur(g['h'],(0,0),1.0); sl=np.hypot(cv2.Sobel(hq,cv2.CV_32F,1,0,ksize=3),cv2.Sobel(hq,cv2.CV_32F,0,1,ksize=3))/8*Q; cost=1+sl*70+hq*2.2+(g['m']==0)*60+LK*40; cost+=np.minimum(9,np.sqrt(np.maximum(g['acc']-300,0))*.05)*(g['acc']>300); cost+=noise(9,2,sd+31)*.8; cost=np.ascontiguousarray(cost.astype(np.float32)); buf=np.zeros(20000,np.int32)
    def way(a,b,use=True):
        f=lambda p:int(np.clip((p[1]-Y0)*Q,1,h-2))*w+int(np.clip((p[0]-X0)*Q,1,w-2)); n=L_.road(cost,w,h,f(a),f(b),buf,20000); i=buf[:n][::-1]; p=np.stack([i%w,i//w],1)/Q+[X0,Y0]
        if use: cost.ravel()[i]=np.minimum(cost.ravel()[i],.45)
        p=soft(p.astype(float),34); p[0]=a[:2]; p[-1]=b[:2]; return p
    route=[]; first=d.get('start',(-70,nd[0][1]+6)); prev=first
    for i,(x,y,b) in enumerate(nd):
        if i in d.get('sail',{}): sp_=d['sail'][i]; route.append(('land',way(prev,sp_[0]))); route.append(('sea',smooth(sp_,16))); route.append(('land',way(sp_[-1],(x,y))))
        else: route.append(('land',way(prev,(x,y))))
        prev=(x,y)
    lanes=[]; T_=[(a,b) for a,b,*_ in d['towns']]+[(x,y) for x,y,_ in nd]; import itertools
    for i,(a,b) in enumerate(T_[:len(d['towns'])]):
        o=sorted([(math.hypot(a-p,b-q),(p,q)) for j,(p,q) in enumerate(T_) if j!=i])[:2]
        for ds,q in o:
            if ds>150: continue
            p=way((a,b),q); 
            if (g['m'].ravel()[(np.clip((p[:,1]-Y0)*Q,0,h-1).astype(int)*w+np.clip((p[:,0]-X0)*Q,0,w-1).astype(int))]==0).mean()<.03: lanes.append(p)
    for p in lanes: vline(im,p,2.6,(92,70,50),.55); vline(im,p,1.3,(236,220,180),.85)
    for t,p in route:
        if t=='land': vline(im,p,5.2,(76,52,36),.72); vline(im,p,3.2,(238,216,164),.95)
        else: vline(im,p,2.2,(244,240,220),.75,3)
    # ---- drawing with a pen from here on, at twice the size
    img=Image.fromarray(np.clip(im,0,255).astype(np.uint8)).convert('RGBA'); SS=2; lay=Image.new('RGBA',(W*SS,H*SS),(0,0,0,0)); D=ImageDraw.Draw(lay); q=K*SS; pt=lambda x,y:((x-X0)*q,(y-Y0)*q); rs=np.random.RandomState(sd+5)
    INKC=d.get('ink',(44,34,26)); F=lambda n,s:ImageFont.truetype(FD+n,int(s*q))
    busy=[(x-9,y-15,x+9,y+10) for x,y,_ in nd]+[(x-46,y+9,x+46,y+22) for x,y,_ in nd]; hit=lambda r:any(r[0]<b[2] and r[2]>b[0] and r[1]<b[3] and r[3]>b[1] for b in busy)
    if d.get('cardpad',True): busy.append((0,0,156,104))
    def houses(x,y,n,s,roof,wall=False):
        sp=[]
        for k in range(n): a,r=rs.rand()*6.28,s*math.sqrt(rs.rand()); sp.append((y+math.sin(a)*r*.75,x+math.cos(a)*r))
        for b,a in sorted(sp):
            z=(.95+rs.rand()*.55); an=(rs.randint(3)-1)*.5; c,s_n=math.cos(an),math.sin(an); X,Y=pt(a,b); R_=lambda u,v:(X+(u*c-v*s_n)*q,Y+(u*s_n+v*c)*q); D.polygon([R_(-z+.5,-.55*z+.5),R_(z+.6,-.55*z+.5),R_(z+.6,.6*z+.6),R_(-z+.5,.6*z+.6)],fill=(20,16,12,120)); rc=roof[rs.randint(len(roof))]; D.polygon([R_(-z,-.6*z),R_(z,-.6*z),R_(z,0),R_(-z,0)],fill=tuple(min(255,int(v*1.14)) for v in rc)+(255,)); D.polygon([R_(-z,0),R_(z,0),R_(z,.6*z),R_(-z,.6*z)],fill=tuple(int(v*.80) for v in rc)+(255,))
    ROOF=[tuple(int(v) for v in RGB(c)) for c in d.get('roofs',(0xa8553a,0x8c4632,0xb8784a,0x6e5a4a))]
    marks=[]
    for a,b,nm,sz in d['towns']:
        houses(a,b,(5,11,24)[sz],(1.6,3.0,5.2)[sz],ROOF); marks.append((a,b,nm,sz))
    for a,b,kind,*nm in d.get('sites',[]): site(D,pt,q,a,b,kind,d); nm and marks.append((a,b,nm[0],1))
    TF=d.get('font','im-fell-latin-400-normal.ttf'); TI=d.get('fontI','im-fell-latin-400-italic.ttf')
    halo=Image.new('L',(W*SS,H*SS),0); HD=ImageDraw.Draw(halo)
    for a,b,nm,sz in sorted(marks,key=lambda t:-t[3]):
        f=F(TF,(5.6,6.6,8.2)[sz]); tw_=D.textlength(nm,font=f)/q; hgt=(5.,5.8,7.4)[sz]; off=(2.6,4.2,6.4)[sz]; placed=False
        for dx,dy in((off,-hgt*.55),(-off-tw_,-hgt*.55),(-tw_/2,-off-hgt),(-tw_/2,off*.55),(off*.7,-off-hgt*.6),(off*.7,off*.4),(-off*.7-tw_,-off-hgt*.6),(-off*.7-tw_,off*.4)):
            r=(a+dx-1,b+dy-.5,a+dx+tw_+1,b+dy+hgt+1)
            if not hit(r) and r[0]>2 and r[2]<842 and r[1]>2 and r[3]<388: placed=True; break
        if not placed: print('  no room for',nm); continue
        busy.append(r); X,Y=pt(a+dx,b+dy); HD.text((X,Y),nm,font=f,fill=255,stroke_width=int(q*.75)); D.text((X,Y),nm,font=f,fill=INKC+(255,))
    def arc(txt,pts,size,font,col,sp,al=255,hl=0):   # letters along a curve
        f=F(font,size); p=smooth(pts,30); s=np.r_[0,np.cumsum(np.hypot(*np.diff(p,axis=0).T))]; ws=[D.textlength(c,font=f)/q for c in txt]; tot_=sum(ws)+sp*(len(txt)-1); u=(s[-1]-tot_)/2
        for c,wc in zip(txt,ws):
            m_=u+wc/2; x,y=np.interp(m_,s,p[:,0]),np.interp(m_,s,p[:,1]); x2,y2=np.interp(m_+1.5,s,p[:,0]),np.interp(m_+1.5,s,p[:,1]); x1,y1=np.interp(m_-1.5,s,p[:,0]),np.interp(m_-1.5,s,p[:,1]); an=-math.degrees(math.atan2(y2-y1,x2-x1)); z=int(size*q*2.2); g_=Image.new('L',(z,z),0); ImageDraw.Draw(g_).text((z/2,z/2),c,font=f,fill=al,anchor='mm'); g_=g_.rotate(an,Image.BICUBIC); X,Y=pt(x,y)
            if hl: h_=Image.new('L',(z,z),0); ImageDraw.Draw(h_).text((z/2,z/2),c,font=f,fill=hl,anchor='mm',stroke_width=int(q*.6)); h_=h_.rotate(an,Image.BICUBIC); halo.paste(255,(int(X-z/2),int(Y-z/2)),h_)
            lay.paste(col+(255,),(int(X-z/2),int(Y-z/2)),g_); u+=wc+sp
    for t,pts,sz,sp in d.get('ranges_n',[]): arc(t,pts,sz,TF,INKC,sp,235,150)
    for t,pts,sz,sp in d.get('sea_n',[]): arc(t,pts,sz,TI,(222,236,240),sp,215)
    for t,pts,sz,sp in d.get('river_n',[]): arc(t,pts,sz,TI,(34,70,92),sp,255,190)
    if d.get('rose'): rose(D,pt,q,*d['rose'],F,TF,INKC)
    if d.get('scale'): scale(D,pt,q,*d['scale'],F,TF)
    grat(D,pt,q,d,F,TF)
    halo=halo.resize((W,H),Image.LANCZOS); ha=np.asarray(halo).astype(np.float32)/255; ha=pblur(ha,1.6)[...,None]*.80; bs=np.asarray(img.convert('RGB')).astype(np.float32); bs=bs*(1-ha)+np.array((240,230,202),np.float32)*ha
    ly=np.asarray(lay.resize((W,H),Image.LANCZOS)).astype(np.float32); A=ly[...,3:]/255
    pm=np.asarray(lay).astype(np.float32); pm[...,:3]*=pm[...,3:]/255; pm=cv2.resize(pm,(W,H),interpolation=cv2.INTER_AREA); im=bs*(1-pm[...,3:]/255)+pm[...,:3]
    # printed on paper: a little grain, warmer or cooler by campaign
    pg=noise(1.2,2,sd+40,W,H); im*=(1+(pg-.5)*.055+(noise(160,3,sd+41,W,H)-.5)*.08)[...,None]; im=im*np.array(d.get('tone',(1,1,1)),np.float32); l=im.mean(2,keepdims=True); im=l+(im-l)*d.get('sat',1.)
    im=np.clip(im,0,255).astype(np.uint8); Image.fromarray(im).save(WORK+f'atlas_{e}.png'); 
    # what the living map needs to know
    rs=np.random.RandomState(sd+9); gl=[]; bt=[]
    for _ in range(6000):
        a,b=rs.rand()*880-20,rs.rand()*430-20; X,Y=int((a-X0)*K),int((b-Y0)*K); r=do[Y,X]
        if r>7 and len(gl)<110: gl.append([round(a),round(b)])
        if r>17 and len(bt)<8 and 10<a<834 and 10<b<380 and not(a<170 and b<120) and all(math.hypot(a-p[0],b-p[1])>70 for p in bt) and all(math.hypot(a-x,b-y)>34 for x,y,_ in nd): bt.append([round(a),round(b),round(float(min(11,r*.42)),1)])
    sm_=[[round(a+1.5,1),round(b-1.5,1)] for a,b,nm,sz in d['towns'] if sz>0][:9]
    def thin(p):
        o=cv2.approxPolyDP(np.float32(p).reshape(-1,1,2),.35,False).reshape(-1,2); return [[round(float(a),1),round(float(b),1)] for a,b in o]
    json.dump(dict(n=[[x,y] for x,y,_ in nd],gl=gl,boat=bt,smoke=sm_,road=join(route,sorted(d.get('sail',{})),thin),sail=sorted(d.get('sail',{}))),open(WORK+f'atlas_{e}.json','w')); print(e,'rivers',len(RV),'lakes',lk,'lanes',len(lanes),flush=True)
def join(rt,sail,thin):
    o=[]; i=0
    while i<len(rt):
        if len(o) in sail: o.append(thin(rt[i][1])+thin(rt[i+1][1])[1:]+thin(rt[i+2][1])[1:]); i+=3
        else: o.append(thin(rt[i][1])); i+=1
    return o
def site(D,pt,q,a,b,kind,d):
    X,Y=pt(a,b); R=lambda x0,y0,x1,y1,c:D.rectangle([X+x0*q,Y+y0*q,X+x1*q,Y+y1*q],fill=c); T=lambda p,c:D.polygon([(X+x*q,Y+y*q) for x,y in p],fill=c); st=(196,186,166,255); sk=(142,130,112,255); rf=(120,60,44,255); dk=(40,34,28,255)
    D.ellipse([X-4.6*q,Y-.6*q,X+6.6*q,Y+3.0*q],fill=(20,16,10,90))
    if kind=='castle': R(-4,-3,4,2,st); R(1.4,-3,4,2,sk); [ (R(x,-6.2,x+2.2,2.2,st),R(x+1.3,-6.2,x+2.2,2.2,sk),T([(x-.4,-6.2),(x+1.1,-9),(x+2.6,-6.2)],rf)) for x in(-5,2.8)]; R(-1.5,-7.6,1.5,-2,st); R(.4,-7.6,1.5,-2,sk); T([(-2,-7.6),(0,-11),(2,-7.6)],rf); R(-.8,-.4,.8,2,dk)
    elif kind=='jcastle':
        T([(-5,2.4),(5,2.4),(3.8,-1),(-3.8,-1)],(150,142,128,255)); y=-1
        for wd in(3.6,2.7,1.8): R(-wd,y-2.2,wd,y,(240,236,224,255)); R(wd*.35,y-2.2,wd,y,(204,198,186,255)); T([(-wd-1.2,y-2.0),(wd+1.2,y-2.0),(wd-.4,y-3.4),(-wd+.4,y-3.4)],(58,64,72,255)); y-=3.2
        T([(-1.6,y+.1),(1.6,y+.1),(0,y-1.8)],(58,64,72,255))
    elif kind=='fort': T([(-5,1.4),(0,3.6),(5,1.4),(5,-1.2),(0,.9),(-5,-1.2)],(120,86,54,255)); T([(-5,-1.2),(0,.9),(5,-1.2),(0,-3.2)],(170,136,92,255)); R(-1.6,-3.6,1.6,-.8,(196,96,60,255))
    elif kind=='abbey': R(-3.4,-2.6,3.0,2,st); T([(-3.8,-2.6),(3.2,-2.6),(2.4,-4.4),(-3,-4.4)],rf); R(-5,-5.4,-3,2,sk); T([(-5.3,-5.4),(-4,-10),(-2.7,-5.4)],(80,76,72,255))
    elif kind=='pagoda':
        y=2
        for wd in(2.8,2.3,1.8,1.3): R(-wd*.62,y-2,wd*.62,y,(196,74,52,255)); T([(-wd-.5,y-1.8),(wd+.5,y-1.8),(wd*.5,y-3),(-wd*.5,y-3)],(52,56,62,255)); y-=2.7
        R(-.15,y-2,.15,y,dk)
    elif kind=='torii': c=(200,62,40,255); R(-2.6,-3.6,-1.9,2,c); R(1.9,-3.6,2.6,2,c); T([(-4,-4.8),(4,-4.8),(3.4,-3.6),(-3.4,-3.6)],(60,34,30,255)); R(-2.9,-2.6,2.9,-2.0,c)
    elif kind=='stones': [ (R(x,-3+abs(x)*.2,x+1.2,1.4,(150,146,138,255)),R(x+.7,-3+abs(x)*.2,x+1.2,1.4,(104,100,94,255))) for x in(-4.4,-1.8,.8,3.2)]; R(-1.9,-3.4,2.1,-2.4,(150,146,138,255))
    elif kind=='tower': R(-1.6,-6,1.6,2,st); R(.4,-6,1.6,2,sk); R(-2.2,-7.4,2.2,-6,st); T([(-.9,-7.4),(0,-10),(.9,-7.4)],(230,140,50,255))
    elif kind=='star': T([(math.sin(i*math.pi/8)*(5 if i%2==0 else 3.1),-1-math.cos(i*math.pi/8)*(5 if i%2==0 else 3.1)*.8) for i in range(16)],(120,104,80,255)); T([(math.sin(i*math.pi/8)*(3.8 if i%2==0 else 2.4),-1.4-math.cos(i*math.pi/8)*(3.8 if i%2==0 else 2.4)*.8) for i in range(16)],(196,178,136,255)); R(-1.2,-2.6,1.2,-.8,rf)
    elif kind=='dome':  # a town under glass
        D.pieslice([X-4.4*q,Y-4.6*q,X+4.4*q,Y+4.2*q],180,360,fill=(120,214,226,150)); D.arc([X-4.4*q,Y-4.6*q,X+4.4*q,Y+4.2*q],180,360,fill=(226,250,252,255),width=max(1,int(.35*q))); R(-4.6,-.5,4.6,.5,(66,76,88,255)); [R(x,y,x+1,-.5,(230,236,238,255)) for x,y in((-2.6,-2.0),(-1.2,-3.2),(.2,-2.6),(1.6,-1.8))]
    elif kind=='spire': T([(-1.7,2),(1.7,2),(.35,-9),(-.35,-9)],(74,80,92,255)); T([(0,2),(1.7,2),(.35,-9),(0,-9)],(46,50,60,255)); [R(-w_,y,w_,y+.6,(120,232,244,255)) for w_,y in((1.6,-1),(1.3,-3.6),(1.0,-6))]; D.ellipse([X-.9*q,Y-10.4*q,X+.9*q,Y-8.6*q],fill=(255,120,90,255))
    elif kind=='works': R(-4,-2.4,4,2,(70,66,68,255)); R(1,-2.4,4,2,(48,44,48,255)); [R(x,-6.4,x+1.3,-2.4,(92,84,82,255)) for x in(-3.2,-1.2,.8)]; [R(x,-.8,x+.9,.2,(255,140,60,255)) for x in(-3,-1,1,2.6)]
    elif kind=='gun': T([(-4,2),(4,2),(2.4,-1),(-2.4,-1)],(82,92,106,255)); D.line([X-1*q,Y-1*q,X+6*q,Y-8*q],fill=(52,58,70,255),width=int(1.5*q)); D.line([X+4.8*q,Y-6.8*q,X+6*q,Y-8*q],fill=(255,130,90,255),width=int(1.6*q))
    elif kind=='lighthouse': T([(-1.2,2),(1.2,2),(.8,-6),(-.8,-6)],(236,230,216,255)); R(-1,-3.2,1,-1.6,(180,60,44,255)); R(-1,-7.6,1,-6,(240,200,90,255)); T([(-1.3,-7.6),(1.3,-7.6),(0,-9)],dk)
def rose(D,pt,q,x,y,r,F,TF,ink):
    X,Y=pt(x,y); c=(232,240,238,225); 
    for k,(rr,a) in enumerate(((1.0,190),(.94,120),(.62,150))): D.ellipse([X-r*rr*q,Y-r*rr*q,X+r*rr*q,Y+r*rr*q],outline=c[:3]+(a,),width=max(1,int(.35*q)))
    for i in range(32): a=i*math.pi/16; r0=.94 if i%2 else .86; D.line([X+math.sin(a)*r*r0*q,Y-math.cos(a)*r*r0*q,X+math.sin(a)*r*q,Y-math.cos(a)*r*q],fill=c[:3]+(170,),width=max(1,int(.3*q)))
    for sc,st,al in((.60,1,170),(.92,0,240)):
        for i in range(4):
            a=(i*2+st)*math.pi/4; tip=(X+math.sin(a)*r*sc*q,Y-math.cos(a)*r*sc*q)
            for s in(-1,1): b=a+s*math.pi/4; w_=r*.15*q; D.polygon([tip,(X+math.sin(b)*w_,Y-math.cos(b)*w_),(X,Y)],fill=(c[:3] if s<0 else (52,84,104))+(al,))
    f=F(TF,r*.42); D.text((X,Y-r*1.30*q),'N',font=f,fill=c,anchor='mm')
def scale(D,pt,q,x,y,lb,F,TF):
    X,Y=pt(x,y); c=(232,240,238,230); n=4; s=14
    for i in range(n): D.rectangle([X+i*s*q,Y,X+(i+1)*s*q,Y+1.5*q],fill=c if i%2==0 else (40,66,84,220),outline=c,width=max(1,int(.25*q)))
    f=F(TF,5.2); D.text((X,Y-1.0*q),'0',font=f,fill=c,anchor='mb'); D.text((X+n*s*q,Y-1.0*q),lb,font=f,fill=c,anchor='mb')
def grat(D,pt,q,d,F,TF):
    g=d.get('grid'); c=(20,26,24,34)
    if g=='mil':
        f=F(TF,5.0)
        for i in range(-1,15):
            x=i*65+12; D.line([*pt(x,Y0),*pt(x,Y0+UH)],fill=(16,20,16,58),width=max(1,int(.28*q))); 
            for yy_ in(8,): D.text(pt(x+1.4,yy_-4),str(40+i),font=f,fill=(16,22,18,190))
        for j in range(-1,8):
            y=j*65+22; D.line([*pt(X0,y),*pt(X0+UW,y)],fill=(16,20,16,58),width=max(1,int(.28*q))); D.text(pt(836,y+1),str(71+j),font=f,fill=(16,22,18,190))
    else:   # meridians and parallels, gently bent
        for i in range(-2,12):
            p=[pt(i*92+(t-195)*(i*92-422)*.00022+10,t) for t in range(Y0,Y0+UH+1,22)]; D.line(p,fill=c,width=max(1,int(.3*q)))
        for j in range(-1,7):
            p=[pt(t,j*88+30+((t-422)/422)**2*9) for t in range(X0,X0+UW+1,24)]; D.line(p,fill=c,width=max(1,int(.3*q)))
if __name__=='__main__':
    for e in sys.argv[1:] or list(LANDS): draw(e)
