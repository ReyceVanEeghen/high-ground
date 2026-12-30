# paints the skins. Every texel knows where on the head it lies, so brows, lashes, lips, stubble, hair and pores are drawn there and not on the corners of the mesh
# out: colour of four skins (rgb, a = how thin the flesh is there: light shines through ears and nose wings), and one relief map (rg slope, b shade in the hollows, a hair)
import sys; sys.path.insert(0,'/tmp/man'); import numpy as np, cv2; from scipy.spatial import cKDTree; from scipy.ndimage import gaussian_filter as gf, map_coordinates
from prep import VT,FU,MH; import base64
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
from ras import raster,fill
O=raster(X,np.concatenate([P[T],N[T],z['a_A'][T][...,None]],-1),S,HH); cov=~np.isnan(O[...,0]); O=fill(O,24); o=O[...,:3]; nn=O[...,3:6]; amb=np.clip(gf(O[...,6],4),0,1); nn/=np.linalg.norm(nn,axis=-1,keepdims=True)+1e-9
x=np.abs(o[...,0]); y=o[...,1]; zz=o[...,2]; mo=z['a_mo']; ec=z['a_ec']; er=float(z['a_er']); print('covered',cov.mean().round(2))
def nse(sz,seed=0): 
    r=np.random.default_rng(seed); q=r.random((int(HH/sz)+3,int(S/sz)+3)).astype(np.float32); return cv2.resize(q,(S,HH),interpolation=cv2.INTER_CUBIC)
SMM=S/.68/ (1/ (np.linalg.norm(np.diff(o[HH//2],axis=0),axis=-1)[S//2-60:S//2+60].mean()*1000*S/.68)) if False else None
mm=np.linalg.norm(o[:,1:]-o[:,:-1],axis=-1).mean()*1000; 0 and print('mm a texel, about',np.median(np.linalg.norm(o[300:600,1:]-o[300:600,:-1],axis=-1)[:,350:650])*1000)
# where a point of the head lies on the skin
tr=cKDTree(o[cov]); iy,ix=np.where(cov)
def tex(p): d,i=tr.query(p); return np.c_[ix[i],iy[i]].astype(float),d
# ---- colour. All of it is ours: a base tone per man, warm and cool zones laid over it, then the small unevenness of real skin
t=np.clip((x-.0105)/.0475,0,1); yb=ec[1]+.0170+.0066*np.sin(np.pi*np.clip(t*.80,0,1))-.0030*t
browz=np.exp(-((y-yb)/.0085)**4)*(x>.004)*(x<.064)*(zz>.0); hairline=np.interp(zz,[-.12,-.075,-.055,-.030,-.012,.012,.030,.050,.075,.10],[1.612,1.622,1.650,1.728,1.700,1.716,1.756,1.768,1.774,1.774]); rim_=np.interp(zz,[-.050,-.030,-.005,.015,.022],[1.660,1.712,1.728,1.715,1.690]); ear=(x>.0735)&(y<rim_)&(y>1.640)&(zz>-.050)&(zz<.022)
scalp=ss(-.010,.018,y-hairline+(nse(7,3)-.5)*.012)*(y>1.60)*(1-gf(ear.astype(float),2.5))
lip=np.exp(-((x/.0245)**4))*np.exp(-((y-mo[1]+.0008)/.0092)**4)*(zz>mo[2]-.020)
def G(cx,cy,sx,sy): return np.exp(-((x-cx)/sx)**2-((y-cy)/sy)**2)*(zz>.0)
tip=P[P[:,2].argmax()]
thin=np.clip(ss(.074,.082,x)*(y>1.640)*(y<1.735)*(zz<.024)*(zz>-.055)+.55*G(.0125,tip[1]-.004,.0055,.007),0,1)
flush=.75*G(0,tip[1],.013,.011)+.55*G(.040,1.655,.020,.016)+.35*G(0,1.592,.016,.010)+.85*ss(.074,.082,x)*ear
m=mo[1]; beardz=np.clip(ss(m+.028,m+.008,y)*ss(1.505,1.550,y)*ss(-.030,-.002,zz),0,1)
socket=G(.0285,ec[1]-.004,.0175,.0095)+.6*G(.0155,ec[1]+.004,.008,.012); under=G(.029,ec[1]-.0125,.0135,.0048); fore=ss(1.715,1.745,y)*(zz>.0); neckz=ss(1.585,1.555,y); creas=np.clip((.62-amb)/.5,0,1)
vess=np.exp(-((np.abs(((nse(26,70)*2.4+nse(9,71)*.7)%1)-.5))/.055)**2)*np.clip(G(0,tip[1],.020,.012)+.7*G(.040,1.655,.022,.016),0,1)
def freckle(d,seed,thr):
    r_=np.random.default_rng(seed); n_=int(S*S/d**2); p_=np.c_[r_.random(n_)*S,r_.random(n_)*HH]; sz=r_.random(n_)**2.2; g_=np.stack(np.meshgrid(np.arange(S)+.5,np.arange(HH)+.5),-1).reshape(-1,2); q_,i_=cKDTree(p_).query(g_); return (np.clip(1.25-q_/(1.0+3.0*sz[i_]),0,1)*(sz[i_]>thr)).reshape(HH,S)
def skin(tone,red,sun,cool,mot,frk,seed):
    b=np.tile(np.array(tone),(HH,S,1)).astype(np.float64); mul=lambda k,c:b.__imul__(1-np.clip(k,0,1)[...,None]*np.array(c))
    mul(flush,red); mul(.8*fore+.4*neckz,sun); mul(beardz,cool); mul(socket,(.16,.24,.20)); mul(under,(.14,.22,.10)); mul(vess*.55,(.05,.30,.28)); mul(creas,(.22,.36,.40)); mul(.45*neckz,(.05,.09,.11))
    n1=gf(nse(46,seed),4)-.5; n2=nse(12,seed+1)-.5; n3=nse(4.5,seed+2)-.5; n4=nse(1.7,seed+3)-.5
    b*=1+mot*(n1[...,None]*[.10,.20,.22]+n2[...,None]*[.05,.11,.12]+n3[...,None]*[.030,.055,.06]+n4[...,None]*[.022,.030,.032]); 
    fz=np.clip(G(0,1.660,.05,.022)+.5*fore+.35*neckz,0,1); mul(freckle(9,seed+5,.35)*fz*frk,(.30,.46,.50)); mul(freckle(95,seed+6,.55)*.8,(.55,.68,.70)); return np.clip(b,.002,1)
SKN={
 'fair':skin((.735,.455,.325),(.02,.25,.24),(.03,.08,.12),(.10,.09,.03),.9,.35,11),
 'ruddy':skin((.600,.345,.222),(.01,.31,.32),(.05,.11,.15),(.14,.12,.05),1.15,.6,21),
 'asian':skin((.660,.420,.262),(.03,.19,.18),(.04,.08,.10),(.10,.09,.03),.9,.12,31),
 'dark':skin((.190,.098,.058),(.00,.12,.13),(-.10,-.08,-.06),(.06,.05,.02),1.0,.0,41)}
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
