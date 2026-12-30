# fills a picture from triangles that carry values at their corners
import numpy as np, cv2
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
        w=cv2.filter2D(m.astype(np.float32),-1,k); q=cv2.filter2D(O*m[...,None].astype(np.float32),-1,k)
        if q.ndim==2: q=q[...,None]
        n=(~m)&(w>0); O[n]=q[n]/w[n][:,None]; m=m|n
    O[~m]=O[m].mean(0); return O
