# paints the skins. Every texel knows where on the head it lies, so brows, lashes, lips, stubble, hair and pores are drawn there and not on the corners of the mesh
# out: colour of four skins (rgb, a = how thin the flesh is there: light shines through ears and nose wings), and one relief map (rg slope, b shade in the hollows, a hair)
import sys; sys.path.insert(0,'/tmp/man'); import numpy as np, cv2; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter as gf, map_coordinates
from prep import VT,FU,MH; import base64
SK='/home/claude/dl/mh/md/package/public/data/skins/'
S=1024; HH=780; rng=np.random.default_rng(5); ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
z=np.load('/tmp/ppl/heads.npz'); P=z['a_P']; N=z['a_N']; uv=z['uv']; F=z['F']; sv={int(v):q for v,q in zip(z['sv'],z['su'])}
import skin_uv as SU
def tris(F):
    T=[]
    for f in F:
        T.append(f[:3]); 
        if f[2]!=f[3]: T.append([f[0],f[2],f[3]])
    return np.array(T)
K=SU.Skin(z); TT=K.index(F); of=np.array(K.of); m=(K.uv[TT][:,:,0]>-100).all(1); TT=TT[m]; X=K.uv[TT]; T=of[TT]; bad=(X.max(1)-X.min(1)).max(1); print('longest triangles',np.sort(bad)[-5:].round(),'corners',len(of)); T=T[bad<190]; TT=TT[bad<190]; X=X[bad<190]; HD=S; HH=S
def raster(X,att,W,Hh):
    out=np.full((Hh,W,att.shape[-1]),np.nan,np.float32)
    for t in range(len(X)):
        a,b,c=X[t]; x0,y0=np.floor(X[t].min(0)-1).astype(int); x1,y1=np.ceil(X[t].max(0)+1).astype(int); x0=max(x0,0);y0=max(y0,0);x1=min(x1,W-1);y1=min(y1,Hh-1)
        if x1<x0 or y1<y0: continue
        xx,yy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5); d=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1])
        if abs(d)<1e-9: continue
        u=((xx-a[0])*(c[1]-a[1])-(c[0]-a[0])*(yy-a[1]))/d; v=((b[0]-a[0])*(yy-a[1])-(xx-a[0])*(b[1]-a[1]))/d; m=(u>=-.02)&(v>=-.02)&(u+v<=1.02); q=att[t]; out[y0:y1+1,x0:x1+1][m]=(q[0]+(q[1]-q[0])*u[...,None]+(q[2]-q[0])*v[...,None])[m]
    return out
def fill(I,it=40):
    m=~np.isnan(I[...,0]); O=np.nan_to_num(I); k=np.ones((3,3))
    for _ in range(it):
        w=cv2.filter2D(m.astype(np.float32),-1,k); q=cv2.filter2D(O*m[...,None].astype(np.float32),-1,k); 
        if q.ndim==2: q=q[...,None]
        n=(~m)&(w>0); O[n]=q[n]/w[n][:,None]; m=m|n
    O[~m]=O[m].mean(0); return O
O=raster(X,np.concatenate([P[T],N[T]],-1),S,HH); cov=~np.isnan(O[...,0]); O=fill(O,24); o=O[...,:3]; nn=O[...,3:]; nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9
x=np.abs(o[...,0]); y=o[...,1]; zz=o[...,2]; mo=z['a_mo']; ec=z['a_ec']; er=float(z['a_er']); print('covered',cov.mean().round(2))
def nse(sz,seed=0): 
    r=np.random.default_rng(seed); q=r.random((int(HH/sz)+3,int(S/sz)+3)).astype(np.float32); return cv2.resize(q,(S,HH),interpolation=cv2.INTER_CUBIC)
SMM=S/.68/ (1/ (np.linalg.norm(np.diff(o[HH//2],axis=0),axis=-1)[S//2-60:S//2+60].mean()*1000*S/.68)) if False else None
mm=np.linalg.norm(o[:,1:]-o[:,:-1],axis=-1).mean()*1000; 0 and print('mm a texel, about',np.median(np.linalg.norm(o[300:600,1:]-o[300:600,:-1],axis=-1)[:,350:650])*1000)
# where a point of the head lies on the skin
tr=cKDTree(o[cov]); iy,ix=np.where(cov)
def tex(p): d,i=tr.query(p); return np.c_[ix[i],iy[i]].astype(float),d
# ---- colour, enlarged from the CC0 maps, the painted-on brows and the small print of the enlargement taken out
def load(p): a=cv2.imread(SK+p)[...,::-1].astype(np.float32)/255; return a**2.2
_uvs={}
for f_ in FU['body']:
    for a_,b_ in f_: _uvs.setdefault(a_,set()).add(b_)
ids=z['ids']
def src(v,neck):
    L=[VT[q] for q in _uvs.get(int(ids[v]),[])]; L=[q for q in L if (q[0]<.64 and q[1]>.75)==neck and (neck or q[0]>.635)]; return L
def smap():
    c=np.zeros((len(T),3,2))
    for t in range(len(T)):
        nkc=X[t][:,1].min()>=SU.HH
        for j in range(3):
            L=src(T[t][j],nkc)
            if not L and nkc: d=np.linalg.norm(P[NV]-P[T[t][j]],axis=1); L=src(NV[d.argmin()],True)
            if len(L)>1: cx=P[T[t]][:,0].mean()*K.SG if not nkc else P[T[t]][:,0].mean()*SGN; L=sorted(L,key=lambda q:q[1] if not nkc else q[0]); L=[L[-1] if cx>0 else L[0]]
            c[t,j]=L[0] if L else (.8,.5)
    return c
NV=np.where(z['nk'])[0]; _v=[v for v in NV if abs(P[v][0])>.03]; SGN=np.sign(np.corrcoef([P[v][0] for v in _v],[src(v,True)[0][0] for v in _v])[0,1]); C=smap()
def lift(a):
    h=a.shape[0]; U=raster(X,C,S,HH); U=fill(U,24); mx=U[...,0]*h; my=(1-U[...,1])*h; b=np.stack([map_coordinates(a[...,k],[my-.5,mx-.5],order=3,mode='nearest') for k in range(3)],-1); return np.clip(gf(b,(1.2,1.2,0)),.002,1)
t=np.clip((x-.0105)/.0475,0,1); yb=ec[1]+.0170+.0066*np.sin(np.pi*np.clip(t*.80,0,1))-.0030*t
browz=np.exp(-((y-yb)/.0085)**4)*(x>.004)*(x<.064)*(zz>.0); hairline=np.interp(zz,[-.12,-.075,-.055,-.030,-.012,.012,.030,.050,.075,.10],[1.612,1.622,1.650,1.728,1.700,1.716,1.756,1.768,1.774,1.774]); ear=(x>.0725)&(y<1.735)&(y>1.640)&(zz>-.050)&(zz<.022)
scalp=ss(-.010,.016,y-hairline+(nse(7,3)-.5)*.010)*(y>1.60)*(~ear)
def clean(b,k):
    w=1-np.clip(np.maximum(browz,scalp*1.0),0,1); sm=lambda s:gf(b*w[...,None],(s,s,0))/(gf(w,s)[...,None]+1e-3); f_=np.clip(np.maximum(browz,ss(-.022,.004,y-hairline)*(y>1.60)*(~ear)),0,1)[...,None]; q=sm(26); return b*(1-f_)+q*f_
lip=np.exp(-((x/.0245)**4))*np.exp(-((y-mo[1]+.0008)/.0092)**4)*(zz>mo[2]-.020)
def G(cx,cy,sx,sy): return np.exp(-((x-cx)/sx)**2-((y-cy)/sy)**2)*(zz>.0)
tip=P[P[:,2].argmax()]
thin=np.clip(ss(.074,.082,x)*(y>1.640)*(y<1.735)*(zz<.024)*(zz>-.055)+.55*G(.0125,tip[1]-.004,.0055,.007),0,1)
flush=.75*G(0,tip[1],.013,.011)+.55*G(.040,1.655,.020,.016)+.35*G(0,1.592,.016,.010)+.85*ss(.074,.082,x)*ear
def skin(src,red,tone,mot,seed):
    b=clean(lift(load(src)),0); m=np.median(b[(cov)&(y>1.63)&(y<1.68)&(zz>.03)],0); b=m+(b-m)*mot
    fr=flush[...,None]; b=b*(1-fr*np.array(red)); 
    # uneven, as skin is: large soft patches, small vessels, freckles
    n1=gf(nse(40,seed),3)-.5; n2=nse(9,seed+1)-.5; n3=nse(2.6,seed+2)-.5; b=b*(1+n1[...,None]*[.10,.16,.18]+n2[...,None]*[.05,.09,.10]+n3[...,None]*[.030,.045,.05]); b=b*np.array(tone); return np.clip(b,.002,1)
SKN={
 'fair':skin('young_caucasian_male/textures/young_lightskinned_male_diffuse.png',(.02,.26,.24),(1.0,.97,.95),.9,11),
 'ruddy':skin('middleage_caucasian_male/textures/middleage_lightskinned_male_diffuse.png',(.0,.34,.34),(.96,.86,.80),1.1,21),
 'asian':skin('young_asian_male/textures/young_lightskinned_male_diffuse3.png',(.03,.20,.18),(.94,.90,.80),.9,31),
 'dark':skin('middleage_african_male/textures/middleage_darkskinned_male_diffuse.png',(.02,.14,.14),(1.10,1.04,1.0),.9,41)}
# ---- lines drawn hair by hair, at three times the size
Q=3; hm=np.zeros((HH*Q,S*Q),np.uint8)
def strokes(p0,dv,ln,w,val,bend=None):
    a,_=tex(p0); 
    # a step along the skin in the wanted direction, found on the head itself
    b,_=tex(p0+dv*ln[:,None]*.5); c,_=tex(p0+dv*ln[:,None]+(0 if bend is None else bend))
    for i in range(len(a)):
        if np.abs(c[i]-a[i]).max()>70: continue
        pts=np.array([a[i],b[i],c[i]])+.5; k=np.linspace(0,1,5)[:,None]; q=(1-k)**2*pts[0]+2*k*(1-k)*(2*pts[1]-(pts[0]+pts[2])/2)+k*k*pts[2]; cv2.polylines(hm,[np.round(q*Q*16).astype(np.int32)],False,int(val[i]),max(1,int(w[i])),cv2.LINE_AA,4)
def surf(px,py):   # the point of the face in front of (x,y)
    m=cov&(zz>.0); f=cKDTree(np.c_[o[m][:,0],o[m][:,1]]); d,i=f.query(np.c_[px,py]); return o[m][i]
for s in(1,-1):
    n=430; t_=rng.random(n)**.92; w_=(.0040-.0024*t_)*(1-.35*(t_<.08)); yy=ec[1]+.0170+.0066*np.sin(np.pi*np.clip(t_*.80,0,1))-.0030*t_+(rng.random(n)*2-1)*w_*.8-.0004; px=s*(.0140+.0435*t_); p0=surf(px,yy); an=np.interp(t_,[0,.15,.5,1],[1.25,.80,.32,-.12])+rng.normal(0,.16,n)-(yy-(ec[1]+.017))*20; dv=np.c_[s*np.cos(an),np.sin(an),np.zeros(n)]; strokes(p0,dv,rng.uniform(.0050,.0088,n)*(1-.35*t_),rng.integers(1,3,n),rng.uniform(90,215,n))
brow=cv2.resize(hm,(S,HH),interpolation=cv2.INTER_AREA).astype(np.float32)/255; hm[:]=0
# cropped hair: grows from the crown forwards, down at the sides, down at the nape
idx=np.where((scalp>.12)&cov); k=rng.choice(len(idx[0]),46000); py,px=idx[0][k],idx[1][k]; keep=rng.random(len(k))<scalp[py,px]**1.1; py,px=py[keep],px[keep]; p0=o[py,px]; n0=nn[py,px]; dn=np.array([0,-1.,.0])[None]+np.c_[np.zeros(len(p0)),np.zeros(len(p0)),np.where(p0[:,2]>-.02,.55,-.25)]; dn=dn+rng.normal(0,.22,dn.shape); dn-=n0*(dn*n0).sum(1,keepdims=True); dn/=np.linalg.norm(dn,axis=1,keepdims=True)+1e-9; strokes(p0,dn,rng.uniform(.0035,.0085,len(p0)),rng.integers(1,3,len(p0)),rng.uniform(110,255,len(p0)))
hair=cv2.resize(hm,(S,HH),interpolation=cv2.INTER_AREA).astype(np.float32)/255; hm[:]=0; hair=np.clip(hair*1.15+scalp*.42*gf(scalp,2),0,1)*np.clip(scalp*1.6,0,1)
# stubble, one hair at a time
m=mo[1]; lipl=np.exp(-((x/.026)**4))*np.exp(-((y-m)/.0098)**4)*(zz>mo[2]-.02); st=ss(m+.026,m+.010,y)*ss(1.500,1.545,y)*ss(-.030,-.004,zz)*(1-lipl); side=ss(.050,.062,x)*ss(1.712,1.690,y)*ss(-.018,.0,zz)*ss(1.54,1.58,y)*(~ear); st=np.clip(np.maximum(st,side*.8),0,1)*(1-.55*np.exp(-((x-.030)**2+(y-m-.014)**2)/.00020)); st*=1-.5*np.exp(-(x/.004)**2-((y-m-.013)/.006)**2)
idx=np.where((st>.10)&cov); k=rng.choice(len(idx[0]),17000); py,px=idx[0][k],idx[1][k]; keep=rng.random(len(k))<st[py,px]; py,px=py[keep],px[keep]; p0=o[py,px]; n0=nn[py,px]; dn=np.tile([0.,-1,.15],(len(p0),1))+rng.normal(0,.30,(len(p0),3)); dn-=n0*(dn*n0).sum(1,keepdims=True); dn/=np.linalg.norm(dn,axis=1,keepdims=True)+1e-9; strokes(p0,dn,rng.uniform(.0007,.0020,len(p0)),np.ones(len(p0)),rng.uniform(120,255,len(p0)))
stub=cv2.resize(hm,(S,HH),interpolation=cv2.INTER_AREA).astype(np.float32)/255; stub=np.clip(stub+gf(stub,3)*.35,0,1)
# ---- lid margins and lashes
de=np.minimum(np.linalg.norm(o-ec,axis=-1),np.linalg.norm(o-ec*[-1,1,1],axis=-1)); front=(zz>.040); lid=ss(er+.0030,er+.0012,de)*front; crease=np.exp(-((de-er-.0040)/.0011)**2)*front*(y>ec[1]+.004)
lash=ss(er+.0021,er+.0008,de)*front*np.where(y>ec[1]-.001,1,.45)
for k_ in SKN:
    b=SKN[k_]; b*=(1-.30*crease[...,None]*np.array([.8,1,1])); wet=np.exp(-((de-er-.0010)/.0007)**2)*front*(y<ec[1]); b[:]=b*(1-.5*wet[...,None])+np.array([.34,.13,.10])*np.minimum(b.mean(-1,keepdims=True)*2.4,1)*.5*wet[...,None]; b[:]=b*(1-.86*lash[...,None])
    L=lip[...,None]; lc=b*np.array([.94,.66,.64] if k_!='dark' else [.98,.80,.80]); b[:]=b*(1-.8*L)+lc*.8*L; ln=np.exp(-((y-mo[1]-.0004*np.sin(x*260))/.0010)**2)*(x<.0245)*(zz>.05); b[:]=b*(1-.72*ln[...,None]); 
    nos=np.exp(-((x-.0078)/.0042)**2-((y-tip[1]+.0105)/.0034)**2)*(zz>.075)*(nn[...,1]<-.25); b[:]=b*(1-.85*nos[...,None])
# ---- relief: pores, fine lines, lips, in metres
def cells(d,seed):   # distance to the nearest of many scattered points
    r=np.random.default_rng(seed); n=int(S*HH/d**2); p=np.c_[r.random(n)*S,r.random(n)*HH]; g=np.stack(np.meshgrid(np.arange(S)+.5,np.arange(HH)+.5),-1).reshape(-1,2); q,_=cKDTree(p).query(g); return q.reshape(HH,S)/d
pd=np.clip(.35+.9*G(0,tip[1],.020,.022)+.7*G(.030,1.655,.022,.018)+.35*(y>1.70)*(zz>.03),0,1.3)*(1-lipl)*(1-.8*crease)
h=-np.exp(-(cells(5.2,1)/.30)**2)*.000075*pd-np.exp(-(cells(3.4,2)/.33)**2)*.000026+(nse(2.2,7)-.5)*.000030+(nse(5,8)-.5)*.00005
h+=-lipl*(.5+.5*np.sin(o[...,0]*2600+nse(8,9)*3))**4*.00010; h+=-np.exp(-((y-mo[1])/.0009)**2)*(x<.0245)*(zz>.05)*.0006
fl=np.zeros_like(h)
for i,yy in enumerate((1.727,1.7355,1.744)): fl+=np.exp(-((y-yy-.0016*np.cos(x*60+i))/.0007)**2)*ss(.045,.028,x)*(zz>.04)
an=np.arctan2(y-ec[1]+.001,x-.0455); rr=np.hypot(y-ec[1]+.001,x-.0455); fl+=.8*np.exp(-((np.abs(((an*2.1+.5)%1)-.5))/.045)**2)*ss(.004,.008,rr)*ss(.022,.013,rr)*(x>.046)*front; fl+=.8*np.exp(-((de-er-.0092)/.0008)**2)*front*(y<ec[1]-.004)*ss(.012,.022,x)
h_age=-gf(fl,.8)*.00042; h+=stub*.00012+hair*.00050+brow*.00030
dx=np.linalg.norm(np.gradient(o,axis=1),axis=-1)+1e-6; dy=np.linalg.norm(np.gradient(o,axis=0),axis=-1)+1e-6; dx=np.clip(gf(dx,2),1.5e-4,2e-3); dy=np.clip(gf(dy,2),1.5e-4,2e-3)
def slope(h): return np.stack([-np.gradient(h,axis=1)/dx,-np.gradient(h,axis=0)/dy],-1)
g0=slope(h); g1=slope(h_age); cav=np.clip(1+ (h-gf(h,2.5))*5200,.55,1.12); mask=np.clip(np.maximum(np.maximum(brow*1.05,hair),0),0,1)
np.savez_compressed('/tmp/ppl/skin.npz',**{k:v.astype(np.float32) for k,v in SKN.items()},thin=thin.astype(np.float32),g0=g0.astype(np.float32),g1=g1.astype(np.float32),cav=cav.astype(np.float32),hair=mask.astype(np.float32),stub=stub.astype(np.float32),cov=cov)
pv=[]
for k_ in SKN: b=SKN[k_]*(1-mask[...,None])+np.array([.035,.024,.016])*mask[...,None]; pv.append((np.clip(b,0,1)**(1/2.2)*255).astype(np.uint8))
cv2.imwrite('/tmp/ppl/skin.jpg',np.hstack([pv[0],pv[1]])[...,::-1],[1,92]); print('done')
